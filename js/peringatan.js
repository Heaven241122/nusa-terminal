'use strict';
/* =====================================================================
   PERINGATAN (alerts)
   ===================================================================== */
const AL={list:[],log:[],prev:new Map(),last:new Map(),cache:new Map(),busy:new Set(),want:new Set(),fetching:false};
/* Tahap 9: peringatan & riwayat divalidasi saat dimuat; riwayat menyimpan kondisi terstruktur, bukan HTML */
const LKK=['price','chg','rsi','sma','ema','bbu','bbl','macdh','vol'],RKK=['num','price','sma','ema','bbu','bbl'],OPK=['xu','xd','gt','lt'];
function vCond(c){if(!c||typeof c!=='object')return null;const l=V.oneOf(c.l,LKK),op=V.oneOf(c.op,OPK),r=V.oneOf(c.r,RKK);if(!l||!op||!r)return null;
 const rv=r==='num'?V.num(c.rv):0;if(r==='num'&&rv==null)return null;return{l,ln:Math.round(V.num(c.ln,1,1000)||14),op,r,rv,rn:Math.round(V.num(c.rn,1,1000)||50)}}
function vAlert(a){if(!a||typeof a!=='object')return null;const conds=V.arr(a.conds).map(vCond);if(!conds.length||conds.includes(null))return null;
 const scope=V.oneOf(a.scope,['sym','fav','top']);if(!scope)return null;const sym=scope==='sym'?V.sym(a.sym):null;if(scope==='sym'&&!sym)return null;
 return{id:V.str(a.id,30,/^a[0-9a-z]+$/)||'a'+Math.random().toString(36).slice(2,9),name:(V.str(a.name,200)||'').slice(0,40),scope,sym,top:V.oneOf(+a.top,[20,50,100])||50,conds,
  tf:V.oneOf(a.tf,['1m','5m','15m','1h','4h','1d'])||'15m',mode:V.oneOf(a.mode,['once','every'])||'once',cool:V.oneOf(+a.cool,[60,300,900,3600])||300,on:!!a.on,fired:Math.round(V.num(a.fired,0)||0),created:V.num(a.created,0)||0}}
function vLog(l){if(!l||typeof l!=='object')return null;const t=V.num(l.t,0),sym=V.sym(l.sym);if(t==null||!sym)return null;
 const conds=l.conds?V.arr(l.conds).map(vCond):null,ok=conds&&conds.length&&!conds.includes(null);
 return{t,sym,name:(V.str(l.name,200)||'').slice(0,40),conds:ok?conds:null,desc:ok?'':(V.str(l.desc,2000)||'').replace(/<[^>]*>/g,'')/* entri lama: HTML → teks */,price:V.num(l.price)}}
AL.list=V.arr(V.json('nt-alerts',[])).map(vAlert).filter(Boolean);
AL.log=V.arr(V.json('nt-alog',[])).map(vLog).filter(Boolean);
const saveAL=()=>{try{localStorage.setItem('nt-alerts',JSON.stringify(AL.list));localStorage.setItem('nt-alog',JSON.stringify(AL.log.slice(0,200)))}catch(e){}};
const LK=[['price','Harga'],['chg','Perubahan 24j (%)'],['rsi','RSI'],['sma','SMA'],['ema','EMA'],['bbu','Bollinger atas'],['bbl','Bollinger bawah'],['macdh','Histogram MACD'],['vol','Volume 24j (USD)']];
const RK=[['num','Angka'],['price','Harga'],['sma','SMA'],['ema','EMA'],['bbu','Bollinger atas'],['bbl','Bollinger bawah']];
const OPS=[['xu','naik menembus'],['xd','turun menembus'],['gt','di atas'],['lt','di bawah']];
const needN=k=>['rsi','sma','ema','bbu','bbl'].includes(k);
const isTech=k=>['rsi','sma','ema','bbu','bbl','macdh'].includes(k);
function condRow(c){c=c||{l:'price',ln:14,op:'xu',r:'num',rv:'',rn:50};
 return '<div class="cond"><select data-f="l">'+LK.map(x=>'<option value="'+x[0]+'"'+(c.l===x[0]?' selected':'')+'>'+x[1]+'</option>').join('')+'</select><input data-f="ln" type="number" min="1" value="'+(c.ln||14)+'" title="Periode">'+
  '<select data-f="op">'+OPS.map(x=>'<option value="'+x[0]+'"'+(c.op===x[0]?' selected':'')+'>'+x[1]+'</option>').join('')+'</select>'+
  '<select data-f="r">'+RK.map(x=>'<option value="'+x[0]+'"'+(c.r===x[0]?' selected':'')+'>'+x[1]+'</option>').join('')+'</select><input data-f="rv" type="number" step="any" placeholder="nilai" value="'+(c.rv??'')+'"><input data-f="rn" type="number" min="1" value="'+(c.rn||50)+'" title="Periode">'+
  '<button class="btn" data-rm type="button">×</button></div>'}
function fixCond(row){const g=f=>row.querySelector('[data-f="'+f+'"]');g('ln').style.display=needN(g('l').value)?'':'none';g('rv').style.display=g('r').value==='num'?'':'none';g('rn').style.display=needN(g('r').value)?'':'none'}
function prefillAlert(sym,price){if(!done.has('peringatan')){done.add('peringatan');INIT.peringatan()}$('#al-sym').value=sym.replace(/USDT$/,'');$('#al-scope').value='sym';$('#al-scope').onchange({target:$('#al-scope')});/* review B4: tampilkan kotak Koin */$('#al-conds').innerHTML=condRow({l:'price',op:'xu',r:'num',rv:+(+price).toPrecision(6)});$$('#al-conds .cond').forEach(fixCond);$('#al-name').value='';setTimeout(()=>$('#al-conds input[data-f="rv"]').focus(),100)}
function descCond(c){const L=LK.find(x=>x[0]===c.l)[1]+(needN(c.l)?'('+c.ln+')':''),O=OPS.find(x=>x[0]===c.op)[1],R=c.r==='num'?nf(c.rv,Math.abs(c.rv)<1?6:2):RK.find(x=>x[0]===c.r)[1]+(needN(c.r)?'('+c.rn+')':'');return L+' '+O+' '+R}
function descAl(a){return a.conds.map(descCond).join(' <b class="wr">DAN</b> ')}
function scopeSyms(a){if(a.scope==='fav')return [...S.fav].slice(0,60);if(a.scope==='top')return topN(a.top||50).map(t=>t.s);return [a.sym]}
function renderAlerts(){$('#al-n').textContent=AL.list.filter(a=>a.on).length?'('+AL.list.filter(a=>a.on).length+')':'';if(!$('#peringatan').classList.contains('on'))return;
 const sc=a=>a.scope==='fav'?'★ Semua favorit':a.scope==='top'?'Top '+a.top+' volume':esc(a.sym.replace(/USDT$/,'/USDT'));
 $('#al-list').innerHTML=AL.list.length?'<table><thead><tr><th>NAMA / SIMBOL</th><th class="l">KONDISI</th><th class="l hm">TF</th><th class="l">MODE</th><th>TERPICU</th><th></th></tr></thead><tbody>'+AL.list.map(a=>'<tr data-id="'+a.id+'" style="cursor:default"><td><b>'+esc(a.name||'')+'</b> '+sc(a)+'</td><td class="l" style="white-space:normal">'+descAl(a)+'</td><td class="l hm">'+(a.conds.some(c=>isTech(c.l)||isTech(c.r))?a.tf:'—')+'</td><td class="l">'+(a.mode==='once'?'Sekali':'Berulang')+'</td><td>'+a.fired+'×</td><td><button class="btn'+(a.on?' on':'')+'" data-tg>'+(a.on?'AKTIF':'MATI')+'</button> <button class="btn" data-del style="color:var(--dn)">×</button></td></tr>').join('')+'</tbody></table>':'<div class="note">Belum ada peringatan. Buat di formulir di samping.</div>';
 $('#al-log').innerHTML=AL.log.length?'<table><tbody>'+AL.log.slice(0,100).map(l=>'<tr style="cursor:default"><td class="dim">'+new Date(l.t).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',hour12:false,day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})+'</td><td class="l"><b>'+esc(l.sym.replace(/USDT$/,''))+'</b> '+esc(l.name||'')+'</td><td class="l" style="white-space:normal">'+(l.conds?descAl(l):esc(l.desc))+'</td><td>'+(l.price!=null?pxu(l.price):'—')+'</td></tr>').join('')+'</tbody></table>':'<div class="note">Belum ada peringatan yang terpicu.</div>';
 const n=$('#al-perm');try{n.textContent=!('Notification' in window)?'Notifikasi browser tidak didukung':Notification.permission==='granted'?'Notifikasi browser: AKTIF':'Aktifkan notifikasi browser';n.classList.toggle('on','Notification' in window&&Notification.permission==='granted')}catch(e){}}
async function closesFor(sym,tf){const k=sym+'|'+tf,c=AL.cache.get(k);if(c&&now()-c.t<30000)return c.d;if(AL.busy.has(k))return c?c.d:null;AL.busy.add(k);
 try{const d=(await fetchK(sym,tf,300)).map(x=>x.c);AL.cache.delete(k);AL.cache.set(k,{t:now(),d});if(AL.cache.size>200)AL.cache.delete(AL.cache.keys().next().value);return d}catch(e){return c?c.d:null}finally{AL.busy.delete(k)}}
function valOf(kind,n,sym,cl,rv){const t=S.tick.get(sym);const price=t?t.c:cl?cl[cl.length-1]:NaN;if(kind==='price')return price;if(kind==='chg')return t?chg(t):NaN;if(kind==='vol')return t?t.q:NaN;if(kind==='num')return +rv;
 if(!cl||cl.length<5)return NaN;const x=cl.slice();x[x.length-1]=price;const last=a=>a[a.length-1];
 if(kind==='rsi')return last(rsi(x,n));if(kind==='sma')return last(sma(x,n));if(kind==='ema')return last(ema(x,n));
 if(kind==='bbu'||kind==='bbl'){const m=last(sma(x,n)),sd=last(stdev(x,n));return kind==='bbu'?m+2*sd:m-2*sd}
 if(kind==='macdh'){const m=sub(ema(x,12),ema(x,26)),s=ema(m,9);return last(m)-last(s)}return NaN}
/* review B2: evaluasi tidak lagi menunggu jaringan. Data close teknikal diambil dari cache (maks. 30 dtk);
   yang perlu diperbarui diambil di latar (4 paralel), jadi peringatan harga tidak pernah tertahan fetch serial */
function closesNow(sym,tf){const k=sym+'|'+tf,c=AL.cache.get(k);if(!c||now()-c.t>=30000)AL.want.add(k);return c?c.d:null}
async function refreshCloses(){if(AL.fetching||!AL.want.size)return;AL.fetching=true;const ks=[...AL.want];AL.want.clear();
 try{await poolRun(ks,4,async k=>{const i=k.lastIndexOf('|');await closesFor(k.slice(0,i),k.slice(i+1))},()=>{})}finally{AL.fetching=false}}
function evalAlerts(){const fired=[];try{
 for(const a of AL.list){if(!a.on)continue;const tech=a.conds.some(c=>isTech(c.l)||isTech(c.r));
  for(const sym of scopeSyms(a)){if(!a.on)break;if(!S.tick.has(sym)&&!tech)continue;const cl=tech?closesNow(sym,a.tf):null;if(tech&&!cl)continue;let all=true;
   a.conds.forEach((c,i)=>{const L=valOf(c.l,c.ln,sym,cl),R=c.r==='num'?+c.rv:valOf(c.r,c.rn,sym,cl);const key=a.id+'|'+sym+'|'+i,d=L-R,pv=AL.prev.get(key);
    if(!isFinite(d)){all=false;return}AL.prev.set(key,d);let ok;
    if(c.op==='gt')ok=d>0;else if(c.op==='lt')ok=d<0;else if(pv==null)ok=false;else ok=c.op==='xu'?pv<=0&&d>0:pv>=0&&d<0;if(!ok)all=false});
   if(all){const lk=a.id+'|'+sym;if(a.mode!=='once'&&now()-(AL.last.get(lk)||0)<(a.cool||300)*1000)continue;AL.last.set(lk,now());fireAlert(a,sym,fired)}}}
 if(fired.length)notifyFired(fired)}finally{refreshCloses()}}
function notifyFired(f){saveAL();renderAlerts();P.panes.forEach(alertLines);beep();try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}
 const one=f.length===1,x=f[0],plain=one?x.desc.replace(/<[^>]+>/g,''):'';
 if(one)toast('🔔 <b>'+esc(x.sym.replace(/USDT$/,''))+'</b> '+(x.a.name?esc(x.a.name)+' — ':'')+x.desc+' · '+esc(pxu(x.price)),'al',true);
 else toast('🔔 <b>'+f.length+' peringatan terpicu</b>: '+esc(f.slice(0,10).map(y=>y.sym.replace(/USDT$/,'')).join(', '))+(f.length>10?' dan lainnya':'')+'. Lihat riwayat di tab PERINGATAN.','al',true);
 try{if('Notification' in window&&Notification.permission==='granted')new Notification(one?'Peringatan '+x.sym.replace(/USDT$/,''):f.length+' peringatan terpicu',{body:one?plain+' · '+pxu(x.price):f.slice(0,10).map(y=>y.sym.replace(/USDT$/,'')).join(', ')})}catch(e){}}
function fireAlert(a,sym,fired){a.fired++;if(a.mode==='once')a.on=false;const t=S.tick.get(sym),price=t?t.c:NaN,desc=descAl(a);
 AL.log.unshift({t:now(),sym,name:a.name,conds:a.conds.map(c=>Object.assign({},c)),price:isFinite(price)?price:null});fired.push({a,sym,desc,price})}
function alertLines(p){if(!p.main)return;(p.alines||[]).forEach(l=>{try{p.main.removePriceLine(l)}catch(e){}});p.alines=[];if(p.cfg.sp)return;
 for(const a of AL.list){if(!a.on||a.scope!=='sym'||a.sym!==p.cfg.sym)continue;for(const c of a.conds)if(c.l==='price'&&c.r==='num'&&isFinite(+c.rv))p.alines.push(p.main.createPriceLine({price:+c.rv,color:'#f2b84b',lineWidth:1,lineStyle:1,axisLabelVisible:true,title:'🔔'}))}}
/* Tahap 8: lupakan status silang & jeda milik peringatan yang dimatikan/dihapus */
function alForget(id){for(const m of [AL.prev,AL.last])for(const k of [...m.keys()])if(k.startsWith(id+'|'))m.delete(k)}
function setupAlerts(){
 $('#al-conds').innerHTML=condRow();$$('#al-conds .cond').forEach(fixCond);
 $('#al-scope').onchange=e=>{$('#al-symw').style.display=e.target.value==='sym'?'':'none';$('#al-topw').style.display=e.target.value==='top'?'':'none'};
 $('#al-add').onclick=()=>{$('#al-conds').insertAdjacentHTML('beforeend',condRow());fixCond($('#al-conds').lastElementChild)};
 $('#al-conds').addEventListener('change',e=>{const r=e.target.closest('.cond');if(r)fixCond(r)});
 $('#al-conds').addEventListener('click',e=>{if(e.target.closest('[data-rm]')&&$$('#al-conds .cond').length>1)e.target.closest('.cond').remove()});
 $('#al-form').onsubmit=e=>{e.preventDefault();const scope=$('#al-scope').value;let sym=null;
  if(scope==='sym'){const s=parseSym($('#al-sym').value);if(!s||s.b){toast('Isi satu simbol, misalnya BTC.');return}if(S.tick.size&&!S.tick.has(s.a)){toast(s.a+' tidak ditemukan di Binance.');return}sym=s.a}
  if(scope==='fav'&&!S.fav.size){toast('Daftar favorit masih kosong. Tandai koin dengan ★ di tab KRIPTO.');return}
  const conds=$$('#al-conds .cond').map(r=>{const g=f=>r.querySelector('[data-f="'+f+'"]').value;return{l:g('l'),ln:Math.max(1,+g('ln')||14),op:g('op'),r:g('r'),rv:g('rv'),rn:Math.max(1,+g('rn')||50)}});
  for(const c of conds)if(c.r==='num'&&!isFinite(parseFloat(c.rv))){toast('Isi nilai angka pada setiap kondisi.');return}
  conds.forEach(c=>{if(c.r==='num')c.rv=parseFloat(c.rv)});
  AL.list.unshift({id:'a'+now().toString(36),name:$('#al-name').value.trim().slice(0,40),scope,sym,top:+$('#al-top').value,conds,tf:$('#al-tf').value,mode:$('#al-mode').value,cool:+$('#al-cool').value,on:true,fired:0,created:now()});
  saveAL();renderAlerts();P.panes.forEach(alertLines);toast('Peringatan disimpan. Peringatan aktif selama halaman ini terbuka.');try{actx=actx||new (window.AudioContext||window.webkitAudioContext)()}catch(x){}};
 $('#al-list').onclick=e=>{const tr=e.target.closest('tr[data-id]');if(!tr)return;const a=AL.list.find(x=>x.id===tr.dataset.id);if(!a)return;
  if(e.target.closest('[data-tg]')){a.on=!a.on;alForget(a.id)}else if(e.target.closest('[data-del]')){AL.list.splice(AL.list.indexOf(a),1);alForget(a.id)}else return;saveAL();renderAlerts();P.panes.forEach(alertLines)};
 $('#al-perm').onclick=()=>{try{Notification.requestPermission().then(renderAlerts)}catch(e){toast('Browser ini tidak mengizinkan notifikasi dari halaman ini.')}};
 $('#al-test').onclick=()=>{beep();toast('🔔 Contoh bunyi & tampilan peringatan.','al')};
 $('#al-clr').onclick=()=>{AL.log=[];saveAL();renderAlerts()}}
