// Turns the rows of four different lists into one shape, and writes down what was changed and why.
import { lists, programs, starts } from './data.js';
import { countryCode, countryName, plain, sinceThen } from './countries.js';

const PROGRAM_WORDS = [[/young leaders|ylx/, 'YLX'], [/city gov|cgf/, 'CGF'], [/rural health|rhe/, 'RHE'], [/women in eng|wep/, 'WEP'], [/cultural heritage|che\b/, 'CHE']];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const longDate = (iso) => {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
};

const proper = (word) => word.replace(/\p{L}+/gu, (part) => part[0].toUpperCase() + part.slice(1).toLowerCase());
const shouts = (word) => word.length > 2 && word === word.toUpperCase() && word !== word.toLowerCase();

function readName(raw, fixes) {
  let text = raw.replace(/\s+/g, ' ').trim();
  if (text !== raw) fixes.push({ kind: 'Spaces removed', note: 'A space at the end was removed.' });
  if (text.includes(',')) {
    const [family, given] = text.split(',').map((part) => part.trim());
    text = `${given} ${family}`;
    fixes.push({ kind: 'Given name first', note: 'The given name now comes first, as in the other lists.' });
  }
  const written = text;
  text = text.split(' ').map((word) => (shouts(word) || word === word.toLowerCase() ? proper(word) : word)).join(' ');
  if (text !== written) fixes.push({ kind: 'Capital letters', note: 'Capital and small letters were put right.' });
  return text;
}

function readCountry(raw, fixes) {
  const code = countryCode(raw);
  if (!code) return '';
  const name = countryName[code];
  if (raw !== name) {
    const old = sinceThen[plain(raw)];
    fixes.push({ kind: 'One spelling for each country', note: `“${raw}” became ${name}${old ? `. “${raw}” was ${old}` : ''}.` });
  }
  return code;
}

function readProgram(raw, year, fixes) {
  const text = plain(raw);
  const code = PROGRAM_WORDS.find(([words]) => words.test(text))?.[1] ?? '';
  const when = year || text.match(/\b20\d\d\b/)?.[0] || '';
  const clean = code && [programs[code], when].filter(Boolean).join(', ');
  if (code && raw !== clean) fixes.push({ kind: 'One name for each program', note: `“${raw}” became ${programs[code]}${when ? `, ${when}` : ', year not given'}.` });
  return { program: code, year: when };
}

function readEmail(raw, fixes) {
  if (!raw) {
    fixes.push({ kind: 'No address', gap: true, note: 'There is no address in this row.' });
    return '';
  }
  const text = raw.replace(/\s*\(at\)\s*/i, '@').trim().toLowerCase();
  if (text !== raw) fixes.push({ kind: 'Addresses in one form', note: raw.includes('(at)') ? '“(at)” became @.' : 'Capital letters in the address were removed.' });
  return text;
}

// 10/9/2016 may be October 9 or September 10. The program calendar knows the day on which the group arrived.
function readArrival(raw, program, year, fixes) {
  const [a, b, y] = raw.split('/');
  const day = (month, date) => `${y}-${month.padStart(2, '0')}-${date.padStart(2, '0')}`;
  const planned = starts[`${program} ${year}`];
  const found = [day(a, b), day(b, a)].find((date) => date === planned) ?? '';
  if (a <= 12 && b <= 12) fixes.push({ kind: 'Dates checked with the program calendar', note: `${raw} may be ${longDate(day(a, b))} or ${longDate(day(b, a))}. The program calendar says ${longDate(found)}.` });
  else if (a > 12) fixes.push({ kind: 'Dates with the day first', note: `${raw} has the day first. It is ${longDate(found)}.` });
  return found;
}

const readers = {
  rosters([name, country, program, arrival, email], fix) {
    const { program: code, year } = readProgram(program, '', fix(2));
    return { name: readName(name, fix(0)), country: readCountry(country, fix(1)), program: code, year, date: readArrival(arrival, code, year, fix(3)), email: readEmail(email, fix(4)) };
  },
  database([given, family, country, program, year, email, title, org, field], fix) {
    const { program: code } = readProgram(program, year, fix(3));
    if (!field) fix(8).push({ kind: 'No field of work', gap: true, note: 'The field of work is empty.' });
    return { name: [given, family].filter(Boolean).join(' '), country: readCountry(country, fix(2)), program: code, year, email: readEmail(email, fix(5)), title, org, field };
  },
  signups([name, email, country, program, signed], fix) {
    const { program: code, year } = readProgram(program, '', fix(3));
    if (!code) fix(3).push({ kind: 'Program not known', gap: true, note: 'The person was not sure. The program team looks this up.' });
    return { name: readName(name, fix(0)), email: readEmail(email, fix(1)), country: readCountry(country, fix(2)), program: code, year, date: signed.slice(0, 10) };
  },
  guests([guest, org, email, event, date, status], fix) {
    return { name: readName(guest, fix(0)), org, email: readEmail(email, fix(2)), event, date, status };
  },
};

const blank = { name: '', country: '', program: '', year: '', email: '', title: '', org: '', field: '', event: '', status: '', date: '' };

export const rows = lists.flatMap((list) => list.rows.map((raw, index) => {
  const fixes = raw.map(() => []);
  const values = readers[list.id](raw, (column) => fixes[column]);
  return { ...blank, ...values, key: `${list.id}:${index + 1}`, list: list.id, number: index + 1, raw, fixes };
}));

export const readTyped = ({ name, email, country, program, year }) => {
  const fixes = [];
  const found = readProgram(program, year, fixes);
  return { ...blank, key: 'entry:1', list: 'entry', number: 1, name: readName(name, fixes), email: email ? readEmail(email, fixes) : '', country: readCountry(country, fixes), ...found };
};

export const listName = (id) => (id === 'entry' ? 'New Entry' : lists.find((list) => list.id === id).name);
