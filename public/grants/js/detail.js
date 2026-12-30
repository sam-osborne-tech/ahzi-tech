// The full text of an application. What a visitor wrote is used as it is; the made-up applications get theirs here.
import { program, orgOf } from './store.js';

const NEED = {
  'vacant-homes': [
    a => `The ${a.number} homes on ${a.street} have been empty since the mill let people go. Two roofs leak, and the neighbors worry about fire. ${a.number * 9} families in ${a.place} wait for a home of this size. The school and the bus stop are a short walk away.`,
    a => `The ${a.number} homes on ${a.street} stand empty while teachers and nurses drive an hour to work in ${a.place}. The town took over the houses for unpaid taxes. The frames are sound. Heating, wiring and windows are not.`,
    a => `People pass these ${a.number} empty homes on ${a.street} every day. The police were called there eleven times last year. Repairing them costs less than building new ones, and the street gets its light back.`],
  'starter-homes': [
    a => `A small house in ${a.place} costs twice what a young family can borrow. ${a.number} homes on ${a.street} would be sold to people who rent in town today. The land is ours, and the water main is in the street.`,
    a => `${a.place} has not built a home for first-time buyers in fourteen years. We have 160 names on our list. These ${a.number} homes would go to people who earn between 70 and 100 percent of the middle income.`],
  sprinklers: [
    a => `The building on ${a.street} is from 1961 and has no sprinklers. ${a.number} apartments share two stairways. Many of the people who live there are over 70 and need more time to get out. The fire chief asked for sprinklers in both of the last two years.`,
    a => `A fire next door in the spring showed how fast smoke travels here. The ${a.number} apartments on ${a.street} have alarms, but no sprinklers. The work can be done floor by floor, and nobody has to move out.`],
  'recovery-homes': [
    a => `In ${a.place}, people who finish treatment often have nowhere calm to go. The house on ${a.street} gives ${a.number} people a room, a shared kitchen and somebody to talk to at night. The hospital two streets away supports it.`,
    a => `Last year we had to turn away 74 people. The house on ${a.street} would add ${a.number} places. A nurse visits every week, and people can stay up to a year.`],
  'buyers-credit': [
    a => `It costs more to build a home on ${a.street} than a family in ${a.place} can pay for it. The credit closes that gap for ${a.number} homes. The buyers sell to another first-time buyer when they move on.`],
  'town-plans': [
    a => `When the plan is done, ${a.place} knows which land near ${a.street} is ready for homes, how many could stand there, and what has to change in the rules. Today every builder asks the same questions and gets three answers.`,
    a => `The old rail yard at ${a.street} belongs to the town, and nobody has a plan for it. We would like to agree with the people who live there on homes, a small park and a safe way to the station. A vote at town meeting waits for this plan.`],
  'small-builders': [
    a => `We have built decks, porches and two houses. This would be our first building with more than three homes. We need drawings and a permit plan for ${a.street} before a bank will talk to us.`],
  'offices-to-homes': [
    a => `The office building on ${a.street} has been two thirds empty for four years. Before anyone spends real money we need to know if light, plumbing and stairs allow homes on each floor, and what it would cost.`],
  'mini-grants': [
    a => `When the car breaks down or hours are cut, one month of rent is missing, and that is how people lose their homes in ${a.place}. With this money we help within three days. Last winter it kept 41 families where they were.`,
    a => `Many tenants in ${a.place} go to court alone. A short talk with a lawyer before the hearing changes what happens there. We offer that talk on two evenings each month.`],
  'neighbor-centers': [
    a => `People in ${a.place} have no place to meet about the street they live on. The room is there, and it stands locked. With a coordinator and chairs for ${Math.min(80, a.number)} people it could open four evenings a week.`],
  'resident-services': [
    a => `Half of the people who live on ${a.street} do not see a doctor when they should, and many of the children go home to an empty apartment. We bring the help to the building, so nobody needs a car.`],
  'working-together': [
    a => `Three groups in ${a.place} each help people with housing, and each asks them for the same papers. We would like to share one front desk, one van and one list, with the consent of the people on it.`],
  sponsorships: [a => `Once a year we bring tenants, owners, banks and the town of ${a.place} into one room for a day. Last year 240 people came. Your support pays for the room, the interpreters and lunch.`],
  'summer-jobs': [a => `Young people between 15 and 19 care for the yards, paint halls and learn from the people who keep the buildings running. They are paid each week, and several found their first steady job that way.`],
  'tenant-partners': [a => `We speak with the tenant, the owner and the court before a home is lost. In four out of five cases people can stay.`]
};
const LEAD = [
  a => `${a.contact}. The town ran two similar projects, both finished on time.`,
  a => `${a.contact}, with a site manager who finished a project like this last year.`,
  a => `${a.contact}, together with one colleague from the finance office.`];

export const facts = a => { const g = orgOf(a); return { ...a, place: g.place, contact: g.contact, kind: g.kind }; };
export function answers(a) {
  const p = program(a.program); if (a.answers) return a.answers;
  const f = facts(a), n = NEED[a.program] || Object.values(NEED)[0], out = {};
  p.questions.forEach(q => {
    out[q.id] = q.id === 'title' ? a.title : q.id === 'where' ? `${a.house} ${a.street}, ${f.place}` : q.id === 'homes' ? a.number : q.id === 'need' ? n[a.tone % n.length](f) : q.id === 'lead' ? (f.kind === 'town' ? LEAD[a.tone] : LEAD[1 + a.tone % 2])(f) : q.options ? q.options[(a.house + a.tone) % q.options.length] : '';
  });
  return out;
}
const SPLIT = { building: [0.8, 0.09, 0.04, 0.07], planning: [0.68, 0.14, 0.11, 0.07], support: [0.62, 0.2, 0.1, 0.08] };
// Shares an amount over the lines of a program without losing a dollar
export function share(total, parts, step = 500) {
  const sum = parts.reduce((x, y) => x + y, 0) || 1, l = parts.map(s => Math.floor(total * s / sum / step) * step); l[0] += total - l.reduce((x, y) => x + y, 0); return l;
}
export function budget(a) {
  if (a.budget) return a.budget;
  const p = program(a.program); return share(a.amount, SPLIT[p.type] || p.lines.map(() => 1), a.amount > 100000 ? 500 : 50);
}
export const ownMoney = a => a.own != null ? a.own : (p => p.share ? Math.ceil(a.amount * (p.share + 1 + a.tone) / 100 / 500) * 500 : 0)(program(a.program));
export function papers(a) {
  const p = program(a.program), out = {};
  p.documents.forEach(d => {
    const mine = a.docs && a.docs[d.id];
    if (mine) out[d.id] = mine;
    else if (!a.mine && a.status !== 'draft' && !(a.missing || []).includes(d.id)) out[d.id] = { name: d.sample, sample: d.sample, at: a.sentAt, v: 1, by: orgOf(a).contact };
  });
  return out;
}
export const titleOf = a => (a.answers && a.answers.title && String(a.answers.title).trim()) || a.title || 'A New Project';
export const amountOf = a => a.budget ? a.budget.reduce((x, y) => x + (+y || 0), 0) : a.amount;
