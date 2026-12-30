// Bars for money: paid, committed and left always wear the same colors.
import { h, usd } from './kit.js';

// One whole in parts. The amount stands in a part when it has room; the list below names every part.
export function split(parts, label) {
  const sum = parts.reduce((t, p) => t + p[1], 0) || 1;
  return h`<figure class="split"><div class="bar1" role="img" aria-label="${label}: ${parts.map(p => `${p[0]} ${usd(p[1])}`).join(', ')}">${parts.filter(p => p[1] > 0).map(p => h`<span class="f-${p[2]}" style="flex-grow:${(p[1] / sum * 100).toFixed(2)}" title="${p[0]} ${usd(p[1])}"></span>`)}</div>
<figcaption>${parts.map(p => h`<span class="key"><i class="f-${p[2]}"></i>${p[0]} <strong>${usd(p[1])}</strong></span>`)}</figcaption></figure>`;
}
export const thin = (parts, of) => h`<span class="thin" aria-hidden="true">${parts.filter(p => p[1] > 0).map(p => h`<span class="f-${p[2]}" style="width:${(p[1] / (of || 1) * 100).toFixed(2)}%"></span>`)}</span>`;
export const legend = parts => h`<p class="legend">${parts.map(p => h`<span class="key"><i class="f-${p[1]}"></i>${p[0]}</span>`)}</p>`;
