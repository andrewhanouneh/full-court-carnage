export function trophy(k, parent) {
  const root = k.group(parent);
  const body = k.group(root);

  const WOOD_DARK = '#381e12';
  const WOOD_MID = '#5c331e';
  const WOOD_INLAY = '#c98e42';
  const GOLD_BRIGHT = '#ffd046';
  const GOLD_DEEP = '#c78316';
  const GOLD_SHINE = '#fff2a8';
  const CHROME = '#dce6f2';
  const CHROME_DARK = '#7c8ea6';
  const CHROME_GLEAM = '#ffffff';
  const PLUNGER_RED = '#c93b2b';
  const PLUNGER_DARK = '#8c2218';
  const MOP_WOOD = '#b87944';
  const SPONGE_YELLOW = '#ffe047';
  const SPONGE_SCRUB = '#209c68';
  const TEAL_MAIN = '#0ea5a0';
  const TEAL_DEEP = '#0a6f75';
  const TEAL_LIGHT = '#5eead4';
  const ENAMEL_NAVY = '#122645';
  const BALL_SEAM = '#42200a';
  const TEAM_ZERO = '#1cd4c6';
  const TEAM_ONE = '#ff5247';

  // Inlaid dark wood base (1.56w x 0.55h x 1.24d)
  k.box(body, WOOD_DARK, 0, 0.1, 0, 1.56, 0.2, 1.24);
  k.box(body, WOOD_INLAY, 0, 0.225, 0, 1.44, 0.05, 1.12);
  k.box(body, WOOD_MID, 0, 0.35, 0, 1.26, 0.2, 0.96);
  k.box(body, WOOD_DARK, 0, 0.49, 0, 1.06, 0.08, 0.8);
  k.box(body, WOOD_INLAY, 0, 0.54, 0.02, 0.92, 0.02, 0.66);
  k.box(body, GOLD_BRIGHT, 0, 0.35, 0.498, 0.76, 0.14, 0.036);
  k.box(body, GOLD_SHINE, -0.22, 0.38, 0.522, 0.2, 0.022, 0.012);

  // Plunger stem and suction cup pedestal
  k.ring(body, PLUNGER_DARK, 0, 0.565, 0, 0.29, 0.042);
  k.oval(body, PLUNGER_RED, 0, 0.64, 0, 0.6, 0.22, 0.6);
  k.tube(body, PLUNGER_RED, 0, 0.77, 0, 0.2, 0.12, 0.2);
  k.tube(body, GOLD_DEEP, 0, 1.0, 0, 0.11, 0.42, 0.11);
  k.box(body, GOLD_SHINE, -0.042, 1.0, 0.042, 0.02, 0.34, 0.02);
  k.ring(body, CHROME, 0, 0.9, 0, 0.072, 0.022);
  k.tube(body, GOLD_BRIGHT, 0, 1.22, 0, 0.36, 0.14, 0.36);
  k.ring(body, GOLD_DEEP, 0, 1.29, 0, 0.24, 0.044);

  // Two-tone gold three-quarter court cup bowl
  k.oval(body, GOLD_DEEP, 0, 1.44, 0, 0.76, 0.34, 0.7);
  k.tube(body, GOLD_BRIGHT, 0, 1.59, 0, 0.84, 0.28, 0.78);
  k.ring(body, GOLD_BRIGHT, 0, 1.73, 0, 0.44, 0.055);
  const cupGleamLeft = k.box(body, GOLD_SHINE, -0.26, 1.59, 0.325, 0.048, 0.23, 0.02);
  cupGleamLeft.rotation.y = -0.62;
  const cupGleamRight = k.box(body, CHROME_GLEAM, 0.28, 1.59, 0.305, 0.028, 0.19, 0.02);
  cupGleamRight.rotation.y = 0.68;

  // Gem enamel crowned whistle faceplate
  k.box(body, GOLD_BRIGHT, 0, 1.55, 0.405, 0.5, 0.35, 0.04);
  k.box(body, ENAMEL_NAVY, 0, 1.55, 0.433, 0.43, 0.29, 0.024);
  k.oval(body, CHROME, -0.05, 1.53, 0.48, 0.17, 0.16, 0.1);
  k.box(body, CHROME, 0.095, 1.56, 0.48, 0.17, 0.072, 0.076);
  k.box(body, ENAMEL_NAVY, 0.04, 1.6, 0.48, 0.058, 0.018, 0.048);
  k.box(body, CHROME_GLEAM, -0.08, 1.56, 0.533, 0.058, 0.024, 0.012);
  k.box(body, GOLD_BRIGHT, 0, 1.675, 0.46, 0.24, 0.044, 0.052);
  k.box(body, GOLD_BRIGHT, -0.09, 1.718, 0.46, 0.045, 0.058, 0.044);
  k.box(body, GOLD_BRIGHT, 0, 1.732, 0.46, 0.054, 0.082, 0.048);
  k.box(body, GOLD_BRIGHT, 0.09, 1.718, 0.46, 0.045, 0.058, 0.044);

  // Team enamel accents (mutually exclusive)
  const teamZeroGroup = k.group(body);
  k.box(teamZeroGroup, TEAM_ZERO, 0, 0.315, 0.524, 0.5, 0.042, 0.016);
  k.oval(teamZeroGroup, TEAM_ZERO, 0, 1.675, 0.496, 0.068, 0.068, 0.036);

  const teamOneGroup = k.group(body);
  k.box(teamOneGroup, TEAM_ONE, 0, 0.315, 0.524, 0.5, 0.042, 0.016);
  k.oval(teamOneGroup, TEAM_ONE, 0, 1.675, 0.496, 0.068, 0.068, 0.036);
  teamOneGroup.visible = false;

  // Golden textured basketball crown (top ~2.35m)
  k.oval(body, GOLD_BRIGHT, 0, 2.01, 0, 0.66, 0.66, 0.66);
  k.ring(body, BALL_SEAM, 0, 2.01, 0, 0.34, 0.016);
  const seamFront = k.group(body, 0, 2.01, 0);
  seamFront.rotation.x = Math.PI * 0.5;
  k.ring(seamFront, BALL_SEAM, 0, 0, 0, 0.34, 0.016);
  const seamSide = k.group(body, 0, 2.01, 0);
  seamSide.rotation.z = Math.PI * 0.5;
  k.ring(seamSide, BALL_SEAM, 0, 0, 0, 0.34, 0.016);
  const textureRib = k.group(body, 0, 2.01, 0);
  textureRib.rotation.set(0.55, 0, -0.55);
  k.ring(textureRib, GOLD_DEEP, 0, 0, 0, 0.338, 0.013);
  const ballGleam = k.oval(body, GOLD_SHINE, -0.14, 2.17, 0.255, 0.14, 0.085, 0.048);
  ballGleam.rotation.set(-0.45, -0.45, 0.2);

  // Mop handles with sponge tassels as laurels (total width ~1.80m)
  const ribbonUpper = [];
  const ribbonLower = [];
  for (let side = -1; side <= 1; side += 2) {
    const lowerArm = k.group(body, side * 0.37, 1.3, -0.02);
    lowerArm.rotation.z = -side * 0.78;
    k.tube(lowerArm, MOP_WOOD, 0, 0.28, 0, 0.068, 0.56, 0.068);
    k.tube(lowerArm, CHROME, 0, 0.54, 0, 0.096, 0.09, 0.096);

    const upperArm = k.group(body, side * 0.765, 1.695, -0.02);
    upperArm.rotation.z = side * 0.22;
    k.tube(upperArm, GOLD_DEEP, 0, 0.17, 0, 0.062, 0.38, 0.062);
    k.box(upperArm, CHROME_DARK, 0, 0.36, 0, 0.13, 0.068, 0.088);
    k.box(upperArm, SPONGE_YELLOW, side * 0.055, 0.47, 0.02, 0.15, 0.17, 0.075);
    k.box(upperArm, SPONGE_SCRUB, side * 0.145, 0.47, 0.02, 0.032, 0.17, 0.08);
    k.box(upperArm, SPONGE_YELLOW, side * 0.09, 0.16, 0.03, 0.14, 0.14, 0.072);
    k.box(upperArm, SPONGE_YELLOW, -side * 0.045, 0.56, 0.02, 0.12, 0.105, 0.07);

    // Articulated teal ribbons
    const topPivot = k.group(body, side * 0.42, 1.44, 0.1);
    k.oval(topPivot, TEAL_LIGHT, 0, 0, 0, 0.12, 0.1, 0.08);
    k.box(topPivot, TEAL_MAIN, side * 0.04, -0.22, 0, 0.12, 0.44, 0.024);
    const lowPivot = k.group(topPivot, side * 0.04, -0.43, 0);
    k.box(lowPivot, TEAL_DEEP, side * 0.02, -0.19, 0.008, 0.11, 0.38, 0.022);
    ribbonUpper.push(topPivot);
    ribbonLower.push(lowPivot);
  }

  // Twinkling star flares
  const starCoords = [
    [-0.5, 2.22, 0.24],
    [0.52, 2.18, 0.22],
    [-0.46, 1.84, 0.36],
  ];
  const stars = [];
  for (let i = 0; i < starCoords.length; i += 1) {
    const pos = starCoords[i];
    const star = k.group(body, pos[0], pos[1], pos[2]);
    k.box(star, GOLD_SHINE, 0, 0, 0, 0.036, 0.18, 0.022);
    k.box(star, CHROME_GLEAM, 0, 0, 0, 0.18, 0.036, 0.026);
    stars.push(star);
  }

  return {
    root,
    pose(t, s) {
      const time = typeof t === 'number' && Number.isFinite(t) ? t : 0;
      const rawEntry = s && typeof s.entry === 'number' && Number.isFinite(s.entry) ? s.entry : 1;
      const entry = rawEntry < 0 ? 0 : rawEntry > 1 ? 1 : rawEntry;
      const isTeamOne = Boolean(s && s.team === 1);

      teamZeroGroup.visible = !isTeamOne;
      teamOneGroup.visible = isTeamOne;

      const rem = 1 - entry;
      const pop = 1 - rem * rem * rem * Math.cos(entry * Math.PI * 2.2) * 0.62;
      const squash = rem * rem * Math.sin(entry * Math.PI * 2.6) * 0.14;
      const scaleY = pop + squash;
      const scaleXZ = pop - squash * 0.7;

      body.position.set(0, Math.sin(entry * Math.PI) * rem * 0.24, 0);
      body.rotation.set(0, rem * rem * Math.sin(entry * Math.PI * 1.5) * 0.28, 0);
      body.scale.set(scaleXZ, scaleY, scaleXZ);

      const entryKick = rem * Math.sin(entry * Math.PI * 3.0) * 0.55;
      for (let i = 0; i < 2; i += 1) {
        const side = i === 0 ? -1 : 1;
        const sway = Math.sin(time * 2.3 + i * 0.8) * 0.07;
        const lagSway = Math.sin(time * 2.3 - 0.7 + i * 0.8) * 0.1;
        ribbonUpper[i].rotation.set(0.08 + Math.cos(time * 1.8 + side) * 0.04, 0, side * (0.16 + entryKick) + sway);
        ribbonLower[i].rotation.set(
          0.05 + Math.sin(time * 1.9 + side) * 0.05,
          0,
          side * (0.06 + entryKick * 0.8) + lagSway,
        );
      }

      const starGate = 0.45 + 0.55 * entry;
      for (let i = 0; i < stars.length; i += 1) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 3.6 + i * 2.15);
        const dir = i % 2 === 0 ? 0.85 : -0.85;
        stars[i].scale.setScalar((0.35 + 0.8 * pulse * pulse) * starGate);
        stars[i].rotation.set(0, 0, time * dir + i * 1.1);
      }
    },
  };
}
