'use strict';
/* =====================================================================
   PENYARING KRIPTO
   ===================================================================== */
const SC={tech:{},tf:'1h',sort:'q',dir:-1,busy:false};
const PRESET={
 os:{n:'RSI jenuh jual (< 30)',f:{rsiMax:30}},ob:{n:'RSI jenuh beli (> 70)',f:{rsiMin:70}},
 up:{n:'Tren naik (di atas SMA20 & SMA50)',f:{a20:1,a50:1}},dn:{n:'Tren turun (di bawah SMA20 & SMA50)',f:{b20:1,b50:1}},
 br:{n:'Dekat tertinggi 24j (> 90%)',f:{posMin:90}},vol:{n:'Volume besar & naik',f:{volMin:50,chgMin:3}},mh:{n:'MACD baru positif',f:{macdUp:1}}};
function scSetup(){
 $('#sc-pre').innerHTML=Object.entries(PRESET).map(([k,v])=>'<button class="btn" data-pre="'+k+'">'+v.n+'</button>').join('')+'<button class="btn" data-pre="reset">ATUR ULANG</button>';
 $('#sc-pre').onclick=e=>{const b=e.target.closest('[data-pre]');if(!b)return;$$('#sc-f input').forEach(i=>i.type==='checkbox'?i.checked=false:i.value='');
  if(b.dataset.pre!=='reset'){const f=PRESET[b.dataset.pre].f;for(const k in f){const el=$('#sc-f [data-k="'+k+'"]');if(el){if(el.type==='checkbox')el.checked=true;else el.value=f[k]}}
   if(Object.keys(f).some(k=>/rsi|20|50|macd/.test(k))&&!Object.keys(SC.tech).length)scTech()}scRender()};
 $('#sc-f').addEventListener('input',scRender);$('#sc-uni').onchange=scRender;
 $('#sc-tf').onchange=e=>{SC.tf=e.target.value;SC.tech={};scRender();scTech()};
 $('#sc-go').onclick=scTech;
 $('#sc-t thead').onclick=e=>{const th=e.target.closest('[data-s]');if(!th)return;const k=th.dataset.s;SC.dir=SC.sort===k?-SC.dir:-1;SC.sort=k;scRender()};
 $('#sc-t tbody').onclick=e=>{const tr=e.target.closest('tr[data-s]');if(!tr)return;openPro(tr.dataset.s)}}
function scUni(){const u=$('#sc-uni').value;return topN(u==='all'?1000:+u)}
async function scTech(){if(SC.busy)return;SC.busy=true;const list=scUni(),tf=SC.tf;let n=0;$('#sc-go').disabled=true;
 await poolRun(list,6,async t=>{if(SC.tech[t.s]&&SC.tech[t.s].tf===tf)return;const k=await fetchK(t.s,tf,120);if(tf!==SC.tf||k.length<55)return;
   const c=k.map(x=>x.c),last=a=>a[a.length-1],cx=ctxOf(k),m=sub(ema(c,12),ema(c,26)),s=ema(m,9),h=sub(m,s),atr=last(rma(trueRange(cx),14)),L=c.length;
   SC.tech[t.s]={tf,rsi:last(rsi(c,14)),s20:(last(c)/last(sma(c,20))-1)*100,s50:(last(c)/last(sma(c,50))-1)*100,atr:atr/last(c)*100,mh:h[L-1],mhp:h[L-2],perf:(c[L-1]/c[L-21]-1)*100}},
  ()=>{n++;$('#sc-prog').textContent='Menghitung teknikal '+n+'/'+list.length+'…';if(n%10===0)scRender()});
 SC.busy=false;$('#sc-go').disabled=false;$('#sc-prog').textContent='Teknikal '+ivName(tf)+' dihitung '+new Date().toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour12:false})+' WIB';scRender()}
async function poolRun(items,n,fn,onp){let i=0;await Promise.all(Array.from({length:n},async()=>{while(i<items.length){const it=items[i++];try{await fn(it)}catch(e){}onp()}}))}
function scRender(){if(!$('#penyaring').classList.contains('on'))return;const F={};$$('#sc-f [data-k]').forEach(i=>{F[i.dataset.k]=i.type==='checkbox'?i.checked:i.value===''?null:+i.value});
 let rows=scUni().map(t=>{const x=SC.tech[t.s]||{},pos=t.h>t.l?(t.c-t.l)/(t.h-t.l)*100:50;return{s:t.s,b:t.b,c:t.c,ch:chg(t),q:t.q,pos,rsi:x.rsi,s20:x.s20,s50:x.s50,atr:x.atr,mh:x.mh,mhp:x.mhp,perf:x.perf}});
 const has=v=>v!=null&&isFinite(v);
 rows=rows.filter(r=>(F.volMin==null||r.q>=F.volMin*1e6)&&(F.chgMin==null||r.ch>=F.chgMin)&&(F.chgMax==null||r.ch<=F.chgMax)&&(F.posMin==null||r.pos>=F.posMin)&&(F.posMax==null||r.pos<=F.posMax)&&
  (F.rsiMin==null||has(r.rsi)&&r.rsi>=F.rsiMin)&&(F.rsiMax==null||has(r.rsi)&&r.rsi<=F.rsiMax)&&(!F.a20||has(r.s20)&&r.s20>0)&&(!F.a50||has(r.s50)&&r.s50>0)&&(!F.b20||has(r.s20)&&r.s20<0)&&(!F.b50||has(r.s50)&&r.s50<0)&&
  (!F.macdUp||has(r.mh)&&r.mh>0&&r.mhp<=0)&&(F.atrMin==null||has(r.atr)&&r.atr>=F.atrMin));
 const k=SC.sort;rows.sort((a,b)=>{const x=a[k],y=b[k];if(k==='b')return -SC.dir*String(x).localeCompare(String(y));return SC.dir*((has(x)?x:-Infinity)-(has(y)?y:-Infinity))});
 $$('#sc-t th[data-s]').forEach(th=>th.classList.toggle('ac',th.dataset.s===k));
 const cl=(v,d)=>has(v)?'<td class="'+cls(v)+'">'+(d==='p'?pct(v):nf(v,1))+'</td>':'<td class="dim">—</td>';
 $('#sc-t tbody').innerHTML=rows.slice(0,400).map(r=>'<tr data-s="'+r.s+'"><td><b>'+esc(r.b)+'</b></td><td>'+px(r.c)+'</td>'+cl(r.ch,'p')+'<td>'+big(r.q)+'</td><td class="hm"><span class="rb"><i style="width:'+r.pos.toFixed(0)+'%"></i></span> '+nf(r.pos,0)+'%</td>'+
  (has(r.rsi)?'<td class="'+(r.rsi>=70?'dn':r.rsi<=30?'up':'')+'">'+nf(r.rsi,1)+'</td>':'<td class="dim">—</td>')+cl(r.s20,'p')+cl(r.s50,'p')+(has(r.atr)?'<td class="hm">'+nf(r.atr,2)+'%</td>':'<td class="dim hm">—</td>')+
  (has(r.mh)?'<td class="hm '+(r.mh>0?'up':'dn')+'">'+(r.mh>0?'▲ positif':'▼ negatif')+'</td>':'<td class="dim hm">—</td>')+cl(r.perf,'p')+'</tr>').join('');
 $('#sc-n').textContent=nf(rows.length,0)+' koin cocok'}
