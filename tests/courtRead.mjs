import assert from 'node:assert/strict';
import { CourtRead } from '../src/courtRead.js';

function checkBounds(out, ref) {
  assert.ok(out && typeof out === 'object');
  assert.ok(Number.isFinite(out.x) && Number.isFinite(out.z));
  assert.equal(typeof out.visible, 'boolean');
  assert.ok(Number.isFinite(out.confidence) && out.confidence >= 0 && out.confidence <= 1);
  assert.ok(Number.isFinite(out.lean) && out.lean >= -1 && out.lean <= 1);
  assert.ok(Number.isInteger(out.turns) && out.turns >= 0);
  if (ref) {
    const dist = Math.hypot(out.x - ref.x, out.z - ref.z);
    assert.ok(dist <= 1.25, `extrapolation ${dist} exceeded 1.25m`);
  }
}

// 1. Stationary at origin, input immutability, zero-distance safety, and no initial track
{
  const bot = new CourtRead(7, 1);
  const origin = Object.freeze({ x: 0, z: 0 });
  const selfFar = Object.freeze({ x: 0, z: -10 });
  assert.equal(bot.see(0, null, null, selfFar), null);

  let prevConf = 0;
  let last = null;
  for (let i = 0; i <= 20; i++) {
    last = bot.see(i * 0.15, 1, origin, selfFar);
    checkBounds(last, origin);
    assert.equal(last.x, 0);
    assert.equal(last.z, 0);
    assert.equal(last.visible, true);
    assert.equal(last.lean, 0);
    assert.equal(last.turns, 0);
    assert.ok(last.confidence >= prevConf - 1e-12);
    prevConf = last.confidence;
  }
  assert.ok(last.confidence > 0.78);

  const zeroDistBot = new CourtRead(7, 1);
  const atSelf = zeroDistBot.see(0.2, 1, origin, origin);
  checkBounds(atSelf, origin);
  assert.equal(atSelf.x, 0);
  assert.equal(atSelf.z, 0);
}

// 2. Constant speed along several angles, local-right lean sign, and 1.25m lead cap
{
  const angles = [0, 0.55, Math.PI / 2, 2.2, Math.PI, -1.25];
  const self = Object.freeze({ x: -3, z: -8 });
  const speed = 4.5;
  const dt = 0.14;

  for (const ang of angles) {
    const bot = new CourtRead(19, 1);
    const ux = Math.cos(ang),
      uz = Math.sin(ang);
    let out = null;
    let pos = null;
    for (let i = 0; i <= 20; i++) {
      const t = i * dt;
      pos = Object.freeze({ x: 2 + ux * speed * t, z: 2 + uz * speed * t });
      out = bot.see(t, 2, pos, self);
      checkBounds(out, pos);
    }
    const dx = out.x - pos.x,
      dz = out.z - pos.z;
    const along = dx * ux + dz * uz;
    const perp = Math.abs(-dx * uz + dz * ux);
    assert.ok(along > 0.15 && along <= 1.25, `expected bounded forward lead, got ${along}`);
    assert.ok(perp < 0.05, `expected tight line tracking, got perp=${perp}`);
    assert.equal(out.turns, 0);
    assert.ok(out.confidence > 0.75);
  }

  // Forward (0, 10) => right = (-1, 0): moving -x is positive lean, +x is negative lean
  const rightBot = new CourtRead(5, 1);
  const leftBot = new CourtRead(5, 1);
  const self0 = Object.freeze({ x: 0, z: 0 });
  let rOut = null,
    lOut = null;
  for (let i = 0; i <= 8; i++) {
    const t = i * 0.15;
    rOut = rightBot.see(t, 3, { x: -3.5 * t, z: 10 }, self0);
    lOut = leftBot.see(t, 3, { x: 3.5 * t, z: 10 }, self0);
  }
  assert.ok(rOut.lean > 0.35, `expected positive lean moving local right, got ${rOut.lean}`);
  assert.ok(lOut.lean < -0.35, `expected negative lean moving local left, got ${lOut.lean}`);

  // High speed below teleport ceiling still obeys <= 1.25m prediction cap
  const fastBot = new CourtRead(11, 2);
  let fastOut = null,
    fastPos = null;
  for (let i = 0; i <= 15; i++) {
    const t = i * 0.12;
    fastPos = { x: 15 * t, z: 10 };
    fastOut = fastBot.see(t, 4, fastPos, self0);
    checkBounds(fastOut, fastPos);
  }
  assert.ok(Math.hypot(fastOut.x - fastPos.x, fastOut.z - fastPos.z) > 1.0);
}

// 3. Square-wave sidestep reversals, confidence drop, brake overshoot, and level contrast
{
  const self = Object.freeze({ x: 0, z: 0 });
  const nov = new CourtRead(21, 0);
  const norm = new CourtRead(21, 1);
  const ath = new CourtRead(21, 2);
  const dt = 0.15;
  const spd = 3.8;
  let x = 0;
  let minLean = 1,
    maxLean = -1;
  let confSum = 0,
    confCount = 0;
  let novRev = null,
    athRev = null,
    revPosX = 0;

  for (let i = 0; i <= 30; i++) {
    const t = i * dt;
    if (i > 0) {
      const leg = Math.floor((i - 1) / 4);
      const dir = leg % 2 === 0 ? 1 : -1;
      x += dir * spd * dt;
    }
    const pos = Object.freeze({ x, z: 12 });
    const o0 = nov.see(t, 10, pos, self);
    const o1 = norm.see(t, 10, pos, self);
    const o2 = ath.see(t, 10, pos, self);
    checkBounds(o0, pos);
    checkBounds(o1, pos);
    checkBounds(o2, pos);

    if (i === 5) {
      // First sample after reversing from +x to -x
      novRev = o0;
      athRev = o2;
      revPosX = x;
    }
    if (t >= 2.0) {
      assert.ok(o1.turns >= 3 && o1.turns <= 6, `unexpected turns=${o1.turns} at t=${t}`);
      confSum += o1.confidence;
      confCount++;
    }
    minLean = Math.min(minLean, o1.lean);
    maxLean = Math.max(maxLean, o1.lean);
  }

  // Brake overshoot after turn: novice overshoots past turn in old (+x) direction more than athlete
  assert.ok(novRev.x > revPosX, `expected novice brake overshoot past ${revPosX}, got ${novRev.x}`);
  assert.ok(
    novRev.x > athRev.x,
    `expected novice (${novRev.x}) to overshoot more than athlete (${athRev.x})`,
  );
  assert.ok(minLean < -0.25 && maxLean > 0.25, `expected bidirectional lean, got [${minLean}, ${maxLean}]`);

  // Compare active reversal confidence against steady-line baseline
  const steadyBot = new CourtRead(21, 1);
  let steadyOut = null;
  for (let i = 0; i <= 20; i++) {
    steadyOut = steadyBot.see(i * dt, 10, { x: i * dt * spd, z: 12 }, self);
  }
  const avgActiveConf = confSum / confCount;
  assert.ok(
    avgActiveConf < steadyOut.confidence - 0.15,
    `expected reversal conf ${avgActiveConf} < steady ${steadyOut.confidence}`,
  );

  // Holding still > 3s expires turn history and restores confidence
  let calm = null;
  for (let j = 1; j <= 24; j++) {
    calm = norm.see(30 * dt + j * dt, 10, { x, z: 12 }, self);
    checkBounds(calm, { x, z: 12 });
  }
  assert.equal(calm.turns, 0);
  assert.ok(calm.confidence > avgActiveConf + 0.15);
}

// 4. Concealment and short fading memory (<= 0.6s alive, > 0.6s cleared)
{
  const bot = new CourtRead(33, 1);
  const self = Object.freeze({ x: 0, z: 0 });
  let lastPos = null,
    lastVis = null;
  for (let i = 0; i <= 9; i++) {
    const t = i * 0.15;
    lastPos = { x: 3.5 * t, z: 10 };
    lastVis = bot.see(t, 1, lastPos, self);
  }
  assert.equal(lastVis.visible, true);
  assert.ok(lastVis.confidence > 0.7);

  const o1 = bot.see(1.5, null, null, self); // +0.15s occluded
  const o2 = bot.see(1.8, 1, null, self); // +0.45s occluded
  checkBounds(o1, lastPos);
  checkBounds(o2, lastPos);
  assert.equal(o1.visible, false);
  assert.equal(o2.visible, false);
  assert.ok(o1.confidence <= 0.35 && o1.confidence > 0);
  assert.ok(o2.confidence < o1.confidence && o2.confidence > 0);
  assert.ok(o2.x >= lastPos.x);

  // Reacquisition within 0.6s preserves track
  const reacqPos = { x: lastPos.x + 3.5 * 0.55, z: 10 };
  const reacq = bot.see(1.9, 1, reacqPos, self);
  checkBounds(reacq, reacqPos);
  assert.equal(reacq.visible, true);
  assert.ok(reacq.confidence > o2.confidence);

  // Occlusion past 0.6s returns null and clears memory
  assert.ok(bot.see(2.2, null, null, self) !== null);
  assert.equal(bot.see(2.55, null, null, self), null);
  assert.equal(bot.see(2.7, null, null, self), null);
  const fresh = bot.see(2.85, 1, { x: 20, z: 5 }, self);
  checkBounds(fresh, { x: 20, z: 5 });
  assert.equal(fresh.x, 20);
  assert.equal(fresh.z, 5);
  assert.equal(fresh.turns, 0);
}

// 5. Changing targets (including falsy numeric key 0)
{
  const bot = new CourtRead(44, 1);
  const self = Object.freeze({ x: 0, z: 0 });
  let x = 0;
  for (let i = 0; i <= 14; i++) {
    const t = i * 0.15;
    if (i > 0) x += (Math.floor((i - 1) / 3) % 2 === 0 ? 1 : -1) * 0.6;
    const res = bot.see(t, 0, { x, z: 10 }, self);
    assert.ok(res !== null);
  }
  const switched = bot.see(2.25, 7, { x: -8, z: 15 }, self);
  checkBounds(switched, { x: -8, z: 15 });
  assert.equal(switched.x, -8);
  assert.equal(switched.z, 15);
  assert.equal(switched.turns, 0);
  assert.equal(switched.lean, 0);
  assert.equal(bot.see(2.4, 9, null, self), null);
}

// 6. Teleports (normal dt and same-timestamp)
{
  const bot = new CourtRead(55, 1);
  const self = Object.freeze({ x: 0, z: 0 });
  let x = 0;
  for (let i = 0; i <= 12; i++) {
    const t = i * 0.15;
    if (i > 0) x += (Math.floor((i - 1) / 3) % 2 === 0 ? 1 : -1) * 0.65;
    bot.see(t, 5, { x, z: 9 }, self);
  }
  const tele = bot.see(1.95, 5, { x: 25, z: -4 }, self);
  checkBounds(tele, { x: 25, z: -4 });
  assert.equal(tele.x, 25);
  assert.equal(tele.z, -4);
  assert.equal(tele.turns, 0);
  assert.equal(tele.lean, 0);

  const sameTele = bot.see(1.95, 5, { x: 28, z: -4 }, self);
  checkBounds(sameTele, { x: 28, z: -4 });
  assert.equal(sameTele.x, 28);
  assert.equal(sameTele.turns, 0);
}

// 7. Same timestamp stability (visible and occluded)
{
  const bot = new CourtRead(66, 1);
  const self = Object.freeze({ x: 0, z: 0 });
  bot.see(0.0, 2, { x: 0, z: 10 }, self);
  const r1 = bot.see(0.15, 2, { x: 0.6, z: 10 }, self);
  const r2 = bot.see(0.15, 2, { x: 0.6, z: 10 }, self);
  assert.deepEqual(r2, r1);

  const o1 = bot.see(0.35, null, null, self);
  const o2 = bot.see(0.35, null, null, self);
  assert.deepEqual(o2, o1);
}

// 8. Boundedness under irregular 10,000 samples
{
  const bot = new CourtRead(77, 2);
  let rngState = 0x12345678;
  const rand = () => {
    rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  let t = 0,
    key = 1,
    x = 0,
    z = 10,
    vx = 2.5,
    vz = 0;
  let lastTrue = null;
  let visCount = 0,
    occlCount = 0,
    nullCount = 0;

  for (let i = 0; i < 10000; i++) {
    const dt = rand() < 0.02 ? 0 : 0.07 + rand() * 0.3;
    t += dt;
    const self = { x: Math.sin(t * 0.2) * 3, z: Math.cos(t * 0.17) * 3 };
    const r = rand();
    if (r < 0.01) {
      key = (key % 5) + 1;
      x = (rand() - 0.5) * 20;
      z = 4 + rand() * 14;
    } else if (r < 0.02) {
      x += (rand() > 0.5 ? 1 : -1) * (8 + rand() * 6);
    } else if (r < 0.14) {
      vx = (rand() - 0.5) * 10;
      vz = (rand() - 0.5) * 6;
    } else if (r < 0.18) {
      vx = 0;
      vz = 0;
    }
    x += vx * dt;
    z += vz * dt;

    const blocked = i % 97 >= 90 && i % 97 <= 95;
    const sample = blocked ? null : { x, z };
    const out = bot.see(t, blocked && rand() < 0.5 ? null : key, sample, self);

    if (!blocked) lastTrue = { x, z };
    if (out === null) {
      nullCount++;
    } else {
      checkBounds(out, lastTrue);
      assert.ok(out.turns <= 32);
      if (out.visible) visCount++;
      else occlCount++;
    }
  }
  assert.ok(visCount > 8000 && occlCount > 100 && nullCount > 50);
}

// 9. Seeded repeatability, deterministic personality variation, and safe defaults
{
  const a1 = new CourtRead(1337, 1);
  const a2 = new CourtRead(1337, 1);
  const b1 = new CourtRead(7331, 1);
  const self = Object.freeze({ x: 0, z: 0 });
  let maxDiff = 0;
  let x = 0;

  for (let i = 0; i <= 28; i++) {
    const t = i * 0.14;
    if (i > 0) x += (Math.floor((i - 1) / 4) % 2 === 0 ? 1 : -1) * 0.55;
    const sample = i === 15 || i === 16 ? null : { x, z: 11 };
    const rA1 = a1.see(t, 1, sample, self);
    const rA2 = a2.see(t, 1, sample, self);
    const rB1 = b1.see(t, 1, sample, self);
    assert.deepEqual(rA1, rA2);
    if (rA1 && rB1) {
      maxDiff = Math.max(maxDiff, Math.hypot(rA1.x - rB1.x, rA1.z - rB1.z));
    }
  }
  assert.ok(maxDiff > 1e-4, `expected deterministic variation across seeds, got ${maxDiff}`);

  for (const bot of [new CourtRead(), new CourtRead(NaN, 99), new CourtRead(0, -3)]) {
    const out = bot.see(0.1, 1, { x: 1, z: 2 }, { x: 0, z: 0 });
    checkBounds(out, { x: 1, z: 2 });
    assert.equal(bot.see(NaN, 1, { x: 1, z: 2 }, { x: 0, z: 0 }), null);
    assert.equal(bot.see(0.2, 1, { x: NaN, z: 2 }, { x: 0, z: 0 }), null);
  }
}
