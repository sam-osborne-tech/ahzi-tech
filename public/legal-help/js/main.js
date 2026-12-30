import * as F from './find.js';
import { inbox, rules, showMatter } from './desk.js';
import { check } from './check.js';
import { t } from './text.js';
import { $, $$, goTo } from './dom.js';

let lang = 'en', view = 'find', esc = 0;
const VIEWS = { find: ['Find Your Problem', 'Buscar su problema'], inbox: ['Provider Inbox', 'Buzón de las oficinas'], rules: ['Provider Rules', 'Reglas de las oficinas'], check: ['Test Set', 'Frases de prueba'] };
const paint = { find: () => F.draw(lang), inbox, rules, check };

function bar() {
  const tongue = view === 'find' ? lang : 'en';   // the pages of the offices are in English
  document.documentElement.lang = tongue;
  document.title = `${VIEWS[view][tongue === 'es' ? 1 : 0]} | Legal Help, a Demonstration by Ahzi`;
  $$('#nav a').forEach(a => { const v = a.hash.slice(1); a.textContent = VIEWS[v][tongue === 'es' ? 1 : 0]; a.lang = tongue; if (v === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $$('#lang button').forEach(b => b.setAttribute('aria-pressed', String(b.lang === lang))); $('#lang').hidden = view !== 'find';
  $('#leave span').textContent = t('exit', tongue); $('#leave').lang = tongue;
  Object.keys(VIEWS).forEach(v => { $('#' + v).hidden = v !== view; });
}
function show(v, focus = true) { view = VIEWS[v] ? v : 'find'; bar(); paint[view](); if (focus) { scrollTo(0, 0); goTo($(`#${view} h1`)); } }
function speak(l) { lang = l; bar(); F.draw(l); }
function leave() { F.forget(); document.body.replaceChildren(); location.replace('https://www.weather.gov/'); }

F.setup({ language: speak, inbox: m => { showMatter(m); location.hash = '#inbox'; } });
$('#leave').addEventListener('click', leave);
addEventListener('keydown', e => { if (e.key !== 'Escape') { esc = 0; return; } if (Date.now() - esc < 1500) leave(); esc = Date.now(); });
$$('#lang button').forEach(b => b.addEventListener('click', () => { speak(b.lang); $(`#lang [lang=${b.lang}]`).focus(); }));
addEventListener('hashchange', () => { if (location.hash !== '#main') show(location.hash.slice(1)); });
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });   // coming back with the browser's arrow shows an empty page
window.speechSynthesis?.getVoices();   // some browsers load their voices only after the first question
show(location.hash.slice(1), false);
