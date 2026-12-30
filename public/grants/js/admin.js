// The seat of the administrator: copy a program, change it, and open it. The rules decide when it may open.
import { h, usd, big, many, word, low, date, dateShort, now, today, plus, safe, digits, list } from './kit.js';
import { S, staff, program, openApps, moneyOf, isOpen, note } from './store.js';
import { KINDS, GOALS, mayOpen, weights, cap } from './rules.js';
import { houseOf, drawing } from './house.js';
import { street } from './home.js';
import { trail } from './history.js';

const lena = () => staff.lena.name, HOUSES = { decker: 'Three Floors', block: 'Brick Block', hall: 'Hall', tower: 'Tower', cape: 'Cape House', gable: 'Gable House', shop: 'Shop', mill: 'Mill' };
const KINDQ = { text: 'Short answer', long: 'Long answer', number: 'Number', choice: 'A choice', yesno: 'Yes or no' };
let tried = {}, edit = {}, stop = {}, saved = '';
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth'];
const place = p => { const n = S.programs.filter(x => !x.draft || x === p).indexOf(p) + 1; return ORD[n] || 'number ' + n; };

/* ---------- all programs ---------- */
function all() {
  const open = S.programs.filter(p => !p.draft), drafts = S.programs.filter(p => p.draft);
  return { title: 'Administrator', tone: 'pine', html: h`
<section class="band pine"><h1>Lena, Would You Like to Add a Program?</h1><p class="lead">You can copy the one that comes closest. The copy brings its questions, papers, criteria and limits with it, and the first program stays as it is.</p>
${drafts.length ? h`<ul class="mine">${drafts.map(p => h`<li><a href="#/admin/${p.id}"><strong>${p.name || 'A Program Without a Name'}</strong><span>A copy you began. Applicants cannot see it yet.</span></a></li>`)}</ul>` : ''}</section>
<section class="band white"><h2 class="quiet">All Programs</h2><ul class="shelf">${open.map((p, i) => { const n = S.apps.filter(a => a.program === p.id).length; return h`<li><span class="art">${houseOf(p, openApps(p.id).length, S.programs.indexOf(p)).svg}</span><div><h3><a href="#/admin/${p.id}">${p.name}</a></h3><p>${usd(p.min)} to ${usd(p.max)}. ${n ? many(n, 'application').replace(' ', '\u00a0') : 'No applications yet'}. ${(p.opens > today() ? `Opens on ${dateShort(p.opens)}` : p.closes < today() ? `Closed on ${dateShort(p.closes)}` : `Open until ${dateShort(p.closes)}`).replace(/ /g, '\u00a0')}.</p></div><p class="aim">${p.line}</p><button type="button" class="soft" data-do="copy:${p.id}">Copy This Program<span class="quiet">, ${p.name}</span></button></li>`; })}</ul></section>` };
}

/* ---------- what a copy changed ---------- */
export function changes(p) {
  const o = p.from, out = [], add = (what, is, was) => out.push({ what, is, was });
  if (!o) return out;
  if (p.name !== o.name) add('Name', p.name || 'none yet', o.name); if (p.line !== o.line) add('What it pays for', p.line, o.line);
  const some = (a, b, what, name) => { if (a.join() !== b.join()) add(what, cap(list(a.map(name))) || 'nobody yet', cap(list(b.map(name)))); };
  some(p.who, o.who, 'Who can apply', k => KINDS[k][2]); some(p.goals, o.goals, 'What for', k => GOALS[k][1]);
  [['money', 'Money'], ['min', 'Smallest grant'], ['max', 'Largest grant'], ['limit', 'Second approval above']].forEach(([k, n]) => { if (+p[k] !== +o[k]) add(n, usd(+p[k] || 0), usd(o[k])); });
  [['share', 'Own share'], ['admin', 'Administration up to']].forEach(([k, n]) => { if (+p[k] !== +o[k]) add(n, `${+p[k] || 0} percent`, `${o[k]} percent`); });
  const each = (a, b, one, text) => { a.forEach(x => { const y = b.find(z => z.id === x.id); if (!y) add('New ' + one, text(x) || 'Still empty'); else if (text(x) !== text(y)) add(one[0].toUpperCase() + one.slice(1) + ' changed', text(x), text(y)); }); b.filter(y => !a.some(x => x.id === y.id)).forEach(y => add(one[0].toUpperCase() + one.slice(1) + ' taken out', '', text(y))); };
  if (p.lines.join('|') !== o.lines.join('|')) add('Budget lines', list(p.lines), list(o.lines));
  each(p.questions, o.questions, 'question', q => q.ask); each(p.documents, o.documents, 'paper', d => d.name + (d.need === 'follow' ? ', can follow later' : '')); each(p.criteria, o.criteria, 'criterion', c => `${c.name}, ${+c.weight || 0} percent`);
  return out;
}

/* ---------- a copy on the workbench ---------- */
const tick = (id, path, on, text) => h`<label><input type="checkbox" id="${id}" data-pick="has:${path}"${on ? safe(' checked') : ''}><span>${text}</span></label>`;
const money = (p, k, label, help, bad) => h`<div class="q"><label for="a-${k}">${label}</label>${help ? h`<p class="help" id="a-${k}-h">${help}</p>` : ''}<span class="cash">$<input id="a-${k}" inputmode="numeric" autocomplete="off" value="${p[k] ? (+p[k]).toLocaleString('en-US') : ''}" data-in="num:${k}"${help ? safe(` aria-describedby="a-${k}-h"`) : ''}${bad(k)}></span></div>`;
function bench(p) {
  const o = p.from, no = mayOpen(p), showNo = tried[p.id] ? no : [], bad = k => showNo.some(x => x.id === 'a-' + k) ? safe(' aria-invalid="true"') : '', w = weights(p), diff = changes(p), d = houseOf(p, 0, S.programs.indexOf(p), { night: true });
  const text = (id, path, v, label, max = 90) => h`<input id="${id}" maxlength="${max}" autocomplete="off" value="${v}" aria-label="${label}" data-in="text:${path}"${showNo.some(x => x.id === id) ? safe(' aria-invalid="true"') : ''}>`;
  const lines = (id, path, v, label, max = 120) => h`<textarea id="${id}" rows="1" maxlength="${max}" aria-label="${label}" data-in="text:${path}"${showNo.some(x => x.id === id) ? safe(' aria-invalid="true"') : ''}>${v}</textarea>`;
  const out = (what, i, name) => h`<button type="button" class="soft" data-do="out:${what}:${i}">Take It Out<span class="quiet">, ${name}</span></button>`;
  return { title: p.name || 'A New Program', tone: 'pine', html: h`
<section class="band pine headline slim"><p><a href="#/admin">All Programs</a></p><h1>${p.name || 'A Program Without a Name'}</h1><p class="lead">A copy of ${o.name}. You can change everything here, and applicants see it only after you open it.</p>
<div class="row"><button type="button" class="go" data-do="sample">Fill In a Sample Program</button><button type="button" class="soft" data-do="away">Throw This Copy Away</button></div></section>
<div class="duo bench"><form class="band white" id="bench" data-do="open" novalidate>
<section><h2>Name and Purpose</h2><div class="q"><label for="a-name">Name</label><input id="a-name" maxlength="50" autocomplete="off" value="${p.name}" data-in="text:name"${bad('name')}></div>
<div class="q"><label for="a-line">What it pays for, in one sentence</label><textarea id="a-line" rows="2" maxlength="140" data-in="text:line"${bad('line')}>${p.line}</textarea></div>
<fieldset class="q"><legend>Its house on the street</legend><div class="houses">${Object.entries(HOUSES).map(([k, n]) => h`<label><input type="radio" name="art" value="${k}" data-pick="art"${p.art.house === k ? safe(' checked') : ''}><span>${drawing({ house: k, floors: k === 'tower' ? 5 : k === 'block' ? 4 : k === 'decker' ? 3 : k === 'gable' ? 2 : 1 }, 3, 0).svg}<span class="quiet">${n}</span></span></label>`)}</div></fieldset></section>
<section><h2>Who and What For</h2><fieldset class="q"><legend>Who can apply?</legend><div class="blocks">${Object.entries(KINDS).map(([k, v]) => tick('a-who-' + k, 'who.' + k, p.who.includes(k), v[1]))}</div></fieldset>
<fieldset class="q"><legend>What can they do with the money?</legend><div class="blocks">${Object.entries(GOALS).map(([k, v]) => tick('a-goal-' + k, 'goals.' + k, p.goals.includes(k), v[0][0].toUpperCase() + v[0].slice(1)))}</div></fieldset></section>
<section><h2>Money, Limits and Dates</h2><div class="pairs">${money(p, 'money', 'Money for this program', '', bad)}${money(p, 'limit', 'Second approval above', '', bad)}${money(p, 'min', 'Smallest grant', '', bad)}${money(p, 'max', 'Largest grant', '', bad)}
<div class="q"><label for="a-share">Own share of the applicant, percent</label><input id="a-share" class="short" inputmode="numeric" value="${p.share}" data-in="num:share"></div><div class="q"><label for="a-admin">Administration, at most percent</label><input id="a-admin" class="short" inputmode="numeric" value="${p.admin}" data-in="num:admin"></div>
<div class="q"><label for="a-opens">First day</label><input id="a-opens" type="date" value="${p.opens}" data-pick="text:opens"${bad('opens')}></div><div class="q"><label for="a-closes">Last day</label><input id="a-closes" type="date" value="${p.closes}" data-pick="text:closes"${bad('closes')}></div></div></section>
<section id="s-questions"><h2>Questions</h2><ol class="works">${p.questions.map((q, i) => h`<li id="k-${q.id}"><div class="q">${lines('a-q-' + i, `questions.${i}.ask`, q.ask, `Question ${i + 1}`)}</div><div class="row"><span class="drop"><select aria-label="Kind of answer for question ${i + 1}" data-pick="kind:${i}">${Object.entries(KINDQ).map(([k, n]) => h`<option value="${k}"${q.type === k ? safe(' selected') : ''}>${n}</option>`)}</select></span>${i ? h`<button type="button" class="soft" data-do="up:${i}">Move Up<span class="quiet">, question ${i + 1}</span></button>` : ''}${out('questions', i, `question ${i + 1}`)}</div>${q.type === 'choice' ? h`<div class="q small"><label for="a-o-${i}">Answers to choose from, with a comma between them</label><textarea id="a-o-${i}" rows="1" maxlength="200" data-in="options:${i}">${(q.options || []).join(', ')}</textarea></div>` : ''}</li>`)}</ol><p class="gap"><button type="button" class="soft" id="a-newq" data-do="add:questions">Add a Question</button></p></section>
<section><h2>Papers</h2><ul class="works">${p.documents.map((k, i) => h`<li id="k-${k.id}"><div class="q">${text('a-d-' + i, `documents.${i}.name`, k.name, `Paper ${i + 1}`)}</div><div class="row"><span class="drop"><select aria-label="When paper ${i + 1} is needed" data-pick="need:${i}"><option value="must"${k.need === 'must' ? safe(' selected') : ''}>Needed to apply</option><option value="follow"${k.need === 'follow' ? safe(' selected') : ''}>Can follow later</option></select></span>${out('documents', i, `paper ${i + 1}`)}</div></li>`)}</ul><p class="gap"><button type="button" class="soft" data-do="add:documents">Add a Paper</button></p></section>
<section id="s-criteria"><h2>Criteria for the Reviewers</h2><ul class="works">${p.criteria.map((c, i) => h`<li id="k-${c.id}"><div class="weigh"><div class="q">${text('a-c-' + i, `criteria.${i}.name`, c.name, `Criterion ${i + 1}`, 40)}</div><div class="q pc"><input id="a-w-${i}" inputmode="numeric" maxlength="3" autocomplete="off" value="${c.weight || ''}" aria-label="Weight of criterion ${i + 1} in percent" data-in="num:criteria.${i}.weight"${i === 0 && showNo.some(x => x.id === 'a-w-0') ? safe(' aria-invalid="true"') : ''}><span aria-hidden="true">percent</span></div></div><div class="q">${lines('a-a-' + i, `criteria.${i}.ask`, c.ask, `What reviewers ask for criterion ${i + 1}`)}</div><div class="row">${out('criteria', i, `criterion ${i + 1}`)}</div></li>`)}</ul>
<p class="sum" role="status">Together <strong>${w} percent</strong>${w === 100 ? '' : w > 100 ? `, ${w - 100} too many` : `, ${100 - w} still to give`}</p><p class="gap"><button type="button" class="soft" id="a-newc" data-do="add:criteria">Add a Criterion</button></p></section>
<section><h2>Budget Lines</h2><ul class="works">${p.lines.map((l, i) => h`<li><div class="weigh"><div class="q">${text('a-l-' + i, `lines.${i}`, l, `Budget line ${i + 1}`, 40)}</div><div class="row">${p.lines.length > 1 ? out('lines', i, `budget line ${i + 1}`) : ''}</div></div></li>`)}</ul><p class="gap"><button type="button" class="soft" id="a-newl" data-do="add:lines">Add a Budget Line</button></p></section></form>
<aside class="band pine" aria-label="How it stands now"><div class="hold"><div class="art">${d.svg}</div><h2>${p.name || 'No Name Yet'}</h2><p>${p.line}</p><p>${usd(+p.min || 0)} to ${usd(+p.max || 0)} for each project. ${+p.share ? `Applicants add at least ${p.share} percent.` : ''}</p>
${showNo.length ? h`<div class="refuse" id="refuse" tabindex="-1" data-into><p>It stays closed for now. ${showNo.length === 1 ? 'One thing needs' : `${word(showNo.length)} things need`} your hand.</p><ul>${showNo.map(x => h`<li><button type="button" class="plain" data-do="jump:${x.id}">${x.text}</button></li>`)}</ul></div>` : ''}<p class="row"><button type="submit" form="bench" class="go big">Open It to Applicants</button></p><p>The rules look at every part first. The copy saves itself, so you can also come back later.</p>
<h3>${diff.length ? `Different From ${o.name}` : `Still the Same as ${o.name}`}</h3><ul class="diff">${diff.slice(0, 7).map(x => h`<li><b>${x.what}</b> ${x.is || x.was}</li>`)}</ul>${diff.length > 7 ? h`<p>And ${low(diff.length - 7)} more.</p>` : ''}</div></aside></div>` };
}

/* ---------- it is open ---------- */
function opened(p) {
  return { title: p.name, tone: 'pine', html: h`
<section class="band pine opened"><h1>${p.name} ${p.opens > today() ? `Opens on ${date(p.opens)}` : 'Is Open'}</h1><p class="lead">It is the ${place(p)} program. It has its own questions, criteria and limits, and nobody had to write a line of code.</p>
<div class="row gap"><button type="button" class="go big" data-do="visit">See It as an Applicant</button><a class="soft" href="#/manager/p/${p.id}">See It as Program Manager</a>${S.apps.some(a => a.program === p.id) ? '' : h`<button type="button" class="soft" data-do="shut">Close It Again</button>`}</div>
<ul class="street" aria-label="Programs">${street(x => '#/manager/p/' + x.id, true)}</ul></section>
<section class="band white"><h2>What Is Different From ${p.from.name}</h2><table class="versus"><caption class="quiet">Every difference between the two programs</caption><thead><tr><th scope="col">What</th><th scope="col">${p.name}</th><th scope="col">${p.from.name}</th></tr></thead><tbody>${changes(p).map(x => h`<tr><th scope="row">${x.what}</th><td>${x.is || h`<span class="quiet">Not there</span>`}</td><td>${x.was ? h`<i>was </i>${x.was}` : h`<span class="quiet">Not there</span>`}</td></tr>`)}</tbody></table></section>` };
}

/* ---------- a program that people already use ---------- */
const form = p => edit[p.id] || (edit[p.id] = { closes: p.closes, money: p.money, limit: p.limit, why: '' });
function mayChange(p, f) {
  const m = moneyOf(p), same = f.closes === p.closes && +f.money === +p.money && +f.limit === +p.limit;
  if (+f.money < m.awarded) return { id: 'e-money', text: `${usd(m.awarded)} is already promised to grantees. The money cannot go below that.`, offer: m.awarded };
  if (!f.closes || f.closes < p.opens) return { id: 'e-closes', text: 'The last day has to come after the first day.' };
  if (!(+f.limit > 0) || +f.limit > +p.max) return { id: 'e-limit', text: `Please choose an approval limit up to ${usd(p.max)}. Above that, a second person would never be asked.` };
  if (same) return { id: 'e-money', text: 'Nothing is different yet.' };
  if (String(f.why).trim().length < 8) return { id: 'e-why', text: 'Please add the reason in a few words. It is kept with the change.' };
  return null;
}
function inUse(p) {
  const f = form(p), bad = stop[p.id], n = S.apps.filter(a => a.program === p.id).length, inv = id => bad && bad.id === id ? safe(' aria-invalid="true" aria-describedby="refuse"') : '', m = moneyOf(p);
  return { title: p.name, tone: 'pine', html: h`
<section class="band pine program"><div><p><a href="#/admin">All Programs</a></p><h1>${p.name}</h1><p class="lead">${p.line}</p><p class="row gap last-row"><button type="button" class="go" data-do="copy:${p.id}">Copy This Program</button><a class="soft" href="#/manager/p/${p.id}">See Its Applications</a></p></div><div class="art">${houseOf(p, openApps(p.id).length, S.programs.indexOf(p), { night: true, open: isOpen(p) }).svg}</div></section>
<div class="duo"><form class="band white" data-do="save" novalidate><h2>What You Can Change Today</h2>${saved === p.id ? h`<p class="hint" id="saved" tabindex="-1">Saved. The change is written down with your name, the time and the reason.</p>` : ''}
<div class="q"><label for="e-closes">Last day to apply</label><input id="e-closes" type="date" value="${f.closes}" data-pick="put:closes"${inv('e-closes')}></div>
<div class="q"><label for="e-money">Money for this program</label><p class="help">${m.awarded ? `${usd(m.awarded)} is promised already.` : 'Nothing is promised yet.'}</p><span class="cash">$<input id="e-money" inputmode="numeric" autocomplete="off" value="${(+f.money).toLocaleString('en-US')}" data-in="put:money"${inv('e-money')}></span></div>
<div class="q"><label for="e-limit">Second approval above</label><span class="cash">$<input id="e-limit" inputmode="numeric" autocomplete="off" value="${(+f.limit).toLocaleString('en-US')}" data-in="put:limit"${inv('e-limit')}></span></div>
<div class="q"><label for="e-why">Reason for the change</label><input id="e-why" maxlength="140" autocomplete="off" value="${f.why}" data-in="put:why"${inv('e-why')}></div>
${bad ? h`<div class="refuse" id="refuse" tabindex="-1" data-into><p>${bad.text}</p></div>` : ''}<div class="row gap"><button type="submit" class="go big">Save This Change</button></div></form>
<section class="band mist"><h2>${n ? 'What Is Locked' : 'Its Questions and Criteria'}</h2><p>${n ? `${n > 12 ? n : word(n)} ${n === 1 ? 'application uses' : 'applications use'} these questions and weights. They stay as they are until the round is over, so that everybody is treated the same. A copy can have its own.` : 'Nobody has applied yet.'}</p>
<h3 class="gap">Questions</h3><ol class="plainlist">${p.questions.map(q => h`<li>${q.ask}</li>`)}</ol><h3 class="gap">Criteria</h3><ul class="plainlist">${p.criteria.map(c => h`<li>${c.name}, ${c.weight} percent</li>`)}</ul></section></div>
<section class="band white"><h2>What Was Changed Here</h2>${trail([p.code])}</section>` };
}

/* ---------- a sample that fills the copy ---------- */
function sample(p) {
  const t = p.from.type, keep = p.questions.filter(q => ['title', 'where', 'homes', 'need', 'who', 'start', 'lead'].includes(q.id));
  Object.assign(p, { name: 'Homes Above Shops', line: 'Turn empty floors above shops into homes, so that main streets stay lit after closing time.', who: ['town', 'nonprofit', 'builder'], goals: ['convert', 'repair'], money: 1800000, min: 40000, max: 300000, limit: 200000, share: 10, art: { house: 'shop', floors: 3 }, opens: today(), closes: plus(today(), 75) });
  if (S.programs.some(x => x !== p && x.name === p.name)) p.name = 'More Homes Above Shops';
  const homes = keep.find(q => q.id === 'homes'); if (homes) homes.ask = 'How many homes will there be above the shops?';
  p.questions = [...keep.slice(0, 3), { id: 'floor', ask: 'How long have the upper floors been empty?', type: 'choice', options: ['Less than 1 year', '1 to 3 years', 'More than 3 years'] }, { id: 'shop', ask: 'Does the shop stay open while you build?', type: 'yesno' }, ...keep.slice(3)];
  const w = t === 'building' || t === 'planning' ? [25, 25, 20, 10] : [35, 25, 20]; p.criteria = [...p.criteria.filter(c => c.id !== 'street').slice(0, w.length).map((c, i) => ({ ...c, weight: w[i] })), { id: 'street', name: 'Good for Main Street', weight: 20, ask: 'Will the street be busier and safer after the work?', looks: ['shop', 'floor', 'where'], guide: { 1: 'Nothing changes for the street.', 3: 'The shop stays, and people live above it.', 5: 'The shop stays open all the time, and the street is lit at night.' } }];
}
const code = p => { const used = S.programs.filter(x => x !== p).map(x => x.code), l = p.name.toUpperCase().replace(/[^A-Z ]/g, '').split(' ').filter(Boolean), all = l.join('') + 'XYZQJ', tries = [l.map(x => x[0]).join('').slice(0, 2), ...[...all.slice(1)].map(c => all[0] + c)]; return tries.find(t => t.length === 2 && !used.includes(t)) || 'N' + used.length; };
const put = (p, path, v) => { const k = path.split('.'), last = k.pop(); let o = p; k.forEach(x => { o = o[x]; }); o[last] = v; };
const fresh = () => 'x' + Date.now().toString(36) + Math.floor(Math.random() * 99);

export default {
  view(at) { const p = at.args[0] && program(at.args[0]); return !p ? all() : p.draft ? bench(p) : p.from && !S.apps.some(a => a.program === p.id) ? opened(p) : inUse(p); },
  after(main, at, moved) {
    if (moved && at.query.try === 'weights') { const b = main.querySelector('[data-do="copy:vacant-homes"]'); if (b) { tryIt = true; b.click(); } }
    if (moved && at.args[0] && tryIt) { tryIt = false; const p = program(at.args[0]); if (p && p.draft) setTimeout(() => { const s = main.querySelector('[form=bench]'); if (s) s.click(); }, 60); }
    main.querySelectorAll('.opened .street a').forEach(a => { a.title = a.dataset.name; });
  },
  on: {
    copy({ rest }) {
      const o = program(rest[0]), p = structuredClone(o); delete p.openedAt; delete p.justOpened; delete p.from;
      Object.assign(p, { id: fresh(), code: '', from: structuredClone(o), name: `Copy of ${o.name}`.slice(0, 50), draft: true, opens: today(), closes: plus(today(), 60) }); delete p.from.from;
      if (tryIt) { sample(p); p.criteria[0].weight = 35; }
      S.programs.push(p); note(lena(), 'Administrator', o.code, `Copied ${o.name}`); return { go: '#/admin/' + p.id, say: `A copy of ${o.name} is ready.` };
    },
    sample({ at }) { sample(program(at.args[0])); tried[at.args[0]] = false; return { focus: '#a-name', say: 'Filled in with a sample program.' }; },
    away({ at }) { const p = program(at.args[0]); S.programs = S.programs.filter(x => x !== p); note(lena(), 'Administrator', p.from.code, `Threw away the copy “${p.name}”`); return { go: '#/admin', say: 'The copy is gone.' }; },
    text({ el, at, rest }) { put(program(at.args[0]), rest[0], el.value.replace(/\s*\n\s*/g, ' ')); },
    num({ el, at, rest }) { put(program(at.args[0]), rest[0], digits(el.value)); },
    has({ el, at, rest }) { const p = program(at.args[0]), [k, v] = rest[0].split('.'), all = Object.keys(k === 'who' ? KINDS : GOALS); p[k] = all.filter(x => x === v ? el.checked : p[k].includes(x)); },
    art({ el, at }) { program(at.args[0]).art = { house: el.value, floors: { decker: 3, block: 5, hall: 2, tower: 6, cape: 2, gable: 3, shop: 3, mill: 2 }[el.value] }; },
    kind({ el, at, rest }) { const q = program(at.args[0]).questions[+rest[0]]; q.type = el.value; if (q.type === 'choice') q.options = q.options && q.options.length ? q.options : ['Yes', 'No', 'Not yet']; else delete q.options; if (q.type === 'number') { q.max = 100000; q.min = 1; } else if (q.type === 'text') { delete q.min; q.max = 90; } else { delete q.min; delete q.max; } },
    options({ el, at, rest }) { program(at.args[0]).questions[+rest[0]].options = el.value.split(/[,\n]/).map(s => s.trim()).filter(Boolean); },
    need({ el, at, rest }) { program(at.args[0]).documents[+rest[0]].need = el.value; },
    up({ at, rest }) { const l = program(at.args[0]).questions, i = +rest[0]; [l[i - 1], l[i]] = [l[i], l[i - 1]]; return { focus: '#a-q-' + (i - 1), say: `Moved up. It is question ${i} now.` }; },
    out({ at, rest }) { const p = program(at.args[0]), i = +rest[1]; p[rest[0]].splice(i, 1); return { focus: { questions: '#a-newq', documents: '[data-do="add:documents"]', criteria: '#a-newc', lines: '#a-newl' }[rest[0]], say: 'Taken out.' }; },
    add({ at, rest }) {
      const p = program(at.args[0]), l = p[rest[0]], i = l.length; l.push(rest[0] === 'questions' ? { id: fresh(), ask: '', type: 'text', max: 90 } : rest[0] === 'documents' ? { id: fresh(), name: 'Another Paper', need: 'follow', help: 'A PDF or a photo is fine.', sample: 'support-letter.pdf' } : rest[0] === 'criteria' ? { id: fresh(), name: '', weight: 0, ask: '', looks: [] } : '');
      return { focus: { questions: '#a-q-', documents: '#a-d-', criteria: '#a-c-', lines: '#a-l-' }[rest[0]] + i, say: 'Added at the end.' };
    },
    jump({ rest }) { return { focus: '#' + rest[0] }; },
    open({ at }) {
      const p = program(at.args[0]), no = mayOpen(p); if (no.length) { tried[p.id] = true; note('The system', 'Administrator', p.from.code, `Kept “${p.name}” closed: ${no[0].text}`); return { focus: '#refuse', say: `It stays closed for now. ${no[0].text}` }; }
      p.name = p.name.trim(); p.code = code(p); p.draft = false; p.openedAt = now(); p.justOpened = true; p.criteria.forEach(c => { c.looks = c.looks || []; }); tried[p.id] = false;
      note(lena(), 'Administrator', p.code, `Opened the program “${p.name}”, a copy of ${p.from.name} with ${many(changes(p).length, 'change')}`); return { focus: 'h1', say: `${p.name} is open.` };
    },
    shut({ at }) { const p = program(at.args[0]); p.draft = true; note(lena(), 'Administrator', p.code, `Closed the program “${p.name}” again`); return { focus: 'h1', say: 'It is closed again. Applicants cannot see it.' }; },
    visit({ at }) { const p = program(at.args[0]); S.check = { who: p.who.includes('town') ? 'town' : p.who[0], goal: p.goals[0], cost: Math.round((+p.min + +p.max) / 2 / 1000) * 1000, share: [0, 5, 10, 12, 15, 20].find(n => n >= p.share) ?? 20 }; return { go: '#/applicant' }; },
    put({ el, at, rest }) { const p = program(at.args[0]), f = form(p); f[rest[0]] = ['money', 'limit'].includes(rest[0]) ? digits(el.value) : el.value; stop[p.id] = null; saved = ''; },
    save({ at }) {
      const p = program(at.args[0]), f = form(p), no = mayChange(p, f); if (no) { stop[p.id] = no; return { focus: '#refuse', say: no.text }; }
      const why = `, because: ${f.why.trim()}`; if (+f.money !== +p.money) note(lena(), 'Administrator', p.code, `Changed the money of the program from ${usd(p.money)} to ${usd(+f.money)}${why}`, usd(p.money), usd(+f.money)); if (+f.limit !== +p.limit) note(lena(), 'Administrator', p.code, `Changed the approval limit from ${usd(p.limit)} to ${usd(+f.limit)}${why}`, usd(p.limit), usd(+f.limit)); if (f.closes !== p.closes) note(lena(), 'Administrator', p.code, `Changed the last day from ${date(p.closes)} to ${date(f.closes)}${why}`, date(p.closes), date(f.closes));
      Object.assign(p, { closes: f.closes, money: +f.money, limit: +f.limit }); delete edit[p.id]; stop[p.id] = null; saved = p.id; return { focus: '#saved', say: 'Saved.' };
    }
  }
};
let tryIt = false;
