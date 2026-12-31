import assert from 'node:assert/strict';
import { HandleRead } from '../src/handleRead.js';

function baseState(overrides = {}) {
  return {
    held: 0.2,
    ready: true,
    distance: 5.5,
    closing: 1.6,
    side: 0.5,
    gap: 1.7,
    left: 3.5,
    right: 3.5,
    canPass: true,
    requested: false,
    grounded: true,
    ...overrides,
  };
}

function assertValidOutput(out) {
  assert.equal(typeof out, 'object');
  assert.notEqual(out, null);
  assert.equal(Object.keys(out).length, 7);
  assert.equal(Number.isInteger(out.move), true);
  assert.ok(out.move >= 0 && out.move <= 4);
  assert.equal(Number.isFinite(out.phase), true);
  assert.ok(out.phase >= 0 && out.phase <= 1);
  assert.ok(out.sign === -1 || out.sign === 1);
  assert.equal(Number.isFinite(out.strafe), true);
  assert.equal(Number.isFinite(out.forward), true);
  assert.equal(Object.is(out.strafe, -0), false);
  assert.equal(Object.is(out.forward, -0), false);
  assert.equal(typeof out.delay, 'boolean');
  assert.equal(typeof out.jump, 'boolean');
  if (out.move === 0) {
    assert.equal(out.phase, 0);
    assert.equal(out.strafe, 0);
    assert.equal(out.forward, 0);
    assert.equal(out.delay, false);
    assert.equal(out.jump, false);
  }
}

function runHold(reader, stateOverrides = {}, duration = 1.1, hz = 60) {
  const dt = 1 / hz;
  const steps = Math.round(duration * hz);
  const frames = [];
  for (let i = 1; i <= steps; i++) {
    const t = i * dt;
    const state = baseState({ ...stateOverrides, held: t });
    const out = reader.step(dt, state);
    assertValidOutput(out);
    frames.push({ t, out });
  }
  return frames;
}

function findMoveTrace(targetMove, role, stateOverrides = {}, level = 1) {
  for (let seed = 1; seed <= 120; seed++) {
    const reader = new HandleRead(seed, level, role);
    const frames = runHold(reader, stateOverrides, 1.0, 60);
    const active = frames.filter((f) => f.out.move === targetMove);
    if (active.length > 0) return { seed, frames, active };
  }
  assert.fail(`Could not elicit move ${targetMove} for role ${role}`);
}

// 1. Contract & idle invariants
{
  const reader = new HandleRead(7, 1, 0);
  const idle = reader.step(1 / 60, baseState({ held: 0 }));
  assertValidOutput(idle);
  assert.equal(idle.move, 0);
}

// 2. No non-sensical fakes at no pressure or retreating defender
{
  const calmCases = [
    { gap: Infinity, closing: 0 },
    { gap: 6.5, closing: 0 },
    { gap: 5.0, closing: 2.5 },
    { gap: 2.9, closing: -2.0 },
  ];
  for (const role of [0, 1, 2, 4, 6]) {
    for (const level of [0, 1, 2]) {
      for (const calm of calmCases) {
        const reader = new HandleRead(19 + role * 7 + level, level, role);
        const frames = runHold(reader, calm, 1.35, 60);
        for (const { out } of frames) {
          assert.equal(out.move, 0);
          assert.equal(out.delay, false);
          assert.equal(out.jump, false);
          assert.equal(out.strafe, 0);
          assert.equal(out.forward, 0);
        }
      }
    }
  }
}

// 3. Strategy transitions: perceivable telegraph then counterstep for all 4 moves
{
  const splits = { 1: 0.48, 2: 0.38, 3: 0.36, 4: 0.45 };
  const roleMap = { 1: 2, 2: 6, 3: 2, 4: 1 };

  for (const moveId of [1, 2, 3, 4]) {
    const { frames, active } = findMoveTrace(moveId, roleMap[moveId], {
      gap: 1.6,
      closing: 1.8,
      distance: 5.4,
      side: 0.6,
      left: 3.5,
      right: 3.5,
      canPass: true,
      grounded: true,
    });

    let prevPhase = -1;
    for (const { out } of active) {
      assert.ok(out.phase >= prevPhase, 'phase must advance monotonically');
      prevPhase = out.phase;
    }
    assert.equal(active[active.length - 1].out.phase, 1);

    const lastIdx = frames.indexOf(active[active.length - 1]);
    assert.equal(frames[lastIdx + 1].out.move, 0, 'must return to idle immediately after completion');

    const split = splits[moveId];
    const tele = active.filter((f) => f.out.phase > 0.05 && f.out.phase < split - 0.02);
    const cnt = active.filter((f) => f.out.phase > split + 0.04 && f.out.phase < 0.98);
    assert.ok(tele.length >= 3, `move ${moveId} needs perceivable telegraph`);
    assert.ok(cnt.length >= 4, `move ${moveId} needs perceivable counterstep`);

    const minTeleFwd = Math.min(...tele.map((f) => f.out.forward));
    const maxTeleFwd = Math.max(...tele.map((f) => f.out.forward));
    const minCntFwd = Math.min(...cnt.map((f) => f.out.forward));
    const maxCntFwd = Math.max(...cnt.map((f) => f.out.forward));
    const minTeleLat = Math.min(...tele.map((f) => f.out.strafe * f.out.sign));
    const maxCntLat = Math.max(...cnt.map((f) => f.out.strafe * f.out.sign));

    if (moveId === 1) {
      assert.ok(minTeleFwd < -0.5, 'pump fake must brake during telegraph');
      assert.ok(maxCntFwd > 1.0, 'pump fake must accelerate past defender');
      assert.ok(maxCntLat > 1.0, 'pump fake must counterstep toward finish sign');
      assert.equal(
        active.some((f) => f.out.jump),
        false,
      );
    } else if (moveId === 2) {
      assert.ok(minTeleLat < -0.8, 'crossover must telegraph opposite finish sign');
      assert.ok(maxCntLat > 2.5, 'crossover must counterstep hard toward finish sign');
      assert.ok(maxCntFwd > 1.0, 'crossover must drive forward on counterstep');
      assert.equal(
        active.some((f) => f.out.jump),
        false,
      );
    } else if (moveId === 3) {
      assert.ok(maxTeleFwd > 0.8, 'step-back must jab forward in telegraph');
      assert.ok(minCntFwd < -1.8, 'step-back must brake sharply on counterstep');
      const jumpFrames = active.filter((f) => f.out.jump);
      assert.equal(jumpFrames.length, 1, 'step-back must fire jump exactly once when grounded');
      assert.equal(jumpFrames[0], active[active.length - 1], 'jump must occur on final frame');
      assert.equal(jumpFrames[0].out.delay, false);
    } else if (moveId === 4) {
      assert.ok(minTeleLat < -0.5, 'look-away pass must telegraph opposite sign');
      assert.ok(maxCntLat > 0.5, 'look-away pass must shift into finish angle');
      assert.ok(minCntFwd < -0.4, 'look-away pass must settle momentum');
      assert.equal(
        tele.some((f) => f.out.delay),
        true,
      );
      assert.equal(active[active.length - 1].out.delay, false);
      assert.equal(
        active.some((f) => f.out.jump),
        false,
      );
    }
  }
}

// 4. Open lane commitment & never steering into blocked lanes
{
  // Left blocked -> must commit right (+1) and never strafe negative
  for (let seed = 1; seed <= 25; seed++) {
    const reader = new HandleRead(seed, 2, 6);
    const frames = runHold(reader, { left: 0.2, right: 3.5, side: 0.6, gap: 1.7, closing: 1.4 });
    const active = frames.filter((f) => f.out.move !== 0);
    assert.ok(active.length > 0);
    for (const { out } of active) {
      assert.equal(out.sign, 1);
      assert.ok(out.strafe >= 0, 'must not steer into blocked left lane');
    }
  }

  // Right blocked -> must commit left (-1) and never strafe positive
  for (let seed = 1; seed <= 25; seed++) {
    const reader = new HandleRead(seed, 2, 6);
    const frames = runHold(reader, { left: 3.5, right: 0.2, side: -0.6, gap: 1.7, closing: 1.4 });
    const active = frames.filter((f) => f.out.move !== 0);
    assert.ok(active.length > 0);
    for (const { out } of active) {
      assert.equal(out.sign, -1);
      assert.ok(out.strafe <= 0, 'must not steer into blocked right lane');
    }
  }

  // Both lanes blocked -> no crossover, zero strafe
  for (let seed = 1; seed <= 25; seed++) {
    for (const canPass of [true, false]) {
      const reader = new HandleRead(seed, 1, 6);
      const frames = runHold(reader, { left: 0.2, right: 0.2, gap: 1.4, closing: 1.6, canPass });
      for (const { out } of frames) {
        assert.notEqual(out.move, 2, 'must not crossover when both lanes blocked');
        assert.equal(out.strafe, 0, 'must not strafe into walls');
      }
    }
  }

  // Defender shaded right with both lanes open -> attacks open left lane (-1)
  for (let seed = 1; seed <= 15; seed++) {
    const reader = new HandleRead(seed, 1, 6);
    const frames = runHold(reader, { left: 3.5, right: 3.5, side: 1.1, gap: 1.7, closing: 1.2 });
    const active = frames.filter((f) => f.out.move !== 0);
    assert.ok(active.length > 0);
    for (const { out } of active) assert.equal(out.sign, -1);
  }

  // Dynamic obstacle collapsing mid-move stops lateral steering immediately
  {
    const { seed } = findMoveTrace(2, 6, { left: 3.5, right: 3.5, side: -0.6 });
    const reader = new HandleRead(seed, 1, 6);
    const dt = 1 / 60;
    let sawActive = false;
    for (let i = 1; i <= 70; i++) {
      const blocked = sawActive;
      const out = reader.step(
        dt,
        baseState({ held: i * dt, side: -0.6, left: blocked ? 0.1 : 3.5, right: blocked ? 0.1 : 3.5 }),
      );
      assertValidOutput(out);
      if (blocked) assert.equal(out.strafe, 0);
      if (out.move !== 0) sawActive = true;
    }
    assert.equal(sawActive, true);
  }
}

// 5. Timing limits: one move per hold, no move past 1.45s, delay <= 0.75s, possession reset
{
  const reader = new HandleRead(42, 1, 2);
  const dt = 1 / 60;
  let starts = 0;
  let prevMove = 0;
  let delaySeconds = 0;
  for (let i = 1; i <= 140; i++) {
    const held = i * dt;
    const out = reader.step(dt, baseState({ held, gap: 1.5, closing: 1.8 }));
    assertValidOutput(out);
    if (out.move !== 0 && prevMove === 0) starts++;
    if (out.delay) delaySeconds += dt;
    if (held > 1.45) {
      assert.equal(out.move, 0, 'no move allowed past 1.45s held');
      assert.equal(out.delay, false);
    }
    prevMove = out.move;
  }
  assert.equal(starts, 1, 'at most one move per continuous hold');
  assert.ok(delaySeconds <= 0.75, 'release delay must never exceed 0.75s');

  // Reset via held=0 enables a new move on next possession
  assert.equal(reader.step(dt, baseState({ held: 0 })).move, 0);
  const secondHold = runHold(reader, { gap: 1.5, closing: 1.8 }, 0.8, 60);
  assert.ok(secondHold.some((f) => f.out.move !== 0));

  // Direct possession drop (held goes 0.8 -> 0.016 without 0 frame) also resets hold
  const thirdHold = runHold(reader, { gap: 1.5, closing: 1.8 }, 0.8, 60);
  assert.ok(thirdHold.some((f) => f.out.move !== 0));

  // Late pressure arriving past 1.45s triggers nothing
  const lateReader = new HandleRead(11, 2, 6);
  for (let i = 1; i <= 120; i++) {
    const held = i * dt;
    const pressureNow = held > 1.45;
    const out = lateReader.step(
      dt,
      baseState({ held, gap: pressureNow ? 1.2 : Infinity, closing: pressureNow ? 2.5 : 0 }),
    );
    assertValidOutput(out);
    assert.equal(out.move, 0);
  }

  // Move started late at 1.25s is cut off cleanly past 1.45s
  const cutoffReader = new HandleRead(13, 0, 6);
  let sawBefore = false;
  for (let i = 1; i <= 110; i++) {
    const held = i * dt;
    const pressured = held >= 1.22;
    const out = cutoffReader.step(
      dt,
      baseState({ held, gap: pressured ? 1.3 : Infinity, closing: pressured ? 2.2 : 0 }),
    );
    assertValidOutput(out);
    if (held <= 1.45 && out.move !== 0) sawBefore = true;
    if (held > 1.45) {
      assert.equal(out.move, 0);
      assert.equal(out.delay, false);
      assert.equal(out.jump, false);
    }
  }
  assert.equal(sawBefore, true);
}

// 6. Flags: grounded jump, canPass enforcement, mid-move canPass loss
{
  const { seed } = findMoveTrace(3, 2, { gap: 1.6, closing: 1.9, distance: 5.5, grounded: true });
  const groundedFrames = runHold(new HandleRead(seed, 1, 2), {
    gap: 1.6,
    closing: 1.9,
    distance: 5.5,
    grounded: true,
  });
  const airFrames = runHold(new HandleRead(seed, 1, 2), {
    gap: 1.6,
    closing: 1.9,
    distance: 5.5,
    grounded: false,
  });
  assert.equal(groundedFrames.filter((f) => f.out.jump).length, 1);
  assert.equal(airFrames.filter((f) => f.out.jump).length, 0);

  // canPass=false never chooses move 4 (even for passer trapped on sidelines)
  const passer = new HandleRead(99, 2, 1);
  for (let h = 0; h < 35; h++) {
    passer.step(1 / 60, baseState({ held: 0 }));
    const frames = runHold(
      passer,
      { canPass: false, left: 0.2, right: 0.2, gap: 1.4, closing: 1.5 },
      0.7,
      60,
    );
    for (const { out } of frames) assert.notEqual(out.move, 4);
  }

  // Losing canPass during an active look-away pass cancels immediately
  const passTrace = findMoveTrace(4, 1, { gap: 1.6, closing: 1.8, canPass: true });
  const passReader = new HandleRead(passTrace.seed, 1, 1);
  const dt = 1 / 60;
  let cancelled = false;
  for (let i = 1; i <= 50; i++) {
    const out = passReader.step(dt, baseState({ held: i * dt, gap: 1.6, closing: 1.8, canPass: !cancelled }));
    assertValidOutput(out);
    if (cancelled) {
      assert.equal(out.move, 0);
      assert.equal(out.delay, false);
    } else if (out.move === 4) {
      cancelled = true;
    }
  }
  assert.equal(cancelled, true);
}

// 7. Unsafe frames immediately cancel action and guarantee no delayed pass
{
  const passTrace = findMoveTrace(4, 1, { gap: 1.6, closing: 1.8, canPass: true });
  for (const unsafe of [{ ready: false }, { requested: true }, { held: 0 }]) {
    const reader = new HandleRead(passTrace.seed, 1, 1);
    const dt = 1 / 60;
    let started = false;
    for (let i = 1; i <= 40; i++) {
      const state = started
        ? baseState({ held: i * dt, gap: 1.6, closing: 1.8, ...unsafe })
        : baseState({ held: i * dt, gap: 1.6, closing: 1.8 });
      const out = reader.step(dt, state);
      assertValidOutput(out);
      if (started) {
        assert.equal(out.move, 0);
        assert.equal(out.phase, 0);
        assert.equal(out.strafe, 0);
        assert.equal(out.forward, 0);
        assert.equal(out.delay, false);
        assert.equal(out.jump, false);
        break;
      }
      if (out.move === 4 && out.delay) started = true;
    }
    assert.equal(started, true);
  }

  // requested=true before start blocks any move and never delays pass
  const reqReader = new HandleRead(5, 2, 1);
  const reqFrames = runHold(reqReader, { requested: true, gap: 1.3, closing: 2.2 }, 0.8, 60);
  for (const { out } of reqFrames) {
    assert.equal(out.move, 0);
    assert.equal(out.delay, false);
  }
}

// 8. Role & level differentiation and anti-repetition variety
{
  function sampleRole(role, holds = 80) {
    const reader = new HandleRead(101, 1, role);
    const counts = [0, 0, 0, 0, 0];
    const seq = [];
    let maxCrossStrafe = 0;
    for (let h = 0; h < holds; h++) {
      reader.step(1 / 60, baseState({ held: 0 }));
      const frames = runHold(
        reader,
        { gap: 1.8, closing: 1.6, distance: 5.5, side: 0.2, left: 3.0, right: 3.0 },
        0.75,
        60,
      );
      const first = frames.find((f) => f.out.move !== 0);
      if (first) {
        counts[first.out.move]++;
        seq.push(first.out.move);
      }
      for (const { out } of frames) {
        if (out.move === 2) maxCrossStrafe = Math.max(maxCrossStrafe, Math.abs(out.strafe));
      }
    }
    return { counts, seq, maxCrossStrafe };
  }

  const passer = sampleRole(1);
  const shooter = sampleRole(2);
  const power = sampleRole(4);
  const speed = sampleRole(6);

  assert.ok(passer.counts[4] > shooter.counts[4], 'passer must favor look-away passes over shooter');
  assert.ok(passer.counts[4] > speed.counts[4], 'passer must favor look-away passes over speed');
  assert.ok(
    shooter.counts[1] + shooter.counts[3] > speed.counts[1] + speed.counts[3],
    'shooter must favor pump/step-back',
  );
  assert.ok(speed.counts[2] > power.counts[2], 'speed must favor crossovers over power');
  assert.ok(speed.counts[2] > shooter.counts[2], 'speed must favor crossovers over shooter');
  assert.ok(
    power.counts[1] + power.counts[3] > power.counts[2],
    'power must favor physical fakes/step-backs over crossovers',
  );
  assert.ok(
    speed.maxCrossStrafe > power.maxCrossStrafe + 0.8,
    'speed role must generate higher crossover strafe',
  );

  // Anti-repetition: no scripted single-move loop across repeated identical possessions
  for (const sample of [passer, shooter, power, speed]) {
    const unique = new Set(sample.seq);
    assert.ok(unique.size >= 3, 'must vary moves across possessions');
    let run = 1;
    let maxRun = 1;
    for (let i = 1; i < sample.seq.length; i++) {
      run = sample.seq[i] === sample.seq[i - 1] ? run + 1 : 1;
      maxRun = Math.max(maxRun, run);
    }
    assert.ok(maxRun <= 6, 'must not lock into scripted repeating sequence');
  }

  // Level 2 vs Level 0 skill/crispness on crossovers
  const lv0 = findMoveTrace(2, 6, { gap: 1.7, closing: 1.5, side: 0.4 }, 0);
  const lv2 = findMoveTrace(2, 6, { gap: 1.7, closing: 1.5, side: 0.4 }, 2);
  const peak0 = Math.max(...lv0.active.map((f) => Math.abs(f.out.strafe)));
  const peak2 = Math.max(...lv2.active.map((f) => Math.abs(f.out.strafe)));
  assert.ok(peak2 > peak0 + 0.8, 'higher level must produce sharper counterstep velocity');
  assert.ok(lv2.active.length < lv0.active.length, 'higher level must execute move slightly faster');
}

// 9. Determinism & 30/60/120 Hz consistency
{
  // Exact seeded determinism
  const a = new HandleRead(777, 2, 4);
  const b = new HandleRead(777, 2, 4);
  for (let h = 0; h < 5; h++) {
    assert.deepStrictEqual(a.step(1 / 60, baseState({ held: 0 })), b.step(1 / 60, baseState({ held: 0 })));
    for (let i = 1; i <= 50; i++) {
      const s = baseState({ held: i / 60, gap: 1.6 + (h % 3) * 0.2, closing: 1.5 });
      assert.deepStrictEqual(a.step(1 / 60, s), b.step(1 / 60, s));
    }
  }

  // Different seeds produce different decision streams
  const seqA = [];
  const seqB = [];
  const rA = new HandleRead(1, 1, 0);
  const rB = new HandleRead(9999, 1, 0);
  for (let h = 0; h < 12; h++) {
    rA.step(1 / 60, baseState({ held: 0 }));
    rB.step(1 / 60, baseState({ held: 0 }));
    const fA = runHold(rA, { side: 0, left: 3, right: 3 }, 0.7, 60).find((f) => f.out.move !== 0);
    const fB = runHold(rB, { side: 0, left: 3, right: 3 }, 0.7, 60).find((f) => f.out.move !== 0);
    seqA.push(fA ? `${fA.out.move}:${fA.out.sign}` : '0');
    seqB.push(fB ? `${fB.out.move}:${fB.out.sign}` : '0');
  }
  assert.notDeepStrictEqual(seqA, seqB);

  // 30 / 60 / 120 Hz similarity (including single jump on step-back)
  const stepSeed = findMoveTrace(3, 2, { gap: 1.6, closing: 1.8, distance: 5.5, side: 0.7 }).seed;
  const metrics = {};
  for (const hz of [30, 60, 120]) {
    const dt = 1 / hz;
    const reader = new HandleRead(stepSeed, 1, 2);
    const frames = runHold(reader, { gap: 1.6, closing: 1.8, distance: 5.5, side: 0.7 }, 1.0, hz);
    const first = frames.find((f) => f.out.move !== 0);
    assert.ok(first);
    metrics[hz] = {
      move: first.out.move,
      sign: first.out.sign,
      latDisp: frames.reduce((s, f) => s + f.out.strafe * dt, 0),
      fwdDisp: frames.reduce((s, f) => s + f.out.forward * dt, 0),
      delayTime: frames.reduce((s, f) => s + (f.out.delay ? dt : 0), 0),
      jumps: frames.filter((f) => f.out.jump).length,
    };
  }
  for (const hz of [30, 120]) {
    assert.equal(metrics[hz].move, metrics[60].move);
    assert.equal(metrics[hz].sign, metrics[60].sign);
    assert.equal(metrics[hz].jumps, 1);
    assert.ok(Math.abs(metrics[hz].latDisp - metrics[60].latDisp) < 0.12);
    assert.ok(Math.abs(metrics[hz].fwdDisp - metrics[60].fwdDisp) < 0.15);
    assert.ok(Math.abs(metrics[hz].delayTime - metrics[60].delayTime) < 0.05);
  }
}

// 10. Adversarial bounds, NaNs, infinities, malformed inputs
{
  const readers = [
    new HandleRead(NaN, -10, 99),
    new HandleRead(Infinity, 1.6, -4),
    new HandleRead(undefined, undefined, undefined),
  ];
  const badInputs = [
    [NaN, null],
    [-1, undefined],
    [Infinity, {}],
    [0, baseState({ held: 0.3 })],
    [
      0.5,
      baseState({
        held: NaN,
        distance: NaN,
        closing: Infinity,
        side: -Infinity,
        gap: NaN,
        left: -5,
        right: Infinity,
      }),
    ],
    [0.05, baseState({ held: 0.4, distance: -10, closing: -999, side: 999, gap: -3, left: NaN, right: NaN })],
    [
      0.05,
      baseState({
        held: 0.45,
        distance: Infinity,
        closing: 999,
        side: NaN,
        gap: 0.01,
        left: Infinity,
        right: Infinity,
      }),
    ],
  ];
  for (const reader of readers) {
    assert.ok(reader.level >= 0 && reader.level <= 2);
    assert.ok(reader.role >= 0 && reader.role <= 7);
    for (const [dt, inp] of badInputs) {
      assertValidOutput(reader.step(dt, inp));
    }
  }
}
