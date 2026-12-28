import * as T from 'three';

const GC = new Map();
const MC = new Map();

const G = (k, f) => {
  let g = GC.get(k);
  if (!g) {
    g = f();
    GC.set(k, g);
  }
  return g;
};

const M = (k, o) => {
  let m = MC.get(k);
  if (!m) {
    m = new T.MeshStandardMaterial({ roughness: 0.4, metalness: 0.25, flatShading: true, ...o });
    MC.set(k, m);
  }
  return m;
};

const bx = (w, h, d) => G(`b${w}_${h}_${d}`, () => new T.BoxGeometry(w, h, d));
const cy = (a, b, h, s = 8) => G(`c${a}_${b}_${h}_${s}`, () => new T.CylinderGeometry(a, b, h, s));
const cn = (r, h, s = 8) => G(`k${r}_${h}_${s}`, () => new T.ConeGeometry(r, h, s));
const sp = (r, s = 8) => G(`s${r}_${s}`, () => new T.SphereGeometry(r, s, s));
const tr = (r, t, a = 6, b = 12) => G(`t${r}_${t}_${a}_${b}`, () => new T.TorusGeometry(r, t, a, b));
const oc = (r) => G(`o${r}`, () => new T.OctahedronGeometry(r, 0));
const ic = (r, d = 0) => G(`i${r}_${d}`, () => new T.IcosahedronGeometry(r, d));

const add = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  p.add(o);
  return o;
};

const grp = (p, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
};

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, Number.isFinite(v) ? v : a));
const H = Math.PI / 2;

const pal = () => ({
  dk: M('dk', { color: 0x19162b, roughness: 0.55, metalness: 0.35 }),
  md: M('md', { color: 0x2e2852, roughness: 0.45, metalness: 0.35 }),
  lt: M('lt', { color: 0x9aa9cc, roughness: 0.3, metalness: 0.65 }),
  ch: M('ch', {
    color: 0xeaffff,
    emissive: 0x38e8ff,
    emissiveIntensity: 0.25,
    roughness: 0.08,
    metalness: 0.95,
  }),
  mg: M('mg', { color: 0xff2a85, emissive: 0xff2a85, emissiveIntensity: 0.45 }),
  cy: M('cy', { color: 0x00f0ff, emissive: 0x00d8ff, emissiveIntensity: 0.5 }),
  yl: M('yl', { color: 0xffe600, emissive: 0xffc800, emissiveIntensity: 0.45 }),
  bl: M('bl', { color: 0xffd83d, emissive: 0xffaa00, emissiveIntensity: 0.2 }),
  lm: M('lm', { color: 0x39ff14, emissive: 0x28e00c, emissiveIntensity: 0.5 }),
  or: M('or', { color: 0xff6200, emissive: 0xff4400, emissiveIntensity: 0.55 }),
  rd: M('rd', { color: 0xff1744, emissive: 0xff0033, emissiveIntensity: 0.65 }),
  pr: M('pr', { color: 0x8e3dff, emissive: 0x6f22ff, emissiveIntensity: 0.35 }),
  sk: M('sk', { color: 0xffb997, roughness: 0.6, metalness: 0.05 }),
  wh: M('wh', { color: 0xf4f8ff, emissive: 0x99bbff, emissiveIntensity: 0.15, roughness: 0.3 }),
  mn: M('mn', { color: 0x8c94b2, roughness: 0.78, metalness: 0.1 }),
  cr: M('cr', { color: 0x3b405a, roughness: 0.85, metalness: 0.1 }),
  gl: M('gl', { color: 0x11172b, roughness: 0.15, metalness: 0.75 }),
  sv: M('sv', { color: 0xdce4f5, roughness: 0.38, metalness: 0.3 }),
  tl: M('tl', { color: 0x14b8a6, emissive: 0x0d9488, emissiveIntensity: 0.25 }),
  sf: M('sf', { color: 0x1e5242, roughness: 0.35, metalness: 0.65 }),
  tc: M('tc', {
    color: 0x00f0ff,
    emissive: 0x00f0ff,
    emissiveIntensity: 0.85,
    transparent: true,
    opacity: 0.45,
  }),
  to: M('to', {
    color: 0xff6a00,
    emissive: 0xff4400,
    emissiveIntensity: 0.85,
    transparent: true,
    opacity: 0.55,
  }),
  tm: M('tm', {
    color: 0xff2a85,
    emissive: 0xff2a85,
    emissiveIntensity: 0.8,
    transparent: true,
    opacity: 0.5,
  }),
});

function buildManager() {
  const m = pal();
  const root = new T.Group();

  add(root, bx(1.24, 0.12, 0.96), m.dk, 0, 0.06, 0);
  add(root, bx(1.28, 0.03, 1.0), m.mg, 0, 0.12, 0);

  const legs = grp(root, 0, 0.12, 0);
  for (const s of [-1, 1]) {
    add(legs, bx(0.18, 0.46, 0.18), m.sk, s * 0.18, 0.3, 0);
    add(legs, bx(0.2, 0.12, 0.28), m.mg, s * 0.18, 0.06, 0.05);
  }

  const tower = grp(root, 0, 0.12, 0);
  add(tower, bx(0.76, 1.52, 0.66), m.dk, 0, 0.76, 0);
  add(tower, bx(0.8, 0.05, 0.7), m.cy, 0, 1.5, 0);

  const wings = [];
  for (const s of [-1, 1]) {
    const w = grp(tower, s * 0.54, 0, -0.04);
    add(w, bx(0.32, 1.08, 0.5), m.md, 0, 0.54, 0);
    add(w, bx(0.35, 0.04, 0.53), m.mg, 0, 1.06, 0);
    wings.push(w);
  }

  const wins = [];
  for (let r = 0; r < 4; r++) {
    for (let c = -1; c <= 1; c++) {
      wins.push(add(tower, bx(0.14, 0.17, 0.03), m.yl, c * 0.22, 0.28 + r * 0.32, 0.34));
    }
  }
  for (let i = 0; i < 2; i++) {
    for (let r = 0; r < 3; r++) {
      wins.push(add(wings[i], bx(0.15, 0.15, 0.03), m.cy, 0, 0.26 + r * 0.3, 0.26));
    }
  }
  for (const s of [-1, 1]) {
    for (let r = 0; r < 3; r++) {
      wins.push(add(tower, bx(0.03, 0.17, 0.24), m.yl, s * 0.39, 0.4 + r * 0.38, 0));
    }
  }

  const upper = grp(root, 0, 0.7, 0);
  add(upper, bx(0.74, 0.52, 0.42), m.mg, 0, 0.26, 0);
  add(upper, bx(0.28, 0.18, 0.46), m.mg, -0.44, 0.46, 0);
  add(upper, bx(0.28, 0.18, 0.46), m.mg, 0.44, 0.46, 0);
  add(upper, bx(0.22, 0.24, 0.44), m.wh, 0, 0.36, 0.01);
  add(upper, oc(0.08), m.cy, 0, 0.3, 0.24);

  const head = grp(upper, 0, 0.74, 0);
  add(head, bx(0.42, 0.4, 0.4), m.sk, 0, 0, 0);
  add(head, bx(0.5, 0.17, 0.46), m.bl, 0, 0.2, -0.01);
  add(head, bx(0.12, 0.36, 0.42), m.bl, -0.24, 0.02, -0.01);
  add(head, bx(0.12, 0.36, 0.42), m.bl, 0.24, 0.02, -0.01);
  add(head, bx(0.48, 0.38, 0.14), m.bl, 0, 0.01, -0.2);
  add(head, cn(0.14, 0.32, 5), m.bl, 0.12, 0.21, 0.17, 0.35, 0, 0.72);
  add(head, bx(0.15, 0.05, 0.05), m.bl, -0.1, 0.1, 0.21, 0, 0, -0.38);
  add(head, bx(0.15, 0.05, 0.05), m.bl, 0.1, 0.1, 0.21, 0, 0, 0.38);
  add(head, bx(0.09, 0.07, 0.04), m.rd, -0.1, 0.03, 0.21);
  add(head, bx(0.09, 0.07, 0.04), m.rd, 0.1, 0.03, 0.21);
  const mouth = add(head, bx(0.18, 0.1, 0.05), m.rd, 0, -0.1, 0.2);

  const spire = grp(head, 0, 0.29, 0);
  add(spire, bx(0.32, 0.12, 0.32), m.dk, 0, 0.06, 0);
  add(spire, cy(0.02, 0.05, 0.3, 6), m.lt, 0, 0.26, 0);
  const beacon = add(spire, sp(0.055, 6), m.rd, 0, 0.42, 0);

  const armR = grp(upper, -0.48, 0.42, 0.04);
  add(armR, bx(0.17, 0.36, 0.17), m.mg, 0, -0.14, 0.1, -1.05, 0, 0);
  const mega = grp(armR, 0.05, -0.1, 0.34);
  add(mega, cy(0.2, 0.06, 0.42, 8), m.wh, 0, 0, 0.04, H, 0, 0);
  add(mega, tr(0.2, 0.03, 6, 12), m.cy, 0, 0, 0.25);
  add(mega, bx(0.08, 0.16, 0.08), m.rd, 0, -0.13, -0.06);

  const rings = [];
  for (let k = 0; k < 3; k++) {
    rings.push(add(mega, tr(0.18, 0.028, 6, 12), k % 2 ? m.tc : m.tm, 0, 0, 0.32));
  }

  const armL = grp(upper, 0.48, 0.42, 0.04);
  add(armL, bx(0.17, 0.36, 0.17), m.mg, 0, -0.14, 0.08, -0.7, 0, 0);
  add(armL, bx(0.16, 0.16, 0.16), m.sk, 0, -0.26, 0.24);

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(attack);
      const p = cl(phase, 0, 2);
      const e = p * 0.5;
      const bounce = Math.sin(t * (5 + p * 2)) * 0.04;

      legs.visible = e < 0.35;
      tower.scale.set(0.68 + e * 0.32, 0.34 + e * 0.66, 0.68 + e * 0.32);
      for (const w of wings) {
        w.visible = e > 0.18;
        w.scale.set(1, cl((e - 0.18) / 0.72), 1);
      }

      upper.position.y = 0.68 + e * 0.88 + bounce;
      upper.rotation.y = Math.sin(t * 2.4) * 0.1;
      head.rotation.z = Math.sin(t * 9) * (0.06 + a * 0.12);
      head.rotation.x = -a * 0.18;
      mouth.scale.set(1 + a * 0.35, 0.75 + Math.abs(Math.sin(t * 14)) * 0.6 + a * 0.7, 1);

      spire.visible = e > 0.25;
      spire.scale.setScalar(cl((e - 0.25) / 0.5));
      beacon.material = Math.sin(t * 10) > 0 ? m.rd : m.yl;

      armR.rotation.x = -a * 0.25 + Math.sin(t * 7) * 0.08;
      armR.rotation.y = 0.15 - a * 0.18;
      armL.rotation.x = -0.35 + Math.sin(t * 13) * (0.35 + a * 0.4);

      for (let k = 0; k < rings.length; k++) {
        const u = (t * (1.8 + a * 3 + p * 0.7) + k / 3) % 1;
        rings[k].visible = a > 0.05 || p > 0.5;
        rings[k].position.z = 0.28 + u * (0.48 + a * 0.45);
        const s = 0.55 + u * (1.1 + a * 0.9);
        rings[k].scale.set(s, s, 1);
      }

      for (let k = 0; k < wins.length; k++) {
        wins[k].visible = e > 0.22;
        const fl = Math.sin(t * (3 + (k % 5)) + k * 1.9);
        wins[k].material = a > 0.55 && k % 2 === 0 ? m.rd : fl > -0.25 ? (k % 3 === 0 ? m.cy : m.yl) : m.gl;
      }
    },
  };
}

function buildTaxSafe() {
  const m = pal();
  const root = new T.Group();

  const fL = grp(root, -0.34, 0.14, 0);
  const fR = grp(root, 0.34, 0.14, 0);
  for (const f of [fL, fR]) {
    add(f, bx(0.32, 0.28, 0.52), m.dk, 0, 0, 0);
    add(f, bx(0.34, 0.08, 0.18), m.yl, 0, -0.09, 0.2);
  }

  const body = grp(root, 0, 0.94, 0);
  add(body, bx(1.12, 1.18, 0.88), m.sf, 0, 0, 0);
  add(body, bx(1.18, 0.12, 0.94), m.dk, 0, 0.56, 0);
  add(body, bx(1.18, 0.12, 0.94), m.dk, 0, -0.56, 0);
  add(body, bx(0.86, 0.88, 0.12), m.yl, 0, 0, 0.4);

  const door = grp(body, -0.52, 0, 0.45);
  add(door, bx(1.04, 1.04, 0.12), m.sf, 0.52, 0, 0);
  add(door, bx(0.92, 0.92, 0.04), m.lm, 0.52, 0, 0.06);
  add(door, bx(0.22, 0.1, 0.05), m.rd, 0.32, 0.28, 0.09);
  add(door, bx(0.22, 0.1, 0.05), m.rd, 0.72, 0.28, 0.09);
  add(door, bx(0.26, 0.06, 0.06), m.dk, 0.32, 0.36, 0.1, 0, 0, -0.32);
  add(door, bx(0.26, 0.06, 0.06), m.dk, 0.72, 0.36, 0.1, 0, 0, 0.32);
  add(door, cn(0.11, 0.28, 4), m.rd, 0.52, -0.34, 0.09, 0, 0, Math.PI);

  const dial = grp(door, 0.52, -0.02, 0.12);
  add(dial, tr(0.21, 0.038, 6, 12), m.yl, 0, 0, 0);
  add(dial, bx(0.4, 0.05, 0.05), m.lt, 0, 0, 0);
  add(dial, bx(0.05, 0.4, 0.05), m.lt, 0, 0, 0);
  add(dial, cy(0.07, 0.07, 0.08, 8), m.dk, 0, 0, 0.02, H, 0, 0);

  const loot = grp(body, 0, 0.62, 0);
  for (let k = 0; k < 3; k++) {
    add(loot, cy(0.25, 0.25, 0.07, 10), k === 1 ? m.lm : m.yl, (k - 1) * 0.06, 0.04 + k * 0.07, 0);
  }

  const hat = grp(body, 0, 0.64, 0);
  add(hat, cy(0.54, 0.56, 0.08, 10), m.dk, 0, 0.04, 0);
  add(hat, cy(0.36, 0.4, 0.52, 10), m.dk, 0, 0.32, 0);
  add(hat, cy(0.41, 0.41, 0.11, 10), m.lm, 0, 0.12, 0);

  const armL = grp(body, -0.68, 0.08, 0.06);
  add(armL, bx(0.18, 0.44, 0.18), m.dk, 0, -0.14, 0.12, -0.7, 0, 0);
  add(armL, bx(0.28, 0.14, 0.28), m.rd, 0, -0.28, 0.3);

  const vac = grp(body, 0.68, 0.04, 0.08);
  add(vac, cy(0.09, 0.09, 0.36, 8), m.dk, 0, 0, 0.12, H, 0, 0);
  add(vac, cy(0.23, 0.1, 0.4, 10), m.lt, 0, 0, 0.42, H, 0, 0);
  add(vac, tr(0.23, 0.035, 6, 12), m.cy, 0, 0, 0.62);

  const coins = [];
  for (let k = 0; k < 4; k++) {
    coins.push(add(vac, cy(0.1, 0.1, 0.035, 8), k % 2 ? m.yl : m.lm, 0, 0, 0.7, H, 0, 0));
  }
  const vrs = [
    add(vac, tr(0.26, 0.025, 6, 12), m.tc, 0, 0, 0.8),
    add(vac, tr(0.18, 0.025, 6, 12), m.tc, 0, 0, 0.95),
  ];

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(attack);
      const p = cl(phase, 0, 2);
      const w = 4.5 + p * 1.8;
      const st = Math.sin(t * w);

      fL.position.y = 0.14 + Math.max(0, st) * 0.12;
      fR.position.y = 0.14 + Math.max(0, -st) * 0.12;
      body.position.y = 0.94 + Math.abs(st) * 0.06 + a * 0.05;
      body.rotation.z = st * 0.05;
      body.rotation.x = a * 0.12;

      dial.rotation.z = -t * (3 + p * 3 + a * 8);
      door.rotation.y = -(p * 0.12 + a * 0.42 + Math.max(0, Math.sin(t * 6)) * 0.08 * p);

      const pop = p * 0.12 + a * 0.24 + Math.max(0, Math.sin(t * 7)) * 0.05;
      hat.position.y = 0.64 + pop;
      hat.rotation.z = Math.sin(t * 5) * 0.08 + a * 0.14;
      loot.visible = pop > 0.08;
      loot.rotation.y = t * 3;

      armL.rotation.x = Math.sin(t * w) * 0.35 - a * 0.75;
      vac.rotation.y = -0.14 - a * 0.12 + Math.sin(t * 4) * 0.08;
      vac.rotation.x = Math.sin(t * 6) * 0.06;

      for (let k = 0; k < coins.length; k++) {
        const u = 1 - ((t * (1.6 + a * 2.8 + p * 0.8) + k * 0.25) % 1);
        const ang = t * 7 + k * 1.57;
        coins[k].position.set(Math.cos(ang) * u * 0.22, Math.sin(ang) * u * 0.22, 0.62 + u * 0.56);
        coins[k].rotation.y = t * 8 + k;
        coins[k].scale.setScalar(0.55 + u * 0.55);
      }
      for (let k = 0; k < vrs.length; k++) {
        const u = 1 - ((t * (2.2 + a * 3) + k * 0.5) % 1);
        vrs[k].position.z = 0.62 + u * (0.42 + a * 0.22);
        const s = 0.45 + u * (0.85 + a * 0.5);
        vrs[k].scale.set(s, s, 1);
      }
    },
  };
}

function buildGrandmaMech() {
  const m = pal();
  const root = new T.Group();

  const base = grp(root, 0, 0.36, 0);
  add(base, bx(1.06, 0.22, 1.02), m.dk, 0, 0, 0);
  add(base, bx(1.02, 0.11, 0.14), m.cy, 0, -0.02, 0.52);

  const flames = [];
  for (const s of [-1, 1]) {
    add(base, cy(0.08, 0.11, 0.34, 8), m.lt, s * 0.32, 0.06, -0.56, 1.35, 0, 0);
    flames.push(add(base, cn(0.09, 0.34, 6), m.to, s * 0.32, 0.03, -0.78, -H, 0, 0));
  }

  const wheels = [];
  for (const s of [-1, 1]) {
    const w = grp(root, s * 0.66, 0.36, -0.05);
    add(w, tr(0.28, 0.08, 6, 14), m.dk, 0, 0, 0, 0, H, 0);
    add(w, tr(0.2, 0.035, 6, 12), m.cy, 0, 0, 0, 0, H, 0);
    add(w, bx(0.06, 0.42, 0.07), m.lt, 0, 0, 0);
    add(w, bx(0.06, 0.07, 0.42), m.lt, 0, 0, 0);
    wheels.push(w);
  }
  const wF = add(root, cy(0.14, 0.14, 0.12, 10), m.dk, 0, 0.14, 0.46, 0, 0, H);

  const torso = grp(root, 0, 0.5, 0);
  add(torso, bx(0.9, 0.86, 0.76), m.tl, 0, 0.46, 0);
  add(torso, bx(0.94, 0.1, 0.8), m.mg, 0, 0.28, 0);
  add(torso, bx(0.94, 0.1, 0.8), m.mg, 0, 0.56, 0);
  add(torso, oc(0.13), m.yl, 0, 0.72, 0.4);

  const yarns = [];
  for (const s of [-1, 1]) {
    const y = grp(torso, s * 0.58, 0.78, 0);
    add(y, sp(0.24, 10), m.pr, 0, 0, 0);
    add(y, tr(0.24, 0.032, 5, 12), m.mg, 0, 0, 0, 0.6, 0.4, 0);
    add(y, tr(0.24, 0.032, 5, 12), m.yl, 0, 0, 0, -0.7, 0.8, 0);
    yarns.push(y);
  }

  const head = grp(torso, 0, 1.14, 0.04);
  add(head, bx(0.48, 0.42, 0.44), m.sv, 0, 0, 0);
  add(head, tr(0.125, 0.028, 6, 12), m.cy, -0.14, 0.04, 0.24);
  add(head, tr(0.125, 0.028, 6, 12), m.cy, 0.14, 0.04, 0.24);
  add(head, bx(0.09, 0.03, 0.03), m.cy, 0, 0.05, 0.24);
  add(head, sp(0.05, 6), m.rd, -0.14, 0.04, 0.22);
  add(head, sp(0.05, 6), m.rd, 0.14, 0.04, 0.22);
  add(head, bx(0.18, 0.05, 0.05), m.dk, -0.14, 0.17, 0.23, 0, 0, -0.28);
  add(head, bx(0.18, 0.05, 0.05), m.dk, 0.14, 0.17, 0.23, 0, 0, 0.28);

  const bun = grp(head, 0, 0.38, -0.04);
  add(bun, sp(0.25, 10), m.sv, 0, 0, 0);
  add(bun, cy(0.025, 0.025, 0.76, 6), m.yl, 0, 0.04, 0, 0, 0, 1.28);
  add(bun, sp(0.06, 6), m.mg, -0.36, 0.16, 0);
  add(bun, sp(0.06, 6), m.mg, 0.36, -0.08, 0);

  const needles = [];
  for (const s of [-1, 1]) {
    const n = grp(torso, s * 0.5, 0.54, 0.22);
    add(n, bx(0.17, 0.18, 0.32), m.lt, 0, 0, 0.08);
    const tip = add(n, cy(0.032, 0.032, 0.86, 6), m.yl, -s * 0.08, 0, 0.42, H, 0, 0);
    const pt = add(n, cn(0.045, 0.18, 6), m.mg, -s * 0.08, 0, 0.92, H, 0, 0);
    add(n, sp(0.075, 6), m.mg, -s * 0.08, 0, -0.02);
    needles.push({ g: n, tip, pt, s });
  }

  const scarf = [];
  for (let k = 0; k < 5; k++) {
    scarf.push(add(torso, bx(0.42 - k * 0.04, 0.09, 0.06), k % 2 ? m.mg : m.yl, 0, 0.44 - k * 0.1, 0.62));
  }

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(attack);
      const p = cl(phase, 0, 2);
      const spd = 4 + p * 3 + a * 6;

      for (const w of wheels) w.rotation.x = t * spd;
      wF.rotation.x = t * spd * 1.8;

      base.rotation.x = -a * 0.16 + Math.sin(t * 5) * 0.03;
      torso.position.y = 0.5 + Math.abs(Math.sin(t * 7)) * 0.04 + a * 0.08;
      torso.rotation.x = a * 0.2;
      head.rotation.y = Math.sin(t * 3.2) * 0.14;
      bun.rotation.y = t * (0.6 + p * 2.2);

      for (let i = 0; i < yarns.length; i++) {
        yarns[i].rotation.x = t * (2 + p * 2.5) * (i ? 1 : -1);
        yarns[i].rotation.z = t * 1.5;
      }

      for (let i = 0; i < needles.length; i++) {
        const { g, tip, pt, s } = needles[i];
        const clack = Math.sin(t * (9 + p * 4) + i * Math.PI);
        g.position.z = 0.22 + clack * 0.07 + a * 0.34;
        g.rotation.y = -s * (0.28 - a * 0.22) + clack * 0.12;
        g.rotation.x = clack * 0.1 - a * 0.08;
        tip.material = p > 1.1 || a > 0.5 ? m.or : m.yl;
        pt.material = a > 0.45 ? m.rd : m.mg;
      }

      for (let k = 0; k < scarf.length; k++) {
        scarf[k].position.x = Math.sin(t * 10 - k * 0.7) * (0.04 + k * 0.02);
        scarf[k].position.z = 0.6 + a * (0.25 + k * 0.05) + Math.cos(t * 8 - k * 0.6) * 0.04;
        scarf[k].rotation.z = Math.sin(t * 9 - k * 0.8) * 0.16;
      }

      for (const f of flames) {
        f.visible = p > 0.4 || a > 0.2;
        const sc = 0.5 + p * 0.4 + a * 0.7 + Math.sin(t * 24) * 0.2;
        f.scale.set(1, Math.max(0.2, sc), 1);
      }
    },
  };
}

function buildAlgoRobot() {
  const m = pal();
  const root = new T.Group();

  const hover = grp(root, 0, 0.12, 0);
  add(hover, tr(0.52, 0.038, 6, 16), m.cy, 0, 0, 0, H, 0, 0);
  add(hover, cy(0.32, 0.14, 0.12, 8), m.tm, 0, -0.02, 0);

  const core = grp(root, 0, 1.28, 0);
  add(core, ic(0.45, 0), m.dk, 0, 0, 0);
  const ribA = add(core, tr(0.48, 0.028, 5, 12), m.cy, 0, 0, 0);
  const ribB = add(core, tr(0.48, 0.028, 5, 12), m.pr, 0, 0, 0, H, 0, 0);

  const head = grp(core, 0, 0.56, 0);
  add(head, bx(0.56, 0.34, 0.42), m.md, 0, 0, 0);
  add(head, bx(0.48, 0.12, 0.05), m.cy, 0, 0, 0.21);
  const iris = grp(head, 0, 0, 0.25);
  add(iris, tr(0.11, 0.026, 6, 10), m.mg, 0, 0, 0);
  add(iris, oc(0.055), m.rd, 0, 0, 0.02);

  const crown = grp(core, 0, 1.0, 0);
  const gem = add(crown, oc(0.2), m.cy, 0, 0, 0);
  const g1 = add(crown, tr(0.32, 0.024, 5, 12), m.mg, 0, 0, 0);
  const g2 = add(crown, tr(0.26, 0.022, 5, 12), m.yl, 0, 0, 0, H, 0, 0);

  const nodes = [];
  const dirs = [
    [1, 0.2, 0.4],
    [-1, 0.2, 0.4],
    [0.8, -0.5, -0.4],
    [-0.8, -0.5, -0.4],
    [0, -0.7, 0.5],
    [0, 0.3, -0.7],
  ];
  for (const [dx, dy, dz] of dirs) {
    nodes.push(add(core, sp(0.075, 6), m.cy, dx * 0.52, dy * 0.52, dz * 0.52));
  }

  const beam = add(core, cn(0.24, 0.9, 8), m.tc, 0, 0.1, 0.72, -H, 0, 0);

  const mRing = grp(root, 0, 1.28, 0);
  const mirrors = [];
  for (let k = 0; k < 6; k++) {
    const mg = grp(mRing, 0, 0, 0);
    add(mg, bx(0.26, 0.44, 0.05), m.ch, 0, 0, 0);
    add(mg, bx(0.3, 0.48, 0.03), k % 2 ? m.cy : m.mg, 0, 0, -0.025);
    mirrors.push(mg);
  }

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(attack);
      const p = cl(phase, 0, 2);
      const bob = Math.sin(t * 2.8) * 0.08;

      hover.rotation.y = t * (2 + p);
      hover.scale.setScalar(0.92 + Math.sin(t * 6) * 0.08 + a * 0.15);

      core.position.y = 1.28 + bob;
      core.rotation.y = Math.sin(t * 1.8) * 0.16;
      ribA.rotation.x = t * (1.2 + p);
      ribB.rotation.y = -t * (1.5 + p);
      iris.rotation.z = t * (4 + a * 8);

      crown.position.y = 0.98 + p * 0.08 + Math.sin(t * 4) * 0.04;
      gem.rotation.y = t * 3;
      gem.material = a > 0.5 || p > 1.3 ? m.rd : m.cy;
      g1.rotation.set(t * (1.8 + p), t * 1.2, 0);
      g2.rotation.set(H + t * 1.4, -t * (2.2 + p), 0);

      for (let k = 0; k < nodes.length; k++) {
        const pulse = Math.sin(t * (6 + p * 3) + k * 1.1);
        nodes[k].scale.setScalar(0.8 + Math.max(0, pulse) * 0.45);
        nodes[k].material = a > 0.5 ? m.rd : pulse > 0.35 ? m.mg : pulse < -0.35 ? m.lm : m.cy;
      }

      beam.visible = a > 0.08;
      beam.scale.set(0.5 + a * 0.9, 0.4 + a * 0.85, 0.5 + a * 0.9);

      mRing.position.y = 1.28 + bob;
      for (let k = 0; k < mirrors.length; k++) {
        const orbAng = t * (1.2 + p * 1.1) + (k * Math.PI * 2) / 6;
        const arcAng = ((k - 2.5) / 2.5) * 1.15;
        const ang = orbAng * (1 - a) + arcAng * a;
        const rad = 0.78 + p * 0.04;
        mirrors[k].position.set(
          Math.sin(ang) * rad,
          Math.sin(t * 2.5 + k * 1.2) * (0.18 + p * 0.08) * (1 - a * 0.6),
          Math.cos(ang) * rad * (1 - a * 0.55) - a * 0.12,
        );
        mirrors[k].rotation.y =
          a > 0.05 ? -arcAng * a + (t * (3.5 + p * 2) + k) * (1 - a) : t * (3.5 + p * 2) + k;
        mirrors[k].rotation.x = Math.sin(t * 3 + k) * 0.28 * (1 - a);
      }
    },
  };
}

function buildUnskippableAd() {
  const m = pal();
  const root = new T.Group();

  add(root, bx(1.18, 0.08, 0.4), m.dk, 0, 0.04, 0);
  add(root, bx(1.1, 0.04, 0.44), m.yl, 0, 0.09, 0);

  const ad = grp(root, 0, 1.38, 0);
  add(ad, bx(1.12, 0.34, 0.24), m.mg, 0, 0, 0.02);

  const topJaw = grp(ad, 0, 0.02, -0.18);
  add(topJaw, bx(1.48, 0.84, 0.34), m.dk, 0, 0.44, 0.18);
  add(topJaw, bx(1.54, 0.1, 0.38), m.yl, 0, 0.86, 0.18);
  add(topJaw, bx(0.1, 0.84, 0.38), m.yl, -0.74, 0.44, 0.18);
  add(topJaw, bx(0.1, 0.84, 0.38), m.yl, 0.74, 0.44, 0.18);
  add(topJaw, bx(1.3, 0.68, 0.04), m.gl, 0, 0.44, 0.34);
  const play = add(topJaw, cn(0.21, 0.34, 4), m.cy, 0, 0.36, 0.38, 0, 0, -H);
  play.scale.set(1, 1, 0.25);
  add(topJaw, bx(0.26, 0.09, 0.06), m.rd, -0.34, 0.68, 0.37, 0, 0, -0.25);
  add(topJaw, bx(0.26, 0.09, 0.06), m.rd, 0.34, 0.68, 0.37, 0, 0, 0.25);
  for (let k = -2; k <= 2; k++) {
    add(topJaw, cn(0.09, 0.24, 5), m.wh, k * 0.26, -0.06, 0.3, Math.PI, 0, 0);
  }

  const botJaw = grp(ad, 0, -0.02, -0.18);
  add(botJaw, bx(1.48, 0.38, 0.34), m.dk, 0, -0.22, 0.18);
  add(botJaw, bx(1.54, 0.1, 0.38), m.yl, 0, -0.4, 0.18);
  add(botJaw, bx(1.22, 0.1, 0.05), m.gl, 0, -0.22, 0.36);
  const prog = add(botJaw, bx(1.16, 0.07, 0.06), m.lm, 0, -0.22, 0.38);
  for (let k = -2; k <= 2; k++) {
    add(botJaw, cn(0.09, 0.24, 5), m.wh, k * 0.26, 0.05, 0.3);
  }

  const makeX = (inv) => {
    const g = grp(ad, 0, 0, 0);
    add(g, bx(0.24, 0.24, 0.06), inv ? m.wh : m.rd, 0, 0, 0);
    add(g, bx(0.19, 0.045, 0.08), inv ? m.rd : m.wh, 0, 0, 0.01, 0, 0, Math.PI / 4);
    add(g, bx(0.19, 0.045, 0.08), inv ? m.rd : m.wh, 0, 0, 0.01, 0, 0, -Math.PI / 4);
    return g;
  };

  const slots = [
    [0.72, 0.86, 0.3],
    [-0.72, 0.86, 0.3],
    [0.84, 0.18, 0.26],
    [-0.84, 0.18, 0.26],
    [0, 1.06, 0.3],
  ];
  const fxs = slots.map((_, i) => makeX(i % 2 === 1));

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(attack);
      const p = cl(phase, 0, 2);

      ad.position.y = 1.36 + Math.sin(t * 3.4) * 0.09;
      ad.position.z = a * 0.26;
      ad.rotation.y = Math.sin(t * 2.2) * 0.14;

      const chomp = Math.abs(Math.sin(t * (4 + p * 2.5))) * (0.14 + p * 0.06) + a * 0.42;
      topJaw.rotation.x = -chomp;
      botJaw.rotation.x = chomp * 0.9;

      play.material = Math.sin(t * 9) > 0 ? m.cy : m.or;
      const pct = 0.15 + ((t * (0.35 + p * 0.2)) % 0.82);
      prog.scale.x = pct;
      prog.position.x = -0.58 * (1 - pct);
      prog.material = pct > 0.82 ? m.rd : m.lm;

      const count = p < 0.6 ? 2 : p < 1.35 ? 4 : 5;
      for (let k = 0; k < fxs.length; k++) {
        const g = fxs[k];
        g.visible = k < count;
        const [bx0, by0, bz0] = slots[k];
        const juke = Math.sin(t * (5.5 + k * 1.3) + k * 2.1);
        g.position.set(
          bx0 + juke * (0.12 + p * 0.04),
          by0 + Math.cos(t * (4.8 + k) + k) * 0.1,
          bz0 + a * 0.32,
        );
        g.rotation.z = Math.sin(t * (6 + k)) * 0.28 + a * t * 6;
        g.scale.setScalar(0.88 + Math.abs(juke) * 0.24 + a * 0.25);
      }
    },
  };
}

function buildCraterMoon() {
  const m = pal();
  const root = new T.Group();

  const wave = grp(root, 0, 0.06, 0);
  const w1 = add(wave, tr(0.52, 0.04, 6, 16), m.or, 0, 0, 0, H, 0, 0);
  const w2 = add(wave, tr(0.78, 0.03, 6, 16), m.tm, 0, 0, 0, H, 0, 0);

  const moon = grp(root, 0, 0, 0);
  add(moon, ic(0.66, 1), m.mn, 0, 0, 0);

  const pits = [];
  const cDefs = [
    [-0.58, 0.36, 0.14, 0.14],
    [0.56, 0.34, 0.18, 0.13],
    [-0.44, -0.44, 0.24, 0.12],
    [0.46, -0.42, 0.2, 0.11],
    [0.04, 0.62, 0.14, 0.15],
    [0, 0.2, -0.62, 0.18],
  ];
  for (const [cx, cy0, cz, r] of cDefs) {
    const cg = new T.Group();
    cg.position.set(cx, cy0, cz);
    cg.lookAt(cx * 2, cy0 * 2, cz * 2);
    add(cg, tr(r, 0.032, 5, 10), m.mn, 0, 0, 0.01);
    pits.push(add(cg, cy(r * 0.82, r * 0.82, 0.04, 8), m.cr, 0, 0, -0.01, H, 0, 0));
    moon.add(cg);
  }

  add(moon, bx(0.32, 0.09, 0.14), m.cr, -0.21, 0.24, 0.56, 0, 0, -0.36);
  add(moon, bx(0.32, 0.09, 0.14), m.cr, 0.21, 0.24, 0.56, 0, 0, 0.36);
  const eL = add(moon, sp(0.105, 8), m.yl, -0.2, 0.1, 0.58);
  const eR = add(moon, sp(0.105, 8), m.yl, 0.2, 0.1, 0.58);
  add(moon, bx(0.055, 0.1, 0.05), m.rd, -0.2, 0.1, 0.66);
  add(moon, bx(0.055, 0.1, 0.05), m.rd, 0.2, 0.1, 0.66);

  const mouth = grp(moon, 0, -0.22, 0.56);
  add(mouth, bx(0.46, 0.2, 0.12), m.dk, 0, 0, 0);
  for (let k = -2; k <= 2; k++) {
    add(mouth, bx(0.072, 0.14, 0.07), m.wh, k * 0.088, 0, 0.06);
  }

  const tails = [];
  const tDefs = [
    [0, 0.56, -0.44, 0.22, 1.04],
    [-0.36, 0.52, -0.4, 0.18, 0.92],
    [0.36, 0.52, -0.4, 0.18, 0.92],
    [-0.54, 0.32, -0.38, 0.14, 0.78],
    [0.54, 0.32, -0.38, 0.14, 0.78],
  ];
  for (const [tx, ty, tz, r, h] of tDefs) {
    const tg = grp(moon, tx, ty, tz);
    tg.rotation.x = -0.68;
    const outer = add(tg, cn(r, h, 6), m.to, 0, h * 0.35, 0);
    add(tg, cn(r * 0.55, h * 0.76, 6), m.yl, 0, h * 0.25, 0);
    const ember = add(tg, oc(r * 0.42), m.or, 0, h * 0.82, 0);
    tails.push({ tg, outer, ember });
  }
  moon.position.set(0, 1.48, 0);

  const rocks = [];
  for (let k = 0; k < 4; k++) {
    const rg = grp(root, 0, 1.35, 0);
    add(rg, oc(0.11), m.cr, 0, 0, 0);
    add(rg, cn(0.08, 0.26, 5), m.to, 0, 0.16, -0.1, -0.6, 0, 0);
    rocks.push(rg);
  }

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(attack);
      const p = cl(phase, 0, 2);
      const quake = 0.015 + p * 0.02 + a * 0.045;

      moon.position.set(Math.sin(t * 27) * quake, 1.48 - a * 0.46 + Math.sin(t * 4) * 0.06, a * 0.24);
      moon.rotation.set(0.18 + a * 0.28, Math.sin(t * 2.5) * 0.14, Math.sin(t * 19) * quake * 2);
      mouth.scale.set(1 + a * 0.2, 0.85 + Math.abs(Math.sin(t * 14)) * 0.25 + a * 0.45, 1);

      const hot = p > 0.85 || a > 0.55;
      eL.material = hot ? m.rd : m.yl;
      eR.material = hot ? m.rd : m.yl;
      for (let k = 0; k < pits.length; k++) {
        pits[k].material = p > 1.35 ? m.rd : p > 0.65 || a > 0.5 ? m.or : m.cr;
      }

      for (let k = 0; k < tails.length; k++) {
        const { tg, outer, ember } = tails[k];
        const fl = 0.82 + Math.sin(t * (16 + k * 3) + k) * 0.18 + p * 0.14 + a * 0.2;
        tg.scale.set(1 + a * 0.2, fl, 1 + a * 0.2);
        outer.material = p > 1.3 ? m.tm : m.to;
        ember.rotation.set(t * 6, t * 4, k);
      }

      const ws = 0.72 + ((t * (1.8 + p * 0.8 + a * 2)) % 1) * (0.42 + a * 0.28);
      w1.scale.set(ws, ws, 1);
      const ws2 = 0.72 + ((t * (1.8 + p * 0.8 + a * 2) + 0.5) % 1) * (0.36 + a * 0.24);
      w2.scale.set(ws2, ws2, 1);

      for (let k = 0; k < rocks.length; k++) {
        const ang = t * (2.2 + p * 1.5 + a * 2.5) + k * H;
        rocks[k].position.set(
          Math.cos(ang) * 0.84,
          1.32 - a * 0.32 + Math.sin(ang * 2 + t * 3) * 0.34,
          Math.sin(ang) * 0.52,
        );
        rocks[k].rotation.set(t * 4 + k, t * 3, k);
      }
    },
  };
}

const BUILDERS = [
  buildManager,
  buildTaxSafe,
  buildGrandmaMech,
  buildAlgoRobot,
  buildUnskippableAd,
  buildCraterMoon,
];

export function titan(i) {
  const idx = ((Math.floor(i || 0) % 6) + 6) % 6;
  return BUILDERS[idx]();
}
