// Exercise the built game using isolated Chrome, controlled clocks and synthetic inputs.
const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  { pathToFileURL } = require('node:url');
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--disable-background-timer-throttling'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1100, height: 720 } }),
      errors = [];
    p.setDefaultTimeout(16000);
    p.on('pageerror', (e) => {
      console.error(e.stack?.slice(0, 420));
      errors.push(e.message);
    });
    await p.goto(process.env.LIVE || pathToFileURL(process.argv[2] || 'dist/index.html').href);
    await p.waitForFunction(() => window.__FCC?.state === 'menu');
    await p.click('#leagueOpen');
    if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP + '/league.jpg' });
    await p.selectOption('#lpmode', '0');
    await p.click('#lpPlay');
    await p.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.t > 0.1);
    await p.evaluate(() => {
      const g = __FCC;
      g.god = true;
      g.manual = true;
      g.paused = false;
      g.z.wait = 90;
      g.r.setPixelRatio(1);
      g.r.setSize(640, 400, false);
      g.comp.setPixelRatio(1);
      g.comp.setSize(640, 400);
      g.cam.aspect = 1.6;
    });
    for (let i = 0; i < 15; i++) {
      const output = await p.evaluate((i) => {
        const g = __FCC,
          m = g.mad,
          a = m.apoc,
          s = a.s,
          p = g.player;
        const check = (ok, label) => {
          if (!ok) throw Error(label + ' ' + i);
        };
        if (i < 12) {
          if (i > 0) m.round(i + 1);
          check(s.chapter === i, 'chapter');
        } else {
          s.place = [4, 7, 9][i - 12];
          m.setupMap();
        }
        p.pos.set(0, 0, 6);
        p.hp = 100;
        p.yaw = p.pitch = 0;
        if (!s.broken.includes(0)) {
          a.sabotage(0, 130);
          check(s.broken.includes(0), 'support');
          s.broken = [];
          s.pillars = {};
        }
        const c = g.spawn('boss', p.pos.clone().set(0, 0, -5));
        g.boss = c;
        c.rise = 0;
        c.yv = 0;
        check(c.variant === 200 + s.boss, 'boss');
        m.s.t += 5;
        a.mobTick(0.01);
        check(s.alerts.length, 'attack');
        g.fx.clear();
        g.step(0.02);
        g.cam.position.set(0, 2.3, 3);
        g.cam.lookAt(0, 2, -5);
        g.cam.fov = 55;
        g.cam.updateProjectionMatrix();
        g.vm.root.visible = false;
        g.render();
        check(!g.r.getContext().getError(), 'webgl');
        const img = g.canvas.toDataURL('image/jpeg', 0.84);
        c.hp = c.max * 0.22;
        a.mobTick(0.03);
        check(s.phase === 2, 'phase');
        g.killClown(c, { by: 0 });
        const mob = g.spawn('walker', p.pos.clone().set(0, 0, -4));
        mob.rise = 0;
        mob.hp = mob.max = 10000;
        for (let j = 0; j < 20; j++) {
          m.s.t += 3;
          a.arm = j;
          a.send(11);
          a.mobTick(0.016);
          a.sceneTick(0.016);
        }
        g.clearClowns();
        return [s.place, s.boss, img];
      }, i);
      console.log('world, raid', output.slice(0, 2));
      if (process.env.SNAP)
        require('fs').writeFileSync(
          process.env.SNAP + '/raid' + i + '.jpg',
          Buffer.from(output[2].split(',')[1], 'base64'),
        );
    }
    const summary = await p.evaluate(() => {
      const g = __FCC,
        m = g.mad,
        a = m.apoc,
        s = a.s;
      m.s.t += 4;
      a.me.cash = 900;
      for (const key of [0, 0, 1, 2, 3, 4, 5, 6]) {
        m.s.t++;
        a.send(key);
      }
      if (a.me.fused == null || !s.objects.some((o) => o.kind === 'turret')) throw Error('building');
      g.player.pos.copy(a.rescue.position);
      m.s.t++;
      a.send(7);
      if (!s.found) throw Error('rescue');
      g.z.round = 12;
      g.z.wait = 6;
      g.z.left = 0;
      a.tick(0.01);
      return [g.state, g.save.league.cups.length, m.winner];
    });
    console.log('campaign', summary);
    await p.waitForFunction(
      () => document.querySelector('#ovXp canvas')?.getContext('2d').getImageData(0, 0, 1, 1).data[3] === 255,
    );
    assert.equal(summary[0], 'over');
    assert.equal(summary[1], 12);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
