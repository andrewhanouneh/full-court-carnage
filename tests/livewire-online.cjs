// Mixed squads use the production host/guest protocol. Clients run in separate
// isolated Linux browser contexts and the default broker is local to this test.
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
assert(process.platform === 'linux' && fs.existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
const count = Number(process.env.PLAYERS || 2);
const modes = (process.env.ONLY || '254,255,268,294').split(',').map(Number);
const width = Number(process.env.WIDTH || 1104);
const errors = [];
const knockout = process.env.GHOST === 'guest' ? 1 : process.env.GHOST === 'host' ? 0 : -1;
const jumper = knockout === 1 ? 0 : 1;
if (process.env.GHOST_EXIT) assert(knockout === 1 && modes.length === 1);
if (process.env.GHOST) assert(process.env.ROPES && knockout >= 0 && count === 2);
let server, browser;
async function run() {
  const { modes: catalog } = await import('../src/leagueData.js');
  const port = process.env.LIVE
    ? ''
    : await new Promise((resolve, reject) => {
        const app = PeerServer({ host: '127.0.0.1', port: 0, path: '/' }, (s) => {
          server = s;
          resolve(s.address().port);
        });
        app.on('error', reject);
      });
  const url =
    process.env.LIVE ||
    pathToFileURL(process.argv[2] || 'dist/site/play/index.html').href + '?server=127.0.0.1:' + port;
  browser = await chromium.launch({
    headless: true,
    args: ['--mute-audio', '--disable-audio-output', '--disable-audio-input'],
  });
  const pages = [];
  const all = async (fn, arg) => Promise.all(pages.map((p) => p.evaluate(fn, arg)));
  const wait = async (fn, arg) => Promise.all(pages.map((p) => p.waitForFunction(fn, arg)));
  for (let i = 0; i < count; i++) {
    const p = await browser.newPage({
      viewport: { width: i === 1 ? 390 : width, height: 810 },
      hasTouch: (!!process.env.FIT || knockout === 1) && i === 1,
      isMobile: (!!process.env.FIT || knockout === 1) && i === 1,
      reducedMotion: i === 1 ? 'reduce' : 'no-preference',
    });
    p.setDefaultTimeout(85000);
    p.on('pageerror', (e) => {
      console.error(i, e.stack?.slice(0, 480));
      errors.push(e.message);
    });
    p.on('console', (e) => {
      if (
        (e.type() === 'warning' && e.text().startsWith('net ')) ||
        (e.type() === 'error' && !e.text().includes('favicon'))
      ) {
        console.log('page', i, e.text().slice(0, 180));
        errors.push(e.text().slice(0, 160));
      }
    });
    if ((process.env.FIT || process.env.ROPES) && i === 1)
      await p.addInitScript(() => localStorage.setItem('why-disaster-guide', 'es'));
    await require('./manual-client.cjs')(p);
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__FCC?.state === 'menu');
    if (process.env.ROPES) await p.evaluate(require('./ghost-crew.cjs').armRopes, knockout);
    else
      await p.evaluate(() => {
        const g = __FCC;
        g.manual = true;
        window.clock = setInterval(() => {
          if (g.state !== 'play') return;
          g.step(0.032);
        }, 32);
      });
    pages.push(p);
  }
  const host = pages[0];
  const open = () => document.getElementById('bOnline').click();
  await host.evaluate((mode) => {
    document.getElementById('leagueOpen').click();
    const sel = document.getElementById('lpmode');
    sel.value = mode;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    document.getElementById('whyHost').click();
  }, modes[0]);
  await host.waitForFunction(() => __FCC.net.on && __FCC.net.host);
  const code = await host.evaluate(() => __FCC.net.code);
  await host.selectOption('#botFill', '8');
  await host.selectOption('#botLevel', '2');
  await host.check('#botSub');
  await host.locator('#lbList button[data-seat="1"]').press('Enter');
  await host.locator('#botDraft [data-bot="3"]').press('Enter');
  assert.equal(await host.evaluate(() => __FCC.net.mates.get(1).bot), 3);
  // Leave a second choice open as a real guest arrives. The stale picker
  // must disappear, and the medic should move to another available slot.
  await host.locator('#lbList button[data-seat="1"]').press('Enter');
  await host.waitForSelector('#botDraft[open]');
  for (let i = 1; i < count; i++) {
    const p = pages[i];
    await p.evaluate(open);
    await p.fill('#lbIn2', code);
    await p.keyboard.press('Enter');
    await p.waitForFunction((i) => __FCC.net.on && __FCC.net.id === i && __FCC.net.mates.size === 7, i);
  }
  await wait((n) => __FCC.net.bench.active.length === 8 - n, count);
  assert.equal(await host.evaluate(() => __FCC.net.links.size), count - 1);
  assert.equal(await pages[1].evaluate(() => document.querySelector('#botDesk').hidden), true);
  await host.waitForSelector('#botDraft[open]', { state: 'detached' });
  if (count < 8) {
    await wait(() => __FCC.net.bench.active.some((x) => x.bot === 3));
    await host.locator('#lbList button.lbp.bot').first().press('Enter');
    await host.locator('#botDraft [data-bot="3"]').press('Enter');
    await wait((id) => __FCC.net.mates.get(id)?.bot === 3, count);
  }
  assert.equal(await pages[1].locator('#lbList button.lbp.bot').count(), 0);
  const roster = await all(() => __FCC.net.bench.active.map((m) => [m.id, m.bot, m.name]).sort());
  for (const r of roster) assert.deepEqual(r, roster[0]);
  console.log('Mixed lobby', count, 'people', 8 - count, 'bots', process.env.LIVE ? 'public' : 'local');
  if (process.env.SNAP)
    for (const [i, p] of pages.slice(0, 2).entries())
      await p.screenshot({ path: process.env.SNAP + '/room-' + i + '.jpg', quality: 90 });
  for (const mode of modes) {
    const kind = catalog[mode][1];
    const room = kind === 'match' ? 'coop' : kind;
    console.log('start', mode, room);
    await host.evaluate(
      ({ mode, room }) => {
        const g = __FCC;
        if (g.state === 'play') g.gameOver(true);
        if (g.state === 'over') g.again();
        g.tourConfig = { league: { mode, rate: 1, forecast: 6, arm: 4, slot: 0 } };
        g.net.setMode(room);
        g.net.start();
      },
      { mode, room },
    );
    await wait(
      ({ mode, n, kind }) => {
        const g = __FCC,
          q = g.mad?.s.planet;
        return (
          g.state === 'play' &&
          g.mode === kind &&
          g.mad?.apoc.mode === mode &&
          (mode < 205 ||
            (q?.ticked &&
              Object.values(q.crew).length === 8 &&
              Object.values(q.crew).filter((b) => Number.isInteger(b.bot)).length === 8 - n &&
              (mode < 254 || Object.values(q.crew).every((b) => b.signed))))
        );
      },
      { mode, n: count, kind },
    ).catch(async (e) => {
      console.log(
        'missing',
        mode,
        JSON.stringify(
          await all(() => {
            const g = __FCC,
              m = g.mad,
              q = m?.s.planet,
              team = Object.values(q?.crew || {});
            return [
              g.state,
              m?.apoc?.mode,
              q?.ticked,
              team.length,
              team.map((b) => b.bot),
              team.map((b) => b.signed),
              m?.orbit?.wire?.seq,
              g.net.bench.active.length,
            ];
          }),
        ),
      );
      throw e;
    });
    if (mode >= 254) {
      await host.waitForFunction(() =>
        [...__FCC.mad.orbit.pilots.pilots.values()].every((s) => s.moves + s.actions + s.shots >= 3),
      );
      const current = await all(() => {
        const g = __FCC,
          q = g.mad.s.planet;
        return [
          q.mode,
          Object.values(q.crew).map((b) => [b.id, b.bot ?? null, b.role]),
          g.net.bench.active.length,
        ];
      });
      for (const r of current) assert.deepEqual(r, current[0]);
      console.log('all peer views agree', mode, current[0][2]);
      if (process.env.FIT) await require('./fit-room.cjs')({ pages, all, wait, mode });
      if ((mode === 254 || mode === 255) && count < 8) {
        await host.evaluate(() => __FCC.net.bench.tactic('hold'));
        await wait(() => __FCC.net.bench.config.tactics === 'hold');
        await host.waitForFunction(() =>
          [...__FCC.mad.orbit.pilots.formation.values()].some((p) => p.job === 'wait'),
        );
        const signals = await pages[1].evaluate(() => {
          const bench = __FCC.net.bench;
          return [bench.call(), !!bench.call()];
        });
        assert.deepEqual(
          signals,
          [true, false],
          'First call in this match must reach the host. Repeated calls are throttled.',
        );
        await host.waitForFunction(() =>
          [...__FCC.mad.orbit.pilots.formation.values()].some((p) => p.order === 'rally'),
        );
        await host.evaluate(() => __FCC.net.bench.tactic('mix'));
        await wait(() => __FCC.net.bench.config.tactics === 'mix');
        console.log('host order + guest rally', mode);
        if (process.env.STUNTS === '1') {
          const { route, previous } = await host.evaluate(() => {
            const o = __FCC.mad.orbit.sim,
              q = o.q;
            o.sideShow.roll(
              o,
              Object.values(q.crew).filter((b) => !Number.isInteger(b.bot)),
              5,
            );
            return { route: q.dare.route, previous: q.city.medals || 0 };
          });
          assert.equal(route.length, 3);
          for (let i = 0; i < route.length; i++) {
            await host.evaluate((pt) => {
              const b = __FCC.mad.orbit.sim.q.crew[1];
              Object.assign(b, { x: pt.x, z: pt.z, vx: 0, vz: 0, h: 0, v: 0 });
            }, route[i]);
            await wait((step) => __FCC.mad.orbit.q.dare?.steps?.[1] === step, i + 1);
            const statuses = await all(() => {
              const q = __FCC.mad.orbit.q,
                d = q.dare;
              return [d.kind, d.steps[0], d.steps[1], d.leader, !!d.won, q.city.medals || 0];
            });
            for (const status of statuses)
              assert.deepEqual(status, [5, 0, i + 1, 1, i === 2, i === 2 ? previous | 32 : previous]);
          }
          console.log('PASS individual gate sync, guest won the bonus on all peers', mode);
        }
      }
    } else if (mode >= 205)
      await host.waitForFunction(() =>
        [...__FCC.net.bench.active].every((m) => !!__FCC.mad.orbit.inputs[m.id]),
      );
    else
      await host.waitForFunction(() => {
        const coach = __FCC.net.bench.coach;
        return coach && [...coach.states.values()].some((s) => s.moves > 1);
      });
    if ((mode === 225 || mode === 226) && process.env.ROPES) {
      await wait((id) => {
        const q = __FCC.mad.s.planet;
        return q.ropes?.lanes.length === 2 && (id < 0 || q.crew[id].ghost);
      }, knockout);
      const ropes = await all(() => {
        const g = __FCC;
        g.render();
        const q = g.mad.s.planet,
          r = q.ropes;
        return [
          q.crew[g.mad.id].ghost,
          q.boss.phase,
          q.boss.hp,
          Math.ceil(q.boss.max / 3),
          r?.lanes.length,
          document.querySelector('#whyLive')?.textContent,
          document.querySelector('#whyNames .mine:not([hidden])')?.textContent,
          [...document.querySelectorAll('#whyNames span:not([hidden])')].map((e) => e.textContent),
        ];
      });
      for (const [i, [out, phase, hp, threshold, waves, prompt, mine, badges]] of ropes.entries()) {
        assert.deepEqual([phase, hp, waves], [2, threshold, 2]);
        assert.equal(!!out, i === knockout, 'check the actual state of each player');
        if (out) {
          assert.match(prompt, i === 1 ? /Mantén ASUSTAR para volver/ : /Hold H to revive/);
          assert.match(prompt, i === 1 ? /Vuelves en [0-9]+s/ : /Back in [0-9]+s/);
          assert.match(prompt, i === 1 ? /La cuerda no te daña/ : /Ropes pass through you/);
          assert.doesNotMatch(prompt, /H fire|H disparar|Double Dutch|Doble salto|Hold H to fight|K fuse/);
        } else assert.match(prompt, i === 1 ? /Doble salto/ : /Double Dutch/);
        assert.equal(mine, i === 1 ? 'TÚ' : 'YOU');
        if (!i) assert(badges.some((text) => text.startsWith('BOT ')));
      }
      if (process.env.SNAP)
        await Promise.all(
          pages.map((p, i) =>
            p.screenshot({ path: process.env.SNAP + '/rope-' + mode + '-' + i + '.jpg', quality: 94 }),
          ),
        );
      if (process.env.GHOST_EXIT) {
        await require('./ghost-crew.cjs').quitGhost(pages, mode);
        assert.deepEqual(errors, []);
        return;
      }
      if (knockout >= 0) await require('./ghost-crew.cjs').comeback(pages, all, wait, mode, knockout);
      await wait((mode) => window.swings[mode]?.cleared >= 1 && __FCC.state === 'over', mode);
      const reports = await all((mode) => window.swings[mode], mode);
      assert.deepEqual(reports[0].counts, [1, 2]);
      assert.deepEqual(reports[1].counts, [1, 2]);
      assert.equal(reports[1 - jumper].attempts.length, 0);
      assert.equal(reports[jumper].attempts.length, 3);
      assert.deepEqual(
        reports.map((r) => r.cleared),
        [reports[0].cleared, reports[0].cleared],
      );
      const [win, elapsed, clears] = await host.evaluate((id) => {
        const m = __FCC.mad,
          q = m.s.planet;
        return [q.cleared, m.t - q.start, q.crew[id].hops];
      }, jumper);
      assert(win && elapsed >= 8 && elapsed < 100 && clears === reports[0].cleared);
      console.log(
        'PASS shared Double Dutch',
        mode,
        'seconds',
        elapsed.toFixed(2),
        jumper === 1 ? 'guest skips' : 'host skips',
        clears,
      );
    }
    if ((mode === 239 || mode === 240) && process.env.FRIENDS) {
      // Follow one unassisted delivery on the real guest snapshots.
      const initial = await host.evaluate(() => __FCC.mad.s.planet.pad);
      await wait(() => {
        const q = __FCC.mad.s.planet,
          shot = q.toss;
        if (!shot || !Number.isInteger(q.crew[shot.pilot]?.bot)) return false;
        const rider = shot.passenger === -1 ? q.npc : q.crew[shot.passenger];
        return (shot.passenger === -1 || Number.isInteger(rider?.bot)) && rider.h > 0.15 && q.done === 0;
      });
      if (process.env.SNAP) {
        await Promise.all(
          pages.slice(0, 2).map(async (p, i) => {
            await p.evaluate(() => __FCC.render());
            await p.screenshot({ path: process.env.SNAP + '/dunk-' + mode + '-' + i + '.jpg', quality: 90 });
          }),
        );
      }
      await wait(() => __FCC.mad.s.planet.done >= 1);
      const views = await all(() => {
        const q = __FCC.mad.s.planet;
        return [q.done, q.pad, q.crew[0].h, q.crew[1].h];
      });
      for (const [score, pad, a, b] of views) {
        assert.equal(score, 1);
        assert.notDeepEqual(pad, initial);
        assert(a < 1 && b < 1, 'Human passengers were moved');
      }
      console.log('PASS synchronized flight, safe human seats and rotating goal', mode);
    }
    if (process.env.SNAP && mode === modes[0]) {
      await host.evaluate(() => __FCC.render());
      await host.screenshot({ path: process.env.SNAP + '/room-match.jpg', quality: 86 });
    }
    assert.deepEqual(errors, []);
  }
  if (process.env.RESCUE) {
    assert(count >= 2 && !process.env.LIVE);
    const heir = pages[1];
    await heir.evaluate(() => {
      for (let i = 0; i < 3; i++)
        localStorage.setItem('why-everything-v1-' + i, JSON.stringify({ wins: 987 + i }));
    });
    await host.evaluate(() => __FCC.net.close());
    await heir.waitForFunction(() => document.querySelector('#roomReturn') && !__FCC.net.on);
    assert(await heir.isDisabled('#roomRehost'));
    assert(await heir.isDisabled('#roomPractice'));
    const outcome = await heir.evaluate(() =>
      [0, 1, 2].map((i) => JSON.parse(localStorage.getItem('why-everything-v1-' + i)).wins),
    );
    assert.deepEqual(outcome, [987, 988, 989]);
    await heir.selectOption('#roomCity', '2');
    if (process.env.SNAP) await heir.screenshot({ path: process.env.SNAP + '/resume.jpg', quality: 91 });
    await heir.check('#roomConsent');
    const local = process.env.RESCUE === 'offline';
    await heir.click(local ? '#roomPractice' : '#roomRehost');
    await heir.waitForFunction(() => __FCC.net.host && __FCC.net.on);
    const restored = await heir.evaluate(() => [
      __FCC.net.code,
      __FCC.tourConfig.league.mode,
      __FCC.tourConfig.league.slot,
      JSON.parse(localStorage.getItem('why-everything-v1-2')).wins,
      JSON.parse(localStorage.getItem('why-everything-v1-2-undo-transfer')).before[0],
      !!localStorage.getItem('why-everything-v1-0-guest'),
    ]);
    assert.equal(restored[1], modes.at(-1));
    assert.equal(restored[2], 2);
    assert.notEqual(restored[3], 989);
    assert.equal(JSON.parse(restored[4]).wins, 989);
    assert(restored[5]);
    if (local) assert.equal(restored[0], '');
    else {
      assert(restored[0] && restored[0] !== code);
      if (count > 2) {
        const friend = pages[2];
        await friend.waitForFunction(() => !__FCC.net.on);
        await friend.fill('#lbIn2', restored[0]);
        await friend.keyboard.press('Enter');
        await friend.waitForFunction(() => __FCC.net.on && __FCC.net.id === 1);
      }
      await heir.selectOption('#botFill', '4');
    }
    await heir.click('#bGo');
    await heir.waitForFunction(
      (m) =>
        __FCC.state === 'play' &&
        __FCC.mad?.orbit?.q?.mode === m &&
        __FCC.mad.orbit.q.ticked &&
        Object.values(__FCC.mad.orbit.q.crew).length === 4,
      modes.at(-1),
    );
    if (count > 2 && !local)
      await pages[2].waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.orbit?.q?.ticked);
    assert.deepEqual(errors, []);
    console.log('PASS guest checkpoint, protected host saves, new match', local ? 'offline' : 'rehosted');
    return;
  }
  const departed = count - 1,
    guest = pages.pop();
  await guest.evaluate(() => __FCC.net.close());
  await guest.close();
  await wait((id) => Number.isInteger(__FCC.net.mates.get(id)?.bot), departed);
  if (modes.at(-1) >= 254)
    await wait(
      (id) => Number.isInteger(__FCC.mad.orbit.q.crew[id]?.bot) && !__FCC.mad.orbit.q.crew[id]?.left,
      departed,
    );
  assert.equal(await host.evaluate(() => __FCC.net.links.size), count - 2);
  assert.deepEqual(errors, []);
  console.log('PASS mid-game sub retains seat, no fake data channels');
}
run()
  .catch((e) => {
    console.error(e.stack || e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server?.close();
    process.exit(process.exitCode || 0);
  });
