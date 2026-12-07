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
 loadFx();
 try{const a=await B('/api/v3/ticker/24hr');for(const t of a)put(t.symbol,t.lastPrice,t.openPrice,t.highPrice,t.lowPrice,t.quoteVolume)}catch(e){$('#live-note').textContent='Menunggu aliran data realtime…'}
 reorder();tickUI();movers();
 /* Tahap 6: semua polling lewat penjadwal; berhenti saat tab browser tersembunyi, dan hanya saat panelnya dipakai */
 const on=(...ids)=>()=>ids.some(isOn);
 every('urut-tabel',20000,()=>{if(!S.order.length||!S.q)reorder()},{when:on('kripto')});
 every('naik-turun',5000,movers,{when:on('ringkasan')});
 every('kurs',30*60e3,loadFx);
 every('global',3*60e3,loadGlobal,{delay:0,when:on('ringkasan','onchain')});
 every('mempool',60e3,loadNet,{delay:0,when:on('onchain')});
 every('defi',10*60e3,loadDefi,{delay:0,when:on('onchain')});
 every('fng',60*60e3,loadFng,{delay:0,when:on('ringkasan','onchain')});
 every('indodax',30e3,loadIdx,{delay:0,when:on('kripto')});
 every('kapitalisasi',2*60e3,loadCap,{when:()=>isOn('kripto')&&!!CAP&&$('#v-cap').style.display!=='none'});
 every('trending',15*60e3,loadTrend,{delay:0,when:on('onchain')});
 /* tersembunyi > 5 menit: lepas stream detail koin & PRO (miniTicker tetap untuk peringatan); pulihkan saat kembali */
 every('jeda-lama',30e3,()=>{if(document.hidden&&hiddenSince()&&Date.now()-hiddenSince()>5*60e3&&!S.parked){S.parked=true;wsSend('UNSUBSCRIBE',subs);if(P.conn)P.conn.suspend()}},{hidden:'run'});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)return;wsEnsure();if(S.parked){S.parked=false;wsSend('SUBSCRIBE',subs);if(isOn('kripto'))loadK();else needK=true;proEnsure();resumePro()}})}
