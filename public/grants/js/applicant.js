// The seat of a town: which program fits, the application that saves itself, the papers, and where it is now.
import { h, usd, many, word, date, dateShort, when, inDays, now, time, digits, size, safe, list, days, own, chosen, moment } from './kit.js';
import { S, staff, orgs, TOWN, program, app, orgOf, awardOf, isOpen, isLate, note } from './store.js';
import { journey } from './frame.js';
import { fits, KINDS, GOALS, openItems, parts, doneParts, sentScores } from './rules.js';
import { answers, budget, papers, titleOf, amountOf, ownMoney } from './detail.js';
import { houseOf, progress } from './house.js';
import { letterFor } from './letter.js';

const me = () => orgs[TOWN];
const files = new Map(); // the visitor's own files, only for this visit
let odd = {}; // why a chosen file did not fit

/* ---------- which program fits ---------- */
const pick = (id, label, value, options) => h`<span class="pick"><span aria-hidden="true">${chosen(options.find(o => String(o[0]) === String(value))[1])}</span><select id="${id}" aria-label="${label}" data-pick="check:${id.slice(3)}">${options.map(o => h`<option value="${o[0]}"${String(o[0]) === String(value) ? safe(' selected') : ''}>${o[1]}</option>`)}</select></span>`;
const shares = [[0, 'nothing'], [5, '5 percent'], [10, '10 percent'], [12, '12 percent'], [15, '15 percent'], [20, '20 percent']];
const state = a => ({
  draft: `${doneParts(a)} of ${parts(a)} parts are done.`, sent: 'It arrived. Theo Marchetti checks that everything is there.', asked: h`<mark>One paper is missing.</mark> Theo Marchetti asked for it.`, review: `It is with the reviewers. ${sentScores(a).length} of ${(a.reviewers || []).length} ${sentScores(a).length === 1 ? 'has' : 'have'} answered.`,
  decide: 'The scores are in. June Halloran decides next.', offered: 'It was approved. The agreement waits for your name.', funded: awardOf(a) && isLate(awardOf(a)) ? h`<mark>A report is late.</mark> Payments wait for it.` : 'It is funded. You can ask for payments.', declined: 'It was not funded this time. The letter says why.'
}[a.status]);

function first() {
  const c = S.check, all = S.programs.filter(p => !p.draft).map((p, i) => ({ p, i, f: fits(p, c) })), yes = all.filter(x => x.f.ok), no = all.filter(x => !x.f.ok).sort((a, b) => a.f.why.length - b.f.why.length || a.i - b.i), openNow = all.filter(x => isOpen(x.p)).length;
  const mine = S.apps.filter(a => a.org === TOWN).sort((a, b) => (b.mine ? 1 : 0) - (a.mine ? 1 : 0) || (b.status === 'asked') - (a.status === 'asked') || String(b.sentAt || b.savedAt).localeCompare(String(a.sentAt || a.savedAt)));
  return { title: 'Applicant', tone: 'butter', html: h`
<div class="duo wide">
<section class="band butter"><h1>${me().contact.split(' ')[0]}, What Would You Like to Do?</h1>
<form class="sentence" data-do="none"><p>We are ${pick('ck-who', 'Who you are', c.who, Object.entries(KINDS).map(([k, v]) => [k, v[0]]))} and want to ${pick('ck-goal', 'What you want to do', c.goal, Object.entries(GOALS).map(([k, v]) => [k, v[0]]))}. We need about <span class="pick money"><label class="quiet" for="ck-cost">How much money you need, in dollars</label>$<input id="ck-cost" inputmode="numeric" autocomplete="off" size="8" value="${c.cost ? c.cost.toLocaleString('en-US') : ''}" data-in="cost"></span> and can add ${pick('ck-share', 'How much you add yourself', c.share, shares)} ourselves.</p></form>
<p class="lead tally" role="status">${yes.length ? `${word(yes.length)} of ${openNow} open programs ${yes.length === 1 ? 'fits' : 'fit'}.` : `None of the ${openNow} open programs fits yet. The reasons below show what would change that.`}</p></section>
<section class="band pine"><h2>Your Applications</h2><ul class="mine">${mine.map(a => h`<li><a href="#/${['funded', 'offered'].includes(a.status) ? 'recipient/' + awardOf(a).id : 'applicant/' + a.id}"><strong>${titleOf(a)}</strong><span>${state(a)}</span></a></li>`)}</ul></section>
</div>
${yes.length ? h`<section class="band white"><h2>${yes.length === 1 ? 'This Program Fits' : 'These Programs Fit'}</h2><ul class="fit">${yes.map(({ p, i }) => { const d = houseOf(p, 0, i); const draft = S.apps.find(a => a.mine && a.program === p.id && a.status === 'draft'); return h`<li><div class="art" style="--w:${d.w}">${d.svg}</div><div><h3>${p.name}</h3><p class="lead">${p.line}</p><p>${usd(p.min)} to ${usd(p.max)} for each project. ${p.share ? `You add at least ${p.share} percent. ` : ''}Open until ${date(p.closes)}, that is ${inDays(p.closes)}.</p><button type="button" class="go" data-do="start:${p.id}">${draft ? 'Go On With Your Application' : 'Start an Application'}</button></div></li>`; })}</ul></section>` : ''}
<section class="band mist"><h2>${yes.length ? 'These Do Not Fit This Time' : 'All Programs'}</h2><ul class="unfit">${no.map(({ p, f }) => h`<li><h3>${p.name}</h3><p>${f.why.slice(0, 2).join(' ')}</p></li>`)}</ul></section>` };
}

/* ---------- the application ---------- */
const field = (q, v, bad) => {
  const id = 'q-' + q.id, by = [q.help && id + '-h', bad && id + '-e'].filter(Boolean).join(' '), tie = by ? safe(` aria-describedby="${by}"`) : '', inv = bad ? safe(' aria-invalid="true"') : '';
  const help = q.help ? h`<p class="help" id="${id}-h">${q.help}</p>` : '', err = bad ? h`<p class="err" id="${id}-e">${bad}</p>` : '';
  if (q.options) return h`<fieldset class="q" id="${id}" tabindex="-1"${tie}><legend>${q.ask}</legend>${help}<div class="blocks">${q.options.map((o, i) => h`<label><input type="radio" name="${id}" value="${o}"${v === o ? safe(' checked') : ''} data-pick="answer:${q.id}"><span>${o}</span></label>`)}</div>${err}</fieldset>`;
  if (q.type === 'yesno') return field({ ...q, options: ['Yes', 'No'] }, v, bad);
  return h`<div class="q"><label for="${id}">${q.ask}</label>${help}${q.type === 'long' ? h`<textarea id="${id}" rows="6" maxlength="${q.max || 900}" data-in="answer:${q.id}"${tie}${inv}>${v ?? ''}</textarea>` : h`<input id="${id}" value="${v ?? ''}" maxlength="${q.max && q.type !== 'number' ? q.max : 120}"${q.type === 'number' ? safe(' inputmode="numeric" class="short"') : ''}${q.type === 'money' ? safe(' inputmode="numeric" class="short"') : ''} autocomplete="off" data-in="answer:${q.id}"${tie}${inv}>`}${err}</div>`;
};
const progressBox = a => { const n = parts(a), d = doneParts(a); return h`<div class="house" id="house">${progress(n, d, n === d)}<p id="count"><strong>${d} of ${n}</strong> parts are done</p><p id="saved">${a.savedAt ? `Saved at ${time(a.savedAt)}` : 'It saves itself as you write'}</p></div>`; };
const totals = (a, p) => { const t = amountOf(a); return h`<p id="total" class="sum" role="status">${t ? h`Together <strong>${usd(t)}</strong>${t > p.max ? h`, which is ${usd(t - p.max)} more than this program gives` : ''}` : 'Your lines add up here'}</p>`; };

function paper(a, d, doc, asked, bad) {
  const why = odd[a.id + doc.id] || (!d && bad);
  return h`<li id="d-${doc.id}" tabindex="-1"><div><h3>${doc.name}</h3><p>${d ? h`<strong>${d.label || d.name}</strong>, ${d.v > 1 ? `version\u00a0${d.v}, ` : ''}added ${moment(d.at)}` : doc.help}</p>${why ? h`<p class="err">${why}</p>` : ''}</div>
<div class="row">${d ? h`${d.sample ? h`<button type="button" class="soft" data-do="look:${a.id}:${doc.id}">Look at It<span class="quiet">, ${doc.name}</span></button>` : files.has(a.id + doc.id) ? h`<a class="soft" href="${files.get(a.id + doc.id)}" target="_blank" rel="noopener">Look at It<span class="quiet">, ${doc.name}, opens in a new tab</span></a>` : ''}<button type="button" class="soft" data-do="drop:${doc.id}">Take It Off<span class="quiet">, ${doc.name}</span></button>` : h`<button type="button" class="go" data-do="sample:${doc.id}">Use a Sample Paper<span class="quiet"> for ${doc.name}</span></button>`}
<label class="soft file"><input type="file" class="quiet" data-pick="file:${doc.id}" accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx">${d ? 'Replace It' : 'Choose a File'}<span class="quiet">, ${doc.name}</span></label></div></li>`;
}
function write(a, at) {
  const p = program(a.program), x = a.answers, b = a.budget, d = papers(a), open = openItems(a), tried = a.tried, bad = id => { const o = tried && open.find(o => o.id === id); return o ? o.text : ''; };
  return { title: 'Your Application', tone: 'butter', html: h`
<section class="band butter headline"><p><a href="#/applicant">All Programs</a></p><h1>${p.name}</h1><p class="lead">${p.line} It is ${a.id}, for ${me().name}. It saves itself, so you can stop and come back at any time.</p>
<div class="row"><button type="button" class="go" data-do="fill">Fill It In With a Sample Town</button><span class="beside">Or write your own. Both are fine.</span></div></section>
<div class="form"><aside aria-label="How far you are">${progressBox(a)}</aside><form data-do="send" novalidate>
${tried && open.length ? h`<div class="alert" id="alert" data-into tabindex="-1"><h2>${open.length < 4 ? 'Almost There. ' : ''}${open.length === 1 ? 'One Thing Is' : word(open.length) + ' Things Are'} Still Open</h2><ul>${open.map(o => h`<li><button type="button" class="plain" data-do="jump:${o.id}">${o.text}</button></li>`)}</ul></div>` : ''}
<section><h2>Your Project</h2>${p.questions.map(q => field(q, x[q.id], bad('q-' + q.id)))}</section>
<section><h2>Your Budget</h2><p>Whole dollars are fine. This program gives ${usd(p.min)} to ${usd(p.max)}, with up to ${p.admin} percent for administration.</p>
<div class="lines">${p.lines.map((l, i) => h`<div class="q line"><label for="b-${i}">${l}</label><span class="cash">$<input id="b-${i}" inputmode="numeric" autocomplete="off" value="${b[i] ? (+b[i]).toLocaleString('en-US') : ''}" data-in="line:${i}"${bad('b-' + i) ? safe(` aria-invalid="true" aria-describedby="b-${i}-e"`) : ''}></span>${bad('b-' + i) ? h`<p class="err" id="b-${i}-e">${bad('b-' + i)}</p>` : ''}</div>`)}</div>${totals(a, p)}
${p.share ? h`<div class="q line"><label for="own">What do you add yourself?</label><p class="help" id="own-h">At least ${p.share} percent of the amount above.</p><span class="cash">$<input id="own" inputmode="numeric" autocomplete="off" value="${a.own ? (+a.own).toLocaleString('en-US') : ''}" data-in="own" aria-describedby="own-h${bad('own') ? ' own-e' : ''}"${bad('own') ? safe(' aria-invalid="true"') : ''}></span>${bad('own') ? h`<p class="err" id="own-e">${bad('own')}</p>` : ''}</div>` : ''}</section>
<section><h2>Your Papers</h2><p>PDF, pictures, Word or Excel, up to 10 MB each. Your own file stays on your device; this demonstration keeps only its name.</p>
<ul class="papers">${p.documents.map(k => h`${k.need === 'follow' && p.documents.find(z => z.need === 'follow') === k ? h`<li class="between"><p><strong>This one may follow later.</strong> We will remind you in good time.</p></li>` : ''}${paper(a, d[k.id], k, false, bad('d-' + k.id))}`)}</ul></section>
<section class="last"><button type="submit" class="go big">Send My Application</button><p>You can still read it afterwards. Nobody sees it before you send it.</p></section></form></div>` };
}

/* ---------- where it is now ---------- */
export function path(a) {
  const w = awardOf(a), no = a.status === 'declined';
  const s = [['Sent', a.sentAt], ['Checked', a.checkedAt], ['Scored', a.scoredAt || (['decide', 'offered', 'funded'].includes(a.status) ? a.checkedAt : null)], [no ? 'Not Funded' : 'Approved', no ? a.decidedAt : w && w.approvedAt], ...(no ? [] : [['Signed', w && w.signedAt], ['First Payment', w && (S.pays.filter(p => p.award === w.id && p.status === 'paid').sort((x, y) => x.paidAt.localeCompare(y.paidAt))[0] || {}).paidAt]])];
  return journey(s);
}
function status(a) {
  const p = program(a.program), d = papers(a), want = (a.asks || []).filter(q => !q.doneAt), ask = want[0], have = ask && d[ask.doc], doc = ask && p.documents.find(k => k.id === ask.doc), x = answers(a), b = budget(a);
  const next = { sent: ['manager/a/' + a.id, 'Go On as Program Manager', 'Next, Theo Marchetti checks it. Rules look at every answer, amount and paper first.'], review: ['reviewer/' + a.id, 'Go On as Reviewer', `Now ${list((a.reviewers || []).map(r => staff[r].name))} give points for each criterion.`], decide: ['approver/' + a.id, 'Go On as Approver', 'The scores are in. Next, June Halloran decides.'] }[a.status];
  return { title: titleOf(a), tone: 'butter', html: h`
<section class="band butter headline"><p><a href="#/applicant">All Programs</a></p><h1>${a.justSent ? `Thank You, ${me().contact.split(' ')[0]}. ${a.id} Has Arrived` : a.status === 'asked' ? 'One Paper Is Missing' : titleOf(a)}</h1><p class="lead">${a.status === 'asked' ? h`${titleOf(a)}, ${a.id}, ${p.name}` : h`${a.justSent ? titleOf(a) + ', ' : a.id + ', '}${p.name}, ${usd(amountOf(a))}. ${next ? next[2] : state(a)}`}</p>${next && !ask ? h`<div class="row"><a class="go big" id="next" href="#/${next[0]}">${next[1]}</a></div>` : ''}${path(a)}</section>
${ask ? h`<section class="band white narrow"><h2>${staff[ask.by].name} Wrote to You ${when(ask.at).startsWith('Today') || when(ask.at).startsWith('Yesterday') ? when(ask.at).split(',')[0] : 'on ' + dateShort(ask.at)}</h2><blockquote>${(ask.text || asking(a, doc)).split('\n').filter(Boolean).map(t => h`<p>${t}</p>`)}</blockquote>
<ul class="papers">${paper(a, have, doc)}</ul>${have ? h`<div class="row"><button type="button" class="go big" data-do="back">Send It to ${staff[ask.by].name}</button></div>` : ''}</section>` : ''}
${a.status === 'declined' ? h`<section class="band mist"><h2>The Letter</h2>${letterFor(a)}</section>` : ''}
<section class="band ${ask ? 'mist' : 'white'}"><h2>What You Sent</h2>${sheet(a, [], a.status === 'sent')}</section>` };
}
export const asking = (a, doc) => `Dear ${orgOf(a).contact},\n\nThank you for the application “${titleOf(a)}”. It is almost complete. Only one paper is missing: ${doc.name}.\n\nWould you please add it in the portal? A photo of the page is fine, and your place in line stays as it is.\n\nKind regards,\n${staff.theo.name}`;

// The application as staff and applicant read it. "mark" puts a light behind what a criterion looks at.
export function sheet(a, mark = [], early) {
  const p = program(a.program), x = answers(a), b = budget(a), d = papers(a), total = b.reduce((s, n) => s + (+n || 0), 0), lit = id => mark.includes(id) ? safe(' class="on"') : '';
  return h`<div class="sheet"><dl>${p.questions.map(q => h`<div${lit(q.id)}><dt>${q.ask}</dt><dd>${q.type === 'number' ? (+digits(x[q.id])).toLocaleString('en-US') : x[q.id] || 'No answer yet'}</dd></div>`)}</dl>
<table${lit('budget')}><caption>Budget</caption><tbody>${p.lines.map((l, i) => h`<tr><th scope="row">${l}</th><td>${usd(+b[i] || 0)}</td></tr>`)}<tr class="sumrow"><th scope="row">Asked for</th><td>${usd(total)}</td></tr>${p.share ? h`<tr><th scope="row">Added by the applicant</th><td>${usd(ownMoney(a))}</td></tr>` : ''}</tbody></table>
<ul class="have">${p.documents.map(k => { const f = d[k.id]; return h`<li${lit('doc:' + k.id)}>${f ? f.sample ? h`<button type="button" class="plain" data-do="look:${a.id}:${k.id}">${k.name}</button>${f.v > 1 ? `, version\u00a0${f.v}` : ''}` : h`${k.name}: ${f.name}${f.v > 1 ? `, version\u00a0${f.v}` : ''}` : early && k.need === 'follow' ? `${k.name} may still follow.` : h`<mark>${k.name} is missing</mark>`}</li>`; })}</ul></div>`;
}

/* ---------- a sample to fill in ---------- */
const SAMPLE = {
  building: { title: 'Mill Street Homes', where: '14 to 24 Mill Street, Harrow Mills', homes: 6, need: 'Six homes on Mill Street have been empty since the paper mill closed. Two roofs leak, and the neighbors worry about fire. 54 families in Harrow Mills wait for a home of this size. The school and the bus stop are five minutes away on foot.', lead: 'Nora Castellan, who also looks after the Canal Street Houses.' },
  planning: { title: 'Homes Around the Old Mill', where: 'The mill yard between Mill Street and the river', homes: 90, need: 'When the plan is done, we know where homes can stand, what they may look like and how people get to the station on foot. A vote at town meeting in the fall waits for this plan.', lead: 'Nora Castellan, with one planner for two days each week.' },
  support: { title: 'Open Evenings on Mill Street', where: 'The library on Mill Street, Harrow Mills', homes: 180, need: 'Tenants in Harrow Mills often ask for help when it is almost too late. On two evenings each week they could talk with somebody who knows the forms, the courts and the landlords.', lead: 'Nora Castellan, with two volunteers from the library.' }
};
function sampleFor(a) {
  const p = program(a.program), s = SAMPLE[p.type] || SAMPLE.support, c = S.check, amount = Math.max(p.min, Math.min(p.max, c.cost && c.goal === 'repair' && p.type === 'building' ? c.cost : Math.round((p.min + p.max) * 0.45 / 1000) * 1000));
  p.questions.forEach(q => { const had = a.answers[q.id]; if (had && String(had).trim()) return; a.answers[q.id] = q.options ? q.options[q.id === 'empty' ? 2 : 0] : s[q.id] != null ? (q.type === 'number' ? Math.min(q.max || 1e9, Math.max(q.min || 1, s[q.id])) : s[q.id]) : q.type === 'number' ? Math.max(q.min || 1, 12) : q.type === 'long' ? 'The neighbors asked for it at two meetings in the spring. We wrote down what they said and what it would take, and the select board agreed to try.' : 'Yes, and we would be glad to tell you more.'; });
  const parts = p.type === 'building' ? [0.8, 0.09, 0.04, 0.07] : p.type === 'planning' ? [0.68, 0.14, 0.11, 0.07] : [0.62, 0.2, 0.1, 0.08];
  if (!amountOf(a)) { const step = amount > 100000 ? 500 : 50, adm = p.lines.findIndex(l => /^Admin/i.test(l)), k = p.lines.map((l, i) => i === adm ? 0.07 : parts[i] || 0.05), sum = k.reduce((x, y) => x + y, 0); const l = k.map(v => Math.floor(amount * v / sum / step) * step); l[adm === 0 ? 1 : 0] += amount - l.reduce((x, y) => x + y, 0); a.budget = l; }
  if (p.share && !+a.own) a.own = Math.ceil(amountOf(a) * Math.max(p.share, 12) / 100 / 500) * 500;
}
const touch = a => { a.savedAt = now(); a.justSent = false; };
const attach = (a, id, f) => { odd[a.id + id] = ''; const old = (a.docs = a.docs || {})[id] || (papers(a)[id] || null); a.docs[id] = { ...f, at: now(), v: old ? (old.v || 1) + 1 : ((a.gone || {})[id] || 0) + 1, by: me().contact }; a.missing = (a.missing || []).filter(x => x !== id); if (a.status !== 'draft') note(me().contact, 'Applicant', a.id, `Added the paper “${program(a.program).documents.find(d => d.id === id).name}”`); touch(a); };

export default {
  view(at) { const a = at.args[0] && app(at.args[0]); return !a ? first() : a.status === 'draft' && a.mine ? write(a, at) : a.org === TOWN ? status(a) : first(); },
  on: {
    none() { return { skip: true }; },
    check({ el, rest }) { S.check[rest[0]] = rest[0] === 'share' ? +el.value : el.value; },
    cost({ el, e }) { S.check.cost = digits(el.value); },
    start({ rest }) {
      const p = program(rest[0]), had = S.apps.find(a => a.mine && a.program === p.id && a.status === 'draft'); if (had) return { go: '#/applicant/' + had.id };
      const n = Math.max(200, ...S.apps.filter(a => a.program === p.id).map(a => +a.id.split('-')[1])) + 1, a = { id: `${p.code}-${n}`, program: p.id, org: TOWN, status: 'draft', mine: true, title: '', answers: {}, budget: p.lines.map(() => 0), own: 0, docs: {}, tone: 0, street: '', amount: 0 };
      S.apps.push(a); note(me().contact, 'Applicant', a.id, `Began an application to ${p.name}`); return { go: '#/applicant/' + a.id };
    },
    answer({ el, at, rest }) { const a = app(at.args[0]), q = program(a.program).questions.find(q => q.id === rest[0]); a.answers[rest[0]] = q.type === 'number' ? digits(el.value) || '' : el.value; touch(a); },
    line({ el, at, rest }) { const a = app(at.args[0]); a.budget[+rest[0]] = digits(el.value); touch(a); },
    own({ el, at }) { const a = app(at.args[0]); a.own = digits(el.value); touch(a); },
    fill({ at }) { const a = app(at.args[0]); sampleFor(a); touch(a); const left = openItems(a); return { say: `Filled in. ${left.length ? many(left.length, 'part') + ' still open.' : 'Everything is ready to send.'}`, focus: left.length ? '#' + left[0].id : 'button[type=submit]' }; },
    sample({ at, rest }) { const a = app(at.args[0]), k = program(a.program).documents.find(d => d.id === rest[0]); attach(a, k.id, { name: k.sample, sample: k.sample, label: 'Sample paper' }); return { focus: a.status === 'draft' ? '#d-' + k.id : '[data-do=back]', say: `${k.name} is added.` }; },
    file({ el, at, rest }) {
      const a = app(at.args[0]), f = el.files && el.files[0], k = program(a.program).documents.find(d => d.id === rest[0]); if (!f) return { skip: true };
      const no = f.size > 10485760 ? `${f.name} has ${size(f.size)}. Files up to 10 MB are fine.` : /\.(pdf|jpe?g|png|docx|xlsx)$/i.test(f.name) ? '' : `${f.name} is not a PDF, a picture, a Word or an Excel file. Please choose another one.`; el.value = '';
      if (no) { odd[a.id + k.id] = no; return { say: no, focus: '#d-' + k.id }; }
      files.set(a.id + k.id, URL.createObjectURL(f)); attach(a, k.id, { name: f.name.slice(0, 80), size: f.size, label: `${f.name.slice(0, 80)} (${size(f.size)})` }); return { say: `${f.name} is added.`, focus: a.status === 'draft' ? '#d-' + k.id : '[data-do=back]' };
    },
    drop({ at, rest }) { const a = app(at.args[0]), id = rest[0]; odd[a.id + id] = ''; (a.gone = a.gone || {})[id] = (a.docs[id] || {}).v || 0; delete a.docs[id]; if (a.status !== 'draft') a.missing = [...(a.missing || []), id]; touch(a); return { focus: '#d-' + id }; },
    jump({ rest }) { return { focus: '#' + rest[0] }; },
    send({ at }) {
      const a = app(at.args[0]), open = openItems(a); if (open.length) { a.tried = true; return { focus: '#alert', say: `${many(open.length, 'thing')} still open.` }; }
      a.title = titleOf(a); a.amount = amountOf(a); a.street = (/(?:\d[\w\s-]*?\s)?([A-Z][\w.]+(?:\s[A-Z][\w.]+)*)/.exec(String(a.answers.where || '')) || [])[1] || ''; a.missing = program(a.program).documents.filter(d => !papers(a)[d.id]).map(d => d.id); a.status = 'sent'; a.sentAt = now(); a.justSent = true; a.tried = false;
      note(me().contact, 'Applicant', a.id, `Sent the application “${a.title}”`); return { focus: 'h1', say: `Thank you. ${a.id} has arrived.` };
    },
    back({ at }) { const a = app(at.args[0]); a.asks.forEach(q => { if (papers(a)[q.doc]) q.doneAt = now(); }); if (a.asks.every(q => q.doneAt)) { a.status = 'sent'; a.backAt = now(); note(me().contact, 'Applicant', a.id, 'Sent the missing paper'); } return { focus: 'h1', say: 'Thank you. Theo Marchetti has it now.' }; }
  }
};
