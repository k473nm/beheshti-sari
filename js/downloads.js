const view = document.getElementById('downloads-view');
const { toolbar, search, filtersBox } = contentToolbar('جست‌وجو در فایل‌ها');
const listBox = el('div', 'news-grid');
const empty = el('p', 'muted empty-results', 'فایلی با این عبارت پیدا نشد.');
const count = el('small', 'muted calendar-count');
let files = [];
let current = 'all';
let query = '';

async function init() {
  try {
    files = await getData('downloads');
    if (!files.length) { view.replaceChildren(el('p', 'muted', 'هنوز فایلی قرار داده نشده است.')); return; }
    view.replaceChildren(toolbar, count, listBox, empty);
    renderFilters(); renderList();
    search.addEventListener('input', () => { query = normalizeText(search.value); renderList(); });
  } catch (error) {
    console.error(error);
    view.replaceChildren(el('p', 'muted', 'بارگذاری فایل‌ها ممکن نشد.'));
  }
}

function renderFilters() {
  const used = Object.entries(DOWNLOAD_CATEGORIES).filter(([key]) => files.some(file => file.category === key));
  renderFilterButtons(filtersBox, [['all', 'همه'], ...used], current, key => { current = key; renderList(); });
}

function downloadCard(item) {
  const card = el('div', 'card download-card');
  const meta = [DOWNLOAD_CATEGORIES[item.category] || 'سایر', formatSize(item.size)].filter(Boolean).join(' · ');
  card.append(el('span', 'file-ext', (item.ext || '').toUpperCase()), el('b', '', item.title), el('small', 'muted', meta));
  if (item.description) card.append(el('p', '', item.description));
  const link = el('a', 'btn small', 'دانلود');
  link.href = assetUrl(item.file);
  link.download = `${item.title}.${item.ext}`;
  card.append(link);
  return card;
}

function renderList() {
  listBox.replaceChildren();
  const shown = files
    .filter(file => (current === 'all' || file.category === current) && normalizeText([file.title, file.description, file.ext, file.category].join(' ')).includes(query))
    .sort((a, b) => b.id - a.id);
  shown.forEach(file => listBox.append(downloadCard(file)));
  count.textContent = `${faDigits(shown.length)} فایل پیدا شد`;
  empty.hidden = shown.length > 0;
}

init();
