/* The figures. Each one is drawn from the data of its crisis. */
(function () {
  'use strict';
  const { h, many } = window.Dom;
  const { say } = window.Checks;
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAY = 864e5;
  const day = iso => Date.parse(iso + 'T00:00:00Z');
  const shortDay = t => { const d = new Date(t); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`; };
  const frame = (W, H, label, ...kids) => h('svg', { cls: 'fig', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label }, kids);
  const text = (x, y, s, cls, anchor) => h('text', { x, y, cls: cls || 'lbl', 'text-anchor': anchor }, s);
  /* Lines of text no longer than the figure is wide */
  const wrap = (s, W) => s.split(' ').reduce((out, w) => { const i = out.length - 1; if (i >= 0 && (out[i] + ' ' + w).length * 6.9 <= W) out[i] += ' ' + w; else out.push(w); return out; }, []);
  /* A bar with a square base and a rounded data end */
  const bar = (x, y, w, hgt, cls) => { const r = Math.min(4, w / 2); return h('path', { cls: 'bar ' + (cls || ''), d: `M${x} ${y}h${w - r}a${r} ${r} 0 0 1 ${r} ${r}v${hgt - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - r)}z` }); };

  const reports = c => c.sources.filter(s => s.origin);

  /* Each report runs into the origin on which it rests. */
  function origins(c, W) {
    const groups = c.origins.map(o => ({ o, n: reports(c).filter(s => s.origin === o.id).length }));
    const total = reports(c).length, gap = 1.1, slots = total - 1 + (groups.length - 1) * gap, left = 14, step = (W - 2 * left) / slots;
    const H = 168, wires = [], dots = [], nodes = [], names = [];
    let at = left, taken = -99; // where the last name on the first line ends
    for (const { o, n } of groups) {
      const xs = Array.from({ length: n }, (_, i) => at + i * step);
      const mid = (xs[0] + xs[n - 1]) / 2;
      for (const x of xs) {
        wires.push(h('path', { cls: 'wire', d: `M${x} 42C${x} 84 ${mid} 70 ${mid} 112` }));
        dots.push(h('circle', { cls: 'dot', cx: x, cy: 42, r: 5 }));
      }
      nodes.push(h('circle', { cls: 'node', cx: mid, cy: 116, r: 8 }));
      const anchor = mid < 40 ? 'start' : mid > W - 40 ? 'end' : 'middle';
      const wd = o.short.length * 6.9, x = anchor === 'start' ? mid - 8 : anchor === 'end' ? mid + 8 : mid, from = anchor === 'start' ? x : anchor === 'end' ? x - wd : x - wd / 2, low = from < taken + 14;
      names.push(text(x, low ? 159 : 143, o.short, 'lbl', anchor));
      if (!low) taken = from + wd;
      at = xs[n - 1] + step * (1 + gap);
    }
    return frame(W, H, `${many(total, 'report')} rest on ${many(groups.length, 'origin')}: ` + groups.map(g => `${g.o.short} ${g.n}`).join(', '),
      text(left - 5, 22, many(total, 'report'), 'num'), wires, dots, nodes, names, text(left - 5, 164, many(groups.length, 'origin'), 'num'));
  }

  /* Two counts on one time axis */
  function overlap(c, W) {
    const t = c.trap.bars.map(b => ({ b, a: day(b.from), z: day(b.to) + DAY })), H = 168;
    const min = Math.min(...t.map(x => x.a)) - DAY, max = Math.max(...t.map(x => x.z)) + DAY, X = v => 4 + (v - min) / (max - min) * (W - 8);
    const a = Math.max(...t.map(x => x.a)), z = Math.min(...t.map(x => x.z)), days = Math.round((z - a) / DAY);
    const rows = t.map((x, i) => {
      const y = 34 + i * 48;
      return [text(X(x.a) + (i && x.a === a ? 7 : 0), y - 8, `${say(x.b.v)} people, ${x.b.by}`, 'num'), h('rect', { cls: 'bar', x: X(x.a), y, width: X(x.z) - X(x.a), height: 16, rx: 3 }),
        text(X(x.a) + 6, y + 12, shortDay(x.a), 'in'), text(X(x.z) - 6, y + 12, shortDay(x.z - DAY), 'in', 'end')];
    });
    return frame(W, H, t.map(x => `${x.b.by}: ${say(x.b.v)} people, ${shortDay(x.a)} to ${shortDay(x.z - DAY)}`).join('. ') + `. Both counts cover the same ${days} days.`,
      h('rect', { cls: 'zone', x: X(a), y: 30, width: X(z) - X(a), height: 100 }), h('line', { cls: 'edge', x1: X(a), x2: X(a), y1: 30, y2: 134 }), h('line', { cls: 'edge', x1: X(z), x2: X(z), y1: 30, y2: 134 }), rows,
      text((X(a) + X(z)) / 2, 122, `The same ${days} days`, 'lbl', 'middle'), h('line', { cls: 'axis', x1: 4, x2: W - 4, y1: 134, y2: 134 }),
      [1, 5, 10].map(d => day(`2026-12-${String(d).padStart(2, '0')}`)).filter(v => v > min && v < max).map(v => [h('line', { cls: 'axis', x1: X(v), x2: X(v), y1: 134, y2: 139 }), text(X(v), 152, shortDay(v), 'lbl', 'middle')]));
  }

  /* A total that grows by more than the new cases */
  function growth(c, W) {
    const v = ([p, x]) => c.passage[p].nums.find(n => n.v === x).v;
    const before = v(c.trap.before), after = v(c.trap.after), week = v(c.trap.week), late = after - before - week, H = 168, X = n => n / after * (W - 8);
    return frame(W, H, `Total in week 48: ${say(before)} confirmed cases. Total in week 49: ${say(after)}. Of the ${after - before} added, ${week} fell in week 49 and ${late} are earlier cases confirmed late.`,
      text(4, 22, `${say(before)} cases, total of week 48`, 'num'), bar(4, 30, X(before), 16, 'quiet'),
      text(4, 74, `${say(after)} cases, total of week 49`, 'num'), h('rect', { cls: 'bar quiet', x: 4, y: 82, width: X(before) - 2, height: 16 }), h('rect', { cls: 'bar', x: 4 + X(before), y: 82, width: X(week) - 2, height: 16 }), bar(4 + X(before + week), 82, X(late), 16, 'open'),
      h('rect', { cls: 'bar', x: 4, y: 114, width: 10, height: 10, rx: 2 }), text(20, 123, `${week} cases of week 49`),
      h('rect', { cls: 'bar open', x: 4.5, y: 136.5, width: 9, height: 9, rx: 2 }), text(20, 145, `${late} earlier cases, confirmed late`));
  }

  /* Two counts of the same thing that lie far apart */
  function apart(c, W) {
    const k = c.conflicts.find(x => x.big), two = k.values.filter(x => x.show), top = Math.max(...two.map(x => x.v));
    let y = 22;
    const rows = two.map(x => {
      const lines = wrap(x.by, W - 8), out = [text(4, y, x.show, 'num'), bar(4, y + 8, x.v / top * (W - 8), 16), lines.map((l, i) => text(4, y + 41 + i * 17, l))];
      y += 58 + lines.length * 17;
      return out;
    });
    return frame(W, Math.max(168, y - 32), two.map(x => `${x.by}: ${x.show}`).join('. '), rows);
  }

  const trap = (c, W) => ({ origins, overlap, growth })[c.trap.type](c, W);
  const big = (c, W) => ({ origins: apart, overlap, growth })[c.trap.type](c, W);

  window.Figures = { origins, trap, big, reports };
})();
