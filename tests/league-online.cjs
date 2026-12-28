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
    for (const mode of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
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
      if (mode === 0) {
        await all((p) =>
          p.evaluate(() => {
            __FCC.player.pos.set(0, 0, 4);
            __FCC.player.vel.set(0, 0, 0);
          }),
        );
        await host.waitForFunction(() =>
          Array.from(__FCC.net.mates.values()).every((a) => Math.abs(a.pos.z - 4) < 1),
        );
        for (const p of clients) await p.evaluate(() => __FCC.mad.apoc.send(0));
        await all((p) => p.waitForFunction((n) => __FCC.mad.apoc.s.seats.length === n, clients.length));
        await host.evaluate(() => {
          __FCC.z.wait = 0.04;
        });
        await all((p) => p.waitForFunction(() => __FCC.boss?.variant === 201 && __FCC.boss.lgModel));
        await host.evaluate(() => {
          __FCC.mad.apoc.s.attack = 0;
        });
        await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.alerts.length > 0));
        await host.evaluate(() => {
          const g = __FCC;
          g.clearClowns();
          g.z.wait = 99;
          g.zRound(2);
        });
        await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.chapter === 1 && __FCC.mad.apoc.built === 0));
      }
      await guest.evaluate(() => __FCC.mad.apoc.send(2));
      await all((p) =>
        p.waitForFunction(() => __FCC.mad.apoc.s.objects.some((o) => o.kind === 'turret' && o.by === 1)),
      );
      await guest.keyboard.down('h');
      await host.waitForFunction(() => __FCC.mad.s.players[1].gunAt > 0);
      await guest.keyboard.up('h');
      console.log('room', mode, clients.length);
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
