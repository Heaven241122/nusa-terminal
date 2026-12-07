'use strict';
/* ---------- tabel kripto realtime ---------- */
function mkRow(t){const tr=document.createElement('tr');tr.dataset.s=t.s;
 tr.innerHTML='<td><span class="star">★</span><b>'+esc(t.b)+'</b></td><td></td><td></td><td class="hm"></td><td class="hm"></td><td></td>';
 tr.onclick=e=>{if(e.target.classList.contains('star')){S.fav.has(t.s)?S.fav.delete(t.s):S.fav.add(t.s);save();paint(tr,S.tick.get(t.s),false);if(S.favOnly)reorder();return}openSym(t.s,true)};
 S.rows.set(t.s,tr);return tr}
function paint(tr,t,fl){if(!t)return;const c=tr.children,ch=chg(t);
 setCls(c[0].firstChild,'star'+(S.fav.has(t.s)?' on':''));
 setText(c[1],px(t.c));setText(c[2],pct(ch));setCls(c[2],cls(ch));
 setText(c[3],px(t.h));setText(c[4],px(t.l));setText(c[5],big(t.q));
 if(fl&&t.c!==t.pc)flash(c[1],t.c>t.pc);
 tr.classList.toggle('sel',t.s===S.sym)}
function topN(n){return [...S.tick.values()].filter(t=>t.q>0).sort((a,b)=>b.q-a.q).slice(0,n)}
function reorder(){let a=topN(S.q||S.favOnly?600:120);
 if(S.q)a=a.filter(t=>t.b.includes(S.q));if(S.favOnly)a=a.filter(t=>S.fav.has(t.s));a=a.slice(0,120);
 const tb=$('#tb'),f=document.createDocumentFragment();S.order=a.map(t=>t.s);
 for(const t of a){const tr=S.rows.get(t.s)||mkRow(t);paint(tr,t,false);f.appendChild(tr)}
 tb.replaceChildren(f);$('#live-note').textContent=a.length?'':(S.tick.size?'Tidak ada koin yang cocok.':'Memuat data pasar…')}
function tickUI(){
 const vis=isOn('kripto')?new Set(S.order):null;
 if(vis)for(const s of S.dirty){if(vis.has(s)){const tr=S.rows.get(s);if(tr)paint(tr,S.tick.get(s),true)}}
 S.dirty.clear();paintDetail();paintTape();paintCards()}
/* Tahap 5: render dipicu pesan WebSocket, digabung per frame (maks. 4×/dtk); otomatis berhenti saat tab browser tersembunyi */
let rafQ=0,lastR=0;
function scheduleRender(){if(rafQ)return;const w=Math.max(0,250-(performance.now()-lastR));
 rafQ=setTimeout(()=>requestAnimationFrame(()=>{rafQ=0;lastR=performance.now();tickUI()}),w)}
let tapeBuilt=false;const TAPE=['BTC','ETH','BNB','SOL','XRP','DOGE','ADA','PAXG','TRX','LINK','AVAX','SUI'];
function paintTape(){const el=$('#tape');if(!S.tick.size)return;
 if(!tapeBuilt){let h='';for(let k=0;k<2;k++){for(const b of TAPE)h+='<i data-t="'+b+'"><b>'+(b==='PAXG'?'EMAS/oz':b)+'</b><span></span> <em style="font-style:normal"></em></i>';h+='<i data-t="IDR"><b>USD/IDR</b><span></span></i>'}el.innerHTML=h;tapeBuilt=true}
 for(const i of el.children){const k=i.dataset.t;if(k==='IDR'){setText(i.children[1],S.idr?'Rp'+nf(S.idr,0):'—');continue}
  if(k==='PAXG'){const gd=goldNow();if(!gd)continue;if(i.__v!=null&&gd.p!==i.__v)flash(i.children[1],gd.p>i.__v);i.__v=gd.p;setText(i.children[1],px(gd.p));setText(i.children[2],gd.ch!=null?pct(gd.ch):'');setCls(i.children[2],gd.ch!=null?cls(gd.ch):'dim');continue}
  const t=S.tick.get(k+'USDT');if(!t)continue;const ch=chg(t);if(i.__v!=null&&t.c!==i.__v)flash(i.children[1],t.c>i.__v);i.__v=t.c;setText(i.children[1],px(t.c));setText(i.children[2],pct(ch));setCls(i.children[2],cls(ch))}}

/* ---------- kartu ringkasan ---------- */
let G=null,FNG=null;
/* kartu dibangun sekali, lalu hanya teks yang berubah yang ditulis (Tahap 5) */
const cardEls=new Map();
function setCard(box,key,l,v,s,sc,go){let el=cardEls.get(box.id+'|'+key);
 if(!el){el=document.createElement('div');el.className='card';el.innerHTML='<div class="l"></div><div class="v"></div><div class="s"></div>';box.appendChild(el);cardEls.set(box.id+'|'+key,el)}
 if(el.dataset.go!==go)el.dataset.go=go;const k=el.children;setText(k[0],l);setText(k[1],v);setText(k[2],s);setCls(k[2],'s '+(sc||'dim'));return el}
/* kilatkan nilai kartu bila harga berubah (Tahap 14a) */
function cardFlash(el,v){if(!el)return;if(el.__v!=null&&v!==el.__v)flash(el.children[1],v>el.__v);el.__v=v}
function paintCards(){const t=k=>S.tick.get(k+'USDT'),b=t('BTC'),e=t('ETH'),gd=goldNow(),so=t('SOL'),ut=usdtIdr();
 if(isOn('ringkasan')){const c=$('#cards'),f=(k,l,x,go)=>{const el=setCard(c,k,l,x?px(x.c):'—',x?pct(chg(x)):'',x&&cls(chg(x)),go);if(x)cardFlash(el,x.c)};
  f('btc','BITCOIN',b,'BTCUSDT');f('eth','ETHEREUM',e,'ETHUSDT');f('sol','SOLANA',so,'SOLUSDT');
  if(gd)cardFlash(cardEls.get('cards|gold'),gd.p);
  setCard(c,'gold','EMAS / TROY OZ',gd?px(gd.p):'—',gd?(S.idr?'≈ Rp'+nf(gd.p*S.idr/31.1035,0)+'/g · ':'')+gd.src:'','dim','#komoditas');
  setCard(c,'idr','USD / IDR',S.idr?'Rp'+nf(S.idr,0):'—','kurs acuan harian'+(ut?' · USDT/IDR Indodax Rp'+nf(ut,0)+' (indikatif)':''),'','#valas');
  setCard(c,'cap','KAP. PASAR KRIPTO',G?big(G.total_market_cap.usd):'—',G?pct(G.market_cap_change_percentage_24h_usd)+' 24j':'',G&&cls(G.market_cap_change_percentage_24h_usd),'#onchain');
  setCard(c,'dom','DOMINASI BTC',G?nf(G.market_cap_percentage.btc,1)+'%':'—',G?'ETH '+nf(G.market_cap_percentage.eth,1)+'%':'','','#onchain');
  setCard(c,'fng','TAKUT & SERAKAH',FNG?FNG.v:'—',FNG?FNG.t:'','wr','#onchain')}
 if(gd&&isOn('komoditas')){const gr=gd.p/31.1035,c=$('#gold');
  setCard(c,'oz','EMAS SPOT / TROY OZ',px(gd.p),gd.src+(gd.ch!=null?' · PAXG 24j '+pct(gd.ch):''),gd.ch!=null?cls(gd.ch):'dim','PAXGUSDT');
  setCard(c,'g1','EMAS / GRAM',S.idr?'Rp'+nf(gr*S.idr,0):'$'+nf(gr,2),'harga dunia, bukan harga toko/Antam','','PAXGUSDT');
  setCard(c,'g10','EMAS / 10 GRAM',S.idr?'Rp'+nf(gr*S.idr*10,0):'$'+nf(gr*10,2),'belum termasuk biaya cetak & pajak','','PAXGUSDT')}
 /* review B7: kartu logam lain tidak bergantung pada emas; kartu basi (> 10 mnt) disembunyikan; klik menggulir ke grafiknya */
 if(isOn('komoditas')){const c=$('#gold');for(const [k,l,ci] of METS){const m=MET[k],ok=m&&Date.now()-m.t<10*60e3,el0=cardEls.get('gold|'+k);
  if(ok){cardFlash(el0,m.p);const el=setCard(c,k,l,px(m.p),'spot · Gold-API · klik untuk grafik','dim','@tv-c'+ci);el.hidden=false}else if(el0)el0.hidden=true}}}
document.addEventListener('click',e=>{const c=e.target.closest('.card');if(!c)return;const g=c.dataset.go;if(!g)return;
 if(g[0]==='@'){const t=document.getElementById(g.slice(1));if(t)t.scrollIntoView({behavior:RM.matches?'auto':'smooth',block:'center'});return}
 if(g[0]==='#')location.hash=g;else openSym(g,true)});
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
/* buku order & transaksi: baris dibuat sekali, diperbarui hanya saat tab KRIPTO terlihat (Tahap 5) */
let obRows=null,trRows=null;
function obBuild(){if(obRows)return;const tb=$('#ob');obRows=[];const mk=(c,col)=>{const tr=document.createElement('tr');tr.innerHTML='<td style="text-align:left"></td><td><span class="bar"></span></td>';
  const a=tr.children[0],q=tr.children[1],bar=q.firstChild,tx=document.createTextNode('');q.insertBefore(tx,bar);bar.style.background=col;a.className=c;tb.appendChild(tr);return{a,tx,bar}};
 for(let i=0;i<11;i++)obRows.push(mk('dn','#ff5d5d'));
 const sp=document.createElement('tr');sp.className='sp';sp.innerHTML='<td colspan="2"></td>';tb.appendChild(sp);obRows.sp=sp.firstChild;
 for(let i=0;i<11;i++)obRows.push(mk('up','#2fd17c'))}
function drawBook(){obBuild();const d=book,A=d?d.asks.slice(0,11):[],Bd=d?d.bids.slice(0,11):[];let ca=0,cb=0;
 const as=A.map(x=>[+x[0],+x[1],ca+=+x[1]]),bs=Bd.map(x=>[+x[0],+x[1],cb+=+x[1]]),mx=Math.max(ca,cb)||1;
 const fill=(r,x)=>{if(!x){setText(r.a,'');r.tx.data='';r.bar.style.width='0%';return}setText(r.a,pxu(x[0]));const q=qf(x[1]);if(r.tx.data!==q)r.tx.data=q;r.bar.style.width=(x[2]/mx*100).toFixed(1)+'%'};
 const ar=as.slice().reverse();for(let i=0;i<11;i++)fill(obRows[i],ar[i-(11-ar.length)]);
 for(let i=0;i<11;i++)fill(obRows[11+i],bs[i]);
 setText(obRows.sp,d?'selisih '+pxu(as[0]&&bs[0]?as[0][0]-bs[0][0]:0):'')}
function drawTrades(){const tb=$('#trd');if(!trRows){trRows=[];for(let i=0;i<23;i++){const tr=document.createElement('tr');tr.innerHTML='<td style="text-align:left"></td><td></td><td class="dim"></td>';tb.appendChild(tr);trRows.push(tr.children)}}
 for(let i=0;i<23;i++){const x=trades[i],c=trRows[i];if(!x){setText(c[0],'');setText(c[1],'');setText(c[2],'');continue}
  setCls(c[0],x.m?'dn':'up');setText(c[0],pxu(+x.p));setText(c[1],qf(+x.q));setText(c[2],new Date(x.T).toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour12:false}))}}
function onDepth(d){book=d;if(!isOn('kripto'))return;const n=Date.now();if(n-bookT<300)return;bookT=n;drawBook()}
function onTrade(d){trades.unshift(d);if(trades.length>23)trades.length=23;if(!isOn('kripto'))return;const n=Date.now();if(n-trT<250)return;trT=n;drawTrades()}
/* Tahap 7: setelah sambung ulang, candle yang terlewat diambil ulang; buku order dikosongkan sampai snapshot baru tiba */
function resyncDetail(){book=null;if(isOn('kripto')){drawBook();loadK()}else needK=true}
function kriptoShow(){drawBook();drawTrades();paintDetail();reorder();renderIdx()/* review B5 */}
const pxu=v=>{const a=Math.abs(v);return nf(v,a>=1000?2:a>=1?3:a>=.01?5:a>=.0001?7:9)};
const qf=v=>v>=1e6?nf(v/1e6,2)+' jt':v>=1e3?nf(v/1e3,2)+' rb':nf(v,v>=1?3:5);
function paintDetail(){if(!isOn('kripto'))return;const t=S.tick.get(S.sym);if(!t)return;const ch=chg(t),p=$('#d-p'),old=p.__t,nv=px(t.c);
 setText(p,nv);setCls(p,'p '+(t.c>=t.pc?'up':'dn'));if(old&&old!==nv&&p.__s===S.sym)flash(p,t.c>=t.pc);p.__s=S.sym;setText($('#d-c'),pct(ch));setCls($('#d-c'),cls(ch));
 setText($('#d-h'),px(t.h));setText($('#d-l'),px(t.l));setText($('#d-v'),big(t.q))}
function streams(){const l=S.sym.toLowerCase();return [l+'@trade',l+'@depth20@100ms',l+'@kline_'+S.iv]}
function openSym(sym,jump){wsSend('UNSUBSCRIBE',subs);const prev=S.rows.get(S.sym);S.sym=sym;if(prev)prev.classList.remove('sel');
 const r=S.rows.get(sym);if(r)r.classList.add('sel');
 subs=streams();wsSend('SUBSCRIBE',subs);trades=[];book=null;drawBook();drawTrades();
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
/* review B12: label mengikuti mata uang yang benar-benar dipakai; IDR menunggu kurs ditandai, klik saat kurs belum ada diberi pesan */
function setCur(){const b=$('#curb'),wait=S.cur==='IDR'&&!S.idr;b.textContent=S.cur==='IDR'?(wait?'IDR…':'IDR'):'USD';b.classList.toggle('on',S.cur==='IDR'&&!wait);
 b.title=wait?'Menunggu kurs USD/IDR; sementara harga ditampilkan dalam USD':'Ganti mata uang tampilan'}
function curRepaint(){setCur();reorder();fillCap();movers();paintOn();tickUI();$$('.dh .p').forEach(e=>e.__t=null);paintDetail();renderIdx&&0}
$('#curb').onclick=()=>{if(S.cur==='USD'&&!S.idr){toast('Kurs USD/IDR belum termuat. Coba lagi sebentar.');return}S.cur=S.cur==='USD'?'IDR':'USD';save();curRepaint()};
setCur();
$$('[data-view]').forEach(b=>b.onclick=()=>{$$('[data-view]').forEach(x=>x.classList.toggle('on',x===b));
 $('#v-live').style.display=b.dataset.view==='live'?'':'none';$('#v-cap').style.display=b.dataset.view==='cap'?'':'none';if(b.dataset.view==='cap'&&!CAP)loadCap()});
