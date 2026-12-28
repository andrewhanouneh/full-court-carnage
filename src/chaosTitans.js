import * as T from 'three';

const MC = new Map();
const G = {
  b: new T.BoxGeometry(1, 1, 1),
  s: new T.SphereGeometry(1, 8, 6),
  c: new T.CylinderGeometry(1, 1, 1, 8),
  k: new T.ConeGeometry(1, 1, 8),
  t: new T.TorusGeometry(1, 0.25, 6, 12),
  o: new T.OctahedronGeometry(1, 0),
};

function mat(c, o = {}) {
  const key = o.u ? null : `${c}|${o.r ?? 0.6}|${o.m ?? 0.1}|${o.e ?? 0}|${o.ei ?? 0}|${o.op ?? 1}`;
  if (key && MC.has(key)) return MC.get(key);
  const m = new T.MeshStandardMaterial({
    color: c,
    roughness: o.r ?? 0.6,
    metalness: o.m ?? 0.1,
    flatShading: true,
    emissive: o.e ?? 0,
    emissiveIntensity: o.ei ?? (o.e ? 0.6 : 0),
    transparent: (o.op ?? 1) < 1,
    opacity: o.op ?? 1,
  });
  if (key) MC.set(key, m);
  return m;
}

function add(p, geo, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, o) {
  const m = new T.Mesh(geo, mat(c, o));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.set(rx, ry, rz);
  p.add(m);
  return m;
}

const grp = (p, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
};
const box = (p, w, h, d, c, x, y, z, rx, ry, rz, o) => add(p, G.b, c, x, y, z, w, h, d, rx, ry, rz, o);
const sph = (p, r, c, x, y, z, sx = 1, sy = 1, sz = 1, o) =>
  add(p, G.s, c, x, y, z, r * sx, r * sy, r * sz, 0, 0, 0, o);
const cyl = (p, r, h, c, x, y, z, rx, ry, rz, o) => add(p, G.c, c, x, y, z, r, h, r, rx, ry, rz, o);
const cone = (p, r, h, c, x, y, z, rx, ry, rz, o) => add(p, G.k, c, x, y, z, r, h, r, rx, ry, rz, o);
const tor = (p, r, c, x, y, z, rx, ry, rz, s = 1, o) => add(p, G.t, c, x, y, z, r, r, r * s, rx, ry, rz, o);

function face(p, y, z, s = 1, browC = 0x221b18, eyeC = 0xffffff, pupC = 0x111111, mouthC = 0x7a1c24) {
  const f = grp(p, 0, y, z);
  sph(f, 0.17 * s, eyeC, -0.26 * s, 0.1 * s, 0, 1, 1.1, 0.5);
  sph(f, 0.17 * s, eyeC, 0.26 * s, 0.1 * s, 0, 1, 1.1, 0.5);
  const pL = sph(f, 0.085 * s, pupC, -0.26 * s, 0.1 * s, 0.09 * s);
  const pR = sph(f, 0.085 * s, pupC, 0.26 * s, 0.1 * s, 0.09 * s);
  const bL = box(f, 0.34 * s, 0.09 * s, 0.1 * s, browC, -0.27 * s, 0.31 * s, 0.06 * s, 0, 0, 0.08);
  const bR = box(f, 0.34 * s, 0.09 * s, 0.1 * s, browC, 0.27 * s, 0.31 * s, 0.06 * s, 0, 0, -0.08);
  const mouth = box(f, 0.42 * s, 0.14 * s, 0.1 * s, mouthC, 0, -0.22 * s, 0.03 * s);
  return { f, pL, pR, bL, bR, mouth };
}

function animFace(fc, t, a, baseBrow = 0.08) {
  fc.bL.rotation.z = baseBrow - a * 0.48;
  fc.bR.rotation.z = -baseBrow + a * 0.48;
  fc.mouth.scale.y = 0.14 * (1 + a * 1.9 + Math.abs(Math.sin(t * 7)) * 0.4 * a);
  fc.mouth.scale.x = 0.42 * (1 + a * 0.35);
}

function b0Skyscraper(root) {
  const lL = grp(root, -0.65, 1.5, 0),
    lR = grp(root, 0.65, 1.5, 0);
  [lL, lR].forEach((l) => {
    box(l, 0.65, 1.2, 0.8, 0x7b8794, 0, -0.6, 0);
    box(l, 0.85, 0.42, 1.25, 0x3b444f, 0, -1.29, 0.2);
    box(l, 0.5, 0.28, 0.1, 0xf7c948, 0, -1.25, 0.84, 0, 0, 0, { m: 0.6 });
  });
  const body = grp(root, 0, 1.5, 0);
  box(body, 2.35, 4.3, 1.75, 0xd97757, 0, 2.15, 0);
  box(body, 2.55, 0.26, 1.95, 0xf2e3c6, 0, 0.14, 0);
  box(body, 2.6, 0.28, 2.0, 0xf2e3c6, 0, 4.32, 0);
  const wMat = { e: 0xffe066, ei: 0.7, u: 1 };
  const wins = [];
  for (let r = 0; r < 3; r++) {
    for (let c = -1; c <= 1; c++) {
      wins.push(box(body, 0.46, 0.5, 0.12, 0xfff3b0, c * 0.72, 1.0 + r * 0.92, 0.88, 0, 0, 0, wMat));
    }
  }
  const fc = face(body, 3.65, 0.9, 1.15, 0x4a352d, 0xfff8e7, 0x1b2a4a, 0x2a9d8f);
  const tie = grp(body, 0, 3.05, 0.96);
  box(tie, 0.45, 0.35, 0.2, 0xe63946, 0, 0, 0);
  box(tie, 0.36, 1.55, 0.14, 0xe63946, 0, -0.92, 0.02);
  box(tie, 0.38, 0.18, 0.16, 0xffd166, 0, -0.65, 0.03);
  box(tie, 0.38, 0.18, 0.16, 0xffd166, 0, -1.25, 0.03);
  cone(tie, 0.28, 0.45, 0xe63946, 0, -1.9, 0.02, Math.PI, 0, 0);
  const aL = grp(body, -1.35, 3.1, 0),
    aR = grp(body, 1.35, 3.1, 0);
  [aL, aR].forEach((a, i) => {
    const s = i ? 1 : -1;
    box(a, 0.36, 1.75, 0.36, 0x264653, s * 0.12, -0.75, 0, 0, 0, s * 0.18);
    box(a, 0.65, 0.55, 0.65, 0x2a9d8f, s * 0.25, -1.75, 0.1);
  });
  cyl(body, 0.38, 0.7, 0x8d6e63, -0.55, 4.82, -0.2);
  cone(body, 0.45, 0.38, 0x5d4037, -0.55, 5.34, -0.2);
  cyl(body, 0.08, 1.0, 0xcbd5e1, 0.45, 4.95, 0, 0, 0, 0, { m: 0.7 });
  const beacon = sph(body, 0.16, 0xff2a54, 0.45, 5.45, 0, 1, 1, 1, { e: 0xff2a54, ei: 1.2, u: 1 });
  return (t, a) => {
    const w = Math.sin(t * 4.2);
    lL.rotation.x = w * 0.45 * (1 - a * 0.5);
    lR.rotation.x = -w * 0.45 * (1 - a * 0.5);
    body.position.y = 1.5 + Math.abs(w) * 0.18 - a * 0.25;
    body.rotation.z = w * 0.06;
    body.rotation.x = a * 0.28 + Math.sin(t * 14) * 0.04 * a;
    tie.rotation.z = -w * 0.22;
    tie.rotation.x = -a * 1.15 - Math.sin(t * 12) * 0.2 * a;
    aL.rotation.x = -w * 0.5 - a * 1.7;
    aR.rotation.x = w * 0.5 - a * 1.7;
    beacon.material.emissiveIntensity = 0.8 + Math.sin(t * 9) * 0.6 + a * 1.8;
    wins[0].material.emissiveIntensity = 0.55 + a * 1.4;
    animFace(fc, t, a);
  };
}

function b1Grandma(root) {
  const scoot = grp(root, 0, 0.45, 0);
  const wF = cyl(scoot, 0.45, 0.32, 0x222222, 0, 0, 1.35, 0, 0, Math.PI / 2);
  const wL = cyl(scoot, 0.45, 0.32, 0x222222, -0.88, 0, -1.05, 0, 0, Math.PI / 2);
  const wR = cyl(scoot, 0.45, 0.32, 0x222222, 0.88, 0, -1.05, 0, 0, Math.PI / 2);
  box(scoot, 1.75, 0.42, 2.7, 0x2ec4b6, 0, 0.35, 0.05);
  box(scoot, 1.3, 0.85, 1.15, 0x20a4f3, 0, 0.9, -0.65);
  cyl(scoot, 0.14, 1.9, 0xe2e8f0, 0, 1.35, 1.12, -0.22, 0, 0, { m: 0.7 });
  box(scoot, 1.45, 0.14, 0.14, 0xe2e8f0, 0, 2.25, 0.92, 0, 0, 0, { m: 0.7 });
  box(scoot, 0.95, 0.72, 0.62, 0xd4a373, 0, 1.78, 1.48);
  sph(scoot, 0.25, 0xff595e, -0.2, 2.2, 1.5);
  sph(scoot, 0.24, 0xffca3a, 0.22, 2.22, 1.46);
  const flL = [],
    flR = [];
  [-0.68, 0.68].forEach((x, idx) => {
    cyl(scoot, 0.38, 1.75, 0xff3b30, x, 1.05, -1.35, Math.PI / 2, 0, 0);
    cone(scoot, 0.4, 0.6, 0xf8fafc, x, 1.05, -0.2, Math.PI / 2, 0, 0);
    const fl = cone(scoot, 0.34, 1.25, 0xffbe0b, x, 1.05, -2.7, -Math.PI / 2, 0, 0, {
      e: 0xff6b00,
      ei: 1.4,
      u: 1,
    });
    (idx ? flR : flL).push(fl);
  });
  const gm = grp(scoot, 0, 1.5, -0.35);
  sph(gm, 1.05, 0x9b5de5, 0, 1.05, 0, 1, 1.15, 0.95);
  box(gm, 1.15, 1.25, 0.22, 0xfefae0, 0, 0.95, 0.92);
  const head = grp(gm, 0, 2.55, 0.12);
  sph(head, 0.85, 0xffcdb2, 0, 0, 0);
  sph(head, 0.75, 0xe5e7eb, 0, 0.68, -0.15, 1.05, 0.9, 1.05);
  sph(head, 0.45, 0xf3f4f6, 0, 1.38, -0.2);
  tor(head, 0.24, 0xffd166, -0.3, 0.08, 0.78, 0, 0, 0, 0.5, { m: 0.7 });
  tor(head, 0.24, 0xffd166, 0.3, 0.08, 0.78, 0, 0, 0, 0.5, { m: 0.7 });
  const fc = face(head, 0, 0.76, 0.95, 0xd1d5db, 0xffffff, 0x22223b, 0xe63946);
  const aL = grp(gm, -0.95, 1.65, 0.25),
    aR = grp(gm, 0.95, 1.65, 0.25);
  cyl(aL, 0.2, 1.35, 0x9b5de5, 0, -0.45, 0.55, 1.0, 0, 0);
  cyl(aR, 0.2, 1.25, 0x9b5de5, 0, -0.2, 0.45, 0.7, 0, 0);
  box(aR, 0.75, 0.72, 0.38, 0xc9184a, 0.15, 0.25, 1.15);
  cyl(aR, 0.05, 1.5, 0xffd166, 0.15, 0.45, 1.2, 0.5, 0, 0);
  return (t, a) => {
    const bob = Math.sin(t * 7);
    wF.rotation.x = wL.rotation.x = wR.rotation.x = t * (6 + a * 16);
    scoot.position.y = 0.45 + Math.abs(bob) * 0.12 + a * 0.45;
    scoot.rotation.x = -0.04 * bob - a * 0.32;
    head.rotation.z = Math.sin(t * 4) * 0.08;
    aR.rotation.x = -0.3 - a * 1.1 + Math.sin(t * 14) * 0.35 * a;
    [flL[0], flR[0]].forEach((fl) => {
      const s = 0.7 + Math.sin(t * 28) * 0.22 + a * 1.25;
      fl.scale.set(0.34 * (1 + a * 0.35), 1.25 * s, 0.34 * (1 + a * 0.35));
      fl.position.z = -2.1 - 0.62 * s;
      fl.material.emissiveIntensity = 1.0 + a * 2.2;
    });
    animFace(fc, t, a, 0.12);
  };
}

function b2Supermarket(root) {
  const lL = grp(root, -0.68, 1.6, -0.35),
    lR = grp(root, 0.68, 1.6, -0.35);
  [lL, lR].forEach((l) => {
    cyl(l, 0.32, 0.85, 0xd4a373, 0, -0.42, 0);
    cyl(l, 0.24, 0.65, 0xffd6ba, 0, -1.05, 0);
    box(l, 0.58, 0.38, 1.0, 0xf8fafc, 0, -1.41, 0.2);
  });
  const body = grp(root, 0, 1.6, -0.35);
  sph(body, 1.48, 0x00b4d8, 0, 1.75, 0, 1.05, 1.18, 0.95);
  cyl(body, 1.54, 0.34, 0xffd166, 0, 1.9, 0);
  cyl(body, 1.48, 0.32, 0xffd166, 0, 1.15, 0);
  box(body, 1.05, 0.45, 0.5, 0xff006e, 0, 0.65, 1.25);
  const head = grp(body, 0, 3.75, 0.15);
  sph(head, 0.88, 0xffcdb2, 0, 0, 0);
  sph(head, 0.92, 0xe63946, 0, 0.35, -0.05, 1, 0.65, 1.05);
  box(head, 1.25, 0.14, 0.85, 0xc1121f, 0, 0.38, 0.72, 0.12, 0, 0);
  const fc = face(head, -0.05, 0.78, 1.0, 0x5c3a21, 0xffffff, 0x111111, 0x9b2226);
  const aL = grp(body, -1.48, 2.55, 0.2),
    aR = grp(body, 1.48, 2.55, 0.2);
  cyl(aL, 0.28, 1.45, 0xffcdb2, 0, -0.45, 0.65, 0.9, 0, 0);
  cyl(aR, 0.28, 1.45, 0xffcdb2, 0, -0.35, 0.5, 0.7, 0, 0);
  cyl(aR, 0.22, 1.95, 0xe09f3e, 0.15, 0.45, 1.1, 0.25, 0, -0.2);
  box(aR, 0.85, 0.52, 0.08, 0xffea00, -0.25, -0.1, 1.25, 0, 0.2, 0.15, { e: 0xffaa00, ei: 0.4 });
  const cart = grp(root, 0, 0.3, 1.55);
  [-0.78, 0.78].forEach((x) =>
    [-0.55, 0.55].forEach((z) => cyl(cart, 0.28, 0.16, 0x334155, x, 0, z, 0, 0, Math.PI / 2)),
  );
  box(cart, 1.85, 1.25, 1.35, 0x94a3b8, 0, 1.1, 0, 0, 0, 0, { m: 0.75, op: 0.65 });
  box(cart, 1.92, 0.14, 0.14, 0xe63946, 0, 1.85, -0.72);
  const groc = grp(cart, 0, 1.8, 0);
  box(groc, 0.65, 0.95, 0.32, 0xff595e, -0.45, 0.35, 0.1, 0, 0.2, -0.1);
  sph(groc, 0.48, 0x38b000, 0.38, 0.22, 0.15, 1.1, 0.85, 0.95);
  cyl(groc, 0.26, 0.55, 0xffffff, 0, 0.65, -0.2);
  cyl(groc, 0.26, 0.55, 0xffffff, -0.28, 0.22, -0.25);
  box(groc, 0.45, 0.75, 0.45, 0x4cc9f0, 0.48, 0.5, -0.25);
  return (t, a) => {
    const w = Math.sin(t * 4.5);
    lL.rotation.x = w * 0.42;
    lR.rotation.x = -w * 0.42;
    body.rotation.z = w * 0.08;
    body.position.y = 1.6 + Math.abs(w) * 0.15;
    cart.position.z = 1.55 + Math.sin(t * 4.5) * 0.1 + a * 0.85;
    cart.rotation.x = a * 0.22;
    groc.position.y = 1.8 + Math.abs(Math.sin(t * 9)) * (0.08 + a * 0.42);
    aR.rotation.x = -a * 1.45 + Math.sin(t * 14) * 0.35 * a;
    animFace(fc, t, a);
  };
}

function b3KevinMoon(root) {
  const kevin = grp(root, 0, 0, 0);
  const lL = grp(kevin, -0.35, 1.25, 0),
    lR = grp(kevin, 0.35, 1.25, 0);
  [lL, lR].forEach((l) => {
    box(l, 0.36, 1.0, 0.38, 0xc2a878, 0, -0.5, 0);
    box(l, 0.42, 0.28, 0.68, 0x5c3a21, 0, -1.11, 0.12);
  });
  const torso = grp(kevin, 0, 1.25, 0);
  box(torso, 1.15, 1.35, 0.65, 0x4ea8de, 0, 0.68, 0);
  box(torso, 0.22, 0.75, 0.1, 0x1d3557, 0, 0.8, 0.34);
  const head = grp(torso, 0, 1.72, 0);
  sph(head, 0.48, 0xffd6ba, 0, 0, 0);
  sph(head, 0.5, 0x6f4518, 0, 0.24, -0.06, 1.02, 0.65, 1.02);
  const fc = face(head, -0.02, 0.42, 0.62, 0x5c3a21, 0xffffff, 0x111111, 0xd62828);
  const sweat = sph(head, 0.1, 0x4cc9f0, 0.55, 0.15, 0.2, 0.7, 1.35, 0.7);
  const aL = grp(torso, -0.68, 1.15, 0),
    aR = grp(torso, 0.68, 1.15, 0);
  [aL, aR].forEach((a, i) => {
    const s = i ? 1 : -1;
    cyl(a, 0.14, 1.25, 0x4ea8de, s * 0.18, 0.62, 0, 0, 0, -s * 0.22);
    sph(a, 0.18, 0xffd6ba, s * 0.34, 1.28, 0);
  });
  const moonPiv = grp(torso, 0, 2.25, 0);
  const moon = grp(moonPiv, 0, 1.4, 0);
  const mCore = sph(moon, 1.85, 0xdbe2ef, 0, 0, 0, 1, 1, 1, { e: 0x94a3b8, ei: 0.25, u: 1 });
  const craters = [
    [-0.95, 0.55, 1.4, 0.42],
    [0.85, 0.3, 1.48, 0.5],
    [0.1, -0.75, 1.55, 0.38],
    [-0.6, -0.4, -1.55, 0.46],
    [1.1, 0.9, -0.9, 0.36],
    [-1.35, -0.2, 0.5, 0.34],
  ];
  craters.forEach(([x, y, z, r]) => sph(moon, r, 0x9aa5b8, x, y, z, 1, 1, 0.55));
  cyl(moon, 0.04, 0.85, 0xe2e8f0, 0.25, 2.1, 0.15);
  box(moon, 0.55, 0.34, 0.05, 0xff595e, 0.52, 2.35, 0.15);
  box(moon, 0.42, 0.32, 0.42, 0xffd166, -0.55, 1.88, 0.35, 0, 0.3, 0.25, { m: 0.6 });
  return (t, a) => {
    const shake = Math.sin(t * 16) * (0.03 + a * 0.07);
    torso.position.y = 1.25 - a * 0.25 + Math.sin(t * 5) * 0.05;
    lL.scale.y = lR.scale.y = 1 - a * 0.16;
    moonPiv.rotation.x = a * 0.85 + Math.sin(t * 3) * 0.06;
    moonPiv.rotation.z = shake;
    moon.rotation.y = t * (0.45 + a * 2.5);
    mCore.material.emissiveIntensity = 0.2 + a * 1.1;
    sweat.position.y = 0.2 - ((t * 1.8) % 0.65);
    aL.rotation.x = aR.rotation.x = a * 0.7;
    animFace(fc, t, a, 0.25);
  };
}

function b4TicketEmperor(root) {
  const body = grp(root, 0, 0, 0);
  box(body, 0.55, 0.5, 0.95, 0x1b263b, -0.55, 0.25, 0.15);
  box(body, 0.55, 0.5, 0.95, 0x1b263b, 0.55, 0.25, 0.15);
  cyl(body, 1.25, 1.55, 0x5a189a, 0, 1.2, 0);
  box(body, 1.95, 2.35, 1.25, 0x1d3557, 0, 3.05, 0);
  box(body, 2.05, 0.35, 1.32, 0x111827, 0, 2.05, 0);
  box(body, 0.65, 0.58, 0.35, 0x94a3b8, 0, 2.08, 0.72, 0, 0, 0, { m: 0.7 });
  const mFlag = box(body, 0.42, 0.25, 0.12, 0xff2a54, 0, 2.1, 0.9, 0, 0, 0, { e: 0xff0033, ei: 0.8, u: 1 });
  sph(body, 0.45, 0xffd166, -1.15, 4.15, 0, 1.1, 0.65, 1, { m: 0.6 });
  sph(body, 0.45, 0xffd166, 1.15, 4.15, 0, 1.1, 0.65, 1, { m: 0.6 });
  const cape = box(body, 2.1, 3.6, 0.18, 0xc1121f, 0, 2.45, -0.78, 0.15, 0, 0);
  const head = grp(body, 0, 4.85, 0);
  sph(head, 0.78, 0xffcdb2, 0, 0, 0);
  const fc = face(head, 0.05, 0.72, 0.92, 0x22223b, 0xffffff, 0x111111, 0x6a040f);
  tor(head, 0.22, 0xffd166, 0.25, 0.12, 0.78, 0, 0, 0, 0.4, { m: 0.8 });
  box(head, 0.48, 0.14, 0.15, 0x22223b, -0.22, -0.14, 0.78, 0, 0, 0.22);
  box(head, 0.48, 0.14, 0.15, 0x22223b, 0.22, -0.14, 0.78, 0, 0, -0.22);
  cyl(head, 0.8, 0.35, 0xffd166, 0, 0.78, 0, 0, 0, 0, { m: 0.75 });
  cone(head, 0.62, 1.15, 0xff6d00, 0, 1.48, 0);
  cyl(head, 0.44, 0.18, 0xffffff, 0, 1.45, 0);
  const aL = grp(body, -1.25, 3.85, 0.15),
    aR = grp(body, 1.25, 3.85, 0.15);
  cyl(aL, 0.24, 1.35, 0x1d3557, -0.1, -0.55, 0.45, 0.7, 0, 0);
  const tix = grp(aL, -0.1, -0.75, 1.0);
  const cards = [];
  for (let i = 0; i < 6; i++) {
    cards.push(
      box(tix, 0.62, 0.9, 0.06, i % 2 ? 0xffee32 : 0xffd100, 0, 0, i * 0.09, 0, 0, (i - 2.5) * 0.08),
    );
  }
  cyl(aR, 0.24, 1.35, 0x1d3557, 0.1, -0.55, 0.4, 0.7, 0, 0);
  cyl(aR, 0.09, 3.6, 0xffd166, 0.2, 0.15, 1.0, 0.12, 0, 0, { m: 0.8 });
  tor(aR, 0.45, 0xffbe0b, 0.2, 1.95, 1.22, 0, 0, 0, 0.8);
  box(aR, 0.75, 0.28, 0.28, 0xe63946, 0.2, 1.95, 1.22);
  return (t, a) => {
    const b = Math.sin(t * 3.8);
    body.position.y = Math.abs(b) * 0.12;
    cape.rotation.x = 0.15 + Math.sin(t * 5) * 0.08 + a * 0.35;
    aR.rotation.x = -0.25 + b * 0.15 - a * 1.15;
    aL.rotation.x = -a * 0.5;
    cards.forEach((c, i) => {
      c.position.z = i * (0.09 + a * 0.28);
      c.rotation.x = a * (0.25 + i * 0.12);
    });
    mFlag.rotation.z = Math.sin(t * 6) * 0.35 + a * 1.1;
    mFlag.material.emissiveIntensity = 0.5 + a * 2.2;
    animFace(fc, t, a, -0.1);
  };
}

function b5PigeonGod(root) {
  sph(root, 1.45, 0xf1f5f9, 0, 0.35, 0, 1.2, 0.32, 1.05);
  const legL = cyl(root, 0.1, 1.15, 0xff6b6b, -0.48, 1.05, 0.1);
  const legR = cyl(root, 0.1, 1.15, 0xff6b6b, 0.48, 1.05, 0.1);
  box(root, 0.42, 0.14, 0.65, 0xff6b6b, -0.48, 0.52, 0.28);
  box(root, 0.42, 0.14, 0.65, 0xff6b6b, 0.48, 0.52, 0.28);
  const body = grp(root, 0, 2.75, 0);
  sph(body, 1.35, 0x94a3b8, 0, 0, 0, 1.0, 1.18, 1.22);
  cyl(body, 0.92, 0.55, 0x06d6a0, 0, 1.25, 0.15, 0, 0, 0, { m: 0.45, r: 0.3 });
  cyl(body, 1.05, 0.32, 0x9b5de5, 0, 0.92, 0.12, 0, 0, 0, { m: 0.45, r: 0.3 });
  box(body, 1.45, 0.2, 1.45, 0x475569, 0, -0.45, -1.45, -0.35, 0, 0);
  const wL = grp(body, -1.05, 0.55, -0.1),
    wR = grp(body, 1.05, 0.55, -0.1);
  [wL, wR].forEach((w, i) => {
    const s = i ? 1 : -1;
    box(w, 1.25, 1.1, 0.22, 0x64748b, s * 0.62, 0, 0, 0, 0, s * 0.15);
    box(w, 0.95, 0.82, 0.18, 0xe2e8f0, s * 1.15, -0.25, -0.05, 0, 0, s * 0.28);
    box(w, 1.35, 0.2, 0.25, 0xffd166, s * 0.72, 0.52, 0.04, 0, 0, s * 0.15, { m: 0.7 });
  });
  const head = grp(body, 0, 1.95, 0.35);
  sph(head, 0.68, 0x94a3b8, 0, 0.2, 0);
  sph(head, 0.2, 0xff9f1c, -0.42, 0.32, 0.48, 1, 1, 0.6, { e: 0xff9f1c, ei: 0.7 });
  sph(head, 0.2, 0xff9f1c, 0.42, 0.32, 0.48, 1, 1, 0.6, { e: 0xff9f1c, ei: 0.7 });
  sph(head, 0.09, 0x111111, -0.44, 0.32, 0.58);
  sph(head, 0.09, 0x111111, 0.44, 0.32, 0.58);
  sph(head, 0.2, 0xf8fafc, 0, 0.22, 0.66, 1.1, 0.75, 0.75);
  const bTop = cone(head, 0.22, 0.78, 0xffbe0b, 0, 0.15, 0.98, Math.PI / 2, 0, 0);
  const bBot = cone(head, 0.16, 0.58, 0xfb8500, 0, 0.0, 0.88, Math.PI / 2 + 0.15, 0, 0);
  const halo = grp(head, 0, 1.45, -0.1);
  const hRing = tor(halo, 0.95, 0xffd166, 0, 0, 0, Math.PI / 2 - 0.15, 0, 0, 0.7, {
    e: 0xffbe0b,
    ei: 0.9,
    u: 1,
  });
  const crumbs = [];
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    crumbs.push(add(halo, G.o, 0xf4a261, Math.cos(ang) * 1.15, 0.1, Math.sin(ang) * 1.15, 0.2, 0.16, 0.2));
  }
  return (t, a) => {
    const fl = Math.sin(t * (4 + a * 8));
    body.position.y = 2.75 + Math.sin(t * 3) * 0.15 + a * 0.25;
    legL.scale.y = legR.scale.y = 1 + Math.sin(t * 3) * 0.08;
    wL.rotation.z = 0.2 + fl * (0.35 + a * 0.45);
    wR.rotation.z = -0.2 - fl * (0.35 + a * 0.45);
    const peck = Math.pow(Math.max(0, Math.sin(t * 14)), 2) * a;
    head.position.z = 0.35 + Math.sin(t * 6) * 0.14 + peck * 0.85;
    head.rotation.x = peck * 0.65;
    bTop.rotation.x = Math.PI / 2 - peck * 0.3;
    bBot.rotation.x = Math.PI / 2 + 0.15 + peck * 0.55;
    halo.rotation.y = t * (1.2 + a * 4.5);
    hRing.material.emissiveIntensity = 0.8 + a * 2.0;
  };
}

function b6GravityCEO(root) {
  const pad = tor(root, 1.35, 0x00f5d4, 0, 0.16, 0, Math.PI / 2, 0, 0, 0.45, { e: 0x00f5d4, ei: 1.0, u: 1 });
  const suit = grp(root, 0, 2.2, 0);
  box(suit, 0.46, 1.45, 0.48, 0x1e293b, -0.42, -0.95, 0);
  box(suit, 0.46, 1.45, 0.48, 0x1e293b, 0.42, -0.95, 0);
  box(suit, 0.52, 0.28, 0.82, 0x0f172a, -0.42, -1.75, 0.16);
  box(suit, 0.52, 0.28, 0.82, 0x0f172a, 0.42, -1.75, 0.16);
  box(suit, 1.95, 2.15, 1.05, 0x1e293b, 0, 0.92, 0);
  box(suit, 0.72, 1.65, 0.14, 0xf8fafc, 0, 1.15, 0.52);
  const tie = box(suit, 0.26, 1.45, 0.12, 0x00f5d4, 0, 1.05, 0.6, 0, 0, 0, { e: 0x00f5d4, ei: 0.9, u: 1 });
  cyl(suit, 0.18, 0.65, 0x00f5d4, 0, 2.25, 0, 0, 0, 0, { e: 0x00f5d4, ei: 1.2, op: 0.65 });
  const head = grp(suit, 0, 3.15, 0);
  sph(head, 0.74, 0xffcdb2, 0, 0, 0);
  box(head, 1.45, 0.45, 1.45, 0x0f172a, 0, 0.55, -0.05);
  const visor = box(head, 1.22, 0.38, 0.3, 0x111827, 0, 0.1, 0.68, 0, 0, 0, { e: 0x00bbf9, ei: 0.9, u: 1 });
  const grin = box(head, 0.55, 0.14, 0.12, 0xffffff, 0, -0.32, 0.7);
  const hL = grp(suit, -1.65, 1.25, 0.25),
    hR = grp(suit, 1.65, 1.25, 0.25);
  box(hL, 0.42, 0.72, 0.42, 0x1e293b, 0, 0.2, 0);
  sph(hL, 0.26, 0xffcdb2, 0, -0.25, 0.1);
  box(hL, 0.95, 0.72, 0.3, 0x6f4518, -0.25, -0.82, 0.15, 0, 0.3, 0.1);
  box(hR, 0.42, 0.72, 0.42, 0x1e293b, 0, 0.2, 0);
  sph(hR, 0.26, 0xffcdb2, 0, -0.25, 0.1);
  const apple = sph(hR, 0.38, 0xff006e, 0.1, 0.65, 0.35, 1, 1, 1, { e: 0xff006e, ei: 0.5 });
  const orb = grp(suit, 0, 3.35, 0);
  tor(orb, 1.55, 0x00bbf9, 0, 0, 0, Math.PI / 2 + 0.25, 0, 0, 0.3, { e: 0x00bbf9, ei: 0.7 });
  box(orb, 0.35, 0.4, 0.35, 0xffd166, 1.55, 0.1, 0);
  box(orb, 0.48, 0.2, 0.26, 0xff595e, -1.55, -0.1, 0);
  cyl(orb, 0.2, 0.35, 0xffffff, 0, 0.15, 1.55);
  return (t, a) => {
    const fl = Math.sin(t * 3.2);
    suit.position.y = 2.2 + fl * 0.28 + a * 0.4;
    suit.rotation.x = a * 0.24;
    head.position.y = 3.15 + Math.sin(t * 4.5 + 1) * 0.14;
    hL.position.y = 1.25 + Math.sin(t * 3.8 + 2) * 0.22 - a * 0.85;
    hR.position.y = 1.25 + Math.sin(t * 3.8 + 4) * 0.22 - a * 0.85;
    hL.position.z = hR.position.z = 0.25 + a * 0.85;
    apple.rotation.y = t * 3;
    orb.rotation.y = t * (1.4 + a * 5.5);
    orb.rotation.z = Math.sin(t * 2.5) * 0.22;
    const ps = 1 + Math.sin(t * 6) * 0.08 + a * 0.45;
    pad.scale.set(1.35 * ps, 1.35 * ps, 0.6);
    pad.material.emissiveIntensity = 0.9 + a * 2.2;
    visor.material.emissiveIntensity = 0.8 + a * 2.0;
    tie.material.emissiveIntensity = 0.7 + a * 1.8;
    grin.scale.y = 0.14 * (1 + a * 1.3);
  };
}

function b7MechaMIL(root) {
  const lL = grp(root, -0.62, 1.4, 0),
    lR = grp(root, 0.62, 1.4, 0);
  [lL, lR].forEach((l) => {
    cyl(l, 0.2, 1.15, 0x94a3b8, 0, -0.58, 0, 0, 0, 0, { m: 0.8 });
    box(l, 0.68, 0.34, 1.05, 0xe07a5f, 0, -1.23, 0.16, 0, 0, 0, { m: 0.4 });
  });
  const body = grp(root, 0, 1.4, 0);
  cone(body, 1.45, 1.65, 0xff8fab, 0, 0.85, 0, 0, 0, 0, { m: 0.45 });
  tor(body, 1.38, 0xf8fafc, 0, 0.18, 0, Math.PI / 2, 0, 0, 0.45);
  box(body, 1.75, 1.65, 1.15, 0x48cae4, 0, 2.35, 0, 0, 0, 0, { m: 0.55 });
  cyl(body, 0.44, 0.16, 0xf8fafc, 0, 2.45, 0.62, Math.PI / 2, 0, 0);
  const needle = box(body, 0.08, 0.34, 0.08, 0xe63946, 0, 2.45, 0.72);
  for (let i = -2; i <= 2; i++) sph(body, 0.14, 0xfefae0, i * 0.3, 3.22, 0.55);
  const sL = sph(body, 0.28, 0xe2e8f0, -1.1, 3.6, 0, 1, 1, 1, { op: 0.75 });
  const sR = sph(body, 0.28, 0xe2e8f0, 1.1, 3.6, 0, 1, 1, 1, { op: 0.75 });
  const head = grp(body, 0, 4.0, 0);
  box(head, 1.3, 1.15, 1.15, 0xcbd5e1, 0, 0.15, 0, 0, 0, 0, { m: 0.7 });
  const jaw = box(head, 1.05, 0.34, 0.85, 0x94a3b8, 0, -0.45, 0.15, 0, 0, 0, { m: 0.7 });
  const gL = box(head, 0.52, 0.26, 0.16, 0xff006e, -0.34, 0.22, 0.62, 0, 0, -0.2, {
    e: 0xff0055,
    ei: 0.8,
    u: 1,
  });
  const gR = box(head, 0.52, 0.26, 0.16, 0xff006e, 0.34, 0.22, 0.62, 0, 0, 0.2, {
    e: 0xff0055,
    ei: 0.8,
    u: 1,
  });
  const curlers = grp(head, 0, 0.95, 0);
  [-0.55, 0, 0.55].forEach((x, i) =>
    cyl(curlers, 0.24, 0.75, i % 2 ? 0xffbe0b : 0xff595e, x, 0.12, 0, Math.PI / 2, 0, 0),
  );
  cyl(curlers, 0.22, 0.75, 0x8338ec, -0.3, 0.48, -0.1, Math.PI / 2, 0, 0);
  cyl(curlers, 0.22, 0.75, 0x3a86ff, 0.3, 0.48, -0.1, Math.PI / 2, 0, 0);
  const aL = grp(body, -1.15, 2.95, 0.1),
    aR = grp(body, 1.15, 2.95, 0.1);
  cyl(aL, 0.2, 1.25, 0x94a3b8, -0.1, -0.35, 0.5, 0.9, 0, 0, { m: 0.75 });
  const finger = cyl(aL, 0.1, 0.85, 0xf8fafc, -0.1, 0.2, 1.15, 0.25, 0, 0);
  cyl(aR, 0.2, 1.25, 0x94a3b8, 0.1, -0.35, 0.5, 0.9, 0, 0, { m: 0.75 });
  cyl(aR, 0.24, 1.4, 0xd4a373, 0.15, 0.15, 1.15, 0, 0, Math.PI / 2);
  return (t, a) => {
    const w = Math.sin(t * 5);
    lL.rotation.x = w * 0.35;
    lR.rotation.x = -w * 0.35;
    body.rotation.z = w * 0.05;
    needle.rotation.z = 0.8 - a * 1.9 + Math.sin(t * 14) * 0.25 * a;
    jaw.position.y = -0.45 - Math.abs(Math.sin(t * (6 + a * 16))) * (0.06 + a * 0.22);
    finger.rotation.z = Math.sin(t * (9 + a * 14)) * (0.35 + a * 0.35);
    aR.rotation.x = -0.3 - a * 1.45 + Math.sin(t * 12) * 0.3 * a;
    curlers.rotation.y = Math.sin(t * 4) * 0.15;
    const sp = (t * (1.8 + a * 3)) % 1;
    sL.position.y = sR.position.y = 3.55 + sp * (0.85 + a * 0.8);
    sL.scale.setScalar(0.28 * (1 + sp * 0.9));
    sR.scale.setScalar(0.28 * (1 + sp * 0.9));
    gL.material.emissiveIntensity = gR.material.emissiveIntensity = 0.6 + a * 2.5;
  };
}

function b8TubeDictator(root) {
  cyl(root, 1.25, 0.95, 0x1f2937, 0, 0.48, 0);
  box(root, 2.2, 0.22, 0.32, 0xffbe0b, 0, 0.15, 1.08);
  const fan = box(root, 0.9, 0.14, 0.14, 0xe63946, 0, 0.52, 1.22);
  const segs = [];
  let par = root;
  for (let i = 0; i < 5; i++) {
    const sg = grp(par, 0, i === 0 ? 0.95 : 0.95, 0);
    cyl(sg, 0.72 - i * 0.03, 1.02, i === 2 ? 0xff4d6d : 0xe63946, 0, 0.48, 0);
    if (i === 2) {
      box(sg, 1.35, 0.24, 0.2, 0xffd166, 0, 0.45, 0.68, 0, 0, 0.65);
      sph(sg, 0.18, 0x06d6a0, -0.32, 0.58, 0.72);
      sph(sg, 0.18, 0x3a86ff, 0.08, 0.45, 0.72);
    }
    segs.push(sg);
    par = sg;
  }
  const armL = [],
    armR = [];
  [-1, 1].forEach((s, idx) => {
    let ap = segs[3];
    for (let j = 0; j < 3; j++) {
      const ag = grp(ap, j === 0 ? s * 0.72 : s * 0.68, j === 0 ? 0.65 : 0, 0);
      cyl(ag, 0.24, 0.75, 0xe63946, s * 0.34, 0, 0, 0, 0, Math.PI / 2);
      if (j === 2) sph(ag, 0.28, 0xff4d6d, s * 0.75, 0, 0);
      (idx ? armR : armL).push(ag);
      ap = ag;
    }
  });
  const head = segs[4];
  const fc = face(head, 0.5, 0.64, 0.92, 0x111111, 0xffffff, 0x111111, 0x111111);
  box(head, 0.46, 0.14, 0.14, 0x111111, 0, 0.36, 0.72);
  cyl(head, 0.78, 0.42, 0x1b4332, 0, 1.18, 0);
  box(head, 1.15, 0.12, 0.75, 0x111827, 0, 0.96, 0.48);
  add(head, G.o, 0xffd166, 0, 1.24, 0.72, 0.18, 0.18, 0.1);
  return (t, a) => {
    fan.rotation.z = t * 22;
    segs.forEach((sg, i) => {
      const ph = t * (5.2 + a * 6.5) - i * 0.75;
      sg.rotation.z = Math.sin(ph) * (0.22 + i * 0.04) * (1 - a * 0.45);
      sg.rotation.x = Math.cos(ph * 0.8) * 0.14 + a * (i < 2 ? 0.26 : 0.12);
    });
    armL.forEach((ag, j) => {
      ag.rotation.z = Math.sin(t * (7 + a * 9) - j * 0.9) * (0.55 + a * 0.45);
      ag.rotation.y = Math.cos(t * 6 - j) * 0.4 + a * 0.45;
    });
    armR.forEach((ag, j) => {
      ag.rotation.z = -Math.sin(t * (7 + a * 9) - j * 0.9 + 1) * (0.55 + a * 0.45);
      ag.rotation.y = -Math.cos(t * 6 - j) * 0.4 - a * 0.45;
    });
    animFace(fc, t, a, -0.05);
  };
}

function b9DMVOffice(root) {
  const lL = grp(root, -0.82, 1.5, 0),
    lR = grp(root, 0.82, 1.5, 0);
  [lL, lR].forEach((l) => {
    box(l, 0.56, 1.22, 0.58, 0xb8a386, 0, -0.6, 0);
    box(l, 0.68, 0.34, 1.05, 0x4a3525, 0, -1.32, 0.2);
  });
  const bldg = grp(root, 0, 1.5, 0);
  box(bldg, 3.05, 3.7, 2.05, 0xd8e2dc, 0, 1.85, 0);
  box(bldg, 3.25, 0.32, 2.25, 0x9d8189, 0, 3.82, 0);
  box(bldg, 2.45, 0.88, 0.5, 0x264653, 0, 4.4, 0.55);
  box(bldg, 0.45, 0.55, 0.12, 0xffd166, -0.75, 4.4, 0.84);
  box(bldg, 0.45, 0.55, 0.12, 0xffd166, 0, 4.4, 0.84);
  box(bldg, 0.45, 0.55, 0.12, 0xffd166, 0.75, 4.4, 0.84);
  const led = box(bldg, 1.35, 0.42, 0.16, 0xff2a54, 0, 3.35, 1.06, 0, 0, 0, { e: 0xff0033, ei: 1.0, u: 1 });
  box(bldg, 0.82, 0.72, 0.12, 0x90e0ef, -0.72, 2.45, 1.04);
  box(bldg, 0.82, 0.72, 0.12, 0x90e0ef, 0.72, 2.45, 1.04);
  sph(bldg, 0.14, 0x111111, -0.72, 2.35, 1.12);
  sph(bldg, 0.14, 0x111111, 0.72, 2.35, 1.12);
  const blL = box(bldg, 0.86, 0.42, 0.16, 0x6c757d, -0.72, 2.66, 1.1);
  const blR = box(bldg, 0.86, 0.42, 0.16, 0x6c757d, 0.72, 2.66, 1.1);
  box(bldg, 1.2, 0.24, 0.15, 0x1b263b, 0, 1.38, 1.05);
  const rib = grp(bldg, 0, 1.38, 1.12);
  for (let i = 0; i < 3; i++)
    box(rib, 0.48, 0.42, 0.05, i % 2 ? 0xffffff : 0xff595e, 0, -0.22 - i * 0.4, i * 0.08, -0.2, 0, 0);
  box(bldg, 0.55, 0.55, 0.45, 0xf77f00, -0.95, 0.45, 1.25);
  box(bldg, 0.55, 0.55, 0.45, 0xf77f00, 0.95, 0.45, 1.25);
  const aL = grp(bldg, -1.65, 2.15, 0.2),
    aR = grp(bldg, 1.65, 2.15, 0.2);
  cyl(aL, 0.22, 1.3, 0xb8a386, -0.15, -0.4, 0.5, 0.85, 0, 0);
  box(aL, 0.85, 1.05, 0.12, 0x8d5524, -0.2, -0.5, 1.15, -0.3, 0.2, 0);
  cyl(aR, 0.22, 1.3, 0xb8a386, 0.15, -0.4, 0.5, 0.85, 0, 0);
  cyl(aR, 0.18, 0.75, 0x22223b, 0.2, -0.1, 1.15);
  box(aR, 0.95, 0.35, 0.65, 0xe63946, 0.2, -0.55, 1.15);
  return (t, a) => {
    const sh = Math.sin(t * 2.8);
    lL.rotation.x = sh * 0.25;
    lR.rotation.x = -sh * 0.25;
    bldg.position.y = 1.5 + Math.abs(sh) * 0.08 + Math.sin(t * 26) * 0.05 * a;
    bldg.rotation.z = sh * 0.04;
    blL.scale.y = blR.scale.y = 0.42 * (1 - a * 0.72);
    blL.position.y = blR.position.y = 2.66 + a * 0.14;
    rib.scale.y = 1 + a * 0.95;
    rib.rotation.x = -0.15 + Math.sin(t * 6) * 0.18 - a * 0.6;
    aR.rotation.x = -0.25 - a * 1.35 + Math.sin(t * 14) * 0.35 * a;
    led.material.emissiveIntensity = 0.7 + Math.sin(t * 8) * 0.3 + a * 2.0;
  };
}

function b10LunarCoach(root) {
  const coach = grp(root, 0, 0, 0);
  const lL = grp(coach, -0.55, 1.65, 0),
    lR = grp(coach, 0.55, 1.65, 0);
  [lL, lR].forEach((l) => {
    cyl(l, 0.34, 1.1, 0xf1f5f9, 0, -0.55, 0);
    box(l, 0.68, 0.46, 1.02, 0xfb8500, 0, -1.42, 0.16);
  });
  const body = grp(coach, 0, 1.65, 0);
  box(body, 1.85, 0.82, 1.25, 0x1d3557, 0, 0.2, 0);
  box(body, 2.05, 1.95, 1.32, 0x0077b6, 0, 1.55, 0);
  box(body, 2.1, 0.25, 1.36, 0xffd166, 0, 1.55, 0);
  box(body, 1.35, 1.65, 0.78, 0xe2e8f0, 0, 1.65, -0.95);
  box(body, 1.15, 0.85, 0.1, 0xffffff, 0, 2.95, -1.25);
  tor(body, 0.34, 0xff595e, 0, 2.68, -0.88, Math.PI / 2, 0, 0, 0.6);
  const whis = cyl(body, 0.14, 0.34, 0xffd166, 0, 2.15, 0.76, 0, 0, Math.PI / 2, { m: 0.8 });
  const head = grp(body, 0, 3.45, 0);
  sph(head, 0.65, 0xff8fa3, 0, -0.05, 0);
  const fc = face(head, -0.05, 0.6, 0.78, 0x7f1d1d, 0xffffff, 0x111111, 0x6a040f);
  const helm = sph(head, 0.98, 0x90e0ef, 0, 0.05, 0, 1, 1, 1, { op: 0.38, r: 0.15, m: 0.3, u: 1 });
  tor(head, 0.88, 0xfb8500, 0, -0.78, 0, Math.PI / 2, 0, 0, 0.45);
  sph(head, 0.62, 0xe63946, 0, 1.12, -0.05, 1.05, 0.52, 1.05);
  box(head, 0.92, 0.12, 0.65, 0xc1121f, 0, 1.02, 0.56, 0.15, 0, 0);
  const aL = grp(body, -1.22, 2.2, 0.1),
    aR = grp(body, 1.22, 2.2, 0.1);
  cyl(aL, 0.28, 1.35, 0xf8fafc, -0.1, -0.4, 0.45, 0.8, 0, 0);
  box(aL, 0.92, 0.75, 0.1, 0x06d6a0, -0.15, -0.45, 1.12, -0.25, 0.25, 0, { e: 0x06d6a0, ei: 0.5 });
  cyl(aR, 0.28, 1.35, 0xf8fafc, 0.1, -0.4, 0.45, 0.8, 0, 0);
  const ball = grp(aR, 0.25, -0.9, 1.15);
  sph(ball, 0.58, 0xff6d00, 0, 0, 0, 1, 1, 1, { e: 0xff6d00, ei: 0.35 });
  tor(ball, 0.58, 0x111827, 0, 0, 0, 0, 0, 0, 0.22);
  tor(ball, 0.58, 0x111827, 0, 0, 0, Math.PI / 2, 0, 0, 0.22);
  return (t, a) => {
    const hop = Math.abs(Math.sin(t * 2.8));
    coach.position.y = hop * 0.45 + a * 0.55;
    lL.rotation.x = Math.sin(t * 2.8) * 0.28;
    lR.rotation.x = -Math.sin(t * 2.8) * 0.28;
    whis.rotation.z = Math.PI / 2 + Math.sin(t * 14) * (0.2 + a * 0.5);
    aR.rotation.x = -0.2 - a * 1.9 + Math.sin(t * 6) * 0.25;
    ball.position.y = -0.9 - Math.abs(Math.sin(t * 6)) * (0.65 * (1 - a)) + a * 0.9;
    ball.rotation.x = t * 5;
    ball.rotation.z = t * 3;
    aL.rotation.x = -0.15 - a * 0.55 + Math.sin(t * 8) * 0.18;
    helm.material.emissiveIntensity = a * 0.6;
    animFace(fc, t, a, -0.15);
  };
}

function b11CreditsMonster(root) {
  const rL = cyl(root, 0.72, 0.35, 0x1e293b, -0.82, 0.72, 0, 0, 0, Math.PI / 2, { m: 0.6 });
  const rR = cyl(root, 0.72, 0.35, 0x1e293b, 0.82, 0.72, 0, 0, 0, Math.PI / 2, { m: 0.6 });
  cyl(root, 0.3, 0.42, 0xffd166, -0.82, 0.72, 0, 0, 0, Math.PI / 2, { m: 0.8 });
  cyl(root, 0.3, 0.42, 0xffd166, 0.82, 0.72, 0, 0, 0, Math.PI / 2, { m: 0.8 });
  const spine = [];
  const colors = [0xff006e, 0x3a86ff, 0xffbe0b, 0x06d6a0];
  let par = root;
  for (let i = 0; i < 4; i++) {
    const sg = grp(par, 0, i === 0 ? 1.25 : 0.98, 0);
    box(sg, 1.85, 0.94, 0.24, 0x111827, 0, 0.45, 0);
    box(sg, 1.15, 0.68, 0.28, colors[i], 0, 0.45, 0.02, 0, 0, 0, { e: colors[i], ei: 0.55 });
    box(sg, 0.18, 0.74, 0.28, 0xf8fafc, -0.78, 0.45, 0.02);
    box(sg, 0.18, 0.74, 0.28, 0xf8fafc, 0.78, 0.45, 0.02);
    spine.push(sg);
    par = sg;
  }
  const head = grp(spine[3], 0, 1.15, 0.1);
  box(head, 1.95, 1.05, 0.95, 0x111827, 0, 0.42, 0);
  const clap = grp(head, -0.95, 1.0, 0);
  box(clap, 2.02, 0.28, 0.98, 0x111827, 0.95, 0.14, 0);
  box(clap, 0.35, 0.3, 1.0, 0xf8fafc, 0.45, 0.14, 0, 0, 0, -0.3);
  box(clap, 0.35, 0.3, 1.0, 0xf8fafc, 1.35, 0.14, 0, 0, 0, -0.3);
  const eL = cyl(head, 0.24, 0.36, 0xffe066, -0.48, 0.5, 0.58, Math.PI / 2, 0, 0, {
    e: 0xffd166,
    ei: 1.3,
    u: 1,
  });
  const eR = cyl(head, 0.24, 0.36, 0xffe066, 0.48, 0.5, 0.58, Math.PI / 2, 0, 0, {
    e: 0xffd166,
    ei: 1.3,
    u: 1,
  });
  cone(head, 0.45, 1.15, 0xfff3b0, -0.48, 0.5, 1.25, -Math.PI / 2, 0, 0, { op: 0.24, e: 0xffd166, ei: 0.6 });
  cone(head, 0.45, 1.15, 0xfff3b0, 0.48, 0.5, 1.25, -Math.PI / 2, 0, 0, { op: 0.24, e: 0xffd166, ei: 0.6 });
  cyl(head, 0.45, 0.2, 0xffd166, -1.08, 0.45, 0, 0, 0, Math.PI / 2, { m: 0.7 });
  cyl(head, 0.45, 0.2, 0xffd166, 1.08, 0.45, 0, 0, 0, Math.PI / 2, { m: 0.7 });
  const tL = [],
    tR = [];
  [-1, 1].forEach((s, idx) => {
    let tp = spine[2];
    for (let j = 0; j < 3; j++) {
      const tg = grp(tp, j === 0 ? s * 0.95 : s * 0.62, j === 0 ? 0.55 : 0, 0);
      box(tg, 0.65, 0.36, 0.14, 0x111827, s * 0.32, 0, 0);
      box(tg, 0.42, 0.2, 0.16, j === 2 ? 0xffd166 : 0x38bdf8, s * 0.32, 0, 0.02, 0, 0, 0, {
        e: 0x38bdf8,
        ei: 0.4,
      });
      (idx ? tR : tL).push(tg);
      tp = tg;
    }
  });
  return (t, a) => {
    rL.rotation.x = rR.rotation.x = t * (4 + a * 10);
    spine.forEach((sg, i) => {
      sg.rotation.z = Math.sin(t * 3.5 - i * 0.6) * 0.12;
      sg.rotation.x = Math.sin(t * 2.5 - i * 0.5) * 0.07 + a * 0.1;
    });
    clap.rotation.z = 0.15 + Math.abs(Math.sin(t * (4 + a * 12))) * (0.28 + a * 0.55);
    eL.material.emissiveIntensity = eR.material.emissiveIntensity = 1.1 + a * 2.4;
    tL.forEach((tg, j) => {
      tg.rotation.y = Math.sin(t * (5 + a * 8) - j * 0.8) * 0.45 + a * 0.65;
      tg.rotation.z = Math.cos(t * 4.5 - j) * 0.32;
    });
    tR.forEach((tg, j) => {
      tg.rotation.y = -Math.sin(t * (5 + a * 8) - j * 0.8) * 0.45 - a * 0.65;
      tg.rotation.z = -Math.cos(t * 4.5 - j) * 0.32;
    });
  };
}

function b12ButtonInstaller(root) {
  const lL = grp(root, -0.58, 1.65, 0),
    lR = grp(root, 0.58, 1.65, 0);
  [lL, lR].forEach((l) => {
    box(l, 0.54, 1.2, 0.58, 0x1d4ed8, 0, -0.6, 0);
    box(l, 0.68, 0.46, 1.05, 0xffbe0b, 0, -1.42, 0.18);
  });
  const body = grp(root, 0, 1.65, 0);
  box(body, 1.92, 2.05, 1.25, 0xfb8500, 0, 1.05, 0);
  box(body, 1.98, 1.15, 1.3, 0x1d4ed8, 0, 0.58, 0);
  box(body, 0.28, 1.0, 1.32, 0x1d4ed8, -0.55, 1.55, 0);
  box(body, 0.28, 1.0, 1.32, 0x1d4ed8, 0.55, 1.55, 0);
  box(body, 2.08, 0.3, 1.38, 0x5c3a21, 0, 0.85, 0);
  box(body, 0.35, 0.35, 0.24, 0xffd166, -0.62, 0.82, 0.76);
  sph(body, 0.16, 0xe63946, 0.55, 0.82, 0.78);
  box(body, 1.1, 1.25, 0.62, 0x334155, 0, 1.25, -0.88);
  const head = grp(body, 0, 2.75, 0);
  sph(head, 0.78, 0xffcdb2, 0, 0, 0);
  const fc = face(head, -0.05, 0.72, 0.9, 0x5c3a21, 0xffffff, 0x111111, 0xd62828);
  tor(head, 0.26, 0x38bdf8, -0.32, 0.1, 0.76, 0, 0, 0, 0.5, { m: 0.5 });
  tor(head, 0.26, 0x38bdf8, 0.32, 0.1, 0.76, 0, 0, 0, 0.5, { m: 0.5 });
  box(head, 0.65, 0.18, 0.15, 0x6f4518, 0, -0.18, 0.78);
  const hat = grp(head, 0, 0.68, 0);
  cyl(hat, 1.32, 0.42, 0xffbe0b, 0, 0.22, 0);
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    box(hat, 0.42, 0.44, 0.2, 0x111827, Math.cos(ang) * 1.28, 0.22, Math.sin(ang) * 1.28, 0, -ang, 0);
  }
  const btn = grp(hat, 0, 0.52, 0);
  const dome = sph(btn, 1.12, 0xff1e38, 0, 0.25, 0, 1, 0.78, 1, { e: 0xff0022, ei: 0.85, r: 0.25, u: 1 });
  cyl(btn, 1.02, 0.34, 0xd90429, 0, 0.1, 0, 0, 0, 0, { r: 0.3 });
  const aL = grp(body, -1.2, 1.75, 0.1),
    aR = grp(body, 1.2, 1.75, 0.1);
  cyl(aL, 0.24, 1.2, 0xfb8500, -0.1, -0.4, 0.45, 0.85, 0, 0);
  box(aL, 0.65, 0.48, 0.55, 0x334155, -0.1, -0.5, 1.05);
  const gBtn = cyl(aL, 0.22, 0.22, 0x06d6a0, -0.1, -0.18, 1.05, 0, 0, 0, { e: 0x06d6a0, ei: 1.0, u: 1 });
  cyl(aR, 0.24, 1.2, 0xfb8500, 0.1, -0.4, 0.45, 0.85, 0, 0);
  box(aR, 0.22, 1.55, 0.14, 0xcbd5e1, 0.18, 0.15, 1.1, 0.15, 0, 0, { m: 0.8 });
  tor(aR, 0.34, 0xcbd5e1, 0.18, 0.95, 1.2, 0, 0, 0, 0.5, { m: 0.8 });
  return (t, a) => {
    const b = Math.sin(t * 5.2);
    lL.rotation.x = b * 0.36;
    lR.rotation.x = -b * 0.36;
    body.position.y = 1.65 + Math.abs(b) * 0.14 - a * 0.2;
    body.rotation.x = a * 0.42;
    btn.position.y = 0.52 + Math.sin(t * 6) * 0.06 - a * 0.26;
    dome.material.emissiveIntensity = 0.65 + Math.sin(t * 5) * 0.25 + a * 2.5;
    gBtn.material.emissiveIntensity = 0.8 + a * 1.6;
    aR.rotation.x = -0.25 - a * 1.45 + Math.sin(t * 14) * 0.3 * a;
    aL.rotation.x = -a * 0.45;
    animFace(fc, t, a, 0.1);
  };
}

const BUILDERS = [
  b0Skyscraper,
  b1Grandma,
  b2Supermarket,
  b3KevinMoon,
  b4TicketEmperor,
  b5PigeonGod,
  b6GravityCEO,
  b7MechaMIL,
  b8TubeDictator,
  b9DMVOffice,
  b10LunarCoach,
  b11CreditsMonster,
  b12ButtonInstaller,
];

export function titan(index) {
  const root = new T.Group();
  const id = (((index | 0) % BUILDERS.length) + BUILDERS.length) % BUILDERS.length;
  const step = BUILDERS[id](root);
  return {
    root,
    tick(t, attack = 0) {
      const a = attack < 0 ? 0 : attack > 1 ? 1 : attack;
      step(t || 0, a);
    },
  };
}
