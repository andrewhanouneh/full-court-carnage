import * as T from 'three';

const G = new Map();
const M = new Map();
const H = Math.PI * 0.5;
const TAU = Math.PI * 2;

function cg(k, fn) {
  let v = G.get(k);
  if (!v) {
    v = fn();
    G.set(k, v);
  }
  return v;
}

function m(c, o = {}) {
  const { r = 0.44, mt = 0.14, em = 0, ei = 0, tr = false, op = 1, ds = false, fl = false } = o;
  const k = `${c}|${r}|${mt}|${em}|${ei}|${tr ? 1 : 0}|${op}|${ds ? 1 : 0}|${fl ? 1 : 0}`;
  let v = M.get(k);
  if (!v) {
    v = new T.MeshStandardMaterial({
      color: c,
      roughness: r,
      metalness: mt,
      emissive: em,
      emissiveIntensity: ei,
      transparent: tr,
      opacity: op,
      side: ds ? T.DoubleSide : T.FrontSide,
      flatShading: fl,
    });
    M.set(k, v);
  }
  return v;
}

const neon = (c, ei = 1.55) => m(c, { r: 0.2, mt: 0.08, em: c, ei });
const box = (w, h, d) => cg(`b_${w}_${h}_${d}`, () => new T.BoxGeometry(w, h, d));
const cyl = (rt, rb, h, s = 12, oe = false) =>
  cg(`c_${rt}_${rb}_${h}_${s}_${oe ? 1 : 0}`, () => new T.CylinderGeometry(rt, rb, h, s, 1, oe));
const sph = (r, ws = 12, hs = 10) => cg(`s_${r}_${ws}_${hs}`, () => new T.SphereGeometry(r, ws, hs));
const tor = (r, t, rs = 8, ts = 18, a = TAU) =>
  cg(`t_${r}_${t}_${rs}_${ts}_${a.toFixed(2)}`, () => new T.TorusGeometry(r, t, rs, ts, a));
const con = (r, h, s = 12) => cg(`k_${r}_${h}_${s}`, () => new T.ConeGeometry(r, h, s));
const tube = (k, pts, seg = 20, rad = 0.04, rs = 8) =>
  cg(
    `u_${k}`,
    () =>
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))),
        seg,
        rad,
        rs,
        false,
      ),
  );

function add(p, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const o = new T.Mesh(geo, mat);
  o.position.set(x, y, z);
  if (rx || ry || rz) o.rotation.set(rx, ry, rz);
  if (sx !== 1 || sy !== 1 || sz !== 1) o.scale.set(sx, sy, sz);
  p.add(o);
  return o;
}

function plinth(g, col, trim, h = 0.12) {
  const bm = m(col, { r: 0.55, mt: 0.2 });
  const tm = neon(trim, 1.35);
  add(g, box(2.92, h, 1.92), bm, 0, h * 0.5, 0);
  add(g, box(2.96, 0.032, 0.04), tm, 0, h - 0.02, 0.95);
  add(g, box(2.96, 0.032, 0.04), tm, 0, h - 0.02, -0.95);
  add(g, box(0.04, 0.032, 1.94), tm, 1.45, h - 0.02, 0);
  add(g, box(0.04, 0.032, 1.94), tm, -1.45, h - 0.02, 0);
}

function b0SofaLamp(g) {
  plinth(g, 0x1b1830, 0x00f5d4, 0.12);
  const rug = m(0x3a1c5e, { r: 0.85, mt: 0 });
  const wall = m(0x231d42, { r: 0.6, mt: 0.1 });
  const slat = m(0xc77d48, { r: 0.55, mt: 0.05 });
  const wood = m(0x8d5524, { r: 0.5, mt: 0.08 });
  const sofaBase = m(0x0096a8, { r: 0.55, mt: 0.05 });
  const cush = m(0xff5e5b, { r: 0.65, mt: 0.04 });
  const pillY = m(0xffd23f, { r: 0.6 });
  const pillP = m(0xff2e93, { r: 0.6 });
  const chrome = m(0xdbe4ee, { r: 0.18, mt: 0.88 });
  const gold = m(0xffbe0b, { r: 0.25, mt: 0.72 });

  add(g, box(2.44, 0.04, 1.52), rug, -0.06, 0.14, 0.08);
  add(g, box(2.5, 0.02, 0.05), neon(0xff2e93, 1.1), -0.06, 0.145, 0.84);

  add(g, box(2.74, 1.94, 0.12), wall, 0, 1.09, -0.86);
  add(g, box(2.74, 0.04, 0.14), neon(0x00f5d4, 1.4), 0, 2.08, -0.86);
  for (let i = 0; i < 6; i++) add(g, box(0.08, 1.76, 0.05), slat, -1.2 + i * 0.16, 1.08, -0.78);

  add(g, box(1.06, 0.74, 0.05), m(0x141126, { r: 0.35 }), 0.26, 1.48, -0.78);
  add(g, box(0.94, 0.62, 0.03), m(0x2d1b69, { r: 0.4 }), 0.26, 1.48, -0.75);
  add(g, box(0.32, 0.32, 0.03), neon(0xff2e93, 1.2), 0.02, 1.52, -0.73);
  add(g, cyl(0.16, 0.16, 0.03, 14), neon(0xffd23f, 1.3), 0.44, 1.44, -0.73, H, 0, 0);
  add(g, box(0.68, 0.06, 0.03), neon(0x00f5d4, 1.2), 0.26, 1.28, -0.73);

  const sx = -0.24,
    sz = -0.18;
  for (const dx of [-0.74, 0.74])
    for (const dz of [-0.3, 0.3]) {
      add(g, cyl(0.05, 0.035, 0.14, 8), wood, sx + dx, 0.23, sz + dz);
    }
  add(g, box(1.74, 0.18, 0.8), sofaBase, sx, 0.38, sz);
  add(g, box(1.74, 0.56, 0.2), sofaBase, sx, 0.75, sz - 0.31);
  for (let i = -1; i <= 1; i++) {
    add(g, box(0.51, 0.18, 0.66), cush, sx + i * 0.53, 0.56, sz + 0.04);
    add(g, box(0.49, 0.4, 0.16), cush, sx + i * 0.53, 0.84, sz - 0.17, -0.15, 0, 0);
  }
  for (const s of [-1, 1]) {
    add(g, box(0.2, 0.46, 0.82), sofaBase, sx + s * 0.84, 0.61, sz);
    add(g, cyl(0.1, 0.1, 0.82, 10), cush, sx + s * 0.84, 0.84, sz, H, 0, 0);
  }
  add(g, box(0.28, 0.26, 0.12), pillY, sx - 0.58, 0.76, sz - 0.02, -0.2, 0.32, 0.14);
  add(g, box(0.28, 0.26, 0.12), pillP, sx + 0.58, 0.76, sz - 0.02, -0.2, -0.32, -0.14);

  const tx = -0.24,
    tz = 0.56;
  for (const dx of [-0.44, 0.44])
    for (const dz of [-0.16, 0.16]) {
      add(g, cyl(0.032, 0.026, 0.26, 8), gold, tx + dx, 0.29, tz + dz);
    }
  add(g, box(1.06, 0.07, 0.44), wood, tx, 0.45, tz);
  add(g, box(1.08, 0.024, 0.46), neon(0x00f5d4, 1.0), tx, 0.42, tz);
  add(g, box(0.24, 0.05, 0.18), m(0xff2e93), tx - 0.26, 0.51, tz + 0.02, 0, 0.18, 0);
  add(g, box(0.22, 0.04, 0.16), m(0xffd23f), tx - 0.24, 0.555, tz + 0.01, 0, -0.12, 0);
  add(g, cyl(0.055, 0.075, 0.16, 10), m(0x00bbf9, { r: 0.25 }), tx + 0.26, 0.56, tz - 0.02);
  add(g, sph(0.075, 10, 8), neon(0xffbe0b, 1.4), tx + 0.26, 0.69, tz - 0.02);

  add(g, cyl(0.22, 0.26, 0.1, 14), gold, 1.06, 0.17, -0.44);
  add(g, cyl(0.24, 0.24, 0.03, 14), neon(0xffbe0b, 1.2), 1.06, 0.23, -0.44);
  const arch = tube(
    'lamp_arc',
    [
      [1.06, 0.24, -0.44],
      [1.08, 1.38, -0.44],
      [1.02, 2.16, -0.34],
      [0.78, 2.26, -0.16],
      [0.58, 2.04, -0.02],
    ],
    24,
    0.034,
    8,
  );
  add(g, arch, chrome);
  add(
    g,
    cyl(0.11, 0.3, 0.34, 14, true),
    m(0xff9f1c, { r: 0.35, em: 0xff6b00, ei: 0.45, ds: true }),
    0.58,
    1.88,
    -0.02,
  );
  add(g, cyl(0.11, 0.11, 0.05, 12), gold, 0.58, 2.05, -0.02);
  add(g, sph(0.1, 10, 8), neon(0xfff3b0, 2.2), 0.58, 1.85, -0.02);
  add(g, tor(0.3, 0.018, 8, 18), neon(0xffd23f, 1.5), 0.58, 1.71, -0.02, H, 0, 0);
}

function b1WarehouseChicken(g) {
  plinth(g, 0x222630, 0xffbe0b, 0.1);
  const steel = m(0x1f6f78, { r: 0.4, mt: 0.55 });
  const beam = m(0xff6b00, { r: 0.35, mt: 0.3, em: 0x331200, ei: 0.4 });
  const deck = m(0x495057, { r: 0.65, mt: 0.35 });
  const pal = m(0xc49a6c, { r: 0.8, mt: 0 });
  const k1 = m(0xd4a373, { r: 0.75 });
  const k2 = m(0x3a86ff, { r: 0.45 });
  const k3 = m(0xff006e, { r: 0.45 });
  const k4 = m(0x06d6a0, { r: 0.45 });
  const k5 = m(0xffbe0b, { r: 0.45 });

  for (const x of [-1.36, 1.36])
    for (const z of [-0.84, -0.22]) {
      add(g, box(0.09, 2.22, 0.09), steel, x, 1.21, z);
    }
  add(g, box(0.09, 2.22, 0.09), steel, 0, 1.21, -0.84);
  for (const s of [-1.36, 1.36]) {
    add(g, box(0.04, 0.05, 0.62), steel, s, 0.55, -0.53, 0.6, 0, 0);
    add(g, box(0.04, 0.05, 0.62), steel, s, 1.22, -0.53, -0.6, 0, 0);
    add(g, box(0.04, 0.05, 0.62), steel, s, 1.88, -0.53, 0.6, 0, 0);
  }
  for (const y of [0.86, 1.54, 2.2]) {
    add(g, box(2.8, 0.08, 0.06), beam, 0, y, -0.22);
    add(g, box(2.8, 0.08, 0.06), beam, 0, y, -0.84);
    add(g, box(2.66, 0.04, 0.58), deck, 0, y + 0.03, -0.53);
  }

  for (const x of [-0.98, 0.98]) {
    add(g, box(0.66, 0.08, 0.52), pal, x, 0.14, -0.52);
    add(g, box(0.56, 0.48, 0.46), k1, x, 0.42, -0.52);
    add(g, box(0.58, 0.04, 0.08), m(0xffe5b4), x, 0.665, -0.52);
  }

  const stack = [
    [-0.96, 0.94, 0.58, 0.42, k2],
    [-0.34, 0.94, 0.52, 0.36, k1],
    [0.32, 0.94, 0.54, 0.44, k3],
    [0.96, 0.94, 0.56, 0.38, k5],
    [-0.92, 1.62, 0.62, 0.44, k1],
    [-0.26, 1.62, 0.54, 0.46, k4],
    [0.38, 1.62, 0.58, 0.42, k2],
    [1.0, 1.62, 0.52, 0.46, k1],
  ];
  for (const [x, baseY, w, h, mat] of stack) {
    add(g, box(w + 0.06, 0.07, 0.5), pal, x, baseY + 0.035, -0.53);
    add(g, box(w, h, 0.44), mat, x, baseY + 0.07 + h * 0.5, -0.53);
  }
  for (let i = 0; i < 4; i++)
    add(g, cyl(0.11, 0.11, 0.34, 10), i % 2 ? k3 : k4, -0.95 + i * 0.62, 2.38 - 0.14, -0.53);

  const st = m(0xcad2c5, { r: 0.28, mt: 0.75 });
  const red = m(0xd90429, { r: 0.38, mt: 0.1 });
  add(g, box(1.48, 0.56, 0.86), st, 0, 0.38, 0.38);
  add(g, box(1.52, 0.12, 0.88), red, 0, 0.61, 0.38);
  add(g, box(1.54, 0.035, 0.04), neon(0xffbe0b, 1.4), 0, 0.61, 0.82);
  add(g, box(1.42, 0.3, 0.03), m(0x90e0ef, { r: 0.1, tr: true, op: 0.32 }), 0, 0.82, 0.78, -0.35, 0, 0);

  add(g, cyl(0.54, 0.46, 0.06, 18), m(0xf8f9fa, { r: 0.2, mt: 0.35 }), 0, 0.7, 0.36, 0, 0, 0, 1.2, 1, 0.84);
  const roast = m(0xb85614, { r: 0.22, mt: 0.06, em: 0x240b00, ei: 0.25 });
  const sear = m(0x823308, { r: 0.26, mt: 0.04 });
  const bone = m(0xfff8eb, { r: 0.4 });
  const frill = m(0xffffff, { r: 0.55 });

  add(g, sph(0.36, 14, 12), roast, 0, 1.04, 0.35, 0, 0, 0, 1.32, 0.84, 0.92);
  add(g, sph(0.24, 12, 10), sear, 0, 1.22, 0.34, 0, 0, 0, 1.2, 0.55, 0.75);
  for (const s of [-1, 1]) {
    add(g, sph(0.18, 12, 10), roast, s * 0.34, 0.96, 0.54, 0.25, s * 0.35, -s * 0.2, 1.15, 0.85, 1.35);
    add(g, cyl(0.045, 0.055, 0.24, 8), bone, s * 0.44, 1.04, 0.73, 1.15, 0, -s * 0.42);
    add(g, con(0.085, 0.11, 10), frill, s * 0.5, 1.09, 0.83, -2.0, 0, s * 0.42);
    add(g, sph(0.15, 10, 8), sear, s * 0.44, 1.02, 0.24, 0, s * 0.3, s * 0.35, 0.75, 0.65, 1.35);
  }
  const letM = m(0x38b000, { r: 0.6, fl: true });
  const tomM = m(0xef233c, { r: 0.2 });
  const lemM = m(0xffee32, { r: 0.35 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    add(
      g,
      sph(0.08, 8, 6),
      i % 3 === 0 ? tomM : i % 3 === 1 ? lemM : letM,
      Math.cos(a) * 0.54,
      0.77,
      0.36 + Math.sin(a) * 0.37,
    );
  }

  add(g, box(0.08, 0.08, 0.62), st, 0, 2.2, 0.08);
  add(g, cyl(0.03, 0.03, 0.16, 8), st, 0, 2.1, 0.36);
  add(g, con(0.24, 0.22, 14), red, 0, 1.98, 0.36);
  add(g, sph(0.11, 10, 8), neon(0xff5400, 2.1), 0, 1.88, 0.36);
}

function b2LifeboatDavits(g) {
  plinth(g, 0x162944, 0x00e5ff, 0.12);
  const teak = m(0x9c6644, { r: 0.68 });
  const white = m(0xf1f5f9, { r: 0.35, mt: 0.12 });
  const navy = m(0x1d3557, { r: 0.45, mt: 0.2 });
  const steel = m(0x94a3b8, { r: 0.3, mt: 0.72 });
  const orange = m(0xff5400, { r: 0.3, mt: 0.1 });
  const red = m(0xe63946, { r: 0.38 });
  const dark = m(0x1e293b, { r: 0.55, mt: 0.3 });

  add(g, box(2.84, 0.04, 1.82), teak, 0, 0.14, 0);
  add(g, box(2.86, 1.76, 0.16), white, 0, 1.02, -0.82);
  add(g, box(2.88, 0.46, 0.18), navy, 0, 0.37, -0.82);
  add(g, box(2.88, 0.04, 0.19), neon(0x00e5ff, 1.3), 0, 0.61, -0.82);
  add(g, box(2.88, 0.08, 0.2), white, 0, 1.9, -0.82);

  for (const px of [-0.86, 0, 0.86]) {
    add(g, tor(0.16, 0.032, 8, 16), m(0xffbe0b, { r: 0.25, mt: 0.7 }), px, 1.4, -0.73);
    add(g, cyl(0.15, 0.15, 0.03, 14), neon(0x48cae4, 1.25), px, 1.4, -0.74, H, 0, 0);
  }
  add(g, tor(0.19, 0.055, 10, 18), red, 0, 0.88, -0.71);
  for (let i = 0; i < 4; i++) {
    const a = i * H;
    add(g, box(0.06, 0.13, 0.12), white, Math.cos(a) * 0.19, 0.88 + Math.sin(a) * 0.19, -0.71, 0, 0, a);
  }

  for (const x of [-1.3, -0.65, 0, 0.65, 1.3]) add(g, cyl(0.025, 0.025, 0.42, 8), white, x, 0.35, 0.86);
  add(g, box(2.68, 0.04, 0.04), white, 0, 0.54, 0.86);
  add(g, box(2.68, 0.03, 0.03), neon(0x00e5ff, 1.0), 0, 0.34, 0.86);

  const armGeo = tube(
    'davit_arm',
    [
      [0, 0.24, -0.56],
      [0, 1.42, -0.5],
      [0, 2.24, -0.2],
      [0, 2.22, 0.26],
      [0, 2.04, 0.44],
    ],
    22,
    0.075,
    10,
  );

  for (const s of [-1, 1]) {
    const dx = s * 0.92;
    add(g, box(0.28, 0.36, 0.34), navy, dx, 0.32, -0.54);
    add(g, armGeo, white, dx, 0, 0);
    add(g, cyl(0.045, 0.045, 0.72, 8), m(0xffbe0b, { r: 0.3, mt: 0.6 }), dx, 0.78, -0.32, -0.48, 0, 0);
    add(g, cyl(0.11, 0.11, 0.08, 12), dark, dx, 2.02, 0.44, 0, 0, H);
    add(g, cyl(0.018, 0.018, 0.76, 8), steel, dx, 1.62, 0.44);
    add(g, tor(0.06, 0.02, 8, 12), m(0xffbe0b, { mt: 0.7 }), dx, 1.24, 0.44);
  }
  add(g, box(1.56, 0.18, 0.22), dark, 0, 0.25, -0.54);
  add(g, cyl(0.11, 0.11, 0.56, 12), m(0xffbe0b, { r: 0.35, mt: 0.5 }), 0, 0.28, -0.54, 0, 0, H);

  const boat = new T.Group();
  boat.position.set(0, 1.0, 0.38);
  g.add(boat);
  add(boat, box(1.36, 0.22, 0.66), white, 0, -0.11, 0);
  add(boat, box(1.36, 0.26, 0.68), orange, 0, 0.12, 0);
  add(boat, box(1.42, 0.06, 0.72), neon(0xffe600, 1.1), 0, 0.01, 0);
  add(boat, box(1.4, 0.06, 0.74), dark, 0, -0.05, 0);
  for (const s of [-1, 1]) {
    add(boat, sph(0.35, 12, 10), orange, s * 0.68, 0.04, 0, 0, 0, 0, 1.48, 0.72, 0.96);
    add(boat, sph(0.33, 12, 10), white, s * 0.68, -0.08, 0, 0, 0, 0, 1.45, 0.62, 0.92);
  }
  add(boat, box(0.64, 0.22, 0.48), orange, 0, 0.34, 0);
  add(boat, box(0.68, 0.11, 0.51), neon(0x00f5d4, 1.3), 0, 0.36, 0);
  add(boat, cyl(0.05, 0.07, 0.1, 10), neon(0xffbe0b, 1.8), 0, 0.5, 0);
  for (let i = -2; i <= 2; i++)
    add(boat, cyl(0.06, 0.06, 0.03, 10), neon(0x90e0ef, 1.1), i * 0.26, 0.15, 0.35, H, 0, 0);
  add(boat, box(0.14, 0.2, 0.04), orange, -1.16, -0.14, 0);
  add(boat, cyl(0.09, 0.09, 0.04, 8), m(0xffbe0b, { mt: 0.8 }), -1.04, -0.14, 0, 0, 0, H);
}

function b3AlienConsole(g) {
  plinth(g, 0x121526, 0x39ff14, 0.12);
  const dark = m(0x1f243a, { r: 0.42, mt: 0.55 });
  const gun = m(0x334155, { r: 0.35, mt: 0.65 });
  const glass = m(0x52ffb8, { r: 0.1, mt: 0.05, em: 0x00ff88, ei: 0.35, tr: true, op: 0.24, ds: true });
  const core = m(0x00ffaa, { r: 0.2, em: 0x00ff66, ei: 0.5, tr: true, op: 0.12 });
  const skin = m(0x70ff2e, { r: 0.32, em: 0x1e6600, ei: 0.35 });
  const crest = m(0xff2a85, { r: 0.35, em: 0x550022, ei: 0.4 });
  const eyeM = m(0x090b12, { r: 0.08, mt: 0.4 });

  const tz = -0.22;
  add(g, cyl(0.62, 0.7, 0.14, 8), dark, 0, 0.19, tz);
  add(g, cyl(0.56, 0.6, 0.24, 16), gun, 0, 0.36, tz);
  add(g, tor(0.56, 0.028, 8, 20), neon(0x39ff14, 1.6), 0, 0.48, tz, H, 0, 0);
  add(g, cyl(0.49, 0.49, 1.56, 20, true), glass, 0, 1.26, tz);
  add(g, cyl(0.42, 0.42, 1.48, 16), core, 0, 1.26, tz);
  add(g, cyl(0.6, 0.56, 0.24, 16), gun, 0, 2.14, tz);
  add(g, tor(0.56, 0.028, 8, 20), neon(0x00f5d4, 1.6), 0, 2.02, tz, H, 0, 0);
  add(g, cyl(0.18, 0.24, 0.12, 12), dark, 0, 2.3, tz);
  add(g, sph(0.08, 10, 8), neon(0xff2a85, 2.0), 0, 2.33, tz);

  for (const a of [0.55, 2.59, 4.71]) {
    add(g, cyl(0.032, 0.032, 1.58, 8), gun, Math.cos(a) * 0.53, 1.26, tz + Math.sin(a) * 0.53);
  }

  add(g, sph(0.22, 14, 12), skin, 0, 1.42, tz, 0, 0, 0, 1.06, 1.24, 0.96);
  for (let i = 0; i < 4; i++)
    add(g, sph(0.065 - i * 0.006, 8, 8), crest, 0, 1.67 - i * 0.06, tz - 0.06 - i * 0.07);
  for (const s of [-1, 1]) {
    add(g, sph(0.072, 10, 8), eyeM, s * 0.1, 1.44, tz + 0.17, 0, s * 0.25, -s * 0.28, 0.85, 1.25, 0.6);
    add(g, sph(0.026, 8, 6), neon(0x00f5d4, 1.9), s * 0.1, 1.46, tz + 0.21);
    add(g, cyl(0.04, 0.03, 0.28, 8), skin, s * 0.2, 1.08, tz + 0.06, 0.4, 0, s * 0.65);
  }
  add(g, sph(0.04, 8, 8), neon(0xffe600, 1.8), 0, 1.57, tz + 0.18);
  add(g, cyl(0.11, 0.15, 0.34, 10), skin, 0, 1.06, tz);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    const tx = Math.cos(a) * 0.1,
      tz0 = tz + Math.sin(a) * 0.1;
    const tGeo = tube(
      `al_t${i}`,
      [
        [tx, 0.92, tz0],
        [tx * 1.9, 0.78, tz + Math.sin(a) * 0.2],
        [tx * 1.1, 0.62, tz + Math.sin(a) * 0.12],
      ],
      12,
      0.034,
      7,
    );
    add(g, tGeo, i % 2 ? skin : m(0x00e5a8, { r: 0.35, em: 0x004433, ei: 0.3 }));
  }
  const bub = m(0xb8fff0, { r: 0.1, em: 0x39ff14, ei: 1.0, tr: true, op: 0.65 });
  for (const [bx, by, bz, br] of [
    [-0.28, 0.78, -0.05, 0.045],
    [0.3, 1.04, -0.1, 0.055],
    [-0.26, 1.56, -0.35, 0.04],
    [0.28, 1.78, -0.08, 0.05],
    [0.05, 1.86, -0.42, 0.035],
  ]) {
    add(g, sph(br, 8, 6), bub, bx, by, bz);
  }

  for (const s of [-1, 1]) {
    const pGeo = tube(
      `al_p${s > 0 ? 1 : 0}`,
      [
        [s * 0.54, 2.12, tz],
        [s * 1.16, 1.95, tz + 0.05],
        [s * 1.24, 1.28, tz + 0.22],
        [s * 1.08, 0.66, 0.36],
      ],
      18,
      0.052,
      8,
    );
    add(g, pGeo, gun);
    add(g, tor(0.068, 0.018, 6, 12), neon(0x39ff14, 1.5), s * 1.24, 1.28, tz + 0.22, H, 0, 0);
  }

  add(g, box(2.38, 0.62, 0.68), dark, 0, 0.43, 0.54);
  add(g, box(2.42, 0.08, 0.74), gun, 0, 0.76, 0.54, 0.22, 0, 0);
  add(g, box(2.44, 0.03, 0.04), neon(0x00f5d4, 1.5), 0, 0.7, 0.9);
  const bCols = [0xff2a85, 0x39ff14, 0x00f5d4, 0xffe600, 0xff6b00];
  for (let i = 0; i < 8; i++) {
    add(g, box(0.12, 0.05, 0.1), neon(bCols[i % 5], 1.5), -0.84 + i * 0.24, 0.82, 0.62, 0.22, 0, 0);
  }
  for (const s of [-1, 1]) {
    add(g, cyl(0.022, 0.022, 0.2, 8), gun, s * 0.52, 0.9, 0.48, 0.22, 0, 0);
    add(g, sph(0.052, 10, 8), neon(s < 0 ? 0xff2a85 : 0x00f5d4, 1.7), s * 0.52, 1.0, 0.5);
    const mon = new T.Group();
    mon.position.set(s * 0.94, 1.16, 0.36);
    mon.rotation.set(-0.1, -s * 0.34, 0);
    g.add(mon);
    add(mon, box(0.68, 0.48, 0.1), dark, 0, 0, 0);
    add(mon, box(0.58, 0.38, 0.04), m(0x0b132b, { r: 0.2 }), 0, 0, 0.045);
    for (let k = 0; k < 5; k++) {
      const bh = 0.08 + ((k * 3 + (s > 0 ? 2 : 1)) % 4) * 0.065;
      add(
        mon,
        box(0.07, bh, 0.03),
        neon(k % 2 ? 0x39ff14 : 0x00f5d4, 1.5),
        -0.2 + k * 0.1,
        -0.14 + bh * 0.5,
        0.07,
      );
    }
  }
}

function b4WheelchairParasol(g) {
  plinth(g, 0x3a2f47, 0xff758f, 0.1);
  const t1 = m(0xfef1e6, { r: 0.7 });
  const t2 = m(0xf4c2c2, { r: 0.7 });
  for (let ix = 0; ix < 6; ix++)
    for (let iz = 0; iz < 4; iz++) {
      add(g, box(0.45, 0.025, 0.44), (ix + iz) % 2 ? t1 : t2, -1.16 + ix * 0.464, 0.112, -0.68 + iz * 0.454);
    }

  const white = m(0xf8fafc, { r: 0.42 });
  const plan = m(0xd68c45, { r: 0.7 });
  const leaf = m(0x2ec4b6, { r: 0.55, fl: true });
  add(g, box(2.8, 0.32, 0.26), plan, 0, 0.28, -0.8);
  add(g, box(2.84, 0.06, 0.3), white, 0, 0.46, -0.8);
  const fCols = [0xff4d6d, 0xffbe0b, 0x00f5d4, 0xff758f];
  for (let i = 0; i < 8; i++) {
    const fx = -1.18 + i * 0.335;
    add(g, sph(0.14, 8, 6), leaf, fx, 0.56, -0.8);
    add(g, sph(0.065, 8, 6), neon(fCols[i % 4], 0.9), fx + 0.03, 0.67, -0.76);
  }

  add(g, cyl(0.24, 0.3, 0.14, 14), m(0x64748b, { r: 0.6, mt: 0.3 }), 0.52, 0.19, -0.24);
  const umb = new T.Group();
  umb.position.set(0.52, 0.24, -0.24);
  umb.rotation.set(0.1, 0, 0.1);
  g.add(umb);
  add(umb, cyl(0.038, 0.044, 1.98, 10), m(0xe2e8f0, { r: 0.22, mt: 0.8 }), 0, 0.99, 0);
  const uCols = [0x00bbf9, 0xffd166, 0xff5d8f];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    const rib = new T.Group();
    rib.position.set(0, 1.94, 0);
    rib.rotation.y = a;
    umb.add(rib);
    add(rib, box(0.56, 0.07, 0.88), m(uCols[i % 3], { r: 0.48 }), 0, -0.14, 0.44, 0.34, 0, 0);
  }
  add(umb, tor(0.74, 0.022, 8, 22), neon(0xfff3b0, 1.4), 0, 1.68, 0, H, 0, 0);
  add(umb, sph(0.075, 10, 8), m(0xffbe0b, { r: 0.25, mt: 0.7 }), 0, 2.02, 0);

  const tb = new T.Group();
  tb.position.set(0.94, 0.12, 0.44);
  g.add(tb);
  add(tb, cyl(0.18, 0.22, 0.06, 12), white, 0, 0.03, 0);
  add(tb, cyl(0.04, 0.04, 0.56, 10), white, 0, 0.31, 0);
  add(tb, cyl(0.32, 0.32, 0.06, 16), m(0xfff1f2, { r: 0.35 }), 0, 0.6, 0);
  add(tb, tor(0.32, 0.018, 8, 18), neon(0xff758f, 1.2), 0, 0.6, 0, H, 0, 0);
  add(tb, cyl(0.09, 0.07, 0.02, 10), white, -0.1, 0.64, 0.06);
  add(tb, cyl(0.055, 0.048, 0.1, 10), m(0x00bbf9, { r: 0.3 }), -0.1, 0.7, 0.06);
  add(tb, cyl(0.06, 0.07, 0.16, 10), neon(0xffd166, 1.5), 0.12, 0.71, -0.06);

  const wc = new T.Group();
  wc.position.set(-0.42, 0.12, 0.16);
  wc.rotation.y = 0.28;
  g.add(wc);
  const chr = m(0xdbe4ee, { r: 0.18, mt: 0.88 });
  const tire = m(0x1e293b, { r: 0.78 });
  const pad = m(0x0096c7, { r: 0.55 });
  const blk = m(0xff9f1c, { r: 0.65 });

  for (const s of [-1, 1]) {
    add(wc, tor(0.35, 0.042, 8, 20), tire, s * 0.35, 0.39, -0.1, 0, H, 0);
    add(wc, tor(0.27, 0.016, 6, 18), chr, s * 0.395, 0.39, -0.1, 0, H, 0);
    add(wc, cyl(0.055, 0.055, 0.08, 10), chr, s * 0.35, 0.39, -0.1, 0, 0, H);
    for (let k = 0; k < 6; k++)
      add(wc, cyl(0.01, 0.01, 0.64, 6), chr, s * 0.35, 0.39, -0.1, (k / 6) * Math.PI, 0, 0);
    add(wc, tor(0.095, 0.026, 6, 14), tire, s * 0.27, 0.12, 0.34, 0, H, 0);
    add(wc, cyl(0.02, 0.02, 0.36, 8), chr, s * 0.27, 0.3, 0.32);
    add(wc, cyl(0.022, 0.022, 0.58, 8), chr, s * 0.27, 0.46, 0.06, H, 0, 0);
    add(wc, cyl(0.022, 0.022, 0.76, 8), chr, s * 0.27, 0.82, -0.22);
    add(wc, cyl(0.026, 0.026, 0.14, 8), neon(0xff5d8f, 1.1), s * 0.27, 1.18, -0.29, H, 0, 0);
    add(wc, box(0.08, 0.06, 0.42), pad, s * 0.29, 0.74, 0.04);
    add(wc, cyl(0.018, 0.018, 0.26, 8), chr, s * 0.28, 0.6, 0.22);
    add(wc, box(0.18, 0.03, 0.16), tire, s * 0.15, 0.18, 0.46, 0.22, 0, 0);
    add(wc, cyl(0.018, 0.018, 0.32, 8), chr, s * 0.22, 0.32, 0.4, -0.45, 0, 0);
  }
  add(wc, cyl(0.018, 0.018, 0.62, 8), chr, 0, 0.36, 0.02, 0, 0, 0.78);
  add(wc, cyl(0.018, 0.018, 0.62, 8), chr, 0, 0.36, 0.02, 0, 0, -0.78);
  add(wc, box(0.54, 0.1, 0.48), pad, 0, 0.52, 0.04);
  add(wc, box(0.54, 0.52, 0.1), pad, 0, 0.84, -0.2);
  add(wc, box(0.46, 0.06, 0.24), blk, 0.02, 0.59, 0.12, 0.05, 0.08, 0);
  add(wc, box(0.48, 0.04, 0.05), neon(0xffd166, 1.0), 0.02, 0.62, 0.23, 0, 0.08, 0);
}

function b5SubwayCar(g) {
  plinth(g, 0x1a1d2a, 0xffd166, 0.12);
  const railM = m(0x94a3b8, { r: 0.28, mt: 0.82 });
  const tieM = m(0x4a3b32, { r: 0.82 });
  const plat = m(0x334155, { r: 0.65 });
  const yel = m(0xffd166, { r: 0.45, em: 0x332200, ei: 0.25 });

  add(g, box(2.9, 0.12, 0.36), plat, 0, 0.18, 0.76);
  add(g, box(2.9, 0.025, 0.12), yel, 0, 0.245, 0.65);
  for (let i = 0; i < 12; i++) add(g, cyl(0.025, 0.025, 0.02, 6), yel, -1.26 + i * 0.23, 0.26, 0.65);
  for (let i = 0; i < 9; i++) add(g, box(0.14, 0.05, 1.08), tieM, -1.24 + i * 0.31, 0.145, -0.18);
  for (const rz of [-0.56, 0.2]) add(g, box(2.9, 0.06, 0.06), railM, 0, 0.19, rz);

  const car = new T.Group();
  car.position.set(0, 0.22, -0.18);
  g.add(car);

  const body = m(0xcbd5e1, { r: 0.26, mt: 0.68 });
  const dark = m(0x1e293b, { r: 0.45, mt: 0.4 });
  const roof = m(0x64748b, { r: 0.38, mt: 0.55 });
  const win = m(0x90e0ef, { r: 0.1, em: 0x00b4d8, ei: 0.45, tr: true, op: 0.34 });
  const seat = m(0xff6b00, { r: 0.5 });
  const pole = m(0xffe600, { r: 0.3, mt: 0.4 });

  for (const bx of [-0.88, 0.88]) {
    add(car, box(0.68, 0.16, 0.86), dark, bx, 0.14, 0);
    for (const wx of [-0.22, 0.22])
      for (const wz of [-0.38, 0.38]) {
        add(car, cyl(0.13, 0.13, 0.06, 12), railM, bx + wx, 0.12, wz, H, 0, 0);
      }
  }
  add(car, box(0.74, 0.18, 0.72), dark, 0, 0.17, 0);

  add(car, box(2.8, 0.14, 1.24), dark, 0, 0.32, 0);
  add(car, box(2.8, 0.62, 1.24), body, 0, 0.7, 0);
  for (const sz of [-0.63, 0.63]) {
    add(car, box(2.82, 0.12, 0.03), neon(0x00f5d4, 1.25), 0, 0.84, sz);
    add(car, box(2.82, 0.08, 0.03), neon(0xff2a85, 1.25), 0, 0.7, sz);
  }

  add(car, box(2.64, 0.04, 1.1), neon(0xfff3b0, 1.1), 0, 1.66, 0);
  add(car, box(2.3, 0.24, 0.28), seat, 0, 0.92, -0.36);
  for (const px of [-0.82, 0, 0.82]) add(car, cyl(0.024, 0.024, 0.74, 8), pole, px, 1.32, 0.04);
  for (let i = -3; i <= 3; i++) add(car, tor(0.055, 0.014, 6, 10), pole, i * 0.32, 1.52, 0.18);

  const pilX = [-1.35, -0.58, -0.42, 0, 0.42, 0.58, 1.35];
  for (const sz of [-0.59, 0.59]) {
    for (const px of pilX) add(car, box(px === 0 ? 0.06 : 0.12, 0.72, 0.08), body, px, 1.36, sz);
    add(car, box(0.68, 0.56, 0.03), win, -0.96, 1.38, sz);
    add(car, box(0.68, 0.56, 0.03), win, 0.96, 1.38, sz);
    for (const dx of [-0.21, 0.21]) {
      add(car, box(0.36, 0.72, 0.05), m(0x94a3b8, { r: 0.3, mt: 0.6 }), dx, 1.35, sz * 0.95);
      add(car, box(0.24, 0.44, 0.06), win, dx, 1.42, sz * 0.95);
    }
    add(car, box(0.22, 0.06, 0.06), neon(0x39ff14, 1.6), 0, 1.78, sz * 1.04);
  }

  add(car, box(2.82, 0.2, 1.24), body, 0, 1.78, 0);
  add(car, box(2.74, 0.14, 1.04), roof, 0, 1.93, 0);
  add(car, box(1.06, 0.18, 0.74), dark, 0, 2.06, 0);
  for (let i = -2; i <= 2; i++) add(car, box(0.12, 0.04, 0.62), railM, i * 0.2, 2.16, 0);

  for (const s of [-1, 1]) {
    const ex = s * 1.41;
    add(car, box(0.06, 1.44, 1.2), dark, ex, 1.12, 0);
    add(car, box(0.08, 0.52, 0.76), win, ex, 1.38, 0);
    add(car, cyl(0.075, 0.075, 0.05, 10), neon(0xfff3b0, 1.9), ex + s * 0.02, 0.72, 0.34, 0, 0, H);
    add(car, cyl(0.075, 0.075, 0.05, 10), neon(0xff2a4b, 1.9), ex + s * 0.02, 0.72, -0.34, 0, 0, H);
    add(
      car,
      cyl(0.11, 0.11, 0.04, 12),
      neon(s > 0 ? 0x00f5d4 : 0xff2a85, 1.6),
      ex + s * 0.02,
      1.78,
      0,
      0,
      0,
      H,
    );
    add(car, box(0.1, 0.12, 0.28), dark, ex + s * 0.04, 0.34, 0);
  }
}

function b6NeonLounge(g) {
  plinth(g, 0x131124, 0xff2a85, 0.12);
  const wall = m(0x1f193d, { r: 0.58, mt: 0.12 });
  const couch = m(0x4a1d75, { r: 0.62 });
  const csh = m(0x00bbf9, { r: 0.55 });
  const dark = m(0x141326, { r: 0.4, mt: 0.4 });

  add(g, box(2.86, 2.2, 0.12), wall, 0, 1.22, -0.86);
  add(g, box(0.12, 2.2, 1.72), wall, -1.38, 1.22, -0.06);
  add(g, box(2.86, 0.04, 0.14), neon(0x00f5d4, 1.5), 0, 2.32, -0.86);
  add(g, box(0.14, 0.04, 1.72), neon(0xff2a85, 1.5), -1.38, 2.32, -0.06);

  add(g, box(1.88, 0.03, 1.22), m(0x2b1954, { r: 0.85 }), 0.1, 0.135, 0.14);
  add(g, box(1.92, 0.02, 0.04), neon(0x00f5d4, 1.2), 0.1, 0.14, 0.75);
  add(g, box(0.04, 0.02, 1.26), neon(0x00f5d4, 1.2), 1.04, 0.14, 0.14);

  add(g, box(1.26, 0.96, 0.08), dark, -0.22, 1.44, -0.78);
  add(g, box(1.14, 0.28, 0.03), neon(0x5a189a, 1.2), -0.22, 1.72, -0.74);
  add(g, box(1.14, 0.28, 0.03), neon(0xff2a85, 1.3), -0.22, 1.44, -0.74);
  add(g, box(1.14, 0.28, 0.03), neon(0xff9f1c, 1.3), -0.22, 1.16, -0.74);
  for (let i = 0; i < 5; i++) {
    const h = 0.24 + ((i * 7) % 3) * 0.14;
    add(g, box(0.16, h, 0.04), dark, -0.66 + i * 0.22, 1.02 + h * 0.5, -0.72);
  }
  for (let i = 0; i < 4; i++)
    add(g, box(1.18, 0.03, 0.05), m(0x3a2d6b), -0.22, 1.8 - i * 0.11, -0.7, 0.25, 0, 0);
  add(g, box(1.3, 0.035, 0.05), neon(0x00f5d4, 1.5), -0.22, 1.92, -0.75);
  add(g, box(1.3, 0.035, 0.05), neon(0x00f5d4, 1.5), -0.22, 0.96, -0.75);

  add(g, tor(0.28, 0.024, 8, 22), neon(0xff2a85, 1.7), 0.94, 1.54, -0.77);
  add(g, tor(0.17, 0.02, 8, 18), neon(0x00f5d4, 1.7), 0.94, 1.54, -0.77);
  add(g, box(0.06, 0.54, 0.04), neon(0xffe600, 1.8), 0.94, 1.54, -0.76, 0, 0, -0.45);

  add(g, box(0.22, 0.05, 0.96), dark, -1.22, 1.32, -0.14);
  add(g, cyl(0.06, 0.08, 0.1, 10), dark, -1.22, 1.4, -0.34);
  add(g, con(0.085, 0.34, 12), neon(0xff2a85, 1.5), -1.22, 1.62, -0.34);
  add(g, box(0.14, 0.14, 0.14), neon(0x00f5d4, 1.3), -1.22, 1.42, 0.1);
  add(g, sph(0.075, 10, 8), neon(0xffe600, 1.4), -1.22, 1.42, -0.12);

  add(g, box(1.52, 0.24, 0.68), couch, -0.5, 0.28, -0.36);
  add(g, box(0.68, 0.24, 0.84), couch, -0.92, 0.28, 0.28);
  add(g, box(1.52, 0.44, 0.18), couch, -0.5, 0.58, -0.62);
  add(g, box(0.18, 0.44, 1.36), couch, -1.18, 0.58, -0.02);
  add(g, box(1.48, 0.03, 0.04), neon(0x00f5d4, 1.5), -0.5, 0.16, -0.02);
  add(g, box(0.04, 0.03, 0.84), neon(0x00f5d4, 1.5), -0.58, 0.16, 0.28);
  add(g, box(0.66, 0.14, 0.52), csh, -0.22, 0.46, -0.3);
  add(g, box(0.56, 0.14, 0.64), csh, -0.84, 0.46, 0.26);
  add(g, box(0.26, 0.24, 0.12), neon(0xff2a85, 0.9), -0.92, 0.62, -0.42, -0.2, 0.55, 0);
  add(g, box(0.24, 0.22, 0.12), neon(0xffe600, 0.9), 0.04, 0.62, -0.44, -0.2, -0.3, 0);

  add(g, box(0.84, 0.06, 0.54), m(0x80ffdb, { r: 0.15, tr: true, op: 0.35 }), 0.16, 0.44, 0.38);
  add(g, box(0.88, 0.026, 0.58), neon(0xff2a85, 1.4), 0.16, 0.41, 0.38);
  for (const dx of [-0.36, 0.36])
    for (const dz of [-0.2, 0.2]) add(g, cyl(0.028, 0.028, 0.28, 8), dark, 0.16 + dx, 0.28, 0.38 + dz);
  add(g, box(0.38, 0.08, 0.24), dark, 0.1, 0.51, 0.38);
  for (let i = 0; i < 4; i++)
    add(g, box(0.06, 0.03, 0.12), neon(i % 2 ? 0x00f5d4 : 0xff2a85, 1.6), -0.02 + i * 0.08, 0.56, 0.38);

  add(g, box(0.42, 0.96, 0.42), dark, 1.08, 0.6, -0.46);
  add(g, tor(0.13, 0.022, 8, 16), neon(0x00f5d4, 1.6), 1.08, 0.84, -0.24);
  add(g, tor(0.14, 0.024, 8, 16), neon(0xff2a85, 1.6), 1.08, 0.44, -0.24);

  add(g, cyl(0.18, 0.14, 0.28, 10), neon(0x00bbf9, 0.9), 1.12, 0.26, 0.56);
  const pl = m(0x39ff14, { r: 0.45, fl: true });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    add(
      g,
      con(0.09, 0.42, 6),
      pl,
      1.12 + Math.cos(a) * 0.12,
      0.56,
      0.56 + Math.sin(a) * 0.12,
      Math.sin(a) * 0.7,
      0,
      -Math.cos(a) * 0.7,
    );
  }
}

function b7CheckoutTV(g) {
  plinth(g, 0x1d2233, 0x00f5d4, 0.12);
  const body = m(0x0077b6, { r: 0.38, mt: 0.2 });
  const dark = m(0x1b263b, { r: 0.5, mt: 0.35 });
  const belt = m(0x212529, { r: 0.78 });
  const bump = m(0xffbe0b, { r: 0.35 });
  const silv = m(0xcbd5e1, { r: 0.25, mt: 0.78 });

  add(g, box(2.78, 0.8, 0.96), body, 0, 0.52, 0.02);
  add(g, box(2.82, 0.08, 1.0), bump, 0, 0.18, 0.02);
  add(g, box(2.82, 0.03, 0.04), neon(0x00f5d4, 1.4), 0, 0.9, 0.51);
  add(g, box(1.68, 0.05, 0.7), belt, -0.5, 0.945, 0.02);
  for (let i = 0; i < 9; i++) add(g, box(0.04, 0.015, 0.66), dark, -1.24 + i * 0.185, 0.972, 0.02);
  add(g, cyl(0.04, 0.04, 0.7, 10), silv, -1.34, 0.93, 0.02, H, 0, 0);
  add(g, cyl(0.04, 0.04, 0.7, 10), silv, 0.34, 0.93, 0.02, H, 0, 0);

  add(g, cyl(0.045, 0.045, 0.42, 3), m(0xef233c, { r: 0.35 }), 0.18, 0.99, 0.04, H, 0, 0);
  add(g, box(0.32, 0.03, 0.36), dark, 0.52, 0.94, 0.04);
  add(g, box(0.24, 0.02, 0.26), neon(0xff0054, 1.7), 0.52, 0.955, 0.04);

  add(g, box(0.84, 0.48, 0.18), dark, 0.52, 0.56, 0.58);
  const sCols = [0xff006e, 0xffbe0b, 0x39ff14, 0x00bbf9];
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 4; c++) {
      add(g, box(0.14, 0.14, 0.09), m(sCols[(r + c) % 4], { r: 0.35 }), 0.22 + c * 0.2, 0.46 + r * 0.2, 0.66);
    }

  add(g, box(0.54, 0.18, 0.48), dark, 0.98, 1.01, 0.08);
  add(g, box(0.46, 0.08, 0.04), silv, 0.98, 0.99, 0.33);
  add(g, box(0.44, 0.06, 0.3), dark, 0.94, 1.13, 0.16, 0.25, 0, 0);
  for (let i = 0; i < 6; i++)
    add(
      g,
      box(0.06, 0.03, 0.06),
      neon(sCols[i % 4], 1.3),
      0.78 + (i % 3) * 0.12,
      1.16 + Math.floor(i / 3) * 0.02,
      0.12 + Math.floor(i / 3) * 0.09,
      0.25,
      0,
      0,
    );
  add(g, cyl(0.035, 0.04, 0.26, 8), silv, 1.04, 1.24, -0.06);
  add(g, box(0.44, 0.32, 0.08), dark, 1.04, 1.44, -0.06, -0.1, -0.22, 0);
  add(g, box(0.36, 0.24, 0.04), neon(0x00f5d4, 1.35), 1.03, 1.44, -0.02, -0.1, -0.22, 0);
  add(g, cyl(0.02, 0.02, 0.18, 8), silv, 0.66, 1.02, 0.36);
  add(g, box(0.14, 0.06, 0.18), dark, 0.66, 1.13, 0.38, 0.35, 0, 0);
  add(g, box(0.1, 0.02, 0.08), neon(0x39ff14, 1.5), 0.66, 1.16, 0.36, 0.35, 0, 0);

  add(g, cyl(0.03, 0.03, 1.24, 10), silv, 1.24, 1.54, -0.34);
  add(g, box(0.28, 0.26, 0.28), neon(0x39ff14, 1.65), 1.24, 2.22, -0.34);
  add(g, box(0.31, 0.05, 0.31), dark, 1.24, 2.35, -0.34);

  const tv = new T.Group();
  tv.position.set(-0.62, 1.44, 0.02);
  tv.rotation.y = 0.12;
  g.add(tv);
  const krt = m(0xc88d4b, { r: 0.78 });
  const krtD = m(0x9c662f, { r: 0.82 });
  const strp = m(0xf8fafc, { r: 0.35 });
  add(tv, box(0.98, 0.94, 0.76), krt, 0, 0, 0);
  add(tv, box(1.0, 0.04, 0.12), m(0xe9d8a6, { r: 0.45 }), 0, 0.475, 0);
  add(tv, box(0.05, 0.96, 0.79), strp, -0.3, 0, 0);
  add(tv, box(0.05, 0.96, 0.79), strp, 0.3, 0, 0);
  add(tv, box(1.01, 0.05, 0.79), strp, 0, 0, 0);
  for (const sx of [-0.47, 0.47])
    for (const sy of [-0.45, 0.45]) add(tv, box(0.08, 0.08, 0.78), krtD, sx, sy, 0);

  add(tv, box(0.68, 0.54, 0.04), m(0x1b263b, { r: 0.35 }), 0, 0.02, 0.39);
  add(tv, box(0.46, 0.38, 0.04), neon(0x00f5d4, 1.5), -0.07, 0.02, 0.41);
  add(tv, cyl(0.045, 0.045, 0.04, 10), neon(0xff006e, 1.5), 0.24, 0.12, 0.41, H, 0, 0);
  add(tv, cyl(0.045, 0.045, 0.04, 10), neon(0xffbe0b, 1.5), 0.24, -0.02, 0.41, H, 0, 0);
  add(tv, cyl(0.014, 0.014, 0.22, 6), neon(0xff006e, 1.4), -0.08, 0.36, 0.4, 0, 0, 0.45);
  add(tv, cyl(0.014, 0.014, 0.22, 6), neon(0xff006e, 1.4), 0.08, 0.36, 0.4, 0, 0, -0.45);

  add(g, box(0.32, 0.24, 0.28), m(0xff006e, { r: 0.4 }), 0.02, 1.09, -0.18, 0, -0.22, 0);
  add(g, box(0.33, 0.05, 0.29), neon(0xffbe0b, 1.1), 0.02, 1.09, -0.18, 0, -0.22, 0);
}

function b8PastaVortex(g) {
  const bowl = m(0xfff8f0, { r: 0.24, mt: 0.1 });
  const red = m(0xd90429, { r: 0.28, em: 0x3a0008, ei: 0.35 });
  const sauce = m(0xc1121f, { r: 0.18, em: 0x4a0404, ei: 0.45 });
  const meat = m(0x6b2714, { r: 0.36, mt: 0.05 });
  const sear = m(0x45170a, { r: 0.45 });
  const basil = m(0x2dc653, { r: 0.42, em: 0x083b12, ei: 0.25 });
  const parm = m(0xfff3b0, { r: 0.45, em: 0x332900, ei: 0.2 });
  const forkM = m(0xe2e8f0, { r: 0.18, mt: 0.88 });
  const pCols = [
    m(0xffd147, { r: 0.34, em: 0x332000, ei: 0.2 }),
    m(0xf4b92e, { r: 0.36, em: 0x2a1800, ei: 0.18 }),
    m(0xffe169, { r: 0.32, em: 0x382400, ei: 0.22 }),
  ];

  add(g, cyl(0.8, 0.48, 0.38, 22), bowl, 0, 0.21, 0);
  add(g, tor(0.8, 0.036, 8, 24), red, 0, 0.4, 0, H, 0, 0);
  add(g, tor(0.66, 0.022, 8, 22), neon(0xffbe0b, 1.3), 0, 0.24, 0, H, 0, 0);
  add(g, tor(0.5, 0.024, 8, 20), neon(0xff006e, 1.4), 0, 0.03, 0, H, 0, 0);
  add(g, cyl(0.74, 0.74, 0.06, 20), sauce, 0, 0.38, 0);
  add(
    g,
    cyl(0.32, 0.12, 1.78, 14, true),
    m(0xffbe0b, { r: 0.2, em: 0xff8800, ei: 0.9, tr: true, op: 0.14, ds: true }),
    0,
    1.3,
    0,
  );

  for (let s = 0; s < 6; s++) {
    const pts = [];
    const ph = (s / 6) * TAU;
    const turns = 2.15 + (s % 2) * 0.35;
    for (let k = 0; k <= 26; k++) {
      const t = k / 26;
      const a = ph + t * turns * TAU;
      const rad = 0.24 + t * 0.56 + Math.sin(t * 9 + s) * 0.07;
      pts.push([Math.cos(a) * rad, 0.34 + t * 1.92 + Math.cos(t * 7 + s) * 0.03, Math.sin(a) * rad]);
    }
    add(g, tube(`pv_n${s}`, pts, 40, 0.036 + (s % 3) * 0.005, 7), pCols[s % 3]);
  }

  for (let s = 0; s < 3; s++) {
    const pts = [];
    const ph = (s / 3) * TAU + 0.55;
    for (let k = 0; k <= 20; k++) {
      const t = k / 20;
      const a = ph + t * 1.9 * TAU;
      const rad = 0.3 + t * 0.54 + Math.cos(t * 8 + s) * 0.05;
      pts.push([Math.cos(a) * rad, 0.36 + t * 1.78, Math.sin(a) * rad]);
      if (k % 7 === 0) add(g, sph(0.145), meat, ...pts.at(-1));
    }
    add(g, tube('sauce' + s, pts), sauce);
  }
}
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const bank = new Map();
export function block(i) {
  if (!bank.has(i)) {
    const raw = new T.Group(),
      out = new T.Group(),
      buckets = new Map();
    [
      b0SofaLamp,
      b1WarehouseChicken,
      b2LifeboatDavits,
      b3AlienConsole,
      b4WheelchairParasol,
      b5SubwayCar,
      b6NeonLounge,
      b7CheckoutTV,
      b8PastaVortex,
    ][i](raw);
    raw.updateMatrixWorld();
    raw.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(o.matrixWorld);
      if (!buckets.has(o.material)) buckets.set(o.material, []);
      buckets.get(o.material).push(geo);
    });
    for (const [mat, list] of buckets) {
      out.add(new T.Mesh(mergeGeometries(list), mat));
      list.forEach((g) => g.dispose());
    }
    bank.set(i, out);
  }
  return bank.get(i).clone();
}
