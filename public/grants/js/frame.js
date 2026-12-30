// The row of seats at the top, the line at the end, and the menu on small screens.
import { h, when, safe } from './kit.js';
import { S, TOWN, lateAwards } from './store.js';

export const SEATS = [
  ['applicant', 'Applicant', 'Find a program that fits, and send an application.'],
  ['manager', 'Program Manager', 'See every application, and ask for what is missing.'],
  ['reviewer', 'Reviewer', 'Give points with the application beside the criteria.'],
  ['approver', 'Approver', 'Set the amount, and watch the letter write itself.'],
  ['recipient', 'Recipient', 'Sign, ask for a payment, and see what is left.'],
  ['finance', 'Finance', 'Two people say yes. Then the file goes out.'],
  ['admin', 'Administrator', 'Copy a program, change it, and open it yourself.'],
  ['board', 'Board', 'See the money by program and place, as it is now.']
];
export const seatName = id => (SEATS.find(s => s[0] === id) || [])[1];
export function waiting(id) {
  if (id === 'applicant') return S.apps.filter(a => a.org === TOWN && a.status === 'asked').length;
  if (id === 'manager') return S.apps.filter(a => a.status === 'sent').length;
  if (id === 'reviewer') return S.apps.filter(a => a.status === 'review' && a.reviewers.includes(S.me.reviewer) && !(a.scores && a.scores[S.me.reviewer] && a.scores[S.me.reviewer].at)).length;
  if (id === 'approver') return S.apps.filter(a => a.status === 'decide').length;
  if (id === 'recipient') return S.apps.filter(a => a.org === TOWN && a.status === 'offered').length;
  if (id === 'finance') return S.pays.filter(p => p.status === 'waiting').length;
  if (id === 'board') return lateAwards().length;
  return 0;
}
const num = (id) => { const n = waiting(id); return n ? h`<b class="lit"><span class="quiet">, </span>${n}<span class="quiet"> waiting</span></b>` : ''; };

export const header = at => h`<div class="bar">
<a class="brand" href="#/"><strong>Housing Grants</strong> <span>A Demonstration by Ahzi</span></a>
<nav class="seats" aria-label="Seats"><ul>${SEATS.map(([id, name]) => h`<li><a href="#/${id}"${at.seat === id ? h` aria-current="page"` : ''}>${name}${num(id)}</a></li>`)}</ul></nav>
<button class="menu" type="button" data-do="menu" aria-haspopup="dialog">${at.seat && seatName(at.seat) ? h`<span class="quiet">You sit here: </span>${seatName(at.seat)}` : 'Choose a Seat'}</button>
</div>`;

export const NOTICE = 'This is a working demonstration by Ahzi. The people, towns, programs and amounts are made up. The system we deliver is configured in Salesforce. This is not a page of MassHousing.';
export const footer = () => h`<div class="foot"><p>${NOTICE}</p>
<ul><li><a href="#/history">See Everything That Happened</a></li><li><button type="button" class="plain" data-do="askover">Start Over</button></li><li><a href="https://ahzi.tech">Visit Ahzi</a></li></ul>
<p>What you do here stays in this browser. Nothing is sent to anyone.</p></div>`;

export const sheet = (at, over) => over ? h`<div class="paper ask"><h2 id="sheet-title">Start Over?</h2><p>Everything you did here goes back to the first day. The example towns, grants and payments stay.</p>
<div class="row"><button type="button" class="go" data-do="startover">Yes, Start Over</button><button type="button" class="soft" data-do="close" autofocus>Keep My Work</button></div></div>`
  : h`<div class="paper seatlist"><div class="row apart"><h2 id="sheet-title">Choose a Seat</h2><button type="button" class="soft" data-do="close">Close</button></div>
<ul>${SEATS.map(([id, name]) => h`<li><a href="#/${id}"${at && at.seat === id ? h` aria-current="page"` : ''}>${name}${num(id)}</a></li>`)}</ul>
<div class="row"><a class="under" href="#/">First Page</a><a class="under" href="#/history">Everything That Happened</a><button type="button" class="plain" data-do="askover">Start Over</button></div></div>`;

// After a finished task: who has it now, and the way there
export const onward = (title, text, link, label, more) => h`<div class="onward" data-into><h2 id="next" tabindex="-1">${title}</h2><p>${text}</p><div class="row"><a class="go" href="${link}">${label}</a>${more || ''}</div></div>`;
// Where something is: what is done, where it waits now, and what comes later
export const journey = steps => { const at = steps.findIndex(s => !s[1]); return h`<ol class="path">${steps.map(([name, day], i) => h`<li class="${i < at || at < 0 ? 'done' : i === at ? 'here' : 'later'}"${i === at ? safe(' aria-current="step"') : ''}><strong>${name}</strong><span>${day ? when(day).replace(/, \d+:.*/, '') : i === at ? 'It is here now' : 'Comes later'}</span></li>`)}</ol>`; };
