const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1200, height: 760 } });
    const errors = [];
    p.on('pageerror', (e) => {
      if (errors.length < 3) console.log(e.stack);
      errors.push(e.message);
    });
    p.on('console', (m) => {
      if (m.type() === 'error') {
        if (!errors.length) console.log(m.text().slice(0, 500));
        errors.push(m.text());
      }
    });
    p.setDefaultTimeout(9000);
    await p.goto(process.env.LIVE || pathToFileURL(process.argv[2] || 'dist/index.html').href);
    await p.waitForFunction(() => window.__FCC?.state === 'menu');
    const snap = async (n) => {
      if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP + '/' + n + '.jpg' });
    };
    await p.click('#mdOpen');
    await p.selectOption('#mdRule', '17');
    await p.selectOption('#mdArena', '3');
    await snap('choose');
    await p.click('#mdLaunch');
    await p.waitForFunction(() => __FCC.state === 'play' && __FCC.mad);
    await p.evaluate(() => {
      const g = __FCC;
      g.god = true;
      g.manual = true;
      g.paused = false;
      g.eggQ = [];
      for (let i = 0; i < 110; i++) g.step(0.04);
      g.render();
    });
    await snap('boss');
    console.log(await p.evaluate(() => [__FCC.arenaId, __FCC.mad.rule, __FCC.z.round, __FCC.boss?.d.name]));
    assert(await p.evaluate(() => __FCC.boss?.variant === 100));
    for (let map = 0; map < 12; map++) {
      await p.evaluate((map) => {
        const g = __FCC,
          m = g.mad;
        m.s.map = map;
        m.setupMap();
        g.step(0.03);
        g.render();
        if (g.r.getContext().getError()) throw Error('WebGL ' + map);
      }, map);
      if ([0, 5, 9, 10].includes(map)) await snap('venue' + map);
    }
    console.log('12 arenas');
    await p.evaluate(() => {
      const g = __FCC,
        m = g.mad;
      for (let i = 0; i < 20; i++) {
        m.roll(i);
        g.step(0.05);
      }
      for (let i = 0; i < 25; i++) m.gain(i);
      for (let i = 0; i < 14; i++) {
        m.cool = 0;
        m.me.ready = 0;
        m.me.legend = m.me.nuke = true;
        m.me.corpses = 1;
        m.shoot(0, i);
        g.step(0.03);
      }
      for (let i = 0; i < 12; i++) {
        m.index = i - m.map + 12;
        const c = g.spawn('grunt', g.player.pos.clone().set(3, 0, -5));
        c.next = 0;
        g.step(0.03);
      }
      g.render();
    });
    console.log('events, powers, bonus weapons and zombie variants');
    await p.evaluate(() => {
      const g = __FCC,
        m = g.mad;
      g.clearClowns();
      g.boss = null;
      g.z.wait = 99;
      for (let i = 0; i < 8; i++) {
        g.z.round = i + 1;
        const b = (g.boss = g.spawn('boss', g.player.pos.clone().set(0, 0, -10)));
        if (b.variant !== 100 + i) throw Error('boss ' + i);
        for (const f of [1, 0.6, 0.24]) {
          b.hp = b.max * f;
          m.attackAt = 0;
          m.enemies(0.03);
        }
        g.killClown(b, {});
        g.clearClowns();
      }
      if (m.stats.cups.length < 8) throw Error('trophies');
      g.gameOver(true);
    });
    await p.evaluate(() => {
      __FCC.manual = false;
      __FCC.toMenu();
    });
    await p.click('#mdOpen');
    await p.click('#festival summary');
    await p.locator('#mdCase').scrollIntoViewIfNeeded();
    if (process.env.SNAP) await p.locator('#mdCase').screenshot({ path: process.env.SNAP + '/cabinet.jpg' });
    assert(await p.evaluate(() => __FCC.prog.owns('outfit_commissioner') && __FCC.prog.owns('gun_tour')));
    assert.deepEqual(errors.slice(0, 2), []);
    console.log('boss phases, trophies and results');
  } finally {
    await browser.close();
  }
})();
