import assert from 'node:assert/strict';
import { mailArt } from '../src/mailArt.js';

const HEX = /^#[0-9a-fA-F]{6}$/;

function createScene() {
  const nodes = [];
  const meshes = [];
  const meta = new Map();
  let gCalls = 0,
    bCalls = 0;

  const makeNode = (parent, x, y, z) => {
    const node = Object.seal({
      position: Object.seal({ x, y, z }),
      rotation: Object.seal({ x: 0, y: 0, z: 0 }),
      scale: Object.seal({ x: 1, y: 1, z: 1 }),
      visible: true,
    });
    nodes.push(node);
    meta.set(node, { parent, isMesh: false });
    return node;
  };

  const root = makeNode(null, 0, 0, 0);

  const G = (parent, x = 0, y = 0, z = 0) => {
    gCalls++;
    assert.ok(meta.has(parent), 'G parent must be a valid scene node');
    assert.ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z), 'G coords finite');
    return makeNode(parent, x, y, z);
  };

  const B = (parent, color, x, y, z, w, h, d, shape = 0) => {
    bCalls++;
    assert.ok(meta.has(parent), 'B parent must be a valid scene node');
    assert.match(color, HEX, `Invalid hex color: ${color}`);
    for (const v of [x, y, z, w, h, d]) assert.ok(Number.isFinite(v), 'B numeric args finite');
    assert.ok(w > 0 && h > 0 && d > 0, `Dimensions must be positive: ${w},${h},${d}`);
    assert.ok([0, 1, 2, 3].includes(shape), `Invalid shape: ${shape}`);
    if (shape === 2) assert.ok(w === h && h === d, 'Hoop shape must use w === h === d');
    const node = makeNode(parent, x, y, z);
    meta.set(node, { parent, isMesh: true, color, w, h, d, shape });
    meshes.push(node);
    return node;
  };

  const snapshot = () =>
    nodes.map((n) => [
      n.position.x,
      n.position.y,
      n.position.z,
      n.rotation.x,
      n.rotation.y,
      n.rotation.z,
      n.scale.x,
      n.scale.y,
      n.scale.z,
      n.visible,
    ]);

  const refs = () => nodes.map((n) => [n, n.position, n.rotation, n.scale]);

  const toWorld = (node, lx, ly, lz) => {
    let x = lx,
      y = ly,
      z = lz,
      cur = node;
    while (cur) {
      x *= cur.scale.x;
      y *= cur.scale.y;
      z *= cur.scale.z;
      const rx = cur.rotation.x,
        ry = cur.rotation.y,
        rz = cur.rotation.z;
      if (rx) {
        const c = Math.cos(rx),
          s = Math.sin(rx),
          ny = y * c - z * s;
        z = y * s + z * c;
        y = ny;
      }
      if (ry) {
        const c = Math.cos(ry),
          s = Math.sin(ry),
          nx = x * c + z * s;
        z = -x * s + z * c;
        x = nx;
      }
      if (rz) {
        const c = Math.cos(rz),
          s = Math.sin(rz),
          nx = x * c - y * s;
        y = x * s + y * c;
        x = nx;
      }
      x += cur.position.x;
      y += cur.position.y;
      z += cur.position.z;
      cur = meta.get(cur).parent;
    }
    return [x, y, z];
  };

  const isVisible = (node) => {
    for (let cur = node; cur; cur = meta.get(cur).parent) if (!cur.visible) return false;
    return true;
  };

  return {
    root,
    G,
    B,
    nodes,
    meshes,
    meta,
    snapshot,
    refs,
    toWorld,
    isVisible,
    counts: () => ({ gCalls, bCalls }),
  };
}

function diffNorm(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < 9; j++) sum += Math.abs(a[i][j] - b[i][j]);
    if (a[i][9] !== b[i][9]) sum += 1;
  }
  return sum;
}

function assertNoCoplanarBoxes(scene, label) {
  const eps = 1e-4;
  const byParent = new Map();
  for (const m of scene.meshes) {
    const info = scene.meta.get(m);
    if (info.shape !== 0) continue;
    if (m.rotation.x || m.rotation.y || m.rotation.z) continue;
    if (!byParent.has(info.parent)) byParent.set(info.parent, []);
    byParent.get(info.parent).push({ m, info });
  }
  const box = ({ m, info }) => [
    [m.position.x - info.w / 2, m.position.x + info.w / 2],
    [m.position.y - info.h / 2, m.position.y + info.h / 2],
    [m.position.z - info.d / 2, m.position.z + info.d / 2],
  ];
  const overlap = (u, v) => u[0] < v[1] - eps && v[0] < u[1] - eps;
  for (const list of byParent.values()) {
    for (let i = 0; i < list.length; i++) {
      const a = box(list[i]);
      for (let j = i + 1; j < list.length; j++) {
        const b = box(list[j]);
        for (let ax = 0; ax < 3; ax++) {
          const o1 = (ax + 1) % 3,
            o2 = (ax + 2) % 3;
          if (!overlap(a[o1], b[o1]) || !overlap(a[o2], b[o2])) continue;
          const shared =
            Math.abs(a[ax][0] - b[ax][0]) < eps ||
            Math.abs(a[ax][1] - b[ax][1]) < eps ||
            Math.abs(a[ax][0] - b[ax][1]) < eps ||
            Math.abs(a[ax][1] - b[ax][0]) < eps;
          assert.equal(shared, false, `${label}: coplanar box pair on axis ${ax} (indices ${i},${j})`);
        }
      }
    }
  }
}

for (const kind of [0, 1, 2]) {
  const scene = createScene();
  const update = mailArt(scene.G, scene.B, scene.root, kind);
  assert.equal(typeof update, 'function', `kind ${kind}: must return update function`);

  const initCounts = scene.counts();
  assert.ok(
    initCounts.bCalls >= 15 && initCounts.bCalls < 38,
    `kind ${kind}: mesh count ${initCounts.bCalls} out of [15, 37]`,
  );
  const initRefs = scene.refs();

  // Back & front readability: distinct primitives placed on both +Z and -Z faces
  const zCenters = scene.meshes.map((m) => scene.toWorld(m, 0, 0, 0)[2]);
  assert.ok(
    zCenters.some((z) => z > 0.3),
    `kind ${kind}: needs front (+Z) readability`,
  );
  assert.ok(
    zCenters.some((z) => z < -0.3),
    `kind ${kind}: needs back (-Z) readability`,
  );

  // Coplanar check at neutral construction pose
  assertNoCoplanarBoxes(scene, `kind ${kind}`);

  // Bounds, positive scales, and finite transforms across dense (t, progress, reduced) samples
  for (const reduced of [false, true]) {
    for (const p of [0, 0.25, 0.55, 0.69, 0.82, 0.92, 1]) {
      for (const t of [0, 0.35, 1.15, 2.75, 8.4]) {
        update(t, p, reduced);
        for (const n of scene.nodes) {
          for (const v of [
            n.position.x,
            n.position.y,
            n.position.z,
            n.rotation.x,
            n.rotation.y,
            n.rotation.z,
            n.scale.x,
            n.scale.y,
            n.scale.z,
          ])
            assert.ok(Number.isFinite(v), `kind ${kind}: non-finite transform`);
          assert.ok(n.scale.x > 0 && n.scale.y > 0 && n.scale.z > 0, `kind ${kind}: non-positive scale`);
        }
        for (const m of scene.meshes) {
          if (!scene.isVisible(m)) continue;
          const { w, h, d } = scene.meta.get(m);
          for (const sx of [-0.5, 0.5])
            for (const sy of [-0.5, 0.5])
              for (const sz of [-0.5, 0.5]) {
                const [wx, wy, wz] = scene.toWorld(m, sx * w, sy * h, sz * d);
                const r = Math.hypot(wx, wz);
                assert.ok(
                  r <= 1.35 + 1e-6,
                  `kind ${kind} (t=${t},p=${p},r=${reduced}): radius ${r.toFixed(3)} > 1.35`,
                );
                assert.ok(
                  wy >= -1e-6 && wy <= 3.6 + 1e-6,
                  `kind ${kind} (t=${t},p=${p},r=${reduced}): height ${wy.toFixed(3)} out of [0, 3.6]`,
                );
              }
        }
      }
    }
  }

  // Time-based motion when reduced = false
  update(0.2, 0.35, false);
  const sT1 = scene.snapshot();
  update(0.95, 0.35, false);
  const sT2 = scene.snapshot();
  assert.ok(diffNorm(sT1, sT2) > 0.15, `kind ${kind}: must animate over time`);

  // Progress-based motion
  update(0.4, 0, true);
  const sP0 = scene.snapshot();
  update(0.4, 1, true);
  const sP1 = scene.snapshot();
  assert.ok(diffNorm(sP0, sP1) > 0.25, `kind ${kind}: must respond to progress`);

  // Still-motion mode (reduced = true removes all time-based movement)
  update(0, 0.6, true);
  const redRef = scene.snapshot();
  for (const t of [0.17, 1.4, 5.9, 42.3, -3.5]) {
    update(t, 0.6, true);
    assert.deepEqual(scene.snapshot(), redRef, `kind ${kind}: reduced mode drifted at t=${t}`);
  }

  // Progress clamping
  update(1.3, 0, false);
  const clampLo = scene.snapshot();
  update(1.3, -9.5, false);
  assert.deepEqual(scene.snapshot(), clampLo, `kind ${kind}: negative progress must clamp to 0`);
  update(1.3, Number.NaN, false);
  assert.deepEqual(scene.snapshot(), clampLo, `kind ${kind}: NaN progress must clamp to 0`);

  update(1.3, 1, false);
  const clampHi = scene.snapshot();
  update(1.3, 4.2, false);
  assert.deepEqual(scene.snapshot(), clampHi, `kind ${kind}: >1 progress must clamp to 1`);

  // Idempotence and non-cumulative restoration after scrambled updates
  update(1.7, 0.45, false);
  const idemp1 = scene.snapshot();
  update(1.7, 0.45, false);
  assert.deepEqual(scene.snapshot(), idemp1, `kind ${kind}: repeated identical call must match`);
  update(99.1, 1, false);
  update(0.05, 0.85, true);
  update(1.7, 0.45, false);
  assert.deepEqual(scene.snapshot(), idemp1, `kind ${kind}: state must not accumulate across calls`);

  // No new scene objects or replaced transform vectors during update
  assert.deepEqual(scene.counts(), initCounts, `kind ${kind}: update must not call G or B`);
  const postRefs = scene.refs();
  assert.equal(postRefs.length, initRefs.length);
  for (let i = 0; i < initRefs.length; i++) {
    for (let j = 0; j < 4; j++)
      assert.strictEqual(postRefs[i][j], initRefs[i][j], `kind ${kind}: vector/node replaced`);
  }
}

// Kind-specific expressive behavior checks
{
  // Kind 0: turquoise parcel hovers vertically over time
  const s = createScene();
  const u = mailArt(s.G, s.B, s.root, 0);
  const ys = [0, 0.5, 1.0, 1.5].map((t) => {
    u(t, 0.2, false);
    return s.nodes[1].position.y;
  });
  assert.ok(Math.max(...ys) - Math.min(...ys) > 0.2, 'kind 0: parcel should visibly hover up and down');

  // Kind 1: horizontal basketball hoop rim + mailbox height > 2.8m
  const s1 = createScene();
  const u1 = mailArt(s1.G, s1.B, s1.root, 1);
  u1(0, 0.5, true);
  const hoops = s1.meshes.filter((m) => s1.meta.get(m).shape === 2);
  assert.ok(hoops.length >= 1, 'kind 1: must include hoop rim torus');
  assert.ok(
    hoops.some((h) => Math.abs(h.rotation.x - Math.PI / 2) < 1e-6),
    'kind 1: hoop rim must be horizontal',
  );
  const maxY = Math.max(...s1.meshes.map((m) => s1.toWorld(m, 0, s1.meta.get(m).h / 2, 0)[1]));
  assert.ok(maxY > 2.8 && maxY <= 3.6, `kind 1: tall mailbox expected >2.8m, got ${maxY.toFixed(2)}m`);

  // Kind 2: near-impact lunge stretch followed by exaggerated impact squash & shock ring
  const s2 = createScene();
  const u2 = mailArt(s2.G, s2.B, s2.root, 2);
  const glove = s2.nodes[2];
  const shock = s2.meshes.find((m) => s2.meta.get(m).shape === 2 && s2.meta.get(m).parent === s2.nodes[1]);
  assert.ok(shock, 'kind 2: expected impact shock ring');
  u2(0, 0.2, true);
  assert.equal(shock.visible, false, 'kind 2: shock ring hidden before impact');
  u2(0, 0.69, true);
  assert.ok(glove.scale.y > 1.15 && glove.scale.x < 0.95, 'kind 2: expected near-impact vertical stretch');
  u2(0, 1.0, true);
  assert.ok(glove.scale.y < 0.6 && glove.scale.x > 1.25, 'kind 2: expected exaggerated impact squash');
  assert.equal(shock.visible, true, 'kind 2: shock ring visible on impact');
}
