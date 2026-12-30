// The frame: which screen is shown, the row of seats, and what happens on a click.
import { $, say } from './js/kit.js';
import * as store from './js/store.js';
import { header, footer, sheet } from './js/frame.js';
import { look } from './js/paper.js';
import home from './js/home.js';
import applicant from './js/applicant.js';
import manager from './js/manager.js';
import reviewer from './js/reviewer.js';
import approver from './js/approver.js';
import recipient from './js/recipient.js';
import finance from './js/finance.js';
import admin from './js/admin.js';
import board from './js/board.js';
import history from './js/history.js';

const screens = { '': home, applicant, manager, reviewer, approver, recipient, finance, admin, board, history };
const main = $('#main'), top = $('#top'), end = $('#end'), dialog = $('#sheet');
let here = null;

const where = () => { const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?'); const args = path.split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } }); return { seat: args[0] || '', args: args.slice(1).filter(Boolean), query: Object.fromEntries(new URLSearchParams(query)), key: path }; };

/* Changes only what is different, so the keyboard stays where it is and lights can fade in */
const like = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.id || '') === (b.id || '');
function morph(a, b) {
  if (a.nodeType === 3 || a.nodeType === 8) { if (a.data !== b.data) a.data = b.data; return; }
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  children(a, b);
  if (a.nodeName === 'INPUT') { if (/^(radio|checkbox)$/.test(a.type)) a.checked = b.checked; else if (a.type !== 'file' && a !== document.activeElement && a.value !== b.value) a.value = b.value; }
  else if ((a.nodeName === 'TEXTAREA' || a.nodeName === 'SELECT') && a !== document.activeElement && a.value !== b.value) a.value = b.value;
}
function children(a, b) {
  let x = a.firstChild, y = b.firstChild;
  while (y) {
    const next = y.nextSibling;
    if (!x) a.append(y);
    else if (like(x, y)) { morph(x, y); x = x.nextSibling; }
    else {
      let m = null; if (y.id) for (let s = x; s; s = s.nextSibling) if (s.id === y.id && like(s, y)) { m = s; break; }
      if (m) { while (x !== m) { const n = x.nextSibling; x.remove(); x = n; } morph(x, y); x = x.nextSibling; }
      else a.insertBefore(y, x);
    }
    y = next;
  }
  while (x) { const n = x.nextSibling; x.remove(); x = n; }
}
// Record numbers such as A-2064 never break at the end of a line
const whole = s => s.replace(/<(textarea|pre|option)\b[\s\S]*?<\/\1>|<[^>]*>|\b[A-Z]{1,2}-\d{3,6}\b/g, m => m[0] === '<' ? m : `<span class="nb">${m}</span>`);
const parse = html => { const t = document.createElement('template'); t.innerHTML = whole(String(html)); return document.importNode(t.content, true); };

function focusOn(sel) {
  const e = typeof sel === 'string' ? $(sel, main) || $(sel) : sel; if (!e) return;
  if (!e.matches('a[href],button,input,select,textarea,[tabindex]')) e.tabIndex = -1;
  e.focus({ preventScroll: true });
  const box = (e.closest('[data-into]') || e).getBoundingClientRect(), roof = top.offsetHeight * (getComputedStyle(top).position === 'sticky' ? 1 : 0) + 24;
  if (box.top < roof || box.bottom > innerHeight - 24) scrollBy({ top: box.top - Math.max(roof, Math.min(innerHeight * 0.22, 200)), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}

export function paint({ focus, fresh } = {}) {
  const at = where(), screen = screens[at.seat] || screens[''], view = screen.view(at);
  document.title = (view.title ? view.title + ', ' : '') + 'Housing Grants, a Demonstration by Ahzi';
  document.body.dataset.tone = view.tone || 'white';
  const moved = !here || here.key !== at.key; here = at;
  if (moved || fresh) main.replaceChildren(parse(view.html)); else children(main, parse(view.html));
  children(top, parse(header(at))); children(end, parse(footer()));
  if (screen.after) screen.after(main, at, moved);
  if (moved) { scrollTo(0, 0); if (focus !== false) { const t = $('h1', main); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } } }
  else if (focus) focusOn(focus);
}

// Safari does not focus a button on a click. The dialog gives the focus back to the button that opened it, so the button gets it first.
const unfold = (html, el) => { dialog.replaceChildren(parse(html)); if (dialog.open) ($('[autofocus]', dialog) || $('button', dialog)).focus(); else { el.focus({ preventScroll: true }); dialog.showModal(); } dialog.scrollTop = 0; };

async function act(name, el, e) {
  const [what, ...rest] = name.split(':');
  if (what === 'menu') { unfold(sheet(here), el); return; }
  if (what === 'look') { unfold(look(rest), el); return; }
  if (what === 'close') { dialog.close(); return; }
  if (what === 'askover') { unfold(sheet(here, true), el); return; }
  if (what === 'startover') { dialog.close(); store.startOver(); if (location.hash.replace(/^#\/?/, '')) location.hash = '#/'; else paint({ fresh: true }); say('Everything is back to the first day.'); return; }
  const screen = screens[here.seat] || screens[''], fn = screen.on && screen.on[what]; if (!fn) return;
  const r = (await fn({ el, e, at: here, rest })) || {};
  if (r.skip) return;
  store.save();
  if (r.go && '#/' + here.key !== r.go) { if (r.say) say(r.say); location.hash = r.go; return; }
  paint({ focus: r.focus }); if (r.say) say(r.say);
}
addEventListener('click', e => { const el = e.target.closest('[data-do]'); if (!el || el.nodeName === 'FORM') return; if (el.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; } if (el.nodeName !== 'A') e.preventDefault(); act(el.dataset.do, el, e); });
addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.do) act(e.target.dataset.do, e.target, e); });
for (const kind of ['input', 'change']) addEventListener(kind, e => { const el = e.target.closest('[data-' + (kind === 'input' ? 'in' : 'pick') + ']'); if (el) act(el.dataset[kind === 'input' ? 'in' : 'pick'], el, e); });
dialog.addEventListener('click', e => { if (e.target === dialog || e.target.closest('a')) dialog.close(); });
addEventListener('hashchange', () => paint());
// The way past the row of seats must not count as a new address
$('.skip').addEventListener('click', e => { e.preventDefault(); scrollTo(0, 0); main.focus({ preventScroll: true }); });

store.load().then(() => { store.follow(() => paint()); paint({ focus: false }); document.body.classList.add('ready'); }, () => {
  main.innerHTML = '<div class="band butter"><h1>One Moment, Please</h1><p class="lead">The example data did not load. Please try the page again in a minute.</p></div>';
});
