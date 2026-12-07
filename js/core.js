'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const S={tick:new Map(),idr:null,cur:'USD',fav:new Set(),sym:'BTCUSDT',iv:'15m',q:'',favOnly:false,rows:new Map(),order:[],dirty:new Set(),rates:null};
try{S.fav=new Set(JSON.parse(localStorage.getItem('nt-fav')||'[]'));S.cur=localStorage.getItem('nt-cur')||'USD'}catch(e){}
const save=()=>{try{localStorage.setItem('nt-fav',JSON.stringify([...S.fav]));localStorage.setItem('nt-cur',S.cur)}catch(e){}};

/* ---------- format ---------- */
const nf=(v,d)=>Number(v).toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d});
function conv(usd){return S.cur==='IDR'&&S.idr?[usd*S.idr,'Rp']:[usd,'$']}
function px(usd){if(usd==null||!isFinite(usd))return '—';const [v,p]=conv(usd),a=Math.abs(v);
 const d=a>=1000?(p==='Rp'?0:2):a>=1?2:a>=.01?4:a>=.0001?6:8;return p+nf(v,d)}
function bigv(v,p){if(v==null||!isFinite(v))return '—';const a=Math.abs(v);
 return p+(a>=1e12?nf(v/1e12,2)+' T':a>=1e9?nf(v/1e9,2)+' M':a>=1e6?nf(v/1e6,2)+' jt':a>=1e3?nf(v/1e3,1)+' rb':nf(v,0))}
function big(usd){const [v,p]=conv(usd);return bigv(v,p)}
const pct=v=>v==null||!isFinite(v)?'—':(v>=0?'+':'')+nf(v,2)+'%';
const cls=v=>v>=0?'up':'dn';
const chg=t=>t&&t.o?(t.c-t.o)/t.o*100:0;
/* fetch JSON dengan batas waktu; error membawa kode status HTTP */
async function J(u,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||15000);
 try{const r=await fetch(u,{signal:c.signal});if(!r.ok){const e=new Error('HTTP '+r.status);e.status=r.status;throw e}return await r.json()}finally{clearTimeout(t)}}

/* ---------- jam & status ---------- */
setInterval(()=>{$('#clock').textContent=new Date().toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour12:false})+' WIB'},1000);
const CONN_TX={ok:'LIVE',stale:'TERTUNDA',wait:'MENYAMBUNG',bad:'TERPUTUS',off:'OFFLINE'};
function setConn(s){$('#dot').className='dot '+(s==='ok'?'ok':s==='bad'||s==='off'?'bad':'');$('#conn').textContent=CONN_TX[s]||CONN_TX.wait}
