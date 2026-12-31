/** Realistic look: procedural surface detail for every material, sculpted clown bodies, and gore parts. */
import * as THREE from 'three';
import { P, merge, S, C, B, K, Cap, T, clamp, lerp, rnd } from './util.js';

export const LOOK = { real: true, detail: 1 };
const uReal = { value: 1 };
// Suspend procedural surface noise at very low framerates. This does not
// change the selected art style or how much geometry gets built.
export function surfaceDetail(reduced) {
  uReal.value = !reduced && LOOK.real && LOOK.detail > 0.5 ? 1 : 0;
}
export function setLook(real, quality) { LOOK.real = real; LOOK.detail = quality === 'low' ? 0.5 : quality === 'med' ? 0.75 : 1; uReal.value = real && quality !== 'low' ? 1 : 0; }

// surface ids carried per vertex: 0 cloth, 1 painted skin, 2 metal, 3 leather, 4 hair, 5 wet (eyes, teeth)
const NOISE = `
uniform float uReal,uBlood;varying vec3 vOP;varying float vMt;
float rH(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(rH(i),rH(i+vec3(1,0,0)),f.x),mix(rH(i+vec3(0,1,0)),rH(i+vec3(1,1,0)),f.x),f.y),mix(mix(rH(i+vec3(0,0,1)),rH(i+vec3(1,0,1)),f.x),mix(rH(i+vec3(0,1,1)),rH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float rHt(vec3 p){
#ifdef WORLD_DETAIL
 return rN(p*7.)*.006+rN(p*46.)*.0011;
#else
 if(vMt<.5)return rN(p*vec3(13.,8.,13.))*.011+(sin(p.x*900.)*sin(p.y*900.)+sin(p.z*900.)*sin(p.y*900.))*.00022;
 if(vMt<1.5){float c=abs(rN(p*17.)-.5);return smoothstep(0.,.05,c)*.0016+rN(p*150.)*.0007;}
 if(vMt<2.5)return rN(p*vec3(300.,300.,9.))*.00016;
 if(vMt<3.5)return rN(p*110.)*.0007+rN(p*14.)*.004;
 if(vMt<4.5)return rN(p*vec3(210.,26.,210.))*.004;
 return 0.;
#endif
}
vec3 rBump(vec3 n,float fd){vec3 sp=-vViewPosition,sx=dFdx(sp),sy=dFdy(sp),px=dFdx(vOP),py=dFdy(vOP);float h=rHt(vOP);
 float fade=clamp(1.-length(px+py)*16.,0.,1.);vec2 d=vec2(rHt(vOP+px)-h,rHt(vOP+py)-h)*fade*uReal;vec3 a=cross(sy,n),b=cross(n,sx);float det=dot(sx,a)*fd;vec3 g=sign(det)*(d.x*a+d.y*b);return normalize(abs(det)*n-g);}
`;
/** Add weathering and micro surface to a standard material. Keeps any hook already on it. */
export function realize(m, { world = false } = {}) {
  if (!m.isMeshStandardMaterial || m.userData.real || (world && m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile)) return m; // surfaces with their own shader already have detail
  m.userData.real = true; const prev = m.onBeforeCompile, blood = (m.userData.blood = { value: 0 }), key = m.customProgramCacheKey?.bind(m), pk = prev && prev !== THREE.Material.prototype.onBeforeCompile ? prev.toString() : '';
  m.onBeforeCompile = (s, r) => {
    if (pk) prev.call(m, s, r); s.uniforms.uReal = uReal; s.uniforms.uBlood = blood;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vOP;varying float vMt;${world ? '' : '\nattribute float mt;'}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${world ? `mat3 rs=mat3(modelMatrix);vec3 sc=vec3(length(rs[0]),length(rs[1]),length(rs[2]));\n#ifdef USE_INSTANCING\nsc*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n#endif\nvOP=position*sc;vMt=9.;` : 'vOP=position;vMt=mt;'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${world ? '#define WORLD_DETAIL\n' : ''}${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat rG=rN(vOP*${world ? '1.7' : '5.'})*.65+rN(vOP*${world ? '9.' : '31.'})*.35;diffuseColor.rgb*=mix(1.,${world ? 'mix(.80,1.08,smoothstep(.2,.75,rG))' : 'mix(.74,1.12,smoothstep(.2,.66,rG))'},uReal);
float rB=0.;if(uBlood>0.){float q=rN(vOP*vec3(11.,6.,11.)+3.)*.7+rN(vOP*38.)*.3;rB=smoothstep(1.-uBlood*.75,1.04-uBlood*.75,q+.12);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.004,.006),rB);}`)
      .replace('#include <emissivemap_fragment>', world ? '#include <emissivemap_fragment>' : `#include <emissivemap_fragment>\nif(uReal>.5){float rRim=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.5);totalEmissiveRadiance+=diffuseColor.rgb*rRim*.36*uReal;}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nif(uReal>.5){${world ? 'roughnessFactor=clamp(roughnessFactor+(rG-.5)*.3,.05,1.);' : 'roughnessFactor=vMt<.5?.92:vMt<1.5?mix(.38,.62,rG):vMt<2.5?mix(.2,.42,rG):vMt<3.5?mix(.3,.6,rG):vMt<4.5?.6:.09;'}}roughnessFactor=mix(roughnessFactor,.12,rB);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${world ? '' : 'if(uReal>.5)metalnessFactor=(vMt>1.5&&vMt<2.5)?.92*(1.-rB):0.;'}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(uReal>.5)normal=rBump(normal,faceDirection);');
  };
  m.customProgramCacheKey = () => 'real' + (world ? 'W' : 'B') + pk + (key && !pk ? '' : ''); m.needsUpdate = true; return m;
}
export function realizeTree(root) { if (!LOOK.real || LOOK.detail <= 0.5) return; root.traverse((o) => { if (!o.isMesh) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m.isMeshStandardMaterial && !m.normalMap && !m.transparent) realize(m, { world: true }); }); }

// ---------- sculpting ----------
const V = new THREE.Vector3(), COL = new THREE.Color(), n3 = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
const smooth = (x, y, z) => { const f = Math.floor, X = f(x), Y = f(y), Z = f(z), u = x - X, v = y - Y, w = z - Z, L = lerp, h = n3; return L(L(L(h(X, Y, Z), h(X + 1, Y, Z), u), L(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v), L(L(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), L(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v), w); };
/** Displace then paint a geometry. `shape(v)` edits position, `paint(p, d)` returns a colour. */
function sculpt(geo, shape, paint, mt, p = [0, 0, 0]) {
  const a = geo.attributes.position, d0 = a.array.slice(), c = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) { V.fromBufferAttribute(a, i); shape(V); a.setXYZ(i, V.x + p[0], V.y + p[1], V.z + p[2]); }
  geo.computeVertexNormals(); for (let i = 0; i < a.count; i++) { COL.set(paint(d0[i * 3], d0[i * 3 + 1], d0[i * 3 + 2])); c[i * 3] = COL.r; c[i * 3 + 1] = COL.g; c[i * 3 + 2] = COL.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.setAttribute('mt', new THREE.BufferAttribute(new Float32Array(a.count).fill(mt), 1)); geo.deleteAttribute('uv'); return geo.index ? geo.toNonIndexed() : geo;
}
const dirty = (hex, k = 0.95, g = 0.2) => { const c = new THREE.Color(hex), l = (c.r + c.g + c.b) / 3; return '#' + c.setRGB(lerp(c.r, l, g) * k, lerp(c.g, l, g) * k, lerp(c.b, l, g) * k).getHexString(); };
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t));

const BUMPS = [[0.36, 0.34, 0.87, 0.2, 0.02], [0, 0.3, 0.95, 0.16, 0.008], [0.37, 0.1, 0.92, 0.17, -0.036], [0.64, -0.1, 0.76, 0.2, 0.021], [0.62, -0.52, 0.58, 0.2, -0.02], [0, 0.04, 1, 0.1, 0.022], [0, -0.86, 0.5, 0.2, 0.034], [0.62, -0.72, 0.3, 0.26, 0.012], [0.97, 0.02, -0.1, 0.12, 0.018]];
const mouthY = (x) => -0.43 + 0.62 * x * x, mouthH = (x) => 0.135 * Math.sqrt(Math.max(0, 1 - (x / 0.56) ** 2));
function headShape(x, y, z, out) {
  const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; let r = 0; const ax = Math.abs(x);
  for (const [bx, by, bz, w, a] of BUMPS) { const d = (ax - bx) ** 2 + (y - by) ** 2 + (z - bz) ** 2; r += a * Math.exp(-d / (w * w)); }
  if (z > 0) { const dy = Math.abs(y - mouthY(x)), h = mouthH(x); if (h > 0) r -= 0.055 * (1 - smoothstep(h * 0.55, h + 0.02, dy)); r += 0.012 * Math.exp(-(((dy - h - 0.045) / 0.035) ** 2)) * (ax < 0.6 ? 1 : 0); if (y > 0.36) r += Math.sin(y * 62 + ax * 5) * 0.0028 * smoothstep(0.36, 0.5, y) * z; r -= 0.012 * Math.exp(-(((ax - 0.36 - (0.1 - y) * 0.42) / 0.035) ** 2)) * smoothstep(-0.5, -0.1, y) * (y < 0.05 ? 1 : 0); }
  return out.set(x * (0.207 + r), y * (0.262 + r), z * (0.232 + r));
}
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function realHead(pal, hat) {
  const q = LOOK.detail, L = [], hv = new THREE.Vector3(), Z = pal.undead, skin = Z ? '#4d5338' : pal.mime ? '#c9a48f' : '#a8745c', paintC = Z ? '#8d9279' : pal.mime ? '#d9d8d4' : '#cfc7b8', star = pal.mime ? '#0c0c10' : dirty(pal.a, 0.55), red = Z ? '#2e0708' : pal.mime ? '#16080a' : '#8d0a12';
  L.push(sculpt(new THREE.SphereGeometry(1, Math.round(84 * q), Math.round(64 * q)), (v) => headShape(v.x, v.y, v.z, v), (x, y, z) => {
    const ax = Math.abs(x), n = smooth(x * 9 + 5, y * 9, z * 9) * 0.6 + smooth(x * 26, y * 26 + 3, z * 26) * 0.4; let c = mix(skin, paintC, smoothstep(Z ? 0.5 : 0.3, Z ? 0.56 : 0.42, n + (z > -0.1 ? 0.22 : -0.2)));
    if (z > 0) {
      const ex = (ax - 0.37) / 0.17, ey = (y - 0.12) / 0.2, e = Math.hypot(ex, ey) + (n - 0.5) * 0.35, lash = Math.exp(-((ex / 0.32) ** 2)) * smoothstep(0.75, 0.05, Math.abs(y - 0.08)); c = mix(c, star, smoothstep(0.34, 0.6, lash)); c = mix(c, '#070406', smoothstep(1.02, 0.72, e));
      const dy = Math.abs(y - mouthY(x)), h = mouthH(x), gx = clamp((ax - 0.2) / 0.55), grin = 0.075 * (1 - gx * 0.75) + h; if (ax < 0.78) c = mix(c, red, smoothstep(grin + 0.035, grin - 0.005, dy + (n - 0.5) * 0.05)); if (h > 0) c = mix(c, '#120203', smoothstep(h * 0.9, h * 0.6, dy)); if (y < mouthY(x) - 0.12 && ax < 0.4) c = mix(c, red, smoothstep(0.62, 0.8, smooth(x * 34, y * 3, 2)) * 0.8);
    }
    return c;
  }, 1));
  // eyes: bloodshot, wet, looking at you
  for (const s of [-1, 1]) { L.push(P(S(0.046, 18, 14), '#cdbf98', { p: [s * 0.079, 0.032, 0.158], m: 5 }), P(S(0.047, 14, 10), '#9d3b33', { p: [s * 0.0815, 0.0315, 0.1565], m: 5 }), P(S(0.0225, 14, 10), dirty(pal.eye, 0.55, 0.1), { p: [s * 0.0775, 0.032, 0.1845], s: [1, 1, 0.9], m: 5 }), P(S(0.0105, 10, 8), '#020102', { p: [s * 0.0765, 0.032, 0.1995], s: [0.8, 1.35, 0.8], m: 5 })); L.push(P(new THREE.SphereGeometry(0.05, 18, 8, 0, 6.283, 0, 1.12), '#1b0d0f', { p: [s * 0.079, 0.032, 0.157], r: [0.62, 0, s * -0.32], m: 1 })); }
  // teeth: long, uneven, never flossed
  for (const up of [1, -1]) for (let i = -5; i <= 5; i++) { const x = i * 0.078 + (up < 0 ? 0.035 : 0); if (Math.abs(x) > 0.45) continue; headShape(x, mouthY(x) + up * mouthH(x) * 0.62, Math.sqrt(Math.max(0.1, 1 - x * x - 0.18)), hv); const k = n3(i, up, 7), len = 0.026 + k * 0.022; L.push(P(k > 0.45 ? K(0.0125, len * 1.9, 7) : Cap(0.0095, len, 6), k > 0.7 ? '#8f7433' : k > 0.3 ? '#c0aa6c' : '#d6c795', { p: [hv.x * 0.98, hv.y - up * len * 0.35, hv.z + 0.006], r: [up > 0 ? Math.PI - 0.1 : 0.1, 0, (k - 0.5) * 0.25], m: 5 })); }
  L.push(P(S(0.05, 14, 10), '#5e1218', { p: [0, -0.142, 0.142], s: [1.2, 0.35, 1.1], m: 5 }), P(Cap(0.075, 0.12, 14), skin, { p: [0, -0.27, -0.03], m: 1 }));
  for (const s of [-1, 1]) L.push(P(T(0.032, 0.013, 7, 14), skin, { p: [s * 0.212, -0.005, -0.01], r: [0, s * 1.2, 0], s: [0.8, 1.35, 1], m: 1 }));
  if (!pal.mime) L.push(sculpt(S(0.057, 22, 16), (v) => v.multiplyScalar(1 + smooth(v.x * 60 + 9, v.y * 60, v.z * 60) * 0.07), () => '#7c0a12', 3, [0, -0.012, 0.268]));
  if (!pal.mime) { const hc = dirty(pal.hair, 0.55, 0.15), n = Math.round(150 * q); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, a = n3(i, 1, 2) * 2.5 - 0.75, y = n3(i, 3, 4) * 0.95 - 0.28, r = Math.sqrt(Math.max(0, 1 - y * y)), x = s * r * Math.cos(a * 0.62), z = -r * Math.sin(a * 0.62) * 0.95 + 0.05, len = 0.1 + n3(i, 5, 6) * 0.13; const d = new THREE.Vector3(x * 1.4 + (n3(i, 8, 1) - 0.5) * 0.9, 0.25 + n3(i, 9, 1) * 0.8 - 0.35, z + (n3(i, 7, 1) - 0.5) * 0.9).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); L.push(P(K(0.02, len, 4), n3(i, 2, 2) > 0.5 ? hc : dirty(pal.hair, 0.38, 0.2), { p: [x * 0.205 + d.x * len * 0.42, y * 0.245 + 0.02 + d.y * len * 0.42, z * 0.22 + d.z * len * 0.42], r: [e.x, e.y, e.z], m: 4 })); } }
  const a = dirty(pal.a), b = dirty(pal.b);
  if (hat === 0) L.push(sculpt(new THREE.ConeGeometry(0.145, 0.42, 28, 10, true), (v) => { v.x += (v.y + 0.21) ** 2 * 0.35; v.x += Math.sin(v.y * 40) * 0.004; }, (x, y, z) => (Math.sin(Math.atan2(z, x) * 4 + y * 18) > 0 ? a : b), 0, [0, 0.42, -0.02]), P(S(0.045, 10, 8), b, { p: [0.05, 0.63, -0.02], m: 4 }));
  if (hat === 1 || hat === 3) L.push(P(S(0.175, 24, 14), '#1d1a1c', { p: [0, 0.225, -0.02], s: [1, 0.85, 1.08] }), P(C(0.262, 0.27, 0.014, 32), '#1d1a1c', { p: [0, 0.2, -0.02] }), P(T(0.174, 0.016, 6, 28), a, { p: [0, 0.225, -0.02], r: [Math.PI / 2, 0, 0], s: [1, 1.08, 1] }));
  if (hat === 2) L.push(P(C(0.185, 0.165, 0.33, 28), pal.boss ? '#0d0c10' : '#201a1e', { p: [0, 0.39, -0.02], m: 0 }), P(C(0.31, 0.31, 0.018, 34), pal.boss ? '#0d0c10' : '#201a1e', { p: [0, 0.23, -0.02] }), P(C(0.172, 0.168, 0.06, 28), a, { p: [0, 0.27, -0.02] }));
  if (hat === 4) L.push(P(S(0.2, 22, 12), '#0f0f13', { p: [0.03, 0.2, -0.03], s: [1.18, 0.42, 1.12], r: [0, 0, -0.18] }));
  return merge(L);
}
const stripe = (A, B, n, dark) => (x, y, z) => (Math.floor(((Math.atan2(z, x) + Math.PI) / 6.2832) * n) % 2 ? A : B);
const folds = (k, f) => (v) => { const r = Math.hypot(v.x, v.z) || 1, a = Math.atan2(v.z, v.x), n = smooth(v.x * 11 + 4, v.y * 9 + 7, v.z * 11 + 2), w = Math.sin(v.y * f * 0.8 + Math.sin(a * 2 + v.y * 6) * 2.2 + n * 7), g = 1 + (Math.sign(w) * Math.abs(w) ** 1.6 * k * 0.42 * n * 1.6 + (n - 0.5) * k * 2.2) / r; v.x *= g; v.z *= g; };
const capG = (r, h, n = 24, m = 14) => new THREE.CapsuleGeometry(r, h, 6, Math.round(n * LOOK.detail), Math.round(m * LOOK.detail));
export function realTorso(pal, fat) {
  const a = pal.mime ? '#17171b' : dirty(pal.a), b = pal.mime ? '#c9c8c2' : dirty(pal.b), L = [], F = folds(0.008, 46);
  L.push(sculpt(capG(0.2, 0.36, 48, 26), (v) => { F(v); const sh = smoothstep(0.05, 0.28, v.y); v.x *= (1.08 + sh * 0.32) * fat; v.z *= (0.88 + (v.y < 0 ? 0.1 : 0)) * fat; }, pal.mime ? (x, y) => (Math.sin(y * 62) > 0 ? a : b) : stripe(a, b, 12), 0, [0, 0.27, 0]));
  if (!pal.mime) {
    for (const f of [0, 1]) { const g = new THREE.RingGeometry(0.075, 0.25, Math.round(90 * LOOK.detail), 3).rotateX(f ? Math.PI / 2 : -Math.PI / 2); L.push(sculpt(g, (v) => { const r = Math.hypot(v.x, v.z), t = Math.atan2(v.z, v.x); v.y = 0.555 - (r - 0.07) * 0.28 + Math.sin(t * 15) * 0.036 * smoothstep(0.08, 0.25, r) - f * 0.004; }, (x, y, z) => (Math.hypot(x, z) > 0.235 ? a : '#b8ad97'), 0)); }
    for (let i = 0; i < 3; i++) { L.push(P(S(0.034, 12, 10), dirty(pal.c === '#111111' ? '#ffd23f' : pal.hair, 0.6), { p: [0, 0.13 + i * 0.13, 0.187 * fat], m: 4 })); }
  }
  if (pal.boss) { L.push(sculpt(S(0.34, 40, 28), folds(0.006, 30), () => '#4a0a10', 0, [0, 0.16, 0.03])); for (const x of [-1, 1]) { L.push(P(S(0.13, 16, 10), '#8c6a22', { p: [x * 0.36, 0.5, 0], s: [1.25, 0.45, 1], m: 2 })); for (let i = 0; i < 9; i++) L.push(P(Cap(0.011, 0.07, 5), '#8c6a22', { p: [x * (0.42 + 0.06 * Math.cos(i * 0.7)), 0.43, 0.13 * Math.sin(i * 0.7)], m: 2 })); } }
  return merge(L);
}
const sleeve = (pal, r, h, y) => sculpt(capG(r, h, 24, 16), folds(0.007, 60), pal.mime ? (x, Y) => (Math.sin(Y * 62) > 0 ? '#17171b' : '#c9c8c2') : stripe(dirty(pal.a), dirty(pal.b), 8), 0, [0, y, 0]);
export const realUpArm = (pal) => merge([sleeve(pal, 0.082, 0.24, -0.14)]);
export const realLoArm = (pal) => { const g = '#a9a294', L = [sleeve(pal, 0.066, 0.2, -0.12), P(T(0.06, 0.02, 6, 20), '#b8ad97', { p: [0, -0.235, 0], r: [Math.PI / 2, 0, 0] }), P(S(0.052, 14, 10), g, { p: [0, -0.3, 0], s: [0.62, 1.05, 1], m: 3 })]; for (let i = 0; i < 4; i++) L.push(P(Cap(0.0145, 0.045, 7), g, { p: [0.004, -0.358 + Math.abs(i - 1.4) * 0.006, 0.036 - i * 0.024], r: [0, 0, 0.16], m: 3 }), P(Cap(0.0135, 0.034, 7), g, { p: [0.02, -0.397 + Math.abs(i - 1.4) * 0.006, 0.036 - i * 0.024], r: [0, 0, 0.75], m: 3 })); L.push(P(Cap(0.016, 0.05, 7), g, { p: [0.012, -0.305, 0.062], r: [0.75, 0, 0.3], m: 3 })); return merge(L); };
export const realUpLeg = (pal, l) => merge([sculpt(capG(0.112, l - 0.14, 28, 18), folds(0.01, 44), stripe(dirty(pal.a, 0.6), dirty(pal.b, 0.6), 8), 0, [0, -l / 2, 0])]);
export const realLoLeg = (pal, l, stilt) => {
  const shoe = (y, z) => [sculpt(S(0.1, 26, 18), (v) => { const f = smoothstep(-0.1, 0.1, v.z); v.x *= 0.72 + f * 0.42; v.y *= 0.62 + (1 - f) * 0.35; v.z *= 2.15; if (v.y < -0.028) v.y = -0.028; }, (x, yy, zz) => (zz > 0.052 ? dirty(pal.b, 0.45) : dirty(pal.hair, 0.42)), 3, [0, y, z]), P(B(0.17, 0.028, 0.41), '#0f0c0c', { p: [0, y - 0.036, z + 0.005], m: 3 }), ...[0, 1, 2].map((i) => P(Cap(0.006, 0.07, 5), '#c8bda4', { p: [0, y + 0.058 - i * 0.012, z + 0.0 + i * 0.036], r: [0, 0, Math.PI / 2] }))];
  if (stilt) return merge([P(C(0.042, 0.034, l, 10), '#5b3a20', { p: [0, -l / 2, 0], m: 3 }), ...[0.3, 0.6, 0.93].map((k) => P(C(0.047, 0.047, 0.05, 12), '#6b6660', { p: [0, -l * k, 0], m: 2 })), ...shoe(-0.06, 0.06), P(C(0.055, 0.065, 0.05, 12), '#141212', { p: [0, -l + 0.025, 0], m: 3 })]);
  return merge([sculpt(capG(0.092, l - 0.24, 26, 16), folds(0.01, 52), stripe(dirty(pal.a, 0.6), dirty(pal.b, 0.6), 8), 0, [0, -l / 2 + 0.06, 0]), P(C(0.05, 0.055, 0.12, 12), '#8d8270', { p: [0, -l + 0.13, 0] }), ...shoe(-l + 0.05, 0.1)]);
};
export const realMallet = (pal) => { const w = '#4a2c16', L = [P(C(0.021, 0.027, 1.02, 12), w, { p: [0, 0, 0.42], r: [Math.PI / 2, 0, 0], m: 3 }), P(C(0.165, 0.165, 0.4, 28), dirty(pal.a, 0.42), { p: [0, 0, 0.92], m: 3 })]; for (const s of [-1, 1]) L.push(P(C(0.176, 0.176, 0.045, 28), '#5c5852', { p: [0, s * 0.17, 0.92], m: 2 }), P(C(0.15, 0.165, 0.03, 28), '#2c1b10', { p: [0, s * 0.212, 0.92], r: s < 0 ? [Math.PI, 0, 0] : [0, 0, 0], m: 3 })); for (let i = 0; i < 8; i++) L.push(P(S(0.014, 8, 6), '#8a857c', { p: [Math.cos(i * 0.785) * 0.176, 0.17, 0.92 + Math.sin(i * 0.785) * 0.176], m: 2 })); return merge(L); };

// ---------- gore parts ----------
export const stumpGeo = () => merge([P(S(0.075, 12, 8), '#5e0509', { s: [1, 0.45, 1], m: 5 }), P(C(0.022, 0.022, 0.09, 8), '#cfc3a0', { p: [0, 0.04, 0], m: 5 }), ...Array.from({ length: 6 }, (_, i) => P(K(0.02, 0.07, 5), '#7d0a10', { p: [Math.cos(i * 1.05) * 0.05, 0.02, Math.sin(i * 1.05) * 0.05], r: [Math.sin(i) * 0.6, 0, Math.cos(i) * -0.6], m: 5 }))]);
export const gibGeo = (k) => sculpt(new THREE.IcosahedronGeometry(0.055 + k * 0.014, 2), (v) => v.multiplyScalar(0.7 + smooth(v.x * 40 + k * 9, v.y * 40, v.z * 40) * 0.75), (x, y) => (n3(Math.round(x * 30), Math.round(y * 30), k) > 0.7 ? '#b9a27c' : '#5e0509'), 5);
