const galleryRoot = document.getElementById('gallery-view') || document.getElementById('gallery-list');

function galleryImage(item) {
  const figure = el('figure', 'gallery-item');
  const image = cardImage(item.image, item.title || 'تصویر آرشیو مدرسه');
  image.className = 'gallery-image';
  const caption = el('figcaption', '', item.title || 'تصویر مدرسه');
  figure.append(image, caption);
  if (item.date) figure.append(el('small', 'gallery-date', item.date));
  return figure;
}

async function renderGallery(target = galleryRoot, limit = Infinity) {
  if (!target) return;
  try {
    const images = await getData('gallery');
    target.replaceChildren();
    if (!images.length) {
      target.append(el('p', 'muted', 'هنوز تصویری در آرشیو ثبت نشده است.'));
      return;
    }
    images.slice(0, limit).forEach(item => target.append(galleryImage(item)));
  } catch (error) {
    console.error(error);
    target.replaceChildren(el('p', 'muted', 'بارگذاری آرشیو تصاویر ممکن نشد.'));
  }
}

if (galleryRoot) renderGallery(galleryRoot);
