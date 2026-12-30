import * as THREE from 'three';
import { LOOK, realize, realHead, realTorso, realUpArm, realLoArm, realUpLeg, realLoLeg, realMallet, stumpGeo, gibGeo } from './real.js';
import { GUNS } from './weapons.js';
import { P, merge, S, C, B, T, K, Cap, rnd, pick, clamp, lerp, damp, angDiff, canvasTex } from './util.js';

const PALS = [
  { a: '#ff2e63', b: '#ffd23f', hair: '#ff5a1f', c: '#ffffff', eye: '#ffe14a' },
  { a: '#6a3dff', b: '#2ee6d6', hair: '#19d36b', c: '#ffd23f', eye: '#ff3b3b' },
  { a: '#ff7a1a', b: '#1f7bff', hair: '#e61e6e', c: '#ffffff', eye: '#7dff5a' },
  { a: '#12b886', b: '#ff2e63', hair: '#8b3dff', c: '#ffe066', eye: '#ffe14a' },
];
const MIME = { a: '#16161c', b: '#f4f4f4', hair: '#101014', c: '#f4f4f4', eye: '#9fe8ff', mime: true };
const BOSS = { a: '#c1121f', b: '#ffd23f', hair: '#19d36b', c: '#111111', eye: '#ff2a2a', boss: true };

export const TYPES = {
  grunt: { name: 'Mallet Clown', hp: 62, speed: 3.3, dmg: 13, range: 1.7, tok: 8, h: 1.9 },
  wheelie: { name: 'Unicycle Clown', hp: 44, speed: 6.4, dmg: 15, range: 1.6, tok: 10, h: 2.3 },
  juggler: { name: 'Bomb Juggler', hp: 56, speed: 2.7, dmg: 14, range: 13, tok: 12, h: 1.9 },
  stilts: { name: 'Stilt Clown', hp: 105, speed: 2.9, dmg: 18, range: 2.3, tok: 16, h: 3.1 },
  mime: { name: 'Mime With A Wall', hp: 80, speed: 2.4, dmg: 16, range: 1.8, tok: 18, h: 1.9 },
  floaty: { name: 'Balloon Clown', hp: 36, speed: 2.6, dmg: 12, range: 11, tok: 14, h: 1.9 },
  brute: { name: 'Strongclown', hp: 330, speed: 2.5, dmg: 30, range: 2.6, tok: 40, h: 2.9 },
  walker: { name: 'Shambler', hp: 78, speed: 1.75, dmg: 20, range: 1.55, tok: 4, h: 1.9 },
  runner: { name: 'Sprinter', hp: 62, speed: 5.4, dmg: 16, range: 1.5, tok: 5, h: 1.9 },
  crawler: { name: 'Crawler', hp: 48, speed: 2.5, dmg: 14, range: 1.5, tok: 5, h: 0.9 },
  bloater: { name: 'Bloater', hp: 420, speed: 1.5, dmg: 34, range: 2.4, tok: 18, h: 2.7 },
  boss: { name: 'GRANDMASTER GIGGLES', hp: 3200, speed: 2.9, dmg: 34, range: 4.6, tok: 400, h: 5.4 },
  // Append only: online play sends types by position in this list.
  barrel: { name: 'Barrel Clown', hp: 70, speed: 2.8, dmg: 20, range: 8, tok: 18, h: 1.7 },
  coat: { name: 'One Normal Adult', hp: 95, speed: 2.5, dmg: 17, range: 2, tok: 12, h: 2.5 },
  half: { name: 'Half Of An Adult', hp: 24, speed: 4.8, dmg: 8, range: 1.3, tok: 6, h: 1.2 },
};

const cache = new Map();
const memo = (k, f) => { k = (LOOK.real ? 'r' : 'c') + k; if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

function headGeo(pal, hat) {
  const L = [P(S(0.26, 20, 16), pal.mime ? '#d9d9df' : '#dccfc8', { s: [1, 1.1, 0.98] })];
  for (const x of [-1, 1]) {
    L.push(P(S(0.075), pal.mime ? '#111' : pal.a, { p: [x * 0.105, 0.075, 0.195], s: [0.8, 1.9, 0.5] }));
    L.push(P(S(0.062), '#0a0508', { p: [x * 0.105, 0.06, 0.215], s: [1, 1.05, 0.6] }));
    L.push(P(B(0.13, 0.03, 0.03), pal.hair, { p: [x * 0.11, 0.165, 0.235], r: [0, 0, x * 0.5] }));
    L.push(P(S(0.055), pal.mime ? '#f0b8c0' : '#ff7d94', { p: [x * 0.17, -0.045, 0.185], s: [1, 0.8, 0.4] }));
    if (!pal.mime) for (let i = 0; i < 6; i++) L.push(P(new THREE.IcosahedronGeometry(0.095 + (i % 3) * 0.02, 1), pal.hair, { p: [x * (0.26 + (i % 2) * 0.07), 0.13 - i * 0.045 + (i % 3) * 0.05, -0.02 - (i % 3) * 0.06] }));
  }
  if (!pal.mime) L.push(P(S(0.078), '#ff1f3d', { p: [0, 0.0, 0.29] }));
  L.push(P(S(0.14), '#2a0208', { p: [0, -0.115, 0.165], s: [1, 0.55, 0.55] }));
  L.push(P(T(0.135, 0.03, 6, 20, Math.PI), pal.mime ? '#111' : '#d90429', { p: [0, -0.08, 0.2], r: [0.15, 0, Math.PI], s: [1.05, 0.85, 1] }));
  for (let i = -3; i <= 3; i++) {
    L.push(P(K(0.021, 0.06, 5), '#fff7d6', { p: [i * 0.035, -0.083 - Math.abs(i) * -0.003, 0.246 - Math.abs(i) * 0.009], r: [Math.PI, 0, 0] }));
    if (Math.abs(i) < 3) L.push(P(K(0.019, 0.05, 5), '#fff7d6', { p: [i * 0.037 + 0.01, -0.165 + Math.abs(i) * 0.014, 0.228 - Math.abs(i) * 0.008] }));
  }
  if (hat === 0) L.push(P(K(0.15, 0.42, 14), pal.a, { p: [0.03, 0.42, 0], r: [0, 0, -0.12] }), P(S(0.06), pal.c, { p: [0.06, 0.64, 0] }), P(S(0.035), pal.b, { p: [0, 0.38, 0.12] }), P(S(0.03), pal.b, { p: [0.06, 0.48, 0.07] }));
  if (hat === 1) L.push(P(S(0.19), pal.b, { p: [0, 0.23, 0], s: [1, 0.85, 1] }), P(C(0.29, 0.29, 0.025, 20), pal.b, { p: [0, 0.2, 0] }), P(T(0.185, 0.022), pal.a, { p: [0, 0.225, 0], r: [Math.PI / 2, 0, 0] }), P(C(0.008, 0.008, 0.2, 4), '#2f9e44', { p: [0.1, 0.44, 0] }), P(S(0.055), '#ffd23f', { p: [0.1, 0.56, 0], s: [1, 1, 0.4] }));
  if (hat === 2) L.push(P(C(0.2, 0.17, 0.36, 18), pal.boss ? '#111118' : pal.a, { p: [0, 0.41, 0] }), P(C(0.34, 0.34, 0.03, 22), pal.boss ? '#111118' : pal.a, { p: [0, 0.24, 0] }), P(C(0.182, 0.176, 0.07, 18), pal.b, { p: [0, 0.29, 0] }));
  if (hat === 3) for (let i = 0; i < 9; i++) L.push(P(new THREE.IcosahedronGeometry(0.11, 1), pal.hair, { p: [Math.sin(i * 2.4) * 0.13, 0.24 + (i % 3) * 0.055, Math.cos(i * 2.4) * 0.12] }));
  if (hat === 4) L.push(P(S(0.21), '#16161c', { p: [0.03, 0.18, -0.03], s: [1.15, 0.5, 1.1], r: [0, 0, -0.2] }), P(C(0.012, 0.012, 0.06, 5), '#16161c', { p: [0.03, 0.3, -0.03] }));
  return merge(L);
}
function torsoGeo(pal, fat) {
  const L = [P(Cap(0.225, 0.3, 14), pal.a, { p: [0, 0.27, 0], s: [1.12 * fat, 1, 0.92 * fat] })];
  if (pal.mime) for (let i = 0; i < 5; i++) L.push(P(T(0.245 - Math.abs(i - 2) * 0.012, 0.02, 5, 20), pal.b, { p: [0, 0.1 + i * 0.09, 0], r: [Math.PI / 2, 0, 0], s: [1.04, 0.86, 1] }));
  else {
    for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 0.06 + (i / 14) * 0.42; L.push(P(S(0.05, 8, 6), pal.b, { p: [Math.sin(a) * 0.235 * fat, y, Math.cos(a) * 0.195 * fat], s: [1, 1, 1], r: [0, a, 0] })); }
    for (let i = 0; i < 3; i++) L.push(P(S(0.045), pal.c, { p: [0, 0.14 + i * 0.13, 0.215 * fat] }));
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; L.push(P(S(0.085, 8, 6), i % 2 ? pal.c : pal.b, { p: [Math.sin(a) * 0.2, 0.53 + (i % 2) * 0.02, Math.cos(a) * 0.18], s: [1, 0.45, 1] })); }
  }
  if (pal.boss) { L.push(P(S(0.34), '#8b0f1a', { p: [0, 0.18, 0.02], s: [1, 0.85, 0.95] })); for (const x of [-1, 1]) L.push(P(S(0.15), '#ffd23f', { p: [x * 0.33, 0.5, 0], s: [1.2, 0.5, 1] })); }
  return merge(L);
}
const upArm = (pal) => merge([P(Cap(0.085, 0.24), pal.b, { p: [0, -0.15, 0] }), P(S(0.12), pal.a, { p: [0, -0.02, 0] })]);
const loArm = (pal) => merge([P(Cap(0.07, 0.2), pal.b, { p: [0, -0.13, 0] }), P(T(0.075, 0.03, 5, 12), pal.c, { p: [0, -0.24, 0], r: [Math.PI / 2, 0, 0] }), P(S(0.095), '#cfd0da', { p: [0, -0.32, 0], s: [0.9, 1.1, 1.1] }), P(Cap(0.028, 0.06, 6), '#cfd0da', { p: [0.05, -0.33, 0.07], r: [0.6, 0, 0.5] })]);
const upLeg = (pal, l) => merge([P(Cap(0.115, l - 0.12), pal.a, { p: [0, -l / 2, 0] }), P(S(0.05), pal.b, { p: [0, -l * 0.4, 0.09] })]);
const loLeg = (pal, l, stilt) => stilt
  ? merge([P(C(0.05, 0.04, l, 8), '#c98b4a', { p: [0, -l / 2, 0] }), P(C(0.055, 0.055, 0.06, 8), pal.a, { p: [0, -l * 0.3, 0] }), P(C(0.055, 0.055, 0.06, 8), pal.a, { p: [0, -l * 0.6, 0] }), P(S(0.17), pal.hair, { p: [0, -0.06, 0.08], s: [0.8, 0.5, 1.5] }), P(C(0.07, 0.08, 0.06, 10), '#222', { p: [0, -l + 0.03, 0] })])
  : merge([P(Cap(0.09, l - 0.16), pal.b, { p: [0, -l / 2 + 0.04, 0] }), P(S(0.16), pal.hair, { p: [0, -l + 0.07, 0.13], s: [0.85, 0.55, 1.75] }), P(S(0.1), pal.c, { p: [0, -l + 0.085, 0.33], s: [0.95, 0.6, 0.8] })]);
const mallet = (pal) => merge([P(C(0.03, 0.035, 1.0, 8), '#a86b32', { p: [0, 0, 0.42], r: [Math.PI / 2, 0, 0] }), P(C(0.19, 0.19, 0.44, 18), pal.a, { p: [0, 0, 0.92], r: [0, 0, 0] }), P(C(0.2, 0.2, 0.06, 18), pal.b, { p: [0, 0.2, 0.92] }), P(C(0.2, 0.2, 0.06, 18), pal.b, { p: [0, -0.2, 0.92] })]);
const bombGeo = () => merge([P(S(0.15), '#17171f'), P(C(0.04, 0.05, 0.05, 8), '#555', { p: [0, 0.15, 0] }), P(C(0.012, 0.012, 0.1, 5), '#e8d5a0', { p: [0.02, 0.21, 0], r: [0, 0, -0.4] })]);
const wheelGeo = () => merge([P(T(0.36, 0.045, 8, 28), '#15151b', { r: [0, Math.PI / 2, 0] }), P(T(0.31, 0.018, 6, 28), '#ffd23f', { r: [0, Math.PI / 2, 0] }), ...Array.from({ length: 6 }, (_, i) => P(C(0.008, 0.008, 0.64, 4), '#dddddd', { r: [(i * Math.PI) / 6, 0, 0] }))]);
const forkGeo = () => merge([P(C(0.03, 0.03, 0.62, 8), '#c0c6d4', { p: [0, 0.68, 0] }), P(C(0.02, 0.02, 0.42, 6), '#c0c6d4', { p: [0.08, 0.2, 0] }), P(C(0.02, 0.02, 0.42, 6), '#c0c6d4', { p: [-0.08, 0.2, 0] }), P(S(0.14), '#ff2e63', { p: [0, 1.0, 0], s: [0.8, 0.4, 1.3] })]);
const barrelGeo = () => merge([P(C(0.5, 0.57, 0.24, 22), '#7a4a22', { p: [0, 0.5, 0], m: 3 }), P(C(0.57, 0.57, 0.24, 22), '#8d5a2b', { p: [0, 0.26, 0], m: 3 }), P(C(0.57, 0.5, 0.24, 22), '#7a4a22', { p: [0, 0.02, 0], m: 3 }), P(C(0.44, 0.44, 0.02, 22), '#1c0f06', { p: [0, 0.618, 0], m: 3 }),
  ...[[0.62, 0.5], [0.38, 0.575], [0.14, 0.575], [-0.1, 0.5]].map(([y, r]) => P(T(r, 0.02, 6, 28), '#6d7078', { p: [0, y, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 1.6], m: 2 })), ...Array.from({ length: 14 }, (_, i) => { const a = i * 0.4488; return P(B(0.012, 0.24, 0.01), '#2c1807', { p: [Math.sin(a) * 0.57, 0.26, Math.cos(a) * 0.57], r: [0, a, 0], m: 3 }); }),
  ...[-1, 1].map((x) => P(B(0.16, 0.05, 0.01), '#e9e0d2', { p: [0, 0.26, 0.578], r: [0, 0, x * 0.7] }))]);
const coatGeo = () => merge([P(C(0.27, 0.36, 0.62, 20), '#b08d57', { p: [0, 0.25, 0], s: [1.12, 1, 0.92] }), P(C(0.36, 0.52, 1.15, 20), '#a5824d', { p: [0, -0.62, 0], s: [1.08, 1, 0.92] }), P(T(0.355, 0.035, 6, 24), '#5a3d1c', { p: [0, -0.06, 0], r: [Math.PI / 2, 0, 0], s: [1.12, 0.94, 1.4] }), P(B(0.12, 0.1, 0.03), '#d9b64a', { p: [0.14, -0.06, 0.34], m: 2 }),
  ...[-1, 1].flatMap((x) => [P(B(0.16, 0.36, 0.03), '#8f6e3e', { p: [x * 0.13, 0.36, 0.265], r: [-0.12, 0, x * 0.35] }), P(S(0.15, 12, 8), '#b08d57', { p: [x * 0.3, 0.5, 0], s: [1.1, 0.6, 1] }), ...[0.08, -0.72, -0.95].map((y) => P(S(0.028, 8, 6), '#2b1c0c', { p: [x * 0.12, y, y > 0 ? 0.325 : 0.44 + (y + 0.72) * -0.1] }))]), P(T(0.17, 0.05, 6, 20), '#8f6e3e', { p: [0, 0.58, -0.02], r: [Math.PI / 2, 0, 0] }), P(S(0.25, 16, 12), '#140c06', { p: [0, -0.4, 0.235], s: [1, 1, 0.8] })]);
const fedoraGeo = () => merge([P(C(0.4, 0.4, 0.025, 24), '#4a3520', { p: [0, 0.2, 0.02], r: [0.08, 0, 0] }), P(C(0.21, 0.26, 0.24, 20), '#4a3520', { p: [0, 0.32, 0] }), P(C(0.262, 0.266, 0.06, 20), '#17110a', { p: [0, 0.235, 0] })]);
export const pieGeo = memo('pie', () => merge([P(C(0.2, 0.15, 0.08, 16), '#d9a05b', { p: [0, 0, 0] }), P(S(0.18, 14, 8), '#fff8ea', { p: [0, 0.03, 0], s: [1, 0.6, 1] }), P(S(0.05), '#ff1f3d', { p: [0, 0.16, 0] })]));

export const bodyMat = () => realize(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0.02, envMapIntensity: 2.2 }));
export const stump = () => memo('stump', stumpGeo), gib = (k) => memo('gib' + k, () => gibGeo(k));
let wallTex;
const wallMat = () => memo('wallmat', () => {
  wallTex = canvasTex(256, 256, (c) => { const g = c.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, 'rgba(150,230,255,.55)'); g.addColorStop(0.45, 'rgba(150,230,255,.08)'); g.addColorStop(0.55, 'rgba(255,255,255,.4)'); g.addColorStop(0.62, 'rgba(150,230,255,.08)'); g.addColorStop(1, 'rgba(150,230,255,.4)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#d8f7ff'; c.lineWidth = 8; c.strokeRect(4, 4, 248, 248); });
  return new THREE.MeshBasicMaterial({ map: wallTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
});

/** Build a rigged clown. Faces +Z. Returns { root, parts, ... } */
export function makeClown(type = 'grunt', seed = (Math.random() * 1e6) | 0, undead = false) {
  const pi = seed % PALS.length, pal0 = type === 'mime' ? MIME : type === 'boss' ? BOSS : PALS[pi], pal = undead ? { ...pal0, undead: true, eye: '#d6ff4a' } : pal0;
  const key = (type === 'mime' ? 'm' : type === 'boss' ? 'B' : pi) + (undead ? 'z' : '');
  const hat = type === 'mime' ? 4 : type === 'boss' ? 2 : type === 'coat' ? -1 : type === 'barrel' ? 3 : (seed >> 3) % 4;
  const stilt = type === 'stilts', fat = type === 'bloater' ? 1.75 : type === 'brute' || type === 'boss' ? 1.5 : 1;
  const lu = 0.44, ll = stilt ? 1.6 : type === 'coat' ? 1.02 : 0.46;
  const R = LOOK.real, mat = bodyMat(), mk = (g, par, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, mat); m.castShadow = true; const o = new THREE.Group(); o.position.set(x, y, z); o.add(m); par.add(o); o.mesh = m; return o; };
  const root = new THREE.Group(), hips = new THREE.Group(); root.add(hips);
  const hipY = lu + ll; hips.position.y = hipY;
  const p = { hips };
  p.torso = mk(memo('t' + key + fat, () => (R ? realTorso : torsoGeo)(pal, fat)), hips);
  p.head = mk(memo('h' + key + hat, () => (R ? realHead : headGeo)(pal, hat)), hips, 0, 0.82, 0.02);
  const eyes = new THREE.Mesh(memo('eyes', () => merge(R ? [-1, 1].map((s) => P(T(0.0165, 0.0035, 5, 16), '#fff', { p: [s * 0.0772, 0.032, 0.2005] })) : [P(S(0.034, 8, 6), '#fff', { p: [-0.105, 0.06, 0.252] }), P(S(0.034, 8, 6), '#fff', { p: [0.105, 0.06, 0.252] })])), new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.eye).multiplyScalar(R ? 1.5 : 2.6) }));
  p.head.add(eyes); if (undead) { eyes.material.color.set('#c8ff3a').multiplyScalar(3); eyes.scale.set(1.04, 1, 1.012); }
  const sx = type === 'barrel' ? 0.5 : 0.31 * (fat > 1 ? 1.3 : 1);
  for (const [n, x] of [['L', 1], ['R', -1]]) {
    p['arm' + n] = mk(memo('ua' + key, () => (R ? realUpArm : upArm)(pal)), hips, x * sx, 0.48, 0);
    p['fore' + n] = mk(memo('la' + key, () => (R ? realLoArm : loArm)(pal)), p['arm' + n], 0, -0.3, 0);
    p['leg' + n] = mk(memo('ul' + key, () => (R ? realUpLeg : upLeg)(pal, lu)), hips, x * 0.135, 0.02, 0);
    p['shin' + n] = mk(memo('ll' + key + stilt + (type === 'coat' ? 'c' : ''), () => (R ? realLoLeg : loLeg)(pal, ll, stilt)), p['leg' + n], 0, -lu, 0);
  }
  if (type === 'grunt' || type === 'brute' || type === 'boss') p.weapon = mk(memo('mal' + key, () => (R ? realMallet : mallet)(pal)), p.foreR, 0, -0.33, 0);
  if (type === 'juggler') { p.bombs = [0, 1, 2].map(() => { const m = new THREE.Mesh(memo('bomb', bombGeo), mat); m.castShadow = true; root.add(m); return m; }); }
  if (type === 'wheelie') { p.fork = mk(memo('fork', forkGeo), root, 0, 0.38, 0); p.wheel = mk(memo('wheel', wheelGeo), root, 0, 0.4, 0); }
  if (type === 'floaty') {
    p.balloons = new THREE.Group(); hips.add(p.balloons);
    const cols = ['#ff2e63', '#ffd23f', '#2ee6d6', '#7a5cff', '#ff7a1a'];
    const g = memo('balloons', () => merge(cols.flatMap((c, i) => { const a = i * 1.257, x = Math.cos(a) * 0.36, z = Math.sin(a) * 0.36, y = 2.1 + (i % 2) * 0.22; return [P(S(0.27, 14, 12), c, { p: [x, y, z], s: [1, 1.2, 1] }), P(K(0.05, 0.07, 6), c, { p: [x, y - 0.34, z] }), P(C(0.006, 0.006, 1.2, 3), '#eee', { p: [x * 0.5, y - 0.95, z * 0.5], r: [z * -0.55, 0, x * 0.55] })]; })));
    const bm = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.15, clearcoat: 1 })); bm.castShadow = true; p.balloons.add(bm);
  }
  if (type === 'barrel') p.barrel = mk(memo('barrel', barrelGeo), hips);
  if (type === 'coat') {
    p.coat = mk(memo('coat', coatGeo), hips); p.fedora = mk(memo('fedora', fedoraGeo), p.head.mesh); // the lower half is doing its best
    const q = PALS[(pi + 1) % 4], o = p.low = mk(memo('low' + pi, () => (R ? realHead : headGeo)(q, -1)), p.coat, 0, -0.42, 0.3); o.scale.setScalar(0.74); o.add(new THREE.Mesh(eyes.geometry, eyes.material));
  }
  if (type === 'mime') { p.wall = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.1), wallMat()); p.wall.position.set(0, 1.1, 0.75); root.add(p.wall); }
  if (undead) { mat.color.set(R ? '#c3cfa6' : '#9dbd84').multiplyScalar(R ? 2.3 : 1.5); const lost = type !== 'boss' && !stilt && seed % 5; if (lost === 1) p.foreL.visible = false; if (lost === 2) p.head.rotation.order = 'ZXY'; }
  const scale = type === 'bloater' ? 1.32 : type === 'brute' ? 1.5 : type === 'boss' ? 2.75 : type === 'half' ? 0.62 : 1; root.scale.setScalar(scale);
  return { type, root, p, mat, eyes, scale, hipY, stilt, pal, phase: rnd(6.28), color: new THREE.Color(pal.a) };
}

/** Procedural animation. s: {mode, speed, atk (0..1 swing), carry, stun, t} */
export function poseClown(c, s, dt) {
  const { p } = c, t = s.t + c.phase; const sp = s.speed || 0;
  const k = 1 - Math.exp(-16 * dt), R = (o, x, y = 0, z = 0) => { if (!o) return; o.rotation.x = lerp(o.rotation.x, x, k); o.rotation.y = lerp(o.rotation.y, y, k); o.rotation.z = lerp(o.rotation.z, z, k); };
  let hy = c.hipY, bend = 0.12;
  c.gait = (c.gait || 0) + dt * (3 + sp * (c.stilt ? 1.5 : 2.4)); const g = c.gait, sw = Math.sin(g), run = clamp(sp / 4);
  const legA = c.stilt ? 0.34 : p.coat ? 0.4 : 0.85, kn = p.coat ? 0.35 : 1.3;
  const rolling = p.barrel && s.atk > 0.28; if (p.barrel && !rolling) { const h = p.hips.rotation; h.x = damp(angDiff(0, h.x), 0, 9, dt); h.z = damp(h.z, 0, 9, dt); }
  if (p.coat) p.hips.rotation.z = Math.sin(t * 2.1) * 0.07 * (1 + run); if (p.low) p.low.rotation.set(0, Math.sin(t * 1.9 + 1) * 0.5, Math.sin(t * 2.7) * 0.12);
  if (rolling) {
    hy = 0.56; bend = 0; p.hips.rotation.z = damp(p.hips.rotation.z, Math.PI / 2, 16, dt); p.hips.rotation.x += dt * 15; R(p.head, 0, 0, Math.sin(t * 20) * 0.2);
    for (const q of 'LR') { R(p['leg' + q], -1.9); R(p['shin' + q], 2.2); R(p['arm' + q], -2.6, 0, q === 'L' ? 0.2 : -0.2); R(p['fore' + q], -0.3); }
  } else if (s.mode === 'dance') {
    const b = s.beat ?? t * 7; hy += Math.abs(Math.sin(b)) * 0.14;
    R(p.legL, -0.5 * Math.max(0, Math.sin(b)) * 1.6, 0, 0.1); R(p.legR, -0.5 * Math.max(0, -Math.sin(b)) * 1.6, 0, -0.1);
    if (!c.stilt) { R(p.shinL, 0.9 * Math.max(0, Math.sin(b))); R(p.shinR, 0.9 * Math.max(0, -Math.sin(b))); }
    R(p.armL, 0, 0, 2.3 + Math.sin(b) * 0.4); R(p.armR, 0, 0, -2.3 + Math.sin(b) * 0.4); R(p.foreL, -0.4); R(p.foreR, -0.4);
    R(p.head, 0, 0, Math.sin(b) * 0.3); bend = 0;
  } else if (c.type === 'wheelie') {
    hy = 1.34; R(p.legL, -1.0 + sw * 0.32); R(p.legR, -1.0 - sw * 0.32); R(p.shinL, 1.1 - sw * 0.3); R(p.shinR, 1.1 + sw * 0.3);
    const f = Math.sin(t * 9) * 0.35; R(p.armL, 0, 0, 1.5 + f); R(p.armR, 0, 0, -1.5 + f); bend = 0.25;
    p.wheel.rotation.x += sp * dt * 2.5; R(p.head, -0.1, 0, Math.sin(t * 5) * 0.12);
  } else if (s.undead) {
    const lurch = Math.sin(g * 0.5) * 0.5 + 0.5; R(p.legL, sw * 0.55 * run + 0.05); R(p.legR, -sw * 0.34 * run - 0.05); if (!c.stilt) { R(p.shinL, Math.max(0, -Math.cos(g)) * 0.9 * run + 0.12); R(p.shinR, 0.08); } hy += -0.05 + lurch * 0.05;
    const fast = c.type === 'runner', w = Math.sin(t * 2.6) * 0.16; R(p.armL, -1.35 + w + (fast ? sw * 0.5 : 0), 0.1, 0.16); R(p.armR, -1.2 - w - (fast ? sw * 0.5 : 0), -0.1, -0.1); R(p.foreL, -0.35 - lurch * 0.3); R(p.foreR, -0.2 - w);
    R(p.head, 0.12 + Math.sin(t * 1.3) * 0.12, Math.sin(t * 0.9) * 0.2, 0.42 + Math.sin(t * 1.9) * 0.14); bend = fast ? 0.42 : 0.24 + lurch * 0.1;
    if (c.type === 'crawler') { hy = 0.3; p.hips.rotation.x = 1.28; R(p.head, -1.1, Math.sin(t) * 0.3, 0.3); R(p.legL, 0.25 + sw * 0.1); R(p.legR, 0.3 - sw * 0.1); R(p.armL, -2.5 + sw * 0.6, 0, 0.3); R(p.armR, -2.5 - sw * 0.6, 0, -0.3); bend = 0; }
  } else if (c.type === 'floaty') {
    R(p.legL, Math.sin(t * 2) * 0.4); R(p.legR, Math.sin(t * 2 + 2) * 0.4); R(p.shinL, 0.5); R(p.shinR, 0.6);
    R(p.armL, 0, 0, 2.7); R(p.armR, s.atk > 0 ? -2 : 0.2, 0, -0.3); R(p.head, 0.35); p.balloons.rotation.z = Math.sin(t * 1.3) * 0.12;
  } else {
    R(p.legL, sw * legA * run); R(p.legR, -sw * legA * run);
    if (!c.stilt) { R(p.shinL, Math.max(0, -Math.cos(g)) * kn * run + 0.08); R(p.shinR, Math.max(0, Math.cos(g)) * kn * run + 0.08); hy += Math.abs(Math.cos(g)) * 0.07 * run - 0.03; }
    R(p.head, -0.05 + Math.sin(t * 3) * 0.06, Math.sin(t * 1.7) * 0.15, Math.sin(t * 2.3) * 0.16); bend = 0.1 + run * 0.22;
    if (c.type === 'juggler') { const a = Math.sin(t * 9); R(p.armL, -0.9 + a * 0.35, 0, 0.25); R(p.armR, -0.9 - a * 0.35, 0, -0.25); R(p.foreL, -1.0); R(p.foreR, -1.0); }
    else if (c.type === 'mime') { R(p.armL, -1.35 + Math.sin(t * 4) * 0.14, 0, 0.2); R(p.armR, -1.35 - Math.sin(t * 4) * 0.14, 0, -0.2); R(p.foreL, -0.35); R(p.foreR, -0.35); }
    else { R(p.armL, -sw * 0.8 * run - 0.2, 0, 0.3); R(p.armR, (p.weapon ? -0.9 : -0.2) + sw * 0.35 * run, 0, -0.3); R(p.foreL, -0.8); R(p.foreR, -0.5); }
  }
  if (s.carry) { const d = Math.sin(s.t * 11); R(p.armL, -0.7 + d * 0.3, 0, 0.25); R(p.foreL, -0.6 + d * 0.4); }
  if (p.barrel && s.atk > 0) { if (!rolling) hy -= s.atk * 1.4; } else if (s.atk > 0) { const a = s.atk; const v = a < 0.6 ? lerp(-0.9, -3.0, a / 0.6) : lerp(-3.0, 0.1, (a - 0.6) / 0.4); p.armR.rotation.x = v; p.foreR.rotation.x = -0.25; if (c.type === 'boss' || c.type === 'brute' || c.stilt) { p.armL.rotation.x = v; } bend = a < 0.6 ? -0.2 : 0.5; }
  if (s.stun) { R(p.head, 0.3, Math.sin(t * 10) * 0.5, 0.4); bend = 0.35; }
  p.hips.position.y = damp(p.hips.position.y, hy, 18, dt); p.torso.rotation.x = damp(p.torso.rotation.x, bend, 10, dt);
  if (p.bombs) p.bombs.forEach((b, i) => { const a = t * 4.2 + i * 2.094; b.position.set(Math.cos(a) * 0.36, 1.5 + Math.max(0, Math.sin(a)) * 0.85, 0.5); b.rotation.x = a; });
}

let uid = 0;
/** Living clown with AI. `g` is the Game. */
export class Clown {
  constructor(g, type, pos, seed = (Math.random() * 1e6) | 0) {
    this.id = ++uid; this.g = g; this.type = type; this.d = TYPES[type]; this.seed = seed; this.undead = g.mode === 'zombies'; this.c = makeClown(type, seed, this.undead); this.rise = this.undead ? 1.1 : 0;
    this.pos = this.c.root.position; this.pos.copy(pos); this.vel = new THREE.Vector3(); this.kick = new THREE.Vector3();
    const dm = g.diff; this.hp = this.max = this.d.hp * (type === 'boss' ? dm.boss : dm.hp) * (type === 'boss' ? 0.8 : this.undead ? Math.min(1, 0.6 + g.z.round * 0.1) : g.ramp('hp')) * (this.undead ? 1 + (g.z.round - 1) * 0.15 : 1) * (type === 'boss' ? 0.4 + 0.6 * g.np() : 1);
    this.speed = this.d.speed * rnd(0.88, 1.14) * dm.speed * (type === 'boss' ? 1 : g.ramp('speed')); this.cd = rnd(0.5, 1.5); this.atk = 0; this.stun = 0; this.flash = 0; this.wall = type === 'mime' ? 130 : type === 'barrel' ? 1e9 : 0; this.pin = 0; this.hpWas = this.hp; this.wob = rnd(6.28);
    this.fly = type === 'floaty' ? 3.4 : 0; this.pos.y = this.fly; this.dead = false; this.patt = 0; this.hawk = !this.undead && !g.arc && g.rampT() > 0.5 && Math.random() < 0.45; if (this.undead) { const bl = this.c.mat.userData.blood; if (bl && g.save.gore !== 'off') bl.value = 0.24; } this.yv = 0;
    this.c.root.rotation.y = Math.atan2(-pos.x, -pos.z); this.big = 1; g.scene.add(this.c.root);
  }
  /** The game flags a clown dead at the moment of the kill. That is also when a coat finds out it was two people. */
  get dead() { return this._dead; }
  set dead(v) { const was = this._dead; this._dead = v; if (v && !was && this.type === 'coat' && this.hp <= 0 && !this.net) this.split(); }
  split() {
    const g = this.g, ry = this.c.root.rotation.y; g.fx.burst(this.pos.clone().setY(1.2), 24, { colors: CLOTH, speed: 4, up: 3, life: 1, size: 1.1 }); g.sfxAt('boing', this.pos); g.line('split');
    for (const s of [-1, 1]) { const c = g.spawn('half', this.pos.clone()); c.pos.x = clamp(c.pos.x + Math.cos(ry) * s * 0.5, -13, 13); c.pos.z -= Math.sin(ry) * s * 0.5; c.pos.y = s > 0 ? 1.1 : 0.2; c.yv = s > 0 ? 6 : 4; c.kick.set(Math.cos(ry) * s * 6, 0, -Math.sin(ry) * s * 6); c.cd = 1.3; }
  }
  /** Side effects of the gun that just hurt this clown: the leaf blower shoves, the stapler pins. */
  gunHit() {
    const g = this.g, w = this.hp < this.hpWas && g.fcd > 0 && !g.holding && GUNS[g.gun]; this.hpWas = this.hp; if (!w || !(w.push || w.pin)) return; if (w.pin && this.type !== 'boss') this.pin = w.pin;
    if (w.push) { const dx = this.pos.x - g.player.pos.x, dz = this.pos.z - g.player.pos.z, l = Math.hypot(dx, dz) || 1, f = (w.push * clamp(1.3 - l / 11)) / this.c.scale ** 2; this.kick.x += (dx / l) * f; this.kick.z += (dz / l) * f; this.kick.clampLength(0, 15); }
  }
  /** Barrel: tuck in, then roll in a straight line. Misses leave him dizzy, facing the wrong way, and easy to shoot. */
  roll(dt, pl) {
    const g = this.g, was = this.atk; this.atk += dt / 2.1; if (was < 0.28) { this.vel.x *= 0.8; this.vel.z *= 0.8; this.dir = Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z); if (this.atk >= 0.28) { g.sfxAt('boing', this.pos, 0.6, 0.6); if (Math.random() < 0.25) g.line('barrel'); } return; }
    const v = this.pin > 0 ? 4 : 9.2; this.vel.x = Math.sin(this.dir) * v; this.vel.z = Math.cos(this.dir) * v; const hit = Math.hypot(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z) < 1.25 && pl.pos.y < this.pos.y + 0.95;
    if (hit) g.hurtPlayer(pl, this.d.dmg, this.pos, this.d.name, this); if (hit || this.atk >= 1 || Math.abs(this.pos.x) >= 12.9 || Math.abs(this.pos.z) >= 17.3) { this.atk = 0; this.cd = rnd(1.6, 2.6) / g.diff.speed; this.stun = 1.6; this.vel.set(0, 0, 0); g.sfxAt('squeak', this.pos, 0.6); }
  }
  get r() { return 0.42 * this.c.scale; }
  headPos(o) { return (this.hero?.head||this.c.p.head).getWorldPosition(o); }
  hitTest(o, d) {
    if(this.hero)return this.hero.hit(o,d);
    const s = this.c.scale, H = this.headPos(HP); let head = raySph(o, d, H.x, H.y + 0.03 * s, H.z, 0.31 * s * this.big), best = Infinity, part = null;
    if (head < Infinity) { best = head; part = 'head'; }
    const y0 = this.pos.y + 0.3 * s, y1 = H.y - 0.35 * s, n = this.c.stilt ? 6 : 4;
    for (let i = 0; i < n; i++) { const t = raySph(o, d, this.pos.x, lerp(y0, y1, i / (n - 1)), this.pos.z, (this.c.stilt && i < 3 ? 0.22 : 0.4) * s * (this.c.p.weapon && s > 1.2 ? 1.1 : 1)); if (t < best) { best = t; part = 'body'; } }
    if (this.type === 'floaty') { const t = raySph(o, d, this.pos.x, this.pos.y + 3.0, this.pos.z, 0.6); if (t < best) { best = t; part = 'balloons'; } }
    if (this.type === 'barrel' && this.wall > 0 && best < Infinity) { const y = this.c.root.rotation.y; if (!(this.stun > 0) && Math.sin(y) * d.x + Math.cos(y) * d.z < 0.1) part = 'wall'; }
    else if (this.wall > 0 && best < Infinity) { const f = FW.set(Math.sin(this.c.root.rotation.y), 0, Math.cos(this.c.root.rotation.y)); if (f.dot(d) < -0.35) { best = Math.max(0, best - 0.7); part = 'wall'; } }
    return part ? { t: best, part, clown: this } : null;
  }
  update(dt, t) {
    const g = this.g, c = this.c; if (this.net) return this.puppet(dt, t); const pl = g.target(this); this.gunHit(); this.pin -= dt; if (c.p.barrel && this.wall <= 0 && c.p.barrel.visible) { c.p.barrel.visible = false; g.fx.burst(this.pos.clone().setY(0.9), 26, { colors: WOOD, speed: 5, up: 3, life: 1, size: 1 }); } this.flash = Math.max(0, this.flash - dt * 7); c.mat.emissive.setRGB(this.flash, this.flash * 0.9, this.flash * 0.8);
    this.flinch = Math.max(0, (this.flinch || 0) - dt * 8);
    if (c.p.torso) { const f = this.flinch; c.p.torso.scale.set(1 + f * 0.14, 1 - f * 0.12, 1 + f * 0.14); }
    if (this.type === 'boss' && !this.hero && !this.undead) {
      this.bossPhase ||= 1;
      if (this.bossPhase < 2 && this.hp <= this.max * 0.6) { this.bossPhase = 2; this.hawk = true; this.speed *= 1.15; g.bossPhaseShift?.(2); }
      if (this.bossPhase < 3 && this.hp <= this.max * 0.25) { this.bossPhase = 3; this.speed *= 1.18; g.bossPhaseShift?.(3); }
      if (this.bossPhase >= 3) c.mat.emissive.r = Math.max(c.mat.emissive.r, 0.28 + Math.sin(t * 10) * 0.14);
    }
    if (c.p.bombs) { const bs = this.atk > 0.05 ? 1 + Math.sin(t * 28) * 0.25 : 1; for (const b of c.p.bombs) b.scale.setScalar(bs); }
    this.big = damp(this.big, g.mod === 'bighead' ? 2.4 : 1, 6, dt); c.p.head.scale.setScalar(this.big);
    const sc = damp(c.root.scale.x, c.scale * (g.mod === 'tiny' && this.type !== 'boss' ? 0.55 : 1), 6, dt); c.root.scale.setScalar(sc);
    if (this.rise > 0) { this.rise -= dt; this.pos.y = -1.9 * Math.max(0, this.rise) * c.scale; if (this.rise > 0.9) g.fx.burst(this.pos.clone().setY(0.05), 3, { colors: DIRT, speed: 2, up: 2.5, life: 0.7, size: 0.8 }); poseClown(c, { t, undead: true, speed: 0.3 }, dt); if (this.rise <= 0) this.pos.y = 0; return; }
    if (g.pw.freeze > 0 && this.type !== 'boss') { c.mat.emissive.setRGB(0.02, 0.16, 0.22); return; }
    if (this.dummy && !(this.stun > 0)) { poseClown(c, { mode: 'dance', t }, dt); this.pos.y = 0; return; }
    if (this.gold && (this.gold -= dt) <= 0) { g.fx.burst(this.pos.clone().setY(1), 40); g.clowns.splice(g.clowns.indexOf(this), 1); this.dead = true; this.remove(); return; }
    if ((g.mod === 'dance' || g.pw.party > 0) && this.type !== 'boss') { poseClown(c, { mode: 'dance', t }, dt); this.pos.addScaledVector(this.kick, dt); this.kick.multiplyScalar(Math.exp(-5 * dt)); this.bounds(); return; }
    const floor=this.type==='floaty'?0:Math.max(g.arena.terrain?.height(this.pos.x,this.pos.z)||0,g.mad?.wild.support(this.pos.x,this.pos.z,this.pos.y)||0);
    if(g.mad&&this.type!=='floaty'&&!this.lift&&!this.stun&&this.pos.y<=floor+.12&&pl.pos.y>floor+3&&Math.hypot(pl.pos.x-this.pos.x,pl.pos.z-this.pos.z)<6&&t>=(this.vaultAt||0)){
      this.yv=Math.sqrt(44*(pl.pos.y-floor+1));this.vaultAt=t+2.3;
    }
    if(!this.lift&&this.pos.y<floor){this.pos.y=floor;if(this.yv<0)this.yv=0}
    if (this.stun > 0) { this.stun -= dt; if (this.type === 'barrel') this.atk = 0; if (!this.lift && this.type !== 'floaty' && (this.yv || this.pos.y > floor)) { this.yv -= 22 * dt; this.pos.y = Math.max(floor, this.pos.y + this.yv * dt); if (this.pos.y<=floor) this.yv = 0; } this.pos.addScaledVector(this.kick, dt); this.kick.multiplyScalar(Math.exp(-4 * dt)); this.bounds(); poseClown(c, { t, stun: true, undead: this.undead }, dt); return; }
    const carrying = g.ball.carrier === this; let tx = pl.pos.x, tz = pl.pos.z, sp = this.speed * (this.pin > 0 ? 0.25 : 1), stop = this.d.range * 0.8;
    if (this.gold) { const ax = this.pos.x - tx, az = this.pos.z - tz, l = Math.hypot(ax, az) || 1; tx = clamp(this.pos.x + (ax / l) * 5 + Math.sin(t * 1.3) * 4, -9, 9); tz = clamp(this.pos.z + (az / l) * 5 + Math.cos(t * 1.1) * 4, -14, 14); stop = 0.2; if (l < 2.6) sp *= 1.25; }
    if (carrying) { tx = 0; tz = 12.2; sp *= 0.92; stop = 0.9; }
    else if (this.hawk && g.ball.state === 'free' && this.type !== 'boss' && this.type !== 'floaty' && this.type !== 'mime') { tx = g.ball.pos.x; tz = g.ball.pos.z; stop = 0.1; if (Math.hypot(tx - this.pos.x, tz - this.pos.z) < 0.9 && g.ball.pos.y < 1.8 && g.ball.free > 1.1) g.clownGrab(this); }
    else if (this.type === 'stilts' && g.ball.state === 'held') { tx = lerp(pl.pos.x, 0, 0.45); tz = lerp(pl.pos.z, -12, 0.45); stop = 0.4; }
    if(g.mad)[tx,tz]=g.arena.terrain.plan.waypoint(this.pos,tx,tz);
    let dx = tx - this.pos.x, dz = tz - this.pos.z, dist = Math.hypot(dx, dz) || 0.001; const pd = Math.hypot(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z);
    let mx = 0, mz = 0; if (dist > stop) { mx = dx / dist; mz = dz / dist; } else if ((this.type === 'juggler' || this.type === 'floaty') && dist < 5) { mx = -dx / dist; mz = -dz / dist; }
    const wob = Math.sin(t * 1.7 + this.wob) * (this.type === 'wheelie' ? 0.75 : 0.35) * (dist > 3 ? 1 : 0.2); const ox = mx; mx += mz * wob; mz -= ox * wob;
    if (this.type === 'juggler' && dist <= stop && dist > 5) { mx = (dz / dist) * Math.sin(t * 0.8 + this.wob); mz = (-dx / dist) * Math.sin(t * 0.8 + this.wob); }
    for (const o of g.clowns) if (o !== this) { const ax = this.pos.x - o.pos.x, az = this.pos.z - o.pos.z, q = ax * ax + az * az, m = (this.r + o.r) * 1.25; if (q < m * m && q > 1e-4) { const l = Math.sqrt(q); mx += (ax / l) * 1.1; mz += (az / l) * 1.1; } }
    if (this.atk > 0 && this.type !== 'wheelie') { mx *= 0.15; mz *= 0.15; }
    this.vel.x = damp(this.vel.x, mx * sp, 6, dt); this.vel.z = damp(this.vel.z, mz * sp, 6, dt);
    const barrel = this.type === 'barrel' && this.atk > 0; if (barrel) this.roll(dt, pl);
    this.pos.x += (this.vel.x + this.kick.x) * dt; this.pos.z += (this.vel.z + this.kick.z) * dt; this.kick.multiplyScalar(Math.exp(-6 * dt)); this.bounds();
    if (this.type === 'floaty') this.pos.y = damp(this.pos.y, 3.0 + Math.sin(t * 1.4 + this.wob) * 0.6, 2, dt);
    else if (this.yv || this.pos.y > floor) { this.yv -= 22 * dt; this.pos.y += this.yv * dt; if (this.pos.y <= floor) { this.pos.y = floor; this.yv = 0; if (this.type === 'boss' && (!this.hero||this.leaping)) g.bossSlam(this); this.leaping=false; } }
    const face = barrel ? this.dir : carrying ? Math.atan2(this.vel.x, this.vel.z) : Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z); c.root.rotation.y += angDiff(c.root.rotation.y, face) * (1 - Math.exp(-(this.type === 'mime' ? 2.6 : 8) * dt));
    this.cd -= dt;
    if (this.undead && Math.random() < dt * 0.05) g.sfxAt('laugh', this.pos, 0.35, 0.45);
    if (carrying && Math.hypot(this.pos.x, this.pos.z - 13.2) < 1.5) g.clownDunk(this);
    if (barrel) { /* roll() has it */ } else if (this.atk > 0) {
      const was = this.atk; this.atk += dt / (this.type === 'boss' ? 0.95 : this.type === 'brute' ? 0.85 : 0.55);
      if (was < 0.78 && this.atk >= 0.78) this.strike(pd, pl); if (this.atk >= 1) { this.atk = 0; this.cd = (this.type === 'juggler' || this.type === 'floaty' ? rnd(1.8, 3) : rnd(0.7, 1.3)) / g.diff.speed / (this.type === 'boss' ? (this.bossPhase >= 3 ? 1.28 : 1) : g.ramp('speed')); }
    } else if (this.cd <= 0 && !carrying && pl.hp > 0) {
      if (this.type === 'boss') this.bossThink(pd); else if (!this.gold && pd < this.d.range && g.time > g.grace && g.maySwing()) { this.atk = 0.01; if (Math.random() < 0.3) g.sfxAt('laugh', this.pos, 0.5); }
    }
    poseClown(c, { t, speed: Math.hypot(this.vel.x, this.vel.z), atk: this.atk, carry: carrying, undead: this.undead }, dt);
    if (c.p.wall) { c.p.wall.visible = this.wall > 0; c.p.wall.rotation.y = Math.sin(t * 2) * 0.05; }
  }
  bounds() {
    if(this.g.mad){
      const plan=this.g.arena.terrain.plan
      this.g.mad.wild.wall(this.pos,.38,this)
      plan.confine(this.pos,this.vel,.42)
      return
    }
    this.pos.x = clamp(this.pos.x, -13, 13); this.pos.z = clamp(this.pos.z, -17.4, 17.4); }
  /** Copy of a clown that another machine is simulating. */
  puppet(dt, t) {
    const g = this.g, c = this.c, n = this.net, k = 1 - Math.exp(-14 * dt); this.big = damp(this.big, g.mod === 'bighead' ? 2.4 : 1, 6, dt); c.p.head.scale.setScalar(this.big); const sc = damp(c.root.scale.x, c.scale * (g.mod === 'tiny' && this.type !== 'boss' ? 0.55 : 1), 6, dt); c.root.scale.setScalar(sc);
    if (this.pos.distanceTo(n.p) > 5) this.pos.copy(n.p); else this.pos.lerp(n.p, k); if (n.ry !== undefined) c.root.rotation.y += angDiff(c.root.rotation.y, n.ry) * k; this.atk = n.atk || 0;
    poseClown(c, g.mod === 'dance' && this.type !== 'boss' ? { mode: 'dance', t } : { t, speed: n.sp || 0, atk: this.atk, stun: this.stun > 0, undead: this.undead, carry: g.ball.carrier === this }, dt); if (c.p.wall) c.p.wall.visible = this.wall > 0;
  }
  strike(pd, pl) {
    const g = this.g;
    if (this.type === 'juggler') return g.enemyThrow(this, Math.random() < 0.55 ? 'bomb' : 'pie');
    if (this.type === 'floaty') return g.enemyThrow(this, 'pie');
    if (this.type === 'boss' && this.patt === 1) { for (let i = -3; i <= 3; i++) g.enemyThrow(this, i % 2 ? 'pie' : 'bomb', i * 0.17); return; }
    if (this.type === 'brute' || this.type === 'boss') { const f = FW.set(this.pos.x + Math.sin(this.c.root.rotation.y) * 1.7, 0, this.pos.z + Math.cos(this.c.root.rotation.y) * 1.7); g.fx.ring(f, 3.5, '#ff5a1f'); g.shake(0.35); g.sfxAt('dunk', this.pos, 0.8); }
    if (pd < this.d.range * 1.25 && pl.pos.y < this.pos.y + 2.4) g.hurtPlayer(pl, this.d.dmg, this.pos, this.d.name, this);
  }
  bossThink(pd) {
    const g = this.g, pl = g.target(this); if (pd < this.d.range) { this.patt = 0; this.atk = 0.01; return; }
    if(this.hero){
      // Tour headliners keep their own signature attack clock at range.
      this.cd=.65;
      if([102,104,105].includes(this.variant)&&pd>8&&Math.random()<.28){
        this.leaping=true;this.yv=10;
        this.kick.set(pl.pos.x-this.pos.x,0,pl.pos.z-this.pos.z).multiplyScalar(3).clampLength(0,28)
        this.cd=2.8
      }
      return
    }
    const r = Math.random(); if (r < 0.42) { this.patt = 1; this.atk = 0.01; g.audio.sfx('laugh', { rate: 0.6 }); }
    else if (r < 0.75) { this.yv = 12; const dx = pl.pos.x - this.pos.x, dz = pl.pos.z - this.pos.z; this.kick.set(dx * 2.6, 0, dz * 2.6).clampLength(0, 26); this.cd = 2.6; g.audio.sfx('boing', { rate: 0.6 }); }
    else if (this.undead) { this.patt = 1; this.atk = 0.01; } else { g.bossSummon(this); this.cd = 2.8; }
  }
  remove() { if(!this.hero?.exiting)this.hero?.dispose(); this.g.scene.remove(this.c.root); this.c.mat.dispose(); this.c.eyes.material.dispose(); }
}
const DIRT = ['#3b2a1c', '#5a4330', '#241a12'].map((x) => new THREE.Color(x));
const CLOTH = ['#b08d57', '#8f6e3e', '#4a3520'].map((x) => new THREE.Color(x)), WOOD = ['#7a4a22', '#8d5a2b', '#2c1807'].map((x) => new THREE.Color(x));
const HP = new THREE.Vector3(), FW = new THREE.Vector3();
function raySph(o, d, cx, cy, cz, r) { const x = o.x - cx, y = o.y - cy, z = o.z - cz, b = x * d.x + y * d.y + z * d.z, c = x * x + y * y + z * z - r * r, h = b * b - c; if (h < 0) return Infinity; const t = -b - Math.sqrt(h); return t > 0 ? t : c < 0 ? 0 : Infinity; }
