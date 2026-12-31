// Launch inside the muted Linux test runner. No external room is opened.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const fs = require('node:fs');
assert(process.platform === 'linux' && fs.existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
const site = process.env.SITE || pathToFileURL(process.argv[2] || 'dist/site/index.html').href;
const errors = [];
const snap = async (p, name) => {
  if (process.env.SNAP)
    await p.screenshot({ path: process.env.SNAP + '/show-' + name + '.jpg', quality: 90 });
};
async function play(browser, width, link) {
  const small = width === 390;
  const p = await browser.newPage({
    viewport: { width, height: small ? 844 : 820 },
    isMobile: small,
    hasTouch: small,
    reducedMotion: small ? 'reduce' : 'no-preference',
  });
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.stack?.slice(0, 450));
  });
  p.setDefaultTimeout(85000);
  const hit = async (sel) => {
    if (small) await p.tap(sel);
    else {
      await p.focus(sel);
      await p.keyboard.press('Enter');
    }
  };
  await p.goto(site, { waitUntil: 'domcontentloaded' });
  if (small) {
    await hit('#langToggle');
    assert.match(await p.innerText('#assignment'), /podadora/);
    assert.match(await p.innerText('#enter'), /Configurar/);
  }
  const anchors = await p
    .locator('#crewPass .benchLinks a')
    .evaluateAll((l) => l.map((n) => new URL(n.href).search));
  assert.deepEqual(anchors, ['?bench=online', '?bench=coop', '?bench=zombies', '?bench=versus']);
  assert(await p.locator('#crewPass').evaluate((n) => n.scrollWidth <= n.clientWidth + 1));
  const selector = '#crewPass a[href$="=' + link + '"]';
  await p.locator('#crewPass').evaluate((n) => n.scrollIntoView({ block: 'center', behavior: 'instant' }));
  if (!small) await p.focus(selector);
  await snap(p, link + '-site');
  await hit(selector);
  await p.waitForFunction(
    (link) =>
      window.__FCC?.state === 'menu' &&
      document.getElementById('lobby')?.offsetHeight > 0 &&
      (link === 'online' ? __FCC.net.peer == null : __FCC.net.bench.local && __FCC.net.mode === link),
    link,
  );
  await p.evaluate(() => {
    __FCC.manual = true;
  });
  if (link === 'online') {
    assert.equal(await p.evaluate(() => __FCC.net.on), false);
    assert(await p.isVisible('#bCreate'));
  } else {
    assert.deepEqual(await p.evaluate(() => [__FCC.net.bench.active.length, __FCC.net.links.size]), [3, 0]);
  }
  assert.equal(await p.locator('#lobby').getAttribute('lang'), small ? 'es' : 'en');
  await snap(p, link + '-lobby');
  console.log('landing', link, width);
  if (link === 'online' || link === 'coop') {
    const event = small ? 226 : 225;
    const preset = new URL(
      'play/index.html?series=' + event + '&bench=practice&team=7&level=0&order=mix',
      site,
    );
    await p.goto(preset.href, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__FCC?.net?.bench?.active?.length === 6);
    assert.deepEqual(
      await p.evaluate(() => {
        const g = __FCC,
          n = g.net;
        return [
          g.state,
          g.tourConfig.league.mode,
          n.mode,
          n.bench.config.level,
          n.bench.local,
          !!n.peer,
          n.links.size,
        ];
      }),
      ['menu', event, small ? 'zombies' : 'coop', 0, true, false, 0],
    );
    console.log('PASS local Double Dutch preset', event);
    await p.close();
    return;
  }
  await hit('#bLbBack');
  await p.evaluate(() => document.getElementById('leagueOpen').click());
  await p.waitForFunction(() => document.querySelector('#festival')?.open);
  const mode = small ? 255 : 254;
  await p.selectOption('#lpmode', String(mode));
  await hit('#whyBots');
  await p.waitForFunction(() => __FCC.net.bench.active.length === 3);
  await p.selectOption('#botFill', '4');
  await hit('#bGo');
  await p.waitForFunction(() => __FCC.state === 'play');
  const auto = await p.evaluate((mode) => {
    const g = __FCC,
      o = g.mad.orbit;
    if (o.mode !== mode) throw Error('Wrong variant ' + o.mode);
    for (let i = 0; i < 340 && !o.q.dare; i++) g.step(0.035);
    g.render();
    const q = o.q;
    if (!q.dare)
      throw Error(
        'Missing natural side challenge at ' +
          JSON.stringify([q.t, q.task, q.progress, q.map, q.crew[0].goal]),
      );
    return [q.dare.kind, q.dare.route.length, Boolean(o.view.world.history.has('dare')), o.view.world.still];
  }, mode);
  assert(auto[2]);
  assert.equal(auto[3], small);
  console.log('automatic', mode, auto);
  if (small) {
    assert.equal(await p.innerText('#edTitle'), 'Derbi de podadoras');
    assert.equal(await p.innerText('#edActions'), 'Kit');
    assert.equal(await p.innerText('#touch [data-a=fire]'), 'TIRO');
  }
  await snap(p, mode + '-natural');
  // Stage each offer in turn using the real placement planner and renderer.
  for (const kind of small ? [4, 5, 2] : [0, 1, 3]) {
    const status = await p.evaluate((k) => {
      const g = __FCC,
        o = g.mad.orbit,
        sim = o.sim,
        q = sim.q,
        b = q.crew[0];
      q.dare = null;
      sim.sideShow.roll(sim, [b], k);
      if (!q.dare) throw Error('No available route ' + k);
      const mark = q.dare.route[0];
      b.x = mark.x;
      b.z = mark.z + 6;
      g.render();
      const world = o.view.world,
        actor = world.history.get('dare');
      let triangles = 0;
      actor?.root.traverse((x) => {
        if (x.isMesh) triangles += (x.geometry.index?.count || x.geometry.attributes.position.count) / 3;
      });
      const box = document.querySelector('#edHud .edDare');
      const r = box?.getBoundingClientRect();
      return [
        actor?.version,
        triangles,
        box?.innerText,
        r?.x >= -1 && r?.right <= innerWidth + 2 && r?.height > 0,
      ];
    }, kind);
    console.log('render', kind, JSON.stringify(status));
    assert.equal(status[0], kind);
    assert(status[1] > 100);
    assert(status[2]);
    assert(status[3]);
    await snap(p, 'stunt-' + kind);
  }
  const marks = await p.evaluate(() => {
    const g = __FCC,
      o = g.mad.orbit,
      q = o.q,
      b = q.crew[0],
      land = o.view.world.earth;
    q.dare = null;
    for (let i = 0; i < 32; i++) {
      g.step(0.025);
      Object.assign(b, {
        ride: true,
        deck: null,
        x: i * 0.24 - 4,
        z: 4 + Math.sin(0.14 * i),
        vx: 9.6,
        vz: 5.6 * Math.cos(0.14 * i),
        h: 0,
        v: 0,
        face: Math.PI / 2,
      });
      b.rig.heading = 0.75;
      if (i < 31) land.update(q, o.t);
    }
    g.render();
    return [
      land.tracks.n,
      land.tracks.mesh.visible,
      land.tracks.mesh.geometry.drawRange.count,
      land.mat.map.image.width,
    ];
  });
  assert(marks[0] > 0 && marks[1] && marks[2] === marks[0] * 1.5 && marks[3] >= 512);
  console.log('Terrain layers and skid geometry', width, marks);
  await snap(p, 'skid-' + width);
  await p.close();
}
(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--mute-audio', '--disable-audio-input', '--disable-audio-output'],
  });
  try {
    for (const [width, link] of [
      [1280, 'versus'],
      [390, 'zombies'],
      [1280, 'online'],
      [390, 'coop'],
    ])
      await play(browser, width, link);
    assert.deepEqual(errors, []);
    console.log('PASS four live entry points, two languages, six challenges, lobby and match');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
