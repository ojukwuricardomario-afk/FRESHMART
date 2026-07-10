// Standard API response format
const sendResponse = (res, statusCode, message, data = null, meta = null) => {
  const response = { success: true, message };
  if (data !== null) response.data = data;
  if (meta !== null) response.meta = meta;
  return res.status(statusCode).json(response);
};

// Pagination helper
const paginate = async (Model, query = {}, options = {}) => {
  const page = parseInt(options.page) || 1;
  const limit = Math.min(parseInt(options.limit) || 12, 100);
  const skip = (page - 1) * limit;
  const sort = options.sort || { createdAt: -1 };
  const populate = options.populate || null;

  let queryBuilder = Model.find(query).sort(sort).skip(skip).limit(limit);
  if (populate) queryBuilder = queryBuilder.populate(populate);

  const [results, total] = await Promise.all([
    queryBuilder,
    Model.countDocuments(query)
  ]);

  return {
    results,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      hasNext: page < Math.ceil(total / limit),
      hasPrev: page > 1
    }
  };
};

// Build product filter from query params
const buildProductFilter = (queryParams) => {
  const filter = { isActive: true };
  const {
    category, brand, minPrice, maxPrice, rating,
    inStock, search, isOnSale, isFeatured, isNewArrival,
    isOrganic, tags
  } = queryParams;

  if (category) filter.category = { $in: Array.isArray(category) ? category : [category] };
  if (brand) filter.brand = { $in: Array.isArray(brand) ? brand : [brand] };
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = parseFloat(minPrice);
    if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
  }
  if (rating) filter.ratings = { $gte: parseFloat(rating) };
  if (inStock === 'true') filter.stock = { $gt: 0 };
  if (isOnSale === 'true') filter.isOnSale = true;
  if (isFeatured === 'true') filter.isFeatured = true;
  if (isNewArrival === 'true') filter.isNewArrival = true;
  if (isOrganic === 'true') filter.isOrganic = true;
  if (tags) filter.tags = { $in: Array.isArray(tags) ? tags : [tags] };
  if (search) filter.$text = { $search: search };

  return filter;
};

// Build sort from query
const buildSort = (sortBy) => {
  const sortMap = {
    'price_asc': { price: 1 },
    'price_desc': { price: -1 },
    'best_selling': { salesCount: -1 },
    'most_popular': { views: -1 },
    'newest': { createdAt: -1 },
    'highest_rated': { ratings: -1 },
    'name_asc': { name: 1 },
    'name_desc': { name: -1 }
  };
  return sortMap[sortBy] || { createdAt: -1 };
};

module.exports = { sendResponse, paginate, buildProductFilter, buildSort };
