import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { realize } from './real.js';
import { P as P0, merge, S, C, T, K, Cap } from './util.js';

const B = (x, y, z) => new RoundedBoxGeometry(x, y, z, 2, Math.min(x, y, z) * 0.22);
const SURF = { '#1b1d2c': 2, '#8f98b3': 2, '#e8ecf8': 2, '#b9bccb': 3, '#c1121f': 0, '#ff7a1a': 3, '#ff8fc8': 2 };
const REAL = { '#1b1d2c': '#22232a', '#8f98b3': '#7d8088', '#e8ecf8': '#a9acb4', '#b9bccb': '#8b8578', '#c1121f': '#6b1018', '#ff7a1a': '#8a4014', '#ff8fc8': '#a85a80', '#7a3b16': '#3f2010', '#a8541f': '#5d3216' };
const P = (g, c, o = {}) => P0(g, REAL[c] || c, { m: SURF[c] ?? 3, ...o });

export const GUNS = [
  { id: 'pistol', name: 'THE SIXTH MAN', sfx: 'pistol', dmg: 31, rate: 6.5, mag: 14, spread: 0.008, reload: 1.05, kick: 0.028, auto: false, own: true, color: '#ffd98a' },
  { id: 'smg', name: 'FAST BREAK', sfx: 'smg', dmg: 15, rate: 14, mag: 36, spread: 0.024, reload: 1.5, kick: 0.012, auto: true, own: true, color: '#7dfcff' },
  { id: 'shotgun', name: 'DOUBLE DRIBBLE', sfx: 'shotgun', dmg: 13, pellets: 11, rate: 2.6, mag: 2, spread: 0.062, reload: 1.25, kick: 0.09, auto: false, price: 120, color: '#ffb04a' },
  { id: 'rail', name: 'FULL COURT PRESS', sfx: 'rail', dmg: 170, rate: 1.15, mag: 5, spread: 0.0008, reload: 1.9, kick: 0.07, auto: false, pierce: true, price: 220, color: '#c07bff', zoom: 30 },
  { id: 'launcher', name: 'JUST DESSERTS', sfx: 'launcher', dmg: 135, rate: 1.7, mag: 5, spread: 0.004, reload: 2.0, kick: 0.06, auto: false, proj: true, price: 320, color: '#ff8fc8' },
  // push: shoves whoever it hits (m/s at point blank). pin: seconds of being stapled to the floor. Both are applied in clowns.js.
  { id: 'blower', name: 'FOUL WIND', sfx: 'swish', dmg: 1.3, pellets: 7, rate: 7, mag: 42, spread: 0.1, reload: 1.7, kick: 0.006, auto: true, push: 9, price: 160, color: '#d8f2c0' },
  { id: 'stapler', name: 'THE PAPERWORK', sfx: 'smg', dmg: 14, pellets: 3, rate: 4.6, mag: 24, spread: 0.016, reload: 1.6, kick: 0.022, auto: true, pin: 1.4, price: 260, color: '#9fb4d8' },
];

const glove = '#b9bccb';
function hand(x, y, z, ry = 0) {
  return [P(S(0.05, 12, 10), glove, { p: [x, y, z], s: [0.95, 0.9, 1.15], r: [0, ry, 0] }), ...[0, 1, 2].map((i) => P(Cap(0.017, 0.045, 7), glove, { p: [x - 0.03 + i * 0.002, y + 0.025 - i * 0.027, z - 0.035], r: [0, 0, Math.PI / 2] })),
    P(T(0.05, 0.016, 6, 16), '#ffd23f', { p: [x, y - 0.03, z + 0.07], r: [0.4, 0, 0] }), P(Cap(0.055, 0.32, 10), '#c1121f', { p: [x + 0.02, y - 0.13, z + 0.24], r: [-1.05, 0, 0] })];
}
function gun(id) {
  const D = '#1b1d2c', M = '#8f98b3', L = [], G = [];
  if (id === 'pistol') { L.push(P(B(0.05, 0.06, 0.27), M, { p: [0, 0.03, -0.08] }), P(B(0.044, 0.05, 0.25), D, { p: [0, -0.012, -0.07] }), P(B(0.045, 0.13, 0.06), '#ff7a1a', { p: [0, -0.08, 0.03], r: [0.22, 0, 0] }), P(C(0.012, 0.012, 0.04, 10), '#000', { p: [0, 0.03, -0.22], r: [Math.PI / 2, 0, 0] }), P(B(0.01, 0.016, 0.01), '#fff', { p: [0, 0.066, -0.2] }), P(S(0.02), D, { p: [0, 0.035, 0.066] }), ...[0, 1, 2, 3, 4, 5].map((i) => P(B(0.053, 0.044, 0.005), D, { p: [0, 0.034, 0.045 - i * 0.011] })), P(T(0.026, 0.0045, 6, 16), D, { p: [0, -0.052, -0.035], r: [0, Math.PI / 2, 0] }), P(B(0.008, 0.026, 0.008), M, { p: [0, -0.048, -0.028], r: [0.3, 0, 0] }), P(B(0.03, 0.012, 0.012), '#000', { p: [0, 0.064, 0.04] }), P(B(0.036, 0.018, 0.09), D, { p: [0, -0.045, -0.13] })); G.push(P(B(0.053, 0.008, 0.14), '#fff', { p: [0, 0.03, -0.1] })); }
  if (id === 'smg') { L.push(P(B(0.06, 0.075, 0.32), D, { p: [0, 0.01, -0.08] }), P(C(0.018, 0.018, 0.22, 10), M, { p: [0, 0.015, -0.32], r: [Math.PI / 2, 0, 0] }), P(C(0.03, 0.03, 0.1, 12), '#ff2e63', { p: [0, 0.015, -0.4], r: [Math.PI / 2, 0, 0] }), P(B(0.04, 0.2, 0.055), '#ffd23f', { p: [0, -0.13, -0.12], r: [-0.12, 0, 0] }), P(B(0.045, 0.12, 0.05), D, { p: [0, -0.07, 0.06], r: [0.25, 0, 0] }), P(B(0.03, 0.03, 0.1), M, { p: [0, 0.07, -0.08] }), P(T(0.02, 0.005, 6, 16), '#fff', { p: [0, 0.105, -0.05] })); G.push(P(B(0.063, 0.01, 0.24), '#fff', { p: [0, 0.022, -0.1] }), P(B(0.063, 0.01, 0.24), '#fff', { p: [0, -0.006, -0.1] })); }
  if (id === 'shotgun') { for (const x of [-1, 1]) L.push(P(C(0.026, 0.026, 0.5, 14), M, { p: [x * 0.027, 0.03, -0.28], r: [Math.PI / 2, 0, 0] }), P(C(0.018, 0.018, 0.01, 12), '#000', { p: [x * 0.027, 0.03, -0.533], r: [Math.PI / 2, 0, 0] })); L.push(P(B(0.09, 0.07, 0.2), '#7a3b16', { p: [0, 0, 0] }), P(B(0.08, 0.045, 0.2), '#a8541f', { p: [0, -0.02, -0.26] }), P(B(0.05, 0.12, 0.07), '#7a3b16', { p: [0, -0.08, 0.1], r: [0.5, 0, 0] }), P(T(0.04, 0.008, 6, 16), '#ffd23f', { p: [0, 0.03, -0.5], s: [1.7, 1, 1] })); G.push(P(S(0.012), '#fff', { p: [0, 0.066, -0.5] })); }
  if (id === 'rail') { L.push(P(B(0.055, 0.08, 0.36), '#e8ecf8', { p: [0, 0, -0.05] }), P(B(0.018, 0.05, 0.5), D, { p: [0.03, 0.01, -0.44] }), P(B(0.018, 0.05, 0.5), D, { p: [-0.03, 0.01, -0.44] }), P(C(0.03, 0.03, 0.18, 14), D, { p: [0, 0.085, -0.04], r: [Math.PI / 2, 0, 0] }), P(B(0.045, 0.12, 0.05), D, { p: [0, -0.08, 0.06], r: [0.25, 0, 0] })); for (let i = 0; i < 6; i++) G.push(P(B(0.044, 0.016, 0.03), '#fff', { p: [0, 0.01, -0.24 - i * 0.075] })); G.push(P(C(0.025, 0.025, 0.004, 14), '#fff', { p: [0, 0.085, 0.052], r: [Math.PI / 2, 0, 0] })); }
  if (id === 'launcher') { L.push(P(C(0.085, 0.085, 0.5, 18), '#ff8fc8', { p: [0, 0.03, -0.18], r: [Math.PI / 2, 0, 0] }), P(C(0.11, 0.085, 0.07, 18), '#fff8ea', { p: [0, 0.03, -0.44], r: [-Math.PI / 2, 0, 0] }), P(C(0.075, 0.075, 0.01, 18), '#2a0a18', { p: [0, 0.03, -0.476], r: [Math.PI / 2, 0, 0] }), P(B(0.045, 0.13, 0.055), D, { p: [0, -0.1, 0.03], r: [0.22, 0, 0] }), P(S(0.03), '#ff1f3d', { p: [0, 0.14, -0.1] }), P(C(0.05, 0.03, 0.04, 12), '#d9a05b', { p: [0, 0.115, -0.1] })); G.push(P(T(0.088, 0.008, 6, 24), '#fff', { p: [0, 0.03, -0.3] }), P(T(0.088, 0.008, 6, 24), '#fff', { p: [0, 0.03, -0.12] })); }
  if (id === 'blower') {
    L.push(P(S(0.1, 18, 14), '#ff7a1a', { p: [0, 0.01, 0], s: [0.85, 1, 1.15] }), P(C(0.045, 0.06, 0.34, 18), D, { p: [0, 0.01, -0.26], r: [-Math.PI / 2, 0, 0] }), P(C(0.075, 0.045, 0.14, 18), D, { p: [0, 0.01, -0.49], r: [-Math.PI / 2, 0, 0], s: [1.35, 1, 0.55] }), P(C(0.085, 0.085, 0.012, 18), '#000', { p: [0.082, 0.01, 0], r: [0, 0, Math.PI / 2] }),
      P(B(0.035, 0.03, 0.17), D, { p: [0, 0.145, 0] }), ...[-1, 1].map((z) => P(B(0.03, 0.07, 0.03), D, { p: [0, 0.11, z * 0.07] })), P(B(0.045, 0.12, 0.055), D, { p: [0, -0.1, 0.04], r: [0.22, 0, 0] }), P(C(0.03, 0.03, 0.03, 12), '#c1121f', { p: [-0.05, 0.1, 0.07] }), P(B(0.07, 0.003, 0.045), '#7a3b16', { p: [0.03, 0.075, -0.47], r: [0.3, 0.5, 0.2] }));
    for (let i = 0; i < 4; i++) L.push(P(T(0.022 + i * 0.016, 0.003, 5, 20), M, { p: [0.09, 0.01, 0], r: [0, Math.PI / 2, 0] })); for (let i = 0; i < 3; i++) G.push(P(T(0.056 - i * 0.004, 0.005, 6, 22), '#fff', { p: [0, 0.01, -0.16 - i * 0.08] }));
  }
  if (id === 'stapler') {
    L.push(P(B(0.062, 0.05, 0.42), '#c1121f', { p: [0, 0.05, -0.14], r: [0.07, 0, 0] }), P(B(0.052, 0.022, 0.4), M, { p: [0, 0.008, -0.14] }), P(B(0.066, 0.022, 0.44), D, { p: [0, -0.035, -0.14] }), P(C(0.026, 0.026, 0.075, 14), M, { p: [0, 0.015, 0.05], r: [0, 0, Math.PI / 2] }), P(B(0.07, 0.06, 0.03), M, { p: [0, 0.035, -0.352] }), P(B(0.036, 0.006, 0.006), '#000', { p: [0, 0.018, -0.369] }),
      P(B(0.045, 0.12, 0.055), D, { p: [0, -0.1, 0.03], r: [0.22, 0, 0] }), P(B(0.05, 0.002, 0.08), '#fff8ea', { p: [0, 0.083, -0.05], r: [0.07, 0, 0] }), ...[0, 1, 2].map((i) => P(B(0.036, 0.003, 0.004), D, { p: [0, 0.0845 + i * 0.0013, -0.03 - i * 0.018], r: [0.07, 0, 0] })));
    for (const x of [-1, 1]) G.push(P(B(0.004, 0.012, 0.32), '#fff', { p: [x * 0.028, 0.008, -0.14] }));
  }
  L.push(...hand(0.0, -0.085, 0.05)); if (id !== 'pistol') L.push(...hand(-0.01, -0.055, id === 'launcher' ? -0.26 : -0.22, 0.4));
  return [merge(L), merge(G)];
}
const MUZ = { pistol: [0, 0.03, -0.24], smg: [0, 0.015, -0.46], shotgun: [0, 0.03, -0.55], rail: [0, 0.01, -0.7], launcher: [0, 0.03, -0.5], blower: [0, 0.01, -0.57], stapler: [0, 0.018, -0.38] };

export class ViewModel {
  constructor(camera) {
    this.root = new THREE.Group(); camera.add(this.root); this.models = {};
    const mat = this.mat = realize(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.25 }));
    for (const g of GUNS) {
      const [a, b] = gun(g.id), o = new THREE.Group(), body = new THREE.Mesh(a, mat), glow = new THREE.Mesh(b, new THREE.MeshBasicMaterial({ color: new THREE.Color(g.color).multiplyScalar(1.7) }));
      o.add(body, glow); o.muz = new THREE.Object3D(); o.muz.position.set(...MUZ[g.id]); o.add(o.muz); o.visible = false; this.root.add(o); this.models[g.id] = o; o.glow = glow;
    }
    this.flash = new THREE.Mesh(merge([P(K(0.05, 0.22, 7), '#fff', { p: [0, 0, -0.1], r: [-Math.PI / 2, 0, 0] }), P(K(0.03, 0.26, 4), '#fff', { p: [0, 0, 0], r: [0, 0, Math.PI / 2] }), P(K(0.03, 0.26, 4), '#fff', { p: [0, 0, 0], r: [0, 0, -Math.PI / 2] }), P(K(0.03, 0.2, 4), '#fff')]), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc34d').multiplyScalar(5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.flash.visible = false; this.root.add(this.flash);
    this.hands = new THREE.Group(); for (const x of [0.17, -0.17]) { const h = new THREE.Mesh(merge(hand(x, -0.02, 0.0)), mat); this.hands.add(h); } this.hands.visible = false; this.root.add(this.hands);
    this.root.traverse((o) => { o.frustumCulled = false; o.castShadow = false; });
    this.kick = 0; this.sx = 0; this.sy = 0; this.swap = 0; this.cur = 'pistol'; this.ft = 0;
  }
  show(id) { this.cur = id; this.swap = 1; }
  fire(k, flash) { this.kick = Math.min(1.6, this.kick + k * 14); this.ft = 0.045; this.flash.rotation.z = Math.random() * 6; this.flash.scale.setScalar(flash); }
  muzzle(o) { return (this.models[this.cur] || this.root).muz.getWorldPosition(o); }
  update(dt, s) {
    this.kick *= Math.exp(-13 * dt); this.swap = Math.max(0, this.swap - dt * 4.5); this.ft -= dt; const e = 1 - Math.exp(-10 * dt);
    this.sx += (THREE.MathUtils.clamp(-s.dx * 0.0016, -0.06, 0.06) - this.sx) * e; this.sy += (THREE.MathUtils.clamp(s.dy * 0.0016, -0.05, 0.05) - this.sy) * e;
    const b = s.bob, a = s.ads, m = s.move * (1 - a * 0.85);
    const x = THREE.MathUtils.lerp(0.21, 0, a) + this.sx + Math.cos(b) * 0.014 * m, y = THREE.MathUtils.lerp(-0.2, -0.128, a) + this.sy - Math.abs(Math.sin(b)) * 0.016 * m - this.swap * 0.35 - s.sprint * 0.05;
    this.root.position.set(x, y, THREE.MathUtils.lerp(-0.42, -0.36, a) + this.kick * 0.06);
    const rl = s.reload > 0 ? Math.sin(s.reload * Math.PI) : 0;
    this.root.rotation.set(this.kick * 0.13 - rl * 0.75 - this.swap * 0.6 - s.sprint * 0.25, s.sprint * 0.5 + this.sx * 2, rl * 0.6 + this.sx * 3);
    for (const k in this.models) this.models[k].visible = !s.ball && k === this.cur; this.hands.visible = s.ball;
    if (s.ball) { this.root.position.set(this.sx * 1.5, -0.27 + this.sy + s.charge * 0.3 - Math.abs(Math.sin(b)) * 0.02 * s.move, -0.5 + s.charge * 0.05); this.root.rotation.set(s.charge * 0.5, 0, this.sx); const D = s.dr, o = D?.on || 0; this.hands.children.forEach((h, i) => { h.visible = o < 0.5 || (i ? -1 : 1) === D.side; }); if (o > 0) { this.root.position.x += o * (D.x * 0.33 - (D.x > 0 ? 0.17 : -0.17)); this.root.position.y += o * (-0.12 + Math.min(0.12, (D.h - 0.9) * 0.45)); this.root.rotation.x -= o * 0.45; } }
    this.flash.visible = this.ft > 0 && !s.ball; if (this.flash.visible) this.flash.position.copy(this.models[this.cur].muz.position);
  }
}
