import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { packMove, readMove, carryAt, pressure, handleStep } from '../src/ballHandling.js';

const p = new Vector3(1, 0.5, 2),
  m = { bot: 4, hold: true, hp: 100, pos: p, vel: new Vector3(), yaw: 0, ty: 0 };
const ball = new Vector3();
const codes = new Set();
for (let move = 1; move <= 4; move++) {
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 128; i++) {
      const v = packMove({ move, phase: i / 127, sign });
      assert(!codes.has(v));
      codes.add(v);
      readMove(m, v);
      const q = m.grip;
      assert(q && Object.values(q).every(Number.isFinite));
      for (const facing of [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.66]) {
        m.yaw = facing;
        carryAt(m, ball, 1.1);
        assert(Math.abs(Math.hypot(ball.x - p.x, ball.z - p.z) - Math.hypot(q.reach, q.side)) < 1e-6);
        assert(ball.y - p.y > 0.12);
        assert(ball.y - p.y < 2.22);
        if (q.weight === 1) assert(Math.abs(ball.y - p.y - q.height) < 1e-6);
      }
    }
  }
}
assert.equal(codes.size, 1024);
for (const bad of [
  0,
  -1,
  1,
  127,
  -127,
  -640,
  640,
  {},
  [140],
  '256',
  Infinity,
  NaN,
  null,
  undefined,
  2 ** 32 + 223,
  1.5,
]) {
  readMove(m, bad);
  assert.equal(m.grip, null);
}
for (const other of [{ bot: undefined }, { hp: 0 }, { hold: false }]) {
  const a = { ...m, ...other };
  readMove(a, 211);
  assert.equal(a.grip, null);
}
for (const t of [0, 0.5, Math.PI / 12]) {
  m.yaw = 0;
  carryAt(m, ball, t);
  assert(Math.abs(ball.z - p.z + 0.55) < 1e-6);
  assert(Math.abs(ball.y - p.y - (0.15 + Math.abs(Math.cos(t * 6)) * 1.05)) < 1e-6);
}
let sample;
const s = {
  m,
  targetId: 4,
  enemy: {},
  aim: new Vector3(2, 0.3, -1),
  held: 0.2,
  noticed: 0,
  locked: 0,
  blind: 0,
  stun: 0,
  snare: 0,
  handles: {
    step(dt, input) {
      sample = input;
      return { move: 0 };
    },
  },
};
pressure(s, 0.05);
assert.equal(s.press.closing, 0);
s.aim.z += 1;
pressure(s, 0.25);
assert(s.press.closing > 0 && s.press.closing < 6);
s.targetId++;
pressure(s, 0.27);
assert.equal(s.press.closing, 0);
const rim = new Vector3(0, 3, -13.2);
const coach = {
  clock: 0.35,
  g: { ball: { holder: m }, t: 0.35, floorAt: () => 0.5 },
  players: [m],
  bench: {},
};
handleStep(coach, s, 0.033, rim);
assert(sample.grounded && sample.gap < 3 && sample.side > 0 && sample.left >= 3 && sample.right >= 3);
coach.players.push({ hp: 74, pos: new Vector3(1.8, 0.5, 2) });
handleStep(coach, s, 0.033, rim);
assert(sample.right < 0.45 && sample.left > 3);
coach.clock = 1.1;
handleStep(coach, s, 0.033, rim);
assert.equal(sample.gap, Infinity);
s.enemy = null;
pressure(s, 1.2);
assert.equal(s.press, null);
coach.bench.ping = { until: 1 };
s.stun = 3;
handleStep(coach, s, 0.033, rim);
assert(!sample.ready && sample.requested);
m.hold = false;
handleStep(coach, s, 0.033, rim);
assert.equal(sample.held, 0);
assert(!m.grip);
console.log(
  'Verified 1,024 movement cues at four headings, lost possession, team calls, lane and sight limits',
);
