const express = require('express');
const db = require('../database/db');
const { authenticateUser } = require('../middleware/auth');

const router = express.Router();

function generateUniversalId() {
  const code = Math.floor(100000 + Math.random() * 900000);
  return `ET-${code}`;
}

// Get exchange rates
router.get('/rates', (req, res) => {
  try {
    const rates = db.prepare(`
      SELECT buy_rate, sell_rate, updated_at
      FROM exchange_rates
      ORDER BY id DESC
      LIMIT 1
    `).get();

    return res.json({ success: true, rates });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Create a direct exchange order
router.post('/create', authenticateUser, (req, res) => {
  const { side, amount } = req.body;
  if (!side || !amount) {
    return res.status(400).json({ success: false, message: 'Side and amount are required' });
  }

  if (side !== 'BUY' && side !== 'SELL') {
    return res.status(400).json({ success: false, message: 'Invalid exchange side' });
  }

  const numAmount = parseFloat(amount);
  if (isNaN(numAmount) || numAmount <= 0) {
    return res.status(400).json({ success: false, message: 'Amount must be greater than zero' });
  }

  const rates = db.prepare(`
    SELECT buy_rate, sell_rate FROM exchange_rates ORDER BY id DESC LIMIT 1
  `).get();

  if (!rates) {
    return res.status(400).json({ success: false, message: 'Exchange rates not available' });
  }

  const rate = side === 'BUY' ? rates.buy_rate : rates.sell_rate;
  const buyerId = side === 'BUY' ? req.user.id : null;
  const sellerId = side === 'SELL' ? req.user.id : null;
  const universalId = generateUniversalId();

  try {
    const stmt = db.prepare(`
      INSERT INTO orders (universal_id, offer_id, buyer_id, seller_id, amount, price, payment_method, status, order_type)
      VALUES (?, NULL, ?, ?, ?, ?, 'EXCHANGE', 'PENDING', 'EXCHANGE')
    `);
    const result = stmt.run(universalId, buyerId, sellerId, numAmount, rate);

    if (req.io) {
      req.io.to('admin_dashboard_room').emit('admin_metrics_updated');
      req.io.to('admin_dashboard_room').emit('admin_new_order_placed', {
        id: result.lastInsertRowid,
        universal_id: universalId,
        order_type: 'EXCHANGE',
        side,
        amount: numAmount,
        price: rate,
        username: req.user.username,
        created_at: new Date().toISOString()
      });
    }

    return res.json({
      success: true,
      message: 'Exchange order created',
      orderId: result.lastInsertRowid,
      universalId
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Request cancellation of a direct exchange order (User side — waits for Admin approval)
router.post('/:id/cancel', authenticateUser, (req, res) => {
  const orderId = req.params.id;
  const userId = req.user.id;

  try {
    const order = db.prepare(`
      SELECT * FROM orders WHERE (id = ? OR universal_id = ?) AND order_type = 'EXCHANGE'
    `).get(orderId, orderId);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Exchange order not found' });
    }

    if (order.buyer_id !== userId && order.seller_id !== userId) {
      return res.status(403).json({ success: false, message: 'Unauthorized to cancel this order' });
    }

    if (order.cancel_rejected || (order.cancel_feedback && order.cancel_feedback.trim() !== '')) {
      return res.status(400).json({ success: false, message: 'Cancellation for this order was previously rejected by admin and cannot be requested again.' });
    }

    if (order.status !== 'PENDING') {
      if (order.status === 'CANCEL_REQUESTED') {
        return res.status(400).json({ success: false, message: 'Cancellation already requested. Waiting for admin approval.' });
      }
      return res.status(400).json({ success: false, message: 'Exchange orders can only be cancelled while in PENDING status.' });
    }

    // Set to CANCEL_REQUESTED — awaiting admin approval
    db.prepare(`
      UPDATE orders 
      SET status = 'CANCEL_REQUESTED', cancel_requested_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(order.id);

    if (req.io) {
      req.io.to('admin_dashboard_room').emit('admin_metrics_updated');
      req.io.to('admin_dashboard_room').emit('admin_cancel_requested', {
        id: order.id,
        universal_id: order.universal_id,
        username: req.user.username,
        amount: order.amount,
        price: order.price,
        order_type: order.order_type
      });
    }

    return res.json({ success: true, message: 'Cancellation request submitted. Awaiting admin approval.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
