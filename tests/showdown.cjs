const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 960, height: 600 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300));
    });
    await p.goto(process.env.LIVE || pathToFileURL(process.argv[2] || 'dist/index.html').href);
    await p.waitForFunction(() => window.__FCC?.state === 'menu');
    await p.click('#mdOpen');
    await p.selectOption('#mdRule', '17');
    await p.selectOption('#mdArena', '0');
    await p.click('#mdLaunch');
    await p.waitForFunction(() => __FCC.state === 'play' && __FCC.mad);
    await p.evaluate(() => {
      const g = __FCC;
      g.manual = true;
      g.god = true;
      g.paused = false;
      g.z.wait = 99;
      g.ball.mesh.visible = false;
      g.eggQ = [];
      g.clearClowns();
      g.boss = null;
    });
    await p.addStyleTag({
      content: '#c{position:fixed!important;z-index:2147483647!important;inset:0!important}',
    });
    const snap = async (name) => {
      if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP + '/' + name + '.jpg', quality: 90 });
    };
    const signatures = new Set();
    for (let i = 0; i < 12; i++) {
      const profile = await p.evaluate((i) => {
        const g = __FCC,
          m = g.mad;
        m.s.map = i;
        m.setupMap();
        g.step(0.025);
        const surface = g.arena.terrain;
        for (const d of surface.decks) {
          const v = g.player.pos.clone().set(0, -6, 0),
            a = v.clone().set(d.x, d.height + 0.15, d.z);
          if (surface.contact(a, v, 0.17, a.clone()) < 1 || v.y <= 0) throw Error('bounce ' + i);
          const player = { pos: a.set(d.x, d.height, d.z), vel: v.set(0, 0, 0) };
          surface.move(player, 0.025);
          if (!player.ground || Math.abs(player.pos.y - d.height) > 0.001) throw Error('support ' + i);
          const axis = d.turn ? 'x' : 'z';
          if (d.belt && Math.abs(a[axis] - d[axis] - d.belt * 0.025) > 0.001) throw Error('belt ' + i);
          a.set(d.x, 0, d.z);
          a[axis] += d.half * 0.76;
          a.y = d.sample(a.x, a.z) + 0.16;
          v.set(0, -8, 0);
          surface.contact(a, v, 0.17, a.clone());
          if (v[axis] <= 0) throw Error('slope ' + i);
        }
        if (g.vm?.root) g.vm.root.visible = false;
        g.cam.position.set(6, 6.6, 14);
        g.cam.lookAt(0, 2.3, -4);
        g.cam.fov = 74;
        g.cam.updateProjectionMatrix();
        g.render();
        if (g.r.getContext().getError()) throw Error('arena render ' + i);
        return JSON.stringify(surface.decks.map(({ x, z, w, l, h }) => [x, z, w, l, h]));
      }, i);
      signatures.add(profile);
      await snap('stadium' + i);
    }
    assert.equal(signatures.size, 12);
    console.log('12 distinct deck layouts, support, ramp response, conveyors and WebGL');
    const rigs = new Set();
    for (let i = 0; i < 9; i++) {
      const signature = await p.evaluate((i) => {
        const g = __FCC,
          m = g.mad;
        m.s.map = [0, 2, 5, 4, 9, 3, 8, 11, 6][i];
        m.setupMap();
        g.z.round = i + 1;
        m.secretBoss = i === 8;
        const b = (g.boss = g.spawn('boss', g.player.pos.clone().set(0, 0, -4)));
        b.rise = 0;
        b.stun = 1;
        if (b.variant !== 100 + i || !b.hero) throw Error('rig ' + i);
        g.step(0.03);
        b.c.root.rotation.y = 0.19;
        const { root, head } = b.hero;
        const pose = () => {
          root.updateWorldMatrix(true, true);
          const result = [];
          root.traverse((o) => {
            if (o.isMesh) result.push(...o.matrixWorld.elements.map((x) => Math.round(x * 100)));
          });
          if (!result.every(Number.isFinite)) throw Error('invalid pose');
          return result.join(',');
        };
        const idle = pose();
        m.s.windup = m.t + 0.14;
        b.hero.pose(m);
        if (idle === pose()) throw Error('windup ' + i);
        const h = b.headPos(b.pos.clone()),
          origin = h.clone();
        origin.z += 9;
        if (!b.hitTest(origin, h.sub(origin).normalize())) throw Error('miss ' + i);
        if (b.c.root.children.some((x) => x.visible && x !== root && x.geometry?.type !== 'RingGeometry'))
          throw Error('legacy visible');
        m.s.windup = m.t + 0.48;
        b.hero.pose(m);
        g.ball.mesh.visible = false;
        g.fx.clear();
        m.runner.visible = false;
        if (i === 0) {
          const f = document.createElement('canvas');
          f.width = 320;
          f.height = 180;
          if (!m.courtside(f, b) || !f.side || !m.pixels.some((v, j) => j % 4 !== 3 && v > 50))
            throw Error('courtside');
        }
        const y = b.pos.y + 2.75;
        g.cam.position.set(0, y + 0.3, 5.5);
        g.cam.lookAt(0, y, -4);
        g.cam.fov = 43;
        g.cam.updateProjectionMatrix();
        if (g.vm?.root) g.vm.root.visible = false;
        g.render();
        if (g.r.getContext().getError()) throw Error('boss render ' + i);
        return idle;
      }, i);
      rigs.add(signature);
      await snap('champion' + i);
      await p.evaluate(() => {
        const g = __FCC,
          m = g.mad;
        m.attackAt = 0;
        m.enemies(0.03);
        if (!m.patternRoot?.children.length) throw Error('missing pattern');
        for (const step of [0.3, 0.6, 0.5]) {
          m.s.t += step;
          m.enemies(step);
          g.render();
        }
        g.killClown(g.boss, {});
        m.s.t += 0.6;
        m.fly();
        g.render();
        m.s.t += 1.4;
        m.fly();
        if (m.ends.length) throw Error('finisher leak');
        g.clearClowns();
        g.boss = null;
        g.z.wait = 99;
      });
    }
    assert.equal(rigs.size, 9);
    assert.deepEqual(errors, []);
    console.log('9 distinct rigs, attacks, head rays, finishers and cleanup');
  } finally {
    await browser.close();
  }
})();
