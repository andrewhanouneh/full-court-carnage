// Real PeerJS clients with local matchmaking. Run after npm run build using Chrome
// and playwright-core. The server binds to loopback and stops with this test.
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
(async () => {
  let server, browser;
  try {
    const port = await new Promise((resolve, reject) => {
      const app = PeerServer({ host: '127.0.0.1', port: 0, path: '/' }, (s) => {
        server = s;
        resolve(s.address().port);
      });
      app.on('error', reject);
    });
    browser = await chromium.launch({
      channel: 'chrome',
      args: [
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--enable-unsafe-swiftshader',
      ],
    });
    const errors = [];
    const url =
      pathToFileURL(process.argv[2] || 'dist/full-court-carnage.html').href + '?server=127.0.0.1:' + port;
    async function client() {
      const page = await browser.newPage({ viewport: { width: 650, height: 410 } });
      page.on('pageerror', (e) => {
        console.error(e);
        errors.push(e.message);
      });
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          console.error(msg.text().slice(0, 250));
          errors.push(msg.text());
        }
      });
      page.setDefaultTimeout(23000);
      await page.goto(process.env.LIVE || url);
      await page.waitForFunction(() => window.__FCC?.state === 'menu');
      return page;
    }
    const host = await client(),
      guest = await client();
    await host.click('#worldOpen');
    await host.selectOption('#lpmode', '79');
    await host.click('#whyHost');
    await host.waitForFunction(() => __FCC.net.on);
    const code = await host.evaluate(() => __FCC.net.code);
    if (process.env.LIVE) {
      await guest.goto(new URL('../', process.env.LIVE).href, { waitUntil: 'domcontentloaded' });
      await guest.fill('#keycode', code);
      await guest.locator('form:has(#keycode) button').click();
    } else await guest.evaluate((c) => __FCC.net.join(c), code);
    await guest.waitForFunction(() => window.__FCC?.net.on && __FCC.tourConfig?.league?.mode === 79);
    await host.click('#bGo');
    for (const p of [host, guest]) {
      await p.waitForFunction(() => __FCC.mad?.apoc?.mode === 79 && __FCC.mad.t > 0.1);
      await p.evaluate(() => {
        __FCC.god = true;
        __FCC.paused = false;
        __FCC.z.wait = 100;
      });
    }
    for (let i = 1; i <= 10; i++) {
      await host.evaluate((n) => {
        const g = __FCC,
          m = g.mad,
          a = m.apoc;
        g.clearClowns();
        g.zRound(n);
        g.z.wait = 100;
        g.z.left = 1;
        if (n % 2) {
          const q = a.s.why;
          g.player.pos.set(q.x, 0, q.z);
          a.wrongAction(0, 0);
        }
      }, i);
      await guest.waitForFunction((n) => {
        const q = __FCC.mad.apoc.s.why;
        return q.wave === n && q.help === Math.ceil(n / 2);
      }, i);
    }
    await host.evaluate(() => {
      const g = __FCC;
      g.z.wait = 6;
      g.z.left = 0;
    });
    await guest.waitForFunction(() => __FCC.mad.apoc.s.why.extract);
    await guest.evaluate(() => {
      __FCC.player.pos.set(0, 0, 12);
      __FCC.player.vel.set(0, 0, 0);
    });
    await host.waitForFunction(() => {
      const p = __FCC.net.mates.get(1).pos;
      return Math.hypot(p.x, p.z - 12) < 2;
    });
    await guest.evaluate(() => __FCC.mad.apoc.send(8));
    for (const p of [host, guest])
      await p.waitForFunction(
        () => __FCC.state === 'over' && __FCC.mad.won && __FCC.mad.winner === 'Everyone made it',
      );
    console.log('Two players, five rescues, ten waves, guest extraction and ending passed');
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
  }
})().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
