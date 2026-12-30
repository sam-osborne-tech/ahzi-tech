// What the demonstration knows. It lives in this browser only and can be set back to the first day.
import { now, plus, months, today, days, workday } from './kit.js';

const KEY = 'ahzi-housing-grants-1';
let seeds;
export let S = null, staff = {}, orgs = {};

const each = (v, fn) => typeof v === 'string' ? fn(v) : Array.isArray(v) ? v.map(x => each(x, fn)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, each(x, fn)])) : v;
// "@-34 10:42" in the data files means 34 days before the first visit, moved off weekends and holidays
const real = v => each(v, s => { const m = /^@(-?\d+)(?: (\d\d:\d\d))?$/.exec(s); if (!m) return s; const d = workday(plus(today(), +m[1]), +m[1] > 0 ? 1 : -1); return m[2] ? d + 'T' + m[2] : d; });
// Where the file says how late a report is, the first day of the grant follows from it, and the letter and the reports name the same dates
function inStep(g, programs) {
  g.awards.filter(w => w.late).forEach(w => {
    const p = programs.find(p => p.id === g.apps.find(a => a.id === w.app).program), start = months(plus(today(), -w.late[1]), -w.late[0] * p.report), gap = days(w.start, start);
    ['approvedAt', 'signedAt'].forEach(k => { w[k] = workday(plus(w[k], gap), -1) + w[k].slice(10); }); w.start = start; delete w.late;
  });
}
// Two days that were moved can fall together. What came later still stands later.
function inOrder(log, things) {
  const last = {}, moved = {}, soon = at => { const n = +at.slice(11, 13) * 60 + +at.slice(14) + 25; return at.slice(0, 11) + String(Math.min(23, Math.floor(n / 60))).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
  [...log].reverse().forEach(l => { const was = l.at; if (last[l.on] && l.at <= last[l.on]) l.at = soon(last[l.on]); last[l.on] = l.at; if (l.at !== was) (moved[l.on] = moved[l.on] || {})[was] = l.at; });
  things.forEach(list => list.forEach((x, i) => { const m = moved[x.id]; if (m) list[i] = each(x, s => m[s] || s); }));
  log.sort((a, b) => b.at.localeCompare(a.at));
}
function fresh() {
  const { programs, grants } = structuredClone(seeds), g = real(grants); inStep(g, programs);
  const s = {
    v: 2, born: now(), programs: real(programs), apps: g.apps, awards: g.awards, files: [], check: { who: 'town', goal: 'repair', cost: 480000, share: 12 },
    pays: g.pays.map(p => Array.isArray(p) ? { id: p[0], award: p[1], line: p[2], amount: p[3], invoice: p[4], paidAt: p[5], finance: p[6], status: 'paid' } : { ...p, yes: p.yes.map(y => ({ by: y[0], at: y[1] })), status: p.yes.length > 1 ? 'approved' : 'waiting' }),
    log: g.log.map(l => ({ at: l[0], who: l[1], seat: l[2], on: l[3], what: l[4] })),
    me: { reviewer: 'ines', approver: 'june', finance: 'grace' }, next: { award: 2087, pay: 30486, file: 232, answer: 88500 }
  };
  inOrder(s.log, [s.apps, s.awards, s.pays]); return s;
}
// Somebody who comes back after weeks finds the programs still open: whole weeks are added to every date
const catchUp = s => { const n = Math.floor(days(s.born, today()) / 7) * 7; return n > 0 ? each(s, v => /^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(v) ? plus(v, n) + v.slice(10) : v) : s; };
const read = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 2 ? s : null; } catch { return null; } };
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } }
export async function load() {
  const get = async f => { const r = await fetch(`data/${f}.json`); if (!r.ok) throw Error(f); return r.json(); };
  const [programs, people, grants] = await Promise.all(['programs', 'people', 'grants'].map(get));
  seeds = { programs, grants }; staff = people.staff; people.orgs.forEach(o => { orgs[o.id] = o; });
  const old = read(); S = old ? catchUp(old) : fresh(); save();
}
export function startOver() { S = fresh(); save(); }
// A second window of the same visitor sees each step arrive
export function follow(fn) { addEventListener('storage', e => { if (e.key === KEY) { const s = read(); if (s) { S = s; fn(); } } }); }

export function note(who, seat, on, what, was, is) { S.log.unshift({ at: now(), who, seat, on, what, ...(was != null ? { was: String(was) } : {}), ...(is != null ? { is: String(is) } : {}) }); }

/* ---------- finding things ---------- */
export const program = id => S.programs.find(p => p.id === id);
export const app = id => S.apps.find(a => a.id === id);
export const award = id => S.awards.find(w => w.id === id);
export const pay = id => S.pays.find(p => p.id === id);
export const orgOf = a => orgs[a.org];
export const lastDay = w => months(w.start, w.months);
export const awardOf = a => S.awards.find(w => w.app === a.id);
export const appOf = w => app(w.app);
export const TOWN = 'hm';

export const STAGES = [
  ['draft', 'Being Written'], ['sent', 'Arrived'], ['asked', 'Paper Missing'], ['review', 'With Reviewers'], ['decide', 'Ready to Decide'], ['offered', 'To Be Signed'], ['funded', 'Funded']
];
export const stageName = s => s === 'declined' ? 'Not Funded' : (STAGES.find(x => x[0] === s) || [])[1];
export const OPEN = ['draft', 'sent', 'asked', 'review', 'decide'];
export const openApps = id => S.apps.filter(a => a.program === id && OPEN.includes(a.status));
export const isOpen = p => p.opens <= today() && p.closes >= today() && !p.draft;

/* ---------- money ---------- */
export function moneyOf(p) {
  let awarded = 0, paid = 0;
  S.awards.forEach(w => { const a = appOf(w); if (a.program === p.id) { awarded += a.amount; S.pays.forEach(x => { if (x.award === w.id && x.status === 'paid') paid += x.amount; }); } });
  return { money: p.money, awarded, paid, committed: awarded - paid, left: p.money - awarded };
}
export function linesOf(w) {
  const p = program(appOf(w).program), names = w.names || p.lines;
  return w.lines.map((budget, i) => {
    let paid = 0, going = 0; S.pays.forEach(x => { if (x.award === w.id && x.line === i) { if (x.status === 'paid') paid += x.amount; else if (['waiting', 'approved', 'sent'].includes(x.status)) going += x.amount; } });
    return { i, name: names[i], budget, paid, going, left: budget - paid - going };
  });
}
export const awardMoney = w => linesOf(w).reduce((t, l) => ({ budget: t.budget + l.budget, paid: t.paid + l.paid, going: t.going + l.going, left: t.left + l.left }), { budget: 0, paid: 0, going: 0, left: 0 });

/* ---------- reports that recipients owe ---------- */
export function reportsOf(w) {
  if (!w.signedAt) return [];
  const step = program(appOf(w).program).report || 3, out = [];
  for (let i = 1; i * step <= w.months; i++) { const due = months(w.start, i * step); out.push({ n: i, due, sentAt: i <= w.sent ? (w.sentOn && w.sentOn[i]) || plus(due, -2) : null }); }
  return out;
}
export const nextReport = w => reportsOf(w).find(r => !r.sentAt);
export const isLate = w => { const r = nextReport(w); return !!r && r.due < today(); };
export const lateAwards = () => S.awards.filter(isLate);
