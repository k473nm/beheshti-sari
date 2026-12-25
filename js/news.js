const view = document.getElementById('news-view');
const id = new URLSearchParams(location.search).get('id');
let allNews = [];
let activeCategory = 'all';

async function init() {
  try {
    allNews = await getData('news');
    view.replaceChildren();
    if (id === null) return showList(allNews);
    const item = allNews.find(n => String(n.id) === id);
    if (item) showArticle(item); else showMissing();
  } catch (error) {
    console.error(error);
    view.replaceChildren(el('p', 'muted', 'بارگذاری اخبار ممکن نشد.'));
  }
}

function showList(news) {
  document.title = 'اخبار و اطلاعیه‌ها | دبیرستان شهید بهشتی ساری (سمپاد ساری)';
  view.append(el('h1', 'page-title', 'همه‌ی اخبار'), el('p', 'page-lead', 'تازه‌ترین خبرها، اطلاعیه‌ها و رویدادهای دبیرستان شهید بهشتی ساری (سمپاد ساری) را اینجا بخوانید.'));
  const toolbar = el('div', 'content-toolbar');
  const search = el('input', 'content-search');
  search.type = 'search';
  search.placeholder = 'جست‌وجو در عنوان و متن خبرها…';
  search.setAttribute('aria-label', 'جست‌وجو در خبرها');
  const filters = el('div', 'filters');
  const grid = el('div', 'news-grid');
  const empty = el('p', 'muted empty-results', 'خبری با این عبارت پیدا نشد.');
  const usedCategories = [...new Set(news.map(item => item.category || 'uncategorized'))];
  const buttons = [['all','همه'], ...usedCategories.map(key => [key, key === 'uncategorized' ? 'دسته‌بندی‌نشده' : (NEWS_CATEGORIES[key] || key)])];
  function render() {
    const term = normalize(search.value);
    const shown = news.filter(item => {
      const text = normalize([item.title,item.summary,item.body,item.date].join(' '));
      const categoryOk = activeCategory === 'all' || (item.category || 'uncategorized') === activeCategory;
      return categoryOk && (!term || text.includes(term));
    });
    grid.replaceChildren();
    shown.forEach(item => grid.append(newsCard(item)));
    empty.hidden = shown.length > 0;
    count.textContent = `${faDigits(shown.length)} خبر`;
  }
  const count = el('small','muted');
  search.addEventListener('input', render);
  for (const [key,label] of buttons) {
    const button = el('button', key === activeCategory ? 'active' : '', label);
    button.type = 'button';
    button.addEventListener('click', () => {
      activeCategory = key;
      [...filters.children].forEach(b => b.classList.toggle('active', b.dataset.key === key));
      render();
    });
    button.dataset.key = key;
    filters.append(button);
  }
  toolbar.append(search, filters, count);
  view.append(toolbar, grid, empty);
  render();
}

function normalize(value) {
  return String(value || '').toLocaleLowerCase('fa')
    .replace(/[\u064A]/g,'ی').replace(/[\u0643]/g,'ک')
    .replace(/[\u200c\s]+/g,' ').trim();
}

function showArticle(item) {
  document.title = `${item.title} | دبیرستان شهید بهشتی ساری (سمپاد ساری)`;
  // نسخهٔ استاتیک خبر، نسخهٔ اصلی برای موتورهای جست‌وجو است
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.href = `${SITE_ROOT}news/${encodeURIComponent(item.id)}.html`;
  const back = el('a', 'back', '→ همه‌ی اخبار');
  back.href = 'news.html';
  const article = el('article', 'article');
  article.append(el('time', '', item.date), appendRichText(el('h1'), item.title));
  if (item.image) {
    const img = el('img', 'article-img');
    img.src = /^(https?:|data:|\/)/i.test(item.image) ? item.image : `${SITE_ROOT}${item.image}`;
    img.alt = item.title;
    img.loading = 'lazy';
    article.append(img);
  }
  if (item.video) {
    const player = el('video', 'article-video');
    player.controls = true; player.playsInline = true; player.preload = 'metadata';
    player.setAttribute('aria-label', `ویدیوی خبر: ${item.title}`);
    const source = document.createElement('source');
    source.src = /^(https?:|\/)/i.test(item.video) ? item.video : `${SITE_ROOT}${item.video}`;
    source.type = item.video.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4';
    player.append(source, el('p', '', 'مرورگر شما از پخش این ویدیو پشتیبانی نمی‌کند.'));
    article.append(player);
  }
  (item.body || item.summary || '').split('\n\n').forEach(p => article.append(appendRichText(el('p'), p)));
  const tools = el('div', 'article-tools');
  const reading = el('button', 'share-button article-tool', 'حالت مطالعه');
  reading.type = 'button';
  reading.setAttribute('aria-pressed', 'false');
  reading.addEventListener('click', () => {
    const active = document.body.classList.toggle('reading-mode');
    reading.setAttribute('aria-pressed', String(active));
    reading.textContent = active ? 'خروج از حالت مطالعه' : 'حالت مطالعه';
  });
  const print = el('button', 'share-button article-tool', 'چاپ خبر');
  print.type = 'button';
  print.addEventListener('click', () => window.print());
  tools.append(reading, print);

  const share = el('button','share-button article-tool','اشتراک‌گذاری خبر');
  share.type = 'button';
  share.addEventListener('click', async () => {
    const shareData = { title: item.title, text: item.summary || item.title, url: location.href };
    try {
      if (navigator.share) await navigator.share(shareData);
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(location.href);
        share.textContent = 'لینک خبر کپی شد';
      } else {
        window.prompt('لینک خبر را کپی کن:', location.href);
      }
    } catch (error) {
      if (error.name !== 'AbortError') console.error(error);
    }
  });
  tools.append(share);
  article.append(tools);
  view.append(back, article);
}

function showMissing() {
  const back = el('a', 'back', '→ همه‌ی اخبار');
  back.href = 'news.html';
  view.append(back, el('p', 'muted', 'این خبر پیدا نشد.'));
}

init();
