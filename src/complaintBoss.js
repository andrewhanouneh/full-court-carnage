import { Group } from 'three';
import { group, shape } from './tour.js';

const sin = Math.sin;
const cos = Math.cos;
const abs = Math.abs;
const max = Math.max;
const PI = Math.PI;
const rot = (o, x = 0, y = 0, z = 0) => (o.rotation.set(x, y, z), o);
const scl = (o, x = 1, y = 1, z = 1) => {
  const base = (o.userData.rest ??= o.scale.clone());
  o.scale.set(x * base.x, y * base.y, z * base.z);
  return o;
};

function addEyes(p, y, z, sep, r, iris = '#1f2633', white = '#ffffff') {
  shape(p, white, -sep, y, z, r, r, r * 0.72, 1);
  shape(p, white, sep, y, z, r, r, r * 0.72, 1);
  const pL = shape(p, iris, sep, y, z + r * 0.3, r * 0.5, r * 0.5, r * 0.36, 1);
  const pR = shape(p, iris, -sep, y, z + r * 0.3, r * 0.5, r * 0.5, r * 0.36, 1);
  return [pL, pR];
}

function buildTeacher(root) {
  const legL = group(root, 0.2, 0.94, 0);
  shape(legL, '#e8be9c', 0, -0.52, 0, 0.14, 0.72, 0.14, 3);
  shape(legL, '#f4f0e6', 0, -0.8, 0, 0.16, 0.14, 0.16, 3);
  shape(legL, '#4c2f23', 0, -0.88, 0.06, 0.2, 0.12, 0.34, 0);

  const legR = group(root, -0.2, 0.94, 0);
  shape(legR, '#e8be9c', 0, -0.52, 0, 0.14, 0.72, 0.14, 3);
  shape(legR, '#f4f0e6', 0, -0.8, 0, 0.16, 0.14, 0.16, 3);
  const footR = group(legR, 0, -0.88, -0.06);
  shape(footR, '#4c2f23', 0, 0, 0.12, 0.2, 0.12, 0.34, 0);

  const torso = group(root, 0, 0.94, 0);
  shape(torso, '#3a4a60', 0, 0.08, 0, 0.74, 0.68, 0.52, 3);
  for (let k = -2; k <= 2; k++) shape(torso, '#2c384a', k * 0.12, 0.06, 0.24, 0.04, 0.62, 0.06, 0);
  shape(torso, '#faf4e6', 0, 0.7, 0.03, 0.6, 0.66, 0.42, 0);
  shape(torso, '#d89f2c', -0.24, 0.7, 0, 0.28, 0.72, 0.48, 0);
  shape(torso, '#d89f2c', 0.24, 0.7, 0, 0.28, 0.72, 0.48, 0);
  shape(torso, '#d89f2c', 0, 0.72, -0.14, 0.74, 0.7, 0.24, 0);
  for (let b = 0; b < 3; b++) shape(torso, '#fff7e0', -0.11, 0.5 + b * 0.16, 0.25, 0.05, 0.05, 0.04, 1);
  rot(shape(torso, '#ffffff', -0.11, 1.02, 0.18, 0.16, 0.08, 0.04, 0), 0, 0, 0.35);
  rot(shape(torso, '#ffffff', 0.11, 1.02, 0.18, 0.16, 0.08, 0.04, 0), 0, 0, -0.35);

  const lanyard = group(torso, 0, 0.98, 0.24);
  rot(shape(lanyard, '#c9332b', -0.06, -0.14, 0, 0.03, 0.28, 0.02, 0), 0, 0, 0.2);
  rot(shape(lanyard, '#c9332b', 0.06, -0.14, 0, 0.03, 0.28, 0.02, 0), 0, 0, -0.2);
  shape(lanyard, '#ffffff', 0, -0.34, 0.01, 0.2, 0.16, 0.03, 0);
  shape(lanyard, '#d6362c', 0, -0.29, 0.025, 0.2, 0.05, 0.02, 0);

  const head = group(torso, 0, 1.12, 0);
  shape(head, '#efc29b', 0, 0.04, 0, 0.18, 0.18, 0.18, 3);
  shape(head, '#f5cca7', 0, 0.3, 0, 0.54, 0.58, 0.52, 1);
  shape(head, '#8c8f99', 0, 0.38, -0.06, 0.58, 0.48, 0.52, 1);
  shape(head, '#777b86', -0.24, 0.3, -0.02, 0.16, 0.34, 0.34, 1);
  shape(head, '#777b86', 0.24, 0.3, -0.02, 0.16, 0.34, 0.34, 1);

  const bun = group(head, 0, 0.68, -0.06);
  shape(bun, '#8a8e99', 0, 0.04, 0, 0.34, 0.3, 0.34, 1);
  const pencil = rot(group(bun, 0, 0.08, 0), 0, 0, -0.58);
  shape(pencil, '#f5c531', 0, 0, 0, 0.05, 0.66, 0.05, 3);
  shape(pencil, '#d4d8df', 0, 0.33, 0, 0.055, 0.05, 0.055, 3);
  shape(pencil, '#f28ca8', 0, 0.38, 0, 0.052, 0.07, 0.052, 3);
  shape(pencil, '#e7c196', 0, -0.35, 0, 0.04, 0.06, 0.04, 3);
  shape(pencil, '#252930', 0, -0.39, 0, 0.022, 0.04, 0.022, 3);

  addEyes(head, 0.32, 0.22, 0.12, 0.1, '#263042');
  const glasses = group(head, 0, 0.32, 0.27);
  shape(glasses, '#422619', -0.13, 0, 0, 0.21, 0.16, 0.04, 2);
  shape(glasses, '#422619', 0.13, 0, 0, 0.21, 0.16, 0.04, 2);
  shape(glasses, '#422619', 0, 0.02, 0, 0.08, 0.03, 0.03, 0);
  rot(shape(glasses, '#5c3422', -0.23, 0.07, 0, 0.08, 0.04, 0.04, 0), 0, 0, -0.4);
  rot(shape(glasses, '#5c3422', 0.23, 0.07, 0, 0.08, 0.04, 0.04, 0), 0, 0, 0.4);

  const browL = rot(shape(head, '#6f737d', 0.12, 0.44, 0.24, 0.16, 0.04, 0.04, 0), 0, 0, 0.28);
  const browR = rot(shape(head, '#6f737d', -0.12, 0.44, 0.24, 0.16, 0.04, 0.04, 0), 0, 0, -0.28);
  shape(head, '#e8b38a', 0, 0.24, 0.27, 0.07, 0.08, 0.09, 1);
  shape(head, '#b83c4c', 0, 0.14, 0.24, 0.15, 0.045, 0.04, 0);

  const armR = group(torso, -0.44, 0.94, 0);
  shape(armR, '#d89f2c', -0.04, -0.2, 0.06, 0.18, 0.46, 0.18, 3);
  const foreR = group(armR, -0.06, -0.4, 0.12);
  rot(shape(foreR, '#d89f2c', 0, 0, 0.18, 0.16, 0.36, 0.16, 3), PI / 2, 0, 0);
  shape(foreR, '#f5cca7', 0, 0, 0.38, 0.14, 0.13, 0.14, 1);
  const ruler = rot(group(foreR, -0.02, 0.04, 0.44), 0.72, 0, 0.12);
  shape(ruler, '#eab844', 0, 0.34, 0, 0.07, 0.96, 0.025, 0);
  for (let m = 0; m < 6; m++) shape(ruler, '#4e3618', 0.015, -0.04 + m * 0.14, 0.015, 0.035, 0.014, 0.01, 0);

  const armL = group(torso, 0.44, 0.94, 0);
  shape(armL, '#d89f2c', 0.04, -0.2, 0.06, 0.18, 0.46, 0.18, 3);
  const foreL = group(armL, 0.06, -0.4, 0.1);
  rot(shape(foreL, '#d89f2c', 0, 0, 0.18, 0.16, 0.36, 0.16, 3), PI / 2, 0, 0);
  shape(foreL, '#f5cca7', 0, 0, 0.38, 0.14, 0.13, 0.14, 1);
  const board = rot(group(foreL, 0.08, 0.08, 0.44), -0.45, -0.35, 0.1);
  shape(board, '#7c4c2a', 0, 0, 0, 0.38, 0.5, 0.035, 0);
  shape(board, '#c8d0db', 0, 0.22, 0.025, 0.14, 0.06, 0.03, 0);
  shape(board, '#ffffff', 0, -0.02, 0.022, 0.32, 0.4, 0.016, 0);
  for (let l = 0; l < 4; l++) shape(board, '#6d7a8c', 0, 0.1 - l * 0.08, 0.034, 0.22, 0.018, 0.01, 0);
  rot(shape(board, '#d6382e', 0.14, -0.08, 0.05, 0.03, 0.22, 0.03, 3), 0, 0, -0.5);

  return (t, speed = 1) => {
    const s = t * speed;
    const tap = max(0, sin(s * 7.2));
    footR.rotation.x = -tap * 0.42;
    torso.position.y = 0.94 + sin(s * 3.6) * 0.035;
    torso.rotation.x = 0.06 + sin(s * 1.8) * 0.08;
    torso.rotation.z = sin(s * 1.8) * 0.05;
    head.rotation.x = 0.12 * sin(s * 1.8 - 0.5);
    head.rotation.y = sin(s * 1.2) * 0.28;
    head.rotation.z = sin(s * 2.4) * 0.08;
    bun.rotation.z = sin(s * 5.2) * 0.14;
    browL.rotation.z = 0.24 + sin(s * 3.6) * 0.16;
    browR.rotation.z = -0.24 - sin(s * 3.6) * 0.16;
    lanyard.rotation.z = sin(s * 3.6 - 0.8) * 0.18;
    armR.rotation.x = -0.35 - max(0, sin(s * 3.6)) * 0.55;
    foreR.rotation.x = -0.25 - sin(s * 7.2) * 0.22;
    armL.rotation.x = -0.2 + sin(s * 1.8) * 0.18;
    board.rotation.y = -0.35 + sin(s * 1.8) * 0.2;
  };
}

function buildHOA(root) {
  const makeLeg = (sx) => {
    const g = group(root, sx * 0.4, 0.72, 0);
    shape(g, '#f2efe8', 0, -0.32, 0, 0.24, 0.54, 0.24, 3);
    shape(g, '#e4dfd3', 0, -0.08, 0, 0.3, 0.09, 0.3, 0);
    shape(g, '#3e7b38', 0, -0.5, 0, 0.36, 0.16, 0.36, 1);
    shape(g, '#9ea4aa', 0, -0.64, 0.04, 0.34, 0.16, 0.44, 0);
    return g;
  };
  const legL = makeLeg(1);
  const legR = makeLeg(-1);

  const fort = group(root, 0, 0.72, 0);
  shape(fort, '#a9a295', 0, 0.1, 0, 1.44, 0.22, 1.1, 0);
  shape(fort, '#dacdb7', 0, 0.8, 0, 1.36, 1.38, 1.02, 0);
  for (const sx of [-1, 1]) {
    shape(fort, '#f6f4ee', sx * 0.66, 0.8, 0.49, 0.1, 1.38, 0.1, 0);
    shape(fort, '#f6f4ee', sx * 0.66, 0.8, -0.49, 0.1, 1.38, 0.1, 0);
  }
  shape(fort, '#f6f4ee', 0, 0.26, 0.56, 1.44, 0.06, 0.04, 0);
  for (let p = -3; p <= 3; p++) {
    shape(fort, '#fbfaf6', p * 0.2, 0.28, 0.58, 0.08, 0.32, 0.04, 0);
    rot(shape(fort, '#fbfaf6', p * 0.2, 0.46, 0.58, 0.06, 0.06, 0.04, 0), 0, 0, PI / 4);
  }

  shape(fort, '#f6f4ee', 0, 0.46, 0.52, 0.42, 0.62, 0.06, 0);
  const door = group(fort, 0, 0.46, 0.55);
  shape(door, '#6d3929', 0, 0, 0, 0.34, 0.54, 0.05, 0);
  shape(door, '#e8bc48', 0, 0.08, 0.035, 0.08, 0.08, 0.025, 2);
  shape(door, '#e8bc48', 0.11, -0.02, 0.035, 0.04, 0.04, 0.04, 1);
  for (const sx of [-1, 1]) {
    shape(fort, '#2c323b', sx * 0.3, 0.62, 0.55, 0.08, 0.14, 0.08, 0);
    shape(fort, '#ffe37a', sx * 0.3, 0.62, 0.56, 0.06, 0.09, 0.06, 1);
  }

  const eyeWin = (sx) => {
    shape(fort, '#f6f4ee', sx * 0.34, 1.14, 0.52, 0.36, 0.38, 0.06, 0);
    shape(fort, '#fff1a6', sx * 0.34, 1.14, 0.54, 0.28, 0.3, 0.04, 0);
    shape(fort, '#2a3342', sx * 0.34, 1.12, 0.565, 0.11, 0.13, 0.03, 1);
    shape(fort, '#f6f4ee', sx * 0.34, 1.14, 0.57, 0.28, 0.03, 0.02, 0);
    shape(fort, '#f6f4ee', sx * 0.34, 1.14, 0.57, 0.03, 0.3, 0.02, 0);
    shape(fort, '#2a5a3c', sx * 0.57, 1.14, 0.53, 0.11, 0.38, 0.05, 0);
    return rot(shape(fort, '#244d33', sx * 0.34, 1.38, 0.57, 0.42, 0.09, 0.06, 0), 0, 0, sx * 0.22);
  };
  const browL = eyeWin(1);
  const browR = eyeWin(-1);

  shape(fort, '#f6f4ee', 0, 1.52, 0, 1.54, 0.08, 1.18, 0);
  shape(fort, '#48505e', 0, 1.66, 0, 1.44, 0.2, 1.1, 0);
  shape(fort, '#3c4350', 0, 1.84, 0, 1.12, 0.2, 0.88, 0);
  shape(fort, '#313742', 0, 2.0, 0, 0.76, 0.18, 0.64, 0);
  const finial = group(fort, 0, 2.12, 0);
  shape(finial, '#d9ab3a', 0, 0.08, 0, 0.06, 0.18, 0.06, 3);
  rot(shape(finial, '#7d4b2a', 0, 0.16, 0, 0.07, 0.32, 0.07, 3), 0, 0, PI / 2);
  shape(finial, '#d9ab3a', -0.14, 0.16, 0, 0.1, 0.12, 0.1, 3);
  shape(finial, '#d9ab3a', 0.14, 0.16, 0, 0.1, 0.12, 0.1, 3);

  shape(fort, '#9e4838', 0.42, 1.94, -0.14, 0.22, 0.46, 0.22, 0);
  shape(fort, '#dad3c6', 0.42, 2.18, -0.14, 0.26, 0.06, 0.26, 0);
  const puffs = [0, 1, 2].map(() => shape(fort, '#cfd5de', 0.42, 2.26, -0.14, 0.14, 0.14, 0.14, 1));

  const mailArm = group(fort, -0.74, 0.86, 0.08);
  rot(shape(mailArm, '#f4f1ea', -0.1, 0, 0, 0.09, 0.28, 0.09, 0), 0, 0, PI / 2);
  const box = group(mailArm, -0.22, 0.06, 0.08);
  shape(box, '#e2e6ec', 0, 0, 0, 0.24, 0.2, 0.34, 0);
  rot(shape(box, '#e2e6ec', 0, 0.1, 0, 0.24, 0.34, 0.24, 3), PI / 2, 0, 0);
  const mailFlag = group(box, -0.13, 0.02, 0.02);
  shape(mailFlag, '#d9362b', 0, 0.1, 0, 0.025, 0.2, 0.04, 0);
  shape(mailFlag, '#d9362b', 0, 0.18, 0.05, 0.025, 0.08, 0.1, 0);
  const fineCard = shape(box, '#ffe14d', 0, 0.02, 0.14, 0.16, 0.12, 0.02, 0);

  const ruleArm = group(fort, 0.74, 0.86, 0.08);
  rot(shape(ruleArm, '#f4f1ea', 0.12, 0, 0, 0.09, 0.3, 0.09, 0), 0, 0, PI / 2);
  const ruler = group(ruleArm, 0.24, 0.02, 0.12);
  shape(ruler, '#f2c12e', 0, 0.18, 0, 0.1, 0.76, 0.04, 0);
  shape(ruler, '#2f3542', 0, 0.56, 0.06, 0.12, 0.05, 0.16, 0);
  for (let t = 0; t < 5; t++) shape(ruler, '#2f3542', -0.02, -0.1 + t * 0.14, 0.025, 0.05, 0.02, 0.01, 0);

  return (t, speed = 1) => {
    const s = t * speed;
    const w = sin(s * 3.1);
    legL.rotation.x = w * 0.34;
    legR.rotation.x = -w * 0.34;
    fort.position.y = 0.72 + abs(w) * 0.08;
    fort.rotation.z = w * 0.065;
    fort.rotation.y = sin(s * 1.55) * 0.12;
    door.rotation.x = -max(0, sin(s * 6.2)) * 0.24;
    browL.rotation.z = 0.22 + sin(s * 3.1) * 0.12;
    browR.rotation.z = -0.22 - sin(s * 3.1) * 0.12;
    mailArm.rotation.x = -0.15 + sin(s * 3.1) * 0.22;
    const pop = max(0, sin(s * 2.5));
    mailFlag.rotation.x = -pop * 1.2;
    fineCard.position.z = 0.14 + pop * 0.22;
    ruleArm.rotation.x = -0.3 - abs(sin(s * 4.5)) * 0.55;
    finial.rotation.y = sin(s * 2.0) * 0.8;
    puffs.forEach((pf, idx) => {
      const ph = (((s * 0.9 + idx / 3) % 1) + 1) % 1;
      pf.position.set(0.42 + sin(s * 2 + idx) * 0.05, 2.24 + ph * 0.42, -0.14);
      const sc = 0.45 + sin(ph * PI) * 0.9;
      scl(pf, sc, sc, sc);
    });
  };
}

function buildMondayWizard(root) {
  const slipL = group(root, 0.2, 0.07, 0.08);
  shape(slipL, '#2c224c', 0, 0, 0, 0.18, 0.14, 0.32, 0);
  shape(slipL, '#e8bc48', 0, 0.04, 0.18, 0.1, 0.1, 0.1, 1);
  const slipR = group(root, -0.2, 0.07, 0.08);
  shape(slipR, '#2c224c', 0, 0, 0, 0.18, 0.14, 0.32, 0);
  shape(slipR, '#e8bc48', 0, 0.04, 0.18, 0.1, 0.1, 0.1, 1);

  const wiz = group(root, 0, 0.12, 0);
  shape(wiz, '#252248', 0, 0.38, 0, 0.94, 0.72, 0.86, 3);
  shape(wiz, '#2c2856', 0, 0.98, 0, 0.74, 0.62, 0.68, 3);
  shape(wiz, '#332e63', 0, 1.42, 0, 0.58, 0.36, 0.52, 3);
  rot(shape(wiz, '#eab93b', 0, 0.08, 0, 0.96, 0.96, 0.06, 2), PI / 2, 0, 0);
  shape(wiz, '#5b3a8f', 0, 0.88, 0.36, 0.26, 1.18, 0.06, 0);
  shape(wiz, '#eab93b', 0, 1.12, 0.41, 0.2, 0.2, 0.05, 2);
  shape(wiz, '#fff8e2', 0, 1.12, 0.4, 0.15, 0.15, 0.03, 1);
  shape(wiz, '#1e2230', 0, 1.15, 0.43, 0.025, 0.08, 0.015, 0);

  const head = group(wiz, 0, 1.62, 0);
  shape(head, '#d8dceb', 0, 0.2, 0, 0.48, 0.5, 0.46, 1);
  shape(head, '#746c92', -0.11, 0.21, 0.21, 0.11, 0.06, 0.05, 1);
  shape(head, '#746c92', 0.11, 0.21, 0.21, 0.11, 0.06, 0.05, 1);
  addEyes(head, 0.24, 0.2, 0.11, 0.09, '#ffae2b', '#231f3a');
  const browL = rot(shape(head, '#eef2fa', 0.12, 0.34, 0.22, 0.18, 0.06, 0.07, 0), 0, 0, 0.32);
  const browR = rot(shape(head, '#eef2fa', -0.12, 0.34, 0.22, 0.18, 0.06, 0.07, 0), 0, 0, -0.32);
  shape(head, '#c6cbe0', 0, 0.17, 0.26, 0.09, 0.1, 0.12, 1);
  const beard = group(head, 0, 0.06, 0.2);
  shape(beard, '#f2f5fb', 0, -0.1, 0.02, 0.4, 0.32, 0.22, 1);
  shape(beard, '#e4e9f5', 0, -0.32, 0.04, 0.28, 0.32, 0.16, 1);
  shape(beard, '#f2f5fb', 0, -0.5, 0.05, 0.14, 0.22, 0.12, 1);

  const hat = group(head, 0, 0.42, 0);
  shape(hat, '#211e42', 0, 0, 0, 0.94, 0.07, 0.94, 3);
  shape(hat, '#c93838', 0, 0.09, 0, 0.56, 0.12, 0.56, 3);
  shape(hat, '#ffffff', 0, 0.1, 0.29, 0.2, 0.14, 0.03, 0);
  shape(hat, '#d93829', 0, 0.15, 0.31, 0.2, 0.04, 0.02, 0);
  shape(hat, '#27234f', 0, 0.28, -0.02, 0.46, 0.32, 0.46, 3);
  const hatMid = rot(group(hat, 0, 0.44, -0.04), -0.16, 0, 0.18);
  shape(hatMid, '#2d285c', 0, 0.14, 0, 0.3, 0.3, 0.3, 3);
  const hatTip = rot(group(hatMid, 0.02, 0.28, 0), -0.25, 0, 0.25);
  shape(hatTip, '#352f6e', 0, 0.1, 0, 0.15, 0.22, 0.15, 3);
  shape(hatTip, '#f0c430', 0, 0.22, 0, 0.11, 0.11, 0.04, 2);

  const staffArm = group(wiz, -0.5, 1.36, 0.08);
  rot(shape(staffArm, '#2e295b', -0.06, -0.16, 0.12, 0.2, 0.46, 0.2, 3), 0.7, 0, 0.2);
  shape(staffArm, '#d8dceb', -0.12, -0.26, 0.32, 0.14, 0.14, 0.14, 1);
  const staff = group(staffArm, -0.14, -0.24, 0.34);
  shape(staff, '#543825', 0, 0.1, 0, 0.08, 1.65, 0.08, 3);
  const clock = group(staff, 0, 0.96, 0);
  rot(shape(clock, '#d93829', 0, 0, 0, 0.36, 0.14, 0.36, 3), PI / 2, 0, 0);
  rot(shape(clock, '#ffffff', 0, 0, 0.06, 0.3, 0.04, 0.3, 3), PI / 2, 0, 0);
  const handH = group(clock, 0, 0, 0.09);
  shape(handH, '#1e2230', 0, 0.04, 0, 0.028, 0.1, 0.015, 0);
  const handM = group(clock, 0, 0, 0.1);
  shape(handM, '#d93829', 0, 0.055, 0, 0.02, 0.13, 0.015, 0);
  const bellL = shape(clock, '#f0c430', 0.16, 0.18, 0, 0.14, 0.12, 0.14, 1);
  const bellR = shape(clock, '#f0c430', -0.16, 0.18, 0, 0.14, 0.12, 0.14, 1);
  shape(clock, '#d5dce6', 0, 0.22, 0, 0.03, 0.12, 0.03, 3);

  const bookArm = group(wiz, 0.5, 1.32, 0.12);
  rot(shape(bookArm, '#2e295b', 0.06, -0.14, 0.12, 0.2, 0.44, 0.2, 3), 0.85, 0, -0.2);
  shape(bookArm, '#d8dceb', 0.12, -0.22, 0.32, 0.14, 0.14, 0.14, 1);
  const cal = rot(group(bookArm, 0.14, -0.12, 0.4), -0.35, -0.25, 0);
  shape(cal, '#ffffff', 0, 0, 0, 0.44, 0.5, 0.05, 0);
  shape(cal, '#d63636', 0, 0.18, 0.03, 0.44, 0.14, 0.02, 0);
  for (let r = -1.5; r <= 1.5; r++) shape(cal, '#b8c2d1', r * 0.1, 0.26, 0.02, 0.06, 0.07, 0.03, 2);
  shape(cal, '#e63946', -0.1, 0.02, 0.035, 0.12, 0.1, 0.02, 0);
  for (let gx = 0; gx < 3; gx++)
    for (let gy = 0; gy < 3; gy++) {
      if (gx || gy) shape(cal, '#3c4357', -0.1 + gx * 0.1, 0.02 - gy * 0.09, 0.032, 0.07, 0.06, 0.012, 0);
    }

  const orbit = group(wiz, 0, 1.4, 0);
  const pages = [0, 1, 2].map((idx) => {
    const a = (idx * PI * 2) / 3;
    const pg = group(orbit, cos(a) * 0.84, 0, sin(a) * 0.72);
    shape(pg, '#ffffff', 0, 0, 0, 0.18, 0.22, 0.02, 0);
    shape(pg, '#d93829', 0, 0.08, 0.012, 0.18, 0.06, 0.01, 0);
    return pg;
  });

  return (t, speed = 1) => {
    const s = t * speed;
    wiz.position.y = 0.12 + sin(s * 2.4) * 0.07;
    wiz.rotation.z = sin(s * 1.4) * 0.06;
    slipL.position.z = 0.08 + sin(s * 2.8) * 0.06;
    slipR.position.z = 0.08 - sin(s * 2.8) * 0.06;
    head.rotation.y = sin(s * 1.3) * 0.22;
    beard.rotation.x = sin(s * 2.4 - 0.6) * 0.1;
    hatMid.rotation.z = 0.18 + sin(s * 2.4 - 0.5) * 0.12;
    browL.rotation.z = 0.32 + sin(s * 3.2) * 0.12;
    browR.rotation.z = -0.32 - sin(s * 3.2) * 0.12;
    const ring = max(0, sin(s * 2.2));
    staffArm.rotation.x = -0.25 + sin(s * 2.4) * 0.2;
    clock.rotation.z = sin(s * 28) * 0.18 * ring;
    bellL.position.y = 0.18 + abs(sin(s * 28)) * 0.03 * ring;
    bellR.position.y = 0.18 + abs(cos(s * 28)) * 0.03 * ring;
    handM.rotation.z = -s * 5.2;
    handH.rotation.z = -s * 0.7;
    bookArm.rotation.x = -0.2 + cos(s * 2.4) * 0.18;
    cal.rotation.z = sin(s * 2.4) * 0.14;
    orbit.rotation.y = s * 1.1;
    pages.forEach((pg, idx) => {
      pg.position.y = sin(s * 2.8 + idx * 2.1) * 0.22;
      pg.rotation.y = -s * 1.1 + sin(s * 2 + idx) * 0.4;
      pg.rotation.z = sin(s * 3.1 + idx) * 0.25;
    });
  };
}

function buildToddler(root) {
  const makeLeg = (sx) => {
    const g = group(root, sx * 0.28, 0.74, 0);
    shape(g, '#f9cba7', 0, -0.3, 0, 0.3, 0.52, 0.3, 3);
    shape(g, '#ffe052', 0, -0.54, 0, 0.27, 0.14, 0.27, 3);
    shape(g, '#e84855', 0, -0.63, 0.06, 0.3, 0.14, 0.4, 0);
    shape(g, '#ffffff', 0, -0.71, 0.06, 0.32, 0.06, 0.42, 0);
    shape(g, '#ffffff', 0, -0.59, 0.16, 0.26, 0.04, 0.08, 0);
    return g;
  };
  const legL = makeLeg(1);
  const legR = makeLeg(-1);

  const body = group(root, 0, 0.74, 0);
  shape(body, '#fcfdff', 0, 0.24, 0, 0.94, 0.62, 0.8, 1);
  shape(body, '#4ea8de', -0.44, 0.32, 0.14, 0.12, 0.14, 0.22, 0);
  shape(body, '#4ea8de', 0.44, 0.32, 0.14, 0.12, 0.14, 0.22, 0);
  rot(shape(body, '#c3cfde', 0.18, 0.32, 0.38, 0.18, 0.035, 0.035, 0), 0, 0, 0.3);
  shape(body, '#ffca3a', 0.27, 0.35, 0.39, 0.09, 0.09, 0.05, 1);

  shape(body, '#ff6b6b', 0, 0.72, 0, 0.84, 0.62, 0.72, 1);
  shape(body, '#ffd166', 0, 0.72, 0, 0.86, 0.14, 0.74, 3);
  shape(body, '#6dc2f4', 0, 0.82, 0.33, 0.44, 0.34, 0.08, 1);
  shape(body, '#ffd166', 0, 0.8, 0.37, 0.14, 0.14, 0.04, 1);

  const head = group(body, 0, 1.06, 0.02);
  shape(head, '#fad0ae', 0, 0.54, 0, 1.04, 0.98, 0.98, 1);
  shape(head, '#f6be98', -0.52, 0.52, 0, 0.16, 0.22, 0.16, 1);
  shape(head, '#f6be98', 0.52, 0.52, 0, 0.16, 0.22, 0.16, 1);
  shape(head, '#ff94a8', -0.3, 0.4, 0.4, 0.22, 0.15, 0.1, 1);
  shape(head, '#ff94a8', 0.3, 0.4, 0.4, 0.22, 0.15, 0.1, 1);
  addEyes(head, 0.58, 0.42, 0.22, 0.22, '#2563eb');
  shape(head, '#ffffff', 0.25, 0.62, 0.53, 0.05, 0.05, 0.04, 1);
  shape(head, '#ffffff', -0.19, 0.62, 0.53, 0.05, 0.05, 0.04, 1);
  const browL = rot(shape(head, '#d49a35', 0.22, 0.77, 0.45, 0.24, 0.06, 0.06, 0), 0, 0, 0.3);
  const browR = rot(shape(head, '#d49a35', -0.22, 0.77, 0.45, 0.24, 0.06, 0.06, 0), 0, 0, -0.3);
  shape(head, '#f3b78f', 0, 0.47, 0.49, 0.11, 0.09, 0.11, 1);

  const paci = group(head, 0, 0.3, 0.48);
  shape(paci, '#2ec4b6', 0, 0, 0, 0.26, 0.18, 0.07, 1);
  shape(paci, '#ffd166', 0, 0, 0.05, 0.11, 0.11, 0.08, 1);
  shape(paci, '#ffffff', 0, -0.05, 0.08, 0.14, 0.14, 0.035, 2);

  const curl = group(head, 0, 1.02, 0.06);
  shape(curl, '#f3b73f', 0, 0.08, 0, 0.22, 0.22, 0.1, 2);
  shape(curl, '#f3b73f', 0.1, 0.02, 0.04, 0.14, 0.14, 0.14, 1);

  const armR = group(body, -0.46, 0.88, 0.04);
  rot(shape(armR, '#fad0ae', -0.16, -0.08, 0.12, 0.24, 0.48, 0.24, 3), 0.75, 0, -0.65);
  shape(armR, '#fad0ae', -0.32, -0.14, 0.28, 0.2, 0.2, 0.2, 1);
  const rattle = rot(group(armR, -0.36, -0.1, 0.32), 0.3, 0, 0.35);
  shape(rattle, '#ff595e', 0, 0.16, 0, 0.08, 0.4, 0.08, 3);
  shape(rattle, '#ffca3a', 0, 0.4, 0, 0.32, 0.32, 0.32, 1);
  rot(shape(rattle, '#8ac926', 0, 0.4, 0, 0.36, 0.36, 0.06, 2), PI / 2, 0, 0);
  shape(rattle, '#1982c4', 0, 0.4, 0, 0.36, 0.36, 0.06, 2);

  const armL = group(body, 0.46, 0.88, 0.04);
  rot(shape(armL, '#fad0ae', 0.16, -0.08, 0.12, 0.24, 0.48, 0.24, 3), 0.75, 0, 0.65);
  shape(armL, '#fad0ae', 0.32, -0.14, 0.28, 0.2, 0.2, 0.2, 1);
  const block = rot(group(armL, 0.38, 0.04, 0.34), 0.15, -0.3, -0.2);
  shape(block, '#4ea8de', 0, 0, 0, 0.38, 0.38, 0.38, 0);
  shape(block, '#ffd166', 0, 0, 0.195, 0.3, 0.3, 0.02, 0);
  shape(block, '#e63946', 0, 0.02, 0.21, 0.16, 0.2, 0.02, 0);
  shape(block, '#ffd166', 0, -0.03, 0.22, 0.08, 0.1, 0.015, 0);

  return (t, speed = 1) => {
    const s = t * speed;
    const stomp = sin(s * 4.6);
    legL.rotation.x = max(0, stomp) * 0.55 - 0.1;
    legR.rotation.x = max(0, -stomp) * 0.55 - 0.1;
    const bounce = abs(stomp);
    body.position.y = 0.74 + bounce * 0.1;
    scl(body, 1 + (1 - bounce) * 0.05, 1 - (1 - bounce) * 0.05, 1 + (1 - bounce) * 0.05);
    body.rotation.z = stomp * 0.09;
    head.rotation.z = -stomp * 0.15 + sin(s * 2.3) * 0.06;
    head.rotation.x = sin(s * 4.6 - 0.4) * 0.1;
    curl.rotation.z = sin(s * 9.2) * 0.24;
    paci.position.z = 0.48 + sin(s * 12) * 0.025;
    browL.rotation.z = 0.26 + sin(s * 4.6) * 0.18;
    browR.rotation.z = -0.26 - sin(s * 4.6) * 0.18;
    armR.rotation.x = -0.3 - sin(s * 9.2) * 0.45;
    rattle.rotation.z = 0.35 + sin(s * 18.4) * 0.3;
    armL.rotation.x = -0.25 + sin(s * 4.6) * 0.42;
    block.rotation.y = -0.3 + sin(s * 2.3) * 0.3;
  };
}

function buildPhone(root) {
  const makeCordLeg = (sx) => {
    const g = group(root, sx * 0.34, 0.76, 0);
    for (let c = 0; c < 6; c++) {
      rot(shape(g, '#202632', 0, -0.08 - c * 0.095, 0, 0.2, 0.2, 0.075, 2), PI / 2 + 0.25 * sx, 0, 0);
    }
    shape(g, '#1b202b', 0, -0.68, 0.06, 0.32, 0.16, 0.42, 0);
    shape(g, '#475569', 0, -0.62, 0.24, 0.22, 0.04, 0.06, 0);
    return g;
  };
  const legL = makeCordLeg(1);
  const legR = makeCordLeg(-1);

  const chassis = group(root, 0, 0.76, 0);
  shape(chassis, '#262e3e', 0, 0.84, 0, 1.12, 1.62, 0.5, 0);
  shape(chassis, '#8d9ab2', -0.57, 0.84, 0, 0.07, 1.56, 0.42, 0);
  shape(chassis, '#8d9ab2', 0.57, 0.84, 0, 0.07, 1.56, 0.42, 0);
  shape(chassis, '#0e2842', 0, 1.18, 0.26, 0.92, 0.74, 0.04, 0);

  for (const sx of [-1, 1]) {
    shape(chassis, '#5ce1e6', sx * 0.25, 1.32, 0.29, 0.18, 0.18, 0.05, 1);
    shape(chassis, '#0c1f33', sx * 0.25, 1.32, 0.31, 0.08, 0.08, 0.03, 1);
  }
  const spinner = group(chassis, 0, 1.38, 0.3);
  for (let d = 0; d < 6; d++) {
    const a = (d * PI * 2) / 6;
    shape(spinner, d % 2 ? '#5ce1e6' : '#a5f3fc', cos(a) * 0.09, sin(a) * 0.09, 0, 0.038, 0.038, 0.025, 1);
  }
  const recDot = shape(chassis, '#ff3b30', 0.37, 1.48, 0.3, 0.065, 0.065, 0.03, 1);

  const eqBars = [-2, -1, 0, 1, 2].map((b) =>
    shape(chassis, '#4ff0d0', b * 0.13, 0.98, 0.3, 0.075, 0.16, 0.03, 0),
  );

  shape(chassis, '#19202d', 0, 0.42, 0.26, 0.88, 0.62, 0.04, 0);
  for (let r = 0; r < 4; r++) {
    for (let c = -1; c <= 1; c++) {
      const zeroBtn = r === 3 && c === 0;
      shape(chassis, zeroBtn ? '#ff4757' : '#d8e0ec', c * 0.23, 0.61 - r * 0.13, 0.295, 0.16, 0.09, 0.05, 0);
    }
  }

  for (const sx of [-1, 1]) shape(chassis, '#b4bfd0', sx * 0.3, 1.72, 0, 0.1, 0.16, 0.12, 0);
  const handset = group(chassis, 0, 1.88, 0);
  rot(shape(handset, '#1e2432', 0, 0.04, 0, 0.2, 0.94, 0.2, 3), 0, 0, PI / 2);
  shape(handset, '#1e2432', -0.48, -0.02, 0, 0.28, 0.28, 0.28, 1);
  shape(handset, '#1e2432', 0.48, -0.02, 0, 0.28, 0.28, 0.28, 1);
  shape(handset, '#525e75', -0.48, -0.14, 0, 0.22, 0.06, 0.22, 3);
  shape(handset, '#525e75', 0.48, -0.14, 0, 0.22, 0.06, 0.22, 3);

  const beacon = group(chassis, 0, 2.08, 0);
  shape(beacon, '#4c566a', 0, 0, 0, 0.14, 0.1, 0.14, 3);
  shape(beacon, '#ffb703', 0, 0.1, 0, 0.15, 0.15, 0.15, 1);

  const boom = group(chassis, -0.58, 1.18, 0.08);
  rot(shape(boom, '#374151', 0.18, -0.14, 0.22, 0.035, 0.52, 0.035, 3), 0.7, 0, -0.65);
  shape(boom, '#171c26', 0.36, -0.22, 0.38, 0.11, 0.09, 0.11, 1);

  const makeArm = (sx) => {
    const a = group(chassis, sx * 0.6, 1.12, 0.04);
    for (let k = 0; k < 5; k++) {
      rot(
        shape(a, '#202632', sx * (0.08 + k * 0.06), -0.04 - k * 0.06, k * 0.05, 0.15, 0.15, 0.06, 2),
        0.5,
        sx * 0.8,
        0,
      );
    }
    shape(a, '#e8eef7', sx * 0.36, -0.3, 0.3, 0.18, 0.24, 0.06, 0);
    shape(a, sx > 0 ? '#3b82f6' : '#f59e0b', sx * 0.36, -0.3, 0.335, 0.1, 0.14, 0.02, 0);
    return a;
  };
  const armL = makeArm(1);
  const armR = makeArm(-1);

  return (t, speed = 1) => {
    const s = t * speed;
    chassis.position.y = 0.76 + abs(sin(s * 3.4)) * 0.07;
    chassis.rotation.z = sin(s * 1.7) * 0.07;
    chassis.rotation.y = sin(s * 1.1) * 0.14;
    legL.rotation.x = sin(s * 3.4) * 0.26;
    legR.rotation.x = -sin(s * 3.4) * 0.26;
    spinner.rotation.z = -s * 4.5;
    const rec = sin(s * 6) > 0 ? 1.1 : 0.45;
    scl(recDot, rec, rec, 1);
    eqBars.forEach((bar, i) => {
      const h = 0.4 + abs(sin(s * 8.5 + i * 1.1)) * 1.4;
      scl(bar, 1, h, 1);
    });
    const ring = max(0, sin(s * 2.6));
    handset.position.y = 1.88 + ring * 0.11;
    handset.rotation.z = sin(s * 30) * 0.14 * ring;
    const bSc = 0.85 + ring * 0.35;
    scl(beacon, bSc, bSc, bSc);
    armL.rotation.x = -0.25 + sin(s * 3.4) * 0.35;
    armR.rotation.x = -0.25 - sin(s * 3.4) * 0.35;
    boom.rotation.y = sin(s * 3.4) * 0.08;
  };
}

function buildConsole(root) {
  const makeMechLeg = (sx) => {
    const g = group(root, sx * 0.36, 0.62, 0);
    shape(g, '#272d3d', 0, -0.24, 0, 0.24, 0.46, 0.28, 0);
    shape(g, '#a855f7', 0, -0.14, 0.15, 0.14, 0.08, 0.04, 0);
    shape(g, '#181c26', 0, -0.54, 0.06, 0.32, 0.16, 0.44, 0);
    shape(g, '#ff2e63', -0.09, -0.56, 0.28, 0.07, 0.09, 0.1, 0);
    shape(g, '#ff2e63', 0.09, -0.56, 0.28, 0.07, 0.09, 0.1, 0);
    return g;
  };
  const legL = makeMechLeg(1);
  const legR = makeMechLeg(-1);

  const core = group(root, 0, 0.62, 0);
  shape(core, '#151822', 0, 0.94, 0, 0.96, 1.62, 0.64, 0);
  rot(shape(core, '#2c3347', -0.52, 0.98, 0, 0.16, 1.72, 0.72, 0), 0, 0, 0.08);
  rot(shape(core, '#2c3347', 0.52, 0.98, 0, 0.16, 1.72, 0.72, 0), 0, 0, -0.08);
  for (let v = 0; v < 3; v++) {
    shape(core, '#ff2e63', -0.59, 0.65 + v * 0.28, 0.1, 0.05, 0.1, 0.38, 0);
    shape(core, '#ff2e63', 0.59, 0.65 + v * 0.28, 0.1, 0.05, 0.1, 0.38, 0);
  }

  shape(core, '#0a0c12', 0, 1.46, 0.33, 0.86, 0.28, 0.08, 0);
  const eyeL = rot(shape(core, '#ff2a55', 0.22, 1.47, 0.38, 0.24, 0.09, 0.04, 0), 0, 0, 0.28);
  const eyeR = rot(shape(core, '#ff2a55', -0.22, 1.47, 0.38, 0.24, 0.09, 0.04, 0), 0, 0, -0.28);
  shape(core, '#38bdf8', 0, 1.45, 0.38, 0.06, 0.06, 0.04, 1);

  shape(core, '#090b10', 0, 0.94, 0.33, 0.82, 0.13, 0.08, 0);
  const disc = group(core, 0, 0.94, 0.32);
  rot(shape(disc, '#38bdf8', 0, 0, 0.1, 0.56, 0.025, 0.56, 3), 0, 0, 0);
  rot(shape(disc, '#e0f2fe', 0, 0.015, 0.1, 0.16, 0.16, 0.02, 2), PI / 2, 0, 0);
  for (let u = -2; u <= 2; u++) shape(core, '#3b445b', u * 0.14, 0.58, 0.33, 0.08, 0.05, 0.04, 0);

  rot(shape(core, '#2c3347', -0.44, 1.9, 0, 0.16, 0.36, 0.26, 0), 0, 0, 0.28);
  rot(shape(core, '#2c3347', 0.44, 1.9, 0, 0.16, 0.36, 0.26, 0), 0, 0, -0.28);
  const crown = group(core, 0, 2.12, 0);
  shape(crown, '#ff2e63', 0, 0, 0, 0.42, 0.42, 0.06, 2);
  shape(crown, '#ff2e63', 0, 0.12, 0, 0.07, 0.26, 0.07, 0);

  const dpad = group(core, 0.84, 1.14, 0.14);
  shape(dpad, '#1f2433', 0, 0, 0, 0.34, 0.12, 0.1, 0);
  shape(dpad, '#1f2433', 0, 0, 0, 0.12, 0.34, 0.1, 0);
  shape(dpad, '#22d3ee', 0, 0, 0.06, 0.26, 0.05, 0.03, 0);
  shape(dpad, '#22d3ee', 0, 0, 0.06, 0.05, 0.26, 0.03, 0);

  const btnOrbit = group(core, -0.82, 1.14, 0.16);
  const bCircle = shape(btnOrbit, '#ef4444', 0.18, 0, 0, 0.16, 0.16, 0.05, 2);
  const bSquare = shape(btnOrbit, '#ec4899', -0.18, 0, 0, 0.15, 0.15, 0.06, 0);
  const bTri = rot(shape(btnOrbit, '#22c55e', 0, 0.19, 0, 0.15, 0.15, 0.06, 0), 0, 0, PI / 4);
  const bCross = group(btnOrbit, 0, -0.19, 0);
  rot(shape(bCross, '#3b82f6', 0, 0, 0, 0.18, 0.05, 0.05, 0), 0, 0, PI / 4);
  rot(shape(bCross, '#3b82f6', 0, 0, 0, 0.18, 0.05, 0.05, 0), 0, 0, -PI / 4);
  const btns = [bCircle, bSquare, bTri, bCross];

  const makeStick = (sx) => {
    const st = group(core, sx * 0.72, 1.72, 0.12);
    shape(st, '#202636', 0, 0, 0, 0.22, 0.08, 0.22, 3);
    shape(st, '#a855f7', 0, 0.1, 0, 0.09, 0.14, 0.09, 3);
    shape(st, '#151923', 0, 0.2, 0, 0.22, 0.08, 0.22, 3);
    rot(shape(st, '#38bdf8', 0, 0.24, 0, 0.2, 0.2, 0.03, 2), PI / 2, 0, 0);
    return st;
  };
  const stickL = makeStick(1);
  const stickR = makeStick(-1);

  return (t, speed = 1) => {
    const s = t * speed;
    core.position.y = 0.62 + sin(s * 2.6) * 0.07;
    core.rotation.y = sin(s * 1.3) * 0.12;
    legL.rotation.x = sin(s * 2.6) * 0.12;
    legR.rotation.x = -sin(s * 2.6) * 0.12;
    const ey = 0.75 + abs(sin(s * 3.8)) * 0.55;
    scl(eyeL, 1, ey, 1);
    scl(eyeR, 1, ey, 1);
    disc.position.z = 0.24 + max(0, sin(s * 2.4)) * 0.26;
    disc.rotation.y = s * 5.0;
    crown.position.y = 2.12 + sin(s * 3.2) * 0.06;
    crown.rotation.y = sin(s * 1.6) * 0.45;
    dpad.position.y = 1.14 + sin(s * 3.4) * 0.14;
    dpad.rotation.x = sin(s * 4.8) * 0.35;
    dpad.rotation.y = cos(s * 3.2) * 0.35;
    btnOrbit.position.y = 1.14 + cos(s * 3.4) * 0.14;
    btnOrbit.rotation.z = s * 1.6;
    btns.forEach((b, i) => {
      b.position.z = sin(s * 4.2 + i * 1.5) * 0.09;
      const sc = 0.9 + sin(s * 5 + i) * 0.16;
      scl(b, sc, sc, sc);
    });
    stickL.rotation.set(sin(s * 3.6) * 0.35, 0, cos(s * 3.6) * 0.35);
    stickR.rotation.set(cos(s * 3.6) * 0.35, 0, -sin(s * 3.6) * 0.35);
    stickL.position.y = 1.72 + sin(s * 2.8 + 1) * 0.08;
    stickR.position.y = 1.72 + cos(s * 2.8 + 1) * 0.08;
  };
}

function buildDennis(root) {
  const makeLeg = (sx) => {
    const g = group(root, sx * 0.17, 1.16, 0);
    shape(g, '#3d4554', 0, -0.52, 0, 0.22, 1.0, 0.24, 3);
    shape(g, '#232833', 0, -1.02, 0, 0.17, 0.08, 0.17, 3);
    shape(g, '#5b3a22', 0, -1.09, 0.06, 0.21, 0.14, 0.36, 0);
    return g;
  };
  const legL = makeLeg(1);
  const legR = makeLeg(-1);

  const torso = group(root, 0, 1.16, 0);
  shape(torso, '#3a2518', 0, 0.06, 0, 0.64, 0.09, 0.38, 0);
  shape(torso, '#cbd5e1', 0, 0.06, 0.2, 0.1, 0.08, 0.03, 0);
  shape(torso, '#ffffff', 0.26, -0.02, 0.2, 0.12, 0.16, 0.025, 0);
  shape(torso, '#2563eb', 0.26, 0.03, 0.215, 0.12, 0.04, 0.015, 0);

  shape(torso, '#5b6575', 0, 0.56, 0, 0.72, 0.94, 0.42, 0);
  shape(torso, '#d7ebff', 0, 0.68, 0.2, 0.26, 0.66, 0.05, 0);
  const head = group(torso, 0, 1.35, 0);
  shape(head, '#ffc59a', 0, 0, 0, 0.76, 0.69, 0.65, 1);
  shape(head, '#352821', 0, 0.27, -0.04, 0.8, 0.31, 0.68, 1);
  for (const x of [-0.16, 0.16]) {
    shape(head, '#19213f', x, 0, 0.31, 0.29, 0.22, 0.08);
    shape(head, '#d8edfe', x, 0, 0.33, 0.235, 0.16, 0.07);
    shape(head, '#181326', x, -0.02, 0.37, 0.045, 0.08, 0.04);
    shape(torso, '#526389', x * 3, 0.56, 0, 0.19, 0.93, 0.28);
  }
  shape(head, '#351d2e', 0, -0.15, 0.31, 0.2, 0.03, 0.04);
  shape(torso, '#bd1548', 0, 0.64, 0.255, 0.105, 0.65, 0.05);
  const bag = group(torso, 0.52, 0, 0.04);
  shape(bag, '#3d2212', 0, -0.29, 0, 0.22, 0.62, 0.95);
  shape(bag, '#ffbb46', 0.12, -0.23, 0, 0.02, 0.07, 0.16);
  return (t) => {
    legL.rotation.x = 0.56 * sin(t * 9);
    legR.rotation.x = -legL.rotation.x;
    bag.rotation.x = legR.rotation.x;
    head.rotation.y = 0.43 * sin(3 * t);
    torso.rotation.x = 0.13;
  };
}
export function complaintBoss(i) {
  const root = new Group();
  const tick = [
    buildTeacher,
    buildHOA,
    buildMondayWizard,
    buildToddler,
    buildPhone,
    buildConsole,
    buildDennis,
  ][i](root);
  if (i === 3) root.scale.setScalar(1.4);
  return {
    root,
    tick(t, windup = 0, phase = 0) {
      tick(t, 1 + phase * 0.08);
      root.rotation.z = windup * 0.085 * Math.sin(t * 9);
    },
  };
}
