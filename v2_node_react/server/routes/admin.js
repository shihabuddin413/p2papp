const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database/db');
const { JWT_SECRET, authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

// Admin login
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Username and password required' });
  }

  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username);
  if (!admin) {
    return res.status(400).json({ success: false, message: 'Invalid admin credentials' });
  }

  const isMatch = bcrypt.compareSync(password, admin.password_hash);
  if (!isMatch) {
    return res.status(400).json({ success: false, message: 'Invalid admin credentials' });
  }

  const token = jwt.sign({ id: admin.id, username: admin.username, isAdmin: true }, JWT_SECRET, { expiresIn: '1d' });

  return res.json({
    success: true,
    message: 'Admin login successful',
    token,
    admin: { id: admin.id, username: admin.username }
  });
});

function getUsersWithMetrics() {
  const users = db.prepare('SELECT id, username, created_at FROM users ORDER BY id DESC').all();
  const orders = db.prepare('SELECT buyer_id, seller_id, status, amount, price FROM orders').all();
  const offers = db.prepare('SELECT user_id, status FROM p2p_offers').all();
  let tickets = [];
  try {
    tickets = db.prepare('SELECT user_id FROM support_tickets').all();
  } catch (_) {}

  return users.map(u => {
    const userOrders = orders.filter(o => (o.buyer_id && o.buyer_id === u.id) || (o.seller_id && o.seller_id === u.id));
    const total_orders = userOrders.length;
    const completed_orders = userOrders.filter(o => ['PAYMENT_CONFIRMED', 'SETTLED', 'EXECUTED'].includes(o.status)).length;
    const cancelled_orders = userOrders.filter(o => o.status === 'CANCELLED').length;
    const active_orders = userOrders.filter(o => ['PENDING', 'PAYMENT_SENT', 'CANCEL_REQUESTED'].includes(o.status)).length;
    const appeals_count = userOrders.filter(o => o.status === 'IN_APPEAL').length;
    
    const total_volume = userOrders
      .filter(o => ['PAYMENT_CONFIRMED', 'SETTLED', 'EXECUTED'].includes(o.status))
      .reduce((sum, o) => sum + (o.amount * o.price), 0);

    const userOffers = offers.filter(off => off.user_id === u.id);
    const total_offers = userOffers.length;
    const active_offers = userOffers.filter(off => off.status === 'ACTIVE').length;

    const support_tickets = tickets.filter(t => t.user_id === u.id).length;

    return {
      ...u,
      total_orders,
      completed_orders,
      cancelled_orders,
      active_orders,
      appeals_count,
      total_volume,
      total_offers,
      active_offers,
      support_tickets
    };
  });
}

// Admin Dashboard Summary Data & Active Appeals
router.get('/dashboard', authenticateAdmin, (req, res) => {
  try {
    const users = getUsersWithMetrics();
    const offers = db.prepare(`
      SELECT p2p_offers.*, users.username 
      FROM p2p_offers 
      JOIN users ON p2p_offers.user_id = users.id 
      ORDER BY p2p_offers.id DESC
    `).all();
    const orders = db.prepare(`
      SELECT orders.*, 
             buyer.username AS buyer_username,
             seller.username AS seller_username
      FROM orders
      LEFT JOIN users AS buyer ON orders.buyer_id = buyer.id
      LEFT JOIN users AS seller ON orders.seller_id = seller.id
      ORDER BY orders.id DESC
    `).all();

    const pendingOrders = orders.filter(o => o.status === 'PENDING');
    const appealedOrders = orders.filter(o => o.status === 'IN_APPEAL');
    const activeOffers = offers.filter(o => o.status === 'ACTIVE');
    const rates = db.prepare('SELECT buy_rate, sell_rate, updated_at FROM exchange_rates ORDER BY id DESC LIMIT 1').get();

    return res.json({
      success: true,
      metrics: {
        totalUsers: users.length,
        totalOrders: orders.length,
        pendingOrdersCount: pendingOrders.length,
        appealsCount: appealedOrders.length,
        activeOffersCount: activeOffers.length
      },
      users,
      offers,
      orders,
      pendingOrders,
      appealedOrders,
      rates
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Get all orders
router.get('/orders', authenticateAdmin, (req, res) => {
  try {
    const orders = db.prepare(`
      SELECT orders.*, 
             buyer.username AS buyer_username,
             seller.username AS seller_username
      FROM orders
      LEFT JOIN users AS buyer ON orders.buyer_id = buyer.id
      LEFT JOIN users AS seller ON orders.seller_id = seller.id
      ORDER BY orders.id DESC
    `).all();

    return res.json({ success: true, orders });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Update order status (supports IN_APPEAL transition)
router.put('/orders/:id/status', authenticateAdmin, (req, res) => {
  const { status } = req.body;
  const orderId = req.params.id;

  const allowedStatuses = ['PENDING', 'PAYMENT_SENT', 'PAYMENT_CONFIRMED', 'SETTLED', 'EXECUTED', 'CANCELLED', 'IN_APPEAL'];
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status' });
  }

  const isNumeric = /^\d+$/.test(orderId);
  const order = isNumeric
    ? db.prepare('SELECT * FROM orders WHERE id = ? OR universal_id = ?').get(parseInt(orderId, 10), orderId)
    : db.prepare('SELECT * FROM orders WHERE universal_id = ?').get(orderId);

  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found' });
  }

  try {
    db.prepare("UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(status, order.id);

    if (order.offer_id) {
      if (status === 'SETTLED') {
        db.prepare("UPDATE p2p_offers SET status = 'COMPLETED' WHERE id = ?").run(order.offer_id);
      } else if (status === 'CANCELLED') {
        db.prepare("UPDATE p2p_offers SET status = 'ACTIVE' WHERE id = ?").run(order.offer_id);
      } else {
        db.prepare("UPDATE p2p_offers SET status = 'IN_TRADE' WHERE id = ?").run(order.offer_id);
      }
    }

    if (req.io) {
      req.io.to('admin_dashboard_room').emit('admin_metrics_updated');
      const displayUid = order.universal_id || `#${order.id}`;
      const notifPayload = {
        orderId: order.id,
        universalId: displayUid,
        status,
        message: `Admin updated status for Order ${displayUid} to ${status}`,
        created_at: new Date().toISOString()
      };
      if (order.buyer_id) {
        req.io.to(`user_${order.buyer_id}`).emit('user_order_status_updated', notifPayload);
        req.io.to(`user_room_${order.buyer_id}`).emit('user_order_status_updated', notifPayload);
      }
      if (order.seller_id) {
        req.io.to(`user_${order.seller_id}`).emit('user_order_status_updated', notifPayload);
        req.io.to(`user_room_${order.seller_id}`).emit('user_order_status_updated', notifPayload);
      }
    }

    return res.json({ success: true, message: `Order #${orderId} status updated to ${status}` });
  } catch (err) {
    console.error("Update Order Status Error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Accept or Reject a user's cancellation request for a Direct Exchange order
router.post('/exchange/:id/cancel-response', authenticateAdmin, (req, res) => {
  const { action, feedback } = req.body;
  const orderId = req.params.id;

  if (!['accept', 'reject'].includes(action)) {
    return res.status(400).json({ success: false, message: "Action must be 'accept' or 'reject'" });
  }

  try {
    const isNumeric = /^\d+$/.test(orderId);
    const order = isNumeric
      ? db.prepare('SELECT * FROM orders WHERE (id = ? OR universal_id = ?) AND order_type = ?').get(parseInt(orderId, 10), orderId, 'EXCHANGE')
      : db.prepare('SELECT * FROM orders WHERE universal_id = ? AND order_type = ?').get(orderId, 'EXCHANGE');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Exchange order not found' });
    }
    if (order.status !== 'CANCEL_REQUESTED') {
      return res.status(400).json({ success: false, message: 'Order does not have a pending cancellation request' });
    }

    const newStatus = action === 'accept' ? 'CANCELLED' : 'PENDING';
    const isRejected = action === 'reject' ? 1 : (order.cancel_rejected || 0);
    const userMsg = action === 'accept'
      ? `Order ${order.universal_id || order.id} cancelled successfully`
      : (feedback || 'Your cancellation request was rejected by admin.');

    db.prepare(`
      UPDATE orders 
      SET status = ?, cancel_feedback = ?, cancel_rejected = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(newStatus, userMsg, isRejected, order.id);

    // Determine which user room to notify (buyer or seller)
    const userId = order.buyer_id || order.seller_id;
    if (req.io && userId) {
      req.io.to(`user_${userId}`).emit('exchange_cancel_response', {
        orderId: order.id,
        universalId: order.universal_id,
        action,
        newStatus,
        feedback: userMsg
      });
      req.io.to('admin_dashboard_room').emit('admin_metrics_updated');
    }

    return res.json({
      success: true,
      message: action === 'accept'
        ? `Cancellation approved — order ${order.universal_id} is now CANCELLED`
        : `Cancellation rejected — order ${order.universal_id} returned to PENDING`
    });
  } catch (err) {
    console.error('Cancel response error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Get all pending cancellation requests
router.get('/cancel-requests', authenticateAdmin, (req, res) => {
  try {
    const requests = db.prepare(`
      SELECT orders.*,
             buyer.username AS buyer_username,
             seller.username AS seller_username
      FROM orders
      LEFT JOIN users AS buyer ON orders.buyer_id = buyer.id
      LEFT JOIN users AS seller ON orders.seller_id = seller.id
      WHERE orders.status = 'CANCEL_REQUESTED' AND orders.order_type = 'EXCHANGE'
      ORDER BY orders.cancel_requested_at ASC
    `).all();
    return res.json({ success: true, requests });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});



// Get all users with full user metrics
router.get('/users', authenticateAdmin, (req, res) => {
  try {
    const users = getUsersWithMetrics();
    return res.json({ success: true, users });
  } catch (err) {
    console.error("Get Users Error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Get all offers
router.get('/offers', authenticateAdmin, (req, res) => {
  try {
    const offers = db.prepare(`
      SELECT p2p_offers.*, users.username 
      FROM p2p_offers 
      JOIN users ON p2p_offers.user_id = users.id 
      ORDER BY p2p_offers.id DESC
    `).all();
    return res.json({ success: true, offers });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Get single offer detail
router.get('/offers/:id', authenticateAdmin, (req, res) => {
  try {
    const offer = db.prepare(`
      SELECT p2p_offers.*, users.username 
      FROM p2p_offers 
      JOIN users ON p2p_offers.user_id = users.id 
      WHERE p2p_offers.id = ?
    `).get(req.params.id);

    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found' });
    }

    return res.json({ success: true, offer });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Deactivate or delete single offer
router.delete('/offers/:id', authenticateAdmin, (req, res) => {
  try {
    const offer = db.prepare('SELECT * FROM p2p_offers WHERE id = ?').get(req.params.id);
    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found' });
    }

    db.prepare("UPDATE p2p_offers SET status = 'INACTIVE' WHERE id = ?").run(req.params.id);

    if (req.io) {
      req.io.to('admin_dashboard_room').emit('admin_metrics_updated');
    }

    return res.json({ success: true, message: 'Offer marked as INACTIVE' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Update exchange rates
router.post('/exchange', authenticateAdmin, (req, res) => {
  const { buy_rate, sell_rate } = req.body;
  const numBuy = parseFloat(buy_rate);
  const numSell = parseFloat(sell_rate);

  if (isNaN(numBuy) || isNaN(numSell) || numBuy <= 0 || numSell <= 0) {
    return res.status(400).json({ success: false, message: 'Rates must be positive numbers' });
  }

  if (numSell >= numBuy) {
    return res.status(400).json({ success: false, message: 'Sell rate must be lower than buy rate' });
  }

  try {
    db.prepare('INSERT INTO exchange_rates (buy_rate, sell_rate) VALUES (?, ?)').run(numBuy, numSell);

    if (req.io) {
      req.io.to('admin_dashboard_room').emit('admin_metrics_updated');
    }

    return res.json({ success: true, message: 'Exchange rates updated successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// -------------------------------------------------------------
// HOME BANNERS & FEATURE CARDS MANAGEMENT ENDPOINTS
// -------------------------------------------------------------

// Public / User list active home banners
router.get('/public/banners', (req, res) => {
  try {
    const banners = db.prepare(`
      SELECT * FROM home_banners WHERE is_active = 1 ORDER BY sort_order ASC, id ASC
    `).all();
    return res.json({ success: true, banners });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Admin list all home banners
router.get('/banners', authenticateAdmin, (req, res) => {
  try {
    const banners = db.prepare('SELECT * FROM home_banners ORDER BY sort_order ASC, id ASC').all();
    return res.json({ success: true, banners });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Admin bulk reorder home banners
router.put('/banners/reorder', authenticateAdmin, (req, res) => {
  const { bannerOrders } = req.body;
  if (!Array.isArray(bannerOrders)) {
    return res.status(400).json({ success: false, message: 'Invalid payload' });
  }

  try {
    const updateStmt = db.prepare('UPDATE home_banners SET sort_order = ?, updated_at = ? WHERE id = ?');
    const isoNow = new Date().toISOString();
    const transaction = db.transaction((orders) => {
      for (const item of orders) {
        updateStmt.run(parseInt(item.sort_order, 10), isoNow, item.id);
      }
    });
    transaction(bannerOrders);

    if (req.io) {
      req.io.emit('home_banners_updated');
    }

    return res.json({ success: true, message: 'Banner order updated successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Admin create new home banner slide
router.post('/banners', authenticateAdmin, (req, res) => {
  const { title, desc, icon_name, gradient, shadow, sort_order, is_active } = req.body;

  if (!title || !desc) {
    return res.status(400).json({ success: false, message: 'Title and description required' });
  }

  try {
    const isoNow = new Date().toISOString();
    const result = db.prepare(`
      INSERT INTO home_banners (title, desc, icon_name, gradient, shadow, sort_order, is_active, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      title.trim(),
      desc.trim(),
      icon_name || 'Users',
      gradient || 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
      shadow || '0 4px 12px rgba(99, 102, 241, 0.3)',
      sort_order ? parseInt(sort_order, 10) : 0,
      is_active !== undefined ? (is_active ? 1 : 0) : 1,
      isoNow
    );

    const newBanner = db.prepare('SELECT * FROM home_banners WHERE id = ?').get(result.lastInsertRowid);
    if (req.io) {
      req.io.emit('home_banners_updated');
    }
    return res.json({ success: true, message: 'Home banner created successfully', banner: newBanner });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Admin update home banner slide
router.put('/banners/:id', authenticateAdmin, (req, res) => {
  const { title, desc, icon_name, gradient, shadow, sort_order, is_active } = req.body;
  const bannerId = req.params.id;

  try {
    const existing = db.prepare('SELECT * FROM home_banners WHERE id = ?').get(bannerId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Banner not found' });
    }

    const isoNow = new Date().toISOString();
    db.prepare(`
      UPDATE home_banners 
      SET title = ?, desc = ?, icon_name = ?, gradient = ?, shadow = ?, sort_order = ?, is_active = ?, updated_at = ?
      WHERE id = ?
    `).run(
      title ? title.trim() : existing.title,
      desc ? desc.trim() : existing.desc,
      icon_name !== undefined ? icon_name : existing.icon_name,
      gradient !== undefined ? gradient : existing.gradient,
      shadow !== undefined ? shadow : existing.shadow,
      sort_order !== undefined ? parseInt(sort_order, 10) : existing.sort_order,
      is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
      isoNow,
      bannerId
    );

    const updated = db.prepare('SELECT * FROM home_banners WHERE id = ?').get(bannerId);
    if (req.io) {
      req.io.emit('home_banners_updated');
    }
    return res.json({ success: true, message: 'Banner updated successfully', banner: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Admin delete home banner slide
router.delete('/banners/:id', authenticateAdmin, (req, res) => {
  const bannerId = req.params.id;
  try {
    db.prepare('DELETE FROM home_banners WHERE id = ?').run(bannerId);
    if (req.io) {
      req.io.emit('home_banners_updated');
    }
    return res.json({ success: true, message: 'Banner deleted permanently' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
