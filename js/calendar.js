const view=document.getElementById('calendar-view');
const MONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const TYPES={exam:'امتحان',holiday:'تعطیلی',event:'رویداد'};
let activeType='all';
let allEvents=[];
async function init(){
 try{
  allEvents=await getData('events');view.replaceChildren();
  if(!allEvents.length){view.append(el('p','muted','هنوز رویدادی ثبت نشده است.'));return;}
  const filters=el('div','filters calendar-filters');
  const list=el('div','calendar-list');
  const count=el('small','muted calendar-count');
  for(const [key,label] of [['all','همه'],...Object.entries(TYPES)]){
   const b=el('button',key===activeType?'active':'',label);b.type='button';b.dataset.key=key;
   b.addEventListener('click',()=>{activeType=key;[...filters.children].forEach(x=>x.classList.toggle('active',x.dataset.key===key));render(list,count);});
   filters.append(b);
  }
  view.append(filters,count,list);render(list,count);
 }catch(error){console.error(error);view.replaceChildren(el('p','muted','بارگذاری تقویم ممکن نشد.'));}
}
function render(list,count){
 list.replaceChildren();
 const sorted=[...allEvents].filter(e=>activeType==='all'||e.type===activeType).sort((a,b)=>a.date.localeCompare(b.date));
 count.textContent=`${faDigits(sorted.length)} رویداد`;
 let lastMonth='';
 for(const ev of sorted){
  const [year,month]=ev.date.split('/');const key=`${year}/${month}`;
  if(key!==lastMonth){list.append(el('h2','month-title',`${MONTHS[Number(month)-1]} ${faDigits(year)}`));const group=el('div','events');list.append(group);lastMonth=key;}
  list.lastElementChild.append(eventRow(ev));
 }
 if(!sorted.length)list.append(el('p','muted','رویدادی در این دسته وجود ندارد.'));
}
function eventRow(ev){
 const row=el('div',`event ${ev.type||'event'}`);
 const day=el('div','event-day',faDigits(Number(ev.date.split('/')[2])));
 const body=el('div');const meta=[TYPES[ev.type]||TYPES.event];
 if(ev.endDate)meta.push(`تا ${faDigits(ev.endDate)}`);
 body.append(el('b','',ev.title),el('br'),el('small','',meta.join(' · ')));
 row.append(day,body);return row;
}
init();
