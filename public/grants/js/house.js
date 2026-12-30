// Every program is a house. A lit window is an open application.
import { h, safe } from './kit.js';

const DAY = { walls: ['#123f33', '#1b5142', '#0d3227', '#24604e'], trim: ['#0b2a21', '#123f33', '#1b5142', '#174838'], dark: '#4a8672', lit: '#ffcf4d', soft: '#8db8a5', door: '#ffcf4d' };
const NIGHT = { walls: ['#2a6b58', '#347865', '#23604f', '#3d8470'], trim: ['#1c5242', '#255f4e', '#184a3b', '#2c6a57'], dark: '#164737', lit: '#ffe59a', soft: '#5d9c87', door: '#ffe59a' };

const box = (x, y, w, t) => `M${x} ${y}h${w}v${t}h${-w}z`;
const poly = pts => 'M' + pts.map(p => p.join(' ')).join('L') + 'z';

function plan(kind, floors) {
  // returns width, height, wall path, trim path, soft path, windows [x,y,w,h] and door, with y counted from the top
  const wins = []; let W, H, wall = '', trim = '', soft = '', door;
  if (kind === 'decker') {
    W = 104; const F = 36, B = floors * F + 8; H = B + 14; const top = 14, x = 8;
    wall = box(x, top, 88, B); trim = box(3, top - 7, 98, 8) + box(9, top - 13, 86, 4);
    for (let f = 0; f < floors; f++) {
      const y = top + 8 + f * F;
      soft += box(56, y, 36, F - 9); trim += box(54, y + F - 9, 40, 4) + box(56, y, 3, F - 9) + box(89, y, 3, F - 9);
      for (let i = 0; i < 6; i++) trim += box(61 + i * 5, y + F - 20, 1.6, 11);
      wins.push([15, y + 1, 12, 20], [33, y + 1, 12, 20], [70, y + 2, 11, 12]);
    }
    door = [31, H - 25, 14, 25]; wins.splice((floors - 1) * 3 + 1, 1);
  }
  if (kind === 'block') {
    W = 112; const F = 27, B = floors * F + 34; H = B + 12; const top = 12;
    wall = box(6, top, 100, B) + box(82, 0, 10, 14); trim = box(2, top - 3, 108, 6) + box(6, H - 33, 100, 3);
    for (let f = 0; f < floors; f++) for (let c = 0; c < 4; c++) wins.push([14 + c * 23.5, top + 11 + f * F, 13, 16]);
    soft = box(38, H - 30, 36, 5); door = [48, H - 23, 16, 23]; trim += box(14, H - 23, 20, 13) + box(78, H - 23, 20, 13);
  }
  if (kind === 'hall') {
    W = 136; const F = 34, B = floors * F + 14; H = B + 66; const top = 66;
    wall = box(8, top, 120, B) + poly([[36, top], [68, top - 20], [100, top]]) + box(56, top - 40, 24, 24) + poly([[54, top - 40], [68, 8], [82, top - 40]]) + box(67, 0, 2, 12);
    trim = box(3, top - 2, 130, 5) + box(53, top - 42, 30, 3); soft = `M68 ${top - 34}a7 7 0 1 0 .01 0z`;
    for (let f = 0; f < floors; f++) for (let c = 0; c < 6; c++) if (!(f === floors - 1 && (c === 2 || c === 3))) wins.push([17 + c * 18.2, top + 11 + f * F, 10.5, 21]);
    door = [58, H - 29, 20, 29]; trim += box(50, H - 34, 36, 4) + box(51, H - 30, 4, 30) + box(81, H - 30, 4, 30);
  }
  if (kind === 'tower') {
    W = 90; const F = 21, B = floors * F + 34; H = B + 12; const top = 12;
    wall = box(5, top, 80, B) + box(50, 0, 22, 14); trim = box(5, top, 80, 4);
    for (let f = 0; f < floors; f++) for (let c = 0; c < 3; c++) wins.push([12 + c * 23.5, top + 10 + f * F, 19, 12]);
    door = [36, H - 21, 18, 21]; soft = box(12, H - 21, 18, 13) + box(60, H - 21, 18, 13);
  }
  if (kind === 'cape') {
    W = 112; const B = floors * 32 + 6; H = B + 46; const top = 46;
    wall = box(12, top, 88, B) + poly([[3, top + 2], [24, 9], [88, 9], [109, top + 2]]) + box(76, 0, 11, 16); trim = poly([[3, top + 3], [24, 9], [88, 9], [109, top + 3], [109, top - 1], [90, 14], [22, 14], [3, top - 1]]);
    soft = ''; for (const x of [32, 66]) { wall += ''; trim += poly([[x - 4, 27], [x + 7, 15], [x + 18, 27]]); wins.push([x + 1, 27, 12, 15]); }
    for (let f = 0; f < floors; f++) for (let c = 0; c < 4; c++) if (!(f === floors - 1 && (c === 1 || c === 2))) wins.push([19 + c * 21, top + 8 + f * 32, 12, 17]);
    door = [48, H - 26, 15, 26];
  }
  if (kind === 'gable') {
    W = 94; const F = 31, B = floors * F + 8; H = B + 42; const top = 42;
    wall = box(9, top, 76, B) + poly([[9, top], [47, 4], [85, top]]) + box(68, 6, 9, 22); trim = poly([[2, top + 2], [47, -2], [92, top + 2], [86, top + 4], [47, 7], [8, top + 4]]);
    wins.push([41, 21, 12, 15]);
    for (let f = 0; f < floors; f++) for (let c = 0; c < 3; c++) if (!(f === floors - 1 && c === 2)) wins.push([17 + c * 23, top + 9 + f * F, 13, 18]);
    door = [62, H - 26, 15, 26]; trim += box(56, H - 32, 28, 4); soft = '';
  }
  if (kind === 'shop') {
    W = 116; const F = 29, B = floors * F + 42; H = B + 9; const top = 9;
    wall = box(6, top, 104, B); trim = box(2, top - 6, 112, 8);
    for (let f = 0; f < floors; f++) for (let c = 0; c < 4; c++) wins.push([15 + c * 24.5, top + 10 + f * F, 13, 17]);
    for (let i = 0; i < 8; i++) (i % 2 ? (soft += box(10 + i * 12, H - 40, 12, 10)) : (trim += box(10 + i * 12, H - 40, 12, 10)));
    soft += box(14, H - 25, 46, 18); door = [74, H - 27, 17, 27];
  }
  if (kind === 'mill') {
    W = 168; const F = 31, B = floors * F + 12; H = B + 58; const top = 58;
    wall = box(6, top, 134, B) + poly([[6, top], [6, top - 9], [73, top - 20], [140, top - 9], [140, top]]) + poly([[147, H], [149, 6], [160, 6], [163, H]]);
    trim = box(146, 2, 17, 7) + box(2, top - 1, 142, 4);
    for (let f = 0; f < floors; f++) for (let c = 0; c < 6; c++) if (!(f === floors - 1 && c === 5)) wins.push([14 + c * 21, top + 9 + f * F, 13, 20]);
    door = [117, H - 27, 16, 27]; soft = '';
  }
  return { W, H, wall, trim, soft, wins, door };
}

// The order in which windows light up: spread over the house, always the same
const spread = n => { const step = [7, 5, 11, 3, 13].find(s => n % s) || 1; return Array.from({ length: n }, (_, k) => (k * step + 2) % n); };

export function drawing({ house = 'decker', floors = 3 } = {}, lit = 0, tone = 0, { night = false, open = true, grow = false } = {}) {
  const c = night ? NIGHT : DAY, p = plan(house, floors), t = tone % 4, on = new Set(spread(p.wins.length).slice(0, lit));
  const g = p.wins.map((w, i) => `<rect class="win" x="${w[0]}" y="${w[1]}" width="${w[2]}" height="${w[3]}" fill="${on.has(i) ? c.lit : c.dark}"/>`).join('');
  const [x, y, w, t2] = p.door;
  return { w: p.W, h: p.H, svg: safe(`<svg viewBox="0 0 ${p.W} ${p.H}" width="${p.W}" height="${p.H}" aria-hidden="true" focusable="false"${grow ? ' class="grow"' : ''}><path fill="${c.walls[t]}" d="${p.wall}"/>${p.soft ? `<path fill="${c.soft}" d="${p.soft}"/>` : ''}<path fill="${c.trim[t]}" d="${p.trim}"/>${g}<path fill="${open ? c.door : c.dark}" d="${box(x, y, w, t2)}"/></svg>`) };
}

export function scaffold(night) {
  const c = night ? '#b9d1c5' : '#123f33'; let d = '';
  for (const x of [8, 38, 68, 98]) d += box(x, 6, 3, 118);
  for (const y of [28, 62, 96]) d += box(2, y, 105, 4);
  d += poly([[11, 96], [38, 66], [41, 66], [14, 96]]) + poly([[71, 62], [98, 32], [101, 32], [74, 62]]);
  return { w: 109, h: 124, svg: safe(`<svg viewBox="0 0 109 124" width="109" height="124" aria-hidden="true" focusable="false"><path fill="${c}" d="${d}"/></svg>`) };
}

// The house of one application: a window for every finished part, the door for the end
export function progress(total, done, all) {
  const cols = 3, cells = total + 1, rows = Math.ceil(cells / cols), F = 40, W = 150, H = rows * F + 62, c = DAY; let s = '', n = 0;
  s += `<path fill="${c.walls[0]}" d="${box(8, 54, 134, H - 54)}${poly([[8, 56], [75, 6], [142, 56]])}${box(108, 8, 14, 34)}"/><path fill="${c.trim[0]}" d="${poly([[0, 58], [75, 0], [150, 58], [143, 61], [75, 9], [7, 61]])}"/>`;
  const spots = []; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) spots.push([22 + k * 41, 68 + r * F]);
  const doorAt = spots.splice((rows - 1) * cols + 1, 1)[0]; const extra = spots.length - total;
  const use = extra > 0 ? spots.slice(0, spots.length - extra) : spots;
  // windows light from the ground up, as if somebody walks through the house
  use.map((p, i) => [p, i]).sort((a, b) => b[0][1] - a[0][1] || a[0][0] - b[0][0]).forEach(([p]) => { s += `<rect class="win" x="${p[0]}" y="${p[1]}" width="24" height="26" fill="${n++ < done ? c.lit : c.dark}"/>`; });
  s += `<rect class="win" x="${doorAt[0] - 1}" y="${H - 37}" width="26" height="37" fill="${all ? c.lit : c.dark}"/>`;
  return safe(`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">${s}</svg>`);
}
export const houseOf = (p, lit, i, o) => p.art ? drawing(p.art, lit, i, o) : scaffold(o && o.night);
