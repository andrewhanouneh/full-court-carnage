export function van(k, parent) {
  const PI_HALF = Math.PI / 2;
  const EMPTY = {};
  const CRIMSON = '#c62432';
  const DARK_RED = '#8f1722';
  const CREAM = '#fff2d6';
  const WARM_CREAM = '#f5dfb8';
  const CHARCOAL = '#232730';
  const CHROME = '#dce4ec';
  const GLASS = '#4eb8de';
  const RUST = '#9b4a2b';
  const BRASS = '#f4b62e';
  const BUTTER = '#ffd84d';

  const root = k.group(parent);
  const chassis = k.group(root, 0, 0, 0);

  const wheelSpecs = [
    { x: -1.02, z: 1.28, s: -1, toe: -0.22, camber: 0.26 },
    { x: 1.02, z: 1.28, s: 1, toe: 0.14, camber: -0.18 },
    { x: -1.02, z: -1.24, s: -1, toe: 0.08, camber: 0.12 },
    { x: 1.02, z: -1.24, s: 1, toe: -0.16, camber: -0.24 },
  ];
  const wheels = [];
  for (let i = 0; i < wheelSpecs.length; i++) {
    const w = wheelSpecs[i];
    const mount = k.group(root, w.x, 0.42, w.z);
    const spinPivot = k.group(mount);
    const tire = k.tube(spinPivot, CHARCOAL, 0, 0, 0, 0.84, 0.34, 0.84);
    tire.rotation.z = PI_HALF;
    const hub = k.tube(spinPivot, WARM_CREAM, w.s * 0.03, 0, 0, 0.5, 0.32, 0.5);
    hub.rotation.z = PI_HALF;
    k.box(spinPivot, CRIMSON, w.s * 0.2, 0, 0, 0.04, 0.36, 0.1);
    wheels.push({ mount, spinPivot, x: w.x, z: w.z, toe: w.toe, camber: w.camber });
  }

  k.box(chassis, '#2a2e38', 0, 0.45, 0.02, 1.66, 0.18, 3.84);
  k.box(chassis, CRIMSON, 0, 0.72, 0.02, 1.98, 0.4, 3.96);
  k.box(chassis, CREAM, 0, 1.11, -0.72, 2.02, 0.34, 2.48);
  k.box(chassis, CRIMSON, 0, 1.62, -0.72, 1.96, 0.68, 2.44);
  k.box(chassis, CREAM, 0, 2.005, -0.7, 1.92, 0.11, 2.38);
  k.box(chassis, GLASS, 0, 1.66, 0.51, 1.62, 0.46, 0.06);
  k.box(chassis, '#2e3440', 0, 0.93, 1.18, 1.66, 0.06, 1.28);
  k.box(chassis, CREAM, 0, 0.96, 1.92, 1.92, 0.16, 0.2);
  k.box(chassis, CHROME, 0, 0.48, 2.11, 2.08, 0.16, 0.18);
  k.box(chassis, CHROME, 0, 0.48, -2.06, 2.06, 0.16, 0.18);
  k.box(chassis, '#2a3d52', 0.99, 1.56, -0.68, 0.06, 0.48, 1.44);
  k.box(chassis, '#ffe9b8', 1.1, 1.28, -0.68, 0.24, 0.07, 1.52);
  k.box(chassis, GLASS, -0.99, 1.58, -0.4, 0.06, 0.44, 1.08);

  const fenderSpecs = [
    [-1.06, 0.88, 1.28, 0.06, 0.05, true],
    [1.06, 0.87, 1.28, -0.04, -0.03, true],
    [-1.06, 0.88, -1.24, -0.03, 0.04, true],
    [1.06, 0.87, -1.24, 0.05, -0.06, false],
  ];
  for (let i = 0; i < fenderSpecs.length; i++) {
    const f = fenderSpecs[i];
    const arch = k.box(chassis, DARK_RED, f[0], f[1], f[2], 0.24, 0.18, 0.96);
    arch.rotation.set(f[3], 0, f[4]);
    if (f[5]) {
      const scuff = k.box(
        chassis,
        RUST,
        f[0] + (f[0] < 0 ? -0.12 : 0.12),
        f[1] - 0.02,
        f[2] + (i === 0 ? 0.22 : -0.18),
        0.04,
        0.1,
        0.28,
      );
      scuff.rotation.set(f[3], 0, f[4]);
    }
  }

  for (let side = -1; side <= 1; side += 2) {
    const bezel = k.ring(chassis, CHROME, side * 0.6, 0.93, 2.04, 0.17, 0.035);
    bezel.rotation.x = PI_HALF;
    k.oval(chassis, '#fff7c2', side * 0.6, 0.93, 2.03, 0.28, 0.28, 0.12);
    const brow = k.box(chassis, DARK_RED, side * 0.6, 1.09, 2.06, 0.34, 0.06, 0.12);
    brow.rotation.z = side * 0.18;
  }
  k.box(chassis, CHARCOAL, 0, 0.7, 2.01, 1.04, 0.2, 0.08);
  k.box(chassis, '#eef4f8', 0, 0.74, 2.05, 0.92, 0.06, 0.05);
  k.box(chassis, '#eef4f8', 0, 0.65, 2.05, 0.72, 0.05, 0.05);

  const hoodPivot = k.group(chassis, 0, 1.84, 0.46);
  k.box(hoodPivot, '#fff6e0', 0, 0, 0.74, 1.82, 0.1, 1.42);
  k.box(hoodPivot, CRIMSON, 0, -0.02, 0.74, 1.9, 0.09, 1.5);
  k.box(hoodPivot, '#d62839', 0, 0.058, 0.54, 0.8, 0.016, 0.08);
  k.box(hoodPivot, '#d62839', 0, 0.058, 1.1, 0.8, 0.016, 0.08);
  k.box(hoodPivot, '#d62839', -0.36, 0.058, 0.82, 0.08, 0.016, 0.48);
  k.box(hoodPivot, '#d62839', 0.36, 0.058, 0.82, 0.08, 0.016, 0.48);
  const hinge = k.tube(hoodPivot, '#3b4252', 0, -0.02, 0.02, 0.14, 1.58, 0.14);
  hinge.rotation.z = PI_HALF;

  const springPivot = k.group(chassis, 0, 0.94, 1.44);
  k.tube(springPivot, '#3c4352', 0, 0.245, 0, 0.16, 0.47, 0.16);
  for (let i = 0; i < 4; i++) {
    const coil = k.ring(springPivot, '#cfd8e3', 0, 0.06 + i * 0.125, 0, 0.28, 0.055);
    coil.rotation.x = i % 2 === 0 ? 0.07 : -0.07;
  }
  const chargeColors = ['#ffd43b', '#ff8c1a', '#ff3b1f'];
  const chargeRings = [];
  for (let i = 0; i < 3; i++) {
    const ring = k.ring(springPivot, chargeColors[i], 0, 0.12 + i * 0.125, 0, 0.35, 0.045);
    ring.visible = false;
    chargeRings.push(ring);
  }
  const chargeFlare = k.ring(springPivot, '#fff066', 0, 0.245, 0, 0.44, 0.04);
  chargeFlare.visible = false;

  const awningPivot = k.group(chassis, 0.98, 1.88, -0.68);
  for (let i = 0; i < 5; i++) {
    k.box(awningPivot, i % 2 === 0 ? CRIMSON : CREAM, 0.21, 0, -0.6 + i * 0.3, 0.42, 0.05, 0.28);
  }

  const topperPivot = k.group(chassis, 0, 2.06, -0.68);
  k.box(topperPivot, CREAM, 0, 0.21, 0, 1.0, 0.42, 0.84);
  for (let i = -1; i <= 1; i++) {
    k.box(topperPivot, CRIMSON, i * 0.32, 0.21, 0, 0.16, 0.38, 0.88);
  }
  for (let side = -1; side <= 1; side += 2) {
    k.box(topperPivot, CRIMSON, 0, 0.21, side * 0.22, 1.04, 0.36, 0.16);
  }
  k.oval(topperPivot, '#fff5c2', -0.22, 0.44, 0.04, 0.54, 0.3, 0.48);
  k.oval(topperPivot, BUTTER, 0.22, 0.43, -0.05, 0.5, 0.28, 0.46);
  const popKernels = [
    { x: -0.24, y: 0.53, z: -0.1, dx: -1, dz: -0.6, w: 0.36, h: 0.28, d: 0.34, c: '#fff8d4' },
    { x: 0.04, y: 0.56, z: 0.12, dx: 0.3, dz: 1, w: 0.34, h: 0.28, d: 0.32, c: BUTTER },
    { x: 0.26, y: 0.51, z: -0.06, dx: 1, dz: -0.4, w: 0.3, h: 0.24, d: 0.3, c: '#ffe375' },
  ];
  for (let i = 0; i < popKernels.length; i++) {
    const kp = popKernels[i];
    kp.pivot = k.group(topperPivot, kp.x, kp.y, kp.z);
    k.oval(kp.pivot, kp.c, 0, 0, 0, kp.w, kp.h, kp.d);
  }

  const hornPivot = k.group(chassis, -0.98, 1.92, 0.22);
  const hornBarrel = k.tube(hornPivot, BRASS, 0, 0, 0.14, 0.12, 0.36, 0.12);
  hornBarrel.rotation.x = PI_HALF;
  const hornBell = k.ring(hornPivot, '#ffd54f', 0, 0, 0.34, 0.14, 0.045);
  hornBell.rotation.x = PI_HALF;
  const hornPuff = k.ring(hornPivot, '#fff5cc', 0, 0, 0.46, 0.18, 0.035);
  hornPuff.rotation.x = PI_HALF;
  hornPuff.visible = false;

  const sparePivot = k.group(chassis, 0.24, 1.06, -2.08);
  const spareTire = k.tube(sparePivot, CHARCOAL, 0, 0, 0, 0.72, 0.24, 0.72);
  spareTire.rotation.x = PI_HALF;
  const spareHub = k.tube(sparePivot, WARM_CREAM, 0, 0, -0.02, 0.42, 0.24, 0.42);
  spareHub.rotation.x = PI_HALF;
  k.box(sparePivot, CRIMSON, 0, 0, -0.15, 0.22, 0.1, 0.04);

  return {
    root,
    pose(t, s) {
      const time = Number.isFinite(t) ? t : 0;
      const st = s || EMPTY;
      const drive = Math.max(-12, Math.min(12, Number(st.drive) || 0));
      const spin = Number.isFinite(st.spin) ? st.spin : 0;
      const wreck = Boolean(st.wreck);
      const wound = Math.max(0, Math.min(3, Math.round(Number(st.wound) || 0)));
      const kick = Math.max(0, Math.min(1, Number(st.kick) || 0));
      const spare = st.spare !== undefined ? Boolean(st.spare) : true;

      const speedNorm = Math.abs(drive) / 12;
      const rumble = speedNorm * Math.sin(time * (14 + speedNorm * 16)) * 0.028;
      const woundShake = wound > 0 && !wreck ? Math.sin(time * (26 + wound * 10)) * 0.008 * wound : 0;
      const squat = wound * (1 - kick) * 0.026 + kick * 0.065 + (wreck ? 0.08 : 0);
      chassis.position.set(woundShake, rumble - squat, -kick * 0.05);
      chassis.rotation.set(
        -drive * 0.0065 + kick * 0.065 + wound * (1 - kick) * 0.018 + (wreck ? 0.075 : 0),
        wreck ? 0.05 : 0,
        Math.sin(time * 8.5) * 0.018 * speedNorm + (wreck ? -0.17 : 0),
      );

      for (let i = 0; i < wheels.length; i++) {
        const w = wheels[i];
        w.spinPivot.rotation.set(spin, 0, 0);
        w.mount.position.set(w.x, wreck ? 0.42 - Math.abs(w.camber) * 0.06 : 0.42, w.z);
        w.mount.rotation.set(0, wreck ? w.toe : 0, wreck ? w.camber : 0);
      }

      const holdWound = wound * (1 - kick);
      const hoodWobble = holdWound > 0 ? Math.sin(time * (30 + wound * 12)) * 0.012 * holdWound : 0;
      const hoodAngle = 0.34 + holdWound * 0.072 - kick * 0.5 + hoodWobble + (wreck ? 0.12 : 0);
      hoodPivot.rotation.set(hoodAngle, 0, wreck ? -0.09 : 0);

      const py = 1.84 - 1.06 * Math.sin(hoodAngle) - 0.06 * Math.cos(hoodAngle);
      const pz = 0.46 + 1.06 * Math.cos(hoodAngle) - 0.06 * Math.sin(hoodAngle);
      const dy = Math.max(0.14, py - 0.94);
      const dz = pz - 1.44;
      const stretch = Math.hypot(dy, dz) / 0.49;
      const bulge = Math.max(0.8, Math.min(1.26, 1 + (1 - stretch) * 0.3));
      springPivot.rotation.set(Math.atan2(dz, dy), 0, 0);
      springPivot.scale.set(bulge, stretch, bulge);

      const pulse = 1 + Math.sin(time * (12 + wound * 6)) * 0.08;
      for (let i = 0; i < 3; i++) {
        const active = wound > i || kick > 0.25;
        chargeRings[i].visible = active;
        chargeRings[i].scale.setScalar(active ? pulse + kick * 0.18 : 1);
      }
      chargeFlare.visible = wound >= 3 || kick > 0.12;
      chargeFlare.scale.setScalar(1 + Math.sin(time * 24) * 0.1 + kick * 0.35);

      awningPivot.rotation.set(
        wreck ? 0.14 : 0,
        0,
        -0.4 + Math.sin(time * 10) * 0.03 * speedNorm + kick * 0.18 - (wreck ? 0.24 : 0),
      );

      topperPivot.rotation.set(
        drive * 0.008 - kick * 0.12 + (wreck ? 0.1 : 0),
        0,
        wreck ? -0.18 : Math.sin(time * 9) * 0.025 * speedNorm,
      );
      for (let i = 0; i < popKernels.length; i++) {
        const kp = popKernels[i];
        const ph = time * (5.5 + wound * 3.5 + speedNorm * 4) + i * 2.1;
        const simmer = Math.max(0, Math.sin(ph)) * (0.035 + wound * 0.035 + speedNorm * 0.03);
        kp.pivot.position.set(
          kp.x + Math.sin(ph * 1.3) * (0.02 + kick * 0.09 * kp.dx),
          kp.y + simmer + kick * (0.38 + i * 0.11),
          kp.z + Math.cos(ph * 1.1) * (0.02 + kick * 0.09 * kp.dz),
        );
        kp.pivot.rotation.set(kick * (1.4 + i * 0.6), ph * 0.6, kick * kp.dx * 1.1);
        kp.pivot.scale.setScalar(1 + kick * 0.18 + wound * 0.04);
      }

      hornPivot.rotation.set(
        -kick * 0.22 + Math.sin(time * 22) * 0.025 * wound + (wreck ? 0.34 : 0),
        wreck ? -0.25 : 0,
        Math.sin(time * 18) * 0.03 * speedNorm + (wreck ? 0.28 : 0),
      );
      hornPivot.scale.set(1 + kick * 0.24, 1 + kick * 0.24, 1 - kick * 0.1);
      hornPuff.visible = kick > 0.08;
      hornPuff.position.set(0, 0, 0.44 + kick * 0.28);
      hornPuff.scale.setScalar(0.75 + kick * 0.85);

      sparePivot.visible = spare;
      sparePivot.rotation.set(0, 0, Math.sin(time * 15) * 0.03 * speedNorm + (wreck ? 0.22 : 0));
    },
  };
}
