import * as T from 'three';

const CACHE = { g: {}, m: {}, refs: 0 };
const PI = Math.PI;
const HPI = PI * 0.5;

function acquire() {
  if (!CACHE.refs) {
    CACHE.g = {
      box: new T.BoxGeometry(1, 1, 1),
      cyl: new T.CylinderGeometry(0.5, 0.5, 1, 12),
      cone: new T.ConeGeometry(0.5, 1, 12),
      sph: new T.SphereGeometry(0.5, 12, 10),
      torus: new T.TorusGeometry(0.5, 0.14, 8, 20),
      oct: new T.OctahedronGeometry(0.5, 0),
      tri: new T.CylinderGeometry(0.5, 0.5, 1, 3),
      plane: new T.PlaneGeometry(1, 1),
    };
    CACHE.m = {
      i_body: new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.52, metalness: 0.12 }),
      i_neon: new T.MeshBasicMaterial({ color: 0xffffff }),
      i_trim: new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.28 }),
    };
  }
  CACHE.refs++;
  return CACHE;
}

function getMat(kind, hex) {
  const k = kind + '_' + hex;
  let mat = CACHE.m[k];
  if (!mat) {
    mat =
      kind === 'neon'
        ? new T.MeshBasicMaterial({ color: hex })
        : kind === 'trim'
          ? new T.MeshStandardMaterial({ color: hex, roughness: 0.28, metalness: 0.32 })
          : new T.MeshStandardMaterial({ color: hex, roughness: 0.48, metalness: 0.14 });
    CACHE.m[k] = mat;
  }
  return mat;
}

function release() {
  if (--CACHE.refs > 0) return;
  CACHE.refs = 0;
  for (const k in CACHE.g) CACHE.g[k].dispose();
  for (const k in CACHE.m) CACHE.m[k].dispose();
  CACHE.g = {};
  CACHE.m = {};
}

const hexStr = (h) => '#' + h.toString(16).padStart(6, '0');

function drawIcon(c, kind, x, y, col, alt) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = col;
  c.fillStyle = col;
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (kind === 1) {
    c.beginPath();
    c.arc(0, 0, 18, 0, PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(-14, 14);
    c.lineTo(14, -14);
    c.strokeStyle = alt;
    c.stroke();
  } else if (kind === 2) {
    c.beginPath();
    c.moveTo(-18, -10);
    c.lineTo(-10, 12);
    c.lineTo(14, 12);
    c.lineTo(20, -6);
    c.closePath();
    c.stroke();
    c.beginPath();
    c.arc(-7, 19, 4, 0, PI * 2);
    c.arc(11, 19, 4, 0, PI * 2);
    c.fill();
  } else if (kind === 3) {
    c.beginPath();
    c.moveTo(0, -22);
    c.quadraticCurveTo(18, 0, 10, 18);
    c.quadraticCurveTo(0, 24, -10, 18);
    c.quadraticCurveTo(-18, 0, 0, -22);
    c.fill();
    c.fillStyle = alt;
    c.beginPath();
    c.arc(0, 6, 7, 0, PI * 2);
    c.fill();
  } else if (kind === 4) {
    c.fillRect(-16, -14, 28, 12);
    c.fillStyle = alt;
    c.fillRect(-5, -2, 8, 22);
  } else if (kind === 5) {
    c.beginPath();
    c.moveTo(-12, -10);
    c.lineTo(-9, 18);
    c.lineTo(9, 18);
    c.lineTo(12, -10);
    c.closePath();
    c.fill();
    c.fillStyle = alt;
    c.fillRect(-15, -16, 30, 7);
  } else if (kind === 6) {
    c.beginPath();
    c.moveTo(4, -22);
    c.lineTo(-12, 2);
    c.lineTo(2, 2);
    c.lineTo(-6, 22);
    c.lineTo(14, -4);
    c.lineTo(0, -4);
    c.closePath();
    c.fill();
  } else if (kind === 7) {
    c.beginPath();
    c.moveTo(-20, 4);
    c.lineTo(20, -14);
    c.lineTo(4, 18);
    c.lineTo(-2, 4);
    c.closePath();
    c.fill();
  } else if (kind === 8) {
    c.beginPath();
    c.moveTo(-18, 14);
    c.lineTo(-18, -8);
    c.lineTo(-6, 2);
    c.lineTo(0, -16);
    c.lineTo(6, 2);
    c.lineTo(18, -8);
    c.lineTo(18, 14);
    c.closePath();
    c.fill();
  } else if (kind === 9) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5 - HPI,
        r = i % 2 ? 8 : 20;
      i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
  } else if (kind === 10) {
    c.strokeRect(-16, -14, 32, 28);
    c.beginPath();
    c.moveTo(-16, -2);
    c.lineTo(16, -2);
    c.moveTo(0, -14);
    c.lineTo(0, -2);
    c.strokeStyle = alt;
    c.stroke();
  } else if (kind === 11) {
    c.beginPath();
    c.moveTo(0, -20);
    c.lineTo(16, -12);
    c.lineTo(14, 6);
    c.lineTo(0, 20);
    c.lineTo(-14, 6);
    c.lineTo(-16, -12);
    c.closePath();
    c.stroke();
    c.fillStyle = alt;
    c.beginPath();
    c.arc(0, -2, 6, 0, PI * 2);
    c.fill();
  } else {
    c.beginPath();
    c.moveTo(0, -20);
    c.lineTo(18, 16);
    c.lineTo(-18, 16);
    c.closePath();
    c.fill();
    c.fillStyle = alt;
    c.beginPath();
    c.arc(-4, 6, 3.5, 0, PI * 2);
    c.arc(6, 9, 3.5, 0, PI * 2);
    c.arc(1, -4, 3, 0, PI * 2);
    c.fill();
  }
  c.restore();
}

function makeSign(num, lines, bgHex, neonHex, accHex, fontIdx, disp) {
  if (typeof document === 'undefined') {
    const mat = new T.MeshBasicMaterial({ color: neonHex });
    disp.push(mat);
    return mat;
  }
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 176;
  const c = cv.getContext('2d');
  const bg = hexStr(bgHex),
    neo = hexStr(neonHex),
    acc = hexStr(accHex);

  c.fillStyle = bg;
  c.fillRect(0, 0, 512, 176);

  c.save();
  c.globalAlpha = 0.14;
  c.fillStyle = acc;
  for (let i = -180; i < 560; i += 28) {
    c.beginPath();
    c.moveTo(i, 0);
    c.lineTo(i + 12, 0);
    c.lineTo(i - 36, 176);
    c.lineTo(i - 48, 176);
    c.closePath();
    c.fill();
  }
  c.restore();

  const rr = (x, y, w, h, r) => {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  };

  rr(8, 8, 496, 160, 22);
  c.strokeStyle = neo;
  c.lineWidth = 9;
  c.stroke();
  rr(18, 18, 476, 140, 15);
  c.strokeStyle = acc;
  c.lineWidth = 3;
  c.stroke();

  if (num > 0) {
    c.save();
    c.translate(62, 88);
    c.rotate(((num % 3) - 1) * 0.06);
    c.fillStyle = acc;
    c.beginPath();
    c.arc(0, 0, 36, 0, PI * 2);
    c.fill();
    c.strokeStyle = '#090717';
    c.lineWidth = 5;
    c.stroke();
    c.fillStyle = '#090717';
    c.font = '900 44px "Arial Black","Impact",sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(num), 0, 2);
    c.restore();
    drawIcon(c, num, 456, 88, neo, acc);
  }

  const fonts = [
    'italic 900 ${s}px "Trebuchet MS","Comic Sans MS",cursive,sans-serif',
    '900 ${s}px "Arial Black","Impact",sans-serif',
    'italic 900 ${s}px "Georgia","Times New Roman",serif',
    '900 ${s}px "Verdana","Arial Black",sans-serif',
  ];
  const fTpl = fonts[fontIdx % fonts.length];
  const xMin = num > 0 ? 108 : 34;
  const xMax = num > 0 ? 422 : 478;
  const maxW = xMax - xMin;
  const cx = (xMin + xMax) * 0.5;
  const two = lines.length > 1;
  const baseSz = two ? 50 : lines[0].length <= 4 ? 76 : 56;

  lines.forEach((raw, li) => {
    const txt = raw.toUpperCase();
    let sz = baseSz;
    c.font = fTpl.replace('${s}', sz);
    const mw = c.measureText(txt).width;
    if (mw > maxW) {
      sz = Math.max(24, Math.floor(sz * (maxW / mw)));
      c.font = fTpl.replace('${s}', sz);
    }
    const yBase = two ? (li === 0 ? 61 : 121) : 92;
    const totalW = c.measureText(txt).width;
    let curX = cx - totalW * 0.5;
    c.textAlign = 'left';
    c.textBaseline = 'middle';

    const grad = c.createLinearGradient(0, yBase - sz * 0.55, 0, yBase + sz * 0.55);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, li ? acc : neo);
    grad.addColorStop(1, li ? neo : acc);

    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      const cw = c.measureText(ch).width;
      const hash = Math.sin((num + 1) * 31 + li * 17 + i * 7.3);
      const jy = hash * 2.6;
      const jr = Math.cos((num + 2) * 19 + i * 5.1) * 0.045;
      c.save();
      c.translate(curX + cw * 0.5, yBase + jy);
      c.rotate(jr);
      c.lineJoin = 'round';
      c.lineWidth = 10;
      c.strokeStyle = '#090717';
      c.strokeText(ch, -cw * 0.5 + 3, 4);
      c.lineWidth = 6;
      c.strokeStyle = '#090717';
      c.strokeText(ch, -cw * 0.5, 0);
      c.fillStyle = grad;
      c.fillText(ch, -cw * 0.5, 0);
      c.restore();
      curX += cw;
    }

    if (!two || li === 1) {
      c.save();
      c.strokeStyle = neo;
      c.lineWidth = 4;
      c.lineCap = 'round';
      const uy = yBase + sz * 0.48;
      c.beginPath();
      c.moveTo(cx - Math.min(maxW * 0.45, totalW * 0.48), uy);
      c.quadraticCurveTo(cx, uy - 5, cx + Math.min(maxW * 0.45, totalW * 0.48), uy + 2);
      c.stroke();
      c.restore();
    }
  });

  const tex = new T.CanvasTexture(cv);
  if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  const mat = new T.MeshBasicMaterial({ map: tex });
  disp.push(tex, mat);
  return mat;
}

const SHOPS = [
  {
    n: 1,
    lines: ["Grandma's", 'Garage'],
    x: -11,
    z: -15,
    h: 4.6,
    wall: 0x1fd6b8,
    acc: 0xff4d94,
    neo: 0x6bffea,
    trim: 0x22263c,
    awn: 0xff4d94,
    bg: 0x12192b,
    f: 0,
  },
  {
    n: 2,
    lines: ['Supermarket'],
    x: -11,
    z: -9,
    h: 5.7,
    wall: 0xffe033,
    acc: 0xff2e55,
    neo: 0x52ff7a,
    trim: 0xf4f7ff,
    awn: 0xff2e55,
    bg: 0x1a1326,
    f: 1,
  },
  {
    n: 3,
    lines: ['Lava Labs'],
    x: -11,
    z: -3,
    h: 6.3,
    wall: 0x271d47,
    acc: 0xff5500,
    neo: 0xffc824,
    trim: 0x141024,
    awn: 0xff4500,
    bg: 0x180914,
    f: 3,
  },
  {
    n: 4,
    lines: ['Dad Depot'],
    x: -11,
    z: 3,
    h: 5.1,
    wall: 0xff6d1c,
    acc: 0x2255dd,
    neo: 0xfff05a,
    trim: 0x242c3d,
    awn: 0x2255dd,
    bg: 0x111a2e,
    f: 1,
  },
  {
    n: 5,
    lines: ['Intern Inc'],
    x: -11,
    z: 9,
    h: 6.5,
    wall: 0x23335c,
    acc: 0x00d9ff,
    neo: 0xfaff38,
    trim: 0xdce7ff,
    awn: 0xff2a85,
    bg: 0x0c162b,
    f: 3,
  },
  {
    n: 6,
    lines: ['Appliance', 'Wars'],
    x: -11,
    z: 15,
    h: 4.9,
    wall: 0xd8e2f5,
    acc: 0xff1e42,
    neo: 0x00f0ff,
    trim: 0x1d2236,
    awn: 0xff1e42,
    bg: 0x141229,
    f: 1,
  },
  {
    n: 7,
    lines: ['Air Chaos'],
    x: 11,
    z: -15,
    h: 5.4,
    wall: 0x1c8cff,
    acc: 0xff7b00,
    neo: 0xff3bb5,
    trim: 0xf0f6ff,
    awn: 0xff7b00,
    bg: 0x0e1830,
    f: 0,
  },
  {
    n: 8,
    lines: ['HOA'],
    x: 11,
    z: -9,
    h: 4.3,
    wall: 0x7ae582,
    acc: 0xffd166,
    neo: 0xff335c,
    trim: 0xffffff,
    awn: 0x2b9348,
    bg: 0x11241a,
    f: 2,
  },
  {
    n: 9,
    lines: ['Wizard', 'School'],
    x: 11,
    z: -3,
    h: 6.6,
    wall: 0x6b21a8,
    acc: 0xffd700,
    neo: 0x3bf5ff,
    trim: 0x1e1348,
    awn: 0x9333ea,
    bg: 0x130b29,
    f: 2,
  },
  {
    n: 10,
    lines: ['Moving Co'],
    x: 11,
    z: 3,
    h: 5.0,
    wall: 0xe2a03f,
    acc: 0x00c2e8,
    neo: 0xffe44d,
    trim: 0x182542,
    awn: 0x00b4d8,
    bg: 0x141c2e,
    f: 1,
  },
  {
    n: 11,
    lines: ['Mall Patrol'],
    x: 11,
    z: 9,
    h: 4.7,
    wall: 0x1e3a6d,
    acc: 0xffbe0b,
    neo: 0x00ccff,
    trim: 0xd9e6ff,
    awn: 0xff1e56,
    bg: 0x0c1529,
    f: 3,
  },
  {
    n: 12,
    lines: ['Last Slice'],
    x: 11,
    z: 15,
    h: 5.6,
    wall: 0xe63946,
    acc: 0xffca3a,
    neo: 0x3dffb0,
    trim: 0xfff1d0,
    awn: 0x2ec4b6,
    bg: 0x210d14,
    f: 0,
  },
];

export function town(parent) {
  const C = acquire();
  const root = new T.Group();
  root.name = 'neon-mini-plaza';
  if (parent && parent.add) parent.add(root);

  const disp = [];
  const iMeshes = [];
  const anims = [];
  const buckets = {};

  const _m = new T.Matrix4(),
    _m2 = new T.Matrix4(),
    _sm = new T.Matrix4();
  const _q = new T.Quaternion(),
    _e = new T.Euler(),
    _p = new T.Vector3(),
    _s = new T.Vector3(),
    _c = new T.Color();

  function add(mk, gk, x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0, baseMat = null) {
    const k = mk + ':' + gk;
    let b = buckets[k];
    if (!b) b = buckets[k] = { mk, gk, list: [] };
    _e.set(rx, ry, rz);
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(sx, sy, sz);
    _m2.compose(_p, _q, _s);
    if (baseMat) _m.multiplyMatrices(baseMat, _m2);
    else _m.copy(_m2);
    b.list.push(Float32Array.from(_m.elements), col);
  }

  function mesh(par, mk, gk, x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0) {
    const m = new T.Mesh(C.g[gk], getMat(mk, col));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.set(rx, ry, rz);
    if (mk !== 'neon') {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    par.add(m);
    return m;
  }

  SHOPS.forEach((s) => {
    const rotY = s.x < 0 ? HPI : -HPI;
    _e.set(0, rotY, 0);
    _q.setFromEuler(_e);
    _p.set(s.x, 0, s.z);
    _s.set(1, 1, 1);
    _sm.compose(_p, _q, _s);
    const A = (mk, gk, x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0) =>
      add(mk, gk, x, y, z, sx, sy, sz, col, rx, ry, rz, _sm);

    const h = s.h;
    const bh = h - 0.42;

    // 4x4 curb plinth + glowing front edge
    A('trim', 'box', 0, 0.11, 0, 4.0, 0.22, 4.0, 0x262940);
    A('neon', 'box', 0, 0.18, 1.98, 3.88, 0.06, 0.07, s.neo);

    // Main building body (inside 4x4)
    A('body', 'box', 0, 0.22 + bh * 0.5, -0.06, 3.74, bh, 3.68, s.wall);

    // 4 corner pilasters + mid-belt + stepped parapet cornice
    for (const sx of [-1.84, 1.84]) {
      for (const sz of [-1.86, 1.74]) {
        A('trim', 'box', sx, 0.22 + bh * 0.5, sz, 0.22, bh + 0.08, 0.22, s.trim);
      }
    }
    A('trim', 'box', 0, h - 0.16, -0.06, 3.96, 0.28, 3.88, s.trim);
    A('body', 'box', 0, h - 0.01, -0.06, 3.52, 0.12, 3.44, s.bg);
    // Roofline neon ring (front & sides)
    A('neon', 'box', 0, h - 0.08, 1.9, 3.92, 0.09, 0.08, s.neo);
    A('neon', 'box', -1.97, h - 0.08, -0.06, 0.08, 0.09, 3.82, s.acc);
    A('neon', 'box', 1.97, h - 0.08, -0.06, 0.08, 0.09, 3.82, s.acc);

    // Alley-side details (AC unit + conduit pipe + side neon stripe)
    A('trim', 'box', -1.94, 1.4, -0.4, 0.22, 0.55, 0.72, 0x3b4261);
    A('neon', 'cyl', -2.04, 1.4, -0.4, 0.36, 0.05, 0.36, s.neo, 0, 0, HPI);
    A('trim', 'cyl', 1.93, bh * 0.55, -0.8, 0.12, bh * 0.85, 0.12, 0x3b4261);
    A('neon', 'box', 1.92, 2.2, 0.55, 0.06, 1.5, 0.12, s.acc);

    // Walk-up storefront facade (z ~ 1.78..2.18, facing center x0)
    const doorX = s.n === 2 || s.n === 4 || s.n === 8 || s.n === 11 ? 0 : s.n % 2 ? -0.95 : 0.95;
    const winX = doorX === 0 ? 0 : -doorX * 0.72;

    if (s.n === 1) {
      // Grandma's Garage: ribbed roll-up bay door + side cozy walk-up door
      A('trim', 'box', 0.58, 1.28, 1.82, 1.92, 2.1, 0.14, 0x20253a);
      for (let r = 0; r < 5; r++) {
        A('body', 'box', 0.58, 0.48 + r * 0.38, 1.88, 1.72, 0.28, 0.06, r % 2 ? 0xfff1cc : 0xdbe6ff);
      }
      A('trim', 'box', -1.06, 1.18, 1.84, 0.92, 1.92, 0.14, 0x20253a);
      A('body', 'box', -1.06, 1.16, 1.9, 0.74, 1.76, 0.06, 0xff4d94);
      A('neon', 'box', -1.06, 1.48, 1.95, 0.46, 0.52, 0.04, 0xfff5a8);
      A('neon', 'sph', -0.78, 1.08, 1.98, 0.1, 0.1, 0.1, 0xffe64d);
    } else if (doorX === 0) {
      // Symmetrical double doors + flanking showcase windows
      A('trim', 'box', 0, 1.2, 1.84, 1.46, 1.96, 0.16, s.trim);
      A('neon', 'box', -0.32, 1.24, 1.91, 0.54, 1.7, 0.06, s.bg === 0x11241a ? 0xfff3b0 : 0xaef7ff);
      A('neon', 'box', 0.32, 1.24, 1.91, 0.54, 1.7, 0.06, s.bg === 0x11241a ? 0xfff3b0 : 0xaef7ff);
      A('trim', 'box', 0, 1.2, 1.95, 0.09, 1.84, 0.08, 0x16192b);
      A('neon', 'box', -0.1, 1.12, 1.98, 0.05, 0.36, 0.05, s.acc);
      A('neon', 'box', 0.1, 1.12, 1.98, 0.05, 0.36, 0.05, s.acc);
      for (const fx of [-1.25, 1.25]) {
        A('trim', 'box', fx, 1.38, 1.84, 0.88, 1.28, 0.14, 0x181c30);
        A('neon', 'box', fx, 1.38, 1.9, 0.72, 1.1, 0.06, s.n === 2 ? 0xfff3a1 : s.neo);
      }
    } else {
      // Walk-up door + wide display counter window
      A('trim', 'box', doorX, 1.2, 1.84, 1.04, 1.96, 0.16, 0x16192b);
      A('body', 'box', doorX, 1.18, 1.9, 0.84, 1.78, 0.08, s.acc);
      A('neon', 'box', doorX, 1.54, 1.95, 0.58, 0.78, 0.05, 0xc8faff);
      A('neon', 'sph', doorX + (doorX < 0 ? 0.28 : -0.28), 1.08, 1.99, 0.11, 0.11, 0.11, 0xffe44d);
      A('trim', 'box', winX, 1.42, 1.84, 1.82, 1.32, 0.16, 0x16192b);
      A('neon', 'box', winX, 1.44, 1.9, 1.62, 1.1, 0.06, s.n === 3 ? 0xff7b1c : s.n === 12 ? 0xffe066 : 0xb8f6ff);
      A('trim', 'box', winX, 0.74, 1.96, 1.92, 0.14, 0.28, s.trim);
      // Display sill micro-props
      for (let k = -1; k <= 1; k++) {
        A('body', k === 0 ? 'cyl' : 'box', winX + k * 0.48, 0.96, 1.96, 0.24, 0.28, 0.2, k === 0 ? s.neo : s.acc);
      }
    }

    // Upper-floor windows for taller shops (h >= 5.3m)
    if (h >= 5.3) {
      const wy = h - 1.92;
      const cols = s.n === 5 ? [-1.15, -0.38, 0.38, 1.15] : [-1.05, 0, 1.05];
      cols.forEach((wx) => {
        A('trim', 'box', wx, wy, 1.83, s.n === 5 ? 0.62 : 0.74, 0.82, 0.12, 0x171a2e);
        A(
          'neon',
          'box',
          wx,
          wy,
          1.89,
          s.n === 5 ? 0.48 : 0.58,
          0.64,
          0.05,
          s.n === 9 ? 0x3bf5ff : s.n === 3 ? 0xff6200 : 0xfff1a8,
        );
      });
    }

    // Awning / walk-up canopy (at y ~ 2.45)
    if (s.n === 8) {
      // HOA miniature white picket fence + gable portico
      for (let px = -1.68; px <= 1.69; px += 0.28) {
        if (Math.abs(px) > 0.68) A('body', 'box', px, 0.54, 1.96, 0.1, 0.64, 0.06, 0xffffff);
      }
      A('body', 'tri', 0, 2.58, 2.02, 2.2, 0.56, 0.72, 0xffffff, -HPI, 0, 0);
      A('body', 'box', -1.42, 0.52, 1.72, 0.42, 0.42, 0.42, 0x16a34a);
      A('body', 'box', 1.42, 0.52, 1.72, 0.42, 0.42, 0.42, 0x16a34a);
    } else if (s.n === 2 || s.n === 12) {
      // Striped arcade awning + walk-up crates/counter
      for (let i = 0; i < 6; i++) {
        const ax = -1.45 + i * 0.58;
        A('body', 'box', ax, 2.48, 2.04, 0.56, 0.16, 0.68, i % 2 ? 0xffffff : s.awn, 0.32, 0, 0);
      }
      if (s.n === 2) {
        for (const fx of [-1.25, 1.25]) {
          A('body', 'box', fx, 0.46, 1.98, 0.78, 0.42, 0.34, 0xc87d32);
          A('body', 'sph', fx - 0.18, 0.74, 1.98, 0.22, 0.22, 0.22, 0xff5917);
          A('body', 'sph', fx + 0.14, 0.74, 1.98, 0.22, 0.22, 0.22, 0x4dff5e);
        }
      }
    } else {
      // Bold cantilevered neon arcade canopy
      A('body', 'box', 0, 2.44, 2.04, 3.46, 0.2, 0.62, s.awn);
      A('neon', 'box', 0, 2.44, 2.36, 3.42, 0.08, 0.06, s.neo);
    }

    // Dedicated Hand-Lettered Canvas Sign mounted prominently facing center x0
    const signY = h - 0.72;
    A('trim', 'box', 0, signY, 1.96, 3.58, 1.18, 0.2, 0x111326);
    A('neon', 'box', 0, signY + 0.6, 2.04, 3.62, 0.07, 0.08, s.neo);
    A('neon', 'box', 0, signY - 0.6, 2.04, 3.62, 0.07, 0.08, s.acc);
    const signMat = makeSign(s.n, s.lines, s.bg, s.neo, s.acc, s.f, disp);
    const signMesh = new T.Mesh(C.g.plane, signMat);
    signMesh.scale.set(3.42, 1.1, 1);
    signMesh.position.set(s.x + (s.x < 0 ? 2.08 : -2.08), signY, s.z);
    signMesh.rotation.y = rotY;
    root.add(signMesh);

    // Themed Roof Props (static support via A + animated hero group piv)
    const piv = new T.Group();
    piv.position.set(s.x, h, s.z);
    piv.rotation.y = rotY;
    root.add(piv);

    if (s.n === 1) {
      // 1 Grandma's Garage: spinning giant tire + rocking wrench + pink yarn ball
      A('trim', 'box', -0.9, h + 0.25, 0, 0.26, 0.5, 0.26, 0x262b42);
      A('body', 'sph', 1.05, h + 0.55, 0.2, 0.96, 0.96, 0.96, 0xff4d94);
      A('neon', 'torus', 1.05, h + 0.55, 0.2, 1.02, 1.02, 0.8, 0xffe66d, 0.7, 0.4, 0);
      A('trim', 'cyl', 1.05, h + 0.85, 0.2, 0.07, 1.5, 0.07, 0xfff1cc, 0, 0, 0.65);
      const wheel = new T.Group();
      wheel.position.set(-0.65, 1.05, 0.2);
      piv.add(wheel);
      mesh(wheel, 'trim', 'torus', 0, 0, 0, 1.65, 1.65, 2.3, 0x1b1e30);
      mesh(wheel, 'neon', 'torus', 0, 0, 0, 1.02, 1.02, 1.1, 0x6bffea);
      mesh(wheel, 'body', 'box', 0, 0, 0, 0.9, 0.18, 0.24, 0xff4d94);
      mesh(wheel, 'body', 'box', 0, 0, 0, 0.18, 0.9, 0.24, 0xff4d94);
      anims.push((ph) => {
        wheel.rotation.z = -ph * 1.9;
      });
    } else if (s.n === 2) {
      // 2 Supermarket: giant neon shopping cart + fruit + spinning star tag
      A('trim', 'box', -0.2, h + 0.62, 0, 1.9, 0.9, 1.2, 0xdbe6ff);
      A('neon', 'box', -0.2, h + 1.08, 0.62, 1.96, 0.1, 0.1, 0x52ff7a);
      A('body', 'cyl', -1.25, h + 1.25, 0, 0.12, 1.1, 0.12, 0xff2e55, 0, 0, 0.4);
      A('body', 'sph', -0.55, h + 1.28, 0.1, 0.72, 0.72, 0.72, 0xff6b1a);
      A('body', 'sph', 0.2, h + 1.32, -0.1, 0.68, 0.68, 0.68, 0x4dff5e);
      A('body', 'sph', -0.1, h + 1.48, 0.28, 0.56, 0.56, 0.56, 0xff2e55);
      const star = mesh(piv, 'neon', 'oct', 1.15, 1.35, 0.3, 0.78, 0.78, 0.35, 0xffe033);
      anims.push((ph, c) => {
        star.rotation.y = ph * 2.2;
        star.position.y = 1.35 + Math.sin(ph * 3) * 0.16 * (1 - 0.6 * c);
      });
    } else if (s.n === 3) {
      // 3 Lava Labs: volcano cauldron + rising magma orbs + lab coils
      A('trim', 'cone', 0, h + 0.75, 0, 2.5, 1.5, 2.5, 0x1b1433);
      A('neon', 'cyl', 0, h + 1.42, 0, 0.96, 0.16, 0.96, 0xff6200);
      A('trim', 'cyl', -1.35, h + 0.6, -0.8, 0.35, 1.2, 0.35, 0x3b2d66);
      A('neon', 'torus', -1.35, h + 0.95, -0.8, 0.62, 0.62, 0.62, 0xffc824, HPI, 0, 0);
      const orbs = [0, 1, 2].map((i) =>
        mesh(
          piv,
          'neon',
          'sph',
          (i - 1) * 0.32,
          1.5,
          ((i % 2) - 0.5) * 0.25,
          0.38,
          0.38,
          0.38,
          i === 1 ? 0xffe14d : 0xff4500,
        ),
      );
      anims.push((ph, c) => {
        orbs.forEach((o, i) => {
          const p = (ph * 0.75 + i * 0.33) % 1;
          o.position.y = 1.35 + p * 1.45 * (1 - 0.4 * c);
          const sc = Math.sin(p * PI) * 0.45 + 0.12;
          o.scale.set(sc, sc, sc);
        });
      });
    } else if (s.n === 4) {
      // 4 Dad Depot: A-frame + giant spinning sawblade + hammer
      A('trim', 'box', -0.9, h + 0.65, -0.4, 0.22, 1.3, 0.22, 0x2255dd);
      A('body', 'box', 0.95, h + 0.42, 0.2, 1.1, 0.78, 0.65, 0xffe033);
      A('trim', 'box', 0.95, h + 1.05, 0.2, 0.24, 1.05, 0.24, 0x2255dd, 0, 0, -0.55);
      A('trim', 'box', 1.32, h + 1.42, 0.2, 0.85, 0.34, 0.34, 0xd8e2f5, 0, 0, -0.55);
      const saw = new T.Group();
      saw.position.set(-0.65, 1.25, 0.15);
      piv.add(saw);
      mesh(saw, 'trim', 'cyl', 0, 0, 0, 1.75, 0.14, 1.75, 0xdbe6ff, HPI, 0, 0);
      mesh(saw, 'neon', 'torus', 0, 0, 0, 1.78, 1.78, 0.5, 0xfff05a);
      mesh(saw, 'body', 'box', 0, 0, 0, 1.35, 0.18, 0.18, 0xff6d1c);
      anims.push((ph) => {
        saw.rotation.z = ph * 3.1;
      });
    } else if (s.n === 5) {
      // 5 Intern Inc: giant coffee cup + rising steam rings + frantic rooftop spinner
      A('body', 'cyl', -0.35, h + 0.78, 0, 1.28, 1.52, 1.28, 0xf4f7ff);
      A('body', 'cyl', -0.35, h + 0.78, 0, 1.36, 0.52, 1.36, 0xff2a85);
      A('trim', 'cyl', -0.35, h + 1.58, 0, 1.42, 0.18, 1.42, 0x00d9ff);
      const steam = [0, 1].map(() =>
        mesh(piv, 'neon', 'torus', -0.35, 1.85, 0, 0.75, 0.75, 0.5, 0xfaff38, HPI, 0, 0),
      );
      const clock = new T.Group();
      clock.position.set(1.1, 0.95, 0.35);
      piv.add(clock);
      mesh(clock, 'neon', 'cyl', 0, 0, 0, 0.95, 0.12, 0.95, 0x00d9ff, HPI, 0, 0);
      const hand = mesh(clock, 'body', 'box', 0, 0.18, 0.1, 0.1, 0.42, 0.08, 0x161a30);
      anims.push((ph, c) => {
        steam.forEach((r, i) => {
          const p = (ph * 0.55 + i * 0.5) % 1;
          r.position.y = 1.72 + p * 1.15;
          const sc = 0.45 + p * 0.65;
          r.scale.set(sc, sc, 0.4 * (1 - p * 0.5));
        });
        hand.rotation.z = -ph * (4.5 - 2.5 * c);
      });
    } else if (s.n === 6) {
      // 6 Appliance Wars: giant toaster with popping toast + spinning washer drum
      A('trim', 'box', -0.82, h + 0.62, 0.1, 1.35, 1.15, 0.95, 0xd8e2f5);
      A('neon', 'box', -0.82, h + 1.2, 0.1, 1.02, 0.08, 0.54, 0x141628);
      A('body', 'box', 0.92, h + 0.68, 0, 1.25, 1.32, 1.1, 0xff1e42);
      const toast = mesh(piv, 'body', 'box', -0.82, 1.22, 0.1, 0.84, 0.72, 0.24, 0xf4a261);
      const drum = new T.Group();
      drum.position.set(0.92, 0.74, 0.58);
      piv.add(drum);
      mesh(drum, 'neon', 'torus', 0, 0, 0, 0.78, 0.78, 0.8, 0x00f0ff);
      mesh(drum, 'body', 'box', 0, 0, 0, 0.62, 0.14, 0.1, 0xffe033);
      anims.push((ph, c) => {
        const pop = Math.max(0, Math.sin(ph * 2.2));
        toast.position.y = 1.12 + pop * 0.56 * (1 - 0.45 * c);
        drum.rotation.z = ph * 3.8;
      });
    } else if (s.n === 7) {
      // 7 Air Chaos: mini control tower + spinning radar + orbiting cartoon jet
      A('body', 'cyl', 0, h + 0.55, -0.3, 0.85, 1.1, 0.85, 0xf0f6ff);
      A('neon', 'cyl', 0, h + 1.22, -0.3, 1.24, 0.42, 1.24, 0x38bdf8);
      A('body', 'cone', -1.25, h + 0.95, 0.6, 0.36, 1.1, 0.36, 0xff7b00, 0, 0, -1.25);
      const dish = new T.Group();
      dish.position.set(0, 1.62, -0.3);
      piv.add(dish);
      mesh(dish, 'neon', 'torus', 0, 0.22, 0.15, 0.82, 0.82, 0.8, 0xff3bb5);
      mesh(dish, 'trim', 'box', 0, 0.22, 0.08, 0.8, 0.12, 0.12, 0xffffff);
      const orbit = new T.Group();
      orbit.position.set(0, 1.95, 0);
      piv.add(orbit);
      mesh(orbit, 'body', 'cyl', 1.35, 0, 0, 0.24, 0.92, 0.24, 0xff7b00, HPI, 0, 0);
      mesh(orbit, 'neon', 'box', 1.35, 0, 0, 1.05, 0.07, 0.26, 0xffe033);
      anims.push((ph, c) => {
        dish.rotation.y = ph * 2.6;
        orbit.rotation.y = ph * 1.85;
        orbit.position.y = 1.95 + Math.sin(ph * 3.2) * 0.18 * (1 - 0.5 * c);
      });
    } else if (s.n === 8) {
      // 8 HOA: giant golden gavel tapping + red/blue neighborhood watch beacon
      A('body', 'tri', 0, h + 0.42, 0, 3.65, 3.55, 1.65, 0x2b9348, -HPI, 0, 0);
      A('trim', 'cyl', -0.75, h + 1.18, 0.2, 0.56, 0.22, 0.56, 0xffffff);
      const gavel = new T.Group();
      gavel.position.set(0.45, 1.25, 0.2);
      piv.add(gavel);
      mesh(gavel, 'body', 'cyl', -0.45, 0.35, 0, 0.14, 1.15, 0.14, 0xffd166, 0, 0, 1.15);
      mesh(gavel, 'body', 'cyl', -0.95, 0.55, 0, 0.44, 0.82, 0.44, 0xd97706, HPI, 0, 0);
      const beacon = new T.Group();
      beacon.position.set(1.05, 1.32, 0.3);
      piv.add(beacon);
      mesh(beacon, 'neon', 'box', -0.18, 0, 0, 0.34, 0.36, 0.34, 0xff2952);
      mesh(beacon, 'neon', 'box', 0.18, 0, 0, 0.34, 0.36, 0.34, 0x00ccff);
      anims.push((ph, c) => {
        gavel.rotation.z = Math.abs(Math.sin(ph * 2.4)) * 0.52 * (1 - 0.5 * c);
        beacon.rotation.y = ph * (4.2 - 2.6 * c);
      });
    } else if (s.n === 9) {
      // 9 Wizard School: crooked giant wizard hat + orbiting glowing crystal & star ring
      A('body', 'cyl', 0, h + 0.12, 0, 2.75, 0.18, 2.75, 0x4c1d95);
      A('body', 'cone', 0, h + 0.85, 0, 1.85, 1.55, 1.85, 0x6b21a8, 0.08, 0, -0.12);
      A('body', 'cone', 0.26, h + 1.82, -0.12, 0.95, 1.1, 0.95, 0x7e22ce, -0.25, 0, -0.55);
      A('neon', 'torus', 0, h + 0.28, 0, 1.82, 1.82, 0.7, 0xffd700, HPI, 0, 0);
      const ring = new T.Group();
      ring.position.set(0, 1.45, 0);
      piv.add(ring);
      mesh(ring, 'neon', 'oct', 1.32, 0.15, 0, 0.46, 0.56, 0.46, 0x3bf5ff);
      mesh(ring, 'neon', 'oct', -1.18, -0.1, 0.6, 0.36, 0.42, 0.36, 0xffd700);
      anims.push((ph, c) => {
        ring.rotation.y = ph * 1.45;
        ring.position.y = 1.45 + Math.sin(ph * 2.2) * 0.18 * (1 - 0.5 * c);
      });
    } else if (s.n === 10) {
      // 10 Moving Co: precarious box tower + swaying mini crane boom & crate
      A('body', 'box', -0.75, h + 0.45, -0.2, 1.15, 0.9, 1.15, 0xe2a03f);
      A('neon', 'box', -0.75, h + 0.91, -0.2, 1.18, 0.08, 0.22, 0xffe44d);
      A('body', 'box', -0.68, h + 1.25, -0.15, 0.92, 0.74, 0.92, 0xd48b2c, 0, 0.22, 0.08);
      A('trim', 'cyl', 0.85, h + 0.95, -0.5, 0.22, 1.9, 0.22, 0x00b4d8);
      const crane = new T.Group();
      crane.position.set(0.85, 1.85, -0.5);
      piv.add(crane);
      mesh(crane, 'trim', 'box', 0, 0, 0.65, 0.18, 0.18, 1.55, 0xffe44d);
      mesh(crane, 'body', 'box', 0, -0.65, 1.25, 0.72, 0.68, 0.72, 0xf2b34c);
      mesh(crane, 'neon', 'box', 0, -0.32, 1.25, 0.06, 0.55, 0.06, 0x00f0ff);
      anims.push((ph, c) => {
        crane.rotation.y = Math.sin(ph * 1.15) * 0.42 * (1 - 0.55 * c);
      });
    } else if (s.n === 11) {
      // 11 Mall Patrol: rotating giant gold shield/star badge + alternating strobe bar
      A('trim', 'box', 0, h + 0.24, 0, 2.35, 0.42, 0.92, 0x162447);
      const badge = new T.Group();
      badge.position.set(0, 1.22, 0);
      piv.add(badge);
      mesh(badge, 'neon', 'oct', 0, 0, 0, 1.25, 1.38, 0.36, 0xffbe0b);
      mesh(badge, 'trim', 'cyl', 0, 0, 0, 0.62, 0.42, 0.62, 0x1e3a6d, HPI, 0, 0);
      const bL = mesh(piv, 'neon', 'cyl', -0.98, 0.62, 0.1, 0.42, 0.44, 0.42, 0xff1e56);
      const bR = mesh(piv, 'neon', 'cyl', 0.98, 0.62, 0.1, 0.42, 0.44, 0.42, 0x00ccff);
      anims.push((ph, c) => {
        badge.rotation.y = Math.sin(ph * 1.4) * 0.55;
        const f = Math.sin(ph * (7 - 4.5 * c)) > 0;
        const lo = c > 0.5 ? 0.88 : 0.68;
        bL.scale.y = f ? 0.52 : 0.44 * lo;
        bR.scale.y = f ? 0.44 * lo : 0.52;
      });
    } else {
      // 12 Last Slice: giant rotating neon pepperoni pizza slice on tilted ring
      A('neon', 'torus', 0, h + 0.45, 0, 2.25, 2.25, 0.55, 0x3dffb0, HPI + 0.2, 0, 0);
      const pizza = new T.Group();
      pizza.position.set(0, 1.15, 0);
      piv.add(pizza);
      const tilt = new T.Group();
      tilt.rotation.x = 0.28;
      pizza.add(tilt);
      mesh(tilt, 'body', 'tri', 0, 0, 0, 1.95, 0.22, 2.15, 0xffca3a);
      mesh(tilt, 'body', 'cyl', 0, 0.04, -0.58, 0.28, 1.72, 0.28, 0xf4a261, 0, 0, HPI);
      mesh(tilt, 'neon', 'cyl', -0.28, 0.14, -0.1, 0.34, 0.06, 0.34, 0xe63946);
      mesh(tilt, 'neon', 'cyl', 0.26, 0.14, 0.02, 0.32, 0.06, 0.32, 0xe63946);
      mesh(tilt, 'neon', 'cyl', 0, 0.14, 0.46, 0.28, 0.06, 0.28, 0xe63946);
      anims.push((ph, c) => {
        pizza.rotation.y = ph * 1.5;
        pizza.position.y = 1.15 + Math.sin(ph * 2.4) * 0.14 * (1 - 0.55 * c);
      });
    }
  });

  // Overhead high catenary cables + animated neon festoon bulbs (y >= 9.3m, central plaza stays clear)
  const festZ = [-12, 0, 12];
  const festPts = [];
  festZ.forEach((fz) => {
    const segs = 12;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs,
        t1 = (i + 1) / segs;
      const x0 = -9.1 + t0 * 18.2,
        x1 = -9.1 + t1 * 18.2;
      const y0 = 10.6 - Math.sin(t0 * PI) * 1.1,
        y1 = 10.6 - Math.sin(t1 * PI) * 1.1;
      const dx = x1 - x0,
        dy = y1 - y0,
        len = Math.hypot(dx, dy);
      add(
        'trim',
        'box',
        (x0 + x1) * 0.5,
        (y0 + y1) * 0.5,
        fz,
        len + 0.04,
        0.05,
        0.05,
        0x22263c,
        0,
        0,
        Math.atan2(dy, dx),
      );
      if (i > 0) festPts.push(x0, y0 - 0.18, fz);
    }
  });
  const festCount = festPts.length / 3;
  const festMesh = new T.InstancedMesh(C.g.sph, C.m.i_neon, festCount);
  festMesh.frustumCulled = false;
  const festCols = [0xff2a85, 0x00f0ff, 0xffe033, 0x52ff7a, 0xff6d1c, 0xb84dff];
  for (let i = 0; i < festCount; i++) {
    _e.set(0, 0, 0);
    _q.setFromEuler(_e);
    _p.set(festPts[i * 3], festPts[i * 3 + 1], festPts[i * 3 + 2]);
    _s.set(0.28, 0.34, 0.28);
    _m.compose(_p, _q, _s);
    festMesh.setMatrixAt(i, _m);
    festMesh.setColorAt(i, _c.setHex(festCols[i % festCols.length]));
  }
  festMesh.instanceMatrix.needsUpdate = true;
  if (festMesh.instanceColor) festMesh.instanceColor.needsUpdate = true;
  root.add(festMesh);
  iMeshes.push(festMesh);

  // Whimsical Overhead Airship (y ~ 13.2m)
  const blimp = new T.Group();
  root.add(blimp);
  mesh(blimp, 'body', 'sph', 0, 0, 0, 2.3, 2.0, 5.4, 0x26204d);
  mesh(blimp, 'neon', 'torus', 0, 0, 0.8, 2.15, 1.88, 0.75, 0x00f0ff);
  mesh(blimp, 'neon', 'torus', 0, 0, -0.8, 2.15, 1.88, 0.75, 0xff2a85);
  mesh(blimp, 'neon', 'sph', 0, 0, 2.7, 0.36, 0.36, 0.36, 0xffe033);
  mesh(blimp, 'body', 'box', 0, 0.78, -2.1, 0.12, 1.05, 1.1, 0xff2a85);
  mesh(blimp, 'body', 'box', 0, -0.78, -2.1, 0.12, 1.05, 1.1, 0xff2a85);
  mesh(blimp, 'body', 'box', 0.85, 0, -2.1, 1.05, 0.12, 1.1, 0x00f0ff);
  mesh(blimp, 'body', 'box', -0.85, 0, -2.1, 1.05, 0.12, 1.1, 0x00f0ff);
  mesh(blimp, 'trim', 'box', 0, -1.25, 0.15, 0.78, 0.56, 1.65, 0x181c30);
  mesh(blimp, 'neon', 'box', 0, -1.22, 0.18, 0.82, 0.2, 1.32, 0xffe66d);
  const propL = mesh(blimp, 'neon', 'box', -0.58, -1.24, -0.72, 0.62, 0.1, 0.08, 0x52ff7a);
  const propR = mesh(blimp, 'neon', 'box', 0.58, -1.24, -0.72, 0.62, 0.1, 0.08, 0x52ff7a);
  const blimpSign = makeSign(0, ['NEON PLAZA'], 0x10132a, 0x00f0ff, 0xff4d94, 1, disp);
  const bS1 = new T.Mesh(C.g.plane, blimpSign);
  bS1.scale.set(2.8, 0.86, 1);
  bS1.position.set(1.18, 0, 0);
  bS1.rotation.y = HPI;
  blimp.add(bS1);
  const bS2 = new T.Mesh(C.g.plane, blimpSign);
  bS2.scale.set(2.8, 0.86, 1);
  bS2.position.set(-1.18, 0, 0);
  bS2.rotation.y = -HPI;
  blimp.add(bS2);

  // Whimsical Overhead Pizza Delivery Drone (y ~ 11.2m)
  const drone = new T.Group();
  root.add(drone);
  mesh(drone, 'trim', 'box', 0, 0, 0, 0.68, 0.22, 0.68, 0x1d233a);
  mesh(drone, 'neon', 'box', 0, 0.06, 0, 1.6, 0.07, 0.12, 0x00f0ff, 0, PI * 0.25, 0);
  mesh(drone, 'neon', 'box', 0, 0.06, 0, 1.6, 0.07, 0.12, 0x00f0ff, 0, -PI * 0.25, 0);
  mesh(drone, 'body', 'box', 0, -0.34, 0, 0.72, 0.18, 0.72, 0xe63946);
  const rotors = [
    [-0.56, -0.56],
    [0.56, -0.56],
    [-0.56, 0.56],
    [0.56, 0.56],
  ].map(([rx, rz]) => mesh(drone, 'neon', 'box', rx, 0.16, rz, 0.54, 0.04, 0.09, 0xffe033));

  // Whimsical Overhead Paper Glider (y ~ 14.8m)
  const glider = new T.Group();
  root.add(glider);
  mesh(glider, 'neon', 'tri', 0, 0, 0, 1.35, 0.06, 1.85, 0xffffff);
  mesh(glider, 'body', 'box', 0, -0.14, -0.1, 0.06, 0.28, 1.15, 0xff4d94);
  mesh(glider, 'neon', 'sph', 0, 0, -1.15, 0.22, 0.22, 0.22, 0x3bf5ff);

  // Flush all static instanced buckets (keeps total draw calls well under 170)
  for (const k in buckets) {
    const { mk, gk, list } = buckets[k];
    const count = list.length / 2;
    const im = new T.InstancedMesh(C.g[gk], C.m['i_' + mk], count);
    im.frustumCulled = false;
    if (mk !== 'neon') {
      im.castShadow = true;
      im.receiveShadow = true;
    }
    for (let i = 0; i < count; i++) {
      _m.fromArray(list[i * 2]);
      im.setMatrixAt(i, _m);
      im.setColorAt(i, _c.setHex(list[i * 2 + 1]));
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    root.add(im);
    iMeshes.push(im);
  }

  let dead = false,
    lastT = null,
    phase = 0;

  function tick(t = 0, calm = 0) {
    if (dead) return;
    const c = Math.max(0, Math.min(1, calm ? +calm : 0));
    const rate = 1 - 0.65 * c;
    if (lastT === null) {
      phase = t * rate;
    } else {
      const dt = t - lastT;
      if (dt > 0 && dt < 60) phase += dt * rate;
      else if (dt < 0) phase = t * rate;
    }
    lastT = t;

    for (let i = 0; i < anims.length; i++) anims[i](phase, c);

    // Airship smooth overhead figure-8 cruise
    const a = phase * 0.22;
    const bx = Math.sin(a) * 7.8;
    const bz = Math.sin(a * 0.5) * 14.5;
    const dbx = Math.cos(a) * 7.8;
    const dbz = Math.cos(a * 0.5) * 7.25;
    blimp.position.set(bx, 13.3 + Math.sin(phase * 0.9) * 0.45 * (1 - 0.5 * c), bz);
    blimp.rotation.set(Math.sin(phase * 0.7) * 0.05, Math.atan2(dbx, dbz), -Math.cos(a) * 0.1 * (1 - 0.5 * c));
    propL.rotation.z = phase * 11;
    propR.rotation.z = -phase * 11;

    // Pizza delivery drone high patrol
    const da = -phase * 0.52 + 1.1;
    const dx = Math.cos(da) * 6.2;
    const dz = Math.sin(da * 2) * 8.5;
    const ddx = -Math.sin(da) * 6.2;
    const ddz = Math.cos(da * 2) * 17.0;
    drone.position.set(dx, 11.2 + Math.sin(phase * 2.1) * 0.35 * (1 - 0.5 * c), dz);
    drone.rotation.set(0.12 * (1 - 0.5 * c), Math.atan2(ddx, ddz), 0);
    for (let i = 0; i < rotors.length; i++) rotors[i].rotation.y = phase * (i % 2 ? 18 : -18);

    // Paper glider lazy high orbit
    const ga = phase * 0.38 + 2.4;
    const gx = Math.cos(ga) * 8.4;
    const gz = Math.sin(ga) * 12.8;
    glider.position.set(gx, 14.8 + Math.sin(ga * 2) * 0.55 * (1 - 0.5 * c), gz);
    glider.rotation.set(Math.cos(ga * 2) * 0.1, Math.atan2(-Math.sin(ga) * 8.4, Math.cos(ga) * 12.8), 0.24);

    // Festoon bulb gentle wave
    const step = Math.floor(phase * (2.2 - 1.2 * c));
    for (let i = 0; i < festCount; i++) {
      festMesh.setColorAt(i, _c.setHex(festCols[(i + step) % festCols.length]));
    }
    if (festMesh.instanceColor) festMesh.instanceColor.needsUpdate = true;
  }

  function dispose() {
    if (dead) return;
    dead = true;
    if (root.parent) root.parent.remove(root);
    for (let i = 0; i < iMeshes.length; i++) iMeshes[i].dispose();
    for (let i = 0; i < disp.length; i++) disp[i].dispose();
    release();
  }

  return { tick, dispose };
}
