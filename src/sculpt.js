import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';

export function sculpt(i) {
  const idx = (((i | 0) % 9) + 9) % 9;
  const root = new T.Group();
  const body = new T.Group();
  root.add(body);
  const sin = Math.sin,
    cos = Math.cos,
    PI = Math.PI;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));

  const M = (color, roughness = 0.56, metalness = 0.08, emissive = 0, emissiveIntensity = 0, opacity = 1) => {
    const o = { color, roughness, metalness };
    if (emissive) {
      o.emissive = emissive;
      o.emissiveIntensity = emissiveIntensity;
    }
    if (opacity < 1) {
      o.transparent = true;
      o.opacity = opacity;
    }
    return new T.MeshStandardMaterial(o);
  };
  const G = (p, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    if (p) p.add(g);
    return g;
  };
  const add = (p, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    p.add(m);
    return m;
  };
  const bx = (w, h, d) => new T.BoxGeometry(w, h, d);
  const sp = (r, w = 14, h = 10) => new T.SphereGeometry(r, w, h);
  const cy = (rt, rb, h, s = 12) => new T.CylinderGeometry(rt, rb, h, s);
  const cp = (r, l, c = 6, s = 10) => new T.CapsuleGeometry(r, l, c, s);
  const cn = (r, h, s = 12) => new T.ConeGeometry(r, h, s);
  const tr = (r, t, rs = 8, ts = 18, a = PI * 2) => new T.TorusGeometry(r, t, rs, ts, a);

  const mWht = M(0xf4f6f8, 0.45, 0.04);
  const mBlk = M(0x16181e, 0.45, 0.12);
  const mEyeG = M(0xffffff, 0.1, 0, 0xffffff, 0.9);
  const mMth = M(0x3b0b12, 0.85, 0);
  const mTng = M(0xd94b5a, 0.65, 0);
  const mGld = M(0xf2be38, 0.24, 0.84);
  const mChr = M(0xd6dde6, 0.2, 0.88);

  const makeFace = (hg, o = {}) => {
    const fz = o.fz || 0.175;
    const ey = o.ey || 0.03;
    const ex = o.ex || 0.068;
    const er = o.er || 0.032;
    const irisM = o.iris || M(0x224477, 0.25, 0.1);
    const browM = o.brow || mBlk;
    const toothM = o.tooth || mWht;
    const skinM = o.skin || M(0xe8b996, 0.62, 0.02);
    const scM = o.sclera || mWht;

    for (const s of [-1, 1]) {
      const rScale = o.asym && s > 0 ? 1.22 : 1;
      add(
        hg,
        sp(er * 1.15 * rScale, 10, 8),
        o.socket || M(0x281c1a, 0.8, 0),
        s * ex,
        ey,
        fz - 0.012,
        0,
        0,
        0,
        1.12,
        0.92,
        0.5,
      );
      add(hg, sp(er * rScale, 10, 8), scM, s * ex, ey, fz + 0.002, 0, 0, 0, 1, 0.86, 0.65);
      add(hg, sp(er * 0.56 * rScale, 10, 8), irisM, s * ex, ey, fz + er * 0.52, 0, 0, 0, 1, 1, 0.42);
      if (!o.noPupil) add(hg, sp(er * 0.28 * rScale, 8, 6), mBlk, s * ex, ey, fz + er * 0.68, 0, 0, 0, 1, 1, 0.35);
      add(hg, sp(er * 0.14 * rScale, 6, 6), mEyeG, s * ex + 0.009, ey + 0.01, fz + er * 0.74);
    }

    const browL = G(hg, ex, ey + er + 0.028, fz + 0.018);
    const browR = G(hg, -ex, ey + er + 0.028, fz + 0.018);
    const bw = o.browW || 0.095,
      bh = o.browH || 0.024;
    add(browL, bx(bw, bh, 0.032), browM, 0, 0, 0, 0, -0.15, o.browTilt || -0.22);
    add(browR, bx(bw, bh, 0.032), browM, 0, 0, 0, 0, 0.15, -(o.browTilt || -0.22));

    if (!o.noNose) {
      add(hg, cn(o.noseR || 0.026, o.noseH || 0.072, 8), o.noseM || skinM, 0, ey - 0.045, fz + 0.025, 0.22, 0, 0);
      add(
        hg,
        sp(o.noseR ? o.noseR * 0.85 : 0.022, 8, 6),
        o.noseM || skinM,
        0,
        ey - 0.072,
        fz + 0.036,
        0,
        0,
        0,
        1.2,
        0.8,
        0.9,
      );
      for (const s of [-1, 1]) add(hg, sp(0.009, 6, 6), mBlk, s * 0.015, ey - 0.08, fz + 0.028);
    }
    if (!o.noEars) {
      for (const s of [-1, 1]) {
        add(hg, sp(0.038, 8, 8), skinM, s * (o.earX || 0.195), ey - 0.02, -0.01, 0, 0, s * 0.14, 0.45, 1.25, 0.85);
      }
    }

    const my = o.my || -0.078;
    add(hg, bx(o.mw || 0.135, 0.052, 0.045), o.mouthIn || mMth, 0, my, fz - 0.018);
    const tc = o.teeth || 5;
    const tw = (o.mw || 0.125) / tc;
    for (let k = 0; k < tc; k++) {
      const tx = (k - (tc - 1) / 2) * tw;
      const tm = o.goldTooth === k ? mGld : toothM;
      if (o.fangs && (k === 0 || k === tc - 1)) {
        add(hg, cn(tw * 0.44, 0.034, 6), tm, tx, my + 0.014, fz + 0.006, PI, 0, 0);
      } else {
        add(hg, bx(tw * 0.82, 0.024, 0.018), tm, tx, my + 0.016, fz + 0.006);
      }
    }

    const jaw = G(hg, 0, my - 0.012, 0.02);
    const jz = fz - 0.02;
    add(jaw, bx(o.jw || 0.19, 0.078, 0.16), o.jawM || skinM, 0, -0.042, jz - 0.072);
    add(jaw, sp(0.056, 10, 8), o.jawM || skinM, 0, -0.06, jz - 0.005, 0, 0, 0, 1.35, 0.72, 0.8);
    add(jaw, bx((o.mw || 0.12) * 0.72, 0.016, 0.042), mTng, 0, -0.012, jz - 0.025);
    for (let k = 0; k < tc; k++) {
      const tx = (k - (tc - 1) / 2) * tw * 0.94;
      if (o.fangs && (k === 0 || k === tc - 1)) {
        add(jaw, cn(tw * 0.38, 0.028, 6), toothM, tx, -0.004, jz - 0.014);
      } else {
        add(jaw, bx(tw * 0.78, 0.02, 0.016), toothM, tx, -0.004, jz - 0.015);
      }
    }
    return { jaw, browL, browR };
  };

  const makeHand = (p, s, mat, o = {}) => {
    const sc = o.scale || 1;
    const h = G(p, 0, o.y || 0, 0);
    add(h, bx(0.088 * sc, 0.092 * sc, 0.046 * sc), mat, 0, -0.042 * sc, 0);
    const fLen = (o.claw ? 0.095 : 0.062) * sc;
    const fRad = (o.claw ? 0.011 : 0.014) * sc;
    const curl = o.fist ? -1.15 : o.open ? -0.12 : -0.58;
    for (let k = 0; k < 4; k++) {
      const fx = (-0.032 + k * 0.0215) * sc * s;
      const fl = fLen * (k === 1 || k === 2 ? 1.08 : 0.92);
      const fg = G(h, fx, -0.084 * sc, 0.006 * sc);
      fg.rotation.x = curl;
      add(fg, cp(fRad, fl * 0.55, 4, 6), mat, 0, -fl * 0.45, 0);
      if (o.claw)
        add(fg, cn(fRad * 0.9, 0.036 * sc, 6), o.clawM || mat, 0, -fl * 0.92, 0.012 * sc, PI + 0.45, 0, 0);
      if (o.ring && k === 3) add(fg, tr(fRad * 1.22, 0.005 * sc, 6, 10), mGld, 0, -fl * 0.3, 0, PI / 2, 0, 0);
    }
    const th = G(h, -s * 0.048 * sc, -0.035 * sc, 0.018 * sc);
    th.rotation.set(-0.45, s * 0.4, -s * 0.55);
    add(th, cp(fRad * 1.12, 0.038 * sc, 4, 6), mat, 0, -0.028 * sc, 0);
    return h;
  };

  const makeShoe = (p, main, sole, acc, style = 0) => {
    const f = G(p, 0, 0, 0);
    add(f, bx(0.135, 0.034, 0.27), sole, 0, -0.083, 0.06);
    if (style === 2) {
      add(f, sp(0.085, 10, 8), main, 0, -0.044, 0.065, 0, 0, 0, 0.88, 0.62, 1.55);
      add(f, sp(0.042, 8, 8), acc, 0, -0.01, 0.145);
      return f;
    }
    add(f, bx(0.126, 0.072, 0.22), main, 0, -0.036, 0.042);
    add(f, sp(0.064, 10, 8), style === 1 ? acc : main, 0, -0.046, 0.145, 0, 0, 0, 1.0, 0.66, 1.15);
    if (style === 0 || style === 4) {
      add(f, bx(0.138, 0.018, 0.274), acc, 0, -0.068, 0.06);
      add(f, bx(0.072, 0.042, 0.026), acc, 0, 0.008, 0.065, -0.35, 0, 0);
      for (let k = 0; k < 3; k++) add(f, bx(0.082, 0.01, 0.012), acc, 0, -0.008 - k * 0.012, 0.085 + k * 0.026);
    } else if (style === 1) {
      add(f, bx(0.128, 0.026, 0.095), main, 0, -0.086, -0.03);
      add(f, bx(0.118, 0.038, 0.09), acc, 0, -0.024, 0.035);
    } else if (style === 3) {
      add(f, bx(0.075, 0.018, 0.022), acc, 0, -0.002, 0.105);
    }
    return f;
  };

  const makeBiped = (c) => {
    const hipY = c.hipY || 0.9;
    const ul = c.ul || 0.43,
      ll = c.ll || 0.37;
    const hipX = c.hipX || 0.165;
    const shX = c.shX || 0.46,
      shY = c.shY || 0.54;
    const aU = c.aU || 0.33,
      aL = c.aL || 0.3;

    const hips = G(body, 0, hipY, 0);
    const torso = G(hips, 0, 0.04, 0);
    const neck = G(torso, 0, shY + 0.08, 0);
    const headG = G(neck, 0, c.headOff || 0.17, 0);
    const head = new T.Object3D();
    head.position.set(0, 0, 0.08);
    headG.add(head);

    const legs = {};
    for (const [k, s] of [
      ['R', -1],
      ['L', 1],
    ]) {
      const u = G(hips, s * hipX, 0, 0);
      add(u, cp(c.thR || 0.092, ul - 0.12, 6, 10), c.legU, 0, -ul * 0.5, 0);
      const l = G(u, 0, -ul, 0);
      add(l, sp((c.shR || 0.078) * 1.05, 8, 8), c.kneeM || c.legL, 0, 0, 0.01);
      add(l, cp(c.shR || 0.074, ll - 0.1, 6, 10), c.legL, 0, -ll * 0.5, 0);
      const f = G(l, 0, -ll, 0);
      makeShoe(f, c.shoeM, c.soleM || mWht, c.shoeA || mBlk, c.shoeS || 0);
      legs[k] = { u, l, f };
    }

    const arms = {};
    for (const [k, s] of [
      ['R', -1],
      ['L', 1],
    ]) {
      const u = G(torso, s * shX, shY, 0);
      add(u, sp(c.shR_arm || 0.098, 10, 8), c.shM || c.armU, 0, 0, 0);
      add(u, cp(c.aUR || 0.072, aU - 0.09, 6, 10), c.armU, 0, -aU * 0.5, 0);
      const l = G(u, 0, -aU, 0);
      add(l, sp((c.aLR || 0.062) * 1.04, 8, 8), c.armL, 0, 0, 0);
      add(l, cp(c.aLR || 0.058, aL - 0.08, 6, 10), c.armL, 0, -aL * 0.5, 0);
      const h = G(l, 0, -aL, 0);
      if (!c.noHands) makeHand(h, s, c.handM, c.handO || {});
      arms[k] = { u, l, h };
    }
    return { hips, torso, neck, headG, head, legs, arms };
  };

  let head = new T.Object3D();
  let animate = () => {};

  if (idx === 0) {
    // 0: THE FINAL REFEREE
    const skin = M(0xe6b48e, 0.62, 0.02);
    const pants = M(0x181b22, 0.72, 0.04);
    const ylw = M(0xf6cf24, 0.48, 0.06, 0x332500, 0.15);
    const r = makeBiped({
      hipY: 0.9,
      shX: 0.47,
      shY: 0.52,
      legU: pants,
      legL: pants,
      armU: mWht,
      armL: skin,
      handM: skin,
      shoeM: mBlk,
      soleM: mWht,
      shoeA: mWht,
      shoeS: 0,
      shM: mBlk,
      handO: { open: 1 },
    });
    head = r.head;
    add(r.hips, bx(0.46, 0.18, 0.28), pants, 0, 0.04, 0);
    add(r.hips, bx(0.48, 0.055, 0.3), mBlk, 0, 0.12, 0);
    add(r.hips, bx(0.09, 0.065, 0.03), mGld, 0, 0.12, 0.155);
    add(r.torso, bx(0.56, 0.54, 0.31), mWht, 0, 0.31, 0);
    add(r.torso, bx(0.76, 0.17, 0.32), mWht, 0, 0.53, 0);
    for (let k = -3; k <= 3; k++) {
      if (k % 2 === 0) {
        add(r.torso, bx(0.055, 0.55, 0.326), mBlk, k * 0.075, 0.31, 0);
      }
    }
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        add(r.arms[s < 0 ? 'R' : 'L'].u, cy(0.076, 0.076, 0.042, 10), mBlk, 0, -0.07 - k * 0.085, 0);
      }
      add(r.arms[s < 0 ? 'R' : 'L'].u, cy(0.078, 0.078, 0.032, 10), mBlk, 0, -0.29, 0);
    }
    add(r.torso, bx(0.22, 0.12, 0.33), mBlk, 0, 0.57, 0.01);
    add(r.neck, cy(0.082, 0.095, 0.14, 10), skin, 0, 0.02, 0);

    add(r.headG, sp(0.188, 14, 12), skin, 0, 0.02, 0, 0, 0, 0, 0.96, 1.05, 0.98);
    add(r.headG, bx(0.26, 0.08, 0.18), mBlk, 0, 0.06, -0.06);
    const f0 = makeFace(r.headG, {
      skin,
      brow: mBlk,
      iris: M(0x3a2a1e, 0.3),
      browH: 0.03,
      browTilt: -0.32,
      teeth: 6,
    });
    add(r.headG, sp(0.205, 14, 10), mBlk, 0, 0.13, -0.01, 0, 0, 0, 1.02, 0.72, 1.05);
    add(r.headG, cy(0.19, 0.21, 0.06, 14), mBlk, 0, 0.11, 0);
    add(r.headG, bx(0.26, 0.022, 0.19), mBlk, 0, 0.105, 0.18, 0.14, 0, 0);
    for (let k = -2; k <= 2; k++)
      add(r.headG, bx(0.018, 0.13, 0.022), mWht, k * 0.065, 0.18, 0.145 - Math.abs(k) * 0.03, -0.45, 0, 0);
    add(r.headG, sp(0.034, 8, 8), mGld, 0, 0.175, 0.185, 0, 0, 0, 1, 1, 0.4);

    // Gold whistle on lanyard
    const whG = G(r.torso, 0, 0.54, 0.17);
    add(whG, tr(0.09, 0.008, 6, 14, PI), mBlk, 0, -0.05, -0.01, 0, 0, PI);
    const whTip = G(whG, 0, -0.15, 0.02);
    add(whTip, cy(0.044, 0.044, 0.048, 12), mGld, 0, 0, 0, 0, 0, PI / 2);
    add(whTip, bx(0.042, 0.036, 0.088), mGld, 0, 0.014, 0.048);
    add(whTip, bx(0.024, 0.014, 0.032), mBlk, 0, 0.032, 0.035);
    add(whTip, tr(0.022, 0.006, 6, 10), mGld, 0, 0.046, -0.01);

    // Yellow penalty flag in right hand
    const flagG = G(r.arms.R.h, 0, -0.07, 0.04);
    add(flagG, sp(0.052, 10, 8), ylw, 0, -0.04, 0);
    add(flagG, cy(0.022, 0.026, 0.04, 8), mBlk, 0, 0.01, 0);
    const fl1 = G(flagG, 0, -0.07, 0);
    add(fl1, bx(0.14, 0.19, 0.018), ylw, 0, -0.095, 0);
    const fl2 = G(fl1, 0, -0.18, 0);
    add(fl2, bx(0.16, 0.17, 0.016), ylw, 0, -0.085, 0);

    animate = (t = 0, speed = 0, attack = 0, phase = 1) => {
      const spv = cl(speed, 0, 9),
        w = spv / 9,
        run = cl(spv * 0.45, 0, 1);
      const a = cl(attack, 0, 1),
        ph = cl(Math.round(phase), 1, 3),
        rg = (ph - 1) * 0.5;
      const cyc = t * (5.2 + w * 4.8);
      const st = sin(cyc) * run,
        ct = cos(cyc) * run;
      r.hips.position.y = 0.9 + Math.abs(sin(cyc)) * 0.055 * run + sin(t * (2.8 + rg * 2)) * 0.018;
      r.hips.position.z = a * 0.14;
      r.torso.rotation.x = 0.06 + run * 0.14 + a * 0.24;
      r.torso.rotation.y = st * 0.18 + a * 0.35;
      r.legs.L.u.rotation.x = -st * 0.65 - a * 0.15;
      r.legs.R.u.rotation.x = st * 0.65 + a * 0.25;
      r.legs.L.l.rotation.x = cl(st * 0.75 + 0.12, 0.05, 1.15);
      r.legs.R.l.rotation.x = cl(-st * 0.75 + 0.12, 0.05, 1.15);
      r.arms.R.u.rotation.set(-0.35 - st * 0.55 - a * 1.95, 0, -0.18 - a * 0.3);
      r.arms.R.l.rotation.x = -0.65 - a * 0.55;
      r.arms.L.u.rotation.set(-0.2 + st * 0.55 - a * 2.15, 0, 0.18 + a * 0.45);
      r.arms.L.l.rotation.x = -0.55 - a * 0.15;
      r.headG.rotation.y = sin(t * 1.7) * 0.24 * (1 - a);
      r.headG.rotation.x = -a * 0.22 + sin(t * 14) * a * 0.06;
      f0.jaw.rotation.x = 0.08 + Math.abs(sin(t * 6)) * 0.12 + a * 0.55 + rg * 0.12;
      f0.browL.rotation.z = -0.25 - a * 0.3 - rg * 0.15;
      f0.browR.rotation.z = 0.25 + a * 0.3 + rg * 0.15;
      whG.position.y = 0.54 + a * 0.18;
      whG.position.z = 0.17 + a * 0.08;
      whG.rotation.x = -a * 0.9 + sin(t * 24) * (0.05 + a * 0.22);
      flagG.rotation.x = 0.35 + a * 1.1;
      fl1.rotation.x = 0.2 + sin(t * 9 + w * 4) * (0.2 + run * 0.35) + a * 0.8;
      fl2.rotation.x = sin(t * 11 - 0.7) * (0.3 + run * 0.4 + a * 0.6);
    };
  } else if (idx === 1) {
    // 1: GRANDMA RUTHLESS ON RED SCOOTER
    const red = M(0xd61f2c, 0.28, 0.45);
    const dkRed = M(0x881018, 0.42, 0.25);
    const tire = M(0x1b1d22, 0.85, 0.05);
    const skin = M(0xf0c7ac, 0.68, 0.02);
    const hair = M(0xeaeef2, 0.58, 0.05);
    const pink = M(0xff4fa8, 0.3, 0.15);
    const lens = M(0xff80c8, 0.15, 0.2, 0xff4fa8, 0.25, 0.62);
    const dress = M(0x2d8d8c, 0.72, 0.02);
    const flY = M(0xffd84d, 0.5),
      flP = M(0xff72b6, 0.5),
      flL = M(0xc78cff, 0.5);
    const slip = M(0xff94c4, 0.88, 0);

    const scoot = G(body, 0, 0, 0);
    // Scooter chassis & wheels (bottom at y=0: r=0.14, center y=0.14)
    add(scoot, bx(0.56, 0.11, 0.98), red, 0, 0.21, 0.04);
    add(scoot, bx(0.52, 0.03, 0.62), mBlk, 0, 0.275, 0.14);
    add(scoot, bx(0.58, 0.28, 0.36), red, 0, 0.36, -0.3);
    add(scoot, bx(0.48, 0.16, 0.22), dkRed, 0, 0.28, 0.46);
    add(scoot, cy(0.028, 0.028, 0.62, 10), mChr, 0, 0.21, 0.58, 0, 0, PI / 2);
    // Headlights & taillights
    const hlM = M(0xfff4b0, 0.2, 0.1, 0xffe46b, 1.3);
    const tlM = M(0xff2233, 0.25, 0.1, 0xff1122, 0.9);
    for (const s of [-1, 1]) {
      add(scoot, sp(0.052, 8, 8), hlM, s * 0.17, 0.44, 0.55, 0, 0, 0, 1, 1, 0.55);
      add(scoot, bx(0.09, 0.05, 0.04), tlM, s * 0.2, 0.41, -0.49);
    }
    const wheels = [];
    for (const [wx, wz] of [
      [-0.31, 0.36],
      [0.31, 0.36],
      [-0.31, -0.34],
      [0.31, -0.34],
    ]) {
      const wg = G(scoot, wx, 0.14, wz);
      add(wg, cy(0.14, 0.14, 0.11, 14), tire, 0, 0, 0, 0, 0, PI / 2);
      add(wg, cy(0.075, 0.075, 0.12, 10), mChr, 0, 0, 0, 0, 0, PI / 2);
      add(wg, bx(0.125, 0.022, 0.12), mBlk, 0, 0, 0);
      wheels.push(wg);
    }
    // Steering column, handlebars & basket
    const steer = G(scoot, 0, 0.3, 0.42);
    add(steer, cy(0.036, 0.048, 0.84, 10), red, 0, 0.4, -0.06, -0.18, 0, 0);
    add(steer, cy(0.022, 0.022, 0.64, 10), mChr, 0, 0.8, -0.15, 0, 0, PI / 2);
    for (const s of [-1, 1]) add(steer, cy(0.03, 0.03, 0.14, 8), mBlk, s * 0.28, 0.8, -0.15, 0, 0, PI / 2);
    add(steer, bx(0.32, 0.22, 0.22), mChr, 0, 0.62, 0.04);
    add(steer, sp(0.08, 10, 8), pink, -0.05, 0.72, 0.04);
    add(steer, sp(0.068, 10, 8), flL, 0.06, 0.7, 0.03);
    add(steer, cy(0.008, 0.008, 0.28, 6), mChr, -0.03, 0.78, 0.04, 0.3, 0, 0.5);
    // Captain seat
    add(scoot, cy(0.055, 0.065, 0.28, 10), mBlk, 0, 0.56, -0.2);
    add(scoot, bx(0.48, 0.1, 0.44), dkRed, 0, 0.72, -0.18);
    add(scoot, bx(0.46, 0.52, 0.1), dkRed, 0, 1.0, -0.37, -0.1, 0, 0);

    // Grandma seated
    const gm = G(scoot, 0, 0.78, -0.14);
    const torso = G(gm, 0, 0.08, 0);
    add(torso, cy(0.2, 0.31, 0.54, 12), dress, 0, 0.24, 0.04);
    add(torso, sp(0.24, 12, 10), dress, 0, 0.44, 0.01, 0, 0, 0, 1.15, 0.82, 0.86);
    // 3D Floral blooms on dress
    const flCols = [flP, flY, flL];
    for (let k = 0; k < 10; k++) {
      const ang = -1.1 + (k % 5) * 0.55;
      const fy = 0.1 + Math.floor(k / 5) * 0.22;
      const fr = 0.27 - Math.floor(k / 5) * 0.04;
      const fm = flCols[k % 3];
      add(torso, sp(0.036, 8, 6), fm, sin(ang) * fr, fy, cos(ang) * fr + 0.03, 0, 0, 0, 1, 1, 0.45);
      add(torso, sp(0.015, 6, 6), flY, sin(ang) * (fr + 0.01), fy, cos(ang) * (fr + 0.01) + 0.035);
    }
    add(torso, tr(0.14, 0.034, 8, 14), mWht, 0, 0.56, 0.01, PI / 2, 0, 0);
    for (let k = -3; k <= 3; k++) add(torso, sp(0.019, 6, 6), mWht, k * 0.036, 0.51 - Math.abs(k) * 0.008, 0.175);

    // Seated legs & pink fuzzy slippers on footboard
    for (const s of [-1, 1]) {
      add(gm, cp(0.068, 0.28, 6, 8), dress, s * 0.14, 0.04, 0.18, PI / 2 - 0.18, 0, 0);
      add(gm, cp(0.052, 0.28, 6, 8), skin, s * 0.15, -0.18, 0.34, 0.12, 0, 0);
      const sf = G(gm, s * 0.15, -0.37, 0.36);
      makeShoe(sf, slip, mWht, mWht, 2);
    }

    // Grandma head, white bun, pink glasses
    const headG = G(torso, 0, 0.78, 0.03);
    head = new T.Object3D();
    head.position.set(0, 0, 0.08);
    headG.add(head);
    add(headG, sp(0.19, 14, 12), skin, 0, 0, 0, 0, 0, 0, 0.96, 1.02, 0.96);
    add(headG, sp(0.196, 12, 10), hair, 0, 0.055, -0.025, 0, 0, 0, 1.05, 0.92, 1.04);
    const bun = G(headG, 0, 0.25, -0.06);
    add(bun, sp(0.125, 12, 10), hair, 0, 0, 0, 0, 0, 0, 1.05, 0.95, 1.05);
    add(bun, cy(0.009, 0.009, 0.38, 6), pink, 0, 0.01, 0, 0.25, 0, 1.05);
    add(bun, cy(0.009, 0.009, 0.38, 6), pink, 0, 0.01, 0, -0.25, 0, -1.05);
    add(bun, sp(0.024, 8, 6), flY, 0.16, 0.1, 0.04);
    add(bun, sp(0.024, 8, 6), flY, -0.16, 0.1, -0.04);
    const f1 = makeFace(headG, {
      skin,
      brow: hair,
      iris: M(0x3a6a8c, 0.25),
      browH: 0.028,
      browTilt: -0.34,
      teeth: 6,
    });
    // Rosy cheeks + pink cat-eye glasses
    for (const s of [-1, 1]) {
      add(headG, sp(0.034, 8, 6), pink, s * 0.105, -0.025, 0.155, 0, 0, 0, 1, 0.7, 0.4);
      add(headG, tr(0.06, 0.014, 8, 14), pink, s * 0.078, 0.032, 0.195, 0, 0, s * 0.18);
      add(headG, cy(0.052, 0.052, 0.008, 12), lens, s * 0.078, 0.032, 0.195, PI / 2, 0, 0);
      add(headG, bx(0.045, 0.02, 0.015), pink, s * 0.132, 0.065, 0.195, 0, 0, s * 0.45);
      add(headG, bx(0.014, 0.014, 0.18), pink, s * 0.148, 0.04, 0.11);
    }
    add(headG, bx(0.045, 0.016, 0.016), pink, 0, 0.036, 0.198);

    // Arms reaching handlebars (right arm shakes knitting-needle fist on attack)
    const armL = G(torso, 0.33, 0.48, 0.02);
    add(armL, cp(0.056, 0.24, 6, 8), dress, 0, -0.12, 0);
    const armLL = G(armL, 0, -0.24, 0);
    add(armLL, cp(0.046, 0.24, 6, 8), skin, 0, -0.12, 0);
    makeHand(G(armLL, 0, -0.24, 0), 1, skin, { fist: 1, scale: 0.92 });

    const armR = G(torso, -0.33, 0.48, 0.02);
    add(armR, cp(0.056, 0.24, 6, 8), dress, 0, -0.12, 0);
    const armRL = G(armR, 0, -0.24, 0);
    add(armRL, cp(0.046, 0.24, 6, 8), skin, 0, -0.12, 0);
    const rHand = makeHand(G(armRL, 0, -0.24, 0), -1, skin, { fist: 1, scale: 0.92 });
    add(rHand, cy(0.011, 0.007, 0.42, 8), mChr, 0, -0.05, 0.16, PI / 2, 0, 0);
    add(rHand, sp(0.024, 8, 6), pink, 0, -0.05, -0.05);

    animate = (t = 0, speed = 0, attack = 0, phase = 1) => {
      const spv = cl(speed, 0, 9),
        w = spv / 9,
        run = cl(spv * 0.45, 0, 1);
      const a = cl(attack, 0, 1),
        ph = cl(Math.round(phase), 1, 3),
        rg = (ph - 1) * 0.5;
      const chug = sin(t * (14 + spv * 2.2)) * (0.008 + rg * 0.008);
      scoot.position.y = Math.abs(chug) + a * 0.06;
      scoot.position.z = a * 0.18;
      scoot.rotation.x = -a * 0.24 + sin(t * 7) * run * 0.03;
      scoot.rotation.z = sin(t * (4 + w * 4)) * run * 0.07;
      for (const wg of wheels) wg.rotation.x = t * (0.6 + spv * 1.65) + a * 5.0;
      steer.rotation.y = sin(t * (3.5 + w * 3)) * (0.08 + run * 0.12) * (1 - a);
      torso.rotation.x = 0.08 + run * 0.18 + a * 0.22;
      armL.rotation.set(-0.78, -0.1, 0.12);
      armLL.rotation.x = -0.62;
      armR.rotation.set(-0.78 - a * 1.45, 0.1, -0.12 - a * 0.35);
      armRL.rotation.x = -0.62 - a * 0.45 + sin(t * 20) * a * 0.25;
      headG.rotation.x = -0.06 + sin(t * 8) * 0.04 - a * 0.16;
      headG.rotation.y = sin(t * 2.3) * 0.18 * (1 - a);
      bun.rotation.z = sin(t * 9) * (0.05 + run * 0.08 + a * 0.12);
      f1.jaw.rotation.x = 0.06 + Math.abs(sin(t * 9)) * 0.14 + a * 0.52;
      f1.browL.rotation.z = -0.32 - a * 0.25 - rg * 0.15;
      f1.browR.rotation.z = 0.32 + a * 0.25 + rg * 0.15;
    };
  } else if (idx === 2) {
    // 2: BALLFATHER
    const suit = M(0x20232b, 0.62, 0.12);
    const strp = M(0x4b505d, 0.6, 0.1);
    const ball = M(0xe66517, 0.52, 0.06);
    const crim = M(0xb81422, 0.42, 0.1);
    const skinH = M(0xd85c14, 0.55, 0.06);
    const r = makeBiped({
      hipY: 0.9,
      shX: 0.53,
      shY: 0.54,
      aUR: 0.086,
      aLR: 0.072,
      thR: 0.105,
      shR: 0.085,
      legU: suit,
      legL: suit,
      armU: suit,
      armL: suit,
      handM: skinH,
      shoeM: mBlk,
      soleM: mBlk,
      shoeA: mWht,
      shoeS: 1,
      shM: suit,
      handO: { fist: 1, ring: 1, scale: 1.08 },
    });
    head = r.head;
    // Broad gangster double-breasted suit torso
    add(r.hips, bx(0.5, 0.2, 0.32), suit, 0, 0.05, 0);
    add(r.torso, bx(0.64, 0.56, 0.34), suit, 0, 0.31, 0);
    add(r.torso, bx(0.94, 0.21, 0.35), suit, 0, 0.54, 0);
    for (let k = -3; k <= 3; k++) add(r.torso, bx(0.012, 0.52, 0.352), strp, k * 0.082, 0.3, 0);
    // Shirt V, crimson tie, lapels, rose boutonniere, gold buttons & chain
    add(r.torso, bx(0.18, 0.24, 0.03), mWht, 0, 0.48, 0.165);
    add(r.torso, bx(0.055, 0.24, 0.025), crim, 0, 0.42, 0.182);
    add(r.torso, cn(0.036, 0.06, 4), crim, 0, 0.28, 0.182, PI, PI / 4, 0);
    for (const s of [-1, 1]) {
      add(r.torso, bx(0.11, 0.34, 0.035), suit, s * 0.125, 0.44, 0.175, 0, 0, -s * 0.26);
      add(r.torso, cy(0.018, 0.018, 0.02, 8), mGld, s * 0.075, 0.22, 0.18, PI / 2, 0, 0);
      add(r.torso, cy(0.018, 0.018, 0.02, 8), mGld, s * 0.075, 0.12, 0.18, PI / 2, 0, 0);
    }
    add(r.torso, sp(0.036, 8, 8), crim, 0.15, 0.49, 0.195);
    add(r.torso, tr(0.1, 0.009, 6, 12, PI), mGld, -0.14, 0.18, 0.18, 0, 0, PI);

    // Basketball head with raised black curved channels
    const br = 0.235;
    add(r.headG, sp(br, 18, 14), ball, 0, 0.03, 0);
    add(r.headG, tr(br + 0.002, 0.011, 6, 22), mBlk, 0, 0.03, 0, PI / 2, 0, 0);
    add(r.headG, tr(br + 0.002, 0.011, 6, 22), mBlk, 0, 0.03, 0, 0, PI / 2, 0);
    add(r.headG, tr(br * 0.78, 0.011, 6, 20), mBlk, 0.145, 0.03, 0, 0, PI / 2, 0);
    add(r.headG, tr(br * 0.78, 0.011, 6, 20), mBlk, -0.145, 0.03, 0, 0, PI / 2, 0);
    const f2 = makeFace(r.headG, {
      skin: ball,
      jawM: ball,
      brow: mBlk,
      fz: 0.215,
      ey: 0.06,
      ex: 0.078,
      iris: M(0xf5a623, 0.2, 0.1, 0xaa5500, 0.4),
      noNose: 1,
      noEars: 1,
      browH: 0.034,
      browW: 0.11,
      browTilt: -0.28,
      teeth: 6,
      goldTooth: 4,
      mw: 0.16,
      jw: 0.22,
    });
    // Lit mafia cigar jutting from mouth
    const cig = G(f2.jaw, -0.075, -0.005, 0.22);
    cig.rotation.set(0.15, -0.35, 0.12);
    add(cig, cy(0.014, 0.016, 0.15, 8), M(0x5c361a, 0.8), 0, 0, 0.06, PI / 2, 0, 0);
    add(cig, cy(0.015, 0.015, 0.022, 8), mGld, 0, 0, 0.03, PI / 2, 0, 0);
    add(cig, sp(0.015, 8, 6), M(0xff5511, 0.3, 0, 0xff4400, 1.6), 0, 0, 0.135);

    // Tilted Mafia Fedora
    const hat = G(r.headG, 0, 0.23, 0.01);
    hat.rotation.set(0.14, 0, -0.12);
    add(hat, cy(0.32, 0.34, 0.022, 18), mBlk, 0, 0, 0, 0, 0, 0, 0.94, 1, 1.12);
    add(hat, cy(0.165, 0.21, 0.155, 16), mBlk, 0, 0.082, -0.01);
    add(hat, cy(0.206, 0.212, 0.04, 16), crim, 0, 0.026, -0.01);

    // Gold-knobbed mobster cane in right hand
    const cane = G(r.arms.R.h, 0, -0.05, 0.05);
    add(cane, cy(0.018, 0.014, 0.88, 10), mBlk, 0, -0.36, 0);
    add(cane, sp(0.044, 10, 8), mGld, 0, 0.08, 0);
    add(cane, cy(0.022, 0.022, 0.045, 8), mGld, 0, -0.78, 0);

    animate = (t = 0, speed = 0, attack = 0, phase = 1) => {
      const spv = cl(speed, 0, 9),
        w = spv / 9,
        run = cl(spv * 0.45, 0, 1);
      const a = cl(attack, 0, 1),
        ph = cl(Math.round(phase), 1, 3),
        rg = (ph - 1) * 0.5;
      const cyc = t * (4.4 + w * 4.2);
      const st = sin(cyc) * run;
      r.hips.position.y = 0.9 + Math.abs(sin(cyc)) * 0.04 * run + sin(t * 2.2) * 0.015;
      r.hips.position.z = a * 0.16;
      r.torso.rotation.z = sin(cyc) * 0.08 * run + sin(t * 1.9) * 0.04;
      r.torso.rotation.y = st * 0.2 - a * 0.42;
      r.torso.rotation.x = 0.04 + run * 0.1 + a * 0.22;
      r.legs.L.u.rotation.x = -st * 0.55 - a * 0.2;
      r.legs.R.u.rotation.x = st * 0.55 + a * 0.22;
      r.legs.L.l.rotation.x = cl(st * 0.65 + 0.1, 0.05, 1.0);
      r.legs.R.l.rotation.x = cl(-st * 0.65 + 0.1, 0.05, 1.0);
      r.arms.R.u.rotation.set(-0.28 + st * 0.4 - a * 1.65, 0, -0.16 - a * 0.2);
      r.arms.R.l.rotation.x = -0.55 + a * 0.25;
      cane.rotation.x = 0.35 + a * 1.15;
      r.arms.L.u.rotation.set(-0.22 - st * 0.45 - a * 1.5, a * 0.5, 0.22 + a * 0.45);
      r.arms.L.l.rotation.x = -0.75 + a * 0.35;
      r.headG.rotation.y = sin(t * 1.4) * 0.2 + a * 0.25;
      r.headG.rotation.x = 0.05 + a * 0.18;
      f2.jaw.rotation.x = 0.06 + Math.abs(sin(t * 3.8)) * 0.1 + a * 0.38;
      f2.browL.rotation.z = -0.28 - a * 0.28 - rg * 0.15;
      f2.browR.rotation.z = 0.28 + a * 0.28 + rg * 0.15;
    };
  } else if (idx === 3) {
    // 3: CHICKEN SUPREME (MECH CHICKEN)
    const armr = M(0xd9e2ef, 0.41, 0.35);
    const gunm = M(0x3a404c, 0.4, 0.72);
    const beakM = M(0xf09b18, 0.32, 0.45);
    const combM = M(0xe01f2d, 0.35, 0.25, 0x880812, 0.45);
    const coreM = M(0x28e5ff, 0.18, 0.2, 0x00ccff, 1.3);
    const eyeM = M(0xffe033, 0.15, 0.1, 0xffcc00, 1.5);
    const eggM = M(0xfffdf5, 0.25, 0.12);

    const pelv = G(body, 0, 0.94, 0);
    const torso = G(pelv, 0, 0.04, 0);
    add(pelv, bx(0.44, 0.2, 0.36), gunm, 0, 0, 0);
    add(torso, sp(0.32, 14, 12), armr, 0, 0.28, 0.02, 0, 0, 0, 1.15, 1.05, 1.05);
    add(torso, bx(0.56, 0.36, 0.42), armr, 0, 0.32, 0);
    add(torso, cy(0.1, 0.12, 0.08, 12), gunm, 0, 0.32, 0.36, PI / 2, 0, 0);
    add(torso, sp(0.075, 10, 8), coreM, 0, 0.32, 0.414, 0, 0, 0, 1, 1, 0.55);
    // Tail feathers fan
    const tailG = G(torso, 0, 0.14, -0.22);
    for (let k = -2; k <= 2; k++) {
      add(tailG, bx(0.07, 0.34, 0.025), k % 2 ? gunm : armr, k * 0.075, 0.1, -0.1, -0.68, k * 0.16, -k * 0.22);
    }

    // Mech Chicken Head, Comb, Wattles, Articulated Beak
    const neck = G(torso, 0, 0.56, 0.06);
    add(neck, cy(0.095, 0.135, 0.18, 10), gunm, 0, 0.06, 0);
    const headG = G(neck, 0, 0.19, 0.04);
    head = new T.Object3D();
    head.position.set(0, 0, 0.12);
    headG.add(head);
    add(headG, sp(0.19, 14, 10), armr, 0, 0.02, 0, 0, 0, 0, 0.94, 0.98, 1.08);
    // Cyber comb crest
    for (let k = 0; k < 4; k++) {
      add(
        headG,
        cn(0.042, 0.14 + (k === 1 ? 0.05 : 0), 6),
        combM,
        0,
        0.22 - k * 0.012,
        0.08 - k * 0.068,
        -0.25 * k,
        0,
        0,
      );
    }
    add(headG, bx(0.296, 0.085, 0.08), gunm, 0, 0.045, 0.143);
    // Glowing visor eyes & heavy brow plates
    const browL = G(headG, 0.095, 0.09, 0.15);
    const browR = G(headG, -0.095, 0.09, 0.15);
    for (const s of [-1, 1]) {
      add(headG, bx(0.075, 0.042, 0.06), eyeM, s * 0.095, 0.04, 0.195, 0, s * 0.35, 0);
      add(s > 0 ? browL : browR, bx(0.11, 0.032, 0.085), gunm, 0, 0, 0, 0, s * 0.3, -s * 0.28);
      add(headG, sp(0.034, 8, 8), combM, s * 0.052, -0.145, 0.12, 0, 0, 0, 0.72, 1.45, 0.72);
    }
    // Upper hooked beak + articulated toothy lower beak
    add(headG, cn(0.082, 0.22, 8), beakM, 0, -0.015, 0.24, PI / 2 + 0.16, 0, 0, 1, 1, 0.68);
    const jaw = G(headG, 0, -0.05, 0.13);
    add(jaw, cn(0.065, 0.18, 8), beakM, 0, -0.02, 0.09, PI / 2 - 0.1, 0, 0, 1, 1, 0.58);
    for (let k = -2; k <= 2; k++) {
      add(jaw, cn(0.011, 0.028, 5), mChr, k * 0.022, 0.006, 0.08 - Math.abs(k) * 0.012);
    }

    // Twin Over-Shoulder Rotary Egg Launchers
    const pods = [],
      barrels = [];
    for (const s of [-1, 1]) {
      const pod = G(torso, s * 0.42, 0.55, -0.04);
      add(pod, bx(0.22, 0.18, 0.38), gunm, 0, 0.06, 0);
      add(pod, bx(0.23, 0.04, 0.16), beakM, 0, 0.16, 0.04);
      const bar = G(pod, 0, 0.06, 0.18);
      add(bar, cy(0.095, 0.095, 0.18, 12), gunm, 0, 0, 0.06, PI / 2, 0, 0);
      for (let k = 0; k < 3; k++) {
        const ang = (k / 3) * PI * 2;
        const ex = cos(ang) * 0.046,
          ey = sin(ang) * 0.046;
        add(bar, cy(0.032, 0.032, 0.12, 8), mChr, ex, ey, 0.14, PI / 2, 0, 0);
        add(bar, sp(0.036, 10, 8), eggM, ex, ey, 0.2, 0, 0, 0, 0.9, 0.9, 1.38);
        add(bar, tr(0.028, 0.006, 6, 10), mGld, ex, ey, 0.19);
      }
      pods.push(pod);
      barrels.push(bar);
    }

    // Articulated Mech Wings (2-stage + titanium feathers)
    const wings = [];
    for (const s of [-1, 1]) {
      const w1 = G(torso, s * 0.38, 0.42, -0.02);
      add(w1, sp(0.09, 8, 8), gunm);
      add(w1, bx(0.32, 0.13, 0.09), armr, s * 0.16, 0, 0);
      const w2 = G(w1, s * 0.32, 0, 0);
      add(w2, sp(0.065, 8, 8), gunm);
      for (let k = 0; k < 4; k++) {
        add(
          w2,
          bx(0.34 - k * 0.035, 0.075, 0.024),
          k % 2 ? armr : gunm,
          s * (0.16 - k * 0.02),
          -0.03 - k * 0.065,
          -0.01 * k,
          0,
          0,
          -s * (0.05 + k * 0.24),
        );
      }
      wings.push({ s, w1, w2 });
    }

    // Digitigrade Reverse-Jointed Avian Mech Legs + 3-Toed Talons (bottom y=0)
    const legs = [];
    for (const s of [-1, 1]) {
      const th = G(pelv, s * 0.2, -0.04, 0);
      add(th, cp(0.095, 0.24, 6, 10), armr, 0, -0.16, 0.06, -0.35, 0, 0);
      const sh = G(th, 0, -0.34, 0.12);
      add(sh, sp(0.078, 8, 8), gunm);
      add(sh, cp(0.064, 0.34, 6, 10), gunm, 0, -0.18, -0.08, 0.42, 0, 0);
      const an = G(sh, 0, -0.42, -0.15);
      add(an, cp(0.048, 0.12, 6, 8), beakM, 0, -0.06, 0.03, -0.2, 0, 0);
      const ft = G(an, 0, -0.14, 0.04);
      add(ft, cy(0.065, 0.075, 0.045, 8), gunm, 0, 0.022, 0);
      for (const aToe of [-0.45, 0, 0.45]) {
        add(ft, bx(0.044, 0.038, 0.2), beakM, sin(aToe) * 0.11, 0.019, cos(aToe) * 0.11, 0, aToe, 0);
        add(ft, cn(0.022, 0.075, 6), mChr, sin(aToe) * 0.22, 0.02, cos(aToe) * 0.22, PI / 2, 0, -aToe);
      }
      add(ft, cn(0.022, 0.12, 6), mChr, 0, 0.022, -0.1, -PI / 2, 0, 0);
      legs.push({ s, th, sh, an });
    }

    animate = (t = 0, speed = 0, attack = 0, phase = 1) => {
      const spv = cl(speed, 0, 9),
        w = spv / 9,
        run = cl(spv * 0.45, 0, 1);
      const a = cl(attack, 0, 1),
        ph = cl(Math.round(phase), 1, 3),
        rg = (ph - 1) * 0.5;
      const cyc = t * (5.8 + w * 5.2);
      pelv.position.y = 0.94 + Math.abs(sin(cyc)) * 0.06 * run - a * 0.08;
      pelv.position.z = a * 0.12;
      torso.rotation.x = 0.08 + run * 0.18 + a * 0.22;
      for (const lg of legs) {
        const st = sin(cyc + (lg.s > 0 ? 0 : PI)) * run;
        lg.th.rotation.x = -st * 0.62 - a * 0.15;
        lg.sh.rotation.x = cl(st * 0.55, -0.3, 0.8) + a * 0.25;
        lg.an.rotation.x = -lg.th.rotation.x * 0.5 - lg.sh.rotation.x * 0.5;
      }
      for (const wg of wings) {
        wg.w1.rotation.z = -wg.s * (0.72 - a * 0.85) + sin(t * (4 + rg * 3)) * 0.08 * wg.s;
        wg.w1.rotation.y = -wg.s * (0.35 - a * 0.45);
        wg.w2.rotation.z = -wg.s * (0.45 - a * 0.55);
      }
      for (let k = 0; k < 2; k++) {
        pods[k].position.z = -0.04 - a * 0.1 + sin(t * 28 + k * PI) * a * 0.045;
        pods[k].rotation.x = -a * 0.18;
        barrels[k].rotation.z = t * (1.2 + rg * 2.5) + a * 9.0;
      }
      neck.position.z = 0.06 + sin(cyc * 2) * 0.06 * run + a * 0.1;
      headG.rotation.x = -0.04 - a * 0.25;
      headG.rotation.y = sin(t * 2.4) * 0.22 * (1 - a);
      jaw.rotation.x = 0.08 + Math.abs(sin(t * 5)) * 0.12 + a * 0.58;
      browL.rotation.z = -0.28 - a * 0.22 - rg * 0.15;
      browR.rotation.z = 0.28 + a * 0.22 + rg * 0.15;
      tailG.rotation.x = sin(t * 6) * 0.12 + a * 0.35;
    };
  } else if (idx === 4) {
    // 4: COACH CARDIAC
    const skin = M(0xe08d72, 0.58, 0.02);
    const vein = M(0xb84848, 0.65, 0);
    const red = M(0xd61e26, 0.52, 0.05);
    const tank = M(0x4c525e, 0.72, 0.04);
    const iron = M(0x202329, 0.45, 0.72);
    const r = makeBiped({
      hipY: 0.9,
      hipX: 0.19,
      shX: 0.54,
      shY: 0.53,
      ul: 0.43,
      ll: 0.37,
      aU: 0.33,
      aL: 0.31,
      thR: 0.118,
      shR: 0.09,
      aUR: 0.098,
      aLR: 0.082,
      shR_arm: 0.14,
      legU: red,
      legL: skin,
      kneeM: skin,
      armU: skin,
      armL: skin,
      handM: skin,
      shoeM: red,
      soleM: mWht,
      shoeA: mWht,
      shoeS: 0,
      shM: skin,
      handO: { fist: 1, scale: 1.15 },
    });
    head = r.head;
    // Huge jacked physique + cutoff tank + red shorts
    add(r.hips, bx(0.54, 0.22, 0.34), red, 0, 0.04, 0);
    add(r.torso, cy(0.36, 0.25, 0.56, 12), tank, 0, 0.31, 0, 0, 0, 0, 1.15, 1, 0.78);
    add(r.torso, bx(0.54, 0.09, 0.39), red, 0, 0.36, 0.01);
    for (const s of [-1, 1]) {
      add(r.torso, sp(0.16, 10, 8), tank, s * 0.16, 0.44, 0.12, 0, 0, 0, 1.12, 0.88, 0.75);
      add(r.torso, sp(0.17, 10, 8), skin, s * 0.28, 0.6, -0.02, 0, 0, -s * 0.4, 1.25, 0.7, 0.9);
      add(r.arms[s < 0 ? 'R' : 'L'].l, cy(0.088, 0.085, 0.08, 10), red, 0, -0.22, 0);
      add(r.legs[s < 0 ? 'R' : 'L'].u, bx(0.032, 0.3, 0.22), mWht, s * 0.105, -0.15, 0);
    }
    for (let k = 0; k < 4; k++)
      add(
        r.torso,
        sp(0.058, 8, 6),
        tank,
        k % 2 ? 0.075 : -0.075,
        0.16 + Math.floor(k / 2) * 0.1,
        0.18,
        0,
        0,
        0,
        1.1,
        0.75,
        0.5,
      );
    add(r.neck, cy(0.11, 0.135, 0.14, 10), skin, 0, 0.03, 0);

    // Screaming flushed coach head + iconic red headband & tails
    add(r.headG, bx(0.3, 0.34, 0.3), skin, 0, 0.02, 0);
    add(r.headG, sp(0.18, 12, 10), skin, 0, 0.04, 0, 0, 0, 0, 1.02, 1.04, 0.98);
    add(r.headG, cy(0.175, 0.185, 0.075, 14), red, 0, 0.125, 0, 0, 0, 0, 1.04, 1, 1.04);
    for (let k = -2; k <= 2; k++)
      add(r.headG, cn(0.036, 0.085, 6), M(0x3a2a20, 0.8), k * 0.052, 0.22, 0.02 - Math.abs(k) * 0.02);
    add(r.headG, bx(0.018, 0.06, 0.02), vein, 0.07, 0.085, 0.165, 0, 0, 0.35);
    const hbT = G(r.headG, 0, 0.12, -0.19);
    add(hbT, bx(0.055, 0.24, 0.015), red, -0.04, -0.1, -0.03, 0.35, 0, -0.2);
    add(hbT, bx(0.055, 0.28, 0.015), red, 0.04, -0.12, -0.04, 0.45, 0, 0.22);
    const f4 = makeFace(r.headG, {
      skin,
      brow: M(0x3a2a20, 0.8),
      iris: M(0x7a1212, 0.2),
      browH: 0.036,
      browW: 0.115,
      browTilt: -0.38,
      teeth: 6,
      mw: 0.16,
    });

    // Heavy Olympic Barbell locked via exact FK to hands
    const barG = G(r.torso, 0, 0.3, 0.34);
    add(barG, cy(0.022, 0.022, 1.62, 12), mChr, 0, 0, 0, 0, 0, PI / 2);
    for (const s of [-1, 1]) {
      add(barG, cy(0.035, 0.035, 0.05, 10), mChr, s * 0.57, 0, 0, 0, 0, PI / 2);
      add(barG, cy(0.21, 0.21, 0.058, 16), iron, s * 0.64, 0, 0, 0, 0, PI / 2);
      add(barG, cy(0.165, 0.165, 0.052, 14), red, s * 0.71, 0, 0, 0, 0, PI / 2);
      add(barG, cy(0.125, 0.125, 0.045, 12), iron, s * 0.77, 0, 0, 0, 0, PI / 2);
    }

    animate = (t = 0, speed = 0, attack = 0, phase = 1) => {
      const spv = cl(speed, 0, 9),
        w = spv / 9,
        run = cl(spv * 0.45, 0, 1);
      const a = cl(attack, 0, 1),
        ph = cl(Math.round(phase), 1, 3),
        rg = (ph - 1) * 0.5;
      const cyc = t * (5.0 + w * 4.4);
      const st = sin(cyc) * run;
      const heave = sin(t * (4.2 + rg * 3.5)) * (0.04 + rg * 0.04);
      r.hips.position.y = 0.9 + Math.abs(sin(cyc)) * 0.045 * run - a * 0.08;
      r.hips.position.z = a * 0.16;
      r.torso.rotation.x = 0.08 + run * 0.14 + a * 0.34;
      r.torso.rotation.y = st * 0.14;
      r.legs.L.u.rotation.x = -st * 0.58 - a * 0.22;
      r.legs.R.u.rotation.x = st * 0.58 + a * 0.22;
      r.legs.L.l.rotation.x = cl(st * 0.68 + 0.16, 0.1, 1.1);
      r.legs.R.l.rotation.x = cl(-st * 0.68 + 0.16, 0.1, 1.1);
      // Symmetric barbell arm kinematics: curl/heave -> overhead -> forward slam
      const a1 = -0.35 - heave * 1.4 - sin(a * PI) * 1.65 - a * 0.75;
      const a2 = -1.25 + a * 0.95;
      r.arms.L.u.rotation.set(a1, 0, 0.06);
      r.arms.R.u.rotation.set(a1, 0, -0.06);
      r.arms.L.l.rotation.x = a2;
      r.arms.R.l.rotation.x = a2;
      // Place barbell exactly at the fists in torso local space
      const by = 0.53 - 0.33 * cos(a1) - 0.35 * cos(a1 + a2);
      const bz = -0.33 * sin(a1) - 0.35 * sin(a1 + a2);
      barG.position.set(0, by, bz);
      barG.rotation.z = st * 0.12 * (1 - a);
      r.headG.rotation.x = -0.05 - a * 0.18 + sin(t * 22) * (a * 0.06 + rg * 0.02);
      hbT.rotation.x = 0.3 + run * 0.5 + a * 0.6 + sin(t * 10) * 0.18;
      f4.jaw.rotation.x = 0.18 + Math.abs(sin(t * 7)) * 0.16 + a * 0.55;
      f4.browL.rotation.z = -0.38 - a * 0.22 - rg * 0.15;
      f4.browR.rotation.z = 0.38 + a * 0.22 + rg * 0.15;
    };
  } else if (idx === 5) {
    // 5: DUNKIN DEAD (GREEN MULTI-LIMBED UNDEAD #13)
    const zmb = M(0x5d8f46, 0.72, 0.04);
    const dkZ = M(0x3a5c2c, 0.78, 0.04);
    const bone = M(0xe8e0c8, 0.52, 0.06);
    const jrs = M(0x522178, 0.68, 0.05);
    const trim = M(0xf0b828, 0.48, 0.15);
    const glow = M(0x9cff33, 0.2, 0, 0x7aff14, 1.4);
    const r = makeBiped({
      hipY: 0.92,
      shX: 0.47,
      shY: 0.54,
      aU: 0.35,
      aL: 0.33,
      legU: jrs,
      legL: zmb,
      kneeM: dkZ,
      armU: zmb,
      armL: zmb,
      handM: zmb,
      shoeM: mBlk,
      soleM: bone,
      shoeA: trim,
      shoeS: 4,
      shM: zmb,
      handO: { claw: 1, clawM: bone, scale: 1.05 },
    });
    head = r.head;
    // Tattered #13 basketball jersey + exposed pale ribs
    add(r.hips, bx(0.46, 0.22, 0.28), jrs, 0, 0.04, 0);
    add(r.torso, bx(0.54, 0.48, 0.3), jrs, 0, 0.34, 0);
    add(r.torso, bx(0.56, 0.045, 0.31), trim, 0, 0.56, 0);
    // Exposed ribs at torn hem
    for (let k = 0; k < 3; k++)
      add(r.torso, tr(0.16, 0.02, 6, 12, PI), bone, 0, 0.13 + k * 0.055, 0.04, PI / 2, 0, 0);
    // Modeled #13 on chest and back
    for (const zs of [1, -1]) {
      const zf = zs * 0.158;
      add(r.torso, bx(0.036, 0.2, 0.016), mWht, -0.075 * zs, 0.36, zf);
      add(r.torso, bx(0.095, 0.032, 0.016), mWht, 0.055 * zs, 0.44, zf);
      add(r.torso, bx(0.095, 0.032, 0.016), mWht, 0.055 * zs, 0.36, zf);
      add(r.torso, bx(0.095, 0.032, 0.016), mWht, 0.055 * zs, 0.28, zf);
      add(r.torso, bx(0.032, 0.19, 0.016), mWht, 0.092 * zs, 0.36, zf);
    }
    // Asymmetrical Bone Armor: Left shoulder skull-rib pauldron, Right bone vambrace, Left bone kneeguard
    add(r.arms.L.u, sp(0.145, 10, 8), bone, 0.04, 0.05, 0, 0, 0, 0, 1.15, 0.85, 1.1);
    for (let k = -1; k <= 1; k++) add(r.arms.L.u, cn(0.026, 0.16, 6), bone, 0.14, 0.09, k * 0.07, 0, 0, -0.85);
    add(r.arms.R.l, cy(0.076, 0.068, 0.24, 8), bone, 0, -0.14, 0);
    for (let k = 0; k < 3; k++) add(r.arms.R.l, cn(0.02, 0.08, 6), bone, -0.07, -0.08 - k * 0.07, 0, 0, 0, 1.25);
    add(r.legs.L.l, sp(0.095, 10, 8), bone, 0, 0.01, 0.055, 0, 0, 0, 1, 1.1, 0.6);
    add(r.legs.L.l, bx(0.09, 0.24, 0.05), bone, 0, -0.16, 0.07);
    add(r.legs.R.f, sp(0.038, 8, 6), bone, 0, -0.05, 0.185);

    // Extra lower pair of undead arms (4 arms total!)
    const exArms = {};
    for (const [k, s] of [
      ['R', -1],
      ['L', 1],
    ]) {
      const u = G(r.torso, s * 0.34, 0.26, 0.04);
      add(u, cp(0.048, 0.24, 6, 8), dkZ, 0, -0.14, 0);
      const l = G(u, 0, -0.28, 0);
      add(l, cp(0.04, 0.22, 6, 8), zmb, 0, -0.12, 0);
      makeHand(G(l, 0, -0.24, 0), s, zmb, { claw: 1, clawM: bone, scale: 0.88 });
      exArms[k] = { u, l };
    }

    // Undead stitched skull-face with mismatched glowing eyes & fangs
    add(r.neck, cy(0.072, 0.09, 0.15, 8), dkZ, 0, 0.03, 0);
    add(r.headG, sp(0.185, 14, 10), zmb, 0, 0.02, 0, 0, 0, 0, 0.94, 1.08, 0.96);
    add(r.headG, bx(0.12, 0.07, 0.03), mChr, 0.06, 0.13, 0.145, -0.25, 0.3, -0.18);
    add(r.headG, sp(0.072, 8, 8), bone, -0.095, -0.02, 0.135, 0, 0, 0, 0.85, 0.72, 0.55);
    const f5 = makeFace(r.headG, {
      skin: zmb,
      jawM: dkZ,
      sclera: M(0x1e2618, 0.6),
      iris: glow,
      noPupil: 1,
      asym: 1,
      fangs: 1,
      tooth: bone,
      brow: dkZ,
      browH: 0.03,
      browTilt: -0.34,
      teeth: 5,
    });

    animate = (t = 0, speed = 0, attack = 0, phase = 1) => {
      const spv = cl(speed, 0, 9),
        w = spv / 9,
        run = cl(spv * 0.45, 0, 1);
      const a = cl(attack, 0, 1),
        ph = cl(Math.round(phase), 1, 3),
        rg = (ph - 1) * 0.5;
      const cyc = t * (4.6 + w * 4.6);
      const st = sin(cyc) * run;
      r.hips.position.y = 0.92 + Math.abs(sin(cyc)) * 0.05 * run - a * 0.1;
      r.hips.position.z = a * 0.18;
      r.torso.rotation.x = 0.16 + run * 0.16 + a * 0.36;
      r.torso.rotation.z = sin(cyc) * 0.12 * run + sin(t * 2.1) * 0.07;
      r.legs.L.u.rotation.x = -st * 0.65 - a * 0.25;
      r.legs.R.u.rotation.x = st * 0.45 + a * 0.18;
      r.legs.L.l.rotation.x = cl(st * 0.7 + 0.15, 0.08, 1.15);
      r.legs.R.l.rotation.x = cl(-st * 0.4 + 0.28, 0.15, 0.9);
      // Upper arms: monstrous two-handed dunk slam; lower arms: asynchronous zombie clawing
      const slam = -0.55 - sin(a * PI) * 1.9 - a * 0.85;
      r.arms.L.u.rotation.set(slam - st * 0.5, 0, 0.24 - a * 0.15);
      r.arms.R.u.rotation.set(slam + st * 0.5, 0, -0.24 + a * 0.15);
      r.arms.L.l.rotation.x = -0.75 + a * 0.4;
      r.arms.R.l.rotation.x = -0.75 + a * 0.4;
      exArms.L.u.rotation.set(-0.65 + sin(t * 5.2) * 0.35 - a * 0.8, 0, 0.48 + a * 0.4);
      exArms.R.u.rotation.set(-0.65 + cos(t * 5.6) * 0.35 - a * 0.8, 0, -0.48 - a * 0.4);
      exArms.L.l.rotation.x = -0.85 + sin(t * 6.5) * 0.25;
      exArms.R.l.rotation.x = -0.85 + cos(t * 6.5) * 0.25;
      r.headG.rotation.z = sin(t * 2.4) * 0.22;
      r.headG.rotation.x = -0.06 + a * 0.22;
      f5.jaw.rotation.x = 0.16 + Math.abs(sin(t * 5.5)) * 0.18 + a * 0.62 + rg * 0.12;
      f5.browL.rotation.z = -0.32 - a * 0.25;
      f5.browR.rotation.z = 0.2 + a * 0.25;
    };
  } else if (idx === 6) {
    // 6: NEGOTIATOR (CALCULATOR, GLASSES, PINK TIE, BIG BRIEFCASE + RECEIPTS)
    const suit = M(0x28354a, 0.52, 0.14);
    const vest = M(0x1c2536, 0.58, 0.12);
    const skin = M(0xf0cab0, 0.6, 0.02);
    const pink = M(0xff4da6, 0.35, 0.12);
    const caseM = M(0x4f2c1b, 0.42, 0.18);
    const calcM = M(0x2e333b, 0.42, 0.35);
    const lcdM = M(0x7be098, 0.22, 0.1, 0x35b864, 0.7);
    const papM = M(0xf8f6ec, 0.72, 0);
    const lens = M(0x9ce8ff, 0.12, 0.3, 0x4cc8ff, 0.3, 0.55);

    const r = makeBiped({
      hipY: 0.94,
      ul: 0.46,
      ll: 0.38,
      shX: 0.43,
      shY: 0.53,
      thR: 0.084,
      shR: 0.068,
      aUR: 0.064,
      aLR: 0.054,
      legU: suit,
      legL: suit,
      armU: suit,
      armL: suit,
      handM: skin,
      shoeM: mBlk,
      soleM: mBlk,
      shoeA: mGld,
      shoeS: 3,
      shM: suit,
      handO: { fist: 1, scale: 0.96 },
    });
    head = r.head;
    add(r.hips, bx(0.42, 0.18, 0.26), suit, 0, 0.04, 0);
    add(r.torso, bx(0.5, 0.54, 0.28), suit, 0, 0.31, 0);
    add(r.torso, bx(0.76, 0.16, 0.29), suit, 0, 0.53, 0);
    add(r.torso, bx(0.22, 0.42, 0.03), vest, 0, 0.34, 0.135);
    add(r.torso, bx(0.16, 0.18, 0.032), mWht, 0, 0.49, 0.142);
    // Bright hot-pink silk tie + gold tie clip + pocket pens
    add(r.torso, bx(0.055, 0.05, 0.03), pink, 0, 0.54, 0.16);
    add(r.torso, bx(0.068, 0.34, 0.022), pink, 0, 0.35, 0.164);
    add(r.torso, cn(0.048, 0.08, 4), pink, 0, 0.15, 0.164, PI, PI / 4, 0);
    add(r.torso, bx(0.072, 0.014, 0.028), mGld, 0, 0.36, 0.17);
    add(r.torso, bx(0.07, 0.05, 0.02), mWht, 0.14, 0.44, 0.145);
    add(r.torso, cy(0.008, 0.008, 0.07, 6), pink, 0.125, 0.48, 0.148);
    add(r.torso, cy(0.008, 0.008, 0.07, 6), mBlk, 0.155, 0.48, 0.148);

    // Slicked hair, accountant glasses, shark-smile face
    add(r.neck, cy(0.07, 0.082, 0.14, 10), skin, 0, 0.02, 0);
    add(r.headG, sp(0.175, 14, 12), skin, 0, 0.02, 0, 0, 0, 0, 0.9, 1.08, 0.96);
    add(r.headG, sp(0.18, 12, 10), mBlk, 0, 0.085, -0.025, 0, 0, 0, 0.96, 0.85, 1.04);
    add(r.headG, bx(0.16, 0.05, 0.24), mBlk, 0.03, 0.185, 0.01, -0.1, 0, -0.12);
    const f6 = makeFace(r.headG, {
      skin,
      brow: mBlk,
      iris: M(0x1f364d, 0.2),
      browH: 0.022,
      browTilt: -0.2,
      teeth: 6,
      noseH: 0.085,
    });
    for (const s of [-1, 1]) {
      add(r.headG, bx(0.11, 0.078, 0.018), mBlk, s * 0.074, 0.032, 0.186);
      add(r.headG, bx(0.09, 0.056, 0.022), lens, s * 0.074, 0.032, 0.188);
      add(r.headG, bx(0.012, 0.014, 0.18), mBlk, s * 0.132, 0.042, 0.1);
    }
    add(r.headG, bx(0.04, 0.015, 0.018), mBlk, 0, 0.04, 0.188);

    // Oversized Calculator in Left Hand
    const calcG = G(r.arms.L.h, 0.02, -0.06, 0.08);
    calcG.rotation.set(-0.55, -0.25, 0);
    add(calcG, bx(0.24, 0.32, 0.045), calcM, 0, 0, 0);
    add(calcG, bx(0.19, 0.07, 0.016), lcdM, 0, 0.1, 0.024);
    for (let k = 0; k < 12; k++) {
      const bm = k === 11 ? pink : k % 4 === 3 ? mGld : mWht;
      add(calcG, bx(0.036, 0.034, 0.018), bm, -0.072 + (k % 4) * 0.048, 0.02 - Math.floor(k / 4) * 0.052, 0.024);
    }
    add(calcG, cy(0.036, 0.036, 0.1, 10), papM, 0, 0.19, -0.01, 0, 0, PI / 2);

    // Big Briefcase bursting with Receipts in Right Hand
    const brf = G(r.arms.R.h, -0.04, -0.08, 0.02);
    add(brf, tr(0.065, 0.014, 6, 12, PI), mGld, 0, 0.02, 0);
    add(brf, bx(0.16, 0.42, 0.56), caseM, 0, -0.22, 0.04);
    add(brf, bx(0.172, 0.04, 0.57), mGld, 0, -0.04, 0.04);
    for (const s of [-1, 1]) {
      add(brf, bx(0.176, 0.055, 0.055), mGld, 0, -0.4, 0.04 + s * 0.25);
      add(brf, bx(0.176, 0.05, 0.06), mGld, 0, -0.02, 0.04 + s * 0.15);
    }
    const recs = [];
    for (let k = 0; k < 4; k++) {
      const rg1 = G(brf, k % 2 ? 0.075 : -0.075, -0.04, -0.14 + k * 0.12);
      add(rg1, bx(0.012, 0.26, 0.085), papM, 0, -0.12, 0);
      add(rg1, bx(0.016, 0.018, 0.062), mBlk, 0, -0.07, 0);
      add(rg1, bx(0.016, 0.018, 0.055), mBlk, 0, -0.14, 0);
      const rg2 = G(rg1, 0, -0.25, 0);
      add(rg2, bx(0.012, 0.24, 0.085), papM, 0, -0.11, 0);
      add(rg2, bx(0.016, 0.018, 0.062), mBlk, 0, -0.08, 0);
      recs.push({ rg1, rg2, k });
    }

    animate = (t = 0, speed = 0, attack = 0, phase = 1) => {
      const spv = cl(speed, 0, 9),
        w = spv / 9,
        run = cl(spv * 0.45, 0, 1);
      const a = cl(attack, 0, 1),
        ph = cl(Math.round(phase), 1, 3),
        rg = (ph - 1) * 0.5;
      const cyc = t * (5.6 + w * 4.8);
      const st = sin(cyc) * run;
      r.hips.position.y = 0.94 + Math.abs(sin(cyc)) * 0.04 * run;
      r.hips.position.z = a * 0.16;
      r.torso.rotation.x = 0.05 + run * 0.12 + a * 0.24;
      r.torso.rotation.y = st * 0.18 + a * 0.48;
      r.legs.L.u.rotation.x = -st * 0.62 - a * 0.22;
      r.legs.R.u.rotation.x = st * 0.62 + a * 0.22;
      r.legs.L.l.rotation.x = cl(st * 0.65 + 0.08, 0.04, 1.05);
      r.legs.R.l.rotation.x = cl(-st * 0.65 + 0.08, 0.04, 1.05);
      // Right arm swings giant briefcase in hostile audit arc; Left arm presents calculator
      r.arms.R.u.rotation.set(-0.22 + st * 0.55 - a * 1.95, 0, -0.14 - a * 0.35);
      r.arms.R.l.rotation.x = -0.35 - a * 0.25;
      r.arms.L.u.rotation.set(-0.68 - st * 0.25 - a * 0.55, -0.25, 0.16);
      r.arms.L.l.rotation.x = -0.82 + a * 0.35;
      for (const rc of recs) {
        rc.rg1.rotation.z = (rc.k % 2 ? 0.35 : -0.35) + sin(t * 7 + rc.k) * (0.18 + run * 0.3 + a * 0.55);
        rc.rg2.rotation.z = sin(t * 9 + rc.k * 1.4) * (0.28 + run * 0.35 + a * 0.7);
      }
      r.headG.rotation.y = sin(t * 2.6) * 0.2 * (1 - a) - a * 0.18;
      f6.jaw.rotation.x = 0.06 + Math.abs(sin(t * 6.5)) * 0.1 + a * 0.42;
      f6.browL.rotation.z = -0.18 - a * 0.28 - rg * 0.15;
      f6.browR.rotation.z = 0.18 + a * 0.28 + rg * 0.15;
    };
  } else if (idx === 7) {
    // 7: ENTIRE AUDIENCE (COLOSSAL LIVING CROWD + #1 FOAM HANDS)
    const core = M(0x1f222c, 0.85, 0.05);
    const jerseys = [
      M(0xe02832, 0.65),
      M(0x1f6be0, 0.65),
      M(0xf0b820, 0.65),
      M(0x28a85a, 0.65),
      M(0xf06820, 0.65),
      M(0x8c38d8, 0.65),
    ];
    const skins = [M(0xf2c8a8, 0.65), M(0xd99b72, 0.65), M(0x8f593c, 0.65), M(0xe8b58a, 0.65)];
    const fmB = M(0x1468e8, 0.78, 0.02);
    const fmR = M(0xe02432, 0.78, 0.02);

    const cloth = M(0xffffff, 0.7);
    cloth.vertexColors = true;
    let fi = 0;
    const addFan = (p, x, y, z, sc = 1, ry = 0) => {
      const k = fi++;
      const jm = jerseys[k % jerseys.length];
      const sm = skins[(k * 3) % skins.length];
      const fg = G(p, x, y, z);
      fg.rotation.y = ry;
      add(fg, bx(0.14 * sc, 0.15 * sc, 0.1 * sc), jm, 0, 0, 0);
      add(fg, sp(0.062 * sc, 8, 6), sm, 0, 0.125 * sc, 0.005 * sc);
      add(fg, bx(0.022 * sc, 0.012 * sc, 0.015 * sc), mBlk, -0.022 * sc, 0.14 * sc, 0.056 * sc, 0, 0, 0.3);
      add(fg, bx(0.022 * sc, 0.012 * sc, 0.015 * sc), mBlk, 0.022 * sc, 0.14 * sc, 0.056 * sc, 0, 0, -0.3);
      add(fg, sp(0.024 * sc, 6, 6), mMth, 0, 0.102 * sc, 0.054 * sc);
      if (k % 2 === 0)
        add(
          fg,
          cy(0.066 * sc, 0.068 * sc, 0.03 * sc, 8),
          jerseys[(k + 2) % jerseys.length],
          0,
          0.172 * sc,
          0.01 * sc,
        );
      for (const s of [-1, 1])
        add(fg, cp(0.018 * sc, 0.08 * sc, 4, 6), sm, s * 0.082 * sc, 0.09 * sc, 0.02 * sc, -0.3, 0, s * 0.35);
      // Each fan dances independently. Bake its fixed features into a single draw.
      const pieces = fg.children.map((o) => {
        o.updateMatrix();
        const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
        geo.applyMatrix4(o.matrix);
        const colors = new Float32Array(geo.attributes.position.count * 3);
        for (let j = 0; j < colors.length; j += 3) o.material.color.toArray(colors, j);
        geo.setAttribute('color', new T.BufferAttribute(colors, 3));
        return geo;
      });
      fg.clear();
      fg.add(new T.Mesh(mergeGeometries(pieces), cloth));
      return fg;
    };

    const makeFoam = (p, s, fm) => {
      const hg = G(p, 0, -0.04, 0.04);
      add(hg, bx(0.28, 0.28, 0.085), fm, 0, -0.14, 0);
      add(hg, cp(0.052, 0.24, 6, 10), fm, -s * 0.075, 0.14, 0);
      for (let k = 0; k < 3; k++) add(hg, bx(0.058, 0.095, 0.095), fm, s * (-0.01 + k * 0.064), -0.01, 0.012);
      add(hg, cp(0.042, 0.1, 4, 8), fm, -s * 0.145, -0.09, 0.02, 0, 0, s * 0.55);
      // Modeled #1 on front of foam hand
      add(hg, bx(0.022, 0.12, 0.018), mWht, -0.055, -0.15, 0.048);
      add(hg, bx(0.022, 0.12, 0.018), mWht, -0.01, -0.15, 0.048);
      add(hg, bx(0.09, 0.02, 0.018), mWht, -0.032, -0.12, 0.048);
      add(hg, bx(0.09, 0.02, 0.018), mWht, -0.032, -0.18, 0.048);
      add(hg, bx(0.036, 0.14, 0.018), mWht, 0.065, -0.15, 0.048);
      add(hg, bx(0.072, 0.024, 0.018), mWht, 0.065, -0.21, 0.048);
      return hg;
    };

    const hips = G(body, 0, 0.88, 0);
    const torso = G(hips, 0, 0.04, 0);
    add(torso, bx(0.68, 0.56, 0.42), core, 0, 0.3, 0);
    // Pack torso with furious shouting mini-fans
    const torsoFans = [];
    for (let row = 0; row < 3; row++) {
      for (let col = -2; col <= 2; col++) {
        torsoFans.push(
          addFan(torso, col * 0.155, 0.12 + row * 0.18, 0.19 - Math.abs(col) * 0.02, 0.95, col * 0.15),
        );
      }
      for (let col = -1; col <= 1; col++) {
        addFan(torso, col * 0.18, 0.14 + row * 0.18, -0.19, 0.95, PI);
      }
    }

    // Legs made of stacked fans + crowd sneakers base at y=0
    const legs = {};
    for (const [k, s] of [
      ['R', -1],
      ['L', 1],
    ]) {
      const u = G(hips, s * 0.21, 0, 0);
      add(u, cy(0.14, 0.13, 0.42, 10), core, 0, -0.21, 0);
      addFan(u, 0, -0.14, 0.1, 0.92, 0);
      addFan(u, s * 0.09, -0.28, 0.04, 0.88, s * 0.6);
      const l = G(u, 0, -0.42, 0);
      add(l, cy(0.13, 0.14, 0.36, 10), core, 0, -0.18, 0);
      addFan(l, 0, -0.16, 0.09, 0.9, 0);
      const f = G(l, 0, -0.36, 0);
      for (const ox of [-0.075, 0.075]) {
        const sf = G(f, ox, 0, 0);
        makeShoe(sf, jerseys[fi++ % jerseys.length], mWht, mBlk, 0);
      }
      legs[k] = { u, l };
    }

    // Massive Crowd Arms ending in Giant #1 Foam Hands
    const arms = {};
    for (const [k, s] of [
      ['R', -1],
      ['L', 1],
    ]) {
      const u = G(torso, s * 0.49, 0.5, 0);
      add(u, cp(0.11, 0.24, 6, 8), core, 0, -0.16, 0);
      addFan(u, s * 0.05, -0.08, 0.08, 0.92, s * 0.4);
      addFan(u, 0, -0.24, 0.07, 0.88, 0);
      const l = G(u, 0, -0.33, 0);
      add(l, cp(0.095, 0.2, 6, 8), core, 0, -0.14, 0);
      addFan(l, 0, -0.14, 0.07, 0.86, 0);
      const h = G(l, 0, -0.26, 0);
      makeFoam(h, s, s > 0 ? fmB : fmR);
      arms[k] = { u, l, h };
    }

    // Superfan Mob Head (central painted face surrounded by screaming mini-fans!)
    const headG = G(torso, 0, 0.8, 0.02);
    head = new T.Object3D();
    head.position.set(0, 0, 0.12);
    headG.add(head);
    add(headG, sp(0.22, 14, 12), skins[0], 0, 0, 0);
    // Split red/blue stadium face-paint cheeks
    add(headG, bx(0.11, 0.24, 0.14), fmR, -0.1, 0.01, 0.11);
    add(headG, bx(0.11, 0.24, 0.14), fmB, 0.1, 0.01, 0.11);
    const f7 = makeFace(headG, {
      skin: skins[0],
      brow: mBlk,
      fz: 0.2,
      browH: 0.036,
      browTilt: -0.35,
      teeth: 6,
      mw: 0.17,
    });
    // Crown of furious mini-fans chanting around the head
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * PI * 2;
      addFan(headG, cos(ang) * 0.21, 0.16 + sin(ang) * 0.04, sin(ang) * 0.16 - 0.04, 0.78, ang * 0.3);
    }

    animate = (t = 0, speed = 0, attack = 0, phase = 1) => {
      const spv = cl(speed, 0, 9),
        w = spv / 9,
        run = cl(spv * 0.45, 0, 1);
      const a = cl(attack, 0, 1),
        ph = cl(Math.round(phase), 1, 3),
        rg = (ph - 1) * 0.5;
      const cyc = t * (4.8 + w * 4.5);
      const st = sin(cyc) * run;
      hips.position.y = 0.88 + Math.abs(sin(cyc)) * 0.055 * run + Math.abs(sin(t * 4.4)) * 0.025;
      hips.position.z = a * 0.16;
      torso.rotation.x = 0.05 + run * 0.14 + a * 0.26;
      torso.rotation.z = sin(cyc) * 0.09 * run;
      legs.L.u.rotation.x = -st * 0.55 - a * 0.16;
      legs.R.u.rotation.x = st * 0.55 + a * 0.16;
      legs.L.l.rotation.x = cl(st * 0.6 + 0.12, 0.06, 0.95);
      legs.R.l.rotation.x = cl(-st * 0.6 + 0.12, 0.06, 0.95);
      // Living stadium wave in chest fans + giant #1 foam finger pumps/smash!
      for (let k = 0; k < torsoFans.length; k++) {
        torsoFans[k].position.z = 0.18 + sin(t * (6 + rg * 4) + k * 0.8) * (0.02 + a * 0.035);
      }
      const pumpL = sin(t * (5.2 + rg * 3)) * 0.28;
      const pumpR = sin(t * (5.2 + rg * 3) + 1.4) * 0.28;
      arms.L.u.rotation.set(-1.35 + pumpL - sin(a * PI) * 1.15 + a * 0.65, 0, 0.32 + a * 0.2);
      arms.R.u.rotation.set(-1.35 + pumpR - sin(a * PI) * 1.15 + a * 0.65, 0, -0.32 - a * 0.2);
      arms.L.l.rotation.x = -0.65 + a * 0.4;
      arms.R.l.rotation.x = -0.65 + a * 0.4;
      headG.rotation.x = -0.05 - a * 0.16 + sin(t * 9) * (0.04 + a * 0.06);
      f7.jaw.rotation.x = 0.2 + Math.abs(sin(t * 7.5)) * 0.2 + a * 0.55;
      f7.browL.rotation.z = -0.34 - a * 0.25 - rg * 0.15;
      f7.browR.rotation.z = 0.34 + a * 0.25 + rg * 0.15;
    };
  } else {
    // 8: SILENT PARTNER (EERIE PURPLE FLOATING CLOAK GHOST + GLOWING EYES + SPECTRAL CHAINS)
    const clk = M(0x3a1760, 0.68, 0.14);
    const dkClk = M(0x1f0b38, 0.78, 0.1);
    const voidM = M(0x090410, 0.95, 0);
    const glowV = M(0xd65cff, 0.15, 0.1, 0xc030ff, 1.8);
    const glowC = M(0x52f2ff, 0.15, 0.1, 0x22d8ff, 1.5);
    const gHand = M(0xceb4f2, 0.35, 0.12, 0x7a38cc, 0.55, 0.88);
    const chnM = M(0x7c4dff, 0.25, 0.65, 0x6030ff, 1.1);

    const ghost = G(body, 0, 0.12, 0);
    const torso = G(ghost, 0, 0.82, 0);
    // Layered floating purple cloak & glowing ethereal core
    add(torso, cy(0.24, 0.36, 0.88, 14), clk, 0, 0.16, 0);
    add(torso, sp(0.18, 12, 10), glowV, 0, 0.32, 0.1, 0, 0, 0, 0.8, 1.2, 0.6);
    // Broad sculpted cloak mantle + arcane gold clasps
    add(torso, cy(0.46, 0.52, 0.22, 14), dkClk, 0, 0.52, -0.02, 0, 0, 0, 1.05, 1, 0.74);
    add(torso, tr(0.26, 0.028, 8, 16), mGld, 0, 0.58, 0.02, PI / 2 + 0.18, 0, 0);
    // 6 Articulated tattered cloak hems hanging cleanly above y=0
    const hems = [];
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * PI * 2;
      const hm = G(torso, cos(ang) * 0.32, -0.26, sin(ang) * 0.28);
      add(hm, cn(0.13, 0.54, 6), k % 2 ? clk : dkClk, 0, -0.25, 0, PI, 0, 0, 1, 1, 0.45);
      hems.push({ hm, k, ang });
    }

    // Deep Purple Hood, Void Face, Glowing Slanted Eyes, Spectral Fangs
    const headG = G(torso, 0, 0.8, 0.02);
    head = new T.Object3D();
    head.position.set(0, 0, 0.1);
    headG.add(head);
    add(headG, sp(0.23, 14, 12), clk, 0, 0.04, -0.02, 0, 0, 0, 1.04, 1.12, 0.81);
    add(headG, cn(0.19, 0.34, 10), clk, 0, 0.22, -0.14, -0.68, 0, 0);
    add(headG, tr(0.205, 0.032, 8, 18), mGld, 0, 0.02, 0.12, 0, 0, 0);
    add(headG, sp(0.17, 12, 10), voidM, 0, 0.01, 0.105);

    const browL = G(headG, 0.075, 0.088, 0.261);
    const browR = G(headG, -0.075, 0.088, 0.261);
    for (const s of [-1, 1]) {
      add(headG, sp(0.036, 10, 8), glowC, s * 0.072, 0.035, 0.264, 0, 0, -s * 0.28, 1.35, 0.58, 0.45);
      add(headG, sp(0.016, 8, 6), mEyeG, s * 0.072, 0.035, 0.281);
      add(s > 0 ? browL : browR, bx(0.095, 0.016, 0.02), glowV, 0, 0, 0, 0, 0, -s * 0.35);
    }
    const jaw = G(headG, 0, -0.065, 0.157);
    for (let k = -2; k <= 2; k++) {
      add(headG, cn(0.013, 0.036, 5), glowV, k * 0.032, -0.052, 0.271, PI, 0, 0);
      add(jaw, cn(0.011, 0.03, 5), glowC, k * 0.03, -0.015, 0.11);
    }

    // Wide Bell Sleeves + Floating Skeletal Spectral Hands
    const arms = {};
    for (const [k, s] of [
      ['R', -1],
      ['L', 1],
    ]) {
      const u = G(torso, s * 0.46, 0.5, 0);
      add(u, cy(0.09, 0.15, 0.36, 10), clk, 0, -0.18, 0);
      const l = G(u, 0, -0.32, 0);
      add(l, cy(0.12, 0.18, 0.28, 10), dkClk, 0, -0.12, 0);
      const h = G(l, 0, -0.32, 0.02);
      makeHand(h, s, gHand, { claw: 1, clawM: glowC, open: 1, scale: 1.12 });
      add(h, sp(0.032, 8, 6), glowV, 0, -0.04, 0.035);
      arms[k] = { u, l, h };
    }

    // Twin Articulated Multi-Link Spectral Chains with Ghostly Shackles
    const chains = [];
    for (const s of [-1, 1]) {
      const c1 = G(torso, s * 0.4, 0.42, 0.12);
      let prev = c1;
      const segs = [c1];
      for (let k = 0; k < 5; k++) {
        const sg = G(prev, 0, k === 0 ? 0 : -0.17, 0);
        add(sg, tr(0.056, 0.016, 6, 12), k % 2 ? chnM : glowC, 0, -0.085, 0, 0, k % 2 ? PI / 2 : 0, 0);
        if (k === 4) {
          add(sg, tr(0.095, 0.022, 8, 14), chnM, 0, -0.2, 0, PI / 2, 0, 0);
          add(sg, cn(0.055, 0.16, 6), glowV, 0, -0.28, 0, PI, 0, 0);
        }
        segs.push(sg);
        prev = sg;
      }
      chains.push({ s, segs });
    }

    animate = (t = 0, speed = 0, attack = 0, phase = 1) => {
      const spv = cl(speed, 0, 9),
        w = spv / 9,
        run = cl(spv * 0.45, 0, 1);
      const a = cl(attack, 0, 1),
        ph = cl(Math.round(phase), 1, 3),
        rg = (ph - 1) * 0.5;
      ghost.position.y = 0.14 + sin(t * (2.3 + rg)) * 0.065 + a * 0.16;
      ghost.position.z = a * 0.18;
      torso.rotation.x = 0.04 + run * 0.34 - a * 0.12;
      torso.rotation.y = sin(t * 1.4) * 0.14 * (1 - a);
      for (const h of hems) {
        const wave = sin(t * (3.6 + w * 4) + h.k * 1.1);
        h.hm.rotation.x = run * 0.48 + wave * (0.14 + a * 0.25) - a * 0.2;
        h.hm.rotation.z = cos(t * 3.1 + h.k) * (0.12 + a * 0.22);
      }
      for (const [k, s] of [
        ['R', -1],
        ['L', 1],
      ]) {
        arms[k].u.rotation.set(-0.42 + sin(t * 2.5 + s) * 0.18 - a * 1.15, 0, s * (0.28 + a * 0.42));
        arms[k].l.rotation.x = -0.68 + cos(t * 2.9 + s) * 0.16 + a * 0.5;
        arms[k].h.position.y = -0.32 + sin(t * 4.2 + s) * 0.025;
        arms[k].h.rotation.y = sin(t * 3 + s) * 0.25;
      }
      for (const ch of chains) {
        for (let k = 0; k < ch.segs.length; k++) {
          const sg = ch.segs[k];
          sg.rotation.x =
            k === 0 ? -0.15 + run * 0.45 - a * 1.45 : sin(t * (4.5 + rg * 2.5) - k * 0.7) * (0.18 + a * 0.35);
          sg.rotation.z = ch.s * (k === 0 ? 0.24 + a * 0.35 : cos(t * 3.8 - k * 0.8) * (0.16 + a * 0.25));
        }
      }
      headG.rotation.x = -run * 0.22 - a * 0.15;
      headG.rotation.y = sin(t * 1.8) * 0.18 * (1 - a);
      jaw.rotation.x = 0.05 + a * 0.58 + rg * 0.14;
      browL.rotation.z = -0.32 - a * 0.28 - rg * 0.15;
      browR.rotation.z = 0.32 + a * 0.28 + rg * 0.15;
    };
  }

  animate(0, 0, 0, 1);
  return { root, head, animate };
}
