import { people, projects, questions, rules, terms } from './data.js';
import * as e from './engine.js';

const $ = (s, r = document) => r.querySelector(s), view = $('#view');
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const many = (n, one, more) => `${n} ${n === 1 ? one : more || one + 's'}`;
const wait = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms));
const say = t => { $('#say').textContent = t; };
const ui = { question: questions[0], project: projects[0].number, invoice: 'ac-02', jobs: {}, running: false, every: { Smartsheet: '15 minutes', SharePoint: '15 minutes', Acho: 'hour', 'Open Research': 'week' }, last: null };
const HOW = { digital: 'digital text', scan: 'read from a scan', hand: 'read from handwriting' };
const key = s => ({ Smartsheet: 'ss', SharePoint: 'sp', Acho: 'ac', 'Open Research': 'ex' }[s]);
const tag = s => `<span class="tag ${key(s)}">${s}</span>`;

function mark(text, seen) {
  if (!seen) return esc(text);
  return text.split(/([A-Za-z0-9-]+)/).map(w => { const s = e.words(w)[0]; const k = s && (s.length > 4 ? s.replace(/(ies|es|s)$/, m => m === 'ies' ? 'y' : '') : s); return k && seen.has(k) ? `<mark>${esc(w)}</mark>` : esc(w); }).join('');
}
function card(x) {
  const r = x.r, p = x.p || r.pages[0], j = r.project && e.project(r.project);
  const via = r.groups.filter(g => e.person().groups.includes(g));
  return `<li class="card"><p class="meta">${tag(r.source)}<span>${esc(r.place)}</span></p><h3>${esc(r.title)}</h3>
  <blockquote>${mark(p.t, x.seen)}</blockquote>
  <p class="foot">${p.p ? `<span>Page ${p.p}, ${HOW[p.how]}</span>` : '<span>Row in the source</span>'}<span>Open to you through: ${via.join(', ')}</span>${j ? `<a href="#project" data-project="${j.number}">Project ${j.number}</a>` : ''}</p></li>`;
}

// ---------------------------------------------------------------- views
const views = {
  ask() {
    const s = e.search(ui.question), me = s.p;
    const tool = { asked_by: me.role, question: ui.question, limit: 'at most 20 records, 60 questions an hour', records: s.shown.map(x => ({ id: x.r.id, source: x.r.source, title: x.r.title, ...(x.p.p ? { page: x.p.p } : {}), text: x.p.t })), written_to_log: true };
    return `<h2>Ask</h2>
    <form class="ask" id="ask-form"><label for="q">Your question</label><div><input id="q" name="q" type="search" autocomplete="off" value="${esc(ui.question)}"><button type="submit">Search</button></div></form>
    <ul class="chips" aria-label="Examples">${questions.map(q => `<li><button type="button" data-q="${esc(q)}"${q === ui.question ? ' aria-pressed="true"' : ''}>${esc(q)}</button></li>`).join('')}</ul>
    <div class="cols"><section aria-labelledby="found"><h3 class="sub" id="found">${s.shown.length ? `${many(s.shown.length, 'Record')} for the ${me.role}` : `No Answer for the ${me.role}`}</h3>
      ${s.shown.length ? `<ol class="cards">${s.shown.map(card).join('')}</ol>` : '<p class="none">No record that this person may see answers the question. The page does not say that others exist.</p>'}
      <details><summary>What a Connected Tool Gets</summary><p>An AI tool or an internal application asks through the same door. It gets the same records, the page to cite, and a limit.</p><pre tabindex="0">${esc(JSON.stringify(tool, null, 2))}</pre></details></section>
    <aside><h3 class="sub">Same Question, Three People</h3><p class="you">Side by side for you as a visitor. Inside, nobody sees this comparison.</p><ul class="three">${people.map(p => { const r = e.search(ui.question, p.id); return `<li${p.id === me.id ? ' class="on"' : ''}><button type="button" data-person="${p.id}"><b>${p.role}</b><span>${r.shown.length ? many(r.shown.length, 'record') : 'no answer'}</span><small>${r.shown.length ? esc(r.shown.slice(0, 2).map(x => x.r.title).join('; ')) + (r.shown.length > 2 ? '; and more' : '') : 'Nothing is shown, and nothing is hinted at.'}</small></button></li>`; }).join('')}</ul>
      <h3 class="sub">How This Search Worked</h3><ol class="steps"><li>The person’s groups come from the company account: ${me.groups.join(', ')}.</li><li>The database closes ${many(s.closed, 'record')} of ${s.all} before the search begins.</li><li>${s.partners.length ? `The question names ${esc(s.partners.join(' and '))}. The search reads the open records of that partner.` : `The search reads the ${s.mine} open records, ${s.parts} pages and rows.`}</li><li>${s.hidden ? `${many(s.hidden, 'closed record')} would match too. Only this explanation says so. The person is not told.` : 'No closed record would match.'}</li><li>The question goes into the log.</li></ol></aside></div>`;
  },
  project() {
    const j = e.project(ui.project), l = e.linked(j.number), yes = l.list.filter(x => x.sure === 'yes'), ask = l.list.filter(x => x.sure === 'ask'), no = l.list.filter(x => x.sure === 'no');
    const by = s => yes.filter(x => x.r.source === s);
    return `<h2>One Project, Every System</h2><p class="lead">The platform recognizes the same project by its number, its contract or its partner’s name, and keeps the link and the reason.</p>
    <div class="pick" role="group" aria-label="Project">${projects.map(p => `<button type="button" data-project="${p.number}"${p.number === j.number ? ' aria-pressed="true"' : ''}><b>${p.name}</b><span>${p.number}</span></button>`).join('')}</div>
    <div class="systems">${['Smartsheet', 'SharePoint', 'Acho'].map(s => `<section><h3 class="sub">${s}</h3>${by(s).length ? `<ul>${by(s).map(x => `<li class="${key(s)}"><b>${esc(x.r.title)}</b><span>Linked by: ${esc(x.why)}</span></li>`).join('')}</ul>` : '<p class="none">Nothing here that this person may see.</p>'}</section>`).join('')}</div>
    ${ask.length || no.length ? `<h3 class="sub">Not Sure: a Person Decides</h3><ul class="judge">${[...ask, ...no].map(x => `<li><div><b>${esc(x.r.title)}</b><span>${esc(x.r.partner)} and ${esc(j.partner)}: ${esc(x.why)}</span></div>${x.sure === 'ask' ? `<p><button type="button" data-judge="${x.key}" data-is="1">Same Partner</button><button type="button" data-judge="${x.key}">Not the Same</button></p>` : `<p><button type="button" data-judge="${x.key}" data-is="undo">Undo</button></p>`}</li>`).join('')}</ul>` : ''}
    <p class="aside">${l.closed ? `${many(l.closed, 'more record')} of this project ${l.closed === 1 ? 'is' : 'are'} closed to the ${e.person().role}. Only this explanation says so.` : 'This person may see every record of the project.'}</p>`;
  },
  invoice() {
    const list = e.open(e.person()).filter(r => r.invoice);
    if (!list.length) return `<h2>Invoice Check</h2><p class="lead">Before a person approves an invoice, the platform compares it with the contract and names the page.</p><p class="none">Invoices are closed to the ${e.person().role}. The Finance Analyst may see them. <button type="button" class="link" data-person="finance">Continue as Finance Analyst</button></p>`;
    const r = list.find(x => x.id === ui.invoice) || list[0], c = e.check(r), look = c.filter(x => !x.ok), i = r.invoice;
    return `<h2>Invoice Check</h2><p class="lead">Before a person approves an invoice, the platform compares it with the contract and names the page. It approves nothing itself.</p>
    <div class="pick" role="group" aria-label="Invoice">${list.map(x => { const n = e.check(x).filter(k => !k.ok).length; return `<button type="button" data-invoice="${x.id}"${x.id === r.id ? ' aria-pressed="true"' : ''}><b>${x.title.replace('Invoice ', '')}</b><span>${n ? many(n, 'point') + ' to look at' : 'agrees with the contract'}</span></button>`; }).join('')}</div>
    <div class="cols"><section class="paper" aria-labelledby="inv"><h3 id="inv">${esc(r.title)}</h3><p>${esc(r.partner)}<br>${e.day(i.from)} to ${e.day(i.to)}<br>Contract ${r.contract}</p>
      <table><thead><tr><th scope="col">Line</th><th scope="col">Hours</th><th scope="col">Rate</th><th scope="col">Amount</th></tr></thead><tbody>${i.lines.map(l => `<tr><td>${l[0]}</td><td>${l[0] === 'Travel' ? '' : l[1]}</td><td>${l[0] === 'Travel' ? '' : '$' + l[2]}</td><td>$${(l[1] * l[2]).toLocaleString('en-US')}</td></tr>`).join('')}<tr class="sum"><td>Total</td><td></td><td></td><td>$${i.total.toLocaleString('en-US')}</td></tr></tbody></table></section>
    <section aria-labelledby="chk"><h3 class="sub" id="chk">${look.length ? `${many(look.length, 'Point')} to Look At` : 'Agrees With the Contract'}</h3><ul class="checks">${[...look, ...c.filter(x => x.ok)].map(x => `<li class="${x.ok ? 'ok' : 'no'}"><b>${x.what}</b><span>${esc(x.text)}</span><small>${esc(x.file)}${x.page ? `, page ${x.page}` : ''}</small></li>`).join('')}</ul></section></div>`;
  },
  updates() {
    const n = e.count(), names = ['Smartsheet', 'SharePoint', 'Acho', 'Open Research'];
    const line = s => { const j = ui.jobs[s]; if (!j) return ['Ready', '']; if (j.state) return [j.state, j.text]; const t = [j.added && `${j.added} added`, j.changed && `${j.changed} changed`, j.shared && `${j.shared} with new permissions`, j.deleted && `${j.deleted} deleted`, j.skipped && `${j.skipped} left out: deleted here by a retention rule`].filter(Boolean); return ['Done', (t.length ? t.join(', ') : 'nothing new') + `. No duplicates.${j.retried ? ' The second try worked.' : ''}`]; };
    return `<h2>Updates</h2><p class="lead">Each system is read on its own schedule or at once. A job that fails tries again, and a job that runs twice changes nothing.</p>
    <p><button type="button" class="main" data-run="all"${ui.running ? ' disabled' : ''}>Update All Now</button></p>
    <ul class="jobs">${names.map(s => { const [st, tx] = line(s); return `<li class="${st.split(' ')[0].toLowerCase()}"><div class="name">${tag(s)}<label>Every <select data-every="${s}">${['5 minutes', '15 minutes', 'hour', 'day', 'week'].slice(s === 'Acho' ? 1 : 0).map(o => `<option${ui.every[s] === o ? ' selected' : ''}>${o}</option>`).join('')}</select></label></div><p><b>${st}</b><span>${tx}</span></p><button type="button" data-run="${s}"${ui.running ? ' disabled' : ''}>Update Now</button></li>`; }).join('')}</ul>
    <h3 class="sub">Every Record Is Kept Three Ways</h3><dl class="forms"><div><dt>Database records</dt><dd>${n.records}</dd></div><div><dt>Search entries</dt><dd>${n.entries}</dd></div><div><dt>Embeddings</dt><dd>${n.vectors}</dd></div></dl>
    <p class="aside">After the first update, a report that was open to Research only is also open to Communications, because its permissions changed in SharePoint. <a href="#ask" data-ask="1">The question about bond strength</a> then has a better answer for that person.</p>`;
  },
  retention() {
    const j = projects[2], d = e.due(j), left = e.bound(j), past = e.state.today >= d, held = e.state.hold.has(j.number), out = [...e.gone.entries()];
    return `<h2>Retention</h2><p class="lead">Each kind of record has its rule. When the time is over, the record goes in all three forms, and the next update does not bring it back.</p>
    <div class="cols"><section><h3 class="sub">The Rules</h3><table class="rules"><thead><tr><th scope="col">Kind of record</th><th scope="col">Kept for</th></tr></thead><tbody>${Object.values(rules).filter(r => r.years).map(r => `<tr><td>${r.name}</td><td>${r.years} years after ${r.after}</td></tr>`).join('')}</tbody></table></section>
    <section class="clock"><h3 class="sub">${j.name}</h3><p>Closed on ${e.day(j.closed)}. The rule ends on <b>${e.day(d)}</b>.</p><p>Today in this example: <b>${e.day(e.state.today)}</b></p>
      ${past && !left.length ? `<p class="done"><b>Deleted: ${many(out.length, 'record')}, ${many(out.length, 'search entry', 'search entries')}, ${many(out.length, 'embedding')}.</b> The log keeps the number, the rule and the day, and nothing of the content.</p><ul class="gone">${out.map(([id, g]) => `<li>${id}<span>${g.source}, ${e.day(g.day)}</span></li>`).join('')}</ul><p>The source systems still hold them. <button type="button" class="link" data-run="again">Update again</button> to see that they stay out${ui.last ? `: <b>${many(ui.last, 'record')} left out.</b>` : '.'}</p>`
        : `<label class="hold"><input type="checkbox" data-hold="${j.number}"${held ? ' checked' : ''}> Keep these records for now (audit or legal hold)</label>${past && held ? '<p class="done"><b>The date has passed, and nothing was deleted.</b> The hold comes first.</p>' : ''}<p><button type="button" class="main" data-expire="${d}">${past ? 'Run the Rule' : `Go to ${e.day(d)}`}</button></p><ul class="gone">${left.map(r => `<li>${esc(r.title)}<span>${r.source}</span></li>`).join('')}</ul>`}</section></div>`;
  },
  log() {
    return `<h2>Log</h2><p class="lead">Every question, link decision, update and deletion is written down: who, when, and what was shown.</p>
    ${e.log.length ? `<div class="scroll" tabindex="0" role="region" aria-label="Log"><table class="log"><thead><tr><th scope="col">Time</th><th scope="col">Who</th><th scope="col">What</th><th scope="col">Detail</th></tr></thead><tbody>${e.log.slice(0, 60).map(l => `<tr><td>${l.at.toLocaleTimeString('en-US')}</td><td>${l.what === 'Update' || l.what === 'Retention' ? 'Scheduled job' : l.who}</td><td>${l.what}</td><td>${esc(l.detail)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="none">Nothing has been asked yet.</p>'}`;
  }
};

// ---------------------------------------------------------------- moving about
let last = '';
function record() { const k = `${e.state.person}|${ui.question}`; if (k === last) return; last = k; const s = e.search(ui.question); e.note('Question', `“${ui.question}” Shown: ${s.shown.map(x => x.r.id).join(', ') || 'nothing'}`); }
const now = () => views[location.hash.slice(1)] ? location.hash.slice(1) : 'ask';
function draw(focus) {
  const v = now(); if (v === 'ask') record();
  $('#who div').innerHTML = people.map(p => { const [a, b] = p.role.split(' '); return `<label><input type="radio" name="who" value="${p.id}"${p.id === e.state.person ? ' checked' : ''}><span><b>${a}</b> ${b}<small>${p.groups.join(', ')}</small></span></label>`; }).join('');
  $('#who').hidden = !['ask', 'project', 'invoice'].includes(v);
  for (const a of document.querySelectorAll('nav a')) a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  const nav = $('nav'), on = $('nav a[aria-current]'); nav.scrollLeft += on.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - on.offsetWidth) / 2;
  view.className = 'v-' + v; view.innerHTML = views[v]();
  if (focus) $(focus)?.focus();
}
function as(id, focus) { e.state.person = id; draw(focus); const s = e.search(ui.question); if (now() === 'ask') say(`${e.person().role}: ${many(s.shown.length, 'record')}`); }

async function run(names) {
  if (ui.running) return; ui.running = true;
  for (const s of names) ui.jobs[s] = { state: 'Waiting', text: 'in the queue' };
  draw();
  for (const s of names) {
    ui.jobs[s] = { state: 'Reading', text: 'asks the source what changed since the last time' }; draw(); await wait(650);
    let retried = false;
    if (s === 'Acho' && e.state.busy) { ui.jobs[s] = { state: 'Trying again', text: 'The source was too busy. The place in the list is kept.' }; draw(); await wait(1300); e.state.busy = false; retried = true; }
    ui.jobs[s] = { ...e.pull(s), retried }; draw(); await wait(200);
  }
  ui.running = false; draw(names.length > 1 ? '[data-run=all]' : `[data-run="${names[0]}"]`); say('Update finished');
}

document.addEventListener('change', x => {
  const t = x.target;
  if (t.name === 'who') as(t.value, `input[value="${t.value}"]`);
  if (t.dataset.every) { ui.every[t.dataset.every] = t.value; say(`${t.dataset.every} is now read every ${t.value}`); }
  if (t.dataset.hold) { t.checked ? e.state.hold.add(t.dataset.hold) : e.state.hold.delete(t.dataset.hold); draw('[data-hold]'); }
});
document.addEventListener('submit', x => { x.preventDefault(); const q = $('#q').value.trim(); if (q) { ui.question = q; draw('#q'); say(`${many(e.search(q).shown.length, 'record')}`); } });
document.addEventListener('click', x => {
  const b = x.target.closest('button, a'); if (!b) return; const d = b.dataset;
  if (d.q) { ui.question = d.q; draw(`[data-q="${CSS.escape(d.q)}"]`); say(many(e.search(d.q).shown.length, 'record')); }
  else if (d.person) as(d.person, now() === 'ask' ? `[data-person="${d.person}"]` : '#view');
  else if (d.project) { ui.project = d.project; if (b.tagName === 'BUTTON') draw(`[data-project="${d.project}"]`); }
  else if (d.invoice) { ui.invoice = d.invoice; draw(`[data-invoice="${d.invoice}"]`); }
  else if (d.judge) { d.is === 'undo' ? e.state.judged.delete(d.judge) : e.state.judged.set(d.judge, !!d.is); e.note('Link', `${d.judge.replace('|', ' and project ')}: ${d.is === 'undo' ? 'decision taken back' : d.is ? 'same partner' : 'not the same'}`); draw('h2'); }
  else if (d.run === 'all') run(['Smartsheet', 'SharePoint', 'Acho', 'Open Research']);
  else if (d.run === 'again') { ui.last = ['Smartsheet', 'SharePoint', 'Acho'].reduce((n, s) => n + e.pull(s).skipped, 0); draw('[data-run=again]'); say(`${many(ui.last, 'record')} left out`); }
  else if (d.run) run([d.run]);
  else if (d.expire) { const n = e.expire(d.expire).length; draw('h2'); say(n ? `${many(n, 'record')} deleted` : 'Nothing deleted'); }
  else if (d.ask) { ui.question = questions[1]; e.state.person = 'stories'; }
});
addEventListener('hashchange', () => { draw(); window.scrollTo({ top: 0 }); view.focus({ preventScroll: true }); });
draw();
