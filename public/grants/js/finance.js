// The seat of Finance: two people for every payment, one file a night, one answer back.
import { h, usd, many, word, low, date, now, today, safe, keep, moment } from './kit.js';
import { S, staff, program, award, pay, appOf, orgOf, linesOf, moneyOf, note, TOWN } from './store.js';
import { mayPay, fileText, answerText } from './rules.js';
import { titleOf } from './detail.js';

const TWO = ['grace', 'samir'], me = () => S.me.finance, other = () => TWO.find(k => k !== me()), name = id => staff[id].name, first = id => name(id).split(' ')[0];
const of = x => { const w = award(x.award), a = appOf(w); return { w, a, g: orgOf(a), p: program(a.program), l: linesOf(w)[x.line] }; };
const files = () => S.files = S.files || [];
const tonight = () => { const l = S.pays.filter(x => x.status === 'approved'); return { id: `GF-${today().replace(/-/g, '')}-${S.next.file}`, day: today(), due: today(), pays: l.map(x => x.id), total: l.reduce((t, x) => t + x.amount, 0) }; };
let stop = {}, back = {}, words = {}, news = '', twice = '';

/* ---------- payments that wait ---------- */
const yes = (x, i) => { const y = x.yes[i]; return y ? h`<li class="lit-yes"><b>${name(y.by)}</b><span>said yes ${moment(y.at)}</span></li>` : h`<li><b>${i ? 'Second person' : 'First person'}</b><span>${x.yes[0] ? `anybody but ${name(x.yes[0].by)}` : 'has not looked yet'}</span></li>`; };
function row(x) {
  const { w, a, g, p, l } = of(x), bad = stop[x.id], q = back[x.id], mine = x.yes.some(y => y.by === me());
  return h`<li class="claim" id="${x.id}" tabindex="-1" data-into><div class="claimtop"><div><h3>${titleOf(a)}</h3><p>${x.id}, ${g.name}, ${p.name}. Bill ${x.invoice}, from the line ${l.name}. ${l.left ? usd(l.left) : 'Nothing'} stays in the line after it.</p></div><p class="much">${usd(x.amount)}</p></div>
<ul class="yeses" aria-label="Who said yes">${yes(x, 0)}${yes(x, 1)}</ul>
${bad ? h`<div class="refuse" id="no-${x.id}" tabindex="-1" data-into><p>${bad.text}</p>${bad.other ? h`<button type="button" class="soft" data-do="swap:${x.id}">Sit Down as ${name(bad.other)}</button>` : ''}</div>` : ''}
${q ? h`<form data-do="back:${x.id}" novalidate><div class="q"><label for="q-${x.id}">What would you like to ask ${g.contact}?</label><textarea id="q-${x.id}" rows="3" maxlength="400" data-in="words:${x.id}">${words[x.id] ?? question(x)}</textarea></div><div class="row gap"><button type="submit" class="go">Send It Back</button><button type="button" class="soft" data-do="stay:${x.id}">Keep It Here</button></div></form>`
    : h`<div class="row">${mine && !bad ? h`<button type="button" class="go" data-do="swap:${x.id}">Sit Down as ${name(other())}<span class="quiet"> for ${x.id}</span></button>` : ''}<button type="button" class="${mine ? 'soft' : 'go'}" data-do="yes:${x.id}">Approve as ${name(me())}<span class="quiet">, ${x.id}</span></button>${x.bill != null || !x.paper ? h`<button type="button" class="soft" data-do="look:bill:${x.id}">Look at the Bill<span class="quiet">, ${x.id}</span></button>` : h`<span>The bill is your own file, ${x.paper}.</span>`}<button type="button" class="soft" data-do="ask:${x.id}">Ask a Question<span class="quiet"> about ${x.id}</span></button></div>`}</li>`;
}
const question = x => x.bill && x.bill !== x.amount ? `Dear ${of(x).g.contact}, the bill says ${usd(x.bill)}, and you asked for ${usd(x.amount)}. Could you please look at it again?` : `Dear ${of(x).g.contact}, could you please add the second page of bill ${x.invoice}?`;

/* ---------- the file and its answer ---------- */
// A line breaks only between two fields
const text = (t, label) => h`<pre class="wire" tabindex="0" role="region" aria-label="${label}">${t.split('\n').map(l => h`<span class="rec">${l.split(/(?<=\|)/).map(f => h`<span>${f}</span>`)}</span>`)}</pre>`;
function out() {
  const t = tonight(), open = files().filter(f => !f.answer).slice(-1)[0];
  if (open) return h`<section class="band butter" id="file"><h2 id="file-top" tabindex="-1">The File Is With the Finance System</h2><p class="lead">${open.id} went out ${moment(open.at)} with ${many(open.pays.length, 'payment')}, ${usd(open.total)}. The answer comes the next morning. Here you can take it right away.</p>${text(fileText(open), 'The file as it was sent')}
${twice === open.id ? h`<div class="refuse" id="twice" tabindex="-1" data-into><p>${open.id} was already sent ${moment(open.at)}. The numbers in it are used up, so nothing is paid twice. This try is written down.</p></div>` : ''}<div class="row gap"><button type="button" class="go big" data-do="answer:${open.id}">Take the Answer Back</button><button type="button" class="soft" data-do="again:${open.id}">Send the Same File Again</button></div></section>`;
  if (t.pays.length) return h`<section class="band butter" id="file"><h2 id="file-top" tabindex="-1">Tonight’s File</h2><p class="lead">Two people said yes to ${t.pays.length === 1 ? 'one payment' : `each of these ${low(t.pays.length)} payments`}, ${usd(t.total)}${t.pays.length === 1 ? '' : ' together'}. This is the exact text that goes to the finance system. It names a payee number and never a bank account.</p>${text(fileText(t), 'The file as it will be sent')}
<div class="row gap"><button type="button" class="go big" data-do="send">Send Tonight’s File</button><button type="button" class="soft" data-do="keep">Download This File</button></div></section>`;
  return h`<section class="band butter" id="file"><h2 id="file-top" tabindex="-1">Tonight’s File Is Empty</h2><p class="lead">A payment comes here right after its second yes.</p></section>`;
}
function answer() {
  const f = files().filter(f => f.answer).slice(-1)[0]; if (!f) return '';
  const paid = f.answer.filter(r => r.ok), no = f.answer.filter(r => !r.ok), mine = f.answer.find(r => of(pay(r.id)).a.org === TOWN);
  return h`<section class="band white" id="back"><h2 id="answer" tabindex="-1">${paid.length ? `${word(paid.length)} ${paid.length === 1 ? 'Payment Is' : 'Payments Are'} Paid` : 'The Answer Is Here'}${no.length ? `, ${word(no.length)} Came Back` : ''}</h2>${text(answerText(f), 'The answer of the finance system')}
<ul class="results">${f.answer.map(r => { const x = pay(r.id), o = of(x); return h`<li class="${r.ok ? '' : 'returned'}"><b>${r.ok ? 'Paid' : 'Came Back'}</b><span><strong>${titleOf(o.a)}</strong>, ${r.id}, ${usd(r.amount)}. ${r.ok ? `${date(r.day)}, number ${r.no}.` : h`The bank says: ${r.why.toLowerCase()}. The money is free again in its line. Only the finance system can change an account, so nobody can redirect a payment here.`}${r.ok ? '' : x.told ? h` <em>${o.g.contact} got a message.</em>` : h` <button type="button" class="plain" data-do="tell:${r.id}">Write to ${o.g.contact}</button>`}</span></li>`; })}</ul>
<h3 class="gap">What Changed</h3><table class="change"><caption class="quiet">Money before and after the answer</caption><thead><tr><th scope="col">Program</th><th scope="col">Paid</th><th scope="col">Committed</th><th scope="col">Left</th></tr></thead><tbody>${f.change.map(c => { const cell = (n, k) => h`<td><i>${n} </i>${c.was[k] === c.is[k] ? h`${usd(c.is[k])}<small>the same</small>` : h`<strong>${usd(c.is[k])}</strong><small>was ${usd(c.was[k])}</small>`}</td>`; return h`<tr><th scope="row">${program(c.p).name}</th>${cell('Paid', 'paid')}${cell('Committed', 'committed')}${cell('Left', 'left')}</tr>`; })}</tbody></table>
<div class="row gap">${mine ? h`<a class="go" href="#/recipient/${pay(mine.id).award}">See It as Recipient</a>` : ''}<a class="${mine ? 'soft' : 'go'}" href="#/board">See It on the Board’s Page</a></div></section>`;
}
function books() {
  const p = S.pays.filter(x => x.status === 'paid'), a = p.reduce((t, x) => t + x.amount, 0), b = ledger(), d = a - b.sum;
  return h`<section class="band mist"><h2>${d ? 'The Two Systems Differ' : 'Both Systems Agree'}</h2><p class="lead">The grant system counts ${p.length.toLocaleString('en-US')} payments and ${usd(a)}. The finance system counts ${b.n.toLocaleString('en-US')} and ${usd(b.sum)}. ${d ? `${usd(Math.abs(d))} differ, and ${name('samir')} gets a task.` : 'The totals are compared every morning.'}</p>
${files().length ? h`<ul class="sentlist">${[...files()].reverse().map(f => h`<li><b>${f.id}</b> <span>${many(f.pays.length, 'payment')}, ${usd(f.total)}, sent ${moment(f.at)}${f.answer ? `, answered` : ''}</span></li>`)}</ul>` : ''}</section>`;
}
// The books of the finance system are kept apart: what was paid before the first visit, and then only what its own answers say
const ledger = () => { if (!S.books) { const p = S.pays.filter(x => x.status === 'paid'); S.books = { n: p.length, sum: p.reduce((t, x) => t + x.amount, 0) }; } return S.books; };

const act = {
  who({ el, rest }) { S.me.finance = rest[0] || el.value; stop = {}; },
  swap({ rest }) { S.me.finance = other(); stop = {}; return { focus: `[data-do="yes:${rest[0]}"]`, say: `You sit here as ${name(me())} now.` }; },
  yes({ rest }) {
    const x = pay(rest[0]), no = mayPay(x, me()); news = '';
    if (no) { stop[x.id] = no; note('The system', 'Finance', x.id, no.other ? `Refused a second yes from the same person, ${name(me())}` : `Refused it: ${no.text}`); return { focus: `#no-${x.id}`, say: no.text }; }
    x.yes.push({ by: me(), at: now() }); stop[x.id] = null; note(name(me()), 'Finance', x.id, `Approved the payment of ${usd(x.amount)}, ${x.yes.length > 1 ? 'second yes' : 'first yes'}`);
    if (x.yes.length < 2) { news = `The first yes is in. ${x.id} needs one more person.`; return { focus: '#' + x.id, say: news }; }
    x.status = 'approved'; news = `${x.id} has both yeses and is in tonight’s file.`; return { focus: '#news', say: news };
  },
  ask({ rest }) { back[rest[0]] = true; return { focus: '#q-' + rest[0] }; },
  stay({ rest }) { back[rest[0]] = false; return { focus: '#' + rest[0] }; },
  words({ el, rest }) { words[rest[0]] = el.value; return { skip: true }; },
  back({ rest }) { const x = pay(rest[0]), t = String(words[x.id] ?? question(x)).trim(); if (t.length < 10) return { focus: '#q-' + x.id, say: 'Please write one sentence, so that they know what to do.' }; x.status = 'back'; x.question = t; back[x.id] = false; note(name(me()), 'Finance', x.id, 'Sent it back with a question'); news = `${x.id} is back with ${of(x).g.contact}. The money is free again in its line.`; return { focus: '#news', say: news }; },
  send() {
    const f = tonight(); if (!f.pays.length) return { skip: true }; ledger();
    files().push({ ...f, at: now(), by: me() }); S.next.file++; f.pays.forEach(id => { pay(id).status = 'sent'; }); news = ''; twice = ''; note(name(me()), 'Finance', f.id, `Sent ${many(f.pays.length, 'payment')}, ${usd(f.total)}, to the finance system`); return { focus: '#file-top', say: `${f.id} is sent.` };
  },
  again({ rest }) { twice = rest[0]; note('The system', 'Finance', rest[0], 'Refused to send the same file again'); return { focus: '#twice', say: 'Nothing is paid twice.' }; },
  keep() { const f = tonight(); keep(f.id + '.txt', fileText(f) + '\r\n', 'text/plain'); return { say: 'The file is in your downloads.' }; },
  answer({ rest }) {
    const f = files().find(f => f.id === rest[0]), ids = [...new Set(f.pays.map(id => of(pay(id)).p.id))], was = Object.fromEntries(ids.map(id => [id, moneyOf(program(id))])), b = ledger();
    f.back = now(); f.answer = f.pays.map(id => { const x = pay(id), closed = id === 'P-30481'; return closed ? { id, ok: false, day: today(), amount: x.amount, why: 'Account closed' } : { id, ok: true, day: today(), no: 'F-' + S.next.answer++, amount: x.amount }; });
    f.answer.forEach(r => { const x = pay(r.id); if (r.ok) { x.status = 'paid'; x.paidAt = r.day; x.finance = r.no; b.n++; b.sum += r.amount; note('Finance system', 'Finance', r.id, `Paid ${usd(r.amount)}, number ${r.no}`); } else { x.status = 'returned'; x.why = r.why; note('Finance system', 'Finance', r.id, `Sent back ${usd(r.amount)}: ${r.why.toLowerCase()}`); } });
    f.change = ids.map(id => ({ p: id, was: was[id], is: moneyOf(program(id)) })); twice = ''; return { focus: '#answer', say: `${many(f.answer.filter(r => r.ok).length, 'payment')} paid.` };
  },
  tell({ rest }) { const x = pay(rest[0]); x.told = true; note(name(me()), 'Finance', x.id, `Asked ${of(x).g.contact} to confirm the bank account with Finance`); return { focus: '#answer', say: 'The message is sent.' }; }
};

export default {
  view() {
    const w = S.pays.filter(x => x.status === 'waiting').sort((a, b) => (of(b).a.org === TOWN) - (of(a).a.org === TOWN) || b.yes.length - a.yes.length || a.askedAt.localeCompare(b.askedAt));
    return { title: 'Finance', tone: 'pine', html: h`
<section class="band pine"><h1>${w.length ? `${first(me())}, ${word(w.length)} ${w.length === 1 ? 'Payment Waits' : 'Payments Wait'} for a Yes` : `${first(me())}, No Payment Waits`}</h1><p class="lead">Two different people have to say yes to every payment. You can sit here as either of them.</p>
<fieldset class="seats2"><legend class="quiet">You sit here as</legend>${TWO.map(k => h`<label><input type="radio" name="who" value="${k}"${k === me() ? safe(' checked') : ''} data-pick="who"><span><strong>${name(k)}</strong> ${staff[k].role}</span></label>`)}</fieldset></section>
<section class="band white">${news ? h`<p class="hint" id="news" tabindex="-1" data-into>${news}</p>` : ''}${w.length ? h`<h2 class="quiet">Payments That Wait</h2><ul class="claims">${w.map(row)}</ul>` : h`<p class="lead">Everything has both yeses or went back with a question. New requests come from the recipients.</p><p class="gap"><a class="go" href="#/recipient">Ask for a Payment as Recipient</a></p>`}</section>
${out()}${answer()}${books()}` };
  },
  after(main, at, moved) {
    if (!moved) return;
    if (at.query.try === 'twice') { const x = S.pays.find(x => x.status === 'waiting' && x.yes.length === 1); if (x) { S.me.finance = x.yes[0].by; setTimeout(() => { const b = main.querySelector(`[data-do="yes:${x.id}"]`); if (b) b.click(); }, 60); } }
    if (at.query.try === 'file') setTimeout(() => { const b = main.querySelector('[data-do=send]'); if (b) b.click(); setTimeout(() => { const s = main.querySelector('[data-do^=again]'); if (s) { s.scrollIntoView({ block: 'center' }); s.focus(); } }, 120); }, 60);
  },
  on: act
};
