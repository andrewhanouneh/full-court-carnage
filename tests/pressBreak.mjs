// press-break.test.mjs — Runnable node:assert tests (expects ../src/pressBreak.js in same folder)
import assert from 'node:assert/strict';
import { PressBreak } from '../src/pressBreak.js';

const BOUNDS = { x: 36, z: 30 };
const mkMob = (id, x, z, opts = {}) => ({
  id,
  x,
  z,
  hp: 100,
  heavy: false,
  car: false,
  siege: false,
  ...opts,
});
const mkHero = (id, x, z, opts = {}) => ({
  id,
  x,
  z,
  hp: 100,
  vx: 0,
  vz: 0,
  ride: false,
  ...opts,
});
const shuffle = (arr, k) =>
  arr
    .map((v, i) => [v, (i * 37 + k * 17) % 97])
    .sort((a, b) => a[1] - b[1])
    .map(([v]) => v);

// 1. Determinism under arbitrary input reordering + zero input mutation
{
  const a = new PressBreak('arcade-seed-99');
  const b = new PressBreak('arcade-seed-99');
  const heroes = [
    mkHero('hA', -10, -4, { vx: 4, vz: 2 }),
    mkHero('hB', 12, 6, { vx: -3, vz: 5, ride: true }),
    mkHero('hC', 2, -14, { vx: 1, vz: -4 }),
  ];
  const mobs = Array.from({ length: 14 }, (_, i) =>
    mkMob(`z${i}`, -18 + (i % 5) * 9, -12 + Math.floor(i / 5) * 10, {
      car: i === 2,
      heavy: i === 6,
      siege: i === 11,
    }),
  );
  const snapM = structuredClone(mobs),
    snapH = structuredClone(heroes);
  for (let step = 0; step < 20; step++) {
    const t = step * 0.2;
    const outA = a.update(t, mobs, heroes, 3, BOUNDS);
    const outB = b.update(t, shuffle(mobs, step + 1), shuffle(heroes, step + 3), 3, BOUNDS);
    assert.deepStrictEqual([...outA.entries()], [...outB.entries()]);
    if (step === 0) {
      assert.deepStrictEqual(mobs, snapM, 'mobs input must not be mutated');
      assert.deepStrictEqual(heroes, snapH, 'heroes input must not be mutated');
    }
    // Advance synthetic positions gently to avoid artificial stalls
    for (const m of mobs) {
      const c = outA.get(m.id);
      m.x += Math.sign(c.x - m.x) * 0.6;
      m.z += Math.sign(c.z - m.z) * 0.6;
    }
  }
}

// 2. Limits, bounds, 38 mobs / 8 heroes, empty rosters & mid-match elimination
{
  const pb = new PressBreak(7);
  const heroes = Array.from({ length: 8 }, (_, i) =>
    mkHero(i + 1, i % 2 ? 34 : -34, i < 4 ? 28 : -28, { vx: 14, vz: -14, ride: i === 0 }),
  );
  const mobs = Array.from({ length: 38 }, (_, i) =>
    mkMob(i + 100, -30 + (i % 10) * 6.5, -24 + Math.floor(i / 10) * 14, {
      car: i % 11 === 0,
      heavy: i % 7 === 0,
    }),
  );
  for (let adapt = 0; adapt <= 5; adapt++) {
    const out = pb.update(adapt * 0.2, mobs, heroes, adapt, BOUNDS);
    assert.equal(out.size, 38);
    for (const cmd of out.values()) {
      assert.ok(cmd.mark >= 1 && cmd.mark <= 8);
      assert.ok(Number.isFinite(cmd.x) && Math.abs(cmd.x) <= BOUNDS.x);
      assert.ok(Number.isFinite(cmd.z) && Math.abs(cmd.z) <= BOUNDS.z);
      assert.ok(cmd.pace >= 0.8 && cmd.pace <= 1.15);
      assert.ok(Number.isInteger(cmd.role) && cmd.role >= 0 && cmd.role <= 4);
      assert.equal(typeof cmd.warn, 'boolean');
    }
  }
  // Eliminate half the heroes and 10 mobs
  for (let i = 0; i < 4; i++) heroes[i].hp = 0;
  for (let i = 0; i < 10; i++) mobs[i].hp = 0;
  const afterElim = pb.update(1.2, mobs, heroes, 3, BOUNDS);
  assert.equal(afterElim.size, 28);
  for (const [id, cmd] of afterElim) {
    assert.ok(id >= 110);
    assert.ok(cmd.mark >= 5 && cmd.mark <= 8, 'must only mark living heroes');
  }
  // Empty / wiped rosters
  assert.equal(pb.update(1.4, [], heroes, 2, BOUNDS).size, 0);
  assert.equal(pb.update(1.6, mobs, [], 2, BOUNDS).size, 0);
  assert.equal(
    pb.update(
      1.8,
      mobs,
      heroes.map((h) => ({ ...h, hp: 0 })),
      2,
      BOUNDS,
    ).size,
    0,
  );
}

// 3. Anti-dogpile distribution across multiple reachable heroes
{
  const pb = new PressBreak(12);
  const heroes = [mkHero('h1', 0, 0), mkHero('h2', 14, 0), mkHero('h3', -14, 0)];
  const mobs = Array.from({ length: 12 }, (_, i) => mkMob(`m${i}`, (i % 4) - 1.5, Math.floor(i / 4) + 3));
  const out = pb.update(0, mobs, heroes, 3, BOUNDS);
  const counts = new Map([
    ['h1', 0],
    ['h2', 0],
    ['h3', 0],
  ]);
  for (const c of out.values()) counts.set(c.mark, counts.get(c.mark) + 1);
  for (const [hid, n] of counts) assert.ok(n >= 2 && n <= 6, `expected balanced load for ${hid}, got ${n}`);

  // Small single-pack roster (5 mobs vs 2 reachable heroes) still avoids 5-on-1 dogpile
  const pbSmall = new PressBreak(13);
  const out5 = pbSmall.update(0, mobs.slice(0, 5), heroes.slice(0, 2), 2, BOUNDS);
  const c2 = new Map([
    ['h1', 0],
    ['h2', 0],
  ]);
  for (const c of out5.values()) c2.set(c.mark, c2.get(c.mark) + 1);
  assert.ok(
    c2.get('h1') <= 3 && c2.get('h2') >= 2,
    'single 5-pack must split pressure across 2 reachable heroes',
  );
}

// 4. Target assignment hysteresis
{
  const pb = new PressBreak(21);
  const mobs = [mkMob('m1', 0, 0), mkMob('m2', 1, 1), mkMob('m3', -1, 1)];
  const h1 = mkHero('h1', 10, 0),
    h2 = mkHero('h2', -12, 0);
  assert.equal(pb.update(0.0, mobs, [h1, h2], 2, BOUNDS).get('m1').mark, 'h1');
  // Small swing (h2 now 1m closer than h1) should NOT flip m1 due to hysteresis
  h1.x = 11.5;
  h2.x = -10.5;
  assert.equal(pb.update(0.2, mobs, [h1, h2], 2, BOUNDS).get('m1').mark, 'h1');
  // Large retreat by h1 overcomes hysteresis and switches pack cleanly to h2
  h1.x = 32;
  assert.equal(pb.update(0.4, mobs, [h1, h2], 2, BOUNDS).get('m1').mark, 'h2');
}

// 5. Tactical set plays (car/heavy), wind-up -> active -> breathing window & finite use
{
  const pb = new PressBreak(33);
  const hero = mkHero('h1', 0, 0, { vx: 0, vz: 5 });
  const mobs = [
    mkMob('car1', 12, 0, { car: true }),
    mkMob('m2', 13, 2),
    mkMob('m3', 13, -2),
    mkMob('m4', 14, 0),
  ];
  let windEpisodes = 0,
    prevWarn = false,
    windPace = 0,
    activePace = 0,
    breathePace = 0;
  for (let s = 0; s < 35; s++) {
    const t = s * 0.2;
    for (const m of mobs) m.z += s % 2 === 0 ? 0.4 : -0.4; // keep moving so no stall
    const cmd = pb.update(t, mobs, [hero], 0, BOUNDS).get('car1');
    if (cmd.warn && !prevWarn) windEpisodes++;
    if (s === 0) {
      assert.equal(cmd.warn, true);
      assert.equal(cmd.role, 2);
      windPace = cmd.pace;
    }
    if (s === 4) {
      assert.equal(cmd.warn, false);
      activePace = cmd.pace;
    } // t=0.8 active
    if (s === 10) {
      assert.equal(cmd.warn, false);
      breathePace = cmd.pace;
    } // t=2.0 breathing window
    prevWarn = cmd.warn;
  }
  assert.equal(windEpisodes, 1, 'adaptation 0 must enforce finite single use per engagement');
  assert.ok(
    activePace > windPace && activePace > breathePace,
    'active surge pace should exceed wind-up & breather',
  );
}

// 6. Interruptible wind-up (damage & close range) and stall recovery to chase (role 0)
{
  // Damage interrupt on heavy pick setter
  const pbDmg = new PressBreak(41);
  const hero = mkHero('h1', 0, 0, { vx: 3, vz: 0 });
  const mobs = [mkMob('hv1', 10, 0, { heavy: true }), mkMob('m2', 11, 2), mkMob('m3', 11, -2)];
  const t0 = pbDmg.update(0.0, mobs, [hero], 2, BOUNDS).get('hv1');
  assert.equal(t0.warn, true);
  assert.equal(t0.role, 1);
  mobs[0].hp = 70; // interrupted by hit
  const t1 = pbDmg.update(0.2, mobs, [hero], 2, BOUNDS).get('hv1');
  assert.equal(t1.warn, false);
  assert.equal(t1.role, 0);

  // Close-range recovery interrupts car telegraph
  const pbClose = new PressBreak(42);
  const cMobs = [mkMob('c1', 10, 0, { car: true }), mkMob('m2', 11, 2), mkMob('m3', 11, -2)];
  assert.equal(pbClose.update(0.0, cMobs, [mkHero('h1', 0, 0)], 3, BOUNDS).get('c1').warn, true);
  const closeOut = pbClose.update(0.2, cMobs, [mkHero('h1', 8.5, 0)], 3, BOUNDS).get('c1');
  assert.equal(closeOut.warn, false);
  assert.equal(closeOut.role, 0);

  // Stall recovery on frozen wing mob
  const pbStall = new PressBreak(43);
  const sMobs = [mkMob('hv', 12, 0, { heavy: true }), mkMob('w1', 13, 3), mkMob('w2', 13, -3)];
  const h = [mkHero('h1', 0, 0, { vx: 2, vz: 0 })];
  const r0 = pbStall.update(0.0, sMobs, h, 2, BOUNDS).get('w2').role;
  assert.notEqual(r0, 0);
  pbStall.update(0.2, sMobs, h, 2, BOUNDS); // stall tick 1
  const r2 = pbStall.update(0.4, sMobs, h, 2, BOUNDS).get('w2').role; // stall tick 2 -> recover
  assert.equal(r2, 0, 'stalled non-chaser must recover to direct chase');
}

// 7. Guaranteed navigable escape lane (360° surround + corner check)
{
  const checkEscapeGap = (hero, adapt, minRad) => {
    const pb = new PressBreak(55);
    const mobs = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return mkMob(`s${i}`, hero.x + Math.cos(a) * 8, hero.z + Math.sin(a) * 8);
    });
    const out = pb.update(0, mobs, [hero], adapt, BOUNDS);
    const angs = [...out.values()].map((c) => Math.atan2(c.z - hero.z, c.x - hero.x)).sort((x, y) => x - y);
    let maxGap = 0;
    for (let i = 0; i < angs.length; i++) {
      const next = i + 1 < angs.length ? angs[i + 1] : angs[0] + Math.PI * 2;
      maxGap = Math.max(maxGap, next - angs[i]);
    }
    assert.ok(maxGap >= minRad, `expected escape gap >= ${minRad} rad, got ${maxGap.toFixed(3)}`);
  };
  checkEscapeGap(mkHero('center', 0, 0), 0, 1.35);
  checkEscapeGap(mkHero('center', 0, 0), 5, 0.85);
  checkEscapeGap(mkHero('corner', 34, 28), 5, 0.8);
}

// 8. Distinct feel across adaptations 0..5 (lead anticipation, pace, play cadence)
{
  const probe = (adapt) => {
    const pb = new PressBreak(77);
    const h = mkHero('h1', 0, 0, { vx: 8, vz: 0 });
    const mobs = [
      mkMob('c1', 0, 11, { car: true }),
      mkMob('m2', -2, 12),
      mkMob('m3', 2, 12),
      mkMob('m4', 0, 13),
    ];
    let leadSum = 0,
      paceSum = 0,
      windStarts = 0,
      prevW = false;
    for (let s = 0; s < 50; s++) {
      for (const m of mobs) m.z += s % 2 === 0 ? 0.35 : -0.35;
      const out = pb.update(s * 0.2, mobs, [h], adapt, BOUNDS);
      for (const c of out.values()) {
        leadSum += c.x;
        paceSum += c.pace;
      }
      const w = out.get('c1').warn;
      if (w && !prevW) windStarts++;
      prevW = w;
    }
    return { avgLeadX: leadSum / 200, avgPace: paceSum / 200, windStarts };
  };
  const low = probe(0),
    mid = probe(2),
    high = probe(5);
  assert.ok(
    high.avgLeadX > mid.avgLeadX && mid.avgLeadX > low.avgLeadX,
    'higher adaptation should lead velocity more',
  );
  assert.ok(high.avgPace > low.avgPace, 'higher adaptation should play faster');
  assert.ok(high.windStarts > low.windStarts, 'higher adaptation should run more tactical plays');
}

console.log('All PressBreak tests passed.');
