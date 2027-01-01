export function freightLift(k, parent) {
  const root = k.group(parent);

  const rustBright = '#b83728';
  const rustDark = '#7f2118';
  const steelDark = '#242932';
  const steelMid = '#4d5866';
  const steelLight = '#8795a6';
  const hazardYellow = '#f4be16';
  const railGold = '#e5a922';
  const brassMid = '#c99228';
  const brassBright = '#ecc463';

  for (let side = -1; side <= 1; side += 2) {
    k.box(root, rustBright, side * 1.225, 2.725, -1.06, 0.05, 5.45, 0.3);
    k.box(root, rustBright, side * 1.095, 2.725, -1.06, 0.05, 5.45, 0.3);
    k.box(root, rustDark, side * 1.16, 2.725, -1.06, 0.08, 5.45, 0.08);
    k.box(root, rustBright, side * 1.16, 5.55, -0.745, 0.18, 0.2, 0.93);
    const boomBrace = k.group(root, side * 1.16, 5.0, -0.635);
    boomBrace.rotation.set(0.548, 0, 0);
    k.box(boomBrace, rustDark, 0, 0, 0, 0.1, 0.98, 0.1);
  }

  k.box(root, rustBright, 0, 5.675, -0.745, 2.5, 0.05, 0.28);
  k.box(root, steelDark, 0, 5.75, -0.745, 2.48, 0.1, 0.09);
  k.box(root, rustBright, 0, 5.825, -0.745, 2.5, 0.05, 0.28);
  for (let i = -1; i <= 1; i += 1) {
    k.box(root, hazardYellow, i * 0.72, 5.75, -0.68, 0.36, 0.096, 0.04);
  }

  k.box(root, rustDark, 0, 0.06, -1.25, 2.38, 0.12, 0.08);
  k.box(root, steelDark, 0, 4.38, -1.25, 2.38, 0.42, 0.08);
  for (let i = 0; i < 2; i += 1) {
    const brace = k.group(root, 0, 2.15, i === 0 ? -1.25 : -1.28);
    brace.rotation.set(0, 0, i === 0 ? 0.495 : -0.495);
    k.box(brace, rustDark, 0, 0, 0, 0.07, 4.46, 0.03);
  }

  k.box(root, '#ff4d22', -0.34, 4.43, -1.195, 0.07, 0.18, 0.03);
  const leftArrowL = k.group(root, -0.39, 4.32, -1.195);
  leftArrowL.rotation.set(0, 0, -0.74);
  k.box(leftArrowL, '#ff4d22', 0, 0, 0, 0.13, 0.06, 0.03);
  const leftArrowR = k.group(root, -0.29, 4.32, -1.19);
  leftArrowR.rotation.set(0, 0, 0.74);
  k.box(leftArrowR, '#ff4d22', 0, 0, 0, 0.13, 0.06, 0.03);

  const brokenArrowPivot = k.group(root, 0.34, 4.38, -1.195);
  k.box(brokenArrowPivot, '#ff7a1a', 0, 0.05, 0, 0.07, 0.18, 0.03);
  const rightArrowL = k.group(brokenArrowPivot, -0.05, -0.06, 0);
  rightArrowL.rotation.set(0, 0, -0.74);
  k.box(rightArrowL, '#ff7a1a', 0, 0, 0, 0.13, 0.06, 0.03);
  const rightArrowR = k.group(brokenArrowPivot, 0.07, -0.09, 0.005);
  rightArrowR.rotation.set(0, 0, 0.24);
  k.box(rightArrowR, '#ff7a1a', 0, 0, 0, 0.13, 0.06, 0.03);

  const beaconSwivel = k.group(root, -1.14, 5.65, -0.38);
  k.tube(beaconSwivel, steelDark, 0, 0.03, 0, 0.14, 0.06, 0.14);
  k.oval(beaconSwivel, '#e62222', 0, 0.13, 0, 0.14, 0.14, 0.14);
  k.box(beaconSwivel, steelDark, 0, 0.13, -0.055, 0.15, 0.13, 0.05);
  k.oval(beaconSwivel, '#ff6e2e', 0, 0.13, 0.06, 0.11, 0.11, 0.06);

  const winchPivot = k.group(root, 0, 5.48, -0.745);
  const motorAxis = k.group(winchPivot, -0.36, 0, 0);
  motorAxis.rotation.set(0, 0, Math.PI * 0.5);
  k.tube(motorAxis, '#2c6684', 0, 0, 0, 0.22, 0.28, 0.22);
  k.box(winchPivot, '#434e5c', 0.34, 0.02, 0, 0.2, 0.3, 0.24);
  const drumPivot = k.group(winchPivot, 0, 0, 0);
  const drumAxis = k.group(drumPivot, 0, 0, 0);
  drumAxis.rotation.set(0, 0, Math.PI * 0.5);
  k.tube(drumAxis, '#64707f', 0, 0, 0, 0.2, 0.44, 0.2);
  k.tube(drumAxis, brassMid, 0, -0.2, 0, 0.3, 0.04, 0.3);
  k.tube(drumAxis, brassMid, 0, 0.2, 0, 0.3, 0.04, 0.3);
  k.box(drumPivot, hazardYellow, 0, 0, 0.105, 0.34, 0.05, 0.04);

  const leftCablePivot = k.group(root, -0.16, 5.48, -0.745);
  k.tube(leftCablePivot, '#b2bcc8', 0, -0.5, 0, 0.032, 1.0, 0.032);
  const rightCablePivot = k.group(root, 0.16, 5.48, -0.745);
  k.tube(rightCablePivot, '#b2bcc8', 0, -0.5, 0, 0.032, 1.0, 0.032);

  const cabinPivot = k.group(root, 0, 1.88, -0.725);
  k.box(cabinPivot, '#586473', -0.495, -0.035, -0.015, 0.99, 0.07, 0.94);
  k.box(cabinPivot, steelLight, -0.49, 0.012, -0.04, 0.8, 0.024, 0.14);
  k.box(cabinPivot, hazardYellow, -0.7425, -0.035, 0.47, 0.495, 0.07, 0.03);
  k.box(cabinPivot, steelDark, -0.2475, -0.035, 0.47, 0.495, 0.07, 0.03);

  const rightDeckPivot = k.group(cabinPivot, 0, 0, 0);
  k.box(rightDeckPivot, steelMid, 0.495, -0.035, -0.015, 0.99, 0.07, 0.94);
  k.box(rightDeckPivot, '#7c8a9b', 0.49, 0.012, 0.06, 0.8, 0.024, 0.14);
  k.box(rightDeckPivot, hazardYellow, 0.2475, -0.035, 0.47, 0.495, 0.07, 0.03);
  k.box(rightDeckPivot, steelDark, 0.7425, -0.035, 0.47, 0.495, 0.07, 0.03);

  k.tube(cabinPivot, '#39424f', -0.94, 0.46, -0.44, 0.05, 0.92, 0.05);
  k.tube(rightDeckPivot, '#39424f', 0.94, 0.46, -0.44, 0.05, 0.92, 0.05);
  k.box(cabinPivot, railGold, 0, 0.92, -0.44, 1.92, 0.06, 0.06);
  k.tube(cabinPivot, '#39424f', -0.94, 0.46, 0.4, 0.05, 0.92, 0.05);
  k.box(cabinPivot, railGold, -0.94, 0.92, -0.02, 0.06, 0.06, 0.9);

  const rightRailPivot = k.group(rightDeckPivot, 0.94, 0, -0.44);
  k.tube(rightRailPivot, '#39424f', 0, 0.46, 0.84, 0.05, 0.92, 0.05);
  k.box(rightRailPivot, railGold, 0, 0.92, 0.42, 0.06, 0.06, 0.9);

  const canopyPivot = k.group(cabinPivot, 0, 0.94, -0.02);
  k.box(canopyPivot, rustDark, -0.94, 0.48, 0, 0.07, 0.96, 0.09);
  k.box(canopyPivot, rustDark, 0.94, 0.48, 0, 0.07, 0.96, 0.09);
  k.box(canopyPivot, rustBright, 0, 0.98, 0, 1.96, 0.12, 0.15);

  const brassDoorPivot = k.group(cabinPivot, -0.94, 0.04, 0.41);
  k.box(brassDoorPivot, brassMid, 0.26, 0.03, 0, 0.52, 0.06, 0.04);
  k.box(brassDoorPivot, '#d8a336', 0.26, 0.93, 0, 0.52, 0.06, 0.04);
  k.box(brassDoorPivot, brassMid, 0.03, 0.48, 0, 0.06, 0.84, 0.04);
  k.box(brassDoorPivot, '#d8a336', 0.49, 0.48, 0, 0.06, 0.84, 0.04);
  const doorBrace = k.group(brassDoorPivot, 0.26, 0.48, 0);
  doorBrace.rotation.set(0, 0, -0.48);
  k.box(doorBrace, brassBright, 0, 0, 0, 0.045, 0.92, 0.03);

  const chainPivots = [];
  let chainParent = root;
  for (let i = 0; i < 4; i += 1) {
    const linkPivot = i === 0 ? k.group(chainParent, 1.14, 5.45, -0.38) : k.group(chainParent, 0, -0.13, 0);
    const linkMeshPivot = k.group(linkPivot, 0, -0.065, 0);
    linkMeshPivot.rotation.set(Math.PI * 0.5, (i % 2) * Math.PI * 0.5, 0);
    k.ring(linkMeshPivot, i % 2 === 0 ? '#9aa6b5' : '#73808f', 0, 0, 0, 0.08, 0.022);
    chainPivots.push(linkPivot);
    chainParent = linkPivot;
  }

  function aimCable(pivot, ax, ay, tx, ty) {
    const dx = tx - ax;
    const dy = ty - ay;
    const len = Math.hypot(dx, dy);
    pivot.position.set(ax, ay, -0.745);
    pivot.rotation.set(0, 0, Math.atan2(dx, -dy));
    pivot.scale.set(1, len > 0.01 ? len : 0.01, 1);
  }

  function pose(t, s) {
    const time = typeof t === 'number' && Number.isFinite(t) ? t : 0;
    const rawRise = s && typeof s.rise === 'number' && Number.isFinite(s.rise) ? s.rise : 0;
    const rise = rawRise < 0 ? 0 : rawRise > 1 ? 1 : rawRise;

    const spinIn = rise < 0.14 ? rise / 0.14 : 1;
    const rattleFade = rise < 0.68 ? 1 : rise < 0.86 ? 1 - (rise - 0.68) / 0.18 : 0;
    const rattleAmp = spinIn * rattleFade;
    const rattleWave = Math.sin(time * 48 + rise * 30);

    const pre = rise < 0.24 ? rise / 0.24 : 1;
    const fall = rise <= 0.24 ? 0 : rise < 0.68 ? (rise - 0.24) / 0.44 : 1;
    const fallEase = fall * fall;
    const impact = rise > 0.68 ? (rise - 0.68) / 0.32 : 0;
    const spring = impact > 0 ? Math.exp(-3.6 * impact) * Math.sin(impact * Math.PI * 3) : 0;

    const winchX = rattleAmp * 0.022 * rattleWave;
    const winchY = 5.48 + rattleAmp * 0.014 * Math.cos(time * 62 + rise * 24);
    winchPivot.position.set(winchX, winchY, -0.745);
    winchPivot.rotation.set(0, 0, rattleAmp * 0.045 * rattleWave);
    drumPivot.rotation.set(rise * 14 + (rise > 0 ? time * 1.4 * rattleFade : 0), 0, 0);

    beaconSwivel.rotation.set(0, time * 1.8 * (0.4 + 0.6 * spinIn) + rise * 5.2, 0);
    brokenArrowPivot.position.set(0.34, 4.38 - 0.06 * fallEase, -1.195);
    brokenArrowPivot.rotation.set(0, 0, -0.32 - 0.28 * fallEase + 0.05 * rattleAmp * rattleWave);

    const cabinX = -0.08 * fallEase;
    const cabinY = 1.88 - 0.07 * pre - 1.61 * fallEase + 0.24 * spring;
    const cabinTiltZ = -0.05 * pre - 0.2 * fallEase + 0.07 * impact + 0.1 * spring + 0.014 * rattleAmp * rattleWave;
    cabinPivot.position.set(cabinX, cabinY, -0.725);
    cabinPivot.rotation.set(0, 0, cabinTiltZ);

    rightDeckPivot.rotation.set(0, 0, -0.055 - 0.12 * fallEase + 0.48 * impact - 0.14 * spring);
    rightRailPivot.rotation.set(0, 0, -0.08 - 0.16 * impact + 0.09 * spring);

    const canopyY = 0.94 - 0.42 * impact + 0.14 * spring;
    const canopyTiltZ = -0.05 - 0.18 * fallEase - 0.08 * impact + 0.12 * spring;
    canopyPivot.position.set(0, canopyY, -0.02);
    canopyPivot.rotation.set(0, 0, canopyTiltZ);

    brassDoorPivot.rotation.set(
      0,
      0.44 + 0.1 * impact,
      -0.22 - 0.22 * fallEase - 0.1 * impact + 0.22 * spring + 0.03 * rattleAmp * rattleWave,
    );

    const cCos = Math.cos(canopyTiltZ);
    const cSin = Math.sin(canopyTiltZ);
    const bCos = Math.cos(cabinTiltZ);
    const bSin = Math.sin(cabinTiltZ);

    const lpx = -0.16 * cCos - 1.04 * cSin;
    const lpy = canopyY - 0.16 * cSin + 1.04 * cCos;
    aimCable(
      leftCablePivot,
      winchX - 0.16,
      winchY,
      cabinX + lpx * bCos - lpy * bSin,
      cabinY + lpx * bSin + lpy * bCos,
    );

    const rpx = 0.16 * cCos - 1.04 * cSin;
    const rpy = canopyY + 0.16 * cSin + 1.04 * cCos;
    aimCable(
      rightCablePivot,
      winchX + 0.16,
      winchY,
      cabinX + rpx * bCos - rpy * bSin,
      cabinY + rpx * bSin + rpy * bCos,
    );

    const chainEnergy = rattleAmp * 0.12 + fallEase * 0.2 + Math.abs(spring) * 0.34;
    const swayPhase = time * 4.4 + rise * 12;
    for (let i = 0; i < chainPivots.length; i += 1) {
      chainPivots[i].rotation.set(
        chainEnergy * 0.32 * Math.cos(swayPhase - i * 0.65),
        0,
        chainEnergy * Math.sin(swayPhase - i * 0.55),
      );
    }
  }

  pose(0, null);
  return { root, pose };
}
