// Builds one record for each person from the joined rows, and checks the proposed values.
import { activity, answers, programs } from './data.js';
import { countryName, plain } from './countries.js';
import { longDate, rows } from './clean.js';
import { findGroups } from './match.js';
import { leftAlone, proposals } from './sources.js';

export const TODAY = '2026-12-15';
const YEAR_AGO = '2025-12-15';
const PARTNERS = ['Harbor Foundation'];
const ORDER = ['database', 'signups', 'rosters', 'guests'];
export const FIELDS = ['Agriculture', 'Arts and Heritage', 'Business', 'City Government', 'Education', 'Engineering', 'Journalism', 'Law and Justice', 'Public Health'];
export const OUTCOMES = ['Uses new skills at work', 'Started a project of their own', 'In touch with partners in the U.S.', 'Has a larger role than before'];

const accents = (text) => [...text.normalize('NFD')].filter((letter) => /\p{M}/u.test(letter)).length + (text.match(/[łŁđı]/g)?.length ?? 0);
const fullest = (names) => [...names].sort((a, b) => b.split(/[\s-]+/).length - a.split(/[\s-]+/).length || accents(b) - accents(a) || b.split('-').length - a.split('-').length)[0];

function build(group, approved) {
  const ordered = [...group].sort((a, b) => ORDER.indexOf(a.list) - ORDER.indexOf(b.list));
  const names = [...new Set(ordered.map((row) => row.name))];
  const first = (key) => ordered.find((row) => row[key]);
  const official = ordered.filter((row) => (row.list === 'rosters' || row.list === 'database') && row.program);
  const said = ordered.filter((row) => row.list === 'signups' && row.program);
  const taken = (official.length ? official : said.filter((row) => row.year)).map((row) => ({ code: row.program, year: row.year, sure: official.length > 0 }));
  const history = [...new Map(taken.map((item) => [`${item.code} ${item.year}`, item])).values()].sort((a, b) => a.year - b.year);
  const emails = [...new Set(['signups', 'guests', 'database', 'rosters'].flatMap((list) => group.filter((row) => row.list === list && row.email).map((row) => row.email)))];
  const country = (official[0] ?? first('country'))?.country ?? '';
  const values = {};
  for (const column of ['title', 'org', 'field']) {
    const row = first(column);
    values[column] = row ? { value: row[column], row } : { value: '' };
  }
  values.home = { value: countryName[country] ?? '', row: official[0] ?? first('country') };
  for (const item of approved.filter((entry) => emails.includes(entry.email))) values[item.column] = { value: item.value, proposal: item };
  const contacts = [
    ...activity.filter(([email]) => emails.includes(email)).map(([, date, kind, subject]) => ({ date, kind, subject })),
    ...group.filter((row) => row.list === 'guests').map((row) => ({ date: row.date, kind: row.status === 'Attended' ? 'event' : 'missed', subject: row.event })),
    ...group.filter((row) => row.list === 'signups').map((row) => ({ date: row.date, kind: 'form', subject: 'Newsletter Sign-Up' })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const name = fullest(names);
  const partner = group.some((row) => PARTNERS.includes(row.org));
  return {
    key: [...group].map((row) => row.key).sort()[0], name, spellings: names.filter((other) => other !== name), rows: ordered, history, emails, country, values, contacts, partner,
    claimed: history.length ? [] : said,
    recent: contacts.filter((item) => item.date > YEAR_AGO && item.kind !== 'missed'),
    answer: answers.find(([email]) => emails.includes(email))?.slice(1) ?? null,
    alone: leftAlone.find((item) => emails.includes(item.email))?.reason ?? '',
  };
}

export const state = { decisions: new Map(), apart: new Set(), enrich: new Map() };

export function model() {
  const { groups, pairs, sure } = findGroups(rows, state);
  const approved = proposals.filter((item) => state.enrich.get(item.id) === 'approved');
  const people = groups.map((group) => build(group, approved)).sort((a, b) => plain(a.name).localeCompare(plain(b.name)));
  const waiting = pairs.filter((pair) => !state.decisions.has(pair.key));
  return { people, pairs, sure, waiting };
}

export const personOf = (people, email) => people.find((person) => person.emails.includes(email));

const years = (from, to) => (new Date(to) - new Date(from)) / 31557600000;

// The checks that run before a person sees a proposal.
export function check(proposal, person) {
  const text = plain(proposal.text);
  const names = plain(person.name).split(/[^a-z]+/).filter((word) => word.length > 1);
  const group = person.history.some(({ code }) => text.includes(plain(programs[code])) || plain(proposal.source).includes(plain(programs[code])));
  const place = text.includes(plain(countryName[person.country]));
  const age = years(proposal.dated, TODAY);
  return [
    { label: 'The quote is in the source, word for word', ok: text.includes(plain(proposal.quote)), stop: true, bad: 'The quote is not in the source. The model made it up' },
    { label: 'The source is about this person: name, and program or country', ok: names.filter((word) => text.includes(word)).length >= 2 && (group || place || proposal.kind === 'person'), stop: true, bad: 'The name agrees, but no program and no country. This may be another person' },
    { label: 'The source is less than two years old', ok: age < 2, stop: false, bad: `The source is from ${longDate(proposal.dated)}. The person has to confirm` },
  ];
}
