'use strict';
/* ---------- render ---------- */
const TT=t=>t+TZ;
function haOf(b){const r=[];let po,pc;for(let i=0;i<b.length;i++){const x=b[i],c=(x.o+x.h+x.l+x.c)/4,o=i?(po+pc)/2:(x.o+x.c)/2;r.push({time:TT(x.t),open:o,high:Math.max(x.h,o,c),low:Math.min(x.l,o,c),close:c});po=o;pc=c}return r}
function mainData(p,b){const t=p.cfg.type;if(t==='line'||t==='area')return b.map(x=>({time:TT(x.t),value:x.c}));if(t==='heikin')return haOf(b);
 const d=b.map(x=>({time:TT(x.t),open:x.o,high:x.h,low:x.l,close:x.c}));
 if(t==='volc'){const av=sma(b.map(x=>x.v),20);d.forEach((x,i)=>{const r=av[i]?clamp(b[i].v/av[i],.15,2.2):1,a=clamp(.18+.37*r,.18,1).toFixed(2),up=x.close>=x.open;x.color=up?'rgba(47,209,124,'+a+')':'rgba(255,93,93,'+a+')';x.wickColor=x.color})}
 return d}
const volD=x=>({time:TT(x.t),value:x.v,color:x.c>=x.o?'rgba(47,209,124,.35)':'rgba(255,93,93,.35)'});
function ctxOf(b){return{t:b.map(x=>x.t),o:b.map(x=>x.o),h:b.map(x=>x.h),l:b.map(x=>x.l),c:b.map(x=>x.c),v:b.map(x=>x.v),bv:b.map(x=>x.bv)}}
function srcArr(c,src,res){switch(src){case 'open':return c.o;case 'high':return c.h;case 'low':return c.l;case 'volume':return c.v;
 case 'hl2':return c.h.map((v,i)=>(v+c.l[i])/2);case 'hlc3':return c.h.map((v,i)=>(v+c.l[i]+c.c[i])/3);case 'ohlc4':return c.h.map((v,i)=>(v+c.l[i]+c.c[i]+c.o[i])/4)}
 const m=/^i(\w+)\.(\d+)$/.exec(src||'');if(m&&res[m[1]])return res[m[1]][+m[2]]||c.c;return c.c}
function computeInds(p,b){const c=ctxOf(b),res={};for(const ind of p.cfg.inds){const def=IND[ind.type];if(!def)continue;
 const p2={};for(const k in def.p)p2[k]=Math.max(k==='mult'?0.1:1,+((ind.p||{})[k]??def.p[k])||def.p[k]);
 try{res[ind.id]=def.f(Object.assign({s:srcArr(c,ind.src,res)},c),p2)}catch(e){res[ind.id]=def.out.map(()=>NA(b.length))}}return res}
function pt(t,v,hist,color){if(!isFinite(v))return{time:t};const o={time:t,value:v};if(hist)o.color=v>=0?'rgba(47,209,124,.55)':'rgba(255,93,93,.55)';return o}
function renderFull(p){if(!p.main||p.dead)return;const b=p.replay?p.bars.slice(0,p.replay.idx+1):p.bars;p.shown=b;p.nShown=b.length;
 p.main.setData(mainData(p,b));if(p.volS)p.volS.setData(b.map(volD));
 const res=computeInds(p,b);for(const s of p.series){const arr=(res[s.ind.id]||[])[s.k]||[];s.s.setData(b.map((x,i)=>pt(TT(x.t),arr[i],s.hist&&s.ind.type!=='vma',s.color)))}
 if(p.mark)p.mark.setMarkers(patterns(b));header(p);schedVP(p)}
function renderLast(p){if(!p.main||p.dead||!p.bars.length)return;if(p.replay){header(p);return}
 if(p.bars.length-p.nShown!==0&&p.bars.length-p.nShown!==1||p.cfg.type==='volc'){renderFull(p);return}
 const b=p.bars;p.shown=b;const n=b.length,newBar=n!==p.nShown;p.nShown=n;const last=b[n-1];
 const md=p.cfg.type==='heikin'?haOf(b.slice(-300)).pop():mainData(p,[last])[0];
 try{p.main.update(md);if(p.volS)p.volS.update(volD(last));
  const tn=Date.now();if(p.series.length&&(newBar||tn-(p.iT||0)>1000)){p.iT=tn;const res=computeInds(p,b);
   for(const s of p.series){const arr=(res[s.ind.id]||[])[s.k]||[];if(newBar&&n>1)s.s.update(pt(TT(b[n-2].t),arr[n-2],s.hist&&s.ind.type!=='vma'));s.s.update(pt(TT(last.t),arr[n-1],s.hist&&s.ind.type!=='vma'))}}
  if(p.mark&&newBar)p.mark.setMarkers(patterns(b))}catch(e){renderFull(p)}
 header(p);if(now()-p.vT>1000)schedVP(p)}
const now=()=>Date.now();
function header(p){const h=p.el;h.querySelector('.pps').textContent=p.cfg.sp?p.cfg.sym:p.cfg.sym.replace(/USDT$/,'/USDT');
 const iv=p.iv,tn={candle:'Candle',bar:'Bar',line:'Garis',area:'Area',heikin:'Heikin Ashi',volc:'Candle volume'}[p.cfg.type];
 h.querySelector('.ppi').textContent=(iv?(iv.kind==='tick'?iv.n+' tick':iv.kind==='range'?'Rentang '+iv.label.slice(1)+(p.rangeSize&&iv.pct?' (≈'+pxu(p.rangeSize)+')':''):ivName(iv.label)):'')+' · '+tn+' · '+nf(p.bars.length,0)+' bar'+(p.replay?' · REPLAY':'');
 const b=p.shown.length?p.shown:p.bars,l=b[b.length-1];if(!l)return;const t=p.cfg.sp?null:S.tick.get(p.cfg.sym);
 const pe=h.querySelector('.ppp');if(!p.replay&&pe.__v!=null&&l.c!==pe.__v&&pe.__s===p.cfg.sym)flash(pe,l.c>pe.__v);pe.__v=l.c;pe.__s=p.cfg.sym;pe.textContent=pxu(l.c);pe.className='ppp '+(l.c>=l.o?'up':'dn');const ce=h.querySelector('.ppc');
 if(t&&!p.replay){const c2=chg(t);ce.textContent=pct(c2)+' 24j';ce.className='ppc '+cls(c2)}else{const c2=b.length>1?(l.c-b[0].c)/b[0].c*100:0;ce.textContent=pct(c2)+' di layar';ce.className='ppc '+cls(c2)}}

/* ---------- pola candle otomatis ---------- */
function patterns(b){const m=[],from=Math.max(2,b.length-500);for(let i=from;i<b.length;i++){const x=b[i],y=b[i-1],z=b[i-2],body=Math.abs(x.c-x.o),rng=(x.h-x.l)||1e-12,up=x.h-Math.max(x.c,x.o),lo=Math.min(x.c,x.o)-x.l,yb=Math.abs(y.c-y.o);
 const down=z.c>y.c,upT=z.c<y.c;let r=null;
 if(y.c<y.o&&x.c>x.o&&x.c>=y.o&&x.o<=y.c&&body>yb*1.05)r=['belowBar','#2fd17c','arrowUp','E'];
 else if(y.c>y.o&&x.c<x.o&&x.o>=y.c&&x.c<=y.o&&body>yb*1.05)r=['aboveBar','#ff5d5d','arrowDown','E'];
 else if(down&&lo>=2*body&&up<=body*.5&&body/rng>.04)r=['belowBar','#7bd389','arrowUp','H'];
 else if(upT&&up>=2*body&&lo<=body*.5&&body/rng>.04)r=['aboveBar','#ff8fab','arrowDown','SS'];
 else if(body/rng<.06&&rng>0)r=['aboveBar','#f2b84b','circle',''];
 if(r)m.push({time:TT(x.t),position:r[0],color:r[1],shape:r[2],text:r[3]})}return m}

/* ---------- profil volume (rentang terlihat) ---------- */
function schedVP(p){if(p.vpq||p.dead)return;p.vpq=requestAnimationFrame(()=>{p.vpq=0;p.vT=now();drawVP(p)})}
function drawVP(p){if(p.dead||!p.chart)return;const cv=p.vpc,box=p.box,dpr=window.devicePixelRatio||1,W=box.clientWidth,H=box.clientHeight;if(!W||!H)return;
 if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.width=W+'px';cv.style.height=H+'px'}
 const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);if(!p.cfg.vp||!p.main||!p.chart||!p.shown.length)return;
 const r=p.chart.timeScale().getVisibleLogicalRange();if(!r)return;const b=p.shown,a=clamp(Math.floor(r.from),0,b.length-1),z=clamp(Math.ceil(r.to),0,b.length-1);if(z<=a)return;
 let hi=-Infinity,lo=Infinity;for(let i=a;i<=z;i++){if(b[i].h>hi)hi=b[i].h;if(b[i].l<lo)lo=b[i].l}if(!(hi>lo))return;
 const rows=clamp(Math.round(p.chart.paneSize(0).height/14),12,60),step=(hi-lo)/rows,buy=new Float64Array(rows),sell=new Float64Array(rows);
 for(let i=a;i<=z;i++){const x=b[i];if(!x.v)continue;const r0=clamp(Math.floor((x.l-lo)/step),0,rows-1),r1=clamp(Math.floor((x.h-lo)/step),0,rows-1),per=x.v/(r1-r0+1),bf=x.v?clamp(x.bv/x.v,0,1):.5;
  for(let k=r0;k<=r1;k++){buy[k]+=per*bf;sell[k]+=per*(1-bf)}}
 let mx=0,poc=0,tot=0;for(let k=0;k<rows;k++){const s=buy[k]+sell[k];tot+=s;if(s>mx){mx=s;poc=k}}if(!mx)return;
 let va=buy[poc]+sell[poc],lo2=poc,hi2=poc;while(va<tot*.7&&(lo2>0||hi2<rows-1)){const dn=lo2>0?buy[lo2-1]+sell[lo2-1]:-1,upv=hi2<rows-1?buy[hi2+1]+sell[hi2+1]:-1;if(upv>=dn){hi2++;va+=upv}else{lo2--;va+=dn}}
 const psw=p.chart.priceScale('right').width(),plotW=W-psw,maxW=plotW*.28,ph=p.chart.paneSize(0).height;
 g.save();g.beginPath();g.rect(0,0,plotW,ph);g.clip();
 for(let k=0;k<rows;k++){const y1=p.main.priceToCoordinate(lo+(k+1)*step),y0=p.main.priceToCoordinate(lo+k*step);if(y1==null||y0==null)continue;const hh=Math.max(1,y0-y1-1),inVA=k>=lo2&&k<=hi2;
  const wb=buy[k]/mx*maxW,ws=sell[k]/mx*maxW;g.fillStyle=inVA?'rgba(47,209,124,.42)':'rgba(47,209,124,.18)';g.fillRect(plotW-wb-ws,y1,wb,hh);g.fillStyle=inVA?'rgba(255,93,93,.42)':'rgba(255,93,93,.18)';g.fillRect(plotW-ws,y1,ws,hh)}
 const yp=p.main.priceToCoordinate(lo+(poc+.5)*step);if(yp!=null){g.strokeStyle='#f2b84b';g.setLineDash([4,3]);g.beginPath();g.moveTo(0,yp);g.lineTo(plotW,yp);g.stroke();g.setLineDash([]);g.fillStyle='#f2b84b';g.font='10px ui-monospace,monospace';g.fillText('POC '+pxu(lo+(poc+.5)*step),4,yp-3)}
 g.restore()}

/* ---------- tata letak ---------- */
function layoutGrid(){const g=$('#p-grid'),n=P.panes.length,cols=n===1?1:n===2?2:n===3?3:n===4?2:n<=6?3:n<=8?4:n<=9?3:4,rows=Math.ceil(n/cols);
 g.style.setProperty('--cols',cols);g.style.setProperty('--rows',rows);g.replaceChildren(...P.panes.map(p=>p.el));P.panes.forEach((p,i)=>p.el.classList.toggle('act',i===P.active))}
function setLayout(n){n=clamp(n,1,16);P.extra=[];/* review B6: pilihan tata letak eksplisit membuang grafik tersimpan yang tersembunyi */if(isMob()&&n>MOB_PANES){toast('Di layar kecil maksimal '+MOB_PANES+' grafik.');n=MOB_PANES;$('#p-lay').value=String(n)}while(P.panes.length>n)destroyPane(P.panes.pop());
 while(P.panes.length<n){const i=P.panes.length,p=newPane(defCfg(i));P.panes.push(p);layoutGrid();mkChart(p);loadPane(p)}
 P.layout=n;if(P.active>=n)P.active=n-1;layoutGrid();saveP();syncToolbar()}
function setActive(i){if(i<0||i===P.active&&P.panes[i].el.classList.contains('act'))return;P.active=i;P.panes.forEach((p,k)=>p.el.classList.toggle('act',k===i));syncToolbar();saveP()}
const AP=()=>P.panes[P.active];
