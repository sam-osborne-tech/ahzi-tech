/* Score, checks and states. No page code in this file: every function takes data and returns data. */
(function () {
  'use strict';

  const OPEN_LINE = '[Add one sentence of your own.]';
  const NAME_MARK = '[name]';
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /* ---------- small helpers ---------- */

  const squash = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const sameName = (a, b) => squash(a).toLowerCase() === squash(b).toLowerCase();
  const plural = (n, one, many) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

  function day(iso) {
    if (!iso) return 'no date shown';
    const [y, m, d] = iso.split('-').map(Number);
    return d ? `${MONTHS[m - 1]} ${d}, ${y}` : `${MONTHS[m - 1]} ${y}`;
  }

  function moment(iso) {
    const t = new Date(iso);
    const h = t.getHours();
    const clock = `${h % 12 || 12}:${String(t.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
    return `${MONTHS[t.getMonth()]} ${t.getDate()}, ${t.getFullYear()}, ${clock}`;
  }

  function today(now) {
    const t = now || new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }

  const daysBetween = (from, to) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 864e5);
  const money = (millions) => (millions >= 1000 ? `$${millions / 1000} billion` : `$${millions} million`);

  /* ---------- the score ---------- */

  const KEYS = ['technology', 'vehicles', 'size', 'freshness', 'footprint', 'reason'];
  const NAMES = {
    technology: 'Technology',
    vehicles: 'Vehicles',
    size: 'Size',
    freshness: 'Freshness',
    footprint: 'U.S. Footprint',
    reason: 'Reason for the Region'
  };

  /* the steps of each rule in plain words, best step first */
  function steps(key, R) {
    switch (key) {
      case 'technology': return [
        'The main product is, or goes straight into, one of the seven areas',
        'Another system for vehicles, or one of the seven areas but made mainly for other markets',
        'None of these'];
      case 'vehicles': return ['Vehicles are the main market', 'Vehicles are one of several markets', 'No vehicles'];
      case 'size': return [
        `Large: from ${money(R.size.big.dollars_millions)} or ${R.size.big.jobs.toLocaleString('en-US')} jobs`,
        `Middle: from ${money(R.size.middle.dollars_millions)} or ${R.size.middle.jobs.toLocaleString('en-US')} jobs`,
        'Smaller', 'Not stated'];
      case 'freshness': return [
        `Up to ${R.freshness[0][0]} days old`, `Up to ${R.freshness[1][0]} days old`, `Up to ${R.freshness[2][0]} days old`, 'Older'];
      case 'footprint': return ['First plant in the United States', 'Growing here', 'Neither'];
      default: return [
        'A finding from GEM or DRP, and a place, a program or a group of customers in the 11 counties',
        'One of the two', 'None'];
    }
  }

  function points(key, R) {
    if (key === 'size') return [R.size.big.points, R.size.middle.points, R.size.small.points, R.size.none.points];
    if (key === 'freshness') return R.freshness.map((f) => f[1]).concat(R.older);
    return R.points[key];
  }

  const highest = (R) => KEYS.reduce((sum, k) => sum + Math.max(...points(k, R)), 0);

  function sizeStep(value, unit, sources, R) {
    if (value == null) return { full: 3, counted: 3 };
    const full = value >= R.size.big[unit] ? 0 : value >= R.size.middle[unit] ? 1 : 2;
    return { full, counted: sources === 1 ? Math.min(3, full + 1) : full };
  }

  function score(company, R) {
    const rows = KEYS.map((key) => {
      const list = points(key, R);
      const row = { key, name: NAMES[key], possible: Math.max(...list), proof: company.proof[key], reason: company.why[key] };
      if (key === 'size') {
        const z = company.inputs.size;
        const m = sizeStep(z.dollars_millions, 'dollars_millions', z.dollars_sources, R);
        const j = sizeStep(z.jobs, 'jobs', z.jobs_sources, R);
        const best = list[j.counted] >= list[m.counted] ? j : m;
        row.step = best.counted;
        if (best.counted !== best.full) {
          const what = best === j ? `${z.jobs.toLocaleString('en-US')} jobs` : money(z.dollars_millions);
          row.reason = `${what} would give ${list[best.full]}. Only one source says so, so it counts one step lower.`;
        }
      } else if (key === 'freshness') {
        const age = Math.max(0, daysBetween(company.announced, R.count_from));
        const at = R.freshness.findIndex((f) => age <= f[0]);
        row.step = at < 0 ? 3 : at;
        row.age = age;
        row.reason = `${plural(age, 'day', 'days')} old on ${day(R.count_from)}.`;
      } else {
        row.step = company.inputs[key];
      }
      row.points = list[row.step];
      row.words = steps(key, R)[row.step];
      return row;
    });
    return { rows, total: rows.reduce((sum, r) => sum + r.points, 0), max: highest(R) };
  }

  /* ---------- the state of a company ---------- */

  const STATE = {
    ready: 'Draft Ready',
    approved: 'Approved',
    withdrawn: 'Approval Withdrawn',
    sent: 'Sent Back',
    below: 'Below the Line',
    region: 'Already in the Region',
    handed: 'Handed Over'
  };

  function state(company, record, R) {
    if (company.in_region) return record.handed ? 'handed' : 'region';
    if (score(company, R).total < R.line) return 'below';
    if (record.approvals.length >= R.approvers) return 'approved';
    if (record.sent) return 'sent';
    if (record.withdrawn) return 'withdrawn';
    return 'ready';
  }

  /* ---------- reading a text ---------- */

  const numbers = (t) => (String(t).match(/\d[\d,]*(?:\.\d+)?/g) || []).map((n) => n.replace(/,+$/, ''));
  const plain = (n) => n.replace(/,/g, '');
  const soft = (t) => squash(t).toLowerCase().replace(/(\d),(?=\d{3})/g, '$1').replace(/\s*%/g, ' percent').replace(/[\u2018\u2019]/g, "'");
  const has = (text, words) => soft(text).includes(soft(words));
  const paragraphs = (text) => String(text).split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const inBrackets = (p) => /^\s*\[.*\]\s*$/.test(p);
  const countWords = (text) => paragraphs(text).filter((p) => !inBrackets(p)).join(' ').split(/\s+/).filter(Boolean).length;

  const MAIL = /[\w.+-]+@[\w-]+\.[\w.-]*\w/g;
  const PHONE = /(?:\+?1[ .-]?)?\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}/g;

  /* splits a paragraph into sentences; "U.S. production" and "3.2 million" stay in one piece */
  function sentences(paragraph) {
    const out = [];
    let from = 0;
    for (let i = 0; i < paragraph.length; i++) {
      if (!'.?!'.includes(paragraph[i])) continue;
      const rest = paragraph.slice(i + 1);
      const next = rest.match(/^["'\u201d\u2019)]*\s+(\S)/);
      if (!next || !/[A-Z\d"'\u201c(\[]/.test(next[1])) continue;
      if (/\b[A-Z]\.$|\b(?:Mr|Ms|Dr|Inc|Ltd|Co|No|St)\.$/.test(paragraph.slice(from, i + 1))) continue;
      const end = i + 1 + rest.match(/^["'\u201d\u2019)]*/)[0].length;
      out.push(paragraph.slice(from, end).trim());
      from = end;
      i = end - 1;
    }
    const tail = paragraph.slice(from).trim();
    if (tail) out.push(tail);
    return out;
  }

  /* ---------- numbers and where they stand ---------- */

  const years = new Set();
  let factNumbers = [];

  function prepare(data) {
    factNumbers = data.facts.map((f) => ({ fact: f, set: new Set(f.numbers.map(plain)) }));
    data.facts.forEach((f) => f.numbers.forEach((n) => { if (/^20\d\d$/.test(n)) years.add(n); }));
  }

  const factUsed = (fact, text) => fact.in_use_when.some((w) => has(text, w));
  const factsIn = (data, text) => data.facts.filter((f) => paragraphs(text).some((p) => factUsed(f, p)));

  function statementsWith(company, n, decisions) {
    return company.statements.filter((s) => {
      if (s.mark === 'Not Stated') return false;
      const own = numbers(s.text).map(plain);
      if (!own.includes(n)) return false;
      const d = decisions && decisions[s.id];
      if (d) return d.numbers.includes(n);
      return true;
    });
  }

  function withoutKnownDates(company, text) {
    const full = day(company.announced);
    const short = full.replace(/, \d+$/, '');
    return text.split(full).join(' ').split(short).join(' ').replace(new RegExp(`\\b${company.announced.slice(0, 4)}\\b`, 'g'), ' ');
  }

  /* ---------- the eight checks ---------- */

  const quote = (t) => `\u201c${t}\u201d`;
  const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

  function promiseFinder(word) {
    const w = squash(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
    const forms = /y$/i.test(w) ? `${w.slice(0, -1)}(?:y|ies)` : `${w}(?:s|es)?`;
    return new RegExp(`\\b${forms}\\b`, 'i');
  }

  function check(data, company, draft, R, factsOut, decisions) {
    const paras = paragraphs(draft.text);
    const places = [{ where: 'in the subject line', text: String(draft.subject) }].concat(paras.map((p) => ({ where: 'in the same paragraph', text: p })));
    const unknown = [], single = [], unnamed = [], old = [], promised = [], personal = [];
    const add = (to, line) => { if (!to.includes(line)) to.push(line); };

    places.forEach(({ where, text }) => {
      const clean = withoutKnownDates(company, text.replace(MAIL, ' ').replace(PHONE, ' '));
      numbers(clean).forEach((shown) => {
        const n = plain(shown);
        if (factNumbers.some((f) => f.set.has(n) && (years.has(n) || factUsed(f.fact, text)))) return;
        const found = statementsWith(company, n, decisions);
        if (found.some((s) => s.mark === 'Two Sources')) return;
        if (found.length) {
          const names = [...new Set(found.flatMap((s) => s.anchors.map((a) => data.sources[a.source].publisher)))];
          if (!names.some((x) => has(text, x))) add(single, `Only one source has ${quote(shown)}: ${names.join(' or ')}. Its name belongs ${where}.`);
          return;
        }
        add(unknown, `${quote(shown)} stands neither on the sheet of ${company.name} nor in the facts table.`);
      });
      data.facts.forEach((f) => {
        if (!factUsed(f, text)) return;
        if (factsOut[f.id]) add(old, `Fact ${f.id.slice(1)} is marked as out of date: ${f.what}.`);
        if (f.must_name.length && !f.must_name.some((m) => has(text, m))) {
          const said = f.in_use_when.find((w) => has(text, w));
          add(unnamed, `${quote(said)} needs the name of its source ${where}: ${f.must_name[0]}.`);
        }
      });
    });

    const all = `${draft.subject}\n${draft.text}`;
    R.promises.forEach((w) => {
      const hit = all.match(promiseFinder(w));
      if (hit) add(promised, `${quote(hit[0])} promises something. A first letter does not do that.`);
    });
    (all.match(MAIL) || []).forEach((m) => add(personal, `An email address stands in the text: ${m}`));
    (all.match(PHONE) || []).forEach((m) => add(personal, `A phone number stands in the text: ${m.trim()}`));
    if (paras.length && !draft.text.includes(NAME_MARK)) personal.push(`${NAME_MARK} is gone. The name of the person is added in Salesforce or HubSpot, not here.`);

    const count = countWords(draft.text);
    const length = [];
    if (!squash(draft.subject)) length.push('The subject line is empty.');
    if (!count) length.push('The message is empty.');
    if (count > R.words) length.push(`${plural(count, 'word', 'words')}. The limit is ${R.words}.`);

    const anyNumber = places.some((p) => numbers(p.text).length);
    return [
      { id: 'own', name: 'Own Sentence', open: draft.text.includes(OPEN_LINE) ? [`The line ${quote(OPEN_LINE)} waits for a sentence of yours, or for the example.`] : [], fine: 'No open line is left.' },
      { id: 'numbers', name: 'Numbers', open: unknown, fine: anyNumber ? 'Every number has a source.' : 'No number in digits.' },
      { id: 'single', name: 'One Source', open: single, fine: 'No single source is left unnamed.' },
      { id: 'figures', name: 'GEM and DRP Figures', open: unnamed, fine: 'Each figure names its source.' },
      { id: 'old', name: 'Out of Date', open: old, fine: 'No fact used is out of date.' },
      { id: 'length', name: 'Length', open: length, fine: `${plural(count, 'word', 'words')} of at most ${R.words}.` },
      { id: 'promises', name: 'Promises', open: promised, fine: 'No word from the list of promises.' },
      { id: 'personal', name: 'Personal Data', open: personal, fine: 'No name, email or phone number.' }
    ];
  }

  const openChecks = (checks) => checks.filter((c) => c.open.length);

  /* ---------- which source stands behind which sentence ---------- */

  function evidence(data, company, text, decisions) {
    return paragraphs(text).map((para) => ({
      para,
      bracket: inBrackets(para),
      parts: sentences(para).map((sentence) => {
        const facts = data.facts.filter((f) => factUsed(f, sentence));
        const statements = new Map();
        company.statements.forEach((s) => {
          if ((company.cues[s.id] || []).some((w) => has(sentence, w))) statements.set(s.id, s);
        });
        numbers(withoutKnownDates(company, sentence.replace(MAIL, ' ').replace(PHONE, ' '))).map(plain).forEach((n) => {
          if (years.has(n) || factNumbers.some((f) => facts.includes(f.fact) && f.set.has(n))) return;
          statementsWith(company, n, decisions).forEach((s) => statements.set(s.id, s));
        });
        return { sentence, facts, statements: company.statements.filter((s) => statements.has(s.id)) };
      })
    }));
  }

  /* ---------- words added and removed ---------- */

  /* one or two equal words between two changes belong to the change, so that a new sentence is read in one piece */
  function joined(runs) {
    const out = [];
    let old = [], fresh = [];
    const kindsFrom = (i, step) => { const k = []; for (let n = i + step; runs[n] && runs[n].kind !== 'same'; n += step) k.push(runs[n].kind); return k; };
    const close = () => {
      if (old.length) out.push({ kind: 'gone', words: old });
      if (fresh.length) out.push({ kind: 'new', words: fresh });
      old = []; fresh = [];
    };
    runs.forEach((run, i) => {
      if (run.kind === 'gone') { old = old.concat(run.words); return; }
      if (run.kind === 'new') { fresh = fresh.concat(run.words); return; }
      const left = kindsFrom(i, -1), right = kindsFrom(i, 1), both = left.concat(right);
      if (left.length && right.length && both.includes('gone') && both.includes('new') && run.words.length < 3 && !run.words.includes('\u00b6')) {
        old = old.concat(run.words); fresh = fresh.concat(run.words); return;
      }
      close();
      out.push(run);
    });
    close();
    return out;
  }

  function changes(before, after) {
    const split = (t) => paragraphs(t).join(' \u00b6 ').split(/\s+/).filter(Boolean);
    const a = split(before), b = split(after);
    const w = b.length + 1;
    const table = new Uint16Array((a.length + 1) * w);
    for (let i = a.length - 1; i >= 0; i--) {
      for (let j = b.length - 1; j >= 0; j--) {
        table[i * w + j] = a[i] === b[j] ? table[(i + 1) * w + j + 1] + 1 : Math.max(table[(i + 1) * w + j], table[i * w + j + 1]);
      }
    }
    const runs = [];
    const push = (kind, word) => {
      const last = runs[runs.length - 1];
      if (last && last.kind === kind) last.words.push(word); else runs.push({ kind, words: [word] });
    };
    let i = 0, j = 0;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) { push('same', a[i]); i++; j++; }
      else if (j >= b.length || (i < a.length && table[(i + 1) * w + j] >= table[i * w + j + 1])) push('gone', a[i++]);
      else push('new', b[j++]);
    }
    const whole = joined(runs);
    const count = (kind) => whole.filter((r) => r.kind === kind).reduce((n, r) => n + r.words.filter((x) => x !== '\u00b6').length, 0);
    return { runs: whole, added: count('new'), removed: count('gone') };
  }

  /* ---------- the rules as a list of fields ---------- */

  const SHORT = {
    technology: ['main product in one of the seven areas', 'another system for vehicles, or mainly for other markets', 'none of these'],
    vehicles: ['main market', 'one of several markets', 'no vehicles'],
    size: ['large', 'middle', 'smaller', 'not stated'],
    freshness: ['first step', 'second step', 'third step', 'older'],
    footprint: ['first plant in the United States', 'growing here', 'neither'],
    reason: ['finding and place', 'one of the two', 'none']
  };

  const FIELDS = [];
  KEYS.forEach((key) => SHORT[key].forEach((label, i) => {
    FIELDS.push({
      id: `${key}-${i}`, kind: 'points', label: `${NAMES[key]}, ${label}`, unit: ' points',
      get: (R) => points(key, R)[i],
      set: (R, v) => {
        if (key === 'size') R.size[['big', 'middle', 'small', 'none'][i]].points = v;
        else if (key === 'freshness') { if (i < 3) R.freshness[i][1] = v; else R.older = v; }
        else R.points[key][i] = v;
      }
    });
  }));
  [['big', 'large'], ['middle', 'middle']].forEach(([k, name]) => {
    FIELDS.push({ id: `${k}-money`, kind: 'limit', label: `Size, ${name}, from how many million dollars`, unit: '', get: (R) => R.size[k].dollars_millions, set: (R, v) => { R.size[k].dollars_millions = v; } });
    FIELDS.push({ id: `${k}-jobs`, kind: 'limit', label: `Size, ${name}, from how many jobs`, unit: '', get: (R) => R.size[k].jobs, set: (R, v) => { R.size[k].jobs = v; } });
  });
  [0, 1, 2].forEach((i) => FIELDS.push({ id: `days-${i}`, kind: 'days', label: `Freshness, ${SHORT.freshness[i]}, up to how many days`, unit: '', get: (R) => R.freshness[i][0], set: (R, v) => { R.freshness[i][0] = v; } }));
  FIELDS.push({ id: 'from', kind: 'date', label: 'Day the age is counted from', unit: '', get: (R) => R.count_from, set: (R, v) => { R.count_from = v; } });
  FIELDS.push({ id: 'line', kind: 'points', label: 'Line for a draft', unit: ' points', get: (R) => R.line, set: (R, v) => { R.line = v; } });
  FIELDS.push({ id: 'words', kind: 'words', label: 'Most words in a message', unit: '', get: (R) => R.words, set: (R, v) => { R.words = v; } });
  FIELDS.push({ id: 'approvers', kind: 'approvers', label: 'People who must approve', unit: '', get: (R) => R.approvers, set: (R, v) => { R.approvers = v; } });
  FIELDS.push({ id: 'promises', kind: 'list', label: 'Words that promise something', unit: '', get: (R) => R.promises.join(', '), set: (R, v) => { R.promises = v; } });

  const toForm = (R) => Object.fromEntries(FIELDS.map((f) => [f.id, String(f.get(R))]));

  function wholeNumber(text) {
    const t = squash(text);
    const clean = /^\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t;
    return /^\d{1,7}$/.test(clean) ? Number(clean) : null;
  }

  function readForm(form, firstDay) {
    const errors = {}, values = {};
    const R = { points: { technology: [], vehicles: [], footprint: [], reason: [] }, size: { big: {}, middle: {}, small: {}, none: {}, one_source: 'one step lower' }, freshness: [[], [], []] };
    FIELDS.forEach((f) => {
      const raw = form[f.id];
      let v = null;
      if (f.kind === 'points') {
        v = wholeNumber(raw);
        if (v == null || v > 100) errors[f.id] = 'A whole number from 0 to 100, please.';
      } else if (f.kind === 'words') {
        v = wholeNumber(raw);
        if (v == null || v < 50 || v > 300) errors[f.id] = 'A whole number from 50 to 300, please.';
      } else if (f.kind === 'limit' || f.kind === 'days') {
        v = wholeNumber(raw);
        if (v == null || v < 1) errors[f.id] = 'A whole number from 1 up, please.';
      } else if (f.kind === 'approvers') {
        v = raw === '2' ? 2 : 1;
      } else if (f.kind === 'date') {
        v = squash(raw);
        if (!/^\d{4}-\d\d-\d\d$/.test(v) || Number.isNaN(Date.parse(v + 'T00:00:00Z')) || v < firstDay || v > '2099-12-31') errors[f.id] = `${day(firstDay)} or a later day, please.`;
      } else {
        const seen = new Set();
        v = String(raw).split(/[,;\n]+/).map((w) => squash(w).toLowerCase()).filter((w) => w && !seen.has(w) && seen.add(w));
        if (!v.length) errors[f.id] = 'At least one word, please.';
        else if (v.some((w) => w.length > 40 || !/[a-z]/.test(w))) errors[f.id] = 'Words with letters, separated by commas, please.';
      }
      values[f.id] = v;
    });
    const below = (low, high, words) => { if (!errors[low] && !errors[high] && values[low] >= values[high]) errors[low] = words(values[high]); };
    below('middle-money', 'big-money', (n) => `This limit has to stay below the one for large, ${n}.`);
    below('middle-jobs', 'big-jobs', (n) => `This limit has to stay below the one for large, ${n}.`);
    const above = (low, high) => { if (!errors[low] && !errors[high] && values[high] <= values[low]) errors[high] = `More days than the step before, ${values[low]}, please.`; };
    above('days-0', 'days-1');
    above('days-1', 'days-2');
    if (Object.keys(errors).length) return { errors, rules: null };
    FIELDS.forEach((f) => f.set(R, values[f.id]));
    return { errors, rules: R };
  }

  function ruleChanges(before, after) {
    return FIELDS.filter((f) => String(f.get(before)) !== String(f.get(after))).map((f) => {
      const show = (R) => (f.kind === 'date' ? day(f.get(R)) : `${f.get(R)}`);
      if (f.kind === 'list') {
        const gone = before.promises.filter((w) => !after.promises.includes(w));
        const added = after.promises.filter((w) => !before.promises.includes(w));
        const said = [];
        if (added.length) said.push(`added ${added.map(quote).join(', ')}`);
        if (gone.length) said.push(`taken out ${gone.map(quote).join(', ')}`);
        return { id: f.id, text: `${f.label}: ${said.join('; ') || 'new order'}` };
      }
      return { id: f.id, text: `${f.label}: ${show(before)} to ${show(after)}${f.unit}` };
    });
  }

  /* what a new set of rules would do, company by company */
  function preview(data, before, after) {
    return data.companies.map((c) => {
      const a = score(c, before), b = score(c, after);
      const was = !c.in_region && a.total >= before.line, will = !c.in_region && b.total >= after.line;
      return { company: c, before: a.total, after: b.total, was, will, opens: !was && will, locks: was && !will };
    });
  }

  function rulesAsText(R, version, areas) {
    const lines = [`Rules of the Outreach Desk, version ${version}`, 'Working demonstration by Ahzi. The points are a proposal, not a decision of DRP.', ''];
    KEYS.forEach((key) => {
      lines.push(`${NAMES[key]}`);
      const p = points(key, R);
      steps(key, R).forEach((s, i) => lines.push(`  ${p[i]} points: ${s}`));
      if (key === 'technology') lines.push(`  The seven areas: ${areas.join(', ')}`);
      if (key === 'size') lines.push('  The better of money and jobs counts. A figure with one source counts one step lower.');
      if (key === 'freshness') lines.push(`  Counted from ${day(R.count_from)} back to the day of the announcement.`);
      lines.push('');
    });
    lines.push(`Line for a draft: ${R.line} of ${highest(R)} points`, `Most words in a message: ${R.words}`, `People who must approve: ${R.approvers}`, `Words that promise something, also in the plural: ${R.promises.join(', ')}`, '', 'Always the same:');
    FIXED.forEach((f) => lines.push(`  ${f}`));
    return lines.join('\r\n') + '\r\n';
  }

  const FIXED = [
    'A person approves every message.',
    'Nothing is sent from here.',
    'A company that is already in the region goes to the person who keeps the relationship.',
    'Every number needs a source.',
    'Personal data stays in Salesforce and HubSpot.'
  ];

  /* ---------- files ---------- */

  /* A field that begins like a formula gets an apostrophe, so that a spreadsheet shows it and does not run it. */
  function csv(rows) {
    const field = (v) => {
      let t = String(v == null ? '' : v);
      if (/^\s*[=+\-@]/.test(t) || /^[\t\r]/.test(t)) t = `'${t}`;
      return `"${t.replace(/"/g, '""')}"`;
    };
    return '\ufeff' + rows.map((r) => r.map(field).join(',')).join('\r\n') + '\r\n';
  }

  /* address of the place in a page; browsers that know text fragments jump there and mark the words */
  function placeLink(source, words) {
    if (/\.pdf$/i.test(source.url)) return source.url;
    return `${source.url}#:~:text=${encodeURIComponent(words).replace(/-/g, '%2D')}`;
  }

  window.DeskRules = {
    OPEN_LINE, NAME_MARK, KEYS, NAMES, STATE, FIELDS, FIXED,
    squash, sameName, plural, quote, list, day, moment, today, money,
    prepare, steps, points, highest, score, state,
    paragraphs, sentences, countWords, numbers, factUsed, factsIn, check, openChecks, evidence, changes,
    toForm, readForm, ruleChanges, preview, rulesAsText, csv, placeLink
  };
})();
