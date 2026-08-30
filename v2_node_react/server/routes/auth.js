const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database/db');
const { JWT_SECRET, authenticateUser } = require('../middleware/auth');

const router = express.Router();

// Register new user
router.post('/register', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Username and password required' });
  }

  const existing = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (existing) {
    return res.status(400).json({ success: false, message: 'Username already exists' });
  }

  try {
    const passwordHash = bcrypt.hashSync(password, 10);
    const result = db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(username, passwordHash);
    const userId = result.lastInsertRowid;

    const newUser = db.prepare('SELECT id, username, created_at FROM users WHERE id = ?').get(userId);

    if (req.io) {
      req.io.to('admin_dashboard_room').emit('admin_user_registered', newUser);
      req.io.to('admin_dashboard_room').emit('admin_metrics_updated');
    }

    const token = jwt.sign({ id: userId, username }, JWT_SECRET, { expiresIn: '7d' });
    return res.json({
      success: true,
      message: 'Account created successfully',
      token,
      user: { id: userId, username }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Could not create account' });
  }
});

// Login user
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Username and password required' });
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user) {
    return res.status(400).json({ success: false, message: 'Invalid username or password' });
  }

  const isMatch = bcrypt.compareSync(password, user.password_hash);
  if (!isMatch) {
    return res.status(400).json({ success: false, message: 'Invalid username or password' });
  }

  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });

  return res.json({
    success: true,
    message: 'Logged in successfully',
    token,
    user: { id: user.id, username: user.username }
  });
});

// Get current logged in user profile
router.get('/me', authenticateUser, (req, res) => {
  const user = db.prepare('SELECT id, username, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  return res.json({ success: true, user });
});

module.exports = router;
