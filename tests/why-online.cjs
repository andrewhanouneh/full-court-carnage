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
      page.setDefaultTimeout(48000);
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
    for (const mode of Array.from({ length: 68 }, (_, i) => i + 17).filter(
      (n) => n >= +(process.env.START || 17),
    )) {
      await host.evaluate((mode) => {
        const g = __FCC;
        if (g.state === 'play') g.gameOver(true);
        const kind =
          mode >= 65
            ? [66, 82, 84].includes(mode) || (mode >= 74 && mode <= 79)
              ? 'zombies'
              : mode === 83 || (mode >= 67 && mode <= 73)
                ? 'versus'
                : 'coop'
            : mode >= 52 && mode !== 63
              ? 'zombies'
              : mode >= 42 && mode <= 51
                ? 'versus'
                : 'coop';
        g.tourConfig = {
          league: {
            mode,
            place: mode % 15,
            ride: mode % 12,
            arm: mode % 20,
            boss: 12 + (mode % 12),
            rate: 0,
            mutation: 0,
            work: [0, 1, 2, 0, 1, 13, 16, 22, 2, 0, 3],
          },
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

      if (mode >= 81) {
        await host.evaluate(() => {
          const a = __FCC.mad.apoc;
          if (__FCC.arena.terrain.plan.width !== 57) throw Error('Old city boundary');
          for (const [id, p] of __FCC.mad.list) {
            const c = a.s.why.fleet[id];
            p.pos.set(c.x, 0, c.z);
            if (!a.boardFleet(id)) throw Error('car ' + id);
          }
        });
        await all((page) =>
          page.waitForFunction((n) => {
            const a = __FCC.mad.apoc;
            return a.s.seats.length === n && a.s.why.fleet[__FCC.net.id].driver === __FCC.net.id;
          }, clients.length),
        );
        const last = clients.at(-1);
        await last.keyboard.down('w');
        await host.waitForFunction((i) => __FCC.mad.apoc.s.why.fleet[i].speed > 0.2, clients.length - 1);
        await last.keyboard.up('w');
        await host.evaluate(() => {
          const a = __FCC.mad.apoc;
          for (const [id] of __FCC.mad.list) a.boardFleet(id);
        });
        await all((page) => page.waitForFunction(() => !__FCC.mad.apoc.s.seats.length));
        console.log('Fleet', mode, clients.length);
      }
      if (mode === 17 || mode === 64) {
        await guest.evaluate(() => {
          const g = __FCC;
          g.player.pos.set(7, 0, 9);
          g.player.vel.set(0, 0, 0);
        });
        await host.waitForFunction(
          () => __FCC.net.mates.get(1).pos.x > 6.3 && Math.abs(__FCC.net.mates.get(1).pos.z - 9) < 1,
        );
        await guest.evaluate(() => __FCC.mad.apoc.send(8));
        await host.waitForFunction(() => __FCC.mad.s.players[1].actionAt > 0);
        console.log(
          await host.evaluate(() => [__FCC.mad.apoc.s.why.task, __FCC.net.mates.get(1).pos.toArray()]),
        );
        await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.why.task === 28));
      }
      if (mode === 65 || mode === 66) {
        await host.evaluate(() => {
          const a = __FCC.mad.apoc;
          a.smash(0, 130);
          __FCC.player.pos.set(-5, 0, -9);
          a.wrongAction(0, 0);
        });
        await all((p) =>
          p.waitForFunction(() => {
            const a = __FCC.mad.apoc;
            return a.s.why.lost.includes(0) && a.s.why.car === 0 && a.s.seats.includes(0);
          }),
        );
      }
      if (mode === 79) {
        await host.evaluate(() => {
          const a = __FCC.mad.apoc;
          a.s.why.choice = 2;
          a.wrongRound(3);
          a.wrongRound(4);
          const g = __FCC;
          g.z.wait = 100;
          g.boss = g.spawn('boss', g.player.pos.clone().set(0, 0, -8));
          g.boss.hp = g.boss.max * 0.2;
        });
        await all((p) =>
          p.waitForFunction(
            () =>
              __FCC.mad.apoc.s.why.stop === 4 && __FCC.boss?.variant === 228 && __FCC.mad.apoc.s.phase === 2,
          ),
        );
      }
      if (mode === 73) await all((p) => p.waitForFunction(() => !!__FCC.mad.apoc.avatarBoss));
      if (mode === 62)
        await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.objects.some((x) => x.kind === 'fence')));
      if (mode === 53) {
        await host.evaluate(() => {
          __FCC.zRound(2);
          __FCC.z.wait = 55;
        });
        await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.place === 11));
      }
      if (mode === 52) {
        await host.evaluate(() => {
          const g = __FCC;
          g.z.wait = 100;
          g.boss = g.spawn('boss', g.player.pos.clone().set(0, 0, -8));
          g.boss.hp = g.boss.max * 0.18;
          g.mad.apoc.s.attack = 0;
        });
        await all((p) =>
          p.waitForFunction(() => __FCC.boss?.variant === 216 && __FCC.mad.apoc.s.phase === 2),
        );
      }
      await guest.evaluate(() => __FCC.mad.apoc.send(8));
      await host.waitForFunction(() => __FCC.mad.s.players[1].actionAt > 0);
      if (mode >= 67 && mode <= 73) {
        const result = await host.evaluate((mode) => {
          const m = __FCC.mad,
            a = m.apoc,
            q = a.s.why,
            h = m.s.players[0],
            p = __FCC.player;
          m.s.t += 1;
          if (mode === 67) {
            q.carrier = -1;
            q.next = 0;
            p.pos.set(0, 0, 0);
          }
          if (mode === 72) {
            q.suspect = 0;
            p.pos.set(q.x, 0, q.z);
          }
          a.wrongAction(0, 0);
          if (mode === 68) {
            p.pos.set(-13, 0, -14);
            a.wrongTick(0.02);
          }
          if (mode === 70) {
            h.flight = m.t + 1;
            h.bowler = 0;
            p.pos.copy(a.bowls[0].position);
            a.wrongTick(0.02);
          }
          return [
            q.carrier === 0,
            h.points >= 3,
            p.vel.y > 0,
            q.pins > 0,
            q.braced[0] > m.t,
            q.n === 1,
            h.useAt > m.t + 2,
          ][mode - 67];
        }, mode);
        assert.ok(result, 'Versus action ' + mode);
      }
      if (mode === 65 || mode === 66) {
        await host.evaluate(() => {
          const g = __FCC,
            a = g.mad.apoc;
          a.s.seats = [];
          a.s.why.owned = [1, 2, 3];
          g.player.pos.set(0, 0, 18);
          a.wrongAction(0, 0);
        });
        await all((p) =>
          p.waitForFunction(
            () => __FCC.state === 'over' && __FCC.mad.won && __FCC.mad.winner.includes('tycoon'),
          ),
        );
      }
      if (mode === 49) await all((p) => p.waitForFunction(() => __FCC.mad.apoc.s.why.bid > 0));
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
