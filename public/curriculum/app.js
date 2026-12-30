'use strict';
// Curriculum Library, a demonstration. Everything stays in the memory of this page: no request leaves it, no form sends anything.

const $ = (q, r = document) => r.querySelector(q);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const copy = x => JSON.parse(JSON.stringify(x));
const plural = (n, one, many) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many || one + 's'}`;
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const nice = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

const GRADES = [['K', 'Kindergarten'], ['1', 'Grade 1'], ['2', 'Grade 2'], ['3', 'Grade 3'], ['4', 'Grade 4'], ['5', 'Grade 5'], ['6', 'Grade 6'], ['7', 'Grade 7'], ['8', 'Grade 8'], ['6-8', 'Grades 6 to 8'], ['9-10', 'Grades 9 and 10'], ['11-12', 'Grades 11 and 12'], ['9-12', 'Grades 9 to 12'], ['All', 'All Grades']];
const SUBJECTS = { ELA: 'English Language Arts', SOC: 'Social Studies' };
const TYPES = ['PDF', 'Word', 'Excel', 'PowerPoint', 'Google Doc', 'Google Sheet', 'Google Slides', 'Image', 'Video', 'Web Link', 'Other'];
const KINDS = ['Lesson', 'Assessment', 'Materials', 'Proficiency Scale'];
const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];
const ELA_AT_OPI = 'https://mt-satchel.commongoodlt.com/f0b3a994-ab3d-43a2-abd9-421484bbec86/f0b3a994-ab3d-43a2-abd9-421484bbec86';
const grade = g => (GRADES.find(x => x[0] === g) || ['', g])[1];

let S, count = 0;
function fresh() {
  const e = copy(EXAMPLES), own = [];
  S = { role: 'educator', f: { subject: 'ELA', grade: 'K' }, show: 12, standards: DATA.standards.map(([c, s, g, t, d, h]) => ({ c, s, g, t, d, h })), parent: e.parent, leads: new Set(e.leads), plan: e.plan, scale: e.scale, files: e.files, members: e.members, log: e.log, removed: own, hqim: e.hqim, picks: {}, taken: false, open: false, suggestions: [], comments: { 'MT.K.RFO.1.c': [{ who: 'Ana Whitfield', text: 'The slides work well on the first day of school.', date: '2026-12-29' }] }, organize: { subject: 'ELA', grade: 'K' } };
  index();
}
let BY = {};
const index = () => { BY = Object.fromEntries(S.standards.map(x => [x.c, x])); };
const CAN = { find: ['educator', 'manager', 'admin'], edit: ['manager', 'admin'], admin: ['admin'], suggest: ['educator'] };
const can = what => CAN[what].includes(S.role) || (what === 'find' && S.role === 'support' && S.open);
const me = () => EXAMPLES.roles[S.role].who;
const kids = lead => S.standards.filter(x => S.parent[x.c] === lead).map(x => x.c);
const filesOf = c => S.files.filter(f => f.code === c);
const isLead = c => S.leads.has(c) || kids(c).length > 0;

function log(what) {
  const t = new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  S.log.unshift([t, me(), what]);
}
let quiet;
function say(text) {
  const p = $('#say'); p.textContent = text; p.className = 'on';
  clearTimeout(quiet); quiet = setTimeout(() => { p.className = ''; }, 7000);
}

/* ---------- frame ---------- */
const PAGES = {
  find: { name: 'Find', who: ['educator', 'manager', 'admin'], draw: drawFind },
  standard: { draw: drawStandard, who: ['educator', 'manager', 'admin'], under: 'find' },
  organize: { name: 'Organize', who: ['manager', 'admin'], draw: drawOrganize },
  dashboard: { name: 'Dashboard', who: ['admin'], draw: drawDashboard },
  members: { name: 'Members', who: ['admin'], draw: drawMembers },
  import: { name: 'Import From OPI', who: ['admin'], draw: drawImport },
  suggestions: { name: 'Suggestions', who: ['manager', 'admin'], draw: drawSuggestions },
  system: { name: 'System', who: ['support'], draw: drawSystem },
  archive: { name: 'Archive', who: ['educator', 'manager', 'admin'], draw: drawArchive },
  roles: { name: 'Who May Do What', who: ['educator', 'manager', 'admin', 'support'], draw: drawRoles }
};
const allowed = p => PAGES[p].who.includes(S.role) || (S.role === 'support' && S.open && ['find', 'standard', 'archive'].includes(p));
function here() {
  const [, p, ...rest] = location.hash.split('/');
  return { page: PAGES[p] ? p : S.role === 'support' ? 'system' : 'find', id: decodeURIComponent(rest.join('/')) };
}
function draw(focus) {
  const { page, id } = here(), on = PAGES[page].under || page;
  $('#role').innerHTML = Object.entries(EXAMPLES.roles).map(([k, r]) => `<option value="${k}"${k === S.role ? ' selected' : ''}>${r.name}</option>`).join('');
  $('#menu').innerHTML = Object.entries(PAGES).filter(([k, p]) => p.name && allowed(k)).map(([k, p]) => `<li><a href="#/${k}"${k === on ? ' aria-current="page"' : ''}>${p.name}${k === 'suggestions' && S.suggestions.filter(x => x.state === 'new').length ? ` (${S.suggestions.filter(x => x.state === 'new').length})` : ''}</a></li>`).join('');
  const m = $('#main');
  if (allowed(page)) PAGES[page].draw(m, id);
  else m.innerHTML = `<div class="wide"><h1>This Page Is Closed for Your Role</h1><p class="lead">${esc(EXAMPLES.roles[S.role].name)} may not open ${esc(PAGES[page].name || 'this page')}. The finished platform refuses it on the server as well, not only in the menu.</p><p><a class="btn main" href="#/${S.role === 'support' ? 'system' : 'find'}">Go to Your First Page</a> <a class="btn" href="#/roles">See Who May Do What</a></p></div>`;
  if (focus) { scrollTo(0, 0); m.focus({ preventScroll: true }); }
  const h = $('h1', m); document.title = (h ? h.textContent + ', ' : '') + 'Curriculum Library, a Demonstration by Ahzi';
}

/* ---------- find ---------- */
function groups() {
  const f = S.f, words = (f.q || '').toLowerCase().split(/\s+/).filter(Boolean), byFile = f.type || f.kind;
  const fits = c => {
    const x = BY[c];
    if (f.subject && x.s !== f.subject || f.grade && x.g !== f.grade || f.strand && x.t !== f.strand) return false;
    const lead = S.parent[c] || c;
    if (f.quarter && !(S.plan[lead] || []).includes(f.quarter)) return false;
    const files = filesOf(c).filter(y => (!f.type || y.type === f.type) && (!f.kind || y.kind === f.kind));
    if (byFile && !files.length) return false;
    if (!words.length) return true;
    const text = [x.c, x.d, DATA.heads[x.h], DATA.strands[x.t], SUBJECTS[x.s]].join(' ').toLowerCase();
    return words.every(w => text.includes(w)) || files.some(y => words.every(w => (text + ' ' + [y.title, y.note, y.type, y.kind, ...(y.tags || [])].join(' ').toLowerCase()).includes(w)));
  };
  const out = [];
  for (const x of S.standards) {
    if (S.parent[x.c]) continue;
    const all = [x.c, ...kids(x.c)], hit = all.filter(fits);
    if (hit.length && !(f.lead && !isLead(x.c))) out.push({ lead: x.c, all, hit });
  }
  return out.sort((a, b) => isLead(b.lead) - isLead(a.lead));
}
const select = (id, label, options, value, any) => `<p class="field"><label for="${id}">${label}</label><select id="${id}" name="${id}">${any ? `<option value="">${any}</option>` : ''}${options.map(([v, n]) => `<option value="${esc(v)}"${v === value ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></p>`;
const typesOf = list => [...new Set(list.map(f => f.type))];

function drawFind(m) {
  const f = S.f, list = groups(), files = list.flatMap(g => g.hit.flatMap(filesOf)), std = list.reduce((n, g) => n + g.hit.length, 0);
  const grades = GRADES.filter(([k]) => S.standards.some(x => x.g === k && (!f.subject || x.s === f.subject)));
  const strands = [...new Set(S.standards.filter(x => !f.subject || x.s === f.subject).map(x => x.t))];
  const used = [['subject', SUBJECTS[f.subject]], ['grade', grade(f.grade)], ['strand', DATA.strands[f.strand]], ['type', f.type], ['kind', f.kind], ['quarter', f.quarter], ['q', f.q && `“${f.q}”`], ['lead', f.lead && 'Priority standards only']].filter(([k]) => f[k]);
  const wide = matchMedia('(min-width:62rem)').matches;
  const old = f.q && DATA.old.find(([c]) => c.toLowerCase() === f.q.trim().toLowerCase());
  m.innerHTML = `<div class="split"><aside class="filters" aria-label="Filters"><details${wide || S.more ? ' open' : ''} id="more"><summary>Filters${used.length ? ` (${used.length})` : ''}</summary>
    ${select('subject', 'Subject', Object.entries(SUBJECTS), f.subject, 'All subjects')}
    ${select('grade', 'Grade', grades, f.grade, 'All grades')}
    ${select('strand', 'Area of the Standards', strands.map(k => [k, DATA.strands[k]]), f.strand, 'All areas')}
    ${select('type', 'Type of File', TYPES.map(t => [t, t]), f.type, 'All types')}
    ${select('kind', 'Kind of Resource', KINDS.map(t => [t, t]), f.kind, 'All kinds')}
    ${select('quarter', 'Quarter', QUARTERS.map((q, i) => [q, `Quarter ${i + 1}`]), f.quarter, 'All quarters')}
    <p class="tick"><input type="checkbox" id="lead"${f.lead ? ' checked' : ''}><label for="lead">Priority standards only</label></p>
    <p class="hint">Staff can add filters of their own, such as course, unit or district.</p></details></aside>
  <section class="results" aria-labelledby="t"><h1 id="t">Find Standards and Their Files</h1>
    <form class="search" id="search"><label for="q">Word, Code or Title</label><div><input id="q" type="search" value="${esc(f.q)}" autocomplete="off" spellcheck="false"><button class="btn main">Search</button></div></form>
    <p class="found"><b>${plural(std, 'standard')}, ${plural(files.length, 'file')}</b></p>
    ${used.length ? `<ul class="chips" aria-label="Filters in use">${used.map(([k, n]) => `<li><button type="button" data-drop="${k}">${esc(n)}<span class="unseen">, take this filter off</span></button></li>`).join('')}<li><button type="button" data-drop="*" class="link">Take All Off</button></li></ul>` : ''}
    ${old ? `<p class="flag">${esc(old[0])} is a code of the 2011 standards. <a href="#/archive">Open the Archive</a> to see it with its files.</p>` : ''}
    ${list.length ? `<ol class="groups">${list.slice(0, S.show).map(card).join('')}</ol>` : `<p class="lead">Nothing fits all of these filters. Taking one off brings more back.</p>`}
    ${list.length > S.show ? `<p><button type="button" class="btn" id="further">Show More of the ${list.length - S.show} Left</button></p>` : ''}
  </section></div>`;
}
function card(g) {
  const x = BY[g.lead], lead = isLead(g.lead), files = g.all.flatMap(filesOf), under = g.all.slice(1);
  return `<li class="group${lead ? ' prio' : ''}"><a class="head" href="#/standard/${esc(g.lead)}"><span class="code">${esc(x.c)}</span><span class="words">${esc(x.d)}</span><span class="line">${esc(grade(x.g))}, ${esc(DATA.strands[x.t])}${lead ? `. Priority standard${under.length ? ` with ${under.length} nested` : ''}` : ''}</span></a>
    ${under.length ? `<ul class="under">${under.map(c => `<li${g.hit.includes(c) ? '' : ' class="pale"'}><span class="code">${esc(c)}</span> ${esc(BY[c].d)}</li>`).join('')}</ul>` : ''}
    ${files.length ? `<p class="has">${plural(files.length, 'file')}: ${typesOf(files).map(esc).join(', ')}</p>` : ''}</li>`;
}

/* ---------- one standard with everything that belongs to it ---------- */
function drawStandard(m, id) {
  const x = BY[id]; if (!x) { m.innerHTML = '<div class="wide"><h1>No Standard With This Code</h1><p><a href="#/find">Back to Find</a></p></div>'; return; }
  const lead = S.parent[id] || id, L = BY[lead], all = [lead, ...kids(lead)], edit = can('edit'), plan = S.plan[lead] || [], scale = S.scale[lead], notes = S.comments[lead] || [];
  m.innerHTML = `<div class="sheet"><div class="hero"><p><a href="#/find">Back to Find</a></p>
    <h1><span class="code">${esc(lead)}</span> ${esc(L.d)}</h1>
    <p class="line">${esc(SUBJECTS[L.s])}, ${esc(grade(L.g))}, ${esc(DATA.strands[L.t])}${DATA.heads[L.h] ? `, ${esc(DATA.heads[L.h])}` : ''}</p>
    <p class="line">${L.own ? 'Added by your own staff.' : L.s === 'ELA' ? `The words above are ours. <a href="${ELA_AT_OPI}">The state’s exact wording</a> is on its public page. The finished platform holds it word for word, once the state agrees.` : 'The state’s exact wording, under the license CC BY 4.0.'}</p></div>
  <div class="plan"><fieldset${edit ? '' : ' disabled'}><legend>Taught In</legend>${QUARTERS.map(q => `<label><input type="checkbox" data-quarter="${q}"${plan.includes(q) ? ' checked' : ''}> ${q}</label>`).join('')}</fieldset>
    <p class="hqim">${edit ? `<label for="hqim">Core Materials (HQIM)</label><input id="hqim" data-hqim="${esc(lead)}" value="${esc(S.hqim[lead])}" maxlength="120" autocomplete="off">` : `<b>Core Materials (HQIM)</b> ${esc(S.hqim[lead] || 'Not chosen yet')}`}</p>
    ${edit ? `<p><a class="btn" href="#/organize">Change This Bundle</a></p>` : ''}</div>
  <section class="shelf"><h2>${all.length > 1 ? 'Standards and Files in This Bundle' : 'Files for This Standard'}</h2>
    ${all.map((c, i) => `<section class="std${i ? '' : ' first'}" data-code="${esc(c)}" aria-labelledby="s${i}"><h3 id="s${i}"><span class="code">${esc(c)}</span> ${esc(BY[c].d)}</h3>
      ${filesOf(c).length ? `<ul class="files">${filesOf(c).map(f => row(f, edit)).join('')}</ul>` : '<p class="hint">No file yet.</p>'}
      ${edit ? `<div class="drop" data-drop-for="${esc(c)}"><p><b>Drop files here</b> for ${esc(c)}, or</p><p class="pick"><input type="file" multiple id="up${i}" data-up="${esc(c)}"><label class="btn main" for="up${i}">Choose Files</label> <button type="button" class="btn" data-link="${esc(c)}">Add a Link</button></p></div>` : ''}</section>`).join('')}
  </section>
  ${scale ? `<section class="scale"><h2>Proficiency Scale</h2><ol>${['Above Proficient', 'Proficient', 'Developing', 'Emerging'].map((n, i) => `<li${i === 1 ? ' class="goal"' : ''}><b>${4 - i}</b><div><strong>${n}</strong><p>${esc(scale[i])}</p></div></li>`).join('')}</ol><p class="hint">Words invented by Ahzi.</p></section>` : ''}
  <section class="talk"><h2>Comments <small>Option</small></h2>
    ${notes.length ? `<ul>${notes.map((n, i) => `<li><p>${esc(n.text)}</p><p class="line">${esc(n.who)}, ${nice(n.date)}${edit ? ` <button type="button" class="link" data-hush="${i}">Hide</button>` : ''}</p></li>`).join('')}</ul>` : '<p class="hint">No comments yet.</p>'}
    <form id="comment" data-code="${esc(lead)}"><label for="words">Your Comment</label><textarea id="words" rows="2" maxlength="400"></textarea><button class="btn">Add the Comment</button></form>
    ${can('suggest') ? `<h2>Suggest a File <small>Option</small></h2><p>Your file goes to the consortium’s staff. They approve it, change it or hold it for later.</p><div class="pick"><input type="file" id="offer" data-offer="${esc(lead)}"><label class="btn" for="offer">Choose a File to Suggest</label></div>` : ''}</section></div>`;
}
const row = (f, edit) => `<li><div><button type="button" class="link title" data-view="${f.id}">${esc(f.title)}</button><p class="line">${esc(f.type)}. ${esc(f.kind)}. ${nice(f.date)}${f.size ? `, ${size(f.size)}` : ''}</p>${f.note ? `<p class="line">${esc(f.note)}</p>` : ''}${(f.tags || []).length ? `<p class="line">Tags: ${f.tags.map(esc).join(', ')}</p>` : ''}</div>
  <p class="acts"><button type="button" class="btn" data-view="${f.id}">Preview<span class="unseen"> ${esc(f.title)}</span></button>${f.file || f.url ? `<a class="btn" href="${esc(f.url || f.file)}" download="${esc(f.name || (f.file || '').split('/').pop())}" data-got="${f.id}">Download<span class="unseen"> ${esc(f.title)}</span></a>` : f.link ? `<a class="btn" href="${esc(f.link)}" rel="noreferrer">Open the Page<span class="unseen"> ${esc(f.title)}</span></a>` : ''}
  ${edit ? `<button type="button" class="btn" data-edit="${f.id}">Edit<span class="unseen"> ${esc(f.title)}</span></button><input type="file" id="new-${f.id}" data-swap="${f.id}"><label class="btn" for="new-${f.id}">Replace<span class="unseen"> ${esc(f.title)}</span></label><button type="button" class="btn" data-away="${f.id}">Remove<span class="unseen"> ${esc(f.title)}</span></button>` : ''}</p>
  ${(f.older || []).length ? `<details class="older"><summary>${plural(f.older.length, 'Earlier Version')}</summary><ul>${f.older.map((o, i) => `<li>${nice(o.date)} to ${nice(o.until)} <button type="button" class="link" data-view="${f.id}" data-older="${i}">Preview<span class="unseen"> the version of ${nice(o.date)}</span></button></li>`).join('')}</ul></details>` : ''}</li>`;
const size = n => n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
function typeOf(name, mime) {
  const e = name.toLowerCase().split('.').pop();
  if (e === 'pdf') return 'PDF'; if (['doc', 'docx', 'odt', 'rtf'].includes(e)) return 'Word'; if (['xls', 'xlsx', 'csv', 'ods'].includes(e)) return 'Excel'; if (['ppt', 'pptx', 'odp'].includes(e)) return 'PowerPoint';
  if (mime.startsWith('image/')) return 'Image'; if (mime.startsWith('video/')) return 'Video'; return 'Other';
}
function link(url) { const u = url.toLowerCase(); return u.includes('docs.google.com/document') ? 'Google Doc' : u.includes('docs.google.com/spreadsheets') ? 'Google Sheet' : u.includes('docs.google.com/presentation') ? 'Google Slides' : /youtu|vimeo|\.mp4|\.mov/.test(u) ? 'Video' : 'Web Link'; }
const made = (file, code) => ({ id: 'u' + ++count, code, title: file.name.replace(/\.[^.]+$/, ''), name: file.name, kind: 'Materials', type: typeOf(file.name, file.type), blob: file, url: URL.createObjectURL(file), size: file.size, date: today(), by: me(), tags: [] });
function take(list, code) {
  const add = [...list].map(f => made(f, code)); if (!add.length) return;
  S.files.push(...add); add.forEach(f => log(`Added ${f.title} to ${code}`)); draw();
  say(`${add.length === 1 ? `${add[0].title} is` : `${add.length} files are`} now at ${code}. ${add.length === 1 ? 'It stays' : 'They stay'} in this browser.`);
}

/* ---------- preview, with the text of your own Word, Excel and PowerPoint files read in the page ---------- */
async function unzip(blob, want) {
  const v = new DataView(await blob.arrayBuffer()), text = b => new TextDecoder().decode(b), out = {};
  let e = v.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('not a zip');
  let p = v.getUint32(e + 16, true), n = v.getUint16(e + 10, true);
  while (n--) {
    const how = v.getUint16(p + 10, true), len = v.getUint32(p + 20, true), a = v.getUint16(p + 28, true), b = v.getUint16(p + 30, true), c = v.getUint16(p + 32, true), at = v.getUint32(p + 42, true), name = text(new Uint8Array(v.buffer, p + 46, a));
    if (want.test(name)) {
      const raw = new Uint8Array(v.buffer, at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), len);
      out[name] = how ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : text(raw);
    }
    p += 46 + a + b + c;
  }
  return out;
}
const nodes = (x, t) => [...x.getElementsByTagNameNS('*', t)], xml = s => new DOMParser().parseFromString(s, 'application/xml');
async function office(f) {
  if (f.type === 'Word') {
    const x = xml((await unzip(f.blob, /^word\/document\.xml$/))['word/document.xml']);
    return `<div class="page">${nodes(x, 'p').map(p => { const t = nodes(p, 't').map(n => n.textContent).join(''), st = nodes(p, 'pStyle')[0], h = st && /head|title/i.test(st.getAttribute('w:val') || ''); return t ? h ? `<p class="big">${esc(t)}</p>` : `<p>${esc(t)}</p>` : ''; }).join('')}</div>`;
  }
  if (f.type === 'PowerPoint') {
    const z = await unzip(f.blob, /^ppt\/slides\/slide\d+\.xml$/), names = Object.keys(z).sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0]);
    return names.map((n, i) => `<div class="page"><p class="line">Slide ${i + 1}</p>${nodes(xml(z[n]), 'p').map(p => `<p>${esc(nodes(p, 't').map(q => q.textContent).join(''))}</p>`).join('')}</div>`).join('');
  }
  const z = await unzip(f.blob, /^xl\/(sharedStrings|worksheets\/sheet1)\.xml$/), words = z['xl/sharedStrings.xml'] ? nodes(xml(z['xl/sharedStrings.xml']), 'si').map(n => nodes(n, 't').map(t => t.textContent).join('')) : [];
  const rows = nodes(xml(z['xl/worksheets/sheet1.xml']), 'row').slice(0, 60).map(r => nodes(r, 'c').map(c => { const v = nodes(c, 'v')[0], t = nodes(c, 't')[0]; return c.getAttribute('t') === 's' && v ? words[+v.textContent] : v ? v.textContent : t ? t.textContent : ''; }));
  return `<div class="page scroll" tabindex="0" role="region" aria-label="Table"><table>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
}
async function preview(id, older) {
  const now = S.files.find(f => f.id === id) || S.suggestions.find(f => f.id === id); if (!now) return;
  const f = older == null ? now : { ...now.older[older], id, code: now.code, kind: now.kind }; let body;
  if (f.pics) body = f.pics.map((p, i) => `<img src="${p}" alt="${esc(f.title)}, ${f.type === 'PowerPoint' ? 'slide' : 'page'} ${i + 1}">`).join('');
  else if (f.type === 'Image') body = `<img src="${f.url}" alt="${esc(f.title)}">`;
  else if (f.type === 'Video' && f.url) body = `<video src="${f.url}" controls></video>`;
  else if (f.type === 'PDF') body = `<iframe src="${f.url}" title="${esc(f.title)}"></iframe>`;
  else if (f.blob && ['Word', 'Excel', 'PowerPoint'].includes(f.type)) {
    try { body = await office(f) + '<p class="hint">Here you see the text of your file. The finished platform shows the whole page, as in the example files.</p>'; }
    catch { body = '<p>This older file format cannot be shown in the demonstration. The finished platform turns it into a preview.</p>'; }
  } else if (f.link) body = `<p>This link leads to <a href="${esc(f.link)}" rel="noreferrer">${esc(f.link)}</a></p>`;
  else if (/^Google/.test(f.type)) body = `<p>An example of a linked ${esc(f.type)}. On the finished platform the real document opens here, when its owner allows it.</p>`;
  else body = '<p>There is no preview for this format. The file can be downloaded.</p>';
  if (older == null) log(`Opened ${f.title}`);
  open(`<h2 id="sheet-title">${esc(f.title)}</h2><p class="line">${esc(f.type)}. ${esc(f.kind)}. ${esc(f.code)}. ${older == null ? `Added ${nice(f.date)} by ${esc(f.by)}` : `Earlier version, in use from ${nice(f.date)} to ${nice(f.until)}`}.</p><div class="view">${body}</div>`);
}
let back;
function open(html) { back = document.activeElement; const d = $('#sheet'); d.innerHTML = `<form method="dialog"><button class="btn main">Close</button></form>${html}`; d.showModal(); }

/* ---------- organize ---------- */
function drawOrganize(m) {
  const o = S.organize, all = S.standards.filter(x => x.s === o.subject && x.g === o.grade), tops = all.filter(x => !S.parent[x.c]), leads = tops.filter(x => isLead(x.c)), rest = tops.filter(x => !isLead(x.c));
  const grades = GRADES.filter(([k]) => S.standards.some(x => x.g === k && x.s === o.subject));
  const mover = x => `<label class="move"><span class="unseen">Move ${esc(x.c)} to</span><select data-move="${esc(x.c)}"><option value="?">Move to</option>${isLead(x.c) || S.parent[x.c] ? '<option value="">On its own</option>' : ''}${S.leads.has(x.c) || S.parent[x.c] ? '' : '<option value="!">Priority: lead a new bundle</option>'}${leads.filter(l => l.c !== x.c && l.c !== S.parent[x.c]).map(l => `<option value="${esc(l.c)}">Bundle ${esc(l.c)}</option>`).join('')}</select></label>`;
  const item = (x, top) => `<li class="item${top ? ' chief' : ''}" draggable="true" data-item="${esc(x.c)}"><p><span class="code">${esc(x.c)}</span> ${esc(x.d)}</p><p class="acts">${top ? '' : S.parent[x.c] ? `<button type="button" class="btn" data-lead="${esc(x.c)}">Make It the Lead<span class="unseen"> ${esc(x.c)}</span></button>` : ''}${mover(x)}</p></li>`;
  m.innerHTML = `<div class="wide"><h1>Organize Standards Into Bundles</h1><p class="lead">You can drag a standard onto a bundle, or use “Move to”. Its files move with it, and teachers see the change at once.</p>
    <div class="bar">${select('o-subject', 'Subject', Object.entries(SUBJECTS), o.subject)}${select('o-grade', 'Grade', grades, o.grade)}</div></div>
  <div class="split even"><section aria-labelledby="b1" class="bundles"><h2 id="b1">${plural(leads.length, 'Bundle')}</h2>${leads.map(l => `<ul class="bundle" data-into="${esc(l.c)}" aria-label="Bundle ${esc(l.c)}">${item(l, true)}${kids(l.c).map(c => item(BY[c])).join('')}</ul>`).join('') || '<p>No bundle yet in this grade.</p>'}</section>
  <section aria-labelledby="b2" class="loose" data-into=""><h2 id="b2">${plural(rest.length, 'Standard')} on Their Own</h2><ul>${rest.map(x => item(x)).join('')}</ul>
    ${can('admin') ? `<form id="add"><h2>Add a Standard of Your Own</h2><p class="field"><label for="n-code">Code</label><input id="n-code" required maxlength="24" autocomplete="off"></p><p class="field"><label for="n-text">Wording</label><input id="n-text" required maxlength="200" autocomplete="off"></p><button class="btn main">Add the Standard</button></form>` : ''}</section></div>`;
}
function move(code, to) {
  if (to === '?' || to === code || to === S.parent[code] || (!to && !S.parent[code] && !isLead(code))) return;
  const mine = kids(code), from = S.parent[code];
  if (to === '!') { delete S.parent[code]; S.leads.add(code); }
  else if (to) { mine.forEach(k => { S.parent[k] = to; }); S.leads.delete(code); S.parent[code] = to; S.leads.add(to); }
  else { if (!from) mine.forEach(k => { delete S.parent[k]; }); delete S.parent[code]; S.leads.delete(code); }
  const text = to === '!' ? `${code} now leads a bundle of its own.` : to ? `${code} now belongs to the bundle ${to}.` : `${code} now stands on its own.`;
  log(text.slice(0, -1)); draw(); say(text);
}
function lead(code) {
  const was = S.parent[code]; kids(was).forEach(k => { S.parent[k] = code; }); delete S.parent[code]; S.parent[was] = code; S.leads.delete(was); S.leads.add(code);
  for (const k of ['plan', 'scale', 'comments', 'hqim']) if (S[k][was]) { S[k][code] = S[k][was]; delete S[k][was]; }
  log(`${code} now leads its bundle`); draw(); say(`${code} now leads the bundle. ${was} is nested under it.`);
}

/* ---------- dashboard ---------- */
function drawDashboard(m) {
  const ela = S.standards.filter(x => x.s === 'ELA' && x.g !== 'All'), gs = GRADES.filter(([k]) => ela.some(x => x.g === k)), max = Math.max(...gs.map(([k]) => ela.filter(x => x.g === k).length));
  const big = [[S.standards.length, 'standards', 'find'], [S.standards.filter(x => isLead(x.c)).length, 'bundles', 'organize'], [S.files.length, 'files', 'find'], [S.members.length, 'members', 'members'], [S.suggestions.filter(x => x.state === 'new').length, 'suggestions waiting', 'suggestions']];
  m.innerHTML = `<div class="wide"><h1>Dashboard</h1><ul class="big">${big.map(([n, t, p]) => `<li><a href="#/${p}"><b>${n.toLocaleString('en-US')}</b> ${t}</a></li>`).join('')}</ul></div>
  <div class="split even"><section aria-labelledby="d1"><h2 id="d1">English Language Arts: Standards With a File</h2><p>What is still missing before launch, grade by grade.</p>
    <table class="bars"><thead><tr><th scope="col">Grade</th><th scope="col">Have a File</th><th scope="col">Still Missing</th></tr></thead><tbody>${gs.map(([k, n]) => { const a = ela.filter(x => x.g === k), h = a.filter(x => filesOf(x.c).length).length; return `<tr><th scope="row">${n}</th><td><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path class="all" d="M0 0h${100 * a.length / max}v10H0z"/><path class="done" d="M0 0h${100 * h / max}v10H0z"/></svg><span>${h} of ${a.length}</span></td><td>${a.length - h}</td></tr>`; }).join('')}</tbody></table></section>
  <section aria-labelledby="d2"><h2 id="d2">Who Did What</h2><p>Every sign-in, download and change is kept with its time.</p><ol class="log">${S.log.slice(0, 9).map(([t, w, x]) => `<li><p>${esc(x)}</p><p class="line">${esc(w)}, ${esc(t)}</p></li>`).join('')}</ol>
    <h2>Take Your Data With You</h2><p>Both lists open in Excel. The finished platform also hands over every file in one download.</p><p class="acts"><button type="button" class="btn main" data-csv="library">Download All Standards and Files</button> <button type="button" class="btn" data-csv="log">Download the Activity List</button></p></section></div>`;
}
function csv(what) {
  const rows = what === 'log' ? [['Time', 'Person', 'Action'], ...S.log] : [['Code', 'Subject', 'Grade', 'Area', 'Text', 'Lead of the bundle', 'File', 'Type', 'Kind', 'Date'], ...S.standards.flatMap(x => { const a = [x.c, SUBJECTS[x.s], grade(x.g), DATA.strands[x.t], x.d, S.parent[x.c] || (isLead(x.c) ? x.c : '')], f = filesOf(x.c); return f.length ? f.map(y => [...a, y.title, y.type, y.kind, y.date]) : [[...a, '', '', '', '']]; })];
  const safe = c => { const s = String(c); return `"${(/^[=+@\t\r-]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(safe).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = what === 'log' ? 'activity.csv' : 'standards-and-files.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  log(what === 'log' ? 'Downloaded the activity list' : 'Downloaded all standards and files'); draw(); say(`${plural(rows.length - 1, 'row')} downloaded.`);
}

/* ---------- members ---------- */
function drawMembers(m) {
  m.innerHTML = `<div class="wide"><h1>Members</h1><p class="lead">Only people on this list can sign in, and only with the account of a member district. The finished platform keeps no password.</p></div>
  <div class="split even"><section aria-labelledby="m1"><h2 id="m1">${plural(S.members.length, 'Member')}</h2><ul class="people">${S.members.map((p, i) => `<li><div><b>${esc(p.name)}</b><p class="line">${esc(p.mail)}</p><p class="line">${esc(EXAMPLES.districts[p.mail.split('@')[1]] || '')}. Signs in with ${p.sign}. ${p.seen ? `Last seen ${nice(p.seen)}` : 'Not signed in yet'}.</p></div><p class="acts"><label><span class="unseen">Role of ${esc(p.name)}</span><select data-who="${i}">${['educator', 'manager', 'admin'].map(r => `<option value="${r}"${r === p.role ? ' selected' : ''}>${EXAMPLES.roles[r].name}</option>`).join('')}</select></label><button type="button" class="btn" data-out="${i}">Remove<span class="unseen"> ${esc(p.name)}</span></button></p></li>`).join('')}</ul></section>
  <section aria-labelledby="m2"><h2 id="m2">Add an Educator</h2><form id="join" novalidate><p class="field"><label for="j-name">Name</label><input id="j-name" autocomplete="off"></p><p class="field"><label for="j-mail">District Email</label><input id="j-mail" type="email" autocomplete="off" spellcheck="false" aria-describedby="j-help j-err"></p><p class="hint" id="j-help">Member districts here: ${Object.keys(EXAMPLES.districts).slice(0, 3).map(d => '@' + d).join(', ')}. A personal address, such as one at gmail.com, is refused.</p><p class="err" id="j-err"></p><button class="btn main">Add the Educator</button></form>
    <h2>Technical Support</h2><p>${S.open ? 'Technical support can look at standards and files until you close this again.' : 'Technical support sees the state of the system only. Standards and files are closed.'}</p><p><button type="button" class="btn" id="gate" aria-pressed="${S.open}">${S.open ? 'Close the Files Again' : 'Open the Files for Technical Support'}</button></p></section></div>`;
}

/* ---------- import ---------- */
function drawImport(m) {
  const d = EXAMPLES.diff, left = d.filter((_, i) => !S.picks[i]).length;
  m.innerHTML = `<div class="wide"><h1>Import From OPI</h1><p class="lead">The state publishes the 2027 English language arts standards as a sheet and in Satchel. We compared the two on December 30, 2026. Of 403 entries in Satchel, 391 carry the same code in the sheet. These 12 do not.</p></div>
  <div class="split wideleft"><section aria-labelledby="i1"><h2 id="i1">${S.taken ? 'All 403 Entries Are Ready' : left ? `${plural(left, 'Decision')} Left` : 'Every Difference Is Decided'}</h2>
    ${S.taken ? '<p>Nothing changes for teachers until you publish. The list before this import stays in the archive.</p>' : `<p class="acts"><button type="button" class="btn" id="all">Take Satchel’s Code for All</button> <button type="button" class="btn main" id="takeover"${left ? ' disabled' : ''}>Take Over the 403 Entries</button></p>`}
    <table class="diff"><thead><tr><th scope="col">In the Sheet</th><th scope="col">In Satchel</th><th scope="col">Your Decision</th></tr></thead><tbody>${d.map(([a, b, n], i) => `<tr><td data-l="In the sheet">${esc(a)}</td><td data-l="In Satchel">${esc(b)}${n ? `<span class="line">${esc(n)}</span>` : ''}</td><td data-l="Your decision"><label><span class="unseen">Decision for ${esc(b)}</span><select data-pick="${i}"${S.taken ? ' disabled' : ''}><option value="">Not decided</option>${['Satchel’s code', 'The sheet’s code', 'Ask OPI'].map(o => `<option${S.picks[i] === o ? ' selected' : ''}>${o}</option>`).join('')}</select></label></td></tr>`).join('')}</tbody></table></section>
  <section aria-labelledby="i2"><h2 id="i2">All 12 Content Areas in Satchel</h2><p>${plural(DATA.areas.reduce((n, a) => n + a[1], 0), 'entry', 'entries')}. Where no license is named, we ask the state before the wording goes in.</p>
    <table class="areas"><thead><tr><th scope="col">Area</th><th scope="col">Entries</th><th scope="col">License</th></tr></thead><tbody>${DATA.areas.map(([n, a, x, l, e]) => `<tr><th scope="row">${esc(n)}${x === a ? '<span class="line">No codes in Satchel</span>' : ''}${e === '2027-06-30' ? '<span class="line">Ends June 30, 2027</span>' : ''}</th><td>${a}</td><td>${l ? 'CC BY 4.0' : 'None named'}</td></tr>`).join('')}</tbody></table></section></div>`;
}

/* ---------- suggestions, archive, system, roles ---------- */
function drawSuggestions(m) {
  const say3 = { new: 'Waiting', held: 'Held for later', yes: 'Approved and added', no: 'Sent back' };
  m.innerHTML = `<div class="wide"><h1>Suggestions <small>Option</small></h1><p class="lead">Educators can offer a file. Staff decide what happens with it.</p>${S.suggestions.length ? `<ul class="files boxed">${S.suggestions.map(f => `<li><div><button type="button" class="link title" data-view="${f.id}">${esc(f.title)}</button><p class="line">${esc(f.type)} for ${esc(f.code)}, from ${esc(f.by)}, ${nice(f.date)}</p><p><b>${say3[f.state]}</b></p></div>${['new', 'held'].includes(f.state) ? `<p class="acts"><button type="button" class="btn main" data-judge="yes" data-id="${f.id}">Approve and Add</button><button type="button" class="btn" data-judge="held" data-id="${f.id}">Hold for Later</button><button type="button" class="btn" data-judge="no" data-id="${f.id}">Send Back</button></p>` : ''}</li>`).join('')}</ul>` : '<p>Nothing is waiting. As an educator you can suggest a file on the page of any standard.</p>'}</div>`;
}
function drawArchive(m) {
  const older = S.files.flatMap(f => (f.older || []).map((o, i) => ({ f, o, i })));
  m.innerHTML = `<div class="wide"><h1>Archive</h1><p class="lead">Old standards keep their files, and a replaced file keeps its date. Nothing here shows up in the daily search.</p></div>
  <div class="split even"><section aria-labelledby="a1"><h2 id="a1">Standards of 2011, Kindergarten Reading</h2><p>Old codes are not linked to new ones. Descriptions by Ahzi.</p><ul class="oldies">${DATA.old.map(([c, d]) => { const x = EXAMPLES.oldFiles.filter(f => f.code === c); return `<li><p><span class="code">${esc(c)}</span> ${esc(d)}</p>${x.map(f => `<p class="line">${esc(f.title)}, ${esc(f.type)}, ${nice(f.date)}. Example.</p>`).join('')}</li>`; }).join('')}</ul></section>
  <section aria-labelledby="a2"><h2 id="a2">Replaced Files</h2><ul class="files">${older.map(({ f, o, i }) => `<li><div><button type="button" class="link title" data-view="${f.id}" data-older="${i}">${esc(o.title)}</button><p class="line">${esc(f.code)}. In use from ${nice(o.date)} to ${nice(o.until)}.</p></div></li>`).join('') || '<li><p>No file has been replaced yet.</p></li>'}</ul>
    ${can('edit') ? `<h2>Removed Files</h2><ul class="files">${S.removed.map(f => `<li><div><b>${esc(f.title)}</b><p class="line">${esc(f.code)}. Removed ${nice(f.gone)}.</p></div><p class="acts"><button type="button" class="btn" data-again="${f.id}">Bring Back<span class="unseen"> ${esc(f.title)}</span></button></p></li>`).join('') || '<li><p>No file has been removed.</p></li>'}</ul>` : ''}</section></div>`;
}
function drawSystem(m) {
  const list = [['Sign-in with Google', 'Works', 'Tried every five minutes'], ['Sign-in with Microsoft', 'Works', 'Tried every five minutes'], ['Nightly backup', 'Finished 2:00 AM', 'Restored as a test on December 1'], ['Space for files', '3.1 of 100 GB', 'Warns at 80 GB'], ['Errors since yesterday', 'None', 'Each error writes to technical support'], ['Security updates', 'Up to date', 'Checked every night']];
  m.innerHTML = `<div class="wide"><h1>State of the System</h1><p class="lead">${S.open ? 'The administrator has opened standards and files for you. You can read them, and change nothing.' : 'Technical support sees whether everything works. Standards, files and members stay closed until the administrator opens them.'}</p><table class="state"><thead><tr><th scope="col">Part</th><th scope="col">State</th><th scope="col">How We Know</th></tr></thead><tbody>${list.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join('')}</tbody></table><p class="hint">Invented values.</p></div>`;
}
function drawRoles(m) {
  const all = Object.entries(EXAMPLES.roles), rows = [['Search, open and download', 'If opened', 'Yes', 'Yes', 'Yes'], ['Add, edit, replace and remove files', 'No', 'No', 'Yes', 'Yes'], ['Group and move standards', 'No', 'No', 'Yes', 'Yes'], ['Add standards, import from OPI', 'No', 'No', 'No', 'Yes'], ['Add and remove members, give roles', 'No', 'No', 'No', 'Yes'], ['See who did what, download all data', 'No', 'No', 'No', 'Yes'], ['Open files for technical support', 'No', 'No', 'No', 'Yes'], ['See the state of the system', 'Yes', 'No', 'No', 'Yes']], order = ['support', 'educator', 'manager', 'admin'];
  m.innerHTML = `<div class="wide"><h1>Who May Do What</h1><p class="lead">You see the page as ${esc(EXAMPLES.roles[S.role].name)}. The list at the top changes your role.</p><div class="scroll" tabindex="0" role="region" aria-label="Table of roles"><table class="rights"><thead><tr><td></td>${order.map(k => `<th scope="col"${k === S.role ? ' class="you"' : ''}>${EXAMPLES.roles[k].name}</th>`).join('')}</tr></thead><tbody>${rows.map(([n, ...r]) => `<tr><th scope="row">${n}</th>${r.map((v, i) => `<td class="${v.toLowerCase().replace(' ', '')}${order[i] === S.role ? ' you' : ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
}

/* ---------- what happens on a click ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
  if (d.drop) { if (d.drop === '*') S.f = {}; else delete S.f[d.drop]; S.show = 12; draw(); $('#q')?.focus({ preventScroll: true }); }
  else if (b.id === 'further') { S.show += 24; draw(); }
  else if (d.view) preview(d.view, d.older == null ? null : +d.older);
  else if (d.got) { const f = S.files.find(x => x.id === d.got); log(`Downloaded ${f.title}`); say(`${f.title} downloaded.`); }
  else if (d.link) open(`<h2 id="sheet-title">Add a Link to ${esc(d.link)}</h2><form id="newlink" data-code="${esc(d.link)}"><p class="field"><label for="l-title">Title</label><input id="l-title" required maxlength="120" autocomplete="off"></p><p class="field"><label for="l-url">Address</label><input id="l-url" type="url" required placeholder="https://" autocomplete="off"></p><p class="hint">Google Docs, Sheets and Slides, videos and web pages are told apart by themselves.</p><button class="btn main">Add the Link</button></form>`);
  else if (d.edit) { const f = S.files.find(x => x.id === d.edit); open(`<h2 id="sheet-title">Edit ${esc(f.title)}</h2><form id="details" data-id="${f.id}"><p class="field"><label for="e-title">Title</label><input id="e-title" required maxlength="120" value="${esc(f.title)}" autocomplete="off"></p>${select('e-kind', 'Kind', KINDS.map(k => [k, k]), f.kind)}<p class="field"><label for="e-note">Description</label><input id="e-note" maxlength="200" value="${esc(f.note)}" autocomplete="off"></p><p class="field"><label for="e-tags">Tags, With Commas Between</label><input id="e-tags" maxlength="120" value="${esc((f.tags || []).join(', '))}" autocomplete="off"></p>${select('e-code', 'Belongs To', S.standards.filter(x => x.s === BY[f.code].s && x.g === BY[f.code].g).map(x => [x.c, `${x.c}  ${x.d}`]), f.code)}<button class="btn main">Save</button></form>`); }
  else if (d.away) { const i = S.files.findIndex(x => x.id === d.away), [f] = S.files.splice(i, 1); f.gone = today(); S.removed.unshift(f); log(`Removed ${f.title} from ${f.code}`); draw(); say(`${f.title} is removed. You can bring it back in the Archive.`); }
  else if (d.again) { const i = S.removed.findIndex(x => x.id === d.again), [f] = S.removed.splice(i, 1); S.files.push(f); log(`Brought back ${f.title}`); draw(); say(`${f.title} is back at ${f.code}.`); }
  else if (d.lead) lead(d.lead);
  else if (d.csv) csv(d.csv);
  else if (d.out) { const [p] = S.members.splice(+d.out, 1); log(`Removed the member ${p.name}`); draw(); say(`${p.name} can no longer sign in.`); }
  else if (b.id === 'gate') { S.open = !S.open; log(S.open ? 'Opened the files for technical support' : 'Closed the files for technical support'); draw(); say(S.open ? 'Technical support can now read standards and files.' : 'Standards and files are closed again for technical support.'); $('#gate').focus(); }
  else if (b.id === 'all') { EXAMPLES.diff.forEach((_, i) => { S.picks[i] = 'Satchel’s code'; }); draw(); say('Satchel’s code is chosen for all 12.'); $('#takeover').focus(); }
  else if (b.id === 'takeover') { S.taken = true; log('Prepared 403 entries from OPI'); draw(); say('All 403 entries are ready.'); }
  else if (d.hush) { const c = $('#comment').dataset.code; S.comments[c].splice(+d.hush, 1); log('Hid a comment'); draw(); say('The comment is hidden.'); }
  else if (d.judge) { const f = S.suggestions.find(x => x.id === d.id); f.state = d.judge; if (d.judge === 'yes') S.files.push({ ...f, id: 'a' + ++count }); log(`${{ yes: 'Approved', held: 'Held', no: 'Sent back' }[d.judge]} ${f.title}`); draw(); say(d.judge === 'yes' ? `${f.title} is now at ${f.code}.` : d.judge === 'held' ? `${f.title} is held for later.` : `${f.title} went back to ${f.by}.`); }
  else if (b.id === 'over') { const r = S.role; fresh(); S.role = r; location.hash === '#/find' ? draw(true) : location.hash = '#/find'; say('Everything is as it was at the start.'); }
  else if (b.id === 'skip') { e.preventDefault(); $('#main').focus(); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'role') { S.role = t.value; const p = here().page; draw(); say(`You now see the page as ${EXAMPLES.roles[S.role].name}.`); if (!allowed(p)) location.hash = S.role === 'support' ? '#/system' : '#/find'; $('#role').focus(); }
  else if (t.closest('.filters')) { const k = t.id; S.more = true; if (k === 'lead') S.f.lead = t.checked; else { S.f[k] = t.value; if (k === 'subject') { S.f.strand = ''; if (!S.standards.some(x => x.g === S.f.grade && (!t.value || x.s === t.value))) S.f.grade = ''; } } S.show = 12; draw(); $('#' + k).focus({ preventScroll: true }); say($('.found').textContent); }
  else if (d.up) take(t.files, d.up);
  else if (d.swap && t.files[0]) { const f = S.files.find(x => x.id === d.swap), n = made(t.files[0], f.code); f.older = [{ date: f.date, until: today(), title: f.title, type: f.type, file: f.file, url: f.url, pics: f.pics, blob: f.blob, link: f.link }, ...(f.older || [])]; Object.assign(f, { type: n.type, name: n.name, blob: n.blob, url: n.url, size: n.size, date: n.date, by: n.by, file: null, pics: null, link: null }); log(`Replaced ${f.title}`); draw(); say(`${f.title} is replaced. The earlier version stays in the archive with its date.`); }
  else if (d.offer && t.files[0]) { const f = made(t.files[0], d.offer); f.state = 'new'; S.suggestions.unshift(f); log(`Suggested ${f.title} for ${f.code}`); draw(); say(`Thank you. ${f.title} is waiting for the staff. As Content Manager you can approve it.`); }
  else if (d.quarter) { const c = S.parent[here().id] || here().id, a = new Set(S.plan[c] || []); t.checked ? a.add(d.quarter) : a.delete(d.quarter); S.plan[c] = QUARTERS.filter(q => a.has(q)); log(`Changed the quarters of ${c}`); say(`${c} is taught in ${S.plan[c].join(', ') || 'no quarter yet'}.`); }
  else if (d.hqim) { S.hqim[d.hqim] = t.value.trim(); log(`Changed the core materials of ${d.hqim}`); say(`Core materials of ${d.hqim} are saved.`); }
  else if (d.move) move(d.move, t.value);
  else if (t.id === 'o-subject') { S.organize = { subject: t.value, grade: 'K' }; draw(); $('#o-subject').focus(); }
  else if (t.id === 'o-grade') { S.organize.grade = t.value; draw(); $('#o-grade').focus(); }
  else if (d.who) { const p = S.members[+d.who]; p.role = t.value; log(`Gave ${p.name} the role ${EXAMPLES.roles[p.role].name}`); say(`${p.name} is now ${EXAMPLES.roles[p.role].name}.`); }
  else if (d.pick) { S.picks[d.pick] = t.value; draw(); $(`[data-pick="${d.pick}"]`).focus({ preventScroll: true }); }
});
document.addEventListener('submit', e => {
  const f = e.target; if (f.method === 'dialog') return; e.preventDefault();
  if (f.id === 'search') { S.f.q = $('#q').value.trim(); S.show = 12; draw(); $('#q').focus({ preventScroll: true }); say($('.found').textContent); }
  else if (f.id === 'comment') { const t = $('#words').value.trim(); if (!t) return; (S.comments[f.dataset.code] ||= []).push({ who: me(), text: t, date: today() }); log(`Commented on ${f.dataset.code}`); draw(); say('Your comment is added.'); }
  else if (f.id === 'newlink') { const u = $('#l-url').value.trim(); if (!/^https?:\/\//i.test(u)) return; const x = { id: 'u' + ++count, code: f.dataset.code, title: $('#l-title').value.trim(), kind: 'Materials', type: link(u), link: u, date: today(), by: me(), tags: [] }; S.files.push(x); $('#sheet').close(); log(`Added the link ${x.title}`); draw(); say(`${x.title} is now at ${x.code} as ${x.type}.`); }
  else if (f.id === 'details') { const x = S.files.find(y => y.id === f.dataset.id); Object.assign(x, { title: $('#e-title').value.trim(), kind: $('#e-kind').value, note: $('#e-note').value.trim(), tags: $('#e-tags').value.split(',').map(t => t.trim()).filter(Boolean), code: $('#e-code').value }); $('#sheet').close(); log(`Edited ${x.title}`); draw(); say(`${x.title} is saved.`); }
  else if (f.id === 'add') { const c = $('#n-code').value.trim(), t = $('#n-text').value.trim(); if (!c || !t) return; if (BY[c]) { say(`${c} exists already.`); return; } const o = S.organize; S.standards.push({ c, s: o.subject, g: o.grade, t: S.standards.find(x => x.s === o.subject && x.g === o.grade).t, d: t, h: '', own: true }); index(); log(`Added the standard ${c}`); draw(); say(`${c} is added. It stands on its own until you move it.`); }
  else if (f.id === 'join') { const n = $('#j-name').value.trim(), a = $('#j-mail').value.trim().toLowerCase(), dom = a.split('@')[1] || ''; const why = !n ? 'Please enter a name.' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a) ? 'Please enter a full email address.' : /^(gmail|yahoo|outlook|hotmail|icloud|aol|live|msn)\./.test(dom) ? 'This is a personal address. Only a district account can join.' : !EXAMPLES.districts[dom] ? `${dom} is not a member district.` : S.members.some(p => p.mail === a) ? 'This person is already a member.' : ''; $('#j-err').textContent = why; if (why) { say(why); $(n ? '#j-mail' : '#j-name').focus(); return; } S.members.push({ name: n, mail: a, role: 'educator', sign: 'Google', seen: '' }); log(`Added the member ${n}`); draw(); say(`${n} can now sign in as Authorized MECC Educator.`); $('#j-name').focus(); }
});

/* ---------- drag and drop: files onto a standard, standards onto a bundle ---------- */
let held = null;
const zone = t => t.closest?.('[data-drop-for],.std') && can('edit') ? t.closest('.std') : null;
document.addEventListener('dragstart', e => { const i = e.target.closest?.('[data-item]'); if (i) { held = i.dataset.item; e.dataTransfer.setData('text/plain', held); e.dataTransfer.effectAllowed = 'move'; } });
document.addEventListener('dragend', () => { held = null; document.querySelectorAll('.over').forEach(x => x.classList.remove('over')); });
document.addEventListener('dragover', e => { const t = held ? e.target.closest?.('[data-into]') : zone(e.target); e.preventDefault(); document.querySelectorAll('.over').forEach(x => x !== t && x.classList.remove('over')); if (t) t.classList.add('over'); else e.dataTransfer.dropEffect = 'none'; });
document.addEventListener('drop', e => { e.preventDefault(); const t = held ? e.target.closest?.('[data-into]') : zone(e.target); if (held && t) { const c = held; held = null; move(c, t.dataset.into); } else if (t && e.dataTransfer.files.length) take(e.dataTransfer.files, t.dataset.code); });
$('#sheet').addEventListener('close', () => { $('#sheet').innerHTML = ''; if (back?.isConnected) back.focus(); });
addEventListener('hashchange', () => draw(true));
fresh(); draw();
