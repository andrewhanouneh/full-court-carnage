import assert from 'node:assert/strict';
import { midway } from '../src/midway.js';

const NODE_KEYS = new Set(['position', 'rotation', 'scale', 'visible']);
const VEC_KEYS = new Set(['x', 'y', 'z']);
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function createScene() {
  const byHandle = new WeakMap();
  const nodes = [];
  const boxes = [];
  let locked = false;

  const guardVec = (vec) =>
    new Proxy(vec, {
      get(t, k) {
        assert.ok(VEC_KEYS.has(k), `Disallowed vector read: ${String(k)}`);
        return t[k];
      },
      set(t, k, v) {
        assert.ok(VEC_KEYS.has(k), `Disallowed vector write: ${String(k)}`);
        assert.equal(typeof v, 'number', `Non-number vector write: ${String(k)}`);
        t[k] = v;
        return true;
      },
    });

  const makeNode = (parentHandle, x, y, z, meta) => {
    const parent = parentHandle === null ? null : byHandle.get(parentHandle);
    assert.ok(parentHandle === null || parent, 'Unknown parent passed to G/B');
    const pos = { x, y, z };
    const rot = { x: 0, y: 0, z: 0 };
    const scale = { x: 1, y: 1, z: 1 };
    const pProxy = guardVec(pos);
    const rProxy = guardVec(rot);
    const sProxy = guardVec(scale);
    const raw = { position: pProxy, rotation: rProxy, scale: sProxy, visible: true };
    const handle = new Proxy(raw, {
      get(t, k) {
        assert.ok(NODE_KEYS.has(k), `Disallowed node read: ${String(k)}`);
        return t[k];
      },
      set(t, k, v) {
        assert.equal(k, 'visible', `Disallowed node write: ${String(k)}`);
        assert.equal(typeof v, 'boolean');
        t.visible = v;
        return true;
      },
    });
    const rec = { parent, pos, rot, scale, raw, handle, pProxy, rProxy, sProxy, ...meta };
    byHandle.set(handle, rec);
    nodes.push(rec);
    return rec;
  };

  const root = makeNode(null, 0, 0, 0, { kind: 'root' }).handle;

  const G = (parent, x = 0, y = 0, z = 0) => {
    assert.ok(!locked, 'G called during update tick (allocation/mutation forbidden)');
    for (const v of [x, y, z]) assert.ok(Number.isFinite(v), 'Non-finite G position');
    return makeNode(parent, x, y, z, { kind: 'group' }).handle;
  };

  const B = (parent, color, x, y, z, w, h, d, shape = 0) => {
    assert.ok(!locked, 'B called during update tick (allocation/mutation forbidden)');
    assert.match(color, HEX_COLOR, `Invalid color: ${color}`);
    assert.ok([0, 1, 2, 3].includes(shape), `Invalid shape: ${shape}`);
    for (const v of [x, y, z, w, h, d]) assert.ok(Number.isFinite(v), 'Non-finite B arg');
    assert.ok(w > 0 && h > 0 && d > 0, 'B dimensions must be positive');
    if (shape === 2) assert.ok(w === h && h === d, `Hoop must have w===h===d, got ${w},${h},${d}`);
    const rec = makeNode(parent, x, y, z, { kind: 'box', color: color.toLowerCase(), w, h, d, shape });
    boxes.push(rec);
    return rec.handle;
  };

  const toWorld = (rec, x, y, z) => {
    let cur = rec;
    while (cur) {
      x *= cur.scale.x;
      y *= cur.scale.y;
      z *= cur.scale.z;
      const cx = Math.cos(cur.rot.x),
        sx = Math.sin(cur.rot.x);
      const y1 = y * cx - z * sx,
        z1 = y * sx + z * cx;
      const cy = Math.cos(cur.rot.y),
        sy = Math.sin(cur.rot.y);
      const x2 = x * cy + z1 * sy,
        z2 = -x * sy + z1 * cy;
      const cz = Math.cos(cur.rot.z),
        sz = Math.sin(cur.rot.z);
      x = x2 * cz - y1 * sz + cur.pos.x;
      y = x2 * sz + y1 * cz + cur.pos.y;
      z = z2 + cur.pos.z;
      cur = cur.parent;
    }
    return [x, y, z];
  };

  const worldBounds = () => {
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;
    for (const b of boxes) {
      let vis = true;
      for (let c = b; c; c = c.parent) if (!c.raw.visible) vis = false;
      if (!vis) continue;
      const hx = b.w / 2,
        hy = b.h / 2,
        hz = b.shape === 2 ? b.d * 0.12 : b.d / 2;
      for (const sx of [-hx, hx]) {
        for (const sy of [-hy, hy]) {
          for (const sz of [-hz, hz]) {
            const [wx, wy, wz] = toWorld(b, sx, sy, sz);
            if (wx < minX) minX = wx;
            if (wx > maxX) maxX = wx;
            if (wy < minY) minY = wy;
            if (wy > maxY) maxY = wy;
            if (wz < minZ) minZ = wz;
            if (wz > maxZ) maxZ = wz;
          }
        }
      }
    }
    return {
      minX,
      maxX,
      minY,
      maxY,
      minZ,
      maxZ,
      w: maxX - minX,
      h: maxY - minY,
      d: maxZ - minZ,
      centerY: (minY + maxY) / 2,
    };
  };

  const snapshot = () =>
    nodes.map((n) => [
      n.pos.x,
      n.pos.y,
      n.pos.z,
      n.rot.x,
      n.rot.y,
      n.rot.z,
      n.scale.x,
      n.scale.y,
      n.scale.z,
      n.raw.visible ? 1 : 0,
    ]);

  const assertFiniteAndUnreplaced = () => {
    for (const n of nodes) {
      assert.equal(n.raw.position, n.pProxy);
      assert.equal(n.raw.rotation, n.rProxy);
      assert.equal(n.raw.scale, n.sProxy);
      for (const v of [
        n.pos.x,
        n.pos.y,
        n.pos.z,
        n.rot.x,
        n.rot.y,
        n.rot.z,
        n.scale.x,
        n.scale.y,
        n.scale.z,
      ]) {
        assert.ok(Number.isFinite(v), 'Non-finite transform value');
      }
    }
  };

  return {
    root,
    G,
    B,
    nodes,
    boxes,
    lock: () => {
      locked = true;
    },
    worldBounds,
    snapshot,
    assertFiniteAndUnreplaced,
  };
}

const maxSnapDiff = (a, b) => {
  let max = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < a[i].length; j++) {
      const d = Math.abs(a[i][j] - b[i][j]);
      if (d > max) max = d;
    }
  }
  return max;
};

const variants = [];

for (let kind = 0; kind < 6; kind++) {
  const scene = createScene();
  const update = midway(scene.G, scene.B, scene.root, kind);
  assert.equal(typeof update, 'function', `kind ${kind} must return update()`);
  scene.lock();

  // 1. Object count limit (< 22 B objects) and no tick-time constructor syntax
  assert.ok(
    scene.boxes.length >= 8 && scene.boxes.length < 22,
    `kind ${kind} B count ${scene.boxes.length} out of range`,
  );
  assert.ok(!/\bnew\b|\[/.test(update.toString()), `kind ${kind} update should not allocate objects/arrays`);

  // 2. Rest silhouette & dominant color capture
  update(0, 0, false, true);
  scene.assertFiniteAndUnreplaced();
  const restBounds = scene.worldBounds();
  assert.ok(
    restBounds.centerY >= 2.15 && restBounds.centerY <= 2.65,
    `kind ${kind} rest centerY ${restBounds.centerY} off 2.4m`,
  );

  let heroBox = scene.boxes[0];
  let heroVol = 0;
  const palette = new Set();
  for (const b of scene.boxes) {
    palette.add(b.color);
    const vol = b.w * b.h * (b.shape === 2 ? b.d * 0.24 : b.d);
    if (vol > heroVol) {
      heroVol = vol;
      heroBox = b;
    }
  }
  assert.ok(palette.size >= 5, `kind ${kind} needs layered colors (>=5), got ${palette.size}`);
  variants.push({ kind, heroColor: heroBox.color, palette, restBounds });

  // 3. Bounds & finite fields across animation sweep
  for (const still of [false, true]) {
    for (const active of [false, true]) {
      for (const ratio of [0, 0.5, 1]) {
        for (const sec of [0, 0.35, 1.1, 2.7, 6.2]) {
          update(sec, ratio, active, still);
          scene.assertFiniteAndUnreplaced();
          const b = scene.worldBounds();
          assert.ok(b.minY >= 1.05, `kind ${kind} bottom ${b.minY} < 1.05`);
          assert.ok(b.w <= 3.4, `kind ${kind} width ${b.w} > 3.4`);
          assert.ok(b.h <= 3.0, `kind ${kind} height ${b.h} > 3.0`);
          assert.ok(b.d <= 2.4, `kind ${kind} depth ${b.d} > 2.4`);
        }
      }
    }
  }

  // 4. Still mode freezes time completely (no ambient motion across seconds)
  for (const active of [false, true]) {
    for (const ratio of [0, 0.7]) {
      update(0, ratio, active, true);
      const s0 = scene.snapshot();
      for (const sec of [0.4, 3.14, 42.5, 999.9]) {
        update(sec, ratio, active, true);
        assert.deepEqual(scene.snapshot(), s0, `kind ${kind} moved in still=true`);
      }
    }
  }

  // 5. Absolute frame independence (no hidden history)
  update(1.75, 0.6, true, false);
  const targetSnap = scene.snapshot();
  update(99.9, 1, false, false);
  update(-42, 0, true, true);
  update(0.01, 0.2, false, false);
  update(NaN, Infinity, true, false);
  update(1.75, 0.6, true, false);
  assert.deepEqual(scene.snapshot(), targetSnap, `kind ${kind} depended on prior frames`);

  // 6. Changing animations: ambient time, ratio progress, and active state
  update(0, 0, false, false);
  const t0 = scene.snapshot();
  update(0.4, 0, false, false);
  const t1 = scene.snapshot();
  update(1.1, 0, false, false);
  const t2 = scene.snapshot();
  assert.ok(Math.max(maxSnapDiff(t0, t1), maxSnapDiff(t0, t2)) > 0.05, `kind ${kind} lacks ambient motion`);

  update(0, 0, false, true);
  const r0 = scene.snapshot();
  update(0, 1, false, true);
  const r1 = scene.snapshot();
  assert.ok(maxSnapDiff(r0, r1) > 0.05, `kind ${kind} does not respond to ratio`);

  update(0.55, 0.4, false, false);
  const a0 = scene.snapshot();
  update(0.55, 0.4, true, false);
  const a1 = scene.snapshot();
  assert.ok(maxSnapDiff(a0, a1) > 0.05, `kind ${kind} does not respond to active`);

  // 7. Edge inputs remain finite & zero allocations under sustained ticks
  for (const [sec, r] of [
    [NaN, NaN],
    [Infinity, -5],
    [-Infinity, 99],
  ]) {
    update(sec, r, true, false);
    scene.assertFiniteAndUnreplaced();
  }
  const nodeCountBefore = scene.nodes.length;
  for (let i = 0; i < 5000; i++) update(i * 0.016, (i % 100) / 100, (i & 1) === 1, false);
  assert.equal(scene.nodes.length, nodeCountBefore);
  scene.assertFiniteAndUnreplaced();
}

// 8. All 6 variants have distinct primary colors and distinct 3D silhouettes
const heroColors = new Set(variants.map((v) => v.heroColor));
assert.equal(heroColors.size, 6, `Expected 6 distinct hero colors, got ${[...heroColors]}`);

for (let i = 0; i < 6; i++) {
  for (let j = i + 1; j < 6; j++) {
    const a = variants[i].restBounds,
      b = variants[j].restBounds;
    const shapeDist = Math.abs(a.w - b.w) + Math.abs(a.h - b.h) + Math.abs(a.d - b.d);
    assert.ok(shapeDist > 0.3, `Kinds ${i} & ${j} silhouettes too similar (L1=${shapeDist.toFixed(3)})`);
  }
}

// 9. Out-of-range kinds wrap cleanly without throwing
for (const k of [-1, 6, 13, NaN]) {
  const s = createScene();
  const u = midway(s.G, s.B, s.root, k);
  s.lock();
  u(0.5, 0.5, true, false);
  s.assertFiniteAndUnreplaced();
}
