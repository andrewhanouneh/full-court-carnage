import * as THREE from 'three';
import { makeClown, poseClown } from '../../src/clowns.js';
import { clamp, lerp, damp, rnd, pick, angDiff, P, merge, S, C, B, T, K } from '../../src/util.js';

const $ = (i) => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const usd = (n) => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true });
R.shadowMap.enabled = true; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, 0.1, 200);
scene.background = new THREE.Color('#141a45'); scene.fog = new THREE.Fog('#141a45', 45, 110);
const size = () => { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 74 : 60; cam.updateProjectionMatrix(); };
addEventListener('resize', size); size();
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, emissive: '#5a2a20', emissiveIntensity: 0.35 });
const M = (parts, par = scene, m = mat, sh = true) => { const o = new THREE.Mesh(merge(parts), m); o.castShadow = sh; o.receiveShadow = true; par.add(o); return o; };

// ---------- world ----------
scene.add(new THREE.HemisphereLight('#ffe9c9', '#4a3a6a', 1.7));
const sun = new THREE.DirectionalLight('#fff0d0', 2.2); sun.position.set(9, 26, 14); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 24, bottom: -24, far: 70 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; scene.add(sun);
M([P(C(90, 90, 0.1, 40), '#2b4a34', { p: [0, -0.1, 0] }), P(C(18.4, 18.4, 0.1, 48), '#8a5a3c', { p: [0, -0.05, 0] }), P(C(9.6, 9.6, 0.1, 48), '#e2b368', { p: [0, -0.035, 0] }), P(B(9, 0.1, 16), '#a3764c', { p: [0, -0.045, 20] })], scene, mat, false);
{ const q = []; for (let i = 0; i < 36; i++) { const a = i / 36 * PI * 2; q.push(P(B(1.7, 0.22, 0.4), i % 2 ? '#d8303f' : '#fff3d6', { p: [Math.sin(a) * 9.8, 0.1, Math.cos(a) * 9.8], r: [0, a, 0] })); }
  const seats = 40; for (let i = 0; i < seats; i++) { const a = i / seats * PI * 2; if (Math.abs(angDiff(a, 0)) < 0.42) continue; for (let k = 0; k < 2; k++) { const r = 14.8 + k * 1.6; q.push(P(B(r * 0.16, 0.7 + k * 0.7, 1.6), k ? '#3a5fb0' : '#2f4b94', { p: [Math.sin(a) * r, 0.35 + k * 0.35, Math.cos(a) * r], r: [0, a, 0] })); } }
  M(q); }
const crowd = new THREE.InstancedMesh(merge([P(S(0.3, 8, 6), '#ffffff', { p: [0, 0.35, 0], s: [1, 1.3, 0.8] }), P(S(0.2, 8, 6), '#ffd9b8', { p: [0, 0.92, 0] })]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), 110); const seat = [], dm = new THREE.Object3D();
for (let i = 0; i < 110; i++) { const k = i % 2, a = rnd(0.5, PI * 2 - 0.5), r = 14.6 + k * 1.6; seat.push([Math.sin(a) * r, 0.7 + k * 0.7, Math.cos(a) * r, a + PI, rnd(6)]); crowd.setColorAt(i, new THREE.Color().setHSL(rnd(), 0.6, 0.6)); } scene.add(crowd); crowd.frustumCulled = false;
const wall = []; for (let i = 0; i < 48; i++) { const a = (i + 0.5) / 48 * PI * 2; if (Math.abs(angDiff(a, 0)) < 0.33) continue; wall.push(P(new THREE.PlaneGeometry(2.42, 5.2), (i >> 1) % 2 ? '#d8303f' : '#fff0d2', { p: [Math.sin(a) * 18.3, 2.6, Math.cos(a) * 18.3], r: [0, a, 0] })); } M(wall, scene, cloth, false);
const roof = (r0, r1, a0, a1, col) => { const N = 6, H = (r) => 5.1 + (18.3 - r) * 0.42, v = []; const pt = (r, a) => [Math.sin(a) * r, H(r), Math.cos(a) * r];
  for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const ra = lerp(r0, r1, i / N), rb = lerp(r0, r1, (i + 1) / N), aa = lerp(a0, a1, j / 3), ab = lerp(a0, a1, (j + 1) / 3); v.push(...pt(ra, aa), ...pt(rb, aa), ...pt(rb, ab), ...pt(ra, aa), ...pt(rb, ab), ...pt(ra, ab)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); const c = new THREE.Color(col); g.setAttribute('color', new THREE.Float32BufferAttribute(v.map((_, i) => [c.r, c.g, c.b][i % 3]), 3)); const m = new THREE.Mesh(g, cloth); m.userData.p0 = Float32Array.from(v); scene.add(m); return m; };
const flaps = []; for (let i = 0; i < 24; i++) { const a0 = i / 24 * PI * 2, a1 = (i + 1) / 24 * PI * 2, c = i % 2 ? '#d8303f' : '#fff0d2'; roof(0.3, 8, a0, a1, c); const m = roof(8, 18.3, a0, a1, c); if (Math.abs(angDiff((a0 + a1) / 2, Math.atan2(8, -7))) < 0.55) flaps.push(m); }
const setFlaps = (k) => { for (const m of flaps) { const p = m.geometry.attributes.position, o = m.userData.p0; for (let i = 0; i < p.count; i++) { const x = o[i * 3], z = o[i * 3 + 2], r = Math.hypot(x, z), low = 0.25 + (r > 13.7 ? 1.6 : 0) + Math.abs(Math.sin(x * 2.1) * Math.cos(z * 1.7)) * 0.5; p.setY(i, r < 8.5 ? lerp(o[i * 3 + 1], low, k) : lerp(o[i * 3 + 1], low, k)); } p.needsUpdate = true; m.geometry.computeVertexNormals(); } };
{ const st = []; for (let i = 0; i < 260; i++) { const a = rnd(PI * 2), e = rnd(0.06, 1.4); st.push(Math.cos(a) * Math.cos(e) * 100, Math.sin(e) * 100, Math.sin(a) * Math.cos(e) * 100); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(st, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff', size: 0.6, fog: false }))); }
{ const b = []; for (let i = 0; i < 17; i++) { const x = (i - 8) * 0.75; b.push(P(S(0.13, 6, 5), i % 2 ? '#ffe07a' : '#ff8a5a', { p: [x, 5.2 + Math.abs(x) * 0.04, 18.4] })); } M(b, scene, new THREE.MeshBasicMaterial({ vertexColors: true }), false); }
const POLES = [[-8, -7], [-8, 6], [8, 6]], solids = [...POLES.map(([x, z]) => ({ x, z, r: 0.3 })), { x: 0, z: -1, r: 1.3, pod: 1 }, { x: 5.5, z: 10.6, r: 0.9, cart: 1 }, { x: -11, z: 0, r: 0.9 }, { x: 11.2, z: -1, r: 0.9 }, { x: -1.2, z: 27.6, r: 1.7 }, { x: 1.2, z: 27.6, r: 1.7 }];
const poleGeo = () => [P(C(0.16, 0.2, 9, 10), '#f6d9a0'), ...[-3, -1, 1, 3].map((y) => P(C(0.21, 0.21, 0.6, 10), '#d8303f', { p: [0, y, 0] }))];
for (const [x, z] of POLES) M(poleGeo(), scene).position.set(x, 4.5, z);
M([P(C(1.2, 1.4, 0.7, 20), '#3a5fb0', { p: [0, 0.35, -1] }), P(C(1.25, 1.25, 0.1, 20), '#ffd23f', { p: [0, 0.72, -1] }), P(B(1.4, 1.4, 1.4), '#8d5f36', { p: [-11, 0.7, 0], r: [0, 0.3, 0] }), P(B(1.4, 1.4, 1.4), '#8d5f36', { p: [11.2, 0.7, -1], r: [0, 0.7, 0] })]);
M([P(B(1.5, 0.9, 1), '#d8303f', { p: [0, 0.8, 0] }), P(C(0.3, 0.3, 0.1, 14), '#333', { p: [-0.5, 0.3, 0.55], r: [PI / 2, 0, 0] }), P(C(0.3, 0.3, 0.1, 14), '#333', { p: [0.5, 0.3, 0.55], r: [PI / 2, 0, 0] }), P(B(1.7, 0.12, 1.2), '#ffd23f', { p: [0, 2.3, 0] }), ...[-1, 1].map((s) => P(C(0.04, 0.04, 1.2), '#fff', { p: [s * 0.7, 1.75, 0] })), ...Array.from({ length: 16 }, () => P(S(0.12, 6, 5), '#d9a860', { p: [rnd(-0.6, 0.6), 1.3, rnd(-0.35, 0.35)], s: [1, 1, 1.6] }))]).position.set(5.5, 0, 10.6);
// van, back doors open toward the tent
M([P(B(3.6, 2.5, 0.12), '#e8ecf2', { p: [0, 1.75, 28.4] }), P(B(0.12, 2.5, 3.6), '#e8ecf2', { p: [-1.8, 1.75, 26.6] }), P(B(0.12, 2.5, 3.6), '#e8ecf2', { p: [1.8, 1.75, 26.6] }), P(B(3.7, 0.12, 3.7), '#d3dae4', { p: [0, 3.05, 26.6] }), P(B(3.6, 0.2, 3.6), '#38404e', { p: [0, 0.6, 26.6] }), P(B(3.5, 1.7, 1.8), '#e8ecf2', { p: [0, 1.3, 29.3] }), P(B(3.7, 0.4, 0.14), '#ff7a1a', { p: [0, 2.85, 24.76] }),
  P(B(0.1, 2.3, 1.7), '#ff7a1a', { p: [-2.4, 1.75, 24.3], r: [0, 0.8, 0] }), P(B(0.1, 2.3, 1.7), '#ff7a1a', { p: [2.4, 1.75, 24.3], r: [0, -0.8, 0] }), ...[[-1.75, 25.8], [1.75, 25.8], [-1.75, 29], [1.75, 29]].map(([x, z]) => P(C(0.5, 0.5, 0.35, 16), '#1b1d24', { p: [x, 0.5, z], r: [0, 0, PI / 2] }))]);
const pad = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.7, 40), new THREE.MeshBasicMaterial({ color: '#7be08a', transparent: true, side: THREE.DoubleSide })); pad.rotation.x = -PI / 2; pad.position.set(0, 0.04, 22.6); scene.add(pad);
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 4), new THREE.MeshBasicMaterial({ color: '#ffd23f' })); arrow.rotation.x = PI; scene.add(arrow);

// ---------- sound ----------
let ac, mg; const boot = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); mg = ac.createGain(); mg.gain.value = 0.32; mg.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); };
const tone = (f, d = 0.2, type = 'square', v = 0.3, f2 = f, at = 0) => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(mg); o.start(t); o.stop(t + d); };
const noise = (d = 0.3, v = 0.5, fc = 900) => { if (!ac) return; const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = fc; g.gain.value = v; s.connect(f).connect(g).connect(mg); s.start(); };
const sfx = { grab: () => tone(260, 0.12, 'triangle', 0.5, 520), drop: () => tone(300, 0.15, 'triangle', 0.4, 120), bump: () => { noise(0.18, 0.6, 500); tone(120, 0.15, 'sine', 0.6, 50); }, horn: () => { tone(233, 0.4, 'sawtooth', 0.4, 220); tone(294, 0.4, 'square', 0.25, 277); }, boom: () => { noise(0.8, 1.2, 700); tone(110, 0.6, 'sine', 1, 28); }, cash: () => [880, 1175, 1568].forEach((f, i) => tone(f, 0.25, 'triangle', 0.4, f, i * 0.08)), bonk: () => tone(700, 0.25, 'square', 0.35, 90), ele: () => { tone(330, 0.7, 'sawtooth', 0.35, 620); tone(338, 0.7, 'sawtooth', 0.3, 560); }, piano: () => [0, 1, 6].forEach((n) => tone(196 * 2 ** ((n + (rnd(9) | 0)) / 12), 0.9, 'triangle', 0.35)), jump: () => tone(220, 0.15, 'sine', 0.35, 440), spot: () => tone(500, 0.3, 'square', 0.25, 900), munch: () => noise(0.12, 0.5, 2500), rip: () => { noise(1.2, 0.9, 1800); tone(200, 1, 'sawtooth', 0.2, 40); } };

// ---------- items ----------
const EG = '#9aa3b5', DEFS = {
  unicycle: { name: 'Unicycle', base: 150, small: 1, r: 0.5, at: [0, 11.5], note: 'One wheel missing. Was always missing.', geo: () => [P(T(0.42, 0.06, 6, 20), '#222', { p: [0, 0.45, 0] }), P(C(0.03, 0.03, 0.8), '#cfd6e0', { p: [0, 0.45, 0], r: [0, 0, PI / 2] }), P(C(0.03, 0.03, 0.8), '#cfd6e0', { p: [0, 0.45, 0] }), P(C(0.045, 0.045, 0.9), '#ff3b52', { p: [0, 1.1, 0] }), P(B(0.45, 0.12, 0.24), '#ffd23f', { p: [0, 1.55, 0] })] },
  hat: { name: "Ringmaster's hat", base: 400, small: 1, r: 0.4, at: [0, -1], note: 'He is just a man now.', geo: () => [P(C(0.42, 0.42, 0.05, 20), '#1c1430', { p: [0, 0.03, 0] }), P(C(0.29, 0.25, 0.5, 20), '#1c1430', { p: [0, 0.28, 0] }), P(C(0.262, 0.257, 0.12, 20), '#ff3b52', { p: [0, 0.12, 0] })] },
  piano: { name: 'Piano', base: 900, r: 1, rope: 2.4, pull: 15, slow: 0.56, at: [6.5, -1.5], note: 'Tuned by the walls.', geo: () => [P(B(2, 1.5, 0.7), '#5b2f1c', { p: [0, 0.85, -0.1] }), P(B(2, 0.14, 0.45), '#7a4228', { p: [0, 0.82, 0.42] }), P(B(1.8, 0.06, 0.3), '#fffdf2', { p: [0, 0.92, 0.45] }), ...Array.from({ length: 10 }, (_, i) => P(B(0.07, 0.07, 0.18), '#111', { p: [-0.8 + i * 0.178, 0.95, 0.38] })), ...[-0.9, 0.9].map((x) => P(B(0.12, 0.8, 0.12), '#5b2f1c', { p: [x, 0.4, 0.55] }))] },
  cannon: { name: 'Cannon', base: 700, r: 0.95, rope: 2.4, pull: 16, slow: 0.62, at: [-6, 1.5], note: 'Loaded. Nobody mentioned it.', geo: () => [P(C(0.4, 0.55, 2, 16), '#3c4454', { p: [0, 1, 0.2], r: [1.15, 0, 0] }), P(T(0.4, 0.09, 6, 18), '#ffd23f', { p: [0, 1.42, 1.13], r: [-0.42, 0, 0] }), P(S(0.5, 12, 8), '#3c4454', { p: [0, 0.6, -0.7] }), ...[-1, 1].flatMap((s) => [P(T(0.52, 0.09, 6, 18), '#d8303f', { p: [s * 0.65, 0.6, 0], r: [0, PI / 2, 0] }), P(B(0.07, 1, 0.09), '#ffd23f', { p: [s * 0.65, 0.6, 0] }), P(B(0.07, 0.09, 1), '#ffd23f', { p: [s * 0.65, 0.6, 0] })])] },
  pole: { name: 'Tent pole', base: 500, r: 0.6, rope: 5.2, pull: 18, slow: 0.7, at: [8, -7], note: 'Tent sold separately.', geo: poleGeo },
  elephant: { name: 'Elephant', base: 2000, r: 1.3, rope: 2.9, pull: 14, slow: 0.62, at: [-6, -5.5], note: 'Ate the paperwork.', geo: () => [P(S(1.2, 18, 12), EG, { p: [0, 1.75, -0.2], s: [0.95, 0.92, 1.2] }), P(S(0.72, 16, 12), EG, { p: [0, 2.35, 1.35] }), ...[-1, 1].flatMap((s) => [P(S(0.62, 14, 8), '#b3a0b0', { p: [s * 0.9, 2.4, 1.05], s: [0.85, 1.05, 0.2], r: [0, s * -0.5, 0] }), P(S(0.1, 8, 6), '#111', { p: [s * 0.33, 2.55, 1.93] }), P(K(0.1, 0.6), '#fff8e0', { p: [s * 0.36, 1.85, 2.1], r: [1.9, 0, 0] }), P(C(0.32, 0.36, 1.2), EG, { p: [s * 0.62, 0.6, 0.65] }), P(C(0.32, 0.36, 1.2), EG, { p: [s * 0.62, 0.6, -0.95] })]), ...[0, 1, 2, 3, 4].map((i) => P(S(0.24 - i * 0.022, 10, 8), EG, { p: [0, 2.1 - i * 0.3, 2 + Math.sin(i * 0.75) * 0.22], s: [1, 1.1, 1] })), P(C(0.75, 0.75, 0.1, 18), '#d8303f', { p: [0, 2.8, -0.3] }), P(K(0.22, 0.5), '#ffd23f', { p: [0, 3.2, 1.3] }), P(C(0.04, 0.04, 0.8), EG, { p: [0, 1.9, -1.7], r: [-0.4, 0, 0] })] },
};
const ORDER = ['unicycle', 'hat', 'cannon', 'piano', 'pole', 'elephant'], items = {};
for (const k of ORDER) { const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner); M(DEFS[k].geo(), inner); scene.add(g); items[k] = { k, d: DEFS[k], g, inner, pos: V(), vel: V() }; }
const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 6), new THREE.MeshStandardMaterial({ color: '#f1d28a' })); scene.add(rope);
// the repo man
const man = new THREE.Group(), body = M([P(B(0.62, 0.72, 0.38), '#ff7a1a', { p: [0, 1.18, 0] }), P(B(0.64, 0.1, 0.4), '#fff27a', { p: [0, 1.1, 0] }), P(S(0.25, 14, 10), '#c98d63', { p: [0, 1.78, 0] }), P(C(0.26, 0.27, 0.16, 14), '#27407c', { p: [0, 1.97, 0] }), P(B(0.4, 0.05, 0.3), '#27407c', { p: [0, 1.92, 0.3] }), P(B(0.3, 0.07, 0.06), '#3a2417', { p: [0, 1.7, 0.24] }), P(S(0.06, 6, 6), '#b87650', { p: [0, 1.78, 0.26] })], man); scene.add(man);
const limb = (x, y, c, h, w) => { const g = new THREE.Group(); g.position.set(x, y, 0); man.add(g); M([P(B(w, h, w), c, { p: [0, -h / 2, 0] }), P(B(w + 0.03, 0.14, w + 0.12), '#2a2230', { p: [0, -h, 0.04] })], g); return g; };
const lL = limb(-0.17, 0.85, '#27407c', 0.75, 0.22), lR = limb(0.17, 0.85, '#27407c', 0.75, 0.22), aL = limb(-0.4, 1.48, '#ff7a1a', 0.6, 0.17), aR = limb(0.4, 1.48, '#ff7a1a', 0.6, 0.17);
const ring = makeClown('grunt', 11); if (ring.p.weapon) ring.p.weapon.visible = false; ring.root.position.set(0, 0.75, -1); scene.add(ring.root);
const coneGeo = new THREE.CircleGeometry(1, 20, PI / 2 - 0.5, 1); coneGeo.rotateX(-PI / 2); coneGeo.rotateY(PI);
const ROUTES = [[[-4, 6], [4, 6], [5, 2], [-4, 3]], [[9, 2], [9, -4], [3, -8], [3, -4]], [[-9, 2], [-9.5, -4], [-3, -9.5], [-3, -4]]];
const clowns = ROUTES.map((route, i) => { const c = makeClown(['grunt', 'juggler', 'grunt'][i], [3, 20, 45][i]); scene.add(c.root); const cone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: '#ffe07a', transparent: true, opacity: 0.3, depthWrite: false })); cone.scale.setScalar(7.5); cone.position.y = 0.06; scene.add(cone); return { c, route, cone, pos: c.root.position, kick: V() }; });
const puffs = []; const puffG = new THREE.SphereGeometry(0.16, 6, 5); const puff = (p, n, cols, sp = 4) => { for (let i = 0; i < n && puffs.length < 90; i++) { const m = new THREE.Mesh(puffG, new THREE.MeshBasicMaterial({ color: pick(cols) })); m.position.copy(p); m.userData = { v: V(rnd(-1, 1), rnd(0.3, 1.5), rnd(-1, 1)).multiplyScalar(sp), l: rnd(0.4, 0.9) }; scene.add(m); puffs.push(m); } };

// ---------- state ----------
const G = { mode: 'menu', time: 180, money: 0, t: 0, manual: false, items, clowns, held: null, peanuts: 0, log: [], stats: {}, pos: V(), vel: V(), yaw: 0, pitch: 0.3, input: { x: 0, y: 0 } }; const pos = G.pos, vel = G.vel;
let toastT = 0, beat = 0, noteI = 0;
const say = (s, d = 3) => { $('toast').textContent = s; $('toast').style.opacity = 1; toastT = d; };
function reset() {
  Object.assign(G, { mode: 'play', time: 180, money: 0, t: 0, held: null, peanuts: 0, yaw: 0, pitch: 0.3, face: PI, stun: 0, hornCd: 0, air: false, fall: 0, gait: 0, stats: { bonks: 0, honks: 0, launches: 0, peanuts: 0, damage: 0 } });
  pos.set(0, 0, 17); vel.set(0, 0, 0); setFlaps(0);
  for (const k of ORDER) { const it = items[k]; it.pos.set(it.d.at[0], k === 'hat' ? 2.55 : 0, it.d.at[1]); it.vel.set(0, 0, 0); Object.assign(it, { value: it.d.base, hits: 0, done: false, load: 0, moved: false, cd: 0, calm: 0, tip: k === 'pole' ? 0 : 1, armed: 0, want: null, wt: 0, air: false }); it.g.visible = true; it.g.scale.setScalar(1); it.g.rotation.set(0, k === 'elephant' ? 0.6 : k === 'cannon' ? 0.4 : 0, 0); it.inner.rotation.set(0, 0, 0); it.inner.position.set(0, 0, 0); }
  clowns.forEach((c) => { c.pos.set(c.route[0][0], 0, c.route[0][1]); c.kick.set(0, 0, 0); Object.assign(c, { wp: 1, st: 'patrol', tm: 0, vy: 0, sp: 0, atk: 0 }); });
  $('start').classList.add('hide'); $('end').classList.add('hide'); say('Clocked in. The unicycle is right there.');
}
/** Keep a circle inside ring + entrance + car park. Returns impact speed. */
function confine(p, v, r) {
  const rr = 13.7 - r, q = Math.hypot(p.x, p.z), hw = 5.2 - r; let hit = 0;
  const inC = (x, z) => Math.hypot(x, z) <= rr, inE = Math.abs(p.x) <= hw && p.z >= 6 && p.z <= 24, inO = p.z >= 18.6 + r && p.z <= 32 - r && Math.abs(p.x) <= 14 - r;
  if (!(inC(p.x, p.z) || inE || inO)) { const cs = [[p.x / q * rr, p.z / q * rr], [clamp(p.x, -hw, hw), clamp(p.z, 6, 24)], [clamp(p.x, -14 + r, 14 - r), clamp(p.z, 18.6 + r, 32 - r)]]; let b = null, bd = 1e9; for (const c of cs) { const d = Math.hypot(c[0] - p.x, c[1] - p.z); if (d < bd) { bd = d; b = c; } } const nx = (b[0] - p.x) / (bd || 1), nz = (b[1] - p.z) / (bd || 1), vn = v.x * nx + v.z * nz; p.x = b[0]; p.z = b[1]; if (vn < 0) { hit = -vn; v.x -= nx * vn * 1.4; v.z -= nz * vn * 1.4; } }
  for (const s of solids) hit = Math.max(hit, push(p, v, r, s.x, s.z, s.r)); return hit;
}
function push(p, v, r, x, z, sr) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 0.01, m = r + sr; if (d >= m) return 0; const nx = dx / d, nz = dz / d; p.x = x + nx * m; p.z = z + nz * m; const vn = v.x * nx + v.z * nz; if (vn < 0) { v.x -= nx * vn * 1.4; v.z -= nz * vn * 1.4; return -vn; } return 0; }
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function near() { let b = null, bd = 1e9; for (const k of ORDER) { const it = items[k]; if (it.done || it === G.held) continue; const d = flat(it.pos, pos) - it.d.r; if (d < 2.6 && d < bd) { bd = d; b = it; } } return b; }
const cartNear = () => Math.hypot(pos.x - 5.5, pos.z - 10.6) < 2.6;
function drop(quiet) { const it = G.held; if (!it) return; G.held = null; if (it.d.small) { it.air = true; it.vel.copy(vel).setY(1); } if (!quiet) sfx.drop(); return it; }
function grab() {
  if (G.mode !== 'play' || G.stun > 0) return; if (G.held) return void drop();
  const it = near(); if (cartNear() && G.peanuts < 3 && (!it || it.k !== 'elephant')) { G.peanuts = 3; sfx.munch(); say('Peanuts acquired. The elephant will want to hear about this.'); return; }
  if (!it) return; G.held = it; it.air = false; sfx.grab(); const first = !it.moved; it.moved = true;
  if (it.k === 'elephant') { sfx.ele(); if (first) say(it.calm > 0 ? 'The elephant agrees to your terms.' : 'The elephant has other plans. It likes peanuts.'); }
  else if (first) say({ unicycle: 'Got it. The van is behind you.', hat: 'The ringmaster is now just a man. Everybody noticed.', cannon: 'Do not bump the cannon.', piano: 'It is a piano. It weighs what a piano weighs.', pole: 'That was holding something up.' }[it.k]);
  if (it.k === 'pole' && first) { sfx.rip(); G.fall = 0.001; for (const c of clowns) if (c.pos.x > 2 && c.pos.z < 0) startle(c, 6); }
  if (it.k === 'hat' && first && G.t > 20) clowns.forEach((c) => { if (c.st === 'patrol') { c.st = 'chase'; c.tm = 4; } });
}
function use() {
  if (G.mode !== 'play' || G.stun > 0) return; const it = G.held; if (it?.d.small) { G.held = null; it.air = true; it.thrown = true; const f = V(-Math.sin(G.yaw), 0, -Math.cos(G.yaw)); G.face = Math.atan2(f.x, f.z); it.vel.copy(f).multiplyScalar(13).setY(3); it.pos.copy(pos).setY(pos.y + 1.7); sfx.jump(); return; }
  const e = items.elephant; if (G.peanuts > 0 && !e.done && flat(e.pos, pos) < 5.5) { G.peanuts--; G.stats.peanuts++; e.calm = 15; sfx.munch(); say('The elephant is briefly on your side.'); } else if (it?.k === 'elephant') say('No peanuts. The cart is by the entrance.');
}
function startle(c, d) { c.st = 'startled'; c.tm = d; c.atk = 0; }
function honk() { if (G.mode !== 'play' || G.hornCd > 0) return; G.hornCd = 4; G.stats.honks++; sfx.horn(); let n = 0; for (const c of clowns) if (flat(c.pos, pos) < 8.5) { startle(c, 2.6); n++; } puff(V(pos.x, 1.7, pos.z), 8, ['#ffd23f', '#fff']); if (n) say(n > 1 ? `${n} clowns reconsider.` : 'One clown reconsiders.', 1.5); }
function jump() { if (G.mode === 'play' && !G.air && !(G.stun > 0)) { G.air = true; vel.y = 7; sfx.jump(); } }
function harm(it, v) { if (it.cd > 0 || v < 1.9 || G.t < 1) return; it.cd = 0.6; const l = Math.min(it.value * 0.5, it.d.base * clamp((v - 1.2) * 0.03, 0.02, 0.15)); it.value -= l; it.hits++; G.stats.damage += l; sfx.bump(); if (it.k === 'piano') sfx.piano(); if (it.k === 'elephant') sfx.ele(); puff(it.pos.clone().setY(1), 5, ['#ffd23f', '#e2b368']); say(`${it.d.name}: ${usd(-l)} in condition.`, 1.4); if (it.k === 'cannon') fire(it); }
function fire(it) {
  if (it.armed > 0) return; it.armed = 3; sfx.boom(); const a = it.g.rotation.y, f = V(Math.sin(a), 0, Math.cos(a)), mz = it.pos.clone().addScaledVector(f, 1.4).setY(1.6); puff(mz, 22, ['#fff', '#ff8a3a', '#777', '#ffd23f'], 6); it.vel.addScaledVector(f, -3);
  let c = null, bd = 5.5; for (const x of clowns) { const d = flat(x.pos, mz); if (d < bd) { bd = d; c = x; } }
  if (c) { startle(c, 4); c.vy = 11; c.kick.copy(f).multiplyScalar(8); say('The cannon has hired a clown.'); G.stats.launches++; } else if (flat(pos, it.pos) < 4.5) { if (G.held) drop(true); G.air = true; vel.set(f.x * 11, 11, f.z * 11); G.stun = 0.9; G.stats.launches++; say('You have been performed.'); }
}
function deliver(it) { if (G.held === it) G.held = null; it.done = true; it.load = 0.001; it.value = Math.round(it.value); G.money += it.value; sfx.cash(); puff(V(0, 1.6, 23.6), 16, ['#7be08a', '#ffd23f']); say(`${it.d.name} loaded. ${usd(it.value)}.`); if (ORDER.every((k) => items[k].done)) end(); }
function end() {
  if (G.mode === 'end') return; G.mode = 'end'; document.exitPointerLock?.(); const s = G.stats, fees = [['Horn use', s.honks * 5, `${s.honks} honks. Residential area.`], ['Peanuts', s.peanuts * 4, 'Bribes are not deductible.'], ['Clown contact', s.bonks * 20, `${s.bonks} bonks. You signed the form.`], ['Unplanned flight', s.launches * 35, 'Cannon travel, one way.']].filter((f) => f[1]); if (items.pole.moved) fees.push(['Tent, partial', 60, 'It was up when you got there.']);
  const got = ORDER.filter((k) => items[k].done), left = ORDER.length - got.length, tot = G.money - fees.reduce((a, f) => a + f[1], 0); G.total = tot;
  $('rec').innerHTML = `<h2>REPO RECEIPT</h2><div class="c">Whymania Productions prototype</div>` + (got.length ? got.map((k) => { const i = items[k], p = Math.round(i.value / i.d.base * 100); return `<div class="r"><span>${i.d.name}<small>${p}% condition, ${i.hits} dents. ${i.d.note}</small></span><b>${usd(i.value)}</b></div>`; }).join('') : '<div class="r"><span>Nothing<small>In very good condition.</small></span><b>$0</b></div>') + fees.map((f) => `<div class="r"><span>${f[0]}<small>${f[2]}</small></span><b>${usd(-f[1])}</b></div>`).join('') + `<div class="r tot"><span>TAKE HOME</span><span>${usd(tot)}</span></div><div class="c"><small>${left ? `${left} item${left > 1 ? 's' : ''} left behind. The circus says thanks.` : 'The circus is now a field. Good work.'}</small></div>`;
  $('end').classList.remove('hide'); tone(196, 0.9, 'sawtooth', 0.3, 98);
}

// ---------- simulation ----------
const keys = {}, stick = { x: 0, y: 0 };
function step(dt) {
  if (G.mode !== 'play') return; dt = Math.min(dt, 0.05); G.t += dt; G.time = Math.max(0, G.time - dt); if (G.time <= 0) return end();
  G.stun = Math.max(0, G.stun - dt); G.hornCd = Math.max(0, G.hornCd - dt);
  let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x + G.input.x, iy = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + stick.y + G.input.y; const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
  const h = G.held, inCloth = G.fall > 0.5 && pos.x > 2 && pos.z < 0 && Math.hypot(pos.x, pos.z) > 8 && Math.abs(angDiff(Math.atan2(pos.x, pos.z), Math.atan2(8, -7))) < 0.6; const sp = 6.4 * (h ? h.d.slow || 0.92 : 1) * (inCloth ? 0.6 : 1), sn = Math.sin(G.yaw), cs = Math.cos(G.yaw);
  const tx = (cs * ix - sn * iy) * sp, tz = (-sn * ix - cs * iy) * sp; const k = G.stun > 0 ? 0.6 : G.air ? 3 : 11; vel.x = damp(vel.x, G.stun > 0 ? 0 : tx, k, dt); vel.z = damp(vel.z, G.stun > 0 ? 0 : tz, k, dt);
  if (il > 0.1 && !(G.stun > 0)) G.face += angDiff(G.face, Math.atan2(tx, tz)) * (1 - Math.exp(-12 * dt));
  if (G.air) { vel.y -= 19 * dt; pos.y += vel.y * dt; if (pos.y <= 0) { pos.y = 0; vel.y = 0; G.air = false; } }
  pos.x += vel.x * dt; pos.z += vel.z * dt; confine(pos, vel, 0.4);
  for (const key of ORDER) { const it = items[key]; if (it !== h && !it.done && !it.d.small) push(pos, vel, 0.35, it.pos.x, it.pos.z, it.d.r * 0.85); }
  for (const key of ORDER) stepItem(items[key], dt);
  if (G.fall > 0 && G.fall < 1) { G.fall = Math.min(1, G.fall + dt * 0.9); setFlaps(G.fall ** 2); }
  clowns.forEach((c, i) => stepClown(c, i, dt));
  ring.root.rotation.y = Math.sin(G.t * 0.5) * 0.8; poseClown(ring, items.hat.moved ? { t: G.t, stun: true } : { mode: 'dance', t: G.t * 0.5 }, dt);
  beat -= dt; if (beat <= 0) { beat = 0.24; const m = [0, 7, 4, 7, 5, 9, 7, 4, 0, 7, 4, 7, 2, 5, 11, 7][noteI % 16]; tone(noteI % 2 ? 262 * 2 ** (m / 12) : 131 * 2 ** ([0, 5, 0, 7][(noteI >> 2) % 4] / 12), 0.13, 'triangle', 0.09); noteI++; }
}
function stepItem(it, dt) {
  if (it.done) { if (it.load < 1) { it.load = Math.min(1, it.load + dt * 1.4); it.pos.lerp(V((ORDER.indexOf(it.k) % 3 - 1) * 1.0, 0.75, 26.6 + (ORDER.indexOf(it.k) > 2 ? 0.9 : -0.3)), it.load * 0.3); it.g.scale.setScalar(lerp(1, it.d.small ? 0.8 : 0.3, it.load)); it.inner.position.y = it.k === 'pole' ? 0 : 0; } it.g.position.copy(it.pos); return; }
  it.cd = Math.max(0, it.cd - dt); it.armed = Math.max(0, it.armed - dt); it.calm = Math.max(0, it.calm - dt); const h = G.held === it;
  if (it.d.small) {
    if (h) { it.pos.copy(pos); it.pos.y += it.k === 'hat' ? 2.02 : 1.95; it.g.rotation.y = G.face; }
    else if (it.air) { it.vel.y -= 16 * dt; it.pos.addScaledVector(it.vel, dt); if (confine(it.pos, it.vel, 0.35) > 2) harm(it, 3); it.g.rotation.y += dt * 9; for (const c of clowns) if (it.thrown && it.pos.y < 2.3 && flat(c.pos, it.pos) < 0.9) { startle(c, 5); c.kick.copy(it.vel).setY(0).multiplyScalar(0.4); it.vel.multiplyScalar(-0.2); it.thrown = false; sfx.bonk(); say('Direct hit. The clown is thinking about it.'); } if (it.pos.y <= 0) { it.pos.y = 0; it.vel.y *= -0.3; it.vel.x *= 0.6; it.vel.z *= 0.6; if (Math.abs(it.vel.y) < 1) { it.air = false; it.thrown = false; } } }
  } else {
    if (h) {
      let dx = pos.x - it.pos.x, dz = pos.z - it.pos.z, d = Math.hypot(dx, dz) || 0.01; dx /= d; dz /= d; const e = Math.max(0, d - it.d.rope), stub = it.k === 'elephant' && it.calm <= 0;
      if (stub) { it.wt -= dt; if (it.wt <= 0 || !it.want) { it.wt = rnd(1.6, 3); const a = rnd(PI * 2); it.want = V(Math.sin(a), 0, Math.cos(a)); if (Math.random() < 0.5) sfx.ele(); } it.vel.addScaledVector(it.want, 11 * dt); }
      it.vel.x += dx * e * (stub ? 2.2 : it.d.pull) * dt; it.vel.z += dz * e * (stub ? 2.2 : it.d.pull) * dt; const mx = it.d.rope + 1.3; if (d > mx) { if (stub) { pos.x -= dx * (d - mx); pos.z -= dz * (d - mx); confine(pos, vel, 0.4); } else { it.pos.x += dx * (d - mx); it.pos.z += dz * (d - mx); } }
      if (d < it.d.r + 0.4) { it.pos.x -= dx * (it.d.r + 0.4 - d); it.pos.z -= dz * (it.d.r + 0.4 - d); }
      const face = stub ? Math.atan2(it.vel.x, it.vel.z) : Math.atan2(dx, dz); it.g.rotation.y += angDiff(it.g.rotation.y, face) * (1 - Math.exp(-5 * dt));
    }
    it.vel.y = 0; it.vel.multiplyScalar(Math.exp(-(h ? 2.1 : 4) * dt)); it.pos.addScaledVector(it.vel, dt);
    if (it.moved) { let v = confine(it.pos, it.vel, it.d.r); for (const k of ORDER) { const o = items[k]; if (o !== it && !o.done && !o.d.small) { const w = push(it.pos, it.vel, it.d.r, o.pos.x, o.pos.z, o.d.r); if (w > 1.9) { harm(o, w); if (o.k === 'cannon') fire(o); } v = Math.max(v, w); } } harm(it, v); for (const c of clowns) if (c.st !== 'startled' && it.vel.length() > 3 && flat(c.pos, it.pos) < it.d.r + 0.4) { startle(c, 3.5); c.kick.copy(it.vel); sfx.bonk(); say(`Clown, meet ${it.d.name.toLowerCase()}.`); } }
    if (it.k === 'pole') { it.tip = it.moved ? Math.min(1, it.tip + dt * 1.6) : 0; it.inner.rotation.x = it.tip * PI / 2; it.inner.position.y = lerp(4.5, 0.35, it.tip); it.inner.scale.y = lerp(1, 0.75, it.tip); }
    if (it.k === 'elephant') { const m = it.vel.length(); it.inner.rotation.z = Math.sin(G.t * (m > 0.5 ? 9 : 1.6)) * (m > 0.5 ? 0.06 : 0.025); it.inner.position.y = m > 0.5 ? Math.abs(Math.sin(G.t * 9)) * 0.1 : 0; }
  }
  it.g.position.copy(it.pos); if (it.moved && Math.hypot(it.pos.x, it.pos.z - 22.6) < 2.7 + (it.k === 'pole' ? 2.6 : it.d.r * 0.6)) deliver(it);
}
function stepClown(c, i, dt) {
  const p = c.pos; c.tm -= dt; let tx = p.x, tz = p.z, sp = 0; const d = flat(p, pos), ry = c.c.root.rotation.y, inside = pos.z < 17.5, ang = Math.abs(angDiff(ry, Math.atan2(pos.x - p.x, pos.z - p.z)));
  if (c.st === 'patrol') { const w = c.route[c.wp]; tx = w[0]; tz = w[1]; sp = 1.7; if (Math.hypot(tx - p.x, tz - p.z) < 0.6) c.wp = (c.wp + 1) % c.route.length; if (c.tm <= 0 && G.t > 20 && inside && d < 7.5 && ang < 0.52 && !(G.stun > 0)) { c.st = 'chase'; c.tm = 7; sfx.spot(); say('A clown has seen you. Q for horn.', 1.8); } }
  else if (c.st === 'chase') { tx = pos.x; tz = pos.z; sp = 4.5; if (d < 7.5 && ang < 0.6) c.tm = Math.max(c.tm, 3); if (!inside || c.tm <= 0) { c.st = 'patrol'; c.tm = 1.5; if (!inside) say('Clowns do not do outdoors.', 1.6); } else if (d < 1.35 && pos.y < 1.2) { c.atk = 0.4; G.stats.bonks++; sfx.bonk(); const it = drop(true); const n = V(pos.x - p.x, 0, pos.z - p.z).normalize(); vel.set(n.x * 8, 4, n.z * 8); G.air = true; G.stun = 0.7; if (it) { it.vel.copy(n).multiplyScalar(-5).setY(it.d.small ? 5 : 0); it.pos.y = it.d.small ? 2 : 0; } say(it ? `Bonked. You dropped the ${it.d.name.toLowerCase()}.` : 'Bonked. No reason given.'); c.st = 'gloat'; c.tm = 3; } }
  else if (c.tm <= 0) { c.st = 'patrol'; c.tm = 1; }
  if (c.atk > 0) { c.atk += dt * 1.6; if (c.atk >= 1) c.atk = 0; }
  if (sp) { const a = Math.atan2(tx - p.x, tz - p.z); c.c.root.rotation.y += angDiff(ry, a) * (1 - Math.exp(-(c.st === 'chase' ? 7 : 3) * dt)); p.x += Math.sin(c.c.root.rotation.y) * sp * dt; p.z += Math.cos(c.c.root.rotation.y) * sp * dt; }
  p.addScaledVector(c.kick, dt); c.kick.multiplyScalar(Math.exp(-(p.y > 0 ? 0.5 : 4) * dt)); if (c.vy || p.y > 0) { c.vy -= 16 * dt; p.y += c.vy * dt; if (p.y <= 0) { p.y = 0; c.vy = 0; } }
  confine(p, c.kick, 0.45); poseClown(c.c, c.st === 'gloat' && !c.atk ? { mode: 'dance', t: G.t } : { t: G.t, speed: sp, atk: c.atk, stun: c.st === 'startled' }, dt);
  c.cone.position.set(p.x, 0.06, p.z); c.cone.rotation.y = c.c.root.rotation.y; c.cone.visible = c.st === 'patrol' || c.st === 'chase'; c.cone.material.color.set(c.st === 'chase' ? '#ff3b52' : '#ffe07a'); c.cone.material.opacity = c.st === 'chase' ? 0.45 : G.t < 20 ? 0.12 : 0.3;
}

// ---------- view ----------
const cp = V(), look = V(), up = V(0, 1, 0); let snap = true, last = 0;
function objective() {
  const h = G.held, E = touch ? 'GRAB' : 'E', F = touch ? 'THROW' : 'F', e = items.elephant;
  if (h?.k === 'elephant' && e.calm <= 0) return G.peanuts ? [`Press ${touch ? 'FEED' : 'F'} to give it a peanut`, null] : ['Out of peanuts. Let go and visit the red cart by the entrance', { x: 5.5, y: 3.4, z: 10.6 }];
  if (h) return [`Take the ${h.d.name.toLowerCase()} to the van, green circle outside`, { x: 0, y: 2.6, z: 22.6 }];
  if (!items.unicycle.done && !items.unicycle.moved) return [`Walk to the unicycle and press ${E}`, { x: items.unicycle.pos.x, y: 2.8, z: items.unicycle.pos.z }];
  const left = ORDER.filter((k) => !items[k].done).map((k) => items[k]); if (!left.length) return ['Done', null]; const it = left[0];
  if (it.k === 'elephant' && !G.peanuts && e.calm <= 0) return [`Get peanuts from the red cart, press ${E}`, { x: 5.5, y: 3.4, z: 10.6 }];
  return [`Next: ${it.d.name.toLowerCase()}, ${usd(it.value)}. Avoid the clowns' yellow cones`, { x: it.pos.x, y: (it.k === 'hat' && !it.moved ? 4 : it.k === 'elephant' ? 4.2 : it.k === 'pole' ? 2.8 : 2.9), z: it.pos.z }];
}
let hudS = ''; function view(dt) {
  const t = performance.now() / 1000; if (G.mode === 'menu') { const a = Math.sin(t * 0.15) * 0.5; cam.position.set(Math.sin(a) * 11, 4.2, 15); cam.lookAt(0, 2.2, -2); clowns.forEach((c) => poseClown(c.c, { mode: 'dance', t }, dt)); poseClown(ring, { mode: 'dance', t }, dt); }
  else {
    man.position.copy(pos); man.rotation.y = G.face; man.rotation.x = G.stun > 0 ? -0.6 : 0; const s = Math.hypot(vel.x, vel.z); G.gait += dt * s * 2; const w = Math.sin(G.gait) * clamp(s / 4) * 0.8; lL.rotation.x = w; lR.rotation.x = -w; const h = G.held; if (h?.d.small && h.k !== 'hat') { aL.rotation.x = aR.rotation.x = -2.9; } else if (h && !h.d.small) { aL.rotation.x = aR.rotation.x = 0.9; } else { aL.rotation.x = -w; aR.rotation.x = w; } body.position.y = Math.abs(w) * 0.05;
    let D = h && !h.d.small ? 8.2 : 6.4; const cy = Math.cos(G.pitch), fx = Math.sin(G.yaw) * cy, fz = Math.cos(G.yaw) * cy; const ok = (x, z) => { const q = Math.hypot(x, z); return pos.z < 18.3 ? q < 17.6 || Math.abs(x) < 5.4 && z > 0 : q > 18.9 || Math.abs(x) < 5.4 && z > 0; }; while (D > 1.6 && !ok(pos.x + fx * D, pos.z + fz * D)) D -= 0.3;
    look.set(pos.x, pos.y * 0.7 + 1.8, pos.z); cp.set(look.x + fx * D, Math.max(0.5, look.y + Math.sin(G.pitch) * D), look.z + fz * D); if (snap) { cam.position.copy(cp); snap = false; } else cam.position.lerp(cp, 1 - Math.exp(-14 * dt)); cam.lookAt(look);
  }
  const hh = G.held && !G.held.d.small ? G.held : null; rope.visible = !!hh; if (hh) { const a = V(pos.x, pos.y + 1, pos.z), b = V(hh.pos.x, hh.k === 'pole' ? 0.4 : 1.1, hh.pos.z); if (hh.k === 'pole') b.lerp(a.clone().setY(0.4), 0.55); rope.position.copy(a).add(b).multiplyScalar(0.5); const dv = b.sub(a), l = dv.length(); rope.scale.y = l; rope.quaternion.setFromUnitVectors(up, dv.multiplyScalar(1 / l)); }
  for (let i = puffs.length; i--;) { const m = puffs[i], u = m.userData; u.l -= dt; u.v.y -= 9 * dt; m.position.addScaledVector(u.v, dt); m.scale.setScalar(Math.max(0.01, u.l * 1.6)); if (u.l <= 0) { scene.remove(m); m.material.dispose(); puffs.splice(i, 1); } }
  seat.forEach((s, i) => { dm.position.set(s[0], s[1] + Math.max(0, Math.sin(t * 4 + s[4])) * 0.12, s[2]); dm.rotation.y = s[3]; dm.updateMatrix(); crowd.setMatrixAt(i, dm.matrix); }); crowd.instanceMatrix.needsUpdate = true;
  pad.material.opacity = 0.65 + Math.sin(t * 4) * 0.3; if (toastT > 0 && (toastT -= dt) <= 0) $('toast').style.opacity = 0;
  $('hud').style.visibility = G.mode === 'play' ? 'visible' : 'hidden';
  if (G.mode === 'play') {
    const [o, tg] = objective(); arrow.visible = !!tg; if (tg) { arrow.position.set(tg.x, tg.y + Math.sin(t * 5) * 0.18, tg.z); arrow.rotation.y = t * 2; }
    const n = near(), E = touch ? 'GRAB' : 'E'; let pr = ''; if (!G.held) pr = cartNear() && G.peanuts < 3 && n?.k !== 'elephant' ? `${E}: take peanuts` : n ? `${E}: ${n.d.name}, ${usd(n.value)}` : '';
    const tm = Math.ceil(G.time), ls = ORDER.map((k) => `<div class="${items[k].done ? 'done' : ''}">${items[k].d.name} ${usd(items[k].value)}</div>`).join('') + (G.peanuts ? `<div>Peanuts: ${G.peanuts}</div>` : ''), sig = o + pr + tm + ls + G.money + (G.held?.k || '') + (G.hornCd > 0);
    if (sig !== hudS) { hudS = sig; $('obj').textContent = o; $('prompt').textContent = pr; $('prompt').style.display = pr ? 'block' : 'none'; $('money').textContent = usd(G.money); $('clock').textContent = `${tm / 60 | 0}:${String(tm % 60).padStart(2, '0')}`; $('clock').className = 'big' + (tm < 31 ? ' low' : ''); $('list').innerHTML = ls; $('bE').textContent = G.held ? 'DROP' : 'GRAB'; $('bF').textContent = G.held?.k === 'elephant' ? 'FEED' : 'THROW'; $('bQ').style.opacity = G.hornCd > 0 ? 0.4 : 1; }
  } else arrow.visible = false;
  R.render(scene, cam);
}
function frame(t) { requestAnimationFrame(frame); const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t; if (!G.manual) for (let r = dt; r > 0.0001; r -= 1 / 60) step(Math.min(r, 1 / 60)); view(dt); }

// ---------- input ----------
let touch = matchMedia('(pointer:coarse)').matches; const setT = () => { touch = true; document.body.classList.add('t'); }; if (touch) setT();
const begin = () => { boot(); snap = true; reset(); if (!touch) try { $('c').requestPointerLock?.()?.catch?.(() => {}); } catch {} };
$('go').onclick = begin; $('again').onclick = begin;
addEventListener('keydown', (e) => { if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; if (e.code === 'KeyE') grab(); if (e.code === 'KeyQ') honk(); if (e.code === 'KeyF') use(); if (e.code === 'Space') jump(); });
addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const turn = (x, y, s) => { G.yaw -= x * s; G.pitch = clamp(G.pitch + y * s, -0.15, 1.1); };
let drag = false; $('c').addEventListener('mousedown', () => { if (G.mode !== 'play' || touch) return; if (document.pointerLockElement) use(); else { drag = true; try { $('c').requestPointerLock?.()?.catch?.(() => {}); } catch {} } });
addEventListener('mouseup', () => { drag = false; }); addEventListener('mousemove', (e) => { if (G.mode === 'play' && (document.pointerLockElement || drag)) turn(e.movementX, e.movementY, 0.0026); });
let sid = null, lid = null, lx = 0, ly = 0, sx = 0, sy = 0;
$('c').addEventListener('touchstart', (e) => { setT(); e.preventDefault(); for (const q of e.changedTouches) { if (q.clientX < innerWidth * 0.45 && sid === null) { sid = q.identifier; const b = $('stick').getBoundingClientRect(); sx = b.left + 56; sy = b.top + 56; if (Math.hypot(q.clientX - sx, q.clientY - sy) > 80) { sx = q.clientX; sy = q.clientY; } } else if (lid === null) { lid = q.identifier; lx = q.clientX; ly = q.clientY; } } }, { passive: false });
$('c').addEventListener('touchmove', (e) => { e.preventDefault(); for (const q of e.changedTouches) { if (q.identifier === sid) { let x = (q.clientX - sx) / 48, y = (q.clientY - sy) / 48; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = -y; $('nub').style.transform = `translate(${x * 34}px,${y * 34}px)`; } else if (q.identifier === lid) { turn(q.clientX - lx, q.clientY - ly, 0.0065); lx = q.clientX; ly = q.clientY; } } }, { passive: false });
const tend = (e) => { for (const q of e.changedTouches) { if (q.identifier === sid) { sid = null; stick.x = stick.y = 0; $('nub').style.transform = ''; } if (q.identifier === lid) lid = null; } }; addEventListener('touchend', tend); addEventListener('touchcancel', tend);
for (const [b, f] of [['bE', grab], ['bJ', jump], ['bQ', honk], ['bF', use]]) $(b).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); f(); });

reset(); G.mode = 'menu'; $('start').classList.remove('hide'); $('toast').style.opacity = 0; ORDER.forEach((k) => stepItem(items[k], 0.001));
window.__BTR = Object.assign(G, { step, start: begin, grab, use, honk, jump, end, fire, harm }); requestAnimationFrame(frame);
