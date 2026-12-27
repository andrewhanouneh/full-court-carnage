// After npm run build, run with Chrome and playwright-core on the Node module path.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1100, height: 700 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await p.goto(pathToFileURL(process.argv[2] || 'dist/full-court-carnage.html').href);
    await p.waitForFunction(() => window.__FCC?.state === 'menu');
    await p.locator('#bPlay').click();
    await p.locator('#bAskN').click();
    await p.waitForFunction(() => __FCC.state === 'play');
    await p.evaluate(() => {
      const g = __FCC;
      g.spawnT = 999;
      g.god = true;
      g.clearClowns();
    });
    assert.equal(await p.evaluate(() => __FCC.gun), 7);
    for (const [i, key] of Array.from('890zxbnm').entries()) {
      await p.keyboard.press(key);
      await p.waitForFunction((i) => __FCC.gun === i, i + 7, { timeout: 5000 });
    }
    await p.mouse.wheel(0, 100);
    await p.waitForFunction(() => __FCC.gun === 0);
    const results = await p.evaluate(() => {
      const g = __FCC,
        passed = [];
      function check(ok, msg) {
        if (!ok) throw Error(msg);
        passed.push(msg);
      }
      function reset() {
        g.clearAll();
        g.player.pos.set(0, 0, 6);
        g.player.vel.set(0, 0, 0);
        g.player.pitch = g.player.yaw = 0;
        g.placeCam(0.02);
        g.holding = false;
        g.fcd = 0;
        g.modT = 100;
      }
      function fire(i) {
        g.selectGun(i, true);
        g.fireGun();
      }
      function spawn(x, z) {
        const c = g.spawn('grunt', g.player.pos.clone());
        c.pos.x += x;
        c.pos.z -= z;
        c.rise = 0;
        c.hp = 100;
        c.c.root.updateMatrixWorld(true);
        return c;
      }
      function advance(n) {
        for (let i = 0; i < n; i++) g.updateChaos(1 / 60);
      }
      reset();
      fire(7);
      const shot = g.shots.at(-1);
      for (let i = 0; i < 180 && g.shots.includes(shot); i++) g.updateShots(1 / 60);
      check(shot.banks === 3 && shot.r > 4 && !g.shots.includes(shot), 'two banks then explosion');
      reset();
      const pair = [spawn(0, 2.8), spawn(1.1, 2.8)];
      fire(8);
      check(
        pair.every((c) => c.sack?.visible && c.wrapped > 0),
        'net wraps two',
      );
      function pie(pos) {
        const m = g.mkShot('pie');
        m.position.copy(pos);
        g.scene.add(m);
        const s = { m, v: pos.clone(), life: 2, kind: 'pie', dmg: 20 };
        g.shots.push(s);
        return s;
      }
      const incoming = pie(pair[0].pos.clone().setY(1));
      fire(9);
      check(
        incoming.mine && pair.every((c) => c.airMail > 0 && c.yv > 0 && !c.sack.visible),
        'board launches group and returns pie',
      );
      reset();
      const lane = spawn(0, 9),
        safe = spawn(5, 9);
      fire(10);
      advance(40);
      check(lane.dead && safe.hp === 100, 'bus hits only its lane');
      reset();
      const close = spawn(0, 3),
        far = spawn(0, 10);
      fire(11);
      check(close.trip > 0 && !far.trip && g.player.vel.x !== 0, 'crossover trips nearby clowns');
      reset();
      const foul = spawn(0, 6);
      fire(12);
      advance(30);
      check(foul.yv === 20 && foul.airMail > 0, 'referee ejects offender');
      reset();
      fire(13);
      const tossed = g.streakObjs.find((o) => o.special === 'clock');
      fire(9);
      const startZ = tossed.m.position.z;
      advance(6);
      check(tossed.m.position.z < startZ - 2, 'backboard volleys a live bomb');
      advance(166);
      const bomb = g.streakObjs.find((o) => o.special === 'clock');
      const victim = spawn(0, 1);
      victim.pos.copy(bomb.m.position).setY(0);
      check(!victim.dead, 'bomb waits for buzzer');
      advance(12);
      check(victim.dead && !g.streakObjs.includes(bomb), 'timed blast');
      reset();
      fire(14);
      advance(31);
      const helper = g.streakObjs.find((o) => o.special === 'inflatable');
      const block = pie(helper.m.position.clone().setY(1.75));
      advance(1);
      check(!g.shots.includes(block), 'teammate blocks pie');
      advance(460);
      check(!helper.m.parent, 'screen expires');
      g.scored(2, 'TEST', 1, false);
      check(
        g.ammo.slice(10).every((a) => a === 1),
        'basket refills all five specials',
      );
      reset();
      fire(10);
      const bus = g.streakObjs[0].m;
      reset();
      check(!bus.parent, 'quarter cleanup');
      return passed;
    });
    console.log(results);
    await p.evaluate(() => {
      __FCC.toMenu();
      __FCC.newMatch('zombies');
    });
    await p.waitForFunction(() => __FCC.state === 'play' && __FCC.mode === 'zombies');
    assert.deepEqual(await p.evaluate(() => __FCC.owned.slice(7)), Array(8).fill(true));
    for (const [i, key] of Array.from('890zxbnm').entries()) {
      await p.keyboard.press(key);
      await p.waitForFunction((i) => __FCC.gun === i, i + 7, { timeout: 5000 });
    }
    assert.deepEqual(errors, []);
    console.log('Keys, wheel, all eight Zombies slots and browser errors checked');
  } finally {
    await browser.close();
  }
})();
