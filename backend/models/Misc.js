const mongoose = require('mongoose');

// ==================== CART ====================
const cartItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true, min: 1, default: 1 },
  price: Number, // snapshot at time of adding
  savedForLater: { type: Boolean, default: false }
}, { timestamps: true });

const cartSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  items: [cartItemSchema],
  coupon: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon' },
  sessionId: String // for guest carts
}, { timestamps: true });

cartSchema.virtual('totalItems').get(function () {
  return this.items.filter(i => !i.savedForLater).reduce((sum, i) => sum + i.quantity, 0);
});

// ==================== WISHLIST ====================
const wishlistSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  products: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }]
}, { timestamps: true });

// ==================== COUPON ====================
const couponSchema = new mongoose.Schema({
  code: {
    type: String,
    required: [true, 'Coupon code is required'],
    unique: true,
    uppercase: true,
    trim: true
  },
  description: String,
  type: {
    type: String,
    enum: ['percentage', 'fixed', 'free_shipping'],
    required: true
  },
  value: {
    type: Number,
    required: function () { return this.type !== 'free_shipping'; }
  },
  maxDiscount: Number, // cap for percentage discounts
  minOrderAmount: { type: Number, default: 0 },
  maxUses: Number,
  usedCount: { type: Number, default: 0 },
  usedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  perUserLimit: { type: Number, default: 1 },
  applicableCategories: [String],
  applicableProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  isActive: { type: Boolean, default: true },
  startDate: { type: Date, default: Date.now },
  endDate: { type: Date, required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

couponSchema.methods.isValid = function (orderAmount, userId) {
  const now = new Date();
  if (!this.isActive) return { valid: false, message: 'Coupon is inactive' };
  if (now < this.startDate) return { valid: false, message: 'Coupon is not yet active' };
  if (now > this.endDate) return { valid: false, message: 'Coupon has expired' };
  if (this.maxUses && this.usedCount >= this.maxUses) return { valid: false, message: 'Coupon usage limit reached' };
  if (orderAmount < this.minOrderAmount) return { valid: false, message: `Minimum order amount is ₦${this.minOrderAmount.toLocaleString()}` };
  const userUseCount = this.usedBy.filter(id => id.toString() === userId.toString()).length;
  if (userUseCount >= this.perUserLimit) return { valid: false, message: 'You have already used this coupon' };
  return { valid: true };
};

couponSchema.methods.calculateDiscount = function (orderAmount) {
  if (this.type === 'percentage') {
    const discount = (orderAmount * this.value) / 100;
    return this.maxDiscount ? Math.min(discount, this.maxDiscount) : discount;
  }
  if (this.type === 'fixed') return Math.min(this.value, orderAmount);
  if (this.type === 'free_shipping') return 0; // handled separately
  return 0;
};

// ==================== NOTIFICATION ====================
const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: ['order', 'delivery', 'promotion', 'system', 'low_stock', 'review'],
    required: true
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  data: Object, // additional data (orderId, productId, etc.)
  isRead: { type: Boolean, default: false },
  readAt: Date,
  actionUrl: String
}, { timestamps: true });

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

// ==================== SHOPPING LIST ====================
const shoppingListSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, maxlength: 100 },
  type: { type: String, enum: ['weekly', 'monthly', 'custom'], default: 'custom' },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: String, // allow custom items not in catalogue
    quantity: { type: Number, default: 1 },
    unit: String,
    isChecked: { type: Boolean, default: false }
  }],
  isShared: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = {
  Cart: mongoose.model('Cart', cartSchema),
  Wishlist: mongoose.model('Wishlist', wishlistSchema),
  Coupon: mongoose.model('Coupon', couponSchema),
  Notification: mongoose.model('Notification', notificationSchema),
  ShoppingList: mongoose.model('ShoppingList', shoppingListSchema)
};
