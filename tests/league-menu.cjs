const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const [width, height] of [
      [390, 844],
      [667, 375],
      [1280, 800],
    ]) {
      const errors = [];
      const page = await b.newPage({
        viewport: { width, height },
        hasTouch: width < 800,
        reducedMotion: 'reduce',
      });
      page.on('pageerror', (e) => errors.push(e.message));
      page.setDefaultTimeout(8000);
      await page.goto(process.env.LIVE || pathToFileURL(process.argv[2] || 'dist/index.html').href);
      await page.waitForFunction(() => window.__FCC?.state === 'menu');
      const snap = async (name) => {
        if (process.env.SNAP) await page.screenshot({ path: process.env.SNAP + '/' + name + width + '.jpg' });
      };
      await snap('menu');
      await page.focus('#leagueOpen');
      await page.keyboard.press('Enter');
      await page.selectOption('#lpmode', '1');
      await page.selectOption('#lpplace', '3');
      await page.selectOption('#lparm', '15');
      await page.selectOption('#lpride', '11');
      await page.selectOption('#lpboss', '11');
      await page.evaluate(() => (document.querySelector('#festival').scrollTop = 0));
      await snap('setup');
      assert(
        await page.evaluate(() => {
          const e = document.querySelector('#festival');
          return e.scrollWidth <= e.clientWidth + 1;
        }),
      );
      await page.click('#lpPlay');
      await page.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.t > 1);
      await page.keyboard.down('h');
      await page.waitForFunction(() => __FCC.mad.apoc.arms.visible);
      await snap('hud');
      await page.keyboard.up('h');
      assert.deepEqual(
        await page.evaluate(() => {
          const a = __FCC.mad.apoc;
          return [a.arm, a.s.place, a.s.mount, a.s.boss];
        }),
        [15, 3, 11, 11],
      );
      assert.deepEqual(errors, []);
      console.log(width, 'setup, play, bonus fire passed');
      await page.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
