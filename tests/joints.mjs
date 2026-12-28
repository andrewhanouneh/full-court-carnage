import * as T from 'three';
import assert from 'node:assert/strict';
import { ragdoll } from '../src/ragdoll.js';
const scene = new T.Scene(),
  parts = {};
let collisions = 0;
for (const [i, k] of 'torso head armL armR foreL foreR legL legR shinL shinR'.split(' ').entries()) {
  const mesh = (parts[k] = new T.Mesh(new T.BoxGeometry(0.2, 0.3, 0.2)));
  scene.add(mesh);
  mesh.position.set(62 + (i < 2 ? 0 : i % 2 ? 0.25 : -0.25), i === 1 ? 6 : 5.5 - Math.floor(i / 2) * 0.35, 0);
}
const body = ragdoll(scene, parts, new T.Vector3(12, 2, 0), 19, {
  floor: () => 2,
  terrain: {
    plan: {
      confine(p, v, r) {
        if (p.x > 65 - r) {
          p.x = 65 - r;
          collisions++;
          return true;
        }
        return false;
      },
    },
  },
});
for (let i = 0; i < 60; i++) {
  body.step(1 / 60);
  for (const mesh of Object.values(parts)) {
    const p = mesh.position;
    assert.ok(
      p.x > 55 && p.x <= 65.1 && p.y >= 1.95 && Number.isFinite(p.z) && Number.isFinite(mesh.quaternion.w),
      p.toArray().toString(),
    );
  }
}
assert.ok(collisions);
body.dispose();
console.log('10 limbs, elevated city floor and boundary passed');
