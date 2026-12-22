const view = document.getElementById('honors-view');
const { toolbar, search, filtersBox } = contentToolbar('جست‌وجو در افتخارات');
const statsBox = el('div', 'stats');
const listBox = el('div', 'news-grid');
const empty = el('p', 'muted empty-results', 'افتخاری با این عبارت پیدا نشد.');
let honors = [];
let current = 'all';
let query = '';

async function init() {
  try {
    honors = await getData('honors');
    if (!honors.length) { view.replaceChildren(el('p', 'muted', 'هنوز افتخاری ثبت نشده است.')); return; }
    view.replaceChildren(statsBox, toolbar, listBox, empty);
    renderStats(); renderFilters(); renderList();
    search.addEventListener('input', () => { query = normalizeText(search.value); renderList(); });
  } catch (error) {
    console.error(error);
    view.replaceChildren(el('p', 'muted', 'بارگذاری افتخارات ممکن نشد.'));
  }
}

function categoryCounts() {
  return Object.entries(HONOR_CATEGORIES)
    .map(([key, label]) => [key, label, honors.filter(h => h.category === key).length])
    .filter(([, , n]) => n > 0);
}

function renderStats() {
  const items = [['همه‌ی افتخارات', honors.length], ...categoryCounts().map(([, label, n]) => [label, n])];
  for (const [label, count] of items) {
    const card = el('div', 'card stat');
    const number = el('b', 'stat-num', faDigits(0));
    card.append(number, el('small', '', label));
    statsBox.append(card);
    countUp(number, count);
  }
}

function countUp(node, target) {
  const start = performance.now(), duration = 900;
  function step(now) {
    const t = Math.min((now - start) / duration, 1);
    node.textContent = faDigits(Math.round(target * t));
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function renderFilters() {
  const entries = [['all', 'همه'], ...categoryCounts().map(([k, l]) => [k, l])];
  renderFilterButtons(filtersBox, entries, current, key => { current = key; renderList(); });
}

function renderList() {
  listBox.replaceChildren();
  const shown = honors
    .filter(h => (current === 'all' || h.category === current) && normalizeText([h.title, h.student, h.description, h.year].join(' ')).includes(query))
    .sort((a, b) => b.year - a.year);
  for (const h of shown) {
    const card = el('div', 'card honor-card');
    const meta = [faDigits(h.year), h.student].filter(Boolean).join(' · ');
    card.append(el('span', 'tag', HONOR_CATEGORIES[h.category] || h.category), el('b', '', h.title), el('small', 'muted', meta));
    if (h.description) card.append(el('p', '', h.description));
    listBox.append(card);
  }
  empty.hidden = shown.length > 0;
}

init();
