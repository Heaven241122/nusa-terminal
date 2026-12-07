'use strict';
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
