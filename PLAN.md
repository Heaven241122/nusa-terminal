# PLAN — Audit & Rencana Perbaikan Nusa Terminal

**Rencana final** — gabungan audit kode (versi sebelumnya dari dokumen ini) dan `RISET-AGY.md`, dengan setiap usulan sumber data **diuji langsung** (header CORS, status HTTP, koneksi WebSocket dengan origin `null`/`localhost`) pada 2026-12-07.

Sumber audit: `terminal-keuangan.html` (1.321 baris, ±145 KB, 1 blok CSS + 3 blok `<script>`).
Semua rujukan baris di bawah memakai format `terminal-keuangan.html:<baris>` pada commit `e9ab420`.
Status pengerjaan per tahap ada di §3.0 dan diperbarui di setiap commit.

---

## 0. Prinsip keamanan & kepatuhan (berlaku di SEMUA tahap)

Tujuannya: aman untuk pengguna pribadi, **gratis sepenuhnya**, tanpa malware, dan tidak melanggar aturan keuangan atau hukum.

**Kondisi saat ini (hasil pemindaian kode, 2026-12-07):** tidak ada `eval`/`new Function`/`document.write`, tidak ada kunci API, tidak ada pembayaran, tidak ada pelacak/analytics/cookie, tidak ada tautan afiliasi/referral, dan tidak ada fitur transaksi. Semua data bersifat **hanya-baca** dari API publik gratis. Prinsip di bawah menjaga agar tetap begitu.

### 0.1 Gratis, tanpa akun
- Hanya API publik gratis **tanpa kunci API dan tanpa login**. Tidak ada fitur, layanan, atau dependensi berbayar.
- Jika sebuah sumber gratis berubah menjadi berbayar atau mewajibkan kunci, sumber itu **dihapus atau diganti**, bukan dibayar.
- Tidak ada iklan, donasi, langganan, tautan afiliasi, atau kode referral bursa.

### 0.2 Tanpa malware, privasi terjaga
- Tidak ada `eval`, `new Function`, `document.write`, atau skrip yang diunduh lalu dieksekusi dari sumber yang tidak dipin.
- Skrip pihak ketiga dibatasi pada dua sumber yang sudah ada: lightweight-charts (dipin versi + SRI + cadangan jsDelivr, Tahap 9) dan widget resmi TradingView. **Tidak menambah domain skrip baru** tanpa dicatat di PLAN.md beserta alasannya.
- Tidak ada pelacak, analytics, fingerprinting, atau cookie. Semua pengaturan hanya disimpan di `localStorage` browser pengguna dan tidak dikirim ke mana pun.
- Satu-satunya file yang "diunduh" adalah CSV yang dibuat lokal oleh halaman sendiri (`exportCSV`). Tidak ada unduhan file `.exe`/`.apk`/ekstensi.
- Izin browser (notifikasi, suara) hanya diminta saat pengguna menekan tombolnya sendiri. Tidak meminta kamera, mikrofon, lokasi, atau clipboard secara otomatis.
- Semua data dari jaringan/localStorage di-escape sebelum ditampilkan (Tahap 9). CSP membatasi domain yang boleh dihubungi.
- Proxy RSS publik hanya menerima alamat umpan berita publik, **tidak pernah** data pribadi, dan diberi pemberitahuan privasi (Tahap 12).

### 0.3 Kepatuhan keuangan
- **Hanya informasi, bukan transaksi.** Tidak ada fitur jual/beli, penyimpanan saldo/dompet, koneksi akun bursa, kunci API bursa, copy-trading, atau bot otomatis.
- **Bukan saran investasi.** Penafian yang sudah ada di footer dipertahankan dan juga ditampilkan di tab PERINGATAN, PENYARING, dan PRO. Label tidak boleh bersifat ajakan ("BELI SEKARANG", "pasti naik", "sinyal cuan"). Gunakan istilah netral (mis. "RSI di bawah 30", "pola terdeteksi").
- Tidak menjanjikan keuntungan, tidak menampilkan "rekomendasi" saham/koin, dan tidak mempromosikan bursa atau platform tertentu.
- **Tidak memakai domain yang diblokir pemerintah dan tidak mengakali blokir** (tanpa VPN, DNS-over-HTTPS, atau mirror tidak resmi). Pengujian 2026-12-07 menunjukkan DNS Internet Positif memblokir `api.binance.com`, `stream.binance.com`, Binance Futures, Bybit, OKX, Kraken, Coinbase, dan blockstream.info; semuanya **tidak** dijadikan sumber baru. Domain data publik `*.binance.vision` tidak diblokir dan tetap dipakai sebagai sumber harga.
- Konteks Indonesia: aset kripto diawasi OJK (sebelumnya Bappebti) dan pasar modal oleh OJK/BEI. Dashboard ini tidak mengarahkan pengguna untuk bertransaksi di platform mana pun. Data Binance dipakai **hanya sebagai sumber harga publik**, bukan ajakan memakai layanannya.
- Data saham BEI tertunda ±15 menit (sesuai widget). Label "tertunda" yang sudah ada dipertahankan agar tidak menyesatkan.

### 0.4 Patuh ketentuan sumber data & hak cipta
- Berita: hanya judul, cuplikan pendek (≤160 karakter), sumber, dan tautan ke artikel asli. **Tidak menyalin isi artikel lengkap.** Nama media selalu ditampilkan.
- YouTube: hanya memakai embed resmi. Tidak menyembunyikan logo/iklan, tidak mengunduh video, dan selalu menyediakan tautan "Buka di YouTube".
- TradingView: widget resmi dipakai apa adanya, tanpa menghapus atribusi/branding.
- API (Binance, CoinGecko, DeFiLlama, mempool.space, alternative.me, open.er-api, Frankfurter, Indodax, Gold-API, GDELT): hormati batas permintaan (Tahap 2: backoff 429; Tahap 6: jeda saat tersembunyi) dan cantumkan sumber di footer, termasuk atribusi yang diminta penyedia (mis. "Rates by Exchange Rate API", "Data CoinGecko").

### 0.5 Pemeriksaan wajib sebelum setiap commit
1. `grep -nE "eval\(|new Function|document\.write"` → harus kosong.
2. Daftar domain eksternal (`grep -oE "https://[a-zA-Z0-9.-]+" | sort -u`) dibandingkan dengan daftar yang disetujui. Domain baru hanya boleh masuk jika dicatat di PLAN.md.
3. Tidak ada kunci API, token, email, atau data pribadi di kode.
4. Tidak ada teks bernada ajakan beli/jual atau janji keuntungan.
5. Checklist uji dasar (bagian 3) lolos.

> Catatan: rencana ini mengikuti praktik umum dan ketentuan publik penyedia data, tapi **bukan nasihat hukum**. Jika dashboard akan dibagikan ke publik atau dimonetisasi, ketentuan masing-masing penyedia data dan regulasi OJK sebaiknya dicek ulang secara langsung.

---

## 1A. Sumber data — hasil verifikasi usulan `RISET-AGY.md` (2026-12-07)

Aturan penerimaan: **gratis tanpa kunci API**, **bisa diakses langsung dari browser** (header `Access-Control-Allow-Origin` untuk REST; koneksi sukses dengan origin `null` dan `http://localhost` untuk WebSocket), **tidak diblokir** di Indonesia, dan sesuai §0. Setiap sumber baru **wajib punya fallback ke sumber lama**, bukan panel kosong.

**Diterima**
| Sumber | Bukti uji | Dipakai untuk | Fallback |
|---|---|---|---|
| Gold-API `api.gold-api.com/price/{XAU,XAG,XPT,XPD,HG}` | 200, `ACAO: *` (origin `null` & localhost) | Harga emas spot XAU (menggantikan PAXG sebagai sumber utama) + kartu perak/platinum/paladium/tembaga | PAXGUSDT Binance (sumber lama) |
| Indodax WebSocket `wss://ws3.indodax.com/ws/` kanal `market:summary-24h` (token statis publik dari dokumentasi resmi Indodax) | Tersambung dari origin `null` & localhost; ±24 pasangan IDR masuk dalam 20 dtk, terus bertambah | Panel "Kripto di bursa Indonesia" realtime + USDT/IDR indikatif. Indodax terdaftar di Indonesia | REST `indodax.com/api/summaries` (sumber lama) |
| GDELT DOC 2.0 `api.gdeltproject.org/api/v2/doc/doc?...&format=json` | 200, `ACAO: *`; **batas 1 permintaan / 5 dtk per IP** (sempat 429) | Cadangan berita saat RSS/proxy tidak menghasilkan apa pun | Cache berita lokal |
| jsDelivr `cdn.jsdelivr.net/npm/lightweight-charts@5.3.0/...` | 200, `ACAO: *`, isi berkas sama dengan unpkg | Cadangan pemuatan pustaka grafik bila unpkg gagal | unpkg (sumber lama tetap utama) |
| rss2json `api.rss2json.com` (sudah ada) | 200, origin dipantulkan; 10 item per feed | Proxy RSS utama | allorigins |

**Ditolak / ditunda**
| Usulan | Alasan |
|---|---|
| Bybit V5, OKX V5, Kraken, Coinbase (WS cadangan kripto), Binance Futures (`fapi`/`fstream`) | DNS **diblokir Internet Positif** di jaringan pengguna; bursa tidak terdaftar di Indonesia (§0.3); REST-nya juga tidak bisa diakses dari jaringan ini |
| Deriv WS (FX & logam) | Broker CFD/derivatif tidak terdaftar di Indonesia (§0.3); `app_id` uji |
| Twelve Data, Alpha Vantage, Finnhub, GoAPI, GNews, NewsData, EIA | Wajib kunci API (§0.1) |
| Swissquote BBO, Yahoo Finance, Stooq | Tanpa CORS → butuh backend/proxy sendiri (ditunda, keputusan 2026-12-07) |
| Cloudflare Worker / GitHub Actions JSON | Backend sendiri — ditunda (keputusan 2026-12-07) |
| Sectors.app, lisensi data BEI | Berbayar (§0.1) |
| `api.codetabs.com` | Mati (HTTP 521) → **dihapus** |
| `corsproxy.io` | Minta kunci (HTTP 401) → **dihapus** |
| Fitur §4 RISET (portofolio, dashboard derivatif, alat gambar, kalender, korelasi, sinkron pane, sentimen, profil workspace) | Di luar cakupan rencana ini (§5). Yang tumpang tindih sudah masuk: pintasan keyboard (Tahap 14b) dan fallback CDN (Tahap 9). Dashboard derivatif ditolak (sumber diblokir & bertentangan dengan §0.3) |

**Temuan tambahan dari uji langsung**
- `indodax.com/api/summaries` **tidak mengirim header CORS** → panel Indodax pada versi lama **tidak pernah tampil** di browser (dan menulis error CORS ke console tiap 30 dtk).
- Dari 34 feed RSS, hanya 5 yang mengizinkan CORS langsung (`itrust`, `cnbc`, `cnbc-f`, `cnbc-e`, `dw`). Sisanya selalu gagal saat diambil langsung dan **menulis error CORS ke console**; mereka harus langsung lewat proxy.
- Baseline smoke test kode asli (file://): 0 error JavaScript, tapi 23 error CORS di console (RSS langsung, codetabs, Indodax). Target setelah Tahap 12–13: 0 error di console dalam kondisi normal.

---

## 1. Ringkasan temuan terpenting

| # | Temuan | Dampak | Baris |
|---|--------|--------|-------|
| 1 | **Race reconnect WebSocket**: `visibilitychange` memanggil `wsConnect()` / `proConnect()` padahal timer reconnect dari `onclose` masih menunggu. Hasilnya dua socket hidup; socket lama tetap punya handler, dan `onclose`-nya menjadwalkan reconnect lagi. Socket yatim bertambah terus → pesan ganda, memori dan bandwidth bocor. | Tinggi | 404, 647, 950, 1156 |
| 2 | **Tidak ada heartbeat/watchdog**. Di HP atau saat jaringan putus diam-diam, `onclose` bisa tidak pernah terpanggil, dan status tetap "LIVE" padahal data beku. | Tinggi | 400–406, 946–951 |
| 3 | **Celah data setelah reconnect**: grafik detail (`onKline`) dan pane PRO (`onProMsg`) hanya menambah bar baru dan tidak mengambil ulang bar yang terlewat saat terputus. | Tinggi | 482, 853–863 |
| 4 | **Iframe di tab tersembunyi tetap hidup**: hingga 4 siaran YouTube (di-mute, tapi tetap men-decode video) dan ±21 widget TradingView (masing-masing punya socket dan timer sendiri) terus berjalan setelah tabnya ditinggalkan. | Tinggi (CPU, bandwidth, baterai) | 581–585, 1285–1297 |
| 5 | **Forced reflow per baris tiap detik**: `void c[1].offsetWidth` untuk efek flash, hingga 120 kali per tick → layout thrashing. `paintCards()` menulis ulang `innerHTML` kartu setiap detik. | Tinggi | 425, 444–458 |
| 6 | **Memori PRO tidak dibatasi saat live**: `MAXBASE`/`MAXBARS` hanya dicek di `loadOlder`. `onProMsg` dan builder tick/rentang terus `push` tanpa batas. Pane 1 detik bertambah 86.400 bar/hari, dikali hingga 16 pane, ditambah `computeInds()` atas seluruh array setiap ≥1 detik. | Tinggi untuk sesi panjang | 658, 843, 856, 861, 688, 691, 891 |
| 7 | **16 `setInterval` permanen** (ditambah 2 untuk replay), hampir semuanya jalan walau tab browser tersembunyi atau panel tidak terlihat. | Sedang | lihat §2.1 |
| 8 | **REST tanpa timeout & failover host tidak pernah belajar**: `rhi` tidak pernah diubah, jadi setiap panggilan mencoba host yang sama dulu; `J()` tidak punya timeout sehingga host yang menggantung memblokir pemanggil selamanya. | Sedang | 388, 395–396 |
| 9 | **XSS**: jalur RSS ternyata **sudah aman** (`plain()` → `esc()`, tautan disaring `okUrl`). Risiko yang tersisa ada di data API pihak ketiga dan `localStorage` yang dimasukkan ke `innerHTML` tanpa escape, ditambah skrip CDN tanpa SRI. | Sedang | §2.5 |
| 10 | **`NW.items` (berita) tumbuh tanpa batas**, dan dropdown sumber dibangun ulang tiap 30 detik sehingga tertutup sendiri saat sedang dibuka. | Rendah–sedang | 1211, 1239, 1255, 1313 |

---

## 2. Temuan detail

### 2.1 Performa

**Daftar timer (18 pemanggilan `setInterval`)**

| Baris | Interval | Isi | Masalah |
|------|----------|-----|---------|
| 391 | 1 dtk | jam | Tetap jalan saat tab browser tersembunyi |
| 644 | 1 dtk | `tickUI` (tabel, detail, tape, kartu) | Merender semua bagian, termasuk yang tidak terlihat (`paintDetail`, `paintTape`) |
| 644 | 20 dtk | `reorder` | — |
| 644 | 5 dtk | `movers` | Sudah dicek tab aktif; `innerHTML` penuh |
| 645 | 30 mnt / 3 mnt / 60 dtk / 10 mnt / 60 mnt / 30 dtk | `loadFx`, `loadGlobal`, `loadNet`, `loadDefi`, `loadFng`, `loadIdx` | Tidak ada cek `document.hidden` maupun tab aktif. `loadIdx` tiap 30 dtk, `loadNet` tiap 60 dtk, padahal hanya dipakai di 1 tab |
| 646 | 2 mnt / 15 mnt | `loadCap`, `loadTrend` | Sama |
| 981, 984 | 1/speed | replay | Wajar, sudah dibersihkan di `destroyPane`/keluar replay |
| 1153 | 2 dtk | `evalAlerts` + `scRender` | `evalAlerts` mengambil kline **berurutan** per simbol (scope "top 100" = 100 fetch serial tiap 30 dtk karena cache) |
| 1154 | 5 mnt | hitung ulang teknikal penyaring | — |
| 1312 | 2 mnt | ambil RSS | Sudah cek `document.hidden` ✓ |
| 1313 | 30 dtk | render ulang berita | `innerHTML` 300 item dan `<select>` dibangun ulang |

**Frekuensi render saat tick WS masuk**
- `!miniTicker@arr` datang ±1×/detik dan berisi semua simbol yang berubah. `put()` hanya menandai `S.dirty` (bagus, sudah ter-batch), lalu `tickUI` 1×/detik.
- Per tick: hingga 120 baris × 6 sel `textContent` ditulis **walau nilainya sama**, ditambah forced reflow per baris yang berubah (`:425`).
- `paintCards` (`:444`) membangun ulang 8 kartu lewat `innerHTML` tiap detik (hover/fokus hilang, GC churn); `#gold` juga.
- `paintTape` 26 elemen tiap detik, padahal tape bergerak dengan animasi CSS (aman, tapi bisa di-diff).
- `onDepth` (`:484`) dibatasi 300 ms dan `onTrade` (`:489`) 250 ms, tapi keduanya menulis ulang `innerHTML` tabel penuh, juga saat tab KRIPTO tidak aktif (stream tetap tersubscribe).
- PRO: `schedLast` 250 ms per pane → `renderLast` → `computeInds` atas **seluruh** bar (hingga 50k) setiap ≥1 dtk per pane yang punya indikator; `ctxOf()` membuat 7 array baru setiap kali (`:874`).

**Kebocoran memori**
1. Socket yatim akibat race reconnect (temuan #1). Ini yang paling serius.
2. Array PRO `p.base`, `p.baseB`, `p.bars`, dan `builder.bars` tidak dibatasi saat live (temuan #6).
3. `NW.items` tidak pernah dipangkas (`:1239`).
4. `AL.prev` tidak dibersihkan saat peringatan dihapus (`:1094`); `AL.cache` menyimpan 300 close per simbol/timeframe tanpa batas.
5. `tmo()` (`:1214`) membuat `setTimeout` yang tidak pernah di-clear (kecil, tapi terjadi per fetch RSS).
6. Iframe TradingView/YouTube yang tetap hidup (temuan #4). Secara teknis ini bukan bocor, tapi memakan memori secara permanen.

**Re-render yang tidak perlu**
- `show()` (`:628`) selalu memanggil `paintOn()` + `movers()` dan scroll ke atas dua kali.
- `renderNews` membangun ulang `<select id="nw-src">` setiap render (`:1255`).
- `renderAlerts` dipanggil di setiap `hashchange` (`:1155`).

### 2.2 Keandalan realtime

**WebSocket utama (`:397–406`) & PRO (`:941–951`)**
- Backoff eksponensial 1→15 dtk **tanpa jitter**. Tidak ada reset `retry` saat koneksi baru putus dalam waktu sangat singkat.
- Failover endpoint (`wsi++`) hanya terjadi jika socket **tidak pernah** terbuka. Endpoint yang terbuka lalu langsung putus berulang-ulang tidak pernah ditinggalkan.
- Tidak ada watchdog "tidak ada pesan selama N detik". Untuk `!miniTicker@arr` yang datang tiap detik, ambang 10 dtk sudah aman.
- Tidak menangani event `online`/`offline`.
- Ada dua koneksi terpisah (utama + PRO) dengan logika reconnect yang diduplikasi. Sebaiknya disatukan dalam satu `ConnectionManager` (atau satu kelas dipakai dua kali), dengan satu antrean subscribe/unsubscribe. Binance membatasi pesan kontrol ke ±5/dtk per koneksi, jadi perlu dibatch.
- Setelah reconnect tidak ada resync REST (temuan #3). Bar tick/rentang PRO juga akan punya celah; minimal tampilkan penanda.

**REST (`:388–396`)**
- `J()` tanpa `AbortController`/timeout.
- `rhi` tidak pernah diperbarui, jadi host terakhir yang sehat tidak diingat.
- Tidak ada penanganan 429/418 (rate limit Binance): seharusnya mundur sesuai header `Retry-After`.

**Proxy RSS (`:1203–1244`)**
- Per feed: coba langsung (6 dtk), lalu 4 proxy (11 dtk masing-masing). Jika semua proxy mati, satu feed bisa makan ±50 dtk dan 34 feed tetap mencoba semuanya setiap 2 menit.
- Tidak ada circuit breaker per proxy, tidak ada backoff per feed yang gagal, dan tidak ada cache berita terakhir, sehingga saat semua proxy mati panel benar-benar kosong.
- Status hanya berupa ringkasan "x/y sumber aktif" dan belum ada "terakhir berhasil X menit lalu".
- Catatan privasi: semua URL feed lewat proxy publik pihak ketiga. Ini perlu disebut di footer, atau ganti ke proxy sendiri (mis. Cloudflare Worker) bila di-hosting.

**Indikator status**
- Hanya ada satu titik global (`#dot`) untuk WS utama dan `#p-live` untuk PRO.
- Belum ada "diperbarui X detik lalu" per panel (kurs, CoinGecko, DeFiLlama, mempool, Indodax, berita), dan kegagalan sumber tidak terlihat setelah data pertama berhasil.

### 2.3 Struktur

File tunggal masih bisa jalan, tapi 3 blok skrip berbagi variabel global secara implisit (blok 2 memakai `$`, `S`, `B`, `wid`, `TZ`, `pxu`… dari blok 1). Baris-barisnya sangat padat (rata-rata ±110 karakter, banyak yang >500), sehingga diff dan review sulit dibaca.

**Diputuskan: dipecah, tanpa build tool, memakai `<script defer>` klasik (bukan ES module), karena `file://` wajib tetap didukung.**
Alasannya, halaman ini sengaja mendukung dibuka dari `file://` (lihat `#tv-warn`), dan browser memblokir `type="module"` dari `file://`. Script klasik ber-`defer` tetap jalan berurutan dan berbagi lingkup global seperti sekarang, jadi pemecahan pertama bisa **murni pindah kode tanpa ubah logika**.

Struktur yang dipakai (Tahap 3, urutan `<script>` = urutan ketergantungan):
```
index.html                 markup saja; terminal-keuangan.html = pengalih ke index.html
css/app.css
js/debug.js                alat ukur window.__nt (dimuat paling awal)
js/core.js                 $, esc, state S, format angka, J (fetch+timeout), jam, setConn
js/net.js                  Conn (WebSocket tangguh), REST Binance B(), WS utama, put/route
js/kripto.js               tabel realtime, kartu, detail koin, kontrol tabel
js/pasar.js                CoinGecko, DeFi/on-chain, Indodax, valas
js/tabs.js                 widget TradingView, INIT per tab, show()
js/perintah.js             baris perintah, boot()
js/pro/inti.js  indikator.js  pane.js  render.js  toolbar.js  registrasi.js
js/peringatan.js  js/penyaring.js  js/berita.js  js/siaran.js
js/main.js                 boot() + ekspor fungsi murni untuk uji
tests/index.html, tests/unit.js   uji fungsi murni (dibuka lewat http lokal)
tools/smoke.mjs, tools/ws-race.mjs, tools/unit.mjs   uji otomatis (Playwright di luar repo)
```
Nama `terminal-keuangan.html` dipertahankan sebagai redirect kecil ke `index.html` (atau di-rename lewat `git mv`) supaya bookmark lama tetap jalan.

### 2.4 UX

- **Flash harga**: sudah ada (`.fu`/`.fd`), tapi memakai forced reflow, hanya di sel harga tabel, dan tidak menghormati `prefers-reduced-motion`. Detail harga (`#d-p`), kartu, dan tape tidak ber-flash.
- **Keyboard**: hanya panah/spasi di mode replay (`:986`). Belum ada pintasan global.
- **HP**: header sticky (bar atas + tape + nav) memakan ±110 px; PRO bisa 16 grafik × 460 px di HP (berat); beberapa target sentuh <32 px (`.btn` padding 4px); `.modal` indikator berisi ±30 tombol.
- **Mode tampilan**: belum ada pilihan kepadatan, mode fokus, ataupun palet ramah buta warna (hijau/merah).

### 2.5 Bug & keamanan

**Keamanan**
| Lokasi | Masalah | Tingkat |
|--------|---------|---------|
| `:559`, `:563` | Kunci `d.rates` dari open.er-api dimasukkan ke `<option>` dan `<td>` tanpa `esc` | Sedang (bergantung pada API pihak ketiga) |
| `:540` | `x.value` (alternative.me) masuk ke atribut `style` tanpa koersi angka | Rendah–sedang |
| `:542`, `:546`, `:524` | `NET.f.*`, `i.market_cap_rank`, `c.market_cap_rank` tanpa escape/koersi | Rendah |
| `:1051–1052` | `a.id`, `a.tf`, dan `l.desc` (HTML yang **disimpan** di localStorage) dirender mentah | Rendah (perlu localStorage dimodifikasi), tapi pola stored-HTML sebaiknya dihapus |
| `:1277`, `:1292–1294` | `TV.slots`/`TV.own` dari localStorage tidak divalidasi ulang dengan `parseCh` sebelum masuk `href`/`src` | Rendah |
| `:8`, `:584` | Skrip CDN (unpkg, TradingView) tanpa `integrity` (SRI); belum ada CSP | Sedang (rantai pasok) |
| `:1204–1209` | Proxy CORS publik bisa mengembalikan konten apa pun; aman selama semua keluaran tetap di-escape (sekarang sudah) | Info |

**Bug**
1. Race reconnect dua socket (temuan #1).
2. `rhi` tidak pernah diperbarui (`:395`).
3. `descCond()` (`:1046`) melempar TypeError jika `c.l`/`c.op` tidak dikenal (localStorage lama/rusak), sehingga seluruh tab PERINGATAN gagal render. Validasi saat load (`:1032`).
4. `renderLast` Heikin Ashi memakai `haOf(b.slice(-300))` (`:889`), sehingga nilai bar terakhir sedikit berbeda dari `renderFull` (seed HA berbeda). Kecil, tapi bisa membuat candle "melompat" saat render penuh.
5. Dropdown sumber berita tertutup sendiri tiap 30 dtk (`:1255`, `:1313`).
6. Menutup pane (`:768`) membuat `#p-lay` menampilkan `closestLay` (mis. "4 grafik" saat ada 3). Ini membingungkan dan memilih ulang nilai yang sama tidak memicu `change`.
7. Stream `@trade`/`@depth` detail koin tetap tersubscribe dan merender walau tab KRIPTO tidak aktif.
8. Alert berbasis harga hanya dievaluasi via timer 2 dtk. Di tab tersembunyi, Chrome melambatkan timer hingga 1×/menit setelah ±5 menit, jadi alert bisa telat. Padahal pesan WS tetap masuk dan bisa dipakai sebagai pemicu.

---

## 3. Tahapan

Setiap tahap: satu commit (atau beberapa commit kecil berawalan sama), bisa dites terpisah, dan tidak bergantung pada tahap setelahnya. Urutannya dari dampak terbesar. Pengecualian satu-satunya adalah **Tahap 3 (pecah file)**: dampaknya tidak langsung, tapi sengaja diletakkan lebih awal supaya diff tahap-tahap berikutnya kecil dan bisa di-review.

Setelah setiap tahap: smoke test otomatis (`tools/smoke.mjs`, Chromium headless, `file://` dan `http://`) harus bebas error JavaScript dan tidak menambah error console baru, lalu `git commit` dengan pesan `Tahap N: ...`.

**Checklist uji dasar (dijalankan di setiap tahap, ±3 menit):** buka semua tab; tabel kripto bergerak; klik koin → grafik detail, order book, dan transaksi muncul; PRO 4 grafik + 1 indikator; buat 1 peringatan harga; konverter valas; berita termuat; DevTools Console tanpa error baru. Uji di `http://localhost` (mis. `python3 -m http.server`) **dan** `file://`.

### 3.0 Status pengerjaan
| Tahap | Status |
|---|---|
| 0 Alat ukur | ✅ selesai — overlay ?debug=1, tools/smoke.mjs, docs/baseline.md |
| 1 Race reconnect WS | ✅ selesai — uji tools/ws-race.mjs: 9 socket → 2 socket |
| 2 Heartbeat, backoff, failover, timeout | ✅ selesai — Conn(): watchdog 10/30 dtk, backoff+jitter, failover, antrean 4 pesan/dtk, timeout REST, jeda 429/418 |
| 3 Pecah file | ✅ selesai — 17 modul js + css; tests/ 28 uji lulus |
| 4 Iframe tab tersembunyi | ✅ selesai — YouTube 4→0 iframe saat ditinggal (toggle latar tersedia); TradingView 21→10 iframe |
| 5 Render rAF + flash | ✅ selesai — KRIPTO 15 dtk: layout 294→88, total task 5,9→2,5 dtk |
| 6 Penjadwal + visibilitychange | ✅ selesai — setInterval permanen 16→0; polling dijeda saat tersembunyi; peringatan harga dipicu data WS |
| 7 Resync setelah reconnect | ✅ selesai — putus 3 mnt: 0 lubang candle, 9 candle cocok dengan REST, bar tick lanjut |
| 8 Batas memori | ✅ selesai — pemangkasan PRO live, maks. 4 grafik di HP, berita ≤1.500/48 jam, cache peringatan LRU 200 |
| 9 Hardening keamanan | ✅ selesai — validasi localStorage/API, riwayat terstruktur, toast teks, SRI + cadangan jsDelivr, CSP (Chromium & Firefox) |
| 10 Kepatuhan & atribusi | ✅ selesai — footer atribusi & privasi, penafian di 3 tab, tools/check.sh + allowed-domains.txt |
| 11 Status per panel | ✅ selesai — label 'diperbarui X lalu' di 13 panel (abu/kuning/merah + tooltip error), status semua sumber di header |
| 12 Ketahanan berita | ✅ selesai — error CORS 22→1; circuit breaker, backoff, cache 200 berita, cadangan GDELT; connect-src 44→21 host |
| 13 Sumber data baru | ✅ selesai — Gold-API (cadangan PAXG), Indodax WebSocket (cadangan REST → catatan), USDT/IDR indikatif; error CORS 1→0 |
| 14 UX | ✅ selesai — 14a selesai (kilatan & gerak); 14b–14d berjalan |
| 15 Indikator inkremental (opsional) | belum |

### Tahap 0 — Alat ukur & baseline *(kecil, sangat disarankan)*
- Tambah overlay debug yang hanya aktif dengan `?debug=1`: jumlah socket terbuka, pesan WS/dtk, timer aktif, jumlah penulisan DOM/dtk, ukuran `p.base` per pane, `NW.items.size`, dan heap (`performance.memory` bila ada).
- `tools/smoke.mjs`: Playwright/Chromium headless membuka halaman (`file://` dan server `http://` lokal), mengunjungi semua tab, berinteraksi (klik koin, PRO 4 pane + indikator, konverter), lalu melaporkan error JavaScript, `console.error`, dan request jaringan gagal per host. Playwright tidak disimpan di repo.
- Catat baseline di `docs/baseline.md` (hasil smoke test kode asli + statistik debug).
- **Tes:** overlay muncul hanya dengan `?debug=1`; angka masuk akal.

### Tahap 1 — Perbaiki race reconnect WebSocket *(bug kritis)*
- Simpan handle timer reconnect; `wsConnect()` membatalkan timer yang tertunda dan menolak berjalan jika socket masih CONNECTING/OPEN.
- Setiap socket diberi token generasi. Handler socket lama mengabaikan dirinya jika `ws !== thisSocket`, dan `onclose` socket lama tidak menjadwalkan reconnect.
- Hal yang sama untuk PRO (`proConnect`, `:946`); `visibilitychange` (`:647`, `:1156`) memakai fungsi "pastikan terhubung" yang idempoten.
- Tambah listener `online` (reconnect segera) dan `offline` (status TERPUTUS).
- **Tes:** DevTools → Network → Offline 20 dtk lalu Online sambil berpindah tab browser bolak-balik → overlay debug selalu menunjukkan tepat 1 socket utama (+1 PRO bila tab PRO pernah dibuka). Tidak ada pesan ganda (counter msg/dtk tidak berlipat).

### Tahap 2 — Heartbeat, backoff+jitter, failover, timeout REST
- Watchdog: jika tidak ada pesan selama 10 dtk (utama) atau 30 dtk (PRO dengan stream kline jarang), tutup paksa lalu reconnect. Status "TERTUNDA" (kuning) muncul setelah 5 dtk tanpa data.
- Backoff `min(15s, 1s·2^n) × (0.5–1.0 acak)`. Endpoint dianggap gagal jika putus <30 dtk setelah terbuka, dan setelah 2 kegagalan berturut-turut pindah ke endpoint berikutnya.
- `J(url, {timeout})` dengan `AbortController` (default 8 dtk). `B()` mengingat host terakhir yang sukses (`rhi`). Respons 429/418 → jeda sesuai `Retry-After`.
- Satukan logika ini dalam `ConnectionManager` (dipakai utama & PRO) dengan antrean SUBSCRIBE/UNSUBSCRIBE yang dibatch ≤5 pesan/dtk.
- **Tes:** di Console, `__nt.ws.simulateStall()` (hook debug yang menghentikan pemrosesan pesan) → dalam ±10 dtk status kuning, lalu reconnect. Blokir `data-stream.binance.vision` lewat DevTools → Request blocking → pindah ke endpoint kedua. Blokir `data-api.binance.vision` → REST tetap jalan dan request berikutnya langsung ke host yang sehat.

### Tahap 3 — Pecah file (mekanis, tanpa ubah perilaku)
- Commit 3a: pindahkan CSS ke `css/app.css`, dan isi 3 blok `<script>` apa adanya ke `js/legacy-1.js`, `js/legacy-2.js`, `js/legacy-3.js` dengan `defer`. Diff isi = nol (verifikasi dengan skrip yang menyambung ulang file dan membandingkan dengan aslinya).
- Commit 3b..3n: pecah per modul sesuai §2.3, satu area per commit (format, kripto, pro/indikator, alerts, news, …). Hanya memindahkan fungsi, sedangkan urutan `<script>` di `index.html` mengikuti ketergantungan.
- Commit terakhir: `tests/index.html` untuk fungsi murni (`sma`, `ema`, `rsi`, `parseIv`, `bucketOf`, `aggregate`, `tickBuilder`, `rangeBuilder`, `parseFeed`, `esc`, `parseSym`, `parseCh`) dengan assert sederhana di halaman.
- **Tes:** checklist dasar di `file://` dan `http://`; `tests/index.html` hijau.

### Tahap 4 — Matikan iframe di tab yang tidak terlihat
- YouTube (**sudah diputuskan: hentikan otomatis secara default**):

  | Kejadian | Default | Dengan "Tetap putar di latar" |
  |---|---|---|
  | Pindah ke tab lain di dashboard | Iframe dikosongkan | Tetap jalan |
  | Kembali ke tab BERITA | Siaran dimuat ulang | — |
  | Tab browser disembunyikan (`visibilitychange`) | Ikut dihentikan | Tetap jalan |

  - Implementasi: `stopTV()` mengosongkan `#tv-g` dan menghapus `dataset.sig` tiap slot, sehingga `renderTV()` membuat iframe baru saat kembali. Status tombol MATIKAN/NYALAKAN yang dipilih pengguna tetap dihormati.
  - Tambah tombol toggle **"Tetap putar di latar"** di header panel SIARAN LANGSUNG, disimpan di localStorage (`nt-tv.bg`, default `false`).
  - Video non-siaran (`v:…`) akan mulai dari awal saat dimuat ulang. Ini diterima; tooltip tombol menyebutkannya.
  - Lanjutan (opsional, terpisah): deteksi otomatis layar yang suaranya dinyalakan via YouTube IFrame Player API (`enablejsapi=1`). Layar itu tidak dihentikan.
- TradingView: kebijakan LRU, di mana hanya widget dari tab aktif + 1 tab terakhir yang dipertahankan. Tab lain di-unmount (`el.replaceChildren()`) dan `done.delete(id)` supaya di-init ulang saat dibuka.
- **Tes YouTube:** 4 LAYAR di BERITA → pindah ke KRIPTO → `document.querySelectorAll('#tv-g iframe').length === 0`, dan tidak ada request `googlevideo.com` baru di Network. Kembali → 4 siaran jalan lagi. Sembunyikan tab browser → berhenti. Aktifkan "Tetap putar di latar" → ketiga skenario tadi tidak menghentikan siaran, dan pengaturannya bertahan setelah reload.
- **Tes TradingView:** buka semua tab satu per satu, lalu kembali ke RINGKASAN. Jumlah `<iframe>` di DOM (`document.querySelectorAll('iframe').length`) ≤ widget 2 tab; Task Manager browser menunjukkan CPU turun dibanding baseline. Kembali ke BERITA → siaran jalan lagi.

### Tahap 5 — Render tick via `requestAnimationFrame` + flash tanpa reflow
- Ganti `setInterval(tickUI,1000)` dengan: setiap pesan WS menandai dirty, lalu `scheduleRender()` menjadwalkan **satu** `requestAnimationFrame` (maks. 1 render per frame, dengan batas atas default 4×/dtk agar hemat). Saat tab tersembunyi, rAF berhenti dengan sendirinya.
- Helper `setText(el, v)` yang hanya menulis jika berbeda (simpan nilai terakhir di properti elemen), dipakai di tabel, detail, tape, dan kartu.
- Kartu ringkasan & emas: bangun DOM sekali, lalu update dengan `setText` (hapus `innerHTML` per detik).
- Flash memakai `el.animate([{background:…},{background:'transparent'}],{duration:700})` tanpa forced reflow. Throttle per elemen maks. 1 flash/600 ms. Ditambahkan juga ke `#d-p`.
- Render hanya bagian yang terlihat: `paintDetail`, `onDepth`, dan `onTrade` hanya menulis DOM bila `#kripto` aktif. Data tetap disimpan agar langsung tampil saat tab dibuka.
- Order book & transaksi: baris tabel dibuat sekali (11+1+11 / 23 baris), lalu diupdate dengan `setText` dan `style.width`.
- **Tes:** Performance profile 10 dtk di tab KRIPTO: tidak ada peringatan "Forced reflow"; waktu scripting+rendering turun dibanding baseline Tahap 0; flash hijau/merah tetap terlihat; hover kartu tidak lagi berkedip.

### Tahap 6 — Penjadwal terpusat + jeda saat tab tersembunyi
- `scheduler.every(name, ms, fn, {tab, whenHidden:'pause'|'run'})` menggantikan 16 `setInterval`. Satu `setTimeout` berantai yang membaca daftar tugas.
- Kebijakan:
  - `document.hidden` → semua polling REST dan render dijeda. **Tetap jalan:** WS utama (untuk peringatan) dan `evalAlerts`.
  - Kembali terlihat → tugas yang sudah jatuh tempo langsung dijalankan sekali (refresh), lalu render penuh.
  - Gating per tab: `loadNet`, `loadDefi`, `loadFng` hanya saat tab DEFI aktif (atau ringkasan untuk `loadGlobal`/`FNG`); `loadIdx` hanya saat KRIPTO aktif; `loadCap` hanya saat view KAPITALISASI terbuka; jam berhenti saat hidden.
  - Tersembunyi > 5 menit → putuskan WS PRO dan stream detail; pulihkan + resync (Tahap 7) saat kembali.
- Peringatan harga dievaluasi **event-driven** di handler miniTicker (dibatasi 1×/dtk), jadi tidak bergantung pada timer yang dilambatkan browser. Peringatan teknikal tetap lewat scheduler; fetch kline dijalankan paralel dengan `poolRun(…,4)`, tidak serial.
- **Tes:** overlay debug → tab browser disembunyikan 2 menit → 0 request REST di Network, kecuali jika ada peringatan teknikal aktif. Peringatan harga tetap terpicu di tab tersembunyi (uji dengan ambang yang dekat harga). Kembali → semua panel ter-refresh <2 dtk.

### Tahap 7 — Resync data setelah reconnect
- `ConnectionManager` memancarkan event `reconnected` (dan `resumed` setelah hidden lama).
- Grafik detail: ambil ulang 500 kline terakhir lalu `setData`.
- Pane PRO waktu: ambil kline sejak `last.t` (maks. 1000/halaman), gabungkan ke `p.base` dengan deduplikasi berdasarkan `t`, lalu `aggregate` ulang hanya bucket terakhir dan `renderFull`.
- Pane PRO tick/rentang: ambil `aggTrades?fromId=lastAgg+1` (maks. beberapa halaman). Jika celah terlalu besar, tampilkan penanda "celah data" (marker) dan lanjutkan.
- Order book: kosongkan sampai snapshot pertama tiba.
- **Tes:** PRO 1 mnt, Offline 3 menit, lalu Online → tidak ada lubang candle; nilai close sama dengan grafik yang dimuat ulang dari nol (bandingkan dengan reload halaman).

### Tahap 8 — Batas memori
- Saat `onProMsg`/builder menambah bar: jika `p.base.length > MAXBASE` atau `p.bars.length > MAXBARS`, potong dari depan (dalam blok, mis. buang 10%, agar tidak memotong setiap pesan), lalu `renderFull` sekali.
- Builder tick/rentang: batas yang sama pada `st.bars`.
- PRO di HP (`innerWidth ≤ 900`): maks. 4 pane yang dirender; sisanya disimpan konfigurasinya saja, dengan pesan "buka di layar lebar".
- `NW.items`: pangkas ke 1.500 item / 48 jam setiap selesai `pump()`.
- `AL.prev`/`AL.last`/`AL.cache`: hapus kunci milik peringatan yang dihapus/dinonaktifkan; `AL.cache` LRU 200 entri.
- `tmo()` → `AbortSignal.timeout(ms)` (dengan fallback) agar tidak ada timer yatim.
- **Tes:** `?debug=1`, PRO 4 pane 1 dtk, biarkan 30 menit (atau percepat dengan menurunkan batas sementara) → panjang array berhenti di batas, heap stabil.

### Tahap 9 — Hardening keamanan
- Aturan proyek: **setiap nilai dari jaringan atau localStorage yang masuk ke `innerHTML` wajib lewat `esc()` atau koersi `Number()`**. Perbaiki semua titik di §2.5 (kurs, FNG, mempool, CoinGecko rank).
- Riwayat peringatan: simpan data terstruktur (`conds`, harga), bukan HTML. Render dengan `descAl()` saat ditampilkan, dan migrasikan entri lama dengan cara di-escape.
- Validasi skema localStorage saat load (`nt-alerts`, `nt-alog`, `nt-pro`, `nt-tv`, `nt-fpx`): entri tak dikenal dibuang, `TV.slots`/`TV.own` disaring dengan `parseCh`, dan `descCond` diberi nilai default aman.
- `toast()` menerima teks biasa secara default; HTML hanya lewat parameter eksplisit.
- Tambah `integrity` + `crossorigin` pada skrip lightweight-charts (versi sudah dipin 5.3.0). TradingView tidak menyediakan file versioned, jadi dicatat sebagai risiko yang diterima.
- Tambah CSP lewat `<meta http-equiv>` (dimungkinkan setelah Tahap 3 karena skrip tidak lagi inline): `script-src 'self' https://unpkg.com https://s3.tradingview.com; frame-src https://www.youtube.com https://*.tradingview-widget.com https://s.tradingview.com; connect-src` berisi daftar API + proxy; `object-src 'none'; base-uri 'none'`.
- **Hasil uji 2026-12-07:** `'self'` mencakup skrip lokal dari `file://` di Chromium 159 dan Firefox (Playwright); tidak perlu `file:`. `connect-src` sementara masih memuat host feed RSS yang diambil langsung, lalu dipangkas di Tahap 12.
- **Catatan `file://`:** di beberapa browser, `'self'` tidak cocok dengan skrip lokal dari `file://` (origin-nya opaque). Uji CSP di `file://` pada Chrome dan Firefox. Jika skrip lokal terblokir, tambahkan `file:` ke `script-src`/`style-src`, atau pasang CSP hanya saat `location.protocol !== 'file:'` lewat skrip kecil pertama. Pilih yang lolos uji di kedua browser.
- **Tes:** suntik `localStorage.setItem('nt-alog', JSON.stringify([{t:Date.now(),sym:'X',desc:'<img src=x onerror=alert(1)>',price:1}]))` lalu reload → teks tampil sebagai teks, tanpa alert. Uji yang sama untuk `nt-tv`. Console tanpa pelanggaran CSP di semua tab.

### Tahap 10 — Kepatuhan & atribusi
- Footer: perbarui daftar sumber dan atribusi yang diminta penyedia (§0.4), tambahkan pemberitahuan proxy RSS, dan nyatakan "Tidak ada data pribadi yang dikirim; pengaturan hanya tersimpan di browser ini."
- Penafian singkat "Hanya informasi, bukan saran investasi" di header tab PERINGATAN, PENYARING, dan PRO.
- Tinjau semua teks UI agar netral (§0.3). Contoh: legenda "Pola otomatis" ditambah keterangan "deteksi teknis, bukan sinyal beli/jual".
- Tambah skrip `tools/check.sh` (bash + grep, tanpa dependensi) yang menjalankan pemeriksaan §0.5 butir 1–3, dengan daftar domain yang disetujui di `tools/allowed-domains.txt`.
- **Tes:** `bash tools/check.sh` lolos; menambahkan domain baru secara sengaja membuatnya gagal; penafian terlihat di ketiga tab, termasuk di HP.

### Tahap 11 — Status koneksi per panel & "diperbarui X detik lalu"
- `freshness.mark(source)` dipanggil di setiap loader yang sukses; `freshness.fail(source, err)` saat gagal.
- Elemen `<small data-age="fx">` di judul panel. Satu tugas scheduler 1 dtk (hanya saat terlihat) memperbarui teks "12 dtk lalu" dan memberi warna: normal / kuning (> 2× interval) / merah (> 5× interval atau gagal terakhir). Tooltip menampilkan error terakhir.
- Header: titik status menunjukkan WS (LIVE / TERTUNDA / MENYAMBUNG / TERPUTUS / OFFLINE) dan latensi pesan terakhir. Klik untuk melihat ringkasan semua sumber.
- **Tes:** blokir `open.er-api.com` → panel valas menunjukkan umur yang terus naik lalu merah, dengan tooltip error; buka blokir → kembali normal setelah refresh berikutnya.

### Tahap 12 — Ketahanan berita: proxy RSS + cadangan GDELT
- Hapus `codetabs` (mati, 521) dan `corsproxy` (401). Urutan baru: `rss2json` → `allorigins`.
- Ambil **langsung** hanya untuk feed yang terbukti mengizinkan CORS (`itrust`, `cnbc`, `cnbc-f`, `cnbc-e`, `dw`; ditandai di `FEEDS`), sehingga tidak ada error CORS di console untuk feed lain.
- Interval feed lewat proxy dinaikkan ke 10 menit (rss2json gratis hanya memperbarui cache tiap ±1 jam dan dibatasi 10.000 permintaan/hari); feed langsung tetap 2 menit.
- Cadangan **GDELT** (CORS `*`, tanpa kunci): jika setelah satu putaran tidak ada berita sama sekali (semua proxy gagal & cache kosong), ambil 1 permintaan GDELT per kategori (maks. 1 per 5 dtk, maks. 1×/15 mnt), ditandai sumber "GDELT".
- Circuit breaker per proxy: 3 kegagalan berturut-turut → proxy dilewati selama 10 menit (dibuka setengah: 1 percobaan setelahnya).
- Backoff per feed yang gagal: 2 → 4 → 8 → 30 menit, direset saat sukses.
- Timeout per percobaan diturunkan (langsung 4 dtk, proxy 8 dtk), dengan batas total per feed 20 dtk.
- Cache 200 berita terakhir di localStorage (judul, tautan, sumber, waktu) agar panel langsung terisi saat dibuka walau semua proxy mati, dengan label "dari cache, X mnt lalu".
- Status per sumber (dalam `<details>`): proxy yang dipakai, terakhir sukses, dan error terakhir.
- Dropdown sumber hanya dibangun ulang jika daftarnya berubah (memperbaiki bug #5).
- Tetap memakai proxy publik (keputusan 2026-12-07). Daftar proxy dipusatkan di satu konstanta `NPX` agar proxy sendiri bisa ditambahkan nanti tanpa ubah logika.
- Pemberitahuan privasi di footer dan panel berita: "Umpan berita diambil lewat proxy publik pihak ketiga (rss2json, allorigins) atau GDELT. Penyedia proxy dapat melihat alamat umpan yang diminta."
- **Tes:** blokir semua domain proxy → panel tetap menampilkan cache; tidak ada badai request (Network: tiap proxy dicoba ≤3× lalu diam); buka blokir → pulih otomatis.

### Tahap 13 — Sumber data baru yang lolos verifikasi (§1A), selalu dengan fallback
- **13a Emas (Gold-API)**: `loadMetals()` tiap 60 dtk (berhenti saat tersembunyi, Tahap 6) mengambil `XAU` (+ `XAG`, `XPT`, `XPD`, `HG` saat tab KOMODITAS aktif). Kartu emas di RINGKASAN, KOMODITAS, dan tape memakai XAU Gold-API bila datanya < 5 menit; jika gagal/basi → otomatis kembali ke **PAXGUSDT** (perilaku lama) dengan label sumber yang terlihat ("XAU · Gold-API" / "PAXG · Binance"). Harga per gram tetap dihitung dari harga per troy ounce.
- **13b Indodax realtime**: koneksi WebSocket kedua yang ringan (token statis publik dari dokumentasi resmi), kanal `market:summary-24h`, memakai `ConnectionManager` (watchdog, backoff). Panel "Kripto di bursa Indonesia" terisi bertahap secara realtime (top 40 volume IDR). Jika WS gagal tersambung 3× → fallback ke REST lama. Jika keduanya gagal → panel menampilkan catatan sumber tidak terjangkau (bukan disembunyikan diam-diam).
- **13c USDT/IDR indikatif**: kartu USD/IDR menampilkan kurs acuan harian (open.er-api, sumber lama) **dan** baris kecil "USDT/IDR Indodax (realtime, indikatif)" bila tersedia. Kurs acuan tetap dipakai untuk konversi; tidak ada nilai lama yang diganti.
- **Tes:** smoke test bersih; blokir `api.gold-api.com` (Playwright `route.abort`) → kartu emas tetap terisi dari PAXG; blokir `ws3.indodax.com` → panel memakai REST/catatan, tanpa error JavaScript.

### Tahap 14 — UX (masing-masing commit terpisah)
- **14a Flash & gerak**: hormati `prefers-reduced-motion` (flash menjadi perubahan warna teks singkat, marquee tape berhenti); flash juga di kartu, tape, dan header pane PRO; pilihan "flash: penuh / teks saja / mati".
- **14b Pintasan keyboard** (diabaikan saat fokus di input):
  `/` fokus baris perintah · `1`–`9`, `0` pindah tab · `?` panel bantuan pintasan · `Esc` tutup modal/bantuan/kosongkan pencarian · `f` favoritkan koin terpilih · `u` ganti USD/IDR ·
  PRO: `[` `]` pane sebelumnya/berikutnya, `i` modal indikator, `v` profil volume, `r` replay, `Alt+1..9` layout.
  Semua didaftarkan di satu tabel agar panel bantuan otomatis sinkron.
- **14c HP**: tape disembunyikan di ≤600 px (atau jadi 1 baris statis); nav tab jadi bar bawah yang sticky; target sentuh `.btn` ≥ 36 px; modal indikator jadi daftar kategori yang bisa dilipat; tabel dengan kolom pertama sticky saat scroll horizontal; uji di 360×740.
- **14d Mode tampilan** (disimpan di localStorage, lewat atribut `data-*` pada `<html>`): kepadatan *nyaman/padat*; *mode fokus* (sembunyikan tape + footer, pane PRO layar penuh dengan `F`); palet *buta warna* (biru/oranye menggantikan hijau/merah, termasuk di seri grafik).
- **Tes per sub-tahap:** checklist dasar + skenario spesifik (mis. tekan `?` → daftar pintasan muncul; emulasi `prefers-reduced-motion` di DevTools → Rendering).

### Tahap 15 — (Opsional) Komputasi indikator PRO yang efisien
- Cache hasil `computeInds` per pane. Pada update bar terakhir, hitung ulang hanya jendela ekor (mis. `max(len)×4 + 50` bar) untuk indikator berjendela; indikator kumulatif (OBV, CVD, EMA/RMA) melanjutkan dari state sebelumnya.
- Alternatif jika masih berat: pindahkan `computeInds` + `aggregate` ke Web Worker. Karena `file://` wajib, worker tidak bisa dimuat dari file `.js` terpisah dan harus dibuat dari Blob (kode worker dalam string/fungsi yang di-`toString()`). Jika CSP Tahap 9 aktif, tambahkan `worker-src blob:`. Uji di Chrome dan Firefox dari `file://`.
- **Tes:** `tests/index.html` membandingkan hasil inkremental vs penuh (selisih < 1e-9) untuk semua indikator; profil PRO 4 pane × 3 indikator menunjukkan penurunan waktu scripting.

---

## 4. Keputusan

1. ~~**Dukungan `file://` tetap wajib?**~~ **Diputuskan (2026-12-07):** ya, wajib. Tahap 3 memakai script klasik + `defer` (tanpa ES module). Akibatnya Tahap 9 (CSP) dan Tahap 15 (Worker) harus lolos uji di `file://`.
2. ~~**Proxy CORS publik untuk RSS**~~ **Diputuskan (2026-12-07):** tetap memakai proxy publik untuk sekarang. Tahap 12 berfokus pada ketahanan (circuit breaker, backoff, cache), ditambah pemberitahuan privasi di footer. Proxy sendiri ditunda (lihat §5).
3. ~~**Perilaku saat tab tersembunyi**: apakah siaran YouTube boleh dihentikan otomatis secara default (Tahap 4)?~~ **Diputuskan (2026-12-07):** ya, dihentikan otomatis secara default, dengan toggle "Tetap putar di latar". Rincian di Tahap 4.
4. **Diputuskan (2026-12-07):** usulan `RISET-AGY.md` hanya dipakai jika endpoint terbukti bisa diakses dari browser; setiap sumber baru harus punya fallback ke sumber lama (§1A, Tahap 13). Fitur lama tidak boleh hilang.

## 5. Di luar cakupan
- Data saham BEI mentah (tetap memakai widget TradingView).
- Notifikasi peringatan saat halaman ditutup (butuh Service Worker + push server).
- Framework/bundler.
- Fitur tambahan dari §4 `RISET-AGY.md` (portofolio, alat gambar, kalender ekonomi, matriks korelasi, sinkron pane, sentimen berita, profil workspace) — kandidat rencana berikutnya.
- Kurs USD/IDR intraday resmi dan data BEI mentah (semua opsi butuh kunci API atau backend).
- Proxy RSS sendiri (mis. Cloudflare Worker), ditunda per keputusan 2026-12-07. Bisa ditambahkan kemudian sebagai entri pertama di `NPX`.
