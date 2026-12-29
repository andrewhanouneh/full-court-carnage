import { group as G, shape as S } from './tour.js';

export function duo(parent, id) {
  const root = G(parent, 0, 0, 0);
  const PI = Math.PI,
    HPI = PI * 0.5;

  if (!id) {
    const body = G(root, 0, 3.17, 0);
    const pulses = [],
      eyes = [],
      tL = [],
      tR = [],
      legs = [];

    for (let s = -1; s <= 1; s += 2) {
      S(body, '#ff5ca8', s * 0.84, 0.35, -0.05, 2.05, 2.25, 2.35, 1);
      S(body, '#d63384', s * 0.58, -0.62, -0.92, 1.1, 0.95, 1.0, 1);
      for (let i = 0; i < 5; i++) {
        const a = -0.95 + i * 0.48;
        const m = S(
          body,
          i % 2 ? '#ff8ec7' : '#e84393',
          s * (1.26 - Math.abs(a) * 0.32),
          0.48 + Math.cos(a) * 0.92,
          Math.sin(a) * 0.95,
          0.95,
          0.68,
          0.88,
          1,
        );
        m.rotation.z = -s * (0.25 + i * 0.08);
      }
    }
    S(body, '#b51763', 0, -1.04, -0.2, 1.15, 0.95, 1.05, 3).rotation.x = PI;

    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? 1 : -1,
        top = i < 2 ? 1 : -1;
      const ng = G(body, s * (top > 0 ? 1.54 : 1.32), top > 0 ? 0.92 : -0.08, top > 0 ? 0.38 : -0.55);
      S(ng, i % 2 ? '#00f5ff' : '#ffee00', 0, 0, 0, 0.36, 0.36, 0.36, 1);
      pulses.push(ng);
    }

    const mouth = G(body, 0, -0.34, 1.06);
    S(mouth, '#2d0618', 0, 0, 0, 2.05, 0.82, 0.46, 1);
    for (let i = 0; i < 5; i++) {
      const d = i - 2;
      const th = S(mouth, '#fff8dc', d * 0.34, 0.25 - Math.abs(d) * 0.03, 0.16, 0.22, 0.34, 0.16, 3);
      th.rotation.x = PI;
      th.rotation.z = d * 0.12;
    }
    for (let i = 0; i < 3; i++) {
      S(mouth, '#fff8dc', (i - 1) * 0.46, -0.25, 0.14, 0.22, 0.3, 0.16, 3);
    }
    const tongue = G(mouth, 0, -0.18, 0.18);
    S(tongue, '#ff1744', 0, -0.05, 0.18, 0.72, 0.24, 0.62, 1);

    for (let s = -1; s <= 1; s += 2) {
      const eg = G(body, s * 0.72, 0.56, 1.08);
      S(eg, '#ffffff', 0, 0, 0, 0.72, 0.72, 0.55, 1);
      S(eg, '#76ff03', 0, 0, 0.22, 0.38, 0.38, 0.2, 1);
      S(eg, '#111111', 0, 0, 0.31, 0.16, 0.16, 0.1, 1);
      eyes.push(eg);
      S(body, '#9e1354', s * 0.72, 0.98, 1.24, 0.78, 0.16, 0.24, 0).rotation.z = -s * 0.24;
    }

    const specs = G(body, 0, 0.56, 1.48);
    S(specs, '#ffd600', 0, 0.08, 0, 0.52, 0.16, 0.18, 0);
    for (let s = -1; s <= 1; s += 2) {
      S(specs, '#1a1b30', s * 0.74, 0, 0, 1.05, 1.05, 0.28, 2);
      S(specs, '#1a1b30', s * 1.26, 0.04, -0.65, 0.12, 0.14, 1.35, 0);
    }

    const crown = G(body, 0, 1.48, -0.05);
    S(crown, '#ffd600', 0, 0, 0, 2.0, 2.0, 0.24, 2).rotation.x = HPI;
    for (let i = 0; i < 3; i++) {
      const ang = i * 2.0944 + 0.52;
      const cx = Math.cos(ang) * 0.72,
        cz = Math.sin(ang) * 0.72;
      const st = S(crown, '#1a1b30', cx, 0.42, cz, 0.18, 0.85, 0.18, 3);
      st.rotation.z = -cx * 0.32;
      st.rotation.x = cz * 0.32;
      const ng = G(crown, cx * 1.18, 0.86, cz * 1.18);
      S(ng, i === 1 ? '#ffee00' : '#00f5ff', 0, 0, 0, 0.44, 0.44, 0.44, 1);
      pulses.push(ng);
    }

    const armL = G(body, 1.54, -0.2, 0.08);
    const armR = G(body, -1.54, -0.2, 0.08);
    for (let side = 0; side < 2; side++) {
      const s = side ? -1 : 1,
        arr = side ? tR : tL;
      let p = side ? armR : armL;
      for (let j = 0; j < 3; j++) {
        const jg = G(p, j ? s * 0.42 : s * 0.14, j ? -0.56 : -0.1, 0);
        const sz = 0.68 - j * 0.14;
        S(jg, j % 2 ? '#e84393' : '#ff77ba', s * 0.18, -0.28, 0, sz, 0.82, sz, 1);
        arr.push(jg);
        p = jg;
      }
      S(p, '#76ff03', s * 0.26, -0.68, 0, 0.34, 0.52, 0.34, 3).rotation.x = PI;
    }

    for (let k = 0; k < 2; k++) {
      let p = G(body, (k ? 1 : -1) * 0.72, -1.05, -0.15);
      for (let j = 0; j < 3; j++) {
        const jg = G(p, 0, j ? -0.68 : 0, 0);
        const sz = 0.66 - j * 0.12;
        S(jg, j === 2 ? '#b51763' : '#e84393', 0, -0.34, 0, sz, 0.84, sz, 1);
        legs.push(jg);
        p = jg;
      }
    }

    return {
      root,
      tick(t, phase, wind, broken) {
        const ph = phase | 0,
          w = wind,
          spd = 2.2 + ph * 1.1;
        const sh = w > 0.05 ? Math.sin(t * 36) * w : 0;
        armL.visible = !(broken & 1);
        armR.visible = !(broken & 2);
        crown.visible = !(broken & 4);

        const bob = Math.sin(t * spd) * 0.2;
        body.position.y = 3.17 + bob - w * 0.42;
        body.rotation.x = 0.08 + Math.sin(t * spd * 0.5) * 0.08 + w * 0.34;
        body.rotation.y = Math.sin(t * (1.2 + ph * 0.5)) * (0.22 + ph * 0.05) * (1 - w * 0.7);
        body.rotation.z = Math.sin(t * spd * 0.7) * 0.08 + sh * 0.09;
        const sq = Math.sin(t * spd * 2) * 0.03;
        body.scale.set(1 + w * 0.14 + sq, 1 - w * 0.12 - sq, 1 + w * 0.12);

        mouth.scale.y = 0.9 + ph * 0.12 + w * 0.55 + Math.sin(t * spd * 2.2) * 0.12;
        tongue.rotation.x = 0.2 + Math.sin(t * (6 + ph * 3)) * 0.36;
        tongue.rotation.z = Math.sin(t * (4 + ph * 2)) * 0.24;

        specs.position.y = 0.56 + Math.abs(Math.sin(t * spd)) * 0.05 - w * 0.07;
        specs.rotation.z = Math.sin(t * spd * 0.8) * 0.06;
        for (let i = 0; i < 2; i++) {
          const s = i ? 1 : -1;
          eyes[i].rotation.y = Math.sin(t * (3.2 + ph * 1.8) + i * 1.3) * 0.32 - s * w * 0.25;
          eyes[i].rotation.x = Math.cos(t * (2.5 + ph * 1.4) + i) * 0.18;
        }

        crown.rotation.y = t * (0.8 + ph * 0.6) + w * 1.8;
        for (let i = 0; i < pulses.length; i++) {
          const p =
            0.82 + (0.32 + w * 0.58 + ph * 0.08) * (0.5 + 0.5 * Math.sin(t * (5 + ph * 2.5) + i * 1.15));
          pulses[i].scale.set(p, p, p);
        }

        for (let j = 0; j < 3; j++) {
          const fl = Math.sin(t * (spd + 1.2) - j * 0.9) * (0.28 + ph * 0.07);
          const fr = Math.sin(t * (spd + 1.2) - j * 0.9 + 1.6) * (0.28 + ph * 0.07);
          tL[j].rotation.z = (j ? 0.12 : 0.2) + fl + w * (j ? 0.24 : 0.72);
          tL[j].rotation.x = Math.cos(t * spd - j) * 0.24 - w * 0.38;
          tR[j].rotation.z = -(j ? 0.12 : 0.2) + fr - w * (j ? 0.24 : 0.72);
          tR[j].rotation.x = Math.cos(t * spd - j + 1.2) * 0.24 - w * 0.38;
        }

        for (let k = 0; k < 2; k++) {
          const s = k ? 1 : -1;
          for (let j = 0; j < 3; j++) {
            const g = legs[k * 3 + j];
            g.rotation.z = s * (0.08 + w * 0.14) + Math.sin(t * spd - j * 0.8 + k * 2.1) * 0.22;
            g.rotation.x = Math.cos(t * spd * 0.9 - j * 0.7 + k) * 0.18 - (j === 0 ? w * 0.2 : -w * 0.18);
          }
        }
      },
    };
  }

  const casters = [],
    spins = [],
    brows = [];
  for (let i = 0; i < 4; i++) {
    const wx = (i % 2 ? 1 : -1) * 1.18,
      wz = i < 2 ? 1.08 : -1.08;
    const cg = G(root, wx, 0.48, wz);
    cg.rotation.y = HPI;
    S(cg, '#b9c8d4', 0, 0.34, 0, 0.24, 0.44, 0.36, 0);
    const sp = G(cg, 0, 0, 0);
    S(sp, '#1d2028', 0, 0, 0, 0.96, 0.96, 0.38, 2);
    S(sp, '#eef5fa', 0, 0, 0, 0.56, 0.16, 0.42, 0);
    casters.push(cg);
    spins.push(sp);
  }

  S(root, '#e52521', 0, 0.98, 1.24, 2.65, 0.24, 0.28, 0);
  S(root, '#b9c8d4', 0, 0.96, -1.12, 2.5, 0.18, 0.18, 0);
  for (let s = -1; s <= 1; s += 2) {
    S(root, '#dbe6ee', s * 1.18, 0.96, 0, 0.18, 0.18, 2.55, 0);
    S(root, '#eef5fa', s * 1.18, 1.68, -1.12, 0.2, 1.55, 0.2, 0).rotation.x = -0.14;
  }

  const cart = G(root, 0, 2.68, 0);
  S(cart, '#c5d3de', 0, -1.06, 0, 2.55, 0.18, 2.35, 0);
  S(cart, '#e52521', 0, 1.06, 1.22, 2.86, 0.22, 0.22, 0);
  S(cart, '#eef5fa', 0, 1.14, -1.22, 2.86, 0.2, 0.2, 0);
  S(cart, '#e52521', 0, 1.44, -1.52, 2.85, 0.26, 0.26, 0);
  S(cart, '#ffd500', 0, -0.94, 1.28, 1.15, 0.55, 0.16, 2);

  for (let s = -1; s <= 1; s += 2) {
    S(cart, '#eef5fa', s * 1.36, 1.1, 0, 0.18, 0.18, 2.55, 0).rotation.x = 0.03;
    S(cart, '#eef5fa', s * 1.32, 0, 1.18, 0.18, 2.15, 0.18, 0).rotation.z = -s * 0.05;
    S(cart, '#d7e3ec', s * 1.32, 0, 0, 0.11, 0.12, 2.42, 0);
    S(cart, '#c5d3de', s * 0.6, 0.04, -1.18, 0.12, 2.15, 0.12, 0);
    S(cart, '#eef5fa', s * 1.32, 1.28, -1.36, 0.16, 0.48, 0.16, 0).rotation.x = -0.68;
    for (let z = -0.45; z <= 0.45; z += 0.9) {
      S(cart, '#d7e3ec', s * 1.3, 0, z, 0.11, 2.1, 0.11, 0);
    }
    const bg = G(cart, s * 0.58, 0.54, 1.3);
    bg.rotation.z = -s * 0.2;
    S(bg, '#141824', 0, 0, 0, 0.96, 0.44, 0.24, 0);
    S(bg, '#ffea00', -s * 0.08, -0.05, 0.12, 0.42, 0.18, 0.1, 1);
    brows.push(bg);
  }

  const jaw = G(cart, 0, -0.34, 1.24);
  S(jaw, '#181c24', 0, 0, 0, 1.85, 0.68, 0.3, 0);
  for (let i = -1; i <= 1; i++) {
    S(jaw, i ? '#ffd500' : '#ffffff', i * 0.48, 0.04, 0.14, 0.36, 0.42, 0.14, 0);
  }
  const cigar = G(jaw, 0.78, -0.1, 0.14);
  cigar.rotation.y = 0.42;
  S(cigar, '#7c4722', 0, 0, 0.35, 0.18, 0.18, 0.72, 0);
  S(cigar, '#ff4500', 0, 0, 0.74, 0.2, 0.2, 0.16, 1);

  const hat = G(cart, 0, 1.44, 0.05);
  S(hat, '#222034', 0, 0, 0, 3.25, 0.2, 3.05, 1);
  S(hat, '#2e2b45', 0, 0.62, -0.04, 1.88, 1.18, 1.92, 0);
  S(hat, '#e52521', 0, 0.24, -0.04, 1.96, 0.26, 2.0, 0);
  const fth = S(hat, '#00e5ff', -0.95, 0.85, 0.22, 0.22, 0.95, 0.16, 3);
  fth.rotation.z = 0.42;
  fth.rotation.x = 0.18;

  const armL = G(cart, 1.5, 0.22, 0.08);
  S(armL, '#eef5fa', 0, 0, 0, 0.66, 0.66, 0.66, 1);
  S(armL, '#b9c8d4', 0.44, -0.2, 0.08, 0.84, 0.34, 0.34, 0);
  const elbL = G(armL, 0.78, -0.32, 0.12);
  S(elbL, '#eef5fa', 0.1, -0.1, 0.46, 0.36, 0.36, 0.92, 0);
  S(elbL, '#ffb300', 0.1, -0.1, 0.92, 0.52, 0.52, 0.26, 0);
  const jawA = G(elbL, 0.1, 0.04, 1.04);
  S(jawA, '#ff3d00', 0, 0.12, 0.44, 0.32, 0.9, 0.22, 3).rotation.x = HPI;
  const jawB = G(elbL, 0.1, -0.24, 1.04);
  S(jawB, '#ff3d00', 0, -0.12, 0.44, 0.32, 0.9, 0.22, 3).rotation.x = HPI;

  const armR = G(cart, -1.5, 0.22, 0.08);
  S(armR, '#eef5fa', 0, 0, 0, 0.66, 0.66, 0.66, 1);
  S(armR, '#b9c8d4', -0.44, -0.2, 0.08, 0.84, 0.34, 0.34, 0);
  const elbR = G(armR, -0.78, -0.32, 0.12);
  S(elbR, '#eef5fa', -0.1, -0.1, 0.42, 0.36, 0.36, 0.84, 0);
  const mag = G(elbR, -0.1, -0.1, 0.92);
  S(mag, '#e52521', 0, 0, 0.08, 1.15, 0.42, 0.36, 0);
  for (let s = -1; s <= 1; s += 2) {
    S(mag, '#e52521', s * 0.44, 0, 0.52, 0.28, 0.4, 0.72, 0);
    S(mag, '#f4f9fc', s * 0.44, 0, 0.98, 0.3, 0.42, 0.28, 0);
  }

  return {
    root,
    tick(t, phase, wind, broken) {
      const ph = phase | 0,
        w = wind,
        spd = 2.6 + ph * 1.2;
      const sh = w > 0.05 ? Math.sin(t * 34) * w : 0;
      armL.visible = !(broken & 1);
      armR.visible = !(broken & 2);
      hat.visible = !(broken & 4);

      cart.position.y = 2.68 + Math.abs(Math.sin(t * spd)) * 0.16 - w * 0.32;
      cart.rotation.x = -0.04 + Math.sin(t * spd) * 0.06 - w * 0.26;
      cart.rotation.y = Math.sin(t * (1.1 + ph * 0.4)) * 0.16 * (1 - w * 0.8);
      cart.rotation.z = Math.sin(t * spd * 0.5) * (0.1 + ph * 0.03) + sh * 0.06;

      const rot = t * (3.5 + ph * 2.2) + w * 4;
      for (let i = 0; i < 4; i++) {
        spins[i].rotation.z = rot;
        casters[i].rotation.y = HPI + (i < 2 ? Math.sin(t * (7 + ph * 3) + i * 2.1) * (0.28 + ph * 0.08) : 0);
      }

      brows[0].rotation.z = 0.2 + ph * 0.06 + w * 0.16;
      brows[1].rotation.z = -0.2 - ph * 0.06 - w * 0.16;
      jaw.position.y = -0.34 - w * 0.16 - Math.abs(Math.sin(t * spd * 1.5)) * 0.06;
      jaw.rotation.x = 0.04 + w * 0.3 + Math.sin(t * spd * 2) * 0.06;
      cigar.rotation.z = 0.16 + Math.sin(t * (5 + ph * 2)) * 0.14;

      hat.position.y = 1.44 + Math.max(0, Math.sin(t * spd - 0.5)) * 0.14 + w * 0.22;
      hat.rotation.x = 0.08 + w * 0.34;
      hat.rotation.z = -0.14 + Math.sin(t * spd * 0.5) * 0.08;

      armL.rotation.x = Math.sin(t * spd) * 0.28 - w * 0.95;
      armL.rotation.z = 0.12 + Math.cos(t * spd * 0.5) * 0.12 + w * 0.35;
      elbL.rotation.x = -0.2 - Math.sin(t * spd) * 0.22 - w * 0.45;
      const snap = 0.12 + Math.abs(Math.sin(t * (5 + ph * 3))) * (0.34 + w * 0.35);
      jawA.rotation.x = -snap;
      jawB.rotation.x = snap;

      armR.rotation.x = -Math.sin(t * spd) * 0.28 - w * 0.55;
      armR.rotation.z = -0.12 - Math.cos(t * spd * 0.5) * 0.12 - w * 0.28;
      elbR.rotation.y = 0.15 + w * 0.35;
      mag.rotation.z = Math.sin(t * (4 + ph * 4)) * (0.22 + w * 0.6) + sh * 0.25;
      mag.position.z = 0.92 + w * 0.24;
    },
  };
}
