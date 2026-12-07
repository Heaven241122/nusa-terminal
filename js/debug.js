'use strict';
/* ---------- alat ukur (Tahap 0): statistik selalu tersedia di window.__nt, overlay hanya dengan ?debug=1 ---------- */
(function(){
 const D={wsMade:0,wsOpen:0,msgs:0,msgRate:0,ivOn:0,mut:0,mutRate:0,on:/[?&]debug=1\b/.test(location.search)};
 const NWS=window.WebSocket;
 if(NWS){window.WebSocket=class extends NWS{constructor(u,p){super(u,p);D.wsMade++;
  this.addEventListener('open',()=>{D.wsOpen++;this.__o=1});
  this.addEventListener('close',()=>{if(this.__o){D.wsOpen--;this.__o=0}});
  this.addEventListener('message',()=>{D.msgs++})}}}
 const si=window.setInterval,ci=window.clearInterval,live=new Set();
 window.setInterval=function(f,t,...a){const id=si.call(window,f,t,...a);live.add(id);D.ivOn=live.size;return id};
 window.clearInterval=function(id){if(live.delete(id))D.ivOn=live.size;return ci.call(window,id)};
 let lm=0,lu=0;si.call(window,()=>{D.msgRate=D.msgs-lm;lm=D.msgs;D.mutRate=D.mut-lu;lu=D.mut;if(D.on)draw()},1000);
 function stats(){/* P dan NW dideklarasikan di skrip berikutnya (lingkup global bersama) */
  const P_=typeof P!=='undefined'?P:null,NW_=typeof NW!=='undefined'?NW:null,m=performance.memory;
  return{wsMade:D.wsMade,wsOpen:D.wsOpen,msgPerSec:D.msgRate,intervals:D.ivOn,domMutPerSec:D.on?D.mutRate:null,
   proBars:P_?P_.panes.map(p=>p.base.length+'/'+p.bars.length):null,news:NW_?NW_.items.size:null,
   iframes:document.querySelectorAll('iframe').length,heapMB:m?Math.round(m.usedJSHeapSize/1048576):null}}
 let box;function draw(){if(!box){box=document.createElement('pre');box.style.cssText='position:fixed;left:8px;bottom:8px;z-index:99;background:rgba(0,0,0,.85);color:#7bd389;font:11px/1.4 monospace;padding:6px 9px;margin:0;border:1px solid #1c242e;pointer-events:none;white-space:pre';document.body.appendChild(box)}
  const s=stats();box.textContent=Object.entries(s).map(([k,v])=>k+': '+(Array.isArray(v)?v.join(' '):v)).join('\n')}
 if(D.on)addEventListener('DOMContentLoaded',()=>new MutationObserver(r=>{D.mut+=r.length}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true}));
 window.__nt={stats};
})();
