/* The checks. One script for the Note screen and for Try to Break It.
   It compares numbers, dates, names and marks with the linked passages. It does not understand meaning. */
(function (root) {
  'use strict';

  /* ---------- Numbers ---------- */

  const NUMBER_WORDS = {
    en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'],
    fr: ['zéro', 'un|une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt'],
    es: ['cero', 'un|uno|una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte'],
    pt: ['zero', 'um|uma', 'dois|duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze|quatorze', 'quinze', 'dezasseis|dezesseis', 'dezassete|dezessete', 'dezoito', 'dezanove|dezenove', 'vinte']
  };
  const wordValue = {};
  for (const lang of Object.keys(NUMBER_WORDS)) {
    wordValue[lang] = {};
    NUMBER_WORDS[lang].forEach((forms, value) => forms.split('|').forEach(form => { wordValue[lang][form] = value; }));
  }
  const SCALES = [[/^(?:thousand|mille|mil)$/i, 1e3], [/^(?:millions?|millones|milh(?:ão|ões))$/i, 1e6], [/^(?:billions?|milliards?)$/i, 1e9]];

  /* 67,792 and 67.792 and 67 792 are one value; 35.7 and 10.40 are decimals. */
  function digitsToValue(raw) {
    const s = raw.replace(/[\u00a0\u202f\u2009]/g, ' ').trim();
    let m;
    if ((m = s.match(/^(\d{1,3}(?:([., '])\d{3})(?:\2\d{3})*)(?:[.,](\d{1,2}))?$/)) && !(m[2] === '.' && /^0\./.test(s))) {
      return Number(m[1].replace(/[., ']/g, '') + (m[3] ? '.' + m[3] : ''));
    }
    if ((m = s.match(/^(\d+)[.,](\d+)$/))) return Number(m[1] + '.' + m[2]);
    if (/^\d+$/.test(s)) return Number(s);
    return NaN;
  }

  /* One written number, in figures or as a word, to its value. */
  function parseNumber(text, lang) {
    const s = String(text).trim();
    const low = s.toLowerCase();
    for (const l of lang ? [lang] : Object.keys(wordValue)) if (low in wordValue[l]) return wordValue[l][low];
    const m = s.match(/^(?:US)?\$?\s?([\d][\d., '\u00a0\u202f\u2009]*)(?:\s+(?!per ?cent)(\p{L}+))?(?:\s?%|\s+per ?cent)?$/u);
    if (!m) return NaN;
    let v = digitsToValue(m[1]);
    if (m[2]) { const scale = SCALES.find(x => x[0].test(m[2])); if (!scale) return NaN; v *= scale[1]; }
    return v;
  }

  const say = v => Number.isInteger(v) ? v.toLocaleString('en-GB') : String(v);

  /* ---------- Dates ---------- */

  const MONTH_FORMS = [
    'January|janvier|enero|janeiro|Jan', 'February|février|febrero|fevereiro|Feb', 'March|mars|marzo|março|Mar', 'April|avril|abril|Apr',
    'May|mai|mayo|maio', 'June|juin|junio|junho|Jun', 'July|juillet|julio|julho|Jul', 'August|août|agosto|Aug',
    'September|septembre|septiembre|setembro|Sept|Sep', 'October|octobre|octubre|outubro|Oct', 'November|novembre|noviembre|novembro|Nov', 'December|décembre|diciembre|dezembro|Dec'
  ];
  const MONTH = {};
  MONTH_FORMS.forEach((forms, i) => forms.split('|').forEach(f => { MONTH[f] = i + 1; }));
  const MONTH_NAMES = MONTH_FORMS.map(f => f.split('|')[0]);
  const M = '(' + Object.keys(MONTH).sort((a, b) => b.length - a.length).join('|') + ')\\b\\.?';
  const DAYNAME = '(?:(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|lunes|martes|miércoles|jueves|viernes|sábado|domingo)';
  const DAY = '(?:the |le |el |o )?(?:' + DAYNAME + ' )?(\\d{1,2})(?:st|nd|rd|th|er|º|°)?(?!\\d)';
  const JOIN = '\\s*(?:,|to|and|or|until|\u2013|-|et|au|al|a|e|y)\\s*';
  const RX_DAYS_MONTH = new RegExp('(?<![\\p{L}\\d.,])' + DAY + '(?:' + JOIN + DAY + ')?(?:' + JOIN + DAY + ')?\\s*(?:of |de |du )?' + M + '(?:,?\\s*(?:de |del |of )?((?:19|20)\\d{2})(?!\\d))?', 'gu');
  const RX_MONTH_DAYS = new RegExp('(?<!\\p{L})' + M + '\\s+(\\d{1,2})(?![\\d,.]\\d|\\d)(?:' + JOIN + '(\\d{1,2})(?![\\d,.]\\d|\\d)(?!\\s*' + M + '))?(?:,?\\s*((?:19|20)\\d{2})(?!\\d))?', 'gu');
  const RX_MONTH = new RegExp('(?<!\\p{L})' + M + '(?:\\s*(?:de |del |of )?((?:19|20)\\d{2})(?!\\d))?', 'gu');
  const RX_WEEK = /(?<!\p{L})(?:(?:[Ee]pidemiological )?[Ww]eeks?|EW|SE|[Ss]emanas?(?: [Ee]pidemiológicas?)?)\s+(\d{1,2})(?!\d|[.,]\d)(?:\s*(?:to|and|-|\u2013|a)\s*(\d{1,2})(?!\d|[.,]\d))?/gu;
  const RX_YEAR = /(?<![\d.,$])((?:19|20)\d{2})(?![\d]|[.,]\d)/gu;

  const blank = (s, at, len) => s.slice(0, at) + '\u0001'.repeat(len) + s.slice(at + len);

  /* Takes the dates out of a text. Returns them, and the text with their places blanked. */
  function takeDates(text) {
    const found = [];
    let rest = text;
    const sweep = (rx, make) => {
      rx.lastIndex = 0;
      for (const m of [...rest.matchAll(rx)]) {
        const items = make(m);
        if (!items) continue;
        items.forEach(x => found.push(Object.assign(x, { text: m[0].trim(), at: m.index })));
        rest = blank(rest, m.index, m[0].length);
      }
    };
    sweep(RX_DAYS_MONTH, m => [m[1], m[2], m[3]].filter(Boolean).map(d => ({ d: +d, m: MONTH[m[4]], y: m[5] ? +m[5] : 0 })));
    sweep(RX_MONTH_DAYS, m => [m[2], m[3]].filter(Boolean).map(d => ({ d: +d, m: MONTH[m[1]], y: m[5] ? +m[5] : 0 })));
    sweep(RX_WEEK, m => [m[1], m[2]].filter(Boolean).map(w => ({ w: +w })));
    sweep(RX_MONTH, m => [{ m: MONTH[m[1]], y: m[2] ? +m[2] : 0 }]);
    sweep(RX_YEAR, m => /^\s+(?:\p{Ll}+\s+){0,1}(?:people|persons|households|families|houses|homes|cases|deaths|children|women|men|latrines|volunteers)\b/u.test(rest.slice(m.index + 4)) ? null : [{ y: +m[1] }]);
    return { dates: found.sort((a, b) => a.at - b.at), rest };
  }

  const sameDate = (want, have) => {
    if (want.w) return have.w === want.w;
    if (have.w) return false;
    if (want.y && have.y && want.y !== have.y) return false;
    if (want.d) return have.d === want.d && have.m === want.m && (!want.y || !have.y || want.y === have.y);
    if (want.m) return have.m === want.m;
    return have.y === want.y;
  };
  const sayDate = x => x.w ? 'Week ' + x.w : [x.d, x.m && MONTH_NAMES[x.m - 1], x.y].filter(Boolean).join(' ');

  /* ---------- What a number counts ---------- */

  const LABELS = [
    ['fate', 'dead', /\b(?:died|dies|die|dying|dead|deaths?|kill(?:ed|s|ing)?|fatalit(?:y|ies)|lost (?:their|its) li(?:ves|fe)|lives)\b/i],
    ['fate', 'missing', /\b(?:missing|unaccounted)\b/i],
    ['fate', 'injured', /\b(?:injur(?:ed|ies|y|es|ing)|hurt|wounded)\b/i],
    ['fate', 'abducted', /\b(?:abduct(?:ed|ions?)|kidnapp(?:ed|ings?))\b/i],
    ['unit', 'households', /\b(?:households?|(?<!\b(?:their|his|her)\s)famil(?:y|ies))\b/i],
    ['unit', 'people', /\b(?:people|persons?|residents|inhabitants|civilians|individuals|arrivals|pregnant women)\b/i],
    ['unit', 'facilities', /\b(?:health (?:facilit(?:y|ies)|centres?)|clinics?|hospitals?|facilit(?:y|ies))\b/i],
    ['unit', 'houses', /\b(?:houses?|homes?|dwellings?)\b/i],
    ['unit', 'latrines', /\b(?:latrines?|toilets?)\b/i],
    ['unit', 'zones', /\bzones?\b/i],
    ['unit', 'communes', /\b(?:communes?|municipalit(?:y|ies))\b/i],
    ['unit', 'neighbourhoods', /\bneighbourhoods?\b/i],
    ['unit', 'provinces', /\bprovinces?\b/i],
    ['unit', 'sites', /\b(?:sites?|centres?|locations?)\b/i],
    ['unit', 'volunteers', /\bvolunteers?\b/i],
    ['unit', 'beds', /\bbeds?\b/i],
    ['unit', 'cases', /\bcases?\b/i],
    ['unit', 'roads', /\broads?\b/i],
    ['unit', 'samples', /\bsamples?\b/i],
    ['unit', 'sectors', /\bsectors?\b/i],
    ['status', 'suspected', /\bsuspect(?:ed|s)?\b/i],
    ['status', 'confirmed', /\bconfirm(?:ed|s|ing)?\b/i],
    ['status', 'severe', /\bsevere(?:ly)?\b/i],
    ['group', 'children', /\b(?:child(?:ren)?|minors|girls|boys)\b/i],
    ['group', 'pregnant', /\bpregnant\b/i],
    ['group', 'women', /\b(?:wom[ae]n|females?)\b/i],
    ['group', 'men', /\b(?:m[ae]n|males?)\b/i],
    ['group', 'older', /\b(?:older|elderly)\b/i],
    ['group', 'alone', /\b(?:children (?:\w+ ){0,3}alone|alone or separated|separated|unaccompanied)\b/i],
    ['group', 'disabled', /\b(?:disabilit(?:y|ies)|disabled)\b/i],
    ['state', 'flooded', /\bflooded\b/i],
    ['state', 'destroyed', /\bdestroyed\b/i]
  ];
  const GROUP_OF = {};
  LABELS.forEach(([g, l]) => { GROUP_OF[l] = g; });
  const TIME = { day: 'days', days: 'days', week: 'weeks', weeks: 'weeks', month: 'months', months: 'months', year: 'years', years: 'years', hour: 'hours', hours: 'hours' };
  const COUNTED = /^(?:more |further |other |new )?(?:people|person|child(?:ren)?|wom[ae]n|m[ae]n|deaths?|dead|cases?|households?|famil(?:y|ies)|houses?|homes?|facilit(?:y|ies)|health|zones?|sites?|provinces?|volunteers?|latrines?|roads?|days?|weeks?|months?|years?|civilians?|is missing|are missing|died|missing|injured)\b/i;
  const PHRASE = {
    dead: 'deaths', missing: 'missing people', injured: 'injured people', abducted: 'abducted people', households: 'households', people: 'people',
    facilities: 'health facilities', houses: 'houses', latrines: 'latrines', zones: 'health zones', communes: 'communes', neighbourhoods: 'neighbourhoods', provinces: 'provinces', sites: 'sites',
    volunteers: 'volunteers', beds: 'beds', cases: 'cases', roads: 'roads', samples: 'samples', sectors: 'sectors', suspected: 'suspected cases', confirmed: 'confirmed cases', severe: 'severe cases',
    children: 'children', pregnant: 'pregnant women', women: 'women', men: 'men', older: 'older people', alone: 'children alone or separated from their families', disabled: 'people with disabilities',
    flooded: 'flooded', destroyed: 'destroyed', percent: 'a share in per cent', money: 'an amount of money', rate: 'a rate per 100,000 people', age: 'an age', days: 'days', weeks: 'weeks', months: 'months', years: 'years', hours: 'hours'
  };
  function describe(labels) {
    const has = l => labels.includes(l);
    for (const l of ['age', 'money', 'days', 'weeks', 'months', 'years', 'hours']) if (has(l)) return PHRASE[l];
    if (has('rate')) return PHRASE.rate;
    let core = '';
    for (const l of ['dead', 'missing', 'injured', 'abducted', 'suspected', 'confirmed', 'severe', 'alone', 'pregnant', 'disabled', 'older', 'children', 'women', 'men']) if (has(l)) { core = PHRASE[l]; break; }
    const unit = labels.find(l => GROUP_OF[l] === 'unit');
    if (!core) core = unit ? PHRASE[unit] : '';
    const group = ['alone', 'pregnant', 'disabled', 'older', 'children', 'women', 'men'].find(has);
    if (group && has('dead')) core = 'deaths of ' + PHRASE[group];
    else if (group && has('cases')) core = 'cases in ' + PHRASE[group];
    else if (group) for (const l of ['missing', 'injured', 'abducted']) if (has(l)) core = l + ' ' + PHRASE[group];
    if (has('flooded') || has('destroyed')) core = (has('flooded') ? 'flooded ' : 'destroyed ') + (unit ? PHRASE[unit] : 'houses');
    if (has('percent')) return 'a share in per cent' + (core ? ' of ' + core : '');
    return core;
  }

  const wordsBetween = s => (s.match(/[\p{L}\d'’-]+/gu) || []).length;
  const FAR = 12; // words; what stands further away does not belong to the number
  const RX_BREAK = /[,;:.()]|\b(?:and|or|but|while|against|with|then)\b/i;

  /* Finds the numbers of a sentence, each with what it counts. */
  function readNumbers(text, names, lead) {
    // names that carry a digit of their own (Mont-Ngafula 2, type 3) are no numbers
    let masked = text;
    for (const name of (names || []).slice().sort((a, b) => b.length - a.length)) {
      const rx = new RegExp('(?<!\\p{L})' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\d]|[.,]\\d)', 'giu');
      masked = masked.replace(rx, m => '\u0002'.repeat(m.length));
    }
    const taken = takeDates(masked);
    masked = taken.rest;
    const out = [];
    const rx = /(?<![\p{L}\d])((?:US)?\$\s?)?(\d{1,3}(?:[., \u00a0\u202f\u2009']\d{3})+(?![\d])(?:[.,]\d{1,2}(?!\d))?|\d+(?:[.,]\d+)?)(?:\s+(thousand|millions?|billions?))?(\s?%|\s+per ?cent\b)?|(?<![\p{L}\d-])(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)(?![\p{L}\d])(\s+per ?cent\b)?/giu;
    let m;
    while ((m = rx.exec(masked))) {
      const end = m.index + m[0].length;
      const after = masked.slice(end), before = masked.slice(0, m.index);
      if (m[5]) {
        const word = m[5].toLowerCase();
        if (word === 'one' && (!COUNTED.test(after.trim()) || /\b(?:no|the|this|that|each|every)\s+$/i.test(before))) continue;
        out.push({ text: m[0].trim(), at: m.index, end, v: wordValue.en[word], unitStep: 1, measure: m[6] ? 'percent' : '' });
        continue;
      }
      let v = digitsToValue(m[2]);
      const decimals = /[.,]\d{1,2}$/.test(m[2]) && !/[., ]\d{3}$/.test(m[2]) ? m[2].match(/[.,](\d{1,2})$/)[1].length : 0;
      let step = Math.pow(10, -decimals);
      if (m[3]) { const scale = SCALES.find(x => x[0].test(m[3]))[1]; v *= scale; step *= scale; v = Math.round(v * 100) / 100; }
      out.push({ text: m[0].trim(), at: m.index, end, v, unitStep: step, measure: m[4] ? 'percent' : (m[1] || /^\s+dollars\b/i.test(after)) ? 'money' : '' });
    }
    // ages, durations, rates
    out.forEach((n, i) => {
      const before = masked.slice(0, n.at), after = masked.slice(n.end);
      if (n.measure) return;
      if (/\b(?:under|over|below|above|aged?|ages|age of|between the ages of)\s+$/i.test(before) && (!COUNTED.test(after.trim()) || /^\s*years?\b/i.test(after)) || /^[ -]years?[ -]olds?\b/i.test(after) || /^\s+years of age\b/i.test(after)) n.measure = 'age';
      else if (i && out[i - 1].measure === 'age' && /^\s*(?:to|and|-|\u2013)\s*$/i.test(masked.slice(out[i - 1].end, n.at))) n.measure = 'age';
      else {
        const t = after.match(/^[\s-](\p{L}+)/u);
        if (t && TIME[t[1].toLowerCase()]) n.measure = TIME[t[1].toLowerCase()];
        else if (/^\s*(?:[\p{L}]+\s+){0,3}(?:per|for every)\s+(?:100|1,000|10,000|100,000)\b/iu.test(after)) n.measure = 'rate';
      }
    });
    const hasRate = out.some(n => n.measure === 'rate') || /\bper\s+100,000\b/i.test(lead || '');
    const fromLead = {};
    if (lead) for (const [group, label, find] of LABELS) if (!fromLead[group] && find.test(lead)) fromLead[group] = label;
    // what each number counts: the nearest word of each kind, words behind a comma or an "and" count as further away
    out.forEach((n, i) => {
      const from = i ? out[i - 1].end : 0, to = i + 1 < out.length ? out[i + 1].at : masked.length;
      const left = masked.slice(from, n.at), right = masked.slice(n.end, to);
      const pronoun = /^\s*(?:of|among)\s+(?:them|these|those|whom|which)\b/i.test(right);
      // the base of a rate (per 100,000 people) counts nothing by itself
      if (/\b(?:per|for every|of every)\s+$/i.test(masked.slice(0, n.at)) && [100, 1000, 10000, 100000].includes(n.v)) { n.base = true; n.said = {}; n.labels = []; return; }
      const best = {};
      const atRight = LABELS.map(([, , find]) => new RegExp(find.source, 'i').exec(right)).some(r => r && !RX_BREAK.test(right.slice(0, r.index)) && wordsBetween(right.slice(0, r.index)) <= 2);
      for (const [group, label, find] of LABELS) {
        let r = new RegExp(find.source, 'i').exec(right);
        if (r) keep(group, label, distance(right.slice(0, r.index)));
        if (!(pronoun && group === 'unit')) {
          let last = null; for (const x of left.matchAll(new RegExp(find.source, 'gi'))) last = x;
          const gap = last && left.slice(last.index + last[0].length);
          if (last && !(atRight && RX_BREAK.test(gap))) keep(group, label, distance(gap) + 0.5);
        }
      }
      function distance(gap) { return wordsBetween(gap) + (RX_BREAK.test(gap) ? 6 : 0); }
      function keep(group, label, d) { if (d <= FAR && (!best[group] || d < best[group].d)) best[group] = { label, d }; }
      if (pronoun) delete best.unit;
      n.said = {};
      Object.keys(best).forEach(g => { n.said[g] = best[g].label; });
      for (const g of ['fate', 'status', 'state', 'unit']) if (!n.said[g] && fromLead[g] && !n.measure) n.said[g] = fromLead[g];
      if (i && !Object.keys(n.said).length && !n.measure) n.said = Object.assign({}, out[i - 1].said);
      if (hasRate && !n.measure) n.nearRate = true;
      n.labels = Object.values(n.said).concat(n.measure || []);
    });
    return { numbers: out, dates: taken.dates, masked };
  }

  /* Does the number in the sentence count what the number in the passage counts? Returns '' or the reason. */
  function mismatch(n, cand) {
    if (n.base) return '';
    const c = cand.of;
    const cMeasure = c.find(l => ['percent', 'money', 'rate', 'age', 'days', 'weeks', 'months', 'years', 'hours'].includes(l)) || '';
    const shown = n.text.replace(/\s?%$|\s+per ?cent$/i, '');
    const clash = () => {
      const want = describe(n.labels), have = describe(c);
      return `In the passage ${shown} counts ${have}${want && want !== have ? ', not ' + want : ''}`;
    };
    if (n.measure && n.measure === cMeasure && ['age', 'days', 'weeks', 'months', 'years', 'hours'].includes(cMeasure)) return '';
    if (n.measure !== cMeasure) {
      if (cMeasure === 'rate' && n.nearRate) return '';
      if (n.measure || cMeasure) return clash();
    }
    for (const g of ['fate', 'status', 'group', 'state']) {
      const s = n.said[g];
      if (s && !c.includes(s)) {
        const own = c.find(l => GROUP_OF[l] === g);
        if (own || g === 'fate' || g === 'status' || g === 'group') return clash();
      }
    }
    if (!['percent', 'rate', 'age', 'money'].includes(cMeasure)) {
      const s = n.said.unit, own = c.filter(l => GROUP_OF[l] === 'unit');
      if (s && own.length && !own.includes(s) && !(s === 'people' && own.includes('cases'))) return clash();
      // a sentence that leaves out that a number counts the dead, the missing or suspected cases says something else
      const bare = c.find(l => ['dead', 'missing', 'injured', 'abducted', 'suspected', 'severe'].includes(l));
      if (bare && n.labels.length && !n.said.fate && !n.said.status) return clash();
    }
    return '';
  }

  /* ---------- Names ---------- */

  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`\u00b4]/g, '').toLowerCase();
  const wordSet = s => new Set((plain(s).match(/[\p{L}\d]+(?:-[\p{L}\d]+)*/gu) || []).flatMap(w => w.includes('-') ? [w].concat(w.split('-')) : [w]));
  const RX_CAP = /(?<![\p{L}\d])\p{Lu}[\p{L}\d'’]*(?:-[\p{L}\d'’]+)*/gu;
  const PLAIN_CAPS = new Set(['i', 'the', 'a', 'mr', 'mrs', 'ms', 'dr']);

  function readNames(text, gazetteer) {
    const out = [];
    for (const m of text.matchAll(RX_CAP)) {
      const word = m[0].replace(/['’]s$/u, ''), key = plain(word);
      const starts = !/[\p{L}\d,)%]\s*$/u.test(text.slice(0, m.index).replace(/[“”"(]\s*$/u, ''));
      if (PLAIN_CAPS.has(key) || MONTH[word] || new RegExp('^' + DAYNAME + '$').test(word)) continue;
      if (starts && !gazetteer.has(key)) continue;
      out.push({ word, key, at: m.index });
    }
    return out;
  }

  /* ---------- The eight checks ---------- */

  const NAMES = [
    'Rests on a usable passage',
    'Each number stands in a passage',
    'Each number counts the same thing',
    'Sums are named and added by the code',
    'Dates and names stand in the evidence',
    'Known conflicts are shown',
    'Doubt is said in words',
    'Passages are unchanged'
  ];
  const ABOUT = /\b(?:about|around|nearly|almost|roughly|some|close to|approximately|just (?:over|under))\s+(?:\p{L}+\s+){0,1}$/iu;
  const DOUBT = /\b(?:about|estimat\p{L}*|expect\p{L}*|may|might|could|forecast\p{L}*|project\p{L}*|likely|risk\p{L}*|fear\p{L}*|warn\p{L}*|possibl[ey]|predict\p{L}*|plans?|if)\b/iu;
  const HEARSAY = /\b(?:reported(?:ly)?|reports?|according to|says?|said|unconfirmed|not confirmed|claims?|alleged(?:ly)?)\b/i;
  const VAGUE = /(?<![\p{L}\d-])(thirty|forty|fifty|sixty|seventy|eighty|ninety|hundreds?|thousands?|millions?|billions?|dozens?|half|twice|doubled?|tripled?)(?!\p{L})/giu;

  const list = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  function haystack(crisis, passages) {
    let words = '', dates = [];
    for (const p of passages) {
      const s = crisis.src[p.src];
      const record = [s.pub, s.title, s.covers, s.asOf, s.published, s.note, p.place, p.asOf, crisis.originName[s.origin]].filter(Boolean).join(' . ');
      words += ' ' + p.text + ' ' + (p.en || '') + ' ' + record;
      dates = dates.concat(takeDates(p.text).dates, takeDates(p.en || '').dates, takeDates(record).dates);
    }
    dates = dates.concat(takeDates('30 December 2026').dates); // the day on which everything was read
    return { words: wordSet(words + ' ' + (crisis.alias || []).filter(([, b]) => plain(words).includes(plain(b))).map(([a]) => a).join(' ')), dates, text: plain(words) };
  }

  /* Known figures of a crisis, for the hint that a number is only a sum or a difference. */
  function hint(v, crisis) {
    const named = (crisis.pairs || []).find(p => p.v === v);
    if (named) return named.why;
    if (!Number.isInteger(v) || v < 20) return '';
    const seen = [];
    for (const p of crisis.passages) for (const n of p.nums) {
      if (n.of.some(l => ['percent', 'rate', 'age', 'money', 'years', 'days'].includes(l)) || n.v < 5) continue;
      const key = n.of.filter(l => l !== 'people').sort().join('+') || 'people';
      if (!seen.some(x => x.v === n.v && x.key === key)) seen.push({ v: n.v, key });
    }
    for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) {
      const a = seen[i], b = seen[j];
      if (a.key !== b.key) continue;
      if (a.v + b.v === v) return `It is the sum of ${say(a.v)} and ${say(b.v)}, which no source adds up.`;
      if (Math.abs(a.v - b.v) === v) return `It is the difference between ${say(Math.max(a.v, b.v))} and ${say(Math.min(a.v, b.v))}, which no source draws.`;
    }
    return '';
  }

  /* A named calculation: the code adds the parts itself. */
  function calculate(calc, crisis) {
    const get = part => {
      const p = crisis.passage[part[0]]; const n = p && p.nums.find(x => x.v === part[1]);
      return n ? n.v : NaN;
    };
    const parts = calc.parts.map(get);
    if (parts.some(Number.isNaN)) return NaN;
    if (calc.op === 'share') return parts[0] / parts[1] * 100;
    if (calc.op === 'difference') return parts.slice(1).reduce((a, b) => a - b, parts[0]);
    return parts.reduce((a, b) => a + b, 0);
  }

  const agrees = (n, v, about) => Math.abs(n.v - v) < 1e-9 || (about && Math.abs(n.v - v) <= n.unitStep / 2 + 1e-9);

  /* sentence: {t, k, p, lead}; around: the other sentences of the paragraph; prints: passage id -> 'same' | 'changed' | 'unknown' */
  function run(sentence, crisis, around, prints) {
    const text = String(sentence.t || '').replace(/\s+/g, ' ').trim();
    const items = NAMES.map((name, i) => ({ n: i + 1, name, state: 'none', why: '' }));
    const fail = (i, why) => { if (items[i - 1].state !== 'fail') { items[i - 1].state = 'fail'; items[i - 1].why = why.replace(/\.?$/, '.'); } };
    const pass = (i, why) => { if (items[i - 1].state === 'none') { items[i - 1].state = 'pass'; items[i - 1].why = why || ''; } };
    const passages = (sentence.p || []).map(id => crisis.passage[id]).filter(Boolean);
    const seen = readNumbers(text, crisis.names, sentence.lead);
    const result = { items, numbers: seen.numbers, dates: seen.dates, calcs: [] };

    // 1. at least one passage, and a source that may be used
    if (!passages.length) fail(1, 'The sentence names no passage');
    for (const p of passages) {
      const s = crisis.src[p.src];
      if (s.kind === 'Set Aside') fail(1, s.why);
      else if (p.mark && p.mark.type === 'unclear') fail(1, p.mark.why);
    }
    pass(1, passages.length === 1 ? 'One passage' : passages.length + ' passages');

    // 2, 3 and 4. numbers
    for (const n of seen.numbers) {
      const about = ABOUT.test(text.slice(0, n.at));
      const cands = [];
      for (const p of passages) for (const x of p.nums) if (agrees(n, x.v, about)) cands.push({ p, x });
      const fits = cands.map(c => ({ c, why: mismatch(n, c.x) }));
      const good = fits.find(f => !f.why);
      if (good) { n.match = { p: good.c.p.id, as: good.c.x.as, v: good.c.x.v }; continue; }
      // a calculation that the data name; it wins over a passage that has the same value for something else
      const calc = (crisis.calcs || []).find(c => c.parts.every(part => (sentence.p || []).includes(part[0])) && agrees(n, calculate(c, crisis), about) && !mismatch(n, { of: c.of }));
      if (calc) { n.match = { calc: calc.id }; result.calcs.push(calc.id); continue; }
      if (cands.length) { fail(3, fits[0].why); n.bad = true; continue; }
      const near = !about && passages.some(p => p.nums.some(x => agrees(n, x.v, true) && !agrees(n, x.v, false)));
      n.bad = true;
      const shown = n.text.replace(/^one$/i, 'One');
      if (near) { fail(2, `${shown} is rounded. Write “about”, or give the figure as the passage has it`); continue; }
      const why = hint(n.v, crisis);
      fail(2, `${cap(shown)} stands in no linked passage. ${why}`.trim());
    }
    const hay = haystack(crisis, passages);
    let wordsOnly = seen.masked;
    for (const n of seen.numbers) wordsOnly = blank(wordsOnly, n.at, n.end - n.at);
    for (const m of wordsOnly.matchAll(VAGUE)) {
      const word = m[1].toLowerCase();
      if (!hay.words.has(plain(word))) fail(2, /s$|half|twice|doubl|tripl/.test(word) ? `“${cap(word)}” stands in no linked passage` : `“${cap(word)}” is a number in words. Write it in figures, so that it can be compared`);
    }
    const numbered = seen.numbers.length;
    if (numbered) {
      pass(2, numbered === 1 ? 'One number found' : numbered + ' numbers found');
      if (items[1].state !== 'fail') pass(3);
      if (result.calcs.length) pass(4, 'Added up by this page');
    }

    // 5. dates and names
    for (const d of seen.dates) {
      if (!hay.dates.some(h => sameDate(d, h))) { fail(5, `${sayDate(d)} stands in no linked passage or source record`); d.bad = true; }
    }
    const found = readNames(text, crisis.gazetteer);
    for (const w of found) {
      const parts = w.key.includes('-') ? [w.key] : [w.key];
      if (!parts.every(x => hay.words.has(x))) { fail(5, `${w.word} stands in no linked passage or source record`); w.bad = true; }
    }
    for (const name of crisis.names || []) {
      const at = plain(text).indexOf(plain(name));
      if (at < 0) continue;
      found.push({ word: name, key: plain(name), at });
      const other = (crisis.alias || []).filter(([a]) => plain(a) === plain(name)).map(([, b]) => plain(b));
      if (![plain(name)].concat(other).some(x => hay.text.includes(x))) fail(5, `${cap(name)} stands in no linked passage or source record`);
    }
    result.names = found;
    if (seen.dates.length || found.length) pass(5);

    // 6. conflicts
    const near = (around || []).join(' ');
    const others = readNumbers(near, crisis.names).numbers.map(x => x.v).concat(seen.numbers.map(x => x.v));
    let touched = false;
    for (const c of crisis.conflicts || []) {
      if (!c.of) continue;
      for (const n of seen.numbers) {
        const mine = c.values.find(x => x.v === n.v);
        if (!mine || !n.match || (n.match.p && !c.of.every(l => crisis.passage[n.match.p].nums.some(x => x.v === n.v && x.of.includes(l))))) continue;
        touched = true;
        const other = c.values.filter(x => x.v !== n.v && !(mine.same || []).includes(x.v));
        const named = mine.who.some(w => plain(text).includes(plain(w)));
        if (!named && !other.some(x => others.includes(x.v))) fail(6, `Another source says ${list(other.map(x => say(x.v)))}, and the sentence does not show the conflict`);
        (result.conflicts = result.conflicts || []).push(c.id);
      }
    }
    if (touched) pass(6);

    // 7. doubt in words
    const unsure = passages.find(p => p.mark && p.mark.type === 'unconfirmed');
    if (unsure) { if (HEARSAY.test(text)) pass(7, 'Marked as a report'); else fail(7, unsure.mark.why); }
    if (['Estimate', 'Projection'].includes(sentence.k) || (passages.length && passages.every(p => ['Estimate', 'Projection'].includes(p.kind)))) {
      const what = sentence.k === 'Estimate' || (sentence.k !== 'Projection' && passages[0].kind === 'Estimate') ? 'an estimate' : 'a projection';
      if (DOUBT.test(text)) pass(7, `Says that it is ${what}`); else fail(7, `The passage is ${what}, and the sentence does not say so. Use a word such as “expects”, “may” or “about”`);
    }

    // 8. fingerprints
    if (passages.length) {
      const states = passages.map(p => (prints && prints[p.id]) || 'unknown');
      if (states.includes('changed')) fail(8, 'A passage is no longer the text from which this example was built');
      else if (states.includes('unknown')) { items[7].state = 'unknown'; items[7].why = 'Not checked'; }
      else pass(8, 'SHA-256 calculated again');
    }

    const failed = items.filter(x => x.state === 'fail');
    result.ok = !failed.length;
    result.why = failed.map(x => x.why);
    return result;
  }

  /* SHA-256 of a text in hexadecimal, or null where the browser cannot do it. */
  async function fingerprint(text) {
    const c = root.crypto || (root.window && root.window.crypto);
    if (!c || !c.subtle || typeof TextEncoder === 'undefined') return null;
    try {
      const buf = await c.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) { return null; }
  }

  /* Prepares the data of a crisis for the checks. */
  function prepare(crisis, gazetteer) {
    crisis.src = Object.fromEntries(crisis.sources.map(s => [s.id, s]));
    crisis.passage = Object.fromEntries(crisis.passages.map(p => [p.id, p]));
    crisis.originName = Object.fromEntries(crisis.origins.map(o => [o.id, o.name]));
    crisis.gazetteer = new Set((gazetteer || []).concat(crisis.places || []).flatMap(n => { const k = plain(n); return [k].concat(k.split(/\s+/).filter(w => w.length > 3)); }));
    return crisis;
  }

  const api = { run, prepare, fingerprint, parseNumber, readNumbers, takeDates, calculate, describe, plain, say, list, NAMES };
  root.Checks = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
