// The seat of the town that got the money: sign, ask for payments, send reports.
import { h, usd, many, date, now, today, safe, digits, size, inDays, days, moment } from './kit.js';
import { S, orgs, TOWN, program, award, pay, appOf, linesOf, awardMoney, reportsOf, nextReport, isLate, lastDay, note } from './store.js';
import { mayAsk } from './rules.js';
import { titleOf } from './detail.js';
import { letterFor } from './letter.js';
import { legend, thin } from './chart.js';
import { onward, journey } from './frame.js';

const me = () => orgs[TOWN], first = () => me().contact.split(' ')[0], mine = () => S.awards.filter(w => appOf(w).org === TOWN).sort((a, b) => (a.signedAt ? 1 : 0) - (b.signedAt ? 1 : 0) || (appOf(b).mine ? 1 : 0) - (appOf(a).mine ? 1 : 0));
const ask = w => (S.ask = S.ask || {})[w.id] || (S.ask[w.id] = { line: null, amount: 0, invoice: '', paper: null });
const files = new Map();
let stop = {}, sent = {}, tick = {}, words = {}, wrong = {}, whole = '';

export const payState = x => ({ waiting: (x.yes || []).length ? 'One yes is in. One more person in Finance has to agree.' : 'It is with Finance. Two people look at it.', approved: 'Two people said yes. It goes out with tonight’s file.', sent: 'The finance system has it.', paid: `Paid on ${date(x.paidAt)}, number ${x.finance}.`, returned: `It came back: ${low1(x.why)}. The money is free again in its line.`, back: 'Finance has a question about it.' }[x.status]);
const low1 = s => s ? s[0].toLowerCase() + s.slice(1) : '';

/* ---------- the money of one grant ---------- */
function purse(w, q) {
  const l = linesOf(w), m = awardMoney(w), amount = q ? +q.amount || 0 : 0;
  const row = (x, i) => { const on = q && q.line === i && amount, take = on ? Math.min(amount, x.left) : 0, over = on && amount > x.left; return h`<tr class="${on ? 'here' : ''}"><th scope="row">${x.name}<span class="thin" aria-hidden="true">${[['paid', x.paid], ['due', x.going], [over ? 'over' : 'ask', over ? Math.max(take, x.budget * 0.03) : take], ['free', x.left - take]].filter(p => p[1] > 0).map(p => h`<span class="f-${p[0]}" style="flex-grow:${(p[1] / x.budget * 100).toFixed(2)}"></span>`)}</span></th><td><i>Budget </i>${usd(x.budget)}</td><td><i>Paid </i>${usd(x.paid)}</td><td><i>On Its Way </i>${usd(x.going)}</td><td><i>Left </i><strong>${usd(x.left)}</strong></td></tr>`; };
  return h`<table class="purse"><caption class="quiet">Budget lines</caption><thead><tr><th scope="col">Line</th><th scope="col">Budget</th><th scope="col">Paid</th><th scope="col">On&nbsp;Its Way</th><th scope="col">Left</th></tr></thead><tbody>${l.map(row)}</tbody>
<tfoot><tr><th scope="row">Together</th><td><i>Budget </i>${usd(m.budget)}</td><td><i>Paid </i>${usd(m.paid)}</td><td><i>On Its Way </i>${usd(m.going)}</td><td><i>Left </i><strong>${usd(m.left)}</strong></td></tr></tfoot></table>${legend([['Paid', 'paid'], ['On Its Way', 'due'], ...(amount && q.line != null ? [amount > l[q.line].left ? ['This Payment, Too High', 'over'] : ['This Payment', 'ask']] : []), ['Left', 'free']])}`;
}

function form(w) {
  const q = ask(w), l = linesOf(w), bad = stop[w.id], is = id => bad && bad.id === id, x = q.line != null ? l[q.line] : null, late = isLate(w) && nextReport(w), inv = id => is(id) ? safe(' aria-invalid="true" aria-describedby="refuse"') : '';
  const after = x && q.amount ? (q.amount > x.left ? '' : q.amount === x.left ? `This uses up the line ${x.name}.` : `After this payment ${usd(x.left - q.amount)} is left in ${x.name}.`) : '';
  const no = (...ids) => bad && ids.includes(bad.id) ? h`<div class="refuse" id="refuse" tabindex="-1" data-into><p>${bad.text}</p>${bad.offer > 0 ? h`<button type="button" class="soft" data-do="offer">Ask for ${usd(bad.offer)} Instead</button>` : ''}${bad.report ? h`<button type="button" class="soft" data-do="toreport">Go to the Report</button>` : ''}</div>` : '';
  return h`<section class="band mist act tall"><h2 id="ask" tabindex="-1">Ask for a Payment</h2>
${late ? h`<p class="hint">The report that was due on ${date(late.due)} comes first. After that you can ask for a payment.</p>` : ''}
<p class="row gap tight"><button type="button" class="soft" data-do="sample:fits">Fill In a Sample That Fits</button><button type="button" class="soft" data-do="sample:high">Fill In a Sample That Is Too High</button></p>
<form data-do="ask" novalidate><fieldset class="q" id="p-line-0" tabindex="-1"><legend>Which budget line is it for?</legend><div class="blocks two">${l.map((y, i) => h`<label><input type="radio" name="line" value="${i}"${q.line === i ? safe(' checked') : ''} data-pick="line"><span>${y.name}<small>${y.left ? `${usd(y.left)} left` : 'Nothing left'}</small></span></label>`)}</div></fieldset>${no('p-line-0')}
<div class="pairs"><div class="q"><label for="p-amount">Amount on the bill</label><span class="cash">$<input id="p-amount" inputmode="numeric" autocomplete="off" value="${q.amount ? (+q.amount).toLocaleString('en-US') : ''}" data-in="amount"${inv('p-amount')}></span></div>
<div class="q"><label for="p-invoice">Number of the bill</label><input id="p-invoice" autocomplete="off" maxlength="30" value="${q.invoice}" data-in="invoice"${inv('p-invoice')}></div></div>
${no('p-amount', 'p-invoice') || h`<p class="after" role="status">${after}</p>`}
<div class="q" id="p-paper" tabindex="-1"><p class="as">The bill itself</p>${q.paper ? h`<p class="help"><strong>${q.paper.name}</strong> is attached.</p>` : h`<p class="help">Finance compares it with the amount.</p>`}<div class="row small tight">${q.paper ? h`${q.paper.total != null ? h`<button type="button" class="soft" data-do="look:bill:${w.id}">Look at It</button>` : files.has(w.id) ? h`<a class="soft" href="${files.get(w.id)}" target="_blank" rel="noopener">Look at It<span class="quiet">, opens in a new tab</span></a>` : ''}<button type="button" class="soft" data-do="drop">Take It Off</button>` : h`<button type="button" class="soft" data-do="bill">Use a Sample Bill</button><label class="soft file"><input type="file" class="quiet" data-pick="file" accept=".pdf,.jpg,.jpeg,.png">Choose a File</label>`}</div></div>${no('p-paper')}
<div class="row gap"><button type="submit" class="go big">Ask for This Payment</button></div></form></section>`;
}
// The payment this visitor asked for last. One that came back makes room for the form again.
const last = w => { const x = sent[w.id] && sent[w.id] !== 'signed' && pay(sent[w.id]); return x && !['back', 'returned'].includes(x.status) ? x : null; };
function thanks(w) {
  const x = last(w), y = x.yes || [], file = S.files.find(f => f.pays.includes(x.id)), paid = x.status === 'paid', is = { waiting: 'Is With Finance', approved: 'Has Both Yeses', sent: 'Is With the Finance System', paid: 'Is Paid' }[x.status];
  return h`<section class="band mist act tall">${onward(`${x.id} ${is}`, `${usd(x.amount)} from ${linesOf(w)[x.line].name}, bill\u00a0${x.invoice}. ${{ waiting: 'Two different people look at it before any money moves.', approved: 'It goes out with tonight’s file.', sent: 'The answer comes the next morning.', paid: `The number of the finance system is ${x.finance}.` }[x.status]}`, paid ? '#/board' : '#/finance', paid ? 'See It on the Board’s Page' : 'Go On as Finance', h`<button type="button" class="soft" data-do="more">Ask for Another Payment</button>`)}
${journey([['Asked', x.askedAt], ['First Yes', y[0] && y[0].at], ['Second Yes', y[1] && y[1].at], ['In the File', file && file.at], ['Paid', x.paidAt]])}</section>`;
}

/* ---------- reports ---------- */
function reports(w) {
  const l = reportsOf(w), next = nextReport(w), a = appOf(w), p = program(a.program), t = words[w.id] || {}, no = wrong[w.id];
  return h`<section class="band ${next && next.due < today() ? 'butter' : 'white'}" id="reports"><h2 id="next-report" tabindex="-1">Reports</h2>
${next ? h`<p class="lead">${next.due < today() ? `Report ${next.n} was due on ${date(next.due)}, ${many(days(next.due, today()), 'day')} ago. Payments go on as soon as it is here.` : `Report ${next.n} is due on ${date(next.due)}, ${inDays(next.due)}. You can send it early.`}</p>
<form class="report" data-do="report" novalidate><div class="q"><label for="r-text">What happened since the last report?</label><textarea id="r-text" rows="4" maxlength="900" data-in="rtext"${no ? safe(' aria-invalid="true" aria-describedby="r-no"') : ''}>${t.text || ''}</textarea></div>
<div class="q"><label for="r-n">${p.type === 'building' ? 'Homes finished so far' : p.type === 'planning' ? 'Meetings held so far' : 'People helped so far'}</label><input id="r-n" class="short" inputmode="numeric" autocomplete="off" value="${t.n ?? ''}" data-in="rnum"></div>
${no ? h`<p class="err" id="r-no">${no}</p>` : ''}<div class="row gap"><button type="submit" class="go">Send the Report</button><button type="button" class="soft" data-do="rsample">Fill In a Sample Report</button></div></form>` : h`<p class="lead">All reports are here. Thank you.</p>`}
${l.some(r => r.sentAt) ? h`<ul class="sentlist">${l.filter(r => r.sentAt).map(r => h`<li><b>Report ${r.n}</b> <span>sent ${moment(r.sentAt)}</span></li>`)}</ul>` : ''}</section>`;
}

function page(w) {
  const a = appOf(w), p = program(a.program), m = awardMoney(w), others = mine().filter(o => o !== w), l = linesOf(w), pays = S.pays.filter(x => x.award === w.id).sort((x, y) => y.id.localeCompare(x.id)), q = ask(w);
  const more = others.length ? h`<section class="band pine"><h2>Your Other Grants</h2><ul class="mine">${others.map(o => h`<li><a href="#/recipient/${o.id}"><strong>${titleOf(appOf(o))}</strong><span>${o.signedAt ? h`${usd(awardMoney(o).left)} of ${usd(appOf(o).amount)} left.${isLate(o) ? h` <mark>A report is late.</mark>` : ''}` : 'The agreement waits for your name.'}</span></a></li>`)}</ul></section>` : '';
  if (!w.signedAt) return { title: 'Sign the Agreement', tone: 'butter', html: h`
<section class="band butter headline"><h1>Good News, ${first()}</h1><p class="lead">${titleOf(a)} gets ${usd(a.amount)} from ${p.name}. The agreement needs your name, and then payments can begin.</p></section>
<div class="duo writing"><section class="band sage"><h2 class="quiet">The Letter</h2>${letterFor(a)}</section><section class="band white act"><h2>Sign the Agreement</h2><p>You agree to use the money for this project, to keep the bills, and to send a short report every ${p.report === 6 ? 'six' : 'three'} months.</p>
<form data-do="sign" novalidate><div class="people"><label><input type="checkbox" id="tick" data-pick="tick"${tick[w.id] ? safe(' checked') : ''}><span class="one"><strong>I read the letter, and I may sign for ${me().name}.</strong></span></label></div>
${stop[w.id] ? h`<p class="refuse" id="refuse" tabindex="-1" data-into>${stop[w.id].text}</p>` : ''}<div class="row gap"><button type="submit" class="go big">Sign as ${me().contact}</button></div></form><p class="gap">In the delivered system this step goes to the signing service you choose.</p></section></div>${more}` };
  return { title: titleOf(a), tone: 'butter', html: h`
<section class="band butter headline scoring"><div><p>${w.id}, ${me().name}</p><h1>${sent[w.id] === 'signed' ? `Thank You, ${first()}. Payments Can Begin` : titleOf(a)}</h1><p class="lead">${sent[w.id] === 'signed' ? titleOf(a) + '. ' : ''}${p.name} gives ${usd(a.amount)} until ${date(lastDay(w))}.</p></div><p class="points cashleft"><b>${usd(m.left)}</b> left to use</p></section>
<div class="duo money"><section class="band white"><h2>Your Budget</h2><p>Every payment belongs to one line. A line can never pay more than it holds.</p>${purse(w, last(w) ? null : q)}</section>
${last(w) ? thanks(w) : form(w)}
${pays.length ? h`<section class="band white under-it"><h3>Payments So Far</h3><ul class="paylist">${(whole === w.id ? pays : pays.slice(0, 5)).map(x => h`<li><span><b>${x.id}</b> ${l[x.line].name}, bill\u00a0${x.invoice}</span><strong>${usd(x.amount)}</strong><em class="${x.status}">${payState(x)}${x.status === 'back' ? h` “${x.question}”` : ''}</em></li>`)}</ul>${pays.length > 5 ? h`<p><button type="button" class="plain" data-do="whole:${w.id}">${whole === w.id ? 'Show Fewer' : `Show All ${pays.length} Payments`}</button></p>` : ''}</section>` : h`<section class="band white under-it"><h3>Payments So Far</h3><p>There are none yet. Each payment you ask for will stand here, with the person who has it.</p></section>`}</div>
<div class="duo writing">${reports(w)}
<section class="band sage" id="letter"><h2>The Letter</h2>${letterFor(a)}<p class="gap"><button type="button" class="soft" data-do="print">Print or Save the Letter</button></p></section></div>${more}` };
}

const at1 = at => award(at.args[0]) || mine()[0];
const SAMPLES = { fits: ['1187', 9600], high: ['1188', 14250] };
export default {
  view(at) { const w = at1(at); return appOf(w).org === TOWN ? page(w) : page(mine()[0]); },
  after(main, at, moved) { const kind = { high: 'high', late: 'fits' }[at.query.try]; if (moved && kind && !sent[at1(at).id]) { const b = main.querySelector(`[data-do="sample:${kind}"]`); if (b) { b.click(); setTimeout(() => { const s = main.querySelector('form[data-do=ask] [type=submit]'); if (s) s.click(); }, 60); } } },
  on: {
    tick({ el, at }) { tick[at1(at).id] = el.checked; },
    sign({ at }) {
      const w = at1(at), a = appOf(w); if (!tick[w.id]) { stop[w.id] = { text: 'Please tick the box first, so that we know you read the letter and may sign.' }; return { focus: '#refuse', say: stop[w.id].text }; }
      w.signedAt = now(); a.status = 'funded'; stop[w.id] = null; sent[w.id] = 'signed'; note(me().contact, 'Recipient', w.id, 'Signed the agreement'); return { focus: 'h1', say: 'Signed. Payments can begin.' };
    },
    sample({ at, rest }) {
      const w = at1(at), q = ask(w), l = linesOf(w), i = l[2] && l[2].left > 0 ? 2 : l.findIndex(x => x.left > 0), high = rest[0] === 'high'; let [no, amount] = SAMPLES[rest[0]];
      if (!high && amount > l[i].left) amount = Math.max(1, Math.round(l[i].left * 0.6 / 10) * 10); if (high && amount <= l[i].left) amount = l[i].left + 2450;
      while (S.pays.some(x => x.award === w.id && x.invoice === no && !['back', 'returned'].includes(x.status))) no = String(+no + 7);
      Object.assign(q, { line: i, amount, invoice: no, paper: { name: `bill-${no}.pdf`, total: amount } }); if (sent[w.id] === 'signed') sent[w.id] = ''; stop[w.id] = null; return { focus: 'form[data-do=ask] [type=submit]', say: 'Filled in.' };
    },
    line({ el, at }) { const w = at1(at); ask(w).line = +el.value; stop[w.id] = null; },
    amount({ el, at }) { const w = at1(at); ask(w).amount = digits(el.value); stop[w.id] = null; },
    invoice({ el, at }) { const w = at1(at); ask(w).invoice = el.value; stop[w.id] = null; },
    bill({ at }) { const w = at1(at), q = ask(w); if (!q.amount || q.line == null) { stop[w.id] = mayAsk(w, { ...q, invoice: 'x', paper: true }) || null; return { focus: stop[w.id] ? '#' + stop[w.id].id : null }; } if (!q.invoice) q.invoice = '1190'; q.paper = { name: `bill-${q.invoice}.pdf`, total: q.amount }; return { focus: 'form[data-do=ask] [type=submit]', say: 'The sample bill is attached.' }; },
    file({ el, at }) {
      const w = at1(at), f = el.files && el.files[0]; if (!f) return { skip: true };
      if (f.size > 10485760 || !/\.(pdf|jpe?g|png)$/i.test(f.name)) { stop[w.id] = { id: 'p-paper', text: `${f.name} cannot be used. A PDF or a picture up to 10 MB is fine.` }; return { focus: '#refuse', say: stop[w.id].text }; }
      files.set(w.id, URL.createObjectURL(f)); ask(w).paper = { name: f.name.slice(0, 80), size: size(f.size) }; stop[w.id] = null; return { focus: 'form[data-do=ask] [type=submit]', say: `${f.name} is attached.` };
    },
    drop({ at }) { ask(at1(at)).paper = null; return { focus: '#p-paper' }; },
    offer({ at }) { const w = at1(at), q = ask(w); q.amount = stop[w.id].offer; if (q.paper && q.paper.total) q.paper.total = q.amount; stop[w.id] = null; return { focus: 'form[data-do=ask] [type=submit]', say: `The amount is ${usd(q.amount)} now.` }; },
    toreport() { return { focus: '#next-report' }; },
    ask({ at }) {
      const w = at1(at), q = ask(w), no = mayAsk(w, q);
      if (no) { stop[w.id] = no; if (no.over || no.id === 'p-invoice') note('The system', 'Recipient', w.id, `Refused a payment: ${no.text}`); return { focus: '#refuse', say: no.text }; }
      const x = { id: 'P-' + S.next.pay++, award: w.id, line: q.line, amount: +q.amount, invoice: String(q.invoice).trim(), askedAt: now(), yes: [], status: 'waiting', bill: q.paper.total ?? null, paper: q.paper.name };
      S.pays.push(x); S.ask[w.id] = null; delete S.ask[w.id]; stop[w.id] = null; sent[w.id] = x.id; note(me().contact, 'Recipient', x.id, `Asked for ${usd(x.amount)} from ${linesOf(w)[x.line].name}`); return { focus: '#next', say: `${x.id} is with Finance.` };
    },
    more({ at }) { sent[at1(at).id] = ''; return { focus: '#ask' }; },
    rtext({ el, at }) { const id = at1(at).id; (words[id] = words[id] || {}).text = el.value; wrong[id] = ''; },
    rnum({ el, at }) { const id = at1(at).id; (words[id] = words[id] || {}).n = el.value.replace(/\D/g, ''); },
    rsample({ at }) { const w = at1(at), t = program(appOf(w).program).type; words[w.id] = t === 'building' ? { text: 'Two houses are finished, and the first family moved in. The roofs of the other houses are closed. The inspector comes again next month.', n: '2' } : { text: 'We met with the neighbors twice and wrote down what they need. The next step is ready, and we are on time.', n: '14' }; wrong[w.id] = ''; return { focus: 'form.report [type=submit]', say: 'Filled in.' }; },
    report({ at }) {
      const w = at1(at), t = words[w.id] || {}, r = nextReport(w); if (String(t.text || '').trim().length < 40) { wrong[w.id] = 'One or two sentences are enough. What was done, and what comes next?'; return { focus: '#r-text', say: wrong[w.id] }; }
      if (t.n == null || t.n === '') { wrong[w.id] = 'Please add the number. Zero is fine, too.'; return { focus: '#r-n', say: wrong[w.id] }; }
      (w.sentOn = w.sentOn || {})[r.n] = now(); w.sent = r.n; (w.reports = w.reports || {})[r.n] = { text: t.text, n: +t.n }; words[w.id] = {}; wrong[w.id] = ''; note(me().contact, 'Recipient', w.id, `Sent report ${r.n}`); return { focus: '#next-report', say: `Thank you. Report ${r.n} is here.` };
    },
    whole({ rest }) { whole = whole === rest[0] ? '' : rest[0]; },
    print() { window.print(); return { skip: true }; }
  }
};
