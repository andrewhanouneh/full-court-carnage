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
      await page.goto(url);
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
    for (const mode of ['coop', 'zombies', 'versus']) {
      const gameMode = mode === 'coop' ? 'match' : mode;
      await host.evaluate((mode) => {
        const n = __FCC.net;
        n.setMode(mode);
        n.playing = false;
        n.start();
      }, mode);
      for (const page of [host, guest]) {
        await page.waitForFunction((mode) => __FCC.state === 'play' && __FCC.mode === mode, gameMode);
        await page.evaluate(() => {
          const g = __FCC;
          g.spawnT = 99;
          g.modT = 99;
          g.grace = 0;
          g.time = 17;
          if (g.z) g.z.wait = 100;
          g.player.vel.set(0, 0, 0);
          g.player.pos.set(3, 0, g.net.host ? 3 : 6);
          g.player.yaw = g.net.host ? Math.PI : 0;
          g.player.pitch = -0.13;
          g.placeCam(0.02);
        });
        assert.ok(
          await page.evaluate(() => __FCC.owned.slice(7).length === 8 && __FCC.owned.slice(7).every(Boolean)),
        );
      }
      await host.waitForFunction(() => Math.abs([...__FCC.net.mates.values()][0].pos.z - 6) < 0.1);
      await guest.waitForFunction(
        () => Math.abs(__FCC.net.mates.get(0).pos.z - 3) < 0.1 && Math.abs(__FCC.net.mates.get(0).pos.x - 3) < 0.1,
      );
      const fire = async (page, i) =>
        page.evaluate((i) => {
          const g = __FCC;
          g.selectGun(i, true);
          g.fcd = 0;
          g.fireGun();
        }, i);
      if (mode !== 'versus') {
        await host.evaluate(() => {
          const g = __FCC;
          g.clearClowns();
          g.player.pos.x = -5;
          const c = g.spawn('grunt', g.player.pos.clone().set(3, 0, 3));
          c.rise = 0;
          c.hp = c.max = 180;
          c.stun = 8;
          c.undead = g.mode === 'zombies';
          c.c.root.updateMatrixWorld(true);
        });
        await guest.waitForFunction(() => __FCC.clowns.length === 1);
        await fire(guest, 8);
        await guest.waitForTimeout(350);
        await host.waitForFunction(() => __FCC.clowns[0]?.wrapped > 0);
        await guest.waitForFunction(() => __FCC.clowns[0]?.sack?.visible);
        const damage = await host.evaluate(() => 180 - __FCC.clowns[0].hp);
        assert.ok(damage > 0 && damage < 20, 'guest damage applied exactly once: ' + damage);
        await guest.waitForTimeout(180);
        await fire(guest, 9);
        await host.waitForFunction(() => __FCC.clowns[0]?.airMail > 0);
        await guest.waitForFunction(() => __FCC.stats.kills >= 1);
        assert.equal(await host.evaluate(() => __FCC.stats.kills), 0);
        assert.equal(await guest.evaluate(() => __FCC.stats.kills), 1);
        assert.equal(await guest.evaluate(() => __FCC.player.hp), 100);
      } else {
        await fire(guest, 8);
        await guest.waitForTimeout(350);
        await host.waitForFunction(() => __FCC.player.snared > 0);
        const hp = await host.evaluate(() => __FCC.player.hp);
        assert.ok(hp < 100 && hp > 88);
        await guest.waitForTimeout(220);
        await fire(guest, 9);
        await host.waitForFunction((hp) => __FCC.player.hp < hp - 20, hp);
      }
      // Keep the target out of the screening lane during projectile replication checks.
      await host.evaluate(() => {
        const g = __FCC;
        g.player.pos.set(-6, 0, 3);
        g.player.vel.set(0, 0, 0);
        g.player.hp = 100;
        g.player.yaw = 0;
        g.placeCam(0.02);
      });
      await guest.waitForTimeout(520);
      await fire(host, 14);
      await guest.waitForFunction(() => __FCC.streakObjs.some((o) => o.special === 'inflatable' && o.by === 0));
      await fire(guest, 14);
      await host.waitForFunction(() => __FCC.streakObjs.filter((o) => o.special === 'inflatable').length === 2);
      await host.waitForFunction(() => [...__FCC.net.mates.values()][0].gun === 14);
      for (const [i, id] of [
        [10, 'bus'],
        [11, 'ankles'],
        [12, 'chicken'],
        [13, 'clock'],
      ]) {
        await guest.waitForTimeout(390);
        await fire(guest, i);
        await host.waitForFunction((id) => __FCC.streakObjs.some((o) => o.special === id && o.by === 1), id);
      }
      await guest.waitForTimeout(420);
      await fire(guest, 7);
      await host.waitForFunction(() => __FCC.shots.some((s) => s.gid === 'bazooka' && s.by === 1));
      console.log(mode, 'all eight weapons, both players and credit passed');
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
