import { group as G, shape as S } from './tour.js';

export function duo(parent, id) {
  const root = G(parent, 0, 0, 0);
  const PI = Math.PI;
  const sin = Math.sin;
  const cos = Math.cos;
  const abs = Math.abs;

  if (!id) {
    const legs = [];
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      const leg = G(root, s * 0.85, 1.15, 0.05);
      S(leg, '#657a49', 0, -0.45, 0, 0.56, 0.9, 0.58, 1);
      S(leg, '#48543a', 0, -0.95, 0.22, 0.72, 0.4, 1.05, 0);
      const toe = S(leg, '#d8d9b8', 0, -1.03, 0.78, 0.34, 0.32, 0.34, 3);
      toe.rotation.x = 1.45;
      legs.push(leg);
    }

    const body = G(root, 0, 2.95, 0);
    S(body, '#8ea85e', 0, 0, 0, 3.35, 3.25, 3.15, 1);
    S(body, '#a9eb2f', -0.45, -1.25, 1.05, 0.95, 0.65, 0.75, 1);

    const cr = [
      [-1.25, 0.75, 1.05, -0.35, -0.78, 0.68],
      [1.35, -0.45, 0.85, 0.25, 0.95, 0.72],
      [-1.15, -0.35, -1.05, 0.2, -2.35, 0.82],
      [0.95, 0.85, -1.1, -0.4, 2.45, 0.75],
    ];
    for (let i = 0; i < 4; i++) {
      const d = cr[i];
      const cg = G(body, d[0], d[1], d[2]);
      cg.rotation.x = d[3];
      cg.rotation.y = d[4];
      S(cg, '#6c547d', 0, 0, 0, d[5], d[5], 0.32, 2);
      S(cg, '#354527', 0, 0, -0.06, d[5] * 0.72, d[5] * 0.72, 0.22, 1);
    }

    const eyeG = G(body, 0.62, 0.44, 1.42);
    S(eyeG, '#5f4273', 0, 0, -0.05, 1.18, 1.18, 0.38, 2);
    const eyeBall = S(eyeG, '#f6ff70', 0, 0, 0.08, 0.96, 0.96, 0.88, 1);
    const irisG = G(eyeG, 0, 0, 0.46);
    S(irisG, '#e82e72', 0, 0, 0.02, 0.46, 0.46, 0.22, 1);
    S(irisG, '#14101c', 0, 0, 0.11, 0.22, 0.22, 0.14, 1);
    const lid = G(eyeG, 0, 0.38, 0.34);
    S(lid, '#6e8249', 0, 0.06, 0.04, 1.04, 0.34, 0.46, 0);

    const deadG = G(body, -0.78, 0.38, 1.38);
    S(deadG, '#241a2e', 0, 0, 0, 0.68, 0.56, 0.35, 1);
    const scar = S(deadG, '#d9ff4d', 0, 0, 0.18, 0.58, 0.11, 0.12, 0);
    scar.rotation.z = 0.65;

    const mouthG = G(body, 0, -0.62, 1.32);
    S(mouthG, '#421325', 0, 0, -0.08, 1.75, 0.92, 0.55, 0);
    for (let k = 0; k < 5; k++) {
      const th = k % 2 ? 0.34 : 0.48;
      const tooth = S(mouthG, '#f5f2d0', (k - 2) * 0.36, 0.24, 0.18, 0.24, th, 0.22, 3);
      tooth.rotation.z = PI;
    }
    const jaw = G(mouthG, 0, -0.32, 0);
    S(jaw, '#70874a', 0, -0.22, 0.08, 1.82, 0.38, 0.68, 0);
    for (let k = 0; k < 4; k++) {
      const th = k === 1 || k === 2 ? 0.32 : 0.44;
      S(jaw, '#f5f2d0', (k - 1.5) * 0.42, 0.12, 0.22, 0.22, th, 0.22, 3);
    }
    const tongue = S(jaw, '#b8ff2c', 0.18, 0.04, 0.36, 0.55, 0.16, 0.62, 1);

    const arms = [];
    const hands = [];
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      const arm = G(body, s * 1.85, -0.1, 0.15);
      S(arm, '#5c6b54', s * 0.22, 0.12, 0, 0.62, 0.58, 0.56, 1);
      const hand = G(arm, s * 0.68, -0.22, 0.28);
      S(hand, '#788f54', 0, 0, 0, 0.68, 0.64, 0.64, 0);
      for (let c = 0; c < 2; c++) {
        const claw = S(hand, '#b8ff2c', s * 0.22, (c - 0.5) * 0.34, 0.36, 0.22, 0.44, 0.22, 3);
        claw.rotation.x = 1.45;
      }
      arms.push(arm);
      hands.push(hand);
    }

    const crown = G(body, 0, 2.15, 0);
    const ring = S(crown, '#b8ff2c', 0, 0.15, 0, 2.55, 2.55, 0.16, 2);
    ring.rotation.x = 1.57;
    const chunks = [];
    for (let k = 0; k < 5; k++) {
      const a = k * 1.2566;
      const ck = S(
        crown,
        k % 2 ? '#59635a' : '#856799',
        cos(a) * 1.45,
        k % 2 ? 0.32 : 0.02,
        sin(a) * 1.45,
        0.48,
        0.44,
        0.48,
        k % 3,
      );
      chunks.push(ck);
    }

    return {
      root,
      tick(t, phase, wind, broken) {
        const p = phase | 0;
        const w = wind > 0 ? (wind < 1 ? wind : 1) : 0;
        const b = broken | 0;
        const atk = p === 2 ? 1 : 0;
        const stun = p === 3 ? 1 : 0;
        const s1 = sin(t * 4.2);
        const c1 = cos(t * 4.2);

        arms[0].visible = !(b & 1);
        arms[1].visible = !(b & 2);
        crown.visible = !(b & 4);

        legs[0].rotation.x = s1 * (stun ? 0.15 : 0.45);
        legs[1].rotation.x = -s1 * (stun ? 0.15 : 0.45);

        body.position.y = 2.95 + abs(c1) * 0.22 - w * 0.35 + atk * 0.28;
        body.position.z = -w * 0.45 + atk * 0.85;
        body.rotation.z = sin(t * 2.1) * 0.1 + stun * sin(t * 9) * 0.32;
        body.rotation.x = -w * 0.28 + atk * 0.36 + stun * 0.22;
        body.scale.set(1 + w * 0.12 - atk * 0.08, 1 - w * 0.1 + atk * 0.1, 1 + w * 0.08);

        const tw = sin(t * 23) * cos(t * 9.7);
        irisG.position.x = tw * (0.18 + w * 0.16);
        irisG.position.y = cos(t * 17) * sin(t * 6.1) * (0.16 + w * 0.14);
        const es = 1 + sin(t * (10 + w * 18)) * (0.08 + w * 0.14) + atk * 0.18;
        eyeBall.scale.set(0.96 * es, 0.96 * es, 0.88 * es);
        lid.position.y = 0.38 - stun * 0.22 + atk * 0.12 + sin(t * 13) * 0.06;
        lid.rotation.z = -0.18 + tw * 0.22;

        jaw.rotation.x = 0.22 + abs(sin(t * (4 + w * 10))) * (0.28 + w * 0.45) + atk * 0.55 + stun * 0.35;
        tongue.rotation.z = sin(t * 8) * 0.35;

        for (let i = 0; i < 2; i++) {
          const sd = i ? -1 : 1;
          arms[i].rotation.z = sd * (0.25 + w * 0.65 - atk * 0.9) + sin(t * 3.5 + i * 2) * 0.25;
          arms[i].rotation.x = -w * 0.6 + atk * 1.1 + cos(t * 4.2 + i) * 0.22;
          hands[i].rotation.y = t * (2.5 + w * 6) * sd;
          hands[i].position.y = -0.22 + sin(t * 6 + i * 3) * 0.16;
        }

        crown.rotation.y = t * (1.4 + w * 4.5 + atk * 2);
        crown.rotation.z = 0.16 * sin(t * 2.5) + stun * 0.4;
        for (let k = 0; k < 5; k++) {
          chunks[k].rotation.x = t * 2.2 + k;
          chunks[k].rotation.y = t * 1.7 + k;
        }
      },
    };
  }

  const legs = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const leg = G(root, s * 0.78, 1.3, 0);
    S(leg, '#243347', 0, -0.5, 0, 0.56, 0.92, 0.58, 0);
    S(leg, '#182230', 0, -1.1, 0.18, 0.78, 0.4, 1.12, 0);
    S(leg, '#f2b705', 0, -1.16, 0.7, 0.74, 0.24, 0.22, 0);
    legs.push(leg);
  }

  const body = G(root, 0, 2.75, 0);
  S(body, '#243347', 0, -1.2, 0, 2.1, 0.52, 1.65, 0);
  S(body, '#287e9e', 0, 0, 0, 2.68, 2.15, 2.05, 0);
  S(body, '#1c2a3a', -0.62, -0.15, 1.06, 0.82, 0.78, 0.14, 0);
  const tie = S(body, '#f25c3b', 0.35, -0.32, 1.08, 0.36, 1.02, 0.12, 3);
  tie.rotation.z = 3.05;

  const head = G(body, 0, 1.6, 0.05);
  S(head, '#3697ba', 0, 0, 0, 2.38, 1.18, 1.88, 0);

  const brows = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    S(head, '#fff05c', s * 0.56, 0.18, 0.94, 0.54, 0.44, 0.28, 1);
    S(head, '#11151d', s * 0.54, 0.16, 1.08, 0.18, 0.18, 0.12, 1);
    const brow = G(head, s * 0.56, 0.46, 1.02);
    S(brow, '#151c29', 0, 0, 0, 0.78, 0.22, 0.3, 0);
    brows.push(brow);
  }

  const scanG = G(head, 0, 0.52, 0.96);
  S(scanG, '#1b2636', 0, 0, -0.04, 0.66, 0.28, 0.32, 0);
  S(scanG, '#ff1e42', 0, 0, 0.12, 0.42, 0.18, 0.18, 1);
  const beam = S(scanG, '#ff3b6b', 0, -0.02, 0.95, 1.35, 0.07, 1.6, 0);

  const slotG = G(head, 0, -0.34, 0.94);
  S(slotG, '#131924', 0, 0, 0, 1.56, 0.24, 0.22, 0);
  S(slotG, '#f5eedc', 0, 0.02, 0.1, 1.24, 0.14, 0.16, 0);

  const tSegs = [];
  let prev = slotG;
  for (let k = 0; k < 5; k++) {
    const seg = G(prev, 0, k ? -0.44 : -0.02, k ? 0 : 0.12);
    S(seg, '#faf6ea', 0, -0.22, 0.03, 0.92 - k * 0.04, 0.46, 0.06, 0);
    if (k === 1 || k === 3) S(seg, '#39465c', 0, -0.22, 0.07, 0.62, 0.08, 0.03, 0);
    tSegs.push(seg);
    prev = seg;
  }

  const arms = [];
  const elbows = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const arm = G(body, s * 1.5, 0.55, 0.15);
    S(arm, '#ff7b29', 0, 0, 0, 0.46, 0.46, 0.46, 1);
    S(arm, '#c6d2de', s * 0.48, -0.1, 0.08, 0.96, 0.26, 0.26, 0);
    const elb = G(arm, s * 0.95, -0.2, 0.16);
    S(elb, '#ff7b29', 0, 0, 0, 0.36, 0.36, 0.36, 1);
    S(elb, '#243347', s * 0.2, 0, 0.58, 0.34, 0.28, 1.08, 0);
    S(elb, '#38f2d0', s * 0.22, 0, 1.18, 0.44, 0.14, 0.18, 0);
    arms.push(arm);
    elbows.push(elb);
  }

  const arm2 = G(body, 0, 0.95, -1.05);
  S(arm2, '#ff7b29', 0, 0, 0, 0.48, 0.48, 0.48, 1);
  S(arm2, '#c6d2de', 0, 0.92, 0, 0.28, 1.85, 0.28, 0);
  const elb2 = G(arm2, 0, 1.85, 0);
  S(elb2, '#ff7b29', 0, 0, 0, 0.38, 0.38, 0.38, 1);
  S(elb2, '#243347', 0, 0, 0.72, 0.38, 0.3, 1.42, 0);
  S(elb2, '#ff2950', 0, -0.06, 1.48, 0.56, 0.16, 0.2, 0);
  arms.push(arm2);
  elbows.push(elb2);

  const crown = G(head, 0, 0.7, 0.02);
  S(crown, '#1c2a3a', 0, 0.18, 0, 1.95, 0.48, 1.65, 0);
  S(crown, '#101824', 0, -0.02, 0.92, 1.82, 0.12, 0.68, 0);
  S(crown, '#f2b705', 0, 0.22, 0.84, 0.42, 0.42, 0.14, 2);
  const siren = S(crown, '#ff2244', 0, 0.64, 0, 0.46, 0.52, 0.46, 3);

  return {
    root,
    tick(t, phase, wind, broken) {
      const p = phase | 0;
      const w = wind > 0 ? (wind < 1 ? wind : 1) : 0;
      const b = broken | 0;
      const atk = p === 2 ? 1 : 0;
      const stun = p === 3 ? 1 : 0;
      const s1 = sin(t * 4.4);
      const c1 = cos(t * 4.4);

      arms[0].visible = !(b & 1);
      arms[1].visible = !(b & 2);
      crown.visible = !(b & 4);

      legs[0].rotation.x = s1 * (stun ? 0.12 : 0.38);
      legs[1].rotation.x = -s1 * (stun ? 0.12 : 0.38);

      body.position.y = 2.75 + abs(c1) * 0.16 - w * 0.24 + atk * 0.22;
      body.position.z = -w * 0.35 + atk * 0.72;
      body.rotation.z = s1 * 0.06 + stun * sin(t * 8.5) * 0.28;
      body.rotation.x = -w * 0.18 + atk * 0.32 + stun * 0.18;

      head.rotation.y = sin(t * 2.3) * 0.18 * (1 - atk) + stun * sin(t * 11) * 0.3;
      head.rotation.x = w * 0.15 + atk * 0.22;

      for (let i = 0; i < 2; i++) {
        const sd = i ? -1 : 1;
        brows[i].rotation.z = sd * (-0.36 - w * 0.28 - atk * 0.22 + stun * 0.55) + sin(t * 20 + i) * w * 0.08;
        brows[i].position.y = 0.46 - w * 0.1 - atk * 0.08 + stun * 0.08;
      }

      scanG.rotation.y = sin(t * (3.5 + w * 8)) * (0.45 + atk * 0.35);
      beam.visible = !stun;
      const bLen = 0.65 + w * 1.35 + atk * 1.75 + sin(t * 16) * 0.15;
      beam.scale.set(0.75 + w * 0.9 + atk * 1.1, 0.07 + atk * 0.08, bLen);
      beam.position.z = 0.22 + bLen * 0.5;
      const sr = 0.46 + sin(t * 12) * 0.08;
      siren.scale.set(sr, 0.52 + (w + atk) * 0.18, sr);

      const unfurl = w * 0.8 + atk * 0.95;
      const u = unfurl < 1 ? unfurl : 1;
      tSegs[0].rotation.x = -0.35 - u * 1.05 + sin(t * (6 + w * 9)) * (0.14 + u * 0.18);
      for (let k = 1; k < 5; k++) {
        tSegs[k].rotation.x = 1.12 * (1 - u * 0.92) + sin(t * (7 + w * 10) - k * 0.9) * (0.1 + u * 0.26);
      }

      for (let i = 0; i < 2; i++) {
        const sd = i ? -1 : 1;
        arms[i].rotation.z = sd * (-0.25 + w * 0.55 - atk * 0.35) + sin(t * 3 + i * 2) * 0.18;
        arms[i].rotation.x = -0.25 - w * 0.45 + atk * 0.65 + cos(t * 4.5 + i) * 0.2;
        elbows[i].rotation.x = -0.35 + atk * 0.55 + sin(t * 6 + i * 2) * 0.25;
        elbows[i].rotation.y = sin(t * 5 + i) * 0.42;
      }

      arms[2].rotation.y = sin(t * (2.6 + w * 4)) * 0.55;
      arms[2].rotation.x = 0.1 - w * 0.45 + atk * 0.42 + stun * 0.45;
      elbows[2].rotation.x = 0.15 - w * 0.55 + atk * 0.4 + sin(t * 6.5) * 0.2;
    },
  };
}
