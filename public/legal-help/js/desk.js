// The side of the legal aid offices: the inbox with its conflict check, and the rules that each office keeps itself.
import * as O from './offices.js';
import { SUBJECTS, OFFICES, SPECIAL, REASONS, MATTERS, seat, byId, compare, match } from './offices.js';
import { COUNTIES } from './places.js';
import { told } from './find.js';
import { $, h, goTo, tell } from './dom.js';

let who = 'cottonwood', open = null, checked = null, asking = null, fileError = '';
const born = d => (d ? `, born ${new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}` : '');
const COURT = { soon: 'Court date within five days', later: 'Court date later', no: 'No court date', '?': 'Court date not known' };
const tabs = (id, draw) => h('div', { class: 'offices', role: 'group', 'aria-label': 'Look as this invented office' }, OFFICES.map(o => h('button', { type: 'button', 'aria-pressed': String(o.id === who), onclick: () => { who = o.id; checked = asking = null; fileError = ''; if (id === 'inbox') open = null; draw(); $(`#${id} [aria-pressed=true]`).focus(); } }, o.name)));

// ---- Inbox
const LABEL = { conflict: 'You Answered: Conflict', cleared: 'Yours to Decide', gone: 'Potential Client No Longer Available', accepted: 'Taken by You', declined: 'You Declined' };
const label = (m, o) => (o.state === 'check' ? (m.again ? 'Once Again Available: Conflict Check' : 'Potential Client for Conflict Check') : LABEL[o.state]);
export function showMatter(m) { const first = m.offices.find(o => o.state === 'check') || m.offices[0]; who = first ? first.id : who; open = m.id; checked = asking = null; }
export function inbox(focus) {
  const mine = MATTERS.filter(m => seat(m, who)?.state); let m = mine.find(x => x.id === open) || mine.find(x => ['check', 'cleared'].includes(seat(x, who).state)) || mine[0]; open = m?.id || null;
  $('#inbox').replaceChildren(
    h('div', { class: 'head' }, h('h1', { tabindex: -1 }, 'Provider Inbox'), h('p', { class: 'lead' }, 'An office first sees only what a conflict check needs. The first one that answers “no apparent conflict” sees the rest. The others see that the person is no longer available.'),
      h('p', { class: 'small' }, 'All offices, people and matters here are invented. In the real Portal each office signs in with a second factor and sees only its own inbox.')),
    tabs('inbox', inbox),
    h('div', { class: 'desk two' },
      h('section', { class: 'list', 'aria-label': 'Matters of ' + byId(who).name }, h('h2', {}, byId(who).name), mine.length ? h('ul', {}, mine.map(x => { const o = seat(x, who); return h('li', {}, h('button', { type: 'button', class: 'matter ' + o.state, 'aria-pressed': String(x.id === open), onclick: () => { open = x.id; checked = asking = null; fileError = ''; inbox('#matter-title'); } }, h('b', {}, x.id), h('span', {}, label(x, o)), x.court === 'soon' && ['check', 'cleared'].includes(o.state) && h('em', {}, 'Court date within five days'))); })) : h('p', {}, 'Nothing has been sent to this office.'),
        h('p', { class: 'buttons' }, h('button', { type: 'button', class: 'second', onclick: () => { O.twoWeeks(); inbox(); tell('Two weeks have passed in this demonstration.'); } }, 'Let Two Weeks Pass'))),
      m ? matter(m) : h('section', { class: 'sheet' }, h('p', {}, 'You are welcome to send a matter from “Find Your Problem”.'))));
  if (focus) { const el = $(focus); if (el) goTo(el); }
}
function matter(m) {
  const o = seat(m, who), office = byId(who), act = (fn, text) => () => { fn(); checked = asking = null; inbox('#matter-title'); tell(text); };
  const row = (a, b) => [h('dt', {}, a), h('dd', {}, b)];
  const flags = [m.court === 'soon' && h('li', { class: 'red' }, 'Red flag: court date within five days'), m.disability && h('li', {}, 'The person says they have a disability')].filter(Boolean);
  let body;
  if (o.state === 'check') body = [
    h('dl', {}, row('Other side', m.other?.name ? m.other.name + born(m.other.born) : 'The person says there is nobody'), row('Person to reach', `${m.person.name}, ${m.person.contact}`)), flags.length > 0 && h('ul', { class: 'flags' }, flags),
    h('p', { class: 'hint' }, 'The story, the topic and the answers stay hidden at this step.'),
    checked ? h('div', { class: 'found', role: 'status' }, h('h3', {}, checked.length ? 'Names That Look Alike' : 'No Name Looks Alike'), checked.length ? h('ul', {}, checked.map(c => h('li', { class: c.level }, h('b', {}, c.name), born(c.born), h('span', {}, c.why)))) : h('p', {}, `Nothing close in the ${office.clients.length} names of this invented client list.`), h('p', { class: 'small' }, 'The comparison ran in this browser. The list did not leave the office. A person decides.'))
      : h('p', { class: 'buttons' }, h('button', { type: 'button', id: 'compare', onclick: () => { checked = compare(m.other || {}, office); inbox(); $('#clear').focus(); } }, 'Compare With Our Client List')),
    h('p', { class: 'buttons' }, h('button', { type: 'button', id: 'clear', class: checked && !checked.length ? '' : 'second', onclick: act(() => O.noConflict(m, who), 'No apparent conflict. The whole matter is open now.') }, 'No Apparent Conflict'), h('button', { type: 'button', class: 'second', onclick: act(() => O.conflict(m, who), 'Conflict noted.') }, 'Conflict'))];
  else if (o.state === 'cleared') {
    const file = h('input', { id: 'file', type: 'text', maxlength: 20, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'file-hint file-error' }), why = h('select', { id: 'why' }, h('option', { value: '' }, 'No reason given'), REASONS.map(r => h('option', { value: r }, r)));
    const unknown = o.open.length ? 'Not known yet: ' + o.open.join(', ') + '. Your office would ask.' : 'All answers fit your rules.';
    body = [h('dl', {}, row('Person', `${m.person.name}, ${m.person.contact}, ${m.lang === 'es' ? 'prefers Spanish' : 'prefers English'}`), row('Topic', m.topic), row('In their words', h('span', { lang: m.lang }, m.story)), row('Place', m.county + ' County'), row('Household', m.people ? `${m.people} people, $${m.income.toLocaleString('en-US')} a month` : 'not known'), row('Age', m.age ?? 'not known'), row('Court', COURT[m.court]), row('Other side', m.other?.name ? m.other.name + born(m.other.born) : 'nobody named')), flags.length > 0 && h('ul', { class: 'flags' }, flags), h('p', { class: 'hint' }, unknown),
      h('form', { novalidate: true, class: 'take', onsubmit: e => { e.preventDefault(); const v = file.value.trim(); if (!/^(?=.*\d)[A-Za-z0-9-]{3,20}$/.test(v)) { $('#file-error').textContent = 'Please use letters, digits and hyphens, with at least one digit, and no name.'; file.setAttribute('aria-invalid', 'true'); file.focus(); return; } act(() => O.accept(m, who, v), 'Taken. Story and answers were deleted.')(); } },
        h('div', { class: 'field' }, h('label', { for: 'file' }, 'Your own file number'), h('p', { class: 'hint', id: 'file-hint' }, 'For example 27-0114. Never a name.'), file, h('p', { class: 'error', id: 'file-error', role: 'alert' })), h('button', { type: 'submit' }, 'Take This Matter')),
      h('div', { class: 'take' }, h('div', { class: 'field' }, h('label', { for: 'why' }, 'Reason, if you like'), why), h('button', { type: 'button', class: 'second', onclick: () => act(() => O.decline(m, who, why.value), 'Declined. The next offices are asked.')() }, 'Decline'))];
  } else body = [h('p', {}, { conflict: 'You learned nothing about the matter itself, and it is closed for your office.', gone: 'Another office answered first. If it declines, this matter comes back here as “once again available”.', accepted: `It runs under your file number ${m.file}. The Portal no longer holds the story.`, declined: o.reason ? 'Your reason counts in the monthly report: ' + o.reason + '.' : 'You gave no reason. That is fine.' }[o.state])];
  const held = [['Name and contact', m.person], ['Other side', m.other], ['Story and answers', m.story], ['File number of the office', m.file]];
  return h('section', { class: 'sheet', 'aria-labelledby': 'matter-title' }, h('h2', { id: 'matter-title', tabindex: -1 }, h('span', { class: 'num' }, m.id), ' ', label(m, o)), body,
    h('div', { class: 'under' }, h('div', {}, h('h3', {}, 'What the Person Is Told Now'), h('blockquote', { lang: m.lang }, told(m, m.lang))), h('div', {}, h('h3', {}, 'What the Portal Holds Now'), h('ul', { class: 'held' }, held.map(([a, b]) => h('li', { class: b ? 'yes' : 'no' }, a + ': ', h('b', {}, b ? 'held' : a.startsWith('File') ? 'none yet' : 'deleted')))))),
    h('details', { open: true }, h('summary', {}, 'Record of Steps'), h('ol', { class: 'log' }, m.log.map(x => h('li', {}, x)))));
}

// ---- Rules
const trial = { subject: 'rent', county: 'Bernalillo', people: 2, income: 1450, age: 67, veteran: false, disability: null };
export function rules() {
  const o = byId(who), num = (key, text, max) => { const e = h('input', { type: 'text', inputmode: 'numeric', id: 'r-' + key, value: o[key] || '', maxlength: 4, autocomplete: 'off', oninput: () => { const v = +e.value.replace(/\D/g, ''); o[key] = Math.min(v || 0, max); preview(); } }); return h('div', { class: 'field' }, h('label', { for: 'r-' + key }, text), e); };
  const box = (get, set, id, text) => { const e = h('input', { type: 'checkbox', id, onchange: () => { set(e.checked); preview(); } }); e.checked = get; return h('span', { class: 'tick' }, e, h('label', { for: id }, text)); };
  const county = h('select', { id: 'r-county', onchange: () => { o.counties = county.value === 'all' ? 'all' : county.value === 'own' ? o.counties : [county.value]; preview(); } }, h('option', { value: 'all' }, 'The whole state'), Array.isArray(o.counties) && o.counties.length > 1 && h('option', { value: 'own' }, o.counties.join(', ')), COUNTIES.map(c => h('option', { value: c }, 'Only ' + c)));
  county.value = o.counties === 'all' ? 'all' : o.counties.length > 1 ? 'own' : o.counties[0];
  $('#rules').replaceChildren(
    h('div', { class: 'head' }, h('h1', { tabindex: -1 }, 'Provider Rules'), h('p', { class: 'lead' }, 'Who may be a match is decided by written rules, never by an AI. Each office keeps its own. A change here works at once, in the example beside it and for the next visitor.')), tabs('rules', rules),
    h('div', { class: 'desk two wide' },
      h('section', { class: 'sheet', 'aria-labelledby': 'rules-title' }, h('h2', { id: 'rules-title' }, `What ${o.name} Takes`),
        h('table', { class: 'grid' }, h('thead', {}, h('tr', {}, ['Subject', 'Level', 'Open today'].map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, Object.entries(SUBJECTS).map(([k, [name]]) => { const r = o.subjects[k], lev = h('select', { 'aria-label': `Level for ${name}`, onchange: () => { r.level = +lev.value; tick.disabled = !r.level; tick.checked = !!r.level && r.open; preview(); } }, [['1', 'First: in court'], ['2', 'Second: advice'], ['0', 'Not offered']].map(([v, x]) => h('option', { value: v }, x))); lev.value = String(r.level); const tick = h('input', { type: 'checkbox', 'aria-label': `${name} is open today`, onchange: () => { r.open = tick.checked; preview(); } }); tick.checked = !!r.level && r.open; tick.disabled = !r.level; return h('tr', {}, h('th', { scope: 'row' }, name), h('td', {}, lev), h('td', {}, tick)); }))),
        h('div', { class: 'fields' }, h('div', { class: 'field' }, h('label', { for: 'r-county' }, 'Works in'), county), num('income', 'Income limit, percent of the poverty guideline (empty: none)', 1000), num('age', 'Only for people of this age and older (empty: all)', 99)),
        h('p', {}, box(o.veterans, v => { o.veterans = v; }, 'r-vet', 'Only for veterans'), box(o.disability, v => { o.disability = v; }, 'r-dis', 'Only for people with a disability')), h('p', { class: 'hint' }, 'There is no field for citizenship. The Portal never asks about it.')),
      h('section', { class: 'trial', 'aria-labelledby': 'trial-title' }, h('h2', { id: 'trial-title' }, 'Who Could Take This?'), trialForm(), h('div', { id: 'preview', role: 'status' }),
        h('div', { class: 'special' }, box(SPECIAL.on, v => { SPECIAL.on = v; }, 'r-special', 'Special rule: matters about food, cash and health benefits go to Juniper Disability Rights Desk first'), h('p', { class: 'small' }, 'The Portal staff switch a rule like this on when an office asks for it.')))));
  preview();
}
function trialForm() {
  const sub = h('select', { id: 't-sub', onchange: () => { trial.subject = sub.value; preview(); } }, Object.entries(SUBJECTS).map(([k, [n]]) => h('option', { value: k }, n))), c = h('select', { id: 't-county', onchange: () => { trial.county = c.value; preview(); } }, COUNTIES.map(x => h('option', { value: x }, x)));
  sub.value = trial.subject; c.value = trial.county; const n = (k, text) => { const e = h('input', { type: 'text', inputmode: 'numeric', id: 't-' + k, value: trial[k] ?? '', maxlength: 5, autocomplete: 'off', oninput: () => { const v = e.value.replace(/\D/g, ''); trial[k] = v ? +v : null; preview(); } }); return h('div', { class: 'field' }, h('label', { for: 't-' + k }, text), e); };
  return h('div', { class: 'fields' }, h('div', { class: 'field' }, h('label', { for: 't-sub' }, 'Subject'), sub), h('div', { class: 'field' }, h('label', { for: 't-county' }, 'County'), c), n('people', 'People'), n('income', 'Dollars a month'), n('age', 'Age'));
}
function preview() {
  const box = $('#preview'); if (!box) return;
  const r = match(trial).sort((a, b) => b.fits - a.fits || a.level - b.level);
  box.replaceChildren(h('ul', { class: 'could' }, r.map(x => h('li', { class: x.fits ? 'yes' : 'no' }, h('b', {}, x.office.name), h('span', {}, x.fits ? (x.level === 0 ? 'Asked before all others' : x.level === 1 ? 'Asked first' : 'Asked second, if no first-level office takes it') + (x.open.length ? `. Still to ask: ${x.open.join(', ')}` : '') : x.no[0].replace(/^./, c => c.toUpperCase()))))));
}
