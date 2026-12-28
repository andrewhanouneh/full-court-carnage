import * as T from 'three';

const G = new Map();
const M = new Map();

const geo = (k, fn) => {
  let g = G.get(k);
  if (!g) {
    g = fn();
    G.set(k, g);
  }
  return g;
};

const mat = (k, cfg, phys = false) => {
  let m = M.get(k);
  if (!m) {
    m = phys ? new T.MeshPhysicalMaterial(cfg) : new T.MeshStandardMaterial(cfg);
    M.set(k, m);
  }
  return m;
};

const box = (w, h, d) => geo(`b:${w},${h},${d}`, () => new T.BoxGeometry(w, h, d));
const cyl = (rt, rb, h, s = 16, o = false) =>
  geo(`c:${rt},${rb},${h},${s},${o ? 1 : 0}`, () => new T.CylinderGeometry(rt, rb, h, s, 1, o));
const con = (r, h, s = 16) => geo(`k:${r},${h},${s}`, () => new T.ConeGeometry(r, h, s));
const sph = (r, ws = 16, hs = 12) => geo(`s:${r},${ws},${hs}`, () => new T.SphereGeometry(r, ws, hs));
const tor = (r, t, rs = 10, ts = 24, a = Math.PI * 2) =>
  geo(`t:${r},${t},${rs},${ts},${a}`, () => new T.TorusGeometry(r, t, rs, ts, a));

const lathe = (k, pts, s = 20) =>
  geo(
    `l:${k}`,
    () =>
      new T.LatheGeometry(
        pts.map(([x, y]) => new T.Vector2(x, y)),
        s,
      ),
  );

const tube = (k, pts, r, seg = 24, rad = 8) =>
  geo(
    `u:${k}`,
    () => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), seg, r, rad, false),
  );

const ext = (k, fn, depth, bevel = 0.04) =>
  geo(`e:${k}`, () => {
    const sh = new T.Shape();
    fn(sh);
    const g = new T.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 10,
    });
    g.translate(0, 0, -depth * 0.5);
    return g;
  });

const add = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, sh = true) => {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.scale.set(sx, sy, sz);
  if (sh) {
    o.castShadow = true;
    o.receiveShadow = true;
  }
  p.add(o);
  return o;
};

function pal() {
  return {
    cream: mat('cream', { color: 0xf2e7d3, roughness: 0.55, metalness: 0.08 }),
    ivory: mat('ivory', { color: 0xf7f0e2, roughness: 0.45, metalness: 0.05 }),
    stone: mat('stone', { color: 0x767d87, roughness: 0.82, metalness: 0.08 }),
    slate: mat('slate', { color: 0x363d49, roughness: 0.65, metalness: 0.25 }),
    obsidian: mat('obsidian', { color: 0x1b2029, roughness: 0.35, metalness: 0.4 }),
    brick: mat('brick', { color: 0x8f3d32, roughness: 0.8, metalness: 0.05 }),
    red: mat('red', { color: 0xc9352b, roughness: 0.32, metalness: 0.2 }),
    burgundy: mat('burgundy', { color: 0x5c1824, roughness: 0.42, metalness: 0.18 }),
    velvet: mat('velvet', { color: 0x9c182a, roughness: 0.85, metalness: 0.05 }),
    teal: mat('teal', { color: 0x2a6f77, roughness: 0.48, metalness: 0.18 }),
    verdigris: mat('verdigris', { color: 0x4ca38c, roughness: 0.45, metalness: 0.35 }),
    navy: mat('navy', { color: 0x1a2c44, roughness: 0.45, metalness: 0.25 }),
    coral: mat('coral', { color: 0xd95638, roughness: 0.35, metalness: 0.25 }),
    timber: mat('timber', { color: 0x5e412b, roughness: 0.85, metalness: 0.05 }),
    chrome: mat('chrome', { color: 0xe6eef5, roughness: 0.14, metalness: 0.94 }),
    chrome2: mat('chrome2', { color: 0xedf4fa, roughness: 0.12, metalness: 0.96, side: T.DoubleSide }),
    brass: mat('brass', { color: 0xcfa049, roughness: 0.28, metalness: 0.86 }),
    gold: mat('gold', { color: 0xf0be4f, roughness: 0.2, metalness: 0.92 }),
    gold2: mat('gold2', { color: 0xf4c75c, roughness: 0.18, metalness: 0.93, side: T.DoubleSide }),
    copper: mat('copper', { color: 0xb8663d, roughness: 0.34, metalness: 0.82 }),
    iron: mat('iron', { color: 0x2c333c, roughness: 0.5, metalness: 0.75 }),
    water: mat('water', {
      color: 0x1d6878,
      roughness: 0.12,
      metalness: 0.4,
      transparent: true,
      opacity: 0.85,
    }),
    glass: mat(
      'glass',
      {
        color: 0x7fdcf0,
        roughness: 0.08,
        metalness: 0.12,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        clearcoat: 1,
      },
      true,
    ),
    glassWarm: mat('glassWarm', {
      color: 0xffe4a8,
      emissive: 0xffb347,
      emissiveIntensity: 0.9,
      roughness: 0.15,
      transparent: true,
      opacity: 0.65,
    }),
    steam: mat('steam', {
      color: 0xfff8ef,
      emissive: 0xffe8cc,
      emissiveIntensity: 0.25,
      roughness: 0.7,
      transparent: true,
      opacity: 0.55,
    }),
    broth: mat('broth', { color: 0xe87b28, emissive: 0xd95814, emissiveIntensity: 1.1, roughness: 0.18 }),
    neonRed: mat('neonRed', { color: 0xff6b5c, emissive: 0xff2f24, emissiveIntensity: 2.1, roughness: 0.2 }),
    neonCyan: mat('neonCyan', {
      color: 0x99f3ff,
      emissive: 0x26d8ff,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    }),
    neonGold: mat('neonGold', {
      color: 0xfff0b3,
      emissive: 0xffc23d,
      emissiveIntensity: 2.2,
      roughness: 0.18,
    }),
    wWarm: mat('wWarm', { color: 0xffe9ab, emissive: 0xffb84d, emissiveIntensity: 1.5, roughness: 0.2 }),
    wHot: mat('wHot', { color: 0xfff8dc, emissive: 0xffda73, emissiveIntensity: 2.2, roughness: 0.15 }),
    wCool: mat('wCool', { color: 0xc2ecff, emissive: 0x56c6ff, emissiveIntensity: 1.4, roughness: 0.2 }),
    wDark: mat('wDark', { color: 0x1a2332, roughness: 0.22, metalness: 0.65 }),
  };
}

function mkWins(root, P) {
  const b = { w: [], h: [], c: [], d: [] };
  const ms = { w: P.wWarm, h: P.wHot, c: P.wCool, d: P.wDark };
  const u = box(1, 1, 1);
  const d = new T.Object3D();
  const push = (k, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
    b[k].push([x, y, z, sx, sy, sz, rx, ry, rz]);
  return {
    add: push,
    grid(x0, y0, z0, nx, ny, dx, dy, ww, wh, wd, ry = 0, seed = 1) {
      const c = Math.cos(ry),
        s = Math.sin(ry);
      for (let iy = 0; iy < ny; iy++) {
        for (let ix = 0; ix < nx; ix++) {
          const lx = (ix - (nx - 1) * 0.5) * dx;
          const v = (ix * 13 + iy * 29 + seed * 7) % 11;
          const k = v < 2 ? 'd' : v < 6 ? 'w' : v < 9 ? 'h' : 'c';
          push(k, x0 + lx * c, y0 + iy * dy, z0 - lx * s, ww, wh, wd, 0, ry, 0);
        }
      }
    },
    ring(cx, cy, cz, r, n, ww, wh, wd, seed = 1, rx = 1, rz = 1) {
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2;
        const v = (j * 19 + seed * 11) % 9;
        const k = v < 2 ? 'd' : v < 5 ? 'w' : v < 7 ? 'h' : 'c';
        push(k, cx + Math.sin(a) * r * rx, cy, cz + Math.cos(a) * r * rz, ww, wh, wd, 0, a, 0);
      }
    },
    flush() {
      for (const k of ['w', 'h', 'c', 'd']) {
        const a = b[k];
        if (!a.length) continue;
        const im = new T.InstancedMesh(u, ms[k], a.length);
        for (let j = 0; j < a.length; j++) {
          const [x, y, z, sx, sy, sz, rx, ry, rz] = a[j];
          d.position.set(x, y, z);
          d.rotation.set(rx, ry, rz);
          d.scale.set(sx, sy, sz);
          d.updateMatrix();
          im.setMatrixAt(j, d.matrix);
        }
        im.instanceMatrix.needsUpdate = true;
        root.add(im);
      }
    },
  };
}

function soupDiner(P) {
  const g = new T.Group();
  const W = mkWins(g, P);

  add(g, box(8.6, 0.42, 7.4), P.stone, 0, 0.21, 0);
  add(g, box(8.3, 0.14, 7.1), P.chrome, 0, 0.48, 0);
  add(g, box(7.5, 2.85, 6.0), P.cream, 0, 1.98, -0.1);
  add(g, box(7.66, 0.42, 6.16), P.red, 0, 0.85, -0.1);
  add(g, box(7.74, 0.12, 6.24), P.chrome, 0, 1.12, -0.1);
  add(g, box(7.76, 0.22, 6.26), P.chrome, 0, 3.28, -0.1);
  add(g, box(7.68, 0.09, 6.18), P.neonRed, 0, 3.44, -0.1, 0, 0, 0, 1, 1, 1, false);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(g, cyl(0.32, 0.32, 2.9, 12), P.chrome, sx * 3.72, 2.0, -0.1 + sz * 2.98);
    }
  }

  add(g, box(3.2, 2.6, 1.1), P.chrome, 0, 1.85, 3.15);
  add(g, box(3.6, 0.26, 1.35), P.red, 0, 3.1, 3.25);
  add(g, box(3.66, 0.08, 1.4), P.neonGold, 0, 2.94, 3.25, 0, 0, 0, 1, 1, 1, false);
  add(g, box(1.5, 1.95, 0.12), P.wHot, 0, 1.55, 3.7, 0, 0, 0, 1, 1, 1, false);
  for (let i = -3; i <= 3; i++) {
    if (Math.abs(i) > 1) {
      add(g, cyl(0.16, 0.1, 0.55, 10), P.chrome, i * 0.92, 0.72, 3.35);
      add(g, cyl(0.24, 0.22, 0.12, 12), P.red, i * 0.92, 1.03, 3.35);
    }
  }
  W.grid(-2.45, 2.15, 2.94, 2, 1, 0.95, 1, 0.72, 1.25, 0.12, 0, 2);
  W.grid(2.45, 2.15, 2.94, 2, 1, 0.95, 1, 0.72, 1.25, 0.12, 0, 5);
  W.grid(0, 2.15, -3.14, 6, 1, 1.05, 1, 0.74, 1.25, 0.12, Math.PI, 3);
  W.grid(3.8, 2.15, -0.1, 5, 1, 1.05, 1, 0.74, 1.25, 0.12, Math.PI / 2, 4);
  W.grid(-3.8, 2.15, -0.1, 5, 1, 1.05, 1, 0.74, 1.25, 0.12, -Math.PI / 2, 6);

  const bowl1 = lathe('sdB1', [
    [2.45, 0],
    [2.95, 0.8],
    [3.2, 2.1],
    [3.28, 3.4],
    [3.42, 3.7],
    [3.05, 3.75],
  ]);
  add(g, bowl1, P.ivory, 0, 3.55, -0.1);
  add(g, tor(3.32, 0.11, 10, 28), P.burgundy, 0, 7.12, -0.1, Math.PI / 2);
  add(g, tor(3.15, 0.08, 8, 28), P.brass, 0, 5.45, -0.1, Math.PI / 2);
  for (const s of [-1, 1]) {
    add(
      g,
      tor(0.75, 0.14, 10, 18, Math.PI),
      P.brass,
      s * 3.12,
      5.55,
      -0.1,
      0,
      s > 0 ? 0 : Math.PI,
      -Math.PI / 2,
    );
  }
  add(g, box(2.5, 2.8, 1.15), P.chrome, 0, 5.35, 2.88);
  add(g, box(2.75, 0.18, 1.35), P.red, 0, 6.82, 2.92);
  W.grid(0, 4.9, 3.48, 3, 2, 0.72, 1.05, 0.48, 0.76, 0.1, 0, 9);
  W.ring(0, 4.75, -0.1, 3.16, 16, 0.48, 0.85, 0.12, 7);
  W.ring(0, 6.1, -0.1, 3.27, 16, 0.48, 0.85, 0.12, 11);

  add(g, cyl(3.15, 3.15, 0.22, 24), P.slate, 0, 7.36, -0.1);
  add(g, tor(3.08, 0.05, 8, 28), P.chrome, 0, 7.82, -0.1, Math.PI / 2);
  add(g, cyl(2.42, 2.48, 3.6, 24), P.red, 0, 9.25, -0.1);
  add(g, cyl(2.5, 2.5, 0.55, 24), P.cream, 0, 9.3, -0.1);
  add(g, tor(2.52, 0.09, 8, 24), P.chrome, 0, 7.65, -0.1, Math.PI / 2);
  add(g, tor(2.5, 0.09, 8, 24), P.chrome, 0, 10.95, -0.1, Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    add(g, box(0.18, 3.55, 0.24), P.chrome, Math.sin(a) * 2.48, 9.25, -0.1 + Math.cos(a) * 2.48, 0, a, 0);
  }
  W.ring(0, 8.3, -0.1, 2.5, 16, 0.36, 0.68, 0.1, 13);
  W.ring(0, 9.3, -0.1, 2.54, 16, 0.38, 0.42, 0.1, 15);
  W.ring(0, 10.25, -0.1, 2.48, 16, 0.36, 0.68, 0.1, 17);

  add(g, box(1.5, 10.2, 1.25), P.slate, 0, 8.5, -2.85);
  for (const sx of [-0.55, 0, 0.55]) add(g, box(0.12, 10.4, 0.22), P.chrome, sx, 8.6, -3.48);
  W.grid(0, 5.2, -3.49, 2, 7, 0.55, 1.15, 0.26, 0.72, 0.08, Math.PI, 21);

  const bowl2 = lathe('sdB2', [
    [1.65, 0],
    [2.15, 0.75],
    [2.52, 1.9],
    [2.65, 2.95],
    [2.8, 3.25],
    [2.35, 3.3],
    [2.25, 2.85],
  ]);
  add(g, bowl2, P.ivory, 0, 11.0, -0.1);
  add(g, tor(2.74, 0.12, 10, 28), P.brass, 0, 14.15, -0.1, Math.PI / 2);
  add(g, tor(2.42, 0.07, 8, 24), P.red, 0, 12.6, -0.1, Math.PI / 2);
  add(g, cyl(2.26, 2.26, 0.14, 24), P.broth, 0, 13.95, -0.1, 0, 0, 0, 1, 1, 1, false);
  W.ring(0, 12.05, -0.1, 2.38, 12, 0.42, 0.62, 0.1, 23);
  W.ring(0, 13.3, -0.1, 2.66, 12, 0.44, 0.62, 0.1, 27);

  const st1 = tube(
    'sdSt1',
    [
      [-1.1, 14.0, 0.7],
      [-1.35, 14.9, 0.4],
      [-0.95, 15.8, 0.8],
      [-1.25, 16.6, 0.5],
    ],
    0.13,
    18,
    8,
  );
  const st2 = tube(
    'sdSt2',
    [
      [1.0, 14.0, -0.6],
      [1.25, 14.8, -0.2],
      [0.85, 15.6, -0.5],
      [1.1, 16.3, -0.1],
    ],
    0.11,
    18,
    8,
  );
  add(g, st1, P.steam, 0, 0, 0, 0, 0, 0, 1, 1, 1, false);
  add(g, st2, P.steam, 0, 0, 0, 0, 0, 0, 1, 1, 1, false);

  const sp = new T.Group();
  sp.position.set(0.15, 14.1, 0.15);
  sp.rotation.set(0.16, 0.24, -0.28);
  const spBowl = geo('sdSpBowl', () => {
    const sg = new T.SphereGeometry(1.42, 22, 14, 0, Math.PI * 2, Math.PI * 0.54, Math.PI * 0.46);
    sg.scale(0.86, 0.54, 1.38);
    return sg;
  });
  add(sp, spBowl, P.chrome2, 0, 0.52, 0.72, 0.28, 0, 0);
  add(sp, tor(1.4, 0.08, 10, 26), P.chrome, 0, 0.45, 0.72, Math.PI / 2 + 0.28, 0, 0, 0.86, 1.38, 1);
  const spStem = tube(
    'sdSpStem',
    [
      [0, 0.35, -0.82],
      [0, 1.35, -1.05],
      [0, 3.6, -1.18],
      [0, 5.75, -1.35],
      [0, 6.45, -1.42],
    ],
    0.2,
    22,
    10,
  );
  add(sp, spStem, P.chrome);
  const spBlade = ext(
    'sdSpBlade',
    (s) => {
      s.moveTo(-0.14, 0);
      s.lineTo(-0.34, 4.9);
      s.quadraticCurveTo(0, 5.65, 0.34, 4.9);
      s.lineTo(0.14, 0);
      s.closePath();
    },
    0.14,
    0.03,
  );
  add(sp, spBlade, P.chrome, 0, 1.25, -1.2, -0.09, 0, 0);
  for (const y of [1.8, 3.2, 4.6, 5.8])
    add(sp, tor(0.27, 0.055, 8, 16), P.brass, 0, y, -1.08 - (y - 1.5) * 0.06, Math.PI / 2 - 0.08);
  add(sp, sph(0.32, 14, 10), P.neonRed, 0, 6.72, -1.46, 0, 0, 0, 1, 1, 1, false);
  g.add(sp);

  W.flush();
  return g;
}

function harborFish(P) {
  const g = new T.Group();
  const W = mkWins(g, P);

  add(g, box(8.8, 0.7, 7.6), P.stone, 0, 0.35, 0);
  add(g, box(8.82, 0.14, 7.62), P.timber, 0, 0.72, 0);
  add(g, box(8.2, 0.12, 1.35), P.water, 0, 0.68, 3.05, 0, 0, 0, 1, 1, 1, false);
  for (let i = -3; i <= 3; i++) {
    add(g, cyl(0.14, 0.16, 1.05, 10), P.timber, i * 1.25, 0.52, 3.68);
    if (i % 2 === 0) add(g, cyl(0.15, 0.18, 0.35, 10), P.iron, i * 1.25, 0.94, 2.38);
  }
  for (const sx of [-2.4, 2.4]) {
    add(g, tor(0.28, 0.08, 8, 16), P.red, sx, 1.15, 2.44);
    add(g, cyl(0.06, 0.08, 1.45, 8), P.iron, sx * 0.65, 1.48, 2.45);
    add(g, sph(0.18, 10, 8), P.neonGold, sx * 0.65, 2.28, 2.45, 0, 0, 0, 1, 1, 1, false);
  }

  add(g, box(6.2, 2.75, 4.7), P.brick, 0, 2.12, -0.35);
  add(g, box(6.55, 0.24, 5.05), P.teal, 0, 3.55, -0.35);
  add(g, box(2.1, 2.35, 0.8), P.teal, 0, 1.92, 2.12);
  add(g, box(1.25, 1.75, 0.12), P.wWarm, 0, 1.62, 2.53, 0, 0, 0, 1, 1, 1, false);
  W.grid(-2.05, 2.2, 2.04, 2, 1, 0.9, 1, 0.52, 0.9, 0.1, 0, 2);
  W.grid(2.05, 2.2, 2.04, 2, 1, 0.9, 1, 0.52, 0.9, 0.1, 0, 4);
  W.grid(0, 2.2, -2.74, 5, 1, 1.05, 1, 0.56, 0.9, 0.1, Math.PI, 6);
  W.grid(3.14, 2.2, -0.35, 3, 1, 1.25, 1, 0.56, 0.9, 0.1, Math.PI / 2, 8);
  W.grid(-3.14, 2.2, -0.35, 3, 1, 1.25, 1, 0.56, 0.9, 0.1, -Math.PI / 2, 10);

  const tailFin = ext(
    'hfTail',
    (s) => {
      s.moveTo(0, 0);
      s.quadraticCurveTo(1.5, 0.15, 2.35, 1.5);
      s.quadraticCurveTo(1.2, 1.8, 0.35, 2.25);
      s.lineTo(0, 1.7);
      s.closePath();
    },
    0.32,
    0.04,
  );
  add(g, tailFin, P.copper, 0.45, 3.35, -0.25, 0, 0.25, 0);
  add(g, tailFin, P.copper, -0.45, 3.35, -0.25, 0, Math.PI - 0.25, 0);

  const fBody = lathe(
    'hfBody',
    [
      [1.15, 0],
      [1.62, 1.1],
      [2.12, 3.1],
      [2.32, 5.2],
      [2.22, 7.3],
      [1.92, 9.1],
      [1.5, 10.6],
      [1.18, 11.4],
    ],
    24,
  );
  add(g, fBody, P.ivory, 0, 4.4, -0.25, 0, 0, 0, 0.92, 1, 1.08);
  const bands = [
    [5.8, 1.65, P.red],
    [7.6, 2.08, P.teal],
    [9.6, 2.28, P.red],
    [11.7, 2.18, P.teal],
    [13.5, 1.86, P.red],
  ];
  for (const [y, r, m] of bands) {
    add(g, cyl(r * 0.99, r * 1.01, 0.68, 24), m, 0, y, -0.25, 0, 0, 0, 0.93, 1, 1.09);
    add(g, tor(r * 1.01, 0.06, 8, 24), P.brass, 0, y + 0.35, -0.25, Math.PI / 2, 0, 0, 0.93, 1.09, 1);
  }
  W.ring(0, 6.7, -0.25, 1.98, 12, 0.38, 0.44, 0.12, 14, 0.93, 1.09);
  W.ring(0, 8.6, -0.25, 2.28, 12, 0.4, 0.46, 0.12, 17, 0.93, 1.09);
  W.ring(0, 12.6, -0.25, 2.1, 12, 0.38, 0.44, 0.12, 19, 0.93, 1.09);

  const pec = ext(
    'hfPec',
    (s) => {
      s.moveTo(0, 0);
      s.quadraticCurveTo(1.15, 0.55, 1.65, -0.25);
      s.quadraticCurveTo(1.25, -1.2, 0, -1.55);
      s.closePath();
    },
    0.22,
    0.03,
  );
  add(g, pec, P.verdigris, 1.95, 9.4, -0.05, 0.15, -0.25, -0.18);
  add(g, pec, P.verdigris, -1.95, 9.4, -0.05, 0.15, Math.PI + 0.25, 0.18);
  const dors = ext(
    'hfDors',
    (s) => {
      s.moveTo(0, 0);
      s.lineTo(1.05, 0.95);
      s.lineTo(0.45, 2.0);
      s.lineTo(1.25, 3.1);
      s.lineTo(0.55, 4.4);
      s.lineTo(1.05, 5.6);
      s.lineTo(0, 6.8);
      s.closePath();
    },
    0.26,
    0.03,
  );
  add(g, dors, P.copper, 0, 6.3, -2.55, 0, Math.PI / 2, 0);

  const clk = new T.Group();
  clk.position.set(0, 10.1, 2.26);
  add(clk, cyl(1.18, 1.24, 0.36, 24), P.brass, 0, 0, -0.08, Math.PI / 2);
  add(clk, tor(1.16, 0.12, 10, 24), P.gold, 0, 0, 0.12);
  add(clk, cyl(1.05, 1.05, 0.08, 24), P.wHot, 0, 0, 0.09, Math.PI / 2, 0, 0, 1, 1, 1, false);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    add(
      clk,
      box(0.06, i % 3 === 0 ? 0.2 : 0.12, 0.05),
      P.obsidian,
      Math.sin(a) * 0.84,
      Math.cos(a) * 0.84,
      0.16,
      0,
      0,
      -a,
    );
  }
  add(clk, box(0.09, 0.62, 0.06), P.obsidian, -0.18, 0.12, 0.18, 0, 0, 0.95);
  add(clk, box(0.07, 0.82, 0.06), P.obsidian, 0.2, 0.22, 0.2, 0, 0, -0.72);
  add(clk, sph(0.11, 10, 8), P.brass, 0, 0, 0.22);
  g.add(clk);

  add(g, box(1.5, 0.95, 0.85), P.brass, 0, 13.7, 1.72);
  add(g, box(1.15, 0.65, 0.14), P.wHot, 0, 13.72, 2.12, 0, 0, 0, 1, 1, 1, false);
  for (const s of [-1, 1]) {
    add(g, tor(0.42, 0.09, 10, 18), P.brass, s * 1.22, 14.85, 0.55, 0, s * 0.85, 0);
    add(g, sph(0.36, 12, 10), P.neonGold, s * 1.22, 14.85, 0.55, 0, 0, 0, 1, 1, 1, false);
  }

  add(g, cyl(1.68, 1.38, 0.34, 16), P.slate, 0, 15.9, -0.25);
  add(g, tor(1.62, 0.05, 8, 24), P.brass, 0, 16.45, -0.25, Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    add(g, cyl(0.03, 0.03, 0.45, 6), P.iron, Math.sin(a) * 1.62, 16.25, -0.25 + Math.cos(a) * 1.62);
  }
  add(g, cyl(1.12, 1.12, 1.65, 8), P.glass, 0, 16.9, -0.25, 0, 0, 0, 1, 1, 1, false);
  add(g, cyl(0.64, 0.64, 1.2, 12), P.neonGold, 0, 16.9, -0.25, 0, 0, 0, 1, 1, 1, false);
  for (const dy of [-0.32, 0, 0.32]) add(g, tor(0.7, 0.04, 6, 16), P.brass, 0, 16.9 + dy, -0.25, Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    add(g, box(0.08, 1.7, 0.08), P.iron, Math.sin(a) * 1.14, 16.9, -0.25 + Math.cos(a) * 1.14);
  }
  const cup = lathe(
    'hfCup',
    [
      [1.28, 0],
      [1.18, 0.4],
      [0.85, 0.95],
      [0.25, 1.35],
      [0.02, 1.65],
    ],
    16,
  );
  add(g, cup, P.verdigris, 0, 17.7, -0.25);
  add(g, cyl(0.04, 0.08, 0.95, 8), P.gold, 0, 19.35, -0.25);
  add(g, sph(0.14, 10, 8), P.gold, 0, 19.72, -0.25);

  const crane = (cx, cz, ry, h, jib) => {
    const c = new T.Group();
    c.position.set(cx, 0.72, cz);
    c.rotation.y = ry;
    for (const sx of [-0.34, 0.34]) {
      for (const sz of [-0.34, 0.34]) add(c, box(0.09, h, 0.09), P.iron, sx, h * 0.5, sz);
    }
    for (let y = 0.8; y < h; y += 1.1) add(c, box(0.76, 0.07, 0.76), P.iron, 0, y, 0);
    add(c, box(0.92, 0.88, 1.1), P.coral, 0, h + 0.44, -0.05);
    add(c, box(0.7, 0.45, 0.08), P.wHot, 0, h + 0.48, 0.52, 0, 0, 0, 1, 1, 1, false);
    add(c, box(0.24, 0.24, jib), P.iron, 0, h + 1.45, jib * 0.42, -0.45, 0, 0);
    add(c, box(0.28, 0.45, 0.55), P.slate, 0, h + 0.4, -0.78);
    const tipZ = jib * 0.82;
    const tipY = h + 1.45 + Math.sin(0.45) * jib * 0.44;
    add(c, cyl(0.025, 0.025, 2.9, 6), P.brass, 0, tipY - 1.45, tipZ);
    add(c, box(0.68, 0.62, 0.68), P.brass, 0, tipY - 3.15, tipZ);
    add(c, box(0.45, 0.24, 0.7), P.wWarm, 0, tipY - 3.15, tipZ, 0, 0, 0, 1, 1, 1, false);
    g.add(c);
  };
  crane(-3.25, 1.55, 0.62, 5.6, 3.1);
  crane(3.25, -1.2, -2.35, 4.6, 2.75);

  W.flush();
  return g;
}

function retroObs(P) {
  const g = new T.Group();
  const W = mkWins(g, P);

  add(g, cyl(4.15, 4.3, 0.42, 12), P.stone, 0, 0.21, 0, 0, 0, 0, 1, 1, 0.88);
  add(g, cyl(3.75, 3.85, 0.26, 12), P.cream, 0, 0.54, 0, 0, 0, 0, 1, 1, 0.88);
  for (let i = 0; i < 6; i++) add(g, box(0.08, 0.05, 7.2), P.brass, 0, 0.44, 0, 0, (i / 6) * Math.PI, 0);

  add(g, cyl(3.02, 3.12, 3.8, 24), P.ivory, 0, 2.55, 0);
  add(g, cyl(3.32, 3.18, 0.36, 24), P.teal, 0, 4.55, 0);
  add(g, tor(3.26, 0.06, 8, 28), P.brass, 0, 5.05, 0, Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    add(g, box(0.18, 3.9, 0.42), P.cream, Math.sin(a) * 3.1, 2.58, Math.cos(a) * 3.1, 0, a, 0);
    if (i % 3 === 0) {
      add(
        g,
        cyl(0.08, 0.05, 0.95, 8),
        P.brass,
        Math.sin(a + 0.26) * 2.95,
        5.15,
        Math.cos(a + 0.26) * 2.95,
        0.55,
        a + 0.26,
        0,
      );
    }
  }
  W.ring(0, 1.95, 0, 3.1, 18, 0.48, 0.95, 0.1, 5);
  W.ring(0, 3.45, 0, 3.06, 18, 0.48, 0.85, 0.1, 9);

  add(g, box(2.8, 0.35, 1.15), P.stone, 0, 0.65, 3.25);
  const can = ext(
    'roCan',
    (s) => {
      s.moveTo(-1.85, 0);
      s.quadraticCurveTo(0, 0.82, 1.85, 0);
      s.lineTo(1.65, -0.22);
      s.quadraticCurveTo(0, 0.52, -1.65, -0.22);
      s.closePath();
    },
    1.3,
    0.03,
  );
  add(g, can, P.teal, 0, 3.15, 3.25);
  add(g, box(2.5, 0.08, 0.9), P.neonCyan, 0, 3.06, 3.25, 0, 0, 0, 1, 1, 1, false);
  add(g, box(1.5, 2.15, 0.14), P.wHot, 0, 1.85, 3.08, 0, 0, 0, 1, 1, 1, false);
  for (const sx of [-1.45, 1.45]) {
    add(g, cyl(0.06, 0.08, 1.15, 8), P.brass, sx, 1.25, 3.65);
    add(g, sph(0.18, 10, 8), P.neonGold, sx, 1.88, 3.65, 0, 0, 0, 1, 1, 1, false);
  }

  add(g, cyl(1.75, 2.25, 3.1, 16), P.navy, 0, 6.1, 0);
  add(g, tor(2.1, 0.14, 10, 24), P.brass, 0, 7.25, 0, Math.PI / 2);

  const py = 10.4;
  add(g, sph(2.05, 20, 14), P.navy, 0, py, 0);
  W.ring(0, py, 0, 2.08, 14, 0.36, 0.44, 0.1, 13);
  W.ring(0, py + 0.85, 0, 1.88, 10, 0.32, 0.36, 0.1, 17);
  W.ring(0, py - 0.85, 0, 1.88, 10, 0.32, 0.36, 0.1, 21);
  add(g, tor(2.48, 0.055, 8, 28), P.gold, 0, py, 0, 0.65, 0.3, 0);
  add(g, tor(2.68, 0.05, 8, 28), P.brass, 0, py, 0, -0.55, 0.9, 0.3);
  add(g, sph(3.04, 24, 18), P.glass, 0, py, 0, 0, 0, 0, 1, 1, 1, false);
  for (let i = 0; i < 6; i++) add(g, tor(3.06, 0.055, 8, 32), P.brass, 0, py, 0, 0, (i / 6) * Math.PI, 0);
  add(g, tor(3.16, 0.11, 10, 32), P.brass, 0, py, 0, Math.PI / 2);

  const ringG = new T.Group();
  ringG.position.set(0, py, 0);
  ringG.rotation.set(0.32, 0, -0.22);
  add(ringG, tor(3.85, 0.22, 8, 36), P.brass, 0, 0, 0, Math.PI / 2, 0, 0, 1, 1, 0.25);
  add(ringG, tor(3.62, 0.06, 6, 36), P.neonCyan, 0, 0, 0, Math.PI / 2, 0, 0, 1, 1, 1, false);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    add(
      ringG,
      sph(0.11, 8, 6),
      P.neonGold,
      Math.cos(a) * 3.92,
      0,
      Math.sin(a) * 3.92,
      0,
      0,
      0,
      1,
      1,
      1,
      false,
    );
  }
  g.add(ringG);

  const fin = ext(
    'roFin',
    (s) => {
      s.moveTo(0, 0);
      s.lineTo(1.55, 0.5);
      s.quadraticCurveTo(1.85, 5.2, 1.35, 9.6);
      s.quadraticCurveTo(0.85, 13.0, 0.12, 14.3);
      s.lineTo(-0.35, 13.4);
      s.quadraticCurveTo(0.35, 9.2, 0.1, 4.4);
      s.lineTo(-0.2, 0.2);
      s.closePath();
    },
    0.26,
    0.04,
  );
  const finAngles = [0.64, Math.PI - 0.64, Math.PI + 0.64, -0.64];
  for (const a of finAngles) {
    const fg = new T.Group();
    fg.rotation.y = a;
    add(fg, fin, P.cream, 2.75, 0.65, 0);
    add(fg, box(0.18, 12.2, 0.32), P.coral, 4.15, 7.2, 0, 0, 0, 0.08);
    for (const fy of [3.8, 7.4, 11.0]) {
      add(fg, sph(0.2, 10, 8), P.neonCyan, 3.72 - (fy - 3.8) * 0.06, fy, 0, 0, 0, 0, 1, 1, 1, false);
    }
    g.add(fg);
  }

  const dome = geo('roDome', () => new T.SphereGeometry(1.52, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.54));
  add(g, cyl(1.62, 1.72, 0.55, 20), P.brass, 0, 13.45, 0);
  add(g, dome, P.ivory, 0, 13.68, 0);
  add(g, box(0.56, 1.6, 1.8), P.slate, 0, 14.45, 0.25);
  add(g, cyl(0.28, 0.38, 2.35, 14), P.brass, 0, 15.1, 1.12, 0.78, 0, 0);
  add(g, cyl(0.31, 0.31, 0.16, 14), P.neonCyan, 0, 15.9, 1.94, 0.78, 0, 0, 1, 1, 1, false);
  add(g, cyl(0.05, 0.12, 3.55, 10), P.chrome, 0, 16.85, -0.15);
  for (const [y, r] of [
    [16.1, 0.95],
    [16.95, 0.68],
    [17.7, 0.42],
  ]) {
    add(g, tor(r, 0.045, 8, 20), P.gold, 0, y, -0.15, Math.PI / 2);
  }
  add(g, sph(0.24, 12, 10), P.neonCyan, 0, 18.72, -0.15, 0, 0, 0, 1, 1, 1, false);

  W.flush();
  return g;
}

function decoOpera(P) {
  const g = new T.Group();
  const W = mkWins(g, P);

  add(g, box(8.8, 0.45, 7.7), P.obsidian, 0, 0.225, 0);
  add(g, box(8.4, 0.24, 7.3), P.ivory, 0, 0.56, 0);
  add(g, box(3.4, 0.52, 1.25), P.velvet, 0, 0.42, 3.22);
  for (const sx of [-1.72, 1.72]) add(g, box(0.12, 0.68, 1.3), P.gold, sx, 0.52, 3.22);

  add(g, box(7.8, 4.6, 5.9), P.burgundy, 0, 2.95, -0.1);
  add(g, box(8.0, 0.28, 6.1), P.gold, 0, 5.28, -0.1);
  for (const sx of [-3.65, -2.55, 2.55, 3.65]) {
    add(g, box(0.45, 4.75, 0.42), P.ivory, sx, 2.98, 2.86);
    add(g, box(0.18, 4.85, 0.48), P.gold, sx, 3.0, 2.9);
  }
  for (const sx of [-1.25, 0, 1.25]) {
    add(g, box(0.92, 2.7, 0.14), P.wHot, sx, 2.05, 2.88, 0, 0, 0, 1, 1, 1, false);
    add(g, tor(0.48, 0.08, 8, 16, Math.PI), P.gold, sx, 3.35, 2.88);
  }
  W.grid(0, 2.9, -3.09, 6, 2, 1.08, 1.45, 0.52, 1.05, 0.1, Math.PI, 4);
  W.grid(3.94, 2.9, -0.1, 4, 2, 1.22, 1.45, 0.52, 1.05, 0.1, Math.PI / 2, 7);
  W.grid(-3.94, 2.9, -0.1, 4, 2, 1.22, 1.45, 0.52, 1.05, 0.1, -Math.PI / 2, 11);

  add(g, box(5.4, 0.68, 1.2), P.obsidian, 0, 4.55, 3.25);
  add(g, box(5.56, 0.14, 1.32), P.gold, 0, 4.92, 3.25);
  add(g, box(5.56, 0.14, 1.32), P.gold, 0, 4.18, 3.25);
  add(g, box(4.9, 0.08, 0.95), P.wHot, 0, 4.12, 3.28, 0, 0, 0, 1, 1, 1, false);
  for (let i = -6; i <= 6; i++)
    add(g, sph(0.085, 8, 6), P.neonGold, i * 0.41, 4.55, 3.88, 0, 0, 0, 1, 1, 1, false);
  for (const sx of [-2.76, 2.76]) {
    for (let j = 0; j < 3; j++)
      add(g, sph(0.08, 8, 6), P.neonGold, sx, 4.55, 2.9 + j * 0.4, 0, 0, 0, 1, 1, 1, false);
  }

  add(g, box(7.0, 6.2, 5.2), P.ivory, 0, 8.45, -0.15);
  add(g, box(7.24, 0.34, 5.44), P.gold, 0, 11.55, -0.15);
  for (const sx of [-3.35, 3.35]) {
    for (const sz of [-2.55, 2.35]) add(g, box(0.75, 6.8, 0.75), P.burgundy, sx, 8.5, sz);
    add(g, box(0.55, 0.25, 2.8), P.gold, sx * 1.12, 7.6, -0.15);
    add(g, box(0.5, 0.75, 2.75), P.obsidian, sx * 1.12, 8.1, -0.15);
  }
  for (let i = -2; i <= 2; i++) add(g, box(0.18, 6.1, 0.25), P.gold, i * 1.35, 8.45, -2.82);
  W.grid(-2.45, 6.6, 2.49, 2, 3, 0.72, 1.55, 0.38, 1.12, 0.1, 0, 13);
  W.grid(2.45, 6.6, 2.49, 2, 3, 0.72, 1.55, 0.38, 1.12, 0.1, 0, 15);
  W.grid(0, 6.6, -2.79, 5, 3, 1.12, 1.55, 0.44, 1.12, 0.1, Math.PI, 17);
  W.grid(3.54, 6.6, -0.15, 4, 3, 1.05, 1.55, 0.42, 1.12, 0.1, Math.PI / 2, 19);
  W.grid(-3.54, 6.6, -0.15, 4, 3, 1.05, 1.55, 0.42, 1.12, 0.1, -Math.PI / 2, 23);

  const sax = new T.Group();
  sax.position.set(0, 5.0, 2.68);
  add(sax, cyl(2.05, 2.05, 0.24, 24, false), P.burgundy, 0, 3.0, -0.05, Math.PI / 2);
  add(sax, tor(2.05, 0.12, 10, 24), P.gold, 0, 3.0, 0.08);
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.32;
    add(sax, box(0.14, 2.55, 0.12), P.gold, Math.sin(a) * 1.45, 3.0 + Math.cos(a) * 1.45, 0.05, 0, 0, -a);
  }
  const sCurve = tube(
    'doSax',
    [
      [-0.95, 5.8, 0.36],
      [-0.45, 5.65, 0.42],
      [-0.28, 4.9, 0.46],
      [-0.2, 2.8, 0.5],
      [-0.14, 1.15, 0.54],
      [0.35, 0.65, 0.58],
      [0.88, 1.05, 0.64],
      [1.05, 2.35, 0.72],
      [1.14, 3.25, 0.84],
    ],
    0.21,
    30,
    12,
  );
  add(sax, sCurve, P.gold);
  add(sax, cyl(0.08, 0.14, 0.55, 10), P.obsidian, -1.16, 5.84, 0.34, 0, 0, 1.38);
  const bell = lathe(
    'doBell',
    [
      [0.2, 0],
      [0.27, 0.35],
      [0.42, 0.72],
      [0.74, 1.02],
      [0.78, 1.06],
      [0.66, 1.04],
    ],
    20,
  );
  add(sax, bell, P.gold2, 1.12, 3.18, 0.82, 0.36, 0, -0.22);
  add(sax, sph(0.32, 12, 8), P.neonGold, 1.24, 3.85, 1.06, 0, 0, 0, 1, 1, 1, false);
  for (let i = 0; i < 7; i++) {
    add(sax, cyl(0.13, 0.13, 0.09, 10), P.ivory, -0.22 + i * 0.015, 4.65 - i * 0.48, 0.68, Math.PI / 2);
  }
  add(sax, cyl(0.26, 0.26, 0.28, 14), P.brass, 0.32, 0.68, 0.58, 0, 0, Math.PI / 2);
  g.add(sax);

  add(g, box(4.6, 4.3, 3.9), P.navy, 0, 13.7, -0.2);
  add(g, box(4.85, 0.28, 4.15), P.gold, 0, 15.88, -0.2);
  for (const sx of [-2.25, 2.25]) {
    for (const sz of [-2.05, 1.65]) {
      add(g, box(0.56, 4.9, 0.56), P.ivory, sx, 13.9, sz);
      add(g, con(0.36, 0.95, 4), P.gold, sx, 16.82, sz, 0, Math.PI / 4, 0);
    }
  }
  W.grid(0, 12.6, 1.79, 3, 2, 1.05, 1.65, 0.48, 1.2, 0.1, 0, 29);
  W.grid(0, 12.6, -2.19, 3, 2, 1.05, 1.65, 0.48, 1.2, 0.1, Math.PI, 31);
  W.grid(2.34, 12.6, -0.2, 3, 2, 1.02, 1.65, 0.44, 1.2, 0.1, Math.PI / 2, 33);
  W.grid(-2.34, 12.6, -0.2, 3, 2, 1.02, 1.65, 0.44, 1.2, 0.1, -Math.PI / 2, 37);

  add(g, cyl(1.52, 1.98, 2.2, 8), P.burgundy, 0, 17.05, -0.2);
  W.ring(0, 17.05, -0.2, 1.82, 8, 0.44, 1.35, 0.12, 41);
  const crest = ext(
    'doCrest',
    (s) => {
      s.moveTo(0, 0);
      s.lineTo(0.82, 0.25);
      s.quadraticCurveTo(0.92, 1.4, 0.12, 2.55);
      s.lineTo(0, 2.35);
      s.closePath();
    },
    0.14,
    0.02,
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const cg = new T.Group();
    cg.position.set(0, 16.05, -0.2);
    cg.rotation.y = a;
    add(cg, crest, P.gold, 1.55, 0, 0);
    g.add(cg);
  }
  add(g, cyl(0.95, 1.48, 1.05, 8), P.gold, 0, 18.62, -0.2);
  add(g, cyl(0.45, 0.92, 0.82, 8), P.ivory, 0, 19.52, -0.2);
  add(g, cyl(0.04, 0.14, 1.5, 10), P.gold, 0, 20.55, -0.2);
  add(g, sph(0.18, 10, 8), P.neonGold, 0, 21.2, -0.2, 0, 0, 0, 1, 1, 1, false);

  W.flush();
  return g;
}

export function vista(i) {
  const P = pal();
  const idx = (((i | 0) % 4) + 4) % 4;
  if (idx === 0) return soupDiner(P);
  if (idx === 1) return harborFish(P);
  if (idx === 2) return retroObs(P);
  return decoOpera(P);
}
