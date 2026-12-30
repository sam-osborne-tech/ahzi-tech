// Opens the view that the address names, and draws the banner of the library.
import { $, $$, live, drawBanner } from './shared.js';
import { startSearch, openSearch, openItem } from './search.js';

const NAME = 'Wild Plum Regional Library, a Demonstration by Ahzi';
const TITLES = { search: 'Search', banner: 'One Banner, Three Sites', editor: 'Edit the Front Page' };
const started = {};
let first = true;

const heading = () => $$('main > .view:not([hidden]) h1').find(e => e.offsetParent);   // the front page has two, one of them hidden
const drawLibrary = () => $('#lib').replaceChildren(...drawBanner(live.banner, 'library'));

async function start(view) {                                  // views two and three are loaded when they are opened
  if (view === 'banner') await (await import('./banner.js')).startBanner(drawLibrary);
  if (view === 'editor') await (await import('./editor.js')).startEditor();
}

async function route() {
  const [path, query = ''] = location.hash.slice(1).split('?');
  const [name, id] = path.split('/'), params = new URLSearchParams(query);
  const view = name in TITLES ? name : name ? 'item' : 'search', before = $('main > .view:not([hidden])').id;
  let kept = false;
  try {
    if (view === 'item') await openItem(name, id, params);
    else if (view !== 'search') await (started[view] ||= start(view));
  } catch {
    $(`#view-${view}`).innerHTML = '<div class="intro"><h1 tabindex="-1">Not Loaded</h1><p class="lead">The data of this demonstration did not load. Please reload the page.</p></div>';
  }
  for (const v of $$('main > .view')) v.hidden = v.id !== `view-${view}`;
  $('#lib').hidden = view === 'banner' || view === 'editor';
  $('#lib nav ul').classList.remove('open');
  $('#lib .menu').setAttribute('aria-expanded', 'false');
  for (const a of $$('.frame nav a')) {
    if (a.hash === `#${view === 'item' ? 'search' : view}`) a.setAttribute('aria-current', view === 'item' ? 'true' : 'page');
    else a.removeAttribute('aria-current');
  }
  if (view === 'search') kept = openSearch(params);
  const h1 = heading(), words = view === 'search' && params.get('q');
  document.title = `${words ? `${words}, ` : ''}${view === 'item' ? h1.textContent : TITLES[view]} | ${NAME}`;
  if (!first && !kept && !(view === 'search' && before === 'view-search')) {
    scrollTo(0, 0);
    h1.focus({ preventScroll: true });
  }
  first = false;
}

function weigh() {
  const all = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')];
  const kb = Math.round(all.reduce((n, e) => n + (e.decodedBodySize || 0), 0) / 1000);
  const here = all.every(e => new URL(e.name).origin === location.origin);
  if (kb && here) $('#weight').textContent = `So far this page has loaded ${kb} KB in ${all.length} files, all from this address.`;
}

$('.skip').addEventListener('click', e => {
  e.preventDefault();
  heading().focus();
});
drawLibrary();
addEventListener('hashchange', route);
startSearch().then(route, route).then(() => setTimeout(weigh, 600));
addEventListener('hashchange', () => setTimeout(weigh, 1200));
