// Where the County's Money Goes: the County's open budget table, one level at a time.
import { OPEN, $, h, ask, rows, quote, say, save, read_choices, keep_choices, sorry } from './lib.js';

const TABLE = `${OPEN}Open_Budget_AppropriationI/FeatureServer/0/query`;
// Each level: the field in the County's table, the key in the address of the page, and the words for its parts.
const LEVELS = [
  { field: 'Function_', key: 'area', parts: 'area of work', title: 'By Area of Work' },
  { field: 'Department', key: 'department', parts: 'department', title: 'By Department' },
  { field: 'Budget_Unit', key: 'unit', parts: 'budget unit', title: 'By Budget Unit' },
  { field: 'Expenditure_Category', key: 'kind', parts: 'kind of spending', title: 'By Kind of Spending' },
];
const sum = (field, name) => ({ statisticType: 'sum', onStatisticField: field, outStatisticFieldName: name });
const SUMS = JSON.stringify([sum('Adopted_Budget', 'adopted'), sum('Adjusted_Budget', 'adjusted')]);
const span = (year) => `${year - 1}-${String(year).slice(2)}`;

const answer = $('#answer'), years_box = $('#years');
let choices = read_choices(), turn = 0, now;

const whole = (n) => `$${Math.abs(n).toLocaleString('en-US')}`;
function money(n) {
  const a = Math.abs(n), sign = n < 0 ? '\u2212' : '';
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(a >= 1e10 ? 1 : 2)} billion`;
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(a >= 1e8 ? 0 : 1)} million`;
  return `${sign}$${Math.round(a / 1e3).toLocaleString('en-US')},000`;
}

/** Sums of one level for every year, inside the choices made so far. */
async function level(index, path) {
  const field = LEVELS[index].field;
  const where = path.map(([key, value]) => `${LEVELS.find((one) => one.key === key).field} = ${quote(value)}`).join(' AND ') || '1=1';
  const what = path.length ? `${path.at(-1)[1]}, sums ${LEVELS[index].title.toLowerCase()}` : 'The whole budget, sums by area of work';
  const data = await ask(what, TABLE, { where, groupByFieldsForStatistics: `Budget_Fiscal_Year,${field}`, outStatistics: SUMS });
  const parts = new Map(), years = new Set();
  for (const row of rows(data)) {
    const year = Number(row.Budget_Fiscal_Year), name = row[field] || 'No Name in the Table';
    years.add(year);
    if (!parts.has(name)) parts.set(name, { name, adopted: {}, adjusted: {} });
    parts.get(name).adopted[year] = row.adopted; parts.get(name).adjusted[year] = row.adjusted;
  }
  return { index, path, years: [...years].sort(), parts: [...parts.values()] };
}

async function search() {
  const mine = ++turn;
  answer.setAttribute('aria-busy', 'true');
  try {
    const path = LEVELS.slice(0, 3).filter(({ key }) => choices[key]).map(({ key }) => [key, choices[key]]);
    let index = path.length ? LEVELS.findIndex(({ key }) => key === path.at(-1)[0]) + 1 : 0;
    const every = await level(0, []);
    let view = await level(index, path);
    // A department with one budget unit goes straight to the kinds of spending.
    while (view.parts.length === 1 && index < 3) { index++; view = await level(index, path); }
    if (mine !== turn) return;
    now = { ...view, all: every.years }; draw();
  } catch { if (mine === turn) sorry(answer, search); }
  finally { if (mine === turn) answer.removeAttribute('aria-busy'); }
}

const total = (year, field = 'adopted') => now.parts.reduce((n, part) => n + (part[field][year] || 0), 0);
const link = (extra) => `#${new URLSearchParams(Object.entries({ year: choices.year, ...extra }).filter(([, v]) => v))}`;
const upTo = (path) => Object.fromEntries(path);

function draw() {
  const year = now.all.includes(Number(choices.year)) ? Number(choices.year) : now.all.at(-1), before = now.all.includes(year - 1) ? year - 1 : null;
  const here = LEVELS[now.index], name = now.path.at(-1)?.[1], all = total(year), earlier = before && total(before), change = before ? all - earlier : 0;
  const parts = now.parts.map((part) => ({ ...part, n: part.adopted[year] || 0, was: before ? part.adopted[before] || 0 : null })).filter((part) => part.n || part.was).sort((a, b) => b.n - a.n);
  const minus = parts.some((part) => part.n < 0), top = Math.max(...parts.map((part) => Math.abs(part.n)), 1);
  choices.year = String(year); keep_choices({ ...upTo(now.path), year: choices.year });

  $('#total').replaceChildren(h('b', {}, money(all)), ` ${name ? `for ${name}` : 'for the whole County'} in ${span(year)}`);
  drawYears(year);

  const biggest = parts[0], cents = Math.round(biggest?.n / all * 100);
  const line = [!minus && all > 0 && parts.length > 1 && `${biggest.name} takes the largest part, ${cents} cents of every dollar.`,
    before && change && `The sum is ${money(Math.abs(change))} ${change < 0 ? 'lower' : 'higher'} than in ${span(before)}.`].filter(Boolean).join(' ');
  answer.replaceChildren(...[
    now.path.length > 0 && h('nav', { class: 'way', 'aria-label': 'The way back' }, h('a', { href: link({}) }, 'Whole County'),
      now.path.slice(0, -1).map((step, i) => h('a', { href: link(upTo(now.path.slice(0, i + 1))) }, step[1])), h('span', { 'aria-current': 'page' }, name)),
    h('h2', {}, here.title), h('p', { class: 'line' }, line),
    h('table', { class: 'bars' }, h('caption', { class: 'hidden' }, `${name || 'The whole County'}, adopted budget ${span(year)}, ${here.title.toLowerCase()}`),
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, here.parts[0].toUpperCase() + here.parts.slice(1)), h('th', { scope: 'col', class: 'track' }, h('span', { class: 'hidden' }, 'Bar')), h('th', { scope: 'col' }, `Budget ${span(year)}`), before && h('th', { scope: 'col' }, `Change from ${span(before)}`))),
      h('tbody', {}, parts.map((part) => h('tr', {},
        h('th', { scope: 'row' }, now.index < 3 && part.n ? h('a', { href: link({ ...upTo(now.path), [here.key]: part.name }) }, part.name) : part.name),
        h('td', { class: 'track', 'aria-hidden': 'true' }, h('i', { class: part.n < 0 ? 'less' : '', vars: { size: Math.abs(part.n) / top } })),
        h('td', { title: `${part.n < 0 ? 'minus ' : ''}${whole(part.n)}` }, money(part.n)),
        before && h('td', { class: 'soft' }, part.was === part.n ? 'No change' : part.was === 0 ? 'New' : `${part.n > part.was ? '+' : '\u2212'}${money(Math.abs(part.n - part.was))}`))))),
    minus && h('p', { class: 'soft' }, 'A minus sign means that this unit charges the cost to other units or funds.'),
    h('button', { type: 'button', class: 'more', onclick: () => save(`county-budget-${(name || 'whole-county').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`, [here.parts, ...now.all.flatMap((y) => [`adopted ${span(y)}`, `adjusted ${span(y)}`])], now.parts.map((part) => [part.name, ...now.all.flatMap((y) => [part.adopted[y] || 0, part.adjusted[y] || 0])])) }, 'Save This Table as a File'),
  ].filter(Boolean));
  say(`${name || 'The whole County'}, ${span(year)}: ${money(all)}. ${line}`);
}

// The three years stand side by side, and each one is a choice.
function drawYears(year) {
  const sums = now.all.map((y) => total(y)), top = Math.max(...sums, 1), focus = years_box.contains(document.activeElement);
  years_box.replaceChildren(h('legend', {}, 'Choose a Fiscal Year'), h('div', {}, now.all.map((y, i) => h('label', {},
    h('input', { type: 'radio', name: 'year', value: y, checked: y === year, onchange: () => { choices.year = String(y); draw(); } }),
    h('span', { class: 'column', vars: { size: Math.max(sums[i], 0) / top } }, h('b', {}, money(sums[i]).replace(' billion', 'B').replace(' million', 'M'))), h('span', { class: 'foot' }, span(y))))));
  if (focus) years_box.querySelector(':checked').focus();
}

addEventListener('hashchange', () => { choices = read_choices(); search().then(() => { $('#answer h2')?.scrollIntoView({ block: 'nearest' }); }); });

// The list of departments, so that a reader who knows the name can go straight there.
async function departments() {
  try {
    const data = await ask('The names of all departments', TABLE, { where: '1=1', groupByFieldsForStatistics: 'Department', outStatistics: JSON.stringify([sum('Adopted_Budget', 'adopted')]) });
    const names = rows(data).map((row) => row.Department).filter(Boolean).sort((a, b) => a.localeCompare(b)), pick = $('#department');
    pick.append(...names.map((one) => h('option', { value: one }, one)));
    pick.addEventListener('change', () => { if (pick.value) { location.hash = link({ department: pick.value }); pick.value = ''; } });
  } catch { $('#pick').hidden = true; }
}
search(); departments();
