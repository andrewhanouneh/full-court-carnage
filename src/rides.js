import * as T from 'three';

const G = new Map();
const M = new Map();
const PI = Math.PI;
const HPI = PI * 0.5;
const k = (...a) => a.map((v) => (typeof v === 'number' ? Math.round(v * 1e4) : v)).join(',');

const geo = (key, fn) => {
  let g = G.get(key);
  if (!g) {
    g = fn();
    G.set(key, g);
  }
  return g;
};

const box = (w, h, d) => geo(k('b', w, h, d), () => new T.BoxGeometry(w, h, d));
const cyl = (rt, rb, h, s = 10) => geo(k('c', rt, rb, h, s), () => new T.CylinderGeometry(rt, rb, h, s));
const sph = (r, ws = 10, hs = 8) => geo(k('s', r, ws, hs), () => new T.SphereGeometry(r, ws, hs));
const cone = (r, h, s = 8) => geo(k('n', r, h, s), () => new T.ConeGeometry(r, h, s));
const tor = (r, t, rs = 6, ts = 12) => geo(k('t', r, t, rs, ts), () => new T.TorusGeometry(r, t, rs, ts));
const oct = (r) => geo(k('o', r), () => new T.OctahedronGeometry(r, 0));
const dod = (r) => geo(k('d', r), () => new T.DodecahedronGeometry(r, 0));
const pln = (w, h) => geo(k('p', w, h), () => new T.PlaneGeometry(w, h));

const mat = (hex, r = 0.55, m = 0.1, em = 0, ei = 0, op = 1, dbl = false) => {
  const key = k('m', hex, r, m, em, ei, op, dbl ? 1 : 0);
  let v = M.get(key);
  if (!v) {
    v = new T.MeshStandardMaterial({
      color: hex,
      roughness: r,
      metalness: m,
      emissive: em,
      emissiveIntensity: ei,
      flatShading: true,
      transparent: op < 1,
      opacity: op,
      side: dbl ? T.DoubleSide : T.FrontSide,
    });
    M.set(key, v);
  }
  return v;
};

const add = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.scale.set(sx, sy, sz);
  o.castShadow = true;
  o.receiveShadow = true;
  p.add(o);
  return o;
};

const grp = (p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.set(rx, ry, rz);
  p.add(g);
  return g;
};

const mkClock = () => {
  let prev = null;
  let dist = 0;
  return (time, speed) => {
    const t = Number.isFinite(time) ? time : 0;
    const s = Math.max(0, Math.min(1, Number.isFinite(speed) ? speed : 0));
    if (prev === null || t < prev || t - prev > 0.25) dist = t * s * 6.5;
    else dist += (t - prev) * s * 6.5;
    prev = t;
    return { t, s, d: dist };
  };
};

const mkWheel = (p, r, w, tireM, rimM, x, y, z, spokeM = null) => {
  const g = grp(p, x, y, z);
  add(g, cyl(r, r, w, 12), tireM, 0, 0, 0, 0, 0, HPI);
  add(g, cyl(r * 0.56, r * 0.56, w + 0.02, 8), rimM, 0, 0, 0, 0, 0, HPI);
  if (spokeM) add(g, box(w + 0.04, r * 1.1, r * 0.22), spokeM);
  g.userData.r = r;
  return g;
};

const mkFlame = (p, r, h, x, y, z, rx = -HPI) => {
  const g = grp(p, x, y, z, rx, 0, 0);
  add(g, cone(r, h, 8), mat(0xff6b1a, 0.3, 0, 0xff5500, 1.4, 0.88), 0, h * 0.5, 0);
  add(g, cone(r * 0.55, h * 0.65, 6), mat(0xfff07a, 0.2, 0, 0xffee55, 1.8, 0.95), 0, h * 0.32, 0);
  return g;
};

const mkBasketBall = (p, r, x, y, z) => {
  const g = grp(p, x, y, z);
  const seam = mat(0x1b1b22, 0.7, 0.05);
  add(g, sph(r, 12, 10), mat(0xf46d1e, 0.55, 0.05));
  add(g, tor(r * 0.99, r * 0.055, 5, 16), seam, 0, 0, 0, HPI, 0, 0);
  add(g, tor(r * 0.99, r * 0.055, 5, 16), seam, 0, 0, 0, 0, HPI, 0);
  return g;
};

// ============================================================================
// 12 ARCADE VEHICLES — rideRig(0..11)
// Ground origin y=0, facing +Z, ~2m wide, 3m long, 1.65m tall, <=50 meshes
// ============================================================================

function ride0() {
  // 0: Weaponized Mobility Scooter
  const root = new T.Group();
  const body = grp(root);
  const red = mat(0xe52b3c, 0.38, 0.2);
  const cream = mat(0xf4ead2, 0.5, 0.05);
  const steel = mat(0x636c7a, 0.35, 0.75);
  const dark = mat(0x22262e, 0.82, 0.1);
  const chrome = mat(0xdde4ec, 0.2, 0.85);
  const vinyl = mat(0x8c2d19, 0.65, 0.05);
  const glow = mat(0xfff4b0, 0.2, 0, 0xffee88, 1.4);
  const brass = mat(0xd9a738, 0.35, 0.7);
  const olive = mat(0x475c38, 0.65, 0.2);

  add(body, box(1.12, 0.16, 2.35), red, 0, 0.3, -0.05);
  add(body, box(0.96, 0.06, 1.45), dark, 0, 0.4, 0.18);
  add(body, box(1.16, 0.28, 0.85), red, 0, 0.5, -0.82);
  add(body, box(1.24, 0.12, 0.22), chrome, 0, 0.28, 1.24);
  add(body, box(1.24, 0.12, 0.2), chrome, 0, 0.28, -1.28);

  add(body, cyl(0.11, 0.14, 0.38, 8), steel, 0, 0.62, -0.58);
  add(body, box(0.84, 0.16, 0.76), vinyl, 0, 0.82, -0.58);
  add(body, box(0.82, 0.66, 0.16), vinyl, 0, 1.18, -0.92, -0.14);
  add(body, box(0.46, 0.22, 0.14), cream, 0, 1.56, -0.98);
  add(body, box(0.12, 0.09, 0.68), dark, -0.46, 0.98, -0.55);
  add(body, box(0.12, 0.09, 0.68), dark, 0.46, 0.98, -0.55);

  const steer = grp(body, 0, 0.38, 0.88);
  add(steer, cyl(0.06, 0.08, 0.92, 8), cream, 0, 0.44, -0.1, -0.22);
  add(steer, box(0.92, 0.09, 0.1), chrome, 0, 0.88, -0.2);
  add(steer, cyl(0.055, 0.055, 0.22, 8), dark, -0.42, 0.88, -0.2, 0, 0, HPI);
  add(steer, cyl(0.055, 0.055, 0.22, 8), dark, 0.42, 0.88, -0.2, 0, 0, HPI);
  add(steer, box(0.68, 0.4, 0.42), cream, 0, 0.62, 0.18);
  add(steer, sph(0.12, 8, 6), glow, 0, 0.82, 0.34);
  add(steer, sph(0.14, 8, 6), mat(0xf46d1e, 0.5, 0), -0.15, 0.88, 0.18);
  add(steer, sph(0.14, 8, 6), mat(0xf46d1e, 0.5, 0), 0.15, 0.88, 0.22);

  const guns = [];
  for (const s of [-1, 1]) {
    add(body, box(0.24, 0.16, 0.34), olive, s * 0.72, 0.68, -0.25);
    add(body, box(0.2, 0.26, 0.34), brass, s * 0.72, 0.52, -0.28);
    const bar = grp(body, s * 0.86, 0.72, 0.15);
    add(bar, cyl(0.11, 0.11, 0.22, 8), steel, 0, 0, -0.32, HPI);
    for (let j = 0; j < 4; j++) {
      const a = j * HPI;
      add(bar, cyl(0.032, 0.032, 1.05, 6), dark, Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.22, HPI);
    }
    add(bar, cyl(0.105, 0.105, 0.08, 8), brass, 0, 0, 0.56, HPI);
    guns.push(bar);
  }

  add(body, box(0.62, 0.34, 0.36), olive, 0, 1.28, -1.16, 0.15);
  add(body, cone(0.09, 0.22, 6), red, -0.16, 1.32, -0.95, HPI);
  add(body, cone(0.09, 0.22, 6), red, 0.16, 1.32, -0.95, HPI);

  const flag = grp(body, -0.52, 0.66, -1.14);
  add(flag, cyl(0.02, 0.025, 1.04, 6), chrome, 0, 0.52, 0);
  add(flag, cone(0.18, 0.38, 4), mat(0xff7700, 0.4, 0), 0, 0.96, -0.18, -HPI);

  const flPiv = grp(root, -0.66, 0.26, 0.92);
  const frPiv = grp(root, 0.66, 0.26, 0.92);
  const wFL = mkWheel(flPiv, 0.26, 0.18, dark, chrome, 0, 0, 0, red);
  const wFR = mkWheel(frPiv, 0.26, 0.18, dark, chrome, 0, 0, 0, red);
  const wRL = mkWheel(root, 0.32, 0.24, dark, chrome, -0.7, 0.32, -0.84, red);
  const wRR = mkWheel(root, 0.32, 0.24, dark, chrome, 0.7, 0.32, -0.84, red);
  const wheels = [wFL, wFR, wRL, wRR];

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s, d } = clk(time, speed);
      for (const w of wheels) w.rotation.x = d / w.userData.r;
      const turn = Math.sin(t * 2.2) * (0.14 + s * 0.16);
      steer.rotation.y = turn;
      flPiv.rotation.y = turn;
      frPiv.rotation.y = turn;
      for (const g of guns) g.rotation.z = t * (4 + s * 22);
      body.position.y = Math.sin(t * (10 + s * 10)) * (0.015 + s * 0.025);
      body.rotation.x = -s * 0.06 + Math.sin(t * 9) * 0.015;
      body.rotation.z = -turn * 0.25;
      flag.rotation.x = -0.15 - s * 0.55 + Math.sin(t * 14) * 0.12;
    },
  };
}

function ride1() {
  // 1: Basketball Tire Monster Truck
  const root = new T.Group();
  const body = grp(root);
  const cyan = mat(0x16b8e8, 0.35, 0.25);
  const mag = mat(0xf02e88, 0.4, 0.15);
  const dark = mat(0x20232b, 0.7, 0.3);
  const chrome = mat(0xe0e8f0, 0.18, 0.88);
  const glass = mat(0x18344a, 0.15, 0.5);
  const yel = mat(0xffd22b, 0.35, 0.2);
  const glow = mat(0xfff08a, 0.2, 0, 0xffdd44, 1.5);
  const red = mat(0xe63232, 0.45, 0.2);

  add(body, box(1.16, 0.2, 2.25), dark, 0, 0.76, 0);
  add(body, box(1.42, 0.42, 2.55), cyan, 0, 1.04, 0.02);
  add(body, box(1.46, 0.12, 2.58), mag, 0, 1.08, 0.02);
  add(body, box(1.26, 0.44, 1.08), cyan, 0, 1.44, -0.08);
  add(body, box(1.18, 0.32, 0.08), glass, 0, 1.44, 0.44, -0.2);
  add(body, box(1.28, 0.28, 0.82), glass, 0, 1.44, -0.08);
  add(body, box(1.14, 0.18, 0.34), chrome, 0, 1.0, 1.34);
  add(body, box(0.24, 0.2, 0.12), glow, -0.46, 1.12, 1.3);
  add(body, box(0.24, 0.2, 0.12), glow, 0.46, 1.12, 1.3);

  add(body, box(1.12, 0.07, 0.09), dark, 0, 1.72, 0.18);
  for (let j = -1.5; j <= 1.5; j += 1) add(body, sph(0.085, 8, 6), glow, j * 0.28, 1.76, 0.22);

  add(body, cyl(0.07, 0.07, 0.85, 8), chrome, -0.62, 1.42, -0.74, -0.12);
  add(body, cyl(0.07, 0.07, 0.85, 8), chrome, 0.62, 1.42, -0.74, -0.12);
  add(body, box(1.24, 0.09, 0.32), mag, 0, 1.46, -1.26, 0.28);
  add(body, tor(0.24, 0.035, 6, 12), red, 0, 1.38, -1.44, HPI);

  const puffs = [
    add(body, dod(0.14), mat(0xd8e0ea, 0.85, 0, 0, 0, 0.72), -0.62, 1.9, -0.82),
    add(body, dod(0.14), mat(0xd8e0ea, 0.85, 0, 0, 0, 0.72), 0.62, 1.9, -0.82),
  ];

  const wheels = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(body, cyl(0.07, 0.07, 0.36, 8), yel, sx * 0.56, 0.6, sz * 0.88);
      add(body, cyl(0.045, 0.045, 0.38, 6), red, sx * 0.44, 0.62, sz * 0.88, 0, 0, sx * 0.2);
      const wg = grp(root, sx * 0.84, 0.52, sz * 0.92);
      const bb = mkBasketBall(wg, 0.52, 0, 0, 0);
      bb.scale.set(0.72, 1, 1);
      add(wg, cyl(0.18, 0.18, 0.42, 8), chrome, 0, 0, 0, 0, 0, HPI);
      wg.userData.r = 0.52;
      wheels.push(wg);
    }
  }
  add(root, cyl(0.07, 0.07, 1.5, 8), dark, 0, 0.52, 0.92, 0, 0, HPI);
  add(root, cyl(0.07, 0.07, 1.5, 8), dark, 0, 0.52, -0.92, 0, 0, HPI);

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s, d } = clk(time, speed);
      for (const w of wheels) w.rotation.x = d / w.userData.r;
      body.position.y = Math.sin(t * (7 + s * 9)) * (0.04 + s * 0.06);
      body.rotation.z = Math.sin(t * (3.5 + s * 4)) * (0.04 + s * 0.06);
      body.rotation.x = -s * 0.08 + Math.cos(t * 8) * 0.02;
      puffs.forEach((p, idx) => {
        const ph = (t * (2.5 + s * 4) + idx * 0.5) % 1;
        p.position.y = 1.82 + ph * 0.42;
        p.position.z = -0.82 - ph * (0.2 + s * 0.5);
        const sc = 0.5 + ph * (0.7 + s * 0.6);
        p.scale.setScalar(sc);
      });
    },
  };
}

function ride2() {
  // 2: Rocket Shopping Cart
  const root = new T.Group();
  const body = grp(root);
  const wire = mat(0xd4dce6, 0.22, 0.85);
  const red = mat(0xf02c3a, 0.4, 0.15);
  const yel = mat(0xffd026, 0.4, 0.15);
  const dark = mat(0x232730, 0.75, 0.25);
  const blue = mat(0x2878ff, 0.4, 0.2);

  add(body, box(1.22, 0.07, 2.05), wire, 0, 0.34, 0.08);
  add(body, box(1.32, 0.14, 0.22), red, 0, 0.36, 1.16);
  add(body, cyl(0.04, 0.04, 0.96, 6), wire, -0.56, 0.74, -0.84, -0.18);
  add(body, cyl(0.04, 0.04, 0.96, 6), wire, 0.56, 0.74, -0.84, -0.18);
  add(body, cyl(0.04, 0.04, 0.54, 6), wire, -0.52, 0.58, 0.84, 0.16);
  add(body, cyl(0.04, 0.04, 0.54, 6), wire, 0.52, 0.58, 0.84, 0.16);

  add(body, box(1.28, 0.08, 1.92), wire, 0, 0.78, 0.16);
  add(body, box(1.38, 0.08, 2.06), red, 0, 1.38, 0.2);
  for (const sx of [-1, 1]) {
    add(body, box(0.06, 0.62, 1.96), wire, sx * 0.66, 1.08, 0.18, 0, 0, -sx * 0.1);
    for (let z = -0.6; z <= 0.9; z += 0.5)
      add(body, box(0.05, 0.62, 0.06), wire, sx * 0.66, 1.08, z, 0, 0, -sx * 0.1);
  }
  add(body, box(1.26, 0.62, 0.07), wire, 0, 1.08, 1.18, 0.14);
  add(body, box(1.32, 0.56, 0.07), wire, 0, 1.08, -0.82, -0.12);
  add(body, cyl(0.055, 0.055, 1.34, 8), red, 0, 1.56, -0.98, 0, 0, HPI);
  add(body, cone(0.32, 0.58, 8), red, 0, 1.04, 1.46, HPI);

  const cargo = grp(body, 0, 0.98, 0.25);
  mkBasketBall(cargo, 0.24, -0.22, 0.12, 0.25);
  add(cargo, box(0.38, 0.34, 0.32), blue, 0.24, 0.1, 0.22, 0, 0.25);
  add(cargo, box(0.34, 0.42, 0.28), yel, 0.04, 0.14, -0.26, 0, -0.2);

  const flames = [];
  const rPos = [
    [0, 1.02, -1.12, 0.22],
    [-0.78, 0.88, -0.82, 0.17],
    [0.78, 0.88, -0.82, 0.17],
  ];
  for (const [rx, ry, rz, rr] of rPos) {
    add(body, cyl(rr, rr * 1.05, 1.05, 10), red, rx, ry, rz, HPI);
    add(body, cyl(rr * 1.06, rr * 1.06, 0.16, 10), yel, rx, ry, rz + 0.18, HPI);
    add(body, cone(rr, 0.32, 10), yel, rx, ry, rz + 0.68, HPI);
    add(body, cyl(rr * 0.82, rr * 0.95, 0.18, 10), dark, rx, ry, rz - 0.58, HPI);
    flames.push(mkFlame(body, rr * 0.85, 0.72, rx, ry, rz - 0.66, -HPI));
  }

  const casters = [];
  const wheels = [];
  for (const [cx, cz, front] of [
    [-0.56, 0.96, 1],
    [0.56, 0.96, 1],
    [-0.56, -0.86, 0],
    [0.56, -0.86, 0],
  ]) {
    const piv = grp(root, cx, 0.17, cz);
    add(piv, box(0.1, 0.18, 0.12), wire, 0, 0.08, 0);
    wheels.push(mkWheel(piv, 0.17, 0.11, dark, red, 0, 0, -0.04));
    if (front) casters.push(piv);
  }

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s, d } = clk(time, speed);
      for (const w of wheels) w.rotation.x = d / w.userData.r;
      casters.forEach((c, i) => {
        c.rotation.y = Math.sin(t * (14 + s * 16) + i * 2.1) * (0.1 + s * 0.32);
      });
      body.rotation.x = -s * 0.14 + Math.sin(t * 16) * 0.015;
      body.position.y = Math.sin(t * 18) * (0.01 + s * 0.025);
      cargo.position.y = 0.98 + Math.abs(Math.sin(t * (6 + s * 10))) * (0.02 + s * 0.12);
      cargo.rotation.z = Math.sin(t * 9) * s * 0.08;
      flames.forEach((f, i) => {
        const sc = 0.35 + s * 1.15 + Math.sin(t * 36 + i * 2) * (0.08 + s * 0.18);
        f.scale.set(0.8 + s * 0.3, sc, 0.8 + s * 0.3);
      });
    },
  };
}

function ride3() {
  // 3: Attack Copter
  const root = new T.Group();
  const hull = grp(root, 0, 0.12, 0);
  const olive = mat(0x4d623b, 0.55, 0.25);
  const dark = mat(0x23292f, 0.5, 0.55);
  const yel = mat(0xf7c52b, 0.38, 0.2);
  const glass = mat(0x3ad6f5, 0.15, 0.4, 0x105570, 0.35, 0.84);
  const red = mat(0xff3333, 0.25, 0.1, 0xff2222, 1.3);
  const grn = mat(0x28ee60, 0.25, 0.1, 0x18dd44, 1.3);

  add(hull, cyl(0.05, 0.05, 2.25, 8), dark, -0.68, 0.05, 0.05, HPI);
  add(hull, cyl(0.05, 0.05, 2.25, 8), dark, 0.68, 0.05, 0.05, HPI);
  for (const sx of [-1, 1]) {
    add(hull, cyl(0.04, 0.04, 0.48, 6), dark, sx * 0.56, 0.28, 0.45, 0, 0, sx * 0.42);
    add(hull, cyl(0.04, 0.04, 0.48, 6), dark, sx * 0.56, 0.28, -0.45, 0, 0, sx * 0.42);
  }

  add(hull, box(0.92, 0.68, 1.65), olive, 0, 0.78, 0.18);
  add(hull, cone(0.46, 0.66, 6), olive, 0, 0.72, 1.28, HPI);
  add(hull, sph(0.45, 10, 8), glass, 0, 0.98, 0.58, 0, 0, 0, 0.96, 0.78, 1.35);
  add(hull, box(0.84, 0.12, 0.16), yel, 0, 0.54, 1.05);

  add(hull, cyl(0.18, 0.3, 1.28, 8), olive, 0, 0.86, -1.04, HPI);
  add(hull, box(0.1, 0.58, 0.38), olive, 0, 1.06, -1.52, -0.22);
  add(hull, box(0.12, 0.14, 0.34), yel, 0, 1.26, -1.56);

  add(hull, box(2.04, 0.12, 0.46), olive, 0, 0.78, 0.12);
  for (const sx of [-1, 1]) {
    add(hull, cyl(0.15, 0.15, 0.66, 8), dark, sx * 0.82, 0.62, 0.14, HPI);
    add(hull, cyl(0.12, 0.12, 0.1, 8), red, sx * 0.82, 0.62, 0.49, HPI);
    add(hull, sph(0.065, 6, 6), sx < 0 ? red : grn, sx * 1.04, 0.82, 0.12);
  }

  const turret = grp(hull, 0, 0.44, 1.12);
  add(turret, sph(0.15, 8, 6), dark);
  add(turret, cyl(0.04, 0.04, 0.52, 6), dark, 0, -0.02, 0.32, HPI);

  const mainR = grp(hull, 0, 1.48, 0.12);
  add(mainR, cyl(0.08, 0.11, 0.34, 8), dark, 0, -0.14, 0);
  add(mainR, cyl(0.14, 0.14, 0.1, 8), yel, 0, 0.03, 0);
  for (let j = 0; j < 4; j++) {
    const a = j * HPI;
    const b = grp(mainR, 0, 0.02, 0, 0, a, 0);
    add(b, box(0.13, 0.025, 1.16), dark, 0, 0, 0.62);
    add(b, box(0.14, 0.03, 0.18), yel, 0, 0, 1.12);
  }

  const tailR = grp(hull, 0.14, 1.18, -1.56);
  add(tailR, box(0.03, 0.56, 0.08), dark);
  add(tailR, box(0.03, 0.08, 0.56), dark);

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s } = clk(time, speed);
      mainR.rotation.y = t * (12 + s * 16);
      tailR.rotation.x = t * (18 + s * 20);
      hull.position.y = 0.14 + s * 0.14 + Math.sin(t * 3.6) * 0.06;
      hull.rotation.x = 0.03 + s * 0.18 + Math.sin(t * 2.8) * 0.025;
      hull.rotation.z = Math.sin(t * 2.1) * (0.04 + s * 0.07);
      turret.rotation.y = Math.sin(t * 2.6) * 0.55;
    },
  };
}

function ride4() {
  // 4: Rideable Dinosaur
  const root = new T.Group();
  const body = grp(root, 0, 0.92, 0);
  const grn = mat(0x2fb350, 0.58, 0.05);
  const lime = mat(0x88db48, 0.6, 0.05);
  const belly = mat(0xf2e49b, 0.65, 0.02);
  const org = mat(0xff6b24, 0.45, 0.05);
  const leather = mat(0x7c4120, 0.65, 0.08);
  const gold = mat(0xf4c430, 0.3, 0.7);
  const white = mat(0xf7f7f0, 0.4, 0.05);
  const dark = mat(0x1b1e24, 0.5, 0.1);

  add(body, box(0.92, 0.64, 1.24), grn, 0, 0, -0.04);
  add(body, box(0.72, 0.24, 1.14), belly, 0, -0.26, 0);
  add(body, box(0.76, 0.16, 0.64), leather, 0, 0.36, -0.05);
  add(body, box(0.78, 0.2, 0.16), leather, 0, 0.44, -0.34);
  add(body, cyl(0.035, 0.035, 0.72, 6), gold, 0, 0.48, 0.24, 0, 0, HPI);

  for (let j = 0; j < 4; j++) add(body, cone(0.11, 0.24, 4), org, 0, 0.38 - j * 0.02, -0.45 - j * 0.26);

  const tail = grp(body, 0, 0.04, -0.62);
  add(tail, box(0.56, 0.42, 0.58), grn, 0, 0, -0.28);
  add(tail, cone(0.24, 0.78, 6), lime, 0, -0.04, -0.84, -HPI);

  const neck = grp(body, 0, 0.24, 0.56);
  add(neck, box(0.52, 0.52, 0.48), grn, 0, 0.2, 0.16, 0.3);
  const head = grp(neck, 0, 0.42, 0.42);
  add(head, box(0.62, 0.36, 0.84), grn, 0, 0.08, 0.24);
  add(head, box(0.56, 0.09, 0.76), lime, 0, 0.26, 0.22);
  add(head, sph(0.09, 8, 6), gold, -0.3, 0.16, 0.18);
  add(head, sph(0.09, 8, 6), gold, 0.3, 0.16, 0.18);
  add(head, sph(0.045, 6, 6), dark, -0.35, 0.16, 0.21);
  add(head, sph(0.045, 6, 6), dark, 0.35, 0.16, 0.21);
  for (const sx of [-1, 1]) add(head, cone(0.055, 0.14, 4), white, sx * 0.22, -0.1, 0.5, PI);

  const jaw = grp(head, 0, -0.06, 0.02);
  add(jaw, box(0.54, 0.16, 0.76), belly, 0, -0.08, 0.28);
  for (const sx of [-1, 1]) add(jaw, cone(0.045, 0.12, 4), white, sx * 0.2, 0.04, 0.54);

  const arms = [];
  for (const sx of [-1, 1]) {
    const a = grp(body, sx * 0.52, -0.04, 0.5);
    add(a, box(0.14, 0.3, 0.14), lime, 0, -0.12, 0.06, 0.5);
    add(a, box(0.12, 0.12, 0.18), white, 0, -0.24, 0.16);
    arms.push(a);
  }

  const legs = [];
  for (const sx of [-1, 1]) {
    const hip = grp(root, sx * 0.58, 0.86, -0.06);
    add(hip, box(0.32, 0.5, 0.44), grn, 0, -0.22, 0);
    add(hip, box(0.24, 0.44, 0.24), lime, 0, -0.58, -0.08, 0.22);
    add(hip, box(0.34, 0.14, 0.52), grn, 0, -0.79, 0.08);
    add(hip, cone(0.06, 0.18, 4), white, 0, -0.79, 0.4, HPI);
    legs.push(hip);
  }

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s } = clk(time, speed);
      const cyc = t * (4 + s * 8);
      const amp = 0.06 + s * 0.52;
      legs[0].rotation.x = Math.sin(cyc) * amp;
      legs[1].rotation.x = -Math.sin(cyc) * amp;
      body.position.y = 0.92 + Math.abs(Math.sin(cyc)) * (0.02 + s * 0.12);
      body.rotation.x = s * 0.12 + Math.sin(cyc * 2) * 0.03;
      body.rotation.z = Math.sin(cyc) * (0.02 + s * 0.06);
      tail.rotation.y = Math.sin(cyc + 1.1) * (0.16 + s * 0.34);
      jaw.rotation.x = 0.1 + Math.abs(Math.sin(t * (2.6 + s * 5))) * (0.2 + s * 0.26);
      neck.rotation.x = Math.sin(cyc * 2) * (0.04 + s * 0.08);
      arms[0].rotation.x = 0.3 + Math.sin(cyc + 0.5) * 0.4;
      arms[1].rotation.x = 0.3 - Math.sin(cyc + 0.5) * 0.4;
    },
  };
}

function ride5() {
  // 5: Mechanical Chicken
  const root = new T.Group();
  const body = grp(root, 0, 0.88, 0);
  const white = mat(0xf0ece2, 0.35, 0.3);
  const brass = mat(0xd89b32, 0.3, 0.78);
  const steel = mat(0x5d6775, 0.38, 0.72);
  const red = mat(0xee2e3d, 0.4, 0.1);
  const org = mat(0xff8c1a, 0.4, 0.2);
  const cyan = mat(0x38f2ff, 0.2, 0.1, 0x18d4ff, 1.5);
  const leather = mat(0x6e3a1e, 0.65, 0.1);

  add(body, sph(0.66, 12, 10), white, 0, 0.04, -0.02, 0, 0, 0, 1.02, 0.86, 1.38);
  add(body, tor(0.56, 0.055, 6, 14), brass, 0, 0.04, 0.04, 0, HPI, 0);
  add(body, cyl(0.24, 0.24, 0.12, 10), cyan, 0, 0.04, 0.84, HPI);
  add(body, box(0.64, 0.14, 0.58), leather, 0, 0.54, -0.08);
  add(body, cyl(0.03, 0.03, 0.34, 6), brass, -0.22, 0.68, 0.22, -0.3);
  add(body, cyl(0.03, 0.03, 0.34, 6), brass, 0.22, 0.68, 0.22, -0.3);

  const wings = [];
  for (const sx of [-1, 1]) {
    const w = grp(body, sx * 0.66, 0.14, 0.04);
    add(w, box(0.14, 0.46, 0.94), brass, sx * 0.08, -0.1, -0.06, 0, 0, sx * 0.15);
    add(w, box(0.16, 0.12, 0.84), steel, sx * 0.1, -0.26, -0.1);
    wings.push(w);
  }

  const tail = grp(body, 0, 0.26, -0.84);
  for (let j = -1; j <= 1; j++) {
    add(tail, box(0.14, 0.48, 0.26), j === 0 ? red : brass, j * 0.2, 0.22, -0.16, -0.45, 0, -j * 0.32);
  }

  const head = grp(body, 0, 0.36, 0.72);
  add(head, cyl(0.18, 0.24, 0.42, 8), steel, 0, 0.14, 0.08, 0.24);
  add(head, box(0.46, 0.42, 0.48), white, 0, 0.44, 0.16);
  for (let j = 0; j < 3; j++) add(head, box(0.1, 0.22 - j * 0.03, 0.14), red, 0, 0.72 - j * 0.02, 0.26 - j * 0.14);
  add(head, sph(0.085, 8, 6), cyan, -0.22, 0.48, 0.24);
  add(head, sph(0.085, 8, 6), cyan, 0.22, 0.48, 0.24);
  add(head, cone(0.14, 0.36, 4), org, 0, 0.44, 0.56, HPI);
  const beak = grp(head, 0, 0.34, 0.38);
  add(beak, cone(0.1, 0.28, 4), org, 0, -0.04, 0.14, HPI);
  add(head, sph(0.09, 6, 6), red, 0, 0.22, 0.42);

  const legs = [];
  const gears = [];
  for (const sx of [-1, 1]) {
    const leg = grp(root, sx * 0.44, 0.78, -0.04);
    add(leg, cyl(0.08, 0.07, 0.42, 8), steel, 0, -0.18, -0.08, 0.32);
    gears.push(add(leg, cyl(0.14, 0.14, 0.12, 8), brass, sx * 0.08, -0.38, -0.15, 0, 0, HPI));
    add(leg, cyl(0.06, 0.06, 0.42, 8), org, 0, -0.56, -0.04, -0.25);
    add(leg, box(0.32, 0.09, 0.44), org, 0, -0.73, 0.12);
    legs.push(leg);
  }

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s } = clk(time, speed);
      const cyc = t * (5 + s * 9);
      const amp = 0.08 + s * 0.48;
      legs[0].rotation.x = Math.sin(cyc) * amp;
      legs[1].rotation.x = -Math.sin(cyc) * amp;
      gears.forEach((g) => {
        g.rotation.x = t * (3 + s * 10);
      });
      body.position.y = 0.88 + Math.abs(Math.sin(cyc)) * (0.02 + s * 0.1);
      body.rotation.z = Math.sin(cyc) * (0.03 + s * 0.07);
      head.position.z = 0.72 + Math.sin(cyc * 2) * (0.04 + s * 0.1);
      beak.rotation.x = Math.abs(Math.sin(t * (4 + s * 6))) * 0.35;
      wings[0].rotation.z = -0.15 - Math.abs(Math.sin(cyc)) * (0.15 + s * 0.55);
      wings[1].rotation.z = 0.15 + Math.abs(Math.sin(cyc)) * (0.15 + s * 0.55);
      tail.rotation.x = Math.sin(cyc * 2) * 0.18;
    },
  };
}

function ride6() {
  // 6: Ice Cream Truck
  const root = new T.Group();
  const body = grp(root);
  const mint = mat(0x7ef0cf, 0.42, 0.1);
  const pink = mat(0xff77b4, 0.45, 0.08);
  const cream = mat(0xfff7e6, 0.45, 0.05);
  const waffle = mat(0xd99b43, 0.72, 0.02);
  const red = mat(0xf22e3e, 0.35, 0.1);
  const glass = mat(0x285b75, 0.15, 0.4);
  const dark = mat(0x242830, 0.8, 0.1);
  const chrome = mat(0xe6edf5, 0.18, 0.85);
  const glow = mat(0xfff4a8, 0.2, 0, 0xffee77, 1.4);

  add(body, box(1.76, 0.48, 2.86), pink, 0, 0.52, 0);
  add(body, box(1.74, 0.76, 2.74), mint, 0, 1.06, -0.04);
  add(body, box(1.78, 0.1, 2.8), cream, 0, 1.44, -0.04);
  add(body, box(1.56, 0.42, 0.08), glass, 0, 1.12, 1.34, -0.1);
  add(body, box(1.82, 0.14, 0.18), chrome, 0, 0.34, 1.48);
  add(body, box(1.82, 0.14, 0.16), chrome, 0, 0.34, -1.48);
  add(body, sph(0.11, 8, 6), glow, -0.64, 0.62, 1.44);
  add(body, sph(0.11, 8, 6), glow, 0.64, 0.62, 1.44);

  add(body, box(0.08, 0.48, 1.24), glass, 0.87, 1.08, -0.15);
  for (let j = 0; j < 5; j++) {
    add(body, box(0.32, 0.06, 0.25), j % 2 ? cream : red, 1.0, 1.34, -0.65 + j * 0.25, 0, 0, -0.45);
  }
  add(body, box(0.08, 0.42, 0.86), cream, -0.88, 1.08, -0.2);

  const coneSign = grp(body, 0, 1.48, 0.05);
  add(coneSign, cyl(0.28, 0.32, 0.08, 10), chrome, 0, 0.04, 0);
  add(coneSign, cone(0.24, 0.46, 8), waffle, 0, 0.28, 0, PI);
  add(coneSign, sph(0.23, 10, 8), pink, 0, 0.56, 0);
  add(coneSign, sph(0.18, 10, 8), cream, 0, 0.74, 0.03);
  add(coneSign, sph(0.075, 8, 6), red, 0, 0.92, 0.03);

  const horn = grp(body, -0.52, 1.56, 0.78);
  add(horn, cone(0.14, 0.28, 8), chrome, 0, 0, 0.12, -HPI);

  const wheels = [
    mkWheel(root, 0.34, 0.22, dark, cream, -0.88, 0.34, 0.88, pink),
    mkWheel(root, 0.34, 0.22, dark, cream, 0.88, 0.34, 0.88, pink),
    mkWheel(root, 0.34, 0.22, dark, cream, -0.88, 0.34, -0.88, pink),
    mkWheel(root, 0.34, 0.22, dark, cream, 0.88, 0.34, -0.88, pink),
  ];

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s, d } = clk(time, speed);
      for (const w of wheels) w.rotation.x = d / w.userData.r;
      coneSign.rotation.y = t * (2.2 + s * 3.5);
      const pulse = 1 + Math.sin(t * 9) * 0.12;
      horn.scale.set(pulse, pulse, 1);
      body.position.y = Math.abs(Math.sin(t * (5 + s * 7))) * (0.02 + s * 0.04);
      body.rotation.z = Math.sin(t * (3 + s * 4)) * (0.025 + s * 0.04);
      body.rotation.x = -s * 0.04;
    },
  };
}

function ride7() {
  // 7: Giant Hamster Ball
  const root = new T.Group();
  const shell = grp(root, 0, 0.86, 0);
  const glass = mat(0x7af4ff, 0.12, 0.1, 0x168aa0, 0.2, 0.42, true);
  const mag = mat(0xff3898, 0.38, 0.2);
  const yel = mat(0xffd838, 0.4, 0.15);
  const org = mat(0xff8a2b, 0.55, 0.05);
  const white = mat(0xfff5e4, 0.55, 0.05);
  const dark = mat(0x222630, 0.65, 0.25);
  const glow = mat(0xfff8b5, 0.2, 0, 0xffee66, 1.5);

  add(shell, sph(0.86, 16, 12), glass);
  add(shell, tor(0.86, 0.06, 6, 18), mag, 0, 0, 0, 0, HPI, 0);
  add(shell, tor(0.86, 0.045, 6, 18), yel, 0, 0, 0, HPI, 0, 0);
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * PI * 2;
    add(shell, box(0.24, 0.06, 0.08), yel, 0, Math.sin(a) * 0.84, Math.cos(a) * 0.84, a);
  }
  add(shell, cyl(0.24, 0.24, 0.08, 10), mag, -0.84, 0, 0, 0, 0, HPI);
  add(shell, cyl(0.24, 0.24, 0.08, 10), mag, 0.84, 0, 0, 0, 0, HPI);

  const cabin = grp(root, 0, 0.86, 0);
  add(cabin, cyl(0.05, 0.05, 1.78, 8), dark, 0, 0, 0, 0, 0, HPI);
  add(cabin, box(0.74, 0.14, 0.78), dark, 0, -0.36, -0.02);
  add(cabin, box(0.68, 0.56, 0.16), org, 0, -0.04, -0.36, -0.15);
  add(cabin, sph(0.18, 8, 6), org, -0.26, 0.34, -0.34);
  add(cabin, sph(0.18, 8, 6), org, 0.26, 0.34, -0.34);
  add(cabin, sph(0.1, 6, 6), white, -0.26, 0.34, -0.24);
  add(cabin, sph(0.1, 6, 6), white, 0.26, 0.34, -0.24);
  add(cabin, box(0.56, 0.2, 0.24), mag, 0, -0.04, 0.34);
  add(cabin, tor(0.16, 0.035, 6, 12), yel, 0, 0.08, 0.26);

  const ring = grp(root, 0, 0.86, 0);
  add(ring, box(0.14, 0.16, 1.56), dark, -0.96, 0, -0.12);
  add(ring, box(0.14, 0.16, 1.56), dark, 0.96, 0, -0.12);
  add(ring, box(2.06, 0.14, 0.18), mag, 0, 0, -0.98);
  add(ring, box(1.2, 0.22, 0.28), yel, 0, 0.22, -1.06, 0.25);
  add(ring, sph(0.11, 8, 6), glow, -0.96, 0.06, 0.68);
  add(ring, sph(0.11, 8, 6), glow, 0.96, 0.06, 0.68);

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s, d } = clk(time, speed);
      shell.rotation.x = d / 0.86;
      cabin.rotation.x = -s * 0.24 + Math.sin(t * 5) * 0.06;
      cabin.rotation.z = Math.sin(t * 2.8) * (0.06 + s * 0.1);
      ring.position.y = 0.86 + Math.sin(t * 7) * 0.025;
      ring.rotation.x = Math.sin(t * 4.5) * 0.04;
    },
  };
}

function ride8() {
  // 8: Armored School Bus with Roof Cannon
  const root = new T.Group();
  const body = grp(root);
  const busY = mat(0xffb81c, 0.42, 0.18);
  const armor = mat(0x4b535e, 0.48, 0.68);
  const dark = mat(0x21242b, 0.78, 0.2);
  const red = mat(0xe62932, 0.35, 0.15, 0xaa1111, 0.35);
  const glass = mat(0x1e3847, 0.2, 0.45);
  const glow = mat(0xfff099, 0.2, 0, 0xffdd55, 1.4);

  add(body, box(1.78, 0.92, 2.48), busY, 0, 0.86, -0.18);
  add(body, box(1.38, 0.56, 0.68), busY, 0, 0.68, 1.18);
  add(body, box(1.86, 0.28, 2.52), armor, 0, 0.48, -0.16);
  add(body, box(1.84, 0.08, 2.5), dark, 0, 0.78, -0.18);
  add(body, box(1.56, 0.36, 0.1), glass, 0, 1.06, 1.06, -0.12);
  add(body, box(1.82, 0.28, 2.02), glass, 0, 1.06, -0.2);
  for (let z = -1.0; z <= 0.65; z += 0.55) add(body, box(1.86, 0.34, 0.12), armor, 0, 1.06, z);

  add(body, box(0.92, 0.44, 0.34), armor, -0.46, 0.42, 1.56, 0, 0.32);
  add(body, box(0.92, 0.44, 0.34), armor, 0.46, 0.42, 1.56, 0, -0.32);
  add(body, sph(0.1, 8, 6), glow, -0.52, 0.74, 1.52);
  add(body, sph(0.1, 8, 6), glow, 0.52, 0.74, 1.52);
  add(body, sph(0.09, 6, 6), red, -0.58, 1.38, 0.92);
  add(body, sph(0.09, 6, 6), red, 0.58, 1.38, 0.92);

  const stopArm = grp(body, -0.92, 0.96, 0.72);
  add(stopArm, cyl(0.18, 0.18, 0.05, 8), red, -0.18, 0, 0, HPI);

  const turret = grp(body, 0, 1.34, -0.28);
  add(turret, cyl(0.46, 0.54, 0.32, 8), armor, 0, 0.16, 0);
  add(turret, box(0.32, 0.24, 0.42), busY, 0, 0.22, -0.28);
  const barrel = grp(turret, 0, 0.22, 0.32);
  add(barrel, cyl(0.1, 0.13, 1.15, 8), dark, 0, 0, 0.52, HPI);
  add(barrel, cyl(0.15, 0.15, 0.2, 8), armor, 0, 0, 1.08, HPI);

  const wheels = [
    mkWheel(root, 0.36, 0.24, dark, armor, -0.88, 0.36, 0.98, busY),
    mkWheel(root, 0.36, 0.24, dark, armor, 0.88, 0.36, 0.98, busY),
    mkWheel(root, 0.38, 0.3, dark, armor, -0.9, 0.38, -0.82, busY),
    mkWheel(root, 0.38, 0.3, dark, armor, 0.9, 0.38, -0.82, busY),
  ];

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s, d } = clk(time, speed);
      for (const w of wheels) w.rotation.x = d / w.userData.r;
      turret.rotation.y = Math.sin(t * 1.4) * 0.65;
      const fire = (t * 0.9) % 1;
      barrel.position.z = 0.32 - (fire < 0.15 ? Math.sin((fire / 0.15) * PI) * 0.24 : 0);
      stopArm.rotation.y = Math.sin(t * 3.2) * 0.45 + 0.45;
      body.position.y = Math.sin(t * (9 + s * 8)) * (0.015 + s * 0.025);
      body.rotation.x = -s * 0.04;
    },
  };
}

function ride9() {
  // 9: Jet Office Chair
  const root = new T.Group();
  const base = grp(root);
  const leather = mat(0x242730, 0.52, 0.15);
  const chrome = mat(0xe0e8f2, 0.18, 0.88);
  const jetM = mat(0x4c586b, 0.32, 0.76);
  const org = mat(0xff6b1c, 0.35, 0.3);
  const cyan = mat(0x2ef0ff, 0.2, 0.1, 0x16c8ff, 1.4);
  const red = mat(0xe6323e, 0.45, 0.1);

  add(base, cyl(0.11, 0.13, 0.38, 10), chrome, 0, 0.34, 0);
  const wheels = [];
  for (let j = 0; j < 5; j++) {
    const a = (j / 5) * PI * 2;
    const lx = Math.sin(a) * 0.68;
    const lz = Math.cos(a) * 0.68;
    add(base, box(0.09, 0.07, 0.72), chrome, lx * 0.5, 0.2, lz * 0.5, 0, a);
    wheels.push(mkWheel(base, 0.13, 0.1, leather, chrome, lx, 0.13, lz));
  }

  const chair = grp(root, 0, 0.54, 0);
  add(chair, box(1.06, 0.2, 0.96), leather, 0, 0.08, 0.04);
  add(chair, box(0.98, 0.94, 0.22), leather, 0, 0.62, -0.42, -0.14);
  add(chair, box(0.68, 0.26, 0.2), leather, 0, 1.12, -0.5);
  add(chair, box(0.14, 0.1, 0.78), leather, -0.58, 0.34, 0.02);
  add(chair, box(0.14, 0.1, 0.78), leather, 0.58, 0.34, 0.02);
  add(chair, box(0.08, 0.28, 0.1), chrome, -0.58, 0.18, -0.14);
  add(chair, box(0.08, 0.28, 0.1), chrome, 0.58, 0.18, -0.14);

  add(chair, box(0.64, 0.05, 0.38), chrome, 0, 0.36, 0.62);
  add(chair, box(0.46, 0.28, 0.04), cyan, 0, 0.52, 0.74, -0.22);
  add(chair, cyl(0.065, 0.055, 0.16, 8), red, 0.58, 0.46, 0.28);

  const fans = [];
  const flames = [];
  for (const sx of [-1, 1]) {
    const jg = grp(chair, sx * 0.84, 0.22, -0.08);
    add(jg, cyl(0.24, 0.2, 1.68, 10), jetM, 0, 0, 0, HPI);
    add(jg, cyl(0.25, 0.25, 0.24, 10), org, 0, 0, 0.42, HPI);
    add(jg, cyl(0.16, 0.21, 0.28, 10), leather, 0, 0, -0.92, HPI);
    const fan = grp(jg, 0, 0, 0.82);
    add(fan, box(0.38, 0.05, 0.04), chrome);
    add(fan, box(0.05, 0.38, 0.04), chrome);
    fans.push(fan);
    flames.push(mkFlame(jg, 0.18, 0.96, 0, 0, -1.06, -HPI));
  }

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s, d } = clk(time, speed);
      for (const w of wheels) w.rotation.x = d / w.userData.r;
      for (const f of fans) f.rotation.z = t * (12 + s * 28);
      chair.rotation.x = -0.04 - s * 0.22 + Math.sin(t * 7) * 0.025;
      chair.rotation.y = Math.sin(t * 2.4) * (0.1 + s * 0.12);
      chair.rotation.z = Math.sin(t * 2.4) * (0.04 + s * 0.08);
      flames.forEach((f, i) => {
        const sc = 0.28 + s * 1.25 + Math.sin(t * 34 + i * 2) * (0.08 + s * 0.18);
        f.scale.set(0.85 + s * 0.25, sc, 0.85 + s * 0.25);
      });
    },
  };
}

function ride10() {
  // 10: Undead Boss Mount
  const root = new T.Group();
  const body = grp(root);
  const bone = mat(0xeae2c8, 0.62, 0.05);
  const obs = mat(0x21192e, 0.42, 0.55);
  const purp = mat(0x7c2be8, 0.45, 0.2);
  const ecto = mat(0x4dff68, 0.2, 0.05, 0x22ee44, 1.6);
  const fire = mat(0xd04aff, 0.2, 0.05, 0xb222ff, 1.6);

  add(body, box(1.16, 0.24, 2.35), obs, 0, 0.48, 0);
  add(body, cyl(0.12, 0.14, 2.1, 8), bone, 0, 0.66, 0.08, HPI);
  for (let z = -0.5; z <= 0.65; z += 0.36) {
    add(body, tor(0.54, 0.06, 6, 10), bone, 0, 0.78, z, 0, 0, 0, 1.05, 0.78, 1);
  }

  add(body, box(0.92, 0.22, 0.82), purp, 0, 0.72, -0.45);
  add(body, box(0.98, 0.92, 0.2), obs, 0, 1.18, -0.84, -0.1);
  for (const sx of [-1, 1]) {
    add(body, cone(0.1, 0.42, 6), bone, sx * 0.44, 1.62, -0.88, 0, 0, -sx * 0.2);
    add(body, oct(0.14), fire, sx * 0.58, 1.38, -0.82);
  }

  const skull = grp(body, 0, 0.94, 1.18);
  add(skull, box(0.66, 0.5, 0.66), bone, 0, 0.12, 0.06);
  add(skull, sph(0.1, 8, 6), ecto, -0.18, 0.18, 0.38);
  add(skull, sph(0.1, 8, 6), ecto, 0.18, 0.18, 0.38);
  add(skull, cone(0.11, 0.56, 6), bone, -0.34, 0.38, -0.06, -0.3, 0, 0.65);
  add(skull, cone(0.11, 0.56, 6), bone, 0.34, 0.38, -0.06, -0.3, 0, -0.65);
  const jaw = grp(skull, 0, -0.12, 0.04);
  add(jaw, box(0.52, 0.16, 0.56), bone, 0, -0.06, 0.14);

  const banners = [
    add(body, box(0.06, 0.68, 0.48), purp, -0.62, 0.78, -0.96, 0.18),
    add(body, box(0.06, 0.68, 0.48), purp, 0.62, 0.78, -0.96, 0.18),
  ];

  const orbs = grp(body, 0, 1.25, -0.45);
  for (let j = 0; j < 3; j++) {
    const a = (j / 3) * PI * 2;
    add(orbs, oct(0.11), ecto, Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95);
  }

  const wheels = [];
  for (const sx of [-1, 1]) {
    const wg = grp(root, sx * 0.92, 0.58, -0.2);
    add(wg, tor(0.54, 0.09, 6, 14), obs, 0, 0, 0, 0, HPI, 0);
    add(wg, tor(0.46, 0.045, 5, 12), ecto, 0, 0, 0, 0, HPI, 0);
    add(wg, box(0.12, 1.06, 0.09), bone);
    add(wg, box(0.12, 0.09, 1.06), bone);
    wg.userData.r = 0.58;
    wheels.push(wg);
  }

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s, d } = clk(time, speed);
      for (const w of wheels) w.rotation.x = d / w.userData.r;
      orbs.rotation.y = t * (2.4 + s * 3);
      orbs.position.y = 1.24 + Math.sin(t * 4) * 0.1;
      body.position.y = Math.sin(t * (3.5 + s * 5)) * (0.04 + s * 0.04);
      jaw.rotation.x = 0.08 + Math.abs(Math.sin(t * (3 + s * 5))) * 0.34;
      banners.forEach((b, i) => {
        b.rotation.x = 0.18 + s * 0.45 + Math.sin(t * 8 + i) * 0.16;
      });
    },
  };
}

function ride11() {
  // 11: Red Flying Sofa Seats Four
  const root = new T.Group();
  const sofa = grp(root, 0, 0.24, 0);
  const red = mat(0xd81f32, 0.72, 0.05);
  const plush = mat(0xf03448, 0.76, 0.04);
  const wood = mat(0x5c3018, 0.58, 0.12);
  const gold = mat(0xf2c238, 0.35, 0.65);
  const cyan = mat(0x38eeff, 0.2, 0.1, 0x16d2ff, 1.6);
  const cream = mat(0xfff1d6, 0.7, 0.02);
  const teal = mat(0x1cc8b8, 0.65, 0.05);

  add(sofa, box(2.14, 0.28, 1.28), red, 0, 0.28, -0.12);
  add(sofa, box(2.16, 0.76, 0.32), red, 0, 0.84, -0.64, -0.14);
  for (let j = 0; j < 4; j++) {
    const cx = -0.75 + j * 0.5;
    add(sofa, box(0.46, 0.2, 0.94), plush, cx, 0.5, 0.0);
    add(sofa, box(0.45, 0.56, 0.2), plush, cx, 0.88, -0.48, -0.14);
  }
  for (const sx of [-1, 1]) {
    add(sofa, box(0.28, 0.52, 1.24), red, sx * 1.06, 0.62, -0.06);
    add(sofa, cyl(0.18, 0.18, 1.26, 10), plush, sx * 1.1, 0.88, -0.06, HPI);
  }

  const pillows = [
    add(sofa, box(0.32, 0.3, 0.14), gold, -0.82, 0.76, -0.26, 0.1, 0.42, 0.18),
    add(sofa, box(0.32, 0.3, 0.14), teal, 0.82, 0.76, -0.26, 0.1, -0.42, -0.18),
  ];

  add(sofa, box(1.24, 0.12, 0.62), wood, 0, 0.42, 0.96);
  add(sofa, cyl(0.05, 0.05, 0.34, 6), wood, -0.52, 0.24, 0.96);
  add(sofa, cyl(0.05, 0.05, 0.34, 6), wood, 0.52, 0.24, 0.96);
  add(sofa, box(0.42, 0.08, 0.22), mat(0x282c36, 0.5, 0.3), -0.14, 0.52, 0.92, -0.2);
  add(sofa, cyl(0.12, 0.09, 0.24, 8), cream, 0.34, 0.58, 0.96);

  const pads = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-0.66, 0.88]) {
      add(sofa, cyl(0.1, 0.14, 0.18, 8), wood, sx * 0.86, 0.08, sz);
      pads.push(add(sofa, tor(0.24, 0.055, 6, 12), cyan, sx * 0.86, -0.02, sz, HPI));
    }
  }
  const flames = [
    mkFlame(sofa, 0.14, 0.68, -0.52, 0.42, -0.86, -HPI),
    mkFlame(sofa, 0.14, 0.68, 0.52, 0.42, -0.86, -HPI),
  ];

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s } = clk(time, speed);
      sofa.position.y = 0.22 + s * 0.12 + Math.sin(t * 3.2) * 0.08;
      sofa.rotation.x = s * 0.09 + Math.sin(t * 2.4) * 0.03;
      sofa.rotation.z = Math.sin(t * 2.0) * (0.04 + s * 0.06);
      pads.forEach((p, i) => {
        p.rotation.z = t * (4 + s * 8);
        const sc = 0.9 + Math.sin(t * 10 + i) * 0.14;
        p.scale.set(sc, sc, 1);
      });
      pillows.forEach((p, i) => {
        p.position.y = 0.76 + Math.abs(Math.sin(t * 5 + i)) * (0.02 + s * 0.06);
      });
      flames.forEach((f, i) => {
        const sc = 0.2 + s * 1.15 + Math.sin(t * 30 + i * 2) * (0.06 + s * 0.14);
        f.scale.set(0.8 + s * 0.3, sc, 0.8 + s * 0.3);
      });
    },
  };
}

const RIDES = [ride0, ride1, ride2, ride3, ride4, ride5, ride6, ride7, ride8, ride9, ride10, ride11];

// ============================================================================
// 12 COMEDY ZOMBIE OVERLAYS — deadRig(0..11)
// Attaches to green humanoid at feet y=0, facing +Z, height 1.85m, face y=1.58
// ============================================================================

function dead0() {
  // 0: Flopping Soccer Diver
  const root = new T.Group();
  const rig = grp(root);
  const yel = mat(0xffd426, 0.45, 0.05);
  const blu = mat(0x1f62e6, 0.5, 0.05);
  const red = mat(0xf02c36, 0.35, 0.05, 0xaa1111, 0.3);
  const wht = mat(0xf5f7fa, 0.5, 0.02);
  const blk = mat(0x1c2026, 0.7, 0.08);
  const ice = mat(0x88e6ff, 0.35, 0.05);

  add(rig, box(0.5, 0.44, 0.3), yel, 0, 1.2, 0);
  add(rig, box(0.12, 0.45, 0.32), blu, -0.14, 1.2, 0);
  add(rig, box(0.12, 0.45, 0.32), blu, 0.14, 1.2, 0);
  add(rig, box(0.46, 0.2, 0.28), blu, 0, 0.92, 0);
  add(rig, cyl(0.16, 0.16, 0.07, 10), yel, 0, 1.69, 0);
  add(rig, box(0.16, 0.12, 0.32), blk, -0.16, 0.07, 0.05);
  add(rig, box(0.16, 0.12, 0.32), blk, 0.16, 0.07, 0.05);
  add(rig, box(0.12, 0.24, 0.08), wht, -0.16, 0.36, 0.12);
  add(rig, box(0.12, 0.24, 0.08), wht, 0.16, 0.36, 0.12);
  add(rig, sph(0.11, 8, 6), ice, 0.2, 0.54, 0.14);

  const stars = grp(rig, 0, 1.84, 0);
  for (let j = 0; j < 4; j++) {
    const a = (j / 4) * PI * 2;
    add(stars, oct(0.065), yel, Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26);
  }
  const card = grp(rig, -0.44, 1.64, 0.16);
  add(card, box(0.18, 0.24, 0.03), red, 0, 0, 0, 0, 0.2, 0.18);

  const ball = grp(root, 0.42, 0.14, 0.24);
  add(ball, sph(0.14, 10, 8), wht);
  add(ball, oct(0.145), blk);

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s, d } = clk(time, speed);
      stars.rotation.y = t * (4.5 + s * 5);
      card.position.y = 1.66 + Math.sin(t * 7) * 0.1;
      card.rotation.z = Math.sin(t * 9) * 0.35;
      rig.rotation.z = Math.sin(t * (4 + s * 6)) * (0.14 + s * 0.16);
      rig.rotation.x = Math.sin(t * (3 + s * 5)) * 0.08;
      ball.rotation.x = d / 0.14;
      ball.position.y = 0.14 + Math.abs(Math.sin(t * (5 + s * 5))) * 0.12;
    },
  };
}

function dead1() {
  // 1: Teleport Traveler with Luggage
  const root = new T.Group();
  const teal = mat(0x18c4b8, 0.5, 0.05);
  const tan = mat(0xe6c88a, 0.65, 0.02);
  const mag = mat(0xe62e8a, 0.38, 0.15);
  const cyan = mat(0x2cf4ff, 0.2, 0.1, 0x16d4ff, 1.6);
  const purp = mat(0xa838ff, 0.2, 0.1, 0x8a1eff, 1.5);
  const blk = mat(0x22262e, 0.5, 0.4);
  const yel = mat(0xffd838, 0.4, 0.1);

  add(root, box(0.5, 0.42, 0.3), teal, 0, 1.2, 0);
  add(root, tor(0.15, 0.055, 6, 12), mag, 0, 1.46, -0.02, HPI);
  add(root, cyl(0.28, 0.3, 0.04, 10), tan, 0, 1.74, 0);
  add(root, cyl(0.15, 0.18, 0.14, 10), tan, 0, 1.81, 0);
  add(root, cyl(0.17, 0.17, 0.04, 10), mag, 0, 1.77, 0);

  const cam = grp(root, 0, 1.22, 0.19);
  add(cam, box(0.2, 0.14, 0.1), blk);
  add(cam, cyl(0.05, 0.05, 0.08, 8), cyan, 0, 0, 0.06, HPI);

  const bag = grp(root, 0.48, 0.06, -0.08);
  add(bag, box(0.28, 0.52, 0.42), mag, 0, 0.34, 0);
  add(bag, box(0.08, 0.1, 0.09), yel, 0.14, 0.42, 0.08);
  add(bag, box(0.08, 0.08, 0.1), teal, 0.14, 0.26, -0.08);
  add(bag, box(0.04, 0.42, 0.18), blk, 0, 0.78, -0.04);
  const bw = mkWheel(bag, 0.06, 0.08, blk, yel, 0, 0, 0.12);
  const bw2 = mkWheel(bag, 0.06, 0.08, blk, yel, 0, 0, -0.12);

  const r1 = add(root, tor(0.46, 0.035, 6, 16), cyan, 0, 0.12, 0, HPI);
  const r2 = add(root, tor(0.42, 0.03, 6, 16), purp, 0, 0.96, 0, HPI);
  const sparks = grp(root, 0, 0.95, 0);
  for (let j = 0; j < 4; j++) {
    const a = (j / 4) * PI * 2;
    add(
      sparks,
      box(0.08, 0.08, 0.08),
      j % 2 ? cyan : purp,
      Math.cos(a) * 0.44,
      (j - 1.5) * 0.34,
      Math.sin(a) * 0.44,
    );
  }

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s, d } = clk(time, speed);
      r1.rotation.z = t * 3.8;
      r2.rotation.z = -t * 4.6;
      r2.position.y = 0.25 + ((t * (0.9 + s)) % 1.45);
      sparks.rotation.y = t * (3.2 + s * 4);
      bw.rotation.x = d / 0.06;
      bw2.rotation.x = d / 0.06;
      bag.rotation.z = Math.sin(t * (5 + s * 6)) * 0.09;
      cam.rotation.z = Math.sin(t * (6 + s * 6)) * (0.08 + s * 0.14);
    },
  };
}

function dead2() {
  // 2: Disguised Athlete
  const root = new T.Group();
  const coat = mat(0xc4a472, 0.68, 0.04);
  const org = mat(0xff6b1a, 0.45, 0.05);
  const blk = mat(0x1b1d24, 0.55, 0.1);
  const pink = mat(0xff94a8, 0.6, 0.02);
  const wht = mat(0xf6f6f2, 0.45, 0.05);
  const red = mat(0xe82a38, 0.45, 0.05);

  add(root, box(0.5, 0.44, 0.3), org, 0, 1.2, 0);
  add(root, box(0.18, 0.18, 0.32), wht, 0, 1.22, 0.01);
  add(root, box(0.56, 0.18, 0.34), coat, 0, 1.42, -0.02);
  add(root, box(0.16, 0.42, 0.34), coat, -0.22, 1.12, -0.02);
  add(root, box(0.16, 0.42, 0.34), coat, 0.22, 1.12, -0.02);

  const hat = grp(root, 0, 1.72, 0.02);
  add(hat, cyl(0.28, 0.28, 0.035, 10), coat);
  add(hat, cyl(0.16, 0.19, 0.16, 10), coat, 0, 0.09, 0);
  add(hat, cyl(0.185, 0.185, 0.04, 10), blk, 0, 0.04, 0);

  const disguise = grp(root, 0, 1.58, 0.16);
  add(disguise, tor(0.065, 0.018, 5, 10), blk, -0.075, 0.03, 0);
  add(disguise, tor(0.065, 0.018, 5, 10), blk, 0.075, 0.03, 0);
  add(disguise, box(0.14, 0.035, 0.03), blk, -0.08, 0.1, 0.01, 0, 0, 0.12);
  add(disguise, box(0.14, 0.035, 0.03), blk, 0.08, 0.1, 0.01, 0, 0, -0.12);
  add(disguise, sph(0.055, 8, 6), pink, 0, -0.02, 0.04);
  add(disguise, box(0.28, 0.065, 0.04), blk, 0, -0.09, 0.03);

  const finger = grp(root, -0.4, 1.38, 0.12);
  add(finger, box(0.2, 0.22, 0.08), red, 0, 0.1, 0);
  add(finger, box(0.08, 0.28, 0.07), red, 0.04, 0.32, 0);
  add(finger, box(0.05, 0.14, 0.09), wht, 0, 0.1, 0);

  const ball = mkBasketBall(root, 0.17, 0.38, 1.06, 0.1);

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s } = clk(time, speed);
      disguise.rotation.z = Math.sin(t * 4.5) * 0.09;
      hat.rotation.x = 0.08 + Math.sin(t * 2.5) * 0.08;
      finger.rotation.z = 0.15 + Math.sin(t * (6 + s * 6)) * (0.22 + s * 0.25);
      ball.position.y = 1.06 + Math.sin(t * (7 + s * 6)) * 0.05;
    },
  };
}

function dead3() {
  // 3: Inflatable Tube Man
  const root = new T.Group();
  const mag = mat(0xff2c92, 0.45, 0.05);
  const yel = mat(0xffe02c, 0.45, 0.05);
  const cyan = mat(0x2ce8ff, 0.45, 0.05);
  const blk = mat(0x232830, 0.55, 0.45);
  const fanM = mat(0xd8e2ec, 0.3, 0.7);

  add(root, cyl(0.32, 0.34, 0.22, 10), blk, 0, 0.11, 0);
  const fan = grp(root, 0, 0.12, 0.34);
  add(fan, box(0.24, 0.05, 0.03), fanM);
  add(fan, box(0.05, 0.24, 0.03), fanM);

  const rings = [];
  for (let j = 0; j < 4; j++) {
    rings.push(add(root, cyl(0.29, 0.29, 0.22, 10), j % 2 ? yel : mag, 0, 0.44 + j * 0.28, 0));
  }
  add(root, tor(0.18, 0.04, 6, 12), cyan, 0, 1.48, 0, HPI);

  const tufts = grp(root, 0, 1.82, 0);
  for (let j = -2; j <= 2; j++)
    add(tufts, box(0.05, 0.26, 0.05), j % 2 ? yel : cyan, j * 0.06, 0.12, 0, 0, 0, -j * 0.18);

  const armChains = [];
  for (const sx of [-1, 1]) {
    const segs = [];
    let parent = grp(root, sx * 0.32, 1.38, 0);
    for (let j = 0; j < 4; j++) {
      const g = grp(parent, j === 0 ? 0 : 0, j === 0 ? 0 : 0.26, 0);
      add(g, cyl(0.085 - j * 0.01, 0.095 - j * 0.01, 0.28, 8), j % 2 ? yel : mag, 0, 0.14, 0);
      if (j === 3) add(g, box(0.06, 0.24, 0.04), cyan, 0, 0.36, 0);
      segs.push(g);
      parent = g;
    }
    armChains.push({ sx, segs });
  }

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s } = clk(time, speed);
      fan.rotation.z = t * (16 + s * 14);
      rings.forEach((r, i) => {
        const sc = 0.94 + Math.sin(t * 9 - i * 1.1) * 0.1;
        r.scale.set(sc, 1, sc);
      });
      tufts.rotation.z = Math.sin(t * 11) * 0.28;
      armChains.forEach(({ sx, segs }, side) => {
        segs.forEach((g, i) => {
          const ph = t * (8 + s * 7) - i * 0.85 + side * 1.7;
          g.rotation.z = sx * (0.28 + Math.sin(ph) * 0.52);
          g.rotation.x = Math.cos(ph * 0.9) * 0.42;
        });
      });
    },
  };
}

function dead4() {
  // 4: Chain Passer
  const root = new T.Group();
  const gold = mat(0xffc928, 0.25, 0.85);
  const steel = mat(0x7c8796, 0.3, 0.82);
  const red = mat(0xe62938, 0.45, 0.08);
  const blk = mat(0x1a1e26, 0.3, 0.4);
  const glow = mat(0x4eff9c, 0.2, 0.1, 0x22ee77, 1.4);

  add(root, tor(0.22, 0.045, 6, 14), gold, 0, 1.38, 0.04, 1.15);
  const med = grp(root, 0, 1.18, 0.2);
  add(med, cyl(0.13, 0.13, 0.04, 10), gold, 0, 0, 0, HPI);
  add(med, oct(0.065), glow, 0, 0, 0.03);

  add(root, cyl(0.17, 0.17, 0.12, 10), red, 0, 1.74, -0.01);
  add(root, box(0.24, 0.035, 0.22), red, 0, 1.7, -0.18);
  add(root, box(0.32, 0.08, 0.08), blk, 0, 1.6, 0.15);

  const chains = [];
  for (const sx of [-1, 1]) {
    const cg = grp(root, sx * 0.36, 1.12, 0.16);
    add(cg, tor(0.08, 0.025, 5, 10), steel, 0, 0, 0, HPI);
    for (let j = 1; j <= 4; j++) {
      add(cg, tor(0.055, 0.018, 5, 8), j % 2 ? gold : steel, 0, -j * 0.04, j * 0.11, j % 2 ? HPI : 0);
    }
    if (sx > 0) mkBasketBall(cg, 0.13, 0, -0.18, 0.56);
    else add(cg, oct(0.11), glow, 0, -0.18, 0.54);
    chains.push(cg);
  }

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s } = clk(time, speed);
      const cyc = t * (4.5 + s * 6);
      med.rotation.y = t * 3;
      med.rotation.z = Math.sin(cyc) * 0.22;
      chains[0].position.z = 0.14 + Math.sin(cyc) * (0.14 + s * 0.12);
      chains[1].position.z = 0.14 - Math.sin(cyc) * (0.14 + s * 0.12);
      chains[0].rotation.x = Math.cos(cyc) * 0.24;
      chains[1].rotation.x = -Math.cos(cyc) * 0.24;
    },
  };
}

function dead5() {
  // 5: Screaming Shopper
  const root = new T.Group();
  const pink = mat(0xff4da6, 0.48, 0.05);
  const teal = mat(0x22d4c8, 0.48, 0.05);
  const yel = mat(0xffd828, 0.42, 0.05);
  const red = mat(0xf52c38, 0.35, 0.05, 0xcc1822, 0.5);
  const wht = mat(0xfaf8f2, 0.5, 0.02);
  const kraft = mat(0xd4a468, 0.72, 0.02);

  add(root, cyl(0.18, 0.18, 0.08, 10), pink, 0, 1.72, 0);
  add(root, box(0.32, 0.03, 0.22), pink, 0, 1.7, 0.18);
  const tag = add(root, box(0.18, 0.12, 0.03), yel, 0.22, 1.76, 0.14, 0, 0, -0.28);

  const scream = grp(root, 0, 1.54, 0.22);
  const s1 = add(scream, tor(0.11, 0.02, 5, 12), red, 0, 0, 0.08);
  const s2 = add(scream, tor(0.18, 0.02, 5, 12), yel, 0, 0, 0.2);
  const s3 = add(scream, tor(0.25, 0.018, 5, 12), red, 0, 0, 0.32);

  const leftBags = grp(root, 0.42, 1.02, 0.06);
  add(leftBags, box(0.2, 0.34, 0.28), pink, 0.04, -0.18, 0.04);
  add(leftBags, box(0.18, 0.3, 0.24), teal, 0.12, -0.22, -0.1);
  add(leftBags, tor(0.08, 0.018, 5, 10), wht, 0.04, 0.02, 0.04, 0, HPI);

  const rightBags = grp(root, -0.42, 1.04, 0.06);
  add(rightBags, box(0.22, 0.34, 0.28), yel, -0.04, -0.18, 0.02);
  add(rightBags, tor(0.08, 0.018, 5, 10), wht, -0.04, 0.02, 0.02, 0, HPI);

  const stack = grp(root, -0.44, 1.18, 0.14);
  add(stack, box(0.3, 0.16, 0.24), kraft, 0, 0.08, 0, 0, 0.1);
  add(stack, box(0.28, 0.15, 0.22), pink, 0.03, 0.24, 0, 0, -0.18);
  add(stack, box(0.26, 0.14, 0.22), teal, -0.03, 0.39, 0, 0, 0.22);

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s } = clk(time, speed);
      const p = (t * (3.5 + s * 3)) % 1;
      s1.scale.setScalar(0.75 + p * 0.55);
      s2.scale.setScalar(0.75 + ((p + 0.33) % 1) * 0.65);
      s3.scale.setScalar(0.75 + ((p + 0.66) % 1) * 0.75);
      leftBags.rotation.x = Math.sin(t * (5 + s * 7)) * (0.16 + s * 0.26);
      rightBags.rotation.x = -Math.sin(t * (5 + s * 7)) * (0.16 + s * 0.26);
      stack.rotation.z = Math.sin(t * (6 + s * 6)) * (0.12 + s * 0.2);
      tag.rotation.z = -0.28 + Math.sin(t * 10) * 0.18;
    },
  };
}

function dead6() {
  // 6: Scalper
  const root = new T.Group();
  const dark = mat(0x282b36, 0.62, 0.12);
  const purp = mat(0x6b28c4, 0.5, 0.15);
  const gold = mat(0xffd232, 0.3, 0.4, 0xbb8800, 0.35);
  const pink = mat(0xff3d9a, 0.35, 0.1, 0xcc1866, 0.35);
  const grn = mat(0x32c856, 0.5, 0.05);
  const spec = mat(0x16e0ff, 0.15, 0.8);

  add(root, box(0.5, 0.74, 0.14), dark, 0, 1.06, -0.14);
  add(root, cyl(0.28, 0.28, 0.035, 10), purp, 0, 1.72, 0.02, 0.1);
  add(root, cyl(0.16, 0.19, 0.15, 10), purp, 0, 1.8, 0.01, 0.1);
  add(root, box(0.3, 0.08, 0.06), spec, 0, 1.59, 0.15);

  const flaps = [];
  for (const sx of [-1, 1]) {
    const fl = grp(root, sx * 0.25, 1.06, 0.04);
    add(fl, box(0.32, 0.72, 0.06), dark, sx * 0.16, 0, 0.08);
    for (let j = 0; j < 3; j++) {
      add(fl, box(0.16, 0.09, 0.03), j % 2 ? pink : gold, sx * 0.16, 0.2 - j * 0.2, 0.12);
    }
    flaps.push({ sx, fl });
  }

  const fan = grp(root, -0.44, 1.24, 0.22);
  for (let j = -1; j <= 1; j++) {
    add(fan, box(0.12, 0.22, 0.025), j === 0 ? pink : gold, j * 0.06, 0.06, j * 0.01, 0, 0, -j * 0.34);
  }
  const cash = grp(root, 0.42, 1.18, 0.2);
  add(cash, box(0.18, 0.1, 0.12), grn);
  add(cash, box(0.05, 0.11, 0.13), gold);

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s } = clk(time, speed);
      const open = 0.25 + Math.abs(Math.sin(t * (2.6 + s * 3))) * 0.65;
      flaps.forEach(({ sx, fl }) => {
        fl.rotation.y = -sx * open;
      });
      fan.rotation.z = Math.sin(t * (6 + s * 6)) * 0.34;
      cash.position.y = 1.18 + Math.sin(t * (5 + s * 5)) * 0.08;
    },
  };
}

function dead7() {
  // 7: Referee
  const root = new T.Group();
  const wht = mat(0xf6f7fa, 0.5, 0.04);
  const blk = mat(0x1b1e24, 0.6, 0.1);
  const yel = mat(0xffe01c, 0.4, 0.05);
  const red = mat(0xf02832, 0.35, 0.08);
  const chrome = mat(0xdde4ec, 0.2, 0.85);
  const cyan = mat(0x4ef6ff, 0.2, 0.1, 0x22e0ff, 1.4);

  add(root, box(0.5, 0.46, 0.3), wht, 0, 1.2, 0);
  for (let x = -0.18; x <= 0.19; x += 0.12) add(root, box(0.055, 0.47, 0.32), blk, x, 1.2, 0);
  add(root, box(0.5, 0.09, 0.31), blk, 0, 0.96, 0);

  add(root, cyl(0.17, 0.17, 0.12, 10), blk, 0, 1.74, 0);
  add(root, box(0.24, 0.035, 0.2), blk, 0, 1.7, 0.16);
  add(root, box(0.24, 0.03, 0.04), wht, 0, 1.75, 0.14);

  const whistle = grp(root, 0, 1.44, 0.2);
  add(whistle, cyl(0.045, 0.045, 0.09, 8), chrome, 0, 0, 0, 0, 0, HPI);
  add(whistle, box(0.04, 0.04, 0.09), chrome, 0, 0.02, 0.06);
  const ping = add(whistle, tor(0.14, 0.02, 5, 12), cyan, 0, 0, 0.16);

  const flag = grp(root, -0.44, 1.22, 0.16);
  add(flag, sph(0.08, 8, 6), yel);
  add(flag, box(0.18, 0.22, 0.04), yel, -0.06, -0.14, 0, 0, 0, -0.2);

  const paddle = grp(root, 0.44, 1.32, 0.14);
  add(paddle, cyl(0.025, 0.025, 0.26, 6), wht, 0, 0.12, 0);
  add(paddle, box(0.26, 0.24, 0.04), red, 0, 0.34, 0);
  add(paddle, box(0.18, 0.06, 0.05), wht, 0, 0.34, 0);

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s } = clk(time, speed);
      const ph = (t * (4 + s * 4)) % 1;
      ping.scale.setScalar(0.5 + ph * 1.15);
      whistle.rotation.z = Math.sin(t * 24) * 0.14;
      flag.position.y = 1.22 + Math.abs(Math.sin(t * (5 + s * 5))) * 0.22;
      flag.rotation.z = Math.sin(t * (6 + s * 5)) * 0.45;
      paddle.rotation.x = Math.sin(t * (4 + s * 6)) * 0.45;
    },
  };
}

function dead8() {
  // 8: Bench Carrier
  const root = new T.Group();
  const wood = mat(0xd48e44, 0.65, 0.05);
  const blu = mat(0x2866d8, 0.42, 0.55);
  const red = mat(0xf02c38, 0.42, 0.1);
  const wht = mat(0xf6f7fa, 0.6, 0.04);
  const org = mat(0xff781c, 0.4, 0.1);
  const blk = mat(0x22252e, 0.6, 0.25);
  const cyan = mat(0x52e8ff, 0.25, 0.05);

  add(root, box(0.52, 0.16, 0.32), blk, 0, 0.98, 0);
  add(root, cyl(0.16, 0.16, 0.065, 10), red, 0, 1.67, 0);

  const bench = grp(root, 0, 1.56, -0.06);
  add(bench, box(1.84, 0.09, 0.34), wood, 0, 0.16, 0);
  add(bench, box(1.84, 0.09, 0.12), wood, 0, 0.36, -0.14);
  for (const sx of [-0.72, 0.72]) {
    add(bench, box(0.08, 0.34, 0.34), blu, sx, 0.02, 0);
    add(bench, box(0.08, 0.26, 0.08), blu, sx, 0.28, -0.14);
  }
  const jug = grp(bench, 0.64, 0.36, 0);
  add(jug, cyl(0.14, 0.13, 0.3, 10), org);
  add(jug, cyl(0.145, 0.145, 0.06, 10), wht, 0, 0.16, 0);
  const towel = add(bench, box(0.24, 0.36, 0.04), wht, -0.54, 0.12, 0.2, 0.18);
  add(bench, cyl(0.045, 0.045, 0.18, 6), cyan, -0.78, 0.28, 0.04);

  const sweat = [
    add(root, sph(0.045, 6, 6), cyan, -0.22, 1.66, 0.1),
    add(root, sph(0.045, 6, 6), cyan, 0.22, 1.66, 0.1),
  ];

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s } = clk(time, speed);
      const cyc = t * (3.6 + s * 5);
      bench.rotation.z = Math.sin(cyc) * (0.12 + s * 0.14);
      bench.position.y = 1.56 + Math.abs(Math.sin(cyc)) * 0.04;
      jug.rotation.z = -bench.rotation.z * 0.6;
      towel.rotation.x = 0.18 + Math.sin(t * 7) * 0.24;
      sweat.forEach((d, i) => {
        const ph = (t * 2.5 + i * 0.5) % 1;
        d.position.x = (i ? 1 : -1) * (0.2 + ph * 0.18);
        d.position.y = 1.68 + ph * 0.14 - ph * ph * 0.22;
      });
    },
  };
}

function dead9() {
  // 9: Armored Head Hoop
  const root = new T.Group();
  const steel = mat(0x6d7788, 0.32, 0.78);
  const dark = mat(0x282e38, 0.45, 0.65);
  const glass = mat(0xd8f4ff, 0.15, 0.1, 0x205570, 0.2, 0.58, true);
  const red = mat(0xf02b2b, 0.35, 0.15);
  const org = mat(0xff6212, 0.38, 0.35);
  const wht = mat(0xf5f5f5, 0.65, 0.02);
  const led = mat(0xff3838, 0.2, 0, 0xff2222, 1.7);

  add(root, box(0.54, 0.48, 0.34), steel, 0, 1.2, 0);
  add(root, box(0.32, 0.18, 0.36), dark, 0, 1.22, 0);
  for (const sx of [-1, 1]) {
    add(root, sph(0.18, 8, 6), steel, sx * 0.36, 1.4, 0, 0, 0, 0, 1.1, 0.82, 1);
    add(root, box(0.17, 0.32, 0.2), steel, sx * 0.16, 0.42, 0.04);
  }
  add(root, cyl(0.19, 0.22, 0.12, 8), dark, 0, 1.47, 0);

  const hoop = grp(root, 0, 1.68, -0.14);
  add(hoop, box(0.76, 0.52, 0.04), glass, 0, 0.14, 0);
  add(hoop, box(0.78, 0.05, 0.06), red, 0, 0.4, 0);
  add(hoop, box(0.78, 0.05, 0.06), red, 0, -0.12, 0);
  add(hoop, box(0.05, 0.52, 0.06), red, -0.37, 0.14, 0);
  add(hoop, box(0.05, 0.52, 0.06), red, 0.37, 0.14, 0);
  add(hoop, box(0.24, 0.14, 0.12), dark, 0, 0.49, 0);
  const clock = add(hoop, box(0.18, 0.08, 0.04), led, 0, 0.49, 0.06);

  const rim = grp(hoop, 0, 0.02, 0.34);
  add(rim, tor(0.22, 0.028, 6, 14), org, 0, 0, 0, HPI);
  add(rim, cyl(0.2, 0.13, 0.24, 8), wht, 0, -0.13, 0);

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s } = clk(time, speed);
      rim.rotation.x = Math.sin(t * (6 + s * 6)) * (0.08 + s * 0.14);
      hoop.rotation.z = Math.sin(t * (3.5 + s * 5)) * 0.06;
      const pulse = 0.88 + Math.abs(Math.sin(t * 5)) * 0.24;
      clock.scale.set(pulse, pulse, 1);
    },
  };
}

function dead10() {
  // 10: Lawyer
  const root = new T.Group();
  const navy = mat(0x202c48, 0.58, 0.12);
  const wht = mat(0xf6f6f2, 0.5, 0.02);
  const red = mat(0xe82430, 0.38, 0.08);
  const brn = mat(0x6e3d1e, 0.58, 0.15);
  const gold = mat(0xf2c230, 0.25, 0.8);
  const blk = mat(0x1c1e26, 0.4, 0.3);

  add(root, box(0.54, 0.48, 0.31), navy, 0, 1.2, 0);
  add(root, box(0.18, 0.32, 0.32), wht, 0, 1.28, 0.01);
  const tie = add(root, box(0.08, 0.36, 0.04), red, 0, 1.22, 0.18);
  add(root, box(0.32, 0.12, 0.32), blk, 0, 1.75, 0.02, -0.12);
  add(root, box(0.26, 0.06, 0.06), gold, 0, 1.59, 0.15);

  const brief = grp(root, -0.42, 0.86, 0.04);
  add(brief, box(0.14, 0.34, 0.44), brn, 0, -0.14, 0);
  add(brief, box(0.16, 0.05, 0.08), gold, 0, 0.02, 0.12);
  add(brief, box(0.16, 0.05, 0.08), gold, 0, 0.02, -0.12);
  add(brief, tor(0.06, 0.016, 5, 10), brn, 0, 0.06, 0, 0, HPI);
  const papers = [
    add(brief, box(0.02, 0.18, 0.14), wht, -0.02, 0.16, 0.08, 0, 0, 0.22),
    add(brief, box(0.02, 0.18, 0.14), wht, 0.04, 0.2, -0.06, 0, 0, -0.2),
  ];

  const gavel = grp(root, 0.44, 1.22, 0.18);
  add(gavel, cyl(0.028, 0.028, 0.38, 6), brn, 0, 0.16, 0);
  add(gavel, cyl(0.08, 0.08, 0.24, 8), brn, 0, 0.34, 0, 0, 0, HPI);
  add(gavel, cyl(0.084, 0.084, 0.05, 8), gold, 0, 0.34, 0, 0, 0, HPI);

  const scales = grp(root, 0, 1.92, -0.06);
  add(scales, box(0.42, 0.03, 0.03), gold);
  add(scales, cone(0.07, 0.07, 6), gold, -0.2, -0.08, 0, PI);
  add(scales, cone(0.07, 0.07, 6), gold, 0.2, -0.08, 0, PI);

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s } = clk(time, speed);
      const slam = (t * (2.2 + s * 2)) % 1;
      gavel.rotation.x = slam < 0.2 ? -0.5 + (slam / 0.2) * 1.4 : 0.9 - ((slam - 0.2) / 0.8) * 1.4;
      brief.rotation.x = Math.sin(t * (4.5 + s * 6)) * (0.18 + s * 0.28);
      papers.forEach((p, i) => {
        p.rotation.z = Math.sin(t * 9 + i * 2) * 0.32;
      });
      tie.rotation.z = Math.sin(t * (5 + s * 5)) * 0.12;
      scales.rotation.z = Math.sin(t * 3.2) * 0.24;
    },
  };
}

function dead11() {
  // 11: Mascot Parasite
  const root = new T.Group();
  const purp = mat(0x9a2eff, 0.62, 0.05);
  const lime = mat(0x6eff38, 0.5, 0.05, 0x22aa11, 0.25);
  const pink = mat(0xff429e, 0.55, 0.05);
  const wht = mat(0xfafafa, 0.35, 0.05);
  const blk = mat(0x161820, 0.4, 0.1);
  const yel = mat(0xffe02c, 0.45, 0.05);

  const critter = grp(root, 0, 1.76, 0);
  add(critter, sph(0.26, 10, 8), purp, 0, 0.06, -0.02, 0, 0, 0, 1.12, 0.86, 1.15);
  for (let j = -2; j <= 2; j++) add(critter, cone(0.04, 0.1, 4), wht, j * 0.08, -0.1, 0.22, PI);

  const eyes = [];
  for (const sx of [-1, 1]) {
    const eg = grp(critter, sx * 0.15, 0.24, 0.16);
    add(eg, cyl(0.02, 0.02, 0.14, 6), lime, 0, 0.06, 0);
    add(eg, sph(0.085, 8, 6), wht, 0, 0.16, 0.02);
    add(eg, sph(0.042, 6, 6), blk, 0, 0.16, 0.09);
    eyes.push(eg);
  }

  const ears = [
    add(critter, cone(0.08, 0.28, 6), pink, -0.24, 0.2, -0.06, 0, 0, 0.55),
    add(critter, cone(0.08, 0.28, 6), pink, 0.24, 0.2, -0.06, 0, 0, -0.55),
  ];

  const tail = add(critter, cone(0.1, 0.46, 6), lime, 0, -0.08, -0.34, -1.1);

  const tents = [];
  for (const sx of [-1, 1]) {
    const tg = grp(root, sx * 0.28, 1.46, 0.04);
    add(tg, cyl(0.065, 0.045, 0.44, 8), purp, sx * 0.06, -0.18, 0.06, 0.25, 0, sx * 0.24);
    add(tg, sph(0.09, 8, 6), sx > 0 ? yel : pink, sx * 0.14, -0.38, 0.14);
    tents.push({ sx, tg });
  }

  const clk = mkClock();
  return {
    root,
    tick(time, speed) {
      const { t, s } = clk(time, speed);
      const cyc = t * (6 + s * 7);
      critter.position.y = 1.76 + Math.sin(cyc) * 0.04;
      critter.rotation.z = Math.sin(cyc * 0.5) * 0.12;
      eyes.forEach((e, i) => {
        e.rotation.z = Math.sin(cyc * 1.4 + i * 2.1) * 0.35;
        e.rotation.x = Math.cos(cyc * 1.2 + i) * 0.25;
      });
      ears[0].rotation.z = 0.55 + Math.sin(cyc) * 0.22;
      ears[1].rotation.z = -0.55 - Math.sin(cyc) * 0.22;
      tail.rotation.y = Math.sin(cyc * 1.3) * 0.48;
      tents.forEach(({ sx, tg }, i) => {
        tg.rotation.x = Math.sin(cyc + i * PI) * (0.25 + s * 0.25);
        tg.rotation.z = sx * (0.12 + Math.sin(cyc * 0.8) * 0.16);
      });
    },
  };
}

const DEADS = [dead0, dead1, dead2, dead3, dead4, dead5, dead6, dead7, dead8, dead9, dead10, dead11];

const normIdx = (i) => (((Math.trunc(i) || 0) % 12) + 12) % 12;

export function rideRig(i) {
  return RIDES[normIdx(i)]();
}

export function deadRig(i) {
  return DEADS[normIdx(i)]();
}
