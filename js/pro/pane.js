'use strict';
/* ---------- pane (satu grafik) ---------- */
const DEF_SYMS=['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','DOGEUSDT','ADAUSDT','LINKUSDT','AVAXUSDT','SUIUSDT','TRXUSDT','LTCUSDT','DOTUSDT','NEARUSDT','APTUSDT','PAXGUSDT'];
function defCfg(i){return{sym:DEF_SYMS[i%DEF_SYMS.length],iv:i===0?'15m':['1h','4h','5m','1d','15m','1h','4h'][(i-1)%7],type:'candle',vol:true,vp:false,pat:false,inds:i===0?[{id:'a1',type:'ema',p:{len:50},src:'close'},{id:'a2',type:'rsi',p:{len:14},src:'close'}]:[]}}
function saveP(){try{localStorage.setItem('nt-pro',JSON.stringify({layout:P.layout,active:P.active,panes:P.panes.map(p=>p.cfg).concat(P.extra||[])}))}catch(e){}}
/* Tahap 8: di HP maks. 4 grafik dirender; konfigurasi grafik lainnya tetap disimpan */
const MOB_PANES=4,isMob=()=>innerWidth<=900;
/* Tahap 9: konfigurasi PRO dari localStorage divalidasi; nilai tak dikenal diganti bawaan */
function vInd(x){if(!x||!IND[x.type])return null;const d=IND[x.type],p={};for(const k in d.p){const v=V.num((x.p||{})[k],0,100000);p[k]=v==null?d.p[k]:v}
 const src=V.str(x.src,30,/^(close|open|high|low|hl2|hlc3|ohlc4|volume|i\w{1,24}\.\d)$/)||'close';
 const cols=Array.isArray(x.cols)?x.cols.map(c=>V.str(c,7,/^#[0-9a-fA-F]{6}$/)||undefined):undefined;
 return{id:V.str(x.id,24,/^\w+$/)||'n'+Math.random().toString(36).slice(2,8),type:x.type,p,src,cols}}
function vPaneCfg(c){c=c&&typeof c==='object'?c:{};const o={};
 const sym=V.str(c.sym,40,/^[A-Z0-9]+([\/*+-][A-Z0-9]+)?$/);if(sym)o.sym=sym;const iv=V.str(c.iv,12,/^[\w.%]+$/);if(iv)o.iv=iv;
 const type=V.oneOf(c.type,['candle','bar','heikin','volc','line','area']);if(type)o.type=type;
 for(const k of ['vol','vp','pat'])if(typeof c[k]==='boolean')o[k]=c[k];
 o.inds=V.arr(c.inds).map(vInd).filter(Boolean);return o}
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
 el.querySelector('.ppx').onclick=e=>{e.stopPropagation();if(P.panes.length>1){P.extra=[];const i=P.panes.indexOf(p);P.panes.splice(i,1);destroyPane(p);P.layout=P.panes.length;$('#p-lay').value=String(closestLay(P.layout));if(P.active>=P.panes.length)P.active=P.panes.length-1;layoutGrid();saveP();syncToolbar()}};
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

/* Tahap 7: ambil bar/transaksi yang terlewat selama terputus lalu gabungkan; celah terlalu besar → muat ulang penuh */
async function resyncPane(p){if(p.dead||!p.iv||!p.chart||p.olding)return;const id=p.load,iv=p.iv,sp=p.cfg.sp;
 try{if(iv.kind==='time'){if(!p.base.length)return loadPane(p);
   const merge=(arr,k)=>{if(!k.length)return arr;const f=k[0].t;if(arr.length&&f>arr[arr.length-1].t)return null;/* celah > 1000 bar */let i=arr.length;while(i>0&&arr[i-1].t>=f)i--;return arr.slice(0,i).concat(k)};
   const [ka,kb]=await Promise.all([fetchK(sp?sp.a:p.cfg.sym,iv.base,1000),sp?fetchK(sp.b,iv.base,1000):null]);if(id!==p.load||p.dead)return;
   const a=merge(p.base,ka),b=sp?merge(p.baseB,kb):null;if(!a||sp&&!b)return loadPane(p);
   p.base=a;if(sp)p.baseB=b;p.bars=aggregate(sp?combine(p.base,p.baseB,sp.op):p.base,iv);renderFull(p)}
  else if(p.builder&&p.lastAgg){let from=p.lastAgg+1;
   for(let pg=0;pg<5;pg++){const tr=await B('/api/v3/aggTrades?symbol='+p.cfg.sym+'&limit=1000&fromId='+from);if(id!==p.load||p.dead)return;
    for(const x of tr){if(x.a<=p.lastAgg)continue;p.lastAgg=x.a;p.builder.feed(x.T/1000,+x.p,+x.q,!x.m)}if(tr.length<1000){renderFull(p);return}from=p.lastAgg+1}
   loadPane(p)/* lebih dari 5.000 transaksi terlewat */}}
 catch(e){}}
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
 if(capPane(p))renderFull(p);else schedLast(p)}}
/* Tahap 8: batasi memori saat live. Bila melewati MAXBARS/MAXBASE, buang 10% data tertua sekaligus (jarang terjadi) */
function capPane(p){if(p.replay||!p.iv)return false;
 if(p.iv.kind!=='time'){const b=p.bars;if(b.length<=MAXBARS)return false;b.splice(0,b.length-Math.floor(MAXBARS*.9));return true}
 if(p.bars.length<=MAXBARS&&p.base.length<=MAXBASE)return false;
 const keepBars=Math.floor(MAXBARS*.9),t0=p.bars.length>keepBars?p.bars[p.bars.length-keepBars].t:-Infinity,
  keepBase=Math.floor(MAXBASE*.9),t1=p.base.length>keepBase?p.base[p.base.length-keepBase].t:-Infinity,cut=Math.max(t0,t1);
 p.base=p.base.filter(x=>x.t>=cut);if(p.cfg.sp)p.baseB=p.baseB.filter(x=>x.t>=cut);
 p.bars=aggregate(p.cfg.sp?combine(p.base,p.baseB,p.cfg.sp.op):p.base,p.iv);if(p.bars.length&&p.bars[0].t<cut)p.bars.shift();/* bucket pertama mungkin tidak lengkap */
 p.old=true;return true}
function schedLast(p){if(p.rT)return;p.rT=setTimeout(()=>{p.rT=0;renderLast(p)},250)}
