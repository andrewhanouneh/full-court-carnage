export function starter(k, parent, team, variant) {
  const away = (team | 0) === 1;
  const v = (((variant | 0) % 8) + 8) % 8;
  const skins = ['#5d3622', '#8c5535', '#b9774d', '#d99b6c', '#c89670', '#ebb796', '#f4cbb0', '#704028'];
  const hairs = ['#1a1822', '#3a2216', '#f2b729', '#251a2e', '#992d1e', '#171b26', '#61341b', '#d96926'];
  const skin = skins[v];
  const hair = hairs[v];
  const jersey = away ? '#e84330' : '#12a8a4';
  const trim = away ? '#ffd22b' : '#f7fafc';
  const shorts = away ? '#a82319' : '#0b6f78';
  const dark = '#1a1f2e';
  const white = '#f8fafc';

  const root = k.group(parent);
  const rig = k.group(root, 0, 0, 0);
  const pelvis = k.group(rig, 0, 0.88, 0);
  k.box(pelvis, shorts, 0, 0.02, 0, 0.48, 0.18, 0.3);

  const torso = k.group(pelvis, 0, 0.08, 0);
  k.box(torso, jersey, 0, 0.26, 0, 0.5, 0.52, 0.3);
  k.box(torso, trim, 0, 0.31, 0, 0.52, 0.11, 0.32);
  k.ring(torso, trim, 0, 0.525, 0, 0.125, 0.026);
  k.tube(torso, skin, 0, 0.555, 0, 0.15, 0.1, 0.15);

  const head = k.group(torso, 0, 0.57, 0.01);
  k.oval(head, skin, 0, 0.19, 0, 0.4, 0.38, 0.36);
  k.oval(head, skin, -0.2, 0.19, 0.0, 0.07, 0.1, 0.07);
  k.oval(head, skin, 0.2, 0.19, 0.0, 0.07, 0.1, 0.07);
  k.oval(head, skin, 0, 0.165, 0.188, 0.06, 0.048, 0.055);
  k.oval(head, white, -0.085, 0.21, 0.168, 0.095, 0.105, 0.042);
  k.oval(head, white, 0.085, 0.21, 0.168, 0.095, 0.105, 0.042);
  k.oval(head, dark, -0.082, 0.205, 0.184, 0.052, 0.064, 0.028);
  k.oval(head, dark, 0.082, 0.205, 0.184, 0.052, 0.064, 0.028);
  const browR = k.box(head, hair, -0.085, 0.285, 0.172, 0.095, 0.026, 0.032);
  const browL = k.box(head, hair, 0.085, 0.285, 0.172, 0.095, 0.026, 0.032);
  browR.rotation.z = 0.14;
  browL.rotation.z = -0.14;
  const mouth = k.oval(head, white, 0, 0.102, 0.174, 0.11, 0.038, 0.028);
  // These close-up details only appear in the team photograph.
  const grin = k.group(head);
  k.oval(grin, '#4b1527', 0, 0.095, 0.166, 0.152, 0.092, 0.044);
  k.oval(grin, white, 0, 0.115, 0.178, 0.147, 0.041, 0.029);
  k.oval(grin, '#ff7672', 0, 0.071, 0.177, 0.075, 0.022, 0.022);
  const medal = k.group(torso);
  for (const side of [-1, 1])
    k.box(medal, '#2d306c', side * 0.072, 0.398, 0.168, 0.043, 0.306, 0.022).rotation.z = -side * 0.48;
  k.tube(medal, '#b86b1a', 0, 0.245, 0.193, 0.165, 0.052, 0.165).rotation.x = Math.PI / 2;
  k.tube(medal, '#ffda4f', 0, 0.245, 0.221, 0.139, 0.012, 0.139).rotation.x = Math.PI / 2;
  k.box(medal, '#904017', 0, 0.245, 0.229, 0.019, 0.083, 0.01);
  k.box(medal, '#904017', -0.013, 0.274, 0.229, 0.03, 0.014, 0.01);
  grin.visible = medal.visible = false;

  if (v === 0) {
    k.oval(head, hair, 0, 0.3, -0.02, 0.42, 0.22, 0.38);
    const wave = k.oval(head, hair, 0.03, 0.39, 0.08, 0.34, 0.14, 0.3);
    wave.rotation.set(-0.22, 0, -0.18);
    k.box(head, hair, -0.185, 0.25, -0.04, 0.06, 0.14, 0.18);
    k.box(head, hair, 0.185, 0.25, -0.04, 0.06, 0.14, 0.18);
  } else if (v === 1) {
    k.oval(head, jersey, 0, 0.3, 0, 0.42, 0.22, 0.39);
    const brim = k.box(head, trim, 0, 0.28, -0.22, 0.24, 0.035, 0.2);
    brim.rotation.x = 0.14;
    k.oval(head, trim, 0, 0.41, 0, 0.055, 0.035, 0.055);
    k.box(head, trim, 0, 0.32, 0.19, 0.12, 0.07, 0.03);
    k.oval(head, hair, 0, 0.25, 0.15, 0.24, 0.07, 0.09);
  } else if (v === 2) {
    k.oval(head, hair, 0, 0.29, -0.02, 0.38, 0.2, 0.34);
    k.box(head, hair, 0, 0.42, 0.07, 0.1, 0.15, 0.14);
    k.box(head, hair, 0, 0.44, -0.04, 0.1, 0.17, 0.14);
    k.box(head, hair, 0, 0.37, -0.15, 0.1, 0.14, 0.12);
    k.ring(head, trim, 0, 0.295, 0, 0.195, 0.022);
  } else if (v === 3) {
    k.oval(head, hair, 0, 0.3, -0.01, 0.42, 0.22, 0.38);
    k.oval(head, hair, -0.28, 0.3, -0.04, 0.16, 0.22, 0.16);
    k.oval(head, hair, 0.28, 0.3, -0.04, 0.16, 0.22, 0.16);
    const tieR = k.ring(head, trim, -0.2, 0.33, -0.03, 0.058, 0.02);
    const tieL = k.ring(head, trim, 0.2, 0.33, -0.03, 0.058, 0.02);
    tieR.rotation.z = -1.1;
    tieL.rotation.z = 1.1;
  } else if (v === 4) {
    k.tube(head, trim, 0, 0.3, 0, 0.415, 0.085, 0.38);
    k.oval(head, trim, 0, 0.3, -0.2, 0.09, 0.08, 0.08);
    const tailR = k.box(head, trim, -0.06, 0.22, -0.24, 0.055, 0.18, 0.025);
    const tailL = k.box(head, trim, 0.06, 0.22, -0.24, 0.055, 0.18, 0.025);
    tailR.rotation.set(0.35, 0, -0.25);
    tailL.rotation.set(0.35, 0, 0.25);
    k.oval(head, hair, 0, 0.39, 0.01, 0.34, 0.14, 0.3);
  } else if (v === 5) {
    k.oval(head, hair, 0, 0.28, -0.02, 0.41, 0.2, 0.37);
    k.box(head, hair, 0, 0.39, -0.01, 0.38, 0.16, 0.34);
    k.ring(head, trim, 0, 0.3, 0, 0.2, 0.024);
  } else if (v === 6) {
    k.ring(head, jersey, 0, 0.3, 0, 0.202, 0.03);
    const bill = k.box(head, trim, 0, 0.29, 0.22, 0.28, 0.03, 0.18);
    bill.rotation.x = 0.08;
    k.oval(head, hair, -0.08, 0.39, 0.01, 0.16, 0.14, 0.18);
    k.oval(head, hair, 0.08, 0.39, 0.01, 0.16, 0.14, 0.18);
    k.oval(head, hair, 0, 0.4, -0.08, 0.24, 0.14, 0.18);
  } else {
    k.oval(head, jersey, 0, 0.32, -0.01, 0.42, 0.24, 0.39);
    k.ring(head, trim, 0, 0.29, 0, 0.205, 0.036);
    k.oval(head, trim, 0, 0.45, -0.01, 0.11, 0.11, 0.11);
    k.oval(head, hair, 0, 0.26, 0.16, 0.24, 0.06, 0.08);
  }

  function buildArm(side) {
    const sh = k.group(torso, side * 0.33, 0.48, 0);
    k.oval(sh, skin, 0, 0, 0, 0.18, 0.17, 0.18);
    k.tube(sh, skin, 0, -0.15, 0, 0.13, 0.28, 0.13);
    k.tube(sh, trim, 0, -0.16, 0, 0.148, 0.068, 0.148);
    const el = k.group(sh, 0, -0.29, 0);
    k.oval(el, skin, 0, 0, 0, 0.125, 0.125, 0.125);
    k.tube(el, skin, 0, -0.115, 0, 0.112, 0.22, 0.112);
    k.tube(el, trim, 0, -0.175, 0, 0.132, 0.064, 0.132);
    k.oval(el, skin, 0, -0.25, 0, 0.12, 0.12, 0.13);
    return { sh, el };
  }

  function buildLeg(side) {
    const hip = k.group(rig, side * 0.155, 0.88, 0);
    k.tube(hip, shorts, 0, -0.1, 0, 0.22, 0.24, 0.22);
    k.box(hip, trim, side * 0.102, -0.1, 0, 0.036, 0.22, 0.065);
    k.tube(hip, skin, 0, -0.28, 0, 0.145, 0.18, 0.145);
    const knee = k.group(hip, 0, -0.36, 0);
    k.oval(knee, skin, 0, -0.02, 0.01, 0.142, 0.16, 0.145);
    k.tube(knee, white, 0, -0.22, 0, 0.125, 0.25, 0.125);
    k.ring(knee, jersey, 0, -0.135, 0, 0.066, 0.017);
    const ankle = k.group(knee, 0, -0.36, 0);
    k.box(ankle, white, 0, -0.125, 0.05, 0.22, 0.07, 0.38);
    k.box(ankle, jersey, 0, -0.038, 0.03, 0.195, 0.115, 0.3);
    k.oval(ankle, trim, 0, -0.048, 0.155, 0.202, 0.1, 0.16);
    return { hip, knee, ankle };
  }

  const armR = buildArm(-1);
  const armL = buildArm(1);
  const legR = buildLeg(-1);
  const legL = buildLeg(1);

  return {
    root,
    pose(t, s) {
      const time = Number.isFinite(t) ? t : 0;
      const phase = (s && s.phase) || 'idle';
      const happy = phase === 'cheer' || phase === 'applaud';
      mouth.visible = !happy;
      grin.visible = happy;
      medal.visible = phase === 'cheer';
      browR.rotation.z = happy ? -0.19 : 0.14;
      browL.rotation.z = -browR.rotation.z;
      const spd = Math.min(9, Math.max(0, (s && Number(s.speed)) || 0));
      const f = Math.min(1, Math.max(0, (s && Number(s.fraction)) || 0));
      const stride = s && Number.isFinite(s.stride) ? s.stride : time * (4 + spd * 1.05);

      let rigX = 0,
        rigY = 0,
        rigZ = 0,
        rigSc = 1;
      let pelRx = 0,
        pelRy = 0,
        pelRz = 0;
      let torRx = 0.04,
        torRy = 0,
        torRz = 0;
      let hdRx = 0,
        hdRy = 0,
        hdRz = 0;
      let hLRx = 0,
        hLRz = 0,
        kLRx = 0,
        aLRx = 0;
      let hRRx = 0,
        hRRz = 0,
        kRRx = 0,
        aRRx = 0;
      let sLRx = -0.1,
        sLRz = 0.22,
        eLRx = -0.45;
      let sRRx = -0.1,
        sRRz = -0.22,
        eRRx = -0.45;

      const setCrouch = (bend) => {
        rigY = -0.72 * (1 - Math.cos(bend));
        hLRx = -bend;
        kLRx = 2 * bend;
        aLRx = -bend;
        hRRx = -bend;
        kRRx = 2 * bend;
        aRRx = -bend;
      };

      if (phase === 'idle') {
        setCrouch(0.15 + 0.035 * Math.sin(time * 2.6));
        rigX = 0.022 * Math.sin(time * 1.3);
        torRx = 0.05 + 0.03 * Math.sin(time * 2.6);
        torRz = -0.04 * Math.sin(time * 1.3);
        hdRy = 0.14 * Math.sin(time * 1.1);
        sLRx = -0.14 + 0.06 * Math.sin(time * 2.6);
        sRRx = -0.14 - 0.06 * Math.sin(time * 2.6);
      } else if (phase === 'run') {
        const spN = Math.max(0.25, spd / 9);
        const amp = 0.35 + 0.62 * spN;
        const sL = Math.sin(stride),
          cL = Math.cos(stride);
        const sR = -sL,
          cR = -cL;
        hLRx = -sL * amp - 0.12;
        kLRx = 0.2 + Math.max(0, -cL) * amp * 1.25 + Math.max(0, sL) * 0.25;
        aLRx = 0.22 * cL;
        hRRx = -sR * amp - 0.12;
        kRRx = 0.2 + Math.max(0, -cR) * amp * 1.25 + Math.max(0, sR) * 0.25;
        aRRx = 0.22 * cR;
        rigY = Math.abs(sL) * 0.095 * spN - 0.035;
        torRx = 0.12 + 0.24 * spN;
        torRy = -sL * 0.26 * spN;
        pelRy = sL * 0.14 * spN;
        hdRx = -torRx * 0.65;
        sLRx = sL * amp * 0.95 - 0.15;
        sLRz = 0.24;
        eLRx = -1.25 - 0.25 * Math.max(0, -sL);
        sRRx = sR * amp * 0.95 - 0.15;
        sRRz = -0.24;
        eRRx = -1.25 - 0.25 * Math.max(0, -sR);
      } else if (phase === 'dribble') {
        const move = Math.min(1, spd / 4);
        const pump = Math.sin(time * 11);
        setCrouch(0.29);
        if (move > 0.01) {
          const amp = 0.55 * move;
          const sL = Math.sin(stride),
            cL = Math.cos(stride);
          hLRx = hLRx * (1 - move) + (-sL * amp - 0.22) * move;
          kLRx = kLRx * (1 - move) + (0.32 + Math.max(0, -cL) * amp * 1.2) * move;
          aLRx = aLRx * (1 - move) + 0.18 * cL * move;
          hRRx = hRRx * (1 - move) + (sL * amp - 0.22) * move;
          kRRx = kRRx * (1 - move) + (0.32 + Math.max(0, cL) * amp * 1.2) * move;
          aRRx = aRRx * (1 - move) + -0.18 * cL * move;
          rigY += Math.abs(sL) * 0.055 * move;
        }
        torRx = 0.1 + 0.08 * move;
        hdRx = -0.08;
        sRRx = 0.14 - 0.08 * pump;
        sRRz = -0.5;
        eRRx = -1.78 + 0.3 * pump;
        sLRx = -0.45 - 0.1 * pump;
        sLRz = 0.44;
        eLRx = -1.15;
      } else if (phase === 'shoot') {
        if (f < 0.3) {
          const u = f / 0.3;
          setCrouch(0.18 + 0.5 * u);
          torRx = 0.06 + 0.2 * u;
          sRRx = -0.4 - 1.25 * u;
          sRRz = -0.22;
          eRRx = -0.7 - 0.95 * u;
          sLRx = -0.4 - 1.15 * u;
          sLRz = 0.22;
          eLRx = -0.7 - 0.85 * u;
        } else if (f < 0.62) {
          const u = (f - 0.3) / 0.32;
          const b = 0.68 * (1 - u) + 0.08 * u;
          setCrouch(b);
          rigY += 0.68 * Math.sin(u * Math.PI * 0.5);
          aLRx = 0.32 * u;
          aRRx = 0.32 * u;
          torRx = 0.26 - 0.38 * u;
          sRRx = -1.65 - 1.2 * u;
          sRRz = -0.14;
          eRRx = -1.65 + 1.5 * u;
          sLRx = -1.55 - 0.85 * u;
          sLRz = 0.24;
          eLRx = -1.55 + 1.1 * u;
        } else {
          const u = (f - 0.62) / 0.38;
          const b = 0.08 + 0.3 * u;
          setCrouch(b);
          rigY += 0.52 * Math.cos(u * Math.PI * 0.5);
          torRx = -0.12 + 0.2 * u;
          sRRx = -2.85 + 0.45 * u;
          sRRz = -0.14;
          eRRx = -0.15 - 0.15 * u;
          sLRx = -2.4 + 1.15 * u;
          sLRz = 0.26;
          eLRx = -0.45 - 0.35 * u;
        }
        hdRx = -0.14;
      } else if (phase === 'pass') {
        const push = f < 0.3 ? -f / 0.3 : f < 0.68 ? 1 : (1 - f) / 0.32;
        const thrust = Math.max(0, push);
        const wind = Math.max(0, -push);
        setCrouch(0.28 + 0.24 * thrust + 0.12 * wind);
        rigZ = 0.16 * thrust - 0.06 * wind;
        hLRx -= 0.28 * thrust;
        kLRx += 0.25 * thrust;
        hRRx += 0.22 * thrust;
        torRx = 0.28 * thrust - 0.08 * wind;
        sRRx = -0.55 - 1.05 * thrust;
        sRRz = -0.42 + 0.22 * thrust;
        eRRx = -1.75 + 1.6 * thrust;
        sLRx = -0.55 - 1.05 * thrust;
        sLRz = 0.42 - 0.22 * thrust;
        eLRx = -1.75 + 1.6 * thrust;
      } else if (phase === 'block') {
        const air = f < 0.22 ? 0 : Math.sin(((f - 0.22) / 0.78) * Math.PI);
        setCrouch(0.7 * (1 - air) + 0.1 * air);
        rigY += 0.66 * air;
        aLRx = 0.35 * air;
        aRRx = 0.35 * air;
        torRx = 0.22 * (1 - air) - 0.12 * air;
        sRRx = -0.7 - 2.35 * air;
        sRRz = -0.2;
        eRRx = -1.2 + 1.12 * air;
        sLRx = -0.7 - 2.05 * air;
        sLRz = 0.28;
        eLRx = -1.2 + 0.95 * air;
        hdRx = -0.18 * air;
      } else if (phase === 'slam') {
        if (f < 0.45) {
          const u = f / 0.45;
          rigY = 0.85 * Math.sin(u * Math.PI * 0.5);
          torRx = -0.3 * u;
          hLRx = -0.75 * u;
          kLRx = 1.1 * u;
          hRRx = 0.45 * u;
          kRRx = 0.85 * u;
          sRRx = -0.5 - 2.85 * u;
          sRRz = -0.28;
          eRRx = -0.95;
          sLRx = -0.85 * u;
          sLRz = 0.25 + 0.55 * u;
          eLRx = -0.65;
        } else if (f < 0.72) {
          const u = (f - 0.45) / 0.27;
          rigY = 0.85 - 0.35 * u * u;
          torRx = -0.3 + 0.72 * u;
          hLRx = -0.75 + 0.45 * u;
          kLRx = 1.1 - 0.25 * u;
          hRRx = 0.45 - 0.9 * u;
          kRRx = 0.85;
          sRRx = -3.35 + 2.05 * u;
          sRRz = -0.28;
          eRRx = -0.95 + 0.8 * u;
          sLRx = -0.85 + 1.1 * u;
          sLRz = 0.8;
          eLRx = -0.65;
        } else {
          const u = (f - 0.72) / 0.28;
          const b = 0.55 * u;
          rigY = 0.5 * (1 - u) * (1 - u) - 0.72 * (1 - Math.cos(b));
          torRx = 0.42 - 0.22 * u;
          hLRx = -0.3 * (1 - u) - b;
          kLRx = 0.85 * (1 - u) + 2 * b;
          aLRx = -b;
          hRRx = -0.45 * (1 - u) - b;
          kRRx = 0.85 * (1 - u) + 2 * b;
          aRRx = -b;
          sRRx = -1.3 + 0.85 * u;
          sRRz = -0.28 - 0.32 * u;
          eRRx = -0.15 - 0.55 * u;
          sLRx = 0.25;
          sLRz = 0.65;
          eLRx = -0.65;
        }
      } else if (phase === 'stagger') {
        const env = Math.sin(f * Math.PI);
        const wob = Math.sin(f * 13);
        setCrouch(0.24 + 0.22 * env);
        rigZ = -0.2 * env;
        torRx = -0.4 * env;
        torRz = 0.26 * wob * env;
        hdRx = -0.35 * env;
        hdRz = -0.22 * wob * env;
        sRRx = -0.45 + 0.45 * wob;
        sRRz = -0.92 * env - 0.22;
        eRRx = -0.85;
        sLRx = -0.45 - 0.45 * wob;
        sLRz = 0.92 * env + 0.22;
        eLRx = -0.85;
      } else if (phase === 'brace') {
        setCrouch(0.56);
        hLRz = 0.16;
        hRRz = -0.16;
        torRx = 0.24;
        torRz = 0.018 * Math.sin(time * 24);
        hdRx = -0.16;
        sRRx = -0.88;
        sRRz = 0.34;
        eRRx = -1.58;
        sLRx = -0.88;
        sLRz = -0.34;
        eLRx = -1.58;
      } else if (phase === 'cheer') {
        // Compress on landing and alternate which fist goes up on each bounce.
        const beat = Math.sin(time * 5);
        setCrouch(0.09 + 0.28 * (1 - f));
        torRz = 0.105 * beat;
        torRx = -0.055;
        hdRz = -torRz * 0.57;
        hdRy = 0.14 * Math.cos(time * 3.3);
        hLRx -= 0.24 * f;
        kRRx += 0.63 * f;
        aRRx += 0.19 * f;
        sLRx = -2.21 - 0.57 * beat;
        sRRx = -2.21 + 0.57 * beat;
        sLRz = 0.32;
        sRRz = -0.32;
        eLRx = -0.78 + 0.55 * beat;
        eRRx = -0.78 - 0.55 * beat;
      } else if (phase === 'applaud') {
        const clap = Math.abs(Math.sin(time * 7));
        setCrouch(0.19 + 0.065 * clap);
        hdRy = 0.21 * Math.sin(time * 2.5);
        torRz = 0.04 * Math.cos(time * 3);
        sLRz = -0.55 + 0.4 * clap;
        sRRz = -sLRz;
        sLRx = sRRx = -0.72;
        eLRx = eRRx = -1.45;
      } else if (phase === 'ghost') {
        rigY = 0.2 + 0.075 * Math.sin(time * 4.6);
        rigSc = 0.96 + 0.03 * Math.sin(time * 8.4);
        torRx = 0.24;
        hdRx = -0.14;
        hLRx = 0.36 + 0.08 * Math.sin(time * 4.6);
        kLRx = 0.46;
        aLRx = 0.45;
        hRRx = 0.5 - 0.08 * Math.sin(time * 4.6);
        kRRx = 0.54;
        aRRx = 0.45;
        sRRx = 0.62;
        sRRz = -0.4;
        eRRx = -0.32;
        sLRx = 0.62;
        sLRz = 0.4;
        eLRx = -0.32;
      } else {
        setCrouch(0.16);
      }

      rig.position.set(rigX, rigY, rigZ);
      rig.rotation.set(0, 0, 0);
      rig.scale.setScalar(rigSc);
      pelvis.rotation.set(pelRx, pelRy, pelRz);
      torso.rotation.set(torRx, torRy, torRz);
      head.rotation.set(hdRx, hdRy, hdRz);
      legL.hip.rotation.set(hLRx, 0, hLRz);
      legL.knee.rotation.set(kLRx, 0, 0);
      legL.ankle.rotation.set(aLRx, 0, 0);
      legR.hip.rotation.set(hRRx, 0, hRRz);
      legR.knee.rotation.set(kRRx, 0, 0);
      legR.ankle.rotation.set(aRRx, 0, 0);
      armL.sh.rotation.set(sLRx, 0, sLRz);
      armL.el.rotation.set(eLRx, phase === 'applaud' ? -0.94 : 0, 0);
      armR.sh.rotation.set(sRRx, 0, sRRz);
      armR.el.rotation.set(eRRx, phase === 'applaud' ? 0.94 : 0, 0);
    },
  };
}
