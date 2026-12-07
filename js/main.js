'use strict';
addEventListener('load',()=>setTimeout(()=>scrollTo(0,0),0));
/* Tahap 9: tunggu pustaka grafik (unpkg atau cadangan jsDelivr) sebelum mulai */
window.__lwReady.then(boot);
/* fungsi murni untuk tests/index.html (tidak mengubah perilaku halaman) */
window.__nt.fn={esc,nf,pct,sma,ema,rma,wma,stdev,rsi,parseIv,bucketOf,aggregate,tickBuilder,rangeBuilder,parseSym,parseFeed,parseCh,okUrl,cut};
