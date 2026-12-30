import { h, usd, many } from './kit.js';
import { S, save, openApps, moneyOf, isOpen, stageName } from './store.js';
import { houseOf, scaffold } from './house.js';
import { SEATS, waiting, NOTICE } from './frame.js';
import { titleOf } from './detail.js';

export const street = (href, night) => S.programs.filter(p => !p.draft).map((p, i) => {
  const n = openApps(p.id).length, d = houseOf(p, n, i, { night, open: isOpen(p), grow: p.justOpened }), left = moneyOf(p).left;
  return h`<li style="--w:${d.w}"><a href="${href(p)}" data-name="${p.name}: ${n ? many(n, 'open application') : 'no open applications'}, ${usd(left)} left"><span class="quiet">${p.name}, ${many(n, 'open application')}, ${usd(left)} left</span>${d.svg}</a></li>`;
});
export const followUp = a => ({ draft: ['applicant/' + a.id, 'Go On Writing'], sent: ['manager/a/' + a.id, 'Go On as Program Manager'], asked: ['applicant/' + a.id, 'Go On as Applicant'], review: ['reviewer/' + a.id, 'Go On as Reviewer'], decide: ['approver/' + a.id, 'Go On as Approver'], offered: ['recipient', 'Go On as Recipient'], funded: ['recipient', 'Go On as Recipient'], declined: ['applicant/' + a.id, 'Read the Letter'] }[a.status]);

const DARES = [
  ['#/recipient/A-2003?try=high', 'Ask for More Than the Budget Line Holds', 'The system tells you how much is left, and offers that amount.'],
  ['#/recipient/A-2086?try=late', 'Ask for Money While a Report Is Late', 'The report comes first, and then the payment.'],
  ['#/finance?try=twice', 'Approve One Payment With One Person', 'The second yes has to come from somebody else.'],
  ['#/manager/a/VH-320?try=tie', 'Pick a Reviewer Who Knows the Applicant', 'The system knows who sat on which board, and says so.'],
  ['#/finance?try=file', 'Send the Same Payment File Twice', 'Nothing is paid twice, and the second try is written down.'],
  ['#/admin?try=weights', 'Open a Program With a Mistake in It', 'It stays closed until every rule is right.']
];

export default {
  view() {
    const mine = S.apps.filter(a => a.mine).slice(-1)[0], sc = scaffold();
    return { title: '', tone: 'butter', html: h`
<section class="sky butter">
  <h1>One Housing Grant, From the First Question to the Paid Invoice</h1>
  <div class="opening"><div><p class="lead">Take a seat, do the work, and see it arrive at the next person. Every rule works, so you are welcome to try and break one.</p>
  <div class="row">${mine ? h`<a class="go big" href="#/${followUp(mine)[0]}">${followUp(mine)[1]}</a><p class="beside">${titleOf(mine)}, ${mine.id}: ${stageName(mine.status)}</p>` : h`<a class="go big" href="#/applicant">Start as a Town</a>`}</div></div>
  <p class="notice">${NOTICE}</p></div>
  <ul class="street" aria-label="Programs">${street(p => '#/manager/p/' + p.id)}${S.programs.filter(p => !p.draft).length < 16 ? h`<li style="--w:${sc.w}"><a href="#/admin" data-name="Room for the next program. You can open it yourself."><span class="quiet">Open the next program yourself</span>${sc.svg}</a></li>` : ''}</ul>
</section>
<section class="ground pine"><p id="caption">Each house is a program, and each lit window is an open application. Choose a house to look inside.</p>
  <h2>Eight Seats, One Grant</h2>
  <ul class="places">${SEATS.map(([id, name, text]) => { const n = waiting(id); return h`<li><a href="#/${id}"><strong>${name}</strong><span>${text}</span>${n ? h`<b class="lit">${n}<span class="quiet"> waiting</span></b>` : ''}</a></li>`; })}</ul>
</section>
<section class="band white dares"><h2>You Are Welcome to Break a Rule</h2>
  <ul>${DARES.map(([to, name, text]) => h`<li><a href="${to}"><strong>${name}</strong><span>${text}</span></a></li>`)}</ul>
</section>` };
  },
  after(main) {
    if (S.programs.some(p => p.justOpened)) { S.programs.forEach(p => { delete p.justOpened; }); save(); }
    const c = main.querySelector('#caption'), t = c.textContent;
    main.querySelectorAll('.street a').forEach(a => { const on = () => { c.textContent = a.dataset.name; }, off = () => { c.textContent = t; }; a.addEventListener('pointerenter', on); a.addEventListener('focus', on); a.addEventListener('pointerleave', off); a.addEventListener('blur', off); });
  }
};
