const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const errors = [];
    for (const width of [390, 1280]) {
      const p = await browser.newPage({ viewport: { width, height: 820 }, reducedMotion: 'reduce' });
      p.setDefaultTimeout(process.env.FCC_ISOLATED_TEST==='1'?105000:18000);
      p.on('pageerror', (e) => {
        errors.push(e.message);
        console.error(e.stack?.slice(0, 340));
      });
      const url = process.env.LIVE
        ? new URL('../', process.env.LIVE).href
        : pathToFileURL('dist/site/index.html').href;
      await p.goto(url, { waitUntil: 'domcontentloaded' });
      await p.locator('a[href="#whyworld"]').last().click();
      await p.locator('#whyworld').scrollIntoViewIfNeeded();
      assert.equal(await p.locator('#tourSelect option').count(), 332);
      // Exercise all routes in-page, including grouped options, then use
      // the native selector and keyboard for each actual trip into the game.
      const entries = await p.evaluate(() => {
        const list = document.getElementById('tourSelect');
        return Array.from(list.options, (option) => {
          list.value = option.value;
          list.dispatchEvent(new Event('input', { bubbles: true }));
          list.dispatchEvent(new Event('change', { bubbles: true }));
          return [
            Number(option.value),
            new URL(document.getElementById('enter').href).searchParams.get('series'),
            document.getElementById('assignment').textContent.trim(),
          ];
        });
      });
      assert.deepEqual(
        entries.map(([id]) => id).sort((a, b) => a - b),
        Array.from({ length: 332 }, (_, i) => 17 + i),
      );
      for (const [id, route, task] of entries) {
        assert.equal(route, String(id));
        assert(task && !task.includes('undefined'), 'Missing instructions for event ' + id);
      }
      await p.selectOption('#tourSelect', width === 390 ? '64' : '17');
      await p.evaluate(() => document.getElementById('whyworld').scrollIntoView());
      if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP + '/web' + width + '.jpg' });
      await p.focus('#enter');
      await p.keyboard.press('Enter');
      await p.waitForFunction(() => document.getElementById('festival')?.open);
      assert.equal(await p.inputValue('#lpmode'), width === 390 ? '64' : '17');
      assert(
        await p.evaluate(() => {
          const d = document.getElementById('festival');
          return d.scrollWidth <= d.clientWidth + 1;
        }),
      );
      if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP + '/choice' + width + '.jpg' });
      await p.click('#lpPlay');
      await p.waitForFunction(() => __FCC.mad?.apoc?.t > 0.15);
      await p.evaluate(() => {
        const g = __FCC;
        g.god = true;
        g.paused = false;
        if (g.z) g.z.wait = 500;
        g.pause();
      });
      await p.click('#snapOpen');
      await p.click('#subject');
      await p.click('#pose');
      assert(await p.evaluate(() => document.querySelector('#snapshot canvas').toDataURL().length > 6000));
      await p.click('#closeShot');
      const v = await p.evaluate(() => {
        const g = __FCC,
          m = g.mad,
          a = m.apoc,
          p = g.player,
          q = a.s.why;
        g.manual = true;
        g.state = 'play';
        g.paused = false;
        for (const k of [19, 21, 29]) {
          const j = k - 18;
          p.pos.set(j >= 6 ? 7 : -7, 0, -15 + 6 * (j % 6));
          m.s.t += 2;
          a.send(8);
          if (q.task !== k) throw Error('entry ' + k);
          for (let i = 0; i < 6; i++) {
            p.pos.set(q.x, 0, q.z);
            m.s.t++;
            a.tick(0.05);
          }
          if (!q.done.includes(k)) throw Error('job ' + k);
        }
        if (g.boss?.variant !== 223) throw Error('board ' + g.boss?.variant);
        g.killClown(g.boss, { by: 0 });
        p.pos.set(0, 0, 0);
        a.tick(0.04);
        return [q.done.length, g.state, m.winner];
      });
      assert.equal(v[0], 3);
      assert.equal(v[1], 'over');
      assert.match(v[2], /Wrong milk/);
      console.log(width, v);
      await p.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
