import { Model, PRODUCTS, PEAKS, SEASONS, assumptions, sources, sheets, numbers, evening, largeLoad, productHistory } from './model.js';

const $ = id => document.getElementById(id);
const COLORS = { energy: '--energy', capacity: '--capacity', clean: '--clean', service: '--service' };
const PARTS = { energy: 'Energy', capacity: 'Capacity for the peak', clean: 'Renewable and carbon-free energy', service: 'Service, unpaid bills and overhead' };

// ---------------------------------------------------------------- small helpers

function make(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'vars') for (const [name, value] of Object.entries(v)) node.style.setProperty(name, value);
    else if (k in node && k !== 'list') node[k] = v;
    else node.setAttribute(k, v);
  }
  node.append(...children);
  return node;
}
const sign = text => text.replace('-', '\u2212');
const fixed = (v, n = 1) => { const t = v.toFixed(n); return sign(Number(t) === 0 ? (0).toFixed(n) : t); };
const money = v => sign(`${v < 0 ? '-' : ''}$${Math.abs(Math.round(v)).toLocaleString('en-US')}`);
const million = v => sign(`${v < 0 && Math.abs(v) >= .05 ? '-' : ''}$${Math.abs(v).toFixed(Math.abs(v) < 20 ? 1 : 0)} million`);
const cents = (v, n = 1) => `${fixed(v, n)} ${Math.abs(v).toFixed(n) === (1).toFixed(n) ? 'cent' : 'cents'}`;
const percent = v => `${sign(String(Math.round(v * 100)))}%`;
const signed = v => `${v > 0 ? '+' : ''}${percent(v)}`;
const clock = h => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
const byKey = Object.fromEntries(sources.map((s, i) => [s.key, { ...s, n: i + 1 }]));

// ---------------------------------------------------------------- the settings

const SLIDERS = [
  ['Rates', [
    ['pge_rates', 'PG&E’s rates since January 2026', -.3, .3, .01, signed],
    ['exit_fee', 'Exit fee since January 2026', -.5, .5, .01, signed],
    ['bright_discount', 'Bright Choice below PG&E', 0, .05, .005, v => `${(v * 100).toFixed(1)}%`],
    ['renewable_premium', 'Renewable 100 above PG&E', 0, .03, .0005, v => `${(v * 100).toFixed(2)}¢`],
  ]],
  ['Markets', [
    ['energy_price', 'Energy against the past year', -.5, 1, .05, signed],
    ['capacity_price', 'Capacity, per kW and month', 0, 30, 1, v => `$${v.toFixed(2)}`],
    ['renewable_price', 'Renewable part, per MWh', 0, 80, 1, v => `$${v.toFixed(2)}`],
  ]],
  ['Use of Electricity', [
    ['evening_shift', 'Moved from evening to midday', 0, .3, .01, percent],
    ['home', 'Homes', -.2, .2, .01, signed],
    ['business', 'Businesses', -.2, .2, .01, signed],
  ]],
];
const inputs = {};
const start = { year: 2026, product: PRODUCTS[0], vintage: 2018, peak: PEAKS[0] };
let state = { ...start }, base, values;

for (const [title, rows] of SLIDERS) {
  const box = make('div', {}, make('h3', { textContent: title }));
  for (const [name, label, , , , show] of rows) {
    const input = make('input', { type: 'range', id: name }), out = make('output', { htmlFor: name });
    const row = make('div', { className: 'slide' }, make('label', { htmlFor: name }, make('span', { textContent: label }), out), input);
    input.addEventListener('input', () => { values[name] = near(Number(input.value), base[name]); draw(); });
    inputs[name] = { input, out, row, show };
    box.append(row);
  }
  $('sliders').append(box);
}
const near = (v, target) => Math.abs(v - target) < 1e-6 ? target : v;

function load(year) {
  state.year = year;
  base = { ...numbers(year), evening_shift: 0, home: 0, business: 0 };
  values = { ...base };
  for (const [, rows] of SLIDERS) for (const [name, , low, high, step] of rows) {
    const { input } = inputs[name];
    const from = low + ((base[name] - low) % step + step) % step;   // so that the published value is one of the steps
    input.min = Math.abs(from - low - step) < 1e-9 ? low : from; input.max = high; input.step = step; input.value = base[name];
  }
}

function scenario(v = values) {
  const { home, business, ...rest } = v;
  return { ...rest, peak: state.peak, growth: { home, business } };
}

for (let v = 2017; v <= 2025; v++) $('vintage').append(make('option', { value: v, textContent: v === 2018 ? '2018, like most homes' : v === 2025 ? '2025, the newest' : v }));
$('settings').addEventListener('change', e => {
  if (e.target.name === 'year') load(Number(e.target.value));
  if (e.target.name === 'product') state.product = e.target.value;
  if (e.target.id === 'vintage') state.vintage = Number(e.target.value);
  if (e.target.id === 'peak') state.peak = e.target.value;
  draw();
});
$('settings').addEventListener('submit', e => e.preventDefault());
$('again').addEventListener('click', () => { state = { ...start }; reset(); draw(); });
function reset() {
  load(state.year);
  for (const r of document.querySelectorAll('[name=year]')) r.checked = Number(r.value) === state.year;
  for (const r of document.querySelectorAll('[name=product]')) r.checked = r.value === state.product;
  $('vintage').value = state.vintage;
  $('peak').value = state.peak;
}
const wide = matchMedia('(min-width: 1080px)');
const fold = () => { $('fold').open = wide.matches; };
wide.addEventListener('change', fold);
fold();

// ---------------------------------------------------------------- the pictures

for (const [k, name] of Object.entries(PARTS)) for (const id of k === 'service' ? ['legend'] : ['legend', 'day-legend'])
  $(id).append(make('li', {}, make('i', { vars: { '--c': `var(${COLORS[k]})` } }), name));
for (const id of ['legend', 'day-legend']) $(id).append(make('li', {}, make('i', { className: 'line' }), 'What the group pays Ava'));

const merged = r => ({ energy: r.energy, capacity: r.capacity, clean: r.clean, service: r.service + (r.overhead || 0) });

function fillTrack(track, parts, paid, top) {
  let at = 0;
  Object.entries(parts).forEach(([k, v], i, all) => {
    let bar = track.children[i];
    if (!bar) { bar = make('i', { vars: { '--c': `var(${COLORS[k]})` } }); track.append(bar); }
    bar.className = i === all.length - 1 ? 'last' : '';
    bar.style.setProperty('--a', at / top * 100);
    bar.style.setProperty('--b', Math.max(0, v) / top * 100);
    at += Math.max(0, v);
  });
  const line = track.querySelector('b') || track.appendChild(make('b'));
  line.style.setProperty('--p', Math.max(0, Math.min(paid, top)) / top * 100);
}

function row(list, key, name, small) {
  let item = list.querySelector(`[data-key="${key}"]`);
  if (!item) {
    const button = make('button', { type: 'button', className: 'bar' }, make('span', { className: 'name' }, name, make('small', { textContent: small })),
      make('span', { className: 'track', 'aria-hidden': 'true' }), make('span', { className: 'covers' }));
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => button.setAttribute('aria-expanded', button.getAttribute('aria-expanded') !== 'true'));
    item = make('li', { 'data-key': key }, button, make('p', { className: 'more' }));
    item.dataset.key = key;
    list.append(item);
  }
  return item;
}

function axisTop(rows) { return Math.max(4, Math.ceil(Math.max(...rows.map(r => Math.max(r.cost, r.rate))) / 2 + .02) * 2); }

function drawGroups(model) {
  const rows = model.groups.map(g => ({ g, ...model.group(g, state.product, state.vintage) })), top = axisTop(rows);
  for (const r of rows) {
    const item = row($('groups'), r.g.key, r.g.name, r.g.plan), parts = merged(r);
    fillTrack(item.querySelector('.track'), parts, r.rate, top);
    item.querySelector('.covers').textContent = `covers ${percent(r.rate / r.cost)}`;
    item.querySelector('.more').textContent = `Pays ${cents(r.rate)} and costs ${fixed(r.cost)}: energy ${fixed(parts.energy)}, capacity ${fixed(parts.capacity)}, renewable and carbon-free ${fixed(parts.clean)}, service and overhead ${fixed(parts.service)}. That leaves ${money(r.left_customer_year)} a year for each customer, with ${Math.round(r.g.kwh_month).toLocaleString('en-US')} kWh a month.`;
  }
  const axis = [];
  for (let c = 0; c <= top; c += top > 16 ? 4 : 2) axis.push(make('span', { textContent: `${c}¢`, vars: { '--p': c / top * 100 } }));
  $('groups-axis').replaceChildren(...axis);
  const order = [...rows].sort((a, b) => b.rate / b.cost - a.rate / a.cost), best = order[0], last = order.at(-1);
  const share = r => `${r.g.name} ${r.g.key === 'farmb' || !/s$|Discount$|Plan$|Car$|Lights$/.test(r.g.name) ? 'covers' : 'cover'} ${percent(r.rate / r.cost)}`;
  $('groups-say').textContent = `In a city that joined in ${state.vintage}, on ${state.product}, ${share(best)} of the cost and ${share(last)}.`;

  const head = ['Cents per kWh', 'Plan', 'Pays', 'Energy', 'Capacity', 'Renewable', 'Service', 'Overhead', 'Costs', 'Left', 'Left a year, each'];
  $('groups-table').replaceChildren(
    make('thead', {}, make('tr', {}, ...head.map((h, i) => make('th', { scope: 'col', className: i > 1 ? 'num' : '', textContent: h })))),
    make('tbody', {}, ...rows.map(r => make('tr', {}, make('th', { scope: 'row', textContent: r.g.name }), make('td', { textContent: r.g.plan }),
      ...['rate', 'energy', 'capacity', 'clean', 'service', 'overhead', 'cost', 'left'].map(k => make('td', { className: 'num', textContent: fixed(r[k], 2) })),
      make('td', { className: 'num', textContent: money(r.left_customer_year) })))));
}

function drawTotals(model) {
  const now = model.agency(), before = new Model(scenario(base)).agency(), moved = now.left - before.left;
  const tile = (name, k) => make('div', {}, make('dt', { textContent: name }), make('dd', {}, million(now[k]), make('small', { textContent: `${cents(now[`${k}_cents`])} for each kWh` })));
  $('totals').replaceChildren(tile('Customers pay Ava', 'revenue'), tile('Serving them costs', 'cost'), tile('Left for Ava', 'left'));
  const same = Object.keys(base).every(k => values[k] === base[k]);
  const text = same ? `This is ${state.year}${state.year === 2027 ? ' as Ava’s paper of December 16, 2026 and the state’s forecast describe it' : ' with the published rates and prices'}. A setting that you move shows its effect here.`
    : `Your settings change what is left by ${million(moved).replace(/^\$/, '+$')} a year. Customers pay ${million(Math.abs(now.revenue - before.revenue))} ${now.revenue < before.revenue ? 'less' : 'more'}, and the cost is ${million(Math.abs(now.cost - before.cost))} ${now.cost < before.cost ? 'lower' : 'higher'}.`;
  $('total-say').textContent = text;
  document.querySelector('.echo').replaceChildren(`Left for Ava: ${million(now.left)} a year `, make('span', { textContent: same ? '' : `(${million(moved).replace(/^\$/, '+$')})` }));
}

for (const g of new Model({ ...numbers(2026), peak: PEAKS[0] }).groups) $('day-group').append(make('option', { value: g.key, textContent: `${g.name}, ${g.plan}` }));
$('day-group').value = 'large';
$('day-group').addEventListener('change', () => draw());
$('hour').addEventListener('input', () => drawHour());
let day;

function drawDay(model) {
  const g = model.groups.find(x => x.key === $('day-group').value), clean = model.clean(state.product) / 10, capacity = model.eveningCapacity();
  day = model.day(g, state.product, state.vintage);
  const all = SEASONS.flatMap(s => day[s]), top = Math.max(...all.map(r => Math.max(r.cost, r.price))) * 1.04;
  const low = Math.min(0, ...all.map(r => r.price)) * 1.15, span = top - low;
  $('days').replaceChildren(...SEASONS.map(season => {
    const slots = day[season].map(r => {
      const peak = evening(r.hour) ? capacity : 0, energy = r.cost - clean - peak, slot = make('div', { className: 'slot' });
      let at = Math.min(0, energy);
      for (const [k, v] of [['energy', Math.abs(energy)], ['clean', clean], ['capacity', peak]]) {
        if (v > 0) slot.append(make('i', { vars: { '--c': `var(${COLORS[k]})`, '--a': (at - low) / span * 100, '--b': v / span * 100 } }));
        at += v;
      }
      slot.append(make('b', { vars: { '--p': (r.price - low) / span * 100 } }));
      return slot;
    });
    const plot = make('div', { className: 'plot', 'aria-hidden': 'true', vars: { '--zero': top / span * 100 } }, ...slots);
    const point = e => { const box = plot.getBoundingClientRect(); $('hour').value = Math.max(0, Math.min(23, Math.floor((e.clientX - box.left) / box.width * 24))); drawHour(); };
    plot.addEventListener('pointermove', point);
    plot.addEventListener('pointerdown', point);
    return make('div', { className: 'season' }, make('h3', { textContent: season }), plot, make('div', { className: 'clock', 'aria-hidden': 'true' }, ...['12 AM', '6 AM', '12 PM', '6 PM', '12 AM'].map(x => make('span', { textContent: x }))), make('p'));
  }));
  drawHour();
}

function drawHour() {
  const h = Number($('hour').value), name = `${clock(h)} to ${clock((h + 1) % 24)}`;
  $('hour-name').textContent = name;
  $('hour').setAttribute('aria-valuetext', name);
  document.querySelectorAll('.season').forEach((box, i) => {
    box.querySelectorAll('.slot').forEach((s, k) => s.classList.toggle('on', k === h));
    const r = day[SEASONS[i]][h];
    box.querySelector('p').textContent = r.price < 0 ? `Ava pays the customer ${cents(-r.price)} for each kWh, and the kWh costs Ava ${cents(r.cost)} on top.` : `Pays ${cents(r.price)}, costs ${cents(r.cost)}.`;
  });
}

const past = productHistory();
{
  const top = 3;
  $('years').append(...past.map(y => make('div', { className: 'year' },
    make('span', { className: 'well', 'aria-hidden': 'true' }, make('i', { vars: { '--b': y.cost_gap / top * 100 } }), make('b', { vars: { '--p': y.price_gap / top * 100 } })),
    make('strong', { textContent: y.year }), make('span', { textContent: `pays ${y.price_gap.toFixed(1)}` }), make('span', { textContent: `costs ${y.cost_gap.toFixed(1)}` }))));
  const mean = k => past.reduce((a, y) => a + y[k], 0) / past.length;
  $('steady').textContent = `Over these six years Renewable 100 cost ${mean('cost_gap').toFixed(1)} cents more on average, and customers paid ${mean('price_gap').toFixed(1)} cents more. The price difference moved three times. One steady difference of about ${mean('cost_gap').toFixed(1)} cents would have covered the same years without a change.`;
}

function drawGap(model) {
  const rows = model.groups.map(g => model.productGap(g, state.vintage)), one = rows[0];
  const need = rows.map(r => r.premium_at_cost), low = Math.min(...need).toFixed(2), high = Math.max(...need).toFixed(2);
  $('gap-say').textContent = `With these settings a customer pays ${cents(one.price_gap)} more for Renewable 100, and it costs Ava ${cents(one.cost_gap)} more. ${one.cost_gap >= 0 ? `A premium of ${low === high ? low : `${sign(low)} to ${sign(high)}`} cents above PG&E would match the cost, and it is almost the same for every group.` : ''}`;
}

for (const id of ['mw', 'use']) $(id).addEventListener('input', () => drawNew());
function drawNew() {
  const mw = Number($('mw').value), use = Number($('use').value) / 100, s = scenario(), r = largeLoad(s, mw, use), one = r[state.product];
  $('mw-name').textContent = `${mw} megawatts`;
  $('use-name').textContent = percent(use);
  $('mw').setAttribute('aria-valuetext', `${mw} megawatts`);
  $('use').setAttribute('aria-valuetext', percent(use));
  const parts = one.parts, top = Math.max(4, Math.ceil(Math.max(one.floor, one.rate) / 2 + .02) * 2);
  const item = row($('new-bar'), 'new', 'New Large Customer', 'B-20, highest voltage');
  fillTrack(item.querySelector('.track'), parts, one.rate, top);
  item.querySelector('.covers').textContent = `covers ${percent(one.rate / one.floor)}`;
  item.querySelector('.more').textContent = `Added cost in cents per kWh: energy ${fixed(parts.energy)}, capacity ${fixed(parts.capacity)}, renewable and carbon-free ${fixed(parts.clean)}, scheduling and unpaid bills ${fixed(parts.service)}. ${Math.round(r.gwh).toLocaleString('en-US')} GWh a year.`;
  $('new-say').textContent = one.room >= 0
    ? `On the standard rate this customer pays ${cents(one.rate)} and adds ${fixed(one.floor)} of cost. The room for a tailored rate is ${cents(one.room)}, or ${million(one.left_million)} a year.`
    : `On the standard rate this customer pays ${cents(one.rate)} and adds ${fixed(one.floor)} of cost. There is no room for a discount here: every kWh would cost the other customers ${cents(-one.room)}.`;
}

const TEN = [['pge_rates', 'PG&E’s rates'], ['energy_price', 'Market price of energy'], ['exit_fee', 'Exit fee'], ['capacity_price', 'Price of capacity'], ['renewable_price', 'Price of the renewable part'],
  ['bright_renewable', 'Renewable share of Bright Choice'], ['overhead_cost', 'Overhead'], ['renewable_premium', 'Premium for Renewable 100'], ['service_cost', 'Billing and service'], ['bright_discount', 'Discount for Bright Choice']];
function drawMoves(model) {
  const now = model.agency().left;
  const rows = TEN.map(([k, name]) => {
    const v = values[k], relative = ['pge_rates', 'exit_fee', 'energy_price'].includes(k);
    return { name, change: new Model(scenario({ ...values, [k]: relative ? (1 + v) * 1.1 - 1 : v * 1.1 })).agency().left - now };
  }).sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  const low = Math.min(0, ...rows.map(r => r.change)), high = Math.max(0, ...rows.map(r => r.change)), span = (high - low) || 1;
  $('moves').replaceChildren(...rows.map(r => make('li', {}, make('span', { textContent: r.name }),
    make('span', { className: 'track', 'aria-hidden': 'true', vars: { '--z': -low / span * 100 } }, make('i', { vars: { '--a': (Math.min(0, r.change) - low) / span * 100, '--b': Math.abs(r.change) / span * 100 } })),
    make('strong', { textContent: `${r.change > 0 ? '+' : ''}${fixed(r.change)}` }))));
}

// ---------------------------------------------------------------- checks, inputs, sources

function table(node, head, rows, num = []) {
  node.replaceChildren(make('thead', {}, make('tr', {}, ...head.map((h, i) => make('th', { scope: 'col', className: num.includes(i) ? 'num' : '', textContent: h })))),
    make('tbody', {}, ...rows.map(r => make('tr', {}, ...r.map((c, i) => make(i ? 'td' : 'th', i ? { className: num.includes(i) ? 'num' : '', 'data-head': head[i] } : { scope: 'row' }, c))))));
}
{
  const model = year => new Model({ ...numbers(year), peak: PEAKS[0] }), m26 = model(2026), a = m26.agency(), a27 = model(2027).agency();
  const other = change => new Model({ ...numbers(2027), ...change, peak: PEAKS[0] }).agency().revenue;
  const averages = m26.groups.map(g => [g, m26.group(g).rate, g.published_rate * 100]);
  const close = averages.filter(([, x, y]) => Math.abs(x - y) <= .2).length;
  const link = key => make('a', { href: byKey[key].link, textContent: `Source ${byKey[key].n}` });
  table($('checks'), ['What we compared', 'Here', 'Published', 'Where'], [
    ['Every price on Ava’s nine rate sheets, worked out again from PG&E’s rate and the exit fee', `${sheets.prices.toLocaleString('en-US')} prices`, `${(sheets.prices - sheets.different).toLocaleString('en-US')} agree`, link('ava_rates')],
    ['Average rate of 16 plans', `${close} within 0.2 cents`, 'the two others within 0.8', link('ava_comparison')],
    ['Average cost for each kWh in 2026', cents(a.cost_cents), '9.6 cents', link('ava_budget')],
    ['What is left for Ava of each kWh in 2026', cents(a.left_cents), '\u22121.1 cents', link('ava_budget')],
    ['Energy, capacity and renewable part together', cents((a.energy + a.capacity + a.clean) * 1e8 / m26.sold), '8.6 cents in the adopted budget', link('ava_budget')],
    ['Half a percent more discount for Bright Choice, 2027', million(a27.revenue - other({ bright_discount: .01 })), '$3.0 million', link('ava_paper')],
    ['A quarter of a cent less for Renewable 100, 2027', million(a27.revenue - other({ renewable_premium: .015 })), '$6.9 million', link('ava_paper')],
  ], [1, 2]);
  table($('averages'), ['Cents per kWh', 'Plan', 'Here', 'Published'], averages.map(([g, x, y]) => [g.name, g.plan, x.toFixed(2), y.toFixed(2)]), [2, 3]);

  const shown = v => Number(v).toLocaleString('en-US', { maximumFractionDigits: 4 });
  const unit = (v, u) => u === 'share' ? `${sign((v * 100).toLocaleString('en-US', { maximumFractionDigits: 2 }))}%` : u === '$/year' ? `$${shown(v)}` : u === '$/kWh' ? `$${v}` : u === 'ratio' ? shown(v) : `$${Number(v).toFixed(2)}`;
  table($('inputs'), ['Input', '2026', '2027', 'Source'], assumptions.map(r => [r.meaning.replaceAll("'", '’'), unit(r.year_2026, r.unit), unit(r.year_2027, r.unit),
    byKey[r.source].link ? make('a', { href: byKey[r.source].link, textContent: `Source ${byKey[r.source].n}` }) : 'Invented']), [1, 2]);
  $('sources').append(...sources.map(s => make('li', {}, s.link ? make('a', { href: s.link, textContent: s.title.replaceAll("'", '’') }) : s.title.replaceAll("'", '’'), `. ${s.publisher}, ${s.date}.`)));
}

// ---------------------------------------------------------------- everything follows the settings

let waiting;
function draw() {
  for (const [name, { out, row: line, input, show }] of Object.entries(inputs)) {
    out.textContent = show(values[name]);
    input.setAttribute('aria-valuetext', show(values[name]));
    line.classList.toggle('moved', values[name] !== base[name]);
  }
  const model = new Model(scenario());
  drawGroups(model);
  drawTotals(model);
  drawDay(model);
  drawGap(model);
  drawNew();
  clearTimeout(waiting);
  waiting = setTimeout(() => drawMoves(model), 120);
}
reset();
draw();
