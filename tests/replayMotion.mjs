import assert from 'node:assert/strict';
import { inBetween } from '../src/replayMotion.js';

const TAU = Math.PI * 2;
const angDiff = (a, b) => {
  let d = (b - a + Math.PI) % TAU;
  if (d < 0) d += TAU;
  return d - Math.PI;
};

function deepFreeze(obj) {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const v of Object.values(obj)) deepFreeze(v);
  }
  return obj;
}

function makeSnap(t, qOverrides = {}) {
  return {
    t,
    q: {
      mode: 'raid',
      round: 1,
      map: 'docks',
      crew: {
        0: {
          id: 0,
          x: 0,
          z: 0,
          h: 0,
          vx: 10,
          vz: 0,
          v: 0,
          face: 0,
          angle: 0,
          ride: null,
          ghost: false,
          seat: null,
          left: false,
        },
      },
      mobs: [{ id: 10, x: 5, z: 5, h: 0, vx: 0, vz: 0, v: 0, face: 0, angle: 0 }],
      boss: { id: 99, x: 20, z: 20, h: 0, vx: 0, vz: 0, v: 0, face: 0, angle: 0 },
      scrap: [{ id: 200, x: 1, z: 1, h: 0 }],
      props: [{ id: 1, kind: 'crate', x: 3, z: 3 }],
      fx: [{ kind: 'spark', x: 2, z: 2 }],
      game: { score: 400, clock: 90, nested: { flags: [1, 2, 3] } },
      extraAnchor: { heavy: [7, 11, 13, 17] },
      ...qOverrides,
    },
  };
}

// 1. Frozen immutability, boundary returns, reference sharing, no extrapolation
{
  const a = deepFreeze(makeSnap(10.0));
  const b = deepFreeze(
    makeSnap(10.1, {
      crew: {
        0: { ...a.q.crew['0'], x: 1.0 },
      },
      game: { score: 450, clock: 89.9, nested: { flags: [4] } },
    }),
  );

  assert.strictEqual(inBetween(a, b, 9.5), a.q);
  assert.strictEqual(inBetween(a, b, 10.0), a.q);
  assert.strictEqual(inBetween(a, b, 10.1), b.q);
  assert.strictEqual(inBetween(a, b, 10.5), b.q);
  assert.strictEqual(inBetween(a, b, -Infinity), a.q);
  assert.strictEqual(inBetween(a, b, Infinity), b.q);
  assert.strictEqual(inBetween(a, b, Number.NaN), a.q);

  const mid = inBetween(a, b, 10.05);
  assert.notStrictEqual(mid, a.q);
  assert.strictEqual('t' in mid, false);
  assert.strictEqual(mid.game, a.q.game);
  assert.strictEqual(mid.props, a.q.props);
  assert.strictEqual(mid.fx, a.q.fx);
  assert.strictEqual(mid.extraAnchor, a.q.extraAnchor);
  assert.strictEqual(mid.mobs, a.q.mobs);
  assert.strictEqual(mid.boss, a.q.boss);
  assert.strictEqual(mid.scrap, a.q.scrap);
  assert.ok(Math.abs(mid.crew['0'].x - 0.5) < 1e-12);

  // Completely static frames reuse a.q directly
  const staticB = deepFreeze(makeSnap(10.1, { crew: { 0: { ...a.q.crew['0'] } } }));
  assert.strictEqual(inBetween(a, staticB, 10.05), a.q);
}

// 2. Snapshot-level discontinuities: dt > 0.36s, exact 0.36s, mode/round/map, reversed & zero dt
{
  const a = deepFreeze(makeSnap(1.0));
  const bLong = deepFreeze(makeSnap(1.37, { crew: { 0: { ...a.q.crew['0'], x: 3.7 } } }));
  assert.strictEqual(inBetween(a, bLong, 1.18), a.q);
  assert.strictEqual(inBetween(a, bLong, 1.37), bLong.q);

  // Exact 0.36s gap (including IEEE-754 1.36 - 1.0 = 0.3600000000000001) still interpolates
  const bEdge = deepFreeze(makeSnap(1.36, { crew: { 0: { ...a.q.crew['0'], x: 3.6 } } }));
  const midEdge = inBetween(a, bEdge, 1.18);
  assert.ok(Math.abs(midEdge.crew['0'].x - 1.8) < 1e-9);

  for (const field of [{ mode: 'lobby' }, { round: 2 }, { map: 'vault' }]) {
    const bDiff = deepFreeze(makeSnap(1.1, { ...field, crew: { 0: { ...a.q.crew['0'], x: 1.0 } } }));
    assert.strictEqual(inBetween(a, bDiff, 1.05), a.q);
    assert.strictEqual(inBetween(a, bDiff, 1.1), bDiff.q);
  }

  // Reversed time and zero dt
  const bRev = deepFreeze(makeSnap(0.9, { crew: { 0: { ...a.q.crew['0'], x: 1.0 } } }));
  assert.strictEqual(inBetween(a, bRev, 0.95), a.q);
  assert.strictEqual(inBetween(a, bRev, 1.05), a.q);
  const bZero = deepFreeze(makeSnap(1.0, { crew: { 0: { ...a.q.crew['0'], x: 1.0 } } }));
  assert.strictEqual(inBetween(a, bZero, 1.0), a.q);
  assert.strictEqual(inBetween(a, bZero, 1.001), bZero.q);
}

// 3. Rest stability (no wiggles) and ballistic jumps (apex, rising, falling, landing)
{
  // At rest with small velocity jitter -> zero wiggles, exact ref shared
  const aRest = deepFreeze(
    makeSnap(2.0, {
      crew: { 0: { id: 0, x: 4, z: -2, h: 0, vx: 0.35, vz: -0.25, v: 0.08, face: 1, angle: 1 } },
    }),
  );
  const bRest = deepFreeze(
    makeSnap(2.1, {
      crew: { 0: { id: 0, x: 4, z: -2, h: 0, vx: -0.2, vz: 0.3, v: -0.08, face: 1, angle: 1 } },
    }),
  );
  for (let i = 1; i < 10; i++) {
    assert.strictEqual(inBetween(aRest, bRest, 2.0 + i * 0.01), aRest.q);
  }

  // Symmetric ballistic apex jump: h0=1, v0=+2, g=20, dt=0.2 => h1=1, v1=-2
  const aJump = deepFreeze(
    makeSnap(0.0, {
      crew: { 0: { id: 0, x: 0, z: 0, h: 1.0, vx: 5, vz: 0, v: 2.0, face: 0, angle: 0 } },
    }),
  );
  const bJump = deepFreeze(
    makeSnap(0.2, {
      crew: { 0: { id: 0, x: 1.0, z: 0, h: 1.0, vx: 5, vz: 0, v: -2.0, face: 0, angle: 0 } },
    }),
  );
  for (const tau of [0.05, 0.1, 0.15]) {
    const expectedH = 1.0 + 2.0 * tau - 10.0 * tau * tau;
    const q = inBetween(aJump, bJump, tau);
    assert.ok(Math.abs(q.crew['0'].h - expectedH) < 1e-12, `apex h mismatch at ${tau}`);
  }

  // Asymmetric ballistic apex jump: h0=0.5, v0=3, g=15, dt=0.3 => h1=0.725, v1=-1.5
  const aAsym = deepFreeze(
    makeSnap(1.0, {
      crew: { 0: { id: 0, x: 0, z: 0, h: 0.5, vx: 0, vz: 0, v: 3.0 } },
    }),
  );
  const bAsym = deepFreeze(
    makeSnap(1.3, {
      crew: { 0: { id: 0, x: 0, z: 0, h: 0.725, vx: 0, vz: 0, v: -1.5 } },
    }),
  );
  for (let i = 1; i < 18; i++) {
    const tau = (i / 18) * 0.3;
    const expected = 0.5 + 3.0 * tau - 7.5 * tau * tau;
    const q = inBetween(aAsym, bAsym, 1.0 + tau);
    assert.ok(Math.abs(q.crew['0'].h - expected) < 1e-12);
  }

  // Landing deceleration never dips below ground (h = 0)
  const aLand = deepFreeze(makeSnap(3.0, { crew: { 0: { id: 0, x: 0, z: 0, h: 0.4, v: -6.0 } } }));
  const bLand = deepFreeze(makeSnap(3.1, { crew: { 0: { id: 0, x: 0, z: 0, h: 0.0, v: 0.0 } } }));
  let prevH = 0.4;
  for (let i = 1; i < 20; i++) {
    const h = inBetween(aLand, bLand, 3.0 + (i / 20) * 0.1).crew['0'].h;
    assert.ok(h >= 0 && h <= prevH + 1e-12);
    prevH = h;
  }
}

// 4. Spin wrapping across +-pi (face, angle, rig.heading) and multi-turn invariance
{
  const aSpin = deepFreeze(
    makeSnap(4.0, {
      crew: {
        0: {
          id: 0,
          x: 0,
          z: 0,
          h: 0,
          face: 3.05,
          angle: -3.0,
          rig: { rev: 3, heading: 3.1, tilt: [0, 0, 0] },
        },
        1: { id: 1, x: 0, z: 0, h: 0, face: 0.4, angle: 0.0 },
      },
    }),
  );
  const bSpin = deepFreeze(
    makeSnap(4.1, {
      crew: {
        0: {
          id: 0,
          x: 0,
          z: 0,
          h: 0,
          face: -3.05,
          angle: 3.0,
          rig: { rev: 3, heading: -3.1, tilt: [0, 0, 0] },
        },
        1: { id: 1, x: 0, z: 0, h: 0, face: 0.4 + TAU, angle: 0.0 },
      },
    }),
  );

  const dFace = angDiff(3.05, -3.05);
  const dAngle = angDiff(-3.0, 3.0);
  const dHead = angDiff(3.1, -3.1);
  assert.ok(dFace > 0 && dFace < 0.2);
  assert.ok(dAngle < 0 && dAngle > -0.3);

  for (const u of [0.25, 0.5, 0.75]) {
    const q = inBetween(aSpin, bSpin, 4.0 + u * 0.1);
    const c0 = q.crew['0'];
    assert.ok(c0.face >= -Math.PI && c0.face <= Math.PI);
    assert.ok(c0.angle >= -Math.PI && c0.angle <= Math.PI);
    assert.ok(c0.rig.heading >= -Math.PI && c0.rig.heading <= Math.PI);
    assert.ok(Math.abs(c0.face) > 3.0, 'face must wrap via +-pi, not through 0');
    assert.ok(Math.abs(c0.angle) > 2.9, 'angle must wrap via +-pi, not through 0');
    assert.ok(Math.abs(c0.rig.heading) > 3.05, 'rig.heading must wrap via +-pi');
    assert.ok(Math.abs(angDiff(3.05, c0.face) - dFace * u) < 1e-12);
    assert.ok(Math.abs(angDiff(-3.0, c0.angle) - dAngle * u) < 1e-12);
    const e = u * u * (3 - 2 * u);
    assert.ok(Math.abs(angDiff(3.1, c0.rig.heading) - dHead * e) < 1e-12);
    // Equivalent angle +2pi must not spin
    assert.strictEqual(q.crew['1'], aSpin.q.crew['1']);
  }
}

// 5. Actor-level discontinuities: teleport, ghost, mount/dismount, seat, left, boss id respawn
{
  const aDisc = deepFreeze(
    makeSnap(5.0, {
      crew: {
        0: { id: 0, x: 0, z: 0, h: 0, vx: 0, vz: 0, ride: null, ghost: false, seat: null, left: false },
        1: { id: 1, x: 0, z: 0, h: 0, vx: 0, vz: 0, ride: null, ghost: false, seat: null, left: false },
        2: { id: 2, x: 0, z: 0, h: 0, vx: 5, vz: 0, ride: null, ghost: false, seat: null, left: false },
        3: { id: 3, x: 0, z: 0, h: 0, vx: 5, vz: 0, ride: 0, ghost: false, seat: 0, left: false },
        4: { id: 4, x: 0, z: 0, h: 0, vx: 5, vz: 0, ride: 1, ghost: false, seat: 0, left: false },
        5: { id: 5, x: 0, z: 0, h: 0, vx: 5, vz: 0, ride: null, ghost: false, seat: null, left: false },
        6: { id: 6, x: 0, z: 0, h: 0, vx: 0, vz: 0, ride: null, ghost: false, seat: null, left: false },
      },
      boss: { id: 50, x: 0, z: 0, h: 0 },
    }),
  );
  const bDisc = deepFreeze(
    makeSnap(5.1, {
      crew: {
        0: { ...aDisc.q.crew['0'], x: 15 }, // horizontal teleport
        1: { ...aDisc.q.crew['1'], h: 9 }, // vertical teleport
        2: { ...aDisc.q.crew['2'], x: 0.5, ghost: true }, // ghost toggle
        3: { ...aDisc.q.crew['3'], x: 0.5, ride: null, seat: null }, // dismount from vehicle 0
        4: { ...aDisc.q.crew['4'], x: 0.5, seat: 1 }, // seat switch
        5: { ...aDisc.q.crew['5'], x: 0.5, left: true }, // left toggle
        6: { ...aDisc.q.crew['6'], x: 0.5, ride: 0, seat: 0 }, // mount vehicle 0 (falsy id!)
      },
      boss: { id: 51, x: 1, z: 1, h: 0 }, // boss respawn with new id
    }),
  );

  assert.strictEqual(inBetween(aDisc, bDisc, 5.05), aDisc.q);
  assert.strictEqual(inBetween(aDisc, bDisc, 5.1), bDisc.q);
}

// 6. Full 8-vehicle payload with rig.heading, rig.tilt triplet, rig.rev match/mismatch
{
  const aCrew = {};
  const bCrew = {};
  for (let i = 0; i < 8; i++) {
    const heavyMesh = { lod: [i, i + 1, i + 2] };
    const parked = i === 7;
    const revMismatch = i === 6;
    const h0 = i === 0 ? 3.08 : i * 0.35;
    const h1 = parked ? h0 : i === 0 ? -3.08 : h0 + 0.18;
    aCrew[String(i)] = {
      id: i,
      x: i * 5,
      z: i * -3,
      h: 0.5,
      vx: parked ? 0 : 12 + i,
      vz: parked ? 0 : -4,
      v: 0,
      face: h0,
      angle: h0,
      ride: 100 + i,
      ghost: false,
      seat: 0,
      left: false,
      rig: { rev: 10, heading: h0, tilt: [0.02 * i, -0.01 * i, 0.0], heavyMesh },
    };
    bCrew[String(i)] = {
      ...aCrew[String(i)],
      x: parked ? i * 5 : i * 5 + (12 + i) * 0.1,
      z: parked ? i * -3 : i * -3 - 0.4,
      face: h1,
      angle: h1,
      rig: {
        rev: revMismatch ? 11 : 10,
        heading: h1,
        tilt: parked ? [0.02 * i, -0.01 * i, 0.0] : [0.02 * i + 0.12, -0.01 * i - 0.06, 0.04],
        heavyMesh,
      },
    };
  }
  const aVeh = deepFreeze(makeSnap(20.0, { crew: aCrew }));
  const bVeh = deepFreeze(makeSnap(20.1, { crew: bCrew }));

  const prevX = Array.from({ length: 8 }, (_, i) => aCrew[String(i)].x);
  const prevPitch = Array.from({ length: 8 }, (_, i) => aCrew[String(i)].rig.tilt[0]);
  for (let step = 1; step <= 6; step++) {
    const u = step / 7;
    const q = inBetween(aVeh, bVeh, 20.0 + u * 0.1);
    assert.strictEqual(Object.keys(q.crew).length, 8);
    for (let i = 0; i < 6; i++) {
      const c = q.crew[String(i)];
      assert.ok(Number.isFinite(c.x) && c.x > prevX[i]);
      assert.ok(c.rig.tilt[0] > prevPitch[i] && c.rig.tilt[0] < bCrew[String(i)].rig.tilt[0]);
      assert.strictEqual(c.rig.heavyMesh, aCrew[String(i)].rig.heavyMesh);
      prevX[i] = c.x;
      prevPitch[i] = c.rig.tilt[0];
    }
    // Vehicle 6: position moves, rig held at a because rig.rev changed 10 -> 11
    assert.ok(q.crew['6'].x > prevX[6]);
    assert.strictEqual(q.crew['6'].rig, aCrew['6'].rig);
    prevX[6] = q.crew['6'].x;
    // Vehicle 7: parked -> exact reference shared
    assert.strictEqual(q.crew['7'], aCrew['7']);
  }
}

// 7. Mobs crossing and dying + scrap + no fade-spawning + linear scaling on reordered 500 mobs
{
  const aMobs = deepFreeze(
    makeSnap(30.0, {
      mobs: [
        { id: 1, x: 0, z: 0, h: 0, vx: 40, vz: 0, face: 0, angle: 0 },
        { id: 2, x: 4, z: 0, h: 0, vx: -40, vz: 0, face: Math.PI, angle: 0 },
        { id: 3, x: 8, z: 2, h: 0, vx: 2, vz: 0, face: 0, angle: 0 }, // dies before b
      ],
      scrap: [
        { id: 90, x: 1, z: 1, h: 0.5 },
        { id: 91, x: 2, z: 2, h: 0.5 }, // collected before b
      ],
    }),
  );
  const bMobs = deepFreeze(
    makeSnap(30.1, {
      mobs: [
        { id: 2, x: 0, z: 0, h: 0, vx: -40, vz: 0, face: Math.PI, angle: 0 }, // swapped index!
        { id: 1, x: 4, z: 0, h: 0, vx: 40, vz: 0, face: 0, angle: 0 },
        { id: 4, x: 12, z: 0, h: 0, vx: 0, vz: 0, face: 0, angle: 0 }, // newly spawned
      ],
      scrap: [
        { id: 90, x: 1.4, z: 1.2, h: 0.2 },
        { id: 92, x: 5, z: 5, h: 0 }, // newly spawned scrap
      ],
    }),
  );

  const q25 = inBetween(aMobs, bMobs, 30.025);
  const q50 = inBetween(aMobs, bMobs, 30.05);
  const q75 = inBetween(aMobs, bMobs, 30.075);
  assert.strictEqual(q50.mobs.length, 3); // no fade-spawning of id:4
  assert.ok(
    Math.abs(q25.mobs[0].x - 1.0) < 1e-12 &&
      Math.abs(q50.mobs[0].x - 2.0) < 1e-12 &&
      Math.abs(q75.mobs[0].x - 3.0) < 1e-12,
  );
  assert.ok(
    Math.abs(q25.mobs[1].x - 3.0) < 1e-12 &&
      Math.abs(q50.mobs[1].x - 2.0) < 1e-12 &&
      Math.abs(q75.mobs[1].x - 1.0) < 1e-12,
  );
  assert.strictEqual(q50.mobs[2], aMobs.q.mobs[2]); // dying mob held from a until b
  assert.strictEqual(q50.scrap.length, 2);
  assert.ok(Math.abs(q50.scrap[0].x - 1.2) < 1e-12 && Math.abs(q50.scrap[0].h - 0.35) < 1e-12);
  assert.strictEqual(q50.scrap[1], aMobs.q.scrap[1]);
  assert.strictEqual(inBetween(aMobs, bMobs, 30.1), bMobs.q);

  // Linear matching under full reverse reordering of 500 mobs
  const n = 500;
  const bigA = deepFreeze(
    makeSnap(40.0, {
      mobs: Array.from({ length: n }, (_, i) => ({ id: i + 1, x: i, z: 0, h: 0 })),
    }),
  );
  const bigB = deepFreeze(
    makeSnap(40.1, {
      mobs: Array.from({ length: n }, (_, i) => ({ id: n - i, x: n - i - 1 + 1, z: 0, h: 0 })),
    }),
  );
  const bigMid = inBetween(bigA, bigB, 40.05);
  assert.strictEqual(bigMid.mobs.length, n);
  for (let i = 0; i < n; i++) {
    assert.strictEqual(bigMid.mobs[i].id, i + 1);
    assert.ok(Math.abs(bigMid.mobs[i].x - (i + 0.5)) < 1e-12);
  }
}

// 8. Irregular cadence stress, monotonicity with extreme tangents, and defensive edge cases
{
  // Irregular cadence replay sampled at 60fps across normal, tight, near-limit, and >0.36s dropout gaps
  const dts = [0.08, 0.125, 0.03, 0.35, 0.45, 0.1, 0.09];
  const frames = [];
  let t = 0,
    x = 0;
  for (let i = 0; i <= dts.length; i++) {
    frames.push(
      deepFreeze(
        makeSnap(t, {
          crew: {
            0: {
              id: 0,
              x,
              z: Math.sin(t) * 0.5,
              h: 0,
              vx: 8,
              vz: Math.cos(t) * 0.5,
              v: 0,
              face: ((t * 2) % TAU) - Math.PI,
            },
          },
        }),
      ),
    );
    if (i < dts.length) {
      t += dts[i];
      x += 8 * dts[i];
    }
  }
  let lastX = -Infinity;
  for (let i = 0; i < dts.length; i++) {
    const fa = frames[i],
      fb = frames[i + 1],
      dt = fb.t - fa.t;
    const steps = Math.max(2, Math.ceil(dt * 60));
    for (let s = 0; s <= steps; s++) {
      const sampleT = fa.t + (dt * s) / steps;
      const q = inBetween(fa, fb, sampleT);
      const cx = q.crew['0'].x;
      assert.ok(Number.isFinite(cx) && Number.isFinite(q.crew['0'].z) && Number.isFinite(q.crew['0'].face));
      if (dt > 0.36 && s > 0 && s < steps) assert.strictEqual(q, fa.q);
      assert.ok(cx >= lastX - 1e-12, `non-monotone x across irregular cadence at seg ${i}`);
      lastX = cx;
    }
  }

  // Monotonicity with extreme tangents (including Number.MAX_VALUE, Infinity, NaN, sign flips)
  const extremeVels = [
    [1e9, 1e9],
    [-1e9, 1e9],
    [1e9, -1e9],
    [-1e9, -1e9],
    [Number.MAX_VALUE, Number.MAX_VALUE],
    [-Number.MAX_VALUE, Number.MAX_VALUE],
    [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY],
    [Number.NaN, 1e6],
    [0, 0],
    [50, 50],
    [1e308, 1e308],
  ];
  for (const [p0, p1] of [
    [0, 2],
    [2, 0],
    [100, 100.01],
  ]) {
    const lo = Math.min(p0, p1),
      hi = Math.max(p0, p1),
      inc = p1 > p0;
    for (const [v0, v1] of extremeVels) {
      const fa = deepFreeze(
        makeSnap(0.0, { crew: { 0: { id: 0, x: p0, z: 0, h: p0, vx: v0, vz: 0, v: v0 } } }),
      );
      const fb = deepFreeze(
        makeSnap(0.1, { crew: { 0: { id: 0, x: p1, z: 0, h: p1, vx: v1, vz: 0, v: v1 } } }),
      );
      let prevX = p0,
        prevH = p0;
      for (let k = 1; k < 40; k++) {
        const q = inBetween(fa, fb, (k / 40) * 0.1);
        const cx = q.crew['0'].x,
          ch = q.crew['0'].h;
        assert.ok(Number.isFinite(cx) && cx >= lo - 1e-12 && cx <= hi + 1e-12);
        assert.ok(Number.isFinite(ch) && ch >= lo - 1e-12 && ch <= hi + 1e-12);
        if (inc) {
          assert.ok(cx >= prevX - 1e-12 && ch >= prevH - 1e-12);
        } else {
          assert.ok(cx <= prevX + 1e-12 && ch <= prevH + 1e-12);
        }
        prevX = cx;
        prevH = ch;
      }
    }
  }

  // Defensive edge cases: omitted optional fields, NaN poisoning in b, malformed rig.tilt, null frames
  const aMin = deepFreeze(
    makeSnap(1.0, {
      crew: { 0: { id: 0, x: 1, z: 2 } },
      mobs: [{ id: 7, x: 3, z: 4, face: 0.5, rig: { rev: 1, heading: 0.2, tilt: [0, 1] } }],
      boss: null,
      scrap: [],
    }),
  );
  const bMin = deepFreeze(
    makeSnap(1.1, {
      crew: { 0: { id: 0, x: 2, z: 4 } },
      mobs: [
        { id: 7, x: Number.NaN, z: 5, face: Number.NaN, rig: { rev: 1, heading: Number.NaN, tilt: [1, 2] } },
      ],
      boss: null,
      scrap: [],
    }),
  );
  const qMin = inBetween(aMin, bMin, 1.05);
  assert.ok(Math.abs(qMin.crew['0'].x - 1.5) < 1e-12 && Math.abs(qMin.crew['0'].z - 3.0) < 1e-12);
  assert.strictEqual('h' in qMin.crew['0'], false);
  assert.strictEqual('face' in qMin.crew['0'], false);
  assert.strictEqual(qMin.mobs[0].x, 3);
  assert.ok(Math.abs(qMin.mobs[0].z - 4.5) < 1e-12);
  assert.strictEqual(qMin.mobs[0].face, 0.5);
  assert.strictEqual(qMin.mobs[0].rig, aMin.q.mobs[0].rig);
  assert.strictEqual(inBetween(null, bMin, 1.05), bMin.q);
  assert.strictEqual(inBetween(aMin, null, 1.05), aMin.q);
  assert.strictEqual(inBetween(null, null, 1.05), null);
}
