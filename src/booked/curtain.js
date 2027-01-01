export function velvet(k, parent) {
  const root = k.group(parent);
  const crimson = '#a8192e';
  const burgundy = '#6b0d1b';
  const deepWine = '#4a0812';
  const gold = '#f2b938';
  const warmGold = '#d49520';
  const brightGold = '#ffcb47';
  const iron = '#283042';
  const steel = '#525c73';
  const hemp = '#d6b478';
  const burlap = '#c99c62';
  const burlapDark = '#b6884e';
  const burlapLight = '#d6ae76';
  const ink = '#1c2130';
  const browTone = '#4d3319';
  const halfPi = Math.PI * 0.5;

  const battenAxis = k.group(root, 0.25, 5.45, 0);
  battenAxis.rotation.set(0, 0, halfPi);
  k.tube(battenAxis, iron, 0, 0, 0, 0.11, 9.8, 0.11);
  k.oval(root, gold, -4.68, 5.45, 0, 0.18, 0.2, 0.2);
  k.oval(root, steel, 5.16, 5.45, 0, 0.16, 0.18, 0.18);
  k.box(root, iron, -3.2, 5.58, 0, 0.12, 0.26, 0.14);
  k.box(root, iron, 3.2, 5.58, 0, 0.12, 0.26, 0.14);
  k.box(root, iron, 4.9, 5.58, 0, 0.14, 0.3, 0.18);

  const pulleyPivot = k.group(root, 4.9, 5.66, 0);
  const pulleyRingPivot = k.group(pulleyPivot);
  pulleyRingPivot.rotation.set(halfPi, 0, 0);
  k.ring(pulleyRingPivot, '#e6a82e', 0, 0, 0, 0.16, 0.045);
  k.oval(pulleyPivot, steel, 0, 0, 0, 0.11, 0.11, 0.18);
  k.box(pulleyPivot, iron, 0, 0, 0, 0.24, 0.045, 0.05);

  const stowedPivot = k.group(root, 0, 5.2, 0);
  const stowedAxis = k.group(stowedPivot);
  stowedAxis.rotation.set(0, 0, halfPi);
  for (let i = 0; i < 5; i++) {
    const pos = -3.6 + i * 1.8;
    const even = i % 2 === 0;
    const diam = even ? 0.48 : 0.45;
    k.tube(stowedAxis, even ? crimson : burgundy, 0, pos, 0, diam, 1.79, diam);
  }
  k.tube(stowedAxis, gold, 0, -4.42, 0, 0.5, 0.16, 0.5);
  k.tube(stowedAxis, gold, 0, 4.42, 0, 0.5, 0.16, 0.5);
  k.box(stowedPivot, gold, 0, -0.22, 0.08, 8.98, 0.06, 0.06);

  const hangPivot = k.group(root, 0, 5.45, 0);
  const stripeCount = 11;
  const stripeW = 9 / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const x = -4.5 + (i + 0.5) * stripeW;
    const crest = i % 2 === 0;
    k.box(
      hangPivot,
      crest ? crimson : burgundy,
      x,
      -0.5,
      crest ? 0.022 : -0.018,
      stripeW * 1.02,
      1,
      crest ? 0.11 : 0.075,
    );
  }
  k.box(hangPivot, gold, -4.45, -0.5, 0.028, 0.12, 1, 0.145);
  k.box(hangPivot, gold, 4.45, -0.5, 0.028, 0.12, 1, 0.145);
  k.box(hangPivot, brightGold, -4.28, -0.5, 0.095, 0.045, 1, 0.03);
  k.box(hangPivot, brightGold, 4.28, -0.5, 0.095, 0.045, 1, 0.03);

  const hemPivot = k.group(root, 0, 0, 0);
  k.box(hemPivot, gold, 0, 0.15, 0.032, 9.04, 0.13, 0.155);
  k.box(hemPivot, warmGold, 0, 0.235, 0.038, 9.02, 0.04, 0.165);
  for (let i = 0; i < 10; i++) {
    k.oval(hemPivot, brightGold, -4.05 + i * 0.9, 0.055, 0.045, 0.16, 0.11, 0.11);
  }

  const rugPivot = k.group(root, 0, 0.64, 0);
  const rugSpin = k.group(rugPivot);
  const rugAxis = k.group(rugSpin);
  rugAxis.rotation.set(0, 0, halfPi);
  for (let i = 0; i < 9; i++) {
    const pos = -4 + i;
    const even = i % 2 === 0;
    const diam = even ? 1.24 : 1.2;
    k.tube(rugAxis, even ? crimson : burgundy, 0, pos, 0, diam, 0.99, diam);
  }
  k.tube(rugAxis, gold, 0, -4.42, 0, 1.28, 0.18, 1.28);
  k.tube(rugAxis, gold, 0, 4.42, 0, 1.28, 0.18, 1.28);
  k.tube(rugAxis, deepWine, 0, -4.51, 0, 0.78, 0.04, 0.78);
  k.tube(rugAxis, deepWine, 0, 4.51, 0, 0.78, 0.04, 0.78);
  k.ring(rugAxis, gold, 0, -4.53, 0, 0.44, 0.06);
  k.ring(rugAxis, gold, 0, 4.53, 0, 0.44, 0.06);
  k.box(rugSpin, gold, 0, 0, 0.62, 8.96, 0.14, 0.04);

  const leadRopeAxis = k.group(root, 4.68, 5.68, 0);
  leadRopeAxis.rotation.set(0, 0, halfPi);
  k.tube(leadRopeAxis, hemp, 0, 0, 0, 0.05, 0.5, 0.05);

  const vertRopePivot = k.group(root, 4.9, 3.3, 0);
  k.tube(vertRopePivot, hemp, 0, 0, 0, 0.055, 1, 0.055);

  const bagHitch = k.group(root, 4.9, 0.94, 0);
  const hitchRingPivot = k.group(bagHitch);
  hitchRingPivot.rotation.set(halfPi, 0, 0);
  k.ring(hitchRingPivot, '#e6a82e', 0, 0, 0, 0.065, 0.022);

  k.oval(bagHitch, burlap, 0, -0.46, 0, 0.68, 0.76, 0.56);
  k.oval(bagHitch, burlapDark, 0, -0.68, 0, 0.74, 0.48, 0.6);
  k.oval(bagHitch, burlapDark, -0.32, -0.82, 0.05, 0.18, 0.16, 0.18);
  k.oval(bagHitch, burlapDark, 0.32, -0.82, 0.05, 0.18, 0.16, 0.18);
  k.tube(bagHitch, burlapDark, 0, -0.14, 0, 0.24, 0.16, 0.22);
  k.ring(bagHitch, '#e0c286', 0, -0.14, 0, 0.14, 0.032);
  k.oval(bagHitch, burlapLight, 0, -0.05, 0, 0.28, 0.13, 0.24);

  const eyeBlinkL = k.group(bagHitch, -0.13, -0.34, 0.245);
  const eyeBlinkR = k.group(bagHitch, 0.13, -0.34, 0.245);
  k.oval(eyeBlinkL, '#fffcf2', 0, 0, 0, 0.15, 0.18, 0.07);
  k.oval(eyeBlinkR, '#fffcf2', 0, 0, 0, 0.15, 0.18, 0.07);
  k.oval(eyeBlinkL, ink, 0.015, -0.01, 0.035, 0.075, 0.095, 0.032);
  k.oval(eyeBlinkR, ink, -0.015, -0.01, 0.035, 0.075, 0.095, 0.032);

  const browL = k.group(bagHitch, -0.13, -0.225, 0.222);
  const browR = k.group(bagHitch, 0.13, -0.225, 0.222);
  k.box(browL, browTone, 0, 0, 0, 0.145, 0.036, 0.05);
  k.box(browR, browTone, 0, 0, 0, 0.145, 0.036, 0.05);

  k.box(bagHitch, '#f5e8c8', 0, -0.6, 0.292, 0.38, 0.22, 0.036);
  k.box(bagHitch, '#b51d30', 0, -0.535, 0.316, 0.34, 0.045, 0.014);
  k.box(bagHitch, ink, -0.085, -0.615, 0.316, 0.08, 0.075, 0.014);
  const labelZeroPivot = k.group(bagHitch, 0.045, -0.615, 0.318);
  labelZeroPivot.rotation.set(halfPi, 0, 0);
  k.ring(labelZeroPivot, ink, 0, 0, 0, 0.038, 0.012);
  k.box(bagHitch, ink, 0.13, -0.615, 0.316, 0.035, 0.065, 0.014);
  k.box(bagHitch, browTone, 0, -0.675, 0.316, 0.34, 0.024, 0.014);

  const clamp01 = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);

  return {
    root,
    pose(t, s) {
      const time = Number.isFinite(t) ? t : 0;
      const drop = clamp01(s && s.drop);
      const roll = clamp01(s && s.roll);
      const rEff = drop * roll;

      const stowedScale = Math.sqrt(Math.max(0, 1 - drop));
      stowedPivot.visible = stowedScale > 0.02;
      stowedPivot.position.set(0, 5.2, 0);
      stowedPivot.scale.set(1, stowedScale, stowedScale);
      stowedPivot.rotation.set(drop * 7.5, 0, 0);

      const rugScale = 0.16 + 0.84 * Math.sqrt(rEff);
      const rugY = 0.64 * rugScale;
      const rugZ = rEff * 2.6;
      const rugActive = rEff > 0.002;
      rugPivot.visible = rugActive;
      rugPivot.position.set(0, rugY, rugZ);
      rugPivot.scale.set(1, rugScale, rugScale);
      rugSpin.rotation.set(rEff * 5.6, 0, 0);

      const ramp = Math.min(1, rEff * 5);
      const hangTop = 5.45 * (1 - rEff) + rugY * rEff;
      const hangBottom = (1 - drop) * 5.45 + drop * rugY * ramp;
      const hangH = Math.max(0, hangTop - hangBottom);
      const hangZ = rugZ - 0.42 * rugScale * ramp;
      hangPivot.visible = drop > 0.002 && hangH > 0.01;
      hangPivot.position.set(0, hangTop, hangZ);
      hangPivot.scale.set(1, hangH > 0.01 ? hangH : 0.01, 1);

      const hemShow = drop > 0.002 && rEff < 0.08;
      const hemScale = hemShow ? 1 - rEff / 0.08 : 1;
      hemPivot.visible = hemShow;
      hemPivot.position.set(0, hangBottom, hangZ);
      hemPivot.scale.set(1, hemScale, hemScale);

      const bagY = 0.5 + drop * 4.5;
      const hitchY = bagY + 0.44;
      const ropeLen = Math.max(0.05, 5.68 - hitchY);
      vertRopePivot.position.set(4.9, hitchY + ropeLen * 0.5, 0);
      vertRopePivot.scale.set(1, ropeLen, 1);
      pulleyPivot.rotation.set(0, 0, drop * 28);

      bagHitch.position.set(4.9, hitchY, 0);
      bagHitch.rotation.set(0, 0, Math.sin(time * 2.4) * 0.035 * drop);
      const phase = ((time % 3.8) + 3.8) % 3.8;
      const blink = phase > 3.64 ? 0.15 : 1;
      eyeBlinkL.scale.set(1, blink, 1);
      eyeBlinkR.scale.set(1, blink, 1);
      browL.rotation.set(0, 0, -0.1 + drop * 0.28);
      browR.rotation.set(0, 0, 0.1 - drop * 0.28);
    },
  };
}
