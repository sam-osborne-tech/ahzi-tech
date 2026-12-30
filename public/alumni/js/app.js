import { rows } from './clean.js';
import { model, state } from './people.js';
import { el, say } from './dom.js';
import { listsView } from './lists.js';
import { matchesView } from './matches.js';
import { enrichView } from './enrich.js';
import { clearFilters, dashboardView } from './dashboard.js';
import { entryView } from './entry.js';
import { showRecord } from './record.js';

const views = { lists: listsView, matches: matchesView, enrichment: enrichView, dashboard: dashboardView, entry: entryView };
const main = document.getElementById('main');
let shown = '';

function masthead() {
  const { people, waiting, sure } = model();
  const joined = [...state.decisions.values()].filter((answer) => answer === 'same').length;
  document.getElementById('tally').textContent = `Four lists hold ${rows.length} rows. They are ${people.length} people${waiting.length ? ` so far, and ${say(waiting.length, 'pair waits', 'pairs wait')} for a yes or a no.` : '. No pair waits any more.'}`;
  const band = document.getElementById('band');
  const parts = [['people', people.length, 'people'], ['rule', sure.length, 'rows joined by a rule'], ['hand', joined, 'joined by you']].filter(([, count]) => count);
  band.setAttribute('aria-label', parts.map(([, count, text]) => `${count} ${text}`).join(', '));
  band.replaceChildren(...parts.map(([kind, count, text]) => el('span', { class: kind, style: { '--part': count } }, el('b', {}, String(count)), kind === 'hand' ? '' : ` ${text}`)));
}

function draw(focus) {
  const name = views[location.hash.slice(1)] ? location.hash.slice(1) : 'lists';
  const before = document.activeElement?.dataset?.focus;
  const [x, y] = [window.scrollX, window.scrollY];
  main.replaceChildren(...views[name](draw, showRecord).filter(Boolean));
  document.querySelectorAll('#tabs a').forEach((link) => {
    if (link.hash === `#${name}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  // On a phone the tabs and the queue scroll sideways. The current one comes into view.
  for (const row of [document.getElementById('tabs'), main.querySelector('.queue ul')].filter(Boolean)) {
    const now = row.querySelector('[aria-current]');
    if (now) row.scrollLeft += now.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - now.offsetWidth) / 2;
  }
  document.getElementById('over').hidden = !(state.decisions.size || state.apart.size || state.enrich.size);
  masthead();
  if (name !== shown) {
    document.title = `${document.querySelector('#tabs [aria-current]').textContent}: A Working Example by Ahzi`;
    if (shown) {
      main.focus({ preventScroll: true });
      const top = document.getElementById('tabs').offsetTop;
      if (window.scrollY > top) window.scrollTo(0, top);
    }
    shown = name;
    return;
  }
  const target = (focus && document.getElementById(focus)) || (before && main.querySelector(`[data-focus="${CSS.escape(before)}"]`));
  target?.focus({ preventScroll: true });
  window.scrollTo(x, y);
  if (focus && target && target.getBoundingClientRect().top < document.getElementById('tabs').offsetHeight) target.scrollIntoView({ block: 'start' });
}

document.getElementById('over').addEventListener('click', () => {
  state.decisions.clear();
  state.apart.clear();
  state.enrich.clear();
  clearFilters();
  draw();
});
// The address holds the name of the page, so this link moves the focus and leaves the address alone.
document.querySelector('.skip').addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
});
window.addEventListener('hashchange', () => draw());
const dialog = document.getElementById('record');
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
draw();
