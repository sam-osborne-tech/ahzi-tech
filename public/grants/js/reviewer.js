// The seat of a reviewer: the application on one side, the criteria on the other, and the spread once the points are sent.
import { h, usd, word, low, list, now, safe, when } from './kit.js';
import { S, staff, program, app, orgOf, note } from './store.js';
import { totalOf, mayScore, sentScores, spread, average } from './rules.js';
import { titleOf, amountOf, answers, papers } from './detail.js';
import { sheet } from './applicant.js';

let eye = {}, stop = {}, fresh = '';
const me = () => S.me.reviewer, first = id => staff[id].name.split(' ')[0], initials = id => staff[id].name.split(' ').map(w => w[0]).join('');
const mine = (a, r = me()) => (a.scores = a.scores || {})[r] || (a.scores[r] = { points: {}, notes: {}, at: null });
const people = () => Object.keys(staff).filter(k => staff[k].role === 'Reviewer');
const seat = () => h`<p class="who"><label for="me">You sit here as</label> <span class="drop"><select id="me" data-pick="me">${people().map(k => h`<option value="${k}"${k === me() ? safe(' selected') : ''}>${staff[k].name}</option>`)}</select></span></p>`;

function table() {
  const all = S.apps.filter(a => (a.reviewers || []).includes(me()) && ['review', 'decide'].includes(a.status)), open = all.filter(a => !(a.scores && a.scores[me()] && a.scores[me()].at)).sort((x, y) => (y.mine ? 1 : 0) - (x.mine ? 1 : 0) || x.sentAt.localeCompare(y.sentAt)), done = all.filter(a => !open.includes(a));
  const row = (a, more) => h`<li><a href="#/reviewer/${a.id}"><strong>${titleOf(a)}</strong><span>${orgOf(a).name}, ${program(a.program).name}, ${usd(amountOf(a))}. ${more}</span></a></li>`;
  return { title: 'Reviewer', tone: 'pine', html: h`
<section class="band pine"><h1>${first(me())}, ${open.length ? `${word(open.length)} ${open.length === 1 ? 'Application Waits' : 'Applications Wait'} for Your Points` : 'You Are Done for Today'}</h1>${seat()}
<ul class="queue two">${open.map(a => row(a, sentScores(a).length ? `${sentScores(a).length} of ${a.reviewers.length} reviewers ${sentScores(a).length === 1 ? 'has' : 'have'} answered.` : 'You would be the first to answer.'))}</ul></section>
<section class="band mist"><h2>${done.length ? 'You Already Answered' : 'Your Answers Will Stand Here'}</h2><ul class="queue">${done.map(a => row(a, a.status === 'decide' ? `Together it has ${Math.round(average(a))} of 100 points.` : `You gave ${Math.round(totalOf(program(a.program), a.scores[me()]))} of 100 points.`))}</ul></section>` };
}

const quote = (a, id) => { const p = program(a.program), x = answers(a); if (id === 'budget') return h`<p><b>Budget</b> ${usd(amountOf(a))}${x.homes ? `, that is ${usd(amountOf(a) / x.homes)} for each ${p.type === 'building' ? 'home' : p.type === 'planning' ? 'possible home' : 'person'}` : ''}</p>`; if (id.startsWith('doc:')) { const d = p.documents.find(k => k.id === id.slice(4)), f = papers(a)[id.slice(4)]; return d ? h`<p><b>${d.name}</b> ${f ? 'is here' : 'is missing'}</p>` : ''; } const q = p.questions.find(q => q.id === id); return q ? h`<p><b>${q.ask}</b> ${x[id]}</p>` : ''; };
const between = (c, n) => c.guide && (c.guide[n] || (n === 2 ? `Between 1 and 3. ${c.guide[1]}` : n === 4 ? `Between 3 and 5. ${c.guide[3]}` : '')) || ['', 'Weak.', 'Below what we need.', 'Good enough.', 'Good.', 'Very good.'][n];

function score(a) {
  const p = program(a.program), s = mine(a), at = eye[a.id] || p.criteria[0].id, c = p.criteria.find(c => c.id === at) || p.criteria[0], bad = stop[a.id];
  return { title: titleOf(a), tone: 'pine', html: h`
<section class="band pine headline scoring slim"><div><p><a href="#/reviewer">All of Your Applications</a></p><h1>${titleOf(a)}</h1><p class="lead">${a.id}, ${orgOf(a).name}, ${usd(amountOf(a))} from ${p.name}</p></div><p class="points" id="points" role="status"><b>${Math.round(totalOf(p, s))}</b> of 100</p></section>
<div class="duo desk"><section class="band white reading" id="reading" aria-label="The application">${sheet(a, c.looks || [])}</section>
<form class="band mist" data-do="send" novalidate>${p.criteria.map(c => { const n = s.points[c.id], text = s.notes[c.id] || '', must = [1, 5].includes(n), none = bad && bad.id === 'c-' + c.id, bare = bad && bad.id === 'n-' + c.id, no = h`<p class="refuse" id="refuse">${bad ? bad.text : ''}</p>`; return h`<fieldset class="crit" id="c-${c.id}" tabindex="-1" data-crit="${c.id}"${none ? safe(' aria-describedby="refuse"') : ''}><legend>${c.name}<span>counts ${c.weight} percent</span></legend><p>${c.ask}</p>
<details class="onphone"><summary>What the application says</summary>${(c.looks || []).map(id => quote(a, id))}</details>
<div class="blocks five">${[1, 2, 3, 4, 5].map(v => h`<label><input type="radio" name="p-${c.id}" value="${v}"${n === v ? safe(' checked') : ''} data-pick="points:${c.id}" aria-describedby="g-${c.id}"><span>${v}</span></label>`)}</div>
${none ? no : ''}<p class="guide" id="g-${c.id}">${n ? between(c, n) : h`<span>1 is weak, 5 is very strong.</span>`}</p>
${n ? h`<div class="q small"><label for="n-${c.id}">${must ? 'Your reason' : 'A note, if you like'}</label><textarea id="n-${c.id}" rows="${must ? 2 : 1}" maxlength="400" data-in="note:${c.id}"${bare ? safe(' aria-invalid="true" aria-describedby="refuse"') : ''}>${text}</textarea></div>` : ''}${bare ? no : ''}</fieldset>`; })}
<div class="row gap"><button type="submit" class="go big">Send My Points</button></div><p class="gap">You see what the others gave right after you send yours. Not before, so nobody copies.</p></form></div>` };
}

// Points of all reviewers on one scale from 1 to 5, with the weight, the person and the time behind every total
const tenth = n => { const r = Math.round(n * 10) / 10; return r % 1 ? r.toFixed(1) : String(r); };
export function spreadView(a, tall) {
  const p = program(a.program), who = sentScores(a), you = who.includes(me()) && location.hash.startsWith('#/reviewer') ? me() : '', rows = spread(a), chip = r => h`<b class="chip${r === you ? ' you' : ''}" title="${staff[r].name}">${initials(r)}</b>`;
  const apart = s => who.length < 2 ? '' : s.apart === 0 ? 'The same' : s.apart === 1 ? 'Close together' : h`<strong>${s.apart} points apart</strong>`;
  const said = p.criteria.flatMap(c => who.filter(r => String(a.scores[r].notes[c.id] || '').trim()).map(r => ({ r, c, n: a.scores[r].points[c.id], t: a.scores[r].notes[c.id] }))), far = rows.filter(s => s.apart > 1);
  return h`<div class="spread${tall ? ' tall' : ''}"><ul class="gave">${who.map(r => h`<li>${chip(r)}<span><strong>${staff[r].name}${r === you ? ', you' : ''}</strong> ${Math.round(totalOf(p, a.scores[r]))} of 100 points<br>${sent(a.scores[r].at)}</span></li>`)}</ul>
<table><caption class="quiet">Points by criterion and reviewer</caption><thead><tr><th scope="col">Criterion</th>${[1, 2, 3, 4, 5].map(n => h`<th scope="col">${n}</th>`)}<th scope="col">How Far Apart</th><th scope="col">Adds to the Total</th></tr></thead><tbody>${rows.map(s => h`<tr class="${s.apart > 1 ? 'far' : ''}"><th scope="row">${s.c.name}<small>counts ${s.c.weight} percent</small></th>${[1, 2, 3, 4, 5].map(n => h`<td class="${n >= s.low && n <= s.high ? 'within' : ''}"><i aria-hidden="true">${n}</i>${s.v.filter(x => x.n === n).map(x => chip(x.r))}</td>`)}<td>${apart(s)}</td><td><strong>${tenth(s.mean / 5 * s.c.weight)}</strong> of ${s.c.weight}</td></tr>`)}</tbody></table>
${far.length ? h`<p class="hint">${list(far.map(s => s.c.name))}: the reviewers are two or more points apart. ${tall ? 'The answers behind it are marked. ' : ''}It would help to talk before the decision.</p>` : ''}
${said.length ? h`<div class="said"><h3>What They Wrote</h3><ul>${said.map(x => h`<li><b>${staff[x.r].name}</b> on ${x.c.name}, ${x.n} of 5: “${x.t}”</li>`)}</ul></div>` : ''}</div>`;
}
const sent = at => when(at).replace(/^([A-Z][a-z]{2})[a-z]*\s(\d+), \d{4}/, '$1\u00a0$2');
function result(a) {
  const p = program(a.program), s = a.scores[me()], in_ = sentScores(a), left = a.reviewers.filter(r => !in_.includes(r)), all = !left.length;
  return { title: titleOf(a), tone: 'pine', html: h`
<section class="band pine headline scoring slim"><div><p><a href="#/reviewer">All of Your Applications</a></p><h1>${fresh === a.id ? `Thank You, ${first(me())}` : titleOf(a)}</h1><p class="lead">${fresh === a.id ? `${titleOf(a)}, ${orgOf(a).name}` : `${a.id}, ${orgOf(a).name}`}. ${all ? 'All points are in. Next, June Halloran decides.' : `${list(left.map(r => staff[r].name))} ${left.length === 1 ? 'is' : 'are'} still reading.`}</p>
<div class="row">${a.status === 'decide' ? h`<a class="go" id="next" href="#/approver/${a.id}">Go On as Approver</a>` : left.length ? h`<button type="button" class="go" data-do="others">Let ${list(left.map(r => staff[r].name))} Answer</button>` : ''}${['review', 'decide'].includes(a.status) && !a.yes ? h`<button type="button" class="soft" data-do="again">Change My Points</button>` : ''}</div></div><p class="points"><b>${Math.round(average(a))}</b> of 100${in_.length > 1 ? `, ${in_.length === 2 && all ? 'both' : all ? `all ${low(in_.length)}` : low(in_.length)} together` : ''}</p></section>
<div class="duo desk full"><section class="band mist"><h2 class="quiet">The Points Side by Side</h2>${spreadView(a, true)}</section><section class="band white reading" aria-label="The application">${sheet(a, spread(a).filter(x => in_.length > 1 && x.apart > 1).flatMap(x => x.c.looks || []))}</section></div>` };
}
function notYours(a) {
  const can = (a.reviewers || []).filter(r => !(a.scores && a.scores[r] && a.scores[r].at));
  return { title: titleOf(a), tone: 'pine', html: h`<section class="band pine headline"><p><a href="#/reviewer">All of Your Applications</a></p><h1>${titleOf(a)}</h1><p class="lead">${a.reviewers ? `This one is with ${list(a.reviewers.map(r => staff[r].name))}. ${first(me())} cannot see their points.` : 'It is not with the reviewers yet. Theo Marchetti checks it first.'}</p><div class="row">${a.reviewers ? h`<button type="button" class="go" data-do="sit:${can[0] || a.reviewers[0]}">Sit Down as ${staff[can[0] || a.reviewers[0]].name}</button>` : h`<a class="go" href="#/manager/a/${a.id}">Go On as Program Manager</a>`}</div></section><section class="band white"><h2>The Application</h2>${sheet(a)}</section>` };
}
const settle = a => { if (a.reviewers.every(r => a.scores[r] && a.scores[r].at)) { a.status = 'decide'; a.scoredAt = now(); } };

export default {
  view(at) { const a = at.args[0] && app(at.args[0]); if (!a || a.status === 'draft') return table(); if (!(a.reviewers || []).includes(me())) return notYours(a); return a.scores && a.scores[me()] && a.scores[me()].at ? result(a) : score(a); },
  after(main, at) {
    const a = at.args[0] && app(at.args[0]), box = main.querySelector('#reading'); if (!a || !box) return;
    // The answers that belong to a criterion light up while somebody works on it
    main.querySelectorAll('[data-crit]').forEach(f => { if (f.dataset.bound) return; f.dataset.bound = 1; const on = () => { if (eye[a.id] === f.dataset.crit) return; eye[a.id] = f.dataset.crit; const looks = (program(a.program).criteria.find(c => c.id === f.dataset.crit) || {}).looks || [], p = program(a.program); const ids = [...p.questions.map(q => q.id), 'budget', ...p.documents.map(d => 'doc:' + d.id)]; box.querySelectorAll('dl > div, table, .have > li').forEach((e, i) => e.classList.toggle('on', looks.includes(ids[i]))); }; f.addEventListener('focusin', on); f.addEventListener('pointerdown', on); });
  },
  on: {
    me({ el }) { S.me.reviewer = el.value; },
    sit({ rest }) { S.me.reviewer = rest[0]; return { focus: 'h1' }; },
    points({ el, at, rest }) { const a = app(at.args[0]); mine(a).points[rest[0]] = +el.value; stop[a.id] = null; },
    note({ el, at, rest }) { const a = app(at.args[0]); mine(a).notes[rest[0]] = el.value; if (stop[a.id] && stop[a.id].id === 'n-' + rest[0] && el.value.trim().length > 7) stop[a.id] = null; },
    send({ at }) {
      const a = app(at.args[0]), p = program(a.program), s = mine(a), no = mayScore(p, s); if (no) { stop[a.id] = no; return { focus: '#' + no.id, say: no.text }; }
      s.at = now(); fresh = a.id; stop[a.id] = null; settle(a); note(staff[me()].name, 'Reviewer', a.id, `Sent scores, ${Math.round(totalOf(p, s))} of 100`); return { focus: 'h1', say: 'Thank you. Your points are in.' };
    },
    again({ at }) { const a = app(at.args[0]); a.scores[me()].at = null; a.status = 'review'; a.scoredAt = null; note(staff[me()].name, 'Reviewer', a.id, 'Opened the scores again'); return { focus: 'h1' }; },
    others({ at }) {
      const a = app(at.args[0]), p = program(a.program), own = a.scores[me()], clamp = n => Math.max(1, Math.min(5, n));
      a.reviewers.filter(r => !sentScores(a).includes(r)).forEach((r, k) => {
        const points = {}, notes = {}; p.criteria.forEach((c, i) => { const base = own.points[c.id], far = k === 0 && i === 1; const v = clamp(far ? (base > 2 ? base - 2 : base + 2) : base + [0, 0, 1, -1][(i + k + a.id.length) % 4]); points[c.id] = v; if (far) notes[c.id] = v < base ? 'The permits are still open. I would like to see a date.' : 'The site is ready, and a contractor is named.'; else if (v === 5) notes[c.id] = 'Clear numbers, and the people are named.'; else if (v === 1) notes[c.id] = 'The answer stays general.'; });
        a.scores[r] = { points, notes, at: now() }; note(staff[r].name, 'Reviewer', a.id, `Sent scores, ${Math.round(totalOf(p, a.scores[r]))} of 100`);
      }); settle(a); return { focus: 'h1', say: 'All points are in.' };
    }
  }
};
