/* Finds the sentence of the handbook that answers a question. No AI model: words, synonyms and counting.
   It searches only the policies that the person may open, and it says so when nothing fits. */
(function (D) {
  'use strict';

  const SKIP = new Set(('a about above after all allow allowed am an and any anybody anyone anything are as at be because been before being but by '
    + 'another can cannot could couple did do does doing done dont during each else ever every few find for from get gets getting give given go goes going got had happen happens has have having he her here him his how i if im in into is it its '
    + 'just kind know let like look make many may me mean might more most much must my need needs no not of off ok on once one only or other our out over own plan plans please policy policies '
    + 'per put require required rule rules said say school she should show so some somebody someone something staff take takes tell than that the their them then there these they thing things this those to too '
    + 'teacher teachers employee employees today tomorrow yesterday often big large high long far late early soon '
    + 'myself yourself himself herself itself ourselves themselves two three four five six seven eight nine ten '
    + 'under until up us use using very want was way we were what whats when where whether which while who whom whose why will with without would you your yours').split(' '));

  const tidy = text => ` ${text.toLowerCase().replace(/[’']/g, '').replace(/(\d),(?=\d{3})/g, '$1').replace(/[^a-z0-9$.\- ]+/g, ' ').replace(/[.\-](?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim()} `;

  // A small stemmer: plurals, -ing, -ed and a final e.
  function stem(w) {
    if (/\d/.test(w)) return w;
    if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`;
    else if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1);
    if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
    else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
    if (w.length > 4 && w.endsWith('ly')) w = w.slice(0, -2);
    if (w.length > 3 && /([bdglmnprt])\1$/.test(w)) w = w.slice(0, -1);
    if (w.length > 3 && w.endsWith('e')) w = w.slice(0, -1);
    if (w.length > 3 && w.endsWith('y')) w = `${w.slice(0, -1)}i`;
    return w;
  }

  /* Each group of same words becomes one token, for example "~meal". Longer phrases go first. */
  const same = D.sameWords.flatMap(group => group.map(words => [tidy(words), `~${group[0].replace(/[^a-z0-9]/g, '')}`]))
    .sort((a, b) => b[0].length - a[0].length);

  function words(text) {
    let t = tidy(text);
    const found = [];
    for (const [phrase, token] of same) {
      while (t.includes(phrase)) {
        t = t.replace(phrase, ' ');
        found.push(token);
      }
      // The same phrase with a plural s.
      const more = `${phrase.slice(0, -1)}s `;
      while (t.includes(more)) {
        t = t.replace(more, ' ');
        found.push(token);
      }
    }
    for (const w of t.split(' ')) if (w && !SKIP.has(w)) found.push(stem(w));
    return found;
  }

  /* ---------- The index ---------- */

  const places = D.handbook.flatMap(policy => policy.sections.map((section, i) => {
    const bag = new Map();
    const add = (text, weight) => { for (const w of words(text)) bag.set(w, (bag.get(w) || 0) + weight); };
    add(policy.title, 1.2);
    add(section.title, 2);
    section.text.forEach(s => add(s, 1));
    add(section.also || '', 0.8);
    return { policy, section, n: i + 1, bag, size: [...bag.values()].reduce((a, b) => a + b, 0), lines: section.text.map(s => new Set(words(s))) };
  }));
  const average = places.reduce((a, p) => a + p.size, 0) / places.length;
  const inPlaces = new Map();
  for (const p of places) for (const w of p.bag.keys()) inPlaces.set(w, (inPlaces.get(w) || 0) + 1);
  const rare = w => Math.log(1 + (places.length - (inPlaces.get(w) || 0) + 0.5) / ((inPlaces.get(w) || 0) + 0.5));
  // Spellings a typing mistake may mean: every word of the index and every single word of the same-word groups.
  const known = [...inPlaces.keys()].filter(w => w.length > 4 && !w.startsWith('~')).map(w => [w, w])
    .concat(same.filter(([phrase]) => !phrase.trim().includes(' ') && phrase.length > 6).map(([phrase, token]) => [stem(phrase.trim()), token]));

  // One wrong, missing, extra or swapped letter.
  function near(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i += 1;
    const x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1)
      || (x.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  }

  // How long something lasts is not what the question is about: "for two weeks".
  const LASTS = /\bfor (a|one|two|three|four|five|six|\d+|a few|a couple of|several) (day|week|month|year)s?\b(?! off\b)/gi;
  // Words that are too common to point to one policy when nothing else is asked.
  const VAGUE = new Set(['~manager', '~approve', '~hour', '~form', '~send', 'day', 'week', 'month', 'year', 'work', 'student']);

  function understand(question) {
    const asked = [...new Set(words(question.replace(LASTS, ' ')).map(w => {
      if (inPlaces.has(w) || w.startsWith('~') || w.length < 6) return w;
      const meant = known.find(([k]) => k[0] === w[0] && near(w, k));
      return meant ? meant[1] : w;
    }))].filter(w => inPlaces.has(w) || !/\d/.test(w));
    return asked.every(w => VAGUE.has(w)) ? [] : asked;
  }

  /* What a question asks for helps to pick the sentence. */
  const wants = question => {
    const q = question.toLowerCase();
    return {
      number: /\bhow (much|many|long|big|high|far|often|late|early|soon|large)\b|\bwhat (limit|amount|time)\b|\blimit\b|\bdeadline\b/.test(q),
      time: /\bwhen\b|\bhow long\b|\bdeadline\b|\bwhat time\b/.test(q),
      person: /\bwho\b/.test(q),
      how: /\bhow (do|can|should|would|could|may) (i|we|you)\b/.test(q),
      may: /^\s*(can|may|am i allowed|is it ok|could|do i have to|must i|should i|are we)\b/.test(q)
    };
  };
  const NUMBER = /\d|\b(one|two|three|five|half)\b/;
  const TIME = /\b(\d+(st|th)?|day|days|hour|hours|week|weeks|month|semester|AM|PM|July|April|year)\b/;
  const PERSON = /\b(manager|HR|director|finance|team|group|lead|approver|staff|members)\b/i;
  const DO = /^(Add|Agree|Ask|Give|If you|Report|Send|Take|Talk|Tell|Use|Write)\b/;
  const MAY = /\b(may|must|never|only|not|do not|cannot|ask|agree)\b/i;

  function bestLine(place, asked, want) {
    let best = 0, top = -1;
    place.section.text.forEach((line, i) => {
      let score = asked.reduce((sum, w) => sum + (place.lines[i].has(w) ? rare(w) : 0), 0);
      if (want.number && NUMBER.test(line)) score += 1.2;
      if (want.time && TIME.test(line)) score += 0.8;
      if (want.person && PERSON.test(line)) score += 1;
      if (want.may && MAY.test(line)) score += 0.8;
      if (want.how && DO.test(line)) score += 0.9;
      score -= i * 0.15;
      if (score > top) { top = score; best = i; }
    });
    return best;
  }

  /* ---------- The answer ---------- */

  const mayRead = (who, policy) => !policy.managersOnly || Boolean(D.people[who].manages);

  function ask(question, who, settled) {
    const asked = understand(question), want = wants(question);
    const total = asked.reduce((sum, w) => sum + rare(w), 0);
    if (!asked.length) return { kind: 'nothing', asked };

    const hits = places.filter(p => mayRead(who, p.policy)).map(p => {
      let score = 0, covered = 0;
      for (const w of asked) {
        const count = p.bag.get(w);
        if (!count) continue;
        covered += rare(w);
        score += rare(w) * (count * 2.2) / (count + 1.2 * (0.4 + 0.6 * p.size / average));
      }
      if ((want.person && /^Who\b/.test(p.section.title)) || (want.time && /^When\b/.test(p.section.title))) score *= 1.25;
      if (want.time && p.section.text.some(line => TIME.test(line))) score *= 1.1;
      return { ...p, score, covered: covered / total };
    }).filter(p => p.covered >= 0.56).sort((a, b) => b.score * b.covered - a.score * a.covered);

    if (!hits.length) return { kind: 'nothing', asked };
    const quote = p => ({ policy: p.policy, section: p.section, n: p.n, line: bestLine(p, asked, want), covered: p.covered, score: p.score });
    const first = quote(hits[0]);
    const near2 = hits.slice(1).filter(p => p.score >= hits[0].score * 0.55);

    // Another policy settles the same point in another way.
    const fact = hits[0].section.fact;
    if (fact) {
      const other = hits.slice(1).find(p => p.section.fact === fact && p.section.value !== hits[0].section.value);
      if (other) {
        const pair = [first, { ...quote(other), line: 0 }].map(x => ({ ...x, line: 0 })).sort((a, b) => D.handbook.indexOf(a.policy) - D.handbook.indexOf(b.policy));
        const holds = settled && settled[fact];
        if (!holds) return { kind: 'conflict', fact, pair, asked };
        return { kind: 'found', fact, settled: holds, quote: pair.find(x => x.policy.id === holds.policy), other: pair.find(x => x.policy.id !== holds.policy), also: [], asked };
      }
    }
    return { kind: 'found', quote: first, also: near2.slice(0, 2).map(quote), asked };
  }

  window.SEARCH = { ask, mayRead, words, places };
})(window.DEMO);
