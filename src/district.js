import * as T from 'three';

const GC = new Map();
const MC = new Map();
const TC = new Map();
const PI = Math.PI;
const TAU = PI * 2;

const geo = (k, fn) => {
  let g = GC.get(k);
  if (!g) {
    g = fn();
    GC.set(k, g);
  }
  return g;
};

const BOX = () => geo('box', () => new T.BoxGeometry(1, 1, 1));
const CYL = (rt = 1, rb = 1, s = 10) => geo(`cyl:${rt}:${rb}:${s}`, () => new T.CylinderGeometry(rt, rb, 1, s));
const SPH = (s = 10) => geo(`sph:${s}`, () => new T.SphereGeometry(1, s, Math.max(6, s >> 1)));
const CONE = (s = 8) => geo(`cone:${s}`, () => new T.ConeGeometry(1, 1, s));
const TOR = (tb = 0.14, s = 18, arc = TAU) =>
  geo(`tor:${tb}:${s}:${arc.toFixed(3)}`, () => new T.TorusGeometry(1, tb, 8, s, arc));
const OCT = () => geo('oct', () => new T.OctahedronGeometry(1, 0));
const ICO = () => geo('ico', () => new T.IcosahedronGeometry(1, 0));
const PLN = () => geo('pln', () => new T.PlaneGeometry(1, 1));

const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];

const tex = (kind, c1, c2, c3 = 0xffffff, rx = 1, ry = 1) => {
  const key = `${kind}:${c1}:${c2}:${c3}:${rx}:${ry}`;
  let t = TC.get(key);
  if (t) return t;
  const n = 32;
  const d = new Uint8Array(n * n * 4);
  const a = rgb(c1);
  const b = rgb(c2);
  const e = rgb(c3);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let col = a;
      if (kind === 'stripe') {
        col = ((x + y) >> 2) & 1 ? a : b;
      } else if (kind === 'hstripe') {
        col = (y >> 2) & 1 ? a : b;
      } else if (kind === 'vstripe') {
        col = (x >> 2) & 1 ? a : b;
      } else if (kind === 'check') {
        col = ((x >> 2) ^ (y >> 2)) & 1 ? a : b;
      } else if (kind === 'win') {
        const ix = x & 7;
        const iy = y & 7;
        if (ix >= 2 && ix <= 5 && iy >= 2 && iy <= 5) {
          col = ((x >> 3) * 7 + (y >> 3) * 13) % 5 === 0 ? e : b;
        }
      } else if (kind === 'shelf') {
        const row = y & 7;
        if (row === 0 || row === 7) col = b;
        else if (x % 6 === 0) col = b;
        else {
          const id = ((x / 6) | 0) + (y >> 3) * 3;
          col = id % 3 === 0 ? a : id % 3 === 1 ? e : rgb(((c1 ^ c3) | 0x404040) & 0xffffff);
        }
      } else if (kind === 'lava') {
        const v = Math.sin(x * 0.42 + Math.sin(y * 0.35) * 2.2) + Math.cos(y * 0.38 - x * 0.2);
        col = v > 1.15 ? e : v > 0.55 ? b : a;
      } else if (kind === 'bingo') {
        const gx = x % 6;
        const gy = y % 6;
        if (gx === 0 || gy === 0 || x >= 30 || y >= 30) col = b;
        else if (x >= 12 && x <= 18 && y >= 12 && y <= 18) col = e;
        else col = (((x / 6) | 0) + ((y / 6) | 0)) & 1 ? a : rgb(0xfefae0);
      } else if (kind === 'meat') {
        const w = Math.sin(x * 0.36 + Math.cos(y * 0.32) * 2.4) + Math.sin((x + y) * 0.25);
        col = w > 1.05 ? e : w > 0.2 ? b : a;
      } else if (kind === 'dots') {
        const dx = (x & 7) - 3.5;
        const dy = (y & 7) - 3.5;
        col = dx * dx + dy * dy < 5.5 ? b : a;
      } else if (kind === 'grass') {
        const band = (x >> 3) & 1 ? a : b;
        col = (x * 17 + y * 31) % 19 === 0 ? e : band;
      } else if (kind === 'brick') {
        const by = y & 7;
        const bx = (x + ((y >> 3) & 1) * 4) & 7;
        col = by === 0 || bx === 0 ? b : (x + y) % 11 === 0 ? e : a;
      }
      const p = (y * n + x) * 4;
      d[p] = col[0];
      d[p + 1] = col[1];
      d[p + 2] = col[2];
      d[p + 3] = 255;
    }
  }
  t = new T.DataTexture(d, n, n, T.RGBAFormat);
  t.wrapS = T.RepeatWrapping;
  t.wrapT = T.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.magFilter = T.NearestFilter;
  t.minFilter = T.LinearFilter;
  if ('colorSpace' in t && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
  t.needsUpdate = true;
  TC.set(key, t);
  return t;
};

const mat = (color, o = {}) => {
  const em = o.em ?? 0;
  const ei = o.ei ?? (em ? 0.85 : 0);
  const r = o.r ?? 0.55;
  const m = o.m ?? 0.1;
  const b = !!o.basic;
  const dbl = !!o.dbl;
  const op = o.op ?? 1;
  const tk = o.tex ? `${o.tex.join(',')}` : '';
  const key = `${color}|${em}|${ei}|${r}|${m}|${b}|${dbl}|${op}|${tk}`;
  let mt = MC.get(key);
  if (mt) return mt;
  const map = o.tex ? tex(...o.tex) : null;
  const cfg = { color };
  if (map) cfg.map = map;
  if (dbl) cfg.side = T.DoubleSide;
  if (op < 1) {
    cfg.transparent = true;
    cfg.opacity = op;
  }
  if (b) {
    mt = new T.MeshBasicMaterial(cfg);
  } else {
    cfg.roughness = r;
    cfg.metalness = m;
    if (em) {
      cfg.emissive = em;
      cfg.emissiveIntensity = ei;
    }
    mt = new T.MeshStandardMaterial(cfg);
  }
  MC.set(key, mt);
  return mt;
};

const glow = (color, op = 1) => mat(color, { basic: true, op });

const perim = (a, rx, rz) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const ax = Math.abs(c);
  const az = Math.abs(s);
  const k = Math.pow(ax * ax * ax * ax + az * az * az * az, -0.25);
  return [c * k * rx, s * k * rz];
};

const makeCtx = () => {
  const root = new T.Group();
  const anims = [];
  let n = 0;
  const add = (p, g, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
    const mesh = new T.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx || 0.01, sy || 0.01, sz || 0.01);
    mesh.rotation.set(rx, ry, rz);
    if (n < 125) {
      (p || root).add(mesh);
      n++;
    }
    return mesh;
  };
  const grp = (p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.rotation.set(rx, ry, rz);
    (p || root).add(g);
    return g;
  };
  const on = (fn) => anims.push(fn);
  const bulbs = (p, count, x0, y0, z0, x1, y1, z1, r, m1, m2, spd = 5) => {
    const list = [];
    for (let k = 0; k < count; k++) {
      const u = count > 1 ? k / (count - 1) : 0.5;
      const b = add(
        p,
        SPH(6),
        k & 1 ? m2 : m1,
        x0 + (x1 - x0) * u,
        y0 + (y1 - y0) * u,
        z0 + (z1 - z0) * u,
        r,
        r,
        r,
      );
      list.push(b);
    }
    on((t) => {
      for (let k = 0; k < list.length; k++) {
        const s = r * (0.72 + 0.42 * Math.sin(t * spd - k * 0.8));
        list[k].scale.set(s, s, s);
      }
    });
  };
  return { root, anims, add, grp, on, bulbs, count: () => n };
};

// 0: Flying multistory shopping mall — escalators & elevators
function d0(c) {
  const { add, grp, on, bulbs } = c;
  const mCream = mat(0xf7f1e3, { r: 0.4 });
  const mTeal = mat(0x1dd3b0, { em: 0x0b5244, ei: 0.35, r: 0.35 });
  const mPink = mat(0xff3e9d, { em: 0x701040, ei: 0.45, r: 0.35 });
  const mYel = mat(0xffd23f, { em: 0x775500, ei: 0.35, r: 0.35 });
  const mStripe = mat(0xffffff, { tex: ['stripe', 0xff3e9d, 0xffd23f, 0xffffff, 4, 1], r: 0.4 });
  const mShop = mat(0xffffff, { tex: ['win', 0x2ec4b6, 0xfff3b0, 0xff6b6b, 3, 2], em: 0x224444, ei: 0.35 });
  const mGlass = mat(0x80ffdb, { op: 0.42, r: 0.1, m: 0.4 });
  const mCyan = glow(0x00f5ff);
  const mHot = glow(0xff4da6);
  const mGold = glow(0xffe066);

  const mall = grp(null, 0, 0, 0);
  on((t) => {
    mall.position.y = Math.sin(t * 0.7) * 0.32;
  });

  // Hero Front Atrium (-Z)
  add(mall, BOX(), mCream, 0, 7, -26.5, 24, 14, 4);
  add(mall, BOX(), mShop, 0, 7.5, -24.3, 21, 11, 0.5);
  for (let fl = 0; fl < 3; fl++) {
    add(mall, BOX(), fl & 1 ? mPink : mTeal, 0, 1.5 + fl * 4.6, -23.5, 25, 0.7, 2.6);
  }
  add(mall, TOR(0.06, 20, PI), mCyan, 0, 13.5, -23.4, 11.5, 7.2, 1);
  add(mall, BOX(), mStripe, 0, 16.5, -23.1, 14, 2.5, 0.8);
  const star = grp(mall, 0, 21.5, -23.2);
  add(star, OCT(), mGold, 0, 0, 0, 2.1, 2.1, 2.1);
  add(star, TOR(0.12, 14), mHot, 0, 0, 0, 2.9, 2.9, 2.9, 0.4, 0, 0);
  on((t) => {
    star.rotation.y = t * 1.4;
    star.rotation.z = Math.sin(t * 2) * 0.25;
  });

  // Thrusters beneath flying atrium
  const flames = [];
  for (let k = -1; k <= 1; k++) {
    add(mall, CYL(1.5, 1.1, 8), mTeal, k * 8, -1.6, -25.5, 1.4, 2.4, 1.4);
    flames.push(add(mall, CONE(8), mCyan, k * 8, -4.4, -25.5, 1.2, 3.4, 1.2, PI, 0, 0));
  }
  on((t) => {
    flames.forEach((f, idx) => {
      const s = 0.8 + 0.35 * Math.sin(t * 14 + idx * 2.1);
      f.scale.set(1.2, 3.4 * s, 1.2);
    });
  });

  // Two Scenic Glass Elevators
  const cabs = [];
  for (const sx of [-7.5, 7.5]) {
    add(mall, BOX(), mGlass, sx, 8, -22, 2.6, 15, 2.2);
    const cab = grp(mall, sx, 2, -22);
    add(cab, BOX(), mYel, 0, 0, 0, 2.1, 2.4, 1.8);
    add(cab, BOX(), mHot, 0, 1.35, 0, 2.2, 0.35, 1.9);
    cabs.push(cab);
  }
  on((t) => {
    cabs[0].position.y = 2.2 + (Math.sin(t * 0.85) * 0.5 + 0.5) * 11.2;
    cabs[1].position.y = 2.2 + (Math.sin(t * 0.85 + PI) * 0.5 + 0.5) * 11.2;
  });

  // Flanking Multistory Shopping Wings & Moving Escalators
  const escSteps = [];
  for (const s of [-1, 1]) {
    for (let fl = 0; fl < 3; fl++) {
      const fy = 0.4 + fl * 4.7;
      add(mall, BOX(), mCream, s * 16.2, fy, 0, 6.2, 0.7, 34);
      add(mall, BOX(), fl & 1 ? mTeal : mPink, s * 13.2, fy + 0.65, 0, 0.4, 0.9, 34);
    }
    add(mall, BOX(), mShop, s * 18.6, 7.5, 0, 1.2, 14, 32);
    for (let b = -1; b <= 1; b++) {
      add(mall, BOX(), mStripe, s * 15.2, 4.1, b * 10, 3.2, 0.8, 5.4, 0, 0, s * 0.25);
      add(mall, BOX(), mYel, s * 15.2, 8.8, b * 10, 3.2, 0.8, 5.4, 0, 0, s * 0.25);
    }
    // Diagonal Escalator Track & Animated Steps
    add(mall, BOX(), mGlass, s * 12.6, 5.2, 0, 0.9, 0.6, 17.5, s * 0.42, 0, 0);
    for (let k = 0; k < 6; k++) {
      const st = add(mall, BOX(), k & 1 ? mYel : mCyan, s * 12.6, 1, 0, 1.15, 0.38, 1.2);
      escSteps.push({ m: st, s, k });
    }
    bulbs(mall, 6, s * 13.1, 14.3, -14, s * 13.1, 14.3, 14, 0.32, mGold, mHot, 6);
  }
  on((t) => {
    for (const e of escSteps) {
      const u = (((e.k / 6 + t * 0.22 * e.s) % 1) + 1) % 1;
      e.m.position.z = -7.5 + u * 15;
      e.m.position.y = e.s > 0 ? 1.2 + u * 8.2 : 9.4 - u * 8.2;
    }
  });

  // Overhead Skylight Vault & Floating Mall Balloons (y >= 15)
  const blns = [];
  for (let z = -14; z <= 14; z += 9.33) {
    add(mall, TOR(0.032, 18, PI), mCream, 0, 14.8, z, 13.5, 5.5, 1);
  }
  for (let k = 0; k < 4; k++) {
    const bx = (k & 1 ? 1 : -1) * (4 + k * 1.4);
    const bz = -12 + k * 8;
    const bg = grp(mall, bx, 17.2, bz);
    add(bg, SPH(8), k & 1 ? mPink : mTeal, 0, 0, 0, 1.25, 1.5, 1.25);
    add(bg, CYL(0.04, 0.04, 5), mGold, 0, -2.1, 0, 1, 1.8, 1);
    blns.push({ g: bg, k });
  }
  on((t) => {
    for (const b of blns) {
      b.g.position.y = 17.2 + Math.sin(t * 1.6 + b.k * 1.5) * 0.85;
      b.g.rotation.z = Math.sin(t * 1.1 + b.k) * 0.14;
    }
  });

  // Back mall archway
  add(mall, BOX(), mTeal, -13.5, 7, 23, 2.2, 14, 2.2);
  add(mall, BOX(), mTeal, 13.5, 7, 23, 2.2, 14, 2.2);
  add(mall, BOX(), mStripe, 0, 14.5, 23, 29, 2.2, 2);
}

// 1: Inside body — heartbeat, veins & teeth
function d1(c) {
  const { add, grp, on } = c;
  const mHeart = mat(0xe61938, { em: 0x6b0818, ei: 0.55, r: 0.35 });
  const mFlesh = mat(0xffffff, { tex: ['meat', 0x9b1024, 0xd62839, 0xff8fa3, 2, 2], r: 0.45 });
  const mGum = mat(0xd9385a, { em: 0x4a0c1d, ei: 0.3, r: 0.35 });
  const mTooth = mat(0xfff7e6, { em: 0x332b1c, ei: 0.2, r: 0.22, m: 0.08 });
  const mArt = mat(0xff2a4b, { em: 0xaa0022, ei: 0.65, r: 0.3 });
  const mVein = mat(0x3b28cc, { em: 0x1e1488, ei: 0.75, r: 0.3 });
  const mBone = mat(0xf4ebe1, { r: 0.4 });
  const mCell = glow(0xff3355);
  const mOxy = glow(0x56cfe1);

  // Colossal Beating Heart (-Z centerpiece)
  const heart = grp(null, 0, 10.5, -27);
  add(heart, SPH(12), mHeart, -1.8, -0.8, 0, 4.4, 5.4, 4.0, 0, 0, 0.25);
  add(heart, SPH(12), mHeart, 2.0, -0.4, 0.3, 4.0, 4.9, 3.8, 0, 0, -0.22);
  add(heart, SPH(10), mGum, -2.5, 3.8, -0.5, 2.7, 2.4, 2.5);
  add(heart, SPH(10), mVein, 2.7, 3.6, -0.5, 2.5, 2.3, 2.4);
  add(heart, TOR(0.24, 16, PI), mArt, 0.3, 4.4, 0, 3.8, 3.8, 3.8, 0, 0.2, 0);
  add(heart, CYL(0.9, 1.1, 8), mArt, -1.8, 8.2, 0, 1, 3.2, 1, 0, 0, 0.2);
  add(heart, CYL(0.8, 1.0, 8), mVein, 2.6, 8.0, -0.5, 1, 3.2, 1, 0, 0, -0.2);
  add(heart, TOR(0.08, 16), mCell, 0, -0.5, 0.4, 5.6, 5.6, 5.6, 0.45, 0.3, 0);

  // Giant Front Teeth Archway (z = -20.8)
  const lowJaw = grp(null, 0, 0, -20.8);
  const upJaw = grp(null, 0, 15.8, -20.8);
  add(lowJaw, BOX(), mGum, 0, 0.6, 0, 23, 1.4, 2.6);
  add(upJaw, BOX(), mGum, 0, 0.8, 0, 23, 1.6, 2.6);
  for (let k = 0; k < 8; k++) {
    const tx = -9.4 + k * 2.68;
    const h = 2.0 + (k === 1 || k === 6 ? 0.9 : 0);
    add(lowJaw, CYL(0.75, 1.0, 7), mTooth, tx, 1.6 + h * 0.5, 0.2, 1.0, h, 1.0);
    add(upJaw, CYL(1.0, 0.72, 7), mTooth, tx, -0.7 - h * 0.5, 0.2, 1.0, h, 1.0);
  }

  // Ribcage Walls, Pulsing Veins & Streaming Blood Cells
  const cells = [];
  const villi = [];
  for (const s of [-1, 1]) {
    add(null, BOX(), mFlesh, s * 18.5, 7.5, 0, 2.4, 18, 38);
    // Main pulsing artery & vein pipes
    add(null, CYL(0.75, 0.75, 8), mArt, s * 13.8, 3.2, 0, 1, 36, 1, PI / 2, 0, 0);
    add(null, CYL(0.65, 0.65, 8), mVein, s * 14.5, 7.5, 0, 1, 36, 1, PI / 2, 0, 0);
    for (let k = 0; k < 5; k++) {
      const z = -14 + k * 7;
      add(null, CYL(0.55, 0.65, 8), mBone, s * 13.3, 6.8, z, 1, 13.8, 1, 0, 0, s * -0.06);
      const v = add(null, CONE(7), mGum, s * 15.6, 1.8, z + 3, 1.1, 3.8, 1.1, 0, 0, s * 0.55);
      villi.push({ m: v, s, k });
      const c1 = add(null, TOR(0.32, 10), mCell, s * 12.9, 3.2, z, 0.65, 0.65, 0.65, 0, PI / 2, 0);
      const c2 = add(null, TOR(0.32, 10), mOxy, s * 13.5, 7.5, z, 0.58, 0.58, 0.58, 0, PI / 2, 0);
      cells.push({ m: c1, dir: 1, z0: z, s }, { m: c2, dir: -1, z0: z, s });
    }
    // Giant side molars
    for (let k = -1; k <= 1; k++) {
      add(null, CYL(1.4, 1.1, 8), mTooth, s * 16.5, 11.2, k * 11, 1.2, 3.2, 1.2, 0, 0, s * 0.35);
    }
  }

  // Overhead Ribcage Vault (y >= 13.5)
  const ribs = [];
  for (let z = -14; z <= 14; z += 7) {
    const rb = add(null, TOR(0.042, 18, PI), mBone, 0, 13.8, z, 13.6, 5.8, 1);
    ribs.push(rb);
  }
  add(null, CYL(0.45, 0.45, 8), mArt, -4.5, 19.2, 0, 1, 38, 1, PI / 2, 0, 0);
  add(null, CYL(0.45, 0.45, 8), mVein, 4.5, 19.2, 0, 1, 38, 1, PI / 2, 0, 0);
  // Back muscular sphincter valve
  add(null, TOR(0.18, 16), mFlesh, 0, 9, 25, 11.5, 9.5, 2.5);

  on((t) => {
    const cyc = (t * 1.35) % 1;
    const lub = Math.exp(-Math.pow((cyc - 0.14) * 14, 2));
    const dub = Math.exp(-Math.pow((cyc - 0.34) * 16, 2)) * 0.72;
    const beat = 1 + (lub + dub) * 0.19;
    heart.scale.set(beat, beat * 1.02, beat);
    upJaw.position.y = 15.8 - (lub + dub) * 0.65;
    lowJaw.position.y = (lub + dub) * 0.35;
    for (let k = 0; k < ribs.length; k++) {
      const b = 1 + Math.sin(t * 1.8 + k * 0.4) * 0.035;
      ribs[k].scale.set(13.6 * b, 5.8 * b, 1);
    }
    for (const bc of cells) {
      const z = ((((bc.z0 + t * 8.5 * bc.dir + 18) % 36) + 36) % 36) - 18;
      bc.m.position.z = z;
      bc.m.rotation.z = t * 3.5;
    }
    for (const v of villi) {
      v.m.rotation.z = v.s * (0.55 + Math.sin(t * 2.4 + v.k) * 0.22);
    }
  });
}

// 2: Infinite supermarket shelves
function d2(c) {
  const { add, grp, on } = c;
  const mRed = mat(0xe63946, { em: 0x550810, ei: 0.35, r: 0.4 });
  const mYel = mat(0xffbe0b, { em: 0x664400, ei: 0.4, r: 0.35 });
  const mBlue = mat(0x118ab2, { em: 0x063647, ei: 0.35, r: 0.4 });
  const mMint = mat(0x06d6a0, { em: 0x024432, ei: 0.35, r: 0.4 });
  const mOrg = mat(0xfb5607, { em: 0x602000, ei: 0.35, r: 0.4 });
  const mWht = mat(0xf1faee, { r: 0.45 });
  const mSteel = mat(0xadb5bd, { r: 0.35, m: 0.55 });
  const mShelf1 = mat(0xffffff, { tex: ['shelf', 0xe63946, 0x2b2d42, 0xffbe0b, 3, 2], r: 0.45 });
  const mShelf2 = mat(0xffffff, { tex: ['shelf', 0x06d6a0, 0x2b2d42, 0xfb5607, 3, 2], r: 0.45 });
  const mCanLbl = mat(0xffffff, { tex: ['hstripe', 0xe63946, 0xf8f9fa, 0xffbe0b, 2, 2], r: 0.35 });
  const mGlowW = glow(0xfffbe6);
  const mGlowY = glow(0xffd60a);

  // Hero Front Endcap Megastructure (-Z)
  add(null, BOX(), mRed, 0, 8, -26, 22, 16, 4.5);
  add(null, BOX(), mShelf1, 0, 6.5, -23.5, 19, 12, 0.8);
  // Giant Spinning Soup Can Monument
  const can = grp(null, 0, 12.2, -22.2);
  add(can, CYL(3.1, 3.1, 14), mCanLbl, 0, 0, 0, 1, 7.2, 1);
  add(can, CYL(3.25, 3.25, 14), mSteel, 0, 3.7, 0, 1, 0.35, 1);
  add(can, CYL(3.25, 3.25, 14), mSteel, 0, -3.7, 0, 1, 0.35, 1);
  on((t) => {
    can.rotation.y = t * 1.1;
  });

  // Giant Price Tag Arch & Receding Infinite Aisles
  add(null, BOX(), mYel, -12.8, 9, -22.5, 1.8, 18, 1.8);
  add(null, BOX(), mYel, 12.8, 9, -22.5, 1.8, 18, 1.8);
  add(null, BOX(), mRed, 0, 18.2, -22.5, 28, 2.8, 1.6);
  const star = add(null, OCT(), mGlowY, 0, 21.8, -22.5, 2.6, 2.6, 0.9);
  on((t) => {
    star.rotation.z = t * 1.8;
  });
  for (let k = 0; k < 4; k++) {
    const s = k < 2 ? -1 : 1;
    add(null, BOX(), k & 1 ? mBlue : mMint, s * (16 + (k & 1) * 7), 12, -31 - (k & 1) * 5, 4.5, 24, 10);
  }

  // Flanking Towering Supermarket Shelf Aisles + Overhead Moving Carts
  const carts = [];
  const signs = [];
  const prods = [mRed, mYel, mBlue, mMint, mOrg];
  for (const s of [-1, 1]) {
    add(null, BOX(), mWht, s * 17.5, 8.5, 0, 3.2, 17, 36);
    for (let lv = 0; lv < 4; lv++) {
      const y = 1.6 + lv * 3.8;
      add(null, BOX(), mSteel, s * 14.8, y, 0, 3.6, 0.35, 35);
      add(null, BOX(), mYel, s * 13.0, y, 0, 0.25, 0.45, 35);
      add(null, BOX(), lv & 1 ? mShelf2 : mShelf1, s * 15.1, y + 1.6, 0, 2.6, 2.9, 34);
    }
    // Giant protruding cereal boxes & jugs
    for (let k = 0; k < 4; k++) {
      const z = -12 + k * 8;
      add(null, BOX(), prods[(k + (s > 0 ? 2 : 0)) % 5], s * 13.6, 3.4 + (k & 1) * 3.8, z, 1.4, 2.6, 2.0);
    }
    // Hanging Aisle Signs (y >= 13.8)
    for (let k = -1; k <= 1; k++) {
      const sg = add(null, BOX(), k & 1 ? mBlue : mRed, s * 12.6, 14.2, k * 10, 0.5, 1.8, 3.8);
      signs.push({ m: sg, k, s });
    }
    // Overhead Rail & Gliding Shopping Cart (y = 15.2)
    add(null, BOX(), mSteel, s * 13.4, 15.6, 0, 0.4, 0.4, 38);
    const cg = grp(null, s * 13.4, 14.3, 0);
    add(cg, BOX(), mSteel, 0, 0, 0, 1.6, 1.2, 2.4);
    add(cg, BOX(), mOrg, 0, 0.7, 0, 1.3, 0.9, 1.7);
    add(cg, BOX(), mRed, 0, 0.8, -1.25 * s, 1.7, 0.25, 0.25);
    carts.push({ g: cg, s });
  }

  // Overhead Fluorescent Light Banks & Promo Starbursts (y >= 16.5)
  const tubes = [];
  for (let z = -14; z <= 14; z += 7) {
    add(null, BOX(), mSteel, 0, 17.8, z, 20, 0.45, 1.1);
    tubes.push(add(null, BOX(), mGlowW, 0, 17.45, z, 19.2, 0.22, 0.65));
  }
  const promo = [];
  for (let k = -1; k <= 1; k += 2) {
    promo.push(add(null, OCT(), mGlowY, k * 5.5, 15.6, -4, 1.4, 1.4, 0.5));
  }

  // Back checkout header
  add(null, BOX(), mMint, 0, 15.2, 23, 28, 2.2, 1.6);

  on((t) => {
    for (const ct of carts) {
      ct.g.position.z = ((((t * 7.5 * ct.s + 18) % 36) + 36) % 36) - 18;
      ct.g.rotation.z = Math.sin(t * 4 + ct.s) * 0.08;
    }
    for (const sg of signs) {
      sg.m.rotation.z = Math.sin(t * 1.9 + sg.k * 1.4) * 0.1;
    }
    for (let k = 0; k < promo.length; k++) {
      promo[k].rotation.y = t * 2.2 * (k ? 1 : -1);
    }
    tubes[2].visible = Math.sin(t * 23) > -0.82;
  });
}

// 3: Tilting sinking ship & ocean
function d3(c) {
  const { add, grp, on } = c;
  const mHull = mat(0x1d2430, { r: 0.5, m: 0.25 });
  const mRed = mat(0xd62828, { em: 0x450808, ei: 0.3, r: 0.45 });
  const mDeck = mat(0xf4f1de, { r: 0.45 });
  const mWin = mat(0xffffff, { tex: ['win', 0x1d2430, 0xffe66d, 0x90e0ef, 4, 2], em: 0x332c10, ei: 0.45 });
  const mSea = mat(0x0077b6, { em: 0x003050, ei: 0.35, r: 0.25 });
  const mFoam = mat(0x90e0ef, { em: 0x357a8a, ei: 0.35, r: 0.3 });
  const mBuoy = mat(0xffffff, { tex: ['stripe', 0xf77f00, 0xffffff, 0xffffff, 4, 1], r: 0.4 });
  const mSmoke = mat(0xdbe2ef, { op: 0.85, r: 0.8 });
  const mWarn = glow(0xff595e);
  const mGold = mat(0xe9c46a, { r: 0.3, m: 0.6 });

  // Colossal Tilting Sinking Ocean Liner (-Z centerpiece)
  const ship = grp(null, 0, 2.5, -27.5, 0.26, 0.14, 0.28);
  add(ship, BOX(), mHull, 0, 1.5, 0, 26, 7, 9);
  add(ship, BOX(), mRed, 0, -2.5, 0, 25, 2.5, 8.6);
  add(ship, BOX(), mWin, 0, 7.2, 0.3, 21, 5.2, 7.4);
  add(ship, BOX(), mDeck, 0, 11.2, 0.6, 15, 3.2, 5.8);
  add(ship, BOX(), mDeck, -6.5, 13.6, 1.0, 5.2, 2.4, 4.4);
  // 3 Iconic Striped Smokestacks + Animated Smoke Puffs
  const smokes = [];
  for (let k = -1; k <= 1; k++) {
    const fx = k * 5.2 + 1.5;
    add(ship, CYL(1.3, 1.5, 10), mRed, fx, 15.6, -0.5, 1, 6.2, 1);
    add(ship, CYL(1.35, 1.35, 10), mHull, fx, 18.2, -0.5, 1, 1.4, 1);
    for (let p = 0; p < 3; p++) {
      const sm = add(ship, SPH(7), mSmoke, fx, 19.5, -0.5, 1.2, 1.2, 1.2);
      smokes.push({ m: sm, fx, p, k });
    }
  }
  const radar = add(ship, BOX(), mGold, -6.5, 16.2, 1.0, 3.2, 0.5, 0.4);
  const beacon = add(ship, SPH(6), mWarn, -6.5, 17.5, 1.0, 0.7, 0.7, 0.7);

  // Rolling Arcade Ocean Waves (strictly outside court!)
  const waves = [];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const z = -15 + k * 6;
      const w = add(null, BOX(), k & 1 ? mSea : mFoam, s * 16.8, -1.2, z, 9.2, 2.6, 5.6);
      waves.push({ m: w, ph: k * 0.9 + (s > 0 ? 1.5 : 0), y0: -1.2 });
    }
    // Tilted Deck Cranes & Bobbing Lifeboats/Buoys
    add(null, BOX(), mDeck, s * 15.5, 4.5, -10, 3.2, 9, 4.2, 0.2, 0, s * -0.22);
    add(null, BOX(), mHull, s * 15.8, 3.8, 10, 3.6, 7.5, 5.0, -0.18, 0, s * 0.24);
    const lb = grp(null, s * 13.5, 0.5, 2);
    add(lb, BOX(), mDeck, 0, 0, 0, 2.0, 1.2, 4.8);
    add(lb, BOX(), mRed, 0, 0.7, 0, 1.8, 0.35, 4.4);
    waves.push({ m: lb, ph: s * 2.1, y0: 0.6, rock: true });
    for (const bz of [-6, 13]) {
      const by = add(null, TOR(0.32, 12), mBuoy, s * 13.2, 0.6, bz, 1.35, 1.35, 1.35, PI / 2, 0, 0);
      waves.push({ m: by, ph: bz * 0.4, y0: 0.7, rock: true });
    }
  }
  for (let k = -2; k <= 2; k++) {
    const wf = add(null, BOX(), k & 1 ? mFoam : mSea, k * 6.5, -1.0, -21.5, 6.2, 2.6, 4.4);
    waves.push({ m: wf, ph: k * 0.8, y0: -1.0 });
    const wb = add(null, BOX(), k & 1 ? mSea : mFoam, k * 6.5, -1.0, 22.5, 6.2, 2.6, 4.8);
    waves.push({ m: wb, ph: k * 0.8 + 2, y0: -1.0 });
  }

  // Circling Arcade Seagulls Overhead (y >= 15)
  const gulls = [];
  for (let k = 0; k < 5; k++) {
    const gg = grp(null, 0, 16.5 + (k % 3) * 1.4, 0);
    const lw = add(gg, BOX(), mDeck, -0.75, 0, 0, 1.4, 0.14, 0.45);
    const rw = add(gg, BOX(), mDeck, 0.75, 0, 0, 1.4, 0.14, 0.45);
    gulls.push({ g: gg, lw, rw, k });
  }

  on((t) => {
    ship.rotation.z = 0.28 + Math.sin(t * 0.85) * 0.08;
    ship.rotation.x = 0.26 + Math.cos(t * 0.65) * 0.05;
    ship.position.y = 2.5 + Math.sin(t * 0.9) * 0.7;
    radar.rotation.y = t * 3.4;
    beacon.visible = Math.sin(t * 8) > 0;
    for (const sm of smokes) {
      const u = (((t * 0.45 + sm.p * 0.33 + sm.k * 0.17) % 1) + 1) % 1;
      sm.m.position.set(sm.fx + u * 3.2, 19.2 + u * 7.5, -0.5 - u * 2.5);
      const sc = 0.9 + u * 1.9;
      sm.m.scale.set(sc, sc, sc);
    }
    for (const w of waves) {
      w.m.position.y = w.y0 + Math.sin(t * 2.2 + w.ph) * 0.85;
      if (w.rock) {
        w.m.rotation.z = Math.sin(t * 2.4 + w.ph) * 0.22;
        w.m.rotation.x = (w.m.geometry === TOR(0.32, 12) ? PI / 2 : 0) + Math.cos(t * 1.9 + w.ph) * 0.15;
      }
    }
    for (const gl of gulls) {
      const a = t * 0.55 + gl.k * (TAU / 5);
      gl.g.position.x = Math.cos(a) * 12.5;
      gl.g.position.z = Math.sin(a) * 16.5;
      gl.g.rotation.y = -a;
      const fl = Math.sin(t * 9 + gl.k * 2) * 0.45;
      gl.lw.rotation.z = fl;
      gl.rw.rotation.z = -fl;
    }
  });
}

// 4: Spiral giant toilet bowl
function d4(c) {
  const { add, grp, on, bulbs } = c;
  const mPorc = mat(0xf8fbff, { r: 0.18, m: 0.05 });
  const mWater = mat(0x00bbf9, { em: 0x005588, ei: 0.45, r: 0.2 });
  const mFoam = mat(0x9bf6ff, { em: 0x3399aa, ei: 0.45, r: 0.25 });
  const mTile = mat(0xffffff, { tex: ['check', 0x2ec4b6, 0xe0fbfc, 0xffffff, 4, 3], r: 0.35 });
  const mChrome = mat(0xdce3ea, { r: 0.15, m: 0.85 });
  const mDuck = mat(0xffd166, { em: 0x664400, ei: 0.25, r: 0.35 });
  const mBeak = mat(0xff6b35, { r: 0.4 });
  const mPlung = mat(0xe63946, { r: 0.45 });
  const mWood = mat(0xc68b59, { r: 0.6 });
  const mBulb = glow(0xfff3b0);

  // Monumental Porcelain Cistern Tank & Animated Chrome Flush Handle (-Z)
  add(null, BOX(), mPorc, 0, 11, -28.5, 24, 22, 6.5);
  add(null, BOX(), mPorc, 0, 22.5, -28.5, 26, 1.8, 7.6);
  // Upright Open Giant Toilet Seat Lid
  add(null, TOR(0.14, 20), mPorc, 0, 12.2, -23.6, 10.2, 10.5, 1.4);
  const lever = grp(null, -12.4, 19.2, -25.2);
  add(lever, CYL(0.45, 0.45, 8), mChrome, 0, 0, 0, 1, 1.2, 1, 0, 0, PI / 2);
  add(lever, BOX(), mChrome, -2.2, 0, 0.4, 4.4, 0.75, 0.85);
  on((t) => {
    const cyc = (t * 0.4) % 1;
    lever.rotation.x = cyc < 0.18 ? Math.sin((cyc / 0.18) * PI) * 0.75 : 0;
  });

  // Giant Plunger & Giant Spinning Toilet Paper Mega-Roll
  add(null, CYL(0.45, 0.45, 8), mWood, -16.2, 11, -22.5, 1, 16, 1, 0, 0, 0.12);
  add(null, SPH(10), mPlung, -17.1, 2.2, -22.5, 3.0, 2.6, 3.0);
  const tp = grp(null, 16.5, 10.5, -22.5);
  add(tp, CYL(3.1, 3.1, 12), mPorc, 0, 0, 0, 1, 5.2, 1, 0, 0, PI / 2);
  add(tp, CYL(1.1, 1.1, 10), mWood, 0, 0, 0, 1, 5.4, 1, 0, 0, PI / 2);
  add(null, BOX(), mPorc, 16.5, 5.2, -20.2, 5.0, 9.5, 0.25);
  on((t) => {
    tp.rotation.x = t * 1.6;
  });

  // Giant Curved Porcelain Bowl Rim & Bathroom Tile Walls (outside court!)
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU;
    const [px, pz] = perim(a, 16.4, 24.4);
    const yaw = Math.atan2(px, pz);
    add(null, BOX(), mPorc, px, 2.4, pz, 8.8, 5.5, 2.2, 0, yaw, 0);
    add(null, BOX(), mPorc, px * 0.94, 5.5, pz * 0.95, 9.2, 1.4, 2.8, 0, yaw, 0);
  }
  for (const s of [-1, 1]) {
    add(null, BOX(), mTile, s * 22, 10, 0, 1.4, 24, 44);
    bulbs(null, 5, s * 15.2, 15.2, -14, s * 15.2, 15.2, 14, 0.65, mBulb, mFoam, 4);
  }

  // Swirling Perimeter Vortex Flush Stream + Bubbles + Bobbing Rubber Duckies
  const swirl = [];
  for (let k = 0; k < 16; k++) {
    const m = add(null, BOX(), k & 1 ? mWater : mFoam, 14, 0, 0, 2.0, 1.1, 5.2);
    swirl.push({ m, a0: (k / 16) * TAU, r: 14.3, rz: 22.4, y0: -0.4 + (k % 3) * 0.9 });
  }
  const bubs = [];
  for (let k = 0; k < 8; k++) {
    const b = add(null, SPH(7), mFoam, 14, 2, 0, 0.85, 0.85, 0.85);
    bubs.push({ m: b, k });
  }
  const ducks = [];
  for (let k = 0; k < 4; k++) {
    const dg = grp(null, 14, 1.2, 0);
    add(dg, SPH(8), mDuck, 0, 0, 0, 1.35, 1.05, 1.65);
    add(dg, SPH(8), mDuck, 0, 1.15, 0.85, 0.82, 0.82, 0.82);
    add(dg, CONE(6), mBeak, 0, 1.05, 1.75, 0.42, 0.85, 0.42, PI / 2, 0, 0);
    ducks.push({ g: dg, a0: (k / 4) * TAU });
  }

  // Overhead Spinning Exhaust Fan (y = 18.5)
  const fan = grp(null, 0, 18.5, -2);
  add(fan, TOR(0.06, 18), mChrome, 0, 0, 0, 8.2, 8.2, 1, PI / 2, 0, 0);
  add(fan, CYL(1.3, 1.3, 8), mChrome, 0, 0, 0, 1, 0.8, 1);
  for (let k = 0; k < 4; k++) {
    add(fan, BOX(), mPorc, 0, 0, 0, 14.5, 0.28, 1.6, 0.2, (k * PI) / 4, 0);
  }

  on((t) => {
    fan.rotation.y = t * 2.2;
    for (const w of swirl) {
      const a = w.a0 + t * 0.72;
      const [px, pz] = perim(a, w.r, w.rz);
      const [nx, nz] = perim(a + 0.08, w.r, w.rz);
      w.m.position.set(px, w.y0 + Math.sin(t * 3 + w.a0 * 2) * 0.55, pz);
      w.m.rotation.y = Math.atan2(nx - px, nz - pz);
    }
    for (const d of ducks) {
      const a = d.a0 + t * 0.52;
      const [px, pz] = perim(a, 13.8, 21.8);
      const [nx, nz] = perim(a + 0.08, 13.8, 21.8);
      d.g.position.set(px, 1.2 + Math.sin(t * 3.5 + d.a0) * 0.45, pz);
      d.g.rotation.y = Math.atan2(nx - px, nz - pz);
      d.g.rotation.z = Math.sin(t * 4 + d.a0) * 0.16;
    }
    for (const b of bubs) {
      const a = b.k * 0.8 + t * 0.45;
      const [px, pz] = perim(a, 14.0, 22.0);
      const u = (((t * 0.35 + b.k * 0.13) % 1) + 1) % 1;
      b.m.position.set(px, 1.5 + u * 11, pz);
      const sc = 0.55 + Math.sin(u * PI) * 0.65;
      b.m.scale.set(sc, sc, sc);
    }
  });
}

// 5: Suburban neighborhood — lawns & houses
function d5(c) {
  const { add, grp, on } = c;
  const mLawn = mat(0xffffff, { tex: ['grass', 0x38b000, 0x70e000, 0x9ef01a, 4, 6], r: 0.75 });
  const mRoof = mat(0xe76f51, { r: 0.6 });
  const mRoof2 = mat(0x457b9d, { r: 0.55 });
  const mYel = mat(0xffd166, { r: 0.5 });
  const mPink = mat(0xff70a6, { r: 0.5 });
  const mBlue = mat(0x4cc9f0, { r: 0.5 });
  const mMint = mat(0x80ed99, { r: 0.5 });
  const mWht = mat(0xffffff, { r: 0.4 });
  const mWin = mat(0xffffff, { tex: ['win', 0x2b2d42, 0xffe66d, 0xffffff, 2, 2], em: 0x443300, ei: 0.45 });
  const mTree = mat(0x2b9348, { r: 0.6 });
  const mTrunk = mat(0x7f4f24, { r: 0.75 });
  const mRed = mat(0xe63946, { r: 0.45 });
  const mSun = glow(0xffea00);
  const mDrop = glow(0x90e0ef);

  // Hero Cul-de-Sac Colonial Mega-House (-Z)
  add(null, BOX(), mLawn, 0, -0.4, -27, 38, 0.8, 13);
  add(null, BOX(), mYel, 0, 5.2, -27.5, 16, 10.4, 8.5);
  add(null, CONE(4), mRoof, 0, 13.4, -27.5, 12.2, 6.2, 7.6, 0, PI / 4, 0);
  add(null, BOX(), mWin, 0, 5.6, -23.1, 12.5, 6.6, 0.4);
  add(null, BOX(), mRed, 0, 2.3, -22.8, 2.6, 4.6, 0.4);
  add(null, BOX(), mWht, -3.2, 3.0, -21.8, 0.6, 6, 0.6);
  add(null, BOX(), mWht, 3.2, 3.0, -21.8, 0.6, 6, 0.6);
  add(null, BOX(), mWht, 0, 6.2, -21.8, 8.2, 0.8, 2.4);
  // Chimney + Animated Smoke Puffs
  add(null, BOX(), mRoof, 5.2, 13.5, -26.5, 1.8, 5.5, 1.8);
  const puffs = [];
  for (let k = 0; k < 4; k++) {
    puffs.push(add(null, SPH(7), mWht, 5.2, 17, -26.5, 1.1, 1.1, 1.1));
  }
  const vane = add(null, BOX(), mRed, 0, 17.1, -27.5, 3.0, 0.45, 0.25);

  // Suburban Water Tower behind roofline
  add(null, CYL(3.4, 3.4, 10), mBlue, 13.5, 19.5, -31, 1, 5.2, 1);
  add(null, CONE(10), mWht, 13.5, 23.4, -31, 3.8, 2.8, 3.8);
  add(null, CYL(0.45, 0.55, 6), mWht, 12.0, 12, -31, 1, 12, 1, 0, 0, -0.1);
  add(null, CYL(0.45, 0.55, 6), mWht, 15.0, 12, -31, 1, 12, 1, 0, 0, 0.1);

  // Flanking Neighborhood Houses, Lawns, Picket Fences & Sprinklers
  const houseCols = [mPink, mBlue, mMint, mYel, mPink, mBlue];
  const drops = [];
  const pins = [];
  for (const s of [-1, 1]) {
    add(null, BOX(), mLawn, s * 17.5, -0.4, 0, 11, 0.8, 38);
    add(null, BOX(), mWht, s * 12.2, 0.8, 0, 0.35, 1.6, 36);
    for (let k = 0; k < 3; k++) {
      const z = -12 + k * 12;
      const col = houseCols[k + (s > 0 ? 3 : 0)];
      add(null, BOX(), col, s * 17.6, 3.8, z, 6.2, 7.6, 8.2);
      add(null, CONE(4), k & 1 ? mRoof2 : mRoof, s * 17.6, 9.6, z, 5.4, 4.2, 6.6, 0, PI / 4, 0);
      add(null, BOX(), mWin, s * 14.4, 4.2, z, 0.3, 4.8, 5.6);
      // Lollipop Trees
      add(null, CYL(0.42, 0.52, 6), mTrunk, s * 13.6, 2.4, z + 5.8, 1, 4.8, 1);
      add(null, SPH(8), mTree, s * 13.6, 5.8, z + 5.8, 2.0, 2.2, 2.0);
    }
    // Red Mailbox + Spinning Lawn Pinwheel + Animated Sprinkler
    add(null, BOX(), mRed, s * 12.7, 1.8, -5.5, 0.7, 0.7, 1.2);
    const pw = add(null, OCT(), mPink, s * 12.9, 2.5, 6.5, 0.9, 0.9, 0.25);
    pins.push(pw);
    for (let d = 0; d < 4; d++) {
      drops.push({ m: add(null, SPH(6), mDrop, s * 13.6, 1.2, 0, 0.32, 0.32, 0.32), s, d });
    }
  }

  // Cartoon Clouds & Beaming Sun Overhead (y >= 16)
  const clouds = [];
  for (let k = 0; k < 4; k++) {
    const cg = grp(null, -12 + k * 8, 18.2 + (k & 1) * 1.5, -14 + k * 8);
    add(cg, SPH(7), mWht, 0, 0, 0, 2.6, 1.5, 1.8);
    add(cg, SPH(7), mWht, -2.0, -0.2, 0, 1.8, 1.2, 1.5);
    add(cg, SPH(7), mWht, 2.1, -0.2, 0, 1.9, 1.2, 1.5);
    clouds.push({ g: cg, k });
  }
  const sun = grp(null, -12, 22, -26);
  add(sun, SPH(10), mSun, 0, 0, 0, 3.2, 3.2, 3.2);
  add(sun, TOR(0.1, 14), mYel, 0, 0, 0, 4.4, 4.4, 1);

  on((t) => {
    vane.rotation.y = Math.sin(t * 1.4) * 1.1;
    sun.rotation.z = t * 0.5;
    for (let k = 0; k < puffs.length; k++) {
      const u = (((t * 0.35 + k * 0.25) % 1) + 1) % 1;
      puffs[k].position.set(5.2 + u * 2.5, 16.6 + u * 6.5, -26.5);
      const sc = 0.7 + u * 1.5;
      puffs[k].scale.set(sc, sc, sc);
    }
    for (const p of pins) p.rotation.z = t * 5.2;
    for (const dr of drops) {
      const u = (((t * 1.1 + dr.d * 0.25) % 1) + 1) % 1;
      const a = Math.sin(t * 2.2) * 0.9;
      dr.m.position.set(dr.s * (13.4 + u * 3.0), 0.6 + Math.sin(u * PI) * 3.8, Math.sin(a) * u * 3.5);
    }
    for (const cl of clouds) {
      cl.g.position.x = ((((-16 + cl.k * 10 + t * 1.4 + 24) % 48) + 48) % 48) - 24;
    }
  });
}

// 6: Volcano lava eruption
function d6(c) {
  const { add, grp, on } = c;
  const mRock = mat(0x241e29, { r: 0.85 });
  const mChar = mat(0x3a3240, { r: 0.8 });
  const mLava = mat(0xffffff, {
    tex: ['lava', 0x221018, 0xff4d00, 0xffea00, 2, 3],
    em: 0xcc2900,
    ei: 0.85,
    r: 0.35,
  });
  const mMagma = glow(0xff5500);
  const mCore = glow(0xffea00);
  const mAsh = mat(0x4a3b52, { em: 0x330812, ei: 0.3, r: 0.9 });
  const mWarn = glow(0xff0040);

  // Towering Front Volcano Caldera (-Z)
  add(null, CONE(10), mRock, 0, 12.5, -28.5, 16.5, 25, 13.5);
  add(null, CYL(4.6, 5.8, 10), mChar, 0, 22.8, -28.5, 1, 3.2, 1);
  add(null, CYL(3.9, 3.9, 10), mCore, 0, 24.1, -28.5, 1, 0.7, 1);
  // Flowing Lava Fissure Cascades
  for (let k = -1; k <= 1; k++) {
    add(null, BOX(), mLava, k * 4.2, 11.2, -23.2, 2.2, 22, 1.4, -0.35, k * 0.25, k * -0.18);
  }
  add(null, BOX(), mLava, 0, -0.6, -23.5, 26, 1.2, 7.2);

  // Eruption Fountain & Parabolic Ballistic Lava Bombs
  const jet = add(null, CYL(2.2, 3.4, 8), mMagma, 0, 27.5, -28.5, 1, 7.5, 1);
  const bombs = [];
  for (let k = 0; k < 8; k++) {
    const bm = add(null, OCT(), k & 1 ? mCore : mMagma, 0, 24, -28.5, 1.0, 1.0, 1.0);
    bombs.push({ m: bm, k, s: k & 1 ? 1 : -1 });
  }
  const ash = [];
  for (let k = 0; k < 5; k++) {
    ash.push(add(null, ICO(), mAsh, 0, 26, -28.5, 2.6, 2.0, 2.6));
  }

  // Flanking Hexagonal Basalt Columns, Lava Rivers & Erupting Geysers
  const geysers = [];
  const beacons = [];
  for (const s of [-1, 1]) {
    add(null, BOX(), mLava, s * 13.4, -0.6, 0, 2.8, 1.2, 38);
    for (let k = 0; k < 6; k++) {
      const z = -15 + k * 6;
      const h = 7 + ((k * 5 + (s > 0 ? 3 : 0)) % 10);
      add(null, CYL(1.9, 2.2, 6), k & 1 ? mChar : mRock, s * 16.8, h * 0.5, z, 1, h, 1);
      if (k % 2 === 0) {
        add(null, OCT(), mMagma, s * 15.0, h + 1.2, z, 1.0, 1.8, 1.0);
      }
    }
    // Side Lava Geyser
    for (const gz of [-7, 9]) {
      add(null, CONE(7), mRock, s * 14.2, 1.5, gz, 2.2, 3.0, 2.2);
      const pl = add(null, CYL(0.65, 1.1, 7), mCore, s * 14.2, 5.2, gz, 1, 6.5, 1);
      geysers.push({ m: pl, ph: gz * 0.5 + s });
    }
    // Volcanic Warning Beacons
    add(null, CYL(0.35, 0.45, 6), mChar, s * 13.2, 6.5, -17, 1, 13, 1);
    beacons.push(add(null, SPH(6), mWarn, s * 13.2, 13.4, -17, 0.9, 0.9, 0.9));
  }

  // High Rising Embers & Overhead Smoke Halo (y >= 15)
  const embers = [];
  for (let k = 0; k < 10; k++) {
    embers.push({
      m: add(null, OCT(), k & 1 ? mCore : mMagma, -12 + k * 2.6, 16, -12 + (k % 4) * 7, 0.42, 0.42, 0.42),
      k,
    });
  }
  const ring = add(null, TOR(0.08, 16), mAsh, 0, 20, -10, 13.5, 10.5, 1.2, PI / 2, 0, 0);

  // Back obsidian gate
  add(null, CONE(6), mRock, -14.5, 9, 23, 5.5, 18, 5.5);
  add(null, CONE(6), mRock, 14.5, 9, 23, 5.5, 18, 5.5);

  on((t) => {
    const jp = 0.75 + 0.45 * Math.sin(t * 8.5);
    jet.scale.set(1 + jp * 0.25, 7.5 * jp, 1 + jp * 0.25);
    ring.rotation.z = t * 0.35;
    for (const bm of bombs) {
      const u = (((t * 0.48 + bm.k * 0.125) % 1) + 1) % 1;
      const x = bm.s * (2 + u * 16.5);
      const y = 24 + Math.sin(u * PI) * 11 - u * 21;
      const z = -28.5 + u * (10 + (bm.k % 4) * 5.5);
      bm.m.position.set(x, Math.max(1.2, y), z);
      bm.m.rotation.set(t * 4, t * 3, 0);
    }
    for (let k = 0; k < ash.length; k++) {
      const u = (((t * 0.25 + k * 0.2) % 1) + 1) % 1;
      ash[k].position.set(Math.sin(t + k) * 3.5, 25 + u * 9, -28.5 + u * 4);
      const sc = 2.0 + u * 3.0;
      ash[k].scale.set(sc, sc * 0.75, sc);
    }
    for (const g of geysers) {
      const p = Math.max(0.15, Math.sin(t * 3.4 + g.ph) * 0.5 + 0.5);
      g.m.scale.set(1, 7.5 * p, 1);
      g.m.position.y = 2.2 + 3.75 * p;
    }
    for (const em of embers) {
      const u = (((t * 0.4 + em.k * 0.11) % 1) + 1) % 1;
      em.m.position.y = 14.5 + u * 10;
      em.m.rotation.y = t * 4;
    }
    for (let k = 0; k < beacons.length; k++) {
      beacons[k].visible = Math.sin(t * 9 + k * PI) > 0;
    }
  });
}

// 7: Skyscraper stairs
function d7(c) {
  const { add, grp, on } = c;
  const mSteel = mat(0x2b4570, { r: 0.4, m: 0.5 });
  const mGlass = mat(0xffffff, {
    tex: ['win', 0x1b3a5c, 0x48cae4, 0xffd166, 3, 6],
    em: 0x12324a,
    ei: 0.45,
    r: 0.25,
  });
  const mHaz = mat(0xffffff, { tex: ['stripe', 0xffb703, 0x1d1e22, 0xffffff, 4, 1], r: 0.45 });
  const mCrane = mat(0xfb8500, { em: 0x552200, ei: 0.3, r: 0.4 });
  const mConc = mat(0x8d99ae, { r: 0.7 });
  const mExit = glow(0x80ed99);
  const mWarn = glow(0xef233c);
  const mCloud = mat(0xf8f9fa, { op: 0.9, r: 0.85 });

  // Hero Mega-Skyscraper Core & Zig-Zag Exterior Staircase (-Z)
  add(null, BOX(), mGlass, 0, 14, -28.5, 17, 36, 8);
  add(null, BOX(), mSteel, 0, 32.5, -28.5, 11, 3.5, 6);
  add(null, CYL(0.25, 0.65, 6), mSteel, 0, 37.5, -28.5, 1, 8, 1);
  const spireLight = add(null, SPH(6), mWarn, 0, 41.8, -28.5, 0.8, 0.8, 0.8);

  // Illuminated Zig-Zag Stair Flights on Front Facade
  const frontBeacons = [];
  for (let k = 0; k < 7; k++) {
    const dir = k & 1 ? 1 : -1;
    const y = 2.0 + k * 3.7;
    add(null, BOX(), mHaz, 0, y, -23.6, 13.5, 0.65, 2.2, 0, 0, dir * 0.28);
    const b = add(null, BOX(), mExit, dir * 6.4, y + 1.4, -23.1, 1.4, 0.55, 0.5);
    frontBeacons.push(b);
  }

  // Giant Rotating Rooftop Tower Crane
  const crane = grp(null, 10.5, 24.5, -24.5);
  add(crane, BOX(), mCrane, 0, -6, 0, 1.5, 14, 1.5);
  add(crane, BOX(), mCrane, -8, 1.2, 0, 24, 1.2, 1.2);
  add(crane, BOX(), mConc, 5.2, 1.0, 0, 3.2, 2.0, 2.0);
  const hook = grp(crane, -15, 0.5, 0);
  add(hook, CYL(0.08, 0.08, 5), mSteel, 0, -3.6, 0, 1, 7.2, 1);
  add(hook, BOX(), mHaz, 0, -7.2, 0, 6.2, 0.9, 0.9);

  // Flanking High-Rise Canyons, Cantilevered Stairs & Window-Washer Gondolas
  const gondolas = [];
  for (const s of [-1, 1]) {
    for (let b = -1; b <= 1; b++) {
      const h = 24 + (b === 0 ? 10 : 4);
      add(null, BOX(), mGlass, s * 17.8, h * 0.5 - 2, b * 12, 7.2, h, 9.6);
      add(null, BOX(), mSteel, s * 17.8, h - 1.5, b * 12, 7.6, 1.4, 10);
    }
    // Side Zig-Zag Stair Flights
    for (let k = 0; k < 5; k++) {
      const dir = k & 1 ? 1 : -1;
      add(null, BOX(), mHaz, s * 13.3, 2.2 + k * 3.4, (k - 2) * 5.8, 1.8, 0.55, 7.2, dir * 0.34, 0, 0);
    }
    add(null, BOX(), mExit, s * 13.6, 14.5, -12, 0.5, 1.4, 3.6);
    // Animated Window-Washer Gondola
    const gd = grp(null, s * 13.2, 6, 3);
    add(gd, BOX(), mCrane, 0, 0, 0, 1.3, 1.1, 4.6);
    add(gd, CYL(0.06, 0.06, 5), mSteel, 0, 6, -1.8, 1, 12, 1);
    add(gd, CYL(0.06, 0.06, 5), mSteel, 0, 6, 1.8, 1, 12, 1);
    gondolas.push({ g: gd, s });
  }

  // High Overhead Skybridge Trusses & High-Altitude Clouds (y >= 15.5)
  for (const z of [-9, 9]) {
    add(null, BOX(), mSteel, 0, 16.8, z, 28, 1.1, 2.6);
    add(null, BOX(), mHaz, 0, 16.0, z, 28, 0.45, 2.8);
  }
  const clouds = [];
  for (let k = 0; k < 5; k++) {
    clouds.push({ m: add(null, BOX(), mCloud, -18 + k * 9, 19.5 + (k & 1) * 2, -12 + k * 6, 5.2, 1.4, 2.6), k });
  }

  // Back high-rise portal
  add(null, BOX(), mGlass, -15, 12, 24, 6, 26, 6);
  add(null, BOX(), mGlass, 15, 12, 24, 6, 26, 6);

  on((t) => {
    crane.rotation.y = Math.sin(t * 0.42) * 0.65;
    hook.rotation.z = Math.sin(t * 1.4) * 0.14;
    spireLight.visible = Math.sin(t * 7) > 0;
    for (let k = 0; k < frontBeacons.length; k++) {
      const s = 0.7 + 0.45 * Math.sin(t * 5.5 - k * 0.9);
      frontBeacons[k].scale.set(1.4 * s, 0.55 * s, 0.5);
    }
    for (const gd of gondolas) {
      gd.g.position.y = 3.5 + (Math.sin(t * 0.75 + (gd.s > 0 ? PI : 0)) * 0.5 + 0.5) * 11.5;
    }
    for (const cl of clouds) {
      cl.m.position.x = ((((-18 + cl.k * 9 + t * 2.2 + 24) % 48) + 48) % 48) - 24;
    }
  });
}

// 8: Interdimensional airport jet crash
function d8(c) {
  const { add, grp, on } = c;
  const mJet = mat(0xedf2f4, { r: 0.3, m: 0.25 });
  const mAir = mat(0x00509d, { em: 0x002255, ei: 0.3, r: 0.35 });
  const mAsph = mat(0x2b2d42, { r: 0.8 });
  const mHaz = mat(0xffffff, { tex: ['stripe', 0xffd100, 0x2b2d42, 0xffffff, 4, 1], r: 0.5 });
  const mPort1 = glow(0x9d4edd);
  const mPort2 = glow(0xff006e);
  const mPort3 = glow(0x00f5d4);
  const mVoid = mat(0x0a0318, { r: 0.9 });
  const mFire = glow(0xff5400);
  const mRadar = glow(0x00f59b);
  const mWin = mat(0xffffff, { tex: ['win', 0x1d3557, 0x90e0ef, 0xffd166, 4, 2], em: 0x112244, ei: 0.4 });

  // Colossal Interdimensional Portal Rift (-Z)
  const portal = grp(null, 0, 11.2, -26.5);
  add(portal, CYL(9.2, 9.2, 18), mVoid, 0, 0, -0.4, 1, 0.5, 1, PI / 2, 0, 0);
  const r1 = add(portal, TOR(0.08, 22), mPort1, 0, 0, 0, 10.6, 10.6, 1.2);
  const r2 = add(portal, TOR(0.07, 20), mPort2, 0, 0, 0.5, 9.1, 9.1, 1.2);
  const r3 = add(portal, TOR(0.06, 18), mPort3, 0, 0, 1.0, 7.6, 7.6, 1.2);

  // Jumbo Jet Crashing Halfway Through the Portal!
  const jet = grp(null, 0.8, 10.2, -23.5, 0.18, 0.16, -0.32);
  add(jet, CYL(2.3, 2.3, 12), mJet, 0, 0, 0, 1, 10.5, 1, PI / 2, 0, 0);
  add(jet, CONE(10), mAir, 0, -0.2, 6.8, 2.3, 4.2, 2.3, PI / 2, 0, 0);
  add(jet, BOX(), mWin, 0, 0.85, 5.2, 2.1, 0.9, 1.8);
  add(jet, BOX(), mJet, -7.8, -0.4, -0.5, 12.5, 0.65, 3.8, 0, 0.26, -0.06);
  add(jet, BOX(), mJet, 7.8, -0.4, -0.5, 12.5, 0.65, 3.8, 0, -0.26, 0.06);
  add(jet, BOX(), mAir, 0, 4.4, -4.2, 0.65, 6.2, 3.8, -0.25, 0, 0);
  const fans = [];
  for (const sx of [-5.6, 5.6]) {
    add(jet, CYL(1.1, 1.1, 10), mAir, sx, -1.5, 0.6, 1, 2.8, 1, PI / 2, 0, 0);
    fans.push(add(jet, BOX(), mPort3, sx, -1.5, 2.1, 1.8, 0.32, 0.2));
  }
  const sparks = [];
  for (let k = 0; k < 4; k++) {
    sparks.push(
      add(jet, OCT(), k & 1 ? mFire : mPort2, (k - 1.5) * 2.5, -1.8 + (k & 1) * 3.5, -2.5, 1.2, 1.2, 1.2),
    );
  }

  // Right Side: Air Traffic Control Tower + Spinning Radar
  add(null, CYL(2.4, 3.4, 8), mJet, 16.8, 7.5, -10, 1, 15, 1);
  add(null, CYL(4.0, 2.9, 8), mWin, 16.8, 16.4, -10, 1, 3.2, 1);
  add(null, CYL(4.3, 4.3, 8), mAir, 16.8, 18.4, -10, 1, 0.9, 1);
  const dish = grp(null, 16.8, 20.1, -10);
  add(dish, BOX(), mRadar, 0, 0, 0, 4.2, 1.1, 0.45);

  // Left Side: Airport Terminal Concourse & Jetbridges
  add(null, BOX(), mWin, -17.5, 5.2, -2, 6.4, 10.4, 28);
  add(null, BOX(), mAir, -17.5, 11.0, -2, 7.2, 1.4, 30);
  add(null, BOX(), mHaz, -14.0, 9.2, -2, 0.5, 1.6, 16);
  add(null, BOX(), mJet, -13.5, 4.2, -8, 2.6, 2.2, 2.4);
  add(null, BOX(), mJet, -13.5, 4.2, 6, 2.6, 2.2, 2.4);

  // Flanking Runway Rabbit-Chase Strobe Pylons & Zero-G Floating Luggage
  const strobes = [];
  const bags = [];
  const bagCols = [mPort2, mAir, mHaz, mPort3];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const z = 14 - k * 7;
      add(null, CYL(0.25, 0.35, 6), mAsph, s * 12.6, 1.6, z, 1, 3.2, 1);
      const st = add(null, SPH(6), mPort3, s * 12.6, 3.5, z, 0.55, 0.55, 0.55);
      strobes.push({ m: st, k });
    }
    for (let k = 0; k < 4; k++) {
      const bg = add(
        null,
        BOX(),
        bagCols[k],
        s * (13.8 + (k & 1) * 2.0),
        4.5 + k * 2.2,
        -10 + k * 7.5,
        1.3,
        1.8,
        0.75,
      );
      bags.push({ m: bg, k, s });
    }
  }

  // Sky: Floating Fractured Runway Slabs & Dimensional Shards (y >= 15)
  const slabs = [];
  for (let k = 0; k < 4; k++) {
    const sl = add(
      null,
      BOX(),
      k & 1 ? mHaz : mAsph,
      -9 + k * 6,
      16.5 + (k & 1) * 2.2,
      -10 + k * 6.5,
      4.5,
      0.7,
      7.2,
      0.15,
      k * 0.5,
      -0.2,
    );
    slabs.push({ m: sl, k });
  }
  const topRift = add(null, TOR(0.08, 16), mPort1, 0, 18.8, 0, 6.2, 6.2, 1, PI / 2, 0, 0);

  // Back departure gate arch
  add(null, BOX(), mAir, -13.5, 7, 23, 2.2, 14, 2.2);
  add(null, BOX(), mAir, 13.5, 7, 23, 2.2, 14, 2.2);
  add(null, BOX(), mHaz, 0, 14.5, 23, 29, 2.2, 1.8);

  on((t) => {
    r1.rotation.z = t * 1.2;
    r2.rotation.z = -t * 1.9;
    r3.rotation.z = t * 2.8;
    topRift.rotation.z = -t * 1.5;
    jet.position.y = 10.2 + Math.sin(t * 2.8) * 0.45;
    jet.rotation.z = -0.32 + Math.sin(t * 3.7) * 0.04;
    for (const f of fans) f.rotation.z = t * 18;
    for (let k = 0; k < sparks.length; k++) {
      const s = 0.65 + 0.65 * Math.sin(t * 15 + k * 1.9);
      sparks[k].scale.set(s, s, s);
      sparks[k].rotation.y = t * 6;
    }
    dish.rotation.y = t * 2.4;
    for (const st of strobes) {
      const active = Math.floor(t * 7) % 5 === st.k;
      const sc = active ? 1.0 : 0.38;
      st.m.scale.set(sc, sc, sc);
    }
    for (const b of bags) {
      b.m.rotation.set(t * 0.9 + b.k, t * 1.1, t * 0.7);
      b.m.position.y = 4.5 + b.k * 2.2 + Math.sin(t * 1.6 + b.k * 1.3) * 1.1;
    }
    for (const sl of slabs) {
      sl.m.position.y = 16.5 + (sl.k & 1) * 2.2 + Math.sin(t * 1.2 + sl.k) * 0.75;
    }
  });
}

// 9: Tiny backyard tower — grass, bug & mower
function d9(c) {
  const { add, grp, on } = c;
  const mGrass1 = mat(0x2dc653, { r: 0.55 });
  const mGrass2 = mat(0x70e000, { r: 0.5 });
  const mMower = mat(0xd90429, { em: 0x450008, ei: 0.3, r: 0.3 });
  const mDark = mat(0x2b2d42, { r: 0.65 });
  const mChrome = mat(0xdce3ea, { r: 0.18, m: 0.85 });
  const mFence = mat(0xbc6c25, { r: 0.75 });
  const mLady = mat(0xe63946, { em: 0x44080c, ei: 0.25, r: 0.25 });
  const mBeetle = mat(0x00b4d8, { em: 0x003344, ei: 0.35, r: 0.2, m: 0.55 });
  const mYel = mat(0xffbe0b, { em: 0x553800, ei: 0.3, r: 0.35 });
  const mWht = mat(0xffffff, { r: 0.4 });
  const mDew = mat(0x90e0ef, { op: 0.75, r: 0.1, m: 0.2 });
  const mHead = glow(0xfff3b0);

  // Colossal Rumbling Red Lawn Mower (-Z centerpiece)
  const mower = grp(null, 0, 0, -26.5);
  add(mower, BOX(), mMower, 0, 3.8, 0, 14.5, 4.2, 10.5);
  add(mower, CYL(3.6, 4.0, 10), mDark, 0, 7.6, -0.5, 1, 3.8, 1);
  add(mower, CYL(3.0, 3.0, 10), mMower, 0, 9.8, -0.5, 1, 1.2, 1);
  const wheels = [];
  for (const wx of [-7.8, 7.8]) {
    for (const wz of [-3.6, 3.6]) {
      wheels.push(add(mower, CYL(2.6, 2.6, 10), mDark, wx, 2.6, wz, 1, 1.4, 1, 0, 0, PI / 2));
    }
  }
  add(mower, CYL(0.45, 0.45, 6), mChrome, -5.5, 14.5, -4.5, 1, 19, 1, -0.35, 0, 0);
  add(mower, CYL(0.45, 0.45, 6), mChrome, 5.5, 14.5, -4.5, 1, 19, 1, -0.35, 0, 0);
  add(mower, CYL(0.55, 0.55, 6), mDark, 0, 23.0, -7.8, 1, 12.2, 1, 0, 0, PI / 2);
  add(mower, SPH(6), mHead, -4.5, 4.5, 5.4, 1.0, 1.0, 0.6);
  add(mower, SPH(6), mHead, 4.5, 4.5, 5.4, 1.0, 1.0, 0.6);
  const blade = add(mower, BOX(), mChrome, 0, 1.3, 1.8, 12.2, 0.35, 1.4);

  // Towering Backyard Cedar Fence & Giant Dandelions behind mower
  for (let k = -3; k <= 3; k++) {
    add(null, BOX(), mFence, k * 6.2, 13, -34.5, 5.6, 26, 1.2);
  }
  for (const dx of [-13.5, 13.5]) {
    add(null, CYL(0.45, 0.6, 6), mGrass1, dx, 8.5, -22, 1, 17, 1);
    add(null, ICO(), mWht, dx, 18.2, -22, 3.4, 3.4, 3.4);
  }

  // Jungle of Giant Swaying Grass Blades along both sides
  const blades = [];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 9; k++) {
      const z = -16 + k * 4;
      const h = 10 + ((k * 7 + (s > 0 ? 4 : 0)) % 9);
      const b = add(
        null,
        CONE(4),
        k & 1 ? mGrass1 : mGrass2,
        s * (13.8 + (k % 3) * 1.9),
        h * 0.5,
        z,
        1.6,
        h,
        0.6,
        0,
        0,
        s * -0.16,
      );
      blades.push({ m: b, s, k });
    }
    add(null, SPH(8), mDew, s * 13.4, 7.5, -8, 1.1, 1.1, 1.1);
    add(null, SPH(8), mDew, s * 13.6, 5.5, 10, 0.95, 0.95, 0.95);
    // Giant Terracotta Flowerpot / Garden Hose Coil
    add(null, CYL(3.2, 2.3, 10), mFence, s * 17.5, 3.0, 14, 1, 6.0, 1);
  }

  // Giant Spotted Ladybug (Left) & Iridescent Rhino Beetle (Right)
  const lady = grp(null, -15.2, 5.5, -2, 0, PI / 2, 0.35);
  add(lady, SPH(10), mLady, 0, 0, 0, 2.6, 2.0, 3.2);
  add(lady, SPH(8), mDark, 0, -0.3, 2.8, 1.4, 1.2, 1.3);
  for (const [sx, sz] of [
    [-1.1, -0.8],
    [1.1, -0.8],
    [-1.2, 0.9],
    [1.2, 0.9],
  ]) {
    add(lady, SPH(6), mDark, sx, 1.5, sz, 0.62, 0.45, 0.62);
  }
  const beetle = grp(null, 15.2, 4.8, 3, 0, -PI / 2, -0.3);
  add(beetle, SPH(10), mBeetle, 0, 0, 0, 2.3, 1.8, 3.4);
  add(beetle, SPH(8), mDark, 0, -0.2, 2.9, 1.35, 1.2, 1.4);
  add(beetle, CONE(6), mChrome, 0, 1.2, 4.1, 0.55, 2.8, 0.55, 0.75, 0, 0);
  add(beetle, BOX(), mDark, 0, -1.2, 0, 5.6, 0.45, 0.45);
  add(beetle, BOX(), mDark, 0, -1.2, 1.4, 5.2, 0.45, 0.45);

  // Giant Buzzing Bumblebee Overhead (y >= 15.5) + Drifting Dandelion Seeds
  const bee = grp(null, 0, 17, 0);
  add(bee, SPH(8), mYel, 0, 0, 0, 1.4, 1.3, 2.3);
  add(bee, TOR(0.28, 10), mDark, 0, 0, -0.6, 1.15, 1.1, 1);
  add(bee, TOR(0.28, 10), mDark, 0, 0, 0.5, 1.15, 1.1, 1);
  const bwL = add(bee, BOX(), mDew, -1.7, 0.9, 0, 2.4, 0.14, 1.2);
  const bwR = add(bee, BOX(), mDew, 1.7, 0.9, 0, 2.4, 0.14, 1.2);

  const seeds = [];
  for (let k = 0; k < 6; k++) {
    seeds.push({ m: add(null, OCT(), mWht, -10 + k * 4, 15.5, -10 + k * 4, 0.55, 0.55, 0.55), k });
  }

  on((t) => {
    mower.position.y = Math.abs(Math.sin(t * 24)) * 0.18;
    blade.rotation.y = t * 22;
    for (const w of wheels) w.rotation.x = t * 3.5;
    for (const b of blades) {
      b.m.rotation.z = b.s * (-0.16 + Math.sin(t * 1.9 + b.k * 0.7) * 0.08);
    }
    lady.position.y = 5.5 + Math.sin(t * 2.2) * 0.65;
    beetle.position.y = 4.8 + Math.cos(t * 1.8) * 0.55;
    const bx = Math.sin(t * 0.9) * 10.5;
    const bz = Math.sin(t * 1.8) * 9.5;
    bee.position.set(bx, 17.2 + Math.sin(t * 3.2) * 0.9, bz);
    bee.rotation.y = Math.atan2(Math.cos(t * 0.9) * 10.5, Math.cos(t * 1.8) * 19);
    const fl = Math.sin(t * 34) * 0.55;
    bwL.rotation.z = fl;
    bwR.rotation.z = -fl;
    for (const sd of seeds) {
      sd.m.position.x = ((((-12 + sd.k * 5 + t * 1.8 + 16) % 32) + 32) % 32) - 16;
      sd.m.position.y = 15.5 + Math.sin(t * 1.7 + sd.k) * 1.2;
      sd.m.rotation.y = t * 2;
    }
  });
}

// 10: Basketball moon orbit
function d10(c) {
  const { add, grp, on } = c;
  const mBall = mat(0xff6700, { em: 0x552200, ei: 0.35, r: 0.45 });
  const mSeam = mat(0x16161d, { r: 0.7 });
  const mLunar = mat(0xcfd6e2, { r: 0.85 });
  const mIndigo = mat(0x1d1160, { em: 0x0e0838, ei: 0.4, r: 0.4 });
  const mMag = glow(0xf72585);
  const mCyan = glow(0x4cc9f0);
  const mGold = glow(0xffd60a);
  const mWht = mat(0xf8f9fa, { r: 0.35 });
  const mFlame = glow(0x00f5ff);

  // Colossal Planet-Sized Basketball Moon (-Z centerpiece)
  const moon = grp(null, 0, 11.5, -31);
  add(moon, SPH(16), mBall, 0, 0, 0, 9.2, 9.2, 9.2);
  add(moon, TOR(0.028, 22), mSeam, 0, 0, 0, 9.35, 9.35, 9.35, PI / 2, 0, 0);
  add(moon, TOR(0.028, 22), mSeam, 0, 0, 0, 9.35, 9.35, 9.35, 0, 0, 0);
  add(moon, TOR(0.028, 22), mSeam, 0, 0, 0, 9.35, 9.35, 9.35, 0, PI / 2, 0);
  for (let k = 0; k < 4; k++) {
    const a = k * 1.55;
    add(
      moon,
      TOR(0.18, 10),
      mLunar,
      Math.cos(a) * 8.6,
      Math.sin(a * 1.3) * 3.5,
      Math.sin(a) * 8.6,
      1.5,
      1.5,
      1.5,
      0,
      a,
      0,
    );
  }
  const satRing = grp(null, 0, 11.5, -31, 0.42, 0, 0.25);
  add(satRing, TOR(0.035, 24), mCyan, 0, 0, 0, 13.5, 13.5, 1.2, PI / 2, 0, 0);
  add(satRing, TOR(0.025, 22), mMag, 0, 0, 0, 15.2, 15.2, 1.2, PI / 2, 0, 0);

  // Orbital Hoop Satellite floating above front (-Z, y = 16)
  const hoopSat = grp(null, 0, 16.5, -20.5);
  add(hoopSat, BOX(), mWht, 0, 0, 0, 4.4, 2.8, 0.35);
  add(hoopSat, TOR(0.12, 14), mGold, 0, -0.7, 1.1, 1.1, 1.1, 1.1, PI / 2, 0, 0);
  add(hoopSat, BOX(), mIndigo, -4.6, 0, 0, 3.6, 1.6, 0.15);
  add(hoopSat, BOX(), mIndigo, 4.6, 0, 0, 3.6, 1.6, 0.15);

  // Flanking Space Stadium Pylons, Orbiting Mini-Basketballs & Crater Asteroids
  const orbiters = [];
  for (const s of [-1, 1]) {
    for (let k = -1; k <= 1; k++) {
      const z = k * 12;
      add(null, CYL(0.7, 1.3, 8), mIndigo, s * 14.2, 6.5, z, 1, 13, 1);
      add(null, TOR(0.12, 12), k & 1 ? mMag : mCyan, s * 14.2, 11.5, z, 1.8, 1.8, 1.8, PI / 2, 0, 0);
    }
    for (let k = 0; k < 4; k++) {
      const mb = grp(null, s * 16.5, 5 + k * 2.5, -10 + k * 7);
      add(mb, SPH(8), k & 1 ? mBall : mLunar, 0, 0, 0, 1.45, 1.45, 1.45);
      if (k & 1) add(mb, TOR(0.07, 12), mSeam, 0, 0, 0, 1.5, 1.5, 1.5);
      orbiters.push({ g: mb, s, k });
    }
  }

  // Hovering Retro Space Rocket (Right) & Lunar Lander (Left)
  const rocket = grp(null, 15.8, 7.5, -6, 0, 0, 0.12);
  add(rocket, CYL(1.4, 1.6, 10), mWht, 0, 0, 0, 1, 5.8, 1);
  add(rocket, CONE(10), mBall, 0, 4.4, 0, 1.45, 3.0, 1.45);
  add(rocket, BOX(), mMag, 0, -2.0, 0, 4.8, 1.8, 0.35);
  const rFlame = add(rocket, CONE(8), mFlame, 0, -4.4, 0, 1.1, 3.2, 1.1, PI, 0, 0);

  const lander = grp(null, -15.8, 4.5, 5);
  add(lander, OCT(), mGold, 0, 1.5, 0, 2.2, 1.8, 2.2);
  for (const lx of [-1.8, 1.8]) {
    add(lander, CYL(0.22, 0.22, 5), mLunar, lx, -0.8, 0, 1, 3.4, 1, 0, 0, lx > 0 ? -0.35 : 0.35);
  }

  // Twinkling Starfield & Streaking Comet Overhead (y >= 15)
  const stars = [];
  for (let k = 0; k < 14; k++) {
    const sx = ((k * 17) % 34) - 17;
    const sy = 15.8 + (k % 5) * 1.9;
    const sz = ((k * 13) % 34) - 19;
    stars.push({
      m: add(null, OCT(), k % 3 === 0 ? mGold : k % 3 === 1 ? mCyan : mMag, sx, sy, sz, 0.45, 0.45, 0.45),
      k,
    });
  }
  const comet = grp(null, 0, 20.5, -4);
  add(comet, SPH(7), mGold, 0, 0, 0, 0.9, 0.9, 0.9);
  add(comet, CONE(6), mCyan, -3.2, 0, 0, 0.7, 5.5, 0.7, 0, 0, PI / 2);

  // Back orbital ring gate
  add(null, TOR(0.05, 18, PI), mCyan, 0, 13.5, 23, 13.5, 6.2, 1);

  on((t) => {
    moon.rotation.y = t * 0.28;
    moon.rotation.x = Math.sin(t * 0.2) * 0.12;
    satRing.rotation.y = t * 0.55;
    hoopSat.position.y = 16.5 + Math.sin(t * 1.4) * 0.85;
    hoopSat.rotation.y = Math.sin(t * 0.7) * 0.35;
    rocket.position.y = 7.5 + Math.sin(t * 1.9) * 1.1;
    rFlame.scale.set(1.1, 2.5 + Math.sin(t * 18) * 1.0, 1.1);
    lander.position.y = 4.5 + Math.cos(t * 1.3) * 0.7;
    for (const o of orbiters) {
      o.g.rotation.set(t * 1.1 + o.k, t * 1.4, 0);
      o.g.position.y = 5 + o.k * 2.5 + Math.sin(t * 1.5 + o.k * 1.6) * 1.3;
    }
    for (const st of stars) {
      const sc = 0.28 + 0.35 * (Math.sin(t * 4.5 + st.k * 1.7) * 0.5 + 0.5);
      st.m.scale.set(sc, sc, sc);
    }
    const cx = ((((t * 14 + 26) % 52) + 52) % 52) - 26;
    comet.position.set(cx, 20.5 + Math.sin(cx * 0.12) * 1.8, -6);
  });
}

// 11: Moving train — scenery passing & tunnels
function d11(c) {
  const { add, grp, on } = c;
  const mRed = mat(0xd90429, { em: 0x4a0410, ei: 0.35, r: 0.3 });
  const mSilver = mat(0xe5e5e5, { r: 0.25, m: 0.65 });
  const mGold = mat(0xffb703, { em: 0x553800, ei: 0.3, r: 0.35 });
  const mDark = mat(0x2b2d42, { r: 0.7 });
  const mTun = mat(0x495057, { r: 0.8 });
  const mPine = mat(0x2d6a4f, { r: 0.65 });
  const mMesa = mat(0xe76f51, { r: 0.75 });
  const mPole = mat(0x7f4f24, { r: 0.75 });
  const mWin = mat(0xffffff, { tex: ['win', 0x2b2d42, 0xfff3b0, 0x4cc9f0, 3, 1], em: 0x332c10, ei: 0.45 });
  const mHead = glow(0xfff3b0);
  const mGrn = glow(0x38b000);
  const mSteam = mat(0xf8f9fa, { op: 0.85, r: 0.9 });

  // Hero Streamlined Locomotive Engine Directly Ahead (-Z)
  const loco = grp(null, 0, 0, -25.5);
  add(loco, BOX(), mRed, 0, 4.4, 0, 10.5, 6.5, 9.5);
  add(loco, BOX(), mGold, 0, 3.6, 0.2, 10.8, 1.1, 9.8);
  add(loco, CONE(4), mSilver, 0, 3.2, 6.2, 7.2, 4.2, 4.8, PI / 2, PI / 4, 0);
  add(loco, BOX(), mWin, 0, 7.4, 2.2, 8.2, 2.2, 3.6);
  add(loco, CYL(1.0, 1.2, 8), mDark, 0, 9.2, -1.8, 1, 3.2, 1);
  add(loco, SPH(7), mHead, -3.2, 4.4, 5.2, 0.95, 0.95, 0.6);
  add(loco, SPH(7), mHead, 3.2, 4.4, 5.2, 0.95, 0.95, 0.6);
  const steams = [];
  for (let k = 0; k < 5; k++) {
    steams.push(add(null, SPH(7), mSteam, 0, 11.5, -27, 1.4, 1.4, 1.4));
  }

  // Static Train Car Side Safety Rails & Glowing Speed Bogies
  const wheels = [];
  for (const s of [-1, 1]) {
    add(null, BOX(), mSilver, s * 12.4, 0.5, 0, 0.7, 1.0, 36);
    add(null, BOX(), mGold, s * 12.4, 1.35, 0, 0.35, 0.35, 36);
    for (let k = 0; k < 4; k++) {
      wheels.push(add(null, TOR(0.22, 10), mHead, s * 12.6, -1.1, -12 + k * 8, 1.1, 1.1, 1.1, 0, PI / 2, 0));
    }
  }

  // High-Speed Scrolling Scenery: Pine Trees, Telegraph Poles & Canyon Mesas
  const movers = [];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const z0 = -28 + k * 11.2;
      const tr = grp(null, s * (15.8 + (k & 1) * 2.2), 0, z0);
      add(tr, CYL(0.45, 0.6, 6), mPole, 0, 2.2, 0, 1, 4.4, 1);
      add(tr, CONE(7), mPine, 0, 6.8, 0, 2.6, 7.2, 2.6);
      movers.push({ g: tr, z0 });
    }
    for (let k = 0; k < 4; k++) {
      const z0 = -24 + k * 14;
      const pl = grp(null, s * 13.6, 0, z0);
      add(pl, CYL(0.28, 0.35, 6), mPole, 0, 5.5, 0, 1, 11, 1);
      add(pl, BOX(), mPole, 0, 10.2, 0, 2.4, 0.35, 0.35);
      movers.push({ g: pl, z0 });
    }
    for (let k = 0; k < 3; k++) {
      const z0 = -20 + k * 18.5;
      const ms = add(null, CYL(3.2, 4.8, 6), mMesa, s * 21.5, 6.5, z0, 1, 13, 1);
      movers.push({ g: ms, z0 });
    }
  }

  // High-Speed Scrolling Overhead Tunnel Arch Ribs & Ceiling Lamps (y >= 13.8)
  const tunnels = [];
  for (let k = 0; k < 5; k++) {
    const z0 = -28 + k * 11.2;
    const tg = grp(null, 0, 0, z0);
    add(tg, TOR(0.055, 16, PI), mTun, 0, 13.8, 0, 13.6, 5.2, 1.4);
    add(tg, BOX(), mTun, -13.6, 6.9, 0, 1.3, 13.8, 1.4);
    add(tg, BOX(), mTun, 13.6, 6.9, 0, 1.3, 13.8, 1.4);
    add(tg, BOX(), k & 1 ? mGold : mHead, 0, 18.6, 0, 3.6, 0.5, 1.2);
    tunnels.push({ g: tg, z0 });
  }

  // Railway Signal Light ahead
  const sig = add(null, SPH(6), mGrn, 13.4, 15.2, -20.5, 0.9, 0.9, 0.9);

  on((t) => {
    const spd = 24;
    loco.position.y = Math.sin(t * 14) * 0.14;
    loco.rotation.z = Math.sin(t * 7) * 0.025;
    sig.visible = Math.sin(t * 4) > -0.3;
    for (const w of wheels) w.rotation.x = t * 14;
    for (let k = 0; k < steams.length; k++) {
      const u = (((t * 0.9 + k * 0.2) % 1) + 1) % 1;
      steams[k].position.set(Math.sin(t * 3 + k) * 0.8, 11.2 + u * 5.5, -27.2 - u * 8);
      const sc = 1.0 + u * 2.2;
      steams[k].scale.set(sc, sc, sc);
    }
    for (const m of movers) {
      m.g.position.z = ((((m.z0 + t * spd + 28) % 56) + 56) % 56) - 28;
    }
    for (const tg of tunnels) {
      const z = ((((tg.z0 + t * spd + 28) % 56) + 56) % 56) - 28;
      tg.g.position.z = z;
      // Show tunnels in rhythmic bursts so open scenery alternates with tunnel passes
      tg.g.visible = Math.sin(t * 0.55) > -0.15;
    }
  });
}

// 12: Retirement home bingo
function d12(c) {
  const { add, grp, on, bulbs } = c;
  const mSage = mat(0x95d5b2, { r: 0.65 });
  const mWall = mat(0xffffff, { tex: ['vstripe', 0xfaedcd, 0xf2e2ba, 0xffffff, 6, 1], r: 0.7 });
  const mWood = mat(0x7f4f24, { r: 0.55 });
  const mBrass = mat(0xe9c46a, { em: 0x553b00, ei: 0.3, r: 0.25, m: 0.75 });
  const mBingo = mat(0xffffff, { tex: ['bingo', 0xffffff, 0x2b2d42, 0xe63946, 1, 1], r: 0.45 });
  const mDaub1 = mat(0xf72585, { em: 0x660a33, ei: 0.35, r: 0.35 });
  const mDaub2 = mat(0x4361ee, { em: 0x162266, ei: 0.35, r: 0.35 });
  const mRed = mat(0xe63946, { em: 0x550c12, ei: 0.35, r: 0.4 });
  const mLav = mat(0xb5838d, { r: 0.65 });
  const mLamp = glow(0xffe8a3);
  const mGold = glow(0xffd166);
  const mBallCols = [glow(0x4cc9f0), glow(0xf72585), glow(0xfff3b0), glow(0x80ed99), glow(0xff9f1c)];

  // Colossal Motorized Brass Bingo Cage & Caller Stage (-Z)
  add(null, BOX(), mWood, 0, 1.8, -24.5, 16, 3.6, 7.5);
  add(null, CYL(0.45, 0.55, 6), mBrass, -4.6, 6.2, -24.5, 1, 6.2, 1);
  add(null, CYL(0.45, 0.55, 6), mBrass, 4.6, 6.2, -24.5, 1, 6.2, 1);
  const cage = grp(null, 0, 9.2, -24.5);
  add(cage, TOR(0.06, 18), mBrass, 0, 0, 0, 4.3, 4.3, 1);
  add(cage, TOR(0.06, 18), mBrass, 0, 0, 0, 4.3, 4.3, 1, 0, PI / 2, 0);
  add(cage, TOR(0.06, 18), mBrass, 0, 0, 0, 4.3, 4.3, 1, PI / 2, 0, 0);
  const balls = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    const bl = add(
      cage,
      SPH(7),
      mBallCols[k % 5],
      Math.cos(a) * 2.1,
      Math.sin(a * 2) * 1.8,
      Math.sin(a) * 2.1,
      0.85,
      0.85,
      0.85,
    );
    balls.push({ m: bl, k });
  }
  const lucky = add(null, SPH(8), mGold, 6.2, 4.8, -22.5, 1.45, 1.45, 1.45);

  // Giant Illuminated Bingo Flash-Board behind cage
  add(null, BOX(), mWood, 0, 13.2, -30.5, 25, 15.5, 1.6);
  add(null, BOX(), mBingo, 0, 13.2, -29.5, 22, 13.2, 0.4);
  bulbs(null, 7, -11, 21.5, -29.2, 11, 21.5, -29.2, 0.55, mGold, mDaub1, 6);

  // Cozy Lounge Walls, Grandfather Clocks, Giant Bingo Cards & Stomping Daubers
  const daubers = [];
  const pends = [];
  for (const s of [-1, 1]) {
    add(null, BOX(), mWall, s * 18.2, 9.5, 0, 1.4, 19, 38);
    add(null, BOX(), mWood, s * 17.3, 2.2, 0, 0.5, 4.4, 38);
    // Grandfather Clock
    add(null, BOX(), mWood, s * 15.8, 5.2, -11, 2.2, 10.4, 2.4);
    add(null, CYL(0.95, 0.95, 10), mLamp, s * 14.6, 8.6, -11, 1, 0.3, 1, 0, 0, PI / 2);
    const pd = grp(null, s * 14.6, 6.8, -11);
    add(pd, CYL(0.12, 0.12, 5), mBrass, 0, -1.6, 0, 1, 3.2, 1);
    add(pd, SPH(6), mBrass, 0, -3.2, 0, 0.55, 0.55, 0.55);
    pends.push({ g: pd, s });
    // Giant Bingo Cards + Stomping Daubers
    for (const dz of [-1, 10]) {
      add(null, BOX(), mBingo, s * 14.4, 1.2, dz, 4.2, 0.45, 5.2);
      const db = grp(null, s * 14.2, 4.5, dz);
      add(db, CYL(0.85, 0.95, 8), dz > 0 ? mDaub2 : mDaub1, 0, 0, 0, 1, 3.8, 1);
      add(db, SPH(7), mGold, 0, -2.0, 0, 0.85, 0.65, 0.85);
      daubers.push({ g: db, ph: dz + s * 2 });
    }
    // Cozy Shaded Floor Lamps & Potted Ferns
    add(null, CYL(0.25, 0.3, 6), mBrass, s * 13.8, 3.2, -16, 1, 6.4, 1);
    add(null, CONE(8), mLamp, s * 13.8, 6.8, -16, 1.6, 2.0, 1.6);
    add(null, CYL(1.1, 0.85, 8), mLav, s * 14.0, 1.2, 16, 1, 2.4, 1);
    add(null, ICO(), mSage, s * 14.0, 3.2, 16, 1.7, 1.5, 1.7);
  }

  // Overhead Vintage Spinning Ceiling Fans & Party Bunting (y >= 15.5)
  const fans = [];
  for (const fz of [-10, 0, 10]) {
    const fg = grp(null, 0, 17.5, fz);
    add(fg, SPH(7), mLamp, 0, -0.7, 0, 0.9, 0.9, 0.9);
    for (let k = 0; k < 3; k++) {
      add(fg, BOX(), mWood, 0, 0, 0, 9.2, 0.22, 1.1, 0, (k * PI) / 3, 0);
    }
    fans.push({ g: fg, fz });
  }
  for (let k = 0; k < 6; k++) {
    add(null, CONE(3), k & 1 ? mRed : mGold, -10 + k * 4, 15.2, -18.5, 1.1, 1.8, 0.3, PI, 0, 0);
  }

  on((t) => {
    cage.rotation.x = t * 1.9;
    lucky.position.y = 4.8 + Math.abs(Math.sin(t * 3.5)) * 1.5;
    for (const b of balls) {
      b.m.position.x = Math.cos(t * 2.5 + b.k) * 2.2;
      b.m.position.y = Math.sin(t * 3.1 + b.k * 1.4) * 2.2;
    }
    for (const p of pends) {
      p.g.rotation.x = Math.sin(t * 2.4) * 0.42;
    }
    for (const d of daubers) {
      const st = Math.pow(Math.abs(Math.sin(t * 2.6 + d.ph)), 3);
      d.g.position.y = 3.5 + st * 3.4;
    }
    for (const f of fans) {
      f.g.rotation.y = t * (1.8 + (f.fz === 0 ? 0.6 : 0));
    }
  });
}

// 13: Impossible hotel — rotating rooms
function d13(c) {
  const { add, grp, on } = c;
  const mBurg = mat(0x800f2f, { em: 0x330412, ei: 0.35, r: 0.5 });
  const mBrass = mat(0xe09f3e, { em: 0x553608, ei: 0.3, r: 0.25, m: 0.78 });
  const mTeal = mat(0x2a9d8f, { em: 0x0b3a35, ei: 0.3, r: 0.45 });
  const mNavy = mat(0x1d3557, { em: 0x0b162a, ei: 0.35, r: 0.45 });
  const mCarp = mat(0xffffff, { tex: ['check', 0xc9184a, 0xffccd5, 0xffffff, 3, 3], r: 0.6 });
  const mWall = mat(0xffffff, { tex: ['vstripe', 0xf4f3ee, 0xe09f3e, 0xffffff, 4, 2], r: 0.5 });
  const mWin = mat(0xffffff, { tex: ['win', 0x1d3557, 0xffe66d, 0xffccd5, 2, 2], em: 0x443300, ei: 0.5 });
  const mGold = glow(0xffea00);
  const mRuby = glow(0xff4d6d);

  // Monumental Escher Rotating Furnished Gimbal Room (-Z centerpiece)
  const gimOut = grp(null, 0, 10.5, -26.5);
  add(gimOut, TOR(0.045, 20), mBrass, 0, 0, 0, 8.6, 8.6, 1.2);
  const heroRoom = grp(gimOut, 0, 0, 0);
  add(heroRoom, BOX(), mWall, 0, 0, -2.8, 7.6, 6.2, 0.5);
  add(heroRoom, BOX(), mCarp, 0, -3.0, 0, 7.6, 0.5, 5.8);
  add(heroRoom, BOX(), mBurg, 0, 3.0, 0, 7.6, 0.5, 5.8);
  add(heroRoom, BOX(), mTeal, -3.7, 0, 0, 0.5, 6.2, 5.8);
  add(heroRoom, BOX(), mTeal, 3.7, 0, 0, 0.5, 6.2, 5.8);
  // Mini Bed & Glowing Lamp Inside Rotating Room
  add(heroRoom, BOX(), mBurg, -1.2, -2.0, -0.4, 3.2, 1.1, 3.8);
  add(heroRoom, BOX(), mWall, -1.2, -1.3, -1.7, 2.8, 0.5, 0.9);
  add(heroRoom, SPH(7), mGold, 2.0, -1.2, -1.2, 0.75, 0.75, 0.75);

  // Art-Deco Grand Hotel Marquee Arch & Sweeping Elevator Dials
  const dials = [];
  for (const s of [-1, 1]) {
    add(null, BOX(), mBurg, s * 12.6, 9.5, -22, 2.6, 19, 2.6);
    add(null, TOR(0.14, 14, PI), mBrass, s * 12.6, 14.5, -20.5, 1.6, 1.6, 1);
    const nd = add(null, BOX(), mRuby, s * 12.6, 14.5, -20.3, 0.22, 1.5, 0.22);
    dials.push({ m: nd, s });
  }
  add(null, BOX(), mNavy, 0, 19.6, -22, 28, 2.8, 2.2);
  add(null, BOX(), mGold, 0, 19.6, -20.8, 18, 1.1, 0.4);

  // Flanking Surreal Rotating Hotel Room Cubes (centers at |x|=16.5 so corners stay >= 13.0)
  const rooms = [];
  const rCols = [mBurg, mTeal, mNavy];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const z = -11 + k * 11;
      const y = 4.6 + (k === 1 ? 5.2 : 1.0);
      const rg = grp(null, s * 16.5, y, z);
      add(rg, BOX(), rCols[k], 0, 0, 0, 4.2, 3.6, 4.2);
      add(rg, BOX(), mWin, -s * 2.15, 0.2, 0, 0.25, 2.2, 2.4);
      add(rg, BOX(), mBrass, 0, -1.9, 0, 4.6, 0.35, 4.6);
      add(rg, BOX(), mCarp, 0, 1.9, 0, 4.4, 0.3, 4.4);
      add(rg, SPH(6), mGold, -s * 2.35, 1.5, 1.5, 0.38, 0.38, 0.38);
      rooms.push({ g: rg, s, k });
    }
    // Sideways Gravity-Defying Staircase & Wall Sconces
    add(null, BOX(), mCarp, s * 13.2, 7.5, -5.5, 1.6, 8.5, 1.8, 0.45, 0, 0);
    add(null, BOX(), mCarp, s * 13.2, 7.5, 5.5, 1.6, 8.5, 1.8, -0.45, 0, 0);
    add(null, BOX(), mBrass, s * 12.8, 11.8, 0, 0.8, 2.2, 3.2);
  }

  // Colossal Upside-Down Crystal Chandelier Overhead (y >= 14.8)
  const chand = grp(null, 0, 18.8, -3);
  add(chand, CYL(0.45, 0.45, 8), mBrass, 0, 1.6, 0, 1, 3.2, 1);
  add(chand, TOR(0.08, 16), mBrass, 0, 0, 0, 4.8, 4.8, 1, PI / 2, 0, 0);
  add(chand, TOR(0.08, 16), mBrass, 0, -2.0, 0, 2.8, 2.8, 1, PI / 2, 0, 0);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU;
    add(chand, OCT(), k & 1 ? mGold : mRuby, Math.cos(a) * 4.8, -1.2, Math.sin(a) * 4.8, 0.65, 1.3, 0.65);
  }
  for (const z of [-11, 8]) {
    add(null, TOR(0.04, 16, PI), mBurg, 0, 14.5, z, 13.6, 5.4, 1);
  }

  // Back Lobby Arch
  add(null, BOX(), mBurg, -13.5, 7, 23, 2.4, 14, 2.4);
  add(null, BOX(), mBurg, 13.5, 7, 23, 2.4, 14, 2.4);
  add(null, BOX(), mBrass, 0, 14.5, 23, 29, 2.0, 1.8);

  on((t) => {
    gimOut.rotation.y = t * 0.42;
    heroRoom.rotation.z = t * 0.55;
    heroRoom.rotation.x = Math.sin(t * 0.45) * 0.55;
    chand.rotation.y = -t * 0.65;
    for (const d of dials) {
      d.m.rotation.z = Math.sin(t * 1.7 + d.s) * 1.25;
    }
    for (const r of rooms) {
      if (r.k === 0) r.g.rotation.x = t * 0.6 * r.s;
      else if (r.k === 1) r.g.rotation.z = t * 0.55 * r.s;
      else r.g.rotation.y = t * 0.7 * r.s;
    }
  });
}

// 14: Living meat dimension — teeth
function d14(c) {
  const { add, grp, on } = c;
  const mMeat = mat(0xffffff, {
    tex: ['meat', 0xa4161a, 0xd62839, 0xffccd5, 2, 3],
    em: 0x3a0508,
    ei: 0.35,
    r: 0.42,
  });
  const mGum = mat(0xe53855, { em: 0x500a1a, ei: 0.35, r: 0.35 });
  const mFang = mat(0xfff8eb, { em: 0x332b1c, ei: 0.2, r: 0.22 });
  const mTongue = mat(0xff5d73, { em: 0x551220, ei: 0.3, r: 0.3 });
  const mTendon = mat(0x5a189a, { em: 0x26084a, ei: 0.45, r: 0.35 });
  const mVoid = mat(0x16030a, { r: 0.9 });
  const mLime = glow(0xccff00);
  const mEye = mat(0xfffdf5, { em: 0x333322, ei: 0.3, r: 0.15 });
  const mPupil = mat(0x16030a, { r: 0.2 });
  const mNeon = glow(0xff2a85);

  // Colossal Gnashing Maw Monolith (-Z centerpiece)
  const maw = grp(null, 0, 10.2, -26.5);
  add(maw, CYL(9.2, 9.2, 16), mVoid, 0, 0, -1.2, 1, 1.4, 1, PI / 2, 0, 0);
  const ringOut = add(maw, TOR(0.22, 18), mMeat, 0, 0, 0, 9.8, 9.8, 2.2);
  const ringIn = grp(maw, 0, 0, 0.8);
  add(ringIn, TOR(0.16, 18), mGum, 0, 0, 0, 7.6, 7.6, 1.6);
  // Radial Razor Fangs Snapping Inward
  const fangs = [];
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * TAU;
    const f = add(
      ringIn,
      CONE(6),
      mFang,
      Math.cos(a) * 6.5,
      Math.sin(a) * 6.5,
      0.4,
      1.15,
      3.2,
      1.15,
      0,
      0,
      a + PI / 2,
    );
    fangs.push({ m: f, a, k });
  }
  // Writhing Giant Tongue
  const tongue = grp(maw, 0, -4.8, 1.2);
  add(tongue, BOX(), mTongue, 0, 0, 2.0, 4.4, 1.4, 5.2);
  add(tongue, SPH(8), mTongue, 0, 0.2, 4.8, 2.2, 0.9, 2.2);

  // Twin Colossal Staring Eyeballs Flanking Maw
  const eyes = [];
  for (const s of [-1, 1]) {
    const eg = grp(null, s * 11.2, 18.2, -23.5);
    add(eg, SPH(10), mEye, 0, 0, 0, 2.4, 2.4, 2.4);
    add(eg, SPH(7), mLime, 0, 0, 2.0, 1.05, 1.05, 0.6);
    add(eg, SPH(6), mPupil, 0, 0, 2.45, 0.55, 0.55, 0.4);
    eyes.push({ g: eg, s });
  }

  // Breathing Marbled Meat Pillars, Chomping Side Teeth & Absurd Neon Butcher Signs
  const pillars = [];
  const jaws = [];
  const stalks = [];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const z = -13.5 + k * 9;
      const p = add(null, CYL(2.6, 3.2, 9), mMeat, s * 16.4, 8.2, z, 1, 16.5, 1);
      pillars.push({ m: p, k, s });
      // Sideways chomping tooth pairs
      const tf = add(null, CONE(6), mFang, s * 13.4, 4.2 + (k & 1) * 4.5, z, 0.95, 2.8, 0.95, 0, 0, (s * PI) / 2);
      jaws.push({ m: tf, s, k });
    }
    for (let k = 0; k < 3; k++) {
      const z = -9 + k * 9;
      const st = grp(null, s * 13.2, 0, z);
      add(st, CYL(0.35, 0.55, 6), mTendon, 0, 2.6, 0, 1, 5.2, 1);
      add(st, SPH(7), mLime, 0, 5.4, 0, 0.9, 0.9, 0.9);
      stalks.push({ g: st, s, k });
    }
    // Absurd Arcade Neon Butcher Sign ("PRIME CUT")
    add(null, BOX(), mGum, s * 13.4, 12.2, 0, 0.6, 2.4, 7.6);
    add(null, BOX(), mNeon, s * 13.0, 12.2, 0, 0.25, 1.5, 6.4);
  }

  // Overhead Fleshy Tendon Arches, Hanging Stalactite Fangs (tips >= y=13.6) & Drifting Eyeballs
  for (let z = -12; z <= 12; z += 8) {
    add(null, TOR(0.055, 16, PI), mMeat, 0, 14.5, z, 13.8, 5.5, 1.2);
  }
  for (let k = -2; k <= 2; k++) {
    add(null, CONE(6), mFang, k * 4.2, 17.5, -4 + (k & 1) * 8, 0.85, 3.2, 0.85, PI, 0, 0);
  }
  const floatEyes = [];
  for (let k = 0; k < 3; k++) {
    const fg = grp(null, -6 + k * 6, 15.8, -8 + k * 8);
    add(fg, SPH(8), mEye, 0, 0, 0, 1.25, 1.25, 1.25);
    add(fg, SPH(6), mPupil, 0, 0, 1.12, 0.52, 0.52, 0.35);
    floatEyes.push({ g: fg, k });
  }

  on((t) => {
    const pulse = 1 + Math.sin(t * 2.8) * 0.06;
    ringOut.scale.set(9.8 * pulse, 9.8 * pulse, 2.2);
    ringIn.rotation.z = t * 0.55;
    const chomp = Math.sin(t * 4.2) * 0.75;
    for (const f of fangs) {
      const r = 6.5 - chomp;
      f.m.position.set(Math.cos(f.a) * r, Math.sin(f.a) * r, 0.4);
    }
    tongue.rotation.y = Math.sin(t * 2.5) * 0.32;
    tongue.rotation.x = Math.sin(t * 3.8) * 0.16;
    for (const e of eyes) {
      e.g.rotation.y = Math.sin(t * 1.4 + e.s) * 0.55;
      e.g.rotation.x = Math.cos(t * 1.1) * 0.25;
    }
    for (const p of pillars) {
      const b = 1 + Math.sin(t * 2.4 + p.k * 1.1 + p.s) * 0.11;
      p.m.scale.set(b, 16.5, b);
    }
    for (const j of jaws) {
      j.m.position.x = j.s * (13.4 - Math.abs(Math.sin(t * 3.6 + j.k)) * 0.9);
    }
    for (const st of stalks) {
      st.g.rotation.z = st.s * (0.18 + Math.sin(t * 2.3 + st.k) * 0.16);
    }
    for (const fe of floatEyes) {
      fe.g.position.y = 15.8 + Math.sin(t * 1.9 + fe.k * 1.7) * 0.95;
      fe.g.rotation.y = Math.sin(t * 1.6 + fe.k) * 0.9;
    }
  });
}

const BUILDERS = [d0, d1, d2, d3, d4, d5, d6, d7, d8, d9, d10, d11, d12, d13, d14];

export function district(i) {
  const idx = ((Math.floor(Number.isFinite(i) ? i : 0) % BUILDERS.length) + BUILDERS.length) % BUILDERS.length;
  const c = makeCtx();
  BUILDERS[idx](c);
  const tick = (t) => {
    const time = Number.isFinite(t) ? t : 0;
    for (let k = 0; k < c.anims.length; k++) c.anims[k](time);
  };
  tick(0);
  return { root: c.root, tick };
}
