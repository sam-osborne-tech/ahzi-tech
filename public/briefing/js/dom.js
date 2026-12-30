/* Small helpers to build the page. Text always goes in as text, never as markup. */
(function () {
  'use strict';
  const SVG = new Set(['svg', 'g', 'path', 'circle', 'rect', 'line', 'text']);

  function add(el, kids) {
    for (const kid of kids) {
      if (Array.isArray(kid)) add(el, kid);
      else if (kid || kid === 0) el.append(kid);
    }
    return el;
  }

  function h(tag, props, ...kids) {
    const el = SVG.has(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
    for (const [key, value] of Object.entries(props || {})) {
      if (value === undefined || value === null || value === false) continue;
      if (typeof value === 'function') el.addEventListener(key.slice(2), value);
      else if (key === 'cls') el.setAttribute('class', value);
      else if (key === 'value') el.value = value;
      else el.setAttribute(key, value === true ? '' : value);
    }
    return add(el, kids);
  }

  const PATHS = {
    tick: 'M3 8.5 6.5 12 13 4.5', cross: 'M4 4l8 8M12 4l-8 8', dash: 'M4 8h8', ask: 'M5.8 6a2.2 2.2 0 1 1 3 2c-.6.3-.8.7-.8 1.4M8 12v.2',
    out: 'M6 3.5H3.5v9h9V10M9 3h4v4M13 3 7.5 8.5', stop: 'M8 4.5v4.2M8 11.2v.2M8 1.8 14.5 13.5h-13z', open: 'M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11'
  };
  const icon = name => h('svg', { cls: 'icon icon-' + name, viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false' }, h('path', { d: PATHS[name] }));

  const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const inWords = n => WORDS[n] || String(n);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  /* 1 text, 2 texts */
  const many = (n, one, more) => `${n} ${n === 1 ? one : more || one + 's'}`;

  /* A link to a page outside, always in a new tab and marked as such. The mark stays on the line of the last word. */
  const outside = (url, text, props) => {
    const at = text.lastIndexOf(' ') + 1;
    return h('a', Object.assign({ href: url, target: '_blank', rel: 'noopener noreferrer' }, props), text.slice(0, at), h('span', { cls: 'keep' }, text.slice(at), icon('out')), h('span', { cls: 'sr' }, ' (opens in a new tab)'));
  };

  window.Dom = { h, icon, inWords, cap, many, outside };
})();
