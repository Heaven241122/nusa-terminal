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
/* Tahap 12: jalur pengambilan. Diuji 2026-12-07: hanya 5 feed yang mengizinkan CORS langsung; codetabs (HTTP 521)
   dan corsproxy (HTTP 401) dihapus. Feed lain langsung lewat proxy agar console bersih dari error CORS. */
const DIRECT=new Set(['itrust','cnbc','cnbc-f','cnbc-e','dw']);
const NPX=[
 ['langsung',u=>u,4000],
 ['rss2json',u=>'https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(u),8000],
 ['allorigins',u=>'https://api.allorigins.win/raw?url='+encodeURIComponent(u),8000]
];
const NW={items:new Map(),st:{},last:{},fpx:{},cat:'all',q:'',src:'',loaded:new Set(),busy:0,queue:[],inq:new Set(),br:{},bo:{},live:false,cacheAt:0,gd:{},srcSig:'',roundOk:0};
{const f=V.json('nt-fpx2',{});if(f&&typeof f==='object')for(const k in f){const v=V.oneOf(f[k],NPX.map(x=>x[0]));if(v&&/^[\w-]{1,12}$/.test(k))NW.fpx[k]=v}
 NW.cat=V.oneOf(localStorage.getItem('nt-ncat'),NCATS.map(c=>c[0]))||'all'}

function tmo(ms){if(AbortSignal.timeout)return AbortSignal.timeout(ms);const c=new AbortController();setTimeout(()=>c.abort(),ms);return c.signal}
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
/* circuit breaker per proxy: 3 kegagalan jaringan berturut-turut → dilewati 10 menit, lalu dicoba 1× (setengah terbuka) */
const brOpen=n=>{const b=NW.br[n];return !!b&&b.until>Date.now()};
function brFail(n){const b=NW.br[n]||(NW.br[n]={fail:0,until:0});if(++b.fail>=3)b.until=Date.now()+10*60e3}
function brOk(n){delete NW.br[n]}
/* jeda min. 0,6 dtk antar-permintaan ke proxy (sopan terhadap layanan gratis; kuota rss2json ditangani circuit breaker) */
let pxNext=0;function pacePx(){const now=Date.now(),w=Math.max(0,pxNext-now);pxNext=Math.max(now,pxNext)+600;return w?new Promise(r=>setTimeout(r,w)):null}
async function getFeed(f){const names=NPX.map(x=>x[0]).filter(n=>n!=='langsung'||DIRECT.has(f[0]));
 const pref=NW.fpx[f[0]];if(pref&&names.includes(pref))names.sort((a,b)=>(b===pref)-(a===pref));
 const t0=Date.now();let err;
 for(const name of names){if(brOpen(name)){err=err||new Error(name+' dijeda (circuit breaker)');continue}
  if(Date.now()-t0>20000)break;/* batas total per feed */
  const [,mk,ms]=NPX.find(x=>x[0]===name);if(name!=='langsung'){const w=pacePx();if(w)await w}
  try{let r;try{r=await fetch(mk(f[3]),{signal:tmo(ms),cache:'no-store'})}catch(e){e.net=true;throw e}
   if(!r.ok){const e=new Error('HTTP '+r.status);e.net=r.status>=500||r.status===429;throw e}
   let list;if(name==='rss2json'){const j=await r.json();if(j.status!=='ok'||!Array.isArray(j.items)){const e=new Error('rss2json: '+String(j.message||'gagal').slice(0,60));e.net=/limit|too many|quota/i.test(j.message||'');throw e}list=j.items.map(x=>({title:plain(x.title),link:x.link,date:x.pubDate,desc:plain(x.description),via:''}))}
   else list=parseFeed(await r.text());
   if(!list.length)throw new Error('kosong');brOk(name);
   if(NW.fpx[f[0]]!==name){NW.fpx[f[0]]=name;try{localStorage.setItem('nt-fpx2',JSON.stringify(NW.fpx))}catch(e){}}return{list,via:name}}
  catch(e){err=e;if(e.net&&name!=='langsung')brFail(name)}}
 throw err||new Error('gagal')}
function addItems(f,list){const nowT=Date.now();let added=0;
 for(const x of list){let title=x.title,src=f[1];if(!title)continue;
  if(f[0].startsWith('gn-')){if(x.via){src=x.via;title=title.replace(new RegExp('\\s+-\\s+'+x.via.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$'),'')}else{const m=title.match(/^(.*)\s+-\s+([^-]{2,40})$/);if(m){title=m[1];src=m[2]}}}
  let t=Date.parse(x.date);if(!isFinite(t))t=nowT;if(t>nowT+60000)t=nowT;
  const link=okUrl(x.link),key=(title.toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,90))||link;if(!key)continue;
  const old=NW.items.get(key);if(old){if(!old.cats.includes(f[2]))old.cats.push(f[2]);continue}
  let desc=x.desc&&x.desc.toLowerCase()!==title.toLowerCase()?x.desc:'';if(desc.startsWith(title))desc=desc.slice(title.length).trim();
  NW.items.set(key,{key,t,title:cut(title,220),link,src,cats:[f[2]],desc:cut(desc,160),fresh:NW.loaded.has(f[0])});added++}
 NW.loaded.add(f[0]);pruneNews();return added}
/* Tahap 8: simpan maks. 1.500 berita dan tidak lebih tua dari 48 jam */
function pruneNews(){const lim=Date.now()-48*3600e3;for(const [k,x] of NW.items)if(x.t<lim)NW.items.delete(k);
 if(NW.items.size>1500){const a=[...NW.items.values()].sort((x,y)=>x.t-y.t);for(let i=0;i<a.length-1500;i++)NW.items.delete(a[i].key)}}
/* feed langsung disegarkan tiap 2 mnt, feed lewat proxy tiap 10 mnt (rss2json gratis: cache ±1 jam, 10.000 req/hari);
   feed yang gagal mundur 2 → 4 → 8 → 30 mnt */
const BOFF=[2,4,8,30];
function queueFeeds(ids,force){const nowT=Date.now();for(const id of ids){const f=FEEDS.find(x=>x[0]===id);if(!f||NW.inq.has(id))continue;
  if(!force){if(nowT-(NW.last[id]||0)<(DIRECT.has(id)?90e3:10*60e3))continue;const bo=NW.bo[id];if(bo&&bo.next>nowT)continue}
  NW.inq.add(id);NW.queue.push(f)}pump()}
function pump(){while(NW.busy<4&&NW.queue.length){const f=NW.queue.shift();NW.busy++;
 setTimeout(async()=>{try{const r=await getFeed(f);addItems(f,r.list);NW.live=true;NW.roundOk++;fresh('news');delete NW.bo[f[0]];NW.st[f[0]]={ok:true,n:r.list.length,via:r.via,t:Date.now()}}
  catch(e){const bo=NW.bo[f[0]]||(NW.bo[f[0]]={n:0});bo.n++;bo.next=Date.now()+BOFF[Math.min(bo.n,BOFF.length)-1]*60e3;
   NW.st[f[0]]=Object.assign({},NW.st[f[0]],{ok:false,err:String(e&&e.message||e).slice(0,100),ft:Date.now(),next:bo.next})}
  NW.last[f[0]]=Date.now();NW.inq.delete(f[0]);NW.busy--;schedNews();pump();if(!NW.busy&&!NW.queue.length)roundDone()},NW.busy*220)}}
/* cache 200 berita terakhir di localStorage: panel langsung terisi walau semua proxy sedang mati */
function saveNewsCache(){try{const a=[...NW.items.values()].filter(x=>!x.gdelt||x.t>Date.now()-6*3600e3).sort((a,b)=>b.t-a.t).slice(0,200).map(x=>({t:x.t,title:x.title,link:x.link,src:x.src,cats:x.cats,desc:x.desc}));
 localStorage.setItem('nt-ncache',JSON.stringify({at:Date.now(),items:a}))}catch(e){}}
function loadNewsCache(){const c=V.json('nt-ncache',null);if(!c||typeof c!=='object')return;const cats=NCATS.map(x=>x[0]);NW.cacheAt=V.num(c.at,0)||0;
 for(const x of V.arr(c.items)){const title=V.str(x&&x.title,300),t=V.num(x&&x.t,0);if(!title||t==null)continue;
  const key=title.toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,90);if(!key||NW.items.has(key))continue;
  NW.items.set(key,{key,t,title,link:okUrl(V.str(x.link,1000)||''),src:(V.str(x.src,80)||'?'),cats:V.arr(x.cats).filter(c=>cats.includes(c)),desc:V.str(x.desc,300)||'',cached:true,fresh:false})}}
loadNewsCache();
/* cadangan terakhir: GDELT DOC 2.0 (CORS *, tanpa kunci; batas 1 permintaan/5 dtk) bila satu putaran tidak menghasilkan berita sama sekali */
const GQ={all:'(ekonomi OR saham OR rupiah OR bitcoin OR stocks OR markets)',id:'(ekonomi OR saham OR rupiah OR IHSG) sourcecountry:indonesia',glb:'(stocks OR markets OR "wall street") sourcelang:english',
 fx:'(forex OR dollar OR gold OR oil OR inflation) sourcelang:english',kr:'(bitcoin OR crypto OR ethereum)',dunia:'(world OR international) sourcelang:english'};
/* review B3: GDELT dipakai bila kategori yang sedang dilihat tidak punya berita segar (bukan hanya bila seluruh sesi kosong);
   putaran tanpa satu pun feed berhasil menandai label berita merah */
function roundDone(){saveNewsCache();if(!NW.roundOk)freshFail('news',new Error('semua feed pada putaran terakhir gagal'));NW.roundOk=0;
 const cat=NW.cat,has=[...NW.items.values()].some(x=>!x.cached&&(cat==='all'||x.cats.includes(cat)));
 if(has||Date.now()-(NW.gd[cat]||0)<15*60e3)return;gdelt(cat)}
async function gdelt(cat){NW.gd[cat]=Date.now();try{const d=await J('https://api.gdeltproject.org/api/v2/doc/doc?query='+encodeURIComponent(GQ[cat]||GQ.all)+'&mode=artlist&maxrecords=50&sort=datedesc&timespan=1d&format=json',25000);
  const c=cat==='all'?'glb':cat;let n=0;for(const a of V.arr(d&&d.articles)){const title=V.str(a&&a.title,400),link=okUrl(V.str(a.url,1000)||'');if(!title||!link)continue;
   const m=/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/.exec(a.seendate||'');const t=m?Date.UTC(+m[1],m[2]-1,+m[3],+m[4],+m[5],+m[6]):Date.now();
   const key=title.toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,90);if(!key||NW.items.has(key))continue;
   NW.items.set(key,{key,t,title:cut(plain(title),220),link,src:(V.str(a.domain,80)||'GDELT')+' · GDELT',cats:[c],desc:'',gdelt:true,fresh:false});n++}
  if(n){fresh('news');NW.st.gdelt={ok:true,n,via:'GDELT',t:Date.now()}}schedNews()}
 catch(e){NW.st.gdelt={ok:false,err:String(e&&e.message||e).slice(0,100),ft:Date.now()}}}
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
 const cur=NW.src,sig=srcs.join('\n');if(sig!==NW.srcSig){NW.srcSig=sig;/* Tahap 12: dibangun ulang hanya bila daftar berubah (dropdown tidak lagi tertutup sendiri) */
  sel.innerHTML='<option value="">Semua sumber ('+srcs.length+')</option>'+srcs.map(s=>'<option'+(s===cur?' selected':'')+'>'+esc(s)+'</option>').join('');sel.value=cur}
 const list=all.filter(x=>(!NW.src||x.src===NW.src)&&(!q||x.title.toLowerCase().includes(q)||x.desc.toLowerCase().includes(q))).sort((a,b)=>b.t-a.t).slice(0,300);
 $('#nw-list').innerHTML=list.length?list.map(x=>itemHtml(x)).join(''):'<div class="note">'+(NW.busy||NW.queue.length?'Mengambil berita…':NW.items.size?'Tidak ada berita yang cocok.':'Semua sumber berita sedang tidak terjangkau dan belum ada berita tersimpan. Halaman mencoba lagi otomatis; lihat RINCIAN SUMBER BERITA.')+'</div>';list.forEach(x=>x.seen=true);
 const ids=feedsOf(cat),ok=ids.filter(i=>NW.st[i]&&NW.st[i].ok).length,bad=ids.filter(i=>NW.st[i]&&!NW.st[i].ok);
 $('#nw-st').innerHTML=(NW.busy||NW.queue.length?'<span class="wr">memperbarui…</span> ':'')+ok+'/'+ids.length+' sumber aktif'+(bad.length?' · <span class="dn" title="'+esc(bad.map(i=>FEEDS.find(f=>f[0]===i)[1]+': '+NW.st[i].err).join('\n'))+'">'+bad.length+' gagal</span>':'')+' · '+nf(list.length,0)+' berita'+(!NW.live&&NW.cacheAt&&all.some(x=>x.cached)?' · <span class="wr">dari cache, disimpan '+ago(NW.cacheAt)+'</span>':'');
 const dt=$('#nw-detail');if(dt&&dt.open)renderFeedDetail()}
/* rincian per sumber: jalur, terakhir berhasil, error terakhir, percobaan berikutnya */
function renderFeedDetail(){const rows=FEEDS.map(f=>{const s=NW.st[f[0]]||{};return '<tr><td class="l">'+esc(f[1])+'</td><td class="l '+(s.ok?'up':s.err?'dn':'dim')+'">'+(s.ok?'OK':s.err?'gagal':'—')+'</td><td class="l">'+esc(s.via||NW.fpx[f[0]]||(DIRECT.has(f[0])?'langsung':'proxy'))+'</td><td>'+(s.t?ago(s.t):'—')+'</td><td class="l" style="white-space:normal">'+esc(s.ok?'':s.err||'')+(s.next&&!s.ok?' · coba lagi '+wib(s.next):'')+'</td></tr>'});
 const br=Object.entries(NW.br).filter(([,b])=>b.until>Date.now()).map(([n,b])=>esc(n)+' dijeda s.d. '+wib(b.until));
 $('#nw-dtab').innerHTML='<table><thead><tr><th class="l">SUMBER</th><th class="l">STATUS</th><th class="l">JALUR</th><th>BERHASIL</th><th class="l">KETERANGAN</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>'+(br.length?'<div class="note wr">Proxy: '+br.join(' · ')+'</div>':'')}
function renderMini(){if(!$('#ringkasan').classList.contains('on'))return;const el=$('#nw-mini');if(!el)return;
 const list=[...NW.items.values()].sort((a,b)=>b.t-a.t).slice(0,12);el.innerHTML=list.length?list.map(x=>itemHtml(x,true)).join(''):'<div class="note">'+(NW.busy||NW.queue.length?'Mengambil berita…':'Sumber berita sedang tidak terjangkau; mencoba lagi otomatis.')+'</div>'}
function setupNews(){
 $('#nw-cat').innerHTML=NCATS.map(c=>'<button class="btn'+(c[0]===NW.cat?' on':'')+'" data-c="'+c[0]+'">'+c[1]+'</button>').join('');
 $('#nw-cat').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;NW.cat=b.dataset.c;NW.src='';try{localStorage.setItem('nt-ncat',NW.cat)}catch(x){}$$('#nw-cat .btn').forEach(x=>x.classList.toggle('on',x===b));queueFeeds(feedsOf(NW.cat));renderNews()};
 $('#nw-q').oninput=e=>{NW.q=e.target.value.trim();renderNews()};
 $('#nw-src').onchange=e=>{NW.src=e.target.value;renderNews()};
 $('#nw-re').onclick=()=>{queueFeeds(feedsOf(NW.cat),true);renderNews()};
 $('#nw-detail').addEventListener('toggle',()=>{if($('#nw-detail').open)renderFeedDetail()})}
