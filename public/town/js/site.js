// Runs on every page: menu, emergency notice, published changes, and everything that depends on today's date.
import {read,clear,used,noticeOn,listen} from './store.js';
import {esc,iso,day,plus,time,longDate,blocks,link,DAYS} from './common.js';
const root=document.documentElement.dataset.root, $=(s,e=document)=>e.querySelector(s), $$=(s,e=document)=>[...e.querySelectorAll(s)];
const preview=new URLSearchParams(location.search).has('preview'), today=iso(new Date());
const HOLIDAYS=['2027-01-01','2027-01-18','2027-02-15','2027-05-31','2027-06-18','2027-07-05','2027-09-06','2027-11-25','2027-11-26','2027-12-24'];

// menu on a phone
const button=$('.menu-button'), menu=$('#menu');
const openMenu=on=>{ menu.classList.toggle('open',on); button.setAttribute('aria-expanded',on); };
button.addEventListener('click',()=>openMenu(!menu.classList.contains('open')));
addEventListener('keydown',e=>{ if(e.key==='Escape'&&menu.classList.contains('open')){ openMenu(false); button.focus(); } });

// a question that the address points to opens by itself
const openAnswer=()=>{ const t=location.hash.length>1&&document.getElementById(decodeURIComponent(location.hash.slice(1))); if(t&&t.matches('details')){ t.open=true; t.scrollIntoView({block:'center'}); t.firstElementChild.focus({preventScroll:true}); } };
addEventListener('hashchange',openAnswer); openAnswer();

// the emergency notice
const KIND={alert:['Emergency',''],warn:['Please Note','warn'],info:['Information','info']};
export const noticeHtml=(n,label='Notice from Town Hall')=>{ const [k,c]=KIND[n.kind]||KIND.alert; const u=n.until&&new Date(n.until); const same=u&&iso(u)===today;
  return `<section class="alert ${c}" aria-label="${label}"><div class="wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.500L2.500 20h19zM12 10v4.500M12 17.300v.1"/></svg><div><p class="alert-kind">${k}</p><p class="alert-head">${esc(n.head)}</p><p>${esc(n.text)}${n.href?` <a href="${esc(link(n.href,root))}">More: ${esc(n.label)}</a>`:''}</p><p class="alert-meta">Since ${time(new Date(n.at).toTimeString().slice(0,5))}${u?`. Ends ${same?'today':'on '+longDate(iso(u),false)} at ${time(u.toTimeString().slice(0,5))}`:''}.</p></div></div></section>`; };
let ends;
const showNotice=live=>{ const n=noticeOn(read()), place=$('#notice'); if(live) place.setAttribute('aria-live','assertive'); place.innerHTML=n?noticeHtml(n):''; clearTimeout(ends); if(n&&n.until) ends=setTimeout(()=>showNotice(),Math.min(Date.parse(n.until)-Date.now()+500,2e9)); };

// changes from the Staff Desk
const startOver=()=>{ clear(); const s=$('[data-over-said]'); if(s) s.textContent='Everything is back as it was.'; draw(true); if(document.body.dataset.changed) location.reload(); };
const showStrip=()=>{ const s=read(), place=$('#strip'); if(preview){ place.innerHTML='<div class="strip" role="region" aria-label="Your changes"><div class="wrap"><span><strong>Preview.</strong> Nobody else sees this yet.</span></div></div>'; return; }
  if(!used(s)||$('[data-staff]')){ place.innerHTML=''; return; }
  place.innerHTML=`<div class="strip" role="region" aria-label="Your changes"><div class="wrap"><span>You changed this example at the Staff Desk. Only you see it.</span><a href="${root}staff/">Staff Desk</a><button class="button plain small" type="button">Start the Example Over</button></div></div>`; $('button',place).addEventListener('click',startOver); };
export const address=id=>id.startsWith('item:')?`news/item/?id=${id.slice(5)}`:id+'/';
const main=$('#main'); let own=main.dataset.page; if(own==='news/item') own='item:'+(new URLSearchParams(location.search).get('id')||'');
const showEdits=()=>{ const s=read(), all=preview?{...s.pages,...s.drafts}:s.pages, p=own&&all[own];
  if(p){ $('[data-title]').textContent=p.title; $('[data-lead]').textContent=p.summary; $('[data-blocks]').innerHTML=blocks(p.blocks,root); const c=$('.crumbs [aria-current]'); if(c) c.textContent=p.title; const o=$('[data-over]'); if(o) o.textContent=longDate(p.date||today,false); document.title=`${p.title} | Town of Sorrel Bend`; document.body.dataset.changed='1'; }
  for(const [id,v] of Object.entries(all)){ if(id.startsWith('item:')) continue; $$(`[data-ref="${CSS.escape(id)}"]`).forEach(e=>{ const t=$('[data-t]',e), x=$('[data-s]',e); if(t) t.textContent=v.title; if(x) x.textContent=v.summary; document.body.dataset.changed='1'; }); }
  const items=Object.entries(s.pages).filter(([id])=>id.startsWith('item:')).sort((a,b)=>b[1].at-a[1].at);
  $$('[data-new-item]').forEach(e=>e.remove());
  const row=([id,v])=>`<li class="item" data-new-item data-topic="${esc(v.topic||'')}"><div><p class="when">${longDate(v.date||today,false)} <span class="tag hay">New</span></p><h3><a href="${root+address(id)}">${esc(v.title)}</a></h3><p>${esc(v.summary)}</p></div></li>`;
  const big=([id,v])=>{ const p=v.blocks.find(b=>b.type==='picture'); return `<li class="news-row${p?'':' no-pic'}" data-new-item data-topic="${esc(v.topic||'')}">${p?`<img src="${/^data:/.test(p.src)?p.src:`${root}img/${p.src}.svg`}" alt="" width="800" height="500">`:''}<div><p class="when">${longDate(v.date||today,false)} <span class="tag hay">New</span></p><h3><a href="${root+address(id)}">${esc(v.title)}</a></h3><p>${esc(v.summary)}</p></div></li>`; };
  if(items.length){ document.body.dataset.changed='1'; const h=$('[data-fresh]'), l=$('[data-fresh-list]'); if(h) h.innerHTML=`<ul class="plain-list fresh">${items.slice(0,2).map(row).join('')}</ul>`; if(l) l.insertAdjacentHTML('afterbegin',items.map(big).join('')); } };
const draw=live=>{ showNotice(live); showStrip(); };
export const redraw=()=>{ draw(true); showEdits(); };
draw(); showEdits(); listen(redraw);
if(preview) addEventListener('click',e=>{ if(e.target.closest('a[href],button')) e.preventDefault(); },true);
$$('[data-over-again]').forEach(b=>b.addEventListener('click',startOver));

// what depends on the day
$$('[data-until]').forEach(e=>{ if(e.dataset.until<today) e.hidden=true; });
$$('[data-over-after]').forEach(e=>{ e.hidden=!(e.dataset.overAfter<today); });
$$('[data-soon]').forEach(l=>{ let n=+l.dataset.soon; $$(':scope>li',l).forEach(li=>{ const past=li.dataset.date<today; li.hidden=past||n<1; if(!past) n--; }); if(n===+l.dataset.soon) l.insertAdjacentHTML('afterend','<p>Nothing is planned right now.</p>'); });
const open=$('[data-open]');
if(open){ const d=new Date(), h=d.getHours()+d.getMinutes()/60, end=i=>{ const w=day(i).getDay(); return HOLIDAYS.includes(i)||w===0||w===6?0:w===5?12:17; }; const e=end(today);
  if(e&&h>=8&&h<e){ open.classList.add('yes'); open.textContent=`Town Hall is open now, until ${e===12?'noon':'5:00 PM'}`; }
  else { open.classList.add('no'); let i=e&&h<8?today:plus(today,1); while(!end(i)) i=plus(i,1); open.textContent=`Town Hall is closed now. It opens ${i===today?'today':i===plus(today,1)?'tomorrow':'on '+DAYS[day(i).getDay()]} at 8:00 AM`; } }
