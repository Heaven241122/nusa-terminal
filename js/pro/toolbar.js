'use strict';
/* ---------- WebSocket khusus PRO ---------- */
function wantSubs(){const s=new Set();for(const p of P.panes){p.streams=streamsOf(p);p.streams.forEach(x=>s.add(x))}return s}
function syncSubs(){const want=wantSubs(),w=P.conn.ws;if(!w||w.readyState>1){if(want.size)P.conn.ensure();return}if(w.readyState!==1)return;
 const add=[...want].filter(x=>!P.sent.has(x)),rem=[...P.sent].filter(x=>!want.has(x));
 for(let i=0;i<rem.length;i+=100)P.conn.send({method:'UNSUBSCRIBE',params:rem.slice(i,i+100),id:wid++});for(let i=0;i<add.length;i+=100)P.conn.send({method:'SUBSCRIBE',params:add.slice(i,i+100),id:wid++});P.sent=want}
/* URL koneksi memuat semua stream yang dibutuhkan; perubahan berikutnya lewat SUBSCRIBE/UNSUBSCRIBE */
P.conn=Conn({stale:30000,
 url:i=>{const want=wantSubs();if(!want.size)return null;P.urlWant=want;return WSH[i%WSH.length]+'/stream?streams='+[...want].join('/')},
 onOpen:re=>{P.sent=P.urlWant||new Set();syncSubs();if(re)P.panes.forEach(resyncPane)},
 onMsg:d=>{let m;try{m=JSON.parse(d)}catch(x){return}if(m.stream&&m.data)onProMsg(m.stream,m.data)},
 onState:s=>{if(s==='bad'||s==='off'||s==='wait')P.sent=new Set();$('#p-live').className='dot '+(s==='ok'?'ok':s==='bad'||s==='off'?'bad':'')}});
const proConnect=()=>P.conn.connect();
function proEnsure(){if(P.panes.length)P.conn.ensure()}
addEventListener('online',proEnsure);

/* ---------- toolbar ---------- */
const IVS_SEL=['1s','5s','15s','30s','1m','3m','5m','15m','30m','1h','2h','4h','6h','12h','1d','3d','1w','1M','100T','500T','1000T','R0.25%','R0.5%','R1%'];
function syncToolbar(){const p=AP();if(!p)return;const c=p.cfg;$('#p-sym').value=c.sym;
 const iv=$('#p-iv');if(![...iv.options].some(o=>o.value===c.iv)){const o=document.createElement('option');o.value=c.iv;o.textContent=c.iv+' (kustom)';iv.insertBefore(o,iv.lastElementChild)}iv.value=c.iv;
 $('#p-type').value=c.type;$('#p-vp').classList.toggle('on',c.vp);$('#p-pat').classList.toggle('on',c.pat);$('#p-vol').classList.toggle('on',c.vol);
 $('#p-ind').textContent='ƒ INDIKATOR'+(c.inds.length?' ('+c.inds.length+')':'');
 const r=p.replay;$('#p-repbar').style.display=r?'':'none';$('#p-rep').classList.toggle('on',!!r);
 if(r){$('#r-play').textContent=r.timer?'⏸ JEDA':'▶ PUTAR';$('#r-info').textContent=r.picking?'Klik grafik untuk memilih titik mulai.':'Bar '+nf(r.idx+1,0)+' dari '+nf(p.bars.length,0)+' · '+new Date(p.bars[r.idx].t*1000).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',hour12:false})+' WIB'}
 $('#p-lay').value=String(closestLay(P.panes.length));if($('#p-modal').style.display!=='none')indModal()}
function applyCfg(fn,reload){const p=AP();if(!p)return;fn(p.cfg);saveP();if(reload)loadPane(p).then(()=>syncToolbar());else{buildSeries(p);renderFull(p)}syncToolbar()}
function setupToolbar(){
 $('#p-iv').innerHTML=IVS_SEL.map(v=>'<option value="'+v+'">'+(v.endsWith('T')?v.slice(0,-1)+' tick':v[0]==='R'?'Rentang '+v.slice(1):ivName(v))+'</option>').join('')+'<option value="__c">Kustom…</option>';
 $('#p-lay').onchange=e=>setLayout(+e.target.value);
 $('#p-symf').onsubmit=e=>{e.preventDefault();const s=parseSym($('#p-sym').value);if(!s){toast('Simbol tidak dikenali.');return}
  if(S.tick.size&&(![s.a,s.b].filter(Boolean).every(x=>S.tick.has(x)||x==='PAXGUSDT'))){toast('Pasangan '+esc([s.a,s.b].filter(x=>x&&!S.tick.has(x)).join(', '))+' tidak ada di Binance (USDT).');return}
  $('#p-sym').blur();applyCfg(c=>{c.sym=s.label},true)};
 $('#p-iv').onchange=e=>{const v=e.target.value;if(v==='__c'){$('#p-ivc').style.display='';$('#p-ivc').focus();e.target.value=AP().cfg.iv;return}applyCfg(c=>{c.iv=v},true)};
 $('#p-ivf').onsubmit=e=>{e.preventDefault();const v=$('#p-ivc').value.trim(),iv=parseIv(v);if(!iv){toast('Interval tidak valid. Contoh: 45s, 7m, 10h, 2d, 3w, 250T, R50, R0.5%');return}$('#p-ivc').value='';$('#p-ivc').style.display='none';applyCfg(c=>{c.iv=iv.label},true)};
 $('#p-type').onchange=e=>applyCfg(c=>{c.type=e.target.value});
 $('#p-vp').onclick=()=>{applyCfg(c=>{c.vp=!c.vp})};
 $('#p-pat').onclick=()=>applyCfg(c=>{c.pat=!c.pat});
 $('#p-vol').onclick=()=>applyCfg(c=>{c.vol=!c.vol});
 $('#p-ind').onclick=()=>{$('#p-modal').style.display='';indModal()};
 $('#p-modal').onclick=e=>{if(e.target.id==='p-modal'||e.target.closest('[data-x]'))$('#p-modal').style.display='none'};
 $('#p-csv').onclick=exportCSV;
 $('#p-alert').onclick=()=>{const p=AP(),l=p.bars[p.bars.length-1];if(p.cfg.sp){toast('Peringatan hanya untuk satu simbol, bukan spread.');return}prefillAlert(p.cfg.sym,l?l.c:0);location.hash='#peringatan'};
 $('#p-rep').onclick=()=>{const p=AP();if(p.replay){clearInterval(p.replay.timer);p.replay=null;renderFull(p);p.chart.timeScale().scrollToRealTime()}
  else{if(p.bars.length<30){toast('Data belum cukup untuk replay.');return}p.replay={idx:Math.floor(p.bars.length*.6),picking:true,speed:+$('#r-speed').value,timer:0};renderFull(p);p.chart.timeScale().scrollToRealTime()}syncToolbar()};
 $('#r-play').onclick=()=>{const p=AP(),r=p.replay;if(!r)return;r.picking=false;if(r.timer){clearInterval(r.timer);r.timer=0}else r.timer=setInterval(()=>repStep(p,1),1000/r.speed);syncToolbar()};
 $('#r-step').onclick=()=>{const p=AP();if(p.replay){p.replay.picking=false;repStep(p,1)}};
 $('#r-back').onclick=()=>{const p=AP();if(p.replay){p.replay.picking=false;repStep(p,-1)}};
 $('#r-speed').onchange=e=>{const p=AP(),r=p.replay;if(!r)return;r.speed=+e.target.value;if(r.timer){clearInterval(r.timer);r.timer=setInterval(()=>repStep(p,1),1000/r.speed)}};
 $('#r-exit').onclick=()=>$('#p-rep').click();
 addEventListener('keydown',e=>{if(!$('#pro').classList.contains('on')||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;const p=AP();if(!p||!p.replay)return;
  if(e.key==='ArrowRight'){e.preventDefault();$('#r-step').click()}else if(e.key==='ArrowLeft'){e.preventDefault();$('#r-back').click()}else if(e.key===' '){e.preventDefault();$('#r-play').click()}})}
function repStep(p,d){const r=p.replay;if(!r)return;r.idx=clamp(r.idx+d,1,p.bars.length-1);
 if(d>0&&r.idx>=p.bars.length-1){clearInterval(r.timer);r.timer=0;toast('Replay sampai di bar terakhir.')}
 if(d===1){const b=p.bars[r.idx];p.shown=p.bars.slice(0,r.idx+1);
  if(p.cfg.type==='heikin'||p.cfg.type==='volc'||p.cfg.pat||p.series.length){renderFull(p)}else{p.main.update(mainData(p,[b])[0]);if(p.volS)p.volS.update(volD(b));header(p)}}
 else renderFull(p);if(P.panes[P.active]===p)syncToolbar()}

/* ---------- modal indikator ---------- */
function srcName(s){const f=SRC.find(x=>x[0]===s);if(f)return f[1];const m=/^i(\w+)\.(\d+)$/.exec(s||'');if(!m)return s;const ind=AP().cfg.inds.find(x=>x.id===m[1]);return ind?(IND[ind.type].out.length>1?IND[ind.type].out[+m[2]]+' ':'')+labelInd(ind):'?'}
function indModal(){const p=AP(),c=p.cfg,box=$('#p-mbody');
 let h='<div class="dim" style="margin-bottom:6px">Tambah indikator (tanpa batas jumlah). Indikator bertanda ◆ bisa dihitung dari indikator lain, misalnya SMA dari RSI.</div><div class="tools" style="margin-bottom:12px">'+
  Object.entries(IND).map(([k,d])=>'<button class="btn" data-add="'+k+'">'+(d.src?'◆ ':'')+esc(d.n)+'</button>').join('')+'</div>';
 h+=c.inds.length?'':'<div class="dim">Belum ada indikator di grafik ini.</div>';
 c.inds.forEach((ind,i)=>{const d=IND[ind.type];if(!d)return;
  const opts=SRC.map(s=>'<option value="'+s[0]+'"'+(ind.src===s[0]?' selected':'')+'>'+s[1]+'</option>').join('')+c.inds.slice(0,i).map(o=>IND[o.type].out.map((nm,k)=>{const v='i'+o.id+'.'+k;return '<option value="'+v+'"'+(ind.src===v?' selected':'')+'>'+esc(nm+' — '+labelInd(o))+'</option>'}).join('')).join('');
  h+='<div class="indr" data-i="'+i+'"><b>'+esc(d.n)+'</b>'+Object.keys(d.p).map(k=>'<label>'+k.replace('_',' ')+' <input type="number" step="any" data-pk="'+k+'" value="'+((ind.p||{})[k]??d.p[k])+'"></label>').join('')+
   (d.src?'<label>sumber <select data-src>'+opts+'</select></label>':'')+'<span class="tools">'+d.out.map((nm,k)=>'<input type="color" data-col="'+k+'" title="Warna '+esc(nm)+'" value="'+((ind.cols&&ind.cols[k])||(d.cols&&d.cols[k])||COL[k%COL.length])+'">').join('')+
   '<button class="btn" data-up>↑</button><button class="btn" data-del style="color:var(--dn)">HAPUS</button></span></div>'});
 box.innerHTML=h}
function setupModal(){const box=$('#p-mbody');
 box.addEventListener('click',e=>{const p=AP(),c=p.cfg;const a=e.target.closest('[data-add]');
  if(a){const d=IND[a.dataset.add];c.inds.push({id:'n'+Date.now().toString(36)+Math.floor(Math.random()*99),type:a.dataset.add,p:Object.assign({},d.p),src:'close'});applyCfg(()=>{});return}
  const row=e.target.closest('.indr');if(!row)return;const i=+row.dataset.i;
  if(e.target.closest('[data-del]')){const id=c.inds[i].id;c.inds.splice(i,1);c.inds.forEach(x=>{if((x.src||'').startsWith('i'+id+'.'))x.src='close'});applyCfg(()=>{})}
  else if(e.target.closest('[data-up]')&&i>0){const id=c.inds[i].id,prev=c.inds[i-1];if((c.inds[i].src||'').startsWith('i'+prev.id+'.')){toast('Indikator ini memakai indikator di atasnya sebagai sumber.');return}if((prev.src||'').startsWith('i'+id+'.'))return;c.inds.splice(i-1,0,c.inds.splice(i,1)[0]);applyCfg(()=>{})}});
 box.addEventListener('change',e=>{const p=AP(),row=e.target.closest('.indr');if(!row)return;const ind=p.cfg.inds[+row.dataset.i];
  if(e.target.dataset.pk){const v=parseFloat(e.target.value);if(isFinite(v)&&v>0){ind.p[e.target.dataset.pk]=e.target.dataset.pk==='mult'?v:Math.min(1000,Math.round(v))}}
  else if(e.target.hasAttribute('data-src'))ind.src=e.target.value;
  else if(e.target.dataset.col!=null){ind.cols=ind.cols||[];ind.cols[+e.target.dataset.col]=e.target.value}
  applyCfg(()=>{})})}

/* ---------- ekspor CSV ---------- */
function exportCSV(){const p=AP();if(!p||!p.shown.length){toast('Belum ada data.');return}const b=p.shown,res=computeInds(p,b);
 const cols=[];p.cfg.inds.forEach(ind=>IND[ind.type].out.forEach((nm,k)=>cols.push([labelInd(ind)+' '+nm,(res[ind.id]||[])[k]||[]])));
 const f=v=>v==null||!isFinite(v)?'':String(+v.toPrecision(12));
 let s='waktu_wib,open,high,low,close,volume,volume_beli_agresif'+cols.map(c=>','+JSON.stringify(c[0])).join('')+'\n';
 b.forEach((x,i)=>{s+=new Date((x.t+TZ)*1000).toISOString().replace('T',' ').slice(0,19)+','+f(x.o)+','+f(x.h)+','+f(x.l)+','+f(x.c)+','+f(x.v)+','+f(x.bv)+cols.map(c=>','+f(c[1][i])).join('')+'\n'});
 const name=p.cfg.sym.replace(/[^A-Z0-9]+/g,'_')+'_'+p.cfg.iv+'_'+b.length+'bar.csv';
 try{const u=URL.createObjectURL(new Blob([s],{type:'text/csv'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast('Mengunduh '+esc(name))}
 catch(e){navigator.clipboard&&navigator.clipboard.writeText(s).then(()=>toast('Data disalin ke clipboard.'),()=>toast('Ekspor gagal di browser ini.'))}}
