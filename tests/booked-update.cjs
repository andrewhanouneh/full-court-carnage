// One disposable browser. Seed a returning player's old page in the
// unchanged game worker, visit it offline, then do an ordinary reload.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const http = require('node:http');
assert(process.platform === 'linux' && fs.existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
// Put the worker itself offline too. Otherwise a cached game can appear
// to update while the player tab alone is disconnected.
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1';
const { chromium } = require('playwright-core');
const previous = process.argv[2] || 'previous';
const current = process.argv[3] || 'dist/site/play';
const older = fs.readFileSync(path.join(previous, 'index.html'));
const newer = fs.readFileSync(path.join(current, 'index.html'));
const digest = (x) => crypto.createHash('sha256').update(x).digest('hex');
assert.notEqual(digest(older), digest(newer));
assert.deepEqual(fs.readFileSync(path.join(previous, 'sw.js')), fs.readFileSync(path.join(current, 'sw.js')));
let server;
const live = process.env.FCC_PUBLIC_CHECK === '1';
async function run() {
  const browser = await chromium.launch({ headless: true });
  try {
    let url;
    if (live) url = 'https://whymania.com/play/index.html';
    else {
      const types = {
        'index.html': 'text/html;charset=utf-8',
        'sw.js': 'text/javascript',
        'icon-192.png': 'image/png',
        'icon-512.png': 'image/png',
        'manifest.webmanifest': 'application/manifest+json',
      };
      server = http.createServer((req, res) => {
        const n = req.url.slice('/play/'.length);
        if (!req.url.startsWith('/play/') || !Object.hasOwn(types, n)) {
          res.writeHead(404);
          res.end();
          return;
        }
        res.writeHead(200, { 'Content-Type': types[n], 'Cache-Control': 'no-store' });
        res.end(fs.readFileSync(path.join(current, n)));
      });
      await new Promise((yes, no) => server.on('error', no).listen(0, '127.0.0.1', yes));
      url = 'http://127.0.0.1:' + server.address().port + '/play/index.html';
    }
    const context = await browser.newContext({ viewport: { width: 1090, height: 750 }, reducedMotion: 'reduce' });
    const p = await context.newPage(),
      errors = [];
    p.on('pageerror', (err) => errors.push(err.message));
    p.setDefaultTimeout(65000);
    await require('./manual-client.cjs')(p);
    const opts = { waitUntil: 'domcontentloaded' };
    const first = await p.goto(url, opts);
    assert.equal(digest(await first.body()), digest(newer));
    if (!live) await p.evaluate(() => navigator.serviceWorker.register('./sw.js').then(() => true));
    await p.waitForFunction(() => window.__FCC?.state === 'menu' && navigator.serviceWorker.controller);
    assert.equal(
      await p.evaluate(async () => {
        const installed = await caches.match(location.href);
        return installed?.ok;
      }),
      true,
    );
    await p.evaluate(async (html) => {
      const keys = await caches.keys();
      const key = keys.find((s) => s.startsWith('fcc-'));
      if (!key) throw Error('No installed game cache');
      const cache = await caches.open(key);
      await cache.put(location.href, new Response(html, { headers: { 'Content-Type': 'text/html;charset=utf-8' } }));
    }, older.toString());
    await context.setOffline(true);
    const old = await p.reload(opts);
    assert(old.ok() && old.fromServiceWorker());
    assert.equal(digest(await old.body()), digest(older));
    await p.waitForFunction(() => window.__FCC?.state === 'menu' && !!__FCC.net.bench);
    await p.evaluate(() =>
      localStorage.setItem('why-everything-v1-0-guest', JSON.stringify({ wins: 474, records: [1, 2] })),
    );
    await context.setOffline(false);
    const normal = await p.reload(opts);
    assert(normal.ok() && normal.fromServiceWorker());
    assert.equal(digest(await normal.body()), digest(newer));
    await p.waitForFunction(async () => {
      const r = await caches.match(location.href);
      return window.__FCC?.state === 'menu' && !!r && (await r.text()).includes('bdProgram');
    });
    await context.setOffline(true);
    const cached = await p.reload(opts);
    assert(cached.ok() && cached.fromServiceWorker());
    assert.equal(digest(await cached.body()), digest(newer));
    await p.waitForFunction(() => window.__FCC?.state === 'menu');
    assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('why-everything-v1-0-guest'))), {
      wins: 474,
      records: [1, 2],
    });
    await p.locator('#bookOpen').press('Enter');
    await p.waitForSelector('#festival[open].bdMenu');
    await p.locator('#bdZed').press('Enter');
    await p.locator('#lpPlay').press('Enter');
    await p.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.orbit?.q.mode === 318);
    assert(
      await p.evaluate(() => {
        __FCC.step(0.03);
        __FCC.render();
        return !__FCC.net.on && __FCC.mad.orbit.q.crew[0].down;
      }),
    );
    assert.deepEqual(errors, []);
    console.log(
      'PASS cached previous game, normal update, saved guest progress, offline Zombies',
      live ? 'public' : 'loopback',
      digest(older),
      digest(newer),
    );
  } finally {
    await browser.close();
    server?.close();
  }
}
run().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});
