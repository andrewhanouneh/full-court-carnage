export function walker(k, parent, variant = 1) {
  const root = k.group(parent);
  const rig = k.group(root, 0, 0, 0);
  const idx = (((Math.floor(Number(variant) || 1) - 1) % 5) + 5) % 5;
  const variants = [
    {
      purple: '#5E2A9B',
      gold: '#F7C628',
      skin: '#7CE6A9',
      toe: '#FFE04A',
      chestW: 0.45,
      hipW: 0.37,
      shoeW: 0.16,
      headW: 0.3,
      headH: 0.28,
      headD: 0.28,
      jawW: 0.2,
      hairW: 0.22,
      hairH: 0.08,
      hairX: 0.02,
      padX: 0.23,
      padY: 0.44,
      padW: 0.16,
      padH: 0.08,
      side: 1,
      bigEye: 1,
    },
    {
      purple: '#4B1F82',
      gold: '#FFB71B',
      skin: '#6ADBA3',
      toe: '#FAF5E8',
      chestW: 0.54,
      hipW: 0.42,
      shoeW: 0.17,
      headW: 0.32,
      headH: 0.26,
      headD: 0.29,
      jawW: 0.24,
      hairW: 0.3,
      hairH: 0.07,
      hairX: -0.04,
      padX: -0.26,
      padY: 0.43,
      padW: 0.19,
      padH: 0.1,
      side: -1,
      bigEye: -1,
    },
    {
      purple: '#7232B5',
      gold: '#FFE042',
      skin: '#90EEB6',
      toe: '#FFB71B',
      chestW: 0.39,
      hipW: 0.33,
      shoeW: 0.19,
      headW: 0.27,
      headH: 0.3,
      headD: 0.26,
      jawW: 0.19,
      hairW: 0.11,
      hairH: 0.11,
      hairX: 0.03,
      padX: 0.19,
      padY: 0.36,
      padW: 0.12,
      padH: 0.13,
      side: 1,
      bigEye: 1,
    },
    {
      purple: '#3E2075',
      gold: '#EAB221',
      skin: '#63D496',
      toe: '#FFCE3A',
      chestW: 0.51,
      hipW: 0.45,
      shoeW: 0.18,
      headW: 0.33,
      headH: 0.27,
      headD: 0.3,
      jawW: 0.23,
      hairW: 0.25,
      hairH: 0.07,
      hairX: 0.05,
      padX: -0.23,
      padY: 0.45,
      padW: 0.18,
      padH: 0.09,
      side: -1,
      bigEye: 1,
    },
    {
      purple: '#7E35C4',
      gold: '#FFD026',
      skin: '#80F0B8',
      toe: '#FFF3D1',
      chestW: 0.47,
      hipW: 0.35,
      shoeW: 0.17,
      headW: 0.29,
      headH: 0.28,
      headD: 0.29,
      jawW: 0.2,
      hairW: 0.18,
      hairH: 0.1,
      hairX: -0.05,
      padX: 0.24,
      padY: 0.45,
      padW: 0.17,
      padH: 0.08,
      side: 1,
      bigEye: -1,
    },
  ];
  const cfg = variants[idx];
  const darkInk = '#191638';
  const cream = '#FAF6EA';

  const pelvis = k.group(rig, 0, 0.86, 0);
  k.box(pelvis, cfg.purple, 0, 0.03, 0, cfg.hipW, 0.24, 0.25);
  k.box(pelvis, cfg.gold, 0, 0.135, 0, cfg.hipW + 0.02, 0.055, 0.27);
  const flapL = k.box(pelvis, cfg.purple, cfg.hipW * 0.48, -0.07, 0.03, 0.09, 0.13, 0.14);
  flapL.rotation.set(0.12, 0, 0.26);
  const flapR = k.box(pelvis, cfg.gold, -cfg.hipW * 0.48, -0.06, -0.02, 0.08, 0.12, 0.15);
  flapR.rotation.set(-0.1, 0, -0.32);
  const hipPatch = k.box(pelvis, cfg.skin, cfg.side * cfg.hipW * 0.36, -0.02, 0.124, 0.1, 0.09, 0.024);
  hipPatch.rotation.set(0, 0, cfg.side * 0.18);

  const torso = k.group(pelvis, 0, 0.14, 0);
  k.box(torso, cfg.purple, 0, 0.23, 0, cfg.chestW, 0.46, 0.27);
  k.box(torso, cfg.gold, 0, 0.24, 0, cfg.chestW + 0.018, 0.1, 0.288);
  k.box(torso, cfg.gold, 0, 0.445, 0.01, cfg.chestW * 0.62, 0.065, 0.29);
  k.box(torso, cfg.skin, cfg.side * cfg.chestW * 0.24, 0.11, 0.132, 0.14, 0.13, 0.03);
  const stitchA = k.box(torso, cfg.gold, cfg.side * cfg.chestW * 0.21, 0.13, 0.152, 0.065, 0.018, 0.016);
  stitchA.rotation.set(0, 0, 0.38);
  const stitchB = k.box(torso, cfg.gold, cfg.side * cfg.chestW * 0.27, 0.08, 0.152, 0.065, 0.018, 0.016);
  stitchB.rotation.set(0, 0, -0.32);
  const rag = k.box(torso, cfg.purple, -cfg.side * (cfg.chestW * 0.5), 0.06, 0.04, 0.09, 0.15, 0.11);
  rag.rotation.set(0.15, 0, -cfg.side * 0.34);
  const pad = k.box(torso, cfg.gold, cfg.padX, cfg.padY, 0.01, cfg.padW, cfg.padH, 0.26);
  pad.rotation.set(0, 0, cfg.padX > 0 ? 0.24 : -0.24);

  const neck = k.group(torso, 0, 0.47, 0);
  k.tube(neck, cfg.skin, 0, 0.055, 0, 0.115, 0.13, 0.115);
  const plateGroup = k.group(neck, 0, 0.05, 0);
  k.tube(plateGroup, '#F7F8FC', 0, 0, 0, 0.54, 0.022, 0.54);
  k.ring(plateGroup, '#FFFFFF', 0, 0.014, 0, 0.262, 0.016);
  k.ring(plateGroup, '#1C5EDB', 0, 0.016, 0, 0.195, 0.011);
  plateGroup.visible = false;

  const head = k.group(neck, 0, 0.11, 0.01);
  k.oval(head, cfg.skin, 0, 0.15, 0, cfg.headW, cfg.headH, cfg.headD);
  const hair = k.box(
    head,
    '#2A174D',
    cfg.hairX,
    0.15 + cfg.headH * 0.45 + cfg.hairH * 0.28,
    -0.01,
    cfg.hairW,
    cfg.hairH,
    0.22,
  );
  hair.rotation.set(-0.08, 0, cfg.hairX * 2.2);
  k.oval(head, cfg.skin, -cfg.side * cfg.headW * 0.49, 0.14, 0, 0.075, 0.105, 0.06);
  const band = k.ring(head, cfg.gold, 0, 0.215, 0, cfg.headW * 0.5, 0.022);
  band.rotation.set(0.06, 0, cfg.side * 0.14);
  band.scale.set(1, 1, cfg.headD / cfg.headW);
  const bandTail = k.group(head, cfg.side * cfg.headW * 0.48, 0.22, -0.01);
  k.box(bandTail, cfg.gold, cfg.side * 0.085, 0.015, 0, 0.17, 0.038, 0.022);

  const eyeZ = cfg.headD * 0.46;
  const eyeSizeL = cfg.bigEye > 0 ? 0.108 : 0.074;
  const eyeSizeR = cfg.bigEye > 0 ? 0.074 : 0.108;
  k.oval(head, '#FFFFFF', 0.072, 0.165, eyeZ, eyeSizeL, eyeSizeL, 0.068);
  k.oval(head, darkInk, 0.064, 0.174, eyeZ + 0.034, eyeSizeL * 0.42, eyeSizeL * 0.42, 0.028);
  k.oval(head, '#FFFFFF', -0.072, 0.148, eyeZ, eyeSizeR, eyeSizeR, 0.068);
  k.oval(head, darkInk, -0.081, 0.139, eyeZ + 0.034, eyeSizeR * 0.44, eyeSizeR * 0.44, 0.028);
  const brow = k.box(head, '#2A174D', cfg.bigEye * 0.072, 0.226, eyeZ + 0.018, 0.115, 0.026, 0.036);
  brow.rotation.set(0, 0, -cfg.bigEye * 0.28);
  const faceStitch = k.box(head, cfg.gold, -cfg.side * 0.095, 0.09, eyeZ - 0.015, 0.062, 0.016, 0.02);
  faceStitch.rotation.set(0, -cfg.side * 0.45, 0.42);
  k.box(head, darkInk, 0, 0.048, cfg.headD * 0.41, 0.15, 0.068, 0.048);
  const toothL = k.box(head, '#FFF9E4', 0.028, 0.045, cfg.headD * 0.49, 0.042, 0.062, 0.032);
  toothL.rotation.set(-0.14, 0, 0.1);
  const toothR = k.box(head, '#FFF9E4', -0.025, 0.048, cfg.headD * 0.49, 0.038, 0.05, 0.032);
  toothR.rotation.set(-0.1, 0, -0.14);

  const jaw = k.group(head, 0, 0.036, 0.02);
  k.box(jaw, cfg.skin, 0, -0.028, cfg.headD * 0.29, cfg.jawW, 0.074, cfg.headD * 0.6);

  function buildArm(sideSign, hasShoulderSleeve) {
    const arm = k.group(torso, sideSign * (cfg.chestW * 0.5 + 0.065), 0.4, 0);
    k.tube(arm, cfg.skin, 0, -0.155, 0, 0.104, 0.33, 0.104);
    const forearm = k.group(arm, 0, -0.3, 0);
    k.tube(forearm, cfg.skin, 0, -0.145, 0, 0.092, 0.31, 0.092);
    if (hasShoulderSleeve) {
      const cuff = k.box(arm, cfg.purple, 0, -0.05, 0, 0.135, 0.11, 0.135);
      cuff.rotation.set(0, 0, sideSign * 0.18);
    } else {
      k.box(forearm, cfg.gold, 0, -0.23, 0, 0.115, 0.075, 0.115);
    }
    const hand = k.group(forearm, 0, -0.29, 0);
    k.oval(hand, cfg.skin, 0, -0.055, 0.01, 0.125, 0.15, 0.1);
    k.box(hand, cfg.skin, -sideSign * 0.055, -0.03, 0.048, 0.044, 0.072, 0.052);
    return { arm, forearm, hand };
  }

  function buildLeg(sideSign) {
    const leg = k.group(pelvis, sideSign * (cfg.hipW * 0.34), -0.02, 0);
    k.tube(leg, cfg.skin, 0, -0.17, 0, 0.118, 0.36, 0.118);
    const shin = k.group(leg, 0, -0.34, 0);
    k.tube(shin, cfg.skin, 0, -0.17, 0, 0.102, 0.36, 0.102);
    k.box(shin, cfg.purple, 0, -0.415, 0.03, cfg.shoeW, 0.13, 0.24);
    k.box(shin, cream, 0, -0.48, 0.06, cfg.shoeW + 0.02, 0.04, 0.34);
    k.oval(shin, cfg.toe, 0, -0.415, 0.18, cfg.shoeW + 0.05, 0.15, 0.22);
    return { leg, shin };
  }

  const leftA = buildArm(1, cfg.side > 0);
  const rightA = buildArm(-1, cfg.side < 0);
  const leftL = buildLeg(1);
  const rightL = buildLeg(-1);

  return {
    root,
    pose(t, s) {
      const time = Number.isFinite(t) ? t : 0;
      const st = s || {};
      const phase = typeof st.phase === 'string' ? st.phase : 'idle';
      const frac = Math.max(0, Math.min(1, Number.isFinite(st.fraction) ? st.fraction : 0));
      const speed = Math.max(0, Math.min(9, Number.isFinite(st.speed) ? st.speed : 0));
      const stride = Number.isFinite(st.stride) ? st.stride : time * (2.6 + speed * 0.85);
      const sp = Math.max(0.25, speed / 9);
      const showHands = st.hands !== false;
      const showPlate = Boolean(st.plate);
      const sinS = Math.sin(stride);
      const cosS = Math.cos(stride);

      let rigY = 0,
        rigX = 0,
        rigZ = 0;
      let pelY = 0.85,
        pelX = 0,
        pelYRot = 0,
        pelZ = 0;
      let torX = 0.12,
        torY = 0,
        torZ = cfg.side * 0.06;
      let neckX = 0.08,
        headX = -0.06,
        headY = 0,
        headZ = -cfg.side * 0.11;
      let jawX = 0.16 + Math.sin(time * 3.1) * 0.06,
        jawZ = Math.sin(time * 2.2) * 0.08;
      let lArmX = -0.34,
        lArmZ = 0.18,
        lForeX = -0.45;
      let rArmX = -0.22,
        rArmZ = -0.16,
        rForeX = -0.62;
      let lLegX = -0.14,
        lLegZ = 0.05,
        lShinX = 0.28;
      let rLegX = -0.1,
        rLegZ = -0.05,
        rShinX = 0.22;
      let tailZ = 0.15 + Math.sin(time * 4.5) * 0.12;

      if (phase === 'idle') {
        const b = Math.sin(time * 2.6);
        pelY = 0.845 + b * 0.016;
        torZ = cfg.side * 0.07 + Math.sin(time * 1.4) * 0.05;
        headY = Math.sin(time * 1.2) * 0.14;
        lArmX = -0.38 + b * 0.08;
        rArmX = -0.18 - b * 0.07;
      } else if (phase === 'stagger') {
        const limp = Math.max(0, sinS);
        pelY = 0.79 + Math.abs(sinS) * 0.05;
        pelZ = sinS * 0.16;
        torX = 0.28 + cosS * 0.08;
        torZ = -sinS * 0.24;
        headZ = sinS * 0.28 + cfg.side * 0.14;
        jawX = 0.36 + Math.abs(sinS) * 0.22;
        lArmX = -1.18 + cosS * 0.24;
        rArmX = -0.92 - cosS * 0.28;
        lArmZ = 0.22;
        rArmZ = -0.28;
        lForeX = -0.32;
        rForeX = -0.58;
        lLegX = -sinS * 0.56 - 0.12;
        lShinX = 0.28 + limp * 0.55;
        rLegX = sinS * 0.42 - 0.08;
        rShinX = 0.22 + Math.max(0, -sinS) * 0.42;
        tailZ = 0.25 + cosS * 0.36;
      } else if (phase === 'run') {
        pelY = 0.83 + Math.abs(sinS) * 0.08 * sp;
        pelYRot = sinS * 0.18 * sp;
        torX = 0.22 + 0.15 * sp;
        torY = -sinS * 0.34 * sp;
        torZ = -sinS * 0.09 * sp;
        headX = -0.18;
        headZ = sinS * 0.08;
        jawX = 0.26 + Math.abs(sinS) * 0.2;
        lArmX = sinS * 0.92 * sp - 0.18;
        rArmX = -sinS * 0.92 * sp - 0.18;
        lArmZ = 0.2;
        rArmZ = -0.2;
        lForeX = -1.18 - Math.max(0, -sinS) * 0.35;
        rForeX = -1.18 - Math.max(0, sinS) * 0.35;
        lLegX = -sinS * 0.84 * sp;
        lShinX = Math.max(0.14, cosS * 0.95 * sp + 0.32);
        rLegX = sinS * 0.84 * sp;
        rShinX = Math.max(0.14, -cosS * 0.95 * sp + 0.32);
        tailZ = 0.35 + cosS * 0.42;
      } else if (phase === 'guard') {
        const pulse = Math.sin(time * 8.5);
        pelY = 0.72 + pulse * 0.024;
        torX = 0.34;
        torZ = pulse * 0.06;
        headX = -0.26;
        headZ = -pulse * 0.08;
        jawX = 0.28 + Math.abs(pulse) * 0.16;
        lArmX = -0.82 + pulse * 0.14;
        lArmZ = 0.95 + pulse * 0.18;
        lForeX = -0.52;
        rArmX = -0.92 - pulse * 0.14;
        rArmZ = -0.95 - pulse * 0.18;
        rForeX = -0.52;
        lLegX = -0.62;
        lLegZ = 0.24;
        lShinX = 1.12;
        rLegX = -0.62;
        rLegZ = -0.24;
        rShinX = 1.12;
        tailZ = 0.28 + pulse * 0.24;
      } else if (phase === 'throw') {
        const wind = Math.min(1, frac / 0.38);
        const rel = frac > 0.38 ? Math.min(1, (frac - 0.38) / 0.34) : 0;
        const arc = Math.sin(Math.min(1, Math.max(0, (frac - 0.32) / 0.56)) * Math.PI);
        rigY = arc * 0.18;
        pelY = 0.85 - wind * 0.12 * (1 - rel);
        torX = 0.18 * wind - 0.28 * rel;
        torY = -0.22 * wind + 0.3 * rel;
        headX = -0.14 - 0.12 * rel;
        jawX = 0.16 + 0.44 * rel;
        rArmX = -1.55 * wind - 1.1 * rel;
        rArmZ = -0.18;
        rForeX = -1.35 * wind + 1.15 * rel;
        lArmX = -1.35 * wind - 0.35 * rel;
        lArmZ = 0.24;
        lForeX = -0.85;
        lLegX = -0.42 * wind * (1 - rel) - 0.1;
        lShinX = 0.82 * wind * (1 - rel) + 0.18;
        rLegX = -0.36 * wind * (1 - rel) + 0.08 * arc;
        rShinX = 0.72 * wind * (1 - rel) + 0.24 * arc;
        tailZ = 0.2 + rel * 0.48;
      } else if (phase === 'catch') {
        const reach = frac < 0.48 ? frac / 0.48 : 1 - (frac - 0.48) / 0.52;
        const tuck = frac >= 0.48 ? (frac - 0.48) / 0.52 : 0;
        pelY = 0.84 - tuck * 0.11 + reach * 0.04;
        torX = 0.24 * reach - 0.08 * tuck;
        headX = -0.16 * reach;
        jawX = 0.56 * reach + 0.16 * tuck;
        lArmX = -1.62 * reach - 0.92 * tuck;
        lArmZ = 0.28 * reach + 0.1 * tuck;
        lForeX = -0.38 * reach - 1.38 * tuck;
        rArmX = -1.62 * reach - 0.92 * tuck;
        rArmZ = -0.28 * reach - 0.1 * tuck;
        rForeX = -0.38 * reach - 1.38 * tuck;
        lLegX = -0.38 * tuck - 0.16;
        lShinX = 0.72 * tuck + 0.3;
        rLegX = -0.38 * tuck - 0.12;
        rShinX = 0.72 * tuck + 0.26;
        tailZ = 0.22 + reach * 0.36;
      } else if (phase === 'swat') {
        const coil = frac < 0.26 ? frac / 0.26 : 0;
        const air = frac >= 0.24 && frac <= 0.78 ? Math.sin(((frac - 0.24) / 0.54) * Math.PI) : 0;
        const slash = frac >= 0.32 ? Math.min(1, (frac - 0.32) / 0.32) : 0;
        rigY = air * 0.42;
        pelY = 0.84 - coil * 0.18;
        torX = 0.28 * coil - 0.14 * air;
        torY = -0.28 * air + 0.58 * slash;
        headX = -0.22 * air;
        jawX = 0.24 + 0.46 * air;
        rArmX = -2.95 * air + 1.15 * slash - 0.35 * coil;
        rArmZ = -0.42 * air + 0.58 * slash;
        rForeX = -0.22;
        lArmX = -0.65 * air - 0.25;
        lArmZ = 0.85 * air + 0.2;
        lForeX = -0.58;
        lLegX = -0.66 * coil - 0.32 * air;
        lShinX = 1.24 * coil + 0.76 * air;
        rLegX = -0.66 * coil + 0.18 * air;
        rShinX = 1.24 * coil + 0.52 * air;
        tailZ = 0.3 + air * 0.55;
      } else if (phase === 'cheer') {
        const hop = Math.abs(Math.sin(time * 7.2));
        const pump = Math.sin(time * 14.4);
        rigY = hop * 0.15;
        pelY = 0.85;
        torX = -0.14;
        torZ = pump * 0.08;
        headX = -0.16;
        headZ = -pump * 0.12;
        jawX = 0.38 + Math.abs(pump) * 0.24;
        lArmX = -2.55 + pump * 0.22;
        lArmZ = 0.44 + pump * 0.18;
        lForeX = -0.34;
        rArmX = -2.62 - pump * 0.22;
        rArmZ = -0.44 - pump * 0.18;
        rForeX = -0.34;
        lLegX = -0.18 * hop;
        lShinX = 0.34 * hop + 0.12;
        rLegX = -0.18 * hop;
        rShinX = 0.34 * hop + 0.12;
        tailZ = 0.3 + pump * 0.32;
      } else if (phase === 'slide') {
        const env = Math.sin(frac * Math.PI);
        rigX = -0.36 * env;
        pelY = 0.85 - 0.41 * env;
        pelX = -0.16 * env;
        torX = -0.18 * env;
        torY = 0.22 * env;
        headX = 0.36 * env;
        jawX = 0.52 * env + 0.12;
        lArmX = -1.48 * env - 0.24;
        lArmZ = 0.24;
        lForeX = -0.26;
        rArmX = 0.48 * env - 0.18;
        rArmZ = -0.68 * env - 0.16;
        rForeX = -0.42;
        lLegX = -1.04 * env - 0.12;
        lShinX = 2.02 * env + 0.2;
        rLegX = -0.92 * env - 0.1;
        rShinX = 1.94 * env + 0.2;
        tailZ = 0.15 + 0.72 * env;
      }

      rig.position.set(0, rigY, 0);
      rig.rotation.set(rigX, 0, rigZ);
      pelvis.position.set(0, pelY, 0);
      pelvis.rotation.set(pelX, pelYRot, pelZ);
      torso.rotation.set(torX, torY, torZ);
      neck.rotation.set(neckX, 0, 0);
      head.rotation.set(headX, headY, headZ);
      jaw.rotation.set(jawX, 0, jawZ);
      bandTail.rotation.set(0, 0, cfg.side * tailZ);

      leftA.arm.rotation.set(lArmX, 0, lArmZ);
      leftA.forearm.rotation.set(lForeX, 0, 0);
      leftA.hand.visible = showHands;
      rightA.arm.rotation.set(rArmX, 0, rArmZ);
      rightA.forearm.rotation.set(rForeX, 0, 0);
      rightA.hand.visible = showHands;

      leftL.leg.rotation.set(lLegX, 0, lLegZ);
      leftL.shin.rotation.set(lShinX, 0, 0);
      rightL.leg.rotation.set(rLegX, 0, rLegZ);
      rightL.shin.rotation.set(rShinX, 0, 0);

      plateGroup.visible = showPlate;
      plateGroup.rotation.set(0.22 + Math.sin(time * 4) * 0.04, 0, cfg.side * 0.13);
    },
  };
}
