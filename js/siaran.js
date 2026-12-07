'use strict';
/* ---------------- SIARAN LANGSUNG ---------------- */
const TVCH=[
 ['Bloomberg TV','c:UCIALMKvObZNtJ6AmdCLP7Lg','keu'],['Yahoo Finance','c:UCEAZeUIeJs0IjQiqTCdVSIg','keu'],['CNBC Television','c:UCrp_UI8XtuYfpiqluWLD7Lw','keu'],['CNBC Indonesia','c:UCGN9JsnkvK05v2lnTI_-uGA','keu'],
 ['Kompas TV','c:UC5BMIWZe9isJXLZZWPWvBlg','id'],['CNN Indonesia','c:UC_vt34wimdCzdkrzVejwX9g','id'],
 ['Sky News','c:UCoMdktPbSTixAyNGwb-UYkQ','glb'],['Al Jazeera English','c:UCNye-wNBqNL5ZzHSJj3l8Bg','glb'],['DW News','c:UCknLrEdhRCp1aegoMqRaCZg','glb'],
 ['France 24 English','c:UCQfwfsi5VrQ8yKZ-UWmAEFg','glb'],['CNA','c:UC83jt4dlz1Gjl58fzQrrKZg','glb'],['ABC News (AS)','c:UCBi2mrWuNuyYy4gbM6fU18Q','glb']];
const TVG=[['keu','KEUANGAN'],['id','INDONESIA'],['glb','BERITA GLOBAL'],['own','KANAL SAYA']];
const TV={bg:false,lay:1,slots:['c:UCIALMKvObZNtJ6AmdCLP7Lg','c:UCEAZeUIeJs0IjQiqTCdVSIg','c:UCGN9JsnkvK05v2lnTI_-uGA','c:UCNye-wNBqNL5ZzHSJj3l8Bg'],act:0,own:[],force:false};
/* Tahap 9: kunci kanal dari localStorage divalidasi sebelum masuk ke src/href */
const chKey=k=>V.str(k,40,/^(c:UC[\w-]{22}|v:[\w-]{11})$/);
{const s=V.json('nt-tv',null);if(s&&typeof s==='object'){const slots=V.arr(s.slots).map(chKey);
 Object.assign(TV,{lay:V.oneOf(s.lay,[1,2,4])||1,slots:slots.length===4&&slots.every(Boolean)?slots:TV.slots,bg:!!s.bg,
  own:V.arr(s.own).filter(o=>Array.isArray(o)&&chKey(o[1])).map(o=>[(V.str(o[0],200)||'Kanal').slice(0,30),o[1]])})}}
const saveTV=()=>{try{localStorage.setItem('nt-tv',JSON.stringify({lay:TV.lay,slots:TV.slots,own:TV.own,bg:TV.bg}))}catch(e){}};
const isFile=location.protocol==='file:';
const allCh=()=>TVCH.concat(TV.own.map(o=>[o[0],o[1],'own']));
const chName=k=>{const c=allCh().find(x=>x[1]===k);return c?c[0]:'Video'};
function chSrc(k){const id=k.slice(2);return k[0]==='c'?'https://www.youtube.com/embed/live_stream?channel='+id+'&autoplay=1&mute=1&playsinline=1':'https://www.youtube.com/embed/'+id+'?autoplay=1&mute=1&playsinline=1'}
function chLink(k){const id=k.slice(2);return k[0]==='c'?'https://www.youtube.com/channel/'+id+'/live':'https://www.youtube.com/watch?v='+id}
function parseCh(v){v=String(v||'').trim();let m=v.match(/(UC[\w-]{22})/);if(m)return 'c:'+m[1];m=v.match(/(?:v=|youtu\.be\/|\/live\/|\/embed\/|\/shorts\/)([\w-]{11})/);if(m)return 'v:'+m[1];if(/^[\w-]{11}$/.test(v))return 'v:'+v;return null}
function renderTV(){const el=$('#tv-g');if(!el||el.dataset.off)return;$('#tv-warn').style.display=isFile&&!TV.force?'':'none';
 $$('#tv-lay [data-l]').forEach(b=>b.classList.toggle('on',+b.dataset.l===TV.lay));el.style.setProperty('--tc',TV.lay===1?1:2);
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
/* Tahap 4: siaran berhenti saat tab BERITA ditinggalkan / tab browser disembunyikan, kecuali "tetap putar di latar" */
function stopTV(){const el=$('#tv-g');if(el&&!el.dataset.off&&el.children.length)el.replaceChildren()}
function tvSync(){if(!done.has('berita'))return;if(TV.bg||($('#berita').classList.contains('on')&&!document.hidden))renderTV();else stopTV()}
function setBgBtn(){const b=$('#tv-bg');if(b)b.classList.toggle('on',TV.bg)}
addEventListener('hashchange',tvSync);
document.addEventListener('visibilitychange',tvSync);
function setupTV(){
 setBgBtn();$('#tv-bg').onclick=()=>{TV.bg=!TV.bg;saveTV();setBgBtn();tvSync()};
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
every('berita',120000,()=>{if(isOn('berita')){queueFeeds(feedsOf(NW.cat));renderNews()}else{queueFeeds(MINI_FEEDS);renderMini()}},{when:()=>isOn('berita')||isOn('ringkasan')});
every('berita-render',30000,()=>{renderNews();renderMini()},{when:()=>isOn('berita')||isOn('ringkasan')});
addEventListener('hashchange',()=>{if(location.hash===''||location.hash==='#ringkasan'){queueFeeds(MINI_FEEDS);renderMini()}});
setTimeout(()=>{queueFeeds(MINI_FEEDS);renderMini()},1500);
