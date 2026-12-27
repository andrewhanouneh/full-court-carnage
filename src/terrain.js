import * as T from 'three';
import { venues } from './tour.js';

// name, sideline slogan, surface, accent, paint, friction, restitution
const courts = [
  ['FLIGHT 404', 'FASTEN YOUR LACES', '#29496b', '#63ecff', '#fa643c', 1, 0.77],
  ['THE BOWL', 'NO DIVING', '#b2e3db', '#2abddc', '#245aa3', 0.3, 0.55],
  ['RUTH COURT', 'WIPE YOUR FEET', '#a64a36', '#ffb65e', '#9a235b', 1.7, 0.53],
  ['CRETACEOUS', 'RUN FOR YOUR LIFE', '#417852', '#e4f471', '#1b4148', 1.4, 0.58],
  ['CHEDDAR WORKS', 'EXTRA SHARP', '#574536', '#ffca21', '#ec6522', 0.7, 0.62],
  ['INTERSTATE 23', 'KEEP RIGHT', '#42465a', '#ffc64a', '#a63636', 1.25, 0.8],
  ['DEAD WATER', 'ALL HANDS ON DECK', '#805233', '#58f5d8', '#103650', 0.61, 0.66],
  ['DUNKMORE', 'MOLTEN ZONE', '#463039', '#ff7335', '#801a15', 1.6, 0.73],
  ['FOOD COURT', 'ORDER UP', '#78b3b5', '#ffadbc', '#803d69', 0.73, 0.81],
  ['ORBITAL 01', 'MIND THE GAP', '#1b244f', '#62e7ff', '#6619ab', 0.19, 0.92],
  ['SPLASH ZONE', 'CAUTION   WET', '#48a6bc', '#fff05e', '#17617e', 0.14, 0.58],
  ['INFERNO', 'ABANDON FLOPS', '#390f22', '#ff2842', '#831322', 1.15, 0.85],
];
const TAU = 2 * Math.PI;
export function surface(i) {
  const [title, slogan, base, c, paint] = courts[i];
  const tint = (value) => new T.Color(base).multiplyScalar(value).getStyle();
  const neon = [4, 7, 9, 11].includes(i);
  return {
    title,
    kind: [2, 3, 6].includes(i) ? 'wood' : 'panel',
    wood: [0.86, 0.94, 1, 1.08, 1.16].map(tint),
    apron: tint(0.42),
    key: paint,
    arc: c,
    arcA: 0.18,
    centre: tint(0.38),
    trim: c,
    text: c,
    textO: '#0b0818',
    line: '#fffaea',
    neon: neon ? c : null,
    lineGlow: neon ? c : null,
    rough: [1, 8, 10].includes(i) ? 0.26 : 0.64,
    envI: 0.8,
    tone: 0.92,
    side: [slogan, venues[i][0].toUpperCase()],
    apronArt(q) {
      q.fillStyle = c;
      for (const s of [-1, 1])
        for (let z = -14; z < 15; z++) {
          q.fillRect(s * 8.4, z, 0.16, 0.58);
          q.fillRect(s * 11, z, 0.09, 0.8);
        }
    },
    paint(q) {
      q.save();
      q.strokeStyle = c;
      q.fillStyle = c;
      q.lineWidth = 0.11;
      const circle = (x, z, r) => {
        q.beginPath();
        q.arc(x, z, r, 0, TAU);
        q.stroke();
      };
      q.globalAlpha = 0.32;
      if (i === 0 || i === 5) {
        for (let z = -14; z < 15; z += 2)
          for (const s of [-1, 1]) q.fillRect(s * (i === 0 ? 2 : 3.5), z, 0.14, 1.18);
      }
      if (i === 1 || i === 10) {
        for (let j = 1; j < 50; j++) circle(Math.sin(754 * j) * 7, Math.cos(271 * j) * 14, 0.2 + (j % 5) * 0.17);
      }
      if (i === 2 || i === 8) {
        for (let x = -7; x < 8; x += 2)
          for (let z = -13; z < 14; z += 2) {
            q.save();
            q.translate(x, z);
            q.rotate(Math.PI / 4);
            q.fillRect(-0.28, -0.28, 0.56, 0.56);
            q.restore();
          }
      }
      if (i === 3 || i === 6)
        for (let j = 0; j < 21; j++) {
          q.save();
          q.translate(Math.sin(j * 0.5) * 5, j * 1.25 - 13);
          q.rotate(j % 2 ? 0.6 : -0.6);
          for (let a = 0; a < 3; a++) {
            q.rotate(0.37);
            q.fillRect(-0.08, -0.65, 0.16, 0.77);
          }
          q.restore();
        }
      if (i === 4 || i === 9) {
        for (const s of [-1, 1])
          for (let z = -12; z <= 12; z += 2) {
            q.beginPath();
            q.moveTo(s * 4, z);
            q.lineTo(s * 5, z + s);
            q.lineTo(s * 6, z);
            q.stroke();
          }
      }
      if (i === 7 || i === 11) {
        for (let j = 0; j < 17; j++) {
          q.beginPath();
          q.moveTo(0, 0);
          for (let r = 2; r < 15; r++)
            q.lineTo(Math.sin(j * 7 + r * 0.052) * r * 0.54, Math.cos(j * 7 + r * 0.052) * r);
          q.stroke();
        }
      }
      q.restore();
    },
    logo(q) {
      q.save();
      q.strokeStyle = c;
      q.lineWidth = 0.11;
      for (let j = 0; j < 24; j++) {
        q.rotate(TAU / 24);
        q.fillStyle = j % 2 ? c : paint;
        q.fillRect(-0.09, 2.08, 0.18, 0.32);
      }
      q.fillStyle = c;
      q.font = '900 1.72px sans-serif';
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      q.fillText(String(i + 1).padStart(2, '0'), 0, -0.12);
      q.font = '900 .32px sans-serif';
      q.fillText('W O R L D   T O U R', 0, 1.02);
      q.restore();
    },
  };
}

// A flat deck with two sloped approaches. Collision samples and visible vertices
// share this profile. A positive belt speed carries players in local +Z.
const plans = [
  [
    [-4, 0, 2.6, 15, 0.84, 0],
    [4, 0, 2.6, 15, 0.84, 0],
  ],
  [
    [0, -3, 14, 4, 1.25, 1],
    [0, 5, 14, 4, 0.87, 1],
  ],
  [
    [-4, -5, 6, 6, 1.22, 0],
    [4, 4, 5, 8, 1.65, 1],
    [5, -9, 3, 4, 0.75, 0],
  ],
  [
    [-5, 0, 4, 22, 1.8, 0],
    [4, 1, 4.8, 8, 1.05, 1],
  ],
  [
    [-5, 0, 3, 21, 0.42, 0, 4.8],
    [5, 0, 3, 21, 0.42, 0, -4.8],
  ],
  [
    [-6.7, 0, 5, 24, 1.4, 0, 0, 0.32],
    [6.7, 0, 5, 24, 1, 0, 0, 0.32],
    [0, 0, 6, 16, 0.46, 0],
  ],
  [
    [-5, -2, 5, 18, 1.05, 0, 0, 0.6],
    [5, 2, 5, 18, 1.05, 0, 0, 0.6],
  ],
  [
    [-4, -5, 5, 5, 1.65, 1],
    [4, 5, 5, 5, 1.65, 1],
  ],
  [
    [-6, 2, 3, 14, 2, 0, -2.6],
    [6, -2, 3, 14, 2, 0, 2.6],
    [0, 0, 6, 4, 0.65, 1],
  ],
  [
    [-5, 6, 4, 6, 1.8, 0, 0, 1.5],
    [5, -6, 4, 6, 1.8, 0, 0, 1.5],
    [-5, -6, 4, 6, 1.8, 0, 0, 1.5],
    [5, 6, 4, 6, 1.8, 0, 0, 1.5],
  ],
  [
    [0, 0, 8, 7, 1.25, 0],
    [5, 8, 4, 6, 1, 1],
    [-5, -8, 4, 6, 1, 1],
  ],
  [
    [0, 0, 14, 6, 1.35, 1, 0, 0.65],
    [-5, 8, 4, 6, 1, 0],
    [5, -8, 4, 6, 1, 0],
  ],
];
const up = new T.Vector3(0, 1, 0),
  work = new T.Vector3();
function deck(g, row, i, index) {
  const [x, z, w, l, h, turn, belt = 0, swell = 0] = row;
  const [, , base, c, paint] = courts[i];
  const B = turn ? l : w,
    L = turn ? w : l,
    half = L / 2,
    flat = half * 0.56;
  const root = new T.Group();
  root.position.set(x, 0, z);
  root.rotation.y = turn ? Math.PI / 2 : 0;
  g.add(root);
  const path = new T.Shape();
  path.moveTo(-half, 0);
  path.lineTo(-flat, h);
  path.lineTo(flat, h);
  path.lineTo(half, 0);
  path.closePath();
  const geo = new T.ExtrudeGeometry(path, { depth: B, bevelEnabled: false });
  geo.translate(0, 0, -B / 2);
  geo.rotateY(-Math.PI / 2);
  const mat = new T.MeshStandardMaterial({ color: base, roughness: 0.45, metalness: 0.23 });
  const solid = new T.Mesh(geo, mat);
  solid.castShadow = solid.receiveShadow = true;
  root.add(solid);
  const strip = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 });
  const box = new T.BoxGeometry();
  const line = (x, y, z, w, d, rot = 0, m = strip) => {
    const o = new T.Mesh(box, m);
    o.position.set(x, y, z);
    o.scale.set(w, 0.035, d);
    o.rotation.x = rot;
    root.add(o);
    return o;
  };
  const edge = Math.hypot(half - flat, h),
    angle = Math.atan2(h, half - flat);
  for (const sign of [-1, 1]) {
    line(sign * (B / 2 - 0.1), h, 0, 0.12, flat * 2);
    for (const dir of [-1, 1])
      line(sign * (B / 2 - 0.1), h / 2, (dir * (flat + half)) / 2, 0.12, edge, angle * dir);
  }
  const markings = [],
    dark = new T.MeshStandardMaterial({ color: paint });
  for (let j = 0; j < Math.ceil(flat * 2); j++)
    markings.push(line(0, h + 0.014, 0, B * 0.82, 0.075, 0, j % 3 ? dark : strip));
  return {
    x,
    z,
    w,
    l,
    h,
    root,
    flat,
    half,
    belt,
    turn,
    speed: 0,
    height: h,
    tick(t) {
      const a = t * (i === 9 ? 0.86 : 1.3) + index * Math.PI;
      this.height = h + swell * Math.sin(a);
      this.speed = (i === 9 ? 0.86 : 1.3) * swell * Math.cos(a);
      root.scale.y = this.height / h;
      markings.forEach(
        (o, j) =>
          (o.position.z = ((((j / markings.length + (t * belt) / (flat * 2)) % 1) + 1) % 1) * flat * 2 - flat),
      );
    },
    sample(px, pz) {
      const d = turn ? px - x : pz - z;
      if (Math.abs(d) > half || Math.abs(turn ? pz - z : px - x) > B / 2) return 0;
      return this.height * Math.min(1, (half - Math.abs(d)) / (half - flat));
    },
  };
}
export function terrain(k, i) {
  const decks = plans[i].map((row, j) => deck(k.group, row, i, j));
  const friction = courts[i][5],
    bounce = courts[i][6];
  return {
    decks,
    friction,
    bounce,
    tick(t) {
      for (const d of decks) d.tick(t);
    },
    height(x, z) {
      let y = 0;
      for (const d of decks) y = Math.max(y, d.sample(x, z));
      return y;
    },
    move(p, dt) {
      const a = p.pos,
        v = p.vel;
      for (const d of decks) {
        const y = d.sample(a.x, a.z);
        if (!y || a.y > y + 0.21) continue;
        const axis = d.turn ? 'x' : 'z',
          span = d.turn ? 'z' : 'x';
        if (a.y < y - 0.42 && Math.abs(a[span] - d[span]) > (d.turn ? d.l : d.w) / 2 - 0.65) {
          const sign = Math.sign(a[span] - d[span]);
          a[span] = d[span] + sign * ((d.turn ? d.l : d.w) / 2 + 0.02);
          if (v[span] * sign < 0) v[span] = 0;
          continue;
        }
        if (v.y <= 0) {
          a.y = y;
          v.y = 0;
          p.ground = true;
          p.jumps = 0;
          a[axis] += d.belt * dt;
        }
      }
    },
    // Bounce relative to the moving surface, resolving sloped ends and side walls separately.
    contact(pos, v, r, prev, elastic = bounce) {
      for (const d of decks) {
        const y = d.sample(pos.x, pos.z);
        if (!y || pos.y - r > y) continue;
        const axis = d.turn ? 'x' : 'z',
          span = d.turn ? 'z' : 'x',
          sign = Math.sign(pos[axis] - d[axis]);
        const edge = (d.turn ? d.l : d.w) / 2;
        work.copy(up);
        let speed = (d.speed * y) / d.height;
        if (prev && Math.abs(prev[span] - d[span]) >= edge && prev.y < y) {
          work.set(0, 0, 0);
          work[span] = Math.sign(prev[span] - d[span]);
          pos[span] = d[span] + work[span] * (edge + r);
          speed = 0;
        } else {
          if (Math.abs(pos[axis] - d[axis]) > d.flat) {
            work[axis] = (sign * d.height) / (d.half - d.flat);
            work.normalize();
          }
          pos.y = y + r;
        }
        const vn = v.dot(work) - speed * work.y;
        if (vn >= 0) continue;
        v.addScaledVector(work, -vn * (1 + (vn < -0.85 ? elastic : 0)));
        if (work.y > 0.95 && d.belt) v[axis] += (d.belt - v[axis]) * 0.08;
        return -vn;
      }
      return 0;
    },
  };
}
