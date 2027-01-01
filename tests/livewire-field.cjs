const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  { pathToFileURL } = require('node:url');
assert(
  process.platform === 'linux' &&
    process.env.FCC_ISOLATED_TEST === '1' &&
    require('node:fs').existsSync('/.dockerenv'),
);
const root = process.env.SNAP,
  url = process.env.GUIDE || pathToFileURL(process.argv[2] || 'dist/site/field/index.html').href;
(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--mute-audio', '--disable-audio-input', '--disable-audio-output'],
  });
  try {
    for (const w of (process.env.SIZES || '1280,390,320,768,1024').split(',').map(Number)) {
      const p = await browser.newPage({
        viewport: { width: w, height: w < 600 ? 844 : 885 },
        isMobile: w < 600,
        hasTouch: w < 600,
        reducedMotion: 'reduce',
      });
      const err = [], outbound = [], intercepted = new Set();
      p.on('pageerror', (e) => err.push(e.message));
      p.on('request', (r) => {
        if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== new URL(url).origin) outbound.push(r);
      });
      p.setDefaultTimeout(45000);
      await p.goto(url);
      const visible = async (sel) =>
        await p.locator(sel).evaluate((el) => el.scrollIntoView({ block: 'start' }));
      const check = async (what) => {
        const data = await p.evaluate(() => {
          const over = [
            ...document.querySelectorAll(
              'h1,h2,h3,.button,button,label,nav,dd,summary,input,#context,footer p',
            ),
          ].filter(
            (el) =>
              el.offsetWidth &&
              (el.scrollWidth > el.clientWidth + 2 || el.getBoundingClientRect().right > innerWidth + 2),
          );
          return [
            innerWidth,
            document.documentElement.scrollWidth,
            over.map((n) => n.tagName + ' ' + (n.textContent || n.id).slice(0, 30)),
          ];
        });
        assert.deepEqual(data, [w, w, []], what + ' ' + JSON.stringify(data));
        assert.deepEqual(err, []);
      };
      const snap = async (s) => {
        if (root && [390, 1280].includes(w))
          await p.screenshot({ path: root + '/guide-' + s + w + '.jpg', quality: 88 });
      };
      const action = async (s) => {
        await p.focus(s);
        await p.keyboard.press('Enter');
      };
      const size = async (n) => assert.equal(await p.locator('#games article').count(), n);
      await p.locator('#games article').first().waitFor();
      await check('Home');
      await snap('top');
      await p.keyboard.press('Tab');
      assert(await p.evaluate(() => document.activeElement.matches('.skip')));
      await p.keyboard.press('Enter');
      await size(9);
      await p.waitForFunction(() => document.querySelector('#games img')?.naturalWidth > 0);
      await snap('boss');
      await action('article summary');
      assert.equal(await p.locator('article details[open] li').count(), 4);
      await action('button[data-type="1"]');
      await size(17);
      await check('party');
      await action('button[data-type="2"]');
      await size(6);
      await check('z');
      await action('button[data-type="3"]');
      await size(2);
      await check('rig');
      await action('button[data-type="4"]');
      await size(34);
      const links = await p.locator('#games a').evaluateAll((els) => els.map((e) => e.href));
      assert.deepEqual(
        links,
        Array.from({ length: 63 }, (_, i) => new URL('../play/index.html?series=' + (254 + i), url).href),
      );
      // The mobile viewport intentionally defers the rest of the catalog.
      await p.evaluate(() => {
        for (const im of document.images) im.loading = 'eager';
      });
      await p.waitForFunction(() => [...document.images].every((im) => im.complete && im.naturalWidth));
      await p.evaluate(() => Promise.all([...document.images].map((im) => im.decode())));
      await p.fill('#query', 'DUCK');
      await size(1);
      await p.fill('#query', 'no such name');
      await size(0);
      await action('#games button');
      await size(34);
      await p.fill('#query', 'Zombie road');
      await size(1);
      await p.fill('#query', '316');
      await size(1);
      await action('button[data-type="0"]');
      await action('aside summary');
      await check('friends');
      await action('#toggle');
      await check('es');
      await p.fill('#query', 'pato');
      await size(1);
      await action('button[data-type="2"]');
      await check('es-campaigns');
      for (const index of [2, 1, 0]) {
        await action('button[data-input="' + index + '"]');
        await check('keys');
        assert.equal(await p.locator('#keys dt').count(), 11);
      }
      await action('.shortcuts summary');
      assert.equal(await p.locator('#moves dd').count(), 15);
      const read = () => p.locator('#loadout select').evaluateAll((c) => c.map((s) => s.value));
      const a = await read();
      await action('#shuffle');
      const b = await read();
      assert(b.every((v, i) => v !== a[i]));
      await action('#toggle');
      assert.deepEqual(await read(), b);
      for (let i = 0; i < 12; i++) {
        await p.selectOption('#planets', String(i));
        await p.locator('#land').evaluate((img) => img.decode());
        assert((await p.innerText('#hazard')).length > 12);
      }
      await visible('#gear');
      await snap('gear');
      await visible('#controls');
      await snap('controls');
      await visible('.after');
      await snap('after');
      await check('end');
      await action('#toggle');
      assert.equal(await p.getAttribute('html', 'lang'), 'es');
      await visible('#crew');
      for (const game of ['225', '226', '239', '240']) {
        await p.selectOption('#draftGame', game);
        assert(await p.isDisabled('#draftOrder'));
        assert.match(await p.innerText('#draftHint'), +game < 239 ? /cuerda/ : /doble/);
        assert((await p.getAttribute('#startDraft', 'href')).includes('?series=' + game + '&bench=practice'));
      }
      await p.selectOption('#draftGame', '258');
      assert(await p.isDisabled('#draftOrder'));
      await p.selectOption('#draftGame', '255');
      await p.selectOption('#draftN', '7');
      await p.selectOption('#draftLevel', '2');
      await p.selectOption('#draftOrder', 'rally');
      assert.equal(
        await p.locator('#startDraft').getAttribute('href'),
        '../play/index.html?series=255&bench=practice&team=8&level=2&order=rally',
      );
      await check('lineup');
      await snap('draft');
      if (w === 390) {
        // The guide stays self-contained. Only after following the link
        // into a site build can the game issue a play ping. Fulfil that
        // request here, without counting a test visit or sending it out.
        await p.route('https://api.whymania.com/api/ping', (route, r) => {
          if (r.method() === 'POST' && new URL(r.frame().url()).pathname.endsWith('/play/index.html'))
            intercepted.add(r);
          return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
        });
        await action('#startDraft');
        await p.waitForFunction(() => window.__FCC?.net?.on && __FCC.net.bench?.active?.length === 7);
        const chosen = await p.evaluate(() => {
          const g = __FCC;
          g.manual = true;
          return [
            g.net.mode,
            g.tourConfig.league.mode,
            g.net.bench.local,
            g.net.peer == null,
            g.net.bench.config,
          ];
        });
        assert.deepEqual(chosen, [
          'zombies',
          255,
          true,
          true,
          { fill: 8, level: 2, tactics: 'rally', sub: false },
        ]);
        assert.equal(await p.locator('#lobby').getAttribute('lang'), 'es');
        await snap('squad');
        await p.tap('#bGo');
        await p.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.orbit?.mode === 255);
        assert.equal(
          await p.evaluate(() => {
            __FCC.step(0.04);
            __FCC.render();
            return Object.keys(__FCC.mad.orbit.q.crew).length;
          }),
          8,
        );
      }
      assert.deepEqual(outbound.filter((r) => !intercepted.has(r)).map((r) => new URL(r.url()).origin), []);
      assert.deepEqual(err, []);
      console.log(
        'Guide',
        w,
        'EN/ES keyboard, 34 picks, 63 links, 12 maps, gear, controls, images and layout passed',
      );
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.stack?.slice(0, 640));
  process.exitCode = 1;
});
