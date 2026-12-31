// A busy room should still have a visible Start action. Exercise both
// languages on one disposable viewport, without opening any public rooms.
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs'),
  assert = require('node:assert/strict');
assert(process.platform === 'linux' && fs.existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
let server, browser;
const errors = [];
async function run() {
  const port = await new Promise((resolve, reject) => {
    const app = PeerServer({ host: '127.0.0.1', port: 0, path: '/' }, (s) => {
      server = s;
      resolve(s.address().port);
    });
    app.on('error', reject);
  });
  const url = pathToFileURL('dist/site/play/index.html').href + '?series=255&server=127.0.0.1:' + port;
  browser = await chromium.launch({
    headless: true,
    args: ['--disable-audio-input', '--disable-audio-output', '--mute-audio'],
  });
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  await require('./manual-client.cjs')(p);
  p.setDefaultTimeout(55000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 132));
  });
  await p.goto(url);
  await p.waitForFunction(() => window.__FCC?.state === 'menu' && document.querySelector('#festival')?.open);
  await p.locator('#whyHost').press('Enter');
  await p.waitForFunction(() => __FCC.net.on && __FCC.net.host);
  await p.selectOption('#botFill', '8');
  await p.selectOption('#botLevel', '2');
  await p.locator('#botSub').press('Space');
  const snap = async (file) => {
    if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP + '/' + file + '.jpg', quality: 90 });
  };
  const seat = '#lbList button[data-seat="2"]';
  const layouts = [
    [1280, 720],
    [845, 625],
    [768, 970],
    [390, 844],
    [360, 780],
    [320, 568],
  ];
  for (const [width, height] of layouts) {
    await p.setViewportSize({ width, height });
    for (const lang of ['en', 'es']) {
      if ((await p.getAttribute('#lobby', 'lang')) !== lang) await p.locator('#botsLang').press('Enter');
      await p.evaluate(() => {
        document.querySelector('#lobby .panel').scrollTop = 0;
      });
      await p.waitForFunction((lang) => document.querySelector('#lobby').lang === lang, lang);
      assert.match(
        await p.innerText('#exchange summary'),
        lang === 'es' ? /Intercambio de diseños/ : /Workshop exchange/,
      );
      assert.match(await p.innerText('#mdRoomLabel'), lang === 'es' ? /Ciudad del anfitrión/ : /Host city/);
      if (width >= 845)
        assert(
          await p.evaluate(() => {
            const last = document.querySelector('#lbList button:last-child');
            const b = last.getBoundingClientRect();
            return last.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
          }),
          'Last bot should be selectable on desktop before scrolling',
        );
      const info = await p.evaluate(() => {
        const root = document.querySelector('#lobby .panel'),
          go = document.querySelector('#bGo');
        const r = go.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        const overflow = [
          ...root.querySelectorAll('button, #lobbyTeam, #lobbyChoices, #matchBar, #lbIn, #lbList'),
        ].filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 2);
        return [
          root.scrollWidth <= root.clientWidth + 1,
          go.contains(hit),
          r.bottom <= innerHeight && r.y >= 0,
          overflow.map((el) => el.id || el.className),
          document.querySelectorAll('#lbList .scoutBadge').length,
        ];
      });
      if (width === 1280 || width === 390 || width === 845 || !info[1] || info[3].length)
        await snap('lobby-' + width + '-' + lang);
      console.log('Layout', width, lang, JSON.stringify(info));
      assert.deepEqual(info, [true, true, true, [], 7]);
      await p.locator(seat).press('Enter');
      await p.waitForSelector('#botDraft[open]');
      assert.equal(await p.locator('#botDraft .picks button').count(), 8);
      const list = await p.locator('#botDraft .bio').allTextContents();
      assert(list.every((s) => s.includes(' · ') && !s.includes('undefined')));
      if (lang === 'es') assert(list[3].includes('patos'));
      const sizes = await p.evaluate(() => {
        const box = document.querySelector('#botDraft');
        return [
          box.scrollWidth <= box.clientWidth + 1,
          [...box.querySelectorAll('button')].every((q) => q.scrollWidth <= q.clientWidth + 1),
        ];
      });
      if (width === 1280 || width === 390 || width === 320) await snap('scouts-' + width + '-' + lang);
      assert.deepEqual(sizes, [true, true]);
      await p.keyboard.press('Escape');
      await p.waitForFunction(
        () => !document.querySelector('#botDraft').open && document.activeElement?.dataset?.seat === '2',
      );
      await p.focus('#bGo');
      assert(await p.evaluate(() => document.activeElement.id === 'bGo'));
    }
  }
  await p.locator('#bGo').press('Enter');
  await p.waitForFunction(() => __FCC.state === 'play');
  await p.evaluate(() => {
    for (let i = 0; i < 60; i++) __FCC.step(0.03);
  });
  assert.deepEqual(
    await p.evaluate(() => [
      __FCC.mode,
      __FCC.mad.orbit.q.mode,
      __FCC.net.links.size,
      __FCC.net.bench.active.length,
    ]),
    ['zombies', 255, 0, 7],
  );
  assert.deepEqual(errors, []);
  console.log('PASS full eight-seat room, English and Spanish, focus return, Start and seven Zombie bots');
}
run()
  .catch((e) => {
    console.error(e.stack?.slice(0, 500));
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server?.close();
    process.exit(process.exitCode || 0);
  });
