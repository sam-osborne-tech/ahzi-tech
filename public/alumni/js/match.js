// Compares two rows, says what speaks for one person and what speaks for two, and joins rows when a rule is sure.
import { programs, starts } from './data.js';
import { countryName, plain } from './countries.js';
import { longDate } from './clean.js';

const letters = (text) => plain(text).replace(/'/g, '');
const wordsOf = (text) => letters(text).split(/[^a-z]+/).filter(Boolean);
const written = (text) => text.split(/[\s-]+/);
const sameWord = (a, b) => a === b || (a.length === 1 && b.startsWith(a)) || (b.length === 1 && a.startsWith(b));

function distance(a, b) {
  let last = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) next[j] = Math.min(last[j] + 1, next[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    last = next;
  }
  return last[b.length];
}

const some = (count, word) => `${['No', 'One', 'Two', 'Three', 'Four'][count] ?? count} ${word}${count === 1 ? '' : 's'}`;

// 3: the same name. 2: close. 0: two names.
export function relateNames(a, b) {
  if (a === b) return { level: 3, verdict: 'Same', note: 'Same name' };
  const [x, y] = [wordsOf(a), wordsOf(b)];
  if (x.join('') === y.join('')) return { level: 3, verdict: 'Same', note: letters(a) === letters(b) ? 'Same name, with and without accents' : 'Same name, with and without a hyphen' };
  if ([...x].sort().join(' ') === [...y].sort().join(' ')) return { level: 3, verdict: 'Same', note: 'Same words in another order' };
  const [short, long, longText] = x.length <= y.length ? [x, y, b] : [y, x, a];
  const left = [...long];
  const all = short.every((word) => {
    const at = left.findIndex((other) => sameWord(word, other));
    if (at < 0) return false;
    left.splice(at, 1);
    return true;
  });
  if (all && short.length >= 2) {
    const extra = written(longText).filter((word) => left.includes(wordsOf(word)[0]));
    return { level: 2, verdict: 'Similar', note: extra.length ? `One name is longer: “${extra.join(' ')}” is missing in the other` : 'One name has an initial in place of a word' };
  }
  const bare = (words) => words.map((word) => word.replace(/ova$/, ''));
  if (bare(x).join(' ') === bare(y).join(' ')) return { level: 2, verdict: 'Similar', note: 'Two forms of one family name, as in Czech' };
  const apart = distance(x.join(''), y.join(''));
  if (apart <= 3 && 1 - apart / Math.max(x.join('').length, y.join('').length) >= 0.8) return { level: 2, verdict: 'Similar', note: `Only ${some(apart, 'letter').toLowerCase()} ${apart === 1 ? 'differs' : 'differ'}` };
  return { level: 0, verdict: 'Different', note: 'Two different names' };
}

const days = (a, b) => Math.abs(new Date(a) - new Date(b)) / 864e5;
const programText = (row) => (row.program ? [programs[row.program], row.year].filter(Boolean).join(', ') : '');

export function compare(a, b) {
  const name = relateNames(a.name, b.name);
  const forOne = [];
  const forTwo = [];
  const facts = [{ field: 'Name', a: a.name, b: b.name, verdict: name.verdict, note: name.note }];
  let score = 0;
  const count = (points, note) => {
    score += points;
    (points > 0 ? forOne : forTwo).push(note);
  };
  const row = (field, x, y, same, noteSame, noteOther) => {
    const verdict = !x || !y ? 'Missing' : same ? 'Same' : 'Different';
    facts.push({ field, a: x, b: y, verdict, note: verdict === 'Same' ? noteSame : verdict === 'Different' ? noteOther : '' });
    return verdict;
  };

  const mail = row('Email', a.email, b.email, a.email === b.email, 'Same address', 'Two addresses');
  const country = row('Country', countryName[a.country] ?? '', countryName[b.country] ?? '', a.country === b.country, 'Same country', 'Two countries');
  const group = a.program && a.program === b.program && a.year === b.year && a.year !== '';
  const program = row('Program', programText(a), programText(b), group || (a.program === b.program && (!a.year || !b.year)), 'Same program', 'Two programs');
  const org = row('Organization', a.org, b.org, a.org === b.org, 'Same organization', 'Two organizations');

  if (name.level === 3) count(3, name.note);
  else if (name.level === 2) count(2, name.note);
  else count(-12, 'The names have nothing in common');
  if (mail === 'Same') count(4, 'Same email address');
  else if (mail === 'Different') count(-1, 'Two different email addresses');
  if (country === 'Same') count(1, `Same country, ${countryName[a.country]}`);
  if (group) count(3, `Same program and year, ${programText(a)}`);
  if (org === 'Same') count(2, `Same organization, ${a.org}`);

  const [first, second] = [a, b].map((x) => starts[`${x.program} ${x.year}`]);
  if (program === 'Different' && first && second) {
    if (days(first, second) <= 28) count(-6, `The two programs ran in the same weeks: ${longDate(first)} and ${longDate(second)}`);
    const [older, younger] = a.year <= b.year ? [a, b] : [b, a];
    if (younger.program === 'YLX' && younger.year - older.year >= 8) count(-6, `Young Leaders are 18 to 25 years old. The other program was ${younger.year - older.year} years earlier`);
  }

  let rule = '';
  if (mail === 'Same' && name.level >= 2) rule = 'Same email address and a matching name';
  else if (name.level === 3 && country === 'Same' && group) rule = 'Same name, country, program and year';
  else if (name.level === 3 && org === 'Same') rule = 'Same name and organization';
  const near = !rule && ((mail === 'Same' && name.level === 0) || (name.level >= 2 && country !== 'Different'));
  const hint = score >= 4 ? 'one' : score <= 0 ? 'two' : 'open';
  return { a, b, name, facts, forOne, forTwo, score, rule, near, hint };
}

// The lists do not change, so each pair of rows is compared once.
let compared;
function results(rows) {
  if (compared?.rows !== rows) compared = { rows, list: rows.flatMap((a, index) => rows.slice(index + 1).map((b) => compare(a, b)).filter((result) => result.rule || result.near)) };
  return compared.list;
}

export function findGroups(rows, { apart = new Set(), decisions = new Map() } = {}) {
  const parent = new Map(rows.map((row) => [row.key, row.key]));
  const root = (key) => {
    let at = key;
    while (parent.get(at) !== at) at = parent.get(at);
    return at;
  };
  const sure = [];
  const near = [];
  for (const result of results(rows)) {
    const { a, b } = result;
    if (result.near) near.push(result);
    else if (!apart.has(b.key) && root(a.key) !== root(b.key)) {
      parent.set(root(b.key), root(a.key));
      sure.push(result);
    }
  }
  // One question for each pair of groups, the one with the strongest evidence.
  const pairs = new Map();
  for (const result of near) {
    const ends = [root(result.a.key), root(result.b.key)];
    if (ends[0] === ends[1]) continue;
    const key = ends.sort().join('~');
    if (!pairs.has(key) || pairs.get(key).score < result.score) pairs.set(key, { ...result, key });
  }
  for (const [key, answer] of decisions) {
    const pair = pairs.get(key);
    if (pair && answer === 'same') parent.set(root(pair.b.key), root(pair.a.key));
  }
  const groups = new Map();
  for (const row of rows) {
    const key = root(row.key);
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return { groups: [...groups.values()], pairs: [...pairs.values()], sure };
}

// Marks the letters that one name has and the other has not.
export function marks(a, b) {
  const [x, y] = [[...a], [...b]];
  const base = (letter) => plain(letter) || letter;
  const table = Array.from({ length: x.length + 1 }, () => new Array(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i -= 1) for (let j = y.length - 1; j >= 0; j -= 1) table[i][j] = base(x[i]) === base(y[j]) ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  const [left, right] = [x.map(() => true), y.map(() => true)];
  for (let i = 0, j = 0; i < x.length && j < y.length;) {
    if (base(x[i]) === base(y[j])) {
      left[i] = false;
      right[j] = false;
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) i += 1;
    else j += 1;
  }
  const runs = (text, flags) => text.reduce((list, letter, index) => {
    const on = flags[index] && letter !== ' ';
    if (list.length && list.at(-1).on === on) list.at(-1).text += letter;
    else list.push({ on, text: letter });
    return list;
  }, []);
  return [runs(x, left), runs(y, right)];
}
