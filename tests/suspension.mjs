import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { balance } from '../src/suspension.js';

const KEYS = ['roll', 'pitch', 'vr', 'vp', 'compression', 'stress', 'weak', 'x', 'y', 'z', 'mass', 'grip'];

function deepFreeze(obj) {
  if (obj && typeof obj === 'object') {
    Object.freeze(obj);
    for (const v of Object.values(obj)) deepFreeze(v);
  }
  return obj;
}

function assertValid(out, mountCount = 0) {
  assert.equal(typeof out, 'object');
  assert.notEqual(out, null);
  assert.deepEqual(Object.keys(out).sort(), [...KEYS].sort());
  for (const k of KEYS) {
    assert.equal(typeof out[k], 'number', `key ${k} must be number`);
    assert.ok(Number.isFinite(out[k]), `key ${k} must be finite, got ${out[k]}`);
  }
  assert.ok(Math.abs(out.roll) <= 0.44 + 1e-12, `roll out of bounds: ${out.roll}`);
  assert.ok(Math.abs(out.pitch) <= 0.44 + 1e-12, `pitch out of bounds: ${out.pitch}`);
  assert.ok(
    out.compression >= 0 && out.compression <= 0.22 + 1e-12,
    `compression out of bounds: ${out.compression}`,
  );
  assert.ok(out.stress >= 0 && out.stress <= 1 + 1e-12, `stress out of bounds: ${out.stress}`);
  assert.ok(out.grip >= 0.65 - 1e-12 && out.grip <= 1.08 + 1e-12, `grip out of bounds: ${out.grip}`);
  assert.ok(out.mass > 0, `mass must be positive: ${out.mass}`);
  assert.ok(Number.isInteger(out.weak), `weak must be integer: ${out.weak}`);
  assert.ok(out.weak >= -1 && out.weak < Math.max(0, mountCount), `weak out of range: ${out.weak}`);
}

function make48PartWalker() {
  const mounts = [];
  const corners = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];
  for (const [sx, sz] of corners) {
    const hipIdx = mounts.length;
    mounts.push({ x: sx * 0.85, y: 0.2, z: sz * 1.15, mass: 3, hp: 100, parent: -1, ground: false });
    const kneeIdx = mounts.length;
    mounts.push({ x: sx * 1.0, y: -0.15, z: sz * 1.15, mass: 3, hp: 100, parent: hipIdx, ground: false });
    mounts.push({ x: sx * 1.05, y: -0.5, z: sz * 1.15, mass: 3, hp: 100, parent: kneeIdx, ground: true });
  }
  const layers = [
    { x: 0.35, y: 0.25, z: 0.35, mass: 2 },
    { x: 0.55, y: 0.3, z: 0.65, mass: 2 },
    { x: 0.4, y: 0.45, z: 0.9, mass: 2 },
    { x: 0.25, y: 0.6, z: 0.45, mass: 2 },
    { x: 0.6, y: 0.35, z: 0.2, mass: 2 },
    { x: 0.3, y: 0.5, z: 0.75, mass: 2 },
    { x: 0.5, y: 0.4, z: 0.5, mass: 2 },
    { x: 0.2, y: 0.7, z: 0.25, mass: 2 },
    { x: 0.45, y: 0.2, z: 0.85, mass: 2 },
  ];
  for (let li = 0; li < layers.length; li++) {
    const l = layers[li];
    for (const [sx, sz] of corners) {
      const parent = li === 0 ? -1 : 12 + (li - 1) * 4 + (sx > 0 ? 1 : 0) + (sz > 0 ? 2 : 0);
      mounts.push({ x: sx * l.x, y: l.y, z: sz * l.z, mass: l.mass, hp: 100, parent, ground: false });
    }
  }
  assert.equal(mounts.length, 48);
  return mounts;
}

function makeBaseLegs() {
  return [
    { x: -0.85, y: -0.5, z: -1.1, mass: 4, hp: 100, parent: -1, ground: true },
    { x: 0.85, y: -0.5, z: -1.1, mass: 4, hp: 100, parent: -1, ground: true },
    { x: -0.85, y: -0.5, z: 1.1, mass: 4, hp: 100, parent: -1, ground: true },
    { x: 0.85, y: -0.5, z: 1.1, mass: 4, hp: 100, parent: -1, ground: true },
  ];
}

function stepN(mounts, drive, steps, dt, prior) {
  let state = prior;
  for (let i = 0; i < steps; i++) {
    state = balance(mounts, drive, state, dt);
    assertValid(state, Array.isArray(mounts) ? mounts.length : 0);
  }
  return state;
}

// 1. 48-part symmetric vehicle, ballast presence, and strict input immutability
{
  const walker = deepFreeze(make48PartWalker());
  const drive = deepFreeze({ side: 0, forward: 0, landing: 0 });
  const s0 = balance(walker, drive, undefined, 1 / 60);
  assertValid(s0, walker.length);
  const s1 = balance(walker, drive, deepFreeze(s0), 1 / 60);
  assertValid(s1, walker.length);

  const rawPartMass = walker.reduce((acc, m) => acc + m.mass, 0);
  assert.ok(s1.mass > rawPartMass, 'chassis ballast should add mass');
  assert.ok(Math.abs(s1.x) < 1e-9 && Math.abs(s1.z) < 1e-9, 'symmetric walker CoM should stay centered');
  assert.ok(
    Math.abs(s1.roll) < 1e-9 && Math.abs(s1.pitch) < 1e-9,
    'symmetric neutral walker should not tilt',
  );
  assert.ok(s1.stress < 0.5, `healthy neutral stress should be moderate, got ${s1.stress}`);
  assert.ok(s1.grip > 0.92, `healthy 4-leg grip should be strong, got ${s1.grip}`);
}

// 2. Top-heavy & offset vs centered behavior
{
  const lowCentered = [
    ...makeBaseLegs(),
    { x: -0.3, y: 0.15, z: -0.35, mass: 5, hp: 100, parent: -1, ground: false },
    { x: 0.3, y: 0.15, z: -0.35, mass: 5, hp: 100, parent: -1, ground: false },
    { x: -0.3, y: 0.15, z: 0.35, mass: 5, hp: 100, parent: -1, ground: false },
    { x: 0.3, y: 0.15, z: 0.35, mass: 5, hp: 100, parent: -1, ground: false },
  ];
  const topHeavy = [
    ...makeBaseLegs(),
    { x: -0.3, y: 1.85, z: -0.35, mass: 5, hp: 100, parent: -1, ground: false },
    { x: 0.3, y: 1.85, z: -0.35, mass: 5, hp: 100, parent: -1, ground: false },
    { x: -0.3, y: 1.85, z: 0.35, mass: 5, hp: 100, parent: -1, ground: false },
    { x: 0.3, y: 1.85, z: 0.35, mass: 5, hp: 100, parent: -1, ground: false },
  ];
  const rightOffset = [
    ...makeBaseLegs(),
    { x: 1.0, y: 0.5, z: 0, mass: 9, hp: 100, parent: -1, ground: false },
    { x: 1.25, y: 0.6, z: 0, mass: 9, hp: 100, parent: 4, ground: false },
  ];
  const frontHeavy = [
    ...makeBaseLegs(),
    { x: 0, y: 0.4, z: -1.3, mass: 9, hp: 100, parent: -1, ground: false },
    { x: 0, y: 0.4, z: -1.4, mass: 9, hp: 100, parent: 4, ground: false },
  ];
  const rearHeavy = [
    ...makeBaseLegs(),
    { x: 0, y: 0.4, z: 1.3, mass: 9, hp: 100, parent: -1, ground: false },
    { x: 0, y: 0.4, z: 1.4, mass: 9, hp: 100, parent: 4, ground: false },
  ];

  const turnDrive = { side: 0.85, forward: 0.75, landing: 0 };
  const lowTurn = stepN(lowCentered, turnDrive, 40, 1 / 60);
  const topTurn = stepN(topHeavy, turnDrive, 40, 1 / 60);

  assert.ok(topTurn.y > lowTurn.y + 0.6, 'top-heavy CoM must be much higher');
  assert.ok(Math.abs(topTurn.roll) > Math.abs(lowTurn.roll) * 1.35, 'top-heavy must roll more');
  assert.ok(Math.abs(topTurn.pitch) > Math.abs(lowTurn.pitch) * 1.25, 'top-heavy must pitch more');
  assert.ok(topTurn.roll < 0 && lowTurn.roll < 0, 'positive side accel (+X) leans left (negative roll)');
  assert.ok(
    topTurn.pitch > 0 && lowTurn.pitch > 0,
    'positive forward accel (-Z) squats nose up (positive pitch)',
  );

  const neutralDrive = { side: 0, forward: 0, landing: 0 };
  const lowNeutral = stepN(lowCentered, neutralDrive, 40, 1 / 60);
  const offNeutral = stepN(rightOffset, neutralDrive, 40, 1 / 60);
  const frontNeutral = stepN(frontHeavy, neutralDrive, 40, 1 / 60);
  const rearNeutral = stepN(rearHeavy, neutralDrive, 40, 1 / 60);

  assert.ok(offNeutral.x > 0.35, 'right-offset CoM should shift +X');
  assert.ok(offNeutral.roll > 0.08, 'right-offset should statically lean right');
  assert.ok(offNeutral.grip < lowNeutral.grip, 'offset balance should reduce grip vs centered');
  assert.ok(frontNeutral.pitch < -0.05, 'front-heavy (-Z) should pitch nose down');
  assert.ok(rearNeutral.pitch > 0.05, 'rear-heavy (+Z) should pitch nose up');
}

// 3. Landing vs smooth, unsupported wing shear prediction, support footprint & HP sensitivity
{
  const winged = [
    ...makeBaseLegs(),
    { x: 1.3, y: 0.4, z: 0, mass: 3, hp: 100, parent: -1, ground: false }, // 4: wing root
    { x: 2.0, y: 0.4, z: 0, mass: 3, hp: 100, parent: 4, ground: false }, // 5: wing mid
    { x: 2.7, y: 0.4, z: 0, mass: 3, hp: 100, parent: 5, ground: false }, // 6: wing tip
  ];

  const smooth = stepN(winged, { side: 0, forward: 0, landing: 0 }, 15, 1 / 60);
  const hardLand = balance(winged, { side: 0, forward: 0, landing: 1 }, smooth, 0.05);
  assertValid(hardLand, winged.length);

  assert.ok(hardLand.compression > smooth.compression + 0.07, 'landing must drive compression heave');
  assert.ok(
    hardLand.stress > 0.75,
    `unsupported wing hard landing should spike stress, got ${hardLand.stress}`,
  );
  assert.ok(hardLand.stress > smooth.stress + 0.25, 'hard landing stress must exceed smooth stress');
  assert.equal(hardLand.weak, 4, 'wing root joint must be predicted as the overloaded branch');
  assert.ok(hardLand.grip < smooth.grip, 'hard landing should reduce grip');

  const supportedWing = winged.map((m, idx) => (idx === 6 ? { ...m, ground: true } : m));
  const supportedLand = balance(supportedWing, { side: 0, forward: 0, landing: 1 }, smooth, 0.05);
  assertValid(supportedLand, supportedWing.length);
  assert.ok(
    supportedLand.stress < hardLand.stress - 0.3,
    'ground-supported wing should shed cantilever load',
  );

  const damagedLegCar = makeBaseLegs();
  damagedLegCar[2] = { ...damagedLegCar[2], hp: 10 };
  const healthyCar = makeBaseLegs();
  const resHealthy = balance(healthyCar, { side: 0, forward: 0, landing: 0.8 }, undefined, 1 / 60);
  const resDamaged = balance(damagedLegCar, { side: 0, forward: 0, landing: 0.8 }, undefined, 1 / 60);
  assert.equal(resDamaged.weak, 2, 'low-hp leg should become the weakest joint');
  assert.ok(resDamaged.stress > resHealthy.stress + 0.2, 'low-hp joint must increase stress');

  const shearedWing = winged.map((m, idx) => (idx === 4 ? { ...m, hp: 0 } : m));
  const afterShear = balance(shearedWing, { side: 0, forward: 0, landing: 0 }, hardLand, 1 / 60);
  assertValid(afterShear, shearedWing.length);
  assert.equal(afterShear.mass, 8 + 16, 'sheared wing root must detach entire outboard subtree');
  assert.ok(Math.abs(afterShear.x) < 1e-9, 'detaching wing must recenter CoM');
  assert.ok(afterShear.weak >= 0 && afterShear.weak <= 3, 'weak must only point to intact attached parts');
}

// 4. Dynamic spring stability at repeated 8Hz (dt = 0.12) & varying rates
{
  const walker = make48PartWalker();
  let state;
  for (let i = 0; i < 200; i++) {
    const drive = {
      side: i % 2 === 0 ? 1 : -1,
      forward: i % 3 === 0 ? 1 : -1,
      landing: i % 5 === 0 ? 1 : 0,
    };
    state = balance(walker, drive, state, 0.12);
    assertValid(state, walker.length);
  }
  const settled = stepN(walker, { side: 0, forward: 0, landing: 0 }, 40, 0.12, state);
  assert.ok(
    Math.abs(settled.roll) < 0.01 && Math.abs(settled.pitch) < 0.01,
    '8Hz spring must settle cleanly',
  );
  assert.ok(Math.abs(settled.vr) < 0.02 && Math.abs(settled.vp) < 0.02, '8Hz angular velocity must damp out');

  const constDrive = { side: 0.7, forward: -0.5, landing: 0 };
  const s8Hz = stepN(walker, constDrive, 8, 0.12);
  const s60Hz = stepN(walker, constDrive, 60, 0.016);
  assert.ok(Math.abs(s8Hz.roll - s60Hz.roll) < 1e-9, 'analytical roll must match across 8Hz vs 60Hz');
  assert.ok(Math.abs(s8Hz.pitch - s60Hz.pitch) < 1e-9, 'analytical pitch must match across 8Hz vs 60Hz');
  assert.ok(Math.abs(s8Hz.compression - s60Hz.compression) < 1e-9, 'heave must match across 8Hz vs 60Hz');

  const rates = [0, 0.001, 0.008, 0.016, 0.033, 0.06, 0.12, 0.125, 0.5, -0.5, NaN, Infinity, undefined];
  let varyState;
  for (const r of rates) {
    varyState = balance(walker, { side: 0.6, forward: -0.4, landing: 0.5 }, varyState, r);
    assertValid(varyState, walker.length);
  }
}

// 5. Degenerate graphs: forward references, cycles, broken & missing inputs
{
  const sortedChain = [
    { x: 0.5, y: 0.3, z: 0, mass: 3, hp: 90, parent: -1, ground: false },
    { x: 1.1, y: 0.4, z: 0, mass: 4, hp: 85, parent: 0, ground: false },
    { x: 1.8, y: 0.5, z: 0, mass: 5, hp: 80, parent: 1, ground: false },
    { x: -0.8, y: -0.5, z: 0, mass: 4, hp: 100, parent: -1, ground: true },
    { x: 0.8, y: -0.5, z: 0, mass: 4, hp: 100, parent: -1, ground: true },
  ];
  const forwardRefChain = [
    { x: 1.8, y: 0.5, z: 0, mass: 5, hp: 80, parent: 1, ground: false },
    { x: 1.1, y: 0.4, z: 0, mass: 4, hp: 85, parent: 2, ground: false },
    { x: 0.5, y: 0.3, z: 0, mass: 3, hp: 90, parent: -1, ground: false },
    { x: -0.8, y: -0.5, z: 0, mass: 4, hp: 100, parent: -1, ground: true },
    { x: 0.8, y: -0.5, z: 0, mass: 4, hp: 100, parent: -1, ground: true },
  ];
  const drv = { side: 0.3, forward: 0.2, landing: 0.6 };
  const a = balance(sortedChain, drv, undefined, 0.05);
  const b = balance(forwardRefChain, drv, undefined, 0.05);
  assertValid(a, sortedChain.length);
  assertValid(b, forwardRefChain.length);
  assert.ok(Math.abs(a.mass - b.mass) < 1e-12);
  assert.ok(Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.y - b.y) < 1e-12 && Math.abs(a.z - b.z) < 1e-12);
  assert.ok(Math.abs(a.stress - b.stress) < 1e-12);
  assert.equal(a.weak, 0);
  assert.equal(b.weak, 2);

  const cyclic = [
    { x: 1, y: 0, z: 0, mass: 5, hp: 100, parent: 0, ground: true }, // self-loop
    { x: 2, y: 0, z: 0, mass: 5, hp: 100, parent: 2, ground: true }, // 2-cycle
    { x: 3, y: 0, z: 0, mass: 5, hp: 100, parent: 1, ground: true }, // 2-cycle
    { x: 4, y: 0, z: 0, mass: 5, hp: 100, parent: 2, ground: false }, // tail into cycle
    { x: 5, y: 0, z: 0, mass: 5, hp: 100, parent: 99, ground: true }, // out-of-range
    { x: 6, y: 0, z: 0, mass: 5, hp: 100, parent: 1.5, ground: true }, // non-integer parent
  ];
  const cycOut = balance(cyclic, { side: 1, forward: 1, landing: 1 }, undefined, 0.12);
  assertValid(cycOut, cyclic.length);
  assert.equal(cycOut.weak, -1);
  assert.equal(cycOut.mass, 8);
  assert.equal(cycOut.stress, 0);
  assert.equal(cycOut.grip, 0.65);

  const mixed = [
    ...cyclic,
    { x: 0.4, y: -0.4, z: 0.2, mass: 4, hp: 100, parent: -1, ground: true }, // index 6 valid
  ];
  const mixOut = balance(mixed, { side: 0.2, forward: 0, landing: 0.3 }, undefined, 0.05);
  assertValid(mixOut, mixed.length);
  assert.equal(mixOut.mass, 12);
  assert.equal(mixOut.weak, 6);

  const sparse = new Array(5);
  sparse[2] = { x: NaN, y: Infinity, z: -Infinity, mass: -10, hp: 50, parent: undefined, ground: true };
  const brokenCalls = [
    balance(),
    balance(null, null, null, NaN),
    balance('bad', 42, 'prior', Infinity),
    balance([], {}, {}, 0),
    balance(
      sparse,
      { side: NaN, forward: Infinity, landing: -5 },
      { roll: 99, pitch: -99, vr: 1e9, vp: NaN, compression: 5 },
      0.12,
    ),
    balance([null, undefined, 123, {}], null, null, -1),
  ];
  for (const res of brokenCalls) {
    assertValid(res, 5);
  }
}

// 6. Eight 48-part vehicles performance & state isolation
{
  const vehicles = Array.from({ length: 8 }, (_, idx) => {
    const m = make48PartWalker();
    m[12] = { ...m[12], mass: 1 + (idx % 9), hp: 40 + idx * 7 };
    return {
      mounts: m,
      drive: { side: (idx - 3.5) / 4, forward: ((idx % 3) - 1) * 0.6, landing: idx % 4 === 0 ? 0.8 : 0 },
      state: undefined,
    };
  });

  const t0 = performance.now();
  for (let tick = 0; tick < 120; tick++) {
    for (const v of vehicles) {
      v.state = balance(v.mounts, v.drive, v.state, 1 / 60);
    }
  }
  const elapsedMs = performance.now() - t0;

  for (const v of vehicles) assertValid(v.state, 48);
  assert.notEqual(vehicles[0].state.roll, vehicles[7].state.roll, 'vehicles must maintain independent state');
  assert.ok(elapsedMs < 500, `8 vehicles x 120 ticks should be fast, took ${elapsedMs.toFixed(2)}ms`);
}
