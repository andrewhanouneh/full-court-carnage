import * as T from 'three';
import { floor } from './infinityData.js';
import { nextRope, radiusAt, windUp } from './bossRopes.js';

// One ribbon per wave. Its edge samples the same moving floor as the
// player's feet, so it doesn't disappear under the hills on Rubber Core.
const steps = 144;
const profile = [
  [-0.94, 0.18],
  [-0.26, 0.29],
  [-0.12, 0.53],
  [0.15, 0.54],
  [0.29, 0.27],
  [0.45, 0.18],
];
const compass = Array.from({ length: steps + 1 }, (_, k) => [
  Math.cos((2 * Math.PI * k) / steps),
  Math.sin((2 * Math.PI * k) / steps),
]);
function ribbon(scene, accent) {
  const geo = new T.BufferGeometry();
  const count = (steps + 1) * profile.length;
  const points = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
  const colors = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const faces = [];
  const dark = new T.Color('#270e31'),
    bright = new T.Color(accent),
    white = new T.Color('#fffbd4');
  for (let i = 0; i <= steps; i++) {
    const stripe = i % 6 < 3 ? white : bright;
    [dark, bright, stripe, stripe, bright, dark].forEach((c, k) => {
      const a = i * profile.length + k;
      colors.setXYZ(a, c.r, c.g, c.b);
      if (i === steps || k === 0) return;
      const b = a + profile.length;
      faces.push(a - 1, b - 1, a, a, b - 1, b);
    });
  }
  geo.setAttribute('position', points);
  geo.setAttribute('color', colors);
  geo.setIndex(faces);
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    draw(q, t, lane) {
      const r = q.ropes;
      mesh.visible = !!lane && t <= lane.launch + r.duration && t >= lane.launch - windUp;
      if (!mesh.visible) return;
      const lead = Math.max(0, lane.launch - t);
      const radius = lead > 0 ? 1 + lead * 2 : Math.max(1, radiusAt(r, lane, t));
      let i = 0;
      for (const [dx, dz] of compass) {
        for (const [dr, h] of profile) {
          const x = r.x + (radius + dr) * dx,
            z = r.z + (radius + dr) * dz;
          points.setXYZ(i++, x, floor(q.map, x, z, t) + h + lead * 1.9, z);
        }
      }
      points.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mesh.material.dispose();
      mesh.removeFromParent();
    },
  };
}

export function ropeView(scene) {
  const hoop = new T.TorusGeometry(3, 0.087, 6, 56);
  const bands = [ribbon(scene, '#ff254f'), ribbon(scene, '#10e7f8')];
  return {
    hoop,
    draw(q, t) {
      bands.forEach((band, i) => band.draw(q, t, q.ropes?.lanes[i]));
    },
    dispose() {
      hoop.dispose();
      for (const b of bands) b.dispose();
    },
  };
}

export function ropeCall(q, b, t, es) {
  const r = q.ropes;
  if (!r || b.ghost) return '';
  const cue = nextRope(r, b, t);
  if (!cue) {
    const cleared = r.lanes.at(-1).skipped & (1 << b.id);
    return cleared ? (es ? '¡Salto limpio! +75' : 'Clean jump! +75') : es ? '¡Te atrapó!' : 'Clipped!';
  }
  if (cue.eta <= (q.law === 4 ? 0.37 : 0.51)) return es ? '¡SALTA YA!' : 'JUMP NOW!';
  return (es ? 'Salta en ' : 'Jump in ') + Math.max(0, cue.eta).toFixed(1) + 's';
}
