import { programs } from './data.js';
import { listName, longDate } from './clean.js';
import { model } from './people.js';
import { el } from './dom.js';

const CONTACT = { click: 'Clicked in', message: 'Message:', event: 'Came to', missed: 'Did not come to', form: 'Sent in' };

export function showRecord(key) {
  const person = model().people.find((item) => item.key === key);
  const dialog = document.getElementById('record');
  const from = (row) => `${listName(row.list)}, row ${row.number}`;
  const value = (label, item) => {
    const note = item.proposal ? `${item.proposal.source}, ${longDate(item.proposal.dated)}. Checked, and approved by you today.` : item.row ? `${from(item.row)}.` : '';
    return el('div', { class: item.proposal ? 'new' : null }, el('dt', {}, label), el('dd', {}, el('b', {}, item.value || 'Not known'), note && el('small', {}, note)));
  };
  dialog.replaceChildren(
    el('div', { class: 'record-top' }, el('h2', { id: 'record-name', tabindex: '-1' }, person.name), el('button', { type: 'button', class: 'btn', onclick: () => dialog.close() }, 'Close')),
    person.spellings.length > 0 && el('p', { class: 'spellings' }, `Also written: ${person.spellings.join(', ')}`),
    person.alone && el('p', { class: 'keep' }, `This person ${person.alone}. Reports show the number and not the name, and the AI model never sees this record.`),
    el('dl', { class: 'values' },
      ...person.history.map((item) => el('div', {}, el('dt', {}, 'Program'), el('dd', {}, el('b', {}, `${programs[item.code]}, ${item.year}`), !item.sure && el('small', {}, 'Said by the person, not yet found in a program list.')))),
      !person.history.length && el('div', {}, el('dt', {}, 'Program'), el('dd', {}, el('b', {}, person.partner ? 'Partner organization' : 'Not in a program list yet'), person.claimed.length > 0 && el('small', {}, `The person wrote “${programs[person.claimed[0].program]}” and no year. The program team looks this up.`))),
      value('Lives in', person.values.home), value('Job Title', person.values.title), value('Organization', person.values.org), value('Field of Work', person.values.field),
      el('div', {}, el('dt', {}, 'Email'), el('dd', {}, el('b', {}, person.emails[0] ?? 'None'), person.emails.length > 1 && el('small', {}, `Earlier: ${person.emails.slice(1).join(', ')}`)))),
    el('div', { class: 'halves' },
      el('section', {}, el('h3', {}, 'Contact'), person.contacts.length ? el('ul', {}, person.contacts.slice(0, 8).map((item) => el('li', {}, el('span', {}, longDate(item.date)), ` ${CONTACT[item.kind]} ${item.subject}`))) : el('p', {}, 'None so far.')),
      el('section', {}, el('h3', {}, 'Rows Behind This Record'), el('ul', {}, person.rows.map((row) => el('li', {}, from(row)))))),
  );
  dialog.showModal();
  document.getElementById('record-name').focus();
}
