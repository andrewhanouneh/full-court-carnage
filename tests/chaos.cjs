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
    for (const mode of [134, 122, 123, 124, 125, 135, 97, 138, 137, 136, 139, 152]) {
      console.log('Loading', mode);
      await p.goto(root + '?series=' + mode);
      await p.waitForFunction(
        (n) => document.getElementById('festival')?.open && +document.getElementById('lpmode').value === n,
        mode,
      );
      await p.click('#lpPlay');
      await p.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.t > 0.2);
      const data = await p.evaluate((r) => {
        const g = __FCC,
          m = g.mad,
          a = m.apoc,
          s = a.s,
          q = s.why,
          u = m.me,
          p = g.player;
        g.god = true;
        g.manual = true;
        g.paused = false;
        function check(b, k) {
          if (!b) throw Error(r + ' ' + k);
        }
        function use(x, z) {
          p.pos.set(x, 0, z);
          q.ready = u.useAt = u.actionAt = 0;
          a.action(0, { key: 8, arm: 0, rank: 0 });
        }
        function tick() {
          a.chaosTick(0.02);
        }
        use(0, 0);
        check(q.press === 1 && u.gift >= 0, 'button');
        if (r === 134) {
          for (let k = 0; k < 17; k++) {
            u.gun = k;
            u.gift = k % 11;
            a.fire(0, 0, 0);
          }
          for (let j = 0; j < 4; j++) use(0, 0);
          check(q.press === 5, 'installer');
        }
        if (r === 136) {
          for (let i = 0; i < 10; i++) use(q.x, q.z);
          check(m.won, 'lab victory');
          return;
        }
        if (r === 137 || r === 138) {
          check(q.fleet.length === 8, 'city');
          q.owned = [0, 1, 2];
        }
        if (m.z) {
          g.zRound(3);
          if (r !== 138) for (let j = 0; j < q.limit; j++) use(q.x, q.z);
          check(q.team >= q.limit || r === 138, 'mission');
        }
        for (let chapter = 0; chapter < (r === 135 ? 3 : 1); chapter++) {
          q.spawn = -1;
          if (m.z) g.spawnBoss();
          tick();
          const c = g.boss;
          check(c?.lgModel, 'boss');
          c.pos.set(0, 0, -5);
          c.c.root.position.copy(c.pos);
          c.c.root.rotation.set(0, 0, 0);
          c.c.root.scale.setScalar(2.15);
          c.hp = c.max * 0.2;
          s.attack = -1;
          a.mobTick(0.02);
          check(s.phase === 2, 'phase');
          let photo;
          if (r >= 122 && r <= 125) {
            g.cam.position.set(0, 3.4, 3);
            g.cam.lookAt(0, 4, -5);
            g.cam.fov = 64;
            g.cam.updateProjectionMatrix();
            a.arms.visible = false;
            a.button.visible = false;
            g.vm.root.visible = false;
            g.ball.mesh.visible = false;
            g.ball.halo.visible = false;
            if (r === 122) {
              c.c.root.rotation.y = Math.PI;
              g.cam.position.set(-1, 4, -13.4);
            } else g.cam.position.set(-1.5, 4.5, 2.6);
            g.cam.lookAt(0, 3.8, -5);
            g.render();
            photo = g.canvas.toDataURL('image/jpeg', 0.91).split(',')[1];
          }
          c.dead = true;
          a.kill(c, { by: 0 });
          if (chapter < 2 && r === 135) {
            check(q.chief === [3, 11][chapter], 'next chapter');
            continue;
          }
          check(q.bossDown, 'boss credit');
          if (m.z) {
            Object.assign(g.z, { left: 0, round: 3, wait: 4 });
            tick();
            check(q.clear, 'wave gate');
          }
          if (r === 137 || r === 138) use(0, 18);
          else if (m.z) use(0, 0);
          else {
            q.endAt = 0.001;
            tick();
          }
          check(m.won, 'victory');
          return photo;
        }
      }, mode);
      if (data && process.env.SNAP)
        fs.writeFileSync(process.env.SNAP + '/boss' + (mode - 122) + '.jpg', Buffer.from(data, 'base64'));
    }
    assert.deepEqual(errors, []);
    console.log('Three chapters, five presses, 17 weapons, lab, city, mall and Dead Shift clears');
  } finally {
    await browser.close();
  }
})();
