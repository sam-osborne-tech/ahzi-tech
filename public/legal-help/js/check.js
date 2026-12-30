// The test set. It runs the same search as the visitor's page, live, and hides no miss.
import { NAMED, TOLD } from './tests.js';
import { find } from './search.js';
import { PAGES } from './pages.js';
import { $, h, tell } from './dom.js';
const name = id => PAGES.find(p => p.id === id).title;
const STATE = { sure: 'said “fits”', maybe: 'said “not sure”', nopage: 'said “no page for this”', notlegal: 'said “may not be legal”', none: 'said “found nothing”' };
let onlyMisses = true, done = null;
const run = set => set.map(([lang, text, want]) => { const r = find(text), two = r.list.slice(0, 2).map(x => x.p.id); return { lang, text, want, two, state: r.state, ok: want.length ? want.some(w => two.includes(w)) : !r.list.length }; });
const sum = (rows, lang) => { const x = rows.filter(r => !lang || r.lang === lang); return `${x.filter(r => r.ok).length} of ${x.length}`; };
export function check() {
  const go = () => { done = { named: run(NAMED), told: run(TOLD) }; check(); $('#score').focus(); tell(`${sum(done.named)} and ${sum(done.told)} right.`); };
  $('#check').replaceChildren(h('div', { class: 'head' }, h('h1', { tabindex: -1 }, 'Test Set'), h('p', { class: 'lead' }, 'A search earns trust with sentences whose right answer is known beforehand. These are our own invented sentences. In the project they come from your offices and your testers, and the set grows with every mistake that someone reports.'), h('p', { class: 'buttons' }, h('button', { type: 'button', onclick: go }, done ? 'Run It Again' : `Run All ${NAMED.length + TOLD.length} Sentences`))),
    done && h('div', { class: 'results' }, h('h2', { id: 'score', tabindex: -1 }, 'The Right Page Among the First Two'),
      h('div', { class: 'scores' }, score('Sentences that name the trouble', done.named, 'The word list was improved with these. They show that nothing broke, not how good the list is.'), score('Sentences that only tell what happened', done.told, `Written afterwards, tried once, and left as they are. ${done.told.some(r => !r.ok && r.state === 'sure') ? 'Some misses claimed to fit.' : 'In no miss did the page claim that a page fits.'} This is the limit of a word list, and the reason why the real Portal asks FETCH and an AI model.`)),
      h('p', { class: 'tick' }, (() => { const e = h('input', { type: 'checkbox', id: 'misses', onchange: () => { onlyMisses = e.checked; check(); $('#misses').focus(); } }); e.checked = onlyMisses; return e; })(), h('label', { for: 'misses' }, 'Show only the misses')),
      h('div', { class: 'scroll', tabindex: 0, role: 'region', 'aria-label': 'Sentences and results' }, h('table', { class: 'grid tests' }, h('thead', {}, h('tr', {}, ['Sentence', 'Right page', 'First two found', 'The page'].map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, [...done.told, ...done.named].filter(r => !onlyMisses || !r.ok).map(r => h('tr', { class: r.ok ? 'ok' : 'miss' }, h('th', { scope: 'row', lang: r.lang }, r.text), h('td', {}, r.want.length ? r.want.map(name).join('; or ') : 'No page on LawHelp'), h('td', {}, r.two.length ? r.two.map(name).join('; ') : 'None'), h('td', {}, STATE[r.state]))))))));
}
const score = (title, rows, note) => h('div', { class: 'score' }, h('h3', {}, title), h('p', { class: 'n' }, sum(rows)), h('p', { class: 'small' }, `English ${sum(rows, 'en')}, Spanish ${sum(rows, 'es')}`), h('p', {}, note));
