const CATEGORIES = { olympiad: 'المپیاد', konkoor: 'کنکور', kharazmi: 'جشنواره خوارزمی', other: 'سایر' };
const view = document.getElementById('honors-view');
let honors = [];
let current = 'all';
let query = '';
const statsBox = el('div', 'stats');
const toolbar = el('div','content-toolbar');
const search = el('input','content-search');
search.type = 'search'; search.placeholder = 'جست‌وجو در افتخارات…';
search.setAttribute('aria-label','جست‌وجو در افتخارات');
const filtersBox = el('div', 'filters');
const listBox = el('div', 'news-grid');
const empty = el('p','muted empty-results','افتخاری با این عبارت پیدا نشد.');

async function init() {
  try {
    honors = await getData('honors');
    if (!honors.length) { view.replaceChildren(el('p','muted','هنوز افتخاری ثبت نشده است.')); return; }
    view.replaceChildren(statsBox, toolbar, listBox, empty);
    toolbar.append(search, filtersBox);
    renderStats(); renderFilters(); renderList();
    search.addEventListener('input', () => { query = normalize(search.value); renderList(); });
  } catch (error) {
    console.error(error); view.replaceChildren(el('p','muted','بارگذاری افتخارات ممکن نشد.'));
  }
}
function normalize(value) {
  return String(value || '').toLocaleLowerCase('fa').replace(/[\u064A]/g,'ی').replace(/[\u0643]/g,'ک').replace(/[\u200c\s]+/g,' ').trim();
}
function categoryCounts() {
  return Object.entries(CATEGORIES).map(([key,label]) => [key,label,honors.filter(h=>h.category===key).length]).filter(([, ,n])=>n>0);
}
function renderStats() {
  const items = [['همه‌ی افتخارات',honors.length],...categoryCounts().map(([,label,n])=>[label,n])];
  for (const [label,count] of items) {
    const card=el('div','card stat'); const number=el('b','stat-num',faDigits(0));
    card.append(number,el('small','',label)); statsBox.append(card); countUp(number,count);
  }
}
function countUp(node,target) {
  const start=performance.now(),duration=900;
  function step(now){const t=Math.min((now-start)/duration,1);node.textContent=faDigits(Math.round(target*t));if(t<1)requestAnimationFrame(step);}
  requestAnimationFrame(step);
}
function renderFilters() {
  filtersBox.replaceChildren();
  for (const [key,label] of [['all','همه'],...categoryCounts().map(([k,l])=>[k,l])]) {
    const button=el('button',key===current?'active':'',label);button.type='button';button.dataset.key=key;
    button.addEventListener('click',()=>{current=key;[...filtersBox.children].forEach(b=>b.classList.toggle('active',b.dataset.key===key));renderList();});
    filtersBox.append(button);
  }
}
function renderList() {
  listBox.replaceChildren();
  const shown=honors.filter(h=>(current==='all'||h.category===current)&&normalize([h.title,h.student,h.description,h.year].join(' ')).includes(query)).sort((a,b)=>b.year-a.year);
  for(const h of shown){
    const card=el('div','card honor-card');
    const meta=[faDigits(h.year),h.student].filter(Boolean).join(' · ');
    card.append(el('span','tag',CATEGORIES[h.category]||h.category),el('b','',h.title),el('small','muted',meta));
    if(h.description)card.append(el('p','',h.description));
    listBox.append(card);
  }
  empty.hidden=shown.length>0;
}
init();
