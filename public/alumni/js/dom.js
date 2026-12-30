// Small helpers. Text always goes in as text, never as markup.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'style') for (const [name, setting] of Object.entries(value)) node.style.setProperty(name, setting);
    else if (key === 'value') node.value = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat(3).filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

export const say = (count, one, many) => `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`;

export const segments = (runs) => runs.map((run) => (run.on ? el('mark', {}, run.text) : run.text));

// A set of buttons of which one is pressed.
export const choice = (label, options, current, pick, className = 'switch') => el('div', { class: className, role: 'group', 'aria-label': label },
  options.map(([value, text]) => el('button', { type: 'button', 'aria-pressed': String(value === current), 'data-focus': `${label}:${value}`, onclick: () => pick(value) }, text)));
