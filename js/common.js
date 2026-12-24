// کدهای مشترک همه‌ی صفحه‌ها

// ریشهٔ سایت از آدرس خود اسکریپت به دست می‌آید؛ روی دامنهٔ جدا و صفحهٔ ۴۰۴ هم درست کار می‌کند.
const SITE_ROOT = (() => {
  const src = document.currentScript?.src;
  if (src) {
    const path = new URL(src).pathname;
    if (path.includes('/js/')) return path.split('/js/')[0] + '/';
  }
  return location.pathname.includes('/pages/') ? '../' : './';
})();
// اگر صفحه در ریشهٔ سایت است، لینک‌های کوتاه به پوشهٔ pages اشاره می‌کنند.
const PAGE_PREFIX = new URL('.', document.baseURI).pathname === SITE_ROOT ? 'pages/' : '';

// نشانی بک‌اند روی Vercel. اگر پاسخ نداد، سایت داده‌ها را از نسخهٔ استاتیک data/*.json می‌خواند.
const API_BASE = 'https://beheshti-sari-api.vercel.app/api/';
const API_NAMES = { news: 'news', events: 'calendar', downloads: 'downloads', honors: 'honors', gallery: 'gallery', channels: 'channels' };

// ---------- تم سراسری روز و شب ----------
(function initTheme() {
  const root = document.documentElement;
  const storageKey = 'beheshti-theme';
  const svg = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const icons = {
    dark: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>'),
    light: svg('<path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.7 8.7 0 1 0 20.2 15.4Z"/>')
  };
  const isTheme = value => value === 'light' || value === 'dark';
  let currentTheme = root.dataset.theme === 'light' ? 'light' : 'dark';

  function applyTheme(theme, persist = true) {
    currentTheme = theme === 'light' ? 'light' : 'dark';
    root.dataset.theme = currentTheme;
    const label = currentTheme === 'dark' ? 'فعال‌کردن حالت روز' : 'فعال‌کردن حالت شب';
    document.querySelectorAll('.theme-toggle').forEach(button => {
      button.innerHTML = icons[currentTheme];
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
      button.setAttribute('aria-pressed', String(currentTheme === 'light'));
    });
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', currentTheme === 'light' ? '#f4f7fb' : '#050d19');
    if (persist) {
      try { localStorage.setItem(storageKey, currentTheme); } catch (_) {}
    }
  }

  try {
    const saved = localStorage.getItem(storageKey);
    if (isTheme(saved)) currentTheme = saved;
  } catch (_) {}

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'theme-toggle';
  button.addEventListener('click', () => applyTheme(currentTheme === 'dark' ? 'light' : 'dark'));
  const navbar = document.querySelector('.navbar');
  if (navbar) navbar.append(button);
  else document.querySelector('.admin')?.prepend(button);
  applyTheme(currentTheme, false);

  window.addEventListener('storage', event => {
    if (event.key === storageKey && isTheme(event.newValue)) applyTheme(event.newValue, false);
  });
})();


// ---------- منوی موبایل ----------
const menuButton = document.querySelector('.menu-toggle');
const nav = document.getElementById('nav');

if (menuButton && nav) {
  const setMenu = (open, restoreFocus = false) => {
    nav.classList.toggle('show', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'بستن منو' : 'باز کردن منو');
    menuButton.textContent = open ? '×' : '☰';
    if (restoreFocus) menuButton.focus();
  };

  menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('show')));
  nav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });

  document.addEventListener('pointerdown', event => {
    if (!nav.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('show')) setMenu(false, true);
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 720) setMenu(false); });
}

// ---------- خواندن داده: اول از API، اگر جواب نداد از فایل JSON ----------
async function getData(name) {
  const apiName = API_NAMES[name];
  if (apiName) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch(`${API_BASE}${apiName}/`, { signal: controller.signal });
      clearTimeout(timer);
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) return apiItems(name, data);
      }
    } catch (_) {
      clearTimeout(timer);
    }
  }
  const response = await fetch(`${SITE_ROOT}data/${name}.json`);
  if (!response.ok) throw new Error(`فایل ${name}.json پیدا نشد`);
  return response.json();
}

// فایل‌های دانلودی که هنوز روی فضای ابری نیستند از پوشهٔ downloads خود سایت خوانده می‌شوند
function apiItems(name, data) {
  if (name !== 'downloads') return data;
  return data.map(item => {
    const match = /^https?:\/\/[^/]+\/media\/(.+)$/.exec(item.file || '');
    return match ? { ...item, file: match[1] } : item;
  });
}

// ---------- ساخت یک عنصر با متن امن ----------
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---------- نشانی فایل: نشانی کامل بماند، مسیر داخلی به ریشه‌ی سایت وصل شود ----------
function assetUrl(path) {
  return /^(https?:|data:|\/)/i.test(path) ? path : `${SITE_ROOT}${path}`;
}

// ---------- یکسان‌سازی متن برای جست‌وجو (ی و ک عربی، نیم‌فاصله) ----------
function normalizeText(value) {
  return String(value || '').toLocaleLowerCase('fa')
    .replace(/[\u064A]/g, 'ی').replace(/[\u0643]/g, 'ک')
    .replace(/[\u200c\s]+/g, ' ').trim();
}

// ---------- نوار جست‌وجو و دکمه‌های فیلتر (در افتخارات و دانلودها) ----------
function contentToolbar(label) {
  const toolbar = el('div', 'content-toolbar');
  const search = el('input', 'content-search');
  search.type = 'search';
  search.placeholder = `${label}…`;
  search.setAttribute('aria-label', label);
  const filtersBox = el('div', 'filters');
  toolbar.append(search, filtersBox);
  return { toolbar, search, filtersBox };
}

function renderFilterButtons(box, entries, current, onSelect) {
  box.replaceChildren();
  for (const [key, label] of entries) {
    const button = el('button', key === current ? 'active' : '', label);
    button.type = 'button';
    button.dataset.key = key;
    button.addEventListener('click', () => {
      [...box.children].forEach(b => b.classList.toggle('active', b.dataset.key === key));
      onSelect(key);
    });
    box.append(button);
  }
}

// ---------- عکس بالای کارت ----------
function cardImage(path, alt = '') {
  const img = el('img', 'news-img');
  img.src = assetUrl(path);
  img.alt = alt;
  img.loading = 'lazy';
  return img;
}

// ---------- متن ساده با پشتیبانی از **پررنگ** ----------
function appendRichText(node, text) {
  String(text || '').split('**').forEach((part, index) => {
    if (!part) return;
    node.append(index % 2 ? el('strong', '', part) : document.createTextNode(part));
  });
  return node;
}

// ---------- کارت خبر (لینک به صفحه‌ی همان خبر) ----------
function newsCard(item) {
  const card = el('a', 'card news-card');
  card.href = `${PAGE_PREFIX}news.html?id=${encodeURIComponent(item.id)}`;
  if (item.image) card.append(cardImage(item.image));
  if (item.video) card.append(el('span', 'news-video-badge', '▶ ویدیو دارد'));
  card.append(el('time', '', item.date));
  if (NEWS_CATEGORIES[item.category]) card.append(el('span', 'tag', NEWS_CATEGORIES[item.category]));
  card.append(appendRichText(el('b'), item.title), appendRichText(el('p'), item.summary));
  return card;
}

// ---------- تبدیل رقم‌های انگلیسی به فارسی ----------
function faDigits(value) {
  return String(value).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
}


// ---------- برچسب‌های مشترک ----------
// کلیدها در پنل مدیریت و صفحه‌های سایت مشترک‌اند
const HONOR_CATEGORIES = { olympiad: 'المپیاد', konkoor: 'کنکور', kharazmi: 'جشنواره خوارزمی', other: 'سایر' };
const EVENT_TYPES = { event: 'رویداد', exam: 'امتحان', holiday: 'تعطیلی' };
const DOWNLOAD_CATEGORIES = { forms: 'فرم‌ها', schedules: 'برنامه‌ها', resources: 'منابع آموزشی', other: 'سایر' };
const NEWS_CATEGORIES = { announcement: 'اطلاعیه', educational: 'آموزشی', cultural: 'فرهنگی', sports: 'ورزشی', competition: 'مسابقات', other: 'سایر' };

const CHANNEL_PLATFORMS = {
  eitaa: { label: 'ایتا', icon: '📣' },
  bale: { label: 'بله', icon: '💬' },
  telegram: { label: 'تلگرام', icon: '✈️' },
  instagram: { label: 'اینستاگرام', icon: '📷' },
  rubika: { label: 'روبیکا', icon: '📲' },
  website: { label: 'وب‌سایت', icon: '🌐' }
};

// حجم فایل به متن فارسی (مثلاً ۲۵۶ کیلوبایت، ۲٫۴ مگابایت)
function formatSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${faDigits(Math.max(1, Math.round(bytes / 1024)))} کیلوبایت`;
  return `${faDigits((bytes / 1048576).toFixed(1)).replace('.', '٫')} مگابایت`;
}

// ---------- ورود پنهان به پنل مدیریت ----------
// ۵ بار پشت‌سرهم (در ۳ ثانیه) روی نوشته‌ی پاورقی بزن
const footerText = document.querySelector('.footer p');
if (footerText) {
  let taps = [];
  footerText.addEventListener('click', () => {
    const now = Date.now();
    taps = [...taps.filter(time => now - time < 3000), now];
    if (taps.length >= 5) location.href = `${PAGE_PREFIX}admin.html`;
  });
}

// ---------- آیکون تب (موقت تا آمدن لوگو) ----------
if (!document.querySelector('link[rel~="icon"]')) {
  const icon = document.createElement('link');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🎓</text></svg>';
  icon.rel = 'icon';
  icon.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  document.head.append(icon);
}

// ---------- جلوه‌های ظاهری هنگام اسکرول ----------
(function addScrollEffects() {
  if (document.querySelector('.admin')) return;   // پنل مدیریت ساده بماند

  const progress = el('div', 'scroll-progress');
  const toTop = el('button', 'to-top', '↑');
  toTop.type = 'button';
  toTop.setAttribute('aria-label', 'بازگشت به بالای صفحه');
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  document.body.append(progress, toTop);

  const navbar = document.querySelector('.navbar');
  let waiting = false;   // برای اینکه در هر فریم فقط یک بار محاسبه شود
  let lastY = window.scrollY;

  function update() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    toTop.classList.toggle('show', y > 600);
    if (navbar) {
      navbar.classList.toggle('scrolled', y > 24);
      // هنگام اسکرول به پایین نوار جمع می‌شود تا روی محتوا نیفتد؛ با اسکرول به بالا برمی‌گردد.
      const keepOpen = document.body.classList.contains('site-search-open')
        || document.body.classList.contains('bookmarks-open')
        || !!nav?.classList.contains('show');
      if (keepOpen || y < 140) navbar.classList.remove('nav-hidden');
      else if (y > lastY + 6) navbar.classList.add('nav-hidden');
      else if (y < lastY - 6) navbar.classList.remove('nav-hidden');
    }
    lastY = y;
    waiting = false;
  }

  window.addEventListener('scroll', () => {
    if (!waiting) {
      waiting = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
})();


// ---------- بزرگ‌نمایی سراسری تصاویر سایت ----------
(function initGlobalImageZoom() {
  const overlay = el('div', 'gallery-lightbox');
  overlay.hidden = true;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'نمایش بزرگ تصویر');
  const close = el('button', 'lightbox-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'بستن تصویر');
  const image = el('img', 'lightbox-image');
  const caption = el('p', 'lightbox-caption');
  overlay.append(close, image, caption);
  document.body.append(overlay);
  let previousFocus = null;

  function shouldZoom(img) {
    return img && !img.closest('.gallery-lightbox, .admin, .video-preview, video') &&
      !img.classList.contains('lightbox-image') && !img.classList.contains('no-zoom');
  }

  function prepare(root) {
    const images = root.matches?.('img') ? [root] : [...(root.querySelectorAll?.('img') || [])];
    images.forEach(img => {
      if (!shouldZoom(img)) return;
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', img.alt ? `نمایش بزرگ تصویر: ${img.alt}` : 'نمایش بزرگ تصویر');
      img.classList.add('zoomable-image');
    });
  }

  function show(img) {
    if (!shouldZoom(img)) return;
    previousFocus = document.activeElement;
    image.src = img.currentSrc || img.src;
    image.alt = img.alt || 'تصویر دبیرستان شهید بهشتی ساری';
    caption.textContent = img.closest('figure')?.querySelector('figcaption')?.textContent || img.alt || '';
    overlay.hidden = false;
    document.body.classList.add('lightbox-open');
    close.focus();
  }

  function hide() {
    overlay.hidden = true;
    image.removeAttribute('src');
    document.body.classList.remove('lightbox-open');
    previousFocus?.focus?.();
  }

  prepare(document);
  new MutationObserver(records => records.forEach(record => {
    record.addedNodes.forEach(node => { if (node.nodeType === 1) prepare(node); });
  })).observe(document.body, { childList: true, subtree: true });

  document.addEventListener('click', event => {
    const img = event.target.closest?.('img');
    if (!shouldZoom(img)) return;
    event.preventDefault();
    event.stopPropagation();
    show(img);
  }, true);

  document.addEventListener('keydown', event => {
    const img = event.target.closest?.('img.zoomable-image');
    if (img && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      show(img);
      return;
    }
    if (!overlay.hidden && event.key === 'Escape') hide();
    if (!overlay.hidden && event.key === 'Tab') {
      event.preventDefault();
      close.focus();
    }
  });
  close.addEventListener('click', hide);
  overlay.addEventListener('click', event => { if (event.target === overlay) hide(); });
})();


// ---------- جست‌وجوی سراسری واقعی سایت ----------
(function initSiteSearch() {
  const navbar = document.querySelector('.navbar');
  if (!navbar || document.querySelector('.admin')) return;

  const trigger = el('button', 'search-trigger', 'جست‌وجو');
  trigger.type = 'button';
  trigger.setAttribute('aria-label', 'جست‌وجو در همه بخش‌های سایت');
  trigger.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg><span>جست‌وجو</span><kbd>Ctrl K</kbd>';
  const navTools = el('div', 'nav-tools');
  const themeToggle = navbar.querySelector('.theme-toggle');
  if (themeToggle) navTools.append(themeToggle);
  navTools.append(trigger);
  navbar.append(navTools);

  const overlay = el('div', 'site-search-overlay');
  overlay.hidden = true;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'جست‌وجوی سراسری سایت');
  const panel = el('section', 'site-search-panel');
  const heading = el('div', 'site-search-heading');
  heading.append(el('b', '', 'جست‌وجو در سایت'));
  const close = el('button', 'site-search-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'بستن جست‌وجو');
  heading.append(close);
  const input = el('input', 'site-search-input');
  input.type = 'search';
  input.placeholder = 'خبر، اطلاعیه، فایل، رویداد یا افتخار…';
  input.setAttribute('aria-label', 'عبارت مورد جست‌وجو');
  input.autocomplete = 'off';
  const hint = el('p', 'site-search-hint', 'برای جست‌وجو در عنوان و توضیحات، عبارت موردنظر را بنویسید.');
  const results = el('div', 'site-search-results');
  panel.append(heading, input, hint, results);
  overlay.append(panel);
  document.body.append(overlay);

  const index = [];
  let loaded = false;
  let previousFocus = null;

  async function loadIndex() {
    if (loaded) return;
    hint.textContent = 'در حال آماده‌سازی اطلاعات…';
    const [news, events, downloads, honors] = await Promise.allSettled([
      getData('news'), getData('events'), getData('downloads'), getData('honors')
    ]);
    const add = (result, mapper) => {
      if (result.status === 'fulfilled' && Array.isArray(result.value)) index.push(...result.value.map(mapper));
    };
    const join = (...parts) => parts.join(' ');
    add(news, item => ({ type: 'خبر', title: item.title, detail: [item.date, item.summary].filter(Boolean).join(' · '), search: join(item.title, item.summary, item.body, item.date), href: `${PAGE_PREFIX}news.html?id=${encodeURIComponent(item.id)}` }));
    add(events, item => ({ type: 'تقویم', title: item.title, detail: [item.date, item.endDate].filter(Boolean).join(' تا '), search: join(item.title, item.date, item.endDate), href: `${PAGE_PREFIX}calendar.html` }));
    add(downloads, item => ({ type: 'فایل', title: item.title, detail: [DOWNLOAD_CATEGORIES[item.category], item.description].filter(Boolean).join(' · '), search: join(item.title, item.description, item.category), href: assetUrl(item.file) }));
    add(honors, item => ({ type: 'افتخار', title: item.title, detail: [item.year, item.student, item.description].filter(Boolean).join(' · '), search: join(item.title, item.student, item.description, item.year), href: `${PAGE_PREFIX}honors.html` }));
    loaded = true;
    hint.textContent = index.length ? 'نتایج از اخبار، تقویم، مرکز دانلود و افتخارات نمایش داده می‌شوند.' : 'فعلاً اطلاعاتی برای جست‌وجو در دسترس نیست.';
  }

  function renderResults() {
    const term = normalizeText(input.value);
    results.replaceChildren();
    if (!term) {
      hint.textContent = 'برای جست‌وجو در عنوان و توضیحات، عبارت موردنظر را بنویسید.';
      return;
    }
    const matches = index.filter(item => normalizeText(item.search).includes(term)).slice(0, 12);
    if (!matches.length) {
      results.append(el('p', 'site-search-empty', 'نتیجه‌ای پیدا نشد. عبارت دیگری را امتحان کنید.'));
      return;
    }
    hint.textContent = `${faDigits(matches.length)} نتیجه نمایش داده می‌شود.`;
    matches.forEach(item => {
      const link = el('a', 'site-search-result');
      link.href = item.href;
      const text = el('span', 'site-search-result-copy');
      text.append(el('b', '', item.title), el('small', '', item.detail || item.type));
      link.append(text, el('span', 'site-search-result-type', item.type));
      results.append(link);
    });
  }

  async function openSearch() {
    previousFocus = document.activeElement;
    overlay.hidden = false;
    document.body.classList.add('site-search-open');
    input.value = '';
    results.replaceChildren();
    hint.textContent = 'در حال آماده‌سازی اطلاعات…';
    input.focus();
    try { await loadIndex(); } catch (error) {
      console.error(error);
      hint.textContent = 'بارگذاری اطلاعات جست‌وجو ممکن نشد. دوباره تلاش کنید.';
    }
    renderResults();
  }

  function closeSearch() {
    overlay.hidden = true;
    document.body.classList.remove('site-search-open');
    previousFocus?.focus?.();
  }

  trigger.addEventListener('click', openSearch);
  close.addEventListener('click', closeSearch);
  input.addEventListener('input', renderResults);
  overlay.addEventListener('click', event => { if (event.target === overlay) closeSearch(); });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (overlay.hidden) openSearch(); else input.focus();
    } else if (event.key === 'Escape' && !overlay.hidden) {
      closeSearch();
    } else if (!overlay.hidden && event.key === 'Tab') {
      const focusables = [...panel.querySelectorAll('button, input, a[href]')];
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
})();
