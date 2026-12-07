# Baseline (kode asli + alat ukur Tahap 0), 2026-12-07

Diukur dengan `tools/smoke.mjs` (Chromium headless 159, jaringan rumah dengan DNS Internet Positif),
4 detik per tab, semua 11 tab dikunjungi, PRO 4 pane + Bollinger + profil volume.

| Mode | Error JS | Error CORS di console | Socket WS | Interval aktif | Iframe hidup di akhir | Heap |
|---|---|---|---|---|---|---|
| file:// | 0 | 22 | 2 | 16 | 21 | 14 MB* |
| http:// | 0 | 22 | 2 | 16 | 22 | 125 MB |

\* Di `file://` YouTube tidak memutar video (Error 153), jadi heap jauh lebih kecil.

Sumber error CORS: fetch RSS langsung (29 dari 34 feed tidak mengizinkan CORS), `api.codetabs.com` (mati, 521),
dan `indodax.com/api/summaries` (tanpa header CORS).
Request gagal per host: codetabs 10, allorigins 6, corsproxy 6, indodax 2–3, sisanya RSS langsung.

Statistik bisa dilihat kapan saja lewat `window.__nt.stats()`, atau overlay dengan menambahkan `?debug=1` ke URL.
