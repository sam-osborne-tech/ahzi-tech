// The page of the board: the money by program and place, late reports, and a table to take away. All of it is counted at the moment somebody looks.
import { h, usd, big, many, word, date, now, time, today, days, plus, safe, csv, keep, chosen } from './kit.js';
import { S, orgs, program, appOf, orgOf, moneyOf, reportsOf, nextReport, isLate, lateAwards, note, OPEN } from './store.js';
import { KINDS } from './rules.js';
import { titleOf, amountOf } from './detail.js';
import { split, thin, legend } from './chart.js';

const REGIONS = ['North', 'West', 'Center', 'South', 'Coast'];
const programs = () => S.programs.filter(p => !p.draft);
const paidOf = w => S.pays.reduce((t, x) => t + (x.award === w.id && x.status === 'paid' ? x.amount : 0), 0);
let want = { what: 'apps', by: 'region', of: 'all' };

/* ---------- the table somebody builds as a sentence ---------- */
const WHAT = { money: 'the money', apps: 'the applications', reports: 'the reports' };
const BY = { program: ['program', 'Program'], region: ['region', 'Region'], place: ['town', 'Town'], kind: ['kind of applicant', 'Applicant'] };
const OF = () => ({ all: 'all programs', building: 'building grants', planning: 'planning help', support: 'community support', ...Object.fromEntries(programs().map(p => [p.id, p.name])) });
export function table({ what, by, of }) {
  const inside = p => of === 'all' || p.type === of || p.id === of, key = a => { const g = orgOf(a); return by === 'program' ? a.program : by === 'region' ? g.region : by === 'place' ? g.place : g.kind; };
  const names = by === 'program' ? programs().filter(inside).map(p => [p.id, p.name]) : by === 'region' ? REGIONS.map(r => [r, r]) : by === 'kind' ? Object.entries(KINDS).map(([k, v]) => [k, v[1]]) : [...new Set(Object.values(orgs).map(o => o.place))].sort().map(p => [p, p]);
  const apps = S.apps.filter(a => inside(program(a.program))), awards = S.awards.filter(w => inside(program(appOf(w).program)));
  const head = what === 'money' ? ['Grants', 'Promised', 'Paid', 'Committed', ...(by === 'program' ? ['Left'] : [])] : what === 'apps' ? ['Applications', 'Asked For', 'Open', 'Funded', 'Not Funded'] : ['Grants', 'Reports Sent', 'Due in 30 Days', 'Late'];
  const rows = names.map(([k, name]) => {
    const w = awards.filter(w => key(appOf(w)) === k), a = apps.filter(x => key(x) === k && x.status !== 'draft');
    if (what === 'money') { const all = w.reduce((t, x) => t + appOf(x).amount, 0), paid = w.reduce((t, x) => t + paidOf(x), 0); return [name, w.length, all, paid, all - paid, ...(by === 'program' ? [program(k).money - all] : [])]; }
    if (what === 'apps') return [name, a.length, a.reduce((t, x) => t + amountOf(x), 0), a.filter(x => OPEN.includes(x.status)).length, a.filter(x => ['offered', 'funded'].includes(x.status)).length, a.filter(x => x.status === 'declined').length];
    const r = w.flatMap(reportsOf); return [name, w.filter(x => x.signedAt).length, r.filter(x => x.sentAt).length, r.filter(x => !x.sentAt && x.due >= today() && x.due <= plus(today(), 30)).length, w.filter(isLate).length];
  }).filter(r => by !== 'place' || r.slice(1).some(Boolean));
  const cash = head.map(n => ['Promised', 'Paid', 'Committed', 'Left', 'Asked For'].includes(n)), sum = ['Together', ...head.map((_, i) => rows.reduce((t, r) => t + r[i + 1], 0))];
  return { head: [BY[by][1], ...head], rows, sum, cash };
}
const pick = (id, label, value, options) => h`<span class="pick"><span aria-hidden="true">${chosen(options.find(o => o[0] === value)[1])}</span><select id="w-${id}" aria-label="${label}" data-pick="want:${id}">${options.map(o => h`<option value="${o[0]}"${o[0] === value ? safe(' selected') : ''}>${o[1]}</option>`)}</select></span>`;

export default {
  view() {
    const l = programs().map(p => ({ p, m: moneyOf(p) })), sum = l.reduce((t, x) => ({ money: t.money + x.m.money, paid: t.paid + x.m.paid, committed: t.committed + x.m.committed, left: t.left + x.m.left, awarded: t.awarded + x.m.awarded }), { money: 0, paid: 0, committed: 0, left: 0, awarded: 0 }), top = Math.max(...l.map(x => x.m.money));
    const at = (r, key) => { const w = S.awards.filter(w => orgOf(appOf(w))[key] === r), all = w.reduce((t, x) => t + appOf(x).amount, 0), paid = w.reduce((t, x) => t + paidOf(x), 0); return { r, n: w.length, all, paid, towns: new Set(w.map(x => orgOf(appOf(x)).place)).size }; }, down = (a, b) => b.all - a.all;
    const reg = REGIONS.map(r => at(r, 'region')).sort(down), towns = [...new Set(Object.values(orgs).map(o => o.place))].map(p => at(p, 'place')).sort(down).slice(0, 7);
    const places = (rows, name, more) => { const most = Math.max(...rows.map(x => x.all)); return h`<table class="sums place"><caption class="quiet">Money by ${name.toLowerCase()}</caption><thead><tr><th scope="col">${name}</th><th scope="col">Promised</th></tr></thead><tbody>${rows.map(x => h`<tr><th scope="row">${x.r}<small>${more(x)}</small>${thin([['Paid', x.paid, 'paid'], ['Committed', x.all - x.paid, 'due']], most)}</th><td><strong>${usd(x.all)}</strong></td></tr>`)}</tbody></table>`; };
    const late = lateAwards().map(w => ({ w, r: nextReport(w) })).sort((a, b) => a.r.due.localeCompare(b.r.due)), t = table(want);
    return { title: 'Board', tone: 'white', html: h`
<section class="band mist"><h1>${big(sum.awarded)} Promised, ${big(sum.paid)} Paid</h1><p class="lead">${word(l.length)} programs share ${big(sum.money)}. This is counted from the records at this moment, ${date(today())}, ${time(now())}.</p><div class="bigmoney">${split([['Paid', sum.paid, 'paid'], ['Committed', sum.committed, 'due'], ['Left', sum.left, 'free']], 'Money of all programs')}</div></section>
<section class="band white"><h2>Money by Program</h2>${legend([['Paid', 'paid'], ['Committed', 'due'], ['Left', 'free']])}
<table class="sums"><caption class="quiet">Money by program</caption><thead><tr><th scope="col">Program</th><th scope="col">Paid</th><th scope="col">Committed</th><th scope="col">Left</th><th scope="col">All of It</th></tr></thead><tbody>${l.sort((a, b) => b.m.money - a.m.money).map(({ p, m }) => h`<tr><th scope="row"><a href="#/manager/p/${p.id}">${p.name}</a>${thin([['Paid', m.paid, 'paid'], ['Committed', m.committed, 'due'], ['Left', m.left, 'free']], top)}</th><td><i>Paid </i>${usd(m.paid)}</td><td><i>Committed </i>${usd(m.committed)}</td><td><i>Left </i>${usd(m.left)}</td><td><i>All of it </i><strong>${usd(m.money)}</strong></td></tr>`)}</tbody></table></section>
<div class="duo"><section class="band sage"><h2>Money by Place</h2>${legend([['Paid', 'paid'], ['Committed', 'due']])}${places(reg, 'Region', x => `${many(x.n, 'grant')} in ${many(x.towns, 'town')}`)}<h3 class="gap">The Towns With the Most</h3>${places(towns, 'Town', x => many(x.n, 'grant'))}</section>
<section class="band butter"><h2 id="late" tabindex="-1">${late.length ? `${word(late.length)} ${late.length === 1 ? 'Report Is' : 'Reports Are'} Late` : 'No Report Is Late'}</h2><p>${late.length ? 'Payments to these projects wait until the report is here.' : 'Everybody sent what was due. Thank you.'}</p>
<ul class="lates">${late.map(({ w, r }) => { const a = appOf(w), g = orgOf(a), n = days(r.due, today()); return h`<li><b>${n}<small>${n === 1 ? 'day' : 'days'}</small></b><div><strong>${titleOf(a)}</strong><p>${g.name}, ${program(a.program).name}, ${w.id}. It was due on ${date(r.due)}.</p>${w.remindedAt && w.remindedAt.slice(0, 10) === today() ? h`<p><b>${g.contact} got a reminder today.</b></p>` : h`<button type="button" class="soft" data-do="remind:${w.id}">Remind ${g.contact}</button>`}</div></li>`; })}</ul></section></div>
<section class="band white"><h2>Your Own Table</h2><div class="sentence small"><p>Please show ${pick('what', 'What to show', want.what, Object.entries(WHAT))} by ${pick('by', 'Grouped by', want.by, Object.entries(BY).map(([k, v]) => [k, v[0]]))} for ${pick('of', 'Which programs', want.of, Object.entries(OF()))}.</p></div>
<div class="row gap"><button type="button" class="go" data-do="csv">Download This Table</button><span>It opens in Excel.</span></div>
<table class="own"><caption class="quiet">Your own table, ${t.rows.length} rows</caption><thead><tr>${t.head.map(n => h`<th scope="col">${n}</th>`)}</tr></thead><tbody>${t.rows.map(r => h`<tr><th scope="row">${r[0]}</th>${r.slice(1).map((v, i) => h`<td><i>${t.head[i + 1]} </i>${t.cash[i] ? usd(v) : v.toLocaleString('en-US')}</td>`)}</tr>`)}</tbody><tfoot><tr><th scope="row">Together</th>${t.sum.slice(1).map((v, i) => h`<td><i>${t.head[i + 1]} </i>${t.cash[i] ? usd(v) : v.toLocaleString('en-US')}</td>`)}</tr></tfoot></table></section>` };
  },
  on: {
    want({ el, rest }) { want = { ...want, [rest[0]]: el.value }; return { say: `The table shows ${WHAT[want.what]} by ${BY[want.by][0]} for ${OF()[want.of]}, ${many(table(want).rows.length, 'row')}.` }; },
    remind({ rest }) { const w = S.awards.find(x => x.id === rest[0]), a = appOf(w), g = orgOf(a); w.remindedAt = now(); note('Board office', 'Board', w.id, `Reminded ${g.contact} of report ${nextReport(w).n}`); return { focus: '#late', say: `${g.contact} got a reminder.` }; },
    csv() { const t = table(want); keep(`grants-${want.what === 'apps' ? 'applications' : want.what}-by-${want.by === 'place' ? 'town' : want.by}-${today()}.csv`, csv([t.head, ...t.rows, t.sum])); return { say: 'The table is in your downloads.' }; }
  }
};
