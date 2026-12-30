/* The screens. Everything a visitor types is written as text, never as markup. */
(function () {
  'use strict';

  const R = window.DeskRules;
  const S = window.DeskStore;
  const D = S.DATA;
  const $ = (id) => document.getElementById(id);
  const main = $('main');
  const PREPARED = `Prepared by Ahzi on ${R.day(D.read_on)}, with the help of AI.`;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- building blocks ---------- */

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'vars') Object.entries(v).forEach(([a, b]) => el.style.setProperty(a, b));
      else if (typeof v === 'function') el.addEventListener(k, v);
      else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'hidden') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    return put(el, kids);
  }

  function put(el, ...kids) {
    kids.flat(Infinity).forEach((k) => {
      if (k == null || k === false || k === '') return;
      if (k.nodeType) { el.append(k); return; }
      String(k).split(/\b([Ee]-[Mm]otors?)\b/).forEach((t, i) => {
        if (!t) return;
        if (i % 2 === 0) { el.append(t); return; }
        const whole = document.createElement('span');
        whole.className = 'whole';
        whole.textContent = t;
        el.append(whole);
      });
    });
    return el;
  }

  const fill = (el, ...kids) => { el.replaceChildren(); return put(el, kids); };
  const unseen = (text) => h('span', { class: 'unseen' }, text);
  const companyPath = (id, tab, row) => `#/company/${id}/${tab}${row ? `/${row}` : ''}`;

  const TAG = {
    'Two Sources': 'deep', 'One Source': 'light', 'Sources Differ': 'wait', 'Not Stated': 'bare',
    ready: 'wait', withdrawn: 'wait', sent: 'wait', region: 'wait', approved: 'deep', handed: 'deep', below: 'bare'
  };
  const mark = (words, kind) => h('span', { class: `tag tag-${kind}` }, words);
  const stateTag = (id) => { const s = S.stateOf(id); return mark(R.STATE[s], TAG[s]); };

  let voice;
  function say(text) {
    clearTimeout(voice);
    $('say').textContent = '';
    voice = setTimeout(() => { $('say').textContent = text; }, 60);
  }

  /* what a visitor touches stays where it is, even when something above it changes its height */
  function steady(el, work) {
    const before = el.getBoundingClientRect().top;
    work();
    const now = el.isConnected ? el : el.id && $(el.id);
    const moved = now ? now.getBoundingClientRect().top - before : 0;
    if (Math.abs(moved) >= 1) window.scrollBy({ top: moved, behavior: 'instant' });
  }

  /* numbers in bold, so that the eye finds them */
  function withNumbers(text) {
    return String(text).split(/((?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}|\$?\d(?:[\d,]*\d)?(?:\.\d+)?(?: (?:million|billion|percent))?)/)
      .map((t, i, all) => (i % 2 && !(t === '2030' && /Road to $/.test(all[i - 1])) ? h('b', { class: 'num' }, t) : t));
  }

  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type: `${type || 'text/plain'};charset=utf-8` }));
    const a = h('a', { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  async function toClipboard(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) { /* the older way follows */ }
    const box = h('textarea', { class: 'unseen', readonly: true, 'aria-hidden': 'true', value: text });
    document.body.append(box);
    box.select();
    let done = false;
    try { done = document.execCommand('copy'); } catch (e) { done = false; }
    box.remove();
    return done;
  }

  /* a labelled field with room for one line that says what is wrong */
  function field(o) {
    const id = o.id;
    const input = h(o.lines ? 'textarea' : 'input', Object.assign({ id, name: id, autocomplete: 'off', value: o.value || '' }, o.lines ? { rows: o.lines } : { type: o.type || 'text' }, o.max ? { maxlength: o.max } : {}, o.attrs || {}));
    const wrong = h('p', { class: 'wrong', id: `${id}-wrong`, hidden: true });
    const el = h('div', { class: 'field' }, h('label', { for: id }, o.label, o.hint && h('span', { class: 'hint' }, ` ${o.hint}`)), input, wrong);
    return {
      el, input,
      tell(text) {
        wrong.textContent = text || '';
        wrong.hidden = !text;
        if (text) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', wrong.id); } else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
      }
    };
  }

  /* ---------- sources ---------- */

  const groupBySource = (anchors) => {
    const m = new Map();
    anchors.forEach((a) => m.set(a.source, (m.get(a.source) || []).concat(a.words)));
    return [...m].map(([id, words]) => ({ source: D.sources[id], words }));
  };

  const pdf = (s) => /\.pdf$/i.test(s.url);
  const outside = (s, words, props, ...kids) => h('a', Object.assign({ href: R.placeLink(s, words), target: '_blank', rel: 'noopener noreferrer' }, props), ...kids);

  const dated = (s) => h('span', { class: 'whole' }, R.day(s.date));

  function sourceBlock({ source, words }) {
    return h('div', { class: 'source' },
      h('p', { class: 'source-name' }, source.publisher),
      h('p', null, `${source.kind}, `, dated(source)),
      words.map((w) => h('div', { class: 'source-place' },
        h('p', null, 'Look for ', h('q', null, w)),
        h('p', null, outside(source, w, { class: 'go', 'aria-label': `Open the Place in the Source, ${source.publisher}, in a new tab`, click: () => S.tour.tick(2) }, 'Open the Place in the Source'), pdf(source) && ' The PDF opens at its first page.'))));
  }

  /* the short form: the words themselves are the link */
  function sourceLines(anchors) {
    return h('ul', { class: 'sources' }, groupBySource(anchors).map(({ source, words }) => h('li', null,
      words.map((w, i) => [i ? h('span', { class: 'sep' }, ', ') : '', outside(source, w, { 'aria-label': `\u201c${w}\u201d, ${source.publisher}, opens the source in a new tab` }, '\u201c', h('span', { class: w.length < 19 ? 'words whole' : 'words' }, w), '\u201d')]),
      h('span', { class: 'by' }, ` ${source.publisher}, `, dated(source)))));
  }

  const factName = (f) => `Fact ${f.id.slice(1)}`;
  const factById = (id) => D.facts.find((f) => f.id === id);

  /* ---------- Companies ---------- */

  const STEPS = [
    ['Read a Company Sheet', 'Twelve statements on Niron Magnetics, each with a mark.', companyPath('niron', 'sheet')],
    ['Check a Source', 'Source beside \u201cPlans 700 jobs\u201d leads to the original page.', companyPath('niron', 'sheet')],
    ['See the Score', 'Six rules give the points, with a reason for each.', companyPath('niron', 'score')],
    ['Try to Copy the Draft', 'Copy stays locked until a person has approved.', companyPath('niron', 'draft')],
    ['Type a Wrong Number', 'With \u201c800 jobs\u201d in the message, a check names the wrong number.', companyPath('niron', 'draft')],
    ['Fill In an Example', 'Without the wrong number, all checks pass.', companyPath('niron', 'draft')],
    ['Approve the Message', 'Three boxes and a name, and Copy opens.', companyPath('niron', 'approval')],
    ['Change One Word', 'The approval is withdrawn at once.', companyPath('niron', 'draft')],
    ['Read the Log', 'Every step stands there with a name and a time.', '#/log'],
    ['Change a Rule', 'With the line at 55, the panel shows which draft would open.', '#/rules']
  ];
  const nextStep = () => STEPS.findIndex((s, i) => !S.tour.done(i + 1));

  function sorted() {
    const score = Object.fromEntries(D.companies.map((c) => [c.id, R.score(c, S.rules()).total]));
    const place = (c) => D.order.indexOf(c.id);
    const how = S.state.sort === 'date'
      ? (a, b) => b.announced.localeCompare(a.announced) || place(a) - place(b)
      : (a, b) => score[b.id] - score[a.id] || place(a) - place(b);
    return D.companies.slice().sort(how);
  }

  function companyRow(c, grow) {
    const rules = S.rules(), s = R.score(c, rules);
    return h('li', { class: `work-row${grow ? ' grow' : ''}`, 'data-id': c.id, vars: { '--score': (s.total / s.max) * 100, '--line': (rules.line / s.max) * 100 } },
      h('span', { class: 'work-fill', 'aria-hidden': 'true' }),
      h('span', { class: 'work-line', 'aria-hidden': 'true' }),
      h('p', { class: 'work-score' }, s.total, unseen(` of ${s.max} points`)),
      h('div', { class: 'work-text' },
        h('h2', null, h('a', { href: companyPath(c.id, 'sheet') }, c.name)),
        h('p', null, `${c.kind} in ${c.place}`),
        h('p', null, c.line)),
      h('div', { class: 'work-end' }, h('p', { class: 'work-day' }, R.day(c.announced)), stateTag(c.id), h('a', { class: 'btn', href: companyPath(c.id, 'sheet'), 'aria-label': `Open ${c.name}` }, 'Open')));
  }

  function tourPanel() {
    const next = nextStep();
    return h('section', { class: 'first', 'aria-labelledby': 'first-title' },
      h('h2', { id: 'first-title' }, 'Try This First'),
      h('ol', null, STEPS.map(([title, text, to], i) => h('li', { class: i === next ? 'next' : S.tour.done(i + 1) ? 'is-done' : null },
        h('h3', null, h('a', { href: to }, title), S.tour.done(i + 1) && h('span', { class: 'did' }, ' Done')),
        h('p', null, text)))),
      h('button', { class: 'btn pale', type: 'button', click: () => { S.tour.show(false); companies(); $('tour-open').focus(); } }, 'Close This List'));
  }

  function companies(first) {
    const list = h('ol', { class: 'work', id: 'work' }, sorted().map((c) => companyRow(c, first && !calm.matches)));
    const sorter = (how, words) => h('button', { type: 'button', class: 'switch', id: `sort-${how}`, 'aria-pressed': String(S.state.sort === how), click: () => resort(how) }, words);
    const rules = S.rules();
    fill(main, h('div', { class: `home${S.tour.isOpen() ? '' : ' wide'}` },
      h('div', { class: 'home-main' },
        h('h1', { tabindex: '-1' }, 'Six Companies That Announced a Plant, a Move or a Hiring Plan'),
        h('div', { class: 'tools' },
          h('div', { class: 'switches', role: 'group', 'aria-label': 'Order of the list' }, sorter('score', 'By Score'), sorter('date', 'By Date')),
          h('p', { class: `tools-line${rules.line / R.highest(rules) < 0.3 ? '' : rules.line / R.highest(rules) > 0.68 ? ' on-line is-left' : ' on-line'}`, vars: { '--line': (rules.line / R.highest(rules)) * 100 } }, `A draft opens from ${rules.line} points`),
          !S.tour.isOpen() && h('button', { type: 'button', class: 'btn second', id: 'tour-open', click: () => { S.tour.show(true); companies(); $('first-title').scrollIntoView({ block: 'nearest' }); } }, 'Try This First')),
        list),
      S.tour.isOpen() && tourPanel()));
  }

  function resort(how) {
    const list = $('work');
    const before = new Map([...list.children].map((li) => [li.dataset.id, li.getBoundingClientRect().top]));
    S.sortBy(how);
    ['score', 'date'].forEach((k) => $(`sort-${k}`).setAttribute('aria-pressed', String(k === how)));
    const rows = Object.fromEntries([...list.children].map((li) => [li.dataset.id, li]));
    sorted().forEach((c) => { rows[c.id].classList.remove('grow'); list.append(rows[c.id]); });
    if (!calm.matches) {
      [...list.children].forEach((li) => {
        const move = before.get(li.dataset.id) - li.getBoundingClientRect().top;
        if (move) li.animate([{ transform: `translateY(${move}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
      });
    }
    say(how === 'date' ? 'The newest announcement stands first.' : 'The highest score stands first.');
  }

  /* ---------- one company ---------- */

  const tabsOf = (c) => (c.in_region
    ? [['sheet', 'Sheet'], ['score', 'Score'], ['note', 'Internal Note']]
    : [['sheet', 'Sheet'], ['score', 'Score'], ['draft', 'Draft'], ['approval', 'Approval']]);
  const PANEL = { sheet: sheetPanel, score: scorePanel, draft: draftPanel, approval: approvalPanel, note: notePanel };

  let current = null;

  function company(id, tab, row) {
    const c = S.byId[id];
    const tabs = tabsOf(c);
    if (!tabs.some((t) => t[0] === tab)) tab = tabs[0][0];
    const stays = current && current.id === id && $('panel');
    if (!stays) {
      const strip = h('div', { class: 'tabs', role: 'tablist', 'aria-label': `Screens of ${c.name}` }, tabs.map(([key, words]) => h('button', {
        type: 'button', role: 'tab', id: `tab-${key}`, 'aria-controls': 'panel', 'aria-selected': 'false', tabindex: '-1',
        click: () => { location.hash = companyPath(id, key); }
      }, words)));
      strip.addEventListener('keydown', (e) => {
        const all = [...strip.children], at = all.indexOf(document.activeElement);
        const to = { ArrowRight: (at + 1) % all.length, ArrowLeft: (at - 1 + all.length) % all.length, Home: 0, End: all.length - 1 }[e.key];
        if (at < 0 || to === undefined) return;
        e.preventDefault();
        all[to].focus();
        location.hash = companyPath(id, tabs[to][0]);
      });
      fill(main,
        h('header', { class: 'head' },
          h('div', { class: 'head-text' },
            h('h1', { tabindex: '-1' }, c.name),
            h('p', null, `${c.home}. ${c.kind} in ${c.place}, announced ${R.day(c.announced)}.`),
            h('p', null, `${c.line}.`)),
          h('div', { class: 'head-score', id: 'head-score' }),
          strip),
        h('div', { class: 'panel', id: 'panel', role: 'tabpanel' }));
    }
    current = { id, tab };
    tabs.forEach(([key]) => { const t = $(`tab-${key}`); t.setAttribute('aria-selected', String(key === tab)); t.tabIndex = key === tab ? 0 : -1; });
    $('panel').setAttribute('aria-labelledby', `tab-${tab}`);
    headScore(c);
    fill($('panel'), PANEL[tab](c, row));
    if (tab === 'draft') draftReady();
    return tab;
  }

  function headScore(c) {
    const s = R.score(c, S.rules());
    fill($('head-score'), h('p', { class: 'big' }, s.total, h('span', null, ` of ${s.max} points`)), stateTag(c.id));
  }

  /* ---------- Sheet ---------- */

  const GROUPS = ['The Announcement', 'The Company', 'The Link to Vehicles', 'Not Stated'];

  function sheetPanel(c, row) {
    const S1 = GROUPS.map((g) => [g, c.statements.filter((s) => s.group === g)]).filter((x) => x[1].length);
    S.tour.tick(1);
    return h('div', { class: 'sheet' },
      h('div', { class: 'sheet-main' },
        h('div', { class: 'over-rows' }, h('p', null, PREPARED), h('button', { class: 'btn second', type: 'button', click: () => saveSheet(c) }, 'Download the Sheet')),
        S1.map(([g, list]) => h('section', null, h('h2', null, g), h('ul', { class: 'rows' }, list.map((s) => statement(c, s, s.id === row)))))),
      h('div', { class: 'sheet-side' },
        h('section', { class: 'region' }, h('h2', null, 'Why the Detroit Region'),
          c.region.map((id) => {
            const f = factById(id), out = S.factsOut()[id];
            return h('div', { class: 'why' }, h('h3', null, f.what), h('p', { class: 'why-value' }, sentence(f.value)), out && h('p', { class: 'flag' }, `Marked as out of date by ${out.name}.`), sourceLines(f.anchors));
          }),
          h('p', null, h('a', { href: '#/facts' }, 'See the Facts Table'))),
        h('section', { class: 'reading' },
          h('h2', null, 'Our Reading, Not a Fact'), h('p', null, c.reading),
          h('h2', null, 'Questions for a Call'), h('ul', null, c.questions.map((q) => h('li', null, q))))));
  }

  const sentence = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  function statement(c, s, open) {
    const li = h('li', { class: 'st', id: `st-${s.id}` });
    const draw = (isOpen, focus) => {
      const decided = S.record(c.id).decisions[s.id];
      const box = h('div', { class: 'st-sources', id: `src-${s.id}`, hidden: !isOpen },
        h('div', { class: 'st-pair' }, groupBySource(s.anchors).map(sourceBlock)),
        s.choices && choice(c, s, () => { draw(true, true); say('The choice stands on the sheet and in the log.'); }));
      const button = s.anchors.length ? h('button', {
        class: 'btn second source-button', type: 'button', 'aria-expanded': String(isOpen), 'aria-controls': `src-${s.id}`, 'aria-label': `Source: ${s.text}`,
        click: (e) => {
          const now = box.hidden;
          box.hidden = !now;
          e.currentTarget.setAttribute('aria-expanded', String(now));
          li.classList.toggle('is-open', now);
          if (now) S.tour.tick(2);
        }
      }, 'Source') : null;
      li.classList.toggle('is-open', isOpen);
      fill(li, mark(s.mark, TAG[s.mark]), h('div', { class: 'st-text' }, h('p', null, s.text), decided && h('p', { class: 'st-decided' }, `${decided.words}. Decided by ${decided.name}, ${R.moment(decided.at)}.`)), button, s.anchors.length ? box : null);
      if (focus && button) button.focus();
    };
    draw(Boolean(open));
    return li;
  }

  function choice(c, s, done) {
    const before = S.record(c.id).decisions[s.id];
    const name = field({ id: `name-${s.id}`, label: 'Your name', value: S.state.name, max: 80 });
    const wrong = h('p', { class: 'wrong', id: 'choice-wrong', hidden: true });
    return h('form', {
      class: 'choice', novalidate: true,
      submit: (e) => {
        e.preventDefault();
        const picked = e.currentTarget.querySelector('input[type=radio]:checked');
        const errors = S.decide(c.id, s.id, picked && s.choices.find((x) => x.id === picked.value), name.input.value);
        if (!errors) { headScore(c); done(); return; }
        name.tell(errors.name);
        wrong.textContent = errors.choice || '';
        wrong.hidden = !errors.choice;
        (errors.choice ? e.currentTarget.querySelector('input[type=radio]') : name.input).focus();
      }
    },
    h('fieldset', { 'aria-describedby': 'choice-wrong' }, h('legend', null, 'The two sources differ. Which figure may stand in a message?'),
      s.choices.map((x) => h('label', { class: 'tick' }, h('input', { type: 'radio', name: `pick-${s.id}`, value: x.id, checked: Boolean(before && before.id === x.id) }), h('span', null, x.label))), wrong),
    name.el,
    h('button', { class: 'btn', type: 'submit' }, 'Save the Choice'));
  }

  function saveSheet(c) {
    const s = R.score(c, S.rules()), out = [];
    const src = (anchors) => groupBySource(anchors).forEach(({ source, words }) => out.push(`    ${source.publisher}, ${source.kind}, ${R.day(source.date)}. Look for ${words.map((w) => `"${w}"`).join(' and ')}.`, `    ${source.url}`));
    out.push('Internal', '', `Company sheet: ${c.name}`, 'Working demonstration by Ahzi. Not a page of DRP or GEM.', PREPARED, '',
      `Home: ${c.home}`, `Announcement: ${c.kind} in ${c.place}, ${R.day(c.announced)}`, `Score: ${s.total} of ${s.max} points, rules version ${S.rulesEntry().n}`, `State: ${R.STATE[S.stateOf(c.id)]}`, '');
    GROUPS.forEach((g) => {
      const list = c.statements.filter((x) => x.group === g);
      if (!list.length) return;
      out.push(g);
      list.forEach((x) => {
        const d = S.record(c.id).decisions[x.id];
        out.push(`  ${x.text} [${x.mark}]`);
        src(x.anchors);
        if (d) out.push(`    ${d.words}. Decided by ${d.name}, ${R.moment(d.at)}.`);
      });
      out.push('');
    });
    out.push('Why the Detroit Region');
    c.region.forEach((id) => { const f = factById(id), o = S.factsOut()[id]; out.push(`  ${f.what}: ${f.value}${o ? ` [marked as out of date by ${o.name}]` : ''}`); src(f.anchors); });
    out.push('', 'Our Reading, Not a Fact', `  ${c.reading}`, '', 'Questions for a Call', ...c.questions.map((q) => `  ${q}`), '', 'Score');
    s.rows.forEach((r) => out.push(`  ${r.name}: ${r.points} of ${r.possible}. ${r.reason}`));
    out.push(`  Sum: ${s.total} of ${s.max}. A draft opens from ${S.rules().line} points.`);
    download(`${slug(c)}-sheet.txt`, out.join('\r\n') + '\r\n');
    S.noteSheet(c.id);
    say('The sheet was downloaded.');
  }

  const slug = (c) => c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  /* ---------- Score ---------- */

  function scorePanel(c) {
    const rules = S.rules(), s = R.score(c, rules);
    let sum = 0;
    const scale = (n) => (n / s.max) * 100;
    S.tour.tick(3);
    const track = (from, points, possible) => h('div', { class: 'track', 'aria-hidden': 'true', vars: { '--from': scale(from), '--got': scale(points), '--can': scale(possible), '--line': scale(rules.line) } },
      h('span', { class: 'track-can' }), h('span', { class: 'track-got' }), h('span', { class: 'track-line' }));
    const verdict = c.in_region ? 'It is already in the region and gets no first letter, whatever the score.'
      : s.total >= rules.line ? `The line for a draft is ${rules.line}, so the draft is open.` : `The line for a draft is ${rules.line}, so the draft stays locked.`;
    return h('div', { class: 'score' },
      h('div', { class: 'over-rows' }, h('p', null, `Rules version ${S.rulesEntry().n}. The points are our proposal, not DRP\u2019s.`), h('a', { class: 'btn second', href: '#/rules' }, 'See the Rules')),
      h('div', { class: 'scale', 'aria-hidden': 'true', vars: { '--line': scale(rules.line) } }, h('div', null, h('span', null, '0'), h('span', { class: 'scale-line' }, `${rules.line}, the line for a draft`), h('span', null, s.max))),
      h('ol', { class: 'score-rows' }, s.rows.map((r) => {
        const from = sum;
        sum += r.points;
        return h('li', null,
          h('div', { class: 'score-text' }, h('h2', null, r.name), h('p', { class: 'score-why' }, r.reason), h('p', { class: 'score-step' }, `By the rule: ${r.words.charAt(0).toLowerCase()}${r.words.slice(1).replace(': from', ', from')}.`), proofs(c, r)),
          h('p', { class: 'score-points' }, h('b', null, r.points), ` of ${r.possible}`),
          track(from, r.points, r.possible));
      })),
      h('div', { class: 'score-sum' }, h('p', { class: 'score-text' }, h('strong', null, 'Sum '), verdict), h('p', { class: 'score-points' }, h('b', null, s.total), ` of ${s.max}`), track(0, s.total, s.max)));
  }

  function proofs(c, r) {
    if (!r.proof.length) return h('p', { class: 'proof' }, `The announcement is dated ${R.day(c.announced)}.`);
    return h('ul', { class: 'proof' }, r.proof.map((id) => {
      if (id[0] === 'F') {
        const f = factById(id), out = S.factsOut()[id];
        return h('li', null, h('a', { href: `#/facts/${id}` }, `${factName(f)}: ${f.what}`), out && h('span', { class: 'flag' }, ' Marked as out of date'));
      }
      return h('li', null, h('a', { href: companyPath(c.id, 'sheet', id) }, c.statements.find((s) => s.id === id).text));
    }));
  }

  /* ---------- Draft ---------- */

  let draftReady = () => {};

  function belowLine(c) {
    const s = R.score(c, S.rules());
    return h('div', { class: 'locked' }, h('h2', null, 'This Draft Is Locked'),
      h('p', { class: 'locked-why' }, `${s.total} points, the line is ${S.rules().line}`),
      h('p', null, 'No message goes to a company below the line. A person can change the line, with a name and a reason.'),
      h('p', { class: 'buttons' }, h('a', { class: 'btn', href: '#/rules' }, 'See the Rules'), ' ', h('a', { class: 'btn second', href: companyPath(c.id, 'score') }, 'See the Score')));
  }

  const messageText = (c) => { const r = S.record(c.id); return `Subject: ${R.squash(r.subject)}\r\n\r\n${R.paragraphs(r.text).join('\r\n\r\n')}\r\n`; };

  function leaveButtons(c) {
    const open = S.mayLeave(c.id);
    const told = h('p', { class: 'leave-told', role: 'status' });
    const locked = (words) => () => { told.textContent = `${words} is locked. It opens after approval.`; if (words === 'Copy') S.tour.tick(4); };
    const props = (go) => ({ class: `btn${open ? '' : ' shut'}`, type: 'button', 'aria-disabled': open ? null : 'true', 'aria-describedby': open ? null : 'leave-why', click: go });
    return h('div', { class: 'leave' },
      h('p', { class: 'buttons' },
        h('button', props(open ? async () => {
          const ok = await toClipboard(messageText(c));
          if (!ok) { told.textContent = 'This browser did not allow the copy. Download works in the same way.'; return; }
          if (S.left(c.id, 'copied')) { told.textContent = 'Copied. At DRP the name of the person and the signature would come from Salesforce or HubSpot.'; }
        } : locked('Copy')), 'Copy'), ' ',
        h('button', props(open ? () => {
          saveMessage(c);
          if (S.left(c.id, 'downloaded')) { told.textContent = 'Downloaded. The approval and the sources stand under the message.'; }
        } : locked('Download')), 'Download')),
      !open && h('p', { class: 'leave-why', id: 'leave-why' }, 'Opens after approval'),
      told);
  }

  function saveMessage(c) {
    const r = S.record(c.id), out = [messageText(c), '----------------------------------------', 'For the file, not a part of the message', ''];
    r.approvals.forEach((a) => out.push(`Approved by ${a.name}, ${R.moment(a.at)}, text version ${a.text}, rules version ${a.rules}${a.note ? `. Note: ${a.note}` : ''}`));
    out.push('', 'Sources');
    R.evidence(D, c, r.text, r.decisions).forEach((p) => p.parts.forEach((x) => {
      if (!x.facts.length && !x.statements.length) return;
      out.push('', x.sentence);
      x.statements.concat(x.facts).forEach((e) => groupBySource(e.anchors).forEach(({ source, words }) => out.push(`  ${source.publisher}, ${R.day(source.date)}: look for ${words.map((w) => `"${w}"`).join(' and ')}`, `  ${source.url}`)));
    }));
    download(`${slug(c)}-message.txt`, out.join('\r\n') + '\r\n');
  }

  /* the lines of one open check as running text */
  const together = (k) => k.open.map((t) => (/[.!?]$/.test(t) ? t : `${t}.`)).join(' ');
  const checksTitle = (open) => (open.length ? `${open.length} ${open.length === 1 ? 'Check Is' : 'Checks Are'} Open` : 'All Checks Pass');

  function checkList(checks) {
    const open = R.openChecks(checks);
    return [
      h('h2', { id: 'checks-title', tabindex: '-1' }, checksTitle(open)),
      h('ul', { class: 'checks' }, open.concat(checks.filter((k) => !k.open.length)).map((k) => h('li', { class: k.open.length ? 'is-open' : null, 'data-check': k.id },
        mark(k.open.length ? 'Open' : 'Passed', k.open.length ? 'wait' : 'light'),
        h('div', null, h('h3', null, k.name), k.open.length ? k.open.map((t) => h('p', null, t)) : h('p', null, k.fine)))))
    ];
  }

  function evidenceItem(e) {
    const isFact = Boolean(e.value);
    const out = isFact && S.factsOut()[e.id];
    return h('div', { class: 'rests' },
      h('p', null, isFact ? h('a', { href: `#/facts/${e.id}` }, factName(e)) : mark(e.mark, TAG[e.mark]), ' ', isFact ? `${e.what}: ${e.value}` : e.text, out && h('span', { class: 'flag' }, ' Marked as out of date')),
      sourceLines(e.anchors));
  }

  function sourcesOfMessage(c) {
    const parts = R.evidence(D, c, S.record(c.id).text, S.record(c.id).decisions).filter((p) => !p.bracket).flatMap((p) => p.parts);
    const with_ = parts.filter((p) => p.facts.length || p.statements.length);
    const without = parts.filter((p) => !p.facts.length && !p.statements.length && R.squash(p.sentence).split(' ').length > 2);
    return [
      h('h2', null, 'Sources in This Message'),
      with_.length ? h('ul', { class: 'said' }, with_.map((p) => h('li', null, h('p', { class: 'said-text' }, withNumbers(p.sentence)), h('div', null, p.statements.concat(p.facts).map(evidenceItem)))))
        : h('p', null, 'No sentence names a fact from the sheet or from the facts table.'),
      without.length ? h('div', { class: 'courtesy' }, h('h3', null, 'Sentences Without a Fact'), h('p', null, 'Nothing on the sheet or in the facts table belongs to these. A person judges them.'), h('ul', null, without.map((p) => h('li', null, p.sentence)))) : null
    ];
  }

  function changesOfMessage(c) {
    const r = S.record(c.id);
    const d = R.changes(`${c.draft.subject}\n${c.draft.paragraphs.join('\n')}`, `${r.subject}\n${r.text}`);
    const title = h('h2', null, 'What Changed Since the First Draft');
    if (!d.added && !d.removed) return [title, h('p', null, 'Nothing yet. This is the first draft.')];
    const box = h('div', { class: 'diff' });
    let p = h('p');
    d.runs.forEach((run) => {
      let words = [];
      const close = () => {
        if (!words.length) return;
        const text = words.join(' ');
        put(p, run.kind === 'same' ? text : h(run.kind === 'new' ? 'ins' : 'del', null, unseen(run.kind === 'new' ? 'Added: ' : 'Taken out: '), text), ' ');
        words = [];
      };
      run.words.forEach((w) => {
        if (w !== '\u00b6') { words.push(w); return; }
        close();
        if (run.kind !== 'gone') { if (p.childNodes.length) box.append(p); p = h('p'); }
      });
      close();
    });
    if (p.childNodes.length) box.append(p);
    return [title, h('p', null, `${R.plural(d.added, 'word', 'words')} added, ${R.plural(d.removed, 'word', 'words')} taken out.`), box];
  }

  function draftPanel(c) {
    if (S.stateOf(c.id) === 'below') return belowLine(c);
    const r = S.record(c.id);
    const subject = field({ id: 'subject', label: 'Subject', value: r.subject, lines: 1, max: 200, attrs: { spellcheck: 'true' } });
    const text = field({ id: 'message', label: 'Message', value: r.text, lines: 14, max: 6000, attrs: { spellcheck: 'true' } });
    const checks = h('section', { class: 'checks-box', 'aria-label': 'Checks' });
    const leave = h('div');
    const told = h('div', { class: 'told', id: 'told' });
    const sources = h('section', { class: 'below-draft' }), changed = h('section', { class: 'below-draft' });
    const version = h('p');
    const short = h('p', { class: 'strip-text' });
    const strip = h('div', { class: 'strip' }, short, h('button', { class: 'plain-button', type: 'button', click: () => { checks.scrollIntoView({ block: 'start' }); $('checks-title').focus({ preventScroll: true }); } }, 'See the Checks'));
    let slow, spoken;

    /* a field grows with its text; the box around it keeps its height while the field is measured, so that the page does not jump */
    const size = () => [subject, text].forEach(({ el, input }) => {
      el.style.height = `${el.offsetHeight}px`;
      input.style.height = 'auto';
      input.style.height = `${input.scrollHeight + 4}px`;
      el.style.height = '';
    });
    const status = () => {
      const s = S.record(c.id);
      if (s.sent) fill(told, h('p', { class: 'wait-note' }, h('b', null, `Sent back by ${s.sent.name}, ${R.moment(s.sent.at)}.`), ` ${s.sent.note}`));
      else if (s.withdrawn) fill(told, h('p', { class: 'wait-note' }, h('b', null, 'Approval withdrawn.'), ` ${s.withdrawn.why} It was given by ${R.list(s.withdrawn.names)}.`));
      else fill(told);
      version.textContent = `Text version ${s.version + (S.pending(c.id) ? 1 : 0)}`;
    };
    const quick = () => {
      const list = S.checks(c.id), open = R.openChecks(list);
      fill(checks, checkList(list), h('p', { class: 'aside' }, 'Numbers written as words are not caught. That is one reason why a person reads.'));
      fill(leave, leaveButtons(c));
      fill(short, h('b', null, checksTitle(open)), open.length ? `: ${R.list(open.map((k) => k.name))}` : null);
      strip.classList.toggle('is-open', open.length > 0);
      status();
      headScore(c);
      if (list.find((k) => k.id === 'numbers').open.length) S.tour.tick(5);
      if (!open.length) S.tour.tick(6);
      const words = open.length ? `${open.length === 1 ? 'One check is' : `${open.length} checks are`} open. ${open.map((k) => `${k.name}: ${together(k)}`).join(' ')}` : 'All checks pass.';
      clearTimeout(spoken);
      if (quick.said === undefined) quick.said = words;
      else if (quick.said !== words) spoken = setTimeout(() => { quick.said = words; say(words); }, 900);
    };
    const late = () => { fill(sources, sourcesOfMessage(c)); fill(changed, changesOfMessage(c)); };
    const all = () => { quick(); late(); size(); };
    const typed = (key, input) => () => { steady(input, () => { S.edit(c.id, key, input.value); quick(); size(); }); clearTimeout(slow); slow = setTimeout(late, 180); };
    const reload = () => steady($('first-draft'), () => { const now = S.record(c.id); subject.input.value = now.subject; text.input.value = now.text; all(); });
    const line = h('p', { class: 'draft-told', role: 'status' });

    /* the subject is one line: Enter does nothing, and pasted line ends become spaces */
    subject.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
    subject.input.addEventListener('input', () => { if (/[\r\n]/.test(subject.input.value)) subject.input.value = subject.input.value.replace(/\s*[\r\n]+\s*/g, ' '); });
    subject.input.addEventListener('input', typed('subject', subject.input));
    text.input.addEventListener('input', typed('text', text.input));
    [subject.input, text.input].forEach((i) => i.addEventListener('change', () => { S.settle(c.id); status(); }));

    draftReady = () => { all(); draftReady.size = size; };
    return h('div', { class: 'draft' },
      h('div', { class: 'draft-main' },
        h('div', { class: 'over-rows' }, h('p', null, PREPARED), version),
        told, subject.el, strip, text.el,
        h('p', { class: 'buttons' },
          h('button', { class: 'btn second', type: 'button', id: 'example', click: () => {
            if (S.fillExample(c.id)) { reload(); fill(line, 'The example stands in the message. It can be changed like any other sentence.'); } else fill(line, 'The open line is already filled. The text stays as it is.');
          } }, 'Fill In an Example'), ' ',
          h('button', { class: 'btn second', type: 'button', id: 'first-draft', click: () => {
            const mine = S.backToFirst(c.id);
            if (!mine) { fill(line, 'This is the first draft.'); return; }
            reload();
            fill(line, 'The first draft stands again. ', h('button', { class: 'plain-button', type: 'button', click: () => { S.bringBack(c.id, mine); reload(); fill(line, 'Your text stands again.'); text.input.focus(); } }, 'Bring My Text Back'));
          } }, 'Back to the First Draft'), ' ',
          h('a', { class: 'btn', href: companyPath(c.id, 'approval'), id: 'to-approval', 'data-top': 'panel' }, 'To Approval')),
        line),
      h('div', { class: 'draft-side' }, checks, leave),
      sources, changed);
  }

  /* ---------- Approval ---------- */

  function approvalPanel(c) {
    if (S.stateOf(c.id) === 'below') return belowLine(c);
    S.settle(c.id);
    const r = S.record(c.id);
    const known = [];
    const numbered = (e) => { if (!known.includes(e)) known.push(e); return known.indexOf(e) + 1; };
    const letter = R.evidence(D, c, r.text, r.decisions).map((p) => h('p', { class: p.bracket ? 'is-open' : null }, p.parts.map((x) => {
      const refs = x.statements.concat(x.facts).map(numbered);
      return [h('span', { class: 'said-here', 'data-refs': refs.join(' ') }, withNumbers(x.sentence), refs.length ? h('sup', { class: 'ref' }, unseen(' Sources '), refs.join(', ')) : null), ' '];
    })));
    const notes = h('ol', { class: 'final-notes' }, known.map((e, i) => h('li', { 'data-ref': i + 1 }, h('span', { class: 'ref-n', 'aria-hidden': 'true' }, i + 1), evidenceItem(e))));
    const final = h('div', { class: 'final' },
      h('div', { class: 'final-top' }, h('div', null, h('p', { class: 'final-label' }, 'Subject'), h('h2', null, withNumbers(r.subject))), h('p', null, `Text version ${r.version}`)),
      h('div', { class: 'final-text' }, letter),
      h('div', { class: 'final-side' }, h('h3', null, 'Numbers and Sources'), known.length ? notes : h('p', null, 'No sentence names a fact from the sheet or from the facts table.')));
    /* pointing at a sentence shows its sources, pointing at a source shows its sentences */
    const point = (e) => {
      const at = e.type === 'mouseover' && e.target.closest('[data-refs], [data-ref]');
      const refs = at ? (at.dataset.refs || at.dataset.ref || '').split(' ').filter(Boolean) : [];
      final.querySelectorAll('[data-refs]').forEach((x) => x.classList.toggle('is-shown', x.dataset.refs.split(' ').some((n) => refs.includes(n))));
      final.querySelectorAll('[data-ref]').forEach((x) => x.classList.toggle('is-shown', refs.includes(x.dataset.ref)));
    };
    final.addEventListener('mouseover', point);
    final.addEventListener('mouseleave', point);
    return h('div', { class: 'approval' }, final, h('div', { class: 'decision', id: 'decision' }, decisionBox(c)));
  }

  function decisionBox(c) {
    const r = S.record(c.id), rules = S.rules();
    const redraw = (focus) => { headScore(c); fill($('decision'), decisionBox(c)); const t = $(focus); if (t) t.focus(); };
    if (S.stateOf(c.id) === 'approved') {
      return h('section', { class: 'done', 'aria-labelledby': 'done-title' }, h('h2', { id: 'done-title', tabindex: '-1' }, 'Approved'),
        r.approvals.map((a) => h('p', { class: 'done-line' }, `Approved by ${a.name}, ${R.moment(a.at)}, text version ${a.text}, rules version ${a.rules}`, a.note && h('span', { class: 'done-note' }, `Note: ${a.note}`))),
        leaveButtons(c),
        h('p', null, 'Each copy and each download stands in the log. A later change to the text, to a fact in it or to a rule withdraws the approval.'));
    }
    const open = R.openChecks(S.checks(c.id));
    const shut = open.length > 0;
    const box = (key, words) => {
      const wrong = h('p', { class: 'wrong', id: `box-${key}-wrong`, hidden: true });
      const input = h('input', { type: 'checkbox', id: `box-${key}` });
      return { key, input, el: h('div', { class: 'field' }, h('label', { class: 'tick' }, input, h('span', null, words)), wrong), tell(t) { wrong.textContent = t || ''; wrong.hidden = !t; if (t) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', wrong.id); } else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); } } };
    };
    const boxes = [box('read', 'I have read the whole message'), box('checked', 'I have checked each number against its source'), box('fits', 'It fits our relationship with this company')];
    const name = field({ id: 'approver', label: 'Your name', max: 80 });
    const note = field({ id: 'approver-note', label: 'Note', hint: 'needed only when you send it back', lines: 3, max: 500 });
    const tell = (errors) => {
      boxes.forEach((b) => b.tell(errors[b.key]));
      name.tell(errors.name);
      note.tell(errors.note);
      const first = boxes.find((b) => errors[b.key]) || (errors.name ? name : errors.note ? note : null);
      if (first) first.input.focus();
    };
    const count = rules.approvers > 1 ? `Approval ${r.approvals.length + 1} of ${rules.approvers}` : 'Approval';
    return h('form', {
      class: `waiting${shut ? ' is-shut' : ''}`, novalidate: true, 'aria-labelledby': 'decision-title',
      submit: (e) => {
        e.preventDefault();
        if (shut) return;
        const errors = S.approve(c.id, { read: boxes[0].input.checked, checked: boxes[1].input.checked, fits: boxes[2].input.checked, name: name.input.value, note: note.input.value });
        if (errors) { tell(errors); return; }
        const all = S.stateOf(c.id) === 'approved';
        redraw(all ? 'done-title' : 'decision-title');
        say(all ? 'Approved. Copy and Download are open.' : 'The first approval is in. A second person is needed.');
      }
    },
    h('h2', { id: 'decision-title', tabindex: '-1' }, shut ? 'The Form Is Closed' : count),
    shut && h('div', { class: 'shut-why' }, h('p', null, 'It opens when all checks pass. Still open:'), h('ul', null, open.map((k) => h('li', null, h('b', null, `${k.name}. `), together(k)))), h('p', null, h('a', { class: 'btn', href: companyPath(c.id, 'draft'), 'data-top': 'panel' }, 'Back to the Draft'))),
    r.sent && h('p', { class: 'wait-note' }, h('b', null, `Sent back by ${r.sent.name}, ${R.moment(r.sent.at)}.`), ` ${r.sent.note}`),
    r.withdrawn && h('p', { class: 'wait-note' }, h('b', null, 'Approval withdrawn.'), ` ${r.withdrawn.why} It was given by ${R.list(r.withdrawn.names)}.`),
    r.approvals.map((a) => h('p', { class: 'wait-note' }, h('b', null, `Approved by ${a.name}`), `, ${R.moment(a.at)}, text version ${a.text}, rules version ${a.rules}. One more person is needed.`)),
    h('fieldset', { disabled: shut }, h('legend', { class: 'unseen' }, 'Decision on this message'),
      boxes.map((b) => b.el), name.el, note.el,
      h('p', { class: 'buttons' },
        h('button', { class: 'btn', type: 'submit' }, 'Approve'), ' ',
        h('button', { class: 'btn second', type: 'button', click: () => {
          const errors = S.sendBack(c.id, { name: name.input.value, note: note.input.value });
          if (errors) { tell(errors); return; }
          redraw('decision-title');
          say('The message was sent back with your note.');
        } }, 'Send Back With a Note'))));
  }

  /* ---------- Internal Note ---------- */

  function notePanel(c) {
    const r = S.record(c.id);
    const name = field({ id: 'owner', label: 'Who keeps the relationship?', max: 80 });
    const body = c.note.body.slice(), last = body.pop();
    return h('div', { class: 'note' },
      h('section', { class: 'note-text' }, h('div', { class: 'over-rows' }, h('p', null, PREPARED)), h('h2', null, c.note.title), body.map((p) => h('p', null, withNumbers(p))), h('p', { class: 'note-end' }, last)),
      h('section', { class: 'note-side' },
        h('h2', null, 'Why There Is No Message'),
        h('p', null, `${c.name} already works in the Detroit Region. A first letter would not fit here, whatever the score. The news goes to the person who keeps the relationship.`),
        r.handed
          ? h('div', { class: 'done', id: 'handed', tabindex: '-1' }, h('h2', null, 'Handed Over'), h('p', { class: 'done-line' }, `To ${r.handed.name}, ${R.moment(r.handed.at)}`), h('p', null, 'Nothing was sent. In this demonstration the hand-over is a line in the log.'))
          : h('form', {
            class: 'waiting', novalidate: true,
            submit: (e) => { e.preventDefault(); const errors = S.handOver(c.id, name.input.value); if (errors) { name.tell(errors.name); name.input.focus(); return; } headScore(c); fill($('panel'), notePanel(c)); $('handed').focus(); }
          }, name.el, h('button', { class: 'btn', type: 'submit' }, 'Hand Over to the Relationship Owner'))));
  }

  /* ---------- Facts Table ---------- */

  function factState(f) {
    if (S.factsOut()[f.id]) return ['Out of Date', 'wait'];
    if (f.check_after && R.today() > f.check_after) return ['Due for a Check', 'wait'];
    return ['In Use', 'deep'];
  }

  function facts(row) {
    fill(main, h('div', { class: 'page' },
      h('div', { class: 'page-top' },
        h('div', null, h('h1', { tabindex: '-1' }, 'Facts Table'), h('p', { class: 'lead' }, 'Twelve findings that speak for the Detroit Region, each with its scope and its source. When one is marked as out of date, every draft that uses it stops.')),
        h('button', { class: 'btn second', type: 'button', click: () => { download('outreach-desk-facts.csv', R.csv(factRows()), 'text/csv'); say('The facts were downloaded.'); } }, 'Download as CSV')),
      h('ol', { class: 'facts' }, D.facts.map((f) => factRow(f, f.id === row)))));
    if (row && $(`fact-${row}`)) { $(`fact-${row}`).scrollIntoView({ block: 'center' }); $(`fact-title-${row}`).focus({ preventScroll: true }); }
  }

  function uses(f) {
    const drafts = S.usersOf(f), scores = D.companies.filter((c) => f.supports_score_of.includes(c.id));
    return { drafts, scores };
  }

  function factRow(f, target) {
    const li = h('li', { class: `fact${target ? ' is-target' : ''}`, id: `fact-${f.id}` });
    const draw = (asking) => {
      const out = S.factsOut()[f.id], [words, kind] = factState(f), u = uses(f);
      const verb = out ? 'Use Again' : 'Mark as Out of Date';
      const name = field({ id: `who-${f.id}`, label: 'Your name', value: S.state.name, max: 80 });
      const reason = field({ id: `why-${f.id}`, label: 'Reason', max: 300 });
      const start = h('button', { class: 'btn second', type: 'button', id: `start-${f.id}`, 'aria-expanded': String(Boolean(asking)), 'aria-label': `${verb}: ${f.what}`, click: () => { draw(!asking); if (!asking) (name.input.value ? $(`why-${f.id}`) : $(`who-${f.id}`)).focus(); } }, verb);
      fill(li,
        h('p', { class: `tag tag-${kind}` }, unseen('Fact '), h('span', { class: 'fact-n' }, f.id.slice(1)), ' ', words),
        h('div', { class: 'fact-main' },
          h('h2', { id: `fact-title-${f.id}`, tabindex: '-1' }, f.what),
          h('p', { class: 'fact-value' }, sentence(f.value)),
          h('p', null, `${f.scope}.`),
          f.note && h('p', null, f.note),
          out && h('p', { class: 'wait-note' }, h('b', null, `Marked as out of date by ${out.name}, ${R.moment(out.at)}.`), ` ${out.reason}`)),
        h('div', { class: 'fact-cell' }, h('h3', null, 'Source'), sourceLines(f.anchors)),
        h('div', { class: 'fact-cell' }, h('h3', null, 'Other Figure'), f.other ? [h('p', null, f.other), sourceLines([f.other_anchor])] : h('p', null, 'None found')),
        h('div', { class: 'fact-cell' }, h('h3', null, 'Used In'),
          u.drafts.length ? u.drafts.map((c) => h('p', null, h('a', { href: companyPath(c.id, 'draft') }, `Draft for ${c.name}`))) : h('p', null, 'No draft'),
          u.scores.map((c) => h('p', null, h('a', { href: companyPath(c.id, 'score') }, `Score of ${c.name}`))),
          start),
        asking && h('form', {
          class: 'waiting fact-form', novalidate: true,
          submit: (e) => {
            e.preventDefault();
            const hit = out ? [] : S.usersOf(f).filter((c) => S.record(c.id).approvals.length);
            const errors = S.markFact(f.id, { name: name.input.value, reason: reason.input.value });
            if (errors) { name.tell(errors.name); reason.tell(errors.reason); (errors.name ? name : reason).input.focus(); return; }
            draw(false);
            $(`start-${f.id}`).focus();
            say(out ? 'The fact is in use again.' : `The fact is marked as out of date.${hit.length ? ` The approval for ${R.list(hit.map((c) => c.name))} was withdrawn.` : ''}`);
          }
        },
        h('p', null, out ? 'The check on the drafts closes again. An approval that was withdrawn stays withdrawn.' : u.drafts.length ? `The draft for ${R.list(u.drafts.map((c) => c.name))} gets an open check, and its approval is withdrawn.` : 'No draft uses this fact now. A draft that names it later gets an open check.'),
        name.el, reason.el,
        h('p', { class: 'buttons' }, h('button', { class: 'btn', type: 'submit' }, verb), ' ', h('button', { class: 'btn second', type: 'button', click: () => { draw(false); $(`start-${f.id}`).focus(); } }, 'Cancel'))));
    };
    draw(false);
    return li;
  }

  function factRows() {
    const rows = [['Number', 'Fact', 'Figure', 'Scope', 'State', 'Source', 'Date of the source', 'Words to look for', 'Link', 'Other figure', 'Note', 'Used in drafts', 'Used in scores']];
    D.facts.forEach((f) => {
      const u = uses(f), out = S.factsOut()[f.id];
      const g = groupBySource(f.anchors);
      rows.push([f.id.slice(1), f.what, f.value, f.scope, out ? `Out of date, ${out.name}: ${out.reason}` : factState(f)[0], g.map((x) => x.source.publisher).join('; '), g.map((x) => R.day(x.source.date)).join('; '), f.anchors.map((a) => a.words).join('; '), g.map((x) => x.source.url).join(' '), f.other || '', f.note, u.drafts.map((c) => c.name).join('; '), u.scores.map((c) => c.name).join('; ')]);
    });
    return rows;
  }

  /* ---------- Rules ---------- */

  let form = null;

  function rules() {
    const saved = S.rulesEntry();
    if (!form || form.version !== saved.n) form = { version: saved.n, values: R.toForm(saved.rules) };
    const V = form.values, R1 = saved.rules;
    const inputs = {};
    const panel = h('div', { class: 'would' });
    const short = h('p', { class: 'strip-text' });
    const what = {}; R.FIELDS.forEach((f) => { what[f.id] = f; });

    const small = (id, cls, attrs) => {
      const input = h('input', Object.assign({ type: 'text', inputmode: 'numeric', id: `r-${id}`, class: `n ${cls || ''}`, value: V[id], autocomplete: 'off', 'aria-label': `${what[id].label}${what[id].unit}`, input: (e) => { V[id] = e.target.value; update(); } }, attrs || {}));
      inputs[id] = input;
      return input;
    };
    const wrongs = {};
    const wrong = (...ids) => { const p = h('p', { class: 'wrong', hidden: true, id: `r-wrong-${ids[0]}` }); wrongs[ids.join(' ')] = p; return p; };

    const step = (key, i, words, ...more) => h('li', { class: more.length ? 'has-limits' : null },
      h('div', { class: 'rule-words' }, words),
      h('div', { class: 'rule-points' }, small(`${key}-${i}`), h('span', { 'aria-hidden': 'true' }, ' points')),
      wrong(`${key}-${i}`, ...more));

    const block = (key, about, list) => h('section', { class: 'rule' }, h('h2', null, R.NAMES[key]), h('p', null, about), h('ul', null, list));
    const words = (key) => R.steps(key, R1);

    const byName = field({ id: 'rules-name', label: 'Your name', value: S.state.name, max: 80 });
    const why = field({ id: 'rules-reason', label: 'Reason', max: 300 });

    const approvers = h('fieldset', { class: 'two' }, h('legend', null, 'People who must approve'),
      ['1', '2'].map((n) => h('label', { class: 'tick' }, h('input', { type: 'radio', name: 'approvers', value: n, checked: V.approvers === n, change: () => { V.approvers = n; update(); } }), h('span', null, n === '1' ? 'One person' : 'Two different people'))));

    const from = h('input', { type: 'date', id: 'r-from', value: V.from, min: D.read_on, 'aria-label': what.from.label, input: (e) => { V.from = e.target.value; update(); } });
    inputs.from = from;
    const promises = h('textarea', { id: 'r-promises', rows: 3, value: V.promises, 'aria-label': 'Words that promise something', input: (e) => { V.promises = e.target.value; update(); } });
    inputs.promises = promises;

    fill(main, h('div', { class: 'page' },
      h('div', { class: 'page-top' },
        h('div', null, h('h1', { tabindex: '-1' }, 'Rules'), h('p', { class: 'lead' }, `Version ${saved.n}. Each value can be changed, and the panel shows what would follow before anything is saved. The points are our proposal, not DRP\u2019s.`)),
        h('button', { class: 'btn second', type: 'button', click: () => { download(`outreach-desk-rules-version-${saved.n}.txt`, R.rulesAsText(saved.rules, saved.n, D.rules.targets.areas)); say('The rules were downloaded.'); } }, 'Download the Rules as Text')),
      h('div', { class: 'rules' },
        h('div', { class: 'rules-main' },
          h('div', { class: 'strip' }, short, h('button', { class: 'plain-button', type: 'button', click: () => { panel.scrollIntoView({ block: 'start' }); $('would-title').focus({ preventScroll: true }); } }, 'See All Scores')),
          h('section', { class: 'rule rule-first' }, h('h2', null, 'Line for a Draft'), h('ul', null,
            h('li', null, h('div', { class: 'rule-words' }, 'A draft opens from'), h('div', { class: 'rule-points' }, small('line'), h('span', { 'aria-hidden': 'true' }, ' points')), wrong('line')))),
          block('technology', ['The seven areas are DRP\u2019s own, from its request of November 2, 2026: ', D.rules.targets.areas.map((a, i) => (i ? a.charAt(0).toLowerCase() + a.slice(1) : a)).join(', '), '.'], words('technology').map((w, i) => step('technology', i, w))),
          block('vehicles', 'How much of the business is vehicles.', words('vehicles').map((w, i) => step('vehicles', i, w))),
          block('size', 'The better of money and jobs counts. A figure with only one source counts one step lower.', [
            step('size', 0, ['Large: from $', small('big-money', 'mid'), ' million or ', small('big-jobs', 'mid'), ' jobs'], 'big-money', 'big-jobs'),
            step('size', 1, ['Middle: from $', small('middle-money', 'mid'), ' million or ', small('middle-jobs', 'mid'), ' jobs'], 'middle-money', 'middle-jobs'),
            step('size', 2, 'Smaller'), step('size', 3, 'Not stated')]),
          block('freshness', 'The age of the announcement.', [
            [0, 1, 2].map((i) => step('freshness', i, ['Up to ', small(`days-${i}`, 'mid'), ' days old'], `days-${i}`)),
            step('freshness', 3, 'Older'),
            h('li', { class: 'rule-date' }, h('div', { class: 'rule-words' }, h('label', { for: 'r-from' }, 'Counted from '), from, ' ', h('button', { class: 'btn second', type: 'button', click: () => { V.from = R.today(); from.value = V.from; update(); } }, 'Use Today')), wrong('from'))]),
          block('footprint', 'What the company does in the United States.', words('footprint').map((w, i) => step('footprint', i, w))),
          block('reason', 'What the Detroit Region can offer to this company.', words('reason').map((w, i) => step('reason', i, w))),
          h('section', { class: 'rule' }, h('h2', null, 'The Message'), h('ul', null,
            h('li', null, h('div', { class: 'rule-words' }, 'Most words, without lines in brackets'), h('div', { class: 'rule-points' }, small('words'), h('span', { 'aria-hidden': 'true' }, ' words')), wrong('words')),
            h('li', { class: 'rule-list' }, h('label', { for: 'r-promises' }, 'Words that promise something. The plural is caught too.'), promises, wrong('promises')),
            h('li', { class: 'rule-list' }, approvers))),
          h('section', { class: 'rule fixed' }, h('h2', null, 'Rules That Stay Locked'), h('ul', null, R.FIXED.map((t) => h('li', null, mark('Locked', 'deep'), h('p', null, t))))),
          h('section', { class: 'rule versions' }, h('h2', null, 'All Versions'), h('ol', { reversed: true }, S.state.rules.slice().reverse().map((v) => h('li', null,
            h('h3', null, `Version ${v.n}`), h('p', null, `${v.at ? R.moment(v.at) : R.day(v.day)}, ${v.by}. ${v.reason}`), v.changes.length ? h('ul', null, v.changes.map((t) => h('li', null, t))) : null))))),
        panel)));

    const told = h('p', { class: 'would-told', id: 'rules-told', role: 'status', tabindex: '-1' });
    const verdict = h('p', { class: 'would-say', role: 'status' });
    const top = h('p', { hidden: true }), lost = h('p'), changed = h('ul', { class: 'would-list', hidden: true });
    const bars = h('ol', { class: 'would-rows' });
    const rows = Object.fromEntries(D.order.map((id) => {
      const score = h('span', { class: 'would-score' }), move = h('span', { class: 'would-state' });
      const li = h('li', null, h('p', null, h('span', { class: 'would-name' }, S.byId[id].name), score, move),
        h('span', { class: 'would-track', 'aria-hidden': 'true' }, h('span', { class: 'would-after' }), h('span', { class: 'would-before' }), h('span', { class: 'would-was' }), h('span', { class: 'would-line' })));
      bars.append(li);
      return [id, { li, score, move }];
    }));
    const save = h('button', { class: 'btn pale', type: 'submit', id: 'rules-save' }, 'Save');
    let next = null, list = [];

    put(panel,
      h('h2', { id: 'would-title', tabindex: '-1' }, 'What Would Change'), verdict, bars, top, lost, changed,
      h('form', {
        novalidate: true,
        submit: (e) => {
          e.preventDefault();
          if (!next || !list.length) { told.textContent = next ? 'Save opens as soon as a value differs.' : 'Save opens when every field makes sense.'; return; }
          const lines = list.length, errors = S.saveRules(next, { name: byName.input.value, reason: why.input.value });
          byName.tell(errors && errors.name);
          why.tell(errors && errors.reason);
          if (errors) { (errors.name ? byName : why).input.focus(); return; }
          form = null;
          redo(`Version ${S.rulesEntry().n} is saved. The log has ${R.plural(lines, 'new line', 'new lines')} for it.`, 'rules-told');
        }
      },
      byName.el, why.el,
      h('p', { class: 'buttons' }, save, ' ',
        h('button', { class: 'btn ghost', type: 'button', click: () => {
          const had = !next || list.length;
          form.values = R.toForm(saved.rules);
          redo(had ? 'The changes are discarded.' : 'There was nothing to discard.', 'rules-told');
        } }, 'Discard Changes'), ' ',
        h('button', { class: 'btn ghost', type: 'button', click: () => {
          const first = R.toForm(S.state.rules[0].rules);
          if (JSON.stringify(first) === JSON.stringify(V)) { told.textContent = 'The fields already show version 1.'; return; }
          form.values = first;
          redo(saved.n === 1 ? 'The fields show version 1 again.' : 'The fields show version 1 again. With a name and a reason it is saved as a new version.', saved.n === 1 ? 'rules-told' : 'rules-name');
        } }, 'Back to Version 1')),
      told));

    function redo(note, focus) { steady($('rules-save'), rules); $('rules-told').textContent = note; $(focus).focus(); }

    function update() { steady(document.activeElement || main, show); }

    function show() {
      const got = R.readForm(V, D.read_on);
      told.textContent = '';
      next = got.rules;
      list = next ? R.ruleChanges(R1, next) : [];
      Object.entries(wrongs).forEach(([ids, p]) => {
        const hit = ids.split(' ').filter((id) => got.errors[id]);
        p.textContent = hit.map((id) => got.errors[id]).join(' ');
        p.hidden = !hit.length;
        ids.split(' ').forEach((id) => {
          const el = inputs[id];
          if (got.errors[id]) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', p.id); } else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
        });
      });
      const after = next || R1, max = Math.max(R.highest(R1), R.highest(after), 1);
      const look = R.preview(D, R1, after), moves = look.filter((x) => x.opens || x.locks);
      const said = !next ? 'Some values need another look first. The fields say what is wrong.'
        : !list.length ? 'Nothing yet. No value differs from the saved rules.'
          : moves.length ? moves.map((x) => `${x.company.name} ${x.opens ? 'opens' : 'locks'}: ${x.after} points, the line is ${after.line}.`).join(' ') : 'No draft opens or locks.';
      if (verdict.textContent !== said) { verdict.textContent = said; short.textContent = said; }
      if (moves.length && V.line.length > 1) S.tour.tick(10);
      bars.style.setProperty('--was', (R1.line / max) * 100);
      bars.style.setProperty('--line', (after.line / max) * 100);
      look.forEach((x) => {
        const row = rows[x.company.id];
        row.li.style.setProperty('--before', (x.before / max) * 100);
        row.li.style.setProperty('--after', (x.after / max) * 100);
        fill(row.score, x.before === x.after ? x.after : [h('s', null, unseen('before '), x.before), ' ', h('b', null, unseen('after '), x.after)]);
        row.move.className = x.opens || x.locks ? 'would-move' : 'would-state';
        row.move.textContent = x.company.in_region ? 'No first letter' : x.opens ? 'Opens' : x.locks ? 'Locks' : x.will ? 'Open' : 'Locked';
      });
      top.hidden = R.highest(after) === 100;
      top.textContent = `The highest possible score is ${R.highest(after)}.`;
      const approved = D.companies.filter((c) => c.draft && S.record(c.id).approvals.length).map((c) => c.name);
      lost.textContent = !approved.length ? 'No approval is in place, so none would be withdrawn.' : `${approved.length === 1 ? 'The approval' : 'The approvals'} for ${R.list(approved)} would be withdrawn.`;
      changed.hidden = !list.length;
      fill(changed, list.map((x) => h('li', null, x.text)));
      const ready = next && list.length;
      save.classList.toggle('shut', !ready);
      if (ready) save.removeAttribute('aria-disabled'); else save.setAttribute('aria-disabled', 'true');
    }
    update();
    const hold = () => { panel.style.top = `${Math.min(16, window.innerHeight - panel.offsetHeight - ($('guide').hidden ? 16 : 84))}px`; };
    if (rules.watch) rules.watch.disconnect();
    if (window.ResizeObserver) { rules.watch = new ResizeObserver(hold); rules.watch.observe(panel); rules.watch.observe(document.body); }
  }

  /* ---------- Log ---------- */

  const filter = { company: '', action: '' };
  const when = (e) => (e.at ? R.moment(e.at) : R.day(e.day));
  const LOG_HEAD = ['Day and Time', 'Action', 'Company', 'Person', 'Text Version', 'Rules Version', 'Note'];
  const LOG_TAG = { approved: 'deep', handed: 'deep', withdrawn: 'wait', sent: 'wait', old: 'wait' };

  function log() {
    S.tour.tick(9);
    const all = S.state.log.slice().reverse();
    const shown = all.filter((e) => (!filter.company || (filter.company === '-' ? !e.company : e.company === filter.company)) && (!filter.action || e.action === filter.action));
    const pick = (key, label, options) => h('div', { class: 'field' }, h('label', { for: `log-${key}` }, label), h('select', { id: `log-${key}`, change: (e) => { filter[key] = e.target.value; log(); $(`log-${key}`).focus(); } }, h('option', { value: '' }, 'All'), options.map(([v, t]) => { const o = h('option', { value: v }, t); if (filter[key] === v) o.selected = true; return o; })));
    const cells = (e) => [when(e), S.DID[e.action], e.company ? S.byId[e.company].name : '', e.person, e.text || '', e.rules, e.note];
    fill(main, h('div', { class: 'page' },
      h('div', { class: 'page-top' },
        h('div', null, h('h1', { tabindex: '-1' }, 'Log'), h('p', { class: 'lead' }, 'At DRP the log would be a SharePoint list that staff can read and not change.')),
        h('button', { class: 'btn second', type: 'button', click: () => { download('outreach-desk-log.csv', R.csv([LOG_HEAD].concat(shown.map(cells))), 'text/csv'); say('The log was downloaded.'); } }, 'Download as CSV')),
      h('div', { class: 'filters' }, pick('company', 'Company', D.order.map((id) => [id, S.byId[id].name]).concat([['-', 'No company']])), pick('action', 'Action', [...new Set(all.map((e) => e.action))].map((a) => [a, S.DID[a]])),
        h('p', { role: 'status' }, shown.length === all.length ? R.plural(all.length, 'line', 'lines') : `${shown.length} of ${R.plural(all.length, 'line', 'lines')}`)),
      h('table', { class: 'log', role: 'table' }, h('caption', { class: 'unseen' }, 'The log, newest line first'),
        h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' }, LOG_HEAD.map((t) => h('th', { scope: 'col', role: 'columnheader' }, t)))),
        h('tbody', { role: 'rowgroup' }, shown.length ? shown.map((e) => h('tr', { role: 'row' }, cells(e).map((t, i) => h('td', { role: 'cell', 'data-label': LOG_HEAD[i], class: t === '' ? 'empty' : null }, i === 1 ? mark(t, LOG_TAG[e.action] || 'light') : String(t)))))
          : h('tr', { role: 'row' }, h('td', { role: 'cell', colspan: '7' }, 'No line fits both choices.')))),
      h('p', { class: 'aside' }, `Where no name was typed, the log says ${S.VISITOR}. At DRP the name would come from the sign-in.`)));
  }

  /* ---------- About ---------- */

  const ABOUT = [
    ['What Is Real', 'The six companies, their announcements, the dates and the links. The figures in the facts table. The seven technology areas, which DRP named in its request of November 2, 2026.'],
    ['What Was Prepared', 'Ahzi prepared the sheets, the reasons for the points and the first drafts beforehand, with the help of AI, as the workflow would do it at DRP. Each passage was compared with the text of its page on December 30, 2026. No AI runs on this page.'],
    ['What Runs Live', 'The score, the checks, the lock before approval, the effect of a changed rule and the log run in your browser. What you type stays there.'],
    ['What Is Different at DRP', 'The sheets and drafts would come from the AI product in DRP\u2019s own account. Approval would run in Teams or Outlook, and the log would be a SharePoint list. DRP\u2019s own company profiles, scoring framework and messages would take the place of ours. The points on this page are our proposal, not DRP\u2019s.'],
    ['Rights', 'The source texts belong to their publishers. We show only the few words that carry a fact and link to the place. Two of them, gasworld and Quantum Commodity Intelligence, show only their first lines without a subscription.']
  ];
  const ANSWERS = [
    ['Companies and Score', '#/companies', 'Part B, audience segmentation and outreach by company. Section 2, use of corporate intelligence and regional assets without doing that work twice.'],
    ['Sheet', companyPath('niron', 'sheet'), 'Part B, source attribution and company-specific material from GEM\u2019s findings. Section 2, source verification.'],
    ['Draft', companyPath('niron', 'draft'), 'Part B, email drafts and personalization for one company, with the changes marked.'],
    ['Approval', companyPath('niron', 'approval'), 'Parts A and B and Section 2: a person reviews every output, and nothing goes out without DRP\u2019s approval.'],
    ['Facts Table', '#/facts', 'Part B, refreshing messages when research changes. Part C, one set of findings behind every message.'],
    ['Rules', '#/rules', 'Part A, governance framework. Part D, workflow maintenance and refinement by DRP\u2019s own staff.'],
    ['Log', '#/log', 'Part B, documented quality controls. Part E, evaluation and documented approval controls.'],
    ['Downloads', '#/log', 'Section 2, access to and export of content, templates, workflows and reports. The sheet, the message, the facts, the rules and the log can each be saved as a file.']
  ];

  function about() {
    fill(main, h('div', { class: 'page about' },
      h('h1', { tabindex: '-1' }, 'About This Demonstration'),
      ABOUT.map(([t, p]) => h('section', { class: 'about-part' }, h('h2', null, t), h('p', null, p))),
      h('section', null, h('h2', { class: 'about-title' }, 'Which Screen Answers Which Part of the Request'),
        h('table', { class: 'answers', role: 'table' }, h('caption', { class: 'unseen' }, 'Screens and parts of DRP\u2019s request'),
          h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' }, h('th', { scope: 'col', role: 'columnheader' }, 'Screen'), h('th', { scope: 'col', role: 'columnheader' }, 'Part of the Request'))),
          h('tbody', { role: 'rowgroup' }, ANSWERS.map(([t, to, p]) => h('tr', { role: 'row' }, h('th', { scope: 'row', role: 'rowheader' }, h('a', { href: to }, t)), h('td', { role: 'cell' }, p))))))));
  }

  /* ---------- the ten steps, on the other screens ---------- */

  let where = 'companies';

  function guide() {
    const box = $('guide'), n = nextStep();
    const show = S.tour.isOpen() && where !== 'companies';
    box.hidden = !show;
    document.body.classList.toggle('has-guide', show);
    if (!show) return;
    const key = `${n}`;
    if (box.dataset.step === key) return;
    box.dataset.step = key;
    const hide = h('button', { class: 'btn ghost', type: 'button', click: () => { S.tour.show(false); main.focus({ preventScroll: true }); } }, n < 0 ? 'Close' : 'Hide');
    fill(box, n < 0
      ? h('p', null, h('b', null, 'All ten steps are done.'), ' Thank you for your time.')
      : h('p', null, h('span', { class: 'guide-n' }, `Step ${n + 1} of ${STEPS.length} `), h('a', { href: STEPS[n][2] }, STEPS[n][0]), h('span', { class: 'guide-text' }, ` ${STEPS[n][1]}`)), hide);
  }

  /* ---------- addresses ---------- */

  const TITLE = 'Outreach Desk: Working Demonstration by Ahzi';
  let started = false;
  let onTop = null;

  function route() {
    S.settleAll();
    const [view, a, b, c] = location.hash.replace(/^#\/?/, '').split('/').map((x) => { try { return decodeURIComponent(x); } catch (e) { return ''; } });
    const before = where + (current ? current.id : '');
    let name;
    draftReady = () => {};
    if (view === 'company' && S.byId[a]) {
      where = 'company';
      const tab = company(a, b, c);
      if (tab !== b) history.replaceState(null, '', companyPath(a, tab));
      name = `${S.byId[a].name}, ${tabsOf(S.byId[a]).find((t) => t[0] === tab)[1]}`;
    } else {
      current = null;
      where = ['facts', 'rules', 'log', 'about'].includes(view) ? view : 'companies';
      if (where === 'companies' && view !== 'companies') history.replaceState(null, '', '#/companies');
      ({ companies: () => companies(!started), facts: () => facts(factById(a) ? a : null), rules, log, about }[where])();
      name = main.querySelector('h1').textContent;
    }
    document.title = where === 'companies' ? TITLE : `${name}. ${TITLE}`;
    document.querySelectorAll('.menu a').forEach((x) => { if (x.dataset.view === (where === 'company' ? 'companies' : where)) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    guide();
    if (started) settleView(before, c);
    started = true;
    onTop = null;
  }

  function settleView(before, row) {
    const stays = before === where + (current ? current.id : '');
    if (where === 'company' && row && $(`st-${row}`)) {
      $(`st-${row}`).scrollIntoView({ block: 'center' });
      const b = $(`st-${row}`).querySelector('button');
      (b || $(`st-${row}`)).focus({ preventScroll: true });
    } else if (onTop) {
      $(onTop).parentNode.querySelector('.tabs').scrollIntoView({ block: 'start' });
      const t = $('decision-title') || $('done-title') || $(`tab-${current.tab}`);
      t.focus({ preventScroll: true });
    } else if (!stays && !(where === 'facts' && document.activeElement && document.activeElement.id.startsWith('fact-title'))) {
      window.scrollTo(0, 0);
      main.querySelector('h1').focus({ preventScroll: true });
    }
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[data-top]');
    if (a) onTop = a.dataset.top;
  });

  /* ---------- the frame ---------- */

  $('skip').addEventListener('click', (e) => { e.preventDefault(); main.focus(); main.scrollIntoView(); });

  const ask = (open) => { $('ask').hidden = !open; $('over').setAttribute('aria-expanded', String(open)); (open ? $('ask-yes') : $('over')).focus(); };
  $('over').addEventListener('click', () => ask($('ask').hidden));
  $('ask-no').addEventListener('click', () => ask(false));
  $('ask').addEventListener('keydown', (e) => { if (e.key === 'Escape') ask(false); });
  $('ask-yes').addEventListener('click', () => {
    form = null;
    filter.company = filter.action = '';
    S.reset();
    $('ask').hidden = true;
    $('over').setAttribute('aria-expanded', 'false');
    current = null;
    if (location.hash === '#/companies') { companies(); guide(); window.scrollTo(0, 0); main.querySelector('h1').focus({ preventScroll: true }); } else location.hash = '#/companies';
    say('Everything stands as on the first visit.');
  });

  S.listen(() => { $('keeps').hidden = S.keeps; guide(); });
  $('keeps').hidden = S.keeps;
  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', () => S.settleAll());
  window.addEventListener('resize', () => { if (draftReady.size && $('message')) draftReady.size(); });
  window.addEventListener('storage', (e) => { if (e.key === 'ahzi-outreach-desk-1' && e.newValue && !document.hasFocus()) { S.reload(); current = null; form = null; route(); } });
  route();
})();
