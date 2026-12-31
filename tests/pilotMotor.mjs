import test from 'node:test';
import assert from 'node:assert/strict';
import { PilotMotor } from '../src/pilotMotor.js';

const BOT_R = 0.55;
const ACCEL = 17.5;
const DRAG = 2.5; // ACCEL / DRAG = 7.0 world units/s cruise

function runSim({
  seed = 101,
  skill = 1,
  simHz = 60,
  aiStep = 0.08,
  duration = 8,
  start = { x: 0, z: 0, vx: 0, vz: 0, id: 'bot-1' },
  getTarget,
  getThreats = () => [],
  walls = [],
  postStep = null,
}) {
  const motor = new PilotMotor(seed, skill);
  const b = { ...start };
  const h = 1 / simHz;
  const steps = Math.round(duration * simHz);
  let nextAi = 0;
  let cmd = { x: 0, y: 0, arrived: false, stuck: false };
  let arriveT = null;
  let sawStuck = false;
  let minThreatDist = Infinity;
  const trace = [];

  for (let i = 0; i <= steps; i++) {
    const t = i * h;
    const target = getTarget(t, b);
    const threats = getThreats(t, b);
    if (t >= nextAi - 1e-9) {
      cmd = motor.move(t, b, target, threats, walls);
      assert.ok(Number.isFinite(cmd.x) && cmd.x >= -1 && cmd.x <= 1);
      assert.ok(Number.isFinite(cmd.y) && cmd.y >= -1 && cmd.y <= 1);
      assert.ok(Math.hypot(cmd.x, cmd.y) <= 1 + 1e-6);
      assert.equal(cmd.arrived, Math.hypot(target.x - b.x, target.z - b.z) <= target.reach);
      if (cmd.arrived && arriveT === null) arriveT = t;
      if (cmd.stuck) sawStuck = true;
      trace.push({ t, x: b.x, z: b.z, vx: b.vx, vz: b.vz, cmd: { ...cmd } });
      nextAi += aiStep;
    }
    for (const th of threats) {
      minThreatDist = Math.min(minThreatDist, Math.hypot(b.x - th.x, b.z - th.z));
    }
    if (i === steps) break;

    b.vx += (ACCEL * cmd.x - DRAG * b.vx) * h;
    b.vz += (ACCEL * -cmd.y - DRAG * b.vz) * h; // +y decreases z
    b.x += b.vx * h;
    b.z += b.vz * h;

    for (const w of walls) {
      const rx = b.x - w.x,
        rz = b.z - w.z;
      const d = Math.hypot(rx, rz),
        minD = w.r + BOT_R;
      if (d < minD) {
        const nx = d > 1e-6 ? rx / d : 1,
          nz = d > 1e-6 ? rz / d : 0;
        b.x = w.x + nx * minD;
        b.z = w.z + nz * minD;
        const vn = b.vx * nx + b.vz * nz;
        if (vn < 0) {
          b.vx -= 1.35 * vn * nx;
          b.vz -= 1.35 * vn * nz;
        }
      }
    }
    if (postStep) postStep(t, b);
  }

  const endTarget = getTarget(duration, b);
  return {
    motor,
    b,
    cmd,
    arriveT,
    sawStuck,
    minThreatDist,
    trace,
    finalDist: Math.hypot(endTarget.x - b.x, endTarget.z - b.z),
    finalSpeed: Math.hypot(b.vx, b.vz),
  };
}

test('explicit bot labelling, determinism, +y=-z mapping, style diversity, bounded state', () => {
  assert.equal(PilotMotor.isBot, true);
  assert.equal(PilotMotor.label, 'BOT');
  const a = new PilotMotor(777, 1);
  const b = new PilotMotor(777, 1);
  assert.equal(a.isBot, true);
  assert.equal(a.label, 'BOT');

  const north = a.move(0, { x: 0, z: 10, vx: 0, vz: 0, id: 'p1' }, { x: 0, z: 0, reach: 2, brake: false });
  assert.ok(north.y > 0.5, 'positive y must decrease z');
  assert.equal(north.arrived, false);

  const south = b.move(0, { x: 0, z: -10, vx: 0, vz: 0, id: 'p2' }, { x: 0, z: 0, reach: 2, brake: false });
  assert.ok(south.y < -0.5, 'negative y must increase z');

  const m1 = new PilotMotor(42, 2),
    m2 = new PilotMotor(42, 2);
  for (let i = 0; i < 60; i++) {
    const t = i * 0.08;
    const state = { x: i * 0.1, z: -i * 0.05, vx: 1.2, vz: -0.6, id: 'det' };
    const tgt = { x: 10 + Math.sin(t), z: -5, reach: 2, brake: false };
    assert.deepStrictEqual(m1.move(t, state, tgt), m2.move(t, state, tgt));
  }
  assert.ok(m1._q.length <= 32, 'reaction queue stays bounded');

  const sides = new Set();
  for (let seed = 1; seed <= 24; seed++) {
    const m = new PilotMotor(seed, 1);
    const out = m.move(
      0,
      { x: 0, z: 0, vx: 0, vz: 0, id: `b${seed}` },
      { x: 14, z: 0, reach: 2, brake: false },
      [],
      [{ x: 3.5, z: 0, r: 1.5 }],
    );
    sides.add(Math.sign(out.y));
  }
  assert.ok(sides.has(1) && sides.has(-1), 'different seeds yield distinct per-bot steering styles');
});

test('target reaction delay prevents instant snap and scales with difficulty', () => {
  const reactTimes = [];
  for (const skill of [0, 1, 2]) {
    const m = new PilotMotor(303, skill);
    const bot = { x: 0, z: 0, vx: 0, vz: 0, id: `r${skill}` };
    for (let i = 0; i <= 8; i++) m.move(i * 0.06, bot, { x: 20, z: 0, reach: 2, brake: false });
    const flipT = 9 * 0.06;
    const immediate = m.move(flipT, bot, { x: -20, z: 0, reach: 2, brake: false });
    assert.ok(immediate.x > 0.3, `skill ${skill} must not react instantaneously`);
    let reactedAt = null;
    for (let i = 10; i < 30; i++) {
      const t = i * 0.06;
      const out = m.move(t, bot, { x: -20, z: 0, reach: 2, brake: false });
      if (out.x < -0.2) {
        reactedAt = t - flipT;
        break;
      }
    }
    assert.ok(reactedAt !== null && reactedAt >= 0.06 && reactedAt < 0.7);
    reactTimes.push(reactedAt);
  }
  assert.ok(reactTimes[0] > reactTimes[2], 'skill 0 reacts slower than skill 2');
});

test('3 difficulty levels x timestep invariance across 20Hz/60Hz and 0.06s/0.12s', () => {
  const walls = [{ x: 6, z: 8, r: 1.8 }];
  const getTarget = () => ({ x: 14, z: 0, reach: 2, brake: true });
  const start = { x: 0, z: 16, vx: 0, vz: 0, id: 'inv' };
  const arriveBySkill = [];

  for (const skill of [0, 1, 2]) {
    const a = runSim({ seed: 91, skill, simHz: 60, aiStep: 0.06, duration: 8, start, getTarget, walls });
    const b = runSim({ seed: 91, skill, simHz: 60, aiStep: 0.12, duration: 8, start, getTarget, walls });
    const c = runSim({ seed: 91, skill, simHz: 20, aiStep: 0.1, duration: 8, start, getTarget, walls });

    for (const r of [a, b, c]) {
      assert.ok(r.arriveT !== null, `skill ${skill} arrives`);
      assert.ok(r.finalDist <= 2.0, `skill ${skill} finishes inside reach`);
      assert.ok(r.finalSpeed < 0.35, `skill ${skill} stops cleanly`);
    }
    assert.ok(
      Math.hypot(a.b.x - b.b.x, a.b.z - b.b.z) < 2.0,
      `skill ${skill} 0.06 vs 0.12 final pos invariant`,
    );
    assert.ok(
      Math.hypot(a.b.x - c.b.x, a.b.z - c.b.z) < 2.0,
      `skill ${skill} 60Hz vs 20Hz final pos invariant`,
    );
    assert.ok(Math.abs(a.arriveT - b.arriveT) < 0.9, `skill ${skill} arrival time invariant (0.06 vs 0.12)`);
    assert.ok(Math.abs(a.arriveT - c.arriveT) < 0.9, `skill ${skill} arrival time invariant (60Hz vs 20Hz)`);
    arriveBySkill.push(a.arriveT);
  }
  assert.ok(arriveBySkill[2] < arriveBySkill[0], 'skill 2 completes course faster than skill 0');
});

test('wall obstacle steering with hysteresis and moving threat avoidance', () => {
  for (const skill of [0, 1, 2]) {
    const r = runSim({
      seed: 55,
      skill,
      simHz: 60,
      aiStep: 0.08,
      duration: 8,
      start: { x: 0, z: 0, vx: 0, vz: 0, id: `w${skill}` },
      getTarget: () => ({ x: 18, z: 0, reach: 2, brake: true }),
      walls: [{ x: 9, z: 0, r: 2.0 }],
    });
    assert.ok(r.finalDist <= 2.0 && r.finalSpeed < 0.35, `skill ${skill} clears central wall`);
    let flips = 0,
      lastSign = 0;
    for (const s of r.trace) {
      if (s.x > 1.5 && s.x < 7.5 && Math.abs(s.cmd.y) > 0.15) {
        const sg = Math.sign(s.cmd.y);
        if (lastSign && sg !== lastSign) flips++;
        lastSign = sg;
      }
    }
    assert.ok(flips <= 2, `skill ${skill} avoids left-right oscillation (flips=${flips})`);
  }

  const threatRun = runSim({
    seed: 19,
    skill: 1,
    simHz: 60,
    aiStep: 0.08,
    duration: 10,
    start: { x: 0, z: 0, vx: 0, vz: 0, id: 'th' },
    getTarget: () => ({ x: 0, z: 0, reach: 2, brake: true }),
    getThreats: (t) => (t < 5 ? [{ x: -8 + t * 3.2, z: 0.2, r: 2.0 }] : []),
  });
  assert.ok(threatRun.minThreatDist > 1.5, 'bot actively evades approaching explosion');
  assert.ok(threatRun.finalDist <= 2.0 && threatRun.finalSpeed < 0.35, 'bot re-parks after threat clears');
});

test('parking behavior settles cleanly with zero wobble inside goal across all skills', () => {
  for (const skill of [0, 1, 2]) {
    const r = runSim({
      seed: 123,
      skill,
      simHz: 60,
      aiStep: 0.08,
      duration: 8.5,
      start: { x: 0, z: 18, vx: 0, vz: 0, id: `pk${skill}` },
      getTarget: () => ({ x: 0, z: 0, reach: 2, brake: true }),
    });
    const settled = r.trace.filter((s) => s.t >= 6.5);
    assert.ok(settled.length >= 20);
    let minX = Infinity,
      maxX = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;
    for (const s of settled) {
      assert.equal(s.cmd.arrived, true, `skill ${skill} stays arrived`);
      assert.equal(s.cmd.stuck, false, `skill ${skill} not stuck while parked`);
      assert.ok(Math.hypot(s.vx, s.vz) < 0.2, `skill ${skill} remains stationary`);
      minX = Math.min(minX, s.x);
      maxX = Math.max(maxX, s.x);
      minZ = Math.min(minZ, s.z);
      maxZ = Math.max(maxZ, s.z);
    }
    assert.ok(maxX - minX < 0.08 && maxZ - minZ < 0.08, `skill ${skill} has no goal wobble`);
    assert.deepStrictEqual({ x: r.cmd.x, y: r.cmd.y }, { x: 0, y: 0 });
  }
});

test('real stuck recovery when pinned and escape from concave wall pocket', () => {
  const pinned = runSim({
    seed: 88,
    skill: 1,
    simHz: 60,
    aiStep: 0.08,
    duration: 2.0,
    start: { x: 0, z: 0, vx: 0, vz: 0, id: 'pin' },
    getTarget: () => ({ x: 12, z: 0, reach: 2, brake: false }),
    postStep: (_t, b) => {
      if (b.x > 0.2) {
        b.x = 0.2;
        b.vx = 0;
      }
      if (Math.abs(b.z) > 0.2) {
        b.z = Math.sign(b.z) * 0.2;
        b.vz = 0;
      }
    },
  });
  assert.equal(pinned.sawStuck, true, 'triggers stuck recovery when pinned');
  const escapeStep = pinned.trace.find((s) => s.cmd.stuck && (s.cmd.x < -0.2 || Math.abs(s.cmd.y) > 0.2));
  assert.ok(escapeStep, 'outputs real angled/reverse escape vector while recovering');

  const cup = runSim({
    seed: 44,
    skill: 1,
    simHz: 60,
    aiStep: 0.08,
    duration: 11,
    start: { x: 1.6, z: 0, vx: 0, vz: 0, id: 'cup' },
    getTarget: () => ({ x: 14, z: 0, reach: 2, brake: true }),
    walls: [
      { x: 4.0, z: 0, r: 1.5 },
      { x: 2.2, z: 2.1, r: 1.4 },
      { x: 2.2, z: -2.1, r: 1.4 },
    ],
  });
  assert.ok(cup.finalDist <= 2.0 && cup.finalSpeed < 0.35, 'escapes U-pocket and parks at target');
});
