// Everything that happened, with person and time. Nobody can change it, only add to it.
import { h, when, csv, keep, many } from './kit.js';
import { S } from './store.js';

let seat = '', shown = 40;
const SEATS = ['Applicant', 'Program Manager', 'Reviewer', 'Approver', 'Recipient', 'Finance', 'Administrator', 'Board'];
const line = (l, bare) => h`<li><span class="t">${when(l.at)}</span><span><strong>${l.who}</strong> ${l.what[0].toLowerCase() + l.what.slice(1)}</span>${bare === true ? '' : h`<span class="o">${l.on}</span>`}</li>`;
export const trail = ids => { const l = S.log.filter(x => ids.includes(x.on)); return l.length ? h`<ol class="trail">${l.slice(0, 12).map(x => line(x, l.every(y => y.on === x.on)))}</ol>` : h`<p>Nothing has happened here in the last weeks.</p>`; };

export default {
  view() {
    const l = S.log.filter(x => !seat || x.seat === seat);
    return { title: 'Everything That Happened', tone: 'white', html: h`
<section class="band mist headline"><h1>Everything That Happened</h1><p class="lead">Every step is written down with the person and the time. Nobody can change a line, not even the administrator.</p>
<form class="row filter" data-do="none"><label for="seat">Show</label><span class="drop"><select id="seat" data-pick="seat"><option value="">every seat</option>${SEATS.map(s => h`<option${s === seat ? h` selected` : ''}>${s}</option>`)}</select></span><button type="button" class="soft" data-do="csv">Download This List</button></form></section>
<section class="band white"><p class="quiet" role="status">${many(l.length, 'step')}</p><ol class="trail long">${l.slice(0, shown).map(x => line(x))}</ol>${l.length > shown ? h`<p class="gap"><button type="button" class="soft" data-do="more">Show ${Math.min(40, l.length - shown)} More</button></p>` : ''}</section>` };
  },
  on: {
    none() { return { skip: true }; },
    seat({ el }) { seat = el.value; shown = 40; },
    more() { shown += 40; },
    csv() { const l = S.log.filter(x => !seat || x.seat === seat); keep('everything-that-happened.csv', csv([['Time', 'Person', 'Seat', 'Number', 'What Happened', 'Before', 'After'], ...l.map(x => [x.at.replace('T', ' '), x.who, x.seat, x.on, x.what, x.was ?? '', x.is ?? ''])])); return { say: 'The list is in your downloads.' }; }
  }
};
