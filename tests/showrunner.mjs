import assert from 'node:assert/strict';
import { Showrunner } from '../src/showrunner.js';

const ELLIPSE_MAPS = new Set([1, 6, 11]);
const ALL_KINDS = [0, 1, 2, 3, 4, 5];

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    let t = (s = (s + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deepFreeze(obj) {
  if (obj && typeof obj === 'object') {
    Object.freeze(obj);
    for (const v of Object.values(obj)) deepFreeze(v);
  }
  return obj;
}

function segDist(a, b, c) {
  const vx = b.x - a.x,
    vz = b.z - a.z,
    l2 = vx * vx + vz * vz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((c.x - a.x) * vx + (c.z - a.z) * vz) / l2)) : 0;
  return Math.hypot(a.x + vx * t - c.x, a.z + vz * t - c.z);
}

// Independent ellipse boundary distance via perimeter scan + ternary refinement
function distToEllipseBoundary(x, z, sx, sz) {
  const ax = Math.abs(x),
    az = Math.abs(z);
  const f = (t) => Math.hypot(sx * Math.cos(t) - ax, sz * Math.sin(t) - az);
  const N = 360,
    step = Math.PI / 2 / N;
  let bestT = 0,
    bestD = Infinity;
  for (let i = 0; i <= N; i++) {
    const t = i * step,
      d = f(t);
    if (d < bestD) {
      bestD = d;
      bestT = t;
    }
  }
  let lo = Math.max(0, bestT - step),
    hi = Math.min(Math.PI / 2, bestT + step);
  for (let i = 0; i < 32; i++) {
    const m1 = lo + (hi - lo) / 3,
      m2 = hi - (hi - lo) / 3;
    if (f(m1) < f(m2)) hi = m2;
    else lo = m1;
  }
  return f(0.5 * (lo + hi));
}

function verifyOffer(frame, res, label = '') {
  assert.ok(res && typeof res === 'object', `${label}: expected offer object`);
  assert.ok(Number.isInteger(res.kind) && res.kind >= 0 && res.kind <= 5, `${label}: valid kind`);
  if (frame.kind != null) assert.equal(res.kind, frame.kind, `${label}: matches forced kind`);
  else assert.ok(frame.unlocked.includes(res.kind), `${label}: kind in unlocked`);

  const expectLen = res.kind === 3 || res.kind === 5 ? 3 : 1;
  assert.ok(Array.isArray(res.route) && res.route.length === expectLen, `${label}: route len ${expectLen}`);

  const ellipse = ELLIPSE_MAPS.has(frame.map);
  const alive = frame.people.filter(
    (p) => p && Number.isFinite(p.x) && Number.isFinite(p.z) && (p.hp === undefined || p.hp > 0),
  );

  for (let i = 0; i < res.route.length; i++) {
    const pt = res.route[i];
    assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.z), `${label}: finite pt[${i}]`);
    if (ellipse) {
      const norm = (pt.x / (frame.size.x - 3)) ** 2 + (pt.z / (frame.size.z - 3)) ** 2;
      assert.ok(norm <= 1 + 1e-9, `${label}: shrunk ellipse check failed (${norm})`);
      const bd = distToEllipseBoundary(pt.x, pt.z, frame.size.x, frame.size.z);
      assert.ok(bd >= 3 - 1e-4, `${label}: true ellipse margin 3 violated (${bd})`);
    } else {
      assert.ok(Math.abs(pt.x) <= frame.size.x - 3 + 1e-9, `${label}: rect x margin`);
      assert.ok(Math.abs(pt.z) <= frame.size.z - 3 + 1e-9, `${label}: rect z margin`);
    }
    if (frame.goal) {
      const dg = Math.hypot(pt.x - frame.goal.x, pt.z - frame.goal.z);
      assert.ok(dg >= frame.goal.reach + 1.5 - 1e-6, `${label}: goal clearance (${dg})`);
    }
    for (const h of frame.danger || []) {
      const dh = Math.hypot(pt.x - h.x, pt.z - h.z);
      assert.ok(dh >= h.r + 1 - 1e-6, `${label}: hazard clearance (${dh} vs ${h.r + 1})`);
    }
    for (const b of frame.props || []) {
      const db = Math.hypot(pt.x - b.x, pt.z - b.z);
      assert.ok(db >= b.r + 0.65 - 1e-6, `${label}: building clearance (${db} vs ${b.r + 0.65})`);
    }
    for (const m of frame.mobs || []) {
      const dm = Math.hypot(pt.x - m.x, pt.z - m.z);
      assert.ok(dm >= 2.75, `${label}: mob clearance (${dm})`);
    }
  }

  let minPly = Infinity;
  for (const p of alive) {
    const dp = Math.hypot(res.route[0].x - p.x, res.route[0].z - p.z);
    assert.ok(dp >= 3.75 - 1e-6, `${label}: first point >= 3.75m from every player (${dp})`);
    if (dp < minPly) minPly = dp;
  }
  assert.ok(minPly <= 16.5, `${label}: reachable from nearby player (${minPly})`);

  if (expectLen === 3) {
    const [p0, p1, p2] = res.route;
    const d01 = Math.hypot(p1.x - p0.x, p1.z - p0.z);
    const d12 = Math.hypot(p2.x - p1.x, p2.z - p1.z);
    const d02 = Math.hypot(p2.x - p0.x, p2.z - p0.z);
    assert.ok(d01 >= 5 - 1e-6 && d01 <= 10 + 1e-6, `${label}: leg1 spacing ${d01}`);
    assert.ok(d12 >= 5 - 1e-6 && d12 <= 10 + 1e-6, `${label}: leg2 spacing ${d12}`);
    assert.ok(d02 >= 5, `${label}: distinct p0/p2 (${d02})`);
    const cosTurn = ((p1.x - p0.x) * (p2.x - p1.x) + (p1.z - p0.z) * (p2.z - p1.z)) / (d01 * d12);
    assert.ok(cosTurn >= 0.15, `${label}: no sharp switchback (cos=${cosTurn})`);
    for (const [a, b] of [
      [p0, p1],
      [p1, p2],
    ]) {
      for (const h of frame.danger || [])
        assert.ok(segDist(a, b, h) >= h.r + 1 - 1e-6, `${label}: segment crosses hazard`);
      for (const o of frame.props || [])
        assert.ok(segDist(a, b, o) >= o.r + 0.65 - 1e-6, `${label}: segment crosses building`);
      if (frame.goal)
        assert.ok(
          segDist(a, b, frame.goal) >= frame.goal.reach + 1.5 - 1e-6,
          `${label}: segment crosses goal`,
        );
    }
  }
  return minPly;
}

function makeSyntheticFrame(rng, idx) {
  const map = idx % 12;
  const ellipse = ELLIPSE_MAPS.has(map);
  const sx = 16 + Math.floor(rng() * 100);
  const sz = idx % 7 === 0 ? 14 + Math.floor(rng() * 12) : 16 + Math.floor(rng() * 100);
  const area = (ellipse ? Math.PI : 4) * sx * sz;
  const sampleIn = (margin) => {
    const ux = Math.max(2, sx - margin),
      uz = Math.max(2, sz - margin);
    if (!ellipse) return { x: (rng() * 2 - 1) * ux, z: (rng() * 2 - 1) * uz };
    const a = rng() * Math.PI * 2,
      r = Math.sqrt(rng());
    return { x: Math.cos(a) * r * ux, z: Math.sin(a) * r * uz };
  };
  const nPly = 1 + Math.floor(rng() * 8);
  const people = Array.from({ length: nPly }, () => ({
    ...sampleIn(6),
    hp: 20 + Math.floor(rng() * 80),
    ride: rng() < 0.25,
  }));
  const goal = { ...sampleIn(6), reach: 2 + rng() * 3 };
  const nProps = Math.min(96, Math.floor(area / 280));
  const nDanger = Math.min(60, Math.floor(area / 420));
  const nMobs = Math.min(72, Math.floor(area / 260));
  const props = Array.from({ length: nProps }, () => ({ ...sampleIn(5), r: 1 + rng() * 2.5 }));
  const danger = Array.from({ length: nDanger }, () => ({ ...sampleIn(5), r: 1 + rng() * 2.2 }));
  const mobs = Array.from({ length: nMobs }, () => sampleIn(4));
  return {
    size: { x: sx, z: sz },
    map,
    time: idx * 30,
    people,
    goal,
    props,
    danger,
    mobs,
    kind: null,
    unlocked: [...ALL_KINDS],
  };
}

// 1. Empty & invalid frames + zero input mutation
{
  const sr = new Showrunner(1);
  const base = {
    size: { x: 40, z: 40 },
    map: 0,
    time: 30,
    people: [{ x: 0, z: 0, hp: 100, ride: false }],
    goal: { x: 25, z: 25, reach: 3 },
    props: [],
    danger: [],
    mobs: [],
    kind: null,
    unlocked: [0, 1, 2, 3, 4, 5],
  };
  const invalids = [
    null,
    undefined,
    {},
    { ...base, size: { x: 11, z: 40 } },
    { ...base, size: { x: 40, z: 121 } },
    { ...base, size: { x: NaN, z: 40 } },
    { ...base, map: -1 },
    { ...base, map: 12 },
    { ...base, map: 1.5 },
    { ...base, time: Infinity },
    { ...base, people: [] },
    {
      ...base,
      people: [
        { x: 0, z: 0, hp: 0, ride: false },
        { x: 5, z: 5, hp: -3, ride: true },
      ],
    },
    { ...base, goal: { x: 0, z: 0, reach: -1 } },
    { ...base, props: 'invalid' },
    { ...base, danger: {} },
    { ...base, mobs: 42 },
    { ...base, kind: 6 },
    { ...base, kind: -1 },
    { ...base, kind: 2.5 },
    { ...base, unlocked: [] },
    { ...base, unlocked: [9, -2] },
  ];
  for (let i = 0; i < invalids.length; i++) {
    assert.equal(sr.offer(invalids[i]), null, `invalid case #${i} must return null`);
  }
  const frozen = deepFreeze(structuredClone(base));
  const res = sr.offer(frozen);
  verifyOffer(frozen, res, 'frozen-immutability');
}

// 2. Replay determinism & seed divergence
{
  const rng = makeRng(2026);
  const frames = Array.from({ length: 36 }, (_, i) => makeSyntheticFrame(rng, i));
  const a = new Showrunner(777),
    b = new Showrunner(777),
    c = new Showrunner(888);
  const outA = frames.map((f) => a.offer(f));
  const outB = frames.map((f) => b.offer(f));
  const outC = frames.map((f) => c.offer(f));
  assert.deepStrictEqual(outA, outB, 'identical seed must replay identically');
  assert.notEqual(JSON.stringify(outA), JSON.stringify(outC), 'different seeds should diverge');

  const s1 = new Showrunner('stadium-west'),
    s2 = new Showrunner('stadium-west');
  assert.deepStrictEqual(
    frames.slice(0, 10).map((f) => s1.offer(f)),
    frames.slice(0, 10).map((f) => s2.offer(f)),
    'string seed determinism',
  );
}

// 3. Many synthetic maps (0..11, rect + ellipse), success ratio, and <12ms CPU budget
{
  const rng = makeRng(4242);
  const sr = new Showrunner(99);
  const N = 120;
  let ok = 0,
    inBand = 0;
  const t0 = performance.now();
  for (let i = 0; i < N; i++) {
    const f = makeSyntheticFrame(rng, i);
    const res = sr.offer(f);
    if (res) {
      ok++;
      const minPly = verifyOffer(f, res, `synth-${i}-map${f.map}`);
      if (minPly >= 5 - 1e-6 && minPly <= 12 + 1e-6) inBand++;
    }
  }
  const avgMs = (performance.now() - t0) / N;
  assert.ok(ok / N >= 0.9, `expected >=90% success on reasonable maps, got ${ok}/${N}`);
  assert.ok(inBand / ok >= 0.85, `expected >=85% first points in 5-12m band, got ${inBand}/${ok}`);
  assert.ok(avgMs < 12, `typical CPU must be <12ms, got ${avgMs.toFixed(2)}ms`);

  // Max-cap worst-case benchmark (96 props, 60 danger, 72 mobs, 8 players, ellipse, 3-point)
  const capRng = makeRng(5150);
  const maxFrame = {
    size: { x: 90, z: 75 },
    map: 6,
    time: 90,
    people: Array.from({ length: 8 }, (_, i) => ({
      x: -40 + i * 10,
      z: i % 2 ? 12 : -12,
      hp: 100,
      ride: i === 0,
    })),
    goal: { x: 0, z: 0, reach: 4 },
    props: Array.from({ length: 96 }, () => ({
      x: (capRng() * 2 - 1) * 65,
      z: (capRng() * 2 - 1) * 50,
      r: 1.4,
    })),
    danger: Array.from({ length: 60 }, () => ({
      x: (capRng() * 2 - 1) * 65,
      z: (capRng() * 2 - 1) * 50,
      r: 1.4,
    })),
    mobs: Array.from({ length: 72 }, () => ({ x: (capRng() * 2 - 1) * 65, z: (capRng() * 2 - 1) * 50 })),
    kind: 3,
    unlocked: ALL_KINDS,
  };
  const b0 = performance.now();
  for (let i = 0; i < 20; i++) {
    const res = sr.offer(maxFrame);
    if (res) verifyOffer(maxFrame, res, `maxcap-${i}`);
  }
  assert.ok((performance.now() - b0) / 20 < 12, 'max-cap average CPU must stay <12ms');
}

// 4. Hard boundaries never loosened, eccentric ellipse, hazard ring, building wall
{
  const sr = new Showrunner(123);
  // Fully blanketed small arena -> must return null
  const saturated = {
    size: { x: 12, z: 12 },
    map: 0,
    time: 30,
    people: [{ x: 0, z: 0, hp: 100, ride: false }],
    goal: { x: 0, z: 0, reach: 2 },
    props: [],
    danger: [-7, 0, 7].flatMap((x) => [-7, 0, 7].map((z) => ({ x, z, r: 5 }))),
    mobs: [],
    kind: null,
    unlocked: ALL_KINDS,
  };
  assert.equal(sr.offer(saturated), null, 'saturated map must return null without loosening bounds');

  // Eccentric ellipse near tight curvature tip
  const eccentric = {
    size: { x: 90, z: 14 },
    map: 11,
    time: 60,
    people: [{ x: 80, z: 0, hp: 100, ride: false }],
    goal: { x: -50, z: 0, reach: 3 },
    props: [],
    danger: [],
    mobs: [],
    kind: null,
    unlocked: ALL_KINDS,
  };
  for (let i = 0; i < 12; i++) {
    const res = sr.offer(eccentric);
    assert.ok(res, 'eccentric ellipse still playable inward from tip');
    verifyOffer(eccentric, res, `eccentric-${i}`);
  }

  // Player 0 trapped by hazard ring, player 1 open -> must pick near player 1
  const ringHazards = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI * 2) / 10;
    return { x: 25 + Math.cos(a) * 4, z: Math.sin(a) * 4, r: 2.5 };
  });
  const trappedFrame = {
    size: { x: 50, z: 50 },
    map: 2,
    time: 90,
    people: [
      { x: 25, z: 0, hp: 100, ride: false },
      { x: -25, z: 0, hp: 100, ride: false },
    ],
    goal: { x: 0, z: 30, reach: 3 },
    props: [],
    danger: ringHazards,
    mobs: [],
    kind: 0,
    unlocked: ALL_KINDS,
  };
  const trappedRes = sr.offer(trappedFrame);
  verifyOffer(trappedFrame, trappedRes, 'trapped-fallback');
  assert.ok(trappedRes.route[0].x < 0, 'skips trapped player 0 and places near open player 1');

  // Building wall directly blocking +X corridor on forced 3-point route
  const wall = Array.from({ length: 9 }, (_, i) => ({ x: 5, z: -12 + i * 3, r: 1.5 }));
  const wallFrame = {
    size: { x: 40, z: 40 },
    map: 3,
    time: 120,
    people: [{ x: 0, z: 0, hp: 100, ride: false }],
    goal: { x: 0, z: 25, reach: 3 },
    props: wall,
    danger: [],
    mobs: [],
    kind: 5,
    unlocked: ALL_KINDS,
  };
  const wallRes = sr.offer(wallFrame);
  verifyOffer(wallFrame, wallRes, 'wall-avoidance');
}

// 5. Forced selection (0..5) including override of unlocked & no silent fallback
{
  const sr = new Showrunner(55);
  const open = {
    size: { x: 50, z: 50 },
    map: 1,
    time: 30,
    people: [{ x: 0, z: 0, hp: 100, ride: true }],
    goal: { x: 30, z: 0, reach: 3 },
    props: [],
    danger: [],
    mobs: [{ x: 12, z: 2 }],
    kind: null,
    unlocked: [],
  };
  for (const k of ALL_KINDS) {
    const f = { ...open, kind: k, unlocked: ALL_KINDS.filter((x) => x !== k) };
    const res = sr.offer(f);
    verifyOffer(f, res, `forced-${k}`);
    assert.equal(res.kind, k, `forced kind ${k} must be honored`);
  }
  const cramped3 = {
    size: { x: 12, z: 12 },
    map: 0,
    time: 60,
    people: [{ x: 0, z: 0, hp: 100, ride: true }],
    goal: { x: 0, z: 0, reach: 2 },
    props: [-6, 6].flatMap((x) => [-6, 6].map((z) => ({ x, z, r: 5 }))),
    danger: [
      { x: 0, z: 7, r: 3 },
      { x: 0, z: -7, r: 3 },
      { x: 7, z: 0, r: 3 },
      { x: -7, z: 0, r: 3 },
    ],
    mobs: [],
    kind: 3,
    unlocked: ALL_KINDS,
  };
  assert.equal(sr.offer(cramped3), null, 'forced kind 3 with no safe 3-point fit must return null');
}

// 6. Variety, avoid last two, contextual favoring (kind3 driving, kind4 mobs), cluster preference, player rotation
{
  const baseOpen = {
    size: { x: 60, z: 60 },
    map: 0,
    time: 30,
    people: [{ x: 0, z: 0, hp: 100, ride: false }],
    goal: { x: 40, z: 40, reach: 3 },
    props: [],
    danger: [],
    mobs: [],
    kind: null,
    unlocked: ALL_KINDS,
  };

  // Variety & strict avoid-last-two
  const srVar = new Showrunner(303);
  const hist = [];
  const counts = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 60; i++) {
    const res = srVar.offer({ ...baseOpen, time: i * 30 });
    verifyOffer(baseOpen, res, `var-${i}`);
    if (i >= 1) assert.notEqual(res.kind, hist[i - 1], 'must avoid last kind');
    if (i >= 2) assert.notEqual(res.kind, hist[i - 2], 'must avoid second-to-last kind');
    hist.push(res.kind);
    counts[res.kind]++;
  }
  for (let k = 0; k < 6; k++) assert.ok(counts[k] >= 4, `kind ${k} starved (${counts[k]}/60)`);

  // 2 unlocked types alternate cleanly
  const srTwo = new Showrunner(404);
  let prev = -1;
  for (let i = 0; i < 16; i++) {
    const res = srTwo.offer({ ...baseOpen, unlocked: [2, 5] });
    assert.ok(res.kind === 2 || res.kind === 5);
    assert.notEqual(res.kind, prev, '2 unlocked kinds should alternate');
    prev = res.kind;
  }

  // Favor kind 3 when someone drives
  const srFoot = new Showrunner(505),
    srDrv = new Showrunner(505);
  let k3Foot = 0,
    k3Drv = 0;
  const drvHist = [];
  for (let i = 0; i < 80; i++) {
    const rf = srFoot.offer({ ...baseOpen, time: i * 30 });
    const rd = srDrv.offer({ ...baseOpen, time: i * 30, people: [{ x: 0, z: 0, hp: 100, ride: true }] });
    if (rf.kind === 3) k3Foot++;
    if (rd.kind === 3) k3Drv++;
    if (i >= 1) assert.notEqual(rd.kind, drvHist[i - 1]);
    if (i >= 2) assert.notEqual(rd.kind, drvHist[i - 2]);
    drvHist.push(rd.kind);
  }
  assert.ok(k3Drv >= 15 && k3Drv > k3Foot + 3, `driving should favor kind3 (${k3Drv} vs ${k3Foot})`);

  // Favor kind 4 when mobs are present
  const clusterMobs = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI * 2) / 12;
    return { x: 12 + Math.cos(a) * 1.4, z: Math.sin(a) * 1.4 };
  });
  const srNoMob = new Showrunner(606),
    srMob = new Showrunner(606);
  let k4Empty = 0,
    k4Mob = 0;
  const mobHist = [];
  for (let i = 0; i < 80; i++) {
    const re = srNoMob.offer({ ...baseOpen, time: i * 30 });
    const rm = srMob.offer({ ...baseOpen, time: i * 30, mobs: clusterMobs });
    if (re.kind === 4) k4Empty++;
    if (rm.kind === 4) k4Mob++;
    if (i >= 1) assert.notEqual(rm.kind, mobHist[i - 1]);
    if (i >= 2) assert.notEqual(rm.kind, mobHist[i - 2]);
    mobHist.push(rm.kind);
  }
  assert.ok(k4Mob >= 15 && k4Mob > k4Empty + 5, `mobs should favor kind4 (${k4Mob} vs ${k4Empty})`);

  // Kind 4 prefers near mob cluster at 4-11m while keeping safe clearance
  for (let seed = 1; seed <= 10; seed++) {
    const srDisco = new Showrunner(seed);
    const f = { ...baseOpen, mobs: clusterMobs, kind: 4 };
    const res = srDisco.offer(f);
    verifyOffer(f, res, `disco-cluster-${seed}`);
    const inBandMobs = clusterMobs.filter((m) => {
      const d = Math.hypot(res.route[0].x - m.x, res.route[0].z - m.z);
      return d >= 4 && d <= 11;
    }).length;
    assert.ok(inBandMobs >= 6, `kind4 should target mob cluster 4-11m (got ${inBandMobs}/12)`);
  }

  // Fair player rotation across 4 separated players
  const players4 = [
    { x: -35, z: -35, hp: 100, ride: false },
    { x: 35, z: -35, hp: 100, ride: false },
    { x: 35, z: 35, hp: 100, ride: false },
    { x: -35, z: 35, hp: 100, ride: false },
  ];
  const srRot = new Showrunner(707);
  const picks = [0, 0, 0, 0];
  for (let i = 0; i < 24; i++) {
    const f = { ...baseOpen, time: i * 30, people: players4, unlocked: [0, 1, 2, 5] };
    const res = srRot.offer(f);
    verifyOffer(f, res, `rot-${i}`);
    let bestI = 0,
      bestD = Infinity;
    players4.forEach((p, idx) => {
      const d = Math.hypot(res.route[0].x - p.x, res.route[0].z - p.z);
      if (d < bestD) {
        bestD = d;
        bestI = idx;
      }
    });
    picks[bestI]++;
  }
  assert.ok(
    picks.every((c) => c >= 5),
    `players should rotate fairly (picks=${picks.join(',')})`,
  );
}
