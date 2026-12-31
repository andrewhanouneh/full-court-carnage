// Save the module above as ../src/scrapDebris.js (ESM) and run with: node test.js
import assert from 'node:assert/strict';
import { scatter, tumble } from '../src/scrapDebris.js';

const flat = () => 0;

function runTicks(state, dts, heightAt, bounds, obstacles) {
  const impacts = [];
  for (const dt of dts) {
    const imp = tumble(state, dt, heightAt, bounds, obstacles);
    if (imp) impacts.push(imp);
  }
  return impacts;
}

// 1. Compact state shape, immutability, seeded tangential throw & lift
{
  const part = Object.freeze({ x: 1.2, z: 0.4, y: 0.2, mass: 4, round: true });
  const framePos = Object.freeze({ x: 5, z: -2, h: 1, vx: 12, vz: 0, v: 0, turn: 3 });
  const frameNeg = Object.freeze({ x: 5, z: -2, h: 1, vx: 12, vz: 0, v: 0, turn: -3 });
  const s1 = scatter(part, framePos, 42);
  const s2 = scatter(part, framePos, 42);
  const sNeg = scatter(part, frameNeg, 42);
  const sDiff = scatter(part, framePos, 99);

  assert.deepStrictEqual(Object.keys(s1).sort(), [
    'age',
    'angle',
    'h',
    'r',
    'rest',
    'spin',
    'v',
    'vx',
    'vz',
    'x',
    'z',
  ]);
  assert.deepStrictEqual(s1, s2);
  assert.strictEqual(s1.age, 0);
  assert.strictEqual(s1.rest, false);
  assert.ok(s1.r >= 0.2 && s1.r <= 0.85);
  assert.ok(s1.v > framePos.v, 'scatter should impart upward lift');
  assert.ok(s1.vz < sNeg.vz, 'signed turn rate should reverse tangential throw');
  assert.notStrictEqual(s1.vx, sDiff.vx, 'distinct seeds should vary throw');

  const light = scatter({ x: 1, z: 0, y: 0, mass: 0.8, round: false }, framePos, 7);
  const heavy = scatter({ x: 1, z: 0, y: 0, mass: 25, round: false }, framePos, 7);
  assert.ok(light.v > heavy.v, 'lighter parts should pop higher');

  // dt = 0 must be a no-op
  const snap = { ...s1 };
  assert.strictEqual(tumble(s1, 0, flat), null);
  assert.deepStrictEqual(s1, snap);
}

// 2. Physical gravity arc (18 units/s^2) and air/angular damping
{
  const s = { x: 0, z: 0, h: 40, vx: 10, vz: 0, v: 6, spin: 10, angle: 0, r: 0.35, age: 0, rest: false };
  const impacts = runTicks(s, Array(30).fill(1 / 60), flat);
  assert.strictEqual(impacts.length, 0);
  assert.ok(Math.abs(s.h - (40 + 6 * 0.5 - 0.5 * 18 * 0.25)) < 1e-4, `arc h=${s.h}`);
  assert.ok(Math.abs(s.v - (6 - 18 * 0.5)) < 1e-4, `arc v=${s.v}`);
  assert.ok(s.vx < 10 && s.vx > 9.2, 'mild horizontal air drag');
  assert.ok(s.spin < 10 && s.spin > 7.5, 'angular velocity damping in air');
  assert.ok(s.angle > 3, 'angle integrates spin');
}

// 3. Floor bounces, first strong impact, and slope-following bounce
{
  const drop = { x: 0, z: 0, h: 6, vx: 0, vz: 0, v: 0, spin: 0, angle: 0, r: 0.35, age: 0, rest: false };
  let firstImpact = null,
    maxReboundV = 0;
  for (let i = 0; i < 180; i++) {
    const imp = tumble(drop, 1 / 60, flat);
    if (imp && !firstImpact) firstImpact = imp;
    if (firstImpact && drop.v > maxReboundV) maxReboundV = drop.v;
  }
  assert.ok(firstImpact, 'expected strong terrain impact');
  assert.strictEqual(firstImpact.other, -1);
  assert.ok(firstImpact.force > 10, `expected force > 10, got ${firstImpact.force}`);
  assert.ok(maxReboundV > 3, 'expected bounce rebound');
  assert.strictEqual(drop.rest, true, 'dropped part should eventually settle');
  assert.ok(Math.abs(drop.h - drop.r) < 1e-6);

  const sloped = (x) => 0.4 * x;
  const sSlope = { x: 0, z: 0, h: 5, vx: 0, vz: 0, v: 0, spin: 0, angle: 0, r: 0.35, age: 0, rest: false };
  runTicks(sSlope, Array(60).fill(1 / 60), sloped);
  assert.ok(sSlope.vx < -1, `slope bounce should deflect downhill, vx=${sSlope.vx}`);
}

// 4. Steps: riser bounce, aerial clearance, and rolling off a ledge
{
  const stepUp = (x) => (x >= 4 ? 1.2 : 0);
  const hitRiser = {
    x: 2,
    z: 0,
    h: 0.35,
    vx: 14,
    vz: 0,
    v: 0,
    spin: 0,
    angle: 0,
    r: 0.35,
    age: 0,
    rest: false,
  };
  let maxH = 0;
  const riserImpacts = [];
  for (let i = 0; i < 20; i++) {
    const imp = tumble(hitRiser, 1 / 60, stepUp);
    if (imp) riserImpacts.push(imp);
    maxH = Math.max(maxH, hitRiser.h);
  }
  assert.ok(riserImpacts.length > 0 && riserImpacts[0].other === -1);
  assert.ok(hitRiser.vx < 0, 'should rebound off vertical step face');
  assert.ok(hitRiser.x < 4, 'should not pass through step face');
  assert.ok(maxH < 1.2, 'should not teleport onto step top');

  const clearStep = {
    x: 2,
    z: 0,
    h: 1.8,
    vx: 10,
    vz: 0,
    v: 2,
    spin: 0,
    angle: 0,
    r: 0.35,
    age: 0,
    rest: false,
  };
  runTicks(clearStep, Array(40).fill(1 / 60), stepUp);
  assert.ok(clearStep.x > 4, 'high arc should clear step');
  assert.ok(clearStep.h >= 1.2 + clearStep.r - 1e-5, 'should land on upper step');

  const dropLedge = (x) => (x < 4 ? 1.2 : 0);
  const rollOff = {
    x: 3.2,
    z: 0,
    h: 1.55,
    vx: 8,
    vz: 0,
    v: 0,
    spin: 0,
    angle: 0,
    r: 0.35,
    age: 0,
    rest: false,
  };
  const ledgeImpacts = runTicks(rollOff, Array(45).fill(1 / 60), dropLedge);
  assert.ok(rollOff.x > 4.5, 'should roll off ledge');
  assert.ok(
    ledgeImpacts.some((im) => im.other === -1 && im.h < 0.8),
    'should impact lower floor',
  );
}

// 5. Banked arena walls
{
  const bounds = Object.freeze({ x: 8, z: 8 });
  const s = { x: 6, z: 0, h: 0.35, vx: 18, vz: 2, v: 0, spin: 0, angle: 0, r: 0.35, age: 0, rest: false };
  let wallImp = null,
    maxH = 0;
  for (let i = 0; i < 20; i++) {
    const imp = tumble(s, 1 / 60, flat, bounds);
    if (imp && !wallImp) wallImp = imp;
    assert.ok(Math.abs(s.x) <= bounds.x - s.r + 1e-6, 'must remain inside x bounds');
    assert.ok(Math.abs(s.z) <= bounds.z - s.r + 1e-6, 'must remain inside z bounds');
    maxH = Math.max(maxH, s.h);
  }
  assert.ok(wallImp && wallImp.other === -1 && wallImp.force > 10);
  assert.ok(s.vx < 0, 'banked wall should reflect inward');
  assert.ok(maxH > 0.8, 'banked wall should kick part upward');
}

// 6. Stationary circular obstacles (20 breakables) & zero tunneling at speed 22, dt = 0.12
{
  const obstacles = Object.freeze(
    Array.from({ length: 20 }, (_, id) =>
      Object.freeze(
        id === 0 ? { x: 2.5, z: 0, r: 0.15, id: 0 } : { x: 10 + id, z: (id % 5) * 2, r: 0.3, id },
      ),
    ),
  );
  const fast = {
    x: 1.0,
    z: 0,
    h: 0.25,
    vx: 22,
    vz: 0,
    v: 0,
    spin: 0,
    angle: 0,
    r: 0.25,
    age: 0,
    rest: false,
  };
  const imp = tumble(fast, 0.12, flat, null, obstacles);
  assert.ok(imp, 'swept collision must catch thin obstacle at speed 22 and dt 0.12');
  assert.strictEqual(imp.other, 0, 'must preserve falsy obstacle id 0');
  assert.ok(imp.force > 15, `expected strong obstacle impact, got ${imp.force}`);
  assert.ok(fast.vx < 0, 'direct hit must bounce backward');
  assert.ok(Math.hypot(fast.x - 2.5, fast.z) >= 0.4 - 1e-4, 'must not finish inside obstacle');

  const glance = {
    x: 1.0,
    z: 0.22,
    h: 0.25,
    vx: 18,
    vz: 0,
    v: 0,
    spin: 0,
    angle: 0,
    r: 0.25,
    age: 0,
    rest: false,
  };
  const gImp = tumble(glance, 0.12, flat, null, obstacles);
  assert.ok(gImp && gImp.other === 0);
  assert.ok(glance.vz > 1 && Math.abs(glance.spin) > 1, 'glancing obstacle hit should deflect and spin');
}

// 7. Rest thresholds: flat, gentle slope, steep slope, and bowl
{
  const sFlat = scatter(
    { x: 0.5, z: -0.3, y: 0.4, mass: 3, round: true },
    { x: 0, z: 0, h: 0.8, vx: 6, vz: 1, v: 0, turn: 1 },
    11,
  );
  runTicks(sFlat, Array(300).fill(1 / 60), flat);
  assert.strictEqual(sFlat.rest, true, 'part on flat floor should become salvage');
  const rested = { ...sFlat };
  assert.strictEqual(tumble(sFlat, 0.05, flat), null);
  assert.strictEqual(sFlat.x, rested.x);
  assert.strictEqual(sFlat.h, rested.h);
  assert.ok(Math.abs(sFlat.age - (rested.age + 0.05)) < 1e-9);

  const gentle = (x) => 0.1 * x;
  const sGentle = {
    x: 0,
    z: 0,
    h: 0.35,
    vx: 3,
    vz: 0,
    v: 0.3,
    spin: 5,
    angle: 0,
    r: 0.35,
    age: 0,
    rest: false,
  };
  runTicks(sGentle, Array(240).fill(1 / 60), gentle);
  assert.strictEqual(sGentle.rest, true, 'gentle slope below static friction should settle');
  assert.ok(Math.abs(sGentle.h - (gentle(sGentle.x) + sGentle.r)) < 1e-5);

  const steep = (x) => 0.45 * x;
  const sSteep = { x: 0, z: 0, h: 0.35, vx: 0, vz: 0, v: 0, spin: 0, angle: 0, r: 0.35, age: 0, rest: false };
  runTicks(sSteep, Array(90).fill(1 / 60), steep);
  assert.strictEqual(sSteep.rest, false, 'steep slope must prevent settling');
  assert.ok(sSteep.x < -2 && sSteep.vx < -2, 'part must roll down steep slope');
  assert.ok(Math.abs(sSteep.h - (steep(sSteep.x) + sSteep.r)) < 0.05, 'part should follow slope surface');

  const bowl = (x, z) => 0.06 * (x * x + z * z);
  const sBowl = {
    x: 6,
    z: 0,
    h: bowl(6, 0) + 0.35,
    vx: 0,
    vz: 0,
    v: 0,
    spin: 0,
    angle: 0,
    r: 0.35,
    age: 0,
    rest: false,
  };
  runTicks(sBowl, Array(420).fill(1 / 60), bowl);
  assert.strictEqual(sBowl.rest, true, 'part rolling into bowl should settle near bottom');
  assert.ok(Math.abs(sBowl.x) < 2.5);
}

// 8. Determinism and frame splits (20Hz, 30Hz, 60Hz, 0.12s, and irregular ticks)
{
  const wavy = (x, z) => 0.15 * Math.sin(x * 0.6) + 0.1 * Math.cos(z * 0.5);
  const bounds = Object.freeze({ x: 12, z: 12 });
  const obs = Object.freeze([
    Object.freeze({ x: 4.2, z: 1.1, r: 0.4, id: 10 }),
    Object.freeze({ x: 7.5, z: -0.8, r: 0.5, id: 11 }),
  ]);
  const make = () =>
    scatter(
      { x: 0.9, z: -0.5, y: 0.3, mass: 2.5, round: true },
      { x: 0, z: 0, h: 1.2, vx: 11, vz: 2, v: 1, turn: 2.2 },
      1234,
    );

  const a = make(),
    b = make();
  const impA = runTicks(a, Array(36).fill(1 / 60), wavy, bounds, obs);
  const impB = runTicks(b, Array(36).fill(1 / 60), wavy, bounds, obs);
  assert.deepStrictEqual(a, b, 'identical runs must be bit-identical');
  assert.deepStrictEqual(impA, impB);

  const runs = [
    Array(36).fill(1 / 60), // 60Hz
    Array(18).fill(1 / 30), // 30Hz
    Array(12).fill(1 / 20), // 20Hz
    Array(5).fill(0.12), // max 0.12s ticks
  ].map((dts) => {
    const s = make();
    runTicks(s, dts, wavy, bounds, obs);
    return s;
  });

  for (const s of runs.slice(1)) {
    for (const k of ['x', 'z', 'h', 'vx', 'vz', 'v', 'spin', 'angle', 'age']) {
      assert.ok(Math.abs(s[k] - runs[0][k]) < 1e-6, `frame-split drift on ${k}: ${s[k]} vs ${runs[0][k]}`);
    }
    assert.strictEqual(s.rest, runs[0].rest);
  }

  const irreg = make();
  runTicks(irreg, [0.017, 0, 0.083, 0.031, 0.069, 0.11, 0.04, 0.09, 0.07, 0.05, 0.04], wavy, bounds, obs);
  assert.ok(Math.abs(irreg.age - 0.6) < 1e-9);
  assert.ok(
    Math.hypot(irreg.x - runs[0].x, irreg.z - runs[0].z, irreg.h - runs[0].h) < 0.08,
    'irregular splits stay tight',
  );
}

console.log('All synthetic physics tests passed.');
