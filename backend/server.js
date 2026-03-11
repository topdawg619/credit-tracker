const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

// Socket.io with CORS
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Inject io into every request
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Routes
app.use('/api/cards',     require('./routes/cards'));
app.use('/api/simulator', require('./routes/simulator'));
app.use('/api/upload',    require('./routes/upload'));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), uptime: process.uptime() });
});

// API root
app.get('/', (req, res) => {
  res.json({
    name: 'Credit Card Tracker API',
    version: '1.0.0',
    endpoints: {
      cards:     'GET/POST /api/cards',
      card:      'GET/PUT/DELETE /api/cards/:id',
      payments:  'POST /api/cards/:id/payments',
      upload:    'POST /api/upload',
      simulator: 'GET /api/simulator | POST /api/simulator/calculate | GET /api/simulator/history',
      health:    'GET /health'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[ERROR]', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// Socket.io
io.on('connection', (socket) => {
  console.log(`[WS] Client connected: ${socket.id}`);
  socket.on('disconnect', () => {
    console.log(`[WS] Client disconnected: ${socket.id}`);
  });
});

// Start
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`\n🚀 Credit Card Tracker API running on port ${PORT}`);
  console.log(`   Local:   http://localhost:${PORT}`);
  console.log(`   Health:  http://localhost:${PORT}/health`);
  console.log(`   WS:      ws://localhost:${PORT}\n`);
});

module.exports = { app, server, io };
