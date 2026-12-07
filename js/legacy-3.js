'use strict';
/* =====================================================================
   BERITA dari umpan RSS media gratis + SIARAN LANGSUNG YouTube
   ===================================================================== */
const FEEDS=[
 ['gn-id','Google Berita · Bisnis','id','https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=id&gl=ID&ceid=ID:id'],
 ['cnbcid-m','CNBC Indonesia','id','https://www.cnbcindonesia.com/market/rss'],
 ['cnbcid-n','CNBC Indonesia','id','https://www.cnbcindonesia.com/news/rss'],
 ['antara','Antara','id','https://www.antaranews.com/rss/ekonomi'],
 ['detik','Detik Finance','id','https://finance.detik.com/rss'],
 ['cnnid','CNN Indonesia','id','https://www.cnnindonesia.com/ekonomi/rss'],
 ['tempo','Tempo','id','https://rss.tempo.co/bisnis'],
 ['itrust','Investortrust','id','https://investortrust.id/rss/market.rss'],
 ['gn-us','Google News · Business','glb','https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-US&gl=US&ceid=US:en'],
 ['cnbc','CNBC','glb','https://www.cnbc.com/id/100003114/device/rss/rss.html'],
 ['cnbc-f','CNBC','glb','https://www.cnbc.com/id/10000664/device/rss/rss.html'],
 ['mw','MarketWatch','glb','https://feeds.marketwatch.com/marketwatch/topstories'],
 ['yf','Yahoo Finance','glb','https://finance.yahoo.com/news/rssindex'],
 ['inv','Investing.com','glb','https://www.investing.com/rss/news_25.rss'],
 ['bbg','Bloomberg','glb','https://feeds.bloomberg.com/markets/news.rss'],
 ['ft','Financial Times','glb','https://www.ft.com/?format=rss'],
 ['bbc-b','BBC Business','glb','https://feeds.bbci.co.uk/news/business/rss.xml'],
 ['sa','Seeking Alpha','glb','https://seekingalpha.com/market_currents.xml'],
 ['fxl','ForexLive','fx','https://www.forexlive.com/feed/news'],
 ['inv-fx','Investing.com · Valas','fx','https://www.investing.com/rss/news_1.rss'],
 ['inv-c','Investing.com · Komoditas','fx','https://www.investing.com/rss/news_11.rss'],
 ['inv-e','Investing.com · Ekonomi','fx','https://www.investing.com/rss/news_14.rss'],
 ['cnbc-e','CNBC · Ekonomi','fx','https://www.cnbc.com/id/20910258/device/rss/rss.html'],
 ['cd','CoinDesk','kr','https://www.coindesk.com/arc/outboundfeeds/rss/'],
 ['ct','Cointelegraph','kr','https://cointelegraph.com/rss'],
 ['dc','Decrypt','kr','https://decrypt.co/feed'],
 ['tb','The Block','kr','https://www.theblock.co/rss.xml'],
 ['gn-w','Google News · World','dunia','https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-US&gl=US&ceid=US:en'],
 ['gn-iw','Google Berita · Dunia','dunia','https://news.google.com/rss/headlines/section/topic/WORLD?hl=id&gl=ID&ceid=ID:id'],
 ['bbc','BBC','dunia','https://feeds.bbci.co.uk/news/world/rss.xml'],
 ['aj','Al Jazeera','dunia','https://www.aljazeera.com/xml/rss/all.xml'],
 ['dw','DW','dunia','https://rss.dw.com/rdf/rss-en-all'],
 ['grd','The Guardian','dunia','https://www.theguardian.com/world/rss'],
 ['npr','NPR','dunia','https://feeds.npr.org/1004/rss.xml']
];
const NCATS=[['all','SEMUA'],['id','INDONESIA'],['glb','PASAR GLOBAL'],['fx','VALAS · KOMODITAS · MAKRO'],['kr','KRIPTO'],['dunia','DUNIA']];
const MINI_FEEDS=['gn-id','cnbcid-m','antara','gn-us','cnbc','inv','ct'];
/* jalur pengambilan: langsung, lalu beberapa proxy CORS gratis bergantian */
const NPX=[
 ['langsung',u=>u],
 ['codetabs',u=>'https://api.codetabs.com/v1/proxy?quest='+encodeURIComponent(u)],
 ['allorigins',u=>'https://api.allorigins.win/raw?url='+encodeURIComponent(u)],
 ['corsproxy',u=>'https://corsproxy.io/?url='+encodeURIComponent(u)],
 ['rss2json',u=>'https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(u)]
];
const NW={items:new Map(),st:{},last:{},fpx:{},cat:'all',q:'',src:'',loaded:new Set(),busy:0,queue:[],inq:new Set()};
try{NW.fpx=JSON.parse(localStorage.getItem('nt-fpx')||'{}');NW.cat=localStorage.getItem('nt-ncat')||'all'}catch(e){}

function tmo(ms){const c=new AbortController();setTimeout(()=>c.abort(),ms);return c.signal}
const kid=(el,n)=>{for(const c of el.children)if(c.localName===n)return c;return null};
const ktx=(el,n)=>{const c=kid(el,n);return c?c.textContent.trim():''};
const plain=s=>{if(!s)return '';try{return (new DOMParser().parseFromString(s,'text/html').body.textContent||'').replace(/\s+/g,' ').trim()}catch(e){return String(s).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()}};
const okUrl=u=>/^https?:\/\//i.test(u||'')?u:'';
const cut=(s,n)=>s.length>n?s.slice(0,n).replace(/\s+\S*$/,'')+'…':s;
function parseFeed(txt){const doc=new DOMParser().parseFromString(txt,'text/xml');if(doc.querySelector('parsererror'))throw new Error('xml');
 const els=[...doc.getElementsByTagName('item'),...doc.getElementsByTagName('entry')];if(!els.length&&!/<rss|<feed|<rdf/i.test(txt.slice(0,600)))throw new Error('bukan rss');
 return els.slice(0,40).map(el=>{let link=ktx(el,'link');if(!link){const l=[...el.children].find(c=>c.localName==='link'&&(!c.getAttribute('rel')||c.getAttribute('rel')==='alternate'));link=l?l.getAttribute('href'):''}
  if(!link){const g=ktx(el,'guid');if(/^https?:/.test(g))link=g}
  const date=ktx(el,'pubDate')||ktx(el,'published')||ktx(el,'updated')||ktx(el,'date');const srcEl=kid(el,'source');
  return{title:plain(ktx(el,'title')),link,date,desc:plain(ktx(el,'description')||ktx(el,'summary')||ktx(el,'encoded')),via:srcEl?srcEl.textContent.trim():''}})}
async function getFeed(f){const order=[];const pref=NW.fpx[f[0]];if(pref!=null&&NPX[pref])order.push(pref);NPX.forEach((_,i)=>{if(!order.includes(i))order.push(i)});let err;
 for(const i of order){const [name,mk]=NPX[i];try{const r=await fetch(mk(f[3]),{signal:tmo(i===0?6000:11000),cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);
   let list;if(name==='rss2json'){const j=await r.json();if(j.status!=='ok')throw new Error('r2j');list=j.items.map(x=>({title:plain(x.title),link:x.link,date:x.pubDate,desc:plain(x.description),via:''}))}
   else list=parseFeed(await r.text());
   if(!list.length)throw new Error('kosong');if(NW.fpx[f[0]]!==i){NW.fpx[f[0]]=i;try{localStorage.setItem('nt-fpx',JSON.stringify(NW.fpx))}catch(e){}}return{list,via:name}}
  catch(e){err=e}}throw err||new Error('gagal')}
function addItems(f,list){const nowT=Date.now();let added=0;
 for(const x of list){let title=x.title,src=f[1];if(!title)continue;
  if(f[0].startsWith('gn-')){if(x.via){src=x.via;title=title.replace(new RegExp('\\s+-\\s+'+x.via.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$'),'')}else{const m=title.match(/^(.*)\s+-\s+([^-]{2,40})$/);if(m){title=m[1];src=m[2]}}}
  let t=Date.parse(x.date);if(!isFinite(t))t=nowT;if(t>nowT+60000)t=nowT;
  const link=okUrl(x.link),key=(title.toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,90))||link;if(!key)continue;
  const old=NW.items.get(key);if(old){if(!old.cats.includes(f[2]))old.cats.push(f[2]);continue}
  let desc=x.desc&&x.desc.toLowerCase()!==title.toLowerCase()?x.desc:'';if(desc.startsWith(title))desc=desc.slice(title.length).trim();
  NW.items.set(key,{key,t,title:cut(title,220),link,src,cats:[f[2]],desc:cut(desc,160),fresh:NW.loaded.has(f[0])});added++}
 NW.loaded.add(f[0]);return added}
function queueFeeds(ids,force){const nowT=Date.now();for(const id of ids){const f=FEEDS.find(x=>x[0]===id);if(!f||NW.inq.has(id))continue;if(!force&&nowT-(NW.last[id]||0)<90000)continue;NW.inq.add(id);NW.queue.push(f)}pump()}
function pump(){while(NW.busy<4&&NW.queue.length){const f=NW.queue.shift();NW.busy++;
 setTimeout(async()=>{try{const r=await getFeed(f);addItems(f,r.list);NW.st[f[0]]={ok:true,n:r.list.length,via:r.via,t:Date.now()}}catch(e){NW.st[f[0]]={ok:false,err:String(e&&e.message||e),t:Date.now()}}
  NW.last[f[0]]=Date.now();NW.inq.delete(f[0]);NW.busy--;schedNews();pump()},NW.busy*220)}}
let nwT=0;function schedNews(){if(nwT)return;nwT=setTimeout(()=>{nwT=0;renderNews();renderMini()},300)}
function ago(t){const s=Math.max(0,(Date.now()-t)/1000);return s<60?'baru saja':s<3600?Math.floor(s/60)+' mnt lalu':s<86400?Math.floor(s/3600)+' jam lalu':Math.floor(s/86400)+' hari lalu'}
const wib=t=>new Date(t).toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit',hour12:false});
function feedsOf(cat){return FEEDS.filter(f=>cat==='all'||f[2]===cat).map(f=>f[0])}
function itemHtml(x,mini){const nw=Date.now()-x.t<15*60000;
 return '<div class="nwi'+(x.fresh&&!x.seen?' fl':'')+'"><div class="nwm"><span class="'+(nw?'up':'dim')+'">'+ago(x.t)+'</span><span class="dim">'+wib(x.t)+' WIB</span><span class="nws">'+esc(x.src)+'</span>'+(nw?'<span class="nwb">BARU</span>':'')+'</div>'+
  (x.link?'<a href="'+esc(x.link)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+'</a>':'<b>'+esc(x.title)+'</b>')+(!mini&&x.desc?'<div class="nwd">'+esc(x.desc)+'</div>':'')+'</div>'}
function renderNews(){if(!$('#berita').classList.contains('on'))return;const q=NW.q.toLowerCase(),cat=NW.cat;
 const all=[...NW.items.values()].filter(x=>cat==='all'||x.cats.includes(cat));
 const srcs=[...new Set(all.map(x=>x.src))].sort((a,b)=>a.localeCompare(b));const sel=$('#nw-src');
 const cur=NW.src;sel.innerHTML='<option value="">Semua sumber ('+srcs.length+')</option>'+srcs.map(s=>'<option'+(s===cur?' selected':'')+'>'+esc(s)+'</option>').join('');
 const list=all.filter(x=>(!NW.src||x.src===NW.src)&&(!q||x.title.toLowerCase().includes(q)||x.desc.toLowerCase().includes(q))).sort((a,b)=>b.t-a.t).slice(0,300);
 $('#nw-list').innerHTML=list.length?list.map(x=>itemHtml(x)).join(''):'<div class="note">'+(NW.busy||NW.queue.length?'Mengambil berita…':'Tidak ada berita yang cocok.')+'</div>';list.forEach(x=>x.seen=true);
 const ids=feedsOf(cat),ok=ids.filter(i=>NW.st[i]&&NW.st[i].ok).length,bad=ids.filter(i=>NW.st[i]&&!NW.st[i].ok);
 $('#nw-st').innerHTML=(NW.busy||NW.queue.length?'<span class="wr">memperbarui…</span> ':'')+ok+'/'+ids.length+' sumber aktif'+(bad.length?' · <span class="dn" title="'+esc(bad.map(i=>FEEDS.find(f=>f[0]===i)[1]+': '+NW.st[i].err).join('\n'))+'">'+bad.length+' gagal</span>':'')+' · '+nf(list.length,0)+' berita'}
function renderMini(){if(!$('#ringkasan').classList.contains('on'))return;const el=$('#nw-mini');if(!el)return;
 const list=[...NW.items.values()].sort((a,b)=>b.t-a.t).slice(0,12);el.innerHTML=list.length?list.map(x=>itemHtml(x,true)).join(''):'<div class="note">Mengambil berita…</div>'}
function setupNews(){
 $('#nw-cat').innerHTML=NCATS.map(c=>'<button class="btn'+(c[0]===NW.cat?' on':'')+'" data-c="'+c[0]+'">'+c[1]+'</button>').join('');
 $('#nw-cat').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;NW.cat=b.dataset.c;NW.src='';try{localStorage.setItem('nt-ncat',NW.cat)}catch(x){}$$('#nw-cat .btn').forEach(x=>x.classList.toggle('on',x===b));queueFeeds(feedsOf(NW.cat));renderNews()};
 $('#nw-q').oninput=e=>{NW.q=e.target.value.trim();renderNews()};
 $('#nw-src').onchange=e=>{NW.src=e.target.value;renderNews()};
 $('#nw-re').onclick=()=>{queueFeeds(feedsOf(NW.cat),true);renderNews()}}

/* ---------------- SIARAN LANGSUNG ---------------- */
const TVCH=[
 ['Bloomberg TV','c:UCIALMKvObZNtJ6AmdCLP7Lg','keu'],['Yahoo Finance','c:UCEAZeUIeJs0IjQiqTCdVSIg','keu'],['CNBC Television','c:UCrp_UI8XtuYfpiqluWLD7Lw','keu'],['CNBC Indonesia','c:UCGN9JsnkvK05v2lnTI_-uGA','keu'],
 ['Kompas TV','c:UC5BMIWZe9isJXLZZWPWvBlg','id'],['CNN Indonesia','c:UC_vt34wimdCzdkrzVejwX9g','id'],
 ['Sky News','c:UCoMdktPbSTixAyNGwb-UYkQ','glb'],['Al Jazeera English','c:UCNye-wNBqNL5ZzHSJj3l8Bg','glb'],['DW News','c:UCknLrEdhRCp1aegoMqRaCZg','glb'],
 ['France 24 English','c:UCQfwfsi5VrQ8yKZ-UWmAEFg','glb'],['CNA','c:UC83jt4dlz1Gjl58fzQrrKZg','glb'],['ABC News (AS)','c:UCBi2mrWuNuyYy4gbM6fU18Q','glb']];
const TVG=[['keu','KEUANGAN'],['id','INDONESIA'],['glb','BERITA GLOBAL'],['own','KANAL SAYA']];
const TV={lay:1,slots:['c:UCIALMKvObZNtJ6AmdCLP7Lg','c:UCEAZeUIeJs0IjQiqTCdVSIg','c:UCGN9JsnkvK05v2lnTI_-uGA','c:UCNye-wNBqNL5ZzHSJj3l8Bg'],act:0,own:[],force:false};
try{const s=JSON.parse(localStorage.getItem('nt-tv')||'null');if(s){Object.assign(TV,{lay:s.lay||1,slots:s.slots||TV.slots,own:s.own||[]})}}catch(e){}
const saveTV=()=>{try{localStorage.setItem('nt-tv',JSON.stringify({lay:TV.lay,slots:TV.slots,own:TV.own}))}catch(e){}};
const isFile=location.protocol==='file:';
const allCh=()=>TVCH.concat(TV.own.map(o=>[o[0],o[1],'own']));
const chName=k=>{const c=allCh().find(x=>x[1]===k);return c?c[0]:'Video'};
function chSrc(k){const id=k.slice(2);return k[0]==='c'?'https://www.youtube.com/embed/live_stream?channel='+id+'&autoplay=1&mute=1&playsinline=1':'https://www.youtube.com/embed/'+id+'?autoplay=1&mute=1&playsinline=1'}
function chLink(k){const id=k.slice(2);return k[0]==='c'?'https://www.youtube.com/channel/'+id+'/live':'https://www.youtube.com/watch?v='+id}
function parseCh(v){v=String(v||'').trim();let m=v.match(/(UC[\w-]{22})/);if(m)return 'c:'+m[1];m=v.match(/(?:v=|youtu\.be\/|\/live\/|\/embed\/|\/shorts\/)([\w-]{11})/);if(m)return 'v:'+m[1];if(/^[\w-]{11}$/.test(v))return 'v:'+v;return null}
function renderTV(){const el=$('#tv-g');if(!el||el.dataset.off)return;$('#tv-warn').style.display=isFile&&!TV.force?'':'none';
 $$('#tv-lay .btn').forEach(b=>b.classList.toggle('on',+b.dataset.l===TV.lay));el.style.setProperty('--tc',TV.lay===1?1:2);
 const want=TV.slots.slice(0,TV.lay);const kids=[...el.children];
 want.forEach((k,i)=>{let s=kids[i];const sig=k+'|'+(isFile&&!TV.force?'card':'emb');
  if(!s){s=document.createElement('div');s.className='tvs';el.appendChild(s)}
  s.classList.toggle('act',i===TV.act&&TV.lay>1);s.dataset.i=i;
  if(s.dataset.sig===sig){s.querySelector('.tvn').textContent=chName(k);return}s.dataset.sig=sig;
  const head='<div class="tvh"><b class="tvn">'+esc(chName(k))+'</b><a href="'+chLink(k)+'" target="_blank" rel="noopener noreferrer">Buka di YouTube ↗</a></div>';
  s.innerHTML=head+(isFile&&!TV.force?'<div class="tvbox tvcard"><a class="btn on" href="'+chLink(k)+'" target="_blank" rel="noopener noreferrer">▶ TONTON '+esc(chName(k).toUpperCase())+' DI YOUTUBE</a></div>':
   '<div class="tvbox"><iframe src="'+chSrc(k)+'" title="'+esc(chName(k))+'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>')});
 kids.slice(want.length).forEach(k=>k.remove());
 $('#tv-ch').innerHTML=TVG.map(g=>{const cs=allCh().filter(c=>c[2]===g[0]);if(!cs.length)return '';return '<div class="tvgr"><span class="dim">'+g[1]+'</span>'+cs.map(c=>'<button class="btn'+(want.includes(c[1])?' on':'')+'" data-k="'+esc(c[1])+'">'+esc(c[0])+(g[0]==='own'?' <span data-del="'+esc(c[1])+'" title="Hapus">×</span>':'')+'</button>').join('')+'</div>'}).join('');
 $('#tv-hint').textContent=TV.lay>1?'Klik judul layar untuk memilihnya (bertepi biru), lalu klik nama kanal.':'Klik nama kanal untuk menggantinya.'}
function setupTV(){
 $('#tv-lay').onclick=e=>{const b=e.target.closest('[data-l]');if(!b)return;TV.lay=+b.dataset.l;TV.act=Math.min(TV.act,TV.lay-1);saveTV();renderTV()};
 $('#tv-g').onclick=e=>{const s=e.target.closest('.tvs');if(s&&!e.target.closest('.tvh'))return;if(!s||e.target.closest('a'))return;TV.act=+s.dataset.i;renderTV()};
 $('#tv-ch').onclick=e=>{const d=e.target.closest('[data-del]');if(d){TV.own=TV.own.filter(o=>o[1]!==d.dataset.del);saveTV();renderTV();return}
  const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k,ex=TV.slots.slice(0,TV.lay).indexOf(k);
  if(ex>=0&&TV.lay>1){TV.act=ex;renderTV();return}TV.slots[TV.act]=k;if(TV.lay>1)TV.act=(TV.act+1)%TV.lay;saveTV();renderTV()};
 $('#tv-add').onsubmit=e=>{e.preventDefault();const k=parseCh($('#tv-aid').value);if(!k){toast('Isi ID kanal (diawali UC…) atau tautan video YouTube.');return}
  const n=$('#tv-an').value.trim().slice(0,30)||(k[0]==='c'?'Kanal ':'Video ')+k.slice(2,8);TV.own=TV.own.filter(o=>o[1]!==k);TV.own.push([n,k]);TV.slots[TV.act]=k;$('#tv-aid').value='';$('#tv-an').value='';saveTV();renderTV()};
 $('#tv-off').onclick=()=>{$('#tv-g').innerHTML='';$('#tv-g').dataset.off='1';$('#tv-off').style.display='none';$('#tv-on').style.display=''};
 $('#tv-on').onclick=()=>{delete $('#tv-g').dataset.off;$('#tv-off').style.display='';$('#tv-on').style.display='none';renderTV()};
 $('#tv-force').onclick=()=>{TV.force=true;$('#tv-g').innerHTML='';renderTV()}}

/* registrasi */
INIT.berita=()=>{setupNews();setupTV();renderTV();queueFeeds(feedsOf(NW.cat));renderNews()};
setInterval(()=>{if($('#berita').classList.contains('on')&&!document.hidden){queueFeeds(feedsOf(NW.cat));renderNews()}else if($('#ringkasan').classList.contains('on')&&!document.hidden){queueFeeds(MINI_FEEDS);renderMini()}},120000);
setInterval(()=>{if(!document.hidden){renderNews();renderMini()}},30000);
addEventListener('hashchange',()=>{if(location.hash===''||location.hash==='#ringkasan'){queueFeeds(MINI_FEEDS);renderMini()}});
setTimeout(()=>{queueFeeds(MINI_FEEDS);renderMini()},1500);

addEventListener('load',()=>setTimeout(()=>scrollTo(0,0),0));
boot();
