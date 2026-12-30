// The three systems behind the search bar, played by this page.
// Each one answers after its own time and in the shape of the real system:
//   catalog   SearchAPI?method=searchLite of Aspen Discovery
//   calendar  GET /v3/attend/events of Communico, from a copy taken every 15 minutes
//   website   the library's own pages
// The field "extra" in the data files is ours. The real answers do not have it.
import { load, readDate, addDays, today, monday } from './shared.js';

export const systems = { catalog: 'normal', calendar: 'normal' };
export const LIMIT = 4000;                                    // so long we wait for the catalog
const TIME = { website: 120, calendar: 220, normal: 1000, slow: 3000 };
const wait = ms => new Promise(done => setTimeout(done, ms));

// ---- Words
const SAME = [
  [/\bstory ?times?\b/g, 'story time'], [/\be ?books?\b/g, 'ebook'], [/\b(e ?)?audio ?books?\b/g, 'audiobook'],
  [/\b(kids?|child|children)\b/g, 'children'], [/\b(films?|dvds?)\b/g, 'movie'], [/\b(internet|wireless|wi fi)\b/g, 'wifi'],
  [/\b(dino|dinos)\b/g, 'dinosaur'], [/\b(genealogy|ancestors?|ancestry)\b/g, 'family history'], [/\b(fines?)\b/g, 'fees'],
  [/\b(comics?|manga)\b/g, 'graphic novel'], [/\b(photocopy|copies|copier)\b/g, 'copy'], [/\b(irs)\b/g, 'tax'], [/\bcv\b/g, 'resume']
];
const SMALL = new Set('a an and at by for from in is it my of on or the to with your'.split(' '));
export function plain(s) {
  s = s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  for (const [from, to] of SAME) s = s.replace(from, to);
  return s;
}
// garden, gardens, gardening and gardener share one stem
function stem(w) {
  if (/(s|x|z|ch|sh)es$/.test(w) && w.length > 4) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  const m = w.match(/^(.*[aeiouy].*)(ing|er|ed)$/);
  if (m && m[1].length > 2) w = m[1];
  if (w.length > 3) w = w.replace(/(ie|y)$/, 'i').replace(/e$/, '').replace(/([^aeiouls])\1$/, '$1');
  return w;
}
function record(data, fields) {
  const words = new Map();
  for (const [text, weight] of fields)
    for (const w of plain(text).split(' ')) if (w && !(words.get(w) >= weight)) words.set(w, weight);
  return { data, words: [...words].map(([w, weight]) => [w, stem(w), weight]) };
}
function hit(rec, w) {
  const s = stem(w);
  let best = 0;
  for (const [word, st, weight] of rec.words) {
    if (word === w) best = Math.max(best, weight * 1.1);
    else if (st === s) best = Math.max(best, weight);
    else if (w.length > 2 && word.startsWith(w)) best = Math.max(best, weight * 0.6);
  }
  return best;
}

// ---- Reading the three files, once
let ready;
export function prepare() {
  return ready ||= Promise.all([load('catalog'), load('calendar'), load('website')]).then(([c, e, w]) => {
    const shift = Math.round((monday(today()) - readDate(e.data.startDate)) / 864e5);
    const move = s => { const d = addDays(readDate(s), shift); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}${s.slice(10)}`; };
    const books = c.result.items.map(i => record(i, [[i.title, 10], [i.author, 7], [i.extra.subjects.join(' '), 6], [Object.keys(i.itemList).join(' '), 3], [i.summary, 2]]));
    const events = e.data.entries.map(x => record({ ...x, eventStart: move(x.eventStart), eventEnd: move(x.eventEnd) },
      [[x.title, 10], [x.searchTags.join(' '), 6], [x.types.join(' '), 5], [`${x.subTitle} ${x.locationName}`, 4], [x.shortDescription, 2]]));
    const pages = w.pages.map(p => record(p, [[p.title, 10], [p.extra.words.join(' '), 6], [p.excerpt, 3], [p.extra.text.join(' '), 1]]));
    const all = [...books, ...events, ...pages];
    // the word list for spelling: single words, and two words written as one
    const list = new Map();
    for (const r of all) for (const [w, , weight] of r.words) if (weight > 2 && w.length > 3) list.set(w, w);
    for (const r of all) {
      const t = plain(r.data.title).split(' ');
      t.forEach((w, i) => { const n = t[i + 1]; if (n && w.length > 2 && n.length > 2 && !list.has(w + n)) list.set(w + n, `${w} ${n}`); });
    }
    return { books, events, pages, all, list, branches: w.branches };
  });
}

// How many letters are wrong, missing, added or swapped
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
function closest(w, list) {
  if (list.has(w)) return list.get(w);
  const most = w.length < 4 ? 0 : w.length < 6 ? 1 : 2;
  let best = null, rank = most + 0.9;
  for (const [k, shown] of list) {
    if (Math.abs(k.length - w.length) > most) continue;
    const n = distance(w, k), r = n + (k[0] === w[0] ? 0 : 0.6);
    if (n <= most && r < rank) { rank = r; best = shown; }
  }
  return best;
}

// Reads what was typed. exact = search for the typed word only.
export async function understand(typed, exact) {
  const { all, list } = await prepare();
  let words = plain(typed).split(' ').filter(Boolean);
  if (words.some(w => !SMALL.has(w))) words = words.filter(w => !SMALL.has(w));
  words = [...new Set(words)].slice(0, 8);
  const some = ws => ws.length && all.some(r => ws.every(w => hit(r, w)));
  const plan = { words, any: false, instead: '' };
  if (exact || !words.length || some(words)) return plan;
  const better = words.map(w => all.some(r => hit(r, w)) ? w : closest(w, list) || w);
  if (better.join(' ') !== words.join(' ')) {
    const again = better.join(' ').split(' ');
    const known = again.filter(w => all.some(r => hit(r, w)));
    if (some(again)) return { words: again, any: false, instead: better.join(' ') };
    if (known.length) return { words: known, any: known.length > 1, instead: known.join(' ') };
  }
  const known = words.filter(w => all.some(r => hit(r, w)));
  return known.length ? { words: known, any: true, instead: '' } : plan;
}

// strict: a word that stands only in a description counts if nothing better is there.
// Events need that, because they are listed by date and not by how well they fit.
function find(records, plan, keep, strict) {
  const found = records.filter(r => keep(r.data)).map(r => {
    const s = plan.words.map(w => hit(r, w));
    return { data: r.data, score: s.reduce((a, b) => a + b, 0), ok: plan.any ? s.some(Boolean) : s.every(Boolean), good: Math.max(...s) >= 4 };
  }).filter(r => r.ok).sort((a, b) => b.score - a.score);
  return (strict && found.some(r => r.good) ? found.filter(r => r.good) : found).map(r => r.data);
}
const fitsAge = (ages, age) => !age || !ages.length || ages.includes(age) || ages.includes('All Ages');

// ---- The three questions
export async function askCatalog(plan, f, own) {
  const { books } = await prepare();
  if (!own) {                                                 // the catalog's own page takes the time it needs
    if (systems.catalog === 'silent') return new Promise(() => {});
    await wait(TIME[systems.catalog]);
  }
  let items = find(books, plan, b => (!f.branch || b.extra.branches.includes(+f.branch)) && fitsAge(b.extra.ages, f.age));
  if (!plan.words.length) items = [...items.filter(b => b.extra.lists.includes('new')), ...items.filter(b => !b.extra.lists.includes('new'))];
  const n = items.length;
  return { result: { success: n > 0, type: 'catalog', searchIndex: 'Keyword', searchSource: 'local', lookfor: plan.words.join(' '), title: n ? 'Catalog Search' : 'No Results Found', count: n, totalResults: n, page_current: 1, page_total: 1, items, message: n ? `Your search returned ${n} results` : 'Your search did not match any resources.' } };
}

export async function askCalendar(plan, f) {
  const { events } = await prepare();
  await wait(TIME.calendar);
  const now = new Date(), end = f.days && addDays(today(), +f.days);
  const entries = find(events, plan, e => readDate(e.eventEnd) > now && (!f.branch || e.locationId === +f.branch) && fitsAge(e.ages, f.age), true)
    .sort((a, b) => a.eventStart < b.eventStart ? -1 : 1);
  const chosen = end ? entries.filter(e => readDate(e.eventStart) < end) : entries, n = chosen.length;
  return { status: 'success', code: 200, data: { total: n, start: 0, limit: n, entries: chosen }, extra: { next: n ? null : entries[0] } };
}

const OFTEN = [24, 1, 4, 3, 8];
export async function askWebsite(plan, f) {
  const { pages } = await prepare();
  await wait(TIME.website);
  const found = find(pages, plan, p => (!f.branch || !p.extra.branch || p.extra.branch === +f.branch) && fitsAge(p.extra.ages, f.age));
  if (plan.words.length) return found;
  const place = p => f.branch && p.extra.branch ? -1 : OFTEN.includes(p.id) ? OFTEN.indexOf(p.id) : 99;
  return found.sort((a, b) => place(a) - place(b));
}

// An answer that comes too late is no answer.
export const inTime = (promise, ms) => Promise.race([promise, wait(ms).then(() => null)]);
