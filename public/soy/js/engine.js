// The rules of the example: permissions first, then search; links; updates; retention; log.
import { people, projects, records, waiting, rules, terms, acceptedReports, near } from './data.js';

export const START = '2026-12-30';
const copy = x => JSON.parse(JSON.stringify(x));
export const db = new Map(records.map(r => [r.id, copy(r)]));
export const source = new Map(records.map(r => [r.id, copy(r)]));      // what the three systems themselves hold
export const gone = new Map();                                        // deleted by a retention rule: only the number stays
export const log = [];
export const state = { person: 'finance', today: START, hold: new Set(), judged: new Map(), pending: copy(waiting), busy: true };

export const person = id => people.find(p => p.id === (id || state.person));
export const project = n => projects.find(p => p.number === n);
export const maySee = (p, r) => r.groups.some(g => p.groups.includes(g));
export const open = p => [...db.values()].filter(r => maySee(p, r));
export const count = () => { const all = [...db.values()]; const parts = all.reduce((n, r) => n + r.pages.length, 0); return { records: all.length, entries: parts, vectors: parts }; };
export const note = (what, detail) => log.unshift({ at: new Date(), day: state.today, who: person().role, what, detail });

// ---------------------------------------------------------------- search
const skip = new Set('a an and are as at be by did do for from has have how in is it many much not of on or that the there this to was we what when which who will with our'.split(' '));
export const words = t => (t.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || []).filter(w => !skip.has(w));
const stem = w => w.length > 4 ? w.replace(/(ies|es|s)$/, m => m === 'ies' ? 'y' : '') : w;
const alike = new Map();
for (const g of near) for (const w of g) alike.set(stem(w), new Set(g.map(stem)));

function match(question, list) {
  const ask = [...new Set(words(question).map(stem))];
  if (!ask.length) return [];
  const parts = list.flatMap(r => r.pages.map(p => ({ r, p, w: words(`${r.title} ${p.t}`).map(stem) })));
  const rare = w => Math.log(1 + parts.length / (1 + parts.filter(x => x.w.includes(w)).length));
  const found = parts.map(x => {
    let score = 0, hits = 0; const seen = new Set();
    for (const a of ask) {
      if (x.w.includes(a)) { score += 2 * rare(a); hits++; seen.add(a); }
      else { const n = [...(alike.get(a) || [])].find(b => x.w.includes(b)); if (n) { score += 1.1 * rare(n); hits++; seen.add(n); } }
    }
    return { ...x, score: score * hits / ask.length, hits, seen };
  }).filter(x => x.hits / ask.length >= .5 || (ask.length < 3 && x.hits));
  const best = new Map();
  for (const x of found.sort((a, b) => b.score - a.score)) if (!best.has(x.r.id)) best.set(x.r.id, x);
  const out = [...best.values()], top = out[0]?.score || 0;
  return out.filter(x => x.score >= top * .42);
}
// a question that names a partner stays with the records of that partner
const named = q => projects.filter(j => words(q).includes(j.partner.split(' ')[0].toLowerCase()));
const about = (j, r) => r.project === j.number || r.contract === j.contract || (r.partner && similar(r.partner, j.partner) >= .9);
export function search(question, id) {
  const p = person(id), all = [...db.values()], mine = open(p), about_ = named(question), stay = l => about_.length ? l.filter(r => about_.some(j => about(j, r))) : l;
  const shown = match(question, stay(mine)), any = match(question, stay(all));
  return { p, shown, partners: about_.map(j => j.partner), closed: all.length - mine.length, all: all.length, mine: mine.length, parts: mine.reduce((n, r) => n + r.pages.length, 0), hidden: any.filter(x => !maySee(p, x.r)).length };
}

// ---------------------------------------------------------------- linked records
const plain = n => n.toLowerCase().replace(/\binst\b\.?/, 'institute').replace(/\buniv\b\.?/, 'university').replace(/\b(llc|inc)\b\.?/, '').replace(/[^a-z ]/g, '').trim();
const three = t => { const s = `  ${t} `; return new Set(Array.from({ length: s.length - 2 }, (_, i) => s.slice(i, i + 3))); };
export const similar = (a, b) => { const x = three(plain(a)), y = three(plain(b)); return 2 * [...x].filter(k => y.has(k)).length / (x.size + y.size); };
export function linked(number, id) {
  const j = project(number), out = [];
  for (const r of db.values()) {
    const key = `${r.id}|${number}`, s = r.partner ? similar(r.partner, j.partner) : 0;
    let why, sure;
    if (r.project === number) [why, sure] = ['same project number', 'yes'];
    else if (r.contract && r.contract === j.contract) [why, sure] = ['same contract number', 'yes'];
    else if (!r.project && s >= .9) [why, sure] = [`nearly the same partner name (${Math.round(s * 100)} of 100)`, 'yes'];
    else if (!r.project && s >= .45) [why, sure] = [`similar partner name (${Math.round(s * 100)} of 100)`, 'ask'];
    else continue;
    if (state.judged.has(key)) { sure = state.judged.get(key) ? 'yes' : 'no'; why = sure === 'yes' ? 'confirmed by a person' : 'ruled out by a person'; }
    out.push({ r, why, sure, key });
  }
  const p = person(id);
  return { list: out.filter(x => maySee(p, x.r)), closed: out.filter(x => !maySee(p, x.r)).length };
}

// ---------------------------------------------------------------- invoice against contract
const usd = n => '$' + n.toLocaleString('en-US');
export const day = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
export function check(r) {
  const i = r.invoice, c = terms[r.contract], out = [], add = (what, ok, text, file, page) => out.push({ what, ok, text, file, page });
  const sum = i.lines.reduce((n, l) => n + l[1] * l[2], 0);
  add('Sum of the lines', sum === i.total, sum === i.total ? `The lines add up to ${usd(sum)}.` : `The lines add up to ${usd(sum)}, the invoice says ${usd(i.total)}.`, r.title, null);
  for (const [who, hours, rate] of i.lines) {
    if (who === 'Travel') { add('Travel', !!c.travelApproved, `${usd(rate)} for travel. No written approval is on file.`, c.file, c.travelPage); continue; }
    const agreed = c.rates[who], more = rate - agreed;
    add(`Rate, ${who.toLowerCase()}`, more <= 0, more > 0 ? `${usd(rate)} an hour, agreed ${usd(agreed)}. That is ${usd(more * hours)} too much for ${hours} hours.` : `${usd(rate)} an hour, as agreed.`, c.file, c.ratePage);
  }
  const late = Math.round((new Date(i.to) - new Date(c.ends)) / 864e5);
  add('Time of the work', late <= 0, late > 0 ? `The last ${late} days lie after the end of the contract on ${day(c.ends)}. No amendment is on file.` : `Within the contract, which ends on ${day(c.ends)}.`, c.file, c.endPage);
  const got = acceptedReports.includes(i.report);
  add('Report', got, got ? `${i.report} is accepted.` : `${i.report} is not accepted yet.`, c.file, c.reportPage);
  const total = c.before[r.id] + i.total;
  add('Total of the contract', total <= c.total, `${usd(total)} of ${usd(c.total)} after this invoice.`, c.totalFile, c.totalPage);
  return out;
}

// ---------------------------------------------------------------- updates
export function pull(name) {
  const w = state.pending[name] || {}, job = { name, added: 0, changed: 0, deleted: 0, shared: 0, skipped: 0, double: 0 };
  for (const c of w.changed || []) { Object.assign(source.get(c.id), c); if (db.has(c.id)) { Object.assign(db.get(c.id), copy(c)); job.changed++; } }
  for (const c of w.shared || []) { source.get(c.id).groups = c.groups; if (db.has(c.id)) { db.get(c.id).groups = [...c.groups]; job.shared++; } }
  for (const id of w.deleted || []) { source.delete(id); if (db.delete(id)) job.deleted++; }
  for (const r of w.added || []) source.set(r.id, r);
  for (const r of source.values()) if (r.source === name) {
    if (gone.has(r.id)) job.skipped++;
    else if (!db.has(r.id)) { db.set(r.id, copy(r)); job.added++; }
  }
  state.pending[name] = {};
  note('Update', `${name}: ${job.added} added, ${job.changed + job.shared} changed, ${job.deleted} deleted, ${job.skipped} left out by a retention rule`);
  return job;
}

// ---------------------------------------------------------------- retention
export const due = j => j.closed ? `${+j.closed.slice(0, 4) + rules.project.years}${j.closed.slice(4)}` : null;
export const bound = j => [...db.values()].filter(r => r.project === j.number && r.rule === 'project');
export function expire(date) {
  state.today = date; const out = [];
  for (const j of projects) if (due(j) && due(j) <= date) for (const r of bound(j)) {
    if (state.hold.has(j.number)) continue;
    db.delete(r.id); gone.set(r.id, { day: date, source: r.source, rule: rules.project.name }); out.push(r);
  }
  if (out.length) note('Retention', `${out.length} records deleted by the rule “${rules.project.name}, ${rules.project.years} years after ${rules.project.after}”`);
  return out;
}
