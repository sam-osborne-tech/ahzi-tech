// The seat of the program manager: all programs, one program, one application.
import { h, usd, big, many, word, date, ago, now, safe, list, today, inDays } from './kit.js';
import { S, staff, TOWN, STAGES, program, app, orgOf, awardOf, openApps, moneyOf, awardMoney, isOpen, note, isLate } from './store.js';
import { checkList, mayGive, tieOf, average, sentScores, KINDS, cap } from './rules.js';
import { titleOf, amountOf } from './detail.js';
import { houseOf } from './house.js';
import { sheet, asking, path } from './applicant.js';
import { split, legend } from './chart.js';
import { trail } from './history.js';

const scoresIn = a => { const n = sentScores(a).length; return `${n} of ${(a.reviewers || []).length} scores ${n === 1 ? 'is' : 'are'} in`; };
const inStage = (p, s) => S.apps.filter(a => (!p || a.program === p) && a.status === s);
let words = {}, picked = {}, tie = {}, whole = '';

/* ---------- all programs ---------- */
function all() {
  const n = inStage(null, 'sent').length, list = S.programs.filter(p => !p.draft), step = v => v > 7 ? 5 : v > 5 ? 4 : v > 3 ? 3 : v > 1 ? 2 : v;
  const cell = (v, s, name) => h`<td class="${s === 'sent' && v ? 'act' : 's' + step(v)}" data-n="${v}">${v || h`<span class="quiet">0</span>`}<i> ${name}</i></td>`;
  return { title: 'Program Manager', tone: 'pine', html: h`
<section class="band pine"><h1>${n ? `Theo, ${word(n)} ${n === 1 ? 'Application Waits' : 'Applications Wait'} for You` : 'Theo, Nothing Waits for You'}</h1>
<p class="lead">${word(list.length)} programs, side by side. What has arrived, in yellow, is yours to check today.</p>
<table class="facade"><caption class="quiet">Applications by program and stage</caption><thead><tr><th scope="col">Program</th>${STAGES.map(s => h`<th scope="col">${s[1]}</th>`)}<th scope="col">Left This Year</th></tr></thead>
<tbody>${list.map(p => h`<tr><th scope="row"><a href="#/manager/p/${p.id}">${p.name}</a></th>${STAGES.map(([s, name]) => cell(inStage(p.id, s).length, s, name))}<td class="left">${big(moneyOf(p).left)}<i> left</i></td></tr>`)}</tbody>
<tfoot><tr><th scope="row">All ${list.length} Programs</th>${STAGES.map(([s, name]) => h`<td>${inStage(null, s).length}<i> ${name}</i></td>`)}<td class="left">${big(list.reduce((t, p) => t + moneyOf(p).left, 0))}<i> left</i></td></tr></tfoot></table></section>
<section class="band butter"><h2>First in Line</h2><ul class="queue">${inStage(null, 'sent').sort((a, b) => (b.mine ? 1 : 0) - (a.mine ? 1 : 0) || (a.backAt || a.sentAt).localeCompare(b.backAt || b.sentAt)).slice(0, 6).map(a => { const no = checkList(a).filter(r => r.ok === false).length; return h`<li><a href="#/manager/a/${a.id}"><strong>${titleOf(a)}</strong><span>${orgOf(a).name}, ${program(a.program).name}, ${usd(amountOf(a))}. It came ${ago(a.sentAt)}. ${no ? h`<b>${word(no)} thing${no > 1 ? 's are' : ' is'} missing.</b>` : 'Everything is there.'}</span></a></li>`; })}</ul></section>` };
}

/* ---------- one program ---------- */
const since = a => a.status === 'sent' ? `Came ${ago(a.sentAt)}` : a.status === 'asked' ? `Asked ${ago((a.asks || []).slice(-1)[0].at)}` : a.status === 'review' ? scoresIn(a) : a.status === 'decide' ? `${Math.round(average(a))} of 100 points` : a.status === 'offered' ? 'Waits for a signature' : a.status === 'funded' ? (w => isLate(w) ? 'A report is late' : `${usd(awardMoney(w).paid)} paid`)(awardOf(a)) : '';
function one(p) {
  const m = moneyOf(p), lanes = [['sent', 'Arrived'], ['asked', 'Paper Missing'], ['review', 'With Reviewers'], ['decide', 'Ready to Decide'], ['funded', 'Funded']], drafts = inStage(p.id, 'draft').length, no = inStage(p.id, 'declined').length, i = S.programs.indexOf(p), d = houseOf(p, openApps(p.id).length, i, { night: true, open: isOpen(p) });
  return { title: p.name, tone: 'pine', html: h`
<section class="band pine program"><div><p><a href="#/manager">All Programs</a></p><h1>${p.name}</h1><p class="lead">${p.line} ${p.opens > today() ? `It opens on ${date(p.opens)}.` : p.closes < today() ? `It closed on ${date(p.closes)}.` : `It is open until ${date(p.closes)}, that is ${inDays(p.closes)}.`}</p>
<div class="bigmoney">${split([['Paid', m.paid, 'paid'], ['Committed', m.committed, 'due'], ['Left', m.left, 'free']], `Money of ${p.name}`)}</div></div><div class="art">${d.svg}</div></section>
<div class="lanes">${lanes.map(([s, name]) => { const l = s === 'funded' ? [...inStage(p.id, 'offered'), ...inStage(p.id, 'funded').sort((a, b) => (awardOf(b).signedAt || '').localeCompare(awardOf(a).signedAt || ''))] : inStage(p.id, s).sort((a, b) => (b.mine ? 1 : 0) - (a.mine ? 1 : 0) || a.sentAt.localeCompare(b.sentAt)); return h`<section class="lane ${s}" aria-label="${name}"><h2><b>${l.length}</b> ${name}</h2><ul>${(s === 'funded' && whole !== p.id && l.length > 5 ? l.slice(0, 4) : l).map(a => h`<li><a href="#/manager/a/${a.id}"><strong>${titleOf(a)}</strong><span>${orgOf(a).name}</span><span>${usd(amountOf(a))}</span><span>${since(a)}</span></a></li>`)}</ul>${l.length ? '' : h`<p>Nothing here today</p>`}${s === 'funded' && l.length > 5 ? h`<p><button type="button" class="plain" data-do="whole:${p.id}">${whole === p.id ? 'Show Fewer' : `Show All ${l.length}`}</button></p>` : ''}</section>`; })}</div>
<section class="band white"><p class="lead">${drafts ? `${word(drafts)} ${drafts === 1 ? 'applicant is' : 'applicants are'} still writing. You can see that, but not what they write.` : 'Nobody is writing an application right now.'} ${no ? `${word(no)} ${no === 1 ? 'application was' : 'applications were'} not funded this year.` : ''}</p>
<h2 class="gap">The Rules of This Program</h2><p>${cap(list(p.who.map(k => KINDS[k][2])))} can ask for ${usd(p.min)} to ${usd(p.max)}. ${p.share ? `They add at least ${p.share} percent. ` : ''}Administration may take up to ${p.admin} percent. Awards above ${usd(p.limit)} need two people. A report is due every ${p.report === 6 ? 'six' : 'three'} months.</p>
<p class="row gap"><a class="soft" href="#/admin/${p.id}">Change or Copy It as Administrator</a></p></section>` };
}

/* ---------- one application ---------- */
const mark = { true: 'Yes', false: 'No', look: 'Look' };
function check(a, at) {
  const p = program(a.program), g = orgOf(a), rules = checkList(a).sort((x, y) => (x.ok === true) - (y.ok === true) || (x.ok === 'look') - (y.ok === 'look')), no = rules.filter(r => r.ok === false), look = rules.filter(r => r.ok === 'look'), open = a.status === 'sent' || a.status === 'asked';
  const doc = no.map(r => r.doc && p.documents.find(d => d.id === r.doc)).find(Boolean), k = a.id + (doc ? doc.id : ''), pk = picked[a.id] || [], bad = tie[a.id];
  const head = a.status === 'sent' ? (no.length ? `${word(no.length)} ${no.length === 1 ? 'Thing Is' : 'Things Are'} Missing` : 'Everything Is Here') : a.status === 'asked' ? `${g.name} Has Your Message` : titleOf(a);
  const what = { review: `It is with ${list((a.reviewers || []).map(r => staff[r].name))}. ${sentScores(a).length ? scoresIn(a) + '.' : 'No score is in yet.'} Each of them scores alone and sees the other points only after sending.`, decide: `It has ${Math.round(average(a))} of 100 points and waits for a decision.`, offered: 'It is approved and waits for a signature.', funded: 'It is funded.', declined: 'It was not funded.', draft: 'The applicant is still writing. You can read it once it is sent.' }[a.status];
  const more = { review: ['reviewer/' + a.id, 'Go On as Reviewer'], decide: ['approver/' + a.id, 'Go On as Approver'] }[a.status];
  return { title: titleOf(a), tone: 'pine', html: h`
<section class="band pine headline"><p><a href="#/manager/p/${p.id}">${p.name}</a></p><h1>${head}</h1><p class="lead">${open ? h`${titleOf(a)}, ${a.id}, from ${g.kind === 'town' ? 'the Town of ' : ''}${g.name}, ${usd(amountOf(a))}.` : h`${a.id}, ${g.name}, ${usd(amountOf(a))}. ${what}`}${a.backAt && a.status === 'sent' && !no.length ? ` The missing paper came ${ago(a.backAt)}.` : ''}</p>${more ? h`<div class="row"><a class="go big" id="next" href="#/${more[0]}">${more[1]}</a></div>` : ''}</section>
${a.status === 'draft' ? '' : h`<div class="duo checked"><section class="band mist"><h2>What the Rules Found</h2><ul class="rules">${rules.map(r => h`<li id="r-${r.id}" class="${r.ok === true ? 'yes' : r.ok === 'look' ? 'look' : 'no'}"><b>${mark[r.ok]}</b><span>${r.text}</span></li>`)}</ul></section>
<section class="band white act">${a.status === 'asked' ? h`<h2 id="next" tabindex="-1">${doc ? doc.name : 'The Paper'} Is on Its Way</h2><p>You asked ${ago(a.asks.slice(-1)[0].at)}. ${g.contact} can answer in the portal, and its place in line stays as it is.</p><blockquote>${(a.asks.slice(-1)[0].text || asking(a, doc || p.documents.slice(-1)[0])).split('\n').filter(Boolean).map(t => h`<p>${t}</p>`)}</blockquote><div class="row">${a.org === TOWN ? h`<a class="go" href="#/applicant/${a.id}">Go On as Applicant</a>` : h`<button type="button" class="go" data-do="answer">Let ${g.name} Answer</button>`}</div>`
    : a.status === 'sent' && doc ? h`<h2>Ask for What Is Missing</h2><p>The message is written for you. You are welcome to change it.</p><form data-do="ask:${doc.id}"><div class="q"><label for="msg">Message to ${g.contact}</label><textarea id="msg" rows="11" data-in="msg:${k}">${words[k] ?? asking(a, doc)}</textarea></div><div class="row gap"><button type="submit" class="go">Ask for the Missing Paper</button></div></form>`
    : a.status === 'sent' ? h`<h2>Who Should Read It?</h2><p>Please choose at least two people. Nobody reads an application of somebody they are tied to.</p>${look.length ? h`<p class="hint">${look[0].text} Please have a look before you go on.</p>` : ''}<form data-do="give"><fieldset class="people"><legend class="quiet">Reviewers</legend>${Object.entries(staff).filter(([, s]) => s.role === 'Reviewer').map(([id, s]) => { const load = S.apps.filter(x => x.status === 'review' && x.reviewers.includes(id) && !(x.scores && x.scores[id] && x.scores[id].at)).length; return h`<label><input type="checkbox" value="${id}" data-pick="pick"${pk.includes(id) ? safe(' checked') : ''}><span><strong>${s.name}</strong> <span>Knows ${s.knows}. ${load ? many(load, 'application') + ' on the table.' : 'Has time today.'}</span></span></label>`; })}</fieldset>
${bad ? h`<p class="refuse" id="refuse" tabindex="-1" data-into>${bad}</p>` : ''}<div class="row gap"><button type="submit" class="go">Give It to These Reviewers</button></div></form>`
    : h`<h2>Where It Is</h2>${path(a)}${awardOf(a) && a.org === TOWN ? h`<p class="gap"><a class="soft" href="#/recipient/${awardOf(a).id}">See the Money as Recipient</a></p>` : ''}`}</section></div>
<section class="band white"><h2>The Application</h2>${sheet(a)}</section>`}
<section class="band mist"><h2>What Happened So Far</h2>${trail([a.id, awardOf(a) && awardOf(a).id])}</section>` };
}

export default {
  view(at) {
    if (at.args[0] === 'p' && program(at.args[1])) return one(program(at.args[1]));
    if (at.args[0] === 'a' && app(at.args[1])) return check(app(at.args[1]), at);
    return all();
  },
  after(main, at, moved) {
    if (moved && at.query.try === 'tie') { const a = app(at.args[1]); if (a && a.status === 'sent' && !picked[a.id]) { const r = Object.keys(staff).find(k => tieOf(k, a)); if (r) { const b = main.querySelector(`input[value=${r}]`); if (b) b.click(); } } }
  },
  on: {
    whole({ rest }) { whole = whole === rest[0] ? '' : rest[0]; },
    msg({ el, rest }) { words[rest[0]] = el.value; return { skip: true }; },
    ask({ at, rest }) {
      const a = app(at.args[1]), doc = program(a.program).documents.find(d => d.id === rest[0]), text = words[a.id + doc.id] ?? asking(a, doc); (a.asks = a.asks || []).push({ doc: doc.id, at: now(), by: 'theo', text }); a.status = 'asked'; a.justSent = false;
      note(staff.theo.name, 'Program Manager', a.id, `Asked for the paper “${doc.name}”`); return { focus: '#next', say: `Your message is with ${orgOf(a).contact}.` };
    },
    answer({ at }) {
      const a = app(at.args[1]), g = orgOf(a); a.asks.forEach(q => { if (!q.doneAt) { q.doneAt = now(); const d = program(a.program).documents.find(x => x.id === q.doc); (a.docs = a.docs || {})[q.doc] = { name: d.sample, sample: d.sample, at: now(), v: 1, by: g.contact }; a.missing = (a.missing || []).filter(x => x !== q.doc); } });
      a.status = 'sent'; a.backAt = now(); note(g.contact, 'Applicant', a.id, 'Sent the missing paper'); return { focus: 'h1', say: `${g.name} sent the paper. Everything is here.` };
    },
    pick({ el, at }) {
      const a = app(at.args[1]), l = new Set(picked[a.id] || []), t = tieOf(el.value, a); tie[a.id] = '';
      if (el.checked && t) { tie[a.id] = `${t} Please choose somebody else for this one.`; note('The system', 'Program Manager', a.id, `Refused ${staff[el.value].name} as reviewer: a tie to the applicant`); picked[a.id] = [...l]; el.checked = false; return { focus: '#refuse', say: tie[a.id] }; }
      el.checked ? l.add(el.value) : l.delete(el.value); picked[a.id] = [...l];
    },
    give({ at }) {
      const a = app(at.args[1]), l = picked[a.id] || [], no = mayGive(a, l); if (no) { tie[a.id] = no; return { focus: '#refuse', say: no }; }
      a.reviewers = l; a.scores = a.scores || {}; a.status = 'review'; a.checkedAt = now(); tie[a.id] = ''; if (!l.includes(S.me.reviewer)) S.me.reviewer = l[0];
      note(staff.theo.name, 'Program Manager', a.id, `Gave it to ${l.map(r => staff[r].name).join(', ')}`); return { focus: 'h1', say: 'It is with the reviewers now.' };
    }
  }
};
