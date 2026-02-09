const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();

const { PORT, corsOptions, FRONTEND_URL } = require('./config');

// Import routes
const authRoutes = require('./routes/auth');
const vendorAuthRoutes = require('./routes/vendorAuth');
const vendorRoutes = require('./routes/vendor');
const productRoutes = require('./routes/products');
const categoryRoutes = require('./routes/categories');
const orderRoutes = require('./routes/orders');
const reviewRoutes = require('./routes/reviews');
const uploadRoutes = require('./routes/upload');
const searchRoutes = require('./routes/search');
const sitemapRoutes = require('./routes/sitemap');
const analyticsRoutes = require('./routes/analytics');

// Import Socket.io
const { initializeSocket } = require('./socket/index');

// Initialize Express app
const app = express();

// Initialize Sentry for error tracking (after app exists)
let Sentry = null;
if (process.env.SENTRY_DSN) {
  const sentryConfig = require('./sentry.config');
  sentryConfig.initSentry(app);
  Sentry = sentryConfig.Sentry;
}

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.io
const { io } = initializeSocket(server);

// Make io available to routes
app.set('io', io);

// Middleware – CORS allows frontend (FRONTEND_URL) to call this API
app.use(cors(corsOptions));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/auth', vendorAuthRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/search', searchRoutes);
app.use('/api', sitemapRoutes);
app.use('/api/analytics', analyticsRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Sentry error handler (must be before other error handlers)
if (Sentry) {
  app.use(Sentry.Handlers.errorHandler());
}

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  // Report to Sentry
  if (Sentry) {
    Sentry.captureException(err);
  }
  
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// Connect to MongoDB (require MONGODB_URI in .env)
const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI || typeof MONGODB_URI !== 'string') {
  console.error('MongoDB connection error: MONGODB_URI is missing in .env. Copy server/env.example to server/.env and set MONGODB_URI.');
  process.exit(1);
}

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    
    // Start server
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`API: http://localhost:${PORT}/api`);
      console.log(`Frontend (CORS): ${FRONTEND_URL}`);
      console.log(`Socket.io initialized`);
    });
  })
  .catch((error) => {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  });

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    mongoose.connection.close(false, () => {
      console.log('MongoDB connection closed');
      process.exit(0);
    });
  });
});

module.exports = { app, server, io };

