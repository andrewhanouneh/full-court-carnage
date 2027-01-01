export function supporter(k, parent, shirt, skin, seed) {
  const shirtColor = typeof shirt === 'string' && shirt ? shirt : '#e63946';
  const skinColor = typeof skin === 'string' && skin ? skin : '#d99a6c';
  const seedIndex = Math.abs(Math.floor(Number.isFinite(seed) ? seed : 0));

  const accents = ['#ffbe0b', '#ff5a36', '#00b4d8', '#38d9a9', '#ff4d8d', '#fb8500', '#a7f34d'];
  const hairs = ['#261b14', '#5c3822', '#c87a28', '#e6b84c', '#7a2e22', '#232836', '#d6d1c9'];
  const pantsPalette = ['#23304c', '#2e3852', '#1d293f', '#364159'];

  const archetype = seedIndex % 3;
  const headStyle = Math.floor(seedIndex / 3) % 3;
  const domSide = seedIndex % 2 === 0 ? 1 : -1;
  const accentColor = accents[(seedIndex * 3 + archetype) % accents.length];
  const capColor = accents[(seedIndex * 5 + 2) % accents.length];
  const hairColor = hairs[(seedIndex * 2 + headStyle) % hairs.length];
  const pantsColor = pantsPalette[seedIndex % pantsPalette.length];
  const phase = (seedIndex * 1.17) % (Math.PI * 2);
  const cheerFreq = 7.4 + (seedIndex % 5) * 0.45;

  const torsoW = archetype === 2 ? 0.48 : archetype === 1 ? 0.44 : 0.42;
  const torsoD = archetype === 2 ? 0.3 : archetype === 1 ? 0.27 : 0.26;
  const shoulderX = torsoW * 0.5 + 0.045;
  const armColor = archetype === 0 ? skinColor : shirtColor;
  const armThick = archetype === 2 ? 0.114 : 0.102;
  const leftArmLen = archetype === 1 && domSide > 0 ? 0.26 : 0.33;
  const rightArmLen = archetype === 1 && domSide < 0 ? 0.26 : 0.33;

  const root = k.group(parent);
  k.box(root, pantsColor, 0, 0.175, 0.05, 0.46, 0.21, 0.38);

  const torsoPivot = k.group(root, 0, 0.26, -0.04);
  k.box(torsoPivot, shirtColor, 0, 0.225, 0, torsoW, 0.51, torsoD);

  const headPivot = k.group(torsoPivot, 0, 0.47, 0.01);
  k.oval(headPivot, skinColor, 0, 0.19, 0, 0.35, 0.38, 0.33);

  const leftEye = k.oval(headPivot, '#f8fafc', 0.075, 0.205, 0.146, 0.078, 0.088, 0.042);
  const rightEye = k.oval(headPivot, '#f8fafc', -0.075, 0.205, 0.146, 0.078, 0.088, 0.042);
  const leftPupil = k.oval(headPivot, '#131926', 0.072, 0.212, 0.166, 0.042, 0.048, 0.026);
  const rightPupil = k.oval(headPivot, '#131926', -0.072, 0.212, 0.166, 0.042, 0.048, 0.026);

  const mouthPivot = k.group(headPivot, 0, 0.105, 0.142);
  k.oval(mouthPivot, '#2e1019', 0, 0, 0.012, 0.088, 0.056, 0.032);

  if (headStyle === 0) {
    k.oval(headPivot, capColor, 0, 0.335, -0.015, 0.365, 0.16, 0.345);
    k.box(headPivot, accentColor, 0, 0.295, 0.175, 0.28, 0.028, 0.135);
  } else if (headStyle === 1) {
    k.oval(headPivot, hairColor, 0, 0.33, -0.03, 0.39, 0.22, 0.36);
    k.oval(headPivot, hairColor, domSide * 0.11, 0.37, 0.07, 0.17, 0.13, 0.16);
  } else {
    k.ring(headPivot, accentColor, 0, 0.295, 0, 0.162, 0.028);
    k.oval(headPivot, hairColor, 0, 0.365, -0.02, 0.32, 0.15, 0.3);
  }

  const leftArmPivot = k.group(torsoPivot, shoulderX, 0.4, 0.01);
  k.tube(leftArmPivot, armColor, 0, -leftArmLen * 0.5 + 0.02, 0, armThick, leftArmLen, armThick);

  const rightArmPivot = k.group(torsoPivot, -shoulderX, 0.4, 0.01);
  k.tube(rightArmPivot, armColor, 0, -rightArmLen * 0.5 + 0.02, 0, armThick, rightArmLen, armThick);

  const domArmPivot = domSide > 0 ? leftArmPivot : rightArmPivot;
  const offArmPivot = domSide > 0 ? rightArmPivot : leftArmPivot;

  let megaphonePivot = null;
  let foamPivot = null;
  let popcornArmPivot = null;
  let popcornPivot = null;

  if (archetype === 0) {
    k.box(torsoPivot, accentColor, 0, 0.23, 0, torsoW + 0.012, 0.088, torsoD + 0.012);
    k.oval(offArmPivot, skinColor, 0, -0.31, 0, 0.105, 0.11, 0.105);
    megaphonePivot = k.group(domArmPivot, 0, -0.3, 0);
    k.tube(megaphonePivot, '#f8fafc', 0, -0.06, 0, 0.11, 0.24, 0.11);
    k.ring(megaphonePivot, accentColor, 0, -0.18, 0, 0.092, 0.026);
  } else if (archetype === 1) {
    k.oval(offArmPivot, skinColor, 0, -0.31, 0, 0.105, 0.11, 0.105);
    foamPivot = k.group(domArmPivot, 0, -0.24, 0);
    k.box(foamPivot, accentColor, 0, -0.07, 0, 0.16, 0.17, 0.072);
    k.tube(foamPivot, accentColor, -domSide * 0.04, -0.22, 0, 0.064, 0.18, 0.064);
    k.box(foamPivot, accentColor, -domSide * 0.095, -0.07, 0.008, 0.075, 0.062, 0.06);
  } else {
    popcornArmPivot = k.group(torsoPivot, 0, 0.4, 0.01);
    popcornPivot = k.group(popcornArmPivot, 0, -0.22, 0.23);
    k.tube(popcornPivot, '#fff7e8', 0, 0, 0, 0.28, 0.27, 0.28);
    k.ring(popcornPivot, accentColor, 0, 0.03, 0, 0.138, 0.024);
    k.oval(popcornPivot, '#ffd84d', 0, 0.15, 0, 0.31, 0.15, 0.3);
    k.oval(popcornPivot, '#fff2a6', domSide * 0.06, 0.21, 0.03, 0.18, 0.11, 0.17);
  }

  function clampUnit(value) {
    return value > 0 ? (value < 1 ? value : 1) : 0;
  }

  function pose(t, s) {
    const time = Number.isFinite(t) ? t : 0;
    const cheer = clampUnit(s && s.cheer);
    const upset = clampUnit(s && s.upset);

    const beat = Math.sin(time * cheerFreq + phase);
    const wave = Math.sin(time * (cheerFreq * 0.55) + phase);
    const bounce = Math.abs(beat) * cheer;
    const shake = Math.sin(time * 4.2 + phase) * upset;

    torsoPivot.position.set(0, 0.26 + 0.035 * bounce - 0.025 * upset, -0.04 + 0.03 * upset);
    torsoPivot.rotation.set(-0.14 * cheer + 0.5 * upset, 0.08 * wave * cheer, 0.07 * wave * cheer);

    headPivot.rotation.set(
      -0.44 - 0.14 * cheer + 0.56 * upset,
      0.14 * wave * cheer + 0.16 * shake,
      -0.08 * wave * cheer,
    );

    const eyeScaleX = 1 + 0.12 * upset;
    const eyeScaleY = 1 + 0.2 * cheer - 0.44 * upset;
    leftEye.scale.set(eyeScaleX, eyeScaleY, 1);
    rightEye.scale.set(eyeScaleX, eyeScaleY, 1);

    const gazeX = 0.009 * wave * cheer + 0.008 * shake;
    const gazeY = 0.212 + 0.011 * cheer - 0.014 * upset;
    leftPupil.position.set(0.072 + gazeX, gazeY, 0.166);
    rightPupil.position.set(-0.072 + gazeX, gazeY, 0.166);

    mouthPivot.position.set(0, 0.105 - 0.012 * upset, 0.142);
    mouthPivot.scale.set(
      1 + 0.16 * cheer + 0.2 * upset,
      0.72 + (0.85 + 0.32 * Math.abs(beat)) * cheer - 0.34 * upset,
      1,
    );

    if (archetype === 0) {
      domArmPivot.rotation.set(
        -1.45 - 0.85 * cheer + 0.22 * beat * cheer + 0.85 * upset,
        0,
        -domSide * 0.22 + domSide * 0.44 * cheer + domSide * 0.3 * upset,
      );
      megaphonePivot.rotation.set(-0.2 - 0.12 * cheer + 0.18 * upset, 0, domSide * (0.18 - 0.18 * cheer));
      offArmPivot.rotation.set(
        -0.52 - 2.15 * cheer - 0.24 * beat * cheer - 0.34 * upset,
        0,
        -domSide * (0.14 + 0.24 * cheer - 0.08 * upset),
      );
    } else if (archetype === 1) {
      domArmPivot.rotation.set(
        -2.32 - 0.44 * cheer + 1.08 * upset,
        0,
        domSide * (0.26 + 0.14 * cheer - 0.16 * upset) + 0.2 * wave * cheer,
      );
      foamPivot.rotation.set(0.28 * upset, 0, 0.16 * wave * cheer);
      offArmPivot.rotation.set(
        -0.48 - 2.12 * cheer + 0.22 * beat * cheer - 0.36 * upset,
        0,
        -domSide * (0.14 + 0.24 * cheer - 0.08 * upset),
      );
    } else {
      const lift = 0.82 * cheer + 0.16 * beat * cheer - 0.26 * upset;
      leftArmPivot.rotation.set(-1.16 - lift, 0, -0.62);
      rightArmPivot.rotation.set(-1.16 - lift, 0, 0.62);
      popcornArmPivot.rotation.set(-lift, 0, 0);
      popcornPivot.rotation.set(0.48 * lift - 0.16 * upset, 0, 0.12 * wave * cheer);
    }
  }

  pose(0, null);
  return { root, pose };
}
