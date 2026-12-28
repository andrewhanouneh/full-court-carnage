import * as T from 'three';

const MC = new Map();
const mat = (c, r = 0.48, m = 0.15, e = 0, ei = 0, flat = false, uniq = false) => {
  const k = `${c}|${r}|${m}|${e}|${ei}|${flat ? 1 : 0}`;
  if (!uniq && MC.has(k)) return MC.get(k);
  const o = new T.MeshStandardMaterial({
    color: c,
    roughness: r,
    metalness: m,
    emissive: e,
    emissiveIntensity: ei,
    flatShading: flat,
  });
  if (!uniq) MC.set(k, o);
  return o;
};

const add = (p, g, m, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) => {
  const o = new T.Mesh(g, m);
  o.position.set(pos[0], pos[1], pos[2]);
  o.rotation.set(rot[0], rot[1], rot[2]);
  o.scale.set(scl[0], scl[1], scl[2]);
  o.castShadow = true;
  o.receiveShadow = true;
  p.add(o);
  return o;
};

const grp = (p, pos = [0, 0, 0], rot = [0, 0, 0]) => {
  const g = new T.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  p.add(g);
  return g;
};

const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 16, o = false) => new T.CylinderGeometry(rt, rb, h, s, 1, o);
const sph = (r, ws = 14, hs = 10) => new T.SphereGeometry(r, ws, hs);
const con = (r, h, s = 14) => new T.ConeGeometry(r, h, s);
const tor = (r, t, rs = 10, ts = 22, a = Math.PI * 2) => new T.TorusGeometry(r, t, rs, ts, a);

const pad = (root, r = 1.25, h = 0.22, col = 0x2a303c, acc = 0xf5b700, segs = 16) => {
  add(root, cyl(r * 0.94, r, h, segs), mat(col, 0.65, 0.35), [0, h * 0.5, 0]);
  add(root, tor(r * 0.94, 0.055, 8, segs), mat(acc, 0.4, 0.3), [0, h, 0], [Math.PI / 2, 0, 0]);
};

const clampT = (t) => (Number.isFinite(t) ? t : 0);

// 0: Jet engine spinning turbine
function buildJet() {
  const root = new T.Group();
  const dark = mat(0x252b36, 0.55, 0.55);
  const steel = mat(0x8e9baa, 0.3, 0.8);
  const bodyM = mat(0x3a6ea5, 0.35, 0.55);
  const gold = mat(0xffb703, 0.35, 0.4);
  const red = mat(0xe63946, 0.35, 0.25);
  const flameIn = mat(0xfff1a8, 0.2, 0, 0xffd166, 2.2, false, true);
  const flameOut = mat(0xff6b00, 0.3, 0, 0xff4500, 1.8, false, true);

  add(root, box(2.3, 0.22, 2.4), dark, [0, 0.11, 0]);
  add(root, box(2.42, 0.08, 0.24), gold, [0, 0.24, 1.12]);
  add(root, box(2.42, 0.08, 0.24), gold, [0, 0.24, -1.12]);
  for (const s of [-1, 1]) {
    add(root, box(0.24, 1.18, 0.9), dark, [s * 0.72, 0.72, 0], [0, 0, s * 0.22]);
    add(root, cyl(0.08, 0.08, 1.05, 10), steel, [s * 0.96, 0.7, 0.45], [0.22, 0, s * 0.25]);
  }

  const eng = grp(root, [0, 1.5, 0]);
  const cowlPts = [
    new T.Vector2(0.76, -1.05),
    new T.Vector2(0.92, -0.6),
    new T.Vector2(0.95, 0.55),
    new T.Vector2(0.84, 1.05),
    new T.Vector2(0.72, 0.98),
    new T.Vector2(0.76, -0.95),
  ];
  add(eng, new T.LatheGeometry(cowlPts, 24), bodyM, [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(eng, tor(0.84, 0.095, 10, 24), gold, [0, 0, 1.03]);
  add(eng, cyl(0.78, 0.58, 0.52, 20), dark, [0, 0, -1.15], [Math.PI / 2, 0, 0]);
  add(eng, box(0.14, 0.58, 1.15), red, [0, 1.05, -0.15], [-0.25, 0, 0]);
  for (const s of [-1, 1]) {
    add(eng, cyl(0.18, 0.18, 1.25, 12), red, [s * 1.06, 0.05, -0.05], [Math.PI / 2, 0, 0]);
    add(eng, sph(0.18, 10, 8), gold, [s * 1.06, 0.05, 0.58]);
  }

  const rotor = grp(eng, [0, 0, 0.52]);
  add(rotor, con(0.28, 0.65, 16), red, [0, 0, 0.22], [Math.PI / 2, 0, 0]);
  const bladeG = box(0.14, 0.66, 0.04);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    const bg = grp(rotor, [0, 0, 0], [0, 0, a]);
    add(bg, bladeG, steel, [0, 0.44, 0], [0, 0.48, 0]);
  }

  const burn = grp(eng, [0, 0, -1.32]);
  add(burn, con(0.46, 0.95, 16), flameOut, [0, 0, -0.45], [-Math.PI / 2, 0, 0]);
  add(burn, con(0.26, 0.65, 14), flameIn, [0, 0, -0.3], [-Math.PI / 2, 0, 0]);
  const ring = add(burn, tor(0.32, 0.055, 8, 16), flameIn, [0, 0, -0.25]);

  return {
    root,
    tick(time, active) {
      const t = clampT(time);
      rotor.rotation.z = -t * (active ? 20 : 3.2);
      eng.position.y = 1.5 + (active ? Math.sin(t * 48) * 0.038 : Math.sin(t * 2.5) * 0.012);
      eng.rotation.z = active ? Math.sin(t * 33) * 0.035 : 0;
      const pulse = active ? 0.95 + Math.sin(t * 42) * 0.35 : 0.25 + Math.sin(t * 5) * 0.06;
      burn.scale.set(active ? 1.1 : 0.6, active ? 1.1 : 0.6, pulse);
      ring.position.z = active ? -0.22 - ((t * 4.5) % 0.55) : -0.15;
      flameOut.emissiveIntensity = active ? 2.2 + Math.sin(t * 36) * 0.5 : 0.45;
      flameIn.emissiveIntensity = active ? 2.8 : 0.6;
    },
  };
}

// 1: Porcelain plunger piston
function buildPlunger() {
  const root = new T.Group();
  const porc = mat(0xf4f7fb, 0.16, 0.08);
  const brass = mat(0xd4a017, 0.3, 0.78);
  const chrome = mat(0xdbe3ec, 0.18, 0.9);
  const rub = mat(0xd62828, 0.42, 0.08);
  const wood = mat(0xc68b59, 0.62, 0.05);
  const pipeM = mat(0x4a5568, 0.45, 0.65);
  const water = mat(0x38bdf8, 0.15, 0.1, 0x0ea5e9, 0.35);

  const bowlPts = [
    new T.Vector2(0.0, 0.0),
    new T.Vector2(0.74, 0.0),
    new T.Vector2(0.62, 0.34),
    new T.Vector2(0.95, 0.85),
    new T.Vector2(1.02, 0.98),
    new T.Vector2(0.84, 0.98),
    new T.Vector2(0.72, 0.52),
    new T.Vector2(0.0, 0.42),
  ];
  add(root, new T.LatheGeometry(bowlPts, 24), porc, [0, 0, 0.22]);
  add(root, tor(0.93, 0.085, 10, 24), porc, [0, 0.96, 0.22], [Math.PI / 2, 0, 0]);
  add(root, cyl(0.75, 0.75, 0.06, 20), water, [0, 0.62, 0.22]);
  add(root, cyl(0.82, 0.86, 0.12, 20), brass, [0, 0.06, 0.22]);

  // Rear cistern tank + pressure gauge facing +Z
  add(root, box(1.38, 1.72, 0.68), porc, [0, 0.86, -0.78]);
  add(root, box(1.5, 0.14, 0.78), porc, [0, 1.75, -0.78]);
  add(root, cyl(0.24, 0.24, 0.12, 18), brass, [0, 1.38, -0.4], [Math.PI / 2, 0, 0]);
  add(root, cyl(0.18, 0.18, 0.13, 18), porc, [0, 1.38, -0.39], [Math.PI / 2, 0, 0]);
  const needle = grp(root, [0, 1.38, -0.31]);
  add(needle, box(0.035, 0.16, 0.02), rub, [0, 0.06, 0]);

  // Side hydraulic pipes + red shutoff valve + flush lever
  for (const s of [-1, 1]) {
    add(root, cyl(0.09, 0.09, 1.55, 12), pipeM, [s * 0.98, 0.82, -0.45]);
    add(root, cyl(0.11, 0.11, 0.55, 12), brass, [s * 0.98, 1.52, -0.15], [Math.PI / 2, 0, 0]);
  }
  const wheel = grp(root, [-1.14, 0.92, -0.45], [0, 0, Math.PI / 2]);
  add(wheel, tor(0.24, 0.045, 8, 16), rub, [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(wheel, box(0.44, 0.04, 0.05), rub);

  const lever = grp(root, [0.74, 1.52, -0.58]);
  add(lever, cyl(0.04, 0.04, 0.42, 10), chrome, [0.18, 0, 0], [0, 0, Math.PI / 2]);
  add(lever, box(0.09, 0.09, 0.34), chrome, [0.36, 0, 0.14]);

  // Overhead gantry collar
  add(root, tor(0.28, 0.065, 8, 18), brass, [0, 1.82, 0.22], [Math.PI / 2, 0, 0]);
  add(root, box(1.96, 0.12, 0.22), pipeM, [0, 1.82, -0.15]);

  // Plunger piston assembly
  const piston = grp(root, [0, 1.1, 0.22]);
  add(piston, cyl(0.085, 0.085, 1.28, 14), wood, [0, 0.95, 0]);
  add(piston, sph(0.11, 10, 8), brass, [0, 1.6, 0]);
  add(piston, cyl(0.16, 0.16, 0.22, 14), chrome, [0, 0.35, 0]);

  const bell = grp(piston, [0, 0.24, 0]);
  const cupPts = [
    new T.Vector2(0.0, 0.22),
    new T.Vector2(0.24, 0.2),
    new T.Vector2(0.56, -0.02),
    new T.Vector2(0.68, -0.34),
    new T.Vector2(0.58, -0.36),
    new T.Vector2(0.45, -0.08),
  ];
  add(bell, new T.LatheGeometry(cupPts, 24), rub);
  add(bell, tor(0.64, 0.065, 8, 22), rub, [0, -0.32, 0], [Math.PI / 2, 0, 0]);

  const splashes = [];
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.4;
    splashes.push(add(root, sph(0.11, 8, 6), water, [Math.cos(a) * 0.72, 0.88, 0.22 + Math.sin(a) * 0.72]));
  }

  return {
    root,
    tick(time, active) {
      const t = clampT(time);
      const wave = active ? Math.pow(0.5 - 0.5 * Math.cos(t * 9.5), 1.7) : 0.45 + Math.sin(t * 2.2) * 0.18;
      piston.position.y = 0.88 + wave * 0.46;
      const sq = active ? (1 - wave) * 0.24 : 0;
      bell.scale.set(1 + sq, 1 - sq * 0.85, 1 + sq);
      needle.rotation.z = active ? -1.4 + Math.sin(t * 19) * 1.2 : -0.4 + Math.sin(t * 2) * 0.25;
      wheel.rotation.x = t * (active ? 7 : 0.8);
      lever.rotation.x = active ? Math.max(0, Math.sin(t * 9.5)) * 0.75 : 0.1;
      for (let k = 0; k < splashes.length; k++) {
        const sp = active ? 1 - wave : 0;
        const a = (k / 4) * Math.PI * 2 + 0.4 + t * (active ? 1.5 : 0);
        splashes[k].position.set(
          Math.cos(a) * (0.65 + sp * 0.42),
          0.76 + sp * 0.55,
          0.22 + Math.sin(a) * (0.65 + sp * 0.42),
        );
        splashes[k].scale.setScalar(active ? 0.4 + sp * 1.15 : 0.01);
      }
    },
  };
}

// 2: Windup denture jaws with teeth
function buildDenture() {
  const root = new T.Group();
  const gum = mat(0xff5c8a, 0.32, 0.08);
  const tooth = mat(0xfdfaf0, 0.22, 0.05);
  const brass = mat(0xeab308, 0.28, 0.82);
  const steel = mat(0x64748b, 0.35, 0.75);
  const dark = mat(0x272c36, 0.6, 0.4);

  pad(root, 1.15, 0.18, 0x2a303c, 0xff5c8a, 18);

  const body = grp(root, [0, 0.2, 0]);
  // Clockwork gearbox core
  add(body, box(1.18, 0.52, 0.92), dark, [0, 0.42, -0.32]);
  const gearL = add(body, cyl(0.32, 0.32, 0.1, 12), brass, [-0.66, 0.44, -0.32], [0, 0, Math.PI / 2]);
  const gearR = add(body, cyl(0.32, 0.32, 0.1, 12), steel, [0.66, 0.44, -0.32], [0, 0, Math.PI / 2]);

  // Windup butterfly key protruding +X
  const key = grp(body, [0.64, 0.46, -0.32]);
  add(key, cyl(0.065, 0.065, 0.56, 10), brass, [0.28, 0, 0], [0, 0, Math.PI / 2]);
  add(key, tor(0.24, 0.055, 8, 16), brass, [0.58, 0.2, 0], [0, Math.PI / 2, 0]);
  add(key, tor(0.24, 0.055, 8, 16), brass, [0.58, -0.2, 0], [0, Math.PI / 2, 0]);

  const lower = grp(body, [0, 0.48, -0.45]);
  add(lower, tor(0.84, 0.24, 12, 22, Math.PI), gum, [0, 0, 0.35], [Math.PI / 2, 0, 0]);
  add(lower, cyl(0.82, 0.78, 0.24, 18), gum, [0, -0.05, 0.55], [0, 0, 0], [1, 1, 0.65]);
  const tGeo = box(0.22, 0.34, 0.17);
  for (let k = 0; k < 7; k++) {
    const a = 0.14 * Math.PI + (k / 6) * 0.72 * Math.PI;
    add(lower, tGeo, tooth, [Math.cos(a) * 0.84, 0.26, 0.35 + Math.sin(a) * 0.84], [0, Math.PI / 2 - a, 0]);
  }

  const upper = grp(body, [0, 0.96, -0.45]);
  add(upper, tor(0.88, 0.26, 12, 22, Math.PI), gum, [0, 0.12, 0.35], [Math.PI / 2, 0, 0]);
  add(upper, cyl(0.84, 0.88, 0.26, 18), gum, [0, 0.22, 0.55], [0, 0, 0], [1, 1, 0.65]);
  add(upper, cyl(0.11, 0.11, 1.56, 12), steel, [0, 0, 0], [0, 0, Math.PI / 2]);
  for (let k = 0; k < 7; k++) {
    const a = 0.14 * Math.PI + (k / 6) * 0.72 * Math.PI;
    add(upper, tGeo, tooth, [Math.cos(a) * 0.86, -0.14, 0.35 + Math.sin(a) * 0.86], [0, Math.PI / 2 - a, 0]);
  }

  return {
    root,
    tick(time, active) {
      const t = clampT(time);
      const chomp = active ? Math.abs(Math.sin(t * 11.5)) : 0.2 + Math.sin(t * 2.4) * 0.1;
      upper.rotation.x = -0.06 - chomp * 0.78;
      lower.rotation.x = 0.03 + chomp * 0.14;
      key.rotation.x = -t * (active ? 12 : 1.6);
      gearL.rotation.x = t * (active ? 9 : 1.2);
      gearR.rotation.x = -t * (active ? 9 : 1.2);
      body.position.y = 0.2 + (active ? Math.abs(Math.sin(t * 11.5)) * 0.28 : 0);
      body.rotation.z = active ? Math.sin(t * 23) * 0.09 : 0;
      body.rotation.y = active ? Math.sin(t * 5.5) * 0.22 : Math.sin(t * 1.4) * 0.06;
    },
  };
}

// 3: Roaring dinosaur head on spring
function buildDino() {
  const root = new T.Group();
  const green = mat(0x2a9d4f, 0.5, 0.08, 0, 0, true);
  const darkG = mat(0x1b6b35, 0.55, 0.1, 0, 0, true);
  const belly = mat(0xe9c46a, 0.55, 0.05);
  const steel = mat(0x94a3b8, 0.28, 0.82);
  const red = mat(0xd62828, 0.4, 0.05);
  const eyeM = mat(0xffe600, 0.2, 0.1, 0xffb703, 0.9);
  const black = mat(0x111318, 0.3, 0.2);
  const ivory = mat(0xfefae0, 0.25, 0.05);

  pad(root, 1.15, 0.24, 0x2b313c, 0xf59e0b, 16);

  // Coiled spring
  const spring = grp(root, [0, 0.24, -0.1]);
  const hPts = [];
  for (let i = 0; i <= 48; i++) {
    const u = i / 48;
    const a = u * Math.PI * 2 * 4.5;
    hPts.push(new T.Vector3(Math.cos(a) * 0.42, u * 1.08, Math.sin(a) * 0.42));
  }
  add(spring, new T.TubeGeometry(new T.CatmullRomCurve3(hPts), 64, 0.075, 8, false), steel);
  add(spring, cyl(0.5, 0.55, 0.12, 16), mat(0x3a4150, 0.5, 0.6), [0, 0.06, 0]);
  add(spring, cyl(0.46, 0.46, 0.12, 16), mat(0x3a4150, 0.5, 0.6), [0, 1.08, 0]);

  const head = grp(root, [0, 1.48, -0.05]);
  // Cranium + snout facing +Z
  add(head, box(1.16, 0.86, 1.15), green, [0, 0.28, 0]);
  add(head, box(0.92, 0.58, 1.05), green, [0, 0.18, 0.88]);
  add(head, box(0.76, 0.22, 0.72), darkG, [0, 0.58, 0.62]);
  for (const s of [-1, 1]) {
    add(head, box(0.32, 0.22, 0.58), darkG, [s * 0.48, 0.64, 0.16], [0, 0, s * -0.18]);
    add(head, sph(0.16, 12, 10), eyeM, [s * 0.55, 0.44, 0.28]);
    add(head, box(0.06, 0.2, 0.06), black, [s * 0.66, 0.44, 0.34]);
    add(head, cyl(0.07, 0.09, 0.12, 10), black, [s * 0.28, 0.34, 1.38], [Math.PI / 2, 0, 0]);
  }
  for (let k = 0; k < 3; k++) {
    add(head, con(0.16, 0.42, 6), belly, [0, 0.86 - k * 0.06, -0.35 + k * 0.34], [-0.25, 0, 0]);
  }
  const fangG = con(0.085, 0.28, 6);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      add(head, fangG, ivory, [s * 0.36, -0.18, 0.55 + k * 0.36], [Math.PI, 0, 0]);
    }
  }

  // Articulated roaring lower jaw
  const jaw = grp(head, [0, -0.12, 0.08]);
  add(jaw, box(0.84, 0.28, 1.32), green, [0, -0.12, 0.62]);
  add(jaw, box(0.66, 0.14, 1.15), belly, [0, -0.26, 0.58]);
  add(jaw, box(0.52, 0.12, 0.92), red, [0, 0.04, 0.55]);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      add(jaw, con(0.075, 0.24, 6), ivory, [s * 0.3, 0.12, 0.72 + k * 0.38]);
    }
  }

  return {
    root,
    tick(time, active) {
      const t = clampT(time);
      const boing = active ? Math.sin(t * 11) : Math.sin(t * 2.2) * 0.22;
      spring.scale.y = 1 + boing * (active ? 0.24 : 0.05);
      spring.rotation.x = active ? Math.sin(t * 11 - 0.5) * 0.12 : 0;
      head.position.y = 1.48 + boing * (active ? 0.26 : 0.06);
      head.rotation.x = active ? -0.16 + Math.sin(t * 11 - 0.5) * 0.28 : Math.sin(t * 2.2) * 0.06;
      head.rotation.y = active ? Math.sin(t * 5.5) * 0.26 : Math.sin(t * 1.2) * 0.1;
      jaw.rotation.x = active ? 0.44 + Math.sin(t * 18) * 0.26 : 0.12 + Math.sin(t * 2.2) * 0.07;
    },
  };
}

// 4: Industrial cheese grater twin crushers
function buildGrater() {
  const root = new T.Group();
  const steel = mat(0xcbd5e1, 0.22, 0.88);
  const darkS = mat(0x334155, 0.45, 0.7);
  const yel = mat(0xffb703, 0.4, 0.25);
  const red = mat(0xd62828, 0.4, 0.3);
  const chz = mat(0xffd166, 0.55, 0.05);

  // Heavy industrial base + front +Z chute
  add(root, box(2.9, 0.28, 2.3), darkS, [0, 0.14, 0]);
  add(root, box(1.3, 0.12, 0.95), yel, [0, 0.34, 1.05], [0.24, 0, 0]);
  add(root, box(2.95, 0.14, 0.16), yel, [0, 0.32, 1.12]);
  for (const s of [-1, 1]) {
    add(root, box(0.28, 2.35, 1.55), darkS, [s * 1.35, 1.38, -0.1]);
    add(root, cyl(0.32, 0.32, 0.34, 14), red, [s * 1.52, 1.45, -0.1], [0, 0, Math.PI / 2]);
  }
  // Iconic stainless grater top arch handle
  add(root, box(2.95, 0.22, 1.6), darkS, [0, 2.52, -0.1]);
  add(root, tor(0.55, 0.1, 10, 20, Math.PI), steel, [0, 2.58, -0.1]);

  // Twin counter-rotating shredder rollers
  const rollL = grp(root, [-0.32, 1.25, 0.05]);
  const rollR = grp(root, [0.32, 1.25, 0.05]);
  const rGeo = cyl(0.24, 0.24, 1.75, 10);
  add(rollL, rGeo, steel);
  add(rollR, rGeo, steel);
  add(rollL, cyl(0.3, 0.3, 0.16, 8), yel, [0, 0.92, 0]);
  add(rollR, cyl(0.3, 0.3, 0.16, 8), yel, [0, 0.92, 0]);

  // Twin sliding cheese-grater jaw plates studded with shredder teeth
  const makeCrusher = (side) => {
    const g = grp(root, [side * 0.92, 1.4, 0.02]);
    add(g, box(0.24, 1.82, 1.34), steel, [0, 0, 0], [0, 0, side * 0.08]);
    add(g, box(0.14, 1.65, 0.18), yel, [side * 0.14, 0, 0.62]);
    const tG = con(0.085, 0.22, 4);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        add(g, tG, darkS, [-side * 0.18, -0.5 + r * 0.5, -0.28 + c * 0.56], [0, 0, (side * Math.PI) / 2]);
      }
    }
    return g;
  };
  const crushL = makeCrusher(-1);
  const crushR = makeCrusher(1);

  // Shredded cheese chunks bouncing on front chute
  const chzA = add(root, box(0.34, 0.28, 0.32), chz, [-0.18, 0.46, 0.98], [0.2, 0.4, 0.1]);
  const chzB = add(root, box(0.26, 0.24, 0.26), chz, [0.24, 0.44, 1.12], [0.1, -0.5, 0.2]);

  return {
    root,
    tick(time, active) {
      const t = clampT(time);
      const c = active ? Math.pow(0.5 + 0.5 * Math.sin(t * 9.5), 1.5) : 0.15 + Math.sin(t * 2) * 0.08;
      crushL.position.x = -0.96 + c * 0.38;
      crushR.position.x = 0.96 - c * 0.38;
      crushL.rotation.z = -c * 0.09;
      crushR.rotation.z = c * 0.09;
      rollL.rotation.y = t * (active ? 12 : 1.6);
      rollR.rotation.y = -t * (active ? 12 : 1.6);
      chzA.position.y = 0.44 + (active ? Math.abs(Math.sin(t * 14)) * 0.25 : 0);
      chzB.position.y = 0.42 + (active ? Math.abs(Math.cos(t * 14)) * 0.22 : 0);
      chzA.rotation.y = t * (active ? 5 : 0.3);
    },
  };
}

// 5: Red rubber tire catapult
function buildCatapult() {
  const root = new T.Group();
  const wood = mat(0x8d5524, 0.72, 0.06);
  const steel = mat(0x475569, 0.42, 0.75);
  const red = mat(0xd90429, 0.46, 0.1);
  const yel = mat(0xffb703, 0.38, 0.3);
  const rim = mat(0xe2e8f0, 0.24, 0.85);
  const dark = mat(0x1f242d, 0.7, 0.2);

  // Chassis rails + crossbeams + 4 industrial wheels touching y=0
  for (const s of [-1, 1]) {
    add(root, box(0.24, 0.26, 2.55), wood, [s * 0.84, 0.44, 0]);
    add(root, box(0.22, 1.32, 0.24), wood, [s * 0.84, 1.14, 0.42], [0.16, 0, 0]);
    for (const z of [-0.92, 0.92]) {
      add(root, cyl(0.36, 0.36, 0.24, 16), dark, [s * 1.12, 0.36, z], [0, 0, Math.PI / 2]);
      add(root, cyl(0.16, 0.16, 0.26, 12), yel, [s * 1.12, 0.36, z], [0, 0, Math.PI / 2]);
    }
  }
  add(root, box(1.9, 0.22, 0.34), wood, [0, 0.44, 1.05]);
  add(root, box(1.9, 0.22, 0.34), wood, [0, 0.44, -1.05]);
  add(root, box(1.92, 0.24, 0.28), yel, [0, 1.72, 0.52]);
  add(root, cyl(0.14, 0.14, 1.96, 14), steel, [0, 0.62, 0.24], [0, 0, Math.PI / 2]);

  // Throwing arm pivot
  const arm = grp(root, [0, 0.62, 0.24], [-0.72, 0, 0]);
  add(arm, box(0.28, 1.92, 0.2), steel, [0, 0.82, 0]);
  add(arm, box(0.76, 0.36, 0.48), dark, [0, -0.18, 0.25]);
  add(arm, box(0.95, 0.16, 0.88), yel, [0, 1.76, -0.12]);
  add(arm, box(0.95, 0.38, 0.14), yel, [0, 1.92, -0.52]);

  // Giant red rubber tire payload in sling
  const tire = grp(arm, [0, 2.22, -0.05]);
  add(tire, tor(0.42, 0.22, 12, 22), red, [0, 0, 0], [0, Math.PI / 2, 0]);
  add(tire, cyl(0.26, 0.26, 0.28, 14), rim, [0, 0, 0], [0, 0, Math.PI / 2]);
  const lugG = box(0.38, 0.12, 0.14);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    add(tire, lugG, red, [0, Math.cos(a) * 0.62, Math.sin(a) * 0.62], [a, 0, 0]);
  }

  return {
    root,
    tick(time, active) {
      const t = clampT(time);
      if (active) {
        const cyc = (t * 1.75) % 1;
        let ang;
        if (cyc < 0.68) {
          const u = cyc / 0.68;
          ang = 0.22 - u * 1.24;
        } else if (cyc < 0.82) {
          const u = (cyc - 0.68) / 0.14;
          ang = -1.02 + Math.pow(u, 0.55) * 1.46;
        } else {
          const u = (cyc - 0.82) / 0.18;
          ang = 0.44 - Math.sin(u * Math.PI * 2) * 0.22 * (1 - u);
        }
        arm.rotation.x = ang;
        const hop = cyc >= 0.72 && cyc < 0.94 ? Math.sin(((cyc - 0.72) / 0.22) * Math.PI) * 0.36 : 0;
        tire.position.set(0, 2.22 + hop, -0.05 + hop * 0.4);
        tire.rotation.x = t * 10;
      } else {
        arm.rotation.x = -0.68 + Math.sin(t * 2) * 0.08;
        tire.position.set(0, 2.22, -0.05);
        tire.rotation.x = Math.sin(t * 2) * 0.2;
      }
    },
  };
}

// 6: Tentacled kraken
function buildKraken() {
  const root = new T.Group();
  const purp = mat(0x7b2cbf, 0.36, 0.12);
  const darkP = mat(0x4a148c, 0.42, 0.18);
  const suck = mat(0xf472b6, 0.45, 0.05);
  const eyeM = mat(0xa3e635, 0.18, 0.1, 0x84cc16, 1.1);
  const beakM = mat(0x1e1b24, 0.3, 0.4);

  pad(root, 1.28, 0.2, 0x1e293b, 0x38bdf8, 12);

  const head = grp(root, [0, 1.38, 0]);
  add(head, sph(0.76, 16, 12), purp, [0, 0.36, -0.08], [0, 0, 0], [0.95, 1.28, 1.05]);
  add(head, sph(0.62, 14, 10), darkP, [0, -0.22, 0.06], [0, 0, 0], [1.05, 0.72, 1.05]);
  for (const s of [-1, 1]) {
    add(head, con(0.28, 0.72, 8), purp, [s * 0.68, 0.84, -0.18], [-0.25, 0, s * -0.78]);
    add(head, sph(0.18, 12, 10), eyeM, [s * 0.36, -0.02, 0.58]);
    add(head, box(0.07, 0.22, 0.06), beakM, [s * 0.36, -0.02, 0.74]);
    add(head, box(0.36, 0.11, 0.24), darkP, [s * 0.35, 0.16, 0.62], [0.1, 0, s * -0.34]);
  }
  add(head, con(0.24, 0.42, 8), beakM, [0, -0.38, 0.62], [Math.PI * 0.65, 0, 0]);

  const limbs = [];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
    const base = grp(root, [Math.cos(a) * 0.52, 0.56, Math.sin(a) * 0.52], [0, -a + Math.PI / 2, 0]);
    add(base, cyl(0.16, 0.24, 0.92, 10), purp, [0, 0.36, 0.22], [0.55, 0, 0]);
    add(base, sph(0.1, 8, 6), suck, [0, 0.36, 0.38]);
    const tip = grp(base, [0, 0.74, 0.48]);
    add(tip, con(0.16, 0.88, 10), darkP, [0, 0.38, 0.12], [0.35, 0, 0]);
    add(tip, sph(0.08, 8, 6), suck, [0, 0.26, 0.22]);
    limbs.push({ base, tip, a, k });
  }

  return {
    root,
    tick(time, active) {
      const t = clampT(time);
      const spd = active ? 7.2 : 1.7;
      head.position.y = 1.38 + Math.sin(t * spd * 0.8) * (active ? 0.18 : 0.05);
      head.rotation.y = Math.sin(t * (active ? 3.2 : 0.9)) * (active ? 0.28 : 0.08);
      head.rotation.x = active ? 0.12 + Math.sin(t * spd) * 0.1 : 0;
      for (const l of limbs) {
        const ph = t * spd + l.k * 1.05;
        l.base.rotation.x = (active ? 0.35 : 0.22) + Math.sin(ph) * (active ? 0.48 : 0.12);
        l.base.rotation.z = Math.cos(ph * 0.8) * (active ? 0.28 : 0.08);
        l.tip.rotation.x = 0.25 + Math.sin(ph - 0.9) * (active ? 0.72 : 0.2);
      }
    },
  };
}

// 7: Volcanic stone angry face
function buildVolcano() {
  const root = new T.Group();
  const stone = mat(0x3b383d, 0.88, 0.1, 0, 0, true);
  const darkSt = mat(0x232026, 0.92, 0.12, 0, 0, true);
  const lava = mat(0xff5400, 0.25, 0, 0xff4500, 2.0, false, true);
  const glow = mat(0xffd000, 0.2, 0, 0xffaa00, 2.4, false, true);

  add(root, cyl(1.22, 1.46, 0.32, 10), darkSt, [0, 0.16, 0]);
  add(root, tor(1.16, 0.09, 8, 16), lava, [0, 0.31, 0], [Math.PI / 2, 0, 0]);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.5;
    add(root, con(0.24, 0.62, 5), stone, [Math.cos(a) * 1.18, 0.36, Math.sin(a) * 1.18], [0, a, 0.25]);
  }

  const face = grp(root, [0, 1.32, 0]);
  add(face, cyl(0.86, 1.08, 1.72, 7), stone, [0, 0.12, 0]);
  add(face, cyl(0.68, 0.78, 1.56, 7), lava, [0, 0.12, 0.04]);
  // Faceted cheek plates + carved nose
  add(face, box(0.34, 0.78, 0.58), darkSt, [-0.66, 0.05, 0.65], [0, -0.25, 0]);
  add(face, box(0.34, 0.78, 0.58), darkSt, [0.66, 0.05, 0.65], [0, 0.25, 0]);
  add(face, con(0.24, 0.56, 4), stone, [0, 0.06, 0.92], [0.22, Math.PI / 4, 0]);
  // Volcano crater crown peaks
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.3;
    add(face, con(0.34, 0.58, 5), darkSt, [Math.cos(a) * 0.58, 1.06, Math.sin(a) * 0.58], [0, a, 0]);
  }

  const browL = grp(face, [-0.42, 0.56, 0.88]);
  add(browL, box(0.56, 0.22, 0.34), darkSt, [0, 0, 0], [0, 0, -0.32]);
  const browR = grp(face, [0.42, 0.56, 0.88]);
  add(browR, box(0.56, 0.22, 0.34), darkSt, [0, 0, 0], [0, 0, 0.32]);
  add(face, sph(0.17, 10, 8), glow, [-0.38, 0.32, 0.84]);
  add(face, sph(0.17, 10, 8), glow, [0.38, 0.32, 0.84]);

  // Hinged stone jaw + magma fangs
  const jaw = grp(face, [0, -0.44, 0.18]);
  add(jaw, box(1.24, 0.4, 0.88), darkSt, [0, -0.18, 0.46]);
  add(jaw, box(0.86, 0.14, 0.66), lava, [0, 0.02, 0.44]);
  for (let k = 0; k < 4; k++) {
    add(jaw, con(0.1, 0.26, 4), glow, [-0.36 + k * 0.24, 0.12, 0.78]);
  }

  // Erupting magma boulders
  const embers = [];
  for (let k = 0; k < 4; k++) {
    embers.push(add(root, new T.DodecahedronGeometry(0.19, 0), k % 2 ? glow : lava, [0, 2.25, 0]));
  }

  return {
    root,
    tick(time, active) {
      const t = clampT(time);
      face.position.y = 1.32 + (active ? Math.sin(t * 32) * 0.045 : Math.sin(t * 2) * 0.025);
      face.rotation.z = active ? Math.sin(t * 24) * 0.035 : 0;
      jaw.rotation.x = active ? 0.36 + Math.abs(Math.sin(t * 10)) * 0.36 : 0.08 + Math.sin(t * 2) * 0.04;
      const b = active ? Math.sin(t * 10) * 0.16 : 0;
      browL.rotation.z = -b;
      browR.rotation.z = b;
      lava.emissiveIntensity = active ? 2.4 + Math.sin(t * 18) * 0.6 : 1.0;
      glow.emissiveIntensity = active ? 2.8 : 1.2;
      for (let k = 0; k < embers.length; k++) {
        const p = (t * (active ? 2.1 : 0.5) + k * 0.25) % 1;
        const a = k * 1.6 + t * 1.4;
        const spread = active ? p * 0.72 : p * 0.18;
        embers[k].position.set(
          Math.cos(a) * spread,
          2.18 + Math.sin(p * Math.PI) * (active ? 0.68 : 0.18),
          Math.sin(a) * spread,
        );
        embers[k].rotation.set(t * 4 + k, t * 3, 0);
        embers[k].scale.setScalar(active ? 1.15 - p * 0.55 : 0.45);
      }
    },
  };
}

// 8: Boxing burger with fists
function buildBurger() {
  const root = new T.Group();
  const bun = mat(0xe09f3e, 0.58, 0.04);
  const patty = mat(0x582f0e, 0.78, 0.05);
  const chz = mat(0xffc300, 0.4, 0.05);
  const letM = mat(0x52b788, 0.55, 0.04, 0, 0, true);
  const tom = mat(0xe63946, 0.35, 0.06);
  const glove = mat(0xd00000, 0.28, 0.18);
  const white = mat(0xf8fafc, 0.4, 0.05);
  const black = mat(0x14171f, 0.3, 0.15);

  pad(root, 1.18, 0.2, 0x1d3557, 0xe63946, 20);

  const body = grp(root, [0, 0.24, 0]);
  add(body, cyl(0.92, 0.86, 0.34, 20), bun, [0, 0.17, 0]);
  add(body, tor(0.86, 0.14, 7, 14), letM, [0, 0.42, 0], [Math.PI / 2, 0, 0]);
  add(body, cyl(0.94, 0.94, 0.32, 20), patty, [0, 0.64, 0]);
  add(body, box(1.56, 0.1, 1.56), chz, [0, 0.84, 0], [0, Math.PI / 4, 0]);
  add(body, cyl(0.82, 0.82, 0.14, 18), tom, [0, 0.96, 0]);

  const topBun = grp(body, [0, 1.04, 0]);
  add(topBun, sph(0.94, 18, 12), bun, [0, 0.06, 0], [0, 0, 0], [1, 0.68, 1]);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.2;
    add(
      topBun,
      sph(0.065, 6, 6),
      white,
      [Math.cos(a) * 0.48, 0.56, Math.sin(a) * 0.48],
      [0, a, 0],
      [1.6, 0.6, 0.8],
    );
  }
  for (const s of [-1, 1]) {
    add(topBun, sph(0.14, 10, 8), white, [s * 0.32, 0.28, 0.82]);
    add(topBun, sph(0.075, 8, 6), black, [s * 0.32, 0.28, 0.93]);
    add(topBun, box(0.32, 0.09, 0.12), black, [s * 0.3, 0.44, 0.84], [0, 0, s * -0.32]);
  }

  const makeArm = (side) => {
    const a = grp(body, [side * 0.96, 0.72, 0.18]);
    add(a, cyl(0.12, 0.12, 0.58, 10), bun, [side * 0.12, 0, 0.26], [Math.PI / 2, 0, side * -0.22]);
    const f = grp(a, [side * 0.22, 0.02, 0.64]);
    add(f, cyl(0.18, 0.18, 0.2, 12), white, [0, 0, -0.14], [Math.PI / 2, 0, 0]);
    add(f, sph(0.34, 14, 10), glove, [0, 0.02, 0.14], [0, 0, 0], [0.95, 0.9, 1.15]);
    add(f, sph(0.14, 10, 8), glove, [-side * 0.26, 0.08, 0.18]);
    return { a, f };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  return {
    root,
    tick(time, active) {
      const t = clampT(time);
      const bob = active ? Math.abs(Math.sin(t * 12)) : Math.abs(Math.sin(t * 2.4)) * 0.2;
      body.position.y = 0.24 + bob * 0.22;
      body.rotation.y = Math.sin(t * (active ? 6.5 : 1.6)) * (active ? 0.32 : 0.1);
      body.rotation.z = Math.sin(t * (active ? 6.5 : 1.6)) * (active ? 0.09 : 0.03);
      topBun.position.y = 1.04 + (active ? Math.abs(Math.sin(t * 12 + 0.5)) * 0.14 : 0);
      const pL = active ? Math.pow(Math.max(0, Math.sin(t * 11)), 1.6) : 0.08;
      const pR = active ? Math.pow(Math.max(0, -Math.sin(t * 11)), 1.6) : 0.08;
      armL.a.position.z = 0.18 + pL * 0.72;
      armR.a.position.z = 0.18 + pR * 0.72;
      armL.a.rotation.y = pL * 0.34;
      armR.a.rotation.y = -pR * 0.34;
      armL.f.rotation.z = pL * 0.6;
      armR.f.rotation.z = -pR * 0.6;
    },
  };
}

// 9: Satellite with orbiting plasma
function buildSatellite() {
  const root = new T.Group();
  const gold = mat(0xf4b400, 0.26, 0.88, 0, 0, true);
  const silver = mat(0xcbd5e1, 0.24, 0.85);
  const panel = mat(0x1d4ed8, 0.28, 0.65);
  const dark = mat(0x1e293b, 0.5, 0.6);
  const cyan = mat(0x22d3ee, 0.15, 0.1, 0x06b6d4, 2.2, false, true);
  const mag = mat(0xf43f5e, 0.15, 0.1, 0xe11d48, 2.2, false, true);

  // Magnetic launch tripod base
  add(root, cyl(0.95, 1.15, 0.2, 6), dark, [0, 0.1, 0]);
  add(root, cyl(0.14, 0.22, 0.92, 10), silver, [0, 0.56, 0]);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + Math.PI / 6;
    add(
      root,
      box(0.16, 0.85, 0.16),
      dark,
      [Math.cos(a) * 0.55, 0.45, Math.sin(a) * 0.55],
      [Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45],
    );
  }

  const core = grp(root, [0, 1.56, 0]);
  add(core, cyl(0.48, 0.48, 0.88, 8), gold, [0, 0, 0], [Math.PI / 2, 0, 0]);
  // Front parabolic dish facing +Z
  const dishPts = [
    new T.Vector2(0.0, 0.0),
    new T.Vector2(0.28, 0.06),
    new T.Vector2(0.54, 0.22),
    new T.Vector2(0.62, 0.34),
  ];
  add(core, new T.LatheGeometry(dishPts, 20), silver, [0, 0, 0.44], [Math.PI / 2, 0, 0]);
  add(core, cyl(0.04, 0.08, 0.58, 10), dark, [0, 0, 0.72], [Math.PI / 2, 0, 0]);
  add(core, sph(0.15, 12, 10), cyan, [0, 0, 1.02]);
  add(core, con(0.28, 0.38, 12), dark, [0, 0, -0.58], [-Math.PI / 2, 0, 0]);

  const makeWing = (side) => {
    const w = grp(core, [side * 0.48, 0, 0]);
    add(w, cyl(0.055, 0.055, 0.38, 8), silver, [side * 0.18, 0, 0], [0, 0, Math.PI / 2]);
    add(w, box(0.88, 0.68, 0.06), dark, [side * 0.76, 0, 0]);
    add(w, box(0.78, 0.26, 0.08), panel, [side * 0.76, 0.16, 0]);
    add(w, box(0.78, 0.26, 0.08), panel, [side * 0.76, -0.16, 0]);
    return w;
  };
  const wingL = makeWing(-1);
  const wingR = makeWing(1);

  // Orbiting plasma field
  const orbit = grp(root, [0, 1.56, 0], [0.38, 0, 0.22]);
  add(orbit, tor(1.16, 0.032, 8, 36), cyan, [0, 0, 0], [Math.PI / 2, 0, 0]);
  const orbs = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const og = grp(orbit, [Math.cos(a) * 1.16, 0, Math.sin(a) * 1.16]);
    const pm = k % 2 ? mag : cyan;
    add(og, sph(0.18, 12, 10), pm);
    add(og, tor(0.27, 0.035, 8, 16), k % 2 ? cyan : mag, [0, 0, 0], [Math.PI / 3, a, 0]);
    orbs.push(og);
  }

  return {
    root,
    tick(time, active) {
      const t = clampT(time);
      orbit.rotation.y = t * (active ? 7.8 : 1.5);
      orbit.rotation.x = 0.36 + Math.sin(t * (active ? 4.2 : 1.1)) * (active ? 0.34 : 0.1);
      core.rotation.y = Math.sin(t * (active ? 3.8 : 1.0)) * (active ? 0.36 : 0.1);
      core.position.y = 1.56 + Math.sin(t * (active ? 6 : 1.8)) * (active ? 0.1 : 0.04);
      wingL.rotation.x = Math.sin(t * (active ? 6.5 : 1.4)) * (active ? 0.45 : 0.1);
      wingR.rotation.x = -wingL.rotation.x;
      cyan.emissiveIntensity = active ? 2.5 + Math.sin(t * 22) * 0.6 : 1.1;
      mag.emissiveIntensity = active ? 2.5 + Math.cos(t * 22) * 0.6 : 1.1;
      for (let k = 0; k < orbs.length; k++) {
        orbs[k].rotation.y = t * (active ? 9 : 2) + k;
        orbs[k].scale.setScalar(active ? 1.05 + Math.sin(t * 18 + k * 2.1) * 0.25 : 0.8);
      }
    },
  };
}

// 10: Angry duck with flapping wings
function buildDuck() {
  const root = new T.Group();
  const yel = mat(0xffd60a, 0.36, 0.08);
  const org = mat(0xff6d00, 0.4, 0.08);
  const white = mat(0xf8fafc, 0.3, 0.05);
  const black = mat(0x111318, 0.25, 0.15);
  const red = mat(0xe63946, 0.3, 0.1, 0xd00000, 0.4);
  const pond = mat(0x0ea5e9, 0.2, 0.12);

  pad(root, 1.15, 0.18, 0x263242, 0x38bdf8, 18);
  add(root, cyl(1.02, 1.02, 0.05, 18), pond, [0, 0.19, 0]);
  for (const s of [-1, 1]) {
    add(root, box(0.38, 0.1, 0.56), org, [s * 0.38, 0.25, 0.2], [0, s * -0.18, 0]);
  }

  const body = grp(root, [0, 0.88, 0]);
  add(body, sph(0.76, 16, 12), yel, [0, 0, -0.05], [0, 0, 0], [1.02, 0.86, 1.24]);
  add(body, con(0.32, 0.55, 8), yel, [0, 0.32, -0.92], [-0.95, 0, 0]);
  add(body, tor(0.42, 0.08, 8, 16), red, [0, 0.54, 0.22], [Math.PI / 2, 0, 0]);

  const head = grp(body, [0, 0.86, 0.28]);
  add(head, sph(0.56, 16, 12), yel);
  add(head, con(0.16, 0.42, 6), yel, [0, 0.62, -0.06], [-0.3, 0, 0]);
  add(head, box(0.56, 0.16, 0.62), org, [0, -0.04, 0.64]);
  const lowerBill = grp(head, [0, -0.14, 0.38]);
  add(lowerBill, box(0.5, 0.12, 0.56), org, [0, -0.05, 0.24]);
  for (const s of [-1, 1]) {
    add(head, sph(0.14, 10, 8), white, [s * 0.26, 0.14, 0.44]);
    add(head, sph(0.075, 8, 6), red, [s * 0.26, 0.14, 0.54]);
    add(head, box(0.34, 0.09, 0.14), black, [s * 0.24, 0.3, 0.48], [0, 0, s * -0.38]);
  }

  const makeWing = (side) => {
    const w = grp(body, [side * 0.72, 0.14, -0.02]);
    add(w, box(0.56, 0.14, 0.66), yel, [side * 0.28, 0, 0]);
    add(w, box(0.44, 0.11, 0.52), yel, [side * 0.62, 0.04, -0.08], [0, side * 0.22, side * 0.12]);
    add(w, box(0.34, 0.09, 0.36), org, [side * 0.78, 0.06, -0.18], [0, side * 0.35, side * 0.18]);
    return w;
  };
  const wingL = makeWing(-1);
  const wingR = makeWing(1);

  return {
    root,
    tick(time, active) {
      const t = clampT(time);
      const flap = Math.sin(t * (active ? 20 : 3.0));
      wingL.rotation.z = 0.24 + flap * (active ? 0.92 : 0.18);
      wingR.rotation.z = -0.24 - flap * (active ? 0.92 : 0.18);
      body.position.y = 0.88 + (active ? Math.abs(flap) * 0.26 : Math.sin(t * 3.0) * 0.04);
      body.rotation.x = active ? 0.16 + Math.sin(t * 10) * 0.12 : 0;
      head.rotation.z = active ? Math.sin(t * 13) * 0.16 : Math.sin(t * 1.8) * 0.06;
      lowerBill.rotation.x = active ? 0.14 + Math.abs(Math.sin(t * 16)) * 0.44 : 0.05;
    },
  };
}

// 11: Demonic flaming pipe organ
function buildOrgan() {
  const root = new T.Group();
  const obs = mat(0x1f1924, 0.58, 0.35);
  const crim = mat(0x880d1e, 0.42, 0.25);
  const brass = mat(0xd4a017, 0.28, 0.85);
  const ivory = mat(0xf8f4e6, 0.35, 0.05);
  const flameA = mat(0xff4500, 0.2, 0, 0xff3300, 2.2, false, true);
  const flameB = mat(0xffdd00, 0.15, 0, 0xffaa00, 2.5, false, true);

  // Gothic altar base + console facing +Z
  add(root, box(2.85, 0.28, 2.1), obs, [0, 0.14, 0]);
  add(root, box(2.45, 0.92, 1.38), crim, [0, 0.74, -0.14]);
  add(root, box(2.2, 0.18, 0.62), obs, [0, 0.96, 0.72]);
  // Keyboard bed + brass pedals
  const keys = grp(root, [0, 1.07, 0.78]);
  add(keys, box(1.96, 0.08, 0.44), ivory);
  for (let k = -3; k <= 3; k++) {
    if (k !== 0) add(keys, box(0.11, 0.1, 0.26), obs, [k * 0.25, 0.04, -0.06]);
  }
  add(root, box(1.25, 0.1, 0.42), brass, [0, 0.32, 0.82], [0.16, 0, 0]);

  // Horned side pilasters + central demonic crest
  for (const s of [-1, 1]) {
    add(root, box(0.32, 1.56, 0.42), obs, [s * 1.24, 1.02, 0.45]);
    add(root, con(0.16, 0.54, 6), brass, [s * 1.34, 1.98, 0.48], [0.22, 0, s * -0.42]);
  }
  const crest = grp(root, [0, 1.34, 0.56]);
  add(crest, new T.OctahedronGeometry(0.22, 0), crim);
  add(crest, sph(0.065, 8, 6), flameB, [-0.09, 0.04, 0.18]);
  add(crest, sph(0.065, 8, 6), flameB, [0.09, 0.04, 0.18]);

  // 7 cathedral brass organ pipes + leaping flames
  const heights = [0.95, 1.28, 1.58, 1.88, 1.58, 1.28, 0.95];
  const pipes = [];
  const flames = [];
  for (let k = 0; k < 7; k++) {
    const x = (k - 3) * 0.36;
    const h = heights[k];
    const z = -0.45 - Math.abs(k - 3) * 0.06;
    const pg = grp(root, [x, 0.62, z]);
    add(pg, cyl(0.13, 0.11, h, 12), brass, [0, h * 0.5, 0]);
    const fg = grp(pg, [0, h + 0.04, 0]);
    add(fg, con(0.15, 0.54, 7), flameA, [0, 0.26, 0]);
    add(fg, con(0.08, 0.34, 6), flameB, [0, 0.18, 0]);
    pipes.push({ pg, base: 0.62, k });
    flames.push({ fg, k });
  }

  return {
    root,
    tick(time, active) {
      const t = clampT(time);
      keys.rotation.x = active ? Math.sin(t * 24) * 0.05 : 0;
      crest.rotation.z = active ? Math.sin(t * 14) * 0.12 : 0;
      flameA.emissiveIntensity = active ? 2.5 + Math.sin(t * 26) * 0.5 : 0.7;
      flameB.emissiveIntensity = active ? 2.8 : 0.85;
      for (let k = 0; k < 7; k++) {
        const w = Math.pow(0.5 + 0.5 * Math.sin(t * (active ? 13 : 2.8) + k * 1.15), 2);
        const s = active ? 0.55 + w * 0.95 : 0.22 + w * 0.14;
        flames[k].fg.scale.set(0.75 + s * 0.35, s, 0.75 + s * 0.35);
        flames[k].fg.rotation.y = t * (active ? 9 : 2) + k;
        pipes[k].pg.position.y = pipes[k].base + (active ? w * 0.14 : 0);
      }
    },
  };
}

const BUILDERS = [
  buildJet,
  buildPlunger,
  buildDenture,
  buildDino,
  buildGrater,
  buildCatapult,
  buildKraken,
  buildVolcano,
  buildBurger,
  buildSatellite,
  buildDuck,
  buildOrgan,
];

export function hazardModel(i) {
  const idx = ((Math.floor(Number(i) || 0) % BUILDERS.length) + BUILDERS.length) % BUILDERS.length;
  return BUILDERS[idx]();
}
