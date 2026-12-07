'use strict';
/* ---------- buka simbol di PRO ---------- */
function openPro(sym){const go=()=>{const p=AP();if(!p)return;p.cfg.sym=sym;saveP();loadPane(p).then(syncToolbar);syncToolbar()};if(location.hash!=='#pro'){location.hash='#pro';setTimeout(go,50)}else go()}

/* ---------- registrasi tab ---------- */
INIT.pro=()=>{setupToolbar();setupModal();const sv=loadP();
 const cfgs=sv&&Array.isArray(sv.panes)&&sv.panes.length?sv.panes.slice(0,16):[defCfg(0)];
 cfgs.forEach((c,i)=>{c.inds=Array.isArray(c.inds)?c.inds.filter(x=>IND[x.type]):[];delete c.__dead;P.panes.push(newPane(Object.assign(defCfg(i),c,{sp:null})))});
 P.active=clamp(sv&&sv.active||0,0,P.panes.length-1);layoutGrid();
 fillSyms();setTimeout(fillSyms,4000);
 P.panes.forEach(p=>{mkChart(p);loadPane(p)});syncToolbar()};
INIT.peringatan=()=>{fillSyms();setupAlerts();renderAlerts()};
function fillSyms(){const d=$('#p-syms');if(d&&S.tick.size&&d.options.length<10)d.innerHTML=topN(600).map(t=>'<option value="'+t.b+'">').join('')}
$('#d-pro').onclick=()=>openPro(S.sym);
INIT.penyaring=()=>{scSetup();scRender();if(S.tick.size)scTech();else setTimeout(scTech,3000)};
setInterval(()=>{evalAlerts();if($('#penyaring').classList.contains('on')&&!SC.busy)scRender()},2000);
setInterval(()=>{if(SC.tech&&Object.keys(SC.tech).length&&$('#penyaring').classList.contains('on')){SC.tech={};scTech()}},5*60e3);
addEventListener('hashchange',()=>{renderAlerts();if(location.hash==='#pro')P.panes.forEach(p=>{schedVP(p)})});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)proEnsure()});
renderAlerts();
