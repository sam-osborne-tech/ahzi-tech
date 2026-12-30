import { programs } from './data.js';
import { countryName, plain } from './countries.js';
import { longDate } from './clean.js';
import { FIELDS, model, OUTCOMES, TODAY } from './people.js';
import { el, say } from './dom.js';

const EMPTY = { text: '', program: '', country: '', years: '', field: '' };
const filters = { ...EMPTY };
const SPANS = { '2015 to 2019': [2015, 2019], '2021 to 2025': [2021, 2025] };
const KINDS = [['click', 'Newsletter clicks'], ['event', 'Events attended'], ['form', 'Forms sent in'], ['message', 'Messages']];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthOf = (date) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;
let all = false;
export const clearFilters = () => Object.assign(filters, EMPTY);

const text = (person) => plain([person.name, ...person.spellings, countryName[person.country], ...person.history.map((item) => `${programs[item.code]} ${item.year}`), person.values.title.value, person.values.org.value, person.values.field.value, ...person.emails].join(' '));

function matches(person) {
  const span = SPANS[filters.years];
  const taken = person.history.filter((item) => (!filters.program || item.code === filters.program) && (!span || (item.year >= span[0] && item.year <= span[1])));
  return plain(filters.text).split(/\s+/).every((word) => text(person).includes(word)) && ((!filters.program && !span) || taken.length > 0) && (!filters.country || person.country === filters.country) && (!filters.field || person.values.field.value === filters.field);
}

// One chart: a title, bars or columns, and the same numbers as a table.
function chart({ title, note, items, columns = false, unit = '', wide = false }) {
  const top = Math.max(1, unit === '%' ? 100 : 0, ...items.map((item) => item.value));
  const bars = el(columns ? 'ol' : 'ul', { class: columns ? 'columns' : 'bars' }, items.map((item) => el('li', { tabindex: '0', 'data-tip': item.tip ?? `${item.label}: ${item.value}${unit}` },
    el('span', { class: 'label' }, columns ? [el('span', { class: 'century' }, item.label.slice(0, 2)), item.label.slice(2)] : item.label), el('span', { class: 'track' }, el('i', { style: { '--size': item.value / top } })), el('b', {}, item.value || !columns ? `${item.value}${unit}` : '0'))));
  return el('figure', { class: `chart${wide ? ' wide' : ''}` },
    el('figcaption', {}, el('h3', {}, title), note && el('p', {}, note)), bars,
    el('details', {}, el('summary', {}, 'As a Table'), el('table', {}, el('caption', { class: 'unseen' }, title), el('tbody', {}, items.map((item) => el('tr', {}, el('th', { scope: 'row' }, item.label), el('td', {}, item.full ?? `${item.value}${unit}`)))))));
}

function results(people, openRecord, refresh) {
  const found = people.filter(matches);
  const count = found.length;
  const has = (test) => found.filter(test).length;
  const part = (value) => (count ? Math.round((100 * value) / count) : 0);
  const span = SPANS[filters.years];
  const taken = found.flatMap((person) => person.history.filter((item) => (!filters.program || item.code === filters.program) && (!span || (item.year >= span[0] && item.year <= span[1]))));
  const mail = has((person) => person.emails.length > 0);
  const active = has((person) => person.recent.length > 0);
  const field = has((person) => person.values.field.value);
  const answered = found.filter((person) => person.answer);
  const shown = all ? found : found.slice(0, 10);
  const tile = (value, label, note) => el('div', { class: 'tile' }, el('dt', {}, label), el('dd', {}, el('b', {}, value), note && el('small', {}, note)));

  return el('div', { id: 'results' },
    el('dl', { class: 'tiles' },
      tile(String(count), 'People', `in ${say(new Set(found.map((person) => person.country).filter(Boolean)).size, 'country', 'countries')}`),
      tile(`${part(mail)}%`, 'With an Email Address', `${mail} of ${count}`),
      tile(`${part(active)}%`, 'Active in the Last 12 Months', `${active} of ${count}`),
      tile(`${part(field)}%`, 'Field of Work Known', `${field} of ${count}`)),
    count === 0
      ? el('p', { class: 'nobody' }, 'Nobody fits this search. ', el('button', { type: 'button', class: 'mini', onclick: () => { clearFilters(); refresh('search'); } }, 'Clear the Search'))
      : [el('div', { class: 'charts' },
        chart({ title: 'Participants by Year', note: 'Each program a person took part in counts once. No exchange ran in 2020.', columns: true, wide: true, items: Array.from({ length: 11 }, (_, index) => String(2015 + index)).map((year) => ({ label: year, value: taken.filter((item) => item.year === year).length })) }),
        chart({ title: 'Participants by Program', items: Object.entries(programs).map(([code, name]) => ({ label: name, value: taken.filter((item) => item.code === code).length })) }),
        chart({ title: 'Contact in the Last 12 Months', note: `Up to ${longDate(TODAY)}. Opened emails do not count, because mail programs open them too.`, items: KINDS.map(([kind, label]) => ({ label, value: found.reduce((sum, person) => sum + person.recent.filter((item) => item.kind === kind).length, 0) })) }),
        chart({ title: 'Outcomes After the Program', note: `Answers from ${say(answered.length, 'person', 'people')}.`, unit: '%', items: OUTCOMES.map((label, index) => {
          const yes = answered.filter((person) => person.answer[index]).length;
          const share = answered.length ? Math.round((100 * yes) / answered.length) : 0;
          return { label, value: share, tip: `${label}: ${yes} of ${answered.length}`, full: `${share}% (${yes} of ${answered.length})` };
        }) })),
      el('div', { class: 'grid people', tabindex: '0', role: 'region', 'aria-label': 'People' }, el('table', {}, el('caption', { class: 'unseen' }, 'People who fit the search'),
        el('thead', {}, el('tr', {}, ['Name', 'Country', 'Program', 'Field of Work', 'Last Contact'].map((name) => el('th', { scope: 'col' }, name)))),
        el('tbody', {}, shown.map((person) => el('tr', {},
          el('td', {}, el('button', { type: 'button', class: 'name', 'data-focus': `person:${person.key}`, onclick: () => openRecord(person.key) }, person.name)), el('td', {}, countryName[person.country] ?? 'Not known'),
          el('td', {}, person.partner ? 'Partner organization' : person.history.map((item) => `${programs[item.code]}, ${item.year}`).join('; ') || 'Not in a program list'), el('td', {}, person.values.field.value || el('span', { class: 'none' }, 'Not known')), el('td', {}, person.contacts.length ? monthOf(person.contacts[0].date) : el('span', { class: 'none' }, 'None'))))))),
      count > 10 && el('p', { class: 'more' }, el('button', { type: 'button', class: 'mini', 'data-focus': 'all', onclick: () => { all = !all; refresh(); } }, all ? 'Show the First 10' : `Show All ${count}`))]);
}

export function dashboardView(refresh, openRecord) {
  const { people } = model();
  const update = () => {
    document.getElementById('results').replaceWith(results(people, openRecord, refresh));
    document.getElementById('found').textContent = `${say(people.filter(matches).length, 'person fits', 'people fit')} the search.`;
  };
  const pick = (name, label, options) => el('label', {}, el('span', {}, label), el('select', { name, 'data-focus': `filter:${name}`, onchange: (event) => { filters[name] = event.target.value; update(); } },
    options.map(([value, shown]) => el('option', { value, selected: filters[name] === value }, shown))));
  const present = [...new Set(people.map((person) => person.country).filter(Boolean))].sort((a, b) => countryName[a].localeCompare(countryName[b]));
  return [
    el('section', { class: 'board' },
      el('h2', { class: 'unseen' }, 'Dashboard'),
      el('form', { class: 'filters', role: 'search', onsubmit: (event) => event.preventDefault() },
        el('label', { class: 'search' }, el('span', {}, 'Search'), el('input', { type: 'search', id: 'search', name: 'text', value: filters.text, autocomplete: 'off', placeholder: 'A name, country or program', oninput: (event) => { filters.text = event.target.value; update(); } })),
        pick('years', 'Years', [['', 'All years'], ...Object.keys(SPANS).map((name) => [name, name])]),
        pick('program', 'Program', [['', 'All programs'], ...Object.entries(programs)]),
        pick('country', 'Country', [['', 'All countries'], ...present.map((code) => [code, countryName[code]])]),
        pick('field', 'Field of Work', [['', 'All fields'], ...FIELDS.map((name) => [name, name])]),
        el('button', { type: 'button', class: 'mini', onclick: () => { clearFilters(); refresh('search'); } }, 'Clear')),
      el('p', { class: 'unseen', id: 'found', role: 'status' }),
      results(people, openRecord, refresh)),
  ];
}
