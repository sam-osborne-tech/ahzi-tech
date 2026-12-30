import { lists, programs } from './data.js';
import { countryName } from './countries.js';
import { longDate, rows } from './clean.js';
import { choice, el, say } from './dom.js';

const view = { list: 'rosters', clean: false, kind: 'One spelling for each country' };

const cleanColumns = {
  rosters: [['Name', (row) => row.name, 0], ['Country', (row) => countryName[row.country], 1], ['Program', (row) => programs[row.program], 2], ['Year', (row) => row.year, 2], ['Arrival', (row) => row.date && longDate(row.date), 3], ['Email', (row) => row.email, 4]],
  database: [['Name', (row) => row.name, 0], ['Country', (row) => countryName[row.country], 2], ['Program', (row) => programs[row.program], 3], ['Year', (row) => row.year, 4], ['Email', (row) => row.email, 5], ['Job Title', (row) => row.title, 6], ['Organization', (row) => row.org, 7], ['Field of Work', (row) => row.field, 8]],
  signups: [['Name', (row) => row.name, 0], ['Country', (row) => countryName[row.country], 2], ['Program', (row) => programs[row.program] ?? 'Not known', 3], ['Year', (row) => row.year, 3], ['Email', (row) => row.email, 1], ['Signed Up', (row) => longDate(row.date), 4]],
  guests: [['Name', (row) => row.name, 0], ['Organization', (row) => row.org, 1], ['Email', (row) => row.email, 2], ['Event', (row) => row.event, 3], ['Date', (row) => longDate(row.date), 4], ['Status', (row) => row.status, 5]],
};

const kindsOf = (id) => {
  const found = new Map();
  for (const row of rows.filter((item) => item.list === id)) {
    for (const fix of row.fixes.flat()) {
      if (!found.has(fix.kind)) found.set(fix.kind, { kind: fix.kind, gap: fix.gap, count: 0, example: fix.note });
      found.get(fix.kind).count += 1;
    }
  }
  return [...found.values()].sort((a, b) => Boolean(a.gap) - Boolean(b.gap) || a.count - b.count);
};

export function listsView(refresh) {
  const list = lists.find((item) => item.id === view.list);
  const mine = rows.filter((row) => row.list === list.id);
  const kinds = kindsOf(list.id);
  if (!kinds.some((item) => item.kind === view.kind)) view.kind = kinds[0]?.kind ?? '';
  const chosen = kinds.find((item) => item.kind === view.kind);
  const set = (changes) => {
    Object.assign(view, changes);
    refresh();
  };

  const columns = cleanColumns[list.id];
  const flagged = (row, column) => row.fixes[column]?.find((fix) => fix.kind === view.kind);
  const head = view.clean ? columns.map(([name]) => name) : list.columns;
  const body = mine.map((row) => {
    const cells = view.clean
      ? columns.map(([name, read, column]) => {
        const fix = flagged(row, column);
        const was = fix && !fix.gap && !(name === 'Year' && view.kind.includes('program')) ? row.raw[column] : '';
        return el('td', { class: fix && (was || fix.gap) ? 'hit' : null }, read(row) || el('span', { class: 'none' }, 'Missing'), was && el('small', {}, `was ${was}`));
      })
      : row.raw.map((text, column) => {
        const fix = flagged(row, column);
        return el('td', { class: fix ? 'hit' : null, title: fix?.note }, text || el('span', { class: 'none' }, 'empty'));
      });
    return el('tr', {}, el('th', { scope: 'row' }, String(row.number)), cells);
  });

  return [
    el('section', { class: 'lists' },
      el('div', { class: 'files', role: 'group', 'aria-label': 'Lists' }, lists.map((item) => el('button', { type: 'button', 'aria-pressed': String(item.id === list.id), 'data-focus': `file:${item.id}`, onclick: () => set({ list: item.id }) },
        el('strong', {}, item.name), el('span', {}, `${item.kind}, ${say(item.rows.length, 'row', 'rows')}`)))),
      el('div', { class: 'sheet' },
        el('div', { class: 'sheet-top' },
          el('h2', {}, view.clean ? 'After Cleaning' : 'As the List Came'),
          choice('Show', [[false, 'As It Came'], [true, 'After Cleaning']], view.clean, (clean) => set({ clean }))),
        el('div', { class: `grid${view.clean ? '' : ' raw'}`, tabindex: '0', role: 'region', 'aria-label': `${list.name}, table` },
          el('table', {}, el('caption', { class: 'unseen' }, `${list.name}, ${view.clean ? 'after cleaning' : 'as it came'}`),
            el('thead', {}, el('tr', {}, el('td', { class: 'corner' }, el('span', { class: 'unseen' }, 'Row')), head.map((name) => el('th', { scope: 'col' }, name)))),
            el('tbody', {}, body)))),
      el('div', { class: 'fixes' },
        el('h2', {}, 'What the Cleaning Does'),
        el('p', {}, 'The list itself is never changed. Choose a point to see the cells.'),
        el('ul', {}, kinds.map((item) => el('li', {}, el('button', { type: 'button', class: item.gap ? 'gap' : null, 'aria-pressed': String(item.kind === view.kind), 'data-focus': `kind:${item.kind}`, onclick: () => set({ kind: item.kind }) },
          el('span', {}, item.kind), el('b', {}, String(item.count)))))),
        chosen && el('p', { class: 'example', role: 'status' }, chosen.gap ? chosen.example : `For example: ${chosen.example}`))),
  ];
}
