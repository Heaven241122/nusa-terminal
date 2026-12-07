// Uji race reconnect WebSocket (Tahap 1/2): tutup socket, langsung picu visibilitychange
// dan online beberapa kali, lalu pastikan jumlah socket terbuka kembali normal (tidak berlipat).
// Pemakaian: PW_DIR=... node tools/ws-race.mjs [index.html]
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
const root = resolve(new URL('..', import.meta.url).pathname);
const { chromium } = createRequire(join(process.env.PW_DIR || root, 'package.json'))('playwright');
const entry = process.argv[2] || process.env.ENTRY || 'index.html';
const browser = await chromium.launch();
const page = await browser.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message));
await page.goto('file://' + join(root, entry) + '#pro');
await page.waitForTimeout(7000);
const before = await page.evaluate(() => window.__nt.stats().wsOpen);
for (let round = 0; round < 3; round++) {
  await page.evaluate(() => {
    MW.ws && MW.ws.close();
    P.conn.ws && P.conn.ws.close();
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('online'));
    setTimeout(() => document.dispatchEvent(new Event('visibilitychange')), 300);
  });
  await page.waitForTimeout(2500);
}
await page.waitForTimeout(20000); // beri waktu semua timer reconnect tertunda berjalan
const after = await page.evaluate(() => window.__nt.stats());
// skenario watchdog: socket utama "membeku" (pesan diabaikan) → harus TERTUNDA lalu tersambung ulang
await page.evaluate(() => { window.__frozen = MW.ws; MW.ws.onmessage = null; });
const states = [];
for (let i = 0; i < 16; i++) { await page.waitForTimeout(1000); states.push(await page.evaluate(() => document.querySelector('#conn').textContent)); }
const recovered = await page.evaluate(() => MW.ws !== window.__frozen && MW.ws && MW.ws.readyState === 1);
const final = await page.evaluate(() => window.__nt.stats().wsOpen);
await browser.close();
const ok = after.wsOpen === before && !errs.length && recovered && states.includes('TERTUNDA') && final === before;
console.log(JSON.stringify({ before, afterOpen: after.wsOpen, wsMade: after.wsMade, states: [...new Set(states)], recovered, final, errs, ok }));
process.exit(ok ? 0 : 1);
