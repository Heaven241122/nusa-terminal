'use strict';
/* =====================================================================
   NUSA PRO — mesin grafik, indikator, replay, profil volume, peringatan,
   dan penyaring. Data mentah gratis dari Binance (REST + WebSocket).
   ===================================================================== */
const LW=()=>window.LightweightCharts;
const NATIVE=['1s','1m','3m','5m','15m','30m','1h','2h','4h','6h','8h','12h','1d','3d','1w','1M'];
const UNIT={s:1,m:60,h:3600,d:86400,w:604800};
let MAXBARS=50000,MAXBASE=200000;/* let: bisa diturunkan saat pengujian */
const COL=['#36c5f0','#f2b84b','#c77dff','#ff8fab','#7bd389','#ffd166','#4cc9f0','#f4978e','#a0c4ff','#e9ff70'];
const P={panes:[],active:0,layout:1,sent:new Set(),uid:1,conn:null};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ivName=v=>v.replace(/^(\d+)s$/,'$1 dtk').replace(/^(\d+)m$/,'$1 mnt').replace(/^(\d+)h$/,'$1 jam').replace(/^(\d+)d$/,'$1 hari').replace(/^(\d+)w$/,'$1 mgg').replace(/^(\d+)M$/,'$1 bln');

/* ---------- toast & bunyi ---------- */
function toast(msg,kind,html){/* Tahap 9: teks biasa kecuali html=true */const box=$('#toasts');while(box.children.length>=5)box.firstElementChild.remove();const d=document.createElement('div');d.className='toast '+(kind||'');if(html)d.innerHTML=msg;else d.textContent=msg;box.appendChild(d);setTimeout(()=>{d.style.opacity='0';setTimeout(()=>d.remove(),400)},kind==='al'?12000:4000)}
let actx=null;
function beep(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const t=actx.currentTime;[0,.18,.36].forEach((o,i)=>{const g=actx.createGain(),os=actx.createOscillator();os.frequency.value=i===2?1320:880;os.connect(g);g.connect(actx.destination);g.gain.setValueAtTime(.0001,t+o);g.gain.exponentialRampToValueAtTime(.25,t+o+.02);g.gain.exponentialRampToValueAtTime(.0001,t+o+.15);os.start(t+o);os.stop(t+o+.16)})}catch(e){}}

/* ---------- interval ---------- */
function parseIv(v){v=String(v||'').trim();let m=v.match(/^(\d+)\s*T$/i);
 if(m){const n=+m[1];return n>=10&&n<=100000?{kind:'tick',n,label:n+'T'}:null}
 m=v.match(/^R\s*(\d*\.?\d+)\s*(%?)$/i);if(m){const sz=+m[1];return sz>0?{kind:'range',size:sz,pct:!!m[2],label:'R'+m[1]+m[2]}:null}
 m=v.match(/^(\d+)\s*(s|m|h|d|w|M)$/);if(!m)return null;const n=+m[1],u=m[2];if(!n)return null;const lab=n+u;
 if(NATIVE.includes(lab))return{kind:'time',label:lab,base:lab,sec:u==='M'?0:n*UNIT[u],months:u==='M'?n:0,agg:1};
 if(u==='M')return n<=24?{kind:'time',label:lab,base:'1M',sec:0,months:n,agg:n}:null;
 const sec=n*UNIT[u];if(sec>86400*400)return null;
 const bases=[['1w',604800],['1d',86400],['12h',43200],['8h',28800],['6h',21600],['4h',14400],['2h',7200],['1h',3600],['30m',1800],['15m',900],['5m',300],['3m',180],['1m',60],['1s',1]];
 for(const [b,s] of bases)if(sec%s===0)return{kind:'time',label:lab,base:b,sec,months:0,agg:sec/s};return null}
function bucketOf(t,iv){if(iv.months){const d=new Date(t*1000),mi=d.getUTCFullYear()*12+d.getUTCMonth(),b=Math.floor(mi/iv.months)*iv.months;return Date.UTC(Math.floor(b/12),b%12,1)/1000}
 if(iv.agg===1)return t;const off=iv.sec%604800===0?345600:0;return Math.floor((t-off)/iv.sec)*iv.sec+off}
function aggregate(base,iv){if(iv.agg===1)return base.map(b=>Object.assign({},b));const out=[];let cur=null;
 for(const b of base){const k=bucketOf(b.t,iv);if(!cur||cur.t!==k){cur={t:k,o:b.o,h:b.h,l:b.l,c:b.c,v:b.v,bv:b.bv};out.push(cur)}
  else{if(b.h>cur.h)cur.h=b.h;if(b.l<cur.l)cur.l=b.l;cur.c=b.c;cur.v+=b.v;cur.bv+=b.bv}}return out}
const kp=k=>({t:k[0]/1000,o:+k[1],h:+k[2],l:+k[3],c:+k[4],v:+k[5],bv:+k[9]});

/* ---------- pembentuk bar tick & rentang ---------- */
function tickBuilder(n){const st={bars:[],cur:null,cnt:0};
 st.feed=(t,p,q,buy)=>{if(!st.cur||st.cnt>=n){const last=st.bars[st.bars.length-1];st.cur={t:last?Math.max(Math.floor(t),last.t+1):Math.floor(t),o:p,h:p,l:p,c:p,v:0,bv:0};st.bars.push(st.cur);st.cnt=0}
  const c=st.cur;if(p>c.h)c.h=p;if(p<c.l)c.l=p;c.c=p;c.v+=q;if(buy)c.bv+=q;st.cnt++};return st}
function rangeBuilder(size){const st={bars:[],cur:null};
 const open=(t,p)=>{const last=st.bars[st.bars.length-1];st.cur={t:last?Math.max(Math.floor(t),last.t+1):Math.floor(t),o:p,h:p,l:p,c:p,v:0,bv:0};st.bars.push(st.cur)};
 st.feed=(t,p,q,buy)=>{if(!st.cur)open(t,p);let g=0;
  while(p>st.cur.l+size&&g++<500){const top=st.cur.l+size;st.cur.h=top;st.cur.c=top;open(t,top)}
  while(p<st.cur.h-size&&g++<500){const bot=st.cur.h-size;st.cur.l=bot;st.cur.c=bot;open(t,bot)}
  const c=st.cur;if(p>c.h)c.h=p;if(p<c.l)c.l=p;c.c=p;c.v+=q;if(buy)c.bv+=q};return st}
