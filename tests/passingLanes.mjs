import assert from 'node:assert/strict';
import { PassingLanes } from '../src/passingLanes.js';

const VALID_JOBS = new Set(['cut', 'screen', 'safety', 'corner', 'crash']);
const RIM = { x: 0, z: -13.2 };
const hypot = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const p = (id, x, z, bot = true, role = 0, vx = 0, vz = 0) => ({ id, x, z, vx, vz, bot, role });
const hOf = (m, held = 0.5) => ({ id: m.id, x: m.x, z: m.z, vx: m.vx, vz: m.vz, bot: m.bot, held });
const d = (x, z, vx = 0, vz = 0) => ({ x, z, vx, vz });
const deepFreeze = (o) => {
  if (o && typeof o === 'object') {
    Object.freeze(o);
    for (const k of Object.keys(o)) deepFreeze(o[k]);
  }
  return o;
};

function assertInvariants(res, holder, team) {
  assert.ok(res.jobs instanceof Map, 'jobs must be a Map');
  assert.ok(Number.isFinite(res.pressure) && res.pressure >= 0 && res.pressure <= 1, 'pressure in [0,1]');
  assert.ok(Number.isFinite(res.lane) && res.lane >= 0 && res.lane <= 1, 'lane in [0,1]');
  assert.equal(res.outlet === null, res.lane === 0, 'lane is 0 iff outlet is null');
  if (!holder) {
    assert.equal(res.jobs.size, 0);
    assert.equal(res.outlet, null);
    assert.equal(res.pressure, 0);
    assert.equal(res.lane, 0);
    return;
  }
  assert.equal(res.jobs.has(holder.id), false, 'holder must not have off-ball job');
  const expectedBots = team.filter((m) => m.bot && m.id !== holder.id);
  assert.equal(res.jobs.size, expectedBots.length, 'jobs only for non-holder bots');
  const pts = [];
  for (const m of team) {
    if (!m.bot) assert.equal(res.jobs.has(m.id), false, 'humans must not get bot jobs');
  }
  for (const [id, j] of res.jobs.entries()) {
    assert.ok(VALID_JOBS.has(j.job), `valid job: ${j.job}`);
    assert.ok(Number.isFinite(j.x) && j.x >= -9 && j.x <= 9, `x in [-9,9]: ${j.x}`);
    assert.ok(Number.isFinite(j.z) && j.z >= -16 && j.z <= 16, `z in [-16,16]: ${j.z}`);
    pts.push({ id, ...j });
  }
  for (let i = 0; i < pts.length; i++) {
    for (let k = i + 1; k < pts.length; k++) {
      const sep = hypot(pts[i], pts[k]);
      assert.ok(sep >= 1.6 - 1e-9, `unique >=1.6m (${pts[i].id},${pts[k].id}): ${sep}`);
    }
  }
  if (res.outlet !== null) {
    assert.notEqual(res.outlet, holder.id, 'cannot pass to self');
    const target = team.find((m) => m.id === res.outlet);
    assert.ok(target, 'outlet must be alive teammate');
    const dist = hypot(holder, target);
    assert.ok(dist >= 2.2 && dist <= 13, `outlet distance 2.2..13m: ${dist}`);
  }
}

// 1. No holder -> all empty (including after active possession)
{
  const pl = new PassingLanes(7);
  const t0 = [p(1, 0, -2, false), p(2, 4, -5, true, 0)];
  assertInvariants(pl.plan(0, null, t0, [d(0, -1)]), null, t0);
  pl.plan(0.25, hOf(t0[0]), t0, []);
  const afterLoose = pl.plan(0.5, null, t0, [d(0, -1)]);
  assertInvariants(afterLoose, null, t0);
}

// 2. Human holder alone cannot pass to self
{
  const pl = new PassingLanes(11);
  const solo = [p(1, 0, -4, false, 0)];
  const r0 = pl.plan(0.25, hOf(solo[0]), solo, []);
  assertInvariants(r0, hOf(solo[0]), solo);
  assert.equal(r0.outlet, null);
  assert.equal(r0.lane, 0);
  assert.equal(r0.pressure, 0);
  const r1 = pl.plan(0.5, hOf(solo[0]), solo, [d(0, -2.5)]);
  assertInvariants(r1, hOf(solo[0]), solo);
  assert.equal(r1.outlet, null);
  assert.ok(r1.pressure > 0.5, `expected high pressure, got ${r1.pressure}`);
}

// 3. Eight players clustering under hoop: separation, bounds, roles, crash + safety, no short outlet
{
  const pl = new PassingLanes(19);
  const team = [
    p(1, 0.0, -13.2, false, 0),
    p(2, 0.05, -13.1, true, 1), // playmaker
    p(3, -0.05, -13.15, true, 2), // deep shooter
    p(4, 0.08, -13.25, true, 3), // medic
    p(5, -0.08, -13.2, true, 4), // big
    p(6, 0.02, -13.3, true, 0), // wing
    p(7, -0.03, -13.05, true, 5), // wing
    p(8, 0.04, -13.08, true, 6), // wing
  ];
  const res = pl.plan(0.25, hOf(team[0]), team, []);
  assertInvariants(res, hOf(team[0]), team);
  assert.equal(res.outlet, null, 'teammates <2.2m away cannot be outlets');
  assert.equal(res.jobs.get(5).job, 'crash', 'big should crash near rim');
  assert.ok(hypot(res.jobs.get(5), RIM) < 5.5, 'crash target must be near rim');
  assert.equal(res.jobs.get(3).job, 'corner', 'deep shooter should take corner');
  const safeties = [...res.jobs.values()].filter((j) => j.job === 'safety');
  assert.equal(safeties.length, 1, 'must assign one trailing safety when >=4 bots');
  assert.ok(safeties[0].z > -3, 'safety must trail away from attacking rim');
}

// 4. Role continuity and gradual route adjustment as holder moves
{
  const pl = new PassingLanes(23);
  const bots = [
    p(2, -2.5, -11.5, true, 4),
    p(3, -7.8, -9.5, true, 2),
    p(4, -0.5, 4.0, true, 3),
    p(5, 5.5, -4.5, true, 0),
  ];
  let prev = null;
  let totalCutShift = 0;
  for (let step = 0; step < 5; step++) {
    const holder = p(1, 2.0 + step * 0.45, -2.0 - step * 0.45, false, 0, 1.8, -1.8);
    const team = [holder, ...bots];
    const res = pl.plan(step * 0.25, hOf(holder, 0.25 * (step + 1)), team, []);
    assertInvariants(res, hOf(holder), team);
    assert.equal(res.jobs.get(2).job, 'crash');
    assert.equal(res.jobs.get(3).job, 'corner');
    assert.equal(res.jobs.get(4).job, 'safety');
    assert.equal(res.jobs.get(5).job, 'cut');
    if (prev) {
      for (const id of [2, 3, 4, 5]) {
        const move = hypot(res.jobs.get(id), prev.jobs.get(id));
        assert.ok(move < 2.2, `target for bot ${id} should adjust gradually, moved ${move}`);
      }
      totalCutShift += hypot(res.jobs.get(5), prev.jobs.get(5));
    }
    prev = res;
  }
  assert.ok(totalCutShift > 0.2, 'holder movement should gradually shift routes');
}

// 5. Backdoor cut when screened & deep shooter fades away from defender
{
  const h = p(1, -2, -2, false, 0);
  const teamCut = [h, p(2, 2.5, -11.5, true, 4), p(3, -5.5, -5.0, true, 0)];
  const openRes = new PassingLanes(31).plan(0.25, hOf(h), teamCut, []);
  const scrRes = new PassingLanes(31).plan(0.25, hOf(h), teamCut, [d(-3.8, -3.5)]);
  assert.equal(openRes.jobs.get(3).job, 'cut');
  assert.equal(scrRes.jobs.get(3).job, 'cut');
  assert.ok(
    hypot(scrRes.jobs.get(3), RIM) < hypot(openRes.jobs.get(3), RIM) - 2.5,
    'screened cutter should dive backdoor toward rim',
  );

  const h2 = p(1, 2, -4, false, 0);
  const teamFade = [h2, p(2, -2.5, -11.5, true, 4), p(3, -7.5, -9.5, true, 2)];
  const closeout = d(-6.5, -8.5);
  const noDef = new PassingLanes(37).plan(0.25, hOf(h2), teamFade, []);
  const withDef = new PassingLanes(37).plan(0.25, hOf(h2), teamFade, [closeout]);
  assert.equal(withDef.jobs.get(3).job, 'corner');
  assert.ok(
    hypot(withDef.jobs.get(3), closeout) > hypot(noDef.jobs.get(3), closeout) + 0.7,
    'deep shooter should fade away from closing defender',
  );
}

// 6. Protected support when pinned under own end
{
  const pl = new PassingLanes(41);
  const holder = p(1, 7.5, 13.5, false, 0);
  const team = [
    holder,
    p(2, -2, -11.5, true, 4),
    p(3, 4.5, 10.5, true, 1),
    p(4, -7.5, 2.0, true, 2),
    p(5, -2.0, 14.0, true, 3),
  ];
  const defs = [d(6.0, 12.2, 1.5, 1.0), d(7.2, 12.0, 0.5, 1.5)];
  const res = pl.plan(0.25, hOf(holder), team, defs);
  assertInvariants(res, hOf(holder), team);
  assert.ok(res.pressure > 0.7, `expected heavy trap pressure, got ${res.pressure}`);
  const screens = [...res.jobs.values()].filter((j) => j.job === 'screen');
  assert.equal(screens.length, 1, 'should provide protected screen support when pinned');
  assert.ok(hypot(screens[0], holder) < 5.5, 'screen support should be close to pinned holder');
  assert.ok(
    screens[0].x < holder.x && screens[0].z < holder.z,
    'support should open escape toward center/frontcourt',
  );
}

// 7. Increasing pressure & static + moving blocked passing lane detection
{
  const holder = p(1, 0, 0, false, 0);
  const mate = p(2, 0, -7, true, 0);
  const team = [holder, mate];

  const pFar = new PassingLanes(5).plan(0.25, hOf(holder), team, [d(7, 0)]).pressure;
  const pMid = new PassingLanes(5).plan(0.25, hOf(holder), team, [d(4, 0)]).pressure;
  const pClose = new PassingLanes(5).plan(0.25, hOf(holder), team, [d(2, 0)]).pressure;
  const pTight = new PassingLanes(5).plan(0.25, hOf(holder), team, [d(0.9, 0)]).pressure;
  assert.equal(pFar, 0);
  assert.ok(pFar < pMid && pMid < pClose && pClose < pTight && pTight <= 1);

  const open = new PassingLanes(5).plan(0.25, hOf(holder), team, []);
  assert.equal(open.outlet, 2);
  assert.ok(open.lane > 0.9);

  const staticBlock = new PassingLanes(5).plan(0.25, hOf(holder), team, [d(0, -3.5)]);
  assert.equal(staticBlock.outlet, null, 'must not pass directly through stationary defender');
  assert.equal(staticBlock.lane, 0);

  const movingBlock = new PassingLanes(5).plan(0.25, hOf(holder), team, [d(1.8, -3.5, -7.0, 0)]);
  assert.equal(movingBlock.outlet, null, 'must detect defender cutting into pass flight');
  assert.equal(movingBlock.lane, 0);

  const movingAway = new PassingLanes(5).plan(0.25, hOf(holder), team, [d(1.8, -3.5, 4.0, 0)]);
  assert.equal(movingAway.outlet, 2, 'defender moving away should leave pass open');
  assert.ok(movingAway.lane > 0.6);
}

// 8. Human preference, fallback to bot when too far/screened, and handoff ping-pong avoidance
{
  const h = p(1, 0, 0, true, 1);
  const hum = p(2, 5, -3, false, 0);
  const bot = p(3, -5, -3, true, 0);

  const prefHum = new PassingLanes(9).plan(0.25, hOf(h), [h, hum, bot], []);
  assert.equal(prefHum.outlet, 2, 'open human should be preferred over symmetric open bot');

  const farHum = p(2, 0, -14.5, false, 0);
  const fallbackDist = new PassingLanes(9).plan(0.25, hOf(h), [h, farHum, bot], []);
  assert.equal(fallbackDist.outlet, 3, 'choose bot when human >13m away');

  const fallbackScr = new PassingLanes(9).plan(0.25, hOf(h), [h, hum, bot], [d(2.5, -1.5)]);
  assert.equal(fallbackScr.outlet, 3, 'choose bot when human is screened');

  // Bot-to-bot handoff avoids immediate ping-pong
  const b1 = p(1, -5, -6, true, 1),
    b2 = p(2, 0, -6, true, 0),
    b3 = p(3, 5, -6, true, 0);
  const plBot = new PassingLanes(13);
  plBot.plan(0.0, hOf(b1, 0.5), [b1, b2, b3], []);
  const afterBotHandoff = plBot.plan(0.25, hOf(b2, 0.1), [b1, b2, b3], []);
  assert.equal(afterBotHandoff.outlet, 3, 'should avoid immediate bot-to-bot ping-pong');

  // Human-to-bot handoff still prefers human over symmetric bot, but avoids ping-pong if 2nd human open
  const h1 = p(1, -5, -6, false, 0);
  const plHum1 = new PassingLanes(13);
  plHum1.plan(0.0, hOf(h1, 0.5), [h1, b2, b3], []);
  assert.equal(
    plHum1.plan(0.25, hOf(b2, 0.1), [h1, b2, b3], []).outlet,
    1,
    'human outlet still preferred over bot',
  );

  const h3 = p(3, 5, -6, false, 0);
  const plHum2 = new PassingLanes(13);
  plHum2.plan(0.0, hOf(h1, 0.5), [h1, b2, h3], []);
  assert.equal(
    plHum2.plan(0.25, hOf(b2, 0.1), [h1, b2, h3], []).outlet,
    3,
    'second open human beats immediate pass-back',
  );
}

// 9. Determinism, dt jitter, and time reset repeatability
{
  const a = new PassingLanes(1337),
    b = new PassingLanes(1337);
  const times = [0.0, 0.22, 0.51, 0.51, 0.78, 1.0];
  const defs = [d(1.5, -5.5, -1, 0.5), d(-4, -9, 0.5, -0.5)];
  const makeTeam = (k) => [
    p(1, -1 + k * 0.4, -2 - k * 0.3, false, 0, 1.2, -0.9),
    p(2, 2, -11, true, 4),
    p(3, 7, -9, true, 2),
    p(4, -5, -6, true, 0),
    p(5, 0, 5, true, 3),
  ];
  for (let i = 0; i < times.length; i++) {
    const team = makeTeam(i);
    assert.deepStrictEqual(
      a.plan(times[i], hOf(team[0]), team, defs),
      b.plan(times[i], hOf(team[0]), team, defs),
    );
  }
  const team0 = makeTeam(0);
  const afterReset = a.plan(0.0, hOf(team0[0]), team0, defs);
  const fresh = new PassingLanes(1337).plan(0.0, hOf(team0[0]), team0, defs);
  assert.deepStrictEqual(afterReset, fresh, 'time reset must reproduce fresh deterministic state');
}

// 10. Adversarial rosters, boundaries, 36+ defenders stress, and frozen input protection
{
  const pl = new PassingLanes(99);
  const cornerTeam = deepFreeze([
    p(1, -10, -17, true, 1, NaN, Infinity),
    p(2, -10, -17, true, 2),
    p(3, -10, -17, true, 3),
    p(4, -10, -17, true, 4),
    p(5, -10, -17, true, 0),
    p(6, -10, -17, true, 5),
    p(7, -10, -17, true, 6),
    p(8, -10, -17, true, 7),
  ]);
  const cornerHolder = deepFreeze({ id: 1, x: -10, z: -17, vx: NaN, vz: -Infinity, bot: true, held: -5 });
  const crowdDefs = deepFreeze(
    Array.from({ length: 42 }, (_, i) => d(-9.5 + (i % 6) * 0.4, -16.5 + Math.floor(i / 6) * 0.4, 1, -1)),
  );
  const snapTeam = JSON.stringify(cornerTeam);
  const snapDefs = JSON.stringify(crowdDefs);
  const cornerRes = pl.plan(0.25, cornerHolder, cornerTeam, crowdDefs);
  assertInvariants(cornerRes, cornerHolder, cornerTeam);
  assert.equal(JSON.stringify(cornerTeam), snapTeam, 'team input must not be mutated');
  assert.equal(JSON.stringify(crowdDefs), snapDefs, 'defenders input must not be mutated');

  // 40-tick dynamic stress with 8 players and 36 moving defenders
  const stress = new PassingLanes(2026);
  for (let step = 0; step < 40; step++) {
    const t = step * 0.25 + (step % 3 === 0 ? 0.03 : 0);
    const team = Array.from({ length: 8 }, (_, i) => {
      const ang = step * 0.17 + i * 0.8;
      return p(
        i + 1,
        Math.sin(ang) * 9.5,
        Math.cos(ang * 0.7) * 16,
        i > 0,
        i % 8,
        Math.cos(ang) * 3,
        -Math.sin(ang) * 3,
      );
    });
    const defs = Array.from({ length: 36 }, (_, i) => {
      const ang = step * 0.11 + i * 0.35;
      return d(Math.cos(ang) * 9, Math.sin(ang * 0.6) * 15.5, -Math.sin(ang) * 4, Math.cos(ang) * 4);
    });
    const holder = step % 13 === 12 ? null : hOf(team[step % 8], 0.25);
    assertInvariants(stress.plan(t, holder, team, defs), holder, team);
  }
}
