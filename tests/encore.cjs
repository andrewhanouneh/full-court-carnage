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
    for (const mode of [155, 155, 156, 157, 158]) {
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
        const check = (v, k) => {
          if (!v) throw Error(r + ' ' + k);
        };
        const tick = () => a.chaosTick(0.016);
        const use = (x, z) => {
          p.pos.set(x, 0, z);
          u.actionAt = u.useAt = 0;
          a.send(8);
        };
        const photos = {};
        if (q.blocks) {
          const spots = [
            [0, -64],
            [62, 0],
            [0, 65],
            [-63, 0],
          ];
          check(g.arena.terrain.plan.width === 83, 'outer city');
          if (r === 155 && sessionStorage.hasRun) {
            check(q.jobs === 4 && q.blocks.reduce((a, b) => a + b, 0) === 4, 'save');
            return {};
          }
          const car = q.fleet[0];
          p.pos.set(car.x, 0, car.z);
          check(a.boardFleet(0), 'enter');
          u.actionAt = 0;
          a.send(15);
          const load = q.loads.find((o) => o.by === 0);
          check(load, 'hook');
          u.hitchAt = u.actionAt = 0;
          a.send(15);
          check(load.by === -1 && load.vy > 0, 'toss');
          u.hitchAt = 0;
          a.send(15);
          load.x = load.z = 0;
          const cash = u.cash;
          a.cargoTick(0.016);
          check(load.until > m.t && u.cash === cash + 65, 'freight');
          a.boardFleet(0);
          for (let i = 0; i < 4; i++) {
            use(...spots[i]);
            check(u.parcel === i, 'pickup');
            use(...spots[u.destination]);
            check(q.jobs === i + 1 && u.parcel === -1, 'delivery');
            const [x, z] = spots[i];
            tick();
            g.cam.position.set(x * 0.76, 6, z * 0.76);
            g.cam.lookAt(x, 4, z);
            g.cam.fov = 47;
            g.cam.updateProjectionMatrix();
            g.vm.root.visible = false;
            g.render();
            if (r === 155) photos['civic' + i] = g.canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
          }
          q.sirenAt = 0;
          tick();
          check(q.incident >= 0, 'incident');
          for (let j = 0; j < 4; j++) {
            u.repair = 0;
            use(...spots[q.incident]);
          }
          check(q.incident === -1, 'rescue');
          if (r === 155) sessionStorage.hasRun = '1';
          use(0, 18);
          check(m.won, 'cash out');
          return photos;
        }
        for (let i = 0; i < 13; i++) {
          check(q.chapter === i && q.chief === i && a.built === s.place, 'chapter ' + i);
          tick();
          check(a.sceneCamera(g.cam, a.label()), 'camera');
          if (m.z) {
            g.zRound(i + 1);
            g.spawnBoss();
          } else {
            q.spawn = 0;
            tick();
          }
          check(g.boss?.lgModel, 'actual boss');
          for (let j = 0; j < q.need; j++) use(q.x, q.z);
          check(q.team === q.need && !q.transfer, 'objectives');
          const c = g.boss;
          c.dead = true;
          a.kill(c, { by: 0 });
          if (m.z) Object.assign(g.z, { left: 0, wait: 4 });
          tick();
          check(q.transfer, 'transfer');
          m.s.t += 5.2;
          tick();
        }
        check(m.won, 'finale');
        return photos;
      }, mode);
      if (process.env.SNAP)
        for (const [name, bytes] of Object.entries(data))
          fs.writeFileSync(process.env.SNAP + '/' + name + '.jpg', Buffer.from(bytes, 'base64'));
    }
    assert.deepEqual(errors, []);
    console.log('Open city, persistence, emergency dispatch and both thirteen-act endings passed');
  } finally {
    await browser.close();
  }
})();
