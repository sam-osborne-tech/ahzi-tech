// Every rule of the demonstration in one place. A rule never only says no: it says why and what helps.
import { S, staff, program, award, orgOf, appOf, moneyOf, linesOf, isLate, nextReport } from './store.js';
import { answers, budget, papers, ownMoney, amountOf, titleOf } from './detail.js';
import { usd, date, days, today, list, many, digits, when, own } from './kit.js';

export const KINDS = { town: ['a town', 'Towns', 'towns'], nonprofit: ['a nonprofit', 'Nonprofits', 'nonprofits'], builder: ['a builder', 'Builders', 'builders'], authority: ['a housing authority', 'Housing Authorities', 'housing authorities'] };
export const GOALS = {
  repair: ['repair empty homes', 'repairing empty homes'], build: ['build new homes', 'building new homes'], plan: ['plan for new homes', 'planning new homes'], safety: ['put in fire sprinklers', 'fire sprinklers'],
  convert: ['turn offices into homes', 'turning offices into homes'], recovery: ['house people in recovery', 'homes for people in recovery'], help: ['help people keep their homes', 'help for people who may lose their homes'],
  together: ['bring neighbors together', 'places and projects for neighbors'], jobs: ['give young people summer work', 'summer work for young people'], event: ['hold an event about housing', 'events about housing']
};

/* The short check: does a program fit this applicant? */
export function fits(p, c) {
  const why = [];
  if (p.opens > today()) why.push(`It opens on ${date(p.opens)}.`);
  else if (p.closes < today()) why.push(`It closed on ${date(p.closes)}.`);
  if (!p.who.includes(c.who)) why.push(`It is for ${list(p.who.map(k => KINDS[k][2]))}.`);
  if (!p.goals.includes(c.goal)) why.push(`It pays for ${list(p.goals.map(g => (GOALS[g] || [g, g])[1]))}.`);
  if (c.cost && c.cost > p.max) why.push(`It gives up to ${usd(p.max)}.`);
  if (c.cost && c.cost < p.min) why.push(`It begins at ${usd(p.min)}.`);
  if (p.share && c.share < p.share) why.push(`It asks you to add ${p.share} percent of your own.`);
  return { ok: !why.length, why };
}

/* What is still open before an application can be sent */
export function openItems(a) {
  const p = program(a.program), x = a.answers || {}, out = [];
  p.questions.forEach(q => {
    const v = x[q.id], s = String(v ?? '').trim(), id = 'q-' + q.id;
    if (!s) out.push({ id, text: q.options ? `Please choose an answer: ${q.ask}` : `Please answer: ${q.ask}`, empty: true });
    else if (q.type === 'number') { const n = digits(v); if (n < (q.min || 1)) out.push({ id, text: `${q.ask} Please give a number from ${q.min || 1} up.` }); else if (q.max && n > q.max) out.push({ id, text: `${q.ask} The most for this program is ${q.max.toLocaleString('en-US')}.` }); }
    else if (q.least && s.length < q.least) out.push({ id, text: `${q.ask} One more sentence would help the reviewers.` });
  });
  const total = amountOf(a);
  if (!total) out.push({ id: 'b-0', text: 'Please tell us how much money you need, line by line.', empty: true });
  else {
    if (total > p.max) out.push({ id: 'b-0', text: `Your lines add up to ${usd(total)}. This program gives up to ${usd(p.max)}, so please lower them by ${usd(total - p.max)}.` });
    if (total < p.min) out.push({ id: 'b-0', text: `Your lines add up to ${usd(total)}. This program begins at ${usd(p.min)}.` });
    const adm = adminOf(a, p); if (adm.part > p.admin) out.push({ id: 'b-' + adm.i, text: `Administration is ${pct(adm.part)} of the total. Up to ${p.admin} percent is fine, which is ${usd(Math.floor(total * p.admin / 100))}.` });
  }
  if (p.share) { const o = +a.own || 0; if (!o) out.push({ id: 'own', text: `Please tell us what you add yourself. This program asks for at least ${p.share} percent.`, empty: true }); else if (total && o < total * p.share / 100) out.push({ id: 'own', text: `You add ${usd(o)}. At least ${p.share} percent is needed, which is ${usd(Math.ceil(total * p.share / 100))}.` }); }
  const d = papers(a); p.documents.filter(k => k.need === 'must' && !d[k.id]).forEach(k => out.push({ id: 'd-' + k.id, text: `Please add this paper: ${k.name}`, empty: true }));
  return out;
}
export const parts = a => { const p = program(a.program); return p.questions.length + 1 + (p.share ? 1 : 0) + p.documents.filter(d => d.need === 'must').length; };
export const doneParts = a => { const keys = new Set(openItems(a).map(o => o.id.startsWith('b-') ? 'b' : o.id)); return parts(a) - keys.size; };
export const pct = n => { const r = Math.round(n * 10) / 10; return (r % 1 ? r.toFixed(1) : String(r)) + ' percent'; };
const adminOf = (a, p) => { const i = p.lines.findIndex(l => /^Admin/i.test(l)), b = budget(a); const t = b.reduce((x, y) => x + (+y || 0), 0); return { i, part: i < 0 || !t ? 0 : (+b[i] || 0) / t * 100 }; };

/* The check for completeness. ok: true, false or "look" when a person should decide */
export function checkList(a) {
  const p = program(a.program), g = orgOf(a), d = papers(a), b = budget(a), total = b.reduce((x, y) => x + (+y || 0), 0), kind = KINDS[g.kind], out = [];
  const add = (id, ok, text, more) => out.push({ id, ok, text, ...more });
  add('who', p.who.includes(g.kind), p.who.includes(g.kind) ? `${cap(kind[0])} can apply to this program.` : `This program is for ${list(p.who.map(k => KINDS[k][2]))}, and ${g.name} is ${kind[0]}.`);
  const left = days(a.sentAt, p.closes); add('time', left >= 0, left >= 0 ? `It came ${left === 0 ? 'on the last day' : many(left, 'day') + ' before the closing date'}.` : `It came ${many(-left, 'day')} after the closing date.`);
  const x = answers(a), open = p.questions.filter(q => !String(x[q.id] ?? '').trim()); add('answers', !open.length, !open.length ? `All ${p.questions.length} questions are answered.` : `${many(open.length, 'question')} ${open.length === 1 ? 'is' : 'are'} open: ${open.map(q => q.ask).join(' ')}`);
  add('amount', total >= p.min && total <= p.max, total > p.max ? `${usd(total)} is more than the ${usd(p.max)} this program gives.` : total < p.min ? `${usd(total)} is less than the ${usd(p.min)} this program begins with.` : `${usd(total)} is between ${usd(p.min)} and ${usd(p.max)}.`);
  const adm = adminOf(a, p); if (adm.i >= 0) add('admin', adm.part <= p.admin, `Administration is ${pct(adm.part)}. Up to ${p.admin} percent is allowed.`);
  if (p.share) { const o = ownMoney(a), part = total ? o / total * 100 : 0; add('own', part >= p.share, `${g.name} adds ${usd(o)}, which is ${pct(part)}. At least ${p.share} percent is needed.`); }
  p.documents.forEach(k => { const have = d[k.id]; add('doc-' + k.id, !!have, have ? `The paper “${k.name}” is here${have.v > 1 ? `, version\u00a0${have.v}` : ''}.` : `The paper “${k.name}” is missing.`, { doc: k.id }); });
  const late = S.awards.filter(w => appOf(w).org === a.org && isLate(w)); add('late', late.length ? 'look' : true, late.length ? `A report on ${late[0].id} is ${many(days(nextReport(late[0]).due, today()), 'day')} late.` : 'No report of this applicant is late.');
  const twin = S.apps.filter(o => o.id !== a.id && o.street && a.street && o.street === a.street && orgOf(o).place === g.place && ['offered', 'funded'].includes(o.status)); add('twice', twin.length ? 'look' : true, twin.length ? `${twin[0].id}, ${titleOf(twin[0])}, already has money for the same street. Is it the same house?` : 'No other grant pays for the same street.');
  return out;
}
const cap = s => s[0].toUpperCase() + s.slice(1);
export { cap };

/* Reviewers: no ties to the applicant, and never one opinion alone */
export const tieOf = (r, a) => (staff[r].ties || {})[a.org] ? `${staff[r].name} ${staff[r].ties[a.org]}.` : '';
export function mayGive(a, picked) {
  const no = checkList(a).filter(r => r.ok === false);
  if (no.length) return `It cannot go to the reviewers yet. ${no[0].text}`;
  const tied = picked.find(r => tieOf(r, a)); if (tied) return `${tieOf(tied, a)} Please choose somebody else for this one.`;
  if (picked.length < 2) return 'Please choose at least two reviewers. One opinion alone is not enough.';
  return '';
}

/* Scores */
export const totalOf = (p, s) => p.criteria.reduce((t, c) => t + (s && s.points[c.id] ? s.points[c.id] / 5 * c.weight : 0), 0);
export function mayScore(p, s) {
  const open = p.criteria.filter(c => !s.points[c.id]); if (open.length) return { id: 'c-' + open[0].id, text: `Please give points for “${open[0].name}”.` };
  const bare = p.criteria.find(c => [1, 5].includes(s.points[c.id]) && String(s.notes[c.id] || '').trim().length < 8); if (bare) return { id: 'n-' + bare.id, text: `A ${s.points[bare.id]} needs one sentence of reason. Please add it to “${bare.name}”.` };
  return null;
}
export const sentScores = a => (a.reviewers || []).filter(r => a.scores && a.scores[r] && a.scores[r].at);
export function spread(a) {
  const p = program(a.program), who = sentScores(a);
  return p.criteria.map(c => { const v = who.map(r => ({ r, n: a.scores[r].points[c.id] })), n = v.map(x => x.n); return { c, v, low: Math.min(...n), high: Math.max(...n), apart: Math.max(...n) - Math.min(...n), mean: n.reduce((x, y) => x + y, 0) / (n.length || 1) }; });
}
export function average(a) { if (a.score != null && !a.scores) return a.score; const p = program(a.program), w = sentScores(a); return w.length ? w.reduce((t, r) => t + totalOf(p, a.scores[r]), 0) / w.length : 0; }

/* Awards */
export function mayAward(a, f, who) {
  const p = program(a.program), m = moneyOf(p), asked = amountOf(a), amount = +f.amount || 0;
  if (!amount) return { id: 'f-amount', text: 'Please enter the amount of the award.' };
  if (amount > asked) return { id: 'f-amount', text: `${orgOf(a).name} asked for ${usd(asked)}. An award cannot be higher than that.` };
  if (amount > p.max) return { id: 'f-amount', text: `This program gives up to ${usd(p.max)}.` };
  if (amount > m.left) return { id: 'f-amount', text: `Only ${usd(m.left)} is left in ${p.name}. That is ${usd(amount - m.left)} too little for this award.`, offer: m.left };
  if (!f.start || f.start < today()) return { id: 'f-start', text: 'Please choose a first day that is today or later.' };
  if (a.yes && a.yes.length && a.yes[0].by === who) return { id: 'f-yes', text: `${staff[who].name} already approved it. The second yes has to come from another person.`, person: true };
  return null;
}
export const needsTwo = (a, amount) => amount > program(a.program).limit;

/* Payments */
export function mayAsk(w, q) {
  const l = linesOf(w)[q.line], amount = +q.amount || 0, late = nextReport(w);
  if (!w.signedAt) return { id: 'p-amount', text: 'The agreement is not signed yet. Payments begin after that.' };
  if (isLate(w)) return { id: 'p-amount', text: `The report that was due on ${date(late.due)} comes first. After that you can ask for this payment.`, report: true };
  if (!l) return { id: 'p-line-0', text: 'Please choose the budget line this bill belongs to.' };
  if (!amount) return { id: 'p-amount', text: 'Please enter the amount on the bill.' };
  if (amount > l.left) return { id: 'p-amount', text: l.left > 0 ? `We cannot pay ${usd(amount)} from this line. ${l.name} has ${usd(l.left)} left, so this is ${usd(amount - l.left)} too much.` : `Nothing is left in the line ${l.name}. All ${usd(l.budget)} are paid or on their way.`, offer: l.left, over: amount - l.left };
  if (!String(q.invoice || '').trim()) return { id: 'p-invoice', text: 'Please enter the number of the bill.' };
  const twin = S.pays.find(x => x.award === w.id && String(x.invoice).toLowerCase() === String(q.invoice).trim().toLowerCase() && !['back', 'returned'].includes(x.status));
  if (twin) return { id: 'p-invoice', text: twin.status === 'paid' ? `Bill ${twin.invoice} was already paid on ${date(twin.paidAt)}, as payment ${twin.id}. A bill is paid once.` : `Bill ${twin.invoice} is already on its way, as payment ${twin.id}. A bill is paid once.` };
  if (!q.paper) return { id: 'p-paper', text: 'Please add the bill itself, so that Finance can compare it.' };
  return null;
}
export function mayPay(x, who) {
  if (x.yes.some(y => y.by === who)) { const other = ['grace', 'samir'].find(k => k !== who); return { text: `${staff[who].name} already said yes to ${x.id}. Two different people have to approve every payment.`, other }; }
  const l = linesOf(award(x.award))[x.line]; if (l.paid + l.going > l.budget) return { text: `The line ${l.name} would be ${usd(l.paid + l.going - l.budget)} over its budget.` };
  return null;
}

/* The link to the finance system: one file each night, one answer each morning */
const code = p => p.code + '-' + String(S.programs.indexOf(p) + 1).padStart(3, '0');
export function fileText(f) {
  const l = f.pays.map(id => { const x = S.pays.find(p => p.id === id), w = award(x.award), a = appOf(w), p = program(a.program), g = orgOf(a); return ['P', x.id, w.id, p.name, g.payee, x.amount.toFixed(2), f.due, 'ACH', code(p) + '-' + (x.line + 1), `${linesOf(w)[x.line].name}, bill ${x.invoice}`].map(v => String(v).replace(/[|\r\n]+/g, ' ')).join('|'); });
  return [`H|${f.id}|${f.day}|GRANTS|USD`, ...l, `T|${f.pays.length}|${f.total.toFixed(2)}`].join('\n');
}
export function answerText(f) {
  const l = f.answer.map(r => r.ok ? `R|${r.id}|PAID|${r.day}|${r.no}|${r.amount.toFixed(2)}|` : `R|${r.id}|RETURNED|${r.day}||${r.amount.toFixed(2)}|${r.why}`);
  return [`H|${f.id.replace('GF', 'RF')}|${f.id}|${f.back.slice(0, 10)}`, ...l, `T|${f.answer.length}|${f.answer.reduce((t, r) => t + r.amount, 0).toFixed(2)}`].join('\n');
}

/* A new program */
export const weights = p => p.criteria.reduce((t, c) => t + (+c.weight || 0), 0);
export function mayOpen(p) {
  const out = [], add = (id, text) => out.push({ id, text }), name = String(p.name || '').trim();
  if (!name) add('a-name', 'Please give the program a name.');
  else if (S.programs.some(o => o.id !== p.id && o.name.toLowerCase() === name.toLowerCase())) add('a-name', `There is already a program called ${name}. Please choose another name, so that nobody mixes them up.`);
  if (!String(p.line || '').trim()) add('a-line', 'Please say in one sentence what it pays for.');
  if (!p.who.length) add('a-who-town', 'Please choose who can apply.');
  if (!p.goals.length) add('a-goal-repair', 'Please choose what it pays for.');
  if (!p.opens || !p.closes) add('a-opens', 'Please choose the first and the last day.');
  else if (p.closes <= p.opens) add('a-closes', 'The last day has to come after the first day.');
  else if (p.closes <= today()) add('a-closes', 'The last day has to be in the future.');
  if (!(+p.min > 0)) add('a-min', 'Please enter the smallest amount.');
  if (+p.max <= +p.min) add('a-max', `The largest amount has to be higher than ${usd(+p.min)}.`);
  if (+p.money < +p.max) add('a-money', `The program has ${usd(+p.money || 0)}, but one grant could be ${usd(+p.max)}. Please raise the money or lower the largest amount.`);
  if (!(+p.limit > 0)) add('a-limit', 'Please enter the amount from which a second person has to approve.');
  else if (+p.limit > +p.max) add('a-limit', `The approval limit is higher than the largest grant, so a second person would never be asked. Please choose ${usd(+p.max)} or less.`);
  if (!p.questions.length) add('a-newq', 'Please keep at least one question.');
  p.questions.forEach((q, i) => { if (!String(q.ask).trim()) add('a-q-' + i, `Question ${i + 1} is empty. Please write it or take it out.`); else if (q.type === 'choice' && (q.options || []).length < 2) add('a-o-' + i, `Question ${i + 1} needs at least two answers to choose from.`); });
  if (!p.lines.length || p.lines.some(l => !String(l).trim())) add(p.lines.length ? 'a-l-' + p.lines.findIndex(l => !String(l).trim()) : 'a-newl', 'Please give every budget line a name.');
  if (!p.criteria.length) add('a-newc', 'Please keep at least one criterion, so that reviewers can score.');
  p.criteria.forEach((c, i) => { if (!String(c.name).trim()) add('a-c-' + i, `Criterion ${i + 1} has no name yet.`); });
  const w = weights(p); if (p.criteria.length && w !== 100) add('a-w-0', `The weights add up to ${w}. They have to add up to 100, so please ${w > 100 ? `take away ${w - 100}` : `add ${100 - w}`}.`);
  return out;
}
