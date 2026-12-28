// Exercise the built game using isolated Chrome, controlled clocks and synthetic inputs.
const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  { pathToFileURL } = require('node:url');
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--disable-background-timer-throttling'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1100, height: 720 } }),
      errors = [];
    p.setDefaultTimeout(16000);
    p.on('pageerror', (e) => {
      console.error(e.stack?.slice(0, 420));
      errors.push(e.message);
    });
    await p.addInitScript(() => (window.__audioErrors = []));
    await p.goto(process.env.LIVE || pathToFileURL(process.argv[2] || 'dist/index.html').href);
    await p.waitForFunction(() => window.__FCC?.state === 'menu');
    await p.click('#leagueOpen');
    if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP + '/league.jpg' });
    await p.selectOption('#lpmode', '0');
    await p.click('#lpPlay');
    await p.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.t > 0.1);
    await p.evaluate(() => {
      const g = __FCC;
      g.god = true;
      g.manual = true;
      g.paused = false;
      g.z.wait = 90;
      g.r.setPixelRatio(1);
      g.r.setSize(640, 400, false);
      g.comp.setPixelRatio(1);
      g.comp.setSize(640, 400);
      g.cam.aspect = 1.6;
    });

    const shots = await p.evaluate(async () => {
      const g = __FCC,
        m = g.mad,
        a = m.apoc,
        s = a.s,
        plan = g.arena.terrain.plan,
        images = {};
      function check(ok, msg) {
        if (!ok) throw Error(msg);
      }
      function snap(name, x, y, z, u, v, w) {
        g.cam.position.set(x, y, z);
        g.cam.lookAt(u, v, w);
        g.vm.root.visible = false;
        g.render();
        check(!g.r.getContext().getError(), name);
        images[name] = g.canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
      }
      check(a.towers.length === 4, 'build');
      const b = a.towers[0],
        f = a.panels[0];
      const ray = g.player.pos.clone().set(b.x, 1, b.z + 5);
      const d = ray.clone().set(0, 0, -1);
      snap('tower', 0, 7, -9, b.x, 5, b.z);
      m.wild.strike(ray, d, 15, 150);
      check(s.falls[0]?.level === 0, 'hit tower');
      m.s.t += 0.58;
      a.demolition();
      snap('collapse', 0, 7, -9, b.x, 5, b.z);
      m.s.t += 3;
      a.demolition();
      check(a.towerFloor(b.x, b.z, 30) < 1, 'ruins');
      check(a.restore(ray), 'rebuild');
      check(a.towerFloor(b.x, b.z, 30) > 8, 'floor');
      a.layout();
      const speeds = [];
      for (let i = 0; i < 12; i++) {
        s.seats = [0];
        s.ride = [0, 0, 4];
        s.mount = i;
        s.hp = 500;
        s.engine = null;
        s.superAt = 0;
        const move = g.input.move,
          down = g.input.down;
        g.input.move = () => [0.14, 1];
        g.input.down = (k) => k === 'jump';
        for (let k = 0; k < 40; k++) {
          m.s.t += 0.02;
          a.traffic(0.02);
        }
        g.input.move = move;
        g.input.down = down;
        const e = s.engine;
        check(Number.isFinite(e.yaw) && e.z < 3.8, 'drive ' + i + ' ' + JSON.stringify(e));
        if ([3, 9, 11].includes(i)) check(e.y > 1, 'flight ' + i);
        speeds.push(e.z);
        a.special(0);
        check(s.superAt > m.t, 'special ' + i);
        await a.line(i, 0);
        check(a.spoken?.buffer?.duration > 0.3, 'voice ' + i);
        s.raid = i;
        a.scoreTick();
        check(a.track, 'music ' + [i, a.artist, g.audio.ready, s.raid, typeof a.track, window.__audioErrors[0]]);
        for (let j = 1; j < 4; j++) {
          const prev = a.spoken;
          await a.line(i, j);
          check(a.spoken !== prev, 'line ' + i + ' ' + j);
        }
      }
      s.seats = [];
      s.raid = -1;
      a.scoreTick();
      check(new Set(speeds).size >= 10, 'handling');
      for (let i = 0; i < 14; i++) {
        s.event = i;
        s.until = m.t + 4;
        a.disaster.tick(m.t, i, 0.5, false);
        if (i === 6) {
          a.arm = 0;
          a.send(11);
        }
        snap('event' + i, 9, 6, 16, 0, 6, 0);
        a.disaster.tick(m.t, i, 0.9, true);
      }
      return images;
    });
    if (process.env.SNAP)
      for (const [k, v] of Object.entries(shots))
        require('fs').writeFileSync(process.env.SNAP + '/' + k + '.jpg', Buffer.from(v, 'base64'));
    console.log('PASS tower, collapse, rebuild, 12 chassis, 12 specials, 48 voice clips, 12 tracks and 14 events');
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
