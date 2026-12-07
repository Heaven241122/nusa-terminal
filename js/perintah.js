'use strict';
/* ---------- baris perintah ---------- */
const GO={RINGKASAN:'ringkasan',HOME:'ringkasan',KRIPTO:'kripto',CRYPTO:'kripto',SAHAM:'saham',PRO:'pro',CHART:'pro',PENYARING:'penyaring',SCREENER:'penyaring',ALERT:'peringatan',PERINGATAN:'peringatan',BEI:'bei',IDX:'bei',IHSG:'bei',INDONESIA:'bei',VALAS:'valas',FOREX:'valas',KURS:'valas',KOMODITAS:'komoditas',EMAS:'komoditas',DEFI:'onchain',ONCHAIN:'onchain',BERITA:'berita',NEWS:'berita',TV:'berita',LIVE:'berita'};
$('#cmdf').onsubmit=e=>{e.preventDefault();const v=$('#cmd').value.trim().toUpperCase().replace(/\s+/g,'');if(!v)return;$('#cmd').value='';$('#cmd').blur();
 if(GO[v]){location.hash='#'+GO[v];return}
 const s=v.endsWith('USDT')?v:v+'USDT';if(!v.includes(':')&&S.tick.has(s)){openSym(s,true);return}
 const sym=v.includes(':')?v:(/^[A-Z]{4}$/.test(v)?'IDX:'+v:v);
 goStock(sym)};

/* ---------- mulai ---------- */
async function boot(){show();subs=streams();wsConnect();
 loadFx();loadGlobal();loadFng();loadDefi();loadNet();loadTrend();loadIdx();
 try{const a=await B('/api/v3/ticker/24hr');for(const t of a)put(t.symbol,t.lastPrice,t.openPrice,t.highPrice,t.lowPrice,t.quoteVolume)}catch(e){$('#live-note').textContent='Menunggu aliran data realtime…'}
 reorder();tickUI();movers();
 setInterval(tickUI,1000);setInterval(()=>{if(!S.order.length||!S.q)reorder()},20000);setInterval(movers,5000);
 setInterval(loadFx,30*60e3);setInterval(loadGlobal,3*60e3);setInterval(loadNet,60e3);setInterval(loadDefi,10*60e3);setInterval(loadFng,60*60e3);setInterval(loadIdx,30e3);
 setInterval(()=>{if(CAP)loadCap()},2*60e3);setInterval(loadTrend,15*60e3);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)wsEnsure()})}
