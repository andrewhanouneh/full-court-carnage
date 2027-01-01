export function podium(k, parent) {
  const TEAL_SHELL = '#0f9d94';
  const DECK_TOP = '#0d7377';
  const TEAL_BRIGHT = '#2dd4bf';
  const CHERRY = '#e11d48';
  const CHERRY_BRIGHT = '#fb3b69';
  const GOLD = '#fbbf24';
  const GOLD_BRIGHT = '#fef08a';
  const ORANGE_MAIN = '#f97316';
  const ORANGE_DEEP = '#ea580c';
  const NET_CREAM = '#fff7ed';
  const NAVY_VOID = '#0f172a';
  const STEEL = '#cbd5e1';

  const root = k.group(parent);

  // Main flat upper deck: exact top at y = 0.96, x in [-4.4, 4.4], z in [-1.65, 1.65]
  k.box(root, DECK_TOP, 0, 0.89, 0, 8.8, 0.14, 3.3);

  // Squat gym equipment trunk body with recessed front openings
  k.box(root, TEAL_SHELL, 0, 0.52, -0.3, 8.4, 0.6, 2.4);
  k.box(root, NAVY_VOID, 0, 0.52, 0.96, 7.44, 0.48, 0.12);
  k.box(root, TEAL_SHELL, 0, 0.25, 1.22, 8.4, 0.06, 0.64);
  k.box(root, CHERRY, 0, 0.79, 1.24, 8.46, 0.06, 0.68);
  k.box(root, CHERRY, 0, 0.52, 1.24, 2.04, 0.48, 0.68);

  const ribbonTails = [];
  for (const side of [-1, 1]) {
    k.box(root, TEAL_SHELL, side * 3.96, 0.52, 1.22, 0.48, 0.48, 0.64);
    k.box(root, CHERRY_BRIGHT, side * 4.19, 0.52, 1.51, 0.22, 0.58, 0.22);
    k.box(root, TEAL_BRIGHT, side * 2.6, 0.88, 1.67, 2.9, 0.05, 0.04);
    k.box(root, STEEL, side * 3.94, 0.82, 1.63, 0.22, 0.14, 0.1);

    // Front and rear swivel caster wheels grounded at y = 0
    for (const row of [-1, 1]) {
      const caster = k.group(root, side * 3.65, 0, row * 1.12);
      caster.rotation.y = row > 0 ? side * 0.42 : -side * 0.18;
      k.box(caster, STEEL, 0, 0.185, 0, 0.2, 0.07, 0.18);
      const wheelAxis = k.group(caster, 0, 0.11, 0);
      wheelAxis.rotation.z = Math.PI / 2;
      k.tube(wheelAxis, NAVY_VOID, 0, 0, 0, 0.22, 0.14, 0.22);
      if (row > 0) {
        k.tube(wheelAxis, CHERRY_BRIGHT, 0, 0, 0, 0.1, 0.16, 0.1);
      }
    }

    // Bulging basketballs packed inside each front trunk bay
    const bayCenter = side * 2.37;
    const ballOffsets = [-0.98, -0.34, 0.34, 0.98];
    const ballY = [0.51, 0.53, 0.5, 0.52];
    const ballZ = [1.45, 1.51, 1.49, 1.44];
    for (let i = 0; i < 4; i++) {
      const color = (i + (side > 0 ? 1 : 0)) % 2 === 0 ? ORANGE_MAIN : ORANGE_DEEP;
      k.oval(root, color, bayCenter + ballOffsets[i], ballY[i], ballZ[i], 0.49, 0.44, 0.49);
    }

    // Taut cargo net cords stretched over the bulging basketballs
    k.box(root, NET_CREAM, bayCenter, 0.63, 1.73, 2.72, 0.032, 0.032);
    k.box(root, NET_CREAM, bayCenter, 0.41, 1.73, 2.72, 0.032, 0.032);
    for (const dx of [-0.66, 0.66]) {
      for (const tilt of [-0.82, 0.82]) {
        const cord = k.group(root, bayCenter + dx, 0.52, 1.765);
        cord.rotation.z = tilt;
        k.box(cord, NET_CREAM, 0, 0, 0, 0.032, 0.62, 0.032);
      }
    }

    // Championship rosette ribbons on the front outer pillars
    const rosette = k.group(root, side * 3.96, 0.6, 1.57);
    const rosetteDisc = k.group(rosette, 0, 0, 0);
    rosetteDisc.rotation.x = Math.PI / 2;
    k.tube(rosetteDisc, GOLD, 0, 0, 0, 0.26, 0.05, 0.26);
    k.oval(rosette, CHERRY_BRIGHT, 0, 0, 0.03, 0.13, 0.13, 0.06);

    const outerTail = k.group(rosette, 0, -0.05, -0.01);
    k.box(outerTail, CHERRY, -0.045 * side, -0.17, 0, 0.085, 0.34, 0.022);
    ribbonTails.push({ pivot: outerTail, side, phase: side * 0.7, amp: 0.12 });

    const innerTail = k.group(rosette, 0, -0.05, 0.012);
    k.box(innerTail, GOLD_BRIGHT, 0.045 * side, -0.14, 0, 0.075, 0.28, 0.02);
    ribbonTails.push({ pivot: innerTail, side: -side, phase: side * 0.7 + 1.4, amp: 0.16 });

    // Empty side trophy brackets bolted to either flank
    k.box(root, STEEL, side * 4.24, 0.56, 0.12, 0.08, 0.36, 0.42);
    const strut = k.group(root, side * 4.56, 0.53, 0.12);
    strut.rotation.z = side * 0.5;
    k.box(strut, CHERRY, 0, 0, 0, 0.66, 0.085, 0.14);
    k.tube(root, TEAL_BRIGHT, side * 4.82, 0.725, 0.12, 0.68, 0.09, 0.68);
    k.ring(root, GOLD, side * 4.82, 0.79, 0.12, 0.25, 0.03);
  }

  // Big painted number one at center front
  k.box(root, GOLD, 0, 0.54, 1.61, 1.32, 0.62, 0.06);
  k.box(root, NAVY_VOID, 0, 0.54, 1.65, 1.14, 0.5, 0.03);
  k.box(root, GOLD_BRIGHT, 0.03, 0.54, 1.685, 0.16, 0.4, 0.04);
  k.box(root, GOLD_BRIGHT, 0.03, 0.365, 1.68, 0.42, 0.08, 0.036);
  const oneFlag = k.group(root, -0.1, 0.66, 1.68);
  oneFlag.rotation.z = 0.58;
  k.box(oneFlag, GOLD_BRIGHT, 0, 0, 0, 0.22, 0.08, 0.036);

  // Backdrop sunrise rays and sports ornamentation behind team (z < -1.7)
  const sunPivot = k.group(root, 0, 1.05, -2.18);
  const sunFace = k.group(sunPivot, 0, 0, 0);
  sunFace.rotation.x = Math.PI / 2;
  k.tube(sunFace, GOLD, 0, 0, 0, 2.35, 0.09, 2.35);

  const rays = [];
  const rayAngles = [-1.14, -0.76, -0.38, 0, 0.38, 0.76, 1.14];
  for (let i = 0; i < rayAngles.length; i++) {
    const rayPivot = k.group(root, 0, 1.05, -2.31 - (i % 2) * 0.035);
    rayPivot.rotation.z = rayAngles[i];
    const color = i % 2 === 0 ? GOLD_BRIGHT : CHERRY_BRIGHT;
    k.box(rayPivot, color, 0, 2.15, 0, 0.32, 2.2, 0.05);
    rays.push({ pivot: rayPivot, angle: rayAngles[i], index: i });
  }

  const haloPivot = k.group(root, 0, 2.55, -2.0);
  const haloTilt = k.group(haloPivot, 0, 0, 0);
  haloTilt.rotation.x = Math.PI / 2;
  k.ring(haloTilt, TEAL_BRIGHT, 0, 0, 0, 1.45, 0.075);

  const stars = [];
  const starSpecs = [
    { x: 0, y: 4.12, size: 0.3, color: GOLD_BRIGHT, phase: 0 },
    { x: -3.25, y: 3.05, size: 0.26, color: TEAL_BRIGHT, phase: 1.9 },
    { x: 3.25, y: 3.05, size: 0.26, color: TEAL_BRIGHT, phase: 3.8 },
  ];
  for (const spec of starSpecs) {
    const starPivot = k.group(root, spec.x, spec.y, -1.92);
    k.box(starPivot, spec.color, 0, 0, 0, spec.size, spec.size, 0.08);
    stars.push({ pivot: starPivot, x: spec.x, y: spec.y, phase: spec.phase });
  }

  function popEase(u) {
    const c = u < 0 ? 0 : u > 1 ? 1 : u;
    const inv = 1 - c;
    return 1 - inv * inv * (1 - 2.2 * c);
  }

  function pose(t, s) {
    const time = typeof t === 'number' && Number.isFinite(t) ? t : 0;
    const rawEntry = s && typeof s.entry === 'number' && Number.isFinite(s.entry) ? s.entry : 1;
    const entry = rawEntry < 0 ? 0 : rawEntry > 1 ? 1 : rawEntry;

    const sunE = popEase(entry * 1.25);
    sunPivot.visible = sunE > 0.01;
    const sunPulse = 1 + Math.sin(time * 2.1) * 0.025 * entry;
    sunPivot.position.set(0, 0.55 + 0.5 * sunE, -2.18);
    sunPivot.rotation.set(0, 0, 0);
    sunPivot.scale.setScalar(Math.max(0.001, sunE * sunPulse));

    for (let i = 0; i < rays.length; i++) {
      const r = rays[i];
      const distFromCenter = Math.abs(i - 3);
      const local = (entry - distFromCenter * 0.09) / 0.65;
      const e = popEase(local);
      const shimmer = 1 + Math.sin(time * 2.8 + i * 0.9) * 0.055 * entry;
      r.pivot.visible = e > 0.01;
      r.pivot.position.set(0, 1.05, -2.31 - (i % 2) * 0.035);
      r.pivot.rotation.set(0, 0, r.angle + Math.sin(time * 1.4 + i) * 0.022 * entry);
      r.pivot.scale.set(Math.max(0.001, 0.55 + 0.45 * e), Math.max(0.001, e * shimmer), 1);
    }

    const haloE = popEase((entry - 0.18) / 0.72);
    haloPivot.visible = haloE > 0.01;
    haloPivot.position.set(0, 2.25 + 0.3 * haloE + Math.sin(time * 1.5) * 0.04 * entry, -2.0);
    haloPivot.rotation.set(0, 0, Math.sin(time * 0.8) * 0.05 * entry);
    haloPivot.scale.setScalar(Math.max(0.001, haloE));

    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      const e = popEase((entry - 0.32 - i * 0.08) / 0.52);
      const twinkle = 1 + Math.sin(time * 3.4 + st.phase) * 0.12 * entry;
      st.pivot.visible = e > 0.01;
      st.pivot.position.set(st.x, st.y + Math.sin(time * 2.0 + st.phase) * 0.07 * entry, -1.92);
      st.pivot.rotation.set(0, time * 1.25 + st.phase, Math.PI / 4 + Math.sin(time * 1.7 + st.phase) * 0.14);
      st.pivot.scale.setScalar(Math.max(0.001, e * twinkle));
    }

    const tailE = popEase(entry * 1.15);
    for (let i = 0; i < ribbonTails.length; i++) {
      const rt = ribbonTails[i];
      const sway = Math.sin(time * 3.2 + rt.phase) * rt.amp * entry;
      const lift = Math.cos(time * 2.4 + rt.phase) * 0.08 * entry;
      rt.pivot.visible = tailE > 0.01;
      rt.pivot.rotation.set(0.06 + lift, 0, rt.side * 0.08 + sway);
      rt.pivot.scale.set(1, Math.max(0.001, tailE), 1);
    }
  }

  return { root, pose };
}
