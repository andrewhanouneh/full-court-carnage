export function referee(k, parent) {
  const BRASS = '#e8b323';
  const BRIGHT_BRASS = '#ffe066';
  const DARK = '#182034';
  const WHITE = '#f3f6fc';
  const GLOVE = '#ffffff';
  const PURPLE = '#722ef5';
  const BALL_ORANGE = '#f26b1d';
  const BEZEL = '#232c45';
  const FOUL_RED = '#ff3b22';
  const root = k.group(parent);
  const rig = k.group(root, 0, 0, 0);
  const pelvis = k.group(rig, 0, 1.04, 0);
  k.box(pelvis, DARK, 0, 0.06, 0, 0.9, 0.28, 0.56);
  const torso = k.group(pelvis, 0, 0.18, 0);
  const chest = k.group(torso, 0, 0.5, 0);
  k.box(chest, WHITE, 0, 0, 0, 1.04, 1.0, 0.58);
  for (let i = -1; i <= 1; i++) {
    k.box(chest, DARK, i * 0.32, 0, 0, 0.15, 0.96, 0.62);
  }
  k.ring(chest, DARK, 0, 0.51, 0, 0.24, 0.055);
  const gulp = k.oval(torso, BALL_ORANGE, 0, 0.62, 0.18, 0.62, 0.62, 0.62);
  gulp.visible = false;
  const litMarks = [];
  for (let i = 0; i < 5; i++) {
    const ang = (i - 2) * 0.36;
    const slot = k.group(torso, Math.sin(ang) * 0.88, 1.0 + Math.cos(ang) * 0.82, -0.06);
    slot.rotation.z = -ang;
    k.box(slot, BEZEL, 0, 0, 0, 0.16, 0.22, 0.07);
    const lit = k.box(slot, FOUL_RED, 0, 0, 0.03, 0.13, 0.19, 0.07);
    lit.visible = false;
    litMarks.push(lit);
  }
  const head = k.group(torso, 0, 1.0, 0);
  k.tube(head, DARK, 0, 0.06, 0, 0.24, 0.2, 0.24);
  const drumPivot = k.group(head, 0, 0.35, 0);
  drumPivot.rotation.z = Math.PI * 0.5;
  k.tube(drumPivot, BRASS, 0, 0, 0, 0.66, 0.52, 0.66);
  k.tube(drumPivot, BRIGHT_BRASS, 0, 0, 0, 0.44, 0.57, 0.44);
  k.box(head, BRASS, 0, 0.24, 0.39, 0.3, 0.2, 0.46);
  k.box(head, DARK, 0, 0.345, 0.44, 0.22, 0.05, 0.16);
  k.box(head, DARK, 0, 0.24, 0.615, 0.22, 0.1, 0.04);
  const ringPivot = k.group(head, 0, 0.37, -0.39);
  ringPivot.rotation.z = Math.PI * 0.5;
  k.ring(ringPivot, BRIGHT_BRASS, 0, 0, 0, 0.13, 0.032);
  const eyeL = k.oval(head, WHITE, -0.14, 0.46, 0.3, 0.14, 0.13, 0.11);
  const eyeR = k.oval(head, WHITE, 0.14, 0.46, 0.3, 0.14, 0.13, 0.11);
  const browL = k.group(head, -0.16, 0.59, 0.33);
  const browR = k.group(head, 0.16, 0.59, 0.33);
  k.box(browL, DARK, 0, 0, 0, 0.3, 0.1, 0.12);
  k.box(browR, DARK, 0, 0, 0, 0.3, 0.1, 0.12);
  const legs = [];
  for (let side = -1; side <= 1; side += 2) {
    const hip = k.group(rig, side * 0.3, 1.04, 0);
    k.tube(hip, DARK, 0, -0.22, 0, 0.24, 0.48, 0.24);
    const knee = k.group(hip, 0, -0.44, 0);
    k.tube(knee, WHITE, 0, -0.21, 0, 0.17, 0.44, 0.17);
    const foot = k.group(knee, 0, -0.44, 0);
    k.box(foot, WHITE, 0, -0.11, 0.12, 0.38, 0.1, 0.72);
    k.oval(foot, PURPLE, 0, 0.01, 0.1, 0.36, 0.24, 0.66);
    k.box(foot, GLOVE, 0, 0.125, 0.22, 0.22, 0.03, 0.05);
    k.box(foot, GLOVE, 0, 0.102, 0.31, 0.2, 0.03, 0.05);
    legs.push({ side, hip, knee, foot });
  }
  const arms = [];
  const rowY = [0.85, 0.57, 0.29];
  const rowX = [0.55, 0.57, 0.53];
  const rowZ = [0.03, -0.01, -0.04];
  for (let row = 0; row < 3; row++) {
    for (let side = -1; side <= 1; side += 2) {
      const sh = k.group(torso, side * rowX[row], rowY[row], rowZ[row]);
      k.tube(sh, WHITE, 0, -0.17, 0, 0.14, 0.38, 0.14);
      const el = k.group(sh, 0, -0.35, 0);
      k.tube(el, DARK, 0, -0.17, 0, 0.12, 0.38, 0.12);
      const hand = k.group(el, 0, -0.36, 0);
      k.oval(hand, GLOVE, 0, -0.1, 0, 0.23, 0.24, 0.21);
      k.box(hand, GLOVE, 0, -0.22, 0.04, 0.08, 0.14, 0.08);
      arms.push({ side, row, baseX: rowX[row], baseY: rowY[row], baseZ: rowZ[row], sh, el, hand });
    }
  }
  function pose(t, s) {
    const time = Number.isFinite(t) ? t : 0;
    const state = s || {};
    const phase = typeof state.phase === 'string' ? state.phase : 'patrol';
    const fouls = Math.max(0, Math.min(5, Math.round(Number(state.fouls) || 0)));
    const rawFrac = Number(state.fraction);
    const frac = Number.isFinite(rawFrac) ? Math.max(0, Math.min(1, rawFrac)) : 0;
    let rigY = 0,
      rigRX = 0,
      rigRY = 0,
      rigRZ = 0;
    let torsoRX = 0,
      torsoRY = 0,
      torsoRZ = 0;
    let chestSX = 1,
      chestSY = 1,
      chestSZ = 1;
    let headRX = 0,
      headRY = 0,
      headRZ = 0,
      headS = 1;
    let browY = 0.59,
      browFurrow = 0.26,
      browSkew = 0;
    let eyeSX = 1,
      eyeSY = 1;
    gulp.visible = false;
    if (phase === 'windup') {
      const swallow = Math.min(1, frac / 0.45);
      const puff = Math.max(0, (frac - 0.3) / 0.7);
      const quiver = Math.sin(time * 42) * 0.06 * frac;
      rigY = -0.24 * puff;
      rigRX = -0.14 * (1 - puff) + 0.16 * puff;
      torsoRX = -0.22 * (1 - puff) + 0.12 * puff;
      chestSX = 1 + 0.54 * puff;
      chestSY = 1 - 0.1 * puff + 0.08 * Math.sin(swallow * Math.PI);
      chestSZ = 1 + 0.7 * puff;
      headRX = -0.44 * Math.sin(swallow * Math.PI) + 0.12 * puff;
      headRZ = quiver;
      headS = 1 + 0.22 * puff;
      browY = 0.62 - 0.05 * puff;
      browFurrow = -0.15 * (1 - puff) + 0.54 * puff;
      eyeSX = 1.2;
      eyeSY = 1.25 - 0.3 * puff;
      gulp.visible = true;
      gulp.position.set(0, 0.96 - 0.48 * swallow, 0.19 + 0.12 * puff);
      gulp.scale.setScalar(0.88 + 0.28 * Math.sin(swallow * Math.PI) - 0.16 * puff);
    } else if (phase === 'charge') {
      const stride = time * 13.5;
      rigY = Math.abs(Math.sin(stride)) * 0.28;
      rigRX = 0.34;
      rigRZ = Math.sin(stride) * 0.12;
      torsoRY = Math.cos(stride) * 0.24;
      chestSX = 1.18;
      chestSY = 0.95;
      chestSZ = 1.22;
      headRX = -0.2 + Math.sin(time * 34) * 0.06;
      headRY = Math.sin(stride) * 0.14;
      headS = 1.12;
      browY = 0.57;
      browFurrow = 0.58;
      eyeSX = 1.15;
      eyeSY = 0.85;
    } else if (phase === 'foul') {
      const slump = Math.min(1, frac * 2.2);
      rigY = -0.22 * slump;
      rigRX = 0.08 * slump;
      torsoRX = 0.36 * slump;
      torsoRZ = Math.sin(time * 3.2) * 0.06 * slump;
      chestSX = 1 - 0.12 * slump;
      chestSY = 1 - 0.06 * slump;
      chestSZ = 1 - 0.14 * slump;
      headRX = 0.42 * slump;
      headRY = Math.sin(time * 3.8) * 0.26 * slump;
      browY = 0.62;
      browFurrow = -0.44 * slump;
      eyeSY = 1 - 0.35 * slump;
    } else if (phase === 'eject') {
      rigY = 0.28 + Math.sin(time * 12) * 0.06;
      rigRX = -0.54 - 0.16 * Math.sin(frac * Math.PI);
      rigRZ = Math.sin(time * 9.2) * 0.22;
      torsoRX = -0.18;
      headRX = -0.22;
      headRY = Math.sin(time * 15) * 0.18;
      headS = 1.08;
      browY = 0.69;
      browFurrow = -0.18;
      browSkew = 0.2;
      eyeSX = 1.26;
      eyeSY = 1.35;
    } else {
      const stomp = time * 5.2;
      const bounce = Math.abs(Math.sin(stomp));
      rigY = bounce * 0.2;
      rigRZ = Math.sin(stomp) * 0.08;
      torsoRX = 0.05;
      torsoRY = Math.cos(stomp) * 0.16;
      chestSY = 1 + (bounce - 0.5) * 0.08;
      headRX = -0.06 + bounce * 0.06;
      headRY = Math.sin(time * 2.1) * 0.24;
      browY = 0.59 + bounce * 0.03;
      browFurrow = 0.3;
      browSkew = Math.sin(time * 2.1) * 0.1;
    }
    rig.position.set(0, rigY, 0);
    rig.rotation.set(rigRX, rigRY, rigRZ);
    torso.rotation.set(torsoRX, torsoRY, torsoRZ);
    chest.scale.set(chestSX, chestSY, chestSZ);
    head.position.set(0, 1.0 + (chestSY - 1) * 0.48, 0);
    head.rotation.set(headRX, headRY, headRZ);
    head.scale.setScalar(headS);
    eyeL.scale.set(eyeSX, eyeSY, 1);
    eyeR.scale.set(eyeSX, eyeSY, 1);
    browL.position.set(-0.16, browY, 0.33);
    browR.position.set(0.16, browY, 0.33);
    browL.rotation.set(0, 0, -browFurrow + browSkew);
    browR.rotation.set(0, 0, browFurrow + browSkew);
    for (let i = 0; i < legs.length; i++) {
      const leg = legs[i];
      const sd = leg.side;
      let hipX = 0,
        hipZ = 0,
        kneeX = 0,
        footX = 0,
        footY = 0;
      if (phase === 'windup') {
        const puff = Math.max(0, (frac - 0.3) / 0.7);
        hipX = -0.58 * puff;
        hipZ = sd * 0.18 * puff;
        kneeX = 1.02 * puff;
        footX = -0.44 * puff;
      } else if (phase === 'charge') {
        const cy = time * 13.5 + (sd < 0 ? 0 : Math.PI);
        const sw = Math.sin(cy);
        hipX = -sw * 0.92 - 0.15;
        kneeX = Math.max(0.18, Math.cos(cy) * 0.95 + 0.45);
        footX = -0.25 * sw;
      } else if (phase === 'foul') {
        const sl = Math.min(1, frac * 2.2);
        hipX = -0.24 * sl;
        hipZ = -sd * 0.08 * sl;
        kneeX = 0.48 * sl;
        footX = -0.22 * sl;
        footY = -sd * 0.28 * sl;
      } else if (phase === 'eject') {
        const kick = Math.sin(time * 16 + (sd < 0 ? 0 : Math.PI));
        hipX = -1.05 + kick * 0.34;
        hipZ = sd * 0.24;
        kneeX = 0.55 + Math.max(0, -kick) * 0.55;
        footX = 0.35;
      } else {
        const cy = time * 5.2 + (sd < 0 ? 0 : Math.PI);
        const lift = Math.max(0, Math.sin(cy));
        hipX = -Math.sin(cy) * 0.56;
        kneeX = lift * 0.96;
        footX = -lift * 0.34;
      }
      leg.hip.rotation.set(hipX, 0, hipZ);
      leg.knee.rotation.set(kneeX, 0, 0);
      leg.foot.rotation.set(footX, footY, 0);
    }
    for (let i = 0; i < arms.length; i++) {
      const arm = arms[i];
      const sd = arm.side;
      const r = arm.row;
      arm.sh.position.set(sd * (arm.baseX + (chestSX - 1) * 0.48), arm.baseY, arm.baseZ);
      let shX = 0,
        shZ = sd * 0.25,
        elX = -0.3,
        elZ = 0,
        handZ = 0;
      if (phase === 'windup') {
        const puff = Math.max(0, (frac - 0.3) / 0.7);
        if (r === 0) {
          shX = -0.35 + 0.95 * puff;
          shZ = sd * (1.2 + 0.5 * puff);
          elX = -1.1;
        } else if (r === 1) {
          shX = -0.78;
          shZ = sd * (0.45 - 0.25 * puff);
          elX = -1.25;
          elZ = -sd * 0.65;
        } else {
          shX = 0.35 * puff;
          shZ = sd * (0.72 + 0.45 * puff);
          elX = -0.65;
        }
      } else if (phase === 'charge') {
        const flail = time * 14 + r * 1.4 + (sd < 0 ? 0 : Math.PI);
        shX = Math.sin(flail) * 1.25 - (r === 0 ? 0.8 : 0.2);
        shZ = sd * (0.85 + Math.cos(flail * 1.2) * 0.65);
        elX = -0.55 - Math.abs(Math.sin(flail)) * 0.85;
      } else if (phase === 'foul') {
        const sl = Math.min(1, frac * 2.2);
        if (r === 0) {
          shX = -1.45 * sl;
          shZ = sd * 0.22;
          elX = -1.38 * sl;
          elZ = -sd * 0.68 * sl;
        } else if (r === 1) {
          shX = -0.55 * sl;
          shZ = sd * 0.14;
          elX = -1.05 * sl;
          elZ = -sd * 0.92 * sl;
        } else {
          shX = 0.12 * sl + Math.sin(time * 2.8 + sd) * 0.08;
          shZ = sd * 0.16;
          elX = -0.18;
        }
      } else if (phase === 'eject') {
        const jab = Math.sin(time * 14 + r * 0.9) * 0.18;
        if (r < 2) {
          shX = -0.82 - r * 0.1 + jab;
          shZ = sd * (0.48 + r * 0.12);
          elX = -1.38 + jab;
          elZ = -sd * 1.12;
          handZ = -sd * 0.38;
        } else {
          shX = 0.52 + Math.sin(time * 18 + sd) * 0.38;
          shZ = sd * 1.48;
          elX = -0.35;
        }
      } else {
        const cy = time * 5.2 + (sd < 0 ? Math.PI : 0) + r * 0.7;
        if (r === 0) {
          shX = -0.55 + Math.sin(cy) * 0.45;
          shZ = sd * (0.72 + Math.cos(time * 2.6) * 0.22);
          elX = -1.05;
        } else if (r === 1) {
          shX = -0.25 + Math.sin(cy) * 0.35;
          shZ = sd * 0.56;
          elX = -0.88;
          elZ = -sd * 0.45;
        } else {
          shX = Math.sin(cy) * 0.58;
          shZ = sd * 0.34;
          elX = -0.52;
        }
      }
      arm.sh.rotation.set(shX, 0, shZ);
      arm.el.rotation.set(elX, 0, elZ);
      arm.hand.rotation.set(0, 0, handZ);
    }
    for (let i = 0; i < 5; i++) {
      const lit = litMarks[i];
      const on = i < fouls;
      lit.visible = on;
      if (on) {
        const pulse =
          phase === 'eject' ? 1.12 + 0.24 * Math.sin(time * 22 + i) : 1.04 + 0.1 * Math.sin(time * 6 + i * 0.9);
        lit.scale.setScalar(pulse);
      } else {
        lit.scale.setScalar(1);
      }
    }
  }
  pose(0, { phase: 'patrol', fouls: 0, fraction: 0 });
  return { root, pose };
}
