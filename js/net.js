'use strict';
/* ---------- koneksi WebSocket tangguh: satu socket, watchdog, backoff+jitter, failover endpoint ---------- */
let connN=0;
function Conn(o){/* o: {url(i)->string|null, onMsg(data), onOpen(), onState(s), stale:ms} */
 const c={ws:null,t:0,retry:0,fail:0,hi:0,last:0,opened:0,state:'',q:[],qT:0,paused:false,ever:false};
 const set=s=>{if(c.state!==s){c.state=s;o.onState&&o.onState(s)}};
 function again(){clearTimeout(c.t);const d=Math.min(15000,1000*Math.pow(2,c.retry++))*(0.5+Math.random()*0.5);c.t=setTimeout(connect,d)}
 function drop(me){if(c.ws!==me)return;c.ws=null;c.q=[];
  const lived=c.opened?Date.now()-c.opened:0;if(lived>=30000){c.retry=0;c.fail=0}
  else if(!c.opened||++c.fail>=2){c.hi++;c.fail=0}/* gagal tersambung, atau putus <30 dtk dua kali → endpoint berikutnya */
  c.opened=0;set(navigator.onLine===false?'off':'bad');try{me.close()}catch(e){}again()}
 function connect(){clearTimeout(c.t);c.t=0;if(c.paused||c.ws&&c.ws.readyState<2)return;const url=o.url(c.hi);if(!url)return;set('wait');let me;
  try{me=c.ws=new WebSocket(url)}catch(e){c.ws=null;set('bad');again();return}
  me.onopen=()=>{if(c.ws!==me)return;c.opened=c.last=Date.now();set('ok');const re=c.ever;c.ever=true;o.onOpen&&o.onOpen(re)};/* re=true: sambungan ulang → data terlewat perlu diambil ulang (Tahap 7) */
  me.onmessage=e=>{if(c.ws!==me)return;c.last=Date.now();if(c.state!=='ok')set('ok');o.onMsg(e.data)};
  me.onclose=()=>drop(me);
  me.onerror=()=>{try{me.close()}catch(e){}}}
 /* watchdog: tanpa pesan > stale/2 → TERTUNDA, > stale → putus paksa & sambung ulang */
 every('watchdog-'+(++connN),2000,()=>{const me=c.ws;if(!me||me.readyState!==1)return;const g=Date.now()-c.last;if(g>o.stale)drop(me);else if(g>o.stale/2)set('stale')},{hidden:'run'});
 /* antrean pesan kontrol: maks. 4/dtk (batas Binance 5/dtk) */
 function flush(){c.qT=0;const me=c.ws;if(!c.q.length||!me||me.readyState!==1)return;me.send(c.q.shift());if(c.q.length)c.qT=setTimeout(flush,250)}
 c.send=obj=>{if(!c.ws||c.ws.readyState!==1)return false;c.q.push(JSON.stringify(obj));if(!c.qT)c.qT=setTimeout(flush,c.q.length>1?250:0);return true};
 c.connect=connect;
 /* want(): pastikan aktif tanpa melewati jeda backoff yang sedang berjalan */
 c.want=()=>{if(c.paused||(!c.ws&&!c.t)){c.paused=false;c.retry=0;connect()}};
 c.ensure=()=>{c.paused=false;if(!c.ws||c.ws.readyState>1){c.retry=0;connect()}};
 /* jeda tanpa sambung ulang (dipakai saat tab tersembunyi lama) */
 c.suspend=()=>{c.paused=true;clearTimeout(c.t);const me=c.ws;c.ws=null;c.q=[];if(me)try{me.close()}catch(e){}set('wait')};
 c.restart=()=>{const me=c.ws;if(me){c.ws=null;c.q=[];try{me.close()}catch(e){}}c.retry=0;connect()};
 return c}

/* ---------- Binance: REST + WebSocket ---------- */
const RH=['https://data-api.binance.vision','https://api.binance.com','https://api1.binance.com'];let rhi=0,bPause=0;
/* REST Binance: mulai dari host terakhir yang sehat; 429/418 = batas permintaan → jeda semua request 60 dtk */
async function B(path){if(Date.now()<bPause)throw new Error('jeda batas permintaan Binance');let err;
 for(let i=0;i<RH.length;i++){const k=(rhi+i)%RH.length;
  try{const d=await J(RH[k]+path,8000);rhi=k;return d}
  catch(e){err=e;if(e.status===429||e.status===418){bPause=Date.now()+60000;break}if(e.status===400)break}}throw err}
const WSH=['wss://data-stream.binance.vision','wss://stream.binance.com:9443','wss://stream.binance.com:443'];
let subs=[],wid=1;
const MW=Conn({url:i=>WSH[i%WSH.length]+'/stream?streams=!miniTicker@arr',stale:10000,onState:s=>{setConn(s);if(s==='bad'||s==='off')freshFail('ws',new Error(s==='off'?'perangkat offline':'koneksi terputus'))},
 onOpen:re=>{wsSend('SUBSCRIBE',subs);if(re)resyncDetail()},
 onMsg:d=>{FR.ws?FR.ws.t=Date.now():fresh('ws');let m;try{m=JSON.parse(d)}catch(x){return}if(m.stream)route(m.stream,m.data)}});
function wsSend(m,p){if(p.length)MW.send({method:m,params:p,id:wid++})}
const wsConnect=MW.connect,wsEnsure=MW.ensure;
addEventListener('online',wsEnsure);
addEventListener('offline',()=>setConn('off'));
const BAD=/(UP|DOWN|BULL|BEAR)USDT$/,STB=new Set(['USDC','FDUSD','TUSD','USDP','DAI','EUR','BUSD','USD1','XUSD','BFUSD','USDE','AEUR','EURI','USDS']);
function put(s,c,o,h,l,q){if(!s.endsWith('USDT')||BAD.test(s))return;const b=s.slice(0,-4);if(STB.has(b))return;
 const old=S.tick.get(s);S.tick.set(s,{s,b,c:+c,o:+o,h:+h,l:+l,q:+q,pc:old?old.c:+c});S.dirty.add(s)}
function route(st,d){
 if(st==='!miniTicker@arr'){for(const t of d)put(t.s,t.c,t.o,t.h,t.l,t.q);scheduleRender();alertsOnTick();return}
 const low=S.sym.toLowerCase();if(!st.startsWith(low+'@'))return;
 if(st.endsWith('@trade'))onTrade(d);else if(st.includes('@depth'))onDepth(d);else if(st.includes('@kline_'))onKline(d.k);
}
