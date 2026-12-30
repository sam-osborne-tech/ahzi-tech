import { longDate } from './clean.js';
import { check, model, personOf, state } from './people.js';
import { leftAlone, proposals } from './sources.js';
import { el } from './dom.js';

let current = proposals[0].id;

function quoted(item) {
  const at = item.text.indexOf(item.quote);
  return at < 0 ? item.text : [item.text.slice(0, at), el('mark', {}, item.quote), item.text.slice(at + item.quote.length)];
}

export function enrichView(refresh, openRecord) {
  const { people } = model();
  const item = proposals.find((entry) => entry.id === current);
  const person = personOf(people, item.email);
  const checks = check(item, person);
  const held = checks.some((one) => one.stop && !one.ok);
  const old = checks.some((one) => !one.stop && !one.ok);
  const answer = state.enrich.get(item.id);
  const status = (entry) => {
    const given = state.enrich.get(entry.id);
    if (given) return given === 'approved' ? 'Approved' : 'Declined';
    return check(entry, personOf(people, entry.email)).some((one) => one.stop && !one.ok) ? 'Held back' : 'Waits for you';
  };
  const decide = (value) => {
    state.enrich.set(item.id, value);
    refresh('value-title');
  };
  const log = proposals.filter((entry) => state.enrich.has(entry.id));

  return [
    el('section', { class: 'desk' },
      el('div', { class: 'queue' },
        el('h2', {}, 'Proposed Values'),
        el('p', {}, 'An AI model reads the sources and proposes a value. A person decides. These six proposals are made up.'),
        el('ul', {}, proposals.map((entry) => el('li', {}, el('button', { type: 'button', class: state.enrich.has(entry.id) ? 'done' : null, 'aria-current': entry.id === current ? 'true' : null, 'data-focus': `value:${entry.id}`, onclick: () => { current = entry.id; refresh(); } },
          el('strong', {}, personOf(people, entry.email).name), el('span', {}, `${entry.field}: ${status(entry)}`)))))),
      el('article', { class: 'pair value' },
        el('h2', { id: 'value-title', tabindex: '-1' }, `${item.field} of ${person.name}`),
        el('div', { class: 'names' },
          el('div', { class: 'who old' }, el('p', { class: 'from' }, answer === 'approved' ? 'In the record before' : 'In the record today'), el('p', { class: 'big' }, person.values[item.column].proposal ? item.before ?? 'Nothing' : person.values[item.column].value || 'Nothing')),
          el('div', { class: 'who' }, el('p', { class: 'from' }, 'Proposed'), el('p', { class: 'big' }, item.value))),
        el('div', { class: 'source' }, el('h3', {}, 'The Source'), el('blockquote', {}, quoted(item)), el('p', {}, `${item.source}, ${longDate(item.dated)}`),
          !item.text.includes(item.quote) && el('p', { class: 'claimed' }, 'The model quoted: ', el('q', {}, item.quote))),
        el('div', { class: 'checks' }, el('h3', {}, 'The Checks'), el('ul', {}, checks.map((one) => el('li', { class: one.ok ? 'ok' : one.stop ? 'stop' : 'ask' }, el('b', {}, one.ok ? 'Yes' : one.stop ? 'No' : 'Ask'), el('span', {}, one.ok ? one.label : one.bad))))),
        el('div', { class: 'answer' },
          answer
            ? [el('p', {}, el('b', {}, answer === 'approved' ? 'Approved by you' : 'Declined by you'), answer !== 'approved' ? '. The record stays as it was.' : old ? '. The person is asked to confirm it, because the source is old.' : '. The value stands in the record, with its source, its checks and your name.'),
              el('div', { class: 'both' }, answer === 'approved' && el('button', { type: 'button', class: 'btn', 'data-focus': 'open', onclick: () => openRecord(person.key) }, 'Open the Record'), el('button', { type: 'button', class: 'btn dark', 'data-focus': 'undo', onclick: () => { state.enrich.delete(item.id); refresh('value-title'); } }, 'Take It Back'))]
            : held
              ? [el('p', {}, el('b', {}, 'Held back'), '. A check failed, so this value cannot be approved.'), el('div', { class: 'both' }, el('button', { type: 'button', class: 'btn dark', 'data-focus': 'decline', onclick: () => decide('declined') }, 'Decline'))]
              : [el('p', {}, el('b', {}, old ? 'The source is old' : 'All checks are fine'), old ? '. If you approve the value, the person is asked to confirm it.' : '. You decide.'), el('div', { class: 'both' }, el('button', { type: 'button', class: 'btn', 'data-focus': 'approve', onclick: () => decide('approved') }, 'Approve'), el('button', { type: 'button', class: 'btn dark', 'data-focus': 'decline', onclick: () => decide('declined') }, 'Decline'))])),
      el('div', { class: 'alone' }, el('h3', {}, 'Never Looked Up'), leftAlone.map((entry) => el('p', {}, el('b', {}, personOf(people, entry.email).name), ` ${entry.reason}.`)))),
    log.length > 0 && el('section', { class: 'ruled' }, el('h2', {}, 'The Log'), el('div', { class: 'grid', tabindex: '0', role: 'region', 'aria-label': 'The log' }, el('table', {},
      el('thead', {}, el('tr', {}, ['Person', 'Field', 'Value', 'Source', 'Decided'].map((name) => el('th', { scope: 'col' }, name)))),
      el('tbody', {}, log.map((entry) => el('tr', {}, el('td', {}, el('b', {}, personOf(people, entry.email).name)), el('td', {}, entry.field), el('td', {}, entry.value), el('td', {}, `${entry.source}, ${longDate(entry.dated)}`), el('td', {}, `${state.enrich.get(entry.id) === 'approved' ? 'Approved' : 'Declined'} by you, today`)))))) ),
  ];
}
