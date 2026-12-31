// Disposable Linux container only. No system profile, devices, shared storage or sign-in.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');
assert(process.platform === 'linux' && fs.existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
const url = process.env.LIVE || pathToFileURL(process.argv[2] || 'dist/site/play/index.html').href;
async function run() {
  const { cityFile, civilization } = await import('../src/disasterSave.js');
  const { machinePlans } = await import('../src/rigLinks.js');
  const { writePassport } = await import('../src/passport.js');
  const big = machinePlans.find((r) => r[1].kit.length === 48)[1];
  const wing = {
    kit: [15, 4, 32],
    pose: [
      [95, 0, 106, 0],
      [170, 0, 106, -90],
      [244, 0, 106, 180],
    ],
    links: [
      [-1, 3],
      [0, 1],
      [1, 2],
    ],
    frame: [110, 160, 2],
  };
  const init = {
    'why-cart-v1': JSON.stringify(wing),
    [cityFile(0)]: JSON.stringify(civilization({ wins: 12, records: [4, 1, 2] })),
  };
  const file = writePassport(
    {
      getItem: (k) =>
        k === cityFile(0)
          ? JSON.stringify(civilization({ wins: 437, records: [7, 3, 5] }))
          : k === 'why-cart-v1'
            ? JSON.stringify(big)
            : null,
    },
    0,
  );
  const b = await chromium.launch({
    args: ['--mute-audio', '--disable-audio-output', '--disable-audio-input'],
  });
  try {
    for (const width of [390, 1280]) {
      const mobile = width === 390,
        es = mobile;
      const p = await b.newPage({
        viewport: { width, height: 840 },
        hasTouch: mobile,
        reducedMotion: 'reduce',
      });
      const errors = [];
      p.setDefaultTimeout(40000);
      p.on('pageerror', (e) => {
        console.log(e.stack?.slice(0, 350));
        errors.push(e.message);
      });
      await p.addInitScript(
        (init) => {
          for (const [k, v] of Object.entries(init)) localStorage.setItem(k, v);
        },
        { ...init, 'why-disaster-guide': es ? 'es' : 'en' },
      );
      await p.goto(url + '?series=' + (es ? 255 : 254));
      await p.waitForFunction(() => document.querySelector('#festival')?.open);
      const press = async (s) => {
        const l = p.locator(s);
        await l.scrollIntoViewIfNeeded();
        if (mobile) await l.tap();
        else {
          await l.focus();
          await p.keyboard.press('Enter');
        }
      };
      const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('why-cart-v1')));
      const wins = () => p.evaluate(() => JSON.parse(localStorage.getItem('why-everything-v1-0')).wins);
      const open = async (s) => {
        const parent = await p.locator(s).evaluate((e) => {
          for (let u = e.parentElement; u; u = u.parentElement) if (u.tagName === 'DETAILS') u.open = true;
          return e.open;
        });
        if (!parent) await press(s + ' > summary');
      };
      const snap = async (s, id) => {
        if (!process.env.SNAP) return;
        await p.locator(s).evaluate((e) => e.scrollIntoView({ block: 'center' }));
        await p.screenshot({ path: process.env.SNAP + '/' + id + width + '.jpg', quality: 85 });
      };
      const fits = async () =>
        assert(
          await p.locator('#festival').evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
          'menu overflow at ' + width,
        );
      await open('#scrapLab');
      const buttons = '#scrapLab [data-pad] button';
      const first = buttons + ':first-of-type';
      const control = (n) => '#scrapLab [data-branch-tools] button:nth-of-type(' + n + ')';
      const change = (n) => '#scrapLab [data-duplicate] button:nth-of-type(' + n + ')';
      assert.equal(await p.locator(buttons).count(), 3);
      assert.equal(await p.locator(control(1)).textContent(), es ? 'Vista · Arriba' : 'View · Top');
      await press(change(1));
      assert.equal((await read()).kit.length, 6);
      await press(control(2));
      await press(control(3));
      await press(control(3));
      await p.focus(first);
      await p.keyboard.press('ArrowUp');
      assert.deepEqual(
        (await read()).pose.map((p) => p[1]),
        [25, 25, 25, 0, 0, 0],
      );
      await press(control(1));
      await p.focus(first);
      await p.keyboard.press('Shift+ArrowUp');
      assert.deepEqual(
        (await read()).pose.map((p) => p[2]),
        [107, 107, 107, 106, 106, 106],
      );
      await press(control(1));
      await press(change(2));
      assert.equal((await read()).kit.length, 9);
      await press(change(3));
      assert.equal((await read()).pose[6][3], 90);
      await fits();
      await snap('#scrapLab [data-pad]', 'editor');
      console.log('garage mirror, stack, turn, group move, cm nudge', width);
      await open('#edFiles');
      const download = p.waitForEvent('download');
      await press('#edPack');
      const got = await download;
      assert.equal(got.suggestedFilename(), 'Whymania-city-1.json');
      const saved = JSON.parse(fs.readFileSync(await got.path(), 'utf8'));
      assert.equal(saved.city.wins, 12);
      assert.deepEqual(saved.garage[0], await read());
      const upload = async (text) =>
        p.setInputFiles('#edSaveFile', {
          name: 'trip.json',
          mimeType: 'application/json',
          buffer: Buffer.from(text),
        });
      await upload('{"not-a-city":1}');
      await p.waitForFunction(() => document.getElementById('edSaveStatus').textContent);
      assert(await p.isHidden('#edInstall'));
      assert.equal(await wins(), 12);
      await upload(file);
      await p.waitForSelector('#edInstall');
      assert(!(await p.isChecked('#edInclude input')));
      await snap('#edSaveStatus', 'restore');
      await press('#edInstall');
      assert.equal(await wins(), 437);
      assert.equal((await read()).kit.length, 9);
      await press('#edUndo');
      assert.equal(await wins(), 12);
      await upload(file);
      await p.check('#edInclude input');
      await press('#edInstall');
      assert.equal((await read()).kit.length, 48);
      assert.equal(await p.locator(buttons).count(), 48);
      await fits();
      const index = '#scrapLab [data-mount]';
      assert.equal(await p.locator(index + ' option').count(), 48);
      await p.selectOption(index, '47');
      assert.equal(await p.getAttribute(buttons + ':last-of-type', 'aria-pressed'), 'true');
      await p.selectOption(index, '0');
      await press(control(1));
      await snap('#scrapLab [data-pad]', 'heavy');
      await press('#edUndo');
      assert.equal(await wins(), 12);
      assert.equal((await read()).kit.length, 9);
      assert.deepEqual(errors, []);
      console.log('PASS stored export, preview, city-only, replace garage, restore', width);
      await p.close();
    }
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
