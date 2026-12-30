// The rules that turn the numbers into the sentence above each chart.
// Nothing here guesses. The same numbers always give the same sentence, and every
// difference is worked out from the figures as they are printed, so a reader can check it.

export const STATE = 'minnesota';
export const PAIRS = ['Income', 'Special Education', 'English Learner'];
const HALF = 50;

const tenths = (x) => Math.round(x * 10);
export const minus = (a, b) => (tenths(a) - tenths(b)) / 10;
export const percent = (x) => `${x.toFixed(1)}%`;
export const points = (x) => `${Math.abs(x).toFixed(1)} points`;
export const whole = (n) => n.toLocaleString('en-US');
export const list = (words) => words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;

// Looks figures up. A figure is "thin" when fewer than half of the graduates behind it have a result.
export function book(data) {
  const by = (rows) => new Map(rows.map((row) => [row.id, row]));
  const indicators = by(data.indicators), groups = by(data.groups), places = by(data.places), members = by(data.members);
  const at = (indicator, place, group, year) => {
    const cell = data.values[indicator][place][group], i = indicators.get(indicator).years.indexOf(year);
    const figure = { status: cell.status[i], value: cell.value[i], count: cell.count[i], of: cell.of[i] };
    if (cell.margin) figure.margin = cell.margin[i];
    if (cell.graduates) figure.graduates = cell.graduates[i];
    figure.shown = figure.status === 'shown';
    figure.thin = figure.shown && figure.graduates != null && 100 * figure.of / figure.graduates < HALF;
    return figure;
  };
  const years = (indicator) => indicators.get(indicator).compareOnly || indicators.get(indicator).years;
  // The newest year to show first. For reading, that is the newest class in which at least half have a result, in every place asked for.
  const newest = (indicator, places) => {
    const all = years(indicator), every = (test) => all.filter((year) => [places].flat().every((place) => test(at(indicator, place, 'all', year)))).at(-1);
    return every((c) => c.shown && !c.thin) || every((c) => c.shown) || all.at(-1);
  };
  return { data, indicators, groups, places, members, at, years, newest, name: (place) => places.get(place).name };
}

// Census figures come from a survey. Two of them differ only when the gap is larger than its own margin of error,
// the root of the two squared margins added together.
export function clear(a, b) {
  return tenths(minus(a.value, b.value)) ** 2 > tenths(a.margin) ** 2 + tenths(b.margin) ** 2;
}

// Where a figure stands against another one: above, below, level, or too close to call.
export function stands(a, b) {
  if (!a.shown || !b.shown) return 'none';
  if (a.margin != null && !clear(a, b)) return 'close';
  const gap = minus(a.value, b.value);
  return gap > 0 ? 'above' : gap < 0 ? 'below' : 'level';
}

const SHORT = { early: 'the early years', reading: 'reading', college: 'college enrollment' };
const change = (gap) => gap > 0 ? `up ${points(gap)}` : gap < 0 ? `down ${points(gap)}` : 'unchanged';
const moved = (gap) => gap > 0 ? `rose ${points(gap)}` : gap < 0 ? `fell ${points(gap)}` : 'did not change';
const areIs = (n) => n === 1 ? 'is' : 'are';
const haveHas = (n) => n === 1 ? 'has' : 'have';

// ------------------------------------------------------------ one community

export function overview(book, places) {
  const one = (place) => {
    const found = { above: [], below: [], near: [], close: [], none: [] };
    for (const { id } of book.data.indicators) {
      const year = book.newest(id, places), own = book.at(id, place, 'all', year), all = book.at(id, STATE, 'all', year), where = stands(own, all);
      // "Above" or "below" alone would say too much about a gap of 1 point or less.
      const near = !['close', 'none'].includes(where) && Math.abs(minus(own.value, all.value)) <= 1;
      found[near ? 'near' : where].push(SHORT[id]);
    }
    let state = 'Minnesota';
    const against = (word, on) => {
      const all = on.length === book.data.indicators.length, text = `${word} ${state} ${all ? 'on all three indicators' : `in ${list(on)}`}`;
      state = 'it';
      return text;
    };
    const parts = [];
    if (found.above.length) parts.push(against('above', found.above));
    if (found.below.length) parts.push(against('below', found.below));
    if (found.near.length) parts.push(against('within 1 point of', found.near));
    if (found.close.length) parts.push(`too close to call in ${list(found.close)}`);
    if (found.none.length) parts.push(`without a figure in ${list(found.none)}`);
    return `${book.name(place)} is ${parts.length > 2 ? `${parts.slice(0, -1).join(', ')}, and ${parts.at(-1)}` : parts.join(', and ')}`;
  };
  return `${places.map(one).join('; ')}.`;
}

export function overTime(book, indicator, place) {
  const name = book.name(place), at = (year, where = place) => book.at(indicator, where, 'all', year), years = book.years(indicator);
  if (indicator === 'early') {
    const [first, last] = years, a = at(first), b = at(last), gap = minus(b.value, a.value);
    return `In ${name}, ${percent(b.value)} of children ages 3 and 4 were in school from ${last}, ${clear(a, b)
      ? `${change(gap)} since the years ${first}` : `too close to the ${percent(a.value)} of ${first} to call a change`}.`;
  }
  if (indicator === 'reading') {
    const year = book.newest(indicator, place), a = at(year), b = at(year, STATE), gap = minus(a.value, b.value);
    const later = years.slice(years.indexOf(year) + 1);
    const against = gap === 0 ? 'the same share as in Minnesota' : `${points(gap)} ${gap > 0 ? 'above' : 'below'} Minnesota`;
    return `In ${name}, ${percent(a.value)} of graduates with a reading result in the class of ${year} were proficient, ${against}${later.length
      ? `; in the class of ${list(later)}, fewer than half have a result` : ''}.`;
  }
  const shown = years.filter((year) => at(year).shown), first = shown[0], last = shown.at(-1);
  const gap = minus(at(last).value, at(first).value), state = minus(at(last, STATE).value, at(first, STATE).value);
  return `In ${name}, ${percent(at(last).value)} of the class of ${last} went to college the next fall, ${change(gap)} since the class of ${first}; Minnesota is ${change(state)}.`;
}

// ------------------------------------------------------------ several communities

const FEW = 'Choose at least two communities to compare them.';

// Puts counts into words: "4 of these 10 communities are above ... and 6 are below it".
function tally(total, parts) {
  const kept = parts.filter(([n]) => n > 0), words = kept.map(([n, one, many], i) => i === 0
    ? `${n === total ? `all ${total}` : `${n} of these ${total}`} communities ${n === 1 ? one : many}` : `${n} ${n === 1 ? one : many}`);
  return list(words);
}

export function compareNow(book, indicator, places, year) {
  if (places.length < 2) return FEW;
  const state = book.at(indicator, STATE, 'all', year), when = indicator === 'early' ? `From ${year}` : `In the class of ${year}`;
  if (state.thin) return `Only ${percent(100 * state.of / state.graduates)} of Minnesota graduates in the class of ${year} have a reading result, so do not use this class to compare.`;
  const cells = places.map((place) => ({ name: book.name(place), ...book.at(indicator, place, 'all', year) }));
  if (cells.length === 2 && cells.every((c) => c.shown)) {
    const [a, b] = cells, gap = minus(a.value, b.value), thin = cells.filter((c) => c.thin).map((c) => c.name);
    const apart = a.margin != null && !clear(a, b) ? 'too close to call' : gap === 0 ? 'no difference' : `${points(gap)} apart`;
    return `${when}, the rate is ${percent(a.value)} in ${a.name} and ${percent(b.value)} in ${b.name}, ${apart}${thin.length
      ? `; in ${list(thin)}, fewer than half of graduates have a result` : ''}.`;
  }
  const count = (test) => cells.filter(test).length, rate = percent(state.value), usable = (c) => c.shown && !c.thin;
  const where = (word) => count((c) => usable(c) && stands(c, state) === word);
  const above = where('above'), below = where('below'), level = where('level'), close = where('close'), sure = indicator === 'early' ? 'clearly ' : '';
  const it = (before) => before ? 'it' : `Minnesota’s ${rate}`;
  return `${when}, ${tally(cells.length, [
    [above, `is ${sure}above ${it(0)}`, `are ${sure}above ${it(0)}`],
    [below, `is ${sure}below ${it(above)}`, `are ${sure}below ${it(above)}`],
    [level, `is level with ${it(above + below)}`, `are level with ${it(above + below)}`],
    [close, `is too close to ${it(above + below)} to call`, `are too close to ${it(above + below)} to call`],
    [count((c) => c.thin), 'has results for fewer than half of graduates', 'have results for fewer than half of graduates'],
    [count((c) => !c.shown), 'has no figure to show', 'have no figure to show'],
  ])}.`;
}

export function compareTime(book, indicator, places) {
  if (places.length < 2) return FEW;
  const years = book.years(indicator), first = years[0], last = years.at(-1), n = places.length;
  const at = (place, year) => book.at(indicator, place, 'all', year), gap = (place) => minus(at(place, last).value, at(place, first).value);
  if (indicator === 'reading') {
    const figures = places.flatMap((place) => years.map((year) => at(place, year))).filter((c) => c.shown), thin = figures.filter((c) => c.thin).length;
    return thin ? `In ${thin} of these ${figures.length} figures, fewer than half of graduates have a result, so read each class on its own and not as a trend.`
      : 'The share of graduates with a result changes from class to class, so read each class on its own and not as a trend.';
  }
  const sure = indicator === 'early', moves = places.filter((place) => !sure || clear(at(place, first), at(place, last)));
  const up = moves.filter((place) => gap(place) > 0).length, down = moves.filter((place) => gap(place) < 0).length, rest = n - up - down;
  if (sure) {
    if (!moves.length) return `Since the years ${first}, no change in these ${n} communities is larger than the margin of error.`;
    const parts = [[up, 'rose'], [down, 'fell']].filter(([k]) => k).map(([k, word]) => `clearly ${word} in ${k < n ? k : n === 2 ? 'both' : 'all'}`);
    return `Since the years ${first}, the rate ${parts.join(' and ')} of these ${n === 2 && !rest && parts.length === 1 ? '' : `${n} `}communities${rest ? `; in the other ${rest === 1 ? 'one' : rest}, the change is within the margin of error` : ''}.`;
  }
  const from = `From the class of ${first} to the class of ${last}`, state = `in Minnesota it ${moved(gap(STATE))}`;
  if (n === 2) return `${from}, the rate ${places.map((place) => `${moved(gap(place))} in ${book.name(place)}`).join(' and ')}; ${state}.`;
  const parts = [[up, 'rose'], [down, 'fell'], [rest, 'did not change']].filter(([k]) => k);
  const words = parts.map(([k, word], i) => `${word} in ${k === n ? `all ${n} of these communities` : i ? k : `${k} of these ${n} communities`}`);
  return `${from}, the rate ${list(words)}; ${state}.`;
}

// ------------------------------------------------------------ student groups

const WHO = {
  Income: 'with free or reduced-price meals',
  'Special Education': 'in special education',
  'English Learner': 'who are English learners',
};
export const graduates = (group) => group.id === 'two-or-more' ? 'graduates of two or more races' : `${group.name} graduates`;
export const groupsOf = (book, set) => book.data.groups.filter((group) => group.set === set);

export function groupsNow(book, indicator, place, set, year) {
  const name = book.name(place), groups = groupsOf(book, set), reading = indicator === 'reading';
  const cells = groups.map((group) => ({ group, ...book.at(indicator, place, group.id, year) })), shown = cells.filter((c) => c.shown);
  if (PAIRS.includes(set)) {
    const [a, b] = cells;
    if (shown.length < 2) {
      const why = cells.some((c) => c.status === 'hidden') ? 'the state hides a count here because it is small'
        : cells.some((c) => c.status === 'none') ? 'the state has no figure for one of the groups' : 'a figure is held back to protect a small group';
      return `No gap can be shown for ${name} and the class of ${year}: ${why}.`;
    }
    const gap = minus(a.value, b.value), end = gap === 0 ? 'the same as the others' : `against ${percent(b.value)} of the others: a gap of ${points(gap)}`;
    return reading
      ? `Among ${name} graduates with a reading result in the class of ${year}, ${percent(a.value)} of those ${WHO[set]} were proficient, ${end}.`
      : `In ${name}, ${percent(a.value)} of graduates ${WHO[set]} in the class of ${year} went to college the next fall, ${end}.`;
  }
  const missing = cells.length - shown.length, tail = missing ? `; ${missing} of the ${cells.length} groups ${haveHas(missing)} no figure to show` : '';
  if (!shown.length) return `No group has a figure to show for ${name} and the class of ${year}.`;
  if (shown.length === 1) return `In ${name}, only ${graduates(shown[0].group)} have a figure to show for the class of ${year}: ${percent(shown[0].value)}.`;
  const values = shown.map((c) => c.value), low = Math.min(...values), high = Math.max(...values);
  const at = (value) => `${percent(value)} for ${list(shown.filter((c) => c.value === value).map((c) => graduates(c.group)))}`;
  const range = low === high ? `is ${percent(low)} for every group shown` : `ranges from ${at(low)} to ${at(high)}`;
  return reading ? `Among ${name} graduates with a reading result in the class of ${year}, the share proficient ${range}${tail}.`
    : `In ${name}, the share of the class of ${year} in college the next fall ${range}${tail}.`;
}

export function gapTime(book, indicator, place, set) {
  const [a, b] = groupsOf(book, set), years = book.years(indicator), at = (group, year) => book.at(indicator, place, group.id, year);
  const both = years.filter((year) => at(a, year).shown && at(b, year).shown), full = both.filter((year) => !at(a, year).thin && !at(b, year).thin);
  const gap = (year) => minus(at(a, year).value, at(b, year).value), reading = indicator === 'reading', name = book.name(place);
  if (!both.length) return `In ${name}, no class has a figure for both groups, so there is no gap to show.`;
  if (!full.length) return `In ${name}, no class has results for at least half of both groups, so read these gaps with care.`;
  if (full.length === 1) return `In ${name}, only the class of ${full[0]} has ${reading ? 'results for at least half of' : 'a figure for'} both groups, and the gap was ${points(gap(full[0]))}.`;
  const first = full[0], last = full.at(-1), turned = gap(first) * gap(last) < 0;
  return `In ${name}, the gap was ${points(gap(first))} for the class of ${first} and ${points(gap(last))} for the class of ${last}${turned
    ? ', with a different group ahead' : ''}${full.length < both.length ? ', counting only classes with results for at least half of both groups' : ''}.`;
}

export function groupsTime(book, indicator, place, set) {
  const groups = groupsOf(book, set), years = book.years(indicator), span = `every class from ${years[0]} to ${years.at(-1)}`;
  const full = groups.filter((group) => years.every((year) => book.at(indicator, place, group.id, year).shown)), n = full.length;
  return n === 0 ? `In ${book.name(place)}, no group has a figure for ${span}.`
    : n === 1 ? `In ${book.name(place)}, only ${graduates(full[0])} have a figure for ${span}.`
    : `In ${book.name(place)}, ${n === groups.length ? `all ${n}` : `${n} of the ${groups.length}`} groups have a figure for ${span}.`;
}

// ------------------------------------------------------------ sources

export function newestFigures(book) {
  const last = (id) => book.indicators.get(id).years.at(-1);
  return `The newest figures here cover the years ${last('early')} for the early years, the class of ${last('reading')} for reading and the class of ${last('college')} for college enrollment.`;
}
