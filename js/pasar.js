'use strict';
/* ---------- CoinGecko ---------- */
let CAP=null,TR=null;
async function loadCap(){try{CAP=await J('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=false&price_change_percentage=1h,24h,7d');fresh('cap');fillCap()}
 catch(e){freshFail('cap',e);if(!CAP)$('#cap-note').textContent='CoinGecko sedang membatasi permintaan. Coba lagi sebentar.'}}
function fillCap(){if(!CAP)return;const a=CAP.filter(c=>!S.q||c.symbol.toUpperCase().includes(S.q)||c.name.toUpperCase().includes(S.q));
 const p=v=>'<td class="'+cls(v||0)+'">'+pct(v)+'</td>',ph=v=>'<td class="hm '+cls(v||0)+'">'+pct(v)+'</td>';
 $('#tbcap').innerHTML=a.map(c=>'<tr data-s="'+esc(c.symbol.toUpperCase())+'USDT"><td><span class="dim">'+(V.num(c.market_cap_rank,0)||'')+'</span> <b>'+esc(c.symbol.toUpperCase())+'</b> <span class="dim hm">'+esc(c.name)+'</span></td><td>'+px(c.current_price)+'</td>'+ph(c.price_change_percentage_1h_in_currency)+p(c.price_change_percentage_24h_in_currency)+ph(c.price_change_percentage_7d_in_currency)+'<td>'+big(c.market_cap)+'</td><td class="hm">'+big(c.total_volume)+'</td></tr>').join('');
 $('#cap-note').textContent=a.length?'':'Tidak ada koin yang cocok.'}
async function loadGlobal(){try{G=(await J('https://api.coingecko.com/api/v3/global')).data;fresh('global');paintOn()}catch(e){freshFail('global',e)}}
async function loadTrend(){try{TR=(await J('https://api.coingecko.com/api/v3/search/trending')).coins;fresh('trend');paintOn()}catch(e){freshFail('trend',e);if(!TR)$('#trend').innerHTML='<div class="note">Sumber tidak terjangkau saat ini.</div>'}}
const kv=r=>'<table>'+r.map(x=>'<tr style="cursor:default"><td class="dim">'+x[0]+'</td><td class="'+(x[2]||'')+'">'+x[1]+'</td></tr>').join('')+'</table>';

/* ---------- DeFi & on-chain ---------- */
let CH=null,ST=null,DX=null,NET=null,FNGD=null;
const FT={'Extreme Fear':'Takut Ekstrem','Fear':'Takut','Neutral':'Netral','Greed':'Serakah','Extreme Greed':'Serakah Ekstrem'};
async function loadFng(){try{FNGD=V.arr((await J('https://api.alternative.me/fng/?limit=30')).data).map(x=>({value:Math.round(V.num(x&&x.value,0,100)||0),value_classification:V.str(x&&x.value_classification,40)||''}));if(!FNGD.length)throw new Error('data kosong');fresh('fng');FNG={v:FNGD[0].value,t:FT[FNGD[0].value_classification]||FNGD[0].value_classification};paintOn()}catch(e){freshFail('fng',e);if(!FNGD)$('#fng').innerHTML='<span class="dim">Sumber tidak terjangkau saat ini.</span>'}}
async function loadDefi(){
 J('https://api.llama.fi/v2/chains').then(d=>{CH=d.filter(x=>x.tvl>0).sort((a,b)=>b.tvl-a.tvl).slice(0,30);fresh('chains');paintOn()}).catch(e=>{freshFail('chains',e);if(!CH)$('#chains').innerHTML='<div class="note">Sumber tidak terjangkau saat ini.</div>'});
 J('https://stablecoins.llama.fi/stablecoins?includePrices=true').then(d=>{ST=d.peggedAssets.map(x=>({n:x.name,s:x.symbol,c:(x.circulating&&x.circulating.peggedUSD)||0,p:x.price})).sort((a,b)=>b.c-a.c).slice(0,20);fresh('stables');paintOn()}).catch(e=>{freshFail('stables',e);if(!ST)$('#stables').innerHTML='<div class="note">Sumber tidak terjangkau saat ini.</div>'});
 J('https://api.llama.fi/overview/dexs?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true').then(d=>{DX={t:d.total24h,c:d.change_1d,l:(d.protocols||[]).filter(x=>x.total24h>0).sort((a,b)=>b.total24h-a.total24h).slice(0,20)};fresh('dex');paintOn()}).catch(e=>{freshFail('dex',e);if(!DX)$('#dex').innerHTML='<div class="note">Sumber tidak terjangkau saat ini.</div>'})}
async function loadNet(){try{const [f,h]=await Promise.all([J('https://mempool.space/api/v1/fees/recommended'),J('https://mempool.space/api/blocks/tip/height')]);const n=v=>Math.round(V.num(v,0)||0);NET={f:{fastestFee:n(f.fastestFee),halfHourFee:n(f.halfHourFee),hourFee:n(f.hourFee),economyFee:n(f.economyFee),minimumFee:n(f.minimumFee)},h:n(h)};fresh('net');paintOn()}catch(e){freshFail('net',e);if(!NET)$('#btcnet').innerHTML='<div class="note">Sumber tidak terjangkau saat ini.</div>'}}
function paintOn(){paintCards();if(!$('#onchain').classList.contains('on'))return;
 if(FNGD){const v=+FNGD[0].value;$('#fng').innerHTML='<div style="font-size:34px;font-weight:700">'+v+' <span style="font-size:14px" class="wr">'+esc(FNG.t)+'</span></div><div class="gauge"><i style="left:calc('+v+'% - 1px)"></i></div><div class="dim" style="display:flex;justify-content:space-between;font-size:11px"><span>TAKUT</span><span>SERAKAH</span></div><div class="bars">'+FNGD.slice().reverse().map(x=>'<i style="height:'+x.value+'%" title="'+esc(x.value)+'"></i>').join('')+'</div><div class="dim" style="font-size:11px;margin-top:4px">30 hari terakhir</div>'}
 if(G)$('#glob').innerHTML=kv([['Kapitalisasi total',big(G.total_market_cap.usd)],['Perubahan 24 jam',pct(G.market_cap_change_percentage_24h_usd),cls(G.market_cap_change_percentage_24h_usd)],['Volume 24 jam',big(G.total_volume.usd)],['Dominasi BTC',nf(G.market_cap_percentage.btc,2)+'%'],['Dominasi ETH',nf(G.market_cap_percentage.eth,2)+'%'],['Koin aktif',nf(G.active_cryptocurrencies,0)],['Jumlah bursa',nf(G.markets,0)]]);
 if(NET)$('#btcnet').innerHTML=kv([['Tinggi blok',nf(NET.h,0)],['Biaya cepat',NET.f.fastestFee+' sat/vB'],['Biaya 30 menit',NET.f.halfHourFee+' sat/vB'],['Biaya 1 jam',NET.f.hourFee+' sat/vB'],['Biaya hemat',NET.f.economyFee+' sat/vB'],['Biaya minimum',NET.f.minimumFee+' sat/vB']]);
 if(CH)$('#chains').innerHTML='<table><thead><tr><th>#  BLOCKCHAIN</th><th>TVL</th></tr></thead><tbody>'+CH.map((x,i)=>'<tr style="cursor:default"><td><span class="dim">'+(i+1)+'</span> <b>'+esc(x.name)+'</b> <span class="dim">'+esc(x.tokenSymbol||'')+'</span></td><td>'+big(x.tvl)+'</td></tr>').join('')+'</tbody></table>';
 if(ST)$('#stables').innerHTML='<table><thead><tr><th>STABLECOIN</th><th>HARGA</th><th>BEREDAR</th></tr></thead><tbody>'+ST.map(x=>'<tr style="cursor:default"><td><b>'+esc(x.s)+'</b> <span class="dim hm">'+esc(x.n)+'</span></td><td>'+(x.p?'$'+nf(x.p,4):'—')+'</td><td>'+big(x.c)+'</td></tr>').join('')+'</tbody></table>';
 if(DX)$('#dex').innerHTML='<table><thead><tr><th>DEX <span class="ac">total '+big(DX.t)+'</span></th><th>VOLUME 24J</th><th>1H</th></tr></thead><tbody>'+DX.l.map(x=>'<tr style="cursor:default"><td><b>'+esc(x.displayName||x.name)+'</b></td><td>'+big(x.total24h)+'</td><td class="'+cls(x.change_1d||0)+'">'+pct(x.change_1d)+'</td></tr>').join('')+'</tbody></table>';
 if(TR)$('#trend').innerHTML='<table><thead><tr><th>KOIN</th><th>PERINGKAT</th><th>24J</th></tr></thead><tbody>'+TR.map(c=>{const i=c.item,d=i.data&&i.data.price_change_percentage_24h?i.data.price_change_percentage_24h.usd:null;return '<tr style="cursor:default"><td><b>'+esc(i.symbol)+'</b> <span class="dim">'+esc(i.name)+'</span></td><td>'+(V.num(i.market_cap_rank,0)||'—')+'</td><td class="'+cls(d||0)+'">'+pct(d)+'</td></tr>'}).join('')+'</tbody></table>'}

/* ---------- Indodax (Rupiah): WebSocket realtime (Tahap 13b), cadangan REST lama ---------- */
const IDX_TOKEN='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjE5NDY2MTg0MTV9.UR1lBM6Eqh0yWz-PVirw1uPCxe60FdchR8eNVdsskeo';/* token-publik-resmi: token statis untuk data pasar publik dari dokumentasi resmi Indodax (github.com/btcid/indodax-official-api-docs), bukan kredensial akun */
const IDXD={rows:new Map(),fails:0,got:false,rest:false,t:0,rT:0,restAt:0};
const IW=Conn({url:()=>'wss://ws3.indodax.com/ws/',stale:60000,
 onOpen:()=>{IDXD.got=false;IDXD.sub=false;IW.send({params:{token:IDX_TOKEN},id:1});setTimeout(idxSub,1500)},/* subscribe setelah balasan auth (cadangan 1,5 dtk) */
 onState:s=>{if(s==='bad'&&!IDXD.got&&++IDXD.fails>=3&&!IDXD.rest){IDXD.rest=true;IDXD.restAt=Date.now();IW.suspend();loadIdx()}},/* WS gagal 3× → REST lama */
 onMsg:d=>{let m;try{m=JSON.parse(d)}catch(e){return}if(m&&m.id===1&&m.result)idxSub();const r=m&&m.result;if(!r||r.channel!=='market:summary-24h')return;
  for(const x of V.arr(r.data&&r.data.data)){if(!Array.isArray(x))continue;const pair=V.str(x[0],20,/^[a-z0-9]+idr$/),p=V.num(x[2],0);if(!pair||p==null)continue;
   IDXD.rows.set(pair,{k:pair.slice(0,-3).toUpperCase(),p,l:V.num(x[3],0)||p,h:V.num(x[4],0)||p,o:V.num(x[5],0)||p,v:V.num(x[6],0)||0,t:Date.now()})}
  IDXD.got=true;IDXD.fails=0;fresh('idx');schedIdx()}});
function idxSub(){if(IDXD.sub)return;IDXD.sub=IW.send({method:1,params:{channel:'market:summary-24h'},id:2})}
function schedIdx(){if(IDXD.rT)return;IDXD.rT=setTimeout(()=>{IDXD.rT=0;renderIdx();paintCards()},1000)}
const idxRp=v=>'Rp'+nf(v,v>=100?0:v>=1?2:6);
function renderIdx(){if(!isOn('kripto')||!IDXD.rows.size)return;const a=[...IDXD.rows.values()].sort((x,y)=>y.v-x.v).slice(0,40);
 $('#tbidx').innerHTML=a.map(x=>{const ch=x.o?(x.p-x.o)/x.o*100:null;return '<tr style="cursor:default"><td><b>'+esc(x.k)+'</b><span class="dim">/IDR</span></td><td>'+idxRp(x.p)+(ch!=null?' <span class="'+cls(ch)+'">'+pct(ch)+'</span>':'')+'</td><td class="hm">'+idxRp(x.h)+'</td><td class="hm">'+idxRp(x.l)+'</td><td>'+bigv(x.v,'Rp')+'</td></tr>'}).join('');
 $('#idx-note').textContent=IDXD.rows.size<10?'Data realtime terisi bertahap ('+IDXD.rows.size+' pasangan sejauh ini).':'';$('#idx-pn').style.display=''}
/* USDT/IDR Indodax (indikatif, ada premi/diskon kripto terhadap kurs antarbank) */
function usdtIdr(){const x=IDXD.rows.get('usdtidr');return x&&Date.now()-x.t<5*60e3?x.p:null}
/* REST lama (tidak mengirim header CORS di browser; dipakai hanya bila WebSocket gagal) */
async function loadIdx(){IDXD.t=Date.now();try{const d=(await J('https://indodax.com/api/summaries')).tickers;
 for(const [k,v] of Object.entries(d)){if(!k.endsWith('_idr'))continue;const p=V.num(v.last,0);if(p==null)continue;const pair=k.replace('_','');
  IDXD.rows.set(pair,{k:k.replace('_idr','').toUpperCase(),p,h:V.num(v.high,0)||p,l:V.num(v.low,0)||p,o:null/* REST tidak memberi harga 24 jam lalu */,v:V.num(v.vol_idr,0)||0,t:Date.now()})}
 fresh('idx');renderIdx();paintCards()}catch(e){freshFail('idx',e);IDXD.t=Date.now()+270e3;/* keduanya gagal: coba lagi 5 mnt */if(!IDXD.rows.size){$('#idx-pn').style.display='';$('#idx-note').textContent='Data Indodax sedang tidak terjangkau (WebSocket dan REST). Mencoba lagi otomatis.'}}}

/* ---------- logam mulia: Gold-API (Tahap 13a), cadangan PAXG Binance ---------- */
/* [kode, label, indeks widget di CMD (js/tabs.js) untuk klik kartu] */
const MET={},METS=[['XAG','PERAK / TROY OZ',1],['XPT','PLATINUM / TROY OZ',6],['XPD','PALADIUM / TROY OZ',7],['HG','TEMBAGA / POUND',5]];
let metBusy=false;
async function loadMetals(){if(metBusy)return;metBusy=true;const syms=['XAU'].concat(isOn('komoditas')?METS.map(m=>m[0]):[]);
 try{for(const s of syms){try{const d=await J('https://api.gold-api.com/price/'+s,10000);const p=V.num(d&&d.price,0);if(!p)throw new Error('harga tidak valid');MET[s]={p,t:Date.now()};if(s==='XAU')fresh('gold')}
   catch(e){if(s==='XAU')freshFail('gold',e)/* review B7: logam lain yang gagal tidak membuat status emas merah */}}}
 finally{metBusy=false}paintCards()}
/* harga emas: XAU Gold-API bila < 5 mnt, selain itu PAXGUSDT Binance (sumber lama) */
function goldNow(){const x=MET.XAU,g=S.tick.get('PAXGUSDT');if(x&&Date.now()-x.t<5*60e3)return{p:x.p,src:'XAU spot · Gold-API',ch:g?chg(g):null};if(g)return{p:g.c,src:'PAXG · Binance',ch:chg(g)};return null}

/* ---------- valas ---------- */
const CN={IDR:'Rupiah Indonesia',USD:'Dolar AS',EUR:'Euro',JPY:'Yen Jepang',GBP:'Pound Inggris',SGD:'Dolar Singapura',MYR:'Ringgit Malaysia',AUD:'Dolar Australia',CNY:'Yuan Tiongkok',HKD:'Dolar Hong Kong',KRW:'Won Korea',SAR:'Riyal Saudi',AED:'Dirham UEA',THB:'Baht Thailand',TWD:'Dolar Taiwan',CHF:'Franc Swiss',CAD:'Dolar Kanada',NZD:'Dolar Selandia Baru',INR:'Rupee India',PHP:'Peso Filipina',VND:'Dong Vietnam',BND:'Dolar Brunei',TRY:'Lira Turki',RUB:'Rubel Rusia',QAR:'Riyal Qatar',KWD:'Dinar Kuwait',EGP:'Pound Mesir',BRL:'Real Brasil',MXN:'Peso Meksiko',ZAR:'Rand Afrika Selatan',SEK:'Krona Swedia',NOK:'Krone Norwegia',DKK:'Krone Denmark',PLN:'Zloty Polandia'};
const FRK=new Set('AUD BRL CAD CHF CNY CZK DKK EUR GBP HKD HUF IDR ILS INR ISK JPY KRW MXN MYR NOK NZD PHP PLN RON SEK SGD THB TRY USD ZAR'.split(' '));
async function loadFx(){try{const d=await J('https://open.er-api.com/v6/latest/USD');if(d.result!=='success')throw 0;/* Tahap 9: hanya kode mata uang 3 huruf & angka positif yang dipakai */
 const rates={};for(const k in d.rates){const v=V.num(d.rates[k]);if(/^[A-Z]{3}$/.test(k)&&v>0)rates[k]=v}if(!rates.IDR||!rates.USD)throw 0;d.rates=rates;S.rates=rates;S.idr=rates.IDR;
 $('#fx-date').textContent='diperbarui '+new Date(d.time_last_update_unix*1000).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
 if(!$('#fx-f').options.length){const ks=Object.keys(CN).concat(Object.keys(d.rates).filter(k=>!CN[k]).sort());const o=ks.filter(k=>d.rates[k]).map(k=>'<option value="'+k+'">'+k+(CN[k]?' — '+CN[k]:'')+'</option>').join('');$('#fx-f').innerHTML=o;$('#fx-t').innerHTML=o;$('#fx-f').value='USD';$('#fx-t').value='IDR'}
 fresh('fx');fillFx();calcFx();paintCards();if(S.cur==='IDR')curRepaint()}catch(e){freshFail('fx',e);if(!S.rates)$('#fx-note').textContent='Sumber kurs tidak terjangkau saat ini.'}}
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
