export function dinnerBell(k, parent) {
  const root = k.group(parent);
  const smoothstep = (a, b, x) => {
    const u = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
    return u * u * (3 - 2 * u);
  };

  k.box(root, '#354152', 0, 0.04, 0.12, 2.62, 0.08, 0.86);
  k.box(root, '#0d585a', 0, 0.4, 0.12, 2.66, 0.64, 0.84);
  k.box(root, '#dde7f0', -1.32, 0.4, 0.555, 0.08, 0.636, 0.05);
  k.box(root, '#dde7f0', 1.32, 0.4, 0.555, 0.08, 0.636, 0.05);
  k.box(root, '#e4edf5', 0, 0.102, 0.562, 2.56, 0.04, 0.04);
  k.box(root, '#d9342b', 0, 0.696, 0.564, 2.56, 0.044, 0.044);

  const slatOffsets = [-0.84, 0, 0.84];
  for (let i = 0; i < slatOffsets.length; i++) {
    const sx = slatOffsets[i];
    const whiteSlat = k.box(root, '#f9f5ea', sx, 0.4, 0.549, 0.105, 0.7, 0.014);
    whiteSlat.rotation.z = 0.84;
    const tealSlat = k.box(root, '#1dbbb0', sx, 0.4, 0.565, 0.105, 0.7, 0.014);
    tealSlat.rotation.z = -0.84;
  }

  k.box(root, '#f6ecd8', 0, 0.75, 0.12, 2.7, 0.06, 0.96);
  k.box(root, '#dfe8f2', 0, 0.75, 0.125, 2.74, 0.044, 0.99);

  const dialMount = k.group(root, 0, 0.4, 0.585);
  dialMount.rotation.x = Math.PI / 2;
  k.tube(dialMount, '#d9961e', 0, 0.015, 0, 0.24, 0.036, 0.24);
  const dialPivot = k.group(dialMount, 0, 0.034, 0);
  k.tube(dialPivot, '#fff8e8', 0, 0.006, 0, 0.18, 0.012, 0.18);
  k.box(dialPivot, '#d9342b', 0, 0.016, -0.025, 0.024, 0.008, 0.105);

  k.tube(root, '#2a313d', 0, 0.8, 0.12, 0.94, 0.04, 0.94);
  const bellPivot = k.group(root, 0, 0.82, 0.12);
  k.tube(bellPivot, '#d48f18', 0, 0.035, 0, 0.96, 0.07, 0.96);
  k.ring(bellPivot, '#ffe066', 0, 0.016, 0, 0.458, 0.022);
  k.oval(bellPivot, '#f5bd32', 0, 0.17, 0, 0.92, 0.36, 0.92);
  k.oval(bellPivot, '#ffdc6b', 0, 0.32, 0, 0.48, 0.1, 0.48);
  k.tube(bellPivot, '#9c6814', 0, 0.38, 0, 0.13, 0.06, 0.13);
  k.box(bellPivot, '#dfe7f0', 0, 0.415, 0, 0.145, 0.05, 0.145);
  const lockNutUpper = k.box(bellPivot, '#c3cfdc', 0, 0.414, 0, 0.145, 0.048, 0.145);
  lockNutUpper.rotation.y = Math.PI / 4;

  k.box(root, '#c92e28', -0.66, 0.82, 0.14, 0.18, 0.08, 0.18);
  const springPivot = k.group(root, -0.66, 0.86, 0.14);
  k.ring(springPivot, '#cfd8e3', 0, 0.02, 0, 0.052, 0.013);
  k.ring(springPivot, '#e5edf5', 0, 0.054, 0, 0.052, 0.013);
  k.ring(springPivot, '#cfd8e3', 0, 0.088, 0, 0.052, 0.013);

  const hammerPivot = k.group(root, -0.66, 0.96, 0.14);
  const hammerAxle = k.tube(hammerPivot, '#eab030', 0, 0, 0, 0.052, 0.12, 0.052);
  hammerAxle.rotation.x = Math.PI / 2;
  const hammerArm = k.box(hammerPivot, '#d7e2ec', 0.045, 0.075, 0, 0.03, 0.18, 0.03);
  hammerArm.rotation.z = -0.52;
  const hammerHead = k.tube(hammerPivot, '#e0332b', 0.1, 0.14, 0, 0.092, 0.125, 0.092);
  hammerHead.rotation.z = Math.PI / 2;

  const crankDrum = k.tube(root, '#d8941c', 1.355, 0.5, 0.1, 0.24, 0.055, 0.24);
  crankDrum.rotation.z = Math.PI / 2;
  const crankPivot = k.group(root, 1.38, 0.5, 0.1);
  const crankHub = k.tube(crankPivot, '#ccd6e2', 0.02, 0, 0, 0.08, 0.045, 0.08);
  crankHub.rotation.z = Math.PI / 2;
  k.box(crankPivot, '#f2bc38', 0.042, 0.09, 0, 0.024, 0.22, 0.045);
  const crankHandle = k.tube(crankPivot, '#d9342b', 0.076, 0.185, 0, 0.062, 0.064, 0.062);
  crankHandle.rotation.z = Math.PI / 2;

  k.tube(root, '#b57a14', 0.66, 0.795, 0.14, 0.105, 0.03, 0.105);
  const flagRightPivot = k.group(root, 0.66, 0.8, 0.14);
  k.tube(flagRightPivot, '#e8eff5', 0, 0.16, 0, 0.022, 0.32, 0.022);
  k.box(flagRightPivot, '#e6392e', -0.085, 0.26, 0, 0.16, 0.1, 0.016);

  const backFlagMount = k.group(root, -0.56, 0.78, -0.22);
  backFlagMount.rotation.y = -0.545;
  k.tube(backFlagMount, '#b57a14', 0, 0.015, 0, 0.105, 0.03, 0.105);
  const flagBackPivot = k.group(backFlagMount, 0, 0.02, 0);
  k.tube(flagBackPivot, '#e8eff5', 0, 0.16, 0, 0.022, 0.32, 0.022);
  k.box(flagBackPivot, '#18b8ac', 0.085, 0.26, 0, 0.16, 0.1, 0.016);

  const leftTrayPivot = k.group(root, -1.06, 0.78, 0.26);
  k.box(leftTrayPivot, '#d4332a', 0, 0.014, 0, 0.44, 0.028, 0.34);
  k.tube(leftTrayPivot, '#fff7e8', 0.02, 0.068, 0, 0.21, 0.084, 0.21);
  k.oval(leftTrayPivot, '#e85a2a', 0.02, 0.104, 0, 0.17, 0.028, 0.17);

  const rightTrayPivot = k.group(root, 1.06, 0.78, 0.26);
  k.box(rightTrayPivot, '#169e95', 0, 0.014, 0, 0.44, 0.028, 0.34);
  k.tube(rightTrayPivot, '#fff7e8', -0.02, 0.068, 0, 0.21, 0.084, 0.21);
  k.oval(rightTrayPivot, '#f2b830', -0.02, 0.104, 0, 0.17, 0.028, 0.17);

  const sandwichPivot = k.group(root, 0.8, 0.78, -0.16);
  k.box(sandwichPivot, '#d99546', 0, 0.022, 0, 0.21, 0.044, 0.19);
  const lettuce = k.box(sandwichPivot, '#43b349', 0, 0.056, 0, 0.23, 0.024, 0.21);
  lettuce.rotation.y = 0.22;
  k.box(sandwichPivot, '#df352b', 0, 0.082, 0, 0.19, 0.028, 0.18);
  const cheese = k.box(sandwichPivot, '#ffcc29', 0, 0.107, 0, 0.22, 0.022, 0.2);
  cheese.rotation.y = -0.18;
  k.box(sandwichPivot, '#e09d4d', 0, 0.144, 0, 0.21, 0.052, 0.19);
  k.oval(sandwichPivot, '#689f38', 0, 0.192, 0, 0.054, 0.048, 0.054);

  const condimentPivot = k.group(root, 1.13, 0.78, -0.16);
  k.tube(condimentPivot, '#d92b24', -0.055, 0.1, -0.01, 0.09, 0.2, 0.09);
  k.tube(condimentPivot, '#f8f4e8', -0.055, 0.225, -0.01, 0.032, 0.05, 0.032);
  k.tube(condimentPivot, '#f5be18', 0.06, 0.09, 0.01, 0.086, 0.18, 0.086);
  k.tube(condimentPivot, '#e0a008', 0.06, 0.205, 0.01, 0.03, 0.05, 0.03);

  function pose(t, s) {
    const time = Number.isFinite(t) ? t : 0;
    const rawRing = s && Number.isFinite(s.ring) ? s.ring : 0;
    const r = rawRing <= 0 ? 0 : rawRing >= 1 ? 1 : rawRing;

    const wind = smoothstep(0, 0.22, r);
    const unwind = smoothstep(0.22, 0.96, r);
    const stored = wind - unwind;
    const ringWin = smoothstep(0.15, 0.22, r) * (1 - smoothstep(0.84, 0.93, r));
    const flagPop = smoothstep(0.13, 0.21, r) * (1 - smoothstep(0.86, 0.95, r));

    crankPivot.rotation.set(-stored * Math.PI * 6, 0, 0);
    dialPivot.rotation.set(0, stored * Math.PI * 4, 0);

    const theta = (r - 0.16) * Math.PI * 14;
    const hWave = (Math.sin(theta) + 0.34 * Math.sin(2 * theta - 0.5)) / 1.34;
    const rWave = (Math.sin(theta + 2.1) + 0.3 * Math.sin(2 * (theta + 2.1))) / 1.3;
    const bWave = (Math.sin(theta + 4.2) + 0.3 * Math.sin(2 * (theta + 4.2))) / 1.3;

    const cockBias = smoothstep(0.02, 0.17, r) * (1 - smoothstep(0.88, 0.98, r));
    const hammerAngle = 0.2 + cockBias * 0.18 + ringWin * (hWave * 0.45 - 0.15);
    hammerPivot.rotation.set(0, 0, hammerAngle);

    const springTwang = Math.sin(r * 150 + time * 14) * 0.11 * ringWin;
    const springStretch = 1 - (hammerAngle - 0.2) * 0.36 + springTwang;
    const springBulge = 1 / Math.sqrt(springStretch > 0.5 ? springStretch : 0.5);
    springPivot.scale.set(springBulge, springStretch, springBulge);
    springPivot.rotation.set(0, 0, (hammerAngle - 0.2) * 0.24);

    const impH = hWave < 0 ? -hWave * hWave * hWave : 0;
    const impR = rWave > 0 ? rWave * rWave * rWave : 0;
    const impB = bWave > 0 ? bWave * bWave * bWave : 0;
    const clang = Math.min(1, impH + 0.65 * (impR + impB)) * ringWin;

    const showFlags = flagPop > 0.002;
    flagRightPivot.visible = showFlags;
    flagBackPivot.visible = showFlags;
    if (showFlags) {
      const popScaleY = Math.min(1.06, 0.1 + 0.9 * flagPop + Math.sin(flagPop * Math.PI) * 0.14);
      const popScaleXZ = 0.25 + 0.75 * flagPop;
      flagRightPivot.position.set(0.66, 0.72 + 0.08 * flagPop, 0.14);
      flagRightPivot.scale.set(popScaleXZ, popScaleY, popScaleXZ);
      flagRightPivot.rotation.set(0, Math.sin(theta * 2) * 0.18 * flagPop, (-0.08 + rWave * 0.3) * flagPop);

      flagBackPivot.position.set(0, -0.06 + 0.08 * flagPop, 0);
      flagBackPivot.scale.set(popScaleXZ, popScaleY, popScaleXZ);
      flagBackPivot.rotation.set(0, Math.sin(theta * 2 + 1.3) * 0.18 * flagPop, (0.08 - bWave * 0.3) * flagPop);
    } else {
      flagRightPivot.position.set(0.66, 0.72, 0.14);
      flagRightPivot.scale.setScalar(0.1);
      flagRightPivot.rotation.set(0, 0, 0);
      flagBackPivot.position.set(0, -0.06, 0);
      flagBackPivot.scale.setScalar(0.1);
      flagBackPivot.rotation.set(0, 0, 0);
    }

    const vib = Math.sin(r * 215 + time * 18) * (0.038 + 0.042 * clang) * ringWin;
    const bellTiltZ = vib + (impR * 0.075 - impH * 0.095 - impB * 0.05) * ringWin;
    const bellTiltX = (impB * 0.07 + Math.cos(r * 185 + time * 15) * 0.025) * ringWin;
    const squash = clang * 0.062;
    bellPivot.rotation.set(bellTiltX, 0, bellTiltZ);
    bellPivot.scale.set(1 + squash, 1 - squash * 0.85, 1 + squash);

    const rattle = ringWin * (0.52 + 0.48 * clang);
    leftTrayPivot.position.set(-1.06, 0.78 + Math.abs(Math.sin(r * 86)) * 0.022 * rattle, 0.26);
    leftTrayPivot.rotation.set(
      Math.cos(r * 54) * 0.055 * rattle,
      Math.sin(r * 31) * 0.05 * rattle,
      Math.sin(r * 68) * 0.075 * rattle,
    );
    rightTrayPivot.position.set(1.06, 0.78 + Math.abs(Math.sin(r * 86 + 1.4)) * 0.022 * rattle, 0.26);
    rightTrayPivot.rotation.set(
      Math.cos(r * 54 + 0.9) * 0.055 * rattle,
      Math.sin(r * 31 + 1.7) * 0.05 * rattle,
      Math.sin(r * 68 + 2.1) * 0.075 * rattle,
    );

    sandwichPivot.rotation.set(Math.cos(r * 49) * 0.045 * rattle, 0, Math.sin(r * 62 + 0.7) * 0.065 * rattle);
    sandwichPivot.scale.set(1 + 0.03 * clang, 1 - 0.04 * clang, 1 + 0.03 * clang);
    condimentPivot.position.set(1.13, 0.78 + Math.abs(Math.sin(r * 92 + 0.5)) * 0.014 * rattle, -0.16);
    condimentPivot.rotation.set(0, 0, Math.sin(r * 74 + 1.8) * 0.055 * rattle);
  }

  pose(0, null);
  return { root, pose };
}
