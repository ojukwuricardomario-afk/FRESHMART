// Application constants
module.exports = {
  // Pagination
  DEFAULT_PAGE_SIZE: 12,
  MAX_PAGE_SIZE: 100,

  // Product
  PRODUCT_CATEGORIES: [
    'Fruits & Vegetables',
    'Dairy & Eggs',
    'Meat & Seafood',
    'Bakery & Bread',
    'Beverages',
    'Snacks & Chips',
    'Frozen Foods',
    'Canned Goods',
    'Condiments & Sauces',
    'Cereals & Breakfast',
    'Pasta & Rice',
    'Cleaning & Household',
    'Personal Care',
    'Baby Products',
    'Pet Supplies',
    'Health & Wellness',
    'Organic & Natural',
    'International Foods'
  ],

  // Order statuses
  ORDER_STATUSES: {
    PENDING: 'pending',
    CONFIRMED: 'confirmed',
    PROCESSING: 'processing',
    PACKED: 'packed',
    OUT_FOR_DELIVERY: 'out_for_delivery',
    DELIVERED: 'delivered',
    CANCELLED: 'cancelled',
    REFUNDED: 'refunded'
  },

  // Payment methods
  PAYMENT_METHODS: ['paystack', 'flutterwave', 'card', 'bank_transfer', 'cash_on_delivery'],

  // Payment statuses
  PAYMENT_STATUSES: {
    PENDING: 'pending',
    PAID: 'paid',
    FAILED: 'failed',
    REFUNDED: 'refunded'
  },

  // Delivery time slots
  DELIVERY_SLOTS: [
    { id: 'morning', label: '8:00 AM - 12:00 PM', available: true },
    { id: 'afternoon', label: '12:00 PM - 4:00 PM', available: true },
    { id: 'evening', label: '4:00 PM - 8:00 PM', available: true },
    { id: 'express', label: 'Express (2 hours)', available: true, extraCharge: 500 }
  ],

  // User roles
  ROLES: {
    USER: 'user',
    ADMIN: 'admin',
    SUPER_ADMIN: 'superadmin'
  },

  // Coupon types
  COUPON_TYPES: {
    PERCENTAGE: 'percentage',
    FIXED: 'fixed',
    FREE_SHIPPING: 'free_shipping'
  },

  // Tax rate (14% VAT for Nigeria)
  TAX_RATE: 0.075,

  // Delivery fees
  DELIVERY_FEES: {
    STANDARD: 800,
    EXPRESS: 1500,
    FREE_THRESHOLD: 15000  // Free delivery above this amount
  },

  // Low stock threshold
  LOW_STOCK_THRESHOLD: 10,

  // Image upload limits
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],

  // Cache TTL (seconds)
  CACHE_TTL: {
    PRODUCTS: 300,      // 5 minutes
    CATEGORIES: 3600,   // 1 hour
    HOME: 180           // 3 minutes
  }
};
