/* The rules of the demonstration: who decides, who may open what, and what happens next.
   No page code here. app.js calls these functions and draws the result. */
(function (D) {
  'use strict';

  const VERSION = 1;   // of what the browser keeps; a new number starts over
  const form = id => D.forms.find(f => f.id === id);
  const field = (f, id) => f.fields.find(x => x.id === id);
  const copy = x => JSON.parse(JSON.stringify(x));
  const unique = list => [...new Set(list)];

  /* ---------- Working days ---------- */

  const weekend = d => d.getDay() === 0 || d.getDay() === 6;
  const midnight = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };

  // From Friday to Monday is one working day.
  function workdays(from, to) {
    const d = midnight(from), end = midnight(to);
    let n = 0;
    while (d < end) {
      d.setDate(d.getDate() + 1);
      if (!weekend(d)) n += 1;
    }
    return n;
  }

  // The day that lies n working days after a day, or before it when n is negative.
  function shift(from, n) {
    const d = midnight(from), step = n < 0 ? -1 : 1;
    while (weekend(d)) d.setDate(d.getDate() - 1);
    for (let left = Math.abs(n); left > 0;) {
      d.setDate(d.getDate() + step);
      if (!weekend(d)) left -= 1;
    }
    return d;
  }

  function clock(day, text) {
    const [, h, m, half] = text.match(/(\d+):(\d+) (AM|PM)/);
    const d = new Date(day);
    d.setHours(Number(h) % 12 + (half === 'PM' ? 12 : 0), Number(m), 0, 0);
    return d.getTime();
  }

  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // Numbers in date fields count working days from today.
  function settleDates(formId, answers, now) {
    const f = form(formId), out = {};
    for (const [id, v] of Object.entries(answers)) {
      out[id] = field(f, id).type === 'date' && typeof v === 'number' ? iso(shift(now, v)) : v;
    }
    return out;
  }

  /* ---------- Lists of approvers ---------- */

  const slotsOf = list => list.units ? Object.values(list.units) : list.group ? [] : [list];

  function backupOf(state, who) {
    for (const list of Object.values(state.lists)) {
      const slot = slotsOf(list).find(s => s.who === who);
      if (slot) return slot.backup;
    }
    return null;
  }

  // Who decides on a step for this sender. Nobody decides on an own request: the backup does.
  function deciders(state, step, by) {
    const list = state.lists[step.list];
    const stands = {};
    const replace = who => {
      if (who !== by) return who;
      const other = backupOf(state, who);
      if (other) stands[other] = who;
      return other;
    };
    if (list.group) {
      const people = unique(list.group.map(replace)).filter(Boolean);
      return { people, stands, need: Math.min(step.need || list.need, people.length) };
    }
    const slot = list.units ? list.units[D.people[by].unit] : list;
    const who = slot.who === by ? slot.backup : slot.who;
    if (who !== slot.who) stands[who] = slot.who;
    return { people: [who], stands, need: 1 };
  }

  /* ---------- Steps and routes ---------- */

  const current = (state, formId) => {
    const all = state.forms[formId].versions;
    return all[all.length - 1];
  };

  function applies(step, answers, by) {
    const w = step.when;
    if (!w) return true;
    if (w.field === 'unit') return D.people[by].unit === w.is;
    const v = answers[w.field];
    if ('above' in w) return v !== '' && v != null && Number(v) > w.above;
    return v === w.is;
  }

  // The route a request would take: the steps that apply, each with its people.
  function plan(state, steps, answers, by) {
    return steps.filter(s => applies(s, answers, by)).map(s => ({ ...s, ...deciders(state, s, by) }));
  }

  /* ---------- What happens to a request ---------- */

  const note = (r, entry) => { r.log.push(entry); return entry; };
  const now = r => r.status === 'waiting' ? r.route[r.at] : null;

  function begin(state, r, i, at) {
    const s = r.route[i];
    Object.assign(s, deciders(state, s, r.by), { state: 'now', began: at, votes: [], reminded: null, joined: null });
    r.at = i;
    return s.people;
  }

  function lay(r, answers) {
    r.route = r.steps.filter(s => applies(s, answers, r.by)).map(s => ({ ...copy(s), state: 'next', votes: [], people: [] }));
  }

  function send(state, by, formId, answers, at, id) {
    const v = current(state, formId);
    const r = { id: id || state.next, form: formId, version: v.n, by, answers: { ...answers }, sent: at,
      status: 'waiting', at: 0, steps: copy(v.steps), route: [], log: [] };
    state.next = Math.max(state.next, r.id + 1);
    lay(r, answers);
    const entry = note(r, { at, by, what: 'sent' });
    entry.mail = begin(state, r, 0, at);
    state.requests.push(r);
    return r;
  }

  function close(r, status, at) {
    r.status = status;
    r.ended = at;
  }

  function decide(state, me, r, choice, at, words) {
    const s = now(r);
    if (!s || !s.people.includes(me) || s.votes.some(v => v.by === me)) return null;
    const entry = note(r, { at, by: me, what: choice, note: words, instead: s.stands[me] });

    if (choice === 'back') {
      s.state = 'back';
      s.ended = at;
      r.status = 'back';
      entry.mail = [r.by];
      return entry;
    }

    s.votes.push({ by: me, what: choice, at, instead: s.stands[me] });
    const yes = s.votes.filter(v => v.what === 'yes').length;
    const no = s.votes.filter(v => v.what === 'no').length;
    if (s.need > 1) entry.count = [yes, s.need];

    if (yes >= s.need) {
      s.state = 'done';
      s.ended = at;
      if (r.at + 1 < r.route.length) {
        entry.mail = begin(state, r, r.at + 1, at);
      } else {
        close(r, 'approved', at);
        entry.closed = true;
        entry.mail = [r.by];
        const also = (form(r.form).copy || []).filter(p => p !== me && p !== r.by);
        if (also.length) entry.copy = also;
      }
    } else if (s.people.length - no < s.need) {
      s.state = 'stop';
      s.ended = at;
      close(r, 'declined', at);
      entry.closed = true;
      entry.mail = [r.by];
    }
    return entry;
  }

  // The sender changed a request that came back. An answer that steers the route starts the route again.
  function again(state, me, r, answers, at) {
    const f = form(r.form);
    const changed = f.fields.filter(x => String(r.answers[x.id]) !== String(answers[x.id]))
      .map(x => ({ id: x.id, from: r.answers[x.id], to: answers[x.id] }));
    const steers = changed.filter(c => r.steps.some(s => s.when && s.when.field === c.id));
    r.answers = { ...answers };
    r.status = 'waiting';
    const entry = note(r, { at, by: me, what: 'again', changed: changed.map(c => c.id) });
    if (steers.length) {
      entry.restart = steers;
      lay(r, answers);
      entry.mail = begin(state, r, 0, at);
    } else {
      entry.mail = begin(state, r, r.at, at);
    }
    return entry;
  }

  function hand(state, me, r, to, at, words) {
    const s = now(r);
    if (!s || !s.people.includes(me)) return null;
    s.people = unique(s.people.map(p => p === me ? to : p));
    s.stands = { ...s.stands, [to]: s.stands[me] || me };
    return note(r, { at, by: me, what: 'handed', to, note: words, mail: [to] });
  }

  // An administrator gives a request that is stuck to somebody else.
  function move(state, me, r, from, to, at) {
    const s = now(r);
    if (!s || !D.people[me].admin || namedFor(state, r)) return null;
    s.people = unique(s.people.map(p => p === from ? to : p));
    s.stands = { ...s.stands, [to]: from };
    return note(r, { at, by: me, what: 'moved', to, instead: from, mail: [to] });
  }

  function takeBack(state, me, r, at) {
    if (r.by !== me || !['waiting', 'back'].includes(r.status)) return null;
    const s = r.route[r.at];
    s.state = 'stop';
    s.ended = at;
    close(r, 'taken', at);
    return note(r, { at, by: me, what: 'taken' });
  }

  // Reminders and backups that fell due while nobody looked.
  function tick(state, at) {
    let changed = false;
    for (const r of state.requests) {
      const s = now(r);
      if (!s) continue;
      const open = () => s.people.filter(p => !s.votes.some(v => v.by === p));
      if (!s.reminded && workdays(s.began, at) >= s.remind) {
        s.reminded = clock(shift(s.began, s.remind), '8:00 AM');
        if (s.reminded > at) s.reminded = null;
        else { note(r, { at: s.reminded, what: 'reminded', mail: open() }); changed = true; }
      }
      if (!s.joined && s.need === 1 && workdays(s.began, at) >= s.backup) {
        const slow = open()[0], other = backupOf(state, slow);
        const when = clock(shift(s.began, s.backup), '8:00 AM');
        if (when <= at && other && other !== r.by && !s.people.includes(other)) {
          s.joined = when;
          s.people = s.people.concat(other);
          s.stands = { ...s.stands, [other]: slow };
          note(r, { at: when, by: other, what: 'joined', instead: slow, days: s.backup, mail: [other] });
          changed = true;
        }
      }
    }
    return changed;
  }

  /* ---------- Who may see what ---------- */

  // A closed form opens only for its named roles.
  function namedFor(state, r) {
    const closed = form(r.form).closed;
    if (!closed) return null;
    return unique(closed.flatMap(id => slotsOf(state.lists[id]).flatMap(s => [s.who, s.backup])));
  }

  function mayOpen(state, who, r) {
    if (r.by === who) return true;
    const named = namedFor(state, r);
    if (named) return named.includes(who);
    if (D.people[who].admin) return true;
    if (r.status === 'approved' && (form(r.form).copy || []).includes(who)) return true;
    return r.route.some(s => s.people.includes(who) || s.votes.some(v => v.by === who))
      || r.log.some(e => e.by === who && e.what !== 'refused');
  }

  // Everybody who can open a request, for the page that says so.
  const readers = (state, r) => Object.keys(D.people).filter(p => mayOpen(state, p, r));

  const waitsFor = (state, who) => state.requests.filter(r => {
    const s = now(r);
    return s && s.people.includes(who) && !s.votes.some(v => v.by === who);
  }).sort((a, b) => now(a).began - now(b).began);

  const decidedBy = (state, who) => state.requests.filter(r =>
    !waitsFor(state, who).includes(r) && r.by !== who && r.log.some(e => e.by === who && ['yes', 'no', 'back', 'handed'].includes(e.what)))
    .sort((a, b) => last(b, who) - last(a, who));
  const last = (r, who) => Math.max(...r.log.filter(e => e.by === who).map(e => e.at));

  const sentBy = (state, who) => state.requests.filter(r => r.by === who).sort((a, b) => b.sent - a.sent);

  // The same person looks at the same request twice within ten minutes: one line.
  function look(state, who, r, what, at) {
    const before = r.log.filter(e => e.by === who && e.what === what).pop();
    if (before && at - before.at < 600000) return false;
    note(r, { at, by: who, what });
    return true;
  }

  // Every request that waits for somebody, with its step and its working days.
  function waiting(state, at) {
    return state.requests.filter(r => r.status === 'waiting').map(r => {
      const s = now(r), days = workdays(s.began, at);
      return { r, step: s, days, late: days >= s.remind };
    }).sort((a, b) => b.days - a.days || a.r.id - b.r.id);
  }

  /* ---------- Forms: versions ---------- */

  function publish(state, me, formId, steps, at) {
    const all = state.forms[formId].versions;
    const v = { n: all[all.length - 1].n + 1, at, by: me, steps: copy(steps) };
    all.push(v);
    state.forms[formId].draft = null;
    return { version: v, running: state.requests.filter(r => r.form === formId && ['waiting', 'back'].includes(r.status)).length };
  }

  /* ---------- The first day ---------- */

  function firstDay(at) {
    const state = { v: VERSION, born: at, next: 1, requests: [], forms: {}, lists: copy(D.lists), questions: [], settled: {} };
    const start = clock(shift(at, -60), '8:00 AM');
    for (const f of D.forms) state.forms[f.id] = { versions: [{ n: 1, at: start, by: 'owen', steps: copy(f.steps) }], draft: null };

    const when = ([days, time]) => clock(shift(at, -days), time);
    const events = [];
    for (const s of D.seeds) {
      events.push({ at: when(s.at), run: () => send(state, s.by, s.form, settleDates(s.form, s.answers, at), when(s.at), s.id) });
      s.then.forEach((e, i) => events.push({ at: when(e.at), run: () => {
        const r = state.requests.find(x => x.id === s.id), t = when(e.at);
        if (e.do === 'open') return look(state, e.by, r, 'opened', t);
        if (e.by !== s.by) look(state, e.by, r, 'opened', t - (4 + (s.id + i * 5) % 17) * 60000);
        if (e.do === 'again') return again(state, e.by, r, { ...r.answers, ...settleDates(s.form, e.change, at) }, t);
        return decide(state, e.by, r, e.do, t, e.note);
      } }));
    }
    events.sort((a, b) => a.at - b.at).forEach(e => e.run());
    D.seedQuestions.forEach((q, i) => state.questions.push({ id: i + 1, by: q.by, at: when(q.at), text: q.text, kind: 'nothing', status: 'open' }));
    tick(state, at);
    for (const r of state.requests) r.log.sort((a, b) => a.at - b.at);
    return state;
  }

  window.RULES = {
    VERSION, form, field, copy, workdays, shift, iso, settleDates, clock,
    backupOf, deciders, current, applies, plan, now,
    send, decide, again, hand, move, takeBack, tick,
    namedFor, mayOpen, readers, waitsFor, decidedBy, sentBy, look, waiting,
    publish, firstDay
  };
})(window.DEMO);
