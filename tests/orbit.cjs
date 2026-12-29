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
    for (let r = 205; r <= 212; r++) {
      console.log('launch', r);
      await p.goto(root + '?series=' + r);
      await p.waitForFunction(
        (n) => document.querySelector('#festival')?.open && +document.querySelector('#lpmode').value === n,
        r,
      );
      if (r === 205) {
        await p.locator('#planetFiles summary').click();
        await p.getByRole('button', { name: 'New planet', exact: true }).click();
        const d = p.waitForEvent('download');
        await p.getByRole('button', { name: 'Export planet', exact: true }).click();
        const dl = await d;
        await p.locator('#planetFiles input').setInputFiles(await dl.path());
        await p.waitForFunction(() => document.querySelector('#planetFiles p').textContent.includes('Day 0'));
        await p.locator('#planetFiles summary').click();
      }
      await p.click('#lpPlay');
      await p.waitForFunction(() => __FCC.mad?.orbit && __FCC.mad.t > 0.22);
      if (r === 205) {
        await p.keyboard.press('k');
        await p.waitForFunction(() => __FCC.mad.s.planet.crew[0].ride);
        await p.keyboard.press('k');
        await p.waitForFunction(() => !__FCC.mad.s.planet.crew[0].ride);
        await p.keyboard.down('w');
        await p.waitForFunction(() => __FCC.mad.s.planet.crew[0].speed > 2);
        await p.keyboard.up('w');
        assert.equal(await p.evaluate(() => __FCC.clipR.r.stream.getAudioTracks().length), 0);
      }
      const result = await p.evaluate((r) => {
        const g = __FCC,
          m = g.mad,
          o = m.orbit,
          q = o.q,
          b = q.crew[0],
          c = q.city;
        g.god = true;
        g.manual = true;
        function step(k = 0, fire = false, y = 0) {
          if (g.state !== 'play') return;
          o.receive(0, { buttons: k, fire, y });
          m.s.t += 0.05;
          o.advance(0.05);
        }
        function visit(i) {
          const n = o.view.towns[i].site.parent.position.clone().normalize();
          b.n = n.toArray();
          b.f = n.clone().set(1, 0, 0).projectOnPlane(n).normalize().toArray();
          if (Math.abs(n.x) > 0.98) b.f = [0, 1, 0];
          b.speed = 0;
        }
        function check(ok, msg) {
          if (!ok) throw Error(r + ' ' + msg);
        }
        check(m.z === [206, 208, 210, 211].includes(r), 'playlist');
        step(8, false, 1);
        check(b.h > 0 && b.speed > 0, 'jump');
        for (let i = 0; i < 65; i++) step(0, true);
        check(b.h === 0, 'land');
        for (let i = 0; i < 5; i++) o.summon(0, i === 1);
        if (r === 212) step(0, true);
        g.render();
        const jpg = g.canvas.toDataURL('image/jpeg', 0.93);
        if (r <= 206) {
          for (let i = 1; i < 7; i++) {
            visit(i === 6 ? 7 : i);
            step(1);
            for (let j = 0; j < 10; j++) step();
          }
          check(c.towns.filter((x) => x.side === 1).length >= 7, 'build');
          if (m.z) {
            g.god = false;
            b.hp = 1;
            q.mobs[0].n = b.n;
            q.mobs[0].attack = 0;
            step();
            check(!b.hp, 'knockout');
            g.god = true;
            for (let i = 0; i < 68; i++) step();
            check(b.dead, 'undead');
            visit(0);
            step(1);
            check(!b.dead, 'cured');
          }
          for (let j = 0; j < 5000 && g.state === 'play'; j++) step(0, true);
        } else if (r <= 210) {
          step(4);
          for (let j = 0; j < (r <= 208 ? 8 : 4); j++) {
            visit(q.target);
            step(1);
            for (let i = 0; i < 10; i++) step(0, true);
          }
          if (r >= 209) {
            visit(0);
            step(1);
            check(c.vault === 4, 'bank');
          }
        } else if (r === 211) {
          for (let i = 0; i < 3000 && g.state === 'play'; i++) step(i % 20 === 0 && b.xp >= 3 ? 3 : 0, true);
        } else {
          visit(6);
          for (let i = 0; i < 200; i++) step(0, true);
        }
        check(
          g.state === 'over' && m.won,
          'finish ' + [q.wave, q.left, q.mobs.length, q.legs, b.ko, q.target, g.state, m.winner],
        );
        check(JSON.parse(localStorage.getItem('why-orbit-v1-' + r))?.format === 1, 'saved');
        return { jpg, title: m.winner };
      }, r);
      if (process.env.SNAP)
        require('fs').writeFileSync(
          process.env.SNAP + '/mode' + r + '.jpg',
          Buffer.from(result.jpg.split(',')[1], 'base64'),
        );
      if (r === 205) {
        const v = p.locator('#ovXp video');
        await v.waitFor({ state: 'attached' });
        await v.evaluate(async (el) => {
          el.parentElement.open = true;
          await el.play();
        });
        await p.waitForFunction(() => document.querySelector('#ovXp video').videoWidth > 0);
      }
      console.log(result.title);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
