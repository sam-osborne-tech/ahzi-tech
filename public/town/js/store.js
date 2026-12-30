// What a visitor changes at the Staff Desk stays in this browser and is gone after one day. No cookies.
const KEY='sorrel-bend-example', DAY=864e5; let spare=null;
const fresh=()=>({v:1,t:Date.now(),role:'publisher',notice:null,pages:{},drafts:{},waiting:{},log:[],made:0});
export const read=()=>{ try{ const s=JSON.parse(localStorage.getItem(KEY)); if(s&&s.v===1&&Date.now()-s.t<DAY) return s; if(s) localStorage.removeItem(KEY); }catch{ if(spare) return spare; } return fresh(); };
export const write=s=>{ spare=s; try{ localStorage.setItem(KEY,JSON.stringify(s)); return true; }catch{ return false; } };
export const change=f=>{ const s=read(); f(s); return write(s); };
export const clear=()=>{ spare=null; try{ localStorage.removeItem(KEY); }catch{} };
export const used=s=>!!(s.notice||Object.keys(s.pages).length);
export const noticeOn=s=>s.notice&&(!s.notice.until||Date.parse(s.notice.until)>Date.now())?s.notice:null;
export const listen=f=>addEventListener('storage',e=>{ if(e.key===KEY||e.key===null) f(); });
