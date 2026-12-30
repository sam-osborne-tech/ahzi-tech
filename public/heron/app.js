/* The page. rules.js says who decides and who may look, search.js finds the answer, and this file draws both. */
(function (D, R, S) {
  'use strict';

  const STATE = 'ahzi-staff-support', WHO = 'ahzi-staff-support-who';
  const $ = id => document.getElementById(id);
  const wide = matchMedia('(min-width: 60rem)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const main = $('main');

  /* ---------- Elements ---------- */

  const AS_PROPERTY = new Set(['value', 'checked', 'selected', 'disabled', 'hidden', 'open', 'tabIndex']);

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (AS_PROPERTY.has(k)) el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kept(kids));
    return el;
  }
  const kept = kids => [kids || []].flat(4).filter(k => k != null && k !== false && k !== '');
  const put = (id, kids) => $(id).replaceChildren(...kept(kids));
  const styled = (el, values) => { for (const [k, v] of Object.entries(values)) el.style.setProperty(k, v); return el; };

  const button = (text, kind, onclick, more) => h('button', { type: 'button', class: `btn ${kind}`, onclick, ...more }, text);
  const link = (text, href, kind) => h('a', { class: `btn ${kind}`, href }, text);

  /* ---------- Words ---------- */

  const format = options => { const f = new Intl.DateTimeFormat('en-US', options); return t => f.format(t).replace(/\s/g, '\u00a0'); };
  const shortDay = format({ month: 'short', day: 'numeric' });
  const weekDay = format({ weekday: 'short', month: 'short', day: 'numeric' });
  const fullDay = format({ weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const clock = format({ hour: 'numeric', minute: '2-digit' });
  const stamp = t => `${weekDay(t)}, ${clock(t)}`;
  const fromIso = text => { const [y, m, d] = text.split('-').map(Number); return new Date(y, m - 1, d); };

  const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
  const word = n => NUMBERS[n] || String(n);
  const small = n => word(n).toLowerCase();
  const days = n => `${n} working ${n === 1 ? 'day' : 'days'}`;
  const money = n => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })}`;
  const list = (names, last = 'and') => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${last} ${names[names.length - 1]}`;
  const sentence = text => text[0].toUpperCase() + text.slice(1).toLowerCase();

  // "$2,500" becomes 2500. Anything that is not a number becomes no answer.
  function toNumber(text) {
    const n = Number(text.replace(/[$,\s]/g, ''));
    return text.trim() === '' || Number.isNaN(n) ? '' : n;
  }

  const name = id => D.people[id].name;
  const unitOf = id => D.units[D.people[id].unit];
  const listName = id => state.lists[id].name;

  const spans = {
    span(a, b) {
      const x = fromIso(a), y = fromIso(b);
      if (a === b) return shortDay(x);
      return x.getMonth() === y.getMonth() ? `${shortDay(x)} to ${y.getDate()}` : `${shortDay(x)} to ${shortDay(y)}`;
    },
    dayCount(a, b) {
      const before = fromIso(a);
      before.setDate(before.getDate() - 1);
      const n = R.workdays(before, fromIso(b));
      return [String(n), n === 1 ? 'day' : 'days'];
    }
  };

  // An answer as people read it.
  function shown(f, v) {
    if (v === '' || v == null) return 'No answer';
    if (f.type === 'money') return money(v);
    if (f.type === 'number') return `${v} ${Number(v) === 1 ? f.unit[0] : f.unit[1]}`;
    if (f.type === 'date') return fullDay(fromIso(v));
    return v;
  }

  const titleOf = r => R.form(r.form).title(r.answers, spans);

  // The one number of a request, and its unit: ["$1,240"] or ["4", "hours"].
  function figureOf(r) {
    const f = R.form(r.form);
    if (!f.figure) return null;
    if (typeof f.figure === 'function') return f.figure(r.answers, spans);
    const x = R.field(f, f.figure), v = r.answers[f.figure];
    return x.type === 'money' ? [money(v)] : [String(v), Number(v) === 1 ? x.unit[0] : x.unit[1]];
  }

  const wordsOf = r => R.form(r.form).words || { yes: 'Approve', did: 'approved it', done: 'Approved' };

  const the = x => `the ${x.short.toLowerCase()}`;
  const chosen = (x, answer) => (x.says && x.says[answer]) || `${the(x)} is ${answer}`;

  // When a step is needed: "if the cost is above $2,500".
  function condition(f, step) {
    const w = step.when;
    if (w.field === 'unit') return `if the request comes from ${D.units[w.is]}`;
    const x = R.field(f, w.field);
    return 'above' in w ? `if ${the(x)} is above ${shown(x, w.above)}` : `if ${chosen(x, w.is)}`;
  }

  // Why a step is taken.
  function reason(f, step, answers) {
    const w = step.when;
    if (!w) return step.why || 'Every request of this kind takes this step.';
    if (w.field === 'unit') return `Because the request comes from ${D.units[w.is]}.`;
    const x = R.field(f, w.field);
    return 'above' in w ? `Because ${the(x)}, ${shown(x, answers[x.id])}, is above ${shown(x, w.above)}.` : `Because ${chosen(x, w.is)}.`;
  }

  // The steps of a form in one sentence.
  const describe = (f, steps) => `${steps.map((s, i) => `${i ? 'then ' : ''}${listName(s.list)}`
    + `${s.need > 1 ? ` (${small(s.need)} of ${small(state.lists[s.list].group.length)})` : ''}${s.when ? ` ${condition(f, s)}` : ''}`).join(', ')}.`;

  /* ---------- What is kept in the browser ---------- */

  const memory = {};
  const stores = { [STATE]: 'localStorage', [WHO]: 'sessionStorage' };

  function keep(key, value) {
    memory[key] = value;
    try { window[stores[key]].setItem(key, value); } catch { /* The browser keeps nothing: this tab still works. */ }
  }
  function recall(key) {
    try { return window[stores[key]].getItem(key) || memory[key] || null; } catch { return memory[key] || null; }
  }

  let state = null, me = null;

  function load() {
    try { state = JSON.parse(recall(STATE)); } catch { state = null; }
    const now = Date.now();
    if (!state || state.v !== R.VERSION) state = R.firstDay(now);
    else R.tick(state, now);
    me = D.people[recall(WHO)] ? recall(WHO) : null;
    save();
  }
  const save = () => keep(STATE, JSON.stringify(state));

  const request = id => state.requests.find(r => r.id === Number(id));
  const isAdmin = who => Boolean(D.people[who].admin);
  const isApprover = who => R.waitsFor(state, who).length > 0 || Object.values(state.lists).some(l => l.group ? l.group.includes(who)
    : (l.units ? Object.values(l.units) : [l]).some(s => s.who === who || s.backup === who));
  const home = who => isAdmin(who) ? '#/overview' : isApprover(who) ? '#/queue' : '#/mine';
  const openQuestions = () => state.questions.filter(q => q.status === 'open');

  /* ---------- What the page remembers until the next click ---------- */

  let asking = null;       // { id, what } while a reason is being written
  let flash = null;        // { id, text } the result of the last click
  let allViews = false;    // the history also shows who opened the request
  let drafts = {};         // answers typed into a form that is not sent yet
  let trials = {};         // the amounts an administrator tries out

  let sayTimer = 0;
  function say(text) {
    clearTimeout(sayTimer);
    $('said').textContent = '';
    sayTimer = setTimeout(() => { $('said').textContent = text; }, 60);
  }

  function go(hash) {
    if (location.hash === hash) draw({ focus: true });
    else location.hash = hash;
  }
  function become(who, hash) {
    me = who;
    keep(WHO, who);
    asking = flash = null;
    go(hash || home(who));
  }
  // After a click that changed something: save, draw again, say what happened.
  function changed(text, id) {
    save();
    asking = null;
    flash = { id, text };
    draw({ result: true });
    if (!$('flash')) say(text);
  }

  /* ---------- Parts that several pages use ---------- */

  const twoLines = (top, right, under, below) => [
    h('span', { class: 'first' }, h('strong', null, top), right && h('b', null, right)),
    (under || below) && h('span', { class: 'second' }, h('span', null, under), below && h('span', null, below))
  ];
  const row = ({ href, on, top, right, under, below }) =>
    h('li', null, h('a', { class: 'row', href, 'aria-current': on ? 'true' : null }, twoLines(top, right, under, below)));
  const rows = (items, label) => h('ol', { class: 'rows', 'aria-label': label }, items);
  const h1 = text => h('h1', { id: 'title', tabIndex: -1 }, text);
  const h2 = (text, more) => h('h2', { id: 'plane-title', tabIndex: -1, ...more }, text);
  const minor = (text, id) => h('h2', { class: 'minor', id }, text);
  const flashLine = id => flash && flash.id === id && h('p', { class: 'flash', id: 'flash', tabIndex: -1 }, flash.text);
  const actAs = (who, hash, text) => button(text || `Act as ${name(who)}`, 'main', () => become(who, hash));
  // The dark band: what a visitor can try next. It belongs to the demonstration, not to the system.
  const band = (text, ...buttons) => [h('p', null, text), h('div', { class: 'acts' }, buttons)];
  const empty = (title, text) => ({ tone: 'mist', head: [h2(title), h('p', { class: 'where' }, text)] });

  function shortWait(r) {
    const s = R.now(r), n = R.workdays(s.began, Date.now());
    return `${n === 0 ? 'Today' : n === 1 ? '1 day' : `${n} days`}${n >= s.remind ? ', late' : ''}`;
  }

  function standing(r) {
    if (r.status === 'approved') return wordsOf(r).done;
    if (r.status === 'declined') return 'Declined';
    if (r.status === 'taken') return 'Taken Back';
    if (r.status === 'back') return r.by === me ? 'Sent Back to You' : 'Sent Back';
    return 'In Progress';
  }
  const TONES = { waiting: 'indigo', approved: 'marsh', declined: 'clay', back: 'clay', taken: 'mist' };
  const closed = r => ['approved', 'declined', 'taken'].includes(r.status);

  /* ---------- The route of a request that was sent: a band of solid steps ---------- */

  function stepWords(r, s, i) {
    const f = R.form(r.form), lst = state.lists[s.list];
    const who = s.state === 'next' ? R.deciders(state, s, r.by) : s;
    const out = { why: reason(f, s, r.answers), when: '' };

    if (lst.group) {
      const yes = s.votes.filter(v => v.what === 'yes').length;
      out.who = lst.name;
      out.line = s.state === 'done' ? `${word(s.need)} of ${small(who.people.length)} approved`
        : s.state === 'back' ? 'Sent back'
        : s.state === 'stop' && r.status === 'declined' ? 'Declined'
        : closed(r) ? 'No decision needed'
        : yes ? `${word(yes)} of ${small(s.need)} approvals so far`
        : `${word(who.need)} of ${small(who.people.length)} have to approve`;
      out.members = who.people.map(p => {
        const v = s.votes.find(x => x.by === p);
        return { who: name(p), what: v && v.what, at: v && v.at,
          line: v ? `${v.what === 'yes' ? 'Approved' : 'Declined'}${v.instead ? ` for ${name(v.instead)}` : ''}`
            : s.state === 'now' ? 'Can decide now' : s.state === 'next' && !closed(r) ? 'Gets it later' : 'Not needed' };
      });
      return out;
    }

    const vote = s.votes[s.votes.length - 1];
    const instead = vote && vote.instead ? ` for ${name(vote.instead)}` : '';
    out.who = vote ? name(vote.by) : list(who.people.map(name), 'or');
    if (s.state === 'done') { out.line = `${sentence(wordsOf(r).done)}${instead}`; out.when = stamp(vote.at); }
    else if (s.state === 'now') { out.line = who.people.length > 1 ? 'Either one can decide now' : 'Has it now'; out.when = `Since ${stamp(s.began)}`; }
    else if (s.state === 'back') { out.line = 'Sent it back'; out.when = stamp(s.ended); }
    else if (vote) { out.line = `Declined${instead}`; out.when = stamp(vote.at); }
    else out.line = closed(r) ? 'No decision needed' : i === r.at + 1 ? 'Gets it next' : 'Gets it later';
    return out;
  }

  function routeBand(r) {
    const last = r.log.filter(e => !isView(e)).pop().at, fresh = flash && flash.id === r.id;
    return h('ol', { class: fresh ? 'route fresh' : 'route', 'aria-label': 'Who decides' }, r.route.map((s, i) => {
      const w = stepWords(r, s, i);
      return h('li', { class: 'step', 'data-state': r.status === 'taken' && s.state === 'stop' ? 'next' : s.state, 'data-group': Boolean(w.members),
        'data-just': s.ended === last ? 'ended' : s.state === 'now' && s.began === last ? 'began' : null },
        h('strong', null, w.who), h('span', { class: 'line' }, w.line), w.when && h('span', { class: 'when' }, w.when),
        h('span', { class: 'why' }, w.why),
        w.members && h('ul', { class: 'members' }, w.members.map(m => h('li', { 'data-vote': m.what || null, 'data-just': m.at === last ? 'ended' : null },
          h('b', null, m.who), h('span', null, m.line), m.at && h('span', { class: 'when' }, stamp(m.at))))));
    }));
  }

  /* ---------- The route a request would take: one step under the other ---------- */

  // A step that is not needed stays dark and says when it is. before: the steps that were needed a moment ago.
  function routeStack(f, steps, answers, by, before) {
    const taken = [];
    const items = steps.map(s => {
      const on = R.applies(s, answers, by), d = R.deciders(state, s, by), group = Boolean(state.lists[s.list].group);
      const who = group ? listName(s.list) : name(d.people[0]);
      const key = `${s.list} ${JSON.stringify(s.when || '')}`;
      if (on) taken.push({ key, who });
      const job = group ? `${word(d.need)} of ${small(d.people.length)} have to approve: ${list(d.people.map(name))}.` : `${D.people[d.people[0]].job}.`;
      return h('li', { class: !on ? 'stop-by off' : before && !before.includes(key) ? 'stop-by new' : 'stop-by' },
        h('span', { class: 'order' }, !on ? `Only ${condition(f, s)}` : taken.length === 1 ? 'First' : 'Then'),
        h('strong', null, who),
        h('span', { class: 'line' }, `${job}${on ? ` ${reason(f, s, answers)}` : ''}`),
        Object.entries(d.stands).map(([other, own]) =>
          h('span', { class: 'line' }, `${name(own)} cannot decide on ${by === me ? 'your' : 'the'} own request, so ${name(other)} does.`)));
    });
    return { el: h('ol', { class: 'stack' }, items), keys: taken.map(t => t.key), names: taken.map(t => t.who) };
  }

  const exampleOf = f => R.settleDates(f.id, Object.fromEntries(f.fields.map(x => [x.id, x.example])), Date.now());

  /* ---------- One request ---------- */

  const DID = {
    sent: () => 'sent the request.',
    yes: r => `${wordsOf(r).did}.`,
    no: () => 'declined it.',
    back: () => 'sent it back.',
    taken: () => 'took it back.',
    opened: () => 'opened it.',
    refused: () => 'tried to open it and was refused.'
  };

  function historyLine(r, e) {
    const f = R.form(r.form), extra = [];
    let text;
    if (e.what === 'reminded') text = `${list(e.mail.map(name))} got a reminder by email.`;
    else if (e.what === 'joined') text = `${name(e.instead)} did not answer for ${days(e.days)}, so ${name(e.by)}, the backup, got it too.`;
    else if (e.what === 'handed') text = `${name(e.by)} handed it to ${name(e.to)}.`;
    else if (e.what === 'moved') text = `${name(e.by)} gave it to ${name(e.to)} in place of ${name(e.instead)}.`;
    else if (e.what === 'again') {
      const fields = e.changed.map(id => `“${R.field(f, id).label}”`);
      text = `${name(e.by)} ${fields.length ? `changed ${list(fields)}${fields.length > 1 ? ',' : ''} and ` : ''}sent it again.`;
    }
    else text = `${name(e.by)} ${DID[e.what](r)}${e.instead ? ` ${name(e.by)} decided for ${name(e.instead)}.` : ''}`;
    if (e.count && e.count[0] < e.count[1]) extra.push(`${word(e.count[0])} of ${small(e.count[1])} approvals.`);
    for (const c of e.restart || []) {
      const x = R.field(f, c.id);
      extra.push(`${shown(x, c.from)} became ${shown(x, c.to)}. This answer steers the route, so the route started again.`);
    }
    if (e.closed) extra.push(`The request is closed: ${sentence(standing(r))}.`);
    if (e.mail && !['reminded', 'joined'].includes(e.what)) extra.push(`Notice by email to ${list(e.mail.map(name))}.`);
    if (e.copy) extra.push(`Copy to ${list(e.copy.map(name))}.`);
    return { text, note: e.note, extra: extra.join(' ') };
  }

  const isView = e => e.what === 'opened' || e.what === 'refused';

  // A try that was refused is always shown. Who opened the request is shown on demand.
  function history(r) {
    return h('div', { class: 'history' },
      h('ol', null, r.log.filter(e => allViews || e.what !== 'opened').map(e => {
        const w = historyLine(r, e);
        return h('li', { class: e.what }, h('time', { datetime: new Date(e.at).toISOString() }, stamp(e.at)),
          h('div', null, h('p', null, w.text), w.note && h('blockquote', null, w.note), w.extra && h('p', { class: 'extra' }, w.extra)));
      })),
      h('label', { class: 'switch' },
        h('input', { type: 'checkbox', id: 'views', checked: allViews, onchange: e => { allViews = e.target.checked; draw({ hold: 'views' }); } }),
        h('span', null, 'Show Who Opened It')));
  }

  const answersList = r => h('dl', { class: 'answers' }, R.form(r.form).fields.map(f =>
    h('div', { class: f.type === 'long' ? 'full' : null }, h('dt', null, f.label), h('dd', null, shown(f, r.answers[f.id])))));

  function mail(r) {
    const s = R.now(r);
    if (!s) return null;
    const f = R.form(r.form), to = s.people.filter(p => !s.votes.some(v => v.by === p)).map(name);
    return h('section', null, h('h3', null, 'The Email That Goes Out'),
      h('div', { class: 'mail' },
        h('p', null, `To ${list(to)}`),
        h('p', { class: 'subject' }, `${f.closed ? 'A Confidential Request' : `${f.name}, Request ${r.id},`} Is Waiting for You`),
        h('p', null, 'Open the request, sign in with your Google account and decide with one click.')),
      h('p', { class: 'extra' }, 'The email links to the request and holds no answers from the form. This demonstration sends none.'));
  }

  // A reason is required to send back and to decline. A word to the backup is optional.
  function reasonForm(r, what) {
    const s = R.now(r), sender = name(r.by), handing = what === 'handed';
    const error = h('p', { class: 'error', id: 'reason-error', hidden: true }, `Write a reason. ${sender} reads it.`);
    const box = h('textarea', { id: 'reason', rows: 2, 'aria-describedby': 'reason-error' });
    const others = (R.namedFor(state, r) || Object.keys(D.people).filter(isApprover)).filter(p => p !== me && p !== r.by && !s.people.includes(p));
    const first = R.backupOf(state, me);
    if (others.includes(first)) others.unshift(...others.splice(others.indexOf(first), 1));
    const pick = handing && h('select', { id: 'hand-to' }, others.map(p => h('option', { value: p }, `${name(p)}, ${D.people[p].job}`)));
    const cancel = () => { asking = null; draw({ hold: `do-${what}` }); };
    const send = e => {
      e.preventDefault();
      const words = box.value.trim();
      if (handing) {
        R.hand(state, me, r, pick.value, Date.now(), words);
        return changed(`You handed it to ${name(pick.value)}.`, r.id);
      }
      if (!words) {
        error.hidden = false;
        box.setAttribute('aria-invalid', 'true');
        return box.focus();
      }
      R.decide(state, me, r, what, Date.now(), words);
      return changed(what === 'back' ? `You sent it back. ${sender} has it now.`
        : r.status === 'declined' ? 'You declined it. The request is closed.' : 'You declined it. The others can still approve it.', r.id);
    };
    return h('form', { class: 'reason', novalidate: true, onsubmit: send, onkeydown: e => { if (e.key === 'Escape') cancel(); } },
      pick && h('div', { class: 'field' }, h('label', { for: 'hand-to' }, 'Who Decides for You?'), pick),
      h('div', { class: 'field' },
        h('label', { for: 'reason' }, { back: `What Should ${sender} Change?`, no: 'Why Do You Decline It?', handed: 'A Word With It, if You Like' }[what]), box, error),
      h('div', { class: 'acts' },
        h('button', { class: 'btn main', type: 'submit' }, { back: 'Send It Back', no: 'Decline It', handed: 'Hand It Over' }[what]),
        button('Cancel', 'side', cancel)));
  }

  function approve(r) {
    const e = R.decide(state, me, r, 'yes', Date.now()), next = R.now(r), left = e.count ? e.count[1] - e.count[0] : 0;
    if (e.closed) return changed(`You ${wordsOf(r).did}. The request is closed.`, r.id);
    if (left > 0) return changed(`You approved it. ${word(left)} more ${left === 1 ? 'approval is' : 'approvals are'} needed.`, r.id);
    return changed(`You approved it. ${next.need > 1 ? `The ${listName(next.list)}` : list(next.people.map(name), 'or')} has it now.`, r.id);
  }

  function actions(r) {
    const s = R.now(r), waits = R.waitsFor(state, me), mine = waits.includes(r);
    if (asking && asking.id === r.id && mine) return reasonForm(r, asking.what);
    const ask = what => () => { asking = { id: r.id, what }; draw({ hold: what === 'handed' ? 'hand-to' : 'reason' }); };
    const out = [];
    if (mine) {
      const backup = R.backupOf(state, me);
      out.push(button(wordsOf(r).yes, 'main', () => approve(r), { id: 'do-yes' }));
      out.push(button('Send Back', 'side', ask('back'), { id: 'do-back' }));
      if (!R.form(r.form).noDecline) out.push(button('Decline', 'side', ask('no'), { id: 'do-no' }));
      out.push(button(backup && backup !== r.by && !s.people.includes(backup) ? `Hand to ${name(backup)}` : 'Hand Over', 'side', ask('handed'), { id: 'do-handed' }));
    } else if (flash && flash.id === r.id && waits.length) {
      out.push(link('Next Request', `#/queue/${waits[0].id}`, 'main'));
    }
    if (s && !mine && isAdmin(me) && s.need === 1 && !R.namedFor(state, r)) {   // a closed form stays with its named roles
      const slow = s.people[0], other = R.backupOf(state, slow);
      if (other && other !== r.by && !s.people.includes(other)) out.push(button(`Give It to ${name(other)}`, 'main', () => {
        R.move(state, me, r, slow, other, Date.now());
        changed(`${name(other)} has it now in place of ${name(slow)}.`, r.id);
      }));
    }
    if (r.by === me && r.status === 'back') out.push(link('Change and Send Again', `#/change/${r.id}`, 'main'));
    if (r.by === me && !closed(r)) out.push(button('Take It Back', 'side', () => {
      R.takeBack(state, me, r, Date.now());
      changed('You took it back. Nobody has to decide anymore.', r.id);
    }));
    if (closed(r)) out.push(button('Save as PDF', out.length ? 'side' : 'main', () => window.print(), { id: 'pdf' }));
    return out.length ? h('div', { class: 'acts' }, out) : null;
  }

  // One sentence on where the request stands.
  function where(r) {
    const s = R.now(r), last = r.log.filter(e => ['no', 'back', 'taken', 'yes'].includes(e.what)).pop();
    if (s && R.waitsFor(state, me).includes(r)) {
      const from = s.stands[me], got = r.log.filter(e => ['handed', 'moved'].includes(e.what) && e.to === me).pop();
      if (from === r.by) return `${name(r.by)} cannot decide on an own request, so you do.`;
      if (from && s.joined) return `${name(from)} has not answered for ${days(R.workdays(s.began, Date.now()))}. You are the backup.`;
      if (from && got) return `${name(got.by)} gave it to you${got.what === 'moved' ? ` in place of ${name(from)}` : ''}.`;
      return `Waiting for you since ${stamp(s.began)}.`;
    }
    if (s) return `With ${list(s.people.filter(p => !s.votes.some(v => v.by === p)).map(name), 'or')} since ${stamp(s.began)}.`;
    if (r.status === 'approved') return `${sentence(wordsOf(r).done)} on ${fullDay(r.ended)}.`;
    if (r.status === 'taken') return `${name(r.by)} took it back on ${fullDay(r.ended)}.`;
    return `${name(last.by)} ${r.status === 'back' ? 'sent it back' : 'declined it'} on ${fullDay(last.at)}.`;
  }

  function nextToTry(r) {
    const s = R.now(r), f = R.form(r.form), mine = R.waitsFor(state, me).includes(r);
    if (s && mine && f.closed) {
      const boss = R.deciders(state, { list: 'manager' }, r.by).people[0];
      return band(`${name(boss)} is ${name(r.by)}’s manager. Try to open this request as the manager, or as an administrator.`,
        actAs(boss, `#/request/${r.id}`), actAs(D.keeper, `#/request/${r.id}`));
    }
    if (s && !mine) {
      const open = s.people.filter(p => !s.votes.some(v => v.by === p) && p !== me).slice(0, 2);
      return band(open.length > 1 ? `${list(open.map(name))} can decide now.` : `${name(open[0])} ${s.need > 1 ? 'can' : 'has to'} decide now.`, open.map(p => actAs(p, `#/queue/${r.id}`)));
    }
    if (r.status === 'back' && r.by !== me) return band(`${name(r.by)} can change it and send it again.`, actAs(r.by, `#/mine/${r.id}`));
    if (!s && r.by !== me && flash) return band(`See what ${name(r.by)} sees now.`, actAs(r.by, `#/mine/${r.id}`));
    return null;
  }

  function whoCanOpen(r) {
    const only = R.form(r.form).closed;
    const people = R.readers(state, r).filter(p => p !== r.by).map(p => `${name(p)}, ${D.people[p].job}`);
    return h('section', { class: only ? 'only' : null },
      h('h3', null, only ? 'Only These People Can Open It' : 'Who Can Open It'),
      h('p', null, `${[`${name(r.by)}, who sent it`, ...people].join('; ')}.`),
      only && h('p', null, 'Nobody else can: not the managers, not the Executive Director, not the administrators. Every try is written down.'));
  }

  function detail(r, base) {
    const f = R.form(r.form), figure = figureOf(r);
    const last = r.log.filter(e => ['no', 'back'].includes(e.what)).pop();
    fillSheet(r);
    return {
      tone: TONES[r.status],
      head: [
        flashLine(r.id),
        h('a', { class: 'back', href: base }, 'Back to the List'),
        h('div', { class: 'headline' },
          h('div', null, h('p', { class: 'kind' }, `${f.name}, Request\u00a0${r.id}`), h2(titleOf(r))),
          figure && h('p', { class: 'figure' }, h('b', null, figure[0]), figure[1] && ` ${figure[1]}`)),
        ['back', 'declined'].includes(r.status) && last && last.note && h('blockquote', { class: 'reply' }, last.note),
        h('p', { class: 'where' }, r.by === me ? '' : `${name(r.by)}, ${D.people[r.by].job}, ${unitOf(r.by)}. `, where(r)),
        actions(r),
        routeBand(r)
      ],
      band: nextToTry(r),
      body: [
        h('section', null, h('h3', null, 'The Request'), answersList(r)),
        h('section', null, h('h3', null, 'History'), history(r)),
        whoCanOpen(r),
        mail(r)
      ]
    };
  }

  // Opening a request is written into its history. On a phone a list opens nothing by itself.
  function open(r, base, byHand) {
    if ((byHand || wide.matches) && R.look(state, me, r, 'opened', Date.now())) save();
    return { ...detail(r, base), ...(byHand && { name: `${R.form(r.form).name}, Request ${r.id}` }) };
  }

  /* ---------- One clean page on paper ---------- */

  let fileName = '';

  function fillSheet(r) {
    const f = R.form(r.form), figure = figureOf(r);
    const pair = (a, b) => h('div', null, h('dt', null, a), h('dd', null, b));
    fileName = `${f.name}, Request ${r.id}`;
    put('sheet', [
      h('header', null, h('p', null, 'Staff Support'), h('p', null, `Request ${r.id}`)),
      h('h1', null, `${f.name}: ${titleOf(r)}`),
      h('p', { class: 'result' }, `${where(r)}${figure ? ` ${figure.join(' ')}.` : ''}`),
      h('p', null, `Sent by ${name(r.by)}, ${D.people[r.by].job}, ${unitOf(r.by)}, on ${fullDay(r.sent)}, ${clock(r.sent)}.`),
      h('h2', null, 'The Request'),
      h('dl', null, f.fields.map(x => pair(x.label, shown(x, r.answers[x.id])))),
      h('h2', null, 'Who Decided'),
      h('dl', null, r.route.map((s, i) => {
        const w = stepWords(r, s, i), votes = (w.members || []).filter(m => m.what).map(m => `${m.who}: ${m.line}, ${stamp(m.at)}.`);
        return pair(w.who, [`${w.line}${w.when ? `, ${w.when}` : ''}.`, ...votes, w.why].join(' '));
      })),
      h('h2', null, 'History'),
      h('dl', null, r.log.filter(e => !isView(e)).map(e => {
        const w = historyLine(r, e);
        return pair(stamp(e.at), [w.text, w.note && `“${w.note}”`, w.extra].filter(Boolean).join(' '));
      })),
      h('footer', null, 'From a working demonstration by Ahzi with made-up people. This is not a document of The Heron Institute.')
    ]);
  }

  let titleBefore = '';
  addEventListener('beforeprint', () => { if (fileName) { titleBefore = document.title; document.title = fileName; } });
  addEventListener('afterprint', () => { if (titleBefore) { document.title = titleBefore; titleBefore = ''; } });

  /* ---------- Pages: requests ---------- */

  function start() {
    const tries = [
      ['Send an Equipment Request Above the Limit', 'nora', '#/new/equipment'],
      ['Decide on a Request', 'caleb', '#/queue'],
      ['Open a Grievance, Then Try It as Somebody Else', 'priya', `#/queue/${D.paths.grievance}`],
      ['Change a Limit Without a Developer', 'owen', '#/forms/equipment'],
      ['Ask a Question on Which Two Policies Disagree', 'nora', `#/ask/${encodeURIComponent(D.samples[0])}`],
      ['Save a Finished Request as a PDF', 'nora', `#/mine/${D.paths.finished}`]
    ];
    return {
      name: '', tone: 'indigo', show: 'both',
      left: [
        h1('Staff Requests, Approvals and Policy Answers'),
        h('p', { class: 'lead' }, 'Send a request and see who decides. Approve with one click. Ask a policy question and get the exact words of the handbook.')
      ],
      head: [
        h2('Choose Who You Are'),
        h('ul', { class: 'cast' }, D.cast.map(c => {
          const n = R.waitsFor(state, c.id).length;
          return h('li', null, h('button', { type: 'button', class: 'person', onclick: () => become(c.id) },
            h('strong', null, name(c.id)), h('span', null, `${D.people[c.id].job}. ${c.does}`), n > 0 && h('em', null, `${n} waiting`)));
        })),
        h('p', { class: 'others' }, 'Or be one of the others: ', D.others.map((p, i) => [i ? ', ' : '',
          h('button', { type: 'button', class: 'link', onclick: () => become(p) }, name(p))]), '.')
      ],
      more: [minor('Six Things to Try', 'more-title'),
        h('ul', { class: 'rows' }, tries.map(([text, who, hash]) => h('li', null,
          h('button', { type: 'button', class: 'row', onclick: () => become(who, hash) }, twoLines(text, null, `As ${name(who)}, ${D.people[who].job}`))))),
        h('p', { class: 'extra' }, 'The steps, limits and policies are invented too. In your system, yours take their place.')]
    };
  }

  function queueList(picked) {
    const waits = R.waitsFor(state, me), done = R.decidedBy(state, me), n = waits.length;
    const item = r => row({
      href: `#/queue/${r.id}`, on: r === picked, top: titleOf(r), under: `${R.form(r.form).name}, ${name(r.by)}`,
      right: waits.includes(r) ? shortWait(r) : standing(r), below: figureOf(r) && figureOf(r).join(' ')
    });
    return [
      h1(n ? `${word(n)} ${n === 1 ? 'Request Is' : 'Requests Are'} Waiting` : 'Nothing Is Waiting'),
      n > 0 && rows(waits.map(item), 'Requests that wait for you'),
      done.length > 0 && minor('You Decided'),
      done.length > 0 && rows(done.slice(0, Math.max(3, done.indexOf(picked) + 1)).map(item), 'Requests you decided on')
    ];
  }

  function mineList(picked) {
    const all = R.sentBy(state, me);
    return [
      h1('Your Requests'),
      all.length > 0 && rows(all.map(r => row({
        href: `#/mine/${r.id}`, on: r === picked, top: titleOf(r), under: `${R.form(r.form).name}, ${shortDay(r.sent)}`,
        right: standing(r), below: figureOf(r) && figureOf(r).join(' ')
      })), 'Your requests'),
      h('p', { class: 'acts' }, link('New Request', '#/new', 'main'))
    ];
  }

  function queue(v) {
    const picked = v.id ? request(v.id) : R.waitsFor(state, me)[0] || R.decidedBy(state, me)[0];
    if (v.id && !(picked && R.mayOpen(state, me, picked))) return refuse(picked);
    return {
      name: 'Waiting for Me', show: v.id ? 'item' : 'list', left: queueList(picked),
      ...(picked ? open(picked, '#/queue', Boolean(v.id)) : empty('Nothing to Decide', 'When a request needs you, it shows up here, and you get an email.'))
    };
  }

  function mine(v) {
    const picked = v.id ? request(v.id) : R.sentBy(state, me)[0];
    if (v.id && !(picked && R.mayOpen(state, me, picked))) return refuse(picked);
    return {
      name: 'My Requests', show: v.id ? 'item' : 'list', left: mineList(picked),
      ...(picked ? open(picked, '#/mine', Boolean(v.id)) : empty('You Have Not Sent a Request Yet', 'Choose a form. It shows who will decide before you send it.'))
    };
  }

  // What this person may not open. The page does not say whether it exists, and it writes the try down.
  function refuse(r, what = 'Request') {
    if (r && R.look(state, me, r, 'refused', Date.now())) save();
    const reader = r && R.form(r.form).closed && R.now(r) && R.now(r).people[0];
    return {
      name: 'Not Open to You', tone: 'clay', show: 'item',
      left: isAdmin(me) ? unitList(null, true) : isApprover(me) ? queueList(null) : mineList(null),
      head: [h('a', { class: 'back', href: home(me) }, 'Go to Your Page'), h2(`This ${what} Does Not Exist, or You May Not Open It`),
        h('p', { class: 'where' }, 'The system does not say which. It writes down that you tried.')],
      band: reader && band(`${name(reader)} can see in the history that ${name(me)} tried.`, actAs(reader, `#/queue/${r.id}`, `Back to ${name(reader)}`))
    };
  }

  // An administrator opens a request from the overview.
  function single(v) {
    const r = request(v.id);
    if (!r || !R.mayOpen(state, me, r)) return refuse(r);
    if (!isAdmin(me)) return r.by === me ? mine(v) : queue(v);
    const all = R.waiting(state, Date.now()).filter(w => R.mayOpen(state, me, w.r));
    return {
      name: 'Overview', show: 'item',
      left: [
        h1('What Is Waiting, and Where'),
        rows(all.map(w => row({ href: `#/request/${w.r.id}`, on: w.r === r, top: titleOf(w.r), under: `${R.form(w.r.form).name}, ${name(w.r.by)}`,
          right: shortWait(w.r), below: whoHas(w) })), 'Requests that wait'),
        h('p', { class: 'acts' }, link('Back to the Overview', '#/overview', 'main'))
      ],
      ...open(r, '#/overview', true)
    };
  }

  /* ---------- Pages: a new request ---------- */

  // The forms in large type. On a wide screen the plane follows the pointer and the keyboard.
  function formIndex(base, under, preview) {
    const items = D.forms.map(f => {
      const show = () => {
        if (!wide.matches || a.classList.contains('on')) return;
        items.forEach(x => x.classList.toggle('on', x === a));
        main.classList.add('calm');
        put('head', preview(f));
      };
      const a = h('a', { href: `${base}/${f.id}`, onfocus: show, onpointerenter: show }, h('strong', null, f.name), h('span', null, under(f)));
      return a;
    });
    items[0].classList.add('on');
    return h('ul', { class: 'index' }, items.map(a => h('li', null, a)));
  }

  const copyLine = f => f.copy && h('p', { class: 'where' }, `${list(f.copy.map(name))} gets a copy at the end.`);

  function choose() {
    const preview = f => [h2(`Who Decides: ${f.name}`), routeStack(f, R.current(state, f.id).steps, exampleOf(f), me).el, copyLine(f)];
    return {
      name: 'New Request', tone: 'indigo', show: 'list',
      left: [
        h1('New Request'),
        h('p', { class: 'lead' }, 'Every form shows who will decide before you send it.'),
        formIndex('#/new', f => f.about, preview),
        h('p', { class: 'extra' }, 'These eight forms work here. The delivered system carries up to 20.')
      ],
      head: preview(D.forms[0])
    };
  }

  /* The fields of a form. get() reads the answers, set() writes them, check() marks what is missing. */
  function fields(f, answers, onchange) {
    const typed = () => { parts.filter(p => !p.note.hidden).forEach(mark); onchange(); };
    const parts = f.fields.map(x => {
      const id = `f-${x.id}`, value = answers[x.id] ?? '';
      const note = h('p', { class: 'error', id: `${id}-error`, hidden: true });
      if (x.type === 'choice' && x.options.length <= 3) {
        const radios = x.options.map((o, i) => h('input', { type: 'radio', name: id, id: `${id}-${i}`, value: o, checked: o === value, onchange: typed }));
        return {
          x, note, target: radios[0],
          el: h('fieldset', { class: 'field', 'aria-describedby': `${id}-error` }, h('legend', null, x.label),
            h('div', { class: 'choices' }, radios.map((r, i) => h('label', null, r, h('span', null, x.options[i])))), note),
          read: () => (radios.find(r => r.checked) || { value: '' }).value,
          write: v => radios.forEach(r => { r.checked = r.value === v; })
        };
      }
      const plain = v => v !== '' && x.type === 'money' ? money(v).slice(1) : String(v);
      const common = { id, 'aria-describedby': `${id}-error`, oninput: typed, autocomplete: 'off' };
      const target = x.type === 'choice'
        ? h('select', common, h('option', { value: '' }, 'Choose'), x.options.map(o => h('option', { value: o, selected: o === value }, o)))
        : x.type === 'long' ? h('textarea', { ...common, rows: 3, value })
        : h('input', { ...common, type: x.type === 'date' ? 'date' : 'text', max: x.type === 'date' && `${new Date().getFullYear() + 3}-12-31`, inputmode: { money: 'decimal', number: 'numeric' }[x.type], value: plain(value) });
      return {
        x, note, target,
        el: h('div', { class: x.pair ? 'field half' : 'field' }, h('label', { for: id }, x.label),
          x.type === 'money' ? h('div', { class: 'with-sign' }, h('span', { 'aria-hidden': 'true' }, '$'), target) : target, note),
        read: () => x.type === 'money' || x.type === 'number' ? toNumber(target.value) : target.value.trim(),
        write: v => { target.value = plain(v); }
      };
    });
    const get = () => Object.fromEntries(parts.map(p => [p.x.id, p.read()]));
    function problem({ x }) {
      const all = get(), v = all[x.id];
      if (x.type === 'money' && !(v > 0)) return 'Write an amount, for example 1,850.';
      if (x.type === 'number' && !(v > 0 && v <= x.max)) return `Write a number from 1 to ${x.max}.`;
      if (v === '') return { date: 'Choose a day.', choice: 'Choose one.' }[x.type] || 'Write an answer.';
      if (x.type === 'date' && Math.abs(fromIso(v) - Date.now()) > 3 * 366 * 864e5) return 'Check the year.';
      if (x.notBefore && all[x.notBefore] && v < all[x.notBefore]) return 'The last day cannot be before the first day.';
      return '';
    }
    function mark(p) {
      const text = problem(p);
      p.note.textContent = text;
      p.note.hidden = !text;
      if (text) p.target.setAttribute('aria-invalid', 'true'); else p.target.removeAttribute('aria-invalid');
      return text;
    }
    const check = () => parts.filter(mark);
    const set = values => parts.forEach(p => { if (p.x.id in values) p.write(values[p.x.id]); });
    return { els: parts.map(p => p.el), get, set, check };
  }

  // The answer that wakes the first step that is not needed yet: something to try.
  function trick(f, steps, answers) {
    const s = steps.find(x => x.when && x.when.field !== 'unit' && !R.applies(x, answers, me));
    if (!s) return null;
    const x = R.field(f, s.when.field);
    if ('is' in s.when) return { text: `Answer “${x.label}” with ${s.when.is} and watch the route.`, label: `Answer ${s.when.is}`, values: { [x.id]: s.when.is } };
    const to = x.type === 'money' ? Math.ceil(s.when.above * 1.25 / 100) * 100 : s.when.above + 2;
    return { text: `Go above ${shown(x, s.when.above)} and watch the route.`, label: `Set It to ${shown(x, to)}`, values: { [x.id]: to } };
  }

  // A form to fill in: a new request, or one that came back.
  function fill(v, r) {
    const f = R.form(r ? r.form : v.id);
    if (!f) return choose();
    const steps = r ? r.steps : R.current(state, f.id).steps, key = `${me} ${r ? r.id : f.id}`;
    const answers = drafts[key] || (r ? r.answers : {});
    const first = routeStack(f, steps, answers, me);
    let keys = first.keys;

    const drawTrick = () => {
      const t = trick(f, steps, form.get()), held = $('band').contains(document.activeElement);
      drawBand(t && band(t.text, button(t.label, 'main', () => { form.set(t.values); update(); }, { id: 'raise' })));
      if (held) ($('raise') || $('send')).focus({ preventScroll: true });
    };
    const update = () => {
      drafts[key] = form.get();
      const route = routeStack(f, steps, drafts[key], me, keys);
      if (route.keys.join() !== keys.join()) {
        $('route').replaceChildren(route.el);
        say(`${route.keys.length > keys.length ? 'One more step' : 'One step less'}. ${list(route.names)} will decide.`);
        keys = route.keys;
      } else if ($('route').textContent !== route.el.textContent) {
        $('route').replaceChildren(routeStack(f, steps, drafts[key], me).el);
      }
      drawTrick();
    };
    const form = fields(f, answers, update);

    const submit = e => {
      e.preventDefault();
      const wrong = form.check();
      if (wrong.length) {
        wrong[0].target.focus();
        return say(`${word(wrong.length)} ${wrong.length === 1 ? 'answer is' : 'answers are'} missing or wrong.`);
      }
      const at = Date.now(), sent = r || R.send(state, me, f.id, form.get(), at);
      if (r) R.again(state, me, r, form.get(), at);
      delete drafts[key];
      save();
      const s = R.now(sent);
      flash = { id: sent.id, text: `You sent it. ${s.need > 1 ? `The ${listName(s.list)}` : name(s.people[0])} has it now and gets an email.` };
      return go(`#/mine/${sent.id}`);
    };
    const note = r && r.log.filter(e => e.what === 'back').pop();
    const help = h('div', { class: 'band' }, band('No time to type?', button('Fill In an Example', 'main', () => {
      form.set(exampleOf(f));
      form.check();
      update();
      help.replaceChildren(h('p', { tabindex: '-1' }, 'The example is in. Change what you like.'));
      help.firstChild.focus({ preventScroll: true });
    }, { id: 'example' })));

    return {
      name: r ? `Change Request ${r.id}` : f.name, tone: 'indigo', show: 'both', after: drawTrick,
      left: [
        h('a', { class: 'up', href: r ? `#/mine/${r.id}` : '#/new' }, r ? 'Back to the Request' : 'All Forms'),
        h1(r ? 'Change and Send Again' : f.name),
        r ? h('div', { class: 'asked' }, h('b', null, `${name(note.by)} asks`), h('blockquote', null, note.note)) : h('p', { class: 'lead' }, f.about),
        !r && help,
        h('form', { id: 'form', class: 'form', novalidate: true, onsubmit: submit }, form.els)
      ],
      head: [
        h2(f.closed ? 'Who Gets It' : 'Who Will Approve It'),
        h('div', { id: 'route' }, first.el),
        f.closed ? h('p', { class: 'where' }, `Only you, ${list(R.namedFor(state, { form: f.id }).map(name))} can open it.`) : copyLine(f),
        h('div', { class: 'acts' }, h('button', { class: 'btn main', type: 'submit', form: 'form', id: 'send' }, r ? 'Send It Again' : 'Send the Request'))
      ]
    };
  }

  function change(v) {
    const r = request(v.id);
    if (!r || r.by !== me) return refuse(r);
    return r.status === 'back' ? fill(v, r) : mine(v);
  }

  /* ---------- Pages: policy answers ---------- */

  const place = q => `${q.policy.title}, Section ${q.n}: ${q.section.title}`;
  const placeLink = q => `#/handbook/${q.policy.id}/${q.n}/${q.line}`;
  const askLink = text => `#/ask/${encodeURIComponent(text)}`;
  const marked = (section, line) => section.text.map((t, i) => [i ? ' ' : '', i === line ? h('mark', null, t) : t]);
  const version = p => `Version of ${fullDay(fromIso(p.since))}. ${name(p.owner)} keeps it up to date.`;
  const policies = () => D.handbook.filter(p => S.mayRead(me, p));

  function sendOn(text, kind, more) {
    const q = { id: state.questions.length + 1, by: me, at: Date.now(), text, kind, status: 'open', ...more };
    state.questions.push(q);
    return q;
  }

  function ask(v) {
    const text = v.id || '', own = state.questions.filter(q => q.by === me), open = openQuestions();
    const send = e => {
      e.preventDefault();
      const q = box.value.trim().replace(/\s+/g, ' ');
      if (q) go(askLink(q)); else box.focus();
    };
    const box = h('textarea', { id: 'question', rows: 2, value: text, onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) send(e); } });
    return {
      name: text || 'Ask a Policy Question', show: text ? 'both' : 'list', focus: text && 'plane',
      left: [
        h1('Ask a Policy Question'),
        h('form', { class: 'ask', novalidate: true, onsubmit: send },
          h('label', { class: 'unseen', for: 'question' }, 'Your question'), box, h('button', { class: 'btn main', type: 'submit' }, 'Ask')),
        h('p', { class: 'extra' }, 'No AI model is called here: the search and the quotes run in your browser. The delivered system uses Gemini 3.8 Flash in the Institute’s own Google Cloud in the United States.')
      ],
      more: [
        me === D.keeper && open.length > 0 && [minor('Waiting for Your Answer'),
          rows(open.map(q => row({ href: `#/questions/${q.id}`, top: q.text, under: `${name(q.by)}, ${weekDay(q.at)}` })), 'Questions that wait for you')],
        own.length > 0 && [minor('Sent to a Person'),
          rows(own.map(q => row({ href: askLink(q.text), on: q.text === text, top: q.text, under: `${name(D.keeper)} ${q.status === 'open' ? 'has it' : 'answered'}` })), 'Your questions')],
        minor('Try One of These', 'more-title'),
        rows(D.samples.filter(q => !own.some(o => o.text === q)).map(q => row({ href: askLink(q), on: q === text, top: q })), 'Sample questions'),
        h('p', { class: 'acts' }, link('Read the Handbook', '#/handbook', 'side'))
      ],
      ...(text ? answer(text, S.ask(text, me, state.settled)) : {
        tone: 'indigo',
        head: [h2(`${word(policies().length)} Policies You Can Search`),
          h('p', { class: 'where' }, 'An answer quotes the policy word for word, names the section and opens the exact place.'),
          h('ul', { class: 'titles' }, policies().map(p => h('li', null, h('a', { href: `#/handbook/${p.id}` }, p.title))))]
      })
    };
  }

  function answer(text, a) {
    const own = state.questions.find(q => q.by === me && q.text === text && q.kind !== 'conflict');
    const toPerson = kind => own ? h('p', { class: 'where' }, `${name(D.keeper)} has had your question since ${stamp(own.at)}.`)
      : h('div', { class: 'acts' }, button(`Send It to ${name(D.keeper)}`, 'main', () => {
        sendOn(text, kind);
        changed(`${name(D.keeper)} has your question now.`, 'question');
      }));
    const actKeeper = own && me !== D.keeper && band(`${name(D.keeper)} can answer it now.`, actAs(D.keeper, `#/questions/${own.id}`));

    if (own && own.status === 'closed') {
      return { tone: 'marsh', head: [h('p', { class: 'kind' }, `${name(own.answeredBy)}, ${stamp(own.answered)}`), h2(own.reply, { class: 'quote' })],
        body: [h('section', null, h('h3', null, 'A Person Wrote This Answer'), h('p', null, 'The question also stays on the list of those that the handbook did not settle.'))] };
    }
    if (a.kind === 'nothing') {
      const asManager = S.ask(text, 'caleb', state.settled);
      return {
        tone: 'mist',
        head: [flashLine('question'), h2('I Found Nothing in the Policies You Can Open'), h('p', { class: 'where' }, 'The system does not guess. A person can answer instead.'), toPerson('nothing')],
        band: asManager.kind === 'found' && asManager.quote.policy.managersOnly
          ? band('One policy is for managers only, and this page gives no hint of it. Ask the same as a manager.', actAs('caleb', location.hash)) : actKeeper
      };
    }
    if (a.kind === 'conflict') {
      let q = state.questions.find(x => x.kind === 'conflict' && x.fact === a.fact && x.status === 'open');
      if (!q) { q = sendOn(text, 'conflict', { fact: a.fact }); save(); }
      return {
        tone: 'clay',
        head: [h2('Two Policies Disagree'), h('p', { class: 'where' }, `Here are both. ${name(D.keeper)} has had the question since ${stamp(q.at)} and decides which one holds.`)],
        band: me === D.keeper ? band('You decide which one holds.', link('Decide', `#/questions/${q.id}`, 'main')) : band(`${name(D.keeper)} can decide now.`, actAs(D.keeper, `#/questions/${q.id}`)),
        body: [twins(a.pair)]
      };
    }
    const q = a.quote;
    return {
      tone: 'marsh',
      head: [
        flashLine('question'),
        h('p', { class: 'kind' }, place(q)),
        h2(q.section.text[q.line], { class: 'quote' }),
        a.settled && h('p', { class: 'where' }, `${name(a.settled.by)} settled this on ${fullDay(a.settled.at)}. ${a.other.policy.title}, Section ${a.other.n}, is being corrected.`),
        h('div', { class: 'acts' }, link('Open the Exact Place', placeLink(q), 'main'))
      ],
      band: actKeeper,
      body: [
        h('section', null, h('h3', null, q.policy.title), h('p', { class: 'extra' }, version(q.policy)),
          h('div', { class: 'here' }, h('h4', null, `${q.n}. ${q.section.title}`), h('p', { class: 'text' }, marked(q.section, q.line)))),
        a.also.length > 0 && h('section', null, h('h3', null, 'Also Close to Your Question'),
          h('ul', { class: 'rows light' }, a.also.map(x => row({ href: placeLink(x), top: x.section.text[x.line], under: place(x) })))),
        h('section', null, h('h3', null, 'Not What You Asked?'), toPerson('other'))
      ]
    };
  }

  const twins = (pair, act) => h('div', { class: 'twins' }, pair.map(x => h('section', null,
    h('p', { class: 'value' }, x.section.value),
    h('blockquote', null, x.section.text[0]),
    h('p', { class: 'extra' }, `${place(x)}. Version of ${fullDay(fromIso(x.policy.since))}.`),
    h('p', { class: 'acts' }, act && act(x), link('Open the Exact Place', placeLink({ ...x, line: 0 }), 'side')))));

  function handbook(v) {
    const all = policies(), p = v.id ? all.find(x => x.id === v.id) : all[0];
    if (!p) return refuse(null, 'Policy');
    const [n, line] = v.rest.map(Number);
    return {
      name: p.title, tone: 'indigo', show: v.id ? 'item' : 'list', focus: n ? 'place' : null,
      left: [h1('The Handbook'), h('p', { class: 'extra' }, `${word(all.length)} short policies, all made up.`),
        rows(all.map(x => row({ href: `#/handbook/${x.id}`, on: x === p, top: x.title, under: x.managersOnly ? 'For managers only' : `${word(x.sections.length)} sections` })), 'Policies'),
        h('p', { class: 'acts' }, link('Ask a Question', '#/ask', 'main'))],
      head: [h('a', { class: 'back', href: '#/handbook' }, 'All Policies'), h2(p.title),
        h('p', { class: 'where' }, `${version(p)}${p.managersOnly ? ' Only managers can open this policy.' : ''}`)],
      body: [h('div', { class: 'policy' }, p.sections.map((s, i) => {
        const here = n === i + 1, holds = s.fact && state.settled[s.fact];
        return h('section', { class: here ? 'here' : null, id: here ? 'place' : null },
          h('h3', { id: here ? 'place-title' : null, tabindex: here ? '-1' : null }, `${i + 1}. ${s.title}`),
          h('p', { class: 'text' }, here ? marked(s, line || 0) : s.text.join(' ')),
          holds && h('p', { class: 'extra' }, holds.policy === p.id ? `${name(holds.by)} confirmed this on ${fullDay(holds.at)}.`
            : `Being corrected. ${D.handbook.find(x => x.id === holds.policy).title} holds.`));
      }))]
    };
  }

  // The questions that the handbook could not settle. One named person answers them.
  function questions(v) {
    const all = [...state.questions].sort((a, b) => (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1) || a.at - b.at);
    const q = all.find(x => x.id === Number(v.id)) || all[0], n = openQuestions().length, id = `q${q.id}`;
    const pair = q.kind === 'conflict' && S.places.filter(p => p.section.fact === q.fact);
    const holds = pair && q.status === 'closed' && pair.find(p => p.policy.id === state.settled[q.fact].policy);
    const error = h('p', { class: 'error', id: 'reply-error', hidden: true }, 'Write an answer first.');
    const box = h('textarea', { id: 'reply', rows: 4, 'aria-describedby': 'reply-error' });
    const reply = e => {
      e.preventDefault();
      if (!box.value.trim()) { error.hidden = false; box.setAttribute('aria-invalid', 'true'); return box.focus(); }
      Object.assign(q, { status: 'closed', reply: box.value.trim(), answered: Date.now(), answeredBy: me });
      return changed(`${name(q.by)} gets your answer.`, id);
    };
    const settle = x => button('This One Holds', 'main', () => {
      state.settled[q.fact] = { policy: x.policy.id, by: me, at: Date.now() };
      q.status = 'closed';
      changed(`${x.policy.title} holds. ${name(q.by)} gets an email.`, id);
    }, { 'aria-label': `This One Holds: ${x.section.value}` });
    return {
      name: 'Policy Questions', show: v.id ? 'item' : 'list', tone: q.status === 'open' ? 'clay' : 'marsh',
      left: [
        h1(n ? `${word(n)} ${n === 1 ? 'Question Needs' : 'Questions Need'} You` : 'No Question Is Open'),
        rows(all.map(x => row({ href: `#/questions/${x.id}`, on: x === q, top: x.text, under: `${name(x.by)}, ${weekDay(x.at)}`, right: x.status === 'open' ? 'Open' : 'Answered' })), 'Policy questions'),
        h('p', { class: 'acts' }, link('Back to the Policies', '#/ask', 'side'))
      ],
      head: [
        flashLine(id), h('a', { class: 'back', href: '#/questions' }, 'All Questions'),
        h('p', { class: 'kind' }, `${name(q.by)} asked on ${stamp(q.at)}`), h2(q.text),
        h('p', { class: 'where' }, holds ? `${holds.policy.title} holds: ${holds.section.value}. Everybody who asks gets this answer now.`
          : pair ? 'Two policies disagree. Which one holds?'
          : q.status === 'closed' ? `${name(q.answeredBy)} answered on ${stamp(q.answered)}.`
          : q.kind === 'other' ? 'The handbook has an answer, but it did not help.' : `The search found nothing in the policies that ${name(q.by)} can open.`)
      ],
      band: q.status === 'closed' && band(`See what ${pair ? 'a teacher' : name(q.by)} sees now.`, actAs(pair ? 'nora' : q.by, askLink(q.text))),
      body: [pair ? twins(pair, holds ? null : settle)
        : h('section', null, q.status === 'closed' ? h('blockquote', { class: 'text' }, q.reply)
          : h('form', { class: 'form', novalidate: true, onsubmit: reply },
            h('div', { class: 'field' }, h('label', { for: 'reply' }, `Your Answer to ${name(q.by)}`), box, error),
            h('div', { class: 'acts' }, h('button', { class: 'btn main', type: 'submit' }, 'Send the Answer'))))]
    };
  }

  /* ---------- Pages: the administrator ---------- */

  const whoHas = w => state.lists[w.step.list].group ? listName(w.step.list) : list(w.step.people.map(name), 'or');
  // A confidential request counts under All Units only. Its unit would be a hint about the sender.
  const inUnit = (r, unit) => !unit || (R.mayOpen(state, me, r) && D.people[r.by].unit === unit);
  const waitingIn = unit => R.waiting(state, Date.now()).filter(w => inUnit(w.r, unit));

  function unitList(unit, none) {
    return [h1('What Is Waiting, and Where'),
      rows([[null, 'All Units'], ...Object.entries(D.units)].map(([id, text]) => {
        const here = waitingIn(id), late = here.filter(w => w.late).length;
        return row({ href: id ? `#/overview/${id}` : '#/overview', on: !none && id === unit, top: text, right: String(here.length), under: late ? `${late} late` : 'All in time' });
      }), 'Units')];
  }

  function overview(v) {
    const unit = D.units[v.id] ? v.id : null, here = waitingIn(unit), late = here.filter(w => w.late).length;
    const done = state.requests.filter(r => ['approved', 'declined'].includes(r.status) && inUnit(r, unit));
    const took = done.map(r => R.workdays(r.sent, r.ended)).sort((a, b) => a - b);
    return {
      name: 'Overview', tone: 'indigo', show: 'both', left: unitList(unit),
      head: [
        h2([h('b', null, String(here.length)), h('span', null, ` ${here.length === 1 ? 'Request Is' : 'Requests Are'} Waiting${unit ? `, ${D.units[unit]}` : ''}`)], { class: 'count-line' }),
        h('p', { class: 'where' }, !here.length ? 'Nobody waits for a decision.'
          : `${late ? `${word(late)} ${late === 1 ? 'is' : 'are'} late.` : 'All of them are in time.'} The oldest has waited ${days(here[0].days)}. Its step: ${listName(here[0].step.list)}.`)
      ],
      body: [
        here.length > 0 && h('section', null, h('h3', null, 'Working Days at the Current Step'), dots(here)),
        here.length > 0 && h('section', null, h('h3', null, 'The Same as a List'),
          h('ol', { class: 'rows light', 'aria-label': 'Waiting requests' }, here.map(w => {
            const right = shortWait(w.r);
            return R.mayOpen(state, me, w.r)
              ? row({ href: `#/request/${w.r.id}`, top: titleOf(w.r), right, under: `${R.form(w.r.form).name}, ${name(w.r.by)}, ${unitOf(w.r.by)}`, below: whoHas(w) })
              : h('li', null, h('div', { class: 'row still' }, twoLines('Confidential Request', right, 'Only its named roles can open it. It counts under All Units only', whoHas(w))));
          })),
          h('p', { class: 'acts' }, button('Save the List as CSV', 'side', () => csv(here)))),
        done.length > 0 && h('section', null, h('h3', null, 'Finished'),
          h('p', { class: 'text' }, `${word(done.length)} ${done.length === 1 ? 'request is' : 'requests are'} finished. Half of them took ${days(took[Math.floor((took.length - 1) / 2)])} or less from start to end.`))
      ]
    };
  }

  /* One dot for each waiting request: the lane is the step, the place in the lane is the working days. */
  function dots(here) {
    const most = Math.max(8, ...here.map(w => w.days + 1)), order = [];
    const words = w => `${R.mayOpen(state, me, w.r) ? `${titleOf(w.r)}, ${name(w.r.by)}` : 'Confidential request'}. ${days(w.days)} with ${whoHas(w)}${w.late ? ', late' : ''}.`;
    const lanes = Object.keys(state.lists).filter(id => here.some(w => w.step.list === id)).map(id => {
      const height = {};
      const marks = here.filter(w => w.step.list === id).sort((a, b) => a.days - b.days).map(w => {
        const level = height[w.days] = (height[w.days] || 0) + 1, opens = R.mayOpen(state, me, w.r);
        const dot = h(opens ? 'a' : 'span', { class: `dot${w.late ? ' late' : ''}`, href: opens && `#/request/${w.r.id}`, tabindex: order.length ? '-1' : '0', role: opens ? null : 'img', 'aria-label': words(w) });
        order.push(dot);
        return h('li', null, styled(dot, { '--x': w.days / most, '--level': level - 1 }));
      });
      return styled(h('div', { class: 'lane' }, h('b', null, listName(id)), h('ul', null, marks)), { '--levels': Math.max(...Object.values(height)) });
    });
    const tip = h('p', { class: 'tip', hidden: true, 'aria-hidden': 'true' });
    const hide = () => { tip.hidden = true; };
    const show = e => {
      const dot = e.target.closest('.dot');
      if (!dot) return;
      tip.textContent = dot.getAttribute('aria-label');
      tip.hidden = false;
      const box = chart.getBoundingClientRect(), at = dot.getBoundingClientRect(), half = tip.offsetWidth / 2;
      styled(tip, { '--left': `${Math.min(Math.max(at.left + at.width / 2 - box.left, half), box.width - half)}px`, '--top': `${at.top - box.top}px` });
    };
    const move = e => {
      if (e.key === 'Escape') hide();
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], at = order.indexOf(e.target);
      if (!step || at < 0) return;
      e.preventDefault();
      const next = order[(at + step + order.length) % order.length];
      order.forEach(d => { d.tabIndex = d === next ? 0 : -1; });
      next.focus();
    };
    const axis = h('div', { class: 'axis', 'aria-hidden': 'true' }, Array.from({ length: most + 1 }, (_, n) => styled(h('span', null, String(n)), { '--x': n / most })));
    const chart = h('div', { class: 'dots', role: 'group', 'aria-label': 'Waiting requests by step and working days. Use the arrow keys.',
      onpointerover: show, onpointerout: hide, onfocusin: show, onfocusout: hide, onkeydown: move }, lanes, axis, tip);
    return [chart, h('p', { class: 'legend' }, h('span', null, h('i'), 'In time'), h('span', null, h('i', { class: 'late' }), 'Late: past the reminder'))];
  }

  function csv(here) {
    // A text that starts like a formula must not run as one in a spreadsheet.
    const cell = x => `"${String(x).replace(/^([=+\-@])/, '\'$1').replace(/"/g, '""')}"`;
    const lines = [['Request', 'Form', 'From', 'Unit', 'Step', 'With', 'Working Days', 'Late'], ...here.map(w => {
      const sender = R.mayOpen(state, me, w.r) ? [R.form(w.r.form).name, name(w.r.by), unitOf(w.r.by)] : ['Confidential', 'Confidential', 'Confidential'];
      return [w.r.id, ...sender, listName(w.step.list), whoHas(w), w.days, w.late ? 'Yes' : 'No'];
    })];
    const url = URL.createObjectURL(new Blob([lines.map(l => l.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
    const a = h('a', { href: url, download: 'waiting-requests.csv' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    say('The list is saved.');
  }

  function forms() {
    const preview = f => {
      const now = R.current(state, f.id);
      return [h2(`Who Decides: ${f.name}`), routeStack(f, now.steps, exampleOf(f), 'nora').el, h('p', { class: 'where' }, `Version ${now.n}, in use since ${fullDay(now.at)}.`)];
    };
    return {
      name: 'Forms', tone: 'indigo', show: 'list',
      left: [h1('Forms and Their Steps'), h('p', { class: 'lead' }, 'Change who decides, in which order and from which amount. No developer needed.'),
        formIndex('#/forms', f => describe(f, R.current(state, f.id).steps), preview)],
      head: preview(D.forms[0])
    };
  }

  const TRY_AS = { virtual: 'nora', greenville: 'ben', columbia: 'mia', hq: 'joy' };

  function editor(v) {
    const f = R.form(v.id);
    if (!f) return forms();
    const own = state.forms[f.id], now = R.current(state, f.id), up = h('a', { class: 'up', href: '#/forms' }, 'All Forms');
    if (f.closed) {
      return {
        name: f.name, tone: 'indigo', show: 'both',
        left: [up, h1(f.name), h('p', { class: 'lead' }, 'This form is confidential. Its steps lead only to the named HR roles, and only HR changes them.')],
        head: [h2('Who Gets It'), routeStack(f, now.steps, exampleOf(f), 'nora').el]
      };
    }
    const steps = own.draft ? own.draft.steps : R.copy(now.steps);
    const same = () => JSON.stringify(steps) === JSON.stringify(now.steps);
    const numbers = f.fields.filter(x => x.type === 'money' || x.type === 'number'), choices = f.fields.filter(x => x.type === 'choice');
    const top = steps.find(s => s.when && 'above' in s.when);
    const trial = trials[f.id] = trials[f.id] || { unit: 'virtual', answers: { ...exampleOf(f), ...(top ? { [top.when.field]: Math.round(top.when.above * 1.2) } : {}) } };
    let keys = null;

    const touched = () => { own.draft = same() ? null : { steps }; save(); };
    const redraw = hold => { touched(); put('steps', drawSteps()); drawTrial(); if ($(hold)) $(hold).focus({ preventScroll: true }); };
    const select = (id, label, value, options, onpick) => h('select', { id, 'aria-label': label, onchange: e => onpick(e.target.value) },
      options.map(([val, text]) => h('option', { value: val, selected: String(val) === String(value) }, text)));

    // One step as a sentence that can be changed.
    function drawStep(s, i) {
      const n = i + 1, lst = state.lists[s.list], id = part => `s${i}-${part}`, w = s.when;
      const x = w && w.field !== 'unit' && R.field(f, w.field);
      const kind = !w ? 'always' : w.field === 'unit' ? 'unit' : `${'above' in w ? 'above' : 'is'}:${w.field}`;
      const whens = [['always', 'every time'], ...numbers.map(q => [`above:${q.id}`, `if ${the(q)} is above`]),
        ...choices.map(q => [`is:${q.id}`, q.says ? q.says.ask : `if ${the(q)} is`]), ['unit', 'for requests from']];
      const setWhen = to => {
        const [what, fieldId] = to.split(':'), q = fieldId && R.field(f, fieldId);
        if (what === 'always') delete s.when;
        else if (what === 'unit') s.when = { field: 'unit', is: 'virtual' };
        else s.when = what === 'above' ? { field: fieldId, above: q.type === 'money' ? 1000 : 8 } : { field: fieldId, is: q.options[0] };
        redraw(id('when'));
      };
      const setList = to => {
        s.list = to;
        delete s.why;
        if (state.lists[to].group) s.need = state.lists[to].need; else delete s.need;
        redraw(id('list'));
      };
      const move = to => { steps.splice(to, 0, ...steps.splice(i, 1)); redraw(`s${to}-list`); say(`Step ${n} is step ${to + 1} now.`); };
      const remove = () => { steps.splice(i, 1); redraw(`s${Math.max(0, i - 1)}-list`); say(`Step ${n} is gone.`); };
      const limit = x && 'above' in w && h('input', { id: id('value'), type: 'text', inputmode: 'decimal', autocomplete: 'off', class: 'amount', value: w.above.toLocaleString('en-US'), 'aria-label': `Limit in step ${n}`,
        oninput: e => {
          const value = toNumber(e.target.value);
          if (value === '' || value < 0) return e.target.setAttribute('aria-invalid', 'true');
          e.target.removeAttribute('aria-invalid');
          w.above = value;
          touched();
          return drawTrial();
        },
        onblur: e => { e.target.value = w.above.toLocaleString('en-US'); e.target.removeAttribute('aria-invalid'); } });
      return h('li', { class: 'edit' },
        h('p', { class: 'sentence' },
          h('span', { class: 'one' }, i ? 'Then ' : 'First ', select(id('list'), `Who decides in step ${n}`, s.list, Object.entries(state.lists).map(([k, l]) => [k, l.name]), setList)),
          h('span', null, ' decides '),
          lst.group && [select(id('need'), `How many have to approve in step ${n}`, s.need || lst.need, lst.group.map((_, k) => [k + 1, `with ${small(k + 1)} of ${small(lst.group.length)}`]), k => { s.need = Number(k); redraw(id('need')); }), ' '],
          select(id('when'), `When step ${n} is needed`, kind, whens, setWhen), ' ',
          limit && h('span', { class: 'one' }, x.type === 'money' && '$', limit, x.type !== 'money' && ` ${x.unit[1]}`),
          x && 'is' in w && select(id('value'), `Answer in step ${n}`, w.is, x.options.map(o => [o, o]), k => { w.is = k; redraw(id('value')); }),
          w && w.field === 'unit' && select(id('value'), `Unit in step ${n}`, w.is, Object.entries(D.units), k => { w.is = k; redraw(id('value')); })),
        h('p', { class: 'sentence less' },
          h('span', { class: 'one' }, 'Reminder after ', select(id('remind'), `Reminder in step ${n}`, s.remind, [1, 2, 3, 4, 5].map(k => [k, days(k)]), k => { s.remind = Number(k); redraw(id('remind')); })), ' ',
          h('span', { class: 'one' }, 'Backup after ', select(id('backup'), `Backup in step ${n}`, s.backup, [2, 3, 4, 5, 7, 10].map(k => [k, days(k)]), k => { s.backup = Number(k); redraw(id('backup')); }))),
        steps.length > 1 && h('p', { class: 'acts less' },
          i > 0 && button('Move Up', 'side', () => move(i - 1), { 'aria-label': `Move Up Step ${n}` }),
          i < steps.length - 1 && button('Move Down', 'side', () => move(i + 1), { 'aria-label': `Move Down Step ${n}` }),
          button('Remove', 'side', remove, { 'aria-label': `Remove Step ${n}` })));
    }
    const drawSteps = () => steps.map(drawStep);

    // The amounts to try the steps with, and the route they lead to.
    function drawTrial() {
      const used = f.fields.filter(x => x === numbers[0] || steps.some(s => s.when && s.when.field === x.id));
      const change = (id, val) => { trial.answers[id] = val; drawRoute(); };
      put('trial', [
        h('div', { class: 'field' }, h('label', { for: 't-unit' }, 'Unit'), h('select', { id: 't-unit', onchange: e => { trial.unit = e.target.value; drawRoute(); } },
          Object.entries(D.units).map(([k, text]) => h('option', { value: k, selected: k === trial.unit }, text)))),
        used.map(x => h('div', { class: 'field' }, h('label', { for: `t-${x.id}` }, x.tag || x.short),
          x.type === 'choice' ? h('select', { id: `t-${x.id}`, onchange: e => change(x.id, e.target.value) }, x.options.map(o => h('option', { value: o, selected: o === trial.answers[x.id] }, o)))
            : h('div', { class: x.type === 'money' ? 'with-sign' : null }, x.type === 'money' && h('span', { 'aria-hidden': 'true' }, '$'),
              h('input', { id: `t-${x.id}`, type: 'text', inputmode: 'decimal', autocomplete: 'off', value: Number(trial.answers[x.id]).toLocaleString('en-US'), oninput: e => change(x.id, toNumber(e.target.value)) }))))
      ]);
      drawRoute();
    }
    function drawRoute() {
      const route = routeStack(f, steps, trial.answers, TRY_AS[trial.unit], keys);
      if (keys && route.keys.join() !== keys.join()) say(route.names.length ? `The route is now: ${list(route.names)}.` : 'Nobody would decide.');
      keys = route.keys;
      $('route').replaceChildren(route.el);
      const running = state.requests.filter(r => r.form === f.id && ['waiting', 'back'].includes(r.status)).length;
      const throwAway = button('Throw Away the Draft', 'side', () => { own.draft = null; delete trials[f.id]; changed(`The draft is gone. Version ${now.n} stays in use.`, f.id); });
      if (same()) return put('publish', h('p', { class: 'where' }, `Version ${now.n} is in use since ${fullDay(now.at)}. Change a step and watch the route.`));
      if (!steps.some(s => !s.when)) return put('publish', [h('p', { class: 'where' }, 'One step has to be needed every time. Otherwise a request could reach nobody.'), h('div', { class: 'acts' }, throwAway)]);
      return put('publish', [
        h('p', { class: 'where' }, `This is a draft. ${running ? `${word(running)} ${running === 1 ? 'request that is' : 'requests that are'} under way will keep version ${now.n}.` : 'No request is under way.'}`),
        h('div', { class: 'acts' }, button(`Publish Version ${now.n + 1}`, 'main', () => {
          R.publish(state, me, f.id, steps, Date.now());
          delete trials[f.id];
          changed(`Version ${now.n + 1} is in use from now on.`, f.id);
        }, { id: 'do-publish' }), throwAway)
      ]);
    }

    return {
      name: `${f.name}, Steps`, tone: 'indigo', show: 'both', after: drawTrial,
      left: [
        up, h1(`${f.name}: Who Decides`),
        h('ol', { class: 'steps', id: 'steps' }, drawSteps()),
        h('p', { class: 'acts' }, button('Add a Step', 'main', () => {
          const free = Object.keys(state.lists).find(k => !steps.some(s => s.list === k)) || 'hr';
          steps.push({ list: free, remind: 3, backup: 5, ...(state.lists[free].group ? { need: state.lists[free].need } : {}) });
          redraw(`s${steps.length - 1}-list`);
          say(`Step ${steps.length} is new.`);
        }, { id: 'add' }))
      ],
      more: [minor('Every Version Is Kept'),
        h('ol', { class: 'versions' }, [...own.versions].reverse().map(x => h('li', null, h('b', null, `Version ${x.n}, ${fullDay(x.at)}, ${name(x.by)}`), h('span', null, describe(f, x.steps)))))],
      head: [flashLine(f.id), h2('Try It'), h('div', { class: 'trial', id: 'trial' }), h('div', { id: 'route' }), h('div', { id: 'publish' })],
      band: now.n > 1 && !own.draft && band('Send a request and see the new route.', actAs('nora', `#/new/${f.id}`))
    };
  }

  function approvers() {
    const L = state.lists, able = Object.keys(D.people).filter(p => D.people[p].manages);
    const pick = (id, label, part, value, onpick) => h('span', null, h('small', null, part),
      h('select', { 'aria-label': `${label}, ${part}`, id, onchange: e => onpick(e.target.value) }, able.map(p => h('option', { value: p, selected: p === value }, name(p)))));
    const done = (id, text) => { save(); flash = { id: 'approvers', text }; draw({ hold: id }); say(text); };
    // The person and the backup cannot be the same: they change places.
    const line = (key, title, slot) => h('li', { class: 'slot' }, h('b', null, title), [['who', 'Decides', 'backup'], ['backup', 'Backup', 'who']].map(([part, label, other]) =>
      pick(`p-${key}-${part}`, title, label, slot[part], to => {
        if (slot[other] === to) slot[other] = slot[part];
        slot[part] = to;
        done(`p-${key}-${part}`, `Saved. New steps go to ${name(slot.who)}, with ${name(slot.backup)} as the backup.`);
      })));
    return {
      name: 'Approvers', tone: 'indigo', show: 'both',
      left: [h1('Who Decides, and Who Steps In'), h('p', { class: 'lead' }, 'A step names a list, not a person. Change a name here, and every form that uses the list follows.'),
        h('p', { class: 'extra' }, 'Requests that are waiting stay with the person who has them. An administrator can give one to somebody else.')],
      head: [flashLine('approvers'), h2('Approvers and Backups'), h('p', { class: 'where' }, 'The backup steps in when a person is away, does not answer, or sent the request.')],
      body: [
        h('section', null, h('h3', null, 'Managers of the Units'), h('ul', { class: 'slots' }, Object.entries(L.manager.units).map(([u, slot]) => line(u, D.units[u], slot)))),
        h('section', null, h('h3', null, 'All Units'), h('ul', { class: 'slots' }, ['executive', 'finance', 'technology'].map(k => line(k, L[k].name, L[k])))),
        h('section', null, h('h3', null, L.travel.name), h('p', null, `${word(L.travel.need)} of these three have to approve.`),
          h('ul', { class: 'slots' }, h('li', { class: 'slot three' }, L.travel.group.map((p, i) => pick(`p-member-${i}`, L.travel.name, `Member ${i + 1}`, p, to => {
            const other = L.travel.group.indexOf(to);
            if (other >= 0) L.travel.group[other] = p;
            L.travel.group[i] = to;
            done(`p-member-${i}`, `Saved. The group is now ${list(L.travel.group.map(name))}.`);
          }))))),
        h('section', null, h('h3', null, L.hr.name), h('p', null, `${name(L.hr.who)} decides, and ${name(L.hr.backup)} is the backup. These two can open grievances, so their names come from a Google group that HR owns. An administrator cannot change them here.`))
      ]
    };
  }

  /* ---------- Which page, for whom ---------- */

  const PAGES = {
    queue: { draw: queue, for: isApprover }, mine: { draw: mine }, request: { draw: single },
    new: { draw: v => v.id ? fill(v) : choose() }, change: { draw: change },
    ask: { draw: ask }, handbook: { draw: handbook },
    questions: { draw: questions, for: who => who === D.keeper },
    overview: { draw: overview, for: isAdmin },
    forms: { draw: v => v.id ? editor(v) : forms(), for: isAdmin },
    approvers: { draw: approvers, for: isAdmin }
  };
  const PARENT = { request: 'overview', change: 'mine', handbook: 'ask', questions: 'ask' };

  function menu(who) {
    if (isAdmin(who)) return [['overview', 'Overview'], ['forms', 'Forms'], ['approvers', 'Approvers'], ['ask', 'Policies', 'Policies', openQuestions().length]];
    const own = [['mine', 'My Requests', 'Mine'], ['new', 'New Request', 'New'], ['ask', 'Policies']];
    return isApprover(who) ? [['queue', 'Waiting for Me', 'Waiting', R.waitsFor(state, who).length], ...own] : own;
  }
  const both = (long, short) => [h('span', { class: 'long' }, long), h('span', { class: 'short' }, short || long)];

  function drawTop(page) {
    if (page === 'start') {
      return put('top', [
        h('a', { class: 'product', href: 'https://ahzi.tech/' }, 'Ahzi'),
        h('nav', { 'aria-label': 'Demonstrations' }, h('ul', null,
          h('li', null, h('a', { href: '#/', 'aria-current': 'page' }, 'Staff Support')), h('li', null, h('a', { href: 'warehouse/' }, 'Nightly Load'))))
      ]);
    }
    return put('top', [
      h('a', { class: 'product', href: home(me) }, 'Staff Support'),
      h('nav', { class: 'pages', 'aria-label': 'Pages' }, h('ul', null, menu(me).map(([id, long, short, count]) => h('li', null,
        h('a', { href: `#/${id}`, 'aria-current': id === (PARENT[page] || page) ? 'page' : null }, both(long, short), count > 0 && h('span', { class: 'count' }, ` ${count}`)))))),
      h('a', { class: 'me', href: '#/' }, h('strong', null, name(me)), h('span', { class: 'job' }, D.people[me].job), h('em', null, both('Change Person', 'Change')))
    ]);
  }

  function drawBand(kids) {
    put('band', kids);
    $('band').hidden = !kept(kids).length;
  }

  // The colored field behind the chosen row slides to the new row.
  function slide(before) {
    const on = main.querySelector('.row[aria-current]');
    if (!on || !before || still.matches) return;
    const by = before.top - on.getBoundingClientRect().top;
    if (Math.abs(by) > 2 && on.offsetHeight) on.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2, .8, .2, 1)', pseudoElement: '::before' });
  }

  const decode = text => { try { return decodeURIComponent(text); } catch { return text; } };
  function read() {
    const [page, id, ...rest] = location.hash.replace(/^#\/?/, '').split('/').map(decode);
    return { page: page || 'start', id, rest };
  }

  /* focus: a new page, so its heading or its result line gets the focus. result: a click changed something, so the result line gets it.
     hold: the element with this id keeps it. None of them: the first page, nothing takes the focus. */
  function draw({ focus, result, hold } = {}) {
    const v = read();
    let page = PAGES[v.page];
    if (!me || !page) { v.page = 'start'; page = { draw: start }; }
    else if (page.for && !page.for(me)) return location.replace(home(me));

    const old = main.querySelector('.row[aria-current]'), before = old && old.getBoundingClientRect();
    fileName = '';
    put('sheet');
    const p = page.draw(v);
    main.dataset.page = v.page;
    main.dataset.tone = p.tone;
    main.dataset.show = p.show;
    main.classList.toggle('calm', Boolean(result || hold));
    document.body.classList.toggle('request', Boolean(fileName));
    document.title = `${p.name ? `${p.name}, ` : ''}Staff Support, a Working Demonstration by Ahzi`;
    drawTop(v.page);
    put('yours', p.left);
    put('head', p.head);
    put('body', p.body);
    put('more', p.more);
    if (p.show === 'list' && !wide.matches) main.querySelectorAll('.row[aria-current]').forEach(r => r.removeAttribute('aria-current'));
    $('body').hidden = !kept(p.body).length;
    $('more').hidden = !p.more;
    drawBand(p.band);
    if (p.after) p.after();

    if (hold) return $(hold) && $(hold).focus({ preventScroll: true });
    slide(before);
    if (result) {
      const line = $('flash') || $('plane-title');
      line.focus({ preventScroll: true });
      if (line.getBoundingClientRect().top < 0) line.scrollIntoView({ block: 'center' });
      return null;
    }
    if (!focus) return null;
    const target = $('flash') || p.focus === 'place' && $('place-title') || (p.focus === 'plane' || p.show === 'item' ? $('plane-title') : $('title'));
    if (p.focus === 'place') $('place').scrollIntoView({ block: 'center' });
    else if (p.focus === 'plane' && !wide.matches) $('plane').scrollIntoView();
    else scrollTo(0, 0);
    return target && target.focus({ preventScroll: true });
  }

  /* ---------- Start ---------- */

  addEventListener('hashchange', () => {
    if (location.hash && !location.hash.startsWith('#/')) return;
    asking = null;
    if (flash && String(flash.id) !== String(read().id)) flash = null;
    draw({ focus: true });
  });
  $('skip').addEventListener('click', e => { e.preventDefault(); main.focus(); });

  // Safari and Firefox stop at the edge of the window, half behind the menu of a phone. Bring all of it into view.
  addEventListener('keyup', e => { if (e.key === 'Tab' && document.activeElement !== document.body) document.activeElement.scrollIntoView({ block: 'nearest' }); });

  // Another tab decided something, or the window became wide: show it, unless somebody is typing.
  const refresh = () => { if (!document.activeElement.matches('input, textarea, select')) draw({ hold: 'none' }); };
  addEventListener('storage', e => {
    if (e.key !== STATE || !e.newValue) return;
    state = JSON.parse(e.newValue);
    refresh();
  });
  wide.addEventListener('change', refresh);

  // A plane that is taller than the window first scrolls to its end and then stays. app.css needs its height for that.
  const heights = new ResizeObserver(() => styled(main, { '--left': `${$('yours').offsetHeight}px`, '--tall': `${$('head').offsetHeight + $('band').offsetHeight}px`, '--band': `${$('band').offsetHeight}px` }));
  ['yours', 'head', 'band'].forEach(id => heights.observe($(id)));

  $('over').addEventListener('click', () => $('sure').showModal());
  $('sure').addEventListener('close', () => {
    if ($('sure').returnValue !== 'yes') return;
    $('sure').returnValue = '';
    state = R.firstDay(Date.now());
    me = asking = flash = null;
    keep(WHO, '');
    drafts = {};
    trials = {};
    allViews = false;
    save();
    go('#/');
    say('Everything is back to the first day.');
  });

  load();
  draw();
})(window.DEMO, window.RULES, window.SEARCH);
