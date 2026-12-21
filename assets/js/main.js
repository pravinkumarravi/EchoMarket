/* ==========================================================================
   EcoMarket — Interactive JavaScript (ES6+ Vanilla)
   Features:
   - Sticky header shadow & mobile drawer navigation
   - Browse All Categories dropdown
   - Hero slider carousel (auto-play + dots)
   - Horizontal Featured Categories & Best Deals controls
   - Category filter tabs (Popular Products, Feature Product, Shop sidebar)
   - Live countdown timer for Best Deals of This Week!
   - Persistent Cart & Wishlist (localStorage) + Quick View / Cart modals
   - Accessible form validation (:user-invalid fallback + live region + confirmation)
   - Scroll-reveal animations (IntersectionObserver, respects reduced-motion)
   - Page tabs with URL hash deep-linking on pages.html
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     Fruits & Vegetables Preloader (auto-injected across all pages)
     ------------------------------------------------------------------------ */
  const initPreloader = () => {
    const loader = document.createElement('div');
    loader.id = 'ecom-preloader';
    loader.className = 'ecom-preloader';
    loader.setAttribute('role', 'status');
    loader.setAttribute('aria-label', 'Loading EcoMarket');
    loader.innerHTML = `
      <div class="preloader-stage" aria-hidden="true">
        <div class="preloader-ring"></div>
        <div class="preloader-orbit">
          <span class="preloader-veg preloader-veg--1">🍎</span>
          <span class="preloader-veg preloader-veg--2">🥕</span>
          <span class="preloader-veg preloader-veg--3">🥦</span>
          <span class="preloader-veg preloader-veg--4">🍊</span>
          <span class="preloader-veg preloader-veg--5">🍓</span>
          <span class="preloader-veg preloader-veg--6">🍋</span>
        </div>
        <div class="preloader-basket"><i class="fa-solid fa-basket-shopping"></i></div>
      </div>
      <div class="preloader-brand">
        <div class="preloader-brand__name">Eco<span>Market</span></div>
        <div class="preloader-brand__text">Loading fresh groceries...</div>
      </div>
      <div class="preloader-bar" aria-hidden="true"><span class="preloader-bar__fill"></span></div>
    `;
    document.body.prepend(loader);

    let hidden = false;
    const hideLoader = () => {
      if (hidden) return;
      hidden = true;
      loader.classList.add('is-hidden');
      setTimeout(() => loader.remove(), 500);
    };

    const start = Date.now();
    const minShow = matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 550;

    if (document.readyState === 'complete') {
      setTimeout(hideLoader, minShow);
    } else {
      window.addEventListener(
        'load',
        () => {
          const elapsed = Date.now() - start;
          setTimeout(hideLoader, Math.max(0, minShow - elapsed));
        },
        { once: true }
      );
      setTimeout(hideLoader, 1600);
    }
  };
  initPreloader();

  const STORAGE_CART = 'ecomarket_cart_v1';
  const STORAGE_WISH = 'ecomarket_wish_v1';

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

  const readStore = (key) => {
    try {
      return JSON.parse(localStorage.getItem(key) || '[]');
    } catch {
      return [];
    }
  };

  const writeStore = (key, data) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      /* ignore storage errors */
    }
  };

  /* ------------------------------------------------------------------------
     Toast Notifications
     ------------------------------------------------------------------------ */
  let toastTimer;
  const showToast = (message) => {
    let toast = qs('#ecom-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'ecom-toast';
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.append(toast);
    }
    toast.innerHTML = `<i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>${message}</span>`;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2800);
  };

  /* ------------------------------------------------------------------------
     Sticky Header Shadow
     ------------------------------------------------------------------------ */
  const navBar = qs('.header-nav');
  if (navBar) {
    const onScroll = () => navBar.classList.toggle('is-scrolled', window.scrollY > 90);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ------------------------------------------------------------------------
     Browse All Categories Dropdown
     ------------------------------------------------------------------------ */
  const browseCats = qs('.browse-cats');
  if (browseCats) {
    const btn = qs('.browse-cats__btn', browseCats);
    btn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = browseCats.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (e) => {
      if (!browseCats.contains(e.target)) {
        browseCats.classList.remove('is-open');
        btn?.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        browseCats.classList.remove('is-open');
        btn?.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ------------------------------------------------------------------------
     Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  const drawer = qs('#mobile-drawer');
  const openBtn = qs('#mobile-menu-toggle');
  const closeBtns = qsa('[data-drawer-close]');
  if (drawer && openBtn) {
    const setDrawer = (open) => {
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      openBtn.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) qs('.drawer-close', drawer)?.focus();
      else openBtn.focus();
    };
    openBtn.addEventListener('click', () => setDrawer(true));
    closeBtns.forEach((b) => b.addEventListener('click', () => setDrawer(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) setDrawer(false);
    });
  }

  /* ------------------------------------------------------------------------
     Hero Slider Carousel
     ------------------------------------------------------------------------ */
  const heroSlider = qs('.hero-slider');
  if (heroSlider) {
    const slides = qsa('.hero-slide', heroSlider);
    const dots = qsa('.hero-dot', heroSlider);
    let idx = 0;
    let timer;

    const goTo = (next) => {
      idx = (next + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      dots.forEach((d, i) => {
        d.classList.toggle('is-active', i === idx);
        d.setAttribute('aria-selected', String(i === idx));
      });
    };

    const startAuto = () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      clearInterval(timer);
      timer = setInterval(() => goTo(idx + 1), 5200);
    };

    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        goTo(i);
        startAuto();
      });
    });

    heroSlider.addEventListener('mouseenter', () => clearInterval(timer));
    heroSlider.addEventListener('mouseleave', startAuto);
    startAuto();
  }

  /* ------------------------------------------------------------------------
     Owl Carousel 2 Initialization (Featured Categories & Best Deals)
     ------------------------------------------------------------------------ */
  const initOwlCarousels = () => {
    if (typeof window.jQuery === 'undefined' || typeof window.jQuery.fn.owlCarousel !== 'function') return;
    const $ = window.jQuery;

    const $catCarousel = $('#categories-carousel');
    if ($catCarousel.length) {
      $catCarousel.owlCarousel({
        loop: true,
        margin: 14,
        nav: false,
        dots: false,
        smartSpeed: 420,
        autoplay: false,
        responsive: {
          0: { items: 2 },
          576: { items: 3 },
          768: { items: 4 },
          992: { items: 6 },
          1200: { items: 8 }
        }
      });
    }

    const $dealsCarousel = $('#deals-carousel');
    if ($dealsCarousel.length) {
      $dealsCarousel.owlCarousel({
        loop: true,
        margin: 22,
        nav: false,
        dots: false,
        smartSpeed: 450,
        autoplay: false,
        responsive: {
          0: { items: 1 },
          900: { items: 2 }
        }
      });
    }

    // Wire custom prev/next arrow buttons
    $(document).on('click', '[data-owl-target]', function () {
      const target = $(this).data('owl-target');
      const dir = $(this).data('owl-dir') === 'prev' ? 'prev.owl.carousel' : 'next.owl.carousel';
      $(target).trigger(dir);
    });
  };
  initOwlCarousels();

  /* ------------------------------------------------------------------------
     Horizontal Track Prev/Next Controls (Fallback)
     ------------------------------------------------------------------------ */
  qsa('[data-scroll-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = qs(btn.dataset.scrollTarget);
      if (!target) return;
      const dir = btn.dataset.scrollDir === 'prev' ? -1 : 1;
      const amount = Math.max(220, target.clientWidth * 0.65);
      target.scrollBy({ left: dir * amount, behavior: 'smooth' });
    });
  });

  /* ------------------------------------------------------------------------
     Category Filter Tabs (Home & Shop)
     ------------------------------------------------------------------------ */
  qsa('[data-filter-group]').forEach((group) => {
    const grid = qs(group.dataset.filterGroup);
    if (!grid) return;
    const buttons = qsa('[data-filter]', group);
    const items = qsa('[data-category]', grid);

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;
        buttons.forEach((b) => {
          b.classList.toggle('is-active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        let visibleCount = 0;
        items.forEach((item) => {
          const cats = (item.dataset.category || '').split(/\s+/);
          const show = filter === 'all' || cats.includes(filter);
          item.classList.toggle('is-hidden', !show);
          if (show) visibleCount++;
        });
        const counter = qs('[data-shop-count]');
        if (counter && group.dataset.filterGroup === '#shop-products-grid') {
          counter.textContent = `Showing ${visibleCount} products`;
        }
      });
    });
  });

  /* Shop Sort Select */
  const sortSelect = qs('#shop-sort');
  const shopGrid = qs('#shop-products-grid');
  if (sortSelect && shopGrid) {
    sortSelect.addEventListener('change', () => {
      const cards = qsa('.product-card', shopGrid);
      const mode = sortSelect.value;
      cards.sort((a, b) => {
        const pa = parseFloat(a.dataset.price || '0');
        const pb = parseFloat(b.dataset.price || '0');
        const na = (a.dataset.name || '').toLowerCase();
        const nb = (b.dataset.name || '').toLowerCase();
        if (mode === 'price-low') return pa - pb;
        if (mode === 'price-high') return pb - pa;
        if (mode === 'name') return na.localeCompare(nb);
        return 0;
      });
      cards.forEach((c) => shopGrid.append(c));
    });
  }

  /* ------------------------------------------------------------------------
     Countdown Timer (Best Deals of This Week!)
     ------------------------------------------------------------------------ */
  const countdowns = qsa('[data-countdown]');
  if (countdowns.length) {
    const endKey = 'ecomarket_deal_end_v1';
    let targetTime = Number(sessionStorage.getItem(endKey));
    if (!targetTime || targetTime < Date.now()) {
      targetTime = Date.now() + (((10 * 24 + 23) * 60 + 59) * 60 + 33) * 1000;
      try {
        sessionStorage.setItem(endKey, String(targetTime));
      } catch {
        /* ignore */
      }
    }

    const tick = () => {
      const diff = Math.max(0, targetTime - Date.now());
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      const pad = (n) => String(n).padStart(2, '0');

      countdowns.forEach((el) => {
        const d = qs('[data-days]', el);
        const h = qs('[data-hours]', el);
        const m = qs('[data-mins]', el);
        const s = qs('[data-secs]', el);
        if (d) d.textContent = pad(days);
        if (h) h.textContent = pad(hours);
        if (m) m.textContent = pad(mins);
        if (s) s.textContent = pad(secs);
      });
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ------------------------------------------------------------------------
     Cart & Wishlist State
     ------------------------------------------------------------------------ */
  const updateBadges = () => {
    const cart = readStore(STORAGE_CART);
    const wish = readStore(STORAGE_WISH);
    const totalQty = cart.reduce((sum, item) => sum + (item.qty || 1), 0);
    qsa('[data-cart-count]').forEach((el) => {
      el.textContent = String(totalQty);
    });
    qsa('[data-wish-count]').forEach((el) => {
      el.textContent = String(wish.length);
    });
  };

  const addToCart = (name, price = 257.35, img = '') => {
    const cart = readStore(STORAGE_CART);
    const existing = cart.find((item) => item.name === name);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ name, price, img, qty: 1 });
    }
    writeStore(STORAGE_CART, cart);
    updateBadges();
    renderCartTable();
    showToast(`Added "${name}" to your cart.`);
  };

  const toggleWishlist = (name, btn) => {
    let wish = readStore(STORAGE_WISH);
    const exists = wish.includes(name);
    if (exists) {
      wish = wish.filter((w) => w !== name);
      btn?.classList.remove('is-wishlisted');
      showToast(`Removed "${name}" from wishlist.`);
    } else {
      wish.push(name);
      btn?.classList.add('is-wishlisted');
      showToast(`Saved "${name}" to wishlist.`);
    }
    writeStore(STORAGE_WISH, wish);
    updateBadges();
    renderWishlistTable();
  };

  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add-cart]');
    if (addBtn) {
      const name = addBtn.dataset.addCart;
      const price = parseFloat(addBtn.dataset.price || '257.35');
      const img = addBtn.dataset.img || '';
      addToCart(name, price, img);
      return;
    }

    const wishBtn = e.target.closest('[data-wishlist]');
    if (wishBtn) {
      toggleWishlist(wishBtn.dataset.wishlist, wishBtn);
      return;
    }

    const quickBtn = e.target.closest('[data-quickview]');
    if (quickBtn) {
      openQuickView(quickBtn.dataset.quickview, quickBtn.dataset.price || '257.35', quickBtn.dataset.img || '');
      return;
    }

    const removeCartBtn = e.target.closest('[data-remove-cart]');
    if (removeCartBtn) {
      const idx = Number(removeCartBtn.dataset.removeCart);
      const cart = readStore(STORAGE_CART);
      cart.splice(idx, 1);
      writeStore(STORAGE_CART, cart);
      updateBadges();
      renderCartTable();
      renderCartModal();
    }
  });

  /* Cart Modal */
  const ensureCartModal = () => {
    let modal = qs('#cart-modal');
    if (!modal) {
      modal = document.createElement('dialog');
      modal.id = 'cart-modal';
      modal.className = 'ecom-modal';
      modal.innerHTML = `
        <div class="modal-header">
          <h3>Shopping Cart</h3>
          <button type="button" class="drawer-close" data-close-modal aria-label="Close cart">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>
        <div class="modal-body" id="cart-modal-body"></div>
        <div class="modal-footer">
          <strong id="cart-modal-total">Total: $0.00</strong>
          <div style="display:flex;gap:8px;">
            <a href="cart.html" class="btn btn-outline btn-sm">View Full Cart</a>
            <button type="button" class="btn btn-primary btn-sm" id="cart-checkout-btn">Checkout</button>
          </div>
        </div>
      `;
      document.body.append(modal);
      qs('[data-close-modal]', modal).addEventListener('click', () => modal.close());
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.close();
      });
      qs('#cart-checkout-btn', modal).addEventListener('click', () => {
        const cart = readStore(STORAGE_CART);
        if (!cart.length) {
          showToast('Your cart is empty.');
          return;
        }
        writeStore(STORAGE_CART, []);
        updateBadges();
        renderCartModal();
        renderCartTable();
        modal.close();
        window.location.href = 'order-completed.html';
      });
    }
    return modal;
  };

  const renderCartModal = () => {
    const body = qs('#cart-modal-body');
    const totalEl = qs('#cart-modal-total');
    if (!body || !totalEl) return;
    const cart = readStore(STORAGE_CART);
    if (!cart.length) {
      body.innerHTML = '<p style="text-align:center;padding:24px 0;color:var(--color-muted);">Your cart is currently empty. Add fresh organic items to get started!</p>';
      totalEl.textContent = 'Total: $0.00';
      return;
    }
    let total = 0;
    body.innerHTML = cart
      .map((item, i) => {
        const sub = item.price * item.qty;
        total += sub;
        return `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--color-border);">
            <div style="min-width:0;">
              <strong style="color:var(--color-heading);display:block;font-size:14px;">${item.name}</strong>
              <span style="font-size:12.5px;color:var(--color-muted);">${item.qty} × $${item.price.toFixed(2)} = $${sub.toFixed(2)}</span>
            </div>
            <button type="button" class="btn btn-soft btn-sm" data-remove-cart="${i}" aria-label="Remove ${item.name}">
              <i class="fa-solid fa-trash" aria-hidden="true"></i>
            </button>
          </div>
        `;
      })
      .join('');
    totalEl.textContent = `Total: $${total.toFixed(2)}`;
  };

  qsa('[data-open-cart]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const modal = ensureCartModal();
      renderCartModal();
      modal.showModal();
    });
  });

  /* Quick View Modal */
  const openQuickView = (name, price, img) => {
    let modal = qs('#quickview-modal');
    if (!modal) {
      modal = document.createElement('dialog');
      modal.id = 'quickview-modal';
      modal.className = 'ecom-modal';
      document.body.append(modal);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.close();
      });
    }
    modal.innerHTML = `
      <div class="modal-header">
        <h3>Product Quick View</h3>
        <button type="button" class="drawer-close" data-close-qv aria-label="Close quick view">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>
      <div class="modal-body" style="display:grid;grid-template-columns:1fr 1.2fr;gap:20px;align-items:center;">
        <div style="background:var(--color-primary-tint);border-radius:8px;overflow:hidden;aspect-ratio:1/1;">
          ${img ? `<img src="${img}" alt="${name}" style="width:100%;height:100%;object-fit:cover;">` : ''}
        </div>
        <div>
          <div class="product-rating" aria-label="5 out of 5 stars">
            <i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i>
            <span>( 5 reviews )</span>
          </div>
          <h3 style="font-size:20px;margin:6px 0;">${name}</h3>
          <div class="product-price">
            <span class="product-price__old">$357.35</span>
            <span class="product-price__new">$${Number(price).toFixed(2)}</span>
          </div>
          <p style="font-size:13.5px;margin-bottom:16px;">Hand-selected organic quality sourced directly from certified local farms and delivered fresh to your doorstep.</p>
          <button type="button" class="btn btn-primary" data-add-cart="${name}" data-price="${price}" data-img="${img}">
            <i class="fa-solid fa-cart-shopping" aria-hidden="true"></i> Add to Cart
          </button>
        </div>
      </div>
    `;
    qs('[data-close-qv]', modal).addEventListener('click', () => modal.close());
    modal.showModal();
  };

  /* Render Cart & Wishlist Tables on pages.html */
  const renderCartTable = () => {
    const tbody = qs('#page-cart-tbody');
    const summary = qs('#page-cart-total');
    if (!tbody) return;
    const cart = readStore(STORAGE_CART);
    if (!cart.length) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--color-muted);padding:24px;">Your cart is empty. Visit the <a href="shop.html" style="color:var(--color-primary);font-weight:700;">Shop</a> to add organic groceries.</td></tr>';
      if (summary) summary.textContent = '$0.00';
      return;
    }
    let total = 0;
    tbody.innerHTML = cart
      .map((item, i) => {
        const sub = item.price * item.qty;
        total += sub;
        return `
          <tr>
            <td><strong>${item.name}</strong></td>
            <td>$${item.price.toFixed(2)}</td>
            <td>${item.qty}</td>
            <td>
              <strong>$${sub.toFixed(2)}</strong>
              <button type="button" class="btn btn-soft btn-sm" style="margin-left:10px;" data-remove-cart="${i}">Remove</button>
            </td>
          </tr>
        `;
      })
      .join('');
    if (summary) summary.textContent = `$${total.toFixed(2)}`;
  };

  const renderWishlistTable = () => {
    const list = qs('#page-wishlist-body');
    if (!list) return;
    const wish = readStore(STORAGE_WISH);
    if (!wish.length) {
      list.innerHTML = '<p style="color:var(--color-muted);">You have no saved items yet. Click the heart icon on any product to save it here.</p>';
      return;
    }
    list.innerHTML = wish
      .map(
        (name) => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--color-border);">
          <strong>${name}</strong>
          <button type="button" class="btn btn-primary btn-sm" data-add-cart="${name}" data-price="257.35">Add to Cart</button>
        </div>`
      )
      .join('');
  };

  /* ------------------------------------------------------------------------
     Header Search Redirect / Filter
     ------------------------------------------------------------------------ */
  qsa('.header-search').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = (qs('.header-search__input', form)?.value || '').trim().toLowerCase();
      if (qs('#shop-products-grid')) {
        let count = 0;
        qsa('#shop-products-grid .product-card').forEach((card) => {
          const match = !q || (card.dataset.name || '').toLowerCase().includes(q);
          card.classList.toggle('is-hidden', !match);
          if (match) count++;
        });
        const counter = qs('[data-shop-count]');
        if (counter) counter.textContent = `Showing ${count} products`;
      } else {
        window.location.href = `shop.html${q ? `?search=${encodeURIComponent(q)}` : ''}`;
      }
    });
  });

  /* Apply search query param on shop.html */
  if (qs('#shop-products-grid')) {
    const params = new URLSearchParams(window.location.search);
    const search = (params.get('search') || '').trim().toLowerCase();
    if (search) {
      const input = qs('.header-search__input');
      if (input) input.value = params.get('search') || '';
      let count = 0;
      qsa('#shop-products-grid .product-card').forEach((card) => {
        const match = (card.dataset.name || '').toLowerCase().includes(search);
        card.classList.toggle('is-hidden', !match);
        if (match) count++;
      });
      const counter = qs('[data-shop-count]');
      if (counter) counter.textContent = `Showing ${count} products for "${params.get('search')}"`;
    }
  }

  /* ------------------------------------------------------------------------
     Page Tabs with Hash Deep-Linking (pages.html)
     ------------------------------------------------------------------------ */
  const tabBtns = qsa('[data-page-tab]');
  if (tabBtns.length) {
    const activateTab = (id) => {
      const targetBtn = tabBtns.find((b) => b.dataset.pageTab === id) || tabBtns[0];
      const activeId = targetBtn.dataset.pageTab;
      tabBtns.forEach((b) => {
        const isActive = b.dataset.pageTab === activeId;
        b.classList.toggle('is-active', isActive);
        b.setAttribute('aria-selected', String(isActive));
      });
      qsa('[data-tab-panel]').forEach((panel) => {
        panel.classList.toggle('is-active', panel.dataset.tabPanel === activeId);
      });
    };

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activateTab(btn.dataset.pageTab);
        history.replaceState(null, '', `#${btn.dataset.pageTab}`);
      });
    });

    const hashId = window.location.hash.replace('#', '');
    activateTab(hashId || tabBtns[0].dataset.pageTab);
    window.addEventListener('hashchange', () => {
      activateTab(window.location.hash.replace('#', ''));
    });
  }

  /* ------------------------------------------------------------------------
     Accessible Form Validation (:user-invalid ARIA sync + fallback + submit)
     ------------------------------------------------------------------------ */
  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.className = 'visually-hidden';
  document.body.append(announcer);

  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  const dirtyMap = new WeakMap();

  const syncField = (el) => {
    if (!el.matches?.('input, select, textarea') || el.type === 'hidden') return;
    let invalid = false;
    if (supportsUserInvalid) {
      invalid = el.matches(':user-invalid');
    } else if (dirtyMap.get(el)) {
      invalid = !el.validity.valid;
      el.classList.toggle('user-invalid-fallback', invalid);
      el.classList.toggle('user-valid-fallback', !invalid);
    }
    el.setAttribute('aria-invalid', String(invalid));
    linkError(el, invalid);
  };

  qsa('input, select, textarea').forEach((el) => {
    if (el.hasAttribute('required')) el.setAttribute('aria-invalid', 'false');
  });

  document.addEventListener(
    'blur',
    (e) => {
      if (!e.target.matches?.('input, select, textarea')) return;
      dirtyMap.set(e.target, true);
      syncField(e.target);
    },
    true
  );

  document.addEventListener('input', (e) => {
    if (e.target.hasAttribute?.('aria-invalid')) syncField(e.target);
  });

  document.addEventListener(
    'invalid',
    (e) => {
      dirtyMap.set(e.target, true);
      syncField(e.target);
    },
    true
  );

  /* Handle validated forms (Newsletter, Contact, Tracking, Account) */
  qsa('[data-validate-form]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        qsa('input, select, textarea', form).forEach((el) => {
          dirtyMap.set(el, true);
          syncField(el);
        });
        const firstInvalid = qs(':invalid', form);
        firstInvalid?.focus();
        announcer.textContent = 'Please check the highlighted form fields.';
        return;
      }
      const feedback = qs('.form-feedback', form) || qs('.form-feedback', form.parentElement);
      const successMsg = form.dataset.success || 'Thank you! Your request has been submitted successfully.';
      if (feedback) {
        feedback.innerHTML = `<i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>${successMsg}</span>`;
        feedback.classList.add('is-visible');
      }
      announcer.textContent = successMsg;
      showToast(successMsg);
      form.reset();
      qsa('input, select, textarea', form).forEach((el) => {
        el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
      });
    });
  });

  /* ------------------------------------------------------------------------
     Scroll Reveal Animations
     ------------------------------------------------------------------------ */
  const revealEls = qsa('.reveal');
  if (revealEls.length) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-revealed'));
    } else {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      revealEls.forEach((el) => obs.observe(el));
    }
  }

  /* ------------------------------------------------------------------------
     Product Detail Gallery & Quantity Stepper
     ------------------------------------------------------------------------ */
  const pdMainImg = qs('#pd-main-img');
  if (pdMainImg) {
    qsa('.pd-thumb').forEach((thumb) => {
      thumb.addEventListener('click', () => {
        const src = thumb.dataset.fullImg;
        if (src) pdMainImg.src = src;
        qsa('.pd-thumb').forEach((t) => {
          t.classList.toggle('is-active', t === thumb);
          t.setAttribute('aria-pressed', String(t === thumb));
        });
      });
    });
  }

  const qtyWrap = qs('[data-qty-stepper]');
  if (qtyWrap) {
    const valEl = qs('[data-qty-val]', qtyWrap);
    let qty = 1;
    const syncQty = () => {
      if (valEl) valEl.textContent = String(qty).padStart(2, '0');
    };
    qs('[data-qty-inc]', qtyWrap)?.addEventListener('click', () => {
      qty = Math.min(99, qty + 1);
      syncQty();
    });
    qs('[data-qty-dec]', qtyWrap)?.addEventListener('click', () => {
      qty = Math.max(1, qty - 1);
      syncQty();
    });
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */
  updateBadges();
  renderCartTable();
  renderWishlistTable();
})();
