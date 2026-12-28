import * as T from 'three';

const PI = Math.PI;
const TAU = PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (x) => 1 - (1 - x) * (1 - x) * (1 - x);
const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function disasters(parent) {
  const root = new T.Group();
  root.name = 'disasters_root';
  root.visible = false;
  if (parent && parent.add) parent.add(root);

  const geos = [];
  const mats = [];
  const texs = [];
  const G = (g) => (geos.push(g), g);
  const M = (m) => (mats.push(m), m);
  const TX = (t) => (texs.push(t), t);

  const makeTex = (w, h, fn, repeat = true, nearest = false) => {
    const data = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const c = fn(x, y, w, h);
        data[i] = c[0];
        data[i + 1] = c[1];
        data[i + 2] = c[2];
        data[i + 3] = c[3] === undefined ? 255 : c[3];
      }
    }
    const tex = new T.DataTexture(data, w, h, T.RGBAFormat);
    tex.wrapS = tex.wrapT = repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping;
    tex.magFilter = nearest ? T.NearestFilter : T.LinearFilter;
    tex.minFilter = nearest ? T.NearestFilter : T.LinearFilter;
    tex.needsUpdate = true;
    return TX(tex);
  };

  const grad = makeTex(
    4,
    1,
    (x) => {
      const v = [110, 168, 222, 255][x];
      return [v, v, v, 255];
    },
    false,
    true,
  );

  const hazardTex = makeTex(32, 32, (x, y) => {
    const k = ((x + y) >> 3) & 1;
    return k ? [250, 204, 21, 255] : [20, 22, 28, 255];
  });

  const refStripeTex = makeTex(32, 32, (x) => ((x >> 2) & 1 ? [246, 248, 252, 255] : [20, 22, 28, 255]));
  const tailRingTex = makeTex(32, 32, (_x, y) => ((y >> 2) & 1 ? [136, 144, 158, 255] : [28, 30, 38, 255]));

  const signTex = makeTex(
    32,
    32,
    (x, y, w, h) => {
      const nx = (x / (w - 1)) * 2 - 1;
      const ny = (y / (h - 1)) * 2 - 1;
      const edge = Math.max(Math.abs(nx), Math.abs(ny));
      if (edge > 0.84) return [18, 20, 26, 255];
      const inTri = ny > -0.45 && ny < 0.55 && Math.abs(nx) < (0.55 - ny) * 0.62;
      const inInner = ny > -0.28 && ny < 0.36 && Math.abs(nx) < (0.36 - ny) * 0.55;
      if (inTri && !inInner) return [18, 20, 26, 255];
      return [255, 205, 16, 255];
    },
    false,
  );

  const courtTex = makeTex(
    64,
    64,
    (x, y, w, h) => {
      const u = x / (w - 1);
      const v = y / (h - 1);
      const dx = u - 0.5;
      const dy = v - 0.5;
      if (u < 0.05 || u > 0.95 || v < 0.04 || v > 0.96) return [24, 28, 40, 255];
      const border = u < 0.08 || u > 0.92 || v < 0.07 || v > 0.93;
      const midLine = Math.abs(dy) < 0.016;
      const rMid = Math.hypot(dx * 1.4, dy);
      const centerRing = Math.abs(rMid - 0.13) < 0.018;
      const key = Math.abs(dx) < 0.17 && (v < 0.25 || v > 0.75);
      const arcTop = Math.abs(Math.hypot(dx * 1.15, v - 0.08) - 0.34) < 0.016 && v > 0.08;
      const arcBot = Math.abs(Math.hypot(dx * 1.15, v - 0.92) - 0.34) < 0.016 && v < 0.92;
      if (border || midLine || centerRing || arcTop || arcBot) return [248, 248, 252, 255];
      if (rMid < 0.12) return [232, 68, 52, 255];
      if (key) return [36, 98, 212, 255];
      const plank = ((x >> 2) + ((y >> 3) & 1)) & 1;
      return plank ? [228, 164, 88, 255] : [206, 142, 70, 255];
    },
    false,
  );

  const bioTex = makeTex(
    64,
    64,
    (x, y, w, h) => {
      const nx = (x / (w - 1)) * 2 - 1;
      const ny = (y / (h - 1)) * 2 - 1;
      const r = Math.hypot(nx, ny);
      if (r > 0.98) return [0, 0, 0, 0];
      const a = Math.atan2(ny, nx);
      let trefoil = false;
      for (let k = 0; k < 3; k++) {
        const ang = k * (TAU / 3) + PI / 2;
        const cx = Math.cos(ang) * 0.34;
        const cy = Math.sin(ang) * 0.34;
        const d = Math.hypot(nx - cx, ny - cy);
        if (d < 0.33 && d > 0.17) trefoil = true;
      }
      if (r < 0.15) trefoil = false;
      if (r > 0.84) return [180, 255, 70, 245];
      if (trefoil) return [14, 24, 16, 255];
      const swirl = Math.sin(r * 16 - a * 3) * 0.5 + 0.5;
      return [Math.round(55 + swirl * 125), Math.round(215 + swirl * 40), Math.round(45 + swirl * 55), 235];
    },
    false,
  );

  const vendTex = makeTex(
    32,
    32,
    (x, y) => {
      if (x < 2 || x > 29 || y < 2 || y > 29) return [24, 28, 36, 255];
      if (y % 7 === 0) return [42, 48, 60, 255];
      if (Math.abs(x - y) < 2) return [225, 245, 255, 255];
      if (x % 5 === 0) return [32, 38, 48, 255];
      const palette = [
        [244, 63, 94],
        [56, 189, 248],
        [250, 204, 21],
        [74, 222, 128],
      ];
      const c = palette[((y >> 3) + (x >> 2)) & 3];
      return [c[0], c[1], c[2], 255];
    },
    false,
  );

  const toon = (color, opts = {}) => {
    const col = new T.Color(color);
    return M(
      new T.MeshToonMaterial({
        color: col,
        gradientMap: grad,
        emissive: opts.emissive !== undefined ? new T.Color(opts.emissive) : col,
        emissiveIntensity: opts.ei !== undefined ? opts.ei : 0.18,
        map: opts.map || null,
        side: opts.side || T.FrontSide,
        transparent: !!opts.transparent,
        opacity: opts.opacity !== undefined ? opts.opacity : 1,
        depthWrite: opts.depthWrite !== undefined ? opts.depthWrite : !opts.transparent,
      }),
    );
  };

  const inkMat = M(new T.MeshBasicMaterial({ color: 0x10131c, side: T.BackSide }));
  const darkMat = toon(0x1b202d, { ei: 0.08 });
  const whiteMat = toon(0xf8fafc, { ei: 0.28 });
  const redMat = toon(0xf43f5e, { ei: 0.24 });
  const orangeMat = toon(0xf97316, { ei: 0.25 });
  const yellowMat = toon(0xfacc15, { ei: 0.28 });
  const cyanMat = toon(0x22d3ee, { ei: 0.3 });
  const magentaMat = toon(0xe879f9, { ei: 0.3 });
  const greenMat = toon(0x4ade80, { ei: 0.35 });
  const silverMat = toon(0xcbd5e1, { ei: 0.22 });
  const instToon = (opts = {}) => toon(0xffffff, opts);

  const gBox = G(new T.BoxGeometry(1, 1, 1));
  const gSph = G(new T.SphereGeometry(1, 16, 12));
  const gSphLo = G(new T.SphereGeometry(1, 10, 8));
  const gCyl = G(new T.CylinderGeometry(1, 1, 1, 12));
  const gCone = G(new T.ConeGeometry(1, 1, 10));
  const gTor = G(new T.TorusGeometry(1, 0.22, 8, 20));
  const gTorThin = G(new T.TorusGeometry(1, 0.09, 8, 24));
  const gOct = G(new T.OctahedronGeometry(1, 0));
  const gDod = G(new T.DodecahedronGeometry(1, 0));
  const gPlane = G(new T.PlaneGeometry(1, 1));
  const gCyl8 = G(new T.CylinderGeometry(1, 1, 1, 8));

  const dummy = new T.Object3D();
  const tmpCol = new T.Color();

  const makeIM = (grp, geo, mat, count, colors) => {
    const im = new T.InstancedMesh(geo, mat, count);
    im.frustumCulled = false;
    if (colors) {
      for (let i = 0; i < count; i++) {
        tmpCol.setHex(colors[i % colors.length]);
        im.setColorAt(i, tmpCol);
      }
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
    grp.add(im);
    return im;
  };

  const setI = (im, i, px, py, pz, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => {
    dummy.position.set(px, py, pz);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  };

  const addM = (
    p,
    geo,
    mat,
    px = 0,
    py = 0,
    pz = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = sx,
    sz = sx,
    outline = false,
  ) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(px, py, pz);
    m.rotation.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    if (outline) {
      const o = new T.Mesh(geo, inkMat);
      o.scale.setScalar(1.055);
      m.add(o);
    }
    p.add(m);
    return m;
  };

  const evGroups = [];
  const updaters = [];
  const makeEv = (name) => {
    const g = new T.Group();
    g.name = name;
    g.visible = false;
    root.add(g);
    evGroups.push(g);
    return g;
  };

  // 0: Moon towed away with chains
  {
    const g = makeEv('ev0_moon_tow');
    const moon = new T.Group();
    g.add(moon);
    const moonMat = toon(0xfef08a, { ei: 0.3 });
    const craterMat = toon(0xd4a72c, { ei: 0.12 });
    addM(moon, gSph, moonMat, 0, 0, 0, 0, 0, 0, 7.2, 7.2, 7.2, true);
    const craters = makeIM(moon, gCyl, craterMat, 14);
    for (let i = 0; i < 14; i++) {
      const phi = Math.acos(1 - 2 * ((i + 0.5) / 14));
      const th = i * 2.3999;
      const r = 7.15;
      dummy.position.set(Math.sin(phi) * Math.cos(th) * r, Math.cos(phi) * r, Math.sin(phi) * Math.sin(th) * r);
      dummy.lookAt(0, 0, 0);
      dummy.rotateX(PI / 2);
      const s = 0.7 + hash(i) * 1.15;
      dummy.scale.set(s, 0.28, s);
      dummy.updateMatrix();
      craters.setMatrixAt(i, dummy.matrix);
    }
    craters.instanceMatrix.needsUpdate = true;
    addM(moon, gSphLo, darkMat, -2.1, 1.1, 6.65, 0, 0, 0, 0.75, 1.0, 0.35);
    addM(moon, gSphLo, darkMat, 2.1, 1.1, 6.65, 0, 0, 0, 0.75, 1.0, 0.35);
    addM(moon, gBox, darkMat, -2.1, 2.3, 6.65, 0, 0, 0.35, 2.0, 0.35, 0.35);
    addM(moon, gBox, darkMat, 2.1, 2.3, 6.65, 0, 0, -0.35, 2.0, 0.35, 0.35);
    addM(moon, gTor, darkMat, 0, -1.6, 6.75, 0, 0, 0, 1.15, 1.35, 0.5);

    const tug = new T.Group();
    g.add(tug);
    addM(tug, gBox, orangeMat, 0, 0, 0, 0, 0, 0, 4.6, 2.4, 3.2, true);
    addM(tug, gCyl, cyanMat, 0.6, 1.1, 0, 0, 0, PI / 2, 1.1, 2.2, 1.1);
    const flame = addM(tug, gCone, yellowMat, 3.4, 0, 0, 0, 0, -PI / 2, 1.25, 3.2, 1.25);

    const chainMat = toon(0x94a3b8, { ei: 0.22 });
    const chains = makeIM(g, gTor, chainMat, 44);
    const sparks = makeIM(g, gOct, yellowMat, 20);

    updaters.push((t, u, calm) => {
      const a = calm ? 0.25 : 1;
      const mx = lerp(-12, 14, easeOut(u));
      const my = lerp(21, 29, u) + Math.sin(t * 2.2) * 0.7 * a;
      const mz = -27;
      moon.position.set(mx, my, mz);
      moon.rotation.set(
        Math.sin(t * 1.4) * 0.12 * a,
        Math.sin(t * 0.8) * 0.22 * a,
        -u * 0.55 + Math.sin(t * 4) * 0.06 * a,
      );
      const tx = mx + 17;
      const ty = my + 7.5 + Math.sin(t * 5) * 0.45 * a;
      tug.position.set(tx, ty, mz + 1);
      tug.rotation.z = 0.22 + Math.sin(t * 6) * 0.08 * a;
      const fl = 1 + Math.sin(t * 28) * 0.35 * a;
      flame.scale.set(1.25, 3.0 * fl, 1.25);
      for (let c = 0; c < 2; c++) {
        const yOff = c === 0 ? 3.2 : -2.6;
        for (let i = 0; i < 22; i++) {
          const f = i / 21;
          const sag = Math.sin(f * PI) * (1.2 + Math.sin(t * 7 + c) * 0.35 * a);
          const lx = lerp(mx + 5.8, tx - 2.2, f);
          const ly = lerp(my + yOff, ty - 0.6 + yOff * 0.15, f) - sag;
          const lz = mz + 0.5 + (c ? 1.0 : -1.0) * (1 - f);
          setI(chains, c * 22 + i, lx, ly, lz, i % 2 ? PI / 2 : 0, 0, 0.38, 0.65);
        }
      }
      chains.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 20; i++) {
        const p = (t * (calm ? 0.4 : 1.5) + hash(i * 3)) % 1;
        const f = hash(i * 7);
        const sx = lerp(mx + 6, tx - 2, f) + (hash(i + 9) - 0.5) * 3 * p;
        const sy = lerp(my, ty, f) + (hash(i + 15) - 0.5) * 3 * p;
        const sc = Math.sin(p * PI) * 0.55;
        setI(sparks, i, sx, sy, mz + 1.5, t * 4 + i, t * 3, 0, sc);
      }
      sparks.instanceMatrix.needsUpdate = true;
    });
  }

  // 1: Angry raccoon refs carrying whistles running
  {
    const g = makeEv('ev1_raccoon_refs');
    const N = 8;
    const jerseyMat = toon(0xffffff, { map: refStripeTex, ei: 0.2 });
    const furMat = toon(0x64748b, { ei: 0.15 });
    const tailMat = toon(0xffffff, { map: tailRingTex, ei: 0.15 });
    const ringMat = toon(0xfef08a, { ei: 0.55, transparent: true, opacity: 0.85 });

    const torsos = makeIM(g, gCyl, jerseyMat, N);
    const heads = makeIM(g, gSphLo, furMat, N);
    const masks = makeIM(g, gBox, darkMat, N);
    const snouts = makeIM(g, gCone, whiteMat, N);
    const ears = makeIM(g, gCone, darkMat, N * 2);
    const eyes = makeIM(g, gBox, redMat, N * 2);
    const tails = makeIM(g, gCyl, tailMat, N);
    const limbs = makeIM(g, gBox, darkMat, N * 4);
    const whistles = makeIM(g, gCyl, silverMat, N);
    const flags = makeIM(g, gBox, yellowMat, N);
    const rings = makeIM(g, gTorThin, ringMat, N * 2);
    const puffs = makeIM(g, gOct, redMat, N);

    updaters.push((t, u, calm) => {
      const spd = calm ? 0.35 : 1.5;
      const amp = calm ? 0.3 : 1;
      for (let i = 0; i < N; i++) {
        const lane = i < 3 ? 0 : i < 6 ? 1 : 2;
        const phase = (i / N) * TAU + t * spd + u * 2.5;
        let x = 0;
        let z = 0;
        let yaw = 0;
        if (lane === 0) {
          x = -13.6 - (i % 2) * 1.6;
          z = Math.sin(phase) * 15;
          yaw = Math.cos(phase) >= 0 ? 0 : PI;
        } else if (lane === 1) {
          x = 13.6 + (i % 2) * 1.6;
          z = Math.cos(phase) * 15;
          yaw = -Math.sin(phase) >= 0 ? 0 : PI;
        } else {
          x = Math.sin(phase) * 11;
          z = -20.5 - (i - 6) * 1.8;
          yaw = Math.cos(phase) >= 0 ? PI / 2 : -PI / 2;
        }
        const stride = Math.sin(t * (calm ? 3 : 13) + i * 2.1) * amp;
        const hop = Math.abs(stride) * 0.45;
        const fx = Math.sin(yaw);
        const fz = Math.cos(yaw);
        const rx = Math.cos(yaw);
        const rz = -Math.sin(yaw);

        setI(torsos, i, x, 1.35 + hop, z, 0.14 * amp, yaw, 0, 0.72, 1.35, 0.58);
        setI(heads, i, x + fx * 0.15, 2.45 + hop, z + fz * 0.15, 0, yaw, stride * 0.12, 0.72, 0.62, 0.68);
        setI(masks, i, x + fx * 0.52, 2.5 + hop, z + fz * 0.52, 0, yaw, 0, 1.05, 0.32, 0.38);
        setI(snouts, i, x + fx * 0.92, 2.32 + hop, z + fz * 0.92, PI / 2, yaw, 0, 0.28, 0.55, 0.28);
        setI(ears, i * 2, x + rx * 0.46, 3.05 + hop, z + rz * 0.46, 0, yaw, -0.25, 0.22, 0.42, 0.2);
        setI(ears, i * 2 + 1, x - rx * 0.46, 3.05 + hop, z - rz * 0.46, 0, yaw, 0.25, 0.22, 0.42, 0.2);
        setI(
          eyes,
          i * 2,
          x + fx * 0.68 + rx * 0.24,
          2.56 + hop,
          z + fz * 0.68 + rz * 0.24,
          0,
          yaw,
          0.3,
          0.26,
          0.12,
          0.12,
        );
        setI(
          eyes,
          i * 2 + 1,
          x + fx * 0.68 - rx * 0.24,
          2.56 + hop,
          z + fz * 0.68 - rz * 0.24,
          0,
          yaw,
          -0.3,
          0.26,
          0.12,
          0.12,
        );
        setI(tails, i, x - fx * 0.95, 1.2 + hop, z - fz * 0.95, -0.95, yaw, stride * 0.35, 0.32, 1.45, 0.32);

        setI(limbs, i * 4, x + rx * 0.36, 0.55 + hop * 0.4, z + rz * 0.36, stride * 0.9, yaw, 0, 0.28, 0.9, 0.28);
        setI(
          limbs,
          i * 4 + 1,
          x - rx * 0.36,
          0.55 + hop * 0.4,
          z - rz * 0.36,
          -stride * 0.9,
          yaw,
          0,
          0.28,
          0.9,
          0.28,
        );
        setI(
          limbs,
          i * 4 + 2,
          x + rx * 0.85,
          1.7 + hop,
          z + rz * 0.85,
          -0.7 + stride * 0.6,
          yaw,
          0.3,
          0.24,
          0.85,
          0.24,
        );
        setI(
          limbs,
          i * 4 + 3,
          x - rx * 0.85,
          1.85 + hop,
          z - rz * 0.85,
          -1.2 - stride * 0.5,
          yaw,
          -0.4,
          0.24,
          0.85,
          0.24,
        );

        const wx = x + fx * 1.15;
        const wy = 2.25 + hop;
        const wz = z + fz * 1.15;
        setI(whistles, i, wx, wy, wz, PI / 2, yaw, 0, 0.22, 0.42, 0.22);
        setI(
          flags,
          i,
          x - rx * 1.15,
          2.5 + hop + stride * 0.25,
          z - rz * 1.15,
          0,
          yaw,
          stride * 0.6,
          0.68,
          0.48,
          0.08,
        );
        setI(
          puffs,
          i,
          x,
          3.65 + hop + Math.sin(t * 8 + i) * 0.18 * amp,
          z,
          t * 2,
          t * 3,
          0,
          0.32 + 0.12 * Math.abs(stride),
        );

        for (let r = 0; r < 2; r++) {
          const rp = (t * (calm ? 0.5 : 2.1) + i * 0.23 + r * 0.5) % 1;
          const sc = 0.25 + rp * 1.45;
          setI(rings, i * 2 + r, wx + fx * rp * 1.4, wy, wz + fz * rp * 1.4, 0, yaw, 0, sc, sc, sc);
        }
      }
      torsos.instanceMatrix.needsUpdate = true;
      heads.instanceMatrix.needsUpdate = true;
      masks.instanceMatrix.needsUpdate = true;
      snouts.instanceMatrix.needsUpdate = true;
      ears.instanceMatrix.needsUpdate = true;
      eyes.instanceMatrix.needsUpdate = true;
      tails.instanceMatrix.needsUpdate = true;
      limbs.instanceMatrix.needsUpdate = true;
      whistles.instanceMatrix.needsUpdate = true;
      flags.instanceMatrix.needsUpdate = true;
      rings.instanceMatrix.needsUpdate = true;
      puffs.instanceMatrix.needsUpdate = true;
    });
  }

  // 2: Flying hazard signs and debris
  {
    const g = makeEv('ev2_hazard_debris');
    const signMat = toon(0xffffff, { map: signTex, ei: 0.28, side: T.DoubleSide });
    const barMat = toon(0xffffff, { map: hazardTex, ei: 0.22 });
    const concreteMat = toon(0x94a3b8, { ei: 0.12 });
    const windMat = toon(0xe0f2fe, { ei: 0.5, transparent: true, opacity: 0.45, side: T.DoubleSide });

    const diamonds = makeIM(g, gBox, signMat, 18);
    const octSigns = makeIM(g, gCyl8, redMat, 12);
    const cones = makeIM(g, gCone, orangeMat, 12);
    const bars = makeIM(g, gBox, barMat, 14);
    const chunks = makeIM(g, gDod, concreteMat, 36);
    const papers = makeIM(g, gPlane, whiteMat, 24);
    const windArcs = [
      addM(g, gTorThin, windMat, 0, 12, -10, PI / 2, 0.2, 0, 16, 16, 2),
      addM(g, gTorThin, windMat, 0, 17, -14, PI / 2, -0.25, 0, 20, 20, 2),
      addM(g, gTorThin, windMat, 0, 9.5, -6, PI / 2, 0.1, 0, 14, 14, 2),
    ];

    updaters.push((t, u, calm) => {
      const spd = calm ? 0.3 : 1.35;
      const spin = calm ? 0.4 : 2.6;
      const orbit = (i, rMin, rMax, yMin, yMax) => {
        const ang = hash(i * 11) * TAU + t * spd * (0.6 + hash(i * 5) * 0.7) + u * 2;
        const rad = lerp(rMin, rMax, hash(i * 13));
        const x = Math.cos(ang) * rad;
        const z = Math.sin(ang) * rad * 1.15 - 6;
        let y = lerp(yMin, yMax, hash(i * 17)) + Math.sin(t * 2.2 * spd + i) * (calm ? 0.4 : 1.6);
        if (Math.abs(x) < 11.8 && Math.abs(z) < 18.5 && y < 7.8) y = 7.8 + hash(i * 19) * 8;
        return [x, y, z];
      };

      for (let i = 0; i < 18; i++) {
        const [x, y, z] = orbit(i, 6, 22, 8, 22);
        setI(diamonds, i, x, y, z, t * spin + i, t * spin * 0.7, PI / 4 + t * spin * 0.5, 1.85, 1.85, 0.14);
      }
      for (let i = 0; i < 12; i++) {
        const [x, y, z] = orbit(i + 30, 8, 23, 8.5, 21);
        setI(octSigns, i, x, y, z, PI / 2 + t * spin * 0.6, t * spin, i, 1.25, 0.14, 1.25);
      }
      for (let i = 0; i < 12; i++) {
        const [x, y, z] = orbit(i + 50, 12.5, 22, 2.5, 16);
        setI(cones, i, x, y, z, t * spin + i, i, t * spin * 0.8, 0.65, 1.4, 0.65);
      }
      for (let i = 0; i < 14; i++) {
        const [x, y, z] = orbit(i + 70, 9, 24, 8, 20);
        setI(bars, i, x, y, z, t * spin * 0.4, t * spin * 0.9, i, 2.8, 0.65, 0.25);
      }
      for (let i = 0; i < 36; i++) {
        const [x, y, z] = orbit(i + 90, 6, 24, 8, 24);
        const s = 0.35 + hash(i + 2) * 0.65;
        setI(chunks, i, x, y, z, t * spin + i, t * spin * 0.6, i, s, s * 0.8, s);
      }
      for (let i = 0; i < 24; i++) {
        const [x, y, z] = orbit(i + 140, 5, 22, 8, 23);
        setI(papers, i, x, y, z, t * spin * 1.4 + i, t * spin, Math.sin(t * 5 + i), 0.95, 1.2, 1);
      }
      windArcs.forEach((w, idx) => {
        w.rotation.z = t * (calm ? 0.5 : 2.8) * (idx % 2 ? -1 : 1);
      });
      diamonds.instanceMatrix.needsUpdate = true;
      octSigns.instanceMatrix.needsUpdate = true;
      cones.instanceMatrix.needsUpdate = true;
      bars.instanceMatrix.needsUpdate = true;
      chunks.instanceMatrix.needsUpdate = true;
      papers.instanceMatrix.needsUpdate = true;
    });
  }

  // 3: Entire falling second miniature basketball court dropping from 30m to y=7
  {
    const g = makeEv('ev3_falling_court');
    const rig = new T.Group();
    g.add(rig);
    const deckMat = toon(0xffffff, { map: courtTex, ei: 0.26 });
    const slabMat = toon(0x475569, { ei: 0.14 });
    const glassMat = toon(0xbae6fd, { ei: 0.3, transparent: true, opacity: 0.65 });
    const lineMat = toon(0xf8fafc, { ei: 0.6, transparent: true, opacity: 0.65 });

    addM(rig, gBox, deckMat, 0, 0.45, 0, 0, 0, 0, 15.6, 0.35, 23.6);
    addM(rig, gBox, slabMat, 0, -0.35, 0, 0, 0, 0, 16.0, 1.25, 24.0, true);
    const rebar = makeIM(rig, gCyl, darkMat, 20);
    for (let i = 0; i < 20; i++) {
      const rx = (hash(i * 3) - 0.5) * 14.5;
      const rz = (hash(i * 7) - 0.5) * 22.0;
      const len = 0.8 + hash(i * 11) * 1.6;
      setI(rebar, i, rx, -1.0 - len * 0.4, rz, (hash(i) - 0.5) * 0.4, 0, (hash(i + 5) - 0.5) * 0.4, 0.1, len, 0.1);
    }
    rebar.instanceMatrix.needsUpdate = true;

    for (const s of [-1, 1]) {
      const hz = s * 10.6;
      addM(rig, gBox, darkMat, 0, 2.2, hz, 0, 0, 0, 0.45, 3.4, 0.45);
      addM(rig, gBox, darkMat, 0, 3.6, hz - s * 0.8, 0, 0, 0, 0.35, 0.35, 1.8);
      addM(rig, gBox, glassMat, 0, 3.7, hz - s * 1.6, 0, 0, 0, 2.4, 1.5, 0.12);
      addM(rig, gTor, orangeMat, 0, 3.25, hz - s * 2.1, PI / 2, 0, 0, 0.45, 0.45, 0.45);
      addM(rig, gCone, whiteMat, 0, 2.8, hz - s * 2.1, PI, 0, 0, 0.38, 0.8, 0.38);
    }

    const speedLines = makeIM(g, gCyl, lineMat, 22);
    const shock = addM(g, gTorThin, yellowMat, 0, 6.8, -2, PI / 2, 0, 0, 1, 1, 1);

    updaters.push((t, u, calm) => {
      const drop = easeOut(clamp(u / 0.88, 0, 1));
      const settle = u > 0.88 ? Math.sin(((u - 0.88) / 0.12) * PI) * (calm ? 0.15 : 0.65) : 0;
      const y = lerp(30, 7, drop) + settle;
      const wobble = (1 - drop) * (calm ? 0.03 : 0.14);
      rig.position.set(0, y, -2);
      rig.rotation.set(Math.sin(t * 2.1) * wobble, Math.sin(t * 0.9) * wobble * 0.5, Math.cos(t * 1.9) * wobble);

      const lineAlpha = clamp((1 - drop) * 1.4, 0, 1);
      for (let i = 0; i < 22; i++) {
        const ang = (i / 22) * TAU;
        const lx = Math.cos(ang) * 9.5;
        const lz = Math.sin(ang) * 13.5 - 2;
        const off = (t * (calm ? 4 : 18) + i * 1.9) % 9;
        const sc = lineAlpha > 0.02 ? 0.12 : 0.0001;
        setI(speedLines, i, lx, y + off, lz, 0, 0, 0, sc, 3.5 * lineAlpha, sc);
      }
      speedLines.instanceMatrix.needsUpdate = true;

      const sp = clamp((u - 0.72) / 0.28, 0, 1);
      const ss = sp > 0 ? lerp(5, 19, sp) : 0.001;
      shock.visible = sp > 0 && sp < 0.98;
      shock.scale.set(ss, ss * 1.25, 0.7);
    });
  }

  // 4: DNA swap swirl
  {
    const g = makeEv('ev4_dna_swap');
    const STEPS = 44;
    const RUNGS = 22;
    const strandA = makeIM(g, gSphLo, cyanMat, STEPS);
    const strandB = makeIM(g, gSphLo, magentaMat, STEPS);
    const rungA = makeIM(g, gCyl, greenMat, RUNGS);
    const rungB = makeIM(g, gCyl, yellowMat, RUNGS);
    const swapRings = makeIM(g, gTorThin, whiteMat, 6);
    const motes = makeIM(g, gOct, cyanMat, 30);

    updaters.push((t, u, calm) => {
      const spd = calm ? 0.4 : 1.7;
      const swap = Math.sin(u * PI * 3 + t * spd) * 0.5 + 0.5;
      const archPoint = (f) => {
        const x = lerp(-16.5, 16.5, f);
        const y = 8.2 + Math.sin(f * PI) * 13.5;
        const z = -14 + Math.cos(f * PI * 2) * 5.5;
        return [x, y, z];
      };
      for (let i = 0; i < STEPS; i++) {
        const f = i / (STEPS - 1);
        const [cx, cy, cz] = archPoint(f);
        const ang = f * TAU * 3.2 + t * spd * 1.4;
        const r = 2.6 + Math.sin(f * PI) * 0.9;
        const ox = Math.cos(ang) * r * 0.35;
        const oy = Math.cos(ang) * r;
        const oz = Math.sin(ang) * r;
        setI(strandA, i, cx + ox, cy + oy, cz + oz, 0, 0, 0, 0.62);
        setI(strandB, i, cx - ox, cy - oy, cz - oz, 0, 0, 0, 0.62);
      }
      for (let i = 0; i < RUNGS; i++) {
        const f = (i + 0.5) / RUNGS;
        const [cx, cy, cz] = archPoint(f);
        const ang = f * TAU * 3.2 + t * spd * 1.4;
        const r = 2.6 + Math.sin(f * PI) * 0.9;
        const split = (calm ? 0.15 : 0.42) * Math.sin(swap * PI + i * 0.4);
        const dir = new T.Vector3(Math.cos(ang) * 0.35, Math.cos(ang), Math.sin(ang)).normalize();
        const half = r * 0.46;
        const p1 = new T.Vector3(cx, cy, cz).addScaledVector(dir, half * 0.5 + split);
        const p2 = new T.Vector3(cx, cy, cz).addScaledVector(dir, -(half * 0.5 + split));
        dummy.position.copy(p1);
        dummy.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
        dummy.scale.set(0.24, half, 0.24);
        dummy.updateMatrix();
        rungA.setMatrixAt(i, dummy.matrix);
        dummy.position.copy(p2);
        dummy.updateMatrix();
        rungB.setMatrixAt(i, dummy.matrix);
      }
      for (let i = 0; i < 6; i++) {
        const f = (i / 6 + t * (calm ? 0.05 : 0.2)) % 1;
        const [cx, cy, cz] = archPoint(f);
        setI(swapRings, i, cx, cy, cz, 0, PI / 2, t * spd, 3.8);
      }
      for (let i = 0; i < 30; i++) {
        const f = (i / 30 + t * (calm ? 0.04 : 0.15)) % 1;
        const [cx, cy, cz] = archPoint(f);
        const a = t * spd * 2 + i * 1.7;
        setI(
          motes,
          i,
          cx + Math.cos(a) * 4.2,
          cy + Math.sin(a * 1.3) * 3.8,
          cz + Math.sin(a) * 4.2,
          t * 2,
          i,
          0,
          0.38,
        );
      }
      strandA.instanceMatrix.needsUpdate = true;
      strandB.instanceMatrix.needsUpdate = true;
      rungA.instanceMatrix.needsUpdate = true;
      rungB.instanceMatrix.needsUpdate = true;
      swapRings.instanceMatrix.needsUpdate = true;
      motes.instanceMatrix.needsUpdate = true;
    });
  }

  // 5: Fanged basketball ghost swoop
  {
    const g = makeEv('ev5_bball_ghost');
    const ghost = new T.Group();
    g.add(ghost);
    const ectoMat = toon(0xfb923c, { ei: 0.45, transparent: true, opacity: 0.9 });
    const tailMat = toon(0x34d399, { ei: 0.5, transparent: true, opacity: 0.65 });
    addM(ghost, gSph, ectoMat, 0, 0, 0, 0, 0, 0, 3.6, 3.6, 3.6, true);
    addM(ghost, gTorThin, darkMat, 0, 0, 0, 0, 0, 0, 3.65, 3.65, 3.65);
    addM(ghost, gTorThin, darkMat, 0, 0, 0, 0, PI / 2, 0, 3.65, 3.65, 3.65);
    addM(ghost, gTorThin, darkMat, 0, 0, 0, PI / 2, 0, 0, 3.65, 3.65, 3.65);
    addM(ghost, gSphLo, greenMat, -1.25, 0.95, 3.25, 0, 0, 0, 0.68, 0.85, 0.4);
    addM(ghost, gSphLo, greenMat, 1.25, 0.95, 3.25, 0, 0, 0, 0.68, 0.85, 0.4);
    addM(ghost, gBox, darkMat, -1.25, 1.75, 3.35, 0, 0, -0.38, 1.55, 0.28, 0.3);
    addM(ghost, gBox, darkMat, 1.25, 1.75, 3.35, 0, 0, 0.38, 1.55, 0.28, 0.3);
    addM(ghost, gBox, darkMat, 0, -0.95, 3.15, 0, 0, 0, 2.8, 1.25, 0.6);

    const jaw = new T.Group();
    jaw.position.set(0, -1.35, 3.1);
    ghost.add(jaw);
    addM(jaw, gBox, darkMat, 0, -0.25, 0.2, 0, 0, 0, 2.7, 0.55, 0.65);
    const fangs = makeIM(ghost, gCone, whiteMat, 8);
    for (let i = 0; i < 8; i++) {
      const fx = -1.1 + (i % 4) * 0.73;
      const top = i < 4;
      setI(fangs, i, fx, top ? -0.58 : -1.32, 3.48, top ? PI : 0, 0, 0, 0.22, 0.65, 0.22);
    }
    fangs.instanceMatrix.needsUpdate = true;

    const tails = [];
    for (let i = 0; i < 4; i++) {
      tails.push(
        addM(
          ghost,
          gCone,
          tailMat,
          (i - 1.5) * 1.1,
          -0.5,
          -4.2 - i * 0.4,
          -PI / 2,
          0,
          0,
          1.4 - i * 0.18,
          5.2,
          1.4 - i * 0.18,
        ),
      );
    }
    const minis = makeIM(g, gSphLo, ectoMat, 6);
    const puffs = makeIM(g, gTorThin, tailMat, 12);

    updaters.push((t, u, calm) => {
      const amp = calm ? 0.3 : 1;
      const a = u * TAU + t * (calm ? 0.35 : 1.15);
      const gx = Math.sin(a) * 14.5;
      const gy = 13.5 + Math.cos(a * 2) * 5.2 * amp;
      const gz = -17 + Math.cos(a) * 9.5;
      ghost.position.set(gx, Math.max(8.2, gy), gz);
      ghost.lookAt(gx + Math.cos(a) * 6, gy - Math.sin(a * 2) * 4, gz - Math.sin(a) * 6);
      jaw.rotation.x = 0.15 + Math.abs(Math.sin(t * (calm ? 2 : 9))) * 0.45 * amp;
      tails.forEach((tl, idx) => {
        tl.rotation.z = Math.sin(t * (calm ? 2 : 7) + idx) * 0.35 * amp;
      });
      for (let i = 0; i < 6; i++) {
        const b = a - (i + 1) * 0.32;
        const mx = Math.sin(b) * 14.5 + Math.cos(t * 3 + i) * 1.8;
        const my = Math.max(7.8, 13.5 + Math.cos(b * 2) * 4.8 * amp + Math.sin(t * 4 + i) * 1.2);
        const mz = -17 + Math.cos(b) * 9.5;
        setI(minis, i, mx, my, mz, t * 2, i, 0, 0.95);
      }
      for (let i = 0; i < 12; i++) {
        const p = (t * (calm ? 0.4 : 1.4) + i / 12) % 1;
        const b = a - p * 1.5;
        const px = Math.sin(b) * 14.5;
        const py = Math.max(7.8, 13.5 + Math.cos(b * 2) * 4.8 * amp);
        const pz = -17 + Math.cos(b) * 9.5;
        setI(puffs, i, px, py, pz, t + i, b, 0, (1 - p) * 2.2);
      }
      minis.instanceMatrix.needsUpdate = true;
      puffs.instanceMatrix.needsUpdate = true;
    });
  }

  // 6: Live chicken rain
  {
    const g = makeEv('ev6_chicken_rain');
    const N = 32;
    const bodies = makeIM(g, gSphLo, whiteMat, N);
    const heads = makeIM(g, gSphLo, whiteMat, N);
    const combs = makeIM(g, gBox, redMat, N);
    const beaks = makeIM(g, gCone, yellowMat, N);
    const wingL = makeIM(g, gBox, whiteMat, N);
    const wingR = makeIM(g, gBox, whiteMat, N);
    const feet = makeIM(g, gBox, orangeMat, N);
    const feathers = makeIM(g, gPlane, whiteMat, 48);

    updaters.push((t, u, calm) => {
      const fallSpd = calm ? 0.1 : 0.34;
      const flapSpd = calm ? 4 : 18;
      for (let i = 0; i < N; i++) {
        const side = i < 20;
        let x;
        let z;
        if (side) {
          x = (i % 2 ? 1 : -1) * (13 + hash(i * 5) * 9);
          z = (hash(i * 7) - 0.5) * 34 - 2;
        } else {
          x = (hash(i * 11) - 0.5) * 20;
          z = (hash(i * 13) - 0.5) * 26 - 6;
        }
        const p = (hash(i * 3) + t * fallSpd + u * 0.6) % 1;
        const yMin = side ? 1.8 : 8.2;
        const y = lerp(30, yMin, p);
        const yaw = hash(i * 17) * TAU + Math.sin(t * 2 + i) * (calm ? 0.2 : 0.8);
        const wob = Math.sin(t * 5 + i * 2) * (calm ? 0.08 : 0.28);
        const flap = Math.sin(t * flapSpd + i * 1.7) * (calm ? 0.35 : 0.95);
        const fx = Math.sin(yaw);
        const fz = Math.cos(yaw);
        const rx = Math.cos(yaw);
        const rz = -Math.sin(yaw);

        setI(bodies, i, x, y, z, wob, yaw, 0, 0.72, 0.62, 0.92);
        setI(heads, i, x + fx * 0.62, y + 0.58, z + fz * 0.62, 0, yaw, 0, 0.42);
        setI(combs, i, x + fx * 0.62, y + 1.02, z + fz * 0.62, 0, yaw, 0, 0.14, 0.36, 0.45);
        setI(beaks, i, x + fx * 1.05, y + 0.52, z + fz * 1.05, PI / 2, yaw, 0, 0.16, 0.38, 0.16);
        setI(wingL, i, x + rx * 0.78, y + 0.15, z + rz * 0.78, 0, yaw, 0.4 + flap, 0.85, 0.14, 0.55);
        setI(wingR, i, x - rx * 0.78, y + 0.15, z - rz * 0.78, 0, yaw, -0.4 - flap, 0.85, 0.14, 0.55);
        setI(feet, i, x, y - 0.65, z, 0.3, yaw, 0, 0.55, 0.35, 0.25);
      }
      for (let i = 0; i < 48; i++) {
        const p = (hash(i * 19) + t * (calm ? 0.06 : 0.18)) % 1;
        const fx = (hash(i * 23) - 0.5) * 34 + Math.sin(t * 2 + i) * 1.8;
        const fz = (hash(i * 29) - 0.5) * 34 - 4;
        let fy = lerp(29, 7.5, p);
        if (Math.abs(fx) > 12.5) fy = lerp(29, 1.5, p);
        setI(feathers, i, fx, fy, fz, t * 2 + i, t + i, Math.sin(t * 3 + i), 0.42, 0.22, 1);
      }
      bodies.instanceMatrix.needsUpdate = true;
      heads.instanceMatrix.needsUpdate = true;
      combs.instanceMatrix.needsUpdate = true;
      beaks.instanceMatrix.needsUpdate = true;
      wingL.instanceMatrix.needsUpdate = true;
      wingR.instanceMatrix.needsUpdate = true;
      feet.instanceMatrix.needsUpdate = true;
      feathers.instanceMatrix.needsUpdate = true;
    });
  }

  // 7: Spiraling miniature cars in tornado
  {
    const g = makeEv('ev7_car_tornado');
    const funnelMat = toon(0x94a3b8, { ei: 0.2, transparent: true, opacity: 0.52 });
    const cloudMat = toon(0x334155, { ei: 0.16 });
    const carMat = instToon({ ei: 0.25 });
    const carColors = [0xf43f5e, 0xfacc15, 0x38bdf8, 0x4ade80, 0xf97316, 0xc084fc];

    const funnel = makeIM(g, gTor, funnelMat, 22);
    const dust = makeIM(g, gDod, funnelMat, 16);
    addM(g, gSph, cloudMat, 0, 30.5, -24, 0, 0, 0, 14, 3.6, 11);
    const bolt1 = addM(g, gCone, yellowMat, -6, 26, -21, 0, 0, 0.35, 0.55, 6.5, 0.55);
    const bolt2 = addM(g, gCone, cyanMat, 6, 25, -22, 0, 0, -0.4, 0.5, 6.0, 0.5);

    const NC = 16;
    const bodies = makeIM(g, gBox, carMat, NC, carColors);
    const roofs = makeIM(g, gBox, whiteMat, NC);
    const wheels = makeIM(g, gCyl8, darkMat, NC * 2);
    const lights = makeIM(g, gBox, yellowMat, NC);

    updaters.push((t, u, calm) => {
      const spd = calm ? 0.45 : 2.1;
      const sway = Math.sin(t * (calm ? 0.6 : 1.6)) * (calm ? 1.2 : 3.5);
      const cz = -24;
      for (let i = 0; i < 22; i++) {
        const f = i / 21;
        const y = 1.2 + f * 28.5;
        const r = lerp(2.2, 11.2, f * f);
        const cx = sway * f + Math.sin(t * spd * 1.4 + f * 6) * (0.6 + f * 1.4);
        setI(funnel, i, cx, y, cz + Math.cos(t * spd + f * 5) * 0.9, PI / 2, 0, t * spd + i, r, r, 1.3);
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + t * spd * 1.8;
        setI(dust, i, Math.cos(a) * 4.5, 1.4 + (i % 3) * 0.8, cz + Math.sin(a) * 4.5, t, a, 0, 1.4);
      }
      bolt1.visible = !calm && Math.sin(t * 17) > 0.68;
      bolt2.visible = !calm && Math.cos(t * 13 + 1) > 0.72;

      for (let i = 0; i < NC; i++) {
        const f = (i / NC + t * (calm ? 0.04 : 0.14) + u * 0.4) % 1;
        const y = lerp(5.5, 28, f);
        const r = lerp(3.6, 13.0, f * 0.85);
        const ang = f * TAU * 3.5 + t * spd * 1.3 + i * 0.9;
        const x = sway * f + Math.cos(ang) * r;
        const z = cz + Math.sin(ang) * r;
        const yaw = -ang;
        const roll = Math.sin(t * 4 + i) * (calm ? 0.12 : 0.45);
        setI(bodies, i, x, y, z, roll, yaw, 0.25, 1.45, 0.62, 2.75);
        setI(roofs, i, x, y + 0.55, z, roll, yaw, 0.25, 1.22, 0.52, 1.42);
        setI(wheels, i * 2, x, y - 0.32, z, roll, yaw, PI / 2, 0.36, 1.62, 0.36);
        setI(
          wheels,
          i * 2 + 1,
          x + Math.sin(yaw) * 0.85,
          y - 0.32,
          z + Math.cos(yaw) * 0.85,
          roll,
          yaw,
          PI / 2,
          0.36,
          1.62,
          0.36,
        );
        setI(lights, i, x + Math.sin(yaw) * 1.38, y, z + Math.cos(yaw) * 1.38, roll, yaw, 0.25, 1.15, 0.25, 0.15);
      }
      funnel.instanceMatrix.needsUpdate = true;
      dust.instanceMatrix.needsUpdate = true;
      bodies.instanceMatrix.needsUpdate = true;
      roofs.instanceMatrix.needsUpdate = true;
      wheels.instanceMatrix.needsUpdate = true;
      lights.instanceMatrix.needsUpdate = true;
    });
  }

  // 8: Walking canes and glasses
  {
    const g = makeEv('ev8_canes_glasses');
    const N = 14;
    const woodMat = toon(0xb45309, { ei: 0.22 });
    const lensMat = toon(0x38bdf8, { ei: 0.45, transparent: true, opacity: 0.72 });
    const shafts = makeIM(g, gCyl, woodMat, N);
    const hooks = makeIM(g, gTor, yellowMat, N);
    const tips = makeIM(g, gSphLo, darkMat, N);
    const frames = makeIM(g, gTor, darkMat, N * 2);
    const lenses = makeIM(g, gCyl, lensMat, N * 2);
    const bridges = makeIM(g, gBox, darkMat, N);
    const glints = makeIM(g, gOct, whiteMat, N);

    updaters.push((t, u, calm) => {
      const spd = calm ? 0.35 : 1.35;
      const amp = calm ? 0.3 : 1;
      for (let i = 0; i < N; i++) {
        const high = i >= 10;
        let x;
        let z;
        let baseY;
        let yaw;
        if (high) {
          const a = ((i - 10) / 4) * TAU + t * spd * 0.5;
          x = Math.cos(a) * 9.5;
          z = Math.sin(a) * 10 - 8;
          baseY = 10.5 + Math.sin(t * 2 + i) * 1.2 * amp;
          yaw = -a + PI / 2;
        } else {
          const side = i < 5 ? -1 : 1;
          const slot = ((i % 5) / 5 + t * spd * 0.08 + u * 0.25) % 1;
          x = side * (13.8 + (i % 2) * 2.2);
          z = lerp(-18, 16, slot);
          baseY = 2.6;
          yaw = side < 0 ? PI / 2 : -PI / 2;
        }
        const hop = Math.abs(Math.sin(t * (calm ? 2.2 : 7.5) + i * 1.4)) * 1.25 * amp;
        const tilt = Math.sin(t * (calm ? 2.2 : 7.5) + i * 1.4) * 0.32 * amp;
        const cy = baseY + hop;
        setI(shafts, i, x, cy, z, tilt, yaw, 0, 0.16, 3.8, 0.16);
        setI(hooks, i, x + Math.sin(yaw) * 0.45, cy + 1.95, z + Math.cos(yaw) * 0.45, 0, yaw + PI / 2, tilt, 0.52);
        setI(tips, i, x, cy - 1.95, z, 0, 0, 0, 0.24);

        const gy = cy + 3.4 + Math.sin(t * 3 + i) * 0.35 * amp;
        const gyaw = yaw + Math.sin(t * 1.8 + i) * 0.45 * amp;
        const rx = Math.cos(gyaw);
        const rz = -Math.sin(gyaw);
        const sp = 1.02;
        setI(frames, i * 2, x + rx * sp, gy, z + rz * sp, 0, gyaw, 0, 0.85, 0.85, 0.85);
        setI(frames, i * 2 + 1, x - rx * sp, gy, z - rz * sp, 0, gyaw, 0, 0.85, 0.85, 0.85);
        setI(lenses, i * 2, x + rx * sp, gy, z + rz * sp, PI / 2, gyaw, 0, 0.72, 0.12, 0.72);
        setI(lenses, i * 2 + 1, x - rx * sp, gy, z - rz * sp, PI / 2, gyaw, 0, 0.72, 0.12, 0.72);
        setI(bridges, i, x, gy + 0.1, z, 0, gyaw, 0, 0.75, 0.18, 0.18);
        const gs = 0.2 + Math.max(0, Math.sin(t * (calm ? 2 : 8) + i * 2)) * 0.45;
        setI(glints, i, x + rx * (sp + 0.35), gy + 0.35, z + rz * (sp + 0.35), t * 3, t * 2, 0, gs);
      }
      shafts.instanceMatrix.needsUpdate = true;
      hooks.instanceMatrix.needsUpdate = true;
      tips.instanceMatrix.needsUpdate = true;
      frames.instanceMatrix.needsUpdate = true;
      lenses.instanceMatrix.needsUpdate = true;
      bridges.instanceMatrix.needsUpdate = true;
      glints.instanceMatrix.needsUpdate = true;
    });
  }

  // 9: Huge articulated hand rearranging reality descends from above
  {
    const g = makeEv('ev9_reality_hand');
    const hand = new T.Group();
    g.add(hand);
    const gloveMat = toon(0xf8fafc, { ei: 0.25 });
    const cuffMat = toon(0x6366f1, { ei: 0.3 });
    const portalRing = addM(g, gTor, magentaMat, 0, 27, -11, PI / 2, 0, 0, 9.5, 9.5, 1.5);
    const portalInner = addM(g, gTorThin, cyanMat, 0, 26.5, -11, PI / 2, 0, 0, 7.5, 7.5, 1.2);

    addM(hand, gCyl, cuffMat, 0, 5.2, 0, 0, 0, 0, 2.7, 3.2, 2.2, true);
    addM(hand, gBox, gloveMat, 0, 1.4, 0, 0, 0, 0, 6.2, 5.0, 2.0, true);

    const fingers = [];
    const cfg = [
      { x: -3.5, y: 0.5, z: 0.6, len: 2.3, rz: 0.55, isThumb: true },
      { x: -2.2, y: -1.2, z: 0.1, len: 2.8, rz: 0.12 },
      { x: -0.75, y: -1.3, z: 0.1, len: 3.2, rz: 0.03 },
      { x: 0.75, y: -1.3, z: 0.1, len: 3.0, rz: -0.05 },
      { x: 2.2, y: -1.1, z: 0.1, len: 2.4, rz: -0.15 },
    ];
    cfg.forEach((c) => {
      const f1 = new T.Group();
      f1.position.set(c.x, c.y, c.z);
      f1.rotation.z = c.rz;
      hand.add(f1);
      addM(f1, gCyl, gloveMat, 0, -c.len * 0.5, 0, 0, 0, 0, 0.58, c.len, 0.58, true);
      const f2 = new T.Group();
      f2.position.set(0, -c.len, 0);
      f1.add(f2);
      addM(f2, gCyl, gloveMat, 0, -c.len * 0.42, 0, 0, 0, 0, 0.5, c.len * 0.85, 0.5);
      addM(f2, gSphLo, cyanMat, 0, -c.len * 0.88, 0, 0, 0, 0, 0.52);
      fingers.push({ f1, f2, isThumb: !!c.isThumb });
    });

    const cubeColors = [0x22d3ee, 0xe879f9, 0xfacc15, 0x4ade80, 0xf43f5e];
    const cubes = makeIM(g, gBox, instToon({ ei: 0.4 }), 18, cubeColors);
    const warpRings = makeIM(g, gTorThin, cyanMat, 6);

    updaters.push((t, u, calm) => {
      const amp = calm ? 0.3 : 1;
      const desc = easeOut(clamp(u / 0.45, 0, 1));
      const lift = u > 0.85 ? (u - 0.85) / 0.15 : 0;
      const hy = lerp(31, 13.5, desc) + lift * 12 + Math.sin(t * 1.8) * 0.8 * amp;
      hand.position.set(Math.sin(t * 1.1) * 3.5 * amp, hy, -11);
      hand.rotation.set(
        0.25 + Math.sin(t * 1.5) * 0.18 * amp,
        Math.sin(t * 0.9) * 0.45 * amp,
        Math.cos(t * 1.2) * 0.16 * amp,
      );
      portalRing.rotation.z = t * (calm ? 0.4 : 1.6);
      portalInner.rotation.z = -t * (calm ? 0.6 : 2.4);

      fingers.forEach((f, idx) => {
        const curl = 0.35 + (Math.sin(t * (calm ? 1.2 : 4.2) + idx * 0.7) * 0.5 + 0.5) * 0.7 * amp;
        f.f1.rotation.x = f.isThumb ? curl * 0.6 : curl;
        f.f2.rotation.x = curl * 1.1;
      });

      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU + t * (calm ? 0.3 : 1.4) + u * 3;
        const rad = 3.2 + (i % 3) * 2.4;
        const cx = hand.position.x + Math.cos(a) * rad;
        const cy = Math.max(8.0, hy - 7.5 + Math.sin(a * 2 + t * 2) * 2.2 * amp);
        const cz = -11 + Math.sin(a) * rad;
        const snap = calm ? 1 : 0.85 + Math.sin(t * 7 + i) * 0.3;
        setI(cubes, i, cx, cy, cz, t * 1.5 + i, t * 2, i, 0.95 * snap);
      }
      for (let i = 0; i < 6; i++) {
        const p = (t * (calm ? 0.3 : 1.1) + i / 6) % 1;
        setI(warpRings, i, hand.position.x, Math.max(7.5, hy - 6.5), -11, PI / 2, 0, t + i, 1.5 + p * 8.5);
      }
      cubes.instanceMatrix.needsUpdate = true;
      warpRings.instanceMatrix.needsUpdate = true;
    });
  }

  // 10: Green biohazard portals
  {
    const g = makeEv('ev10_bio_portals');
    const frameMat = toon(0xffffff, { map: hazardTex, ei: 0.25 });
    const discMat = toon(0xffffff, {
      map: bioTex,
      ei: 0.55,
      transparent: true,
      opacity: 0.95,
      side: T.DoubleSide,
    });
    const pSpecs = [
      { x: -14.5, y: 4.5, z: -10, ry: PI / 2, r: 3.8 },
      { x: 14.5, y: 4.5, z: -10, ry: -PI / 2, r: 3.8 },
      { x: -14.0, y: 4.2, z: 6, ry: PI / 2, r: 3.4 },
      { x: 0, y: 14.5, z: -22, ry: 0, r: 6.2 },
    ];
    const portals = pSpecs.map((p) => {
      const pg = new T.Group();
      pg.position.set(p.x, p.y, p.z);
      pg.rotation.y = p.ry;
      g.add(pg);
      const ring = addM(pg, gTor, frameMat, 0, 0, 0, 0, 0, 0, p.r, p.r, p.r * 0.7);
      const disc = addM(pg, gPlane, discMat, 0, 0, 0, 0, 0, 0, p.r * 2.0, p.r * 2.0, 1);
      const rim = addM(pg, gTorThin, greenMat, 0, 0, 0.25, 0, 0, 0, p.r * 1.15, p.r * 1.15, 1);
      return { pg, ring, disc, rim, spec: p };
    });
    const bubbles = makeIM(g, gSphLo, greenMat, 40);
    const shards = makeIM(g, gOct, yellowMat, 20);

    updaters.push((t, u, calm) => {
      const spd = calm ? 0.5 : 2.0;
      const open = easeOut(clamp(u / 0.14, 0, 1)) * easeOut(clamp((1 - u) / 0.1, 0, 1));
      portals.forEach((p, idx) => {
        const pulse = 1 + Math.sin(t * 4 + idx) * (calm ? 0.03 : 0.09);
        p.pg.scale.setScalar(Math.max(0.001, open * pulse));
        p.disc.rotation.z = t * spd * (idx % 2 ? -1 : 1);
        p.rim.rotation.z = -t * spd * 1.4;
      });
      for (let i = 0; i < 40; i++) {
        const ps = pSpecs[i % 4];
        const p = (hash(i * 7) + t * (calm ? 0.15 : 0.45)) % 1;
        const a = hash(i * 11) * TAU + t * spd;
        const rad = hash(i * 13) * ps.r * 0.85;
        let bx = ps.x;
        let by = ps.y + Math.sin(a) * rad + p * 4.5;
        let bz = ps.z;
        if (ps.ry === 0) {
          bx += Math.cos(a) * rad;
          bz += p * 6.5;
        } else {
          bx += (ps.x < 0 ? 1 : -1) * p * 3.0;
          bz += Math.cos(a) * rad;
        }
        const sc = Math.sin(p * PI) * 0.65 * open;
        setI(bubbles, i, bx, by, bz, 0, 0, 0, Math.max(0.001, sc));
      }
      for (let i = 0; i < 20; i++) {
        const ps = pSpecs[i % 4];
        const a = (i / 5) * TAU + t * spd * 0.9;
        const r = ps.r * 1.25;
        const sx = ps.x + (ps.ry === 0 ? Math.cos(a) * r : 0);
        const sy = ps.y + Math.sin(a) * r;
        const sz = ps.z + (ps.ry === 0 ? 0.4 : Math.cos(a) * r);
        setI(shards, i, sx, sy, sz, t * 3, a, 0, 0.45 * open);
      }
      bubbles.instanceMatrix.needsUpdate = true;
      shards.instanceMatrix.needsUpdate = true;
    });
  }

  // 11: Floating grumpy talking microphone with eyes and teeth
  {
    const g = makeEv('ev11_grumpy_mic');
    const mic = new T.Group();
    g.add(mic);
    addM(mic, gSph, silverMat, 0, 2.2, 0, 0, 0, 0, 2.6, 3.1, 2.5, true);
    addM(mic, gTor, darkMat, 0, 2.2, 0, PI / 2, 0, 0, 2.65, 2.65, 0.9);
    addM(mic, gCyl, darkMat, 0, -2.1, 0, 0, 0, 0, 1.05, 4.8, 1.05, true);
    addM(mic, gBox, redMat, 0, -1.6, 1.02, 0, 0, 0, 0.55, 0.9, 0.3);

    addM(mic, gSphLo, whiteMat, -0.95, 3.0, 2.15, 0, 0, 0, 0.68, 0.78, 0.35);
    addM(mic, gSphLo, whiteMat, 0.95, 3.0, 2.15, 0, 0, 0, 0.68, 0.78, 0.35);
    const pL = addM(mic, gSphLo, darkMat, -0.95, 2.95, 2.48, 0, 0, 0, 0.28);
    const pR = addM(mic, gSphLo, darkMat, 0.95, 2.95, 2.48, 0, 0, 0, 0.28);
    addM(mic, gBox, darkMat, -1.0, 3.78, 2.4, 0, 0, -0.35, 1.45, 0.32, 0.3);
    addM(mic, gBox, darkMat, 1.0, 3.78, 2.4, 0, 0, 0.35, 1.45, 0.32, 0.3);

    const jaw = new T.Group();
    jaw.position.set(0, 1.15, 2.15);
    mic.add(jaw);
    addM(jaw, gBox, redMat, 0, -0.35, 0, 0, 0, 0, 2.3, 0.95, 0.55);
    const teeth = makeIM(jaw, gBox, whiteMat, 8);
    for (let i = 0; i < 8; i++) {
      setI(teeth, i, -0.82 + (i % 4) * 0.55, i < 4 ? 0.02 : -0.68, 0.28, 0, 0, 0, 0.42, 0.34, 0.22);
    }
    teeth.instanceMatrix.needsUpdate = true;

    const cable = makeIM(g, gSphLo, darkMat, 14);
    const waves = makeIM(g, gTorThin, yellowMat, 6);
    const spikes = makeIM(g, gCone, orangeMat, 10);

    updaters.push((t, u, calm) => {
      const amp = calm ? 0.28 : 1;
      const talk = Math.abs(Math.sin(t * (calm ? 2.5 : 11)) * Math.cos(t * (calm ? 1.1 : 4.7)));
      const mx = Math.sin(t * (calm ? 0.4 : 1.2) + u * 2) * 5.5;
      const my = 10.5 + Math.sin(t * 2.4) * 0.9 * amp + talk * 0.5 * amp;
      const mz = -10.5;
      mic.position.set(mx, my, mz);
      mic.rotation.set(0.18 + talk * 0.22 * amp, Math.sin(t * 1.1) * 0.4 * amp, Math.sin(t * 3.2) * 0.14 * amp);
      jaw.rotation.x = 0.08 + talk * 0.72 * amp;
      const look = Math.sin(t * 2.3) * 0.22 * amp;
      pL.position.x = -0.95 + look;
      pR.position.x = 0.95 + look;

      for (let i = 0; i < 14; i++) {
        const f = i / 13;
        const cx = mx + Math.sin(t * (calm ? 1.2 : 5) - f * 4) * f * 2.2 * amp;
        const cy = my - 4.5 - f * 5.2;
        setI(cable, i, cx, cy, mz - f * 1.2, 0, 0, 0, 0.36);
      }
      for (let i = 0; i < 6; i++) {
        const p = (t * (calm ? 0.35 : 1.5) + i / 6) % 1;
        setI(waves, i, mx, my + 0.8 - p * 1.2, mz + 2.8 + p * 11.5, 0, 0, 0, 0.9 + p * 5.5);
      }
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU + t * (calm ? 0.4 : 1.8);
        const rad = 3.8 + talk * 1.6 * amp;
        setI(
          spikes,
          i,
          mx + Math.cos(a) * rad,
          my + 2.0 + Math.sin(a) * rad,
          mz + 1.5,
          0,
          0,
          a - PI / 2,
          0.35,
          1.4,
          0.35,
        );
      }
      cable.instanceMatrix.needsUpdate = true;
      waves.instanceMatrix.needsUpdate = true;
      spikes.instanceMatrix.needsUpdate = true;
    });
  }

  // 12: Giant downhill rolling tires
  {
    const g = makeEv('ev12_rolling_tires');
    const N = 10;
    const rubberMat = toon(0x1e293b, { ei: 0.1 });
    const hubMat = instToon({ ei: 0.28 });
    const hubColors = [0xf43f5e, 0xfacc15, 0x38bdf8, 0xf97316];
    const smokeMat = toon(0xe2e8f0, { ei: 0.3, transparent: true, opacity: 0.65 });

    const tires = makeIM(g, gTor, rubberMat, N);
    const treads = makeIM(g, gBox, darkMat, N * 8);
    const hubs = makeIM(g, gCyl, hubMat, N, hubColors);
    const rims = makeIM(g, gTorThin, silverMat, N);
    const puffs = makeIM(g, gDod, smokeMat, 30);
    const sparks = makeIM(g, gOct, orangeMat, 20);

    updaters.push((t, u, calm) => {
      const spd = calm ? 0.16 : 0.52;
      const amp = calm ? 0.25 : 1;
      for (let i = 0; i < N; i++) {
        const p = (hash(i * 7) + t * spd + u * 0.8) % 1;
        const air = i >= 8;
        let x;
        let y;
        let z;
        const rad = air ? 2.4 : 2.9;
        if (air) {
          x = i === 8 ? -4.5 : 4.5;
          z = lerp(-34, 22, p);
          y = 9.8 + Math.sin(p * PI) * 8.5;
        } else {
          const side = i % 2 ? 1 : -1;
          x = side * (14.4 + (i >> 1) * 1.1);
          z = lerp(-36, 22, p);
          const slope = Math.max(0, 1 - p * 2.2) * 9.5;
          const bounce = Math.abs(Math.sin(p * PI * 4)) * 2.2 * amp;
          y = rad + slope + bounce;
        }
        const roll = p * TAU * 4.5;
        setI(tires, i, x, y, z, roll, PI / 2, 0, rad * 0.82, rad * 0.82, rad * 1.45);
        setI(hubs, i, x, y, z, roll, 0, PI / 2, rad * 0.56, rad * 0.72, rad * 0.56);
        setI(rims, i, x, y, z, roll, PI / 2, 0, rad * 0.58, rad * 0.58, rad * 0.58);
        for (let k = 0; k < 8; k++) {
          const ka = roll + (k / 8) * TAU;
          setI(
            treads,
            i * 8 + k,
            x,
            y + Math.cos(ka) * rad * 0.96,
            z + Math.sin(ka) * rad * 0.96,
            ka,
            0,
            0,
            rad * 0.72,
            0.35,
            0.55,
          );
        }
        for (let d = 0; d < 3; d++) {
          const dp = (p * 5 + d / 3) % 1;
          setI(
            puffs,
            i * 3 + d,
            x + (hash(i + d) - 0.5) * 1.5,
            Math.max(0.8, y - rad * 0.7 + dp * 2.5),
            z - dp * 5.0,
            t + d,
            i,
            0,
            (1 - dp) * 1.35,
          );
        }
        if (i < 10) {
          for (let s = 0; s < 2; s++) {
            const sp = (t * (calm ? 0.6 : 2.8) + i * 0.3 + s * 0.5) % 1;
            setI(
              sparks,
              i * 2 + s,
              x + (s ? 0.8 : -0.8),
              Math.max(0.6, y - rad * 0.8 + sp * 2.4),
              z - sp * 4.5,
              t * 5,
              i,
              0,
              (1 - sp) * 0.45,
            );
          }
        }
      }
      tires.instanceMatrix.needsUpdate = true;
      treads.instanceMatrix.needsUpdate = true;
      hubs.instanceMatrix.needsUpdate = true;
      rims.instanceMatrix.needsUpdate = true;
      puffs.instanceMatrix.needsUpdate = true;
      sparks.instanceMatrix.needsUpdate = true;
    });
  }

  // 13: Furious vending machines
  {
    const g = makeEv('ev13_vending_fury');
    const N = 6;
    const spots = [
      { x: -14.5, z: -12, ry: PI / 2 },
      { x: -14.5, z: 4, ry: PI / 2 },
      { x: 14.5, z: -12, ry: -PI / 2 },
      { x: 14.5, z: 4, ry: -PI / 2 },
      { x: -5.5, z: -21.5, ry: 0 },
      { x: 5.5, z: -21.5, ry: 0 },
    ];
    const machColors = [0xf43f5e, 0x3b82f6, 0xa855f7, 0xf97316, 0x10b981, 0xe11d48];
    const canColors = [0xf43f5e, 0x38bdf8, 0xfacc15, 0x4ade80, 0xe879f9];
    const bodyMat = instToon({ ei: 0.22 });
    const frontMat = toon(0xffffff, { map: vendTex, ei: 0.28 });

    const bodies = makeIM(g, gBox, bodyMat, N, machColors);
    const fronts = makeIM(g, gBox, frontMat, N);
    const eyes = makeIM(g, gBox, yellowMat, N * 2);
    const brows = makeIM(g, gBox, darkMat, N * 2);
    const jaws = makeIM(g, gBox, darkMat, N);
    const limbs = makeIM(g, gBox, silverMat, N * 4);
    const cans = makeIM(g, gCyl8, instToon({ ei: 0.3 }), 36, canColors);
    const foams = makeIM(g, gSphLo, whiteMat, 24);

    updaters.push((t, u, calm) => {
      const amp = calm ? 0.25 : 1;
      const stompSpd = calm ? 2.5 : 10.5;
      for (let i = 0; i < N; i++) {
        const s = spots[i];
        const hop = Math.abs(Math.sin(t * stompSpd + i * 1.1)) * 1.15 * amp;
        const lean = Math.sin(t * stompSpd * 0.5 + i) * 0.2 * amp;
        const fx = Math.sin(s.ry);
        const fz = Math.cos(s.ry);
        const rx = Math.cos(s.ry);
        const rz = -Math.sin(s.ry);
        const y = 3.1 + hop;

        setI(bodies, i, s.x, y, s.z, lean, s.ry, 0, 2.5, 4.4, 1.9);
        setI(fronts, i, s.x + fx * 0.96, y + 0.45, s.z + fz * 0.96, lean, s.ry, 0, 1.95, 2.55, 0.14);
        setI(
          eyes,
          i * 2,
          s.x + fx * 1.04 + rx * 0.55,
          y + 1.85,
          s.z + fz * 1.04 + rz * 0.55,
          lean,
          s.ry,
          -0.25,
          0.52,
          0.28,
          0.14,
        );
        setI(
          eyes,
          i * 2 + 1,
          s.x + fx * 1.04 - rx * 0.55,
          y + 1.85,
          s.z + fz * 1.04 - rz * 0.55,
          lean,
          s.ry,
          0.25,
          0.52,
          0.28,
          0.14,
        );
        setI(
          brows,
          i * 2,
          s.x + fx * 1.1 + rx * 0.55,
          y + 2.15,
          s.z + fz * 1.1 + rz * 0.55,
          lean,
          s.ry,
          -0.35,
          0.85,
          0.2,
          0.18,
        );
        setI(
          brows,
          i * 2 + 1,
          s.x + fx * 1.1 - rx * 0.55,
          y + 2.15,
          s.z + fz * 1.1 - rz * 0.55,
          lean,
          s.ry,
          0.35,
          0.85,
          0.2,
          0.18,
        );
        setI(
          jaws,
          i,
          s.x + fx * 0.98,
          y - 1.35,
          s.z + fz * 0.98,
          lean + Math.abs(Math.sin(t * stompSpd + i)) * 0.5 * amp,
          s.ry,
          0,
          1.85,
          0.72,
          0.35,
        );

        const flail = Math.sin(t * stompSpd + i) * 0.85 * amp;
        setI(limbs, i * 4, s.x + rx * 1.55, y + 0.3, s.z + rz * 1.55, flail, s.ry, 0.5, 0.42, 1.8, 0.42);
        setI(limbs, i * 4 + 1, s.x - rx * 1.55, y + 0.3, s.z - rz * 1.55, -flail, s.ry, -0.5, 0.42, 1.8, 0.42);
        setI(
          limbs,
          i * 4 + 2,
          s.x + rx * 0.65,
          0.65 + hop * 0.5,
          s.z + rz * 0.65,
          flail * 0.6,
          s.ry,
          0,
          0.55,
          1.2,
          0.65,
        );
        setI(
          limbs,
          i * 4 + 3,
          s.x - rx * 0.65,
          0.65 + hop * 0.5,
          s.z - rz * 0.65,
          -flail * 0.6,
          s.ry,
          0,
          0.55,
          1.2,
          0.65,
        );
      }

      for (let i = 0; i < 36; i++) {
        const s = spots[i % N];
        const p = (hash(i * 11) + t * (calm ? 0.22 : 0.72) + u * 0.5) % 1;
        const fx = Math.sin(s.ry);
        const fz = Math.cos(s.ry);
        const span = 27;
        const cx = s.x + fx * p * span + (hash(i * 5) - 0.5) * 4 * p;
        const cz = s.z + fz * p * span + (hash(i * 9) - 0.5) * 4 * p;
        const cy = 2.0 + Math.sin(p * PI) * (12.5 + hash(i * 13) * 5.5);
        setI(cans, i, cx, cy, cz, t * (calm ? 2 : 9) + i, t * 4, i, 0.32, 0.75, 0.32);
      }
      for (let i = 0; i < 24; i++) {
        const s = spots[i % N];
        const p = (hash(i * 17) + t * (calm ? 0.3 : 1.1)) % 1;
        const fx = Math.sin(s.ry);
        const fz = Math.cos(s.ry);
        setI(
          foams,
          i,
          s.x + fx * (1.2 + p * 3.2),
          2.0 + p * 4.2,
          s.z + fz * (1.2 + p * 3.2),
          0,
          0,
          0,
          Math.sin(p * PI) * 0.65,
        );
      }
      bodies.instanceMatrix.needsUpdate = true;
      fronts.instanceMatrix.needsUpdate = true;
      eyes.instanceMatrix.needsUpdate = true;
      brows.instanceMatrix.needsUpdate = true;
      jaws.instanceMatrix.needsUpdate = true;
      limbs.instanceMatrix.needsUpdate = true;
      cans.instanceMatrix.needsUpdate = true;
      foams.instanceMatrix.needsUpdate = true;
    });
  }

  let active = -1;
  let disposed = false;

  const hideAll = () => {
    root.visible = false;
    for (let i = 0; i < evGroups.length; i++) evGroups[i].visible = false;
    active = -1;
  };

  function tick(t, index, u, calm) {
    if (disposed) return;
    const idx = Number.isInteger(index) ? index : -1;
    if (idx < 0 || idx >= evGroups.length) {
      if (active !== -1 || root.visible) hideAll();
      return;
    }
    if (active !== idx) {
      for (let i = 0; i < evGroups.length; i++) evGroups[i].visible = i === idx;
      active = idx;
    }
    root.visible = true;
    const tt = Number.isFinite(t) ? t : 0;
    const uu = clamp(Number.isFinite(u) ? u : 0, 0, 1);
    updaters[idx](tt, uu, !!calm);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    hideAll();
    if (root.parent) root.parent.remove(root);
    for (let i = 0; i < geos.length; i++) geos[i].dispose();
    for (let i = 0; i < mats.length; i++) mats[i].dispose();
    for (let i = 0; i < texs.length; i++) texs[i].dispose();
    geos.length = 0;
    mats.length = 0;
    texs.length = 0;
  }

  return { tick, dispose };
}
