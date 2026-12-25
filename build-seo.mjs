// بازسازى محتواى استاتيک براى موتورهاى جست‌وجو + نقشهٔ سایت
// اجرا: node build-seo.mjs  (داخل پوشهٔ ریشهٔ سایت)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const SITE = 'https://k473nm.github.io/beheshti-sari/';
const TODAY = new Date().toISOString().slice(0, 10);
const DIR = new URL('.', import.meta.url).pathname;

const readJson = name => JSON.parse(readFileSync(`${DIR}data/${name}.json`, 'utf8'));
const news = readJson('news');
const honors = readJson('honors');
const events = readJson('events');
const downloads = readJson('downloads');
const gallery = readJson('gallery');
const channels = readJson('channels');

const NEWS_CATS = { announcement: 'اطلاعیه', educational: 'آموزشی', cultural: 'فرهنگی', sports: 'ورزشی', competition: 'مسابقات', other: 'سایر' };
const HONOR_CATS = { olympiad: 'المپیاد', konkoor: 'کنکور', kharazmi: 'جشنواره خوارزمی', other: 'سایر' };
const EVENT_TYPES = { event: 'رویداد', exam: 'امتحان', holiday: 'تعطیلی' };
const DOWNLOAD_CATS = { forms: 'فرم‌ها', schedules: 'برنامه‌ها', resources: 'منابع آموزشی', other: 'سایر' };
const PLATFORMS = { eitaa: ['ایتا', '📣'], bale: ['بله', '💬'], telegram: ['تلگرام', '✈️'], instagram: ['اینستاگرام', '📷'], rubika: ['روبیکا', '📲'], website: ['وب‌سایت', '🌐'] };

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const plain = s => String(s ?? '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const faDigits = v => String(v).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const sizeText = bytes => {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${faDigits(Math.max(1, Math.round(bytes / 1024)))} کیلوبایت`;
  return `${faDigits((bytes / 1048576).toFixed(1)).replace('.', '٫')} مگابایت`;
};
const isAbs = p => /^(https?:|data:|\/)/i.test(p || '');

// تاریخ شمسی «۱۴۰۵/۱۰/۰۱» ← تاریخ میلادی ISO
const fmt = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' });
function jalaliToIso(text) {
  const [jy, jm, jd] = String(text || '').replace(/\D/g, ' ').trim().split(/\s+/).slice(0, 3).map(Number).map((n, i) => {
    // ارقام فارسی را به لاتین برگردانده‌ایم (replace روی رشتهٔ اصلی انجام شده)
    return n;
  });
  if (!jy || !jm || !jd) return TODAY;
  let d = new Date(Date.UTC(jy + 621, jm - 1, jd));
  for (let i = 0; i < 20; i++) {
    const p = Object.fromEntries(fmt.formatToParts(d).map(x => [x.type, x.value]));
    const diff = (jy - Number(p.year)) * 365 + (jm - Number(p.month)) * 30 + (jd - Number(p.day));
    if (diff === 0) return d.toISOString().slice(0, 10);
    d = new Date(d.getTime() + diff * 86400000);
  }
  return d.toISOString().slice(0, 10);
}
const toLatin = s => String(s || '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const isoOf = text => jalaliToIso(toLatin(text));

// ---------- بخش‌هاى استاتيک صفحه‌ها ----------
const blocks = {};

// خانه: کارت‌هاى ۳ خبر اول
blocks['news-list'] = news.slice(0, 3).map(n => {
  const img = n.image ? `<img class="news-img" src="${esc(isAbs(n.image) ? n.image : '@@UP@@' + n.image)}" alt="${esc(plain(n.title))}" loading="lazy">` : '';
  const tag = NEWS_CATS[n.category] ? `<span class="tag">${NEWS_CATS[n.category]}</span>` : '';
  return `<a class="card news-card" href="news/${encodeURIComponent(n.id)}.html">${img}<time>${esc(n.date)}</time>${tag}<b>${rich(n.title)}</b><p>${rich(n.summary)}</p></a>`;
}).join('\n        ');

// خانه: آرشیو تصاویر
blocks['gallery-list'] = gallery.slice(0, 3).map(g => `<figure class="gallery-item"><img class="gallery-image" src="${esc(isAbs(g.image) ? g.image : '@@UP@@' + g.image)}" alt="${esc(g.title || 'تصویر مدرسه')}" loading="lazy"><figcaption>${esc(g.title || 'تصویر مدرسه')}</figcaption></figure>`).join('');

// خانه: کانال‌ها + شماره تماس
blocks['channels-list'] = [
  ...channels.filter(c => /^https?:\/\//i.test(c.url)).map(c => {
    const [label, icon] = PLATFORMS[c.platform] || ['لینک', '🔗'];
    return `<a class="card channel" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer"><span class="channel-icon">${icon}</span><div><b>${esc(c.title)}</b><small>${label}</small></div></a>`;
  }),
  `<a class="card channel phone-channel" href="tel:+981133289129" aria-label="تماس با دبیرستان شهید بهشتی ساری"><span class="channel-icon">☎</span><div><b>شماره تماس</b><small dir="ltr">+98 11 3328 9129</small></div></a>`
].join('');

// خانه: آمار محتوا
blocks['site-stats'] = [['خبر منتشرشده', news.length], ['فایل قابل دریافت', downloads.length], ['افتخار ثبت‌شده', honors.length], ['رویداد تقویم', events.length]]
  .map(([label, n]) => `<div class="card site-stat"><b class="site-stat-number">${faDigits(n)}</b><span class="site-stat-label">${label}</span></div>`).join('');

// صفحهٔ اخبار
blocks['news-view'] = `<h1 class="page-title">همه‌ی اخبار</h1>
        <p class="page-lead">تازه‌ترین خبرها، اطلاعیه‌ها و رویدادهای دبیرستان شهید بهشتی ساری (سمپاد ساری) را اینجا بخوانید.</p>
        <div class="news-grid">
        ${news.map(n => {
          const img = n.image ? `<img class="news-img" src="${esc(isAbs(n.image) ? n.image : '@@UP@@' + n.image)}" alt="${esc(plain(n.title))}" loading="lazy">` : '';
          const tag = NEWS_CATS[n.category] ? `<span class="tag">${NEWS_CATS[n.category]}</span>` : '';
          return `<a class="card news-card" href="../news/${encodeURIComponent(n.id)}.html">${img}<time>${esc(n.date)}</time>${tag}<b>${rich(n.title)}</b><p>${rich(n.summary)}</p></a>`;
        }).join('\n        ')}
        </div>`;

// صفحهٔ افتخارات
blocks['honors-view'] = `<div class="news-grid">
        ${[...honors].sort((a, b) => b.year - a.year).map(h => {
          const meta = [faDigits(h.year), h.student].filter(Boolean).join(' · ');
          return `<div class="card honor-card"><span class="tag">${esc(HONOR_CATS[h.category] || h.category)}</span><b>${esc(h.title)}</b><small class="muted">${esc(meta)}</small>${h.description ? `<p>${esc(h.description)}</p>` : ''}</div>`;
        }).join('\n        ')}
        </div>`;

// صفحهٔ تقویم آموزشی
blocks['calendar-view'] = `<div class="events">
        ${[...events].sort((a, b) => a.date.localeCompare(b.date)).map(e => {
          const meta = [EVENT_TYPES[e.type] || EVENT_TYPES.event, e.endDate ? `تا ${faDigits(e.endDate)}` : ''].filter(Boolean).join(' · ');
          return `<div class="event ${esc(e.type || 'event')}"><div class="event-day">${faDigits(Number(String(e.date).split('/')[2]))}</div><div><b>${esc(e.title)}</b><br><small>${esc(meta)}</small></div></div>`;
        }).join('\n        ')}
        </div>`;

// صفحهٔ دانلودها
blocks['downloads-view'] = `<div class="news-grid">
        ${[...downloads].sort((a, b) => b.id - a.id).map(f => {
          const meta = [DOWNLOAD_CATS[f.category] || 'سایر', sizeText(f.size)].filter(Boolean).join(' · ');
          return `<div class="card download-card"><span class="file-ext">${esc((f.ext || '').toUpperCase())}</span><b>${esc(f.title)}</b><small class="muted">${esc(meta)}</small>${f.description ? `<p>${esc(f.description)}</p>` : ''}<a class="btn small" href="${esc(isAbs(f.file) ? f.file : '@@UP@@' + f.file)}" download="${esc(f.title)}.${esc(f.ext)}">دانلود</a></div>`;
        }).join('\n        ')}
        </div>`;

// صفحهٔ آرشیو تصاویر
blocks['gallery-view'] = gallery.map(g => `<figure class="gallery-item"><img class="gallery-image" src="${esc(isAbs(g.image) ? g.image : '@@UP@@' + g.image)}" alt="${esc(g.title || 'تصویر آرشیو مدرسه')}" loading="lazy"><figcaption>${esc(g.title || 'تصویر مدرسه')}</figcaption>${g.date ? `<small class="gallery-date">${esc(g.date)}</small>` : ''}</figure>`).join('');

// ---------- جای‌گذاری محتوا بین نشانه‌ها ----------
const targets = ['index.html', 'pages/news.html', 'pages/honors.html', 'pages/calendar.html', 'pages/downloads.html', 'pages/gallery.html'];
for (const rel of targets) {
  let html = readFileSync(`${DIR}${rel}`, 'utf8');
  html = html.replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/g, () => '<!--seo:start-->__SEO_BLOCK__<!--seo:end-->');
  let n = 0;
  html = html.replace(/(<[^>]*\bid="([a-z-]+)"[^>]*>\s*<!--seo:start-->__SEO_BLOCK__)/g, (m, head, id) => {
    if (!(id in blocks)) return m;
    n++;
    return head.replace('__SEO_BLOCK__', '\n' + blocks[id].replaceAll('@@UP@@', rel.startsWith('pages/') ? '../' : '') + '\n');
  });
  html = html.replace(/<!--seo:start-->__SEO_BLOCK__<!--seo:end-->/g, '');
  writeFileSync(`${DIR}${rel}`, html);
  console.log(`${rel}: ${n} static block(s)`);
}

// ---------- صفحهٔ استاتيک براى هر خبر ----------
mkdirSync(`${DIR}news`, { recursive: true });
const articleUrls = [];
for (const n of news) {
  const url = `${SITE}news/${n.id}.html`;
  articleUrls.push({ loc: url, lastmod: TODAY, freq: 'monthly', prio: '0.7' });
  const title = plain(n.title);
  const desc = plain(n.summary || n.body || title).slice(0, 155);
  const iso = isoOf(n.date);
  const imgAbs = n.image ? (isAbs(n.image) ? n.image : SITE + n.image) : SITE + 'images/hero-aerial.png';
  const paragraphs = plain(n.body || n.summary || title) !== '' ?
    String(n.body || n.summary || title).split(/\n{2,}/).map(p => `<p>${rich(p.trim()).replace(/\n/g, '<br>')}</p>`).join('\n        ') : '';
  const image = n.image ? `<img class="article-img" src="${esc('../' + n.image)}" alt="${esc(title)}" loading="lazy">` : '';
  const video = n.video ? `<video class="article-video" controls playsinline preload="metadata" aria-label="ویدیوی خبر: ${esc(title)}"><source src="${esc('../' + n.video)}" type="${/\.webm$/i.test(n.video) ? 'video/webm' : 'video/mp4'}"></video>` : '';
  const ld = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'NewsArticle',
        headline: title,
        description: desc,
        datePublished: iso,
        dateModified: iso,
        inLanguage: 'fa-IR',
        image: [imgAbs],
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        author: { '@type': 'Organization', name: 'دبیرستان شهید بهشتی ساری' },
        publisher: { '@type': 'EducationalOrganization', name: 'دبیرستان شهید بهشتی ساری', url: SITE }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'خانه', item: SITE },
          { '@type': 'ListItem', position: 2, name: 'اخبار و اطلاعیه‌ها', item: SITE + 'pages/news.html' },
          { '@type': 'ListItem', position: 3, name: title, item: url }
        ]
      }
    ]
  });
  const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#050d19">
  <title>${esc(title)} | دبیرستان شهید بهشتی ساری (سمپاد ساری)</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="دبیرستان شهید بهشتی ساری">
  <meta property="og:locale" content="fa_IR">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${esc(imgAbs)}">
  <meta property="article:published_time" content="${iso}">
  <script type="application/ld+json">${ld}</script>
  <script>
    (() => {
      try {
        const saved = localStorage.getItem('beheshti-theme');
        document.documentElement.dataset.theme = saved === 'light' ? 'light' : 'dark';
      } catch (_) {
        document.documentElement.dataset.theme = 'dark';
      }
    })();
  </script>
  <link rel="stylesheet" href="../css/style.css?v=26">
  <link rel="stylesheet" href="../css/glass.css?v=1">
  <link rel="stylesheet" href="../css/news.css?v=1">
  <link rel="stylesheet" href="../css/experience.css?v=1">
</head>
<body>

  <header class="navbar">
    <a href="../index.html" class="brand">دبیرستان شهید بهشتی <small>ساری</small></a>
    <button class="menu-toggle" aria-label="باز کردن منو" aria-expanded="false" aria-controls="nav">☰</button>
    <nav class="nav-links" id="nav" aria-label="منوی اصلی">
      <a href="../index.html">خانه</a>
      <a href="news.html" class="active">اخبار</a>
      <a href="honors.html">افتخارات</a>
      <a href="calendar.html">تقویم</a>
      <a href="downloads.html">مرکز دانلود</a>
      <a href="gallery.html">آرشیو عکس</a>
    </nav>
  </header>

  <main class="page">
    <section class="section">
      <a class="back" href="news.html">→ همه‌ی اخبار</a>
      <article class="article">
        <time>${esc(n.date)}</time>
        <h1>${rich(n.title)}</h1>
        ${image}
        ${video}
        ${paragraphs}
      </article>
    </section>
  </main>

  <footer class="footer">
    <p class="footer-brand">دبیرستان شهید بهشتی ساری</p>
    <nav class="footer-links" aria-label="پیوندهای پایین صفحه">
      <a href="../index.html">خانه</a>
      <a href="news.html">اخبار</a>
      <a href="honors.html">افتخارات</a>
      <a href="calendar.html">تقویم آموزشی</a>
      <a href="downloads.html">مرکز دانلود</a>
      <a href="gallery.html">آرشیو تصاویر</a>
    </nav>
    <p class="footer-hours">🕗 ساعات کاری: شنبه تا چهارشنبه، ۸ صبح تا ۲ بعدازظهر</p>
    <p class="footer-note">وب‌سایت رسمی دبیرستان شهید بهشتی ساری (سمپاد ساری)</p>
    <p class="footer-note">© دبیرستان شهید بهشتی ساری</p>
  </footer>

  <script src="../js/common.js?v=16"></script>
  <script src="../js/reveal.js?v=4"></script>
  <script src="../js/glass.js" defer></script>
</body>
</html>
`;
  writeFileSync(`${DIR}news/${n.id}.html`, html);
}
console.log(`news/: ${news.length} article page(s)`);

// ---------- نقشهٔ سایت ----------
const urls = [
  { loc: SITE, lastmod: TODAY, freq: 'weekly', prio: '1.0' },
  { loc: `${SITE}pages/news.html`, lastmod: TODAY, freq: 'daily', prio: '0.9' },
  { loc: `${SITE}pages/honors.html`, lastmod: TODAY, freq: 'weekly', prio: '0.8' },
  { loc: `${SITE}pages/calendar.html`, lastmod: TODAY, freq: 'weekly', prio: '0.8' },
  { loc: `${SITE}pages/downloads.html`, lastmod: TODAY, freq: 'weekly', prio: '0.7' },
  { loc: `${SITE}pages/gallery.html`, lastmod: TODAY, freq: 'monthly', prio: '0.6' },
  ...articleUrls
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.freq}</changefreq>
    <priority>${u.prio}</priority>
  </url>`).join('\n')}
</urlset>
`;
writeFileSync(`${DIR}sitemap.xml`, sitemap);
console.log(`sitemap.xml: ${urls.length} url(s)`);
