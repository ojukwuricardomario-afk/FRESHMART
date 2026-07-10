/**
 * FreshMart UI Utilities
 * Toast, Modal, Formatters, Helpers
 */

// ==================== TOAST NOTIFICATIONS ====================
class ToastManager {
  constructor() {
    this.container = this._createContainer();
  }

  _createContainer() {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  }

  show(message, type = 'success', duration = 3500) {
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span class="toast__icon">${icons[type] || icons.success}</span>
      <span class="toast__message">${message}</span>
      <button class="toast__close" onclick="this.parentElement.remove()">×</button>
    `;

    this.container.appendChild(toast);

    // Auto remove
    setTimeout(() => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 300);
    }, duration);

    return toast;
  }

  success(msg, duration) { return this.show(msg, 'success', duration); }
  error(msg, duration) { return this.show(msg, 'error', duration || 5000); }
  warning(msg, duration) { return this.show(msg, 'warning', duration); }
  info(msg, duration) { return this.show(msg, 'info', duration); }
}

export const toast = new ToastManager();

// ==================== MODAL ====================
export class Modal {
  constructor(options = {}) {
    this.options = options;
    this.overlay = null;
    this._handleKeydown = this._handleKeydown.bind(this);
  }

  open(content, options = {}) {
    const opts = { ...this.options, ...options };
    this.overlay = document.createElement('div');
    this.overlay.className = 'modal-overlay';
    this.overlay.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true">
        ${opts.title ? `
          <div class="modal-header">
            <h3 style="font-size:18px; font-weight:700;">${opts.title}</h3>
            <button class="modal-close" aria-label="Close">×</button>
          </div>` : ''}
        <div class="modal-body">${content}</div>
        ${opts.footer || ''}
      </div>
    `;

    document.body.appendChild(this.overlay);
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', this._handleKeydown);

    // Close on overlay click
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    // Close button
    this.overlay.querySelector('.modal-close')?.addEventListener('click', () => this.close());

    return this.overlay.querySelector('.modal');
  }

  close() {
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
      document.body.style.overflow = '';
      document.removeEventListener('keydown', this._handleKeydown);
    }
  }

  _handleKeydown(e) {
    if (e.key === 'Escape') this.close();
  }
}

// ==================== FORMATTERS ====================
export const fmt = {
  currency: (amount) => `₦${Number(amount || 0).toLocaleString('en-NG', { minimumFractionDigits: 0 })}`,
  date: (dateStr) => new Date(dateStr).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }),
  dateTime: (dateStr) => new Date(dateStr).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
  timeAgo: (dateStr) => {
    const seconds = Math.floor((Date.now() - new Date(dateStr)) / 1000);
    const intervals = [
      [31536000, 'year'], [2592000, 'month'], [86400, 'day'],
      [3600, 'hour'], [60, 'minute'], [1, 'second']
    ];
    for (const [secs, label] of intervals) {
      const count = Math.floor(seconds / secs);
      if (count >= 1) return `${count} ${label}${count > 1 ? 's' : ''} ago`;
    }
    return 'Just now';
  },
  stars: (rating) => {
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5;
    let stars = '★'.repeat(full);
    if (half) stars += '½';
    stars += '☆'.repeat(5 - full - (half ? 1 : 0));
    return stars;
  },
  discount: (original, discounted) => Math.round(((original - discounted) / original) * 100),
  truncate: (str, len = 60) => str?.length > len ? str.slice(0, len) + '...' : str,
  capitalize: (str) => str ? str.charAt(0).toUpperCase() + str.slice(1) : '',
  orderStatus: (status) => status?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || '',
  orderStatusColor: (status) => {
    const colors = {
      pending: 'yellow', confirmed: 'blue', processing: 'blue',
      packed: 'blue', out_for_delivery: 'blue', delivered: 'green',
      cancelled: 'red', refunded: 'yellow'
    };
    return colors[status] || 'yellow';
  }
};

// ==================== SKELETON LOADERS ====================
export const skeleton = {
  productCard: () => `
    <div class="product-card" style="pointer-events:none">
      <div class="product-card__image-wrap">
        <div class="skeleton" style="position:absolute;inset:0;"></div>
      </div>
      <div class="product-card__body" style="gap:8px">
        <div class="skeleton" style="height:10px;width:60%;border-radius:4px"></div>
        <div class="skeleton" style="height:14px;border-radius:4px"></div>
        <div class="skeleton" style="height:14px;width:80%;border-radius:4px"></div>
        <div class="skeleton" style="height:24px;width:50%;border-radius:4px;margin-top:4px"></div>
      </div>
    </div>`,

  productGrid: (count = 8) => Array(count).fill(skeleton.productCard()).join(''),

  orderCard: () => `
    <div class="card" style="padding:20px;margin-bottom:12px">
      <div style="display:flex;gap:16px;align-items:center">
        <div class="skeleton" style="width:60px;height:60px;border-radius:8px;flex-shrink:0"></div>
        <div style="flex:1;display:flex;flex-direction:column;gap:8px">
          <div class="skeleton" style="height:14px;width:40%"></div>
          <div class="skeleton" style="height:12px;width:60%"></div>
          <div class="skeleton" style="height:12px;width:30%"></div>
        </div>
      </div>
    </div>`
};

// ==================== PRODUCT CARD RENDERER ====================
export const renderProductCard = (product, options = {}) => {
  const { localWishlist } = options;
  const inWishlist = localWishlist?.has(product._id);
  const effectivePrice = product.discountPrice || product.price;
  const isOnSale = product.discountPrice && product.discountPrice < product.price;
  const discountPct = isOnSale ? fmt.discount(product.price, product.discountPrice) : 0;
  const mainImage = product.images?.[0]?.url || product.images?.[0] || '/frontend/assets/images/placeholder.jpg';
  const isFlashSale = product.flashSale?.isActive;

  return `
    <div class="product-card" data-product-id="${product._id}" data-product-slug="${product.slug}">
      <div class="product-card__image-wrap">
        <img class="product-card__image" src="${mainImage}" alt="${product.name}" loading="lazy"
          onerror="this.src='/frontend/assets/images/placeholder.jpg'">
        <div class="product-card__badges">
          ${isFlashSale ? '<span class="badge badge-hot">⚡ Flash</span>' : ''}
          ${isOnSale && !isFlashSale ? `<span class="badge badge-sale">-${discountPct}%</span>` : ''}
          ${product.isNewArrival ? '<span class="badge badge-new">New</span>' : ''}
          ${product.isOrganic ? '<span class="badge badge-organic">🌱 Organic</span>' : ''}
          ${product.stock === 0 ? '<span class="badge" style="background:var(--cream-500);color:white">Out of Stock</span>' : ''}
        </div>
        <div class="product-card__actions">
          <button class="product-card__action-btn wishlist-btn ${inWishlist ? 'active' : ''}"
            data-product-id="${product._id}" title="Wishlist">
            ${inWishlist ? '❤️' : '🤍'}
          </button>
          <a href="/pages/product.html?slug=${product.slug}" class="product-card__action-btn" title="Quick view">👁️</a>
        </div>
      </div>
      <div class="product-card__body">
        <div class="product-card__category">${product.category}</div>
        <a href="/pages/product.html?slug=${product.slug}" class="product-card__name">${product.name}</a>
        ${product.ratings ? `
          <div class="product-card__rating">
            <span class="stars">${'★'.repeat(Math.round(product.ratings))}${'☆'.repeat(5 - Math.round(product.ratings))}</span>
            <span class="rating-count">(${product.numReviews || 0})</span>
          </div>` : ''}
        <div class="product-card__footer">
          <div class="product-card__price">
            <span class="price-current">${fmt.currency(effectivePrice)}</span>
            ${isOnSale ? `<span class="price-original">${fmt.currency(product.price)}</span>` : ''}
          </div>
          <button class="add-to-cart-btn cart-btn" data-product-id="${product._id}"
            ${product.stock === 0 ? 'disabled style="opacity:0.4;cursor:not-allowed"' : ''}
            title="Add to cart">+
          </button>
        </div>
      </div>
    </div>`;
};

// ==================== PAGINATION RENDERER ====================
export const renderPagination = (pagination, onPageChange) => {
  if (pagination.pages <= 1) return '';

  const { page, pages } = pagination;
  let html = '<div class="pagination">';

  if (page > 1) html += `<button class="page-btn" data-page="${page - 1}">‹</button>`;

  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || (i >= page - 2 && i <= page + 2)) {
      html += `<button class="page-btn ${i === page ? 'active' : ''}" data-page="${i}">${i}</button>`;
    } else if (i === page - 3 || i === page + 3) {
      html += `<span style="padding:0 4px;color:var(--text-muted)">…</span>`;
    }
  }

  if (page < pages) html += `<button class="page-btn" data-page="${page + 1}">›</button>`;
  html += '</div>';

  // Attach click handlers after insertion
  setTimeout(() => {
    document.querySelectorAll('.page-btn').forEach(btn => {
      btn.addEventListener('click', () => onPageChange(parseInt(btn.dataset.page)));
    });
  }, 0);

  return html;
};

// ==================== DEBOUNCE ====================
export const debounce = (fn, ms = 300) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
};

// ==================== SCROLL ANIMATION ====================
export const initScrollAnimations = () => {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('animate-fade-up');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('[data-animate]').forEach(el => observer.observe(el));
};

// ==================== COUNTDOWN TIMER ====================
export const startCountdown = (endTime, elements) => {
  const update = () => {
    const now = Date.now();
    const end = new Date(endTime).getTime();
    const diff = Math.max(0, end - now);

    const hours = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);

    if (elements.hours) elements.hours.textContent = String(hours).padStart(2, '0');
    if (elements.mins) elements.mins.textContent = String(mins).padStart(2, '0');
    if (elements.secs) elements.secs.textContent = String(secs).padStart(2, '0');

    if (diff === 0) return;
  };

  update();
  return setInterval(update, 1000);
};

// ==================== FORM VALIDATOR ====================
export const validator = {
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : 'Invalid email address',
  password: (v) => v?.length >= 8 ? null : 'Password must be at least 8 characters',
  required: (v, label = 'This field') => v?.trim() ? null : `${label} is required`,
  phone: (v) => /^(\+234|0)[789][01]\d{8}$/.test(v) ? null : 'Invalid Nigerian phone number',
  minLength: (v, len) => v?.length >= len ? null : `Must be at least ${len} characters`,

  validate: (fields) => {
    let isValid = true;
    Object.entries(fields).forEach(([selector, rules]) => {
      const el = document.querySelector(selector);
      if (!el) return;
      const errorEl = el.closest('.form-group')?.querySelector('.form-error');
      let error = null;

      for (const rule of rules) {
        error = rule(el.value);
        if (error) break;
      }

      if (error) {
        el.classList.add('error');
        if (errorEl) errorEl.textContent = error;
        isValid = false;
      } else {
        el.classList.remove('error');
        if (errorEl) errorEl.textContent = '';
      }
    });
    return isValid;
  }
};

// ==================== DARK MODE ====================
export const themeManager = {
  init: () => {
    const saved = localStorage.getItem('fm_theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
  },
  toggle: () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('fm_theme', next);
    return next;
  },
  get: () => document.documentElement.getAttribute('data-theme')
};

// ==================== CART COUNT UI UPDATE ====================
export const updateCartBadge = (count) => {
  document.querySelectorAll('[data-cart-count]').forEach(el => {
    el.textContent = count || 0;
    el.style.display = count > 0 ? 'flex' : 'none';
  });
};

export const updateWishlistBadge = (count) => {
  document.querySelectorAll('[data-wishlist-count]').forEach(el => {
    el.textContent = count || 0;
    el.style.display = count > 0 ? 'flex' : 'none';
  });
};
