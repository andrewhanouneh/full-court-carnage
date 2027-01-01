export function bus(k, parent) {
  const root = k.group(parent);
  const bodyPivot = k.group(root, 0, 0, 0);
  const halfPi = Math.PI * 0.5;
  const emptyState = {};

  const yellow = '#ffc824';
  const roofYellow = '#ffd53d';
  const violet = '#6524b8';
  const deepViolet = '#3d1770';
  const darkPlum = '#261542';
  const magenta = '#ff3b82';
  const glassBlue = '#294375';
  const cream = '#fff8de';
  const warningRed = '#ff2138';

  const wheels = [];
  const wheelCoords = [
    [-2.18, 1.02],
    [1.7, 1.02],
    [-2.18, -1.02],
    [1.7, -1.02],
  ];
  for (let i = 0; i < wheelCoords.length; i++) {
    const [wx, wz] = wheelCoords[i];
    const wp = k.group(root, wx, 0.42, wz);
    const tire = k.tube(wp, '#1e212e', 0, 0, 0, 0.84, 0.28, 0.84);
    tire.rotation.x = halfPi;
    const tread = k.ring(wp, '#2c3042', 0, 0, 0, 0.32, 0.09);
    tread.rotation.x = halfPi;
    const hub = k.tube(wp, roofYellow, 0, 0, 0, 0.42, 0.31, 0.42);
    hub.rotation.x = halfPi;
    k.box(wp, violet, 0, 0, 0, 0.36, 0.09, 0.33);
    wheels.push(wp);
  }

  k.box(bodyPivot, darkPlum, 0.1, 0.37, 0, 5.1, 0.14, 1.48);
  k.box(bodyPivot, yellow, 1.015, 0.79, 0, 3.53, 0.7, 2.24);
  k.box(bodyPivot, yellow, -1.2, 0.79, -0.3, 0.9, 0.7, 1.64);
  k.box(bodyPivot, yellow, -1.735, 0.79, 0, 0.17, 0.7, 2.12);
  k.box(bodyPivot, yellow, -2.3, 0.85, 0, 0.96, 0.74, 1.88);
  k.box(bodyPivot, violet, -2.28, 1.255, 0, 0.86, 0.07, 0.82);

  k.box(bodyPivot, violet, -2.18, 0.93, 1.03, 0.94, 0.14, 0.24);
  k.box(bodyPivot, violet, -2.18, 0.93, -1.03, 0.94, 0.14, 0.24);
  k.box(bodyPivot, deepViolet, 1.7, 0.86, 1.16, 0.96, 0.09, 0.08);
  k.box(bodyPivot, deepViolet, 1.7, 0.86, -1.16, 0.96, 0.09, 0.08);

  k.box(bodyPivot, violet, 1.015, 1.04, 1.14, 3.51, 0.14, 0.04);
  k.box(bodyPivot, violet, 0.56, 1.04, -1.14, 4.4, 0.14, 0.04);
  k.box(bodyPivot, magenta, 1.015, 0.94, 1.14, 3.49, 0.05, 0.04);
  k.box(bodyPivot, darkPlum, -2.81, 0.44, 0, 0.18, 0.22, 2.28);
  k.box(bodyPivot, darkPlum, 2.81, 0.44, 0, 0.18, 0.22, 2.28);

  const exhaustPivot = k.group(bodyPivot, 2.84, 0.36, -0.78);
  const exhaust = k.tube(exhaustPivot, '#4c4663', 0, 0, 0, 0.13, 0.24, 0.13);
  exhaust.rotation.z = halfPi;

  k.box(bodyPivot, '#190f2b', -2.8, 0.78, 0, 0.06, 0.32, 1.36);
  k.box(bodyPivot, cream, -2.845, 0.82, 0, 0.04, 0.15, 0.36);
  const toothLeft = k.box(bodyPivot, cream, -2.845, 0.85, 0.43, 0.04, 0.15, 0.36);
  toothLeft.rotation.x = -0.22;
  const toothRight = k.box(bodyPivot, cream, -2.845, 0.85, -0.43, 0.04, 0.15, 0.36);
  toothRight.rotation.x = 0.22;
  k.box(bodyPivot, '#ff4265', -2.845, 0.68, 0, 0.04, 0.08, 0.5);
  k.oval(bodyPivot, '#fff4b3', -2.79, 1.1, 0.7, 0.14, 0.24, 0.24);
  k.oval(bodyPivot, '#fff4b3', -2.79, 1.1, -0.7, 0.14, 0.24, 0.24);
  const browLeft = k.box(bodyPivot, violet, -2.8, 1.23, 0.7, 0.12, 0.07, 0.28);
  browLeft.rotation.x = -0.14;
  const browRight = k.box(bodyPivot, violet, -2.8, 1.23, -0.7, 0.12, 0.07, 0.28);
  browRight.rotation.x = 0.14;
  k.oval(bodyPivot, magenta, -2.71, 1.29, 0, 0.14, 0.14, 0.14);

  k.box(bodyPivot, deepViolet, 0.56, 1.49, -0.26, 4.42, 0.7, 1.72);
  const glassGroup = k.group(bodyPivot, -1.78, 1.5, 0);
  glassGroup.rotation.z = -0.18;
  k.box(glassGroup, glassBlue, 0, 0, 0, 0.14, 0.62, 1.92);
  k.box(glassGroup, '#8ee0ff', -0.08, 0.04, 0.44, 0.03, 0.38, 0.24);

  k.box(bodyPivot, roofYellow, 0.5, 1.94, 0, 4.58, 0.2, 2.34);
  k.box(bodyPivot, violet, 0.5, 1.88, 1.19, 4.58, 0.08, 0.04);
  k.box(bodyPivot, cream, 1.015, 1.16, 1.14, 3.53, 0.05, 0.05);
  k.box(bodyPivot, yellow, -1.7, 1.49, 1.03, 0.14, 0.7, 0.18);
  const pillarXs = [-0.65, 0.46, 1.58, 2.68];
  for (let i = 0; i < pillarXs.length; i++) {
    k.box(bodyPivot, yellow, pillarXs[i], 1.49, 1.03, 0.2, 0.7, 0.18);
  }
  k.box(bodyPivot, '#ff3b3b', 2.8, 0.92, 0.82, 0.06, 0.18, 0.22);
  k.box(bodyPivot, '#ff3b3b', 2.8, 0.92, -0.82, 0.06, 0.18, 0.22);
  k.box(bodyPivot, glassBlue, 2.79, 1.49, 0, 0.05, 0.56, 1.08);

  k.box(bodyPivot, roofYellow, -1.2, 0.34, 0.99, 0.82, 0.08, 0.26);
  k.box(bodyPivot, '#4e3c70', -1.2, 0.56, 0.82, 0.82, 0.08, 0.26);
  k.box(bodyPivot, '#65508f', -1.2, 0.78, 0.65, 0.82, 0.08, 0.26);

  const doorHinge = k.group(bodyPivot, -0.76, 1.11, 1.13);
  const doorMid = k.group(doorHinge, -0.43, 0, 0);
  const doorLeaves = [doorHinge, doorMid];
  for (let i = 0; i < doorLeaves.length; i++) {
    const leaf = doorLeaves[i];
    k.box(leaf, yellow, -0.215, -0.36, 0, 0.42, 0.68, 0.05);
    k.box(leaf, glassBlue, -0.215, 0.28, 0, 0.38, 0.6, 0.04);
    k.box(leaf, violet, -0.215, 0.64, 0, 0.42, 0.12, 0.05);
  }

  const lamps = [];
  const lampSpecs = [
    [-1.78, 2.02, 0.76, 0.18, 0.18, 0.18, 0],
    [-1.78, 2.02, -0.76, 0.18, 0.18, 0.18, 1],
    [-1.2, 2.04, 1.17, 0.16, 0.18, 0.14, 1],
    [2.8, 1.98, 0.78, 0.16, 0.18, 0.18, 0],
    [2.8, 1.98, -0.78, 0.16, 0.18, 0.18, 1],
  ];
  for (let i = 0; i < lampSpecs.length; i++) {
    const [lx, ly, lz, lw, lh, ld, phase] = lampSpecs[i];
    const lp = k.group(bodyPivot, lx, ly, lz);
    k.oval(lp, warningRed, 0, 0, 0, lw, lh, ld);
    lamps.push({ pivot: lp, phase });
  }

  const hatPivot = k.group(bodyPivot, 0.64, 2.04, 0);
  k.ring(hatPivot, deepViolet, 0, 0.04, 0, 0.64, 0.11);
  k.tube(hatPivot, violet, 0, 0.04, 0, 1.24, 0.08, 1.1);
  k.tube(hatPivot, '#7b2fd4', 0, 0.25, 0, 0.88, 0.36, 0.8);
  k.tube(hatPivot, roofYellow, 0, 0.13, 0, 0.94, 0.1, 0.86);
  k.oval(hatPivot, magenta, 0, 0.14, 0.45, 0.22, 0.16, 0.1);
  k.oval(hatPivot, roofYellow, 0, 0.45, 0, 0.22, 0.12, 0.22);
  const plumePivot = k.group(hatPivot, 0.12, 0.2, 0.42);
  k.oval(plumePivot, magenta, 0.06, 0.2, 0.02, 0.16, 0.38, 0.08);
  k.oval(plumePivot, '#1ee3cf', 0.14, 0.32, 0.04, 0.14, 0.3, 0.07);

  const passengers = [];
  const baySpecs = [
    { x: -0.1, jersey: '#ff4a5a', skin: '#f2b282', cap: '#1cd6c4', hand: '#1cd6c4' },
    { x: 1.02, jersey: '#22c97a', skin: '#824b30', cap: '#ff9326', hand: '#ff9326' },
    { x: 2.14, jersey: '#38a8ff', skin: '#f7c8a2', cap: '#ff4ab8', hand: '#ff4ab8' },
  ];
  for (let i = 0; i < baySpecs.length; i++) {
    const spec = baySpecs[i];
    k.box(bodyPivot, '#ffe885', spec.x, 1.49, 0.63, 0.88, 0.64, 0.06);
    const pGroup = k.group(bodyPivot, spec.x, 1.18, 0.9);
    k.box(pGroup, spec.jersey, 0, 0.14, -0.02, 0.34, 0.28, 0.22);
    k.oval(pGroup, spec.skin, 0, 0.4, 0.02, 0.28, 0.28, 0.26);
    k.oval(pGroup, spec.cap, 0, 0.54, 0.02, 0.28, 0.14, 0.26);
    const armL = k.group(pGroup, -0.17, 0.22, 0.08);
    const sleeveL = k.box(armL, spec.jersey, -0.05, 0.11, 0.11, 0.08, 0.24, 0.09);
    sleeveL.rotation.set(0.55, 0, 0.28);
    k.oval(armL, spec.hand, -0.1, 0.25, 0.25, 0.15, 0.15, 0.12);
    const armR = k.group(pGroup, 0.17, 0.22, 0.08);
    const sleeveR = k.box(armR, spec.jersey, 0.05, 0.11, 0.11, 0.08, 0.24, 0.09);
    sleeveR.rotation.set(0.55, 0, -0.28);
    k.oval(armR, spec.hand, 0.1, 0.25, 0.25, 0.15, 0.15, 0.12);
    pGroup.visible = false;
    passengers.push({ group: pGroup, armL, armR, baseX: spec.x });
  }

  return {
    root,
    pose(t, s) {
      const time = Number.isFinite(t) ? t : 0;
      const st = s || emptyState;
      const open = Math.max(0, Math.min(1, Number(st.open) || 0));
      const seats = (Number(st.seats) || 0) & 7;
      const spin = Number(st.spin) || 0;
      const panic = Boolean(st.panic);

      for (let i = 0; i < wheels.length; i++) {
        wheels[i].rotation.set(0, 0, spin);
      }

      if (panic) {
        bodyPivot.position.set(0, 0.035 + Math.abs(Math.sin(time * 20)) * 0.045, 0);
        bodyPivot.rotation.set(Math.sin(time * 16) * 0.04, 0, -0.055 + Math.sin(time * 24) * 0.028);
        hatPivot.position.set(0.64, 2.04 + Math.abs(Math.sin(time * 20 - 0.4)) * 0.05, 0);
        hatPivot.rotation.set(Math.cos(time * 16) * 0.05, 0, -0.18 + Math.sin(time * 20 - 0.5) * 0.08);
        plumePivot.rotation.set(0, Math.sin(time * 22) * 0.16, -0.78 + Math.sin(time * 28) * 0.22);
        exhaustPivot.scale.setScalar(1 + Math.abs(Math.sin(time * 26)) * 0.18);
      } else {
        bodyPivot.position.set(0, Math.sin(time * 9) * 0.014, 0);
        bodyPivot.rotation.set(Math.sin(time * 4.5) * 0.008, 0, Math.cos(time * 3.5) * 0.006);
        hatPivot.position.set(0.64, 2.04 + Math.sin(time * 9 - 0.6) * 0.018, 0);
        hatPivot.rotation.set(Math.cos(time * 4.5) * 0.02, 0, Math.sin(time * 3.5 - 0.4) * 0.03);
        plumePivot.rotation.set(0, Math.sin(time * 4) * 0.06, -0.35 + Math.sin(time * 6) * 0.08);
        exhaustPivot.scale.setScalar(1);
      }

      doorHinge.rotation.set(0, open * 1.24, 0);
      doorMid.rotation.set(0, -open * 2.44, 0);

      const flashSpeed = panic ? 18 : 7;
      const flashA = Math.sin(time * flashSpeed) >= 0;
      const hiScale = panic ? 1.32 : 1.2;
      const loScale = panic ? 0.74 : 0.84;
      for (let i = 0; i < lamps.length; i++) {
        const active = lamps[i].phase === 0 ? flashA : !flashA;
        lamps[i].pivot.scale.setScalar(active ? hiScale : loScale);
      }

      const waveSpeed = panic ? 16 : 9;
      const waveAmp = panic ? 0.48 : 0.34;
      for (let i = 0; i < passengers.length; i++) {
        const p = passengers[i];
        const occupied = (seats & (1 << i)) !== 0;
        p.group.visible = occupied;
        const phase = i * 1.7;
        const wave = time * waveSpeed + phase;
        const hop = occupied ? Math.abs(Math.sin(wave * 0.5)) * (panic ? 0.08 : 0.055) : 0;
        p.group.position.set(p.baseX, 1.18 + hop, 0.9);
        p.group.rotation.set(0, 0, occupied ? Math.sin(wave * 0.5) * 0.08 : 0);
        p.armL.rotation.set(Math.cos(wave) * 0.14, 0, 0.15 + Math.sin(wave) * waveAmp);
        p.armR.rotation.set(Math.cos(wave + 0.8) * 0.14, 0, -0.15 - Math.sin(wave + 0.8) * waveAmp);
      }
    },
  };
}
