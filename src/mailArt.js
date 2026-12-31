const PI = Math.PI,
  HPI = PI / 2,
  sin = Math.sin,
  cos = Math.cos;
const clamp01 = (v) => (v > 0 ? (v < 1 ? v : 1) : 0);
const safeT = (t, r) => (r || !Number.isFinite(t) ? 0 : t);
const setS = (o, x, y, z) => {
  o.scale.x = x;
  o.scale.y = y;
  o.scale.z = z;
};

function buildParcel(G, B, root) {
  const body = G(root, 0, 1.12, 0);
  B(body, '#12d6c5', 0, 0, 0, 1.04, 0.94, 0.86, 0);
  B(body, '#0aa69c', 0, 0.475, 0, 1.06, 0.03, 0.06, 0);
  B(body, '#0aa69c', 0, -0.475, 0, 1.06, 0.03, 0.06, 0);
  B(body, '#0aa69c', 0, -0.24, 0, 1.08, 0.05, 0.89, 0);
  B(body, '#ffd829', 0, 0, 0, 0.22, 1.02, 0.94, 0);
  B(body, '#ffd829', 0, 0, 0, 1.12, 1.0, 0.2, 0);
  const bow = G(body, 0, 0.53, 0);
  B(bow, '#f2a900', 0, 0.04, 0, 0.18, 0.15, 0.18, 1);
  for (const s of [-1, 1]) {
    const lp = B(bow, '#ffd829', s * 0.17, 0.12, 0, 0.3, 0.3, 0.3, 2);
    lp.rotation.z = -s * 0.45;
    lp.rotation.y = -s * 0.25;
    const tl = B(bow, '#ffd829', s * 0.1, 0.02, -s * 0.14, 0.1, 0.04, 0.22, 0);
    tl.rotation.x = -s * 0.32;
    tl.rotation.y = -0.28;
    B(body, '#f7fbff', s * 0.27, 0.12, 0.43, 0.18, 0.2, 0.1, 1);
    B(body, '#17253a', s * 0.26, 0.13, 0.475, 0.09, 0.11, 0.06, 1);
    B(body, '#ff5d73', s * 0.37, -0.02, 0.43, 0.13, 0.09, 0.07, 1);
  }
  const smile = G(body, 0, -0.08, 0.485);
  B(smile, '#17253a', 0, -0.02, 0.01, 0.18, 0.05, 0.04, 0);
  B(smile, '#17253a', -0.11, 0.02, 0.01, 0.07, 0.06, 0.04, 1);
  B(smile, '#17253a', 0.11, 0.02, 0.01, 0.07, 0.06, 0.04, 1);
  B(body, '#f7fbff', -0.31, 0.12, -0.44, 0.3, 0.24, 0.04, 0);
  B(body, '#17253a', -0.31, 0.09, -0.462, 0.22, 0.05, 0.02, 0);
  B(body, '#ff5d73', 0.3, 0.12, -0.445, 0.18, 0.18, 0.05, 1);
  B(body, '#ffd829', 0.3, -0.06, -0.442, 0.22, 0.07, 0.04, 0);
  const mkWing = (s) => {
    const w = G(body, s * 0.57, 0.12, -0.04);
    B(w, '#f7fbff', s * 0.04, 0, 0, 0.16, 0.16, 0.16, 1);
    let f = B(w, '#f7fbff', s * 0.27, 0.13, -0.02, 0.44, 0.15, 0.08, 0);
    f.rotation.z = s * 0.22;
    f = B(w, '#c8f3f7', s * 0.23, 0.0, 0.01, 0.36, 0.13, 0.07, 0);
    f.rotation.z = s * 0.06;
    f = B(w, '#f7fbff', s * 0.18, -0.11, 0.03, 0.26, 0.11, 0.06, 0);
    f.rotation.z = -s * 0.12;
    f = B(w, '#ffd829', s * 0.48, 0.2, -0.02, 0.11, 0.18, 0.11, 3);
    f.rotation.z = -s * 1.35;
    return w;
  };
  const wingL = mkWing(-1),
    wingR = mkWing(1);
  const update = (t, progress, reduced) => {
    const p = clamp01(progress),
      tm = safeT(t, reduced),
      m = reduced ? 0 : 1;
    const bob = m * sin(tm * 3.2) * 0.14;
    const sq = m * cos(tm * 3.2) * 0.05 - p * 0.06;
    const flap = m * sin(tm * 6.4) * 0.36 + p * 0.24;
    const sweep = 0.12 + p * 0.32 + m * cos(tm * 3.2) * 0.14;
    body.position.x = 0;
    body.position.y = 1.12 + bob + p * 0.14;
    body.position.z = 0;
    body.rotation.x = 0.08 + p * 0.22 + m * sin(tm * 3.2 - 0.6) * 0.08;
    body.rotation.y = m * sin(tm * 1.9) * 0.24 + sin(p * PI) * 0.28;
    body.rotation.z = m * sin(tm * 2.4) * 0.11;
    setS(body, 1 - sq * 0.55, 1 + sq, 1 - sq * 0.55);
    wingL.rotation.x = 0;
    wingL.rotation.y = sweep;
    wingL.rotation.z = -flap;
    wingR.rotation.x = 0;
    wingR.rotation.y = -sweep;
    wingR.rotation.z = flap;
    bow.rotation.z = m * sin(tm * 3.2 - 0.8) * 0.14;
    setS(bow, 1, 1 + m * sin(tm * 6.4) * 0.08 + p * 0.08, 1);
    setS(smile, 1 + p * 0.18 + m * sin(tm * 3.2) * 0.06, 1 + p * 0.22, 1);
  };
  update(0, 0, true);
  return update;
}

function buildMailbox(G, B, root) {
  B(root, '#4d1238', 0, 0.07, 0, 0.86, 0.14, 0.86, 0);
  B(root, '#c9347c', 0, 0.18, 0, 0.56, 0.12, 0.56, 0);
  B(root, '#4d1238', 0, 0.9, -0.02, 0.22, 1.4, 0.22, 0);
  B(root, '#c9347c', 0, 1.44, 0.02, 0.34, 0.12, 0.58, 0);
  const head = G(root, 0, 1.5, 0);
  B(head, '#8f1d5c', 0, 0.32, -0.04, 0.78, 0.56, 0.94, 0);
  B(head, '#8f1d5c', 0, 0.66, -0.04, 0.64, 0.2, 0.98, 0);
  B(head, '#c9347c', 0, 0.78, -0.04, 0.44, 0.12, 1.02, 0);
  B(head, '#26091c', 0, 0.27, 0.435, 0.62, 0.38, 0.05, 0);
  B(head, '#ff6b1a', 0, 0.14, 0.455, 0.42, 0.07, 0.04, 0);
  B(head, '#f7f2f8', 0, 0.34, -0.52, 0.54, 0.3, 0.04, 0);
  B(head, '#ff6b1a', 0, 0.34, -0.542, 0.38, 0.1, 0.02, 0);
  B(head, '#ffd23f', 0, 0.14, -0.52, 0.14, 0.14, 0.06, 1);
  const mouth = G(head, 0, 0.08, 0.49);
  B(mouth, '#c9347c', 0, 0.21, 0.02, 0.68, 0.42, 0.06, 0);
  B(mouth, '#ffd23f', 0, 0.36, 0.065, 0.24, 0.06, 0.05, 0);
  const mkEye = (s) => {
    const e = G(head, s * 0.18, 0.62, 0.45);
    B(e, '#f7f2f8', 0, 0, 0.02, 0.19, 0.21, 0.14, 1);
    B(e, '#161224', -s * 0.01, -0.01, 0.075, 0.09, 0.11, 0.07, 1);
    const br = B(e, '#ffd23f', 0, 0.13, 0.04, 0.21, 0.05, 0.08, 0);
    br.rotation.z = -s * 0.14;
    return e;
  };
  const eyeL = mkEye(-1),
    eyeR = mkEye(1);
  B(head, '#ffd23f', 0.41, 0.34, 0.05, 0.11, 0.11, 0.11, 1);
  const flag = G(head, 0.44, 0.34, 0.05);
  B(flag, '#ff6b1a', 0.03, 0.3, 0, 0.06, 0.64, 0.06, 0);
  B(flag, '#ff6b1a', 0.19, 0.54, 0, 0.28, 0.22, 0.048, 0);
  B(flag, '#ffd23f', 0.21, 0.54, 0, 0.14, 0.09, 0.07, 0);
  const hat = G(head, 0, 0.84, 0);
  B(hat, '#4d1238', 0, 0.05, -0.04, 0.52, 0.14, 0.52, 0);
  B(hat, '#4d1238', 0, 0.37, -0.14, 0.12, 0.54, 0.12, 0);
  B(hat, '#f7f2f8', 0, 0.66, -0.06, 0.96, 0.64, 0.07, 0);
  B(hat, '#ff6b1a', 0, 0.56, -0.018, 0.34, 0.24, 0.03, 0);
  B(hat, '#f7f2f8', 0, 0.56, -0.006, 0.24, 0.15, 0.02, 0);
  B(hat, '#8f1d5c', 0, 0.66, -0.104, 0.84, 0.18, 0.03, 0);
  B(hat, '#ffd23f', 0, 0.66, -0.12, 0.22, 0.22, 0.03, 1);
  B(hat, '#ff6b1a', 0, 0.44, 0.04, 0.14, 0.07, 0.16, 0);
  const rim = B(hat, '#ff6b1a', 0, 0.44, 0.38, 0.56, 0.56, 0.56, 2);
  rim.rotation.x = HPI;
  const net = G(hat, 0, 0.42, 0.38);
  const nc = B(net, '#eae2f0', 0, -0.2, 0, 0.44, 0.4, 0.44, 3);
  nc.rotation.x = PI;
  const nr = B(net, '#eae2f0', 0, -0.34, 0, 0.24, 0.24, 0.24, 2);
  nr.rotation.x = HPI;
  const update = (t, progress, reduced) => {
    const p = clamp01(progress),
      tm = safeT(t, reduced),
      m = reduced ? 0 : 1;
    const blink = m && sin(tm * 2.1) > 0.94 ? 0.2 : 1;
    head.position.y = 1.5 + m * sin(tm * 2.6) * 0.04 + p * 0.06;
    head.rotation.y = m * sin(tm * 1.4) * 0.16;
    head.rotation.z = m * sin(tm * 2.0) * 0.05;
    flag.rotation.x = -1.15 * (1 - p) + m * sin(tm * 5.2) * 0.14;
    flag.rotation.z = -0.14 + m * sin(tm * 4.4) * 0.1;
    mouth.rotation.x = 0.16 + p * 0.92 + m * (0.5 + 0.5 * sin(tm * 3.8)) * 0.22;
    setS(eyeL, 1, blink * (1 + p * 0.12), 1);
    setS(eyeR, 1, blink * (1 + p * 0.12), 1);
    eyeL.rotation.z = 0.05 - p * 0.12;
    eyeR.rotation.z = -0.05 + p * 0.12;
    hat.rotation.x = -0.04 + p * 0.08 + m * sin(tm * 2.6 - 0.5) * 0.04;
    net.rotation.z = m * sin(tm * 4.8) * 0.14;
    setS(net, 1 + p * 0.14, 1 - p * 0.08, 1 + p * 0.14);
  };
  update(0, 0, true);
  return update;
}

function buildGloveCrate(G, B, root) {
  // Leave room for the tilted punch to flatten without clipping the floor.
  const rig = G(root, 0, 0.065, 0);
  const glove = G(rig, 0, 0.16, 0);
  B(glove, '#e01e2b', 0, 0.42, 0, 0.96, 0.84, 0.92, 1);
  B(glove, '#ff424e', 0, 0.24, 0.14, 0.82, 0.44, 0.62, 1);
  B(glove, '#a81320', 0, 0.28, -0.18, 0.78, 0.46, 0.56, 1);
  B(glove, '#a81320', 0, 0.52, 0.36, 0.72, 0.26, 0.26, 1);
  B(glove, '#e01e2b', 0.44, 0.44, 0.16, 0.36, 0.36, 0.38, 1);
  B(glove, '#ff424e', 0.42, 0.28, 0.28, 0.3, 0.3, 0.32, 1);
  B(glove, '#e01e2b', 0, 0.78, 0, 0.72, 0.46, 0.7, 1);
  B(glove, '#f6efe4', 0, 1.06, 0, 0.64, 0.3, 0.64, 0);
  B(glove, '#f7c22e', 0, 1.06, 0, 0.68, 0.1, 0.68, 0);
  const cuff = B(glove, '#d49512', 0, 1.22, 0, 0.66, 0.66, 0.66, 2);
  cuff.rotation.x = HPI;
  const shock = B(rig, '#f7c22e', 0, 0.14, 0, 0.9, 0.9, 0.9, 2);
  shock.rotation.x = HPI;
  const spring = G(rig, 0, 1.36, 0);
  for (let i = 0; i < 5; i++) {
    const c = B(spring, i & 1 ? '#d49512' : '#f7c22e', 0, 0.08 + i * 0.16, 0, 0.58, 0.58, 0.58, 2);
    c.rotation.x = HPI;
    c.rotation.z = i & 1 ? 0.08 : -0.08;
  }
  const crate = G(rig, 0, 2.66, 0);
  B(crate, '#cfa065', 0, 0, 0, 1.12, 0.96, 1.12, 0);
  B(crate, '#9e6d38', 0, 0.45, 0, 1.2, 0.12, 1.2, 0);
  B(crate, '#9e6d38', 0, -0.45, 0, 1.2, 0.12, 1.2, 0);
  B(crate, '#4a2e16', 0, -0.5, 0, 0.84, 0.06, 0.84, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) B(crate, '#9e6d38', sx * 0.54, 0, sz * 0.54, 0.14, 0.86, 0.14, 0);
  }
  B(crate, '#f7f4ee', 0, 0, 0, 1.16, 0.42, 1.16, 0);
  B(crate, '#e6343a', 0, 0.14, 0, 1.184, 0.09, 1.184, 0);
  B(crate, '#1f66d6', 0, -0.14, 0, 1.176, 0.09, 1.176, 0);
  for (const sz of [-1, 1]) {
    B(crate, '#e6343a', 0, 0, sz * 0.588, 0.22, 0.14, 0.03, 0);
    B(crate, '#1f66d6', 0, 0, sz * 0.605, 0.11, 0.11, 0.05, 1);
  }
  B(crate, '#f7c22e', 0, 0.54, 0, 0.34, 0.12, 0.34, 1);
  B(crate, '#e6343a', 0, 0.52, 0, 0.88, 0.04, 0.18, 0);
  const update = (t, progress, reduced) => {
    const p = clamp01(progress),
      tm = safeT(t, reduced),
      m = reduced ? 0 : 1;
    const pre = p > 0.54 && p < 0.84 ? sin(((p - 0.54) / 0.3) * PI) : 0;
    const imp = p > 0.8 ? (p - 0.8) / 0.2 : 0;
    const sq = imp * imp * (3 - 2 * imp),
      air = 1 - sq;
    const jiggle = m * sin(tm * 9.0) * 0.04 * (0.4 + 0.6 * air);
    const gY = 0.16 * air * (1 - 0.6 * pre);
    const gSy = 1 + pre * 0.24 - sq * 0.46 + jiggle;
    const gSx = 1 - pre * 0.11 + sq * 0.34 - jiggle * 0.5;
    const cSy = 1 + pre * 0.06 - sq * 0.24;
    const cSx = 1 - pre * 0.03 + sq * 0.2;
    const cY = 2.66 + pre * 0.18 - sq * 1.18 + m * sin(tm * 4.2) * 0.04 * air;
    const spBot = gY + 1.21 * gSy,
      spTop = cY - 0.49 * cSy;
    const spSy = spTop - spBot > 0.18 ? (spTop - spBot) / 0.8 : 0.225;
    rig.rotation.z = m * sin(tm * 3.4) * 0.07 * air;
    rig.rotation.x = m * cos(tm * 2.7) * 0.05 * air;
    rig.rotation.y = m * sin(tm * 2.1) * 0.12 * (0.35 + 0.65 * air);
    glove.position.y = gY;
    setS(glove, gSx, gSy, gSx);
    spring.position.y = spBot;
    setS(spring, 1 + sq * 0.18, spSy, 1 + sq * 0.18);
    crate.position.y = cY;
    crate.rotation.z = sq * 0.08 + m * sin(tm * 6.5) * 0.05;
    setS(crate, cSx, cSy, cSx);
    shock.visible = imp > 0.05;
    const sh = 0.65 + sq * 0.68;
    setS(shock, sh, sh, 0.28);
  };
  update(0, 0, true);
  return update;
}

export function mailArt(G, B, root, kind) {
  if (kind === 1) return buildMailbox(G, B, root);
  if (kind === 2) return buildGloveCrate(G, B, root);
  return buildParcel(G, B, root);
}
