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
    for (const r of [181, 191, 193, 194, 196, 201, 203]) {
      await p.goto(root + '?series=' + r);
      await p.waitForFunction(() => document.getElementById('festival')?.open);
      await p.click('#lpPlay');
      await p.waitForFunction(() => __FCC.mad?.t > 0.2);
      await p.evaluate((r) => {
        const g = __FCC,
          m = g.mad,
          a = m.apoc,
          q = a.s.why,
          u = m.me,
          b = g.player;
        g.god = true;
        g.manual = true;
        const must = (v, k) => {
          if (!v) throw Error(k);
        };
        if (r === 181) {
          const store = a.stores[0];
          const origin = store.position.clone().setY(1);
          a.comicFire(0, 1, origin, origin.clone().set(1, 0, 0), 8, []);
          must(Object.keys(q.shattered).length, 'breakable shelf');
          return;
        }
        if (q.chief === 3) {
          if (!g.boss) g.spawnBoss();
          for (let i = 0; i < 3; i++) a.claim(0);
          must(m.winner?.startsWith('Nap time'), 'nap');
          return;
        }
        if (q.chief === 2) {
          for (let i = 0; i < 15; i++) {
            m.s.t += 0.2;
            b.pos.x = i * 0.21;
            a.complaintTick(0.02);
          }
        }
        a.s.attack = 0;
        a.comicEnemy({ hp: 20, max: 100 }, 0, b, true, 1);
        a.complaintTick(0.01);
        if (q.chief === 2) {
          must(u.rewind?.frames.length > 4, 'time');
          m.s.t += 1.3;
          a.complaintTick(0.02);
          must(b.pos.x < 1, 'rewind');
          return;
        }
        must(a.challengeBox?.isConnected, 'prompt');
        for (let i = 0; i < u.exam.answer; i++) a.action(0, { key: 15, arm: 0, rank: 0 });
        a.complaintUse(0);
        must(!u.exam, 'release');
      }, r);
      console.log('Appeal', r);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
