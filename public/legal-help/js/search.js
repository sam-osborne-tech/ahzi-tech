// The search. It runs in the visitor's browser: no request leaves the page and no AI model is asked.
import { PAGES, TOPICS, NO_PAGE } from './pages.js';
import { CONCEPTS, DANGER, SOON, ASK, EN, ES } from './words.js';

// Small letters, no accents, no apostrophes. `at` remembers where each letter stood, so that the page can show the visitor's own words.
export function plain(text) {
  let out = ''; const at = [];
  for (let i = 0; i < text.length; i++) {
    if (/['’`´]/.test(text[i])) continue;
    const c = text[i].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const x = /[a-z0-9]/.test(c) ? c[0] : ' ';
    if (x === ' ' && out.endsWith(' ')) continue;
    out += x; at.push(i);
  }
  return { out: out.trimEnd(), at };
}

export function language(text) {
  const w = plain(text).out.trim().split(' ').filter(Boolean);
  const en = w.filter(x => EN.has(x)).length, es = w.filter(x => ES.has(x)).length + (/[ñ¿¡]/i.test(text) ? 1 : 0);
  if (en || es) return es > en ? 'es' : en > es ? 'en' : null;
  return null;
}

function signs(text) {
  const { out, at } = plain(text), found = {};
  for (const [name, rows] of Object.entries(CONCEPTS)) {
    for (const [n, re] of rows) {
      const m = re.exec(out);
      if (!m) continue;
      const own = text.slice(at[m.index], (at[m.index + m[0].length - 1] ?? text.length - 1) + 1).trim();
      if (!found[name]) found[name] = { n, own }; else found[name].n = Math.max(found[name].n, n) + .25;
    }
  }
  return found;
}

// Words that the hand-made lists do not know: a plain comparison with titles and summaries.
const stem = w => w.length < 5 ? w : w.replace(/(?:mente|ciones|cion|ments?|ings?|ed|es|s|os|as|o|a)$/, '');
const bag = t => plain(t).out.split(' ').filter(w => w.length > 3).map(stem);
const INDEX = PAGES.map(p => new Set(bag([p.title, p.es, ...(TOPICS[p.topic] || []), ...p.say.flat()].join(' '))));
const seen = new Map(); INDEX.forEach(s => s.forEach(w => seen.set(w, (seen.get(w) || 0) + 1)));
function overlap(words, i) {
  let n = 0;
  for (const w of words) if (INDEX[i].has(w)) n += Math.log(PAGES.length / seen.get(w)) / 4;
  return Math.min(n, 2);
}

/** What the Portal knows after reading the words. state: sure, maybe, nopage, notlegal, none */
export function find(text, extra = {}) {
  const s = signs(text);
  for (const [k, n] of Object.entries(extra)) s[k] = { n: Math.max(n, s[k]?.n || 0), own: s[k]?.own || '' };
  const words = new Set(bag(text));
  const hits = PAGES.map((p, i) => {
    let score = 0, best = 0; const why = [];
    for (const [k, n] of Object.entries(p.c)) if (s[k]) {
      const x = n * s[k].n; score += x;
      if (n >= 1.4 && s[k].own) why.push([x, s[k].own]);
      if (n >= 2) best = Math.max(best, x);
    }
    return { p, score: score + overlap(words, i), best, why: [...new Set(why.sort((a, b) => b[0] - a[0]).map(x => x[1]))].slice(0, 3) };
  }).filter(h => h.score >= 1.2).sort((a, b) => b.score - a.score);
  const missing = Object.keys(NO_PAGE).filter(k => s[k]?.n >= 2);
  const top = hits[0], sure = !!top && top.best >= 6;
  let list = hits.filter(h => h.score >= Math.max(1.2, top.score * .5)).slice(0, 3).map(h => ({ ...h, well: h.best >= 6 && h.score >= top.score * .72 }));
  // One strong sign and one weak page: the weak page stays away.
  if (sure) list = list.filter(h => h.best >= 4 || h.score >= top.score * .7);
  const strong = Object.values(s).some(x => x.n >= 2);
  let ask = null;
  if (!sure && !missing.length) ask = ASK.find(a => a.hint.some(k => s[k]) && !a.when.some(k => s[k]?.n >= 2)) || null;
  let state = sure ? 'sure' : missing.length ? 'nopage' : s.notlegal && !(top && top.best >= 3) ? 'notlegal' : list.length && (strong || ask || top.score >= 1.8) ? 'maybe' : ask ? 'maybe' : 'none';
  if (missing.length && !sure) list = list.filter(h => h.best >= 4);
  if (state === 'notlegal' || state === 'none') list = [];
  const o = plain(text).out;
  return { state, list, ask, weak: !!ask && !!top && top.best < 3, missing, signs: s, language: language(text), danger: { self: DANGER.self.test(o), now: DANGER.now.test(o), child: DANGER.child.test(o) }, soon: SOON.test(o) };
}

/** The two or three parts of a page that answer these words best. */
export function parts(page, s, n = 2) {
  const rate = x => x[1].split(' ').reduce((a, k) => a + (s[k]?.n || 0), 0);
  const order = page.say.map((x, i) => ({ x, i, r: rate(x) })).sort((a, b) => b.r - a.r || a.i - b.i);
  return order.slice(0, Math.max(2, Math.min(n, order.filter(o => o.r > 0).length))).map(o => o.x);
}
