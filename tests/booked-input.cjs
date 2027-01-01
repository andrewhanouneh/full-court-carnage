// Disposable, muted Linux browser. Synthetic standard gamepads and isolated
// browser input only. The simulated keys drive the same input poll as play.
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { pathToFileURL } = require('node:url');
assert(process.platform === 'linux' && existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
const { chromium } = require('playwright-core');
const manual = require('./manual-client.cjs');
const url = pathToFileURL(process.argv[2] || 'dist/site/play/index.html');
const errors = [];
async function start(browser, small) {
  const p = await browser.newPage({
    viewport: small ? { width: 390, height: 844 } : { width: 1366, height: 768 },
    isMobile: small,
    hasTouch: small,
    reducedMotion: 'reduce',
  });
  p.setDefaultTimeout(45000);
  await manual(p);
  p.on('pageerror', (e) => errors.push(e.stack?.slice(0, 320)));
  await p.addInitScript(() => {
    const pad = {
      connected: true,
      mapping: 'standard',
      id: 'Test controller',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    };
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] });
    window.pressPad = (i) => {
      pad.buttons[i].pressed = true;
      __FCC.step(1 / 60);
      pad.buttons[i].pressed = false;
      __FCC.step(1 / 60);
    };
  });
  const target = new URL(url);
  target.searchParams.set('series', small ? '318' : '317');
  target.searchParams.set('lang', small ? 'es' : 'en');
  target.searchParams.set('last', '1');
  await p.goto(target.href, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__FCC?.state === 'menu' && document.querySelector('#festival.bdMenu[open]'));
  return p;
}
async function checkPad(browser) {
  const p = await start(browser, false);
  const pad = (i) => p.evaluate((i) => window.pressPad(i), i);
  try {
    await p.focus('#bdPick');
    await pad(15);
    assert.equal(await p.inputValue('#lpmode'), '319');
    await pad(14);
    assert.equal(await p.inputValue('#lpmode'), '317');
    assert.match(await p.textContent('#bdGuide'), /RT shoot/);
    await p.focus('#bdLast');
    await pad(0);
    assert(await p.isChecked('#bdLast'));
    await p.focus('#lpPlay');
    await pad(0);
    await p.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.orbit?.q.lastPlay);
    await p.evaluate(() => {
      __FCC.step(1 / 60);
      __FCC.render();
    });
    assert(await p.isVisible('#bdMap'));
    await pad(4);
    await p.evaluate(() => __FCC.render());
    assert(!(await p.isVisible('#bdMap')));
    await pad(5); // bank with RB
    const first = await p.evaluate(() => {
      for (let i = 0; i < 150; i++) __FCC.step(1 / 60);
      __FCC.render();
      const q = __FCC.mad.orbit.q;
      return [q.score, q.gym.seats, Array.from(document.querySelectorAll('#bdGame kbd'), (e) => e.textContent)];
    });
    assert.deepEqual(first, [[51, 50], 7, ['RT', 'X', 'B', 'RB', 'A']]);
    await p.evaluate(() => {
      const g = __FCC;
      for (let i = 0; i < 2000 && g.state === 'play'; i++) {
        g.step(1 / 60);
        if (g.mad.orbit.q.after > 3.1 && !g.mad.orbit.photo) g.render();
      }
    });
    assert(await p.isVisible('#bdWatch'));
    await p.focus('#bdWatch');
    await pad(0);
    await p.waitForSelector('#bdFilm[open]');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'bdRollPlay');
    await pad(12);
    assert.equal(await p.evaluate(() => document.activeElement.type), 'range');
    await pad(15);
    assert.equal(await p.evaluate(() => __FCC.mad.orbit.replay.at), 0.1);
    await p.focus('#bdSwap');
    await pad(0);
    await pad(1);
    assert.deepEqual(
      await p.evaluate(() => [
        __FCC.mad.orbit.replay.active,
        !!document.querySelector('#bdFilm[open]'),
        document.body.classList.contains('bdScreening'),
        document.activeElement.id,
        __FCC.state,
      ]),
      [false, false, false, 'bdWatch', 'over'],
    );
    await p.focus('#bdTrade');
    await pad(0);
    await p.waitForFunction(() => __FCC.state === 'play' && __FCC.mad.orbit.q.mode === 318);
    assert(await p.evaluate(() => __FCC.mad.orbit.q.crew[0].down));
    console.log('PASS virtual pad selects, banks, watches, seeks, switches and trades floors.');
  } finally {
    await p.close();
  }
}
async function checkPhone(browser) {
  const p = await start(browser, true);
  try {
    await p.tap('#lpPlay');
    await p.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.orbit?.q.ticked);
    await p.evaluate(() => {
      __FCC.step(1 / 60);
      __FCC.render();
    });
    assert(!(await p.isVisible('#bdMap')));
    await p.tap('#bdPeek button');
    await p.evaluate(() => __FCC.render());
    assert(await p.isVisible('#bdMap'));
    await p.tap('#bdPause');
    await p.tap('#bResume');
    await p.evaluate(() => {
      __FCC.step(1 / 60);
      __FCC.render();
    });
    await p.focus('#bdWide');
    await p.keyboard.press('Tab');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'bdPause');
    assert(!(await p.evaluate(() => __FCC.input.down('wheel'))));
    await p.tap('#bdGame [data-key="job"]');
    await p.evaluate(() => {
      const g = __FCC;
      for (let i = 0; i < 300 && g.mad.orbit.q.gym.drop?.phase !== 'choice'; i++) g.step(1 / 60);
      g.render();
    });
    const choice = p.locator('#bdCall button').last();
    assert.equal(await choice.textContent(), 'Salva a Lou');
    // Keep the virtual contact down as the disappearing button is removed.
    const r = await choice.boundingBox();
    await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await p.mouse.down();
    assert(await p.evaluate(() => __FCC.input.down('act')));
    const check = await p.evaluate(() => {
      const g = __FCC;
      for (let i = 0; i < 4; i++) g.step(1 / 60);
      g.render();
      return [g.mad.orbit.q.gym.last?.pick, g.input.down('act'), g.mad.orbit.view.hud.pointers.size];
    });
    assert.deepEqual(check, [2, false, 0]);
    await p.mouse.up();
    assert(await p.evaluate(() => __FCC.mad.orbit.q.finished));
    assert(!(await p.isVisible('#bdPause')));
    console.log('PASS phone holds through a disappearing rescue button, pause and keyboard focus.');
  } finally {
    await p.close();
  }
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    await checkPad(browser);
    await checkPhone(browser);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(errors, e.stack);
  process.exitCode = 1;
});
