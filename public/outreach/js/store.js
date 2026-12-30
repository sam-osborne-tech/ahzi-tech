/* What a visitor did: texts, approvals, rules, facts and the log. It stays in this browser. */
(function () {
  'use strict';

  const R = window.DeskRules;
  const DATA = window.DESK;
  const KEY = 'ahzi-outreach-desk-1';
  const VISITOR = 'Visitor';
  const DID = {
    draft: 'First Draft Prepared',
    note: 'Internal Note Prepared',
    text: 'Text Changed',
    example: 'Example Filled In',
    first: 'Back to the First Draft',
    approved: 'Approved',
    withdrawn: 'Approval Withdrawn',
    sent: 'Sent Back',
    copied: 'Copied',
    downloaded: 'Downloaded',
    sheet: 'Sheet Downloaded',
    handed: 'Handed Over',
    decided: 'Difference Decided',
    old: 'Fact Marked as Out of Date',
    again: 'Fact in Use Again',
    rule: 'Rule Changed'
  };

  R.prepare(DATA);
  const byId = Object.assign(Object.create(null), Object.fromEntries(DATA.companies.map((c) => [c.id, c])));
  const copy = (o) => JSON.parse(JSON.stringify(o));
  const firstText = (c) => c.draft.paragraphs.join('\n\n');

  let state;
  let keeps = true;
  const listeners = [];

  function fresh() {
    const s = {
      v: 1,
      rules: [{ n: 1, day: DATA.read_on, by: 'Ahzi', reason: 'First version', changes: [], rules: copy(DATA.rules) }],
      companies: {},
      facts: {},
      log: [],
      name: '',
      sort: 'score',
      tour: { open: true, done: {} }
    };
    DATA.companies.forEach((c) => {
      const record = { approvals: [], withdrawn: null, sent: null, handed: null, decisions: {} };
      if (c.draft) Object.assign(record, { subject: c.draft.subject, text: firstText(c), version: 1, saved: { subject: c.draft.subject, text: firstText(c) } });
      s.companies[c.id] = record;
    });
    DATA.order.forEach((id) => {
      const c = byId[id];
      s.log.push({ day: DATA.read_on, person: 'Ahzi', action: c.draft ? 'draft' : 'note', company: id, text: c.draft ? 1 : null, rules: 1, note: c.draft ? 'First draft prepared by Ahzi before the demonstration' : 'Internal note prepared' });
    });
    return s;
  }

  /* only a complete record from this version is taken over; anything else starts fresh */
  function sound(s) {
    const readable = (x) => { try { return R.score(DATA.companies[0], x.rules).max >= 0 && Boolean(R.toForm(x.rules)); } catch (e) { return false; } };
    return Boolean(s && s.v === 1 && Array.isArray(s.rules) && s.rules.length && Array.isArray(s.log) && s.facts && s.tour && s.tour.done && s.companies &&
      s.rules.every((x) => x && x.rules && Array.isArray(x.changes) && Array.isArray(x.rules.promises) && readable(x)) &&
      s.log.every((e) => e && DID[e.action] && (!e.company || byId[e.company])) &&
      DATA.companies.every((c) => {
        const r = s.companies[c.id];
        return r && Array.isArray(r.approvals) && r.decisions && (!c.draft || (typeof r.text === 'string' && typeof r.subject === 'string' && r.saved && r.version >= 1));
      }));
  }

  function read() {
    let raw = null;
    try {
      raw = window.localStorage.getItem(KEY);
      window.localStorage.setItem(`${KEY}-try`, '1');
      window.localStorage.removeItem(`${KEY}-try`);
    } catch (e) { keeps = false; }
    try {
      const s = JSON.parse(raw);
      if (sound(s)) return s;
    } catch (e) { /* not readable: start fresh */ }
    return fresh();
  }

  function write() {
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); keeps = true; } catch (e) { keeps = false; }
  }

  function changed() { write(); listeners.forEach((f) => f()); }

  const now = () => new Date().toISOString();
  const rulesEntry = () => state.rules[state.rules.length - 1];
  const rules = () => rulesEntry().rules;
  const record = (id) => state.companies[id];

  function log(action, company, person, note, extra) {
    const c = company && byId[company];
    state.log.push(Object.assign({
      at: now(), person: person || VISITOR, action, company: company || null,
      text: c && c.draft ? record(company).version : null, rules: rulesEntry().n, note: note || ''
    }, extra));
  }

  function remember(name) { state.name = R.squash(name); }

  /* ---------- texts ---------- */

  const pending = (id) => { const r = record(id); return r.saved && (r.text !== r.saved.text || r.subject !== r.saved.subject); };

  function withdraw(id, person, why) {
    const r = record(id);
    if (!r.approvals.length) return false;
    log('withdrawn', id, person, why, { text: r.approvals[0].text });
    r.withdrawn = { at: now(), why, names: r.approvals.map((a) => a.name) };
    r.approvals = [];
    return true;
  }

  /* called at every keystroke: the first changed character withdraws an approval */
  function edit(id, field, value) {
    const r = record(id);
    if (r[field] === value) return;
    r[field] = value;
    r.sent = null;
    if (withdraw(id, VISITOR, 'The text was changed after the approval.')) tick(8);
    changed();
  }

  /* gives the text in the fields its own version number and a line in the log */
  function settle(id, action, note) {
    const r = record(id);
    if (!r.saved || !pending(id)) return false;
    const d = R.changes(`${r.saved.subject}\n${r.saved.text}`, `${r.subject}\n${r.text}`);
    r.version += 1;
    r.saved = { subject: r.subject, text: r.text };
    log(action || 'text', id, VISITOR, note || `Words added: ${d.added}. Words taken out: ${d.removed}.`);
    return true;
  }

  function settleAll() { if (DATA.companies.filter((c) => c.draft && settle(c.id)).length) changed(); }

  function fillExample(id) {
    const c = byId[id], r = record(id);
    if (!r.text.includes(R.OPEN_LINE)) return false;
    settle(id);
    withdraw(id, VISITOR, 'The text was changed after the approval.');
    r.text = r.text.replace(R.OPEN_LINE, () => c.draft.example_sentence);
    r.sent = null;
    settle(id, 'example', c.draft.example_sentence);
    changed();
    return true;
  }

  const isFirst = (id) => { const c = byId[id], r = record(id); return r.text === firstText(c) && r.subject === c.draft.subject; };

  function backToFirst(id) {
    const c = byId[id], r = record(id);
    if (isFirst(id)) return null;
    settle(id);
    const mine = { subject: r.subject, text: r.text };
    withdraw(id, VISITOR, 'The text was changed after the approval.');
    r.subject = c.draft.subject;
    r.text = firstText(c);
    r.sent = null;
    settle(id, 'first', 'The first draft stands again.');
    changed();
    return mine;
  }

  function bringBack(id, mine) {
    const r = record(id);
    settle(id);
    r.subject = mine.subject;
    r.text = mine.text;
    settle(id, 'text', 'The earlier text was brought back.');
    changed();
  }

  const factsOut = () => state.facts;
  const checks = (id) => R.check(DATA, byId[id], record(id), rules(), factsOut(), record(id).decisions);
  const stateOf = (id) => R.state(byId[id], record(id), rules());
  const mayLeave = (id) => stateOf(id) === 'approved' && !R.openChecks(checks(id)).length;

  /* ---------- decisions of a person ---------- */

  const NO_NAME = 'Please type a name.';
  const goodName = (n) => /\p{L}/u.test(n) && R.squash(n).length > 1;

  function approve(id, form) {
    const r = record(id), errors = {};
    const name = R.squash(form.name);
    ['read', 'checked', 'fits'].forEach((k) => { if (!form[k]) errors[k] = 'This box is still open.'; });
    if (!goodName(name)) errors.name = NO_NAME;
    else if (r.approvals.some((a) => R.sameName(a.name, name))) errors.name = `${r.approvals[0].name} has already approved. The second approval needs another person.`;
    if (R.openChecks(checks(id)).length || !['ready', 'withdrawn', 'sent'].includes(stateOf(id))) errors.form = 'The form is closed while a check is open.';
    if (Object.keys(errors).length) return errors;
    settle(id);
    r.approvals.push({ name, note: R.squash(form.note), at: now(), text: r.version, rules: rulesEntry().n });
    r.withdrawn = null;
    r.sent = null;
    const all = rules().approvers;
    log('approved', id, name, [all > 1 ? `Approval ${r.approvals.length} of ${all}.` : '', R.squash(form.note)].filter(Boolean).join(' '));
    if (r.approvals.length >= all) tick(7);
    changed();
    return null;
  }

  function sendBack(id, form) {
    const r = record(id), errors = {};
    const name = R.squash(form.name), note = R.squash(form.note);
    if (!goodName(name)) errors.name = NO_NAME;
    if (!note) errors.note = 'Please add a note, so that the writer knows what to change.';
    if (Object.keys(errors).length) return errors;
    settle(id);
    r.approvals = [];
    r.withdrawn = null;
    r.sent = { name, note, at: now(), text: r.version };
    log('sent', id, name, note);
    changed();
    return null;
  }

  function left(id, action) {
    if (!mayLeave(id)) return false;
    log(action, id, VISITOR, `Approved by ${R.list(record(id).approvals.map((a) => a.name))}.`);
    changed();
    return true;
  }

  function handOver(id, name) {
    if (!goodName(name)) return { name: 'Please type the name of the person who keeps the relationship.' };
    record(id).handed = { name: R.squash(name), at: now() };
    log('handed', id, VISITOR, `To ${R.squash(name)}.`);
    changed();
    return null;
  }

  function decide(id, sid, choice, name) {
    const errors = {};
    if (!choice) errors.choice = 'Please choose one of the three.';
    if (!goodName(name)) errors.name = NO_NAME;
    if (Object.keys(errors).length) return errors;
    const who = R.squash(name);
    record(id).decisions[sid] = { id: choice.id, words: choice.words, numbers: choice.numbers, name: who, at: now() };
    remember(who);
    withdraw(id, who, 'A difference between two sources was decided anew.');
    log('decided', id, who, choice.words);
    changed();
    return null;
  }

  const usersOf = (fact) => DATA.companies.filter((c) => c.draft && R.paragraphs(`${record(c.id).subject}\n${record(c.id).text}`).some((p) => R.factUsed(fact, p)));

  function markFact(fid, form) {
    const errors = {}, name = R.squash(form.name), reason = R.squash(form.reason);
    if (!goodName(name)) errors.name = NO_NAME;
    if (!reason) errors.reason = 'Please add a reason.';
    if (Object.keys(errors).length) return errors;
    const fact = DATA.facts.find((f) => f.id === fid);
    const back = Boolean(state.facts[fid]);
    if (back) delete state.facts[fid]; else state.facts[fid] = { name, reason, at: now() };
    remember(name);
    log(back ? 'again' : 'old', null, name, `Fact ${fid.slice(1)}, ${fact.what}. Reason: ${reason}`);
    if (!back) usersOf(fact).forEach((c) => withdraw(c.id, name, `Fact ${fid.slice(1)} was marked as out of date.`));
    changed();
    return null;
  }

  /* ---------- rules ---------- */

  function saveRules(next, form) {
    const errors = {}, name = R.squash(form.name), reason = R.squash(form.reason);
    if (!goodName(name)) errors.name = NO_NAME;
    if (!reason) errors.reason = 'Please add a reason.';
    const list = next ? R.ruleChanges(rules(), next) : [];
    if (!list.length) errors.form = 'No value differs from the saved rules.';
    if (Object.keys(errors).length) return errors;
    const merged = Object.assign(copy(rules()), copy(next), { targets: DATA.rules.targets });
    DATA.companies.forEach((c) => { if (c.draft) { settle(c.id); withdraw(c.id, name, 'The rules were changed.'); } });
    state.rules.push({ n: rulesEntry().n + 1, at: now(), by: name, reason, changes: list.map((x) => x.text), rules: merged });
    remember(name);
    list.forEach((x) => log('rule', null, name, `${x.text}. Reason: ${reason}`));
    changed();
    return null;
  }

  /* ---------- the ten steps ---------- */

  function tick(n) {
    if (state.tour.done[n]) return;
    state.tour.done[n] = true;
    write();
  }
  const tour = {
    tick: (n) => { if (!state.tour.done[n]) { tick(n); listeners.forEach((f) => f('tour')); } },
    done: (n) => Boolean(state.tour.done[n]),
    isOpen: () => state.tour.open,
    show: (yes) => { state.tour.open = yes; changed(); }
  };

  state = read();
  write();

  window.DeskStore = {
    DATA, DID, VISITOR, byId,
    get state() { return state; },
    get keeps() { return keeps; },
    listen: (f) => listeners.push(f),
    reset: () => { state = fresh(); changed(); },
    reload: () => { state = read(); listeners.forEach((f) => f()); },
    rules, rulesEntry, record, checks, stateOf, mayLeave, isFirst, usersOf, factsOut, pending,
    edit, settle: (id) => { if (settle(id)) changed(); }, settleAll, fillExample, backToFirst, bringBack,
    approve, sendBack, left, handOver, decide, markFact, saveRules,
    noteSheet: (id) => { log('sheet', id, VISITOR, ''); changed(); },
    sortBy: (how) => { state.sort = how; changed(); },
    tour
  };
})();
