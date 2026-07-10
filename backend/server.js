require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const morgan = require('morgan');

const connectDB = require('./config/database');
const apiRoutes = require('./routes/api');
const { errorHandler, apiLimiter, notFound } = require('./middleware/error');

const app = express();

// Connect database
connectDB();

// ==================== SECURITY MIDDLEWARE ====================
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://js.paystack.co", "https://checkout.flutterwave.com", "https://cdnjs.cloudflare.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      connectSrc: ["'self'", "https://api.paystack.co", "https://api.flutterwave.com"],
      frameSrc: ["'self'", "https://checkout.flutterwave.com"]
    }
  }
}));
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
}));

// ==================== GENERAL MIDDLEWARE ====================
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(mongoSanitize());

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ==================== STATIC FILES ====================
app.use(express.static(path.join(__dirname, '../frontend')));
app.use('/admin-panel', express.static(path.join(__dirname, '../admin')));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ==================== API ROUTES ====================
app.use('/api', apiLimiter, apiRoutes);

// ==================== PAYMENT WEBHOOKS ====================
// Paystack webhook
app.post('/webhooks/paystack', express.raw({ type: 'application/json' }), async (req, res) => {
  const crypto = require('crypto');
  const hash = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
    .update(req.body).digest('hex');

  if (hash === req.headers['x-paystack-signature']) {
    const event = JSON.parse(req.body);
    if (event.event === 'charge.success') {
      const Order = require('./models/Order');
      await Order.findOneAndUpdate(
        { 'payment.reference': event.data.reference },
        { 'payment.status': 'paid', 'payment.paidAt': Date.now(), 'payment.gatewayResponse': event.data, status: 'confirmed' }
      );
    }
  }
  res.sendStatus(200);
});

// ==================== FRONTEND ROUTING ====================
// Serve specific admin panel
app.get('/admin*', (req, res) => {
  res.sendFile(path.join(__dirname, '../admin/index.html'));
});

// Catch-all for frontend SPA routes
// Serve homepage for unknown routes, but allow existing HTML files under /pages.
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ success: false, message: 'API route not found' });
  }
  const requested = path.join(__dirname, '../frontend', req.path);
  if (req.path.endsWith('.html') && require('fs').existsSync(requested)) {
    return res.sendFile(requested);
  }
  return res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ==================== ERROR HANDLING ====================
app.use(notFound);
app.use(errorHandler);

// ==================== START SERVER ====================
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`\n🚀 FreshMart Server running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV}`);
  console.log(`🛒 Shop: http://localhost:${PORT}`);
  console.log(`⚙️  Admin: http://localhost:${PORT}/admin`);
  console.log(`📡 API: http://localhost:${PORT}/api\n`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Promise Rejection:', err.message);
  server.close(() => process.exit(1));
});

process.on('SIGTERM', () => {
  console.log('👋 SIGTERM received. Shutting down gracefully...');
  server.close(() => process.exit(0));
});

module.exports = app;
