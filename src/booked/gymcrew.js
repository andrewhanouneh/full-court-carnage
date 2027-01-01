export function nightShift(k, parent, job) {
  const role = job === 'band' || job === 'cook' || job === 'guard' ? job : 'lou';
  const styles = {
    lou: {
      skin: '#efc09a',
      nose: '#e48d72',
      top: '#1d8f8c',
      sleeve: '#1d8f8c',
      forearm: '#1d8f8c',
      hand: '#efc09a',
      pants: '#17666b',
      belt: '#24344d',
      shoe: '#4f3528',
      toe: '#74523d',
      brow: '#ede7d8',
      cheek: '#e89d86',
      cheekSize: 0.048,
      browL: -0.16,
      browR: 0.16,
      mouthW: 0.065,
      mouthH: 0.024,
      mouthC: '#a84742',
    },
    band: {
      skin: '#d99d73',
      nose: '#c97e57',
      top: '#d62f44',
      sleeve: '#d62f44',
      forearm: '#d62f44',
      hand: '#f6f3ea',
      pants: '#1e366b',
      belt: '#f7c844',
      shoe: '#1d2433',
      toe: '#333e56',
      brow: '#3a261d',
      cheek: '#de836b',
      cheekSize: 0.068,
      browL: 0.18,
      browR: -0.18,
      mouthW: 0.088,
      mouthH: 0.036,
      mouthC: '#fff6e8',
    },
    cook: {
      skin: '#8d5536',
      nose: '#7a442a',
      top: '#4a8ce6',
      sleeve: '#4a8ce6',
      forearm: '#8d5536',
      hand: '#8d5536',
      pants: '#2b4770',
      belt: '#f7f9fc',
      shoe: '#2d3545',
      toe: '#455066',
      brow: '#2a1f1d',
      cheek: '#b56355',
      cheekSize: 0.056,
      browL: -0.2,
      browR: 0.2,
      mouthW: 0.102,
      mouthH: 0.044,
      mouthC: '#fffaf0',
    },
    guard: {
      skin: '#f5cab0',
      nose: '#e6947c',
      top: '#c8f028',
      sleeve: '#33415c',
      forearm: '#f5cab0',
      hand: '#f5cab0',
      pants: '#274b7a',
      belt: '#242b38',
      shoe: '#262b36',
      toe: '#8c6240',
      brow: '#c93a22',
      cheek: '#ef9c8c',
      cheekSize: 0.046,
      browL: 0.22,
      browR: 0.04,
      mouthW: 0.082,
      mouthH: 0.03,
      mouthC: '#fff7ee',
    },
  };
  const c = styles[role];
  const root = k.group(parent);
  const hips = k.group(root, 0, 0.88, 0);
  k.box(hips, c.pants, 0, -0.02, 0, 0.34, 0.16, 0.22);

  function makeLeg(side) {
    const hip = k.group(hips, side * 0.1, -0.06, 0);
    k.tube(hip, c.pants, 0, -0.19, 0, 0.13, 0.38, 0.13);
    const knee = k.group(hip, 0, -0.38, 0);
    k.oval(knee, c.pants, 0, 0, 0.005, 0.128, 0.12, 0.128);
    k.tube(knee, c.pants, 0, -0.185, 0, 0.11, 0.37, 0.11);
    const foot = k.group(knee, 0, -0.36, 0);
    k.box(foot, c.shoe, 0, -0.04, 0.045, 0.12, 0.08, 0.23);
    k.oval(foot, c.toe, 0, -0.036, 0.155, 0.114, 0.072, 0.095);
    return { hip, knee, foot };
  }
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  const torso = k.group(hips, 0, 0.06, 0);
  k.box(torso, c.top, 0, 0.24, 0, 0.4, 0.46, 0.25);
  k.box(torso, c.belt, 0, 0.02, 0, 0.41, 0.07, 0.26);
  k.tube(torso, c.skin, 0, 0.5, 0, 0.12, 0.12, 0.12);

  function makeArm(side) {
    const shoulder = k.group(torso, side * 0.25, 0.41, 0);
    k.oval(shoulder, c.sleeve, 0, 0, 0, 0.135, 0.135, 0.135);
    k.tube(shoulder, c.sleeve, 0, -0.135, 0, 0.105, 0.27, 0.105);
    const elbow = k.group(shoulder, 0, -0.27, 0);
    k.oval(elbow, c.forearm, 0, 0, 0, 0.096, 0.096, 0.096);
    k.tube(elbow, c.forearm, 0, -0.13, 0, 0.088, 0.26, 0.088);
    k.oval(elbow, c.hand, 0, -0.27, 0.01, 0.1, 0.108, 0.092);
    return { shoulder, elbow };
  }
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);

  const head = k.group(torso, 0, 0.55, 0);
  k.oval(head, c.skin, 0, 0.13, 0, 0.26, 0.28, 0.25);
  k.oval(head, c.nose, 0, 0.11, 0.145, 0.088, 0.076, 0.095);
  k.oval(head, c.skin, -0.134, 0.12, 0, 0.048, 0.07, 0.048);
  k.oval(head, c.skin, 0.134, 0.12, 0, 0.048, 0.07, 0.048);
  k.oval(head, '#fffaf2', -0.056, 0.165, 0.108, 0.056, 0.062, 0.036);
  k.oval(head, '#fffaf2', 0.056, 0.165, 0.108, 0.056, 0.062, 0.036);
  k.oval(head, '#182233', -0.053, 0.165, 0.124, 0.028, 0.032, 0.02);
  k.oval(head, '#182233', 0.053, 0.165, 0.124, 0.028, 0.032, 0.02);
  const browL = k.box(head, c.brow, 0.056, 0.208, 0.118, 0.064, 0.02, 0.024);
  const browR = k.box(head, c.brow, -0.056, 0.208, 0.118, 0.064, 0.02, 0.024);
  browL.rotation.set(0, 0, c.browL);
  browR.rotation.set(0, 0, c.browR);
  k.oval(head, c.cheek, -0.086, 0.092, 0.104, c.cheekSize, c.cheekSize * 0.85, 0.044);
  k.oval(head, c.cheek, 0.086, 0.092, 0.104, c.cheekSize, c.cheekSize * 0.85, 0.044);
  k.oval(head, c.mouthC, 0, 0.046, 0.112, c.mouthW, c.mouthH, 0.03);

  let keyPivot = null;
  let bellPivot = null;
  let plumePivot = null;
  let ladlePivot = null;
  let ponyPivot = null;

  if (role === 'lou') {
    k.box(torso, '#14585c', 0, 0.25, 0.128, 0.036, 0.4, 0.014);
    k.box(torso, '#2db5af', 0.1, 0.31, 0.13, 0.09, 0.09, 0.016);
    k.box(torso, '#f2c14e', 0, 0.02, 0.136, 0.08, 0.064, 0.02);
    keyPivot = k.group(hips, 0.185, 0.03, 0.02);
    const keyRing = k.ring(keyPivot, '#f2c14e', 0, -0.035, 0, 0.034, 0.008);
    keyRing.rotation.set(1.57, 1.57, 0);
    k.oval(head, '#2468c8', 0, 0.245, -0.01, 0.275, 0.15, 0.275);
    k.box(head, '#194994', 0, 0.215, 0.14, 0.23, 0.028, 0.15);
    k.oval(head, '#f2c14e', 0, 0.32, -0.01, 0.036, 0.024, 0.036);
    k.oval(head, '#ece7dc', -0.125, 0.18, -0.04, 0.072, 0.09, 0.12);
    k.oval(head, '#ece7dc', 0.125, 0.18, -0.04, 0.072, 0.09, 0.12);
    k.oval(head, '#ece7dc', 0, 0.155, -0.115, 0.2, 0.11, 0.08);
    const glL = k.ring(head, '#243044', 0.058, 0.165, 0.136, 0.042, 0.008);
    const glR = k.ring(head, '#243044', -0.058, 0.165, 0.136, 0.042, 0.008);
    glL.rotation.set(1.57, 0, 0);
    glR.rotation.set(1.57, 0, 0);
    k.box(head, '#243044', 0, 0.172, 0.138, 0.044, 0.012, 0.012);
    k.oval(head, '#f7f1de', 0, 0.062, 0.144, 0.13, 0.078, 0.066);
    const mL = k.oval(head, '#f7f1de', 0.095, 0.048, 0.132, 0.135, 0.076, 0.06);
    const mR = k.oval(head, '#f7f1de', -0.095, 0.048, 0.132, 0.135, 0.076, 0.06);
    mL.rotation.set(0, 0, -0.34);
    mR.rotation.set(0, 0, 0.34);
  } else if (role === 'band') {
    k.box(torso, '#f7c844', -0.22, 0.472, 0, 0.13, 0.038, 0.14);
    k.box(torso, '#f7c844', 0.22, 0.472, 0, 0.13, 0.038, 0.14);
    k.box(torso, '#f7c844', 0, 0.33, 0.13, 0.26, 0.034, 0.016);
    k.box(torso, '#f7c844', 0, 0.23, 0.13, 0.24, 0.034, 0.016);
    k.tube(head, '#1d2d57', 0, 0.33, 0, 0.25, 0.24, 0.25);
    k.tube(head, '#f7c844', 0, 0.23, 0, 0.262, 0.044, 0.262);
    k.box(head, '#141b28', 0, 0.21, 0.13, 0.23, 0.025, 0.12);
    k.oval(head, '#f7c844', 0, 0.33, 0.128, 0.07, 0.09, 0.03);
    plumePivot = k.group(head, 0, 0.45, 0.05);
    k.oval(plumePivot, '#fff3d6', 0, 0.08, 0.01, 0.088, 0.18, 0.088);
    k.oval(plumePivot, '#ff4d63', 0, 0.15, 0.02, 0.072, 0.11, 0.072);
    const wrap = k.ring(torso, '#f4bc33', 0, 0.27, 0, 0.28, 0.054);
    wrap.rotation.set(0.12, 0, 0.62);
    k.box(torso, '#ffe07d', 0.05, 0.27, 0.24, 0.1, 0.09, 0.06);
    const lead = k.tube(torso, '#e5a823', 0.03, 0.42, 0.2, 0.032, 0.21, 0.032);
    lead.rotation.set(-0.55, 0, 0.25);
    bellPivot = k.group(torso, 0.18, 0.46, -0.09);
    k.tube(bellPivot, '#f4bc33', 0, 0.14, 0, 0.11, 0.28, 0.11);
    k.tube(bellPivot, '#f9cc4c', 0, 0.29, 0.03, 0.2, 0.14, 0.2);
    const bellHead = k.group(bellPivot, 0, 0.35, 0.05);
    bellHead.rotation.set(0.42, 0, 0);
    k.tube(bellHead, '#ffd452', 0, 0.06, 0, 0.34, 0.12, 0.34);
    k.ring(bellHead, '#ffe885', 0, 0.12, 0, 0.185, 0.028);
    k.oval(bellHead, '#8c5310', 0, 0.095, 0, 0.24, 0.048, 0.24);
  } else if (role === 'cook') {
    k.box(torso, '#f7f9fc', 0, 0.22, 0.132, 0.28, 0.34, 0.02);
    k.box(hips, '#f7f9fc', 0, -0.06, 0.122, 0.34, 0.24, 0.024);
    k.box(torso, '#f26b5b', 0, 0.11, 0.145, 0.16, 0.1, 0.014);
    k.oval(torso, '#f7f9fc', 0, 0.03, -0.145, 0.14, 0.08, 0.07);
    k.tube(head, '#eef2f7', 0, 0.25, 0, 0.25, 0.12, 0.25);
    k.oval(head, '#ffffff', 0, 0.38, 0, 0.3, 0.22, 0.28);
    k.oval(head, '#f5f8fc', -0.09, 0.36, 0.03, 0.17, 0.17, 0.18);
    k.oval(head, '#f5f8fc', 0.09, 0.36, 0.03, 0.17, 0.17, 0.18);
    k.oval(head, '#2c2220', -0.12, 0.16, -0.04, 0.09, 0.12, 0.14);
    k.oval(head, '#2c2220', 0.12, 0.16, -0.04, 0.09, 0.12, 0.14);
    k.oval(head, '#2c2220', 0, 0.13, -0.13, 0.16, 0.14, 0.11);
    ladlePivot = k.group(rightArm.elbow, 0, -0.27, 0.02);
    k.tube(ladlePivot, '#d3dce6', 0, 0.25, 0, 0.034, 0.66, 0.034);
    k.tube(ladlePivot, '#f26b5b', 0, -0.03, 0, 0.046, 0.13, 0.046);
    k.oval(ladlePivot, '#e3ebf4', 0, 0.59, 0.065, 0.19, 0.14, 0.19);
    k.oval(ladlePivot, '#76889e', 0, 0.615, 0.065, 0.14, 0.075, 0.14);
  } else {
    k.box(torso, '#e8f1f8', 0, 0.16, 0, 0.415, 0.05, 0.265);
    k.box(torso, '#e8f1f8', 0, 0.3, 0, 0.415, 0.05, 0.265);
    k.box(torso, '#e8f1f8', -0.11, 0.34, 0, 0.05, 0.25, 0.268);
    k.box(torso, '#e8f1f8', 0.11, 0.34, 0, 0.05, 0.25, 0.268);
    k.box(torso, '#273244', 0, 0.24, 0.136, 0.032, 0.44, 0.012);
    k.oval(head, '#ff6d1f', 0, 0.245, 0, 0.285, 0.19, 0.295);
    k.box(head, '#ff853d', 0, 0.335, 0, 0.06, 0.05, 0.24);
    k.oval(head, '#e85a12', 0, 0.205, 0.03, 0.32, 0.035, 0.36);
    k.oval(head, '#d43f26', 0, 0.18, -0.07, 0.25, 0.15, 0.17);
    ponyPivot = k.group(head, 0, 0.17, -0.13);
    const band = k.ring(ponyPivot, '#243044', 0, 0, -0.01, 0.04, 0.012);
    band.rotation.set(1.57, 0, 0);
    k.oval(ponyPivot, '#d43f26', 0, -0.05, -0.07, 0.11, 0.14, 0.12);
    k.oval(ponyPivot, '#e55530', 0, -0.15, -0.1, 0.085, 0.15, 0.09);
  }

  function pose(t, s) {
    const time = Number.isFinite(t) ? t : 0;
    const phase = s && typeof s.phase === 'string' ? s.phase : 'wave';
    const frac = Math.max(0, Math.min(1, s && Number.isFinite(s.fraction) ? s.fraction : 0.5));
    let hx = 0,
      hy = 0.88,
      hz = 0,
      hrx = 0,
      hry = 0,
      hrz = 0;
    let tx = 0,
      ty = 0,
      tz = 0,
      nrx = 0,
      nry = 0,
      nrz = 0;
    let lhx = 0,
      lhz = 0.04,
      lkx = 0.06,
      lfx = -0.04,
      lfy = 0.1;
    let rhx = 0,
      rhz = -0.04,
      rkx = 0.06,
      rfx = -0.04,
      rfy = -0.1;
    let lax = 0,
      laz = 0.14,
      lex = -0.25,
      lez = 0;
    let rax = 0,
      raz = -0.14,
      rex = -0.25,
      rez = 0;
    let ladleX = 1.25,
      ladleZ = 0.12,
      energy = 1;

    if (phase === 'run') {
      const st = time * 11.5;
      const sa = Math.sin(st),
        ca = Math.cos(st);
      hy = 0.83 + Math.abs(ca) * 0.08;
      hry = -sa * 0.22;
      hrz = sa * 0.06;
      tx = 0.24;
      ty = sa * 0.3;
      nrx = -0.18;
      nry = -sa * 0.12;
      lhx = -sa * 0.78 - 0.08;
      lkx = Math.max(0.12, 0.58 + 0.6 * Math.cos(st + 0.35));
      lfx = -0.4 * sa;
      lfy = 0;
      rhx = sa * 0.78 - 0.08;
      rkx = Math.max(0.12, 0.58 - 0.6 * Math.cos(st + 0.35));
      rfx = 0.4 * sa;
      rfy = 0;
      lax = sa * 0.85 + 0.12;
      laz = 0.18;
      lex = -1.3 - Math.max(0, -sa) * 0.35;
      rax = -sa * 0.85 + 0.12;
      raz = -0.18;
      rex = -1.3 - Math.max(0, sa) * 0.35;
      ladleX = 1.1;
      ladleZ = 0.2;
      energy = 1.7;
    } else if (phase === 'grab') {
      const reach = 0.7 + 0.3 * Math.sin(frac * Math.PI);
      const wig = Math.sin(time * 9.0);
      hy = 0.87 + 0.065 * reach;
      tx = -0.1 * reach;
      ty = wig * 0.04;
      nrx = -0.44 - 0.12 * reach;
      nry = wig * 0.06;
      lhx = -0.18;
      lkx = 0.22 * (1 - reach * 0.5);
      lfx = 0.34 * reach;
      rhx = 0.2;
      rkx = 0.26 * (1 - reach * 0.4);
      rfx = 0.28 * reach;
      lax = -2.65 - 0.15 * reach + wig * 0.06;
      laz = 0.24 - 0.08 * reach;
      lex = -0.28 + wig * 0.08;
      rax = -2.65 - 0.15 * reach - wig * 0.06;
      raz = -0.24 + 0.08 * reach;
      rex = -0.28 - wig * 0.08;
      ladleX = 0.55;
      ladleZ = 0.15;
      energy = 1.3;
    } else if (phase === 'cheer') {
      const alt = Math.sin(time * 7.2);
      const hop = Math.abs(alt),
        sq = 1 - hop;
      hy = 0.8 + hop * 0.24;
      tx = -0.12 * hop + 0.08 * sq;
      tz = alt * 0.09;
      nrx = -0.22 * hop;
      nrz = -alt * 0.12;
      lhx = -0.18 * sq;
      lhz = 0.14 * hop;
      lkx = 0.42 * sq + 0.2 * hop;
      lfx = -0.18 * sq + 0.28 * hop;
      rhx = -0.18 * sq;
      rhz = -0.14 * hop;
      rkx = 0.42 * sq + 0.2 * hop;
      rfx = -0.18 * sq + 0.28 * hop;
      lax = -0.45 - 0.35 * hop;
      laz = 2.35 + 0.35 * hop;
      lex = -0.45 * sq;
      rax = -0.45 - 0.35 * hop;
      raz = -2.35 - 0.35 * hop;
      rex = -0.45 * sq;
      ladleX = 0.2;
      ladleZ = -0.25;
      energy = 1.9;
    } else if (phase === 'ring') {
      const cl = Math.sin(time * 13.0),
        cl2 = Math.cos(time * 13.0);
      hy = 0.855 + Math.abs(cl) * 0.03;
      hrz = cl * 0.05;
      tx = 0.08;
      ty = cl * 0.22;
      tz = -cl * 0.1;
      nrx = -0.12;
      nrz = cl * 0.14;
      lhx = -0.1;
      lhz = 0.12;
      lkx = 0.24;
      lfx = -0.12;
      rhx = -0.1;
      rhz = -0.12;
      rkx = 0.24;
      rfx = -0.12;
      lax = -0.55;
      laz = 0.55 + cl * 0.18;
      lex = -1.15;
      rax = role === 'cook' ? -1.45 + cl2 * 0.3 : -1.95 + cl2 * 0.25;
      raz = role === 'cook' ? -0.55 - cl * 0.72 : -0.45 - cl * 0.6;
      rex = role === 'cook' ? -0.75 - Math.abs(cl) * 0.2 : -0.55;
      rez = -cl * 0.45;
      ladleX = 1.15 + cl2 * 0.28;
      ladleZ = -cl * 0.58;
      energy = 1.8;
    } else {
      const sw = Math.sin(time * 2.5),
        wv = Math.sin(time * 7.5);
      hx = sw * 0.032;
      hy = 0.874 + Math.abs(sw) * 0.012;
      hrz = sw * 0.03;
      tx = -0.02;
      ty = 0.12 + sw * 0.08;
      tz = -0.07 + sw * 0.05;
      nrx = -0.05;
      nry = -0.08 + sw * 0.1;
      nrz = 0.1 * Math.sin(time * 3.1);
      lhx = -0.05;
      lkx = 0.1;
      rhx = 0.04;
      rkx = 0.08;
      if (role === 'cook') {
        lax = -0.45;
        laz = 2.25 + wv * 0.24;
        lex = -0.35;
        lez = 0.45 + Math.sin(time * 7.5 - 0.5) * 0.52;
        rax = -0.35;
        raz = -0.22;
        rex = -1.15;
        ladleX = 1.35;
        ladleZ = 0.1 + sw * 0.08;
      } else {
        lax = role === 'band' ? -0.52 : 0.14;
        laz = role === 'band' ? 0.24 : 0.52;
        lex = role === 'band' ? -1.25 : -1.12;
        lez = role === 'band' ? 0 : -0.52;
        rax = -0.45;
        raz = -2.25 + wv * 0.24;
        rex = -0.35;
        rez = -0.45 + Math.sin(time * 7.5 - 0.5) * 0.52;
      }
    }

    hips.position.set(hx, hy, hz);
    hips.rotation.set(hrx, hry, hrz);
    torso.rotation.set(tx, ty, tz);
    head.rotation.set(nrx, nry, nrz);
    leftLeg.hip.rotation.set(lhx, 0, lhz);
    leftLeg.knee.rotation.set(lkx, 0, 0);
    leftLeg.foot.rotation.set(lfx, lfy, 0);
    rightLeg.hip.rotation.set(rhx, 0, rhz);
    rightLeg.knee.rotation.set(rkx, 0, 0);
    rightLeg.foot.rotation.set(rfx, rfy, 0);
    leftArm.shoulder.rotation.set(lax, 0, laz);
    leftArm.elbow.rotation.set(lex, 0, lez);
    rightArm.shoulder.rotation.set(rax, 0, raz);
    rightArm.elbow.rotation.set(rex, 0, rez);
    if (bellPivot)
      bellPivot.rotation.set(
        Math.sin(time * 7.5) * 0.1 * energy,
        Math.cos(time * 3.75) * 0.06 * energy,
        Math.sin(time * 7.5 + 0.9) * 0.13 * energy,
      );
    if (plumePivot)
      plumePivot.rotation.set(
        -tx * 0.5 + Math.sin(time * 8.5) * 0.14 * energy,
        0,
        Math.cos(time * 8.5) * 0.12 * energy,
      );
    if (ladlePivot) ladlePivot.rotation.set(ladleX, 0, ladleZ);
    if (ponyPivot)
      ponyPivot.rotation.set(
        0.16 + Math.abs(Math.sin(time * 8.0)) * 0.18 * energy,
        0,
        Math.sin(time * 5.8) * 0.16 * energy,
      );
    if (keyPivot)
      keyPivot.rotation.set(Math.sin(time * 9.0) * 0.14 * energy, 0, Math.cos(time * 7.0) * 0.18 * energy);
  }

  return { root, head, pose };
}
