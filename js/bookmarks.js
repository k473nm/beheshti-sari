// ---------- ذخیره‌کردن صفحه‌ها و خبرها برای مطالعهٔ بعدی (بوکمارک) ----------

(function initBookmarks() {
  if (document.querySelector('.admin')) return;   // پنل مدیریت ساده بماند

  const STORAGE_KEY = 'beheshti-bookmarks';
  const TYPE_LABELS = { news: 'خبر', page: 'صفحه' };
  const svg = '<svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.8h12a1 1 0 0 1 1 1v15.4l-7-4.2-7 4.2V4.8a1 1 0 0 1 1-1Z"/></svg>';

  // نشانی‌ها نسبت به ریشهٔ سایت ذخیره می‌شوند تا در همهٔ صفحه‌ها کار کنند.
  const ROOT = /\/$/.test(SITE_ROOT) ? SITE_ROOT : `${SITE_ROOT}/`;
  function toSitePath(href) {
    const url = new URL(href, location.href);
    if (url.origin !== location.origin) return url.href;
    if (url.pathname.startsWith(ROOT)) return url.pathname.slice(ROOT.length) + url.search + url.hash;
    return url.pathname + url.search + url.hash;
  }
  function toHref(stored) {
    return /^https?:/i.test(stored) ? stored : `${ROOT}${stored}`;
  }

  function read() {
    try {
      const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(list) ? list.filter(item => item && item.id && item.title) : [];
    } catch (_) {
      return [];
    }
  }

  let items = read();
  let panelOpen = false;
  let previousFocus = null;

  function isSaved(id) {
    return items.some(item => item.id === id);
  }

  function toggle(item) {
    if (isSaved(item.id)) items = items.filter(saved => saved.id !== item.id);
    else items = [item, ...items];
    persist();
  }

  // ---------- دکمهٔ بالای نوار (باز کردن فهرست ذخیره‌شده‌ها) ----------
  const trigger = el('button', 'bookmark-trigger');
  trigger.type = 'button';
  trigger.setAttribute('aria-label', 'ذخیره‌شده‌ها برای مطالعه');
  trigger.innerHTML = `${svg}<span class="label">ذخیره‌ها</span><span class="bookmark-count" hidden></span>`;
  const countBadge = trigger.querySelector('.bookmark-count');
  updateBadge();
  const navTools = document.querySelector('.nav-tools');
  const navbar = document.querySelector('.navbar');
  if (navTools) navTools.append(trigger);
  else if (navbar) navbar.append(trigger);

  // ---------- پنجرهٔ فهرست ----------
  const overlay = el('div', 'bookmarks-overlay');
  overlay.hidden = true;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'فهرست صفحه‌ها و خبرهای ذخیره‌شده');
  const panel = el('section', 'bookmarks-panel');
  const heading = el('div', 'bookmarks-heading');
  heading.append(el('b', '', 'ذخیره‌شده‌ها برای مطالعه'));
  const close = el('button', 'bookmarks-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'بستن فهرست ذخیره‌شده‌ها');
  heading.append(close);
  const hint = el('p', 'bookmarks-hint', 'خبرها و صفحه‌هایی که ذخیره کرده‌ای اینجا می‌مانند.');
  const list = el('div', 'bookmarks-list');
  panel.append(heading, hint, list);
  overlay.append(panel);
  document.body.append(overlay);

  function updateBadge() {
    countBadge.textContent = faDigits(items.length);
    countBadge.hidden = items.length === 0;
    trigger.setAttribute('aria-label', items.length ? `ذخیره‌شده‌ها برای مطالعه (${faDigits(items.length)} مورد)` : 'ذخیره‌شده‌ها برای مطالعه');
  }

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch (_) {}
    updateBadge();
    syncButtons();
    if (panelOpen) renderList();
  }

  function renderList() {
    list.replaceChildren();
    updateBadge();
    if (!items.length) {
      list.append(el('p', 'bookmark-empty', 'هنوز چیزی ذخیره نکرده‌ای. روی نشانک کنار خبرها یا بالای صفحه‌ها بزن تا اینجا اضافه شود.'));
      return;
    }
    items.forEach(item => {
      const row = el('div', 'bookmark-item');
      const link = el('a');
      link.href = toHref(item.url);
      link.append(el('b', '', item.title), el('small', '', [TYPE_LABELS[item.type] || 'مورد', item.meta].filter(Boolean).join(' · ')));
      const remove = el('button', 'bookmark-remove', '×');
      remove.type = 'button';
      remove.setAttribute('aria-label', `حذف «${item.title}» از ذخیره‌شده‌ها`);
      remove.addEventListener('click', () => toggle(item));
      row.append(link, remove);
      list.append(row);
    });
  }

  function openPanel() {
    previousFocus = document.activeElement;
    panelOpen = true;
    overlay.hidden = false;
    document.body.classList.add('bookmarks-open');
    renderList();
    close.focus();
  }

  function closePanel() {
    panelOpen = false;
    overlay.hidden = true;
    document.body.classList.remove('bookmarks-open');
    previousFocus?.focus?.();
  }

  trigger.addEventListener('click', openPanel);
  close.addEventListener('click', closePanel);
  overlay.addEventListener('click', event => { if (event.target === overlay) closePanel(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && panelOpen) closePanel();
  });

  // ---------- نشانک‌ها روی خبرها و صفحه‌ها ----------
  function makeButton(item, extraClass = '') {
    const button = el('button', `bookmark-btn ${extraClass}`.trim());
    button.type = 'button';
    button.dataset.bookmarkId = item.id;
    button.innerHTML = svg;
    button.setAttribute('aria-pressed', String(isSaved(item.id)));
    button.setAttribute('aria-label', isSaved(item.id) ? `حذف «${item.title}» از ذخیره‌شده‌ها` : `ذخیرهٔ «${item.title}» برای مطالعه`);
    button.setAttribute('title', isSaved(item.id) ? 'حذف از ذخیره‌شده‌ها' : 'ذخیره برای مطالعه');
    button.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      toggle(item);
    });
    button.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        toggle(item);
      }
    });
    return button;
  }

  function syncButtons() {
    document.querySelectorAll('.bookmark-btn[data-bookmark-id]').forEach(button => {
      const id = button.dataset.bookmarkId;
      const item = items.find(saved => saved.id === id);
      button.setAttribute('aria-pressed', String(Boolean(item)));
    });
  }

  function decorateNewsCard(card) {
    if (card.dataset.bookmarkReady) return;
    card.dataset.bookmarkReady = '1';
    let id = '';
    try { id = new URL(card.href, location.href).searchParams.get('id') || ''; } catch (_) {}
    const titleNode = card.querySelector('b');
    const title = titleNode?.textContent?.trim();
    if (!id || !title) return;
    const item = {
      id: `news:${id}`,
      type: 'news',
      title,
      url: `pages/news.html?id=${encodeURIComponent(id)}`,
      meta: card.querySelector('time')?.textContent?.trim() || ''
    };
    // داخل لینک کارت هستیم، پس از span با نقش دکمه استفاده می‌کنیم.
    const button = makeButton(item);
    button.removeAttribute('type');
    button.setAttribute('role', 'button');
    button.tabIndex = 0;
    card.append(button);
  }

  function decorateArticle() {
    const article = document.querySelector('.article');
    const tools = article?.querySelector('.article-tools');
    if (!tools || tools.querySelector('[data-bookmark-role="article"]')) return;
    const id = new URLSearchParams(location.search).get('id');
    const title = article.querySelector('h1')?.textContent?.trim();
    if (!id || !title) return;
    const item = {
      id: `news:${id}`,
      type: 'news',
      title,
      url: `pages/news.html?id=${encodeURIComponent(id)}`,
      meta: article.querySelector('time')?.textContent?.trim() || ''
    };
    const button = makeButton(item, 'share-button article-tool');
    button.dataset.bookmarkRole = 'article';
    button.classList.remove('bookmark-btn');
    button.classList.add('bookmark-tool');
    button.append(el('span', 'bookmark-tool-label', 'ذخیره برای مطالعه'));
    tools.append(button);
  }

  function decoratePageTitle() {
    const title = document.querySelector('.page-title');
    if (!title || title.dataset.bookmarkReady) return;
    const text = title.textContent.trim();
    if (!text) return;
    title.dataset.bookmarkReady = '1';
    const path = toSitePath(location.href).split('#')[0];
    const item = { id: `page:${path}`, type: 'page', title: text, url: path };
    title.append(makeButton(item, 'title-bookmark'));
  }

  let scheduled = false;
  function scan() {
    scheduled = false;
    document.querySelectorAll('.news-card').forEach(decorateNewsCard);
    decorateArticle();
    decoratePageTitle();
  }
  function scheduleScan() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(scan);
  }

  scan();
  new MutationObserver(scheduleScan).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY) {
      items = read();
      updateBadge();
      syncButtons();
      if (panelOpen) renderList();
    }
  });
})();
