const Order = require('../models/Order');
const Product = require('../models/Product');
const { Cart, Coupon, Notification } = require('../models/Misc');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendResponse, paginate } = require('../utils/apiHelpers');
const { sendEmail, emailTemplates } = require('../services/emailService');
const { ORDER_STATUSES, TAX_RATE, DELIVERY_FEES } = require('../config/constants');

// @desc    Create order
// @route   POST /api/orders
// @access  Private
const createOrder = asyncHandler(async (req, res, next) => {
  const {
    shippingAddress,
    paymentMethod,
    delivery,
    couponCode,
    notes
  } = req.body;

  // Get user's cart
  const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
  if (!cart || cart.items.filter(i => !i.savedForLater).length === 0) {
    return next(new AppError('Your cart is empty.', 400));
  }

  const activeItems = cart.items.filter(i => !i.savedForLater);

  // Validate stock and build order items
  const orderItems = [];
  for (const item of activeItems) {
    const product = await Product.findById(item.product);
    if (!product || !product.isActive) {
      return next(new AppError(`Product "${item.product}" is no longer available.`, 400));
    }
    if (product.stock < item.quantity) {
      return next(new AppError(`Only ${product.stock} units of "${product.name}" are available.`, 400));
    }
    orderItems.push({
      product: product._id,
      name: product.name,
      image: product.images[0]?.url,
      price: product.price,
      discountPrice: product.discountPrice,
      quantity: item.quantity,
      sku: product.sku,
      unit: product.unit
    });
  }

  // Calculate pricing
  const subtotal = orderItems.reduce((sum, item) => sum + (item.discountPrice || item.price) * item.quantity, 0);

  let couponDiscount = 0;
  let couponData = null;
  if (couponCode) {
    const coupon = await Coupon.findOne({ code: couponCode.toUpperCase() });
    if (coupon) {
      const validation = coupon.isValid(subtotal, req.user.id);
      if (validation.valid) {
        couponDiscount = coupon.calculateDiscount(subtotal);
        couponData = { code: coupon.code, discountType: coupon.type, discountValue: coupon.value, discountAmount: couponDiscount };
        // Mark coupon as used
        coupon.usedCount += 1;
        coupon.usedBy.push(req.user.id);
        await coupon.save();
      }
    }
  }

  const afterCoupon = subtotal - couponDiscount;
  const deliveryFee = delivery?.method === 'express' ? DELIVERY_FEES.EXPRESS :
    (afterCoupon >= DELIVERY_FEES.FREE_THRESHOLD ? 0 : DELIVERY_FEES.STANDARD);
  const tax = Math.round(afterCoupon * TAX_RATE);
  const total = afterCoupon + deliveryFee + tax;

  // Create order
  const order = await Order.create({
    user: req.user.id,
    items: orderItems,
    shippingAddress,
    delivery: {
      ...delivery,
      fee: deliveryFee
    },
    payment: { method: paymentMethod, status: 'pending' },
    coupon: couponData,
    pricing: { subtotal, couponDiscount, deliveryFee, tax, total },
    notes,
    statusHistory: [{ status: 'pending', note: 'Order placed', updatedBy: req.user.id }]
  });

  // Reduce stock
  for (const item of orderItems) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: -item.quantity, salesCount: item.quantity }
    });
  }

  // Clear cart
  cart.items = [];
  cart.coupon = undefined;
  await cart.save();

  // Send confirmation email
  const { subject, html } = emailTemplates.orderConfirmation(req.user, order);
  sendEmail({ to: req.user.email, subject, html });

  // Create notification
  await Notification.create({
    user: req.user.id,
    type: 'order',
    title: 'Order Confirmed! 🎉',
    message: `Your order #${order.orderNumber} has been confirmed.`,
    data: { orderId: order._id },
    actionUrl: `/orders/${order._id}`
  });

  sendResponse(res, 201, 'Order placed successfully!', { order });
});

// @desc    Get user orders
// @route   GET /api/orders
// @access  Private
const getUserOrders = asyncHandler(async (req, res, next) => {
  const { results: orders, pagination } = await paginate(
    Order,
    { user: req.user.id },
    { page: req.query.page, limit: req.query.limit || 10, sort: { createdAt: -1 } }
  );

  sendResponse(res, 200, 'Orders retrieved', { orders }, pagination);
});

// @desc    Get single order
// @route   GET /api/orders/:id
// @access  Private
const getOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id).populate('user', 'firstName lastName email phone');

  if (!order) return next(new AppError('Order not found.', 404));

  // Ensure order belongs to user (or admin)
  if (order.user._id.toString() !== req.user.id && req.user.role === 'user') {
    return next(new AppError('Not authorized to view this order.', 403));
  }

  sendResponse(res, 200, 'Order retrieved', { order });
});

// @desc    Cancel order
// @route   PUT /api/orders/:id/cancel
// @access  Private
const cancelOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);
  if (!order) return next(new AppError('Order not found.', 404));

  if (order.user.toString() !== req.user.id) {
    return next(new AppError('Not authorized.', 403));
  }

  const cancellableStatuses = [ORDER_STATUSES.PENDING, ORDER_STATUSES.CONFIRMED];
  if (!cancellableStatuses.includes(order.status)) {
    return next(new AppError(`Cannot cancel an order that is ${order.status.replace(/_/g, ' ')}.`, 400));
  }

  // Restore stock
  for (const item of order.items) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: item.quantity, salesCount: -item.quantity }
    });
  }

  order.status = ORDER_STATUSES.CANCELLED;
  order.cancellationReason = req.body.reason || 'Cancelled by customer';
  order.cancelledAt = Date.now();
  order.cancelledBy = req.user.id;
  order.statusHistory.push({
    status: ORDER_STATUSES.CANCELLED,
    note: req.body.reason || 'Cancelled by customer',
    updatedBy: req.user.id
  });

  await order.save();

  sendResponse(res, 200, 'Order cancelled successfully.', { order });
});

// ==================== ADMIN ORDER MANAGEMENT ====================

// @desc    Get all orders (admin)
// @route   GET /api/admin/orders
// @access  Admin
const adminGetOrders = asyncHandler(async (req, res, next) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.paymentStatus) filter['payment.status'] = req.query.paymentStatus;
  if (req.query.userId) filter.user = req.query.userId;

  const { results: orders, pagination } = await paginate(Order, filter, {
    page: req.query.page,
    limit: req.query.limit || 20,
    sort: { createdAt: -1 },
    populate: { path: 'user', select: 'firstName lastName email phone' }
  });

  sendResponse(res, 200, 'Orders retrieved', { orders }, pagination);
});

// @desc    Update order status (admin)
// @route   PUT /api/admin/orders/:id/status
// @access  Admin
const updateOrderStatus = asyncHandler(async (req, res, next) => {
  const { status, note } = req.body;
  const order = await Order.findById(req.params.id).populate('user', 'firstName email');

  if (!order) return next(new AppError('Order not found.', 404));

  order.status = status;
  order.statusHistory.push({ status, note, updatedBy: req.user.id });

  if (status === ORDER_STATUSES.DELIVERED) {
    order.delivery.deliveredAt = Date.now();
    order.payment.status = 'paid';
    order.payment.paidAt = Date.now();
    // Add loyalty points (1 point per 100 naira)
    await User.findByIdAndUpdate(order.user._id, {
      $inc: { loyaltyPoints: Math.floor(order.pricing.total / 100) }
    });
  }

  await order.save();

  // Notify customer
  await Notification.create({
    user: order.user._id,
    type: 'order',
    title: 'Order Update',
    message: `Your order #${order.orderNumber} is now ${status.replace(/_/g, ' ')}.`,
    data: { orderId: order._id }
  });

  const { subject, html } = emailTemplates.orderStatusUpdate(order.user, order, status);
  sendEmail({ to: order.user.email, subject, html });

  sendResponse(res, 200, 'Order status updated!', { order });
});

// @desc    Get dashboard analytics (admin)
// @route   GET /api/admin/analytics
// @access  Admin
const getAnalytics = asyncHandler(async (req, res, next) => {
  const now = new Date();
  const startOfDay = new Date(now.setHours(0, 0, 0, 0));
  const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalRevenue, totalOrders, totalCustomers, totalProducts,
    dailySales, weeklySales, monthlySales, recentOrders,
    topProducts, ordersByStatus
  ] = await Promise.all([
    Order.aggregate([{ $match: { 'payment.status': 'paid' } }, { $group: { _id: null, total: { $sum: '$pricing.total' } } }]),
    Order.countDocuments(),
    User.countDocuments({ role: 'user' }),
    Product.countDocuments({ isActive: true }),
    Order.aggregate([{ $match: { createdAt: { $gte: startOfDay }, 'payment.status': 'paid' } }, { $group: { _id: null, total: { $sum: '$pricing.total' }, count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { createdAt: { $gte: startOfWeek }, 'payment.status': 'paid' } }, { $group: { _id: null, total: { $sum: '$pricing.total' }, count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { createdAt: { $gte: startOfMonth }, 'payment.status': 'paid' } }, { $group: { _id: null, total: { $sum: '$pricing.total' }, count: { $sum: 1 } } }]),
    Order.find().sort({ createdAt: -1 }).limit(5).populate('user', 'firstName lastName'),
    Product.find({ isActive: true }).sort({ salesCount: -1 }).limit(5).select('name images salesCount price'),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
  ]);

  sendResponse(res, 200, 'Analytics retrieved', {
    overview: {
      totalRevenue: totalRevenue[0]?.total || 0,
      totalOrders,
      totalCustomers,
      totalProducts
    },
    sales: {
      daily: dailySales[0] || { total: 0, count: 0 },
      weekly: weeklySales[0] || { total: 0, count: 0 },
      monthly: monthlySales[0] || { total: 0, count: 0 }
    },
    recentOrders,
    topProducts,
    ordersByStatus
  });
});

module.exports = {
  createOrder, getUserOrders, getOrder, cancelOrder,
  adminGetOrders, updateOrderStatus, getAnalytics
};
