/* The six screens. The address after # says which screen, which crisis and which sentence, so the back button works. */
(function () {
  'use strict';
  const { h, icon, inWords, cap, many, outside } = window.Dom;
  const { Store, Files, Figures, Checks } = window;
  const { common, crises, byId } = Store;

  const STEPS = [['alert', 'Alert'], ['sources', 'Sources'], ['note', 'Note'], ['history', 'History'], ['export', 'Export'], ['break', 'Try to Break It']];
  const LANGUAGE = { en: 'English', fr: 'French', es: 'Spanish', pt: 'Portuguese' };
  const CODE = { English: 'en', French: 'fr', Spanish: 'es', Portuguese: 'pt' };
  const LIMIT = 15 * 60, LONGEST = 400;
  const main = document.getElementById('main'), live = document.getElementById('live'), printed = document.getElementById('print');
  const wide = window.matchMedia('(min-width: 1000px)');

  const view = { step: '', crisis: '', pick: '' };
  const prints = Object.fromEntries(crises.map(c => [c.id, {}])); // passage -> same | changed | unknown
  let form = null;      // the form that is open: { at: paragraph or 'note' or 'trail', type }
  let said = null;      // the message under a paragraph after an action: { at, text, good }
  let compare = null;   // the two versions on the History screen
  let tried = null;     // the results of the eight planted sentences
  let asked = false;    // Approve Note was pressed while it is closed
  let own = null;       // the visitor's own sentence: { crisis, passage, text, error, result }

  const announce = text => { live.textContent = ''; setTimeout(() => { live.textContent = text; }, 60); };
  const address = (step, crisis, pick) => '#' + [step, crisis, pick].filter(Boolean).join('/');
  const go = (step, crisis, pick) => { location.hash = address(step, crisis === undefined ? view.crisis : crisis, pick); };
  const button = (text, onclick, props) => h('button', Object.assign({ type: 'button', onclick }, props), text);
  const clock = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const tag = (text, kind) => h('span', { cls: 'tag tag-' + kind }, text);
  const slug = s => s.toLowerCase().replace(/[^a-z]+/g, '-');

  /* ---------- Parts that several screens use ---------- */

  function head(title, lead, action, choose) {
    return h('div', { cls: 'head' },
      h('div', { cls: 'head-text' }, h('h2', { id: 'title', tabindex: '-1' }, title), lead && h('p', { cls: 'lead' }, lead)),
      h('div', { cls: 'head-acts' }, choose && switcher(), action));
  }

  function switcher() {
    const now = view.crisis || crises[0].id;
    return h('label', { cls: 'switch' }, h('span', {}, 'Crisis'),
      h('select', { 'data-key': 'crisis', onchange: e => go(view.step, e.target.value) }, crises.map(c => h('option', { value: c.id, selected: c.id === now }, c.name))));
  }

  const next = (text, step) => button(text, () => go(step), { cls: 'main', 'data-key': 'next' });

  /* A text with some stretches marked: [{at, end, cls}] */
  function marked(text, spots) {
    const out = [];
    let at = 0;
    for (const s of spots.slice().sort((a, b) => a.at - b.at)) {
      if (s.at < at) continue;
      out.push(text.slice(at, s.at), h('mark', { cls: s.cls || null }, text.slice(s.at, s.end)));
      at = s.end;
    }
    return out.concat(text.slice(at));
  }

  function checklist(r) {
    const words = { pass: 'Passed', fail: 'Failed', none: 'Not needed here', unknown: 'Not checked' };
    return h('ol', { cls: 'checks' }, r.items.map(x => h('li', { cls: x.state },
      icon({ pass: 'tick', fail: 'cross', none: 'dash', unknown: 'ask' }[x.state]),
      h('span', {}, h('b', {}, x.name), ' ', h('span', { cls: 'checks-word' }, words[x.state] + '.'), x.state === 'fail' ? ' ' + x.why : ''))));
  }

  const brief = s => s.brief || s.pub;

  /* ---------- 1. Alert ---------- */

  const fillIn = (c, text) => text.replace('{Reports}', cap(inWords(Figures.reports(c).length))).replace('{origins}', inWords(c.origins.length));

  function alertScreen() {
    const c = byId[view.crisis];
    return [
      head('Choose a Crisis', 'Three crises from November and December 2026, with the texts that were open to read. Each one holds a trap, and the trap is real.'),
      h('ul', { cls: 'cards' }, crises.map(x => h('li', {}, h('a', { cls: 'card', href: address('alert', x.id), 'aria-current': c === x ? 'true' : null, 'aria-labelledby': 'name-' + x.id, 'aria-describedby': 'watch-' + x.id, 'data-key': 'card-' + x.id },
        h('span', { cls: 'card-fig', 'data-fig': 'trap', 'data-of': x.id }),
        h('span', { cls: 'card-text' },
          h('strong', { id: 'name-' + x.id }, x.name),
          h('span', { cls: 'card-line' }, x.type, h('br'), x.when, h('br'), 'Sources in ' + Checks.list(x.langs)),
          h('span', { cls: 'card-watch', id: 'watch-' + x.id }, h('b', {}, 'Watch For'), ' ', fillIn(x, x.watch))))))),
      c && alertPanel(c)
    ];
  }

  function alertPanel(c) {
    // the words of the alert from which a field was filled carry the letter of that field
    const letters = 'abcdef', quotes = c.alert.fields.map(f => f[2]).filter(Boolean);
    const line = text => {
      const spots = quotes.map((q, i) => ({ at: text.indexOf(q), len: q.length, l: letters[i] })).filter(s => s.at >= 0).sort((a, b) => a.at - b.at);
      const out = []; let at = 0;
      for (const s of spots) { out.push(...gone(text.slice(at, s.at)), h('mark', {}, text.slice(s.at, s.at + s.len), h('sup', {}, s.l))); at = s.at + s.len; }
      return out.concat(gone(text.slice(at)));
    };
    const gone = text => text.split(/(\[[a-z ]+ removed\])/).map(x => (/^\[/.test(x) ? h('span', { cls: 'gone' }, x) : x));
    return h('section', { cls: 'alert', id: 'alert', 'aria-labelledby': 'alert-title' },
      h('div', { cls: 'alert-mail' },
        h('div', { cls: 'row' }, h('h3', { id: 'alert-title', tabindex: '-1' }, 'The Alert: ' + c.name), tag('Made Up', 'made')),
        h('p', { cls: 'quiet' }, `${c.alert.from}, ${c.alert.at}`),
        h('div', { cls: 'letter' }, c.alert.text.map(t => h('p', {}, line(t)))),
        h('p', { cls: 'quiet' }, 'Names, telephone numbers and mail addresses are taken out before any other step.')),
      h('div', { cls: 'alert-fields' },
        h('h3', {}, 'What the Platform Filled In'),
        h('dl', { cls: 'fields' }, c.alert.fields.map(([label, value, quote, other]) => h('div', {}, h('dt', {}, label), h('dd', {}, value, h('span', { cls: 'quiet' }, quote ? ['From the alert, mark ', h('b', {}, letters[quotes.indexOf(quote)])] : other))))),
        h('p', {}, 'An alert only tells the platform where to look. It is never used as evidence.'),
        next('Read the Sources', 'sources')));
  }

  /* ---------- 2. Sources ---------- */

  function sourcesScreen(c) {
    const reports = Figures.reports(c), data = c.sources.filter(s => s.data), aside = c.sources.filter(s => s.kind === 'Set Aside');
    const big = c.conflicts.find(k => k.big), langs = [...new Set(reports.map(s => s.lang))];
    const cell = (label, ...kids) => h('td', { 'data-label': label }, h('span', {}, kids));
    const row = s => h('tr', {},
      h('th', { scope: 'row' }, h('strong', {}, s.pub), h('span', { lang: CODE[s.lang] }, s.title), (s.note || s.why || s.hint) && h('span', { cls: 'quiet' }, [s.note || s.why, s.hint].filter(Boolean).join(' '))),
      cell('Kind', tag(s.kind, slug(s.kind))), cell('Language', s.lang), cell('Published', s.published), cell('Data as of', s.asOf), cell('Covers', s.covers), cell('Terms', s.terms),
      cell('Original', outside(s.url, 'Open Original', { 'aria-label': `Open Original: ${s.pub}, ${s.title} (opens in a new tab)` }), h('span', { cls: 'quiet' }, `Read on ${s.read}`)));
    const group = (title, count, list, cls) => list.length > 0 && h('tbody', { cls }, h('tr', { cls: 'tie' }, h('th', { scope: 'rowgroup', colspan: 8 }, h('span', {}, h('strong', {}, title), h('span', {}, count)))), list.map(row));
    const total = (n, what) => h('li', {}, h('b', {}, n), ' ', what);

    return [
      head('Sources', null, next('Show the Draft', 'note'), true),
      h('p', { cls: 'claim' }, `${cap(inWords(reports.length))} reports rest on ${inWords(c.origins.length)} origins.`),
      h('ul', { cls: 'totals', 'aria-label': 'Totals, counted by this page' },
        total(reports.length, reports.length === 1 ? 'report' : 'reports'), total(c.origins.length, 'origins'), total(langs.length, langs.length === 1 ? 'language' : 'languages'),
        total(data.length, data.length === 1 ? 'data source' : 'data sources'), total(aside.length, 'set aside'), total(common.notReachable.length, 'not reachable')),
      h('div', { cls: 'figures' },
        h('figure', {}, h('figcaption', {}, h('h3', {}, 'Reports and Their Origins')), h('div', { 'data-fig': 'origins', 'data-of': c.id }), h('p', {}, 'Texts with one origin repeat each other. They count once and confirm nothing.')),
        h('figure', {}, h('figcaption', {}, h('h3', {}, big.title)), h('div', { 'data-fig': 'big', 'data-of': c.id }), h('p', {}, big.does))),
      h('h3', { id: 'read' }, 'What Was Read'),
      h('table', { cls: 'wide sources', 'aria-labelledby': 'read' },
        h('thead', {}, h('tr', {}, ['Source', 'Kind', 'Language', 'Published', 'Data as of', 'Covers', 'Terms', 'Original'].map(x => h('th', { scope: 'col' }, x)))),
        c.origins.map(o => { const list = reports.filter(s => s.origin === o.id); return group(o.name, `${cap(inWords(list.length))} ${list.length === 1 ? 'text' : 'texts'}, one origin`, list, 'origin'); }),
        group('Data Sources', 'Figures, not reports', data, 'data'), group('Set Aside', 'Not used as evidence', aside, 'aside')),
      h('h3', {}, 'Where the Sources Disagree'),
      h('ul', { cls: 'conflicts' }, c.conflicts.map(k => h('li', {}, conflict(k, 'h4')))),
      h('h3', {}, 'What Could Not Be Reached'),
      h('dl', { cls: 'unreached' }, common.notReachable.map(([name, why]) => h('div', {}, h('dt', {}, name, ' ', tag('Not Reachable', 'not-reachable')), h('dd', {}, why)))),
      h('div', { cls: 'foot-act' }, button('Show the Draft', () => go('note'), { cls: 'main' }))
    ];
  }

  const conflict = (k, level) => [h(level, {}, k.title), h('dl', {}, k.values.filter(v => v.show).map(v => h('div', {}, h('dt', {}, v.show), h('dd', {}, v.by)))), h('p', {}, k.does)];

  /* ---------- 3. Note ---------- */

  let model = null; // the model behind the Note screen that is on show

  function noteScreen(c) {
    const m = model = Store.model(c.id), { w } = m, decided = m.all.length - m.open;
    const state = w.status === 'approved' ? ['Approved', 'done'] : w.second ? ['With a second reader', 'second'] : ['Draft', 'draft'];
    const held = c.held.length + m.failed;
    const reason = w.second ? 'The note is with a second reader. Take it back before you approve it.' : m.open ? `${cap(inWords(m.open))} ${m.open === 1 ? 'paragraph is' : 'paragraphs are'} still open. Decide on each paragraph first.` : m.all.every(p => !p.shown.length) ? 'Every paragraph is rejected, so there is nothing to approve.' : '';
    const st = Files.status(m);
    return [
      head('Note', null, next(w.status === 'approved' ? 'Export the Note' : 'Open Export', 'export'), true),
      h('section', { cls: 'bar', 'aria-label': 'State of the note' },
        h('ul', { cls: 'bar-facts' },
          h('li', {}, tag(...state), ` Version ${w.v}`),
          h('li', {}, h('b', {}, `${decided} of ${m.all.length}`), ' paragraphs decided', w.status !== 'approved' && m.open ? [' ', button('Next Open One', () => nextOpen(m), { cls: 'link', 'data-key': 'next-open' })] : ''),
          h('li', {}, jump('held', h('b', {}, held), ' held back')),
          h('li', {}, jump('conflicts', h('b', {}, c.conflicts.length), ' conflicts')),
          h('li', { cls: 'clock' + (w.seconds > LIMIT ? ' late' : ''), id: 'clock' }, clockText(w))),
        w.status === 'approved'
          ? h('div', { cls: 'bar-acts' }, button('Reopen the Note', () => reopenNote(c), { 'data-key': 'reopen-note' }))
          : h('div', { cls: 'bar-acts' },
            w.second ? button('Take Back', () => takeBack(c), { 'data-key': 'second' }) : button('Escalate', () => open('note', 'second'), { 'data-key': 'second', 'aria-expanded': String(isOpen('note', 'second')) }),
            button('Approve Note', () => approveNote(c, reason), { cls: 'main', 'aria-disabled': reason ? 'true' : null, 'aria-describedby': reason ? 'why-closed' : null, 'data-key': 'approve-note' })),
        w.second && h('p', { cls: 'bar-line' }, `With a second reader since ${Files.when(w.second.at)}. Reason: ${w.second.why}`),
        w.status === 'approved' && h('p', { cls: 'bar-line' }, `${st.short}, ${st.more}.`),
        w.status !== 'approved' && reason && h('p', { cls: asked ? 'bar-line why' : 'sr', id: 'why-closed' }, reason),
        isOpen('note', 'second') && reasonForm('Why should a second reader look at it?', 'Send to a Second Reader', text => { Store.act(c.id, 'Escalated', { why: text }, x => { x.second = { why: text, at: now() }; }); done('[data-key="second"]', 'The note is with a second reader. It cannot be approved until you take it back.'); })),
      h('div', { cls: 'desk' },
        h('div', { cls: 'desk-left' }, paper(m, st), heldList(c, m), conflictList(c, m)),
        h('aside', { cls: 'proof', id: 'proof', role: 'region', 'aria-label': 'Evidence', tabindex: '-1' }))
    ];
  }

  /* A link to a list further down on the same screen */
  const jump = (id, ...kids) => h('a', { href: '#' + id, onclick: e => { e.preventDefault(); reveal(document.getElementById(id)); } }, kids);

  const clockText = w => [w.seconds > LIMIT ? 'Over the limit: ' : 'Your time: ', h('b', {}, clock(w.seconds)), ` of ${clock(LIMIT)}`];

  function paper(m, st) {
    return h('article', { cls: 'paper', 'aria-labelledby': 'paper-title' },
      h('p', { cls: 'paper-mark' }, h('b', {}, st.short), h('span', {}, st.more)),
      h('h3', { id: 'paper-title' }, m.c.title),
      h('p', { cls: 'quiet' }, 'Click a sentence to see its evidence. Sentences without a word behind them were counted or seen by the source.'),
      block(m, m.facts),
      m.sections.map(s => [h('h4', {}, s.title), s.paras.map(p => block(m, p))]),
      h('h4', {}, 'Sources'),
      h('ol', { cls: 'refs' }, m.sources.map(s => h('li', { id: 'ref-' + s.n }, h('span', {}, s.pub + '. ', outside(s.url, s.title, { lang: CODE[s.lang] }), '. ', h('span', { cls: 'quiet' }, Files.sourceLine(m, s)))))));
  }

  /* One sentence as a link to its evidence */
  function sentence(s, r, refs) {
    const bad = r.numbers.concat(r.dates || [], r.names || []).filter(x => x.bad).map(x => ({ at: x.at, end: x.end || x.at + (x.text || x.word).length, cls: 'bad' }));
    return [
      h('a', { cls: 's', href: address('note', view.crisis, s.id), 'data-s': s.id, 'aria-current': view.pick === s.id ? 'true' : null, onclick: pickSentence, onkeydown: moveSentence }, bad.length ? marked(s.t, bad) : s.t),
      refs.length ? h('sup', {}, h('span', { cls: 'sr' }, ' Source '), refs.join(', ')) : '',
      s.k === 'Observed' ? '' : [' ', h('span', { cls: 'kind' }, s.k)]
    ];
  }

  function block(m, p) {
    const { c, w } = m, locked = w.status === 'approved', mine = isOpen(p.id);
    const good = p.state === 'rejected' ? p.lines : p.shown, failed = p.state === 'rejected' ? [] : p.lines.filter(y => !y.ok);
    const text = p.id === 'facts'
      ? h('dl', { cls: 'facts' }, good.map(y => h('div', {}, h('dt', {}, y.s.lead), h('dd', {}, sentence(y.s, y.r, y.refs)))))
      : good.length ? h('p', { cls: 'text' }, good.map(y => [sentence(y.s, y.r, y.refs), ' '])) : '';
    const act = (label, run, key, more) => button(label, run, Object.assign({ 'data-key': `${p.id}-${key}`, 'aria-label': `${label}: ${p.label}` }, more));
    const opens = type => ({ 'aria-expanded': String(isOpen(p.id, type)) });
    const acts = locked ? [] : p.state === 'open' ? [
      act('Approve', () => approve(c, p, failed), 'approve', { cls: 'yes' }), act('Edit', () => open(p.id, 'edit'), 'edit', opens('edit')), act('Reject', () => open(p.id, 'reject'), 'reject', opens('reject')),
      act('Ask for More', () => askMore(c, p), 'more', opens('more')), act('Comment', () => open(p.id, 'comment'), 'comment', opens('comment')),
      p.undo && !failed.length ? act('Undo', () => undo(c, p.id), 'undo') : ''
    ] : [act('Reopen', () => reopen(c, p), 'reopen'), act('Comment', () => open(p.id, 'comment'), 'comment', opens('comment'))];
    return h('div', { cls: `para ${p.state}`, id: 'p-' + p.id, role: 'group', 'aria-label': p.label, tabindex: '-1' },
      text,
      failed.map(y => h('div', { cls: 'held' },
        h('p', { cls: 'held-head' }, icon('stop'), 'Held Back'), h('p', { cls: 'text' }, y.s.lead ? h('b', {}, y.s.lead + ': ') : '', sentence(y.s, y.r, [])), h('p', {}, y.r.why.join(' ')),
        !locked && h('div', { cls: 'acts' }, p.undo ? act('Undo', () => undo(c, p.id), 'undo', { cls: 'yes' }) : '', act('Edit Again', () => open(p.id, 'edit'), 'again'), act('Leave Out', () => leaveOut(c, p.id, y.s.id), 'out-' + y.s.id)))),
      p.state !== 'open' && h('p', { cls: 'decided' }, icon(p.state === 'approved' ? 'tick' : 'cross'), h('b', {}, p.state === 'approved' ? 'Approved' : 'Rejected'), ` ${Files.when(p.at)}`, p.why && `. Reason: ${p.why}`),
      acts.length ? h('div', { cls: 'acts' }, acts) : '',
      said && said.at === p.id && h('p', { cls: 'said' + (said.good ? '' : ' no') }, said.text),
      mine && { edit: editForm, reject: rejectForm, more: moreForm, comment: commentForm }[form.type](c, p),
      p.notes.length ? h('ul', { cls: 'comments' }, p.notes.map(n => h('li', {}, h('b', {}, 'Comment'), ` ${Files.when(n.at)}`, h('br'), n.t))) : '',
      h('div', { cls: 'slot' }));
  }

  function heldList(c, m) {
    const start = c.held.map(s => ({ s, r: Checks.run(s, c, [], prints[c.id]) }));
    const later = [].concat(...m.all.filter(p => p.state !== 'rejected').map(p => p.lines.filter(y => !y.ok)));
    const item = (y, when) => h('li', { id: 'p-' + y.s.id }, h('p', { cls: 'text' }, sentence(y.s, y.r, [])), h('p', {}, y.r.why.join(' ')), h('p', { cls: 'quiet' }, when), h('div', { cls: 'slot' }));
    return h('section', { cls: 'heldlist', id: 'held', 'aria-labelledby': 'held-title', tabindex: '-1' },
      h('h3', { id: 'held-title' }, 'Held Back'),
      h('p', { cls: 'quiet' }, 'These sentences have no usable support. They do not go into the note.'),
      h('ul', {}, start.map(y => item(y, 'Held back from the start')), later.map(y => h('li', {}, h('p', { cls: 'text' }, y.s.t), h('p', {}, y.r.why.join(' ')), h('p', { cls: 'quiet' }, 'Held back after your change')))));
  }

  /* Every conflict, with the way to the sentence that shows most of it */
  function conflictList(c, m) {
    const lines = [].concat(...m.all.filter(p => p.state !== 'rejected').map(p => p.lines), c.held.map(s => ({ s, r: Checks.run(s, c, [], prints[c.id]) })));
    const best = k => lines.filter(x => conflictsOf(x.s, x.r, c).includes(k)).map(x => ({ s: x.s, n: 2 * valuesShown(k, x.s, x.r, c) + x.s.p.includes(k.values[0].p) })).sort((a, b) => b.n - a.n)[0];
    return h('section', { cls: 'conflictlist', id: 'conflicts', 'aria-labelledby': 'conflicts-title', tabindex: '-1' },
      h('h3', { id: 'conflicts-title' }, 'Where the Sources Disagree'),
      h('ul', { cls: 'conflicts' }, c.conflicts.map(k => {
        const y = best(k);
        return h('li', {}, conflict(k, 'h4'), y && h('p', {}, h('a', { href: address('note', c.id, y.s.id), onclick: e => { e.preventDefault(); toSentence(y.s.id); } }, 'See the Sentence', h('span', { cls: 'sr' }, ': ' + k.title))));
      })));
  }

  /* ----- Actions on a paragraph ----- */

  const isOpen = (at, type) => !!form && form.at === at && (!type || form.type === type);
  function open(at, type) {
    const close = isOpen(at, type);
    form = close ? null : { at, type }; said = null;
    refresh(close ? `[data-key="${at === 'note' ? type : at + '-' + type}"]` : '.form textarea, .form button');
  }
  /* Closes the form, shows the result and says it aloud. */
  function done(focus, text, at, good) {
    form = null; said = at ? { at, text, good: good !== false } : null;
    refresh(focus); if (text) announce(text);
  }
  const now = () => new Date().toISOString();
  const all = list => list.map(Store.words).join(' ');

  function approve(c, p, failed) {
    if (failed.length) { done(`[data-key="${p.id}-approve"]`, 'A sentence is held back. Undo it, edit it again or leave it out. Then you can approve the paragraph.', p.id, false); return; }
    Store.act(c.id, 'Approved', { para: p.id }, w => Object.assign(w.paras[p.id], { state: 'approved', at: now(), why: '' }));
    done(`[data-key="${p.id}-reopen"]`, ''); announce(`Approved: ${p.label}`);
  }
  function reopen(c, p) {
    Store.act(c.id, 'Reopened', { para: p.id, text: p.state === 'rejected' }, w => Object.assign(w.paras[p.id], { state: 'open', at: '', why: '' }));
    done(`[data-key="${p.id}-approve"]`, ''); announce(`Open again: ${p.label}`);
  }
  function undo(c, pid) {
    const p = Store.work(c.id).paras[pid], was = p.s, last = p.undo.pop();
    if (!last) return;
    const only = (a, b) => all(a.filter(s => !b.some(x => x.id === s.id && x.t === s.t)));
    Object.assign(p, { s: last.s, state: 'open', why: '', at: '' });
    Store.act(c.id, 'Undone', { para: pid, text: true, before: only(was, p.s), after: only(p.s, was) });
    done(`[data-key="${pid}-edit"]`, `Undone. The earlier text is back as version ${Store.work(c.id).v}.`, pid);
  }
  function leaveOut(c, pid, sid) {
    const p = Store.work(c.id).paras[pid], s = p.s.find(x => x.id === sid);
    if (p.s.length === 1) { done(`[data-key="${pid}-reject"]`, 'This is the only sentence of the paragraph. Reject the paragraph instead.', pid, false); return; }
    Store.remember(p); p.s = p.s.filter(x => x !== s); p.state = 'open';
    const failed = Store.checked(c.id, pid).filter(y => !y.ok);
    Store.act(c.id, 'Sentence left out', { para: pid, text: true, before: Store.words(s), why: failed.map(y => `“${Store.words(y.s)}” is now held back. ${y.r.why.join(' ')}`).join(' ') });
    done(`[data-key="${pid}-edit"]`, failed.length ? 'The sentence is out. Another sentence needed it and is now held back.' : 'The sentence is out.', pid, !failed.length);
  }

  /* A form with one or more text fields. save(values, fail) gets the texts without blanks at the ends. */
  function fieldForm({ title, fields, action, save, more }) {
    const error = h('p', { cls: 'error', role: 'alert' }), id = 'f-' + (form.at || '') + '-' + form.type;
    const boxes = fields.map((f, i) => h('textarea', { id: `${id}-${i}`, rows: f.rows || 2, value: f.value || '', 'aria-describedby': id + '-error' }));
    error.id = id + '-error';
    const grow = b => { b.style.height = 'auto'; b.style.height = b.scrollHeight + 2 + 'px'; };
    boxes.forEach(b => b.addEventListener('input', () => grow(b)));
    requestAnimationFrame(() => { boxes.forEach(grow); roomForBar(); });
    const fail = (i, text) => { boxes.forEach((b, j) => (j === i ? b.setAttribute('aria-invalid', 'true') : b.removeAttribute('aria-invalid'))); error.textContent = text; boxes[i].focus(); };
    const submit = e => { if (e) e.preventDefault(); error.textContent = ''; save(boxes.map(b => b.value.replace(/\s+/g, ' ').trim()), fail); };
    const origin = form.at === 'note' ? 'second' : `${form.at}-${form.type}`;
    const close = () => { form = null; refresh(`[data-key="${origin}"]`); };
    return h('form', { cls: 'form', novalidate: true, 'aria-label': title, onsubmit: submit, onkeydown: e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e); } },
      h('p', { cls: 'form-title' }, title),
      fields.map((f, i) => h('div', { cls: 'field' }, h('label', { for: `${id}-${i}` }, f.label), boxes[i], f.under || '')),
      more || '', error, h('div', { cls: 'acts' }, h('button', { type: 'submit', cls: 'main' }, action), button('Cancel', close)));
  }
  const reasonForm = (title, action, save) => fieldForm({ title, action, fields: [{ label: 'Reason' }], save: ([t], fail) => (!t ? fail(0, 'Write a reason. It goes into the history.') : t.length > LONGEST ? fail(0, tooLong(t)) : save(t)) });
  const tooLong = t => `This text has ${t.length} characters. Keep it under ${LONGEST}.`;

  function editForm(c, p) {
    const list = Store.work(c.id).paras[p.id].s;
    return fieldForm({
      title: 'Edit: ' + p.label, action: 'Save and Check',
      fields: list.map((s, i) => ({ label: s.lead || `Sentence ${i + 1}`, value: s.t, rows: 1, under: list.length > 1 && button('Leave Out', () => leaveOut(c, p.id, s.id), { cls: 'link', 'aria-label': `Leave Out: ${s.lead || 'Sentence ' + (i + 1)}` }) })),
      more: h('p', { cls: 'quiet' }, 'The checks run when you save. They compare numbers, dates and names with the linked passages. They do not understand meaning.'),
      save: (texts, fail) => {
        const empty = texts.findIndex(t => !t), long = texts.findIndex(t => t.length > LONGEST);
        if (empty >= 0) return fail(empty, 'This sentence is empty. Write one, or press Leave Out.');
        if (long >= 0) return fail(long, tooLong(texts[long]));
        const changed = list.map((s, i) => ({ s, t: texts[i] })).filter(x => x.t !== x.s.t);
        if (!changed.length) return fail(0, 'Nothing has changed. Change a sentence or press Cancel.');
        const x = Store.work(c.id).paras[p.id], before = all(changed.map(y => y.s));
        Store.remember(x); changed.forEach(y => { y.s.t = y.t; }); x.state = 'open';
        const failed = Store.checked(c.id, p.id).filter(y => !y.ok), v = Store.work(c.id).v + 1;
        Store.act(c.id, failed.length ? 'Edited, held back' : 'Edited', { para: p.id, text: true, before, after: all(changed.map(y => y.s)), why: failed.map(y => y.r.why.join(' ')).join(' ') });
        view.pick = (failed.find(y => changed.some(z => z.s === y.s)) || failed[0] || { s: changed[0].s }).s.id;
        history.replaceState(null, '', address('note', c.id, view.pick));
        if (failed.length) done(`[data-key="${p.id}-undo"]`, ''); else done(`[data-key="${p.id}-approve"]`, `Saved as version ${v}. Numbers, dates and names agree with the passages. Now read the sentence against its passage: the checks do not understand meaning.`, p.id);
        if (failed.length) announce('Held back. ' + failed.map(y => y.r.why.join(' ')).join(' '));
      }
    });
  }

  const rejectForm = (c, p) => reasonForm('Reject: ' + p.label, 'Reject the Paragraph', text => {
    Store.act(c.id, 'Rejected', { para: p.id, text: true, before: all(p.lines.map(y => y.s)), why: text }, w => Object.assign(w.paras[p.id], { state: 'rejected', why: text, at: now() }));
    done(`[data-key="${p.id}-reopen"]`, ''); announce(`Rejected: ${p.label}. The paragraph is out of the note.`);
  });

  const commentForm = (c, p) => fieldForm({ title: 'Comment: ' + p.label, action: 'Save the Comment', fields: [{ label: 'Comment' }], save: ([t], fail) => {
    if (!t) return fail(0, 'Write a comment first.');
    if (t.length > LONGEST) return fail(0, tooLong(t));
    Store.act(c.id, 'Commented', { para: p.id, after: t }, w => w.paras[p.id].notes.push({ t, at: now() }));
    done(`[data-key="${p.id}-comment"]`, ''); announce('Comment saved.');
  } });

  function askMore(c, p) {
    if (!isOpen(p.id, 'more')) Store.act(c.id, 'Asked for more', { para: p.id });
    open(p.id, 'more');
  }
  function moreForm(c, p) {
    const used = new Set([].concat(...Object.values(Store.work(c.id).paras).map(x => x.s.map(s => s.id))));
    const free = c.more.filter(x => x.about === p.about && !used.has(x.id));
    return h('div', { cls: 'form more' },
      h('p', { cls: 'form-title' }, free.length ? 'Passages on This Subject That the Draft Did Not Use' : 'No Further Passage'),
      free.map(x => { const q = c.passage[x.p[0]]; return h('div', { cls: 'extra' }, h('p', { cls: 'text' }, x.t), h('blockquote', { lang: q.lang }, q.text), h('p', { cls: 'quiet' }, `${brief(c.src[q.src])}, ${c.src[q.src].published}`), button('Add to the Paragraph', () => addMore(c, p, x), { 'aria-label': 'Add to the Paragraph: ' + x.t })); }),
      h('p', {}, free.length ? 'Your request is in the history. The real platform would also start a new search.' : 'This example holds no other passage on this subject. Your request is in the history. The real platform would start a new search.'),
      h('div', { cls: 'acts' }, button('Close', () => { form = null; refresh(`[data-key="${p.id}-more"]`); })));
  }
  function addMore(c, p, x) {
    const q = Store.work(c.id).paras[p.id], s = { id: x.id, t: x.t, k: x.k, p: x.p.slice() };
    if (p.id === 'facts') s.lead = 'Also';
    Store.remember(q); q.s.push(s); q.state = 'open';
    Store.act(c.id, 'Passage added', { para: p.id, text: true, after: x.t });
    view.pick = s.id; history.replaceState(null, '', address('note', c.id, s.id));
    done(`[data-key="${p.id}-approve"]`, `Added as version ${Store.work(c.id).v}.`, p.id);
  }

  /* ----- Actions on the note ----- */

  function approveNote(c, reason) {
    if (reason) { asked = true; refresh('[data-key="approve-note"]'); asked = false; announce(reason); return; }
    Store.act(c.id, 'Note approved', {}, w => { w.status = 'approved'; w.approved = { at: now(), v: w.v }; });
    done('[data-key="next"]', ''); announce('The note is approved. You can export it now.');
  }
  function reopenNote(c) { Store.act(c.id, 'Note reopened', {}, w => { w.status = 'draft'; w.approved = null; }); done('[data-key="approve-note"]', ''); announce('The note is a draft again.'); }
  function takeBack(c) { Store.act(c.id, 'Taken back from the second reader', {}, w => { w.second = null; }); done('[data-key="second"]', ''); announce('You have the note back.'); }
  function reveal(el) { if (!el) return; el.scrollIntoView({ block: 'start' }); el.focus({ preventScroll: true }); }
  function nextOpen(m) {
    const from = m.all.findIndex(p => p.lines.some(y => y.s.id === view.pick)), list = m.all.slice(from + 1).concat(m.all.slice(0, from + 1)), p = list.find(x => x.state === 'open');
    if (p) { select((p.shown[0] || p.lines[0]).s.id); reveal(document.getElementById('p-' + p.id)); }
  }

  /* ----- Evidence ----- */

  function pickSentence(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    /* Not every browser marks a click that came from the Enter key, so the key itself counts too. */
    const keys = e.type === 'keydown' || e.detail === 0;
    select(e.currentTarget.dataset.s);
    const panel = document.getElementById('proof');
    if (keys) panel.focus({ preventScroll: true });
    if (!wide.matches) panel.scrollIntoView({ block: keys ? 'start' : 'nearest' });
  }
  function toSentence(id) {
    select(id);
    const a = main.querySelector(`a.s[data-s="${CSS.escape(id)}"]`);
    a.focus({ preventScroll: true });
    /* On a narrow screen the evidence stands under the paragraph, so the sentence goes to the top. */
    (a.closest('.facts > div') || a).scrollIntoView({ block: wide.matches ? 'center' : 'start' });
  }
  function moveSentence(e) {
    if (e.key === 'Enter' && !e.altKey && !e.repeat) { pickSentence(e); return; }
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step || e.metaKey || e.ctrlKey || e.altKey) return;
    const list = [...main.querySelectorAll('a.s')], to = list[list.indexOf(e.currentTarget) + step];
    if (to) { e.preventDefault(); select(to.dataset.s); to.focus({ preventScroll: true }); to.scrollIntoView({ block: 'nearest' }); }
  }
  function select(id) {
    view.pick = id;
    history.replaceState(null, '', address('note', view.crisis, id));
    main.querySelectorAll('a.s').forEach(a => (a.dataset.s === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    showProof();
  }

  function find(id) {
    for (const p of model.all) for (const y of p.lines) if (y.s.id === id) return { s: y.s, r: y.r, ok: y.ok };
    const s = model.c.held.find(x => x.id === id);
    return s && { s, r: Checks.run(s, model.c, [], prints[model.c.id]), ok: false };
  }

  /* The evidence stands beside the page on a wide screen and under the paragraph on a narrow one. */
  function showProof() {
    const panel = document.getElementById('proof');
    if (!panel || !model) return;
    const hit = view.pick && find(view.pick), a = hit && main.querySelector(`a.s[data-s="${CSS.escape(view.pick)}"]`);
    if (!hit) view.pick = '';
    panel.replaceChildren(...(hit ? proof(hit, model.c) : emptyProof()).flat(9).filter(Boolean));
    panel.scrollTop = 0; panel.hidden = !hit && !wide.matches;
    const home = wide.matches ? main.querySelector('.desk') : a && a.closest('.para, .heldlist li').querySelector(':scope > .slot');
    if (home && panel.parentNode !== home) home.append(panel);
  }

  const emptyProof = () => [h('h3', {}, 'Evidence'), h('p', {}, 'Click a sentence. The passage behind it appears here, with its source and its dates.'),
    h('p', {}, 'Start with the doubtful points: ', jump('conflicts', `${model.c.conflicts.length} conflicts between sources`), ' and ', jump('held', many(model.c.held.length + model.failed, 'sentence'), ' held back'), '.'),
    h('p', {}, 'Every sentence says what kind of statement it is:'),
    h('dl', { cls: 'kinds' }, Object.entries(common.kinds).map(([k, say]) => h('div', {}, h('dt', {}, k), h('dd', {}, say)))),
    h('p', { cls: 'quiet' }, 'With the keyboard: arrow keys move from sentence to sentence, Enter goes to the evidence, Escape goes back.')];

  /* Where a passage holds the figures of the sentence */
  function spots(p, r) {
    const out = [];
    for (const n of r.numbers) if (n.match && n.match.p === p.id) {
      const x = p.nums.find(y => y.as === n.match.as && y.v === n.match.v), rx = new RegExp('(?<![\\p{L}\\d]|\\d[.,])' + x.as.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\d]|[.,]\\d)', 'gu');
      const hits = [...p.text.matchAll(rx)], hit = hits[x.nth ? (x.nth < 0 ? hits.length + x.nth : x.nth - 1) : 0];
      if (hit) out.push({ at: hit.index, end: hit.index + x.as.length });
    }
    return out;
  }
  /* How many values of a conflict a sentence shows */
  function valuesShown(k, s, r, c) {
    const values = r.numbers.map(n => n.v);
    return k.values.filter(v => v.show && s.p.includes(v.p) && (
      Checks.readNumbers(v.show, c.names).numbers.some(n => values.includes(n.v)) ||
      Checks.takeDates(v.show).dates.some(d => r.dates.some(e => e.d && e.d === d.d && e.m === d.m)) ||
      (!/\d/.test(v.show) && Checks.plain(s.t).includes(Checks.plain(v.show))))).length;
  }
  const conflictsOf = (s, r, c) => c.conflicts.filter(k => (r.conflicts || []).includes(k.id) || valuesShown(k, s, r, c));
  function calcLine(id, c) {
    const k = c.calcs.find(x => x.id === id), v = Checks.calculate(k, c);
    return `${k.say} ${k.op === 'share' ? `is ${v.toFixed(1)}%` : `is ${Checks.say(v)}`}. This page worked it out.`;
  }

  function passageBox(p, c, r, i, n) {
    const s = c.src[p.src], values = r.numbers.filter(x => x.match && x.match.p === p.id).map(x => x.match.v);
    const inEnglish = p.en && Checks.readNumbers(p.en, c.names).numbers.filter(x => values.includes(x.v)).filter((x, j, l) => l.findIndex(y => y.v === x.v) === j).map(x => ({ at: x.at, end: x.at + x.text.length }));
    const others = s.origin ? Figures.reports(c).filter(x => x.origin === s.origin && x !== s).map(brief) : [];
    const print = prints[c.id][p.id] || 'unknown';
    const fact = (label, ...kids) => h('div', {}, h('dt', {}, label), h('dd', {}, kids));
    return h('section', { cls: 'passage', 'aria-label': n > 1 ? `Passage ${i + 1} of ${n}` : 'Passage' },
      n > 1 && h('p', { cls: 'count' }, `Passage ${i + 1} of ${n}`),
      p.mark && h('p', { cls: 'flag' }, icon('stop'), h('span', {}, h('b', {}, p.mark.type === 'unclear' ? 'Marked Unclear.' : 'Reported but Not Confirmed.'), ' ', p.mark.type === 'unclear' ? p.mark.why.replace(/\.?$/, '.') : 'The source itself only passes this on.')),
      s.kind === 'Set Aside' && h('p', { cls: 'flag' }, icon('stop'), h('span', {}, h('b', {}, 'Set Aside.'), ' ', s.why + '.')),
      h('h4', {}, `Original, ${[p.row && p.lang === 'en' ? '' : LANGUAGE[p.lang], p.row && (p.row === 'field' ? 'Data Field' : 'Table')].filter(Boolean).join(' ')}`),
      h('blockquote', { lang: p.lang, cls: p.row ? 'cells' : null }, marked(p.text, spots(p, r))),
      p.en && [h('h4', {}, p.lang === 'en' ? 'In Words' : 'Our Translation'), h('p', { cls: 'english' }, marked(p.en, inEnglish))],
      p.care && h('p', { cls: 'quiet' }, p.care),
      h('p', { cls: 'original' }, outside(p.url || s.url, 'Open Original')),
      !p.url && s.hint && h('p', { cls: 'quiet' }, s.hint),
      h('dl', { cls: 'dates' }, fact('Data as of', p.asOf || s.asOf), fact('Published', s.published), fact('Read', s.read)),
      h('dl', { cls: 'record' },
        fact('Source', h('b', {}, s.pub), ', ', h('span', { lang: CODE[s.lang] }, s.title), p.where ? `, ${p.where.toLowerCase()}` : ''),
        fact('Kind of Source', s.kind, '. ', common.sourceKinds[s.kind]),
        fact('Place', p.place || s.covers), fact('What It Counts', p.counts),
        s.origin && fact('Same Origin', others.length ? `${Checks.list(others)} ${c.origins.find(o => o.id === s.origin).say}. They do not count as confirmations.` : 'No other text on the list rests on this origin.'),
        fact('Fingerprint', h('code', {}, p.sha), h('span', { cls: 'print ' + print }, icon({ same: 'tick', changed: 'cross', unknown: 'ask' }[print]), { same: 'Unchanged. SHA-256 calculated again in your browser.', changed: 'Changed. This is no longer the text from which the example was built.', unknown: 'Not checked. This browser cannot calculate it here.' }[print]))));
  }

  function proof({ s, r, ok }, c) {
    const list = s.p.map(id => c.passage[id]), found = conflictsOf(s, r, c);
    return [
      h('div', { cls: 'proof-top' }, h('h3', {}, 'Evidence'), button('Close', closeProof, { cls: 'link close' })),
      h('p', { cls: 'proof-s' }, s.lead ? h('b', {}, s.lead + ': ') : '', marked(s.t, r.numbers.filter(n => n.match || n.bad).map(n => ({ at: n.at, end: n.end, cls: n.bad ? 'bad' : null })))),
      ok ? h('p', { cls: 'proof-k' }, h('b', {}, s.k + '.'), ' ', common.kinds[s.k]) : h('p', { cls: 'flag' }, icon('stop'), h('span', {}, h('b', {}, 'Held Back.'), ' ', r.why.join(' '))),
      r.calcs.map(id => h('p', { cls: 'proof-k' }, h('b', {}, 'Worked Out.'), ' ', calcLine(id, c))),
      list.map((p, i) => passageBox(p, c, r, i, list.length)),
      found.length ? h('section', { cls: 'other' }, h('h4', {}, 'Where Sources Disagree'), found.map(k => h('div', {}, conflict(k, 'h5')))) : '',
      h('section', {}, h('h4', {}, 'The Checks'), checklist(r))
    ];
  }
  function closeProof() {
    const id = view.pick, a = main.querySelector(`a.s[data-s="${CSS.escape(id)}"]`);
    if (!wide.matches) { select(''); }
    if (a) a.focus();
  }

  /* ---------- 4. History ---------- */

  /* The words that two texts share, in order; the rest is old or new. */
  function difference(a, b) {
    const x = a.split(' '), y = b.split(' '), L = Array.from({ length: x.length + 1 }, () => new Uint16Array(y.length + 1));
    for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = []; let i = 0, j = 0;
    const put = (kind, w) => { const l = out[out.length - 1]; if (l && l[0] === kind) l[1] += ' ' + w; else out.push([kind, w]); };
    while (i < x.length || j < y.length) {
      if (i < x.length && j < y.length && x[i] === y[j]) { put('', x[i]); i++; j++; }
      else if (i < x.length && (j >= y.length || L[i + 1][j] >= L[i][j + 1])) put('del', x[i++]);
      else put('ins', y[j++]);
    }
    return out.map(([k, w]) => [k ? h(k, {}, w) : w, ' ']);
  }

  function changes(c, a, b) {
    const out = [];
    for (const p of c.paras) {
      const x = a.paras[p.id], y = b.paras[p.id], lines = [];
      if (x.state !== y.state) lines.push(h('p', {}, y.state === 'rejected' ? h('del', {}, x.s.map(s => s[1]).join(' ')) : h('ins', {}, y.s.map(s => s[1]).join(' '))));
      else if (y.state !== 'rejected') {
        for (const [sid, t] of x.s) { const n = y.s.find(s => s[0] === sid); if (!n) lines.push(h('p', {}, h('del', {}, t))); else if (n[1] !== t) lines.push(h('p', {}, difference(t, n[1]))); }
        for (const [sid, t] of y.s) if (!x.s.some(s => s[0] === sid)) lines.push(h('p', {}, h('ins', {}, t)));
      }
      if (lines.length) out.push(h('div', { cls: 'change' }, h('h4', {}, p.label, y.state !== x.state ? (y.state === 'rejected' ? ', rejected' : ', opened again') : ''), lines));
    }
    return out;
  }

  function historyScreen(c) {
    const w = Store.work(c.id), n = w.versions.length;
    if (!compare || compare.crisis !== c.id || compare.of !== n) compare = { crisis: c.id, of: n, a: Math.max(0, n - 2), b: n - 1 };
    const a = w.versions[compare.a], b = w.versions[compare.b], diff = n > 1 && a !== b ? changes(c, a, b) : [];
    const pick = (label, key) => h('label', {}, h('span', {}, label), h('select', { 'data-key': 'v-' + key, onchange: e => { compare[key] = +e.target.value; refresh(`[data-key="v-${key}"]`); } }, w.versions.map((v, i) => h('option', { value: i, selected: i === compare[key] }, `Version ${v.v}, ${v.what}`))));
    const cell = (label, value) => h('td', { 'data-label': label, cls: value ? null : 'empty' }, h('span', {}, value));
    return [
      head('History', 'Every change makes a new version, and every action goes into the audit trail.', button('Download as CSV', () => { Files.download(Files.trail(c.id), `${c.name}, Audit Trail.csv`); announce('The audit trail is downloaded.'); }, { cls: 'main', 'data-key': 'csv' }), true),
      h('h3', {}, 'Versions'),
      n > 1 ? [h('div', { cls: 'compare' }, pick('Compare', 'a'), pick('With', 'b')),
        h('div', { cls: 'changes', 'aria-live': 'polite' }, h('p', { cls: 'quiet' }, h('del', {}, 'Old words'), ' ', h('ins', {}, 'New words')), diff.length ? diff : h('p', {}, a === b ? 'These are the same version. Choose two different ones.' : 'The text is the same in both versions.'))]
        : h('p', {}, 'There is only version 1, the draft. Change a sentence on the Note screen and come back.'),
      h('h3', { id: 'trail' }, 'Audit Trail'),
      h('table', { cls: 'wide trail', 'aria-labelledby': 'trail' }, h('thead', {}, h('tr', {}, ['Time', 'Version', 'Person', 'Action', 'Paragraph', 'Before', 'After', 'Reason'].map(x => h('th', { scope: 'col' }, x)))),
        h('tbody', {}, w.log.slice().reverse().map(e => h('tr', {}, cell('Time', Files.whenExact(e.at)), cell('Version', String(e.v)), cell('Person', Store.PERSON), h('th', { scope: 'row', 'data-label': 'Action' }, h('span', {}, e.act)), cell('Paragraph', e.para), cell('Before', e.before), cell('After', e.after), cell('Reason', e.why))))),
      h('div', { cls: 'over' }, h('p', {}, Store.keeps() ? 'The history is kept only in this browser.' : 'This browser does not let the page keep anything. The history is lost when you close it.'),
        isOpen('trail') ? h('div', { cls: 'form', role: 'group', 'aria-label': 'Start Over' }, h('p', {}, `This clears the versions, comments, decisions and the clock for ${c.name}. It cannot be undone.`), h('div', { cls: 'acts' }, button('Clear Everything', () => { Store.startOver(c.id); form = null; compare = null; refresh('[data-key="over"]'); announce('Cleared. The draft is back at version 1.'); }, { cls: 'main' }), button('Keep It', () => { form = null; refresh('[data-key="over"]'); })))
          : button('Start Over', () => { form = { at: 'trail', type: 'over' }; refresh('.over .form button'); }, { 'data-key': 'over' }))
    ];
  }

  /* ---------- 5. Export ---------- */

  /* The note as it is printed. The table repeats its head and foot on every page. */
  function sheet(m) {
    const st = Files.status(m), refs = y => h('span', { cls: 'refs-in' }, y.refs.map(n => h('a', { href: m.sources[n - 1].url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Source ${n}: ${m.sources[n - 1].pub}` }, `[${n}]`)));
    const line = y => [y.s.t, Files.kindWord(y.s.k) && h('em', {}, ` (${y.s.k})`), ' ', refs(y), ' '];
    return h('table', { cls: 'sheet-table', role: 'presentation' },
      h('thead', {}, h('tr', {}, h('td', {}, h('div', { cls: 'sheet-edge' }, h('b', {}, st.short), h('span', {}, st.more))))),
      h('tfoot', {}, h('tr', {}, h('td', {}, h('div', { cls: 'sheet-edge' }, h('span', {}, Files.ORIGIN))))),
      h('tbody', {}, h('tr', {}, h('td', {},
        h('h1', {}, m.c.title),
        m.facts.shown.length ? h('dl', { cls: 'sheet-facts' }, m.facts.shown.map(y => h('div', {}, h('dt', {}, y.s.lead), h('dd', {}, line(y))))) : '',
        m.sections.filter(s => s.paras.some(p => p.shown.length)).map(s => h('section', {}, h('h2', {}, s.title), s.paras.filter(p => p.shown.length).map(p => h('p', {}, p.shown.map(line))))),
        h('section', { cls: 'sheet-sources' }, h('h2', {}, 'Sources'), h('p', {}, Files.READING), h('ol', {}, m.sources.map(s => h('li', {}, h('b', {}, `[${s.n}]`), ' ', s.pub + '. ', h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', lang: CODE[s.lang] }, s.title), '. ', Files.sourceLine(m, s)))))))));
  }

  function exportScreen(c) {
    const m = Store.model(c.id), { w } = m, st = Files.status(m), name = `${c.name}, ${w.status === 'approved' ? 'Approved' : 'Draft'}, Version ${w.v}`;
    const log = act => Store.act(c.id, act, {});
    const way = (title, text, label, run, key) => h('li', {}, h('h3', {}, title), h('p', {}, text), button(label, run, { cls: 'main', 'data-key': key }));
    const left = [
      m.open && w.status !== 'approved' ? `${cap(inWords(m.open))} ${m.open === 1 ? 'paragraph is' : 'paragraphs are'} not decided yet, so every page says that it is a draft.` : '',
      w.second ? 'The note is with a second reader.' : '',
      `${cap(inWords(c.held.length))} ${c.held.length === 1 ? 'sentence was' : 'sentences were'} held back from the start.`,
      m.failed ? `${cap(inWords(m.failed))} ${m.failed === 1 ? 'sentence is' : 'sentences are'} held back after a change.` : '',
      m.rejected ? `${cap(inWords(m.rejected))} ${m.rejected === 1 ? 'paragraph is' : 'paragraphs are'} rejected and left out.` : ''
    ].filter(Boolean);
    return [
      head('Export', null, null, true),
      h('p', { cls: 'claim' }, st.short + '.'), h('p', { cls: 'lead' }, st.more + '.'),
      h('ul', { cls: 'plainlist' }, left.map(t => h('li', {}, t))),
      h('ul', { cls: 'ways' },
        way('Word File', 'Made in your browser. Every number in brackets is a link to its source.', 'Download Word File', () => { Files.download(Files.word(c.id), name + '.docx'); log('Word file downloaded'); announce('The Word file is downloaded.'); }, 'word'),
        way('PDF', 'Opens the print window of your browser. The page is set for A4.', 'Print or Save as PDF', () => { log('Print window opened'); fillSheet(); window.print(); }, 'print'),
        way('Evidence List', 'A table with every sentence, its passage, its dates and its fingerprint.', 'Download Evidence List', () => { Files.download(Files.evidence(c.id, prints[c.id]), `${c.name}, Evidence List, Version ${w.v}.csv`); log('Evidence list downloaded'); announce('The evidence list is downloaded.'); }, 'list')),
      h('h3', {}, 'Preview'),
      h('div', { cls: 'preview sheet', tabindex: '0', role: 'region', 'aria-label': 'Preview of the note' }, sheet(m))
    ];
  }

  /* Whatever screen is open, printing gives the note of the crisis that is chosen. */
  function fillSheet() {
    const c = byId[view.crisis], on = !!c && ['note', 'export'].includes(view.step);
    document.body.classList.toggle('prints-note', on);
    printed.replaceChildren(...(on ? [sheet(Store.model(c.id))] : []));
  }

  /* ---------- 6. Try to Break It ---------- */

  function breakScreen() {
    const plants = [].concat(...crises.map(c => c.planted.map(s => ({ c, s })))), c = byId[view.crisis] || crises[0];
    const run = () => { tried = Object.fromEntries(plants.map(({ c: x, s }) => [s.id, Checks.run(s, x, [], prints[x.id])])); refresh('#result'); announce(document.getElementById('result').textContent); };
    const caught = tried && plants.filter(x => !tried[x.s.id].ok).length, missed = plants.length - caught;
    if (!own || own.crisis !== c.id) own = { crisis: c.id, passage: c.passages[0].id, text: '', result: null };
    return [
      head('Try to Break It', `${cap(inWords(plants.length))} sentences with an error in each. The same checks run here as on the Note screen.`, button('Run the Checks', run, { cls: 'main', 'data-key': 'run' })),
      tried && h('p', { cls: 'claim', id: 'result', tabindex: '-1' }, `${caught} of ${plants.length} held back. ${missed ? `${cap(inWords(missed))} got through.` : 'None got through.'}`),
      h('ol', { cls: 'plants' }, plants.map(({ c: x, s }) => {
        const r = tried && tried[s.id];
        return h('li', { cls: r ? (r.ok ? 'missed' : 'caught') : null },
          h('div', { cls: 'plant-text' }, h('p', { cls: 'quiet' }, x.name), h('p', { cls: 'text' }, r ? marked(s.t, r.numbers.filter(n => n.bad).map(n => ({ at: n.at, end: n.end, cls: 'bad' }))) : s.t), h('p', {}, h('b', {}, 'The error:'), ' ', s.trap.charAt(0).toLowerCase() + s.trap.slice(1) + '.')),
          h('div', { cls: 'plant-result' }, r ? [h('p', {}, tag(r.ok ? 'Not Caught' : 'Held Back', r.ok ? 'missed' : 'caught')), h('p', {}, r.ok ? s.say : r.why.join(' ')), h('details', {}, h('summary', {}, 'The Checks'), checklist(r))] : h('p', { cls: 'quiet' }, 'Not run yet')));
      })),
      ownForm(c)
    ];
  }

  function ownForm(c) {
    const p = c.passage[own.passage], s = c.src[p.src], error = h('p', { cls: 'error', role: 'alert', id: 'own-error' }, own.error || '');
    const box = h('textarea', { id: 'own-text', rows: 2, value: own.text, 'aria-describedby': 'own-error', oninput: e => { own.text = e.target.value; } });
    const submit = e => {
      e.preventDefault();
      const t = own.text.replace(/\s+/g, ' ').trim();
      own.error = !t ? 'Write a sentence first.' : t.length > LONGEST ? tooLong(t) : ''; own.result = own.error ? null : Checks.run({ t, k: 'Observed', p: [p.id] }, c, [], prints[c.id]);
      refresh(own.error ? '#own-text' : '#own-result'); if (!own.error) announce(own.result.ok ? 'It passes the checks.' : 'Held back. ' + own.result.why.join(' '));
    };
    return h('section', { cls: 'own', 'aria-labelledby': 'own-title' },
      h('h3', { id: 'own-title' }, 'Write Your Own'),
      h('p', {}, 'You are welcome to choose a passage, write a sentence about it, and try to get a wrong one through.'),
      h('div', { cls: 'own-grid' },
        h('form', { cls: 'form', novalidate: true, onsubmit: submit },
          h('div', { cls: 'field' }, h('label', { for: 'own-crisis' }, 'Crisis'), h('select', { id: 'own-crisis', onchange: e => go('break', e.target.value) }, crises.map(x => h('option', { value: x.id, selected: x === c }, x.name)))),
          h('div', { cls: 'field' }, h('label', { for: 'own-passage' }, 'Passage'), h('select', { id: 'own-passage', onchange: e => { own = { crisis: c.id, passage: e.target.value, text: own.text, result: null }; refresh('#own-passage'); } },
            c.sources.map(x => { const list = c.passages.filter(q => q.src === x.id); return list.length ? h('optgroup', { label: brief(x) }, list.map(q => h('option', { value: q.id, selected: q.id === p.id }, short(q.en || q.text)))) : ''; }))),
          h('blockquote', { lang: p.lang, cls: p.row ? 'cells' : null }, p.text), p.en && h('p', { cls: 'quiet' }, p.en), h('p', { cls: 'quiet' }, `${brief(s)}, ${s.published}`),
          h('div', { cls: 'field' }, h('label', { for: 'own-text' }, 'Your Sentence, in English'), box), error,
          h('div', { cls: 'acts' }, h('button', { type: 'submit', cls: 'main' }, 'Check My Sentence'))),
        own.result ? h('div', { cls: 'own-result', id: 'own-result', tabindex: '-1' }, h('p', {}, tag(own.result.ok ? 'Passes' : 'Held Back', own.result.ok ? 'passes' : 'caught')), h('p', {}, own.result.ok ? 'Numbers, dates and names agree with the passage. The checks do not understand meaning, so a person still reads it.' : own.result.why.join(' ')), checklist(own.result)) : ''));
  }
  const short = t => { const x = t.replace(/^\[…\] /, ''); return x.length > 70 ? x.slice(0, 68).replace(/\s+\S*$/, '') + ' …' : x; };

  /* ---------- Frame ---------- */

  const chooser = () => [
    head(STEPS.find(s => s[0] === view.step)[1], 'Choose a crisis first.'),
    h('ul', { cls: 'choices' }, crises.map(c => h('li', {}, h('a', { href: address(view.step, c.id) }, c.name))))
  ];
  const SCREENS = { alert: alertScreen, sources: sourcesScreen, note: noteScreen, history: historyScreen, export: exportScreen, break: breakScreen };

  function draw() {
    const c = byId[view.crisis], label = STEPS.find(s => s[0] === view.step)[1];
    model = null;
    const free = view.step === 'alert' || view.step === 'break';
    main.replaceChildren(...[c || free ? SCREENS[view.step](c) : chooser()].flat(9).filter(Boolean));
    main.className = 'is-' + view.step;
    document.documentElement.className = 'on-' + view.step;
    drawFigures();
    document.getElementById('steps').replaceChildren(...STEPS.map(([id, name], i) => h('li', {}, h('button', { type: 'button', 'aria-current': id === view.step ? 'step' : null, onclick: () => go(id) }, h('span', {}, i + 1), name))));
    document.title = [label, c && c.name].filter(Boolean).join(': ') + ' | From Alert to Briefing Note';
    if (view.step === 'note' && c) { showProof(); roomForBar(); }
    fillSheet();
  }

  /* The evidence sticks right below the state of the note, however tall that is at the moment. */
  function roomForBar() {
    const bar = main.querySelector('.bar');
    if (bar) document.documentElement.style.setProperty('--bar-h', Math.round(bar.offsetHeight) + 'px');
  }

  /* The figures are drawn as wide as their place, so their words stay one size on every screen. */
  function drawFigures() {
    main.querySelectorAll('[data-fig]').forEach(el => {
      const box = getComputedStyle(el), W = Math.max(240, Math.floor(el.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight)));
      if (el.dataset.drawn === String(W)) return;
      el.dataset.drawn = W;
      el.replaceChildren(Figures[el.dataset.fig](byId[el.dataset.of], W));
    });
  }

  /* Draws the same screen again and keeps the place. */
  function refresh(focus) {
    const y = window.scrollY, panel = document.getElementById('proof'), py = panel ? panel.scrollTop : 0, pick = view.pick;
    draw();
    window.scrollTo(0, y);
    const again = document.getElementById('proof'); if (again && pick === view.pick) again.scrollTop = py;
    const el = focus && main.querySelector(focus);
    if (el) { el.focus({ preventScroll: true }); bringIntoView(el); }
  }

  /* Shows the whole form or paragraph around a button if it fits on the screen, else the button. */
  function bringIntoView(el) {
    const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0, room = window.innerHeight - top - 12;
    const box = [el.closest('.para'), el.closest('.held, .form, .own-result'), el].find(x => x && x.getBoundingClientRect().height <= room) || el;
    const r = box.getBoundingClientRect();
    if (r.top < top) window.scrollBy(0, r.top - top); else if (r.bottom > window.innerHeight - 12) window.scrollBy(0, Math.min(r.top - top, r.bottom - window.innerHeight + 12));
  }

  function route(first) {
    const to = read(), same = to.step === view.step && to.crisis === view.crisis;
    if (same && !first) { if (to.pick !== view.pick) { view.pick = to.pick; showProofFor(to.pick); } return; }
    const before = view.step;
    Object.assign(view, to); form = null; said = null; compare = null;
    draw();
    if (first === true) { if (view.pick) showProofFor(view.pick); return; }
    const chosen = before === 'alert' && view.step === 'alert' && view.crisis;
    if (chosen) { const t = document.getElementById('alert-title'); t.focus({ preventScroll: true }); document.getElementById('alert').scrollIntoView({ block: 'nearest' }); }
    else { window.scrollTo(0, 0); document.getElementById('title').focus({ preventScroll: true }); }
  }
  function showProofFor(id) { select(id); const a = main.querySelector(`a.s[data-s="${CSS.escape(id)}"]`); if (a) a.scrollIntoView({ block: 'center' }); }

  function read() {
    let parts = [];
    try { parts = decodeURIComponent(location.hash.slice(1)).split('/'); } catch (e) { parts = []; } // a broken address leads to the start
    const step = STEPS.some(s => s[0] === parts[0]) ? parts[0] : 'alert', crisis = crises.some(c => c.id === parts[1]) ? parts[1] : '';
    return { step, crisis, pick: step === 'note' && crisis ? parts[2] || '' : '' };
  }

  /* The clock of the reviewer runs only while the note is open and in view. */
  setInterval(() => {
    if (view.step !== 'note' || !view.crisis || document.hidden) return;
    const w = Store.work(view.crisis);
    if (w.status === 'approved') return;
    w.seconds += 1;
    const el = document.getElementById('clock');
    if (el) { el.replaceChildren(...clockText(w)); el.classList.toggle('late', w.seconds > LIMIT); }
    if (w.seconds % 5 === 0) Store.save();
  }, 1000);

  /* The fingerprints of all passages, calculated again. */
  async function fingerprints() {
    for (const c of crises) for (const p of c.passages) { const sha = await Checks.fingerprint(p.text); prints[c.id][p.id] = !sha ? 'unknown' : sha === p.sha ? 'same' : 'changed'; }
    if (form) return;
    if (crises.some(c => Object.values(prints[c.id]).includes('changed'))) refresh();
    else if (view.step === 'note' && view.crisis) { model = Store.model(view.crisis); showProof(); }
  }

  window.addEventListener('hashchange', () => route());
  window.addEventListener('resize', () => requestAnimationFrame(() => { drawFigures(); roomForBar(); }));
  window.addEventListener('beforeprint', fillSheet);
  window.addEventListener('pagehide', () => Store.save());
  window.addEventListener('work-changed', () => { if (!form) refresh(); });
  wide.addEventListener('change', () => { if (view.step === 'note' && model) showProof(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && view.step === 'note' && document.getElementById('proof') && document.getElementById('proof').contains(document.activeElement)) closeProof(); });
  document.querySelector('.skip').addEventListener('click', e => { e.preventDefault(); main.focus(); main.scrollIntoView(); });

  Store.setPrints(prints);
  route(true);
  if (!Store.keeps()) document.getElementById('keeps').firstChild.textContent = 'This browser does not let the page keep your work. It is lost when you close the page. ';
  fingerprints();
})();
