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


// ---------- گالری تصاویر: نمایش بزرگ‌نمایی‌شده ----------
(function initGalleryLightbox(){
  const gallery=document.querySelector('.gallery');
  if(!gallery)return;
  const figures=[...gallery.querySelectorAll('figure')];
  if(!figures.length)return;
  const overlay=el('div','gallery-lightbox');
  overlay.hidden=true;
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-label','نمایش تصویر گالری');
  const close=el('button','lightbox-close','×');
  close.type='button';close.setAttribute('aria-label','بستن تصویر');
  const image=el('img','lightbox-image');
  const caption=el('p','lightbox-caption');
  overlay.append(close,image,caption);
  document.body.append(overlay);
  let previousFocus=null;
  function hide(){
    overlay.hidden=true;image.removeAttribute('src');
    document.body.classList.remove('lightbox-open');
    previousFocus?.focus();
  }
  function show(figure){
    const source=figure.querySelector('img');
    if(!source)return;
    previousFocus=document.activeElement;
    image.src=source.currentSrc||source.src;
    image.alt=source.alt||'تصویر گالری مدرسه';
    caption.textContent=figure.querySelector('figcaption')?.textContent||source.alt||'';
    overlay.hidden=false;document.body.classList.add('lightbox-open');close.focus();
  }
  figures.forEach(figure=>{
    const source=figure.querySelector('img');
    if(!source)return;
    figure.tabIndex=0;figure.setAttribute('role','button');
    figure.setAttribute('aria-label',`نمایش بزرگ تصویر: ${figure.querySelector('figcaption')?.textContent||source.alt}`);
    figure.addEventListener('click',()=>show(figure));
    figure.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();show(figure);}
    });
  });
  close.addEventListener('click',hide);
  overlay.addEventListener('click',event=>{if(event.target===overlay)hide();});
  document.addEventListener('keydown',event=>{
    if(!overlay.hidden&&event.key==='Escape')hide();
  });
})();
