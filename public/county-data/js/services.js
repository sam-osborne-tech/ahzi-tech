// Public Services Near You: the County's own list of places, the closest first.
import { GIS, $, h, ask, rows, near, miles, say, many, day, addressField, read_choices, keep_choices, sorry } from './lib.js';
import { TileMap } from './map.js';

const LIST = `${GIS}LACounty_Dynamic/LMS_Data_Public/MapServer`;
const EXAMPLE = '500 West Temple Street, Los Angeles, 90012';
// The layer in the County's service, the name on the page, and the words for one and for many.
const KINDS = {
  libraries: [100, 'Libraries', 'library', 'libraries'],
  health: [77, 'Health Centers', 'health center'],
  hospitals: [81, 'Hospitals', 'hospital'],
  food: [156, 'Food Assistance', 'place for food assistance', 'places for food assistance'],
  markets: [40, 'Farmers Markets', 'farmers market'],
  seniors: [166, 'Senior Services', 'senior service'],
  jobs: [161, 'Job Training', 'place for job training', 'places for job training'],
  veterans: [171, 'Veterans Services', 'veterans service'],
  housing: [159, 'Housing Help', 'place for housing help', 'places for housing help'],
  parks: [8, 'Parks', 'park'],
  pools: [10, 'Pools', 'pool'],
  internet: [104, 'Public Internet', 'place with public internet', 'places with public internet'],
};
const RINGS = [3, 10, 30, 90], STEP = 10;

const first = read_choices(), answer = $('#answer');
let kind = KINDS[first.need] ? first.need : 'libraries', place, found = [], shown = STEP, turn = 0;
const map = new TileMap($('#map'), (id) => { choose(id, false); $(`#place-${id} h3 button`)?.focus(); });

async function search() {
  const mine = ++turn, [layer, name, one, more] = KINDS[kind];
  answer.setAttribute('aria-busy', 'true');
  keep_choices({ address: place.own ? '' : place.name, need: kind });
  try {
    let ring, list;
    for (ring of RINGS) {
      list = rows(await ask(`${name} within ${ring} miles`, `${LIST}/${layer}/query`, {
        ...near(place.at, ring), outFields: 'name,addrln1,addrln2,city,zip,hours,phones,url,date_updated', returnGeometry: true,
      }));
      if (mine !== turn) return;
      if (list.length >= STEP) break;
    }
    const seen = new Set();
    found = list.map((row) => ({ ...row, far: miles(place.at, row.at) })).sort((a, b) => a.far - b.far)
      .filter((row) => { const key = `${row.name}|${row.addrln1}`.toLowerCase(); return !seen.has(key) && seen.add(key); })
      .map((row, i) => ({ ...row, id: i + 1 }));
    shown = STEP;
    draw(`${many(found.length, one, more)} within ${ring} miles of ${place.own ? 'your location' : place.name.replace(/, \d{5}$/, '')}`);
  } catch { if (mine === turn) { map.show({ here: place.at }); sorry(answer, search); } }
  finally { if (mine === turn) answer.removeAttribute('aria-busy'); }
}

const site = (text) => { try { const url = new URL(/^https?:/i.test(text) ? text : `https://${text}`); return /^https?:$/.test(url.protocol) && url.hostname.includes('.') ? url.href : null; } catch { return null; } };
const phone = (text) => (text || '').split(',').filter((part) => !/fax|tdd|tty/i.test(part)).map((part) => part.match(/\(?\d{3}\)?[ -.]?\d{3}[ -.]\d{4}/)?.[0]).find(Boolean);

function item(row) {
  const call = phone(row.phones), link = row.url && site(row.url.trim()), year = row.date_updated && new Date(row.date_updated).getFullYear();
  return h('li', { id: `place-${row.id}` },
    h('span', { class: 'no', 'aria-hidden': 'true' }, row.id),
    h('div', {},
      h('h3', {}, h('button', { type: 'button', onclick: () => choose(row.id, true) }, row.name.trim())),
      h('p', {}, [row.addrln1, row.addrln2, row.city].filter((part) => part?.trim()).join(', ')),
      row.hours?.trim() && h('p', { class: 'soft' }, row.hours.trim().replace(/^SITE HOURS: /, '')),
      (call || link) && h('p', { class: 'ways' }, call && h('a', { href: `tel:+1${call.replace(/\D/g, '')}` }, call), link && h('a', { href: link, rel: 'noopener' }, 'Website', h('span', { class: 'hidden' }, ` of ${row.name}`))),
      year && h('p', { class: 'age' }, `Last changed by the County in ${day(row.date_updated, { month: 'long', year: 'numeric' })}.${year < 2025 ? ' Please call before you go.' : ''}`)),
    h('p', { class: 'far' }, row.far < 0.095 ? 'Here' : `${row.far.toFixed(1)} mi`));
}

function draw(line) {
  const list = found.slice(0, shown), name = KINDS[kind][1];
  answer.replaceChildren(...[
    h('h2', {}, `The Closest ${name}`), h('p', { class: 'line' }, `${line[0].toUpperCase()}${line.slice(1)}.`),
    h('ol', { class: 'places' }, list.map(item)),
    found.length > shown && h('button', { type: 'button', class: 'more', onclick: () => { const from = shown; shown += STEP; draw(line); $(`#place-${from + 1} h3 button`)?.focus(); } }, `Show ${Math.min(STEP, found.length - shown)} More`),
  ].filter(Boolean));
  map.show({ here: place.at, pins: list.map((row) => ({ id: row.id, at: row.at, label: row.id, title: row.name })) });
  say(`${line}. The list shows ${list.length}.`);
}

function choose(id, move) {
  for (const li of answer.querySelectorAll('.places > li')) li.classList.toggle('on', li.id === `place-${id}`);
  map.pick(id);
  if (move) map.look(found.find((row) => row.id === id).at);
}

$('#kinds').append(...Object.entries(KINDS).map(([id, [, name]]) => h('label', {},
  h('input', { type: 'radio', name: 'kind', value: id, checked: id === kind, onchange: () => { kind = id; search(); } }), h('span', {}, name))));

const field = addressField((chosen) => { place = chosen; $('#example').hidden = true; search(); });
$('#example').hidden = !!first.address;
field.input.value = first.address || EXAMPLE;
field.go(field.input.value).then(() => { $('#example').hidden = !!first.address; });
