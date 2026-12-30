import { listName } from './clean.js';
import { marks } from './match.js';
import { model, state } from './people.js';
import { el, say, segments } from './dom.js';

let current = '';
let open = false;
const HINT = { one: 'Points to one person', two: 'Points to two people', open: 'Could be either' };
const ANSWER = { same: 'Same person', different: 'Different people' };

export function matchesView(refresh) {
  const { pairs, waiting, sure } = model();
  const order = [...pairs].sort((a, b) => a.a.key.localeCompare(b.a.key));
  const START = order.find((pair) => pair.a.name.startsWith('Aigerim'))?.key;
  if (!order.some((pair) => pair.key === current)) current = START ?? order[0].key;
  const pair = order.find((item) => item.key === current);
  const answer = state.decisions.get(pair.key);
  const all = (text) => [{ on: true, text }];
  const [left, right] = pair.name.level ? marks(pair.a.name, pair.b.name) : [all(pair.a.name), all(pair.b.name)];
  const where = (row) => `${listName(row.list)}, row ${row.number}`;

  const decide = (value) => {
    state.decisions.set(pair.key, value);
    const next = order.find((item) => !state.decisions.has(item.key));
    if (next) current = next.key;
    refresh(next ? 'pair-title' : 'pairs-title');
  };
  const undo = (key) => {
    state.decisions.delete(key);
    current = key;
    refresh('pair-title');
  };

  const side = (runs, row) => el('div', { class: 'who' }, el('p', { class: 'big' }, segments(runs)), el('p', { class: 'from' }, where(row)));
  const reasons = (title, list, none) => el('div', {}, el('h3', {}, title), list.length ? el('ul', {}, list.map((text) => el('li', {}, text))) : el('p', {}, none));

  return [
    el('section', { class: 'desk' },
      el('div', { class: 'queue' },
        el('h2', { id: 'pairs-title', tabindex: '-1' }, waiting.length ? 'A Person Decides' : 'All Decided'),
        el('p', {}, waiting.length ? `The rules are not sure about ${say(waiting.length, 'pair', 'pairs')}.` : 'No pair waits any more. Each answer can be taken back.'),
        el('ul', {}, order.map((item) => {
          const done = state.decisions.get(item.key);
          return el('li', {}, el('button', { type: 'button', 'aria-current': item.key === pair.key ? 'true' : null, class: done ? 'done' : null, 'data-focus': `pair:${item.key}`, onclick: () => { current = item.key; refresh(); } },
            el('strong', {}, item.a.name), el('strong', {}, item.b.name), el('span', {}, done ? ANSWER[done] : HINT[item.hint])));
        }))),
      el('article', { class: 'pair' },
        el('h2', { id: 'pair-title', tabindex: '-1' }, 'Is This One Person?'),
        el('div', { class: 'names' }, side(left, pair.a), side(right, pair.b)),
        el('div', { class: 'facts' }, el('table', {},
          el('caption', { class: 'unseen' }, 'The two rows, field by field'),
          el('thead', {}, el('tr', {}, el('td', {}), el('th', { scope: 'col' }, listName(pair.a.list)), el('th', { scope: 'col' }, pair.a.list === pair.b.list ? `The same list, row ${pair.b.number}` : listName(pair.b.list)), el('th', { scope: 'col' }, 'Compared'))),
          el('tbody', {}, pair.facts.map((fact) => el('tr', {}, el('th', { scope: 'row' }, fact.field), el('td', {}, fact.a || el('span', { class: 'none' }, 'Not in this list')), el('td', {}, fact.b || el('span', { class: 'none' }, 'Not in this list')), el('td', {}, el('span', { class: `verdict ${fact.verdict.toLowerCase()}` }, fact.verdict))))))),
        el('div', { class: 'reasons' }, reasons('What Speaks for One Person', pair.forOne, 'Nothing.'), reasons('What Speaks for Two People', pair.forTwo, 'Nothing.')),
        el('div', { class: 'answer' },
          answer
            ? [el('p', {}, el('b', {}, ANSWER[answer]), '. Decided by you. In Salesforce, a log keeps who decided, when and why.'), el('button', { type: 'button', class: 'btn dark', 'data-focus': 'undo', onclick: () => undo(pair.key) }, 'Take It Back')]
            : [el('p', {}, el('b', {}, HINT[pair.hint]), '. You decide.'), el('div', { class: 'both' }, el('button', { type: 'button', class: 'btn', 'data-focus': 'same', onclick: () => decide('same') }, 'Same Person'), el('button', { type: 'button', class: 'btn dark', 'data-focus': 'different', onclick: () => decide('different') }, 'Different People'))]))),
    el('section', { class: 'ruled' },
      el('details', { open, ontoggle: (event) => { open = event.currentTarget.open; } },
        el('summary', {}, el('h2', {}, 'Joined by a Rule'), el('span', {}, `${say(sure.length, 'row', 'rows')}. The reason stands beside each one, and each one can be taken apart again.`)),
        el('div', { class: 'grid', tabindex: '0', role: 'region', 'aria-label': 'Rows joined by a rule' }, el('table', {},
          el('thead', {}, el('tr', {}, ['This Row', 'Joined to', 'Rule', 'Names', ''].map((name) => (name ? el('th', { scope: 'col' }, name) : el('td', {}))))),
          el('tbody', {}, sure.map((item) => el('tr', {}, el('td', {}, el('b', {}, item.b.name), el('small', {}, where(item.b))), el('td', {}, el('b', {}, item.a.name), el('small', {}, where(item.a))), el('td', {}, item.rule), el('td', {}, item.name.note),
            el('td', {}, el('button', { type: 'button', class: 'mini', 'aria-label': `Take apart: ${item.b.name}, ${where(item.b)}`, 'data-focus': `apart:${item.b.key}`, onclick: () => { state.apart.add(item.b.key); refresh('ruled-note'); } }, 'Take Apart'))))))),
        state.apart.size > 0 && el('p', { class: 'apart', id: 'ruled-note', tabindex: '-1' }, `${say(state.apart.size, 'row was', 'rows were')} taken apart by you. `, el('button', { type: 'button', class: 'mini', onclick: () => { state.apart.clear(); refresh('pairs-title'); } }, 'Join Again')))),
  ];
}
