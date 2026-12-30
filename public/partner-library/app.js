// Partner Library, a demonstration by Ahzi. Everything happens in this browser tab; the only file it asks for is data.json.
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// Makes an element. Text always goes in as text, never as HTML.
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;                       // only for our own drawings
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(2).filter(k => k != null && k !== false && k !== ''));
  return el;
}
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
const list = words => words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;

const TYPES = {
  campus: { name: 'Campus Partner', all: 'Campus Partners', person: 'the Dean of Students at Example State University', about: 'A college that works with CDI across its campus' },
  course: { name: 'Course Partner', all: 'Course Partners', person: 'an instructor at Example College', about: 'An instructor who uses Perspectives in a course' },
  leaders: { name: 'Leadership Cohort', all: 'the Leadership Cohort', person: 'a vice president in the 2027 cohort', about: 'A campus team in the year-long leadership program' },
  school: { name: 'High School Partner', all: 'High School Partners', person: 'the principal of Example High School', about: 'A school that brings dialogue into its classes' }
};
const ICONS = {
  'Webinar Recording': '<circle cx="12" cy="12" r="9"/><path d="M10 8.500v7l5.500-3.500z" class="full"/>',
  Video: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9v6l5-3z" class="full"/>',
  Guide: '<path d="M12 6C9.500 4 6 4 3 5v14c3-1 6.500-1 9 1 2.500-2 6-2 9-1V5c-3-1-6.500-1-9 1zM12 6v14"/>',
  Activity: '<circle cx="8" cy="8" r="4"/><circle cx="17" cy="9" r="3"/><path d="M2 20c0-4 3-6 6-6s6 2 6 6M15 14c4-.500 6 2 6 5"/>',
  Tool: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.200"/><circle cx="8" cy="17" r="2.200"/>',
  'Lesson Summary': '<path d="M5 3h14v18H5zM8.500 8h7M8.500 12h7M8.500 16h4"/>',
  Template: '<path d="M4 4h16v16H4zM4 9h16M10 9v11"/>',
  Toolkit: '<path d="M3 8h18v12H3zM8 8V5h8v3M3 13h18"/>',
  Workbook: '<path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2zM9 8h6M9 12h6"/>'
};
const icon = kind => h('span', { class: 'icon', html: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[kind] || ICONS.Guide}</svg>` });

let items = [], who = 'campus', lastLibrary = '#library/campus', editing = null, first = true;
const PAGE = 10;
const now = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const longDate = s => new Date(`${s}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
// The one rule of the library: a person sees a resource when their partner type is ticked and its last day has not passed.
const maySee = (x, type) => x.who.includes(type) && !(x.until && x.until < now());
const own = x => !x.url || x.added;                                  // partner material, not on the public site

// ---- Search. Every word has to match; small spelling mistakes are forgiven.
const EMPTY = new Set('a an and as at by for from in into is it of on or our the to with your'.split(' '));
const words = s => (s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').match(/[a-z0-9]+/g) || []);
const FIELDS = [['title', 6], ['topic', 4], ['kind', 3], ['text', 2]];
function near(a, b) {                                                // one letter off, or two in a long word
  const limit = a.length > 7 ? 2 : a.length > 4 ? 1 : 0;
  if (!limit || Math.abs(a.length - b.length) > limit) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length] <= limit;
}
const stem = w => w.length > 4 ? w.replace(/(ing|ers|er|es|s)$/, '') : w;
function fits(word, token) {
  if (word === token) return 1;
  if (word.length > 2 && token.startsWith(word)) return .85;
  if (word.length > 4 && stem(word) === stem(token)) return .7;
  return near(word, token) ? .4 : 0;
}
function search(pool, text) {
  const ask = words(text).filter(w => !EMPTY.has(w));
  if (!ask.length) return { hits: pool, loose: false };
  const hits = [];
  for (const x of pool) {
    let sum = 0, all = true, weakest = 1;
    for (const w of ask) {
      let best = 0, how = 0;
      for (const [field, weight] of FIELDS) for (const t of words(x[field])) {
        const f = fits(w, t);
        if (f * weight > best) best = f * weight;
        if (f > how) how = f;
      }
      if (!how) { all = false; break; }
      sum += best;
      weakest = Math.min(weakest, how);
    }
    if (all) hits.push({ x, sum, weakest });
  }
  const good = hits.filter(e => e.weakest > .5), use = good.length ? good : hits;
  return { hits: use.sort((a, b) => b.sum - a.sum).map(e => e.x), loose: !good.length && hits.length > 0 };
}

// ---- Sign in
function drawDoors() {
  $('#doors').replaceChildren(...Object.entries(TYPES).map(([key, t]) => h('li', { 'data-who': key },
    h('span', { class: 'door', 'aria-hidden': 'true' }),
    h('h2', null, h('a', { href: `#library/${key}` }, t.name)),
    h('p', null, t.about),
    h('p', { class: 'n' }, h('b', null, String(items.filter(x => maySee(x, key)).length)), ' resources'))));
}

// ---- The library of one partner
function row(x) {
  return h('li', { class: 'row' }, icon(x.kind), h('div', null,
    h('h3', null, h('a', { href: `#item/${x.id}?as=${who}` }, x.title)),
    h('p', null, x.text),
    h('p', { class: 'meta' }, x.added ? h('b', { class: 'new' }, 'New') : own(x) && h('b', null, 'Example'), h('span', null, x.kind), h('span', null, x.topic), x.until && h('span', null, `Until ${longDate(x.until)}`))));
}
const state = () => ({ q: $('#q').value.trim(), topic: $('#topic').value, kind: $('#kind').value, only: $('#only').checked });
function drawLibrary(keep) {
  const s = state(), mine = items.filter(x => maySee(x, who));
  const pool = mine.filter(x => (!s.topic || x.topic === s.topic) && (!s.kind || x.kind === s.kind) && (!s.only || own(x)));
  const { hits, loose } = search(pool, s.q), narrowed = s.q || s.topic || s.kind || s.only;
  const box = $('#results');
  if (!keep) {
    const query = new URLSearchParams(Object.entries({ q: s.q, topic: s.topic, kind: s.kind, only: s.only ? 1 : '' }).filter(([, v]) => v)).toString();
    lastLibrary = `#library/${who}${query ? `?${query}` : ''}`;
    if (location.hash !== lastLibrary && !$('#view-library').hidden) history.replaceState(null, '', lastLibrary);
  }
  // The word stays when the partner changes.
  for (const a of $$('#as a')) a.href = `#library/${a.dataset.who}${s.q ? `?q=${encodeURIComponent(s.q)}` : ''}`;
  $('#answer').textContent = !narrowed ? `${many(mine.length, 'resource', 'resources')} for ${TYPES[who].all}`
    : loose ? `No exact match for “${s.q}”. ${hits.length === 1 ? 'This one comes' : `These ${hits.length} come`} close.`
    : `${hits.length || 'None'} of ${mine.length} resources ${s.q ? `${hits.length === 1 ? 'matches' : 'match'} “${s.q}”` : hits.length === 1 ? 'fits' : 'fit'}`;
  $('#clear').hidden = !narrowed;
  if (!hits.length) {
    box.replaceChildren(h('div', { class: 'none' }, h('p', null, 'Nothing in your library fits. A shorter word or fewer filters may help.'), h('p', null, 'In the real library, a button here would send your question to your contact at CDI.')));
    return;
  }
  const group = (title, note, part, name) => {
    if (!part.length) return null;
    const ul = h('ul', { class: 'rows' }, part.slice(0, PAGE).map(row)), rest = part.length - PAGE;
    return h('section', { class: `group ${name}`, 'aria-labelledby': `g-${name}` },
      h('div', { class: 'title' }, h('h2', { id: `g-${name}` }, title), h('p', null, note)), h('div', null, ul,
        rest > 0 && h('button', { type: 'button', class: 'more', onclick: e => {
          const added = part.slice(PAGE).map(row);
          ul.append(...added);
          e.target.remove();
          $('a', added[0]).focus();
        } }, `Show ${rest} more`)));
  };
  box.replaceChildren(...[
    group('Partner Material', 'Not on the public website', hits.filter(own), 'own'),
    group('From the Public Library', 'The same page that every visitor can read', hits.filter(x => !own(x)), 'public')
  ].filter(Boolean));
}
function openLibrary(type, params) {
  who = type in TYPES ? type : who;
  document.documentElement.dataset.who = who;
  $('#to-library').href = `#library/${who}`;
  $('#signed').replaceChildren('Signed in as ', h('b', null, TYPES[who].person), `. Partner type: ${TYPES[who].name}.`);
  $('#as').replaceChildren(h('span', null, 'See it as'), h('ul', null, Object.entries(TYPES).map(([key, t]) => h('li', null, h('a', { href: `#library/${key}`, 'data-who': key, 'aria-current': key === who && 'true' }, t.name)))));
  const mine = items.filter(x => maySee(x, who));
  for (const [id, field, all] of [['topic', 'topic', 'All topics'], ['kind', 'kind', 'All kinds']]) {
    const count = {};
    for (const x of mine) count[x[field]] = (count[x[field]] || 0) + 1;
    $(`#${id}`).replaceChildren(h('option', { value: '' }, all), ...Object.keys(count).sort().map(v => h('option', { value: v }, `${v} (${count[v]})`)));
    $(`#${id}`).value = params.get(id) in count ? params.get(id) : '';
  }
  $('#q').value = params.get('q') || '';
  $('#only').checked = params.has('only');
  drawLibrary(true);
  lastLibrary = location.hash.startsWith('#library/') ? location.hash : `#library/${who}`;
}

// ---- One resource
function openItem(id, params) {
  if (params.get('as') in TYPES) who = params.get('as');
  document.documentElement.dataset.who = who;
  $('#to-library').href = `#library/${who}`;
  if (!lastLibrary.startsWith(`#library/${who}`)) lastLibrary = `#library/${who}`;
  const x = items.find(e => e.id === id), box = $('#view-item'), back = h('p', { class: 'back' }, h('a', { href: lastLibrary }, 'Back to your library'));
  if (!x || !maySee(x, who)) {
    box.replaceChildren(h('div', { class: 'band' }, h('div', { class: 'hello' }, back, h('h1', { tabindex: '-1' }, 'This Page Is Not in Your Library'), h('p', { class: 'lead' }, 'If you expected something here, your contact at CDI would be glad to help.'))),
      h('div', { class: 'sheet' }, h('p', null, `You are signed in as ${TYPES[who].person}.`),
        h('p', { class: 'aside' }, h('b', null, 'What this shows: '), 'somebody forwarded a link that is meant for other partners. The library does not open it, and it does not give away the title either.')));
    return 'Not in Your Library';
  }
  const says = h('p', { class: 'says', role: 'status' });
  const others = items.filter(e => e !== x && maySee(e, who) && e.topic === x.topic).slice(0, 3);
  const web = /^https?:\/\//.test(x.url || x.file || '');
  box.replaceChildren(
    h('div', { class: 'band' }, h('div', { class: 'hello' }, back, h('h1', { tabindex: '-1' }, x.title), h('p', { class: 'lead' }, x.text))),
    h('div', { class: 'sheet' },
      h('dl', null,
        h('div', null, h('dt', null, 'Kind'), h('dd', null, x.kind)),
        h('div', null, h('dt', null, 'Topic'), h('dd', null, x.topic)),
        h('div', null, h('dt', null, 'Where'), h('dd', null, !own(x) ? 'Public page on constructivedialogue.org' : x.added ? 'Added by you in the staff view' : 'Partner material, an invented example')),
        x.until && h('div', null, h('dt', null, 'Last day'), h('dd', null, longDate(x.until)))),
      h('p', { class: 'buttons' }, web
        ? h('a', { class: 'button', href: x.url || x.file, rel: 'noopener' }, own(x) ? 'Open the Page' : 'Open on constructivedialogue.org')
        : h('button', { type: 'button', onclick: () => { says.textContent = `In the real library, the server would check your access once more and then hand out ${x.file}. In this demonstration the file does not exist.`; } }, `Download ${x.file}`)),
      says,
      others.length > 0 && h('section', { class: 'also' }, h('h2', null, 'More on This Topic'), h('ul', { class: 'rows' }, others.map(row)))));
  return x.title;
}

// ---- The staff view
const field = n => $(`#f-${n}`);
const ticked = () => $$('#ticks input:checked').map(e => e.value);
function count() { $('#left').textContent = `${140 - field('text').value.length} left.`; }
function fill(x) {
  editing = x || null;
  $('#edit-title').textContent = x ? 'Edit This Resource' : 'Add a Resource';
  $('#save').textContent = x ? 'Save the Changes' : 'Add to the Library';
  for (const n of ['title', 'text']) field(n).value = x ? x[n] : '';
  field('kind').value = x ? x.kind : 'Guide';
  field('topic').value = x ? x.topic : 'Teaching';
  field('file').value = x ? x.url || x.file : '';
  field('until').value = x && x.until || '';
  for (const e of $$('#ticks input')) e.checked = !!x && x.who.includes(e.value);
  clearErrors();
  count();
}
function clearErrors() {
  $('#wrong').hidden = true;
  for (const e of $$('.err')) e.textContent = '';
  for (const e of $$('#edit [aria-invalid]')) e.removeAttribute('aria-invalid');
}
function check() {
  const wrong = [], bad = (n, text, el = field(n)) => { wrong.push([el, text]); $(`#e-${n}`).textContent = text; if (n !== 'who') el.setAttribute('aria-invalid', 'true'); };
  clearErrors();
  if (!field('title').value.trim()) bad('title', 'A title is missing.');
  if (!field('text').value.trim()) bad('text', 'A summary is missing.');
  const file = field('file').value.trim();
  if (!file) bad('file', 'A web address or a file name is missing.');
  else if (!/^https?:\/\/[^\s.]+\.\S+$/.test(file) && !/^[^\s/\\]+\.[a-z0-9]{2,5}$/i.test(file)) bad('file', 'This is neither a full web address nor a file name such as handbook.pdf.');
  if (!ticked().length) bad('who', 'Nobody is ticked yet. Please tick at least one partner type.', $('#ticks input'));
  if (wrong.length) {
    const box = $('#wrong');
    box.replaceChildren(h('h3', null, `Not saved yet: ${many(wrong.length, 'point is', 'points are')} open`), h('ul', null, wrong.map(([el, text]) => h('li', null, h('a', { href: `#${el.id}`, onclick: e => { e.preventDefault(); el.focus(); } }, text)))));
    box.hidden = false;
    box.focus();
  }
  return !wrong.length;
}
function save(e) {
  e.preventDefault();
  $('#done').replaceChildren();
  if (!check()) return;
  const file = field('file').value.trim(), web = /^https?:/.test(file);
  const data = { title: field('title').value.trim(), text: field('text').value.trim(), kind: field('kind').value, topic: field('topic').value, who: ticked(), until: field('until').value || undefined };
  const before = items, old = editing;
  if (old) items = items.map(x => x === old ? { ...old, ...data, ...(old.url ? { url: file } : { file }) } : x);
  else items = [{ id: `added-${Date.now()}`, added: true, ...data, ...(web ? { url: file } : { file }) }, ...items];
  const x = old ? items.find(y => y.id === old.id) : items[0], gone = x.until && x.until < now();
  fill();
  drawMatrix(!old);
  drawDoors();
  const undo = h('button', { type: 'button', class: 'plainly', onclick: () => { items = before; drawMatrix(); drawDoors(); $('#done').replaceChildren(h('p', null, 'Taken back. The library is as it was.')); $('#edit-title').focus(); } }, 'Undo');
  $('#done').replaceChildren(h('p', null, h('b', null, `“${x.title}” is ${old ? 'changed' : 'in the library'}.`), gone ? ' Its last day has passed, so no partner sees it.' : ` Visible now for ${list(x.who.map(w => TYPES[w].all))}.`),
    h('p', { class: 'buttons' }, !gone && x.who.map(w => h('a', { href: `#library/${w}` }, `See it as ${w === 'leaders' ? 'the Leadership Cohort' : `a ${TYPES[w].name}`}`)), undo));
}
let whole = false;
function drawMatrix(top) {
  if (top) { whole = false; $('#t-find').value = ''; }
  const { hits } = search(items, $('#t-find').value), part = whole ? hits : hits.slice(0, 12), rest = hits.length - part.length;
  $('#matrix').replaceChildren(h('caption', { class: 'sr' }, 'Resources and the partner types that may see them'),
    h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Resource'), Object.entries(TYPES).map(([key, t]) => h('th', { scope: 'col', 'data-who': key }, t.name)), h('th', { scope: 'col' }, h('span', { class: 'sr' }, 'Edit')))),
    h('tbody', null, part.map(x => h('tr', null, h('th', { scope: 'row' }, x.title, x.until && h('span', null, x.until < now() ? 'Its last day has passed' : `Until ${longDate(x.until)}`)),
      Object.keys(TYPES).map(key => h('td', { 'data-who': key }, x.who.includes(key) ? h('span', { class: 'yes' }, h('span', { class: 'sr' }, 'Yes')) : h('span', { class: 'sr' }, 'No'))),
      h('td', null, h('button', { type: 'button', class: 'plainly', 'aria-label': `Edit ${x.title}`, onclick: () => { $('#done').replaceChildren(); fill(x); $('#edit-title').focus(); $('#edit').scrollIntoView({ block: 'start' }); } }, 'Edit'))))));
  $('#t-more').replaceChildren(!hits.length ? 'No line fits.' : rest > 0 ? h('button', { type: 'button', class: 'more', onclick: () => { whole = true; drawMatrix(); $$('#matrix tbody tr')[12]?.querySelector('button').focus(); } }, `Show all ${hits.length}`) : '');
}

// ---- Which part is open
const TITLES = { start: 'Sign In', library: 'Your Library', staff: 'Staff View' };
function route() {
  const [path, query = ''] = location.hash.slice(1).split('?'), [name, id] = path.split('/'), params = new URLSearchParams(query);
  const view = name === 'item' || name in TITLES ? name : 'start';
  if (name && name !== view) return;                               // the skip link and links inside a page
  let title = TITLES[view];
  if (view === 'library') openLibrary(id, params);
  if (view === 'item') title = openItem(id, params);
  if (view === 'staff') { document.documentElement.dataset.who = 'staff'; drawMatrix(); count(); }
  if (view === 'start') { document.documentElement.dataset.who = 'campus'; drawDoors(); }
  for (const v of $$('main > .view')) v.hidden = v.id !== `view-${view}`;
  for (const a of $$('.top nav a')) {
    const here = a.hash.slice(1).split('/')[0] === (view === 'item' ? 'library' : view);
    if (here) a.setAttribute('aria-current', view === 'item' ? 'true' : 'page'); else a.removeAttribute('aria-current');
  }
  document.title = `${title} | Partner Library, a Demonstration by Ahzi`;
  if (!first) { scrollTo(0, 0); $(`#view-${view} h1`).focus({ preventScroll: true }); }
  first = false;
}

let wait;
$('#find').addEventListener('submit', e => { e.preventDefault(); clearTimeout(wait); drawLibrary(); });
$('#q').addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(drawLibrary, 250); });
for (const id of ['topic', 'kind', 'only']) $(`#${id}`).addEventListener('change', () => drawLibrary());
$('#clear').addEventListener('click', () => { $('#q').value = $('#topic').value = $('#kind').value = ''; $('#only').checked = false; drawLibrary(); $('#q').focus(); });
$('#edit').addEventListener('submit', save);
$('#reset').addEventListener('click', () => { fill(); $('#done').replaceChildren(); field('title').focus(); });
field('text').addEventListener('input', count);
$('#t-find').addEventListener('input', () => drawMatrix());
$('.skip').addEventListener('click', e => { e.preventDefault(); $('main > .view:not([hidden]) h1').focus(); });

try {
  const answer = await fetch('data.json');
  if (!answer.ok) throw new Error(answer.status);
  items = (await answer.json()).items;
  $('#ticks').replaceChildren(...Object.entries(TYPES).map(([key, t]) => h('label', null, h('input', { type: 'checkbox', value: key, id: `w-${key}` }), ` ${t.name}`)));
  for (const n of ['kind', 'topic']) field(n).replaceChildren(...[...new Set(items.map(x => x[n]))].sort().map(v => h('option', null, v)));
  $('#n-public').textContent = items.filter(x => !own(x)).length;
  fill();
  addEventListener('hashchange', route);
  route();
} catch {
  $('#view-start').replaceChildren(h('div', { class: 'intro' }, h('h1', { tabindex: '-1' }, 'Not Loaded'), h('p', { class: 'lead' }, 'The data of this demonstration did not load. Please reload the page.')));
}
