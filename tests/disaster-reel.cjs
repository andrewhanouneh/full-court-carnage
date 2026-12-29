// Exercise the real replay renderer from a late campaign, including cuts
// across three rounds. Only the chapter completion and wildcard are staged.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const { writeFile } = require('node:fs/promises');
const assert = require('node:assert/strict');
const url = process.env.LIVE || pathToFileURL(process.argv[2] || 'dist/index.html').href;
const snap = process.env.SNAP;
async function report(browser, phone) {
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1190, height: 850 },
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: phone ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200));
  });
  page.setDefaultTimeout(40000);
  const shot = async (name) => {
    if (snap)
      await page.screenshot({
        type: 'jpeg',
        quality: 90,
        path: snap + '/' + name + (phone ? '390' : '1190') + '.jpg',
      });
  };
  await page.addInitScript(() =>
    localStorage.setItem(
      'why-everything-v1-0',
      JSON.stringify({ records: [0, 0, 0, 0, 0, 0, 97], seed: 514 }),
    ),
  );
  await page.goto(url + '?series=290');
  await page.waitForFunction(() => window.__FCC && document.querySelector('#festival')?.open);
  await page.evaluate(() => {
    __FCC.quality = 'low';
    __FCC.manual = true;
    document.querySelector('#lpPlay').click();
  });
  await page.waitForFunction(() => __FCC.state === 'play');
  const list = await page.evaluate(() => {
    const g = __FCC,
      o = g.mad.orbit;
    const step = (nt) => {
      for (let j = 0; j < nt; j++) g.step(0.04);
    };
    g.god = true;
    const chapters = [];
    for (let i = 0; i < 3; i++) {
      const q = o.q,
        b = q.crew[0];
      chapters.push(q.chapter);
      if (q.chapter !== 97 + i) throw Error('wrong day ' + chapters);
      step(84);
      b.v = 29;
      if (i === 1) b.revives++;
      step(87);
      if (i === 2) {
        o.sim.bossHit(b, 30);
        q.boss.hp = 0;
      }
      o.sim.score(b, q.goal);
      step(8);
      if (i < 2) {
        for (let n = 0; n < 170 && o.q === q; n++) step(1);
        if (o.q === q) throw Error('no transition');
      }
    }
    for (let n = 0; n < 140 && g.state === 'play'; n++) step(1);
    if (g.state !== 'over') throw Error('missed the end');
    return o.tv.archive
      .clips()
      .map((c) => [c.title, c.frames.length, c.round, new Set(c.frames.map((f) => f.q.round)).size]);
  });
  assert(list.length >= 2 && list.length <= 3);
  assert(list.every(([, n, r, s]) => n > 1 && s === 1));
  assert(list.some(([, n, r]) => r === 2));
  assert.equal(await page.locator('#ovStats b').count(), 4);
  await shot('edition');
  const activate = async (selector) => {
    const loc = page.locator(selector);
    if (phone) await loc.tap();
    else {
      await loc.focus();
      await page.keyboard.press('Enter');
    }
  };
  await activate('#edition20 button');
  const modal = '#reel20';
  await page.waitForFunction(
    () => document.querySelector('#reel20')?.open && __FCC.mad.orbit.tv.renderer?.info.render.calls > 0,
  );
  const picks = page.locator('#reel20 nav select');
  assert.equal(await picks.locator('option').count(), list.length + 1);
  for (let n = 1; n <= list.length; n++) {
    await picks.selectOption(String(n));
    const active = await page.evaluate(() => {
      const s = document.querySelector('#reel20 input');
      s.value = Math.floor(+s.max * 0.62);
      s.dispatchEvent(new Event('input'));
      return document.querySelector('#reel20 button').textContent;
    });
    assert.equal(active, 'Play');
    await page.selectOption('#reel20 > div:first-child select:first-of-type', String(n % 4));
    await page.waitForFunction(
      (n) => __FCC.mad.orbit.tv.world.tag?.split('-')[1] === String(n),
      list[n - 1][2],
    );
  }
  await shot('reel');
  assert(await page.locator(modal).evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
  await activate('#reel20 nav button');
  await page.waitForFunction(() => document.querySelector('#reel20 a')?.href.startsWith('data:image/png'));
  const out = await page.evaluate(() => {
    const canvas = document.querySelector('#reel20 figure canvas');
    const ctx = canvas.getContext('2d');
    const pixels = ctx.getImageData(60, 420, 950, 525).data;
    const colors = new Set();
    for (let i = 0; i < pixels.length; i += 580)
      colors.add((pixels[i] << 16) + (pixels[i + 1] << 8) + pixels[i + 2]);
    return [canvas.width, canvas.height, colors.size, document.querySelector('#reel20 a').download];
  });
  assert.deepEqual(out.slice(0, 2), [1080, 1350]);
  assert(out[2] > 45, 'Blank shot: ' + out[2]);
  assert.match(out[3], /290\.png/);
  if (snap)
    await writeFile(
      snap + '/times' + (phone ? '390' : '1190') + '.png',
      Buffer.from((await page.getAttribute('#reel20 a', 'href')).split(',')[1], 'base64'),
    );
  await shot('paper');
  assert(await page.locator(modal).evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
  await activate('#reel20 figure button');
  assert.equal(await page.locator('#reel20 a').getAttribute('href'), null);
  await activate('#reel20 div:first-child > button:last-of-type');
  await page.waitForFunction(() => !document.querySelector('#reel20') && !__FCC.mad.orbit.tv.renderer);
  assert.deepEqual(errors, []);
  console.log('Replay, newsroom and clean exit', phone ? '390' : '1190', list.length, out);
  await page.close();
}
(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--mute-audio', '--disable-audio-input', '--disable-audio-output', '--enable-unsafe-swiftshader'],
  });
  try {
    if (!process.env.MOBILE_ONLY) await report(browser, false);
    await report(browser, true);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
