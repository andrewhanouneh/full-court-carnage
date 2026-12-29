const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio', '--disable-audio-output', '--enable-unsafe-swiftshader'],
  });
  try {
    for (const width of [390, 1280]) {
      const p = await browser.newPage({ viewport: { width, height: 840 }, reducedMotion: 'reduce' });
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      const mode = width === 390 ? 236 : 235;
      await p.goto((process.env.LIVE || pathToFileURL('dist/site/play/index.html').href) + '?series=' + mode);
      await p.waitForFunction(() => document.querySelector('#festival')?.open);
      await p.selectOption('#lpstage', '8');
      await p.selectOption('#lptitan', '8');
      const press = async (sel) => {
        await p.locator(sel).focus();
        await p.keyboard.press('Enter');
      };
      await press('#scrapLab summary');
      await p.selectOption('[aria-label="Starter cart"]', '1');
      await press('#scrapLab [data-controls] button:first-of-type >> nth=0');
      await press('#scrapLab [data-board] button:first-child');
      await p.selectOption('[aria-label="Cart part"]', '3');
      await press('#scrapLab [data-controls]:last-of-type button');
      assert.match(await p.locator('#scrapLab output').innerText(), /Saved here/);
      await press('#scrapLab [data-board] button:nth-child(3)');
      await p.selectOption('[aria-label="Cart part"]', '3');
      await press('#scrapLab [data-controls]:last-of-type button');
      assert.match(await p.locator('#scrapLab output').innerText(), /Over 20/);
      await press('#scrapLab [data-controls] button:nth-child(3)');
      assert(await p.locator('#festival').evaluate((d) => d.scrollWidth <= d.clientWidth + 1));
      await p.locator('#scrapLab').evaluate((e) => e.scrollIntoView({ block: 'center' }));
      if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP + '/garage' + width + '.jpg' });
      await press('#lpPlay');
      await p.waitForFunction(() => __FCC.mad?.s.planet?.crew[0]?.rig && __FCC.mad.t > 0.25);
      const kit = await p.evaluate(() => __FCC.mad.s.planet.crew[0].rig.kit);
      assert.deepEqual(kit, [0, 4, 0, 7, 1, 10, 1, 7]);
      await p.keyboard.press('k');
      await p.keyboard.press('Space');
      await p.waitForFunction(
        () => __FCC.mad.s.planet.crew[0].rig.slot === 1 && __FCC.mad.s.planet.crew[0].rig.boost > 0,
      );
      if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP + '/race' + width + '.jpg' });
      const held = new Set();
      for (let i = 0; i < 390; i++) {
        const x = await p.evaluate(() => {
          const m = __FCC.mad,
            q = m.s.planet,
            b = q.crew[0],
            p = q.pad;
          return {
            dx: p.x - b.x,
            dz: p.z - b.z,
            rev: q.limit === 4 && Math.floor(m.t / 7) % 2 ? -1 : 1,
            over: __FCC.state === 'over',
            ghost: b.ghost,
          };
        });
        if (x.over) break;
        const want = new Set();
        if (x.ghost) want.add('h');
        if (Math.hypot(x.dx, x.dz) < 2.6) await p.keyboard.press('l');
        else {
          if (Math.abs(x.dx) > 1) want.add(x.dx * x.rev > 0 ? 'd' : 'a');
          if (Math.abs(x.dz) > 1) want.add(x.dz * x.rev > 0 ? 's' : 'w');
        }
        for (const k of held)
          if (!want.has(k)) {
            await p.keyboard.up(k);
            held.delete(k);
          }
        for (const k of want)
          if (!held.has(k)) {
            held.add(k);
            await p.keyboard.down(k);
          }
        await p.waitForTimeout(85);
      }
      assert(
        await p.evaluate(() => __FCC.state === 'over' && __FCC.mad.won && __FCC.mad.s.planet.done === 4),
      );
      assert.deepEqual(errors, []);
      console.log(width, mode, 'presets, cap, undo, boost and four-gate keyboard win passed');
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
