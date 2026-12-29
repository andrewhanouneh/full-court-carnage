import { group as G, shape as S } from './tour.js';

const PI = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  abs = Math.abs,
  max = Math.max;

function cakeBoss(parent) {
  const root = G(parent);
  const fL = G(root, 0.95, 0.28, 0.35),
    fR = G(root, -0.95, 0.28, 0.35);
  S(fL, '#ff5ca8', 0, 0, 0.12, 0.92, 0.56, 1.28, 1);
  S(fR, '#ff5ca8', 0, 0, 0.12, 0.92, 0.56, 1.28, 1);

  const body = G(root, 0, 0.45, 0);

  const t1 = G(body, 0, 0.92, 0),
    t1Spin = G(t1);
  S(t1Spin, '#ffe8f0', 0, 0, 0, 3.6, 1.65, 3.6, 1);
  S(t1Spin, '#ff5ca8', 0, 0.66, 0, 3.3, 3.3, 0.58, 2).rotation.x = PI / 2;
  S(t1Spin, '#ffd166', 0, -0.62, 0, 3.45, 3.45, 0.52, 2).rotation.x = PI / 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2,
      r = 1.68;
    S(t1Spin, i % 2 ? '#2ec4b6' : '#ff2e55', cos(a) * r, 0.72, sin(a) * r, 0.36, 0.42, 0.36, i % 2 ? 1 : 3);
  }

  const t2 = G(body, 0, 2.38, 0),
    t2Spin = G(t2);
  S(t2Spin, '#fff8e7', 0, 0, 0, 2.75, 1.38, 2.75, 1);
  S(t2Spin, '#38b6ff', 0, 0.56, 0, 2.55, 2.55, 0.48, 2).rotation.x = PI / 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2,
      r = 1.28;
    S(t2Spin, i % 2 ? '#ffbe0b' : '#e63946', cos(a) * r, 0.62, sin(a) * r, 0.32, 0.32, 0.32, 1);
  }

  const face = G(t2, 0, 0.04, 1.24);
  const eL = G(face, 0.46, 0.22, 0.1),
    eR = G(face, -0.46, 0.22, 0.1);
  S(eL, '#ffffff', 0, 0, 0, 0.68, 0.72, 0.44, 1);
  S(eR, '#ffffff', 0, 0, 0, 0.68, 0.72, 0.44, 1);
  const pL = G(eL, -0.17, 0.02, 0.2),
    pR = G(eR, 0.17, -0.04, 0.2);
  S(pL, '#1b1b2f', 0, 0, 0, 0.26, 0.3, 0.16, 1);
  S(pR, '#1b1b2f', 0, 0, 0, 0.26, 0.3, 0.16, 1);
  const bL = G(face, 0.48, 0.62, 0.22),
    bR = G(face, -0.48, 0.62, 0.22);
  S(bL, '#ff2e88', 0, 0, 0, 0.58, 0.16, 0.16, 0);
  S(bR, '#ff2e88', 0, 0, 0, 0.58, 0.16, 0.16, 0);
  S(face, '#ff7aa2', 0.78, -0.1, 0.02, 0.34, 0.22, 0.22, 1);
  S(face, '#ff7aa2', -0.78, -0.1, 0.02, 0.34, 0.22, 0.22, 1);

  const jaw = G(face, 0, -0.32, 0.08);
  S(jaw, '#4a0e2e', 0, -0.04, 0.02, 1.08, 0.46, 0.34, 0);
  const tongue = G(jaw, 0, -0.16, 0.14);
  S(tongue, '#ff4d6d', 0, 0, 0.04, 0.52, 0.16, 0.36, 1);
  for (let i = -1; i <= 1; i++) {
    S(jaw, '#ffffff', i * 0.24, 0.12, 0.18, 0.18, i === 0 ? 0.22 : 0.16, 0.1, 0);
  }

  const t3 = G(body, 0, 3.52, 0),
    t3Spin = G(t3);
  S(t3Spin, '#ffd6e8', 0, 0, 0, 1.85, 1.02, 1.85, 1);
  S(t3Spin, '#ffbe0b', 0, 0.42, 0, 1.72, 1.72, 0.38, 2).rotation.x = PI / 2;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + 0.4,
      r = 0.84;
    S(t3Spin, '#ff2e55', cos(a) * r, 0.56, sin(a) * r, 0.3, 0.4, 0.3, 3);
  }

  const topper = G(t3, 0, 0.52, 0);
  S(topper, '#ffffff', 0, 0.08, 0, 1.28, 0.16, 1.28, 1);
  S(topper, '#ffbe0b', 0, 0.68, -0.16, 1.38, 1.38, 0.16, 2);
  const bride = G(topper, 0.34, 0.16, 0.04);
  S(bride, '#ffffff', 0, 0.4, 0, 0.56, 0.8, 0.56, 3);
  S(bride, '#ffd5b8', 0, 0.9, 0, 0.34, 0.34, 0.34, 1);
  S(bride, '#ff99c8', 0, 1.04, -0.1, 0.42, 0.28, 0.26, 1);
  const groom = G(topper, -0.34, 0.16, 0.04);
  S(groom, '#1d2d44', 0, 0.38, 0, 0.4, 0.72, 0.32, 0);
  S(groom, '#ff2e55', 0, 0.66, 0.18, 0.22, 0.1, 0.08, 0);
  S(groom, '#ffd5b8', 0, 0.9, 0, 0.34, 0.34, 0.34, 1);
  S(groom, '#11151c', 0, 1.15, 0, 0.28, 0.28, 0.28, 0);

  const arms = [],
    elbows = [],
    flames = [];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const arm = G(body, s * 1.52, 2.28, 0.1);
    S(arm, '#00bbf9', s * 0.44, 0, 0, 0.86, 0.34, 0.34, 0);
    S(arm, '#ff5ca8', s * 0.44, 0, 0, 0.4, 0.4, 0.16, 2).rotation.y = PI / 2;
    const elb = G(arm, s * 0.86, 0, 0);
    S(elb, '#fefae0', s * 0.24, 0.44, 0.16, 0.42, 1.12, 0.42, 0);
    S(elb, '#ffbe0b', s * 0.24, 0.94, 0.16, 0.54, 0.22, 0.54, 1);
    const fl = G(elb, s * 0.24, 1.14, 0.16);
    S(fl, '#ff5400', 0, 0.24, 0, 0.34, 0.56, 0.34, 3);
    S(fl, '#ffee32', 0, 0.14, 0, 0.18, 0.26, 0.18, 1);
    arms.push(arm);
    elbows.push(elb);
    flames.push(fl);
  }

  return {
    root,
    tick(t, phase, wind, broken) {
      const spd = 1 + phase * 0.55,
        w = wind;
      const step = sin(t * 3.2 * spd);
      arms[0].visible = !(broken & 1);
      arms[1].visible = !(broken & 2);
      topper.visible = !(broken & 4);

      fL.position.y = 0.28 + max(0, step) * 0.22;
      fR.position.y = 0.28 + max(0, -step) * 0.22;
      fL.rotation.x = -max(0, step) * 0.24;
      fR.rotation.x = -max(0, -step) * 0.24;

      body.position.y = 0.45 + abs(step) * (0.14 + phase * 0.04) - w * 0.16;
      body.scale.set(1 + w * 0.14, 1 - w * 0.16, 1 + w * 0.14);
      body.rotation.x = -w * 0.22 + sin(t * 2.4 * spd) * 0.05;
      body.rotation.z = sin(t * 1.6 * spd) * (0.07 + phase * 0.02);

      t1Spin.rotation.y = t * (0.6 + phase * 0.45);
      t2Spin.rotation.y = -t * (1.1 + phase * 0.6) - w * 2.4;
      t3Spin.rotation.y = t * (1.7 + phase * 0.8) + w * 3.2;
      t3.rotation.z = sin(t * 4.5 * spd) * (0.06 + w * 0.12);

      const jit = sin(t * 18) * w * 0.04;
      pL.position.x = -0.17 - w * 0.05 + sin(t * 3.7 * spd) * 0.04;
      pL.position.y = 0.03 + cos(t * 4.3 * spd) * 0.05 + jit;
      pR.position.x = 0.17 + w * 0.05 + cos(t * 4.1 * spd) * 0.04;
      pR.position.y = -0.04 + sin(t * 3.5 * spd) * 0.05 - jit;
      bL.rotation.z = -0.25 - phase * 0.1 - w * 0.35;
      bR.rotation.z = 0.25 + phase * 0.1 + w * 0.35;
      jaw.rotation.x = 0.08 + abs(sin(t * 5.2 * spd)) * (0.24 + phase * 0.08) + w * 0.45;
      tongue.rotation.x = sin(t * 9 * spd) * 0.2;

      topper.rotation.y = sin(t * 2.2 * spd) * 0.35 + w * sin(t * 16) * 0.2;
      bride.position.y = 0.16 + abs(sin(t * 5 * spd)) * 0.14;
      groom.position.y = 0.16 + abs(cos(t * 5 * spd)) * 0.14;
      bride.rotation.z = sin(t * 4 * spd) * 0.15;
      groom.rotation.z = -sin(t * 4 * spd) * 0.15;

      for (let i = 0; i < 2; i++) {
        const s = i === 0 ? 1 : -1;
        arms[i].rotation.z = s * (sin(t * 3.2 * spd + i * PI) * 0.28 + w * 0.72);
        arms[i].rotation.x = -w * 0.55 + cos(t * 2.5 * spd + i) * 0.2;
        elbows[i].rotation.z = s * (-0.15 + sin(t * 4.8 * spd + i) * 0.25 - w * 0.35);
        elbows[i].rotation.x = 0.2 + w * 0.55;
        const fs = 1 + sin(t * 17 + i * 3) * 0.14 + phase * 0.15 + w * 0.95;
        flames[i].scale.set(1 + w * 0.35, fs, 1 + w * 0.35);
        flames[i].rotation.z = sin(t * 14 + i) * 0.18;
      }
    },
  };
}

function wormBoss(parent) {
  const root = G(parent);
  const segs = [],
    bx = [],
    by = [],
    bz = [],
    ba = [];
  const N = 11;

  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const a = (u - 1) * PI * 2.5;
    const r = 1.75 * (1 - 0.78 * u);
    const x = sin(a) * r,
      y = 0.62 + u * 3.05,
      z = cos(a) * r;
    const sz = 1.24 - u * 0.24;
    const seg = G(root, x, y, z);
    seg.rotation.y = a;
    S(seg, '#d9483b', 0, 0, 0, sz * 1.18, sz, sz * 1.18, 1);
    const sw = S(seg, i % 2 ? '#ffd000' : '#ff1e27', 0, sz * 0.26, 0, sz * 1.06, sz * 1.06, 0.26, 2);
    sw.rotation.x = PI / 2 + (i % 2 ? 0.35 : -0.35);
    if (i % 2 === 0) S(seg, '#f4a259', 0, -0.14, sz * 0.38, sz * 0.92, sz * 0.62, sz * 0.62, 1);
    segs.push(seg);
    bx.push(x);
    by.push(y);
    bz.push(z);
    ba.push(a);
  }

  const head = G(root, 0, 4.02, 0.55);
  S(head, '#e04f3e', 0, 0.14, 0.15, 1.9, 1.4, 2.2, 1);
  S(head, '#f4a259', 0.9, -0.06, -0.1, 0.58, 1.08, 1.6, 1);
  S(head, '#f4a259', -0.9, -0.06, -0.1, 0.58, 1.08, 1.6, 1);
  S(head, '#ffd000', 0.36, 0.72, 0.55, 0.68, 0.22, 0.32, 2);
  S(head, '#ff1e27', -0.36, 0.72, 0.55, 0.68, 0.22, 0.32, 2);

  const eL = G(head, 0.52, 0.5, 0.85),
    eR = G(head, -0.5, 0.44, 0.85);
  S(eL, '#ffffff', 0, 0, 0, 0.68, 0.72, 0.52, 1);
  S(eR, '#ffffff', 0, 0, 0, 0.52, 0.56, 0.46, 1);
  const pL = G(eL, 0.05, 0.04, 0.24),
    pR = G(eR, -0.04, -0.04, 0.22);
  S(pL, '#14142b', 0, 0, 0, 0.22, 0.26, 0.16, 1);
  S(pR, '#14142b', 0, 0, 0, 0.2, 0.24, 0.14, 1);

  for (let i = 0; i < 4; i++) {
    const th = S(
      head,
      '#fffdf0',
      -0.42 + i * 0.28,
      -0.22,
      1.08,
      0.2,
      i === 1 || i === 2 ? 0.32 : 0.22,
      0.14,
      0,
    );
    th.rotation.z = i % 2 ? 0.15 : -0.15;
  }

  const jaw = G(head, 0, -0.26, 0.48);
  S(jaw, '#c93b2e', 0, -0.22, 0.34, 1.5, 0.44, 1.32, 1);
  S(jaw, '#450920', 0, 0.02, 0.2, 1.28, 0.28, 0.92, 0);
  const tongue = G(jaw, 0, -0.02, 0.55);
  S(tongue, '#ff5d8f', 0, 0, 0.24, 0.52, 0.16, 0.72, 1);
  for (let i = -1; i <= 1; i++) {
    S(jaw, '#fffdf0', i * 0.36, 0.08, 0.86, 0.18, i === 0 ? 0.26 : 0.32, 0.18, 3);
  }

  const crown = G(head, 0, 0.8, 0.05);
  S(crown, '#f2d0a4', 0, 0.5, 0, 0.12, 1.2, 0.12, 0);
  S(crown, '#38b000', 0, 0.2, 0, 1.15, 0.3, 1.15, 1);
  S(crown, '#70e000', 0, 0.22, 0, 1.02, 1.02, 0.22, 2).rotation.x = PI / 2;
  S(crown, '#55a630', 0, 0.68, 0, 0.5, 0.54, 0.5, 1);
  S(crown, '#ff2e55', 0, 0.68, 0.22, 0.18, 0.18, 0.12, 1);
  S(crown, '#00f5d4', 0, 1.04, 0, 0.4, 0.34, 0.4, 3);

  const arms = [],
    elbows = [],
    globs = [];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1,
      col = i === 0 ? '#ff1e27' : '#ffd000';
    const arm = G(root, s * 1.42, 2.55, 0.15);
    S(arm, '#f4a259', s * 0.45, 0, 0, 0.92, 0.44, 0.44, 1);
    const elb = G(arm, s * 0.88, 0, 0.08);
    S(elb, col, s * 0.3, 0.22, 0.22, 0.64, 1.12, 0.64, 1);
    S(elb, '#ffffff', s * 0.3, 0.22, 0.22, 0.68, 0.34, 0.68, 0);
    const noz = G(elb, s * 0.3, 0.82, 0.22);
    S(noz, col, 0, 0.22, 0, 0.28, 0.48, 0.28, 3);
    const gl = G(noz, 0, 0.54, 0);
    S(gl, col, 0, 0, 0, 0.24, 0.24, 0.24, 1);
    arms.push(arm);
    elbows.push(elb);
    globs.push(gl);
  }

  return {
    root,
    tick(t, phase, wind, broken) {
      const spd = 1 + phase * 0.55,
        w = wind;
      arms[0].visible = !(broken & 1);
      arms[1].visible = !(broken & 2);
      crown.visible = !(broken & 4);

      for (let i = 0; i < N; i++) {
        const u = i / (N - 1),
          wave = t * 3.8 * spd - i * 0.65;
        const rm = 1 + sin(wave) * (0.09 + phase * 0.025) + w * 0.14;
        const seg = segs[i];
        seg.position.x = bx[i] * rm + sin(wave * 0.7) * 0.12 * u;
        seg.position.z = bz[i] * rm + cos(wave * 0.7) * 0.12 * u;
        seg.position.y = by[i] * (1 - w * 0.14 * u) + (i === 0 ? abs(sin(wave)) * 0.08 : sin(wave) * 0.11);
        seg.rotation.y = ba[i] + sin(wave) * 0.28;
        seg.rotation.z = cos(wave) * (0.14 + phase * 0.03);
        seg.rotation.x = sin(wave) * 0.12;
        const sc = 1 + sin(wave + 1) * (0.05 + w * 0.06);
        seg.scale.set(sc, 1 / sc, sc);
      }

      head.position.x = segs[N - 1].position.x * 0.6 + sin(t * 2.6 * spd) * 0.18;
      head.position.y = 4.02 * (1 - w * 0.12) + sin(t * 3.8 * spd - 6.5) * 0.14;
      head.position.z = 0.55 + cos(t * 2.6 * spd) * 0.14 - w * 0.35;
      head.rotation.x = -w * 0.38 + sin(t * 3.2 * spd) * 0.1;
      head.rotation.y = sin(t * 2.1 * spd) * (0.24 + phase * 0.06);
      head.rotation.z = cos(t * 2.4 * spd) * 0.12;

      pL.position.x = 0.05 + sin(t * 4.5 * spd) * 0.08;
      pL.position.y = 0.04 + cos(t * 5.2 * spd) * 0.07;
      pR.position.x = -0.04 + cos(t * 3.9 * spd) * 0.07;
      pR.position.y = -0.04 + sin(t * 4.8 * spd) * 0.07;

      const chomp = abs(sin(t * 5.5 * spd));
      jaw.rotation.x = 0.12 + chomp * (0.28 + phase * 0.08) + w * 0.52;
      tongue.rotation.z = sin(t * 11 * spd) * (0.25 + w * 0.35);
      tongue.scale.set(1, 1, 1 + w * 0.45 + chomp * 0.2);

      crown.rotation.y = t * (0.9 + phase * 0.5);
      crown.rotation.z = sin(t * 4.2 * spd) * (0.1 + w * 0.18);

      for (let i = 0; i < 2; i++) {
        const s = i === 0 ? 1 : -1;
        arms[i].position.y = 2.55 * (1 - w * 0.08) + sin(t * 3.8 * spd - 3 + i * PI) * 0.14;
        arms[i].rotation.z = s * (sin(t * 3.2 * spd + i * PI) * 0.25 - w * 0.28);
        arms[i].rotation.y = s * (-0.15 - w * 0.45);
        elbows[i].rotation.x = 0.45 + sin(t * 4.2 * spd + i) * 0.22 + w * 0.85;
        const gs = 0.55 + abs(sin(t * 12 + i * 2)) * 0.3 + w * 1.15;
        globs[i].scale.set(gs, gs * (1 + w * 0.4), gs);
      }
    },
  };
}

export function duo(parent, id) {
  return id ? wormBoss(parent) : cakeBoss(parent);
}
