'use strict';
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
