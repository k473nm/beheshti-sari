const view = document.getElementById('calendar-view');
const MONTHS = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const WEEKDAYS = ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
const TYPES = { exam: 'امتحان', holiday: 'تعطیلی', event: 'رویداد' };
let allEvents = [];
let activeType = 'all';
let selectedYear = 1405;
let selectedMonth = 1;
let selectedDate = '';

function jalaliParts(date) {
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC'
  }).formatToParts(date);
  const value = type => Number(parts.find(part => part.type === type)?.value);
  return { year: value('year'), month: value('month'), day: value('day') };
}

function dateKey(year, month, day) {
  return `${year}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
}

function getJalaliMonthDays(year, month) {
  const start = new Date(Date.UTC(year + 621, 0, 1));
  const end = new Date(Date.UTC(year + 623, 0, 1));
  const days = [];
  for (let time = start.getTime(); time < end.getTime(); time += 86400000) {
    const date = new Date(time);
    const parts = jalaliParts(date);
    if (parts.year === year && parts.month === month) {
      days.push({ ...parts, date, weekday: (date.getUTCDay() + 1) % 7 });
    }
  }
  return days;
}

async function init() {
  try {
    allEvents = await getData('events');
    const today = jalaliParts(new Date());
    selectedYear = today.year;
    selectedMonth = today.month;
    selectedDate = dateKey(today.year, today.month, today.day);
    renderCalendar();
  } catch (error) {
    console.error(error);
    view.replaceChildren(el('p', 'muted', 'بارگذاری تقویم ممکن نشد.'));
  }
}

function changeMonth(delta) {
  selectedMonth += delta;
  if (selectedMonth < 1) { selectedMonth = 12; selectedYear--; }
  if (selectedMonth > 12) { selectedMonth = 1; selectedYear++; }
  selectedDate = '';
  renderCalendar();
}

function renderCalendar() {
  view.replaceChildren();
  const toolbar = el('div', 'calendar-toolbar');
  const previous = el('button', 'secondary', 'ماه قبل');
  const next = el('button', 'secondary', 'ماه بعد');
  const todayButton = el('button', 'calendar-today', 'امروز');
  previous.type = next.type = todayButton.type = 'button';
  previous.addEventListener('click', () => changeMonth(-1));
  next.addEventListener('click', () => changeMonth(1));
  todayButton.addEventListener('click', () => {
    const today = jalaliParts(new Date());
    selectedYear = today.year; selectedMonth = today.month;
    selectedDate = dateKey(today.year, today.month, today.day);
    renderCalendar();
  });
  const title = el('strong', 'calendar-month-label', `${MONTHS[selectedMonth - 1]} ${faDigits(selectedYear)}`);
  toolbar.append(previous, title, next, todayButton);

  const filters = el('div', 'filters calendar-filters');
  for (const [key, label] of [['all', 'همه'], ...Object.entries(TYPES)]) {
    const button = el('button', activeType === key ? 'active' : '', label);
    button.type = 'button';
    button.addEventListener('click', () => { activeType = key; renderCalendar(); });
    filters.append(button);
  }

  const days = getJalaliMonthDays(selectedYear, selectedMonth);
  const monthStart = dateKey(selectedYear, selectedMonth, 1);
  const monthEnd = dateKey(selectedYear, selectedMonth, days.length);
  const monthEvents = allEvents.filter(event => {
    const start = event.date.replace(/-/g, '/');
    const end = (event.endDate || event.date).replace(/-/g, '/');
    return start <= monthEnd && end >= monthStart && (activeType === 'all' || event.type === activeType);
  });
  const byDate = new Map();
  for (const day of days) {
    const key = dateKey(day.year, day.month, day.day);
    const matches = monthEvents.filter(event => {
      const start = event.date.replace(/-/g, '/');
      const end = (event.endDate || event.date).replace(/-/g, '/');
      return start <= key && end >= key;
    });
    if (matches.length) byDate.set(key, matches);
  }
  const today = jalaliParts(new Date());
  const todayKey = dateKey(today.year, today.month, today.day);
  const grid = el('div', 'calendar-grid');
  WEEKDAYS.forEach(day => grid.append(el('div', 'calendar-weekday', day)));
  const offset = days[0]?.weekday || 0;
  for (let i = 0; i < offset; i++) grid.append(el('div', 'calendar-empty'));
  for (const day of days) {
    const key = dateKey(day.year, day.month, day.day);
    const cell = el('button', 'calendar-day');
    cell.type = 'button';
    if (key === selectedDate) cell.classList.add('selected');
    if (key === todayKey) cell.classList.add('today');
    const events = byDate.get(key) || [];
    if (events.length) cell.classList.add('has-events');
    cell.append(el('span', 'calendar-day-number', faDigits(day.day)));
    if (events.length) {
      const markers = el('span', 'calendar-event-markers');
      const types = [...new Set(events.map(event => event.type || 'event'))];
      types.forEach(type => {
        const dot = el('span', `calendar-event-dot ${['exam','holiday','event'].includes(type) ? type : 'event'}`);
        dot.setAttribute('aria-hidden', 'true');
        markers.append(dot);
      });
      cell.append(markers);
      cell.append(el('span', 'calendar-day-count', faDigits(events.length) + ' مناسبت'));
      cell.title = events.map(event => event.title).join('، ');
    }
    cell.setAttribute('aria-label', `${faDigits(key)}، ${events.length} مناسبت`);
    cell.addEventListener('click', () => { selectedDate = key; renderCalendar(); });
    grid.append(cell);
  }

  const details = el('section', 'calendar-details');
  const chosenEvents = selectedDate ? (byDate.get(selectedDate) || []) : monthEvents;
  details.append(el('h2', '', selectedDate ? `رویدادهای ${faDigits(selectedDate)}` : 'رویدادهای این ماه'));
  if (!chosenEvents.length) {
    details.append(el('p', 'muted', 'برای این تاریخ رویدادی ثبت نشده است.'));
  } else {
    const list = el('div', 'events');
    chosenEvents.forEach(event => list.append(eventRow(event)));
    details.append(list);
  }
  const count = el('small', 'muted calendar-count', `${faDigits(monthEvents.length)} رویداد در این ماه`);
  view.append(toolbar, filters, grid, count, details);
}

function eventRow(event) {
  const row = el('div', `event ${event.type || 'event'}`);
  const day = el('div', 'event-day', faDigits(Number(event.date.split('/')[2])));
  const body = el('div');
  const meta = [TYPES[event.type] || TYPES.event];
  if (event.endDate) meta.push(`تا ${faDigits(event.endDate)}`);
  body.append(el('b', '', event.title), el('br'), el('small', '', meta.join(' · ')));
  row.append(day, body);
  return row;
}

init();
