import assert from 'node:assert/strict';
import { handlePose } from '../src/handlePose.js';

const BOUNDS = {
  bank: [-0.27, 0.27],
  twist: [-0.43, 0.43],
  lean: [-0.33, 0.33],
  look: [-0.81, 0.81],
  armR: [-0.92, 0.92],
  armL: [-0.92, 0.92],
  elbowR: [-0.6, 0.6],
  elbowL: [-0.6, 0.6],
  foreR: [-0.78, 0.78],
  foreL: [-0.78, 0.78],
  kneeR: [0, 0.65],
  kneeL: [0, 0.65],
  dip: [-0.2, 0.035],
  side: [-0.68, 0.68],
  height: [0.13, 2.18],
  reach: [0.3, 0.72],
};
const IDLE = {
  bank: 0,
  twist: 0,
  lean: 0,
  look: 0,
  armR: 0,
  armL: 0,
  elbowR: 0,
  elbowL: 0,
  foreR: 0,
  foreL: 0,
  kneeR: 0,
  kneeL: 0,
  dip: 0,
  side: 0,
  height: 1.65,
  reach: 0.5,
};
const KEYS = Object.keys(BOUNDS);
const near = (a, b, eps = 1e-12) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

for (const move of [0, 1, 2, 3, 4]) {
  for (const sign of [-1, 1]) {
    assert.deepEqual(handlePose(move, 0, sign), IDLE);
    assert.deepEqual(handlePose(move, 1, sign), IDLE);
    let prev = handlePose(move, 0, sign);
    for (let i = 0; i <= 100; i++) {
      const p = handlePose(move, i / 100, sign);
      if (move === 0) assert.deepEqual(p, IDLE);
      for (const k of KEYS) {
        const [lo, hi] = BOUNDS[k];
        assert.ok(Number.isFinite(p[k]) && p[k] >= lo && p[k] <= hi, `${move}:${k}=${p[k]}`);
        const maxJump =
          k === 'height' ? 0.09 : k === 'dip' ? 0.02 : k === 'side' || k === 'reach' ? 0.05 : 0.08;
        assert.ok(Math.abs(p[k] - prev[k]) <= maxJump, `jump ${move}:${k}`);
      }
      prev = p;
    }
  }
}

for (const move of [1, 2, 3, 4]) {
  let asymArm = false,
    asymKnee = false;
  for (const t of [0.15, 0.3, 0.48, 0.68, 0.85]) {
    const r = handlePose(move, t, 1),
      l = handlePose(move, t, -1);
    for (const k of ['bank', 'twist', 'look', 'side']) near(r[k], -l[k]);
    for (const k of ['lean', 'dip', 'height', 'reach']) near(r[k], l[k]);
    near(r.armR, l.armL);
    near(r.armL, l.armR);
    near(r.foreR, l.foreL);
    near(r.foreL, l.foreR);
    near(r.kneeR, l.kneeL);
    near(r.kneeL, l.kneeR);
    near(r.elbowR, -l.elbowL);
    near(r.elbowL, -l.elbowR);
    if (Math.abs(r.armR - r.armL) > 0.05) asymArm = true;
    if (Math.abs(r.kneeR - r.kneeL) > 0.05) asymKnee = true;
  }
  assert.ok(asymArm && asymKnee, `move ${move} asymmetry`);
}

const fakePeak = handlePose(1, 0.3, 1),
  fakeTuck = handlePose(1, 0.68, 1);
assert.ok(fakePeak.height > 2.0 && fakePeak.dip > 0.01 && fakePeak.armR < -0.5);
assert.ok(fakeTuck.height < 1.3 && fakeTuck.reach < 0.38 && fakeTuck.dip < -0.1);

const xPre = handlePose(2, 0.25, 1),
  xLow = handlePose(2, 0.48, 1),
  xPost = handlePose(2, 0.72, 1);
const xPush = handlePose(2, 0.4, 1),
  xRecv = handlePose(2, 0.58, 1);
assert.ok(xPre.side < -0.3 && Math.abs(xLow.side) < 0.05 && xPost.side > 0.35);
assert.ok(xLow.height < 0.22 && xPre.height > 1 && xPost.height > 1);
assert.ok(xPush.armL > xPush.armR + 0.3 && xRecv.armR > xRecv.armL + 0.3);

const sbJab = handlePose(3, 0.22, 1),
  sbGather = handlePose(3, 0.68, 1);
assert.ok(sbJab.lean > 0.2 && sbJab.kneeR > sbJab.kneeL + 0.3 && sbJab.reach > 0.6);
assert.ok(
  sbGather.lean < 0 &&
    sbGather.kneeL > sbGather.kneeR + 0.2 &&
    sbGather.reach < 0.38 &&
    sbGather.foreR < -0.5,
);

const nlPeak = handlePose(4, 0.48, 1),
  nlPull = handlePose(4, 0.76, 1);
assert.ok(nlPeak.look < -0.55 && nlPeak.side > 0.5 && nlPeak.twist > 0.25 && nlPeak.reach > 0.65);
assert.ok(nlPeak.look * nlPeak.side < 0 && nlPull.reach < 0.45);

for (const bad of [
  [-1, 0.5, 1],
  [9, 0.5, -1],
  [1.5, 0.5, 1],
  [NaN, 0.5, 1],
  [2, -2, 1],
  [2, 2, -1],
  [2, NaN, 1],
  [3, Infinity, 1],
])
  assert.deepEqual(handlePose(...bad), IDLE);
assert.deepEqual(handlePose(2, 0.48, -5), handlePose(2, 0.48, -1));
assert.deepEqual(handlePose(2, 0.48, NaN), handlePose(2, 0.48, 1));

const buf = {};
assert.equal(handlePose(2, 0.48, 1, buf), buf);
assert.equal(handlePose(0, 0.5, 1, buf), buf);
assert.deepEqual(buf, IDLE);
assert.equal(handlePose(4, 0.48, -1, buf), buf);
assert.deepEqual(buf, handlePose(4, 0.48, -1));
