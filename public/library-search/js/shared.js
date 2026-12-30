// Small tools that every part of the demonstration uses.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// Makes an element. Text always goes in as text, never as HTML.
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;                 // only for our own drawings
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(2).filter(k => k != null && k !== false && k !== ''));
  return el;
}

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;

export function goTo(el, block = 'start') {
  el.scrollIntoView({ block, behavior: calm() ? 'auto' : 'smooth' });
}

// ---- Data. Every file is asked for once.
const files = {};
export function load(name) {
  return files[name] ||= fetch(`data/${name}.json`).then(r => {
    if (!r.ok) throw new Error(name);
    return r.json();
  });
}

// ---- Dates and times, in the clock of the visitor.
const DAYS = 'Sunday,Monday,Tuesday,Wednesday,Thursday,Friday,Saturday'.split(',');
const MONTHS = 'January,February,March,April,May,June,July,August,September,October,November,December'.split(',');
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const today = () => addDays(new Date(), 0);
export const monday = d => addDays(d, -((d.getDay() + 6) % 7));
export const readDate = s => { const [y, m, d, hh = 0, mm = 0] = s.match(/\d+/g).map(Number); return new Date(y, m - 1, d, hh, mm); };
export const clock = d => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}\u00a0${d.getHours() < 12 ? 'AM' : 'PM'}`;   // the time stays on one line
export const longDate = d => `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
export const month = d => MONTHS[d.getMonth()].slice(0, 3);
export const weekday = i => DAYS[(i + 1) % 7];                 // 0 is Monday
export function times(a, b) {
  const [x, y] = [clock(a), clock(b)];
  return x.slice(-2) === y.slice(-2) ? `${x.slice(0, -3)} to ${y}` : `${x} to ${y}`;
}
// The last full quarter of an hour: the calendar is copied every 15 minutes.
export function lastCopy() {
  const d = new Date();
  d.setMinutes(Math.floor(d.getMinutes() / 15) * 15, 0, 0);
  return d;
}

// ---- Opening hours: "10:00-18:00" or "" for closed.
const at = s => { const [x, y] = s.split(':').map(Number); return x * 60 + y; };
const spoken = s => { const [x, y] = s.split(':').map(Number); return clock(new Date(2027, 0, 1, x, y)).replace(':00', ''); };
export const hoursText = s => s ? s.split('-').map(spoken).join(' to ') : 'Closed';
export function openNow(branch, now = new Date()) {
  const s = branch.hours[(now.getDay() + 6) % 7], m = now.getHours() * 60 + now.getMinutes();
  if (!s) return 'Closed today';
  const [a, b] = s.split('-');
  if (m < at(a)) return `Opens at ${spoken(a)}`;
  return m < at(b) ? `Open until ${spoken(b)}` : `Closed since ${spoken(b)}`;
}

// ---- The banner. It has one source: this object. Every page draws it from here.
const START = {
  menu: [
    { name: 'Books and Movies', to: '#catalog', site: 'catalog' },
    { name: 'Events', to: '#calendar', site: 'calendar' },
    { name: 'Kids and Teens', to: '#page/22', site: 'website' },
    { name: 'Services', to: '#page/23', site: 'website' },
    { name: 'Branches and Hours', to: '#page/24', site: 'website' },
    { name: 'About Us', to: '#page/25', site: 'website' }
  ],
  phone: '555-0142'
};
export const live = { banner: structuredClone(START), since: lastCopy() };

const MARK = '<svg viewBox="0 0 48 44" aria-hidden="true" focusable="false"><path d="M25 15C24 7 30 2 40 2C40 11 34 15 25 15Z" fill="#0f5747"/><ellipse cx="17" cy="28" rx="13" ry="15" fill="#571943"/><ellipse cx="34" cy="29" rx="11" ry="13" fill="#e58aa0"/></svg>';

// place: where the banner stands. On the small pages of view two, an entry
// tells its page what it opens (tell); everywhere else it is a normal link.
export function drawBanner(banner, place, tell) {
  const shown = banner.menu.filter(m => !m.hidden);
  const list = h('ul', { id: `menu-${place}` }, shown.map(m => h('li', null, tell
    ? h('button', { type: 'button', onclick: () => tell(m) }, m.name)
    : h('a', { href: m.to }, m.name))));
  const name = 'Wild Plum Regional Library';
  const toggle = !tell && h('button', { type: 'button', class: 'menu', 'aria-expanded': 'false', 'aria-controls': `menu-${place}`, onclick: e => {
    const open = e.currentTarget.getAttribute('aria-expanded') !== 'true';
    e.currentTarget.setAttribute('aria-expanded', open);
    list.classList.toggle('open', open);
  } }, 'Menu');
  return [
    h(tell ? 'p' : 'a', { class: 'name', href: tell ? null : '#search' }, h('span', { html: MARK }), name),
    h('p', { class: 'phone' }, 'Call ', h('b', null, banner.phone)),
    h('nav', { 'aria-label': tell ? `Menu on the ${place}` : 'Menu of the library' }, toggle, list)
  ];
}

// ---- Covers, drawn from the title. No picture is loaded.
const INKS = [['#571943', '#e58aa0', '#ffb561'], ['#0f5747', '#ffb561', '#fff8ee'], ['#ffb561', '#571943', '#fff8ee'], ['#e58aa0', '#3b0e2d', '#fff8ee'], ['#fff8ee', '#0f5747', '#e58aa0'], ['#3b0e2d', '#ffb561', '#8fc3ae']];
const SHAPES = [
  (a, b) => `<circle cx="44" cy="26" r="13" fill="${b}"/><path d="M0 62Q20 40 40 58T64 52V92H0Z" fill="${a}"/>`,
  (a, b) => `<path d="M10 12H54V60H10Z" fill="${a}"/><path d="M30 12H34V60H30ZM10 34H54V38H10Z" fill="${b}"/>`,
  (a, b) => `<path d="M8 0H18V92H8ZM30 0H34V92H30Z" fill="${a}"/><path d="M42 0H56V92H42Z" fill="${b}"/>`,
  (a, b) => `<ellipse cx="28" cy="50" rx="19" ry="23" fill="${a}"/><path d="M30 26C30 12 40 8 56 8C54 22 44 28 30 26Z" fill="${b}"/>`,
  (a, b) => `<path d="M0 30Q16 18 32 30T64 30V46Q48 58 32 46T0 46Z" fill="${a}"/><path d="M0 62Q16 50 32 62T64 62V70Q48 82 32 70T0 70Z" fill="${b}"/>`,
  (a, b) => `<path d="M32 8L56 38L32 68L8 38Z" fill="${a}"/><path d="M32 24L43 38L32 52L21 38Z" fill="${b}"/>`,
  (a, b) => `<path d="M0 92L30 34L46 62L52 52L64 74V92Z" fill="${a}"/><circle cx="16" cy="18" r="4" fill="${b}"/><circle cx="50" cy="28" r="3" fill="${b}"/><circle cx="36" cy="12" r="2.500" fill="${b}"/>`
];
const number = s => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
export function cover(title) {
  const n = number(title), [ground, a, b] = INKS[n % INKS.length];
  return `<svg viewBox="0 0 64 92" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="64" height="92" fill="${ground}"/>${SHAPES[(n >>> 5) % SHAPES.length](a, b)}</svg>`;
}
