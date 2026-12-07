'use strict';
/* Tahap 9: cadangan CDN untuk lightweight-charts. Berkas di unpkg dan jsDelivr identik (hash SRI sama),
   jadi integritasnya tetap diperiksa browser. boot() menunggu window.__lwReady (lihat main.js). */
window.__lwReady=new Promise(res=>{
 if(window.LightweightCharts)return res(true);
 const s=document.createElement('script');
 s.src='https://cdn.jsdelivr.net/npm/lightweight-charts@5.3.0/dist/lightweight-charts.standalone.production.js';
 s.integrity='sha384-qGyrXqhWsMe1Lr86L5fJi0yolgjPNWh66KdDZpqJs28GQzwhNfqrIi26VP6NJ0EP';s.crossOrigin='anonymous';
 s.onload=()=>res(true);s.onerror=()=>res(false);document.head.appendChild(s)});
