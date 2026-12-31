import assert from 'node:assert/strict';
import { Treads } from '../src/treads.js';

function collect(treads, t) {
  const segs = [];
  treads.sample(t, (x1, z1, x2, z2, width, fade, water) => {
    for (const v of [x1, z1, x2, z2, width, fade]) {
      assert.ok(Number.isFinite(v), `non-finite output: ${v}`);
    }
    assert.equal(typeof water, 'boolean');
    assert.ok(width >= 0.08 && width <= 0.65, `width out of bounds: ${width}`);
    assert.ok(fade > 0 && fade <= 1, `fade out of bounds: ${fade}`);
    const len = Math.hypot(x2 - x1, z2 - z1);
    assert.ok(len > 0 && len <= 5.0, `invalid segment length: ${len}`);
    segs.push({ x1, z1, x2, z2, width, fade, water, len });
  });
  return segs;
}

function makeRig(over = {}) {
  return { id: 0, x: 0, z: 0, h: 0, heading: 0, width: 1.8, water: false, vx: 0, vz: 0, ...over };
}

function maxOf(arr, fn) {
  let m = -Infinity;
  for (const item of arr) {
    const v = fn(item);
    if (v > m) m = v;
  }
  return m;
}

function meanOf(arr, fn) {
  return arr.reduce((a, b) => a + fn(b), 0) / arr.length;
}

// 1. Stationary, paused/repeated timestamps, and input preservation
{
  const tr = new Treads();
  const rig = Object.freeze(makeRig({ x: 3, z: -2, heading: 0.4 }));
  const rigs = Object.freeze([rig]);
  for (let i = 0; i <= 120; i++) tr.update(i / 60, rigs);
  assert.equal(collect(tr, 2).length, 0);
  // Repeated timestamp must be ignored even if position changes
  tr.update(2, [makeRig({ x: 5, z: 0, vx: 10 })]);
  assert.equal(collect(tr, 2).length, 0);
}

// 2. Straight rolling: subtle marks, smooth spacing (no per-tick speckling)
{
  const tr = new Treads();
  for (let i = 0; i <= 240; i++) {
    const t = (i / 240) * 2;
    tr.update(t, [makeRig({ z: 10 * t, vz: 10 })]);
  }
  const segs = collect(tr, 2);
  assert.ok(segs.length >= 78 && segs.length <= 80, `expected ~80 segs, got ${segs.length}`);
  for (const s of segs) {
    assert.ok(Math.abs(s.len - 0.5) < 1e-6);
    assert.equal(s.water, false);
  }
  const newestFade = maxOf(segs, (s) => s.fade);
  assert.ok(newestFade > 0.15 && newestFade < 0.35, `expected subtle straight fade, got ${newestFade}`);
}

// 3. Wheel separation & heading orientation + width clamping
{
  for (const [rawW, expectedW] of [
    [2.6, 2.6],
    [0.1, 0.55],
    [7.5, 3.9],
  ]) {
    const tr = new Treads();
    const h = Math.PI / 3;
    const vx = 10 * Math.sin(h),
      vz = 10 * Math.cos(h);
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      tr.update(t, [makeRig({ x: vx * t, z: vz * t, heading: h, width: rawW, vx, vz })]);
    }
    const segs = collect(tr, 1);
    assert.ok(segs.length >= 36 && segs.length % 2 === 0);
    for (let k = 0; k < segs.length; k += 2) {
      const a = segs[k],
        b = segs[k + 1];
      const sep = Math.hypot((b.x1 + b.x2 - a.x1 - a.x2) * 0.5, (b.z1 + b.z2 - a.z1 - a.z2) * 0.5);
      assert.ok(Math.abs(sep - expectedW) < 1e-5, `expected sep ${expectedW}, got ${sep}`);
    }
  }
}

// 4. Turn, sideways skid, braking, and landing strengthen marks vs straight rolling
{
  const straight = new Treads();
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    straight.update(t, [makeRig({ z: 10 * t, vz: 10 })]);
  }
  const straightSegs = collect(straight, 1);
  const straightFade = maxOf(straightSegs, (s) => s.fade);
  const straightW = maxOf(straightSegs, (s) => s.width);

  // Fast circular turn (R = 8, v = 10, omega = 1.25) with natural turning geometry
  const turn = new Treads();
  const R = 8,
    omega = 1.25;
  for (let i = 0; i <= 72; i++) {
    const t = i / 60,
      th = omega * t;
    turn.update(t, [
      makeRig({
        x: R * (1 - Math.cos(th)),
        z: R * Math.sin(th),
        heading: th,
        vx: R * omega * Math.sin(th),
        vz: R * omega * Math.cos(th),
      }),
    ]);
  }
  const turnSegs = collect(turn, 1.2);
  assert.ok(maxOf(turnSegs, (s) => s.fade) > straightFade + 0.45);
  assert.ok(maxOf(turnSegs, (s) => s.width) > straightW + 0.06);
  for (const s of turnSegs) {
    const r = Math.hypot((s.x1 + s.x2) * 0.5 - R, (s.z1 + s.z2) * 0.5);
    assert.ok(Math.abs(r - (R - 0.9)) < 0.2 || Math.abs(r - (R + 0.9)) < 0.2, `off-arc radius ${r}`);
  }

  // Sideways skid
  const skid = new Treads();
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    skid.update(t, [makeRig({ x: 4.5 * t, z: 9 * t, heading: 0, vx: 4.5, vz: 9 })]);
  }
  assert.ok(maxOf(collect(skid, 1), (s) => s.fade) > straightFade + 0.45);

  // Hard braking
  const brake = new Treads();
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const dtB = Math.max(0, t - 0.5);
    const v = 14 - 14 * dtB;
    const z = t <= 0.5 ? 14 * t : 7 + 14 * dtB - 7 * dtB * dtB;
    brake.update(t, [makeRig({ z, vz: v })]);
  }
  const brakePost = collect(brake, 1).filter((s) => s.z1 >= 7.5);
  assert.ok(brakePost.length > 0 && maxOf(brakePost, (s) => s.fade) > straightFade + 0.45);
}

// 5. Idle: no new marks while parked, old marks expire, clean resume
{
  const tr = new Treads();
  for (let i = 0; i <= 60; i++) tr.update(i / 60, [makeRig({ z: 10 * (i / 60), vz: 10 })]);
  const at1 = collect(tr, 1);
  assert.ok(at1.length > 20);
  for (let i = 61; i <= 150; i++) tr.update(i / 60, [makeRig({ z: 10, vx: 0, vz: 0 })]);
  const at25 = collect(tr, 2.5);
  assert.equal(at25.length, at1.length);
  assert.ok(maxOf(at25, (s) => s.fade) < maxOf(at1, (s) => s.fade));
  tr.update(2.8, [makeRig({ z: 10 })]);
  for (let t = 3.2; t <= 7.0; t += 0.35) tr.update(t, [makeRig({ z: 10 })]);
  assert.equal(collect(tr, 7.0).length, 0);
  for (let i = 1; i <= 30; i++) {
    const t = 7.0 + i / 60;
    tr.update(t, [makeRig({ z: 10 + 10 * (i / 60), vz: 10 })]);
  }
  const resumed = collect(tr, 7.5);
  assert.ok(resumed.length >= 16 && resumed.every((s) => s.z1 >= 9.95));
}

// 6. Airborne: no marks in air, never bridge jump, strengthened landing marks
{
  const tr = new Treads();
  for (let i = 0; i <= 90; i++) {
    const t = i / 60;
    const h = t > 0.4 && t < 1.0 ? 1.5 : 0;
    tr.update(t, [makeRig({ z: 10 * t, h, vz: 10 })]);
  }
  const segs = collect(tr, 1.5);
  const pre = segs.filter((s) => s.z2 <= 4.05);
  const post = segs.filter((s) => s.z1 >= 9.95);
  const air = segs.filter((s) => Math.max(s.z1, s.z2) > 4.05 && Math.min(s.z1, s.z2) < 9.95);
  assert.equal(air.length, 0, 'airborne gap must not be bridged');
  assert.ok(pre.length >= 12 && post.length >= 16);
  assert.ok(maxOf(post, (s) => s.fade) > maxOf(pre, (s) => s.fade) + 0.35, 'landing should strengthen marks');
}

// 7. Time gaps (>0.42s), both global and per-rig
{
  const tr = new Treads();
  for (let i = 0; i <= 36; i++) tr.update(i / 60, [makeRig({ z: 10 * (i / 60), vz: 10 })]);
  // Global gap of 0.50s > 0.42s
  for (let i = 0; i <= 30; i++) {
    const t = 1.1 + i / 60;
    tr.update(t, [makeRig({ z: 9 + 10 * (i / 60), vz: 10 })]);
  }
  const segs = collect(tr, 1.6);
  assert.equal(segs.filter((s) => s.z2 > 6.05 && s.z1 < 8.95).length, 0);

  // Per-rig gap: rig 1 disappears for 0.5s while rig 0 continues
  const tr2 = new Treads();
  for (let i = 0; i <= 96; i++) {
    const t = i / 60;
    const list = [makeRig({ id: 0, x: -5, z: 10 * t, vz: 10 })];
    if (t <= 0.5 || t >= 1.0)
      list.push(makeRig({ id: 1, x: 5, z: t < 1 ? 10 * t : 8 + 10 * (t - 1), vz: 10 }));
    tr2.update(t, list);
  }
  const r1 = collect(tr2, 1.6).filter((s) => s.x1 > 0);
  assert.equal(r1.filter((s) => s.z2 > 5.05 && s.z1 < 7.95).length, 0);
}

// 8. Teleports (>5m) and arena wraps never bridge
{
  const tp = new Treads();
  for (let i = 0; i <= 30; i++) tp.update(i / 60, [makeRig({ z: 10 * (i / 60), vz: 10 })]);
  for (let i = 1; i <= 30; i++) tp.update(0.5 + i / 60, [makeRig({ z: 10.6 + 10 * (i / 60), vz: 10 })]);
  const tpSegs = collect(tp, 1);
  assert.equal(tpSegs.filter((s) => s.z2 > 5.05 && s.z1 < 10.55).length, 0);

  const wrap = new Treads();
  for (let i = 0; i <= 30; i++) {
    const t = i / 60;
    wrap.update(t, [makeRig({ x: 95 + 10 * t, heading: Math.PI / 2, vx: 10 })]);
  }
  for (let i = 1; i <= 30; i++) {
    const t = 0.5 + i / 60;
    wrap.update(t, [makeRig({ x: -99.8 + 10 * (i / 60), heading: Math.PI / 2, vx: 10 })]);
  }
  const wSegs = collect(wrap, 1);
  assert.ok(wSegs.length > 20);
  assert.equal(wSegs.filter((s) => Math.abs(s.x1) < 90 || Math.abs(s.x2) < 90 || s.len > 0.6).length, 0);
}

// 9. Water wakes: lighter, widening with age, disappear over 1-2s
{
  const tr = new Treads();
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    tr.update(t, [makeRig({ z: 10 * t, vz: 10, water: true })]);
  }
  const s0 = collect(tr, 1.0);
  const s1 = collect(tr, 1.4);
  assert.ok(s0.length >= 36 && s1.length === s0.length);
  for (let k = 0; k < s0.length; k++) {
    assert.equal(s0[k].water, true);
    assert.ok(s1[k].width > s0[k].width, 'water wakes should widen as they age');
    assert.ok(s1[k].fade < s0[k].fade, 'water wakes should fade as they age');
  }
  assert.ok(maxOf(s0, (s) => s.fade) < 0.55, 'water wakes should be lighter than heavy dark skids');
  assert.equal(collect(tr, 3.1).length, 0, 'water wakes should disappear over 1-2s');
}

// 10. Dark track aging & tapering over 4-6s
{
  const trStraight = new Treads();
  const trSkid = new Treads();
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    trStraight.update(t, [makeRig({ z: 10 * t, vz: 10 })]);
    trSkid.update(t, [makeRig({ x: 5 * t, z: 8 * t, heading: 0, vx: 5, vz: 8 })]);
  }
  const a0 = collect(trStraight, 1.0);
  const a1 = collect(trStraight, 2.5);
  assert.equal(a1.length, a0.length);
  for (let k = 0; k < a0.length; k++) {
    assert.ok(a1[k].width < a0[k].width, 'dark tracks should taper narrower as they age');
    assert.ok(a1[k].fade < a0[k].fade, 'dark tracks should fade as they age');
  }
  assert.ok(collect(trStraight, 4.5).length > 0, 'straight tracks should survive past 4s');
  assert.equal(collect(trStraight, 5.3).length, 0, 'straight tracks should expire within 4-6s');
  assert.ok(collect(trSkid, 5.5).length > 0, 'skid tracks should last longer up to ~6s');
  assert.equal(collect(trSkid, 7.0).length, 0, 'skid tracks should expire by 6s');
}

// 11. Rewind clears state and replay matches a clean run
{
  const tr = new Treads();
  for (let i = 0; i <= 120; i++) tr.update(i / 60, [makeRig({ z: 10 * (i / 60), vz: 10 })]);
  assert.ok(collect(tr, 2).length > 40);

  tr.update(0.5, [makeRig({ z: 5, vz: 10 })]);
  assert.equal(collect(tr, 0.5).length, 0, 'rewind must clear prior marks');

  const fresh = new Treads();
  fresh.update(0.5, [makeRig({ z: 5, vz: 10 })]);
  for (let i = 1; i <= 60; i++) {
    const t = 0.5 + i / 60;
    const r = [makeRig({ z: 10 * t, vz: 10 })];
    tr.update(t, r);
    fresh.update(t, r);
  }
  assert.deepEqual(collect(tr, 1.5), collect(fresh, 1.5));
}

// 12. Capacity cap across 8 drivers + zero capacity
{
  const tr = new Treads(40);
  for (let i = 0; i <= 90; i++) {
    const t = i / 60;
    const rigs = [];
    for (let id = 0; id < 8; id++) rigs.push(makeRig({ id, x: id * 5, z: 10 * t, vz: 10 }));
    tr.update(t, rigs);
  }
  const segs = collect(tr, 1.5);
  assert.equal(segs.length, 40);
  assert.ok(
    segs.every((s) => s.z1 >= 10),
    'oldest segments should be evicted first',
  );

  const zero = new Treads(0);
  for (let i = 0; i <= 30; i++) zero.update(i / 60, [makeRig({ z: 10 * (i / 60), vz: 10 })]);
  assert.equal(collect(zero, 0.5).length, 0);
}

// 13. Bad numbers & degenerate inputs never throw or emit non-finite values
{
  const tr = new Treads();
  tr.update(NaN, [makeRig()]);
  tr.update(Infinity, [makeRig()]);
  tr.update(0, null);
  tr.update(0.1, [null, undefined, 42, { id: -1 }, { id: 8 }, { id: 1.5 }, { id: NaN }]);
  for (let i = 0; i <= 40; i++) {
    const t = 0.2 + i / 60;
    tr.update(t, [
      makeRig({ id: 0, x: NaN, z: 0, vx: NaN, vz: Infinity }),
      makeRig({ id: 1, x: 1e150, z: -1e150, h: -1e9, heading: 1e9, width: Infinity, vx: 1e300, vz: -1e300 }),
      makeRig({ id: 2, x: 0, z: 10 * (t - 0.2), h: 0, heading: 1e9, width: 1.8, vx: NaN, vz: NaN }),
      makeRig({ id: 3, x: 20, z: 10 * (t - 0.2), vz: 10 }),
      makeRig({ id: 3, x: 99, z: 99, vz: 50 }), // duplicate id in same tick ignored
    ]);
  }
  const segs = collect(tr, 0.2 + 40 / 60);
  const rig3 = segs.filter((s) => s.x1 > 15 && s.x1 < 25);
  assert.ok(rig3.length >= 20, 'healthy rig must continue working alongside corrupt rigs');
  assert.equal(segs.filter((s) => s.x1 > 50).length, 0, 'duplicate id entry must be ignored');
  tr.sample(NaN, () => assert.fail('sample(NaN) must not invoke output'));
  tr.sample(0.5, null);
}

// 14. Irregular FPS & stable 15/30/60/120 Hz output and aging
{
  function rigAt(t) {
    if (t <= 1) return makeRig({ x: 0, z: 10 * t, heading: 0, vx: 0, vz: 10 });
    const dt = t - 1,
      R = 10,
      omega = 1.0,
      th = omega * dt;
    return makeRig({
      x: R * (1 - Math.cos(th)),
      z: 10 + R * Math.sin(th),
      heading: th,
      vx: 10 * Math.sin(th),
      vz: 10 * Math.cos(th),
    });
  }

  function runTimes(times) {
    const tr = new Treads(300);
    for (const t of times) tr.update(t, [rigAt(t)]);
    const at2 = collect(tr, 2.0);
    const at45 = collect(tr, 4.5);
    return {
      count: at2.length,
      totalLen: at2.reduce((a, s) => a + s.len, 0),
      meanFade: meanOf(at2, (s) => s.fade),
      meanWidth: meanOf(at2, (s) => s.width),
      agedCount: at45.length,
      agedFade: meanOf(at45, (s) => s.fade),
    };
  }

  const uniform = (hz) => Array.from({ length: hz * 2 + 1 }, (_, i) => (i / (hz * 2)) * 2);
  const jitterDts = [0.007, 0.055, 0.011, 0.072, 0.019, 0.041, 0.009, 0.064];
  const irregular = [0];
  for (let i = 0; irregular[irregular.length - 1] < 2; i++) {
    irregular.push(Math.min(2, irregular[irregular.length - 1] + jitterDts[i % jitterDts.length]));
  }

  const ref = runTimes(uniform(60));
  for (const [label, times] of [
    ['15Hz', uniform(15)],
    ['30Hz', uniform(30)],
    ['120Hz', uniform(120)],
    ['irregular', irregular],
  ]) {
    const r = runTimes(times);
    assert.ok(Math.abs(r.count - ref.count) <= 4, `${label} count ${r.count} vs ${ref.count}`);
    assert.ok(
      Math.abs(r.totalLen - ref.totalLen) / ref.totalLen < 0.06,
      `${label} len ${r.totalLen} vs ${ref.totalLen}`,
    );
    assert.ok(Math.abs(r.meanFade - ref.meanFade) < 0.05, `${label} fade ${r.meanFade} vs ${ref.meanFade}`);
    assert.ok(
      Math.abs(r.meanWidth - ref.meanWidth) < 0.02,
      `${label} width ${r.meanWidth} vs ${ref.meanWidth}`,
    );
    assert.ok(
      Math.abs(r.agedCount - ref.agedCount) <= 4,
      `${label} agedCount ${r.agedCount} vs ${ref.agedCount}`,
    );
    assert.ok(
      Math.abs(r.agedFade - ref.agedFade) < 0.05,
      `${label} agedFade ${r.agedFade} vs ${ref.agedFade}`,
    );
  }
}

console.log('All Treads assertions passed.');
