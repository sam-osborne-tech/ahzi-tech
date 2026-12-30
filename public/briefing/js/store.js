/* The work on each note: decisions, versions and the audit trail. It lives only in this browser. */
(function () {
  'use strict';
  const KEY = 'ahzi-briefing-example';
  const PERSON = 'Reviewer, made up';
  const { common, crises: raw } = window.BriefingData;
  const crises = raw.map(c => window.Checks.prepare(c, common.gazetteer));
  const byId = Object.fromEntries(crises.map(c => [c.id, c]));

  // every paragraph of a note in its order, with the name that the page and the history use
  for (const c of crises) {
    c.paras = [Object.assign(c.note.facts, { section: 'Key Facts', label: 'Key Facts' })];
    for (const section of c.note.sections) {
      section.paras.forEach((p, i) => c.paras.push(Object.assign(p, {
        section: section.title,
        label: section.paras.length > 1 ? `${section.title}, paragraph ${i + 1}` : section.title
      })));
    }
    c.para = Object.fromEntries(c.paras.map(p => [p.id, p]));
  }

  const copy = value => JSON.parse(JSON.stringify(value));
  const now = () => new Date().toISOString();

  function fresh(c) {
    const paras = {};
    for (const p of c.paras) paras[p.id] = { state: 'open', why: '', at: '', s: copy(p.s), notes: [], undo: [] };
    return { status: 'draft', v: 1, seconds: 0, paras, versions: [], log: [], second: null, approved: null };
  }

  /* Old or damaged work is dropped, not repaired. */
  function sound(w, c) {
    const text = x => typeof x === 'string';
    const sentence = s => s && text(s.id) && text(s.t) && text(s.k) && Array.isArray(s.p) && s.p.length && s.p.every(id => c.passage[id]);
    const sentences = s => Array.isArray(s) && s.length > 0 && s.every(sentence);
    const some = (list, test) => Array.isArray(list) && list.length > 0 && list.every(test), any = (list, test) => Array.isArray(list) && list.every(test);
    return !!w && Number.isInteger(w.v) && Number.isFinite(w.seconds) && w.seconds >= 0 &&
      (w.status === 'draft' || (w.status === 'approved' && !!w.approved && text(w.approved.at) && Number.isInteger(w.approved.v))) &&
      (w.second === null || (!!w.second && text(w.second.at) && text(w.second.why))) &&
      some(w.versions, v => v && Number.isInteger(v.v) && text(v.at) && text(v.what) && v.paras && c.paras.every(p => v.paras[p.id] && some(v.paras[p.id].s, s => Array.isArray(s) && s.every(text)))) &&
      some(w.log, e => e && ['at', 'act', 'para', 'before', 'after', 'why'].every(k => text(e[k]))) && !!w.paras &&
      c.paras.every(p => { const x = w.paras[p.id]; return x && ['open', 'approved', 'rejected'].includes(x.state) && text(x.why) && text(x.at) && sentences(x.s) && any(x.notes, n => n && text(n.t) && text(n.at)) && any(x.undo, u => u && sentences(u.s)); });
  }

  let kept = true, works = {};
  function load() {
    works = {};
    try {
      const saved = JSON.parse(window.localStorage.getItem(KEY) || 'null');
      if (saved && saved.rev === common.rev) for (const c of crises) if (sound(saved.works && saved.works[c.id], c)) works[c.id] = saved.works[c.id];
    } catch (e) { kept = false; }
  }
  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify({ rev: common.rev, works })); kept = true; } catch (e) { kept = false; }
  }
  load();

  /* The work on one crisis. The first call opens the draft as version 1. */
  function work(id) {
    if (!works[id]) {
      works[id] = fresh(byId[id]);
      snapshot(id, 'Draft opened');
      write(id, 'Draft opened', {});
      save();
    }
    return works[id];
  }

  function snapshot(id, what) {
    const w = works[id], paras = {};
    for (const p of byId[id].paras) paras[p.id] = { state: w.paras[p.id].state === 'rejected' ? 'rejected' : '', s: w.paras[p.id].s.map(s => [s.id, (s.lead ? s.lead + ': ' : '') + s.t]) };
    w.versions.push({ v: w.v, at: now(), what, paras });
  }

  function write(id, act, x) {
    const w = works[id];
    w.log.push({ at: now(), v: w.v, act, para: x.para ? byId[id].para[x.para].label : '', before: x.before || '', after: x.after || '', why: x.why || '' });
  }

  /* Every action goes through here. An action that changes the text makes a new version. */
  function act(id, name, x, change) {
    const w = work(id);
    if (change) change(w);
    if (x && x.text) { w.v += 1; snapshot(id, name + (x.para ? ': ' + byId[id].para[x.para].label : '')); }
    write(id, name, x || {});
    save();
  }

  const remember = p => { p.undo.push({ state: p.state, why: p.why, at: p.at, s: copy(p.s) }); };

  function startOver(id) { delete works[id]; save(); return work(id); }

  /* Runs the checks on a paragraph. A sentence that is held back can no longer show a conflict for its neighbours. */
  let prints = {};
  const setPrints = x => { prints = x; };
  const words = s => (s.lead ? s.lead + ': ' : '') + s.t;
  function checked(id, pid) {
    const list = work(id).paras[pid].s;
    let good = list.slice(), results = new Map();
    for (;;) {
      for (const s of good) results.set(s, window.Checks.run(s, byId[id], good.filter(x => x !== s).map(words), prints[id]));
      const next = good.filter(s => results.get(s).ok);
      if (next.length === good.length) break;
      good = next;
    }
    return list.map(s => ({ s, r: results.get(s), ok: results.get(s).ok }));
  }

  /* The note as it stands: only what is not rejected and not held back. Page, print, Word file and list use this one model. */
  function model(id) {
    const c = byId[id], w = work(id), order = [], used = new Map();
    const number = src => { if (!used.has(src)) { order.push(src); used.set(src, order.length); } return used.get(src); };
    const paragraph = p => {
      const x = w.paras[p.id];
      const lines = checked(id, p.id).map(y => Object.assign(y, { refs: y.ok && x.state !== 'rejected' ? [...new Set(y.s.p.map(q => number(c.passage[q].src)))] : [] }));
      return { id: p.id, label: p.label, about: p.about, state: x.state, why: x.why, at: x.at, notes: x.notes, undo: x.undo.length, lines, shown: x.state === 'rejected' ? [] : lines.filter(y => y.ok) };
    };
    const facts = paragraph(c.note.facts);
    const sections = c.note.sections.map(s => ({ title: s.title, paras: s.paras.map(paragraph) }));
    const all = [facts].concat(...sections.map(s => s.paras));
    return {
      c, w, facts, sections, all,
      sources: order.map((src, i) => Object.assign({ n: i + 1 }, c.src[src])),
      open: all.filter(p => p.state === 'open').length,
      rejected: all.filter(p => p.state === 'rejected').length,
      failed: all.filter(p => p.state !== 'rejected').reduce((n, p) => n + p.lines.length - p.shown.length, 0)
    };
  }

  /* Another tab has worked on a note. The clock alone is no reason to draw the page again. */
  const state = () => crises.map(c => (works[c.id] ? works[c.id].log.length + works[c.id].status + (works[c.id].log[0] || {}).at : '')).join();
  window.addEventListener('storage', e => { if (e.key === KEY) { const before = state(); load(); if (state() !== before) window.dispatchEvent(new CustomEvent('work-changed')); } });

  window.Store = { PERSON, common, crises, byId, work, act, save, remember, startOver, checked, model, setPrints, words, copy, keeps: () => kept };
})();
