/**
 * Smart Tech Reviews — client-side interactivity.
 * Pages and review content are pre-rendered by Eleventy; this file only adds:
 * - Mobile menu
 * - Search modal (index embedded in each page at build time)
 * - Coupon copy (only shown for reviews with a real vendor code)
 * - Hosting plan finder quiz
 * - Category filter on review grids
 */

// ----------------------------------------------------
// Helpers
// ----------------------------------------------------
function loadSearchIndex() {
  const el = document.getElementById('searchIndex');
  if (!el) return [];
  try {
    return JSON.parse(el.textContent) || [];
  } catch (_) {
    return [];
  }
}

const REVIEWS_DATABASE = loadSearchIndex();

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message) {
  let toast = document.getElementById('toastNotification');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toastNotification';
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 3000);
}

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initSearch();
  initCouponCopy();
  initHostingQuiz();
  initCategoryFilter();
});

// ----------------------------------------------------
// 1. Mobile menu
// ----------------------------------------------------
const MENU_ICON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>';
const CLOSE_ICON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

function initMobileMenu() {
  const toggleBtn = document.getElementById('mobileMenuToggle');
  const mainNav = document.getElementById('mainNav');
  if (!toggleBtn || !mainNav) return;

  function setOpen(open) {
    mainNav.classList.toggle('active', open);
    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    toggleBtn.innerHTML = open ? CLOSE_ICON : MENU_ICON;
  }

  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!mainNav.classList.contains('active'));
  });

  mainNav.querySelectorAll('a, button').forEach((el) => el.addEventListener('click', () => setOpen(false)));

  document.addEventListener('click', (e) => {
    if (mainNav.classList.contains('active') && !mainNav.contains(e.target) && !toggleBtn.contains(e.target)) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mainNav.classList.contains('active')) {
      setOpen(false);
      toggleBtn.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 1023 && mainNav.classList.contains('active')) setOpen(false);
  });
}

// ----------------------------------------------------
// 2. Search modal
// ----------------------------------------------------
function initSearch() {
  const toggles = document.querySelectorAll('.search-toggle-btn');
  const modal = document.getElementById('searchModal');
  const closeBtn = document.getElementById('modalCloseBtn');
  const input = document.getElementById('modalSearchInput');
  const results = document.getElementById('modalResultsList');
  const heroForm = document.getElementById('heroSearchForm');
  const heroInput = document.getElementById('heroSearchInput');
  if (!modal || !input || !results) return;

  let lastFocus = null;

  function open(query) {
    lastFocus = document.activeElement;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    if (typeof query === 'string') input.value = query;
    renderSearchResults(input.value, results);
    setTimeout(() => input.focus(), 30);
  }

  function close() {
    modal.classList.remove('active');
    document.body.style.overflow = '';
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  toggles.forEach((btn) => btn.addEventListener('click', () => open()));
  if (closeBtn) closeBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('active')) {
      // "/" opens search, like many sites
      if (e.key === '/' && !/^(input|textarea|select)$/i.test(document.activeElement.tagName)) {
        e.preventDefault();
        open();
      }
      return;
    }
    if (e.key === 'Escape') close();
    // Keep keyboard focus inside the dialog
    if (e.key === 'Tab') {
      const focusable = modal.querySelectorAll('input, button, a[href]');
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  input.addEventListener('input', () => renderSearchResults(input.value, results));

  if (heroForm && heroInput) {
    heroForm.addEventListener('submit', (e) => {
      e.preventDefault();
      open(heroInput.value.trim());
    });
  }
}

function renderSearchResults(rawQuery, container) {
  const query = String(rawQuery || '').toLowerCase().trim();
  if (!query) {
    container.innerHTML = '<p class="search-empty">Start typing to search our reviews.</p>';
    return;
  }

  const matches = REVIEWS_DATABASE.filter((item) =>
    [item.title, item.product, item.category, item.keywords, item.desc]
      .some((field) => String(field || '').toLowerCase().includes(query))
  );

  if (!matches.length) {
    container.innerHTML = '<div class="search-empty"><strong>No matching reviews</strong>Try “MacBook”, “headphones”, “keyboard” or “hosting”.</div>';
    return;
  }

  container.innerHTML = matches.map((item) => `
    <a href="${escapeHtml(item.url)}" class="search-result">
      <span>
        <span class="search-result-cat">${escapeHtml(item.category)}</span>
        <span class="search-result-title">${escapeHtml(item.title)}</span>
        <span class="search-result-desc">${escapeHtml(item.desc)}</span>
      </span>
      ${item.score ? `<span class="score">${escapeHtml(item.score)}<small>/10</small></span>` : ''}
    </a>
  `).join('');
}

// ----------------------------------------------------
// 3. Coupon copy
// ----------------------------------------------------
function initCouponCopy() {
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const code = btn.getAttribute('data-coupon');
      if (!code) return;
      const label = btn.textContent;
      navigator.clipboard.writeText(code).then(() => {
        showToast(`Code “${code}” copied`);
        btn.textContent = 'Copied';
        btn.classList.add('copied');
        setTimeout(() => {
          btn.textContent = label;
          btn.classList.remove('copied');
        }, 2500);
      }).catch(() => showToast(`Code: ${code}`));
    });
  });
}

// ----------------------------------------------------
// 4. Hosting plan finder
// ----------------------------------------------------
const QUIZ_RESULTS = {
  cloudways: {
    title: 'Cloudways Managed Cloud',
    desc: 'Dedicated resources, NVMe storage and pay-as-you-go scaling, built for online stores and high-traffic sites.',
    price: '$14.00',
    note: '/mo, pay monthly, no lock-in',
    href: '/reviews/cloudways-managed/',
    cta: 'Read Cloudways review →'
  },
  growbig: {
    title: 'SiteGround GrowBig',
    desc: 'Google Cloud infrastructure, on-demand backups, staging and a free CDN. SiteGround recommends it for sites up to about 100,000 monthly visits.',
    price: '$4.99',
    note: '/mo intro price, renews at $29.99/mo',
    href: '/reviews/siteground-cloud/',
    cta: 'Read SiteGround review →'
  },
  startup: {
    title: 'SiteGround StartUp',
    desc: 'A good fit for blogs, portfolios and new projects: Google Cloud SSD storage, free daily backups, SSL and 24/7 support.',
    price: '$2.99',
    note: '/mo intro price, renews at $17.99/mo',
    href: '/reviews/siteground-cloud/',
    cta: 'Read SiteGround review →'
  }
};

function initHostingQuiz() {
  const buttons = document.querySelectorAll('.quiz-opt-btn');
  const title = document.getElementById('quizResultTitle');
  const desc = document.getElementById('quizResultDesc');
  const price = document.getElementById('quizResultPrice');
  const link = document.getElementById('quizResultLink');
  if (!buttons.length || !title) return;

  const state = { type: 'blog', traffic: 'medium' };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const step = btn.getAttribute('data-step');
      document.querySelectorAll(`.quiz-opt-btn[data-step="${step}"]`).forEach((b) => {
        b.classList.toggle('selected', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });
      state[step] = btn.getAttribute('data-val');
      render();
    });
  });

  function render() {
    let key = 'startup';
    if (state.type === 'ecommerce' || state.type === 'community' || state.traffic === 'heavy') key = 'cloudways';
    else if (state.type === 'business' || state.traffic === 'medium') key = 'growbig';
    const r = QUIZ_RESULTS[key];

    title.textContent = r.title;
    desc.textContent = r.desc;
    price.innerHTML = `${escapeHtml(r.price)}<small>${escapeHtml(r.note)}</small>`;
    link.href = r.href;
    link.textContent = r.cta;
  }
}

// ----------------------------------------------------
// 5. Category filter
// ----------------------------------------------------
function initCategoryFilter() {
  const buttons = document.querySelectorAll('.category-tab-btn');
  if (!buttons.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      buttons.forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });
      const category = btn.getAttribute('data-category');
      document.querySelectorAll('.review-card').forEach((card) => {
        card.hidden = !(category === 'all' || card.getAttribute('data-category') === category);
      });
    });
  });
}
