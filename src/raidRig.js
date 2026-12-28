import * as T from 'three';

const GEO = new Map();
const MAT = new Map();
const TEX = new Map();
const PI = Math.PI;
const TAU = PI * 2;

const clamp = (v, a, b) => (Number.isFinite(v) ? (v < a ? a : v > b ? b : v) : a);
const c01 = (v) => clamp(v, 0, 1);

function geo(key, fn) {
  let g = GEO.get(key);
  if (!g) {
    g = fn();
    GEO.set(key, g);
  }
  return g;
}

const bx = (w, h, d) => geo(`b:${w},${h},${d}`, () => new T.BoxGeometry(w, h, d));
const sp = (r, ws = 12, hs = 10) => geo(`s:${r},${ws},${hs}`, () => new T.SphereGeometry(r, ws, hs));
const cy = (rt, rb, h, s = 12, oe = false) =>
  geo(`c:${rt},${rb},${h},${s},${oe ? 1 : 0}`, () => new T.CylinderGeometry(rt, rb, h, s, 1, oe));
const cn = (r, h, s = 10) => geo(`n:${r},${h},${s}`, () => new T.ConeGeometry(r, h, s));
const tr = (r, t, rs = 8, ts = 20, a = TAU) =>
  geo(`t:${r},${t},${rs},${ts},${a.toFixed(3)}`, () => new T.TorusGeometry(r, t, rs, ts, a));
const cp = (r, l, cs = 4, rs = 8) => geo(`p:${r},${l},${cs},${rs}`, () => new T.CapsuleGeometry(r, l, cs, rs));
const oc = (r, d = 0) => geo(`o:${r},${d}`, () => new T.OctahedronGeometry(r, d));
const ic = (r, d = 0) => geo(`i:${r},${d}`, () => new T.IcosahedronGeometry(r, d));
const rg = (ir, or, ts = 24) => geo(`r:${ir},${or},${ts}`, () => new T.RingGeometry(ir, or, ts));

function makeTex(id) {
  let tx = TEX.get(id);
  if (tx) return tx;
  const sz = 32;
  const data = new Uint8Array(sz * sz * 4);
  const put = (x, y, r, g, b, a = 255) => {
    const i = (y * sz + x) * 4;
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = a;
  };
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      if (id === 'stripe') {
        const w = ((x >> 2) & 1) === 0;
        put(x, y, w ? 245 : 22, w ? 245 : 24, w ? 250 : 30);
      } else if (id === 'plaid') {
        const ax = (x & 7) < 4;
        const ay = (y & 7) < 4;
        const c = ax && ay ? [70, 145, 225] : ax || ay ? [168, 208, 245] : [245, 248, 252];
        put(x, y, c[0], c[1], c[2]);
      } else if (id === 'knit') {
        const d = ((x + y) & 7) === 0 || ((x - y + 32) & 7) === 0;
        const b = ((x >> 2) + (y >> 2)) & 1;
        if (d) put(x, y, 238, 198, 102);
        else if (b) put(x, y, 152, 42, 76);
        else put(x, y, 212, 168, 188);
      } else if (id === 'calc') {
        const gx = x % 8 === 0 || y % 8 === 0;
        put(x, y, gx ? 24 : 58, gx ? 28 : 64, gx ? 34 : 74);
      } else if (id === 'bball') {
        const dimp = ((x * 5 + y * 7) & 3) === 0;
        put(x, y, dimp ? 204 : 238, dimp ? 84 : 108, dimp ? 20 : 28);
      } else if (id === 'pixel') {
        const gx = x % 4 === 0 || y % 4 === 0;
        const glow = ((x * 13 + y * 29) & 15) === 0;
        if (glow) put(x, y, 42, 235, 255);
        else if (gx) put(x, y, 46, 30, 96);
        else put(x, y, 20, 14, 48);
      } else if (id === 'rack') {
        const slit = (y & 3) === 1 && x > 2 && x < 24;
        const led = (y & 3) === 2 && x >= 26 && x <= 29;
        if (led) put(x, y, y & 4 ? 255 : 40, y & 4 ? 55 : 245, y & 4 ? 190 : 255);
        else if (slit) put(x, y, 12, 16, 22);
        else put(x, y, 36, 40, 52);
      } else if (id === 'crowd') {
        const k = ((x >> 2) * 7 + (y >> 2) * 11) % 5;
        const pal = [
          [224, 52, 58],
          [245, 196, 45],
          [38, 178, 188],
          [242, 240, 235],
          [76, 86, 210],
        ];
        const c = pal[k];
        const shade = (x & 3) === 0 || (y & 3) === 0 ? 0.65 : 1;
        put(x, y, (c[0] * shade) | 0, (c[1] * shade) | 0, (c[2] * shade) | 0);
      } else if (id === 'frost') {
        const cr = (((x * 3) ^ (y * 5)) & 7) === 0;
        put(x, y, cr ? 235 : 168, cr ? 252 : 236, cr ? 255 : 244);
      } else {
        const st = ((x + y) & 7) === 0 || ((x - y + 32) & 7) === 0;
        put(x, y, st ? 82 : 112, st ? 198 : 226, st ? 194 : 218);
      }
    }
  }
  tx = new T.DataTexture(data, sz, sz, T.RGBAFormat);
  tx.wrapS = T.RepeatWrapping;
  tx.wrapT = T.RepeatWrapping;
  tx.magFilter = id === 'pixel' || id === 'rack' || id === 'stripe' ? T.NearestFilter : T.LinearFilter;
  tx.minFilter = T.LinearFilter;
  if ('colorSpace' in tx) tx.colorSpace = T.SRGBColorSpace;
  tx.needsUpdate = true;
  TEX.set(id, tx);
  return tx;
}

function mt(color, rough = 0.55, metal = 0.1, em = 0, ei = 0, tx = null, op = 1, dbl = false, flat = false) {
  const k = `${color}|${rough}|${metal}|${em}|${ei}|${tx || ''}|${op}|${dbl ? 1 : 0}|${flat ? 1 : 0}`;
  let m = MAT.get(k);
  if (!m) {
    const o = {
      color,
      roughness: rough,
      metalness: metal,
      flatShading: flat,
    };
    if (em && ei > 0) {
      o.emissive = em;
      o.emissiveIntensity = ei;
    }
    if (tx) o.map = makeTex(tx);
    if (op < 1) {
      o.transparent = true;
      o.opacity = op;
      o.depthWrite = op > 0.72;
    }
    if (dbl) o.side = T.DoubleSide;
    m = new T.MeshStandardMaterial(o);
    MAT.set(k, m);
  }
  return m;
}

function grp(parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.set(rx, ry, rz);
  if (parent) parent.add(g);
  return g;
}

function mk(parent, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.scale.set(sx, sy, sz);
  if (parent) parent.add(o);
  return o;
}

function eyePair(parent, y, z, sep, r, col, browCol, tilt = 0.28) {
  const em = mt(col, 0.2, 0.1, col, 1.7);
  const bm = mt(browCol, 0.6, 0.1);
  const l = mk(parent, sp(r, 10, 8), em, -sep, y, z);
  const rEye = mk(parent, sp(r, 10, 8), em, sep, y, z);
  const bl = mk(parent, bx(r * 2.5, r * 0.55, r * 0.6), bm, -sep, y + r * 1.15, z + r * 0.25, 0, 0, -tilt);
  const br = mk(parent, bx(r * 2.5, r * 0.55, r * 0.6), bm, sep, y + r * 1.15, z + r * 0.25, 0, 0, tilt);
  return { l, r: rEye, bl, br };
}

function phaseRings(parent, y, r, c1, c2) {
  const r1 = mk(parent, tr(r, 0.045, 6, 28), mt(c1, 0.2, 0.2, c1, 1.8, null, 0.72), 0, y, 0, PI / 2);
  const r2 = mk(
    parent,
    tr(r * 1.18, 0.04, 6, 28),
    mt(c2, 0.2, 0.2, c2, 2.0, null, 0.68),
    0,
    y,
    0,
    PI / 3,
    0,
    PI / 5,
  );
  r1.visible = false;
  r2.visible = false;
  return { r1, r2 };
}

function animPhase(pr, tm, ph, atk) {
  pr.r1.visible = ph >= 1;
  pr.r2.visible = ph >= 2;
  if (pr.r1.visible) {
    pr.r1.rotation.z = tm * (1.8 + ph * 0.9);
    const s = 1 + 0.08 * Math.sin(tm * 6) + atk * 0.14;
    pr.r1.scale.set(s, s, s);
  }
  if (pr.r2.visible) {
    pr.r2.rotation.y = -tm * 2.8;
    pr.r2.rotation.x = PI / 3 + Math.sin(tm * 3.1) * 0.35;
    const s = 1 + 0.1 * Math.cos(tm * 7) + atk * 0.18;
    pr.r2.scale.set(s, s, s);
  }
}

function buildRig(builder) {
  const root = new T.Group();
  const fn = builder(root);
  return {
    root,
    tick(t, attack, phase) {
      const tm = Number.isFinite(t) ? t : 0;
      const atk = c01(attack);
      const ph = clamp(Math.floor(Number.isFinite(phase) ? phase : 0), 0, 2);
      fn(tm, atk, ph);
    },
  };
}

// 0: Mechanized Grandma in rocking chair with rocket slippers, knitting needles, cookie guns
function b0(root) {
  const wood = mt(0x5b2818, 0.5, 0.15);
  const brass = mt(0xcfa048, 0.3, 0.82);
  const steel = mt(0x596270, 0.35, 0.78);
  const knit = mt(0xffffff, 0.85, 0.02, 0, 0, 'knit');
  const skin = mt(0xf2c6aa, 0.65, 0.04);
  const hair = mt(0xdcd4e8, 0.72, 0.05);
  const pink = mt(0xf38ab4, 0.78, 0.04);
  const cookie = mt(0xc88a4b, 0.75, 0.05);
  const chip = mt(0x3a2012, 0.5, 0.1);
  const glowC = mt(0x42e8ff, 0.2, 0.1, 0x42e8ff, 1.9);
  const flameM = mt(0xff7b22, 0.2, 0.05, 0xff5a00, 2.2, null, 0.86);

  const chair = grp(root, 0, 0.85, 0);
  // Curved rockers touching y=0
  for (const s of [-1, 1]) {
    mk(chair, tr(1.05, 0.075, 8, 22, 1.75), wood, s * 0.82, 0.28, 0, 0, PI / 2, -PI / 2 - 0.875);
    mk(chair, cy(0.06, 0.07, 0.85, 8), steel, s * 0.78, -0.22, -0.45);
    mk(chair, cy(0.06, 0.07, 0.85, 8), steel, s * 0.78, -0.22, 0.45);
    mk(chair, bx(0.16, 0.12, 1.25), wood, s * 0.84, 0.72, 0.05);
    mk(chair, cy(0.05, 0.05, 0.62, 8), brass, s * 0.82, 0.42, 0.55);
  }
  mk(chair, bx(1.68, 0.18, 1.32), wood, 0, 0.14, 0);
  mk(chair, bx(1.56, 1.68, 0.18), wood, 0, 1.05, -0.58, -0.1);
  mk(chair, bx(1.42, 1.48, 0.14), knit, 0, 1.05, -0.48, -0.1);
  mk(chair, cy(0.12, 0.12, 1.56, 10), brass, 0, 1.9, -0.66, 0, 0, PI / 2);

  // Rocket slippers
  const slipL = grp(chair, -0.46, -0.15, 0.78);
  const slipR = grp(chair, 0.46, -0.15, 0.78);
  const flames = [];
  for (const sl of [slipL, slipR]) {
    mk(sl, cp(0.19, 0.36, 5, 10), pink, 0, 0, 0.12, PI / 2);
    mk(sl, cp(0.055, 0.24, 4, 8), pink, -0.09, 0.22, 0.2, -0.25, 0, 0.2);
    mk(sl, cp(0.055, 0.24, 4, 8), pink, 0.09, 0.22, 0.2, -0.25, 0, -0.2);
    mk(sl, cy(0.1, 0.15, 0.22, 10), steel, 0, -0.02, -0.22, PI / 2);
    flames.push(mk(sl, cn(0.13, 0.42, 8), flameM, 0, -0.02, -0.48, -PI / 2));
  }

  // Mech Grandma torso
  const torso = grp(chair, 0, 0.26, 0.04);
  mk(torso, cy(0.54, 0.66, 1.15, 12), steel, 0, 0.58, 0);
  mk(torso, cn(0.84, 0.92, 12), knit, 0, 0.96, 0.03);
  mk(torso, tr(0.46, 0.07, 6, 18), mt(0xfff4ea, 0.8, 0.05), 0, 1.38, 0.05, PI / 2);
  mk(torso, oc(0.13), brass, 0, 1.24, 0.54);

  // Head centered at y = 0.85 + 0.26 + 1.99 = 3.10
  const head = grp(torso, 0, 1.99, 0.12);
  mk(head, sp(0.38, 14, 12), skin, 0, 0, 0, 0, 0, 0, 1, 1.08, 1);
  mk(head, sp(0.32, 12, 10), hair, 0, 0.44, -0.1);
  mk(head, sp(0.4, 12, 10), hair, 0, 0.16, -0.1, 0, 0, 0, 1.05, 0.85, 1.02);
  mk(head, cy(0.024, 0.012, 0.95, 6), brass, 0, 0.46, -0.1, 0, 0, 1.15);
  mk(head, tr(0.125, 0.022, 6, 16), brass, -0.15, 0.04, 0.34);
  mk(head, tr(0.125, 0.022, 6, 16), brass, 0.15, 0.04, 0.34);
  mk(head, bx(0.1, 0.025, 0.03), brass, 0, 0.04, 0.35);
  const eyes = eyePair(head, 0.04, 0.31, 0.15, 0.055, 0x38f2ff, 0xcac0dc, 0.35);
  const jaw = mk(head, bx(0.28, 0.1, 0.16), steel, 0, -0.22, 0.26);

  // Left arm: giant knitting needles + yarn turret
  const armL = grp(torso, -0.82, 1.25, 0.08);
  mk(armL, sp(0.2, 10, 8), brass);
  mk(armL, cp(0.12, 0.55, 4, 8), steel, -0.18, -0.32, 0.22, 0.65, 0, 0.25);
  const needleHub = grp(armL, -0.28, -0.52, 0.62);
  mk(needleHub, cy(0.038, 0.012, 1.55, 8), steel, -0.08, 0.08, 0.45, PI / 2 - 0.16, 0, 0.22);
  mk(needleHub, cy(0.038, 0.012, 1.55, 8), steel, 0.08, -0.05, 0.45, PI / 2 + 0.16, 0, -0.22);
  mk(needleHub, sp(0.095, 8, 8), pink, -0.24, 0.2, -0.26);
  mk(needleHub, sp(0.095, 8, 8), glowC, 0.24, -0.18, -0.26);
  mk(torso, sp(0.24, 10, 8), pink, -0.68, 1.65, -0.22);

  // Right arm: twin rotary cookie guns
  const armR = grp(torso, 0.86, 1.25, 0.08);
  mk(armR, sp(0.2, 10, 8), brass);
  mk(armR, cp(0.13, 0.55, 4, 8), steel, 0.16, -0.26, 0.2, 0.55, 0, -0.22);
  const gun = grp(armR, 0.24, -0.34, 0.56);
  mk(gun, bx(0.42, 0.34, 0.64), steel, 0, 0, 0);
  const bar1 = mk(gun, cy(0.065, 0.075, 0.72, 10), brass, -0.11, 0.04, 0.56, PI / 2);
  const bar2 = mk(gun, cy(0.065, 0.075, 0.72, 10), brass, 0.11, -0.04, 0.56, PI / 2);
  const drum = grp(gun, 0, 0.24, 0.06);
  mk(drum, cy(0.24, 0.24, 0.12, 14), cookie, 0, 0, 0, 0, 0, PI / 2);
  mk(drum, sp(0.045, 6, 6), chip, 0.06, 0.1, 0.09);
  mk(drum, sp(0.045, 6, 6), chip, 0.06, -0.08, -0.11);
  mk(drum, sp(0.045, 6, 6), chip, -0.06, 0.09, -0.08);
  const muz = mk(gun, cn(0.22, 0.55, 8), flameM, 0, 0, 1.15, PI / 2);
  muz.visible = false;

  const coils = grp(chair, 0, 1.85, -0.78);
  mk(coils, cy(0.09, 0.09, 0.45, 8), glowC, -0.45, 0, 0);
  mk(coils, cy(0.09, 0.09, 0.45, 8), glowC, 0.45, 0, 0);
  const pr = phaseRings(root, 1.9, 1.45, 0x42e8ff, 0xff6d2a);

  return (tm, atk, ph) => {
    const spd = 1 + ph * 0.42;
    const slam = Math.sin(atk * PI);
    chair.rotation.x = Math.sin(tm * 2.6 * spd) * (0.14 + ph * 0.04) - slam * 0.26;
    chair.position.y = 0.85 + Math.abs(chair.rotation.x) * 0.12;
    slipL.rotation.x = -0.2 + Math.sin(tm * 5.2 * spd) * 0.22 - slam * 0.35;
    slipR.rotation.x = -0.2 - Math.sin(tm * 5.2 * spd) * 0.22 - slam * 0.35;
    for (let k = 0; k < 2; k++) {
      const fs = 0.65 + 0.35 * Math.sin(tm * 18 + k * 2) + atk * 0.9 + ph * 0.25;
      flames[k].scale.set(1, fs, 1);
    }
    head.rotation.y = Math.sin(tm * 1.9 * spd) * 0.24;
    head.rotation.x = 0.06 + slam * 0.18;
    jaw.position.y = -0.22 - Math.abs(Math.sin(tm * 11 * spd)) * (0.03 + atk * 0.08);
    eyes.bl.rotation.z = -0.32 - ph * 0.12 - atk * 0.15;
    eyes.br.rotation.z = 0.32 + ph * 0.12 + atk * 0.15;
    armL.rotation.x = -0.25 - slam * 0.85 + Math.sin(tm * 4.5 * spd) * 0.2;
    needleHub.rotation.z = Math.sin(tm * 12 * spd) * (0.25 + atk * 0.65);
    armR.rotation.x = -0.15 - slam * 0.45;
    gun.position.z = 0.56 - slam * 0.22;
    bar1.position.z = 0.56 - (atk > 0.1 ? Math.sin(tm * 28) * 0.12 : 0);
    bar2.position.z = 0.56 + (atk > 0.1 ? Math.sin(tm * 28) * 0.12 : 0);
    drum.rotation.x = tm * (2.5 + atk * 14 + ph * 2);
    muz.visible = atk > 0.22;
    if (muz.visible) {
      const ms = 0.6 + atk * 0.9 + 0.2 * Math.sin(tm * 32);
      muz.scale.set(ms, ms, ms);
    }
    coils.visible = ph >= 1;
    animPhase(pr, tm, ph, atk);
  };
}

// 1: Giant Crowd Monster made of screaming spectators
function b1(root) {
  const concrete = mt(0x707784, 0.85, 0.08);
  const crowdM = mt(0xffffff, 0.72, 0.05, 0, 0, 'crowd');
  const red = mt(0xd92b3a, 0.62, 0.06);
  const gold = mt(0xf2be2c, 0.5, 0.18);
  const teal = mt(0x1ea8b4, 0.58, 0.08);
  const blue = mt(0x3658c8, 0.6, 0.08);
  const skin1 = mt(0xf1c29b, 0.7, 0.04);
  const skin2 = mt(0xb8764c, 0.7, 0.04);
  const dark = mt(0x16141d, 0.85, 0.05);
  const neon = mt(0x36f5ff, 0.2, 0.1, 0x36f5ff, 1.8);
  const waveM = mt(0xffe14a, 0.2, 0.1, 0xffaa00, 2.0, null, 0.62, true);

  const body = grp(root, 0, 0, 0);
  // Bleacher stomper legs
  const legL = grp(body, -0.56, 1.2, 0);
  const legR = grp(body, 0.56, 1.2, 0);
  for (const lg of [legL, legR]) {
    mk(lg, bx(0.68, 0.24, 0.95), concrete, 0, -1.08, 0.08);
    mk(lg, cy(0.36, 0.42, 1.05, 10), crowdM, 0, -0.48, 0);
  }

  // Hulking stadium crowd torso + jumbotron heart
  const torso = grp(body, 0, 1.28, 0);
  mk(torso, cy(0.96, 0.72, 1.48, 12), crowdM, 0, 0.74, 0);
  mk(torso, bx(0.86, 0.54, 0.24), dark, 0, 0.78, 0.78);
  const barL = mk(torso, bx(0.28, 0.34, 0.08), neon, -0.2, 0.78, 0.91);
  const barR = mk(torso, bx(0.28, 0.34, 0.08), gold, 0.2, 0.78, 0.91);

  // 10 distinct screaming spectator figures fused across body & shoulders
  const fans = [];
  const specs = [
    [-0.78, 0.48, 0.48, red, skin1],
    [0.78, 0.48, 0.48, gold, skin2],
    [-0.92, 1.05, 0.36, teal, skin2],
    [0.92, 1.05, 0.36, blue, skin1],
    [-0.58, 1.48, 0.38, gold, skin1],
    [0.58, 1.48, 0.38, red, skin2],
    [-0.36, 1.56, -0.38, blue, skin1],
    [0.36, 1.56, -0.38, teal, skin2],
    [-0.74, 0.95, -0.45, red, skin1],
    [0.74, 0.95, -0.45, gold, skin2],
  ];
  for (let k = 0; k < specs.length; k++) {
    const [fx, fy, fz, jm, sm] = specs[k];
    const fg = grp(torso, fx, fy, fz, 0, Math.atan2(fx, fz + 0.5) * 0.55);
    mk(fg, cp(0.15, 0.22, 4, 8), jm, 0, 0, 0);
    mk(fg, sp(0.14, 8, 8), sm, 0, 0.26, 0.02);
    mk(fg, sp(0.06, 6, 6), dark, 0, 0.22, 0.14);
    fans.push({ g: fg, y0: fy, k });
  }

  // Arms with giant #1 Foam Finger hands
  const armL = grp(torso, -1.12, 1.25, 0.05);
  const armR = grp(torso, 1.12, 1.25, 0.05);
  for (const [ar, s] of [
    [armL, -1],
    [armR, 1],
  ]) {
    mk(ar, cp(0.24, 0.62, 4, 8), crowdM, s * 0.18, -0.34, 0.15, 0.45, 0, -s * 0.25);
    const hand = grp(ar, s * 0.34, -0.68, 0.55, 0.4, 0, -s * 0.15);
    mk(hand, bx(0.46, 0.52, 0.22), red, 0, 0, 0);
    mk(hand, cp(0.09, 0.52, 4, 8), red, -s * 0.12, 0.48, 0);
    mk(hand, cp(0.08, 0.22, 4, 8), gold, s * 0.26, 0.08, 0.02, 0, 0, -s * 0.65);
  }

  // Head at y = 1.28 + 1.82 = 3.10
  const head = grp(torso, 0, 1.82, 0.14);
  mk(head, sp(0.46, 12, 10), skin1, 0, 0.08, 0, 0, 0, 0, 1.12, 1.0, 1.02);
  const jaw = mk(head, bx(0.62, 0.24, 0.46), red, 0, -0.26, 0.16);
  const eyes = eyePair(head, 0.18, 0.4, 0.2, 0.08, 0xfff566, 0xd92b3a, 0.35);
  mk(head, cy(0.28, 0.14, 0.44, 12, true), gold, 0, -0.1, 0.54, PI / 2);
  const w1 = mk(head, tr(0.42, 0.045, 6, 20), waveM, 0, -0.1, 0.92);
  const w2 = mk(head, tr(0.64, 0.04, 6, 20), waveM, 0, -0.1, 1.25);
  w1.visible = false;
  w2.visible = false;

  const pr = phaseRings(root, 2.1, 1.55, 0xffe14a, 0xff2f4a);

  return (tm, atk, ph) => {
    const spd = 1 + ph * 0.45;
    const slam = Math.sin(atk * PI);
    const step = Math.sin(tm * 3.4 * spd);
    legL.position.y = 1.2 + Math.max(0, step) * 0.18;
    legR.position.y = 1.2 + Math.max(0, -step) * 0.18;
    torso.position.y = 1.28 + Math.abs(step) * 0.09;
    torso.rotation.z = step * 0.06;
    for (let i = 0; i < fans.length; i++) {
      const f = fans[i];
      const wv = Math.sin(tm * 7.5 * spd + f.k * 0.72);
      f.g.position.y = f.y0 + wv * (0.09 + atk * 0.12);
      f.g.scale.y = 1 + Math.max(0, wv) * 0.2;
    }
    barL.scale.y = 0.5 + 0.5 * Math.abs(Math.sin(tm * 8 * spd)) + ph * 0.25;
    barR.scale.y = 0.5 + 0.5 * Math.abs(Math.cos(tm * 9 * spd)) + atk * 0.4;
    armL.rotation.x = -0.35 + Math.sin(tm * 3.8 * spd) * 0.35 - slam * 1.15;
    armR.rotation.x = -0.35 - Math.sin(tm * 3.8 * spd) * 0.35 - slam * 1.15;
    head.rotation.x = -0.05 - slam * 0.22;
    jaw.position.y = -0.26 - slam * 0.18 - Math.abs(Math.sin(tm * 12 * spd)) * 0.05;
    eyes.bl.rotation.z = -0.32 - atk * 0.2;
    eyes.br.rotation.z = 0.32 + atk * 0.2;
    w1.visible = atk > 0.18;
    w2.visible = atk > 0.35 || ph >= 2;
    if (w1.visible) {
      const s1 = 0.7 + atk * 1.1;
      w1.scale.set(s1, s1, 1);
      w1.position.z = 0.85 + atk * 0.55;
    }
    if (w2.visible) {
      const s2 = 0.75 + atk * 1.25 + 0.15 * Math.sin(tm * 14);
      w2.scale.set(s2, s2, 1);
      w2.position.z = 1.15 + atk * 0.65;
    }
    animPhase(pr, tm, ph, atk);
  };
}

// 2: Accountant on giant calculator with audit briefcase
function b2(root) {
  const slate = mt(0x363d49, 0.45, 0.35, 0, 0, 'calc');
  const dark = mt(0x1f242c, 0.5, 0.4);
  const alum = mt(0xb8c2cf, 0.3, 0.78);
  const lcdBg = mt(0x143326, 0.25, 0.2);
  const lcdG = mt(0x4dff9b, 0.2, 0.1, 0x35ff88, 1.9);
  const shirt = mt(0xf2f4f8, 0.78, 0.05);
  const red = mt(0xd92c2c, 0.45, 0.12);
  const redGlow = mt(0xff2e44, 0.25, 0.1, 0xff2233, 1.9);
  const orange = mt(0xea7a22, 0.45, 0.1);
  const blue = mt(0x3474d6, 0.45, 0.1);
  const visorM = mt(0x22c866, 0.18, 0.1, 0x18a852, 0.55, null, 0.62, true);
  const skin = mt(0xefc5a6, 0.68, 0.04);
  const brass = mt(0xd2a442, 0.3, 0.8);
  const paper = mt(0xf7f5eb, 0.85, 0.02);

  // Legs under calculator
  const legL = grp(root, -0.58, 0.55, 0);
  const legR = grp(root, 0.58, 0.55, 0);
  for (const lg of [legL, legR]) {
    mk(lg, bx(0.46, 0.16, 0.78), dark, 0, -0.47, 0.05);
    mk(lg, cy(0.14, 0.16, 0.52, 10), alum, 0, -0.15, 0);
  }

  // Giant Calculator Monolith
  const calc = grp(root, 0, 0.62, 0);
  mk(calc, bx(1.76, 1.72, 0.92), slate, 0, 0.88, 0, -0.08);
  mk(calc, bx(1.52, 0.44, 0.12), dark, 0, 1.44, 0.46, -0.08);
  mk(calc, bx(1.4, 0.34, 0.06), lcdBg, 0, 1.44, 0.51, -0.08);
  const digits = [
    mk(calc, bx(0.32, 0.18, 0.05), lcdG, -0.42, 1.44, 0.55, -0.08),
    mk(calc, bx(0.32, 0.18, 0.05), lcdG, 0, 1.44, 0.55, -0.08),
    mk(calc, bx(0.32, 0.18, 0.05), lcdG, 0.42, 1.44, 0.55, -0.08),
  ];

  // 3x4 tactile calculator keys
  const keys = [];
  const kMats = [red, dark, dark, blue, dark, dark, dark, orange, dark, dark, dark, orange];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const km = mk(
        calc,
        bx(0.28, 0.2, 0.12),
        kMats[r * 4 + c],
        -0.51 + c * 0.34,
        1.02 - r * 0.32,
        0.5 + r * 0.025,
        -0.08,
      );
      keys.push(km);
    }
  }

  // Receipt paper ribbon unfurling behind
  const rec1 = grp(calc, 0, 1.74, -0.35, -0.35);
  mk(rec1, bx(0.68, 0.48, 0.03), paper, 0, 0.24, 0);
  const rec2 = grp(rec1, 0, 0.48, 0, -0.55);
  mk(rec2, bx(0.68, 0.46, 0.03), paper, 0, 0.23, 0);

  // Accountant upper torso emerging from calculator
  const upper = grp(calc, 0, 1.74, 0.04);
  mk(upper, bx(1.06, 0.58, 0.56), shirt, 0, 0.28, 0);
  mk(upper, bx(0.18, 0.46, 0.08), red, 0, 0.26, 0.3);
  mk(upper, bx(0.26, 0.58, 0.58), dark, -0.44, 0.28, 0);
  mk(upper, bx(0.26, 0.58, 0.58), dark, 0.44, 0.28, 0);

  // Head at y = 0.62 + 1.74 + 0.76 = 3.12
  const head = grp(upper, 0, 0.76, 0.04);
  mk(head, bx(0.56, 0.6, 0.54), skin, 0, 0, 0);
  mk(head, bx(0.6, 0.16, 0.58), dark, 0, 0.28, -0.02);
  const eyes = eyePair(head, 0.04, 0.28, 0.14, 0.052, 0x4dff9b, 0x1a1e26, 0.32);
  mk(head, tr(0.105, 0.018, 6, 14), dark, -0.14, 0.04, 0.3);
  mk(head, tr(0.105, 0.018, 6, 14), dark, 0.14, 0.04, 0.3);
  const visor = mk(head, cy(0.42, 0.46, 0.04, 14, false), visorM, 0, 0.2, 0.28, 0.22, 0, 0, 1.05, 1, 0.75);
  mk(head, cy(0.025, 0.025, 0.42, 6), brass, 0.31, 0.12, 0.02, PI / 2);

  // Right arm: Giant AUDIT Briefcase
  const armR = grp(upper, 0.78, 0.44, 0.08);
  mk(armR, cp(0.13, 0.58, 4, 8), dark, 0.2, -0.32, 0.14, 0.4, 0, -0.35);
  const bcase = grp(armR, 0.36, -0.78, 0.45);
  mk(bcase, bx(0.28, 0.76, 0.96), dark, 0, 0, 0);
  mk(bcase, bx(0.32, 0.08, 0.98), brass, 0, 0.36, 0);
  const lid = grp(bcase, 0.12, 0.34, 0);
  mk(lid, bx(0.12, 0.7, 0.92), alum, 0.06, -0.34, 0);
  const folder = mk(bcase, bx(0.16, 0.52, 0.72), redGlow, 0.12, 0.04, 0);
  folder.visible = false;

  // Left arm: Giant Red-Ink Audit Stamp Spear
  const armL = grp(upper, -0.78, 0.44, 0.08);
  mk(armL, cp(0.13, 0.58, 4, 8), dark, -0.2, -0.32, 0.18, 0.5, 0, 0.35);
  const stamp = grp(armL, -0.34, -0.56, 0.56);
  mk(stamp, cy(0.055, 0.055, 1.15, 8), brass, 0, 0.1, 0.2, 1.15);
  mk(stamp, bx(0.46, 0.18, 0.32), redGlow, 0, -0.18, 0.78, -0.35);

  const pr = phaseRings(root, 2.0, 1.5, 0x4dff9b, 0xff2e44);

  return (tm, atk, ph) => {
    const spd = 1 + ph * 0.45;
    const slam = Math.sin(atk * PI);
    const hop = Math.abs(Math.sin(tm * 3.6 * spd));
    legL.position.y = 0.55 + Math.max(0, Math.sin(tm * 3.6 * spd)) * 0.16;
    legR.position.y = 0.55 + Math.max(0, -Math.sin(tm * 3.6 * spd)) * 0.16;
    calc.position.y = 0.62 + hop * 0.1;
    calc.rotation.z = Math.sin(tm * 3.6 * spd) * 0.06;
    for (let i = 0; i < keys.length; i++) {
      const press = Math.sin(tm * 9 * spd + i * 0.9) > 0.78 ? -0.05 : 0;
      keys[i].position.z = 0.5 + Math.floor(i / 4) * 0.025 + press;
    }
    for (let i = 0; i < digits.length; i++) {
      digits[i].scale.x = 0.4 + 0.6 * Math.abs(Math.sin(tm * (5 + i * 2) * spd));
    }
    rec1.rotation.x = -0.35 + Math.sin(tm * 4.5 * spd) * 0.2;
    rec2.rotation.x = -0.55 + Math.cos(tm * 4.5 * spd) * 0.28;
    head.rotation.y = Math.sin(tm * 2.2 * spd) * 0.2;
    visor.rotation.x = 0.22 + ph * 0.12 + slam * 0.16;
    eyes.bl.rotation.z = -0.32 - ph * 0.12;
    eyes.br.rotation.z = 0.32 + ph * 0.12;
    armR.rotation.x = -0.25 - slam * 1.25 + Math.sin(tm * 3.2 * spd) * 0.18;
    lid.rotation.z = slam * 1.1 + ph * 0.25;
    folder.visible = atk > 0.15 || ph >= 2;
    if (folder.visible) folder.position.x = 0.14 + slam * 0.35;
    armL.rotation.x = -0.2 + Math.cos(tm * 3.2 * spd) * 0.2 - slam * 0.65;
    animPhase(pr, tm, ph, atk);
  };
}

// 3: Nested Angry Plush Mascot (Matryoshka zipper-bursting mascot)
function b3(root) {
  const plush = mt(0xffffff, 0.88, 0.02, 0, 0, 'plush');
  const pink = mt(0xf27da8, 0.82, 0.04);
  const dark = mt(0x1f1424, 0.8, 0.05);
  const brass = mt(0xdca83e, 0.32, 0.78);
  const puff = mt(0xfaf4ee, 0.95, 0.01);
  const innerM = mt(0xd42c2c, 0.78, 0.05);
  const innerGlow = mt(0xff5222, 0.3, 0.1, 0xff3b14, 1.4);
  const coreM = mt(0xffd428, 0.25, 0.1, 0xffaa00, 2.0);
  const fang = mt(0xfff9e6, 0.4, 0.08);
  const btn = mt(0x2a1a35, 0.35, 0.2);

  const body = grp(root, 0, 0, 0);
  // Stitched plush paws
  const footL = grp(body, -0.58, 0.42, 0.1);
  const footR = grp(body, 0.58, 0.42, 0.1);
  for (const ft of [footL, footR]) {
    mk(ft, sp(0.42, 12, 10), plush, 0, 0, 0.08, 0, 0, 0, 1, 0.78, 1.25);
    mk(ft, sp(0.24, 10, 8), pink, 0, -0.04, 0.42, 0, 0, 0, 1, 0.75, 0.4);
  }

  // Outer mascot belly split open by giant zipper
  const shell = grp(body, 0, 0.72, 0);
  mk(shell, sp(0.95, 14, 12), plush, 0, 0.75, -0.1, 0, 0, 0, 1.05, 1.05, 0.88);
  mk(shell, sp(0.74, 12, 10), dark, 0, 0.96, 0.24, 0, 0, 0, 0.95, 1.05, 0.65);
  const flapL = grp(shell, -0.52, 0.98, 0.58);
  const flapR = grp(shell, 0.52, 0.98, 0.58);
  mk(flapL, bx(0.48, 1.15, 0.24), plush, -0.14, 0, 0, 0, -0.45);
  mk(flapL, bx(0.1, 1.12, 0.08), brass, 0.12, 0, 0.12, 0, -0.45);
  mk(flapR, bx(0.48, 1.15, 0.24), plush, 0.14, 0, 0, 0, 0.45);
  mk(flapR, bx(0.1, 1.12, 0.08), brass, -0.12, 0, 0.12, 0, 0.45);
  mk(shell, bx(0.16, 0.24, 0.08), brass, 0, 0.36, 0.82);

  // Cotton stuffing puffs bursting out
  const puffs = [];
  for (let k = 0; k < 4; k++) {
    const s = k < 2 ? -1 : 1;
    const py = 0.62 + (k % 2) * 0.68;
    puffs.push(mk(shell, sp(0.2, 8, 8), puff, s * 0.55, py, 0.65));
  }

  // Tier-2 nested angry crimson plush lunging from inside belly
  const inner = grp(shell, 0, 0.98, 0.42);
  mk(inner, sp(0.48, 12, 10), innerM, 0, 0, 0, 0, 0, 0, 1.05, 1.1, 0.95);
  mk(inner, cn(0.12, 0.34, 6), innerM, -0.28, 0.46, 0.05, 0, 0, 0.35);
  mk(inner, cn(0.12, 0.34, 6), innerM, 0.28, 0.46, 0.05, 0, 0, -0.35);
  eyePair(inner, 0.12, 0.42, 0.16, 0.062, 0xffee38, 0x2a0808, 0.45);
  mk(inner, cn(0.06, 0.18, 5), fang, -0.14, -0.14, 0.44, PI);
  mk(inner, cn(0.06, 0.18, 5), fang, 0.14, -0.14, 0.44, PI);
  const inArmL = mk(inner, cp(0.09, 0.36, 4, 8), innerGlow, -0.44, -0.05, 0.24, 0.85, 0, 0.45);
  const inArmR = mk(inner, cp(0.09, 0.36, 4, 8), innerGlow, 0.44, -0.05, 0.24, 0.85, 0, -0.45);

  // Tier-3 deepest micro-mascot core
  const micro = grp(inner, 0, -0.12, 0.32);
  mk(micro, sp(0.2, 10, 8), coreM);
  mk(micro, sp(0.045, 6, 6), dark, -0.07, 0.04, 0.17);
  mk(micro, sp(0.045, 6, 6), dark, 0.07, 0.04, 0.17);

  // Outer Mascot Head at y = 0.72 + 2.38 = 3.10
  const head = grp(shell, 0, 2.38, 0.04);
  mk(head, sp(0.66, 14, 12), plush, 0, 0, 0, 0, 0, 0, 1.12, 0.96, 1.02);
  const earL = grp(head, -0.46, 0.56, -0.02, 0, 0, 0.32);
  const earR = grp(head, 0.46, 0.56, -0.02, 0, 0, -0.32);
  for (const er of [earL, earR]) {
    mk(er, sp(0.28, 10, 8), plush, 0, 0.14, 0, 0, 0, 0, 0.9, 1.25, 0.65);
    mk(er, sp(0.16, 8, 8), pink, 0, 0.12, 0.12, 0, 0, 0, 0.85, 1.1, 0.4);
  }
  mk(head, sp(0.22, 10, 8), pink, 0, -0.06, 0.62, 0, 0, 0, 1.15, 0.78, 0.65);
  mk(head, sp(0.09, 8, 8), dark, 0, 0.0, 0.76);
  // Mismatched button eye + glowing furious eye
  mk(head, cy(0.13, 0.13, 0.05, 12), btn, -0.28, 0.16, 0.62, PI / 2);
  mk(head, sp(0.1, 8, 8), coreM, 0.28, 0.16, 0.6);
  mk(head, bx(0.32, 0.07, 0.08), dark, -0.28, 0.32, 0.64, 0, 0, -0.36);
  mk(head, bx(0.32, 0.07, 0.08), dark, 0.28, 0.32, 0.64, 0, 0, 0.36);
  const jaw = grp(head, 0, -0.34, 0.38);
  mk(jaw, bx(0.68, 0.22, 0.42), plush, 0, 0, 0);
  mk(jaw, cn(0.07, 0.18, 5), fang, -0.2, 0.14, 0.16);
  mk(jaw, cn(0.07, 0.18, 5), fang, 0, 0.14, 0.18);
  mk(jaw, cn(0.07, 0.18, 5), fang, 0.2, 0.14, 0.16);

  // Puffy outer mascot arms
  const armL = grp(shell, -1.04, 1.52, 0.06);
  const armR = grp(shell, 1.04, 1.52, 0.06);
  for (const [ar, s] of [
    [armL, -1],
    [armR, 1],
  ]) {
    mk(ar, cp(0.24, 0.68, 5, 10), plush, s * 0.18, -0.34, 0.15, 0.42, 0, -s * 0.3);
    mk(ar, sp(0.24, 8, 8), pink, s * 0.36, -0.72, 0.38);
  }

  const pr = phaseRings(root, 1.85, 1.5, 0xff5222, 0xffd428);

  return (tm, atk, ph) => {
    const spd = 1 + ph * 0.45;
    const slam = Math.sin(atk * PI);
    const bounce = Math.abs(Math.sin(tm * 3.5 * spd));
    shell.position.y = 0.72 + bounce * 0.14;
    shell.rotation.z = Math.sin(tm * 3.5 * spd) * 0.07;
    footL.position.y = 0.42 + Math.max(0, Math.sin(tm * 3.5 * spd)) * 0.16;
    footR.position.y = 0.42 + Math.max(0, -Math.sin(tm * 3.5 * spd)) * 0.16;
    flapL.rotation.y = -0.35 - slam * 0.7 - ph * 0.18;
    flapR.rotation.y = 0.35 + slam * 0.7 + ph * 0.18;
    inner.position.z = 0.36 + slam * 0.62 + ph * 0.12;
    inner.rotation.x = slam * 0.25;
    inArmL.rotation.x = 0.85 + Math.sin(tm * 12 * spd) * 0.35;
    inArmR.rotation.x = 0.85 - Math.sin(tm * 12 * spd) * 0.35;
    micro.visible = atk > 0.28 || ph >= 2;
    if (micro.visible) {
      micro.position.z = 0.28 + slam * 0.45 + (ph >= 2 ? 0.18 : 0);
      micro.rotation.y = tm * 8;
    }
    for (let i = 0; i < puffs.length; i++) {
      const ps = 0.85 + 0.25 * Math.sin(tm * 6 + i) + slam * 0.3;
      puffs[i].scale.set(ps, ps, ps);
    }
    head.rotation.z = Math.sin(tm * 2.4 * spd) * 0.14;
    earL.rotation.z = 0.32 + Math.sin(tm * 6 * spd) * 0.18;
    earR.rotation.z = -0.32 - Math.sin(tm * 6 * spd) * 0.18;
    jaw.position.y = -0.34 - slam * 0.22;
    jaw.rotation.x = slam * 0.55;
    armL.rotation.x = -0.25 - slam * 1.05;
    armR.rotation.x = -0.25 - slam * 1.05;
    animPhase(pr, tm, ph, atk);
  };
}

// 4: Gravitational Planet Basketball with continent spikes, orbital satellites, and mouth
function b4(root) {
  const bball = mt(0xffffff, 0.58, 0.08, 0, 0, 'bball');
  const seam = mt(0x16161c, 0.5, 0.2);
  const basalt = mt(0x3a4856, 0.82, 0.18, 0, 0, null, 1, false, true);
  const emerald = mt(0x289a66, 0.72, 0.12, 0, 0, null, 1, false, true);
  const magma = mt(0xff6b12, 0.2, 0.05, 0xff4500, 2.2);
  const gravV = mt(0x8c3dff, 0.2, 0.1, 0x7a24ff, 1.8, null, 0.62, true);
  const chrome = mt(0xd4dce6, 0.25, 0.88);
  const gold = mt(0xf0b832, 0.28, 0.82);
  const court = mt(0xd2a46c, 0.65, 0.08);

  // Ground gravity vortex & levitating court debris
  const vortex = grp(root, 0, 0.06, 0);
  mk(vortex, rg(0.45, 1.38, 28), gravV, 0, 0.02, 0, -PI / 2);
  mk(vortex, cn(0.85, 1.15, 14), gravV, 0, 0.58, 0, PI);
  const debris = grp(root, 0, 0.55, 0);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU;
    mk(debris, bx(0.32, 0.12, 0.28), court, Math.cos(a) * 1.05, (k % 2) * 0.24, Math.sin(a) * 1.05, k, a, k * 0.5);
  }

  // Planet Basketball Core (center y=2.62, eyes at y~3.10)
  const planet = grp(root, 0, 2.62, 0);
  mk(planet, sp(1.02, 20, 16), bball);
  mk(planet, tr(1.02, 0.045, 6, 30), seam, PI / 2);
  mk(planet, tr(1.02, 0.045, 6, 30), seam, 0, 0);
  mk(planet, tr(1.02, 0.045, 6, 30), seam, 0, PI / 2);
  const throat = mk(planet, sp(0.38, 10, 8), magma, 0, -0.05, 0.72);

  // Continent spikes protruding radially
  const spikes = [];
  const spDirs = [
    [0, 1, 0, 0.42, 0.58, emerald],
    [-0.72, 0.68, -0.1, 0.32, 0.52, emerald],
    [0.72, 0.68, -0.1, 0.32, 0.52, basalt],
    [-0.95, 0.12, -0.28, 0.3, 0.48, basalt],
    [0.95, 0.12, -0.28, 0.3, 0.48, emerald],
    [-0.55, -0.75, -0.32, 0.28, 0.46, basalt],
    [0.55, -0.75, -0.32, 0.28, 0.46, emerald],
    [0, 0.35, -0.94, 0.38, 0.54, basalt],
    [-0.5, 0.55, 0.66, 0.22, 0.34, emerald],
    [0.5, 0.55, 0.66, 0.22, 0.34, emerald],
  ];
  for (let k = 0; k < spDirs.length; k++) {
    const [dx, dy, dz, sr, sh, sm] = spDirs[k];
    const v = new T.Vector3(dx, dy, dz).normalize();
    const sg = grp(planet, v.x * 0.96, v.y * 0.96, v.z * 0.96);
    sg.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v);
    mk(sg, cn(sr, sh, 6), sm, 0, sh * 0.45, 0);
    spikes.push({ g: sg, v });
  }

  // Eyes at y = 2.62 + 0.48 = 3.10 + hinged crater mouth
  const eyes = eyePair(planet, 0.48, 0.88, 0.32, 0.11, 0xffe44a, 0x222630, 0.38);
  const jaw = grp(planet, 0, -0.18, 0.72);
  mk(jaw, bx(0.86, 0.26, 0.52), basalt, 0, -0.1, 0.16);
  for (let t = -2; t <= 2; t++) {
    mk(jaw, cn(0.065, 0.22, 5), seam, t * 0.16, 0.12, 0.36);
  }
  for (let t = -1; t <= 1; t++) {
    mk(planet, cn(0.07, 0.22, 5), seam, t * 0.22, 0.12, 1.02, PI);
  }

  // Orbital Ring & 3 Satellites (max radius 1.62 -> width <= 3.5)
  const orbit = grp(root, 0, 2.58, 0, 0.36, 0, 0.22);
  mk(orbit, tr(1.52, 0.04, 6, 36), gravV, PI / 2);
  // Sat 1: Mini Basketball Hoop Moon
  const sat1 = grp(orbit, 1.52, 0, 0);
  mk(sat1, tr(0.18, 0.03, 6, 14), magma, PI / 2);
  mk(sat1, bx(0.36, 0.28, 0.05), chrome, 0, 0.16, -0.18);
  mk(sat1, cy(0.16, 0.1, 0.26, 10, true), mt(0xf2f4f8, 0.7, 0.1, 0, 0, null, 0.75, true), 0, -0.14, 0);
  // Sat 2: Spiked Asteroid
  const sat2 = grp(orbit, -0.76, 0, 1.32);
  mk(sat2, ic(0.22, 0), basalt);
  mk(sat2, cn(0.08, 0.24, 5), magma, 0, 0.24, 0);
  // Sat 3: Gold Solar Probe
  const sat3 = grp(orbit, -0.76, 0, -1.32);
  mk(sat3, oc(0.16), gold);
  mk(sat3, bx(0.54, 0.03, 0.18), mt(0x2864e8, 0.3, 0.6));

  const pr = phaseRings(root, 2.62, 1.58, 0xff6b12, 0x8c3dff);

  return (tm, atk, ph) => {
    const spd = 1 + ph * 0.5;
    const slam = Math.sin(atk * PI);
    const bounce = Math.abs(Math.sin(tm * 3.1 * spd));
    planet.position.y = 2.62 + bounce * 0.18 - slam * 0.28;
    planet.rotation.y = Math.sin(tm * 1.4 * spd) * 0.26;
    planet.rotation.x = slam * 0.18;
    jaw.rotation.x = 0.18 + slam * 0.85 + Math.abs(Math.sin(tm * 6 * spd)) * 0.1;
    const ts = 0.8 + slam * 0.95 + ph * 0.2;
    throat.scale.set(ts, ts, ts);
    for (let i = 0; i < spikes.length; i++) {
      const ext = 0.96 + slam * 0.16 + 0.04 * Math.sin(tm * 7 + i);
      spikes[i].g.position.copy(spikes[i].v).multiplyScalar(ext);
    }
    orbit.rotation.y = tm * (1.35 * spd + atk * 3.5);
    orbit.rotation.z = 0.22 + Math.sin(tm * 1.8) * 0.16;
    sat1.rotation.y = -tm * 2.5;
    sat2.rotation.x = tm * 3;
    sat3.rotation.z = tm * 2;
    vortex.rotation.y = -tm * 2.6 * spd;
    debris.rotation.y = tm * 1.8 * spd;
    debris.position.y = 0.55 + Math.sin(tm * 3.4) * 0.14;
    eyes.bl.rotation.z = -0.35 - atk * 0.18;
    eyes.br.rotation.z = 0.35 + atk * 0.18;
    animPhase(pr, tm, ph, atk);
  };
}

// 5: Lunch Lady wielding ladle dripping gravy
function b5(root) {
  const apron = mt(0xffffff, 0.82, 0.04, 0, 0, 'plaid');
  const skirtM = mt(0x284064, 0.78, 0.06);
  const chrome = mt(0xd2dbe5, 0.22, 0.88);
  const gravy = mt(0x7c4514, 0.22, 0.12, 0x5c2604, 0.55);
  const gravyHot = mt(0xc86412, 0.2, 0.1, 0xff5a00, 1.4);
  const skin = mt(0xebbc9c, 0.68, 0.04);
  const netM = mt(0x78e2d8, 0.6, 0.05, 0x38b8b0, 0.35, null, 0.72);
  const glove = mt(0xf2cf32, 0.42, 0.08);
  const shoe = mt(0x22262e, 0.7, 0.1);
  const peas = mt(0x48b842, 0.55, 0.05);
  const mash = mt(0xf4ead2, 0.82, 0.02);
  const steamM = mt(0xf2f7ff, 0.9, 0.0, 0xffffff, 0.4, null, 0.55);

  const legL = grp(root, -0.46, 0.65, 0);
  const legR = grp(root, 0.46, 0.65, 0);
  for (const lg of [legL, legR]) {
    mk(lg, cp(0.18, 0.28, 4, 8), shoe, 0, -0.48, 0.12, PI / 2);
    mk(lg, cy(0.16, 0.14, 0.6, 10), skin, 0, -0.12, 0);
  }

  const torso = grp(root, 0, 0.72, 0);
  mk(torso, cy(0.72, 0.96, 1.25, 12), skirtM, 0, 0.62, 0);
  mk(torso, bx(1.18, 1.65, 0.22), apron, 0, 1.12, 0.64);
  mk(torso, cy(0.76, 0.74, 0.92, 12), apron, 0, 1.54, 0);
  // Cafeteria tray breastplate with food compartments
  mk(torso, bx(1.04, 0.64, 0.14), chrome, 0, 1.58, 0.76);
  mk(torso, sp(0.15, 8, 8), peas, -0.28, 1.66, 0.85);
  mk(torso, sp(0.17, 8, 8), mash, 0.26, 1.66, 0.85, 0, 0, 0, 1.2, 0.75, 0.8);
  mk(torso, bx(0.38, 0.18, 0.12), gravy, 0, 1.4, 0.85);

  // Shoulder steam vents + steam puffs
  const puffs = [];
  for (const s of [-1, 1]) {
    mk(torso, cy(0.11, 0.13, 0.34, 8), chrome, s * 0.76, 2.08, -0.18);
    puffs.push(mk(torso, sp(0.16, 8, 8), steamM, s * 0.76, 2.38, -0.18));
    puffs.push(mk(torso, sp(0.12, 8, 8), steamM, s * 0.76, 2.66, -0.22));
  }

  // Head at y = 0.72 + 2.38 = 3.10
  const head = grp(torso, 0, 2.38, 0.1);
  mk(head, bx(0.62, 0.62, 0.56), skin, 0, 0, 0);
  const jaw = mk(head, bx(0.56, 0.18, 0.44), skin, 0, -0.28, 0.08);
  const eyes = eyePair(head, 0.08, 0.29, 0.16, 0.056, 0xffd842, 0x3a2a24, 0.34);
  mk(head, tr(0.12, 0.022, 6, 14), mt(0xd93654, 0.4, 0.2), -0.16, 0.08, 0.32);
  mk(head, tr(0.12, 0.022, 6, 14), mt(0xd93654, 0.4, 0.2), 0.16, 0.08, 0.32);
  // Bouffant teal hairnet
  mk(head, sp(0.48, 12, 10), netM, 0, 0.42, -0.06, 0, 0, 0, 1.15, 0.88, 1.1);
  mk(head, tr(0.38, 0.04, 6, 18), mt(0x2d9c94, 0.6, 0.1), 0, 0.28, -0.04, PI / 2);

  // Right arm: colossal chrome ladle dripping gravy
  const armR = grp(torso, 0.92, 1.85, 0.08);
  mk(armR, cp(0.18, 0.64, 4, 8), skin, 0.18, -0.34, 0.16, 0.48, 0, -0.26);
  mk(armR, sp(0.2, 8, 8), glove, 0.32, -0.68, 0.44);
  const ladle = grp(armR, 0.32, -0.68, 0.48);
  mk(ladle, cy(0.055, 0.065, 2.05, 10), chrome, 0, 0.45, 0.38, 0.72);
  const bowl = grp(ladle, 0, 1.18, 1.08);
  mk(bowl, sp(0.42, 12, 10), chrome, 0, 0, 0, 0, 0, 0, 1, 0.68, 1);
  const pool = mk(bowl, cy(0.37, 0.35, 0.08, 12), gravyHot, 0, 0.14, 0);
  const drips = [];
  for (let d = 0; d < 4; d++) {
    drips.push(mk(bowl, cp(0.065, 0.16, 4, 8), gravyHot, (d - 1.5) * 0.14, -0.24 - d * 0.15, 0.2));
  }

  // Left arm: dented cafeteria tray shield
  const armL = grp(torso, -0.92, 1.85, 0.08);
  mk(armL, cp(0.18, 0.64, 4, 8), skin, -0.18, -0.34, 0.18, 0.55, 0, 0.28);
  mk(armL, sp(0.2, 8, 8), glove, -0.3, -0.66, 0.48);
  const shield = grp(armL, -0.36, -0.58, 0.64, 0, 0.35, 0);
  mk(shield, bx(0.82, 1.12, 0.1), chrome);
  mk(shield, bx(0.68, 0.94, 0.06), gravy, 0, 0, 0.06);

  const pr = phaseRings(root, 2.0, 1.55, 0xff7818, 0x78e2d8);

  return (tm, atk, ph) => {
    const spd = 1 + ph * 0.42;
    const slam = Math.sin(atk * PI);
    const w = Math.sin(tm * 3.1 * spd);
    legL.position.y = 0.65 + Math.max(0, w) * 0.16;
    legR.position.y = 0.65 + Math.max(0, -w) * 0.16;
    torso.position.y = 0.72 + Math.abs(w) * 0.08;
    torso.rotation.z = w * 0.07;
    head.rotation.y = Math.sin(tm * 2.0 * spd) * 0.22;
    jaw.position.y = -0.28 - slam * 0.1;
    eyes.bl.rotation.z = -0.34 - ph * 0.12;
    eyes.br.rotation.z = 0.34 + ph * 0.12;
    armR.rotation.x = -0.42 + Math.sin(tm * 3 * spd) * 0.18 - slam * 1.15;
    bowl.rotation.x = slam * 0.75;
    pool.scale.set(1 + slam * 0.15, 1, 1 + slam * 0.15);
    for (let i = 0; i < drips.length; i++) {
      const f = (tm * (1.8 + ph * 0.7) + i * 0.27) % 1;
      drips[i].position.y = -0.18 - f * (0.95 + atk * 0.65);
      drips[i].position.z = 0.2 + f * slam * 0.65;
      drips[i].scale.set(1 - f * 0.45, 0.8 + f * 1.1, 1 - f * 0.45);
    }
    armL.rotation.x = -0.25 + slam * 0.35;
    for (let i = 0; i < puffs.length; i++) {
      const f = (tm * (1.2 + ph * 0.5) + i * 0.33) % 1;
      puffs[i].position.y = 2.26 + f * 0.68;
      const ps = 0.55 + f * 0.75;
      puffs[i].scale.set(ps, ps, ps);
    }
    animPhase(pr, tm, ph, atk);
  };
}

// 6: Walking Open Fridge Ice Blaster
function b6(root) {
  const mint = mt(0xc8efe4, 0.32, 0.25);
  const frost = mt(0xffffff, 0.35, 0.15, 0x38d8ff, 0.45, 'frost');
  const ice = mt(0x74eaff, 0.16, 0.15, 0x32d6ff, 1.6, null, 0.78);
  const iceSolid = mt(0xa8f4ff, 0.2, 0.2, 0x42d8ff, 0.9);
  const chrome = mt(0xd8e0ea, 0.2, 0.9);
  const copper = mt(0xc46b38, 0.32, 0.82);
  const dark = mt(0x1f2b36, 0.5, 0.4);
  const milk = mt(0xf5f8ff, 0.7, 0.05);
  const pop = mt(0xff5277, 0.4, 0.08);

  // Compressor legs
  const legL = grp(root, -0.56, 0.88, 0);
  const legR = grp(root, 0.56, 0.88, 0);
  for (const lg of [legL, legR]) {
    mk(lg, bx(0.46, 0.18, 0.74), dark, 0, -0.79, 0.06);
    mk(lg, cy(0.17, 0.2, 0.74, 10), copper, 0, -0.34, 0);
    mk(lg, tr(0.21, 0.04, 6, 14), chrome, 0, -0.34, 0, PI / 2);
  }

  // Open hollow refrigerator cabinet
  const cab = grp(root, 0, 0.92, 0);
  mk(cab, bx(1.48, 2.55, 0.14), mint, 0, 1.32, -0.48); // back
  mk(cab, bx(0.14, 2.55, 0.98), mint, -0.68, 1.32, -0.02); // left wall
  mk(cab, bx(0.14, 2.55, 0.98), mint, 0.68, 1.32, -0.02); // right wall
  mk(cab, bx(1.48, 0.16, 1.02), mint, 0, 0.08, 0); // bottom
  mk(cab, bx(1.52, 0.2, 1.06), mint, 0, 2.66, 0); // top cap
  mk(cab, bx(1.26, 0.1, 0.9), mint, 0, 1.76, -0.02); // freezer divider
  // Glowing frosty interior liner & shelves
  mk(cab, bx(1.22, 2.38, 0.06), frost, 0, 1.32, -0.38);
  mk(cab, bx(1.2, 0.05, 0.76), ice, 0, 0.66, 0.02);
  mk(cab, bx(1.2, 0.05, 0.76), ice, 0, 1.22, 0.02);
  // Interior chilled props
  mk(cab, bx(0.22, 0.36, 0.22), milk, -0.36, 0.88, 0.08);
  mk(cab, bx(0.46, 0.1, 0.34), iceSolid, 0.26, 0.76, 0.1);
  mk(cab, cp(0.08, 0.22, 4, 8), pop, -0.22, 1.44, 0.1);
  mk(cab, oc(0.22), iceSolid, 0.32, 1.44, 0.08);

  // Freezer Head Maw centered at y = 0.92 + 2.20 = 3.12
  const eyes = eyePair(cab, 2.22, 0.16, 0.28, 0.095, 0x62f4ff, 0xd8e0ea, 0.34);
  mk(cab, bx(0.58, 0.1, 0.08), chrome, 0, 2.64, 0.56);
  const iciclesTop = grp(cab, 0, 2.52, 0.42);
  const iciclesBot = grp(cab, 0, 1.84, 0.42);
  for (let k = -2; k <= 2; k++) {
    mk(iciclesTop, cn(0.075, 0.28, 5), iceSolid, k * 0.24, -0.1, 0, PI);
    mk(iciclesBot, cn(0.07, 0.24, 5), iceSolid, k * 0.24, 0.1, 0);
  }

  // Left & Right Hinged Fridge Doors
  const doorL = grp(cab, -0.74, 1.32, 0.46, 0, -1.9);
  mk(doorL, bx(0.72, 2.46, 0.12), mint, 0.36, 0, 0);
  mk(doorL, cy(0.035, 0.035, 0.72, 8), chrome, 0.62, 0.18, 0.12);
  mk(doorL, bx(0.58, 0.08, 0.18), ice, 0.36, -0.5, -0.12);
  mk(doorL, bx(0.58, 0.08, 0.18), ice, 0.36, 0.45, -0.12);

  const doorR = grp(cab, 0.74, 1.32, 0.46, 0, 1.9);
  mk(doorR, bx(0.72, 2.46, 0.12), mint, -0.36, 0, 0);
  mk(doorR, cy(0.035, 0.035, 0.72, 8), chrome, -0.62, 0.18, 0.12);
  mk(doorR, bx(0.58, 0.08, 0.18), ice, -0.36, -0.5, -0.12);

  // Side-mounted Rotary Cryo Ice Blaster
  const gun = grp(cab, 1.08, 1.48, 0.28);
  mk(gun, cy(0.24, 0.28, 0.88, 10), dark, 0, 0, 0.2, PI / 2);
  const spinB = grp(gun, 0, 0, 0.86);
  for (let b = 0; b < 3; b++) {
    const a = (b / 3) * TAU;
    mk(spinB, cy(0.055, 0.06, 0.62, 8), chrome, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0, PI / 2);
  }
  mk(spinB, tr(0.24, 0.045, 6, 16), ice, 0, 0, 0.18);
  const beam = mk(gun, cn(0.32, 1.05, 8), ice, 0, 0, 1.55, PI / 2);
  beam.visible = false;

  const pr = phaseRings(root, 2.15, 1.55, 0x74eaff, 0xffffff);

  return (tm, atk, ph) => {
    const spd = 1 + ph * 0.42;
    const slam = Math.sin(atk * PI);
    const st = Math.sin(tm * 3.0 * spd);
    legL.position.y = 0.88 + Math.max(0, st) * 0.16;
    legR.position.y = 0.88 + Math.max(0, -st) * 0.16;
    cab.position.y = 0.92 + Math.abs(st) * 0.09;
    cab.rotation.z = st * 0.055;
    doorL.rotation.y = -1.65 - slam * 0.72 + Math.sin(tm * 3.4 * spd) * 0.15;
    doorR.rotation.y = 1.65 + slam * 0.72 - Math.sin(tm * 3.4 * spd) * 0.15;
    iciclesTop.position.y = 2.52 - Math.abs(Math.sin(tm * 9 * spd)) * (0.04 + atk * 0.09);
    iciclesBot.position.y = 1.84 + Math.abs(Math.sin(tm * 9 * spd)) * (0.04 + atk * 0.09);
    eyes.bl.rotation.z = -0.34 - ph * 0.12;
    eyes.br.rotation.z = 0.34 + ph * 0.12;
    gun.position.z = 0.28 - slam * 0.18;
    spinB.rotation.z = tm * (4 + atk * 18 + ph * 4);
    beam.visible = atk > 0.18;
    if (beam.visible) {
      const bs = 0.55 + atk * 0.95;
      beam.scale.set(bs, 0.7 + atk * 0.7, bs);
    }
    animPhase(pr, tm, ph, atk);
  };
}

// 7: Final Cosmic Referee (clocks & striped shirt)
function b7(root) {
  const stripe = mt(0xffffff, 0.6, 0.06, 0, 0, 'stripe');
  const black = mt(0x161822, 0.5, 0.2);
  const cosmos = mt(0x1a1444, 0.25, 0.4, 0x3b28aa, 0.75);
  const gold = mt(0xf2c038, 0.22, 0.88, 0xd89612, 0.55);
  const dial = mt(0xfbf6e8, 0.35, 0.1, 0xffe4a0, 0.45);
  const chrome = mt(0xe0e8f2, 0.18, 0.92);
  const yel = mt(0xffe026, 0.22, 0.1, 0xffcc00, 1.8);
  const red = mt(0xff2a38, 0.22, 0.1, 0xff1a2a, 2.0);
  const shockM = mt(0xffe866, 0.2, 0.1, 0xffbb22, 2.1, null, 0.65, true);

  // Ground penalty-zone astral disc
  const rune = mk(
    root,
    rg(0.7, 1.38, 32),
    mt(0xf2c038, 0.2, 0.2, 0xf2c038, 1.5, null, 0.55, true),
    0,
    0.05,
    0,
    -PI / 2,
  );

  const fig = grp(root, 0, 0.24, 0);
  // Legs & cleats
  for (const s of [-1, 1]) {
    mk(fig, cp(0.16, 0.82, 4, 8), black, s * 0.34, 0.62, 0);
    mk(fig, bx(0.28, 0.2, 0.48), chrome, s * 0.34, 0.14, 0.08);
  }
  // Striped referee torso
  mk(fig, cy(0.72, 0.46, 1.28, 12), stripe, 0, 1.68, 0);
  mk(fig, bx(0.96, 0.14, 0.56), black, 0, 1.06, 0);
  const flagY = mk(fig, bx(0.16, 0.38, 0.05), yel, -0.44, 0.88, 0.3);
  const flagR = mk(fig, bx(0.16, 0.38, 0.05), red, 0.44, 0.88, 0.3);

  // Chest stopwatch clock
  mk(fig, cy(0.32, 0.32, 0.1, 18), gold, 0, 1.72, 0.54, PI / 2);
  mk(fig, cy(0.26, 0.26, 0.12, 18), dial, 0, 1.72, 0.55, PI / 2);
  const chH1 = mk(fig, bx(0.035, 0.2, 0.03), black, 0, 1.72, 0.63);
  const chH2 = mk(fig, bx(0.025, 0.24, 0.03), red, 0, 1.72, 0.64);

  // Head at y = 0.24 + 2.86 = 3.10: Cosmic Clock Face + Chrome Whistle
  const head = grp(fig, 0, 2.86, 0.06);
  mk(head, cy(0.42, 0.42, 0.34, 20), cosmos, 0, 0, 0, PI / 2);
  mk(head, tr(0.43, 0.055, 8, 24), gold, 0, 0, 0.08);
  mk(head, cy(0.36, 0.36, 0.06, 20), dial, 0, 0, 0.17, PI / 2);
  const hHand1 = mk(head, bx(0.045, 0.26, 0.04), black, 0, 0, 0.22);
  const hHand2 = mk(head, bx(0.035, 0.32, 0.04), red, 0, 0, 0.24);
  const eyes = eyePair(head, 0.08, 0.21, 0.14, 0.055, 0x42e8ff, 0x161822, 0.35);
  // Whistle protruding from mouth + shockwaves
  mk(head, cy(0.09, 0.09, 0.26, 10), chrome, 0, -0.22, 0.34, 0, 0, PI / 2);
  const sw1 = mk(head, tr(0.36, 0.04, 6, 22), shockM, 0, -0.22, 0.68);
  const sw2 = mk(head, tr(0.62, 0.035, 6, 22), shockM, 0, -0.22, 1.05);
  sw1.visible = false;
  sw2.visible = false;

  // Clock Pauldrons + Back Celestial Astrolabe Halos
  const pHands = [];
  for (const s of [-1, 1]) {
    const pg = grp(fig, s * 0.88, 2.26, 0);
    mk(pg, cy(0.28, 0.28, 0.16, 16), gold, 0, 0, 0, PI / 2);
    mk(pg, cy(0.22, 0.22, 0.18, 16), dial, 0, 0, 0, PI / 2);
    pHands.push(mk(pg, bx(0.03, 0.2, 0.04), black, 0, 0, 0.11));
  }
  const halo1 = grp(fig, 0, 2.38, -0.44);
  mk(halo1, tr(1.22, 0.05, 8, 32), gold);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU;
    mk(halo1, oc(0.11), yel, Math.cos(a) * 1.22, Math.sin(a) * 1.22, 0);
  }
  const halo2 = mk(fig, tr(0.88, 0.04, 6, 28), chrome, 0, 2.38, -0.44, 0.4, 0.4);

  // Arms: Right Penalty Card (Yellow/Red dual-sided), Left Hourglass Baton
  const armR = grp(fig, 0.96, 2.1, 0.06);
  mk(armR, cp(0.13, 0.66, 4, 8), stripe, 0.18, -0.32, 0.15, 0.45, 0, -0.25);
  const card = grp(armR, 0.34, -0.42, 0.56);
  mk(card, bx(0.42, 0.62, 0.04), yel, 0, 0.22, 0.02);
  mk(card, bx(0.42, 0.62, 0.04), red, 0, 0.22, -0.02);

  const armL = grp(fig, -0.96, 2.1, 0.06);
  mk(armL, cp(0.13, 0.66, 4, 8), stripe, -0.18, -0.32, 0.15, 0.45, 0, 0.25);
  const hg = grp(armL, -0.34, -0.44, 0.52);
  mk(hg, cn(0.16, 0.28, 8), gold, 0, 0.14, 0, PI);
  mk(hg, cn(0.16, 0.28, 8), gold, 0, -0.14, 0);
  mk(hg, cy(0.18, 0.18, 0.05, 10), chrome, 0, 0.3, 0);
  mk(hg, cy(0.18, 0.18, 0.05, 10), chrome, 0, -0.3, 0);

  const pr = phaseRings(root, 2.1, 1.56, 0xffe026, 0xff2a38);

  return (tm, atk, ph) => {
    const spd = 1 + ph * 0.55;
    const slam = Math.sin(atk * PI);
    fig.position.y = 0.24 + Math.sin(tm * 2.4 * spd) * 0.14;
    rune.rotation.z = tm * 1.1 * spd;
    chH1.rotation.z = -tm * 1.8 * spd;
    chH2.rotation.z = -tm * (6.5 * spd + atk * 15);
    hHand1.rotation.z = -tm * 2.2 * spd;
    hHand2.rotation.z = -tm * (8 * spd + atk * 18);
    pHands[0].rotation.z = tm * 4.5 * spd;
    pHands[1].rotation.z = -tm * 4.5 * spd;
    halo1.rotation.z = tm * (1.2 * spd + atk * 2.5);
    halo2.rotation.y = -tm * 2.2 * spd;
    halo2.rotation.x = 0.4 + Math.sin(tm * 2) * 0.35;
    flagY.rotation.z = Math.sin(tm * 5) * 0.25;
    flagR.rotation.z = -Math.sin(tm * 5) * 0.25;
    armR.rotation.x = -0.55 - slam * 1.15;
    card.rotation.y = ph >= 2 ? PI + Math.sin(tm * 8) * 0.25 : slam * PI;
    armL.rotation.x = -0.35 + Math.sin(tm * 2.8 * spd) * 0.35 - slam * 0.5;
    hg.rotation.z = tm * (2.5 + ph * 2);
    eyes.bl.rotation.z = -0.35 - ph * 0.12;
    eyes.br.rotation.z = 0.35 + ph * 0.12;
    sw1.visible = atk > 0.15;
    sw2.visible = atk > 0.32;
    if (sw1.visible) {
      const s = 0.6 + atk * 1.25;
      sw1.scale.set(s, s, 1);
      sw1.position.z = 0.55 + atk * 0.55;
    }
    if (sw2.visible) {
      const s = 0.7 + atk * 1.35;
      sw2.scale.set(s, s, 1);
      sw2.position.z = 0.85 + atk * 0.75;
    }
    animPhase(pr, tm, ph, atk);
  };
}

// 8: Four Riders on Single Spectral Horse
function b8(root) {
  const ecto = mt(0x36f0ff, 0.22, 0.15, 0x16d2ff, 1.45, null, 0.76);
  const ectoDark = mt(0x162444, 0.45, 0.35, 0x0e3866, 0.55, null, 0.88);
  const bone = mt(0xeef5f8, 0.55, 0.15);
  const gold = mt(0xf0c23e, 0.28, 0.84, 0xc48a10, 0.4);
  const crim = mt(0xc82438, 0.48, 0.25);
  const emrl = mt(0x1ea866, 0.48, 0.25);
  const viol = mt(0x7e34d8, 0.45, 0.28);
  const blade = mt(0x88f8ff, 0.15, 0.5, 0x36f0ff, 1.8);

  const mist = mk(
    root,
    rg(0.55, 1.42, 26),
    mt(0x36f0ff, 0.2, 0.1, 0x18c4ff, 1.4, null, 0.45, true),
    0,
    0.04,
    0,
    -PI / 2,
  );

  // Spectral Horse root
  const horse = grp(root, 0, 1.45, 0);
  mk(horse, cp(0.48, 1.25, 6, 12), ectoDark, 0, 0.08, 0, PI / 2);
  mk(horse, cp(0.32, 1.05, 5, 10), ecto, 0, 0.1, 0, PI / 2);
  for (let r = -1; r <= 1; r++) {
    mk(horse, tr(0.46, 0.045, 6, 16, PI * 1.2), bone, 0, 0.04, r * 0.32, 0, 0, -0.3);
  }
  const tail = grp(horse, 0, 0.22, -0.96);
  mk(tail, cn(0.24, 0.92, 8), ecto, 0, -0.35, -0.24, -0.65);

  // 4 Articulated Galloping Legs
  const legs = [];
  const lpos = [
    [-0.36, -0.18, 0.62, 0],
    [0.36, -0.18, 0.62, 0.8],
    [-0.36, -0.18, -0.62, PI],
    [0.36, -0.18, -0.62, PI + 0.8],
  ];
  for (const [lx, ly, lz, off] of lpos) {
    const lg = grp(horse, lx, ly, lz);
    mk(lg, cp(0.11, 0.56, 4, 8), ectoDark, 0, -0.32, 0);
    const low = grp(lg, 0, -0.66, 0);
    mk(low, cp(0.085, 0.48, 4, 8), ecto, 0, -0.24, 0);
    mk(low, cy(0.11, 0.14, 0.16, 8), blade, 0, -0.54, 0.04);
    legs.push({ lg, low, off });
  }

  // Horse neck & horned skull
  const hNeck = grp(horse, 0, 0.36, 0.82, 0.55);
  mk(hNeck, cp(0.24, 0.66, 5, 10), ectoDark, 0, 0.34, 0);
  mk(hNeck, cn(0.18, 0.58, 6), ecto, 0, 0.42, -0.24, -0.3);
  const hHead = grp(hNeck, 0, 0.72, 0.18, -0.55);
  mk(hHead, bx(0.34, 0.32, 0.72), bone, 0, 0, 0.22);
  mk(hHead, sp(0.06, 6, 6), blade, -0.15, 0.06, 0.28);
  mk(hHead, sp(0.06, 6, 6), blade, 0.15, 0.06, 0.28);
  mk(hHead, cn(0.055, 0.36, 6), gold, -0.14, 0.28, -0.05, -0.4, 0, 0.25);
  mk(hHead, cn(0.055, 0.36, 6), gold, 0.14, 0.28, -0.05, -0.4, 0, -0.25);

  // Rider 1 (Lead Conquest Commander, Head at y = 1.45 + 1.67 = 3.12!)
  const r1 = grp(horse, 0, 0.76, 0.32);
  mk(r1, cy(0.28, 0.22, 0.68, 10), bone, 0, 0.34, 0);
  mk(r1, sp(0.24, 10, 8), bone, 0, 0.91, 0);
  mk(r1, cy(0.26, 0.2, 0.18, 8), gold, 0, 1.15, 0);
  eyePair(r1, 0.91, 0.21, 0.09, 0.042, 0x36f0ff, 0xf0c23e, 0.32);
  const lance = grp(r1, 0.34, 0.52, 0.14);
  mk(lance, cy(0.032, 0.055, 1.75, 8), gold, 0, 0, 0.58, PI / 2);
  mk(lance, cn(0.09, 0.36, 6), blade, 0, 0, 1.56, PI / 2);

  // Rider 2 (Left flank War Knight w/ greatsword)
  const r2 = grp(horse, -0.62, 0.62, 0.04, 0, 0, 0.24);
  mk(r2, cy(0.22, 0.18, 0.56, 8), crim, 0, 0.28, 0);
  mk(r2, sp(0.18, 8, 8), crim, 0, 0.72, 0);
  const swd = grp(r2, -0.24, 0.44, 0.12);
  mk(swd, bx(0.12, 1.12, 0.05), blade, 0, 0.48, 0.22, 0.45);

  // Rider 3 (Right flank Famine/Plague w/ glowing scales)
  const r3 = grp(horse, 0.62, 0.62, 0.04, 0, 0, -0.24);
  mk(r3, cy(0.22, 0.18, 0.56, 8), emrl, 0, 0.28, 0);
  mk(r3, cn(0.22, 0.42, 8), emrl, 0, 0.78, 0);
  const sc = grp(r3, 0.28, 0.56, 0.22);
  mk(sc, bx(0.54, 0.04, 0.04), gold, 0, 0.25, 0);
  mk(sc, cy(0.11, 0.06, 0.08, 8), blade, -0.24, 0.06, 0);
  mk(sc, cy(0.11, 0.06, 0.08, 8), blade, 0.24, 0.06, 0);

  // Rider 4 (Rear high Death Reaper w/ scythe)
  const r4 = grp(horse, 0, 0.86, -0.58);
  mk(r4, cn(0.32, 0.84, 8), viol, 0, 0.42, 0);
  mk(r4, sp(0.19, 8, 8), bone, 0, 0.96, 0.04);
  const scy = grp(r4, -0.28, 0.68, 0);
  mk(scy, cy(0.03, 0.03, 1.48, 6), gold, 0, 0.42, 0, 0.25);
  mk(scy, cn(0.12, 0.66, 6), blade, 0.24, 1.06, 0.24, 0, 0, -1.25);

  const pr = phaseRings(root, 2.0, 1.5, 0x36f0ff, 0x9b48ff);

  return (tm, atk, ph) => {
    const spd = 1 + ph * 0.45;
    const slam = Math.sin(atk * PI);
    const gal = tm * 6.2 * spd;
    horse.position.y = 1.45 + Math.sin(gal) * 0.14 + slam * 0.22;
    horse.rotation.x = Math.cos(gal) * 0.1 - slam * 0.34;
    for (let i = 0; i < legs.length; i++) {
      const L = legs[i];
      L.lg.rotation.x = Math.sin(gal + L.off) * 0.58 - (i < 2 ? slam * 0.65 : 0);
      L.low.rotation.x = Math.max(0, -Math.cos(gal + L.off)) * 0.72;
    }
    hNeck.rotation.x = 0.55 + Math.sin(gal - 0.5) * 0.18 - slam * 0.25;
    tail.rotation.x = Math.sin(gal * 1.2) * 0.35;
    lance.position.z = 0.14 + slam * 0.55;
    lance.rotation.x = -slam * 0.22;
    swd.rotation.x = -0.35 + Math.sin(tm * 4.5 * spd) * 0.35 - slam * 1.1;
    sc.rotation.z = Math.sin(tm * 5.2 * spd) * 0.42;
    scy.rotation.x = -0.2 - slam * 0.95 + Math.cos(tm * 3.8 * spd) * 0.22;
    r4.position.y = 0.86 + Math.sin(gal + 1) * 0.08;
    mist.rotation.z = tm * 1.5 * spd;
    animPhase(pr, tm, ph, atk);
  };
}

// 9: Colossal Toilet with Teeth
function b9(root) {
  const porc = mt(0xf6f8fc, 0.16, 0.08);
  const porcSh = mt(0xdbe3ee, 0.22, 0.1);
  const chrome = mt(0xd4dde8, 0.18, 0.92);
  const copper = mt(0xc26e3c, 0.32, 0.8);
  const water = mt(0x2ce8ff, 0.15, 0.1, 0x10c8ee, 1.65, null, 0.78);
  const tooth = mt(0xfff5d6, 0.32, 0.12);
  const red = mt(0xd9342c, 0.45, 0.08);
  const wood = mt(0x9b6434, 0.72, 0.05);
  const dark = mt(0x18242e, 0.8, 0.1);

  // Pedestal & stomping copper plumbing legs
  const body = grp(root, 0, 0, 0);
  mk(body, cy(0.86, 0.98, 0.18, 16), porcSh, 0, 0.09, 0);
  mk(body, cy(0.56, 0.74, 1.05, 14), porc, 0, 0.68, -0.05);
  const legL = grp(body, -0.88, 0.72, 0.08);
  const legR = grp(body, 0.88, 0.72, 0.08);
  for (const [lg, s] of [
    [legL, -1],
    [legR, 1],
  ]) {
    mk(lg, cp(0.14, 0.56, 4, 8), copper, s * 0.12, -0.32, 0, 0, 0, s * 0.2);
    mk(lg, cy(0.22, 0.26, 0.18, 10), chrome, s * 0.2, -0.64, 0.06);
  }

  // Gaping Porcelain Bowl Lower Jaw
  const bowl = grp(body, 0, 1.38, 0.36);
  mk(bowl, cy(0.92, 0.56, 0.78, 16), porc, 0, 0.24, 0.16);
  mk(bowl, cy(0.76, 0.44, 0.2, 16), dark, 0, 0.56, 0.16);
  const vortex = grp(bowl, 0, 0.68, 0.16);
  mk(vortex, cy(0.7, 0.68, 0.05, 18), water);
  mk(vortex, tr(0.42, 0.06, 6, 18, PI * 1.4), mt(0xb8fbff, 0.2, 0.1, 0x80f4ff, 1.9), 0, 0.06, 0, PI / 2);
  const tongue = mk(bowl, cp(0.14, 0.54, 4, 8), red, 0, 0.72, 0.46, 1.2);

  // Lower serrated teeth along bowl rim
  for (let k = -2; k <= 2; k++) {
    const a = k * 0.42;
    mk(bowl, cn(0.095, 0.28, 5), tooth, Math.sin(a) * 0.78, 0.72, 0.16 + Math.cos(a) * 0.78);
  }

  // Hinged Toilet Seat Upper Jaw
  const seat = grp(body, 0, 2.1, -0.18);
  mk(seat, tr(0.76, 0.14, 8, 22), porc, 0, 0, 0.72, PI / 2, 0, 0, 1.05, 1.05, 0.65);
  for (let k = -2; k <= 2; k++) {
    const a = k * 0.42;
    mk(seat, cn(0.095, 0.28, 5), tooth, Math.sin(a) * 0.74, -0.14, 0.72 + Math.cos(a) * 0.74, PI);
  }

  // Towering Cistern Tank Head (eyes centered at y = 3.12!)
  const tank = grp(body, 0, 2.25, -0.44);
  mk(tank, bx(1.48, 1.38, 0.68), porc, 0, 0.72, 0);
  const lid = mk(tank, bx(1.62, 0.16, 0.78), porcSh, 0, 1.46, 0.02);
  const eyes = eyePair(tank, 0.87, 0.37, 0.34, 0.125, 0x42ff78, 0xc26e3c, 0.38);
  mk(tank, tr(0.15, 0.028, 6, 16), chrome, -0.34, 0.87, 0.36);
  mk(tank, tr(0.15, 0.028, 6, 16), chrome, 0.34, 0.87, 0.36);
  const lever = grp(tank, -0.78, 1.05, 0.2);
  mk(lever, bx(0.36, 0.08, 0.08), chrome, -0.16, 0, 0);

  // Twin Plunger Arms on Copper Pipes
  const armL = grp(tank, -0.84, 0.62, 0.18);
  const armR = grp(tank, 0.84, 0.62, 0.18);
  for (const [ar, s] of [
    [armL, -1],
    [armR, 1],
  ]) {
    mk(ar, cp(0.1, 0.56, 4, 8), copper, s * 0.22, -0.22, 0.2, 0.65, 0, -s * 0.4);
    mk(ar, cy(0.045, 0.045, 0.85, 8), wood, s * 0.42, -0.44, 0.62, PI / 2);
    mk(ar, cn(0.24, 0.28, 12), red, s * 0.42, -0.44, 1.12, -PI / 2);
  }

  const pr = phaseRings(root, 2.0, 1.54, 0x2ce8ff, 0x42ff78);

  return (tm, atk, ph) => {
    const spd = 1 + ph * 0.45;
    const slam = Math.sin(atk * PI);
    const st = Math.sin(tm * 3.2 * spd);
    legL.position.y = 0.72 + Math.max(0, st) * 0.15;
    legR.position.y = 0.72 + Math.max(0, -st) * 0.15;
    body.position.y = Math.abs(st) * 0.08;
    body.rotation.z = st * 0.05;
    // Seat chomp & vortex surge
    const chomp = Math.abs(Math.sin(tm * (4.2 + atk * 10) * spd));
    seat.rotation.x = -0.35 - chomp * (0.28 + slam * 0.55);
    vortex.rotation.y = tm * (4.5 * spd + atk * 14);
    vortex.position.y = 0.68 + slam * 0.22;
    tongue.position.z = 0.46 + slam * 0.52;
    tongue.rotation.x = 1.2 + Math.sin(tm * 12) * 0.25;
    lid.position.y = 1.46 + Math.abs(Math.sin(tm * 8 * spd)) * (0.04 + atk * 0.12);
    lid.rotation.x = -slam * 0.2;
    lever.rotation.z = slam * 0.9;
    armL.rotation.x = -0.15 - slam * 0.95 + Math.sin(tm * 3.5 * spd) * 0.2;
    armR.rotation.x = -0.15 - slam * 0.95 - Math.sin(tm * 3.5 * spd) * 0.2;
    eyes.bl.rotation.z = -0.36 - ph * 0.12;
    eyes.br.rotation.z = 0.36 + ph * 0.12;
    animPhase(pr, tm, ph, atk);
  };
}

// 10: Reality Developer Wizard with Keyboard & Pixel Wand
function b10(root) {
  const robe = mt(0xffffff, 0.55, 0.15, 0x1e1866, 0.35, 'pixel');
  const indigo = mt(0x231b5e, 0.5, 0.2);
  const crt = mt(0x101826, 0.22, 0.5);
  const cyan = mt(0x36f5ff, 0.18, 0.1, 0x22e8ff, 2.0);
  const mag = mt(0xff38c8, 0.18, 0.1, 0xff22b8, 2.0);
  const lime = mt(0x4dff62, 0.18, 0.1, 0x2eff44, 1.9);
  const gold = mt(0xffd438, 0.25, 0.7, 0xffb800, 1.2);
  const white = mt(0xeef4ff, 0.72, 0.05);
  const kbDeck = mt(0x262c3a, 0.4, 0.5);

  const grid = mk(
    root,
    rg(0.75, 1.45, 8),
    mt(0x36f5ff, 0.2, 0.1, 0x36f5ff, 1.5, null, 0.55, true),
    0,
    0.05,
    0,
    -PI / 2,
  );

  const wiz = grp(root, 0, 0.32, 0);
  // Robe cone + orbiting voxel hem blocks
  mk(wiz, cy(0.56, 0.92, 2.12, 8), robe, 0, 1.22, 0);
  mk(wiz, bx(0.32, 1.95, 0.12), mag, 0, 1.28, 0.68);
  const hem = grp(wiz, 0, 0.25, 0);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU;
    mk(hem, bx(0.24, 0.24, 0.24), k % 2 ? cyan : mag, Math.cos(a) * 1.02, (k % 3) * 0.14, Math.sin(a) * 1.02);
  }

  // Giant Mechanical RGB Keyboard slung across torso
  const kb = grp(wiz, 0, 1.66, 0.72, 0.46, 0, -0.18);
  mk(kb, bx(1.56, 0.14, 0.58), kbDeck);
  const kCols = [mag, cyan, cyan, cyan, lime, gold, mag, cyan];
  const kCaps = [];
  for (let i = 0; i < 8; i++) {
    const r = i >> 2;
    const c = i & 3;
    kCaps.push(mk(kb, bx(0.28, 0.1, 0.2), kCols[i], -0.48 + c * 0.32, 0.11, -0.13 + r * 0.26));
  }

  // Head at y = 0.32 + 2.78 = 3.10: CRT Visor + Stepped Voxel Beard + Crooked Wizard Hat
  const head = grp(wiz, 0, 2.78, 0.06);
  mk(head, bx(0.62, 0.58, 0.56), crt, 0, 0, 0);
  mk(head, bx(0.18, 0.09, 0.06), cyan, -0.15, 0.06, 0.3, 0, 0, -0.22);
  mk(head, bx(0.18, 0.09, 0.06), cyan, 0.15, 0.06, 0.3, 0, 0, 0.22);
  // Stepped voxel beard
  mk(head, bx(0.52, 0.18, 0.18), white, 0, -0.34, 0.24);
  mk(head, bx(0.36, 0.18, 0.16), white, 0, -0.5, 0.26);
  mk(head, bx(0.2, 0.16, 0.14), white, 0, -0.66, 0.27);
  // Crooked voxel wizard hat (top <= 3.96)
  const hat = grp(head, 0, 0.32, -0.02, -0.08, 0, 0.14);
  mk(hat, cy(0.68, 0.72, 0.08, 8), indigo);
  mk(hat, cn(0.42, 0.58, 6), indigo, 0, 0.3, 0);
  mk(hat, bx(0.14, 0.14, 0.14), gold, 0.12, 0.58, 0.12);
  mk(hat, bx(0.1, 0.1, 0.1), cyan, -0.22, 0.22, 0.28);

  // Right arm & Pixel Wand
  const armR = grp(wiz, 0.84, 2.15, 0.08);
  mk(armR, cy(0.14, 0.26, 0.68, 6), indigo, 0.16, -0.32, 0.16, 0.55, 0, -0.3);
  const wand = grp(armR, 0.32, -0.46, 0.56);
  mk(wand, bx(0.08, 0.08, 1.05), kbDeck, 0, 0, 0.42);
  const tip = grp(wand, 0, 0, 1.02);
  mk(tip, bx(0.22, 0.22, 0.22), gold);
  const vox = [];
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU;
    vox.push(mk(tip, bx(0.12, 0.12, 0.12), k % 2 ? cyan : mag, Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0));
  }
  const cast = mk(tip, cn(0.28, 0.82, 4), cyan, 0, 0, 0.55, PI / 2);
  cast.visible = false;

  // Left arm typing on keyboard + floating code brackets
  const armL = grp(wiz, -0.84, 2.15, 0.08);
  mk(armL, cy(0.14, 0.26, 0.68, 6), indigo, -0.16, -0.32, 0.22, 0.72, 0, 0.35);
  const shards = grp(wiz, 0, 2.25, 0);
  mk(shards, bx(0.08, 0.42, 0.08), lime, -1.32, 0.22, 0.15, 0, 0, 0.45);
  mk(shards, bx(0.08, 0.42, 0.08), cyan, 1.32, 0.22, 0.15, 0, 0, -0.45);
  mk(shards, bx(0.07, 0.48, 0.07), mag, 0, 0.55, -0.85, 0, 0, 0.32);

  const pr = phaseRings(root, 2.05, 1.56, 0x36f5ff, 0xff38c8);

  return (tm, atk, ph) => {
    const spd = 1 + ph * 0.48;
    const slam = Math.sin(atk * PI);
    wiz.position.y = 0.32 + Math.sin(tm * 2.5 * spd) * 0.15;
    grid.rotation.z = tm * 0.9 * spd;
    hem.rotation.y = tm * 1.8 * spd;
    shards.rotation.y = -tm * (1.4 * spd + atk * 3);
    for (let i = 0; i < kCaps.length; i++) {
      kCaps[i].position.y = 0.11 + (Math.sin(tm * 14 * spd + i * 1.1) > 0.65 ? -0.04 : 0);
    }
    armL.rotation.x = Math.sin(tm * 16 * spd) * 0.14;
    armR.rotation.x = -0.35 - slam * 0.92 + Math.sin(tm * 3 * spd) * 0.18;
    tip.rotation.z = tm * (4.5 * spd + atk * 14);
    for (let i = 0; i < vox.length; i++) {
      const r = 0.26 + slam * 0.22 + ph * 0.06;
      const a = (i / 4) * TAU;
      vox[i].position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
    }
    cast.visible = atk > 0.18;
    if (cast.visible) {
      const cs = 0.6 + atk * 1.05;
      cast.scale.set(cs, cs, cs);
    }
    head.rotation.y = Math.sin(tm * 2.1 * spd) * 0.22;
    hat.rotation.z = 0.14 + Math.sin(tm * 3.5 * spd) * 0.1;
    animPhase(pr, tm, ph, atk);
  };
}

// 11: Tiny Server Hamster Piloting Huge Neon Wheel
function b11(root) {
  const rack = mt(0xffffff, 0.45, 0.55, 0x0c1a2c, 0.35, 'rack');
  const obs = mt(0x1b202c, 0.4, 0.65);
  const cyan = mt(0x28f4ff, 0.18, 0.15, 0x14e4ff, 2.0);
  const mag = mt(0xff2ec4, 0.18, 0.15, 0xff16b4, 2.0);
  const lime = mt(0x4eff66, 0.18, 0.15, 0x26ff44, 1.9);
  const glass = mt(0x98f6ff, 0.1, 0.15, 0x28e8ff, 0.45, null, 0.34, true);
  const fur = mt(0xe89442, 0.82, 0.04);
  const belly = mt(0xfbf1de, 0.85, 0.02);
  const pink = mt(0xf48ba8, 0.72, 0.05);

  const chassis = grp(root, 0, 0, 0);
  // Twin armored fork skids & axle yoke
  for (const s of [-1, 1]) {
    mk(chassis, bx(0.32, 0.22, 1.55), obs, s * 0.98, 0.11, 0);
    mk(chassis, bx(0.24, 1.95, 0.38), obs, s * 0.96, 1.15, 0);
    mk(chassis, cy(0.3, 0.3, 0.22, 14), cyan, s * 0.88, 1.48, 0, 0, 0, PI / 2);
    mk(chassis, cp(0.06, 1.1, 4, 8), mag, s * 0.92, 2.15, -0.25, 0.35, 0, -s * 0.32);
  }
  mk(chassis, cy(0.18, 0.18, 1.88, 12), obs, 0, 1.48, 0, 0, 0, PI / 2);

  // Huge Spinning Neon Server Wheel (center y=1.48, R=1.34 -> y 0.14..2.82)
  const wheel = grp(chassis, 0, 1.48, 0);
  mk(wheel, tr(1.32, 0.095, 10, 32), mag, 0, PI / 2, 0, 1, 1, 1);
  wheel.children[0].position.x = -0.58;
  const rimR = mk(wheel, tr(1.32, 0.095, 10, 32), cyan, 0.58, 0, 0, 0, PI / 2);
  void rimR;
  mk(wheel, tr(0.96, 0.055, 8, 28), obs, -0.54, 0, 0, 0, PI / 2);
  mk(wheel, tr(0.96, 0.055, 8, 28), obs, 0.54, 0, 0, 0, PI / 2);
  // 8 Server-Blade Rungs + 4 Neon Spokes
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    const ry = Math.cos(a) * 1.24;
    const rz = Math.sin(a) * 1.24;
    mk(wheel, bx(1.16, 0.16, 0.28), rack, 0, ry, rz, -a);
    if (k < 4) {
      mk(wheel, bx(0.08, 2.52, 0.08), k % 2 ? cyan : mag, -0.56, 0, 0, a);
      mk(wheel, bx(0.08, 2.52, 0.08), k % 2 ? mag : cyan, 0.56, 0, 0, a);
    }
  }

  // Elevated Panoramic Pilot Cockpit centered around y=3.12!
  const pod = grp(chassis, 0, 2.98, 0.06);
  mk(pod, cy(0.68, 0.58, 0.24, 16), obs, 0, -0.18, 0);
  mk(pod, tr(0.66, 0.045, 6, 22), cyan, 0, -0.06, 0, PI / 2);
  mk(pod, sp(0.64, 16, 12), glass, 0, 0.18, 0);
  const stickL = mk(pod, cy(0.025, 0.025, 0.34, 6), lime, -0.24, 0.08, 0.34, 0.35);
  const stickR = mk(pod, cy(0.025, 0.025, 0.34, 6), lime, 0.24, 0.08, 0.34, 0.35);

  // Tiny Fierce Server Hamster Pilot (head centered right at y = 2.98 + 0.14 = 3.12!)
  const ham = grp(pod, 0, 0.02, 0);
  mk(ham, sp(0.24, 12, 10), fur, 0, 0.02, -0.04, 0, 0, 0, 1.05, 1.0, 1.15);
  mk(ham, sp(0.18, 10, 8), belly, 0, -0.02, 0.09);
  const hHead = grp(ham, 0, 0.16, 0.16);
  mk(hHead, sp(0.2, 12, 10), fur, 0, 0, 0, 0, 0, 0, 1.15, 0.96, 1.02);
  mk(hHead, sp(0.11, 8, 8), belly, -0.14, -0.05, 0.12); // puffy cheeks
  mk(hHead, sp(0.11, 8, 8), belly, 0.14, -0.05, 0.12);
  mk(hHead, sp(0.075, 8, 8), pink, -0.15, 0.18, -0.02); // round ears
  mk(hHead, sp(0.075, 8, 8), pink, 0.15, 0.18, -0.02);
  mk(hHead, sp(0.042, 6, 6), pink, 0, -0.02, 0.2); // tiny nose
  mk(hHead, bx(0.28, 0.08, 0.08), cyan, 0, 0.06, 0.18); // glowing cyber-visor
  const pawL = mk(ham, sp(0.065, 6, 6), pink, -0.18, 0.06, 0.22);
  const pawR = mk(ham, sp(0.065, 6, 6), pink, 0.18, 0.06, 0.22);

  // Twin Side Server-Blade Plasma Pods
  const podL = grp(chassis, -1.32, 2.38, 0.08);
  const podR = grp(chassis, 1.32, 2.38, 0.08);
  const flashes = [];
  for (const [pd, c] of [
    [podL, cyan],
    [podR, mag],
  ]) {
    mk(pd, bx(0.42, 0.56, 0.78), rack);
    mk(pd, cy(0.09, 0.11, 0.58, 10), c, 0, 0, 0.52, PI / 2);
    const fl = mk(pd, cn(0.22, 0.65, 8), lime, 0, 0, 1.06, PI / 2);
    fl.visible = false;
    flashes.push(fl);
  }

  const pr = phaseRings(root, 1.5, 1.58, 0x28f4ff, 0xff2ec4);

  return (tm, atk, ph) => {
    const spd = 1 + ph * 0.55;
    const slam = Math.sin(atk * PI);
    wheel.rotation.x = tm * (4.2 * spd + atk * 14);
    chassis.position.y = Math.abs(Math.sin(tm * 8 * spd)) * 0.06;
    pod.position.y = 2.98 + Math.sin(tm * 10 * spd) * 0.04;
    ham.position.y = 0.02 + Math.abs(Math.sin(tm * 18 * spd)) * 0.06;
    hHead.rotation.y = Math.sin(tm * 4.5 * spd) * 0.24;
    hHead.rotation.x = slam * 0.2;
    pawL.position.y = 0.06 + Math.sin(tm * 22 * spd) * 0.06;
    pawR.position.y = 0.06 - Math.sin(tm * 22 * spd) * 0.06;
    stickL.rotation.x = 0.35 + Math.sin(tm * 14 * spd) * 0.25 + slam * 0.35;
    stickR.rotation.x = 0.35 - Math.sin(tm * 14 * spd) * 0.25 + slam * 0.35;
    podL.position.z = 0.08 - slam * 0.24;
    podR.position.z = 0.08 - slam * 0.24;
    for (let i = 0; i < 2; i++) {
      flashes[i].visible = atk > 0.2;
      if (flashes[i].visible) {
        const fs = 0.65 + atk * 0.9 + 0.2 * Math.sin(tm * 34 + i * 2);
        flashes[i].scale.set(fs, fs, fs);
      }
    }
    animPhase(pr, tm, ph, atk);
  };
}

const BUILDERS = [b0, b1, b2, b3, b4, b5, b6, b7, b8, b9, b10, b11];

import {titan} from './titans.js'
import {extraRig} from './extraRig.js'
export function raidRig(i) {
  if(i>=24)return titan(i-24)
  if(i>=12)return extraRig(i-12)
  const n = Number.isFinite(i) ? Math.floor(i) : 0;
  const idx = ((n % 12) + 12) % 12;
  return buildRig(BUILDERS[idx]);
}
