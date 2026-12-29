import { group as G, shape as S } from './tour.js';

const H = Math.PI / 2,
  P = Math.PI;

export function duo(parent, id) {
  const root = G(parent);

  if (!id) {
    const h1 = S(root, '#ccff00', 0, 0.16, 0, 2.2, 2.2, 0.32, 2);
    const h2 = S(root, '#38f0ff', 0, 0.56, 0, 1.5, 1.5, 0.26, 2);
    h1.rotation.x = h2.rotation.x = H;

    const rig = G(root, 0, 2.7, 0);
    S(rig, '#56b881', 0, 0.05, 0.15, 2.7, 2.45, 3.6, 1);
    S(rig, '#64cc8e', 0, 0.62, 1.3, 2.2, 1.45, 1.8, 1);
    S(rig, '#dce8a8', 0, -0.78, 0.25, 2.1, 1.1, 2.8, 1);
    const brain = S(rig, '#ff4d88', 0.55, 1.18, 0.72, 0.9, 0.7, 0.9, 1);
    S(rig, '#240c24', 0, -0.18, 1.82, 1.95, 0.52, 0.75, 0);

    for (let i = 0; i < 5; i++) {
      const m = S(
        rig,
        '#1e1226',
        -0.72 + i * 0.35,
        0.95 - (i & 1) * 0.08,
        1.92 - Math.abs(i - 2) * 0.18,
        0.36,
        0.09,
        0.09,
        0,
      );
      m.rotation.z = i & 1 ? 0.52 : -0.52;
    }

    const eyes = [];
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1,
        dy = i ? -0.08 : 0;
      S(rig, '#1b0e24', s * 0.86, 0.56 + dy, 1.85, 0.66, 0.66, 0.42, 1);
      const e = S(
        rig,
        '#ccff00',
        s * 0.9,
        0.56 + dy,
        1.98,
        i ? 0.44 : 0.58,
        i ? 0.36 : 0.62,
        i ? 0.42 : 0.48,
        1,
      );
      S(rig, '#120a18', s * 0.92, 0.56 + (i ? -0.04 : 0.06), 2.18, 0.18, 0.18, 0.12, 1);
      const b = S(rig, '#2b5c42', s * 0.88, 0.92 + (i ? -0.12 : 0), 1.95, 0.68, 0.16, 0.24, 0);
      b.rotation.z = i ? 0.38 : 0.24;
      eyes.push(e);
    }

    for (let i = 0; i < 4; i++) {
      const m = S(
        rig,
        '#f6ffe0',
        -0.66 + i * 0.44,
        -0.16,
        2.08 - Math.abs(i - 1.5) * 0.1,
        0.26,
        0.44 + (i & 1) * 0.14,
        0.24,
        3,
      );
      m.rotation.x = P;
      m.rotation.z = (i - 1.5) * 0.14;
    }

    const jaw = G(rig, 0, -0.45, 1.05);
    S(jaw, '#4ca673', 0, -0.22, 0.62, 2.1, 0.68, 1.65, 1);
    const tongue = S(jaw, '#ff4d88', 0.48, -0.02, 1.25, 0.62, 0.22, 0.92, 1);
    tongue.rotation.set(0.32, 0.28, -0.1);
    for (let i = 0; i < 3; i++) {
      S(jaw, '#f6ffe0', (i - 1) * 0.52, 0.16, 1.18 - Math.abs(i - 1) * 0.12, 0.24, 0.38, 0.24, 3);
    }

    const fins = [];
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1,
        f = G(rig, s * 1.22, -0.22, 0.28);
      const c = S(f, '#ff6b2b', s * 0.1, 0, 0, 0.78, 0.78, 0.34, 2);
      c.rotation.y = H;
      const bl = S(f, '#48a370', s * 0.85, -0.06, -0.05, 1.45, 0.24, 0.95, 0);
      bl.rotation.z = -s * 0.18;
      const fl = S(f, '#337355', s * 1.32, -0.16, -0.45, 0.75, 0.18, 0.55, 0);
      fl.rotation.set(0, s * 0.4, -s * 0.32);
      const bo = S(f, '#f3ecd2', s * 1.56, -0.12, 0.18, 0.22, 0.72, 0.22, 3);
      bo.rotation.z = -s * H;
      fins.push(f);
    }

    const acc = G(rig, 0, 1.25, 0.45);
    const col = S(acc, '#ffd13b', 0, 0.08, 0, 1.75, 1.75, 0.32, 2);
    col.rotation.x = H;
    const mast = S(acc, '#ff6b2b', -0.2, 0.95, -0.05, 0.14, 1.55, 0.14, 0);
    mast.rotation.z = 0.16;
    S(acc, '#ff3ba7', -0.32, 1.78, -0.05, 0.48, 0.48, 0.48, 1);
    const halo = S(acc, '#38f0ff', -0.32, 1.78, -0.05, 1.15, 1.15, 0.18, 2);
    halo.rotation.set(1.15, 0.35, 0);

    const t1 = G(rig, 0, -0.05, -1.45);
    S(t1, '#48a370', 0, 0, -0.58, 1.38, 1.28, 1.48, 1);
    const df = S(t1, '#337355', 0, 0.78, -0.45, 0.24, 0.95, 0.75, 3);
    df.rotation.x = -0.35;
    const t2 = G(t1, 0, 0, -1.15);
    S(t2, '#3b875e', 0, 0, -0.48, 0.76, 0.72, 1.12, 1);
    S(t2, '#ccff00', 0, 0, -0.45, 0.86, 0.86, 0.24, 2);
    const fluke = G(t2, 0, 0, -0.95);
    const fL = S(fluke, '#56b881', 0.78, 0, -0.35, 1.55, 0.2, 0.95, 0);
    fL.rotation.y = -0.42;
    const fR = S(fluke, '#48a370', -0.72, 0.04, -0.32, 1.35, 0.2, 0.85, 0);
    fR.rotation.y = 0.48;
    const fB = S(fluke, '#f3ecd2', -1.28, 0.05, -0.58, 0.2, 0.65, 0.2, 3);
    fB.rotation.set(0, 0.4, H);

    return {
      root,
      tick(t, phase = 0, wind = 0, broken = 0) {
        fins[0].visible = !(broken & 1);
        fins[1].visible = !(broken & 2);
        acc.visible = !(broken & 4);

        const sp = phase === 1 ? 6 : phase === 2 ? 10 : 3.2;
        const bob = Math.sin(t * sp) * (phase === 1 ? 0.24 : 0.16);
        const hs = 1 + 0.12 * Math.sin(t * 7) + wind * 0.22;
        h1.scale.set(2.2 * hs, 2.2 * hs, 0.32);
        h2.scale.set(1.5 / hs, 1.5 / hs, 0.26);
        h1.rotation.z = t * 1.6;
        h2.rotation.z = -t * 2.4;

        rig.position.y = 2.7 + bob + wind * 0.35 - (phase === 3 ? 0.3 : 0);
        rig.position.z = (phase === 2 ? 0.75 : 0) - wind * 0.55 + Math.sin(t * 40) * wind * 0.08;
        rig.rotation.x =
          -wind * 0.32 +
          (phase === 2 ? 0.22 : 0) +
          (phase === 3 ? Math.sin(t * 6) * 0.32 : Math.sin(t * sp) * 0.08);
        rig.rotation.z =
          (phase === 3 ? Math.cos(t * 5) * 0.38 : Math.sin(t * sp * 0.5) * 0.1) +
          Math.sin(t * 36) * wind * 0.06;

        const bs = 1 + 0.12 * Math.sin(t * 8) + wind * 0.22;
        brain.scale.set(0.9 * bs, 0.7 * bs, 0.9 * bs);
        const es = 1 + 0.08 * Math.sin(t * 9) + wind * 0.28;
        eyes[0].scale.set(0.58 * es, 0.62 * es, 0.48);
        eyes[1].scale.set(0.44 * es, 0.36 * es, 0.42);

        jaw.rotation.x = 0.22 + Math.abs(Math.sin(t * (phase === 2 ? 14 : 3.5))) * 0.35 + wind * 0.55;
        tongue.rotation.z = -0.1 + Math.sin(t * 8) * 0.25;

        for (let i = 0; i < 2; i++) {
          const s = i ? -1 : 1;
          fins[i].rotation.z = s * (Math.sin(t * sp + i * 0.5) * 0.32 - wind * 0.35);
          fins[i].rotation.y = s * (-0.15 - wind * 0.45 + (phase === 2 ? 0.45 : 0));
        }

        t1.rotation.y = Math.sin(t * sp) * (0.28 + wind * 0.2);
        t1.rotation.x = Math.cos(t * sp) * 0.12;
        t2.rotation.y = Math.sin(t * sp - 0.9) * (0.36 + wind * 0.25);
        fluke.rotation.y = Math.sin(t * sp - 1.8) * (0.45 + wind * 0.3);
        halo.rotation.z = t * (2.5 + wind * 8);
        acc.rotation.z = Math.sin(t * 4) * 0.08;
      },
    };
  }

  const pelvis = G(root, 0, 2.05, 0);
  S(pelvis, '#384252', 0, -0.05, 0, 2.1, 0.55, 1.45, 0);

  const hips = [],
    knees = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1,
      hip = G(pelvis, s * 1.02, -0.15, 0);
    S(hip, '#384252', 0, 0, 0, 0.58, 0.58, 0.58, 1);
    S(hip, '#ffcc00', 0, -0.46, 0, 0.44, 0.85, 0.46, 0);
    const kn = G(hip, 0, -0.88, 0);
    S(kn, '#00f0ff', 0, 0, 0, 0.52, 0.46, 0.52, 1);
    S(kn, '#384252', 0, -0.44, 0, 0.38, 0.82, 0.42, 0);
    S(kn, '#ff4d1a', 0, -0.82, 0.22, 0.76, 0.4, 1.25, 0);
    hips.push(hip);
    knees.push(kn);
  }

  const buoy = G(pelvis, 0, 0.42, 0);
  const ring = S(buoy, '#ff4d1a', 0, 0, 0, 3.7, 3.7, 2.2, 2);
  ring.rotation.x = H;
  for (let i = 0; i < 4; i++) {
    const a = i * H,
      st = S(buoy, '#ffffff', Math.sin(a) * 1.42, 0, Math.cos(a) * 1.42, 0.52, 0.88, 0.82, 0);
    st.rotation.y = a;
  }

  const shark = G(pelvis, 0, 0.52, 0.05);
  S(shark, '#1f8fff', 0, 0.95, -0.05, 2.45, 2.55, 2.35, 1);
  S(shark, '#eef7ff', 0, 0.72, 0.62, 1.85, 1.95, 1.45, 1);
  const snout = S(shark, '#1f8fff', 0, 1.62, 1.38, 1.85, 1.75, 1.35, 3);
  snout.rotation.x = H + 0.12;
  const dorsal = S(shark, '#1152a8', 0, 2.15, -0.95, 0.32, 1.45, 1.15, 3);
  dorsal.rotation.x = -0.52;
  S(shark, '#c8143b', 0, 0.96, 1.28, 1.62, 0.62, 0.78, 0);

  const brows = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    S(shark, '#fff04d', s * 0.84, 1.68, 1.05, 0.54, 0.54, 0.44, 1);
    S(shark, '#ff1111', s * 0.88, 1.66, 1.24, 0.18, 0.18, 0.14, 1);
    const br = S(shark, '#0c336e', s * 0.82, 1.96, 1.16, 0.76, 0.22, 0.34, 0);
    br.rotation.set(0, s * 0.2, -s * 0.42);
    brows.push(br);
  }

  for (let i = 0; i < 4; i++) {
    const m = S(
      shark,
      '#ffffff',
      -0.54 + i * 0.36,
      1.12,
      1.62 - Math.abs(i - 1.5) * 0.14,
      0.24,
      0.42,
      0.22,
      3,
    );
    m.rotation.x = P;
  }

  const jaw = G(shark, 0, 0.78, 0.85);
  S(jaw, '#eef7ff', 0, -0.18, 0.48, 1.65, 0.48, 1.18, 1);
  for (let i = 0; i < 3; i++) {
    S(jaw, '#ffffff', (i - 1) * 0.42, 0.12, 0.88 - Math.abs(i - 1) * 0.1, 0.22, 0.38, 0.22, 3);
  }

  const tail = G(pelvis, 0, 0.45, -1.55);
  const tStem = S(tail, '#1f8fff', 0, 0.1, -0.45, 0.72, 1.15, 0.68, 3);
  tStem.rotation.x = -H + 0.2;
  const tailFin = G(tail, 0, 0.25, -0.95);
  const tUp = S(tailFin, '#1152a8', 0, 0.68, -0.35, 0.22, 1.45, 0.75, 3);
  tUp.rotation.x = -0.45;
  const tDn = S(tailFin, '#1f8fff', 0, -0.42, -0.22, 0.2, 0.85, 0.55, 3);
  tDn.rotation.x = P + 0.45;

  const fins = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1,
      f = G(shark, s * 1.18, 0.78, 0.18);
    const c = S(f, '#ffcc00', s * 0.14, 0, 0, 0.68, 0.68, 0.28, 2);
    c.rotation.y = H;
    const bl = S(f, '#1f8fff', s * 0.92, -0.1, -0.05, 0.34, 1.75, 0.92, 3);
    bl.rotation.z = -s * (H + 0.22);
    const ri = S(f, '#1152a8', s * 0.65, 0.05, -0.22, 0.95, 0.18, 0.42, 0);
    ri.rotation.z = -s * 0.25;
    fins.push(f);
  }

  const acc = G(shark, 0, 2.25, 0.32);
  S(acc, '#384252', 0, 0.1, 0, 0.86, 0.28, 0.86, 0);
  S(acc, '#ff2442', 0, 0.55, 0, 0.76, 0.72, 0.76, 1);
  const siren = S(acc, '#ffe135', 0, 0.96, 0, 1.25, 0.18, 0.24, 0);
  const star = S(acc, '#ff3ea5', 0.48, -0.05, 0.55, 0.58, 0.58, 0.22, 2);
  star.rotation.set(0, 0.45, 0.3);

  return {
    root,
    tick(t, phase = 0, wind = 0, broken = 0) {
      fins[0].visible = !(broken & 1);
      fins[1].visible = !(broken & 2);
      acc.visible = !(broken & 4);

      const sp = phase === 1 ? 8.5 : phase === 2 ? 11 : phase === 3 ? 6 : 3.6;
      const st = phase === 1 ? 0.58 : phase === 2 ? 0.35 : phase === 3 ? 0.45 : 0.16;

      for (let i = 0; i < 2; i++) {
        const p = t * sp + i * P;
        hips[i].rotation.x = -Math.sin(p) * st - wind * 0.35;
        knees[i].rotation.x = Math.max(0, Math.cos(p)) * st * 1.15 + wind * 0.7;
      }

      pelvis.position.y = 2.05 + Math.abs(Math.sin(t * sp)) * (phase === 1 ? 0.22 : 0.08) - wind * 0.28;
      pelvis.position.z = (phase === 2 ? 0.7 : 0) - wind * 0.45 + Math.sin(t * 45) * wind * 0.07;
      pelvis.rotation.z =
        Math.sin(t * sp) * (phase === 1 ? 0.12 : 0.05) + (phase === 3 ? Math.sin(t * 7) * 0.35 : 0);
      pelvis.rotation.y = Math.cos(t * sp) * (phase === 1 ? 0.16 : 0.06);

      buoy.rotation.x = Math.sin(t * sp * 2) * 0.08;
      buoy.rotation.z = Math.cos(t * sp) * 0.1;

      shark.rotation.x =
        0.08 - wind * 0.28 + (phase === 2 ? 0.32 : 0) + (phase === 3 ? Math.sin(t * 8) * 0.26 : 0);
      shark.rotation.y = Math.sin(t * (phase === 2 ? 12 : 4)) * (0.14 + wind * 0.1);
      jaw.rotation.x = 0.18 + Math.abs(Math.sin(t * (phase === 2 ? 16 : 6))) * 0.42 + wind * 0.52;

      for (let i = 0; i < 2; i++) {
        const s = i ? -1 : 1;
        brows[i].rotation.z = -s * (0.42 + wind * 0.22 + (phase === 2 ? 0.16 : 0));
        fins[i].rotation.z = s * (Math.sin(t * (sp + 3) + i * P) * 0.38 + wind * 0.32);
        fins[i].rotation.y = s * (Math.cos(t * sp) * 0.25 - wind * 0.45 + (phase === 2 ? 0.55 : 0));
      }

      tail.rotation.y = Math.sin(t * (sp + 2)) * (0.45 + wind * 0.25);
      tailFin.rotation.y = Math.sin(t * (sp + 2) - 1) * 0.5;
      siren.rotation.y = t * (7 + wind * 16);
      star.rotation.z = 0.3 + Math.sin(t * 5) * 0.15;
    },
  };
}
