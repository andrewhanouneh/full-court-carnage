import * as T from 'three';

const GC = new Map(),
  MC = new Map();
const PI = Math.PI,
  HPI = PI * 0.5;
const sin = Math.sin,
  cos = Math.cos;
const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const geo = (k, fn) => {
  let g = GC.get(k);
  if (!g) {
    g = fn();
    GC.set(k, g);
  }
  return g;
};
const box = (w, h, d) => geo(`b:${w}:${h}:${d}`, () => new T.BoxGeometry(w, h, d));
const cyl = (rt, rb, h, s = 10) => geo(`c:${rt}:${rb}:${h}:${s}`, () => new T.CylinderGeometry(rt, rb, h, s));
const sph = (r, w = 10, h = 8) => geo(`s:${r}:${w}:${h}`, () => new T.SphereGeometry(r, w, h));
const con = (r, h, s = 8) => geo(`n:${r}:${h}:${s}`, () => new T.ConeGeometry(r, h, s));
const tor = (r, t, rs = 8, ts = 18) => geo(`t:${r}:${t}:${rs}:${ts}`, () => new T.TorusGeometry(r, t, rs, ts));
const oct = (r) => geo(`o:${r}`, () => new T.OctahedronGeometry(r, 0));

const mat = (c, r = 0.42, m = 0.18, e = 0, ei = 0, op = 1) => {
  const k = `${c}:${r}:${m}:${e}:${ei}:${op}`;
  let x = MC.get(k);
  if (!x) {
    x = new T.MeshStandardMaterial({
      color: c,
      roughness: r,
      metalness: m,
      emissive: e || c,
      emissiveIntensity: e ? ei || 1.1 : 0.12,
      flatShading: true,
      transparent: op < 1,
      opacity: op,
    });
    MC.set(k, x);
  }
  return x;
};

const INK = mat(0x12151f, 0.7, 0.2);
const SLATE = mat(0x273043, 0.45, 0.45);
const STEEL = mat(0x9fb0c7, 0.25, 0.78);
const CHRM = mat(0xdce6f5, 0.15, 0.9);
const WHT = mat(0xf6f8ff, 0.35, 0.05);
const CRM = mat(0xf3e5c3, 0.65, 0.05);
const WOOD = mat(0x6b381e, 0.6, 0.1);
const BRWN = mat(0x9c6b3f, 0.7, 0.05);
const GOLD = mat(0xffc933, 0.25, 0.75);
const RED = mat(0xe6293d, 0.38, 0.18);
const BLUE = mat(0x2e86ff, 0.4, 0.12);
const SKY = mat(0x4fc3ff, 0.45, 0.08);
const TEAL = mat(0x16b8a6, 0.38, 0.25);
const GRN = mat(0x28c95e, 0.42, 0.12);
const PURP = mat(0x6b28d9, 0.36, 0.25);
const SKIN = mat(0xffc7a6, 0.55, 0.02);
const SUIT = mat(0x1b2234, 0.55, 0.15);
const CARD = mat(0xc4955a, 0.8, 0.02);

const ECYN = mat(0x2ef2ff, 0.2, 0.1, 0x00e5ff, 1.35);
const EGRN = mat(0x4dff6e, 0.2, 0.1, 0x1aff55, 1.35);
const ERED = mat(0xff2e4c, 0.2, 0.1, 0xff1a3c, 1.4);
const EYEL = mat(0xffe140, 0.2, 0.1, 0xffc800, 1.35);
const EPK = mat(0xff4fc8, 0.22, 0.1, 0xff22aa, 1.35);
const EPRP = mat(0xb84dff, 0.2, 0.1, 0x9b22ff, 1.4);
const EORG = mat(0xff7b29, 0.2, 0.1, 0xff5500, 1.35);
const EWHT = mat(0xffffff, 0.15, 0.05, 0xd8f0ff, 1.2);
const GVIS = mat(0x14d468, 0.15, 0.1, 0x10b850, 0.55, 0.72);
const BEAMP = mat(0xc066ff, 0.1, 0, 0xb833ff, 1.5, 0.72);
const BEAMR = mat(0xff3344, 0.1, 0, 0xff1122, 1.6, 0.75);

const mk = (g, m, p, r, s) => {
  const o = new T.Mesh(g, m);
  if (p) o.position.set(p[0], p[1], p[2]);
  if (r) o.rotation.set(r[0], r[1], r[2]);
  if (s) o.scale.set(s[0], s[1], s[2]);
  return o;
};
const grp = (p, r) => {
  const g = new T.Group();
  if (p) g.position.set(p[0], p[1], p[2]);
  if (r) g.rotation.set(r[0], r[1], r[2]);
  return g;
};
const add = (p, ...c) => {
  for (const x of c) if (x) p.add(x);
  return p;
};

const mkEyes = (sep, sz, irisM, tilt = 0.28, sclM = WHT) => {
  const g = grp();
  for (const s of [-1, 1]) {
    add(
      g,
      add(
        grp([s * sep, 0, 0]),
        mk(box(sz * 1.36, sz * 1.06, sz * 0.4), INK),
        mk(box(sz * 1.1, sz * 0.78, sz * 0.46), sclM, [0, 0, sz * 0.04]),
        mk(box(sz * 0.5, sz * 0.5, sz * 0.54), irisM, [0, 0, sz * 0.08]),
        mk(box(sz * 1.5, sz * 0.28, sz * 0.58), INK, [0, sz * 0.56, sz * 0.1], [0, 0, s * tilt]),
      ),
    );
  }
  return g;
};

const ohioGeo = () =>
  geo('ohio', () => {
    const s = new T.Shape();
    s.moveTo(-0.62, -0.58);
    s.lineTo(-0.62, 0.68);
    s.lineTo(-0.18, 0.68);
    s.lineTo(-0.08, 0.54);
    s.lineTo(0.3, 0.62);
    s.lineTo(0.62, 0.8);
    s.lineTo(0.62, 0.12);
    s.lineTo(0.52, -0.16);
    s.lineTo(0.24, -0.48);
    s.lineTo(0.02, -0.72);
    s.lineTo(-0.24, -0.56);
    s.lineTo(-0.48, -0.6);
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 1,
    });
    g.translate(0, 0, -0.18);
    return g;
  });

function rig0() {
  const root = grp(),
    body = grp([0, 0.92, 0]);
  add(
    body,
    mk(box(1.16, 0.56, 0.82), RED, [0, 0.1, 0]),
    mk(box(1.24, 0.14, 0.88), INK, [0, 0.34, 0]),
    mk(box(0.86, 0.22, 0.2), ECYN, [0, 0.08, 0.36]),
    mk(box(0.7, 0.12, 0.22), INK, [0, -0.08, 0.36]),
  );
  const screen = grp([0, 1.02, -0.06]);
  add(
    screen,
    mk(box(1.52, 0.96, 0.18), INK),
    mk(box(1.4, 0.84, 0.2), SLATE, [0, 0, 0.01]),
    mk(box(1.16, 0.22, 0.22), INK, [0, -0.16, 0.03]),
    mk(box(0.46, 0.1, 0.22), ECYN, [-0.34, 0.22, 0.03]),
    mk(box(0.3, 0.07, 0.22), EYEL, [-0.42, 0.08, 0.03]),
    mk(cyl(0.06, 0.06, 0.4, 8), STEEL, [-0.38, -0.6, 0]),
    mk(cyl(0.06, 0.06, 0.4, 8), STEEL, [0.38, -0.6, 0]),
  );
  const barPivot = grp([-0.54, -0.16, 0.15]);
  const barFill = mk(box(1.08, 0.14, 0.05), EGRN, [0.54, 0, 0]);
  barPivot.add(barFill);
  const spin = grp([0.42, 0.18, 0.14]);
  for (let k = 0; k < 6; k++) {
    const ang = (k * PI) / 3;
    spin.add(mk(box(0.08, 0.08, 0.05), k % 2 ? ECYN : EYEL, [cos(ang) * 0.16, sin(ang) * 0.16, 0]));
  }
  add(screen, barPivot, spin);
  body.add(screen);

  const stalks = [];
  for (const s of [-1, 1]) {
    const st = grp([s * 0.34, 0.4, 0.32]);
    add(
      st,
      mk(cyl(0.05, 0.06, 0.34, 8), RED, [0, 0.16, 0]),
      mk(box(0.24, 0.22, 0.22), INK, [0, 0.36, 0.02]),
      mk(box(0.18, 0.16, 0.24), WHT, [0, 0.36, 0.04]),
      mk(box(0.09, 0.09, 0.26), ECYN, [0, 0.36, 0.06]),
      mk(box(0.28, 0.06, 0.26), INK, [0, 0.48, 0.06], [0, 0, s * 0.3]),
    );
    body.add(st);
    stalks.push(st);
  }

  const legs = [];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const lg = grp([s * 0.56, -0.1, 0.24 - k * 0.24]);
      add(
        lg,
        mk(box(0.32, 0.1, 0.1), RED, [s * 0.14, 0.02, 0], [0, 0, s * 0.35]),
        mk(box(0.1, 0.78, 0.1), INK, [s * 0.28, -0.36, 0], [0, 0, -s * 0.18]),
        mk(con(0.07, 0.18, 6), GOLD, [s * 0.34, -0.76, 0], [PI, 0, 0]),
      );
      body.add(lg);
      legs.push({ lg, s, k });
    }
  }

  const claws = [];
  for (const s of [-1, 1]) {
    const clw = grp([s * 0.64, 0.1, 0.28]);
    const upper = grp([0, 0.06, 0.34]);
    add(
      upper,
      mk(box(0.28, 0.14, 0.42), RED, [0, 0.06, 0.16]),
      mk(box(0.22, 0.06, 0.36), s > 0 ? EORG : ECYN, [0, -0.01, 0.18]),
    );
    const lower = grp([0, -0.06, 0.34]);
    add(
      lower,
      mk(box(0.24, 0.11, 0.36), SLATE, [0, -0.04, 0.14]),
      mk(con(0.07, 0.2, 6), EYEL, [0, 0.02, 0.34], [HPI, 0, 0]),
    );
    add(clw, mk(box(0.18, 0.18, 0.36), STEEL, [0, 0, 0.16]), upper, lower);
    body.add(clw);
    claws.push({ clw, upper, lower, s });
  }
  root.add(body);

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(+attack || 0, 0, 1),
        p = cl(+phase || 0, 0, 2),
        sp = 1 + p * 0.5;
      body.position.y = 0.92 + sin(t * 4.5 * sp) * 0.06 + a * 0.08;
      body.rotation.z = sin(t * 2.4 * sp) * 0.05;
      body.rotation.x = a * 0.18;
      const prog = (t * 0.28 * sp) % 1;
      barPivot.scale.x = cl(prog > 0.92 ? 0.99 : prog + 0.08 + a * 0.25, 0.08, 1);
      spin.rotation.z = -t * (4 + p * 3.5 + a * 6);
      spin.scale.setScalar(1 + p * 0.15 + a * 0.2);
      screen.rotation.x = -0.08 + sin(t * 3 * sp) * 0.04 - a * 0.14;
      for (let k = 0; k < 2; k++) {
        stalks[k].rotation.z = sin(t * 5 * sp + k * PI) * 0.12;
        stalks[k].rotation.x = a * 0.25;
      }
      for (const { lg, s, k } of legs) {
        const w = sin(t * 7 * sp + k * 2.1 + (s > 0 ? 0 : PI));
        lg.rotation.z = w * 0.16;
        lg.rotation.y = w * 0.12;
      }
      for (const { clw, upper, lower, s } of claws) {
        clw.position.z = 0.28 + a * 0.32 + sin(t * 3.2 * sp + s) * 0.05;
        clw.rotation.y = -s * (0.18 - a * 0.24);
        const snap = 0.18 + Math.abs(sin(t * 5 * sp + s)) * 0.2 + a * 0.45;
        upper.rotation.x = -snap;
        lower.rotation.x = snap * 0.85;
      }
    },
  };
}

function rig1() {
  const root = grp(),
    body = grp([0, 1.38, 0]);
  add(
    body,
    mk(ohioGeo(), RED),
    mk(box(0.92, 0.22, 0.44), INK, [0, -0.26, 0.06]),
    mk(box(0.76, 0.1, 0.46), EYEL, [0, -0.26, 0.08]),
    mk(box(0.56, 0.1, 0.44), GOLD, [0, -0.5, 0.05]),
  );
  const eyes = mkEyes(0.24, 0.17, EYEL, 0.34);
  eyes.position.set(0, 0.18, 0.21);
  body.add(eyes);

  const city = grp([0, 0.62, 0]);
  add(
    city,
    mk(box(0.26, 0.52, 0.24), SLATE, [-0.34, 0.26, 0]),
    mk(box(0.28, 0.06, 0.26), ECYN, [-0.34, 0.38, 0.01]),
    mk(box(0.28, 0.06, 0.26), ECYN, [-0.34, 0.22, 0.01]),
    mk(box(0.28, 0.62, 0.26), STEEL, [0, 0.31, 0.02]),
    mk(con(0.14, 0.28, 4), GOLD, [0, 0.74, 0.02]),
    mk(box(0.26, 0.46, 0.24), PURP, [0.34, 0.23, 0]),
    mk(tor(0.12, 0.03, 6, 12), GOLD, [0.34, 0.5, 0], [HPI, 0, 0]),
  );
  const beacon = mk(oct(0.09), ERED, [0, 0.92, 0.02]);
  city.add(beacon);
  body.add(city);

  const legs = [];
  for (const s of [-1, 1]) {
    const lg = grp([s * 0.28, 0.72, 0]);
    add(
      lg,
      mk(cyl(0.13, 0.15, 0.56, 8), SLATE, [0, -0.28, 0]),
      mk(box(0.32, 0.18, 0.42), INK, [0, -0.63, 0.06]),
      mk(box(0.34, 0.06, 0.44), GOLD, [0, -0.58, 0.06]),
    );
    root.add(lg);
    legs.push({ lg, s });
  }

  const cannons = [];
  for (const s of [-1, 1]) {
    const cn = grp([s * 0.76, -0.02, 0.06]);
    const cob = grp([0, 0, 0.26]);
    add(
      cob,
      mk(cyl(0.11, 0.15, 0.66, 8), GOLD, [0, 0, 0], [HPI, 0, 0]),
      mk(tor(0.14, 0.03, 6, 10), EYEL, [0, 0, -0.16]),
      mk(tor(0.13, 0.03, 6, 10), EYEL, [0, 0, 0]),
      mk(tor(0.12, 0.03, 6, 10), EYEL, [0, 0, 0.16]),
    );
    const flash = mk(con(0.16, 0.36, 7), EORG, [0, 0, 0.52], [HPI, 0, 0]);
    flash.scale.setScalar(0.01);
    cob.add(flash);
    add(
      cn,
      mk(box(0.24, 0.26, 0.32), GRN, [0, 0, -0.06]),
      mk(box(0.08, 0.24, 0.44), GRN, [s * 0.13, -0.04, 0.14], [0, 0, -s * 0.25]),
      mk(box(0.26, 0.08, 0.44), GRN, [0, -0.15, 0.14], [0.22, 0, 0]),
      cob,
    );
    body.add(cn);
    cannons.push({ cn, cob, flash, s });
  }
  root.add(body);

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(+attack || 0, 0, 1),
        p = cl(+phase || 0, 0, 2),
        sp = 1 + p * 0.45;
      const walk = sin(t * 4 * sp);
      body.position.y = 1.38 + Math.abs(walk) * 0.08;
      body.rotation.y = sin(t * 2 * sp) * 0.12;
      body.rotation.x = a * 0.12;
      beacon.rotation.y = t * (3 + p * 4);
      beacon.scale.setScalar(0.85 + p * 0.35 + a * 0.4);
      for (const { lg, s } of legs) {
        lg.rotation.x = walk * 0.35 * s;
      }
      for (const { cn, cob, flash, s } of cannons) {
        cn.rotation.x = -a * 0.12 + sin(t * 3 * sp + s) * 0.08;
        cob.rotation.z = t * (2.5 + p * 3 + a * 10) * s;
        cob.position.z = 0.26 - a * 0.14 * (0.5 + 0.5 * sin(t * 26));
        const fs = a > 0.05 ? 0.5 + a * 0.9 : 0.01;
        flash.scale.set(fs, fs * (0.9 + 0.3 * sin(t * 32)), fs);
      }
    },
  };
}

function rig2() {
  const root = grp(),
    body = grp([0, 1.44, 0]);
  add(
    body,
    mk(box(0.82, 1.56, 0.22), CRM, [0, 0.02, 0]),
    mk(cyl(0.11, 0.11, 1.18, 10), WOOD, [0, 0.84, 0], [0, 0, HPI]),
    mk(cyl(0.11, 0.11, 1.12, 10), WOOD, [0, -0.76, 0], [0, 0, HPI]),
    mk(sph(0.13), GOLD, [-0.6, 0.84, 0]),
    mk(sph(0.13), GOLD, [0.6, 0.84, 0]),
    mk(sph(0.12), GOLD, [-0.57, -0.76, 0]),
    mk(sph(0.12), GOLD, [0.57, -0.76, 0]),
    mk(cyl(0.17, 0.17, 0.08, 12), RED, [0, 0.14, 0.13], [HPI, 0, 0]),
    mk(box(0.14, 0.34, 0.04), RED, [-0.08, -0.08, 0.12], [0, 0, 0.2]),
    mk(box(0.14, 0.34, 0.04), RED, [0.08, -0.08, 0.12], [0, 0, -0.2]),
  );
  for (let k = 0; k < 5; k++) {
    body.add(mk(box(0.62 - (k % 2) * 0.14, 0.045, 0.04), INK, [0, -0.22 - k * 0.11, 0.11]));
  }
  const eyes = mkEyes(0.2, 0.15, ERED, 0.38);
  eyes.position.set(0, 0.52, 0.13);
  const plume = mk(con(0.14, 0.42, 6), ERED, [0, 1.04, 0]);
  add(body, eyes, plume);

  const legs = [];
  for (const s of [-1, 1]) {
    const lg = grp([s * 0.24, 0.68, 0]);
    add(
      lg,
      mk(box(0.22, 0.52, 0.24), SLATE, [0, -0.26, 0]),
      mk(box(0.26, 0.16, 0.36), INK, [0, -0.6, 0.06]),
      mk(box(0.24, 0.1, 0.28), GOLD, [0, -0.18, 0.02]),
    );
    root.add(lg);
    legs.push({ lg, s });
  }

  const shieldArm = grp([-0.58, 0.22, 0.12]);
  add(
    shieldArm,
    mk(box(0.16, 0.46, 0.16), SLATE, [0, -0.16, 0]),
    mk(box(0.14, 0.92, 0.62), RED, [-0.14, -0.12, 0.2], [0, 0.35, 0]),
    mk(box(0.16, 0.8, 0.5), GOLD, [-0.15, -0.12, 0.2], [0, 0.35, 0]),
    mk(box(0.18, 0.68, 0.4), CRM, [-0.16, -0.12, 0.2], [0, 0.35, 0]),
    mk(box(0.2, 0.08, 0.28), INK, [-0.17, 0.06, 0.2], [0, 0.35, 0]),
    mk(box(0.2, 0.08, 0.22), INK, [-0.17, -0.1, 0.2], [0, 0.35, 0]),
    mk(box(0.2, 0.08, 0.26), ERED, [-0.17, -0.26, 0.2], [0, 0.35, 0]),
  );
  const penArm = grp([0.58, 0.28, 0.12]);
  add(
    penArm,
    mk(box(0.16, 0.44, 0.16), SLATE, [0, -0.16, 0]),
    mk(cyl(0.08, 0.09, 0.72, 8), INK, [0.06, -0.2, 0.34], [HPI, 0, 0]),
    mk(tor(0.11, 0.03, 6, 12), GOLD, [0.06, -0.2, 0.68]),
    mk(con(0.11, 0.48, 4), GOLD, [0.06, -0.2, 0.94], [HPI, 0, 0]),
    mk(box(0.04, 0.06, 0.34), EPRP, [0.06, -0.15, 0.88]),
  );
  add(body, shieldArm, penArm);
  root.add(body);

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(+attack || 0, 0, 1),
        p = cl(+phase || 0, 0, 2),
        sp = 1 + p * 0.45;
      const st = sin(t * 4.2 * sp);
      body.position.y = 1.44 + Math.abs(st) * 0.06;
      body.rotation.y = -0.18 + sin(t * 2.2 * sp) * 0.1 + a * 0.42;
      plume.scale.set(1 + p * 0.2, 1 + p * 0.25 + a * 0.2, 1 + p * 0.2);
      for (const { lg, s } of legs) lg.rotation.x = st * 0.32 * s;
      shieldArm.position.z = 0.12 + a * 0.2;
      shieldArm.rotation.y = a * 0.35;
      penArm.rotation.x = -0.35 + sin(t * 3 * sp) * 0.1 + a * 1.15;
      penArm.position.z = 0.12 + a * 0.28;
    },
  };
}

function rig3() {
  const root = grp(),
    soma = grp([0, 1.68, 0]);
  add(
    soma,
    mk(oct(0.46), EPK),
    mk(sph(0.28), ECYN, [0.22, 0.22, -0.06]),
    mk(sph(0.28), EPK, [-0.24, 0.2, -0.04]),
    mk(sph(0.26), EPK, [0.24, -0.18, -0.04]),
    mk(sph(0.26), EPK, [-0.22, -0.2, -0.06]),
    mk(sph(0.24), EPK, [0, 0.34, -0.02]),
    mk(oct(0.22), EWHT, [0, 0.06, 0.2]),
  );
  const eyes = mkEyes(0.2, 0.18, ECYN, 0.22);
  eyes.position.set(0, 0.08, 0.36);
  const halo = mk(tor(0.62, 0.035, 6, 20), ECYN, [0, 0.1, -0.08]);
  add(soma, eyes, halo);

  const tail = [];
  for (let k = 0; k < 5; k++) {
    const seg = grp([0, -0.52 - k * 0.22, -0.05]);
    add(
      seg,
      mk(cyl(0.1 - k * 0.012, 0.08 - k * 0.01, 0.18, 8), k % 2 ? EPK : ECYN),
      mk(tor(0.11 - k * 0.01, 0.02, 6, 10), EYEL, [0, 0, 0], [HPI, 0, 0]),
    );
    soma.add(seg);
    tail.push(seg);
  }

  const arms = [];
  const cfg = [
    [-1, 0.34],
    [1, 0.34],
    [-1, -0.22],
    [1, -0.22],
  ];
  for (let k = 0; k < 4; k++) {
    const [s, oy] = cfg[k];
    const arm = grp([s * 0.42, oy, 0.06]);
    const tip = grp([s * 0.38, 0.06, 0.26]);
    add(
      tip,
      mk(con(0.06, 0.24, 6), EYEL, [0, 0.1, 0.08], [0.4, 0, -s * 0.4]),
      mk(con(0.06, 0.24, 6), ECYN, [0, -0.1, 0.08], [-0.4, 0, -s * 0.4]),
      mk(oct(0.09), EWHT, [0, 0, 0.16]),
    );
    add(arm, mk(cyl(0.06, 0.045, 0.46, 7), EPK, [s * 0.18, 0.02, 0.12], [0.45, 0, -s * 1.15]), tip);
    soma.add(arm);
    arms.push({ arm, tip, s, k });
  }
  const blast = mk(con(0.24, 0.72, 8), ECYN, [0, 0.04, 0.85], [HPI, 0, 0]);
  blast.scale.setScalar(0.01);
  soma.add(blast);
  root.add(soma);

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(+attack || 0, 0, 1),
        p = cl(+phase || 0, 0, 2),
        sp = 1 + p * 0.55;
      soma.position.y = 1.66 + sin(t * 3.4 * sp) * 0.14;
      soma.rotation.z = sin(t * 2.1 * sp) * 0.08;
      halo.rotation.z = t * (2.2 + p * 3);
      halo.rotation.x = sin(t * 1.8 * sp) * 0.4;
      halo.scale.setScalar(0.85 + p * 0.18 + a * 0.22);
      for (let k = 0; k < tail.length; k++) {
        tail[k].position.x = sin(t * 5 * sp - k * 0.7) * (0.06 + k * 0.03);
        tail[k].position.z = -0.05 + cos(t * 4 * sp - k * 0.6) * 0.05;
      }
      for (const { arm, tip, s, k } of arms) {
        arm.rotation.y = -s * (0.2 + a * 0.65) + sin(t * 4.5 * sp + k * 1.4) * 0.18;
        arm.rotation.z = sin(t * 3.8 * sp + k) * 0.22;
        tip.scale.setScalar(0.9 + p * 0.2 + a * 0.45);
      }
      const bs = a > 0.06 ? 0.4 + a * 0.95 : 0.01;
      blast.scale.set(bs, bs, bs);
      blast.rotation.y = t * 14;
    },
  };
}

function rig4() {
  const root = grp(),
    body = grp([0, 1.32, 0]);
  add(
    body,
    mk(box(1.02, 0.66, 0.56), SKY, [0, 0.26, 0]),
    mk(box(0.76, 0.48, 0.48), SKY, [0, -0.24, 0]),
    mk(box(0.58, 0.12, 0.5), WHT, [0, 0.58, 0.02]),
    mk(tor(0.08, 0.025, 6, 12), GOLD, [0.22, 0.28, 0.3]),
    mk(box(0.24, 0.06, 0.04), GOLD, [0.22, 0.2, 0.31]),
    mk(sph(0.24), SKY, [-0.54, 0.42, 0]),
    mk(sph(0.24), SKY, [0.54, 0.42, 0]),
  );
  const head = grp([0, 0.9, 0.02]);
  const paci = grp([0, -0.14, 0.34]);
  add(paci, mk(box(0.24, 0.14, 0.08), EORG), mk(tor(0.09, 0.03, 6, 12), EYEL, [0, -0.06, 0.06]));
  const eyes = mkEyes(0.18, 0.14, BLUE, 0.32);
  eyes.position.set(0, 0.06, 0.3);
  add(
    head,
    mk(sph(0.35), SKIN),
    mk(tor(0.11, 0.045, 6, 12), GOLD, [0, 0.36, 0.04], [0, 0, 0.6]),
    mk(sph(0.09), SKIN, [-0.35, 0, 0]),
    mk(sph(0.09), SKIN, [0.35, 0, 0]),
    eyes,
    paci,
  );
  body.add(head);

  const legs = [];
  for (const s of [-1, 1]) {
    const lg = grp([s * 0.26, 0.84, 0]);
    add(
      lg,
      mk(cyl(0.18, 0.14, 0.44, 8), SKIN, [0, -0.22, 0]),
      mk(cyl(0.14, 0.12, 0.26, 8), SKIN, [0, -0.52, 0]),
      mk(box(0.26, 0.2, 0.36), WHT, [0, -0.74, 0.06]),
      mk(box(0.28, 0.06, 0.38), SKY, [0, -0.66, 0.06]),
    );
    root.add(lg);
    legs.push({ lg, s });
  }

  const arms = [];
  for (const s of [-1, 1]) {
    const arm = grp([s * 0.64, 0.38, 0.04]);
    add(
      arm,
      mk(sph(0.22), SKIN, [s * 0.06, -0.18, 0.08]),
      mk(cyl(0.14, 0.12, 0.36, 8), SKIN, [s * 0.08, -0.1, 0.24], [HPI, 0, 0]),
      mk(sph(0.15), SKIN, [s * 0.08, -0.1, 0.44]),
      mk(cyl(0.045, 0.045, 0.64, 8), CHRM, [s * 0.08, -0.1, 0.46]),
      mk(sph(0.18), s > 0 ? EPK : ECYN, [s * 0.08, 0.22, 0.46]),
      mk(sph(0.18), GOLD, [s * 0.08, -0.42, 0.46]),
      mk(tor(0.19, 0.03, 6, 12), EYEL, [s * 0.08, 0.22, 0.46], [HPI, 0, 0]),
    );
    body.add(arm);
    arms.push({ arm, s });
  }
  root.add(body);

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(+attack || 0, 0, 1),
        p = cl(+phase || 0, 0, 2),
        sp = 1 + p * 0.5;
      const bounce = sin(t * 4.5 * sp);
      body.position.y = 1.32 + Math.abs(bounce) * 0.07 - a * 0.1;
      body.scale.set(1 + p * 0.05 + sin(t * 9 * sp) * 0.02, 1, 1);
      head.rotation.y = sin(t * 2.4 * sp) * 0.14;
      paci.scale.setScalar(1 + Math.abs(sin(t * 8 * sp)) * 0.18);
      for (const { lg, s } of legs) lg.rotation.x = bounce * 0.24 * s;
      for (const { arm, s } of arms) {
        arm.rotation.x = -0.3 + sin(t * 5 * sp + (s > 0 ? 0 : PI)) * 0.32 - a * 1.15;
        arm.rotation.z = s * (0.12 - a * 0.16);
      }
    },
  };
}

function rig5() {
  const root = grp(),
    body = grp([0, 1.34, 0]);
  add(
    body,
    mk(box(0.86, 0.98, 0.56), TEAL),
    mk(box(0.68, 0.22, 0.08), INK, [0, 0.28, 0.27]),
    mk(box(0.58, 0.14, 0.09), EGRN, [0, 0.28, 0.28]),
    mk(box(0.7, 0.46, 0.06), SLATE, [0, -0.14, 0.27]),
  );
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      body.add(mk(box(0.11, 0.09, 0.08), r === 2 && c === 3 ? ERED : WHT, [-0.21 + c * 0.14, 0 - r * 0.13, 0.28]));
    }
  }
  const head = grp([0, 0.74, 0]);
  const eyes = mkEyes(0.16, 0.13, EGRN, 0.24, INK);
  eyes.position.set(0, 0.02, 0.23);
  const visor = mk(box(0.64, 0.06, 0.34), GVIS, [0, 0.16, 0.26], [0.22, 0, 0]);
  const infHalo = grp([0, 0.44, 0]);
  add(infHalo, mk(tor(0.16, 0.04, 6, 14), EYEL, [-0.15, 0, 0]), mk(tor(0.16, 0.04, 6, 14), EYEL, [0.15, 0, 0]));
  add(head, mk(box(0.54, 0.42, 0.44), STEEL), mk(box(0.58, 0.1, 0.48), GOLD, [0, 0.2, 0]), eyes, visor, infHalo);
  body.add(head);

  const legs = [];
  for (const s of [-1, 1]) {
    const lg = grp([s * 0.24, 0.84, 0]);
    add(
      lg,
      mk(cyl(0.09, 0.11, 0.68, 8), STEEL, [0, -0.34, 0]),
      mk(box(0.28, 0.16, 0.38), INK, [0, -0.76, 0.05]),
      mk(tor(0.11, 0.03, 6, 10), GOLD, [0, -0.32, 0], [HPI, 0, 0]),
    );
    root.add(lg);
    legs.push({ lg, s });
  }

  const abArm = grp([-0.58, 0.18, 0.08]);
  const beads = [];
  add(
    abArm,
    mk(box(0.14, 0.44, 0.14), STEEL, [0, -0.14, 0]),
    mk(box(0.12, 0.72, 0.56), GOLD, [-0.12, -0.14, 0.24]),
    mk(box(0.14, 0.6, 0.44), INK, [-0.12, -0.14, 0.24]),
  );
  for (let k = 0; k < 3; k++) {
    const b = mk(sph(0.065), k === 1 ? ECYN : EYEL, [-0.13, 0.04 - k * 0.18, 0.24]);
    abArm.add(b);
    beads.push(b);
  }

  const stampArm = grp([0.58, 0.18, 0.08]);
  const stampHead = grp([0.08, -0.16, 0.44]);
  add(
    stampHead,
    mk(cyl(0.08, 0.08, 0.32, 8), GOLD, [0, 0, 0], [HPI, 0, 0]),
    mk(box(0.28, 0.26, 0.12), ERED, [0, 0, 0.2]),
  );
  add(stampArm, mk(box(0.16, 0.44, 0.16), STEEL, [0, -0.14, 0]), stampHead);
  add(body, abArm, stampArm);
  root.add(body);

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(+attack || 0, 0, 1),
        p = cl(+phase || 0, 0, 2),
        sp = 1 + p * 0.5;
      const st = sin(t * 4 * sp);
      body.position.y = 1.34 + Math.abs(st) * 0.05;
      head.rotation.y = sin(t * 2.5 * sp) * 0.16;
      infHalo.rotation.y = t * (2.6 + p * 3.5);
      infHalo.scale.setScalar(1 + p * 0.15 + a * 0.2);
      for (const { lg, s } of legs) lg.rotation.x = st * 0.3 * s;
      for (let k = 0; k < 3; k++) beads[k].position.z = 0.24 + sin(t * 6 * sp + k * 1.6) * 0.12;
      abArm.rotation.x = sin(t * 3 * sp) * 0.12 - a * 0.25;
      stampArm.rotation.x = -0.25 + sin(t * 3 * sp) * 0.1 + a * 0.65;
      stampHead.position.z = 0.44 + a * 0.34;
    },
  };
}

function rig6() {
  const root = grp(),
    body = grp([0, 1.08, 0]);
  add(
    body,
    mk(box(1.06, 0.42, 0.86), INK),
    mk(box(1.12, 0.1, 0.9), SLATE, [0, 0.18, 0]),
    mk(box(0.84, 0.08, 0.08), ECYN, [0, -0.06, 0.42]),
  );
  for (let k = 0; k < 5; k++) {
    body.add(mk(box(0.08, 0.08, 0.09), k === 2 ? ERED : EGRN, [-0.32 + k * 0.16, 0.08, 0.42]));
  }
  const eyes = mkEyes(0.19, 0.13, ERED, 0.3, INK);
  eyes.position.set(0, 0.24, 0.38);
  add(
    body,
    eyes,
    mk(box(0.09, 0.09, 0.1), ECYN, [-0.38, 0.22, 0.4]),
    mk(box(0.09, 0.09, 0.1), ECYN, [0.38, 0.22, 0.4]),
  );

  const ants = [];
  for (let k = 0; k < 4; k++) {
    const sx = -0.42 + k * 0.28;
    const ant = grp([sx, 0.22, -0.28]);
    add(ant, mk(cyl(0.035, 0.05, 1.02, 7), SLATE, [0, 0.5, 0]), mk(sph(0.06), ECYN, [0, 1.04, 0]));
    body.add(ant);
    ants.push({ ant, k });
  }
  const waves = grp([0, 1.05, -0.04]);
  for (let k = 0; k < 3; k++) {
    waves.add(mk(tor(0.24 + k * 0.18, 0.032, 6, 14), ECYN, [0, k * 0.08, 0], [0, 0, PI * 0.18]));
  }
  const dish = grp([0, 0.46, 0.14]);
  add(dish, mk(con(0.22, 0.22, 10), STEEL, [0, 0, 0], [-HPI, 0, 0]), mk(sph(0.09), ECYN, [0, 0, 0.12]));
  const pulse = mk(tor(0.28, 0.04, 6, 16), ECYN, [0, 0, 0.35]);
  pulse.scale.setScalar(0.01);
  dish.add(pulse);
  add(body, waves, dish);

  const mand = [];
  for (const s of [-1, 1]) {
    const m = grp([s * 0.34, -0.06, 0.44]);
    add(m, mk(box(0.14, 0.14, 0.34), GOLD, [0, 0, 0.16]), mk(box(0.08, 0.08, 0.14), ECYN, [-s * 0.04, 0, 0.34]));
    body.add(m);
    mand.push({ m, s });
  }

  const legs = [];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const lg = grp([s * 0.52, -0.02, 0.28 - k * 0.28]);
      add(
        lg,
        mk(cyl(0.05, 0.05, 0.42, 6), SLATE, [s * 0.16, 0.14, 0], [0, 0, -s * 0.85]),
        mk(cyl(0.05, 0.035, 1.18, 6), INK, [s * 0.34, -0.44, 0], [0, 0, -s * 0.12]),
        mk(sph(0.07), ECYN, [s * 0.32, 0.24, 0]),
      );
      body.add(lg);
      legs.push({ lg, s, k });
    }
  }
  root.add(body);

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(+attack || 0, 0, 1),
        p = cl(+phase || 0, 0, 2),
        sp = 1 + p * 0.55;
      body.position.y = 1.08 + sin(t * 5.2 * sp) * 0.07 - a * 0.1;
      body.position.z = a * 0.22;
      waves.scale.setScalar(0.82 + ((t * 1.4 * sp) % 0.45) + p * 0.15);
      for (const { ant, k } of ants) {
        ant.rotation.z = (k - 1.5) * 0.14 + sin(t * 4 * sp + k) * 0.08;
        ant.rotation.x = -0.15 + a * 0.35;
      }
      for (const { m, s } of mand) m.rotation.y = -s * (0.14 + Math.abs(sin(t * 6 * sp)) * 0.16 + a * 0.32);
      for (const { lg, s, k } of legs) {
        const w = sin(t * 8 * sp + k * 2.1 + (s > 0 ? 0 : PI));
        lg.rotation.z = w * 0.18;
        lg.rotation.y = w * 0.14;
      }
      const ps = a > 0.05 ? 0.5 + a * 1.1 : 0.01;
      pulse.scale.setScalar(ps);
      pulse.position.z = 0.26 + a * 0.55;
    },
  };
}

function rig7() {
  const root = grp(),
    body = grp([0, 1.16, 0]);
  add(
    body,
    mk(box(1.06, 0.12, 0.94), CHRM, [0, -0.44, 0]),
    mk(box(1.08, 0.14, 0.16), RED, [0, -0.42, 0.48]),
    mk(box(0.08, 0.86, 0.92), CHRM, [-0.52, 0.02, 0]),
    mk(box(0.08, 0.86, 0.92), CHRM, [0.52, 0.02, 0]),
    mk(box(1.04, 0.82, 0.08), CHRM, [0, 0.02, -0.44]),
    mk(box(0.92, 0.48, 0.72), INK, [0, -0.1, 0.04]),
    mk(box(0.24, 0.52, 0.24), SKY, [-0.26, 0.18, -0.14]),
    mk(box(0.26, 0.46, 0.22), ERED, [0.22, 0.16, -0.18]),
    mk(cyl(0.09, 0.09, 0.62, 8), BRWN, [0.02, 0.28, -0.08], [0.25, 0, -0.35]),
  );
  for (let k = -3; k <= 3; k++) {
    body.add(mk(con(0.055, 0.18, 5), WHT, [k * 0.13, -0.26, 0.42]));
  }
  const jaw = grp([0, 0.44, -0.34]);
  add(
    jaw,
    mk(box(1.06, 0.14, 0.84), RED, [0, 0.06, 0.42]),
    mk(box(1.12, 0.12, 0.14), RED, [0, 0.42, 0.12]),
    mk(cyl(0.04, 0.04, 0.46, 6), CHRM, [-0.52, 0.24, 0.14]),
    mk(cyl(0.04, 0.04, 0.46, 6), CHRM, [0.52, 0.24, 0.14]),
  );
  for (let k = -3; k <= 3; k++) {
    jaw.add(mk(con(0.055, 0.18, 5), WHT, [k * 0.13, -0.06, 0.78], [PI, 0, 0]));
  }
  const eyes = mkEyes(0.26, 0.18, EYEL, 0.32, ERED);
  eyes.position.set(0, 0.58, 0.2);
  jaw.add(eyes);
  body.add(jaw);

  const wheels = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const w = grp([sx * 0.44, 0.58, sz * 0.38]);
      add(
        w,
        mk(cyl(0.05, 0.05, 0.42, 6), CHRM, [0, -0.2, 0]),
        mk(cyl(0.16, 0.16, 0.1, 10), INK, [0, -0.42, 0], [0, 0, HPI]),
        mk(cyl(0.07, 0.07, 0.12, 8), RED, [0, -0.42, 0], [0, 0, HPI]),
      );
      root.add(w);
      wheels.push({ w, sx, sz });
    }
  }

  const scanArm = grp([0.62, 0.2, 0.16]);
  const laser = mk(box(0.06, 0.05, 0.84), BEAMR, [0.08, -0.06, 0.72]);
  laser.scale.setScalar(0.01);
  add(
    scanArm,
    mk(cyl(0.05, 0.05, 0.46, 6), CHRM, [0.04, -0.1, 0.12], [0.9, 0, 0]),
    mk(box(0.14, 0.2, 0.26), SLATE, [0.08, -0.06, 0.34]),
    mk(box(0.16, 0.08, 0.08), ERED, [0.08, -0.04, 0.46]),
    laser,
  );
  const clubArm = grp([-0.62, 0.2, 0.16]);
  add(
    clubArm,
    mk(cyl(0.05, 0.05, 0.46, 6), CHRM, [-0.04, -0.1, 0.12], [0.9, 0, 0]),
    mk(cyl(0.11, 0.1, 0.74, 8), BRWN, [-0.08, 0.12, 0.36], [0.4, 0, 0.2]),
    mk(tor(0.12, 0.03, 6, 10), GOLD, [-0.08, -0.04, 0.32], [HPI, 0, 0]),
  );
  add(body, scanArm, clubArm);
  root.add(body);

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(+attack || 0, 0, 1),
        p = cl(+phase || 0, 0, 2),
        sp = 1 + p * 0.5;
      body.position.y = 1.16 + sin(t * 6 * sp) * 0.06;
      body.rotation.z = sin(t * 4.5 * sp) * 0.07;
      jaw.rotation.x = -0.18 - Math.abs(sin(t * 5.2 * sp)) * 0.24 - a * 0.42;
      for (const { w, sx, sz } of wheels) {
        w.children[1].rotation.x = t * (6 + p * 4);
        if (sx < 0 && sz > 0) w.rotation.y = sin(t * 19 * sp) * 0.65;
      }
      clubArm.rotation.x = sin(t * 4 * sp) * 0.22 + a * 0.95;
      scanArm.rotation.x = -0.15 + a * 0.2;
      const ls = a > 0.05 ? 0.6 + a * 0.9 : 0.01;
      laser.scale.set(ls, ls, ls);
    },
  };
}

function rig8() {
  const root = grp(),
    body = grp([0, 1.44, 0]);
  add(
    body,
    mk(box(1.12, 1.06, 0.46), GOLD),
    mk(box(0.98, 0.92, 0.5), PURP),
    mk(con(0.32, 0.48, 3), ECYN, [0.04, 0, 0.28], [0, 0, -HPI]),
    mk(box(0.96, 0.36, 0.44), SLATE, [0, 0.74, 0]),
    mk(box(1.02, 0.08, 0.48), ECYN, [0, 0.94, 0]),
  );
  const eyes = mkEyes(0.22, 0.16, ECYN, 0.26, INK);
  eyes.position.set(0, 0.74, 0.24);
  const crown = grp([0, 1.06, 0]);
  add(
    crown,
    mk(box(0.76, 0.12, 0.14), GOLD),
    mk(box(0.14, 0.22, 0.14), EYEL, [-0.28, 0.14, 0]),
    mk(box(0.16, 0.28, 0.14), EYEL, [0, 0.18, 0]),
    mk(box(0.14, 0.22, 0.14), EYEL, [0.28, 0.14, 0]),
  );
  add(body, eyes, crown);

  const base = grp([0, 0.32, 0]);
  add(
    base,
    mk(tor(0.46, 0.05, 6, 16), ECYN, [0, -0.12, 0], [HPI, 0, 0]),
    mk(tor(0.3, 0.04, 6, 14), EYEL, [0, 0.14, 0], [HPI, 0, 0]),
    mk(con(0.28, 0.44, 6), PURP, [0, 0.1, 0], [PI, 0, 0]),
  );

  const setBtn = grp([-0.74, 0.12, 0.1]);
  const cog = grp([0, 0, 0.18]);
  add(cog, mk(tor(0.22, 0.05, 6, 12), GOLD));
  for (let k = 0; k < 6; k++) {
    const a = (k * PI) / 3;
    cog.add(mk(box(0.09, 0.09, 0.08), EYEL, [cos(a) * 0.27, sin(a) * 0.27, 0]));
  }
  add(setBtn, mk(box(0.32, 0.44, 0.24), SLATE), cog);

  const curArm = grp([0.74, 0.12, 0.12]);
  const ripple = mk(tor(0.24, 0.035, 6, 14), ECYN, [0, 0.06, 0.82]);
  ripple.scale.setScalar(0.01);
  add(
    curArm,
    mk(box(0.32, 0.42, 0.24), ERED),
    mk(box(0.16, 0.05, 0.28), WHT, [0, 0, 0.02], [0, 0, 0.78]),
    mk(box(0.16, 0.05, 0.28), WHT, [0, 0, 0.02], [0, 0, -0.78]),
    mk(cyl(0.04, 0.04, 0.74, 6), INK, [0, 0.04, 0.34], [HPI, 0, 0]),
    mk(con(0.18, 0.42, 3), EWHT, [0, 0.06, 0.76], [HPI, 0, 0]),
    ripple,
  );
  add(body, setBtn, curArm);
  add(root, base, body);

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(+attack || 0, 0, 1),
        p = cl(+phase || 0, 0, 2),
        sp = 1 + p * 0.5;
      body.position.y = 1.44 + sin(t * 3.2 * sp) * 0.1;
      crown.position.y = 1.06 + sin(t * 4.5 * sp) * 0.05;
      base.rotation.y = t * (2 + p * 2.5);
      cog.rotation.z = t * (3 + p * 3.5);
      setBtn.position.y = 0.12 + sin(t * 3.8 * sp) * 0.08;
      curArm.position.z = 0.12 + a * 0.34;
      curArm.rotation.x = -0.12 + a * 0.35;
      const rs = a > 0.06 ? 0.5 + a * 1.15 : 0.01;
      ripple.scale.setScalar(rs);
    },
  };
}

function rig9() {
  const root = grp(),
    coreG = grp([0, 1.5, 0]);
  const r1 = mk(tor(0.76, 0.065, 8, 22), GOLD);
  const r2 = mk(tor(0.6, 0.055, 8, 20), BLUE, [0, 0, 0], [HPI, 0, 0]);
  const r3 = mk(tor(0.45, 0.045, 8, 18), EPRP, [0, 0, 0], [0, HPI, 0]);
  const disk = mk(tor(0.34, 0.08, 6, 16), EPK, [0, 0, 0], [HPI * 0.85, 0, 0]);
  add(coreG, mk(sph(0.28), INK), disk, r1, r2, r3);

  const mask = grp([0, 0.04, 0.44]);
  add(
    mask,
    mk(oct(0.22), SLATE, [0, 0, -0.04]),
    mk(box(0.22, 0.22, 0.14), INK),
    mk(box(0.14, 0.14, 0.16), EYEL, [0, 0, 0.02]),
    mk(box(0.11, 0.08, 0.14), ECYN, [-0.22, 0.06, -0.02], [0, 0, -0.3]),
    mk(box(0.11, 0.08, 0.14), ECYN, [0.22, 0.06, -0.02], [0, 0, 0.3]),
    mk(con(0.08, 0.34, 5), GOLD, [-0.14, 0.28, -0.04], [0, 0, 0.35]),
    mk(con(0.08, 0.34, 5), GOLD, [0.14, 0.28, -0.04], [0, 0, -0.35]),
  );
  coreG.add(mask);

  const claws = grp([0, 0.4, 0]);
  for (let k = 0; k < 3; k++) {
    const a = (k * PI * 2) / 3;
    claws.add(mk(con(0.13, 0.48, 5), INK, [cos(a) * 0.34, -0.06, sin(a) * 0.34], [PI, a, 0.25]));
  }
  claws.add(mk(tor(0.42, 0.04, 6, 16), EPRP, [0, 0.12, 0], [HPI, 0, 0]));

  const pylons = [];
  for (const s of [-1, 1]) {
    const py = grp([s * 0.8, 0, 0.12]);
    add(
      py,
      mk(oct(0.18), SLATE),
      mk(con(0.12, 0.38, 6), GOLD, [0, 0.28, 0]),
      mk(con(0.12, 0.38, 6), GOLD, [0, -0.28, 0], [PI, 0, 0]),
      mk(sph(0.11), EPRP, [0, 0, 0.16]),
    );
    coreG.add(py);
    pylons.push({ py, s });
  }
  const lance = mk(con(0.24, 0.92, 8), BEAMP, [0, 0, 0.95], [HPI, 0, 0]);
  lance.scale.setScalar(0.01);
  coreG.add(lance);
  add(root, claws, coreG);

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(+attack || 0, 0, 1),
        p = cl(+phase || 0, 0, 2),
        sp = 1 + p * 0.6;
      coreG.position.y = 1.5 + sin(t * 2.8 * sp) * 0.12;
      r1.rotation.set(t * 1.1 * sp, t * 1.5 * sp, 0);
      r2.rotation.set(HPI + t * 1.9 * sp, 0, t * 1.4 * sp);
      r3.rotation.set(t * 2.5 * sp, HPI + t * 2.1 * sp, 0);
      disk.rotation.z = t * 4 * sp;
      disk.scale.setScalar(1 + p * 0.2 + a * 0.3);
      claws.rotation.y = -t * (1.8 + p * 2.2);
      for (const { py, s } of pylons) {
        py.position.z = 0.12 + a * 0.36 + sin(t * 4 * sp + s) * 0.06;
        py.position.x = s * (0.8 - a * 0.26);
        py.rotation.z = t * 2.5 * s;
      }
      const ls = a > 0.05 ? 0.45 + a * 1.0 : 0.01;
      lance.scale.set(ls, ls, ls);
    },
  };
}

function rig10() {
  const root = grp(),
    body = grp([0, 1.44, 0]);
  add(
    body,
    mk(box(0.86, 0.96, 0.46), SUIT),
    mk(box(0.24, 0.62, 0.48), WHT, [0, 0.16, 0.01]),
    mk(box(0.22, 0.22, 0.5), SUIT, [-0.28, 0.34, 0]),
    mk(box(0.22, 0.22, 0.5), SUIT, [0.28, 0.34, 0]),
    mk(box(0.92, 0.1, 0.48), INK, [0, -0.44, 0]),
    mk(box(0.14, 0.08, 0.5), GOLD, [0, -0.44, 0.02]),
  );
  const tie = grp([0, 0.36, 0.26]);
  add(
    tie,
    mk(box(0.12, 0.12, 0.06), RED),
    mk(box(0.1, 0.52, 0.05), RED, [0, -0.3, 0]),
    mk(con(0.08, 0.16, 4), ERED, [0, -0.62, 0], [PI, 0, 0]),
  );
  body.add(tie);

  const head = grp([0, 0.74, 0.02]);
  const eyes = mkEyes(0.14, 0.12, EYEL, 0.38, INK);
  eyes.position.set(0, 0.06, 0.21);
  add(
    head,
    mk(box(0.42, 0.44, 0.4), RED),
    mk(box(0.28, 0.08, 0.42), WHT, [0, -0.1, 0.02]),
    mk(con(0.09, 0.46, 6), INK, [-0.22, 0.36, 0], [0.2, 0, 0.52]),
    mk(con(0.09, 0.46, 6), INK, [0.22, 0.36, 0], [0.2, 0, -0.52]),
    mk(tor(0.08, 0.025, 6, 10), GOLD, [-0.18, 0.24, 0], [0.2, 0, 0.52]),
    mk(tor(0.08, 0.025, 6, 10), GOLD, [0.18, 0.24, 0], [0.2, 0, -0.52]),
    eyes,
  );
  body.add(head);

  const legs = [];
  for (const s of [-1, 1]) {
    const lg = grp([s * 0.22, 0.94, 0]);
    add(lg, mk(box(0.24, 0.78, 0.26), SUIT, [0, -0.39, 0]), mk(box(0.24, 0.16, 0.38), INK, [0, -0.86, 0.06]));
    root.add(lg);
    legs.push({ lg, s });
  }

  const boxArm = grp([-0.56, 0.34, 0.08]);
  add(
    boxArm,
    mk(box(0.2, 0.56, 0.2), SUIT, [0, -0.22, 0.08], [0.5, 0, 0]),
    mk(box(0.42, 0.38, 0.48), CARD, [-0.08, -0.26, 0.34]),
    mk(cyl(0.07, 0.05, 0.16, 7), EORG, [-0.14, -0.02, 0.26]),
    mk(oct(0.14), GRN, [-0.14, 0.12, 0.26]),
    mk(cyl(0.07, 0.07, 0.16, 8), WHT, [0.02, -0.02, 0.42]),
  );
  const swArm = grp([0.56, 0.34, 0.08]);
  const blade = grp([0.08, -0.32, 0.28]);
  add(
    blade,
    mk(box(0.08, 0.24, 0.08), INK),
    mk(box(0.32, 0.08, 0.12), GOLD, [0, 0.14, 0]),
    mk(box(0.14, 0.96, 0.06), EPK, [0, 0.66, 0]),
    mk(box(0.2, 0.72, 0.04), EORG, [0, 0.68, 0.01]),
  );
  blade.rotation.x = 1.15;
  add(swArm, mk(box(0.2, 0.56, 0.2), SUIT, [0, -0.22, 0.08], [0.4, 0, 0]), blade);
  add(body, boxArm, swArm);
  root.add(body);

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(+attack || 0, 0, 1),
        p = cl(+phase || 0, 0, 2),
        sp = 1 + p * 0.45;
      const st = sin(t * 3.8 * sp);
      body.position.y = 1.44 + Math.abs(st) * 0.05;
      body.rotation.y = -0.14 + sin(t * 2 * sp) * 0.1 + a * 0.48;
      tie.rotation.z = sin(t * 4.5 * sp) * 0.18 + 0.1;
      for (const { lg, s } of legs) lg.rotation.x = st * 0.34 * s;
      boxArm.position.z = 0.08 + a * 0.16;
      boxArm.rotation.x = sin(t * 3 * sp) * 0.1 - a * 0.22;
      swArm.rotation.x = -0.3 + sin(t * 3 * sp) * 0.12 + a * 1.45;
      swArm.rotation.z = -a * 0.35;
      blade.scale.set(1 + p * 0.15, 1 + p * 0.15 + a * 0.2, 1);
    },
  };
}

function rig11() {
  const root = grp(),
    desk = grp([0, 1.06, 0]);
  add(
    desk,
    mk(box(1.74, 0.78, 0.78), WOOD),
    mk(box(1.82, 0.1, 0.86), BRWN, [0, 0.42, 0]),
    mk(box(1.56, 0.54, 0.06), GOLD, [0, 0, 0.39]),
    mk(box(1.44, 0.44, 0.08), WOOD, [0, 0, 0.39]),
    mk(box(0.92, 0.16, 0.1), INK, [0, -0.14, 0.41]),
  );
  const shred = mk(cyl(0.065, 0.065, 0.86, 8), STEEL, [0, -0.14, 0.43], [0, 0, HPI]);
  desk.add(shred);

  const legs = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const lg = grp([sx * 0.72, 0.68, sz * 0.26]);
      add(lg, mk(box(0.16, 0.56, 0.16), WOOD, [0, -0.28, 0]), mk(box(0.2, 0.14, 0.22), GOLD, [0, -0.6, 0.02]));
      root.add(lg);
      legs.push({ lg, sx, sz });
    }
  }

  const dirs = [];
  const specs = [
    { x: -0.54, h: 0.48, tie: TEAL, eye: ECYN, hat: 0 },
    { x: 0, h: 0.56, tie: GOLD, eye: EYEL, hat: 1 },
    { x: 0.54, h: 0.48, tie: RED, eye: ERED, hat: 2 },
  ];
  for (let k = 0; k < 3; k++) {
    const sp = specs[k];
    const d = grp([sp.x, 0.48, -0.02]);
    const eyes = mkEyes(0.095, 0.085, sp.eye, 0.28);
    eyes.position.set(0, sp.h + 0.18, 0.16);
    add(
      d,
      mk(box(0.42, sp.h, 0.32), SUIT, [0, sp.h * 0.5, 0]),
      mk(box(0.12, sp.h * 0.65, 0.34), WHT, [0, sp.h * 0.6, 0]),
      mk(box(0.07, sp.h * 0.55, 0.36), sp.tie, [0, sp.h * 0.54, 0.01]),
      mk(box(0.3, 0.32, 0.3), SKIN, [0, sp.h + 0.18, 0]),
      eyes,
    );
    if (sp.hat === 0) {
      add(
        d,
        mk(box(0.32, 0.1, 0.32), STEEL, [0, sp.h + 0.34, 0]),
        mk(tor(0.06, 0.015, 5, 10), GOLD, [-0.095, sp.h + 0.18, 0.18]),
        mk(tor(0.06, 0.015, 5, 10), GOLD, [0.095, sp.h + 0.18, 0.18]),
      );
    } else if (sp.hat === 1) {
      add(
        d,
        mk(cyl(0.22, 0.22, 0.05, 10), INK, [0, sp.h + 0.36, 0]),
        mk(cyl(0.15, 0.15, 0.24, 10), INK, [0, sp.h + 0.48, 0]),
        mk(cyl(0.16, 0.16, 0.06, 10), GOLD, [0, sp.h + 0.4, 0]),
      );
    } else {
      add(
        d,
        mk(con(0.08, 0.2, 5), INK, [-0.08, sp.h + 0.4, 0], [0, 0, 0.28]),
        mk(con(0.08, 0.24, 5), INK, [0, sp.h + 0.42, 0]),
        mk(con(0.08, 0.2, 5), INK, [0.08, sp.h + 0.4, 0], [0, 0, -0.28]),
      );
    }
    desk.add(d);
    dirs.push(d);
  }

  const gavel = grp([0, 0.88, 0.24]);
  add(
    gavel,
    mk(cyl(0.04, 0.04, 0.52, 7), WOOD, [0, 0.16, 0.18], [0.7, 0, 0]),
    mk(cyl(0.14, 0.14, 0.38, 10), GOLD, [0, 0.36, 0.36], [0, 0, HPI]),
    mk(tor(0.15, 0.03, 6, 12), EYEL, [-0.14, 0.36, 0.36], [0, HPI, 0]),
    mk(tor(0.15, 0.03, 6, 12), EYEL, [0.14, 0.36, 0.36], [0, HPI, 0]),
  );
  const saw = grp([-0.54, 0.72, 0.3]);
  add(
    saw,
    mk(cyl(0.2, 0.2, 0.05, 12), ERED, [0, 0, 0.18], [0, 0, HPI]),
    mk(cyl(0.14, 0.14, 0.07, 10), ECYN, [0, 0, 0.18], [0, 0, HPI]),
  );
  const spear = grp([0.54, 0.74, 0.24]);
  add(
    spear,
    mk(box(0.07, 0.07, 0.66), ERED, [0, 0, 0.26]),
    mk(con(0.12, 0.26, 4), EYEL, [0, 0, 0.66], [HPI, 0, 0]),
  );
  const shock = mk(tor(0.45, 0.05, 6, 18), EYEL, [0, 0.48, 0.22], [HPI, 0, 0]);
  shock.scale.setScalar(0.01);
  add(desk, gavel, saw, spear, shock);
  root.add(desk);

  return {
    root,
    tick(t = 0, attack = 0, phase = 0) {
      const a = cl(+attack || 0, 0, 1),
        p = cl(+phase || 0, 0, 2),
        sp = 1 + p * 0.45;
      const st = sin(t * 4.2 * sp);
      desk.position.y = 1.06 + Math.abs(st) * 0.06;
      desk.rotation.z = sin(t * 2.1 * sp) * 0.04;
      shred.rotation.x = t * (6 + p * 5);
      for (const { lg, sx, sz } of legs) lg.rotation.x = st * 0.35 * sx * sz;
      for (let k = 0; k < 3; k++) {
        dirs[k].position.y = 0.48 + sin(t * 5.2 * sp + k * 1.8) * 0.05;
        dirs[k].rotation.y = sin(t * 2.6 * sp + k * 2) * 0.18 * (1 - a * 0.7);
      }
      gavel.rotation.x = -0.35 + sin(t * 3.5 * sp) * 0.12 + a * 1.15;
      saw.rotation.x = t * (5 + p * 6 + a * 10);
      saw.position.z = 0.3 + a * 0.24;
      spear.position.z = 0.24 + a * 0.34;
      const ss = a > 0.1 ? 0.5 + a * 1.2 : 0.01;
      shock.scale.setScalar(ss);
    },
  };
}

const RIGS = [rig0, rig1, rig2, rig3, rig4, rig5, rig6, rig7, rig8, rig9, rig10, rig11];

export function extraRig(i) {
  const idx = ((Math.floor(+i || 0) % 12) + 12) % 12;
  return RIGS[idx]();
}
