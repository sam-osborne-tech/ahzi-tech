// Invented legal aid offices, their rules, the matching and the path of a matter through the inbox. Everything lives in this page's memory.
import { percent } from './places.js';

export const SUBJECTS = {
  rent: ['Renting and Eviction', 'Renta y desalojo'], loan: ['Home Loans and Foreclosure', 'Hipotecas'], family: ['Divorce, Custody, Support', 'Divorcio, custodia, manutención'], safety: ['Domestic Violence', 'Violencia doméstica'],
  kin: ["Care of a Relative's Child", 'Cuidado de niños de la familia'], debt: ['Debt, Cars, Bankruptcy', 'Deudas, autos, bancarrota'], tax: ['Taxes', 'Impuestos'], work: ['Wages and Work', 'Sueldo y trabajo'],
  benefits: ['Food, Cash, Health Benefits', 'Ayuda para comida, dinero y salud'], disability: ['Disability and School', 'Discapacidad y escuela'], veterans: ['Veterans', 'Veteranos'], wills: ['Wills and Powers of Attorney', 'Testamentos y poderes'],
};
const OF_PAGE = { 375: 'loan', 249: 'loan', 781: 'safety', 372: 'kin', 350: 'family', 274: 'family', 266: 'wills', 389: 'family', 440: 'wills', 387: 'tax', 996: 'tax', 273: 'disability', 267: 'rent' };
const OF_TOPIC = { 237: 'rent', 236: 'family', 239: 'debt', 840: 'work', 838: 'benefits', 238: 'benefits', 241: 'disability', 242: 'veterans', 243: 'wills', 815: 'rent' };
export const subjectOf = page => OF_PAGE[page.id] || OF_TOPIC[page.topic] || 'rent';

// level: 1 stands up in court, 2 gives advice, 0 not offered. open: takes new matters today.
const s = (level, open = true) => ({ level, open });
export const OFFICES = [
  { id: 'cottonwood', name: 'Cottonwood Legal Office', counties: 'all', income: 200, age: 0, veterans: false, disability: false,
    subjects: { rent: s(1), loan: s(1), family: s(1), safety: s(1), kin: s(2), debt: s(1), tax: s(0), work: s(2), benefits: s(1), disability: s(2), veterans: s(2), wills: s(0) },
    clients: [['Haskel, Bob', '1971-03-03'], ['Ortega, Lucinda', '1980-07-19'], ['Prairie Fence and Gate LLC', ''], ['Whitehorse, Daniel', '1966-11-02'], ['Trujillo, Ana', '1992-01-27']] },
  { id: 'bluemesa', name: 'Blue Mesa Law Clinic', counties: ['Bernalillo', 'Sandoval', 'Santa Fe', 'Torrance', 'Valencia', 'Doña Ana'], income: 300, age: 0, veterans: false, disability: false,
    subjects: { rent: s(1), loan: s(2), family: s(1), safety: s(1), kin: s(1), debt: s(2), tax: s(1), work: s(1), benefits: s(2), disability: s(2), veterans: s(2), wills: s(0) },
    clients: [['Lucero-Baca, Maria E.', '1989-06-14'], ['Haskell, Rosemary', '1948-09-30'], ['Ames, Peter', '1977-05-05'], ['Sample Property Rental LLC', ''], ['Begay, Loretta', '1959-12-08']] },
  { id: 'yucca', name: 'Yucca Family Law Desk', counties: 'all', income: 250, age: 0, veterans: false, disability: false,
    subjects: { rent: s(0), loan: s(0), family: s(1, false), safety: s(1), kin: s(1), debt: s(0), tax: s(0), work: s(0), benefits: s(0), disability: s(0), veterans: s(0), wills: s(0) },
    clients: [['Baca, Mario L.', '1962-04-14'], ['Nez, Harrison', '1984-10-21'], ['Romero, Celia', '1990-08-08']] },
  { id: 'pinon', name: 'Piñon Elder Law Office', counties: 'all', income: 0, age: 60, veterans: false, disability: false,
    subjects: { rent: s(2), loan: s(1), family: s(2), safety: s(1), kin: s(1), debt: s(1), tax: s(2), work: s(0), benefits: s(1), disability: s(2), veterans: s(1), wills: s(1) },
    clients: [['Sample Collections Inc.', ''], ['Haskell, Robert', '1938-12-01'], ['Vigil, Teodoro', '1944-02-17']] },
  { id: 'juniper', name: 'Juniper Disability Rights Desk', counties: 'all', income: 0, age: 0, veterans: false, disability: true,
    subjects: { rent: s(2), loan: s(0), family: s(0), safety: s(0), kin: s(0), debt: s(0), tax: s(0), work: s(1), benefits: s(1), disability: s(1), veterans: s(2), wills: s(0) },
    clients: [['Chavez, Imelda', '1973-03-31'], ['Sunset Valley Schools', '']] },
];
export const byId = id => OFFICES.find(o => o.id === id);
// One special rule, switched on and off in Provider Rules: benefits matters go to one office first.
export const SPECIAL = { on: false, subject: 'benefits', office: 'juniper' };
export const REASONS = ['Conflict of Interest', 'Income or Assets', 'Outside Our Priorities', 'Problem Named Wrongly', 'No Capacity Now', 'Other'];

const inCounty = (o, c) => o.counties === 'all' || o.counties.includes(c);
/** Offices that take this subject in this county today, before any personal question. */
export const firstScan = (subject, county) => OFFICES.filter(o => o.subjects[subject].level && o.subjects[subject].open && inCounty(o, county));
/** Only the questions whose answer can change the result. */
export function needed(subject, county) {
  const list = firstScan(subject, county), q = [];
  if (list.some(o => o.income)) q.push('income');
  if (list.some(o => o.age)) q.push('age');
  if (list.some(o => o.veterans)) q.push('veteran');
  if (list.some(o => o.disability)) q.push('disability');
  return q;
}
/** Every office with yes, no or not known, and the reason. An unknown answer never removes an office. */
export function match(m) {
  const pct = m.income == null || m.people == null ? null : percent(m.income, m.people);
  return OFFICES.map(o => {
    const sub = o.subjects[m.subject], open = [], no = [];
    if (!sub.level) no.push('does not take this subject'); else if (!sub.open) no.push('has marked this subject as closed');
    if (!inCounty(o, m.county)) no.push('does not work in this county');
    if (o.income) { if (pct == null) open.push('income'); else if (pct > o.income) no.push(`income is above its limit of ${o.income} percent`); }
    if (o.age) { if (m.age == null) open.push('age'); else if (m.age < o.age) no.push(`only for people of ${o.age} and older`); }
    if (o.veterans) { if (m.veteran == null) open.push('veteran'); else if (!m.veteran) no.push('only for veterans'); }
    if (o.disability) { if (m.disability == null) open.push('disability'); else if (!m.disability) no.push('only for people with a disability'); }
    const first = SPECIAL.on && SPECIAL.subject === m.subject && SPECIAL.office === o.id;
    return { office: o, level: first ? 0 : sub.level, fits: !no.length, open, no };
  });
}

// ---- Conflict check: compares one name and birth date with an office's own list.
const NICK = { bob: 'robert', rob: 'robert', bobby: 'robert', bert: 'robert', beto: 'roberto', bill: 'william', will: 'william', billy: 'william', mike: 'michael', dan: 'daniel', danny: 'daniel', dave: 'david', jim: 'james', jimmy: 'james', joe: 'joseph', pepe: 'jose', chuy: 'jesus', lupe: 'guadalupe', nacho: 'ignacio', paco: 'francisco', pancho: 'francisco', liz: 'elizabeth', beth: 'elizabeth', kate: 'katherine', kathy: 'katherine', meg: 'margaret', peggy: 'margaret', tom: 'thomas', tony: 'anthony', rosie: 'rosemary', rose: 'rosemary', mary: 'maria' };
const clean = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter(w => w.length > 1 && !/^(?:llc|inc|co|jr|sr|the|and|de|la)$/.test(w)).map(w => NICK[w] || w).sort();
function far(a, b) {   // letters that differ
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const alike = (x, y) => x === y || far(x, y) <= (Math.max(x.length, y.length) > 5 ? 2 : 1);
export function compare(other, office) {
  if (!other.name) return [];
  const a = clean(other.name);
  return office.clients.map(([name, born]) => {
    const b = clean(name), same = a.filter(x => b.some(y => alike(x, y))).length, share = same / Math.min(a.length, b.length), day = !!born && born === other.born;
    const exact = a.join(' ') === b.join(' ');
    if (share >= .99 && same > 1 && (day || !born && !other.born)) return { name, born, level: 'close', why: exact ? 'Same name' + (day ? ' and same birth date' : '') : 'Name differs only in spelling, order or short form' + (day ? '; same birth date' : '') };
    if (share >= .99 && same > 1) return { name, born, level: 'look', why: 'Same or similar name, different birth date' };
    if (day && same) return { name, born, level: 'look', why: 'Same birth date and one name in common' };
    return null;
  }).filter(Boolean).sort((x, y) => (x.level === 'close' ? 0 : 1) - (y.level === 'close' ? 0 : 1));
}
export const OTHERS = [
  { id: 'person1', name: 'Robert J. Haskell', born: '1971-03-03', kind: ['a landlord', 'un arrendador'] }, { id: 'person2', name: 'María Elena Baca Lucero', born: '1989-06-14', kind: ['the other parent', 'la otra madre o el otro padre'] },
  { id: 'firm', name: 'Sample Property Rentals LLC', born: '', kind: ['a company', 'una empresa'] }, { id: 'none', name: '', born: '', kind: ['nobody: I am not in conflict with anyone', 'nadie: no tengo conflicto con nadie'] },
];

// ---- The inbox. States of an office: check, conflict, cleared, gone, accepted, declined.
export const MATTERS = [];
let number = 1040;
const step = (m, text) => m.log.push(text);
function send(m, tier) {
  m.tier = tier; let n = 0;
  for (const o of m.offices) if (o.level <= 1 === (tier === 1) && !o.state) { o.state = 'check'; n++; }
  if (n) step(m, `${tier === 1 ? 'First-level' : 'Second-level'} offices asked for a conflict check: ${n}.`);
  return n;
}
function onward(m) {   // nobody holds the matter: who is next?
  if (m.offices.some(o => o.state === 'check')) return;
  if (m.tier === 1 && send(m, 2)) return;
  if (!m.offices.some(o => o.state === 'cleared' || o.state === 'accepted')) { m.end = 'unmatched'; step(m, 'No office is left. The person is told about Find a Lawyer, the court self-help office and the HelpLine.'); forget(m); }
}
function forget(m) { m.story = null; m.person = null; m.other = null; m.answers = null; }
export function place(d) {
  const m = { id: 'P-' + ++number, tier: 1, holder: null, end: null, log: [], again: false, weeks: false, file: '', ...d };
  m.offices = match(d).filter(r => r.fits).map(r => ({ id: r.office.id, level: r.level, open: r.open, state: null, reason: '' }));
  MATTERS.unshift(m); step(m, 'The person agreed to share the answers.');
  if (!send(m, 1)) onward(m);
  return m;
}
export const seat = (m, id) => m.offices.find(o => o.id === id);
export function noConflict(m, id) {
  seat(m, id).state = 'cleared'; m.holder = id; m.again = false;
  for (const o of m.offices) if (o.state === 'check') o.state = 'gone';
  step(m, `${byId(id).name}: no apparent conflict. It alone now sees the whole matter.`);
}
export function conflict(m, id) { seat(m, id).state = 'conflict'; step(m, `${byId(id).name}: conflict. It learned nothing else.`); onward(m); }
export function accept(m, id, file) {
  seat(m, id).state = 'accepted'; m.file = file; m.end = 'accepted';
  step(m, `${byId(id).name} took the matter under its own file number ${file}.`); step(m, 'Story, answers and the other side were deleted. File number and a way to ask for feedback stay for two weeks.');
  m.story = null; m.other = null; m.answers = null;
}
export function decline(m, id, reason) {
  const o = seat(m, id); o.state = 'declined'; o.reason = reason; m.holder = null; m.again = true;
  step(m, `${byId(id).name} declined.${reason ? ' Reason: ' + reason + '.' : ' It gave no reason.'}`);
  for (const x of m.offices) if (x.state === 'gone') x.state = 'check';
  onward(m);
}
export function twoWeeks() {
  for (const m of MATTERS) {
    if (m.weeks) continue; m.weeks = true;
    if (m.end === 'accepted') { m.person = null; step(m, 'Two weeks later: feedback asked, then name and contact deleted. The file number stays for the count.'); }
    else if (!m.end) step(m, 'Two weeks without a decision: the Portal staff see this matter in their list and call the office.');
  }
}
// Two matters that are already in the inbox when the page opens.
place({ subject: 'family', topic: 'Child Custody & Paternity', county: 'Santa Fe', income: 1900, people: 3, age: 34, veteran: null, disability: null, court: 'later', story: 'We split up in the fall. The other parent has not brought our son back since Thanksgiving.', person: { name: 'Dolores Quintana', contact: 'text message, 505-555-0117' }, other: OTHERS[1], answers: true, lang: 'es' });
noConflict(MATTERS[0], 'cottonwood');
place({ subject: 'rent', topic: 'Tenants Rights about Evictions', county: 'Bernalillo', income: 1450, people: 2, age: 67, veteran: false, disability: null, court: 'soon', story: 'There is a hearing about my apartment on Monday. I paid the rent late because I was in the hospital.', person: { name: 'Leonard Yazzie-Cole', contact: 'phone, 505-555-0163, mornings' }, other: OTHERS[0], answers: true, lang: 'en' });
