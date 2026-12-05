// کدهای مشترک همه‌ی صفحه‌ها

// ---------- تم سراسری روز و شب ----------
(function initTheme() {
  const root = document.documentElement;
  const storageKey = 'beheshti-theme';
  let currentTheme = root.dataset.theme === 'light' ? 'light' : 'dark';

  function iconMarkup(theme) {
    return theme === 'dark'
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.7 8.7 0 1 0 20.2 15.4Z"/></svg>';
  }

  function applyTheme(theme, persist = true) {
    currentTheme = theme === 'light' ? 'light' : 'dark';
    root.dataset.theme = currentTheme;
    document.querySelectorAll('.theme-toggle').forEach(button => {
      button.innerHTML = iconMarkup(currentTheme);
      const label = currentTheme === 'dark' ? 'فعال‌کردن حالت روز' : 'فعال‌کردن حالت شب';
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
    if (saved === 'light' || saved === 'dark') currentTheme = saved;
  } catch (_) {}
  applyTheme(currentTheme, false);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'theme-toggle';
  button.innerHTML = iconMarkup(currentTheme);
  const initialLabel = currentTheme === 'dark' ? 'فعال‌کردن حالت روز' : 'فعال‌کردن حالت شب';
  button.setAttribute('aria-label', initialLabel);
  button.setAttribute('title', initialLabel);
  button.setAttribute('aria-pressed', String(currentTheme === 'light'));
  button.addEventListener('click', () => applyTheme(currentTheme === 'dark' ? 'light' : 'dark'));
  const navbar = document.querySelector('.navbar');
  if (navbar) navbar.append(button);
  else {
    const admin = document.querySelector('.admin');
    if (admin) admin.prepend(button);
  }
  window.addEventListener('storage', event => {
    if (event.key === storageKey && (event.newValue === 'light' || event.newValue === 'dark')) applyTheme(event.newValue, false);
  });
})();

const SITE_ROOT = location.pathname.includes('/pages/') ? '../' : './';
const PAGE_PREFIX = location.pathname.includes('/pages/') ? '' : 'pages/';


// ---------- منوی موبایل ----------
const menuButton = document.querySelector('.menu-toggle');
const nav = document.getElementById('nav');

if (menuButton && nav) {
  const closeMenu = (restoreFocus = false) => {
    nav.classList.remove('show');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'باز کردن منو');
    menuButton.textContent = '☰';
    if (restoreFocus) menuButton.focus();
  };

  menuButton.addEventListener('click', () => {
    const open = !nav.classList.contains('show');
    nav.classList.toggle('show', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'بستن منو' : 'باز کردن منو');
    menuButton.textContent = open ? '×' : '☰';
  });

  nav.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });

  document.addEventListener('pointerdown', event => {
    if (!nav.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('show')) closeMenu(true);
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 720) closeMenu();
  });
}

// ---------- خواندن داده از فایل JSON ----------
async function getData(name) {
  const response = await fetch(`${SITE_ROOT}data/${name}.json`);
  if (!response.ok) throw new Error(`فایل ${name}.json پیدا نشد`);
  return response.json();
}

// ---------- ساخت یک عنصر با متن امن ----------
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---------- عکس بالای کارت ----------
function cardImage(path, alt = '') {
  const img = el('img', 'news-img');
  img.src = /^(https?:|data:|\/)/i.test(path) ? path : `${SITE_ROOT}${path}`;
  img.alt = alt;
  img.loading = 'lazy';
  return img;
}

// ---------- کارت خبر (لینک به صفحه‌ی همان خبر) ----------
function newsCard(item) {
  const card = el('a', 'card news-card');
  card.href = `${PAGE_PREFIX}news.html?id=${encodeURIComponent(item.id)}`;
  if (item.image) card.append(cardImage(item.image));
  if (item.video) card.append(el('span', 'news-video-badge', '▶ ویدیو دارد'));
  card.append(el('time', '', item.date), el('b', '', item.title), el('p', '', item.summary));
  return card;
}

// ---------- تبدیل رقم‌های انگلیسی به فارسی ----------
function faDigits(value) {
  return String(value).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
}


// ---------- برچسب‌های مشترک پنل مدیریت ----------
// توجه: این فهرست‌ها باید با CATEGORIES در honors.js و TYPES در calendar.js یکی باشند
const HONOR_CATEGORIES = { olympiad: 'المپیاد', konkoor: 'کنکور', kharazmi: 'جشنواره خوارزمی', other: 'سایر' };
const EVENT_TYPES = { event: 'رویداد', exam: 'امتحان', holiday: 'تعطیلی' };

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


// ---------- برچسب‌های مرکز دانلود و کانال‌ها ----------
const DOWNLOAD_CATEGORIES = { forms: 'فرم‌ها', schedules: 'برنامه‌ها', resources: 'منابع آموزشی', other: 'سایر' };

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

  function update() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    toTop.classList.toggle('show', window.scrollY > 600);
    navbar?.classList.toggle('scrolled', window.scrollY > 24);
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

// دسته‌بندی خبرها؛ کلیدها در پنل مدیریت و صفحه اخبار مشترک‌اند
const NEWS_CATEGORIES = { announcement: 'اطلاعیه', educational: 'آموزشی', cultural: 'فرهنگی', sports: 'ورزشی', competition: 'مسابقات', other: 'سایر' };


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
