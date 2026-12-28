import * as T from 'three';

const PI = Math.PI,
  H = PI / 2,
  TAU = PI * 2;
const GM = new Map(),
  MM = new Map();
const C = {
  w: 0xf8fbff,
  cr: 0xfff0cc,
  dk: 0x1a2030,
  sl: 0x4b5873,
  sv: 0xd9e4f2,
  gd: 0xffbf1f,
  gd2: 0xffe875,
  rd: 0xff2b4a,
  or: 0xff7818,
  yl: 0xffe129,
  gn: 0x1fd168,
  tl: 0x00c8d9,
  bl: 0x2274ff,
  pr: 0x7b3ef0,
  pk: 0xff52a8,
  br: 0x874724,
  tn: 0xd99748,
  lv: 0xff4400,
  lv2: 0xffaa18,
  per: 0xd7d9ff,
};

const g = (k, fn) => {
  let v = GM.get(k);
  if (!v) {
    v = fn();
    GM.set(k, v);
  }
  return v;
};
const bx = (w, h, d) => g(`b${w},${h},${d}`, () => new T.BoxGeometry(w, h, d));
const cy = (a, b, h, s = 16) => g(`c${a},${b},${h},${s}`, () => new T.CylinderGeometry(a, b, h, s));
const sp = (r, w = 16, h = 12, t0 = 0, tl = PI) =>
  g(`s${r},${w},${h},${t0},${tl}`, () => new T.SphereGeometry(r, w, h, 0, TAU, t0, tl));
const cn = (r, h, s = 14) => g(`n${r},${h},${s}`, () => new T.ConeGeometry(r, h, s));
const tr = (r, t, a = 8, b = 22, arc = TAU) =>
  g(`t${r},${t},${a},${b},${arc}`, () => new T.TorusGeometry(r, t, a, b, arc));
const cp = (r, l, a = 6, b = 12) => g(`p${r},${l},${a},${b}`, () => new T.CapsuleGeometry(r, l, a, b));
const ic = (r, d = 0) => g(`i${r},${d}`, () => new T.IcosahedronGeometry(r, d));
const oc = (r, d = 0) => g(`o${r},${d}`, () => new T.OctahedronGeometry(r, d));
const lt = (k, pts, s = 20) =>
  g(
    `l${k}`,
    () =>
      new T.LatheGeometry(
        pts.map((p) => new T.Vector2(p[0], p[1])),
        s,
      ),
  );
const tb = (k, pts, r, ts = 16, rs = 8) =>
  g(
    `u${k}`,
    () =>
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))),
        ts,
        r,
        rs,
        false,
      ),
  );
const ex = (k, pts, d, bv = 0.025) =>
  g(`e${k}`, () => {
    const s = new T.Shape();
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    s.closePath();
    const geo = new T.ExtrudeGeometry(s, {
      depth: d,
      bevelEnabled: bv > 0,
      bevelThickness: bv,
      bevelSize: bv,
      bevelSegments: 2,
    });
    geo.center();
    return geo;
  });

const mat = (c, r = 0.3, mt = 0.06, e = 0, ei = 0, op = 1, fl = 0, ds = 0) => {
  const k = `${c}|${r}|${mt}|${e}|${ei}|${op}|${fl}|${ds}`;
  let v = MM.get(k);
  if (!v) {
    v = new T.MeshStandardMaterial({
      color: c,
      roughness: r,
      metalness: mt,
      emissive: e,
      emissiveIntensity: ei,
      transparent: op < 1,
      opacity: op,
      depthWrite: op >= 0.85,
      flatShading: !!fl,
      side: ds ? T.DoubleSide : T.FrontSide,
    });
    MM.set(k, v);
  }
  return v;
};
const P = (c, ds = 0) => mat(c, 0.28, 0.06, 0, 0, 1, 0, ds);
const MT = (c, fl = 0) => mat(c, 0.78, 0.02, 0, 0, 1, fl);
const ME = (c) => mat(c, 0.2, 0.86);
const EM = (c, i = 1.6) => mat(c, 0.28, 0.04, c, i);
const GL = (c, op = 0.38, ei = 0.3) => mat(c, 0.12, 0.1, c, ei, op, 0, 1);

const A = (p, geo, m, pos, rot, scl) => {
  const o = new T.Mesh(geo, m);
  if (pos) o.position.set(pos[0], pos[1], pos[2]);
  if (rot) o.rotation.set(rot[0], rot[1], rot[2]);
  if (scl !== undefined) typeof scl === 'number' ? o.scale.setScalar(scl) : o.scale.set(scl[0], scl[1], scl[2]);
  p.add(o);
  return o;
};
const G = (p, pos, rot) => {
  const o = new T.Group();
  if (pos) o.position.set(pos[0], pos[1], pos[2]);
  if (rot) o.rotation.set(rot[0], rot[1], rot[2]);
  p.add(o);
  return o;
};
const star = (p, m, pos, r = 0.11) => {
  const g0 = G(p, pos);
  A(g0, oc(r), m, 0, 0, [0.45, 1.25, 0.45]);
  A(g0, oc(r), m, 0, 0, [1.25, 0.45, 0.45]);
  return g0;
};

const B = [
  // 0: milk carton
  (r) => {
    A(r, bx(0.76, 1.02, 0.76), P(C.w), [0, -0.27, 0]);
    A(r, bx(0.79, 0.24, 0.79), P(C.bl), [0, -0.64, 0]);
    A(r, bx(0.79, 0.13, 0.79), P(C.tl), [0, 0.16, 0]);
    A(
      r,
      ex(
        'mc',
        [
          [-0.38, 0],
          [0.38, 0],
          [0, 0.42],
        ],
        0.76,
        0,
      ),
      P(C.w),
      [0, 0.45, 0],
      [0, H, 0],
    );
    A(r, bx(0.76, 0.14, 0.08), P(C.w), [0, 0.71, 0]);
    A(r, bx(0.78, 0.04, 0.095), P(C.bl), [0, 0.76, 0]);
    A(r, cy(0.24, 0.24, 0.04, 20), P(C.bl), [0, -0.18, 0.38], [H, 0, 0]);
    A(r, cy(0.19, 0.19, 0.05, 20), P(C.w), [0, -0.18, 0.385], [H, 0, 0]);
    A(r, sp(0.085, 12, 10), P(C.tl), [0, -0.22, 0.415]);
    A(r, cn(0.082, 0.15, 12), P(C.tl), [0, -0.12, 0.415]);
    for (const p of [
      [-0.38, -0.1, 0.14],
      [-0.38, -0.34, -0.16],
      [0.38, -0.24, 0.1],
      [0.24, -0.34, 0.38],
    ]) {
      A(r, sp(0.1, 10, 8), P(C.dk), p, 0, [Math.abs(p[0]) > 0.3 ? 0.25 : 1, 0.8, Math.abs(p[2]) > 0.3 ? 0.25 : 1]);
    }
    const spg = G(r, [0.18, 0.46, 0.22], [0.82, 0, 0]);
    A(spg, cy(0.08, 0.09, 0.09, 14), P(C.w));
    const cap = A(spg, cy(0.105, 0.105, 0.08, 12), P(C.rd), [0, 0.06, 0]);
    const dr = [0, 1, 2].map((i) => A(spg, sp(0.055 - i * 0.01, 10, 8), P(C.w), [0, 0.18 + i * 0.09, 0]));
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      cap.rotation.y = Math.sin(t * 2.5) * 0.4 * k;
      dr.forEach((d, i) => {
        const u = (t * (calm ? 0.5 : 1.5) + i / 3) % 1;
        d.position.set(Math.sin(i * 2.2) * 0.07 * u, 0.12 + u * 0.3, Math.cos(i * 2.2) * 0.07 * u);
        d.scale.setScalar((1 - u * 0.5) * (0.7 + 0.3 * k));
      });
    };
  },

  // 1: majestic golden chicken nugget crown
  (r) => {
    A(r, tr(0.56, 0.068, 10, 24), ME(C.gd), [0, -0.68, 0], [H, 0, 0]);
    A(r, cy(0.64, 0.56, 0.44, 24), ME(C.gd), [0, -0.44, 0]);
    A(r, tr(0.64, 0.052, 8, 24), ME(C.gd2), [0, -0.22, 0], [H, 0, 0]);
    A(r, sp(0.54, 18, 12), MT(C.rd), [0, -0.2, 0], 0, [1, 0.85, 1]);
    const gems = [C.rd, C.tl, C.gn, C.pk, C.gn, C.tl];
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      const ng = G(
        r,
        [Math.sin(a) * 0.54, 0.04, Math.cos(a) * 0.54],
        [Math.cos(a) * 0.22, a, -Math.sin(a) * 0.22],
      );
      const sc = i === 0 ? 1.2 : 0.96;
      A(ng, cp(0.14, 0.22), mat(C.tn, 0.42, 0.45, C.gd, 0.14), [0, 0.08, 0], 0, sc);
      A(ng, sp(0.13, 10, 8), ME(C.gd), [0.06 * sc, 0.18 * sc, 0.04], 0, [1, 0.85, 0.9]);
      A(ng, sp(0.12, 10, 8), mat(C.tn, 0.46, 0.35), [-0.07 * sc, 0.04, 0.05]);
      A(ng, sp(0.09, 10, 8), ME(C.gd2), [0, 0.28 * sc, 0]);
      A(
        r,
        oc(0.085),
        EM(gems[i], 1.1),
        [Math.sin(a) * 0.62, -0.44, Math.cos(a) * 0.62],
        [0, a, 0],
        [0.9, 1.2, 0.6],
      );
      A(r, tr(0.09, 0.022, 6, 12), ME(C.gd2), [Math.sin(a) * 0.61, -0.44, Math.cos(a) * 0.61], [0, a, 0]);
    }
    const fin = G(r, [0, 0.54, 0]);
    A(fin, sp(0.14, 14, 12), ME(C.gd), [0, -0.02, 0]);
    A(fin, bx(0.06, 0.24, 0.06), ME(C.gd2), [0, 0.14, 0]);
    A(fin, bx(0.18, 0.06, 0.06), ME(C.gd2), [0, 0.17, 0]);
    A(fin, oc(0.07), EM(C.rd, 1.5), [0, 0.02, 0.11]);
    const spk = [0, 1, 2, 3].map((i) => star(r, EM(C.gd2, 1.9), [0, 0.45, 0], 0.095));
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      fin.position.y = 0.54 + Math.sin(t * 2.6) * 0.03 * k;
      spk.forEach((s, i) => {
        const a = t * (calm ? 0.4 : 1.3) + i * H;
        s.position.set(Math.sin(a) * 0.72, 0.38 + Math.sin(t * 3 + i) * 0.12 * k, Math.cos(a) * 0.72);
        s.rotation.y = a * 2;
        s.scale.setScalar(0.75 + 0.3 * Math.sin(t * 5 + i * 1.7) * k);
      });
    };
  },

  // 2: pizza slice
  (r) => {
    const sl = ex(
      'pz',
      [
        [0, -0.68],
        [-0.56, 0.56],
        [0.56, 0.56],
      ],
      0.13,
      0.028,
    );
    A(r, sl, P(C.yl), [0, -0.08, 0.015]);
    A(r, sl, MT(C.tn), [0, -0.09, -0.055], 0, [1.03, 1.01, 0.7]);
    A(r, sl, P(C.rd), [0, -0.08, -0.015], 0, [0.97, 0.97, 0.9]);
    for (let i = -2; i <= 2; i++) {
      A(r, sp(0.145, 12, 10), MT(C.tn), [i * 0.25, 0.58 + (2 - Math.abs(i)) * 0.02, -0.01], 0, [1.2, 0.95, 1.15]);
    }
    const peps = [
      [-0.24, 0.34],
      [0.22, 0.32],
      [0, 0.12],
      [-0.17, -0.14],
      [0.16, -0.18],
      [0, -0.44],
    ];
    for (const [x, y] of peps) {
      A(r, cy(0.115, 0.115, 0.04, 14), P(C.rd), [x, y, 0.11], [H, 0, 0]);
      A(r, sp(0.022, 6, 6), P(C.cr), [x + 0.03, y + 0.02, 0.135]);
    }
    for (const [x, y, rot] of [
      [-0.02, 0.36, 0.4],
      [0.24, 0.06, -0.9],
      [-0.22, 0.08, 1.1],
    ]) {
      A(r, tr(0.09, 0.026, 6, 12, PI), P(C.gn), [x, y, 0.12], [0, 0, rot]);
    }
    A(r, tr(0.055, 0.024, 6, 12), P(C.dk), [-0.08, -0.28, 0.12]);
    A(r, tr(0.055, 0.024, 6, 12), P(C.dk), [0.18, 0.19, 0.12]);
    const drips = [
      [-0.36, -0.06],
      [0.34, -0.08],
      [0, -0.66],
    ].map(([x, y]) => {
      const d = G(r, [x, y, 0.06]);
      A(d, cp(0.042, 0.16), P(C.yl), [0, -0.08, 0]);
      A(d, sp(0.058, 10, 8), P(C.gd2), [0, -0.2, 0]);
      return d;
    });
    const st = [0, 1].map((i) => A(r, sp(0.075, 10, 8), GL(C.w, 0.42, 0.2), [(i - 0.5) * 0.36, 0.72, 0]));
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      drips.forEach((d, i) => {
        const s = 1 + Math.sin(t * 3 + i * 1.9) * 0.22 * k;
        d.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      });
      st.forEach((s, i) => {
        const u = (t * (calm ? 0.35 : 0.9) + i * 0.5) % 1;
        s.position.set((i - 0.5) * 0.38 + Math.sin(u * TAU) * 0.06, 0.66 + u * 0.24, 0);
        s.scale.setScalar((1 - u * 0.6) * (0.7 + 0.3 * k));
      });
    };
  },

  // 3: moving sofa
  (r) => {
    const legs = [
      [-0.46, -0.44, 0.26],
      [0.46, -0.44, 0.26],
      [-0.46, -0.44, -0.24],
      [0.46, -0.44, -0.24],
    ].map((p, i) => {
      const lg = G(r, p);
      A(lg, cy(0.06, 0.05, 0.26, 10), MT(C.br), [0, -0.12, 0]);
      A(lg, cp(0.085, 0.14), P(C.rd), [0, -0.26, 0.05], [H, 0, 0]);
      A(lg, bx(0.17, 0.05, 0.3), P(C.w), [0, -0.31, 0.05]);
      return lg;
    });
    const bd = G(r);
    A(bd, bx(1.24, 0.24, 0.76), P(C.bl), [0, -0.32, 0]);
    for (const x of [-0.28, 0.28]) {
      A(bd, bx(0.54, 0.22, 0.68), P(C.tl), [x, -0.1, 0.05]);
      A(bd, bx(0.56, 0.56, 0.26), P(C.bl), [x, 0.2, -0.25]);
      A(bd, sp(0.045, 8, 8), ME(C.gd), [x, 0.22, -0.11]);
    }
    for (const x of [-0.62, 0.62]) {
      A(bd, bx(0.2, 0.44, 0.76), P(C.bl), [x, -0.1, 0]);
      A(bd, cy(0.16, 0.16, 0.78, 14), P(C.tl), [x, 0.12, 0.01], [H, 0, 0]);
    }
    A(bd, bx(0.14, 0.72, 0.84), P(C.or), [0, -0.02, 0]);
    A(bd, bx(0.22, 0.18, 0.06), ME(C.sv), [0, -0.1, 0.42]);
    const box = G(bd, [0.22, 0.62, -0.08], [0, 0.22, -0.08]);
    A(box, bx(0.42, 0.32, 0.36), MT(C.tn));
    A(box, bx(0.44, 0.07, 0.08), P(C.yl), [0, 0.13, 0]);
    const pil = A(bd, bx(0.32, 0.3, 0.14), P(C.yl), [-0.34, 0.16, 0.06], [-0.2, 0.25, 0.2]);
    return (t, calm) => {
      const k = calm ? 0.22 : 1,
        w = t * 7;
      legs.forEach((lg, i) => {
        lg.rotation.x = Math.sin(w + (i === 0 || i === 3 ? 0 : PI)) * 0.48 * k;
      });
      bd.position.y = Math.abs(Math.sin(w)) * 0.08 * k;
      bd.rotation.z = Math.sin(w) * 0.055 * k;
      box.rotation.z = -0.08 + Math.sin(w - 0.6) * 0.1 * k;
      pil.rotation.z = 0.2 + Math.cos(w) * 0.08 * k;
    };
  },

  // 4: suitcase with stickers
  (r) => {
    const wh = [];
    for (const x of [-0.34, 0.34])
      for (const z of [-0.12, 0.12]) {
        const w = A(r, cy(0.085, 0.085, 0.06, 12), P(C.dk), [x, -0.7, z], [0, 0, H]);
        A(w, cy(0.045, 0.045, 0.07, 10), P(C.yl));
        wh.push(w);
      }
    A(r, bx(1.0, 1.02, 0.44), P(C.or), [0, -0.15, 0]);
    A(r, bx(1.03, 1.05, 0.06), P(C.dk), [0, -0.15, 0]);
    for (const y of [-0.42, -0.15, 0.12]) A(r, bx(1.03, 0.05, 0.46), P(C.gd), [0, y, 0]);
    for (const x of [-0.48, 0.48])
      for (const y of [-0.64, 0.34])
        for (const z of [-0.2, 0.2]) {
          A(r, sp(0.08, 10, 8), P(C.dk), [x, y, z]);
        }
    for (const x of [-0.28, 0.28]) A(r, bx(0.14, 0.08, 0.14), ME(C.sv), [x, 0.39, 0.1]);
    // Front stickers (+Z)
    A(r, cy(0.16, 0.16, 0.02, 16), P(C.yl), [-0.24, 0.12, 0.23], [H, 0, 0]);
    A(r, cy(0.09, 0.09, 0.026, 14), P(C.rd), [-0.24, 0.12, 0.233], [H, 0, 0]);
    A(
      r,
      ex(
        'st1',
        [
          [-0.17, -0.12],
          [0.17, -0.12],
          [0, 0.16],
        ],
        0.02,
        0,
      ),
      P(C.tl),
      [0.22, 0.06, 0.23],
      [0, 0, -0.15],
    );
    A(r, bx(0.32, 0.17, 0.02), P(C.pk), [-0.14, -0.26, 0.23], [0, 0, 0.18]);
    A(r, bx(0.24, 0.18, 0.02), P(C.gn), [0.24, -0.32, 0.23], [0, 0, -0.24]);
    A(r, oc(0.11), P(C.bl), [0.02, -0.02, 0.23], [0, 0, 0.4], [1, 1, 0.2]);
    const hd = G(r, [0, 0.36, 0]);
    for (const x of [-0.22, 0.22]) A(hd, cy(0.032, 0.032, 0.4, 10), ME(C.sv), [x, 0.2, 0]);
    A(hd, cp(0.055, 0.42), P(C.dk), [0, 0.38, 0], [0, 0, H]);
    const tag = G(hd, [0.22, 0.34, 0.05]);
    A(tag, bx(0.02, 0.12, 0.02), P(C.w), [0, -0.06, 0]);
    A(tag, bx(0.15, 0.22, 0.03), P(C.tl), [0, -0.2, 0]);
    A(tag, bx(0.11, 0.04, 0.036), P(C.w), [0, -0.18, 0]);
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      tag.rotation.z = Math.sin(t * 3.2) * 0.32 * k;
      hd.position.y = 0.36 + Math.sin(t * 2.2) * 0.025 * k;
      wh.forEach((w) => {
        w.rotation.x = t * (calm ? 0.6 : 2.8);
      });
    };
  },

  // 5: barbecue grill
  (r) => {
    const red = P(C.rd, 1);
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3 + PI / 3;
      A(
        r,
        cy(0.032, 0.032, 0.68, 10),
        ME(C.sv),
        [Math.sin(a) * 0.28, -0.44, Math.cos(a) * 0.28],
        [Math.cos(a) * 0.28, 0, -Math.sin(a) * 0.28],
      );
      if (i > 0) {
        const w = A(
          r,
          cy(0.11, 0.11, 0.07, 14),
          P(C.dk),
          [Math.sin(a) * 0.4, -0.68, Math.cos(a) * 0.4],
          [0, a + H, H],
        );
        A(w, cy(0.055, 0.055, 0.08, 10), P(C.rd));
      }
    }
    A(r, cy(0.32, 0.32, 0.03, 14), ME(C.sv), [0, -0.54, 0]);
    A(r, sp(0.54, 20, 12, H, H), red, [0, 0.08, 0]);
    A(r, tr(0.54, 0.032, 8, 24), ME(C.sv), [0, 0.08, 0], [H, 0, 0]);
    A(r, cp(0.04, 0.2), P(C.dk), [0, 0.02, 0.59], [0, 0, H]);
    A(r, cy(0.45, 0.34, 0.08, 16), MT(C.dk), [0, -0.04, 0]);
    for (let i = -3; i <= 3; i++) {
      const l = Math.sqrt(Math.max(0.04, 0.23 - (i * 0.12) ** 2)) * 2;
      A(r, cy(0.014, 0.014, l, 6), ME(C.sv), [i * 0.12, 0.07, 0], [H, 0, 0]);
    }
    for (const [x, z, rot] of [
      [-0.18, 0.12, 0.3],
      [0.16, 0.16, -0.5],
    ]) {
      A(r, cp(0.055, 0.2), P(C.br), [x, 0.13, z], [H, rot, 0]);
    }
    A(r, cy(0.12, 0.12, 0.07, 14), MT(C.br), [0.02, 0.12, -0.14]);
    const lid = G(r, [0, 0.1, -0.52], [-0.98, 0, 0]);
    A(lid, sp(0.54, 20, 12, 0, H), red, [0, 0, 0.52]);
    A(lid, cp(0.045, 0.22), P(C.dk), [0, 0.58, 0.52], [0, 0, H]);
    A(lid, cy(0.09, 0.09, 0.03, 12), ME(C.sv), [0.22, 0.48, 0.56], [0, 0, -0.45]);
    const fl = [0, 1, 2, 3].map((i) =>
      A(r, cn(0.08, 0.22, 8), EM(i % 2 ? C.yl : C.or, 1.8), [(i - 1.5) * 0.16, 0.16, ((i % 2) - 0.5) * 0.18]),
    );
    const sm = [0, 1, 2].map(() => A(r, sp(0.09, 10, 8), GL(C.w, 0.38, 0.15)));
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      fl.forEach((f, i) => {
        const s = 0.75 + Math.sin(t * 9 + i * 2.1) * 0.35 * k;
        f.scale.set(0.9, s, 0.9);
      });
      sm.forEach((s, i) => {
        const u = (t * (calm ? 0.3 : 0.85) + i / 3) % 1;
        s.position.set(Math.sin(u * 5 + i) * 0.12, 0.22 + u * 0.58, 0.12 + u * 0.14);
        s.scale.setScalar((0.6 + u * 0.9) * (1 - u * 0.45));
      });
    };
  },

  // 6: washing machine
  (r) => {
    for (const x of [-0.42, 0.42])
      for (const z of [-0.32, 0.32]) A(r, cy(0.06, 0.07, 0.1, 10), P(C.dk), [x, -0.73, z]);
    A(r, bx(1.04, 1.32, 0.82), P(C.w), [0, -0.03, 0]);
    A(r, bx(1.06, 0.12, 0.84), P(C.sl), [0, -0.64, 0]);
    A(r, bx(1.06, 0.05, 0.85), P(C.sv), [0, 0.64, 0]);
    A(r, bx(0.96, 0.22, 0.04), P(C.dk), [0, 0.48, 0.41]);
    A(r, bx(0.28, 0.14, 0.05), P(C.tl), [-0.3, 0.48, 0.42]);
    A(r, cy(0.075, 0.075, 0.06, 14), ME(C.sv), [0.02, 0.48, 0.43], [H, 0, 0]);
    for (let i = 0; i < 3; i++)
      A(r, sp(0.03, 8, 8), EM([C.gn, C.tl, C.yl][i], 1.7), [0.22 + i * 0.1, 0.48, 0.435]);
    A(r, tr(0.32, 0.058, 10, 24), ME(C.sv), [0, -0.14, 0.42]);
    A(r, cy(0.29, 0.29, 0.12, 20), P(C.dk), [0, -0.14, 0.37], [H, 0, 0]);
    const dr = G(r, [0, -0.14, 0.41]);
    const cols = [C.rd, C.yl, C.pr, C.gn];
    cols.forEach((c, i) => {
      const a = i * H;
      A(dr, cp(0.07, 0.1), P(c), [Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0], [0, 0, a + 0.5]);
      A(dr, sp(0.055, 8, 8), P(C.w), [Math.cos(a + 0.7) * 0.16, Math.sin(a + 0.7) * 0.16, 0.03]);
    });
    A(r, sp(0.29, 16, 10), GL(C.tl, 0.34, 0.25), [0, -0.14, 0.43], 0, [1, 1, 0.34]);
    const jug = G(r, [0.26, 0.66, 0.04]);
    A(jug, bx(0.22, 0.22, 0.15), P(C.bl), [0, 0.11, 0]);
    A(jug, cy(0.045, 0.045, 0.07, 10), P(C.yl), [0.04, 0.24, 0]);
    A(r, bx(0.38, 0.08, 0.3), MT(C.pk), [-0.22, 0.7, 0]);
    A(r, bx(0.34, 0.07, 0.28), MT(C.yl), [-0.22, 0.77, 0]);
    return (t, calm) => {
      const k = calm ? 0.22 : 1;
      dr.rotation.z = -t * (calm ? 0.7 : 3.6);
      jug.rotation.z = Math.sin(t * 14) * 0.055 * k;
    };
  },

  // 7: glowing spellbook
  (r) => {
    A(r, tr(0.46, 0.025, 8, 24), GL(C.tl, 0.42, 1.1), [0, -0.68, 0], [H, 0, 0]);
    const bk = G(r, [0, -0.24, 0], [0.46, 0, 0]);
    A(bk, cy(0.075, 0.075, 0.94, 12), ME(C.gd), [0, -0.02, 0], [H, 0, 0]);
    const wg = [-1, 1].map((s) => {
      const w = G(bk, [s * 0.04, 0, 0], [0, 0, s * 0.26]);
      A(w, bx(0.58, 0.07, 0.92), P(C.pr), [s * 0.29, -0.03, 0]);
      A(w, bx(0.53, 0.09, 0.84), MT(C.cr), [s * 0.28, 0.045, 0]);
      A(w, bx(0.14, 0.09, 0.14), ME(C.gd), [s * 0.52, -0.025, 0.4]);
      A(w, bx(0.14, 0.09, 0.14), ME(C.gd), [s * 0.52, -0.025, -0.4]);
      for (let i = -2; i <= 2; i++)
        A(w, bx(0.32, 0.02, 0.045), EM(i % 2 ? C.tl : C.gd, 1.4), [s * 0.28, 0.095, i * 0.14]);
      return w;
    });
    const mg = G(r, [0, 0.4, 0.06]);
    const cr = A(mg, oc(0.19), EM(C.tl, 1.9), [0, 0.04, 0], 0, [0.8, 1.35, 0.8]);
    const r1 = A(mg, tr(0.34, 0.024, 8, 24), EM(C.gd2, 1.6), [0, 0.04, 0], [0.5, 0, 0]);
    const r2 = A(mg, tr(0.24, 0.018, 8, 20), EM(C.pk, 1.5), [0, 0.04, 0], [-0.5, 0.4, 0]);
    const orbs = [0, 1, 2, 3].map((i) => A(mg, sp(0.05, 8, 8), EM(i % 2 ? C.gd2 : C.tl, 2), [0, 0, 0]));
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      wg[0].rotation.z = -0.26 - Math.sin(t * 2.4) * 0.11 * k;
      wg[1].rotation.z = 0.26 + Math.sin(t * 2.4) * 0.11 * k;
      cr.rotation.y = t * (calm ? 0.4 : 1.6);
      cr.position.y = 0.04 + Math.sin(t * 3) * 0.06 * k;
      r1.rotation.z = t * (calm ? 0.3 : 1.1);
      r2.rotation.z = -t * (calm ? 0.4 : 1.5);
      orbs.forEach((o, i) => {
        const a = t * (calm ? 0.5 : 1.9) + i * H;
        o.position.set(Math.cos(a) * 0.42, 0.12 + Math.sin(a * 2) * 0.14 * k, Math.sin(a) * 0.34);
      });
    };
  },

  // 8: lava rock
  (r) => {
    const rk = MT(C.dk, 1),
      rk2 = MT(C.sl, 1);
    const core = A(r, ic(0.45, 1), EM(C.lv, 2.0), [0, -0.06, 0.02]);
    A(r, ic(0.3, 1), EM(C.yl, 2.2), [0, 0.22, 0.08], 0, [0.9, 0.6, 0.9]);
    const chunks = [
      [-0.3, -0.34, 0.2, 0.42, rk],
      [0.32, -0.32, 0.18, 0.4, rk],
      [0, -0.44, -0.24, 0.46, rk2],
      [-0.36, 0.14, -0.06, 0.36, rk],
      [0.34, 0.2, -0.08, 0.38, rk],
      [0, 0.28, -0.32, 0.4, rk2],
      [-0.14, -0.5, 0.34, 0.3, rk2],
      [0.18, 0.38, 0.16, 0.24, rk],
    ];
    chunks.forEach(([x, y, z, s, m], i) => A(r, ic(s, 0), m, [x, y, z], [i * 0.7, i * 1.1, i * 0.5]));
    for (const [x, y, z, rot] of [
      [-0.08, -0.14, 0.44, 0.2],
      [0.14, -0.26, 0.42, -0.3],
      [0, 0.06, 0.4, 0.05],
    ]) {
      A(r, cp(0.055, 0.26), EM(C.lv2, 2.0), [x, y, z], [0.2, 0, rot]);
    }
    const emb = [0, 1, 2, 3, 4].map((i) => A(r, oc(0.065), EM(i % 2 ? C.yl : C.lv, 2.1)));
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      core.scale.setScalar(1 + Math.sin(t * 4.5) * 0.06 * k);
      emb.forEach((e, i) => {
        const u = (t * (calm ? 0.25 : 0.85) + i / 5) % 1;
        const a = i * 1.4 + u * 3;
        e.position.set(Math.cos(a) * (0.12 + u * 0.22), 0.24 + u * 0.56, Math.sin(a) * (0.12 + u * 0.22));
        e.rotation.set(t * 2 + i, t * 3, 0);
        e.scale.setScalar(1 - u * 0.65);
      });
    };
  },

  // 9: tiny house
  (r) => {
    A(r, cy(0.68, 0.72, 0.14, 14), P(C.gn), [0, -0.71, 0]);
    A(r, cy(0.1, 0.1, 0.04, 10), MT(C.sv), [0, -0.63, 0.54]);
    A(r, bx(0.92, 0.74, 0.8), MT(C.cr), [0, -0.27, -0.02]);
    for (const x of [-0.46, 0.46])
      for (const z of [-0.42, 0.38]) A(r, bx(0.07, 0.76, 0.07), P(C.w), [x, -0.27, z]);
    A(
      r,
      ex(
        'th',
        [
          [-0.58, 0],
          [0.58, 0],
          [0, 0.56],
        ],
        0.94,
        0,
      ),
      P(C.rd),
      [0, 0.38, -0.02],
    );
    A(r, bx(0.2, 0.36, 0.2), MT(C.br), [0.3, 0.54, -0.14]);
    A(r, bx(0.25, 0.06, 0.25), P(C.dk), [0.3, 0.73, -0.14]);
    // Front door & windows (+Z)
    A(r, bx(0.24, 0.38, 0.05), P(C.bl), [0, -0.45, 0.39]);
    A(r, cy(0.12, 0.12, 0.05, 14), P(C.bl), [0, -0.26, 0.39], [H, 0, 0]);
    A(r, sp(0.028, 8, 8), ME(C.gd), [0.07, -0.44, 0.42]);
    for (const x of [-0.28, 0.28]) {
      A(r, bx(0.2, 0.2, 0.04), EM(C.yl, 1.3), [x, -0.2, 0.39]);
      A(r, bx(0.23, 0.03, 0.05), P(C.w), [x, -0.2, 0.4]);
      A(r, bx(0.03, 0.23, 0.05), P(C.w), [x, -0.2, 0.4]);
      A(r, bx(0.24, 0.07, 0.09), MT(C.br), [x, -0.33, 0.42]);
      A(r, sp(0.045, 8, 8), P(C.pk), [x - 0.05, -0.28, 0.43]);
      A(r, sp(0.045, 8, 8), P(C.or), [x + 0.05, -0.28, 0.43]);
    }
    A(r, cy(0.11, 0.11, 0.05, 14), EM(C.yl, 1.4), [0, 0.3, 0.45], [H, 0, 0]);
    A(r, tr(0.11, 0.024, 6, 14), P(C.w), [0, 0.3, 0.46]);
    const bush = A(r, sp(0.14, 10, 8), P(C.gn), [-0.48, -0.56, 0.34]);
    const sm = [0, 1, 2].map(() => A(r, sp(0.08, 10, 8), GL(C.w, 0.45, 0.15)));
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      bush.scale.y = 1 + Math.sin(t * 3.5) * 0.08 * k;
      sm.forEach((s, i) => {
        const u = (t * (calm ? 0.25 : 0.7) + i / 3) % 1;
        s.position.set(0.3 + Math.sin(u * 4 + i) * 0.08, 0.74 + u * 0.24, -0.14);
        s.scale.setScalar((0.55 + u * 0.7) * (1 - u * 0.45));
      });
    };
  },

  // 10: grocery cart
  (r) => {
    const sv = ME(C.sv);
    const wh = [];
    for (const x of [-0.34, 0.34])
      for (const z of [-0.38, 0.4]) {
        const w = A(r, cy(0.1, 0.1, 0.06, 14), P(C.dk), [x, -0.68, z], [0, 0, H]);
        A(w, cy(0.05, 0.05, 0.07, 10), P(C.rd));
        wh.push(w);
      }
    for (const x of [-0.34, 0.34]) {
      A(r, cy(0.028, 0.028, 0.84, 8), sv, [x, -0.56, 0.02], [H, 0, 0]);
      A(r, cy(0.032, 0.032, 1.24, 8), sv, [x, 0.02, -0.44], [-0.14, 0, 0]);
    }
    A(r, cy(0.048, 0.048, 0.84, 12), P(C.rd), [0, 0.62, -0.52], [0, 0, H]);
    A(r, bx(0.7, 0.05, 0.76), sv, [0, -0.26, 0.04]);
    for (const [y, w, d] of [
      [-0.08, 0.76, 0.82],
      [0.14, 0.82, 0.88],
      [0.36, 0.88, 0.94],
    ]) {
      for (const s of [-1, 1]) {
        A(r, bx(0.03, 0.03, d), sv, [(s * w) / 2, y, 0.06]);
        A(r, bx(w, 0.03, 0.03), sv, [0, y, 0.06 + (s * d) / 2]);
      }
    }
    for (const x of [-0.42, -0.14, 0.14, 0.42]) {
      A(r, cy(0.018, 0.018, 0.64, 6), sv, [x, 0.05, 0.48], [0.12, 0, 0]);
      A(r, cy(0.018, 0.018, 0.64, 6), sv, [x, 0.05, -0.36], [-0.08, 0, 0]);
    }
    A(r, bx(0.92, 0.11, 0.09), P(C.rd), [0, 0.36, 0.54]);
    const gr = G(r, [0, 0.24, 0.08]);
    A(gr, cp(0.095, 0.54), MT(C.tn), [-0.22, 0.22, -0.08], [0.18, 0, 0.32]);
    A(gr, bx(0.28, 0.4, 0.16), P(C.yl), [0.16, 0.18, -0.12], [0, -0.2, -0.1]);
    A(gr, sp(0.17, 10, 8), P(C.gn), [-0.04, 0.24, 0.16]);
    A(gr, sp(0.12, 12, 10), P(C.rd), [0.22, 0.14, 0.2]);
    return (t, calm) => {
      const k = calm ? 0.22 : 1;
      wh.forEach((w) => {
        w.rotation.x = t * (calm ? 0.8 : 4.2);
      });
      gr.position.y = 0.24 + Math.abs(Math.sin(t * 5.5)) * 0.045 * k;
      gr.rotation.z = Math.sin(t * 2.8) * 0.04 * k;
    };
  },

  // 11: office chair
  (r) => {
    A(r, cy(0.09, 0.1, 0.16, 12), P(C.dk), [0, -0.62, 0]);
    A(r, cy(0.055, 0.055, 0.44, 12), ME(C.sv), [0, -0.4, 0]);
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5;
      A(r, bx(0.08, 0.07, 0.48), P(C.dk), [Math.sin(a) * 0.24, -0.65, Math.cos(a) * 0.24], [0, a, 0]);
      A(r, cy(0.065, 0.065, 0.06, 10), P(C.sl), [Math.sin(a) * 0.44, -0.72, Math.cos(a) * 0.44], [0, a, H]);
    }
    const sw = G(r, [0, -0.18, 0]);
    A(sw, bx(0.32, 0.1, 0.34), P(C.dk), [0, -0.06, 0]);
    A(sw, cy(0.02, 0.02, 0.24, 8), ME(C.sv), [0.24, -0.06, 0], [0, 0, H]);
    A(sw, bx(0.76, 0.14, 0.72), P(C.bl), [0, 0.06, 0.04]);
    A(sw, bx(0.78, 0.05, 0.74), P(C.dk), [0, -0.01, 0.04]);
    A(sw, bx(0.68, 0.72, 0.14), P(C.bl), [0, 0.48, -0.28], [-0.1, 0, 0]);
    A(sw, bx(0.18, 0.66, 0.155), P(C.tl), [0, 0.48, -0.275], [-0.1, 0, 0]);
    A(sw, bx(0.18, 0.44, 0.1), P(C.dk), [0, 0.22, -0.34], [-0.18, 0, 0]);
    A(sw, cp(0.1, 0.32), P(C.dk), [0, 0.88, -0.27], [0, 0, H]);
    for (const s of [-1, 1]) {
      A(sw, bx(0.08, 0.34, 0.08), P(C.dk), [s * 0.42, 0.18, -0.04]);
      A(sw, cp(0.05, 0.36), P(C.dk), [s * 0.42, 0.35, 0.04], [H, 0, 0]);
    }
    return (t, calm) => {
      sw.rotation.y = Math.sin(t * 2.1) * 0.52 * (calm ? 0.25 : 1);
    };
  },

  // 12: bowling pins
  (r) => {
    A(r, cy(0.64, 0.68, 0.1, 20), MT(C.tn), [0, -0.73, 0]);
    A(r, tr(0.66, 0.025, 6, 24), P(C.rd), [0, -0.68, 0], [H, 0, 0]);
    for (const x of [-0.18, 0, 0.18]) A(r, cn(0.05, 0.14, 4), P(C.rd), [x, -0.67, 0.48], [H, 0, 0]);
    const pGeo = lt(
      'bp',
      [
        [0, 0],
        [0.11, 0],
        [0.175, 0.24],
        [0.215, 0.5],
        [0.165, 0.78],
        [0.085, 1.02],
        [0.092, 1.15],
        [0.135, 1.3],
        [0.095, 1.41],
        [0, 1.44],
      ],
      20,
    );
    const pins = [
      [0, -0.68, 0.28],
      [-0.31, -0.68, -0.18],
      [0.31, -0.68, -0.18],
    ].map((p) => {
      const pg = G(r, p);
      A(pg, pGeo, P(C.w));
      A(pg, cy(0.115, 0.13, 0.06, 16), P(C.rd), [0, 0.94, 0]);
      A(pg, cy(0.095, 0.105, 0.055, 16), P(C.rd), [0, 1.05, 0]);
      return pg;
    });
    return (t, calm) => {
      const k = calm ? 0.22 : 1;
      pins.forEach((p, i) => {
        p.rotation.z = Math.sin(t * 3.8 + i * 2.1) * 0.14 * k;
        p.rotation.x = Math.cos(t * 3.1 + i * 1.6) * 0.09 * k;
      });
    };
  },

  // 13: diving board
  (r) => {
    const sv = ME(C.sv);
    A(r, cy(0.66, 0.7, 0.16, 20), P(C.tl), [0, -0.7, 0.06]);
    const rip = A(r, tr(0.24, 0.025, 8, 22), GL(C.w, 0.65, 0.4), [0, -0.61, 0.36], [H, 0, 0]);
    for (const s of [-1, 1]) {
      A(r, cy(0.038, 0.038, 0.98, 10), sv, [s * 0.26, -0.18, -0.34], [0.22, 0, 0]);
      A(r, cy(0.032, 0.032, 0.56, 10), sv, [s * 0.28, 0.48, -0.34]);
      A(r, tr(0.22, 0.032, 8, 14, PI), sv, [s * 0.28, 0.54, -0.12], [0, H, 0]);
      A(r, cy(0.032, 0.032, 0.3, 10), sv, [s * 0.28, 0.38, 0.1]);
    }
    for (const y of [-0.44, -0.18, 0.08]) A(r, bx(0.52, 0.05, 0.12), P(C.yl), [0, y, -0.38 - y * 0.22]);
    A(r, cy(0.14, 0.14, 0.58, 14), P(C.or), [0, 0.18, -0.02], [0, 0, H]);
    const bd = G(r, [0, 0.28, -0.44]);
    A(bd, bx(0.44, 0.07, 1.12), P(C.w), [0, 0, 0.56]);
    A(bd, bx(0.32, 0.08, 0.96), P(C.bl), [0, 0.005, 0.56]);
    A(bd, bx(0.45, 0.08, 0.14), P(C.rd), [0, 0.006, 1.05]);
    return (t, calm) => {
      const k = calm ? 0.22 : 1;
      bd.rotation.x = Math.sin(t * 5.2) * 0.11 * k;
      const u = (t * (calm ? 0.35 : 1.1)) % 1;
      rip.scale.setScalar(0.6 + u * 1.1);
    };
  },

  // 14: riding mower
  (r) => {
    const wh = [];
    for (const s of [-1, 1]) {
      const rw = A(r, cy(0.28, 0.28, 0.2, 16), P(C.dk), [s * 0.44, -0.48, -0.28], [0, 0, H]);
      A(rw, cy(0.15, 0.15, 0.22, 12), P(C.yl));
      const fw = A(r, cy(0.18, 0.18, 0.16, 14), P(C.dk), [s * 0.4, -0.58, 0.42], [0, 0, H]);
      A(fw, cy(0.09, 0.09, 0.18, 12), P(C.yl));
      wh.push(rw, fw);
    }
    A(r, cy(0.4, 0.42, 0.14, 16), P(C.yl), [0, -0.5, 0.06]);
    A(r, bx(0.24, 0.12, 0.22), P(C.dk), [0.46, -0.5, 0.06], [0, 0, -0.2]);
    A(r, bx(0.68, 0.2, 1.06), P(C.dk), [0, -0.34, 0.06]);
    A(r, bx(0.56, 0.42, 0.62), P(C.gn), [0, -0.02, 0.28]);
    A(r, bx(0.58, 0.08, 0.64), P(C.yl), [0, 0.16, 0.28]);
    A(r, bx(0.46, 0.26, 0.06), P(C.dk), [0, -0.04, 0.59]);
    for (const s of [-1, 1]) A(r, cy(0.065, 0.065, 0.05, 12), EM(C.yl, 1.8), [s * 0.16, 0.06, 0.6], [H, 0, 0]);
    A(r, cy(0.04, 0.04, 0.5, 10), ME(C.sv), [-0.34, 0.24, 0.22]);
    A(r, bx(0.52, 0.14, 0.44), P(C.dk), [0, 0.14, -0.26]);
    A(r, bx(0.52, 0.52, 0.14), P(C.dk), [0, 0.46, -0.44], [-0.14, 0, 0]);
    A(r, bx(0.44, 0.12, 0.16), P(C.yl), [0, 0.66, -0.46], [-0.14, 0, 0]);
    const st = G(r, [0, 0.28, 0.04], [-0.55, 0, 0]);
    A(st, cy(0.03, 0.03, 0.34, 8), P(C.dk), [0, -0.1, 0]);
    A(st, tr(0.15, 0.03, 8, 16), P(C.dk), [0, 0.1, 0], [H, 0, 0]);
    A(st, bx(0.28, 0.03, 0.04), P(C.yl), [0, 0.1, 0]);
    const gr = [0, 1, 2].map(() => A(r, bx(0.07, 0.04, 0.07), P(C.gn)));
    return (t, calm) => {
      const k = calm ? 0.22 : 1;
      wh.forEach((w) => {
        w.rotation.x = t * (calm ? 0.7 : 3.8);
      });
      st.rotation.y = Math.sin(t * 2.8) * 0.45 * k;
      gr.forEach((p, i) => {
        const u = (t * (calm ? 0.4 : 1.7) + i / 3) % 1;
        p.position.set(0.54 + u * 0.36, -0.48 + Math.sin(u * PI) * 0.2, 0.06 + (i - 1) * 0.08);
        p.rotation.set(t * 5, i, t * 4);
        p.scale.setScalar(1 - u * 0.5);
      });
    };
  },

  // 15: flight ticket
  (r) => {
    const tk = ex(
      'ft',
      [
        [-0.54, -0.74],
        [0.54, -0.74],
        [0.54, -0.28],
        [0.46, -0.24],
        [0.46, -0.16],
        [0.54, -0.12],
        [0.54, 0.74],
        [-0.54, 0.74],
        [-0.54, -0.12],
        [-0.46, -0.16],
        [-0.46, -0.24],
        [-0.54, -0.28],
      ],
      0.11,
      0.025,
    );
    A(r, tk, P(C.w));
    A(r, bx(1.06, 0.24, 0.17), P(C.bl), [0, 0.61, 0]);
    A(r, bx(1.06, 0.09, 0.175), P(C.or), [0, 0.42, 0]);
    for (let i = -3; i <= 3; i++) A(r, bx(0.08, 0.03, 0.175), P(C.sl), [i * 0.13, -0.2, 0]);
    for (let i = -5; i <= 5; i++) {
      A(r, bx(i % 2 ? 0.028 : 0.052, 0.28, 0.03), P(C.dk), [i * 0.082, -0.48, 0.085]);
    }
    const jet = G(r, [0, 0.08, 0.13], [0, 0, -0.58]);
    A(jet, cp(0.06, 0.44), P(C.tl));
    A(jet, bx(0.54, 0.13, 0.035), P(C.bl), [0, 0.02, 0]);
    A(jet, bx(0.24, 0.08, 0.03), P(C.or), [0, -0.2, 0]);
    A(jet, bx(0.035, 0.12, 0.12), P(C.rd), [0, -0.2, 0.05]);
    const vip = star(r, ME(C.gd), [0.34, 0.61, 0.12], 0.11);
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      jet.position.set(Math.sin(t * 2.5) * 0.05 * k, 0.08 + Math.cos(t * 2.5) * 0.05 * k, 0.14);
      jet.rotation.y = Math.sin(t * 3) * 0.24 * k;
      vip.rotation.z = t * (calm ? 0.4 : 1.5);
    };
  },

  // 16: trophy cup
  (r) => {
    A(r, cy(0.42, 0.48, 0.24, 16), P(C.dk), [0, -0.66, 0]);
    A(r, cy(0.32, 0.38, 0.14, 16), P(C.br), [0, -0.47, 0]);
    A(r, bx(0.36, 0.13, 0.05), ME(C.gd2), [0, -0.65, 0.44]);
    const cup = lt(
      'tc',
      [
        [0, 0],
        [0.26, 0],
        [0.22, 0.08],
        [0.09, 0.16],
        [0.12, 0.28],
        [0.08, 0.38],
        [0.24, 0.48],
        [0.38, 0.72],
        [0.44, 0.96],
        [0.4, 0.98],
        [0.35, 0.95],
        [0.26, 0.62],
        [0, 0.56],
      ],
      24,
    );
    A(r, cup, ME(C.gd), [0, -0.4, 0]);
    A(r, tr(0.24, 0.044, 8, 18, PI), ME(C.gd), [0.34, 0.24, 0], [0, 0, -H]);
    A(r, tr(0.24, 0.044, 8, 18, PI), ME(C.gd), [-0.34, 0.24, 0], [0, 0, H]);
    const st = star(r, EM(C.gd2, 1.8), [0, 0.68, 0], 0.15);
    const spk = [0, 1].map(() => star(r, EM(C.w, 1.9), [0, 0.56, 0], 0.075));
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      st.rotation.y = t * (calm ? 0.5 : 2.0);
      st.position.y = 0.68 + Math.sin(t * 3) * 0.05 * k;
      spk.forEach((s, i) => {
        const a = t * (calm ? 0.5 : 1.7) + i * PI;
        s.position.set(Math.cos(a) * 0.52, 0.54 + Math.sin(t * 4 + i) * 0.08 * k, Math.sin(a) * 0.52);
        s.rotation.z = t * 3;
      });
    };
  },

  // 17: anglerfish pet
  (r) => {
    A(r, sp(0.48, 20, 16), P(C.pr), [0, -0.16, -0.02], 0, [1, 0.92, 1.08]);
    A(r, sp(0.38, 14, 10), P(C.tl), [0, -0.34, 0.08], 0, [0.95, 0.65, 0.95]);
    A(r, sp(0.36, 14, 10), P(C.pr), [0, -0.44, 0.24], [0.22, 0, 0], [1.05, 0.42, 0.8]);
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.34;
      A(
        r,
        cn(0.048, 0.16, 8),
        P(C.w),
        [Math.sin(a) * 0.34, -0.28, 0.28 + Math.cos(a) * 0.24],
        [0.15, 0, -a * 0.4],
      );
    }
    for (const s of [-1, 1]) {
      A(r, sp(0.145, 14, 12), P(C.w), [s * 0.22, 0.02, 0.42]);
      A(r, sp(0.085, 12, 10), P(C.dk), [s * 0.23, 0.02, 0.52]);
      A(r, sp(0.032, 8, 8), EM(C.w, 1.5), [s * 0.26, 0.06, 0.58]);
      A(r, sp(0.075, 10, 8), P(C.pk), [s * 0.33, -0.14, 0.38], 0, [1, 0.65, 0.5]);
    }
    A(r, cn(0.12, 0.24, 6), GL(C.tl, 0.65, 0.4), [0, -0.64, -0.06], [PI, 0, 0]);
    const fins = [-1, 1].map((s) => {
      const f = G(r, [s * 0.46, -0.22, 0.02]);
      A(f, sp(0.18, 10, 8), GL(C.tl, 0.68, 0.45), [s * 0.12, 0, 0], [0, 0, s * 0.3], [1.1, 0.7, 0.3]);
      return f;
    });
    const tail = G(r, [0, -0.16, -0.52]);
    A(
      tail,
      ex(
        'at',
        [
          [0, 0],
          [0.34, 0.28],
          [0.24, 0],
          [0.34, -0.28],
        ],
        0.06,
        0.015,
      ),
      GL(C.tl, 0.7, 0.45),
      [0, 0, -0.16],
      [0, H, 0],
    );
    const rod = G(r, [0, 0.24, 0.16]);
    A(
      rod,
      tb(
        'ar',
        [
          [0, 0, 0],
          [0, 0.38, 0.06],
          [0, 0.5, 0.28],
          [0, 0.32, 0.42],
        ],
        0.028,
        16,
        8,
      ),
      P(C.dk),
    );
    A(rod, sp(0.11, 14, 12), EM(C.yl, 2.2), [0, 0.26, 0.42]);
    const halo = A(rod, sp(0.18, 12, 10), GL(C.tl, 0.35, 0.9), [0, 0.26, 0.42]);
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      tail.rotation.y = Math.sin(t * 5.2) * 0.38 * k;
      fins[0].rotation.z = Math.sin(t * 6) * 0.28 * k;
      fins[1].rotation.z = -Math.sin(t * 6) * 0.28 * k;
      rod.rotation.x = Math.sin(t * 3.4) * 0.14 * k;
      halo.scale.setScalar(1 + Math.sin(t * 5) * 0.16 * k);
    };
  },

  // 18: sleeping pillow
  (r) => {
    const pb = G(r, [0, -0.16, 0]);
    A(pb, sp(0.6, 20, 16), MT(C.per), 0, 0, [1.02, 0.95, 0.44]);
    A(pb, tr(0.56, 0.042, 8, 28), P(C.bl), 0, 0, [1.02, 0.95, 0.62]);
    for (const x of [-0.48, 0.48])
      for (const y of [-0.46, 0.46]) A(pb, sp(0.16, 10, 8), MT(C.per), [x, y, 0], 0, [1, 1, 0.55]);
    for (const s of [-1, 1]) {
      A(pb, tr(0.1, 0.022, 6, 12, PI), P(C.dk), [s * 0.2, 0.04, 0.26], [0, 0, PI]);
      A(pb, sp(0.075, 10, 8), P(C.pk), [s * 0.3, -0.08, 0.25], 0, [1, 0.65, 0.4]);
    }
    A(pb, tr(0.07, 0.02, 6, 12, PI), P(C.dk), [0, -0.12, 0.26], [0, 0, PI]);
    const cap = G(pb, [-0.28, 0.48, 0], [0, 0, 0.42]);
    A(cap, cn(0.24, 0.46, 14), P(C.bl), [0, 0.18, 0]);
    A(cap, tr(0.23, 0.055, 8, 16), P(C.yl), [0, -0.02, 0], [H, 0, 0]);
    A(cap, sp(0.095, 10, 8), P(C.w), [0, 0.42, 0]);
    const zs = [0, 1, 2].map((i) => {
      const z = G(r);
      const m = EM(C.yl, 1.7);
      A(z, bx(0.18, 0.045, 0.045), m, [0, 0.08, 0]);
      A(z, bx(0.22, 0.045, 0.045), m, [0, 0, 0], [0, 0, 0.78]);
      A(z, bx(0.18, 0.045, 0.045), m, [0, -0.08, 0]);
      return z;
    });
    return (t, calm) => {
      const k = calm ? 0.25 : 1,
        br = 1 + Math.sin(t * 2.2) * 0.055 * k;
      pb.scale.set(br, 2 - br, br);
      zs.forEach((z, i) => {
        const u = (t * (calm ? 0.22 : 0.6) + i / 3) % 1;
        z.position.set(0.22 + u * 0.32 + Math.sin(u * 5) * 0.05, 0.26 + u * 0.56, 0.14);
        z.rotation.z = Math.sin(u * TAU) * 0.18;
        z.scale.setScalar((0.55 + u * 0.65) * (1 - u * 0.3));
      });
    };
  },

  // 19: first aid kit
  (r) => {
    A(r, bx(1.18, 0.96, 0.46), P(C.w), [0, -0.24, 0]);
    for (const x of [-0.56, 0.56]) for (const y of [-0.68, 0.2]) A(r, bx(0.14, 0.16, 0.5), P(C.rd), [x, y, 0]);
    for (const x of [-0.34, 0.34]) A(r, bx(0.14, 0.1, 0.1), ME(C.sv), [x, 0.27, 0.18]);
    for (const s of [-1, 1]) A(r, bx(0.1, 0.22, 0.1), P(C.rd), [s * 0.24, 0.34, 0]);
    A(r, cp(0.058, 0.44), P(C.rd), [0, 0.45, 0], [0, 0, H]);
    for (const s of [-1, 1]) {
      A(r, cy(0.35, 0.35, 0.04, 24), P(C.sv), [0, -0.24, s * 0.235], [H, 0, 0]);
      A(r, cy(0.31, 0.31, 0.05, 24), P(C.w), [0, -0.24, s * 0.24], [H, 0, 0]);
    }
    const cr = G(r, [0, -0.24, 0.275]);
    A(cr, bx(0.4, 0.14, 0.05), P(C.rd));
    A(cr, bx(0.14, 0.4, 0.05), P(C.rd));
    A(r, bx(0.4, 0.14, 0.05), P(C.rd), [0, -0.24, -0.275]);
    A(r, bx(0.14, 0.4, 0.05), P(C.rd), [0, -0.24, -0.275]);
    const hl = G(r, [0, 0.68, 0]);
    A(hl, bx(0.24, 0.08, 0.08), EM(C.gn, 1.8));
    A(hl, bx(0.08, 0.24, 0.08), EM(C.gn, 1.8));
    A(hl, tr(0.19, 0.02, 8, 20), GL(C.gn, 0.45, 1.1));
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      hl.rotation.y = t * (calm ? 0.5 : 2.1);
      hl.position.y = 0.68 + Math.sin(t * 3.2) * 0.045 * k;
      cr.scale.setScalar(1 + Math.max(0, Math.sin(t * 4.2)) * 0.1 * k);
    };
  },

  // 20: traffic cone
  (r) => {
    A(r, bx(1.08, 0.16, 1.08), P(C.dk), [0, -0.7, 0]);
    for (const x of [-0.46, 0.46])
      for (const z of [-0.46, 0.46]) A(r, bx(0.18, 0.12, 0.18), P(C.or), [x, -0.71, z]);
    const cnG = G(r, [0, -0.62, 0]);
    A(cnG, cy(0.14, 0.44, 1.24, 20), P(C.or), [0, 0.62, 0]);
    A(cnG, cy(0.21, 0.26, 0.2, 20), P(C.w), [0, 0.88, 0]);
    A(cnG, cy(0.295, 0.345, 0.2, 20), P(C.w), [0, 0.52, 0]);
    A(cnG, tr(0.14, 0.03, 8, 18), P(C.dk), [0, 1.23, 0], [H, 0, 0]);
    const rf = A(cnG, bx(0.13, 0.12, 0.035), EM(C.yl, 2.3), [0, 1.32, 0]);
    A(cnG, cy(0.105, 0.125, 0.15, 16), GL(C.or, 0.48, 0.8), [0, 1.31, 0]);
    A(cnG, sp(0.105, 12, 10), GL(C.or, 0.48, 0.8), [0, 1.38, 0]);
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      rf.rotation.y = t * (calm ? 1.5 : 8.0);
      cnG.rotation.z = Math.sin(t * 2.6) * 0.075 * k;
    };
  },

  // 21: spiky bomb with burning fuse
  (r) => {
    const bd = G(r, [0, -0.22, 0]);
    A(bd, sp(0.52, 20, 16), mat(C.dk, 0.22, 0.45));
    A(bd, tr(0.52, 0.038, 8, 24), ME(C.sl), 0, [H, 0, 0]);
    A(bd, bx(0.18, 0.18, 0.04), P(C.yl), [0, 0, 0.52], [0, 0, PI / 4]);
    A(bd, bx(0.05, 0.12, 0.05), P(C.rd), [0, 0, 0.53]);
    const dirs = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, -1],
      [0.7, 0.6, 0.4],
      [-0.7, 0.6, 0.4],
      [0.7, -0.6, 0.4],
      [-0.7, -0.6, 0.4],
      [0.7, 0.5, -0.5],
      [-0.7, 0.5, -0.5],
      [0, -0.9, -0.3],
    ];
    const up = new T.Vector3(0, 1, 0);
    for (const d of dirs) {
      const v = new T.Vector3(d[0], d[1], d[2]).normalize();
      const q = new T.Quaternion().setFromUnitVectors(up, v);
      const sk = G(bd, [v.x * 0.58, v.y * 0.58, v.z * 0.58]);
      sk.quaternion.copy(q);
      A(sk, cn(0.1, 0.24, 10), ME(C.sv));
      A(sk, cn(0.048, 0.11, 10), P(C.rd), [0, 0.08, 0]);
    }
    A(r, cy(0.15, 0.19, 0.14, 14), ME(C.gd), [0, 0.32, 0]);
    A(
      r,
      tb(
        'bf',
        [
          [0, 0.38, 0],
          [0.04, 0.56, 0.06],
          [0.14, 0.68, 0.18],
          [0.18, 0.72, 0.3],
        ],
        0.036,
        16,
        8,
      ),
      MT(C.tn),
    );
    const fk = G(r, [0.18, 0.72, 0.3]);
    A(fk, sp(0.095, 10, 8), EM(C.yl, 2.3));
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      A(
        fk,
        cn(0.045, 0.17, 6),
        EM(i % 2 ? C.rd : C.or, 2.1),
        [Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0],
        [0, 0, a - H],
      );
    }
    const pts = [0, 1, 2].map(() => A(fk, sp(0.035, 6, 6), EM(C.yl, 2.2)));
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      fk.rotation.z = t * (calm ? 1.4 : 7.5);
      fk.scale.setScalar(0.85 + Math.sin(t * 16) * 0.24 * k);
      bd.scale.setScalar(1 + Math.sin(t * 6.5) * 0.04 * k);
      pts.forEach((p, i) => {
        const u = (t * (calm ? 0.6 : 2.5) + i / 3) % 1,
          a = i * 2.1 + u * 2;
        p.position.set(Math.cos(a) * u * 0.24, Math.sin(a) * u * 0.24, u * 0.12);
        p.scale.setScalar(1 - u * 0.7);
      });
    };
  },

  // 22: megaphone
  (r) => {
    const mg = G(r);
    const horn = lt(
      'mh',
      [
        [0.13, -0.44],
        [0.22, -0.14],
        [0.34, 0.2],
        [0.49, 0.5],
        [0.44, 0.5],
        [0.3, 0.18],
        [0.11, -0.34],
        [0, -0.34],
      ],
      24,
    );
    A(mg, horn, P(C.rd), [0, 0.24, 0], [H, 0, 0]);
    A(mg, cy(0.33, 0.23, 0.24, 24), P(C.w), [0, 0.24, 0.03], [H, 0, 0]);
    A(mg, tr(0.48, 0.048, 10, 24), P(C.dk), [0, 0.24, 0.5]);
    A(mg, sp(0.14, 14, 10), ME(C.sv), [0, 0.24, 0.18], 0, [1, 1, 1.3]);
    A(mg, cy(0.15, 0.14, 0.2, 16), P(C.w), [0, 0.24, -0.5], [H, 0, 0]);
    A(mg, cy(0.07, 0.07, 0.06, 12), P(C.yl), [0, 0.24, -0.61], [H, 0, 0]);
    A(mg, cp(0.085, 0.56), P(C.dk), [0, -0.4, -0.26], [0.24, 0, 0]);
    A(mg, bx(0.09, 0.18, 0.12), P(C.yl), [0, -0.24, -0.12], [0.24, 0, 0]);
    const wv = [0, 1, 2].map((i) => A(r, tr(0.28, 0.032, 8, 24), EM(i % 2 ? C.yl : C.tl, 1.7), [0, 0.24, 0.62]));
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      mg.position.z = -Math.abs(Math.sin(t * 4.5)) * 0.05 * k;
      wv.forEach((w, i) => {
        const u = (t * (calm ? 0.35 : 1.35) + i / 3) % 1;
        w.position.z = 0.54 + u * 0.56;
        w.scale.setScalar(0.55 + u * 1.1);
      });
    };
  },

  // 23: golden key
  (r) => {
    const gd = ME(C.gd),
      gd2 = ME(C.gd2);
    A(r, tr(0.28, 0.065, 10, 24), gd, [0, 0.44, 0]);
    for (const s of [-1, 1]) A(r, tr(0.14, 0.045, 8, 18), gd, [s * 0.26, 0.44, 0]);
    A(r, sp(0.09, 10, 8), gd2, [0, 0.74, 0]);
    const gem = A(r, oc(0.14), EM(C.tl, 1.6), [0, 0.44, 0], 0, [0.9, 1.1, 0.7]);
    A(r, cy(0.075, 0.075, 0.94, 16), gd, [0, -0.22, 0]);
    A(r, sp(0.095, 12, 10), gd2, [0, -0.7, 0]);
    A(r, tr(0.11, 0.035, 8, 16), gd2, [0, 0.14, 0], [H, 0, 0]);
    A(r, tr(0.095, 0.03, 8, 16), gd2, [0, -0.18, 0], [H, 0, 0]);
    A(r, bx(0.36, 0.11, 0.09), gd, [0.22, -0.34, 0]);
    A(r, bx(0.28, 0.1, 0.09), gd, [0.18, -0.49, 0]);
    A(r, bx(0.4, 0.11, 0.09), gd, [0.24, -0.64, 0]);
    A(r, bx(0.09, 0.36, 0.095), gd2, [0.35, -0.49, 0]);
    const gl = [
      [-0.36, 0.62, 0.16],
      [0.42, 0.56, -0.1],
      [0.46, -0.46, 0.16],
      [-0.22, -0.34, 0.18],
    ].map((p) => star(r, EM(C.gd2, 2.0), p, 0.085));
    return (t, calm) => {
      const k = calm ? 0.25 : 1;
      gem.rotation.y = t * (calm ? 0.5 : 2.2);
      gl.forEach((s, i) => {
        s.rotation.z = t * (calm ? 0.6 : 2.6) + i;
        s.scale.setScalar(0.55 + Math.max(0, Math.sin(t * 4.5 + i * 1.6)) * 0.65 * k);
      });
    };
  },
];

export function prize(i) {
  const root = new T.Group();
  const idx = (((Math.floor(i) || 0) % B.length) + B.length) % B.length;
  const fn = B[idx](root);
  return {
    root,
    tick(t, calm) {
      fn(+t || 0, !!calm);
    },
  };
}
