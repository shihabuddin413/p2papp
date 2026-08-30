const express = require('express');
const db = require('../database/db');
const { authenticateUserOrAdmin, authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

// -------------------------------------------------------------
// USER / ADMIN CUSTOMER SUPPORT ENDPOINTS
// -------------------------------------------------------------

// Get all tickets for logged-in user (Ticket History)
router.get('/my-tickets', authenticateUserOrAdmin, (req, res) => {
  try {
    const userId = req.user ? (req.user.id || 999999) : 999999;
    const tickets = db.prepare(`
      SELECT * FROM support_tickets WHERE user_id = ? ORDER BY updated_at DESC
    `).all(userId);

    return res.json({ success: true, tickets });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Get single ticket details and history by Universal ID or numeric ID
router.get('/ticket/:identifier', authenticateUserOrAdmin, (req, res) => {
  const identifier = req.params.identifier;
  try {
    let ticket = db.prepare('SELECT * FROM support_tickets WHERE universal_id = ? OR id = ?').get(identifier, identifier);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Support ticket not found' });
    }

    const messages = db.prepare(`
      SELECT * FROM support_messages WHERE ticket_id = ? ORDER BY id ASC
    `).all(ticket.id);

    return res.json({ success: true, ticket, messages });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

function broadcastNewTicketNotification(req, ticket) {
  if (req && req.io && ticket) {
    const notifPayload = {
      type: 'SUPPORT_TICKET_CREATED',
      ticketId: ticket.id,
      universalId: ticket.universal_id || `CS-${ticket.id}`,
      username: ticket.username,
      subject: ticket.subject || 'Live Support Inquiry',
      created_at: ticket.created_at || new Date().toISOString()
    };
    req.io.to('admin_cs_room').emit('admin_support_ticket_created', notifPayload);
    req.io.to('admin_dashboard_room').emit('admin_support_ticket_created', notifPayload);
  }
}

// Explicitly create a new Customer Support Ticket
router.post('/create-ticket', authenticateUserOrAdmin, (req, res) => {
  try {
    const userId = req.user ? (req.user.id || 999999) : 999999;
    const username = req.user ? req.user.username : 'Guest User';
    const { subject } = req.body;

    const universalId = `CS-${Math.floor(100000 + Math.random() * 900000)}`;
    const ticketSubject = subject && subject.trim() ? subject.trim() : 'Live Customer Support Inquiry';
    const userAutoMsg = `${username} wants help with customer support inquiry.`;

    const stmt = db.prepare(`
      INSERT INTO support_tickets (universal_id, user_id, username, subject, status, last_message)
      VALUES (?, ?, ?, ?, 'OPEN', ?)
    `);
    const result = stmt.run(universalId, userId, username, ticketSubject, userAutoMsg);

    const newTicket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(result.lastInsertRowid);

    // 1. Initial automatic message sent from USER side
    db.prepare(`
      INSERT INTO support_messages (ticket_id, sender_type, sender_name, message)
      VALUES (?, 'USER', ?, ?)
    `).run(newTicket.id, username, userAutoMsg);

    // 2. Default welcome message from CS System (ADMIN side)
    db.prepare(`
      INSERT INTO support_messages (ticket_id, sender_type, sender_name, message)
      VALUES (?, 'ADMIN', 'eTaka Support Agent', ?)
    `).run(
      newTicket.id,
      `Hello ${username}! 👋 Welcome to eTaka Dedicated Customer Support. How can our team assist you today?`
    );

    const messages = db.prepare(`
      SELECT * FROM support_messages WHERE ticket_id = ? ORDER BY id ASC
    `).all(newTicket.id);

    if (req.io) {
      req.io.to('admin_cs_room').emit('new_cs_ticket_message', {
        ticketId: newTicket.id,
        ticket: newTicket,
        message: messages[0]
      });
      broadcastNewTicketNotification(req, newTicket);
    }

    return res.json({ success: true, ticket: newTicket, messages });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Get or create logged-in user or admin's active Support Ticket & Chat History
router.get('/my-ticket', authenticateUserOrAdmin, (req, res) => {
  try {
    const userId = req.user ? (req.user.id || 999999) : 999999;
    const username = req.user ? req.user.username : 'Guest User';

    let ticket = db.prepare(`
      SELECT * FROM support_tickets WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1
    `).get(userId);

    // Only create initial ticket if zero tickets exist for this user
    if (!ticket) {
      const universalId = `CS-${Math.floor(100000 + Math.random() * 900000)}`;
      const userAutoMsg = `${username} wants help with customer support inquiry.`;

      const stmt = db.prepare(`
        INSERT INTO support_tickets (universal_id, user_id, username, subject, status, last_message)
        VALUES (?, ?, ?, 'Live Customer Support Inquiry', 'OPEN', ?)
      `);
      const result = stmt.run(universalId, userId, username, userAutoMsg);

      ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(result.lastInsertRowid);

      // 1. Initial automatic message sent from USER side
      db.prepare(`
        INSERT INTO support_messages (ticket_id, sender_type, sender_name, message)
        VALUES (?, 'USER', ?, ?)
      `).run(ticket.id, username, userAutoMsg);

      // 2. Default welcome message from CS System (ADMIN side)
      db.prepare(`
        INSERT INTO support_messages (ticket_id, sender_type, sender_name, message)
        VALUES (?, 'ADMIN', 'eTaka Support Agent', ?)
      `).run(
        ticket.id,
        `Hello ${username}! 👋 Welcome to eTaka Dedicated Customer Support. How can our team assist you today?`
      );

      const messages = db.prepare(`
        SELECT * FROM support_messages WHERE ticket_id = ? ORDER BY id ASC
      `).all(ticket.id);

      if (req.io) {
        req.io.to('admin_cs_room').emit('new_cs_ticket_message', {
          ticketId: ticket.id,
          ticket,
          message: messages[0]
        });
        req.io.to('admin_dashboard_room').emit('new_cs_ticket_message', {
          ticketId: ticket.id,
          ticket,
          message: messages[0]
        });
      }

      broadcastNewTicketNotification(req, ticket);
      return res.json({ success: true, ticket, messages });
    }

    const messages = db.prepare(`
      SELECT * FROM support_messages WHERE ticket_id = ? ORDER BY id ASC
    `).all(ticket.id);

    return res.json({
      success: true,
      ticket,
      messages
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Send a new message to Customer Support
router.post('/my-ticket/messages', authenticateUserOrAdmin, (req, res) => {
  const { ticket_id, message } = req.body;
  const userId = req.user ? (req.user.id || 999999) : 999999;
  const username = req.user ? req.user.username : 'User';

  if (!message || !message.trim()) {
    return res.status(400).json({ success: false, message: 'Message content required' });
  }

  try {
    let ticket;
    if (ticket_id) {
      ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ? OR universal_id = ?').get(ticket_id, ticket_id);
    } else {
      ticket = db.prepare(`
        SELECT * FROM support_tickets WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1
      `).get(userId);
    }

    if (!ticket) {
      const universalId = `CS-${Math.floor(100000 + Math.random() * 900000)}`;
      const stmt = db.prepare(`
        INSERT INTO support_tickets (universal_id, user_id, username, subject, status, last_message)
        VALUES (?, ?, ?, 'Live Customer Support Inquiry', 'OPEN', ?)
      `);
      const result = stmt.run(universalId, userId, username, message.trim());
      ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(result.lastInsertRowid);
    } else if (ticket.status === 'RESOLVED') {
      return res.status(400).json({
        success: false,
        message: 'This support ticket is resolved and closed. Please open a new ticket or wait for support to reopen it.'
      });
    }

    const isoNow = new Date().toISOString();

    // Insert user message
    const result = db.prepare(`
      INSERT INTO support_messages (ticket_id, sender_type, sender_name, message)
      VALUES (?, 'USER', ?, ?)
    `).run(ticket.id, username, message.trim());

    // Update ticket metadata
    db.prepare(`
      UPDATE support_tickets 
      SET last_message = ?, updated_at = ?, status = 'OPEN'
      WHERE id = ?
    `).run(message.trim(), isoNow, ticket.id);

    const insertedMsg = db.prepare('SELECT * FROM support_messages WHERE id = ?').get(result.lastInsertRowid);
    const updatedTicket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticket.id);

    // Emit Socket.IO events
    if (req.io) {
      req.io.to('admin_cs_room').emit('new_cs_ticket_message', {
        ticketId: ticket.id,
        ticket: updatedTicket,
        message: insertedMsg
      });
      req.io.to(`cs_ticket_${ticket.id}`).emit('new_cs_message', insertedMsg);
    }

    return res.json({ success: true, message: 'Message sent successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// -------------------------------------------------------------
// SUPER ADMIN CUSTOMER SUPPORT ENDPOINTS
// -------------------------------------------------------------

// Admin lists all Customer Support tickets
router.get('/admin/tickets', authenticateAdmin, (req, res) => {
  try {
    const tickets = db.prepare(`
      SELECT 
        st.*,
        (SELECT COUNT(*) FROM support_messages WHERE ticket_id = st.id) AS message_count
      FROM support_tickets st
      ORDER BY st.updated_at DESC
    `).all();

    return res.json({ success: true, tickets });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Admin fetches ticket details and message history
router.get('/admin/tickets/:id', authenticateAdmin, (req, res) => {
  const ticketId = req.params.id;

  try {
    const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Support ticket not found' });
    }

    const messages = db.prepare(`
      SELECT * FROM support_messages WHERE ticket_id = ? ORDER BY id ASC
    `).all(ticketId);

    return res.json({ success: true, ticket, messages });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Admin sends a reply message to a user ticket
router.post('/admin/tickets/:id/messages', authenticateAdmin, (req, res) => {
  const ticketId = req.params.id;
  const { message } = req.body;
  const adminName = req.admin ? `${req.admin.username} (CS Moderator)` : 'CS Agent';

  if (!message || !message.trim()) {
    return res.status(400).json({ success: false, message: 'Reply content required' });
  }

  try {
    const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Support ticket not found' });
    }

    const isoNow = new Date().toISOString();

    const result = db.prepare(`
      INSERT INTO support_messages (ticket_id, sender_type, sender_name, message)
      VALUES (?, 'ADMIN', ?, ?)
    `).run(ticketId, adminName, message.trim());

    db.prepare(`
      UPDATE support_tickets 
      SET last_message = ?, updated_at = ?
      WHERE id = ?
    `).run(`CS Reply: ${message.trim()}`, isoNow, ticketId);

    const insertedMsg = db.prepare('SELECT * FROM support_messages WHERE id = ?').get(result.lastInsertRowid);
    const updatedTicket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId);

    // Emit Socket.IO events
    if (req.io) {
      const userNotif = {
        ticketId: ticket.id,
        universalId: ticket.universal_id || `CS-${ticket.id}`,
        senderName: adminName,
        message: message.trim(),
        created_at: isoNow
      };
      req.io.to(`user_room_${ticket.user_id}`).emit('user_cs_notification', userNotif);
      req.io.to(`cs_ticket_${ticketId}`).emit('user_cs_notification', userNotif);
      req.io.to(`cs_ticket_${ticketId}`).emit('new_cs_message', insertedMsg);
      req.io.to('admin_cs_room').emit('new_cs_ticket_message', {
        ticketId: parseInt(ticketId, 10),
        ticket: updatedTicket,
        message: insertedMsg
      });
    }

    return res.json({ success: true, message: 'Reply sent successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Admin updates ticket status (OPEN / RESOLVED)
router.put('/admin/tickets/:id/status', authenticateAdmin, (req, res) => {
  const ticketId = req.params.id;
  const { status } = req.body;

  if (!['OPEN', 'RESOLVED'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status' });
  }

  try {
    db.prepare('UPDATE support_tickets SET status = ?, updated_at = ? WHERE id = ?')
      .run(status, new Date().toISOString(), ticketId);

    if (req.io) {
      req.io.to('admin_cs_room').emit('cs_ticket_status_updated', { ticketId: parseInt(ticketId, 10), status });
      req.io.to(`cs_ticket_${ticketId}`).emit('cs_ticket_status_updated', { ticketId: parseInt(ticketId, 10), status });
    }

    return res.json({ success: true, message: `Ticket status updated to ${status}` });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Admin deletes a support ticket and all its messages permanently
router.delete('/admin/tickets/:id', authenticateAdmin, (req, res) => {
  const ticketId = req.params.id;
  try {
    const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ? OR universal_id = ?').get(ticketId, ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Support ticket not found' });
    }

    db.prepare('DELETE FROM support_messages WHERE ticket_id = ?').run(ticket.id);
    db.prepare('DELETE FROM support_tickets WHERE id = ?').run(ticket.id);

    if (req.io) {
      req.io.to('admin_cs_room').emit('cs_ticket_deleted', { ticketId: ticket.id, universalId: ticket.universal_id });
      req.io.to(`cs_ticket_${ticket.id}`).emit('cs_ticket_deleted', { ticketId: ticket.id });
    }

    return res.json({ success: true, message: 'Support ticket deleted successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Admin requests user to close & rate conversation
router.post('/admin/tickets/:id/request-rating', authenticateAdmin, (req, res) => {
  const ticketId = req.params.id;
  try {
    const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Support ticket not found' });
    }

    db.prepare('UPDATE support_tickets SET rating_requested = 1, updated_at = ? WHERE id = ?')
      .run(new Date().toISOString(), ticketId);

    const msgText = '⭐ CS Moderator requested to end this chat session and submit your support rating.';
    const result = db.prepare(`
      INSERT INTO support_messages (ticket_id, sender_type, sender_name, message)
      VALUES (?, 'ADMIN', 'SYSTEM', ?)
    `).run(ticketId, msgText);

    const insertedMsg = db.prepare('SELECT * FROM support_messages WHERE id = ?').get(result.lastInsertRowid);
    const updatedTicket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId);

    if (req.io) {
      req.io.to(`cs_ticket_${ticketId}`).emit('new_cs_message', insertedMsg);
      req.io.to(`cs_ticket_${ticketId}`).emit('cs_rating_requested', { ticketId: parseInt(ticketId, 10), ticket: updatedTicket });
      req.io.to('admin_cs_room').emit('new_cs_ticket_message', {
        ticketId: parseInt(ticketId, 10),
        ticket: updatedTicket,
        message: insertedMsg
      });
    }

    return res.json({ success: true, message: 'Rating request sent to user' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// User submits rating and resolves/closes conversation
router.post('/my-ticket/rate', authenticateUserOrAdmin, (req, res) => {
  const { ticket_id, rating, feedback } = req.body;
  const numRating = parseInt(rating, 10);
  const userId = req.user ? (req.user.id || 999999) : 999999;

  if (!numRating || numRating < 1 || numRating > 5) {
    return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5 stars' });
  }

  try {
    let ticket;
    if (ticket_id) {
      ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticket_id);
    } else {
      ticket = db.prepare('SELECT * FROM support_tickets WHERE user_id = ? ORDER BY id DESC LIMIT 1').get(userId);
    }

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Support ticket not found' });
    }

    const isoNow = new Date().toISOString();
    db.prepare(`
      UPDATE support_tickets 
      SET rating = ?, rating_feedback = ?, status = 'RESOLVED', rating_requested = 0, updated_at = ?
      WHERE id = ?
    `).run(numRating, feedback ? feedback.trim() : null, isoNow, ticket.id);

    const starsStr = '⭐'.repeat(numRating);
    const msgText = `✨ Chat session closed by user. Rating: ${starsStr} (${numRating}/5)${feedback ? ` — "${feedback.trim()}"` : ''}`;

    const result = db.prepare(`
      INSERT INTO support_messages (ticket_id, sender_type, sender_name, message)
      VALUES (?, 'USER', 'SYSTEM', ?)
    `).run(ticket.id, msgText);

    const insertedMsg = db.prepare('SELECT * FROM support_messages WHERE id = ?').get(result.lastInsertRowid);
    const updatedTicket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticket.id);

    if (req.io) {
      req.io.to(`cs_ticket_${ticket.id}`).emit('new_cs_message', insertedMsg);
      req.io.to(`cs_ticket_${ticket.id}`).emit('cs_ticket_rated', { ticketId: ticket.id, rating: numRating, ticket: updatedTicket });
      req.io.to('admin_cs_room').emit('new_cs_ticket_message', {
        ticketId: ticket.id,
        ticket: updatedTicket,
        message: insertedMsg
      });
    }

    return res.json({ success: true, message: 'Rating submitted successfully', ticket: updatedTicket });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
