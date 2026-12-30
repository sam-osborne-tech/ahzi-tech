// View three: a staff member builds the front page from parts,
// by drag and drop or with the buttons.
import { $, $$, h, many, goTo, live, drawBanner, readDate, longDate, month, times, openNow, hoursText, cover } from './shared.js';
import { prepare } from './sources.js';

const COLORS = { Cream: '#fff8ee', White: '#ffffff', Apricot: '#ffb561', Rose: '#e58aa0', Leaf: '#0f5747', Plum: '#571943', Ink: '#231520' };
const LISTS = { staff: 'Picked by Library Staff', new: 'New This Month', children: 'For Children', garden: 'For the Garden' };
const PICTURES = {
  garden: ['Garden', '<rect width="64" height="44" fill="#ffb561"/><circle cx="50" cy="10" r="5" fill="#fff8ee"/><path d="M0 26Q16 20 32 25T64 23V44H0Z" fill="#2f8069"/><path d="M0 34Q20 29 40 34T64 33V44H0Z" fill="#0f5747"/><path d="M14 31V20M14 24L10 20" stroke="#3b0e2d" stroke-width="1.600" fill="none"/><circle cx="14" cy="15" r="7.500" fill="#2f8069"/><circle cx="11" cy="14" r="1.500" fill="#571943"/><circle cx="16" cy="17" r="1.500" fill="#571943"/><circle cx="16" cy="11" r="1.500" fill="#571943"/><path d="M29 31H47M31 31V36M45 31V36M29 27H47" stroke="#571943" stroke-width="1.800"/>'],
  window: ['Window Seat', '<rect width="64" height="44" fill="#e58aa0"/><rect x="16" y="5" width="32" height="25" fill="#3b0e2d"/><path d="M16 24Q26 19 34 24T48 22V30H16Z" fill="#fff8ee"/><circle cx="24" cy="11" r="1" fill="#fff8ee"/><circle cx="37" cy="14" r="1" fill="#fff8ee"/><circle cx="43" cy="9" r="1" fill="#fff8ee"/><path d="M32 5V30M16 17H48" stroke="#fff8ee" stroke-width="1.400"/><rect x="10" y="31" width="44" height="13" fill="#571943"/><rect x="13" y="28" width="12" height="4" rx="2" fill="#ffb561"/><path d="M38 31V28H50V31ZM40 28V25.500H49V28Z" fill="#0f5747"/>'],
  stars: ['Telescope', '<rect width="64" height="44" fill="#3b0e2d"/><path d="M0 34Q22 24 42 32T64 30V44H0Z" fill="#0f5747"/><circle cx="52" cy="9" r="4.500" fill="#ffb561"/><g fill="#fff8ee"><circle cx="8" cy="8" r=".8"/><circle cx="18" cy="13" r=".6"/><circle cx="29" cy="6" r=".9"/><circle cx="38" cy="15" r=".7"/><circle cx="13" cy="21" r=".7"/><circle cx="58" cy="20" r=".7"/></g><path d="M22 26L38 17" stroke="#e58aa0" stroke-width="4.500"/><path d="M27 24L22 36M28 24L34 35M27.500 24V36" stroke="#fff8ee" stroke-width="1.300"/>']
};
const KINDS = {
  notice: { name: 'Notice', make: () => ({ text: 'Write your notice here.', back: 'Apricot', ink: 'Ink' }) },
  picture: { name: 'Picture with Text', make: () => ({ pic: 'garden', alt: '', title: 'The Reading Garden', text: 'Nine plum trees and four benches wait behind the branch at Clover Hill.' }) },
  event: { name: 'Event', make: () => ({ event: coming()[0].eventId }) },
  books: { name: 'Book Row', make: () => ({ list: 'garden' }) },
  events: { name: 'Featured Events', make: () => ({}) },
  hours: { name: 'Opening Hours', make: () => ({}) }
};
const SHELF = ['notice', 'picture', 'event', 'books'];
const box = $('#view-editor');
let parts = [], past = [], count = 0, data;

const coming = () => data.events.map(r => r.data).filter(e => readDate(e.eventEnd) > new Date());
const make = (kind, more) => ({ id: `p${++count}`, kind, open: false, ...KINDS[kind].make(), ...more });
const nameOf = p => KINDS[p.kind].name;
const say = t => { $('#editsays').textContent = t; };
const keep = what => { past.push([JSON.stringify(parts), what]); if (past.length > 50) past.shift(); };

export async function startEditor() {
  data = await prepare();
  parts = [make('notice', { text: 'New: Maple Ford is open until 7 in the evening on Wednesdays.', back: 'Rose', ink: 'Ink' }), make('events'), make('books', { list: 'staff' }), make('hours')];
  box.replaceChildren(
    h('div', { id: 'edit' },
      h('div', { class: 'intro' }, h('h1', { tabindex: '-1' }, 'Edit the Front Page'),
        h('p', { class: 'lead' }, 'You are welcome to drag a part to the page, or to press Add. No code is needed. On a real site this view opens only after a sign-in with a second step.')),
      h('div', { class: 'desk' },
        h('section', { class: 'shelf', 'aria-labelledby': 'shelfname' }, h('h2', { id: 'shelfname' }, 'Parts to Add'),
          h('ul', null, SHELF.map(k => h('li', { onpointerdown: e => { if (!e.target.closest('button') && byHand(e)) grab(e, KINDS[k].name, at => add(k, at)); } },
            grip(), h('span', null, KINDS[k].name), h('button', { type: 'button', 'aria-label': `Add: ${KINDS[k].name}`, onclick: () => add(k, 0) }, 'Add'))))),
        h('section', { class: 'paper', 'aria-labelledby': 'papername' }, h('h2', { id: 'papername' }, 'The Front Page'), h('div', { id: 'open' }), h('ol', { id: 'parts' }))),
      h('div', { class: 'dock' }, h('button', { type: 'button', onclick: publish }, 'Publish'), h('button', { type: 'button', class: 'second', id: 'undo', onclick: undo }, 'Undo'), h('p', { id: 'editsays', role: 'status' }))),
    h('div', { id: 'front', hidden: true }));
  draw();
}
const grip = () => h('span', { class: 'grip', 'aria-hidden': 'true', title: 'Drag' });
const byHand = e => e.pointerType === 'mouse' || e.target.closest('.grip');   // a finger drags at the dots and scrolls elsewhere

// ---- Contrast, as WCAG measures it
const light = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
export function ratio(a, b) {
  const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
  return Math.floor((x + 0.05) / (y + 0.05) * 10) / 10;      // cut, not rounded up: 4.49 is not 4.5
}
const NEED = 4.5;
const contrast = p => ratio(COLORS[p.back], COLORS[p.ink]);
// the color of the set that is nearest to the chosen one and can be read
function nearest(p) {
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), far = (a, b) => rgb(a).reduce((s, c, i) => s + (c - rgb(b)[i]) ** 2, 0);
  return Object.keys(COLORS).filter(c => ratio(COLORS[p.back], COLORS[c]) >= NEED).sort((a, b) => far(COLORS[a], COLORS[p.ink]) - far(COLORS[b], COLORS[p.ink]))[0];
}
function check(p) {
  const w = [];
  if (p.kind === 'notice') {
    if (!p.text.trim()) w.push(['text', 'This notice has no text.']);
    if (contrast(p) < NEED) w.push(['ink', `Contrast ${contrast(p)} to 1. Normal text needs ${NEED} to 1.`]);
  }
  if (p.kind === 'picture') {
    const alt = p.alt.trim();
    if (!alt) w.push(['alt', 'This picture has no description. A person who uses a screen reader will not know what it shows.']);
    else if (/\.(jpe?g|png|gif|webp|svg)$/i.test(alt) || /^(a |the )?(picture|image|photo)\.?$/i.test(alt)) w.push(['alt', 'This is a file name or a single word. Please say in a few words what the picture shows.']);
    if (!p.title.trim()) w.push(['title', 'This part has no heading.']);
  }
  return w;
}

// ---- What visitors see. real = links work
function view(p, real) {
  const link = (href, t) => real ? h('a', { href }, t) : t;
  const top = (cls, ...kids) => h('section', { class: `band ${cls}` }, h('div', null, ...kids));
  if (p.kind === 'notice') {
    const s = top('notice', h('p', null, p.text));
    s.style.background = COLORS[p.back]; s.style.color = COLORS[p.ink];
    return s;
  }
  if (p.kind === 'events') return top('featured', h('h2', null, 'Coming Up'), h('ul', null, coming().filter(e => e.globalFeatured).slice(0, 3).map(e => {
    const a = readDate(e.eventStart);
    return h('li', null, h('p', { class: 'day', 'aria-hidden': 'true' }, h('span', null, month(a)), h('b', null, a.getDate())), h('div', null, h('h3', null, link(`#event/${e.eventId}`, e.title)), h('p', null, `${longDate(a)}, ${times(a, readDate(e.eventEnd))}. ${e.locationName}.`)));
  })));
  if (p.kind === 'event') {
    const e = coming().find(x => x.eventId === +p.event) || coming()[0], a = readDate(e.eventStart);
    return top('single', h('p', { class: 'day', 'aria-hidden': 'true' }, h('span', null, month(a)), h('b', null, a.getDate())), h('div', null, h('h2', null, link(`#event/${e.eventId}`, e.title)), h('p', null, e.shortDescription), h('p', null, `${longDate(a)}, ${times(a, readDate(e.eventEnd))}. ${e.locationName}, ${e.roomName}.`)));
  }
  if (p.kind === 'books') {
    const items = data.books.map(r => r.data).filter(b => b.extra.lists.includes(p.list)), row = h('ul', { class: 'covers' }), says = h('p', { role: 'status' });
    let from = 0;
    const six = () => row.replaceChildren(...items.slice(from, from + 6).map(b => h('li', null, h('span', { class: 'cover', html: cover(b.title) }), h('h3', null, link(`#book/${b.key.slice(0, 8)}`, b.title)), b.author && h('p', null, b.author))));
    six();
    return top('books', h('h2', null, LISTS[p.list]), row, real && items.length > 6 && h('p', { class: 'buttons' }, h('button', { type: 'button', onclick: () => { from = from + 6 < items.length ? from + 6 : 0; six(); says.textContent = `Titles ${from + 1} to ${Math.min(from + 6, items.length)} of ${items.length}`; } }, 'More titles'), says));
  }
  if (p.kind === 'hours') return top('hours', h('h2', null, 'Open Today'), h('ul', null, data.branches.map(b => h('li', null, h('b', null, b.name), h('span', null, hoursText(b.hours[(new Date().getDay() + 6) % 7])), h('span', null, openNow(b))))));
  const pic = h('div', { class: 'pic', html: `<svg viewBox="0 0 64 44" focusable="false">${PICTURES[p.pic][1]}</svg>` });
  if (p.alt.trim()) { pic.firstChild.setAttribute('role', 'img'); pic.firstChild.setAttribute('aria-label', p.alt.trim()); } else pic.firstChild.setAttribute('aria-hidden', 'true');
  return top('picture', pic, h('div', null, h('h2', null, p.title), h('p', null, p.text)));
}

// ---- The fields of a part
function fields(p) {
  const id = k => `${p.id}-${k}`;
  const change = (k, v) => { p[k] = v; refresh(p); };
  const once = () => { let before; const now = () => { before = JSON.stringify(parts); }; return { onfocus: now, onchange: () => { past.push([before, `change of ${nameOf(p)}`]); now(); } }; };
  const text = (k, label, max, rows) => h('p', { class: 'field' }, h('label', { for: id(k) }, label), h(rows ? 'textarea' : 'input', { id: id(k), maxlength: max, rows, autocomplete: 'off', 'aria-describedby': id('notes'), value: rows ? null : p[k], oninput: e => change(k, e.target.value), ...once() }, rows ? p[k] : null));
  const pick = (k, label, options) => h('p', { class: 'field' }, h('label', { for: id(k) }, label), h('select', { id: id(k), onchange: e => { keep(`change of ${nameOf(p)}`); change(k, e.target.value); say(`${nameOf(p)} shows ${e.target.selectedOptions[0].text}.`); } }, options.map(([v, t]) => h('option', { value: v, selected: String(v) === String(p[k]) }, t))));
  const colors = (k, label) => h('fieldset', { class: 'colors', id: id(k), tabindex: '-1' }, h('legend', null, label), Object.entries(COLORS).map(([name, hex]) => {
    const dot = h('span', { class: 'dot' });
    dot.style.background = hex;
    return h('label', null, h('input', { type: 'radio', name: id(k), value: name, checked: p[k] === name, onchange: () => { keep(`change of ${nameOf(p)}`); change(k, name); say(`${name}. Contrast ${contrast(p)} to 1. Normal text needs ${NEED} to 1.`); } }), dot, name);
  }));
  return {
    notice: () => [text('text', 'Text of the notice', 200, 2), colors('back', 'Background'), colors('ink', 'Text color')],
    picture: () => [pick('pic', 'Picture', Object.entries(PICTURES).map(([k, v]) => [k, v[0]])), text('alt', 'What does the picture show?', 160), text('title', 'Heading', 80), text('text', 'Text', 300, 3)],
    event: () => [pick('event', 'Event from the calendar', coming().map(e => [e.eventId, `${e.title}, ${longDate(readDate(e.eventStart))}, ${e.locationName}`]))],
    books: () => [pick('list', 'List from the catalog', Object.entries(LISTS))],
    events: () => [h('p', null, 'This part follows the calendar. An event with the mark “featured” shows up here by itself.')],
    hours: () => [h('p', null, 'This part follows the opening hours in the calendar. There is nothing to type here.')]
  }[p.kind]();
}
function notes(p) {
  const open = check(p), out = open.map(([, t]) => h('p', { class: 'bad' }, t));
  if (p.kind === 'notice') {
    if (contrast(p) >= NEED) out.push(h('p', { class: 'good' }, `Contrast ${contrast(p)} to 1. Normal text needs ${NEED} to 1.`));
    else { const c = nearest(p); out.push(h('p', null, h('button', { type: 'button', onclick: () => { keep('change of Notice'); p.ink = c; $(`input[name="${p.id}-ink"][value="${c}"]`).checked = true; refresh(p); $(`input[name="${p.id}-ink"][value="${c}"]`).focus(); say(`Text color is now ${c}. Contrast ${contrast(p)} to 1.`); } }, `Use ${c} for the text (${ratio(COLORS[p.back], COLORS[c])} to 1)`))); }
  }
  return out;
}

// ---- Drawing the page
function draw(focus) {
  $('#parts').replaceChildren(...parts.map((p, i) => {
    const name = nameOf(p), b = (key, label, run, more) => h('button', { type: 'button', id: `${p.id}-${key}`, 'aria-label': `${label}: ${name}`, onclick: run, ...more }, label);
    return h('li', { class: 'part', id: p.id },
      h('div', { class: 'tools' }, h('span', { class: 'hold', onpointerdown: e => { if (byHand(e)) grab(e, name, to => put(p, to)); } }, grip(), h('h3', null, name)), h('span', { class: 'sr' }, `Position ${i + 1} of ${parts.length}`),
        h('span', { class: 'acts' }, b('edit', p.open ? 'Close' : 'Edit', () => { p.open = !p.open; draw(`${p.id}-edit`); }, { 'aria-expanded': String(p.open) }), b('up', 'Move up', () => step(p, -1)), b('down', 'Move down', () => step(p, 1)), b('remove', 'Remove', () => remove(p)))),
      // the measured contrast stands between the colors and the notice, other notes stand above the fields
      p.kind === 'notice' && inside(p), h('div', { class: 'notes', id: `${p.id}-notes` }, notes(p)), p.kind !== 'notice' && inside(p),
      h('div', { class: 'see' }, view(p)));
  }));
  parts.forEach(flag);
  if (!parts.length) $('#parts').append(h('li', { class: 'empty' }, 'The page is empty. Please add a part.'));
  if (focus) $(`#${focus}`)?.focus();
  listOpen();
}
const inside = p => p.open && h('div', { class: 'fields' }, fields(p));
// tells a screen reader which field a warning belongs to
function flag(p) {
  for (const k of ['text', 'alt', 'title']) $(`#${p.id}-${k}`)?.setAttribute('aria-invalid', check(p).some(w => w[0] === k));
}
function refresh(p) {
  const li = $(`#${p.id}`);
  $('.see', li).replaceChildren(view(p));
  $('.notes', li).replaceChildren(...notes(p));
  flag(p);
  listOpen();
}

// ---- Add, move, remove, undo
function add(kind, at) {
  keep(`${KINDS[kind].name} added`);
  const p = make(kind, { open: true });
  parts.splice(at, 0, p);
  draw();
  goTo($(`#${p.id}`), 'nearest');
  $('.fields :is(input, textarea, select)', $(`#${p.id}`)).focus({ preventScroll: true });
  say(`${nameOf(p)} added at position ${at + 1} of ${parts.length}.${check(p).length ? ' It has no description yet.' : ''}`);
}
function put(p, to) {
  const from = parts.indexOf(p);
  if (to > from) to--;
  if (to === from) return say(`${nameOf(p)} stays at position ${from + 1}.`);
  keep(`${nameOf(p)} moved`);
  parts.splice(from, 1);
  parts.splice(to, 0, p);
  draw(`${p.id}-edit`);
  say(`${nameOf(p)} is now at position ${to + 1} of ${parts.length}.`);
}
function step(p, by) {
  const i = parts.indexOf(p), to = i + by;
  if (to < 0 || to >= parts.length) return say(`${nameOf(p)} is already ${by < 0 ? 'at the top' : 'at the bottom'}.`);
  put(p, by < 0 ? to : to + 1);
  $(`#${p.id}-${by < 0 ? 'up' : 'down'}`).focus();
}
function remove(p) {
  const i = parts.indexOf(p);
  keep(`${nameOf(p)} removed`);
  parts.splice(i, 1);
  const near = parts[i] || parts[i - 1];
  draw(near ? `${near.id}-remove` : 'undo');
  say(`${nameOf(p)} removed. Undo brings it back.`);
}
function undo() {
  const last = past.pop();
  if (!last) return say('There is nothing to undo.');
  parts = JSON.parse(last[0]);
  draw();
  say(`Undone: ${last[1]}.`);
}

// ---- Drag and drop, with mouse, pen or finger
function grab(ev, name, drop) {
  if (ev.button > 0 || !ev.isPrimary) return;
  ev.preventDefault();
  const el = ev.currentTarget, list = $('#parts'), mark = h('li', { class: 'mark', 'aria-hidden': 'true' });
  let x = ev.clientX, y = ev.clientY, ghost = null, spot = -1, frame = 0;
  const [x0, y0] = [x, y];
  const aim = () => {
    const r = list.getBoundingClientRect(), items = $$('.part', list);
    let i = -1;
    if (x > r.left - 40 && x < r.right + 40 && y > r.top - 80 && y < r.bottom + 80) {
      i = items.findIndex(p => { const b = p.getBoundingClientRect(); return y < b.top + b.height / 2; });
      if (i < 0) i = items.length;
    }
    if (i === spot) return;
    spot = i;
    if (i < 0) mark.remove(); else list.insertBefore(mark, items[i] || null);
  };
  const tick = () => {
    const edge = Math.min(110, innerHeight / 6);
    if (y < edge) scrollBy(0, (y - edge) / 7); else if (y > innerHeight - edge) scrollBy(0, (y - innerHeight + edge) / 7);
    aim();
    frame = requestAnimationFrame(tick);
  };
  const move = e => {
    [x, y] = [e.clientX, e.clientY];
    if (!ghost) {
      if (Math.hypot(x - x0, y - y0) < 6) return;
      ghost = h('div', { class: 'ghost', 'aria-hidden': 'true' }, name);
      document.body.append(ghost);
      document.body.classList.add('dragging');
      tick();
    }
    ghost.style.transform = `translate(${x + 14}px, ${y - 22}px)`;
  };
  const end = done => {
    cancelAnimationFrame(frame);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', stop);
    removeEventListener('keydown', key, true);
    document.body.classList.remove('dragging');
    mark.remove();
    ghost?.remove();
    if (!ghost) return;
    if (done && spot >= 0) drop(spot); else say('Nothing was changed.');
  };
  const up = () => end(true), stop = () => end(false), key = e => { if (e.key === 'Escape') { e.preventDefault(); stop(); } };
  el.setPointerCapture(ev.pointerId);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', stop);
  addEventListener('keydown', key, true);
}

// ---- Publish: first the open warnings, then the page as visitors see it
let asked = false;
const open = () => parts.flatMap(p => check(p).map(([field, t]) => [p, field, t]));
function listOpen() {
  const w = open();
  if (!w.length) asked = false;
  $('#open').replaceChildren(...(asked ? [h('div', { class: 'warn', tabindex: '-1' }, h('p', null, h('b', null, w.length === 1 ? '1 warning is open. Please correct it, then the page can be published.' : `${w.length} warnings are open. Please correct them, then the page can be published.`)),
    h('ul', null, w.map(([p, field, t]) => h('li', null, h('a', { href: '#editor', onclick: e => { e.preventDefault(); visit(p, field); } }, `${nameOf(p)}, position ${parts.indexOf(p) + 1}`), `: ${t}`))))] : []));
}
function visit(p, field) {
  if (!p.open) { p.open = true; draw(); }
  const f = $(`#${p.id}-${field}`), to = f.matches('fieldset') ? $('input:checked', f) : f;
  to.focus({ preventScroll: true });
  goTo(to, 'center');
}
function publish() {
  if (!parts.length) return say('The page is empty. Please add a part before you publish.');
  asked = true;
  listOpen();
  if (open().length) {
    $('#open > div').focus({ preventScroll: true });
    goTo($('#papername'));
    return say(`Not published. ${many(open().length, 'warning is', 'warnings are')} open.`);
  }
  const front = $('#front'), title = h('h1', { tabindex: '-1', 'aria-describedby': 'done' }, 'The Page as Visitors See It');
  front.replaceChildren(h('div', { class: 'strip' }, title, h('p', { id: 'done' }, 'Published.'), h('button', { type: 'button', onclick: edit }, 'Back to editing')), h('div', { class: 'lib whole' }, drawBanner(live.banner, 'front')), ...parts.map(p => view(p, true)));
  $('#edit').hidden = true;
  front.hidden = false;
  scrollTo(0, 0);
  title.focus({ preventScroll: true });
}
function edit() {
  $('#front').hidden = true;
  $('#edit').hidden = false;
  scrollTo(0, 0);
  $('#edit h1').focus({ preventScroll: true });
  say('');
}
