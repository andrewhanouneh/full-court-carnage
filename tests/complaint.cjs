// Campaign regression with accelerated combat. Do not enable system playback.
const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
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
    for (const mode of (
      process.env.ACT || '189,190,174,175,176,177,178,191,192,193,194,195,196,197,198,199,200,201,202,203,204'
    )
      .split(',')
      .map(Number)) {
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
          q = a.s.why,
          p = g.player;
        g.god = true;
        g.manual = true;
        g.paused = false;
        const check = (v, k) => {
          if (!v) throw Error(r + ' ' + k);
        };
        const u = m.me,
          s = a.s;
        const use = (x, z) => {
          p.pos.set(x, 0, z);
          p.vel.set(0, 0, 0);
          u.actionAt = u.useAt = 0;
          a.send(8);
        };
        const pic = () => {
          g.vm.root.visible = false;
          g.cam.fov = 43;
          g.cam.updateProjectionMatrix();
          g.render();
          return g.canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
        };
        const photos = {};
        if (r === 189 || r === 190) {
          check(q.fleet.length === 12, 'fleet');
          if (r === 189) {
            u.cash = 700;
            use(0, -64);
            check(q.levels[0] === 1 && a.stats.town189[0] === 1, 'saved business');
            for (let j = 0; j < 12; j++) {
              const car = q.fleet[j];
              p.pos.set(car.x, 0, car.z);
              check(a.boardFleet(0), 'enter ' + j);
              a.fleetTick(0.02);
              check(a.boardFleet(0), 'leave');
            }

            for (let j = 0; j < 15; j++) {
              g.step(0.04);
              g.cam.position.set(0, 5, 1);
              g.cam.lookAt(0, 5, -16);
              photos['world' + q.theme] = pic();
              q.warpAt = 0;
              use(-18, 0);
            }
            check(q.theme === 5, 'portals');
            for (let j = 0; j < 15; j++) {
              u.gun = j;
              u.actionAt = u.gunAt = 0;
              a.send(11);
              check(u.gunAt > 0, 'gun ' + j);
            }
            for (let j = 0; j < 10; j++) a.grant(0, j);
            check(u.genes.length === 3, 'slots');
          }
          use(0, 0);
          check(q.chain === 0, 'chain');
        }
        if (r >= 174 && r <= 178) {
          for (let i = 0; i < a.required(); i++) {
            if (r === 175 && !s.seats.includes(0)) {
              const c = q.fleet[0];
              p.pos.set(c.x, 0, c.z);
              a.boardFleet(0);
            }
            use(q.x, q.z);
          }
          check(q.team >= a.required(), 'quota ' + q.team);
        }
        let seen = false;
        for (let j = 0; j < 6000 && g.state === 'play'; j++) {
          g.step(0.05);
          for (const c of [...g.clowns]) {
            if (c.dead) continue;
            if (c.type === 'boss' && !seen) {
              seen = true;
              check(c.lgModel, 'boss rig');
              if (r >= 191 && r <= 197) {
                c.pos.set(0, 4, 2);
                c.c.root.scale.setScalar(2.15);
                c.c.root.position.copy(c.pos);
                c.c.root.rotation.y = 0;
                g.cam.position.set(1.12, 6.1, 7.7);
                g.cam.lookAt(0, 5.8, 2);
                photos['appeal' + q.chief] = pic();
              }
              for (let i = 0; i < 3; i++) {
                s.attack = 0;
                c.hp = c.max * (1 - i * 0.4);
                a.comicEnemy(c, 0, p, true, 4);
              }
            }
            g.damage(c, 20000, { by: 0, gun: true, gid: 0 });
          }
        }
        check(
          m.won,
          'stopped ' + [m.t, g.state, q.game, q.chain, q.bossDown, g.z?.round, g.z?.left, q.team, m.winner],
        );
        check(document.querySelector('#ovXp details'), 'newspaper');
        if (r === 189) {
          const detail = document.querySelector('#ovXp details');
          detail.open = true;
          detail.querySelector('button').click();
          check(detail.querySelector('canvas'), 'replay');
        }
        if (r >= 189) check(seen, 'boss spawn');
        return photos;
      }, mode);
      if (process.env.SNAP)
        for (const [name, bytes] of Object.entries(data))
          require('node:fs').writeFileSync(
            process.env.SNAP + '/' + name + '.jpg',
            Buffer.from(bytes, 'base64'),
          );
      assert.deepEqual(errors, []);
    }
    console.log('Complaint endings passed');
  } finally {
    await browser.close();
  }
})();
