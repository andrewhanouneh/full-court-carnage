import * as T from 'three';

const M = new Map();
const mat = (c, r = 0.55, m = 0.1, e = 0, ei = 0) => {
  const k = `${c}_${r}_${m}_${e}_${ei}`;
  if (!M.has(k))
    M.set(
      k,
      new T.MeshStandardMaterial({
        color: c,
        roughness: r,
        metalness: m,
        emissive: e,
        emissiveIntensity: ei,
      }),
    );
  return M.get(k);
};
const dyn = (c, e, ei = 1, r = 0.35) =>
  new T.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.1, emissive: e, emissiveIntensity: ei });

const G = {
  b: new T.BoxGeometry(1, 1, 1),
  c: new T.CylinderGeometry(1, 1, 1, 16),
  s: new T.SphereGeometry(1, 14, 10),
  k: new T.ConeGeometry(1, 1, 14),
  t: new T.TorusGeometry(1, 0.22, 10, 20),
};

const add = (p, g, m, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  o.rotation.set(rx, ry, rz);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
};

const grp = (p, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
};

function buildFirehouse(root) {
  const red = mat(0xe63946, 0.5);
  const darkRed = mat(0xb5172d, 0.55);
  const cream = mat(0xfff5dc, 0.65);
  const yel = mat(0xffbe0b, 0.45);
  const org = mat(0xfb6f14, 0.5);
  const navy = mat(0x1d3557, 0.4, 0.2, 0x264675, 0.35);
  const asphalt = mat(0x3a3f4b, 0.85);
  const dark = mat(0x1b1d24, 0.7);
  const chrome = mat(0xe2e8f0, 0.22, 0.75);
  const glass = mat(0x90e0ef, 0.2, 0.3, 0x48cae4, 0.25);
  const sirenMat = dyn(0xff2a55, 0xff1e42, 1.4);

  add(root, G.b, asphalt, 0, 0.125, 0, 7, 0.25, 6);
  add(root, G.b, yel, 0, 0.26, 2.86, 6.8, 0.04, 0.22);
  add(root, G.c, org, 1.65, 0.26, 1.95, 1.05, 0.03, 1.05);

  add(root, G.b, red, 0, 2.95, -1.05, 6.2, 5.4, 3.6);
  add(root, G.b, cream, 0, 0.5, -1.05, 6.4, 0.5, 3.8);
  add(root, G.b, cream, 0, 5.78, -1.05, 6.6, 0.34, 4.0);
  add(root, G.b, darkRed, 0, 6.12, -1.05, 6.2, 0.36, 3.6);

  add(root, G.b, dark, -0.85, 1.85, 0.76, 2.9, 3.1, 0.16);
  add(root, G.b, yel, -0.85, 3.12, 0.85, 2.75, 0.58, 0.16);
  add(root, G.b, cream, -0.85, 3.5, 0.84, 3.2, 0.24, 0.24);

  add(root, G.b, cream, 1.85, 1.45, 0.8, 1.32, 2.35, 0.18);
  add(root, G.b, navy, 1.85, 1.4, 0.86, 1.02, 2.1, 0.12);
  add(root, G.b, cream, 0, 3.92, 0.84, 6.3, 0.18, 0.24);
  add(root, G.b, navy, -1.9, 4.55, 0.8, 1.2, 1.15, 0.14);
  add(root, G.b, navy, -0.25, 4.55, 0.8, 1.2, 1.15, 0.14);
  add(root, G.b, navy, 1.85, 4.55, 0.8, 1.3, 1.15, 0.14);

  add(root, G.b, red, -1.9, 7.35, -1.3, 2.0, 2.3, 2.0);
  add(root, G.b, cream, -1.9, 8.6, -1.3, 2.28, 0.24, 2.28);
  add(root, G.c, yel, -1.9, 8.85, -1.3, 0.68, 0.28, 0.68);
  const trophy = grp(root, -1.9, 9.68, -1.3);
  add(trophy, G.s, org, 0, 0, 0, 0.74, 0.74, 0.74);
  add(trophy, G.t, dark, 0, 0, 0, 0.73, 0.73, 0.14);
  add(trophy, G.t, dark, 0, 0, 0, 0.73, 0.73, 0.14, 0, Math.PI / 2, 0);

  add(root, G.b, chrome, 0.8, 6.8, 0.3, 0.26, 1.65, 0.26);
  add(root, G.b, chrome, 0.8, 7.45, 0.62, 0.26, 0.24, 0.75);
  add(root, G.b, cream, 0.8, 7.6, 1.0, 2.45, 1.62, 0.14);
  add(root, G.b, red, 0.8, 7.35, 1.08, 1.05, 0.74, 0.05);
  add(root, G.b, cream, 0.8, 7.35, 1.11, 0.78, 0.5, 0.04);
  add(root, G.t, org, 0.8, 7.0, 1.58, 0.48, 0.48, 0.42, Math.PI / 2);
  add(root, G.k, cream, 0.8, 6.62, 1.58, 0.44, 0.74, 0.44, 0, 0, Math.PI);

  const ball = grp(root, 1.75, 0.56, 2.15);
  add(ball, G.s, org, 0, 0, 0, 0.31, 0.31, 0.31);
  add(ball, G.t, dark, 0, 0, 0, 0.31, 0.31, 0.08);

  const eng = grp(root, -0.75, 0.25, 1.92);
  add(eng, G.b, red, -0.1, 0.76, 0, 3.25, 0.96, 1.24);
  add(eng, G.b, red, 0.98, 1.38, 0, 1.1, 0.86, 1.2);
  add(eng, G.b, glass, 1.54, 1.44, 0, 0.08, 0.52, 1.02);
  add(eng, G.b, cream, -0.1, 0.84, 0, 3.29, 0.2, 1.27);
  add(eng, G.b, chrome, 1.62, 0.44, 0, 0.18, 0.24, 1.32);
  add(eng, G.s, yel, 1.56, 0.68, 0.36, 0.12, 0.12, 0.12);
  add(eng, G.s, yel, 1.56, 0.68, -0.36, 0.12, 0.12, 0.12);
  for (const wx of [-1.05, 0.95])
    for (const wz of [-0.62, 0.62]) {
      add(eng, G.c, dark, wx, 0.36, wz, 0.36, 0.22, 0.36, Math.PI / 2);
    }
  add(eng, G.b, sirenMat, 1.0, 1.92, 0, 0.26, 0.22, 0.66);

  const lad = grp(eng, -0.95, 1.32, 0);
  add(lad, G.b, chrome, 1.05, 0.08, 0.24, 2.25, 0.1, 0.08);
  add(lad, G.b, chrome, 1.05, 0.08, -0.24, 2.25, 0.1, 0.08);
  for (const rx of [0.2, 0.75, 1.3, 1.85]) add(lad, G.b, chrome, rx, 0.08, 0, 0.08, 0.08, 0.5);

  add(root, G.c, yel, 2.75, 0.62, 2.2, 0.24, 0.72, 0.24);
  add(root, G.s, red, 2.75, 1.0, 2.2, 0.26, 0.2, 0.26);
  add(root, G.c, chrome, 2.75, 0.74, 2.2, 0.11, 0.68, 0.11, 0, 0, Math.PI / 2);

  return (t) => {
    trophy.rotation.y = t * 1.4;
    eng.position.y = 0.25 + Math.abs(Math.sin(t * 9.5)) * 0.04;
    lad.rotation.z = 0.26 + Math.sin(t * 2.4) * 0.18;
    const redOn = Math.sin(t * 14) > 0;
    sirenMat.color.setHex(redOn ? 0xff2a55 : 0x00b4ff);
    sirenMat.emissive.setHex(redOn ? 0xff1e42 : 0x0096ff);

    const u = (t % 2.4) / 2.4;
    let bx,
      by,
      bz,
      sy = 1;
    if (u < 0.55) {
      const p = u / 0.55;
      bx = 1.75 + (0.8 - 1.75) * p;
      bz = 2.15 + (1.58 - 2.15) * p;
      by = 0.56 + (7.05 - 0.56) * p + 2.3 * 4 * p * (1 - p);
      if (p < 0.08) sy = 0.72 + (p / 0.08) * 0.28;
    } else if (u < 0.74) {
      const p = (u - 0.55) / 0.19;
      bx = 0.8;
      bz = 1.58;
      by = 7.05 - 1.55 * p;
    } else {
      const p = (u - 0.74) / 0.26;
      bx = 0.8 + (1.75 - 0.8) * p;
      bz = 1.58 + (2.15 - 1.58) * p;
      by = 5.5 * (1 - p * p) + 0.56 * p * p;
    }
    ball.position.set(bx, by, bz);
    ball.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
    ball.rotation.x = t * 6;
    ball.rotation.z = t * 3;
  };
}

function buildJazzClub(root) {
  const indigo = mat(0x281654, 0.45);
  const violet = mat(0x521d96, 0.45);
  const pink = mat(0xff2a85, 0.35, 0.15, 0xff2a85, 0.45);
  const cyan = mat(0x00f5d4, 0.3, 0.2, 0x00f5d4, 0.55);
  const gold = mat(0xffd166, 0.28, 0.7);
  const vinyl = mat(0x14141c, 0.22, 0.35);
  const silver = mat(0xcbd5e1, 0.25, 0.75);
  const amber = mat(0xff9f1c, 0.3, 0.1, 0xff9f1c, 0.6);
  const velvet = mat(0xb51748, 0.7);
  const lime = mat(0xaaff00, 0.3, 0.1, 0xaaff00, 0.5);
  const marqueeMat = dyn(0xffd166, 0xff9f1c, 1.1);

  for (const fx of [-2.95, 2.95])
    for (const fz of [-2.45, 2.45]) {
      add(root, G.c, vinyl, fx, 0.08, fz, 0.34, 0.16, 0.34);
    }
  add(root, G.b, indigo, 0, 0.56, 0, 7, 0.8, 6);
  add(root, G.b, silver, 0, 0.99, 0, 6.65, 0.08, 5.65);
  add(root, G.b, vinyl, 2.75, 1.05, 1.45, 0.26, 0.06, 1.7);
  add(root, G.b, cyan, 2.75, 1.12, 1.2, 0.36, 0.14, 0.24);
  add(root, G.b, pink, -2.75, 1.07, 2.15, 0.76, 0.14, 0.66);
  add(root, G.s, cyan, -2.75, 1.09, 1.42, 0.16, 0.12, 0.16);

  const platter = grp(root, -0.35, 1.03, -0.15);
  add(platter, G.c, silver, 0, 0.07, 0, 2.72, 0.14, 2.72);
  add(platter, G.c, vinyl, 0, 0.18, 0, 2.62, 0.1, 2.62);
  add(platter, G.t, pink, 0, 0.24, 0, 2.15, 2.15, 0.12, Math.PI / 2);
  add(platter, G.c, amber, 0, 0.24, 0, 1.18, 0.04, 1.18);
  add(platter, G.b, gold, 1.75, 0.245, 0, 0.82, 0.03, 0.14);
  add(platter, G.b, gold, -1.75, 0.245, 0, 0.82, 0.03, 0.14);

  add(root, G.c, silver, 2.65, 1.32, -1.95, 0.44, 0.56, 0.44);
  const arm = grp(root, 2.65, 1.56, -1.95);
  add(arm, G.b, silver, 0, 0, 1.15, 0.12, 0.12, 2.85);
  add(arm, G.b, cyan, 0, -0.14, 2.55, 0.3, 0.22, 0.52);
  add(arm, G.c, gold, 0, 0, -0.35, 0.24, 0.34, 0.24, Math.PI / 2);

  const club = grp(root, -0.35, 1.28, -0.15);
  add(club, G.b, violet, 0, 1.75, 0, 3.2, 3.5, 2.8);
  add(club, G.c, indigo, 0, 2.15, 1.22, 1.12, 4.3, 1.12);
  add(club, G.b, pink, 0, 3.9, -0.08, 2.55, 0.92, 2.25);
  add(club, G.b, cyan, 0, 3.48, 0, 3.36, 0.15, 2.96);
  add(club, G.b, cyan, 0, 4.36, -0.08, 2.7, 0.15, 2.4);
  add(club, G.b, gold, 0, 2.15, 2.02, 2.25, 0.34, 0.85);
  add(club, G.b, marqueeMat, 0, 2.15, 2.47, 2.05, 0.18, 0.08);
  add(club, G.b, velvet, 0, 0.98, 1.78, 1.1, 1.96, 0.55);
  add(club, G.c, gold, -0.78, 0.45, 2.25, 0.08, 0.9, 0.08);
  add(club, G.c, gold, 0.78, 0.45, 2.25, 0.08, 0.9, 0.08);
  add(club, G.b, amber, 0, 3.05, 2.18, 1.25, 0.82, 0.12);
  add(club, G.b, amber, -1.64, 1.9, 0.05, 0.1, 1.5, 1.65);
  add(club, G.b, amber, 1.64, 1.9, 0.05, 0.1, 1.5, 1.65);

  add(club, G.t, gold, 0.05, 4.98, 0.25, 0.45, 0.45, 0.75);
  add(club, G.c, gold, -0.36, 5.95, 0.25, 0.16, 1.95, 0.16, 0, 0, -0.14);
  add(club, G.k, gold, 0.52, 5.75, 0.25, 0.58, 0.95, 0.58, 0, 0, Math.PI - 0.32);
  add(club, G.c, gold, -0.52, 6.98, 0.25, 0.09, 0.72, 0.09, 0, 0, 0.95);
  add(club, G.s, cyan, -0.34, 5.65, 0.44, 0.12, 0.12, 0.12);
  add(club, G.s, cyan, -0.39, 6.18, 0.44, 0.12, 0.12, 0.12);

  const noteCols = [cyan, pink, lime, gold];
  const notes = noteCols.map((nm, i) => {
    const ng = grp(root, 0, 7.6, 0);
    add(ng, G.s, nm, 0, 0, 0, 0.32, 0.23, 0.22, 0, 0, 0.35);
    add(ng, G.b, nm, 0.22, 0.48, 0, 0.1, 0.96, 0.1);
    add(ng, G.b, nm, 0.44, 0.85, 0, 0.44, 0.16, 0.1, 0, 0, -0.45);
    ng.userData = { a: (i * Math.PI) / 2, r: 1.75 + (i % 2) * 0.45, h: 6.7 + (i % 2) * 0.8 };
    return ng;
  });

  return (t) => {
    platter.rotation.y = -t * 1.15;
    arm.rotation.y = -0.24 + Math.sin(t * 2.2) * 0.04;
    club.position.y = 1.28 + Math.abs(Math.sin(t * 4.4)) * 0.12;
    club.rotation.z = Math.sin(t * 4.4) * 0.04;
    const pulse = 0.65 + 0.35 * Math.sin(t * 6.5);
    marqueeMat.emissiveIntensity = 0.7 + pulse * 0.9;
    marqueeMat.emissive.setHex(Math.sin(t * 3.2) > 0 ? 0xff9f1c : 0xff2a85);

    notes.forEach((n, i) => {
      const d = n.userData;
      const a = d.a + t * 1.25;
      const hop = Math.abs(Math.sin(t * 4.4 + i * 1.4));
      n.position.set(-0.35 + Math.cos(a) * d.r, d.h + hop * 0.95, -0.15 + Math.sin(a) * d.r * 0.82);
      n.rotation.y = -a + Math.sin(t * 5 + i) * 0.4;
      n.rotation.z = Math.sin(t * 6 + i) * 0.25;
      const sc = 0.88 + hop * 0.24;
      n.scale.set(sc, 1 / sc, sc);
    });
  };
}

function buildHauntedDiner(root) {
  const teal = mat(0x2ec4b6, 0.42);
  const purple = mat(0x5a189a, 0.5);
  const chrome = mat(0xe2e8f0, 0.2, 0.8);
  const dark = mat(0x1b1b24, 0.7);
  const white = mat(0xf8fafc, 0.45);
  const cake = mat(0xe09f3e, 0.65);
  const cakeAlt = mat(0xd48b28, 0.65);
  const syrup = mat(0x7a3309, 0.14, 0.12);
  const butter = mat(0xffe14d, 0.35);
  const red = mat(0xe63946, 0.45);
  const ghostMat = mat(0xe8fffb, 0.3, 0.05, 0x99ffe6, 0.55);
  const spookyMat = dyn(0xaaff00, 0x88ff00, 1.15);

  add(root, G.b, dark, 0, 0.16, 0, 7, 0.32, 6);
  for (const tx of [-2.1, 0, 2.1]) add(root, G.b, white, tx, 0.33, 2.35, 1.1, 0.04, 0.9);

  add(root, G.b, chrome, 0, 1.02, -0.6, 6.4, 1.4, 4.0);
  add(root, G.b, teal, 0, 2.52, -0.6, 6.3, 1.6, 3.9);
  add(root, G.b, chrome, 0, 1.72, 1.43, 6.55, 0.22, 0.14);
  add(root, G.b, chrome, 0, 3.48, -0.5, 6.65, 0.36, 4.35);
  add(root, G.b, purple, 0, 3.85, -0.6, 6.0, 0.42, 3.6);

  add(root, G.b, purple, 0, 1.65, 1.7, 1.85, 2.65, 0.7);
  add(root, G.b, spookyMat, 0, 1.5, 2.06, 1.2, 2.15, 0.08);
  add(root, G.b, chrome, 0.36, 1.45, 2.13, 0.08, 0.5, 0.08);

  add(root, G.b, spookyMat, -2.0, 2.48, 1.38, 1.8, 1.12, 0.12);
  add(root, G.b, spookyMat, 2.0, 2.48, 1.38, 1.8, 1.12, 0.12);
  for (const ex of [-2.22, -1.78, 1.78, 2.22]) add(root, G.s, dark, ex, 2.56, 1.46, 0.14, 0.18, 0.08);

  add(root, G.c, chrome, 2.55, 1.85, 2.2, 0.1, 3.1, 0.1);
  const sign = grp(root, 2.55, 3.35, 2.2);
  add(sign, G.b, purple, 0, 0, 0, 1.55, 0.96, 0.2);
  add(sign, G.b, spookyMat, 0, 0, 0.12, 1.28, 0.26, 0.06);

  for (const sx of [-2.25, -1.35]) {
    add(root, G.c, chrome, sx, 0.62, 2.2, 0.09, 0.6, 0.09);
    add(root, G.c, red, sx, 0.98, 2.2, 0.34, 0.18, 0.34);
  }

  add(root, G.c, white, 0, 4.17, -0.55, 2.55, 0.22, 2.55);
  const stacks = [
    [0.04, 4.58, -0.55, 2.1],
    [-0.08, 5.18, -0.5, 2.02],
    [0.09, 5.78, -0.6, 1.96],
    [-0.05, 6.38, -0.52, 1.9],
    [0.03, 6.98, -0.56, 1.82],
  ];
  stacks.forEach(([x, y, z, r], i) => add(root, G.c, i % 2 ? cakeAlt : cake, x, y, z, r, 0.6, r));

  add(root, G.c, syrup, 0.03, 7.31, -0.56, 1.58, 0.14, 1.58);
  const drips = [
    [0.55, 6.35, 1.32, 0.22, 2.0, 5.35, 0.28],
    [-0.72, 6.6, 1.24, 0.2, 1.45, 5.88, 0.25],
    [1.85, 6.5, -0.1, 0.2, 1.6, 5.7, 0.26],
    [-1.85, 6.25, -0.3, 0.21, 2.1, 5.2, 0.27],
  ];
  drips.forEach(([x, y, z, r, h, dy, dr]) => {
    add(root, G.c, syrup, x, y, z, r, h, r);
    add(root, G.s, syrup, x, dy, z, dr, dr, dr);
  });
  add(root, G.c, syrup, 0.1, 6.55, -2.4, 0.22, 1.5, 0.22);

  const butterGrp = grp(root, 0.05, 7.66, -0.55);
  add(butterGrp, G.b, butter, 0, 0, 0, 1.18, 0.56, 1.18, 0.08, 0.4, -0.06);

  const dripDrop = add(root, G.s, syrup, 0.55, 5.2, 1.32, 0.18, 0.26, 0.18);

  const ghosts = [0, 1].map((i) => {
    const gg = grp(root, 0, 7.4, 0);
    add(gg, G.s, ghostMat, 0, 0.35, 0, 0.42, 0.42, 0.42);
    add(gg, G.k, ghostMat, 0, -0.05, 0, 0.5, 0.85, 0.5);
    add(gg, G.s, dark, -0.15, 0.4, 0.36, 0.1, 0.13, 0.08);
    add(gg, G.s, dark, 0.15, 0.4, 0.36, 0.1, 0.13, 0.08);
    gg.userData = { o: i * Math.PI, r: 2.35 + i * 0.3, h: 7.3 + i * 0.9 };
    return gg;
  });

  return (t) => {
    sign.rotation.z = -0.14 + Math.sin(t * 2.6) * 0.1;
    butterGrp.rotation.y = Math.sin(t * 1.4) * 0.28;
    butterGrp.position.y = 7.66 + Math.sin(t * 3.2) * 0.04;
    spookyMat.emissiveIntensity = 0.75 + 0.55 * Math.abs(Math.sin(t * 4.5) * Math.cos(t * 1.7));

    const dp = (t * 0.65) % 1;
    dripDrop.position.y = 5.35 - dp * dp * 1.1;
    const ds = dp < 0.85 ? 0.18 : 0.18 * (1 + (dp - 0.85) * 4);
    dripDrop.scale.set(ds, 0.28 * (1 - dp * 0.4), ds);

    ghosts.forEach((g, i) => {
      const a = g.userData.o + t * (i ? -1.15 : 0.95);
      g.position.set(
        Math.cos(a) * g.userData.r,
        g.userData.h + Math.sin(t * 3.4 + i * 2) * 0.55,
        -0.55 + Math.sin(a) * (g.userData.r - 0.35),
      );
      g.rotation.y = Math.atan2(Math.cos(a) * (i ? -1 : 1), -Math.sin(a) * (i ? -1 : 1));
    });
  };
}

function buildLaunchPad(root) {
  const conc = mat(0xcbd5e1, 0.75);
  const deck = mat(0x94a3b8, 0.65);
  const dark = mat(0x1e293b, 0.75);
  const yel = mat(0xffb703, 0.45);
  const red = mat(0xef233c, 0.42);
  const white = mat(0xf8fafc, 0.35);
  const cyan = mat(0x00bbf9, 0.28, 0.2, 0x00bbf9, 0.45);
  const org = mat(0xfb5607, 0.4);
  const bunker = mat(0x3b82f6, 0.48);
  const chrome = mat(0xe2e8f0, 0.22, 0.78);
  const steamMat = mat(0xf1f5f9, 0.85);
  const beaconMat = dyn(0xff5400, 0xff4800, 1.2);
  const flameMat = dyn(0xffbe0b, 0xff6b00, 2.0, 0.2);

  add(root, G.b, conc, 0, 0.22, 0, 7, 0.44, 6);
  add(root, G.b, deck, 0, 0.68, -0.35, 4.3, 0.5, 4.1);
  add(root, G.b, dark, 0, 0.69, 1.35, 1.85, 0.52, 2.2);
  add(root, G.b, yel, 0, 0.48, 2.86, 6.8, 0.14, 0.22);
  for (const hx of [-2.0, 0, 2.0]) add(root, G.b, dark, hx, 0.49, 2.87, 0.72, 0.15, 0.24);
  for (const cx of [-1.05, 1.05])
    for (const cz of [-1.15, 0.45]) {
      add(root, G.b, red, cx, 1.08, cz, 0.24, 0.48, 0.24, 0, 0, cx > 0 ? 0.35 : -0.35);
    }

  add(root, G.b, bunker, 2.35, 1.36, 0.55, 1.9, 1.84, 2.65);
  add(root, G.b, yel, 2.35, 2.38, 0.6, 2.06, 0.28, 2.82);
  add(root, G.b, cyan, 2.35, 1.65, 1.9, 1.42, 0.68, 0.12);
  add(root, G.c, chrome, 2.45, 0.68, 2.35, 0.24, 0.5, 0.24);
  add(root, G.s, beaconMat, 2.45, 0.96, 2.35, 0.24, 0.18, 0.24);

  const dish = grp(root, 2.35, 2.52, 0.2);
  add(dish, G.c, chrome, 0, 0.3, 0, 0.12, 0.6, 0.12);
  add(dish, G.k, white, 0, 0.75, 0.15, 0.68, 0.42, 0.68, Math.PI * 0.72);
  add(dish, G.s, red, 0, 0.88, 0.42, 0.12, 0.12, 0.12);

  for (const gx of [-2.85, -1.65])
    for (const gz of [-1.2, 0.0]) {
      add(root, G.b, red, gx, 4.24, gz, 0.18, 7.6, 0.18);
    }
  for (const gy of [2.8, 5.2, 7.75]) add(root, G.b, white, -2.25, gy, -0.6, 1.5, 0.2, 1.5);
  add(root, G.s, beaconMat, -2.25, 8.15, -0.6, 0.28, 0.28, 0.28);

  const gantryArm = grp(root, -1.6, 5.3, -0.35);
  add(gantryArm, G.b, yel, 0.72, 0, 0, 1.45, 0.24, 0.4);
  add(gantryArm, G.b, white, 1.46, 0, 0, 0.18, 0.42, 0.48);

  const rocket = grp(root, 0, 1.0, -0.35);
  add(rocket, G.s, white, 0, 2.4, 0, 0.96, 2.1, 0.96);
  add(rocket, G.c, red, 0, 2.35, 0, 0.98, 0.62, 0.98);
  add(rocket, G.k, org, 0, 4.45, 0, 0.62, 1.35, 0.62);
  add(rocket, G.c, chrome, 0, 5.25, 0, 0.06, 0.5, 0.06);
  add(rocket, G.s, yel, 0, 5.52, 0, 0.14, 0.14, 0.14);
  add(rocket, G.t, yel, 0, 2.85, 0.88, 0.36, 0.36, 0.36);
  add(rocket, G.s, cyan, 0, 2.85, 0.84, 0.31, 0.31, 0.18);
  add(rocket, G.b, red, -1.04, 0.95, 0.2, 0.62, 1.32, 0.18, 0, 0.35, -0.22);
  add(rocket, G.b, red, 1.04, 0.95, 0.2, 0.62, 1.32, 0.18, 0, -0.35, 0.22);
  add(rocket, G.b, red, 0, 0.95, -1.04, 0.18, 1.32, 0.62, -0.22, 0, 0);
  add(rocket, G.k, dark, 0, 0.45, 0, 0.54, 0.85, 0.54);
  const flame = add(rocket, G.k, flameMat, 0, -0.2, 0, 0.44, 0.9, 0.44, 0, 0, Math.PI);

  const steam = Array.from({ length: 10 }, (_, i) => {
    const sm = add(root, G.s, steamMat, 0, 0.8, 0.6, 0.4, 0.4, 0.4);
    sm.userData = { ph: i / 10, dir: (i % 3) - 1, spread: 0.7 + (i % 4) * 0.38 };
    return sm;
  });

  return (t) => {
    dish.rotation.y = t * 1.7;
    beaconMat.emissiveIntensity = 0.5 + 1.1 * Math.abs(Math.sin(t * 6.5));

    const u = (t % 7) / 7;
    let lift = 0,
      armOpen = 0,
      rumble = 0;
    if (u < 0.18) {
      armOpen = Math.min(1, u / 0.14);
      rumble = Math.max(0, (u - 0.08) / 0.1);
    } else if (u < 0.48) {
      const p = (u - 0.18) / 0.3;
      lift = p * p * (3 - 2 * p) * 4.0;
      armOpen = 1;
      rumble = 1;
    } else if (u < 0.64) {
      lift = 4.0 + Math.sin((u - 0.48) * 39) * 0.14;
      armOpen = 1;
      rumble = 0.75;
    } else if (u < 0.88) {
      const p = (u - 0.64) / 0.24;
      lift = (1 - p * p * (3 - 2 * p)) * 4.0;
      armOpen = 1;
      rumble = 0.8;
    } else {
      armOpen = Math.max(0, 1 - (u - 0.88) / 0.1);
    }

    gantryArm.rotation.y = armOpen * 1.15;
    const jx = rumble * Math.sin(t * 58) * 0.05;
    const jz = rumble * Math.cos(t * 53) * 0.05;
    rocket.position.set(jx, 1.0 + lift, -0.35 + jz);
    rocket.rotation.z = lift > 0.2 ? Math.sin(t * 5.2) * 0.06 : 0;

    flame.visible = rumble > 0.12;
    if (flame.visible) {
      const fl = Math.min(1.15, 0.25 + lift * 0.4) * (0.8 + 0.32 * Math.sin(t * 46));
      flame.scale.set(0.42, fl, 0.42);
      flame.position.y = 0.06 - fl * 0.48;
    }

    const boost = 0.45 + rumble * 0.95;
    steam.forEach((s) => {
      const p = (t * (0.55 + rumble * 0.7) + s.userData.ph) % 1;
      const rad = (0.18 + Math.sin(p * Math.PI) * 0.56) * boost;
      const sx = s.userData.dir * p * 1.75 * s.userData.spread;
      const sz = -0.2 + p * 2.55;
      const sy = Math.max(rad + 0.25, 0.75 + p * 1.55);
      s.position.set(sx, sy, sz);
      s.scale.set(rad, rad * 0.88, rad);
    });
  };
}

export function civic(index) {
  const root = new T.Group();
  const builders = [buildFirehouse, buildJazzClub, buildHauntedDiner, buildLaunchPad];
  const tick = builders[(((index | 0) % 4) + 4) % 4](root);
  return { root, tick };
}
