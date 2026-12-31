const HPI = Math.PI / 2;
const TAU = Math.PI * 2;
const clamp01 = (v) => (Number.isFinite(v) ? (v < 0 ? 0 : v > 1 ? 1 : v) : 0);
const safeSec = (s, still) => (still || !Number.isFinite(s) ? 0 : s);
const rot = (o, x = 0, y = 0, z = 0) => ((o.rotation.x = x), (o.rotation.y = y), (o.rotation.z = z), o);
const hoop = (B, p, c, x, y, z, d, rx = 0, ry = 0) => rot(B(p, c, x, y, z, d, d, d, 2), rx, ry);

function eyes(B, p, dx, y, z, s, sc, pc) {
  const h = s * 1.12,
    d = s * 0.6,
    pz = z + d * 0.45;
  const eL = B(p, sc, -dx, y, z, s, h, d, 1),
    eR = B(p, sc, dx, y, z, s, h, d, 1);
  const pL = B(p, pc, -dx, y, pz, s * 0.42, h * 0.42, d * 0.5, 1);
  const pR = B(p, pc, dx, y, pz, s * 0.42, h * 0.42, d * 0.5, 1);
  return { eL, eR, pL, pR };
}

function boxer(G, B, root) {
  const body = G(root, 0, 2.4, 0);
  B(body, '#f26b1d', 0, 0, 0, 1.06, 1.06, 1.06, 1);
  hoop(B, body, '#241b17', 0, 0, 0, 1.08, 0, HPI);
  hoop(B, body, '#241b17', 0, 0, 0, 1.08, HPI, 0);
  hoop(B, body, '#ffd23f', 0, 0.25, 0, 1.02, HPI, 0);
  const { pL, pR } = eyes(B, body, 0.21, 0.08, 0.47, 0.24, '#ffffff', '#111827');
  const bL = B(body, '#241b17', -0.21, 0.24, 0.51, 0.24, 0.06, 0.07, 0);
  const bR = B(body, '#241b17', 0.21, 0.24, 0.51, 0.24, 0.06, 0.07, 0);
  B(body, '#ffffff', 0, -0.17, 0.49, 0.3, 0.09, 0.08, 0);
  const wL = G(body, -0.5, 0.14, -0.16),
    wR = G(body, 0.5, 0.14, -0.16);
  B(wL, '#38bdf8', -0.3, 0.06, 0, 0.6, 0.28, 0.08, 0);
  B(wL, '#f0f9ff', -0.6, 0.16, 0, 0.36, 0.18, 0.07, 0);
  B(wR, '#38bdf8', 0.3, 0.06, 0, 0.6, 0.28, 0.08, 0);
  B(wR, '#f0f9ff', 0.6, 0.16, 0, 0.36, 0.18, 0.07, 0);
  const aL = G(body, -0.62, -0.12, 0.18),
    aR = G(body, 0.62, -0.12, 0.18);
  B(aL, '#ffffff', 0, 0, 0.04, 0.22, 0.2, 0.2, 0);
  B(aR, '#ffffff', 0, 0, 0.04, 0.22, 0.2, 0.2, 0);
  B(aL, '#dc2626', 0, 0.02, 0.28, 0.4, 0.36, 0.44, 1);
  B(aR, '#dc2626', 0, 0.02, 0.28, 0.4, 0.36, 0.44, 1);
  B(aL, '#b91c1c', 0.16, 0.06, 0.26, 0.14, 0.14, 0.22, 1);
  B(aR, '#b91c1c', -0.16, 0.06, 0.26, 0.14, 0.14, 0.22, 1);
  return (seconds, ratio = 0, active = false, still = false) => {
    const s = safeSec(seconds, still),
      r = clamp01(ratio),
      on = active ? 1 : 0;
    const sp = 1 + on * 0.8,
      jab = Math.sin(s * 6.5 * sp),
      flap = Math.sin(s * 9.5 * sp);
    const p1 = (jab > 0 ? jab : 0) * (0.28 + on * 0.24) + r * 0.18 + on * 0.05;
    const p2 = (jab < 0 ? -jab : 0) * (0.28 + on * 0.24) + r * 0.12 + on * 0.05;
    body.position.y = 2.4 + Math.sin(s * 2.8) * 0.12 + r * 0.14;
    body.position.x = Math.sin(s * 1.4) * 0.1;
    body.rotation.y = jab * 0.16;
    body.rotation.z = -Math.sin(s * 1.4) * 0.08;
    wL.rotation.z = 0.25 + flap * (0.36 + on * 0.2);
    wR.rotation.z = -wL.rotation.z;
    wL.rotation.y = -0.22 - flap * 0.14;
    wR.rotation.y = -wL.rotation.y;
    aL.position.z = 0.18 + p1;
    aL.position.y = -0.12 + p1 * 0.22;
    aL.rotation.x = -p1 * 0.4;
    aR.position.z = 0.18 + p2;
    aR.position.y = -0.12 + p2 * 0.22;
    aR.rotation.x = -p2 * 0.4;
    bL.rotation.z = -0.18 - on * 0.16 - r * 0.1;
    bR.rotation.z = -bL.rotation.z;
    pL.position.x = -0.21 + jab * 0.03;
    pR.position.x = 0.21 + jab * 0.03;
  };
}

function sneaker(G, B, root) {
  const rig = G(root, 0, 2.44, 0),
    spring = G(rig, 0, -0.96, 0);
  B(spring, '#64748b', 0, 0.04, 0, 0.54, 0.08, 0.54, 0);
  hoop(B, spring, '#cbd5e1', 0, 0.16, 0, 0.58, HPI, 0);
  hoop(B, spring, '#cbd5e1', 0, 0.32, 0, 0.58, HPI, 0);
  hoop(B, spring, '#cbd5e1', 0, 0.48, 0, 0.58, HPI, 0);
  const shoe = G(rig, 0, -0.36, 0);
  B(shoe, '#fef3c7', 0, 0.12, 0.08, 0.76, 0.24, 1.36, 0);
  B(shoe, '#ec4899', 0, 0.42, -0.06, 0.72, 0.4, 0.94, 0);
  B(shoe, '#f472b6', 0, 0.74, -0.22, 0.66, 0.42, 0.56, 0);
  B(shoe, '#ffffff', 0, 0.3, 0.5, 0.72, 0.38, 0.56, 1);
  B(shoe, '#a3e635', -0.35, 0.72, -0.2, 0.08, 0.24, 0.24, 1);
  B(shoe, '#a3e635', 0.35, 0.72, -0.2, 0.08, 0.24, 0.24, 1);
  for (let i = 0; i < 4; i++) B(shoe, '#ffffff', 0, 0.5 + i * 0.1, 0.3 - i * 0.1, 0.54, 0.05, 0.08, 0);
  const tongue = G(shoe, 0, 0.86, 0.04),
    tab = G(shoe, 0, 0.94, -0.5);
  B(tongue, '#db2777', 0, 0.18, 0, 0.48, 0.46, 0.14, 0);
  const { pL, pR } = eyes(B, tongue, 0.12, 0.2, 0.07, 0.18, '#ffffff', '#1e1b4b');
  hoop(B, tab, '#a3e635', 0, 0.1, -0.04, 0.24, 0, HPI);
  return (seconds, ratio = 0, active = false, still = false) => {
    const s = safeSec(seconds, still),
      r = clamp01(ratio),
      on = active ? 1 : 0;
    const hop = Math.abs(Math.sin(s * (3.8 + on * 2.2)));
    const st = 0.65 + (hop * (0.32 + on * 0.2) + r * 0.2 + on * 0.08) * 1.1;
    spring.scale.y = st;
    spring.scale.x = 1.08 - (st - 0.65) * 0.16;
    spring.scale.z = spring.scale.x;
    shoe.position.y = -0.96 + 0.54 * st;
    shoe.rotation.x = -0.18 * hop + 0.1 * (1 - hop) - r * 0.1;
    shoe.rotation.y = Math.sin(s * 1.9) * 0.18;
    shoe.scale.y = 0.92 + hop * 0.16;
    shoe.scale.x = 1.04 - hop * 0.08;
    tongue.rotation.x = 0.18 + hop * (0.32 + on * 0.18);
    tab.rotation.x = -0.25 - hop * 0.45;
    pL.position.y = 0.2 + hop * 0.03;
    pR.position.y = 0.2 + hop * 0.03;
  };
}

function corndog(G, B, root) {
  const body = G(root, 0, 2.38, 0);
  B(body, '#fde68a', 0, -0.74, 0, 0.11, 0.6, 0.11, 0);
  B(body, '#d97706', 0, 0.02, 0, 0.66, 1.28, 0.66, 1);
  rot(B(body, '#b45309', 0, -0.46, 0, 0.42, 0.28, 0.42, 3), Math.PI);
  B(body, '#ef4444', 0, 0.62, 0, 0.54, 0.34, 0.54, 1);
  hoop(B, body, '#f8fafc', 0, 0.52, 0, 0.56, HPI, 0);
  for (let i = 0; i < 5; i++) {
    rot(
      B(body, '#facc15', i % 2 ? 0.08 : -0.08, -0.38 + i * 0.12, 0.31, 0.25, 0.07, 0.08, 0),
      0,
      0,
      i % 2 ? -0.48 : 0.48,
    );
  }
  const { pL, pR } = eyes(B, body, 0.14, 0.28, 0.27, 0.2, '#ffffff', '#1c1917');
  const fL = G(body, -0.34, -0.06, 0),
    fR = G(body, 0.34, -0.06, 0);
  B(fL, '#ef4444', -0.14, 0, 0, 0.28, 0.12, 0.08, 0);
  B(fR, '#ef4444', 0.14, 0, 0, 0.28, 0.12, 0.08, 0);
  const rotor = G(body, 0, 0.84, 0);
  B(rotor, '#facc15', 0, 0.04, 0, 0.09, 0.22, 0.09, 0);
  B(rotor, '#ef4444', 0, 0.18, 0, 0.18, 0.16, 0.18, 3);
  B(rotor, '#06b6d4', 0, 0.12, 0, 1.84, 0.05, 0.17, 0);
  B(rotor, '#f8fafc', 0, 0.12, 0, 0.17, 0.05, 1.84, 0);
  return (seconds, ratio = 0, active = false, still = false) => {
    const s = safeSec(seconds, still),
      r = clamp01(ratio),
      on = active ? 1 : 0,
      sway = Math.sin(s * 2.1);
    body.position.y = 2.38 + Math.sin(s * 3.4) * 0.1 + r * 0.14;
    body.position.x = sway * (0.14 + on * 0.08);
    body.rotation.z = -sway * (0.14 + on * 0.08);
    body.rotation.x = 0.08 * Math.cos(s * 2.1) + on * 0.08;
    rotor.rotation.y = s * (11 + on * 9) + r * TAU;
    fL.rotation.z = 0.2 + Math.sin(s * 8) * 0.35;
    fR.rotation.z = -fL.rotation.z;
    pL.position.x = -0.14 + sway * 0.03;
    pR.position.x = 0.14 + sway * 0.03;
  };
}

function carousel(G, B, root) {
  const base = G(root, 0, 2.34, 0),
    turret = G(base, 0, 0.14, 0);
  B(turret, '#14b8a6', 0, 0.06, 0, 0.84, 0.72, 0.84, 1);
  B(turret, '#2dd4bf', 0, 0.16, 0, 0.78, 0.54, 0.78, 3);
  const { pL, pR } = eyes(B, turret, 0.18, 0.1, 0.36, 0.22, '#ffffff', '#0f172a');
  B(turret, '#ffffff', 0, -0.1, 0.38, 0.26, 0.07, 0.07, 0);
  const crown = G(turret, 0, 0.46, 0);
  hoop(B, crown, '#fbbf24', 0, 0.04, 0, 0.38, HPI, 0);
  B(crown, '#fbbf24', 0, 0.16, 0.16, 0.12, 0.22, 0.12, 3);
  B(crown, '#fbbf24', -0.15, 0.16, -0.09, 0.12, 0.22, 0.12, 3);
  B(crown, '#fbbf24', 0.15, 0.16, -0.09, 0.12, 0.22, 0.12, 3);
  B(crown, '#e11d48', 0, 0.06, 0.2, 0.1, 0.1, 0.1, 1);
  const ring = G(base, 0, -0.14, 0);
  ring.scale.x = ring.scale.z = 0.84;
  hoop(B, ring, '#14b8a6', 0, 0, 0, 1.92, HPI, 0);
  B(ring, '#0f766e', 0, -0.04, 0, 1.72, 0.16, 1.72, 1);
  rot(B(ring, '#0d9488', 0, -0.26, 0, 0.84, 0.36, 0.84, 3), Math.PI);
  const cols = ['#fb7185', '#f59e0b', '#8b5cf6'];
  for (let i = 0; i < 3; i++) {
    const a = (i * TAU) / 3,
      g = rot(G(ring, Math.cos(a) * 0.74, 0.18, Math.sin(a) * 0.74), 0, -a);
    B(g, cols[i], 0, 0, 0, 0.24, 0.28, 0.36, 0);
    B(g, '#1e293b', 0, 0.18, 0, 0.08, 0.08, 0.18, 0);
  }
  return (seconds, ratio = 0, active = false, still = false) => {
    const s = safeSec(seconds, still),
      r = clamp01(ratio),
      on = active ? 1 : 0,
      glance = Math.sin(s * 1.6);
    base.position.y = 2.34 + Math.sin(s * 2.4) * 0.08;
    ring.rotation.y = s * (1.8 + on * 2.4) + r * TAU;
    ring.rotation.z = Math.sin(s * 2.4) * (0.06 + on * 0.05);
    turret.rotation.y = glance * 0.22;
    crown.position.y =
      0.46 + Math.abs(Math.sin(s * (3.2 + on * 2.5))) * (0.08 + on * 0.1) + r * 0.12 + on * 0.06;
    crown.rotation.z = Math.sin(s * 3.2) * 0.18;
    pL.position.x = -0.18 + glance * 0.03;
    pR.position.x = 0.18 + glance * 0.03;
  };
}

function skull(G, B, root) {
  const head = G(root, 0, 2.3, 0);
  B(head, '#f5f5f4', 0, 0.1, 0, 0.92, 0.86, 0.9, 1);
  B(head, '#e7e5e4', 0, -0.22, 0.12, 0.74, 0.26, 0.58, 0);
  B(head, '#18181b', 0, -0.08, 0.43, 0.15, 0.17, 0.12, 3);
  const { pL, pR } = eyes(B, head, 0.21, 0.12, 0.39, 0.26, '#18181b', '#84cc16');
  const jaw = G(head, 0, -0.32, 0.04);
  B(jaw, '#e7e5e4', 0, -0.1, 0.14, 0.58, 0.2, 0.52, 0);
  B(jaw, '#ffffff', 0, 0.02, 0.37, 0.44, 0.09, 0.1, 0);
  B(jaw, '#fbbf24', 0.11, 0.02, 0.38, 0.09, 0.1, 0.11, 0);
  const hawk = G(head, 0, 0.5, 0),
    hc = ['#9333ea', '#a855f7', '#c084fc', '#9333ea'];
  for (let i = 0; i < 4; i++) {
    rot(
      B(hawk, hc[i], 0, 0.18, 0.26 - i * 0.18, 0.16, 0.44 + (i === 1 ? 0.1 : i === 2 ? 0.06 : 0), 0.16, 3),
      0.24 - i * 0.18,
    );
  }
  B(head, '#3b82f6', 0, 0.56, -0.02, 1.16, 0.11, 0.18, 0);
  B(head, '#3b82f6', -0.56, 0.3, -0.02, 0.1, 0.52, 0.16, 0);
  B(head, '#3b82f6', 0.56, 0.3, -0.02, 0.1, 0.52, 0.16, 0);
  B(head, '#ec4899', -0.6, 0.06, -0.02, 0.26, 0.44, 0.44, 1);
  B(head, '#ec4899', 0.6, 0.06, -0.02, 0.26, 0.44, 0.44, 1);
  hoop(B, head, '#22d3ee', -0.49, 0.06, -0.02, 0.38, 0, HPI);
  hoop(B, head, '#22d3ee', 0.49, 0.06, -0.02, 0.38, 0, HPI);
  return (seconds, ratio = 0, active = false, still = false) => {
    const s = safeSec(seconds, still),
      r = clamp01(ratio),
      on = active ? 1 : 0;
    const beat = Math.sin(s * (5.2 + on * 3.4)),
      groove = Math.sin(s * 2.6);
    head.position.y = 2.3 + Math.abs(beat) * (0.1 + on * 0.08);
    head.rotation.x = beat * (0.14 + on * 0.1);
    head.rotation.z = groove * (0.18 + on * 0.08);
    head.rotation.y = Math.cos(s * 1.8) * 0.2;
    jaw.rotation.x = 0.08 + Math.abs(beat) * (0.28 + on * 0.22) + r * 0.22 + on * 0.08;
    hawk.rotation.z = -groove * 0.14;
    hawk.scale.y = 0.94 + Math.abs(beat) * (0.16 + on * 0.1) + r * 0.12;
    pL.position.x = -0.21 + groove * 0.04;
    pR.position.x = 0.21 + groove * 0.04;
  };
}

function toaster(G, B, root) {
  const body = G(root, 0, 2.24, 0);
  B(body, '#eab308', 0, 0, 0, 1.24, 0.84, 0.8, 0);
  B(body, '#facc15', 0, 0.4, 0, 1.22, 0.28, 0.78, 1);
  B(body, '#cbd5e1', 0, -0.43, 0, 1.32, 0.15, 0.86, 0);
  B(body, '#1e293b', 0, 0.52, 0.16, 0.88, 0.06, 0.13, 0);
  B(body, '#1e293b', 0, 0.52, -0.16, 0.88, 0.06, 0.13, 0);
  B(body, '#94a3b8', -0.44, -0.54, 0, 0.24, 0.12, 0.64, 0);
  B(body, '#94a3b8', 0.44, -0.54, 0, 0.24, 0.12, 0.64, 0);
  const { eL, eR } = eyes(B, body, 0.28, 0.12, 0.41, 0.32, '#ffffff', '#0f172a');
  const bL = B(body, '#92400e', -0.28, 0.34, 0.43, 0.24, 0.06, 0.06, 0);
  const bR = B(body, '#92400e', 0.28, 0.34, 0.43, 0.24, 0.06, 0.06, 0);
  const mouth = hoop(B, body, '#1e293b', 0, -0.17, 0.42, 0.22);
  const lever = G(body, 0.68, 0, 0);
  B(lever, '#cbd5e1', 0.06, 0, 0, 0.18, 0.08, 0.1, 0);
  B(lever, '#ef4444', 0.17, 0, 0, 0.18, 0.18, 0.18, 1);
  const t1 = G(body, 0, 0.16, 0.16),
    t2 = G(body, 0, 0.14, -0.16);
  B(t1, '#92400e', 0, 0.24, 0, 0.74, 0.56, 0.1, 0);
  B(t1, '#fde68a', 0, 0.24, 0, 0.62, 0.44, 0.12, 0);
  B(t1, '#fef08a', 0.05, 0.28, 0.02, 0.18, 0.14, 0.14, 0);
  B(t2, '#92400e', 0, 0.24, 0, 0.74, 0.56, 0.1, 0);
  B(t2, '#fde68a', 0, 0.24, 0, 0.62, 0.44, 0.12, 0);
  return (seconds, ratio = 0, active = false, still = false) => {
    const s = safeSec(seconds, still),
      r = clamp01(ratio),
      on = active ? 1 : 0;
    const w = 0.5 - 0.5 * Math.cos(s * (2.6 + on * 2));
    const pop = Math.min(1, w * w * (0.6 + on * 0.3) + r * 0.7 + on * 0.15);
    body.position.y = 2.24 + pop * (0.1 + on * 0.06);
    body.rotation.z = still ? 0 : Math.sin(s * 24) * (1 - pop) * (0.04 + on * 0.03);
    body.rotation.x = -pop * 0.16;
    lever.position.y = -0.18 + pop * 0.36;
    t1.position.y = 0.16 + pop * (0.42 + on * 0.1);
    t2.position.y = 0.14 + pop * (0.48 + on * 0.12);
    t1.rotation.z = pop * 0.14;
    t2.rotation.z = -pop * 0.18;
    bL.position.y = 0.34 + pop * 0.08;
    bR.position.y = 0.34 + pop * 0.08;
    bL.rotation.z = 0.2 + pop * 0.22;
    bR.rotation.z = -bL.rotation.z;
    eL.scale.y = 1 + pop * 0.22;
    eR.scale.y = 1 + pop * 0.22;
    mouth.scale.x = 0.85 + pop * 0.4;
    mouth.scale.y = 0.85 + pop * 0.45;
  };
}

const BUILDERS = [boxer, sneaker, corndog, carousel, skull, toaster];

export function midway(G, B, root, kind) {
  const k = Number.isFinite(kind) ? ((Math.trunc(kind) % 6) + 6) % 6 : 0;
  const update = BUILDERS[k](G, B, root);
  update(0, 0, false, true);
  return update;
}
