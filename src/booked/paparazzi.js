export function photographer(k, parent) {
  const root = k.group(parent);
  const pelvis = k.group(root, 0, 0.94, 0);
  k.box(pelvis, '#272d3f', 0, 0.01, 0, 0.38, 0.16, 0.25);

  const legs = [];
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const thigh = k.group(pelvis, side * 0.13, -0.02, 0);
    k.tube(thigh, '#2e3548', 0, -0.215, 0, 0.15, 0.45, 0.15);
    const shin = k.group(thigh, 0, -0.43, 0);
    k.tube(shin, '#2e3548', 0, -0.11, 0, 0.13, 0.23, 0.13);
    k.tube(shin, '#6fa856', 0, -0.32, 0, 0.044, 0.25, 0.044);
    const foot = k.group(shin, 0, -0.43, 0);
    k.box(foot, '#211920', 0, -0.02, 0.055, 0.125, 0.08, 0.27);
    legs.push({ side, thigh, shin, foot });
  }

  const torso = k.group(pelvis, 0, 0.06, 0);
  k.box(torso, '#d49b3e', 0, 0.27, 0, 0.42, 0.52, 0.26);
  k.box(torso, '#5c242c', -0.095, 0.35, 0.134, 0.17, 0.14, 0.02);
  k.box(torso, '#ebd07c', 0.095, 0.35, 0.134, 0.17, 0.14, 0.02);
  k.box(torso, '#ebd07c', -0.095, 0.17, 0.134, 0.17, 0.14, 0.02);
  k.box(torso, '#5c242c', 0.095, 0.17, 0.134, 0.17, 0.14, 0.02);
  k.box(torso, '#f2ead6', 0, 0.51, 0.02, 0.21, 0.11, 0.24);

  const tieL = k.box(torso, '#e81c3e', -0.068, 0.525, 0.162, 0.1, 0.068, 0.032);
  tieL.rotation.z = 0.18;
  const tieR = k.box(torso, '#e81c3e', 0.068, 0.525, 0.162, 0.1, 0.068, 0.032);
  tieR.rotation.z = -0.18;
  k.box(torso, '#b5122d', 0, 0.525, 0.17, 0.042, 0.046, 0.038);

  const passes = k.group(torso, 0, 0.42, 0.16);
  const passA = k.box(passes, '#44c8eb', -0.14, -0.14, 0.006, 0.11, 0.15, 0.012);
  passA.rotation.z = 0.26;
  const passB = k.box(passes, '#f5762a', 0.14, -0.15, 0.016, 0.11, 0.15, 0.012);
  passB.rotation.z = -0.24;
  const passC = k.box(passes, '#f8cc3c', -0.05, -0.2, 0.028, 0.115, 0.155, 0.012);
  passC.rotation.z = 0.1;
  const passD = k.box(passes, '#fcf7e8', 0.055, -0.19, 0.04, 0.12, 0.16, 0.012);
  passD.rotation.z = -0.11;
  const passBar = k.box(passes, '#de2236', 0.061, -0.135, 0.048, 0.114, 0.034, 0.008);
  passBar.rotation.z = -0.11;

  const arms = [];
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const upper = k.group(torso, side * 0.24, 0.46, 0.02);
    k.tube(upper, '#f2ead6', 0, -0.15, 0, 0.115, 0.31, 0.115);
    const forearm = k.group(upper, 0, -0.3, 0);
    k.tube(forearm, '#78b85c', 0, -0.15, 0, 0.064, 0.3, 0.064);
    k.oval(forearm, '#84c468', 0, -0.3, 0.01, 0.095, 0.085, 0.105);
    arms.push({ side, upper, forearm });
  }

  const head = k.group(torso, 0, 0.56, 0.02);
  k.tube(head, '#69a34f', 0, 0.05, 0, 0.1, 0.14, 0.1);
  k.oval(head, '#78b85c', 0, 0.25, 0.01, 0.33, 0.33, 0.35);
  k.box(head, '#69a34f', 0, 0.12, 0.055, 0.2, 0.14, 0.22);
  const nose = k.box(head, '#88c66c', 0, 0.23, 0.19, 0.055, 0.085, 0.095);
  nose.rotation.x = -0.22;
  k.oval(head, '#231a30', 0.072, 0.275, 0.155, 0.095, 0.095, 0.055);
  k.oval(head, '#231a30', -0.072, 0.275, 0.155, 0.095, 0.095, 0.055);
  k.oval(head, '#f8f4c8', 0.072, 0.275, 0.178, 0.072, 0.076, 0.048);
  k.oval(head, '#f8f4c8', -0.072, 0.275, 0.178, 0.058, 0.054, 0.044);
  k.oval(head, '#161120', 0.07, 0.278, 0.202, 0.028, 0.028, 0.022);
  k.oval(head, '#161120', -0.07, 0.274, 0.2, 0.025, 0.025, 0.022);
  const teeth = k.box(head, '#f2ecd2', 0.01, 0.115, 0.166, 0.13, 0.036, 0.03);
  teeth.rotation.z = 0.09;

  const fedora = k.group(head, 0, 0.4, 0.01);
  k.oval(fedora, '#3c2e3e', 0, 0.015, 0.01, 0.56, 0.042, 0.64);
  k.box(fedora, '#4e3d4f', 0, 0.13, 0, 0.33, 0.21, 0.37);
  k.box(fedora, '#d41e3a', 0, 0.06, 0, 0.348, 0.05, 0.388);
  const hatCard = k.box(fedora, '#faf4e4', 0.195, 0.105, 0.09, 0.018, 0.095, 0.135);
  hatCard.rotation.set(0.18, 0.12, -0.32);

  const camRig = k.group(torso, 0, 0.24, 0.42);
  k.box(camRig, '#6e381e', 0, 0, -0.02, 0.34, 0.34, 0.11);
  k.box(camRig, '#1d2029', 0, 0, 0.075, 0.29, 0.29, 0.085);
  const bellowsFront = k.group(camRig, 0, 0, 0.155);
  k.box(bellowsFront, '#2d3140', 0, 0, 0, 0.25, 0.25, 0.085);
  k.box(bellowsFront, '#1d2029', 0, 0, 0.08, 0.21, 0.21, 0.085);
  k.box(bellowsFront, '#e0ad3e', 0, 0, 0.135, 0.2, 0.2, 0.032);
  const barrel = k.tube(bellowsFront, '#222630', 0, 0, 0.19, 0.15, 0.095, 0.15);
  barrel.rotation.x = Math.PI / 2;
  k.oval(bellowsFront, '#4ad0f0', 0, 0, 0.238, 0.115, 0.115, 0.036);

  k.tube(camRig, '#c7d3e0', 0.23, 0.12, -0.01, 0.052, 0.34, 0.052);
  const flashHead = k.group(camRig, 0.24, 0.31, 0.01);
  k.oval(flashHead, '#c2cfde', 0, 0, -0.02, 0.31, 0.31, 0.085);
  const flashRim = k.ring(flashHead, '#e8f0fa', 0, 0, 0.01, 0.155, 0.024);
  flashRim.rotation.x = Math.PI / 2;
  const flashBulb = k.oval(flashHead, '#fff4c4', 0, 0, 0.038, 0.078, 0.078, 0.078);

  const sparkle = k.group(flashHead, 0, 0, 0.095);
  k.box(sparkle, '#fffef2', 0, 0, 0, 0.32, 0.042, 0.02);
  k.box(sparkle, '#ffe055', 0, 0, 0.005, 0.042, 0.32, 0.02);
  sparkle.visible = false;

  const cape = k.group(camRig, 0, 0.165, -0.075);
  k.box(cape, '#191c24', 0, 0.012, -0.085, 0.36, 0.032, 0.21);
  const capeBack = k.group(cape, 0, 0, -0.01);
  k.box(capeBack, '#1b1f29', 0, -0.19, -0.012, 0.34, 0.38, 0.028);
  const capeFlaps = [];
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const flap = k.group(cape, side * 0.175, -0.01, -0.03);
    k.box(flap, '#222633', side * 0.04, -0.22, -0.13, 0.03, 0.46, 0.3);
    capeFlaps.push({ side, flap });
  }

  return {
    root,
    pose(t, s) {
      const time = Number.isFinite(t) ? t : 0;
      const rawFocus = s && Number.isFinite(s.focus) ? s.focus : 0;
      const rawFlash = s && Number.isFinite(s.flash) ? s.flash : 0;
      const focus = rawFocus < 0 ? 0 : rawFocus > 1 ? 1 : rawFocus;
      const fl = rawFlash < 0 ? 0 : rawFlash > 1 ? 1 : rawFlash;
      const f = focus * focus * (3 - 2 * focus);

      const breathe = Math.sin(time * 2.2) * (1 - 0.65 * f);
      const sway = Math.sin(time * 1.15) * (1 - 0.7 * f);
      const crouch = 0.08 + 0.24 * f + 0.16 * fl + 0.018 * breathe;

      pelvis.position.set(0.018 * sway, 0.08 + 0.86 * Math.cos(crouch), 0);
      pelvis.rotation.set(0, 0.04 * sway, -0.03 * sway);

      for (let i = 0; i < 2; i++) {
        const leg = legs[i];
        leg.thigh.rotation.set(-crouch, leg.side * 0.08, 0);
        leg.shin.rotation.set(2 * crouch, 0, 0);
        leg.foot.rotation.set(-crouch, 0, 0);
      }

      const torsoLean = 0.07 + 0.28 * f - 0.54 * fl + 0.025 * breathe;
      torso.rotation.set(torsoLean, -0.05 * f + 0.05 * sway, 0.035 * sway - 0.08 * fl);
      head.rotation.set(-0.04 - 0.16 * f - 0.3 * fl - 0.02 * breathe, -0.06 * f, 0.06 * sway + 0.16 * fl);

      fedora.position.set(0.04 * fl, 0.4 + 0.42 * fl, 0.01 - 0.15 * fl);
      fedora.rotation.set(-0.04 - 0.58 * fl, 0.14 * fl, -0.08 + 0.36 * fl + 0.03 * sway);

      const camY = 0.24 + 0.48 * f + 0.04 * fl + 0.012 * breathe;
      const camZ = 0.42 - 0.02 * f - 0.07 * fl;
      const camRotX = 0.18 - 0.43 * f - 0.24 * fl;
      camRig.position.set(0, camY, camZ);
      camRig.rotation.set(camRotX, 0, 0.03 * sway + 0.07 * fl);
      bellowsFront.position.set(0, 0, 0.155 + 0.045 * f - 0.02 * fl);

      passes.rotation.set(-0.08 - 0.26 * f - 0.62 * fl - 0.04 * breathe, 0, -0.05 * sway);

      const capeWave = Math.sin(time * 3.1) * 0.045;
      cape.rotation.set(0.06 - 0.18 * f - 0.24 * fl, 0, 0);
      capeBack.rotation.set(0.08 + 0.14 * f + 0.44 * fl + capeWave, 0, 0);
      for (let i = 0; i < 2; i++) {
        const cf = capeFlaps[i];
        cf.flap.rotation.set(
          0.14 + 0.12 * f + 0.34 * fl + capeWave,
          -cf.side * 0.18,
          cf.side * (0.2 + 0.14 * f + 0.3 * fl),
        );
      }

      const cosC = Math.cos(camRotX);
      const sinC = Math.sin(camRotX);
      const gripY = camY - 0.02 * cosC - 0.03 * sinC;
      const gripZ = camZ - 0.02 * sinC + 0.03 * cosC;
      const dy = gripY - 0.46;
      const dz = gripZ - 0.02;
      const dist = Math.hypot(dy, dz);
      const ratio = dist / 0.6;
      const clamped = ratio < 0.12 ? 0.12 : ratio > 0.992 ? 0.992 : ratio;
      const theta = Math.atan2(dz, -dy);
      const beta = Math.acos(clamped);

      for (let i = 0; i < 2; i++) {
        const arm = arms[i];
        arm.upper.rotation.set(-(theta - beta), 0, -arm.side * 0.07);
        arm.forearm.rotation.set(-2 * beta, 0, 0);
      }

      const showFlash = fl > 0.02;
      sparkle.visible = showFlash;
      sparkle.scale.setScalar(showFlash ? 0.22 + 0.92 * fl : 0.001);
      sparkle.rotation.set(0, 0, time * 9 + fl * 1.6);
      flashBulb.scale.setScalar(1 + 0.35 * fl);
    },
  };
}
