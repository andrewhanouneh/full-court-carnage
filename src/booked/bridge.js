export function walker(k, parent, color) {
  const primary = color || '#e63946';
  const cream = '#fff4d6';
  const gold = '#f7b801';
  const teal = '#1b9aaa';
  const wood = '#b5692e';
  const woodDark = '#7a4119';
  const skin = '#f4b98d';
  const blush = '#e86f68';
  const ink = '#1e1b2e';
  const white = '#ffffff';
  const emptyState = {};
  const clamp01 = (v) => (Number.isFinite(v) ? (v < 0 ? 0 : v > 1 ? 1 : v) : 0);

  const root = k.group(parent);
  const bodyPivot = k.group(root, 0, 0, 0);
  const hipY = 3.82;
  const legPivots = [];

  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const leg = k.group(bodyPivot, side * 0.24, hipY, 0);
    k.tube(leg, ink, 0, -3.76, 0, 0.13, 0.12, 0.13);
    k.tube(leg, wood, 0, -2.525, 0, 0.11, 2.35, 0.11);
    k.box(leg, woodDark, 0, -1.31, 0.03, 0.22, 0.08, 0.34);
    k.box(leg, wood, side * 0.11, -1.04, 0, 0.05, 0.58, 0.09);
    k.box(leg, woodDark, side * 0.02, -0.92, 0, 0.24, 0.08, 0.2);
    k.box(leg, ink, 0, -1.16, 0.08, 0.2, 0.22, 0.38);
    k.oval(leg, gold, 0, -1.14, 0.28, 0.22, 0.22, 0.2);
    for (let b = 0; b < 5; b++) {
      const bandDia = 0.22 + b * 0.01;
      const bandColor = b % 2 === 0 ? primary : cream;
      k.tube(leg, bandColor, 0, -0.945 + b * 0.21, 0, bandDia, 0.21, bandDia);
    }
    legPivots.push(leg);
  }

  const torsoPivot = k.group(bodyPivot, 0, hipY, 0);
  k.box(torsoPivot, primary, 0, 0.05, 0, 0.66, 0.22, 0.38);
  k.box(torsoPivot, teal, 0, 0.21, 0, 0.7, 0.14, 0.42);
  k.box(torsoPivot, gold, 0, 0.21, 0.22, 0.18, 0.14, 0.05);
  k.box(torsoPivot, primary, 0, 0.64, 0, 0.68, 0.72, 0.4);
  k.box(torsoPivot, cream, 0, 0.64, 0.215, 0.24, 0.68, 0.03);
  k.oval(torsoPivot, gold, 0, 0.5, 0.24, 0.09, 0.09, 0.05);
  k.oval(torsoPivot, gold, 0, 0.74, 0.24, 0.09, 0.09, 0.05);
  k.box(torsoPivot, primary, -0.2, 0.06, -0.21, 0.24, 0.38, 0.06);
  k.box(torsoPivot, primary, 0.2, 0.06, -0.21, 0.24, 0.38, 0.06);
  k.oval(torsoPivot, gold, -0.38, 0.98, 0, 0.2, 0.12, 0.24);
  k.oval(torsoPivot, gold, 0.38, 0.98, 0, 0.2, 0.12, 0.24);
  k.ring(torsoPivot, cream, 0, 1.03, 0, 0.24, 0.065);
  k.tube(torsoPivot, skin, 0, 1.09, 0, 0.16, 0.14, 0.16);

  const headPivot = k.group(torsoPivot, 0, 1.15, 0);
  k.oval(headPivot, skin, 0, 0.21, 0.02, 0.44, 0.46, 0.44);
  k.oval(headPivot, blush, 0, 0.19, 0.26, 0.11, 0.1, 0.12);
  const eyePivots = [];
  const browPivots = [];
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const eye = k.group(headPivot, side * 0.1, 0.26, 0.21);
    k.oval(eye, white, 0, 0, 0, 0.14, 0.16, 0.07);
    k.oval(eye, ink, 0, 0, 0.035, 0.07, 0.09, 0.04);
    eyePivots.push(eye);
    const brow = k.group(headPivot, side * 0.11, 0.36, 0.23);
    k.box(brow, ink, 0, 0, 0, 0.14, 0.04, 0.04);
    browPivots.push(brow);
  }
  const mustachePivot = k.group(headPivot, 0, 0.11, 0.24);
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    k.oval(mustachePivot, ink, side * 0.09, 0, 0, 0.18, 0.08, 0.07);
    const curl = k.box(mustachePivot, ink, side * 0.2, 0.03, 0, 0.13, 0.05, 0.05);
    curl.rotation.z = side * 0.55;
  }
  k.ring(headPivot, gold, 0, 0.42, 0.02, 0.28, 0.055);
  k.tube(headPivot, primary, 0, 0.54, 0.02, 0.38, 0.22, 0.38);
  k.tube(headPivot, cream, 0, 0.72, 0.02, 0.26, 0.14, 0.26);
  k.tube(headPivot, teal, 0, 0.84, 0.02, 0.14, 0.1, 0.14);
  const hatTipPivot = k.group(headPivot, 0, 0.9, 0.02);
  k.oval(hatTipPivot, gold, 0, 0.04, 0, 0.17, 0.17, 0.17);

  const armPivots = [];
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const arm = k.group(torsoPivot, side * 0.4, 0.94, 0);
    k.tube(arm, primary, 0, -0.22, 0, 0.15, 0.44, 0.15);
    k.tube(arm, cream, 0, -0.56, 0, 0.13, 0.3, 0.13);
    k.oval(arm, white, 0, -0.75, 0, 0.14, 0.14, 0.14);
    armPivots.push(arm);
  }

  const polePivot = k.group(torsoPivot, 0, 1.0, -0.08);
  k.box(polePivot, wood, 0, 0, 0, 3.2, 0.07, 0.07);
  k.oval(polePivot, gold, -1.62, 0, 0, 0.18, 0.18, 0.18);
  k.oval(polePivot, gold, 1.62, 0, 0, 0.18, 0.18, 0.18);
  k.box(polePivot, teal, -1.38, -0.16, 0, 0.08, 0.26, 0.08);
  k.box(polePivot, teal, 1.38, -0.16, 0, 0.08, 0.26, 0.08);

  const chinPlankPivot = k.group(torsoPivot, 0, 1.07, 0.3);
  k.box(chinPlankPivot, cream, 0, 0, 0, 1.24, 0.08, 0.3);
  k.box(chinPlankPivot, primary, -0.87, 0, 0, 0.5, 0.08, 0.3);
  k.box(chinPlankPivot, primary, 0.87, 0, 0, 0.5, 0.08, 0.3);

  const bridgeGroup = k.group(bodyPivot, 0, 0, 0);
  const bridgePlanks = [];
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const plank = k.group(bridgeGroup, side * 0.52, 0.05, -0.45);
    for (let seg = 0; seg < 5; seg++) {
      const segColor = seg % 2 === 0 ? primary : cream;
      k.box(plank, segColor, 0, 0.49 + seg * 0.98, 0, 0.28, 0.98, 0.1);
    }
    k.box(plank, woodDark, 0, 0.8, 0.47, 0.1, 0.14, 0.84);
    k.box(plank, woodDark, 0, 3.5, 0.47, 0.1, 0.14, 0.84);
    bridgePlanks.push(plank);
  }

  function pose(t, s) {
    const time = Number.isFinite(t) ? t : 0;
    const state = s || emptyState;
    const step = Number.isFinite(state.step) ? state.step : 0;
    const plant = clamp01(state.plant);
    const panic = clamp01(state.panic);
    const fall = clamp01(state.fall);

    const upright = 1 - fall;
    const walkWeight = upright * (1 - plant);
    const stepSin = Math.sin(step);
    const stepCos = Math.cos(step);
    const panicWave = Math.sin(time * 9.5) * panic * upright;
    const panicFast = Math.sin(time * 14.0) * panic * upright;

    const legSplay = (0.2 * plant + 0.06 * panic) * upright;
    const standDrop = hipY * (1 - Math.cos(legSplay));
    const walkBob = Math.abs(stepSin) * 0.07 * walkWeight;
    const fallLift = 0.44 * Math.sin(fall * Math.PI * 0.5);

    bodyPivot.position.set(panicWave * 0.12, (walkBob - standDrop) * upright + fallLift, 0);
    bodyPivot.rotation.set(fall * (Math.PI * 0.5), 0, stepCos * 0.04 * walkWeight + panicWave * 0.17);

    const stride = stepSin * 0.24 * walkWeight;
    legPivots[0].rotation.set(stride + panicFast * 0.08, 0, -legSplay);
    legPivots[1].rotation.set(-stride - panicFast * 0.08, 0, legSplay);

    torsoPivot.rotation.set(
      0.04 * walkWeight - 0.05 * plant * upright,
      -stepSin * 0.09 * walkWeight + panicWave * 0.12,
      -stepCos * 0.04 * walkWeight - panicWave * 0.14,
    );

    const plankAmt = plant * upright;
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const armRx = -1.97 * plankAmt + side * panicFast * 0.28 * (1 - plant);
      const armRz = side * (1.62 - 0.5 * plankAmt - 0.17 * fall) + panicWave * 0.22 * (1 - plant);
      armPivots[i].rotation.set(armRx, 0, armRz);
    }

    polePivot.rotation.set(0, -stepSin * 0.06 * walkWeight, stepCos * 0.08 * walkWeight + panicFast * 0.36);
    chinPlankPivot.visible = plankAmt > 0.01;
    chinPlankPivot.rotation.set(0, 0, panicWave * 0.12);
    chinPlankPivot.scale.set(0.15 + 0.85 * plankAmt, 0.3 + 0.7 * plankAmt, 0.3 + 0.7 * plankAmt);

    headPivot.rotation.set(0.05 * plant * upright - panic * 0.08 * upright, panicWave * 0.24, -panicWave * 0.15);
    const eyeScale = 1 + 0.22 * panic * upright;
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      eyePivots[i].scale.setScalar(eyeScale);
      browPivots[i].position.set(side * 0.11, 0.36 + 0.045 * panic * upright, 0.23);
      browPivots[i].rotation.set(0, 0, side * (0.28 * panic - 0.12 * plant) * upright);
    }
    mustachePivot.rotation.set(0, 0, panicFast * 0.14);
    hatTipPivot.rotation.set(stepSin * 0.08 * walkWeight, 0, -panicFast * 0.32 - stepCos * 0.08 * walkWeight);

    const bridgeAmt = clamp01((fall - 0.55) / 0.45);
    bridgeGroup.visible = bridgeAmt > 0.01;
    for (let i = 0; i < 2; i++) {
      bridgePlanks[i].scale.set(0.3 + 0.7 * bridgeAmt, bridgeAmt, 0.2 + 0.8 * bridgeAmt);
    }
  }

  pose(0, emptyState);
  return { root, pose };
}
