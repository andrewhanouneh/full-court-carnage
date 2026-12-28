import * as T from 'three';

const G = new Map();
const M = new Map();
const PI = Math.PI;
const HPI = PI * 0.5;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const geo = (k, fn) => {
  let g = G.get(k);
  if (!g) {
    g = fn();
    G.set(k, g);
  }
  return g;
};
const box = (w, h, d) => geo(`b${w}_${h}_${d}`, () => new T.BoxGeometry(w, h, d));
const cyl = (rt, rb, h, s = 12) => geo(`c${rt}_${rb}_${h}_${s}`, () => new T.CylinderGeometry(rt, rb, h, s));
const sph = (r, w = 12, h = 8) => geo(`s${r}_${w}_${h}`, () => new T.SphereGeometry(r, w, h));
const cone = (r, h, s = 10) => geo(`n${r}_${h}_${s}`, () => new T.ConeGeometry(r, h, s));
const tor = (r, t, rs = 8, ts = 16) => geo(`t${r}_${t}_${rs}_${ts}`, () => new T.TorusGeometry(r, t, rs, ts));
const oct = (r) => geo(`o${r}`, () => new T.OctahedronGeometry(r, 0));

const mat = (c, r = 0.42, m = 0.25, e = 0, ei = 0, o = 1) => {
  const k = `${c}_${r}_${m}_${e}_${ei}_${o}`;
  let x = M.get(k);
  if (!x) {
    x = new T.MeshStandardMaterial({
      color: c,
      roughness: r,
      metalness: m,
      emissive: e,
      emissiveIntensity: ei,
      flatShading: true,
      transparent: o < 1,
      opacity: o,
    });
    M.set(k, x);
  }
  return x;
};

const PAL = {
  tire: mat(0x161922, 0.88, 0.08),
  dark: mat(0x1d2233, 0.55, 0.5),
  slate: mat(0x323a4f, 0.5, 0.45),
  chrome: mat(0xe2ecfa, 0.18, 0.88),
  white: mat(0xf4f7ff, 0.32, 0.15),
  black: mat(0x12151f, 0.35, 0.4),
  glass: mat(0x132b47, 0.14, 0.72, 0x00d9ff, 0.38, 0.88),
  headOn: mat(0xfffbe0, 0.1, 0.1, 0xfff0a0, 1.8),
  headOff: mat(0x383e4d, 0.65, 0.2),
  tailOn: mat(0xff1e42, 0.18, 0.1, 0xff1133, 1.7),
  cyan: mat(0x00f0ff, 0.22, 0.2, 0x00e5ff, 1.25),
  cyanOff: mat(0x0b3a47, 0.5, 0.2),
  magenta: mat(0xff2696, 0.28, 0.22, 0xff1488, 0.75),
  purple: mat(0x5b1ee8, 0.3, 0.35, 0x3b0db8, 0.3),
  amber: mat(0xffc200, 0.3, 0.28, 0xff9500, 0.45),
  amberOn: mat(0xffe040, 0.15, 0.1, 0xffaa00, 1.9),
  orange: mat(0xff5e00, 0.3, 0.18, 0xff4500, 0.45),
  yellow: mat(0xffe600, 0.28, 0.14, 0xffc800, 0.32),
  red: mat(0xff2038, 0.28, 0.2, 0xd80020, 0.35),
  redOn: mat(0xff2a44, 0.12, 0.1, 0xff1028, 2.2),
  redOff: mat(0x4a1420, 0.5, 0.2),
  blue: mat(0x1a5cff, 0.28, 0.22, 0x1040dd, 0.35),
  blueOn: mat(0x2888ff, 0.12, 0.1, 0x0077ff, 2.2),
  blueOff: mat(0x12264a, 0.5, 0.2),
  lime: mat(0x36ff28, 0.25, 0.18, 0x18dd10, 1.2),
  limeOff: mat(0x144518, 0.5, 0.2),
  smoke: mat(0x282d3b, 0.92, 0, 0x10131c, 0.1, 0.74),
  spark: mat(0xffcc33, 0.2, 0.1, 0xff6a00, 2.1),
};

const grp = (p, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
};

const add = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.scale.set(sx, sy, sz);
  p.add(o);
  return o;
};

const def = (list, o, dx = 0, dy = 0, dz = 0, rx = 0, ry = 0, rz = 0, sx = 0, sy = 0, sz = 0) => {
  list.push({
    o,
    bx: o.position.x,
    by: o.position.y,
    bz: o.position.z,
    brx: o.rotation.x,
    bry: o.rotation.y,
    brz: o.rotation.z,
    bsx: o.scale.x,
    bsy: o.scale.y,
    bsz: o.scale.z,
    dx,
    dy,
    dz,
    rx,
    ry,
    rz,
    sx,
    sy,
    sz,
  });
  return o;
};

const addWheel = (wheels, root, x, z, r, w, rimMat, steerSign = 0, camber = 0.22, dual = false) => {
  const pivot = grp(root, x, r, z);
  const spin = grp(pivot);
  if (dual) {
    const tw = w * 0.44;
    add(spin, cyl(r, r, tw, 14), PAL.tire, -w * 0.28, 0, 0, 0, 0, HPI);
    add(spin, cyl(r, r, tw, 14), PAL.tire, w * 0.28, 0, 0, 0, 0, HPI);
  } else {
    add(spin, cyl(r, r, w, 14), PAL.tire, 0, 0, 0, 0, 0, HPI);
  }
  add(spin, cyl(r * 0.56, r * 0.56, w + 0.015, 10), PAL.dark, 0, 0, 0, 0, 0, HPI);
  add(spin, box(w + 0.03, r * 1.12, r * 0.2), rimMat);
  add(spin, box(w + 0.03, r * 0.2, r * 1.12), rimMat);
  add(spin, cyl(r * 0.22, r * 0.22, w + 0.04, 8), PAL.chrome, 0, 0, 0, 0, 0, HPI);
  const rec = { pivot, spin, r, steerSign, camber: (x >= 0 ? 1 : -1) * camber, angle: 0 };
  wheels.push(rec);
  return rec;
};

const addFx = (body, x, y, z) => {
  const g = grp(body, x, y, z);
  const puffs = [];
  for (let i = 0; i < 6; i++) {
    const isSpark = i % 3 === 2;
    const m = add(g, isSpark ? oct(0.06) : box(0.16, 0.14, 0.16), isSpark ? PAL.spark : PAL.smoke);
    m.visible = false;
    puffs.push({ m, isSpark, phase: i / 6, seed: ((i * 1.73) % 1) - 0.5 });
  }
  return puffs;
};

function buildMuscle(root, body, wheels, deforms) {
  addWheel(wheels, root, 0.7, 0.96, 0.28, 0.24, PAL.cyan, 1, 0.24);
  addWheel(wheels, root, -0.7, 0.96, 0.28, 0.24, PAL.cyan, 1, 0.22);
  addWheel(wheels, root, 0.68, -0.92, 0.33, 0.3, PAL.magenta, 0, 0.18);
  addWheel(wheels, root, -0.68, -0.92, 0.33, 0.3, PAL.magenta, 0, 0.2);

  add(body, box(1.52, 0.14, 2.74), PAL.dark, 0, 0.28, 0);
  add(body, box(1.6, 0.05, 2.3), PAL.cyan, 0, 0.21, 0.02);
  add(body, box(1.58, 0.38, 2.86), PAL.purple, 0, 0.54, 0.01);
  add(body, box(0.22, 0.04, 2.76), PAL.cyan, -0.18, 0.74, 0.02);
  add(body, box(0.22, 0.04, 2.76), PAL.cyan, 0.18, 0.74, 0.02);

  for (const sx of [-0.76, 0.76]) {
    add(body, box(0.16, 0.24, 0.74), PAL.magenta, sx, 0.56, 0.96);
    add(body, box(0.18, 0.28, 0.82), PAL.magenta, sx, 0.6, -0.92);
  }

  const hood = def(deforms, grp(body, 0, 0.74, 0.92), 0, 0.1, -0.05, -0.26, 0.05, 0.14);
  add(hood, box(1.18, 0.08, 0.94), PAL.purple, 0, 0.02, 0);
  const blower = grp(hood, 0, 0.14, -0.02);
  add(blower, box(0.46, 0.18, 0.52), PAL.chrome, 0, 0, 0);
  add(blower, box(0.4, 0.1, 0.18), PAL.dark, 0, 0.09, 0.2);
  add(blower, cyl(0.06, 0.06, 0.06, 8), PAL.cyan, -0.11, 0.1, 0.29, HPI);
  add(blower, cyl(0.06, 0.06, 0.06, 8), PAL.cyan, 0.11, 0.1, 0.29, HPI);

  const cab = def(deforms, grp(body, 0, 0.96, -0.18), 0, -0.04, 0, 0.04, 0, -0.08);
  add(cab, box(1.24, 0.42, 1.18), PAL.purple, 0, 0, 0);
  add(cab, box(1.14, 0.3, 0.18), PAL.glass, 0, 0.01, 0.56, -0.35);
  add(cab, box(1.14, 0.24, 0.36), PAL.glass, 0, 0.01, -0.52, 0.42);
  add(cab, box(1.28, 0.24, 0.88), PAL.glass, 0, 0.02, -0.02);
  add(cab, box(0.18, 0.03, 1.05), PAL.cyan, -0.18, 0.22, -0.02);
  add(cab, box(0.18, 0.03, 1.05), PAL.cyan, 0.18, 0.22, -0.02);

  const nose = def(deforms, grp(body, 0, 0.48, 1.44), 0, -0.08, -0.12, 0.18, 0.08, -0.14);
  add(nose, box(1.56, 0.14, 0.16), PAL.chrome, 0, -0.14, 0.02);
  add(nose, box(1.36, 0.22, 0.08), PAL.dark, 0, 0.06, 0.01);
  const hlL = add(nose, box(0.28, 0.12, 0.08), PAL.headOn, 0.54, 0.08, 0.03);
  const hlR = add(nose, box(0.28, 0.12, 0.08), PAL.headOn, -0.54, 0.08, 0.03);

  add(body, box(1.42, 0.14, 0.08), PAL.tailOn, 0, 0.58, -1.43);
  for (const ex of [-0.52, -0.36, 0.36, 0.52]) {
    add(body, cyl(0.05, 0.05, 0.22, 8), PAL.chrome, ex, 0.3, -1.42, HPI);
  }
  const wing = def(deforms, grp(body, 0, 0.94, -1.28), 0, -0.06, -0.04, 0.12, -0.1, 0.24);
  add(wing, box(0.08, 0.26, 0.18), PAL.dark, -0.48, -0.06, 0);
  add(wing, box(0.08, 0.26, 0.18), PAL.dark, 0.48, -0.06, 0);
  add(wing, box(1.58, 0.07, 0.3), PAL.magenta, 0, 0.1, -0.03, 0.14);
  add(wing, box(0.06, 0.18, 0.34), PAL.cyan, -0.78, 0.1, -0.03);
  add(wing, box(0.06, 0.18, 0.34), PAL.cyan, 0.78, 0.1, -0.03);

  return {
    fx: addFx(body, 0.1, 0.88, 1.0),
    pitch: -1,
    roll: 1,
    tick(t, spd, _str, dmg) {
      blower.position.y = 0.14 + Math.sin(t * (22 + Math.abs(spd) * 2)) * (0.008 + Math.abs(spd) * 0.0012);
      hlR.material = dmg > 0.45 && Math.sin(t * 23) > -0.2 ? PAL.headOff : PAL.headOn;
      hlL.material = dmg > 0.82 && Math.sin(t * 17) > 0.3 ? PAL.headOff : PAL.headOn;
    },
  };
}

function buildCart(root, body, wheels, deforms) {
  const coords = [
    [0.56, 0.92, 1],
    [-0.56, 0.92, 1],
    [0.56, -0.92, -0.25],
    [-0.56, -0.92, -0.25],
  ];
  for (const [x, z, ss] of coords) {
    const w = addWheel(wheels, root, x, z, 0.17, 0.13, PAL.cyan, ss, 0.28);
    add(w.pivot, box(0.18, 0.18, 0.08), PAL.chrome, 0, 0.11, -0.04);
  }

  add(body, box(1.24, 0.07, 2.2), PAL.chrome, 0, 0.36, 0);
  add(body, box(1.3, 0.05, 1.98), PAL.cyan, 0, 0.32, 0.02);
  for (const sx of [-0.58, 0.58]) {
    add(body, cyl(0.04, 0.04, 1.18, 8), PAL.chrome, sx, 0.92, -1.1, -0.2);
    add(body, cyl(0.035, 0.035, 0.44, 8), PAL.chrome, sx, 0.54, 0.84, 0.22);
  }

  const handle = def(deforms, grp(body, 0, 1.46, -1.26), 0, -0.08, 0.08, 0.22, 0, -0.18);
  add(handle, cyl(0.055, 0.055, 1.38, 10), PAL.magenta, 0, 0, 0, 0, 0, HPI);
  add(handle, cyl(0.065, 0.065, 0.12, 8), PAL.dark, 0.66, 0, 0, 0, 0, HPI);
  add(handle, cyl(0.065, 0.065, 0.12, 8), PAL.dark, -0.66, 0, 0, 0, 0, HPI);

  const basket = def(deforms, grp(body, 0, 0.92, 0.14), 0, -0.06, -0.04, 0.08, 0.12, 0.15);
  const bw = 1.36,
    bh = 0.72,
    bl = 2.12;
  for (const y of [-bh * 0.5, 0, bh * 0.5]) {
    add(basket, box(bw, 0.045, 0.045), PAL.chrome, 0, y, bl * 0.5);
    add(basket, box(bw, 0.045, 0.045), PAL.chrome, 0, y, -bl * 0.5);
    add(basket, box(0.045, 0.045, bl), PAL.chrome, bw * 0.5, y, 0);
    add(basket, box(0.045, 0.045, bl), PAL.chrome, -bw * 0.5, y, 0);
  }
  for (let z = -0.84; z <= 0.86; z += 0.42) {
    add(basket, box(0.035, bh, 0.035), PAL.chrome, bw * 0.5, 0, z);
    add(basket, box(0.035, bh, 0.035), PAL.chrome, -bw * 0.5, 0, z);
    add(basket, box(bw, 0.03, 0.035), PAL.chrome, 0, -bh * 0.5, z);
  }
  for (let x = -0.45; x <= 0.46; x += 0.3) {
    add(basket, box(0.035, bh, 0.035), PAL.chrome, x, 0, bl * 0.5);
    add(basket, box(0.035, 0.03, bl), PAL.chrome, x, -bh * 0.5, 0);
  }
  add(basket, box(1.22, 0.38, 0.06), PAL.magenta, 0, 0.12, -0.84, 0.25);
  add(basket, box(1.42, 0.1, 0.14), PAL.magenta, 0, -0.34, bl * 0.5 + 0.06);
  const hlL = add(basket, box(0.2, 0.12, 0.08), PAL.headOn, 0.48, -0.22, bl * 0.5 + 0.06);
  const hlR = add(basket, box(0.2, 0.12, 0.08), PAL.headOn, -0.48, -0.22, bl * 0.5 + 0.06);
  add(basket, box(0.22, 0.1, 0.08), PAL.tailOn, 0.46, -0.26, -bl * 0.5 - 0.04);
  add(basket, box(0.22, 0.1, 0.08), PAL.tailOn, -0.46, -0.26, -bl * 0.5 - 0.04);

  const cargo = grp(basket, 0, -0.04, 0.06);
  add(cargo, box(0.42, 0.54, 0.24), PAL.magenta, -0.32, 0.02, 0.38, 0.08, 0.24, -0.06);
  add(cargo, cyl(0.16, 0.18, 0.62, 10), PAL.lime, 0.3, 0.06, 0.44, -0.08, 0, 0.1);
  add(cargo, box(0.36, 0.34, 0.36), PAL.cyan, 0.22, -0.06, -0.22, 0, -0.3, 0);
  add(cargo, box(0.44, 0.3, 0.64), PAL.amber, -0.26, -0.08, -0.34, 0.05, 0.15, 0.08);
  add(cargo, sph(0.2, 10, 8), PAL.orange, 0.0, 0.16, 0.1);

  return {
    fx: addFx(body, 0, 0.58, 0.9),
    pitch: -1,
    roll: 1,
    tick(t, spd, str, dmg) {
      const r = Math.abs(spd) * 0.008 + dmg * 0.06;
      cargo.position.y = -0.04 + Math.abs(Math.sin(t * (9 + Math.abs(spd)))) * r * 1.4;
      cargo.rotation.set(Math.sin(t * 8) * r, dmg * 0.25, str * 0.16 + Math.cos(t * 7) * r);
      hlL.material = dmg > 0.6 && Math.sin(t * 21) > 0 ? PAL.headOff : PAL.headOn;
      hlR.material = PAL.headOn;
    },
  };
}

function buildForklift(root, body, wheels, deforms) {
  addWheel(wheels, root, 0.64, 0.44, 0.28, 0.26, PAL.amber, 0, 0.18);
  addWheel(wheels, root, -0.64, 0.44, 0.28, 0.26, PAL.amber, 0, 0.18);
  addWheel(wheels, root, 0.54, -1.0, 0.22, 0.2, PAL.cyan, -1, 0.26);
  addWheel(wheels, root, -0.54, -1.0, 0.22, 0.2, PAL.cyan, -1, 0.24);

  add(body, box(1.36, 0.42, 1.72), PAL.amber, 0, 0.46, -0.34);
  add(body, box(1.42, 0.14, 1.62), PAL.dark, 0, 0.26, -0.36);
  const weight = def(deforms, grp(body, 0, 0.52, -1.24), 0, -0.08, -0.06, -0.14, 0, 0.1);
  add(weight, box(1.32, 0.52, 0.34), PAL.slate, 0, 0, 0);
  add(weight, box(1.36, 0.12, 0.08), PAL.amber, 0, -0.12, -0.16);
  add(weight, box(0.24, 0.12, 0.06), PAL.tailOn, 0.46, 0.12, -0.17);
  add(weight, box(0.24, 0.12, 0.06), PAL.tailOn, -0.46, 0.12, -0.17);

  add(body, box(0.52, 0.14, 0.48), PAL.black, 0, 0.72, -0.44);
  add(body, box(0.5, 0.44, 0.12), PAL.black, 0, 0.96, -0.66, -0.14);
  add(body, cyl(0.04, 0.04, 0.42, 8), PAL.dark, 0, 0.84, 0.16, -0.35);
  add(body, tor(0.14, 0.025, 6, 12), PAL.cyan, 0, 1.02, 0.08, 1.1);

  const cage = def(deforms, grp(body, 0, 1.12, -0.26), 0, -0.08, 0.05, 0.12, 0.06, -0.18);
  for (const [x, z] of [
    [0.56, 0.44],
    [-0.56, 0.44],
    [0.56, -0.58],
    [-0.56, -0.58],
  ]) {
    add(cage, box(0.08, 0.72, 0.08), PAL.dark, x, 0, z);
  }
  add(cage, box(1.22, 0.08, 1.14), PAL.dark, 0, 0.36, -0.07);
  add(cage, box(0.96, 0.06, 0.92), PAL.cyan, 0, 0.39, -0.07);
  const beacon = add(cage, cyl(0.09, 0.11, 0.14, 10), PAL.amberOn, 0, 0.46, -0.42);
  add(cage, box(0.18, 0.12, 0.1), PAL.headOn, 0.44, 0.3, 0.48);
  add(cage, box(0.18, 0.12, 0.1), PAL.headOn, -0.44, 0.3, 0.48);

  const mast = def(deforms, grp(body, 0, 0.86, 0.66), 0, -0.04, 0.06, 0.2, 0.05, 0.14);
  add(mast, box(0.12, 1.34, 0.14), PAL.dark, 0.36, 0, 0);
  add(mast, box(0.12, 1.34, 0.14), PAL.dark, -0.36, 0, 0);
  add(mast, box(0.82, 0.1, 0.12), PAL.slate, 0, 0.58, 0);
  add(mast, box(0.82, 0.1, 0.12), PAL.slate, 0, -0.52, 0);
  add(mast, cyl(0.05, 0.05, 1.16, 8), PAL.chrome, 0, -0.06, 0.02);

  const forks = grp(mast, 0, -0.52, 0.1);
  add(forks, box(0.98, 0.42, 0.08), PAL.amber, 0, 0.18, 0);
  const fL = def(
    deforms,
    add(forks, box(0.14, 0.06, 0.82), PAL.chrome, 0.32, -0.14, 0.4),
    0,
    -0.06,
    0,
    0.24,
    0.08,
    -0.12,
  );
  add(forks, box(0.14, 0.06, 0.82), PAL.chrome, -0.32, -0.14, 0.4);
  add(forks, box(0.14, 0.34, 0.08), PAL.chrome, 0.32, 0.02, 0.02);
  add(forks, box(0.14, 0.34, 0.08), PAL.chrome, -0.32, 0.02, 0.02);
  void fL;

  return {
    fx: addFx(body, 0, 0.72, -1.06),
    pitch: -0.7,
    roll: 1,
    tick(t, spd, _str, dmg) {
      forks.position.y = -0.52 + 0.08 + Math.sin(t * 2.2) * 0.06 + Math.min(Math.abs(spd), 12) * 0.014;
      const on = Math.floor(t * 6) % 2 === 0 && (dmg < 0.7 || Math.sin(t * 19) > 0);
      beacon.material = on ? PAL.amberOn : PAL.amber;
    },
  };
}

function buildDuck(root, body, wheels, deforms) {
  addWheel(wheels, root, 0.66, 0.92, 0.22, 0.2, PAL.cyan, 1, 0.22);
  addWheel(wheels, root, -0.66, 0.92, 0.22, 0.2, PAL.cyan, 1, 0.22);
  addWheel(wheels, root, 0.66, -0.92, 0.22, 0.2, PAL.magenta, 0, 0.2);
  addWheel(wheels, root, -0.66, -0.92, 0.22, 0.2, PAL.magenta, 0, 0.2);

  const base = def(deforms, grp(body, 0, 0.32, 0), 0, -0.04, 0, 0.04, 0, 0.08);
  add(base, box(1.62, 0.24, 2.86), PAL.blue, 0, 0, 0);
  add(base, box(1.66, 0.07, 2.9), PAL.magenta, 0, -0.1, 0);
  for (let z = -1.1; z <= 1.11; z += 0.55) {
    add(base, box(0.08, 0.08, 0.12), PAL.cyan, 0.82, 0.04, z);
    add(base, box(0.08, 0.08, 0.12), PAL.cyan, -0.82, 0.04, z);
  }
  add(base, box(0.28, 0.12, 0.08), PAL.headOn, 0.52, 0.02, 1.44);
  add(base, box(0.28, 0.12, 0.08), PAL.headOn, -0.52, 0.02, 1.44);
  add(base, box(0.32, 0.12, 0.08), PAL.tailOn, 0.48, 0.02, -1.44);
  add(base, box(0.32, 0.12, 0.08), PAL.tailOn, -0.48, 0.02, -1.44);

  const torso = grp(body, 0, 0.78, -0.1);
  add(torso, sph(0.58, 14, 10), PAL.yellow, 0, 0, 0, 0, 0, 0, 1.14, 0.72, 1.56);
  add(torso, cone(0.26, 0.52, 8), PAL.yellow, 0, 0.22, -0.92, -0.95);
  add(torso, tor(0.27, 0.045, 6, 14), PAL.cyan, 0, 0.32, 0.62, HPI - 0.15);

  const wL = grp(torso, 0.62, 0.04, -0.08);
  add(wL, sph(0.34, 10, 8), PAL.yellow, 0.08, 0, 0, 0, 0, -0.25, 0.42, 0.72, 1.48);
  const wR = grp(torso, -0.62, 0.04, -0.08);
  add(wR, sph(0.34, 10, 8), PAL.yellow, -0.08, 0, 0, 0, 0, 0.25, 0.42, 0.72, 1.48);

  const headWrap = def(deforms, grp(body, 0, 1.24, 0.68), 0, -0.08, 0.06, 0.18, 0.22, -0.38);
  const head = grp(headWrap);
  add(head, sph(0.34, 12, 10), PAL.yellow, 0, 0, 0, 0, 0, 0, 1.0, 0.96, 1.06);
  add(head, box(0.36, 0.11, 0.36), PAL.orange, 0, -0.04, 0.38, 0.08);
  const jaw = def(
    deforms,
    add(head, box(0.3, 0.08, 0.3), PAL.orange, 0, -0.13, 0.34, 0.12),
    0,
    -0.04,
    0,
    0.36,
    0,
    0.16,
  );
  void jaw;
  for (const sx of [-0.24, 0.24]) {
    add(head, sph(0.1, 8, 6), PAL.white, sx, 0.1, 0.2);
    add(head, sph(0.06, 8, 6), PAL.black, sx * 1.12, 0.11, 0.25);
    add(head, sph(0.025, 6, 4), PAL.cyan, sx * 1.18, 0.14, 0.29);
  }
  add(head, cyl(0.16, 0.12, 0.12, 6), PAL.magenta, 0, 0.32, 0);
  add(head, oct(0.06), PAL.cyan, 0, 0.38, 0.08);

  return {
    fx: addFx(body, 0, 0.68, 1.05),
    pitch: -0.9,
    roll: 1,
    tick(t, spd, str, dmg) {
      const flap = Math.sin(t * (3.6 + Math.abs(spd) * 0.45)) * (0.14 + Math.abs(spd) * 0.015);
      wL.rotation.z = flap + dmg * 0.35;
      wR.rotation.z = -flap + dmg * 0.18;
      head.rotation.y = str * 0.38 + Math.sin(t * 2.5) * 0.06;
      head.rotation.x = Math.sin(t * (4 + Math.abs(spd) * 0.3)) * 0.06;
    },
  };
}

function buildCop(root, body, wheels, deforms) {
  addWheel(wheels, root, 0.7, 0.96, 0.28, 0.24, PAL.chrome, 1, 0.24);
  addWheel(wheels, root, -0.7, 0.96, 0.28, 0.24, PAL.chrome, 1, 0.22);
  addWheel(wheels, root, 0.7, -0.94, 0.28, 0.24, PAL.chrome, 0, 0.2);
  addWheel(wheels, root, -0.7, -0.94, 0.28, 0.24, PAL.chrome, 0, 0.18);

  add(body, box(1.56, 0.34, 2.86), PAL.black, 0, 0.5, 0);
  add(body, box(1.6, 0.32, 1.24), PAL.white, 0, 0.51, -0.06);
  add(body, box(1.62, 0.06, 2.74), PAL.cyan, 0, 0.48, 0);
  add(body, box(1.52, 0.12, 2.74), PAL.dark, 0, 0.27, 0);

  const hood = def(deforms, grp(body, 0, 0.69, 0.96), 0, 0.1, -0.04, -0.25, -0.06, -0.14);
  add(hood, box(1.36, 0.08, 0.92), PAL.black, 0, 0, 0);

  const bull = def(deforms, grp(body, 0, 0.46, 1.46), 0, -0.08, -0.1, 0.18, 0.12, 0.2);
  add(bull, box(0.96, 0.08, 0.1), PAL.slate, 0, 0.12, 0);
  add(bull, box(0.96, 0.08, 0.1), PAL.slate, 0, -0.08, 0);
  add(bull, box(0.1, 0.38, 0.12), PAL.slate, 0.38, 0.02, 0);
  add(bull, box(0.1, 0.38, 0.12), PAL.slate, -0.38, 0.02, 0);
  const bsL = add(bull, box(0.14, 0.08, 0.08), PAL.redOn, 0.2, 0.12, 0.05);
  const bsR = add(bull, box(0.14, 0.08, 0.08), PAL.blueOn, -0.2, 0.12, 0.05);

  const hlL = add(body, box(0.3, 0.12, 0.08), PAL.headOn, 0.54, 0.54, 1.42);
  const hlR = add(body, box(0.3, 0.12, 0.08), PAL.headOn, -0.54, 0.54, 1.42);
  add(body, box(0.42, 0.12, 0.08), PAL.tailOn, 0.48, 0.56, -1.42);
  add(body, box(0.42, 0.12, 0.08), PAL.tailOn, -0.48, 0.56, -1.42);
  add(body, cyl(0.045, 0.045, 0.18, 8), PAL.chrome, 0.46, 0.28, -1.44, HPI);
  add(body, cyl(0.045, 0.045, 0.18, 8), PAL.chrome, -0.46, 0.28, -1.44, HPI);

  const cab = def(deforms, grp(body, 0, 0.92, -0.08), 0, -0.04, 0, 0.03, 0, 0.08);
  add(cab, box(1.3, 0.42, 1.28), PAL.white, 0, 0, 0);
  add(cab, box(1.22, 0.28, 0.18), PAL.glass, 0, 0.02, 0.62, -0.3);
  add(cab, box(1.22, 0.28, 0.18), PAL.glass, 0, 0.02, -0.62, 0.3);
  add(cab, box(1.34, 0.24, 0.96), PAL.glass, 0, 0.03, 0);
  add(cab, cyl(0.06, 0.06, 0.14, 8), PAL.chrome, 0.68, 0.02, 0.52, HPI);
  add(cab, cyl(0.06, 0.06, 0.14, 8), PAL.chrome, -0.68, 0.02, 0.52, HPI);

  const bar = def(deforms, grp(cab, 0, 0.28, 0.02), 0, -0.03, 0, 0.1, 0.14, -0.26);
  add(bar, box(1.1, 0.06, 0.22), PAL.dark, 0, -0.04, 0);
  const sRed = add(bar, box(0.4, 0.14, 0.2), PAL.redOn, 0.34, 0.04, 0);
  const sMid = add(bar, box(0.22, 0.13, 0.18), PAL.headOn, 0, 0.04, 0);
  const sBlue = add(bar, box(0.4, 0.14, 0.2), PAL.blueOn, -0.34, 0.04, 0);
  const glowR = add(bar, oct(0.14), PAL.redOn, 0.34, 0.1, 0);
  const glowB = add(bar, oct(0.14), PAL.blueOn, -0.34, 0.1, 0);

  const ant = grp(body, -0.58, 0.7, -1.22);
  add(ant, cyl(0.015, 0.025, 0.82, 6), PAL.chrome, 0, 0.41, 0);

  return {
    fx: addFx(body, -0.1, 0.8, 1.05),
    pitch: -1,
    roll: 1,
    tick(t, spd, str, dmg) {
      const cyc = Math.floor(t * 10) % 4;
      const rOn = cyc === 0 || cyc === 1;
      const bOn = cyc === 2 || cyc === 3;
      const glitch = dmg > 0.55 && Math.sin(t * 31) > 0.2;
      sRed.material = rOn && !glitch ? PAL.redOn : PAL.redOff;
      sBlue.material = bOn && !glitch ? PAL.blueOn : PAL.blueOff;
      sMid.material = (cyc === 0 || cyc === 2) && !glitch ? PAL.headOn : PAL.headOff;
      bsL.material = bOn ? PAL.redOn : PAL.redOff;
      bsR.material = rOn ? PAL.blueOn : PAL.blueOff;
      glowR.visible = rOn && !glitch;
      glowB.visible = bOn && !glitch;
      glowR.scale.setScalar(rOn ? 1.15 : 0.6);
      glowB.scale.setScalar(bOn ? 1.15 : 0.6);
      ant.rotation.x = -clamp(spd * 0.03, -0.35, 0.55) - dmg * 0.4;
      ant.rotation.z = str * 0.22 + Math.sin(t * 11) * 0.05;
      hlL.material = dmg > 0.65 && Math.sin(t * 19) > 0 ? PAL.headOff : PAL.headOn;
      hlR.material = PAL.headOn;
    },
  };
}

function buildPlane(root, body, wheels, deforms) {
  const nw = addWheel(wheels, root, 0, 1.04, 0.14, 0.14, PAL.cyan, 1, 0.22);
  add(nw.pivot, cyl(0.035, 0.035, 0.3, 8), PAL.chrome, 0, 0.18, 0);
  const ml = addWheel(wheels, root, 0.56, -0.22, 0.18, 0.24, PAL.cyan, 0, 0.2, true);
  add(ml.pivot, cyl(0.04, 0.04, 0.36, 8), PAL.chrome, 0, 0.2, 0);
  const mr = addWheel(wheels, root, -0.56, -0.22, 0.18, 0.24, PAL.cyan, 0, 0.2, true);
  add(mr.pivot, cyl(0.04, 0.04, 0.36, 8), PAL.chrome, 0, 0.2, 0);

  add(body, cyl(0.39, 0.39, 1.92, 14), PAL.white, 0, 0.64, 0.06, HPI);
  const nose = def(deforms, grp(body, 0, 0.64, 1.02), 0, -0.05, -0.08, 0.14, 0.06, 0);
  add(nose, sph(0.39, 12, 10), PAL.white, 0, 0, 0, 0, 0, 0, 1, 1, 1.24);
  add(nose, box(0.56, 0.16, 0.34), PAL.glass, 0, 0.14, 0.1, 0.24);
  add(nose, box(0.24, 0.07, 0.08), PAL.headOn, 0, -0.18, 0.38);

  add(body, cone(0.39, 0.86, 14), PAL.white, 0, 0.68, -1.18, -HPI + 0.08);
  add(body, box(0.81, 0.07, 1.94), PAL.magenta, 0, 0.58, 0.06);
  add(body, box(0.82, 0.05, 1.9), PAL.cyan, 0, 0.51, 0.06);
  for (let z = -0.58; z <= 0.68; z += 0.24) {
    add(body, box(0.82, 0.1, 0.12), PAL.glass, 0, 0.72, z);
  }

  const wL = def(deforms, grp(body, 0.3, 0.56, 0.04), 0, -0.06, 0, 0, 0.05, -0.14);
  add(wL, box(1.48, 0.08, 0.62), PAL.white, 0.7, 0.04, -0.14, 0, -0.24, 0.06);
  add(wL, box(1.42, 0.04, 0.1), PAL.cyan, 0.7, 0.09, -0.02, 0, -0.24, 0.06);
  add(wL, box(0.08, 0.32, 0.26), PAL.magenta, 1.42, 0.22, -0.32, -0.18, -0.1, -0.18);
  const navL = add(wL, oct(0.06), PAL.redOn, 1.44, 0.36, -0.34);

  const wR = def(deforms, grp(body, -0.3, 0.56, 0.04), 0, -0.1, -0.04, 0.06, -0.08, 0.22);
  add(wR, box(1.48, 0.08, 0.62), PAL.white, -0.7, 0.04, -0.14, 0, 0.24, -0.06);
  add(wR, box(1.42, 0.04, 0.1), PAL.cyan, -0.7, 0.09, -0.02, 0, 0.24, -0.06);
  add(wR, box(0.08, 0.32, 0.26), PAL.magenta, -1.42, 0.22, -0.32, -0.18, 0.1, 0.18);
  const navR = add(wR, oct(0.06), PAL.lime, -1.44, 0.36, -0.34);

  const fans = [];
  for (const [wg, sx] of [
    [wL, 1],
    [wR, -1],
  ]) {
    const pod = grp(wg, sx * 0.62, -0.14, 0.06);
    add(pod, cyl(0.18, 0.16, 0.58, 12), PAL.slate, 0, 0, 0, HPI);
    add(pod, tor(0.17, 0.03, 6, 12), PAL.cyan, 0, 0, 0.28);
    const fan = grp(pod, 0, 0, 0.24);
    add(fan, box(0.28, 0.05, 0.04), PAL.chrome);
    add(fan, box(0.05, 0.28, 0.04), PAL.chrome);
    add(fan, cone(0.05, 0.1, 8), PAL.magenta, 0, 0, 0.05, HPI);
    fans.push(fan);
  }

  const tail = def(deforms, grp(body, 0, 0.8, -1.24), 0, -0.04, 0, 0.05, 0.08, -0.2);
  add(tail, box(0.1, 0.72, 0.48), PAL.magenta, 0, 0.34, 0, -0.26);
  add(tail, box(0.12, 0.56, 0.1), PAL.cyan, 0, 0.36, 0.16, -0.26);
  add(tail, box(1.2, 0.06, 0.32), PAL.white, 0, 0.0, -0.02);
  const tailStrobe = add(tail, oct(0.06), PAL.headOn, 0, 0.72, -0.12);

  let fanPhase = 0;
  return {
    fx: addFx(body, -0.92, 0.48, 0.1),
    pitch: -1.1,
    roll: -1,
    tick(t, spd, _str, dmg, dt) {
      fanPhase += (7 + Math.abs(spd) * 1.4) * dt;
      fans[0].rotation.z = fanPhase;
      fans[1].rotation.z = -fanPhase * (1 - dmg * 0.45);
      const blink = Math.floor(t * 4) % 2 === 0;
      navL.material = blink ? PAL.redOn : PAL.redOff;
      navR.material = blink ? PAL.lime : PAL.limeOff;
      tailStrobe.material = Math.floor(t * 6) % 3 === 0 ? PAL.headOn : PAL.headOff;
    },
  };
}

function buildHeli(root, body, wheels, deforms) {
  for (const [x, z, ss] of [
    [0.56, 0.62, 0.6],
    [-0.56, 0.62, 0.6],
    [0.56, -0.46, 0],
    [-0.56, -0.46, 0],
  ]) {
    addWheel(wheels, root, x, z, 0.11, 0.11, PAL.amber, ss, 0.2);
  }

  const skids = def(deforms, grp(body, 0, 0.17, 0.1), 0, -0.04, 0, 0.05, 0, 0.12);
  for (const sx of [-0.56, 0.56]) {
    add(skids, cyl(0.04, 0.04, 1.84, 8), PAL.dark, sx, 0, 0, HPI);
    add(skids, cyl(0.04, 0.04, 0.24, 8), PAL.amber, sx, 0.06, 0.96, HPI - 0.55);
    add(skids, cyl(0.035, 0.035, 0.34, 8), PAL.slate, sx * 0.82, 0.14, 0.46, 0, 0, sx * 0.42);
    add(skids, cyl(0.035, 0.035, 0.34, 8), PAL.slate, sx * 0.82, 0.14, -0.34, 0, 0, sx * 0.42);
  }

  add(body, box(1.08, 0.66, 1.54), PAL.white, 0, 0.68, 0.24);
  add(body, box(1.12, 0.2, 1.56), PAL.red, 0, 0.48, 0.24);
  add(body, box(1.13, 0.06, 1.52), PAL.amber, 0, 0.6, 0.24);
  add(body, sph(0.54, 12, 10), PAL.red, 0, 0.64, 0.94, 0, 0, 0, 0.98, 0.62, 0.96);
  add(body, box(0.96, 0.36, 0.56), PAL.glass, 0, 0.8, 0.9, 0.38);
  add(body, box(1.12, 0.28, 0.54), PAL.glass, 0, 0.8, 0.56);

  for (const sx of [-0.56, 0.56]) {
    add(body, box(0.04, 0.26, 0.08), PAL.red, sx, 0.78, -0.1);
    add(body, box(0.04, 0.08, 0.26), PAL.red, sx, 0.78, -0.1);
  }

  const lamp = grp(body, 0, 0.42, 1.18);
  add(lamp, cyl(0.09, 0.11, 0.18, 10), PAL.dark, 0, 0, 0, HPI);
  const lampLens = add(lamp, cyl(0.08, 0.08, 0.04, 10), PAL.headOn, 0, 0, 0.09, HPI);

  add(body, box(0.68, 0.24, 1.02), PAL.red, 0, 1.12, 0.14);
  add(body, cyl(0.08, 0.08, 0.24, 8), PAL.dark, 0.2, 1.14, -0.4, HPI);
  add(body, cyl(0.08, 0.08, 0.24, 8), PAL.dark, -0.2, 1.14, -0.4, HPI);

  const boom = def(deforms, grp(body, 0, 0.86, -0.52), 0, -0.05, 0.04, 0.08, -0.14, 0.18);
  add(boom, cyl(0.1, 0.22, 0.96, 10), PAL.white, 0, 0, -0.44, HPI);
  add(boom, box(0.86, 0.06, 0.22), PAL.amber, 0, 0.02, -0.52);
  add(boom, box(0.1, 0.54, 0.26), PAL.red, 0, 0.16, -0.84, -0.22);
  const strobe = add(boom, oct(0.065), PAL.redOn, 0, 0.46, -0.9);

  const tRotor = grp(boom, 0.14, 0.18, -0.84);
  add(tRotor, cyl(0.06, 0.06, 0.08, 8), PAL.chrome, 0, 0, 0, 0, 0, HPI);
  add(tRotor, box(0.03, 0.44, 0.07), PAL.dark);
  add(tRotor, box(0.03, 0.07, 0.44), PAL.amber);

  const mast = def(deforms, grp(body, 0, 1.38, 0.16), 0, -0.04, 0, 0.12, 0, -0.16);
  add(mast, cyl(0.06, 0.08, 0.24, 10), PAL.chrome, 0, 0, 0);
  const mRotor = grp(mast, 0, 0.12, 0);
  add(mRotor, cyl(0.14, 0.16, 0.1, 10), PAL.dark, 0, 0, 0);
  for (let b = 0; b < 4; b++) {
    const arm = grp(mRotor);
    arm.rotation.y = b * HPI;
    add(arm, box(0.12, 0.03, 1.24), PAL.slate, 0, 0, 0.62);
    add(arm, box(0.13, 0.035, 0.18), PAL.amberOn, 0, 0, 1.18);
  }

  let rPhase = 0;
  return {
    fx: addFx(body, 0, 1.16, -0.32),
    pitch: 1.5,
    roll: -1,
    tick(t, spd, str, dmg, dt) {
      rPhase += (14 + Math.abs(spd) * 0.7) * dt;
      mRotor.rotation.y = rPhase;
      mRotor.rotation.x = Math.sin(rPhase * 0.5) * dmg * 0.14;
      tRotor.rotation.x = rPhase * 2.2;
      lamp.rotation.y = str * 0.55;
      lamp.rotation.x = 0.2 + dmg * 0.45;
      lampLens.material = dmg > 0.7 && Math.sin(t * 25) > 0 ? PAL.headOff : PAL.headOn;
      strobe.material = Math.floor(t * 7) % 2 === 0 ? PAL.redOn : PAL.redOff;
    },
  };
}

const BUILDERS = [buildMuscle, buildCart, buildForklift, buildDuck, buildCop, buildPlane, buildHeli];

export function fleet(i) {
  const kind = ((Math.floor(i || 0) % BUILDERS.length) + BUILDERS.length) % BUILDERS.length;
  const root = new T.Group();
  const body = grp(root);
  const wheels = [];
  const deforms = [];
  const spec = BUILDERS[kind](root, body, wheels, deforms);
  let lastT = null;

  function tick(t = 0, speed = 0, steer = 0, damage = 0) {
    const time = Number.isFinite(t) ? t : 0;
    const spd = clamp(Number.isFinite(speed) ? speed : 0, -20, 20);
    const str = clamp(Number.isFinite(steer) ? steer : 0, -1, 1);
    const dmg = clamp(Number.isFinite(damage) ? damage : 0, 0, 1);
    let dt = 0;
    if (lastT === null) dt = Math.min(Math.abs(time), 4);
    else if (time >= lastT) dt = Math.min(time - lastT, 0.2);
    lastT = time;

    const absSpd = Math.abs(spd);
    const vib = Math.sin(time * (16 + absSpd * 1.3)) * (0.006 + absSpd * 0.001 + dmg * 0.012);
    const bump = Math.sin(time * (5 + absSpd * 0.65)) * Math.min(absSpd, 14) * 0.0035;
    body.position.y = vib + bump - dmg * 0.06;
    body.rotation.x = spec.pitch * spd * 0.0035 + Math.sin(time * 7.1) * dmg * 0.02 + dmg * 0.035;
    body.rotation.z = spec.roll * str * (0.03 + absSpd * 0.0065) + dmg * 0.05 * (kind % 2 ? 1 : -1);

    for (let k = 0; k < wheels.length; k++) {
      const w = wheels[k];
      w.angle += (spd / w.r) * dt;
      w.spin.rotation.x = w.angle;
      w.pivot.rotation.y = str * 0.44 * w.steerSign;
      w.pivot.rotation.z = dmg * w.camber + Math.sin(w.angle * 2) * dmg * 0.07;
    }

    for (let k = 0; k < deforms.length; k++) {
      const d = deforms[k];
      d.o.position.set(d.bx + d.dx * dmg, d.by + d.dy * dmg, d.bz + d.dz * dmg);
      d.o.rotation.set(d.brx + d.rx * dmg, d.bry + d.ry * dmg, d.brz + d.rz * dmg);
      d.o.scale.set(d.bsx + d.sx * dmg, d.bsy + d.sy * dmg, d.bsz + d.sz * dmg);
    }

    const showFx = dmg > 0.2;
    for (let k = 0; k < spec.fx.length; k++) {
      const p = spec.fx[k];
      p.m.visible = showFx;
      if (!showFx) continue;
      const u = (time * (1.5 + dmg * 1.2) + p.phase) % 1;
      const s = (0.4 + Math.sin(u * PI) * 0.9) * (0.55 + dmg * 0.65);
      p.m.position.set(p.seed * (0.3 + u * 0.5), u * (p.isSpark ? 0.65 : 0.85), -u * (0.2 + spd * 0.03));
      p.m.rotation.set(u * 4, u * 3, p.seed * 2);
      p.m.scale.setScalar(s);
    }

    spec.tick(time, spd, str, dmg, dt);
  }

  return { root, tick };
}
