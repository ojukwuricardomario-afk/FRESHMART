const express = require('express');
const router = express.Router();

// Auth
const authController = require('../controllers/authController');
const { protect, adminOnly } = require('../middleware/auth');
const { authLimiter } = require('../middleware/error');

router.post('/auth/register', authLimiter, authController.register);
router.post('/auth/login', authLimiter, authController.login);
router.get('/auth/logout', protect, authController.logout);
router.get('/auth/me', protect, authController.getMe);
router.get('/auth/verify-email/:token', authController.verifyEmail);
router.post('/auth/resend-verification', protect, authController.resendVerification);
router.post('/auth/forgot-password', authLimiter, authController.forgotPassword);
router.put('/auth/reset-password/:token', authController.resetPassword);
router.put('/auth/update-password', protect, authController.updatePassword);

// Products (public)
const productController = require('../controllers/productController');
router.get('/products/home-data', productController.getHomeProducts);
router.get('/products/search', productController.searchProducts);
router.get('/products/categories', productController.getCategories);
router.get('/products/category/:category', productController.getProductsByCategory);
router.get('/products', productController.getProducts);
router.get('/products/:slug', productController.getProduct);
router.post('/products/:id/reviews', protect, productController.addReview);

// Cart (private)
const cartController = require('../controllers/cartController');
router.get('/cart', protect, cartController.getCart);
router.post('/cart/add', protect, cartController.addToCart);
router.put('/cart/update/:itemId', protect, cartController.updateCartItem);
router.delete('/cart/remove/:itemId', protect, cartController.removeFromCart);
router.put('/cart/save-for-later/:itemId', protect, cartController.saveForLater);
router.post('/cart/coupon', protect, cartController.applyCoupon);
router.delete('/cart/coupon', protect, cartController.removeCoupon);
router.delete('/cart/clear', protect, cartController.clearCart);

// Wishlist (private)
router.get('/wishlist', protect, cartController.getWishlist);
router.post('/wishlist/toggle', protect, cartController.toggleWishlist);
router.post('/wishlist/move-to-cart/:productId', protect, cartController.moveToCart);

// Orders (private)
const orderController = require('../controllers/orderController');
router.post('/orders', protect, orderController.createOrder);
router.get('/orders', protect, orderController.getUserOrders);
router.get('/orders/:id', protect, orderController.getOrder);
router.put('/orders/:id/cancel', protect, orderController.cancelOrder);

// User profile
router.put('/user/profile', protect, async (req, res, next) => {
  const User = require('../models/User');
  const { firstName, lastName, phone, preferences } = req.body;
  const user = await User.findByIdAndUpdate(req.user.id, { firstName, lastName, phone, preferences }, { new: true, runValidators: true });
  res.json({ success: true, message: 'Profile updated!', data: { user } });
});

router.post('/user/addresses', protect, async (req, res) => {
  const User = require('../models/User');
  const user = await User.findById(req.user.id);
  if (req.body.isDefault) user.addresses.forEach(a => a.isDefault = false);
  user.addresses.push(req.body);
  await user.save();
  res.json({ success: true, message: 'Address added!', data: { addresses: user.addresses } });
});

router.delete('/user/addresses/:addressId', protect, async (req, res) => {
  const User = require('../models/User');
  const user = await User.findById(req.user.id);
  user.addresses = user.addresses.filter(a => a._id.toString() !== req.params.addressId);
  await user.save();
  res.json({ success: true, message: 'Address deleted!', data: { addresses: user.addresses } });
});

// Notifications
router.get('/notifications', protect, async (req, res) => {
  const { Notification } = require('../models/Misc');
  const notifications = await Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(20);
  const unreadCount = await Notification.countDocuments({ user: req.user.id, isRead: false });
  res.json({ success: true, data: { notifications, unreadCount } });
});

router.put('/notifications/read-all', protect, async (req, res) => {
  const { Notification } = require('../models/Misc');
  await Notification.updateMany({ user: req.user.id, isRead: false }, { isRead: true, readAt: Date.now() });
  res.json({ success: true, message: 'All notifications marked as read.' });
});

// ==================== ADMIN ROUTES ====================
router.get('/admin/analytics', protect, adminOnly, orderController.getAnalytics);
router.get('/admin/orders', protect, adminOnly, orderController.adminGetOrders);
router.put('/admin/orders/:id/status', protect, adminOnly, orderController.updateOrderStatus);
router.get('/admin/products', protect, adminOnly, productController.adminGetProducts);
router.post('/admin/products', protect, adminOnly, productController.createProduct);
router.put('/admin/products/:id', protect, adminOnly, productController.updateProduct);
router.delete('/admin/products/:id', protect, adminOnly, productController.deleteProduct);

router.get('/admin/customers', protect, adminOnly, async (req, res) => {
  const User = require('../models/User');
  const { sendResponse, paginate } = require('../utils/apiHelpers');
  const filter = { role: 'user' };
  if (req.query.search) filter.$or = [{ firstName: { $regex: req.query.search, $options: 'i' } }, { email: { $regex: req.query.search, $options: 'i' } }];
  const { results: customers, pagination } = await paginate(User, filter, { page: req.query.page, limit: 20, sort: { createdAt: -1 } });
  sendResponse(res, 200, 'Customers retrieved', { customers }, pagination);
});

router.put('/admin/customers/:id/suspend', protect, adminOnly, async (req, res) => {
  const User = require('../models/User');
  const user = await User.findByIdAndUpdate(req.params.id, { isSuspended: !req.body.suspend }, { new: true });
  res.json({ success: true, message: `Customer ${user.isSuspended ? 'suspended' : 'reactivated'}.`, data: { user } });
});

router.post('/admin/coupons', protect, adminOnly, async (req, res, next) => {
  const { Coupon } = require('../models/Misc');
  req.body.createdBy = req.user.id;
  const coupon = await Coupon.create(req.body);
  res.json({ success: true, message: 'Coupon created!', data: { coupon } });
});

router.get('/admin/coupons', protect, adminOnly, async (req, res) => {
  const { Coupon } = require('../models/Misc');
  const { paginate, sendResponse } = require('../utils/apiHelpers');
  const { results: coupons, pagination } = await paginate(Coupon, {}, { page: req.query.page, limit: 20, sort: { createdAt: -1 } });
  sendResponse(res, 200, 'Coupons retrieved', { coupons }, pagination);
});

module.exports = router;
