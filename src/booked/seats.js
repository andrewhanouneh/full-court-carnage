export function grandstand(k, parent, teamColor) {
  const root = k.group(parent);
  const team = typeof teamColor === 'string' && teamColor ? teamColor : '#e63946';
  const deepPurple = '#281845';
  const gold = '#f6c431';
  const brass = '#c98e24';
  const cream = '#fff4cf';
  const ink = '#190f2e';

  const wheelPivots = [];
  for (const side of [-1, 1]) {
    const bogieX = side * 1.9;
    k.box(root, deepPurple, bogieX, 0.38, 0, 1.56, 0.28, 1.24);
    k.box(root, gold, bogieX, 0.74, 0, 1.66, 0.2, 1.88);
    k.tube(root, brass, bogieX, 1.11, 0.54, 0.34, 0.54, 0.34);
    k.tube(root, brass, bogieX, 1.11, -0.54, 0.34, 0.54, 0.34);

    for (const axleOffset of [-0.45, 0.45]) {
      const wheelPivot = k.group(root, bogieX + axleOffset, 0.31, 0);
      const frontWheel = k.tube(wheelPivot, gold, 0, 0, 0.76, 0.62, 0.16, 0.62);
      frontWheel.rotation.set(Math.PI / 2, 0, 0);
      const rearWheel = k.tube(wheelPivot, brass, 0, 0, -0.76, 0.62, 0.16, 0.62);
      rearWheel.rotation.set(Math.PI / 2, 0, 0);
      k.box(wheelPivot, deepPurple, 0, 0, 0.86, 0.48, 0.09, 0.04);
      wheelPivots.push(wheelPivot);
    }
  }

  k.box(root, deepPurple, 0, 1.45, -0.05, 5.6, 0.14, 2.0);
  k.box(root, team, 0, 1.425, 1.0, 5.6, 0.09, 0.1);
  k.box(root, gold, 0, 1.495, 1.0, 5.6, 0.05, 0.1);

  for (const side of [-1, 1]) {
    const wingX = side * 1.85;
    k.box(root, deepPurple, wingX, 1.59, -0.37, 1.72, 0.14, 0.38);
    k.box(root, gold, wingX, 1.7, -0.37, 1.72, 0.08, 0.5);
    k.box(root, team, wingX, 1.9, -0.97, 1.84, 0.76, 0.1);
    k.box(root, gold, wingX, 2.32, -0.97, 1.88, 0.08, 0.14);
    k.box(root, deepPurple, side * 2.74, 1.84, 0.06, 0.12, 0.64, 1.92);
  }

  const fanSpecs = [
    { x: -2.22, skin: '#f4ba8c', hat: 'cap', prop: 'foam', propSide: -1, phase: 0.0 },
    { x: -1.42, skin: '#c68252', hat: 'beanie', prop: 'popcorn', propSide: -1, phase: 1.4 },
    { x: 1.42, skin: '#8d5333', hat: 'tophat', prop: 'popcorn', propSide: 1, phase: 2.7 },
    { x: 2.22, skin: '#f9cca4', hat: 'cowboy', prop: 'foam', propSide: 1, phase: 4.1 },
  ];

  const fans = [];
  for (const spec of fanSpecs) {
    const fanRoot = k.group(root, spec.x, 0, 0);
    const legPivots = [];
    for (const footSide of [-1, 1]) {
      const footX = footSide * 0.12;
      k.box(fanRoot, deepPurple, footX, 1.565, 0.24, 0.14, 0.09, 0.24);
      const legPivot = k.group(fanRoot, footX, 1.6, 0.18);
      k.tube(legPivot, deepPurple, 0, 0.5, 0, 0.13, 1.0, 0.13);
      legPivots.push(legPivot);
    }

    const hipPivot = k.group(fanRoot, 0, 1.78, -0.24);
    k.box(hipPivot, deepPurple, 0, 0.01, 0, 0.42, 0.12, 0.28);

    const waistPivot = k.group(hipPivot, 0, 0.04, 0);
    const torsoGroup = k.group(waistPivot, 0, 0, 0);
    k.box(torsoGroup, team, 0, 0.23, 0, 0.46, 0.46, 0.28);
    k.box(torsoGroup, gold, 0, 0.25, 0.155, 0.34, 0.14, 0.03);

    const headPivot = k.group(waistPivot, 0, 0.64, 0);
    k.oval(headPivot, spec.skin, 0, 0, 0, 0.38, 0.38, 0.36);
    k.oval(headPivot, ink, -0.08, 0.02, 0.175, 0.055, 0.075, 0.04);
    k.oval(headPivot, ink, 0.08, 0.02, 0.175, 0.055, 0.075, 0.04);

    let propellerPivot = null;
    if (spec.hat === 'cap') {
      k.oval(headPivot, team, 0, 0.13, 0, 0.4, 0.16, 0.39);
      k.box(headPivot, gold, 0, 0.11, 0.22, 0.28, 0.04, 0.18);
    } else if (spec.hat === 'beanie') {
      k.oval(headPivot, gold, 0, 0.13, 0, 0.4, 0.16, 0.39);
      propellerPivot = k.group(headPivot, 0, 0.23, 0);
      k.box(propellerPivot, team, 0, 0, 0, 0.32, 0.03, 0.07);
    } else if (spec.hat === 'tophat') {
      k.ring(headPivot, gold, 0, 0.15, 0, 0.21, 0.045);
      k.tube(headPivot, deepPurple, 0, 0.27, 0, 0.28, 0.22, 0.28);
    } else {
      k.ring(headPivot, team, 0, 0.15, 0, 0.24, 0.05);
      k.oval(headPivot, gold, 0, 0.2, 0, 0.3, 0.17, 0.3);
    }

    const shoulderBar = k.group(waistPivot, 0, 0.4, 0);
    const armPivots = {};
    let popcornPivot = null;
    for (const armSide of [-1, 1]) {
      const armPivot = k.group(shoulderBar, armSide * 0.27, 0, 0);
      k.tube(armPivot, spec.skin, 0, -0.2, 0, 0.11, 0.4, 0.11);
      if (armSide === spec.propSide && spec.prop === 'foam') {
        k.box(armPivot, team, 0, -0.5, 0, 0.22, 0.2, 0.07);
        k.box(armPivot, gold, -armSide * 0.04, -0.72, 0, 0.09, 0.24, 0.07);
      } else if (armSide === spec.propSide && spec.prop === 'popcorn') {
        popcornPivot = k.group(armPivot, 0, -0.44, 0);
        k.tube(popcornPivot, team, 0, 0.12, 0, 0.24, 0.24, 0.24);
        k.oval(popcornPivot, cream, 0, 0.28, 0, 0.28, 0.18, 0.26);
      } else {
        k.oval(armPivot, spec.skin, 0, -0.44, 0, 0.14, 0.14, 0.14);
      }
      armPivots[armSide] = armPivot;
    }

    fans.push({
      spec,
      legPivots,
      hipPivot,
      waistPivot,
      torsoGroup,
      headPivot,
      shoulderBar,
      leftArm: armPivots[-1],
      rightArm: armPivots[1],
      popcornPivot,
      propellerPivot,
    });
  }

  function pose(t, s) {
    const time = Number.isFinite(t) ? t : 0;
    const state = s || {};
    const rawRise = Number.isFinite(state.rise) ? state.rise : 0;
    const rise = rawRise < 0 ? 0 : rawRise > 1 ? 1 : rawRise;
    const rawLean = Number.isFinite(state.lean) ? state.lean : 0;
    const lean = rawLean < -1 ? -1 : rawLean > 1 ? 1 : rawLean;
    const spin = Number.isFinite(state.spin) ? state.spin : 0;

    for (let i = 0; i < wheelPivots.length; i++) {
      wheelPivots[i].rotation.set(0, 0, spin);
    }

    const hipY = 1.78 + 1.22 * rise;
    const hipZ = -0.24 + 0.38 * rise;
    const legDy = hipY - 1.6;
    const legDz = hipZ - 0.18;
    const legLen = Math.hypot(legDy, legDz);
    const legPitch = Math.atan2(legDz, legDy);
    const torsoStretch = 0.23 * rise;

    for (let i = 0; i < fans.length; i++) {
      const fan = fans[i];
      const phase = fan.spec.phase;
      fan.hipPivot.position.set(0, hipY, hipZ);
      fan.hipPivot.rotation.set(0, 0, 0);

      for (let j = 0; j < fan.legPivots.length; j++) {
        fan.legPivots[j].rotation.set(legPitch, 0, 0);
        fan.legPivots[j].scale.set(1, legLen, 1);
      }

      fan.waistPivot.rotation.set(0, 0, -lean * 0.42);
      fan.torsoGroup.scale.set(1 - 0.06 * rise, 1 + 0.5 * rise, 1 - 0.06 * rise);
      fan.headPivot.position.set(0, 0.64 + torsoStretch, 0);
      fan.headPivot.rotation.set(Math.cos(time * 3.1 + phase) * 0.04, Math.sin(time * 1.9 + phase) * 0.14, 0);
      fan.shoulderBar.position.set(0, 0.4 + torsoStretch, 0);

      if (fan.propellerPivot) {
        fan.propellerPivot.rotation.set(0, time * 7.5, 0);
      }

      const wave = Math.sin(time * 4.4 + phase) * (0.14 + 0.08 * rise);
      const sides = [-1, 1];
      for (let j = 0; j < 2; j++) {
        const armSide = sides[j];
        const arm = armSide < 0 ? fan.leftArm : fan.rightArm;
        const isPropArm = armSide === fan.spec.propSide;
        let armX = -0.35 * (1 - rise);
        let armZ = armSide * (0.32 + 2.6 * rise) + wave;

        if (isPropArm && fan.spec.prop === 'foam') {
          armX = 0;
          armZ = armSide * (2.82 + 0.16 * rise) + wave * 0.65;
        } else if (isPropArm && fan.spec.prop === 'popcorn') {
          armX = -1.05 * (1 - rise);
          armZ = armSide * (0.2 + 2.62 * rise) + wave * 0.35;
          if (fan.popcornPivot) {
            fan.popcornPivot.rotation.set(-armX, 0, -armZ);
          }
        }
        arm.rotation.set(armX, 0, armZ);
      }
    }
  }

  pose(0, null);
  return { root, pose };
}
