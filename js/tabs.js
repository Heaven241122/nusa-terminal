'use strict';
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
/* review B10: widget dibangun ulang setelah tab SAHAM terlihat (autosize butuh ukuran nyata) */
let stockPending=false;
function goStock(sym){if(location.hash!=='#saham'){stSym=sym;if(done.has('saham'))stockPending=true;location.hash='#saham'}else setStock(sym)}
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
/* Tahap 4: widget TradingView hanya dipertahankan untuk 2 tab terakhir yang dibuka; sisanya dilepas dan dimuat ulang saat dibuka lagi */
const TVTABS=['ringkasan','bei','saham','valas','komoditas'],tvLru=[];
function tvEvict(id){const sec=$('#'+id);if(!sec)return;sec.querySelectorAll('.tvw').forEach(el=>el.replaceChildren());if(id==='komoditas')$('#cmd-grid').replaceChildren();done.delete(id)}
function show(){let id=(location.hash||'#ringkasan').slice(1);if(!INIT[id])id='ringkasan';
 $$('section').forEach(s=>s.classList.toggle('on',s.id===id));$$('#nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+id));
 if(!done.has(id)){done.add(id);INIT[id]()}
 if(TVTABS.includes(id)){const k=tvLru.indexOf(id);if(k>=0)tvLru.splice(k,1);tvLru.push(id);while(tvLru.length>2)tvEvict(tvLru.shift())}
 if(id==='kripto'){kriptoShow();if(needK){needK=false;loadK()}}
 if(id==='saham'&&stockPending){stockPending=false;setStock(stSym)}
 if(id==='valas')fxHist();
 if(id==='komoditas'&&!(MET.XAG&&Date.now()-MET.XAG.t<10*60e3))loadMetals();/* perak, platinum, paladium, tembaga */
 paintOn();movers();scrollTo(0,0);setTimeout(()=>scrollTo(0,0),0)}
addEventListener('hashchange',show);
