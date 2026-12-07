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

/* ---------- koneksi WebSocket tangguh: satu socket, watchdog, backoff+jitter, failover endpoint ---------- */
function Conn(o){/* o: {url(i)->string|null, onMsg(data), onOpen(), onState(s), stale:ms} */
 const c={ws:null,t:0,retry:0,fail:0,hi:0,last:0,opened:0,state:'',q:[],qT:0};
 const set=s=>{if(c.state!==s){c.state=s;o.onState&&o.onState(s)}};
 function again(){clearTimeout(c.t);const d=Math.min(15000,1000*Math.pow(2,c.retry++))*(0.5+Math.random()*0.5);c.t=setTimeout(connect,d)}
 function drop(me){if(c.ws!==me)return;c.ws=null;c.q=[];
  const lived=c.opened?Date.now()-c.opened:0;if(lived>=30000){c.retry=0;c.fail=0}
  else if(!c.opened||++c.fail>=2){c.hi++;c.fail=0}/* gagal tersambung, atau putus <30 dtk dua kali → endpoint berikutnya */
  c.opened=0;set(navigator.onLine===false?'off':'bad');try{me.close()}catch(e){}again()}
 function connect(){clearTimeout(c.t);c.t=0;if(c.ws&&c.ws.readyState<2)return;const url=o.url(c.hi);if(!url)return;set('wait');let me;
  try{me=c.ws=new WebSocket(url)}catch(e){c.ws=null;set('bad');again();return}
  me.onopen=()=>{if(c.ws!==me)return;c.opened=c.last=Date.now();set('ok');o.onOpen&&o.onOpen()};
  me.onmessage=e=>{if(c.ws!==me)return;c.last=Date.now();if(c.state!=='ok')set('ok');o.onMsg(e.data)};
  me.onclose=()=>drop(me);
  me.onerror=()=>{try{me.close()}catch(e){}}}
 /* watchdog: tanpa pesan > stale/2 → TERTUNDA, > stale → putus paksa & sambung ulang */
 setInterval(()=>{const me=c.ws;if(!me||me.readyState!==1)return;const g=Date.now()-c.last;if(g>o.stale)drop(me);else if(g>o.stale/2)set('stale')},2000);
 /* antrean pesan kontrol: maks. 4/dtk (batas Binance 5/dtk) */
 function flush(){c.qT=0;const me=c.ws;if(!c.q.length||!me||me.readyState!==1)return;me.send(c.q.shift());if(c.q.length)c.qT=setTimeout(flush,250)}
 c.send=obj=>{if(!c.ws||c.ws.readyState!==1)return false;c.q.push(JSON.stringify(obj));if(!c.qT)c.qT=setTimeout(flush,c.q.length>1?250:0);return true};
 c.connect=connect;
 c.ensure=()=>{if(!c.ws||c.ws.readyState>1){c.retry=0;connect()}};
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
const MW=Conn({url:i=>WSH[i%WSH.length]+'/stream?streams=!miniTicker@arr',stale:10000,onState:setConn,
 onOpen:()=>wsSend('SUBSCRIBE',subs),
 onMsg:d=>{let m;try{m=JSON.parse(d)}catch(x){return}if(m.stream)route(m.stream,m.data)}});
function wsSend(m,p){if(p.length)MW.send({method:m,params:p,id:wid++})}
const wsConnect=MW.connect,wsEnsure=MW.ensure;
addEventListener('online',wsEnsure);
addEventListener('offline',()=>setConn('off'));
const BAD=/(UP|DOWN|BULL|BEAR)USDT$/,STB=new Set(['USDC','FDUSD','TUSD','USDP','DAI','EUR','BUSD','USD1','XUSD','BFUSD','USDE','AEUR','EURI','USDS']);
function put(s,c,o,h,l,q){if(!s.endsWith('USDT')||BAD.test(s))return;const b=s.slice(0,-4);if(STB.has(b))return;
 const old=S.tick.get(s);S.tick.set(s,{s,b,c:+c,o:+o,h:+h,l:+l,q:+q,pc:old?old.c:+c});S.dirty.add(s)}
function route(st,d){
 if(st==='!miniTicker@arr'){for(const t of d)put(t.s,t.c,t.o,t.h,t.l,t.q);return}
 const low=S.sym.toLowerCase();if(!st.startsWith(low+'@'))return;
 if(st.endsWith('@trade'))onTrade(d);else if(st.includes('@depth'))onDepth(d);else if(st.includes('@kline_'))onKline(d.k);
}

/* ---------- tabel kripto realtime ---------- */
function mkRow(t){const tr=document.createElement('tr');tr.dataset.s=t.s;
 tr.innerHTML='<td><span class="star">★</span><b>'+esc(t.b)+'</b></td><td></td><td></td><td class="hm"></td><td class="hm"></td><td></td>';
 tr.onclick=e=>{if(e.target.classList.contains('star')){S.fav.has(t.s)?S.fav.delete(t.s):S.fav.add(t.s);save();paint(tr,S.tick.get(t.s),false);if(S.favOnly)reorder();return}openSym(t.s,true)};
 S.rows.set(t.s,tr);return tr}
function paint(tr,t,flash){if(!t)return;const c=tr.children,ch=chg(t);
 c[0].firstChild.className='star'+(S.fav.has(t.s)?' on':'');
 c[1].textContent=px(t.c);c[2].textContent=pct(ch);c[2].className=cls(ch);
 c[3].textContent=px(t.h);c[4].textContent=px(t.l);c[5].textContent=big(t.q);
 if(flash&&t.c!==t.pc){c[1].classList.remove('fu','fd');void c[1].offsetWidth;c[1].classList.add(t.c>t.pc?'fu':'fd')}
 tr.classList.toggle('sel',t.s===S.sym)}
function topN(n){return [...S.tick.values()].filter(t=>t.q>0).sort((a,b)=>b.q-a.q).slice(0,n)}
function reorder(){let a=topN(S.q||S.favOnly?600:120);
 if(S.q)a=a.filter(t=>t.b.includes(S.q));if(S.favOnly)a=a.filter(t=>S.fav.has(t.s));a=a.slice(0,120);
 const tb=$('#tb'),f=document.createDocumentFragment();S.order=a.map(t=>t.s);
 for(const t of a){const tr=S.rows.get(t.s)||mkRow(t);paint(tr,t,false);f.appendChild(tr)}
 tb.replaceChildren(f);$('#live-note').textContent=a.length?'':(S.tick.size?'Tidak ada koin yang cocok.':'Memuat data pasar…')}
function tickUI(){
 const vis=new Set(S.order);for(const s of S.dirty){if(vis.has(s)){const tr=S.rows.get(s);if(tr)paint(tr,S.tick.get(s),true)}}
 S.dirty.clear();paintDetail();paintTape();paintCards()}
let tapeBuilt=false;const TAPE=['BTC','ETH','BNB','SOL','XRP','DOGE','ADA','PAXG','TRX','LINK','AVAX','SUI'];
function paintTape(){const el=$('#tape');if(!S.tick.size)return;
 if(!tapeBuilt){let h='';for(let k=0;k<2;k++){for(const b of TAPE)h+='<i data-t="'+b+'"><b>'+(b==='PAXG'?'EMAS/oz':b)+'</b><span></span> <em style="font-style:normal"></em></i>';h+='<i data-t="IDR"><b>USD/IDR</b><span></span></i>'}el.innerHTML=h;tapeBuilt=true}
 for(const i of el.children){const k=i.dataset.t;if(k==='IDR'){i.children[1].textContent=S.idr?'Rp'+nf(S.idr,0):'—';continue}
  const t=S.tick.get(k+'USDT');if(!t)continue;const ch=chg(t);i.children[1].textContent=px(t.c);i.children[2].textContent=pct(ch);i.children[2].className=cls(ch)}}

/* ---------- kartu ringkasan ---------- */
let G=null,FNG=null;
function paintCards(){const c=(l,v,s,sc,go)=>'<div class="card" data-go="'+go+'"><div class="l">'+l+'</div><div class="v">'+v+'</div><div class="s '+(sc||'dim')+'">'+s+'</div></div>';
 const t=k=>S.tick.get(k+'USDT'),b=t('BTC'),e=t('ETH'),g=t('PAXG'),so=t('SOL');let h='';
 h+=c('BITCOIN',b?px(b.c):'—',b?pct(chg(b)):'',b&&cls(chg(b)),'BTCUSDT');
 h+=c('ETHEREUM',e?px(e.c):'—',e?pct(chg(e)):'',e&&cls(chg(e)),'ETHUSDT');
 h+=c('SOLANA',so?px(so.c):'—',so?pct(chg(so)):'',so&&cls(chg(so)),'SOLUSDT');
 h+=c('EMAS / TROY OZ',g?px(g.c):'—',g&&S.idr?'≈ Rp'+nf(g.c*S.idr/31.1035,0)+' /gram':'',g&&cls(chg(g)),'#komoditas');
 h+=c('USD / IDR',S.idr?'Rp'+nf(S.idr,0):'—','kurs acuan harian','', '#valas');
 h+=c('KAP. PASAR KRIPTO',G?big(G.total_market_cap.usd):'—',G?pct(G.market_cap_change_percentage_24h_usd)+' 24j':'',G&&cls(G.market_cap_change_percentage_24h_usd),'#onchain');
 h+=c('DOMINASI BTC',G?nf(G.market_cap_percentage.btc,1)+'%':'—',G?'ETH '+nf(G.market_cap_percentage.eth,1)+'%':'','','#onchain');
 h+=c('TAKUT & SERAKAH',FNG?FNG.v:'—',FNG?FNG.t:'','wr','#onchain');
 if($('#ringkasan').classList.contains('on'))$('#cards').innerHTML=h;
 if(g&&$('#komoditas').classList.contains('on')){const gr=g.c/31.1035;
  $('#gold').innerHTML=c('EMAS SPOT / TROY OZ',px(g.c),pct(chg(g))+' 24j',cls(chg(g)),'PAXGUSDT')+
   c('EMAS / GRAM',S.idr?'Rp'+nf(gr*S.idr,0):'$'+nf(gr,2),'harga dunia, bukan harga toko/Antam','','PAXGUSDT')+
   c('EMAS / 10 GRAM',S.idr?'Rp'+nf(gr*S.idr*10,0):'$'+nf(gr*10,2),'belum termasuk biaya cetak & pajak','','PAXGUSDT')}}
document.addEventListener('click',e=>{const c=e.target.closest('.card');if(!c)return;const g=c.dataset.go;if(g[0]==='#')location.hash=g;else openSym(g,true)});
function movers(){if(!$('#ringkasan').classList.contains('on'))return;const a=topN(150).map(t=>[t,chg(t)]).sort((x,y)=>y[1]-x[1]);
 const r=l=>'<table>'+l.map(([t,ch])=>'<tr data-s="'+t.s+'"><td><b>'+esc(t.b)+'</b></td><td>'+px(t.c)+'</td><td class="'+cls(ch)+'">'+pct(ch)+'</td></tr>').join('')+'</table>';
 $('#gain').innerHTML=r(a.slice(0,8));$('#lose').innerHTML=r(a.slice(-8).reverse())}
['gain','lose','tbcap'].forEach(id=>$('#'+id).addEventListener('click',e=>{const tr=e.target.closest('tr[data-s]');if(tr&&S.tick.has(tr.dataset.s))openSym(tr.dataset.s,true)}));

/* ---------- detail koin: grafik, buku order, transaksi ---------- */
let chart,candle,vol,book=null,trades=[],bookT=0,trT=0;const TZ=7*3600;
function initChart(){if(chart||!window.LightweightCharts)return;
 chart=LightweightCharts.createChart($('#chart'),{autoSize:true,layout:{background:{color:'transparent'},textColor:'#7d8996',fontFamily:'ui-monospace,Menlo,Consolas,monospace',fontSize:11},
  grid:{vertLines:{color:'#131a22'},horzLines:{color:'#131a22'}},timeScale:{timeVisible:true,borderColor:'#1c242e'},rightPriceScale:{borderColor:'#1c242e'},crosshair:{mode:0}});
 candle=chart.addSeries(LightweightCharts.CandlestickSeries,{upColor:'#2fd17c',downColor:'#ff5d5d',borderVisible:false,wickUpColor:'#2fd17c',wickDownColor:'#ff5d5d'});
 vol=chart.addSeries(LightweightCharts.HistogramSeries,{priceFormat:{type:'volume'},priceScaleId:''});vol.priceScale().applyOptions({scaleMargins:{top:.84,bottom:0}})}
const kbar=k=>({time:Math.floor(k[0]/1000)+TZ,open:+k[1],high:+k[2],low:+k[3],close:+k[4]});
const vbar=(t,o,c,v)=>({time:t,value:+v,color:+c>=+o?'rgba(47,209,124,.4)':'rgba(255,93,93,.4)'});
let loadId=0;
async function loadK(){initChart();if(!chart){$('#chart').innerHTML='<div class="note">Pustaka grafik tidak termuat. Periksa koneksi internet lalu muat ulang.</div>';return}
 const id=++loadId,sym=S.sym;
 try{const k=await B('/api/v3/klines?symbol='+sym+'&interval='+S.iv+'&limit=500');if(id!==loadId)return;
  const last=+k[k.length-1][4],p=last>=1000?2:last>=1?3:last>=.01?5:last>=.0001?7:9;
  candle.applyOptions({priceFormat:{type:'price',precision:p,minMove:Math.pow(10,-p)}});
  candle.setData(k.map(kbar));vol.setData(k.map(x=>vbar(Math.floor(x[0]/1000)+TZ,x[1],x[4],x[5])));chart.timeScale().scrollToRealTime()}
 catch(e){if(id===loadId){candle.setData([]);vol.setData([])}}}
function onKline(k){if(!candle||k.i!==S.iv)return;const t=Math.floor(k.t/1000)+TZ;
 try{candle.update({time:t,open:+k.o,high:+k.h,low:+k.l,close:+k.c});vol.update(vbar(t,k.o,k.c,k.v))}catch(e){}}
function onDepth(d){book=d;const n=Date.now();if(n-bookT<300)return;bookT=n;
 const A=d.asks.slice(0,11),Bd=d.bids.slice(0,11);let ca=0,cb=0;const as=A.map(x=>[+x[0],+x[1],ca+=+x[1]]),bs=Bd.map(x=>[+x[0],+x[1],cb+=+x[1]]),mx=Math.max(ca,cb)||1;
 const row=(x,c,col)=>'<tr><td class="'+c+'" style="text-align:left">'+pxu(x[0])+'</td><td>'+qf(x[1])+'<span class="bar" style="width:'+(x[2]/mx*100).toFixed(1)+'%;background:'+col+'"></span></td></tr>';
 const sp=as[0]&&bs[0]?as[0][0]-bs[0][0]:0;
 $('#ob').innerHTML=as.slice().reverse().map(x=>row(x,'dn','#ff5d5d')).join('')+'<tr class="sp"><td colspan="2">selisih '+pxu(sp)+'</td></tr>'+bs.map(x=>row(x,'up','#2fd17c')).join('')}
function onTrade(d){trades.unshift(d);if(trades.length>23)trades.length=23;const n=Date.now();if(n-trT<250)return;trT=n;
 $('#trd').innerHTML=trades.map(x=>'<tr><td class="'+(x.m?'dn':'up')+'" style="text-align:left">'+pxu(+x.p)+'</td><td>'+qf(+x.q)+'</td><td class="dim">'+new Date(x.T).toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour12:false})+'</td></tr>').join('')}
const pxu=v=>{const a=Math.abs(v);return nf(v,a>=1000?2:a>=1?3:a>=.01?5:a>=.0001?7:9)};
const qf=v=>v>=1e6?nf(v/1e6,2)+' jt':v>=1e3?nf(v/1e3,2)+' rb':nf(v,v>=1?3:5);
function paintDetail(){const t=S.tick.get(S.sym);if(!t)return;const ch=chg(t);
 $('#d-p').textContent=px(t.c);$('#d-p').className='p '+(t.c>=t.pc?'up':'dn');$('#d-c').textContent=pct(ch);$('#d-c').className=cls(ch);
 $('#d-h').textContent=px(t.h);$('#d-l').textContent=px(t.l);$('#d-v').textContent=big(t.q)}
function streams(){const l=S.sym.toLowerCase();return [l+'@trade',l+'@depth20@100ms',l+'@kline_'+S.iv]}
function openSym(sym,jump){wsSend('UNSUBSCRIBE',subs);const prev=S.rows.get(S.sym);S.sym=sym;if(prev)prev.classList.remove('sel');
 const r=S.rows.get(sym);if(r)r.classList.add('sel');
 subs=streams();wsSend('SUBSCRIBE',subs);trades=[];book=null;$('#ob').innerHTML='';$('#trd').innerHTML='';
 $('#d-name').textContent=sym.slice(0,-4)+' / USDT';paintDetail();
 if(jump){if(!$('#kripto').classList.contains('on'))location.hash='#kripto';setTimeout(()=>{if(innerWidth<=900)$('#detail').scrollIntoView({behavior:'smooth',block:'start'})},60)}
 if($('#kripto').classList.contains('on'))loadK();else needK=true}
let needK=true;
const IVS=['1m','15m','1h','4h','1d','1w'];
$('#ivs').innerHTML=IVS.map(i=>'<button class="btn'+(i===S.iv?' on':'')+'" data-iv="'+i+'">'+i.replace('m',' mnt').replace('h',' jam').replace('d',' hari').replace('w',' mgg')+'</button>').join('');
$('#ivs').onclick=e=>{const b=e.target.closest('[data-iv]');if(!b)return;wsSend('UNSUBSCRIBE',subs);S.iv=b.dataset.iv;subs=streams();wsSend('SUBSCRIBE',subs);
 $$('#ivs .btn').forEach(x=>x.classList.toggle('on',x===b));loadK()};

/* ---------- kontrol tabel ---------- */
$('#q').oninput=e=>{S.q=e.target.value.trim().toUpperCase();reorder();fillCap()};
$('#favb').onclick=e=>{S.favOnly=!S.favOnly;e.target.classList.toggle('on',S.favOnly);reorder()};
function setCur(){$('#curb').textContent=S.cur==='IDR'?'IDR':'USD';$('#curb').classList.toggle('on',S.cur==='IDR')}
$('#curb').onclick=()=>{if(S.cur==='USD'&&!S.idr)return;S.cur=S.cur==='USD'?'IDR':'USD';save();setCur();reorder();fillCap();movers();paintOn()};
setCur();
$$('[data-view]').forEach(b=>b.onclick=()=>{$$('[data-view]').forEach(x=>x.classList.toggle('on',x===b));
 $('#v-live').style.display=b.dataset.view==='live'?'':'none';$('#v-cap').style.display=b.dataset.view==='cap'?'':'none';if(b.dataset.view==='cap'&&!CAP)loadCap()});

/* ---------- CoinGecko ---------- */
let CAP=null,TR=null;
async function loadCap(){try{CAP=await J('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=false&price_change_percentage=1h,24h,7d');fillCap()}
 catch(e){if(!CAP)$('#cap-note').textContent='CoinGecko sedang membatasi permintaan. Coba lagi sebentar.'}}
function fillCap(){if(!CAP)return;const a=CAP.filter(c=>!S.q||c.symbol.toUpperCase().includes(S.q)||c.name.toUpperCase().includes(S.q));
 const p=v=>'<td class="'+cls(v||0)+'">'+pct(v)+'</td>',ph=v=>'<td class="hm '+cls(v||0)+'">'+pct(v)+'</td>';
 $('#tbcap').innerHTML=a.map(c=>'<tr data-s="'+esc(c.symbol.toUpperCase())+'USDT"><td><span class="dim">'+c.market_cap_rank+'</span> <b>'+esc(c.symbol.toUpperCase())+'</b> <span class="dim hm">'+esc(c.name)+'</span></td><td>'+px(c.current_price)+'</td>'+ph(c.price_change_percentage_1h_in_currency)+p(c.price_change_percentage_24h_in_currency)+ph(c.price_change_percentage_7d_in_currency)+'<td>'+big(c.market_cap)+'</td><td class="hm">'+big(c.total_volume)+'</td></tr>').join('');
 $('#cap-note').textContent=a.length?'':'Tidak ada koin yang cocok.'}
async function loadGlobal(){try{G=(await J('https://api.coingecko.com/api/v3/global')).data;paintOn()}catch(e){}}
async function loadTrend(){try{TR=(await J('https://api.coingecko.com/api/v3/search/trending')).coins;paintOn()}catch(e){if(!TR)$('#trend').innerHTML='<div class="note">Sumber tidak terjangkau saat ini.</div>'}}
const kv=r=>'<table>'+r.map(x=>'<tr style="cursor:default"><td class="dim">'+x[0]+'</td><td class="'+(x[2]||'')+'">'+x[1]+'</td></tr>').join('')+'</table>';

/* ---------- DeFi & on-chain ---------- */
let CH=null,ST=null,DX=null,NET=null,FNGD=null;
const FT={'Extreme Fear':'Takut Ekstrem','Fear':'Takut','Neutral':'Netral','Greed':'Serakah','Extreme Greed':'Serakah Ekstrem'};
async function loadFng(){try{FNGD=(await J('https://api.alternative.me/fng/?limit=30')).data;FNG={v:FNGD[0].value,t:FT[FNGD[0].value_classification]||FNGD[0].value_classification};paintOn()}catch(e){if(!FNGD)$('#fng').innerHTML='<span class="dim">Sumber tidak terjangkau saat ini.</span>'}}
async function loadDefi(){
 J('https://api.llama.fi/v2/chains').then(d=>{CH=d.filter(x=>x.tvl>0).sort((a,b)=>b.tvl-a.tvl).slice(0,30);paintOn()}).catch(()=>{if(!CH)$('#chains').innerHTML='<div class="note">Sumber tidak terjangkau saat ini.</div>'});
 J('https://stablecoins.llama.fi/stablecoins?includePrices=true').then(d=>{ST=d.peggedAssets.map(x=>({n:x.name,s:x.symbol,c:(x.circulating&&x.circulating.peggedUSD)||0,p:x.price})).sort((a,b)=>b.c-a.c).slice(0,20);paintOn()}).catch(()=>{if(!ST)$('#stables').innerHTML='<div class="note">Sumber tidak terjangkau saat ini.</div>'});
 J('https://api.llama.fi/overview/dexs?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true').then(d=>{DX={t:d.total24h,c:d.change_1d,l:(d.protocols||[]).filter(x=>x.total24h>0).sort((a,b)=>b.total24h-a.total24h).slice(0,20)};paintOn()}).catch(()=>{if(!DX)$('#dex').innerHTML='<div class="note">Sumber tidak terjangkau saat ini.</div>'})}
async function loadNet(){try{const [f,h]=await Promise.all([J('https://mempool.space/api/v1/fees/recommended'),J('https://mempool.space/api/blocks/tip/height')]);NET={f,h};paintOn()}catch(e){if(!NET)$('#btcnet').innerHTML='<div class="note">Sumber tidak terjangkau saat ini.</div>'}}
function paintOn(){paintCards();if(!$('#onchain').classList.contains('on'))return;
 if(FNGD){const v=+FNGD[0].value;$('#fng').innerHTML='<div style="font-size:34px;font-weight:700">'+v+' <span style="font-size:14px" class="wr">'+esc(FNG.t)+'</span></div><div class="gauge"><i style="left:calc('+v+'% - 1px)"></i></div><div class="dim" style="display:flex;justify-content:space-between;font-size:11px"><span>TAKUT</span><span>SERAKAH</span></div><div class="bars">'+FNGD.slice().reverse().map(x=>'<i style="height:'+x.value+'%" title="'+esc(x.value)+'"></i>').join('')+'</div><div class="dim" style="font-size:11px;margin-top:4px">30 hari terakhir</div>'}
 if(G)$('#glob').innerHTML=kv([['Kapitalisasi total',big(G.total_market_cap.usd)],['Perubahan 24 jam',pct(G.market_cap_change_percentage_24h_usd),cls(G.market_cap_change_percentage_24h_usd)],['Volume 24 jam',big(G.total_volume.usd)],['Dominasi BTC',nf(G.market_cap_percentage.btc,2)+'%'],['Dominasi ETH',nf(G.market_cap_percentage.eth,2)+'%'],['Koin aktif',nf(G.active_cryptocurrencies,0)],['Jumlah bursa',nf(G.markets,0)]]);
 if(NET)$('#btcnet').innerHTML=kv([['Tinggi blok',nf(NET.h,0)],['Biaya cepat',NET.f.fastestFee+' sat/vB'],['Biaya 30 menit',NET.f.halfHourFee+' sat/vB'],['Biaya 1 jam',NET.f.hourFee+' sat/vB'],['Biaya hemat',NET.f.economyFee+' sat/vB'],['Biaya minimum',NET.f.minimumFee+' sat/vB']]);
 if(CH)$('#chains').innerHTML='<table><thead><tr><th>#  BLOCKCHAIN</th><th>TVL</th></tr></thead><tbody>'+CH.map((x,i)=>'<tr style="cursor:default"><td><span class="dim">'+(i+1)+'</span> <b>'+esc(x.name)+'</b> <span class="dim">'+esc(x.tokenSymbol||'')+'</span></td><td>'+big(x.tvl)+'</td></tr>').join('')+'</tbody></table>';
 if(ST)$('#stables').innerHTML='<table><thead><tr><th>STABLECOIN</th><th>HARGA</th><th>BEREDAR</th></tr></thead><tbody>'+ST.map(x=>'<tr style="cursor:default"><td><b>'+esc(x.s)+'</b> <span class="dim hm">'+esc(x.n)+'</span></td><td>'+(x.p?'$'+nf(x.p,4):'—')+'</td><td>'+big(x.c)+'</td></tr>').join('')+'</tbody></table>';
 if(DX)$('#dex').innerHTML='<table><thead><tr><th>DEX <span class="ac">total '+big(DX.t)+'</span></th><th>VOLUME 24J</th><th>1H</th></tr></thead><tbody>'+DX.l.map(x=>'<tr style="cursor:default"><td><b>'+esc(x.displayName||x.name)+'</b></td><td>'+big(x.total24h)+'</td><td class="'+cls(x.change_1d||0)+'">'+pct(x.change_1d)+'</td></tr>').join('')+'</tbody></table>';
 if(TR)$('#trend').innerHTML='<table><thead><tr><th>KOIN</th><th>PERINGKAT</th><th>24J</th></tr></thead><tbody>'+TR.map(c=>{const i=c.item,d=i.data&&i.data.price_change_percentage_24h?i.data.price_change_percentage_24h.usd:null;return '<tr style="cursor:default"><td><b>'+esc(i.symbol)+'</b> <span class="dim">'+esc(i.name)+'</span></td><td>'+(i.market_cap_rank||'—')+'</td><td class="'+cls(d||0)+'">'+pct(d)+'</td></tr>'}).join('')+'</tbody></table>'}

/* ---------- Indodax (Rupiah) ---------- */
async function loadIdx(){try{const d=(await J('https://indodax.com/api/summaries')).tickers;
 const a=Object.entries(d).filter(([k])=>k.endsWith('_idr')).map(([k,v])=>({k:k.replace('_idr','').toUpperCase(),p:+v.last,h:+v.high,l:+v.low,v:+v.vol_idr})).sort((x,y)=>y.v-x.v).slice(0,40);
 const r=v=>'Rp'+nf(v,v>=100?0:v>=1?2:6);
 $('#tbidx').innerHTML=a.map(x=>'<tr style="cursor:default"><td><b>'+esc(x.k)+'</b><span class="dim">/IDR</span></td><td>'+r(x.p)+'</td><td class="hm">'+r(x.h)+'</td><td class="hm">'+r(x.l)+'</td><td>'+bigv(x.v,'Rp')+'</td></tr>').join('');$('#idx-pn').style.display=''}catch(e){}}

/* ---------- valas ---------- */
const CN={IDR:'Rupiah Indonesia',USD:'Dolar AS',EUR:'Euro',JPY:'Yen Jepang',GBP:'Pound Inggris',SGD:'Dolar Singapura',MYR:'Ringgit Malaysia',AUD:'Dolar Australia',CNY:'Yuan Tiongkok',HKD:'Dolar Hong Kong',KRW:'Won Korea',SAR:'Riyal Saudi',AED:'Dirham UEA',THB:'Baht Thailand',TWD:'Dolar Taiwan',CHF:'Franc Swiss',CAD:'Dolar Kanada',NZD:'Dolar Selandia Baru',INR:'Rupee India',PHP:'Peso Filipina',VND:'Dong Vietnam',BND:'Dolar Brunei',TRY:'Lira Turki',RUB:'Rubel Rusia',QAR:'Riyal Qatar',KWD:'Dinar Kuwait',EGP:'Pound Mesir',BRL:'Real Brasil',MXN:'Peso Meksiko',ZAR:'Rand Afrika Selatan',SEK:'Krona Swedia',NOK:'Krone Norwegia',DKK:'Krone Denmark',PLN:'Zloty Polandia'};
const FRK=new Set('AUD BRL CAD CHF CNY CZK DKK EUR GBP HKD HUF IDR ILS INR ISK JPY KRW MXN MYR NOK NZD PHP PLN RON SEK SGD THB TRY USD ZAR'.split(' '));
async function loadFx(){try{const d=await J('https://open.er-api.com/v6/latest/USD');if(d.result!=='success')throw 0;S.rates=d.rates;S.idr=d.rates.IDR;
 $('#fx-date').textContent='diperbarui '+new Date(d.time_last_update_unix*1000).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
 if(!$('#fx-f').options.length){const ks=Object.keys(CN).concat(Object.keys(d.rates).filter(k=>!CN[k]).sort());const o=ks.filter(k=>d.rates[k]).map(k=>'<option value="'+k+'">'+k+(CN[k]?' — '+CN[k]:'')+'</option>').join('');$('#fx-f').innerHTML=o;$('#fx-t').innerHTML=o;$('#fx-f').value='USD';$('#fx-t').value='IDR'}
 fillFx();calcFx();paintCards()}catch(e){if(!S.rates)$('#fx-note').textContent='Sumber kurs tidak terjangkau saat ini.'}}
function fillFx(){if(!S.rates)return;const q=$('#fx-q').value.trim().toUpperCase(),r=S.rates;
 const ks=Object.keys(CN).filter(k=>k!=='IDR'&&r[k]).concat(Object.keys(r).filter(k=>!CN[k]).sort()).filter(k=>!q||k.includes(q)||(CN[k]||'').toUpperCase().includes(q));
 $('#tbfx').innerHTML=ks.map(k=>{const v=r.IDR/r[k];return '<tr data-c="'+k+'"><td><b>'+k+'</b> <span class="dim">'+esc(CN[k]||'')+'</span></td><td>Rp'+nf(v,v>=100?0:v>=1?2:4)+'</td><td>'+nf(r[k],r[k]>=100?2:4)+'</td></tr>'}).join('');$('#fx-note').textContent=ks.length?'':'Tidak ditemukan.'}
function calcFx(){if(!S.rates)return;const a=parseFloat($('#fx-a').value)||0,f=$('#fx-f').value,t=$('#fx-t').value,v=a/S.rates[f]*S.rates[t];
 $('#fx-r').innerHTML=nf(a,2)+' '+f+' = <span class="ac">'+nf(v,v>=100?2:v>=1?4:6)+' '+t+'</span>'}
let fxc,fxs,fxKey='';
async function fxHist(){const f=$('#fx-f').value,t=$('#fx-t').value,key=f+t;if(!f||f===t||key===fxKey)return;fxKey=key;$('#fx-pair').textContent=f+' → '+t;
 if(!window.LightweightCharts)return;
 if(!fxc){fxc=LightweightCharts.createChart($('#fxchart'),{autoSize:true,layout:{background:{color:'transparent'},textColor:'#7d8996',fontSize:11},grid:{vertLines:{color:'#131a22'},horzLines:{color:'#131a22'}},timeScale:{borderColor:'#1c242e'},rightPriceScale:{borderColor:'#1c242e'}});
  fxs=fxc.addSeries(LightweightCharts.AreaSeries,{lineColor:'#36c5f0',topColor:'rgba(54,197,240,.3)',bottomColor:'rgba(54,197,240,0)',lineWidth:2})}
 if(!FRK.has(f)||!FRK.has(t)){fxs.setData([]);$('#fx-pair').textContent=f+' → '+t+' · riwayat tidak tersedia untuk pasangan ini';return}
 try{const d=new Date(Date.now()-183*864e5).toISOString().slice(0,10),r=await J('https://api.frankfurter.dev/v1/'+d+'..?base='+f+'&symbols='+t);if(key!==fxKey)return;
  const pts=Object.keys(r.rates).sort().map(k=>({time:k,value:r.rates[k][t]})),l=pts[pts.length-1].value,p=l>=100?2:l>=1?4:6;
  fxs.applyOptions({priceFormat:{type:'price',precision:p,minMove:Math.pow(10,-p)}});fxs.setData(pts);fxc.timeScale().fitContent()}
 catch(e){fxs.setData([]);$('#fx-pair').textContent=f+' → '+t+' · riwayat tidak terjangkau';fxKey=''}}
['fx-a','fx-f','fx-t'].forEach(i=>$('#'+i).addEventListener('input',()=>{calcFx();fxHist()}));
$('#fx-q').oninput=fillFx;
$('#tbfx').onclick=e=>{const tr=e.target.closest('tr[data-c]');if(!tr)return;$('#fx-f').value=tr.dataset.c;$('#fx-t').value='IDR';calcFx();fxHist();if(innerWidth<=900)scrollTo({top:0,behavior:'smooth'})};

/* ---------- widget TradingView ---------- */
function tv(id,name,cfg,h){const el=$('#'+id);el.innerHTML='';el.style.height=h+'px';
 const c=document.createElement('div');c.className='tradingview-widget-container';c.style.cssText='height:100%;width:100%';
 const w=document.createElement('div');w.className='tradingview-widget-container__widget';w.style.cssText='height:100%;width:100%';c.appendChild(w);
 const s=document.createElement('script');s.type='text/javascript';s.async=true;s.src='https://s3.tradingview.com/external-embedding/embed-widget-'+name+'.js';
 s.text=JSON.stringify(Object.assign({colorTheme:'dark',isTransparent:true,locale:'id',width:'100%',height:'100%'},cfg));c.appendChild(s);el.appendChild(c)}
const mob=()=>innerWidth<=900;
let stSym='IDX:COMPOSITE';
const CHIPS=[['IHSG','IDX:COMPOSITE'],['BBCA','IDX:BBCA'],['BBRI','IDX:BBRI'],['BMRI','IDX:BMRI'],['TLKM','IDX:TLKM'],['ASII','IDX:ASII'],['S&P 500','FOREXCOM:SPXUSD'],['NASDAQ','FOREXCOM:NSXUSD'],['NIKKEI','INDEX:NKY'],['AAPL','NASDAQ:AAPL'],['NVDA','NASDAQ:NVDA']];
$('#chips').innerHTML=CHIPS.map(c=>'<button class="btn" data-sym="'+c[1]+'">'+c[0]+'</button>').join('');
$('#chips').onclick=e=>{const b=e.target.closest('[data-sym]');if(b)setStock(b.dataset.sym)};
function setStock(sym){stSym=sym;$('#st-sym').textContent=sym;$$('#chips .btn').forEach(b=>b.classList.toggle('on',b.dataset.sym===sym));
 tv('tv-chart','advanced-chart',{autosize:true,symbol:sym,interval:'D',timezone:'Asia/Jakarta',theme:'dark',style:'1',allow_symbol_change:true,hide_side_toolbar:mob(),calendar:false,withdateranges:true,support_host:'https://www.tradingview.com'},mob()?420:560);
 tv('tv-ta','technical-analysis',{interval:'1D',symbol:sym,showIntervalTabs:true,displayMode:'single'},430);
 tv('tv-fin','financials',{symbol:sym,displayMode:'regular',largeChartUrl:''},430)}
const scr=()=>tv('tv-scr','screener',{defaultColumn:'overview',defaultScreen:'most_capitalized',market:$('#scr-m').value,showToolbar:true},560);
const heat=()=>tv('tv-heat','stock-heatmap',{exchanges:[],dataSource:$('#hm-s').value,grouping:'sector',blockSize:'market_cap_basic',blockColor:'change',hasTopBar:false,isDataSetEnabled:false,isZoomEnabled:true,hasSymbolTooltip:true,isMonoSize:false},mob()?380:520);
$('#scr-m').onchange=scr;$('#hm-s').onchange=heat;
const CMD=[['Emas','OANDA:XAUUSD'],['Perak','OANDA:XAGUSD'],['Minyak WTI','TVC:USOIL'],['Minyak Brent','TVC:UKOIL'],['Gas Alam','OANDA:NATGASUSD'],['Tembaga','OANDA:XCUUSD'],['Platinum','OANDA:XPTUSD'],['Paladium','OANDA:XPDUSD'],['Emas vs Rupiah','FX_IDC:XAUIDR']];
const BEI=[['Perbankan','BBCA BBRI BMRI BBNI BRIS BBTN BNGA BDMN NISP PNBN BTPS ARTO BJBR BJTM MEGA'],['Telekomunikasi & teknologi','TLKM ISAT EXCL TOWR TBIG MTEL GOTO BUKA EMTK DCII'],['Konsumer & ritel','ICBP INDF UNVR MYOR CPIN JPFA GGRM HMSP AMRT MAPI ACES ULTJ CMRY'],['Energi & tambang','ADRO AADI PTBA ITMG BUMI BYAN HRUM ADMR MEDC PGAS AKRA ANTM INCO MDKA TINS AMMN PTRO'],['Bahan dasar & kimia','TPIA BRPT BREN CUAN SMGR INTP INKP TKIM'],['Industri & otomotif','ASII UNTR AUTO SMSM IMAS'],['Properti & konstruksi','BSDE CTRA PWON SMRA PANI JSMR WIKA PTPP ADHI'],['Kesehatan','KLBF SIDO MIKA HEAL SILO KAEF']];
function goStock(sym){if(location.hash!=='#saham'){stSym=sym;if(done.has('saham'))setStock(sym);location.hash='#saham'}else setStock(sym)}
const beiScr=()=>tv('tv-bei','screener',{defaultColumn:$('#bei-c').value,defaultScreen:$('#bei-s').value,market:'indonesia',showToolbar:true},Math.max(620,innerHeight-170));
$('#bei-s').onchange=beiScr;$('#bei-c').onchange=beiScr;
$('#bei-f').onsubmit=e=>{e.preventDefault();const v=$('#bei-q').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');if(v){$('#bei-q').value='';goStock('IDX:'+v)}};
$('#bei-dir').onclick=e=>{const b=e.target.closest('[data-sym]');if(b)goStock(b.dataset.sym)};
const INIT={
 bei(){beiScr();
  $('#bei-dir').innerHTML=BEI.map(g=>'<div class="dim" style="font-size:11px;margin:8px 0 5px">'+g[0].toUpperCase()+'</div><div class="tools">'+g[1].split(' ').map(s=>'<button class="btn" data-sym="IDX:'+s+'">'+s+'</button>').join('')+'</div>').join('')+'<div class="dim" style="font-size:11px;margin-top:10px">Ini hanya pintasan saham yang sering dicari. Daftar lengkap seluruh emiten ada di tabel di atas, dan kode apa pun bisa dibuka lewat kotak "Kode".</div>';
  tv('tv-beiidx','market-quotes',{symbolsGroups:[{name:'Indeks utama',symbols:[{name:'IDX:COMPOSITE',displayName:'IHSG'},{name:'IDX:LQ45',displayName:'LQ45'},{name:'IDX:IDX30',displayName:'IDX30'},{name:'IDX:IDX80',displayName:'IDX80'},{name:'IDX:KOMPAS100',displayName:'Kompas100'},{name:'IDX:JII',displayName:'Jakarta Islamic Index'},{name:'IDX:ISSI',displayName:'Saham Syariah (ISSI)'}]},{name:'Sektoral',symbols:[{name:'IDX:IDXFINANCE',displayName:'Keuangan'},{name:'IDX:IDXENERGY',displayName:'Energi'},{name:'IDX:IDXBASIC',displayName:'Bahan baku'},{name:'IDX:IDXINDUST',displayName:'Industri'},{name:'IDX:IDXNONCYC',displayName:'Konsumer primer'},{name:'IDX:IDXCYCLIC',displayName:'Konsumer non-primer'},{name:'IDX:IDXHEALTH',displayName:'Kesehatan'},{name:'IDX:IDXPROPERT',displayName:'Properti'},{name:'IDX:IDXTECHNO',displayName:'Teknologi'},{name:'IDX:IDXINFRA',displayName:'Infrastruktur'},{name:'IDX:IDXTRANS',displayName:'Transportasi'}]}],showSymbolLogo:true},640);
  tv('tv-beihot','hotlists',{dateRange:'1D',exchange:'IDX',showChart:true,showSymbolLogo:true,largeChartUrl:''},640);
  tv('tv-beiheat','stock-heatmap',{exchanges:[],dataSource:'AllID',grouping:'sector',blockSize:'market_cap_basic',blockColor:'change',hasTopBar:true,isDataSetEnabled:true,isZoomEnabled:true,hasSymbolTooltip:true,isMonoSize:false},mob()?400:560)},
 ringkasan(){tv('tv-overview','market-overview',{dateRange:'12M',showChart:true,showSymbolLogo:true,showFloatingTooltip:false,tabs:[
   {title:'Indeks',symbols:[{s:'IDX:COMPOSITE',d:'IHSG'},{s:'FOREXCOM:SPXUSD',d:'S&P 500'},{s:'FOREXCOM:NSXUSD',d:'Nasdaq 100'},{s:'FOREXCOM:DJI',d:'Dow Jones'},{s:'INDEX:NKY',d:'Nikkei 225'},{s:'INDEX:DEU40',d:'DAX'},{s:'FOREXCOM:UKXGBP',d:'FTSE 100'}]},
   {title:'Komoditas',symbols:CMD.slice(0,7).map(c=>({s:c[1],d:c[0]}))},
   {title:'Valas',symbols:[{s:'FX_IDC:USDIDR',d:'USD/IDR'},{s:'FX_IDC:EURIDR',d:'EUR/IDR'},{s:'FX_IDC:SGDIDR',d:'SGD/IDR'},{s:'FX_IDC:JPYIDR',d:'JPY/IDR'},{s:'FX:EURUSD',d:'EUR/USD'},{s:'FX:USDJPY',d:'USD/JPY'},{s:'FX:GBPUSD',d:'GBP/USD'}]}]},mob()?520:640);
  tv('tv-cheat','crypto-coins-heatmap',{dataSource:'Crypto',blockSize:'market_cap_calc',blockColor:'change',hasTopBar:false,isDataSetEnabled:false,isZoomEnabled:true,hasSymbolTooltip:true,isMonoSize:false},330)},
 saham(){setStock(stSym);scr();heat()},
 valas(){tv('tv-cross','forex-cross-rates',{currencies:['USD','EUR','JPY','GBP','SGD','AUD','CNY','IDR']},420);fxHist()},
 komoditas(){$('#cmd-grid').innerHTML=CMD.map((c,i)=>'<div class="pn"><h2>'+c[0].toUpperCase()+'</h2><div class="tvw" id="tv-c'+i+'"></div></div>').join('');
  CMD.forEach((c,i)=>tv('tv-c'+i,'mini-symbol-overview',{symbol:c[1],dateRange:'3M',autosize:true,chartOnly:false},230))},
 onchain(){},berita(){},kripto(){}
};
const done=new Set();
function show(){let id=(location.hash||'#ringkasan').slice(1);if(!INIT[id])id='ringkasan';
 $$('section').forEach(s=>s.classList.toggle('on',s.id===id));$$('#nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+id));
 if(!done.has(id)){done.add(id);INIT[id]()}
 if(id==='kripto'&&needK){needK=false;loadK()}
 if(id==='valas')fxHist();
 paintOn();movers();scrollTo(0,0);setTimeout(()=>scrollTo(0,0),0)}
addEventListener('hashchange',show);

/* ---------- baris perintah ---------- */
const GO={RINGKASAN:'ringkasan',HOME:'ringkasan',KRIPTO:'kripto',CRYPTO:'kripto',SAHAM:'saham',PRO:'pro',CHART:'pro',PENYARING:'penyaring',SCREENER:'penyaring',ALERT:'peringatan',PERINGATAN:'peringatan',BEI:'bei',IDX:'bei',IHSG:'bei',INDONESIA:'bei',VALAS:'valas',FOREX:'valas',KURS:'valas',KOMODITAS:'komoditas',EMAS:'komoditas',DEFI:'onchain',ONCHAIN:'onchain',BERITA:'berita',NEWS:'berita',TV:'berita',LIVE:'berita'};
$('#cmdf').onsubmit=e=>{e.preventDefault();const v=$('#cmd').value.trim().toUpperCase().replace(/\s+/g,'');if(!v)return;$('#cmd').value='';$('#cmd').blur();
 if(GO[v]){location.hash='#'+GO[v];return}
 const s=v.endsWith('USDT')?v:v+'USDT';if(!v.includes(':')&&S.tick.has(s)){openSym(s,true);return}
 const sym=v.includes(':')?v:(/^[A-Z]{4}$/.test(v)?'IDX:'+v:v);
 goStock(sym)};

/* ---------- mulai ---------- */
async function boot(){show();subs=streams();wsConnect();
 loadFx();loadGlobal();loadFng();loadDefi();loadNet();loadTrend();loadIdx();
 try{const a=await B('/api/v3/ticker/24hr');for(const t of a)put(t.symbol,t.lastPrice,t.openPrice,t.highPrice,t.lowPrice,t.quoteVolume)}catch(e){$('#live-note').textContent='Menunggu aliran data realtime…'}
 reorder();tickUI();movers();
 setInterval(tickUI,1000);setInterval(()=>{if(!S.order.length||!S.q)reorder()},20000);setInterval(movers,5000);
 setInterval(loadFx,30*60e3);setInterval(loadGlobal,3*60e3);setInterval(loadNet,60e3);setInterval(loadDefi,10*60e3);setInterval(loadFng,60*60e3);setInterval(loadIdx,30e3);
 setInterval(()=>{if(CAP)loadCap()},2*60e3);setInterval(loadTrend,15*60e3);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)wsEnsure()})}
