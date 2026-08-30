const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const p2pRoutes = require('./routes/p2p');
const exchangeRoutes = require('./routes/exchange');
const adminRoutes = require('./routes/admin');
const blogRoutes = require('./routes/blog');
const supportRoutes = require('./routes/support');

const app = express();
const PORT = process.env.PORT || 5000;

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Pass io instance to all requests
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Socket.IO Connections & Room Management
io.on('connection', (socket) => {
  // Join global Admin CS room
  socket.on('join_admin_cs', () => {
    socket.join('admin_cs_room');
  });

  // Join global Admin Dashboard room for all metrics & data
  socket.on('join_admin_dashboard', () => {
    socket.join('admin_dashboard_room');
  });

  // Join specific ticket room
  socket.on('join_cs_ticket', (ticketId) => {
    if (ticketId) {
      socket.join(`cs_ticket_${ticketId}`);
    }
  });

  // Join logged-in user notification room (legacy)
  socket.on('join_user_notifications', (userId) => {
    if (userId) {
      socket.join(`user_room_${userId}`);
      socket.join(`user_${userId}`);
    }
  });

  // Join user room for cancel responses
  socket.on('join_user_room', (userId) => {
    if (userId) {
      socket.join(`user_${userId}`);
      socket.join(`user_room_${userId}`);
    }
  });

  socket.on('disconnect', () => {});
});

// Middleware with extended payload limit for media proofs
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/p2p', p2pRoutes);
app.use('/api/exchange', exchangeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/blog', blogRoutes);
app.use('/api/support', supportRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'P2P Exchange Express API with Socket.IO', timestamp: new Date() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Internal Server Error', error: err.message });
});

httpServer.listen(PORT, () => {
  console.log(`🚀 Express Server & Socket.IO Engine running on http://localhost:${PORT}`);
});
