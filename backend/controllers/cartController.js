const Product = require('../models/Product');
const { Cart, Wishlist, Coupon } = require('../models/Misc');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendResponse } = require('../utils/apiHelpers');
const { TAX_RATE, DELIVERY_FEES } = require('../config/constants');

// Helper: calculate cart totals
const calculateTotals = async (cart, couponDoc = null) => {
  let subtotal = 0;

  const populatedItems = await Promise.all(
    cart.items.filter(i => !i.savedForLater).map(async item => {
      const product = await Product.findById(item.product).select('name images price discountPrice stock isActive');
      if (!product || !product.isActive) return null;
      const price = product.discountPrice || product.price;
      const lineTotal = price * item.quantity;
      subtotal += lineTotal;
      return { ...item.toObject(), productData: product, effectivePrice: price, lineTotal };
    })
  );

  const validItems = populatedItems.filter(Boolean);
  let couponDiscount = 0;

  if (couponDoc) {
    couponDiscount = couponDoc.calculateDiscount(subtotal);
  }

  const afterCoupon = subtotal - couponDiscount;
  const deliveryFee = afterCoupon >= DELIVERY_FEES.FREE_THRESHOLD ? 0 : DELIVERY_FEES.STANDARD;
  const tax = Math.round(afterCoupon * TAX_RATE);
  const total = afterCoupon + deliveryFee + tax;

  return { items: validItems, subtotal, couponDiscount, deliveryFee, tax, total };
};

// @desc    Get user cart
// @route   GET /api/cart
// @access  Private
const getCart = asyncHandler(async (req, res, next) => {
  let cart = await Cart.findOne({ user: req.user.id });

  if (!cart) {
    cart = await Cart.create({ user: req.user.id, items: [] });
  }

  let couponDoc = null;
  if (cart.coupon) {
    couponDoc = await Coupon.findById(cart.coupon);
  }

  const totals = await calculateTotals(cart, couponDoc);
  sendResponse(res, 200, 'Cart retrieved', { cart, ...totals });
});

// @desc    Add item to cart
// @route   POST /api/cart/add
// @access  Private
const addToCart = asyncHandler(async (req, res, next) => {
  const { productId, quantity = 1 } = req.body;

  const product = await Product.findById(productId);
  if (!product || !product.isActive) return next(new AppError('Product not found.', 404));
  if (product.stock < quantity) return next(new AppError(`Only ${product.stock} units available.`, 400));

  let cart = await Cart.findOne({ user: req.user.id });
  if (!cart) cart = await Cart.create({ user: req.user.id, items: [] });

  const existingItem = cart.items.find(i => i.product.toString() === productId && !i.savedForLater);

  if (existingItem) {
    const newQty = existingItem.quantity + parseInt(quantity);
    if (newQty > product.stock) return next(new AppError(`Only ${product.stock} units available.`, 400));
    existingItem.quantity = newQty;
    existingItem.price = product.discountPrice || product.price;
  } else {
    cart.items.push({
      product: productId,
      quantity: parseInt(quantity),
      price: product.discountPrice || product.price
    });
  }

  await cart.save();

  const totals = await calculateTotals(cart);
  sendResponse(res, 200, 'Item added to cart!', { cart, ...totals });
});

// @desc    Update cart item quantity
// @route   PUT /api/cart/update/:itemId
// @access  Private
const updateCartItem = asyncHandler(async (req, res, next) => {
  const { quantity } = req.body;
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) return next(new AppError('Cart not found.', 404));

  const item = cart.items.id(req.params.itemId);
  if (!item) return next(new AppError('Item not found in cart.', 404));

  if (quantity <= 0) {
    item.remove();
  } else {
    const product = await Product.findById(item.product);
    if (quantity > product.stock) return next(new AppError(`Only ${product.stock} units available.`, 400));
    item.quantity = parseInt(quantity);
  }

  await cart.save();
  const totals = await calculateTotals(cart);
  sendResponse(res, 200, 'Cart updated!', { cart, ...totals });
});

// @desc    Remove item from cart
// @route   DELETE /api/cart/remove/:itemId
// @access  Private
const removeFromCart = asyncHandler(async (req, res, next) => {
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) return next(new AppError('Cart not found.', 404));

  cart.items = cart.items.filter(i => i._id.toString() !== req.params.itemId);
  await cart.save();

  const totals = await calculateTotals(cart);
  sendResponse(res, 200, 'Item removed from cart.', { cart, ...totals });
});

// @desc    Save item for later / move to cart
// @route   PUT /api/cart/save-for-later/:itemId
// @access  Private
const saveForLater = asyncHandler(async (req, res, next) => {
  const cart = await Cart.findOne({ user: req.user.id });
  const item = cart.items.id(req.params.itemId);
  if (!item) return next(new AppError('Item not found.', 404));

  item.savedForLater = !item.savedForLater;
  await cart.save();

  sendResponse(res, 200, item.savedForLater ? 'Saved for later.' : 'Moved to cart.', { cart });
});

// @desc    Apply coupon
// @route   POST /api/cart/coupon
// @access  Private
const applyCoupon = asyncHandler(async (req, res, next) => {
  const { code } = req.body;

  const coupon = await Coupon.findOne({ code: code.toUpperCase() });
  if (!coupon) return next(new AppError('Invalid coupon code.', 400));

  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) return next(new AppError('Cart not found.', 404));

  const totals = await calculateTotals(cart);
  const validation = coupon.isValid(totals.subtotal, req.user.id);

  if (!validation.valid) return next(new AppError(validation.message, 400));

  cart.coupon = coupon._id;
  await cart.save();

  const newTotals = await calculateTotals(cart, coupon);
  sendResponse(res, 200, `Coupon "${code}" applied! You saved ₦${newTotals.couponDiscount.toLocaleString()}`, {
    cart,
    coupon: { code: coupon.code, type: coupon.type, value: coupon.value },
    ...newTotals
  });
});

// @desc    Remove coupon
// @route   DELETE /api/cart/coupon
// @access  Private
const removeCoupon = asyncHandler(async (req, res, next) => {
  const cart = await Cart.findOne({ user: req.user.id });
  cart.coupon = undefined;
  await cart.save();

  const totals = await calculateTotals(cart);
  sendResponse(res, 200, 'Coupon removed.', { cart, ...totals });
});

// @desc    Clear cart
// @route   DELETE /api/cart/clear
// @access  Private
const clearCart = asyncHandler(async (req, res, next) => {
  await Cart.findOneAndUpdate({ user: req.user.id }, { items: [], coupon: undefined });
  sendResponse(res, 200, 'Cart cleared.');
});

// ==================== WISHLIST ====================

// @desc    Get wishlist
// @route   GET /api/wishlist
// @access  Private
const getWishlist = asyncHandler(async (req, res, next) => {
  let wishlist = await Wishlist.findOne({ user: req.user.id })
    .populate('products', 'name slug images price discountPrice ratings stock isActive');

  if (!wishlist) wishlist = await Wishlist.create({ user: req.user.id, products: [] });

  sendResponse(res, 200, 'Wishlist retrieved', { wishlist });
});

// @desc    Toggle product in wishlist
// @route   POST /api/wishlist/toggle
// @access  Private
const toggleWishlist = asyncHandler(async (req, res, next) => {
  const { productId } = req.body;

  const product = await Product.findById(productId);
  if (!product) return next(new AppError('Product not found.', 404));

  let wishlist = await Wishlist.findOne({ user: req.user.id });
  if (!wishlist) wishlist = await Wishlist.create({ user: req.user.id, products: [] });

  const isInWishlist = wishlist.products.includes(productId);

  if (isInWishlist) {
    wishlist.products.pull(productId);
    await Product.findByIdAndUpdate(productId, { $inc: { wishlistCount: -1 } });
  } else {
    wishlist.products.push(productId);
    await Product.findByIdAndUpdate(productId, { $inc: { wishlistCount: 1 } });
  }

  await wishlist.save();
  sendResponse(res, 200, isInWishlist ? 'Removed from wishlist.' : 'Added to wishlist!', {
    inWishlist: !isInWishlist
  });
});

// @desc    Move wishlist item to cart
// @route   POST /api/wishlist/move-to-cart/:productId
// @access  Private
const moveToCart = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;

  // Add to cart
  req.body = { productId, quantity: 1 };
  await addToCart(req, res, next);

  // Remove from wishlist
  await Wishlist.findOneAndUpdate(
    { user: req.user.id },
    { $pull: { products: productId } }
  );
});

module.exports = {
  getCart, addToCart, updateCartItem, removeFromCart,
  saveForLater, applyCoupon, removeCoupon, clearCart,
  getWishlist, toggleWishlist, moveToCart
};
