import assert from 'node:assert/strict';
import { Motion } from '../src/motion.js';

const KEYS = [
  'lean',
  'bank',
  'twist',
  'look',
  'armR',
  'armL',
  'foreR',
  'foreL',
  'elbowR',
  'elbowL',
  'kneeR',
  'kneeL',
  'dip',
];
const ZERO = Object.fromEntries(KEYS.map((k) => [k, 0]));
const base = (over = {}) => ({
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  speed: 0,
  held: false,
  fire: false,
  hit: false,
  alive: true,
  reduced: false,
  ...over,
});

function assertValidPose(p, label = '') {
  assert.deepEqual(Object.keys(p), KEYS, `${label} exact keys`);
  for (const k of KEYS) {
    const v = p[k];
    assert.equal(typeof v, 'number', `${label} ${k} number`);
    assert.ok(Number.isFinite(v), `${label} ${k} finite`);
    assert.ok(!Object.is(v, -0), `${label} ${k} not -0`);
    if (k === 'dip') assert.ok(v >= -0.16 && v <= 0.04, `${label} dip bounds: ${v}`);
    else if (k === 'kneeR' || k === 'kneeL') assert.ok(v >= 0 && v <= 0.7, `${label} ${k} bounds: ${v}`);
    else assert.ok(Math.abs(v) <= 0.7, `${label} ${k} bounds: ${v}`);
  }
}

// 1. Exact keys, zeros on !alive / reduced, no state leak on mutation, graceful invalid inputs
{
  const m = new Motion(7);
  const p0 = m.tick(1 / 60, base());
  assertValidPose(p0, 'spawn');
  assert.deepEqual(p0, ZERO);

  const p1 = m.tick(1 / 60, base({ fire: true }));
  assertValidPose(p1, 'active');
  p1.armR = 999;
  const p2 = m.tick(0, base());
  assertValidPose(p2, 'dt=0 after mutation');
  assert.ok(Math.abs(p2.armR) <= 0.7);

  assert.deepEqual(m.tick(1 / 60, base({ alive: false, fire: true, hit: true })), ZERO);
  assert.deepEqual(m.tick(1 / 60, base({ reduced: true, fire: true, hit: true })), ZERO);

  // Invalid inputs never throw or produce NaN/Infinity
  for (const [dt, fr] of [
    [NaN, base()],
    [-0.1, base()],
    [Infinity, base()],
    [undefined, null],
    [1 / 60, { x: NaN, y: Infinity, z: -Infinity, yaw: NaN, pitch: 99, speed: -5, alive: true }],
    [1 / 60, {}],
  ]) {
    assertValidPose(m.tick(dt, fr), 'invalid');
  }
}

// 2. Determinism at variable dt (including 0) and idempotence of dt=0
{
  const dts = [1 / 60, 0, 0.008, 0.025, 0, 0.017, 0.04, 0.012, 0.033, 0, 0.02];
  const run = (seed) => {
    const m = new Motion(seed);
    let x = 0,
      yaw = 0;
    return dts.map((dt, i) => {
      x += dt * (i % 2 ? 3 : -2);
      yaw += dt * 1.8;
      const out = m.tick(dt, base({ x, yaw, speed: 3, held: i < 6, fire: i === 6, hit: i === 8 }));
      assertValidPose(out, `det-${i}`);
      return out;
    });
  };
  const a = run(42),
    b = run(42);
  assert.deepEqual(a, b, 'same seed and variable dt sequence must be bit-identical');

  // Calling dt=0 mid-motion returns identical pose without corrupting trajectory
  const m1 = new Motion(9),
    m2 = new Motion(9);
  for (let i = 0; i < 10; i++) {
    const f = base({ x: i * 0.05, yaw: i * 0.03, speed: 3, held: true });
    m1.tick(1 / 60, f);
    m2.tick(1 / 60, f);
  }
  const before = m1.tick(1 / 60, base({ x: 0.55, yaw: 0.33, speed: 3, fire: true }));
  const same = m1.tick(0, base({ x: 0.55, yaw: 0.33, speed: 3, fire: true }));
  assert.deepEqual(same, before, 'dt=0 mid-stream must be a pure no-op');
  const after1 = m1.tick(1 / 60, base({ x: 0.6, yaw: 0.36, speed: 3 }));
  m2.tick(1 / 60, base({ x: 0.55, yaw: 0.33, speed: 3, fire: true }));
  const after2 = m2.tick(1 / 60, base({ x: 0.6, yaw: 0.36, speed: 3 }));
  assert.deepEqual(after1, after2, 'dt=0 must not perturb subsequent steps');
}

// 3. First spawn & respawn & teleport/warp must not fire or retain residual state
{
  const m = new Motion(3);
  assert.deepEqual(m.tick(1 / 60, base({ x: 25, y: 4, z: -12, fire: true, hit: true })), ZERO);
  for (let i = 0; i < 20; i++) {
    const p = m.tick(1 / 60, base({ x: 25, y: 4, z: -12 }));
    assert.ok(Math.abs(p.armR) < 0.03, 'no fire on first spawn');
    assert.ok(Math.abs(p.lean) < 0.03, 'no hit recoil on first spawn');
    assert.ok(Math.abs(p.dip) < 0.01, 'no dip spike on first spawn');
  }

  // Build strong active motion, then teleport with fire+hit
  let active;
  for (let i = 0; i < 6; i++) {
    active = m.tick(1 / 60, base({ x: 25 + i * 0.1, y: 4, z: -12, speed: 6, fire: i === 0, hit: i === 1 }));
  }
  assert.ok(Math.abs(active.armR) > 0.15 || Math.abs(active.lean) > 0.15, 'motion was active pre-warp');
  const warped = m.tick(1 / 60, base({ x: -10, y: 0, z: 30, fire: true, hit: true }));
  assert.deepEqual(warped, ZERO, 'warp resets to neutral');
  for (let i = 0; i < 20; i++) {
    const p = m.tick(1 / 60, base({ x: -10, y: 0, z: 30 }));
    assert.ok(Math.abs(p.armR) < 0.03, 'no fire on teleport');
    assert.ok(Math.abs(p.lean) < 0.03, 'no hit/land recoil on teleport');
    assert.ok(Math.abs(p.dip) < 0.01, 'no landing dip on teleport');
  }

  // Respawn from !alive also suppresses fire/hit
  m.tick(1 / 60, base({ alive: false }));
  assert.deepEqual(m.tick(1 / 60, base({ x: 5, y: 0, z: 5, fire: true, hit: true })), ZERO);
  for (let i = 0; i < 15; i++) {
    const p = m.tick(1 / 60, base({ x: 5, y: 0, z: 5 }));
    assert.ok(Math.abs(p.armR) < 0.03 && Math.abs(p.lean) < 0.03);
  }
}

// 4. Subtle rest sway & zero cumulative drift
{
  const m = new Motion(11);
  m.tick(1 / 60, base());
  let maxLean = 0,
    maxDip = 0;
  for (let i = 0; i < 240; i++) {
    const p = m.tick(1 / 60, base());
    assertValidPose(p, 'rest');
    maxLean = Math.max(maxLean, Math.abs(p.lean));
    maxDip = Math.max(maxDip, Math.abs(p.dip));
  }
  assert.ok(maxLean > 0.004 && maxLean < 0.04, `subtle breathing lean: ${maxLean}`);
  assert.ok(maxDip < 0.01, `subtle rest dip: ${maxDip}`);
}

// 5. Yaw wrap continuity and head look into turns (including variable dt consistency)
{
  const raw = new Motion(5),
    wrapped = new Motion(5);
  const wrap = (a) => ((a = (a + Math.PI) % (Math.PI * 2)) < 0 ? a + Math.PI : a - Math.PI);
  let y = Math.PI - 0.35;
  raw.tick(1 / 60, base({ yaw: y }));
  wrapped.tick(1 / 60, base({ yaw: wrap(y) }));
  let lastRaw;
  for (let i = 0; i < 20; i++) {
    y += 0.05; // +3 rad/s left turn across +pi -> -pi
    lastRaw = raw.tick(1 / 60, base({ yaw: y }));
    const wOut = wrapped.tick(1 / 60, base({ yaw: wrap(y) }));
    for (const k of KEYS) {
      assert.ok(Math.abs(lastRaw[k] - wOut[k]) < 1e-9, `yaw wrap parity on ${k}`);
    }
  }
  assert.ok(lastRaw.look > 0.22, `head looks left into left turn: ${lastRaw.look}`);

  // Right turn looks negative; exact +2*pi jump causes zero spike
  const mr = new Motion(5);
  mr.tick(1 / 60, base({ yaw: 0 }));
  let rOut;
  for (let i = 1; i <= 30; i++) rOut = mr.tick(1 / 60, base({ yaw: -i * (2.5 / 60) }));
  assert.ok(rOut.look < -0.22, `head looks right into right turn: ${rOut.look}`);

  const mj = new Motion(5);
  for (let i = 0; i < 10; i++) mj.tick(1 / 60, base({ yaw: 0.4 }));
  const jOut = mj.tick(1 / 60, base({ yaw: 0.4 + Math.PI * 2 }));
  assert.ok(Math.abs(jOut.look) < 0.03, `2pi yaw jump must not spike look: ${jOut.look}`);

  // Variable dt consistency on steady turn
  const turnEnd = (steps) => {
    const m = new Motion(1);
    m.tick(1 / 60, base({ yaw: 0 }));
    let yaw = 0,
      out = ZERO;
    for (const dt of steps) {
      yaw += 2.5 * dt;
      out = m.tick(dt, base({ yaw }));
    }
    return out.look;
  };
  const look60 = turnEnd(Array(36).fill(1 / 60));
  const look20 = turnEnd(Array(12).fill(1 / 20));
  const lookVar = turnEnd([0.01, 0, 0.04, 0.02, 0.03, 0.05, 0, 0.05, 0.1, 0.1, 0.2]);
  assert.ok(Math.abs(look60 - look20) < 0.03, `60Hz vs 20Hz turn look: ${look60} vs ${look20}`);
  assert.ok(Math.abs(look60 - lookVar) < 0.04, `60Hz vs variable-dt turn look: ${look60} vs ${lookVar}`);
}

// 6. Dribble gather vs empty, shot release follow-through on held->false & fire, and residual decay
{
  const mEmpty = new Motion(2),
    mHeld = new Motion(2);
  let pEmpty, pHeld;
  for (let i = 0; i < 40; i++) {
    pEmpty = mEmpty.tick(1 / 60, base({ held: false }));
    pHeld = mHeld.tick(1 / 60, base({ held: true }));
  }
  assert.ok(pHeld.lean > pEmpty.lean + 0.08, 'gather leans forward');
  assert.ok(pHeld.dip < pEmpty.dip - 0.02, 'gather drops hips');
  assert.ok(pHeld.foreR < -0.1, `gather flexes forearm into pocket: ${pHeld.foreR}`);
  assert.ok(pHeld.kneeR > 0.1, `gather bends knees: ${pHeld.kneeR}`);

  // Moving dribble produces rhythmic arm/forearm pump
  const md = new Motion(2);
  let z = 0,
    minArm = 1,
    maxArm = -1,
    minFore = 1,
    maxFore = -1;
  for (let i = 0; i < 90; i++) {
    z -= 4.5 / 60;
    const p = md.tick(1 / 60, base({ z, speed: 4.5, held: true }));
    if (i > 25) {
      minArm = Math.min(minArm, p.armR);
      maxArm = Math.max(maxArm, p.armR);
      minFore = Math.min(minFore, p.foreR);
      maxFore = Math.max(maxFore, p.foreR);
    }
  }
  assert.ok(maxArm - minArm > 0.08, `dribble armR pump range: ${maxArm - minArm}`);
  assert.ok(maxFore - minFore > 0.06, `dribble foreR pump range: ${maxFore - minFore}`);

  // Release (held true -> false, fire: false) triggers upward reach + follow-through, then decays
  let minArmR = 0,
    minArmL = 0,
    maxForeR = -1,
    maxTwist = -1,
    last;
  for (let i = 0; i < 30; i++) {
    const p = mHeld.tick(1 / 60, base({ held: false, fire: false }));
    minArmR = Math.min(minArmR, p.armR);
    minArmL = Math.min(minArmL, p.armL);
    maxForeR = Math.max(maxForeR, p.foreR);
    maxTwist = Math.max(maxTwist, p.twist);
  }
  assert.ok(minArmR < -0.25, `shot release raises armR: ${minArmR}`);
  assert.ok(minArmR < minArmL && minArmL < -0.14, `shooting arm higher than guide: ${minArmR} vs ${minArmL}`);
  assert.ok(maxForeR > 0.12, `shot release extends foreR: ${maxForeR}`);
  assert.ok(maxTwist > 0.08, `shot release leads right shoulder: ${maxTwist}`);

  // Residual decay at both small and large dt
  for (let i = 0; i < 120; i++) last = mHeld.tick(1 / 60, base({ held: false }));
  assert.ok(
    Math.abs(last.armR) < 0.03 && Math.abs(last.foreR) < 0.025 && Math.abs(last.twist) < 0.025,
    'shot decays to rest',
  );

  const mBigDt = new Motion(2);
  mBigDt.tick(1 / 60, base());
  mBigDt.tick(0.02, base({ fire: true }));
  const decayed = mBigDt.tick(2.0, base());
  assertValidPose(decayed, 'large-dt decay');
  assert.ok(Math.abs(decayed.armR) < 0.03 && Math.abs(decayed.lean) < 0.03, 'large-dt residual decay');
}

// 7. Sudden lateral cuts: balance bank, counter-twist, asymmetric plant knee
{
  const cut = (dir) => {
    const m = new Motion(4);
    let x = 0;
    for (let i = 0; i < 30; i++) {
      x -= dir * (5 / 60);
      m.tick(1 / 60, base({ x, speed: 5 }));
    }
    let peakBank = 0,
      peakTwist = 0,
      maxKR = 0,
      maxKL = 0;
    for (let i = 0; i < 20; i++) {
      x += dir * (5 / 60);
      const p = m.tick(1 / 60, base({ x, speed: 5 }));
      assertValidPose(p, 'cut');
      if (Math.abs(p.bank) > Math.abs(peakBank)) peakBank = p.bank;
      if (Math.abs(p.twist) > Math.abs(peakTwist)) peakTwist = p.twist;
      maxKR = Math.max(maxKR, p.kneeR);
      maxKL = Math.max(maxKL, p.kneeL);
    }
    return { peakBank, peakTwist, maxKR, maxKL };
  };
  const right = cut(1),
    left = cut(-1);
  assert.ok(
    right.peakBank > 0.15 && left.peakBank < -0.15,
    `symmetric bank on cuts: ${right.peakBank} vs ${left.peakBank}`,
  );
  assert.ok(right.peakTwist < -0.05 && left.peakTwist > 0.05, 'counter-twist on lateral cuts');
  assert.ok(
    right.maxKL > right.maxKR + 0.025 && left.maxKR > left.maxKL + 0.025,
    'asymmetric plant knee bend',
  );
}

// 8. Heel lift jumping and crouch landing from y trajectory
{
  const m = new Motion(6);
  for (let i = 0; i < 10; i++) m.tick(1 / 60, base({ y: 0 }));
  let riseDip = -1,
    landDip = 1,
    landKneeR = 0,
    landKneeL = 0,
    landLean = 0,
    end;
  for (let i = 1; i <= 150; i++) {
    const t = i / 60;
    const y = Math.max(0, 5.2 * t - 4.9 * t * t);
    const p = m.tick(1 / 60, base({ y }));
    assertValidPose(p, `jump-${i}`);
    if (t < 0.45) riseDip = Math.max(riseDip, p.dip);
    if (t > 1.0 && t < 1.5) {
      landDip = Math.min(landDip, p.dip);
      landKneeR = Math.max(landKneeR, p.kneeR);
      landKneeL = Math.max(landKneeL, p.kneeL);
      landLean = Math.max(landLean, p.lean);
    }
    end = p;
  }
  assert.ok(riseDip > 0.012 && riseDip <= 0.04, `heel lift positive dip: ${riseDip}`);
  assert.ok(landDip < -0.06, `crouch landing negative dip: ${landDip}`);
  assert.ok(landKneeR > 0.22 && landKneeL > 0.22, `landing knee bend: ${landKneeR}, ${landKneeL}`);
  assert.ok(landLean > 0.1, `landing forward absorb lean: ${landLean}`);
  assert.ok(Math.abs(end.dip) < 0.01 && end.kneeR < 0.03, 'landing recovers cleanly');
}

// 9. Hit recoil, shoulder flinch, and bounded repeat impulses with full decay
{
  const m = new Motion(8);
  for (let i = 0; i < 10; i++) m.tick(1 / 60, base());
  m.tick(1 / 60, base({ hit: true }));
  let minLean = 0,
    maxTwist = 0,
    maxArmAsym = 0,
    minForeR = 0;
  for (let i = 0; i < 25; i++) {
    const p = m.tick(1 / 60, base());
    assertValidPose(p, 'hit');
    minLean = Math.min(minLean, p.lean);
    if (Math.abs(p.twist) > Math.abs(maxTwist)) maxTwist = p.twist;
    maxArmAsym = Math.max(maxArmAsym, Math.abs(p.armR - p.armL));
    minForeR = Math.min(minForeR, p.foreR);
  }
  assert.ok(minLean < -0.2, `hit backward lean recoil: ${minLean}`);
  assert.ok(Math.abs(maxTwist) > 0.15, `hit torso twist: ${maxTwist}`);
  assert.ok(maxArmAsym > 0.12, `asymmetric shoulder flinch: ${maxArmAsym}`);
  assert.ok(minForeR < -0.08, `defensive forearm tuck: ${minForeR}`);

  // Repeat fire + hit impulses stay clamped and decay without windup or drift
  for (let i = 0; i < 40; i++) {
    assertValidPose(m.tick(1 / 60, base({ fire: i % 2 === 0, hit: i % 3 === 0 })), `spam-${i}`);
  }
  let settled;
  for (let i = 0; i < 150; i++) settled = m.tick(1 / 60, base());
  assertValidPose(settled, 'post-spam settled');
  for (const k of KEYS) {
    assert.ok(
      Math.abs(settled[k]) < (k === 'dip' ? 0.01 : 0.03),
      `residual drift after repeat impulses on ${k}: ${settled[k]}`,
    );
  }
}
