// View one: the search bar, three groups of results, and the pages behind the results.
import { $, $$, h, many, goTo, readDate, addDays, today, times, longDate, month, clock, lastCopy, weekday, hoursText, openNow, cover } from './shared.js';
import { systems, LIMIT, prepare, understand, askCatalog, askCalendar, askWebsite, inTime } from './sources.js';

const FIRST = 5;
const GROUPS = {
  catalog: { name: 'Catalog', things: ['title', 'titles'] },
  events: { name: 'Events', things: ['event', 'events'] },
  website: { name: 'Website', things: ['page', 'pages'] }
};
let run = 0, shown = '', last = '#search', opened = null, state = {}, onlySigns = false, pressed = false;
const narrow = () => matchMedia('(max-width: 63.99em)').matches;

// ---- One result of each kind
const idOf = b => b.key.slice(0, 8);
const formats = b => Object.values(b.itemList).map(i => i.name).join(', ');
const ages = a => a.includes('All Ages') ? 'For all ages' : `For ${a.join(' and ').toLowerCase()}`;
const remember = e => { opened = e.currentTarget; };
const link = (href, text) => h('h3', null, h('a', { href, onclick: remember }, text));

const DRAW = {
  catalog: (b, place) => h('li', { class: 'hit book' }, h('span', { class: 'cover', html: cover(b.title) }), h('div', null,
    link(`#book/${idOf(b)}`, b.title), b.author && h('p', null, `by ${b.author}`), h('p', null, formats(b)),
    place && h('p', null, `On the shelf at ${place}`))),
  events: e => {
    const a = readDate(e.eventStart);
    return h('li', { class: 'hit event' }, h('p', { class: 'day', 'aria-hidden': 'true' }, h('span', null, month(a)), h('b', null, a.getDate())), h('div', null,
      link(`#event/${e.eventId}`, e.title), h('p', null, `${+addDays(a, 0) === +today() ? 'Today' : longDate(a)}, `, h('span', { class: 'nb' }, times(a, readDate(e.eventEnd)))),
      h('p', null, `${e.locationName}. ${ages(e.ages)}.`)));
  },
  website: p => h('li', { class: 'hit' }, link(`#page/${p.id}`, p.title), h('p', null, p.excerpt))
};

// ---- Groups
const group = k => $(`#g-${k}`);
function fill(k, count, ...body) {
  const g = group(k);
  g.removeAttribute('aria-busy');
  $('.count', g).textContent = count;
  $('.body', g).replaceChildren(...body.flat(3).filter(Boolean));
}
function list(k, items, count, place, note, next) {
  const all = state.in === k, more = GROUPS[k].things[1], says = note && h('p', { class: 'says' }, note);
  if (!items.length) return fill(k, count, says, nothing(k, next));
  const draw = open => fill(k, count, says, h('ol', null, (open ? items : items.slice(0, FIRST)).map(i => DRAW[k](i, place))),
    items.length > FIRST && !all && h('p', null, h('button', { type: 'button', class: 'second', onclick: () => {
      draw(!open);
      (open ? $('.body button', group(k)) : $$('.hit a', group(k))[FIRST]).focus({ preventScroll: true });
      if (open) goTo(group(k));
    } }, open ? 'Show only the first five' : `Show all ${items.length} ${more}`)));
  draw(all);
}
const filtered = () => state.branch || state.age || state.days;
function nothing(k, next) {
  return [h('p', { class: 'none' }, `No ${GROUPS[k].things[1]}${state.q ? ` for “${state.q}”` : ''}${filtered() ? ' with these filters' : ''}.`),
    next && [h('p', null, `The next one is on ${longDate(readDate(next.eventStart))}.`), h('p', null, h('button', { type: 'button', class: 'second', onclick: () => { $('#days').value = ''; again(); $('#h-events').focus({ preventScroll: true }); } }, 'Show any date'))]];
}

// ---- A search
async function search(typed) {
  const me = ++run, s = state, mine = () => me === run, asked = k => s.in === 'all' || s.in === k;
  const f = { branch: s.branch, age: s.age, days: s.days }, found = {};
  shown = key();
  $('#groups').className = `groups${s.in === 'all' ? '' : ' one'}`;
  for (const k in GROUPS) {
    group(k).hidden = !asked(k);
    if (asked(k)) waiting(k);
    else group(k).removeAttribute('aria-busy');
  }
  $('#note').replaceChildren();
  $('#line').textContent = s.q ? `Searching for “${s.q}”.` : '';
  if (typed) showAnswers();
  let plan, place;
  try {
    plan = await understand(s.q, s.exact);
    place = s.branch && (await prepare()).branches.find(b => b.id === +s.branch)?.name;
  } catch { return mine() && failed(); }
  if (!mine()) return;
  explain(plan);

  const line = () => {
    if (!mine() || !(s.q || filtered() || s.in !== 'all' || found.catalog?.silent)) return;
    const n = Object.values(found).reduce((sum, x) => sum + (x.n || 0), 0), open = asked('catalog') && !found.catalog;
    $('#line').replaceChildren(...Object.keys(GROUPS).filter(k => found[k] && !found[k].silent).flatMap(k => {
      const t = `${GROUPS[k].name}: ${found[k].n} found`, more = `${found[k].copy ? ' in the saved copy' : ''}. `;
      return [found[k].n && s.in === 'all' ? h('a', { href: key(), onclick: e => { e.preventDefault(); goTo(group(k)); $('h2', group(k)).focus({ preventScroll: true }); } }, t) : t, more];
    }), [
      open && 'The catalog is still answering.',
      found.catalog?.silent && 'The catalog did not answer.',
      s.q && !n && !open && !found.catalog?.silent && 'Please check the spelling, or try another word.'
    ].filter(Boolean).join(' '));
  };
  const count = (n, k, first) => s.q || filtered() ? `${n} found` : `${many(n, ...GROUPS[k].things)}, ${first}`;

  const pages = async () => {
    const items = await askWebsite(plan, f);
    if (!mine()) return;
    found.website = { n: items.length };
    list('website', items, count(items.length, 'website', 'often opened ones first'));
  };
  const events = async () => {
    const a = await askCalendar(plan, f), n = a.data.total, copy = systems.calendar === 'silent';
    if (!mine()) return;
    found.events = { n, copy };
    list('events', a.data.entries, count(n, 'events', 'the next ones first'), null, copy && `The calendar is not answering right now. These events are from the copy saved at ${clock(lastCopy())}.`, a.extra.next);
  };
  const catalog = async () => {
    const slow = setTimeout(() => { if (mine()) $('.wait p', group('catalog')).textContent = 'The catalog takes longer than usual. We wait up to 4 seconds.'; }, 1600);
    const a = await inTime(askCatalog(plan, f), LIMIT);
    clearTimeout(slow);
    if (!mine()) return;
    if (a) {
      const n = a.result.totalResults;
      found.catalog = { n };
      list('catalog', a.result.items, count(n, 'catalog', 'new ones first'), place, s.in === 'catalog' && 'On a real site this choice opens the catalog itself with your words.');
    } else {
      found.catalog = { silent: true };
      const words = plan.words.length ? `?q=${encodeURIComponent(plan.instead || s.q)}` : '';
      fill('catalog', 'No answer', h('div', { class: 'silent' },
        h('p', null, 'The catalog did not answer within 4 seconds.', s.in === 'all' && [h('span', { class: 'stacked' }, ' The events and pages below are complete.'), h('span', { class: 'beside' }, ' The events and pages beside it are complete.')]),
        h('p', { class: 'buttons' }, h('button', { type: 'button', onclick: () => {
          delete found.catalog;
          waiting('catalog');
          $('#h-catalog').focus({ preventScroll: true });
          line();
          catalog().then(line);
        } }, 'Try again'), h('a', { class: 'second', href: `#catalog${words}`, onclick: remember }, plan.words.length ? 'Open the catalog with the same words' : 'Open the catalog'))));
    }
  };
  await Promise.all([                                         // all three are asked at the same moment
    Promise.all([asked('website') && pages(), asked('events') && events()]).then(line),
    asked('catalog') && catalog().then(line)
  ]);
}
function waiting(k) {
  fill(k, '', h('div', { class: 'wait' }, h('p', null, k === 'catalog' ? 'The catalog is still answering.' : 'One moment.'), k === 'catalog' && h('div', { class: 'time' }, h('span'))));
  group(k).setAttribute('aria-busy', 'true');
}
// After a search the answers must be on the screen, together with the search bar if there is room.
function showAnswers() {
  const top = $('#answer').getBoundingClientRect().top;
  if (narrow()) { if (top > innerHeight * 0.5 || top < 0) goTo($('.narrow')); }
  else if (top > innerHeight * 0.6 || top < 0) goTo($('#ask'));
}

// Says what was searched, when that is not what was typed.
function explain(plan) {
  const note = $('#note'), q = state.q;
  if (onlySigns) note.append('Please use letters or numbers. ');
  if (!q && state.in === 'all' && !filtered()) note.append(pressed && !onlySigns ? 'The field is empty. ' : '', 'Here are new titles, the next events and pages that many people open.');
  else if (plan.instead) note.append(`Nothing found for “${q}”. Showing results for “${plan.instead}”. `, h('a', { href: address({ ...state, exact: true }) }, `Search only for “${q}”`));
  else if (plan.any) note.append(`Nothing has all the words of “${q}”. Showing results with some of them.`);
  else if (q && state.exact) note.append(`Searching only for “${q}”. `, h('a', { href: address({ ...state, exact: false }) }, 'Search with other spellings too'));
  pressed = false;
}
function failed() {
  $('#line').textContent = 'The data of this demonstration did not load. Please reload the page.';
  for (const k in GROUPS) fill(k, '', h('p', { class: 'none' }, 'Not loaded.'));
}

// ---- The address holds the search, so a search can be sent to somebody else.
function address(s) {
  const p = new URLSearchParams();
  if (s.q) p.set('q', s.q);
  for (const k of ['branch', 'age', 'days']) if (s[k]) p.set(k, s[k]);
  if (s.in !== 'all') p.set('in', s.in);
  if (s.exact) p.set('exact', '1');
  for (const k in systems) if (systems[k] !== 'normal') p.set(k, systems[k]);
  const t = p.toString();
  return t ? `#search?${t}` : '#search';
}
const key = () => address(state);
const clean = q => {
  q = q.replace(/\s+/g, ' ').trim().slice(0, 120);
  onlySigns = !!q && !/[a-z0-9]/i.test(q.normalize('NFD'));
  return onlySigns ? '' : q;
};
const radio = (name, value) => { const r = $(`input[name="${name}"][value="${value}"]`); if (r) r.checked = true; return !!r; };

function fromPage(exact) {
  state = { q: clean($('#q').value), in: $('input[name="in"]:checked').value, branch: $('#branch').value, age: $('#age').value, days: $('#days').value, exact: !!exact };
}
// A filter or a switch was changed: same words, new answers.
function again() {
  fromPage(state.exact && $('#q').value.trim() === state.q);
  last = key();
  history.replaceState(null, '', last);
  search();
}

export function openSearch(params) {
  const get = k => params.get(k) || '';
  for (const k in systems) if (params.has(k) && radio(k, get(k))) systems[k] = get(k);
  const early = !shown && !get('q') && $('#q').value;         // typed before the data was here
  if (!early) $('#q').value = get('q').slice(0, 120);
  if (!radio('in', get('in') || 'all')) radio('in', 'all');
  for (const k of ['branch', 'age', 'days']) { $(`#${k}`).value = get(k); if ($(`#${k}`).selectedIndex < 0) $(`#${k}`).value = ''; }
  fromPage(params.has('exact'));
  if (early) state.q = '';
  last = location.hash || '#search';
  if (shown === key()) {                                      // back from a result: everything is still here
    if (opened?.isConnected) opened.focus();
    return true;
  }
  search(!!location.hash.split('?')[1]);
}

export async function startSearch() {
  for (const k in GROUPS) waiting(k);
  const fold = () => { for (const d of $$('#view-search details')) d.open = !narrow(); };
  fold();
  matchMedia('(max-width: 63.99em)').addEventListener('change', fold);
  $('#ask').addEventListener('submit', e => {
    e.preventDefault();
    pressed = true;
    fromPage();
    last = key();
    if (location.hash !== last) history.pushState(null, '', last);
    search(true);
  });
  for (const r of $$('input[name="in"]')) r.addEventListener('change', again);
  for (const k of ['branch', 'age', 'days']) $(`#${k}`).addEventListener('change', again);
  $('#clear').addEventListener('click', () => { for (const k of ['branch', 'age', 'days']) $(`#${k}`).value = ''; again(); });
  for (const k in systems) for (const r of $$(`input[name="${k}"]`)) r.addEventListener('change', () => {
    systems[k] = r.value;
    again();
    if (narrow()) goTo($(k === 'catalog' ? '#answer' : '#g-events'));
    else showAnswers();
  });
  const { branches } = await prepare();                       // from here on the data is needed
  $('#branch').append(...branches.map(b => h('option', { value: b.id }, b.name)));
}

// ---- The pages behind the results
const back = () => h('p', { class: 'back' }, h('a', { href: last }, last === '#search' ? 'Go to the search' : 'Back to the results'));
const facts = pairs => h('dl', null, pairs.filter(p => p[1]).map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b))));
const title = t => h('h1', { tabindex: '-1' }, t);

export async function openItem(kind, id, params) {
  const { books, events, pages, branches } = await prepare(), box = $('#view-item');
  const names = ids => ids.map(i => branches.find(b => b.id === i).name).join(', ');
  const show = (cls, ...kids) => { box.className = `view item ${cls}`; box.replaceChildren(h('div', null, back(), ...kids.flat().filter(Boolean))); };
  const missing = () => show('website', title('This Page Does Not Exist'), h('p', { class: 'lead' }, 'The address may have a typing mistake. The search bar finds everything that is here.'));

  if (kind === 'book') {
    const b = books.find(r => idOf(r.data) === id)?.data;
    if (!b) return missing();
    show('catalog', h('div', { class: 'two' }, h('span', { class: 'cover', html: cover(b.title) }), h('div', null, title(b.title), b.author && h('p', { class: 'lead' }, `by ${b.author}`), h('p', null, b.summary),
      facts([['Available as', formats(b)], ['On the shelf at', names(b.extra.branches)], ['For', b.extra.ages.join(', ')], ['Subjects', b.extra.subjects.join(', ')]]))));
  } else if (kind === 'event') {
    const e = events.find(r => r.data.eventId === +id)?.data;
    if (!e) return missing();
    const a = readDate(e.eventStart);
    show('events', title(e.title), e.subTitle && h('p', { class: 'lead' }, e.subTitle), h('p', null, e.shortDescription),
      facts([['Day', longDate(a)], ['Time', times(a, readDate(e.eventEnd))], ['Place', `${e.locationName}, ${e.roomName}`], ['For', e.ages.join(', ')], ['Sign up', e.registration ? 'Please sign up at any desk.' : 'Not needed. Just come.']]));
  } else if (kind === 'page') {
    const p = pages.find(r => r.data.id === +id)?.data;
    if (!p) return missing();
    const mine = p.id === 24 ? branches : branches.filter(b => p.extra.branch === b.id && p.extra.words.includes('branch'));
    show('website', title(p.title), h('p', { class: 'lead' }, p.excerpt), p.extra.text.map(t => h('p', null, t)), mine.length > 1 ? h('div', { class: 'weeks' }, mine.map(b => h('section', null, h('h2', null, b.name), hours(b)))) : mine.map(hours),
      p.extra.more.length && [h('h2', null, 'More on This Website'), h('ul', { class: 'more' }, p.extra.more.map(i => { const q = pages.find(r => r.data.id === i).data; return h('li', null, h('a', { href: `#page/${i}` }, q.title)); }))]);
  } else if (kind === 'catalog') {
    const q = clean(params.get('q') || ''), plan = await understand(q), a = await askCatalog(plan, {}, true);
    const field = h('input', { id: 'cq', type: 'search', maxlength: 120, autocomplete: 'off', value: q });
    show('catalog', title('The Catalog'), h('p', { class: 'lead' }, 'This page stands in for the catalog itself. It has the same banner, and your words came along.'),
      h('form', { role: 'search', 'aria-label': 'Catalog', onsubmit: e => { e.preventDefault(); location.hash = `#catalog?q=${encodeURIComponent(field.value.trim())}`; } }, h('label', { for: 'cq' }, 'Search the catalog'), h('div', { class: 'bar' }, field, h('button', { type: 'submit' }, 'Search'))),
      h('h2', null, h('span', { role: 'status' }, `${many(a.result.totalResults, 'title', 'titles')}${q ? ` for “${plan.instead || q}”` : ', new ones first'}`)),
      h('ol', { class: 'wide' }, a.result.items.map(b => DRAW.catalog(b))));
  } else if (kind === 'calendar') {
    const a = await askCalendar({ words: [] }, {});
    show('events', title('The Calendar'), h('p', { class: 'lead' }, 'This page stands in for the event calendar itself. It has the same banner as the website.'),
      h('h2', null, `${many(a.data.total, 'event', 'events')}, the next ones first`), h('ol', { class: 'wide' }, a.data.entries.map(e => DRAW.events(e))));
  } else return missing();
}

const hours = b => {
  const now = (new Date().getDay() + 6) % 7;
  return h('div', { class: 'week' }, h('p', null, h('b', null, `${openNow(b)}.`)), h('table', { 'aria-label': `Opening hours, ${b.name}` },
    h('tbody', null, b.hours.map((s, d) => h('tr', { class: d === now ? 'now' : null }, h('th', { scope: 'row' }, weekday(d), d === now && ' (today)'), h('td', null, hoursText(s)))))));
};
