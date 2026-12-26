// فقط کار مخصوص صفحه‌ی خانه؛ کارهای مشترک توی common.js هستند

async function renderNews() {
  const list = document.getElementById('news-list');
  try {
    const news = await getData('news');
    list.replaceChildren();
    if (news.length === 0) {
      list.append(el('p', 'muted', 'هنوز خبری ثبت نشده است.'));
      return;
    }
    // فقط ۳ خبر اول (جدیدترین‌ها باید بالای news.json باشند)
    news.slice(0, 3).forEach(item => list.append(newsCard(item)));
  } catch (error) {
    console.error(error);
    list.replaceChildren(el('p', 'muted', 'بارگذاری اخبار ممکن نشد.'));
  }
}

renderNews();


// ---------- سال‌های گذشته از تأسیس (بر اساس سال شمسیِ امروز) ----------
const FOUNDED_YEAR = 1369;
const sinceYears = document.getElementById('since-years');

if (sinceYears) {
  const parts = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', { year: 'numeric' }).formatToParts(new Date());
  const years = Number(parts.find(part => part.type === 'year')?.value) - FOUNDED_YEAR;
  if (years > 0) sinceYears.textContent = faDigits(years);   // اگر محاسبه نشد، همان ۳۶ ثابت می‌ماند
}


// ---------- کانال‌های اطلاع‌رسانی ----------
async function renderChannels() {
  const box = document.getElementById('channels-list');
  if (!box) return;
  const section = box.closest('section');
  try {
    // فقط آدرس‌های http/https پذیرفته می‌شوند
    const channels = (await getData('channels')).filter(item => /^https?:\/\//i.test(item.url));
    // پاک‌کردن کارت‌های ثابت SEO تا هر کانال و شماره تماس فقط یک بار نمایش داده شود
    box.replaceChildren();
    // کارت‌های کانال و راه ارتباط تلفنی در یک ردیف/شبکه نمایش داده می‌شوند
    section.hidden = false;
    for (const item of channels) {
      const platform = CHANNEL_PLATFORMS[item.platform] ?? { label: 'لینک', icon: '🔗' };
      const card = el('a', 'card channel');
      card.href = item.url;
      card.target = '_blank';
      card.rel = 'noopener noreferrer';
      const text = el('div');
      text.append(el('b', '', item.title), el('small', '', platform.label));
      card.append(el('span', 'channel-icon', platform.icon), text);
      box.append(card);
    }

    // شماره تماس مدرسه؛ با لمس کارت، شماره‌گیر دستگاه باز می‌شود
    const phoneCard = el('a', 'card channel phone-channel');
    phoneCard.href = 'tel:+981133289129';
    phoneCard.setAttribute('aria-label', 'تماس با دبیرستان شهید بهشتی ساری');
    const phoneText = el('div');
    const phoneNumber = el('small', '', '\u200E+98 11 3328 9129\u200E');
    // جداسازی دوجهته + علامت‌های LRM برای نمایش قطعی شماره از چپ به راست
    phoneNumber.setAttribute('dir', 'ltr');
    phoneNumber.style.direction = 'ltr';
    phoneNumber.style.unicodeBidi = 'isolate';
    phoneNumber.style.display = 'inline-block';
    phoneNumber.style.textAlign = 'left';
    phoneText.append(el('b', '', 'شماره تماس'), phoneNumber);
    phoneCard.append(el('span', 'channel-icon', '☎'), phoneText);
    box.append(phoneCard);
  } catch (error) {
    console.error(error);
    section.hidden = true;
  }
}

renderChannels();



async function renderGalleryHome() {
  const box = document.getElementById('gallery-list');
  if (!box) return;
  try {
    const images = await getData('gallery');
    box.replaceChildren();
    if (!images.length) {
      box.append(el('p', 'muted', 'هنوز تصویری در آرشیو ثبت نشده است.'));
      return;
    }
    images.slice(0, 3).forEach(item => {
      const figure = el('figure', 'gallery-item');
      const image = cardImage(item.image, item.title || 'تصویر مدرسه');
      image.className = 'gallery-image';
      figure.append(image, el('figcaption', '', item.title || 'تصویر مدرسه'));
      box.append(figure);
    });
  } catch (error) {
    console.error(error);
    box.replaceChildren(el('p', 'muted', 'بارگذاری تصاویر ممکن نشد.'));
  }
}
renderGalleryHome();


// ---------- آمار واقعی و خودکار محتوای سایت ----------
async function renderSiteStats() {
  const root = document.getElementById('site-stats');
  if (!root) return;
  const sources = await Promise.allSettled([
    getData('news'), getData('downloads'), getData('honors'), getData('events')
  ]);
  const labels = ['خبر منتشرشده', 'فایل قابل دریافت', 'افتخار ثبت‌شده', 'رویداد تقویم'];
  const values = sources.map(result => result.status === 'fulfilled' && Array.isArray(result.value) ? result.value.length : null);
  root.replaceChildren();
  values.forEach((value, index) => {
    if (value === null) return;
    const card = el('div', 'card site-stat');
    const number = el('b', 'site-stat-number', faDigits(value));
    card.append(number, el('span', 'site-stat-label', labels[index]));
    root.append(card);
    animateStatNumber(number, value);
  });
  if (!root.children.length) root.hidden = true;
}

// شمارش صعودی اعداد آمار، وقتی کارت‌ها در صفحه دیده شوند
function animateStatNumber(node, value) {
  if (value < 2 || !('IntersectionObserver' in window)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  node.textContent = faDigits(0);
  const seen = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    seen.disconnect();
    const started = performance.now();
    const duration = 900;
    const step = now => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      node.textContent = faDigits(Math.round(value * eased));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: 0.4 });
  seen.observe(node);
}
renderSiteStats();
