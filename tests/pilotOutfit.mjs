// outfit.test.js — Synthetic node:assert verification with mock 3D scene graph
import assert from 'node:assert/strict';
import { outfit } from '../src/pilotOutfit.js';

function createScene() {
  const nodes = [];
  const meshes = [];
  let groups = 0;

  const makeNode = (parent, kind, x, y, z, sx, sy, sz, extra = {}) => {
    const node = {
      kind,
      parent,
      children: [],
      position: { x, y, z },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: sx, y: sy, z: sz },
      visible: true,
      ...extra,
    };
    if (parent) parent.children.push(node);
    nodes.push(node);
    return node;
  };

  const head = makeNode(null, 'root', 0, 0, 0, 1, 1, 1, { name: 'head' });
  const body = makeNode(null, 'root', 0, 0, 0, 1, 1, 1, { name: 'body' });

  const G = (parent, x = 0, y = 0, z = 0) => {
    assert.ok(parent, 'G requires parent');
    for (const v of [x, y, z]) assert.ok(Number.isFinite(v), 'G coords must be finite');
    groups += 1;
    return makeNode(parent, 'group', x, y, z, 1, 1, 1);
  };

  const B = (parent, colorCSS, x, y, z, w, h, d, form = 0) => {
    assert.ok(parent, 'B requires parent');
    assert.equal(typeof colorCSS, 'string');
    assert.ok(colorCSS.length > 0, 'colorCSS must be non-empty');
    assert.ok(Number.isInteger(form) && form >= 0 && form <= 3, `invalid form: ${form}`);
    for (const v of [x, y, z, w, h, d]) assert.ok(Number.isFinite(v), 'B args must be finite');
    assert.ok(w > 0 && h > 0 && d > 0, 'B diameters must be positive');
    const mesh = makeNode(parent, 'mesh', x, y, z, w, h, d, { colorCSS, form });
    meshes.push(mesh);
    return mesh;
  };

  const snapshot = () =>
    nodes.map((n) => ({
      p: [n.position.x, n.position.y, n.position.z],
      r: [n.rotation.x, n.rotation.y, n.rotation.z],
      s: [n.scale.x, n.scale.y, n.scale.z],
      v: n.visible,
    }));

  return {
    head,
    body,
    G,
    B,
    nodes,
    meshes,
    counts: () => ({ groups, meshes: meshes.length }),
    snapshot,
  };
}

function rotXYZ([x, y, z], r) {
  let c = Math.cos(r.z),
    s = Math.sin(r.z);
  [x, y] = [x * c - y * s, x * s + y * c];
  c = Math.cos(r.y);
  s = Math.sin(r.y);
  [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(r.x);
  s = Math.sin(r.x);
  [y, z] = [y * c - z * s, y * s + z * c];
  return [x, y, z];
}

function toAncestor(node, root, point) {
  let v = point;
  for (let cur = node; cur && cur !== root; cur = cur.parent) {
    v = [v[0] * cur.scale.x, v[1] * cur.scale.y, v[2] * cur.scale.z];
    v = rotXYZ(v, cur.rotation);
    v = [v[0] + cur.position.x, v[1] + cur.position.y, v[2] + cur.position.z];
  }
  return v;
}

function rootOf(node) {
  let cur = node;
  while (cur.parent) cur = cur.parent;
  return cur;
}

const CORNERS = [-0.5, 0.5].flatMap((x) => [-0.5, 0.5].flatMap((y) => [-0.5, 0.5].map((z) => [x, y, z])));

const TIMESTAMPS = [0, 0.13, 0.5, 1.37, 4.2, 12.5, 60];
const SPEEDS = [0, 6, 15, 22];
const CHEERS = [0, 0.5, 1];

const signatures = new Set();

for (let id = 0; id < 8; id += 1) {
  const scene = createScene();
  const tick = outfit(scene.G, scene.B, scene.head, scene.body, id);
  assert.equal(typeof tick, 'function', `id ${id} must return tick function`);

  const baseCounts = scene.counts();
  assert.ok(
    baseCounts.meshes >= 1 && baseCounts.meshes <= 13,
    `id ${id} mesh count ${baseCounts.meshes} exceeds 13`,
  );

  const headMeshes = scene.meshes.filter((m) => rootOf(m) === scene.head);
  const bodyMeshes = scene.meshes.filter((m) => rootOf(m) === scene.body);
  assert.ok(headMeshes.length > 0 && bodyMeshes.length > 0, `id ${id} should dress both head and body`);

  const restPose = scene.snapshot();

  // Verify finite geometry, zero per-tick creation, bounds, and face clearance across sweeps
  for (const t of TIMESTAMPS) {
    for (const speed of SPEEDS) {
      for (const cheer of CHEERS) {
        tick(t, speed, cheer, false);
        assert.deepEqual(scene.counts(), baseCounts, `id ${id} created geometry during tick`);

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
          ]) {
            assert.ok(Number.isFinite(v), `id ${id} non-finite transform at t=${t}`);
          }
          assert.ok(n.scale.x > 0 && n.scale.y > 0 && n.scale.z > 0, `id ${id} non-positive scale`);
          assert.equal(typeof n.visible, 'boolean');
        }

        for (const m of headMeshes) {
          for (const corner of CORNERS) {
            const [x, y, z] = toAncestor(m, scene.head, corner);
            assert.ok(Math.abs(x) <= 1.0, `id ${id} headgear |x|=${Math.abs(x).toFixed(3)} > 1 at t=${t}`);
            assert.ok(y < 1.42, `id ${id} headgear y=${y.toFixed(3)} >= 1.42 at t=${t}`);
            const blocksFace = z > 0.42 && y < 0.42 && Math.abs(x) < 0.45;
            assert.ok(
              !blocksFace,
              `id ${id} obscures front face at (${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)})`,
            );
          }
        }
      }
    }
  }

  // Verify animated motion actually occurs when still=false
  tick(0.73, 18, 0.9, false);
  const movedPose = scene.snapshot();
  let maxDelta = 0;
  for (let i = 0; i < restPose.length; i += 1) {
    for (let k = 0; k < 3; k += 1) {
      maxDelta = Math.max(
        maxDelta,
        Math.abs(movedPose[i].p[k] - restPose[i].p[k]),
        Math.abs(movedPose[i].r[k] - restPose[i].r[k]),
        Math.abs(movedPose[i].s[k] - restPose[i].s[k]),
      );
    }
  }
  assert.ok(maxDelta > 0.05, `id ${id} lacks observable motion (maxDelta=${maxDelta})`);

  // Verify reduced motion stability (still=true resets and remains invariant across all inputs)
  tick(0, 0, 0, true);
  assert.deepEqual(scene.snapshot(), restPose, `id ${id} still=true did not restore static rest pose`);
  for (const [t, speed, cheer] of [
    [0.5, 0, 0],
    [4.2, 22, 1],
    [999, 14, 0.7],
  ]) {
    tick(t, speed, cheer, true);
    assert.deepEqual(scene.snapshot(), restPose, `id ${id} drifted under still=true at t=${t}`);
    assert.deepEqual(scene.counts(), baseCounts, `id ${id} allocated under still=true`);
  }

  // Verify determinism (no randomness)
  const clone = createScene();
  const cloneTick = outfit(clone.G, clone.B, clone.head, clone.body, id);
  tick(2.4, 14, 0.6, false);
  cloneTick(2.4, 14, 0.6, false);
  assert.deepEqual(clone.snapshot(), scene.snapshot(), `id ${id} is non-deterministic`);

  // Record silhouette signature to verify all 8 pilots are distinct
  const sig = JSON.stringify(
    scene.meshes.map((m) => [rootOf(m).name, m.form, m.colorCSS, m.scale.x, m.scale.y, m.scale.z]),
  );
  signatures.add(sig);
}

assert.equal(signatures.size, 8, 'all 8 pilot costumes must have distinct silhouettes');
console.log('All 8 pilot costume assertions passed.');
