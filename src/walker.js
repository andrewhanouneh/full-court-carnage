import { group, shape } from './tour.js';

const H = Math.PI / 2,
  sin = Math.sin,
  cos = Math.cos,
  abs = Math.abs,
  max = Math.max,
  min = Math.min;
const rot = (o, x = 0, y = 0, z = 0) => {
  o.rotation.set(x, y, z);
  return o;
};
const mix = (a, b, k) => a + (b - a) * k;

export function walker(parent, kind, color) {
  const k = kind === 1 ? 1 : kind === 2 ? 2 : 0;
  const col = color || ['#ff5a1f', '#9b1c31', '#9333ea'][k];
  const root = group(parent, 0, 0, 0);

  const cfg = [
    {
      hipY: 0.86,
      uL: 0.44,
      lL: 0.42,
      hipX: 0.14,
      tY: 0.1,
      tH: 0.5,
      sX: 0.3,
      sXR: -0.3,
      sY: 0.44,
      uAL: 0.28,
      lAL: 0.26,
      uAR: 0.28,
      lAR: 0.26,
      hY: 0.5,
      hZ: 0,
    },
    {
      hipY: 0.88,
      uL: 0.45,
      lL: 0.43,
      hipX: 0.13,
      tY: 0.1,
      tH: 0.52,
      sX: 0.28,
      sXR: -0.28,
      sY: 0.44,
      uAL: 0.28,
      lAL: 0.27,
      uAR: 0.28,
      lAR: 0.27,
      hY: 0.52,
      hZ: 0.01,
    },
    {
      hipY: 0.74,
      uL: 0.38,
      lL: 0.36,
      hipX: 0.17,
      tY: 0.08,
      tH: 0.56,
      sX: 0.3,
      sXR: -0.37,
      sY: 0.46,
      uAL: 0.24,
      lAL: 0.22,
      uAR: 0.36,
      lAR: 0.42,
      hY: 0.56,
      hZ: 0.08,
    },
  ][k];

  const pelvis = group(root, 0, cfg.hipY, 0);
  const torso = group(pelvis, 0, cfg.tY, 0);
  const head = group(torso, 0, cfg.hY, cfg.hZ);
  const legL = group(pelvis, cfg.hipX, 0, 0);
  const shinL = group(legL, 0, -cfg.uL, 0);
  const legR = group(pelvis, -cfg.hipX, 0, 0);
  const shinR = group(legR, 0, -cfg.uL, 0);
  const armL = group(torso, cfg.sX, cfg.sY, 0);
  const foreL = group(armL, 0, -cfg.uAL, 0);
  const armR = group(torso, cfg.sXR, cfg.sY, k === 2 ? 0.02 : 0);
  const foreR = group(armR, 0, -cfg.uAR, 0);

  if (k === 0) {
    const suit = '#eef3fa',
      trim = '#1c2541',
      tank = '#b8c7dc';
    shape(pelvis, col, 0, 0.02, 0, 0.44, 0.22, 0.3, 0);
    shape(pelvis, '#ffffff', 0, 0.12, 0, 0.46, 0.05, 0.32, 0);
    shape(torso, col, 0, 0.25, 0, 0.48, 0.48, 0.32, 0);
    shape(torso, '#ffffff', 0, 0.28, 0, 0.5, 0.1, 0.34, 0);
    rot(shape(torso, trim, 0, 0.49, 0, 0.28, 0.28, 0.06, 2), H);
    shape(torso, '#ffd166', 0, 0.3, 0.17, 0.14, 0.14, 0.03, 0);
    shape(torso, '#dce5f2', 0, 0.28, -0.22, 0.36, 0.4, 0.12, 0);
    shape(torso, tank, 0.11, 0.29, -0.31, 0.15, 0.42, 0.15, 3);
    shape(torso, tank, -0.11, 0.29, -0.31, 0.15, 0.42, 0.15, 3);
    shape(torso, '#38bdf8', 0, 0.51, -0.31, 0.32, 0.06, 0.1, 0);
    shape(head, suit, 0, 0.27, 0, 0.54, 0.54, 0.54, 1);
    shape(head, '#14243e', 0, 0.27, 0.14, 0.42, 0.32, 0.36, 1);
    shape(head, '#ffd166', 0, 0.27, 0.23, 0.42, 0.34, 0.05, 2);
    rot(shape(head, col, 0.28, 0.27, 0, 0.12, 0.08, 0.12, 3), 0, 0, H);
    rot(shape(head, col, -0.28, 0.27, 0, 0.12, 0.08, 0.12, 3), 0, 0, H);
    shape(armL, suit, 0, -0.14, 0, 0.13, 0.28, 0.13, 3);
    shape(foreL, suit, 0, -0.13, 0, 0.12, 0.26, 0.12, 3);
    shape(foreL, trim, 0, -0.29, 0, 0.13, 0.13, 0.13, 1);
    shape(armR, suit, 0, -0.14, 0, 0.13, 0.28, 0.13, 3);
    shape(foreR, suit, 0, -0.13, 0, 0.12, 0.26, 0.12, 3);
    rot(shape(foreR, col, 0, -0.2, 0, 0.13, 0.13, 0.05, 2), H);
    shape(foreR, trim, 0, -0.29, 0, 0.13, 0.13, 0.13, 1);
    for (const [lg, sh] of [
      [legL, shinL],
      [legR, shinR],
    ]) {
      shape(lg, suit, 0, -0.22, 0, 0.16, 0.44, 0.16, 3);
      shape(sh, suit, 0, -0.16, 0, 0.14, 0.34, 0.14, 3);
      shape(sh, col, 0, -cfg.lL + 0.09, 0.04, 0.17, 0.1, 0.26, 0);
      shape(sh, '#ffffff', 0, -cfg.lL + 0.02, 0.04, 0.18, 0.04, 0.28, 0);
    }
  } else if (k === 1) {
    const skin = '#7ca87e',
      cream = '#f2ead3',
      stitch = '#39ff14',
      hair = '#231b2e',
      jean = '#2c3e55';
    shape(pelvis, jean, 0, 0.02, 0, 0.38, 0.2, 0.26, 0);
    shape(torso, col, 0, 0.25, 0, 0.44, 0.48, 0.28, 0);
    shape(torso, cream, 0, 0.25, 0.145, 0.06, 0.46, 0.03, 0);
    shape(torso, cream, 0, 0.03, 0, 0.46, 0.06, 0.3, 0);
    rot(shape(torso, cream, 0, 0.5, 0, 0.24, 0.24, 0.06, 2), H);
    shape(torso, '#fbbf24', 0.11, 0.33, 0.15, 0.1, 0.12, 0.03, 0);
    rot(shape(torso, stitch, -0.04, 0.26, -0.15, 0.22, 0.04, 0.03, 0), 0, 0, 0.35);
    shape(head, skin, 0, 0.19, 0, 0.34, 0.36, 0.34, 1);
    shape(head, '#6a936c', 0, 0.06, 0.04, 0.24, 0.14, 0.26, 0);
    shape(head, '#eaff7b', 0.08, 0.22, 0.16, 0.08, 0.08, 0.06, 1);
    shape(head, '#eaff7b', -0.08, 0.21, 0.16, 0.07, 0.09, 0.06, 1);
    rot(shape(head, stitch, 0.02, 0.3, 0.16, 0.18, 0.03, 0.03, 0), 0, 0, -0.22);
    rot(shape(head, stitch, 0.04, 0.3, 0.165, 0.03, 0.09, 0.03, 0), 0, 0, -0.22);
    rot(shape(head, stitch, -0.13, 0.14, 0.13, 0.1, 0.03, 0.03, 0), 0, 0.6, 0.4);
    shape(head, hair, 0, 0.39, -0.01, 0.38, 0.15, 0.38, 0);
    rot(shape(head, hair, 0.02, 0.44, 0.1, 0.3, 0.12, 0.24, 0), -0.28, 0, 0.12);
    rot(shape(head, hair, -0.02, 0.34, -0.18, 0.3, 0.18, 0.14, 0), 0.42);
    shape(armL, cream, 0, -0.14, 0, 0.13, 0.28, 0.13, 3);
    shape(foreL, skin, 0, -0.135, 0, 0.1, 0.27, 0.1, 3);
    rot(shape(foreL, stitch, 0, -0.08, 0, 0.12, 0.12, 0.04, 2), H);
    shape(foreL, skin, 0, -0.29, 0, 0.11, 0.11, 0.11, 1);
    shape(armR, cream, 0, -0.14, 0, 0.13, 0.28, 0.13, 3);
    shape(foreR, cream, 0, -0.135, 0, 0.11, 0.27, 0.11, 3);
    shape(foreR, skin, 0, -0.29, 0, 0.11, 0.11, 0.11, 1);
    for (const [lg, sh] of [
      [legL, shinL],
      [legR, shinR],
    ]) {
      shape(lg, jean, 0, -0.225, 0, 0.14, 0.45, 0.14, 3);
      shape(sh, jean, 0, -0.165, 0, 0.12, 0.34, 0.12, 3);
      shape(sh, col, 0, -cfg.lL + 0.055, 0.04, 0.15, 0.11, 0.25, 0);
    }
  } else {
    const skin = '#587d4b',
      dark = '#436139',
      bone = '#e4d9be',
      tip = '#f7f2e3';
    shape(pelvis, col, 0, 0.02, 0, 0.52, 0.22, 0.34, 0);
    shape(torso, skin, 0, 0.3, 0, 0.58, 0.56, 0.4, 0);
    rot(shape(torso, col, -0.02, 0.3, 0, 0.61, 0.14, 0.43, 0), 0, 0, 0.45);
    shape(torso, dark, 0, 0.38, -0.18, 0.46, 0.36, 0.28, 1);
    rot(shape(torso, bone, 0, 0.42, -0.32, 0.09, 0.22, 0.09, 3), -1.1);
    shape(head, skin, 0, 0.18, 0, 0.38, 0.36, 0.38, 1);
    shape(head, dark, 0, 0.06, 0.09, 0.3, 0.14, 0.26, 0);
    shape(head, '#ffe135', 0.09, 0.22, 0.17, 0.08, 0.07, 0.06, 1);
    shape(head, '#ffe135', -0.09, 0.2, 0.17, 0.09, 0.08, 0.06, 1);
    rot(shape(head, bone, 0.15, 0.35, 0.02, 0.09, 0.2, 0.09, 3), -0.15, 0, -0.55);
    rot(shape(head, tip, 0.22, 0.5, 0.05, 0.06, 0.22, 0.06, 3), -0.25, 0, 0.25);
    rot(shape(head, bone, -0.15, 0.35, 0.02, 0.09, 0.2, 0.09, 3), -0.15, 0, 0.55);
    rot(shape(head, tip, -0.22, 0.5, 0.05, 0.06, 0.22, 0.06, 3), -0.25, 0, -0.25);
    shape(armL, skin, 0, -0.12, 0, 0.11, 0.24, 0.11, 3);
    shape(foreL, skin, 0, -0.11, 0, 0.09, 0.22, 0.09, 3);
    shape(foreL, dark, 0, -0.24, 0, 0.11, 0.11, 0.11, 1);
    shape(armR, skin, -0.04, 0.02, 0, 0.36, 0.34, 0.36, 1);
    rot(shape(armR, bone, -0.2, 0.14, 0, 0.08, 0.2, 0.08, 3), 0, 0, 0.95);
    shape(armR, skin, -0.02, -0.18, 0, 0.26, 0.36, 0.26, 3);
    rot(shape(armR, col, -0.02, -0.28, 0, 0.27, 0.27, 0.08, 2), H);
    shape(foreR, skin, 0, -0.21, 0, 0.34, 0.44, 0.34, 0);
    shape(foreR, col, -0.16, -0.2, 0, 0.08, 0.32, 0.14, 0);
    shape(foreR, dark, 0, -0.5, 0.02, 0.34, 0.26, 0.34, 0);
    for (const [lg, sh] of [
      [legL, shinL],
      [legR, shinR],
    ]) {
      shape(lg, skin, 0, -0.19, 0, 0.2, 0.38, 0.2, 3);
      shape(sh, dark, 0, -0.13, 0, 0.18, 0.28, 0.18, 3);
      shape(sh, dark, 0, -cfg.lL + 0.065, 0.05, 0.22, 0.13, 0.3, 0);
    }
  }

  const stride = cfg.uL + cfg.lL;
  const bobAmp = stride * (k === 2 ? 0.105 : 0.085);
  const idleBob = cfg.tH * 0.032;
  const runFreq = (k === 2 ? 7.8 : k === 1 ? 10.4 : 9.6) / Math.sqrt(stride);
  const fireFreq = k === 2 ? 7.2 : k === 1 ? 8.8 : 8.0;
  const legAmp = 0.88 * (cfg.uL / 0.44);
  const armAmp = 0.85 * (0.28 / ((cfg.uAL + cfg.uAR) * 0.5));

  let m = 0,
    f = 0,
    lt = null;

  function tick(t, moving, firing) {
    const dt = lt === null ? 1 : t - lt;
    lt = t;
    const mt = moving ? 1 : 0,
      ft = firing ? 1 : 0;
    if (dt <= 0 || dt > 0.25) {
      m = mt;
      f = ft;
    } else {
      m += (mt - m) * min(1, dt * 14);
      f += (ft - f) * min(1, dt * 18);
    }

    const b = sin(t * 2.6),
      ph = t * runFreq,
      s = sin(ph),
      c = cos(ph),
      fw = sin(t * fireFreq);

    const iLegL = k === 2 ? -0.12 : -0.04,
      iShinL = k === 2 ? 0.24 : 0.08;
    const iLegR = k === 2 ? -0.12 : -0.04,
      iShinR = k === 2 ? 0.24 : 0.08;
    const rLegL = -s * legAmp,
      rShinL = max(0, -c) * 1.05 + 0.14;
    const rLegR = s * legAmp,
      rShinR = max(0, c) * 1.05 + 0.14;
    const fLegL = k === 0 ? -0.18 : k === 1 ? -0.26 : -0.32;
    const fLegR = k === 0 ? 0.1 : k === 1 ? 0.24 : 0.34;
    const fShinL = k === 0 ? 0.3 : 0.42,
      fShinR = k === 0 ? 0.22 : 0.34;

    const standF = f * (1 - m);
    legL.rotation.x = mix(mix(iLegL, rLegL, m), fLegL, standF);
    shinL.rotation.x = mix(mix(iShinL, rShinL, m), fShinL, standF);
    legR.rotation.x = mix(mix(iLegR, rLegR, m), fLegR, standF);
    shinR.rotation.x = mix(mix(iShinR, rShinR, m), fShinR, standF);

    const runY = (abs(s) * 1.15 - 0.3) * bobAmp;
    const hopY =
      k === 0 ? max(0, fw) * stride * 0.16 * f : k === 2 ? -max(0, -fw) * stride * 0.06 * standF : 0;
    pelvis.position.y = cfg.hipY + mix(b * idleBob, runY, m) + hopY;
    pelvis.rotation.y = s * 0.16 * m + (k === 2 ? (-0.18 + fw * 0.24) * standF : 0);
    pelvis.rotation.z = -s * (k === 2 ? 0.11 : 0.06) * m;

    const sy = 1 + ((m * (abs(s) - 0.5) * bobAmp + hopY * 0.45) * 0.22) / cfg.tH;
    const sxz = 1 / Math.sqrt(sy);
    pelvis.scale.set(sxz, sy, sxz);

    const iTorX = k === 2 ? 0.22 : k === 1 ? 0.13 : 0.04 + b * 0.02;
    const rTorX = (k === 2 ? 0.28 : k === 1 ? 0.22 : 0.16) + abs(s) * 0.05;
    const rTorY = -s * (k === 2 ? 0.3 : 0.22);
    const fTorX = k === 0 ? -0.08 + fw * 0.06 : k === 1 ? 0.2 + fw * 0.14 : 0.18 + fw * 0.22;
    const fTorY = k === 0 ? 0.22 : k === 1 ? -0.22 + fw * 0.45 : -0.36 + fw * 0.72;
    const fTorZ = k === 2 ? 0.14 - fw * 0.18 : k === 1 ? -0.06 * fw : 0;

    torso.rotation.x = mix(mix(iTorX, rTorX, m), fTorX, f);
    torso.rotation.y = mix(rTorY * m, fTorY, f);
    torso.rotation.z = mix((k === 1 ? sin(t * 1.9) * 0.06 : 0) * (1 - m) + s * 0.05 * m, fTorZ, f);

    const iHdZ = k === 1 ? 0.15 + sin(t * 2.1) * 0.05 : 0;
    const fHdX = k === 0 ? -0.2 : k === 2 ? -0.12 + fw * 0.12 : -0.08;
    head.rotation.x = mix(-torso.rotation.x * 0.45, fHdX, f);
    head.rotation.y = mix(
      sin(t * 1.1) * 0.12 * (1 - m) - torso.rotation.y * 0.6,
      -torso.rotation.y * 0.65,
      f,
    );
    head.rotation.z = mix(iHdZ * (1 - m), k === 1 ? 0.22 * fw : 0, f);

    const iALx = k === 1 ? -0.35 : k === 2 ? -0.26 : -0.08 + b * 0.04;
    const iFLx = k === 2 ? -0.78 : k === 1 ? -0.55 : -0.38;
    const iARx = k === 1 ? -0.24 : k === 2 ? -0.14 + b * 0.06 : -0.08 - b * 0.04;
    const iFRx = k === 2 ? -0.42 : k === 1 ? -0.5 : -0.38;

    const rALx = s * armAmp - (k === 1 ? 0.32 : 0);
    const rFLx = -0.85 - max(0, -s) * 0.45;
    const rARx = -s * (k === 2 ? 0.72 : armAmp) - (k === 1 ? 0.25 : 0);
    const rFRx = k === 2 ? -0.55 - max(0, s) * 0.3 : -0.85 - max(0, s) * 0.45;

    const fALx = k === 0 ? -1.78 + fw * 0.14 : k === 1 ? -1.22 + fw * 0.32 : 0.42 + fw * 0.36;
    const fALz = k === 0 ? 0.22 : k === 1 ? 0.12 : 0.48;
    const fFLx = k === 0 ? -0.95 : k === 1 ? -0.58 : -1.05;
    const fARx = k === 0 ? -2.35 + fw * 0.34 : k === 1 ? -1.62 - fw * 0.72 : -1.5 - fw * 0.95;
    const fARz = k === 0 ? -0.1 : k === 1 ? -0.14 : -0.36 - fw * 0.18;
    const fFRx = k === 0 ? -0.68 + fw * 0.56 : k === 1 ? -0.54 + fw * 0.42 : -0.44 + fw * 0.36;

    armL.rotation.x = mix(mix(iALx, rALx, m), fALx, f);
    armL.rotation.z = mix(0.08, fALz, f);
    foreL.rotation.x = mix(mix(iFLx, rFLx, m), fFLx, f);
    armR.rotation.x = mix(mix(iARx, rARx, m), fARx, f);
    armR.rotation.z = mix(k === 2 ? -0.22 : -0.08, fARz, f);
    foreR.rotation.x = mix(mix(iFRx, rFRx, m), fFRx, f);
  }

  tick(0, false, false);
  return { root, tick };
}
