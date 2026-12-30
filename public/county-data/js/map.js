// A small map without a library: the County's own base map in tiles, with our outlines and points above it.
import { GIS, h } from './lib.js';

const TILE = 256, LEAST = 8, MOST = 18, BASE = `${GIS}LACounty_Cache/LACounty_Canvas/MapServer/tile/`;
const world = (z) => TILE * 2 ** z;
const pixel = ([lon, lat], z) => [
  (lon + 180) / 360 * world(z),
  (0.5 - Math.asinh(Math.tan(lat * Math.PI / 180)) / (2 * Math.PI)) * world(z),
];
const svg = (tag, props) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, v); return e; };

export class TileMap {
  constructor(box, onPick) {
    this.box = box; this.onPick = onPick; this.z = 10; this.center = pixel([-118.25, 34.05], this.z);
    this.tiles = new Map(); this.pins = []; this.outlines = []; this.here = null;
    this.ground = h('div', { class: 'tiles' }); this.canvas = h('canvas', { 'aria-hidden': 'true' }); this.dots = []; this.lines = svg('svg', { 'aria-hidden': 'true' }); this.top = h('div', { class: 'pins' });
    this.view = h('div', { class: 'view', tabindex: '0', role: 'application', 'aria-label': 'Map. The arrow keys move it, plus and minus change its size. The list has the same places as text.' }, this.ground, this.lines, this.canvas, this.top);
    const button = (text, label, act) => h('button', { type: 'button', 'aria-label': label, onclick: act }, text);
    box.replaceChildren(this.view,
      h('div', { class: 'tools' }, button('+', 'Zoom in', () => this.zoom(1)), button('\u2212', 'Zoom out', () => this.zoom(-1)), button('Fit', 'Fit all points', () => this.fit())),
      h('p', { class: 'credit' }, 'Map: County of Los Angeles'));
    this.view.addEventListener('keydown', (event) => {
      const step = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -80], ArrowDown: [0, 80] }[event.key];
      if (step) this.move(...step);
      else if (event.key === '+' || event.key === '=') this.zoom(1);
      else if (event.key === '-') this.zoom(-1);
      else return;
      event.preventDefault();
    });
    this.view.addEventListener('pointerdown', (event) => {
      if (event.button || event.target.closest('.pin')) return;
      this.drag = [event.clientX, event.clientY]; this.view.setPointerCapture(event.pointerId);
    });
    this.view.addEventListener('pointermove', (event) => {
      if (!this.drag) return;
      this.move(this.drag[0] - event.clientX, this.drag[1] - event.clientY); this.drag = [event.clientX, event.clientY];
    });
    for (const name of ['pointerup', 'pointercancel']) this.view.addEventListener(name, () => { this.drag = null; });
    this.view.addEventListener('click', (event) => { const dot = this.dots.length && this.closest(event); if (dot) this.onPick?.(dot.id); });
    this.view.addEventListener('dblclick', (event) => {
      const r = this.view.getBoundingClientRect();
      this.move((event.clientX - r.left - r.width / 2) / 2, (event.clientY - r.top - r.height / 2) / 2); this.zoom(1);
    });
    new ResizeObserver(() => { if (this.fitted) this.fit(); else this.draw(); }).observe(this.view);
  }

  /** here: a point. pins: { id, at, label, kind }. outlines: { rings, kind }. dots: { id, at }, drawn small on one canvas. */
  show({ here = null, pins = [], outlines = [], dots = [] }) {
    this.here = here; this.dots = dots;
    this.pins = pins.map((pin) => ({ ...pin, e: h('button', { type: 'button', tabindex: '-1', 'aria-hidden': 'true', class: `pin ${pin.kind || ''}`, title: pin.title, onclick: () => this.onPick?.(pin.id) }, pin.label) }));
    this.outlines = outlines.map((one) => ({ ...one, e: svg('path', { class: one.kind || '' }) }));
    this.lines.replaceChildren(...this.outlines.map((one) => one.e));
    this.mark = here && h('span', { class: 'here' });
    this.top.replaceChildren(...this.pins.map((pin) => pin.e).reverse(), ...(this.mark ? [this.mark] : []));
    this.fit();
  }

  /** Chooses the closest view that holds every point. */
  fit() {
    const at = [...(this.here ? [this.here] : []), ...this.pins.map((pin) => pin.at), ...this.dots.map((dot) => dot.at), ...this.outlines.filter((one) => one.fit).flatMap((one) => one.rings.flat())];
    const { clientWidth: w, clientHeight: t } = this.view;
    if (!at.length || !w) return this.draw();
    for (this.z = 17; ; this.z--) {
      const p = at.map((one) => pixel(one, this.z)), x = p.map((one) => one[0]), y = p.map((one) => one[1]);
      const [a, b, c, d] = [x.reduce((m, v) => Math.min(m, v)), x.reduce((m, v) => Math.max(m, v)), y.reduce((m, v) => Math.min(m, v)), y.reduce((m, v) => Math.max(m, v))];
      this.center = [(a + b) / 2, (c + d) / 2];
      if ((b - a < w - 80 && d - c < t - 90) || this.z === LEAST) break;
    }
    this.fitted = true; this.draw();
  }

  look(at) { this.center = pixel(at, this.z); this.fitted = false; this.draw(); }
  move(x, y) { this.center = [this.center[0] + x, this.center[1] + y]; this.fitted = false; this.draw(); }
  zoom(step) {
    const z = Math.max(LEAST, Math.min(MOST, this.z + step)); if (z === this.z) return;
    this.center = this.center.map((v) => v * 2 ** (z - this.z)); this.z = z; this.fitted = false; this.draw();
  }
  pick(id) { this.chosen = id; for (const pin of this.pins) pin.e.classList.toggle('on', pin.id === id); if (this.dots.length) this.draw(); }

  /** The dot closest to a click, if there is one within reach. */
  closest(event) {
    const r = this.view.getBoundingClientRect(), x = event.clientX - r.left, y = event.clientY - r.top;
    const found = this.dots.map((dot) => { const [a, b] = this.spot(dot.at); return { dot, far: Math.hypot(a - x, b - y) }; }).reduce((m, one) => (one.far < m.far ? one : m), { far: 14 });
    return found.dot;
  }
  spot(at) { const p = pixel(at, this.z); return [p[0] - this.center[0] + this.view.clientWidth / 2, p[1] - this.center[1] + this.view.clientHeight / 2]; }

  draw() {
    const { clientWidth: w, clientHeight: t } = this.view, left = this.center[0] - w / 2, top = this.center[1] - t / 2;
    const need = new Set(), last = 2 ** this.z - 1;
    for (let x = Math.floor(left / TILE); x <= Math.min(last, Math.floor((left + w) / TILE)); x++) {
      for (let y = Math.floor(top / TILE); y <= Math.min(last, Math.floor((top + t) / TILE)); y++) {
        const key = `${this.z}/${y}/${x}`; need.add(key);
        if (!this.tiles.has(key)) {
          const tile = h('img', { alt: '', width: TILE, height: TILE, draggable: 'false', onload: () => tile.classList.add('in'), onerror: () => tile.remove() });
          tile.src = BASE + key; this.tiles.set(key, tile); this.ground.append(tile);
        }
        this.tiles.get(key).style.translate = `${Math.round(x * TILE - left)}px ${Math.round(y * TILE - top)}px`;
      }
    }
    for (const [key, tile] of this.tiles) if (!need.has(key)) { tile.remove(); this.tiles.delete(key); }
    const spot = (at) => this.spot(at);
    for (const pin of this.pins) { const [x, y] = spot(pin.at); pin.e.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; }
    if (this.mark) { const [x, y] = spot(this.here); this.mark.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; }
    this.drawDots(w, t);
    for (const one of this.outlines) one.e.setAttribute('d', one.rings.map((ring) => `M${ring.map((at) => spot(at).map((v) => v.toFixed(1)).join()).join('L')}Z`).join(''));
  }
  drawDots(w, t) {
    const sharp = devicePixelRatio || 1, c = this.canvas.getContext('2d');
    this.canvas.width = this.dots.length ? w * sharp : 0; this.canvas.height = this.dots.length ? t * sharp : 0;
    if (!this.dots.length) return;
    const style = getComputedStyle(this.box), size = Math.max(4, Math.min(8, this.z - 10));
    c.scale(sharp, sharp); c.lineWidth = 1.5; c.strokeStyle = style.getPropertyValue('--ink'); c.fillStyle = style.getPropertyValue('--poppy');
    const circle = (dot, r) => { const [x, y] = this.spot(dot.at); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); };
    for (const dot of this.dots) circle(dot, size);
    const on = this.dots.find((dot) => dot.id === this.chosen);
    if (on) { c.fillStyle = '#fff'; c.lineWidth = 4; circle(on, size + 4); }
  }
}
