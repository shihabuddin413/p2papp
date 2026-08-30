const express = require('express');
const db = require('../database/db');
const { authenticateUser, JWT_SECRET } = require('../middleware/auth');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Helper to generate Universal Order ID (e.g., ET-849201)
function generateUniversalId() {
  const code = Math.floor(100000 + Math.random() * 900000);
  return `ET-${code}`;
}

// Helper to authenticate either User or Admin token for trade rooms
function authenticateUserOrAdmin(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Token required' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.isAdmin) {
      req.admin = decoded;
      req.isAuthAdmin = true;
    } else {
      req.user = decoded;
      req.isAuthAdmin = false;
    }
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
}

// Get active offers
router.get('/offers', (req, res) => {
  try {
    const offers = db.prepare(`
      SELECT p2p_offers.*, users.username 
      FROM p2p_offers
      JOIN users ON p2p_offers.user_id = users.id
      WHERE p2p_offers.status = 'ACTIVE'
      ORDER BY p2p_offers.id DESC
    `).all();

    return res.json({ success: true, offers });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Create an offer
router.post('/offers', authenticateUser, (req, res) => {
  const { type, amount, price, payment_method } = req.body;
  if (!type || !amount || !price || !payment_method) {
    return res.status(400).json({ success: false, message: 'All fields are required' });
  }

  const numAmount = parseFloat(amount);
  const numPrice = parseFloat(price);

  if (isNaN(numAmount) || isNaN(numPrice) || numAmount <= 0 || numPrice <= 0) {
    return res.status(400).json({ success: false, message: 'Amount and price must be numbers greater than zero' });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO p2p_offers (user_id, type, amount, price, payment_method, status)
      VALUES (?, ?, ?, ?, ?, 'ACTIVE')
    `);
    const result = stmt.run(req.user.id, type, numAmount, numPrice, payment_method);
    
    if (req.io) {
      req.io.to('admin_dashboard_room').emit('admin_metrics_updated');
    }

    return res.json({
      success: true,
      message: 'Offer created successfully',
      offerId: result.lastInsertRowid
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Take a P2P offer
router.post('/take-offer', authenticateUser, (req, res) => {
  const { offer_id } = req.body;
  if (!offer_id) {
    return res.status(400).json({ success: false, message: 'Offer ID required' });
  }

  const offer = db.prepare('SELECT * FROM p2p_offers WHERE id = ?').get(offer_id);
  if (!offer) {
    return res.status(404).json({ success: false, message: 'Offer not found' });
  }

  if (offer.user_id === req.user.id) {
    return res.status(400).json({ success: false, message: 'You cannot take your own offer' });
  }

  if (offer.status !== 'ACTIVE') {
    return res.status(400).json({ success: false, message: 'This offer is no longer available' });
  }

  const createOrderTx = db.transaction(() => {
    let buyerId, sellerId;
    if (offer.type === 'BUY') {
      buyerId = offer.user_id;
      sellerId = req.user.id;
    } else {
      buyerId = req.user.id;
      sellerId = offer.user_id;
    }

    const isoNow = new Date().toISOString();
    const universalId = generateUniversalId();
    const orderStmt = db.prepare(`
      INSERT INTO orders (universal_id, offer_id, buyer_id, seller_id, amount, price, payment_method, status, order_type, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', 'P2P', ?)
    `);
    const result = orderStmt.run(universalId, offer.id, buyerId, sellerId, offer.amount, offer.price, offer.payment_method, isoNow);

    db.prepare("UPDATE p2p_offers SET status = 'IN_TRADE' WHERE id = ?").run(offer.id);

    return { orderId: result.lastInsertRowid, universalId };
  });

  try {
    const { orderId, universalId } = createOrderTx();

    if (req.io) {
      req.io.to('admin_dashboard_room').emit('admin_metrics_updated');
      req.io.to('admin_dashboard_room').emit('admin_new_order_placed', {
        id: orderId,
        universal_id: universalId,
        order_type: 'P2P',
        amount: offer.amount,
        price: offer.price,
        username: req.user.username,
        created_at: new Date().toISOString()
      });
    }

    return res.json({ success: true, orderId, universalId });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Get user posted offers
router.get('/my-offers', authenticateUser, (req, res) => {
  try {
    const offers = db.prepare(`
      SELECT 
        p2p_offers.*,
        orders.id AS order_id,
        orders.universal_id AS order_universal_id,
        orders.status AS order_status
      FROM p2p_offers
      LEFT JOIN orders ON orders.offer_id = p2p_offers.id
      WHERE p2p_offers.user_id = ?
      ORDER BY p2p_offers.id DESC
    `).all(req.user.id);

    return res.json({ success: true, offers });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Cancel a user posted offer
router.put('/my-offers/:id/cancel', authenticateUser, (req, res) => {
  const offerId = req.params.id;
  const offer = db.prepare('SELECT * FROM p2p_offers WHERE id = ?').get(offerId);

  if (!offer) {
    return res.status(404).json({ success: false, message: 'Offer not found' });
  }

  if (offer.user_id !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Unauthorized action' });
  }

  if (offer.status !== 'ACTIVE') {
    return res.status(400).json({ success: false, message: 'Only active offers can be cancelled' });
  }

  try {
    db.prepare("UPDATE p2p_offers SET status = 'CANCELLED' WHERE id = ?").run(offerId);
    return res.json({ success: true, message: 'Offer cancelled successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Get user orders
router.get('/my-orders', authenticateUser, (req, res) => {
  try {
    const rawId = req.user.id;
    const numId = parseInt(rawId, 10);
    const strId = String(rawId);

    const orders = db.prepare(`
      SELECT orders.*, 
             buyer.username AS buyer_username,
             seller.username AS seller_username
      FROM orders
      LEFT JOIN users AS buyer ON orders.buyer_id = buyer.id
      LEFT JOIN users AS seller ON orders.seller_id = seller.id
      WHERE orders.buyer_id = ? OR orders.buyer_id = ? OR orders.seller_id = ? OR orders.seller_id = ?
      ORDER BY orders.id DESC
    `).all(isNaN(numId) ? rawId : numId, strId, isNaN(numId) ? rawId : numId, strId);

    return res.json({ success: true, orders });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Get single order detail by numeric ID or universal_id
router.get('/order/:id', authenticateUserOrAdmin, (req, res) => {
  const paramId = req.params.id;
  try {
    const isNumeric = /^\d+$/.test(paramId);
    const order = isNumeric
      ? db.prepare(`
          SELECT orders.*, 
                 buyer.username AS buyer_username,
                 seller.username AS seller_username
          FROM orders
          LEFT JOIN users AS buyer ON orders.buyer_id = buyer.id
          LEFT JOIN users AS seller ON orders.seller_id = seller.id
          WHERE orders.id = ? OR orders.universal_id = ?
        `).get(parseInt(paramId, 10), paramId)
      : db.prepare(`
          SELECT orders.*, 
                 buyer.username AS buyer_username,
                 seller.username AS seller_username
          FROM orders
          LEFT JOIN users AS buyer ON orders.buyer_id = buyer.id
          LEFT JOIN users AS seller ON orders.seller_id = seller.id
          WHERE orders.universal_id = ?
        `).get(paramId);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const isAuthAdmin = req.isAuthAdmin || (req.admin && req.admin.isAdmin) || (req.user && req.user.isAdmin);
    if (!isAuthAdmin) {
      const currentUserId = req.user && req.user.id != null ? String(req.user.id) : null;
      const buyerIdStr = order.buyer_id != null ? String(order.buyer_id) : null;
      const sellerIdStr = order.seller_id != null ? String(order.seller_id) : null;

      if (currentUserId === null || (buyerIdStr !== currentUserId && sellerIdStr !== currentUserId)) {
        return res.status(403).json({ success: false, message: 'Unauthorized to view this order' });
      }
    }

    return res.json({ success: true, order });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// State Transition Actions (payment_sent, confirm_payment, appeal, call_admin)
router.post('/order/:id/action', authenticateUser, (req, res) => {
  const orderId = req.params.id;
  const { action } = req.body;

  const order = db.prepare('SELECT * FROM orders WHERE id = ? OR universal_id = ?').get(orderId, orderId);
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found' });
  }

  const isBuyer = order.buyer_id === req.user.id;
  const isSeller = order.seller_id === req.user.id;

  if (!isBuyer && !isSeller) {
    return res.status(403).json({ success: false, message: 'Unauthorized action' });
  }

  const isoNow = new Date().toISOString();
  const displayUid = order.universal_id || `#${order.id}`;

  try {
    if (action === 'payment_sent') {
      if (!isBuyer) {
        return res.status(400).json({ success: false, message: 'Only buyer can mark payment sent' });
      }
      if (order.status !== 'PENDING') {
        return res.status(400).json({ success: false, message: 'Order is not pending' });
      }

      db.prepare("UPDATE orders SET status = 'PAYMENT_SENT', updated_at = ? WHERE id = ?").run(isoNow, order.id);

      if (req.io) {
        req.io.to('admin_dashboard_room').emit('admin_metrics_updated');
        const notifPayload = {
          orderId: order.id,
          universalId: displayUid,
          status: 'PAYMENT_SENT',
          message: `Buyer marked payment sent for Order ${displayUid}`,
          created_at: isoNow
        };
        if (order.seller_id) {
          req.io.to(`user_${order.seller_id}`).emit('user_order_status_updated', notifPayload);
          req.io.to(`user_room_${order.seller_id}`).emit('user_order_status_updated', notifPayload);
        }
        if (order.buyer_id) {
          req.io.to(`user_${order.buyer_id}`).emit('user_order_status_updated', notifPayload);
          req.io.to(`user_room_${order.buyer_id}`).emit('user_order_status_updated', notifPayload);
        }
      }

      return res.json({ success: true, message: 'Payment marked as sent. Waiting for seller confirmation.' });

    } else if (action === 'confirm_payment') {
      if (!isSeller) {
        return res.status(400).json({ success: false, message: 'Only seller can confirm payment' });
      }
      if (order.status !== 'PAYMENT_SENT') {
        return res.status(400).json({ success: false, message: 'Payment has not been marked as sent' });
      }

      db.prepare("UPDATE orders SET status = 'PAYMENT_CONFIRMED', updated_at = ? WHERE id = ?").run(isoNow, order.id);
      if (order.offer_id) {
        db.prepare("UPDATE p2p_offers SET status = 'COMPLETED' WHERE id = ?").run(order.offer_id);
      }

      if (req.io) {
        req.io.to('admin_dashboard_room').emit('admin_metrics_updated');
        const notifPayload = {
          orderId: order.id,
          universalId: displayUid,
          status: 'PAYMENT_CONFIRMED',
          message: `Payment confirmed! Trade ${displayUid} completed successfully.`,
          created_at: isoNow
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

      return res.json({ success: true, message: 'Payment confirmed! Trade completed successfully.' });

    } else if (action === 'appeal' || action === 'call_admin') {
      const roleName = isBuyer ? 'BUYER' : 'SELLER';
      db.prepare("UPDATE orders SET status = 'IN_APPEAL', updated_at = ? WHERE id = ?").run(isoNow, order.id);

      const msgText = `🚨 APPEAL FILED: User ${req.user.username} (${roleName}) has requested Admin Intervention for Order ${displayUid}.`;
      db.prepare(`
        INSERT INTO order_messages (order_id, sender_id, sender_username, sender_role, message)
        VALUES (?, 0, 'SYSTEM', 'SYSTEM', ?)
      `).run(order.id, msgText);

      if (req.io) {
        req.io.to('admin_dashboard_room').emit('admin_metrics_updated');
        req.io.to('admin_dashboard_room').emit('admin_order_request_notification', {
          id: order.id,
          universal_id: displayUid,
          requestType: 'APPEAL_FILED',
          message: msgText,
          username: req.user.username,
          created_at: isoNow
        });
      }

      return res.json({ success: true, message: 'Admin intervention requested! Status set to IN_APPEAL.' });

    } else {
      return res.status(400).json({ success: false, message: 'Invalid action type' });
    }
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Live Chat API endpoints
router.get('/order/:id/messages', authenticateUserOrAdmin, (req, res) => {
  const orderId = req.params.id;
  try {
    const order = db.prepare('SELECT * FROM orders WHERE id = ? OR universal_id = ?').get(orderId, orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (!req.isAuthAdmin) {
      if (order.buyer_id !== req.user.id && order.seller_id !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Unauthorized' });
      }
    }

    const messages = db.prepare(`
      SELECT * FROM order_messages WHERE order_id = ? ORDER BY id ASC
    `).all(order.id);

    return res.json({ success: true, messages });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/order/:id/messages', authenticateUserOrAdmin, (req, res) => {
  const orderId = req.params.id;
  const { message } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ success: false, message: 'Message text required' });
  }

  try {
    const order = db.prepare('SELECT * FROM orders WHERE id = ? OR universal_id = ?').get(orderId, orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    let senderId, senderUsername, senderRole;
    if (req.isAuthAdmin) {
      senderId = req.admin.id;
      senderUsername = req.admin.username;
      senderRole = 'ADMIN';
    } else {
      if (order.buyer_id !== req.user.id && order.seller_id !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Unauthorized' });
      }
      senderId = req.user.id;
      senderUsername = req.user.username;
      senderRole = order.buyer_id === req.user.id ? 'BUYER' : 'SELLER';
    }

    const stmt = db.prepare(`
      INSERT INTO order_messages (order_id, sender_id, sender_username, sender_role, message)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(order.id, senderId, senderUsername, senderRole, message.trim());

    return res.json({
      success: true,
      message: {
        id: result.lastInsertRowid,
        order_id: order.id,
        sender_id: senderId,
        sender_username: senderUsername,
        sender_role: senderRole,
        message: message.trim(),
        created_at: new Date().toISOString()
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Order Proofs API endpoints
router.get('/order/:id/proofs', authenticateUserOrAdmin, (req, res) => {
  const orderId = req.params.id;
  try {
    const order = db.prepare('SELECT * FROM orders WHERE id = ? OR universal_id = ?').get(orderId, orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (!req.isAuthAdmin) {
      if (order.buyer_id !== req.user.id && order.seller_id !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Unauthorized' });
      }
    }

    const proofs = db.prepare(`
      SELECT * FROM order_proofs WHERE order_id = ? ORDER BY id DESC
    `).all(order.id);

    return res.json({ success: true, proofs });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/order/:id/proofs', authenticateUserOrAdmin, (req, res) => {
  const orderId = req.params.id;
  const { proof_url, file_type, caption } = req.body;

  if (!proof_url) {
    return res.status(400).json({ success: false, message: 'proof_url required' });
  }

  try {
    const order = db.prepare('SELECT * FROM orders WHERE id = ? OR universal_id = ?').get(orderId, orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    let uploaderId, uploaderUsername, uploaderRole;
    if (req.isAuthAdmin) {
      uploaderId = req.admin.id;
      uploaderUsername = req.admin.username;
      uploaderRole = 'ADMIN';
    } else {
      if (order.buyer_id !== req.user.id && order.seller_id !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Unauthorized' });
      }
      uploaderId = req.user.id;
      uploaderUsername = req.user.username;
      uploaderRole = order.buyer_id === req.user.id ? 'BUYER' : 'SELLER';
    }

    const stmt = db.prepare(`
      INSERT INTO order_proofs (order_id, uploader_id, uploader_username, uploader_role, proof_url, file_type, caption)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(order.id, uploaderId, uploaderUsername, uploaderRole, proof_url, file_type || 'image', caption || '');

    return res.json({
      success: true,
      proof: {
        id: result.lastInsertRowid,
        order_id: order.id,
        uploader_id: uploaderId,
        uploader_username: uploaderUsername,
        uploader_role: uploaderRole,
        proof_url,
        file_type: file_type || 'image',
        caption: caption || '',
        created_at: new Date().toISOString()
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
