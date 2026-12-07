# Nusa Terminal

Dashboard data pasar keuangan berbahasa Indonesia yang berjalan sepenuhnya di browser: kripto realtime, saham Indonesia & dunia, valas, komoditas, DeFi/on-chain, berita, dan siaran langsung. Tanpa server, tanpa build tool, tanpa akun, dan tanpa kunci API. Cukup buka `index.html`.

> **Hanya untuk informasi, bukan saran investasi.** Halaman ini tidak menyediakan transaksi jual/beli, tidak terhubung ke akun bursa mana pun, dan tidak merekomendasikan aset atau platform tertentu.

## Fitur

| Tab | Isi |
|---|---|
| **Ringkasan** | Kartu BTC/ETH/SOL, emas (per oz & per gram dalam Rupiah), USD/IDR, kapitalisasi pasar kripto, dominasi BTC, Fear & Greed; naik/turun tertinggi 24 jam; widget pasar dunia & peta panas kripto; berita terbaru |
| **Kripto** | Tabel ±120 koin USDT realtime (cari, favorit ★, USD/IDR), tampilan kapitalisasi (CoinGecko), grafik candle, buku order & transaksi terakhir koin terpilih, tabel harga Rupiah dari Indodax |
| **PRO Chart** | 1–16 grafik sekaligus; interval standar & kustom (detik s.d. bulan), bar tick (`250T`) dan bar rentang (`R50`, `R0.5%`), grafik spread (`BTC/ETH`); 27 indikator (bisa berantai, mis. SMA dari RSI) termasuk orderflow (delta, CVD); profil volume, pola candle otomatis, replay, ekspor CSV; riwayat hingga 50.000 bar |
| **Penyaring** | Penyaring kripto dengan filter volume, perubahan, posisi 24 jam, RSI, SMA, ATR, MACD, dan preset |
| **Saham Indonesia** | Penyaring seluruh emiten BEI, indeks & sektoral, paling aktif, peta panas (widget TradingView) |
| **Saham Dunia & Grafik** | Grafik lanjutan, analisis teknikal, fundamental, penyaring & peta panas bursa dunia |
| **Valas** | Konverter mata uang, kurs terhadap Rupiah, riwayat 6 bulan, kurs silang |
| **Komoditas** | Emas spot (per oz, gram, 10 gram), perak, platinum, paladium, tembaga, serta grafik mini minyak, gas, dll. |
| **DeFi & On-chain** | Fear & Greed 30 hari, statistik pasar kripto global, jaringan Bitcoin (blok & biaya), TVL per blockchain, stablecoin, volume DEX, koin yang ramai dicari |
| **Berita & TV** | ±34 umpan RSS media Indonesia & global per kategori (cari, filter sumber, rincian status tiap sumber); 1/2/4 layar siaran YouTube dan kanal tambahan sendiri |
| **Peringatan** | Peringatan harga & teknikal (RSI, SMA, EMA, Bollinger, MACD) dengan banyak kondisi, untuk satu koin, favorit, atau top-N; bunyi, getar, dan notifikasi browser |

Fitur pendukung:
- **Status kesegaran data**: label "diperbarui X lalu" di tiap panel (abu-abu / kuning / merah). Klik status koneksi di header untuk melihat semua sumber.
- **Tahan gangguan**: sambung ulang otomatis dengan watchdog, data yang terlewat diambil ulang setelah koneksi pulih, dan setiap sumber baru punya cadangan ke sumber lama.
- **Hemat sumber daya**: polling berhenti saat tab browser tersembunyi, siaran YouTube berhenti saat tab Berita ditinggalkan (bisa diubah lewat tombol *Tetap putar di latar*), dan widget TradingView dari tab lama dilepas.
- **Pengaturan tampilan** (⚙ di header): kilatan perubahan harga penuh / teks saja / mati; mengikuti pengaturan *gerak dikurangi* dari sistem.
- Semua pengaturan, favorit, dan peringatan **hanya tersimpan di browser Anda** (localStorage).

## Sumber data & keterbatasannya

Semua sumber gratis dan tanpa kunci API. Ketepatan waktu tiap sumber berbeda:

| Sumber | Dipakai untuk | Tingkat kebaruan | Keterbatasan |
|---|---|---|---|
| **Binance market data** (`data-api.binance.vision`, `data-stream.binance.vision`) | Harga kripto, grafik, buku order, transaksi, PRO Chart, penyaring, peringatan | **Realtime** (WebSocket; ticker ±1 dtk, order book 100 ms) | Hanya sebagai sumber harga, bukan ajakan memakai layanannya. Domain `api.binance.com`/`stream.binance.com` diblokir sebagian ISP Indonesia (Internet Positif), jadi domain `*.binance.vision` dipakai lebih dulu. Ada batas permintaan per IP. |
| **Indodax** (WebSocket resmi) | Harga kripto dalam Rupiah, USDT/IDR | **Realtime** | Daftar pasangan terisi bertahap (hanya pasangan yang aktif bertransaksi). Cadangan REST-nya tidak mengirim header CORS sehingga biasanya gagal di browser. Bila keduanya gagal, panel menampilkan catatan. |
| **Gold-API** | Emas (XAU), perak, platinum, paladium, tembaga | **Mendekati realtime** (diambil tiap 60 dtk) | Tanpa jaminan layanan. Bila gagal, emas kembali memakai PAXG/USDT dari Binance (selisih ±0,3–1% dari XAU spot). |
| **CoinGecko** | Kapitalisasi, statistik global, koin ramai dicari | Tertunda **2–15 menit** | Tanpa kunci API dibatasi ±10–30 permintaan/menit per IP (bisa kena batas di jaringan bersama). |
| **DeFiLlama** | TVL, stablecoin, volume DEX | Diperbarui **±10 menit** | — |
| **mempool.space** | Tinggi blok & biaya Bitcoin | ±60 dtk | — |
| **alternative.me** | Fear & Greed | **Harian** | — |
| **open.er-api.com** (Exchange Rate API) | Kurs acuan & konversi Rupiah | **Harian** | Bukan kurs intraday. Kurs bank/money changer berbeda. |
| **Frankfurter / ECB** | Riwayat kurs 6 bulan | **Harian**, hari kerja | Hanya ±31 mata uang. |
| **Widget TradingView** | Saham BEI & dunia, indeks, valas, komoditas | Valas/kripto indikatif realtime; **saham BEI & sebagian bursa tertunda ±15 menit** | Datanya ada di dalam iframe, tidak bisa dipakai untuk PRO Chart/peringatan. Data saham BEI mentah realtime tidak tersedia gratis. |
| **Umpan RSS media** | Berita | Tergantung jalur: 5 umpan diambil langsung (tiap ±2 mnt); sisanya lewat proxy publik **rss2json** (cache ±1 jam, berkuota) dan **allorigins** (sering lambat/gagal) | Proxy publik dapat melihat alamat umpan yang diminta. Bila semua gagal: 200 berita terakhir dari cache browser, lalu **GDELT** (indeks berita global, diperbarui ±15 mnt, maks. 1 permintaan/5 dtk). |
| **YouTube** | Siaran langsung | Live | **Tidak bisa diputar bila halaman dibuka dari `file://`** (Error 153 dari YouTube); jalankan lewat server lokal atau hosting. |
| **unpkg / jsDelivr** | Pustaka grafik `lightweight-charts@5.3.0` | — | Dimuat dengan pemeriksaan integritas (SRI); jsDelivr menjadi cadangan bila unpkg gagal. |

Atribusi dan pemberitahuan privasi lengkap ada di footer halaman.

## Menjalankan secara lokal

**Cara tercepat:** buka `index.html` langsung di browser (klik dua kali). Semua fitur jalan kecuali siaran YouTube.

**Lewat server lokal** (disarankan, agar YouTube juga bisa diputar):

```bash
python3 -m http.server 8000
# lalu buka http://localhost:8000
```

Bookmark lama ke `terminal-keuangan.html` tetap berfungsi karena berkas itu sekarang mengarahkan ke `index.html`.

Tambahkan `?debug=1` ke URL untuk menampilkan statistik (jumlah WebSocket, pesan/dtk, ukuran data, heap). Statistik yang sama tersedia di console lewat `window.__nt.stats()`.

### Pemeriksaan & pengujian (opsional, untuk pengembang)

```bash
# pemeriksaan keamanan/kepatuhan sebelum commit (bash + grep saja)
bash tools/check.sh

# uji otomatis di Chromium headless — Playwright dipasang di luar repo
mkdir -p ~/pw && (cd ~/pw && npm init -y && npm i playwright && npx playwright install chromium)
PW_DIR=~/pw node tools/smoke.mjs file      # semua tab, error JS & console (file://)
PW_DIR=~/pw node tools/smoke.mjs http      # sama, lewat server http lokal
PW_DIR=~/pw node tools/unit.mjs            # uji fungsi murni (tests/)
PW_DIR=~/pw node tools/ws-race.mjs         # uji sambung ulang WebSocket
```

`tests/index.html` juga bisa dibuka manual lewat server lokal (`http://localhost:8000/tests/`).

## Struktur folder

```
index.html                 Markup halaman + Content-Security-Policy
terminal-keuangan.html     Pengalih ke index.html (kompatibilitas bookmark lama)
css/app.css                Seluruh gaya
js/                        Skrip klasik (bukan ES module, agar tetap jalan dari file://),
                           dimuat berurutan sesuai ketergantungan:
  debug.js                 Statistik window.__nt dan overlay ?debug=1
  cdn.js                   Cadangan jsDelivr untuk pustaka grafik
  core.js                  Utilitas, validasi data, format angka, fetch dengan timeout,
                           penjadwal terpusat, status kesegaran data, pengaturan tampilan
  net.js                   Pengelola WebSocket (watchdog, backoff, failover), REST & WS Binance
  kripto.js                Tabel realtime, kartu ringkasan, tape, detail koin, buku order
  pasar.js                 CoinGecko, DeFi/on-chain, Indodax, Gold-API, valas
  tabs.js                  Widget TradingView dan perpindahan tab
  perintah.js              Baris perintah dan boot()
  pro/                     PRO Chart: inti (interval, bar tick/rentang), indikator, pane,
                           render, toolbar, registrasi tab
  peringatan.js            Peringatan harga & teknikal
  penyaring.js             Penyaring kripto
  berita.js                Umpan RSS, proxy, cache, cadangan GDELT
  siaran.js                Siaran langsung YouTube
  tampilan.js              Panel ⚙ TAMPILAN
  main.js                  Titik mulai
tests/                     Uji fungsi murni (indikator, interval, parser RSS, dll.)
tools/                     check.sh, daftar domain yang disetujui, skrip uji Playwright
docs/baseline.md           Hasil pengukuran awal sebelum perbaikan
PLAN.md                    Rencana perbaikan bertahap beserta statusnya
RISET-AGY.md, REVIEW-AGY.md  Riset sumber data dan review teknis (bahan masukan rencana)
```

## Prinsip

- **Gratis & tanpa akun**: hanya API publik tanpa kunci. Sumber yang berubah menjadi berbayar akan diganti, bukan dibayar.
- **Privasi**: tanpa pelacak, analytics, atau cookie dari halaman ini.
- **Aman**: tanpa `eval`; data dari jaringan dan localStorage divalidasi/di-escape; CSP membatasi domain yang boleh dihubungi.
- **Patuh**: hanya informasi, tidak memakai domain yang diblokir pemerintah, dan tidak mengakali blokir.

Rincian lengkap ada di `PLAN.md` §0.
