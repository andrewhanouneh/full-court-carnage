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
    const snap = async (name) => {
      if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP + '/' + name + '.jpg' });
    };
    await p.evaluate(() => {
      const g = __FCC;
      g.manual = true;
      g.paused = false;
      g.spawnT = 999;
      g.god = true;
      g.modT = 999;
      g.clearClowns();
      g.render();
    });
    await p.locator('#tvName').waitFor({ timeout: 3000 });
    await snap('intro');
    const result = await p.evaluate(() => {
      const g = __FCC,
        h = g.hoops[0],
        v = g.player.pos.clone();
      h.tick(0.016, 1, v.set(0.08, 2.76, -13.2));
      const touch = h.flexed;
      h.tick(0.016, 1, v.set(0, 0, 0));
      const restored = !h.flexed;
      g.spawn('grunt', v.set(3, 0, 3));
      const c = g.clowns.at(-1);
      c.rise = 0;
      g.killClown(c);
      const dolls = g.fx.dolls.length;
      for (let j = 0; j < 180; j++) g.fx.update(1 / 60, 1);
      const expired = !g.fx.dolls.length;
      g.player.pos.set(0, 0, -7);
      g.player.vel.set(0, 0, 0);
      g.player.pitch = g.player.yaw = 0;
      g.placeCam(0.02);
      g.pickup(true);
      const dunk = g.goDunk();
      for (let j = 0; j < 125 && !g.tv.playing; j++) {
        g.step(0.04);
        g.render();
      }
      return {
        touch,
        restored,
        dolls,
        expired,
        dunk,
        playing: g.tv.playing,
        frames: g.tv.frames,
        score: g.score[0],
        broken: h.broken,
      };
    });
    console.log(result, errors);
    await snap('replay');
    assert(Object.values(result).every(Boolean));
    await p.emulateMedia({ reducedMotion: 'reduce' });
    assert(
      await p.evaluate(() => {
        const g = __FCC;
        g.t += 6;
        g.render();
        g.hoops[0].tickGlass(5);
        const reset = g.tv.panel.hidden && !g.hoops[0].broken;
        g.tv.begin(g);
        return reset && !g.tv.recording;
      }),
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
