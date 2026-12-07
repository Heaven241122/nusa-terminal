// Jalankan tests/index.html di Chromium headless lewat server http lokal (iframe file:// tidak bisa diakses
// antar-file di Chrome). Pemakaian: PW_DIR=... node tools/unit.mjs
// Manual: python3 -m http.server lalu buka http://localhost:8000/tests/
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, join, extname } from 'node:path';
const root = resolve(new URL('..', import.meta.url).pathname);
const { chromium } = createRequire(join(process.env.PW_DIR || root, 'package.json'))('playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = createServer(async (q, r) => {
  try { const f = join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(root)) throw 0;
    r.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); r.end(await readFile(f)); }
  catch { r.writeHead(404); r.end(); }
}).listen(0);
const b = await chromium.launch(), p = await b.newPage();
await p.goto('http://localhost:' + srv.address().port + '/tests/index.html');
await p.waitForFunction(() => window.__unit, null, { timeout: 30000 });
const r = await p.evaluate(() => window.__unit);
await b.close(); srv.close();
console.log(JSON.stringify(r));
process.exit(r.fail.length ? 1 : 0);
