/* The page. All decisions come from engine.js; this file only draws them. */
(async () => {
  'use strict';
  const $ = id => document.getElementById(id), N = window.Navigator;
  const h = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (v === false || v == null) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v);
    e.append(...kids.flat(9).filter(k => k != null && k !== false)); return e;
  };
  const put = (el, ...kids) => { el.replaceChildren(...kids.flat(9).filter(k => k != null && k !== false)); el.hidden = !el.childNodes.length; };
  const money = n => '$' + n.toFixed(2), count = n => n.toLocaleString('en-US'), join = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
  const get = f => window.NAV_DATA ? window.NAV_DATA[f] : fetch('data/' + f + '.json').then(r => r.json());
  const [jobs, model, places, programs, about] = await Promise.all(['jobs', 'model', 'places', 'programs', 'about'].map(get));
  const E = new N.Engine({ jobs, model, places, programs }), SHORT = about.short, title = j => SHORT[j.code] || j.title;
  const NEED = { work: 'A job', training: 'Training', diploma: 'High school diploma', english: 'English classes', childcare: 'Child care', transport: 'Getting to work', food: 'Food', housing: 'A place to live', bills: 'Rent and utility bills', clothes: 'Work clothes', health: 'Health care', mental: 'Stress, mood or recovery', record: 'A criminal record', immigration: 'Immigration', legal: 'Legal help', disability: 'A disability or injury', veteran: 'Veteran support', youth: 'Ages 16 to 24', money: 'Debt and budget', business: 'My own business', computer: 'Computer or internet', benefits: 'Food stamps, Medicaid' };
  const OTHER = { coach: 'Career coach', safety: 'Safety at home', unemployment: 'Unemployment pay' }, name = c => NEED[c] || OTHER[c];
  const STAGE = ['First, what cannot wait', 'Clear the way', 'Your job search', 'Build the skill'];
  const WHY = ['It comes first because it cannot wait.', 'It clears something that gets in the way of working.', 'This is where the job search starts.', 'It builds a skill employers here pay for.'];
  const TRY = ['I got laid off from a call center after 9 years. I am behind on rent and nobody can watch my kids. I need at least $22 an hour.', 'im 19, no diploma, want to do hvac but i dont have a car', 'Just got home from prison. I need work and work clothes.', 'I clean offices at night and want to become a nurse'];
  const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window: the change lasts until the page closes */ } } };
  let paused = store.get('nav.paused');
  const seen = { messages: 0, rules: 0, model: 0, unclear: 0, ms: 0 };
  let S; const fresh = () => ({ needs: new Map(), facts: {}, asked: [], off: {}, done: new Set(), urgent: null, unclear: false, ms: 0 });
  S = fresh();

  const tel = (n, say) => h('a', { class: 'tel', href: 'tel:' + n.replace(/\D/g, '') }, say || 'Call ' + n);
  const out = (u, say) => h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, say);
  const day = 'December 28, 2026';

  /* ---------- job seekers ---------- */
  put($('tries'), TRY.map(t => h('li', {}, h('button', { type: 'button', onclick: () => { $('text').value = t; send(t); } }, t))));
  const topicButtons = () => put($('topics'), Object.keys(NEED).map(c => h('button', { type: 'button', 'aria-pressed': String(S.needs.has(c)), onclick: () => { S.needs.has(c) ? S.needs.delete(c) : S.needs.set(c, { code: c }); S.unclear = false; topicButtons(); draw(); } }, NEED[c])));
  topicButtons();
  $('say').addEventListener('submit', e => { e.preventDefault(); const t = $('text').value.trim(); if (t) send(t); else $('text').focus(); });
  $('text').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('say').requestSubmit(); });

  function send(text) {
    const t0 = performance.now(), r = E.read(text); S.ms = performance.now() - t0;
    S.urgent = r.urgent || S.urgent;
    for (const n of r.needs) if (!S.needs.has(n.code)) S.needs.set(n.code, n);
    Object.assign(S.facts, r.facts);
    S.unclear = !S.needs.size && !r.urgent; S.es = (text.match(ES) || []).length > 1;
    seen.messages++; seen.ms += S.ms;
    if (S.unclear) seen.unclear++; else if (r.needs.some(n => n.how === 'model')) seen.model++; else seen.rules++;
    $('text').value = ''; $('text-label').textContent = 'Tell us more, or correct something. Your steps change as you write.';
    draw(true);
  }

  function draw(move) {
    const live = S.needs.size || S.urgent || S.unclear;
    document.body.classList.toggle('has-plan', !!(S.needs.size || S.urgent)); $('start').hidden = !!(S.needs.size || S.urgent);
    if (S.unclear) document.querySelector('.pick').open = true;
    heard(); ask();
    if (!live) { put($('plan')); return; }
    $('said').textContent = ''; put($('plan'), S.unclear ? gate() : [urgent(), plan(S, true)]);
    const steps = $('plan').querySelectorAll('.route > li').length, jump = $('jump'); if (jump) jump.textContent = 'See my ' + steps + ' next steps'; setTimeout(() => { $('said').textContent = S.unclear ? (S.es ? 'Llame al 2-1-1 y pida hablar en espa\u00f1ol.' : 'We need a little more to go on.') : steps + ' next steps are ready.'; }, 60);
    if (move && matchMedia('(max-width: 61.9rem)').matches) (S.urgent ? $('plan') : $('heard')).scrollIntoView({ block: 'start' });
  }

  const ES = /(?<![\p{L}])(quiero|necesito|trabaj\p{L}+|empleo|ayuda\p{L}*|hablo|espa\u00f1ol|espanol|ingl[e\u00e9]s|busco|tengo|estoy|soy|hola|puedo|d[o\u00f3]nde|comida|renta|hijos|dinero|casa|para|pero|gracias|esposo|miedo|morir|vivir|pega|golpea)(?![\p{L}])/giu;
  const spanish = () => h('div', { class: 'card', lang: 'es' }, h('h2', {}, 'Esta demostraci\u00f3n todav\u00eda no entiende espa\u00f1ol.'), h('p', { class: 'why' }, 'Una persona s\u00ed puede ayudarle, de d\u00eda o de noche. Llame al 2-1-1 y pida hablar en espa\u00f1ol.'), h('div', { class: 'set' }, tel('211', 'Llamar al 2-1-1'), tel('911', 'Emergencia: 9-1-1')), h('p', { class: 'why' }, '\u00bfPiensa en el suicidio? Llame al 9-8-8 o abra la ', out('https://988lifeline.org/es/inicio/', 'L\u00ednea 988 en espa\u00f1ol'), '.'));
  const gate = () => S.es ? spanish() : h('div', { class: 'card' }, h('h2', {}, 'We did not get enough from that to point you anywhere.'), h('p', { class: 'why' }, 'Add a few words about work, money, home or family. Or pick topics from the list.'), h('div', { class: 'set' }, tel('211', 'Talk to a person: dial 2-1-1')), h('p', { class: 'why' }, 'In the full service, a larger AI model would take a second look at a message like this.'));

  function urgent() {
    if (!S.urgent) return null;
    const leave = h('button', { class: 'plain', type: 'button', onclick: () => { S = fresh(); location.replace('https://www.weather.gov/'); } }, 'Leave this page now');
    const box = { suicide: ['Please talk to someone right now', 'You do not have to carry this alone. The call is free and private.', [tel('988', 'Call or text 9-8-8'), tel('877-223-4617', 'Alliance Health crisis line 877-223-4617')], 'If you might act on it now, dial 9-1-1.'], violence: ['Your safety comes first', 'Trained people can help you plan what to do next, even if you are not ready to leave.', [tel('980-771-4673', 'Greater Charlotte Hope Line 980-771-4673'), tel('911', 'In danger now: 9-1-1'), leave], 'Call from a phone the other person cannot check.'], medical: ['Get medical help now', 'This cannot wait for a website.', [tel('911', 'Dial 9-1-1')], ''] }[S.urgent];
    return h('section', { class: 'now', role: 'alert' }, h('h2', {}, box[0]), h('p', {}, box[1]), h('ul', {}, box[2].map(x => h('li', {}, x))), h('p', { class: 'fine' }, box[3]), h('button', { type: 'button', class: 'link', onclick: () => { S.urgent = null; S.needs.delete('safety'); draw(); $('text').focus({ preventScroll: true }); } }, 'That is not what I meant'));
  }

  function heard() {
    const named = [...S.needs.values()].filter(n => NEED[n.code]);
    if (!named.length) return put($('heard'));
    const f = S.facts, facts = [f.past && ['past', 'Your work', title(E.byCode.get(f.past))], f.want && ['want', 'Your goal', title(E.byCode.get(f.want))], f.pay && ['pay', 'Pay you need', money(f.pay) + ' an hour'], f.school && ['school', 'School', about.school[f.school]], f.age && ['age', 'Age', String(f.age)], f.light && ['light', 'We leave out', 'heavy hands-on work'], f.nodrive && ['nodrive', 'We leave out', 'driving jobs']].filter(Boolean);
    const chip = (label, small, quote, gone) => h('li', {}, h('div', {}, h('b', {}, label), quote ? h('q', {}, small) : small && h('small', {}, small)), h('button', { type: 'button', 'aria-label': 'Remove ' + label, onclick: gone }, '\u00d7'));
    const left = Object.keys(NEED).filter(c => !S.needs.has(c));
    put($('heard'), h('button', { type: 'button', class: 'plain jump', id: 'jump', onclick: () => $('plan').scrollIntoView({ block: 'start' }) }), h('h2', { class: 'small' }, 'What we understood'),
      h('ul', { class: 'chips' }, named.map(n => chip(NEED[n.code], n.said ? n.said.slice(0, 60) : n.how ? 'from what you wrote' : 'you picked this', !!n.said, () => { S.needs.delete(n.code); draw(); })), facts.map(([k, a, b]) => chip(b, a, false, () => { delete f[k]; if (k === 'past') delete f.pastSaid; draw(); }))),
      h('div', { class: 'add' }, h('label', { for: 'more' }, 'Something missing?'), h('select', { id: 'more', onchange: e => { const c = e.target.value; if (c) { S.needs.set(c, { code: c }); draw(); $('more').focus(); } } }, h('option', { value: '' }, 'Add a topic'), left.map(c => h('option', { value: c }, NEED[c])))));
  }

  const ASK = {
    tonight: ['Do you have a safe place to sleep tonight?', 'If not, shelter comes first and everything else can wait.', () => [['Yes', { tonight: false }], ['No', { tonight: true }]]],
    past: ['What work have you done most?', 'The skills you use now decide which better-paid jobs are close.', () => [['Store or cashier', '41-2011'], ['Warehouse', '53-7065'], ['Kitchen', '35-2014'], ['Cleaning', '37-2011'], ['Caregiving', '31-1120'], ['Phones or office', '43-4051'], ['Construction', '47-2061'], ['Driving', '53-3033']].map(([a, c]) => [a, { past: c }]).concat([['I have not worked yet', { nojob: true }]])],
    like: ['What do you like doing?', 'With no past job to go on, this is the best guide we have.', () => N.LIKES.map(([a, i]) => [a, { like: i }])],
    pay: ['What is the least you need per hour?', 'We leave out jobs that pay less. Half of all jobs here pay more than ' + money(E.middle) + '.', () => [15, 18, 22, 26, 30].map(p => ['$' + p, { pay: p }])],
    school: ['How far did you get in school?', 'It decides which training comes first, or if you need any.', () => Object.entries(about.school).map(([k, a]) => [a, { school: k }])]
  };
  function ask() {
    const [q] = S.urgent || S.unclear ? [] : E.questions([...S.needs.keys()], S.facts, S.asked);
    if (!q) return put($('question'));
    const [text, why, picks] = ASK[q], answer = f => { Object.assign(S.facts, f); S.asked.push(q); draw(); const n = $('question').querySelector('h2') || $('heard').querySelector('h2'); if (n) { n.tabIndex = -1; n.focus({ preventScroll: true }); } };
    const bad = h('p', { class: 'why', role: 'status' });
    const own = q === 'past' && h('form', { class: 'set', onsubmit: e => { e.preventDefault(); const v = e.target.elements.job.value.trim(), j = v && E.jobsIn('worked as a ' + v).past; if (j) answer({ past: j.code }); else bad.textContent = v ? 'We do not know that job name. Try another word for it.' : ''; } }, h('label', { for: 'job', class: 'lab' }, 'Or type it'), h('input', { id: 'job', name: 'job', type: 'text', autocomplete: 'off', size: 18 }), h('button', { type: 'submit' }, 'Add'));
    put($('question'), h('div', { class: 'card' }, h('h2', {}, text), h('p', { class: 'why' }, 'Why we ask: ' + why), h('div', { class: 'set' }, picks().map(([a, f]) => h('button', { type: 'button', onclick: () => answer(f) }, a))), own, bad, h('button', { type: 'button', class: 'link', onclick: () => answer({}) }, 'Skip this')));
  }

  /* one drawing for the person and for the partner who opens a shared plan */
  function plan(s, mine) {
    const codes = [...s.needs.keys()], f = s.facts, minor = f.age && f.age < 18, careers = !minor && codes.some(c => ['work', 'training', 'youth', 'diploma'].includes(c)) && !s.urgent;
    const list = careers ? E.steps(f, codes.includes('training')) : [], { route, more, unmet } = E.route(codes, f, { ...paused, ...s.off }), bits = [];
    if (!codes.length) return null;
    const because = p => { const said = p.for.map(c => s.needs.get(c)?.said).filter(Boolean)[0]; const lead = p.for.includes('unemployment') && !p.for.some(c => s.needs.has(c)) ? 'You may be able to get unemployment pay after losing a job. ' : said && mine ? ['You wrote \u201c', said.slice(0, 70), '\u201d. '] : 'For: ' + join(p.for.map(name)).toLowerCase() + '. '; return [lead, WHY[p.place.stage]]; };
    bits.push(h('h2', {}, mine ? (s.urgent ? 'When you are ready, help with the rest' : 'Your next steps, in order') : 'Next steps, in order'), h('p', { class: 'lead' }, 'Start at the top. Each stop is a real organization near Charlotte, checked on its own page on ' + day + '.'));
    let last = -1;
    bits.push(h('ol', { class: 'route' }, route.map((p, i) => {
      const o = p.place, first = o.stage !== last; last = o.stage;
      const learn = o.id === 'college' ? [...new Map(list.flatMap(x => x.program).map(x => [x.url, x])).values()].slice(0, 3) : [];
      return h('li', { class: s.done.has(o.id) ? 'done' : false, style: '--i:' + i }, h('span', { class: 'no', 'aria-hidden': 'true' }, String(i + 1)), first && h('span', { class: 'stage' }, STAGE[o.stage]), h('h3', {}, o.name), h('div', { class: 'body' },
        h('p', {}, o.what), h('p', { class: 'because' }, because(p)), learn.length > 0 && h('p', {}, 'Programs that lead to the jobs below: ', learn.map((x, k) => [k ? ', ' : '', out(x.url, x.name.toLowerCase().replace('comptia a+', 'CompTIA A+')), x.time && ' (' + x.time + ')']), '.'), h('p', {}, h('strong', {}, 'Do this: '), o.next), (o.where || o.hours) && h('p', { class: 'fine' }, [o.where, o.hours].filter(Boolean).join('. ')),
        h('div', { class: 'acts' }, tel(o.phone), out(o.url, 'Website'), o.where && out('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.where), 'Map'), mine && h('button', { type: 'button', class: 'link', onclick: () => { s.done.has(o.id) ? s.done.delete(o.id) : s.done.add(o.id); draw(); } }, s.done.has(o.id) ? 'Not done yet' : 'Done'), mine && h('button', { type: 'button', class: 'link', onclick: () => { s.off[o.id] = 1; draw(); } }, 'Not for me'))));
    })));
    if (unmet.length) bits.push(h('p', { class: 'because' }, 'No open partner here for: ' + join(unmet.map(name)).toLowerCase() + '. Dial 2-1-1 and a person will look further.'));
    if (minor) bits.push(h('p', { class: 'because' }, f.age < 16 ? 'Most programs here start at 16. Talk with a school counselor, or dial 2-1-1.' : 'You are under 18, so we ask nothing else about you.'));
    if (list.length) bits.push(careersBlock(list, f, mine));
    if (more.length) bits.push(h('section', { class: 'block' }, h('h2', {}, 'Also useful'), h('ul', { class: 'also' }, more.map(({ place: o }) => h('li', {}, h('strong', {}, o.name), h('br'), o.what, h('br'), h('a', { href: 'tel:' + o.phone.replace(/\D/g, '') }, o.phone), ' \u00b7 ', out(o.url, 'Website'))))));
    if (mine) bits.push(take(), h('p', { class: 'meter' }, 'Read on this device in ' + Math.max(1, Math.round(s.ms)) + ' ms. Paid AI used: 0 tokens, $0.00. ', h('a', { href: '#how' }, 'How it works')));
    return bits;
  }

  function careersBlock(list, f, mine) {
    const goal = f.want && E.byCode.get(f.want), past = f.past && E.byCode.get(f.past), climb = list.some(x => x.why === 'step');
    const head = climb ? 'Ways to get to ' + title(goal).toLowerCase() : goal ? 'The job you named, and two like it' : past && list.some(x => x.why === 'skills') ? 'Better-paid jobs close to what you do now' : 'Well-paid jobs that do not need a degree';
    const tag = { asked: climb ? 'Your goal' : 'You asked about this', step: 'A step on the way', near: 'Like your goal', skills: 'Uses skills you have', field: 'In the field you named', open: 'Most people start with high school' };
    return h('section', { class: 'block' }, h('h2', {}, head), h('p', { class: 'lead' }, 'Pay is the middle for the Charlotte area: half earn more, half earn less.' + (past ? ' Compared with your work as ' + (/^[aeiou]/i.test(title(past)) ? 'an ' : 'a ') + title(past).toLowerCase() + ', ' + (past.yearly ? 'paid by the school year' : money(past.pay)) + '.' : '')),
      h('div', { class: 'jobs' }, list.map(x => {
        const j = x.job, pct = v => Math.min(100, Math.max(2, (v - 8) / 47 * 100)) + '%';
        return h('article', { class: 'job' }, h('span', { class: 'tag' }, tag[x.why]), h('h3', {}, title(j)), h('div', {}, h('p', { class: 'pay' }, money(j.pay), h('small', {}, 'an hour' + (x.more > 0 && !past.yearly ? ', ' + money(x.more) + ' more than now' : ''))), h('div', { class: 'scale', 'aria-hidden': 'true' }, h('i', { style: 'width:' + pct(j.pay) }), f.pay && h('b', { style: 'left:' + pct(f.pay) })), f.pay && h('p', { class: 'fine' }, x.below ? 'Below the ' + money(f.pay) + ' you need (red line).' : 'Above the ' + money(f.pay) + ' you need (red line).')),
          h('div', {}, h('p', {}, about.what[j.code]), x.common && x.common.have.length > 1 && [h('div', { class: 'pips', 'aria-hidden': 'true' }, Array.from({ length: x.common.of }, (_, i) => h('i', { class: i < x.common.have.length ? 'on' : '' }))), h('p', {}, h('strong', {}, x.common.have.length + ' of its ' + x.common.of + ' main skills'), ' are ones your work uses about as much, such as ' + join(x.common.have.slice(0, 3)).toLowerCase() + '.' + (x.common.miss.length ? ' New to you: ' + join(x.common.miss.slice(0, 3)).toLowerCase() + '.' : ''))], h('p', { class: 'fine' }, 'Most common schooling: ' + N.LEVEL[x.level].toLowerCase() + '. About ' + count(j.count) + ' of these jobs in the area.'), h('p', {}, x.program.map(p => [out(p.url, 'Training at Central Piedmont: ' + p.name), h('br')]), out('https://www.careeronestop.org/Toolkit/Jobs/find-jobs-results.aspx?keyword=' + encodeURIComponent(j.title.split(/,| and /)[0]) + '&location=Charlotte%2C%20NC', 'See openings now'))));
      })),
      mine && h('details', {}, h('summary', {}, 'How we picked these'), h('p', {}, 'Plain arithmetic, the same answer every time. For each of ' + E.jobs.length + ' local jobs we add up: skills in common with your work (50%), the kind of work you like (20%), extra pay (10%), how many of these jobs exist here (10%) and whether a local college teaches it (10%). Main skills are the ones that set a job apart from the average job. We leave out jobs that pay less than you need, share too few skills, or usually ask for more school than you can reach soon.')));
  }

  const pack = (s, keep) => btoa(JSON.stringify({ n: [...s.needs.keys()].filter(c => keep.needs.has(c)), f: Object.fromEntries(['past', 'want', 'pay', 'school', 'light'].filter(k => s.facts[k] && keep.facts).map(k => [k, k === 'light' ? 1 : s.facts[k]])) })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  function take() {
    const box = h('div', { class: 'share', hidden: true });
    const open = () => {
      const hush = new Set(['mental', 'record', 'immigration', 'legal', 'health', 'disability']), boxes = [...S.needs.keys()].filter(c => NEED[c]).map(c => [c, h('input', { type: 'checkbox', checked: !hush.has(c), id: 'k-' + c })]), facts = h('input', { type: 'checkbox', checked: true, id: 'k-facts' }), link = h('output', { id: 'link' });
      put(box, h('h3', {}, 'You choose what the coach sees'), h('p', { class: 'fine' }, 'The link holds only what you tick here, never the words you wrote. Private topics start unticked. We keep no copy.'), boxes.map(([c, b]) => h('label', { for: 'k-' + c }, b, NEED[c])), Object.keys(S.facts).some(k => ['past', 'want', 'pay', 'school'].includes(k)) && h('label', { for: 'k-facts' }, facts, 'Your work, goal, pay and school'),
        h('button', { type: 'button', class: 'plain', onclick: async () => { const u = location.href.split('#')[0] + '#plan=' + pack(S, { needs: new Set(boxes.filter(([, b]) => b.checked).map(([c]) => c)), facts: facts.checked }); link.textContent = u; try { await navigator.clipboard.writeText(u); link.prepend('Copied. '); } catch { link.prepend('Copy this link: '); } } }, 'Copy the link'), link);
      box.hidden = false; box.querySelector('input').focus();
    };
    return h('section', { class: 'block' }, h('h2', {}, 'Take this with you'), h('div', { class: 'take' }, h('button', { type: 'button', class: 'plain', onclick: () => window.print() }, 'Print or save'), h('button', { type: 'button', class: 'plain', onclick: open }, 'Share with a career coach'), h('button', { type: 'button', class: 'plain', onclick: () => { S = fresh(); topicButtons(); $('text-label').textContent = 'Write it the way you would say it. One sentence is enough.'; draw(); scrollTo(0, 0); $('text').focus(); } }, 'Start over')), box);
  }

  /* ---------- partners ---------- */
  function partners(shared) {
    const bad = places.filter(p => about.check[p.id] !== 'ok'), pick = h('select', { id: 'by', onchange: () => rows() }, h('option', { value: '' }, 'All topics'), Object.entries(NEED).map(([c, n]) => h('option', { value: c }, n))), body = h('tbody');
    const rows = () => put(body, places.filter(p => !pick.value || p.needs.includes(pick.value)).map(p => h('tr', {}, h('td', {}, h('strong', {}, p.name), h('br'), h('a', { href: 'tel:' + p.phone.replace(/\D/g, '') }, p.phone), ' \u00b7 ', out(p.url, 'Source page')), h('td', {}, join(p.needs.map(name)).toLowerCase()), h('td', {}, about.check[p.id] === 'ok' ? h('span', { class: 'ok' }, 'Matches its page') : h('span', { class: 'look' }, 'Needs a person'), h('br'), h('span', { class: 'fine' }, about.check[p.id] === 'ok' ? about.checked : about.check[p.id])), h('td', {}, h('button', { type: 'button', class: 'plain', 'aria-pressed': String(!!paused[p.id]), onclick: e => { paused[p.id] ? delete paused[p.id] : paused[p.id] = 1; store.set('nav.paused', paused); rows(); draw(); const b = [...body.querySelectorAll('button')].find(x => x.dataset.id === p.id); if (b) b.focus(); }, 'data-id': p.id }, paused[p.id] ? 'Paused. Open again' : 'Open. Pause it')))));
    rows();
    put($('partners-in'), shared && h('div', { class: 'share', style: 'margin-bottom:3rem' }, h('h1', {}, 'A plan someone shared with you'), h('p', { class: 'lead' }, 'It shows only what the person chose to share. It lives in the link itself; nothing was sent to a server.'), h('p', { style: 'margin-top:.8rem' }, h('strong', {}, 'Topics: '), join([...shared.needs.keys()].map(name)).toLowerCase() || 'none'), plan(shared, false)),
      h(shared ? 'h2' : 'h1', {}, 'Every listing, checked against its own page'),
      h('p', { class: 'lead' }, 'A check reads each organization\u2019s page and looks for the phone number and address we show. ' + (places.length - bad.length) + ' of ' + places.length + ' matched on ' + about.checked + '. The other ' + bad.length + ' need a person to look.'),
      h('div', { class: 'field' }, h('label', { for: 'by' }, 'Show partners that help with'), pick),
      h('p', { style: 'margin-top:1rem' }, 'Try it: pause a partner that is full, then go back to My next steps. The route sends people to the next best door. Your change stays in this browser.'),
      h('div', { class: 'tbl' }, h('table', {}, h('caption', {}, 'Partner directory, ' + places.length + ' listings'), h('thead', {}, h('tr', {}, ['Organization', 'Helps with', 'Last check', 'Taking people?'].map(t => h('th', { scope: 'col' }, t)))), body)));
  }

  /* ---------- employers ---------- */
  function employers() {
    const all = [...E.jobs].sort((a, b) => title(a).localeCompare(title(b))), box = h('div'), sel = h('select', { id: 'job-pick', onchange: () => show() }, all.map(j => h('option', { value: j.code, selected: j.code === '49-9021' }, title(j))));
    const show = () => {
      const j = E.byCode.get(sel.value), from = E.feeders(j), learn = programs.filter(p => p.codes.includes(j.code));
      put(box, h('div', { class: 'two' }, h('div', {}, h('p', { class: 'big' }, j.yearly ? '$' + count(Math.round(j.pay * 2080)) : money(j.pay)), h('p', {}, (j.yearly ? 'a year' : 'an hour') + ', the middle for this job in the Charlotte area. All jobs together: ' + money(E.middle) + ' an hour.'), h('p', { style: 'margin-top:1rem' }, about.what[j.code]), h('p', { class: 'fine', style: 'margin-top:.6rem' }, 'About ' + count(j.count) + ' of these jobs in the area. Most common schooling: ' + N.LEVEL[E.level(j)].toLowerCase() + '.')),
        h('div', {}, h('h2', {}, 'Who teaches it here'), learn.length ? h('ul', { class: 'also' }, learn.map(p => h('li', {}, out(p.url, 'Central Piedmont: ' + p.name), p.time && ', ' + p.time))) : h('p', { class: 'lead' }, 'We have not matched a local program to this job yet.'), h('p', { style: 'margin-top:1rem' }, 'Hiring help costs employers nothing at ', out('https://www.charlotteworks.com/', 'Charlotte Works'), '. Business advice: ', out('https://sbtdc.org/locations/charlotte', 'SBTDC at UNC Charlotte'), '.'))),
        h('section', { class: 'block' }, h('h2', {}, 'Where to look for people'), h('p', { class: 'lead' }, 'These workers earn less today and already use many of the skills that set this job apart.'), from.length ? h('div', { class: 'tbl' }, h('table', {}, h('caption', {}, 'Jobs whose skills carry over to ' + title(j).toLowerCase()), h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'People working as'), h('th', { scope: 'col', class: 'num' }, 'Skills they have'), h('th', { scope: 'col', class: 'num' }, 'Middle pay now'), h('th', { scope: 'col', class: 'num' }, 'In the area'))), h('tbody', {}, from.map(x => h('tr', {}, h('td', {}, title(x.job)), h('td', { class: 'num' }, x.skill.have.length + ' of ' + x.skill.of), h('td', { class: 'num' }, money(x.job.pay)), h('td', { class: 'num' }, count(x.job.count))))))) : h('p', { style: 'margin-top:1rem' }, 'No lower-paid job here shares enough of its skills.')));
    };
    put($('employers-in'), h('h1', {}, 'What a job pays here, and who could do it'), h('p', { class: 'lead' }, 'Real wages for the Charlotte metro area, May 2025, joined with the skills each job uses.'), h('div', { class: 'field' }, h('label', { for: 'job-pick' }, 'Choose a job'), sel), box); show();
  }

  /* ---------- leaders: made-up visits, run through the real engine and the real directory ---------- */
  function leaders() {
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const mix = { work: 62, training: 34, bills: 27, childcare: 21, transport: 24, food: 17, housing: 14, diploma: 11, clothes: 8, record: 10, computer: 9, english: 8, mental: 9, health: 8, benefits: 9, disability: 7, money: 8, veteran: 5, legal: 5, immigration: 5, business: 4 };
    const visits = Array.from({ length: 1000 }, () => ({ age: rnd() < 0.31 ? 21 : 38, needs: Object.keys(mix).filter(c => rnd() * 100 < mix[c]) })).filter(v => v.needs.length);
    const who = h('select', { id: 'who', onchange: () => show() }, [['', 'Everyone'], ['21', 'Ages 16 to 24'], ['38', 'Ages 25 and up']].map(([v, t]) => h('option', { value: v }, t))), box = h('div');
    const show = () => {
      const list = visits.filter(v => !who.value || v.age === +who.value), sum = {}, gap = {};
      for (const v of list) { const r = E.route(v.needs, { age: v.age }, paused); for (const c of v.needs) sum[c] = (sum[c] || 0) + 1; for (const c of r.unmet) gap[c] = (gap[c] || 0) + 1; }
      const order = Object.keys(sum).sort((a, b) => sum[b] - sum[a]), top = sum[order[0]], thin = Object.keys(NEED).filter(c => !['work', 'training', 'youth'].includes(c)).map(c => [c, places.filter(p => p.needs.includes(c) && !paused[p.id])]).filter(([, p]) => p.length < 2);
      put(box, h('ul', { class: 'bars' }, order.map(c => { const n = sum[c], g = gap[c] || 0, small = n < 11; return h('li', {}, h('span', {}, NEED[c]), h('span', { class: 'b' }, small ? 'Fewer than 11, hidden' : [h('i', { style: 'width:' + (n - g) / top * 70 + '%' }), g > 0 && h('i', { style: 'width:' + g / top * 70 + '%' }), h('span', {}, n, g > 0 && h('span', { class: 'look' }, ' \u00b7 ' + g + ' with no open partner'))])); })),
        h('section', { class: 'block' }, h('h2', {}, 'Topics that rest on one partner'), h('p', { class: 'lead' }, 'This part is not made up. It reads the ' + places.length + ' listings in this demonstration; the full service would read your partner list. If the one door closes, people have nowhere else to go.'), h('ul', { class: 'also' }, thin.map(([c, p]) => h('li', {}, h('strong', {}, NEED[c]), ': ', p.length ? p[0].name : h('span', { class: 'look' }, 'nobody open now'))))));
    };
    put($('leaders-in'), h('h1', {}, 'What people ask for, and where help runs out'), h('p', { class: 'made' }, 'Sample: ' + visits.length + ' made-up visits'), h('p', { class: 'lead' }, 'Real visits would be counted by topic only, with no names and no messages. Any group under 11 people is hidden. Pause a partner in the directory and this page shows who loses out.'), h('div', { class: 'field' }, h('label', { for: 'who' }, 'Show'), who), box); show();
  }

  /* ---------- how it works ---------- */
  function how() {
    const n = h('input', { id: 'visits', type: 'text', inputmode: 'numeric', value: '1,000', size: 9 }), cost = h('p', { class: 'big' }), line = h('p', {}), t = about.test;
    const sum = () => { const v = Math.min(1e7, +n.value.replace(/\D/g, '') || 0), all = v * 2, at = (i, o) => all * (1000 * i + 300 * o) / 1e6, cash = x => x < 0.01 ? 'under 1 cent' : '$' + (x < 1000 ? x.toFixed(2) : count(Math.round(x))); cost.textContent = cash(at(4.4, 22)); line.textContent = 'a month for a second reading of all ' + count(all) + ' messages, with the model that passed our test. A smaller model would cost ' + cash(at(0.11, 0.55)) + ', if it passes the same test.'; };
    n.addEventListener('input', sum); sum();
    const step = (a, ...b) => h('li', {}, h('h2', {}, a), b.map(x => h('p', {}, x)));
    put($('how-in'), h('h1', {}, 'Four layers, cheapest first'), h('p', { class: 'lead' }, 'Rules and public data do the work. Paid AI has one job, reading each message a second time, and it never writes to the visitor.'),
      h('ol', { class: 'flow' }, step('Safety first', 'Thoughts of suicide, violence and medical emergencies are looked for before anything else. The person sees a phone number, not a questionnaire. No reader catches every one, so the numbers also stay in sight the whole time.'), step('Rules and public data', 'Plain rules find the needs. Career steps are arithmetic on wages, skills, schooling and job counts. The same input always gives the same answer, and every step says why.'), step('A small language model on the device', 'It covers wording the rules miss. It is ' + about.size + ' to load, runs in the browser, and answers in a few milliseconds.'), step('A larger model as second reader', 'This demonstration calls no outside model; when it is unsure it asks for a few more words. In the full service a larger model reads every message once more, with names, numbers and addresses removed first. It only sorts: it can add a need or raise an alarm. Everything a visitor reads is fixed text that a person approves.')),
      h('div', { class: 'two' }, h('section', {}, h('h2', {}, 'Your visit so far'), h('p', { class: 'lead' }, seen.messages ? seen.messages + (seen.messages > 1 ? ' messages. ' : ' message. ') + seen.rules + ' settled by rules, ' + seen.model + ' with help from the small model, ' + seen.unclear + ' unclear. ' + (seen.ms / seen.messages).toFixed(1) + ' ms each. Paid AI: 0 tokens.' : 'You have not written anything yet.'),
        null),
        h('section', {}, h('h2', {}, 'What paid AI would cost'), h('div', { class: 'field' }, h('label', { for: 'visits' }, 'Visits a month'), n), h('div', { style: 'margin-top:1rem' }, cost), line, h('p', { class: 'fine', style: 'margin-top:.6rem' }, 'Two messages a visit, 1,000 tokens in and 300 out for each. List prices per million tokens in December 2026: Claude Opus 5.6, $4 in and $20 out; Claude Haiku 5.5, $0.10 and $0.50. We add 10 percent, the price of keeping the reading in the United States. Another maker\u2019s model can take its place.'))),
      h('section', { class: 'block' }, h('h2', {}, 'How well it reads'), h('p', { class: 'lead' }, 'On ' + t.date + ' we ran ' + t.messages + ' made-up messages it had never seen. An AI tool that did not know our rules wrote them, many to be hard. They held ' + t.needs + ' needs and ' + t.danger + ' emergencies.'), h('div', { class: 'tbl' }, h('table', {}, h('caption', {}, 'First run on new messages'), h('thead', {}, h('tr', {}, ['Reader', 'Needs found', 'Named right', 'Emergencies caught', 'False alarms'].map((x, i) => h('th', { scope: 'col', class: i ? 'num' : false }, x)))), h('tbody', {}, t.rows.map(r => h('tr', {}, r.map((x, i) => i ? h('td', { class: 'num' }, x + (i === 1 ? ' of ' + t.needs : i === 3 ? ' of ' + t.danger : '')) : h('th', { scope: 'row' }, x))))))), h('p', { style: 'margin-top:1rem' }, 'That is why the full service has a second reader. The larger model was Claude Opus 5.6, and it read all ' + t.messages + ' in one sitting; before launch it takes a new test, one message at a time. We have since fixed what this page missed. That fix also needs new messages to prove itself, because passing an old test proves little.')),
      h('section', { class: 'block' }, h('h2', {}, 'Where the data comes from'), h('ul', { class: 'src' }, about.sources.map(([a, u, b]) => h('li', {}, out(u, a), '. ' + b)))));
  }

  /* ---------- views ---------- */
  function go() {
    const hash = location.hash.slice(1) || 'seek'; let view = hash, shared = null;
    if (hash.startsWith('plan=')) { view = 'partners'; try { const d = JSON.parse(atob(hash.slice(5).replace(/-/g, '+').replace(/_/g, '/'))); const f = {}; if (E.byCode.has(d.f.past)) f.past = d.f.past; if (E.byCode.has(d.f.want)) f.want = d.f.want; if (+d.f.pay > 0 && +d.f.pay < 200) f.pay = +d.f.pay; if (about.school[d.f.school]) f.school = d.f.school; if (d.f.light) f.light = 'x'; shared = { ...fresh(), needs: new Map(d.n.filter(c => NEED[c]).map(c => [c, { code: c }])), facts: f }; } catch { shared = null; } }
    if (!['seek', 'partners', 'employers', 'leaders', 'how'].includes(view)) view = 'seek';
    for (const v of ['seek', 'partners', 'employers', 'leaders', 'how']) $('v-' + v).hidden = v !== view;
    document.querySelectorAll('.bar nav a').forEach(a => a.getAttribute('href') === '#' + view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    ({ partners: () => partners(shared), employers, leaders, how }[view] || (() => {}))();
    document.title = { seek: 'My next steps', partners: 'Partners', employers: 'Employers', leaders: 'Leaders', how: 'How it works' }[view] + ' | Workforce Navigator, a working demonstration';
  }
  addEventListener('hashchange', () => { go(); scrollTo(0, 0); $('main').focus({ preventScroll: true }); });
  go(); document.documentElement.dataset.ready = '1';
})();
