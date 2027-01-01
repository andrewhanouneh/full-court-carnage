export function polisher(k, parent) {
  const root = k.group(parent);
  const halfPi = Math.PI * 0.5;
  const brush = k.group(root, 0, 0, 0.08);
  k.tube(brush, '#d92638', 0, 0.105, 0, 1.54, 0.21, 1.54);
  k.ring(brush, '#9e1326', 0, 0.055, 0, 0.77, 0.05);
  for (let i = 0; i < 4; i++) {
    const ang = i * halfPi;
    const pad = k.box(
      brush,
      i % 2 ? '#ff6473' : '#faf4e6',
      Math.cos(ang) * 0.72,
      0.09,
      Math.sin(ang) * 0.72,
      0.2,
      0.14,
      0.2,
    );
    pad.rotation.y = ang;
  }

  const rearAxle = k.group(root, 0, 0.17, -0.62);
  k.tube(rearAxle, '#22304a', 0, 0, 0, 0.07, 0.84, 0.07).rotation.z = halfPi;
  for (const side of [-1, 1]) {
    k.tube(rearAxle, '#1d2944', side * 0.43, 0, 0, 0.34, 0.1, 0.34).rotation.z = halfPi;
    k.tube(rearAxle, '#faf4e6', side * 0.44, 0, 0, 0.16, 0.11, 0.16).rotation.z = halfPi;
    k.box(root, '#22304a', side * 0.33, 0.24, -0.58, 0.07, 0.18, 0.12);
  }

  const body = k.group(root, 0, 0.22, 0.04);
  k.tube(body, '#4fd1a5', 0, 0.08, 0.04, 1.48, 0.16, 1.48);
  k.ring(body, '#1f2b44', 0, 0.04, 0.04, 0.78, 0.045);
  k.box(body, '#faf4e6', 0, 0.27, -0.02, 1.02, 0.24, 1.0);
  k.oval(body, '#4fd1a5', 0, 0.44, -0.06, 0.82, 0.28, 0.84);
  k.box(body, '#e62e3d', 0, 0.27, 0.49, 0.14, 0.24, 0.025);
  for (const side of [-1, 1]) {
    k.box(body, '#e62e3d', side * 0.35, 0.4, -0.02, 0.08, 0.025, 1.02);
    k.box(body, '#e62e3d', side * 0.52, 0.27, -0.02, 0.025, 0.075, 1.02);
  }
  k.box(body, '#22304a', 0, 0.24, -0.52, 0.3, 0.16, 0.16);

  const eyes = k.group(body, 0, 0.4, 0.42);
  const pupils = k.group(eyes);
  for (const side of [-1, 1]) {
    k.oval(eyes, '#ffffff', side * 0.23, 0, 0, 0.25, 0.27, 0.18);
    k.oval(pupils, '#141d38', side * 0.23, 0, 0.08, 0.12, 0.15, 0.07);
    k.oval(pupils, '#ffffff', side * 0.19, 0.05, 0.11, 0.045, 0.045, 0.03);
  }
  const browL = k.box(eyes, '#1c2845', -0.23, 0.16, 0.04, 0.24, 0.05, 0.08);
  const browR = k.box(eyes, '#1c2845', 0.23, 0.16, 0.04, 0.24, 0.05, 0.08);

  const beacon = k.group(body, 0, 0.59, -0.06);
  k.tube(beacon, '#1f2b44', 0, 0.02, 0, 0.22, 0.07, 0.22);
  const beaconDome = k.oval(beacon, '#ffcc29', 0, 0.1, 0, 0.19, 0.17, 0.19);
  const beaconHalo = k.ring(beacon, '#fff08a', 0, 0.1, 0, 0.14, 0.022);

  const handle = k.group(body, 0, 0.24, -0.52);
  k.tube(handle, '#d8e3ec', 0, 0.58, 0, 0.095, 1.16, 0.095);
  k.tube(handle, '#4fd1a5', 0, 0.22, 0, 0.14, 0.26, 0.14);
  k.tube(handle, '#22304a', 0, 1.14, 0, 0.08, 0.9, 0.08).rotation.z = halfPi;
  k.tube(handle, '#e62e3d', -0.4, 1.14, 0, 0.115, 0.28, 0.115).rotation.z = halfPi;
  k.tube(handle, '#e62e3d', 0.4, 1.14, 0, 0.115, 0.28, 0.115).rotation.z = halfPi;
  k.box(handle, '#ffcc29', 0.34, 1.05, 0.06, 0.2, 0.04, 0.05);
  k.box(handle, '#22304a', 0.12, 0.64, 0.06, 0.22, 0.08, 0.08);
  k.tube(handle, '#8ce8ff', 0.15, 0.34, 0.09, 0.045, 0.42, 0.045);

  const bottle = k.group(handle, 0.24, 0.66, 0.12);
  k.oval(bottle, '#5ce1ff', 0, 0, 0, 0.3, 0.42, 0.3);
  k.tube(bottle, '#1ea8e8', 0, -0.05, 0, 0.31, 0.13, 0.31);
  k.tube(bottle, '#e8fbff', 0, 0.23, 0, 0.11, 0.08, 0.11);
  k.tube(bottle, '#e62e3d', 0, 0.29, 0, 0.13, 0.055, 0.13);

  const spray = k.group(root, 0, 0, 0.08);
  const droplets = [];
  for (let i = 0; i < 6; i++) {
    droplets.push(k.oval(spray, i % 2 ? '#7cf0ff' : '#ffe57f', 0, 0.12, 0, 0.13, 0.1, 0.13));
  }

  return {
    root,
    pose(t, s) {
      const st = s || {};
      const time = Number.isFinite(t) ? t : 0;
      const spin = Number.isFinite(st.spin) ? st.spin : 0;
      const speed = Math.max(0, Math.min(15, Number.isFinite(st.speed) ? st.speed : 0));
      const swap = Math.max(0, Math.min(1, Number.isFinite(st.swap) ? st.swap : 0));
      const active = Boolean(st.active);
      const spd = speed / 15;
      const bounce = Math.abs(Math.sin(time * (11 + spd * 6))) * (0.008 + spd * 0.028);
      const sway = Math.sin(time * (9 + spd * 7)) * (0.015 + spd * 0.06);
      const spring = -0.22 - Math.sin(swap * Math.PI) * 0.52 + Math.sin(swap * Math.PI * 2.5) * 0.18 * swap;
      const browTilt = 0.16 + spd * 0.18 + (active ? 0.08 : 0);

      brush.rotation.set(0, spin, 0);
      rearAxle.rotation.set(spin * 0.55, 0, 0);
      body.position.set(0, 0.22 + bounce + Math.sin(swap * Math.PI) * 0.04, 0.04);
      body.rotation.set(spd * 0.06 - Math.sin(swap * Math.PI) * 0.12, sway * 0.5, sway);
      handle.rotation.set(spring + Math.sin(time * 13) * 0.03 * spd, 0, -sway * 0.7);
      bottle.rotation.set(
        Math.cos(time * 10) * (0.03 + 0.08 * spd),
        0,
        Math.sin(time * 12) * (0.04 + 0.14 * spd) + Math.sin(swap * Math.PI * 3) * 0.22,
      );
      pupils.position.set(Math.sin(time * 3.5) * 0.035, Math.sin(swap * Math.PI) * 0.025, 0);
      browL.rotation.set(0, 0, -browTilt);
      browR.rotation.set(0, 0, browTilt);
      beaconHalo.visible = active || spd > 0.15;
      beaconHalo.scale.setScalar(active ? 1 + 0.28 * Math.sin(time * 16) : 0.88);
      beaconDome.scale.setScalar(active ? 1 + 0.08 * Math.sin(time * 16) : 1);
      spray.visible = active;

      for (let i = 0; i < droplets.length; i++) {
        const p = (((time * 2.5 + i / droplets.length) % 1) + 1) % 1;
        const ang = spin * 0.4 + i * ((Math.PI * 2) / droplets.length);
        const rad = 0.72 + p * 0.42;
        droplets[i].position.set(Math.cos(ang) * rad, 0.12 + Math.sin(p * Math.PI) * 0.36, Math.sin(ang) * rad);
        droplets[i].scale.setScalar(active ? Math.max(0.01, Math.sin(p * Math.PI) * 1.15) : 0.01);
      }
    },
  };
}

export function cart(k, parent) {
  const root = k.group(parent);
  const halfPi = Math.PI * 0.5;
  const tipPivot = k.group(root, 0, 0.13, 0.56);
  const frame = k.group(tipPivot, 0, -0.13, -0.56);
  const wheels = [];

  for (const sz of [1, -1]) {
    for (const sx of [-1, 1]) {
      const wheel = k.group(frame, sx * 0.72, 0.13, sz * 0.56);
      k.tube(wheel, '#1b2740', 0, 0, 0, 0.26, 0.1, 0.26).rotation.z = halfPi;
      k.tube(wheel, '#ffd12a', 0, 0, 0, 0.12, 0.115, 0.12).rotation.z = halfPi;
      wheels.push(wheel);
      k.box(frame, '#2a3a5c', sx * 0.72, 0.26, sz * 0.56, 0.11, 0.12, 0.11);
    }
  }

  for (const sx of [-1, 1]) {
    k.box(frame, '#1e7be0', sx * 0.8, 1.0, 0.655, 0.085, 1.44, 0.085);
    k.box(frame, '#1e7be0', sx * 0.8, 1.1, -0.655, 0.085, 1.64, 0.085);
    k.box(frame, '#1e7be0', sx * 0.8, 0.3, 0, 0.085, 0.085, 1.38);
    k.box(frame, '#1e7be0', sx * 0.8, 1.0, 0, 0.075, 0.075, 1.36);
    k.box(frame, '#1e7be0', sx * 0.8, 1.72, 0, 0.08, 0.08, 1.38);
  }
  for (const sz of [-1, 1]) {
    k.box(frame, '#1e7be0', 0, 0.3, sz * 0.655, 1.68, 0.085, 0.085);
    k.box(frame, '#1e7be0', 0, 1.72, sz * 0.655, 1.68, 0.08, 0.08);
    k.tube(frame, '#dce6f2', 0, 1.56, sz * 0.655, 0.045, 1.58, 0.045).rotation.z = halfPi;
    k.tube(frame, '#dce6f2', 0, 0.46, sz * 0.14, 0.055, 1.58, 0.055).rotation.z = halfPi;
    k.tube(frame, '#dce6f2', 0, 1.0, sz * 0.14, 0.055, 1.58, 0.055).rotation.z = halfPi;
    k.tube(frame, '#dce6f2', 0, 1.48, sz * 0.16, 0.055, 1.58, 0.055).rotation.z = halfPi;
  }
  k.tube(frame, '#ffd12a', 0, 1.91, -0.655, 0.08, 1.7, 0.08).rotation.z = halfPi;

  const layouts = [
    [-0.48, 0.63, 0, 0.52, -0.45, 0.15, 0.2, 0.3, '#fff5dc'],
    [0, 0.63, 0, 0.58, 0.08, 0.32, 0.6, -0.2, '#1d7ff2'],
    [0.48, 0.63, 0, 0.64, 0.48, 0.12, 1.1, 0.25, '#e62e3d'],
    [-0.48, 1.17, 0, 0.32, -0.62, 0.42, 0.4, -0.35, '#1d7ff2'],
    [0, 1.17, 0, 0.38, -0.05, 0.64, 0.9, 0.2, '#fff5dc'],
    [0.48, 1.17, 0, 0.44, 0.64, 0.36, 1.4, -0.25, '#e62e3d'],
    [-0.46, 1.66, -0.08, 0.14, -0.78, 0.72, 0.2, 0.3, '#e62e3d'],
    [0.02, 1.68, 0.12, 0.1, 0.12, 1.05, 0.8, -0.2, '#fff5dc'],
    [0.46, 1.66, -0.04, 0.2, 0.76, 0.68, 1.3, 0.28, '#1d7ff2'],
  ];
  const balls = [];
  for (let i = 0; i < layouts.length; i++) {
    const [x, y, z, t0, vx, vz, ry, rz, stripe] = layouts[i];
    const g = k.group(root, x, y, z);
    k.oval(g, i % 3 ? '#ff6a14' : '#ff8a1f', 0, 0, 0, 0.38, 0.38, 0.38);
    k.ring(g, stripe, 0, 0, 0, 0.196, 0.019).rotation.x = 0.22;
    k.ring(g, '#1c2742', 0, 0, 0, 0.194, 0.013).rotation.x = halfPi;
    balls.push({ g, x, y, z, t0, vx, vz, ry, rz });
  }

  return {
    root,
    pose(t, s) {
      const st = s || {};
      const time = Number.isFinite(t) ? t : 0;
      const load = Math.max(0, Math.min(1, Number.isFinite(st.load) ? st.load : 1));
      const tip = Math.max(0, Math.min(1, Number.isFinite(st.tip) ? st.tip : 0));
      const spin = Number.isFinite(st.spin) ? st.spin : 0;
      const speed = Math.max(0, Math.min(15, Number.isFinite(st.speed) ? st.speed : 0));
      const rattle = (1 - tip * 0.75) * (speed / 15);
      const tilt = tip * 1.02 + Math.sin(time * 13) * 0.025 * rattle;
      const roll = Math.sin(time * 10.5) * 0.03 * rattle;
      const lift = Math.abs(roll) * 0.74;
      const cp = Math.cos(tilt);
      const sp = Math.sin(tilt);

      tipPivot.position.set(0, 0.13 + lift, 0.56);
      tipPivot.rotation.set(tilt, Math.sin(time * 6.5) * 0.035 * rattle, roll);
      for (let i = 0; i < wheels.length; i++) {
        wheels[i].rotation.set(spin, 0, 0);
      }

      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        const amt = Math.max(0, Math.min(1, load * balls.length - i));
        b.g.visible = amt > 0.01;
        b.g.scale.setScalar(amt > 0.01 ? 0.3 + 0.7 * amt : 0.01);
        const py = b.y - 0.13;
        const pz = b.z - 0.56;
        let x = b.x + Math.sin(time * 16 + i * 1.9) * 0.018 * rattle;
        let y = 0.13 + lift + py * cp - pz * sp;
        let z = 0.56 + py * sp + pz * cp;
        const u = tip > b.t0 ? (tip - b.t0) / (1 - b.t0) : 0;
        if (u > 0) {
          x += b.vx * u;
          z += (0.9 + b.vz) * u;
          y = Math.max(0.19, y + 0.32 * u - 2.3 * u * u);
          if (y <= 0.191) y += Math.abs(Math.sin(u * Math.PI * 3)) * 0.16 * (1 - u);
        }
        b.g.position.set(x, y, z);
        b.g.rotation.set(tilt + u * 8.5, b.ry + u * b.vx * 2.5, b.rz + roll);
      }
    },
  };
}
