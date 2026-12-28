import * as T from 'three';

const matCache = new Map();
function M(c, r = 0.5, m = 0.1, e = 0, o = 1, ds = false) {
  const k = `${c}_${r}_${m}_${e}_${o}_${ds ? 1 : 0}`;
  let mt = matCache.get(k);
  if (!mt) {
    mt = new T.MeshStandardMaterial({
      color: c,
      roughness: r,
      metalness: m,
      emissive: e,
      emissiveIntensity: e ? 0.75 : 0,
      transparent: o < 1,
      opacity: o,
      depthWrite: o >= 1,
      side: ds ? T.DoubleSide : T.FrontSide,
    });
    matCache.set(k, mt);
  }
  return mt;
}

const B = (w, h, d) => new T.BoxGeometry(w, h, d);
const C = (rt, rb, h, s = 12) => new T.CylinderGeometry(rt, rb, h, s);
const S = (r, w = 12, h = 9, ps = 0, pl = Math.PI * 2) => new T.SphereGeometry(r, w, h, ps, pl);
const O = (r, t, rs = 8, ts = 18, a = Math.PI * 2) => new T.TorusGeometry(r, t, rs, ts, a);
const N = (r, h, s = 10) => new T.ConeGeometry(r, h, s);
const K = (r, d = 0) => new T.OctahedronGeometry(r, d);

function add(p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const u = new T.Mesh(g, m);
  u.position.set(x, y, z);
  u.rotation.set(rx, ry, rz);
  u.scale.set(sx, sy, sz);
  p.add(u);
  return u;
}

function grp(p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.set(rx, ry, rz);
  p.add(g);
  return g;
}

const PI = Math.PI;
const TAU = PI * 2;

const BUILDERS = [
  // 0: Magic Elevator
  (root) => {
    const brass = M(0xd8a33a, 0.25, 0.8),
      emr = M(0x16805a, 0.4, 0.2),
      glass = M(0x9ef5ff, 0.1, 0.2, 0x226688, 0.35);
    const glow = M(0xffe066, 0.2, 0.1, 0xffaa00),
      purp = M(0x7c3aed, 0.35, 0.2, 0x4c1d95);
    add(root, C(3.7, 3.9, 0.5, 8), M(0x28233a, 0.5, 0.2), 0, 0.25, 0);
    for (const sx of [-2.2, 2.2])
      for (const sz of [-1.8, 1.8]) add(root, C(0.18, 0.22, 10.6, 8), brass, sx, 5.6, sz);
    add(root, B(5.2, 0.9, 4.2), emr, 0, 11.1, 0);
    add(root, O(1.5, 0.22, 8, 18, PI), brass, 0, 11.55, 2.15);
    add(root, C(1.25, 1.25, 0.14, 16), M(0x191724, 0.3, 0.4), 0, 11.55, 2.12, PI / 2);
    const needle = grp(root, 0, 11.55, 2.24);
    add(needle, B(0.14, 1.0, 0.08), glow, 0, 0.42, 0);
    add(root, N(0.7, 1.6, 6), brass, 0, 12.2, 0);
    const crystal = add(root, K(0.65), M(0x5ef2ff, 0.1, 0.2, 0x00d4ff), 0, 13.2, 0);
    const ringA = add(root, O(3.2, 0.09, 6, 22), glow, 0, 6.0, 0, PI / 2);
    const ringB = add(root, O(2.8, 0.08, 6, 22), purp, 0, 4.0, 0, PI / 2);

    const car = grp(root, 0, 1.2, 0);
    add(car, B(3.8, 0.35, 3.1), brass, 0, 0, 0);
    add(car, B(3.8, 0.35, 3.1), brass, 0, 3.3, 0);
    add(car, B(3.6, 3.0, 0.2), emr, 0, 1.65, -1.45);
    add(car, B(0.14, 3.0, 2.9), glass, -1.82, 1.65, 0);
    add(car, B(0.14, 3.0, 2.9), glass, 1.82, 1.65, 0);
    const dl = add(car, B(1.75, 2.95, 0.14), glass, -0.88, 1.65, 1.48);
    const dr = add(car, B(1.75, 2.95, 0.14), glass, 0.88, 1.65, 1.48);

    const wiz = grp(car, -0.25, 0.9, 0);
    add(wiz, N(0.65, 1.5, 10), purp, 0, 0.15, 0);
    add(wiz, C(0.85, 0.85, 0.1, 12), purp, 0, 1.15, 0);
    add(wiz, N(0.5, 1.1, 10), purp, 0, 1.72, 0, 0, 0, 0.12);
    add(wiz, S(0.14, 8, 6), glow, -0.2, 0.9, 0.45);
    add(wiz, S(0.14, 8, 6), glow, 0.2, 0.9, 0.45);
    const orb = add(wiz, S(0.28, 10, 8), M(0x55ffee, 0.1, 0.1, 0x00ffbb), 0.72, 0.75, 0.55);
    add(car, B(0.8, 0.6, 0.45), M(0xa8552a, 0.6, 0.1), 1.05, 0.5, -0.4, 0, -0.3);

    const stars = [];
    for (let i = 0; i < 4; i++) stars.push(add(root, K(0.26), glow, 0, 5, 0));

    return (t) => {
      const cy = (1 - Math.cos(t * 0.9)) * 0.5;
      const e = cy < 0.15 ? 0 : cy > 0.85 ? 1 : (cy - 0.15) / 0.7;
      car.position.y = 0.75 + e * 6.55;
      const open = cy < 0.14 || cy > 0.86 ? Math.sin(PI * ((cy < 0.14 ? cy : 1 - cy) / 0.14)) * 0.78 : 0;
      dl.position.x = -0.88 - open;
      dr.position.x = 0.88 + open;
      needle.rotation.z = (0.5 - e) * 2.2;
      crystal.rotation.y = t * 1.8;
      crystal.position.y = 13.15 + Math.sin(t * 3) * 0.22;
      ringA.rotation.z = t * 0.9;
      ringA.rotation.x = PI / 2 + Math.sin(t * 1.3) * 0.2;
      ringB.rotation.z = -t * 1.2;
      ringB.position.y = 3.5 + e * 4.5;
      wiz.position.y = 0.85 + Math.sin(t * 4) * 0.14;
      orb.position.y = 0.75 + Math.cos(t * 5) * 0.18;
      stars.forEach((s, i) => {
        const a = t * 1.4 + i * PI * 0.5;
        s.position.set(Math.cos(a) * 3.1, 3 + ((t * 1.6 + i * 2.1) % 8.2), Math.sin(a) * 2.9);
        s.rotation.set(t * 2, a, t);
      });
    };
  },

  // 1: Giant Food Blender
  (root) => {
    const mint = M(0x3ad6b0, 0.3, 0.2),
      coral = M(0xff5d6c, 0.35, 0.1),
      chrome = M(0xdbe6ee, 0.15, 0.9);
    const glass = M(0xdff9ff, 0.08, 0.1, 0x0a2530, 0.28, true);
    add(root, C(2.8, 3.5, 2.7, 14), mint, 0, 1.35, 0);
    add(root, C(2.55, 2.75, 0.45, 14), chrome, 0, 2.9, 0);
    add(root, B(3.2, 1.45, 0.45), M(0x1f2937, 0.4, 0.2), 0, 1.4, 3.12, -0.18);
    const btns = [];
    const bc = [0xff4d6d, 0xffbe0b, 0x38bdf8, 0x4ade80];
    for (let i = 0; i < 4; i++)
      btns.push(
        add(root, B(0.46, 0.42, 0.3), M(bc[i], 0.3, 0.1, bc[i]), -1.02 + i * 0.68, 1.55, 3.35, -0.18),
      );
    const dial = add(root, C(0.32, 0.32, 0.25, 10), coral, 0, 0.92, 3.38, PI / 2 - 0.18);
    add(root, O(0.7, 0.12, 6, 12, PI), M(0x222222, 0.8, 0), -3.2, 0.5, -1.2, 0, 0.4);

    const jar = grp(root, 0, 3.15, 0);
    add(jar, C(3.15, 2.35, 7.6, 16), glass, 0, 3.8, 0);
    add(jar, O(1.5, 0.26, 8, 16, PI), mint, 2.75, 4.1, 0, 0, 0, -PI / 2);
    for (let i = 0; i < 3; i++)
      add(jar, B(0.95, 0.1, 0.08), M(0xffffff, 0.4, 0), 0, 1.8 + i * 1.9, 2.62 + i * 0.2);

    const blades = grp(jar, 0, 0.55, 0);
    add(blades, C(0.45, 0.55, 0.6, 10), chrome, 0, 0, 0);
    add(blades, B(3.3, 0.1, 0.45), chrome, 0, 0.12, 0, 0.25);
    add(blades, B(0.45, 0.1, 3.3), chrome, 0, 0.12, 0, 0, 0, -0.25);

    const swirl = grp(jar, 0, 0.9, 0);
    add(swirl, C(2.45, 1.75, 4.9, 14), M(0xff7aa8, 0.3, 0, 0x330011, 0.42), 0, 2.5, 0);
    const items = [];
    const specs = [
      [N(0.65, 1.0, 6), M(0xff3355, 0.4, 0)],
      [O(0.55, 0.2, 6, 12), M(0xffe135, 0.4, 0)],
      [C(0.55, 0.55, 0.22, 10), M(0x6ee74b, 0.4, 0)],
      [S(0.45, 8, 6), M(0x3b82f6, 0.3, 0.1)],
      [S(0.48, 8, 6), M(0xff9f1c, 0.35, 0)],
      [B(0.75, 0.4, 0.55), M(0x22c55e, 0.4, 0)],
      [N(0.5, 0.85, 6), M(0xe11d48, 0.35, 0)],
      [O(0.5, 0.18, 6, 12), M(0xfacc15, 0.35, 0)],
      [S(0.42, 8, 6), M(0xa855f7, 0.3, 0)],
      [B(0.65, 0.35, 0.45), M(0xfb7185, 0.4, 0)],
    ];
    specs.forEach(([g, m], i) => items.push(add(swirl, g, m, 0, 0.7 + i * 0.5, 0)));
    const duck = grp(swirl, 0, 5.0, 0);
    add(duck, S(0.52, 10, 8), M(0xffe033, 0.25, 0), 0, 0, 0, 0, 0, 0, 1.15, 0.85, 1.0);
    add(duck, S(0.32, 8, 6), M(0xffe033, 0.25, 0), 0.35, 0.42, 0);
    add(duck, N(0.15, 0.32, 6), M(0xff6b00, 0.3, 0), 0.65, 0.4, 0, 0, 0, -PI / 2);

    const lid = grp(jar, 0, 7.65, 0);
    add(lid, C(2.9, 3.25, 0.65, 16), coral, 0, 0.3, 0);
    add(lid, C(0.9, 1.05, 0.75, 12), chrome, 0, 0.9, 0);
    add(lid, O(2.2, 0.22, 6, 14), M(0xfff1f5, 0.5, 0), 0, -0.3, 0, PI / 2);

    return (t) => {
      blades.rotation.y = t * 18;
      swirl.rotation.y = t * 4.4;
      jar.rotation.z = Math.sin(t * 26) * 0.018;
      lid.position.y = 7.65 + Math.abs(Math.sin(t * 11)) * 0.36;
      lid.rotation.z = Math.sin(t * 17) * 0.08;
      dial.rotation.y = Math.sin(t * 2) * 1.1;
      btns.forEach((b, i) => {
        b.position.z = 3.35 - (Math.sin(t * 5 - i * 1.2) > 0.6 ? 0.1 : 0);
      });
      items.forEach((it, i) => {
        const a = t * 3.1 + i * 1.15;
        const h = (t * 1.6 + i * 0.65) % 4.8;
        const rad = 0.85 + (h / 4.8) * 1.25;
        it.position.set(Math.cos(a) * rad, 0.45 + h, Math.sin(a) * rad);
        it.rotation.set(t * 3 + i, t * 2.5, i);
      });
      duck.position.set(Math.cos(-t * 2.2) * 1.4, 5.15 + Math.sin(t * 6) * 0.35, Math.sin(-t * 2.2) * 1.4);
      duck.rotation.set(Math.sin(t * 5) * 0.4, t * 2.2, Math.cos(t * 4) * 0.35);
    };
  },

  // 2: Giant Basketball Cross Section
  (root) => {
    const org = M(0xf06520, 0.55, 0.05),
      blk = M(0x18181b, 0.6, 0.1),
      wood = M(0xdca05a, 0.4, 0.05);
    const glow = M(0x38bdf8, 0.2, 0.1, 0x0284c7),
      gold = M(0xffcf33, 0.2, 0.85);
    add(root, C(3.8, 4.0, 0.55, 20), wood, 0, 0.275, 0);
    add(root, O(1.5, 0.09, 6, 16, PI), M(0xef4444, 0.4, 0), 0, 0.58, 2.2, PI / 2, 0, PI);

    const ball = grp(root, 0, 5.5, 0);
    add(ball, S(3.95, 20, 14, PI, PI), org, 0, 0, 0);
    add(ball, S(3.72, 16, 12, PI, PI), M(0x241d2e, 0.7, 0.1, 0, 1, true), 0, 0, 0);
    add(ball, O(3.83, 0.18, 8, 24), blk, 0, 0, 0);
    add(ball, O(3.98, 0.08, 6, 20, PI), blk, 0, 0, 0, 0, PI, 0);
    add(ball, O(3.98, 0.08, 6, 20, PI), blk, 0, 0, 0, PI / 2, 0, PI);
    add(ball, C(0.24, 0.24, 0.5, 8), blk, 2.2, 3.25, -0.5, 0, 0, -0.6);
    add(ball, C(0.05, 0.05, 1.3, 6), M(0xd4d4d8, 0.2, 0.9), 2.58, 3.85, -0.5, 0, 0, -0.6);

    add(ball, B(6.2, 0.35, 3.1), wood, 0, -1.65, -1.6);
    add(ball, O(0.8, 0.07, 6, 16), M(0xef4444, 0.4, 0), 0, -1.45, -1.5, PI / 2);

    for (const s of [-1, 1]) {
      add(ball, B(0.14, 1.7, 0.14), M(0x94a3b8, 0.3, 0.7), s * 2.65, -0.65, -1.4);
      add(ball, B(0.12, 0.9, 1.25), M(0xffffff, 0.2, 0.1, 0x223344, 0.75), s * 2.45, 0.25, -1.4);
      add(ball, O(0.32, 0.05, 6, 12), org, s * 2.1, 0.0, -1.4, PI / 2);
    }

    add(ball, B(2.6, 0.9, 0.35), blk, 0, 2.2, -1.5);
    const pipL = add(ball, B(0.8, 0.45, 0.1), M(0xff3b3b, 0.2, 0, 0xff1111), -0.65, 2.2, -1.28);
    const pipR = add(ball, B(0.8, 0.45, 0.1), glow, 0.65, 2.2, -1.28);

    const trophy = grp(ball, 0, -1.45, -1.5);
    add(trophy, C(0.28, 0.35, 0.45, 8), gold, 0, 0.22, 0);
    add(trophy, C(0.48, 0.18, 0.65, 10), gold, 0, 0.78, 0);

    const miniA = add(ball, S(0.28, 10, 8), org, 0, 0, -1.4);
    const miniB = add(ball, S(0.24, 10, 8), M(0xffc300, 0.3, 0.1), 0, 0, -0.8);

    const fans = [];
    const fc = [0xf43f5e, 0x3b82f6, 0x22c55e, 0xfacc15, 0xa855f7, 0x06b6d4];
    for (let i = 0; i < 6; i++) {
      fans.push(add(ball, C(0.22, 0.26, 0.65, 8), M(fc[i], 0.4, 0), -2.0 + i * 0.8, -1.15, -2.7));
    }

    return (t) => {
      ball.position.y = 5.5 + Math.abs(Math.sin(t * 2.2)) * 0.35;
      ball.rotation.z = Math.sin(t * 1.1) * 0.05;
      trophy.rotation.y = t * 2.2;
      const p = (t * 0.75) % 2;
      const dir = p < 1 ? p : 2 - p;
      miniA.position.set(-2.05 + dir * 4.1, 0.05 + Math.sin(dir * PI) * 1.9, -1.4);
      miniA.rotation.z = -t * 8;
      const q = (t * 0.9 + 0.5) % 2;
      const d2 = q < 1 ? q : 2 - q;
      miniB.position.set(-1.6 + d2 * 3.2, -1.1 + Math.abs(Math.sin(t * 4.5)) * 1.35, -0.65);
      fans.forEach((f, i) => {
        f.position.y = -1.1 + Math.max(0, Math.sin(t * 6 - i * 0.7)) * 0.45;
      });
      pipL.scale.y = 0.7 + 0.4 * Math.sin(t * 5);
      pipR.scale.y = 0.7 + 0.4 * Math.cos(t * 5);
    };
  },

  // 3: Interstate Semi Truck
  (root) => {
    const red = M(0xe11d48, 0.28, 0.35),
      chrome = M(0xe2e8f0, 0.12, 0.92),
      dark = M(0x1e293b, 0.7, 0.1);
    const sky = M(0x38bdf8, 0.15, 0.4, 0x0369a1),
      ylw = M(0xfacc15, 0.25, 0.1, 0xca8a04);
    add(root, B(7.8, 0.38, 7.6), M(0x334155, 0.85, 0), 0, 0.19, 0);
    add(root, B(0.32, 0.06, 2.2), ylw, 0, 0.4, 2.1);
    add(root, B(0.32, 0.06, 2.2), ylw, 0, 0.4, -2.0);

    const rig = grp(root, 0, 1.5, 0);
    add(rig, B(4.8, 0.8, 6.2), dark, 0, 0.15, -0.1);
    add(rig, B(5.6, 0.95, 0.7), chrome, 0, 0.15, 3.15);
    add(rig, B(3.0, 2.55, 0.45), chrome, 0, 1.85, 3.05);
    for (let i = -1; i <= 1; i++) add(rig, B(0.22, 2.1, 0.2), dark, i * 0.75, 1.85, 3.25);
    const hlL = add(rig, C(0.42, 0.42, 0.3, 10), ylw, -2.15, 1.15, 3.12, PI / 2);
    const hlR = add(rig, C(0.42, 0.42, 0.3, 10), ylw, 2.15, 1.15, 3.12, PI / 2);

    add(rig, B(4.6, 2.35, 2.3), red, 0, 1.85, 1.9);
    add(rig, B(5.2, 4.3, 2.7), red, 0, 3.65, -0.2);
    add(rig, B(4.6, 1.75, 0.25), sky, 0, 4.45, 1.18);
    const wipL = grp(rig, -1.1, 3.65, 1.34);
    add(wipL, B(0.1, 1.35, 0.08), dark, 0, 0.65, 0);
    const wipR = grp(rig, 1.1, 3.65, 1.34);
    add(wipR, B(0.1, 1.35, 0.08), dark, 0, 0.65, 0);

    add(rig, N(2.9, 2.3, 4), M(0xf8fafc, 0.35, 0.1), 0, 6.9, -0.3, 0, PI / 4, 0, 1.1, 1, 0.85);
    add(rig, B(5.6, 5.2, 2.1), M(0xf1f5f9, 0.4, 0.15), 0, 4.2, -2.4);
    for (const s of [-1, 1]) {
      add(rig, C(0.24, 0.24, 7.6, 10), chrome, s * 2.85, 5.1, -1.25);
      add(rig, C(0.55, 0.55, 2.2, 10), chrome, s * 2.75, 0.35, 0.2, PI / 2);
    }
    const beacon = add(rig, C(0.35, 0.42, 0.6, 8), M(0xff8800, 0.2, 0.1, 0xff5500), 0, 7.9, 0.1);
    const topper = grp(rig, 0, 8.9, -2.35);
    add(topper, C(0.2, 0.2, 2.2, 8), chrome, 0, -1.0, 0);
    add(topper, O(1.25, 0.42, 10, 18), M(0xff79b0, 0.35, 0.1), 0, 0.55, 0);

    const wheels = [];
    for (const s of [-1, 1])
      for (const z of [2.1, -0.7, -2.4]) {
        wheels.push(add(root, C(0.95, 0.95, 0.72, 12), dark, s * 2.75, 0.95, z, 0, 0, PI / 2));
      }

    const puffs = [];
    const puffM = M(0xe2e8f0, 0.9, 0, 0, 0.8);
    for (let i = 0; i < 6; i++)
      puffs.push(add(root, S(0.45, 8, 6), puffM, (i % 2 ? 1 : -1) * 2.85, 10.5, -1.25));

    return (t) => {
      rig.position.y = 1.5 + Math.sin(t * 9) * 0.11;
      rig.rotation.z = Math.sin(t * 4.5) * 0.025;
      rig.rotation.x = Math.cos(t * 4.5) * 0.02;
      wheels.forEach((w) => {
        w.rotation.x = t * 6.5;
      });
      wipL.rotation.z = Math.sin(t * 4.2) * 0.65;
      wipR.rotation.z = Math.sin(t * 4.2) * 0.65;
      topper.rotation.y = t * 1.9;
      beacon.rotation.y = t * 8;
      hlL.scale.setScalar(1 + 0.08 * Math.sin(t * 10));
      hlR.scale.setScalar(1 + 0.08 * Math.sin(t * 10));
      puffs.forEach((p, i) => {
        const ph = (t * 0.85 + i * 0.33) % 1;
        p.position.set(
          (i % 2 ? 1 : -1) * 2.85 + Math.sin(t * 2 + i) * 0.2,
          10.2 + ph * 3.1,
          -1.25 - ph * 1.5,
        );
        p.scale.setScalar(0.45 + ph * 1.35);
      });
    };
  },

  // 4: Upside Down Suburban Home
  (root) => {
    const grass = M(0x3cb356, 0.75, 0),
      roofM = M(0xc83e3b, 0.6, 0.05),
      wall = M(0xfff0a6, 0.55, 0);
    const blue = M(0x3b82f6, 0.45, 0.05),
      wht = M(0xf8fafc, 0.45, 0),
      brk = M(0x9a3412, 0.8, 0);
    add(root, C(3.9, 4.0, 0.45, 18), grass, 0, 0.225, 0);
    for (let i = 0; i < 4; i++) add(root, B(0.22, 1.3, 0.22), wht, -2.7 + i * 1.8, 0.9, 3.3);

    const house = grp(root, 0, 0.45, 0);
    add(house, N(4.1, 3.9, 4), roofM, 0, 1.95, 0, PI, PI / 4, 0);
    add(house, B(0.85, 2.3, 0.85), brk, 1.75, 1.35, -0.7);
    add(house, B(5.4, 4.4, 4.6), wall, 0, 6.1, 0);

    add(house, B(1.25, 2.1, 0.18), blue, 0, 7.15, 2.35);
    add(house, S(0.12, 8, 6), M(0xfacc15, 0.2, 0.8), 0.38, 6.95, 2.48);
    for (const s of [-1, 1]) {
      add(house, B(1.15, 1.15, 0.16), M(0x7dd3fc, 0.15, 0.2, 0x38bdf8), s * 1.75, 5.75, 2.35);
      add(house, B(0.32, 1.2, 0.12), blue, s * 1.05, 5.75, 2.42);
      add(house, B(0.32, 1.2, 0.12), blue, s * 2.45, 5.75, 2.42);
    }
    add(house, B(2.6, 0.28, 1.35), roofM, 0, 8.35, 2.95);
    add(house, B(1.9, 0.25, 0.65), wht, 0, 8.65, 3.1);
    add(house, B(1.5, 0.25, 0.55), wht, 0, 8.95, 3.35);
    const swing = grp(house, -1.6, 8.2, 2.75);
    add(swing, B(1.1, 0.2, 0.45), M(0xf472b6, 0.4, 0), 0, -0.85, 0);

    add(house, B(5.9, 0.65, 5.1), M(0x94a3b8, 0.75, 0.1), 0, 8.6, 0);
    add(house, B(6.2, 0.5, 5.4), grass, 0, 9.15, 0);
    add(house, C(0.22, 0.28, 1.3, 8), M(0x78350f, 0.8, 0), -1.9, 10.0, -0.8);
    add(house, S(0.95, 10, 8), M(0x22c55e, 0.65, 0), -1.9, 11.1, -0.8);
    const mbox = grp(house, 2.15, 9.4, 1.7);
    add(mbox, C(0.08, 0.08, 1.0, 6), wht, 0, 0.5, 0);
    add(mbox, B(0.55, 0.45, 0.8), M(0xef4444, 0.4, 0.1), 0, 1.05, 0);

    const grav = add(root, O(3.3, 0.08, 6, 22), M(0x38bdf8, 0.2, 0.1, 0x0ea5e9), 0, 3.2, 0, PI / 2);
    const puffs = [];
    for (let i = 0; i < 3; i++)
      puffs.push(add(root, S(0.4, 8, 6), M(0xffffff, 0.85, 0, 0, 0.85), 1.8, 2.5, -0.7));
    const rocks = [
      add(root, K(0.32), M(0xf472b6, 0.4, 0), -3.2, 6, 1.2),
      add(root, K(0.28), M(0xfacc15, 0.4, 0), 3.3, 7, -0.8),
    ];

    return (t) => {
      house.rotation.z = Math.sin(t * 1.5) * 0.085;
      house.rotation.x = Math.cos(t * 1.15) * 0.055;
      swing.rotation.x = Math.sin(t * 3.4) * 0.35;
      mbox.rotation.z = Math.sin(t * 2.8) * 0.2;
      grav.rotation.z = t * 1.4;
      grav.position.y = 2.6 + Math.sin(t * 2) * 0.6;
      puffs.forEach((p, i) => {
        const ph = (t * 0.6 + i * 0.33) % 1;
        p.position.set(1.85 + Math.sin(t * 2 + i) * 0.35, 1.2 + ph * 8.5, -1.6 - ph * 0.8);
        p.scale.setScalar(0.5 + ph * 0.9);
      });
      rocks.forEach((r, i) => {
        const a = t * 1.2 + i * PI;
        r.position.set(Math.cos(a) * 3.5, 6.2 + Math.sin(t * 2.5 + i) * 1.6, Math.sin(a) * 2.6);
        r.rotation.set(t, t * 1.5, 0);
      });
    };
  },

  // 5: Trampoline Launching Clowns
  (root) => {
    const steel = M(0x94a3b8, 0.3, 0.8),
      padM = M(0x2563eb, 0.4, 0.1),
      matM = M(0x18181b, 0.85, 0);
    const wht = M(0xf8fafc, 0.5, 0),
      red = M(0xef4444, 0.35, 0),
      ylw = M(0xfacc15, 0.35, 0);
    add(root, C(3.9, 4.0, 0.25, 18), M(0x22c55e, 0.8, 0), 0, 0.125, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      add(root, C(0.13, 0.13, 1.8, 8), steel, Math.cos(a) * 3.1, 0.95, Math.sin(a) * 3.1);
    }
    add(root, O(3.35, 0.45, 10, 22), padM, 0, 1.9, 0, PI / 2);
    const bmat = add(root, C(3.0, 3.0, 0.16, 18), matM, 0, 1.88, 0);
    add(root, C(0.1, 0.1, 6.2, 8), ylw, -3.5, 3.1, -2.2);
    add(root, C(0.1, 0.1, 6.2, 8), ylw, 3.5, 3.1, -2.2);
    const banner = add(root, B(7.1, 0.85, 0.12), M(0xec4899, 0.4, 0), 0, 5.7, -2.2);

    const clowns = [];
    const suits = [0xff4d6d, 0x06b6d4, 0xa855f7];
    const hairs = [0xff8800, 0x22c55e, 0xfacc15];
    for (let i = 0; i < 3; i++) {
      const cl = grp(root, 0, 3, 0);
      add(cl, C(0.38, 0.55, 1.2, 10), M(suits[i], 0.4, 0), 0, 0.55, 0);
      add(cl, O(0.45, 0.14, 6, 12), wht, 0, 1.18, 0, PI / 2);
      add(cl, S(0.42, 10, 8), wht, 0, 1.58, 0);
      add(cl, S(0.14, 8, 6), red, 0, 1.56, 0.42);
      add(cl, O(0.44, 0.18, 6, 10, PI * 1.2), M(hairs[i], 0.7, 0), 0, 1.72, -0.05, 0, 0, -0.3);
      add(cl, N(0.28, 0.7, 8), ylw, 0, 2.25, 0, 0, 0, 0.18);
      add(cl, B(0.35, 0.24, 0.82), red, -0.3, -0.1, 0.22);
      add(cl, B(0.35, 0.24, 0.82), ylw, 0.3, -0.1, 0.22);
      clowns.push(cl);
    }

    const balls = [];
    const bc = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8];
    for (let i = 0; i < 4; i++) balls.push(add(root, S(0.24, 8, 6), M(bc[i], 0.25, 0.1), 0, 7, 1.2));

    return (t) => {
      let dip = 0;
      clowns.forEach((cl, i) => {
        const ph = (t * 0.72 + i / 3) % 1;
        const arc = Math.sin(ph * PI);
        if (arc < 0.18) dip = Math.max(dip, (0.18 - arc) * 2.8);
        const a = i * (TAU / 3) + 0.5;
        cl.position.set(Math.cos(a) * 1.45, 2.0 + Math.pow(arc, 0.85) * 8.4, Math.sin(a) * 1.25);
        cl.rotation.x = ph * TAU;
        cl.rotation.y = Math.sin(t * 2 + i) * 0.5;
        cl.rotation.z = Math.cos(t * 3 + i) * 0.25;
      });
      bmat.position.y = 1.88 - dip * 0.65;
      bmat.scale.y = 1 + dip * 0.5;
      banner.rotation.y = Math.sin(t * 3.5) * 0.08;
      balls.forEach((b, i) => {
        const a = t * 3.2 + i * PI * 0.5;
        b.position.set(Math.sin(a) * 2.7, 8.6 + Math.sin(a * 2) * 1.7, 1.3 + Math.cos(a) * 1.1);
      });
    };
  },

  // 6: Beating Human Heart
  (root) => {
    const crim = M(0xdc2626, 0.28, 0.12, 0x3b0505),
      pink = M(0xf43f5e, 0.3, 0.1);
    const blue = M(0x2563eb, 0.3, 0.15),
      teal = M(0x0f766e, 0.4, 0.2),
      ekg = M(0x4ade80, 0.2, 0, 0x22c55e);
    add(root, C(3.5, 3.8, 0.9, 16), teal, 0, 0.45, 0);
    add(root, B(3.8, 0.55, 0.2), M(0x091a19, 0.5, 0), 0, 0.48, 3.65);
    const pips = [];
    for (let i = 0; i < 5; i++) pips.push(add(root, B(0.45, 0.32, 0.12), ekg, -1.3 + i * 0.65, 0.48, 3.78));

    const heart = grp(root, 0, 5.2, 0);
    add(heart, S(2.35, 16, 12), crim, -0.75, 0.55, 0, 0, 0, 0.25, 0.95, 1.25, 0.95);
    add(heart, S(2.15, 16, 12), pink, 0.95, 0.85, 0.1, 0, 0, -0.32, 0.95, 1.15, 0.92);
    add(heart, N(2.25, 3.3, 14), crim, 0.05, -1.6, 0, PI, 0, 0.12, 1.05, 1, 0.88);
    add(heart, S(1.15, 12, 8), pink, -1.55, 2.0, -0.3);
    add(heart, S(1.05, 12, 8), blue, 1.55, 2.0, -0.4);

    add(heart, O(1.35, 0.52, 10, 16, PI * 1.15), M(0xef4444, 0.25, 0.15), -0.25, 3.1, -0.1, 0, 0, -0.2);
    for (let i = -1; i <= 1; i++)
      add(
        heart,
        C(0.24, 0.28, 1.15, 8),
        M(0xef4444, 0.25, 0.15),
        -0.25 + i * 0.65,
        4.65,
        -0.1,
        0,
        0,
        -i * 0.16,
      );
    add(heart, C(0.48, 0.52, 2.5, 10), blue, 1.7, 3.45, -0.45, 0, 0, -0.12);
    add(heart, C(0.38, 0.42, 2.1, 10), M(0x60a5fa, 0.3, 0.15), 0.75, 2.95, 0.7, 0.35, 0, 0.25);
    add(heart, O(2.25, 0.14, 6, 18, PI * 0.85), blue, 0.1, 0.2, 0.3, 0.5, 0.3, 0.7);
    add(heart, O(2.2, 0.14, 6, 18, PI * 0.85), M(0xff8095, 0.3, 0), -0.1, -0.1, 0.35, -0.4, -0.4, -0.8);

    const wht = M(0xffffff, 0.2, 0),
      blk = M(0x111111, 0.2, 0);
    for (const s of [-1, 1]) {
      add(heart, S(0.46, 10, 8), wht, s * 0.82, 0.8, 2.1);
      add(heart, S(0.22, 8, 6), blk, s * 0.82, 0.8, 2.48);
      add(heart, B(0.75, 0.16, 0.16), blk, s * 0.82, 1.38, 2.25, 0, 0, -s * 0.15);
    }

    const cells = [];
    for (let i = 0; i < 6; i++)
      cells.push(add(root, O(0.26, 0.14, 6, 10), M(0xff2a4a, 0.2, 0.1, 0x660011), 0, 10, 0));
    const sparks = [];
    for (let i = 0; i < 3; i++) sparks.push(add(root, K(0.26), M(0xff77aa, 0.2, 0, 0xff2277), 0, 8, 0));

    return (t) => {
      const cy = (t * 1.25) % 1;
      const lub = Math.exp(-Math.pow((cy - 0.14) / 0.06, 2)) * 0.16;
      const dub = Math.exp(-Math.pow((cy - 0.34) / 0.055, 2)) * 0.11;
      const pulse = 1 + lub + dub;
      heart.scale.set(pulse, 1 + (lub + dub) * 0.75, pulse);
      heart.position.y = 5.2 + (lub + dub) * 0.9;
      heart.rotation.y = Math.sin(t * 1.1) * 0.18;
      pips.forEach((p, i) => {
        const w = Math.max(0.2, Math.sin(t * 6.5 - i * 0.9) * 0.9 + 0.3);
        p.scale.y = w * 1.7;
      });
      cells.forEach((c, i) => {
        const ph = (t * 0.85 + i / 6) % 1;
        const side = i % 2 === 0;
        const x = side ? -0.3 + Math.sin(ph * PI) * 1.3 : 1.7 - Math.sin(ph * PI) * 0.7;
        const y = side ? 9.8 + Math.sin(ph * PI) * 2.2 : 11.6 - ph * 2.8;
        c.position.set(x, y, Math.cos(ph * TAU) * 0.7);
        c.rotation.set(t * 3 + i, t * 2, i);
      });
      sparks.forEach((s, i) => {
        const a = t * 1.5 + i * (TAU / 3);
        s.position.set(Math.cos(a) * 3.1, 6.2 + Math.sin(t * 2.5 + i) * 2.4, Math.sin(a) * 2.2);
        s.rotation.y = t * 3;
      });
    };
  },

  // 7: Tax Monster Printer
  (root) => {
    const beige = M(0xe5dec9, 0.55, 0.05),
      slate = M(0x334155, 0.5, 0.2),
      red = M(0xef4444, 0.25, 0.1, 0xaa0000);
    const visor = M(0x10b981, 0.18, 0.1, 0x047857, 0.72),
      paper = M(0xfefefe, 0.75, 0),
      wht = M(0xffffff, 0.3, 0);
    add(root, B(7.2, 0.5, 6.6), slate, 0, 0.25, 0);

    const body = grp(root, 0, 0.5, -0.4);
    add(body, B(5.6, 2.2, 4.4), beige, 0, 1.1, 0);
    for (let i = 0; i < 4; i++) add(body, N(0.32, 0.75, 4), wht, -1.65 + i * 1.1, 2.45, 2.05);

    const jaw = grp(body, 0, 2.6, -1.8);
    add(jaw, B(5.8, 3.6, 4.6), beige, 0, 2.0, 1.8);
    for (let i = 0; i < 4; i++) add(jaw, N(0.32, 0.78, 4), wht, -1.65 + i * 1.1, -0.1, 3.85, PI);
    add(jaw, B(4.8, 1.0, 0.25), M(0x111827, 0.3, 0.3), 0, 2.45, 4.1);
    const eye = add(jaw, B(1.2, 0.55, 0.22), red, 0, 2.45, 4.24);

    add(jaw, C(2.2, 2.4, 0.9, 12), M(0x065f46, 0.4, 0.1), 0, 4.2, 1.8);
    add(jaw, C(2.8, 2.9, 0.16, 12, 1, false, -PI * 0.4, PI * 0.8), visor, 0, 3.9, 2.55, 0.22);

    const hop = grp(jaw, 0, 4.4, 0.3);
    add(hop, B(3.4, 2.4, 0.35), slate, 0, 1.2, -0.5, -0.25);
    add(hop, B(2.9, 2.1, 0.55), paper, 0, 1.15, -0.1, -0.25);

    const armL = grp(body, -3.1, 3.4, 0.5);
    add(armL, C(0.28, 0.32, 2.4, 8), slate, -0.4, -0.6, 0.7, 0.7, 0, 0.3);
    add(armL, C(0.65, 0.75, 0.5, 10), red, -0.75, -1.55, 1.55);

    const armR = grp(body, 3.1, 3.4, 0.5);
    add(armR, C(0.28, 0.32, 2.2, 8), slate, 0.4, -0.5, 0.6, 0.6, 0, -0.3);
    add(armR, B(1.05, 1.35, 0.24), M(0x475569, 0.4, 0.2), 0.75, -1.1, 1.5, -0.4);

    const sheets = [];
    for (let i = 0; i < 6; i++)
      sheets.push(add(root, B(2.1, 0.06, 1.45), i % 2 ? paper : M(0xfee2e2, 0.7, 0), 0, 2.7, 2.5));
    for (let i = 0; i < 3; i++)
      add(root, B(2.5, 0.16, 1.7), paper, -0.15 + i * 0.15, 0.6 + i * 0.17, 2.55, 0, i * 0.25);

    const steam = [];
    for (let i = 0; i < 4; i++) steam.push(add(root, S(0.38, 8, 6), M(0xe2e8f0, 0.9, 0, 0, 0.75), 0, 5.5, 0));

    return (t) => {
      const chomp = Math.abs(Math.sin(t * 4.2));
      jaw.rotation.x = -0.04 - chomp * 0.24;
      eye.position.x = Math.sin(t * 3.6) * 1.65;
      armL.rotation.x = -0.3 + Math.pow(Math.abs(Math.sin(t * 2.8)), 3) * 0.95;
      armR.rotation.x = Math.sin(t * 3.1) * 0.25;
      hop.position.y = 4.4 + Math.sin(t * 22) * 0.04;
      sheets.forEach((s, i) => {
        const ph = (t * 0.9 + i / 6) % 1;
        s.position.set(
          Math.sin(ph * TAU + i) * 0.55,
          2.95 - ph * 2.05 + Math.sin(ph * PI) * 0.65,
          1.8 + ph * 2.1,
        );
        s.rotation.set(ph * 1.1, Math.sin(t * 3 + i) * 0.35, Math.cos(t * 2 + i) * 0.2);
      });
      steam.forEach((p, i) => {
        const ph = (t * 0.95 + i * 0.25) % 1;
        const side = i % 2 ? 1 : -1;
        p.position.set(side * (3.2 + ph * 0.9), 4.6 + ph * 3.6, -0.3);
        p.scale.setScalar(0.35 + ph * 1.1);
      });
    };
  },

  // 8: Vortex Washing Machine
  (root) => {
    const wht = M(0xf1f5f9, 0.3, 0.15),
      sky = M(0x38bdf8, 0.3, 0.1),
      chrome = M(0xdbeafe, 0.12, 0.92);
    const water = M(0x06b6d4, 0.15, 0.1, 0x0891b2, 0.65),
      glass = M(0xe0f2fe, 0.08, 0.1, 0, 0.25);
    const mach = grp(root, 0, 0.45, 0);
    for (const sx of [-2.4, 2.4])
      for (const sz of [-2.0, 2.0]) add(mach, C(0.45, 0.5, 0.45, 10), M(0x1e293b, 0.8, 0), sx, -0.22, sz);
    add(mach, B(6.2, 8.2, 5.2), wht, 0, 4.1, 0);
    add(mach, B(6.2, 1.75, 5.3), sky, 0, 9.05, 0.05);
    const drawer = add(mach, B(1.85, 1.05, 1.6), wht, -1.9, 9.05, 2.15);
    const dial = add(mach, C(0.55, 0.55, 0.32, 12), chrome, 0.4, 9.05, 2.75, PI / 2);
    const leds = [];
    for (let i = 0; i < 3; i++)
      leds.push(add(mach, S(0.18, 8, 6), M(0x4ade80, 0.2, 0, 0x22c55e), 1.65 + i * 0.52, 9.05, 2.74));

    add(mach, O(2.45, 0.42, 10, 24), chrome, 0, 4.35, 2.62);
    add(mach, B(0.32, 1.1, 0.32), chrome, 2.45, 4.35, 2.85);
    add(mach, S(2.2, 14, 10, 0, TAU, 0, PI * 0.5), glass, 0, 4.35, 2.55, PI / 2);

    const drum = grp(mach, 0, 4.35, 1.7);
    add(drum, C(2.25, 2.25, 1.8, 18), M(0x0c4a6e, 0.4, 0.5), 0, 0, -0.2, PI / 2);
    add(drum, O(1.65, 0.26, 8, 18), water, 0, 0, 0.45);
    add(drum, O(1.0, 0.22, 8, 16), M(0x67e8f9, 0.2, 0, 0x22d3ee, 0.75), 0, 0, 0.58);

    const clothes = [
      add(drum, B(0.95, 0.7, 0.35), M(0xf43f5e, 0.7, 0), 1.2, 0.6, 0.5),
      add(drum, B(0.45, 1.15, 0.3), M(0xfacc15, 0.7, 0), -1.1, -0.8, 0.55),
      add(drum, B(0.85, 0.5, 0.32), M(0xa855f7, 0.7, 0), -0.6, 1.25, 0.52),
      add(drum, B(0.42, 0.95, 0.3), M(0x4ade80, 0.7, 0), 1.0, -1.0, 0.56),
    ];
    const duck = grp(drum, 0.2, 0.1, 0.65);
    add(duck, S(0.42, 8, 6), M(0xffe033, 0.3, 0), 0, 0, 0, 0, 0, 0, 1.2, 0.85, 0.9);
    add(duck, S(0.26, 8, 6), M(0xffe033, 0.3, 0), 0.3, 0.34, 0);
    add(duck, N(0.12, 0.25, 6), M(0xff6b00, 0.3, 0), 0.55, 0.32, 0, 0, 0, -PI / 2);

    const bubs = [];
    const bubM = M(0xffffff, 0.1, 0.1, 0x38bdf8, 0.72);
    for (let i = 0; i < 8; i++) bubs.push(add(root, S(0.28 + (i % 3) * 0.1, 8, 6), bubM, -1.9, 10.5, 2.5));

    return (t) => {
      const surge = 1 + Math.max(0, Math.sin(t * 0.9)) * 1.4;
      drum.rotation.z = -t * 4.8 * surge;
      mach.rotation.z = Math.sin(t * 14) * 0.032 * surge;
      mach.position.y = 0.45 + Math.abs(Math.sin(t * 14)) * 0.09 * surge;
      drawer.position.z = 2.15 + Math.max(0, Math.sin(t * 2.2)) * 0.65;
      dial.rotation.y = Math.floor(t * 3) * 0.5;
      leds.forEach((l, i) => {
        l.scale.setScalar(Math.floor(t * 4) % 3 === i ? 1.45 : 0.75);
      });
      clothes.forEach((c, i) => {
        c.rotation.set(t * 3 + i, t * 2, i);
      });
      duck.rotation.z = t * 5.2;
      bubs.forEach((b, i) => {
        const ph = (t * 0.55 + i / 8) % 1;
        b.position.set(
          -1.9 + Math.sin(t * 2.5 + i * 1.7) * 1.1,
          9.6 + ph * 3.4,
          2.4 + Math.cos(t * 2 + i) * 0.7,
        );
        b.scale.setScalar(0.45 + Math.sin(ph * PI) * 0.95);
      });
    };
  },

  // 9: Orbital Fast Food
  (root) => {
    const bunM = M(0xe09f3e, 0.55, 0.05),
      patM = M(0x5c2c16, 0.8, 0),
      chzM = M(0xfacc15, 0.4, 0.05);
    const neon = M(0xff3b8d, 0.2, 0.1, 0xff1166),
      cyan = M(0x38bdf8, 0.2, 0.1, 0x0284c7);
    add(root, C(3.4, 3.8, 0.65, 18), M(0x1e293b, 0.4, 0.4), 0, 0.325, 0);
    add(root, O(3.55, 0.14, 8, 22), neon, 0, 0.72, 0, PI / 2);
    add(root, C(0.6, 1.35, 2.4, 12), M(0x38bdf8, 0.1, 0.1, 0x0ea5e9, 0.35), 0, 1.85, 0);

    const burger = grp(root, 0, 6.4, 0);
    add(burger, C(2.1, 1.9, 0.65, 16), bunM, 0, -1.3, 0);
    add(burger, C(2.2, 2.2, 0.48, 16), patM, 0, -0.7, 0);
    add(burger, B(3.2, 0.16, 3.2), chzM, 0, -0.34, 0, 0, PI / 4);
    add(burger, O(2.0, 0.24, 6, 18), M(0x22c55e, 0.6, 0), 0, -0.05, 0, PI / 2);
    add(burger, C(2.05, 2.05, 0.22, 16), M(0xef4444, 0.35, 0), 0, 0.24, 0);
    add(burger, C(2.15, 2.15, 0.46, 16), patM, 0, 0.62, 0);
    add(burger, S(2.15, 16, 10, 0, TAU, 0, PI * 0.5), bunM, 0, 0.85, 0, 0, 0, 0, 1, 0.72, 1);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      add(
        burger,
        S(0.14, 6, 5),
        M(0xfef3c7, 0.6, 0),
        Math.cos(a) * 1.15,
        2.05,
        Math.sin(a) * 1.15,
        0,
        0,
        0,
        1.4,
        0.6,
        0.8,
      );
    }
    const halo = add(burger, O(3.35, 0.32, 8, 24), M(0xf59e0b, 0.5, 0.1), 0, 0.15, 0, 1.25, 0.25);

    const r1 = add(root, O(3.6, 0.04, 6, 24), cyan, 0, 6.4, 0, 1.25, 0.35);
    const r2 = add(root, O(3.7, 0.04, 6, 24), neon, 0, 6.4, 0, 1.75, -0.5);

    const fries = grp(root, 3.3, 8.2, 0);
    add(fries, C(0.65, 0.48, 1.2, 4), M(0xe11d48, 0.35, 0), 0, 0, 0, 0, PI / 4);
    for (let i = 0; i < 4; i++)
      add(
        fries,
        B(0.16, 1.05, 0.16),
        chzM,
        -0.28 + i * 0.18,
        0.82,
        ((i % 2) - 0.5) * 0.2,
        0,
        0,
        (i - 1.5) * 0.12,
      );

    const soda = grp(root, -3.2, 5.2, 0);
    add(soda, C(0.62, 0.44, 1.65, 12), M(0xef4444, 0.3, 0.1), 0, 0, 0);
    add(soda, C(0.68, 0.68, 0.18, 12), M(0xffffff, 0.3, 0), 0, 0.86, 0);
    add(soda, C(0.08, 0.08, 1.0, 6), M(0x22c55e, 0.3, 0), 0.1, 1.32, 0, 0, 0, -0.25);

    const ket = grp(root, 0, 10.6, 2.2);
    add(ket, C(0.32, 0.34, 1.2, 10), M(0xdc2626, 0.25, 0.1), 0, 0, 0);
    add(ket, N(0.24, 0.55, 8), M(0xdc2626, 0.25, 0.1), 0, 0.86, 0);

    const mus = grp(root, 0, 3.2, -2.2);
    add(mus, C(0.32, 0.34, 1.2, 10), chzM, 0, 0, 0);
    add(mus, N(0.24, 0.55, 8), chzM, 0, 0.86, 0);

    const pickle = add(root, C(0.5, 0.5, 0.18, 12), M(0x16a34a, 0.45, 0), 0, 11.2, 0, PI / 2);

    return (t) => {
      burger.position.y = 6.4 + Math.sin(t * 1.8) * 0.45;
      burger.rotation.y = t * 0.7;
      halo.rotation.z = t * 1.4;
      r1.rotation.z = t * 0.5;
      r2.rotation.z = -t * 0.6;
      const a1 = t * 1.15;
      fries.position.set(Math.cos(a1) * 3.45, 7.6 + Math.sin(a1) * 2.3, Math.sin(a1) * 3.1);
      fries.rotation.set(t * 0.8, a1, 0.35);
      const a2 = t * 0.95 + PI;
      soda.position.set(Math.cos(a2) * 3.35, 5.6 + Math.cos(a2) * 2.1, Math.sin(a2) * 3.2);
      soda.rotation.set(0.3, -a2, Math.sin(t * 2) * 0.25);
      const a3 = t * 1.55 + 1.2;
      ket.position.set(Math.cos(a3) * 2.8, 9.8 + Math.sin(a3 * 2) * 1.1, Math.sin(a3) * 2.8);
      ket.rotation.set(PI / 2, 0, -a3);
      const a4 = -t * 1.35;
      mus.position.set(Math.cos(a4) * 3.0, 3.6 + Math.sin(a4) * 1.2, Math.sin(a4) * 3.0);
      mus.rotation.set(-PI / 2, 0, a4);
      pickle.position.set(Math.sin(t * 2.1) * 2.1, 11.4 + Math.cos(t * 2.1) * 0.5, Math.cos(t * 2.1) * 2.1);
      pickle.rotation.y = t * 3;
    };
  },

  // 10: Wedding Cake Volcano
  (root) => {
    const pink = M(0xfbcfe8, 0.45, 0),
      cream = M(0xfffbeb, 0.45, 0),
      gold = M(0xfbbf24, 0.25, 0.8);
    const lava = M(0xff5500, 0.15, 0, 0xff3300),
      hot = M(0xffe033, 0.1, 0, 0xffaa00);
    add(root, C(3.9, 4.0, 0.42, 20), gold, 0, 0.21, 0);

    const tiers = [
      [3.5, 2.1, 1.45, cream],
      [2.75, 2.0, 3.5, pink],
      [2.05, 1.9, 5.45, cream],
      [1.45, 1.8, 7.3, pink],
    ];
    tiers.forEach(([r, h, y, m]) => {
      add(root, C(r, r * 1.03, h, 18), m, 0, y, 0);
      add(root, O(r, 0.17, 6, 20), gold, 0, y - h * 0.45, 0, PI / 2);
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      add(root, S(0.28, 8, 6), M(0xf43f5e, 0.4, 0), Math.cos(a) * 2.8, 4.45, Math.sin(a) * 2.8);
    }

    add(root, O(1.22, 0.36, 8, 16), M(0x7c2d12, 0.85, 0), 0, 8.32, 0, PI / 2);
    const core = add(root, C(1.05, 0.9, 0.45, 14), hot, 0, 8.22, 0);

    const bride = grp(root, -0.75, 6.42, 1.55);
    add(bride, N(0.36, 0.95, 10), M(0xffffff, 0.4, 0), 0, 0.48, 0);
    add(bride, S(0.22, 8, 6), M(0xfde68a, 0.5, 0), 0, 1.08, 0);
    const groom = grp(root, 0.75, 6.42, 1.55);
    add(groom, C(0.22, 0.26, 0.9, 8), M(0x1e293b, 0.5, 0.1), 0, 0.45, 0);
    add(groom, S(0.22, 8, 6), M(0xfde68a, 0.5, 0), 0, 1.05, 0);

    const drips = [];
    for (let i = 0; i < 3; i++) {
      const a = -0.6 + i * 0.6;
      drips.push(add(root, C(0.18, 0.28, 2.2, 8), lava, Math.sin(a) * 1.48, 7.2, Math.cos(a) * 1.48));
    }

    const globs = [];
    for (let i = 0; i < 8; i++)
      globs.push(add(root, S(0.28 + (i % 2) * 0.1, 8, 6), i % 2 ? lava : hot, 0, 8.5, 0));
    const smoke = [];
    const smM = M(0xd6d3d1, 0.9, 0, 0, 0.72);
    for (let i = 0; i < 6; i++) smoke.push(add(root, S(0.55, 8, 6), smM, 0, 9.5, 0));

    return (t) => {
      core.scale.setScalar(1 + Math.sin(t * 10) * 0.1);
      bride.position.y = 6.42 + Math.abs(Math.sin(t * 7.5)) * 0.35;
      bride.rotation.z = Math.sin(t * 9) * 0.22;
      groom.position.y = 6.42 + Math.abs(Math.cos(t * 7.5)) * 0.35;
      groom.rotation.z = -Math.sin(t * 9) * 0.22;
      drips.forEach((d, i) => {
        d.scale.y = 0.75 + Math.sin(t * 3 + i * 1.4) * 0.32;
      });
      globs.forEach((g, i) => {
        const ph = (t * 0.95 + i / 8) % 1;
        const a = i * 2.1 + 0.4;
        const r = ph * 2.6;
        g.position.set(Math.cos(a) * r, 8.35 + (ph * 4.4 - ph * ph * 4.2) * 3.1, Math.sin(a) * r);
        g.scale.setScalar(1.15 - ph * 0.75);
      });
      smoke.forEach((s, i) => {
        const ph = (t * 0.55 + i / 6) % 1;
        s.position.set(Math.sin(t * 1.5 + i) * 0.95, 8.8 + ph * 4.1, Math.cos(t * 1.3 + i) * 0.85);
        s.scale.setScalar(0.5 + ph * 1.45);
      });
    };
  },

  // 11: Tank City
  (root) => {
    const olv = M(0x4d7c3f, 0.6, 0.2),
      drk = M(0x1f2937, 0.7, 0.2),
      gold = M(0xfacc15, 0.25, 0.1, 0xca8a04);
    const hull = grp(root, 0, 0.95, 0);
    for (const s of [-1, 1]) add(hull, B(1.5, 1.75, 6.8), drk, s * 2.85, 0.15, 0);
    const wheels = [];
    for (const s of [-1, 1])
      for (const z of [-2.1, 0, 2.1]) {
        wheels.push(
          add(hull, C(0.68, 0.68, 1.65, 10), M(0x64748b, 0.4, 0.6), s * 2.85, -0.1, z, 0, 0, PI / 2),
        );
      }
    add(hull, B(5.6, 1.85, 6.2), olv, 0, 1.2, 0);
    add(hull, C(0.32, 0.32, 0.25, 10), gold, -1.9, 1.5, 3.15, PI / 2);
    add(hull, C(0.32, 0.32, 0.25, 10), gold, 1.9, 1.5, 3.15, PI / 2);
    add(hull, B(6.4, 0.45, 6.6), M(0x64748b, 0.6, 0.2), 0, 2.35, 0);

    const city = grp(hull, 0, 2.58, 0);
    add(city, C(2.4, 2.6, 0.65, 14), olv, 0, 0.32, 0);
    const gun = grp(city, 0, 0.45, 2.1);
    add(gun, C(0.28, 0.34, 2.7, 10), olv, 0, 0, 1.25, PI / 2);
    add(gun, C(0.42, 0.42, 0.42, 10), drk, 0, 0, 2.6, PI / 2);
    const puff = add(gun, O(0.45, 0.16, 6, 12), M(0xe2e8f0, 0.8, 0, 0, 0.75), 0, 0, 3.1);

    // Mini skyline on turret
    add(city, B(1.7, 5.6, 1.7), M(0x3b82f6, 0.35, 0.3), 0, 3.4, -0.2);
    add(city, C(0.08, 0.18, 1.8, 8), M(0xe2e8f0, 0.3, 0.7), 0, 7.1, -0.2);
    const beacon = add(city, S(0.24, 8, 6), M(0xff3333, 0.2, 0, 0xff0000), 0, 8.05, -0.2);

    const towers = [
      [-1.8, 2.3, 0.9, 1.35, 3.4, 1.35, 0xf97316],
      [1.8, 2.6, 0.7, 1.4, 4.0, 1.35, 0xec4899],
      [-1.65, 2.8, -1.45, 1.45, 4.4, 1.45, 0x14b8a6],
      [1.65, 2.1, -1.5, 1.35, 3.0, 1.35, 0xa855f7],
      [0, 1.9, 1.4, 1.3, 2.5, 1.1, 0xeab308],
    ];
    towers.forEach(([x, y, z, w, h, d, c]) => {
      add(city, B(w, h, d), M(c, 0.4, 0.15), x, y, z);
      add(city, B(w + 0.08, 0.45, d + 0.08), gold, x, y + h * 0.22, z);
    });
    add(city, C(0.18, 0.22, 0.9, 6), drk, 1.65, 4.0, -1.5);
    add(city, C(0.45, 0.45, 0.75, 10), M(0xb45309, 0.6, 0.1), 1.65, 4.75, -1.5);
    add(city, B(2.6, 0.28, 0.45), M(0xe2e8f0, 0.4, 0.4), -0.1, 3.7, -1.45);

    const heli = grp(city, 0, 6.8, 0);
    add(heli, S(0.38, 8, 6), M(0xfef08a, 0.3, 0.2), 0, 0, 0, 0, 0, 0, 1.3, 0.85, 0.85);
    add(heli, B(0.85, 0.16, 0.16), M(0xef4444, 0.4, 0), -0.65, 0.06, 0);
    const rotor = add(heli, B(1.5, 0.06, 0.14), drk, 0, 0.42, 0);

    return (t) => {
      hull.position.y = 0.95 + Math.sin(t * 7) * 0.08;
      hull.rotation.x = Math.sin(t * 3.5) * 0.025;
      wheels.forEach((w) => {
        w.rotation.x = t * 4.5;
      });
      city.rotation.y = Math.sin(t * 0.7) * 0.55;
      const f = (t * 0.85) % 1;
      const recoil = f < 0.14 ? Math.sin((f / 0.14) * PI) * 0.55 : 0;
      gun.position.z = 2.1 - recoil;
      puff.position.z = 2.9 + f * 2.4;
      puff.scale.setScalar(0.3 + f * 1.45);
      puff.visible = f < 0.7;
      beacon.scale.setScalar(0.8 + 0.5 * Math.abs(Math.sin(t * 4.5)));
      const ha = t * 1.8;
      heli.position.set(Math.cos(ha) * 2.6, 6.8 + Math.sin(t * 3) * 0.45, Math.sin(ha) * 2.6);
      heli.rotation.y = -ha + PI / 2;
      rotor.rotation.y = t * 22;
    };
  },

  // 12: Pirate Galleon
  (root) => {
    const sea = M(0x0284c7, 0.2, 0.15),
      foam = M(0x38bdf8, 0.25, 0.1),
      wood = M(0x78350f, 0.75, 0.05);
    const deckM = M(0xb45309, 0.7, 0),
      gold = M(0xfbbf24, 0.25, 0.8),
      sailM = M(0xfef9c3, 0.65, 0, 0, 1, true);
    const waves = [];
    for (let i = 0; i < 3; i++) {
      waves.push(
        add(root, C(0.65, 0.65, 7.6, 12), i === 1 ? foam : sea, 0, 0.65, -2.1 + i * 2.1, 0, 0, PI / 2),
      );
    }

    const ship = grp(root, 0, 1.5, 0);
    add(ship, C(2.1, 1.45, 5.2, 12), wood, 0, 0.9, -0.3, PI / 2, 0, 0, 1.0, 1.0, 0.78);
    add(ship, N(1.9, 2.1, 10), wood, 0, 1.15, 2.9, PI / 2, 0, 0, 1.0, 1.0, 0.72);
    add(ship, C(0.12, 0.22, 2.5, 8), wood, 0, 2.35, 3.9, 1.15);
    add(ship, S(0.45, 10, 8), gold, 0, 1.95, 3.7);
    add(ship, B(3.5, 0.28, 5.2), deckM, 0, 2.05, -0.35);
    add(ship, B(3.2, 1.9, 2.2), wood, 0, 3.05, -2.1);
    add(ship, B(0.85, 0.75, 0.14), M(0xfde047, 0.2, 0, 0xf59e0b), -0.75, 3.2, -3.22);
    add(ship, B(0.85, 0.75, 0.14), M(0xfde047, 0.2, 0, 0xf59e0b), 0.75, 3.2, -3.22);
    add(ship, B(0.24, 1.35, 0.9), wood, 0, 0.55, -3.2);

    for (const s of [-1, 1])
      for (const z of [-0.5, 1.1]) {
        add(ship, C(0.2, 0.24, 0.95, 8), M(0x1e293b, 0.35, 0.7), s * 1.95, 1.5, z, 0, 0, PI / 2);
      }
    const cPuffL = add(ship, S(0.45, 8, 6), M(0xf1f5f9, 0.85, 0, 0, 0.8), -2.6, 1.5, 1.1);
    const cPuffR = add(ship, S(0.45, 8, 6), M(0xf1f5f9, 0.85, 0, 0, 0.8), 2.6, 1.5, -0.5);

    add(ship, C(0.18, 0.24, 9.2, 10), wood, 0, 6.5, -0.2);
    add(ship, C(0.14, 0.18, 6.8, 10), wood, 0, 5.3, 1.75);
    add(ship, C(0.12, 0.12, 4.9, 8), wood, 0, 8.2, -0.2, 0, 0, PI / 2);
    add(ship, C(0.1, 0.1, 3.6, 8), wood, 0, 6.7, 1.75, 0, 0, PI / 2);

    const sailA = add(ship, C(2.3, 2.3, 4.2, 12, 1, true, -0.8, 1.6), sailM, 0, 6.2, -1.65);
    const sailB = add(ship, C(1.75, 1.75, 3.0, 12, 1, true, -0.8, 1.6), sailM, 0, 5.2, 0.65);

    const blk = M(0x111827, 0.7, 0);
    add(ship, S(0.55, 10, 8), blk, 0, 5.35, 2.45, 0, 0, 0, 1, 1.05, 0.25);
    add(ship, B(1.55, 0.18, 0.14), blk, 0, 4.8, 2.45, 0, 0, 0.45);
    add(ship, B(1.55, 0.18, 0.14), blk, 0, 4.8, 2.45, 0, 0, -0.45);
    add(ship, C(0.68, 0.55, 0.75, 10), wood, 0, 9.5, -0.2);
    const flag = grp(ship, 0, 11.0, -0.2);
    add(flag, B(1.85, 0.95, 0.1), M(0xdc2626, 0.5, 0), 0.95, 0, 0);
    const lant = add(ship, C(0.24, 0.18, 0.55, 8), M(0xfde047, 0.2, 0, 0xffaa00), 0, 2.0, 4.75);

    return (t) => {
      waves.forEach((w, i) => {
        w.position.y = 0.62 + Math.sin(t * 2.5 + i * 1.7) * 0.22;
      });
      ship.position.y = 1.55 + Math.sin(t * 2.1) * 0.35;
      ship.rotation.z = Math.sin(t * 1.7) * 0.11;
      ship.rotation.x = Math.cos(t * 1.4) * 0.08;
      sailA.scale.z = 1 + Math.sin(t * 3.1) * 0.14;
      sailB.scale.z = 1 + Math.cos(t * 3.1) * 0.14;
      flag.rotation.y = Math.sin(t * 6.5) * 0.45;
      lant.rotation.z = Math.sin(t * 3.2) * 0.35;
      const f1 = (t * 0.8) % 1;
      cPuffL.position.x = -2.4 - f1 * 1.6;
      cPuffL.scale.setScalar(0.25 + f1 * 1.1);
      cPuffL.visible = f1 < 0.55;
      const f2 = (t * 0.8 + 0.5) % 1;
      cPuffR.position.x = 2.4 + f2 * 1.6;
      cPuffR.scale.setScalar(0.25 + f2 * 1.1);
      cPuffR.visible = f2 < 0.55;
    };
  },

  // Haunted forklift
  (root) => {
    const orange = M(0xff8323),
      dark = M(0x231d32),
      steam = M(0x63fff7, 0.2, 0.1, 0x206766, 0.8),
      fork = grp(root),
      driver = grp(root, 0, 4, 0);
    add(root, B(5, 2.4, 5), orange, 0, 2, 0);
    for (const s of [-1, 1]) {
      for (const z of [-1.6, 1.6]) add(root, C(1.15, 1.15, 0.9), dark, s * 2.3, 1.2, z, 0, 0, PI / 2);
      add(root, B(0.42, 9, 0.45), dark, s * 1.55, 4.5, 2.65);
      add(fork, B(0.42, 1.8, 0.6), orange, s * 1.55, 0.8, 3);
      add(fork, B(0.6, 0.3, 3.4), dark, s * 1.55, 0, 4.4);
      add(driver, S(0.27), dark, s * 0.6, 1.6, 1.5);
    }
    add(driver, S(1.6), steam, 0, 1.4, 0);
    add(driver, C(1.6, 1.8, 1.6), steam, 0, 0.5, 0);
    add(driver, C(1.64, 1.72, 0.55), orange, 0, 2.65, 0);
    add(fork, B(4, 2.7, 2.6), M(0xcd9255), 0, 1.56, 4.25);
    add(fork, B(0.56, 2.74, 2.62), M(0xffecb5), 0, 1.56, 4.25);
    return (t) => {
      fork.position.y = 4 + 3 * Math.sin(t);
      driver.position.y = 4 + 0.6 * Math.cos(3 * t);
      driver.rotation.y = Math.sin(t) * 0.65;
    };
  },
];
export function spectacle(index) {
  const root = new T.Group();
  const tick = BUILDERS[index](root);
  return { root, tick };
}
