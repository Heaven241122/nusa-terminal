'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const S={tick:new Map(),idr:null,cur:'USD',fav:new Set(),sym:'BTCUSDT',iv:'15m',q:'',favOnly:false,rows:new Map(),order:[],dirty:new Set(),rates:null};
/* ---------- validasi data dari localStorage & API (Tahap 9): nilai tak dikenal dibuang, bukan dirender ---------- */
const V={
 json(k,def){try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?def:v}catch(e){return def}},
 arr:v=>Array.isArray(v)?v:[],
 str:(v,max,re)=>typeof v==='string'&&v.length<=(max||200)&&(!re||re.test(v))?v:null,
 num:(v,lo,hi)=>{if(v===null||v===''||typeof v==='boolean')return null;const n=+v;return Number.isFinite(n)&&(lo==null||n>=lo)&&(hi==null||n<=hi)?n:null},
 oneOf:(v,list)=>list.includes(v)?v:null,
 sym:v=>V.str(v,30,/^[A-Z0-9]{2,26}USDT$/),
};
S.fav=new Set(V.arr(V.json('nt-fav',[])).filter(V.sym));
S.cur=V.oneOf(localStorage.getItem('nt-cur'),['USD','IDR'])||'USD';
/* ---------- pengaturan tampilan (Tahap 14), tersimpan di localStorage 'nt-ui' ---------- */
const UI={flash:'full',density:'nyaman',focus:false,palette:'standar'};
{const u=V.json('nt-ui',{});if(u&&typeof u==='object'){UI.flash=V.oneOf(u.flash,['full','text','off'])||'full';UI.density=V.oneOf(u.density,['nyaman','padat'])||'nyaman';
 UI.focus=u.focus===true;UI.palette=V.oneOf(u.palette,['standar','butawarna'])||'standar'}}
const saveUI=()=>{try{localStorage.setItem('nt-ui',JSON.stringify(UI))}catch(e){}};
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const PAL={up:'#2fd17c',dn:'#ff5d5d'};/* warna naik/turun aktif (diganti palet buta warna di Tahap 14d) */
const rgbaOf=(hex,a)=>{const n=parseInt(hex.slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')'};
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
/* ---------- penulisan DOM hemat (Tahap 5): hanya menulis bila nilainya berubah ---------- */
function setText(el,v){v=String(v);if(el.__t!==v){el.__t=v;el.textContent=v}}
function setCls(el,v){if(el.__c!==v){el.__c=v;el.className=v}}
/* kilatan naik/turun tanpa memaksa reflow; maks. 1 kilatan per 600 ms per elemen.
   Mode (Tahap 14a): penuh = latar berkilat; teks = hanya warna teks (dipakai otomatis bila sistem meminta gerak dikurangi); mati */
function flash(el,up){const m=UI.flash==='full'&&RM.matches?'text':UI.flash;if(m==='off'||!el.animate)return;
 const n=performance.now();if(n-(el.__f||0)<600)return;el.__f=n;const col=up?PAL.up:PAL.dn;
 if(m==='text')el.animate([{color:col,textShadow:'0 0 6px '+rgbaOf(col,.55),offset:0}],{duration:900,easing:'ease-out'});
 else el.animate([{backgroundColor:rgbaOf(col,.35)},{backgroundColor:'rgba(0,0,0,0)'}],{duration:700,easing:'ease-out'})}
const isOn=id=>{const e=document.getElementById(id);return !!e&&e.classList.contains('on')};
const chg=t=>t&&t.o?(t.c-t.o)/t.o*100:0;
/* fetch JSON dengan batas waktu; error membawa kode status HTTP */
async function J(u,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||15000);
 try{const r=await fetch(u,{signal:c.signal});if(!r.ok){const e=new Error('HTTP '+r.status);e.status=r.status;throw e}return await r.json()}finally{clearTimeout(t)}}

/* ---------- penjadwal terpusat (Tahap 6) ----------
   every(nama, ms, fn, {when, hidden:'run', delay})
   - saat tab browser tersembunyi, tugas dijeda kecuali hidden:'run'
   - when(): syarat tambahan (mis. tab tertentu terbuka); tugas yang tertunda karena syarat langsung jalan saat syarat terpenuhi
   - satu setTimeout berantai menggantikan belasan setInterval */
const SCHED=[];let schedT=0,schedAt=Infinity;
function every(name,ms,fn,o){o=o||{};SCHED.push({name,ms,fn,o,next:Date.now()+(o.delay!=null?o.delay:ms)});schedTick()}
function schedTick(){clearTimeout(schedT);schedAt=Infinity;const now=Date.now();
 for(const t of SCHED){if(document.hidden&&t.o.hidden!=='run')continue;if(t.o.when&&!t.o.when())continue;
  if(now>=t.next){t.next=now+t.ms;try{t.fn()}catch(e){console.warn('tugas '+t.name+' gagal:',e)}}
  if(t.next<schedAt)schedAt=t.next}
 if(schedAt<Infinity)schedT=setTimeout(schedTick,Math.max(50,schedAt-Date.now()))}
document.addEventListener('visibilitychange',schedTick);addEventListener('hashchange',()=>setTimeout(schedTick,0));
const hiddenSince=()=>document.hidden?(window.__hidAt||(window.__hidAt=Date.now())):(window.__hidAt=0);
document.addEventListener('visibilitychange',hiddenSince);

/* ---------- kesegaran data per sumber (Tahap 11) ----------
   fresh(k) saat berhasil, freshFail(k, err) saat gagal. Label [data-age=k] diperbarui tiap detik (hanya yang terlihat):
   abu-abu normal, kuning > 2× interval, merah > 5× interval atau percobaan terakhir gagal. */
const FR={},FR_EXP={ws:5e3,fx:30*60e3,global:3*60e3,fng:60*60e3,chains:10*60e3,stables:10*60e3,dex:10*60e3,net:60e3,trend:15*60e3,cap:2*60e3,idx:30e3,news:10*60e3,gold:60e3};
const FR_NAME={ws:'Binance realtime (WebSocket)',fx:'Kurs acuan (open.er-api)',global:'CoinGecko global',fng:'Fear & Greed (alternative.me)',chains:'DeFiLlama TVL',stables:'DeFiLlama stablecoin',dex:'DeFiLlama DEX',net:'mempool.space',trend:'CoinGecko trending',cap:'CoinGecko kapitalisasi',idx:'Indodax',news:'Berita',gold:'Logam mulia (Gold-API)'};
function fresh(k){const f=FR[k]||(FR[k]={});f.t=Date.now();f.err=null}
function freshFail(k,e){const f=FR[k]||(FR[k]={});f.err=String(e&&e.message||e||'gagal').slice(0,120);f.ft=Date.now()}
const ago2=ms=>ms<60e3?Math.max(0,Math.round(ms/1e3))+' dtk lalu':ms<3600e3?Math.round(ms/60e3)+' mnt lalu':Math.round(ms/3600e3)+' jam lalu';
function freshState(k){const f=FR[k],e=FR_EXP[k]||60e3,failed=f&&f.err&&(!f.t||f.ft>f.t);
 if(!f||!f.t)return failed?['dn','gagal dimuat','Gagal: '+f.err]:['dim','memuat…',''];const a=Date.now()-f.t;
 return[failed||a>5*e?'dn':a>2*e?'wr':'dim','diperbarui '+ago2(a),(failed?'Percobaan terakhir gagal: '+f.err+'. ':'')+'Terakhir berhasil '+new Date(f.t).toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour12:false})+' WIB']}

/* ---------- jam & status ---------- */
every('jam',1000,()=>{$('#clock').textContent=new Date().toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour12:false})+' WIB';
 for(const el of document.querySelectorAll('[data-age]')){if(!el.offsetParent)continue;const [l,t,ti]=freshState(el.dataset.age);setText(el,'· '+t);setCls(el,'age '+l);if(el.title!==ti)el.title=ti}
 const lag=$('#lag');if(lag)setText(lag,FR.ws&&FR.ws.t&&Date.now()-FR.ws.t>3000?' · data '+ago2(Date.now()-FR.ws.t):'')},{delay:0});
/* klik status di header → ringkasan semua sumber */
function showSources(){const rows=Object.keys(FR_NAME).filter(k=>FR[k]).map(k=>{const [l,t,ti]=freshState(k);return '<div><b>'+esc(FR_NAME[k])+'</b>: <span class="'+(l==='dim'?'up':l)+'">'+esc(t)+'</span>'+(ti&&l!=='dim'?'<br><span class="dim">'+esc(ti)+'</span>':'')+'</div>'});
 toast('<b>STATUS SUMBER DATA</b>'+(rows.join('')||'<div>Belum ada data.</div>'),'',true)}
$('#stat').addEventListener('click',showSources);$('#stat').addEventListener('keydown',e=>{if(e.key==='Enter')showSources()});
const CONN_TX={ok:'LIVE',stale:'TERTUNDA',wait:'MENYAMBUNG',bad:'TERPUTUS',off:'OFFLINE'};
function setConn(s){$('#dot').className='dot '+(s==='ok'?'ok':s==='bad'||s==='off'?'bad':'');$('#conn').textContent=CONN_TX[s]||CONN_TX.wait}
