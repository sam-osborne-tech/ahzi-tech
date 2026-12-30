// Shared by the four pages: questions to the County's public APIs, the address field, and small helpers.
export const GIS = 'https://public.gis.lacounty.gov/public/rest/services/';
export const OPEN = 'https://services.arcgis.com/RmCCgQtiZLDCtblq/arcgis/rest/services/';
const LOCATOR = 'https://geocode.gis.lacounty.gov/geocode/rest/services/CAMS_Locator/GeocodeServer/';

export const $ = (selector) => document.querySelector(selector);

export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [name, value] of Object.entries(props || {})) {
    const spoken = name.startsWith('aria-');
    if (value == null || (value === false && !spoken)) continue;
    if (name.startsWith('on')) e.addEventListener(name.slice(2), value);
    else if (name === 'vars') for (const [k, v] of Object.entries(value)) e.style.setProperty(`--${k}`, v);
    else e.setAttribute(name, value === true && !spoken ? '' : value);
  }
  e.append(...kids.flat(9).filter((kid) => kid != null && kid !== false));
  return e;
}

export const say = (text) => { $('#say').textContent = text; };
export const number = (n) => n.toLocaleString('en-US');
export const many = (n, one, more = `${one}s`) => `${number(n)} ${n === 1 ? one : more}`;
export const day = (ms, options = { month: 'long', day: 'numeric', year: 'numeric' }) =>
  new Date(ms).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', ...options });

// ------------------------------------------------------------ questions to the public APIs

const kept = new Map(), asked = [];

/** Asks one public service of the County. The same question is asked only once per visit. */
export function ask(what, url, params, needed) {
  const address = `${url}?${new URLSearchParams({ ...params, f: 'json' })}`;
  if (!kept.has(address)) {
    const answer = needed ? insist(what, address) : patient(what, address);
    kept.set(address, answer);
    answer.catch(() => kept.delete(address));
  }
  return kept.get(address);
}

/** The boundary service now and then answers with an empty list, though the row is there. Then we ask again. */
async function insist(what, address) {
  for (let i = 0; i < 6; i++) {
    const data = await patient(i ? `${what}, asked again` : what, address, i > 0);
    if (data.features.length) return data;
  }
  throw new Error('The service answered with an empty list.');
}

/** A public service can be busy for a moment. Without an answer the page asks again, twice at most. */
async function patient(what, address, fresh) {
  for (let i = 0; ; i++) {
    try { return await read(i ? `${what}, asked again` : what, address, fresh || i > 0, [9000, 14000, 25000][i]); }
    catch (error) { if (i === 2) throw error; await new Promise((go) => setTimeout(go, 500 * (i + 1))); }
  }
}

async function read(what, address, fresh, patience) {
  const entry = { what, address, at: new Date() }, start = performance.now();
  asked.push(entry);
  try {
    const answer = await fetch(address, { signal: AbortSignal.timeout(patience), credentials: 'omit', referrerPolicy: 'no-referrer', cache: fresh ? 'reload' : 'default' });
    if (!answer.ok) throw new Error(`The service answered with status ${answer.status}.`);
    const data = await answer.json();
    if (data.error) throw new Error(data.error.message || 'The service refused the question.');
    entry.rows = (data.features || data.candidates || data.suggestions || (data.address ? [1] : [])).length;
    return data;
  } catch (error) {
    entry.failed = true;
    throw error;
  } finally {
    entry.ms = performance.now() - start;
    showAsked();
  }
}

/** Reads the attributes of every row, with the point where there is one. */
export const rows = (data) => data.features.map(({ attributes, geometry }) =>
  geometry && 'x' in geometry ? { ...attributes, at: [geometry.x, geometry.y] } : attributes);

/** Puts text into a filter of the service. */
export const quote = (text) => `'${String(text).replaceAll("'", "''")}'`;

/** The part of a question that means "within so many miles of this point". */
export const near = ([lon, lat], miles) => ({
  geometry: `${lon},${lat}`, geometryType: 'esriGeometryPoint', inSR: 4326, outSR: 4326,
  spatialRel: 'esriSpatialRelIntersects', distance: Math.round(miles * 1609.344), units: 'esriSRUnit_Meter',
});

// The list at the foot of the page shows every question, so that a reader can check the source.
function showAsked() {
  const box = $('#asked'), done = asked.filter((entry) => entry.ms != null);
  if (!box || !done.length) return;
  const last = done.reduce((a, b) => (a.at > b.at ? a : b)), open = box.querySelector('details')?.open;
  box.replaceChildren(
    h('p', {}, `Since you opened this page, it has asked the County's public API ${many(done.length, 'question')}. The last answer came at ${last.at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}, after ${(last.ms / 1000).toFixed(1)} seconds.`),
    h('details', { open }, h('summary', {}, 'See Every Question'),
      h('ol', {}, [...done].reverse().map((entry) => h('li', {},
        h('b', {}, entry.what), ` ${entry.failed ? 'No answer' : many(entry.rows, 'row')} in ${(entry.ms / 1000).toFixed(1)} seconds. `,
        h('a', { href: entry.address }, 'Open the Answer', h('span', { class: 'hidden' }, ` to ${entry.what}`)))))));
}

// ------------------------------------------------------------ the address field

/** Finds the point of an address through the County's address service. */
export async function locate(text, key) {
  const data = await ask(`Where is ${text}`, `${LOCATOR}findAddressCandidates`,
    { SingleLine: text, ...(key && { magicKey: key }), outSR: 4326, maxLocations: 3 });
  const best = data.candidates.find((one) => one.score >= 80);
  return best && { name: best.address.replace(/^\d{8,10}, /, ''), at: [best.location.x, best.location.y] };
}

/** An address field with suggestions. It calls back with { name, at } when a place is chosen. */
export function addressField(onPlace) {
  const form = $('.find'), input = form.elements.address, list = $('#choices'), problem = $('#problem');
  let options = [], active = -1, timer, turn = 0;

  const close = () => { list.hidden = true; active = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  const mark = (index) => {
    active = (index + options.length) % options.length;
    [...list.children].forEach((li, i) => li.setAttribute('aria-selected', i === active));
    input.setAttribute('aria-activedescendant', `choice-${active}`);
  };
  const fail = (text) => { problem.textContent = text; input.setAttribute('aria-invalid', !!text); };

  async function go(text, key) {
    clearTimeout(timer); turn++; close(); fail('');
    if (!text.trim()) return fail('Please type an address in Los Angeles County.');
    form.classList.add('busy');
    try {
      const place = await locate(text.trim(), key);
      if (!place) return fail('The County\'s address list has no match for that. A street number, a street and a city work best.');
      input.value = place.name;
      onPlace(place);
    } catch {
      fail('The County\'s address service did not answer. Please try again in a moment.');
    } finally { form.classList.remove('busy'); }
  }

  input.addEventListener('input', () => {
    clearTimeout(timer); fail('');
    const text = input.value.trim(), mine = ++turn;
    if (text.length < 3) return close();
    timer = setTimeout(async () => {
      let data;
      try { data = await ask(`Addresses that start with ${text}`, `${LOCATOR}suggest`, { text, maxSuggestions: 8 }); } catch { return; }
      if (mine !== turn || document.activeElement !== input) return;
      const seen = new Set();
      options = data.suggestions.filter((one) => !one.isCollection && !seen.has(one.text) && seen.add(one.text)).slice(0, 6);
      list.replaceChildren(...options.map((one, i) => h('li', { id: `choice-${i}`, role: 'option', 'aria-selected': 'false', onpointerdown: (event) => event.preventDefault(), onclick: () => { input.value = one.text; go(one.text, one.magicKey); } }, one.text)));
      list.hidden = !options.length; active = -1;
      input.setAttribute('aria-expanded', !!options.length);
      if (options.length) say(`${many(options.length, 'address', 'addresses')} to choose from. Use the arrow keys.`);
    }, 250);
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') return close();
    if (list.hidden || !options.length) return;
    if (event.key === 'ArrowDown') { event.preventDefault(); mark(active + 1); }
    if (event.key === 'ArrowUp') { event.preventDefault(); mark(active < 0 ? options.length - 1 : active - 1); }
    if (event.key === 'Enter' && active >= 0) { event.preventDefault(); const one = options[active]; input.value = one.text; go(one.text, one.magicKey); }
  });
  input.addEventListener('blur', close);
  form.addEventListener('submit', (event) => { event.preventDefault(); go(input.value); });

  $('#locate')?.addEventListener('click', () => {
    fail('');
    if (!navigator.geolocation) return fail('This browser cannot tell where you are. Please type an address.');
    form.classList.add('busy');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { form.classList.remove('busy'); input.value = ''; onPlace({ name: 'Your Location', at: [coords.longitude, coords.latitude], own: true }); },
      () => { form.classList.remove('busy'); fail('Your browser did not share your location. Please type an address.'); },
      { timeout: 10000, maximumAge: 60000 });
  });
  return { go, input };
}

// ------------------------------------------------------------ the address of the page holds the choices

export const read_choices = () => Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
export function keep_choices(choices) {
  const q = new URLSearchParams(Object.entries(choices).filter(([, value]) => value));
  history.replaceState(null, '', `#${q}`);
}

// ------------------------------------------------------------ small things

export function miles([lon1, lat1], [lon2, lat2]) {
  const r = Math.PI / 180, a = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lon2 - lon1) * r / 2) ** 2;
  return 7917.5 * Math.asin(Math.sqrt(a));
}

/** Offers a table as a file for a spreadsheet. */
export function save(name, head, lines) {
  const cell = (value) => { const text = String(value ?? ''); return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text; };
  const file = new Blob([`\uFEFF${[head, ...lines].map((line) => line.map(cell).join(',')).join('\r\n')}\r\n`], { type: 'text/csv' });
  const link = h('a', { href: URL.createObjectURL(file), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** Shows that the County's service did not answer, with a way to try again. */
export function sorry(box, again) {
  box.replaceChildren(h('div', { class: 'sorry' },
    h('p', {}, h('b', {}, 'The County\'s service did not answer.'), ' It may be busy, or your connection may be weak.'),
    h('button', { type: 'button', onclick: again }, 'Try Again')));
  say('The County\'s service did not answer.');
}
