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
      page.setDefaultTimeout(11000);
      await page.goto(process.env.LIVE || url);
      await page.waitForFunction(() => window.__FCC?.state === 'menu');
      return page;
    }
    const host = await client(),
      guest = await client();
    await host.evaluate(() => __FCC.net.create());
    await host.waitForFunction(() => __FCC.net.on);
    await guest.evaluate((code) => __FCC.net.join(code), await host.evaluate(() => __FCC.net.code));
    await guest.waitForFunction(() => __FCC.net.on && __FCC.net.mates.size === 1);
    console.log('Room connected');
    const clients = [host, guest];
    for (let j = 2; j < Number(process.env.PLAYERS || 2); j++) {
      const p = await client();
      await p.evaluate((code) => __FCC.net.join(code), await host.evaluate(() => __FCC.net.code));
      await p.waitForFunction((j) => __FCC.net.mates.size === j, j);
      clients.push(p);
    }
    const all = (f) => Promise.all(clients.map(f));
    for (const mode of [1, 13]) {
      await host.evaluate((mode) => {
        const g = __FCC;
        if (g.state === 'play') g.gameOver(true);
        const kind = [0, 1, 15, 16].includes(mode) ? 'zombies' : [2, 11].includes(mode) ? 'coop' : 'versus';
        g.tourConfig = {
          league: { mode, place: mode % 15, ride: mode % 12, arm: mode, boss: mode % 12, rate: 0, mutation: mode },
        };
        g.net.setMode(kind);
        g.net.start();
      }, mode);
      await all((p) =>
        p.waitForFunction(
          (mode) => __FCC.state === 'play' && __FCC.mad?.apoc?.mode === mode && __FCC.mad.t > 0.2,
          mode,
        ),
      );
      await all((p) =>
        p.evaluate(() => {
          const g = __FCC;
          g.god = true;
          g.paused = false;
          g.eggQ = [];
          g.spawnT = 100;
        }),
      );

      if (mode === 1) {
        await all((p) =>
          p.evaluate(() => {
            const g = __FCC;
            g.player.pos.set(0, 0, 4);
            g.player.vel.set(0, 0, 0);
            g.z.wait = 500;
          }),
        );
        await host.waitForFunction(() => Math.abs(__FCC.net.mates.get(1).pos.z - 4) < 1);
        await guest.evaluate(() => __FCC.mad.apoc.send(0));
        await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.seats[0] === 1));
        await guest.keyboard.down('w');
        await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.ride[2] < 2.5));
        await guest.keyboard.up('w');
        await guest.evaluate(() => __FCC.mad.apoc.send(14));
        await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.superAt > 0));
        await host.evaluate(() => {
          const a = __FCC.mad.apoc;
          a.fracture(a.panels[0], 130);
        });
        await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.falls[0]?.hit));
        console.log('guest steering, special and collapse', clients.length);
      } else {
        await all((p) =>
          p.evaluate(() => {
            const a = __FCC.mad.apoc;
            a.arm = 7;
            a.send(13);
          }),
        );
        await host.waitForFunction((n) => Object.keys(__FCC.mad.apoc.s.votes).length === n, clients.length);
        await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.event === 7));
        console.log('room votes', clients.length);
      }
    }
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
