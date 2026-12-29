import { group, shape } from './tour.js';

const S = Math.sin,
  C = Math.cos,
  PI = Math.PI,
  A = Math.abs;
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const sh = (p, c, x, y, z, w, h, d, t = 0, rx = 0, ry = 0, rz = 0) => {
  const m = shape(p, c, x, y, z, w, h, d, t);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  return m;
};
const blk = (t, o = 0) => {
  const p = (t + o) % 3.3;
  return p > 3.15 ? S(((p - 3.15) / 0.15) * PI) : 0;
};

function mkEye(p, x, y, z, s = 1, bc = '#222228', ic = '#141720', sc = '#f8fafc') {
  const g = group(p, x, y, z);
  sh(g, sc, 0, 0, 0, 0.36 * s, 0.4 * s, 0.24 * s, 1);
  const pup = group(g, 0, 0, 0.1 * s);
  sh(pup, ic, 0, 0, 0, 0.18 * s, 0.2 * s, 0.1 * s, 1);
  sh(pup, '#ffffff', 0.05 * s, 0.06 * s, 0.04 * s, 0.06 * s, 0.06 * s, 0.04 * s, 1);
  const brow = group(g, 0, 0.22 * s, 0.08 * s);
  sh(brow, bc, 0, 0, 0, 0.44 * s, 0.1 * s, 0.14 * s, 0);
  return { g, pup, brow, s };
}

function mkEyes(p, y, z, sep, s = 1, bc = '#222228', ic = '#141720', sc = '#f8fafc') {
  const L = mkEye(p, -sep, y, z, s, bc, ic, sc);
  const R = mkEye(p, sep, y, z, s, bc, ic, sc);
  return {
    L,
    R,
    set(lx, ly, ang, bl = 0, wide = 1) {
      const sy = Math.max(0.08, (1 - bl) * wide);
      L.g.scale.y = R.g.scale.y = sy;
      L.pup.position.set(lx * 0.08 * s, ly * 0.08 * s, 0.1 * s);
      R.pup.position.set(lx * 0.08 * s, ly * 0.08 * s, 0.1 * s);
      L.brow.rotation.z = -ang;
      R.brow.rotation.z = ang;
      L.brow.position.y = R.brow.position.y = (0.22 - ang * 0.11) * s;
    },
  };
}

function mkLeg(p, x, hipY, z, c1, c2, shoeC, w = 0.36, shoeH = 0.24) {
  const u = group(p, x, hipY, z);
  const usable = Math.max(0.4, hipY - shoeH);
  const l1 = usable * 0.52,
    l2 = usable * 0.48;
  sh(u, c1, 0, -l1 * 0.5, 0, w, l1, w, 0);
  sh(u, c2, 0, -l1, 0, w * 0.95, w * 0.85, w * 0.95, 1);
  const l = group(u, 0, -l1, 0);
  sh(l, c2, 0, -l2 * 0.5, 0, w * 0.88, l2, w * 0.88, 0);
  const foot = group(l, 0, -l2, 0);
  sh(foot, shoeC, 0, -shoeH * 0.5, w * 0.35, w * 1.12, shoeH, w * 1.65, 0);
  sh(foot, shoeC, 0, -shoeH * 0.42, w * 1.05, w * 1.05, shoeH * 0.86, w * 0.55, 1);
  return { u, l, foot };
}

function mkArm(p, x, y, z, c1, c2, handC, l1 = 0.72, l2 = 0.68, w = 0.3) {
  const u = group(p, x, y, z);
  sh(u, c1, 0, 0, 0, w * 1.15, w * 1.15, w * 1.15, 1);
  sh(u, c1, 0, -l1 * 0.5, 0, w, l1, w, 0);
  sh(u, c2, 0, -l1, 0, w * 0.95, w * 0.95, w * 0.95, 1);
  const l = group(u, 0, -l1, 0);
  sh(l, c2, 0, -l2 * 0.5, 0, w * 0.88, l2, w * 0.88, 0);
  const h = group(l, 0, -l2, 0);
  sh(h, handC, 0, -w * 0.35, 0, w * 1.25, w * 1.15, w * 1.15, 1);
  return { u, l, h };
}

function stride(L, R, ph, amp) {
  const a = S(ph) * amp,
    b = S(ph + PI) * amp;
  L.u.rotation.x = -a;
  L.l.rotation.x = Math.max(0, a * 1.15);
  R.u.rotation.x = -b;
  R.l.rotation.x = Math.max(0, b * 1.15);
}

function buildDMV(root) {
  const lL = mkLeg(root, -0.78, 1.25, 0, '#5a6370', '#48505c', '#23262e', 0.42);
  const lR = mkLeg(root, 0.78, 1.25, 0, '#5a6370', '#48505c', '#23262e', 0.42);
  const body = group(root, 0, 1.25, 0);
  sh(body, '#c7c2b6', 0, 0.14, 0.15, 3.1, 0.28, 2.2, 0);
  sh(body, '#dbd6c9', 0, 0.36, 0.08, 2.9, 0.2, 2.0, 0);
  sh(body, '#e6e1d3', 0, 1.38, -0.1, 2.65, 1.85, 1.65, 0);
  for (let i = 0; i < 4; i++) {
    const cx = -1.14 + i * 0.76;
    sh(body, '#cfc9ba', cx, 0.54, 0.84, 0.34, 0.16, 0.34, 0);
    sh(body, '#f4f0e4', cx, 1.38, 0.84, 0.24, 1.54, 0.24, 0);
    sh(body, '#cfc9ba', cx, 2.22, 0.84, 0.36, 0.16, 0.36, 0);
  }
  const jaw = group(body, 0, 0.52, 0.75);
  sh(jaw, '#2a3340', 0, 0.46, 0, 0.82, 0.92, 0.18, 0);
  sh(jaw, '#7ec2e8', -0.18, 0.48, 0.06, 0.32, 0.72, 0.08, 0);
  sh(jaw, '#7ec2e8', 0.18, 0.48, 0.06, 0.32, 0.72, 0.08, 0);
  sh(jaw, '#d4af37', 0, 0.48, 0.11, 0.08, 0.34, 0.06, 0);
  sh(body, '#d6d0c2', 0, 2.48, 0.05, 3.05, 0.42, 2.05, 0);
  sh(body, '#1d222b', 0, 2.48, 1.08, 1.65, 0.28, 0.08, 0);
  const leds = [];
  for (let i = 0; i < 5; i++)
    leds.push(sh(body, '#ef4444', -0.56 + i * 0.28, 2.48, 1.14, 0.16, 0.16, 0.06, 0));
  sh(body, '#ded8c8', 0, 2.98, 0.05, 3.15, 0.65, 1.95, 3);
  sh(body, '#c8c0ae', 0, 2.95, 0.82, 0.55, 0.55, 0.16, 1);
  sh(body, '#948d7e', 0, 3.45, 0.05, 0.68, 0.36, 0.68, 1);
  const flag = group(body, 0, 3.62, 0.05);
  sh(flag, '#b8b1a3', 0, 0.18, 0, 0.07, 0.38, 0.07, 0);
  sh(flag, '#dc2626', 0.2, 0.26, 0, 0.38, 0.2, 0.05, 0);
  const eyes = mkEyes(body, 1.9, 0.86, 0.52, 1.15, '#8c8678', '#1f2937');
  const aL = mkArm(body, -1.52, 1.85, 0.1, '#cfc9ba', '#b8b1a3', '#ebe6d8', 0.68, 0.62, 0.28);
  sh(aL.h, '#9a6b3f', 0, -0.05, 0.28, 0.56, 0.72, 0.08, 0);
  sh(aL.h, '#ffffff', 0, -0.04, 0.33, 0.46, 0.58, 0.04, 0);
  const tkt = group(aL.h, 0.16, -0.32, 0.34);
  sh(tkt, '#fde68a', 0, -0.22, 0, 0.22, 0.48, 0.04, 0);
  const aR = mkArm(body, 1.52, 1.85, 0.1, '#cfc9ba', '#b8b1a3', '#ebe6d8', 0.68, 0.62, 0.28);
  const stamp = group(aR.h, 0, -0.1, 0.32);
  sh(stamp, '#7f1d1d', 0, 0.25, 0, 0.26, 0.48, 0.26, 1);
  sh(stamp, '#b91c1c', 0, -0.05, 0, 0.66, 0.2, 0.42, 0);
  sh(stamp, '#ef4444', 0, -0.17, 0, 0.62, 0.08, 0.38, 0);
  return (t, rage) => {
    const r = cl(rage, 0, 1),
      spd = 2.6 + r * 3.8;
    stride(lL, lR, t * spd, 0.36 + r * 0.28);
    body.position.y = 1.25 + A(S(t * spd)) * (0.1 + r * 0.12);
    body.rotation.z = S(t * spd) * (0.06 + r * 0.06);
    body.rotation.y = C(t * spd * 0.5) * 0.08;
    const slam = Math.pow(Math.max(0, S(t * (2.2 + r * 4.5))), 4);
    aR.u.rotation.x = -0.75 - slam * (0.9 + r * 0.5);
    aR.l.rotation.x = -0.55 + slam * 0.65;
    aL.u.rotation.x = -0.55 + S(t * 2) * 0.12;
    aL.l.rotation.x = -0.7;
    tkt.rotation.x = S(t * (5 + r * 9)) * (0.25 + r * 0.35);
    jaw.scale.y = 1 + A(S(t * (3 + r * 9))) * (0.12 + r * 0.28);
    flag.rotation.y = S(t * (4 + r * 8)) * 0.45;
    for (let i = 0; i < leds.length; i++)
      leds[i].scale.y = Math.floor(t * (3 + r * 12) + i) % 3 === 0 ? 1.4 : 0.45;
    eyes.set(S(t * 1.4) * (0.6 - r * 0.4), -0.25 + r * 0.35, -0.18 + r * 0.62, blk(t, 0.4), 0.72 + r * 0.38);
  };
}

function buildAmalgam(root) {
  const lL = mkLeg(root, -0.68, 1.25, 0, '#64748b', '#94a3b8', '#475569', 0.38);
  const lR = mkLeg(root, 0.68, 1.25, 0, '#2563eb', '#1e293b', '#ef4444', 0.36);
  const body = group(root, 0, 1.25, 0);
  sh(body, '#475569', 0, 1.25, 0, 1.9, 2.0, 1.5, 1);
  const mainH = group(body, 0, 2.85, 0.08);
  sh(mainH, '#f1c29b', 0, 0, 0, 1.05, 1.0, 0.98, 1);
  sh(mainH, '#64748b', 0, 0.25, -0.02, 1.15, 0.68, 1.08, 1);
  sh(mainH, '#cbd5e1', 0, 0.35, 0.5, 0.22, 0.48, 0.14, 0);
  sh(mainH, '#fef3c7', -0.68, 0.56, 0.02, 0.24, 0.7, 0.24, 3, 0, 0, 0.72);
  sh(mainH, '#fef3c7', 0.68, 0.56, 0.02, 0.24, 0.7, 0.24, 3, 0, 0, -0.72);
  const mainE = mkEyes(mainH, -0.02, 0.45, 0.23, 0.85, '#7c2d12', '#1e1b4b');
  sh(mainH, '#9a3412', 0, -0.26, 0.46, 0.66, 0.16, 0.16, 0);
  const astro = group(body, -1.08, 2.08, 0.25);
  sh(astro, '#e2e8f0', 0, 0, 0, 0.96, 0.96, 0.94, 1);
  sh(astro, '#f59e0b', 0, 0.02, 0.34, 0.7, 0.54, 0.38, 1);
  const astroE = mkEyes(astro, 0.04, 0.5, 0.16, 0.52, '#78350f', '#0f172a');
  const knight = group(body, 1.08, 2.05, 0.25);
  sh(knight, '#94a3b8', 0, 0, 0, 0.82, 0.96, 0.82, 0);
  sh(knight, '#1e293b', 0, 0.06, 0.42, 0.58, 0.16, 0.08, 0);
  sh(knight, '#dc2626', 0, 0.68, -0.05, 0.28, 0.56, 0.52, 3);
  const knightE = mkEyes(knight, 0.06, 0.44, 0.16, 0.42, '#334155', '#facc15', '#fef08a');
  const chestF = group(body, 0, 1.38, 0.74);
  sh(chestF, '#f8fafc', 0, 0.08, 0, 0.92, 0.82, 0.62, 1);
  sh(chestF, '#ef4444', 0, 0.38, 0.04, 0.96, 0.24, 0.66, 0);
  const chestJaw = sh(chestF, '#e2e8f0', 0, -0.34, 0.1, 0.66, 0.26, 0.44, 0);
  const chestE = mkEyes(chestF, 0.06, 0.28, 0.2, 0.68, '#1e293b', '#0f172a');
  const wiz = group(body, -0.82, 0.72, 0.58);
  sh(wiz, '#fcd34d', 0, 0, 0, 0.72, 0.68, 0.68, 1);
  sh(wiz, '#7c3aed', 0, 0.58, 0, 0.86, 0.82, 0.86, 3);
  const wizE = mkEyes(wiz, -0.02, 0.31, 0.14, 0.48, '#4c1d95', '#111827');
  const cap = group(body, 0.82, 0.72, 0.58);
  sh(cap, '#86efac', 0, 0, 0, 0.74, 0.68, 0.68, 1);
  sh(cap, '#16a34a', 0, 0.28, 0.08, 0.8, 0.24, 0.88, 0);
  const capE = mkEyes(cap, -0.02, 0.31, 0.14, 0.48, '#14532d', '#111827');
  const aL = mkArm(body, -1.48, 1.55, 0, '#64748b', '#94a3b8', '#cbd5e1', 0.68, 0.62, 0.3);
  const aR = mkArm(body, 1.48, 1.55, 0, '#0ea5e9', '#38bdf8', '#22d3ee', 0.68, 0.62, 0.3);
  return (t, rage) => {
    const r = cl(rage, 0, 1),
      spd = 3.2 + r * 4.5;
    stride(lL, lR, t * spd, 0.44 + r * 0.25);
    body.position.y = 1.25 + A(S(t * spd)) * 0.15;
    body.rotation.z = S(t * spd) * (0.09 + r * 0.08);
    mainH.rotation.set(S(t * 2.5) * 0.14, C(t * 1.9) * (0.3 - r * 0.2), S(t * 3.1) * 0.12);
    astro.rotation.set(S(t * 3.3 + 1) * 0.2, S(t * 2.4) * (0.45 - r * 0.3), C(t * 2.1) * 0.16);
    knight.rotation.set(C(t * 3.1) * 0.2, C(t * 2.6 + 2) * (0.45 - r * 0.3), S(t * 2.8) * 0.14);
    wiz.rotation.y = S(t * 3.7 + 1.5) * (0.5 - r * 0.35);
    cap.rotation.y = C(t * 4.1 + 0.4) * (0.5 - r * 0.35);
    chestJaw.position.y = -0.34 - A(S(t * (7 + r * 11))) * (0.1 + r * 0.12);
    aL.u.rotation.set(-0.6 - S(t * (4 + r * 6)) * 0.6, 0, 0.25);
    aR.u.rotation.set(-0.6 + S(t * (4.7 + r * 6)) * 0.6, 0, -0.25);
    aL.l.rotation.x = -0.7;
    aR.l.rotation.x = -0.8;
    const ang = 0.2 + r * 0.55;
    mainE.set(S(t * 2), C(t * 1.7) * 0.4, ang, blk(t, 0.2));
    astroE.set(C(t * 3), S(t * 2.2) * 0.5, ang * 0.7, blk(t, 1.1));
    knightE.set(S(t * 2.7), 0, ang, blk(t, 2.0));
    chestE.set(S(t * 4), S(t * 3) * 0.4, ang * 1.1, blk(t, 0.7), 1.15);
    wizE.set(C(t * 3.4), 0.2, ang * 0.6, blk(t, 1.6));
    capE.set(S(t * 3.8), -0.2, ang * 0.8, blk(t, 2.4));
  };
}

function buildBaby(root) {
  const lL = mkLeg(root, -0.62, 1.0, 0.05, '#f6b89e', '#f6b89e', '#f1a98c', 0.46, 0.2);
  const lR = mkLeg(root, 0.62, 1.0, 0.05, '#f6b89e', '#f6b89e', '#f1a98c', 0.46, 0.2);
  const body = group(root, 0, 1.0, 0);
  sh(body, '#f8fafc', 0, 0.36, 0, 1.95, 0.92, 1.62, 1);
  sh(body, '#facc15', 0.52, 0.48, 0.76, 0.34, 0.14, 0.12, 2);
  sh(body, '#f6b89e', 0, 1.12, 0.05, 1.72, 1.28, 1.48, 1);
  const head = group(body, 0, 2.52, 0.1);
  sh(head, '#f6b89e', 0, 0, 0, 2.05, 1.92, 1.9, 1);
  sh(head, '#f1a98c', -1.04, 0.04, 0, 0.34, 0.44, 0.24, 1);
  sh(head, '#f1a98c', 1.04, 0.04, 0, 0.34, 0.44, 0.24, 1);
  sh(head, '#fb7185', -0.58, -0.22, 0.82, 0.42, 0.28, 0.18, 1);
  sh(head, '#fb7185', 0.58, -0.22, 0.82, 0.42, 0.28, 0.18, 1);
  const curl = group(head, 0, 0.96, 0.12);
  sh(curl, '#d97706', 0, 0.22, 0, 0.42, 0.44, 0.22, 2);
  const mouth = group(head, 0, -0.46, 0.88);
  sh(mouth, '#7f1d1d', 0, 0, 0, 0.76, 0.42, 0.22, 1);
  sh(mouth, '#ffffff', 0.08, 0.12, 0.08, 0.18, 0.16, 0.08, 0);
  const paci = group(head, 0.34, -0.82, 0.84);
  sh(paci, '#38bdf8', 0, 0, 0, 0.38, 0.28, 0.16, 1);
  sh(paci, '#bae6fd', 0, -0.14, 0.08, 0.24, 0.24, 0.1, 2);
  const eyes = mkEyes(head, 0.16, 0.88, 0.42, 1.15, '#92400e', '#1e3a8a');
  const aL = mkArm(body, -1.02, 1.48, 0.08, '#f6b89e', '#f6b89e', '#f6b89e', 0.58, 0.54, 0.38);
  const aR = mkArm(body, 1.02, 1.48, 0.08, '#f6b89e', '#f6b89e', '#f6b89e', 0.58, 0.54, 0.38);
  const house = group(aR.h, 0.2, 0.25, 0.22);
  sh(house, '#fef3c7', 0, 0, 0, 1.05, 0.82, 0.92, 0);
  sh(house, '#dc2626', 0, 0.68, 0, 1.24, 0.62, 1.12, 3);
  sh(house, '#991b1b', 0.34, 0.78, -0.15, 0.2, 0.44, 0.2, 0);
  sh(house, '#92400e', 0, -0.18, 0.47, 0.24, 0.44, 0.06, 0);
  sh(house, '#facc15', -0.32, 0.12, 0.47, 0.22, 0.22, 0.06, 0);
  sh(house, '#facc15', 0.32, 0.12, 0.47, 0.22, 0.22, 0.06, 0);
  return (t, rage) => {
    const r = cl(rage, 0, 1),
      spd = 4.2 + r * 5.2;
    stride(lL, lR, t * spd, 0.58 + r * 0.28);
    body.position.y = 1.0 + A(S(t * spd)) * (0.16 + r * 0.18);
    body.rotation.z = S(t * spd) * (0.12 + r * 0.1);
    head.rotation.set(
      S(t * spd * 2) * (0.06 + r * 0.12),
      S(t * (3 + r * 8)) * (0.1 + r * 0.14),
      S(t * spd) * 0.1,
    );
    curl.rotation.z = S(t * (7 + r * 10)) * (0.28 + r * 0.35);
    mouth.scale.set(1 + r * 0.28, 0.85 + A(S(t * (5 + r * 9))) * (0.45 + r * 0.55), 1);
    paci.rotation.z = S(t * (6 + r * 10)) * 0.55;
    aL.u.rotation.set(-0.9 - S(t * spd) * 0.65, 0, 0.42);
    aL.l.rotation.x = -0.85;
    aR.u.rotation.set(-1.65 - S(t * (3.6 + r * 5.5)) * (0.65 + r * 0.45), 0, -0.38);
    aR.l.rotation.x = -0.55;
    house.rotation.set(S(t * (5 + r * 8)) * 0.22, C(t * 3) * 0.25, S(t * (6 + r * 7)) * 0.28);
    eyes.set(S(t * 2.5) * 0.35, 0.1, 0.45 + r * 0.38, blk(t, 0.5), 1.05 + r * 0.2);
  };
}

function buildSurgeon(root) {
  const lL = mkLeg(root, -0.56, 1.3, 0, '#0f766e', '#0d9488', '#1e293b', 0.38, 0.28);
  const lR = mkLeg(root, 0.56, 1.3, 0, '#0f766e', '#0d9488', '#1e293b', 0.38, 0.28);
  const body = group(root, 0, 1.3, 0);
  sh(body, '#14b8a6', 0, 1.02, 0, 1.68, 1.88, 1.1, 0);
  sh(body, '#f8fafc', -0.46, 0.96, 0.54, 0.52, 1.72, 0.14, 0);
  sh(body, '#f8fafc', 0.46, 0.96, 0.54, 0.52, 1.72, 0.14, 0);
  sh(body, '#ef4444', 0.46, 1.36, 0.63, 0.28, 0.1, 0.04, 0);
  sh(body, '#ef4444', 0.46, 1.36, 0.63, 0.1, 0.28, 0.04, 0);
  const head = group(body, 0, 2.68, 0.04);
  sh(head, '#84cc16', 0, 0, 0, 1.24, 1.32, 1.12, 0);
  sh(head, '#1f2937', 0, 0.72, 0, 1.28, 0.24, 1.16, 0);
  const boltL = sh(head, '#94a3b8', -0.78, -0.42, 0, 0.36, 0.18, 0.18, 0);
  const boltR = sh(head, '#94a3b8', 0.78, -0.42, 0, 0.36, 0.18, 0.18, 0);
  sh(head, '#1f2937', 0, 0.32, 0.57, 0.86, 0.07, 0.05, 0);
  const mirror = group(head, 0.22, 0.52, 0.6);
  sh(mirror, '#cbd5e1', 0, 0, 0, 0.46, 0.46, 0.08, 2);
  sh(mirror, '#e0f2fe', 0, 0, 0, 0.32, 0.32, 0.06, 1);
  sh(head, '#bae6fd', 0, -0.34, 0.58, 0.92, 0.42, 0.14, 0);
  const eyeL = mkEye(head, -0.28, 0.06, 0.56, 1.18, '#1f2937', '#111827');
  const eyeR = mkEye(head, 0.28, 0.08, 0.56, 0.82, '#1f2937', '#111827');
  const aL = mkArm(body, -1.02, 1.66, 0.05, '#f8fafc', '#84cc16', '#38bdf8', 0.68, 0.66, 0.3);
  const syr = group(aL.h, 0, -0.1, 0.42, 0);
  sh(syr, '#e0f2fe', 0, 0, 0.1, 0.26, 0.26, 0.92, 0);
  sh(syr, '#a3e635', 0, 0, 0.12, 0.2, 0.2, 0.66, 0);
  sh(syr, '#cbd5e1', 0, 0, 0.74, 0.06, 0.06, 0.45, 3, PI / 2, 0, 0);
  const plung = sh(syr, '#ef4444', 0, 0, -0.52, 0.22, 0.22, 0.34, 0);
  const aR = mkArm(body, 1.02, 1.66, 0.05, '#f8fafc', '#84cc16', '#38bdf8', 0.68, 0.66, 0.3);
  const scalp = group(aR.h, 0, -0.08, 0.42);
  sh(scalp, '#64748b', 0, 0, 0, 0.14, 0.14, 0.66, 0);
  sh(scalp, '#f1f5f9', 0, 0.02, 0.62, 0.06, 0.22, 0.72, 3, PI / 2, 0, 0);
  const bL = mkArm(body, -0.96, 1.98, -0.35, '#475569', '#64748b', '#94a3b8', 0.7, 0.65, 0.22);
  sh(bL.h, '#cbd5e1', 0, 0, 0.38, 0.12, 0.12, 0.7, 0);
  sh(bL.h, '#ef4444', 0, 0, 0.75, 0.48, 0.22, 0.22, 3, 0, 0, PI / 2);
  const bR = mkArm(body, 0.96, 1.98, -0.35, '#475569', '#64748b', '#94a3b8', 0.7, 0.65, 0.22);
  const saw = group(bR.h, 0, 0, 0.45);
  sh(saw, '#e2e8f0', 0, 0, 0.25, 0.08, 0.28, 0.96, 0);
  for (let i = 0; i < 4; i++) sh(saw, '#94a3b8', 0, -0.18, -0.05 + i * 0.22, 0.08, 0.14, 0.12, 3, PI, 0, 0);
  return (t, rage) => {
    const r = cl(rage, 0, 1),
      spd = 2.8 + r * 4.2;
    stride(lL, lR, t * spd, 0.32 + r * 0.22);
    body.position.y = 1.3 + A(S(t * spd)) * 0.1;
    body.rotation.z = S(t * spd) * 0.08;
    const j = S(t * (18 + r * 26)) * (0.02 + r * 0.07);
    head.rotation.set(0.08 + j, S(t * 2.1) * 0.2, -0.08 + j * 1.4);
    boltL.position.x = -0.78 - A(j);
    boltR.position.x = 0.78 + A(j);
    mirror.rotation.y = S(t * 4) * 0.35;
    aR.u.rotation.set(-0.9 - S(t * (3.5 + r * 6)) * 0.65, 0, -0.2);
    aR.l.rotation.x = -0.6;
    aL.u.rotation.set(-1.1 + C(t * (3 + r * 5)) * 0.35, 0, 0.2);
    aL.l.rotation.x = -0.7;
    plung.position.z = -0.45 - S(t * (5 + r * 11)) * 0.18;
    bL.u.rotation.set(-2.2 + S(t * (4 + r * 7)) * 0.45, 0, 0.65);
    bL.l.rotation.x = -0.5;
    bR.u.rotation.set(-2.1 + C(t * (5 + r * 8)) * 0.4, 0, -0.65);
    bR.l.rotation.x = -0.5;
    saw.position.z = 0.45 + S(t * (14 + r * 22)) * 0.14;
    eyeL.pup.position.set(S(t * 5) * 0.08, C(t * 4) * 0.08, 0.12);
    eyeR.pup.position.set(C(t * 6) * 0.06, S(t * 7) * 0.06, 0.08);
    eyeL.brow.rotation.z = -(0.15 + r * 0.5);
    eyeR.brow.rotation.z = 0.35 + r * 0.4;
    eyeL.g.scale.y = 1 - blk(t, 0.3);
    eyeR.g.scale.y = 0.72 + S(t * (9 + r * 14)) * 0.16;
  };
}

function buildOrrery(root) {
  const lL = mkLeg(root, -0.62, 1.2, 0, '#b45309', '#d97706', '#78350f', 0.26, 0.2);
  const lR = mkLeg(root, 0.62, 1.2, 0, '#b45309', '#d97706', '#78350f', 0.26, 0.2);
  const core = group(root, 0, 2.85, 0);
  sh(core, '#92400e', 0, -1.25, 0, 0.64, 0.85, 0.64, 0);
  sh(core, '#f59e0b', 0, 0, 0, 1.38, 1.38, 1.34, 1);
  sh(core, '#b45309', 0, 1.62, 0, 0.24, 0.9, 0.24, 3);
  sh(core, '#fde68a', 0, 2.02, 0, 0.3, 0.3, 0.3, 1);
  sh(core, '#f8fafc', -0.24, -0.34, 0.66, 0.44, 0.16, 0.16, 1, 0, 0, 0.2);
  sh(core, '#f8fafc', 0.24, -0.34, 0.66, 0.44, 0.16, 0.16, 1, 0, 0, -0.2);
  sh(core, '#fef08a', 0.28, 0.1, 0.68, 0.44, 0.44, 0.08, 2);
  const eyes = mkEyes(core, 0.1, 0.6, 0.28, 0.88, '#78350f', '#0f172a');
  const aL = mkArm(core, -0.82, -0.15, 0, '#d97706', '#b45309', '#fde68a', 0.68, 0.64, 0.2);
  const aR = mkArm(core, 0.82, -0.15, 0, '#d97706', '#b45309', '#fde68a', 0.68, 0.64, 0.2);
  const o1 = group(core, 0, 0, 0);
  sh(o1, '#d97706', 0, 0, 0, 2.7, 2.7, 0.12, 2, PI / 2, 0, 0);
  sh(o1, '#dc2626', 1.35, 0.06, 0, 0.44, 0.46, 0.44, 1);
  sh(o1, '#22c55e', 1.35, 0.34, 0, 0.18, 0.14, 0.08, 0);
  sh(o1, '#fbbf24', -1.35, -0.25, 0, 0.36, 0.48, 0.36, 3, PI, 0, 0);
  const o2 = group(core, 0, 0, 0);
  sh(o2, '#38bdf8', 0, 0, 0, 3.25, 3.25, 0.12, 2, PI / 2, 0, 0);
  sh(o2, '#ef4444', 1.62, 0.12, 0, 0.26, 0.34, 0.26, 0);
  sh(o2, '#2563eb', 1.62, -0.18, 0, 0.26, 0.34, 0.26, 0);
  sh(o2, '#22d3ee', -1.62, 0, 0, 0.44, 0.44, 0.14, 2);
  const o3 = group(core, 0, 0, 0);
  sh(o3, '#f97316', 0, 0, 0, 3.65, 3.65, 0.1, 2, PI / 2, 0, 0);
  sh(o3, '#ef4444', 1.82, 0, 0, 0.46, 0.46, 0.46, 1);
  sh(o3, '#60a5fa', -1.82, 0, 0, 0.46, 0.46, 0.46, 1);
  const o4 = group(core, 0, 0, 0);
  sh(o4, '#a855f7', 0, 0, 0, 3.95, 3.95, 0.1, 2);
  const q1 = sh(o4, '#c084fc', 0, 1.97, 0, 0.38, 0.38, 0.38, 1);
  const q2 = sh(o4, '#34d399', 0, -1.97, 0, 0.38, 0.38, 0.38, 1);
  return (t, rage) => {
    const r = cl(rage, 0, 1),
      spd = 2.6 + r * 3.8,
      oSpd = 1 + r * 3.2;
    stride(lL, lR, t * spd, 0.34 + r * 0.2);
    core.position.y = 2.85 + S(t * spd * 2) * 0.12;
    core.rotation.z = S(t * spd) * (0.06 + r * 0.08);
    o1.rotation.set(0.32 + S(t * 1.1) * 0.18, t * 1.4 * oSpd, 0.22);
    o2.rotation.set(-0.48, -t * 2.1 * oSpd, 0.65 + r * 0.35);
    o3.rotation.set(0.72, t * 1.7 * oSpd, -0.52);
    o4.rotation.set(S(t * 0.9 * oSpd) * 0.45, C(t * 0.8 * oSpd) * 0.55, t * 1.2 * oSpd);
    const q = 0.55 + A(S(t * (6 + r * 14))) * 0.85;
    q1.scale.set(q, q, q);
    q2.scale.set(1.4 - q * 0.7, 1.4 - q * 0.7, 1.4 - q * 0.7);
    aL.u.rotation.set(-0.75 + S(t * 3) * 0.3, 0, 0.35);
    aR.u.rotation.set(-0.75 + C(t * 3) * 0.3, 0, -0.35);
    aL.l.rotation.x = -0.65;
    aR.l.rotation.x = -0.65;
    eyes.set(C(t * 2.2) * 0.85, S(t * 1.7) * 0.4, 0.1 + r * 0.6, blk(t, 0.9), 1 + r * 0.18);
  };
}

function buildLoader(root) {
  const lL = mkLeg(root, -0.78, 1.25, 0, '#475569', '#334155', '#38bdf8', 0.32, 0.24);
  const lR = mkLeg(root, 0.78, 1.25, 0, '#475569', '#334155', '#38bdf8', 0.32, 0.24);
  const body = group(root, 0, 2.48, 0);
  sh(body, '#1e293b', 0, 0, 0, 3.45, 1.56, 1.05, 0);
  sh(body, '#0f172a', 0, -0.08, 0.48, 3.08, 0.82, 0.18, 0);
  const segs = [];
  for (let i = 0; i < 8; i++) {
    const col = i < 6 ? '#22c55e' : i === 6 ? '#facc15' : '#ef4444';
    segs.push(sh(body, col, -1.26 + i * 0.36, -0.08, 0.58, 0.28, 0.62, 0.12, 0));
  }
  const mouth = sh(body, '#e2e8f0', 0, -0.62, 0.54, 0.66, 0.1, 0.08, 0);
  const eyes = mkEyes(body, 0.54, 0.54, 0.48, 1.05, '#cbd5e1', '#0f172a');
  const wheel = group(body, 0, 1.48, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    sh(wheel, i % 2 ? '#38bdf8' : '#7dd3fc', C(a) * 0.56, S(a) * 0.56, 0, 0.2, 0.2, 0.2, 1);
  }
  const hat = group(body, 0, 2.18, 0);
  sh(hat, '#facc15', 0, 0, 0, 0.58, 0.56, 0.16, 3);
  sh(hat, '#1e293b', 0, -0.04, 0.1, 0.08, 0.24, 0.06, 0);
  const aL = mkArm(body, -1.86, 0.05, 0, '#334155', '#475569', '#f8fafc', 0.64, 0.58, 0.22);
  const aR = mkArm(body, 1.86, 0.05, 0, '#334155', '#475569', '#f8fafc', 0.64, 0.58, 0.22);
  const hg = group(aR.h, 0, 0.05, 0.28);
  sh(hg, '#f59e0b', 0, 0.28, 0, 0.42, 0.08, 0.42, 0);
  sh(hg, '#f59e0b', 0, -0.28, 0, 0.42, 0.08, 0.42, 0);
  sh(hg, '#bae6fd', 0, 0.12, 0, 0.3, 0.28, 0.3, 3, PI, 0, 0);
  sh(hg, '#fde68a', 0, -0.12, 0, 0.3, 0.28, 0.3, 3);
  return (t, rage) => {
    const r = cl(rage, 0, 1),
      cyc = (t * (0.55 + r * 0.4)) % 1;
    const stuck = cyc > 0.65;
    stride(lL, lR, t * (4 + r * 5), 0.28 + r * 0.22);
    lR.foot.rotation.x = S(t * (10 + r * 14)) * 0.32;
    const jit = stuck ? S(t * (28 + r * 24)) * (0.06 + r * 0.1) : 0;
    body.position.set(jit, 2.48 + A(S(t * 4)) * 0.08, 0);
    body.rotation.z = jit * 0.8;
    const nLit = stuck ? 7 : Math.floor((cyc / 0.65) * 7);
    for (let i = 0; i < 8; i++) {
      if (i < 7) segs[i].scale.y = i < nLit ? 1 : 0.12;
      else segs[i].scale.y = stuck ? (S(t * (22 + r * 18)) > 0 ? 1.15 : 0.15) : 0.1;
    }
    wheel.rotation.z = -t * (3.2 + r * 6) + (stuck ? S(t * 14) * 0.35 : 0);
    hat.rotation.z = S(t * (5 + r * 10)) * (0.14 + r * 0.25);
    hg.rotation.z = t * (1.8 + r * 3.5);
    aL.u.rotation.set(-0.6, 0, 0.3 + S(t * 6) * 0.18);
    aL.l.rotation.x = -0.9;
    aR.u.rotation.set(-0.95 + S(t * 3) * 0.25, 0, -0.25);
    aR.l.rotation.x = -0.65;
    mouth.rotation.z = S(t * (8 + r * 12)) * (0.14 + r * 0.22);
    eyes.set(
      C(t * (3 + r * 5)) * 0.9,
      S(t * (3 + r * 5)) * 0.6,
      (stuck ? 0.42 : 0.12) + r * 0.38,
      blk(t, 0.2),
    );
  };
}

function buildMimic(root) {
  const lL = mkLeg(root, -0.76, 1.15, 0.1, '#78350f', '#451a03', '#334155', 0.36, 0.22);
  const lR = mkLeg(root, 0.76, 1.15, 0.1, '#78350f', '#451a03', '#334155', 0.36, 0.22);
  const chest = group(root, 0, 1.15, 0);
  sh(chest, '#92400e', 0, 0.72, 0, 2.58, 1.38, 1.9, 0);
  sh(chest, '#f59e0b', -1.24, 0.72, 0, 0.18, 1.44, 1.96, 0);
  sh(chest, '#f59e0b', 1.24, 0.72, 0, 0.18, 1.44, 1.96, 0);
  sh(chest, '#fbbf24', 0, 1.12, 0.98, 0.44, 0.48, 0.14, 0);
  sh(chest, '#1f2937', 0, 1.12, 1.06, 0.12, 0.2, 0.06, 0);
  sh(chest, '#450a0a', 0, 1.34, 0.05, 2.32, 0.24, 1.66, 0);
  for (let i = 0; i < 6; i++) sh(chest, '#f8fafc', -0.95 + i * 0.38, 1.52, 0.86, 0.2, 0.32, 0.18, 3);
  const tongue = group(chest, 0, 1.42, 0.55);
  sh(tongue, '#ec4899', 0, 0, 0.35, 0.56, 0.18, 0.78, 1);
  const t2 = group(tongue, 0, 0, 0.72);
  sh(t2, '#f472b6', 0, -0.08, 0.34, 0.44, 0.16, 0.68, 1);
  const lid = group(chest, 0, 1.42, -0.92);
  sh(lid, '#78350f', 0, 0.42, 0.92, 2.6, 0.84, 1.92, 0);
  sh(lid, '#92400e', 0, 0.88, 0.92, 2.48, 0.76, 1.72, 1);
  sh(lid, '#f59e0b', -1.24, 0.56, 0.92, 0.18, 0.96, 1.96, 0);
  sh(lid, '#f59e0b', 1.24, 0.56, 0.92, 0.18, 0.96, 1.96, 0);
  for (let i = 0; i < 6; i++) sh(lid, '#f8fafc', -0.95 + i * 0.38, -0.06, 1.78, 0.2, 0.34, 0.18, 3, PI, 0, 0);
  const eyes = mkEyes(chest, 1.78, 0.42, 0.52, 1.05, '#7f1d1d', '#dc2626', '#fef08a');
  const aL = mkArm(chest, -1.42, 0.95, 0.1, '#475569', '#64748b', '#94a3b8', 0.62, 0.58, 0.28);
  sh(aL.u, '#b45309', -0.22, -0.22, 0.26, 0.86, 0.86, 0.16, 1);
  sh(aL.u, '#f59e0b', -0.22, -0.22, 0.34, 0.32, 0.32, 0.14, 1);
  const axe = group(aL.h, 0, 0.1, 0.26);
  sh(axe, '#78350f', 0, 0.42, 0, 0.14, 1.45, 0.14, 0);
  sh(axe, '#cbd5e1', 0.24, 0.92, 0, 0.58, 0.56, 0.12, 0);
  const aR = mkArm(chest, 1.42, 0.95, 0.1, '#475569', '#64748b', '#94a3b8', 0.62, 0.58, 0.28);
  const sword = group(aR.h, 0, 0.12, 0.26);
  sh(sword, '#f59e0b', 0, 0.18, 0, 0.56, 0.14, 0.14, 0);
  sh(sword, '#e2e8f0', 0, 1.02, 0, 0.22, 1.65, 0.08, 0);
  sh(sword, '#f8fafc', 0, 1.98, 0, 0.22, 0.32, 0.08, 3);
  const mace = group(chest, 1.12, 1.46, -0.35);
  sh(mace, '#475569', 0, 0.45, 0, 0.14, 0.9, 0.14, 0);
  sh(mace, '#334155', 0, 0.98, 0, 0.52, 0.52, 0.52, 1);
  sh(mace, '#cbd5e1', 0, 1.32, 0, 0.16, 0.26, 0.16, 3);
  return (t, rage) => {
    const r = cl(rage, 0, 1),
      spd = 3.8 + r * 4.8;
    stride(lL, lR, t * spd, 0.48 + r * 0.26);
    chest.position.y = 1.15 + A(S(t * spd)) * (0.14 + r * 0.18);
    const chomp = 0.28 + A(S(t * (3.2 + r * 6.5))) * (0.58 + r * 0.28);
    lid.rotation.x = -chomp;
    tongue.rotation.set(0.2 + S(t * (6 + r * 9)) * 0.24, S(t * (5 + r * 7)) * 0.35, 0);
    t2.rotation.x = 0.25 + C(t * (7 + r * 10)) * 0.35;
    aR.u.rotation.set(-1.1 - S(t * (3.6 + r * 6)) * 0.85, 0, -0.28);
    aR.l.rotation.x = -0.45;
    aL.u.rotation.set(-0.9 + C(t * (3.6 + r * 6)) * 0.72, 0, 0.28);
    aL.l.rotation.x = -0.5;
    mace.rotation.z = -0.25 + S(t * (5 + r * 8)) * 0.28;
    eyes.set(S(t * 3.1) * 0.8, 0.05, 0.32 + r * 0.48, blk(t, 1.3), 0.9 + chomp * 0.45);
  };
}

function buildPlanet(root) {
  const lL = mkLeg(root, -0.6, 1.3, 0, '#1e3a8a', '#1d4ed8', '#f8fafc', 0.38, 0.26);
  const lR = mkLeg(root, 0.6, 1.3, 0, '#1e3a8a', '#1d4ed8', '#f8fafc', 0.38, 0.26);
  const globe = group(root, 0, 2.72, 0);
  sh(globe, '#2563eb', 0, 0, 0, 2.38, 2.28, 2.34, 1);
  sh(globe, '#22c55e', -0.68, 0.36, 0.76, 0.88, 0.68, 0.56, 1);
  sh(globe, '#16a34a', 0.72, -0.28, 0.72, 0.84, 0.72, 0.56, 1);
  sh(globe, '#22c55e', 0.12, 0.42, -0.92, 1.25, 0.86, 0.52, 1);
  sh(globe, '#f8fafc', 0, 1.04, 0, 1.18, 0.32, 1.18, 1);
  sh(globe, '#f1f5f9', -0.92, 0.58, 0.52, 0.54, 0.24, 0.36, 1);
  sh(globe, '#f1f5f9', 0.94, 0.52, 0.44, 0.48, 0.22, 0.34, 1);
  const volc = group(globe, 0, 1.24, 0.14);
  sh(volc, '#7c2d12', 0, 0.18, 0, 0.56, 0.46, 0.56, 3);
  const lava1 = sh(volc, '#f97316', 0, 0.52, 0, 0.32, 0.32, 0.32, 1);
  const lava2 = sh(volc, '#facc15', 0.14, 0.78, 0, 0.22, 0.22, 0.22, 1);
  const ring = group(globe, 0, -0.05, 0);
  sh(ring, '#fbbf24', 0, 0, 0, 4.0, 4.0, 0.16, 2, PI / 2, 0, 0);
  sh(ring, '#fde68a', 0, 0, 0, 3.55, 3.55, 0.12, 2, PI / 2, 0, 0);
  const moonO = group(globe, 0, 1.12, 0);
  sh(moonO, '#cbd5e1', 1.48, 0.24, 0, 0.46, 0.46, 0.46, 1);
  sh(moonO, '#94a3b8', 1.56, 0.3, 0.18, 0.14, 0.14, 0.1, 1);
  const mouth = sh(globe, '#1e1b4b', 0, -0.36, 1.12, 0.72, 0.2, 0.16, 1);
  const eyes = mkEyes(globe, 0.18, 1.12, 0.44, 1.15, '#14532d', '#0f172a');
  const aL = mkArm(globe, -1.24, -0.05, 0.08, '#1d4ed8', '#1d4ed8', '#f8fafc', 0.66, 0.62, 0.3);
  const aR = mkArm(globe, 1.24, -0.05, 0.08, '#1d4ed8', '#1d4ed8', '#f8fafc', 0.66, 0.62, 0.3);
  return (t, rage) => {
    const r = cl(rage, 0, 1),
      spd = 3.5 + r * 4.5;
    stride(lL, lR, t * spd, 0.46 + r * 0.26);
    globe.position.y = 2.72 + A(S(t * spd)) * (0.14 + r * 0.16);
    globe.rotation.z = S(t * spd) * (0.1 + r * 0.08);
    ring.rotation.set(0.32 + S(t * (2.5 + r * 5)) * (0.18 + r * 0.24), t * (0.9 + r * 2.5), 0.22);
    moonO.rotation.y = t * (2.2 + r * 4.5);
    const p1 = (t * (1.8 + r * 3.5)) % 1,
      p2 = (p1 + 0.5) % 1;
    lava1.position.y = 0.42 + p1 * (0.42 + r * 0.35);
    lava1.scale.setScalar((1 - p1 * 0.65) * (0.65 + r * 0.75));
    lava2.position.y = 0.42 + p2 * (0.48 + r * 0.4);
    lava2.scale.setScalar((1 - p2 * 0.65) * (0.55 + r * 0.8));
    aL.u.rotation.set(-0.9 - S(t * (4 + r * 7)) * 0.6, 0, 0.32);
    aL.l.rotation.x = -0.95;
    aR.u.rotation.set(-0.9 + S(t * (4 + r * 7)) * 0.6, 0, -0.32);
    aR.l.rotation.x = -0.95;
    mouth.scale.y = 0.9 + r * 0.8 + A(S(t * 5)) * 0.35;
    eyes.set(C(t * 2.2) * 0.6, S(t * 1.8) * 0.25, 0.22 + r * 0.52, blk(t, 0.6));
  };
}

function buildMother(root) {
  const lL = mkLeg(root, -0.44, 1.05, 0, '#f1c29b', '#f1c29b', '#be123c', 0.26, 0.22);
  const lR = mkLeg(root, 0.44, 1.05, 0, '#f1c29b', '#f1c29b', '#be123c', 0.26, 0.22);
  const body = group(root, 0, 1.05, 0);
  sh(body, '#9f1239', 0, 0.68, 0, 1.66, 1.38, 1.34, 3);
  sh(body, '#1e293b', 0, 1.12, 0, 1.02, 0.16, 0.88, 0);
  sh(body, '#f43f5e', 0, 1.56, 0, 1.12, 0.84, 0.86, 0);
  for (let i = -2; i <= 2; i++) sh(body, '#fffbeb', i * 0.18, 1.94, 0.44 - A(i) * 0.05, 0.14, 0.14, 0.14, 1);
  const head = group(body, 0, 2.38, 0.04);
  sh(head, '#f1c29b', 0, 0, 0, 0.96, 1.02, 0.92, 1);
  sh(head, '#be123c', 0, -0.28, 0.46, 0.34, 0.14, 0.1, 1);
  const mouth = sh(head, '#4c0519', 0, -0.28, 0.48, 0.26, 0.08, 0.08, 1);
  sh(head, '#0f172a', -0.26, 0.1, 0.47, 0.42, 0.22, 0.08, 2, 0, 0, -0.24);
  sh(head, '#0f172a', 0.26, 0.1, 0.47, 0.42, 0.22, 0.08, 2, 0, 0, 0.24);
  const eyes = mkEyes(head, 0.08, 0.43, 0.22, 0.74, '#451a03', '#1e293b');
  const hair = group(head, 0, 0.42, -0.06);
  sh(hair, '#92400e', 0, 0.36, 0, 1.76, 1.24, 1.48, 1);
  sh(hair, '#78350f', 0, 1.02, -0.04, 1.48, 1.02, 1.28, 1);
  sh(hair, '#b45309', 0, 1.52, -0.06, 1.04, 0.68, 0.92, 1);
  sh(hair, '#78350f', -0.78, -0.04, 0.08, 0.62, 0.78, 0.72, 1);
  sh(hair, '#78350f', 0.78, -0.04, 0.08, 0.62, 0.78, 0.72, 1);
  sh(hair, '#ec4899', 0.46, 1.22, 0.44, 0.42, 0.24, 0.24, 0, 0, 0, 0.4);
  sh(hair, '#facc15', -0.44, 1.38, 0.38, 0.42, 0.14, 0.12, 0, 0, 0, -0.5);
  const aL = mkArm(body, -0.72, 1.82, 0.05, '#f43f5e', '#f1c29b', '#f1c29b', 0.56, 0.54, 0.24);
  sh(aL.h, '#f1c29b', 0, 0.12, 0.26, 0.11, 0.11, 0.44, 0);
  const aR = mkArm(body, 0.72, 1.82, 0.05, '#f43f5e', '#f1c29b', '#f1c29b', 0.56, 0.54, 0.24);
  const bag = group(aR.h, 0.08, -0.18, 0.12);
  sh(bag, '#78350f', 0, -0.1, 0, 0.54, 0.42, 0.12, 2);
  sh(bag, '#451a03', 0, -0.68, 0, 1.08, 0.86, 0.56, 0);
  sh(bag, '#f59e0b', 0, -0.44, 0.3, 0.34, 0.18, 0.08, 0);
  return (t, rage) => {
    const r = cl(rage, 0, 1),
      spd = 4.2 + r * 4.4;
    stride(lL, lR, t * spd, 0.36 + r * 0.2);
    body.position.y = 1.05 + A(S(t * spd)) * 0.1;
    body.rotation.y = S(t * spd) * (0.14 + r * 0.12);
    body.rotation.z = C(t * spd) * 0.07;
    hair.rotation.set(S(t * spd - 0.6) * (0.08 + r * 0.1), 0, C(t * spd - 0.6) * (0.12 + r * 0.14));
    head.rotation.y = S(t * (3.2 + r * 5)) * 0.22;
    aL.u.rotation.set(-1.15, 0.15, 0.3);
    aL.l.rotation.set(-0.65, 0, S(t * (9 + r * 14)) * (0.28 + r * 0.26));
    const sw = S(t * (2.8 + r * 5.2));
    aR.u.rotation.set(-0.45 - sw * (0.85 + r * 0.55), 0, -0.25);
    aR.l.rotation.x = -0.35;
    bag.rotation.x = sw * (0.48 + r * 0.45);
    mouth.scale.y = 0.7 + A(S(t * (8 + r * 12))) * (1.2 + r * 0.9);
    eyes.set(S(t * 2.5) * 0.5, -0.15, 0.35 + r * 0.42, blk(t, 1.8));
  };
}

function buildDev(root) {
  const feet = [];
  for (let i = 0; i < 4; i++) {
    const fx = i % 2 ? 1.35 : -1.35,
      fz = i < 2 ? 0.75 : -0.75;
    feet.push(sh(root, '#1e293b', fx, 0.18, fz, 0.36, 0.36, 0.36, 1));
  }
  const rig = group(root, 0, 0.34, 0);
  sh(rig, '#334155', 0, 0.26, 0.12, 3.56, 0.38, 2.02, 0, 0.08, 0, 0);
  const keys = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      if (r === 3 && c > 1 && c < 6) continue;
      const col = r === 0 && c === 0 ? '#ef4444' : r === 2 && c === 7 ? '#38bdf8' : '#64748b';
      keys.push(sh(rig, col, -1.4 + c * 0.4, 0.52 - r * 0.03, -0.5 + r * 0.4, 0.32, 0.18, 0.32, 0));
    }
  }
  const spaceK = sh(rig, '#22d3ee', 0, 0.43, 0.7, 1.52, 0.18, 0.32, 0);
  keys.push(spaceK);
  const body = group(rig, 0, 0.52, -0.45);
  sh(body, '#1e1b4b', 0, 1.12, 0, 1.72, 1.92, 1.24, 0, 0.18, 0, 0);
  sh(body, '#312e81', 0, 1.98, -0.1, 1.48, 0.52, 1.18, 1);
  sh(body, '#22c55e', 0, 1.15, 0.65, 0.62, 0.12, 0.06, 0);
  sh(body, '#38bdf8', -0.1, 0.92, 0.65, 0.44, 0.12, 0.06, 0);
  const head = group(body, 0, 2.66, 0.25);
  sh(head, '#f1c29b', 0, 0, 0, 1.16, 1.14, 1.08, 1);
  sh(head, '#1f2937', 0, 0.48, -0.04, 1.24, 0.46, 1.16, 1);
  sh(head, '#1f2937', -0.22, 0.78, 0.12, 0.34, 0.36, 0.26, 3, 0, 0, 0.32);
  sh(head, '#1f2937', 0.24, 0.8, 0.08, 0.3, 0.34, 0.24, 3, 0, 0, -0.36);
  sh(head, '#0f172a', -0.28, 0.08, 0.54, 0.46, 0.38, 0.1, 2);
  sh(head, '#0f172a', 0.28, 0.08, 0.54, 0.46, 0.38, 0.1, 2);
  sh(head, '#38bdf8', -0.66, 0.06, 0, 0.24, 0.52, 0.48, 1);
  sh(head, '#ec4899', 0.66, 0.06, 0, 0.24, 0.52, 0.48, 1);
  sh(head, '#0f172a', 0, 0.58, 0, 1.38, 0.56, 0.16, 2);
  sh(head, '#1e293b', 0.34, -0.32, 0.58, 0.48, 0.08, 0.08, 0, 0, -0.3, 0.2);
  const eyes = mkEyes(head, 0.08, 0.49, 0.26, 0.84, '#1f2937', '#0f172a', '#fff1f2');
  const aL = mkArm(body, -1.0, 1.56, 0.2, '#312e81', '#1e1b4b', '#f1c29b', 0.72, 0.72, 0.28);
  const aR = mkArm(body, 1.0, 1.56, 0.2, '#312e81', '#1e1b4b', '#f1c29b', 0.72, 0.72, 0.28);
  const mug = group(aR.h, 0.08, 0.04, 0.26);
  sh(mug, '#f8fafc', 0, 0, 0, 0.56, 0.64, 0.56, 0);
  sh(mug, '#ef4444', 0, 0, 0.29, 0.34, 0.22, 0.04, 0);
  sh(mug, '#f8fafc', 0.32, 0, 0, 0.26, 0.38, 0.1, 2);
  sh(mug, '#451a03', 0, 0.3, 0, 0.48, 0.08, 0.48, 0);
  const puffs = [
    sh(mug, '#e2e8f0', -0.06, 0.52, 0, 0.22, 0.22, 0.22, 1),
    sh(mug, '#f1f5f9', 0.08, 0.82, 0, 0.28, 0.28, 0.28, 1),
    sh(mug, '#ffffff', -0.02, 1.12, 0, 0.2, 0.2, 0.2, 1),
  ];
  return (t, rage) => {
    const r = cl(rage, 0, 1),
      spd = 5 + r * 7;
    rig.position.y = 0.34 + A(S(t * spd)) * (0.08 + r * 0.1);
    for (let i = 0; i < 4; i++) feet[i].position.y = 0.18 + Math.max(0, S(t * spd + i * 1.5)) * 0.14;
    for (let i = 0; i < keys.length; i++) {
      const hit = S(t * (12 + r * 16) + i * 1.9) > 0.68 - r * 0.3;
      keys[i].scale.y = hit ? 0.38 : 1;
    }
    const jit = S(t * (24 + r * 28)) * (0.02 + r * 0.06);
    body.rotation.x = 0.06 + r * 0.14;
    head.rotation.set(0.14 + S(t * 7) * 0.06, S(t * 3.5) * 0.18 + jit, jit * 1.5);
    aL.u.rotation.set(-0.75 + S(t * (14 + r * 18)) * 0.18, 0, 0.18);
    aL.l.rotation.x = -0.78 + C(t * (16 + r * 20)) * 0.22;
    const sip = Math.max(0, S(t * 2));
    aR.u.rotation.x = -0.45 - sip * 1.4;
    mug.rotation.x = sip * 1.4;
    puffs.forEach((p, i) => (p.position.y = 0.46 + ((t + i * 0.3) % 1)));
  };
}
const builders = [
  buildDMV,
  buildAmalgam,
  buildBaby,
  buildSurgeon,
  buildOrrery,
  buildLoader,
  buildMimic,
  buildPlanet,
  buildMother,
  buildDev,
];
export function titan(parent, index) {
  const root = group(parent);
  const tick = builders[index](root);
  tick(0, 0);
  return { root, tick };
}
