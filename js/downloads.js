const view=document.getElementById('downloads-view');
let files=[];
let current='all';
let query='';
const toolbar=el('div','content-toolbar');
const search=el('input','content-search');
search.type='search';search.placeholder='جست‌وجو در فایل‌ها…';search.setAttribute('aria-label','جست‌وجو در فایل‌ها');
const filtersBox=el('div','filters');
const listBox=el('div','news-grid');
const empty=el('p','muted empty-results','فایلی با این عبارت پیدا نشد.');
const count=el('small','muted calendar-count');
const count=el('small','muted calendar-count');
async function init(){
 try{
  files=await getData('downloads');
  if(!files.length){view.replaceChildren(el('p','muted','هنوز فایلی قرار داده نشده است.'));return;}
  view.replaceChildren(toolbar,count,listBox,empty);toolbar.append(search,filtersBox);
  renderFilters();renderList();search.addEventListener('input',()=>{query=normalize(search.value);renderList();});
 }catch(error){console.error(error);view.replaceChildren(el('p','muted','بارگذاری فایل‌ها ممکن نشد.'));}
}
function normalize(value){return String(value||'').toLocaleLowerCase('fa').replace(/[\u064A]/g,'ی').replace(/[\u0643]/g,'ک').replace(/[\u200c\s]+/g,' ').trim();}
function renderFilters(){
 filtersBox.replaceChildren();
 const used=Object.entries(DOWNLOAD_CATEGORIES).filter(([key])=>files.some(file=>file.category===key));
 for(const [key,label] of [['all','همه'],...used]){
  const button=el('button',key===current?'active':'',label);button.type='button';button.dataset.key=key;
  button.addEventListener('click',()=>{current=key;[...filtersBox.children].forEach(b=>b.classList.toggle('active',b.dataset.key===key));renderList();});
  filtersBox.append(button);
 }
}
function downloadCard(item){
 const card=el('div','card download-card');
 const meta=[DOWNLOAD_CATEGORIES[item.category]||'سایر',formatSize(item.size)].filter(Boolean).join(' · ');
 card.append(el('span','file-ext',(item.ext||'').toUpperCase()),el('b','',item.title),el('small','muted',meta));
 if(item.description)card.append(el('p','',item.description));
 const link=el('a','btn small','دانلود');
 link.href=/^(https?:|data:|\/)/i.test(item.file)?item.file:`${SITE_ROOT}${item.file}`;
 link.download=`${item.title}.${item.ext}`;card.append(link);return card;
}
function renderList(){
 listBox.replaceChildren();
 const shown=[...files].filter(file=>(current==='all'||file.category===current)&&normalize([file.title,file.description,file.ext,file.category].join(' ')).includes(query)).sort((a,b)=>b.id-a.id);
 shown.forEach(file=>listBox.append(downloadCard(file)));count.textContent=`${faDigits(shown.length)} فایل پیدا شد`;empty.hidden=shown.length>0;
}
init();
