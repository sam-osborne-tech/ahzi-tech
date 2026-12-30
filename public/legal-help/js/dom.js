// Small tools. Text always goes in as text, never as HTML.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'value') el.value = v; else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(3).filter(k => k != null && k !== false && k !== ''));
  if (props && 'value' in props && tag === 'select') el.value = props.value;
  return el;
}
export const out = (href, text) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function goTo(el) { el.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); }
let line;
export function tell(text) { line ||= $('#say'); line.textContent = ''; setTimeout(() => { line.textContent = text; }, 60); }
