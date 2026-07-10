const mongoose = require('mongoose');
const { ORDER_STATUSES, PAYMENT_STATUSES } = require('../config/constants');

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  image: String,
  price: { type: Number, required: true },
  discountPrice: Number,
  quantity: { type: Number, required: true, min: 1 },
  sku: String,
  unit: String
});

orderItemSchema.virtual('lineTotal').get(function () {
  return (this.discountPrice || this.price) * this.quantity;
});

const statusHistorySchema = new mongoose.Schema({
  status: { type: String, required: true },
  note: String,
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  timestamp: { type: Date, default: Date.now }
});

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true
  },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  items: [orderItemSchema],

  shippingAddress: {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    country: { type: String, default: 'Nigeria' },
    postalCode: String
  },

  delivery: {
    method: { type: String, enum: ['standard', 'express'], default: 'standard' },
    date: Date,
    timeSlot: String,
    fee: { type: Number, default: 0 },
    estimatedDelivery: Date,
    trackingCode: String,
    deliveredAt: Date,
    deliveryNote: String
  },

  payment: {
    method: {
      type: String,
      enum: ['paystack', 'flutterwave', 'card', 'bank_transfer', 'cash_on_delivery'],
      required: true
    },
    status: {
      type: String,
      enum: Object.values(PAYMENT_STATUSES),
      default: PAYMENT_STATUSES.PENDING
    },
    transactionId: String,
    reference: String,
    paidAt: Date,
    gateway: String,
    gatewayResponse: Object
  },

  coupon: {
    code: String,
    discountType: { type: String, enum: ['percentage', 'fixed', 'free_shipping'] },
    discountValue: Number,
    discountAmount: Number
  },

  pricing: {
    subtotal: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    couponDiscount: { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    total: { type: Number, required: true }
  },

  status: {
    type: String,
    enum: Object.values(ORDER_STATUSES),
    default: ORDER_STATUSES.PENDING
  },
  statusHistory: [statusHistorySchema],

  notes: String,
  adminNotes: String,
  cancellationReason: String,
  cancelledAt: Date,
  cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  isReviewed: { type: Boolean, default: false },

  invoice: {
    number: String,
    generatedAt: Date,
    url: String
  }

}, { timestamps: true, toJSON: { virtuals: true } });

// Auto-generate order number
orderSchema.pre('save', async function (next) {
  if (!this.orderNumber) {
    const count = await this.constructor.countDocuments();
    const date = new Date();
    const dateStr = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
    this.orderNumber = `FM-${dateStr}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

// Indexes
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ 'payment.status': 1 });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
