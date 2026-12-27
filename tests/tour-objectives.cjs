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
    for (const rule of [14, 15, 17, 19, 21, 13]) {
      const result = await p.evaluate(async (rule) => {
        const g = __FCC;
        g.manual = true;
        g.newMatch('zombies', null, { rule, map: 6, boss: 0, rate: 0, weapon: 3 });
        while (g.state === 'load') await new Promise((ok) => setTimeout(ok, 20));
        const m = g.mad,
          s = m.s;
        g.god = true;
        g.paused = false;
        g.eggQ = [];
        const step = () => {
          if (g.state === 'play') g.step(0.05);
        };
        if (rule === 14) {
          for (let i = 0; i < 3; i++) {
            g.player.pos.set(7, 0, -13);
            step();
          }
          if (s.stage !== 3 || s.map !== 8) throw Error('beacons');
          g.player.pos.set(0, 0, -14);
          step();
        }
        if (rule === 19) {
          for (let i = 0; i < 1100 && g.state === 'play'; i++) {
            g.player.pos.copy(m.goal.position);
            g.z.wait = 99;
            step();
          }
        }
        if ([15, 17, 21].includes(rule)) {
          for (let j = 0; j < 12 && g.state === 'play'; j++) {
            g.z.wait = 0.01;
            step();
            if (g.state !== 'play') break;
            for (let k = 0; k < 40 && (g.z.toSpawn > 0 || g.clowns.length); k++) {
              g.spawnT = 0.01;
              step();
              for (const c of [...g.clowns]) {
                c.rise = 0;
                if (c.variant === 100) {
                  g.damage(c, 99999, { gun: true });
                  if (c.dead) throw Error('ref immune');
                  g.scored(2, 'SLAM DUNK', 20);
                } else g.killClown(c, {});
              }
            }
            step();
            step();
          }
        }
        if (rule === 13) {
          g.player.pos.set(-8.4, 0, -11);
          g.input.edge.add('change');
          step();
          if (!s.open) throw Error('door');
          g.player.pos.set(-9, 0, -15);
          step();
          if (!s.secret || g.boss?.variant !== 108) throw Error('secret');
          g.z.round = 5;
          g.player.pos.set(0, 0, -14);
          step();
        }
        return [g.state, g.z.round, m.winner, s.map];
      }, rule);
      console.log(rule, result);
      assert.equal(result[0], 'over');
      if (rule === 17) assert.equal(result[1], 8);
      if (rule === 21) assert.equal(result[1], 10);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
