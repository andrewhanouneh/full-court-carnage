import { group as G, shape as S } from './tour.js';

const { sin, cos, abs, max, PI } = Math;
const R = (m, x = 0, y = 0, z = 0) => (m.rotation.set(x, y, z), m);

export function duo(parent, id) {
  const root = G(parent);

  if (!id) {
    const body = G(root, 0, 2.45, 0);
    S(body, '#2bb656', 0, 0.05, 0, 2.3, 2.15, 2.45, 1);
    S(body, '#b8eb63', 0, -0.15, 0.52, 1.65, 1.65, 1.5, 1);
    for (let i = 0; i < 2; i++) {
      R(S(body, '#146b32', 0, 0.95 - i * 0.42, -0.55 - i * 0.58, 0.36, 0.58, 0.36, 3), -0.55 - i * 0.35);
    }

    S(body, '#f8f9fa', 0, -0.22, 1.2, 1.56, 1.88, 0.16);
    for (let s = -1; s <= 1; s += 2) {
      S(body, '#e63946', s * 0.46, -0.22, 1.26, 0.15, 1.84, 0.08);
    }
    S(body, '#e63946', 0, -0.68, 1.3, 0.92, 0.46, 0.12);
    S(body, '#ffd166', 0.36, 0.34, 1.3, 0.44, 0.24, 0.08);
    R(S(body, '#e63946', 0, 0.82, 0.94, 1.25, 0.95, 0.24, 2), 0.78);

    const neck = G(body, 0, 0.92, 0.72);
    S(neck, '#2bb656', 0, 0.35, 0.18, 1.12, 1.18, 1.1, 1);

    const head = G(neck, 0, 0.74, 0.46);
    S(head, '#2bb656', 0, 0.22, 0.64, 1.66, 1.08, 2.08);
    S(head, '#2bb656', 0, 0.3, 1.55, 1.42, 0.76, 0.58, 1);
    for (let s = -1; s <= 1; s += 2) {
      S(head, '#ffffff', s * 0.68, 0.62, 0.52, 0.52, 0.54, 0.48, 1);
      S(head, '#111111', s * 0.74, 0.62, 0.74, 0.24, 0.28, 0.18, 1);
      R(S(head, '#146b32', s * 0.65, 0.93, 0.58, 0.58, 0.16, 0.48), 0, 0, -s * 0.34);
    }
    for (let i = -1; i <= 1; i++) {
      R(S(head, '#fffdf0', i * 0.52, -0.38, 1.45 - abs(i) * 0.28, 0.22, 0.36, 0.22, 3), PI);
    }

    const crown = G(head, 0, 0.86, 0.22);
    S(crown, '#e63946', 0, 0.04, 0, 1.28, 0.22, 1.36);
    S(crown, '#ffffff', 0, 0.44, 0, 1.12, 0.66, 1.28);
    S(crown, '#ffd166', 0, 0.44, 0.66, 0.34, 0.34, 0.14, 1);

    const jaw = G(head, 0, -0.32, 0.05);
    S(jaw, '#80d957', 0, -0.18, 0.74, 1.4, 0.4, 1.78);
    S(jaw, '#ff5d8f', 0, 0.04, 0.78, 0.84, 0.2, 1.18, 1);
    for (let s = -1; s <= 1; s += 2) {
      S(jaw, '#fffdf0', s * 0.48, 0.12, 1.4, 0.18, 0.3, 0.18, 3);
    }

    const arms = [];
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      const a = G(body, s * 1.28, 0.36, 0.88);
      R(S(a, '#2bb656', s * 0.16, -0.16, 0.34, 0.34, 0.32, 0.74), 0.25, s * 0.18);
      for (let c = -1; c <= 1; c += 2) {
        R(S(a, '#fffdf0', s * 0.18 + c * 0.1, -0.26, 0.74, 0.12, 0.26, 0.12, 3), 1.4);
      }
      arms.push(a);
    }

    const legs = [],
      shins = [],
      feet = [];
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      const lg = G(root, s * 1.18, 1.95, -0.15);
      S(lg, '#2bb656', 0, -0.42, 0, 0.96, 1.14, 1.08, 1);
      const sh = G(lg, 0, -0.92, -0.1);
      S(sh, '#2bb656', 0, -0.44, 0.08, 0.56, 0.92, 0.66);
      const ft = G(sh, 0, -0.88, 0.25);
      S(ft, '#2bb656', 0, 0, 0.14, 0.96, 0.3, 1.22);
      for (let c = -1; c <= 1; c += 2) {
        R(S(ft, '#fffdf0', c * 0.27, -0.03, 0.78, 0.22, 0.38, 0.22, 3), 1.45);
      }
      legs.push(lg);
      shins.push(sh);
      feet.push(ft);
    }

    const tail = [];
    for (let i = 0; i < 4; i++) {
      const tp = i ? tail[i - 1] : body;
      const tg = G(tp, 0, i ? -0.04 : -0.22, i ? -0.82 + i * 0.08 : -1.05);
      if (i < 3) {
        S(tg, i % 2 ? '#80d957' : '#2bb656', 0, 0, -0.36, 1.15 - i * 0.26, 1.05 - i * 0.24, 1 - i * 0.15, 1);
      } else {
        R(S(tg, '#146b32', 0, 0, -0.42, 0.42, 0.95, 0.42, 3), -PI / 2);
      }
      tail.push(tg);
    }

    return {
      root,
      tick(t, phase, wind, broken) {
        arms[0].visible = !(broken & 1);
        arms[1].visible = !(broken & 2);
        crown.visible = !(broken & 4);

        const w = wind || 0;
        const walk = phase === 0 ? 1 : phase === 1 ? 0.25 : phase === 2 ? 0.35 : 0.15;
        const charge = phase === 1 ? 0.35 + 0.65 * w : phase === 0 ? w * 0.5 : 0;
        const atk = phase === 2 ? 1 : 0;
        const stun = phase === 3 ? 1 : 0;
        const cyc = t * 5.2;
        const s0 = sin(cyc),
          c0 = cos(cyc);

        body.position.y = 2.45 + abs(s0) * 0.18 * walk - charge * 0.32 + atk * 0.12 - stun * 0.24;
        body.position.z = -charge * 0.45 + atk * 0.75 - stun * 0.35;
        body.rotation.x = 0.08 + abs(c0) * 0.06 * walk - charge * 0.38 + atk * 0.48 - stun * 0.42;
        body.rotation.y = s0 * 0.14 * walk + charge * sin(t * 26) * 0.05 + stun * sin(t * 7) * 0.28;
        body.rotation.z = -s0 * 0.09 * walk + stun * sin(t * 6) * 0.22;

        neck.rotation.x = sin(cyc * 2) * 0.14 * walk - charge * 0.34 + atk * 0.22 - stun * 0.2;
        head.rotation.x =
          cos(cyc * 2) * 0.16 * walk -
          charge * 0.25 +
          atk * (0.25 + sin(t * 18) * 0.12) +
          stun * sin(t * 8) * 0.25;
        head.rotation.y = -s0 * 0.12 * walk + stun * cos(t * 7) * 0.42;
        head.rotation.z = stun * sin(t * 9) * 0.32;

        jaw.rotation.x =
          0.12 +
          abs(s0) * 0.16 * walk +
          charge * (0.58 + sin(t * 24) * 0.08) +
          atk * (0.42 + sin(t * 24) * 0.42) +
          stun * (0.35 + sin(t * 11) * 0.18);

        for (let i = 0; i < 2; i++) {
          const dir = i ? -1 : 1;
          arms[i].rotation.x =
            -0.15 +
            sin(cyc + i * PI) * 0.35 * walk -
            charge * (0.55 + sin(t * 28 + i) * 0.25) +
            atk * 0.45 -
            stun * (1.1 + sin(t * 14 + i) * 0.35);
          arms[i].rotation.y = dir * (0.12 + charge * 0.35 + atk * 0.25);

          const ph = cyc + i * PI;
          const sw = sin(ph) * walk;
          const lift = max(0, cos(ph)) * walk;
          legs[i].rotation.x = -sw * 0.52 + (i ? 0.18 : -0.22) * atk + charge * 0.2;
          shins[i].rotation.x = lift * 0.65 + charge * 0.28 + (i ? 0 : 0.22) * atk;
          feet[i].rotation.x = -(legs[i].rotation.x + shins[i].rotation.x) * 0.85;
        }

        const tf = atk ? 15 : charge ? 12 : 5.2;
        const ta = atk ? 0.52 : charge ? 0.16 : stun ? 0.18 : 0.26;
        for (let i = 0; i < 4; i++) {
          tail[i].rotation.y = sin(t * tf - i * 0.72) * ta + charge * 0.36;
          tail[i].rotation.x = -0.04 - charge * 0.1 + atk * 0.12 - stun * 0.22 + cos(t * tf * 0.5 - i) * 0.06;
        }
      },
    };
  }

  const body = G(root, 0, 2.95, 0);
  S(body, '#edf2f7', 0, 0, 0, 2.1, 1.9, 1.56);
  S(body, '#2b59c3', 0, -0.05, 0.8, 1.24, 1.82, 0.12);
  S(body, '#f59f00', 0, -0.58, 0, 2.22, 0.32, 1.68);
  S(body, '#ffd43b', 0, -0.58, 0.88, 0.48, 0.42, 0.16, 2);
  R(S(body, '#5c7cfa', 0, 0.98, 0, 1.32, 1.22, 0.26, 2), PI / 2);

  const head = G(body, 0, 1.42, 0.05);
  S(head, '#ffcca8', 0, 0, 0, 1.24, 1.2, 1.2, 1);
  S(head, '#ff8fab', 0, -0.06, 0.62, 0.24, 0.22, 0.24, 1);
  for (let s = -1; s <= 1; s += 2) {
    S(head, '#ffffff', s * 0.3, 0.16, 0.52, 0.36, 0.4, 0.28, 1);
    S(head, '#111111', s * 0.31, 0.16, 0.66, 0.16, 0.2, 0.12, 1);
    R(S(head, '#ffffff', s * 0.34, -0.24, 0.58, 0.56, 0.22, 0.24, 1), 0, 0, s * 0.28);
  }

  const crown = G(head, 0, 0.52, 0.06);
  R(S(crown, '#ffd43b', 0, 0.28, 0.28, 2.02, 2.15, 1.25, 3), 1.08);
  R(S(crown, '#f08c00', 0, 0.38, -0.68, 1.65, 1.02, 0.26), -0.32);
  for (let i = 0; i < 4; i++) {
    const hs = i % 2 ? -1 : 1;
    S(
      crown,
      '#d97706',
      hs * (i < 2 ? 0.58 : 0.68),
      i < 2 ? 0.32 : 0.56,
      i < 2 ? 0.42 : -0.08,
      0.28,
      0.32,
      0.32,
      1,
    );
  }
  R(S(crown, '#fff3bf', 0, 1.02, -0.14, 0.52, 0.36, 0.52), 0.15, 0.4, -0.15);

  const armL = G(body, 1.48, 0.58, 0.05);
  S(armL, '#5c7cfa', 0.02, 0.12, 0, 0.92, 0.88, 0.92, 1);
  S(armL, '#edf2f7', 0.12, -0.45, 0.18, 0.5, 0.92, 0.52);
  const shd = G(armL, 0.42, -0.62, 0.58);
  shd.rotation.y = 0.32;
  S(shd, '#ffffff', 0, 0.24, 0, 1.66, 1.32, 0.26);
  R(S(shd, '#ffffff', 0, -0.82, 0, 1.66, 0.84, 0.26, 3), 0, 0, PI);
  for (let i = 0; i < 3; i++) {
    const sr = 0.46 - i * 0.05;
    S(
      shd,
      '#1c1f24',
      i === 1 ? 0.46 : -0.42 + i * 0.08,
      i === 2 ? -0.62 : 0.5 - i * 0.16,
      0.11,
      sr,
      sr * 0.85,
      0.12,
      1,
    );
  }
  S(shd, '#ff8fab', 0, -0.1, 0.18, 0.96, 0.56, 0.34, 1);
  for (let s = -1; s <= 1; s += 2) {
    S(shd, '#4a192c', s * 0.22, -0.06, 0.34, 0.14, 0.18, 0.12, 1);
    R(S(shd, '#ffe8cc', s * 0.62, 1.08, 0.02, 0.26, 0.58, 0.26, 3), 0, 0, -s * 0.42);
  }

  const armR = G(body, -1.48, 0.58, 0.05);
  S(armR, '#5c7cfa', -0.02, 0.12, 0, 0.92, 0.88, 0.92, 1);
  S(armR, '#edf2f7', -0.12, -0.45, 0.18, 0.5, 0.92, 0.52);
  const lance = G(armR, -0.18, -0.78, 0.35);
  lance.rotation.x = PI / 2;
  S(lance, '#fab005', 0, 0.05, 0, 1, 0.72, 1, 3);
  S(lance, '#ffffff', 0, 1.08, 0, 0.82, 1.82, 0.82, 1);
  R(S(lance, '#339af0', 0, 1.08, 0, 0.86, 0.86, 0.28, 2), PI / 2);
  S(lance, '#ffffff', 0, 1.98, 0, 0.68, 0.72, 0.68, 3);
  S(lance, '#e7f5ff', 0, 2.38, 0, 0.36, 0.4, 0.36, 1);
  S(lance, '#e03131', 0, 2.7, 0, 0.46, 0.38, 0.46, 3);

  const legs = [],
    knees = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const lg = G(root, s * 0.8, 2, 0);
    S(lg, '#2b59c3', 0, -0.46, 0, 0.68, 0.98, 0.72);
    const kn = G(lg, 0, -0.95, 0);
    S(kn, '#5c7cfa', 0, 0, 0.26, 0.6, 0.56, 0.48, 1);
    S(kn, '#edf2f7', 0, -0.45, 0, 0.6, 0.92, 0.64);
    S(kn, '#364fc7', 0, -0.88, 0.18, 0.74, 0.34, 1.1);
    legs.push(lg);
    knees.push(kn);
  }

  return {
    root,
    tick(t, phase, wind, broken) {
      armL.visible = !(broken & 1);
      armR.visible = !(broken & 2);
      crown.visible = !(broken & 4);

      const w = wind || 0;
      const march = phase === 0 ? 1 : phase === 1 ? 0.25 : phase === 2 ? 0.2 : 0.1;
      const charge = phase === 1 ? 0.35 + 0.65 * w : phase === 0 ? w * 0.5 : 0;
      const atk = phase === 2 ? 1 : 0;
      const stun = phase === 3 ? 1 : 0;
      const cyc = t * 6;
      const s0 = sin(cyc),
        c0 = cos(cyc);

      body.position.y = 2.95 + abs(s0) * 0.16 * march - charge * 0.26 - stun * 0.18;
      body.position.z = -charge * 0.32 + atk * 0.58 - stun * 0.28;
      body.rotation.x = 0.05 + charge * 0.22 + atk * 0.28 - stun * 0.36;
      body.rotation.y = s0 * 0.1 * march + charge * 0.38 - atk * 0.34 + stun * sin(t * 7) * 0.25;
      body.rotation.z = -s0 * 0.07 * march + stun * sin(t * 5.5) * 0.22;

      head.rotation.x =
        abs(c0) * 0.1 * march + charge * 0.16 + atk * 0.12 + stun * (-0.22 + sin(t * 9) * 0.2);
      head.rotation.y = -body.rotation.y * 0.65 + stun * cos(t * 6.5) * 0.35;
      crown.rotation.z = s0 * 0.06 * march + stun * sin(t * 11) * 0.25;

      armL.rotation.x = -0.32 + s0 * 0.36 * march - charge * 0.52 + atk * 0.15 + stun * 0.65;
      armL.rotation.y = -0.12 - charge * 0.48 + atk * 0.35;

      armR.position.z = 0.05 - charge * 0.58 + atk * (0.82 + sin(t * 16) * 0.24);
      armR.rotation.x =
        -0.18 -
        s0 * 0.28 * march -
        charge * (0.22 + sin(t * 30) * 0.04) +
        atk * (0.14 + sin(t * 16) * 0.08) -
        stun * (0.78 + sin(t * 8) * 0.25);
      armR.rotation.z = -stun * 0.28;

      for (let i = 0; i < 2; i++) {
        const ph = cyc + i * PI;
        const sw = sin(ph) * march;
        const lift = max(0, cos(ph)) * march;
        legs[i].rotation.x =
          -sw * 0.62 +
          (i ? 0.28 : -0.32) * atk +
          (i ? -0.15 : 0.2) * charge +
          stun * sin(t * 8 + i * PI) * 0.18;
        knees[i].rotation.x = lift * 0.95 + (i ? 0.22 : 0.35) * charge + (i ? 0.15 : 0.32) * atk;
      }
    },
  };
}
