// Building Permits Near an Address: the County's own permit list, read live and counted here.
import { OPEN, $, h, ask, rows, near, say, save, many, number, day, addressField, read_choices, keep_choices, sorry } from './lib.js';
import { TileMap } from './map.js';

const CASES = `${OPEN}EPIC-LA_Case_History_view/FeatureServer/0/query`;
const EXAMPLE = '600 East Mariposa Street, Altadena, 91001', PAGE = 2000, PAGES = 4;
const FAR = { quarter: [0.25, 'a quarter mile'], half: [0.5, 'half a mile'], mile: [1, 'one mile'] }, SINCE = { 30: '30 days', 90: '90 days', 180: '180 days' };
// The County's own names for its cases, in shorter words. A name that is not here stays as the County wrote it.
const SHORT = {
  'Building Residential': 'Homes', 'Building Commercial': 'Business Buildings', 'Building Multifamily': 'Apartment Buildings', 'Building General': 'Other Building Work',
  'County Disaster Recovery Permit': 'Disaster Recovery', 'Construction and Demolition': 'Construction Waste', 'Construction and Demolition Final Compliance': 'Construction Waste',
  'Road': 'Road Work', 'Survey': 'Land Survey', 'Address': 'Address Requests', 'Express': 'Express Permits', 'Pool/Spa': 'Pools', 'Permits & Reviews': 'Planning Reviews',
  'Base Application - Online': 'Planning Applications', 'Flood': 'Flood Control',
};
const kindOf = (name) => { const own = (name || 'Other').trim().replace(/^Unincorporated /, ''); return own.startsWith('Fire Engineering') ? 'Fire Safety Plans' : SHORT[own] || own; };
// The house number stays out of the list. The case number leads to the full record at the County.
const street = (text) => (text || '').trim().replace(/^\d+[A-Z]?(-\d+)?\s+(\d\/\d\s+)?/i, '').replace(/,? CA \d{5}(-\d{4})?$/, '') || 'No address in the list';

const first = read_choices(), answer = $('#answer');
let place, far = FAR[first.within] ? first.within : 'half', since = SINCE[first.days] ? first.days : '90', cases = [], cut = false, kind = null, state = null, shown = 20, turn = 0;
const map = new TileMap($('#map'), (id) => { map.pick(id); const one = cases.find((row) => row.id === id); $('#dot').textContent = `${day(one.date)}: ${one.kind}, ${one.street}. ${one.state}. Case ${one.id}.`; });

async function search() {
  const mine = ++turn;
  answer.setAttribute('aria-busy', 'true');
  keep_choices({ address: place.own ? '' : place.name, within: far, days: since });
  try {
    const from = new Date(Date.now() - since * 864e5).toISOString().slice(0, 10), list = [];
    cut = false;
    for (let page = 0; page < PAGES; page++) {
      const data = await ask(`Cases since ${day(Date.parse(`${from}T12:00:00Z`))}${page ? `, part ${page + 1}` : ''}`, CASES, {
        where: `APPLY_DATE >= DATE '${from}'`, ...near(place.at, FAR[far][0]), outFields: 'CASENUMBER,CASENAME,WORKCLASS_NAME,STATUS,APPLY_DATE,MAIN_ADDRESS',
        returnGeometry: true, orderByFields: 'APPLY_DATE DESC,OBJECTID', resultRecordCount: PAGE, resultOffset: page * PAGE,
      });
      if (mine !== turn) return;
      list.push(...rows(data));
      cut = !!(data.exceededTransferLimit || data.properties?.exceededTransferLimit);
      if (!cut) break;
    }
    // The County lists one case at its address and again at its parcel. Each case counts once.
    const once = new Map();
    for (const row of list) if (!once.has(row.CASENUMBER)) once.set(row.CASENUMBER, { id: row.CASENUMBER, at: row.at, date: row.APPLY_DATE, kind: kindOf(row.CASENAME), work: row.WORKCLASS_NAME?.replace(/\s*[^\x20-\x7e]\s*/g, ' ').trim() || '', state: row.STATUS || 'No status', street: street(row.MAIN_ADDRESS) });
    cases = [...once.values()]; kind = state = null; shown = 20;
    draw();
  } catch { if (mine === turn) { map.show({ here: place.at }); sorry(answer, search); $('#dot').textContent = ''; } }
  finally { if (mine === turn) answer.removeAttribute('aria-busy'); }
}

const passes = (row, skip) => (skip === 'kind' || !kind || row.kind === kind) && (skip === 'state' || !state || row.state === state);
const count = (field, skip) => { const n = new Map(); for (const row of cases) if (passes(row, skip)) n.set(row[field], (n.get(row[field]) || 0) + 1); return [...n].sort((a, b) => b[1] - a[1]); };

function group(title, items, chosen, pick) {
  const top = items[0]?.[1] || 1, list = items.slice(0, 8);
  if (chosen && !list.some(([name]) => name === chosen)) list.push(items.find(([name]) => name === chosen) || [chosen, 0]);
  return h('div', { class: 'group' }, h('h3', {}, title), h('ul', {}, list.map(([name, n]) => h('li', {}, h('button', { type: 'button', 'aria-pressed': name === chosen, vars: { size: n / top }, onclick: () => pick(name === chosen ? null : name) }, h('span', {}, name), h('b', {}, number(n)))))),
    items.length > 8 && h('p', { class: 'soft' }, `And ${many(items.length - 8, 'more kind')} with ${number(items.slice(8).reduce((n, one) => n + one[1], 0))} together.`));
}

function draw(keep) {
  const list = cases.filter((row) => passes(row)), where = place.own ? 'your location' : place.name.replace(/, \d{5}$/, '');
  $('#dot').textContent = list.length ? 'Choose a dot on the map to read its case.' : '';
  map.show({ here: place.at, dots: list });
  if (!cases.length) {
    answer.replaceChildren(h('h2', {}, 'No Cases Here'), h('p', { class: 'line' }, `The County's list has no permit within ${FAR[far][1]} of ${where} in the last ${SINCE[since]}. It covers mainly the areas outside of cities. A city keeps its own list.`));
    say('No cases here.');
    return;
  }
  const line = `Permits and plans that were opened within ${FAR[far][1]} of ${where} in the last ${SINCE[since]}.`;
  const picked = [kind, state].filter(Boolean).join(', ');
  answer.replaceChildren(
    h('h2', {}, number(cases.length), ' New Cases'), h('p', { class: 'line' }, line, cut && ' These are the newest ones, and the list goes on. A shorter distance or time shows all of it.'),
    h('div', { class: 'groups' }, group('What the Work Is', count('kind', 'kind'), kind, (name) => { kind = name; redraw('What the Work Is'); }), group('Where It Stands', count('state', 'state'), state, (name) => { state = name; redraw('Where It Stands'); })),
    h('h3', { id: 'list' }, picked ? `${number(list.length)} Cases: ${picked}` : 'The Newest First'),
    h('table', { class: 'cases' }, h('thead', {}, h('tr', {}, ['Opened', 'Work', 'Street', 'Status', 'Case'].map((name) => h('th', { scope: 'col' }, name)))),
      h('tbody', {}, list.slice(0, shown).map((row) => h('tr', {}, h('td', {}, day(row.date, { month: 'short', day: 'numeric' })), h('td', {}, h('b', {}, row.kind), row.work && row.work !== 'Simple' && ` ${row.work}`), h('td', {}, row.street), h('td', {}, row.state), h('td', {}, row.id))))),
    h('div', { class: 'acts' }, list.length > shown && h('button', { type: 'button', class: 'more', onclick: () => { shown += 40; draw(); } }, `Show ${Math.min(40, list.length - shown)} More`),
      h('button', { type: 'button', class: 'more', onclick: () => save('county-permits.csv', ['opened', 'kind of work', 'details', 'street', 'status', 'case number'], list.map((row) => [new Date(row.date).toISOString().slice(0, 10), row.kind, row.work, row.street, row.state, row.id])) }, 'Save This List as a File')));
  say(picked ? `${number(list.length)} cases: ${picked}.` : `${many(cases.length, 'new case')}. ${line}`);
}
// After a filter the same button keeps the focus.
function redraw(title) { shown = 20; const name = document.activeElement?.querySelector('span')?.textContent; draw(); for (const box of answer.querySelectorAll('.group')) if (box.querySelector('h3').textContent === title) [...box.querySelectorAll('button')].find((one) => one.firstChild.textContent === name)?.focus(); }

for (const [id, value, act] of [['within', far, (v) => { far = v; }], ['days', since, (v) => { since = v; }]]) {
  for (const input of document.getElementsByName(id)) { input.checked = input.value === value; input.addEventListener('change', () => { act(input.value); if (place) search(); }); }
}
const field = addressField((chosen) => { place = chosen; $('#example').hidden = true; search(); });
field.input.value = first.address || EXAMPLE;
field.go(field.input.value).then(() => { $('#example').hidden = !!first.address; });
