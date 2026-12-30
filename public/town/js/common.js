// Small helpers shared by the pages and by the program that writes the pages.
export const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
export const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const day=iso=>{const [y,m,d]=iso.split('-').map(Number);return new Date(y,m-1,d);};
export const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const plus=(i,n)=>{const d=day(i);d.setDate(d.getDate()+n);return iso(d);};
export const longDate=(i,week=true)=>{const d=day(i);return `${week?DAYS[d.getDay()]+', ':''}${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;};
export const time=t=>{const [h,m]=t.split(':').map(Number);return `${h%12||12}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'}`;};
export const span=(a,b)=>`${time(a)} to ${time(b)}`;
export const money=n=>'$'+Number(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,',');
export const tile=i=>{const d=day(i);return `<span class="day" aria-hidden="true"><b>${MONTHS[d.getMonth()].slice(0,3)}</b><span>${d.getDate()}</span><small>${DAYS[d.getDay()].slice(0,3)}</small></span>`;};
export const link=(href,root)=>String(href||'').startsWith('@/')?(root+href.slice(2)||'./'):href;
export const links=(html,root)=>String(html).replace(/href="@\/([^"]*)"/g,(_,p)=>`href="${root+p||'./'}"`);
export const text=html=>String(html).replace(/<\/(p|li|h\d|tr|dt|dd|caption)>/g,' ').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
export const pictureAddress=(src,root)=>/^data:image\//.test(src)?src:`${root}img/${src}.svg`;
export const picture=(b,root)=>`<figure class="picture"><img src="${esc(pictureAddress(b.src,root))}" alt="${esc(b.plain?'':b.alt)}" width="${b.w||800}" height="${b.h||500}">${b.caption?`<figcaption>${esc(b.caption)}</figcaption>`:''}</figure>`;
// One page is a list of sections: text, heading, link, picture, date.
export const blocks=(list,root)=>list.map(b=>({
  text:()=>links(b.html,root),
  heading:()=>`<h2>${esc(b.text)}</h2>`,
  link:()=>`<p class="go"><a class="button" href="${esc(link(b.href,root))}">${esc(b.text)}</a></p>`,
  picture:()=>picture(b,root),
  date:()=>b.iso?`<div class="key-date">${tile(b.iso)}<p>${esc(b.label)}<br>${longDate(b.iso)}</p></div>`:'',
}[b.type]||(()=>''))()).join('\n');
export const blocksText=list=>list.map(b=>b.type==='text'?text(b.html):b.type==='heading'||b.type==='link'?b.text:b.type==='date'&&b.iso?`${b.label} ${longDate(b.iso)}`:b.type==='picture'?b.caption||'':'').join(' ');
// A calendar file that every calendar program can read.
const fold=s=>{const out=[];while(s.length>73){out.push(s.slice(0,73));s=' '+s.slice(73);}out.push(s);return out.join('\r\n');};
const calText=s=>String(s).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/([,;])/g,'\\$1');
export const calendar=(list,name)=>['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Town of Sorrel Bend//Working Example//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH',`X-WR-CALNAME:${calText(name)}`,
  ...list.flatMap(e=>['BEGIN:VEVENT',`UID:${e.id}@sorrelbend.example`,'DTSTAMP:20261230T120000Z',`DTSTART:${e.date.replace(/-/g,'')}T${e.from.replace(':','')}00`,`DTEND:${(e.end||e.date).replace(/-/g,'')}T${e.to.replace(':','')}00`,`SUMMARY:${calText(e.title)}`,`LOCATION:${calText(e.where)}`,`DESCRIPTION:${calText(e.about+' (Working example by Ahzi. The town is made up.)')}`,'END:VEVENT']),
  'END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';
