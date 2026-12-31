import assert from 'node:assert/strict';
import { routeCard, crossed } from '../src/routeCard.js';

function makeTestRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deepFreeze(obj) {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const k of Object.keys(obj)) deepFreeze(obj[k]);
  }
  return obj;
}

function segPointDist(ax, az, bx, bz, px, pz) {
  const dx = bx - ax,
    dz = bz - az,
    l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  return Math.hypot(ax + t * dx - px, az + t * dz - pz);
}

const ELLIPSE_MAPS = new Set([1, 6, 11]);
const EPS = 1e-9;

function verifySpotSafety(q, origin, previous, spot) {
  const { map, size } = q;
  const { x: sx, z: sz } = size;
  assert.equal(typeof spot.x, 'number');
  assert.equal(typeof spot.z, 'number');
  assert.ok(Number.isFinite(spot.x) && Number.isFinite(spot.z), 'spot must be finite');

  const minDim = Math.min(sx, sz);
  const hardEdge = Math.min(2.0, minDim * 0.14);
  if (map === 3) {
    assert.ok(Math.abs(spot.x) <= sx * 0.78 + EPS, `map3 |x| exceeded 78% (${spot.x} vs ${sx * 0.78})`);
    assert.ok(Math.abs(spot.z) <= sz * 0.78 + EPS, `map3 |z| exceeded 78% (${spot.z} vs ${sz * 0.78})`);
    assert.ok(Math.hypot(spot.x / sx, spot.z / sz) <= 0.78 + EPS, 'map3 radial exceeded 78%');
  } else if (ELLIPSE_MAPS.has(map)) {
    const e = Math.hypot(spot.x / sx, spot.z / sz);
    assert.ok(e < 1, `ellipse map ${map} out of bounds: e=${e}`);
    assert.ok(sx - Math.abs(spot.x) >= hardEdge - EPS, 'ellipse x too close to outer box');
    assert.ok(sz - Math.abs(spot.z) >= hardEdge - EPS, 'ellipse z too close to outer box');
  } else {
    assert.ok(sx - Math.abs(spot.x) >= hardEdge - EPS, `rect map ${map} too close to x edge`);
    assert.ok(sz - Math.abs(spot.z) >= hardEdge - EPS, `rect map ${map} too close to z edge`);
  }

  const dOrigin = Math.hypot(spot.x - origin.x, spot.z - origin.z);
  assert.ok(dOrigin >= 6 - EPS, `too close to origin: ${dOrigin}`);
  if (previous) {
    const dPrev = Math.hypot(spot.x - previous.x, spot.z - previous.z);
    assert.ok(dPrev >= 6 - EPS, `too close to previous: ${dPrev}`);
  }
  for (const pit of q.pits) {
    const d = Math.hypot(spot.x - pit.x, spot.z - pit.z);
    assert.ok(d >= pit.r + 1.5 - EPS, `too close to pit: ${d} < ${pit.r + 1.5}`);
  }
  for (const haz of q.hazards) {
    const d = Math.hypot(spot.x - haz.x, spot.z - haz.z);
    assert.ok(d >= haz.r + 0.7 - EPS, `too close to hazard: ${d} < ${haz.r + 0.7}`);
  }
  for (const p of q.props) {
    if (p.life <= 0) continue;
    const pr = p.base ? 2.6 : p.mini ? 1.1 : 1.8;
    const d = Math.hypot(spot.x - p.x, spot.z - p.z);
    assert.ok(d >= pr + 0.5 - EPS, `too close to active prop: ${d} < ${pr + 0.5}`);
  }
  for (const m of q.mobs) {
    if (m.hp <= 0) continue;
    const d = Math.hypot(spot.x - m.x, spot.z - m.z);
    assert.ok(d >= 1.5 - EPS, `too close to living mob: ${d}`);
  }
}

// 1. crossed(): direct hits, high-speed sweeps (up to 55), teleport guard, dt clamping, edge cases
{
  const spot = deepFreeze({ x: 10, z: -4 });
  assert.equal(crossed(null, { x: 10.5, z: -4 }, spot, 1, 0.016), true, 'now in circle with null prev');
  assert.equal(
    crossed({ x: -100, z: 50 }, { x: 10, z: -3 }, spot, 1, 0.016),
    true,
    'teleport landing inside circle',
  );
  assert.equal(crossed({ x: 8, z: -4 }, { x: 8, z: -4 }, spot, 1, 0.016), false, 'stationary outside');
  assert.equal(crossed({ x: 10, z: -4 }, { x: 10, z: -4 }, spot, -0.5, 0.016), false, 'negative radius');
  assert.equal(crossed({ x: 10, z: -4 }, null, spot, 1, 0.016), false, 'null now');

  // Speed 55 across dt=0.12 (step=6.6 <= max(1.4, 8.4)) must not tunnel through tiny circle
  assert.equal(
    crossed({ x: 6.7, z: -4 }, { x: 13.3, z: -4 }, spot, 0.4, 0.12),
    true,
    'no tunneling at v=55, dt=0.12',
  );
  // Teleport > max(1.4, 70*dt) when now is outside must be ignored
  assert.equal(
    crossed({ x: 5.7, z: -4 }, { x: 14.3, z: -4 }, spot, 0.8, 0.12),
    false,
    'ignore 8.6 teleport at dt=0.12',
  );
  assert.equal(
    crossed({ x: 9.2, z: -4 }, { x: 10.8, z: -4 }, spot, 0.3, 0.016),
    false,
    'ignore 1.6 teleport at dt=0.016',
  );
  assert.equal(
    crossed({ x: 9.35, z: -4 }, { x: 10.65, z: -4 }, spot, 0.3, 0.016),
    true,
    'accept 1.3 sweep at dt=0.016',
  );
  assert.equal(
    crossed({ x: 9.2, z: -4 }, { x: 10.8, z: -4 }, spot, 0.3, 0),
    false,
    'dt=0 cap 1.4 rejects 1.6',
  );
  assert.equal(
    crossed({ x: 9.4, z: -4 }, { x: 10.6, z: -4 }, spot, 0.3, 0),
    true,
    'dt=0 cap 1.4 accepts 1.2',
  );
  assert.equal(
    crossed({ x: 5.0, z: -4 }, { x: 15.0, z: -4 }, spot, 1.0, 0.5),
    false,
    'dt clamped at 0.12 rejects 10.0',
  );
  // Collinear segment stopping short of circle must not trigger
  assert.equal(crossed({ x: 3, z: -4 }, { x: 8.5, z: -4 }, spot, 1.0, 0.12), false, 'collinear miss ahead');

  // Randomized sweep matrix across speeds 10..55 and dt 0.008..0.12
  const r = makeTestRng(777);
  for (let i = 0; i < 250; i++) {
    const dt = 0.008 + r() * 0.112;
    const speed = 10 + r() * 45;
    const step = speed * dt;
    const rad = 0.25 + r() * 1.8;
    const ang = r() * Math.PI * 2;
    const cx = (r() - 0.5) * 80,
      cz = (r() - 0.5) * 80;
    const ux = Math.cos(ang),
      uz = Math.sin(ang);
    const nx = -uz,
      nz = ux;
    const hitOffset = (r() * 2 - 1) * rad * 0.92;
    const prevHit = { x: cx - ux * step * 0.5 + nx * hitOffset, z: cz - uz * step * 0.5 + nz * hitOffset };
    const nowHit = { x: cx + ux * step * 0.5 + nx * hitOffset, z: cz + uz * step * 0.5 + nz * hitOffset };
    assert.equal(crossed(prevHit, nowHit, { x: cx, z: cz }, rad, dt), true, `missed valid sweep #${i}`);

    const missOffset = (r() < 0.5 ? -1 : 1) * (rad + 0.08 + r() * 2.0);
    const prevMiss = { x: cx - ux * step * 0.5 + nx * missOffset, z: cz - uz * step * 0.5 + nz * missOffset };
    const nowMiss = { x: cx + ux * step * 0.5 + nx * missOffset, z: cz + uz * step * 0.5 + nz * missOffset };
    assert.equal(crossed(prevMiss, nowMiss, { x: cx, z: cz }, rad, dt), false, `false hit on miss #${i}`);
  }
}

// 2. Determinism, immutability, dead-obstacle ignoring, forward preference, and soft direct-line avoidance
{
  const qOpen = deepFreeze({
    map: 0,
    size: { x: 60, z: 60 },
    props: [
      { x: 14, z: 0, life: 0, mini: false, base: true },
      { x: 12, z: 2, life: -3, mini: false, base: false },
    ],
    pits: [],
    hazards: [],
    mobs: [
      { x: 14, z: 0, hp: 0 },
      { x: 13, z: -2, hp: -5 },
    ],
  });
  const origin = deepFreeze({ x: 0, z: 0 });
  const prev = deepFreeze({ x: -15, z: 0 });

  const unique = new Set();
  for (let s = 0; s < 40; s++) {
    const a = routeCard(qOpen, origin, prev, s);
    const b = routeCard(qOpen, origin, prev, s);
    assert.ok(a !== null, 'open arena must place');
    assert.deepEqual(a, b, `determinism failed for seed ${s}`);
    const d = Math.hypot(a.x, a.z);
    assert.ok(d >= 10 && d <= 18, `expected 10..18 forward on open map, got ${d}`);
    assert.ok(a.x / d > 0.3, `expected forward heading, got dot=${a.x / d}`);
    unique.add(`${a.x.toFixed(2)},${a.z.toFixed(2)}`);
  }
  assert.ok(unique.size >= 25, 'different seeds should produce varied placements');
  assert.deepEqual(routeCard(qOpen, origin, prev, 'room-a'), routeCard(qOpen, origin, prev, 'room-a'));
  assert.equal(routeCard(null, origin, prev, 1), null);
  assert.equal(routeCard(qOpen, { x: NaN, z: 0 }, prev, 1), null);

  // Soft direct-line avoidance: pit directly ahead at (7, 0) should steer routes around it
  const qPitLine = deepFreeze({
    map: 2,
    size: { x: 50, z: 50 },
    props: [],
    pits: [{ x: 7, z: 0, r: 2.2 }],
    hazards: [],
    mobs: [],
  });
  let clearLines = 0;
  for (let s = 0; s < 30; s++) {
    const spot = routeCard(qPitLine, origin, prev, s + 100);
    assert.ok(spot !== null);
    verifySpotSafety(qPitLine, origin, prev, spot);
    if (segPointDist(0, 0, spot.x, spot.z, 7, 0) > 2.2) clearLines++;
  }
  assert.ok(clearLines >= 28, `expected direct-line pit avoidance (>=28/30), got ${clearLines}/30`);

  // Soft (non-blocking) line avoidance in a two-room divider layout when current room is packed
  const dividerProps = [-12, -8, -4, 0, 4, 8, 12].map((z) => ({
    x: 0,
    z,
    life: 5,
    mini: false,
    base: false,
  }));
  const qTwoRoom = deepFreeze({
    map: 0,
    size: { x: 30, z: 16 },
    props: dividerProps,
    pits: [
      { x: -10, z: -6, r: 6 },
      { x: -10, z: 6, r: 6 },
      { x: -22, z: -8, r: 5 },
      { x: -22, z: 8, r: 5 },
    ],
    hazards: [],
    mobs: [],
  });
  const roomOrigin = deepFreeze({ x: -18, z: 0 });
  const roomPrev = deepFreeze({ x: -25, z: 0 });
  const across = routeCard(qTwoRoom, roomOrigin, roomPrev, 42);
  assert.ok(
    across !== null && across.x > 2,
    'must fall through divider into open room when current room is packed',
  );
  verifySpotSafety(qTwoRoom, roomOrigin, roomPrev, across);

  // Impossible pit-flooded arena must return null (avoid pits even if crowded)
  const qAllPit = deepFreeze({
    map: 4,
    size: { x: 20, z: 20 },
    props: [],
    pits: [{ x: 0, z: 0, r: 35 }],
    hazards: [],
    mobs: [],
  });
  assert.equal(routeCard(qAllPit, origin, null, 7), null, 'fully pitted arena must return null');
}

// 3. 1,200 randomized synthetic scenes across all 12 map shapes (0..11) and sizes 14..120
{
  const rand = makeTestRng(20261230);
  const commonSizes = [
    [14, 14],
    [16, 14],
    [18, 22],
    [24, 24],
    [32, 20],
    [40, 40],
    [56, 36],
    [72, 72],
    [96, 54],
    [120, 80],
    [120, 120],
  ];
  const TOTAL = 1200;
  const perMapHits = new Array(12).fill(0);
  const perMapTotal = new Array(12).fill(0);
  let totalHits = 0;
  let midLargeTotal = 0,
    midLargeHits = 0;
  let fwdEligible = 0,
    fwdGood = 0;
  let sweepChecked = 0;

  const t0 = performance.now();
  for (let i = 0; i < TOTAL; i++) {
    const map = i % 12;
    perMapTotal[map]++;
    const [sx, sz] =
      i % 3 === 0
        ? [Math.round(14 + rand() * 106), Math.round(14 + rand() * 106)]
        : commonSizes[(i + Math.floor(rand() * commonSizes.length)) % commonSizes.length];

    const isSphere = map === 3;
    const isEllipse = ELLIPSE_MAPS.has(map);
    const lx = isSphere ? sx * 0.78 : sx - 2.5;
    const lz = isSphere ? sz * 0.78 : sz - 2.5;
    const sampleInside = (frac) => {
      if (isSphere || isEllipse) {
        const u = Math.sqrt(rand()) * frac,
          a = rand() * Math.PI * 2;
        return { x: Math.cos(a) * lx * u, z: Math.sin(a) * lz * u };
      }
      return { x: (rand() * 2 - 1) * lx * frac, z: (rand() * 2 - 1) * lz * frac };
    };

    const origin = sampleInside(0.72);
    let previous = null;
    if (rand() < 0.75) {
      const a = rand() * Math.PI * 2,
        d = 5 + rand() * Math.min(18, Math.min(lx, lz));
      previous = {
        x: Math.max(-lx * 0.9, Math.min(lx * 0.9, origin.x - Math.cos(a) * d)),
        z: Math.max(-lz * 0.9, Math.min(lz * 0.9, origin.z - Math.sin(a) * d)),
      };
    }

    const scale = Math.min(1, Math.min(sx, sz) / 48);
    const nPits = Math.floor(1 + rand() * (1 + 6 * scale));
    const nHaz = Math.floor(1 + rand() * (2 + 8 * scale));
    const nProps = Math.floor(2 + rand() * (3 + 12 * scale));
    const nMobs = Math.floor(1 + rand() * (2 + 8 * scale));

    const pits = Array.from({ length: nPits }, () => {
      const p = sampleInside(0.92);
      return { x: p.x, z: p.z, r: 1.0 + rand() * (1.0 + 2.2 * scale) };
    });
    const hazards = Array.from({ length: nHaz }, () => {
      const p = sampleInside(0.92);
      return { x: p.x, z: p.z, r: 0.9 + rand() * (1.0 + 2.0 * scale) };
    });
    const props = Array.from({ length: nProps }, () => {
      const p = sampleInside(0.92);
      return {
        x: p.x,
        z: p.z,
        life: rand() < 0.25 ? 0 : 1 + Math.floor(rand() * 5),
        mini: rand() < 0.35,
        base: rand() < 0.2,
      };
    });
    const mobs = Array.from({ length: nMobs }, () => {
      const p = sampleInside(0.92);
      return { x: p.x, z: p.z, hp: rand() < 0.25 ? 0 : 1 + Math.floor(rand() * 4) };
    });

    const q = { map, size: { x: sx, z: sz }, props, pits, hazards, mobs };
    const seed = i * 31 + 17;
    const res1 = routeCard(q, origin, previous, seed);
    const res2 = routeCard(q, origin, previous, seed);
    assert.deepEqual(res1, res2, `non-deterministic result on scene #${i}`);

    const isMidLarge = Math.min(sx, sz) >= 24;
    if (isMidLarge) midLargeTotal++;

    if (res1) {
      totalHits++;
      perMapHits[map]++;
      if (isMidLarge) midLargeHits++;
      verifySpotSafety(q, origin, previous, res1);

      // Check forward 10..18 preference when forward point lies comfortably inside bounds
      if (previous && isMidLarge) {
        const pd = Math.hypot(origin.x - previous.x, origin.z - previous.z);
        if (pd > 1) {
          const fx = (origin.x - previous.x) / pd,
            fz = (origin.z - previous.z) / pd;
          const tx = origin.x + fx * 14,
            tz = origin.z + fz * 14;
          const inRoom =
            isSphere || isEllipse
              ? Math.hypot(tx / lx, tz / lz) < 0.78
              : Math.abs(tx) < lx * 0.78 && Math.abs(tz) < lz * 0.78;
          if (inRoom) {
            fwdEligible++;
            const d = Math.hypot(res1.x - origin.x, res1.z - origin.z);
            const dot = ((res1.x - origin.x) * fx + (res1.z - origin.z) * fz) / d;
            if (d >= 9.5 && d <= 20 && dot > 0.15) fwdGood++;
          }
        }
      }

      // Integrated hit-sweep verification on placed spots
      if (sweepChecked < 200) {
        sweepChecked++;
        const dt = 0.016 + rand() * 0.104;
        const step = (20 + rand() * 35) * dt;
        const a = rand() * Math.PI * 2;
        const p0 = { x: res1.x - Math.cos(a) * step * 0.5, z: res1.z - Math.sin(a) * step * 0.5 };
        const p1 = { x: res1.x + Math.cos(a) * step * 0.5, z: res1.z + Math.sin(a) * step * 0.5 };
        assert.equal(crossed(p0, p1, res1, 1.2, dt), true, `placed spot sweep failed #${i}`);
        const tele = Math.max(1.4, 70 * dt) + 2.5;
        const t0p = { x: res1.x - Math.cos(a) * tele * 0.5, z: res1.z - Math.sin(a) * tele * 0.5 };
        const t1p = { x: res1.x + Math.cos(a) * tele * 0.5, z: res1.z + Math.sin(a) * tele * 0.5 };
        assert.equal(crossed(t0p, t1p, res1, 0.8, dt), false, `teleport sweep should be ignored #${i}`);
      }
    }
  }
  const elapsedMs = performance.now() - t0;

  assert.ok(totalHits / TOTAL >= 0.96, `overall placement rate too low: ${totalHits}/${TOTAL}`);
  assert.ok(midLargeHits / midLargeTotal >= 0.99, `mid/large rate too low: ${midLargeHits}/${midLargeTotal}`);
  for (let m = 0; m < 12; m++) {
    assert.ok(
      perMapHits[m] / perMapTotal[m] >= 0.9,
      `map ${m} rate too low: ${perMapHits[m]}/${perMapTotal[m]}`,
    );
  }
  assert.ok(fwdEligible >= 150, `insufficient forward-eligible samples: ${fwdEligible}`);
  assert.ok(fwdGood / fwdEligible >= 0.85, `forward 10..18 rate too low: ${fwdGood}/${fwdEligible}`);
  assert.ok(elapsedMs < 2000, `2400 calls took too long: ${elapsedMs.toFixed(1)}ms`);
}

console.log('All assertions passed.');
