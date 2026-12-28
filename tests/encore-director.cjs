// Campaign regression with accelerated combat. Do not enable system playback.
const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio', '--disable-audio-output', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } }),
      errors = [];
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    const root = process.env.LIVE || pathToFileURL('dist/site/play/index.html').href;
    for (const mode of [157, 158]) {
      console.log('Loading', mode);
      await p.goto(root + '?series=' + mode);
      await p.waitForFunction(
        (n) => document.getElementById('festival')?.open && +document.getElementById('lpmode').value === n,
        mode,
      );
      await p.click('#lpPlay');
      await p.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.t > 0.2);
      const data = await p.evaluate((r) => {
        const g = __FCC,
          m = g.mad,
          a = m.apoc,
          q = a.s.why,
          p = g.player;
        g.god = true;
        g.manual = true;
        g.paused = false;
        const check = (v, k) => {
          if (!v) throw Error(r + ' ' + k);
        };
        // Accelerate combat but let real boss deaths, timers, spawns and intermissions advance.
        for (let i = 0; i < 30000 && !m.won; i++) {
          g.step(0.04);
          if (q.team < q.need && m.t > q.introAt + 5) {
            p.pos.set(q.x, 0, q.z);
            a.send(8);
          }
          for (const c of [...g.clowns]) if (!c.dead) g.damage(c, 20000, { by: 0, gun: true, gid: 0 });
          if (m.t > q.introAt + 110 || g.state !== 'play') break;
        }
        check(
          m.won && q.chapter === 12 && (!m.z || g.z.round === 13),
          'director stopped in chapter ' + q.chapter,
        );
        return [r, q.chapter + 1, m.t, g.z?.round];
      }, mode);
      console.log(data);
    }
    assert.deepEqual(errors, []);
    console.log('Natural director passed');
  } finally {
    await browser.close();
  }
})();
