// Smoke test Nusa Terminal: buka halaman di Chromium headless, kunjungi semua tab,
// lakukan interaksi dasar, lalu laporkan error JavaScript dan console.error dari skrip kita.
//
// Pemakaian:
//   PW_DIR=/path/ke/folder/yang/berisi/node_modules/playwright node tools/smoke.mjs [file|http] [detik-per-tab]
// Playwright TIDAK disimpan di repo (alat uji saja, tidak ikut ke halaman).
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, join } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const req = createRequire(join(process.env.PW_DIR || root, 'package.json'));
const pw = req('playwright');
const engine = process.env.BROWSER || 'chromium';
const mode = process.argv[2] || 'file';
const wait = (+process.argv[3] || 4) * 1000;
const entry = process.env.ENTRY || 'index.html';

let server, base;
if (mode === 'http') {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  server = createServer(async (rq, rs) => {
    try {
      const p = join(root, decodeURIComponent(rq.url.split('?')[0]).replace(/^\/+/, '') || entry);
      if (!p.startsWith(root)) throw 0;
      const body = await readFile(p);
      rs.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' });
      rs.end(body);
    } catch { rs.writeHead(404); rs.end(); }
  }).listen(0);
  base = 'http://localhost:' + server.address().port + '/' + entry;
} else base = 'file://' + join(root, entry);

const browser = await pw[engine].launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errors = [], cors = [], netfail = new Map(), ours = u => !u || u.startsWith('file://') || /^http:\/\/localhost[:/]/.test(u);
const thirdParty = [];
page.on('pageerror', e => {
  const st = e.stack || e.message, urls = st.match(/(https?|file):\/\/[^\s):]+/g) || [];
  const line = 'pageerror: ' + st.split('\n').slice(0, 3).join(' | ');
  // error yang seluruh stack-nya di domain pihak ketiga (mis. iframe TradingView) dicatat terpisah
  if (urls.length && !urls.some(ours)) thirdParty.push(line.slice(0, 200)); else errors.push(line);
});
page.on('console', m => {
  if (m.type() !== 'error') return;
  const loc = m.location().url || '';
  const t = m.text();
  if (/Failed to load resource|net::ERR_|ERR_NAME|status of 4\d\d|status of 5\d\d/.test(t)) return; // gangguan jaringan, dilaporkan terpisah
  if (!ours(loc)) return; // error dari iframe/skrip pihak ketiga
  if (/blocked by CORS policy|Cross-Origin Request Blocked/.test(t)) { cors.push((t.match(/fetch at '([^']+)'/) || t.match(/resource at (\S+?)\. /) || [])[1]?.slice(0, 90) || t.slice(0, 90)); return; }
  errors.push('console: ' + t.slice(0, 300) + ' @' + loc.split('/').pop() + ':' + m.location().lineNumber);
});
page.on('requestfailed', r => { const h = new URL(r.url()).host; netfail.set(h, (netfail.get(h) || 0) + 1); });

const tabs = ['ringkasan', 'kripto', 'pro', 'penyaring', 'bei', 'saham', 'valas', 'komoditas', 'onchain', 'berita', 'peringatan'];
await page.goto(base);
await page.waitForTimeout(wait + 2000);
for (const t of tabs) {
  await page.evaluate(h => { location.hash = '#' + h }, t);
  await page.waitForTimeout(wait);
  if (t === 'kripto') {
    await page.click('#tb tr:nth-child(2)').catch(() => {});
    await page.waitForTimeout(1500);
    await page.click('[data-view="cap"]').catch(() => {});
    await page.waitForTimeout(1000);
    await page.click('[data-view="live"]').catch(() => {});
  }
  if (t === 'pro') {
    await page.selectOption('#p-lay', '4').catch(() => {});
    await page.waitForTimeout(wait);
    await page.click('#p-ind').catch(() => {});
    await page.click('[data-add="bb"]').catch(() => {});
    await page.click('#p-modal [data-x]').catch(() => {});
    await page.click('#p-vp').catch(() => {});
    await page.waitForTimeout(1500);
  }
  if (t === 'valas') { await page.fill('#fx-a', '250').catch(() => {}); await page.waitForTimeout(800); }
}
const info = await page.evaluate(() => ({
  rows: document.querySelectorAll('#tb tr').length,
  conn: (document.querySelector('#conn') || {}).textContent,
  news: document.querySelectorAll('#nw-list .nwi').length,
  panes: document.querySelectorAll('#p-grid .pp').length,
  iframes: document.querySelectorAll('iframe').length,
  debug: window.__nt ? window.__nt.stats() : null,
}));
await browser.close();
server && server.close();
console.log(JSON.stringify({ engine, mode, url: base, errors, thirdParty, corsCount: cors.length, cors, info, netfail: Object.fromEntries(netfail) }, null, 1));
if (process.env.SCENARIO_OUT) await import('node:fs').then(fs => fs.writeFileSync(process.env.SCENARIO_OUT, JSON.stringify({ errors, cors, info })));
process.exit(errors.length ? 1 : 0);
