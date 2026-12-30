// The same calculation as download/rate-tool/rate_tool.py, so that the page can answer at once.
import raw from './data.js';

export const PRODUCTS = ['Bright Choice', 'Renewable 100'];
export const PEAKS = ['highest hour', 'three highest hours', '4 to 9 PM swing'];
export const SEASONS = ['Spring', 'Summer', 'Fall and Winter'];
export const { groups, assumptions, sources, sheets } = raw;

const HOURS = 8760, MONTHS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
export const evening = h => h >= 16 && h < 21, midday = h => h >= 9 && h < 14;
const isSummer = m => m >= 6 && m <= 9, isSpring = m => m >= 3 && m <= 5;

const unpack = (text, Kind) => new Kind(Uint8Array.from(atob(text), c => c.charCodeAt(0)).buffer);
const price = Float64Array.from(unpack(raw.price, Int16Array), v => v / 100);
const shapes = Object.fromEntries(Object.entries(raw.shapes).map(([name, text]) => {
  const values = unpack(text, Uint16Array);
  let total = 0;
  for (const v of values) total += v;
  return [name, Float64Array.from(values, v => v / total)];
}));

const month = new Uint8Array(HOURS);
const first = new Date(`${raw.first}T00:00:00Z`).getTime();
for (let i = 0; i < HOURS; i++) month[i] = new Date(first + Math.floor(i / 24) * 864e5).getUTCMonth() + 1;
const evenings = Object.fromEntries(MONTHS.map(m => [m, []]));
for (let i = 0; i < HOURS; i++) if (evening(i % 24)) evenings[month[i]].push(i);

export function numbers(year) {
  return Object.fromEntries(assumptions.map(a => [a.name, Number(a[`year_${year}`])]));
}

export function pricePeriod(rate, m, h) {
  const season = isSummer(m) ? 'Summer' : 'Winter';
  if (rate === 'E1' || rate === 'LS' || rate === 'TC1') return 'Flat';
  if (rate.startsWith('AG')) return `${h >= 17 && h < 20 ? 'Peak' : 'Off-Peak'} ${season}`;
  if (evening(h)) return `Peak ${season}`;
  if (rate === 'ETOUC') return `Off-Peak ${season}`;
  if (rate === 'EV2' || rate === 'EELEC') return `${h === 15 || h >= 21 ? 'Part-Peak' : 'Off-Peak'} ${season}`;
  if (isSpring(m) && midday(h)) return 'Super-Off-Peak Winter';
  if (season === 'Summer' && rate !== 'B6' && (h === 14 || h === 15 || h === 21 || h === 22)) return 'Part-Peak Summer';
  return `Off-Peak ${season}`;
}

const DEMAND = { 'Peak Summer': 'Max Peak Demand Summer', 'Peak Winter': 'Max Peak Demand Winter', 'Part-Peak Summer': 'Max Part-Peak Demand' };

function shapeLoad(g, shift) {
  const share = shapes[g.shape], load = new Float64Array(HOURS), year = g.kwh_month * 12;
  for (let i = 0; i < HOURS; i++) load[i] = share[i] * year;
  if (shift) {
    for (let day = 0; day < HOURS; day += 24) {
      let part = 0;
      for (let h = 16; h < 21; h++) part += load[day + h];
      part *= shift;
      for (let h = 16; h < 21; h++) load[day + h] *= 1 - shift;
      for (let h = 9; h < 14; h++) load[day + h] += part / 5;
    }
  }
  return load;
}

function bill(g, load) {
  const named = {}, use = {}, top = {};
  for (const m of MONTHS) named[m] = Array.from({ length: 24 }, (_, h) => pricePeriod(g.rate, m, h));
  for (let i = 0; i < HOURS; i++) {
    const m = month[i], period = named[m][i % 24], kwh = load[i];
    use[period] = (use[period] || 0) + kwh;
    const months = top[period] || (top[period] = {});
    if (kwh > (months[m] || 0)) months[m] = kwh;
  }
  for (const [period, months] of Object.entries(top)) {
    const charge = DEMAND[period];
    if (charge && charge in raw.pge[g.rate]) for (const kw of Object.values(months)) use[charge] = (use[charge] || 0) + kw;
  }
  return use;
}

const known = new Map();   // the slow part depends only on the group's size, its shape and the evening shift
function prepared(g, shift) {
  const id = [g.key, g.kwh_month, shift].join();
  if (!known.has(id)) {
    if (known.size > 120) known.clear();
    const load = shapeLoad(g, shift);
    let year = 0, market = 0;
    for (let i = 0; i < HOURS; i++) { year += load[i]; market += load[i] * price[i]; }
    known.set(id, { load, year, market: market / 1000, use: bill(g, load) });
  }
  return known.get(id);
}

export class Model {
  // s: the numbers of assumptions, plus evening_shift, growth and peak
  constructor(s, extra = []) {
    this.s = s;
    this.groups = groups.map(g => ({ ...g, accounts: g.accounts * (1 + (s.growth?.[g.kind] || 0)) })).concat(extra);
    this.of = Object.fromEntries(this.groups.map(g => [g.key, prepared(g, s.evening_shift || 0)]));
    this.sold = this.groups.reduce((a, g) => a + g.accounts * this.of[g.key].year, 0);
    this.count = this.groups.reduce((a, g) => a + g.accounts, 0);
    this.system = new Float64Array(HOURS);
    for (const g of this.groups) {
      const { load } = this.of[g.key];
      for (let i = 0; i < HOURS; i++) this.system[i] += g.accounts * load[i];
    }
    this.carry();
  }

  carry() {
    const { s, system } = this, each = s.capacity_price * (1 + s.capacity_reserve) * s.losses;
    const top = MONTHS.map(m => [...evenings[m]].sort((a, b) => system[b] - system[a] || a - b).slice(0, 3));
    this.peakHour = top.map(t => t[0]);
    this.capacityTotal = each * this.peakHour.reduce((a, i) => a + system[i], 0);
    const carried = load => top.reduce((a, t) => {
      if (s.peak === PEAKS[1]) return a + (load[t[0]] + load[t[1]] + load[t[2]]) / 3;
      if (s.peak === PEAKS[2]) {
        const day = t[0] - t[0] % 24, window = load.subarray(day + 16, day + 21);
        return a + Math.max(...window) - Math.min(...window);
      }
      return a + load[t[0]];
    }, 0);
    const own = Object.fromEntries(this.groups.map(g => [g.key, carried(this.of[g.key].load)]));
    const whole = this.groups.reduce((a, g) => a + g.accounts * own[g.key], 0);
    this.capacity = Object.fromEntries(Object.entries(own).map(([k, v]) => [k, this.capacityTotal * v / whole]));
  }

  price(rate, period, product, vintage) {
    const s = this.s, demand = raw.perKw.includes(period), base = raw.pge[rate][period] * (1 + s.pge_rates);
    const fee = demand ? 0 : raw.fee[rate][vintage] * (1 + s.exit_fee);
    return product === PRODUCTS[0] ? base * (1 - s.bright_discount) - fee : base + (demand ? 0 : s.renewable_premium) - fee;
  }

  revenue(g, product, vintage) {
    return Object.entries(this.of[g.key].use).reduce((a, [period, n]) => a + n * this.price(g.rate, period, product, vintage), 0);
  }

  clean(product) {   // dollars per MWh
    const s = this.s;
    return product === PRODUCTS[0] ? s.bright_renewable * s.renewable_price + s.bright_carbon_free * s.carbon_free_price : s.renewable_price;
  }

  cost(g, product, revenue) {
    const s = this.s, { year, market } = this.of[g.key];
    return {
      energy: market * (1 + s.energy_price) * s.losses,
      capacity: this.capacity[g.key],
      clean: year / 1000 * this.clean(product),
      service: s.service_cost / this.count + s.scheduling_cost * year / this.sold + s.unpaid * revenue,
      overhead: s.overhead_cost * year / this.sold,
    };
  }

  group(g, product = PRODUCTS[0], vintage = 2018) {
    const paid = this.revenue(g, product, vintage), cost = this.cost(g, product, paid), year = this.of[g.key].year;
    const full = cost.energy + cost.capacity + cost.clean + cost.service + cost.overhead, cents = 100 / year, out = { rate: paid * cents };
    for (const k in cost) out[k] = cost[k] * cents;
    return Object.assign(out, { cost: full * cents, left: (paid - full) * cents, left_direct: (paid - full + cost.overhead) * cents, left_customer_year: paid - full });
  }

  agency() {
    const s = this.s, mix = [2018, 2021, 2025].map(v => [v, s[`share_${v}`]]);
    const out = { sold_gwh: this.sold / 1e6, peak_mw: Math.max(...this.peakHour.map(i => this.system[i])) / 1000, revenue: 0, exit_fee: 0, energy: 0, capacity: 0, clean: 0, service: 0, overhead: 0 };
    for (const g of this.groups) {
      PRODUCTS.forEach((product, i) => {
        const share = i ? g.renewable_100 : 1 - g.renewable_100;
        const paid = mix.reduce((a, [v, part]) => a + part * this.revenue(g, product, v), 0);
        out.revenue += g.accounts * share * paid / 1e6;
        for (const [k, v] of Object.entries(this.cost(g, product, paid))) out[k] += g.accounts * share * v / 1e6;
      });
      out.exit_fee += g.accounts * this.of[g.key].year * mix.reduce((a, [v, part]) => a + part * raw.fee[g.rate][v], 0) * (1 + s.exit_fee) / 1e6;
    }
    out.cost = out.energy + out.capacity + out.clean + out.service + out.overhead;
    out.left = out.revenue - out.cost;
    for (const k of ['revenue', 'exit_fee', 'cost', 'left']) out[`${k}_cents`] = out[k] * 1e8 / this.sold;
    return out;
  }

  productGap(g, vintage = 2018) {
    const s = this.s, [bright, renewable] = PRODUCTS.map(p => this.revenue(g, p, vintage) * 100 / this.of[g.key].year);
    const extra = (this.clean(PRODUCTS[1]) - this.clean(PRODUCTS[0])) / 10, discount = renewable - bright - 100 * s.renewable_premium;
    return { price_gap: renewable - bright, cost_gap: extra, premium_at_cost: extra - discount };
  }

  eveningCapacity() {   // the cost of capacity spread over the hours from 4 to 9 PM, cents per kWh
    let sold = 0;
    for (let i = 0; i < HOURS; i++) if (evening(i % 24)) sold += this.system[i];
    return this.capacityTotal / sold * 100;
  }

  day(g, product = PRODUCTS[0], vintage = 2018) {
    const s = this.s, { load } = this.of[g.key], capacity = this.eveningCapacity(), flat = this.clean(product) / 10;
    const sums = SEASONS.map(() => Array.from({ length: 24 }, () => [0, 0, 0, 0]));
    const paid = Object.fromEntries(MONTHS.map(m => [m, Array.from({ length: 24 }, (_, h) => this.price(g.rate, pricePeriod(g.rate, m, h), product, vintage))]));
    for (let i = 0; i < HOURS; i++) {
      const m = month[i], h = i % 24, cell = sums[isSpring(m) ? 0 : isSummer(m) ? 1 : 2][h], kwh = load[i];
      cell[0] += 1; cell[1] += kwh; cell[2] += kwh * paid[m][h]; cell[3] += kwh * price[i] / 1000;
    }
    return Object.fromEntries(SEASONS.map((name, k) => [name, sums[k].map(([n, kwh, dollars, market], h) => ({
      hour: h, kwh: kwh / n, price: 100 * dollars / kwh,
      cost: 100 * market * (1 + s.energy_price) * s.losses / kwh + flat + (evening(h) ? capacity : 0),
    }))]));
  }
}

export function largeLoad(s, megawatts = 20, use = 1, vintage = 2025) {
  const g = { key: 'new', name: 'New Large Customer', kind: 'new', plan: 'B-20 Transmission', rate: 'B20T', shape: 'flat', kwh_month: megawatts * 1000 * use * 730, accounts: 1, renewable_100: 0 };
  const before = new Model(s), after = new Model(s, [g]), year = after.of.new.year;
  const out = { megawatts, gwh: year / 1e6 };
  for (const product of PRODUCTS) {
    const paid = after.revenue(g, product, vintage), added = after.cost(g, product, paid), cents = 100 / year, rate = paid * cents;
    const parts = { energy: added.energy * cents, capacity: (after.capacityTotal - before.capacityTotal) * cents, clean: added.clean * cents };
    const sum = parts.energy + parts.capacity + parts.clean;
    const floor = (sum + s.scheduling_cost * 100 / after.sold) / (1 - s.unpaid);
    parts.service = floor - sum;
    out[product] = { rate, ...parts, parts, floor, room: rate - floor, left_million: (rate - floor) / cents / 1e6 };
  }
  return out;
}

export function productHistory() {
  const renewable = numbers(2026).bright_renewable;
  return raw.history.map(r => ({
    year: Number(r.year), cost_gap: (1 - renewable) * r.renewable_price / 10,
    price_gap: 100 * (r.bright_discount * r.customer_rate + Number(r.renewable_premium)),
  }));
}
