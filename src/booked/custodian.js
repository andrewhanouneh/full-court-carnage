export function rescueMop(k, parent) {
  const root = k.group(parent);
  const halfPi = Math.PI * 0.5;

  k.tube(root, '#c97b36', 0, -0.02, 0, 0.15, 3.34, 0.15);

  k.tube(root, '#d92b3a', 0, 1.9, 0, 0.23, 0.56, 0.23);
  k.oval(root, '#b81d2b', 0, 2.19, 0, 0.24, 0.14, 0.24);
  k.ring(root, '#ff4d5a', 0, 2.14, 0, 0.115, 0.026);
  k.ring(root, '#ff4d5a', 0, 1.64, 0, 0.115, 0.026);
  const hangLoop = k.ring(root, '#f2c14e', 0, 2.29, 0, 0.075, 0.024);
  hangLoop.rotation.set(halfPi, 0, 0);

  k.tube(root, '#f5f1e6', 0, 0.78, 0, 0.174, 0.5, 0.174);
  k.tube(root, '#2663d9', 0, 0.92, 0, 0.184, 0.085, 0.184);
  k.tube(root, '#f5b82e', 0, 0.78, 0, 0.184, 0.065, 0.184);
  k.tube(root, '#2663d9', 0, 0.64, 0, 0.184, 0.085, 0.184);
  const tapeTab = k.box(root, '#f5f1e6', 0.065, 0.54, 0.065, 0.075, 0.075, 0.045);
  tapeTab.rotation.set(0.18, 0.62, -0.32);

  k.ring(root, '#1d3563', 0, -1.3, 0, 0.092, 0.03);
  k.box(root, '#e8b339', 0, -1.3, 0.11, 0.09, 0.075, 0.055);
  const duckPivot = k.group(root, 0, -1.3, 0.125);
  k.oval(duckPivot, '#ffd426', 0, 0.0, 0.13, 0.27, 0.2, 0.29);
  k.oval(duckPivot, '#ffe047', 0, 0.145, 0.19, 0.2, 0.195, 0.2);
  k.oval(duckPivot, '#ff681a', 0, 0.125, 0.305, 0.125, 0.065, 0.11);
  k.oval(duckPivot, '#172038', -0.055, 0.175, 0.275, 0.04, 0.046, 0.03);
  k.oval(duckPivot, '#172038', 0.055, 0.175, 0.275, 0.04, 0.046, 0.03);
  const duckWingL = k.oval(duckPivot, '#ebb310', -0.135, 0.01, 0.125, 0.068, 0.115, 0.175);
  duckWingL.rotation.set(0.12, 0, 0.24);
  const duckWingR = k.oval(duckPivot, '#ebb310', 0.135, 0.01, 0.125, 0.068, 0.115, 0.175);
  duckWingR.rotation.set(0.12, 0, -0.24);
  const duckTuft = k.oval(duckPivot, '#ffe047', 0, 0.245, 0.17, 0.068, 0.065, 0.088);
  duckTuft.rotation.set(-0.35, 0, 0);

  k.tube(root, '#e6ac2c', 0, -1.61, 0, 0.21, 0.2, 0.21);
  k.ring(root, '#ffd45e', 0, -1.69, 0, 0.105, 0.028);
  k.box(root, '#1a305c', 0, -1.755, 0, 0.56, 0.11, 0.25);
  k.box(root, '#24437d', 0, -1.825, 0, 0.64, 0.075, 0.3);
  const boltL = k.tube(root, '#e6ac2c', -0.18, -1.755, 0, 0.062, 0.29, 0.062);
  boltL.rotation.set(halfPi, 0, 0);
  const boltR = k.tube(root, '#e6ac2c', 0.18, -1.755, 0, 0.062, 0.29, 0.062);
  boltR.rotation.set(halfPi, 0, 0);

  const mopCorePivot = k.group(root, 0, -1.84, 0);
  k.oval(mopCorePivot, '#d8cab0', 0, -0.11, 0, 0.56, 0.24, 0.32);

  const strandSpecs = [
    { x: -0.25, z: 0.08, len: 0.53, w: 0.14, rx: -0.12, rz: -0.2, col: '#efe4ce', ph: 0.0 },
    { x: -0.09, z: 0.12, len: 0.55, w: 0.15, rx: -0.16, rz: -0.07, col: '#e5d7bc', ph: 1.1 },
    { x: 0.09, z: 0.12, len: 0.54, w: 0.15, rx: -0.15, rz: 0.07, col: '#f2e8d4', ph: 2.2 },
    { x: 0.25, z: 0.08, len: 0.52, w: 0.14, rx: -0.11, rz: 0.2, col: '#dfd0b3', ph: 3.3 },
    { x: -0.28, z: -0.03, len: 0.5, w: 0.13, rx: 0.04, rz: -0.26, col: '#d9c8aa', ph: 4.1 },
    { x: 0.28, z: -0.03, len: 0.51, w: 0.13, rx: 0.04, rz: 0.26, col: '#e7dac1', ph: 5.0 },
    { x: -0.16, z: -0.11, len: 0.53, w: 0.15, rx: 0.15, rz: -0.12, col: '#d3c2a4', ph: 1.7 },
    { x: 0.0, z: -0.12, len: 0.55, w: 0.16, rx: 0.17, rz: 0.0, col: '#e2d4b8', ph: 2.9 },
    { x: 0.16, z: -0.11, len: 0.52, w: 0.15, rx: 0.15, rz: 0.12, col: '#d6c5a7', ph: 4.6 },
  ];
  const strands = [];
  for (let i = 0; i < strandSpecs.length; i++) {
    const sp = strandSpecs[i];
    const pivot = k.group(root, sp.x, -1.84, sp.z);
    k.oval(pivot, sp.col, 0, -sp.len * 0.5, 0, sp.w, sp.len, sp.w * 0.92);
    strands.push({ pivot, rx: sp.rx, rz: sp.rz, ph: sp.ph });
  }

  const sudsSpecs = [
    { x: -0.14, y: -1.35, z: 0.14, w: 0.11, h: 0.095, d: 0.1, col: '#f7fcff', ph: 0.4, sway: 0.015 },
    { x: 0.1, y: -1.42, z: 0.15, w: 0.09, h: 0.08, d: 0.085, col: '#d8f4ff', ph: 1.8, sway: 0.015 },
    { x: -0.22, y: -1.84, z: 0.16, w: 0.13, h: 0.1, d: 0.11, col: '#f7fcff', ph: 3.1, sway: 0.032 },
    { x: 0.19, y: -1.86, z: 0.15, w: 0.12, h: 0.095, d: 0.1, col: '#d8f4ff', ph: 4.5, sway: 0.032 },
    { x: -0.02, y: -1.96, z: 0.17, w: 0.11, h: 0.09, d: 0.1, col: '#f7fcff', ph: 5.7, sway: 0.045 },
  ];
  const suds = [];
  for (let i = 0; i < sudsSpecs.length; i++) {
    const sp = sudsSpecs[i];
    const pivot = k.group(root, sp.x, sp.y, sp.z);
    k.oval(pivot, sp.col, 0, 0, 0, sp.w, sp.h, sp.d);
    suds.push({ pivot, x: sp.x, y: sp.y, z: sp.z, ph: sp.ph, sway: sp.sway });
  }

  const dropSpecs = [
    { x: -0.32, y: -2.1, z: 0.1, dx: -0.15, dy: 0.11, dz: 0.07, col: '#47c9ff', ph: 0.15, speed: 1.05 },
    { x: 0.31, y: -2.14, z: 0.11, dx: 0.16, dy: 0.1, dz: 0.06, col: '#7de0ff', ph: 0.52, speed: 0.95 },
    { x: 0.04, y: -2.3, z: 0.17, dx: 0.05, dy: 0.09, dz: 0.12, col: '#47c9ff', ph: 0.8, speed: 1.15 },
  ];
  const drops = [];
  for (let i = 0; i < dropSpecs.length; i++) {
    const sp = dropSpecs[i];
    const pivot = k.group(root, sp.x, sp.y, sp.z);
    k.oval(pivot, sp.col, 0, 0, 0, 0.068, 0.098, 0.068);
    drops.push({
      pivot,
      x: sp.x,
      y: sp.y,
      z: sp.z,
      dx: sp.dx,
      dy: sp.dy,
      dz: sp.dz,
      ph: sp.ph,
      speed: sp.speed,
    });
  }

  function pose(t, s) {
    const time = Number.isFinite(t) ? t : 0;
    const pullRaw = s && Number.isFinite(s.pull) ? s.pull : 0;
    const swingRaw = s && Number.isFinite(s.swing) ? s.swing : 0;
    const pull = pullRaw < 0 ? 0 : pullRaw > 1 ? 1 : pullRaw;
    const swing = swingRaw < -1 ? -1 : swingRaw > 1 ? 1 : swingRaw;

    const duckSquash = 1 + Math.sin(time * 7.2) * 0.03 + pull * 0.07;
    const duckWide = 1 / Math.sqrt(duckSquash);
    duckPivot.position.set(0, -1.3 + pull * 0.025, 0.125);
    duckPivot.rotation.set(
      -0.12 * pull + Math.sin(time * 3.8) * (0.06 + pull * 0.09),
      swing * 0.34 + Math.cos(time * 2.5) * 0.07,
      -swing * 0.24 + Math.sin(time * 5.1) * 0.055,
    );
    duckPivot.scale.set(duckWide, duckSquash, duckWide);

    mopCorePivot.rotation.set(pull * 0.06, 0, -swing * 0.14);
    mopCorePivot.scale.set(1 - pull * 0.07, 1 + pull * 0.08, 1 - pull * 0.07);

    const freq = 3.6 + pull * 3.2;
    const flutter = 0.045 + pull * 0.065 + Math.abs(swing) * 0.04;
    const relax = 1 - pull * 0.38;
    const strandW = 1 - pull * 0.05;
    const strandH = 1 + pull * 0.08;
    for (let i = 0; i < strands.length; i++) {
      const st = strands[i];
      const waveX = Math.sin(time * freq + st.ph) * flutter;
      const waveZ = Math.cos(time * (freq * 0.85) + st.ph * 1.3) * flutter;
      st.pivot.rotation.set(st.rx * relax + waveX, 0, st.rz * relax - swing * 0.42 + waveZ);
      st.pivot.scale.set(strandW, strandH, strandW);
    }

    const sudsRate = 4.2 + pull * 2.4;
    const sudsAmp = 0.08 + pull * 0.06;
    for (let i = 0; i < suds.length; i++) {
      const su = suds[i];
      const pulse = 1 + Math.sin(time * sudsRate + su.ph) * sudsAmp;
      su.pivot.position.set(su.x - swing * su.sway, su.y + Math.cos(time * 3.8 + su.ph) * 0.009, su.z);
      su.pivot.scale.setScalar(pulse);
    }

    const drive = 0.72 + pull * 0.55;
    for (let i = 0; i < drops.length; i++) {
      const dr = drops[i];
      const rawPhase = time * (dr.speed + pull * 0.55) + dr.ph;
      const u = ((rawPhase % 1) + 1) % 1;
      const arc = 4 * u * (1 - u);
      const dropScale = Math.sin(u * Math.PI);
      const sNorm = dropScale > 0.04 ? dropScale : 0.04;
      dr.pivot.position.set(
        dr.x + (dr.dx * drive - swing * 0.14) * u,
        dr.y + dr.dy * arc - 0.15 * u * u,
        dr.z + dr.dz * drive * u,
      );
      dr.pivot.rotation.set(0.24 * u, 0, -swing * 0.32 - dr.dx * 1.5);
      dr.pivot.scale.set(sNorm * (1 - 0.15 * u), sNorm * (1 + 0.25 * u), sNorm * (1 - 0.15 * u));
      dr.pivot.visible = dropScale > 0.05;
    }
  }

  pose(0, null);
  return { root, pose };
}
