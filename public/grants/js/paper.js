// The papers and bills of the example grants. They open as pages that every reader can read, not as pictures.
import { h, usd, date, plus, today, safe, workday } from './kit.js';
import { S, program, app, award, appOf, orgOf, pay } from './store.js';
import { answers, budget, titleOf, ownMoney, share } from './detail.js';

const full = g => (g.kind === 'town' ? 'the Town of ' : '') + g.name, cap = s => s[0].toUpperCase() + s.slice(1);
const WORK = { sprinklers: ['Pipes and sprinkler heads', 'Pump and tank', 'Ceilings opened and closed again', 'Test with the fire department'], building: ['Roofs and gutters', 'Heating, wiring and plumbing', 'Windows and doors', 'Kitchens, baths and paint'] };
const sums = (names, amounts, last) => h`<table><tbody>${names.map((n, i) => h`<tr><th scope="row">${n}</th><td>${usd(amounts[i])}</td></tr>`)}<tr class="sumrow"><th scope="row">${last}</th><td>${usd(amounts.reduce((x, y) => x + y, 0))}</td></tr></tbody></table>`;
const map = street => safe(`<svg class="map" viewBox="0 0 640 380" role="img" aria-label="Map of the area. The site lies between ${String(street).replace(/[&<>"]/g, '')} and the river. The station is five minutes away on foot."><path fill="#e7f0ea" d="M0 0h640v380H0z"/><path fill="#8fc1ab" d="M0 300c90-34 170 20 270-6s180-70 370-30v116H0z"/><path fill="none" stroke="#fff" stroke-width="20" d="M-10 196 650 128M150-10l44 330M430-10l40 300M-10 70l660-34"/><path fill="#b9d1c5" d="M20 92h104v78L26 180zM186 82h92v78l-86 9zM300 76h110v72l-104 11zM474 64h146v60l-138 14zM30 210l114-12 10 72-120 20z"/><path fill="#ffcf4d" stroke="#0b2a21" stroke-width="4" d="m212 190 218-23 11 78-150 44-70-8z"/><path fill="#0b2a21" d="M560 176h34v34h-34z"/><g font-family="Mona Sans,sans-serif" font-size="19" font-weight="700" fill="#0b2a21"><text x="252" y="232">The site</text><text x="526" y="236">Station</text><text x="52" y="348">River</text></g></svg>`);

export function paper(a, id) {
  const p = program(a.program), d = p.documents.find(k => k.id === id), g = orgOf(a), x = answers(a), b = budget(a).map(n => +n || 0), day = date(workday(plus((a.sentAt || today()).slice(0, 10), -17), -1)), title = titleOf(a), at = x.where || g.place, what = (d && d.sample || '').replace('.pdf', '');
  const body = {
    'site-control': h`<p class="to">${day}</p><p>The owner of ${at} agrees that ${full(g)} may plan and do the work for “${title}” on this site. The agreement holds for three years. It is written in the land records, book 4127, page 88.</p><p class="hand">Ruth Ellery</p><p>For the owner</p>`,
    estimate: h`<p class="to">Two Ladders Builders, ${day}</p><p>Estimate 2216 for “${title}”, ${at}.</p>${sums(WORK[p.id] || WORK.building, share(b[0] || 0, [3, 4, 2, 3], 100), 'Together')}<p>These prices hold for six months.</p><p class="hand">Dominic Vail</p>`,
    'board-vote': h`<p class="to">${day}</p><p>The ${g.kind === 'town' ? 'select board' : 'board'} of ${g.name} met on this day and voted 5 to 1 to support “${title}”.${p.share ? ` ${cap(full(g))} adds ${usd(ownMoney(a))} of its own.` : ''} ${g.contact} may sign the papers.</p><p class="hand">Lucia Ferro</p><p>Chair of the board</p>`,
    'town-letter': h`<p class="to">${day}</p><p>${cap(full(g))} supports “${title}”. The planning office gives its maps, its data and one day of work each week until the plan is done. The meetings with residents take place in the town hall.</p><p class="hand">Lucia Ferro</p><p>For ${full(g)}</p>`,
    'area-map': h`<p>${title}, ${at}</p>${map(a.street || at)}`,
    'support-letter': h`<p class="to">${day}</p><p>We have worked with ${g.name} for six years. “${title}” is needed here, and we will send people to it, lend our rooms and tell you honestly how it goes.</p><p class="hand">Owen Tasker</p><p>Neighborhood library</p>`,
    'board-list': h`<table><tbody>${[['Lucia Ferro', 'Chair'], ['Owen Tasker', 'Treasurer'], ['Ruth Ellery', 'Secretary'], ['Dominic Vail', 'Member, tenant'], [g.contact, g.title]].map(r => h`<tr><th scope="row">${r[0]}</th><td>${r[1]}</td></tr>`)}</tbody></table>`
  }[what] || h`<p>${title}</p>`;
  return page(d ? d.name : 'Paper', body);
}

const BILLS = {
  building: [['Two Ladders Builders', ['Carpentry and roof work', 'Material', 'Old parts taken away']], ['Linden Street Design', ['Drawings', 'Permit papers']], ['Careful Eye Inspections', ['Wiring and plumbing looked at', 'Last visit before people move in']], [null, ['Hours of the project office']]],
  planning: [['Open Map Planning', ['Hours of the planner', 'Travel']], ['Round Table Meetings', ['Two meetings with residents', 'Interpreters']], ['Paper Street Maps', ['Maps', 'Data']], [null, ['Hours of the project office']]],
  support: [[null, ['Hours of the coordinator', 'Hours of the helpers']], ['Corner Print Shop', ['Forms', 'Posters']], ['Library on Main Street', ['Rooms, eight evenings']], [null, ['Hours of the project office']]]
};
export function bill(x) {
  const w = award(x.award), a = appOf(w), p = program(a.program), g = orgOf(a), [who, what] = (BILLS[p.type] || BILLS.support)[x.line] || BILLS.support[0], total = x.bill || x.amount || 0, n = what.length;
  return page(`Bill ${x.invoice}`, h`<p class="to">${who || g.name}</p><p>To ${full(g)}, for “${titleOf(a)}”</p>${sums(what, n > 1 ? share(total, n > 2 ? [6, 4, 1] : [5, 1], 50) : [total], 'To pay')}<p>Please pay within 30 days. Thank you.</p>`, x.id ? h`<p class="compare">${x.id} asks for <b>${usd(x.amount)}</b> from this bill.</p>` : '');
}
const page = (title, body, top) => h`<div class="paper doc"><div class="row apart"><h2 id="sheet-title">${title}</h2><button type="button" class="soft" data-do="close">Close</button></div>${top || ''}<article class="letter">${body}</article><p>A made-up paper for this demonstration.</p></div>`;

export function look([kind, id]) {
  if (kind === 'bill') { const x = pay(id); if (x) return bill(x); const q = (S.ask || {})[id]; return bill({ award: id, line: q.line, invoice: q.invoice, bill: q.paper.total }); }
  return paper(app(kind), id);
}
