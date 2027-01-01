// Isolated deterministic game-state checks and real menu navigation.
const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  { pathToFileURL } = require('node:url');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }),
      errors = [];
    p.on('pageerror', (e) => {
      console.error(e.stack?.slice(0, 500));
      errors.push(e.message);
    });
    const isolated = process.env.FCC_ISOLATED_TEST === '1';
    p.setDefaultTimeout(isolated ? 85000 : 16000);
    if (isolated) await require('./manual-client.cjs')(p);
    const root = process.env.LIVE || pathToFileURL('dist/site/play/index.html').href;
    for (const r of [65, 66, 79, 80]) {
      await p.goto(root + '?series=' + r);
      await p.waitForFunction(
        (r) => document.getElementById('festival')?.open && +document.getElementById('lpmode').value === r,
        r,
      );
      await p.click('#lpPlay');
      await p.waitForFunction((r) => __FCC.state === 'play' && __FCC.mad?.apoc?.mode === r, r);
      // Advance the original simulation for 200 ms in a software-rendered
      // test. Each scene below is still drawn and checked on the real WebGL
      // context. Keep the normal browser clock outside the test container.
      if (isolated)
        await p.evaluate(() => {
          for (let step = 0; step < 12; step++) __FCC.step(1 / 60);
          __FCC.render();
        });
      await p.waitForFunction(() => window.__FCC?.mad?.t > 0.15);
      const images = await p.evaluate((r) => {
        const g = __FCC,
          m = g.mad,
          a = m.apoc,
          s = a.s,
          q = s.why,
          u = m.s.players[0],
          p = g.player,
          shots = {};
        g.god = true;
        g.manual = true;
        g.paused = false;
        function expect(c, n) {
          if (!c) throw Error(n);
        }
        function frame(name, x, y, z, X, Y, Z) {
          g.vm.root.visible = false;
          g.cam.position.set(x, y, z);
          g.cam.lookAt(X, Y, Z);
          g.cam.fov = 60;
          g.cam.updateProjectionMatrix();
          g.render();
          expect(!g.r.getContext().getError(), 'WebGL');
          shots[name] = g.canvas.toDataURL('image/jpeg', 0.93).split(',')[1];
        }
        function use(x, z) {
          m.s.t += 1;
          p.pos.set(x, 0, z);
          a.wrongAction(0, 0);
        }
        if (r === 65 || r === 66) {
          expect(a.cityLots.length === 6, 'shops');
          frame('district' + r, 5, 7, 16, -10, 2, 0);
          for (const [i, [x, z]] of [
            [-5, -9],
            [5, -9],
            [-5, 9],
            [5, 9],
          ].entries()) {
            use(x, z);
            a.wrongTick(0.03);
            expect(q.car === i && s.seats.includes(0), 'ride ' + i);
            use(x, z);
            expect(!s.seats.length, 'exit');
          }
          a.smash(2, 120);
          expect(q.lost.includes(2), 'collapse');
          use(-13, 0);
          expect(!q.lost.includes(2), 'rebuild');
          u.cash = 300;
          use(-13, -14);
          use(13, -14);
          use(13, 0);
          expect(q.owned.length === 3, 'deeds');
          use(0, 18);
          expect(m.winner.includes('tycoon'), 'train');
        } else if (r === 79) {
          for (let n = 1; n <= 10; n++) {
            a.wrongRound(n);
            a.wrongTick(0.02);
            if (n % 2) {
              if (n === 3) use(6, 8);
              else use(q.x, q.z);
              expect(q.choice > 0, 'branch');
            }
          }
          expect(q.route.join() === '0,1,4,2,3' && q.help === 4, 'route ' + q.route);
          expect(s.boss === 29, 'moon');
          Object.assign(g.z, { wait: 4, left: 0, round: 10 });
          a.wrongTick(0.02);
          expect(q.extract, 'extract');
          use(0, 12);
          expect(m.winner.includes('survivors'), 'ending');
        } else {
          for (let i = 0; i < 6; i++) {
            m.s.t += 9;
            a.wrongTick(0.01);
            const c = g.boss;
            expect(c?.variant === 224 + i, 'spawn ' + i + ' ' + c?.variant);
            c.rise = 0;
            c.yv = 0;
            c.pos.set(0, 0, -5);
            // Let the previous defeat flash decay in the manual simulation.
            g.fx.clear();
            for (let n = 0; n < 40; n++) g.fx.update(0.04);
            c.lgModel.tick(i + 3, 0.45, 2);
            a.sceneTick(0.01);
            frame('titan' + i, 1, 2, 0.3, 0, 1.6, -5);
            for (const hp of [1, 0.5, 0.2]) {
              c.hp = c.max * hp;
              s.attack = 0;
              a.mobTick(0.01);
              a.sceneTick(0.01);
            }
            expect(s.phase === 2, 'phase');

            g.killClown(c, { by: 0 });
            g.clearClowns();
            s.alerts = [];
          }
          a.wrongTick(0.01);
          expect(m.winner.includes('Planet'), 'raid finish');
        }
        return shots;
      }, r);
      if (process.env.SNAP)
        for (const [key, val] of Object.entries(images))
          fs.writeFileSync(process.env.SNAP + '/' + key + '.jpg', Buffer.from(val, 'base64'));
      console.log('Passed', r);
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await p.goto(new URL('../index.html#whyworld', root).href, { waitUntil: 'domcontentloaded' });
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
    assert.equal(await p.locator('#tourSelect option').count(), 332);
    await p.fill('#shared', 'WHY' + '0'.repeat(46));
    await p.click('#imports button');
    await p.waitForFunction(() => document.getElementById('response')?.textContent.includes('loaded'));
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
