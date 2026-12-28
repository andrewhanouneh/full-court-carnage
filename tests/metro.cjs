// Controlled progression, real WebGL renders and browser persistence. Do not enable system playback.
const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio', '--disable-audio-output', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } }),
      errors = [];
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    const root = process.env.LIVE || pathToFileURL('dist/site/play/index.html').href;
    for (const mode of [81, 81, 82, 84]) {
      await p.goto(root + '?series=' + mode);
      await p.waitForFunction(
        (n) => document.getElementById('festival')?.open && +document.getElementById('lpmode').value === n,
        mode,
      );
      await p.click('#lpPlay');
      await p.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.t > 0.2);
      const data = await p.evaluate((n) => {
        const g = __FCC,
          m = g.mad,
          a = m.apoc,
          s = a.s,
          q = s.why,
          u = m.s.players[0],
          p = g.player;
        g.manual = true;
        g.god = true;
        g.paused = false;
        const expect = (v, k) => {
          if (!v) throw Error(k);
        };
        expect(q.fleet.length === 8 && a.zones.length === 4 && g.arena.terrain.plan.end === 63, 'districts');
        const use = (x, z) => {
          m.s.t++;
          p.pos.set(x, 0, z);
          a.wrongAction(0, 0);
        };
        const stops = [
          [-32, -35],
          [32, -35],
          [32, 35],
          [-32, 35],
        ];
        if (n === 81 && sessionStorage.metro) {
          expect(q.open.length === 4 && q.owned.length === 3 && q.levels[0] === 1, 'city save');
          use(0, 18);
          expect(m.won, 'mayor');
          return {};
        }
        if (n === 84) {
          for (const [x, z] of stops) {
            use(x, z);
            expect(u.cargo, 'cargo');
            use(0, 18);
          }
          expect(q.parts === 4 && !m.winner, 'wave gate');
          Object.assign(g.z, { round: 6, wait: 5, left: 0 });
          use(0, 18);
          expect(m.won, 'tram');
          return {};
        }
        a.smash(3, 25, 1);
        a.renderWrong(0.02);
        expect(!a.cityLots[3].wings[1].visible && !q.lost.includes(3), 'partial collapse');
        a.smash(3, 90);
        use(13, 0);
        expect(q.cracks[3] === 0 && !q.lost.includes(3), 'rebuild');
        const photos = {};
        g.vm.root.visible = false;
        for (let i = 0; i < 4; i++) {
          const [x, z] = stops[i];
          use(x, z);
          a.renderWrong(0.016);
          g.cam.position.set(x * 0.56, 7, z * 0.48);
          g.cam.lookAt(x, 6, z);
          g.cam.fov = 59;
          g.cam.updateProjectionMatrix();
          g.render();
          if (n === 81) photos['zone' + i] = g.canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
          expect(!g.r.getContext().getError(), 'draw');
        }
        expect(q.open.length === 4, 'lighting');
        u.cash = 500;
        use(-13, -14);
        use(-13, -14);
        use(-13, 0);
        use(13, 14);
        expect(q.levels[0] === 1, 'renovate');
        if (n === 81) {
          sessionStorage.metro = '1';
          a.saveMetro();
        }
        if (n === 82) {
          Object.assign(g.z, { round: 5, left: 0, wait: 6 });
          use(0, 18);
          expect(m.won, 'evacuation');
        }
        return photos;
      }, mode);
      if (process.env.SNAP)
        for (const [name, v] of Object.entries(data))
          fs.writeFileSync(process.env.SNAP + '/' + name + '.jpg', Buffer.from(v, 'base64'));
      console.log('Metro', mode);
    }
    await p.goto(new URL('../index.html#whyworld', root).href, { waitUntil: 'domcontentloaded' });
    await p.locator('#pass summary').click();
    assert.equal(await p.locator('#presets a').count(), 4);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#exportPass')]);
    const packet = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    assert.equal(packet.league.dayCity.open.length, 4);
    const fresh = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await fresh.goto(new URL('../index.html#whyworld', root).href, { waitUntil: 'domcontentloaded' });
    await fresh.locator('#pass summary').click();
    await fresh.setInputFiles('#importPass', await dl.path());
    await fresh.waitForFunction(() =>
      document.getElementById('passportResult').textContent.includes('merged'),
    );
    assert.equal(
      await fresh.evaluate(() => JSON.parse(localStorage.getItem('fcc.v1')).league.dayCity.open.length),
      4,
    );
    assert.equal(await fresh.evaluate(() => document.documentElement.scrollWidth), 390);
    await fresh.locator('#presets a').first().click();
    await fresh.waitForFunction(() => document.getElementById('response')?.textContent.includes('loaded'));
    assert.deepEqual(errors, []);
    console.log('Passport, transfer, workshop gallery');
  } finally {
    await browser.close();
  }
})();
