// The visitor's side: question, topic, passages, consent, the few matching questions.
import { PAGES, TOPICS, NO_PAGE, FORMS, link } from './pages.js';
import { find, parts } from './search.js';
import { hide } from './redact.js';
import { COUNTIES, TRIBES, HELP, selfHelp } from './places.js';
import { needed, firstScan, match, place, subjectOf, OTHERS, byId } from './offices.js';
import { T, KIND, STATE, EXAMPLES, t as say, day } from './text.js';
import { $, h, out, goTo, tell } from './dom.js';

const empty = () => ({ text: '', county: '', born: null, r: null, extra: {}, page: null, tribe: {}, consent: null, a: {}, list: null, sent: null });
let s = empty(), lang = 'en';
const t = (k, put) => say(k, lang, put), i = () => (lang === 'es' ? 1 : 0);
const title = p => (lang === 'es' ? p.es : p.title), place2 = c => (c === 'out' ? '' : lang === 'es' ? c : c + ' County');
export const forget = () => { s = empty(); speechSynthesis?.cancel?.(); };
export const last = () => s;
let onLanguage = () => {}, onInbox = () => {};
export function setup(o) { onLanguage = o.language; onInbox = o.inbox; }
export function draw(l) { lang = l; const root = $('#find'); root.lang = l; root.replaceChildren(top(), h('div', { class: 'desk' }, h('div', { class: 'main', id: 'answers' }, ...rest()), behind())); }
function again(focus) { const box = $('#answers'); box.replaceChildren(...rest()); $('#behind').replaceWith(behind()); if (focus) { const el = $(focus, box); if (el) goTo(el); } }

// ---- The question
function top() {
  const area = h('textarea', { id: 'words', rows: 4, maxlength: 600, 'aria-describedby': 'words-hint', autocomplete: 'off', spellcheck: 'false' }); area.value = s.text;
  const county = h('select', { id: 'county', autocomplete: 'off' }, h('option', { value: '' }, t('countyPick')), COUNTIES.map(c => h('option', { value: c }, place2(c))), h('option', { value: 'out' }, t('outside')));
  county.value = s.county; county.addEventListener('change', () => { s.county = county.value; s.born = null; const o = $('#outside'); o.replaceChildren(...outside()); });
  const err = h('p', { class: 'error', id: 'ask-error', role: 'alert' });
  const form = h('form', { class: 'ask', novalidate: true, onsubmit: e => {
    e.preventDefault(); const text = area.value.trim();
    const wrong = text.length < 3 ? ['needText', area] : !s.county || (s.county === 'out' && s.born === null) ? ['needCounty', county] : null;
    [area, county].forEach(x => x.removeAttribute('aria-invalid')); err.textContent = wrong ? t(wrong[0]) : '';
    if (wrong) { wrong[1].setAttribute('aria-invalid', 'true'); wrong[1].setAttribute('aria-describedby', 'ask-error'); wrong[1].focus(); return; }
    run(text);
  } },
    h('label', { class: 'big', for: 'words' }, t('ask')), h('p', { id: 'words-hint', class: 'hint' }, t('askHint')), area,
    h('div', { class: 'tries' }, h('p', { id: 'tries' }, t('examples')), h('ul', { 'aria-labelledby': 'tries' }, EXAMPLES[lang].map(x => h('li', {}, h('button', { type: 'button', class: 'chip', onclick: () => { area.value = x; if (!s.county) { s.county = county.value = 'Bernalillo'; $('#outside').replaceChildren(...outside()); } run(x); } }, x))))),
    h('div', { class: 'where' }, h('div', {}, h('label', { for: 'county' }, t('county')), county), h('button', { type: 'submit', class: 'go' }, t('go'))),
    h('div', { id: 'outside' }, ...outside()), err);
  return h('div', { class: 'hero' }, h('div', { class: 'intro' }, h('h1', { tabindex: -1 }, t('title')), h('p', { class: 'lead' }, t('lead')), h('p', { class: 'calm' }, t('notice')), h('p', { class: 'small' }, t('exitHelp')), lang === 'es' && h('p', { class: 'small' }, t('translated'))), form);
}
function radios(name, legend, options, value, change, cls = '') {
  return h('fieldset', { class: 'radios ' + cls }, h('legend', {}, legend), options.map(([v, text]) => { const id = `${name}-${v}`; const box = h('input', { type: 'radio', name, id, value: String(v), onchange: () => change(v) }); box.checked = value === v; return h('span', {}, box, h('label', { for: id }, text)); }));
}
const outside = () => (s.county === 'out' ? [radios('born', t('outsideAsk'), [[true, t('yes')], [false, t('no')]], s.born, v => { s.born = v; })] : []);

function run(text, extra = {}) {
  Object.assign(s, { text, extra, page: null, consent: null, a: {}, list: null, sent: null, tribe: {} });
  $('#words').value = text; s.r = find(text, extra);
  if (s.r.language && s.r.language !== lang) { s.moved = true; onLanguage(s.r.language); } else { s.moved = false; again(); }
  const head = $('#result-title'); if (head) goTo(head);
}

// ---- Everything below the question
function rest() {
  if (!s.r) return [allPages()];
  if (s.county === 'out' && s.born === false) return [h('section', { class: 'block' }, h('h2', { id: 'result-title', tabindex: -1 }, t('outside')), h('p', {}, t('outsideNo')), h('p', {}, out('https://www.usa.gov/legal-aid', 'usa.gov/legal-aid')))];
  return [result(), s.page && passages(), s.page && consent(), s.page && s.consent === 'yes' && questions(), s.list && offices(), allPages()].filter(Boolean);
}
const heads = () => ({ sure: s.r.list.filter(x => x.well).length > 1 ? 'sureMany' : 'sure', maybe: 'maybe', nopage: 'nopage', notlegal: 'notlegal', none: 'none' })[s.r.state];
function result() {
  const r = s.r, d = r.danger, missing = r.missing.map(k => NO_PAGE[k][i()]).join(', ');
  return h('section', { class: 'block', 'aria-labelledby': 'result-title' },
    (d.now || d.child || d.self) && h('div', { class: 'danger' }, h('h2', {}, t('dangerTitle')), d.now && h('p', {}, t('dangerNow')), d.child && h('p', {}, t('dangerChild')), d.self && h('p', {}, t('dangerSelf'))),
    r.soon && h('p', { class: 'soon' }, t('soon')),
    h('h2', { id: 'result-title', tabindex: -1 }, t(heads())),
    s.moved && h('p', { class: 'hint' }, t('switched')), !r.language && h('p', { class: 'hint' }, t('unknownLanguage')),
    r.state === 'maybe' && h('p', {}, t(r.ask ? (r.list.length && !r.weak ? 'maybeText' : 'maybeAsk') : 'maybeText2')),
    r.state === 'nopage' && [h('p', {}, t('nopageText', { x: missing })), help()], r.state === 'notlegal' && h('p', {}, t('notlegalText')), r.state === 'none' && [h('p', {}, t('noneText')), help()],
    r.ask && h('div', { class: 'choose' }, h('h3', {}, r.ask.q[i()]), h('ul', {}, r.ask.a.map(([k, en, es]) => h('li', {}, h('button', { type: 'button', class: 'line', onclick: () => run(s.text, { ...s.extra, [k]: 2.5 }) }, lang === 'es' ? es : en))))),
    r.list.length > 0 && (r.weak ? [h('p', { class: 'hint' }, t('weak')), h('ul', { class: 'weak' }, r.list.map(({ p }) => h('li', {}, h('button', { type: 'button', class: 'chip', 'aria-pressed': String(s.page === p), onclick: () => choose(p) }, title(p)))))] : h('ol', { class: 'cards' }, r.list.map(card))),
    r.state === 'sure' && r.missing.length > 0 && h('p', { class: 'hint' }, t('nopageToo', { x: missing })));
}
function choose(p) { s.page = p; s.consent = null; s.list = s.sent = null; s.a = {}; again('#says-title'); }
function card({ p, well, why }) {
  const on = s.page === p;
  return h('li', { class: 'card' + (on ? ' on' : '') }, h('p', { class: 'tab' }, TOPICS[p.topic][i()]), h('div', { class: 'in' }, h('h3', {}, title(p)), lang === 'es' && h('p', { class: 'small' }, t('original') + ': ', h('span', { lang: 'en' }, p.title)),
    h('p', { class: 'fit' }, h('strong', { class: well ? 'well' : 'may' }, t(well ? 'well' : 'may')), why.length > 0 && [' ', t('because'), ' ', why.map((w, n) => [n ? ', ' : '', h('q', {}, w)])]),
    p.say.length ? h('button', { type: 'button', 'aria-pressed': String(on), onclick: () => choose(p) }, t('show')) : h('p', {}, out(link(p), t('only')))));
}
const help = () => { const c = s.county && s.county !== 'out' ? s.county : null; return h('ul', { class: 'help' },
  h('li', {}, h('strong', {}, out(HELP.page, t('helpLine'))), h('span', {}, h('a', { href: HELP.tel }, HELP.phone), '. ', t('helpLineText'))),
  c && h('li', {}, h('strong', {}, out(selfHelp(c), t('selfHelp'))), h('span', {}, t('selfHelpText', { c: place2(c) }))),
  h('li', {}, h('strong', {}, out(HELP.lawyer, t('lawyer'))), h('span', {}, t('lawyerText')))); };

// ---- The passages of the chosen page
const localVoice = () => (window.speechSynthesis?.getVoices() || []).find(v => v.localService && v.lang.toLowerCase().startsWith(lang));
function passages() {
  const p = s.page, rows = parts(p, s.r.signs, 3), f = FORMS[p.form], voice = localVoice();
  const read = voice && h('button', { type: 'button', class: 'second', onclick: () => {
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
    const u = new SpeechSynthesisUtterance(rows.map(x => x[lang === 'es' ? 3 : 2]).join(' ')); u.voice = voice; u.lang = voice.lang; u.onstart = () => { read.textContent = t('stop'); }; u.onend = u.onerror = () => { read.textContent = t('aloud'); }; speechSynthesis.speak(u);
  } }, t('aloud'));
  return h('section', { class: 'block says', 'aria-labelledby': 'says-title' }, h('h2', { id: 'says-title', tabindex: -1 }, t('says')), h('p', { class: 'hint' }, t('saysNote')),
    h('ol', { class: 'lines' }, rows.map(x => h('li', {}, h('p', {}, x[lang === 'es' ? 3 : 2]), h('p', { class: 'src' }, t('from') + ' ', out(link(p), h('span', { lang: 'en' }, x[0])))))),
    p.gap && h('p', { class: 'gap' }, p.gap[i()]), f && h('p', { class: 'court' }, h('strong', {}, t('form') + ': '), out(f[0], f[1 + i()])),
    h('p', { class: 'hint' }, t('dated', { d: day(p.date, lang) })), h('p', { class: 'buttons noprint' }, read, h('button', { type: 'button', class: 'second', onclick: () => print() }, t('print'))), tribe());
}
function tribe() {
  const x = s.tribe, yn = [[true, t('yes')], [false, t('no')], ['?', t('dontKnow')]], note = h('div', { id: 'tribe-note', role: 'status' });
  const show = () => note.replaceChildren(...(x.member === true || x.land === true ? [pick(), h('p', {}, t('tribeNote', { x: x.which || t('aTribe') }))] : []));
  const pick = () => { const e = h('select', { id: 'tribe', onchange: () => { x.which = e.value; note.querySelector('p').textContent = t('tribeNote', { x: x.which || t('aTribe') }); } }, h('option', { value: '' }, t('countyPick')), TRIBES.map(n => h('option', { value: n }, n))); e.value = x.which || ''; return h('div', { class: 'field' }, h('label', { for: 'tribe' }, t('which')), e); };
  show();
  return h('div', { class: 'tribe noprint' }, h('h3', {}, t('tribe')), radios('member', t('member'), yn, x.member, v => { x.member = v; show(); }), radios('land', t('land'), yn, x.land, v => { x.land = v; show(); }), note);
}

// ---- Consent and the few questions
function consent() {
  const set = v => { s.consent = v; s.list = s.sent = null; again(v === 'yes' ? '#few-title' : '#office-title'); };
  return h('section', { class: 'block noprint', 'aria-labelledby': 'office-title' }, h('h2', { id: 'office-title', tabindex: -1 }, t('office')),
    s.consent === 'no' ? [h('p', {}, t('consentNo')), h('p', { class: 'buttons' }, h('button', { type: 'button', onclick: () => set(null) }, t('again')), h('button', { type: 'button', class: 'second', onclick: () => set('stay') }, t('stay')))]
      : s.consent === 'stay' ? help() : [h('p', {}, t('consent')), h('p', { class: 'buttons' }, h('button', { type: 'button', 'aria-pressed': String(s.consent === 'yes'), onclick: () => set('yes') }, t('yes')), h('button', { type: 'button', class: 'second', onclick: () => set('no') }, t('no')))]);
}
const home = () => (s.county === 'out' ? 'Bernalillo' : s.county);
function questions() {
  const sub = subjectOf(s.page), c = home(), scan = firstScan(sub, c), ask = needed(sub, c), a = s.a, err = h('p', { class: 'error', role: 'alert', id: 'few-error' });
  if (!scan.length) return h('section', { class: 'block noprint' }, h('h2', { id: 'few-title', tabindex: -1 }, t('noOffice')), h('p', {}, t('fewNone', { c: place2(c) })), help());
  const number = (key, max) => { const box = h('input', { type: 'text', inputmode: 'numeric', id: 'q-' + key, maxlength: 6, autocomplete: 'off', oninput: () => { a[key] = box.value; if (box.value) no.checked = false; } }), no = h('input', { type: 'checkbox', id: 'n-' + key, onchange: () => { a[key] = no.checked ? '?' : ''; if (no.checked) box.value = ''; } }); box.dataset.max = max; box.value = a[key] === '?' ? '' : a[key] || ''; no.checked = a[key] === '?';
    return h('div', { class: 'field' }, h('label', { for: 'q-' + key }, t(key)), h('span', { class: 'pair' }, box, h('span', {}, no, h('label', { for: 'n-' + key }, t('dontKnow'))))); };
  const yn = key => radios('q-' + key, t(key), [[true, t('yes')], [false, t('no')], ['?', t('dontKnow')]], a[key], v => { a[key] = v; });
  const others = radios('q-other', t('other'), OTHERS.map(o => [o.id, o.name ? `${o.name}, ${o.kind[i()]}` : o.kind[i()].replace(/^./, x => x.toUpperCase())]), a.other, v => { a.other = v; }, 'long');
  const form = h('form', { novalidate: true, class: 'few', onsubmit: e => {
    e.preventDefault(); let bad = null;
    for (const box of form.querySelectorAll('input[inputmode]')) { const k = box.id.slice(2), v = box.value.replace(/[$,\s]/g, ''), ok = a[k] === '?' || (/^\d+$/.test(v) && +v <= +box.dataset.max && (k !== 'people' || +v > 0)); box.toggleAttribute('aria-invalid', !ok); if (ok && a[k] !== '?') a[k] = +v; if (!ok && !bad) bad = box; }
    err.textContent = bad ? t('bad') : ''; if (bad) { bad.setAttribute('aria-describedby', 'few-error'); bad.focus(); return; }
    const u = v => (v === '?' || v === undefined || v === '' ? null : v);
    s.case = { subject: sub, topic: s.page.title, county: c, income: u(a.income), people: u(a.people), age: u(a.age), veteran: u(a.veteran), disability: u(a.disability), court: a.court || 'no', other: OTHERS.find(o => o.id === a.other) || OTHERS[3], lang, answers: true, story: hide(s.text).map(x => x.text ?? `[${KIND[x.kind][0]}]`).join('') };
    s.list = match(s.case).filter(x => x.fits); s.sent = null; again('#found-title');
  } }, ask.includes('income') && [number('people', 20), number('income', 99999)], ask.includes('age') && number('age', 120), ask.includes('veteran') && yn('veteran'), ask.includes('disability') && yn('disability'),
    radios('q-court', t('court'), [['no', t('courtNo')], ['soon', t('courtSoon')], ['later', t('courtLater')], ['?', t('dontKnow')]], a.court, v => { a.court = v; }), others, h('p', { class: 'hint' }, t('otherNote')), err, h('p', { class: 'buttons' }, h('button', { type: 'submit' }, t('look'))));
  return h('section', { class: 'block noprint', 'aria-labelledby': 'few-title' }, h('h2', { id: 'few-title', tabindex: -1 }, t('few')), h('p', { class: 'hint' }, t('fewText', { c: place2(c), n: scan.length })), form);
}
export function told(m, l) {
  const es = l === 'es', own = m.offices.find(o => o.state === 'accepted');
  if (own) return es ? `${byId(own.id).name} tomó su caso y se comunicará con usted.` : `${byId(own.id).name} has taken your matter and will get in touch with you.`;
  if (m.end) return es ? 'Hoy ninguna oficina puede tomar su caso. Aquí hay tres caminos más: la línea de ayuda de las cortes, la oficina de autoayuda de su corte y la página para encontrar un abogado.' : 'No office can take your matter today. Here are three more ways: the courts’ HelpLine, your court’s self-help office, and the page to find a lawyer.';
  return es ? 'Su pregunta está con oficinas de ayuda legal. Cuando una acepte su caso, le escribirá. Todavía nadie es su abogado.' : 'Your question is with legal aid offices. When one of them takes your matter, it will write to you. Nobody is your lawyer yet.';
}
function offices() {
  const n = s.list.length;
  return h('section', { class: 'block noprint', 'aria-labelledby': 'found-title' }, h('h2', { id: 'found-title', tabindex: -1 }, n ? (n === 1 ? t('foundOne') : t('found', { n })) : t('noOffice')),
    n ? h('p', {}, t('foundText')) : [h('p', {}, t('noOfficeText')), help()],
    n > 0 && !s.sent && h('p', { class: 'buttons' }, h('button', { type: 'button', onclick: () => { s.sent = place({ ...s.case, person: { name: lang === 'es' ? 'Marisol Tafoya-Brandt' : 'June Archer-Lobato', contact: lang === 'es' ? 'mensaje de texto, 505-555-0188' : 'text message, 505-555-0188' } }); again('#sent'); } }, t('send'))),
    s.sent && h('div', { id: 'sent', class: 'sent', tabindex: -1 }, h('p', {}, t('sent', { id: s.sent.id })), h('blockquote', {}, told(s.sent, lang)), h('p', { class: 'buttons' }, h('button', { type: 'button', onclick: () => onInbox(s.sent) }, t('openInbox')))));
}

// ---- Behind the page
function behind() {
  const r = s.r, row = (a, ...b) => [h('dt', {}, a), h('dd', {}, ...b)], seen = r ? hide(s.text) : [], kinds = [...new Set(seen.filter(x => x.kind).map(x => KIND[x.kind][i()]))], list = r ? [...new Set(Object.values(r.signs).map(x => x.own).filter(Boolean))].slice(0, 8) : [];
  return h('aside', { id: 'behind', class: 'behind noprint', 'aria-labelledby': 'behind-title' }, h('h2', { id: 'behind-title' }, t('behind')), h('p', { class: 'hint' }, t('behindIntro')),
    r ? h('dl', {}, row(t('bLanguage'), `${t(r.language === 'es' ? 'bLangEs' : r.language === 'en' ? 'bLangEn' : 'bLangNo')}, ${t(innerWidth < 700 ? 'bPhone' : 'bDesk')}`),
      row(t('bRemoved'), h('p', { class: 'slip' }, seen.map(x => (x.kind ? h('mark', {}, KIND[x.kind][i()]) : x.text))), h('p', { class: 'small' }, kinds.length ? t('bRemovedSome', { x: kinds.join(', ') }) : t('bRemovedNone'))),
      row(t('bSigns'), list.length ? h('ul', { class: 'signs' }, list.map(x => h('li', {}, x))) : t('bNoSigns')), row(t('bDecision'), STATE[r.state][i()], h('p', { class: 'small' }, t('bModel'))), row(t('bKept'), t('bNothing'))) : h('p', {}, t('bWait')));
}
function allPages() {
  const groups = Object.entries(TOPICS).filter(([id]) => PAGES.some(p => p.topic === +id));
  return h('details', { class: 'all noprint' }, h('summary', {}, t('all')), groups.map(([id, name]) => [h('h3', {}, name[i()]), h('ul', {}, PAGES.filter(p => p.topic === +id).map(p => h('li', {}, out(link(p), title(p)))))]));
}
