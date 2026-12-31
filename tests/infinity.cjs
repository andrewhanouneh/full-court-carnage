// Campaign regression with accelerated combat. Do not enable system playback.
const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  { pathToFileURL } = require('node:url');
(async () => {
  assert(
    process.platform === 'linux' &&
      require('node:fs').existsSync('/.dockerenv') &&
      process.env.FCC_ISOLATED_TEST === '1',
  );
  const browser = await chromium.launch({
    headless: true,
    args: ['--mute-audio', '--disable-audio-output', '--disable-audio-input', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } }),
      errors = [];
    // Wait for a real frame before switching to the deterministic clock.
    // Compiling the first 3D scene in software can exceed a default page wait.
    p.setDefaultTimeout(135000);
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    const root = process.env.LIVE || pathToFileURL('dist/site/play/index.html').href;
    for (let r = +(process.env.FIRST || 213); r <= +(process.env.LAST || 253); r++) {
      await p.goto(root + '?series=' + r);
      await p.waitForFunction(
        (n) => document.querySelector('#festival')?.open && +document.querySelector('#lpmode').value === n,
        r,
      );
      const idx = r - 213;
      if (idx < 15) {
        await p.selectOption('#lpstage', String(idx + 1));
        await p.selectOption('#lptitan', String(1 + (idx % 10)));
      }
      await p.locator('#lpPlay').click();
      await p
        .waitForFunction(() => __FCC.mad?.orbit && __FCC.mad.t > 0.2)
        .catch(async (error) => {
          console.error(
            'Waiting for Infinity',
            r,
            await p.evaluate(() => [__FCC.state, __FCC.paused, __FCC.mad?.t, __FCC.mad?.apoc?.mode]),
          );
          throw error;
        });
      console.log('Opening frame', r);
      const result = await p.evaluate((r) => {
        const g = __FCC,
          m = g.mad,
          o = m.orbit,
          q = o.q,
          b = q.crew[0];
        const check = (v, s) => {
          if (!v) throw Error(r + ' ' + s);
        };
        g.manual = true;
        check(
          m.z === (r === 214 || (r > 214 && r <= 244 && !(r % 2)) || (r >= 245 && r !== 252)),
          'playlist',
        );
        if (r < 228) check(q.map === r - 213 && q.boss.id === (r - 213) % 10, 'selector');
        const step = (buttons = 0, fire = false, y = 0) => {
          if (g.state === 'play') {
            o.receive(0, { buttons, fire, y });
            m.s.t += 0.05;
            o.advance(0.05);
          }
        };
        const z0 = b.z;
        b.h = b.v = b.vz = 0;
        step(8, false, 1);
        check(b.h > 0 && b.z !== z0 && b.vz < 0, 'input');
        if (r <= 222) {
          b.shield = 0;
          o.hurt(b, 120);
          check(b.ghost, 'afterlife');
          for (let n = 0; n < 4; n++) {
            step(2, true);
            for (let i = 0; i < 20; i++) step();
          }
          check(!b.ghost, 'revive');
        }
        g.god = true;
        for (let i = 0; i < 6; i++) o.spawn();
        g.render();
        const jpg = g.canvas.toDataURL('image/jpeg', 0.91);
        if (r === 213) {
          const round = q.round;
          q.deadline = m.t;
          step();
          check(q.round === round + 1, 'buzzer');
        }
        for (let n = 0; n < 600 && g.state === 'play'; n++) {
          if (q.j === 5) {
            step(8, true);
            continue;
          }
          const home = b.load && [0, 15, 16].includes(q.j);
          b.x = home ? 0 : q.pad.x;
          b.z = home ? 0 : q.pad.z;
          b.vx = b.vz = 0;
          if (q.j === 11) Object.assign(q.npc, { x: b.x, z: b.z });
          step(9);
          for (let i = 0; i < 8; i++) step();
        }
        check(g.state === 'over' && m.won, 'ending ' + [q.j, q.done, q.round, q.boss.hp, m.winner]);
        check(JSON.parse(localStorage.getItem('why-infinity-city-v1')).wins > 0, 'city');
        return { jpg, title: m.winner };
      }, r);
      console.log('win', r, result.title);
      if (process.env.SNAP && idx < 15)
        require('fs').writeFileSync(
          process.env.SNAP + '/show' + idx + '.jpg',
          Buffer.from(result.jpg.split(',')[1], 'base64'),
        );
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
