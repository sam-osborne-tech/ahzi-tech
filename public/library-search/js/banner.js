// View two: one banner for website, catalog and calendar.
import { $, $$, h, goTo, live, drawBanner, clock, readDate, longDate, cover } from './shared.js';
import { prepare } from './sources.js';

const SITES = { website: 'Website', catalog: 'Catalog', calendar: 'Calendar' };
const box = $('#view-banner');
let draft, onPublish;
const pages = {};                                             // the banner each site shows, and since when

export async function startBanner(published) {
  onPublish = published;
  const { books, events } = await prepare(), now = new Date();
  const next = events.map(r => r.data).filter(e => readDate(e.eventEnd) > now).slice(0, 3);
  const news = books.map(r => r.data).filter(b => b.extra.lists.includes('new')).slice(0, 2);
  draft = structuredClone(live.banner);
  const body = {
    website: () => [h('h3', null, 'Winter Reading'), h('p', null, 'Five books before the ice goes out.')],
    catalog: () => [h('h3', null, 'New This Month'), h('ul', { class: 'minis' }, news.map(b => h('li', null, h('span', { class: 'cover', html: cover(b.title) }), b.title)))],
    calendar: () => [h('h3', null, 'Coming Up'), h('ul', null, next.map(e => h('li', null, h('b', null, e.title), `, ${longDate(readDate(e.eventStart))}, ${clock(readDate(e.eventStart))}`)))]
  };
  box.replaceChildren(
    h('div', { class: 'intro' }, h('h1', { tabindex: '-1' }, 'One Banner, Three Sites'),
      h('p', { class: 'lead' }, 'You are welcome to change the menu and press Publish. The website, the catalog and the calendar show the new banner at once.')),
    h('div', { class: 'sync' },
      h('form', { class: 'panel', novalidate: true, onsubmit: e => { e.preventDefault(); publish(); } },
        h('h2', null, 'The Menu'), h('ol', { id: 'rows' }),
        h('p', { class: 'field' }, h('label', { for: 'phone' }, 'Telephone number'), h('input', { id: 'phone', type: 'tel', maxlength: 20, autocomplete: 'off', oninput: e => { draft.phone = e.target.value; hint(); } })),
        h('p', { class: 'check' }, h('label', null, h('input', { type: 'checkbox', id: 'broken', onchange: e => { if (!e.target.checked) repaired(); } }), ' The catalog cannot load the new banner')),
        h('div', { id: 'faults' }),
        h('p', { class: 'buttons' }, h('button', { type: 'submit' }, 'Publish'), h('button', { type: 'button', class: 'second', onclick: undo }, 'Undo my changes')),
        h('p', { id: 'bannersays', role: 'status' })),
      h('div', { class: 'sites' }, Object.entries(SITES).map(([k, name]) => h('section', { class: `site ${k}`, 'aria-labelledby': `s-${k}` },
        h('div', { class: 'tab' }, h('h2', { id: `s-${k}` }, name), h('p', { id: `since-${k}` })),
        h('div', { class: 'small' }, h('div', { class: 'lib', id: `b-${k}` }), h('div', { class: 'inside', id: `i-${k}` }, body[k]())))))));
  for (const k in SITES) show(k);
  rows();
}

const say = t => { const p = $('#bannersays'); if (p.textContent !== t) p.textContent = t; };
function show(k, fresh) {
  pages[k] = { banner: structuredClone(live.banner), since: live.since };
  draw(k);
  if (fresh) $(`#b-${k}`).classList.add('fresh');               // a short highlight
}
function draw(k) {
  const el = $(`#b-${k}`);
  el.replaceChildren(...drawBanner(pages[k].banner, k, m => {
    const inside = $(`#i-${k}`);
    inside.replaceChildren(h('h3', { tabindex: '-1' }, m.name), h('p', null, m.site === k ? `“${m.name}” opens here, on the ${m.site}.` : `“${m.name}” opens on the ${m.site}, under the same banner.`));
    inside.firstChild.focus({ preventScroll: true });
  }));
  $(`#since-${k}`).textContent = `Banner of ${clock(pages[k].since)}`;
  el.classList.remove('fresh');
  void el.offsetWidth;
}

// ---- The list a staff member changes
function rows(focus) {
  $('#phone').value = draft.phone;
  $('#rows').replaceChildren(...draft.menu.map((m, i) => {
    const b = (key, label, run) => h('button', { type: 'button', class: 'second', id: key + i, 'aria-label': `${label}: ${m.name}`, onclick: run }, label);
    const li = h('li', { class: m.hidden ? 'off' : null },
      h('label', { for: `n${i}` }, h('span', { class: 'sr' }, 'Entry '), i + 1, m.hidden && h('span', { class: 'sr' }, ', hidden')),
      h('input', { id: `n${i}`, type: 'text', maxlength: 40, autocomplete: 'off', value: m.name, oninput: e => {
        m.name = e.target.value;
        for (const x of $$('button', li)) x.setAttribute('aria-label', `${x.textContent}: ${m.name}`);
        hint();
      } }),
      h('span', { class: 'buttons' }, b('up', 'Up', () => shift(i, -1)), b('down', 'Down', () => shift(i, 1)), b('hide', m.hidden ? 'Show' : 'Hide', () => {
        m.hidden = !m.hidden;
        rows(`hide${i}`);
        say(`${m.name} is ${m.hidden ? 'hidden' : 'shown'} after the next Publish.`);
      })));
    return li;
  }));
  if (focus) $(`#${focus}`)?.focus();
  hint();
}
function shift(i, by) {
  const to = i + by, m = draft.menu[i];
  if (to < 0 || to >= draft.menu.length) return say(`${m.name} is already ${by < 0 ? 'first' : 'last'}.`);
  draft.menu.splice(to, 0, draft.menu.splice(i, 1)[0]);
  rows(`${by < 0 ? 'up' : 'down'}${to}`);
  say(`${m.name} is now entry ${to + 1} of ${draft.menu.length}. Press Publish to show it.`);
}
const changed = () => JSON.stringify(draft) !== JSON.stringify(live.banner);
function hint() {
  $('#faults').replaceChildren();
  if (changed()) say('Your changes are not published yet.');
  else if (/not published/.test($('#bannersays').textContent)) say('');
}
function undo() {
  draft = structuredClone(live.banner);
  rows();
  say('Your changes are undone. The list shows the published banner.');
}

// ---- Publish
function faults() {
  const f = [], seen = new Map();
  draft.menu.forEach((m, i) => {
    m.name = m.name.replace(/\s+/g, ' ').trim();
    const k = m.name.toLowerCase();
    if (!k) f.push([`n${i}`, `Entry ${i + 1} has no name.`]);
    else if (seen.has(k)) f.push([`n${i}`, `Entries ${seen.get(k) + 1} and ${i + 1} have the same name. A visitor cannot tell them apart.`]);
    else seen.set(k, i);
  });
  if (draft.menu.every(m => m.hidden)) f.push(['hide0', 'All entries are hidden. Please show at least one.']);
  draft.phone = draft.phone.trim();
  if (!/^[\d\s().+-]*$/.test(draft.phone) || draft.phone.replace(/\D/g, '').length < 7) f.push(['phone', 'The telephone number needs at least seven digits, and no letters.']);
  return f;
}
function publish() {
  const f = faults();
  if (f.length) {
    $('#faults').replaceChildren(h('div', { class: 'warn', tabindex: '-1' }, h('p', null, h('b', null, 'Not published. Please correct this first:')),
      h('ul', null, f.map(([id, t]) => h('li', null, h('a', { href: '#banner', onclick: e => { e.preventDefault(); $(`#${id}`).focus(); } }, t))))));
    $('#faults > div').focus();
    return say('');
  }
  if (!changed()) return say('Nothing was changed. The sites already show this banner.');
  live.banner = structuredClone(draft);
  live.since = new Date();
  onPublish();
  const broken = $('#broken').checked;
  for (const k in SITES) if (!(broken && k === 'catalog')) show(k, true);
  if (broken) $('#since-catalog').textContent = `Still the banner of ${clock(pages.catalog.since)}`;
  rows(document.activeElement.id);
  goTo($(matchMedia('(max-width: 63.99em)').matches ? '#bannersays' : '.sync'));   // all three sites on one screen
  say(broken
    ? `Published on the website and the calendar. The catalog still shows the banner of ${clock(pages.catalog.since)}. The nightly check will send you a mail.`
    : 'Published. Website, catalog and calendar show the new banner.');
}
function repaired() {
  if (JSON.stringify(pages.catalog.banner) === JSON.stringify(live.banner)) return;
  show('catalog', true);
  say('The catalog can load the banner again and shows the new one.');
}
