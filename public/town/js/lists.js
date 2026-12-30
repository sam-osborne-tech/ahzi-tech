// Lists that can be narrowed by choice or by typing, and that know what is over.
import {iso,longDate} from './common.js';
const $=(s,e=document)=>e.querySelector(s), $$=(s,e=document)=>[...e.querySelectorAll(s)];
const now=new Date(), today=iso(now), clock=now.toTimeString().slice(0,5);
// over is over: move past meetings, events, jobs and bids
const ahead=$('[data-list=ahead]'), behind=$('[data-list=behind]');
if(ahead&&behind) $$(':scope>li',ahead).forEach(li=>{ const last=li.dataset.last||li.dataset.date; if(last<today||last===today&&li.dataset.end&&li.dataset.end<clock){ behind.prepend(li); $$('[data-ahead]',li).forEach(e=>e.hidden=true); $$('[data-behind]',li).forEach(e=>e.hidden=false); const p=$('[data-behind-place]'); if(p) p.hidden=false; } });
if(ahead&&!$('li',ahead)) ahead.insertAdjacentHTML('afterend','<p>Nothing is planned right now.</p>');
const openList=$('[data-list=open]'), closed=$('[data-list=closed]');
if(openList){ $$(':scope>li',openList).forEach(li=>{ if(li.dataset.close&&li.dataset.close<today){ closed.prepend(li); const s=$('[data-state]',li); s.textContent='Closed'; s.className='tag gray'; $('[data-due]',li).textContent=`Closed on ${longDate(li.dataset.close)}`; } }); if(!$('li',openList)) $('[data-none-open]').hidden=false; }
// choose and type
const lists=$$('[data-list=one],[data-list=ahead],[data-list=behind]'), choice=$('[data-filter]'), typed=$('[data-type]'), count=$('[data-count]'), none=$('[data-none]');
let step=+(ahead?.dataset.step||0), limit=step; const more=$('[data-more-place]');
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const narrow=()=>{ const key=choice?.dataset.filter, v=choice?$('input:checked',choice).value:'', words=typed?plain(typed.value).split(/\s+/).filter(Boolean):[]; let shown=0, all=0;
  lists.forEach(l=>{ let here=0; $$(':scope>li',l).forEach(li=>{ all++; const ok=(!v||(li.dataset[key]||'').split(' ').includes(v))&&words.every(w=>plain(li.dataset.text||'').includes(w)||w.length>4&&plain(li.dataset.text||'').includes(w.replace(/(ies|es|s|ing)$/,''))); if(ok){ here++; shown++; } li.hidden=!ok||l===ahead&&limit&&here>limit; if(li.hidden&&ok) li.dataset.later='1'; });
    if(l===ahead&&limit){ const rest=here-limit; more.innerHTML=rest>0?`<button class="button plain" type="button">Show ${rest} More</button>`:''; const b=$('button',more); if(b) b.addEventListener('click',()=>{ const first=$$(':scope>li',l).filter(x=>!x.hidden).length; limit=999; narrow(); const n=$$(':scope>li',l).filter(x=>!x.hidden)[first]; const a=n&&($('a',n)||n); if(a) a.focus(); }); } });
  $$('[data-group]').forEach(g=>{ g.hidden=!$$('li',g).some(li=>!li.hidden); });
  if(count) count.textContent=v||words.length?`${shown} of ${all} fit`:''; if(none) none.hidden=shown>0; };
choice?.addEventListener('change',()=>{ limit=step; narrow(); }); typed?.addEventListener('input',narrow); narrow();
