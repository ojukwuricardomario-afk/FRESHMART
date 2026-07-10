/**
 * FreshMart API Client
 * Centralized module for all API calls
 */

const API_BASE = '/api';

// Auth token management
const auth = {
  getToken: () => localStorage.getItem('fm_token'),
  setToken: (token) => localStorage.setItem('fm_token', token),
  removeToken: () => localStorage.removeItem('fm_token'),
  getUser: () => {
    const u = localStorage.getItem('fm_user');
    return u ? JSON.parse(u) : null;
  },
  setUser: (user) => localStorage.setItem('fm_user', JSON.stringify(user)),
  removeUser: () => localStorage.removeItem('fm_user'),
  isLoggedIn: () => !!localStorage.getItem('fm_token'),
  isAdmin: () => {
    const user = auth.getUser();
    return user && (user.role === 'admin' || user.role === 'superadmin');
  }
};

// Base fetch wrapper
const request = async (endpoint, options = {}) => {
  const token = auth.getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers
  };

  const config = {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  };

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, config);
    const data = await res.json();

    if (!res.ok) {
      throw { status: res.status, message: data.message || 'Request failed', data };
    }

    return data;
  } catch (err) {
    if (err.status === 401) {
      auth.removeToken();
      auth.removeUser();
      // Redirect to login if not already there
      if (!window.location.pathname.includes('login')) {
        window.location.href = '/pages/auth.html?redirect=' + encodeURIComponent(window.location.href);
      }
    }
    throw err;
  }
};

const get = (endpoint, params) => {
  const url = params ? `${endpoint}?${new URLSearchParams(params)}` : endpoint;
  return request(url, { method: 'GET' });
};

const post = (endpoint, body) => request(endpoint, { method: 'POST', body });
const put = (endpoint, body) => request(endpoint, { method: 'PUT', body });
const del = (endpoint) => request(endpoint, { method: 'DELETE' });

// ==================== AUTH API ====================
const authApi = {
  register: (data) => post('/auth/register', data),
  login: (data) => post('/auth/login', data),
  logout: () => get('/auth/logout'),
  getMe: () => get('/auth/me'),
  forgotPassword: (email) => post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => put(`/auth/reset-password/${token}`, { password }),
  updatePassword: (data) => put('/auth/update-password', data),
  verifyEmail: (token) => get(`/auth/verify-email/${token}`)
};

// ==================== PRODUCTS API ====================
const productsApi = {
  getAll: (params) => get('/products', params),
  getOne: (slug) => get(`/products/${slug}`),
  getHomeData: () => get('/products/home-data'),
  search: (q, limit) => get('/products/search', { q, limit }),
  getByCategory: (category, params) => get(`/products/category/${encodeURIComponent(category)}`, params),
  getCategories: () => get('/products/categories'),
  addReview: (id, data) => post(`/products/${id}/reviews`, data)
};

// ==================== CART API ====================
const cartApi = {
  get: () => get('/cart'),
  add: (productId, quantity = 1) => post('/cart/add', { productId, quantity }),
  update: (itemId, quantity) => put(`/cart/update/${itemId}`, { quantity }),
  remove: (itemId) => del(`/cart/remove/${itemId}`),
  saveForLater: (itemId) => put(`/cart/save-for-later/${itemId}`),
  applyCoupon: (code) => post('/cart/coupon', { code }),
  removeCoupon: () => del('/cart/coupon'),
  clear: () => del('/cart/clear')
};

// ==================== WISHLIST API ====================
const wishlistApi = {
  get: () => get('/wishlist'),
  toggle: (productId) => post('/wishlist/toggle', { productId }),
  moveToCart: (productId) => post(`/wishlist/move-to-cart/${productId}`)
};

// ==================== ORDERS API ====================
const ordersApi = {
  create: (data) => post('/orders', data),
  getAll: (params) => get('/orders', params),
  getOne: (id) => get(`/orders/${id}`),
  cancel: (id, reason) => put(`/orders/${id}/cancel`, { reason })
};

// ==================== USER API ====================
const userApi = {
  updateProfile: (data) => put('/user/profile', data),
  addAddress: (data) => post('/user/addresses', data),
  deleteAddress: (id) => del(`/user/addresses/${id}`)
};

// ==================== NOTIFICATIONS API ====================
const notificationsApi = {
  getAll: () => get('/notifications'),
  markAllRead: () => put('/notifications/read-all')
};

// ==================== ADMIN API ====================
const adminApi = {
  getAnalytics: () => get('/admin/analytics'),
  getOrders: (params) => get('/admin/orders', params),
  updateOrderStatus: (id, status, note) => put(`/admin/orders/${id}/status`, { status, note }),
  getProducts: (params) => get('/admin/products', params),
  createProduct: (data) => post('/admin/products', data),
  updateProduct: (id, data) => put(`/admin/products/${id}`, data),
  deleteProduct: (id) => del(`/admin/products/${id}`),
  getCustomers: (params) => get('/admin/customers', params),
  suspendCustomer: (id, suspend) => put(`/admin/customers/${id}/suspend`, { suspend }),
  getCoupons: (params) => get('/admin/coupons', params),
  createCoupon: (data) => post('/admin/coupons', data)
};

// ==================== LOCAL STATE ====================
const localCart = {
  get: () => {
    const c = localStorage.getItem('fm_cart');
    return c ? JSON.parse(c) : [];
  },
  set: (items) => localStorage.setItem('fm_cart', JSON.stringify(items)),
  getCount: () => {
    const items = localCart.get();
    return items.reduce((sum, i) => sum + i.quantity, 0);
  }
};

const localWishlist = {
  get: () => {
    const w = localStorage.getItem('fm_wishlist');
    return w ? JSON.parse(w) : [];
  },
  toggle: (productId) => {
    const list = localWishlist.get();
    const idx = list.indexOf(productId);
    if (idx > -1) list.splice(idx, 1);
    else list.push(productId);
    localStorage.setItem('fm_wishlist', JSON.stringify(list));
    return idx === -1; // true if added
  },
  has: (productId) => localWishlist.get().includes(productId)
};

// ==================== RECENTLY VIEWED ====================
const recentlyViewed = {
  add: (productId) => {
    const items = recentlyViewed.get();
    const filtered = items.filter(id => id !== productId);
    filtered.unshift(productId);
    localStorage.setItem('fm_recently_viewed', JSON.stringify(filtered.slice(0, 20)));
  },
  get: () => {
    const r = localStorage.getItem('fm_recently_viewed');
    return r ? JSON.parse(r) : [];
  }
};

export {
  auth, authApi, productsApi, cartApi, wishlistApi,
  ordersApi, userApi, notificationsApi, adminApi,
  localCart, localWishlist, recentlyViewed
};
