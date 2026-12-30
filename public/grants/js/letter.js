// Letters are written from the approved fields. A field in the letter is marked while somebody still works on it.
import { h, usd, date, list, months, plus, today, workday } from './kit.js';
import { staff, program, orgOf, awardOf } from './store.js';
import { titleOf, amountOf, budget, papers, share } from './detail.js';
import { spread } from './rules.js';

export const YEARS = [[12, 'one year'], [18, 'a year and a half'], [24, 'two years'], [36, 'three years']];
export const formOf = a => { const p = program(a.program); return { amount: amountOf(a), start: workday(plus(today(), 14)), months: p.type === 'support' ? 12 : 24, first: '', word: 'yes', ...(a.form || {}) }; };
export const cut = (a, amount) => { const b = budget(a).map(n => +n || 0), t = b.reduce((x, y) => x + y, 0); return amount === t ? b : share(amount, b, amount > 100000 ? 500 : 50); };

export function letterFor(a, live) {
  const p = program(a.program), g = orgOf(a), w = awardOf(a), f = w ? { amount: a.amount, start: w.start, months: w.months, first: w.first || '' } : formOf(a), m = (id, v) => live ? h`<mark id="m-${id}">${v}</mark>` : v;
  const no = a.status === 'declined' || (!w && f.word === 'no'), lines = w ? w.lines : cut(a, +f.amount || 0), names = p.lines, need = p.documents.filter(d => !papers(a)[d.id]), day = w ? w.approvedAt : a.decidedAt || today(), asked = w && a.asked || budget(a).reduce((x, y) => x + (+y || 0), 0); // after the approval the budget holds the approved lines
  const top = h`<p class="to">${date(day)}</p><p class="to">${g.contact}<br>${g.title}, ${g.kind === 'town' ? 'Town of ' : ''}${g.name}</p>`;
  const sign = h`<p>With kind regards,</p><p class="hand">${staff.june.name}</p><p>${staff.june.role}</p>`;
  if (no) {
    const s = spread(a).filter(x => x.v.length).sort((x, y) => y.mean / 5 - x.mean / 5), best = s[0], weak = s[s.length - 1];
    return h`<article class="letter" aria-label="Letter">${top}<h3>About Your Application “${titleOf(a)}”</h3><p>Dear ${g.contact},</p><p>Thank you for the work you put into this application. This time we cannot fund it. More good projects came in than ${p.name} can pay for.</p>
${best ? h`<p>The reviewers saw the strongest side in <b>${best.c.name}</b>. They would like to know more about <b>${weak.c.name}</b>: ${weak.c.ask.charAt(0).toLowerCase() + weak.c.ask.slice(1)} ${weak.v.map(v => a.scores[v.r].notes[weak.c.id]).filter(Boolean).slice(0, 1).map(t => h`One of them wrote: “${t}”`)}</p>` : ''}
${f.first ? h`<p>${m('first', f.first)}</p>` : ''}<p>You are welcome to apply again, and ${staff.theo.name} would be glad to go through the application with you before you do.</p>${sign}</article>`;
  }
  return h`<article class="letter" aria-label="Letter">${top}<h3>Award for “${titleOf(a)}”${w ? `, ${w.id}` : ''}</h3><p>Dear ${g.contact},</p><p>We are glad to tell you that ${g.kind === 'town' ? 'the Town of ' : ''}${g.name} receives ${m('amount', usd(+f.amount || 0))} from ${p.name}.${+f.amount && +f.amount < asked ? h` You asked for ${usd(asked)}. We lowered each line in the same proportion.` : ''}</p>
<table><caption class="quiet">What the money is for</caption><tbody>${names.map((n, i) => h`<tr><th scope="row">${n}</th><td>${usd(lines[i] || 0)}</td></tr>`)}</tbody></table>
<p>The work can begin on ${m('start', date(f.start))}, and should be finished within ${m('months', (YEARS.find(y => y[0] === +f.months) || YEARS[2])[1])}. Please send a short report every ${p.report === 6 ? 'six' : 'three'} months. The first one is due on ${date(months(f.start || today(), p.report || 3))}.</p>
${need.length ? h`<p>Before the first payment we need one more paper: ${list(need.map(d => d.name))}.</p>` : ''}${f.first ? h`<p>${m('first', f.first)}</p>` : ''}
<p>As soon as the agreement is signed, you can ask for payments in the portal. ${staff.theo.name} is there for your questions.</p>${sign}</article>`;
}
