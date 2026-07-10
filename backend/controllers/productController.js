const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendResponse, paginate, buildProductFilter, buildSort } = require('../utils/apiHelpers');
const { PRODUCT_CATEGORIES } = require('../config/constants');

// @desc    Get all products with filtering, sorting, pagination
// @route   GET /api/products
// @access  Public
const getProducts = asyncHandler(async (req, res, next) => {
  const filter = buildProductFilter(req.query);
  const sort = buildSort(req.query.sortBy);

  const { results: products, pagination } = await paginate(Product, filter, {
    page: req.query.page,
    limit: req.query.limit,
    sort,
    populate: null
  });

  sendResponse(res, 200, 'Products retrieved', { products }, pagination);
});

// @desc    Get single product by slug
// @route   GET /api/products/:slug
// @access  Public
const getProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findOne({ slug: req.params.slug, isActive: true })
    .populate('reviews.user', 'firstName lastName avatar')
    .populate('relatedProducts', 'name slug images price discountPrice ratings')
    .populate('frequentlyBoughtWith', 'name slug images price discountPrice ratings');

  if (!product) {
    return next(new AppError('Product not found.', 404));
  }

  // Increment view count
  await Product.findByIdAndUpdate(product._id, { $inc: { views: 1 } });

  sendResponse(res, 200, 'Product retrieved', { product });
});

// @desc    Get featured products for home page
// @route   GET /api/products/home-data
// @access  Public
const getHomeProducts = asyncHandler(async (req, res, next) => {
  const [featured, bestSellers, newArrivals, flashSales, categories] = await Promise.all([
    Product.find({ isFeatured: true, isActive: true }).limit(8).select('name slug images price discountPrice ratings stock category brand'),
    Product.find({ isBestSeller: true, isActive: true }).sort({ salesCount: -1 }).limit(8).select('name slug images price discountPrice ratings stock category'),
    Product.find({ isNewArrival: true, isActive: true }).sort({ createdAt: -1 }).limit(8).select('name slug images price discountPrice ratings stock category'),
    Product.find({ 'flashSale.isActive': true, 'flashSale.endTime': { $gt: new Date() }, isActive: true })
      .limit(8).select('name slug images price discountPrice flashSale ratings stock'),
    Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 18 }
    ])
  ]);

  sendResponse(res, 200, 'Home data retrieved', {
    featured,
    bestSellers,
    newArrivals,
    flashSales,
    categories
  });
});

// @desc    Search products with autocomplete
// @route   GET /api/products/search
// @access  Public
const searchProducts = asyncHandler(async (req, res, next) => {
  const { q, limit = 10 } = req.query;

  if (!q || q.trim().length < 2) {
    return sendResponse(res, 200, 'Search results', { products: [], suggestions: [] });
  }

  const [products, suggestions] = await Promise.all([
    Product.find({
      $text: { $search: q },
      isActive: true
    }, { score: { $meta: 'textScore' } })
      .sort({ score: { $meta: 'textScore' } })
      .limit(parseInt(limit))
      .select('name slug images price discountPrice ratings category brand stock'),

    // Suggestions: distinct brands and categories matching query
    Product.aggregate([
      { $match: { isActive: true, name: { $regex: q, $options: 'i' } } },
      { $group: { _id: null, brands: { $addToSet: '$brand' }, categories: { $addToSet: '$category' } } }
    ])
  ]);

  sendResponse(res, 200, 'Search results', {
    products,
    suggestions: suggestions[0] ? {
      brands: suggestions[0].brands.slice(0, 5),
      categories: suggestions[0].categories.slice(0, 5)
    } : { brands: [], categories: [] }
  });
});

// @desc    Get products by category
// @route   GET /api/products/category/:category
// @access  Public
const getProductsByCategory = asyncHandler(async (req, res, next) => {
  const filter = buildProductFilter({ ...req.query, category: req.params.category });
  const sort = buildSort(req.query.sortBy);

  const [{ results: products, pagination }, brands] = await Promise.all([
    paginate(Product, filter, { page: req.query.page, limit: req.query.limit, sort }),
    Product.distinct('brand', { category: req.params.category, isActive: true })
  ]);

  sendResponse(res, 200, 'Category products retrieved', { products, brands }, pagination);
});

// @desc    Add product review
// @route   POST /api/products/:id/reviews
// @access  Private
const addReview = asyncHandler(async (req, res, next) => {
  const { rating, title, comment } = req.body;
  const product = await Product.findById(req.params.id);

  if (!product) return next(new AppError('Product not found.', 404));

  // Check if already reviewed
  const alreadyReviewed = product.reviews.find(r => r.user.toString() === req.user.id.toString());
  if (alreadyReviewed) {
    return next(new AppError('You have already reviewed this product.', 400));
  }

  const review = {
    user: req.user.id,
    name: req.user.fullName,
    rating: Number(rating),
    title,
    comment,
    isVerifiedPurchase: false // TODO: check if user bought this product
  };

  product.reviews.push(review);
  product.calcAverageRating();
  await product.save();

  sendResponse(res, 201, 'Review added successfully!', { review });
});

// @desc    Get categories list
// @route   GET /api/products/categories
// @access  Public
const getCategories = asyncHandler(async (req, res, next) => {
  sendResponse(res, 200, 'Categories retrieved', { categories: PRODUCT_CATEGORIES });
});

// ==================== ADMIN CONTROLLERS ====================

// @desc    Create product (admin)
// @route   POST /api/admin/products
// @access  Admin
const createProduct = asyncHandler(async (req, res, next) => {
  req.body.createdBy = req.user.id;

  // Handle images from multer
  if (req.files?.length) {
    req.body.images = req.files.map((file, i) => ({
      url: `/uploads/${file.filename}`,
      isMain: i === 0
    }));
  }

  const product = await Product.create(req.body);
  sendResponse(res, 201, 'Product created successfully!', { product });
});

// @desc    Update product (admin)
// @route   PUT /api/admin/products/:id
// @access  Admin
const updateProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  if (!product) return next(new AppError('Product not found.', 404));

  sendResponse(res, 200, 'Product updated successfully!', { product });
});

// @desc    Delete product (admin)
// @route   DELETE /api/admin/products/:id
// @access  Admin
const deleteProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id);
  if (!product) return next(new AppError('Product not found.', 404));

  // Soft delete
  product.isActive = false;
  await product.save();

  sendResponse(res, 200, 'Product deleted successfully.');
});

// @desc    Get all products for admin (including inactive)
// @route   GET /api/admin/products
// @access  Admin
const adminGetProducts = asyncHandler(async (req, res, next) => {
  const filter = {};
  if (req.query.category) filter.category = req.query.category;
  if (req.query.brand) filter.brand = req.query.brand;
  if (req.query.status === 'active') filter.isActive = true;
  if (req.query.status === 'inactive') filter.isActive = false;
  if (req.query.lowStock) filter.stock = { $lte: 10, $gt: 0 };
  if (req.query.outOfStock) filter.stock = 0;

  const { results: products, pagination } = await paginate(Product, filter, {
    page: req.query.page,
    limit: req.query.limit || 20,
    sort: { createdAt: -1 }
  });

  sendResponse(res, 200, 'Products retrieved', { products }, pagination);
});

module.exports = {
  getProducts,
  getProduct,
  getHomeProducts,
  searchProducts,
  getProductsByCategory,
  addReview,
  getCategories,
  createProduct,
  updateProduct,
  deleteProduct,
  adminGetProducts
};
