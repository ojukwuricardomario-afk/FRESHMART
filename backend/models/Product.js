const mongoose = require('mongoose');
const slugify = require('slugify');

const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  avatar: String,
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: { type: String, maxlength: 100 },
  comment: { type: String, required: true, maxlength: 1000 },
  images: [{ public_id: String, url: String }],
  isVerifiedPurchase: { type: Boolean, default: false },
  helpful: { type: Number, default: 0 },
  reported: { type: Boolean, default: false }
}, { timestamps: true });

const nutritionSchema = new mongoose.Schema({
  servingSize: String,
  calories: Number,
  totalFat: String,
  saturatedFat: String,
  cholesterol: String,
  sodium: String,
  totalCarbohydrate: String,
  dietaryFiber: String,
  totalSugars: String,
  protein: String,
  vitaminD: String,
  calcium: String,
  iron: String,
  potassium: String
});

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [200, 'Product name cannot exceed 200 characters']
  },
  slug: { type: String, unique: true },
  sku: {
    type: String,
    unique: true,
    required: [true, 'SKU is required'],
    uppercase: true
  },
  description: {
    type: String,
    required: [true, 'Product description is required'],
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  shortDescription: {
    type: String,
    maxlength: [300, 'Short description cannot exceed 300 characters']
  },
  ingredients: String,
  nutritionInfo: nutritionSchema,
  storageInfo: String,
  allergens: [String],

  category: {
    type: String,
    required: [true, 'Category is required']
  },
  subCategory: String,
  brand: {
    type: String,
    required: [true, 'Brand is required'],
    trim: true
  },
  tags: [{ type: String, lowercase: true }],

  images: [{
    public_id: String,
    url: { type: String, required: true },
    isMain: { type: Boolean, default: false }
  }],

  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  discountPrice: {
    type: Number,
    min: [0, 'Discount price cannot be negative']
  },
  discountPercentage: Number,

  unit: { type: String, default: 'piece' }, // piece, kg, liter, pack
  weight: Number, // in grams
  dimensions: {
    length: Number,
    width: Number,
    height: Number
  },

  stock: {
    type: Number,
    required: [true, 'Stock quantity is required'],
    min: [0, 'Stock cannot be negative'],
    default: 0
  },
  reservedStock: { type: Number, default: 0 }, // held for pending orders
  lowStockThreshold: { type: Number, default: 10 },
  trackInventory: { type: Boolean, default: true },

  // Food-specific
  expiryDate: Date,
  manufactureDate: Date,
  batchNumber: String,

  // Status
  isActive: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  isBestSeller: { type: Boolean, default: false },
  isNewArrival: { type: Boolean, default: false },
  isOnSale: { type: Boolean, default: false },
  isOrganic: { type: Boolean, default: false },

  // Flash sale
  flashSale: {
    isActive: { type: Boolean, default: false },
    price: Number,
    startTime: Date,
    endTime: Date,
    quantityLimit: Number,
    soldCount: { type: Number, default: 0 }
  },

  // Ratings
  ratings: { type: Number, default: 0 },
  numReviews: { type: Number, default: 0 },
  reviews: [reviewSchema],

  // Analytics
  views: { type: Number, default: 0 },
  salesCount: { type: Number, default: 0 },
  wishlistCount: { type: Number, default: 0 },

  // Shipping
  requiresShipping: { type: Boolean, default: true },
  freeShipping: { type: Boolean, default: false },

  // Related products
  relatedProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  frequentlyBoughtWith: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],

  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }

}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

// Virtuals
productSchema.virtual('availableStock').get(function () {
  return Math.max(0, this.stock - this.reservedStock);
});

productSchema.virtual('isInStock').get(function () {
  return this.availableStock > 0;
});

productSchema.virtual('isLowStock').get(function () {
  return this.availableStock > 0 && this.availableStock <= this.lowStockThreshold;
});

productSchema.virtual('effectivePrice').get(function () {
  if (this.flashSale?.isActive && new Date() < this.flashSale.endTime) {
    return this.flashSale.price;
  }
  return this.discountPrice || this.price;
});

// Pre-save: auto-generate slug and discount percentage
productSchema.pre('save', function (next) {
  if (this.isModified('name')) {
    this.slug = slugify(this.name, { lower: true, strict: true }) + '-' + Date.now();
  }
  if (this.discountPrice && this.price) {
    this.discountPercentage = Math.round(((this.price - this.discountPrice) / this.price) * 100);
    this.isOnSale = true;
  }
  next();
});

// Method: calculate average rating
productSchema.methods.calcAverageRating = function () {
  if (this.reviews.length === 0) {
    this.ratings = 0;
    this.numReviews = 0;
  } else {
    const total = this.reviews.reduce((sum, r) => sum + r.rating, 0);
    this.ratings = Math.round((total / this.reviews.length) * 10) / 10;
    this.numReviews = this.reviews.length;
  }
};

// Indexes
productSchema.index({ name: 'text', description: 'text', brand: 'text', tags: 'text' });
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ price: 1 });
productSchema.index({ ratings: -1 });
productSchema.index({ salesCount: -1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ slug: 1 });
productSchema.index({ sku: 1 });
productSchema.index({ isFeatured: 1, isActive: 1 });
productSchema.index({ isNewArrival: 1, isActive: 1 });
productSchema.index({ 'flashSale.isActive': 1, 'flashSale.endTime': 1 });

module.exports = mongoose.model('Product', productSchema);
