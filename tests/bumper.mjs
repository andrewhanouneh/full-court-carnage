// test.mjs — Runnable synthetic tests (save production module above as ../src/bumper.js, run: node test.mjs)
import assert from 'node:assert/strict';
import { nudge } from '../src/bumper.js';

const body = (o = {}) => ({ x: 0, z: 0, h: 0, vx: 0, vz: 0, v: 0, mass: 1, parts: [], ...o });
const ke = (a, b) => 0.5 * a.mass * (a.vx ** 2 + a.vz ** 2) + 0.5 * b.mass * (b.vx ** 2 + b.vz ** 2);
const keAfter = (a, b, r) =>
  0.5 * a.mass * ((a.vx + r.avx) ** 2 + (a.vz + r.avz) ** 2) +
  0.5 * b.mass * ((b.vx + r.bvx) ** 2 + (b.vz + r.bvz) ** 2);

function assertFiniteResult(r) {
  assert.ok(r && typeof r === 'object');
  for (const k of [
    'ax',
    'az',
    'bx',
    'bz',
    'avx',
    'avz',
    'bvx',
    'bvz',
    'spinA',
    'spinB',
    'ia',
    'ib',
    'force',
  ]) {
    assert.ok(Number.isFinite(r[k]), `non-finite ${k}: ${r[k]}`);
    assert.ok(!Object.is(r[k], -0), `negative zero in ${k}`);
  }
}

// 1. Head-on core collision: indices, force, momentum, energy, zero spin
{
  const a = body({ x: 0, vx: 10, mass: 2 });
  const b = body({ x: 1.7, vx: -10, mass: 2 });
  const r = nudge(a, b, 0.016);
  assertFiniteResult(r);
  assert.equal(r.ia, -1);
  assert.equal(r.ib, -1);
  assert.ok(Math.abs(r.force - 20) < 1e-9);
  assert.equal(r.spinA, 0);
  assert.equal(r.spinB, 0);
  assert.ok(r.ax < 0 && r.bx > 0 && r.avx < 0 && r.bvx > 0);
  assert.ok(Math.abs(a.mass * r.avx + b.mass * r.bvx) < 1e-9);
  assert.ok(keAfter(a, b, r) <= ke(a, b));
}

// 2. Swept high-speed horizontal motion (24 u/s each = 48 u/s closing, dt = 0.08)
{
  const a = body({ x: 0, vx: 24, parts: [{ x: 1.0, z: 0, y: 0.9, r: 0.35, i: 7 }] });
  const b = body({ x: 5.0, vx: -24, parts: [{ x: 4.0, z: 0, y: 0.9, r: 0.35, i: 9 }] });
  const r = nudge(a, b, 0.08);
  assertFiniteResult(r);
  assert.equal(r.ia, 7);
  assert.equal(r.ib, 9);
  assert.ok(Math.abs(r.force - 48) < 1e-9);
  assert.equal(r.ax, 0);
  assert.equal(r.az, 0);
  assert.equal(r.bx, 0);
  assert.equal(r.bz, 0);
  assert.ok(b.vx + r.bvx - (a.vx + r.avx) > 0, 'must separate after swept hit');
  assert.ok(keAfter(a, b, r) < ke(a, b));
}

// 3. Off-center part hits produce opposite-signed small yaw impulses
{
  const aR = body({ x: 0, z: 0, vz: -10, parts: [{ x: 1.2, z: -1.5, y: 0.9, r: 0.5, i: 1 }] });
  const bR = body({ x: 1.2, z: -2.4, vz: 0 });
  const rR = nudge(aR, bR, 0.016);
  const aL = body({ x: 0, z: 0, vz: -10, parts: [{ x: -1.2, z: -1.5, y: 0.9, r: 0.5, i: 2 }] });
  const bL = body({ x: -1.2, z: -2.4, vz: 0 });
  const rL = nudge(aL, bL, 0.016);
  assertFiniteResult(rR);
  assertFiniteResult(rL);
  assert.ok(rR.spinA < 0 && Math.abs(rR.spinA) <= 2.4);
  assert.ok(rL.spinA > 0 && Math.abs(rL.spinA) <= 2.4);
  assert.ok(Math.abs(rR.spinA + rL.spinA) < 1e-12);
}

// 4. High bridges, jumping clearance, and vertical sphere overlap
{
  assert.equal(nudge(body({ x: 0, h: 0, vx: 24 }), body({ x: 0.5, h: 3.5, vx: -24 }), 0.05), null);
  assert.equal(nudge(body({ x: 0, h: 0, vx: 10 }), body({ x: 0.5, h: 2.0, vx: -10, v: 6 }), 0.04), null);
  assert.equal(nudge(body({ x: 0, h: 0 }), body({ x: 1.0, h: 1.85 }), 0.016), null);
  const partial = nudge(body({ x: 0, h: 0, vx: 4 }), body({ x: 1.2, h: 1.0, vx: -4 }), 0.016);
  assertFiniteResult(partial);
  assert.ok(
    partial.force > 0 &&
      keAfter(body({ x: 0, h: 0, vx: 4 }), body({ x: 1.2, h: 1.0, vx: -4 }), partial) <=
        ke(body({ vx: 4 }), body({ vx: -4 })),
  );
}

// 5. No rebounding while separating, no snapping, no repeated overlap ping-pong
{
  // Deep overlap already separating slowly -> positional only, capped, zero velocity rebound
  const deepA = body({ x: 0, vx: -0.5 }),
    deepB = body({ x: 1.0, vx: 0.5 });
  const rDeep = nudge(deepA, deepB, 0.016);
  assertFiniteResult(rDeep);
  assert.equal(rDeep.avx, 0);
  assert.equal(rDeep.bvx, 0);
  assert.equal(rDeep.spinA, 0);
  assert.equal(rDeep.spinB, 0);
  assert.equal(rDeep.force, 0);
  assert.ok(rDeep.ax < 0 && rDeep.bx > 0 && rDeep.bx - rDeep.ax <= 0.35 + 1e-9);

  // Shallow overlap clearing naturally within dt -> null
  assert.equal(nudge(body({ x: 0, vx: -4 }), body({ x: 1.82, vx: 4 }), 0.016), null);

  // Multi-tick bounce: single rebound, monotonic separation, no energy creation
  const sA = body({ x: 0, vx: 12 }),
    sB = body({ x: 1.8, vx: -12 });
  let prevKE = ke(sA, sB),
    rebounds = 0;
  for (let t = 0; t < 20; t++) {
    const r = nudge(sA, sB, 0.016);
    if (r) {
      assertFiniteResult(r);
      if (r.avx !== 0 || r.bvx !== 0) rebounds++;
      sA.x += r.ax;
      sA.z += r.az;
      sA.vx += r.avx;
      sA.vz += r.avz;
      sB.x += r.bx;
      sB.z += r.bz;
      sB.vx += r.bvx;
      sB.vz += r.bvz;
      const curKE = ke(sA, sB);
      assert.ok(curKE <= prevKE + 1e-9);
      prevKE = curKE;
    }
    sA.x += sA.vx * 0.016;
    sB.x += sB.vx * 0.016;
  }
  assert.equal(rebounds, 1);
  assert.equal(nudge(sA, sB, 0.016), null);

  // Stationary overlap depenetration converges smoothly without velocity or ping-pong
  const stA = body({ x: 0 }),
    stB = body({ x: 1.2 });
  for (let t = 0; t < 20; t++) {
    const r = nudge(stA, stB, 0.016);
    if (!r) break;
    assert.equal(r.avx, 0);
    assert.equal(r.bvx, 0);
    assert.ok(r.bx - r.ax <= 0.35 + 1e-9);
    stA.x += r.ax;
    stB.x += r.bx;
  }
  assert.equal(nudge(stA, stB, 0.016), null);
  assert.ok(stB.x - stA.x >= 1.86 && stB.x - stA.x <= 1.89);
}

// 6. Closest substantial contact & stable order-independent tie-breaking
{
  const pA1 = { x: 1.0, z: 1.0, y: 0.9, r: 0.6, i: 4 };
  const pA2 = { x: 1.0, z: -1.0, y: 0.9, r: 0.6, i: 2 };
  const pB1 = { x: 2.0, z: 1.0, y: 0.9, r: 0.6, i: 8 };
  const pB2 = { x: 2.0, z: -1.0, y: 0.9, r: 0.6, i: 5 };
  const r1 = nudge(body({ x: 0, vx: 6, parts: [pA1, pA2] }), body({ x: 3, vx: -6, parts: [pB1, pB2] }), 0.02);
  const r2 = nudge(body({ x: 0, vx: 6, parts: [pA2, pA1] }), body({ x: 3, vx: -6, parts: [pB2, pB1] }), 0.02);
  assert.equal(r1.ia, 2);
  assert.equal(r1.ib, 5);
  assert.deepEqual(r1, r2);
  // Negligible graze below slop -> null
  assert.equal(nudge(body({ x: 0 }), body({ x: 1.875 }), 0.016), null);
}

// 7. Mass-ratio & energy conservation sweep
{
  const ratios = [
    [0.01, 10],
    [0.2, 5],
    [1, 1],
    [5, 0.2],
    [1000, 1],
  ];
  for (const [mA, mB] of ratios) {
    for (let k = 0; k < 6; k++) {
      const ang = k * 0.55;
      const a = body({
        x: 0,
        z: 0,
        vx: Math.cos(ang) * 18,
        vz: Math.sin(ang) * 18,
        mass: mA,
        parts: [{ x: Math.cos(ang) * 0.8, z: Math.sin(ang) * 0.8, y: 0.9, r: 0.6, i: 1 }],
      });
      const b = body({
        x: Math.cos(ang) * 2.1,
        z: Math.sin(ang) * 2.1,
        vx: -Math.cos(ang) * 12,
        vz: -Math.sin(ang) * 12 + 3,
        mass: mB,
        parts: [{ x: Math.cos(ang) * 1.4, z: Math.sin(ang) * 1.4, y: 0.9, r: 0.6, i: 2 }],
      });
      const r = nudge(a, b, 0.04);
      assertFiniteResult(r);
      assert.ok(Math.abs(mA * r.avx + mB * r.bvx) < 1e-8);
      assert.ok(Math.abs(mA * r.avz + mB * r.bvz) < 1e-8);
      assert.ok(Math.abs(mA * r.ax + mB * r.bx) < 1e-8);
      assert.ok(Math.abs(mA * r.az + mB * r.bz) < 1e-8);
      assert.ok(keAfter(a, b, r) <= ke(a, b) + 1e-9);
      const dvA = Math.hypot(r.avx, r.avz),
        dvB = Math.hypot(r.bvx, r.bvz);
      assert.ok(Math.abs(dvA * mA - dvB * mB) < 1e-8);
    }
  }
}

// 8. Edge cases: self, non-finite, coincident overlap, >48 parts cap, immutability
{
  const a = body({ x: 0, vx: 5 });
  assert.equal(nudge(a, a, 0.016), null);
  assert.equal(nudge(null, a, 0.016), null);
  assert.equal(nudge(a, body({ x: 1 }), 0), null);
  assert.equal(nudge(a, body({ x: 1 }), -0.02), null);
  assert.equal(nudge(a, body({ x: 1 }), Number.NaN), null);
  assert.equal(nudge(body({ mass: 0 }), body({ x: 1 }), 0.016), null);
  assert.equal(nudge(body({ x: Number.NaN }), body({ x: 1 }), 0.016), null);
  assert.equal(nudge(body({ vx: Infinity }), body({ x: 1 }), 0.016), null);

  // Coincident exact overlap -> finite deterministic separation
  const c = nudge(body({ x: 2, z: 3 }), body({ x: 2, z: 3 }), 0.016);
  assertFiniteResult(c);
  assert.ok(c.ax < 0 && c.bx > 0 && c.force === 0);

  // >48 parts ignored + malformed parts skipped
  const manyParts = Array.from({ length: 52 }, (_, i) =>
    i < 48
      ? { x: -50, z: 0, y: 0.9, r: i % 5 === 0 ? Number.NaN : 0.3, i }
      : { x: 10, z: 0, y: 0.9, r: 0.9, i },
  );
  assert.equal(nudge(body({ x: -50, parts: manyParts }), body({ x: 10 }), 0.016), null);

  // Immutability check via deep freeze
  const fA = Object.freeze({
    x: 0,
    z: 0,
    h: 0,
    vx: 8,
    vz: 0,
    v: 0,
    mass: 1,
    parts: Object.freeze([Object.freeze({ x: 0.9, z: 0.3, y: 0.9, r: 0.5, i: 0 })]),
  });
  const fB = Object.freeze({
    x: 1.8,
    z: 0.3,
    h: 0,
    vx: -8,
    vz: 0,
    v: 0,
    mass: 1,
    parts: Object.freeze([Object.freeze({ x: 1.2, z: 0.3, y: 0.9, r: 0.5, i: 0 })]),
  });
  assertFiniteResult(nudge(fA, fB, 0.02));
}

// 9. Benchmark maximum roster: 8 players x 48 live parts each (28 pairs/tick)
{
  const makeRig = (id, x, z, h, vx, vz) => ({
    x,
    z,
    h,
    vx,
    vz,
    v: 0,
    mass: 1 + (id % 3) * 0.5,
    parts: Array.from({ length: 48 }, (_, i) => ({
      x: x + ((i % 8) - 3.5) * 0.42,
      z: z + (Math.floor(i / 8) - 2.5) * 0.48,
      y: h + 0.45 + (i % 3) * 0.35,
      r: 0.32,
      i,
    })),
  });
  const roster = [
    makeRig(0, 0, 0, 0, 22, 4),
    makeRig(1, 2.8, 0.4, 0, -20, -3),
    makeRig(2, 12, 0, 0, 18, -8),
    makeRig(3, 14.5, 1.2, 0, -24, 6),
    makeRig(4, 0, 0, 4.5, 24, 0), // high bridge above rig 0/1
    makeRig(5, -18, 15, 0, 12, -12),
    makeRig(6, 30, -20, 0, -15, 10),
    makeRig(7, 28, -18, 0, 20, -14),
  ];
  const runTick = () => {
    let hits = 0;
    for (let i = 0; i < roster.length; i++) {
      for (let j = i + 1; j < roster.length; j++) {
        const r = nudge(roster[i], roster[j], 0.05);
        if (r) {
          assertFiniteResult(r);
          hits++;
        }
      }
    }
    return hits;
  };
  for (let w = 0; w < 50; w++) runTick();
  const TICKS = 400;
  let totalHits = 0;
  const t0 = performance.now();
  for (let t = 0; t < TICKS; t++) totalHits += runTick();
  const elapsedMs = performance.now() - t0;
  const msPerTick = elapsedMs / TICKS;
  assert.ok(totalHits > 0, 'benchmark roster should produce real contacts');
  assert.ok(msPerTick < 5, `too slow: ${msPerTick.toFixed(3)} ms/tick`);
  console.log(
    `All tests passed. 8-player x 48-part roster: ${msPerTick.toFixed(3)} ms/tick (${TICKS * 28} pairs in ${elapsedMs.toFixed(1)} ms).`,
  );
}
