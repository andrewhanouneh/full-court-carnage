// Full browser flow, including a deterministic clock so each shot can be
// inspected on a software GPU. Real-time smoke runs separately.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
assert(process.platform === 'linux' && fs.existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
const { chromium } = require('playwright-core');
const source =
  process.env.FCC_PUBLIC_CHECK === '1'
    ? new URL('https://whymania.com/play/index.html')
    : pathToFileURL(process.argv[2] || 'dist/site/play/index.html');
const errors = [];
function observe(page) {
  page.setDefaultTimeout(35000);
  page.on('pageerror', (e) => {
    console.error('page error', e.stack?.slice(0, 600));
    errors.push(e.message);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !/favicon|Failed to load resource/.test(msg.text())) {
      console.error('console', msg.text().slice(0, 240));
      errors.push(msg.text().slice(0, 240));
    }
  });
}
const capture = async (p, key) => {
  if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP + '/court-' + key + '.jpg', quality: 91 });
};
async function step(page, n = 1, expect = true) {
  return await page.evaluate(
    ({ n, expect }) => {
      const g = __FCC;
      for (let i = 0; i < n && g.state === 'play'; i++) g.step(1 / 60);
      if (g.state === 'play') g.render();
      if (!expect) return g.state;
      if (g.state !== 'play') throw Error(g.state);
      const m = g.mad,
        q = m.orbit.q,
        p = q.crew[m.id];
      const ids = ['bdHome', 'bdAway', 'bdTime', 'bdCue', 'bdWide', 'bdPause'];
      for (const id of ids) {
        const el = document.getElementById(id),
          r = el.getBoundingClientRect();
        if (!r.width || r.left < -0.6 || r.right > innerWidth + 0.6 || r.top < 0 || r.bottom > innerHeight + 1)
          throw Error(id + ' bounds ' + JSON.stringify(r));
      }
      for (const el of document.querySelectorAll('#bdGame button')) {
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        if (r.left < -0.6 || r.right > innerWidth + 0.6 || r.top < 0 || r.bottom > innerHeight + 1)
          throw Error(el.outerHTML + ' bounds ' + JSON.stringify(r));
      }
      const cue = document.getElementById('bdCue').textContent;
      if (!cue || /NaN|undefined/.test(cue)) throw Error(q.kind + ' hint ' + cue);
      return {
        t: q.t,
        score: q.score,
        mode: q.mode,
        kind: q.kind,
        zed: q.zed,
        lang: document.getElementById('bdGame').lang,
        last: !!q.lastPlay,
        count: Object.keys(q.crew).length,
        bots: Object.values(q.crew).filter((p) => p.bot).length,
        crew: p.id,
        x: p.x,
        z: p.z,
        down: p.down,
        call: p.called,
        done: q.finished,
        cue,
        angle: m.orbit.angle,
        calls: g.r.info.render.calls,
        tris: g.r.info.render.triangles,
      };
    },
    { n, expect },
  );
}
const view = async (page, size) => {
  await page.setViewportSize(size);
  await page.evaluate(() => __FCC.resize());
};
async function check(page, small, es, modes) {
  const hit = (sel) => (small ? page.tap(sel) : page.click(sel));
  await require('./manual-client.cjs')(page);
  const url = new URL(source);
  url.searchParams.set('series', modes[0]);
  url.searchParams.set('lang', es ? 'es' : 'en');
  if ([317, 318, 339, 340].includes(modes[0])) url.searchParams.set('last', '1');
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(
    () => window.__FCC?.state === 'menu' && document.querySelector('#festival[open].bdMenu'),
  );
  await page.evaluate(() => {
    __FCC.quality = 'low';
    __FCC.render();
  });
  const ready = async (mode) => {
    await page.waitForFunction(
      (m) =>
        document.querySelector('#festival[open].bdMenu') && Number(document.querySelector('#lpmode').value) === m,
      mode,
    );
    const box = await page.evaluate(() => {
      const d = document.getElementById('festival'),
        r = d.getBoundingClientRect();
      return {
        left: r.left,
        right: r.right,
        top: r.top,
        width: innerWidth,
        horizontal: d.scrollWidth - d.clientWidth,
        title: document.getElementById('bdName').textContent,
        lang: d.lang,
        last: document.getElementById('bdLast').checked,
      };
    });
    assert(
      box.title && box.left >= 0 && box.right <= box.width + 1 && box.top >= -1 && box.horizontal <= 1,
      JSON.stringify(box),
    );
    assert.equal(box.lang, es ? 'es' : 'en');
    return box;
  };
  const pre = await ready(modes[0]);
  if ([317, 318, 339, 340].includes(modes[0])) assert(pre.last, 'last play link');
  await capture(page, 'picker-' + modes[0]);
  await hit('#bdLang');
  assert.equal(await page.getAttribute('#festival', 'lang'), es ? 'en' : 'es');
  await hit('#bdLang');
  await hit('#bdNext');
  await hit('#bdPrev');
  await ready(modes[0]);
  for (const [index, mode] of modes.entries()) {
    if (index) {
      await hit('#bookOpen');
      await page.selectOption('#bdPick', String((mode - 317) >> 1));
      await hit(mode % 2 ? '#bdHoops' : '#bdZed');
    }
    const last = [317, 318, 339, 340].includes(mode);
    if (last) await page.check('#bdLast');
    await ready(mode);
    await hit('#lpPlay');
    await page.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.orbit?.q?.ticked);
    const first = await step(page);
    assert.equal(first.mode, mode);
    assert.equal(first.zed, mode % 2 === 0);
    assert.equal(first.last, last);
    assert.equal(first.lang, es ? 'es' : 'en');
    assert.equal(first.count, 4);
    assert.equal(first.bots, 3);
    assert(first.calls >= 1 && first.tris > 500, JSON.stringify(first));
    await capture(page, 'start-' + mode);
    if (index === 0) {
      await hit('#bdWide');
      assert((await step(page, 3)).angle);
      if (small) {
        await view(page, { width: 844, height: 390 });
        await step(page, 3);
        await capture(page, 'side-' + mode);
        await view(page, { width: 390, height: 844 });
        await step(page, 3);
      } else {
        await page.keyboard.press('KeyV');
        assert(!(await step(page)).angle);
      }
      await hit('#bdPause');
      await page.waitForFunction(() => document.body.dataset.screen === 'pause');
      await hit('#bResume');
      await page.waitForFunction(() => document.body.dataset.screen === 'play');
    }
    if (small) await page.tap('#bdGame [data-key="job"]');
    else await page.keyboard.press(mode === 317 ? 'KeyL' : 'KeyJ');
    const a = await step(page, 22);
    assert(!a.done || last);
    await step(page, 80, false);
    await capture(page, 'play-' + mode);
    if (last) {
      const team = await page.evaluate(() => {
        const g = __FCC,
          o = g.mad.orbit;
        for (let i = 0; i < 2100 && g.state === 'play' && !(o.q.after >= 3.26); i++) g.step(1 / 60);
        g.render();
        return [g.state, document.getElementById('bdGame')?.classList.contains('bdPicture'), o.photo?.length];
      });
      assert(team[0] === 'play' && team[1] && team[2] > 5000, JSON.stringify(team));
      await capture(page, 'podium-' + mode);
      const state = await step(page, 260, false);
      assert.equal(state, 'over');
      assert((await page.getAttribute('#ovPaper svg image', 'href')).startsWith('data:image/jpeg;base64,'));
      const result = await page.evaluate(() => [
        document.getElementById('ovT').textContent,
        document.getElementById('ovS').textContent,
        !!document.querySelector('#ovPaper svg'),
        __FCC.mad.s.planet.score,
      ]);
      console.log('finish', mode, JSON.stringify(result));
      assert(result[0] && result[2]);
      assert(!(await page.isVisible('#bOT')));
      assert(await page.isVisible('#bdPhoto'));
      await capture(page, 'over-' + mode);
      if (index === 0) {
        const [asset] = await Promise.all([page.waitForEvent('download'), hit('#bdPhoto')]);
        assert(asset.suggestedFilename().endsWith('.png'));
        assert(fs.statSync(await asset.path()).size > 8000);
        const saved = await page.evaluate(() => JSON.stringify(__FCC.mad.s.planet));
        await hit('#bdWatch');
        await page.waitForSelector('#bdFilm[open]');
        const replay = await page.evaluate(() => {
          const r = __FCC.mad.orbit.replay;
          r.scrub.value = r.film.length * 0.7;
          r.scrub.dispatchEvent(new Event('input'));
          return [r.film.split, r.run, r.down, r.wide];
        });
        assert.equal(replay[0], mode === 317 || mode === 318);
        assert(!replay[1]);
        assert.equal(replay[3], small);
        if (small) await hit('#bdCam');
        await hit('#bdHalf');
        await capture(page, 'rewind-' + mode);
        if (replay[0]) {
          await hit('#bdSwap');
          assert.notEqual(await page.evaluate(() => __FCC.mad.orbit.replay.down), replay[2]);
          await capture(page, 'other-' + mode);
        }
        if (small) await hit('#bdFilmExit');
        else await page.keyboard.press('Escape');
        await page.waitForSelector('#bdFilm[open]', { state: 'hidden' });
        assert.equal(await page.evaluate(() => JSON.stringify(__FCC.mad.s.planet)), saved);
        await hit('#bAgain');
        await page.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.orbit?.q?.ticked);
        const again = await step(page);
        assert.equal(again.mode, mode);
        assert(again.last && again.t < 0.1);
        await hit('#bdPause');
        await hit('#bQuit');
      } else if (mode === 339 || mode === 340) {
        await hit('#bdTrade');
        await page.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.orbit?.q?.ticked);
        const opposite = await step(page);
        assert.equal(opposite.mode, mode === 339 ? 340 : 339);
        assert(opposite.last && opposite.t < 0.1);
        await hit('#bdPause');
        await hit('#bQuit');
      } else await hit('#bOvMenu');
    } else {
      await hit('#bdPause');
      await hit('#bQuit');
    }
    await page.waitForFunction(
      () => __FCC.state === 'menu' && !document.querySelector('#bdGame,#bdPhoto,#bdFilm,#bdTrade'),
    );
    console.log(
      'PASS',
      mode,
      first.kind,
      first.lang,
      first.down ? 'basement' : 'arena',
      first.calls,
      first.tris,
      first.cue,
    );
    assert.deepEqual(errors, []);
  }
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const all = process.env.ALL === '1';
    const selected = (process.env.MODES || '317,339,325,318,340,326').split(',').map(Number);
    for (const small of [false, true]) {
      const modes = all
        ? Array.from({ length: 16 }, (_, i) => 317 + Number(small) + i * 2)
        : selected.filter((m) => m % 2 !== Number(small));
      if (!modes.length) continue;
      const page = await browser.newPage({
        viewport: small ? { width: 390, height: 844 } : { width: 1440, height: 900 },
        isMobile: small,
        hasTouch: small,
        reducedMotion: small ? 'reduce' : 'no-preference',
        acceptDownloads: true,
      });
      observe(page);
      try {
        await check(page, small, small, modes);
      } catch (err) {
        await capture(page, 'error-' + modes[0]).catch(() => {});
        console.error(
          await page
            .evaluate(() => [
              window.__FCC?.state,
              document.body.dataset.screen,
              document.querySelector('#festival')?.open,
              document.querySelector('#lpmode')?.value,
              document.getElementById('bdGame')?.innerText.slice(0, 260),
            ])
            .catch(() => null),
        );
        throw err;
      }
      await page.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});
