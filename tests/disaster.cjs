// Host-side rendering coverage for all series and all world overrides.
// Ordinary inputs and the PeerJS suites independently check real gameplay.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const local = pathToFileURL(process.argv[2] || 'dist/index.html').href;
const w = +(process.env.W || 660),
  h = +(process.env.H || 420);
(async () => {
  const { disasters, disasterFor, firstDisaster } = await import('../src/disasterData.js');
  const selected = disasters
    .map((_, i) => firstDisaster + i)
    .filter(
      (n) =>
        n >= +(process.env.START || 254) &&
        n <= +(process.env.END || 316) &&
        (!process.env.ONLY || process.env.ONLY.split(',').includes(String(n))),
    );
  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--disable-audio-output', '--disable-audio-input', '--mute-audio'],
  });
  const errors = [];
  try {
    const page = await browser.newPage({
      viewport: { width: w, height: h },
      hasTouch: !!process.env.TOUCH,
      isMobile: !!process.env.TOUCH,
    });
    page.setDefaultTimeout(50000);
    page.on('pageerror', (e) => {
      console.log(e.stack?.slice(0, 460));
      errors.push(e.message);
    });
    page.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('NaN')) {
        errors.push(m.text());
        console.log(m.text().slice(0, 235));
      }
    });
    await page.goto((process.env.LIVE || local) + '?series=' + selected[0]);
    await page.waitForFunction(
      (id) =>
        window.__FCC &&
        document.querySelector('#festival')?.open &&
        +document.querySelector('#lpmode').value === id,
      selected[0],
    );
    await page.evaluate(() => {
      __FCC.manual = true;
      __FCC.quality = 'low';
    });
    for (const mode of selected) {
      const spec = disasterFor(mode);
      if (!spec) throw Error('Invalid mode ' + mode);
      const arena = process.env.TOUR ? ((mode - 254) % 12) + 1 : +(process.env.WORLD || 0);
      await page.evaluate(
        ({ mode, arena, late }) => {
          const g = __FCC;
          if (g.state === 'play') g.gameOver(false);
          if (!document.getElementById('festival').open) document.getElementById('leagueOpen').click();
          function choose(id, k) {
            const sel = document.getElementById(id);
            sel.value = String(k);
            sel.dispatchEvent(new Event('change', { bubbles: true }));
            if (+sel.value !== k) throw Error('Cannot select ' + id + ' ' + k + ' for ' + mode);
          }
          choose('lpmode', mode);
          choose('lpworld', arena);
          choose('lparm', (mode - 254) % 18);
          choose('lpmutation', (mode - 254) % 14);
          const box = document.getElementById('festival');
          if (box.scrollWidth > box.clientWidth + 1)
            throw Error('Menu overflow ' + box.scrollWidth + ' vs ' + box.clientWidth);
          if (late && [286, 290].includes(mode)) {
            const slot = +document.getElementById('lpslot').value;
            const records = [0, 0, mode === 286 ? 6 : 0, 0, 0, 0, mode === 290 ? 99 : 0];
            localStorage.setItem('why-everything-v1-' + slot, JSON.stringify({ records, seed: 3 }));
          }
          document.getElementById('lpPlay').click();
        },
        { mode, arena, late: !!process.env.LATE },
      );
      await page.waitForFunction((r) => __FCC.state === 'play' && __FCC.mad?.apoc.mode === r, mode);
      const result = await page.evaluate(
        ({ mode, wide, full, late, tour, awards, cinema, ballot }) => {
          const g = __FCC,
            m = g.mad,
            o = m.orbit,
            q = o.q;
          const b = q.crew[0],
            world = o.view.world;
          if (!b.signed || b.tool !== (mode - 254) % 18 || b.power[0] !== (mode - 254) % 14)
            throw Error('Wrong equipment ' + [mode, b.signed, b.tool, b.power[0]]);
          g.god = true;
          const draw = () => {
            g.render();
            if (!document.getElementById('edHud') || !document.getElementById('edTitle').innerText)
              throw Error('No interface');
            world.art.traverseVisible((x) => {
              if (!x.matrixWorld.elements.every(Number.isFinite))
                throw Error('Bad pose in ' + mode + ' at ' + x.id);
            });
            if (world.history.size > 600) throw Error('Unbounded scene');
          };
          g.step(0.04);
          draw();
          if (cinema) {
            for (let n = 0; n < Math.ceil(cinema / 0.04); n++) g.step(0.04);
            draw();
          }
          if (ballot) {
            o.sim.score(b, q.goal);
            g.step(0.03);
            draw();
            if (!q.poll || document.querySelector('.edPoll').hidden)
              throw Error('No checkpoint ballot on ' + mode);
          }
          if (late && [286, 290].includes(mode) && q.boss.finale !== (mode === 286 ? 'check' : 'moon'))
            throw Error('Missing finale ' + mode);
          if (tour) {
            for (let i = 0; i < 4; i++) {
              const a = q.landmarks[i];
              b.x = a.x;
              b.z = a.z;
              o.sim.utility(b, 7);
              g.step(0.04);
              draw();
            }
            for (let j = 0; j < 570; j++) {
              g.step(0.04);
              if (j % 125 === 0) draw();
            }
            draw();
          }
          if (full) {
            for (let i = 0; i < 82; i++) g.step(0.044);
            draw();
            if (q.boss.hp) {
              for (let i = 0; i < 3; i++) {
                // Walk all visible phase states and their animated controls.
                const x = q.boss;
                x.form = false;
                x.fired++;
                x.intro = 0;
                x.invul = 0;
                o.sim.bossHit(b, 40000);
                g.step(0.04);
                draw();
              }
            }
            for (let j = 0; j < 12; j++) o.sim.catastrophe(j, b);
            for (let i = 0; i < 15; i++)
              o.sim.spawn(i, { x: 5 * Math.cos(i), z: 5 * Math.sin(i) }, i % 4 === 0);
            g.step(0.05);
            draw();
            for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) {
              b.role = i;
              b.ghost = true;
              draw();
            }
            b.ghost = false;
            draw();
          }
          if (awards) {
            for (let i = 1; i < awards; i++) {
              const pilot = (q.crew[i] = structuredClone(b));
              pilot.id = i;
            }
            for (const u of Object.values(q.crew)) {
              Object.assign(u, {
                breaks: u.id === 2 ? 3 : 1,
                air: u.id === 3 ? 4 : 0,
                ko: u.id === 4 ? 4 : 0,
                hp: u.id === 5 ? 100 : 30,
                revives: u.id === 1 ? 1 : 0,
                deaths: u.id === 0 ? 3 : 0,
                stars: u.id === 7 ? 5 : 0,
                builds: u.id === 6 ? 12 : 0,
                points: 100 - u.id,
              });
            }
            q.success = true;
            q.top = 0;
            q.result = 'A very close call';
            q.finished = true;
            q.celebrate = 0.1;
            m.s.t = 1.07;
            draw();
            if (!world.history.has('podium' + (awards - 1)) || world.stage.root.visible)
              throw Error('Awards missing');
          }
          if (document.querySelectorAll('#edHud').length !== 1) throw Error('Duplicate HUD');
          return [q.mode, q.undead, q.map, g.r.info.render.calls, g.r.info.render.triangles, b.signed];
        },
        {
          mode,
          wide: w > 600,
          full: !!process.env.FULL,
          late: !!process.env.LATE,
          tour: !!process.env.TOUR,
          awards: +(process.env.AWARDS || 0),
          cinema: +(process.env.CINEMA || 0),
          ballot: !!process.env.POLL,
        },
      );
      assert.equal(result[0], mode);
      assert.equal(result[1], spec.kind === 'zombies');
      if (arena) assert.equal(result[2], arena - 1);
      assert(result[3] > 0 && result[4] > 500);
      assert.deepEqual(errors, []);
      if (process.env.POLL) {
        const choice = page.locator('.edChoices button').last();
        await choice.tap();
        await page.evaluate(() => {
          __FCC.step(0.03);
          __FCC.render();
        });
        assert.equal(await choice.getAttribute('aria-pressed'), 'true');
        assert.equal(await choice.locator('svg').count(), 1);
        assert.ok(
          await page.evaluate(() => {
            const e = document.querySelector('.edPoll');
            return e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1;
          }),
        );
      }
      if (process.env.SHOTS) {
        // Guide illustrations come directly from a rendered, verified game.
        if(process.env.GALLERY)await page.evaluate(()=>{
          const g=__FCC
          g.mad.orbit.view.hud.root.style.visibility='hidden'
          const toast=document.querySelector('#progToast')
          if(toast)toast.style.visibility='hidden'
          g.render()
        })
        await page.screenshot({quality:process.env.GALLERY?90:80,path: process.env.SNAP + '/mode-' + mode + '.jpg' });
      }
      console.log('Rendered', ...result.slice(0, 5));
    }
    await page.evaluate(() => {
      __FCC.gameOver(false);
      if (document.getElementById('edHud')) throw Error('HUD survived ending');
    });
    assert.deepEqual(errors, []);
    console.log('RENDERED ALL', selected.length);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
