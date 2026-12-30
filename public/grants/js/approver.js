// The seat of the approver: the ranking with the money beside it, the fields, and the letter they write.
import { h, usd, word, date, now, today, safe, digits, list, moment, months } from './kit.js';
import { S, staff, TOWN, program, app, orgOf, awardOf, moneyOf, note } from './store.js';
import { average, spread, mayAward, needsTwo } from './rules.js';
import { titleOf, amountOf } from './detail.js';
import { letterFor, formOf, cut, YEARS } from './letter.js';
import { spreadView } from './reviewer.js';
import { sheet } from './applicant.js';

let stop = {}, fresh = '';
const me = () => S.me.approver, first = id => staff[id].name.split(' ')[0], other = id => id === 'june' ? 'helen' : 'june';
const seat = () => h`<p class="who"><label for="me">You sit here as</label> <span class="drop"><select id="me" data-pick="me">${['june', 'helen'].map(k => h`<option value="${k}"${k === me() ? safe(' selected') : ''}>${staff[k].name}</option>`)}</select></span> <span>${staff[me()].role}</span></p>`;

function table() {
  const all = S.apps.filter(a => a.status === 'decide'), by = S.programs.filter(p => all.some(a => a.program === p.id)).sort((x, y) => all.some(a => a.mine && a.program === y.id) - all.some(a => a.mine && a.program === x.id));
  return { title: 'Approver', tone: 'pine', html: h`
<section class="band pine"><h1>${first(me())}, ${all.length ? `${word(all.length)} ${all.length === 1 ? 'Decision Is' : 'Decisions Are'} Ready` : 'Every Decision Is Made'}</h1>${seat()}<p class="lead">The best score stands first in each program. Each line shows how far the money reaches if you approve from the top.</p></section>
<section class="band white ranks">${by.map(p => { const m = moneyOf(p); let run = m.left; return h`<div class="rank${all.filter(a => a.program === p.id).length > 1 ? ' more' : ''}"><h2>${p.name}</h2><p>${usd(m.left)} left of ${usd(m.money)}. Above ${usd(p.limit)} two people decide.</p>
<table class="stack"><caption class="quiet">${p.name}, by points</caption><thead><tr><th scope="col">Points</th><th scope="col">Application</th><th scope="col">Asks For</th><th scope="col">Left After It</th></tr></thead><tbody>${all.filter(a => a.program === p.id).sort((x, y) => average(y) - average(x)).map(a => { run -= amountOf(a); const far = spread(a).filter(s => s.apart > 1); return h`<tr><td class="n">${Math.round(average(a))}</td><th scope="row"><a href="#/approver/${a.id}">${titleOf(a)}</a><span>${orgOf(a).name}${a.yes ? '. One yes is given, one more is needed' : far.length ? `. Reviewers differ on ${list(far.map(s => s.c.name))}` : ''}</span></th><td><i>Asks for </i>${usd(amountOf(a))}</td><td class="${run < 0 ? 'lacks' : ''}">${run < 0 ? h`${usd(-run)} short` : h`<i>Leaves </i>${usd(run)}`}</td></tr>`; })}</tbody></table></div>`; })}</section>` };
}

function decide(a) {
  const p = program(a.program), f = formOf(a), m = moneyOf(p), bad = stop[a.id], two = needsTwo(a, f.amount), yes = a.yes && a.yes[0], no = f.word === 'no';
  return { title: titleOf(a), tone: 'pine', html: h`
<section class="band pine headline scoring"><div><p><a href="#/approver">All Decisions</a></p><h1>${titleOf(a)}</h1><p class="lead">${orgOf(a).name} asks for ${usd(amountOf(a))}. ${p.name} has ${usd(m.left)} left.</p>${seat()}</div><p class="points"><b>${Math.round(average(a))}</b> of 100</p></section>
<div class="duo writing"><form class="band white" data-do="yes" novalidate><h2>${no ? 'A Kind No' : 'The Award'}</h2>
<fieldset class="q"><legend>What would you like to do?</legend><div class="blocks">${[['yes', 'Approve It'], ['no', 'Not This Time']].map(([v, t]) => h`<label><input type="radio" name="word" value="${v}"${f.word === v ? safe(' checked') : ''}${yes ? safe(' disabled') : ''} data-pick="set:word"><span>${t}</span></label>`)}</div></fieldset>
${no ? '' : h`<div class="q"><label for="f-amount">Amount</label><p class="help" id="f-amount-h">${usd(amountOf(a))} was asked for. You can give less, but not more.</p><span class="cash">$<input id="f-amount" inputmode="numeric" autocomplete="off" value="${f.amount ? (+f.amount).toLocaleString('en-US') : ''}" data-in="set:amount" aria-describedby="f-amount-h"${bad && bad.id === 'f-amount' ? safe(' aria-invalid="true"') : ''}${yes ? safe(' readonly') : ''}></span></div>
<div class="q"><label for="f-start">First day of the work</label><input id="f-start" type="date" class="short" min="${today()}" value="${f.start}" data-pick="set:start"${yes ? safe(' readonly') : ''}></div>
<fieldset class="q"><legend>Time to finish</legend><div class="blocks">${YEARS.map(([n, t]) => h`<label><input type="radio" name="months" value="${n}"${+f.months === n ? safe(' checked') : ''}${yes ? safe(' disabled') : ''} data-pick="set:months"><span>${n} months</span></label>`)}</div></fieldset>`}
<div class="q"><label for="f-first">A sentence of your own</label><p class="help">It goes into the letter as you write it. You can leave it empty.</p><textarea id="f-first" rows="3" maxlength="400" data-in="set:first"${yes ? safe(' readonly') : ''}>${f.first}</textarea></div>
${bad ? h`<div class="refuse" id="refuse" tabindex="-1" data-into><p>${bad.text}</p>${bad.offer > 0 ? h`<button type="button" class="soft" data-do="offer">Use ${usd(bad.offer)}</button>` : ''}${bad.person ? h`<button type="button" class="soft" data-do="other">Sit Down as ${staff[other(me())].name}</button>` : ''}</div>` : ''}
${!no && two ? h`<p class="hint" id="two">${yes ? `${staff[yes.by].name} said yes ${moment(yes.at)}. The award is above ${usd(p.limit)}, so one more person has to agree.` : `This is above ${usd(p.limit)}, so two people have to say yes. You are the first.`}</p>` : ''}
<div class="row gap"><button type="submit" class="go big">${no ? 'Send This Letter' : two ? (yes ? 'Give the Second Yes' : 'Give the First Yes') : 'Approve This Award'}</button></div></form>
<section class="band sage" aria-label="The letter as it stands"><h2>The Letter Writes Itself</h2>${letterFor(a, true)}</section></div>
<section class="band white"><h2>What the Reviewers Said</h2>${spreadView(a)}</section><section class="band mist"><h2>The Application</h2>${sheet(a)}</section>` };
}

function done(a) {
  const w = awardOf(a), g = orgOf(a), no = a.status === 'declined', m = moneyOf(program(a.program));
  return { title: titleOf(a), tone: 'pine', html: h`
<section class="band pine headline"><p><a href="#/approver">All Decisions</a></p><h1>${fresh === a.id ? (no ? 'The Letter Is on Its Way' : w.signedAt ? `${g.name} Signed` : 'Approved, and the Letter Is on Its Way') : titleOf(a)}</h1><p class="lead">${no ? `${g.name} knows why, and is welcome to apply again.` : `${w.id}, ${usd(a.amount)} for ${g.name}. Approved by ${list(w.yes.map(y => staff[y].name))}. ${program(a.program).name} now has ${usd(m.left)} left.${w.signedAt ? '' : ` Next, ${g.contact} signs the agreement, and then payments can begin.`}`}</p>
<div class="row">${no || w.signedAt ? h`<a class="go" href="#/approver">See the Other Decisions</a>` : g.id === TOWN ? h`<a class="go big" id="next" href="#/recipient/${w.id}">Go On as Recipient</a>` : h`<button type="button" class="go big" data-do="sign">Let ${g.name} Sign</button><a class="soft" href="#/approver">See the Other Decisions</a>`}</div></section>
<section class="band sage aside" id="letter"><div><h2>The Letter</h2><p class="lead">${no ? 'It names the strongest side and the open question, both taken from the points of the reviewers.' : `Every amount and date in it comes from the fields that ${list(w.yes.map(y => staff[y].name))} approved.`}</p><div class="row"><button type="button" class="soft" data-do="print">Print or Save the Letter</button></div></div>${letterFor(a)}</section>` };
}

export default {
  view(at) { const a = at.args[0] && app(at.args[0]); if (!a) return table(); if (a.status === 'decide') return decide(a); if (['offered', 'funded', 'declined'].includes(a.status)) return done(a); return table(); },
  on: {
    me({ el, at }) { S.me.approver = el.value; if (at.args[0]) stop[at.args[0]] = null; },
    other({ at }) { S.me.approver = other(me()); stop[at.args[0]] = null; return { focus: 'button[type=submit]', say: `You sit here as ${staff[me()].name} now.` }; },
    set({ el, at, rest }) { const a = app(at.args[0]); a.form = { ...formOf(a), [rest[0]]: rest[0] === 'amount' ? digits(el.value) : el.value }; stop[a.id] = null; },
    offer({ at }) { const a = app(at.args[0]); a.form = { ...formOf(a), amount: stop[a.id].offer }; stop[a.id] = null; return { focus: '#f-amount' }; },
    yes({ at }) {
      const a = app(at.args[0]), f = formOf(a), p = program(a.program), who = staff[me()].name;
      if (f.word === 'no') { a.form = f; a.status = 'declined'; a.decidedAt = now(); fresh = a.id; note(who, 'Approver', a.id, 'Decided not to fund it this time and sent the letter'); return { focus: 'h1', say: 'The letter is on its way.' }; }
      const no = mayAward(a, f, me()); if (no) { stop[a.id] = no; note('The system', 'Approver', a.id, `Refused the award: ${no.text}`); return { focus: '#refuse', say: no.text }; }
      a.form = f; a.yes = [...(a.yes || []), { by: me(), at: now() }]; note(who, 'Approver', a.id, `Approved ${usd(+f.amount)}${needsTwo(a, +f.amount) ? (a.yes.length === 1 ? ', first yes' : ', second yes') : ''}`);
      if (needsTwo(a, +f.amount) && a.yes.length < 2) return { focus: '#two', say: 'Thank you. One more person has to say yes.' };
      const lines = cut(a, +f.amount), was = amountOf(a); a.asked = was; a.amount = +f.amount; if (a.budget) a.budget = lines;
      const w = { id: 'A-' + S.next.award++, app: a.id, lines, approvedAt: now(), start: f.start, months: +f.months, first: f.first, yes: a.yes.map(y => y.by), sent: 0 };
      S.awards.push(w); a.status = 'offered'; a.decidedAt = now(); fresh = a.id; note(who, 'Approver', w.id, `Made the award for “${titleOf(a)}”, ${usd(a.amount)}`); return { focus: 'h1', say: 'Approved. The letter is on its way.' };
    },
    sign({ at }) { const a = app(at.args[0]), w = awardOf(a); w.signedAt = now(); a.status = 'funded'; note(orgOf(a).contact, 'Recipient', w.id, 'Signed the agreement'); return { focus: 'h1', say: `${orgOf(a).name} signed.` }; },
    print() { window.print(); return { skip: true }; }
  }
};
