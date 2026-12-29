import { group as G, shape as S } from './tour.js';

const PI = Math.PI,
  HPI = PI / 2,
  TAU = PI * 2;
const { sin, cos, abs, max } = Math;

function planet(parent) {
  const root = G(parent, 0, 0, 0);
  const feet = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const f = G(root, s * 0.86, 1.05, 0);
    S(f, '#546e7a', 0, -0.34, 0, 0.42, 0.56, 0.42);
    S(f, '#37474f', 0, -0.78, 0.12, 0.86, 0.54, 1.18);
    S(f, '#ff7043', 0, -0.82, 0.68, 0.72, 0.34, 0.28, 1);
    feet.push(f);
  }

  const body = G(root, 0, 2.75, 0);
  S(body, '#1e88e5', 0, 0, 0, 3.26, 3.22, 3.22, 1);

  const conts = [
    [0.85, 0.55, 0.95, 0.78, 0.52, '#43a047'],
    [-0.95, 0.45, 1.05, 0.84, 0.54, '#66bb6a'],
    [1.65, -0.25, 1.15, 0.92, 0.62, '#2e7d32'],
    [-1.75, -0.35, 1.1, 0.86, 0.58, '#4caf50'],
    [2.55, 0.3, 1.3, 1.05, 0.66, '#43a047'],
    [-2.6, -0.2, 1.2, 0.95, 0.64, '#66bb6a'],
    [0.15, 1.18, 1.15, 0.52, 0.95, '#81c784'],
    [0, -1.35, 1.35, 0.48, 1.25, '#e1f5fe'],
    [3.05, -0.85, 0.95, 0.72, 0.55, '#aed581'],
  ];
  for (let i = 0; i < conts.length; i++) {
    const c = conts[i],
      cl = cos(c[1]),
      r = 1.46;
    const m = S(body, c[5], r * cl * sin(c[0]), r * sin(c[1]), r * cl * cos(c[0]), c[2], c[3], c[4], 1);
    m.rotation.set(-c[1] * 0.5, c[0], 0);
  }

  const face = G(body, 0, 0.08, 1.48);
  const pupils = [],
    brows = [],
    lavas = [],
    puffs = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    S(face, '#ffffff', s * 0.56, 0.42, -0.02, 0.58, 0.54, 0.32, 1);
    pupils.push(S(face, '#1a1026', s * 0.56, 0.39, 0.13, 0.22, 0.24, 0.14, 1));
    const lid = S(face, '#1565c0', s * 0.56, 0.59, 0.08, 0.62, 0.22, 0.26);
    lid.rotation.z = i ? -0.18 : 0.08;
    const br = S(face, '#2e7d32', s * 0.58, i ? 0.68 : 0.82, 0.14, 0.68, 0.17, 0.22);
    br.rotation.z = i ? -0.28 : -0.12;
    brows.push(br);

    const v = S(face, '#6d4c41', s * 0.23, -0.02, 0.14, 0.34, 0.46, 0.34, 3);
    v.rotation.set(1.05, 0, -s * 0.22);
    lavas.push(S(face, '#ff5722', s * 0.27, 0.07, 0.28, 0.16, 0.16, 0.16, 1));
    puffs.push(S(face, '#eceff1', s * 0.3, 0.16, 0.34, 0.2, 0.2, 0.2, 1));
  }

  const jaw = G(body, 0, -0.52, 1.38);
  jaw.rotation.z = 0.11;
  S(jaw, '#1b0a2a', 0, 0, 0, 1.44, 0.52, 0.36, 1);
  S(jaw, '#ff4081', 0.26, -0.15, 0.17, 0.44, 0.14, 0.24, 1);
  for (let i = 0; i < 8; i++) {
    const up = i < 5,
      k = up ? i - 2 : i - 6;
    const x = k * (up ? 0.23 : 0.28);
    S(
      jaw,
      i === 3 ? '#ffd54f' : '#ffffff',
      x,
      up ? 0.15 : -0.15,
      0.16 - x * x * 0.18,
      0.17,
      up ? 0.18 : 0.15,
      0.14,
    );
  }

  const arms = [],
    fores = [],
    moons = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const arm = G(body, s * 1.72, 0.05, 0);
    const sh = S(arm, '#ffd54f', 0, 0, 0, 0.72, 0.72, 0.18, 2);
    sh.rotation.y = HPI;
    const fore = G(arm, s * 0.42, -0.1, 0.16);
    S(fore, '#90a4ae', s * 0.08, 0.02, 0.06, 0.34, 0.28, 0.34, 1);
    S(fore, '#b0bec5', s * 0.28, -0.04, 0.24, 0.28, 0.26, 0.28, 1);
    const moon = G(fore, s * 0.48, -0.08, 0.44);
    S(moon, '#cfd8dc', 0, 0, 0, 0.96, 0.96, 0.96, 1);
    S(moon, '#78909c', s * 0.24, 0.18, 0.35, 0.26, 0.24, 0.16, 1);
    S(moon, '#90a4ae', -s * 0.2, -0.22, 0.36, 0.22, 0.2, 0.14, 1);
    S(moon, '#eceff1', 0, 0, 0.44, 0.56, 0.24, 0.22);
    arms.push(arm);
    fores.push(fore);
    moons.push(moon);
  }

  const city = G(body, 0, 1.74, 0);
  const ring = S(city, '#4dd0e1', 0, 0.1, 0, 2.85, 2.85, 0.15, 2);
  ring.rotation.x = HPI;
  S(city, '#ffca28', 0, 0.14, 0, 0.62, 0.48, 0.62, 1);
  const bCols = ['#ffca28', '#ff7043', '#ab47bc', '#26c6da', '#ec407a'];
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5,
      r = 1.28,
      h = 0.5 + (i % 3) * 0.22;
    const x = r * sin(a),
      z = r * cos(a);
    S(city, bCols[i], x, 0.1 + h * 0.5, z, 0.28, h, 0.28);
    if (i < 3) S(city, '#fff59d', x, 0.14 + h + 0.14, z, 0.24, 0.3, 0.24, 3);
  }

  return {
    root,
    tick(t, phase, wind, broken) {
      const spd = 1 + phase * 0.45,
        rage = phase / 3;
      const shk = wind > 0 ? sin(t * 42) * 0.08 * wind : 0;
      arms[0].visible = !(broken & 1);
      arms[1].visible = !(broken & 2);
      city.visible = !(broken & 4);

      const walk = t * 2.2 * spd;
      body.position.y = 2.75 + abs(sin(walk)) * (0.18 + rage * 0.12) - wind * 0.26;
      body.rotation.set(-wind * 0.22, sin(t * 1.1 * spd) * 0.18 + shk, sin(walk) * 0.06);

      for (let i = 0; i < 2; i++) {
        const s = i ? -1 : 1,
          ph = walk + i * PI;
        feet[i].position.y = 1.05 + max(0, sin(ph)) * 0.24;
        feet[i].rotation.x = cos(ph) * 0.22;

        pupils[i].position.x = s * 0.56 + sin(t * 1.7) * 0.08;
        brows[i].position.y = (i ? 0.68 : 0.82) + (i ? -wind * 0.08 : sin(t * 3.1) * 0.05 + wind * 0.05);
        brows[i].rotation.z = (i ? -0.28 - wind * 0.25 : -0.12 + wind * 0.32) + rage * s * 0.12;

        const ls = 1 + wind * 0.45 + abs(sin(t * 7 + i)) * 0.2;
        lavas[i].scale.set(0.16 * ls, 0.16 * ls, 0.16 * ls);
        const p = (t * (1.2 + wind * 2.2) + i * 0.5) % 1;
        const ps = sin(p * PI) * (0.18 + wind * 0.16);
        puffs[i].position.set(s * (0.28 + p * 0.18), 0.12 + p * 0.44, 0.32 + p * 0.42);
        puffs[i].scale.set(ps, ps, ps);

        arms[i].rotation.set(
          -0.22 + sin(walk + i * PI) * 0.42 - wind * 1.25,
          -s * wind * 0.25,
          s * (0.14 + wind * 0.34),
        );
        fores[i].rotation.z = s * sin(walk * 1.5 + i) * 0.24;
        moons[i].rotation.y = t * (2 + phase) * s;
      }

      jaw.rotation.x = 0.06 + wind * 0.42 + abs(sin(t * 2.8 * spd)) * (0.08 + rage * 0.12);
      city.rotation.set(0.12 + wind * 0.16, t * (0.9 + phase * 0.55), sin(t * 1.4) * 0.12);
    },
  };
}

function emperor(parent) {
  const root = G(parent, 0, 0, 0);
  const feet = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const f = G(root, s * 0.9, 0.5, 0);
    S(f, '#f5f7fa', 0, -0.28, 0.14, 0.92, 0.44, 1.32);
    S(f, '#ffc107', 0, -0.05, 0.14, 0.96, 0.11, 1.36);
    feet.push(f);
  }

  const body = G(root, 0, 0.45, 0);
  S(body, '#f5f7fa', 0, 0.55, 0, 1.78, 0.92, 1.68);
  S(body, '#ffc107', 0, 1.02, 0, 2.02, 0.18, 1.92);

  S(body, '#ffffff', 0, 1.52, 0.35, 2.55, 1.45, 2.35, 1);
  const rim = S(body, '#eef3f8', 0, 2.02, 0.35, 2.58, 2.38, 0.38, 2);
  rim.rotation.x = HPI;

  const vortex = G(body, 0, 1.98, 0.35);
  S(vortex, '#0288d1', 0, -0.02, 0, 2.05, 0.16, 1.88, 1);
  const vCols = ['#29b6f6', '#81d4fa', '#4fc3f7', '#e1f5fe'];
  for (let i = 0; i < 4; i++) {
    const a = i * HPI,
      r = 0.34 + i * 0.15;
    const sw = S(vortex, vCols[i], r * cos(a), 0.04, r * sin(a), 0.62 - i * 0.06, 0.1, 0.22, 1);
    sw.rotation.y = -a + 0.55;
  }

  const lid = G(body, 0, 2.16, -0.62);
  S(lid, '#ffffff', 0, 0.08, 1.02, 2.48, 0.2, 2.22, 1);
  S(lid, '#ffd54f', 0, 0.16, 1.02, 1.32, 0.1, 1.18, 1);
  S(lid, '#7e57c2', 0, 0.0, 1.02, 1.95, 0.08, 1.72, 1);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.45;
    const fg = S(lid, '#ffffff', x, -0.1, 1.86 - abs(x) * 0.24, 0.2, 0.3, 0.2, 3);
    fg.rotation.x = PI;
  }

  const tank = G(body, 0, 3.25, -0.95);
  S(tank, '#ffffff', 0, 0, 0, 2.62, 2.02, 1.24);
  S(tank, '#eef3f8', 0, 1.08, 0, 2.86, 0.26, 1.44);
  const handle = G(tank, 1.34, 0.62, 0.24);
  S(handle, '#cfd8dc', 0.24, 0, 0, 0.52, 0.14, 0.14);
  S(handle, '#ffc107', 0.54, 0, 0, 0.22, 0.22, 0.22, 1);
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const cp = S(tank, '#c62828', s * 0.92, -0.45, -0.68, 0.95, 2.35, 0.16);
    cp.rotation.y = s * 0.18;
  }

  const face = G(tank, 0, 0.22, 0.65);
  S(face, '#1a1026', 0, 0.14, 0, 2.05, 0.68, 0.14);
  const eyes = [],
    brows = [],
    stache = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    S(face, '#ff1744', s * 0.52, 0.14, 0.08, 0.54, 0.36, 0.18, 1);
    eyes.push(S(face, '#ffee58', s * 0.52, 0.14, 0.14, 0.24, 0.22, 0.16, 1));
    const br = S(face, '#ffc107', s * 0.52, 0.44, 0.14, 0.78, 0.16, 0.2);
    br.rotation.z = s * 0.32;
    brows.push(br);
    const st = G(face, s * 0.12, -0.34, 0.12);
    const bar = S(st, '#ffb300', s * 0.32, 0.02, 0, 0.64, 0.18, 0.16);
    bar.rotation.z = s * 0.24;
    S(st, '#ffca28', s * 0.66, 0.14, 0.02, 0.26, 0.26, 0.2, 1);
    stache.push(st);
  }

  const crown = G(tank, 0, 1.24, 0);
  const band = S(crown, '#ffc107', 0, 0.08, 0, 1.66, 1.66, 0.34, 2);
  band.rotation.x = HPI;
  S(crown, '#c62828', 0, 0.24, 0, 1.18, 0.62, 1.18, 1);
  const jCols = ['#00e5ff', '#ff1744', '#00e676'];
  for (let i = 0; i < 5; i++) {
    const a = ((i - 1) * TAU) / 5,
      r = 0.72;
    const x = r * sin(a),
      z = r * cos(a);
    S(crown, '#ffca28', x, 0.52, z, 0.34, 0.78, 0.34, 3);
    if (i < 3) S(crown, jCols[i], x, 0.94, z, 0.22, 0.22, 0.22, 1);
  }

  const arms = [],
    fores = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const arm = G(tank, s * 1.42, 0.15, 0.1);
    S(arm, '#cfd8dc', 0, 0, 0, 0.52, 0.52, 0.52, 1);
    const cf = S(arm, '#ffc107', s * 0.26, 0, 0, 0.42, 0.42, 0.18, 2);
    cf.rotation.y = HPI;
    const fore = G(arm, s * 0.62, -0.12, 0.26);
    S(fore, '#eceff1', -s * 0.2, 0.04, -0.1, 0.64, 0.22, 0.22);
    S(fore, '#ffffff', s * 0.15, -0.02, 0.12, 0.46, 0.46, 0.46, 1);
    const sc = G(fore, s * 0.22, 0.05, 0.24);
    sc.rotation.set(0.28, 0, -s * 0.22);
    S(sc, '#8d6e63', 0, 0.22, 0, 0.14, 1.82, 0.14);
    S(sc, '#ffca28', 0, 0.94, 0, 0.24, 0.18, 0.24);
    S(sc, '#e53935', 0, 1.22, 0, 0.72, 0.54, 0.72, 1);
    const lip = S(sc, '#c62828', 0, 1.38, 0, 0.76, 0.76, 0.18, 2);
    lip.rotation.x = HPI;
    arms.push(arm);
    fores.push(fore);
  }

  return {
    root,
    tick(t, phase, wind, broken) {
      const spd = 1 + phase * 0.45,
        rage = phase / 3;
      const shk = wind > 0 ? sin(t * 44) * 0.07 * wind : 0;
      arms[0].visible = !(broken & 1);
      arms[1].visible = !(broken & 2);
      crown.visible = !(broken & 4);

      const stp = t * 2.4 * spd;
      body.position.y = 0.45 + abs(sin(stp)) * (0.14 + rage * 0.08) - wind * 0.16;
      body.rotation.set(-wind * 0.16, sin(t * 1.2 * spd) * 0.15 + shk, sin(stp) * 0.05);

      vortex.rotation.y = -t * (3.5 + phase * 2.2 + wind * 7);
      vortex.position.y = 1.98 + wind * 0.16 + sin(t * 6) * 0.03;

      lid.rotation.x = -0.18 - abs(sin(t * 2.5 * spd)) * (0.24 + rage * 0.14) - wind * 0.38;
      handle.rotation.z = -0.15 - wind * 0.9 + sin(t * 5) * 0.06;

      crown.position.y = 1.24 + wind * 0.2 + abs(sin(stp * 2)) * 0.05;
      crown.rotation.z = sin(stp) * 0.09;

      const ep = 1 + wind * 0.4 + sin(t * 9) * 0.12;
      for (let i = 0; i < 2; i++) {
        const s = i ? -1 : 1,
          ph = stp + i * PI;
        feet[i].position.y = 0.5 + max(0, sin(ph)) * 0.18;
        feet[i].rotation.x = cos(ph) * 0.14;

        eyes[i].scale.set(0.24 * ep, 0.22 * ep, 0.16);
        brows[i].rotation.z = s * (0.32 + rage * 0.14 + wind * 0.22);
        stache[i].rotation.z = s * (sin(t * 6 * spd) * 0.08 + wind * 0.18);

        arms[i].rotation.set(-0.2 + sin(ph) * 0.38 - wind * 1.15, 0, s * (0.12 + wind * 0.34));
        fores[i].rotation.x = sin(t * 3.2 * spd + i) * 0.32 - wind * 0.25;
      }
    },
  };
}

export function duo(parent, id) {
  return id ? emperor(parent) : planet(parent);
}
