import * as T from 'three';
import { sculpt } from './sculpt.js';
const ray = new T.Raycaster();
const palette = [0x60fff4, 0xf48ad6, 0xff731d, 0xffc020, 0xff405a, 0xaaff27, 0x42e589, 0x26acff, 0xd291ff];
export function attach(c, i) {
  const rig = sculpt(i),
    { root, head } = rig,
    parent = c.c.root;
  const original = parent.children.slice();
  for (const o of original) o.visible = false;
  parent.add(root);
  const meshes = [],
    materials = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    meshes.push(o);
    o.castShadow = o.receiveShadow = true;
    materials.set(o.material, o.material.emissive.clone());
  });
  const ring = new T.Mesh(
    new T.RingGeometry(0.86, 0.92, 64, 1, 0, Math.PI * 1.84),
    new T.MeshBasicMaterial({ color: palette[i], side: T.DoubleSide, transparent: true, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.028;
  parent.add(ring);
  const scratch = new T.Vector3();
  let disposed = false;
  c.hero = {
    ...rig,
    hit(o, d) {
      root.updateWorldMatrix(true, true);
      ray.set(o, d);
      const first = ray.intersectObjects(meshes, false)[0];
      if (!first) return null;
      const distance = head.getWorldPosition(scratch).distanceTo(first.point);
      return { clown: c, t: first.distance, part: distance < 0.39 * parent.scale.x ? 'head' : 'body' };
    },
    pose(m) {
      if (!m) return;
      const t = m.t,
        remaining = m.s.windup - t,
        elapsed = t - m.s.strike;
      const wind = remaining >= 0 ? Math.max(0, 1 - remaining / 0.95) : 0;
      const follow = elapsed >= 0 ? Math.max(0, 1 - elapsed / 0.62) : 0;
      const attack = Math.min(1, Math.max(wind * wind, follow, c.atk || 0));
      const phase = c.hp / c.max > 0.65 ? 1 : c.hp / c.max > 0.32 ? 2 : 3;
      for (const o of original) o.visible = false;
      const speed = c.stun > 0 ? 0 : (c.net?.sp ?? Math.hypot(c.vel.x, c.vel.z));
      rig.animate(t, speed, attack, phase);
      head.parent.scale.setScalar(m.active(0) ? 1.72 : c.big || 1);
      root.rotation.z = c.stun > 0 ? 0.045 * Math.sin(t * 13) : 0;
      ring.visible = wind + follow > 0;
      ring.scale.setScalar(1.65 - 0.86 * wind + follow * 0.65);
      ring.material.opacity = Math.min(0.94, (wind + follow) * 2);
      ring.rotation.z = t * (1 + phase);
      for (const [mat, base] of materials) {
        mat.emissive.copy(base).addScalar((c.flash || 0) * 0.52);
        if (wind) mat.emissive.lerp(ring.material.color, wind * 0.26);
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const mesh of [...meshes, ring]) mesh.geometry.dispose();
      for (const mat of materials.keys()) mat.dispose();
      ring.material.dispose();
      root.removeFromParent();
      ring.removeFromParent();
    },
  };
}
