/**
 * FreshMart Navbar Component
 * Handles: sticky nav, search autocomplete, cart dropdown,
 *          user menu, categories dropdown, dark mode, mobile drawer
 */
import { auth, cartApi, wishlistApi, productsApi, notificationsApi } from './api.js';
import { toast, debounce, updateCartBadge, updateWishlistBadge, themeManager, fmt } from './ui.js';

const CATEGORIES_ICONS = {
  'Fruits & Vegetables': '🥦', 'Dairy & Eggs': '🥛', 'Meat & Seafood': '🥩',
  'Bakery & Bread': '🍞', 'Beverages': '🥤', 'Snacks & Chips': '🍿',
  'Frozen Foods': '🧊', 'Canned Goods': '🥫', 'Condiments & Sauces': '🫙',
  'Cereals & Breakfast': '🥣', 'Pasta & Rice': '🍚', 'Cleaning & Household': '🧹',
  'Personal Care': '🧴', 'Baby Products': '👶', 'Pet Supplies': '🐾',
  'Health & Wellness': '💊', 'Organic & Natural': '🌱', 'International Foods': '🌍'
};

class Navbar {
  constructor() {
    this.isCartOpen = false;
    this.isUserMenuOpen = false;
    this.isCategoriesOpen = false;
    this.searchTimeout = null;
    this.cartData = null;
    this.init();
  }

  async init() {
    themeManager.init();
    this.render();
    this.attachEvents();
    await this.loadUserState();
  }

  render() {
    const isLoggedIn = auth.isLoggedIn();
    const user = auth.getUser();

    const navHTML = `
      <!-- Top Bar -->
      <div class="navbar-top">
        <div class="container">
          <div style="display:flex;align-items:center;gap:16px">
            <span>📍 Deliver to: <strong>Lagos, Nigeria</strong></span>
            <span>|</span>
            <a href="/pages/track-order.html">Track Order</a>
          </div>
          <div style="display:flex;align-items:center;gap:16px">
            <span>📞 +234-800-FRESHMART</span>
            <span>|</span>
            <a href="/pages/help.html">Help Center</a>
            <span>|</span>
            <button id="theme-toggle" style="background:none;color:inherit;font-size:14px;cursor:pointer;" title="Toggle dark mode">
              ${themeManager.get() === 'dark' ? '☀️' : '🌙'}
            </button>
          </div>
        </div>
      </div>

      <!-- Main Nav -->
      <div class="navbar-main">
        <div class="container">
          <!-- Mobile menu button -->
          <button class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Menu">☰</button>

          <!-- Logo -->
          <a href="/" class="navbar-logo">
            <div class="logo-icon">🛒</div>
            <span class="logo-text">Fresh<span>Mart</span></span>
          </a>

          <!-- Categories Button -->
          <button class="nav-categories-btn" id="categories-btn">
            <div class="hamburger"><span></span><span></span><span></span></div>
            All Categories
            <span style="font-size:10px;opacity:0.7">▼</span>
          </button>

          <!-- Search Bar -->
          <div class="navbar-search" id="navbar-search">
            <div class="search-form" role="search">
              <select class="search-category-select" id="search-category" aria-label="Category">
                <option value="">All Categories</option>
                ${Object.keys(CATEGORIES_ICONS).map(c => `<option value="${c}">${c}</option>`).join('')}
              </select>
              <input type="search" class="search-input" id="search-input"
                placeholder="Search for groceries, fresh produce..." autocomplete="off"
                aria-label="Search products">
              <button class="search-btn" id="search-btn" aria-label="Search">🔍</button>
            </div>
            <div class="search-dropdown" id="search-dropdown" role="listbox"></div>
          </div>

          <!-- Icons -->
          <div class="navbar-icons">
            <!-- Wishlist -->
            <div class="relative">
              <a href="/pages/wishlist.html" class="nav-icon-btn" title="Wishlist" aria-label="Wishlist">
                🤍
                <span class="nav-badge" data-wishlist-count style="display:none">0</span>
              </a>
            </div>

            <!-- Cart -->
            <div class="relative" id="cart-wrapper">
              <button class="nav-icon-btn" id="cart-btn" aria-label="Shopping cart" aria-expanded="false">
                🛒
                <span class="nav-badge" data-cart-count style="display:none">0</span>
              </button>
              <div class="mini-cart" id="mini-cart" role="dialog" aria-label="Cart">
                <div class="mini-cart-header">🛒 Your Cart</div>
                <div class="mini-cart-items" id="mini-cart-items"></div>
                <div class="mini-cart-footer" id="mini-cart-footer"></div>
              </div>
            </div>

            <!-- Notifications -->
            ${isLoggedIn ? `
            <div class="relative">
              <button class="nav-icon-btn" id="notifications-btn" aria-label="Notifications">
                🔔
                <span class="nav-badge" id="notification-badge" style="display:none">0</span>
              </button>
            </div>` : ''}

            <!-- User Menu -->
            <div class="relative" id="user-wrapper">
              ${isLoggedIn ? `
                <button class="nav-icon-btn" id="user-menu-btn" aria-label="Account" aria-expanded="false">
                  👤
                </button>
                <div class="user-dropdown" id="user-dropdown">
                  <div class="user-dropdown-header">
                    <div class="user-dropdown-name">${user?.firstName} ${user?.lastName || ''}</div>
                    <div class="user-dropdown-email">${user?.email || ''}</div>
                  </div>
                  <a href="/pages/dashboard.html" class="user-dropdown-item"><span class="icon">📊</span>Dashboard</a>
                  <a href="/pages/dashboard.html#orders" class="user-dropdown-item"><span class="icon">📦</span>My Orders</a>
                  <a href="/pages/dashboard.html#wishlist" class="user-dropdown-item"><span class="icon">🤍</span>Wishlist</a>
                  <a href="/pages/dashboard.html#addresses" class="user-dropdown-item"><span class="icon">📍</span>Saved Addresses</a>
                  <a href="/pages/dashboard.html#profile" class="user-dropdown-item"><span class="icon">⚙️</span>Account Settings</a>
                  ${auth.isAdmin() ? '<div class="user-dropdown-divider"></div><a href="/admin" class="user-dropdown-item"><span class="icon">🔧</span>Admin Panel</a>' : ''}
                  <div class="user-dropdown-divider"></div>
                  <button class="user-dropdown-item logout" id="logout-btn"><span class="icon">🚪</span>Sign Out</button>
                </div>
              ` : `
                <a href="/pages/auth.html" class="btn btn-primary btn-sm" style="white-space:nowrap">Sign In</a>
              `}
            </div>
          </div>
        </div>
      </div>

      <!-- Categories Mega Menu -->
      <div class="categories-dropdown" id="categories-dropdown">
        <div class="container">
          ${Object.entries(CATEGORIES_ICONS).map(([cat, icon]) => `
            <a href="/pages/products.html?category=${encodeURIComponent(cat)}" class="category-item">
              <span class="category-item__icon">${icon}</span>
              <span class="category-item__name">${cat}</span>
            </a>
          `).join('')}
        </div>
      </div>

      <!-- Secondary Nav Strip -->
      <div class="navbar-secondary">
        <div class="container">
          ${Object.entries(CATEGORIES_ICONS).slice(0, 10).map(([cat, icon]) =>
            `<a href="/pages/products.html?category=${encodeURIComponent(cat)}" class="nav-cat-link">${icon} ${cat}</a>`
          ).join('')}
        </div>
      </div>

      <!-- Mobile Drawer -->
      <div class="mobile-drawer" id="mobile-drawer">
        <div class="mobile-drawer-overlay" id="drawer-overlay"></div>
        <div class="mobile-drawer-panel">
          <div style="padding:20px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center">
            <span style="font-weight:700;font-size:18px">Menu</span>
            <button id="drawer-close" style="font-size:24px;background:none">×</button>
          </div>
          ${isLoggedIn ? `
            <div style="padding:16px 20px;background:var(--yellow-50, #fffbeb);border-bottom:1px solid var(--border)">
              <div style="font-weight:700">${user?.firstName} ${user?.lastName || ''}</div>
              <div style="font-size:13px;color:var(--text-muted)">${user?.email || ''}</div>
            </div>` : `
            <div style="padding:16px 20px;display:flex;gap:8px">
              <a href="/pages/auth.html" class="btn btn-primary" style="flex:1;font-size:14px">Sign In</a>
              <a href="/pages/auth.html?mode=register" class="btn btn-outline" style="flex:1;font-size:14px">Register</a>
            </div>`}
          <div style="padding:8px 0">
            ${Object.entries(CATEGORIES_ICONS).map(([cat, icon]) => `
              <a href="/pages/products.html?category=${encodeURIComponent(cat)}"
                style="display:flex;align-items:center;gap:12px;padding:12px 20px;font-size:14px;border-bottom:1px solid var(--border);text-decoration:none;color:var(--text-primary)">
                <span style="font-size:22px">${icon}</span>${cat}
              </a>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    // Insert into #navbar placeholder
    const navbar = document.getElementById('navbar');
    if (navbar) {
      navbar.innerHTML = navHTML;
    } else {
      // Create navbar element
      const nav = document.createElement('nav');
      nav.id = 'navbar';
      nav.className = 'navbar';
      nav.innerHTML = navHTML;
      document.body.insertBefore(nav, document.body.firstChild);
    }
  }

  attachEvents() {
    // Scroll - sticky effect
    window.addEventListener('scroll', () => {
      const navbar = document.querySelector('.navbar');
      navbar?.classList.toggle('scrolled', window.scrollY > 20);
    });

    // Theme toggle
    document.getElementById('theme-toggle')?.addEventListener('click', () => {
      const theme = themeManager.toggle();
      document.getElementById('theme-toggle').textContent = theme === 'dark' ? '☀️' : '🌙';
    });

    // Mobile menu
    document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
      document.getElementById('mobile-drawer').classList.add('active');
    });
    document.getElementById('drawer-overlay')?.addEventListener('click', () => {
      document.getElementById('mobile-drawer').classList.remove('active');
    });
    document.getElementById('drawer-close')?.addEventListener('click', () => {
      document.getElementById('mobile-drawer').classList.remove('active');
    });

    // Categories dropdown
    document.getElementById('categories-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.isCategoriesOpen = !this.isCategoriesOpen;
      document.getElementById('categories-dropdown').classList.toggle('active', this.isCategoriesOpen);
    });

    // Cart toggle
    document.getElementById('cart-btn')?.addEventListener('click', async (e) => {
      e.stopPropagation();
      this.isCartOpen = !this.isCartOpen;
      document.getElementById('mini-cart').classList.toggle('active', this.isCartOpen);
      if (this.isCartOpen) await this.loadCart();
    });

    // User menu toggle
    document.getElementById('user-menu-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.isUserMenuOpen = !this.isUserMenuOpen;
      document.getElementById('user-dropdown')?.classList.toggle('active', this.isUserMenuOpen);
    });

    // Close all dropdowns on outside click
    document.addEventListener('click', () => {
      this.isCartOpen = false;
      this.isUserMenuOpen = false;
      this.isCategoriesOpen = false;
      document.getElementById('mini-cart')?.classList.remove('active');
      document.getElementById('user-dropdown')?.classList.remove('active');
      document.getElementById('categories-dropdown')?.classList.remove('active');
      document.getElementById('search-dropdown')?.classList.remove('active');
    });

    // Logout
    document.getElementById('logout-btn')?.addEventListener('click', async () => {
      try {
        await cartApi.get(); // pre-sync
      } catch(e) {}
      auth.removeToken();
      auth.removeUser();
      toast.success('Signed out successfully!');
      setTimeout(() => window.location.href = '/', 800);
    });

    // Search
    const searchInput = document.getElementById('search-input');
    const searchDropdown = document.getElementById('search-dropdown');

    searchInput?.addEventListener('input', debounce(async (e) => {
      const q = e.target.value.trim();
      if (q.length < 2) { searchDropdown.classList.remove('active'); return; }

      try {
        const res = await productsApi.search(q, 6);
        this.renderSearchDropdown(res.data, q);
      } catch (err) {}
    }, 300));

    searchInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const q = e.target.value.trim();
        if (q) window.location.href = `/pages/products.html?search=${encodeURIComponent(q)}`;
      }
    });

    document.getElementById('search-btn')?.addEventListener('click', () => {
      const q = searchInput?.value.trim();
      if (q) window.location.href = `/pages/products.html?search=${encodeURIComponent(q)}`;
    });

    searchInput?.addEventListener('focus', () => {
      if (searchInput.value.trim().length >= 2) searchDropdown?.classList.add('active');
    });

    // Highlight current category in nav strip
    const currentCat = new URLSearchParams(window.location.search).get('category');
    if (currentCat) {
      document.querySelectorAll('.nav-cat-link').forEach(link => {
        if (link.href.includes(encodeURIComponent(currentCat))) link.classList.add('active');
      });
    }
  }

  renderSearchDropdown(data, query) {
    const dropdown = document.getElementById('search-dropdown');
    if (!data?.products?.length && !data?.suggestions?.brands?.length) {
      dropdown.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:14px">No results for "${query}"</div>`;
      dropdown.classList.add('active');
      return;
    }

    let html = '';

    if (data.products?.length) {
      html += '<div class="search-dropdown-section"><div class="search-dropdown-label">Products</div>';
      data.products.forEach(p => {
        const img = p.images?.[0]?.url || p.images?.[0] || '/frontend/assets/images/placeholder.jpg';
        html += `
          <a href="/pages/product.html?slug=${p.slug}" class="search-dropdown-item">
            <img src="${img}" alt="${p.name}" onerror="this.src='/frontend/assets/images/placeholder.jpg'">
            <div class="search-dropdown-item__name">${p.name}</div>
            <span class="search-dropdown-item__price">${fmt.currency(p.discountPrice || p.price)}</span>
          </a>`;
      });
      html += `<a href="/pages/products.html?search=${encodeURIComponent(query)}" class="search-dropdown-item" style="color:var(--primary);font-weight:600">
        View all results for "${query}" →
      </a></div>`;
    }

    dropdown.innerHTML = html;
    dropdown.classList.add('active');
  }

  async loadUserState() {
    if (!auth.isLoggedIn()) {
      updateCartBadge(0);
      return;
    }

    try {
      const [cartRes, notifRes] = await Promise.allSettled([cartApi.get(), notificationsApi.getAll()]);

      if (cartRes.status === 'fulfilled') {
        updateCartBadge(cartRes.value.data?.cart?.items?.filter(i => !i.savedForLater).reduce((s, i) => s + i.quantity, 0) || 0);
      }

      if (notifRes.status === 'fulfilled') {
        const count = notifRes.value.data?.unreadCount || 0;
        const badge = document.getElementById('notification-badge');
        if (badge) { badge.textContent = count; badge.style.display = count > 0 ? 'flex' : 'none'; }
      }
    } catch (err) {}
  }

  async loadCart() {
    const itemsEl = document.getElementById('mini-cart-items');
    const footerEl = document.getElementById('mini-cart-footer');

    if (!auth.isLoggedIn()) {
      itemsEl.innerHTML = `<div style="text-align:center;padding:20px;color:var(--text-muted)">
        <div style="font-size:32px">🛒</div>
        <p>Please <a href="/pages/auth.html" style="color:var(--primary);font-weight:700">sign in</a> to view your cart.</p>
      </div>`;
      footerEl.innerHTML = '';
      return;
    }

    itemsEl.innerHTML = `<div style="text-align:center;padding:20px"><div class="skeleton" style="height:60px;margin-bottom:12px"></div><div class="skeleton" style="height:60px"></div></div>`;

    try {
      const res = await cartApi.get();
      const { cart, subtotal, total } = res.data || res;
      const activeItems = cart?.items?.filter(i => !i.savedForLater) || [];

      if (!activeItems.length) {
        itemsEl.innerHTML = `<div style="text-align:center;padding:32px;color:var(--text-muted)">
          <div style="font-size:48px;margin-bottom:12px">🛒</div>
          <p style="font-weight:600">Your cart is empty</p>
          <p style="font-size:13px;margin-top:4px">Start adding some fresh groceries!</p>
        </div>`;
        footerEl.innerHTML = '';
        return;
      }

      itemsEl.innerHTML = activeItems.slice(0, 4).map(item => {
        const img = item.productData?.images?.[0]?.url || '/frontend/assets/images/placeholder.jpg';
        const name = item.productData?.name || item.name || 'Product';
        const price = item.effectivePrice || item.price;
        return `
          <div class="mini-cart-item">
            <img src="${img}" alt="${name}" onerror="this.src='/frontend/assets/images/placeholder.jpg'">
            <div class="mini-cart-item__info">
              <div class="mini-cart-item__name">${fmt.truncate(name, 40)}</div>
              <div class="mini-cart-item__price">${fmt.currency(price)} × ${item.quantity}</div>
            </div>
            <button class="mini-cart-item__remove" data-item-id="${item._id}" title="Remove">×</button>
          </div>`;
      }).join('');

      if (activeItems.length > 4) {
        itemsEl.innerHTML += `<div style="text-align:center;font-size:13px;color:var(--text-muted);padding:8px">+${activeItems.length - 4} more items</div>`;
      }

      footerEl.innerHTML = `
        <div class="mini-cart-total">
          <span>Subtotal (${activeItems.reduce((s, i) => s + i.quantity, 0)} items)</span>
          <span>${fmt.currency(subtotal)}</span>
        </div>
        <div class="mini-cart-actions">
          <a href="/pages/cart.html" class="btn btn-outline" style="flex:1;font-size:13px">View Cart</a>
          <a href="/pages/checkout.html" class="btn btn-primary" style="flex:1;font-size:13px">Checkout</a>
        </div>`;

      // Remove item handlers
      itemsEl.querySelectorAll('.mini-cart-item__remove').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          try {
            await cartApi.remove(btn.dataset.itemId);
            await this.loadCart();
            await this.loadUserState();
          } catch (err) { toast.error('Failed to remove item.'); }
        });
      });

    } catch (err) {
      itemsEl.innerHTML = `<div style="text-align:center;padding:20px;color:var(--error)">Failed to load cart.</div>`;
    }
  }
}

// Initialize and export
const navbar = new Navbar();
export default navbar;

// Global cart add handler (used by product cards across all pages)
export const handleAddToCart = async (productId, quantity = 1) => {
  if (!auth.isLoggedIn()) {
    toast.info('Please sign in to add items to your cart.');
    setTimeout(() => window.location.href = '/pages/auth.html', 1000);
    return false;
  }
  try {
    const res = await cartApi.add(productId, quantity);
    const count = res.data?.cart?.items?.filter(i => !i.savedForLater).reduce((s, i) => s + i.quantity, 0) || 0;
    updateCartBadge(count);
    toast.success('Added to cart! 🛒');
    return true;
  } catch (err) {
    toast.error(err.message || 'Failed to add to cart.');
    return false;
  }
};

export const handleWishlistToggle = async (productId, btn) => {
  if (!auth.isLoggedIn()) {
    toast.info('Please sign in to save items.');
    return;
  }
  try {
    const res = await wishlistApi.toggle(productId);
    const inWishlist = res.data?.inWishlist;
    if (btn) {
      btn.textContent = inWishlist ? '❤️' : '🤍';
      btn.classList.toggle('active', inWishlist);
    }
    toast.success(inWishlist ? 'Added to wishlist! ❤️' : 'Removed from wishlist.');
  } catch (err) {
    toast.error('Failed to update wishlist.');
  }
};
