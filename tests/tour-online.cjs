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
    await host.evaluate(() => __FCC.openLobby());
    for (const rule of [17, 3, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 0]) {
      const map = rule % 12;
      await host.evaluate(() => {
        const g = __FCC;
        if (g.state === 'play') {
          g.gameOver(true);
          g.again();
        } else if (g.state === 'over') g.again();
        else g.openLobby();
      });
      await host.click('#mdRoom');
      await host.selectOption('#mdRule', String(rule));
      await host.selectOption('#mdArena', String(map));
      await host.selectOption('#mdRate', '0');
      await host.click('#mdLaunch');
      await guest.waitForFunction((rule) => __FCC.tourConfig?.rule === rule, rule);
      await host.click('#bGo');
      for (const p of [host, guest]) {
        await p.waitForFunction(
          (rule) => __FCC.state === 'play' && __FCC.mad?.rule === rule && __FCC.mad.t > 0.1,
          rule,
        );
        assert.equal(await p.evaluate(() => __FCC.arenaId), 'mad' + map);
        await p.evaluate(() => {
          const g = __FCC;
          g.god = true;
          g.eggQ = [];
          g.spawnT = 99;
        });
      }
      if ([0, 6, 17].includes(rule)) {
        // Guest enters a newly playable wing, launches onto the catwalk,
        // and breaks a panel using the guest's normal ground-slam path.
        const target = await guest.evaluate(() => {
          const g = __FCC,
            p = g.player,
            m = g.mad;
          const pad = m.wild.springs.find((o) => Math.abs(o.x) > 14 || Math.abs(o.z) > 20);
          p.pos.copy(pad.root.position);
          p.vel.set(0, 0, 0);
          p.ground = true;
          m.wild.tick(0.016);
          if (p.vel.y < 4) throw Error('launch');
          const b = m.wild.blocks.find((o) => o.kind === 'span' && o.x === pad.x && o.z === pad.z);
          return [pad.x, pad.z, pad.height, b.id];
        });
        await host.waitForFunction(([x, z, y]) => {
          const p = __FCC.net.mates.get(1).pos;
          return Math.hypot(p.x - x, p.z - z) < 0.6 && p.y > y - 0.6;
        }, target);
        await guest.waitForFunction(
          ([, , y]) => __FCC.player.ground && Math.abs(__FCC.player.pos.y - y) < 0.25,
          target,
        );
        await guest.evaluate(() => __FCC.slamLand());
        for (const client of [host, guest]) {
          await client.waitForFunction(([, , , id]) => !__FCC.mad.wild.blocks[id].root.visible, target);
        }
        await guest.evaluate(() => {
          const g = __FCC;
          g.player.pos.copy(g.mad.wild.traps[0].plate.position);
          g.player.vel.set(0, 0, 0);
        });
        for (const client of [host, guest]) await client.waitForFunction(() => __FCC.mad.s.fuses[0] >= 0);
        await guest.evaluate(() => {
          __FCC.player.pos.set(0, 0, 6);
          __FCC.player.vel.set(0, 0, 0);
        });
        console.log('shared collapse, hazard trigger and extended bounds', rule);
      }
      if (rule === 17) {
        await host.evaluate(() => (__FCC.z.wait = 0.04));
        await guest.waitForFunction(() => __FCC.boss?.variant === 100 && __FCC.boss.hero && __FCC.arena.terrain);
        await host.evaluate(() => {
          __FCC.boss.c.scale = 3.3;
          __FCC.mad.attackAt = 0;
        });
        await guest.waitForFunction(
          () => __FCC.boss?.c.scale === 3.3 && __FCC.mad.patternRoot?.children.length > 0,
        );
        await host.evaluate(() => {
          const g = __FCC;
          g.boss.hp = 1;
          g.scored(2, 'SLAM DUNK', 10);
        });
        await guest.waitForFunction(() => __FCC.save.tour.cups.includes(0));
      }
      if (rule === 3) {
        await host.evaluate(() => __FCC.mad.tag(1));
        await guest.waitForFunction(() => __FCC.mad.me && !__FCC.mad.me.out && __FCC.mad.s.tag === 1);
      }
      if (rule === 0) {
        await host.evaluate(() => {
          const g = __FCC;
          g.clearClowns();
          const c = g.spawn('grunt', g.player.pos.clone().set(0, 0, -2));
          c.stun = 8;
          c.hp = c.max = 250;
          g.mad.roll(14);
        });
        await guest.waitForFunction(() => __FCC.mad.s.disaster === 14 && __FCC.clowns.length > 0);
        await guest.evaluate(() => {
          const g = __FCC;
          g.player.pos.set(0, 0, 4);
          if (g.paused) g.resume();
          g.player.yaw = g.player.pitch = 0;
        });
        await guest.waitForTimeout(300);
        await guest.keyboard.down('h');
        await host.waitForFunction(() => __FCC.clowns[0].hp < 250);
        await guest.keyboard.up('h');
      }
      if (rule === 6) {
        await host.evaluate(() => __FCC.mad.death(0, 1));
        await guest.waitForFunction(() => __FCC.mad.s.giant === 1);
      }
      if (rule === 9) {
        await guest.evaluate(() => {
          const g = __FCC;
          g.player.pos.set(0, 2.5, 0);
          g.player.vel.set(0, 0, 0);
        });
        await host.evaluate(() => {
          const m = __FCC.mad;
          m.s.players[1].thrownBy = 0;
          m.s.players[1].thrownAt = m.t;
        });
        await host.waitForFunction(() => __FCC.pts === 5);
      }
      if (rule === 14) {
        await host.evaluate(() => __FCC.player.pos.set(7, 0, -13));
        await guest.waitForFunction(() => __FCC.mad.s.stage === 1 && __FCC.arenaId === 'mad3');
      }
      if (rule === 15) {
        await guest.evaluate(() => {
          __FCC.player.pos.set(5, 0, 1);
          if (__FCC.paused) __FCC.resume();
        });
        await host.waitForFunction(() => __FCC.net.mates.get(1).pos.distanceTo(__FCC.mad.walls[1].position) < 1);
        await guest.keyboard.press('j');
        await host.waitForFunction(() => __FCC.mad.s.walls[1] === 120);
      }
      if ([1, 3, 5, 8, 16].includes(rule)) {
        await host.evaluate((rule) => {
          const m = __FCC.mad;
          if (rule === 1) m.s.players[1].time = 0.01;
          if (rule === 3) m.s.fuse = 0.01;
          if (rule === 5) m.me.frags = 8;
          if ([5, 8, 16].includes(rule)) m.death(1, 0);
        }, rule);
        await guest.waitForFunction(() => __FCC.state === 'over' && __FCC.mad.winner);
      }
      console.log('room', rule, map);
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
