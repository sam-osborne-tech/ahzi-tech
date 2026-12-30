import { programs } from './data.js';
import { countryName } from './countries.js';
import { listName, readTyped, rows } from './clean.js';
import { compare } from './match.js';
import { model } from './people.js';
import { el } from './dom.js';

const EXAMPLES = [
  ['A Known Person', { name: 'ngozi okafor bello', email: '', country: 'Nigeria', program: 'WEP', year: '2019' }],
  ['A New Spelling', { name: 'Itzel Quinones', email: 'itzel.q@example.net', country: 'México', program: 'YLX', year: '2024' }],
  ['Somebody New', { name: 'Marisol Etcheverry', email: 'marisol@example.net', country: 'Argentina', program: 'CHE', year: '2025' }],
];
let typed = { ...EXAMPLES[1][1] };

function look(openRecord) {
  if (!typed.name.trim()) return el('div', { class: 'found' }, el('h2', {}, 'No Name Yet'), el('p', {}, 'Please type a name, or choose an example.'));
  const entry = readTyped({ ...typed, program: typed.program ? programs[typed.program] : '' });
  const { people } = model();
  const best = rows.map((row) => compare(row, entry)).filter((result) => result.rule || result.near).sort((a, b) => Boolean(b.rule) - Boolean(a.rule) || b.score - a.score)[0];
  if (!best) return el('div', { class: 'found new' }, el('h2', {}, 'A New Person'), el('p', {}, el('b', {}, entry.name), ' is not in any list. A new record would be made, with this form as its source.'));
  const person = people.find((item) => item.rows.some((row) => row.key === best.a.key));
  return el('div', { class: `found${best.rule ? '' : ' maybe'}` },
    el('h2', {}, best.rule ? 'We Know This Person' : 'We May Know This Person'),
    el('p', { class: 'big' }, person.name),
    el('p', {}, best.rule ? `${best.rule}. The entry is added to the record, and no second record is made.` : 'No rule is sure. The entry waits in the list of matches until a person decides.'),
    el('ul', {}, best.forOne.map((text) => el('li', {}, text)), best.forTwo.map((text) => el('li', { class: 'against' }, text))),
    el('p', { class: 'from' }, `Found in ${listName(best.a.list)}, row ${best.a.number}.`),
    el('button', { type: 'button', class: 'btn', 'data-focus': 'open', onclick: () => openRecord(person.key) }, 'Open the Record'));
}

export function entryView(refresh, openRecord) {
  const update = () => {
    const place = document.getElementById('answer');
    place.replaceChildren(look(openRecord));
  };
  const input = (name, label, props = {}) => el('label', {}, el('span', {}, label), el('input', { name, value: typed[name], autocomplete: 'off', spellcheck: 'false', oninput: (event) => { typed[name] = event.target.value; update(); }, ...props }));
  const select = (name, label, options) => el('label', {}, el('span', {}, label), el('select', { name, onchange: (event) => { typed[name] = event.target.value; update(); } }, options.map(([value, text]) => el('option', { value, selected: typed[name] === value }, text))));
  return [
    el('section', { class: 'entry' },
      el('form', { onsubmit: (event) => event.preventDefault() },
        el('h2', {}, 'Do We Know This Person?'),
        el('p', {}, 'A form, a guest list or a colleague brings a name. The same rules check it before a record is made.'),
        el('div', { class: 'examples', role: 'group', 'aria-label': 'Examples' }, EXAMPLES.map(([label, values]) => el('button', { type: 'button', class: 'mini', 'data-focus': `example:${label}`, onclick: () => { typed = { ...values }; refresh(); } }, label))),
        input('name', 'Name'), input('email', 'Email', { type: 'email' }), input('country', 'Country', { list: 'countries' }),
        el('datalist', { id: 'countries' }, Object.values(countryName).sort().map((name) => el('option', { value: name }))),
        select('program', 'Program', [['', 'Not known'], ...Object.entries(programs)]),
        select('year', 'Year', [['', 'Not known'], ...['2015', '2016', '2017', '2018', '2019', '2021', '2022', '2023', '2024', '2025'].map((year) => [year, year])])),
      el('div', { id: 'answer', role: 'status' }, look(openRecord))),
  ];
}
