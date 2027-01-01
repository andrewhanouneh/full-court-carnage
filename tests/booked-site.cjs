// Check the built public pages without writing to a leaderboard or using a live service.
const fs = require('node:fs'),
  assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
assert(process.platform === 'linux' && fs.existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
const { chromium } = require('playwright-core');
const root =
  process.env.FCC_PUBLIC_CHECK === '1'
    ? new URL('https://whymania.com/')
    : pathToFileURL(process.argv[2] || 'dist/site/index.html');
async function snap(p, name) {
  if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP + '/program-' + name + '.jpg', quality: 91 });
}
async function review(browser, width) {
  const mini = width === 390,
    errors = [];
  const p = await browser.newPage({
    viewport: { width, height: mini ? 844 : 900 },
    reducedMotion: 'reduce',
    isMobile: mini,
    hasTouch: mini,
  });
  p.setDefaultTimeout(45000);
  await require('./manual-client.cjs')(p);
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.stack?.slice(0, 390));
  });
  if (root.protocol === 'file:') await p.route(/^https?:/, (r) => r.abort());
  const go = async (sel) => (mini ? p.tap(sel) : p.locator(sel).press('Enter'));
  const fit = async () => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  try {
    await p.goto(root.href, { waitUntil: 'domcontentloaded' });
    assert.equal(await p.locator('#tourSelect option').count(), 332);
    await p.locator('#doubleBooked').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await p.waitForFunction(() =>
      [...document.querySelectorAll('#doubleBooked img')].every((v) => v.complete && v.naturalWidth),
    );
    await fit();
    await snap(p, 'home-' + width);
    for (let i = 0; i < 2; i++) {
      if (i) await go('#langToggle');
      const selections = await p.evaluate(() =>
        Array.from({ length: 32 }, (_, index) => {
          const menu = document.getElementById('tourSelect');
          menu.value = String(317 + index);
          menu.dispatchEvent(new Event('change', { bubbles: true }));
          return [
            menu.selectedOptions[0].textContent,
            document.getElementById('assignment').textContent,
            document.getElementById('enter').href,
          ];
        }),
      );
      for (const [n, [name, hint, href]] of selections.entries()) {
        assert(name.length > 9 && hint.length > 18 && !hint.includes('undefined'));
        const q = new URL(href).searchParams;
        assert.equal(+q.get('series'), 317 + n);
        if (i) assert.equal(q.get('lang'), 'es');
      }
    }
    if (!mini) await go('#langToggle');
    await go('#dbDoors');
    await p.waitForSelector('#doors');
    assert.equal(await p.locator('.covers a').count(), 16);
    await fit();
    await snap(p, 'guide-' + width);
    for (const es of [mini, !mini]) {
      if (mini !== es) await go('#lang');
      assert.equal(await p.getAttribute('html', 'lang'), es ? 'es' : 'en');
      for (let i = 0; i < 16; i++) {
        const a = p.locator('.covers a').nth(i);
        await a.press('Enter');
        await p.waitForFunction(
          () => document.getElementById('art').complete && document.getElementById('art').naturalWidth > 0,
        );
        assert.equal(await a.getAttribute('aria-current'), 'true');
        if (i === 3 || i === 11) await snap(p, width + '-' + es + '-' + i);
        for (const z of [false, true]) {
          await go(z ? '#night' : '#duel');
          const view = await p.evaluate(() => {
            const by = (id) => document.getElementById(id);
            return [
              by('go').href,
              by('tip').textContent,
              by('name').textContent,
              by('drill').hidden,
              by('drill').href,
            ];
          });
          const mode = 317 + i * 2 + Number(z),
            q = new URL(view[0]).searchParams;
          assert.equal(+q.get('series'), mode);
          assert.equal(q.get('lang'), es ? 'es' : 'en');
          assert(view[1].length > 45 && !view[1].includes('undefined'));
          assert.equal(view[2], await a.locator('strong').textContent());
          assert.equal(view[3], ![0, 11].includes(i));
          if (!view[3]) assert.equal(new URL(view[4]).searchParams.get('last'), '1');
          await fit();
        }
      }
    }
    await p.locator('.covers a').first().press('Enter');
    await go('#drill');
    await p.waitForSelector('#festival[open].bdMenu');
    assert.equal(await p.locator('#lpmode').inputValue(), '318');
    assert(await p.isChecked('#bdLast'));
    await go('#bdHelp summary');
    assert(await p.locator('#bdHelp p').isVisible());
    assert((await p.locator('#bdHelp p').textContent()).includes('Lou'));
    await snap(p, 'help-' + width);
    assert.deepEqual(errors, []);
    console.log('PASS homepage, guide and event links', width, '32 events in each language');
  } catch (e) {
    await snap(p, 'error-' + width);
    throw e;
  } finally {
    await p.close();
  }
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const w of [390, 1440]) await review(browser, w);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});
