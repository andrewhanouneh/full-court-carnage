export function mascot(k, parent) {
  const root = k.group(parent);
  const teal = '#269b93';
  const mint = '#a8e3d6';
  const purple = '#6c2fb0';
  const lilac = '#c987ff';
  const red = '#e02f3d';
  const cream = '#f6e9cc';
  const patch = '#cc9c64';
  const stitch = '#1c2336';
  const pink = '#ee8d9b';
  const gold = '#ffd02b';

  const stiltPivot = k.group(root, 0, 0, 0);
  k.tube(stiltPivot, '#20283a', 0, 0.045, 0, 0.14, 0.09, 0.14);
  for (let i = 0; i < 5; i++) {
    const isRed = i % 2 === 0;
    const d = isRed ? 0.096 : 0.092;
    k.tube(stiltPivot, isRed ? red : cream, 0, 0.185 + i * 0.19, 0, d, 0.19, d);
  }
  k.box(stiltPivot, '#b06a32', 0, 1.07, 0.02, 0.22, 0.06, 0.28);
  k.ring(stiltPivot, '#4d2e1c', 0, 1.13, 0.02, 0.105, 0.024);
  k.oval(stiltPivot, teal, 0, 1.15, 0.06, 0.21, 0.14, 0.32);

  const legJoint = k.group(stiltPivot, 0, 1.15, 0);
  k.tube(legJoint, teal, 0.01, 0.19, 0, 0.13, 0.4, 0.13);

  const hips = k.group(legJoint, -0.07, 0.42, 0);
  k.tube(hips, purple, 0, 0.09, 0, 0.54, 0.22, 0.4);
  k.ring(hips, '#f5be36', 0, 0.18, 0, 0.24, 0.032);
  k.oval(hips, '#fbf4e4', 0, 0.04, -0.24, 0.22, 0.22, 0.2);

  const addBellShort = (host, x, y) => {
    k.tube(host, purple, x, y, 0, 0.25, 0.17, 0.25);
    k.tube(host, lilac, x, y - 0.13, 0, 0.31, 0.09, 0.31);
    k.tube(host, purple, x, y - 0.245, 0, 0.39, 0.14, 0.39);
  };
  addBellShort(hips, 0.08, -0.04);

  const leftLeg = k.group(hips, -0.15, -0.01, 0);
  addBellShort(leftLeg, 0, -0.03);
  k.tube(leftLeg, teal, 0, -0.43, 0, 0.13, 0.26, 0.13);
  k.oval(leftLeg, teal, 0, -0.57, 0.07, 0.2, 0.13, 0.3);

  const torso = k.group(hips, 0, 0.16, 0);
  k.oval(torso, teal, 0, 0.27, 0, 0.58, 0.58, 0.44);
  k.oval(torso, mint, 0, 0.23, 0.13, 0.35, 0.38, 0.22);
  const ribPatch = k.box(torso, patch, -0.23, 0.34, 0.13, 0.13, 0.12, 0.045);
  ribPatch.rotation.set(0.08, -0.68, 0.18);
  k.box(torso, stitch, 0.13, 0.31, 0.225, 0.08, 0.022, 0.022).rotation.set(0, 0.3, -0.42);
  k.box(torso, stitch, 0.14, 0.21, 0.23, 0.08, 0.022, 0.022).rotation.set(0, 0.3, 0.28);
  k.box(torso, stitch, -0.23, 0.35, 0.155, 0.08, 0.022, 0.022).rotation.set(0.1, -0.68, -0.5);
  k.ring(torso, '#e64754', 0, 0.54, 0, 0.2, 0.044);

  const makeArm = (side) => {
    const shoulder = k.group(torso, side * 0.3, 0.45, 0);
    k.tube(shoulder, teal, 0, -0.15, 0, 0.15, 0.36, 0.15);
    const elbow = k.group(shoulder, 0, -0.31, 0);
    k.tube(elbow, teal, 0, -0.14, 0, 0.14, 0.32, 0.14);
    k.oval(elbow, teal, 0, -0.35, 0, 0.23, 0.25, 0.16);
    k.oval(elbow, teal, side * 0.11, -0.31, 0.02, 0.11, 0.14, 0.11);
    k.oval(elbow, '#f4beb8', 0, -0.35, 0.072, 0.14, 0.15, 0.04);
    return { shoulder, elbow };
  };
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);

  const head = k.group(torso, 0, 0.56, 0);
  k.oval(head, teal, 0, 0.22, 0, 0.52, 0.48, 0.46);
  k.oval(head, mint, 0, 0.13, 0.19, 0.34, 0.22, 0.22);
  k.oval(head, '#ef5c73', 0, 0.19, 0.3, 0.12, 0.09, 0.09);
  k.box(head, '#fbf4e4', 0, 0.03, 0.285, 0.11, 0.09, 0.05);

  k.oval(head, '#f7be32', 0.13, 0.29, 0.21, 0.14, 0.14, 0.06);
  k.box(head, stitch, 0.13, 0.29, 0.242, 0.07, 0.018, 0.016).rotation.set(0, 0.2, 0.78);
  k.box(head, stitch, 0.13, 0.29, 0.242, 0.07, 0.018, 0.016).rotation.set(0, 0.2, -0.78);

  k.oval(head, '#f3f5e6', -0.13, 0.26, 0.21, 0.1, 0.1, 0.055);
  k.box(head, '#de384a', -0.13, 0.26, 0.24, 0.058, 0.018, 0.016).rotation.set(0, -0.2, 0.35);

  k.tube(head, teal, -0.16, 0.47, -0.01, 0.13, 0.15, 0.11).rotation.set(0, 0, 0.22);
  k.oval(head, patch, -0.18, 0.54, -0.01, 0.14, 0.07, 0.12).rotation.set(0, 0, 0.22);
  k.box(head, stitch, -0.18, 0.53, 0.05, 0.075, 0.02, 0.02).rotation.set(0, 0, 0.72);
  k.box(head, stitch, -0.18, 0.53, 0.05, 0.075, 0.02, 0.02).rotation.set(0, 0, -0.45);

  const earBase = k.group(head, 0.15, 0.42, 0);
  k.oval(earBase, teal, 0, 0.13, 0, 0.16, 0.28, 0.1);
  k.oval(earBase, pink, 0, 0.13, 0.036, 0.09, 0.2, 0.045);
  const earTip = k.group(earBase, 0, 0.24, 0);
  k.oval(earTip, teal, 0, 0.14, 0, 0.15, 0.32, 0.09);
  k.oval(earTip, pink, 0, 0.13, 0.034, 0.08, 0.22, 0.045);

  const crown = k.group(head, 0, 0.45, 0.01);
  crown.rotation.set(-0.06, 0, 0.08);
  k.ring(crown, '#ff9624', 0, 0.02, 0, 0.16, 0.034);
  k.tube(crown, gold, 0, 0.08, 0, 0.29, 0.11, 0.29);
  k.box(crown, gold, 0, 0.15, 0.125, 0.09, 0.09, 0.04).rotation.set(0, 0, 0.785);
  k.box(crown, gold, 0.125, 0.15, -0.02, 0.04, 0.09, 0.09).rotation.set(0.785, 0, 0);
  k.box(crown, gold, -0.125, 0.15, -0.02, 0.04, 0.09, 0.09).rotation.set(0.785, 0, 0);
  k.oval(crown, '#e8324a', 0, 0.085, 0.155, 0.07, 0.08, 0.05);
  crown.visible = false;

  return {
    root,
    pose(t, s) {
      const time = Number.isFinite(t) ? t : 0;
      const phase = s && typeof s.phase === 'string' ? s.phase : 'lost';
      const look = Math.max(-1, Math.min(1, s && Number.isFinite(s.look) ? s.look : 0));
      const f = Math.max(0, Math.min(1, s && Number.isFinite(s.fraction) ? s.fraction : 0));
      const smooth = f * f * (3 - 2 * f);
      const breath = Math.sin(time * 2.1);
      const sway = Math.sin(time * 1.4);
      const pi = Math.PI;

      crown.visible = Boolean(s && s.crown);

      let stX = 0.02,
        stZ = sway * 0.028;
      let ljX = 0.04,
        ljZ = -stZ * 0.4;
      let hpX = 0,
        hpY = 0,
        hpZ = 0;
      let llX = 0.12 + sway * 0.05,
        llZ = -0.12 - sway * 0.04;
      let trX = 0.2 + breath * 0.025,
        trY = look * 0.18,
        trZ = -look * 0.05;
      let hdX = 0.15 - breath * 0.02,
        hdY = look * 0.62,
        hdZ = -look * 0.08;
      let ebX = 0.22,
        ebY = look * 0.55,
        ebZ = -0.32 - look * 0.42;
      let etX = 0.56 + Math.sin(time * 2.3) * 0.05,
        etZ = -look * 0.18;
      let lsX = -0.22,
        lsY = 0,
        lsZ = 0.18 + breath * 0.03;
      let leX = -0.36,
        leY = -0.45,
        leZ = -0.06;
      let rsX = -0.22,
        rsY = 0,
        rsZ = -0.18 - breath * 0.03;
      let reX = -0.36,
        reY = 0.45,
        reZ = 0.06;

      if (phase === 'catch') {
        const reach = Math.sin(f * pi);
        const grab = smooth;
        stX = -0.04 * reach + 0.03 * grab;
        stZ = -look * 0.08 * reach;
        ljX = 0.06 * grab;
        llX = 0.22 * reach;
        llZ = -0.32 * reach - 0.12;
        trX = -0.14 * reach + 0.08 * grab;
        trY = look * 0.35 * (1 - grab * 0.4);
        hdX = -0.24 * reach;
        hdY = look * 0.55 * (1 - grab * 0.5);
        hdZ = -look * 0.12 * reach;
        ebX = -0.14 * reach + 0.18 * grab;
        ebY = look * 0.45;
        ebZ = -0.16 - look * 0.28 * reach;
        etX = 0.16 + 0.38 * grab;
        lsX = -2.15 * reach - 1.25 * grab;
        lsZ = 0.58 * reach + 0.12 * grab;
        leX = -0.45 - 0.85 * grab;
        leY = -0.6;
        rsX = -2.15 * reach - 1.25 * grab;
        rsZ = -0.58 * reach - 0.12 * grab;
        reX = -0.45 - 0.85 * grab;
        reY = 0.6;
      } else if (phase === 'lob') {
        const wind = Math.sin(Math.min(1, f * 2.5) * pi);
        const toss = Math.max(0, Math.min(1, (f - 0.22) / 0.52));
        const arc = toss * toss * (3 - 2 * toss);
        stX = 0.08 * wind - 0.06 * arc;
        stZ = 0.04 * Math.sin(f * pi);
        ljX = 0.14 * wind - 0.05 * arc;
        llX = -0.25 * arc + 0.2 * wind;
        llZ = -0.36 * arc - 0.1;
        trX = 0.28 * wind - 0.24 * arc;
        trY = 0;
        hdX = 0.14 * wind - 0.32 * arc;
        hdY = 0;
        hdZ = 0.12 * arc;
        ebX = 0.3 * wind - 0.36 * arc;
        ebY = 0;
        ebZ = -0.2 - 0.18 * arc;
        etX = 0.62 * wind + 0.15 * (1 - arc);
        lsX = -0.95 * wind - 2.88 * arc;
        lsZ = 0.22 + 0.32 * arc;
        leX = -0.95 * wind - 0.22 * arc;
        leY = pi * arc;
        rsX = -0.95 * wind - 2.88 * arc;
        rsZ = -0.22 - 0.32 * arc;
        reX = -0.95 * wind - 0.22 * arc;
        reY = pi * arc;
      } else if (phase === 'lift') {
        const heave = smooth;
        stX = 0.16 - 0.04 * heave;
        stZ = 0.04;
        ljX = 0.34 - 0.1 * heave;
        hpY = -0.12;
        llX = 0.72 - 0.15 * heave;
        llZ = -0.26;
        trX = 0.8 - 0.26 * heave;
        trY = -0.22;
        trZ = 0.06;
        hdX = -0.78 + 0.22 * heave;
        hdY = 0.24;
        hdZ = -0.08;
        ebX = 0.52 - 0.18 * heave;
        ebY = 0;
        ebZ = -0.28;
        etX = 0.66 - 0.2 * heave;
        lsX = 0.48;
        lsZ = 0.78;
        leX = -0.45;
        leY = -0.4;
        rsX = -1.16 - 0.58 * heave;
        rsY = 0.14;
        rsZ = -0.18;
        reX = -1.36 + 0.28 * heave;
        reY = 0;
        reZ = 0.08;
      } else if (phase === 'five') {
        const pulse = Math.sin(time * 4.6) * 0.05;
        stX = 0.04;
        stZ = -0.03 + pulse * 0.3;
        ljX = 0.04;
        llX = 0.14;
        llZ = -0.18;
        trX = 0.08;
        trY = 0.28;
        trZ = -0.05;
        hdX = -0.06;
        hdY = -0.22;
        hdZ = 0.1;
        ebX = -0.08;
        ebY = 0.15;
        ebZ = -0.2 + Math.sin(time * 5.8) * 0.08;
        etX = 0.22 + pulse;
        lsX = 0.18;
        lsZ = 0.44;
        leX = -0.95;
        leY = -0.5;
        leZ = -0.25;
        rsX = -1.75 - 0.12 * smooth + pulse;
        rsY = 0.12;
        rsZ = -0.46;
        reX = -1.18 + 0.08 * smooth;
        reY = pi;
        reZ = 0.08;
      } else if (phase === 'cheer') {
        const beat = Math.sin(time * 7.6);
        const rock = Math.cos(time * 3.8);
        stX = -0.03;
        stZ = rock * 0.095;
        ljX = 0.04 - Math.abs(beat) * 0.06;
        llX = -0.24;
        llZ = -0.34 - Math.abs(beat) * 0.22;
        trX = -0.1 + beat * 0.06;
        trY = rock * 0.16;
        trZ = -rock * 0.07;
        hdX = -0.15 + Math.abs(beat) * 0.08;
        hdY = -rock * 0.14;
        hdZ = -rock * 0.15;
        ebX = -0.15;
        ebY = 0;
        ebZ = -0.24 + rock * 0.24;
        etX = 0.3 + beat * 0.34;
        lsX = -2.75 + beat * 0.24;
        lsZ = 0.56 + rock * 0.08;
        leX = -0.32 - Math.abs(beat) * 0.22;
        leY = pi;
        rsX = -2.75 - beat * 0.24;
        rsZ = -0.56 + rock * 0.08;
        reX = -0.32 - Math.abs(beat) * 0.22;
        reY = pi;
      }

      stiltPivot.rotation.set(stX, 0, stZ);
      legJoint.rotation.set(ljX, 0, ljZ);
      hips.rotation.set(hpX, hpY, hpZ);
      leftLeg.rotation.set(llX, 0, llZ);
      torso.rotation.set(trX, trY, trZ);
      head.rotation.set(hdX, hdY, hdZ);
      earBase.rotation.set(ebX, ebY, ebZ);
      earTip.rotation.set(etX, 0, etZ);
      leftArm.shoulder.rotation.set(lsX, lsY, lsZ);
      leftArm.elbow.rotation.set(leX, leY, leZ);
      rightArm.shoulder.rotation.set(rsX, rsY, rsZ);
      rightArm.elbow.rotation.set(reX, reY, reZ);
    },
  };
}
