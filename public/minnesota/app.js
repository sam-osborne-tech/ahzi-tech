// Draws the four views from data/data.json and data/sources.json.
// The address holds every choice, so a copied link opens the same view.
// The sentences above the charts come from rules.js.
import * as rules from './rules.js';

const { STATE, PAIRS, percent, whole, list } = rules;
const RACE = 'Race and Ethnicity', SETS = [...PAIRS, RACE], VIEWS = ['community', 'compare', 'groups', 'sources'];
const WITH_GROUPS = ['reading', 'college'];
// The scale of the charts, in percent. No figure for all students goes above 80, and no group above 90.
const TOP = 80, TOP_GROUPS = 90;
const BRIEF = {
  early: ['Children ages 3 and 4 in school', 'Ages 3 and 4 in School'],
  reading: ['Graduates proficient in reading', 'Proficient in Reading'],
  college: ['Graduates in college the next fall', 'In College the Next Fall'],
};
// Why a place on a chart is empty: the word on the chart, the reason for one figure, and the note below the chart.
const EMPTY = {
  hidden: { word: 'Hidden', why: 'The state hides this figure, because the count is too small to report.', note: 'Hidden: the state hides a figure when the count is too small to report.' },
  held: { word: 'Held Back', why: 'We hold this figure back, because it would give away a hidden number.', note: 'Held Back: we hold a figure back when it would give away a hidden number.' },
  none: { word: 'No Figure', why: 'The state has no figure for this group.', note: 'No Figure: the state has no figure for this group and class.' },
};

let book, sources, now;
const opened = new Set(), drawn = new Map();
const main = document.getElementById('main'), still = matchMedia('(prefers-reduced-motion: reduce)');

// ------------------------------------------------------------ small helpers

function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [name, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (name.startsWith('on')) e.addEventListener(name.slice(2), value);
    else if (name === 'vars') for (const [k, v] of Object.entries(value)) e.style.setProperty(`--${k}`, v);
    else e.setAttribute(name, value === true ? '' : value);
  }
  e.append(...kids.flat(9).filter((kid) => kid != null && kid !== false));
  return e;
}
const at = (indicator, place, group, year) => book.at(indicator, place, group, year);
const name = (place) => book.name(place);
const districts = () => book.data.places.filter((place) => place.id !== STATE);
const span = (indicator, year) => indicator === 'early' ? year : `Class of ${year}`;
const slug = (set) => set.toLowerCase().replaceAll(' ', '-');
const short = (year) => year.replace(' to ', '-');
const longDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
const groupName = (id) => book.groups.get(id).name.replace('Two or more races', 'Two or More Races');

// The publisher's own page for one figure.
function origin(indicator, place, group, year) {
  const info = book.indicators.get(indicator), where = book.places.get(place), { code } = book.groups.get(group);
  return info.link.replace('{stateId}', where.stateId).replace('{type}', where.type).replace('{censusId}', where.censusId)
    .replace('{year}', info.linkYears[info.years.indexOf(year)]).replace('{group}', code ? `__categories--${code}` : '');
}

// ------------------------------------------------------------ the address

function read() {
  const q = new URLSearchParams(location.search), one = (key, allowed, other) => allowed.includes(q.get(key)) ? q.get(key) : other;
  const members = book.data.members.map((member) => member.id), all = districts().map((place) => place.id);
  const year = (key, indicator, other) => book.years(indicator).find((y) => short(y) === q.get(key)) || other;
  const view = one('view', VIEWS, 'community'), home = one('community', members, null);
  const s = { view, home, community: home || members[0] }, own = book.members.get(s.community).places;
  if (view === 'community') {
    s.years = Object.fromEntries(book.data.indicators.map(({ id }) => [id, year(id, id, book.newest(id, own))]));
  } else if (view === 'compare') {
    s.indicator = one('indicator', book.data.indicators.map((info) => info.id), 'college');
    s.year = year('class', s.indicator, s.indicator === 'reading' ? book.newest('reading', STATE) : book.years(s.indicator).at(-1));
    s.places = q.has('places') ? all.filter((id) => q.get('places').split(',').includes(id)) : all;
  } else if (view === 'groups') {
    s.indicator = one('indicator', WITH_GROUPS, 'college');
    s.place = one('place', [STATE, ...all], own[0]);
    s.set = SETS.find((set) => slug(set) === q.get('by')) || SETS[0];
    s.year = year('class', s.indicator, book.newest(s.indicator, s.place));
  }
  return s;
}

function address(s) {
  const q = [];
  if (s.view !== 'community') q.push(`view=${s.view}`);
  if (s.home) q.push(`community=${s.home}`);
  if (s.view === 'community' && s.years) {
    const own = book.members.get(s.home || s.community).places;
    for (const [id, year] of Object.entries(s.years)) if (year !== book.newest(id, own)) q.push(`${id}=${short(year)}`);
  }
  if (s.place) q.push(`place=${s.place}`);
  if (s.indicator) q.push(`indicator=${s.indicator}`);
  if (s.set) q.push(`by=${slug(s.set)}`);
  if (s.year) q.push(`class=${short(s.year)}`);
  if (s.places && s.places.length < districts().length) q.push(`places=${s.places.join(',')}`);
  return `?${q.join('&')}`;
}

function go(url, { push = false, focus = null } = {}) {
  history[push ? 'pushState' : 'replaceState'](null, '', url);
  show(focus);
}
const change = (changes, focus) => go(address({ ...now, ...changes }), { focus });

// ------------------------------------------------------------ shapes

// Every filled shape runs from a to b on the scale of its chart. When a choice changes, it moves there from where it was.
function shape(kind, key, a, b) {
  const e = h('i', { class: kind, 'data-key': `${key}|${kind}` });
  e.goal = [a, b];
  return e;
}
const put = (e, [a, b]) => { e.style.setProperty('--a', a); e.style.setProperty('--b', b); };

let finish;
function draw() {
  const shapes = [...main.querySelectorAll('[data-key]')], end = () => shapes.forEach((e) => put(e, e.goal));
  for (const e of shapes) {
    put(e, still.matches ? e.goal : drawn.get(e.dataset.key) || [0, 0]);
    drawn.set(e.dataset.key, e.goal);
  }
  finish = end;
  if (!still.matches) { requestAnimationFrame(() => requestAnimationFrame(end)); setTimeout(end, 200); }
}
// A print that starts before the shapes have moved still gets the whole chart.
addEventListener('beforeprint', () => finish?.());

const fill = (key, c, kind = '') => shape(`fill ${kind}${c.thin ? ' thin' : ''}`, key, 0, c.value);
// The number of a bar stands at its foot. When the bar is too short to hold it, the number stands after the end, and after
// Minnesota's mark if that is close by. "late" is for small screens only.
const number = (value, state) => h('b', { class: value < 17 ? 'out' : value < 26 ? 'late' : '', vars: { b: state > value && state < value + 20 ? state : value } }, percent(value));
// The number of a column stands inside it, or on top of it when the column is too low to hold it.
const low = (value, top) => h('b', value < top * .12 ? { class: 'out', vars: { b: value } } : {}, value.toFixed(1));
const zone = (key, c) => c.margin == null ? null : shape('zone', key, Math.max(0, rules.minus(c.value, c.margin)), rules.minus(c.value, -c.margin));

// ------------------------------------------------------------ parts that several views use

function options({ key, label, values, picked, onpick, row }) {
  return h('fieldset', { class: `options${row ? ' row' : ''}` }, h('legend', {}, label), h('div', { vars: { n: values.length } }, values.map(([value, text]) => {
    const id = `${key}-${slug(value)}`;
    return h('label', { for: id }, h('input', { type: 'radio', id, name: key, value, checked: value === picked, onchange: () => onpick(value, id) }), h('span', {}, text));
  })));
}
// On paper the choices are gone, so one line names them.
const classes = (s) => [h('p', { class: 'paper' }, `${book.indicators.get(s.indicator).name}, ${span(s.indicator, s.year)}`), options({
  key: 'class', label: s.indicator === 'early' ? 'Years' : 'Class', row: true, picked: s.year, onpick: (year, id) => change({ year }, id),
  values: book.years(s.indicator).map((year) => [year, year]),
})];

// Columns over time for one place. The bar across a column is Minnesota.
function columns({ key, indicator, place, group = 'all', top = TOP, picked, onpick }) {
  const slots = book.years(indicator).map((year) => {
    const c = at(indicator, place, group, year), state = place === STATE ? null : at(indicator, STATE, group, year), id = `${key}-${short(year)}`;
    const inside = [c.shown ? [fill(id, c), zone(id, c), state?.shown && shape('mark', id, state.value, state.value), low(c.value, top)] : h('em', {}, EMPTY[c.status].word)];
    const kids = [h('span', { class: 'water', 'aria-hidden': 'true' }, inside), h('span', { class: 'foot' }, year),
      h('span', { class: 'hidden' }, `: ${c.shown ? percent(c.value) : EMPTY[c.status].word}`)];
    const kind = `slot${c.thin ? ' thin' : ''}${c.shown ? '' : ' empty'}`;
    return onpick ? h('label', { class: kind, for: id }, h('input', { type: 'radio', name: key, id, value: year, checked: year === picked, onchange: () => onpick(year, id) }), kids)
      : h('li', { class: kind }, kids);
  });
  const props = { class: `columns ${onpick ? 'pick' : 'small'} of-${slots.length}`, vars: { top, n: slots.length } };
  return onpick ? h('fieldset', props, h('legend', { class: 'hidden' }, `${name(place)}: choose ${indicator === 'early' ? 'the years' : 'a class'} to see the counts`), slots)
    : h('ul', props, slots);
}

// What the picked column says, with the counts behind it and a link to the publisher's page.
function counts(indicator, c) {
  if (!c.shown) return EMPTY[c.status].why;
  const base = `${whole(c.count)} of ${whole(c.of)}`;
  if (indicator === 'early') return `${base} children, with a margin of error of ${rules.points(c.margin)}`;
  if (indicator === 'college') return `${base} graduates`;
  return `${base} graduates with a result${c.graduates == null ? '' : `. ${whole(c.of)} of ${whole(c.graduates)} graduates have one`}`;
}
function readout(indicator, place, year) {
  const line = (where) => {
    const c = at(indicator, where, 'all', year);
    return h('div', { class: where === STATE ? 'state' : '' }, h('dt', {}, name(where)), h('dd', {},
      h('b', {}, c.shown ? percent(c.value) : EMPTY[c.status].word), h('span', {}, `${counts(indicator, c)}. `.replace('..', '.'),
        h('a', { href: origin(indicator, where, 'all', year), 'aria-label': `Check ${name(where)}, ${span(indicator, year)}, at the source` }, 'Check at the Source'))));
  };
  return h('div', { class: 'read' }, h('p', {}, h('b', {}, span(indicator, year)), h('span', {}, ` Choose ${indicator === 'early' ? 'the other years' : 'another class'} above.`)), h('dl', {}, line(place), line(STATE)));
}

// Plain notes for what a chart shows. Each one appears only when the chart needs it.
function notes(indicator, { figures = [], meals = false, year = null } = {}) {
  const info = book.indicators.get(indicator), some = (test) => figures.some(test), lines = [];
  if (indicator === 'early') lines.push(['zone', 'The lighter band at the end of a bar is the margin of error. This is a survey: about 9 times in 10, the true share lies in the band. Releases share years, so the chart shows only two that do not.']);
  if (some((c) => c.thin)) lines.push(['thin', 'Striped: fewer than half of these graduates have a reading result. Read these figures with care.']);
  if (indicator === 'reading' && (!year || year === '2022')) lines.push([null, `Class of 2022: ${info.yearNotes[2022].replace('Few of these', 'Few')}`]);
  for (const [status, { note }] of Object.entries(EMPTY)) if (some((c) => c.status === status)) lines.push([null, note]);
  if (meals) lines.push([null, `Free/Reduced-Price Meals: ${sources.meals}`]);
  return lines.length ? h('ul', { class: 'notes' }, lines.map(([kind, text]) => h('li', { class: kind || '' }, text))) : null;
}

// One table and its CSV file, both made from the same rows.
function table({ id, caption, file, rows, head }) {
  const { indicator } = rows[0], info = book.indicators.get(indicator);
  const unit = indicator === 'early' ? 'Years' : 'Class', extra = { early: 'Margin of Error', reading: 'All Graduates' }[indicator];
  const last = (c) => indicator === 'early' ? c.margin.toFixed(1) : c.graduates, bodies = [];
  for (const row of rows) { const title = head(row), body = bodies.at(-1); if (body?.title === title) body.rows.push(row); else bodies.push({ title, rows: [row] }); }
  const line = ({ place, group, year }) => {
    const c = at(indicator, place, group, year), link = (text) => h('a', { href: origin(indicator, place, group, year), 'aria-label': `${text}, ${name(place)}, ${span(indicator, year)}: open the source` }, text);
    if (!c.shown) return h('tr', {}, h('th', { scope: 'row' }, year.replace(' to', '\u00a0to')), h('td', { colspan: extra ? 4 : 3, class: 'why' }, link(EMPTY[c.status].word), ` ${EMPTY[c.status].why}`));
    return h('tr', { class: c.thin ? 'thin' : '' }, h('th', { scope: 'row' }, year.replace(' to', '\u00a0to')), h('td', {}, link(percent(c.value)), c.thin && h('span', { class: 'hidden' }, ' (read with care)')),
      h('td', {}, whole(c.count)), h('td', {}, whole(c.of)), extra && h('td', {}, last(c) == null ? 'Held Back' : indicator === 'early' ? last(c) : whole(last(c))));
  };
  const note = (c, year) => [c.shown ? '' : EMPTY[c.status].why, c.thin && info.care, c.shown && indicator === 'reading' && c.graduates == null && 'The number of all graduates is held back, because it would give away a hidden number.', info.yearNotes?.[year]].filter(Boolean).join(' ');
  const sheet = () => [
    ['Indicator', 'Place', 'Student Group', unit, 'Percent', 'Count', 'Out Of', ...extra ? [extra] : [], 'Note', 'Source', 'Read On'],
    ...rows.map(({ place, group, year }) => {
      const c = at(indicator, place, group, year);
      return [info.name, name(place), groupName(group), year, ...c.shown ? [c.value.toFixed(1), c.count, c.of] : ['', '', ''], ...extra ? [c.shown ? last(c) ?? '' : ''] : [], note(c, year), origin(indicator, place, group, year), info.read];
    }),
  ].map((cells) => cells.map((cell) => /[",\n]/.test(cell) ? `"${String(cell).replaceAll('"', '""')}"` : cell).join(',')).join('\r\n');
  const save = () => {
    const link = h('a', { href: URL.createObjectURL(new Blob(['\ufeff', sheet(), '\r\n'], { type: 'text/csv;charset=utf-8' })), download: `${file}.csv` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  };
  return h('div', { class: 'take' },
    h('button', { type: 'button', class: 'save', id: `${id}-csv`, onclick: save }, 'Download the Table (CSV)'),
    h('details', { id, open: opened.has(id), ontoggle: (e) => opened[e.target.open ? 'add' : 'delete'](id) }, h('summary', {}, 'See the Table'),
      h('div', { class: 'roll' }, h('table', {}, h('caption', {}, caption),
        h('thead', {}, h('tr', {}, [unit, 'Percent', 'Count', 'Out Of', extra].filter(Boolean).map((text) => h('th', { scope: 'col' }, text)))),
        bodies.map((body) => h('tbody', {}, h('tr', { class: 'head' }, h('th', { colspan: extra ? 5 : 4, scope: 'rowgroup' }, body.title)), body.rows.map(line))))),
      h('p', {}, `Each percent opens the publisher’s own page for that figure.${indicator === 'early' ? ' The releases share years, so compare only 2015 to 2019 with 2020 to 2024.' : ''}${rows.some((row) => at(indicator, row.place, row.group, row.year).thin) ? ' Striped: fewer than half of these graduates have a reading result.' : ''}`)));
}

// One part of the page: the heading, the answer, and beside or below it what the numbers count.
const part = (id, title, side, ...body) => h('section', { class: 'part', id, 'aria-labelledby': `${id}-h` },
  h('h2', { id: `${id}-h`, tabindex: '-1' }, title), h('div', { class: 'body' }, body), h('div', { class: 'side' }, side));
function measure(info) {
  return [h('p', {}, `Counts ${info.count}, out of ${info.of}.`),
    h('p', {}, `Source: ${info.publisher.replace('State of Minnesota, SLEDS', 'State of Minnesota (SLEDS)')}. Read ${longDate(info.read)}. `, h('a', { href: `${address({ view: 'sources', home: now.home })}#${info.id}` }, 'How Old It Is and What It Cannot Say'))];
}

// ------------------------------------------------------------ view 1: one community

function community(s) {
  const member = book.members.get(s.community), { places } = member, title = list(places.map(name)), says = rules.overview(book, places);
  const list9 = h('ul', { id: 'members' }, book.data.members.map((m) => h('li', {}, h('a', { href: address({ view: 'community', home: m.id }), id: `m-${m.id}`, 'aria-current': m === member ? 'true' : null },
    h('b', {}, m.name), ' ', h('span', {}, list(m.places.map(name)))))));
  const more = h('button', { type: 'button', class: 'more', 'aria-expanded': 'false', 'aria-controls': 'members', onclick: () => more.setAttribute('aria-expanded', more.getAttribute('aria-expanded') !== 'true') }, 'Change Community');
  const stages = book.data.indicators.map((info) => {
    const year = book.newest(info.id, places);
    return h('div', { class: 'stage' }, h('p', {}, h('b', {}, info.stage), h('span', {}, `${BRIEF[info.id][0]}, `, h('span', { class: 'whole' }, span(info.id, year).replace('Class', 'class'))),
      h('a', { href: `${address(s)}#${info.id}`, 'aria-label': `See It Over Time: ${info.stage}` }, 'See It Over Time')),
      h('ul', { 'aria-label': info.stage, vars: { n: places.length + 1, top: TOP } }, [...places, STATE].map((place, i) => {
        const c = at(info.id, place, 'all', year), key = `stage-${info.id}-${place === STATE ? 'state' : i}`;
        return h('li', { class: place === STATE ? 'state' : '' }, h('span', { class: 'who' }, name(place)), h('span', { class: 'water' }, c.shown && fill(key, c), h('b', {}, c.shown ? percent(c.value) : EMPTY[c.status].word)));
      })));
  });
  return { title, says, nodes: [
    h('div', { class: 'shore' },
      h('nav', { class: 'land choose', 'aria-labelledby': 'choose' }, h('p', { class: 'ask', id: 'choose' }, 'Choose a Community'), more, list9),
      h('section', { class: 'lake', 'aria-labelledby': 'title' }, h('h1', { id: 'title', tabindex: '-1', class: places.length > 1 ? 'long' : '' }, title),
        h('p', { class: 'cover' }, h('a', { href: member.page }, member.name), ' ', member.note),
        h('p', { class: 'says' }, says), h('div', { class: 'stages' }, stages))),
    book.data.indicators.map((info) => {
      const { id } = info, pick = (year, focus) => change({ years: { ...s.years, [id]: year } }, focus);
      const all = [...places, STATE].flatMap((place) => info.years.map((year) => ({ indicator: id, place, group: 'all', year })));
      return part(id, info.name, [measure(info), h('p', { class: 'key paper' }, 'Minnesota'), h('p', { class: 'next' }, h('a', { href: address({ view: 'compare', home: s.home, indicator: id }) }, 'Compare Communities'),
          WITH_GROUPS.includes(id) && h('a', { href: address({ view: 'groups', home: s.home, place: places[0], indicator: id }) }, 'Open the Student Groups'))],
        h('div', { class: `panels of-${places.length}` }, places.map((place, i) => h('figure', { 'aria-label': `${info.name}: ${name(place)}` },
          places.length > 1 && h('h3', {}, name(place)), h('p', { class: 'says' }, rules.overTime(book, id, place)),
          columns({ key: `${id}-${i}`, indicator: id, place, picked: s.years[id], onpick: pick }), readout(id, place, s.years[id])))),
        notes(id, { figures: places.flatMap((place) => book.years(id).map((year) => at(id, place, 'all', year))) }),
        table({ id: `${id}-table`, caption: `${info.name}: ${list([...places, STATE].map(name))}`, file: `${id}-${places.join('-')}`, rows: all, head: (row) => name(row.place) }));
    }),
  ] };
}

// ------------------------------------------------------------ view 2: compare

const measures = (s, ids) => options({ key: 'indicator', label: 'Choose an Indicator', picked: s.indicator, values: ids.map((id) => [id, BRIEF[id][1]]), onpick: (indicator, id) => change({ indicator, year: null }, id) });
const pier = (props, land, water) => h('li', props, h('div', { class: 'land' }, land), h('div', { class: 'water' }, water));

function compare(s) {
  const info = book.indicators.get(s.indicator), state = at(info.id, STATE, 'all', s.year), says = rules.compareNow(book, info.id, s.places, s.year);
  const serves = (place) => list(book.data.members.filter((member) => member.places.includes(place)).map((member) => member.name));
  const pick = (places, focus) => change({ places: districts().map((place) => place.id).filter((id) => places.includes(id)) }, focus);
  const row = ({ id }) => {
    const on = s.places.includes(id), c = at(info.id, id, 'all', s.year), box = `place-${id}`;
    return pier({ class: `pier${on ? '' : ' off'}` }, h('label', { for: box }, h('input', { type: 'checkbox', id: box, checked: on, onchange: () => pick(on ? s.places.filter((p) => p !== id) : [...s.places, id], box) }),
      h('b', {}, name(id)), h('span', {}, !on ? '' : c.shown ? `${whole(c.count)} of ${whole(c.of)}` : EMPTY[c.status].word)),
    [on && c.shown && [fill(box, c), zone(box, c), h('b', {}, percent(c.value))], on && !c.shown ? h('em', {}, EMPTY[c.status].why) : state.shown && shape('mark', box, state.value, state.value)]);
  };
  const chosen = s.places.map((id) => at(info.id, id, 'all', s.year)), years = book.years(info.id);
  const over = s.places.length > 1 && part('time', 'The Same Communities Over Time', measure(info),
    h('p', { class: 'says' }, rules.compareTime(book, info.id, s.places)),
      h('ul', { class: 'many' }, s.places.map((id) => h('li', {}, h('h3', {}, name(id)), h('p', {}, serves(id)), columns({ key: `time-${id}`, indicator: info.id, place: id })))),
      h('p', { class: 'key' }, 'Minnesota'), notes(info.id, { figures: s.places.flatMap((id) => years.map((year) => at(info.id, id, 'all', year))) }),
      table({ id: 'time-table', caption: `${info.name}, by Community and ${info.id === 'early' ? 'Years' : 'Class'}`, file: `${info.id}-over-time`, head: (r) => name(r.place),
        rows: [...s.places, STATE].flatMap((place) => info.years.map((year) => ({ indicator: info.id, place, group: 'all', year }))) }));
  return { title: `Compare: ${BRIEF[info.id][1]}`, says, nodes: [
    h('div', { class: 'shore' },
      h('div', { class: 'land' }, measures(s, book.data.indicators.map((i) => i.id))),
      h('section', { class: 'lake', 'aria-labelledby': 'title' }, h('h1', { id: 'title', tabindex: '-1' }, 'Compare Communities'), classes(s), h('p', { class: 'says' }, says))),
    h('div', { class: 'piers', vars: { top: TOP } },
      h('div', { class: 'land bar' }, h('p', { class: 'ask', id: 'which' }, 'Choose Communities'),
        h('button', { type: 'button', id: 'all', onclick: () => pick(districts().map((p) => p.id), 'all') }, 'All'), h('button', { type: 'button', id: 'none', onclick: () => pick([], 'none') }, 'None')),
      h('ul', { 'aria-labelledby': 'which' },
        pier({ class: 'pier state' }, [h('b', {}, 'Minnesota'), h('span', {}, state.shown ? `${whole(state.count)} of ${whole(state.of)}` : EMPTY[state.status].word)],
          [state.shown && [fill('place-state', state), h('b', {}, percent(state.value))]]), districts().map(row))),
    h('div', { class: 'under' }, h('p', {}, `The ${book.data.members.length} coalition members are shown through ${districts().length} school districts, in alphabetical order. This page does not rank them.`, info.id === 'early' && ' “Clearly” means that the gap is larger than its own margin of error.'),
      h('p', { class: 'next' }, h('a', { href: `${address({ view: 'sources', home: s.home })}#districts` }, 'Which Districts Stand for Each Member')),
      notes(info.id, { figures: chosen, year: s.year }),
      s.places.length ? table({ id: 'now-table', caption: `${info.name}, ${span(info.id, s.year)}`, file: `${info.id}-${short(s.year)}`, head: (r) => name(r.place), rows: [STATE, ...s.places].map((place) => ({ indicator: info.id, place, group: 'all', year: s.year })) }) : null),
    over,
  ] };
}

// ------------------------------------------------------------ view 3: student groups

function groups(s) {
  const info = book.indicators.get(s.indicator), all = rules.groupsOf(book, s.set), pair = PAIRS.includes(s.set), years = book.years(info.id);
  const says = rules.groupsNow(book, info.id, s.place, s.set, s.year), cells = all.map((group) => at(info.id, s.place, group.id, s.year));
  const rows = all.map((group, i) => {
    const c = cells[i], state = s.place === STATE ? null : at(info.id, STATE, group.id, s.year), key = pair ? `group-${i}` : `group-${group.id}`;
    return pier({ class: `pier${pair && i ? ' second' : ''}` }, [h('b', {}, groupName(group.id)), h('span', {}, h('span', {}, c.shown ? `${whole(c.count)} of ${whole(c.of)}` : EMPTY[c.status].word), ' ',
      state?.shown && h('span', {}, `Minnesota ${percent(state.value)}`))], [
      c.shown ? [fill(key, c, pair && i ? 'second' : ''), state?.shown && shape('mark', key, state.value, state.value), number(c.value, state?.value)] : h('em', {}, EMPTY[c.status].why)]);
  });
  // Between the bars of a pair, a white block runs from the end of the shorter bar to the end of the longer one.
  const [a, b] = cells;
  if (pair && a.shown && b.shown) rows.splice(1, 0, pier({ class: 'pier between' }, [h('b', {}, 'The Gap'), h('strong', {}, rules.points(rules.minus(a.value, b.value)))],
    shape('gap', 'group', Math.min(a.value, b.value), Math.max(a.value, b.value))));
  const rowsOf = (list, places) => places.flatMap((place) => all.flatMap((group) => list.map((year) => ({ indicator: info.id, place, group: group.id, year }))));
  const head = (row) => `${groupName(row.group)}, ${name(row.place)}`, shown = [s.place, ...s.place === STATE ? [] : [STATE]];
  const figures = (list, places = [s.place]) => rowsOf(list, places).map((r) => at(info.id, r.place, r.group, r.year));
  const time = pair ? h('div', { class: `panels of-${shown.length}` }, shown.map((place) => h('figure', { 'aria-label': `The gap over time: ${name(place)}` },
    shown.length > 1 && h('h3', {}, name(place)), h('p', { class: 'says' }, rules.gapTime(book, info.id, place, s.set)), gaps({ indicator: info.id, place, set: s.set }), h('p', { class: 'unit' }, 'The gap, in points'))))
    : [h('p', { class: 'says' }, rules.groupsTime(book, info.id, s.place, s.set)), h('ul', { class: 'many' }, all.map((group) => h('li', {}, h('h3', {}, groupName(group.id)), columns({ key: `time-${group.id}`, indicator: info.id, place: s.place, group: group.id, top: TOP_GROUPS }))))];
  const titles = { college: 'In College the Next Fall', reading: 'Proficient in Reading' };
  return { title: `Student Groups in ${name(s.place)}: ${titles[info.id]}`, says, nodes: [
    h('div', { class: 'shore' },
      h('div', { class: 'land' }, h('label', { class: 'pick-place' }, h('span', {}, 'Choose a Place'), h('span', { class: 'select' }, h('select', { id: 'place', onchange: (e) => change({ place: e.target.value, year: null }, 'place') },
        book.data.places.map((place) => h('option', { value: place.id, selected: place.id === s.place }, place.name))))),
      measures(s, WITH_GROUPS), options({ key: 'by', label: 'Choose Student Groups', picked: s.set, values: SETS.map((set) => [set, set]), onpick: (set, id) => change({ set }, id) })),
      h('section', { class: 'lake', 'aria-labelledby': 'title' }, h('h1', { id: 'title', tabindex: '-1' }, 'Student Groups ', h('span', {}, `in ${name(s.place)}`)), classes(s), h('p', { class: 'says' }, says))),
    h('div', { class: `piers ${pair ? 'pair' : ''}`, vars: { top: TOP_GROUPS } }, h('ul', { 'aria-label': `${info.name}, ${span(info.id, s.year)}, ${s.set}` }, rows)),
    h('div', { class: 'under' }, s.place !== STATE && h('p', { class: 'key' }, 'The same group in all of Minnesota'),
      notes(info.id, { figures: cells, year: s.year, meals: s.set === 'Income' && Number(s.year) >= 2024 }),
      table({ id: 'now-table', caption: `${info.name}, ${span(info.id, s.year)}, ${s.set}`, file: `${info.id}-${s.place}-${slug(s.set)}-${s.year}`, rows: rowsOf([s.year], shown), head })),
    part('time', pair ? 'The Gap Over Time' : 'Each Group Over Time', measure(info), time, !pair && s.place !== STATE && h('p', { class: 'key' }, 'The same group in all of Minnesota'),
        pair && h('ul', { class: 'legend' }, all.map((group, i) => h('li', { class: i ? 'second' : '' }, groupName(group.id)))),
        notes(info.id, { figures: figures(years, pair ? shown : [s.place]), meals: s.set === 'Income' }),
        table({ id: 'time-table', caption: `${info.name}, by Class and ${s.set}`, file: `${info.id}-${s.place}-${slug(s.set)}-over-time`, rows: rowsOf(years, shown), head })),
  ] };
}

// The gap between two groups over time. A solid column ends at the lower rate, and the white block on it ends at the higher one.
function gaps({ indicator, place, set }) {
  const [a, b] = rules.groupsOf(book, set);
  return h('ul', { class: `columns gaps small of-${book.years(indicator).length}`, vars: { top: 100, n: book.years(indicator).length } }, book.years(indicator).map((year) => {
    const one = at(indicator, place, a.id, year), two = at(indicator, place, b.id, year), key = `gap-${place === STATE ? 'state' : 'place'}-${year}`;
    if (!one.shown || !two.shown) {
      const { status } = [one, two].find((c) => c.status === 'hidden') || [one, two].find((c) => !c.shown);
      return h('li', { class: 'slot empty' }, h('span', { class: 'water' }, h('em', {}, EMPTY[status].word)), h('span', { class: 'foot' }, year), h('span', { class: 'gap-size' }, 'None'));
    }
    const [less, more] = one.value <= two.value ? [one, two] : [two, one], kind = (c) => `${c === two ? ' second' : ''}${c.thin ? ' thin' : ''}`;
    return h('li', { class: `slot${less.thin ? ' thin' : ''}` }, h('span', { class: 'water', 'aria-hidden': 'true' },
      shape(`fill${kind(less)}`, key, 0, less.value), shape('gap', key, less.value, more.value), shape(`cap${kind(more)}`, key, more.value, more.value),
      h('b', { class: 'high', vars: { b: more.value } }, more.value.toFixed(1)), low(less.value, 100)),
    h('span', { class: 'foot' }, year), h('span', { class: 'gap-size' }, rules.minus(more.value, less.value).toFixed(1), h('span', { class: 'hidden' }, ` points: ${percent(one.value)} and ${percent(two.value)}`)));
  }));
}

// ------------------------------------------------------------ view 4: sources

function origins(s) {
  const says = rules.newestFigures(book), link = ([text, href]) => h('a', { href }, text);
  const count = (status) => whole(book.data.indicators.flatMap(({ id }) => Object.values(book.data.values[id])).flatMap(Object.values).flatMap((cell) => cell.status).filter((x) => !status || x === status).length);
  const parts = [['small', 'Small Numbers'], ['districts', 'Districts and Members'], ['missing', 'What Is Missing'], ['sentences', 'The Sentences']];
  // One column stands for one year. Light: older figures on this page. Solid: the newest. White: the years since then.
  const from = 2015, until = Number(book.data.indicators[0].read.slice(0, 4)), all = Array.from({ length: until - from + 1 }, (_, i) => from + i);
  const age = (info) => {
    const last = info.years.at(-1), first = Number(info.years[0].slice(0, 4)), start = Number(last.slice(0, 4)), end = Number(last.slice(-4)), old = until - end;
    return pier({ class: 'pier' }, [h('b', {}, info.stage), h('span', {}, `${span(info.id, last)}, ${old} ${old === 1 ? 'year' : 'years'} old`)], [
      shape('older', `age-${info.id}`, first - from, start - from), shape('fill', `age-${info.id}`, start - from, end + 1 - from), shape('gap', `age-${info.id}`, end + 1 - from, until + 1 - from)]);
  };
  return { title: 'Where the Numbers Come From', says, nodes: [
    h('div', { class: 'shore' },
      h('nav', { class: 'land choose links', 'aria-labelledby': 'jump' }, h('p', { class: 'ask', id: 'jump' }, 'Read About'), h('ul', {}, [...book.data.indicators.map((info) => [info.id, info.stage]), ...parts].map(([id, text]) => h('li', {}, h('a', { href: `${address(s)}#${id}` }, h('b', {}, text)))))),
      h('section', { class: 'lake', 'aria-labelledby': 'title' }, h('h1', { id: 'title', tabindex: '-1' }, 'Where the Numbers Come From'), h('p', { class: 'says' }, says))),
    h('div', { class: 'piers ages', vars: { top: all.length } }, h('ul', { 'aria-label': 'The age of the newest figures' }, book.data.indicators.map(age)),
      h('div', { class: 'years', 'aria-hidden': 'true' }, h('span', { class: 'land' }), h('span', { class: 'water' }, all.map((year) => h('i', {}, year)))),
      h('ul', { class: 'legend' }, h('li', { class: 'older' }, 'Older figures on this page'), h('li', {}, 'The newest figures'), h('li', { class: 'since' }, `Years since then, up to ${until}`))),
    book.data.indicators.map((info) => {
      const x = sources.indicators[info.id], fact = (term, ...text) => h('div', {}, h('dt', {}, term), h('dd', {}, text));
      return part(info.id, info.name, [h('p', {}, `${info.publisher.replace('State of Minnesota, SLEDS', 'State of Minnesota')}. ${x.table}.`), h('p', {}, x.find), h('p', { class: 'next' }, x.links.map(link))],
        h('p', { class: 'says' }, x.one),
        h('dl', { class: 'facts' }, fact('Newest Figures', span(info.id, info.years.at(-1))), fact('Published', x.published, h('span', {}, x.publishedNote)), fact('We Read It', longDate(info.read)), fact('Next Release', x.next, h('span', {}, x.nextNote))),
        h('h3', {}, 'What It Cannot Say'), h('ul', { class: 'cannot' }, x.cannot.map((text) => h('li', {}, text)), WITH_GROUPS.includes(info.id) && h('li', {}, `The meals group: ${sources.meals.replace('Since', 'since')} `, link(['Read the Law', sources.mealsLaw]))));
    }),
    part('small', 'How Small Numbers Are Protected', h('p', { class: 'next' }, link(['Read the Federal Guidance (Page\u00a017)', sources.privacy])),
      h('p', { class: 'says' }, `Of ${count()} figures, ${count('shown')} are shown, the state hides ${count('hidden')}, we hold back ${count('held')}, and for ${count('none')} the state has no figure.`),
      h('p', {}, 'The state hides a figure when the count is small. We keep it hidden. Sometimes a reader could still work it out from the other figures. Then we hold back one more figure, even though the state shows it.'),
      h('p', {}, 'We go on until the groups without a figure add up to at least 10 students. In race and ethnicity we hold back Two or More Races first, and then the smallest group.')),
    part('districts', 'Which Districts Stand for Each Member', h('p', {}, 'The state and the Census Bureau publish by school district, not by coalition member. The coalition would settle these matches first.'),
      // On a phone the rows of this table become blocks, so the roles are written out.
      h('table', { class: 'members', role: 'table' }, h('caption', { class: 'hidden' }, 'The school districts behind each member’s figures'),
        h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' }, ['Member', 'Districts', 'How Well They Match'].map((text) => h('th', { scope: 'col', role: 'columnheader' }, text)))),
        h('tbody', { role: 'rowgroup' }, book.data.members.map((member) => h('tr', { role: 'row' }, h('th', { scope: 'row', role: 'rowheader' }, h('a', { href: member.page }, member.name)),
          h('td', { role: 'cell' }, list(member.places.map(name))), h('td', { role: 'cell' }, member.fit === 'same' ? 'About the same area.' : member.note.replace(/^.*? school districts?\. /, '')))))),
      h('p', {}, 'When a member has two districts, each one is shown. They are never added together.'),
      h('p', {}, 'A member’s own reports can show other numbers. They may count other schools, another class, or more time after graduation.')),
    part('missing', 'What Is Missing', null, sources.missing.map(([title, text]) => [h('h3', {}, title), h('p', {}, text)])),
    part('sentences', 'How the Sentences Are Made', null, h('p', {}, 'Fixed rules turn the numbers into the sentence above each chart. The same numbers always give the same sentence.'),
      h('p', {}, 'A difference is worked out from the figures as they are printed here, so you can check it. Two survey figures count as different only when the gap between them is larger than the margin of error of that gap. We work that margin out as the Census Bureau does: square both margins, add them, and take the square root.')),
  ] };
}

// ------------------------------------------------------------ putting it on the page

const DRAW = { community, compare, groups, sources: origins };

function show(focus) {
  now = read();
  const { title, says, nodes } = DRAW[now.view](now), url = `${location.origin}${location.pathname}${address(now)}`;
  main.replaceChildren(...nodes.flat().filter(Boolean));
  main.dataset.view = now.view;
  document.title = `${title} | Cradle-to-Career Data`;
  for (const link of document.querySelectorAll('[data-view]')) {
    link.setAttribute('href', address({ view: link.dataset.view, home: now.home }));
    if (link.closest('.views') && link.dataset.view === now.view) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  }
  document.querySelector('.here').textContent = `This view: ${url}`;
  draw();
  if (focus) {
    document.getElementById(focus)?.focus({ preventScroll: true });
    document.getElementById('say').textContent = `${title}. ${says}`;
  }
}

function land() {
  const spot = location.hash && document.getElementById(location.hash.slice(1));
  if (!spot) return false;
  spot.scrollIntoView();
  spot.querySelector('h2')?.focus({ preventScroll: true });
  return true;
}

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="?"]');
  if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  // A member picked from the open list on a wide screen keeps its place. Anything else starts at the top of the new view.
  const stays = link.id && matchMedia('(min-width: 1180px)').matches;
  go(link.getAttribute('href'), { push: true, focus: stays ? link.id : 'title' });
  if (!stays && !land()) scrollTo(0, 0);
});
addEventListener('popstate', () => show());

document.getElementById('print').addEventListener('click', () => print());
document.getElementById('copy').addEventListener('click', async (e) => {
  const button = e.currentTarget;
  try { await navigator.clipboard.writeText(location.href); } catch { return void prompt('Copy this address:', location.href); }
  button.textContent = 'Link Copied';
  document.getElementById('say').textContent = 'The link to this view is copied.';
  setTimeout(() => { button.textContent = 'Copy Link'; }, 2500);
});

try {
  const [data, extra] = await Promise.all(['data/data.json', 'data/sources.json'].map(async (file) => {
    const answer = await fetch(file);
    if (!answer.ok) throw new Error(`${file}: ${answer.status}`);
    return answer.json();
  }));
  book = rules.book(data);
  sources = extra;
  show();
  land();
  document.documentElement.dataset.ready = '';
} catch (error) {
  main.replaceChildren(h('p', { class: 'plain' }, 'The numbers did not load. Please load the page again.'));
  throw error;
}
