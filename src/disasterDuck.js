import { group, shape } from './tour.js';

const S = Math.sin,
  C = Math.cos,
  A = Math.abs,
  P = Math.PI;
const g = group,
  s = shape;
const r = (o, x = 0, y = 0, z = 0) => ((o.rotation.x = x), (o.rotation.y = y), (o.rotation.z = z), o);
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);

function makeEyes(p, y, z, sep, sz, iris, bc, bw, bh) {
  const e = [];
  for (let i = 0; i < 2; i++) {
    const k = i ? -1 : 1,
      eg = g(p, k * sep, y, z);
    s(eg, '#ffffff', 0, 0, 0, sz, sz, sz * 0.72, 1);
    const pg = g(eg, 0, 0, sz * 0.34);
    s(pg, iris, 0, 0, 0, sz * 0.48, sz * 0.52, sz * 0.28, 1);
    s(pg, '#ffffff', sz * 0.11, sz * 0.12, sz * 0.1, sz * 0.16, sz * 0.16, sz * 0.12, 1);
    const bg = g(p, k * sep, y + sz * 0.62, z + sz * 0.28);
    s(bg, bc, 0, 0, 0, bw, bh, sz * 0.34, 0);
    e.push(eg, pg, bg);
  }
  e.push(y + sz * 0.62, sz);
  return e;
}

function animEyes(e, t, ph, w, spd) {
  const bl = w > 0.15 ? 1 : S(t * 1.15) > 0.96 ? 0.12 : 1;
  const sq = cl(bl * (1 - ph * 0.08 - w * 0.22), 0.12, 1.2);
  const ps = ph === 3 ? 0.62 + 0.16 * S(t * 22) : 1 + w * 0.3 - ph * 0.08;
  const dx = S(t * (1.5 + ph * 0.9)) * e[7] * 0.16 * (1 - w * 0.75);
  const dy = C(t * (1.2 + ph * 0.5)) * e[7] * 0.08 + w * e[7] * 0.06;
  const ba = 0.18 + ph * 0.15 + w * 0.38 + S(t * spd) * 0.05;
  const by = e[6] - (w * 0.18 + ph * 0.04) * e[7];
  for (let i = 0; i < 2; i++) {
    const k = i ? -1 : 1,
      o = i * 3;
    e[o].scale.y = sq;
    e[o + 1].position.x = dx;
    e[o + 1].position.y = dy;
    e[o + 1].scale.x = ps;
    e[o + 1].scale.y = ps;
    e[o + 2].rotation.z = k * ba;
    e[o + 2].position.y = by;
  }
}

function duck(root) {
  const body = g(root, 0, 2.05, 0);
  s(body, '#ffd426', 0, 0.05, -0.1, 3.55, 2.45, 4.05, 1);
  s(body, '#8a99ad', 0, 0.25, 1.44, 2.25, 1.4, 0.85, 1);
  s(body, '#465161', 0, -0.35, 1.32, 2.75, 0.32, 1.42, 0);
  s(body, '#ffbe2e', 0, -0.35, 2.04, 0.54, 0.42, 0.16, 0);
  s(body, '#748499', 0.9, 1.04, 0.72, 0.74, 0.34, 0.88, 0);
  s(body, '#748499', -0.9, 1.04, 0.72, 0.74, 0.34, 0.88, 0);
  r(s(body, '#ffd426', 0, 0.78, -2.05, 0.95, 1.45, 0.85, 3), -0.95);
  r(s(body, '#f2b816', 0.55, 0.62, -1.95, 0.68, 1.12, 0.64, 3), -0.85, 0, -0.4);
  r(s(body, '#f2b816', -0.55, 0.62, -1.95, 0.68, 1.12, 0.64, 3), -0.85, 0, 0.4);
  const sq = g(body, 0, 0.34, 1.9);
  s(sq, '#d9a426', 0, 0, 0, 0.94, 0.94, 0.26, 2);
  s(sq, '#261b1b', 0, 0, -0.02, 0.66, 0.66, 0.14, 1);
  const valve = g(sq, 0, 0, 0.06);
  s(valve, '#ff3830', 0, 0, 0, 0.34, 0.34, 0.22, 1);
  s(sq, '#ffd426', 0, 0, 0.1, 0.7, 0.08, 0.08, 0);
  s(sq, '#ffd426', 0, 0, 0.1, 0.08, 0.7, 0.08, 0);
  const cape = g(body, 0, 0.95, -1.35);
  r(s(cape, '#c91e32', 0, -0.85, -0.45, 2.2, 1.72, 0.16, 0), 0.38);
  r(s(cape, '#ffbe2e', 0, -1.6, -0.75, 2.26, 0.18, 0.18, 0), 0.38);
  const ftL = g(root, 1.08, 0.75, 0.25),
    ftR = g(root, -1.08, 0.75, 0.25);
  for (let i = 0; i < 2; i++) {
    const f = i ? ftR : ftL;
    s(f, '#ff7315', 0, -0.25, 0, 0.46, 0.65, 0.46, 0);
    s(f, '#ff6a0d', 0, -0.58, 0.38, 1.38, 0.34, 1.65, 1);
    r(s(f, '#ff8526', 0.42, -0.58, 0.92, 0.38, 0.26, 0.72, 1), 0, 0.32);
    r(s(f, '#ff8526', -0.42, -0.58, 0.92, 0.38, 0.26, 0.72, 1), 0, -0.32);
    s(f, '#8a99ad', 0, -0.45, 0.45, 0.78, 0.32, 0.85, 1);
  }
  const wL = g(body, 1.78, 0.48, 0.05),
    wR = g(body, -1.78, 0.48, 0.05);
  for (let i = 0; i < 2; i++) {
    const k = i ? -1 : 1,
      w = i ? wR : wL;
    s(w, '#8a99ad', k * 0.25, 0.28, 0, 1.05, 0.82, 1.24, 1);
    r(s(w, '#ffbe2e', k * 0.25, -0.02, 0, 1.0, 1.14, 0.22, 2), P / 2);
    r(s(w, '#ffd426', k * 0.85, -0.18, -0.05, 1.45, 0.42, 1.24, 1), 0, 0, -k * 0.25);
    r(s(w, '#f2b816', k * 1.42, -0.34, -0.38, 0.74, 0.28, 0.52, 1), 0, -k * 0.3, -k * 0.35);
    r(s(w, '#f2b816', k * 1.36, -0.3, 0.24, 0.72, 0.28, 0.48, 1), 0, k * 0.25, -k * 0.3);
    if (!i) {
      s(w, '#c91e32', 1.15, -0.32, 0.72, 0.22, 1.38, 1.08, 0);
      s(w, '#ffbe2e', 1.28, -0.32, 0.72, 0.08, 1.16, 0.22, 0);
      s(w, '#ffbe2e', 1.28, -0.18, 0.72, 0.08, 0.22, 0.88, 0);
    } else {
      r(s(w, '#d0dce8', -1.25, 0.25, 0.92, 0.22, 1.65, 0.32, 0), 0.95);
      r(s(w, '#ffbe2e', -1.25, -0.22, 0.32, 0.68, 0.16, 0.22, 0), 0.95);
      s(w, '#ffbe2e', -1.25, -0.42, 0.04, 0.26, 0.26, 0.26, 1);
    }
  }
  const head = g(body, 0, 1.78, 0.72);
  s(head, '#ffd426', 0, 0.15, 0, 2.48, 2.28, 2.48, 1);
  s(head, '#ff8f6b', 0.92, -0.05, 0.92, 0.46, 0.32, 0.26, 1);
  s(head, '#ff8f6b', -0.92, -0.05, 0.92, 0.46, 0.32, 0.26, 1);
  s(head, '#ff6a0d', 0, -0.12, 1.26, 1.48, 0.46, 1.36, 1);
  s(head, '#8a2a00', 0.26, 0.04, 1.66, 0.12, 0.09, 0.14, 1);
  s(head, '#8a2a00', -0.26, 0.04, 1.66, 0.12, 0.09, 0.14, 1);
  const jaw = g(head, 0, -0.36, 0.86);
  s(jaw, '#f05200', 0, -0.05, 0.44, 1.24, 0.32, 1.2, 1);
  s(jaw, '#ff5c8a', 0, 0.06, 0.36, 0.72, 0.14, 0.68, 1);
  s(head, '#6e7d91', 1.18, 0.18, 0.15, 0.3, 1.05, 1.15, 0);
  s(head, '#6e7d91', -1.18, 0.18, 0.15, 0.3, 1.05, 1.15, 0);
  s(head, '#3c4654', 0, 0.92, 0.56, 2.15, 0.22, 1.15, 0);
  const eyes = makeEyes(head, 0.38, 1.06, 0.62, 0.54, '#142038', '#c46200', 0.68, 0.17);
  const cr = g(head, 0, 1.18, -0.05);
  r(s(cr, '#ffbe2e', 0, 0.06, 0, 1.46, 1.46, 0.32, 2), P / 2);
  for (let i = 0; i < 5; i++) {
    const a = i * P * 0.4 + 0.31;
    s(cr, '#ffbe2e', S(a) * 0.68, 0.42, C(a) * 0.68, 0.34, 0.62, 0.34, 3);
  }
  s(cr, '#ff2455', 0, 0.12, 0.76, 0.24, 0.24, 0.18, 1);
  s(cr, '#26a6ff', 0.68, 0.12, 0.25, 0.2, 0.2, 0.18, 1);
  s(cr, '#26a6ff', -0.68, 0.12, 0.25, 0.2, 0.2, 0.18, 1);
  s(cr, '#d92638', 0, 0.72, 0.05, 0.36, 0.64, 0.85, 1);
  s(cr, '#d92638', 0, 0.66, -0.58, 0.34, 0.56, 0.82, 1);
  s(cr, '#b01828', 0, 0.42, -1.06, 0.3, 0.48, 0.68, 1);
  return function tick(t, phase, wind, broken) {
    const ph = phase | 0,
      w = cl(wind, 0, 1),
      b = broken | 0;
    const spd = 4.2 + ph * 1.9,
      cyc = t * spd,
      st = S(cyc);
    wL.visible = !(b & 1);
    wR.visible = !(b & 2);
    cr.visible = !(b & 4);
    body.position.y = 2.05 + A(C(cyc)) * (0.2 + ph * 0.05) - w * 0.46;
    body.rotation.z = st * (0.12 + ph * 0.03);
    body.rotation.x = -w * 0.32 + C(cyc * 2) * 0.04;
    const flap = S(t * (6.2 + ph * 3.1)) * (0.36 + ph * 0.12);
    wL.rotation.z = flap + w * 0.92;
    wL.rotation.y = -w * 0.55;
    wR.rotation.z = -flap - w * 0.92;
    wR.rotation.y = w * 0.55;
    ftL.position.y = 0.75 + (st > 0 ? st : 0) * 0.42 * (1 - w * 0.6);
    ftR.position.y = 0.75 + (st < 0 ? -st : 0) * 0.42 * (1 - w * 0.6);
    ftL.rotation.x = -st * 0.36 * (1 - w * 0.7);
    ftR.rotation.x = st * 0.36 * (1 - w * 0.7);
    head.rotation.x = w * 0.25 + S(cyc * 2) * 0.06;
    head.rotation.y = S(t * (1.8 + ph * 0.8)) * (0.24 - w * 0.15);
    jaw.rotation.x = 0.08 + w * 0.65 + (ph > 1 ? A(S(t * 14)) * 0.25 : A(S(cyc)) * 0.1);
    const vp = 1 + w * 0.85 + A(S(t * (8 + ph * 4))) * (0.2 + ph * 0.12);
    sq.scale.x = 1 + w * 0.28;
    sq.scale.y = 1 + w * 0.28;
    valve.scale.x = vp;
    valve.scale.y = vp;
    valve.scale.z = 1 + w * 1.1;
    cape.rotation.x = 0.12 + w * 0.45 + S(t * 7.5) * 0.14;
    cr.rotation.z = -st * 0.12;
    animEyes(eyes, t, ph, w, spd);
  };
}

function landlord(root) {
  const torso = g(root, 0, 2.95, 0);
  s(torso, '#b84a39', 0, 0, 0, 3.24, 3.24, 2.34, 0);
  s(torso, '#ded7c8', 0, 1.62, 0, 3.56, 0.28, 2.66, 0);
  s(torso, '#ded7c8', 0, -1.62, 0, 3.52, 0.28, 2.62, 0);
  s(torso, '#211817', 0, -1.04, 1.16, 1.24, 0.92, 0.14, 0);
  s(torso, '#d99b26', 0, -0.5, 1.36, 1.54, 0.2, 0.48, 0);
  const doorL = g(torso, 0.6, -1.04, 1.22),
    doorR = g(torso, -0.6, -1.04, 1.22);
  s(doorL, '#2b543a', -0.29, 0, 0, 0.56, 0.86, 0.1, 0);
  s(doorL, '#ffd147', -0.48, -0.02, 0.08, 0.1, 0.1, 0.1, 1);
  s(doorR, '#2b543a', 0.29, 0, 0, 0.56, 0.86, 0.1, 0);
  s(doorR, '#ffd147', 0.48, -0.02, 0.08, 0.1, 0.1, 0.1, 1);
  r(s(torso, '#47352d', 0.52, -0.18, 1.28, 0.96, 0.24, 0.22, 0), 0, 0, -0.16);
  r(s(torso, '#47352d', -0.52, -0.18, 1.28, 0.96, 0.24, 0.22, 0), 0, 0, 0.16);
  const wins = [];
  for (let i = 0; i < 6; i++) {
    const w =
      i < 4
        ? s(
            torso,
            i % 2 ? '#ffe26a' : '#2c3e52',
            (i & 1 ? -1 : 1) * 1.12,
            i < 2 ? -0.96 : -0.18,
            1.19,
            0.56,
            0.58,
            0.08,
            0,
          )
        : s(torso, i === 4 ? '#ffe26a' : '#30465c', i === 4 ? 1.64 : -1.64, -0.55, 0.1, 0.08, 0.72, 0.66, 0);
    wins.push(w);
  }
  for (let i = 0; i < 2; i++) {
    const k = i ? -1 : 1,
      bx = k * 1.12;
    s(torso, '#d9d2c5', bx, -0.46, 1.42, 0.92, 0.12, 0.56, 0);
    s(torso, '#262c36', bx, -0.22, 1.66, 0.92, 0.08, 0.08, 0);
    s(torso, '#262c36', bx - 0.36, -0.32, 1.66, 0.07, 0.28, 0.07, 0);
    s(torso, '#262c36', bx + 0.36, -0.32, 1.66, 0.07, 0.28, 0.07, 0);
    s(torso, '#c95e38', bx + k * 0.2, -0.32, 1.44, 0.24, 0.2, 0.24, 0);
    s(torso, '#3da34d', bx + k * 0.2, -0.14, 1.44, 0.32, 0.26, 0.32, 1);
  }
  s(torso, '#363c48', 0, 0.2, -1.38, 2.2, 0.14, 0.52, 0);
  s(torso, '#262c36', 0, 0.52, -1.6, 2.2, 0.08, 0.08, 0);
  const eyes = makeEyes(torso, 0.74, 1.2, 0.82, 0.64, '#1b2230', '#cfc8ba', 1.18, 0.34);
  const legL = g(root, 0.98, 1.35, 0),
    legR = g(root, -0.98, 1.35, 0);
  for (let i = 0; i < 2; i++) {
    const l = i ? legR : legL;
    s(l, '#8f8a82', 0, -0.35, 0, 0.72, 0.75, 0.72, 0);
    s(l, '#3a404d', 0, -0.72, 0, 0.62, 0.26, 0.62, 1);
    s(l, '#78736c', 0, -0.95, 0, 0.64, 0.54, 0.64, 0);
    s(l, '#20242c', 0, -1.16, 0.24, 0.88, 0.38, 1.34, 0);
    s(l, '#e0ac34', 0, -1.06, 0.66, 0.44, 0.16, 0.22, 0);
  }
  const aL = g(torso, 1.78, 0.48, 0.15),
    aR = g(torso, -1.78, 0.48, 0.15);
  const faL = g(aL, 0.46, -0.84, 0.22),
    faR = g(aR, -0.46, -0.84, 0.22);
  for (let i = 0; i < 2; i++) {
    const k = i ? -1 : 1,
      a = i ? aR : aL,
      fa = i ? faR : faL;
    s(a, '#3a404d', 0, 0, 0, 0.54, 0.62, 0.62, 0);
    s(a, '#a64030', k * 0.34, -0.42, 0.1, 0.5, 0.92, 0.5, 0);
    s(fa, '#c9c2b4', 0, -0.24, 0.36, 0.46, 0.46, 0.92, 0);
    s(fa, '#9e3c2e', 0, -0.22, 0.84, 0.54, 0.52, 0.52, 1);
    r(s(fa, '#faf8f0', k * 0.1, 0.24, 0.94, 0.72, 0.94, 0.06, 0), 0.15, -k * 0.2, -k * 0.14);
    r(s(fa, '#e62626', k * 0.1, 0.54, 0.98, 0.58, 0.18, 0.04, 0), 0.15, -k * 0.2, -k * 0.14);
    r(s(fa, '#2b2b2b', k * 0.1, 0.26, 0.98, 0.52, 0.07, 0.04, 0), 0.15, -k * 0.2, -k * 0.14);
    r(s(fa, '#f2eee0', -k * 0.16, 0.16, 0.88, 0.66, 0.84, 0.05, 0), 0.1, k * 0.22, k * 0.22);
    r(s(fa, '#e62626', -k * 0.16, 0.42, 0.92, 0.52, 0.16, 0.04, 0), 0.1, k * 0.22, k * 0.22);
  }
  const hat = g(torso, 0, 1.76, 0);
  s(hat, '#454a54', 0, 0.08, 0, 3.14, 0.22, 2.24, 0);
  const wt = g(hat, 0.74, 0.18, -0.15);
  s(wt, '#3a404d', 0.26, 0.2, 0, 0.14, 0.42, 0.14, 0);
  s(wt, '#3a404d', -0.26, 0.2, 0, 0.14, 0.42, 0.14, 0);
  s(wt, '#8c5830', 0, 0.68, 0, 0.94, 0.84, 0.94, 1);
  r(s(wt, '#2b3038', 0, 0.82, 0, 0.96, 0.96, 0.14, 2), P / 2);
  r(s(wt, '#2b3038', 0, 0.54, 0, 0.96, 0.96, 0.14, 2), P / 2);
  s(wt, '#6b7887', 0, 1.24, 0, 1.12, 0.48, 1.12, 3);
  s(hat, '#96382b', -0.86, 0.48, -0.25, 0.56, 0.82, 0.56, 0);
  const puff = g(hat, -0.86, 1.14, -0.25);
  s(puff, '#e6ebf0', 0, 0, 0, 0.48, 0.42, 0.48, 1);
  const sign = g(hat, -0.14, 0.56, 0.72);
  s(sign, '#e62626', 0, 0, 0, 1.38, 0.54, 0.14, 0);
  s(sign, '#ffffff', 0, 0, 0.08, 1.08, 0.14, 0.06, 0);
  return function tick(t, phase, wind, broken) {
    const ph = phase | 0,
      w = cl(wind, 0, 1),
      b = broken | 0;
    const spd = 3.2 + ph * 1.4,
      cyc = t * spd,
      st = S(cyc);
    aL.visible = !(b & 1);
    aR.visible = !(b & 2);
    hat.visible = !(b & 4);
    const lLift = st > 0 ? st : 0,
      rLift = st < 0 ? -st : 0;
    legL.position.y = 1.35 + lLift * 0.46 * (1 - w * 0.75);
    legR.position.y = 1.35 + rLift * 0.46 * (1 - w * 0.75);
    legL.rotation.x = -st * 0.42 * (1 - w * 0.8);
    legR.rotation.x = st * 0.42 * (1 - w * 0.8);
    torso.position.y = 2.95 + A(C(cyc)) * (0.16 + ph * 0.04) - w * 0.28;
    torso.rotation.z = st * (0.11 + ph * 0.03);
    torso.rotation.x = -w * 0.34 + S(cyc * 2) * 0.04;
    aL.rotation.x = -0.35 - w * 1.45 + st * 0.45;
    aR.rotation.x = -0.35 - w * 1.45 - st * 0.45;
    aL.rotation.z = 0.12 + w * 0.35;
    aR.rotation.z = -0.12 - w * 0.35;
    faL.rotation.x = -0.45 + S(t * (7 + ph * 3)) * 0.38 - w * 0.5;
    faR.rotation.x = -0.45 - S(t * (7 + ph * 3)) * 0.38 - w * 0.5;
    const dOpen = 0.18 + w * 1.1 + (ph > 1 ? A(S(t * 10)) * 0.45 : 0);
    doorL.rotation.y = dOpen;
    doorR.rotation.y = -dOpen;
    wt.rotation.z = -st * 0.14 + S(t * 16) * w * 0.12;
    sign.rotation.y = S(t * (2.5 + ph * 1.5)) * 0.25;
    puff.position.y = 1.14 + ((t * (0.8 + ph * 0.4)) % 0.65);
    const ps = 0.85 + 0.4 * S(t * 4.5);
    puff.scale.x = ps;
    puff.scale.y = ps;
    puff.scale.z = ps;
    for (let i = 0; i < wins.length; i++) wins[i].scale.z = 0.08 + (ph > 1 ? A(S(t * 9 + i)) * 0.06 : 0);
    animEyes(eyes, t, ph, w, spd);
  };
}

export function duo(parent, id) {
  const root = group(parent);
  return { root, tick: id ? landlord(root) : duck(root) };
}
