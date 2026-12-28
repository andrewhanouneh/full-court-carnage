import { group, shape } from './tour.js';

function stretch(o, x, y, z) {
  const base = (o.userData.rest ??= o.scale.clone());
  o.scale.set(x * base.x, y * base.y, z * base.z);
}
const PI = Math.PI;
const H = PI / 2;
const { sin, cos, abs, max, min } = Math;

const G = (p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const g = group(p, x, y, z);
  if (rx) g.rotation.x = rx;
  if (ry) g.rotation.y = ry;
  if (rz) g.rotation.z = rz;
  return g;
};

const S = (p, c, x, y, z, w, h, d, t = 0, rx = 0, ry = 0, rz = 0) => {
  const m = shape(p, c, x, y, z, w, h, d, t);
  if (rx) m.rotation.x = rx;
  if (ry) m.rotation.y = ry;
  if (rz) m.rotation.z = rz;
  return m;
};

const deck = (p, c = '#334155', trim = '#f59e0b', w = 1.84, h = 0.14, l = 2.66) => {
  S(p, c, 0, h / 2, 0, w, h, l);
  S(p, trim, 0, h + 0.02, l / 2 - 0.04, w + 0.04, 0.05, 0.08);
  S(p, trim, 0, h + 0.02, -l / 2 + 0.04, w + 0.04, 0.05, 0.08);
};

const wheel = (p, x, y, z, r, w, tire = '#1e293b', rim = '#facc15') => {
  const g = G(p, x, y, z);
  S(g, tire, 0, 0, 0, r * 2, w, r * 2, 3, 0, 0, H);
  S(g, rim, 0, 0, 0, r * 1.15, w + 0.04, r * 1.15, 3, 0, 0, H);
  S(g, '#f8fafc', 0, 0, 0, w + 0.06, r * 0.22, r * 1.02);
  return g;
};

const beacon = (p, x, y, z, c = '#f97316') => {
  const g = G(p, x, y, z);
  S(g, '#1e293b', 0, 0.04, 0, 0.22, 0.08, 0.22, 3);
  S(g, c, 0, 0.16, 0, 0.18, 0.18, 0.18, 1);
  return S(g, '#fef08a', 0, 0.17, 0, 0.24, 0.06, 0.06);
};

function rocketChair(root) {
  deck(root, '#262d38', '#f59e0b', 1.74, 0.14, 2.38);
  const base = G(root, 0, 0.16, 0);
  S(base, '#1f2937', 0, 0.08, 0, 0.34, 0.16, 0.34, 3);
  S(base, '#cbd5e1', 0, 0.28, 0, 0.18, 0.44, 0.18, 3);
  for (let k = 0; k < 5; k++) {
    const a = (k * PI * 2) / 5;
    const arm = G(base, 0, 0.08, 0, 0, a);
    S(arm, '#334155', 0, 0, 0.36, 0.12, 0.09, 0.72);
    S(arm, '#0f172a', 0, -0.04, 0.72, 0.14, 0.14, 0.14, 1);
  }

  const chair = G(root, 0, 0.6, 0.06);
  S(chair, '#1e293b', 0, 0.1, 0.06, 1.18, 0.2, 1.12);
  S(chair, '#ef4444', 0, 0.19, 0.06, 0.88, 0.06, 0.96);
  S(chair, '#1e293b', 0, 0.68, -0.44, 1.06, 1.04, 0.22);
  S(chair, '#ef4444', 0, 0.72, -0.34, 0.36, 0.88, 0.08);
  S(chair, '#0f172a', -0.52, 0.66, -0.36, 0.16, 0.88, 0.24);
  S(chair, '#0f172a', 0.52, 0.66, -0.36, 0.16, 0.88, 0.24);
  S(chair, '#0f172a', 0, 1.32, -0.42, 0.64, 0.34, 0.24);
  S(chair, '#facc15', 0, 1.32, -0.3, 0.38, 0.12, 0.06);

  for (const s of [-1, 1]) {
    S(chair, '#475569', s * 0.62, 0.28, -0.02, 0.1, 0.34, 0.12);
    S(chair, '#0f172a', s * 0.62, 0.46, 0.08, 0.16, 0.09, 0.72);
  }
  const joy = G(chair, 0.62, 0.52, 0.32);
  S(joy, '#94a3b8', 0, 0.12, 0, 0.05, 0.24, 0.05, 3);
  S(joy, '#ef4444', 0, 0.24, 0, 0.14, 0.14, 0.14, 1);
  const mug = G(chair, -0.64, 0.56, 0.28);
  S(mug, '#38bdf8', 0, 0, 0, 0.16, 0.18, 0.16, 3);
  S(mug, '#38bdf8', -0.09, 0, 0, 0.09, 0.1, 0.04, 2);

  const flames = [];
  const rings = [];
  const specs = [
    [-0.64, 0.78, -0.78, 0.34, 1.05],
    [0.64, 0.78, -0.78, 0.34, 1.05],
    [0, 0.56, -0.82, 0.28, 0.86],
  ];
  for (const [rx, ry, rz, rad, len] of specs) {
    const pod = G(chair, rx, ry, rz, -0.14);
    S(pod, '#f8fafc', 0, 0, 0, rad * 2, len, rad * 2, 3, H);
    S(pod, '#dc2626', 0, 0, len * 0.52, rad * 1.9, rad * 1.9, rad * 2.2, 1);
    S(pod, '#dc2626', 0, 0, -0.08, rad * 2.08, 0.16, rad * 2.08, 3, H);
    S(pod, '#334155', 0, 0, -len * 0.55, rad * 1.4, 0.22, rad * 1.4, 3, H);
    S(pod, '#ef4444', 0, 0.24, -len * 0.22, 0.06, 0.34, 0.42);
    const f = G(pod, 0, 0, -len * 0.68);
    S(f, '#f97316', 0, 0, -0.26, rad * 1.35, rad * 1.35, 0.62, 1);
    S(f, '#fef08a', 0, 0, -0.16, rad * 0.82, rad * 0.82, 0.44, 1);
    flames.push(f);
    rings.push(S(pod, '#e2e8f0', 0, 0, -len * 0.8, 0.36, 0.36, 0.1, 2));
  }

  return (t, speed = 1) => {
    const sp = abs(speed);
    chair.rotation.y = sin(t * 1.8) * 0.3;
    chair.rotation.x = -0.08 - 0.1 * min(2, sp) + sin(t * 11) * 0.02;
    joy.rotation.x = sin(t * 4.2) * 0.34;
    mug.rotation.z = sin(t * 6) * 0.14;
    flames.forEach((f, k) => {
      const p = 0.85 + 0.45 * min(2, sp) + sin(t * 28 + k * 2.1) * 0.28;
      stretch(f, 0.9 + sin(t * 22 + k) * 0.12, 0.9 + cos(t * 24 + k) * 0.12, p);
    });
    rings.forEach((r, k) => {
      const cyc = (t * (1.8 + sp) + k * 0.33) % 1;
      r.position.z = -0.82 - cyc * 0.95;
      const sc = 0.45 + cyc * 1.15;
      stretch(r, sc, sc, 1);
    });
  };
}

function apartment(root) {
  S(root, '#94a3b8', 0, 0.08, 0, 1.94, 0.16, 2.84);
  S(root, '#ef4444', 0.78, 0.28, 1.24, 0.14, 0.26, 0.14, 3);
  S(root, '#ef4444', 0.78, 0.42, 1.24, 0.18, 0.1, 0.18, 1);
  S(root, '#16a34a', -0.76, 0.29, 1.22, 0.24, 0.28, 0.24, 3);

  const bldg = G(root, 0, 0.16, -0.06);
  S(bldg, '#c2593f', 0, 1.2, 0, 1.56, 2.4, 2.2);
  S(bldg, '#e2d9c8', 0, 0.12, 0, 1.62, 0.24, 2.26);
  S(bldg, '#e2d9c8', 0, 0.82, 0, 1.64, 0.1, 2.28);
  S(bldg, '#e2d9c8', 0, 1.62, 0, 1.64, 0.1, 2.28);
  S(bldg, '#d6c7b2', 0, 2.42, 0, 1.66, 0.14, 2.3);
  S(bldg, '#475569', 0, 2.45, 0, 1.44, 0.08, 2.04);

  S(bldg, '#f5f0e6', 0, 0.4, 1.12, 0.56, 0.68, 0.12);
  S(bldg, '#451a03', 0, 0.36, 1.17, 0.36, 0.56, 0.06);
  S(bldg, '#e11d48', 0, 0.76, 1.26, 0.66, 0.14, 0.34, 0, 0.3);
  for (const fy of [1.22, 2.0]) {
    for (const fx of [-0.42, 0.42]) {
      S(bldg, '#f8fafc', fx, fy, 1.12, 0.42, 0.48, 0.06);
      S(bldg, '#fde047', fx, fy, 1.14, 0.32, 0.38, 0.04);
      S(bldg, '#92400e', fx, fy - 0.27, 1.18, 0.44, 0.1, 0.14);
      S(bldg, '#22c55e', fx - 0.08, fy - 0.19, 1.2, 0.16, 0.1, 0.1, 1);
      S(bldg, '#f43f5e', fx + 0.09, fy - 0.18, 1.2, 0.14, 0.1, 0.1, 1);
    }
  }

  for (const sx of [-1, 1]) {
    for (const fy of [0.5, 1.22, 2.0]) {
      for (const fz of [-0.66, 0, 0.66]) {
        const lit = (fy > 1 && fz !== 0) || (sx > 0 && fz === 0);
        S(bldg, lit ? '#fef08a' : '#334155', sx * 0.79, fy, fz, 0.06, 0.36, 0.32);
      }
    }
  }
  for (const fy of [0.88, 1.68]) {
    S(bldg, '#1e293b', -0.92, fy, 0, 0.28, 0.06, 1.48);
    S(bldg, '#1e293b', -1.04, fy + 0.16, 0, 0.04, 0.28, 1.48);
  }
  S(bldg, '#1e293b', -0.94, 1.32, 0.1, 0.06, 0.98, 0.14, 0, 0.46);
  const ac = S(bldg, '#e2e8f0', 0.9, 1.12, 0.64, 0.26, 0.2, 0.3);

  const wt = G(bldg, -0.4, 2.5, -0.48);
  for (const lx of [-0.16, 0.16])
    for (const lz of [-0.16, 0.16]) S(wt, '#475569', lx, 0.24, lz, 0.05, 0.48, 0.05);
  S(wt, '#9a5b25', 0, 0.64, 0, 0.56, 0.48, 0.56, 3);
  S(wt, '#64748b', 0, 0.98, 0, 0.62, 0.22, 0.62, 1);

  S(bldg, '#cbd5e1', 0.42, 2.6, -0.5, 0.44, 0.22, 0.44);
  const fan = G(bldg, 0.42, 2.74, -0.5);
  S(fan, '#334155', 0, 0, 0, 0.36, 0.04, 0.08);
  S(fan, '#334155', 0, 0, 0, 0.08, 0.04, 0.36);

  S(bldg, '#7f1d1d', 0.48, 2.74, 0.62, 0.26, 0.5, 0.26);
  const puffs = [0, 1, 2].map(() => S(bldg, '#f1f5f9', 0.48, 3.1, 0.62, 0.22, 0.22, 0.22, 1));

  S(bldg, '#334155', -0.56, 2.78, 0.56, 0.05, 0.6, 0.05);
  S(bldg, '#334155', 0.18, 2.78, 0.56, 0.05, 0.6, 0.05);
  S(bldg, '#e2e8f0', -0.19, 3.02, 0.56, 0.76, 0.02, 0.02);
  const cols = ['#ec4899', '#38bdf8', '#facc15', '#4ade80'];
  const clothes = cols.map((c, k) => {
    const p = G(bldg, -0.44 + k * 0.18, 3.01, 0.56);
    S(p, c, 0, -0.13, 0, 0.13, 0.22, 0.04);
    return p;
  });

  return (t, speed = 1) => {
    const sp = abs(speed);
    bldg.rotation.z = sin(t * 2.4) * 0.045 * (0.5 + 0.5 * min(2, sp));
    bldg.rotation.x = -0.025 * min(2, speed) + sin(t * 4.8) * 0.02;
    fan.rotation.y = t * 9;
    ac.position.y = 1.12 + sin(t * 36) * 0.012;
    clothes.forEach((c, k) => {
      c.rotation.x = 0.25 + 0.35 * min(2, sp) + sin(t * 7 + k * 1.4) * 0.34;
    });
    puffs.forEach((p, k) => {
      const cyc = (t * 0.75 + k / 3) % 1;
      p.position.set(0.48 + sin(t * 2 + k) * 0.08, 3.02 + cyc * 0.85, 0.62 - cyc * 0.65 * (0.5 + sp * 0.5));
      const sc = 0.55 + cyc * 1.25;
      stretch(p, sc, sc, sc);
    });
  };
}

function makePigeon(parent, x, y, z, sc = 1) {
  const g = G(parent, x, y, z);
  g.scale.set(sc, sc, sc);
  S(g, '#64748b', 0, 0.26, 0, 0.34, 0.3, 0.48, 1);
  S(g, '#94a3b8', 0, 0.24, 0.04, 0.32, 0.22, 0.36, 1);
  S(g, '#10b981', 0, 0.4, 0.16, 0.22, 0.14, 0.22, 3);
  S(g, '#9333ea', 0, 0.35, 0.16, 0.25, 0.08, 0.25, 3);
  S(g, '#334155', 0, 0.24, -0.28, 0.24, 0.06, 0.26, 0, 0.28);
  const head = G(g, 0, 0.52, 0.19);
  S(head, '#475569', 0, 0, 0, 0.22, 0.22, 0.24, 1);
  S(head, '#f97316', 0, -0.02, 0.14, 0.08, 0.07, 0.14, 1);
  for (const s of [-1, 1]) {
    S(head, '#ffffff', s * 0.09, 0.04, 0.06, 0.07, 0.07, 0.05, 1);
    S(head, '#0f172a', s * 0.11, 0.04, 0.07, 0.04, 0.04, 0.04, 1);
  }
  const wL = G(g, -0.17, 0.3, -0.02);
  S(wL, '#475569', -0.04, -0.02, -0.04, 0.07, 0.22, 0.38);
  const wR = G(g, 0.17, 0.3, -0.02);
  S(wR, '#475569', 0.04, -0.02, -0.04, 0.07, 0.22, 0.38);
  const fL = G(g, -0.08, 0.1, 0.02);
  S(fL, '#f97316', 0, -0.05, 0.04, 0.06, 0.12, 0.14);
  const fR = G(g, 0.08, 0.1, 0.02);
  S(fR, '#f97316', 0, -0.05, 0.04, 0.06, 0.12, 0.14);
  return { g, head, wL, wR, fL, fR };
}

function pigeonCart(root) {
  deck(root, '#5c3a21', '#eab308', 1.72, 0.1, 2.78);
  const cart = G(root, 0, 0.36, -0.74);
  S(cart, '#b46d34', 0, 0, 0, 1.48, 0.14, 1.36);
  S(cart, '#d98a42', 0, 0.24, -0.64, 1.48, 0.38, 0.08);
  S(cart, '#d98a42', 0, 0.24, 0.64, 1.48, 0.38, 0.08);
  for (const s of [-1, 1]) {
    S(cart, '#d98a42', s * 0.72, 0.24, 0, 0.08, 0.38, 1.32);
    S(cart, '#f59e0b', s * 0.74, 0.38, -0.82, 0.07, 0.07, 0.36);
    S(cart, '#78350f', s * 0.66, 0.66, -0.58, 0.07, 1.18, 0.07);
    S(cart, '#78350f', s * 0.66, 0.66, 0.58, 0.07, 1.18, 0.07);
  }
  const w1 = wheel(cart, -0.84, -0.04, 0, 0.34, 0.1, '#451a03', '#f59e0b');
  const w2 = wheel(cart, 0.84, -0.04, 0, 0.34, 0.1, '#451a03', '#f59e0b');

  for (let k = 0; k < 5; k++) {
    S(cart, k % 2 ? '#fffbeb' : '#dc2626', -0.6 + k * 0.3, 1.24, 0, 0.3, 0.14, 1.46);
  }
  S(cart, '#e7d5b5', -0.26, 0.34, -0.1, 0.56, 0.46, 0.56, 1);
  S(cart, '#eab308', 0.28, 0.38, 0.12, 0.22, 0.22, 0.86, 1, 0.2, 0.3);
  S(cart, '#d97706', 0.36, 0.34, -0.24, 0.2, 0.2, 0.78, 1, -0.15, -0.2);
  S(cart, '#b45309', 0.06, 0.44, 0.34, 0.24, 0.24, 0.08, 2);

  for (const s of [-1, 1]) {
    S(root, '#9a5b25', s * 0.62, 0.34, 0.55, 0.06, 0.06, 1.6);
    S(root, '#ef4444', s * 0.42, 0.42, 0.42, 0.03, 0.03, 1.38);
  }
  const flock = [
    makePigeon(root, -0.42, 0.1, 0.44, 1.02),
    makePigeon(root, 0.42, 0.1, 0.44, 1.02),
    makePigeon(root, -0.42, 0.1, 1.08, 1.02),
    makePigeon(root, 0.42, 0.1, 1.08, 1.02),
  ];
  const boss = makePigeon(cart, 0, 1.31, 0.1, 1.15);
  S(boss.head, '#facc15', 0, 0.13, 0.02, 0.16, 0.08, 0.16, 3);

  return (t, speed = 1) => {
    const sp = abs(speed);
    const step = t * (5.5 + 6.5 * sp);
    cart.rotation.z = sin(t * 4.2) * 0.045;
    w1.rotation.x = w2.rotation.x = t * speed * 3.8;
    flock.forEach((p, k) => {
      const ph = step + k * 1.6;
      p.head.position.z = 0.19 + sin(ph) * 0.085;
      p.head.rotation.x = sin(ph) * 0.28;
      p.fL.rotation.x = sin(ph) * 0.65;
      p.fR.rotation.x = -sin(ph) * 0.65;
      const flap = max(0, sin(t * 3.4 + k * 1.3)) * sin(t * 22 + k) * 0.75;
      p.wL.rotation.z = 0.12 + abs(flap);
      p.wR.rotation.z = -0.12 - abs(flap);
      p.g.position.y = 0.1 + abs(sin(ph)) * 0.06;
    });
    boss.head.rotation.y = sin(t * 2.3) * 0.75;
    boss.wL.rotation.z = 0.18 + abs(sin(t * 7)) * 0.45;
    boss.wR.rotation.z = -0.18 - abs(sin(t * 7)) * 0.45;
  };
}

function mobilityScooter(root) {
  S(root, '#1e293b', 0, 0.12, 0, 1.54, 0.18, 2.52);
  S(root, '#334155', 0, 0.22, 0.05, 1.24, 0.06, 1.56);
  S(root, '#dc2626', 0, 0.34, 1.06, 1.36, 0.42, 0.64);
  S(root, '#dc2626', 0, 0.36, -0.96, 1.62, 0.44, 0.78);
  S(root, '#cbd5e1', 0, 0.2, 1.4, 1.42, 0.12, 0.14);
  S(root, '#cbd5e1', 0, 0.2, -1.36, 1.58, 0.12, 0.14);
  S(root, '#ef4444', -0.58, 0.42, -1.36, 0.22, 0.14, 0.08);
  S(root, '#ef4444', 0.58, 0.42, -1.36, 0.22, 0.14, 0.08);

  const steer = G(root, 0, 0.24, 0.88);
  const col = G(steer, 0, 0, 0, -0.26);
  S(col, '#e2e8f0', 0, 0.62, 0, 0.12, 1.24, 0.12, 3);
  S(col, '#dc2626', 0, 0.52, 0.05, 0.28, 0.82, 0.24);
  S(col, '#0f172a', 0, 1.22, 0, 0.86, 0.09, 0.1, 3, 0, 0, H);
  S(col, '#ef4444', -0.44, 1.22, 0, 0.14, 0.22, 0.14, 3, 0, 0, H);
  S(col, '#ef4444', 0.44, 1.22, 0, 0.14, 0.22, 0.14, 3, 0, 0, H);
  S(col, '#fef08a', 0, 1.08, 0.22, 0.26, 0.26, 0.18, 1);
  for (const s of [-1, 1]) {
    S(col, '#cbd5e1', s * 0.34, 1.38, -0.02, 0.04, 0.28, 0.04);
    S(col, '#e2e8f0', s * 0.4, 1.52, -0.02, 0.22, 0.14, 0.06);
  }
  const basket = G(col, 0, 0.72, 0.38);
  S(basket, '#94a3b8', 0, 0, 0, 0.76, 0.46, 0.46);
  S(basket, '#e2e8f0', 0, 0.24, 0, 0.82, 0.06, 0.52);
  const groc = G(basket, 0, 0.26, 0);
  S(groc, '#eab308', -0.18, 0.18, 0, 0.14, 0.52, 0.14, 1, 0, 0, 0.22);
  S(groc, '#16a34a', 0.16, 0.08, 0.04, 0.28, 0.26, 0.26, 1);
  S(groc, '#f97316', 0.02, 0.16, -0.08, 0.11, 0.36, 0.11, 1, -0.2);
  S(groc, '#22c55e', 0.02, 0.34, -0.12, 0.16, 0.14, 0.12, 1);

  const seat = G(root, 0, 0.56, -0.34);
  S(seat, '#cbd5e1', 0, -0.14, 0, 0.18, 0.34, 0.18, 3);
  S(seat, '#d97706', 0, 0.08, 0.04, 1.08, 0.22, 0.96);
  S(seat, '#b45309', 0, 0.62, -0.38, 1.0, 0.94, 0.22);
  S(seat, '#f59e0b', 0, 1.18, -0.36, 0.54, 0.28, 0.2);
  for (const s of [-1, 1]) {
    S(seat, '#1e293b', s * 0.58, 0.38, 0.06, 0.14, 0.1, 0.72);
    S(seat, '#475569', s * 0.58, 0.22, -0.18, 0.08, 0.34, 0.1);
  }
  S(seat, '#78350f', -0.68, 0.52, -0.44, 0.06, 1.05, 0.06, 3);
  S(seat, '#78350f', -0.68, 1.04, -0.36, 0.16, 0.16, 0.06, 2, 0, H);

  S(root, '#06b6d4', -0.46, 0.76, -1.14, 0.28, 0.64, 0.28, 3);
  S(root, '#facc15', -0.46, 1.12, -1.14, 0.14, 0.12, 0.14, 3);
  for (const s of [-0.18, 0.18]) {
    S(root, '#cbd5e1', s, 0.52, -1.32, 0.16, 0.52, 0.16, 3, H - 0.25);
  }
  const bcn = beacon(root, 0.44, 0.58, -1.14, '#f59e0b');
  const flag = G(root, 0.68, 0.56, -1.24);
  S(flag, '#e2e8f0', 0, 0.88, 0, 0.04, 1.76, 0.04, 3);
  S(flag, '#ff5500', 0, 1.62, -0.24, 0.04, 0.32, 0.48);
  S(flag, '#fef08a', 0, 1.62, -0.18, 0.05, 0.12, 0.26);

  return (t, speed = 1) => {
    const sp = abs(speed);
    steer.rotation.y = sin(t * 2.1) * 0.24;
    groc.position.y = 0.26 + abs(sin(t * 7.5)) * 0.07 * (0.4 + 0.6 * min(2, sp));
    seat.position.y = 0.56 + sin(t * 6.4) * 0.035;
    flag.rotation.x = -0.14 - 0.24 * min(2, sp) + sin(t * 8.5) * 0.16;
    flag.rotation.z = sin(t * 5.2) * 0.18;
    bcn.rotation.y = t * 11;
  };
}

function mechGiraffe(root) {
  deck(root, '#334155', '#d97706', 1.78, 0.14, 2.54);
  const body = G(root, 0, 1.04, -0.12);
  S(body, '#eab308', 0, 0, 0, 1.04, 0.76, 1.52);
  S(body, '#b45309', 0, 0.02, 0, 1.08, 0.14, 1.56);
  for (const [sx, sy, sz] of [
    [-0.53, 0.16, 0.32],
    [0.53, -0.12, -0.28],
    [-0.53, -0.14, -0.44],
    [0.53, 0.18, 0.38],
  ]) {
    S(body, '#78350f', sx, sy, sz, 0.06, 0.22, 0.28);
  }
  S(body, '#991b1b', 0, 0.44, -0.08, 0.72, 0.16, 0.68);
  S(body, '#cbd5e1', 0.22, 0.58, 0.16, 0.05, 0.24, 0.05, 3);
  S(body, '#ef4444', 0.22, 0.7, 0.16, 0.1, 0.1, 0.1, 1);

  const gears = [];
  for (const sx of [-1, 1]) {
    for (const [gz, r, col] of [
      [0.24, 0.24, '#f59e0b'],
      [-0.28, 0.19, '#d97706'],
    ]) {
      const gg = G(body, sx * 0.56, 0, gz);
      S(gg, col, 0, 0, 0, r * 2, r * 2, 0.08, 2, 0, H);
      S(gg, '#fef08a', 0, 0, 0, 0.07, r * 1.9, 0.07);
      S(gg, '#fef08a', 0, 0, 0, 0.07, 0.07, r * 1.9);
      gears.push({ g: gg, dir: gz > 0 ? 1 : -1.3 });
    }
  }

  const legs = [];
  for (const [lx, lz, phase] of [
    [-0.58, 0.52, 0],
    [0.58, 0.52, PI],
    [-0.58, -0.52, PI],
    [0.58, -0.52, 0],
  ]) {
    const hip = G(body, lx, -0.22, lz);
    S(hip, '#78350f', 0, 0, 0, 0.22, 0.22, 0.22, 3, 0, 0, H);
    S(hip, '#eab308', 0, -0.22, 0, 0.18, 0.44, 0.18);
    const knee = G(hip, 0, -0.44, 0);
    S(knee, '#cbd5e1', 0, 0, 0, 0.16, 0.16, 0.16, 3, 0, 0, H);
    S(knee, '#ca8a04', 0, -0.2, 0, 0.14, 0.4, 0.14);
    S(knee, '#1e293b', 0, -0.4, 0.03, 0.2, 0.12, 0.24);
    legs.push({ hip, knee, phase });
  }

  const neck1 = G(body, 0, 0.34, 0.62, 0.24);
  S(neck1, '#eab308', 0, 0.46, 0, 0.36, 0.94, 0.38);
  S(neck1, '#78350f', 0, 0.46, -0.21, 0.12, 0.84, 0.08);
  S(neck1, '#78350f', 0.19, 0.58, 0.04, 0.05, 0.22, 0.22);
  const neck2 = G(neck1, 0, 0.9, 0, -0.12);
  S(neck2, '#facc15', 0, 0.4, 0, 0.3, 0.82, 0.32);
  S(neck2, '#78350f', -0.16, 0.34, 0.02, 0.05, 0.22, 0.2);

  const head = G(neck2, 0, 0.84, 0.14);
  S(head, '#eab308', 0, 0.08, 0.08, 0.42, 0.34, 0.62);
  S(head, '#ca8a04', 0, 0.06, 0.42, 0.32, 0.2, 0.28);
  for (const s of [-1, 1]) {
    S(head, '#38bdf8', s * 0.22, 0.14, 0.16, 0.08, 0.14, 0.14, 1);
    S(head, '#78350f', s * 0.12, 0.34, -0.04, 0.07, 0.26, 0.07, 3);
    S(head, '#f59e0b', s * 0.12, 0.48, -0.04, 0.13, 0.13, 0.13, 1);
  }
  const earL = S(head, '#facc15', -0.26, 0.2, -0.1, 0.22, 0.1, 0.12);
  const earR = S(head, '#facc15', 0.26, 0.2, -0.1, 0.22, 0.1, 0.12);
  const jaw = G(head, 0, -0.05, 0.14);
  S(jaw, '#b45309', 0, -0.04, 0.18, 0.28, 0.1, 0.42);

  const tail = G(body, 0, 0.18, -0.78);
  S(tail, '#ca8a04', 0, -0.26, -0.04, 0.08, 0.52, 0.08);
  S(tail, '#78350f', 0, -0.54, -0.04, 0.18, 0.22, 0.18, 1);

  return (t, speed = 1) => {
    const sp = abs(speed);
    const p = t * (2.6 + 2.8 * sp);
    body.position.y = 1.04 + abs(sin(p)) * 0.06;
    body.rotation.x = sin(p) * 0.04;
    gears.forEach((o) => {
      o.g.rotation.x = t * (1.8 + 3 * speed) * o.dir;
    });
    legs.forEach(({ hip, knee, phase }) => {
      const a = sin(p + phase);
      hip.rotation.x = a * 0.48;
      knee.rotation.x = max(0, -cos(p + phase)) * 0.72;
    });
    neck1.rotation.x = 0.24 + sin(p) * 0.11;
    neck1.rotation.z = sin(t * 1.5) * 0.08;
    neck2.rotation.x = -0.14 + cos(p) * 0.08;
    jaw.rotation.x = 0.1 + abs(sin(t * 4.5)) * 0.3;
    earL.rotation.z = 0.2 + sin(t * 6) * 0.25;
    earR.rotation.z = -0.2 - sin(t * 6) * 0.25;
    tail.rotation.z = sin(t * 4.8) * 0.35;
  };
}

function schoolBus(root) {
  const bus = G(root, 0, 0.06, 0);
  S(bus, '#1e293b', 0, 0.1, 0, 1.84, 0.18, 2.74);
  S(bus, '#facc15', 0, 0.44, -0.14, 1.82, 0.54, 2.26);
  S(bus, '#facc15', 0, 0.44, 1.12, 1.44, 0.54, 0.56);
  S(bus, '#cbd5e1', 0, 0.42, 1.41, 1.02, 0.34, 0.06);
  S(bus, '#fef08a', -0.58, 0.42, 1.41, 0.2, 0.2, 0.08, 1);
  S(bus, '#fef08a', 0.58, 0.42, 1.41, 0.2, 0.2, 0.08, 1);
  S(bus, '#0f172a', 0, 0.5, -0.14, 1.88, 0.09, 2.24);
  S(bus, '#facc15', 0, 1.04, 0.92, 1.76, 0.74, 0.22);
  S(bus, '#38bdf8', 0, 1.04, 0.98, 1.52, 0.5, 0.14);
  S(bus, '#facc15', 0, 1.04, -1.22, 1.76, 0.74, 0.18);
  S(bus, '#ef4444', -0.66, 0.54, -1.32, 0.22, 0.18, 0.08);
  S(bus, '#ef4444', 0.66, 0.54, -1.32, 0.22, 0.18, 0.08);

  const w1 = G(bus, -0.34, 0.78, 1.08);
  S(w1, '#0f172a', 0, 0.18, 0, 0.04, 0.38, 0.04);
  const w2 = G(bus, 0.34, 0.78, 1.08);
  S(w2, '#0f172a', 0, 0.18, 0, 0.04, 0.38, 0.04);

  const wingL = G(bus, -0.9, 0.72, -0.14);
  const wingR = G(bus, 0.9, 0.72, -0.14);
  for (const [w, s] of [
    [wingL, -1],
    [wingR, 1],
  ]) {
    S(w, '#facc15', 0, 0.34, 0, 0.12, 0.68, 2.02);
    for (const wz of [-0.62, 0, 0.62]) S(w, '#0284c7', s * 0.05, 0.36, wz, 0.06, 0.38, 0.46);
    S(w, '#ef4444', -s * 0.12, 0.34, -0.2, 0.18, 0.22, 1.1, 3, H);
    S(w, '#38bdf8', -s * 0.12, 0.34, -0.8, 0.14, 0.14, 0.24, 1);
  }

  const roofL = G(bus, -0.84, 1.4, -0.14);
  S(roofL, '#facc15', 0.42, 0.04, 0, 0.84, 0.1, 2.16);
  const roofR = G(bus, 0.84, 1.4, -0.14);
  S(roofR, '#facc15', -0.42, 0.04, 0, 0.84, 0.1, 2.16);
  const sL = S(bus, '#ef4444', -0.58, 1.46, 0.92, 0.18, 0.14, 0.14, 1);
  const sR = S(bus, '#f97316', 0.58, 1.46, 0.92, 0.18, 0.14, 0.14, 1);

  const botHead = G(bus, 0, 0.86, 0.06);
  S(botHead, '#334155', 0, -0.18, 0, 0.36, 0.42, 0.36, 3);
  S(botHead, '#facc15', 0, 0.16, 0, 0.72, 0.56, 0.68);
  S(botHead, '#22d3ee', 0, 0.2, 0.35, 0.56, 0.18, 0.08);
  S(botHead, '#dc2626', 0, 0.5, 0.08, 0.16, 0.24, 0.44);
  S(botHead, '#cbd5e1', -0.4, 0.24, 0, 0.08, 0.42, 0.12);
  S(botHead, '#cbd5e1', 0.4, 0.24, 0, 0.08, 0.42, 0.12);

  const armL = G(bus, -0.96, 0.48, 0.5);
  const armR = G(bus, 0.96, 0.48, 0.5);
  for (const [a, s] of [
    [armL, -1],
    [armR, 1],
  ]) {
    S(a, '#334155', s * 0.12, 0, 0, 0.24, 0.24, 0.24, 1);
    S(a, '#facc15', s * 0.16, -0.28, 0, 0.22, 0.54, 0.24);
    S(a, '#1e293b', s * 0.16, -0.62, 0.1, 0.26, 0.22, 0.34);
  }

  const stopSign = G(bus, -0.94, 0.82, 0.76);
  S(stopSign, '#dc2626', -0.04, 0, -0.2, 0.05, 0.34, 0.34);
  S(stopSign, '#ffffff', -0.05, 0, -0.2, 0.06, 0.08, 0.22);

  return (t, speed = 1) => {
    const raw = 0.5 - 0.5 * cos(t * 1.1);
    const m = min(1, max(0, (raw - 0.16) / 0.68));
    bus.position.y = 0.06 + abs(sin(t * 5.2)) * 0.04 * (0.5 + 0.5 * abs(speed));
    wingL.rotation.z = m * 1.18;
    wingR.rotation.z = -m * 1.18;
    roofL.rotation.z = m * 1.38;
    roofR.rotation.z = -m * 1.38;
    botHead.position.y = 0.82 + m * 0.92;
    botHead.rotation.y = m * sin(t * 3.1) * 0.5;
    armL.rotation.x = -m * (1.25 + sin(t * 5.5) * 0.28);
    armR.rotation.x = -m * (1.25 - sin(t * 5.5) * 0.28);
    armL.rotation.z = -m * 0.35;
    armR.rotation.z = m * 0.35;
    stopSign.rotation.y = (1 - m) * (0.5 + 0.5 * sin(t * 3.2)) * 1.35;
    w1.rotation.z = w2.rotation.z = sin(t * 4.4) * 0.45;
    const f1 = 0.85 + 0.3 * sin(t * 12);
    const f2 = 0.85 - 0.3 * sin(t * 12);
    stretch(sL, f1, f1, f1);
    stretch(sR, f2, f2, f2);
  };
}

function extra(root, k) {
  const c = ['#e02f4f', '#ffb806', '#d84d12', '#b241ea', '#69ffe0', '#7eb625'][k - 6];
  deck(root, c);
  const a = G(root);
  if (k === 6) {
    S(a, '#f5fbfe', 0, 0.52, 0, 1.86, 1, 2.6);
    for (let i = -2; i <= 2; i++) S(a, i % 2 ? c : '#fffbea', i * 0.4, 1, 0, 0.4, 0.2, 2.8);
    for (const j of [-1, 1]) S(a, '#6abeef', 0.935 * j, 0.55, 0, 0.08, 0.5, 2.2);
    for (let i = 0; i < 3; i++)
      S(a, i === 1 ? '#693225' : '#ffa143', 0, 1.18 + i * 0.2, 0, 1.4, 0.36, 1.4, 1);
  } else if (k === 7) {
    S(a, c, 0, 0.54, 0, 1.95, 1.6, 3.3, 1);
    S(a, '#18324d', 0, 1.5, 0, 0.31, 0.8, 0.31);
    S(a, c, 0, 1.84, 0.23, 0.36, 0.36, 0.72);
    for (const x of [-1, 1])
      for (let j = -1; j <= 1; j++) S(a, '#2f6ba5', x * 0.88, 0.59, j * 0.64, 0.21, 0.48, 0.48, 1);
  } else if (k === 8) {
    S(root, c, 0, 0.63, 0, 2, 0.7, 2.7);
    S(root, '#292146', 0, 1.18, 0, 1.58, 0.5, 1.5);
    for (const j of [-1, 1])
      for (const z of [-1, 1]) {
        wheel(a, 1.13 * j, 0, z, 0.85, 0.58);
        S(a, '#ff8a1a', 1.5 * j, 0.09, z, 0.41, 0.46, 0.88);
        for (const f of [-1, 1]) wheel(a, 1.74 * j, -0.1, z + 0.22 * f, 0.19, 0.2);
      }
  } else if (k === 9) {
    for (let j = 0; j < 8; j++) {
      const x = cos((j * PI) / 4),
        z = sin((j * PI) / 4);
      S(a, j % 2 ? c : '#ffff80', x, 0.7, z, 0.7, 1.4, 0.7, 1);
    }
    S(a, '#ffcb19', 0, 1.2, 0, 1.4, 1.4, 1.4, 1);
  } else if (k === 10) {
    for (let j = 0; j < 6; j++) S(a, c, 0, 0.65, 0, 2.65, 2.65, 2.65, 2, 0, (j * PI) / 6);
    S(root, '#dc9464', 0, 0.62, 0, 1.3, 1.4, 1.4, 1);
    for (const x of [-1, 1]) {
      S(root, '#e99b80', x * 0.55, 1.2, 0, 0.38, 0.43, 0.37, 1);
      S(root, '#1f1140', x * 0.28, 0.86, 0.57, 0.18, 0.18, 0.18, 1);
    }
  } else {
    S(root, c, 0, 0.56, -0.5, 1.88, 1.1, 1.9);
    S(root, '#fffcec', 0, 0.52, 0.94, 1.82, 1.03, 1);
    S(root, '#42637a', 0, 0.77, 1.45, 1.7, 0.49, 0.04);
    S(a, '#39384c', 0, 0.7, -1.5, 2, 1.1, 0.32);
  }
  return (t) => {
    if (k === 6 || k === 7) a.position.y = 0.25 + 0.19 * sin(t * 3);
    if (k === 9) a.rotation.y = t;
    if (k === 10) a.rotation.x = t;
    if (k === 11) a.rotation.x = 0.35 + 0.3 * sin(t * 4);
  };
}
export function comicCar(parent, i) {
  const root = G(parent),
    body = G(root, 0, 0.64, 0);
  const spin =
    i < 6
      ? [rocketChair, apartment, pigeonCart, mobilityScooter, mechGiraffe, schoolBus][i](body)
      : extra(body, i);
  const tires = [];
  for (const x of [-0.93, 0.93])
    for (const z of [-0.96, 0.96]) tires.push(wheel(root, x, 0.35, z, 0.36, 0.25));
  return {
    root,
    tick(t, v, damage = 0) {
      spin(t, Math.min(1, v / 8));
      tires.forEach((a, j) => {
        a.rotation.x = t * v;
        a.visible = damage < 0.85 || j !== 0;
      });
      body.rotation.z = damage * 0.18;
    },
  };
}
