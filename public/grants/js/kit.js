// Small tools that every screen uses: safe HTML, dates, money, words.

export class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const put = v => v == null || v === false || v === true ? '' : Array.isArray(v) ? v.map(put).join('') : v instanceof Safe ? v.s : esc(v);
export const safe = s => new Safe(s);
// Every value inside h`...` is escaped unless it is Safe already.
export const h = (parts, ...vals) => new Safe(parts.reduce((out, p, i) => out + p + (i < vals.length ? put(vals[i]) : ''), ''));

/* Dates: kept as local text, "2027-01-08T10:14" */
const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const now = () => { const d = new Date(); return `${iso(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const today = () => iso(new Date());
const asDate = s => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const plus = (s, days) => { const d = asDate(s); d.setDate(d.getDate() + days); return iso(d); };
export const months = (s, n) => { const d = asDate(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
const free = d => [0, 6].includes(asDate(d).getDay()) || /-(12-25|01-01)$/.test(d); // weekends, Christmas and New Year
export const workday = (d, way = 1) => { while (free(d)) d = plus(d, way); return d; };
export const days = (from, to) => Math.round((asDate(to) - asDate(from)) / 864e5);
const F = (o) => new Intl.DateTimeFormat('en-US', o);
const long = F({ month: 'long', day: 'numeric', year: 'numeric' }), short = F({ month: 'short', day: 'numeric' }), clock = F({ hour: 'numeric', minute: '2-digit' });
export const date = s => s ? long.format(asDate(s)).replace(' ', '\u00a0') : '';
export const dateShort = s => s ? short.format(asDate(s)) : '';
export const time = s => { const [H, M] = s.slice(11).split(':').map(Number); return clock.format(new Date(2000, 0, 1, H, M)).replace(/\s/, '\u00a0'); };
export const when = s => { if (!s) return ''; const n = days(s, today()); const d = n === 0 ? 'Today' : n === 1 ? 'Yesterday' : date(s); return s.length > 10 ? `${d}, ${time(s)}` : d; };
export const moment = s => when(s).replace(/^[TY]/, c => c.toLowerCase()); // the same inside a sentence
export const ago = s => { const n = days(s, today()); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`; };
export const inDays = s => { const n = days(today(), s); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n > 0 ? `in ${n} days` : ago(s); };

/* Money and words */
export const usd = n => (n < 0 ? 'minus ' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('en-US');
export const big = n => n >= 1e6 ? '$' + (n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 1).replace(/\.0$/, '') + ' million' : usd(n);
const W = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
export const word = n => W[n] || String(n);
export const low = n => (W[n] || String(n)).toLowerCase();
export const many = (n, one, more) => `${n} ${n === 1 ? one : more || one + 's'}`;
export const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
export const either = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1];
// The arrow of a choice inside a sentence stays with the last word
export const chosen = s => { const i = s.lastIndexOf(' ') + 1; return h`${s.slice(0, i)}<span class="end">${s.slice(i)}</span>`; };
export const own = name => name + (/s$/.test(name) ? '’' : '’s');
export const digits = s => { const n = Number(String(s ?? '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) ? Math.round(n) : 0; };
export const size = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';

/* A file for the visitor to keep */
export function keep(name, text, type = 'text/csv') {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
// Text that a spreadsheet would read as a formula gets a leading apostrophe.
const cell = v => { let s = String(v ?? '').replace(/\u00a0/g, ' '); if (/^[=+@\t\r]/.test(s) || /^-[^\d]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export const csv = rows => '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';

export const $ = (s, r = document) => r.querySelector(s);
let t; export const say = text => { const e = $('#say'); clearTimeout(t); e.textContent = ''; t = setTimeout(() => { e.textContent = text; }, 60); };
