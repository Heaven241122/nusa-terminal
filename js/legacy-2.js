'use strict';
/* =====================================================================
   NUSA PRO — mesin grafik, indikator, replay, profil volume, peringatan,
   dan penyaring. Data mentah gratis dari Binance (REST + WebSocket).
   ===================================================================== */
const LW=()=>window.LightweightCharts;
const NATIVE=['1s','1m','3m','5m','15m','30m','1h','2h','4h','6h','8h','12h','1d','3d','1w','1M'];
const UNIT={s:1,m:60,h:3600,d:86400,w:604800};
const MAXBARS=50000,MAXBASE=200000;
const COL=['#36c5f0','#f2b84b','#c77dff','#ff8fab','#7bd389','#ffd166','#4cc9f0','#f4978e','#a0c4ff','#e9ff70'];
const P={panes:[],active:0,layout:1,sent:new Set(),uid:1,conn:null};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ivName=v=>v.replace(/^(\d+)s$/,'$1 dtk').replace(/^(\d+)m$/,'$1 mnt').replace(/^(\d+)h$/,'$1 jam').replace(/^(\d+)d$/,'$1 hari').replace(/^(\d+)w$/,'$1 mgg').replace(/^(\d+)M$/,'$1 bln');

/* ---------- toast & bunyi ---------- */
function toast(msg,kind){const box=$('#toasts');while(box.children.length>=5)box.firstElementChild.remove();const d=document.createElement('div');d.className='toast '+(kind||'');d.innerHTML=msg;box.appendChild(d);setTimeout(()=>{d.style.opacity='0';setTimeout(()=>d.remove(),400)},kind==='al'?12000:4000)}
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

/* ---------- matematika indikator (tahan NaN) ---------- */
const NA=n=>new Array(n).fill(NaN);
function sma(x,n){const r=NA(x.length);let s=0,bad=0;for(let i=0;i<x.length;i++){const v=x[i];if(isNaN(v))bad++;else s+=v;if(i>=n){const u=x[i-n];if(isNaN(u))bad--;else s-=u}if(i>=n-1&&!bad)r[i]=s/n}return r}
function emaK(x,n,k){const r=NA(x.length);let prev=NaN,cnt=0,s=0;for(let i=0;i<x.length;i++){const v=x[i];if(isNaN(v)){if(!isNaN(prev))r[i]=prev;continue}
 if(isNaN(prev)){s+=v;if(++cnt===n){prev=s/n;r[i]=prev}}else{prev=v*k+prev*(1-k);r[i]=prev}}return r}
const ema=(x,n)=>emaK(x,n,2/(n+1)),rma=(x,n)=>emaK(x,n,1/n);
function wma(x,n){const r=NA(x.length),d=n*(n+1)/2;for(let i=n-1;i<x.length;i++){let s=0,ok=true;for(let j=0;j<n;j++){const v=x[i-j];if(isNaN(v)){ok=false;break}s+=v*(n-j)}if(ok)r[i]=s/d}return r}
function stdev(x,n){const r=NA(x.length);let s=0,q=0,bad=0;for(let i=0;i<x.length;i++){const v=x[i];if(isNaN(v))bad++;else{s+=v;q+=v*v}if(i>=n){const u=x[i-n];if(isNaN(u))bad--;else{s-=u;q-=u*u}}if(i>=n-1&&!bad){const m=s/n;r[i]=Math.sqrt(Math.max(0,q/n-m*m))}}return r}
function hh(x,n){const r=NA(x.length);for(let i=n-1;i<x.length;i++){let m=-Infinity;for(let j=i-n+1;j<=i;j++)if(x[j]>m)m=x[j];r[i]=m}return r}
function ll(x,n){const r=NA(x.length);for(let i=n-1;i<x.length;i++){let m=Infinity;for(let j=i-n+1;j<=i;j++)if(x[j]<m)m=x[j];r[i]=m}return r}
function rsi(x,n){const L=x.length,g=NA(L),d=NA(L);for(let i=1;i<L;i++){const ch=x[i]-x[i-1];if(!isNaN(ch)){g[i]=Math.max(ch,0);d[i]=Math.max(-ch,0)}}
 const ag=rma(g,n),al=rma(d,n);return ag.map((v,i)=>isNaN(v)||isNaN(al[i])?NaN:al[i]===0?100:100-100/(1+v/al[i]))}
function trueRange(c){const L=c.c.length,r=NA(L);for(let i=0;i<L;i++)r[i]=i?Math.max(c.h[i]-c.l[i],Math.abs(c.h[i]-c.c[i-1]),Math.abs(c.l[i]-c.c[i-1])):c.h[i]-c.l[i];return r}
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
function supertrend(c,n,m){const L=c.c.length,atr=rma(trueRange(c),n),up=NA(L),dn=NA(L);let fu=NaN,fl=NaN,dir=1;
 for(let i=0;i<L;i++){if(isNaN(atr[i]))continue;const mid=(c.h[i]+c.l[i])/2,bu=mid+m*atr[i],bl=mid-m*atr[i];
  fu=isNaN(fu)||bu<fu||c.c[i-1]>fu?bu:fu;fl=isNaN(fl)||bl>fl||c.c[i-1]<fl?bl:fl;
  if(dir===1&&c.c[i]<fl)dir=-1;else if(dir===-1&&c.c[i]>fu)dir=1;if(dir===1)up[i]=fl;else dn[i]=fu}return [up,dn]}
function adx(c,n){const L=c.c.length,pdm=NA(L),mdm=NA(L);for(let i=1;i<L;i++){const u=c.h[i]-c.h[i-1],d=c.l[i-1]-c.l[i];pdm[i]=u>d&&u>0?u:0;mdm[i]=d>u&&d>0?d:0}
 const tr=rma(trueRange(c).map((v,i)=>i?v:NaN),n),p=rma(pdm,n),m=rma(mdm,n),pdi=p.map((v,i)=>100*v/tr[i]),mdi=m.map((v,i)=>100*v/tr[i]);
 const dx=pdi.map((v,i)=>{const s=v+mdi[i];return s?100*Math.abs(v-mdi[i])/s:0});return [rma(dx,n),pdi,mdi]}
function vwapD(c){const L=c.c.length,r=NA(L);let pv=0,vv=0,day=-1;for(let i=0;i<L;i++){const d=Math.floor((c.t[i]+TZ)/86400);if(d!==day){day=d;pv=0;vv=0}const tp=(c.h[i]+c.l[i]+c.c[i])/3;pv+=tp*c.v[i];vv+=c.v[i];r[i]=vv?pv/vv:tp}return r}

/* definisi indikator: ov=di grafik harga, src=bisa memakai sumber lain, out=nama keluaran, kind per keluaran */
const IND={
 sma:{n:'SMA (rata-rata sederhana)',ov:1,src:1,p:{len:20},out:['SMA'],f:(c,p)=>[sma(c.s,p.len)]},
 ema:{n:'EMA (rata-rata eksponensial)',ov:1,src:1,p:{len:50},out:['EMA'],f:(c,p)=>[ema(c.s,p.len)]},
 wma:{n:'WMA (rata-rata berbobot)',ov:1,src:1,p:{len:20},out:['WMA'],f:(c,p)=>[wma(c.s,p.len)]},
 hma:{n:'Hull MA',ov:1,src:1,p:{len:21},out:['HMA'],f:(c,p)=>{const h=Math.max(1,Math.round(p.len/2)),a=wma(c.s,h),b=wma(c.s,p.len);return [wma(a.map((v,i)=>2*v-b[i]),Math.max(1,Math.round(Math.sqrt(p.len))))]}},
 bb:{n:'Bollinger Bands',ov:1,src:1,p:{len:20,mult:2},out:['Tengah','Atas','Bawah'],f:(c,p)=>{const m=sma(c.s,p.len),sd=stdev(c.s,p.len);return [m,m.map((v,i)=>v+p.mult*sd[i]),m.map((v,i)=>v-p.mult*sd[i])]}},
 kc:{n:'Keltner Channel',ov:1,p:{len:20,mult:2},out:['Tengah','Atas','Bawah'],f:(c,p)=>{const m=ema(c.c,p.len),a=rma(trueRange(c),p.len);return [m,m.map((v,i)=>v+p.mult*a[i]),m.map((v,i)=>v-p.mult*a[i])]}},
 don:{n:'Donchian Channel',ov:1,p:{len:20},out:['Atas','Tengah','Bawah'],f:(c,p)=>{const a=hh(c.h,p.len),b=ll(c.l,p.len);return [a,a.map((v,i)=>(v+b[i])/2),b]}},
 vwap:{n:'VWAP harian',ov:1,p:{},out:['VWAP'],f:c=>[vwapD(c)]},
 st:{n:'Supertrend',ov:1,p:{len:10,mult:3},out:['Naik','Turun'],cols:['#2fd17c','#ff5d5d'],f:(c,p)=>supertrend(c,p.len,p.mult)},
 em:{n:'Perkiraan pergerakan (expected move)',ov:1,p:{len:20,ke_depan:10},out:['Batas atas','Batas bawah'],f:(c,p)=>{const L=c.c.length,lr=NA(L);for(let i=1;i<L;i++)lr[i]=Math.log(c.c[i]/c.c[i-1]);const sd=stdev(lr,p.len),k=Math.sqrt(p.ke_depan);return [c.c.map((v,i)=>v*Math.exp(sd[i]*k)),c.c.map((v,i)=>v*Math.exp(-sd[i]*k))]}},
 rsi:{n:'RSI',ov:0,src:1,p:{len:14},out:['RSI'],lv:[70,30],f:(c,p)=>[rsi(c.s,p.len)]},
 macd:{n:'MACD',ov:0,src:1,p:{cepat:12,lambat:26,sinyal:9},out:['MACD','Sinyal','Histogram'],hist:[2],f:(c,p)=>{const m=sub(ema(c.s,p.cepat),ema(c.s,p.lambat)),s=ema(m,p.sinyal);return [m,s,sub(m,s)]}},
 stoch:{n:'Stochastic',ov:0,p:{k:14,d:3,halus:3},out:['%K','%D'],lv:[80,20],f:(c,p)=>{const a=hh(c.h,p.k),b=ll(c.l,p.k),raw=c.c.map((v,i)=>a[i]===b[i]?50:100*(v-b[i])/(a[i]-b[i])),k=sma(raw,p.halus);return [k,sma(k,p.d)]}},
 srsi:{n:'Stochastic RSI',ov:0,src:1,p:{rsi:14,stoch:14,k:3,d:3},out:['%K','%D'],lv:[80,20],f:(c,p)=>{const r=rsi(c.s,p.rsi),a=hh(r,p.stoch),b=ll(r,p.stoch),raw=r.map((v,i)=>a[i]===b[i]?50:100*(v-b[i])/(a[i]-b[i])),k=sma(raw,p.k);return [k,sma(k,p.d)]}},
 adx:{n:'ADX / DMI',ov:0,p:{len:14},out:['ADX','+DI','-DI'],lv:[25],f:(c,p)=>adx(c,p.len)},
 atr:{n:'ATR (rentang rata-rata)',ov:0,p:{len:14},out:['ATR'],f:(c,p)=>[rma(trueRange(c),p.len)]},
 cci:{n:'CCI',ov:0,p:{len:20},out:['CCI'],lv:[100,-100],f:(c,p)=>{const tp=c.c.map((v,i)=>(c.h[i]+c.l[i]+v)/3),m=sma(tp,p.len),r=NA(tp.length);for(let i=p.len-1;i<tp.length;i++){let md=0;for(let j=i-p.len+1;j<=i;j++)md+=Math.abs(tp[j]-m[i]);md/=p.len;r[i]=md?(tp[i]-m[i])/(.015*md):0}return [r]}},
 mfi:{n:'MFI (arus uang)',ov:0,p:{len:14},out:['MFI'],lv:[80,20],f:(c,p)=>{const L=c.c.length,tp=c.c.map((v,i)=>(c.h[i]+c.l[i]+v)/3),r=NA(L);for(let i=p.len;i<L;i++){let a=0,b=0;for(let j=i-p.len+1;j<=i;j++){const f=tp[j]*c.v[j];if(tp[j]>tp[j-1])a+=f;else if(tp[j]<tp[j-1])b+=f}r[i]=b?100-100/(1+a/b):100}return [r]}},
 wr:{n:'Williams %R',ov:0,p:{len:14},out:['%R'],lv:[-20,-80],f:(c,p)=>{const a=hh(c.h,p.len),b=ll(c.l,p.len);return [c.c.map((v,i)=>a[i]===b[i]?-50:-100*(a[i]-v)/(a[i]-b[i]))]}},
 roc:{n:'ROC (laju perubahan %)',ov:0,src:1,p:{len:12},out:['ROC'],lv:[0],f:(c,p)=>[c.s.map((v,i)=>i>=p.len?100*(v-c.s[i-p.len])/c.s[i-p.len]:NaN)]},
 mom:{n:'Momentum',ov:0,src:1,p:{len:10},out:['MOM'],lv:[0],f:(c,p)=>[c.s.map((v,i)=>i>=p.len?v-c.s[i-p.len]:NaN)]},
 std:{n:'Simpangan baku',ov:0,src:1,p:{len:20},out:['StDev'],f:(c,p)=>[stdev(c.s,p.len)]},
 obv:{n:'OBV',ov:0,p:{},out:['OBV'],f:c=>{let s=0;return [c.c.map((v,i)=>(i&&(v>c.c[i-1]?s+=c.v[i]:v<c.c[i-1]?s-=c.v[i]:0),s))]}},
 delta:{n:'Delta volume (orderflow)',ov:0,p:{},out:['Delta'],hist:[0],f:c=>[c.v.map((v,i)=>2*c.bv[i]-v)]},
 cvd:{n:'CVD — delta kumulatif (orderflow)',ov:0,p:{},out:['CVD'],f:c=>{let s=0;return [c.v.map((v,i)=>s+=2*c.bv[i]-v)]}},
 bsr:{n:'Rasio beli agresif %',ov:0,p:{len:1},out:['Beli %'],lv:[50],f:(c,p)=>{const a=sma(c.bv,p.len),b=sma(c.v,p.len);return [a.map((v,i)=>b[i]?100*v/b[i]:NaN)]}},
 vma:{n:'Volume + rata-rata',ov:0,p:{len:20},out:['Volume','Rata-rata'],hist:[0],f:(c,p)=>[c.v.slice(),sma(c.v,p.len)]}
};
const SRC=[['close','Close'],['open','Open'],['high','High'],['low','Low'],['hl2','(H+L)/2'],['hlc3','(H+L+C)/3'],['ohlc4','(O+H+L+C)/4'],['volume','Volume']];

/* ---------- pane (satu grafik) ---------- */
const DEF_SYMS=['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','DOGEUSDT','ADAUSDT','LINKUSDT','AVAXUSDT','SUIUSDT','TRXUSDT','LTCUSDT','DOTUSDT','NEARUSDT','APTUSDT','PAXGUSDT'];
function defCfg(i){return{sym:DEF_SYMS[i%DEF_SYMS.length],iv:i===0?'15m':['1h','4h','5m','1d','15m','1h','4h'][(i-1)%7],type:'candle',vol:true,vp:false,pat:false,inds:i===0?[{id:'a1',type:'ema',p:{len:50},src:'close'},{id:'a2',type:'rsi',p:{len:14},src:'close'}]:[]}}
function saveP(){try{localStorage.setItem('nt-pro',JSON.stringify({layout:P.layout,active:P.active,panes:P.panes.map(p=>p.cfg)}))}catch(e){}}
function loadP(){try{return JSON.parse(localStorage.getItem('nt-pro')||'null')}catch(e){return null}}
function parseSym(raw){let v=String(raw||'').toUpperCase().replace(/\s+/g,'');if(!v)return null;
 const norm=t=>t.endsWith('USDT')?t:t+'USDT';const m=v.match(/^([A-Z0-9]+)([\/\*\+\-])([A-Z0-9]+)$/);
 if(m)return{label:norm(m[1])+m[2]+norm(m[3]),a:norm(m[1]),b:norm(m[3]),op:m[2]};
 if(!/^[A-Z0-9]+$/.test(v))return null;return{label:norm(v),a:norm(v)}}
const OPF={'/':(a,b)=>a/b,'*':(a,b)=>a*b,'+':(a,b)=>a+b,'-':(a,b)=>a-b};

function newPane(cfg){const p={id:P.uid++,cfg,base:[],baseB:[],bars:[],shown:[],series:[],load:0,old:false,olding:false,rT:0,vT:0,replay:null};
 const el=document.createElement('div');el.className='pp';
 el.innerHTML='<div class="pph"><b class="pps"></b><span class="ppi dim"></span><span class="ppp"></span><span class="ppc"></span><span class="ppo dim"></span><span class="ppx" title="Tutup grafik ini">×</span></div><div class="ppb"><canvas class="vpc"></canvas><div class="ppm"></div></div>';
 p.el=el;p.box=el.querySelector('.ppb');p.vpc=el.querySelector('.vpc');p.msg=el.querySelector('.ppm');
 el.addEventListener('pointerdown',()=>setActive(P.panes.indexOf(p)),true);
 el.querySelector('.ppx').onclick=e=>{e.stopPropagation();if(P.panes.length>1){const i=P.panes.indexOf(p);P.panes.splice(i,1);destroyPane(p);P.layout=P.panes.length;$('#p-lay').value=String(closestLay(P.layout));if(P.active>=P.panes.length)P.active=P.panes.length-1;layoutGrid();saveP();syncToolbar()}};
 return p}
function closestLay(n){return [1,2,3,4,6,8,9,12,16].find(x=>x>=n)||16}
function destroyPane(p){p.dead=true;p.load++;clearTimeout(p.rT);if(p.vpq)cancelAnimationFrame(p.vpq);p.ro&&p.ro.disconnect();clearInterval(p.replay&&p.replay.timer);try{p.chart&&p.chart.remove()}catch(e){}p.chart=null;p.el.remove();p.cfg.__dead=true;syncSubs()}

function mkChart(p){const L=LW();if(!L){p.msg.textContent='Pustaka grafik tidak termuat. Periksa koneksi internet lalu muat ulang.';return}
 p.chart=L.createChart(p.box,{autoSize:true,layout:{background:{color:'transparent'},textColor:'#7d8996',fontFamily:'ui-monospace,Menlo,Consolas,monospace',fontSize:11,panes:{separatorColor:'#1c242e',separatorHoverColor:'rgba(54,197,240,.25)',enableResize:true}},
  grid:{vertLines:{color:'#11171e'},horzLines:{color:'#11171e'}},timeScale:{timeVisible:true,secondsVisible:false,borderColor:'#1c242e',rightOffset:8},rightPriceScale:{borderColor:'#1c242e'},crosshair:{mode:0},localization:{locale:'id-ID',priceFormatter:pfmt}});
 p.chart.timeScale().subscribeVisibleLogicalRangeChange(r=>{schedVP(p);if(r&&r.from<15)loadOlder(p)});
 p.chart.subscribeClick(par=>{if(p.replay&&p.replay.picking&&par.logical!=null){p.replay.idx=clamp(Math.round(par.logical),5,p.bars.length-1);p.replay.picking=false;renderFull(p);syncToolbar()}});
 p.chart.subscribeCrosshairMove(par=>{const o=p.el.querySelector('.ppo');if(!par||par.logical==null||!p.shown.length){o.textContent='';return}
  const b=p.shown[clamp(Math.round(par.logical),0,p.shown.length-1)];if(!b)return;o.textContent='O '+pxu(b.o)+' H '+pxu(b.h)+' L '+pxu(b.l)+' C '+pxu(b.c)+(b.v?' V '+qf(b.v):'')});
 p.ro=new ResizeObserver(()=>schedVP(p));p.ro.observe(p.box)}
function pfmt(v){const a=Math.abs(v);if(a>=1e9)return nf(v/1e9,2)+' M';if(a>=1e6)return nf(v/1e6,2)+' jt';return nf(v,a>=10?2:a>=1?3:a>=.01?5:a>=.0001?7:9)}

function mainDef(type){const L=LW();return type==='bar'?[L.BarSeries,{upColor:'#2fd17c',downColor:'#ff5d5d',thinBars:false}]:type==='line'?[L.LineSeries,{color:'#36c5f0',lineWidth:2}]:
 type==='area'?[L.AreaSeries,{lineColor:'#36c5f0',topColor:'rgba(54,197,240,.28)',bottomColor:'rgba(54,197,240,0)',lineWidth:2}]:
 [L.CandlestickSeries,{upColor:'#2fd17c',downColor:'#ff5d5d',borderVisible:false,wickUpColor:'#2fd17c',wickDownColor:'#ff5d5d'}]}
function precFor(v){const a=Math.abs(v);return a>=1000?2:a>=10?3:a>=1?4:a>=.01?5:a>=.0001?7:9}

/* bangun ulang semua seri (dipanggil saat tipe/indikator/simbol berubah) */
function buildSeries(p){const ch=p.chart;if(!ch)return;const L=LW();
 for(const s of p.series)try{ch.removeSeries(s.s)}catch(e){}p.series=[];p.mark=null;
 if(p.main)try{ch.removeSeries(p.main)}catch(e){}if(p.volS)try{ch.removeSeries(p.volS)}catch(e){}p.main=p.volS=null;
 while(ch.panes().length>1)ch.removePane(ch.panes().length-1);
 const [d,o]=mainDef(p.cfg.type);p.main=ch.addSeries(d,o,0);
 if(p.cfg.vol&&!p.cfg.sp){p.volS=ch.addSeries(L.HistogramSeries,{priceFormat:{type:'volume'},priceScaleId:'vol',lastValueVisible:false,priceLineVisible:false},0);ch.priceScale('vol',0).applyOptions({scaleMargins:{top:.82,bottom:0}})}
 if(p.cfg.pat)p.mark=L.createSeriesMarkers(p.main,[]);
 // indikator: tentukan pane
 const paneOf={};let next=1,ci=0;
 for(const ind of p.cfg.inds){const def=IND[ind.type];if(!def)continue;let pi;
  if(def.ov){const m=/^i(\w+)\.(\d+)$/.exec(ind.src||'');pi=m&&paneOf[m[1]]!=null?paneOf[m[1]]:0}else pi=next++;paneOf[ind.id]=pi;
  while(ch.panes().length<=pi)ch.addPane(true);
  const volScale=def.ov&&ind.src==='volume'&&pi===0;
  def.out.forEach((nm,k)=>{const color=(ind.cols&&ind.cols[k])||(def.cols&&def.cols[k])||COL[(ci+k)%COL.length];const hist=def.hist&&def.hist.includes(k);
   const opt={color,lineWidth:k===0?2:1,priceLineVisible:false,lastValueVisible:true,title:k===0?(def.out.length>1?nm:labelInd(ind)):nm};
   if(volScale)opt.priceScaleId='vol';
   const ho={color,priceLineVisible:false,title:nm};if(volScale)ho.priceScaleId='vol';const s=ch.addSeries(hist?L.HistogramSeries:L.LineSeries,hist?ho:opt,pi);
   if(k===0&&def.lv)def.lv.forEach(v=>s.createPriceLine({price:v,color:'#3a4654',lineWidth:1,lineStyle:2,axisLabelVisible:false}));
   p.series.push({s,ind,k,hist,color})});ci+=def.out.length}
 const ps=ch.panes();ps.forEach((pn,i)=>pn.setStretchFactor(i===0?Math.max(3,(ps.length-1)*.85):1));
 alertLines(p)}
function labelInd(ind){const d=IND[ind.type];const pv=Object.values(ind.p||{});return d.out[0]+(pv.length?'('+pv.join(',')+')':'')+(ind.src&&ind.src!=='close'&&d.src?' dari '+srcName(ind.src):'')}

/* ---------- data per pane ---------- */
function paneSyms(p){const s=p.cfg.sp||{a:p.cfg.sym};return s.b?[s.a,s.b]:[s.a]}
function streamsOf(p){if(p.cfg.__dead)return [];const iv=p.iv;if(!iv)return [];return paneSyms(p).map(s=>s.toLowerCase()+(iv.kind==='time'?'@kline_'+iv.base:'@aggTrade'))}
async function fetchK(sym,base,limit,end){return (await B('/api/v3/klines?symbol='+sym+'&interval='+base+'&limit='+limit+(end?'&endTime='+end:''))).map(kp)}
async function fetchPages(sym,base,pages,end){let out=[];for(let i=0;i<pages;i++){const k=await fetchK(sym,base,1000,end);if(!k.length)break;out=k.concat(out);end=k[0].t*1000-1;if(k.length<1000)break}return out}
function combine(A,Bb,op){const f=OPF[op],m=new Map(Bb.map(b=>[b.t,b])),out=[];
 for(const a of A){const b=m.get(a.t);if(!b)continue;const o=f(a.o,b.o),c=f(a.c,b.c),x=f(a.h,b.h),y=f(a.l,b.l);out.push({t:a.t,o,h:Math.max(o,c,x,y),l:Math.min(o,c,x,y),c,v:0,bv:0})}return out}

async function loadPane(p){const id=++p.load,cfg=p.cfg;p.msg.textContent='Memuat data…';p.msg.style.display='';p.old=false;p.replay&&clearInterval(p.replay.timer);p.replay=null;
 let iv=parseIv(cfg.iv);if(!iv){iv=parseIv('15m');cfg.iv='15m'}
 const sp=parseSym(cfg.sym)||parseSym('BTC');cfg.sp=sp.b?sp:null;cfg.sym=sp.label;
 if(cfg.sp&&iv.kind!=='time'){toast('Grafik spread hanya untuk interval waktu. Diganti ke 15 menit.');iv=parseIv('15m');cfg.iv='15m'}
 p.iv=iv;p.base=[];p.baseB=[];p.bars=[];p.builder=null;syncSubs();buildSeries(p);header(p);
 try{
  if(iv.kind==='time'){const pages=clamp(Math.ceil(700*iv.agg/1000),1,iv.base==='1s'?6:8);
   if(cfg.sp){const [a,b]=await Promise.all([fetchPages(sp.a,iv.base,pages),fetchPages(sp.b,iv.base,pages)]);if(id!==p.load)return;p.base=a;p.baseB=b;p.bars=aggregate(combine(a,b,sp.op),iv)}
   else{const a=await fetchPages(sp.a,iv.base,pages);if(id!==p.load)return;p.base=a;p.bars=aggregate(a,iv)}}
  else if(iv.kind==='tick'){const last=await B('/api/v3/aggTrades?symbol='+sp.a+'&limit=1000');if(id!==p.load)return;let all=last;
   const pages=clamp(Math.ceil(iv.n*250/1000)-1,2,30);if(last.length){const first=last[0].a,reqs=[];for(let i=1;i<=pages;i++){const from=first-i*1000;if(from<0)break;reqs.push(B('/api/v3/aggTrades?symbol='+sp.a+'&limit=1000&fromId='+from).catch(()=>[]))}
    const got=await Promise.all(reqs);if(id!==p.load)return;all=got.reverse().flat().concat(last);const seen=new Set();all=all.filter(x=>!seen.has(x.a)&&seen.add(x.a)).sort((x,y)=>x.a-y.a)}
   const tb=tickBuilder(iv.n);for(const x of all)tb.feed(x.T/1000,+x.p,+x.q,!x.m);p.builder=tb;p.bars=tb.bars;p.lastAgg=all.length?all[all.length-1].a:0}
  else{const k=await fetchPages(sp.a,'1m',5);if(id!==p.load)return;if(!k.length)throw 0;const size=iv.pct?k[k.length-1].c*iv.size/100:iv.size;
   const rb=rangeBuilder(size);for(const b of k){const half=b.v/2,hb=b.bv/2;rb.feed(b.t,b.o,0,false);if(b.c>=b.o){rb.feed(b.t+15,b.l,half,hb>half/2);rb.feed(b.t+30,b.h,half,true)}else{rb.feed(b.t+15,b.h,half,true);rb.feed(b.t+30,b.l,half,false)}rb.feed(b.t+45,b.c,0,false)}
   p.builder=rb;p.bars=rb.bars;p.rangeSize=size}
  if(!p.bars.length)throw 0;
  const pr=precFor(p.bars[p.bars.length-1].c);p.main.applyOptions({priceFormat:{type:'price',precision:pr,minMove:Math.pow(10,-pr)}});
  p.chart.applyOptions({timeScale:{secondsVisible:iv.kind!=='time'||iv.sec<60&&!iv.months}});
  p.msg.style.display='none';renderFull(p);p.chart.timeScale().scrollToRealTime();
  if(iv.kind==='range')p.msg.textContent='';
 }catch(e){if(id===p.load){p.msg.textContent='Data tidak bisa dimuat. Periksa simbol ('+esc(cfg.sym)+') atau koneksi.';p.msg.style.display=''}}}

async function loadOlder(p){if(p.dead||!p.iv||p.iv.kind!=='time'||p.olding||p.old||p.replay||!p.base.length||p.bars.length>=MAXBARS||p.base.length>=MAXBASE)return;p.olding=true;const id=p.load;
 try{const pages=clamp(Math.ceil(500*p.iv.agg/1000),1,5),sp=p.cfg.sp,end=p.base[0].t*1000-1;
  let a,b;if(sp){[a,b]=await Promise.all([fetchPages(sp.a,p.iv.base,pages,end),fetchPages(sp.b,p.iv.base,pages,p.baseB[0].t*1000-1)])}else a=await fetchPages(p.cfg.sp?sp.a:p.cfg.sym,p.iv.base,pages,end);
  if(id!==p.load||p.dead)return;if(!a.length){p.old=true;return}
  const before=p.bars.length,r=p.chart.timeScale().getVisibleLogicalRange();p.base=a.concat(p.base);if(sp)p.baseB=b.concat(p.baseB);
  p.bars=aggregate(sp?combine(p.base,p.baseB,sp.op):p.base,p.iv);renderFull(p);const add=p.bars.length-before;
  if(r)p.chart.timeScale().setVisibleLogicalRange({from:r.from+add,to:r.to+add});header(p)}
 catch(e){}finally{p.olding=false}}

/* data langsung */
function onProMsg(st,d){for(const p of P.panes){if(!p.iv||!(p.streams||[]).includes(st))continue;
 if(d.e==='kline'){const k=d.k,bar={t:k.t/1000,o:+k.o,h:+k.h,l:+k.l,c:+k.c,v:+k.v,bv:+k.V};if(k.i!==p.iv.base)continue;
  const sp=p.cfg.sp,arr=sp&&d.s===sp.b?p.baseB:p.base;if(!arr.length)continue;const last=arr[arr.length-1];
  if(last.t===bar.t)arr[arr.length-1]=bar;else if(bar.t>last.t)arr.push(bar);else continue;
  let src;if(sp){const a=p.base[p.base.length-1],b=p.baseB[p.baseB.length-1];if(!a||!b||a.t!==b.t)continue;src=combine([a],[b],sp.op)[0]}else src=bar;
  const kb=bucketOf(src.t,p.iv),lb=p.bars[p.bars.length-1];
  if(lb&&lb.t===kb){if(p.iv.agg===1)Object.assign(lb,src);else{let j=p.base.length-1;const parts=[];if(sp){parts.push(src)}else{while(j>=0&&bucketOf(p.base[j].t,p.iv)===kb)parts.unshift(p.base[j--])}
    if(sp){lb.h=Math.max(lb.h,src.h);lb.l=Math.min(lb.l,src.l);lb.c=src.c}else{const g=aggregate(parts,p.iv)[0];Object.assign(lb,g)}}}
  else if(!lb||kb>lb.t)p.bars.push(Object.assign({},src,{t:kb}));
 }else if(d.e==='aggTrade'&&p.builder){if(d.a<=(p.lastAgg||0))continue;p.lastAgg=d.a;p.builder.feed(d.T/1000,+d.p,+d.q,!d.m)}
 schedLast(p)}}
function schedLast(p){if(p.rT)return;p.rT=setTimeout(()=>{p.rT=0;renderLast(p)},250)}

/* ---------- render ---------- */
const TT=t=>t+TZ;
function haOf(b){const r=[];let po,pc;for(let i=0;i<b.length;i++){const x=b[i],c=(x.o+x.h+x.l+x.c)/4,o=i?(po+pc)/2:(x.o+x.c)/2;r.push({time:TT(x.t),open:o,high:Math.max(x.h,o,c),low:Math.min(x.l,o,c),close:c});po=o;pc=c}return r}
function mainData(p,b){const t=p.cfg.type;if(t==='line'||t==='area')return b.map(x=>({time:TT(x.t),value:x.c}));if(t==='heikin')return haOf(b);
 const d=b.map(x=>({time:TT(x.t),open:x.o,high:x.h,low:x.l,close:x.c}));
 if(t==='volc'){const av=sma(b.map(x=>x.v),20);d.forEach((x,i)=>{const r=av[i]?clamp(b[i].v/av[i],.15,2.2):1,a=clamp(.18+.37*r,.18,1).toFixed(2),up=x.close>=x.open;x.color=up?'rgba(47,209,124,'+a+')':'rgba(255,93,93,'+a+')';x.wickColor=x.color})}
 return d}
const volD=x=>({time:TT(x.t),value:x.v,color:x.c>=x.o?'rgba(47,209,124,.35)':'rgba(255,93,93,.35)'});
function ctxOf(b){return{t:b.map(x=>x.t),o:b.map(x=>x.o),h:b.map(x=>x.h),l:b.map(x=>x.l),c:b.map(x=>x.c),v:b.map(x=>x.v),bv:b.map(x=>x.bv)}}
function srcArr(c,src,res){switch(src){case 'open':return c.o;case 'high':return c.h;case 'low':return c.l;case 'volume':return c.v;
 case 'hl2':return c.h.map((v,i)=>(v+c.l[i])/2);case 'hlc3':return c.h.map((v,i)=>(v+c.l[i]+c.c[i])/3);case 'ohlc4':return c.h.map((v,i)=>(v+c.l[i]+c.c[i]+c.o[i])/4)}
 const m=/^i(\w+)\.(\d+)$/.exec(src||'');if(m&&res[m[1]])return res[m[1]][+m[2]]||c.c;return c.c}
function computeInds(p,b){const c=ctxOf(b),res={};for(const ind of p.cfg.inds){const def=IND[ind.type];if(!def)continue;
 const p2={};for(const k in def.p)p2[k]=Math.max(k==='mult'?0.1:1,+((ind.p||{})[k]??def.p[k])||def.p[k]);
 try{res[ind.id]=def.f(Object.assign({s:srcArr(c,ind.src,res)},c),p2)}catch(e){res[ind.id]=def.out.map(()=>NA(b.length))}}return res}
function pt(t,v,hist,color){if(!isFinite(v))return{time:t};const o={time:t,value:v};if(hist)o.color=v>=0?'rgba(47,209,124,.55)':'rgba(255,93,93,.55)';return o}
function renderFull(p){if(!p.main||p.dead)return;const b=p.replay?p.bars.slice(0,p.replay.idx+1):p.bars;p.shown=b;p.nShown=b.length;
 p.main.setData(mainData(p,b));if(p.volS)p.volS.setData(b.map(volD));
 const res=computeInds(p,b);for(const s of p.series){const arr=(res[s.ind.id]||[])[s.k]||[];s.s.setData(b.map((x,i)=>pt(TT(x.t),arr[i],s.hist&&s.ind.type!=='vma',s.color)))}
 if(p.mark)p.mark.setMarkers(patterns(b));header(p);schedVP(p)}
function renderLast(p){if(!p.main||p.dead||!p.bars.length)return;if(p.replay){header(p);return}
 if(p.bars.length-p.nShown!==0&&p.bars.length-p.nShown!==1||p.cfg.type==='volc'){renderFull(p);return}
 const b=p.bars;p.shown=b;const n=b.length,newBar=n!==p.nShown;p.nShown=n;const last=b[n-1];
 const md=p.cfg.type==='heikin'?haOf(b.slice(-300)).pop():mainData(p,[last])[0];
 try{p.main.update(md);if(p.volS)p.volS.update(volD(last));
  const tn=Date.now();if(p.series.length&&(newBar||tn-(p.iT||0)>1000)){p.iT=tn;const res=computeInds(p,b);
   for(const s of p.series){const arr=(res[s.ind.id]||[])[s.k]||[];if(newBar&&n>1)s.s.update(pt(TT(b[n-2].t),arr[n-2],s.hist&&s.ind.type!=='vma'));s.s.update(pt(TT(last.t),arr[n-1],s.hist&&s.ind.type!=='vma'))}}
  if(p.mark&&newBar)p.mark.setMarkers(patterns(b))}catch(e){renderFull(p)}
 header(p);if(now()-p.vT>1000)schedVP(p)}
const now=()=>Date.now();
function header(p){const h=p.el;h.querySelector('.pps').textContent=p.cfg.sp?p.cfg.sym:p.cfg.sym.replace(/USDT$/,'/USDT');
 const iv=p.iv,tn={candle:'Candle',bar:'Bar',line:'Garis',area:'Area',heikin:'Heikin Ashi',volc:'Candle volume'}[p.cfg.type];
 h.querySelector('.ppi').textContent=(iv?(iv.kind==='tick'?iv.n+' tick':iv.kind==='range'?'Rentang '+iv.label.slice(1)+(p.rangeSize&&iv.pct?' (≈'+pxu(p.rangeSize)+')':''):ivName(iv.label)):'')+' · '+tn+' · '+nf(p.bars.length,0)+' bar'+(p.replay?' · REPLAY':'');
 const b=p.shown.length?p.shown:p.bars,l=b[b.length-1];if(!l)return;const t=p.cfg.sp?null:S.tick.get(p.cfg.sym);
 const pe=h.querySelector('.ppp');pe.textContent=pxu(l.c);pe.className='ppp '+(l.c>=l.o?'up':'dn');const ce=h.querySelector('.ppc');
 if(t&&!p.replay){const c2=chg(t);ce.textContent=pct(c2)+' 24j';ce.className='ppc '+cls(c2)}else{const c2=b.length>1?(l.c-b[0].c)/b[0].c*100:0;ce.textContent=pct(c2)+' di layar';ce.className='ppc '+cls(c2)}}

/* ---------- pola candle otomatis ---------- */
function patterns(b){const m=[],from=Math.max(2,b.length-500);for(let i=from;i<b.length;i++){const x=b[i],y=b[i-1],z=b[i-2],body=Math.abs(x.c-x.o),rng=(x.h-x.l)||1e-12,up=x.h-Math.max(x.c,x.o),lo=Math.min(x.c,x.o)-x.l,yb=Math.abs(y.c-y.o);
 const down=z.c>y.c,upT=z.c<y.c;let r=null;
 if(y.c<y.o&&x.c>x.o&&x.c>=y.o&&x.o<=y.c&&body>yb*1.05)r=['belowBar','#2fd17c','arrowUp','E'];
 else if(y.c>y.o&&x.c<x.o&&x.o>=y.c&&x.c<=y.o&&body>yb*1.05)r=['aboveBar','#ff5d5d','arrowDown','E'];
 else if(down&&lo>=2*body&&up<=body*.5&&body/rng>.04)r=['belowBar','#7bd389','arrowUp','H'];
 else if(upT&&up>=2*body&&lo<=body*.5&&body/rng>.04)r=['aboveBar','#ff8fab','arrowDown','SS'];
 else if(body/rng<.06&&rng>0)r=['aboveBar','#f2b84b','circle',''];
 if(r)m.push({time:TT(x.t),position:r[0],color:r[1],shape:r[2],text:r[3]})}return m}

/* ---------- profil volume (rentang terlihat) ---------- */
function schedVP(p){if(p.vpq||p.dead)return;p.vpq=requestAnimationFrame(()=>{p.vpq=0;p.vT=now();drawVP(p)})}
function drawVP(p){if(p.dead||!p.chart)return;const cv=p.vpc,box=p.box,dpr=window.devicePixelRatio||1,W=box.clientWidth,H=box.clientHeight;if(!W||!H)return;
 if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.width=W+'px';cv.style.height=H+'px'}
 const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);if(!p.cfg.vp||!p.main||!p.chart||!p.shown.length)return;
 const r=p.chart.timeScale().getVisibleLogicalRange();if(!r)return;const b=p.shown,a=clamp(Math.floor(r.from),0,b.length-1),z=clamp(Math.ceil(r.to),0,b.length-1);if(z<=a)return;
 let hi=-Infinity,lo=Infinity;for(let i=a;i<=z;i++){if(b[i].h>hi)hi=b[i].h;if(b[i].l<lo)lo=b[i].l}if(!(hi>lo))return;
 const rows=clamp(Math.round(p.chart.paneSize(0).height/14),12,60),step=(hi-lo)/rows,buy=new Float64Array(rows),sell=new Float64Array(rows);
 for(let i=a;i<=z;i++){const x=b[i];if(!x.v)continue;const r0=clamp(Math.floor((x.l-lo)/step),0,rows-1),r1=clamp(Math.floor((x.h-lo)/step),0,rows-1),per=x.v/(r1-r0+1),bf=x.v?clamp(x.bv/x.v,0,1):.5;
  for(let k=r0;k<=r1;k++){buy[k]+=per*bf;sell[k]+=per*(1-bf)}}
 let mx=0,poc=0,tot=0;for(let k=0;k<rows;k++){const s=buy[k]+sell[k];tot+=s;if(s>mx){mx=s;poc=k}}if(!mx)return;
 let va=buy[poc]+sell[poc],lo2=poc,hi2=poc;while(va<tot*.7&&(lo2>0||hi2<rows-1)){const dn=lo2>0?buy[lo2-1]+sell[lo2-1]:-1,upv=hi2<rows-1?buy[hi2+1]+sell[hi2+1]:-1;if(upv>=dn){hi2++;va+=upv}else{lo2--;va+=dn}}
 const psw=p.chart.priceScale('right').width(),plotW=W-psw,maxW=plotW*.28,ph=p.chart.paneSize(0).height;
 g.save();g.beginPath();g.rect(0,0,plotW,ph);g.clip();
 for(let k=0;k<rows;k++){const y1=p.main.priceToCoordinate(lo+(k+1)*step),y0=p.main.priceToCoordinate(lo+k*step);if(y1==null||y0==null)continue;const hh=Math.max(1,y0-y1-1),inVA=k>=lo2&&k<=hi2;
  const wb=buy[k]/mx*maxW,ws=sell[k]/mx*maxW;g.fillStyle=inVA?'rgba(47,209,124,.42)':'rgba(47,209,124,.18)';g.fillRect(plotW-wb-ws,y1,wb,hh);g.fillStyle=inVA?'rgba(255,93,93,.42)':'rgba(255,93,93,.18)';g.fillRect(plotW-ws,y1,ws,hh)}
 const yp=p.main.priceToCoordinate(lo+(poc+.5)*step);if(yp!=null){g.strokeStyle='#f2b84b';g.setLineDash([4,3]);g.beginPath();g.moveTo(0,yp);g.lineTo(plotW,yp);g.stroke();g.setLineDash([]);g.fillStyle='#f2b84b';g.font='10px ui-monospace,monospace';g.fillText('POC '+pxu(lo+(poc+.5)*step),4,yp-3)}
 g.restore()}

/* ---------- tata letak ---------- */
function layoutGrid(){const g=$('#p-grid'),n=P.panes.length,cols=n===1?1:n===2?2:n===3?3:n===4?2:n<=6?3:n<=8?4:n<=9?3:4,rows=Math.ceil(n/cols);
 g.style.setProperty('--cols',cols);g.style.setProperty('--rows',rows);g.replaceChildren(...P.panes.map(p=>p.el));P.panes.forEach((p,i)=>p.el.classList.toggle('act',i===P.active))}
function setLayout(n){n=clamp(n,1,16);while(P.panes.length>n)destroyPane(P.panes.pop());
 while(P.panes.length<n){const i=P.panes.length,p=newPane(defCfg(i));P.panes.push(p);layoutGrid();mkChart(p);loadPane(p)}
 P.layout=n;if(P.active>=n)P.active=n-1;layoutGrid();saveP();syncToolbar()}
function setActive(i){if(i<0||i===P.active&&P.panes[i].el.classList.contains('act'))return;P.active=i;P.panes.forEach((p,k)=>p.el.classList.toggle('act',k===i));syncToolbar();saveP()}
const AP=()=>P.panes[P.active];

/* ---------- WebSocket khusus PRO ---------- */
function wantSubs(){const s=new Set();for(const p of P.panes){p.streams=streamsOf(p);p.streams.forEach(x=>s.add(x))}return s}
function syncSubs(){const want=wantSubs(),w=P.conn.ws;if(!w||w.readyState>1){if(want.size)P.conn.ensure();return}if(w.readyState!==1)return;
 const add=[...want].filter(x=>!P.sent.has(x)),rem=[...P.sent].filter(x=>!want.has(x));
 for(let i=0;i<rem.length;i+=100)P.conn.send({method:'UNSUBSCRIBE',params:rem.slice(i,i+100),id:wid++});for(let i=0;i<add.length;i+=100)P.conn.send({method:'SUBSCRIBE',params:add.slice(i,i+100),id:wid++});P.sent=want}
/* URL koneksi memuat semua stream yang dibutuhkan; perubahan berikutnya lewat SUBSCRIBE/UNSUBSCRIBE */
P.conn=Conn({stale:30000,
 url:i=>{const want=wantSubs();if(!want.size)return null;P.urlWant=want;return WSH[i%WSH.length]+'/stream?streams='+[...want].join('/')},
 onOpen:()=>{P.sent=P.urlWant||new Set();syncSubs()},
 onMsg:d=>{let m;try{m=JSON.parse(d)}catch(x){return}if(m.stream&&m.data)onProMsg(m.stream,m.data)},
 onState:s=>{if(s==='bad'||s==='off'||s==='wait')P.sent=new Set();$('#p-live').className='dot '+(s==='ok'?'ok':s==='bad'||s==='off'?'bad':'')}});
const proConnect=()=>P.conn.connect();
function proEnsure(){if(P.panes.length)P.conn.ensure()}
addEventListener('online',proEnsure);

/* ---------- toolbar ---------- */
const IVS_SEL=['1s','5s','15s','30s','1m','3m','5m','15m','30m','1h','2h','4h','6h','12h','1d','3d','1w','1M','100T','500T','1000T','R0.25%','R0.5%','R1%'];
function syncToolbar(){const p=AP();if(!p)return;const c=p.cfg;$('#p-sym').value=c.sym;
 const iv=$('#p-iv');if(![...iv.options].some(o=>o.value===c.iv)){const o=document.createElement('option');o.value=c.iv;o.textContent=c.iv+' (kustom)';iv.insertBefore(o,iv.lastElementChild)}iv.value=c.iv;
 $('#p-type').value=c.type;$('#p-vp').classList.toggle('on',c.vp);$('#p-pat').classList.toggle('on',c.pat);$('#p-vol').classList.toggle('on',c.vol);
 $('#p-ind').textContent='ƒ INDIKATOR'+(c.inds.length?' ('+c.inds.length+')':'');
 const r=p.replay;$('#p-repbar').style.display=r?'':'none';$('#p-rep').classList.toggle('on',!!r);
 if(r){$('#r-play').textContent=r.timer?'⏸ JEDA':'▶ PUTAR';$('#r-info').textContent=r.picking?'Klik grafik untuk memilih titik mulai.':'Bar '+nf(r.idx+1,0)+' dari '+nf(p.bars.length,0)+' · '+new Date(p.bars[r.idx].t*1000).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',hour12:false})+' WIB'}
 $('#p-lay').value=String(closestLay(P.panes.length));if($('#p-modal').style.display!=='none')indModal()}
function applyCfg(fn,reload){const p=AP();if(!p)return;fn(p.cfg);saveP();if(reload)loadPane(p).then(()=>syncToolbar());else{buildSeries(p);renderFull(p)}syncToolbar()}
function setupToolbar(){
 $('#p-iv').innerHTML=IVS_SEL.map(v=>'<option value="'+v+'">'+(v.endsWith('T')?v.slice(0,-1)+' tick':v[0]==='R'?'Rentang '+v.slice(1):ivName(v))+'</option>').join('')+'<option value="__c">Kustom…</option>';
 $('#p-lay').onchange=e=>setLayout(+e.target.value);
 $('#p-symf').onsubmit=e=>{e.preventDefault();const s=parseSym($('#p-sym').value);if(!s){toast('Simbol tidak dikenali.');return}
  if(S.tick.size&&(![s.a,s.b].filter(Boolean).every(x=>S.tick.has(x)||x==='PAXGUSDT'))){toast('Pasangan '+esc([s.a,s.b].filter(x=>x&&!S.tick.has(x)).join(', '))+' tidak ada di Binance (USDT).');return}
  $('#p-sym').blur();applyCfg(c=>{c.sym=s.label},true)};
 $('#p-iv').onchange=e=>{const v=e.target.value;if(v==='__c'){$('#p-ivc').style.display='';$('#p-ivc').focus();e.target.value=AP().cfg.iv;return}applyCfg(c=>{c.iv=v},true)};
 $('#p-ivf').onsubmit=e=>{e.preventDefault();const v=$('#p-ivc').value.trim(),iv=parseIv(v);if(!iv){toast('Interval tidak valid. Contoh: 45s, 7m, 10h, 2d, 3w, 250T, R50, R0.5%');return}$('#p-ivc').value='';$('#p-ivc').style.display='none';applyCfg(c=>{c.iv=iv.label},true)};
 $('#p-type').onchange=e=>applyCfg(c=>{c.type=e.target.value});
 $('#p-vp').onclick=()=>{applyCfg(c=>{c.vp=!c.vp})};
 $('#p-pat').onclick=()=>applyCfg(c=>{c.pat=!c.pat});
 $('#p-vol').onclick=()=>applyCfg(c=>{c.vol=!c.vol});
 $('#p-ind').onclick=()=>{$('#p-modal').style.display='';indModal()};
 $('#p-modal').onclick=e=>{if(e.target.id==='p-modal'||e.target.closest('[data-x]'))$('#p-modal').style.display='none'};
 $('#p-csv').onclick=exportCSV;
 $('#p-alert').onclick=()=>{const p=AP(),l=p.bars[p.bars.length-1];if(p.cfg.sp){toast('Peringatan hanya untuk satu simbol, bukan spread.');return}prefillAlert(p.cfg.sym,l?l.c:0);location.hash='#peringatan'};
 $('#p-rep').onclick=()=>{const p=AP();if(p.replay){clearInterval(p.replay.timer);p.replay=null;renderFull(p);p.chart.timeScale().scrollToRealTime()}
  else{if(p.bars.length<30){toast('Data belum cukup untuk replay.');return}p.replay={idx:Math.floor(p.bars.length*.6),picking:true,speed:+$('#r-speed').value,timer:0};renderFull(p);p.chart.timeScale().scrollToRealTime()}syncToolbar()};
 $('#r-play').onclick=()=>{const p=AP(),r=p.replay;if(!r)return;r.picking=false;if(r.timer){clearInterval(r.timer);r.timer=0}else r.timer=setInterval(()=>repStep(p,1),1000/r.speed);syncToolbar()};
 $('#r-step').onclick=()=>{const p=AP();if(p.replay){p.replay.picking=false;repStep(p,1)}};
 $('#r-back').onclick=()=>{const p=AP();if(p.replay){p.replay.picking=false;repStep(p,-1)}};
 $('#r-speed').onchange=e=>{const p=AP(),r=p.replay;if(!r)return;r.speed=+e.target.value;if(r.timer){clearInterval(r.timer);r.timer=setInterval(()=>repStep(p,1),1000/r.speed)}};
 $('#r-exit').onclick=()=>$('#p-rep').click();
 addEventListener('keydown',e=>{if(!$('#pro').classList.contains('on')||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;const p=AP();if(!p||!p.replay)return;
  if(e.key==='ArrowRight'){e.preventDefault();$('#r-step').click()}else if(e.key==='ArrowLeft'){e.preventDefault();$('#r-back').click()}else if(e.key===' '){e.preventDefault();$('#r-play').click()}})}
function repStep(p,d){const r=p.replay;if(!r)return;r.idx=clamp(r.idx+d,1,p.bars.length-1);
 if(d>0&&r.idx>=p.bars.length-1){clearInterval(r.timer);r.timer=0;toast('Replay sampai di bar terakhir.')}
 if(d===1){const b=p.bars[r.idx];p.shown=p.bars.slice(0,r.idx+1);
  if(p.cfg.type==='heikin'||p.cfg.type==='volc'||p.cfg.pat||p.series.length){renderFull(p)}else{p.main.update(mainData(p,[b])[0]);if(p.volS)p.volS.update(volD(b));header(p)}}
 else renderFull(p);if(P.panes[P.active]===p)syncToolbar()}

/* ---------- modal indikator ---------- */
function srcName(s){const f=SRC.find(x=>x[0]===s);if(f)return f[1];const m=/^i(\w+)\.(\d+)$/.exec(s||'');if(!m)return s;const ind=AP().cfg.inds.find(x=>x.id===m[1]);return ind?(IND[ind.type].out.length>1?IND[ind.type].out[+m[2]]+' ':'')+labelInd(ind):'?'}
function indModal(){const p=AP(),c=p.cfg,box=$('#p-mbody');
 let h='<div class="dim" style="margin-bottom:6px">Tambah indikator (tanpa batas jumlah). Indikator bertanda ◆ bisa dihitung dari indikator lain, misalnya SMA dari RSI.</div><div class="tools" style="margin-bottom:12px">'+
  Object.entries(IND).map(([k,d])=>'<button class="btn" data-add="'+k+'">'+(d.src?'◆ ':'')+esc(d.n)+'</button>').join('')+'</div>';
 h+=c.inds.length?'':'<div class="dim">Belum ada indikator di grafik ini.</div>';
 c.inds.forEach((ind,i)=>{const d=IND[ind.type];if(!d)return;
  const opts=SRC.map(s=>'<option value="'+s[0]+'"'+(ind.src===s[0]?' selected':'')+'>'+s[1]+'</option>').join('')+c.inds.slice(0,i).map(o=>IND[o.type].out.map((nm,k)=>{const v='i'+o.id+'.'+k;return '<option value="'+v+'"'+(ind.src===v?' selected':'')+'>'+esc(nm+' — '+labelInd(o))+'</option>'}).join('')).join('');
  h+='<div class="indr" data-i="'+i+'"><b>'+esc(d.n)+'</b>'+Object.keys(d.p).map(k=>'<label>'+k.replace('_',' ')+' <input type="number" step="any" data-pk="'+k+'" value="'+((ind.p||{})[k]??d.p[k])+'"></label>').join('')+
   (d.src?'<label>sumber <select data-src>'+opts+'</select></label>':'')+'<span class="tools">'+d.out.map((nm,k)=>'<input type="color" data-col="'+k+'" title="Warna '+esc(nm)+'" value="'+((ind.cols&&ind.cols[k])||(d.cols&&d.cols[k])||COL[k%COL.length])+'">').join('')+
   '<button class="btn" data-up>↑</button><button class="btn" data-del style="color:var(--dn)">HAPUS</button></span></div>'});
 box.innerHTML=h}
function setupModal(){const box=$('#p-mbody');
 box.addEventListener('click',e=>{const p=AP(),c=p.cfg;const a=e.target.closest('[data-add]');
  if(a){const d=IND[a.dataset.add];c.inds.push({id:'n'+Date.now().toString(36)+Math.floor(Math.random()*99),type:a.dataset.add,p:Object.assign({},d.p),src:'close'});applyCfg(()=>{});return}
  const row=e.target.closest('.indr');if(!row)return;const i=+row.dataset.i;
  if(e.target.closest('[data-del]')){const id=c.inds[i].id;c.inds.splice(i,1);c.inds.forEach(x=>{if((x.src||'').startsWith('i'+id+'.'))x.src='close'});applyCfg(()=>{})}
  else if(e.target.closest('[data-up]')&&i>0){const id=c.inds[i].id,prev=c.inds[i-1];if((c.inds[i].src||'').startsWith('i'+prev.id+'.')){toast('Indikator ini memakai indikator di atasnya sebagai sumber.');return}if((prev.src||'').startsWith('i'+id+'.'))return;c.inds.splice(i-1,0,c.inds.splice(i,1)[0]);applyCfg(()=>{})}});
 box.addEventListener('change',e=>{const p=AP(),row=e.target.closest('.indr');if(!row)return;const ind=p.cfg.inds[+row.dataset.i];
  if(e.target.dataset.pk){const v=parseFloat(e.target.value);if(isFinite(v)&&v>0){ind.p[e.target.dataset.pk]=e.target.dataset.pk==='mult'?v:Math.min(1000,Math.round(v))}}
  else if(e.target.hasAttribute('data-src'))ind.src=e.target.value;
  else if(e.target.dataset.col!=null){ind.cols=ind.cols||[];ind.cols[+e.target.dataset.col]=e.target.value}
  applyCfg(()=>{})})}

/* ---------- ekspor CSV ---------- */
function exportCSV(){const p=AP();if(!p||!p.shown.length){toast('Belum ada data.');return}const b=p.shown,res=computeInds(p,b);
 const cols=[];p.cfg.inds.forEach(ind=>IND[ind.type].out.forEach((nm,k)=>cols.push([labelInd(ind)+' '+nm,(res[ind.id]||[])[k]||[]])));
 const f=v=>v==null||!isFinite(v)?'':String(+v.toPrecision(12));
 let s='waktu_wib,open,high,low,close,volume,volume_beli_agresif'+cols.map(c=>','+JSON.stringify(c[0])).join('')+'\n';
 b.forEach((x,i)=>{s+=new Date((x.t+TZ)*1000).toISOString().replace('T',' ').slice(0,19)+','+f(x.o)+','+f(x.h)+','+f(x.l)+','+f(x.c)+','+f(x.v)+','+f(x.bv)+cols.map(c=>','+f(c[1][i])).join('')+'\n'});
 const name=p.cfg.sym.replace(/[^A-Z0-9]+/g,'_')+'_'+p.cfg.iv+'_'+b.length+'bar.csv';
 try{const u=URL.createObjectURL(new Blob([s],{type:'text/csv'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast('Mengunduh '+esc(name))}
 catch(e){navigator.clipboard&&navigator.clipboard.writeText(s).then(()=>toast('Data disalin ke clipboard.'),()=>toast('Ekspor gagal di browser ini.'))}}

/* =====================================================================
   PERINGATAN (alerts)
   ===================================================================== */
const AL={list:[],log:[],prev:new Map(),last:new Map(),cache:new Map(),busy:new Set()};
try{AL.list=JSON.parse(localStorage.getItem('nt-alerts')||'[]');AL.log=JSON.parse(localStorage.getItem('nt-alog')||'[]')}catch(e){}
const saveAL=()=>{try{localStorage.setItem('nt-alerts',JSON.stringify(AL.list));localStorage.setItem('nt-alog',JSON.stringify(AL.log.slice(0,200)))}catch(e){}};
const LK=[['price','Harga'],['chg','Perubahan 24j (%)'],['rsi','RSI'],['sma','SMA'],['ema','EMA'],['bbu','Bollinger atas'],['bbl','Bollinger bawah'],['macdh','Histogram MACD'],['vol','Volume 24j (USD)']];
const RK=[['num','Angka'],['price','Harga'],['sma','SMA'],['ema','EMA'],['bbu','Bollinger atas'],['bbl','Bollinger bawah']];
const OPS=[['xu','naik menembus'],['xd','turun menembus'],['gt','di atas'],['lt','di bawah']];
const needN=k=>['rsi','sma','ema','bbu','bbl'].includes(k);
const isTech=k=>['rsi','sma','ema','bbu','bbl','macdh'].includes(k);
function condRow(c){c=c||{l:'price',ln:14,op:'xu',r:'num',rv:'',rn:50};
 return '<div class="cond"><select data-f="l">'+LK.map(x=>'<option value="'+x[0]+'"'+(c.l===x[0]?' selected':'')+'>'+x[1]+'</option>').join('')+'</select><input data-f="ln" type="number" min="1" value="'+(c.ln||14)+'" title="Periode">'+
  '<select data-f="op">'+OPS.map(x=>'<option value="'+x[0]+'"'+(c.op===x[0]?' selected':'')+'>'+x[1]+'</option>').join('')+'</select>'+
  '<select data-f="r">'+RK.map(x=>'<option value="'+x[0]+'"'+(c.r===x[0]?' selected':'')+'>'+x[1]+'</option>').join('')+'</select><input data-f="rv" type="number" step="any" placeholder="nilai" value="'+(c.rv??'')+'"><input data-f="rn" type="number" min="1" value="'+(c.rn||50)+'" title="Periode">'+
  '<button class="btn" data-rm type="button">×</button></div>'}
function fixCond(row){const g=f=>row.querySelector('[data-f="'+f+'"]');g('ln').style.display=needN(g('l').value)?'':'none';g('rv').style.display=g('r').value==='num'?'':'none';g('rn').style.display=needN(g('r').value)?'':'none'}
function prefillAlert(sym,price){if(!done.has('peringatan')){done.add('peringatan');INIT.peringatan()}$('#al-sym').value=sym.replace(/USDT$/,'');$('#al-scope').value='sym';$('#al-conds').innerHTML=condRow({l:'price',op:'xu',r:'num',rv:+(+price).toPrecision(6)});$$('#al-conds .cond').forEach(fixCond);$('#al-name').value='';setTimeout(()=>$('#al-conds input[data-f="rv"]').focus(),100)}
function descCond(c){const L=LK.find(x=>x[0]===c.l)[1]+(needN(c.l)?'('+c.ln+')':''),O=OPS.find(x=>x[0]===c.op)[1],R=c.r==='num'?nf(c.rv,Math.abs(c.rv)<1?6:2):RK.find(x=>x[0]===c.r)[1]+(needN(c.r)?'('+c.rn+')':'');return L+' '+O+' '+R}
function descAl(a){return a.conds.map(descCond).join(' <b class="wr">DAN</b> ')}
function scopeSyms(a){if(a.scope==='fav')return [...S.fav].slice(0,60);if(a.scope==='top')return topN(a.top||50).map(t=>t.s);return [a.sym]}
function renderAlerts(){$('#al-n').textContent=AL.list.filter(a=>a.on).length?'('+AL.list.filter(a=>a.on).length+')':'';if(!$('#peringatan').classList.contains('on'))return;
 const sc=a=>a.scope==='fav'?'★ Semua favorit':a.scope==='top'?'Top '+a.top+' volume':esc(a.sym.replace(/USDT$/,'/USDT'));
 $('#al-list').innerHTML=AL.list.length?'<table><thead><tr><th>NAMA / SIMBOL</th><th class="l">KONDISI</th><th class="l hm">TF</th><th class="l">MODE</th><th>TERPICU</th><th></th></tr></thead><tbody>'+AL.list.map(a=>'<tr data-id="'+a.id+'" style="cursor:default"><td><b>'+esc(a.name||'')+'</b> '+sc(a)+'</td><td class="l" style="white-space:normal">'+descAl(a)+'</td><td class="l hm">'+(a.conds.some(c=>isTech(c.l)||isTech(c.r))?a.tf:'—')+'</td><td class="l">'+(a.mode==='once'?'Sekali':'Berulang')+'</td><td>'+a.fired+'×</td><td><button class="btn'+(a.on?' on':'')+'" data-tg>'+(a.on?'AKTIF':'MATI')+'</button> <button class="btn" data-del style="color:var(--dn)">×</button></td></tr>').join('')+'</tbody></table>':'<div class="note">Belum ada peringatan. Buat di formulir di samping.</div>';
 $('#al-log').innerHTML=AL.log.length?'<table><tbody>'+AL.log.slice(0,100).map(l=>'<tr style="cursor:default"><td class="dim">'+new Date(l.t).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',hour12:false,day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})+'</td><td class="l"><b>'+esc(l.sym.replace(/USDT$/,''))+'</b> '+esc(l.name||'')+'</td><td class="l" style="white-space:normal">'+l.desc+'</td><td>'+pxu(l.price)+'</td></tr>').join('')+'</tbody></table>':'<div class="note">Belum ada peringatan yang terpicu.</div>';
 const n=$('#al-perm');try{n.textContent=!('Notification' in window)?'Notifikasi browser tidak didukung':Notification.permission==='granted'?'Notifikasi browser: AKTIF':'Aktifkan notifikasi browser';n.classList.toggle('on','Notification' in window&&Notification.permission==='granted')}catch(e){}}
async function closesFor(sym,tf){const k=sym+'|'+tf,c=AL.cache.get(k);if(c&&now()-c.t<30000)return c.d;if(AL.busy.has(k))return c?c.d:null;AL.busy.add(k);
 try{const d=(await fetchK(sym,tf,300)).map(x=>x.c);AL.cache.set(k,{t:now(),d});return d}catch(e){return c?c.d:null}finally{AL.busy.delete(k)}}
function valOf(kind,n,sym,cl,rv){const t=S.tick.get(sym);const price=t?t.c:cl?cl[cl.length-1]:NaN;if(kind==='price')return price;if(kind==='chg')return t?chg(t):NaN;if(kind==='vol')return t?t.q:NaN;if(kind==='num')return +rv;
 if(!cl||cl.length<5)return NaN;const x=cl.slice();x[x.length-1]=price;const last=a=>a[a.length-1];
 if(kind==='rsi')return last(rsi(x,n));if(kind==='sma')return last(sma(x,n));if(kind==='ema')return last(ema(x,n));
 if(kind==='bbu'||kind==='bbl'){const m=last(sma(x,n)),sd=last(stdev(x,n));return kind==='bbu'?m+2*sd:m-2*sd}
 if(kind==='macdh'){const m=sub(ema(x,12),ema(x,26)),s=ema(m,9);return last(m)-last(s)}return NaN}
let alRun=false;
async function evalAlerts(){if(alRun)return;alRun=true;const fired=[];try{
 for(const a of AL.list){if(!a.on)continue;const tech=a.conds.some(c=>isTech(c.l)||isTech(c.r));
  for(const sym of scopeSyms(a)){if(!a.on)break;if(!S.tick.has(sym)&&!tech)continue;const cl=tech?await closesFor(sym,a.tf):null;if(tech&&!cl)continue;let all=true;
   a.conds.forEach((c,i)=>{const L=valOf(c.l,c.ln,sym,cl),R=c.r==='num'?+c.rv:valOf(c.r,c.rn,sym,cl);const key=a.id+'|'+sym+'|'+i,d=L-R,pv=AL.prev.get(key);
    if(!isFinite(d)){all=false;return}AL.prev.set(key,d);let ok;
    if(c.op==='gt')ok=d>0;else if(c.op==='lt')ok=d<0;else if(pv==null)ok=false;else ok=c.op==='xu'?pv<=0&&d>0:pv>=0&&d<0;if(!ok)all=false});
   if(all){const lk=a.id+'|'+sym;if(a.mode!=='once'&&now()-(AL.last.get(lk)||0)<(a.cool||300)*1000)continue;AL.last.set(lk,now());fireAlert(a,sym,fired)}}}
 if(fired.length)notifyFired(fired)}finally{alRun=false}}
function notifyFired(f){saveAL();renderAlerts();P.panes.forEach(alertLines);beep();try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}
 const one=f.length===1,x=f[0],plain=one?x.desc.replace(/<[^>]+>/g,''):'';
 if(one)toast('🔔 <b>'+esc(x.sym.replace(/USDT$/,''))+'</b> '+(x.a.name?esc(x.a.name)+' — ':'')+x.desc+' · '+pxu(x.price),'al');
 else toast('🔔 <b>'+f.length+' peringatan terpicu</b>: '+esc(f.slice(0,10).map(y=>y.sym.replace(/USDT$/,'')).join(', '))+(f.length>10?' dan lainnya':'')+'. Lihat riwayat di tab PERINGATAN.','al');
 try{if('Notification' in window&&Notification.permission==='granted')new Notification(one?'Peringatan '+x.sym.replace(/USDT$/,''):f.length+' peringatan terpicu',{body:one?plain+' · '+pxu(x.price):f.slice(0,10).map(y=>y.sym.replace(/USDT$/,'')).join(', ')})}catch(e){}}
function fireAlert(a,sym,fired){a.fired++;if(a.mode==='once')a.on=false;const t=S.tick.get(sym),price=t?t.c:NaN,desc=descAl(a);
 AL.log.unshift({t:now(),sym,name:a.name,desc,price});fired.push({a,sym,desc,price})}
function alertLines(p){if(!p.main)return;(p.alines||[]).forEach(l=>{try{p.main.removePriceLine(l)}catch(e){}});p.alines=[];if(p.cfg.sp)return;
 for(const a of AL.list){if(!a.on||a.scope!=='sym'||a.sym!==p.cfg.sym)continue;for(const c of a.conds)if(c.l==='price'&&c.r==='num'&&isFinite(+c.rv))p.alines.push(p.main.createPriceLine({price:+c.rv,color:'#f2b84b',lineWidth:1,lineStyle:1,axisLabelVisible:true,title:'🔔'}))}}
function setupAlerts(){
 $('#al-conds').innerHTML=condRow();$$('#al-conds .cond').forEach(fixCond);
 $('#al-scope').onchange=e=>{$('#al-symw').style.display=e.target.value==='sym'?'':'none';$('#al-topw').style.display=e.target.value==='top'?'':'none'};
 $('#al-add').onclick=()=>{$('#al-conds').insertAdjacentHTML('beforeend',condRow());fixCond($('#al-conds').lastElementChild)};
 $('#al-conds').addEventListener('change',e=>{const r=e.target.closest('.cond');if(r)fixCond(r)});
 $('#al-conds').addEventListener('click',e=>{if(e.target.closest('[data-rm]')&&$$('#al-conds .cond').length>1)e.target.closest('.cond').remove()});
 $('#al-form').onsubmit=e=>{e.preventDefault();const scope=$('#al-scope').value;let sym=null;
  if(scope==='sym'){const s=parseSym($('#al-sym').value);if(!s||s.b){toast('Isi satu simbol, misalnya BTC.');return}if(S.tick.size&&!S.tick.has(s.a)){toast(esc(s.a)+' tidak ditemukan di Binance.');return}sym=s.a}
  if(scope==='fav'&&!S.fav.size){toast('Daftar favorit masih kosong. Tandai koin dengan ★ di tab KRIPTO.');return}
  const conds=$$('#al-conds .cond').map(r=>{const g=f=>r.querySelector('[data-f="'+f+'"]').value;return{l:g('l'),ln:Math.max(1,+g('ln')||14),op:g('op'),r:g('r'),rv:g('rv'),rn:Math.max(1,+g('rn')||50)}});
  for(const c of conds)if(c.r==='num'&&!isFinite(parseFloat(c.rv))){toast('Isi nilai angka pada setiap kondisi.');return}
  conds.forEach(c=>{if(c.r==='num')c.rv=parseFloat(c.rv)});
  AL.list.unshift({id:'a'+now().toString(36),name:$('#al-name').value.trim().slice(0,40),scope,sym,top:+$('#al-top').value,conds,tf:$('#al-tf').value,mode:$('#al-mode').value,cool:+$('#al-cool').value,on:true,fired:0,created:now()});
  saveAL();renderAlerts();P.panes.forEach(alertLines);toast('Peringatan disimpan. Peringatan aktif selama halaman ini terbuka.');try{actx=actx||new (window.AudioContext||window.webkitAudioContext)()}catch(x){}};
 $('#al-list').onclick=e=>{const tr=e.target.closest('tr[data-id]');if(!tr)return;const a=AL.list.find(x=>x.id===tr.dataset.id);if(!a)return;
  if(e.target.closest('[data-tg]')){a.on=!a.on;if(a.on)a.conds.forEach((c,i)=>scopeSyms(a).forEach(s=>AL.prev.delete(a.id+'|'+s+'|'+i)))}else if(e.target.closest('[data-del]'))AL.list.splice(AL.list.indexOf(a),1);else return;saveAL();renderAlerts();P.panes.forEach(alertLines)};
 $('#al-perm').onclick=()=>{try{Notification.requestPermission().then(renderAlerts)}catch(e){toast('Browser ini tidak mengizinkan notifikasi dari halaman ini.')}};
 $('#al-test').onclick=()=>{beep();toast('🔔 Contoh bunyi & tampilan peringatan.','al')};
 $('#al-clr').onclick=()=>{AL.log=[];saveAL();renderAlerts()}}

/* =====================================================================
   PENYARING KRIPTO
   ===================================================================== */
const SC={tech:{},tf:'1h',sort:'q',dir:-1,busy:false};
const PRESET={
 os:{n:'RSI jenuh jual (< 30)',f:{rsiMax:30}},ob:{n:'RSI jenuh beli (> 70)',f:{rsiMin:70}},
 up:{n:'Tren naik (di atas SMA20 & SMA50)',f:{a20:1,a50:1}},dn:{n:'Tren turun (di bawah SMA20 & SMA50)',f:{b20:1,b50:1}},
 br:{n:'Dekat tertinggi 24j (> 90%)',f:{posMin:90}},vol:{n:'Volume besar & naik',f:{volMin:50,chgMin:3}},mh:{n:'MACD baru positif',f:{macdUp:1}}};
function scSetup(){
 $('#sc-pre').innerHTML=Object.entries(PRESET).map(([k,v])=>'<button class="btn" data-pre="'+k+'">'+v.n+'</button>').join('')+'<button class="btn" data-pre="reset">ATUR ULANG</button>';
 $('#sc-pre').onclick=e=>{const b=e.target.closest('[data-pre]');if(!b)return;$$('#sc-f input').forEach(i=>i.type==='checkbox'?i.checked=false:i.value='');
  if(b.dataset.pre!=='reset'){const f=PRESET[b.dataset.pre].f;for(const k in f){const el=$('#sc-f [data-k="'+k+'"]');if(el){if(el.type==='checkbox')el.checked=true;else el.value=f[k]}}
   if(Object.keys(f).some(k=>/rsi|20|50|macd/.test(k))&&!Object.keys(SC.tech).length)scTech()}scRender()};
 $('#sc-f').addEventListener('input',scRender);$('#sc-uni').onchange=scRender;
 $('#sc-tf').onchange=e=>{SC.tf=e.target.value;SC.tech={};scRender();scTech()};
 $('#sc-go').onclick=scTech;
 $('#sc-t thead').onclick=e=>{const th=e.target.closest('[data-s]');if(!th)return;const k=th.dataset.s;SC.dir=SC.sort===k?-SC.dir:-1;SC.sort=k;scRender()};
 $('#sc-t tbody').onclick=e=>{const tr=e.target.closest('tr[data-s]');if(!tr)return;openPro(tr.dataset.s)}}
function scUni(){const u=$('#sc-uni').value;return topN(u==='all'?1000:+u)}
async function scTech(){if(SC.busy)return;SC.busy=true;const list=scUni(),tf=SC.tf;let n=0;$('#sc-go').disabled=true;
 await poolRun(list,6,async t=>{if(SC.tech[t.s]&&SC.tech[t.s].tf===tf)return;const k=await fetchK(t.s,tf,120);if(tf!==SC.tf||k.length<55)return;
   const c=k.map(x=>x.c),last=a=>a[a.length-1],cx=ctxOf(k),m=sub(ema(c,12),ema(c,26)),s=ema(m,9),h=sub(m,s),atr=last(rma(trueRange(cx),14)),L=c.length;
   SC.tech[t.s]={tf,rsi:last(rsi(c,14)),s20:(last(c)/last(sma(c,20))-1)*100,s50:(last(c)/last(sma(c,50))-1)*100,atr:atr/last(c)*100,mh:h[L-1],mhp:h[L-2],perf:(c[L-1]/c[L-21]-1)*100}},
  ()=>{n++;$('#sc-prog').textContent='Menghitung teknikal '+n+'/'+list.length+'…';if(n%10===0)scRender()});
 SC.busy=false;$('#sc-go').disabled=false;$('#sc-prog').textContent='Teknikal '+ivName(tf)+' dihitung '+new Date().toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour12:false})+' WIB';scRender()}
async function poolRun(items,n,fn,onp){let i=0;await Promise.all(Array.from({length:n},async()=>{while(i<items.length){const it=items[i++];try{await fn(it)}catch(e){}onp()}}))}
function scRender(){if(!$('#penyaring').classList.contains('on'))return;const F={};$$('#sc-f [data-k]').forEach(i=>{F[i.dataset.k]=i.type==='checkbox'?i.checked:i.value===''?null:+i.value});
 let rows=scUni().map(t=>{const x=SC.tech[t.s]||{},pos=t.h>t.l?(t.c-t.l)/(t.h-t.l)*100:50;return{s:t.s,b:t.b,c:t.c,ch:chg(t),q:t.q,pos,rsi:x.rsi,s20:x.s20,s50:x.s50,atr:x.atr,mh:x.mh,mhp:x.mhp,perf:x.perf}});
 const has=v=>v!=null&&isFinite(v);
 rows=rows.filter(r=>(F.volMin==null||r.q>=F.volMin*1e6)&&(F.chgMin==null||r.ch>=F.chgMin)&&(F.chgMax==null||r.ch<=F.chgMax)&&(F.posMin==null||r.pos>=F.posMin)&&(F.posMax==null||r.pos<=F.posMax)&&
  (F.rsiMin==null||has(r.rsi)&&r.rsi>=F.rsiMin)&&(F.rsiMax==null||has(r.rsi)&&r.rsi<=F.rsiMax)&&(!F.a20||has(r.s20)&&r.s20>0)&&(!F.a50||has(r.s50)&&r.s50>0)&&(!F.b20||has(r.s20)&&r.s20<0)&&(!F.b50||has(r.s50)&&r.s50<0)&&
  (!F.macdUp||has(r.mh)&&r.mh>0&&r.mhp<=0)&&(F.atrMin==null||has(r.atr)&&r.atr>=F.atrMin));
 const k=SC.sort;rows.sort((a,b)=>{const x=a[k],y=b[k];if(k==='b')return -SC.dir*String(x).localeCompare(String(y));return SC.dir*((has(x)?x:-Infinity)-(has(y)?y:-Infinity))});
 $$('#sc-t th[data-s]').forEach(th=>th.classList.toggle('ac',th.dataset.s===k));
 const cl=(v,d)=>has(v)?'<td class="'+cls(v)+'">'+(d==='p'?pct(v):nf(v,1))+'</td>':'<td class="dim">—</td>';
 $('#sc-t tbody').innerHTML=rows.slice(0,400).map(r=>'<tr data-s="'+r.s+'"><td><b>'+esc(r.b)+'</b></td><td>'+px(r.c)+'</td>'+cl(r.ch,'p')+'<td>'+big(r.q)+'</td><td class="hm"><span class="rb"><i style="width:'+r.pos.toFixed(0)+'%"></i></span> '+nf(r.pos,0)+'%</td>'+
  (has(r.rsi)?'<td class="'+(r.rsi>=70?'dn':r.rsi<=30?'up':'')+'">'+nf(r.rsi,1)+'</td>':'<td class="dim">—</td>')+cl(r.s20,'p')+cl(r.s50,'p')+(has(r.atr)?'<td class="hm">'+nf(r.atr,2)+'%</td>':'<td class="dim hm">—</td>')+
  (has(r.mh)?'<td class="hm '+(r.mh>0?'up':'dn')+'">'+(r.mh>0?'▲ positif':'▼ negatif')+'</td>':'<td class="dim hm">—</td>')+cl(r.perf,'p')+'</tr>').join('');
 $('#sc-n').textContent=nf(rows.length,0)+' koin cocok'}

/* ---------- buka simbol di PRO ---------- */
function openPro(sym){const go=()=>{const p=AP();if(!p)return;p.cfg.sym=sym;saveP();loadPane(p).then(syncToolbar);syncToolbar()};if(location.hash!=='#pro'){location.hash='#pro';setTimeout(go,50)}else go()}

/* ---------- registrasi tab ---------- */
INIT.pro=()=>{setupToolbar();setupModal();const sv=loadP();
 const cfgs=sv&&Array.isArray(sv.panes)&&sv.panes.length?sv.panes.slice(0,16):[defCfg(0)];
 cfgs.forEach((c,i)=>{c.inds=Array.isArray(c.inds)?c.inds.filter(x=>IND[x.type]):[];delete c.__dead;P.panes.push(newPane(Object.assign(defCfg(i),c,{sp:null})))});
 P.active=clamp(sv&&sv.active||0,0,P.panes.length-1);layoutGrid();
 fillSyms();setTimeout(fillSyms,4000);
 P.panes.forEach(p=>{mkChart(p);loadPane(p)});syncToolbar()};
INIT.peringatan=()=>{fillSyms();setupAlerts();renderAlerts()};
function fillSyms(){const d=$('#p-syms');if(d&&S.tick.size&&d.options.length<10)d.innerHTML=topN(600).map(t=>'<option value="'+t.b+'">').join('')}
$('#d-pro').onclick=()=>openPro(S.sym);
INIT.penyaring=()=>{scSetup();scRender();if(S.tick.size)scTech();else setTimeout(scTech,3000)};
setInterval(()=>{evalAlerts();if($('#penyaring').classList.contains('on')&&!SC.busy)scRender()},2000);
setInterval(()=>{if(SC.tech&&Object.keys(SC.tech).length&&$('#penyaring').classList.contains('on')){SC.tech={};scTech()}},5*60e3);
addEventListener('hashchange',()=>{renderAlerts();if(location.hash==='#pro')P.panes.forEach(p=>{schedVP(p)})});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)proEnsure()});
renderAlerts();

