import {shell} from './footprint.js'
import {surface,terrain} from './terrain.js';
import {landmarks,batch} from './landmarks.js';
import {venues,decorate} from './tour.js';
// FULL COURT CARNAGE: arenas. Everything here is procedural: canvas textures, merged primitives, small shaders.
import * as THREE from 'three';

const { PI, sin, cos, abs, min, max, floor, hypot, sqrt, atan2, pow } = Math;
const TAU = PI * 2;
const V3 = THREE.Vector3;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export const ARENAS = [
 ...venues.map(([name,blurb],i)=>({id:'mad'+i,name,blurb,music:['moon','pier','bigtop','canyon','market'][i%5],gravity:i===9?.48:1})),
  { id: 'bigtop', name: 'The Big Flop', gravity: 1, music: 'bigtop', blurb: 'A sold-out circus tent. The crowd paid to see somebody get hurt, and they are not picky.' },
  { id: 'canyon', name: 'Rim Rattler Mesa', gravity: 1, music: 'canyon', blurb: 'Sunset on the edge of the Grand Canyon. Out of bounds is one mile down.' },
  { id: 'pier', name: 'Regret Pier', gravity: 1, music: 'pier', blurb: 'Neon, funnel cake and something with tentacles. All tickets are final.' },
  { id: 'moon', name: 'Crater Court', gravity: 0.38, music: 'moon', blurb: 'One sixth gravity, zero referees. Someone left the lawnmower running.' },
  { id: 'market', name: 'Discount Doom', gravity: 1, music: 'pier', blurb: 'A 24-hour supermarket at 3am. Everything must go, starting with you.' },
];

/* ------------------------------------------------------------------ noise */
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function vn(x, y) { const i = floor(x), j = floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); }
function fbm(x, y, o = 4) { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * vn(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= 0.5; } return s; }

const GLSL_NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vno(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm2(vec2 p){ float s=0.,a=.5; for(int i=0;i<OCT;i++){ s+=a*vno(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }
`;

/* ------------------------------------------------------- primitives cache */
// These source geometries are only ever read on the CPU and copied into batches, so they hold no GPU memory.
const PRIMS = new Map();
function prim(kind, ...a) {
  const k = kind + a.join(',');
  let g = PRIMS.get(k);
  if (!g) {
    if (kind === 'box') g = new THREE.BoxGeometry(1, 1, 1);
    else if (kind === 'cyl') g = new THREE.CylinderGeometry(a[0], a[1], 1, a[2], 1, !!a[3]);
    else if (kind === 'sph') g = new THREE.SphereGeometry(1, a[0], a[1]);
    else if (kind === 'ico') g = new THREE.IcosahedronGeometry(1, a[0]);
    else if (kind === 'oct') g = new THREE.OctahedronGeometry(1, 0);
    else if (kind === 'tor') g = new THREE.TorusGeometry(1, a[0], a[1], a[2], a[3] ?? TAU);
    else if (kind === 'disc') g = new THREE.CircleGeometry(1, a[0]);
    else if (kind === 'ring') g = new THREE.RingGeometry(a[0], 1, a[1]);
    else if (kind === 'plane') g = new THREE.PlaneGeometry(1, 1);
    PRIMS.set(k, g);
  }
  return g;
}
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new V3(), _s = new V3(), _n3 = new THREE.Matrix3(), _UP = new V3(0, 1, 0);
const lin = (c, mul = 1) => { if (Array.isArray(c)) return [c[0] * mul, c[1] * mul, c[2] * mul]; _c.set(c); return [_c.r * mul, _c.g * mul, _c.b * mul]; };

/* Batch: collects many coloured primitives and bakes them into one mesh per material bucket. */
class Batch {
  constructor(kit, parent, extra = false) { this.kit = kit; this.parent = parent; this.extra = extra; this.b = {}; }
  // o: {m bucket, c2 bottom colour, ao, mul, q quaternion, tint, arm}
  add(geo, c, p = [0, 0, 0], r = 0, s = 1, o = {}) {
    if (o.q) _q.copy(o.q); else if (typeof r === 'number') _q.setFromAxisAngle(_UP, r); else _q.setFromEuler(_e.set(r[0], r[1], r[2]));
    if (typeof s === 'number') _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
    _v.set(p[0], p[1], p[2]);
    const mat = new THREE.Matrix4().compose(_v, _q, _s);
    if (o.pre) mat.premultiply(o.pre);
    const m = o.m || 'matte';
    const glow = m === 'glow';
    const top = lin(c, o.mul ?? 1), ao = o.ao ?? (glow ? 1 : 0.7);
    const bot = o.c2 !== undefined ? lin(o.c2, o.mul ?? 1) : [top[0] * ao, top[1] * ao, top[2] * ao];
    (this.b[m] ||= []).push({ geo, mat, top, bot, tint: o.tint || 0, arm: o.arm || 0 });
    return this;
  }
  box(w, h, d, c, p, r, o) { return this.add(prim('box'), c, p, r, [w, h, d], o); }
  cyl(rt, rb, h, c, p, r, o = {}) { return this.add(prim('cyl', rb ? rt / rb : 1, rb ? 1 : 0, o.seg || 10, o.open || 0), c, p, r, [rb || rt, h, rb || rt], o); }
  cone(rad, h, c, p, r, o = {}) { return this.add(prim('cyl', 0, 1, o.seg || 10, o.open || 0), c, p, r, [rad, h, rad], o); }
  sph(rad, c, p, s, o = {}) { const k = s || [1, 1, 1]; return this.add(prim('sph', o.seg || 14, o.vs || 10), c, p, o.r || 0, [rad * k[0], rad * k[1], rad * k[2]], o); }
  ico(rad, c, p, r, o = {}) { return this.add(prim('ico', o.d || 0), c, p, r, typeof rad === 'number' ? [rad, rad, rad] : rad, o); }
  tor(rad, tube, c, p, r, o = {}) { return this.add(prim('tor', tube / rad, o.ts || 6, o.seg || 24, o.arc), c, p, r, o.s ? [rad * o.s[0], rad * o.s[1], rad * o.s[2]] : rad, o); }
  rod(a, b, rad, c, o = {}) {
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), l = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(_UP, d.divideScalar(l || 1)); A.add(B).multiplyScalar(0.5);
    return this.add(prim('cyl', (o.r2 ?? rad) / rad, 1, o.seg || 5, 1), c, [A.x, A.y, A.z], 0, [rad, l, rad], { ...o, q });
  }
  tri(pts, c, o = {}) { // raw triangle soup: array of [x,y,z]
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals();
    return this.add(g, c, undefined, 0, 1, { ao: 1, ...o });
  }
  geos() {
    const out = {};
    for (const [m, list] of Object.entries(this.b)) {
      let nv = 0, ni = 0;
      for (const e of list) { nv += e.geo.attributes.position.count; ni += e.geo.index ? e.geo.index.count : e.geo.attributes.position.count; }
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), X = this.extra ? new Float32Array(nv * 2) : null;
      const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let vo = 0, io = 0;
      for (const e of list) {
        const pa = e.geo.attributes.position, na = e.geo.attributes.normal, n = pa.count;
        if (!e.geo.boundingBox) e.geo.computeBoundingBox();
        const y0 = e.geo.boundingBox.min.y, yr = (e.geo.boundingBox.max.y - y0) || 1;
        _n3.getNormalMatrix(e.mat);
        for (let i = 0; i < n; i++) {
          const k = (vo + i) * 3, t = (pa.getY(i) - y0) / yr;
          _v.fromBufferAttribute(pa, i).applyMatrix4(e.mat); P[k] = _v.x; P[k + 1] = _v.y; P[k + 2] = _v.z;
          _v.fromBufferAttribute(na, i).applyMatrix3(_n3).normalize(); N[k] = _v.x; N[k + 1] = _v.y; N[k + 2] = _v.z;
          C[k] = lerp(e.bot[0], e.top[0], t); C[k + 1] = lerp(e.bot[1], e.top[1], t); C[k + 2] = lerp(e.bot[2], e.top[2], t);
          if (X) { X[(vo + i) * 2] = e.tint; X[(vo + i) * 2 + 1] = e.arm; }
        }
        if (e.geo.index) { const ia = e.geo.index; for (let i = 0; i < ia.count; i++) I[io + i] = ia.getX(i) + vo; io += ia.count; }
        else { for (let i = 0; i < n; i++) I[io + i] = i + vo; io += n; }
        vo += n;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      if (X) g.setAttribute('aX', new THREE.BufferAttribute(X, 2));
      g.setIndex(new THREE.BufferAttribute(I, 1));
      out[m] = g;
    }
    this.b = {};
    return out;
  }
  build() { const r = []; for (const [m, g] of Object.entries(this.geos())) { const me = new THREE.Mesh(g, this.kit.mat(m)); this.parent.add(me); r.push(me); } return r; }
  inst(n) { const r = []; for (const [m, g] of Object.entries(this.geos())) { const me = new THREE.InstancedMesh(g, this.kit.mat(m), n); me.frustumCulled = false; this.parent.add(me); r.push(me); } return r; }
}

/* ------------------------------------------------------------- canvas kit */
const FONT = "Impact, 'Haettenschweiler', 'Anton', 'Arial Black', 'DejaVu Sans Condensed', sans-serif";
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

// Original clown-skull crest, centred, radius about s.
function drawSkull(g, x, y, s, p = {}) {
  const { bone = '#fff6e6', ink = '#160a1e', hair = '#ff5a1f', hair2 = '#ffb01f', nose = '#ff1f3d', eye = '#12d6c5', ball = '#e0702a', back = true } = p;
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
  const blob = (cx, cy, r) => { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); };
  if (back) { // crossed bones
    for (const k of [-1, 1]) { g.save(); g.rotate(k * 0.62); for (const pass of [0, 1]) { g.fillStyle = pass ? bone : ink; const e = pass ? 0 : 0.045; g.fillRect(-1.12 - e, 0.26 - 0.075 - e, 2.24 + e * 2, 0.15 + e * 2); for (const q of [-1, 1]) { blob(q * 1.14, 0.17, 0.12 + e); blob(q * 1.14, 0.35, 0.12 + e); } } g.restore(); }
  }
  for (const k of [-1, 1]) { // hair tufts
    for (const [a, b, r] of [[0.62, -0.42, 0.26], [0.84, -0.2, 0.28], [0.8, 0.1, 0.23], [0.58, -0.16, 0.24]]) { g.fillStyle = ink; blob(k * a, b, r + 0.045); }
    for (const [a, b, r] of [[0.62, -0.42, 0.26], [0.84, -0.2, 0.28], [0.8, 0.1, 0.23], [0.58, -0.16, 0.24]]) { g.fillStyle = hair; blob(k * a, b, r); g.fillStyle = hair2; blob(k * a - 0.06, b - 0.07, r * 0.45); }
  }
  g.beginPath(); // skull
  g.moveTo(-0.34, 0.72); g.bezierCurveTo(-0.42, 0.5, -0.4, 0.42, -0.56, 0.28); g.bezierCurveTo(-0.86, -0.1, -0.68, -0.8, 0, -0.8); g.bezierCurveTo(0.68, -0.8, 0.86, -0.1, 0.56, 0.28); g.bezierCurveTo(0.4, 0.42, 0.42, 0.5, 0.34, 0.72); g.quadraticCurveTo(0, 0.86, -0.34, 0.72); g.closePath();
  g.fillStyle = bone; g.fill(); g.lineWidth = 0.055; g.strokeStyle = ink; g.stroke();
  for (const k of [-1, 1]) { // eyes: a star and an X
    g.fillStyle = ink; g.beginPath(); g.ellipse(k * 0.29, -0.14, 0.2, 0.25, k * 0.2, 0, TAU); g.fill();
    g.fillStyle = eye; g.beginPath(); g.moveTo(k * 0.29, -0.6); g.lineTo(k * 0.29 + 0.07, -0.42); g.lineTo(k * 0.29 - 0.07, -0.42); g.fill(); g.beginPath(); g.moveTo(k * 0.29, 0.32); g.lineTo(k * 0.29 + 0.06, 0.14); g.lineTo(k * 0.29 - 0.06, 0.14); g.fill();
  }
  g.fillStyle = eye; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.055 : 0.13, a = i * PI / 5 - PI / 2; g.lineTo(-0.29 + cos(a) * r, -0.14 + sin(a) * r); } g.fill();
  g.strokeStyle = eye; g.lineWidth = 0.055; g.beginPath(); g.moveTo(0.21, -0.22); g.lineTo(0.37, -0.06); g.moveTo(0.37, -0.22); g.lineTo(0.21, -0.06); g.stroke();
  g.fillStyle = ink; g.beginPath(); g.moveTo(-0.44, 0.34); g.quadraticCurveTo(0, 0.52, 0.44, 0.34); g.quadraticCurveTo(0.34, 0.68, 0, 0.7); g.quadraticCurveTo(-0.34, 0.68, -0.44, 0.34); g.fill(); // grin
  g.fillStyle = bone; for (let i = -3; i <= 3; i++) { const yy = 0.45 - i * i * 0.009; g.fillRect(i * 0.1 - 0.042, yy, 0.084, 0.085); g.fillRect(i * 0.086 - 0.036, yy + 0.1, 0.072, 0.07); }
  g.fillStyle = ink; blob(0, 0.12, 0.185); g.fillStyle = nose; blob(0, 0.12, 0.15); g.fillStyle = 'rgba(255,255,255,.75)'; blob(-0.05, 0.065, 0.04);
  g.save(); g.translate(0.1, -0.86); g.rotate(0.2); g.fillStyle = ink; g.beginPath(); g.moveTo(-0.31, 0.12); g.lineTo(0, -0.55); g.lineTo(0.31, 0.12); g.closePath(); g.fill(); g.fillStyle = ball; g.beginPath(); g.moveTo(-0.24, 0.08); g.lineTo(0, -0.43); g.lineTo(0.24, 0.08); g.closePath(); g.fill(); g.fillStyle = hair2; blob(0, -0.5, 0.1); g.restore();
  g.restore();
}

/* -------------------------------------------------------------- shaders */
const SKY_VS = /* glsl */`varying vec3 vD; void main(){ vD=position; mat4 v=viewMatrix; v[3]=vec4(0.,0.,0.,1.); vec4 p=projectionMatrix*v*vec4(position,1.); gl_Position=vec4(p.xy,p.w*.99999,p.w); }`;
const SKY_FS = /* glsl */`
uniform vec3 uTop,uMid,uHor,uLow,uSunC,uCloudA,uCloudB,uMilk; uniform vec3 uSun; uniform float uT,uDisc,uCloud,uStars,uCs; varying vec3 vD;
${GLSL_NOISE}
void main(){
  vec3 d=normalize(vD); float h=d.y;
  vec3 c=mix(uHor,uMid,smoothstep(0.,.2,h)); c=mix(c,uTop,smoothstep(.12,.72,h)); c=mix(c,uLow,smoothstep(0.,-.18,h));
  float s=max(dot(d,uSun),0.);
  float st=0.;
  if(uStars>0.){
    vec3 a=abs(d); vec2 q=a.y>a.x&&a.y>a.z?d.xz/a.y:(a.x>a.z?d.zy/a.x+7.:d.xy/a.z+19.);
    for(int i=0;i<2;i++){ float k=i==0?46.:90.; vec2 g=q*k, id=floor(g); float r=h21(id+float(i)*31.); vec2 o=vec2(h21(id+3.1),h21(id+7.7))*.7+.15; float dd=length(fract(g)-o);
      float b=step(i==0?.86:.8,r)*smoothstep(i==0?.11:.13,.0,dd); st+=b*(.55+.45*sin(uT*(1.+3.*r)+r*90.))*(i==0?1.7:.6); }
    float band=exp(-pow(dot(d,normalize(vec3(.5,.45,-.35))),2.)*14.); float mw=(fbm2(d.xy*4.+d.z*2.7)*.5+fbm2(d.zy*4.3+d.x*3.1+5.)*.5)*band; c+=uMilk*mw*mw*2.2; st*=1.+band*1.2;
    c+=st*uStars*vec3(.9,.95,1.1)*smoothstep(-.02,.12,h);
  }
  c+=uSunC*(pow(s,5.)*.16+pow(s,40.)*.35+pow(s,350.)*.8);
  c=mix(c,uSunC*uDisc,smoothstep(.99905,.99935,s)*step(.001,uDisc));
  if(uCloud>0.&&h>.005){
    vec2 p=d.xz/(h+.14)*uCs; p.x*=.55; float n=fbm2(p+uT*.006); float n2=fbm2(p*2.3-uT*.004+n);
    float k=smoothstep(1.-uCloud,1.12-uCloud*.7,n*.72+n2*.5)*smoothstep(.005,.12,h);
    vec3 cc=mix(uCloudB,uCloudA,clamp(n2*1.2-.15+pow(s,3.)*.7,0.,1.)); cc+=uSunC*pow(s,12.)*.55*(1.-k*.6); c=mix(c,cc,k*.92);
  }
  gl_FragColor=vec4(c,1.);
}`;
const PT_VS = /* glsl */`
attribute vec3 aC; attribute vec4 aS; uniform float uT,uPx,uK; varying vec3 vC;
void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
  float tw=1.; if(aS.z>0.) tw=.25+.75*smoothstep(-.3,.5,sin(uT*aS.z+aS.y)); 
  float d=-mv.z; float px=aS.x*uPx/d; float f=min(1.,px/2.2); gl_PointSize=max(px,2.2); vC=aC*tw*f*uK*smoothstep(700.,200.,d*aS.w); }`;
const PT_FS = /* glsl */`varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,r); gl_FragColor=vec4(vC*(a*a*.35+smoothstep(.42,.22,r)*1.5),1.); }`;
const CONE_VS = /* glsl */`varying float vH,vF; varying vec3 vC; void main(){ vH=-position.y; mat4 im=modelMatrix*instanceMatrix; vec4 w=im*vec4(position,1.);
  vec3 n=normalize(mat3(im)*vec3(normal.x,0.,normal.z)); vec3 ax=normalize(mat3(im)*vec3(0.,1.,0.)); vec3 e=normalize(cameraPosition-w.xyz); e=normalize(e-ax*dot(e,ax)); vF=abs(dot(n,e)); vC=instanceColor; gl_Position=projectionMatrix*viewMatrix*w; }`;
const CONE_FS = /* glsl */`varying float vH,vF; varying vec3 vC; void main(){ float a=pow(vF,2.6)*pow(1.-vH,1.35)*(.25+.75*smoothstep(0.,.05,vH)); gl_FragColor=vec4(vC*a,1.); }`;
const SPIRAL_VS = /* glsl */`varying vec2 vU; varying float vI; void main(){ vU=position.xy; vI=float(gl_InstanceID); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`;
const SPIRAL_FS = /* glsl */`uniform vec3 uA,uB; uniform float uT; varying vec2 vU; varying float vI; void main(){ float r=length(vU); float a=atan(vU.y,vU.x); float k=sin(a*3.+log(r+.05)*6.+uT*2.6+vI); vec3 c=mix(uA,uB,smoothstep(-.25,.25,k)); c*=mix(.05,1.,smoothstep(.0,.9,r)); gl_FragColor=vec4(c,1.); }`;
const WATER_VS = /* glsl */`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const WATER_FS = /* glsl */`
uniform float uT,uScale,uFar; uniform vec3 uDeep,uSkyA,uSkyB,uFog; uniform vec4 uL[NL]; uniform vec3 uLC[NL]; varying vec3 vW;
${GLSL_NOISE}
float wv(vec2 p){ return vno(p+vec2(uT*.55,uT*.3))+.55*vno(p*2.1-vec2(uT*.7,-uT*.4))+.28*vno(p*4.7+vec2(-uT*.9,uT)); }
void main(){
  vec3 v=vW-cameraPosition; float dist=length(v); v/=dist; vec2 p=vW.xz*uScale; float e=.09; float h=wv(p);
  float am=.34/(1.+dist*.012); vec3 n=normalize(vec3((h-wv(p+vec2(e,0.)))/e*am,1.,(h-wv(p+vec2(0.,e)))/e*am));
  vec3 r=reflect(v,n); r.y=abs(r.y); float fr=.04+.96*pow(1.-max(dot(-v,n),0.),5.);
  vec3 c=mix(uDeep,mix(uSkyA,uSkyB,smoothstep(0.,.5,r.y)),clamp(fr,.0,.85)); c+=uDeep*h*.35;
  for(int i=0;i<NL;i++){ vec3 l=uL[i].xyz-vW; float dl=length(l); float s=max(dot(r,l/dl),0.); c+=uLC[i]*(pow(s,uL[i].w)*1.1+pow(s,uL[i].w*.12)*.07); }
  c=mix(c,uFog,smoothstep(uFar*.35,uFar,dist)); gl_FragColor=vec4(c,1.);
}`;
const FW_VS = /* glsl */`
attribute vec2 aB; uniform vec4 uO[NB]; uniform vec4 uC[NB]; uniform float uT,uPx; varying vec3 vC;
void main(){ int i=int(aB.x+.5); float a=uT-uO[i].w; vec4 k=uC[i]; float on=step(0.,a)*step(a,2.8); vec3 p=uO[i].xyz+position*k.w*(1.-exp(-2.6*a)); p.y-=a*a*k.w*.16;
  vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float f=exp(-a*1.25)*(.65+.35*sin(a*36.+aB.y*50.)); gl_PointSize=max(2.,on*uPx*k.w*.05*(.6+aB.y)/-mv.z);
  vC=mix(k.rgb,vec3(1.,.9,.7),exp(-a*4.))*f*on*4.; if(on<.5) gl_Position=vec4(2.,2.,2.,1.); }`;
const SMK_VS = /* glsl */`attribute vec4 aS; attribute vec3 aC; uniform float uPx; varying vec4 vC; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=min(400.,aS.x*uPx/-mv.z); vC=vec4(aC,aS.y); if(aS.y<=0.) gl_Position=vec4(2.,2.,2.,1.); }`;
const SMK_FS = /* glsl */`varying vec4 vC; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if(r>1.) discard; gl_FragColor=vec4(vC.rgb*(1.05-.35*p.y),vC.a*pow(1.-r,1.3)); }`;
const CONF_VS = /* glsl */`attribute vec3 aR; attribute vec3 aC; uniform float uT,uPx,uFall,uSz; uniform vec3 uBox,uOrg; varying vec3 vC; varying float vA;
void main(){ vec3 p=position*uBox; p.y=mod(p.y-uT*uFall*(.5+aR.x),uBox.y); p.x+=sin(uT*(.4+aR.y)+aR.z*9.)*.6; p.z+=cos(uT*(.35+aR.x)+aR.y*9.)*.6; p+=uOrg-vec3(uBox.x,0.,uBox.z)*.5;
  vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=uSz*(.6+aR.z*.8)*uPx/-mv.z; vC=aC; vA=sin(uT*(2.+aR.y*5.)+aR.x*20.); }`;
const CONF_FS = /* glsl */`uniform float uSoft; varying vec3 vC; varying float vA; void main(){ vec2 p=gl_PointCoord*2.-1.; if(uSoft>.5){ float a=smoothstep(1.,0.,length(p)); gl_FragColor=vec4(vC,a*a*(.35+.3*vA)); } else { if(abs(p.y)>.25+.6*abs(vA)||abs(p.x)>.7) discard; gl_FragColor=vec4(vC*(.6+.5*vA*vA),1.); } }`;

/* ------------------------------------------------------------------ Kit */
class Kit {
  constructor(id, quality) {
    this.id = id; this.q = quality; this.qi = quality === 'low' ? 0 : quality === 'med' ? 1 : 2;
    this.group = new THREE.Group(); this.group.name = 'arena:' + id;
    this.uT = { value: 0 }; this.uPx = { value: 900 }; this.uCheer = { value: 0.3 };
    this.reaction = { value: new THREE.Vector4(0,0,10,0) };
    this.tex = []; this.upd = []; this.shoot = []; this.mats = {}; this.env = null; this.t = 0; this.R = rng(id.length * 977 + id.charCodeAt(0));
    this.G = { P: [], C: [], S: [] }; this.wires = []; this.cones = [];
    this.stat = new Batch(this, this.group);
    this.def = { OCT: this.qi === 0 ? 3 : 4 };
  }
  pick(a) { return a[floor(this.R() * a.length) % a.length]; }
  r(a, b) { return a + (b - a) * this.R(); }
  n(lo, md, hi) { return [lo, md, hi][this.qi]; }
  grp(x = 0, y = 0, z = 0, ry = 0, parent = this.group) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g; }
  batch(parent = this.group, extra) { return new Batch(this, parent, extra); }
  texture(c, { srgb = true, aniso = 8, repeat, wrap } = {}) {
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
    if (repeat || wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; if (repeat) t.repeat.set(...repeat); }
    this.tex.push(t); return t;
  }
  mat(n) {
    if (this.mats[n]) return this.mats[n];
    const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, envMap: this.env, ...o });
    let m;
    if (n === 'glow') m = new THREE.MeshBasicMaterial({ vertexColors: true });
    else if (n === 'glow2') m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    else if (n === 'gloss') m = std({ roughness: 0.28, metalness: 0.05 });
    else if (n === 'metal') m = std({ roughness: 0.32, metalness: 0.75, envMapIntensity: 1.4 });
    else if (n === 'flat') m = std({ roughness: 0.95, flatShading: true, envMapIntensity: 0.5 });
    else if (n === 'two') m = std({ roughness: 0.8, side: THREE.DoubleSide });
    else if (n === 'glass') m = std({ roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.35, depthWrite: false });
    else m = std({ roughness: 0.78, envMapIntensity: 0.7 });
    return this.mats[n] = m;
  }
  // HDR equirect probe: vertical gradient plus gaussian light blobs, prefiltered by three on first use.
  makeEnv(stops, blobs) {
    const W = 128, H = 64, d = new Uint16Array(W * H * 4), hf = THREE.DataUtils.toHalfFloat;
    const S = stops.map(([y, c, k = 1]) => [y, lin(c, k)]), B = blobs.map((b) => ({ v: new V3(...b.d).normalize(), c: lin(b.c, b.i * 0.5), k: b.k }));
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const el = ((j + 0.5) / H - 0.5) * PI, az = ((i + 0.5) / W - 0.5) * TAU, y = sin(el), x = cos(el) * cos(az), z = cos(el) * sin(az);
      let a = S[0], b = S[S.length - 1]; for (let q = 0; q < S.length - 1; q++) if (y >= S[q][0] && y <= S[q + 1][0]) { a = S[q]; b = S[q + 1]; }
      const t = clamp((y - a[0]) / ((b[0] - a[0]) || 1)), o = (j * W + i) * 4, col = [0, 1, 2].map((n) => lerp(a[1][n], b[1][n], t));
      for (const l of B) { const g = Math.exp((x * l.v.x + y * l.v.y + z * l.v.z - 1) * l.k); if (g > 1e-3) for (let n = 0; n < 3; n++) col[n] += l.c[n] * g; }
      for (let n = 0; n < 3; n++) d[o + n] = hf(min(col[n], 60)); d[o + 3] = hf(1);
    }
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    this.tex.push(t); this.env = t; return t;
  }
  sky(o) {
    const c = (x, k) => { const [r, g, b] = lin(x, k); return { value: new V3(r, g, b) }; };
    const m = new THREE.ShaderMaterial({ defines: this.def, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uT: this.uT, uTop: c(o.top), uMid: c(o.mid), uHor: c(o.hor), uLow: c(o.low), uSunC: c(o.sunC || '#000', o.sunK ?? 1), uCloudA: c(o.cloudA || '#fff'), uCloudB: c(o.cloudB || '#888'), uMilk: c(o.milk || '#000'), uSun: { value: new V3(...(o.sun || [0, 1, 0])).normalize() }, uDisc: { value: o.disc ?? 0 }, uCloud: { value: o.cloud ?? 0 }, uStars: { value: o.stars ?? 0 }, uCs: { value: o.cs ?? 1 } } });
    const s = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), m); s.frustumCulled = false; s.renderOrder = -100; this.group.add(s); return s;
  }
  glow(x, y, z, c, size = 0.5, tw = 0, ph = 0, G = this.G, far = 1) { const k = lin(c); G.P.push(x, y, z); G.C.push(...k); G.S.push(size, ph, tw, far); }
  points(G = this.G, parent = this.group) {
    if (!G.P.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.P, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(G.C, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(G.S, 4));
    const uK = { value: 1 };
    const m = new THREE.ShaderMaterial({ uniforms: { uT: this.uT, uPx: this.uPx, uK }, vertexShader: PT_VS, fragmentShader: PT_FS, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    const p = new THREE.Points(g, m); p.userData.uK = uK; parent.add(p); return p;
  }
  // light string between two points
  strand(a, b, sag, n, cols, size = 0.42, tw = 0) {
    let pr = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), z = lerp(a[2], b[2], t);
      if (pr) this.wires.push(...pr, x, y, z); pr = [x, y, z];
      if (i > 0 && i < n) { this.glow(x, y - 0.1, z, cols[i % cols.length], size, tw, i * 1.7); }
    }
  }
  cone(pos, tgt, len, rad, color, k = 0.3, sweep = null) { this.cones.push({ pos: new V3(...pos), tgt: new V3(...tgt), len, rad, c: lin(color, k), sweep }); }
  confetti(n, cols, { box, org, fall = 0.8, size = 0.09, soft = 0 }) {
    const P = [], A = [], C = []; for (let i = 0; i < n; i++) { P.push(this.R(), this.R(), this.R()); A.push(this.R(), this.R(), this.R()); C.push(...lin(this.pick(cols))); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3));
    const m = new THREE.ShaderMaterial({ uniforms: { uT: this.uT, uPx: this.uPx, uFall: { value: fall }, uSz: { value: size }, uBox: { value: new V3(...box) }, uOrg: { value: new V3(...org) }, uSoft: { value: soft } }, vertexShader: CONF_VS, fragmentShader: CONF_FS, transparent: !!soft, depthWrite: !soft, blending: soft ? THREE.AdditiveBlending : THREE.NormalBlending });
    const p = new THREE.Points(g, m); p.frustumCulled = false; this.group.add(p); return p;
  }
  fireworks(nb, per) {
    const P = [], B = []; for (let b = 0; b < nb; b++) for (let i = 0; i < per; i++) { const z = this.r(-1, 1), a = this.r(0, TAU), r = sqrt(1 - z * z), k = this.r(0.78, 1); P.push(cos(a) * r * k, z * k, sin(a) * r * k); B.push(b, this.R()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 2));
    const O = Array.from({ length: nb }, () => new THREE.Vector4(0, 0, 0, -99)), C = Array.from({ length: nb }, () => new THREE.Vector4(1, 1, 1, 10));
    const m = new THREE.ShaderMaterial({ defines: { NB: nb }, uniforms: { uT: this.uT, uPx: this.uPx, uO: { value: O }, uC: { value: C } }, vertexShader: FW_VS, fragmentShader: PT_FS, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    const p = new THREE.Points(g, m); p.frustumCulled = false; this.group.add(p); let i = 0;
    return (x, y, z, col, R = 14) => { O[i].set(x, y, z, this.t); const c = lin(col); C[i].set(c[0], c[1], c[2], R); i = (i + 1) % nb; };
  }
  smoke(n) {
    const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(n * 3), 3), S = new THREE.BufferAttribute(new Float32Array(n * 4), 4), C = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    for (const a of [P, S, C]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', P); g.setAttribute('aS', S); g.setAttribute('aC', C);
    const m = new THREE.ShaderMaterial({ uniforms: { uPx: this.uPx }, vertexShader: SMK_VS, fragmentShader: SMK_FS, transparent: true, depthWrite: false });
    const o = new THREE.Points(g, m); o.frustumCulled = false; this.group.add(o); const L = Array.from({ length: n }, () => ({ l: 0 })); let k = 0;
    this.upd.push((t, dt) => { let any = false; for (let i = 0; i < n; i++) { const p = L[i]; if (p.l <= 0) { if (S.array[i * 4 + 1]) { S.array[i * 4 + 1] = 0; any = true; } continue; } any = true; p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const a = 1 - max(0, p.l) / p.L; P.setXYZ(i, p.x, p.y, p.z); S.setXYZW(i, p.s * (0.5 + 1.6 * a), p.a * (1 - a) * min(1, a * 8), 0, 0); C.setXYZ(i, ...p.c); } if (any) { P.needsUpdate = S.needsUpdate = C.needsUpdate = true; } });
    return (x, y, z, { v = [0, 1, 0], s = 1, l = 2, c = '#ffffff', a = 0.5, j = 0.3 } = {}) => { const p = L[k]; k = (k + 1) % n; const q = () => (Math.random() - 0.5) * 2 * j; Object.assign(p, { x: x + q() * 0.4, y: y + q() * 0.4, z: z + q() * 0.4, vx: v[0] + q(), vy: v[1] + q(), vz: v[2] + q(), s, l, L: l, a, c: lin(c) }); };
  }
  sign(text, w, h, { fg = '#fff', bg = null, glow = '#ff2f6e', k = 1.5, border = true, parent = this.group, pos = [0, 0, 0], ry = 0, rx = 0, double = false, font = FONT, draw } = {}) {
    const W = 512, H = max(64, Math.round(W * h / w)), [c, g] = canvas(W, H);
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); }
    if (border) { g.strokeStyle = glow; g.lineWidth = 9; g.shadowColor = glow; g.shadowBlur = 22; g.beginPath(); g.roundRect(14, 14, W - 28, H - 28, 22); g.stroke(); g.stroke(); }
    if (draw) draw(g, W, H);
    const lines = text ? text.split('\n') : []; const lh = (H - 44) / (lines.length || 1); g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((s, i) => { let fs = lh * 0.88; g.font = `${fs}px ${font}`; const mw = g.measureText(s).width; if (mw > W - 64) { fs *= (W - 64) / mw; g.font = `${fs}px ${font}`; } g.shadowColor = glow; g.shadowBlur = 20; g.fillStyle = Array.isArray(fg) ? fg[i % fg.length] : fg; const y = 24 + lh * (i + 0.5); g.fillText(s, W / 2, y); g.shadowBlur = 0; g.fillText(s, W / 2, y); });
    const m = new THREE.MeshBasicMaterial({ map: this.texture(c), transparent: !bg, side: double ? THREE.DoubleSide : THREE.FrontSide, depthWrite: !!bg }); m.color.setScalar(k);
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.position.set(...pos); me.rotation.set(rx, ry, 0); parent.add(me); return me;
  }
  // invisible, forgiving hit volume attached to anything
  hit(id, parent, size, pos, onHit, cd = 1.2) {
    const m = this.mats.hit ||= new THREE.MeshBasicMaterial({ visible: false });
    const me = new THREE.Mesh(typeof size === 'number' ? new THREE.SphereGeometry(size, 10, 8) : new THREE.BoxGeometry(...size), m); me.position.set(...pos); me.name = 'shoot:' + id; parent.add(me);
    let last = -99, count = 0;
    const s = { mesh: me, id, onHit: (ctx = {}) => { if (this.t - last < cd) return; last = this.t; count++; const p = me.getWorldPosition(new V3());
      const f = { p, count, sfx: (n, o) => { try { ctx.audio?.sfx?.(n, o); } catch { /* silent */ } }, say: (x) => { try { ctx.audio?.say?.(x); } catch { /* silent */ } }, toast: (x) => ctx.toast?.(x), tokens: (n) => ctx.tokens?.(n), confetti: (q = p) => ctx.confetti?.(q.clone()), rain: (k) => ctx.rain?.(k) };
      onHit(f); } };
    this.shoot.push(s); return s;
  }
  finish() {
    this.stat.build(); this.points();
    if (this.wires.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.wires, 3)); this.group.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: this.wireC || '#1a1016' }))); }
    if (this.cones.length) {
      const g = new THREE.CylinderGeometry(0.03, 1, 1, 28, 1, true); g.translate(0, -0.5, 0);
      const m = new THREE.ShaderMaterial({ vertexShader: CONE_VS, fragmentShader: CONE_FS, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide });
      const im = new THREE.InstancedMesh(g, m, this.cones.length); im.frustumCulled = false; im.renderOrder = 5; const down = new V3(0, -1, 0), T = new V3();
      const put = (c, i, t) => { T.copy(c.tgt); if (c.sweep) { const [ax, az, sp, ph] = c.sweep; T.x += sin(t * sp + ph) * ax; T.z += cos(t * sp * 0.83 + ph * 1.7) * az; } T.sub(c.pos).normalize(); _q.setFromUnitVectors(down, T); _m.compose(c.pos, _q, _s.set(c.rad, c.len, c.rad)); im.setMatrixAt(i, _m); };
      this.cones.forEach((c, i) => { put(c, i, 0); im.setColorAt(i, _c.setRGB(...c.c)); });
      this.group.add(im); if (this.cones.some((c) => c.sweep)) this.upd.push((t) => { this.cones.forEach((c, i) => c.sweep && put(c, i, t)); im.instanceMatrix.needsUpdate = true; });
    }
    // keep point sprites the same physical size at any resolution
    const probe = this.group.children[0]; const v2 = new THREE.Vector2();
    probe.onBeforeRender = (r, s, cam) => { r.getDrawingBufferSize(v2); this.uPx.value = v2.y * 0.5 * cam.projectionMatrix.elements[5]; };
  }
  dispose() {
    const seen = new Set();
    this.group.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material) for (const m of [].concat(o.material)) if (!seen.has(m)) { seen.add(m); m.dispose(); } if (o.isLight) o.dispose?.(); });
    for (const m of Object.values(this.mats)) m.dispose(); for (const t of this.tex) t.dispose();
    this.group.removeFromParent(); this.group.clear(); this.upd.length = 0; this.shoot.length = 0;
  }
}

/* ---------------------------------------------------------------- court */
const FW = 22.8, FH = 36.8; // painted slab: court plus apron
function buildFloor(k, o) {
  const S = k.n(44, 64, 88), W = Math.round(FW * S), H = Math.round(FH * S), R = rng(5);
  const [c, g] = canvas(W, H), rs = 0.5, [rc, rg] = canvas(W * rs, H * rs);
  const met = (x, s) => x.setTransform(S * s, 0, 0, S * s, W * s / 2, H * s / 2); met(g, 1); met(rg, rs);
  const both = (f) => f(g);
  rg.fillStyle = '#5a5a5a'; rg.fillRect(-FW / 2, -FH / 2, FW, FH);
  if (o.kind !== 'panel') { // planks
    const pw = 0.15; for (let i = 0; i < FW / pw; i++) { let z = -FH / 2 - R() * 2.4; const x = -FW / 2 + i * pw; while (z < FH / 2) { const L = 1.2 + R() * 1.8; const col = o.wood[floor(R() * o.wood.length)]; g.fillStyle = col; g.fillRect(x, z, pw + 0.01, L); g.fillStyle = `rgba(${R() > 0.5 ? '255,235,190' : '40,10,0'},${R() * 0.1})`; g.fillRect(x, z, pw, L);
      if (k.qi) { g.strokeStyle = `rgba(60,22,6,${0.05 + R() * 0.09})`; g.lineWidth = 0.008; for (let q = 0; q < 3; q++) { const gx = x + R() * pw; g.beginPath(); g.moveTo(gx, z); g.bezierCurveTo(gx + (R() - 0.5) * 0.06, z + L * 0.3, gx + (R() - 0.5) * 0.06, z + L * 0.6, gx, z + L); g.stroke(); } }
      g.fillStyle = 'rgba(30,8,2,.42)'; g.fillRect(x, z, pw, 0.012); const v = 78 + R() * 44; rg.fillStyle = `rgb(${v},${v},${v})`; rg.fillRect(x, z, pw, L); z += L; } g.fillStyle = 'rgba(30,8,2,.38)'; g.fillRect(x, -FH / 2, 0.011, FH); }
  } else { // cast panels
    for (let i = 0; i < 12; i++) for (let j = 0; j < 20; j++) { const x = -FW / 2 + i * 1.9, z = -FH / 2 + j * 1.84; g.fillStyle = o.wood[floor(R() * o.wood.length)]; g.fillRect(x, z, 1.92, 1.86); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, z, 1.9, 0.025); g.fillRect(x, z, 0.025, 1.84); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(x + 0.025, z + 0.025, 1.86, 0.02); g.fillStyle = 'rgba(0,0,0,.4)'; for (const [a, b] of [[0.12, 0.12], [1.78, 0.12], [0.12, 1.72], [1.78, 1.72]]) { g.beginPath(); g.arc(x + a, z + b, 0.03, 0, TAU); g.fill(); } const v = 70 + R() * 60; rg.fillStyle = `rgb(${v},${v},${v})`; rg.fillRect(x, z, 1.9, 1.84); }
  }
  // emissive layer for neon floors
  let ec = null, eg = null; if (o.neon) { [ec, eg] = canvas(W * rs, H * rs); eg.fillStyle = '#000'; eg.fillRect(0, 0, W, H); met(eg, rs); }
  const fillBoth = (col, f, al = 1, ro = 62) => { g.globalAlpha = al; g.fillStyle = col; f(g); g.fill(); g.globalAlpha = 1; rg.fillStyle = `rgb(${ro},${ro},${ro})`; rg.globalAlpha = 0.75; f(rg); rg.fill(); rg.globalAlpha = 1; };
  const rect = (x, z, w, h) => (q) => { q.beginPath(); q.rect(x, z, w, h); };
  // apron
  fillBoth(o.apron, (q) => { q.beginPath(); q.rect(-FW / 2, -FH / 2, FW, FH); q.rect(8, -15, -16, 30); }, o.apronA ?? 0.93, 70);
  g.save(); g.beginPath(); g.rect(-FW / 2, -FH / 2, FW, FH); g.rect(8, -15, -16, 30); g.clip('evenodd'); o.apronArt?.(g, R); g.restore();
  o.paint?.(g);
  // painted keys + centre circle + arc tint
  const arcPath = (q, s, close) => { q.beginPath(); q.moveTo(-6.6, s * 15); q.lineTo(-6.6, s * (13.2 - 1.415)); const a = atan2(1.415, 6.6); if (s > 0) q.arc(0, 13.2, 6.75, PI + a, TAU - a); else q.arc(0, -13.2, 6.75, PI - a, a, true); q.lineTo(6.6, s * 15); if (close) q.closePath(); };
  for (const s of [-1, 1]) { fillBoth(o.arc, (q) => arcPath(q, s, true), o.arcA ?? 0.5, 74); fillBoth(o.key, rect(-2.45, s > 0 ? 9.2 : -15, 4.9, 5.8), o.keyA ?? 0.95, 56); }
  if (o.rays) { g.save(); g.beginPath(); g.arc(0, 0, 4.6, 0, TAU); g.clip(); for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? o.rays[0] : o.rays[1]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 5, i * TAU / 24, (i + 1) * TAU / 24); g.fill(); } g.restore(); }
  fillBoth(o.centre, (q) => { q.beginPath(); q.arc(0, 0, 2.6, 0, TAU); }, 0.97, 52);
  // lines
  const strokes = (q, col, w) => { q.strokeStyle = col; q.lineWidth = w; q.lineCap = 'butt'; const st = (f) => { q.beginPath(); f(); q.stroke(); };
    st(() => q.rect(-8, -15, 16, 30)); st(() => { q.moveTo(-8, 0); q.lineTo(-2.6, 0); q.moveTo(2.6, 0); q.lineTo(8, 0); }); st(() => q.arc(0, 0, 2.6, 0, TAU));
    for (const s of [-1, 1]) { arcPath(q, s); q.stroke(); st(() => q.rect(-2.45, s > 0 ? 9.2 : -15, 4.9, 5.8)); st(() => q.arc(0, s * 9.2, 1.8, s > 0 ? PI : 0, s > 0 ? TAU : PI)); q.setLineDash([0.35, 0.3]); st(() => q.arc(0, s * 9.2, 1.8, s > 0 ? 0 : PI, s > 0 ? PI : TAU)); q.setLineDash([]);
      st(() => { q.arc(0, s * 13.2, 1.25, s > 0 ? PI : 0, s > 0 ? TAU : PI); }); st(() => { q.moveTo(-0.9, s * 13.55); q.lineTo(0.9, s * 13.55); }); for (const d of [0.9, 1.75, 2.6, 3.45]) for (const x of [-1, 1]) st(() => { q.moveTo(x * 2.45, s * (15 - 1.2 - d * 0.9)); q.lineTo(x * 2.72, s * (15 - 1.2 - d * 0.9)); }); } };
  if (o.lineGlow) { g.save(); g.shadowColor = o.lineGlow; g.shadowBlur = S * 0.25; strokes(g, o.line, 0.075); g.restore(); }
  strokes(g, o.line, 0.075); strokes(rg, '#404040', 0.075);
  if (eg) { eg.save(); eg.shadowColor = o.neon; eg.shadowBlur = S * 0.16; strokes(eg, o.neon, 0.075); eg.restore(); }
  if(o.logo)o.logo(g);else{
  drawSkull(g, 0, 0.1, 1.75, o.skull); if (eg) { eg.globalAlpha = 0.1; drawSkull(eg, 0, 0.1, 1.75, o.skull); eg.globalAlpha = 1; }
  for (const s of [-1, 1]) drawSkull(g, 0, s * 11.4, 0.85, { ...o.skull, back: false });
  }
  // lettering
  const word = (q, t, x, z, size, col, rot = 0, sp = 0, outline) => { q.save(); q.translate(x, z); q.rotate(rot); q.font = `${size}px ${FONT}`; if ('letterSpacing' in q) q.letterSpacing = `${sp}px`; q.textAlign = 'center'; q.textBaseline = 'middle'; if (outline) { q.strokeStyle = outline; q.lineWidth = size * 0.14; q.lineJoin = 'round'; q.strokeText(t, 0, 0); } q.fillStyle = col; q.fillText(t, 0, 0); q.restore(); };
  for (const q of eg ? [g, eg] : [g]) { const a = q === eg ? 0.38 : 1; q.globalAlpha = a; word(q, o.title||'FULL COURT CARNAGE', 0, -16.55, 1.75, o.text, 0, 0.12, o.textO); word(q, o.title||'FULL COURT CARNAGE', 0, 16.55, 1.75, o.text, PI, 0.12, o.textO); word(q, o.side[0], -9.7, 0, 1.5, o.text, PI / 2, 0.14, o.textO); word(q, o.side[1], 9.7, 0, 1.5, o.text, -PI / 2, 0.14, o.textO); q.globalAlpha = 1; }
  // wear: scuffs, big shoe prints, sneaker streaks
  for (let i = 0; i < 160; i++) { const x = (R() - 0.5) * 18, z = (R() - 0.5) * 32, l = 0.2 + R() * 0.8, a = R() * TAU; g.strokeStyle = `rgba(20,8,10,${0.04 + R() * 0.08})`; g.lineWidth = 0.02 + R() * 0.03; g.beginPath(); g.moveTo(x, z); g.quadraticCurveTo(x + cos(a) * l * 0.5 + 0.1, z + sin(a) * l * 0.5, x + cos(a) * l, z + sin(a) * l); g.stroke(); rg.strokeStyle = 'rgba(190,190,190,.35)'; rg.lineWidth = 0.05; rg.beginPath(); rg.moveTo(x, z); rg.lineTo(x + cos(a) * l, z + sin(a) * l); rg.stroke(); }
  for (let i = 0; i < 70; i++) { const x = (R() - 0.5) * 20, z = (R() - 0.5) * 32, r = 0.6 + R() * 2; const gr = rg.createRadialGradient(x, z, 0, x, z, r); const v = R() > 0.5 ? 230 : 0; gr.addColorStop(0, `rgba(${v},${v},${v},.16)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); rg.fillStyle = gr; rg.fillRect(x - r, z - r, r * 2, r * 2); }
  if (o.dust) for (let i = 0; i < 90; i++) { const e = R() * TAU, x = cos(e) * (9 + R() * 3), z = sin(e) * (15 + R() * 4), r = 0.5 + R() * 2.2; const gr = g.createRadialGradient(x, z, 0, x, z, r); gr.addColorStop(0, o.dust); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, z - r, r * 2, r * 2); }
  // plank normal tile
  const [nc, ng] = canvas(256, 256), id = ng.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const p = (x % 32) / 32, e = o.kind === 'panel' ? 0 : (p < 0.1 ? -1 : p > 0.9 ? 1 : (p - 0.5) * 0.12) * 0.5, n = (vn(x * 0.35, y * 0.05) - 0.5) * 0.09, i = (y * 256 + x) * 4; id.data[i] = 128 + (e + n) * 110; id.data[i + 1] = 128 + (vn(x * 0.05, y * 0.06) - 0.5) * 9; id.data[i + 2] = 252; id.data[i + 3] = 255; }
  ng.putImageData(id, 0, 0);
  const m = new THREE.MeshStandardMaterial({ map: k.texture(c, { aniso: 16 }), roughnessMap: k.texture(rc, { srgb: false }), normalMap: k.texture(nc, { srgb: false, repeat: [19, 15] }), envMap: k.env, envMapIntensity: o.envI ?? 1, roughness: o.rough ?? 0.72, metalness: 0.0 });
  m.normalScale.set(0.35, 0.35); m.color.setScalar(o.tone ?? 0.8);
  m.onBeforeCompile = (s) => {
    // Trace the reflected view ray to the overhead light banks through the plank normals.
    const panels=k.qi===0?'':`
      vec3 beam=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      vec3 wp=(-vViewPosition * mat3(viewMatrix))+cameraPosition;
      vec2 ceiling=wp.xz+beam.xz*(11.-wp.y)/max(.08,beam.y);
      vec2 panel=max(abs(abs(ceiling)-vec2(6.,9.))-vec2(2.8,.32),vec2(0.));
      vec3 tint=mix(vec3(.24,.8,.95),vec3(1.,.48,.26),smoothstep(-2.,2.,ceiling.y));
      reflectedLight.indirectSpecular+=tint*.32*(1.-roughnessFactor)*exp(-.35*dot(panel,panel));`;
    s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.directSpecular=min(reflectedLight.directSpecular*.5,vec3(.45));
      reflectedLight.indirectSpecular=min(reflectedLight.indirectSpecular,vec3(.4));`+panels);
  };
  if (ec) { m.emissiveMap = k.texture(ec); m.emissive.set('#ffffff'); m.emissiveIntensity = o.neonK ?? 1.6; k.upd.push((t, dt, I) => { m.emissiveIntensity = (o.neonK ?? 1.6) * (0.85 + 0.12 * sin(t * 3.2) + I * 0.35); }); }
  const ge = new THREE.PlaneGeometry(FW, FH); ge.rotateX(-PI / 2); const me = new THREE.Mesh(ge, m); me.receiveShadow = true; me.name = 'court'; k.group.add(me);
  // slab edge trim
  for (const s of [-1, 1]) { k.stat.box(0.22, 0.12, FH + 0.4, o.trim, [s * (FW / 2 + 0.1), 0, 0], 0, { m: 'gloss' }); k.stat.box(FW + 0.4, 0.12, 0.22, o.trim, [0, 0, s * (FH / 2 + 0.1)], 0, { m: 'gloss' }); }
  return me;
}

/* -------------------------------------------------- rounded rect helpers */
function rrPath(hx, hz, r, step = 1) { // counter-clockwise loop of {x,z,nx,nz,l}
  const P = [], push = (x, z, nx, nz) => P.push({ x, z, nx, nz });
  const seg = (x0, z0, x1, z1, nx, nz) => { const n = max(1, Math.round(hypot(x1 - x0, z1 - z0) / step)); for (let i = 0; i < n; i++) push(lerp(x0, x1, i / n), lerp(z0, z1, i / n), nx, nz); };
  const arc = (cx, cz, a0) => { const n = max(3, Math.round(r * PI / 2 / step)); for (let i = 0; i < n; i++) { const a = a0 + i / n * PI / 2; push(cx + cos(a) * r, cz + sin(a) * r, cos(a), sin(a)); } };
  seg(hx, -hz + r, hx, hz - r, 1, 0); arc(hx - r, hz - r, 0); seg(hx - r, hz, -hx + r, hz, 0, 1); arc(-hx + r, hz - r, PI / 2); seg(-hx, hz - r, -hx, -hz + r, -1, 0); arc(-hx + r, -hz + r, PI); seg(-hx + r, -hz, hx - r, -hz, 0, -1); arc(hx - r, -hz + r, PI * 1.5);
  let l = 0; P.forEach((p, i) => { p.l = l; const q = P[(i + 1) % P.length]; l += hypot(q.x - p.x, q.z - p.z); }); P.len = l; return P;
}
// sweep a stepped profile [[offset, y, colour],...] round the court; colour belongs to the segment that starts there
function ringSweep(b, hx, hz, r, prof, o = {}) {
  const path = rrPath(hx, hz, r, o.step || 3), n = path.length;
  for (let s = 0; s < prof.length - 1; s++) { const [o0, y0, c] = prof[s], [o1, y1] = prof[s + 1]; if (!c) continue; const T = [];
    for (let i = 0; i < n; i++) { const p = path[i], q = path[(i + 1) % n]; if (o.skip?.(p)) continue; const a = [p.x + p.nx * o0, y0, p.z + p.nz * o0], B = [q.x + q.nx * o0, y0, q.z + q.nz * o0], C = [q.x + q.nx * o1, y1, q.z + q.nz * o1], D = [p.x + p.nx * o1, y1, p.z + p.nz * o1]; T.push(a, B, C, a, C, D); }
    b.tri(T, c, o.o); }
}
// courtside board that scrolls jokes; gaps leave room for clown doors
function ledRing(k, texts, gaps, { hx = 11.75, hz = 18.75, r = 1.6, h = 0.9, y = 0.06, bg = '#0a0614', cols = ['#ffd23e', '#ff4d7d', '#4de3ff', '#9dff57'], speed = 0.03, k: gain = 1.5, frame = '#2a1b38', glow = '#ff2f6e', lit = true, font = FONT, extra } = {}) {
  const W = 4096, H = 160, [c, g] = canvas(W, H); g.fillStyle = bg; g.fillRect(0, 0, W, H); extra?.(g, W, H); g.font = `${H * 0.7}px ${font}`; g.textBaseline = 'middle';
  let x = 30, i = 0; const wid = texts.map((t) => g.measureText(t).width + 320), tot = wid.reduce((a, b) => a + b, 0), sc = W / tot; g.save(); g.scale(sc, 1);
  texts.forEach((t, j) => { g.fillStyle = cols[i++ % cols.length]; if (lit) { g.shadowColor = g.fillStyle; g.shadowBlur = 14; } g.fillText(t, x, H * 0.54); g.shadowBlur = 0; g.save(); g.scale(1 / sc, 1); drawSkull(g, (x + wid[j] - 175) * sc, H * 0.55, H * 0.36, { back: false }); g.restore(); x += wid[j]; }); g.restore();
  if (lit) { g.fillStyle = 'rgba(0,0,0,.32)'; for (let q = 0; q < W; q += 5) g.fillRect(q, 0, 1.4, H); for (let q = 0; q < H; q += 5) g.fillRect(0, q, W, 1.4); }
  const tx = k.texture(c, { wrap: true, aniso: 8 }); const path = rrPath(hx, hz, r, 0.5), n = path.length, P = [], U = [], I = [], rep = Math.round(path.len / 34);
  const open = (p) => gaps.some((q) => hypot(p.x - q.x, p.z - q.z) < q.w); let v = 0; const b = k.stat;
  for (let j = 0; j < n; j++) { const p = path[j], q = path[(j + 1) % n], po = open(p), qo = open(q); if (po && qo) continue; if (po !== qo) { const e = po ? q : p; b.box(0.2, h + 0.25, 0.2, glow, [e.x + e.nx * 0.08, y + (h + 0.25) / 2, e.z + e.nz * 0.08], 0, { m: lit ? 'glow' : 'matte', mul: lit ? 1.2 : 1 }); if (po || qo) { if (po) continue; } }
    const u0 = p.l / path.len * rep, u1 = (p.l + hypot(q.x - p.x, q.z - p.z)) / path.len * rep; P.push(p.x, y, p.z, q.x, y, q.z, q.x, y + h, q.z, p.x, y + h, p.z); U.push(u0, 0, u1, 0, u1, 1, u0, 1); I.push(v, v + 2, v + 1, v, v + 3, v + 2, v, v + 1, v + 2, v, v + 2, v + 3); v += 4;
    const th = 0.16, c1 = [p.x, p.z], c2 = [q.x, q.z], d1 = [p.x + p.nx * th, p.z + p.nz * th], d2 = [q.x + q.nx * th, q.z + q.nz * th], Y = y + h; b.tri([[c1[0], Y, c1[1]], [d1[0], Y, d1[1]], [d2[0], Y, d2[1]], [c1[0], Y, c1[1]], [d2[0], Y, d2[1]], [c2[0], Y, c2[1]]], frame, { m: 'two' }); b.tri([[d1[0], 0, d1[1]], [d2[0], Y, d2[1]], [d1[0], Y, d1[1]], [d1[0], 0, d1[1]], [d2[0], 0, d2[1]], [d2[0], Y, d2[1]]], frame, { m: 'two' }); }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); ge.setIndex(I); ge.computeVertexNormals();
  const m = lit ? new THREE.MeshBasicMaterial({ map: tx }) : new THREE.MeshStandardMaterial({ map: tx, roughness: 0.85, side: THREE.DoubleSide }); if (lit) m.color.setScalar(gain); k.group.add(new THREE.Mesh(ge, m));
  if (lit) k.upd.push((t) => { tx.offset.x = (t * speed) % 1; });
}
// swirling clown doors. list: [{x,z,ry,s}]
function portals(k, list, cA, cB, frame, bulb) {
  const sh = new THREE.Shape(); sh.moveTo(-1.05, 0 - 1.3); sh.lineTo(1.05, -1.3); sh.lineTo(1.05, 0.35); sh.absarc(0, 0.35, 1.05, 0, PI); sh.lineTo(-1.05, -1.3);
  const m = new THREE.ShaderMaterial({ uniforms: { uT: k.uT, uA: { value: new V3(...lin(cA)) }, uB: { value: new V3(...lin(cB)) } }, vertexShader: SPIRAL_VS, fragmentShader: SPIRAL_FS, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(new THREE.ShapeGeometry(sh, 16), m, list.length); k.group.add(im);
  list.forEach((p, i) => { const s = p.s || 1; _m.makeRotationY(p.ry); _m.scale(_s.set(s, s, s)); _m.setPosition(p.x, (p.y || 0) + 1.35 * s, p.z); im.setMatrixAt(i, _m); const pre = _m.clone(), b = k.stat;
    for (const q of [-1, 1]) { b.box(0.34, 1.85, 0.5, frame, [q * 1.22, -0.45, 0], 0, { m: 'gloss', pre }); b.box(0.5, 0.2, 0.62, bulb, [q * 1.22, -1.28, 0], 0, { pre }); }
    b.tor(1.22, 0.17, frame, [0, 0.4, 0], 0, { arc: PI, m: 'gloss', pre, ts: 8 }); b.box(2.1, 2.5, 0.1, '#050308', [0, -0.1, -0.2], 0, { pre }); b.sph(0.3, '#ff2036', [0, 1.75, 0.1], undefined, { m: 'gloss', pre }); for (const q of [-1, 1]) { b.sph(0.2, '#fff', [q * 0.3, 2.08, 0.05], undefined, { m: 'gloss', pre }); b.sph(0.09, '#120818', [q * 0.3, 2.1, 0.2], undefined, { pre }); }
    for (let j = 0; j <= 14; j++) { const a = j / 14 * PI, y = 0.4 + sin(a) * 1.22, x = cos(a) * 1.22; _v.set(x, y, 0.24).applyMatrix4(pre); k.glow(_v.x, _v.y, _v.z, bulb, 0.3, 6, j * 1.05); } for (const q of [-1, 1]) for (let j = 0; j < 4; j++) { _v.set(q * 1.22, -1 + j * 0.4, 0.28).applyMatrix4(pre); k.glow(_v.x, _v.y, _v.z, bulb, 0.3, 6, j * 1.05); } });
}

/* ------------------------------------------------------------ jumbotron */
function makeBoard(k, title, pal = {}) {
  const W = 1024, H = 512, [c, g] = canvas(W, H), t = k.texture(c, { aniso: 4 }); const mat = new THREE.MeshBasicMaterial({ map: t }); mat.color.setScalar(pal.k ?? 1.35);
  const st = { h: 0, a: 0, clk: '2:00', q: 1, msg: 'WELCOME. PLEASE REMAIN TERRIFIED.', flash: 0, dirty: true }; const A = pal.a || '#38e1ff', B = pal.b || '#ff3d6b', Y = pal.y || '#ffd23e';
  const fit = (s, x, y, mw, fs, col, gl) => { g.font = `${fs}px ${FONT}`; const w = g.measureText(s).width; if (w > mw) g.font = `${fs * mw / w}px ${FONT}`; g.fillStyle = col; g.shadowColor = gl || col; g.shadowBlur = 22; g.fillText(s, x, y); g.shadowBlur = 0; };
  const paint = () => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, pal.bg0 || '#1b0c36'); bg.addColorStop(1, pal.bg1 || '#07040f'); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (st.flash > 0) {
      g.save(); g.translate(W / 2, H / 2); for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.04)' : (i % 4 ? A : B) + '55'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 700, i * TAU / 20, (i + 1) * TAU / 20); g.fill(); } g.restore();
      const words = st.msg.split(' '), lines = ['']; for (const w of words) { if ((lines.at(-1) + ' ' + w).length > max(12, st.msg.length / 3)) lines.push(w); else lines[lines.length - 1] = (lines.at(-1) + ' ' + w).trim(); }
      const L = lines.filter(Boolean), lh = min(200, 430 / L.length); L.forEach((s, i) => fit(s, W / 2, H / 2 + (i - (L.length - 1) / 2) * lh, W - 90, lh * 0.92, i % 2 ? Y : '#ffffff', B));
    } else {
      fit(title, W / 2, 42, W - 260, 50, Y); drawSkull(g, 62, 48, 34, { back: false }); drawSkull(g, W - 62, 48, 34, { back: false });
      for (const [x, n, s, col] of [[185, 'YOU', st.h, A], [W - 185, 'CLOWNS', st.a, B]]) { g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.roundRect(x - 155, 92, 310, 300, 26); g.fill(); g.strokeStyle = col; g.lineWidth = 6; g.shadowColor = col; g.shadowBlur = 18; g.stroke(); g.shadowBlur = 0; fit(n, x, 128, 280, 54, '#ffffff', col); fit(String(s), x, 272, 285, 226, col); }
      fit(String(st.clk), W / 2, 205, 270, 128, Y); fit(typeof st.q === 'number' ? (st.q > 4 ? 'OVERTIME' : 'QUARTER') : 'PERIOD', W / 2, 300, 250, 40, '#ffffff', A);
      for (let i = 1; i <= 4; i++) { g.beginPath(); g.arc(W / 2 - 84 + (i - 1) * 56, 356, 17, 0, TAU); g.fillStyle = i <= (+st.q || 0) ? B : '#2a1c44'; g.shadowColor = B; g.shadowBlur = i <= (+st.q || 0) ? 16 : 0; g.fill(); g.shadowBlur = 0; }
      g.fillStyle = B + '40'; g.fillRect(0, 418, W, 94); fit(st.msg, W / 2, 467, W - 50, 56, '#ffffff', B);
    }
    g.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < W; i += 4) g.fillRect(i, 0, 1.2, H); for (let i = 0; i < H; i += 4) g.fillRect(0, i, W, 1.2); t.needsUpdate = true;
  };
  paint(); st.dirty = false;
  k.upd.push((tt, dt) => { if (st.flash > 0) { st.flash -= dt; if (st.flash <= 0) st.dirty = true; } if (st.dirty) { st.dirty = false; paint(); } });
  const clockStr = (x) => typeof x === 'number' && isFinite(x) ? `${floor(max(0, x) / 60)}:${String(floor(max(0, x) % 60)).padStart(2, '0')}` : String(x ?? '');
  return { mat, tex: t, setScore: (h, a, clk, q) => { const s = clockStr(clk); if (st.h !== h || st.a !== a || st.clk !== s || st.q !== q) { st.h = h; st.a = a; st.clk = s; st.q = q ?? st.q; if (st.flash <= 0) st.dirty = true; } }, setText: (s) => { s = String(s ?? '').toUpperCase(); if (s === st.msg && st.flash > 0) return; st.msg = s; st.flash = s ? 3.2 : 0; st.dirty = true; } };
}
function boardMesh(k, board, w, h, pos, ry = 0, parent = k.group, rx = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), board.mat); m.position.set(...pos); m.rotation.set(rx, ry, 0, 'YXZ'); parent.add(m); return m; }
function bulbFrame(k, w, h, pos, ry, col, n = 26, size = 0.42) { const c = cos(ry), s = sin(ry), put = (x, y, i) => k.glow(pos[0] + x * c + 0.12 * s, pos[1] + y, pos[2] - x * s + 0.12 * c, col, size, 5, i * 1.05); let i = 0; const st = 2 * (w + h) / (n * 2); for (let x = -w / 2; x <= w / 2; x += st) { put(x, h / 2, i); put(-x, -h / 2, i++); } for (let y = -h / 2 + st; y < h / 2; y += st) { put(w / 2, -y, i); put(-w / 2, y, i++); } }

/* ---------------------------------------------------------------- crowd */
function clownSeat(b, lod) {
  const T1 = { tint: 1, ao: 0.55 }, T2 = { tint: 2 };
  b.cyl(0.15, 0.29, 0.56, '#fff', [0, 0.28, 0], 0, { ...T1, seg: 6, open: 1 }); b.cone(0.3, 0.12, '#fff', [0, 0.58, 0], 0, { ...T2, seg: 7, open: 1 });
  b.sph(0.21, '#fff1e2', [0, 0.78, 0], [1, 1.08, 1], { seg: 7, vs: 5, ao: 0.85 }); for (const s of [-1, 1]) { b.ico(0.15, '#fff', [s * 0.23, 0.82, -0.02], s, T2); b.add(prim('oct'), '#120a18', [s * 0.08, 0.83, 0.185], 0, [0.035, 0.055, 0.03], { ao: 1 }); }
  b.add(prim('oct'), '#ff1b30', [0, 0.77, 0.23], 0, 0.062, { ao: 1 }); b.add(prim('oct'), '#c4102a', [0, 0.675, 0.185], 0, [0.1, 0.03, 0.03], { ao: 1 }); if (lod) b.cone(0.12, 0.26, '#fff', [0.03, 1.08, 0], [0, 0, -0.15], { ...T1, seg: 5, open: 1 });
  for (const s of [-1, 1]) { b.rod([s * 0.17, 0.5, 0.02], [s * 0.4, 0.86, 0.06], 0.055, '#fff', { ...T1, seg: 4, arm: 1 }); b.add(prim('oct'), '#fff', [s * 0.42, 0.9, 0.06], 0, 0.075, { arm: 1 }); }
}
function crowdMat(k) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, envMap: k.env, envMapIntensity: 0.6 });
  m.onBeforeCompile = (s) => { s.uniforms.uT = k.uT; s.uniforms.uCheer = k.uCheer; s.uniforms.uPlay=k.reaction;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aX; attribute vec3 aI; attribute vec3 aC1; attribute vec3 aC2; uniform float uT,uCheer; uniform vec4 uPlay;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb*=aX.x>1.5?aC2:(aX.x>.5?aC1:vec3(1.));')
      .replace('#include <begin_vertex>', `vec3 transformed=vec3(position); float wv=smoothstep(.72,1.,sin(aI.z*2.-uT*1.5)); float am=clamp(uCheer*aI.y+wv,0.,1.); float b=sin(uT*(5.+aI.y*3.)+aI.x);
        float dist = length(instanceMatrix[3].xz-uPlay.xy);
        float age = uPlay.z - dist*.021 - aI.y*.13;
        float pulse = smoothstep(0.,.22,age)*(1.-smoothstep(.48,1.65,age));
        float rise = pulse*max(uPlay.w,0.);
        float scatter = pulse*max(-uPlay.w,0.)*(1.-smoothstep(5.,21.,dist));
        am = max(am,rise);
        if(aX.y>.5){
          float angle=mix(2.65,.35+.4*sin(uT*7.+aI.x),am);
          float h=transformed.y-.5;
          transformed.y=.5+h*cos(angle);
          transformed.z+=h*sin(angle);
        }
        transformed.y+=max(b,0.)*.16*am+wv*.16+rise*.32*smoothstep(.0,.5,position.y);
        transformed.x+=sin(uT*1.7+aI.x)*.06*transformed.y;
        transformed.x+=scatter*sign(sin(aI.x))*(.32+.45*aI.y);
        transformed.z-=scatter*(.3+aI.y*.58);
        transformed.y+=scatter*(abs(b)*.23-.16*transformed.y);
        `); };
  return m;
}
function crowd(k, seats, geoFn, c1, c2, extraMat) {
  const b = new Batch(k, k.group, true); geoFn(b); const m = extraMat || crowdMat(k), n = seats.length, out = [];
  for (const g of Object.values(b.geos())) {
    const im = new THREE.InstancedMesh(g, m, n), A = new Float32Array(n * 3), C1 = new Float32Array(n * 3), C2 = new Float32Array(n * 3); const P1 = c1.map((x) => lin(x)), P2 = c2.map((x) => lin(x));
    seats.forEach((s, i) => { _m.makeRotationY(s.ry); _m.scale(_s.setScalar(s.s || 1)); _m.setPosition(s.x, s.y, s.z); im.setMatrixAt(i, _m); A.set([k.R() * TAU, k.R(), atan2(s.z, s.x)], i * 3); const f = 0.75 + k.R() * 0.4; C1.set(k.pick(P1).map((v) => v * f), i * 3); C2.set(k.pick(P2), i * 3); });
    g.setAttribute('aI', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('aC1', new THREE.InstancedBufferAttribute(C1, 3)); g.setAttribute('aC2', new THREE.InstancedBufferAttribute(C2, 3)); im.computeBoundingSphere(); k.group.add(im); out.push(im);
  }
  return out;
}

/* --------------------------------------------------- characters & props */
function clownFig(b, { c1 = '#ff3b5c', c2 = '#ffd23e', hair = '#ff7a1a', s = 1, y = 0, arms = 'up', legs = 'hang' } = {}) {
  const pre = new THREE.Matrix4().makeScale(s, s, s).setPosition(0, y, 0), G = { m: 'gloss', pre }, M = { pre };
  b.sph(0.34, c1, [0, 0.75, 0], [1, 1.2, 0.9], M); for (let i = 0; i < 3; i++) b.sph(0.07, c2, [0, 0.6 + i * 0.16, 0.31], undefined, { ...G, seg: 8, vs: 6 }); b.tor(0.27, 0.1, '#fff', [0, 1.15, 0], [PI / 2, 0, 0], { ...M, seg: 14 });
  b.sph(0.27, '#fff1e2', [0, 1.42, 0], [1, 1.1, 1], M); b.sph(0.1, '#ff1b30', [0, 1.4, 0.28], undefined, G); for (const q of [-1, 1]) { for (const [x, yy, z] of [[0.27, 1.5, -0.03], [0.34, 1.36, -0.05], [0.22, 1.66, -0.05]]) b.ico(0.15, hair, [q * x, yy, z], q, { ...M, d: 1 }); b.sph(0.05, '#120a18', [q * 0.1, 1.5, 0.24], [1, 1.5, 0.6], M); }
  b.sph(0.14, '#c4102a', [0, 1.28, 0.2], [1.2, 0.35, 0.5], M); b.cone(0.15, 0.34, c2, [0, 1.84, 0], 0, M); b.sph(0.06, '#fff', [0, 2.02, 0], undefined, M);
  const A = { up: [[0.3, 1.0, 0], [0.42, 1.9, 0]], out: [[0.3, 1.0, 0], [0.95, 1.15, 0]], fwd: [[0.3, 1.0, 0], [0.42, 1.0, 0.65]] }[arms], L = { hang: [[0.15, 0.4, 0], [0.2, -0.35, 0]], sit: [[0.15, 0.45, 0.1], [0.2, 0.4, 0.6]], back: [[0.15, 0.45, 0], [0.18, 0.35, -0.75]] }[legs];
  for (const q of [-1, 1]) { const f = (p) => [p[0] * q, p[1], p[2]]; b.rod(f(A[0]), f(A[1]), 0.1, c2, { ...M, seg: 7 }); b.sph(0.13, '#fff', f(A[1]), undefined, M); b.rod(f(L[0]), f(L[1]), 0.12, q > 0 ? c1 : c2, { ...M, seg: 7 }); b.sph(0.17, '#ff2036', [L[1][0] * q, L[1][1], L[1][2] + 0.12], [0.9, 0.7, 1.8], G); }
}
// Colossal clown face whose mouth is a doorway. Faces +z.
function clownGate(k, x, z, s, pal) {
  const g = k.grp(x, 0, z), b = k.batch(g), { skin = '#fff3e6', skin2 = '#d9b7c4', hair = '#ff5a1f', hair2 = '#c22a12', lip = '#ff1838', eyeC = '#18d8c4', hat = '#5b2bd6', hatB = '#ffd23e', in1 = '#ff5a1f' } = pal; g.scale.setScalar(s);
  b.sph(4.6, skin, [0, 4.9, 0], [1, 1.12, 0.36], { c2: skin2, seg: 36, vs: 24 });
  for (const q of [-1, 1]) { b.sph(1.15, '#ff8fa3', [q * 2.95, 3.6, 0.95], [1, 0.95, 0.4], { ao: 0.9 }); // cheeks
    for (const [hx, hy, r] of [[4.2, 6.9, 1.35], [5.1, 5.5, 1.5], [5.2, 3.8, 1.3], [4.6, 2.5, 1.05], [3.3, 8.1, 1.15], [4.4, 5.9, 1.4]]) b.ico(r, hair, [q * hx, hy, -0.5], [hx, hy, q], { d: 2, c2: hair2 });
    b.sph(1.12, eyeC, [q * 1.65, 6.4, 1.12], [0.92, 1.55, 0.3], { ao: 0.6, m: 'gloss' }); b.sph(0.86, '#ffffff', [q * 1.65, 6.3, 1.35], [1, 1.12, 0.45], { m: 'gloss', ao: 0.9 });
    b.tor(1.1, 0.2, hair2, [q * 1.7, 8.0, 1.15], [0, 0, q > 0 ? 0.2 : 0.42], { arc: PI * 0.8, ts: 8, s: [1, 0.55, 1] }); }
  b.sph(0.95, '#ff1530', [0, 5.0, 2.0], undefined, { m: 'gloss', c2: '#b0061f', seg: 24, vs: 18 });
  // mouth
  b.tor(2.45, 0.5, lip, [0, 2.0, 1.5], 0, { m: 'gloss', s: [1.16, 0.86, 1], ts: 10, seg: 44, ao: 0.6 }); b.add(prim('disc', 40), '#1a0208', [0, 2.0, 1.44], 0, [2.8, 2.1, 1], { m: 'glow', ao: 1 });
  for (let i = 0; i < 5; i++) b.add(prim('ring', 0.72, 32), in1, [0, 1.75 - i * 0.05, 1.46 + i * 0.012], 0, [2.7 - i * 0.55, 2.0 - i * 0.42, 1], { m: 'glow', mul: 0.9 * pow(0.55, i), ao: 0.25 });
  for (let i = -4; i <= 4; i++) b.box(0.46, 0.62 - abs(i) * 0.05, 0.22, '#fffbe8', [i * 0.52, 3.92 - i * i * 0.062, 1.72], [0, 0, -i * 0.05], { m: 'gloss', ao: 0.8 });
  b.sph(1.6, '#e0204a', [0, 0.02, 2.2], [1, 0.06, 1.7], { m: 'gloss', ao: 0.9 });
  // hat
  b.cyl(1.0, 1.5, 0.35, hatB, [0.7, 10.05, 0], [0, 0, -0.16], { m: 'gloss', seg: 24 }); b.cone(1.25, 2.9, hat, [1.0, 11.6, 0], [0, 0, -0.16], { seg: 20, c2: '#2a0f7a' }); b.sph(0.42, hatB, [1.27, 13.05, 0], undefined, { m: 'glow', mul: 1.6 });
  b.build();
  const eyes = [-1, 1].map((q) => { const e = k.grp(q * 1.65, 6.3, 1.72, 0, g), eb = k.batch(e); eb.sph(0.4, eyeC, [0, 0, 0], [1, 1, 0.2], { m: 'glow', mul: 1.5 }); eb.sph(0.24, '#0a0410', [0, 0, 0.08], [1, 1.25, 0.2], { m: 'gloss' }); eb.sph(0.08, '#fff', [0.12, 0.14, 0.14], [1, 1, 0.3], { m: 'glow', mul: 2 }); eb.build(); return e; });
  const G = { P: [], C: [], S: [] }; for (let i = 0; i < 34; i++) { const a = i / 34 * TAU; if (sin(a) < -0.8) continue; k.glow(cos(a) * 2.95, 2.0 + sin(a) * 2.2, 2.02, '#ffe9a8', 0.42 * s, 7, i * 1.05, G); } k.points(G, g);
  let hurt = 0; k.upd.push((t, dt) => { hurt = max(0, hurt - dt); const lx = hurt > 0 ? sin(t * 14) * 0.32 : sin(t * 0.7) * 0.34, ly = hurt > 0 ? cos(t * 14) * 0.32 : sin(t * 0.43) * 0.16 - 0.12; for (const e of eyes) { e.position.y = 6.3 + ly; e.scale.setScalar(hurt > 0 ? 1.35 : 1); } eyes[0].position.x = -1.65 + lx; eyes[1].position.x = 1.65 + lx; g.rotation.z = hurt > 0 ? sin(t * 30) * 0.012 * hurt : 0; });
  return { group: g, hurt: () => { hurt = 1.6; } };
}
function stripedPole(b, x, z, h, r, c1, c2, seg = 1.1) { const n = Math.round(h / seg); for (let i = 0; i < n; i++) b.cyl(r, r, h / n, i % 2 ? c1 : c2, [x, (i + 0.5) * h / n, z], 0, { seg: 14, open: 1, ao: 0.92, m: 'gloss' }); b.cyl(r * 1.7, r * 2, 0.5, '#d9a531', [x, 0.25, z], 0, { m: 'metal', seg: 14 }); }

/* ---------------------------------------------------------------- lights */
function lights(k, o) {
  const hemi = new THREE.HemisphereLight(o.hemi[0], o.hemi[1], o.hemi[2] * 0.62); k.group.add(hemi);
  const sun = new THREE.DirectionalLight(o.sun.c, o.sun.i); sun.position.set(...o.sun.p); sun.target.position.set(0, 0, 0); sun.castShadow = true; const s = k.n(1024, 1536, 2048); sun.shadow.mapSize.set(s, s);
  const sc = sun.shadow.camera, L = sun.position.length(); sc.left = -19; sc.right = 19; sc.top = 19; sc.bottom = -19; sc.near = max(1, L - 32); sc.far = L + 26; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; k.group.add(sun, sun.target);
  const pts = (o.pts || []).map(([c, i, p, d = 60]) => { const l = new THREE.PointLight(c, i * 0.15, d, 1.6); l.position.set(...p); k.group.add(l); return l; });
  return { hemi, sun, pts };
}
const SPAWNS = () => [[-10.6, -9], [10.6, -9], [-10.6, 0], [10.6, 0], [-10.6, 9], [10.6, 9], [0, -17.4], [-2, -17.2], [2, -17.2], [-6, 17.4], [6, 17.4]].map(([x, z]) => new V3(x, 0, z));
const DOORS = [{ x: -11.95, z: -9, ry: PI / 2 }, { x: 11.95, z: -9, ry: -PI / 2 }, { x: -11.95, z: 0, ry: PI / 2 }, { x: 11.95, z: 0, ry: -PI / 2 }, { x: -11.95, z: 9, ry: PI / 2 }, { x: 11.95, z: 9, ry: -PI / 2 }, { x: -6, z: 18.95, ry: PI }, { x: 6, z: 18.95, ry: PI }];
const GAPS = DOORS.map((d) => ({ x: d.x, z: d.z, w: 1.4 })); const FARGAP = { x: 0, z: -18.75, w: 3.4 };

/* =============================================================== BIGTOP */
function bigtop(k) {
  const g = k.group, b = k.stat, R = k.R;
  k.makeEnv([[-1, '#3a1408', 0.5], [-0.05, '#5a1a18', 0.8], [0.25, '#8a2a22', 0.9], [1, '#3a1020', 0.7]], [{ d: [0, 0.5, -1], c: '#ffd9a0', i: 7, k: 40 }, { d: [1, 0.55, -0.4], c: '#ffb0d0', i: 9, k: 90 }, { d: [-1, 0.55, -0.4], c: '#a0d8ff', i: 9, k: 90 }, { d: [0.5, 0.6, 1], c: '#ffe0b0', i: 9, k: 90 }, { d: [-0.5, 0.6, 1], c: '#ffe0b0', i: 9, k: 90 }, { d: [0.45, 0.42, -1], c: '#fff0d0', i: 14, k: 200 }, { d: [-0.45, 0.42, -1], c: '#fff0d0', i: 14, k: 200 }]);
  const fogC = '#2b0d1c',pal=k.id.startsWith('mad')?venues[+k.id.slice(3)]:null; k.sky(pal?{top:'#090a22',mid:pal[3],hor:pal[2],low:pal[3],stars:1,cloud:k.id==='mad9'?0:.35,cloudA:'#ffd6ac',cloudB:pal[3]}:{ top: '#16060f', mid: '#2b0d1c', hor: '#3a1220', low: '#1a0710' });
  const L = lights(k, pal?{
    hemi:['#fffaff',pal[3],1.42],sun:{c:[2,4,7,11].includes(+k.id.slice(3))?'#ffdbac':'#e6f4ff',i:1.86,p:[-9,21,13]},
    pts:[[pal[2],310,[0,9,-14],45],[pal[2],210,[-14,6,5],42],[pal[3],300,[14,7,-5],42],['#ffdeba',185,[0,10,17],46]]
  }:{ hemi: ['#ffd9b8', '#7a2c3c', 1.55], sun: { c: '#fff0d2', i: 2.0, p: [9, 26, 13] }, pts: [['#ff9a4a', 220, [0, 9, -14], 50], ['#ff4f8a', 260, [-17, 9, -4], 45], ['#46b8ff', 260, [17, 9, -4], 45], ['#ffb562', 220, [0, 10, 21], 50]] });
  buildFloor(k, pal?surface(+k.id.slice(3)):{ wood: ['#d99a55', '#e2a864', '#cf8d49', '#dba05c', '#e8b372', '#c98745'], apron: '#a3121f', arc: '#f7c56a', arcA: 0.22, key: '#c8152a', centre: '#1c3f9e', rays: ['rgba(200,21,42,.85)', 'rgba(255,240,210,.85)'], line: '#fffaf0', trim: '#e8b23a', text: '#ffe9b0', textO: '#5a0612', side: ['NO REFUNDS. NO SURVIVORS.', 'PLEASE DO NOT FEED THE REF'], skull: { eye: '#ffd23e' }, rough: 0.68, envI: 0.75, tone: 0.72,
    apronArt: (q) => { q.fillStyle = 'rgba(255,214,120,.9)'; const star = (x, y, r) => { q.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, rr = i % 2 ? r * 0.42 : r; q.lineTo(x + cos(a) * rr, y + sin(a) * rr); } q.fill(); }; for (let z = -17; z <= 17; z += 1.7) for (const s of [-1, 1]) star(s * 11, z, 0.2); for (let x = -10; x <= 10; x += 1.7) for (const s of [-1, 1]) star(x, s * 17.95, 0.2); } });
  if(k.id.startsWith('mad')){
    const i=+k.id.slice(3),[name,,c,bg]=venues[i]
    const plan=shell(k,i)
    const backdrop=k.grp()
    backdrop.scale.set(plan.width/11.3,k.place==null?1.25:3.8,Math.max(-plan.start,plan.end)/18)
    k.group=backdrop
    decorate(k,i,batch)
    landmarks(k,i,c,bg)
    k.group=g
    k.terrain=terrain(k,i)
    k.terrain.plan=plan
    const board=makeBoard(k,name.toUpperCase(),{a:c,b:'#ff4e69',y:'#ffd95a',bg0:bg,bg1:'#160921'})
    boardMesh(k,board,9,4.5,[0,10,-18],0,g,.15)
    boardMesh(k,board,9,4.5,[0,10,18],PI,g,.15)
    const seats=[]
    for(const s of [-1,1])for(let j=0;j<34;j++)seats.push({x:s*(plan.span(j-16,s).w+.6),y:.8,z:j-16,ry:-s*PI/2,s:1})
    crowd(k,seats,q=>clownSeat(q,1),[c,bg,'#fff6db','#eb3433'],[c,'#fff19c'])
    return {L,board,background:new THREE.Color(bg),fog:new THREE.FogExp2(bg,.014)}
  }
  // sawdust ground
  { const [c, q] = canvas(512, 512); q.fillStyle = '#7a4526'; q.fillRect(0, 0, 512, 512); for (let i = 0; i < 5000; i++) { q.fillStyle = `rgba(${R() > 0.5 ? '220,160,90' : '50,20,10'},.25)`; q.fillRect(R() * 512, R() * 512, 1 + R() * 3, 1 + R() * 2); } const ge = new THREE.CircleGeometry(46, 40); ge.rotateX(-PI / 2); const m = new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ map: k.texture(c, { repeat: [14, 14] }), roughness: 1 })); m.position.y = -0.05; g.add(m); }
  ledRing(k, ['HONK IF YOU CAN SMELL COTTON CANDY AND FEAR', 'BIG SHOE BANK: WE STEP ON DEBT', 'PIE INSURANCE. YOU WILL NEED IT', 'REGRET DOGS: 50% DOG, 50% REGRET', 'LOST CHILD AT BOOTH 4. HE IS WINNING'], [...GAPS, FARGAP], { frame: '#5a0c1c', glow: '#ffb01f', bg: '#12051a' });
  portals(k, DOORS, '#ff2348', '#ffd23e', '#c8152a', '#ffe08a');
  // stands
  const rows = 9, prof = [[2.1, 0, '#8c1322'], [2.1, 0.9, '#d8b070']]; for (let i = 0; i < rows; i++) { const o0 = 2.1 + i * 1.05, y = 0.9 + i * 0.66; prof[prof.length - 1][2] = i % 2 ? '#7a4a30' : '#8a5636'; prof.push([o0 + 1.05, y, i % 2 ? '#5a1020' : '#a01a2c']); prof.push([o0 + 1.05, y + 0.66, '#fff']); } prof.push([2.1 + rows * 1.05 + 1.2, 0.9 + rows * 0.66, '#3a0a14']); prof.push([2.1 + rows * 1.05 + 1.2, 0, '#000']);
  ringSweep(b, 11.4, 18.4, 3, prof, { step: 3 });
  // front of the stands: scalloped bunting + bulbs
  { const p = rrPath(13.45, 20.45, 3, 1.15); p.forEach((a, i) => { const n = p[(i + 1) % p.length]; b.tri([[a.x, 0.86, a.z], [n.x, 0.86, n.z], [(a.x + n.x) / 2, 0.3, (a.z + n.z) / 2]], ['#ffd23e', '#f7efe0', '#2b62d9'][i % 3], { m: 'two' }); k.glow(a.x - a.nx * 0.08, 0.93, a.z - a.nz * 0.08, '#ffcf70', 0.24, 4, i * 1.05); }); }
  const seats = [], gapS = k.n(1.45, 1.12, 0.92); for (let i = 0; i < rows; i++) { const o0 = 2.1 + i * 1.05 + 0.5, p = rrPath(11.4 + o0, 18.4 + o0, 3 + o0, gapS); for (const a of p) { const x = a.x, z = a.z; if (z < -17 && abs(x) < 7.6) continue; if (abs(x) > 12 && (abs(abs(z) - 14.6) < 0.55 || abs(abs(z) - 4.5) < 0.55)) continue; if (R() < 0.06) continue; seats.push({ x: x + k.r(-0.1, 0.1), y: 0.9 + i * 0.66, z: z + k.r(-0.1, 0.1), ry: atan2(-a.nx, -a.nz) + k.r(-0.25, 0.25), s: k.r(1.02, 1.25) }); } }
  crowd(k, seats, (q) => clownSeat(q, k.qi), ['#ff3b5c', '#ffd23e', '#2b7bff', '#3ddc84', '#b14dff', '#ff8a1f', '#ff6fb5', '#f5f0ff'], ['#ff5a1f', '#ffe03e', '#32d0ff', '#6dff6a', '#ff52b0', '#a35bff', '#ff2f3d']);
  // aisle steps glow
  for (const sx of [-1, 1]) for (const z of [-14.6, -4.5, 4.5, 14.6]) for (let i = 0; i < rows; i++) b.box(0.1, 0.05, 0.8, '#ffb347', [sx * (11.4 + 2.12 + i * 1.05), 0.93 + i * 0.66, z], 0, { m: 'glow', mul: 1.6 });
  // canopy
  { const [c, q] = canvas(1024, 512); for (let i = 0; i < 16; i++) { q.fillStyle = i % 2 ? '#f3dcc0' : '#c01425'; q.fillRect(i * 64, 0, 64, 512); const gr = q.createLinearGradient(i * 64, 0, i * 64 + 64, 0); gr.addColorStop(0, 'rgba(30,0,10,.5)'); gr.addColorStop(0.2, 'rgba(30,0,10,0)'); gr.addColorStop(0.8, 'rgba(255,220,160,.06)'); gr.addColorStop(1, 'rgba(30,0,10,.5)'); q.fillStyle = gr; q.fillRect(i * 64, 0, 64, 512); } const gr = q.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, 'rgba(18,2,12,.94)'); gr.addColorStop(0.35, 'rgba(30,2,14,.62)'); gr.addColorStop(0.8, 'rgba(60,6,16,.12)'); gr.addColorStop(1, 'rgba(255,170,80,.10)'); q.fillStyle = gr; q.fillRect(0, 0, 1024, 512);
    const P = []; for (let i = 0; i <= 14; i++) { const t = i / 14; P.push(new THREE.Vector2(lerp(38, 0.4, t), 13 + 21 * pow(t, 1.65))); } const tx = k.texture(c, { wrap: true }); tx.repeat.set(3, 1); const m = new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.34, roughness: 0.95, side: THREE.DoubleSide }); const me = new THREE.Mesh(new THREE.LatheGeometry(P, 72), m); me.scale.set(0.88, 1, 1); g.add(me);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(38, 38, 13.2, 72, 1, true), m); w.position.y = 6.5; w.scale.set(0.88, 1, 1); g.add(w);
    for (let i = 0; i < 96; i++) { const a = i / 96 * TAU, a2 = (i + 1) / 96 * TAU, r = 37.6, f = (t, y) => [cos(t) * r * 0.88, y, sin(t) * r]; const col = i % 2 ? '#f7e0bf' : '#d01a2c'; const T = []; for (let j = 0; j < 4; j++) { const u0 = lerp(a, a2, j / 4), u1 = lerp(a, a2, (j + 1) / 4), d = (v) => 13 - 0.5 - sin(v * PI) * 1.1; T.push(f(u0, 13.2), f(u1, d((j + 1) / 4)), f(u0, d(j / 4)), f(u0, 13.2), f(u1, 13.2), f(u1, d((j + 1) / 4))); } b.tri(T, col, { m: 'two' }); k.glow(...f(a, 12.35), '#ffc861', 0.5, 0, 0); } }
  // king poles, truss and strings
  const poles = [[-15.4, -22.4], [15.4, -22.4], [-15.4, 22.4], [15.4, 22.4]]; for (const [x, z] of poles) { stripedPole(b, x, z, 23, 0.34, '#c8152a', '#f7ead0', 1.3); b.ico(0.7, '#ffd23e', [x, 23.4, z], 0, { m: 'glow', mul: 1.8, d: 1 }); }
  const top = [0, 27, 0]; for (const [x, z] of poles) k.strand([x, 22, z], top, 1.5, 22, ['#ffd98a'], 0.5); k.strand([-15.4, 16, -22.4], [15.4, 16, -22.4], 2.2, 30, ['#ff5a7d', '#ffd23e', '#5ae0ff'], 0.55, 2.4); k.strand([-15.4, 16, 22.4], [15.4, 16, 22.4], 2.2, 30, ['#ff5a7d', '#ffd23e', '#5ae0ff'], 0.55, 2.4); for (const s of [-1, 1]) k.strand([s * 15.4, 17, -22.4], [s * 15.4, 17, 22.4], 2.6, 42, ['#ffd98a', '#ff9d5a'], 0.5);
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; if (i % 2) continue; k.strand([cos(a) * 33 * 0.98, 13.4, sin(a) * 37], [cos(a) * 3, 28, sin(a) * 3], 2.6, 20, ['#ffbd66'], 0.44); }
  { const Y = 15, hx = 14, hz = 20, t = '#6b6f86'; const ln = (a, B) => { const d = hypot(B[0] - a[0], B[1] - a[1]), n = Math.round(d / 1.2), ux = (B[0] - a[0]) / d, uz = (B[1] - a[1]) / d, px = -uz * 0.35, pz = ux * 0.35; for (const [ox, oy] of [[1, 0], [-1, 0], [0, -0.6]]) b.rod([a[0] + px * ox, Y + oy, a[1] + pz * ox], [B[0] + px * ox, Y + oy, B[1] + pz * ox], 0.05, t, { m: 'metal' }); for (let i = 0; i < n; i++) { const p = [a[0] + ux * d * i / n, a[1] + uz * d * i / n], q = [a[0] + ux * d * (i + 1) / n, a[1] + uz * d * (i + 1) / n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; for (const o of [-1, 1]) { b.rod([p[0] + px * o, Y, p[1] + pz * o], [m[0], Y - 0.6, m[1]], 0.028, t, { m: 'metal', seg: 3 }); b.rod([m[0], Y - 0.6, m[1]], [q[0] + px * o, Y, q[1] + pz * o], 0.028, t, { m: 'metal', seg: 3 }); } } };
    ln([-hx, -hz], [hx, -hz]); ln([hx, -hz], [hx, hz]); ln([hx, hz], [-hx, hz]); ln([-hx, hz], [-hx, -hz]);
    const cans = [[-hx, -12, '#ff5f9e'], [hx, -12, '#5ac8ff'], [-hx, 4, '#ffd08a'], [hx, 4, '#ffd08a'], [-hx, 15, '#5ac8ff'], [hx, 15, '#ff5f9e'], [-7, -hz, '#ffe0a8'], [7, -hz, '#ffe0a8'], [-6, hz, '#c98aff'], [6, hz, '#c98aff']];
    cans.forEach(([x, z, c], i) => { b.cyl(0.34, 0.24, 0.7, '#17131f', [x, Y - 1, z], [z / 60, 0, -x / 40], { m: 'gloss' }); b.sph(0.27, c, [x * 0.985, Y - 1.35, z * 0.985], undefined, { m: 'glow', mul: 4 }); k.glow(x * 0.98, Y - 1.4, z * 0.98, c, 2.6); k.cone([x, Y - 1.3, z], [x * 0.1, 0, z * 0.35], 17.5, 2.5, c, 0.2, [5, 5, 0.32 + i * 0.03, i * 2]); }); }
  // jumbotron cube
  const board = makeBoard(k, 'THE BIG FLOP'); { const y = 13.6, z = -19; boardMesh(k, board, 9.6, 4.8, [0, y, z], 0, g, 0.1); boardMesh(k, board, 9.6, 4.8, [0, 12, 21.4], PI, g, 0.1); for (const [zz, s, yy] of [[z, 1, y], [21.4, -1, 12]]) { b.box(10.3, 5.5, 0.7, '#c8152a', [0, yy, zz - s * 0.45], [s * 0.1, 0, 0], { m: 'gloss' }); b.box(10.6, 0.3, 0.9, '#e8b23a', [0, yy + 2.85, zz - s * 0.4], [s * 0.1, 0, 0], { m: 'metal' }); b.box(10.6, 0.3, 0.9, '#e8b23a', [0, yy - 2.85, zz - s * 0.4], [s * 0.1, 0, 0], { m: 'metal' }); bulbFrame(k, 10, 5.15, [0, yy, zz + s * 0.1], s > 0 ? 0 : PI, '#ffe08a', 26, 0.5); for (const q of [-3.5, 3.5]) b.rod([q, yy + 3, zz - s * 0.4], [q * 0.6, 26, zz * 0.8], 0.05, '#666', { m: 'metal' }); } }
  // hero gate
  const gate = clownGate(k, 0, -21.6, 0.92, {}); k.cone([-9, 0.4, -19.5], [-2, 14, -23], 17, 2.2, '#ff7a3a', 0.35); k.cone([9, 0.4, -19.5], [2, 14, -23], 17, 2.2, '#ff3a8a', 0.35);
  k.hit('gate-nose', gate.group, 1.5, [0, 5, 2], (c) => { gate.hurt(); c.sfx('honk', { rate: 0.5 }); c.sfx('laugh'); c.toast(['BOOPED THE SNOOT. +5 TOKENS', 'IT LIKED THAT. +5 TOKENS', 'THE TENT REMEMBERS. +5 TOKENS'][c.count % 3]); c.tokens(5); c.confetti(); }, 2);
  // behind the player: an elephant on a ball
  { const EX = -10.6, e = k.grp(EX, 0, 25.4, PI), q = k.batch(e); const E = '#8d8fb0', E2 = '#5d5b80'; q.sph(1.5, '#2b62d9', [0, 6.8, 0], undefined, { m: 'gloss', seg: 24, vs: 16 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = (i / 8 - 0.5) * 1.7; const r = sqrt(max(0, 1.5 * 1.5 - y * y)); q.ico(0.28, '#ffd23e', [cos(a) * r, 6.8 + y, sin(a) * r], a, { m: 'gloss' }); } const Y = 8.2; q.sph(1.5, E, [0, Y + 1.7, 0], [1, 0.95, 1.25], { c2: E2 }); for (const [x, z] of [[-0.5, 0.4], [0.5, 0.4], [-0.45, -0.4], [0.45, -0.4]]) q.cyl(0.36, 0.42, 1.2, E, [x, Y + 0.35, z], [z * 0.5, 0, x * 0.4], { c2: E2 }); q.sph(1.05, E, [0, Y + 3.1, 1.3], undefined, { c2: E2 }); for (const s of [-1, 1]) { q.sph(1.1, E, [s * 1.35, Y + 3.2, 0.95], [0.9, 1.1, 0.14], { c2: E2 }); q.sph(0.8, '#ff9db5', [s * 1.4, Y + 3.15, 1.05], [0.8, 1, 0.12]); q.sph(0.13, '#0a0410', [s * 0.4, Y + 3.4, 2.18], undefined, { m: 'gloss' }); q.cone(0.12, 0.8, '#fff7e0', [s * 0.5, Y + 2.5, 2.3], [1.9, 0, 0]); } let p = [0, Y + 3, 2.1]; for (let i = 0; i < 9; i++) { const a = i * 0.32, n = [0, p[1] + (i < 3 ? -0.32 : 0.36), p[2] + 0.3 * cos(a * 0.7)]; q.sph(0.34 - i * 0.02, E, p, undefined, { seg: 9, vs: 7 }); p = n; } q.cone(0.55, 1.2, '#ff2f6e', [0, Y + 4.6, 1.1], 0, { m: 'gloss' }); q.sph(0.2, '#ffd23e', [0, Y + 5.3, 1.1]); q.sph(0.3, '#ff1530', [0, p[1], p[2]], undefined, { m: 'glow', mul: 1.5 }); q.build(); b.cyl(2.4, 2.8, 5.3, '#c8152a', [EX, 2.65, 25.4], 0, { m: 'gloss', seg: 28 }); b.cyl(2.95, 2.95, 0.4, '#e8b23a', [EX, 5.2, 25.4], 0, { m: 'metal', seg: 28 }); b.cyl(3.0, 3.0, 0.4, '#e8b23a', [EX, 0.9, 25.4], 0, { m: 'metal', seg: 28 });
    let spin = 0; k.upd.push((t, dt) => { spin = max(0, spin - dt); e.rotation.z = sin(t * 1.1) * 0.07; e.position.x = EX + sin(t * 1.1) * 0.3; e.rotation.y = PI + (spin > 0 ? spin * 9 : 0); e.position.y = spin > 0 ? sin((2 - spin) / 2 * PI) * 2.2 : 0; });
    k.hit('elephant', e, [4.6, 6, 6], [0, 10.6, 0.8], (c) => { spin = 2; c.sfx('horn', { rate: 1.5 }); c.sfx('boing'); c.toast('ELEPHANT PIROUETTE. HE TRAINED FOR THIS. +8 TOKENS'); c.tokens(8); c.confetti(); c.rain('popcorn'); }, 2.2); }
  // trapeze
  for (const s of [-1, 1]) { const p = k.grp(s * 10.2, 18.6, -14), q = k.batch(p); for (const x of [-0.55, 0.55]) q.rod([0, 0, x], [0, -6, x], 0.03, '#d8c9a0'); q.rod([0, -6, -0.7], [0, -6, 0.7], 0.06, '#e8b23a', { m: 'metal' }); q.build(); const f = k.grp(0, -7.95, 0, PI / 2 * -s, p), fb = k.batch(f); clownFig(fb, { c1: s > 0 ? '#36c2ff' : '#ff3b9a', c2: '#ffe03e', hair: s > 0 ? '#ff2f3d' : '#5dff6a', s: 1.05, arms: 'up', legs: 'back' }); fb.build(); k.upd.push((t) => { p.rotation.z = sin(t * 1.25 + (s > 0 ? 0 : 0.6)) * 0.85; f.rotation.x = sin(t * 1.25 + (s > 0 ? 0 : 0.6) + 0.9) * 0.35; }); }
  // bear on a high-wire unicycle
  { b.rod([-15.4, 8.4, -22], [-15.4, 8.4, 22], 0.045, '#e8d9b0', { m: 'metal' }); const p = k.grp(-15.4, 8.4, 0), q = k.batch(p); const F = '#7a4524'; q.sph(0.6, F, [0, 2.1, 0], [1, 1.15, 0.95]); q.sph(0.45, F, [0, 3.0, 0.05]); for (const s of [-1, 1]) { q.sph(0.17, F, [s * 0.32, 3.38, 0]); q.sph(0.06, '#0a0410', [s * 0.17, 3.1, 0.43], undefined, { m: 'gloss' }); q.rod([s * 0.5, 2.4, 0], [s * 1.0, 2.5, 0.2], 0.16, F, { seg: 7 }); q.rod([s * 0.25, 1.6, 0.1], [s * 0.2, 0.9, 0.3], 0.2, F, { seg: 7 }); } q.sph(0.2, '#c89a6a', [0, 2.9, 0.42]); q.sph(0.09, '#ff1530', [0, 2.98, 0.6], undefined, { m: 'gloss' }); q.rod([0, 1.6, 0], [0, 0.55, 0], 0.05, '#ccc', { m: 'metal' }); q.rod([-3, 2.55, 0.25], [3, 2.55, 0.25], 0.05, '#ffd23e', { m: 'gloss' }); q.sph(0.16, '#ff2f6e', [-3, 2.55, 0.25]); q.sph(0.16, '#ff2f6e', [3, 2.55, 0.25]); q.tor(0.5, 0.14, '#2b62d9', [0, 2.62, 0], [PI / 2, 0, 0]); q.cyl(0.22, 0.22, 0.3, '#c8152a', [0, 3.6, 0]); q.build(); const w = k.grp(0, 0.55, 0, 0, p), wq = k.batch(w); wq.tor(0.5, 0.06, '#ff2f6e', [0, 0, 0], [0, PI / 2, 0], { m: 'gloss' }); for (let i = 0; i < 6; i++) wq.rod([0, 0, 0], [0, cos(i * PI / 3) * 0.5, sin(i * PI / 3) * 0.5], 0.015, '#eee'); wq.build(); k.upd.push((t) => { const u = sin(t * 0.22), d = cos(t * 0.22) > 0 ? 0 : PI; p.position.z = u * 18; p.rotation.y = lerp(p.rotation.y, d, 0.06); p.rotation.z = sin(t * 2.3) * 0.09; w.rotation.x = u * 36; }); }
  // human cannonball
  const puff = k.smoke(k.n(30, 50, 70)), burst = k.fireworks(4, k.n(60, 100, 150));
  { const cn = k.grp(17.6, 7.6, -13.5, 0), q = k.batch(cn); b.box(3, 0.4, 3.4, '#5a1020', [17.6, 6.0, -13.5]); b.rod([17.6, 0, -13.5], [17.6, 6, -13.5], 0.4, '#e8b23a', { m: 'metal', seg: 10 }); q.cyl(0.75, 0.95, 3.6, '#2b62d9', [0, 0.9, 0], 0, { m: 'gloss', seg: 18 }); for (const y of [-0.6, 0.9, 2.5]) q.tor(0.9 - (y + 0.6) * 0.04, 0.12, '#ffd23e', [0, y, 0], [PI / 2, 0, 0], { m: 'metal' }); q.sph(0.95, '#2b62d9', [0, -0.9, 0], undefined, { m: 'gloss' }); for (const s of [-1, 1]) { q.tor(0.95, 0.14, '#c8152a', [0, -0.6, s * 1.15], 0, { m: 'gloss' }); } q.build(); cn.rotation.z = 0.85; const f = k.grp(0, 0, 0), fb = k.batch(f); clownFig(fb, { c1: '#f7f0e0', c2: '#2b62d9', hair: '#ff2f3d', s: 1.1, y: -0.8, legs: 'hang' }); fb.build(); f.visible = false; let nx = 3, fl = -1; k.upd.push((t, dt) => { if (fl < 0 && t > nx) { fl = 0; f.visible = true; for (let i = 0; i < 14; i++) puff(15.4, 9.4, -13.5, { v: [-3.5, 2.6, 0], s: 1.8, l: 1.6, j: 1.6, a: 0.7, c: '#ffe9d0' }); } if (fl >= 0) { fl += dt; const u = fl / 2.7, x = lerp(15.4, -17.5, u), y = 9.3 + 26 * u * (1 - u) * 0.55 - u * 4.2; f.position.set(x, y, -13.5); f.rotation.z = PI / 2 - atan2(cos(u * PI) * 9, 12) * 0.9 + 0; f.rotation.y = fl * 5; if (u > 1) { fl = -1; f.visible = false; nx = t + 6.5; for (let i = 0; i < 8; i++) puff(-17.5, 5.5, -13.5, { s: 1.4, l: 1, j: 2, c: '#ffb0c8' }); } } }); }
  // hot dog vendor lapping the walkway
  { const v = k.grp(), q = k.batch(v); clownFig(q, { c1: '#ffffff', c2: '#ff3b3b', hair: '#ffd23e', arms: 'fwd', y: 0.35 }); q.box(1.1, 0.14, 0.6, '#c8152a', [0, 1.25, 0.72], 0, { m: 'gloss' }); for (let i = 0; i < 4; i++) { q.sph(0.09, '#c4532a', [-0.38 + i * 0.25, 1.4, 0.72], [0.8, 0.8, 2.6], { m: 'gloss' }); q.sph(0.11, '#e8b46a', [-0.38 + i * 0.25, 1.35, 0.72], [1.1, 0.7, 2.3]); } q.rod([0, 1.6, -0.35], [0, 3.1, -0.35], 0.05, '#ddd'); q.sph(0.5, '#e8a85a', [0, 3.5, -0.35], [1.9, 0.6, 0.6], { ao: 0.8 }); q.sph(0.34, '#d4452a', [0, 3.72, -0.3], [3.2, 0.7, 0.8], { m: 'gloss' }); for (let i = 0; i < 7; i++) q.sph(0.09, '#ffd23e', [-0.75 + i * 0.25, 3.96 + (i % 2) * 0.06, -0.22], undefined, { m: 'glow', mul: 1.2, seg: 7, vs: 5 }); q.build(); const p = rrPath(12.75, 19.75, 2.2, 0.5); let d = 20, jump = 0; k.upd.push((t, dt) => { jump = max(0, jump - dt); d = (d + dt * (jump > 0 ? 6 : 1.5)) % p.len; let i = 0; while (i < p.length - 1 && p[i + 1].l < d) i++; const a = p[i], n = p[(i + 1) % p.length], u = clamp((d - a.l) / (((i + 1 < p.length) ? n.l : p.len) - a.l || 1)); v.position.set(lerp(a.x, n.x, u), abs(sin(t * (jump > 0 ? 14 : 6))) * (jump > 0 ? 0.6 : 0.1), lerp(a.z, n.z, u)); v.rotation.y = atan2(-a.nx, -a.nz); v.rotation.z = sin(t * 6) * 0.06; });
    k.hit('hotdog-vendor', v, [2.4, 4.4, 1.6], [0, 2.1, 0], (c) => { jump = 3; c.sfx('squeak'); c.sfx('pie'); c.toast(['HOT DOG DOWN! IT IS RAINING LUNCH. +10 TOKENS', 'YOU OWE THE MAN FOR 400 HOT DOGS. +10 TOKENS', 'MUSTARD CASUALTY. +10 TOKENS'][c.count % 3]); c.tokens(10); c.rain('hotdog'); c.confetti(); }, 3); }
  // drifting balloons
  { const n = k.n(16, 28, 44), q = k.batch(g); q.sph(0.42, '#ffffff', [0, 0, 0], [1, 1.2, 1], { m: 'gloss', seg: 12, vs: 9, ao: 0.55 }); q.cone(0.08, 0.12, '#fff', [0, -0.52, 0], 0, { m: 'gloss', seg: 6 }); q.rod([0, -0.55, 0], [0.06, -1.7, 0], 0.012, '#fff', { m: 'gloss', seg: 3 }); const [im] = q.inst(n), D = []; const cs = ['#ff2f4d', '#ffd23e', '#2b8bff', '#38e07a', '#c04dff', '#ff7ac0']; for (let i = 0; i < n; i++) { const a = R() * TAU, r = k.r(16, 25); D.push({ x: cos(a) * r * 0.85, z: sin(a) * r * 1.05, p: R() * 18, s: k.r(0.5, 1), k: k.r(1, 1.5) }); im.setColorAt(i, _c.set(cs[i % 6])); } k.upd.push((t) => { D.forEach((d, i) => { const y = 4 + ((d.p + t * d.s) % 18); _m.makeScale(d.k, d.k, d.k); _m.setPosition(d.x + sin(t * 0.6 + d.p) * 0.8, y, d.z + cos(t * 0.5 + d.p) * 0.8); im.setMatrixAt(i, _m); }); im.instanceMatrix.needsUpdate = true; }); }
  k.hit('scoreboard', g, [10.4, 5.6, 1], [0, 13.6, -19.3], (c) => { board.setText(['OW. MY PIXELS', 'THAT WAS A RENTAL', 'FINE: 900 DOLLARS', 'I HAVE A FAMILY'][c.count % 4]); c.sfx('glass'); c.sfx('denied'); c.toast('YOU SHOT THE SCOREBOARD. IT KEEPS SCORE, YOU KNOW. +3 TOKENS'); c.tokens(3); burst(0, 13.6, -18, '#ffd23e', 5); }, 1.5);
  k.confetti(k.n(150, 260, 420), ['#ff2f4d', '#ffd23e', '#2b8bff', '#38e07a', '#ff7ac0', '#fff'], { box: [34, 18, 48], org: [0, 0, 0], fall: 0.9, size: 0.1 });
  k.confetti(k.n(120, 220, 380), ['#ffc98a', '#ff9ac0'], { box: [30, 12, 40], org: [0, 0.5, 0], fall: 0.08, size: 0.1, soft: 1 });
  let lb = 6; k.upd.push((t, dt, I) => { k.uCheer.value = lerp(k.uCheer.value, 0.35 + I * 0.75, 0.05); L.pts[1].intensity = 38 + 12 * sin(t * 2.1); L.pts[2].intensity = 38 + 12 * cos(t * 1.8); lb -= dt * (0.5 + I * 2); if (lb < 0) { lb = k.r(5, 9); const s = R() > 0.5 ? 1 : -1; burst(s * 13, k.r(11, 14), k.r(-16, 2), k.pick(['#ff5a7d', '#ffd23e', '#5ae0ff']), 3.4); } });
  return { L, board, fog: new THREE.FogExp2(fogC, 0.0085), background: new THREE.Color(fogC) };
}

/* =============================================================== CANYON */
function strataMat(k, o) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true, envMap: k.env, envMapIntensity: 0.45, vertexColors: false });
  m.onBeforeCompile = (s) => { s.defines = { ...(s.defines || {}) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define OCT 3\nvarying vec3 vWP;${GLSL_NOISE}
      vec3 strata(vec3 p){ float n=fbm2(p.xz*.018)*9.+fbm2(p.xz*.13)*1.6; float y=p.y+n; float a=vno(vec2(y*.22,3.)), b=vno(vec2(y*.75,9.)), c=vno(vec2(y*2.6,1.));
        vec3 k=mix(${o.a},${o.b},smoothstep(.3,.62,a)); k=mix(k,${o.c},smoothstep(.62,.78,b)*.85); k=mix(k,${o.d},smoothstep(.7,.85,vno(vec2(y*.4+40.,2.)))*.7); k*=.72+.42*c; k*=.84+.3*vno(vec2((p.x+p.z)*.55,p.y*.06)); return k; }`)
      .replace('#include <color_fragment>', `vec3 gN=normalize(cross(dFdx(vWP),dFdy(vWP))); float up=smoothstep(.62,.9,abs(gN.y)); vec3 sc=strata(vWP); sc=mix(sc,${o.top}*(.75+.5*fbm2(vWP.xz*.5)),up*.8); sc*=mix(${o.deep},vec3(1.),smoothstep(-62.,-4.,vWP.y)); diffuseColor.rgb=sc;`); };
  return m;
}
function canyon(k) {
  const g = k.group, b = k.stat, R = k.R; const sunD = new V3(-0.315, 0.15, -1).normalize();
  k.makeEnv([[-1, '#8a3c20', 0.5], [-0.02, '#c25a34', 0.8], [0.06, '#ffa35c', 1.2], [0.3, '#d0608a', 0.8], [1, '#2b3a86', 0.7]], [{ d: [sunD.x, 0.16, sunD.z], c: '#ffc070', i: 26, k: 90 }, { d: [sunD.x, 0.2, sunD.z], c: '#ff9050', i: 3, k: 6 }, { d: [0.6, 0.6, 0.9], c: '#ffe2c0', i: 5, k: 40 }]);
  k.sky({ top: '#1c2a78', mid: '#b04a8a', hor: '#ff9a4a', low: '#8a3a30', sunC: '#ffb060', sunK: 1.25, sun: [sunD.x, 0.15, sunD.z], disc: 3.4, cloud: 0.44, cloudA: '#ff9468', cloudB: '#6a2f86', cs: 1.25, stars: 0.25 });
  const L = lights(k, { hemi: ['#ffc9b0', '#9a4a34', 1.75], sun: { c: '#ffc58a', i: 2.9, p: [-21, 20, 5] }, pts: [['#ffb070', 420, [0, 9, 18], 60], ['#ff8a5a', 200, [12, 7, -6], 45], ['#ffa25a', 200, [-15, 5, -4], 40]] });
  buildFloor(k, { wood: ['#c98a5a', '#d2966a', '#bd7c4c', '#cc8f60', '#dba078', '#b87646'], apron: '#0f7f86', arc: '#f2a45a', arcA: 0.35, key: '#0e8f96', centre: '#d9482b', rays: ['rgba(242,140,50,.9)', 'rgba(255,214,130,.85)'], line: '#fff6e0', trim: '#7a3a20', text: '#ffe2a8', textO: '#07444a', side: ['ONE MILE STRAIGHT DOWN', 'LAST BALL IS FREE'], skull: { hair: '#e8b23a', hair2: '#fff0b0', ball: '#0e8f96' }, rough: 0.75, envI: 0.85, dust: 'rgba(224,150,96,.42)',
    apronArt: (q) => { q.fillStyle = 'rgba(255,190,110,.85)'; for (const s of [-1, 1]) for (let z = -17.6; z < 17.6; z += 0.8) { q.beginPath(); q.moveTo(s * 11.35, z); q.lineTo(s * 10.75, z + 0.4); q.lineTo(s * 11.35, z + 0.8); q.fill(); } } });
  const M = strataMat(k, { a: 'vec3(.56,.17,.075)', b: 'vec3(.80,.36,.16)', c: 'vec3(.92,.66,.42)', d: 'vec3(.34,.09,.08)', top: 'vec3(.80,.42,.21)', deep: 'vec3(.42,.36,.58)' });
  // mesa: lopsided so the right side looks straight down
  const edge = (a) => { const c = cos(a), s = sin(a), hx = c > 0 ? 14.2 : 24, hz = s < 0 ? 25 : 28, q = 1 / pow(pow(abs(c) / hx, 4) + pow(abs(s) / hz, 4), 0.25); return q + (fbm(c * 3 + 5, s * 3 + 5) - 0.45) * 4 + (vn(a * 9 + 40, 1) - 0.5) * 1.2; };
  { const N = k.n(80, 130, 190), P = [], I = []; const pf = [[0.62, -0.07], [0.8, -0.07], [0.93, -0.05], [1, -0.35], [1.012, -3], [1.05, -3.5], [1.06, -9], [1.14, -10], [1.16, -19], [1.3, -21], [1.33, -33], [1.6, -38], [1.65, -50], [2.4, -66]]; pf.forEach(([f, y], j) => { for (let i = 0; i <= N; i++) { const a = i / N * TAU, r = edge(a) * f + (j > 3 ? (vn(a * 26, j * 3.3) - 0.5) * 2.2 : 0); P.push(cos(a) * r, y + (j > 1 && j < 3 ? (vn(cos(a) * 20, sin(a) * 20) - 0.3) * 0.35 : 0), sin(a) * r); if (i < N && j) { const q = j * (N + 1) + i, p = q - N - 1; I.push(p, p + 1, q, p + 1, q + 1, q); } } }); const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setIndex(I); ge.computeVertexNormals(); const me = new THREE.Mesh(ge, M); me.receiveShadow = true; g.add(me); const c = new THREE.Mesh(new THREE.PlaneGeometry(30, 40).rotateX(-PI / 2), M); c.position.y = -0.075; g.add(c); }
  // canyon terrain
  const butte = [[-112, -112, 20, 40], [-128, -190, 26, 30], [38, -118, 13, 34], [58, -132, 20, 24], [96, -84, 15, 27], [122, -30, 22, 20], [104, 52, 18, 30], [-92, 8, 22, 24], [-84, 82, 16, 34], [12, -210, 34, 30], [30, 120, 24, 26], [-30, 140, 18, 38], [70, -46, 7, 12], [-60, -62, 9, 14], [150, 90, 26, 34]];
  const terr = (u) => { const n = 4, f = u * n, i = floor(f), q = f - i; return (i + sstep(0, 0.28, q) * 0.72 + q * 0.28) / n; }; const river = (z) => 62 + 26 * sin(z * 0.021) + 14 * sin(z * 0.047 + 1);
  const H = (x, z) => { const r = hypot(x, z), a = atan2(z, x), wob = fbm(x * 0.014 + 9, z * 0.014 + 4) - 0.47; let y = -58 + fbm(x * 0.03, z * 0.03) * 12; const rim = 205 + 70 * (fbm(cos(a) * 2 + 7, sin(a) * 2 + 7) - 0.45) * 2 + wob * 90; const u = clamp((r - rim) / 95); const top = 16 + 36 * fbm(cos(a) * 4 + 20, sin(a) * 4 + 3); if (u > 0) y = max(y, lerp(-58, top, terr(u)) + wob * 6); for (const [bx, bz, br, bt] of butte) { const d = hypot(x - bx, z - bz) + wob * br * 1.1 + (vn(x * 0.16, z * 0.16) - 0.5) * 4; if (d < br * 3.2) { const f = d < br ? 1 : clamp(1 - (d - br) / (br * 2.2)); y = max(y, d < br * 1.02 ? bt + (vn(x * 0.1, z * 0.1) - 0.5) * 3 : lerp(-58, bt * 0.35, pow(terr(f), 1.6))); } } const rv = abs(x - river(z)); if (r < 260) y = lerp(y, -66, sstep(26, 13, rv)); return y; };
  { const A = k.n(150, 220, 300), B = k.n(56, 80, 106), P = [], I = []; for (let j = 0; j <= B; j++) { const r = 26 + 400 * pow(j / B, 1.28); for (let i = 0; i <= A; i++) { const a = (i % A) / A * TAU + (j % 2) * 0.004, x = cos(a) * r, z = sin(a) * r; P.push(x, H(x, z), z); if (i < A && j) { const q = j * (A + 1) + i, p = q - A - 1; I.push(p, p + 1, q, p + 1, q + 1, q); } } } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setIndex(I); ge.computeVertexNormals(); g.add(new THREE.Mesh(ge, M)); }
  water(k, -60.5, 300, { deep: '#0d5a5c', a: '#ff9a5a', b: '#7a4a8a', fog: '#d9774f', far: 520, scale: 0.12, L: [[sunD.x * 400, 60, sunD.z * 400, 60, '#ffb060', 3]] });
  // waterfall off the far wall
  { const m = new THREE.ShaderMaterial({ defines: k.def, uniforms: { uT: k.uT }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform float uT; varying vec2 vU; ${GLSL_NOISE} void main(){ float n=fbm2(vec2(vU.x*14.,vU.y*3.+uT*1.3)); float e=smoothstep(0.,.25,vU.x)*smoothstep(1.,.75,vU.x); gl_FragColor=vec4(mix(vec3(.42,.27,.36),vec3(.95,.72,.66),n*n*2.),e*smoothstep(.2,.7,n+.2)*smoothstep(0.,.25,vU.y)); }` }); const w = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 60, 1, 1), m); w.position.set(63, -8, -110.5); w.rotation.y = -0.42; g.add(w); }
  // fence, doors, board
  ledRing(k, ['CAUTION: GRAVITY', 'GIFT SHOP: ROCKS 40 DOLLARS', 'DO NOT PET THE CLOWNS', 'YOU BREAK THE CANYON YOU BUY THE CANYON', 'SCENIC SCREAMING NEXT 1 MILE'], [...GAPS, FARGAP], { lit: false, bg: '#a8693c', cols: ['#fff1cf', '#7c1c12', '#fff1cf', '#0b5a60'], frame: '#6a3a20', glow: '#5a2d18', h: 0.85, extra: (q, W, H2) => { for (let i = 0; i < 4; i++) { q.fillStyle = ['#a8693c', '#9c5e34', '#b27444', '#a06238'][i]; q.fillRect(0, i * H2 / 4, W, H2 / 4); q.fillStyle = 'rgba(30,8,0,.55)'; q.fillRect(0, i * H2 / 4, W, 4); } for (let i = 0; i < 500; i++) { q.fillStyle = 'rgba(40,12,0,.16)'; q.fillRect(R() * W, R() * H2, 40 + R() * 200, 1.5); } } });
  portals(k, DOORS, '#ff5a1f', '#1a0d3a', '#7a4524', '#ffd98a');
  const wood = '#7a4a2a', wood2 = '#4a2814';
  const board = makeBoard(k, 'RIM RATTLER MESA', { bg0: '#3a1420', bg1: '#140810', a: '#4df0e0', b: '#ff5a2f', y: '#ffd66a' });
  for (const [z, s, y, w] of [[-21.4, 1, 9.2, 10.4], [23.2, -1, 8.2, 9.2]]) { const h = w / 2, ry = s > 0 ? 0 : PI; boardMesh(k, board, w, h, [0, y, z], ry); b.box(w + 0.9, h + 0.9, 0.35, wood, [0, y, z - s * 0.26], 0, {}); b.box(w + 1.6, 0.4, 0.8, wood2, [0, y + h / 2 + 0.6, z - s * 0.2]); for (const q of [-1, 1]) { b.cyl(0.26, 0.32, y + 3, wood2, [q * (w / 2 - 0.8), (y + 3) / 2 - 0.2, z - s * 0.6], 0, { seg: 8 }); b.rod([q * (w / 2 - 0.8), 3.6, z - s * 0.6], [q * (w / 2 - 0.8), 0, z - s * 3.4], 0.16, wood2); } bulbFrame(k, w + 0.35, h + 0.35, [0, y, z], ry, '#ffd07a', 26, 0.5);
    // longhorn clown skull on top
    const Y = y + h / 2 + 1.7; b.sph(0.75, '#f5ead2', [0, Y, z], [0.9, 1.1, 0.7], { seg: 16 }); b.sph(0.26, '#ff1530', [0, Y - 0.15, z + s * 0.6], undefined, { m: 'glow', mul: 1.3 }); for (const q of [-1, 1]) { b.sph(0.2, '#1a0a10', [q * 0.3, Y + 0.2, z + s * 0.5]); b.rod([q * 0.5, Y + 0.3, z], [q * 1.9, Y + 0.55, z], 0.2, '#d8c39a', { r2: 0.14, seg: 8 }); b.rod([q * 1.88, Y + 0.54, z], [q * 2.5, Y + 1.5, z], 0.14, '#f7ead0', { r2: 0.03, seg: 8 }); b.ico(0.4, '#ff7a1f', [q * 0.75, Y + 0.45, z - s * 0.1], q, { d: 1 }); } }
  // festoon lights over the court edges
  const post = [[-12.9, -19.8], [12.9, -19.6], [-12.9, 19.8], [12.9, 19.8], [-12.9, -4.6], [12.9, -4.6], [-12.9, 5], [12.9, 5]]; for (const [x, z] of post) { b.cyl(0.11, 0.15, 7.6, wood2, [x, 3.8, z], 0, { seg: 7 }); b.box(0.5, 0.55, 0.5, '#2a1810', [x, 7.7, z]); b.box(0.36, 0.4, 0.36, '#ffb050', [x, 7.7, z], PI / 4, { m: 'glow', mul: 3 }); k.glow(x, 7.7, z, '#ff9a40', 2.6); }
  const W = ['#ffcf80', '#ffb050', '#ffe0a0']; for (const s of [-1, 1]) { k.strand([s * 12.9, 7.4, -19.7], [s * 12.9, 7.4, -4.6], 1.1, 20, W, 0.5); k.strand([s * 12.9, 7.4, -4.6], [s * 12.9, 7.4, 5], 0.8, 14, W, 0.5); k.strand([s * 12.9, 7.4, 5], [s * 12.9, 7.4, 19.8], 1.1, 20, W, 0.5); } k.strand([-12.9, 7.4, -19.7], [12.9, 7.4, -19.7], 1.2, 30, W, 0.5); k.strand([-12.9, 7.4, 19.8], [12.9, 7.4, 19.8], 1.2, 30, W, 0.5);
  // cacti, rocks, scrub
  const cactus = (q, x, z, s, o = {}) => { const C = '#3f8a4a', C2 = '#1f4a34', y = o.y || 0; const rib = (x0, y0, z0, x1, y1, z1, r) => { q.rod([x0, y0, z0], [x1, y1, z1], r, C, { c2: C2, seg: 9 }); q.sph(r, C, [x1, y1, z1], undefined, { seg: 9, vs: 6, ao: 1 }); q.sph(r, C2, [x0, y0, z0], undefined, { seg: 9, vs: 6 }); }; const h = 3.6 * s; rib(x, y, z, x, y + h, z, 0.36 * s); const dx = cos(o.a || 0), dz = sin(o.a || 0); rib(x, y + h * 0.42, z, x + dx * 0.95 * s, y + h * 0.5, z + dz * 0.95 * s, 0.22 * s); rib(x + dx * 0.95 * s, y + h * 0.5, z + dz * 0.95 * s, x + dx * 1.0 * s, y + h * 0.86, z + dz * s, 0.22 * s); rib(x, y + h * 0.55, z, x - dx * 0.8 * s, y + h * 0.62, z - dz * 0.8 * s, 0.2 * s); rib(x - dx * 0.8 * s, y + h * 0.62, z - dz * 0.8 * s, x - dx * 0.85 * s, y + h * 1.04, z - dz * 0.85 * s, 0.2 * s); for (let i = 0; i < 4; i++) q.ico(0.12 * s, '#ff5a9a', [x + cos(i * 1.7) * 0.2 * s, y + h + 0.33 * s, z + sin(i * 1.7) * 0.2 * s], i); };
  for (const [x, z, s, a] of [[-15.6, -16, 1.5, 0.3], [-19.5, -10, 1.9, 1.2], [-21, 2, 1.4, 2], [-17.5, 21, 1.7, 0.5], [14.2, 17.5, 1.1, 1.5], [-9, -22.5, 1.25, 0.1], [9.5, -23, 1.6, 2.9], [-20.5, 16, 1.2, 1], [7.5, 24.5, 1.4, 0.2], [-8, 25.5, 1.8, 0]]) cactus(b, x, z, s, { a });
  for (let i = 0; i < k.n(40, 80, 130); i++) { const a = R() * TAU, e = edge(a), r = e * k.r(0.72, 0.95), x = cos(a) * r, z = sin(a) * r; if (abs(x) < 13.6 && abs(z) < 20.6) continue; const s = k.r(0.15, 0.75); if (R() < 0.55) b.ico([s * 1.3, s * 0.8, s], k.pick(['#b0603a', '#c87a4a', '#8a4028']), [x, s * 0.25, z], [R() * 3, R() * 6, 0], { m: 'flat', c2: '#5a2418' }); else for (let j = 0; j < 5; j++) b.cone(0.05, k.r(0.35, 0.8), k.pick(['#b9a04a', '#8f9a4e', '#d0b060']), [x + k.r(-0.2, 0.2), 0.25, z + k.r(-0.2, 0.2)], [k.r(-0.4, 0.4), 0, k.r(-0.4, 0.4)], { seg: 4, open: 1 }); }
  // hay-bale stand on the left with fans
  const seats = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) { const z = -6 + i * 1.15 + (i > 5 ? 0 : -1.2), x = -14.6 - r * 1.25; for (let q = 0; q <= r; q++) b.box(1.05, 0.55, 1.1, k.pick(['#e0b252', '#d6a444', '#ecc468']), [x, 0.3 + q * 0.58, z], k.r(-0.05, 0.05), { c2: '#8a5a20' }); if (R() < 0.85) seats.push({ x, y: 0.55 + r * 0.58, z, ry: PI / 2 + k.r(-0.3, 0.3), s: 1.15 }); }
  for (let i = 0; i < 12; i++) seats.push({ x: -7 + i * 1.25 + (i > 5 ? 0.6 : -0.6), y: 0, z: 21.2 + k.r(-0.2, 0.3), ry: PI + k.r(-0.3, 0.3), s: 1.25 });
  crowd(k, seats, (q) => clownSeat(q, 1), ['#0e8f96', '#d9482b', '#ffd23e', '#8a4ad0', '#f2e6d0', '#3a78d0'], ['#ff5a1f', '#ffe03e', '#32d0ff', '#ff52b0', '#6dff6a']);
  // windmill
  { b.cyl(0.05, 0.05, 0.01, wood, [0, -1, 0]); const x = -19, z = -17, h = 11; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { b.rod([x + sx * 1.3, 0, z + sz * 1.3], [x + sx * 0.25, h, z + sz * 0.25], 0.09, wood2); for (let i = 0; i < 4; i++) { const u = i / 4, v = (i + 1) / 4, f = (t) => lerp(1.3, 0.25, t); b.rod([x + sx * f(u), h * u, z + sz * f(u)], [x - sx * f(v), h * v, z + sz * f(v)], 0.045, wood); } } const w = k.grp(x, h, z, 0.75), q = k.batch(w); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; q.box(0.5, 1.9, 0.05, i % 2 ? '#f0dcb4' : '#d9482b', [cos(a) * 1.5, sin(a) * 1.5, 0], [0, 0.5, a - PI / 2]); } q.tor(1.55, 0.05, '#ccc', [0, 0, 0], 0, { m: 'metal' }); q.sph(0.32, '#ff1530', [0, 0, 0.15], undefined, { m: 'gloss' }); q.build(); b.tri([[x - 0.6, h + 0.7, z - 1.4], [x - 0.6, h - 0.7, z - 1.4], [x, h, z]], '#0e8f96', { m: 'two' }); k.upd.push((t) => { w.rotation.z = -t * 1.6; }); }
  // dancing cactus band
  const dn = []; const mk = (x, z, s, ry, glass) => { const p = k.grp(x, 0, z, ry), q = k.batch(p); cactus(q, 0, 0, s, { a: 0 }); const h = 3.6 * s; q.cyl(0.95 * s, 1.05 * s, 0.08, '#e8c060', [0, h + 0.2 * s, 0], 0, { seg: 20 }); q.tor(1.0 * s, 0.09 * s, '#d9482b', [0, h + 0.25 * s, 0], [PI / 2, 0, 0]); q.cone(0.42 * s, 0.85 * s, '#e8c060', [0, h + 0.62 * s, 0], 0, { seg: 14 }); for (const e of [-1, 1]) { q.sph(0.15 * s, '#0a0410', [e * 0.17 * s, h * 0.9, 0.33 * s], [1, 0.8, 0.5], { m: 'gloss' }); q.sph(0.17 * s, e > 0 ? '#ff2f6e' : '#ffd23e', [e * 0.93 * s, h * 0.95 + (e < 0 ? 0.3 * s : 0), 0.05], [1, 1.25, 1], { m: 'gloss' }); q.sph(0.1 * s, '#2a1610', [e * 0.13 * s, h * 0.77, 0.37 * s], [1.8, 0.7, 0.6], { r: [0, 0, e * -0.3] }); } q.box(0.34 * s, 0.05 * s, 0.1, '#0a0410', [0, h * 0.91, 0.34 * s]); q.sph(0.1 * s, '#ff1530', [0, h * 0.83, 0.38 * s], undefined, { m: 'gloss' }); q.build(); const d = { p, spd: 1, ph: x, fly: 0, ry }; dn.push(d); return d; };
  const dA = mk(-15.2, -12.2, 1.15, 0.75), dB = mk(12.95, -14.6, 0.95, -0.6); mk(-15.5, 13.6, 1.1, 2.2); for (const [d, id] of [[dA, 'cactus-left'], [dB, 'cactus-right']]) k.hit(id, d.p, [2.8, 5.4, 1.8], [0, 2.4, 0], (c) => { d.fly = 2.4; c.sfx('boing'); c.sfx('squeak'); c.toast(['CACTUS HAS LEFT THE BAND. +8 TOKENS', 'EL PRICKO SOLO TOUR. +8 TOKENS', 'STILL ON BEAT. INCREDIBLE. +8 TOKENS'][c.count % 3]); c.tokens(8); c.confetti(); c.rain('maraca'); }, 2.6);
  k.upd.push((t, dt, I) => { for (const d of dn) { d.fly = max(0, d.fly - dt); const u = d.fly > 0 ? 1 - d.fly / 2.4 : 0, bt = t * (4.4 + I * 1.4) + d.ph; d.p.position.y = d.fly > 0 ? sin(u * PI) * 7 : abs(sin(bt)) * 0.28; d.p.rotation.set(0, d.ry + sin(bt * 0.5) * 0.5 + u * TAU * 4, sin(bt) * 0.15); d.p.scale.y = 1 + (d.fly > 0 ? 0 : cos(bt * 2) * 0.05); } });
  const puff = k.smoke(k.n(60, 90, 140));
  // goat on an impossible spire
  { const x = 21, z = -11; const N = 14, P = [], I = []; const pf = [[0.01, 1.2], [1.25, 1.15], [1.35, 0.6], [1.1, -2.5], [1.5, -5], [1.3, -9], [2.1, -14], [2.0, -22], [3.4, -30], [3.6, -45], [7, -62]]; pf.forEach(([r, y], j) => { for (let i = 0; i <= N; i++) { const a = i % N / N * TAU, q = r * (0.8 + vn((i % N) * 1.7, j * 2.1) * 0.5); P.push(x + cos(a) * q, y, z + sin(a) * q); if (i < N && j) { const m = j * (N + 1) + i, p = m - N - 1; I.push(p, p + 1, m, p + 1, m + 1, m); } } }); const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setIndex(I); ge.computeVertexNormals(); g.add(new THREE.Mesh(ge, M));
    const p = k.grp(x, 1.2, z, -1.15), q = k.batch(p), F = '#f2ece0'; q.sph(0.55, F, [0, 1.15, 0], [0.8, 0.8, 1.35], { c2: '#b09a90' }); for (const [a, c] of [[-0.24, 0.45], [0.24, 0.45], [-0.24, -0.45], [0.24, -0.45]]) q.rod([a, 0.9, c], [a * 0.5, 0, c * 0.45], 0.08, '#d8ccbc'); q.sph(0.3, F, [0, 1.85, 0.8], [0.8, 0.9, 1.3]); q.rod([0, 1.4, 0.55], [0, 1.8, 0.75], 0.2, F, { seg: 8 }); for (const s of [-1, 1]) { q.rod([s * 0.12, 2.05, 0.7], [s * 0.26, 2.6, 0.35], 0.07, '#5a4a40', { r2: 0.02 }); q.sph(0.06, '#ffd23e', [s * 0.2, 1.95, 0.98], undefined, { m: 'glow', mul: 1.2, seg: 8, vs: 6 }); q.rod([s * 0.2, 1.85, 0.66], [s * 0.5, 1.75, 0.6], 0.07, F); q.cyl(0.14, 0.14, 0.7, '#c0c6d4', [s * 0.2, 1.65, -0.25], [0.5, 0, 0], { m: 'metal' }); } q.cone(0.1, 0.4, '#d8ccbc', [0, 1.45, 1.05], [PI, 0, 0], { seg: 6 }); q.sph(0.1, '#ff1530', [0, 1.85, 1.2], undefined, { m: 'gloss' }); q.build(); let fly = 0; k.upd.push((t, dt) => { if (fly > 0) { fly = max(0, fly - dt); const u = 1 - fly / 6; p.position.set(x + sin(u * TAU) * 16, 1.2 + sin(u * PI) * 20, z - (1 - cos(u * TAU)) * 14); p.rotation.set(-0.7 * sin(u * PI), -1.15 + u * TAU, 0); if (R() < 0.8) puff(p.position.x, p.position.y + 1, p.position.z, { v: [0, -3, 0], s: 1.2, l: 1.1, c: '#ffd0a0', a: 0.6 }); } else { p.rotation.set(0, -1.15, 0); p.position.set(x, 1.2 + max(0, sin(t * 1.3)) * 0.06, z); } });
    k.hit('goat', p, 1.5, [0, 1.4, 0.2], (c) => { fly = 6; c.sfx('goose', { rate: 0.7 }); c.sfx('launcher'); c.toast(['THE GOAT HAD A JETPACK THE WHOLE TIME. +15 TOKENS', 'GREATEST OF ALL TIME. +15 TOKENS', 'GOAT AIR FLIGHT 1 NOW BOARDING. +15 TOKENS'][c.count % 3]); c.tokens(15); c.confetti(); }, 6.5); }
  // clown-head hot air balloon
  const burst = k.fireworks(3, k.n(80, 130, 180));
  { const p = k.grp(30, 24, -58), q = k.batch(p); const n = 12; const SG = new THREE.SphereGeometry(1, 2, 14, 0, TAU / n); for (let i = 0; i < n; i++) q.add(SG, i % 2 ? '#ff3b4d' : '#ffe2a8', [0, 0, 0], i / n * TAU, [7, 7.6, 7], { ao: 0.65 }); q.cone(4.6, 5, '#c22a3a', [0, -7.6, 0], [PI, 0, 0], { open: 1, seg: 20, m: 'two' }); q.sph(5.3, '#fff3e6', [0, 0.3, 3], [1, 1, 0.75], { c2: '#e0b0a8', seg: 20, vs: 14 }); q.sph(1.3, '#ff1530', [0, -0.2, 7.1], undefined, { m: 'glow', mul: 1.2 }); for (const s of [-1, 1]) { q.sph(1.0, '#0f2f9a', [s * 1.9, 2.1, 6.2], [0.8, 1.35, 0.35]); q.sph(0.45, '#fff', [s * 1.9 + 0.2, 2.5, 6.6], [0.7, 1, 0.3], { m: 'glow', mul: 1.2 }); for (const [hx, hy] of [[6.5, 1.5], [7, -0.8], [5.8, 3.6]]) q.ico(1.9, '#ff7a1f', [s * hx, hy, 0], hx, { d: 1, c2: '#b03a10' }); } q.tor(2.6, 0.5, '#e0102a', [0, -1.6, 6.0], [0.25, 0, PI], { arc: PI, ts: 8 }); q.box(2.4, 1.7, 2.4, '#9a6234', [0, -12.4, 0], 0, { c2: '#5a3218' }); q.box(2.7, 0.3, 2.7, '#d9a05a', [0, -11.5, 0]); for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) q.rod([a * 1.1, -11.5, c * 1.1], [a * 1.5, -9.8, c * 1.5], 0.06, '#3a2010'); q.sph(0.5, '#ffb040', [0, -10.2, 0], [1, 1.6, 1], { m: 'glow', mul: 3 }); q.build(); const f = k.grp(0, -12.2, 0, 0, p), fb = k.batch(f); clownFig(fb, { c1: '#2b62d9', c2: '#ffd23e', s: 1.5 }); fb.build(); let pop = 0; k.upd.push((t, dt) => { pop = max(0, pop - dt); const u = pop > 0 ? 1 - pop / 7 : 0; const zip = pop > 4.2; p.scale.setScalar(pop > 0 ? (zip ? 0.55 : lerp(0.55, 1, clamp((4.2 - pop) / 4.2))) : 1); p.position.set(30 + sin(t * 0.09) * 14 + (zip ? sin(t * 9) * 12 : 0), 24 + sin(t * 0.4) * 1.6 + (zip ? cos(t * 7) * 8 : 0), -58 + cos(t * 0.07) * 9); p.rotation.set(0, -0.45 + sin(t * 0.15) * 0.35 + (zip ? t * 12 : 0), sin(t * 0.5) * 0.04 + (zip ? sin(t * 11) * 1.2 : 0)); });
    k.hit('balloon', p, 8, [0, 0, 1], (c) => { pop = 7; c.sfx('squeak', { rate: 0.6 }); c.sfx('laugh'); c.toast(['BALLOON DEFLATED. LAWSUIT INFLATED. +12 TOKENS', 'PFFFFFFFFFFT. +12 TOKENS'][c.count % 2]); c.tokens(12); c.rain('money'); burst(p.position.x, p.position.y, p.position.z, '#ffb040', 12); }, 7.2); }
  // train on the trestle
  { const z = -92, Y = 5.5, x0 = -150, x1 = 150; b.box(x1 - x0, 0.6, 3, wood2, [0, Y - 0.4, z]); for (const s of [-1, 1]) b.box(x1 - x0, 0.2, 0.2, '#c0a080', [0, Y, z + s * 0.9], 0, { m: 'metal' }); for (let x = x0; x <= x1; x += 9) { for (const s of [-1, 1]) b.rod([x, Y - 0.6, z + s * 1.2], [x, -60, z + s * 5], 0.35, wood2, { seg: 4 }); for (let y = 0; y < 3; y++) { b.rod([x, Y - 1 - y * 11, z - 1.6 - y * 0.7], [x + 9, Y - 12 - y * 11, z - 2.3 - y * 0.7], 0.2, wood, { seg: 3 }); b.rod([x + 9, Y - 1 - y * 11, z + 1.6 + y * 0.7], [x, Y - 12 - y * 11, z + 2.3 + y * 0.7], 0.2, wood, { seg: 3 }); b.box(9, 0.3, 0.3, wood, [x + 4.5, Y - 12 - y * 11, z + 1.6]); } }
    const p = k.grp(0, Y, z), q = k.batch(p); q.cyl(1.5, 1.5, 6, '#c8152a', [0, 2.4, 0], [0, 0, PI / 2], { m: 'gloss', seg: 16 }); q.box(3, 3.6, 3, '#0e8f96', [-3.6, 2.6, 0], 0, { m: 'gloss' }); q.box(3.5, 0.3, 3.5, '#ffd23e', [-3.6, 4.5, 0]); q.box(1.8, 1.2, 3.06, '#ffc060', [-3.6, 3.3, 0], 0, { m: 'glow', mul: 2 }); q.cyl(0.75, 0.4, 1.8, '#1a1016', [1.8, 4.6, 0]); q.sph(0.9, '#ff1530', [3.3, 2.4, 0], undefined, { m: 'glow', mul: 1.3 }); q.cone(1.6, 1.8, '#ffd23e', [3.6, 0.9, 0], [0, 0, -PI / 2], { seg: 4 }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) q.cyl(0.6, 0.6, 0.25, '#ffd23e', [2.4 - i * 1.4, 0.6, s * 1.3], [PI / 2, 0, 0], { seg: 12 }); const cs = ['#ffd23e', '#8a4ad0', '#d9482b', '#0e8f96', '#ff6fb5', '#3ddc84']; for (let i = 0; i < 7; i++) { const x = -9.6 - i * 7.4; q.box(6.6, 3, 3, cs[i % 6], [x, 2.4, 0], 0, { m: 'gloss' }); q.box(6.9, 0.3, 3.3, '#f2e6d0', [x, 4, 0]); for (let j = 0; j < 4; j++) q.box(1, 1.1, 3.06, '#ffc060', [x - 2.3 + j * 1.55, 2.8, 0], 0, { m: 'glow', mul: 1.8 }); q.box(1, 0.3, 0.3, '#222', [x + 3.6, 0.9, 0]); for (const w of [-2, 2]) q.cyl(0.55, 0.55, 3, '#2a2020', [x + w, 0.55, 0], [PI / 2, 0, 0], { seg: 10 }); } q.build(); let sm = 0; k.upd.push((t, dt) => { const x = ((t * 11) % 380) - 170; p.position.x = x; sm -= dt; if (sm < 0 && x > -150 && x < 170) { sm = 0.12; puff(x + 1.8, Y + 6, z, { v: [-3, 4, 0], s: 3.6, l: 3.2, c: '#ffd8c0', a: 0.55, j: 0.6 }); } }); }
  // condors
  { const n = k.n(5, 7, 10), q = k.batch(g), w = k.batch(g), D = '#1c1218'; q.sph(0.4, D, [0, 0, 0], [0.8, 0.7, 2.1], { seg: 8, vs: 6 }); q.sph(0.22, '#ff7a6a', [0, 0.1, 0.95], undefined, { seg: 8, vs: 6 }); q.cone(0.1, 0.35, '#ffd23e', [0, 0.05, 1.2], [PI / 2, 0, 0], { seg: 5 }); q.tri([[-0.35, 0, -0.7], [0.35, 0, -0.7], [0, 0, -1.6]], D, { m: 'matte' }); q.cone(0.17, 0.5, '#36e0ff', [0, 0.45, 0.95], 0, { seg: 7 }); w.tri([[0, 0, 0.45], [0, 0, -0.5], [1.7, 0.1, 0.35], [0, 0, -0.5], [1.7, 0.1, -0.45], [1.7, 0.1, 0.35], [1.7, 0.1, 0.35], [1.7, 0.1, -0.45], [3.3, 0.35, -0.35], [1.7, 0.1, -0.45], [2.6, 0.2, -1.0], [3.3, 0.35, -0.35]], D, { m: 'two' }); w.tri([[0.2, 0.03, 0.2], [0.2, 0.03, -0.1], [2.4, 0.22, 0.05]], '#f0e0d0', { m: 'two' }); const [bo] = q.inst(n), [wi] = w.inst(n * 2), A = new THREE.Matrix4(), B = new THREE.Matrix4(); const S = Array.from({ length: n }, (_, i) => ({ r: k.r(22, 60), y: k.r(15, 30), s: k.r(0.16, 0.3) * (i % 2 ? 1 : -1), p: R() * TAU, cx: k.r(-14, 14), cz: k.r(-45, -5), k: k.r(1, 1.7) })); k.upd.push((t) => { S.forEach((o, i) => { const a = t * o.s + o.p, dir = o.s > 0 ? 1 : -1; _e.set(0, -a + (dir > 0 ? 0 : PI), -dir * 0.35); A.makeRotationFromEuler(_e).scale(_s.setScalar(o.k)); A.setPosition(o.cx + cos(a) * o.r, o.y + sin(t * 0.5 + o.p) * 2, o.cz + sin(a) * o.r); bo.setMatrixAt(i, A); const fl = max(0, sin(t * 0.7 + o.p * 3)) * sin(t * 7 + o.p) * 0.6; for (const s of [0, 1]) { B.makeRotationZ(0.12 + fl); if (s) { B.premultiply(_m.makeScale(-1, 1, 1)); } wi.setMatrixAt(i * 2 + s, _m.multiplyMatrices(A, B)); } }); bo.instanceMatrix.needsUpdate = wi.instanceMatrix.needsUpdate = true; }); }
  // tumbleweeds
  { const n = 4, q = k.batch(g); for (let i = 0; i < 9; i++) q.tor(0.5, 0.025, i % 2 ? '#b58a4a' : '#8a6030', [0, 0, 0], [i * 0.7, i * 1.3, 0], { ts: 3, seg: 14 }); const [im] = q.inst(n); k.upd.push((t) => { for (let i = 0; i < n; i++) { const u = ((t * (0.04 + i * 0.008) + i * 0.27) % 1), z = lerp(-26, 26, u), x = i % 2 ? -13.6 + sin(z * 0.4) * 0.5 : -21 + sin(z * 0.3) * 1.5; _e.set(z * 1.9, 0, 0); _m.makeRotationFromEuler(_e); _m.setPosition(x, 0.45 + abs(sin(z * 1.4 + i)) * 0.7, z); im.setMatrixAt(i, _m); } im.instanceMatrix.needsUpdate = true; }); }
  // gift shop shack + camper behind the player, campfire
  { const x = -16.5, z = 18.6, q = k.stat, pre = new THREE.Matrix4().makeRotationY(2.35).setPosition(x, 0, z); q.box(5, 3, 3.6, '#e0a860', [0, 1.5, 0], 0, { pre, c2: '#8a5028' }); q.box(5.8, 0.25, 4.6, '#0e8f96', [0, 3.2, 0.2], [0.12, 0, 0], { pre }); q.box(3.2, 1.3, 0.1, '#ffcf80', [0, 1.9, 1.82], 0, { pre, m: 'glow', mul: 1.6 }); q.box(3.6, 0.15, 0.7, wood2, [0, 1.15, 2.0], 0, { pre }); for (let i = 0; i < 7; i++) q.ico(0.16, k.pick(['#c87a4a', '#8a8fa0', '#d9b070']), [-1.4 + i * 0.46, 1.36, 2.05], i, { pre, m: 'flat' }); const sg = k.sign('GIFT SHOP\nROCKS: 40 DOLLARS', 4.6, 1.6, { bg: '#2a1018', fg: ['#ffd23e', '#4df0e0'], glow: '#ff5a2f', ry: 2.35, k: 1.4 }); _v.set(0, 4.3, 0.9).applyMatrix4(pre); sg.position.copy(_v); }
  { const x = 17, z = 21; }
  k.cone([sunD.x * 180, 46, sunD.z * 180], [30, -20, 60], 210, 46, '#ff9a50', 0.05); k.cone([sunD.x * 190, 40, sunD.z * 180], [-60, -16, 60], 210, 34, '#ffb070', 0.05); k.cone([sunD.x * 180, 50, sunD.z * 190], [90, 0, 30], 220, 30, '#ff8a60', 0.045);
  k.confetti(k.n(160, 300, 480), ['#ffc070', '#ff9a50', '#ffe0a0'], { box: [44, 12, 54], org: [0, 0.2, 0], fall: 0.06, size: 0.13, soft: 1 });
  k.hit('scoreboard', g, [11.4, 6, 1], [0, 9.2, -21.8], (c) => { board.setText(['HISTORIC BILLBOARD. YOU MONSTER', 'BEAUTIFUL SHOT. TERRIBLE PERSON', 'OW'][c.count % 3]); c.sfx('glass'); c.toast('THAT BILLBOARD WAS A NATIONAL TREASURE. +3 TOKENS'); c.tokens(3); burst(0, 9, -20, '#ffd23e', 5); }, 1.5);
  k.upd.push((t, dt, I) => { k.uCheer.value = lerp(k.uCheer.value, 0.35 + I * 0.7, 0.05); L.pts[2].intensity = 32 + sin(t * 9) * 3 + sin(t * 23) * 2; });
  return { L, board, fog: new THREE.FogExp2('#d9774f', 0.0029), background: new THREE.Color('#d9774f') };
}
function water(k, y, rad, o) {
  const NL = o.L.length, m = new THREE.ShaderMaterial({ defines: { ...k.def, NL }, vertexShader: WATER_VS, fragmentShader: WATER_FS, uniforms: { uT: k.uT, uScale: { value: o.scale }, uFar: { value: o.far }, uDeep: { value: new V3(...lin(o.deep)) }, uSkyA: { value: new V3(...lin(o.a)) }, uSkyB: { value: new V3(...lin(o.b)) }, uFog: { value: new V3(...lin(o.fog)) }, uL: { value: o.L.map((l) => new THREE.Vector4(l[0], l[1], l[2], l[3])) }, uLC: { value: o.L.map((l) => new V3(...lin(l[4], l[5]))) } } });
  const ge = new THREE.CircleGeometry(rad, 48); ge.rotateX(-PI / 2); const w = new THREE.Mesh(ge, m); w.position.y = y; k.group.add(w); return m;
}

/* ================================================================= PIER */
function pier(k) {
  const g = k.group, b = k.stat, R = k.R; const PK = '#ff2fa0', CY = '#28e0ff', VI = '#8a4dff', AM = '#ffb43e';
  k.makeEnv([[-1, '#0a0820', 0.5], [-0.05, '#2a1050', 0.7], [0.08, '#7a2a8a', 0.8], [0.35, '#22185a', 0.7], [1, '#080a24', 0.6]], [{ d: [-0.55, 0.5, -1], c: PK, i: 12, k: 60 }, { d: [0.8, 0.35, -0.9], c: CY, i: 11, k: 60 }, { d: [0, 0.5, -1], c: '#ffd9a0', i: 7, k: 60 }, { d: [-1, 0.25, 0.1], c: AM, i: 6, k: 30 }, { d: [1, 0.3, 0.4], c: VI, i: 8, k: 40 }, { d: [0, 0.4, 1], c: PK, i: 6, k: 30 }]);
  const moonD = [0.5, 0.42, -1]; k.sky({ top: '#060820', mid: '#231152', hor: '#8a2a86', low: '#0a0820', sunC: '#a8c0ff', sunK: 0.5, sun: moonD, disc: 3.2, cloud: 0.42, cloudA: '#7a3a9a', cloudB: '#1a1244', cs: 0.9, stars: 1, milk: '#3a2a7a' });
  const L = lights(k, { hemi: ['#b9a8ff', '#5a2a6a', 1.75], sun: { c: '#dfe2ff', i: 2.3, p: [10, 25, 12] }, pts: [[PK, 380, [-8.5, 8, -8], 48], [CY, 380, [8.5, 8, -8], 48], [AM, 300, [-12, 6, 12], 44], [VI, 340, [13, 7, 12], 46]] });
  buildFloor(k, { wood: ['#5a4a66', '#64526e', '#51425e', '#6c5878', '#5e4c6c', '#4c3e5a'], apron: '#221448', arc: '#8a2f9a', arcA: 0.42, key: '#b0186e', keyA: 0.88, centre: '#14194e', rays: ['rgba(255,47,160,.55)', 'rgba(40,224,255,.5)'], line: '#c8fbff', neon: '#38e8ff', neonK: 1.5, trim: '#ff2fa0', text: '#ffd0ec', textO: '#7a0f5a', side: ['SWIM AT YOUR OWN REGRET', 'NO LIFEGUARD SINCE 1987'], skull: { hair: '#ff2fa0', hair2: '#ffa0d8', eye: '#28e0ff', ball: '#8a4dff' }, rough: 0.5, envI: 1.25 });
  // ocean
  water(k, -4, 460, { deep: '#071c3c', a: '#8a3a98', b: '#1a1450', fog: '#4a1e68', far: 440, scale: 0.42, L: [[-26, 24, -58, 260, PK, 5], [-34, 12, -58, 260, AM, 4], [-14, 14, -58, 260, CY, 4], [40, 20, -46, 260, CY, 4.5], [58, 14, -20, 260, VI, 5], [46, 10, 14, 260, PK, 4], [moonD[0] * 380, moonD[1] * 380, -380, 160, '#c8d4ff', 2.6], [96, 30, -110, 300, '#fff0c0', 5], [-70, 10, 60, 200, AM, 3], [30, 10, 80, 200, PK, 3], [-60, 8, -10, 200, AM, 3]] });
  // pier deck
  { const [c, q] = canvas(512, 512); for (let i = 0; i < 16; i++) { q.fillStyle = k.pick(['#4a3340', '#543a46', '#412c3a', '#5c404a']); q.fillRect(0, i * 32, 512, 32); q.fillStyle = 'rgba(0,0,0,.6)'; q.fillRect(0, i * 32, 512, 3); for (let j = 0; j < 8; j++) { q.fillStyle = 'rgba(10,0,12,.2)'; q.fillRect(R() * 512, i * 32 + 4 + R() * 26, 60 + R() * 200, 1.5); } q.fillStyle = '#c08a70'; for (const x of [40, 300]) { q.fillRect(x, i * 32 + 9, 4, 4); q.fillRect(x, i * 32 + 22, 4, 4); } } const t = k.texture(c, { wrap: true }), dk = (w, d, x, z) => { const ge = new THREE.PlaneGeometry(w, d); ge.rotateX(-PI / 2); const uv = ge.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 4, uv.getY(i) * d / 4); const m = new THREE.Mesh(ge, dkM); m.position.set(x, -0.04, z); g.add(m); }; const dkM = new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, envMap: k.env, envMapIntensity: 0.9 }); dk(48, 54, -8, 1); dk(20, 30, -22, -41); b.box(48.4, 1.1, 54.4, '#241624', [-8, -0.62, 1]); b.box(20.4, 1.1, 30, '#241624', [-22, -0.62, -41]); for (let x = -30; x <= 15; x += 5) for (const z of [-25, 28]) b.cyl(0.35, 0.4, 7, '#1c1220', [x, -3.4, z], 0, { seg: 8 }); for (let z = -25; z <= 28; z += 4.4) b.cyl(0.35, 0.4, 7, '#1c1220', [15.7, -3.4, z], 0, { seg: 8 }); }
  // neon rail on the ocean side and far end
  { const rail = (x0, z0, x1, z1) => { const n = Math.round(hypot(x1 - x0, z1 - z0) / 2.2); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); b.cyl(0.07, 0.09, 1.25, '#e8dcf0', [x, 0.6, z], 0, { seg: 6, m: 'gloss' }); b.sph(0.12, i % 2 ? PK : CY, [x, 1.3, z], undefined, { m: 'glow', mul: 2.4, seg: 8, vs: 6 }); } b.rod([x0, 1.18, z0], [x1, 1.18, z1], 0.05, PK, { m: 'glow', mul: 2 }); b.rod([x0, 0.75, z0], [x1, 0.75, z1], 0.035, CY, { m: 'glow', mul: 1.5 }); b.rod([x0, 0.3, z0], [x1, 0.3, z1], 0.035, VI, { m: 'glow', mul: 1.5 }); }; rail(15.6, -25.6, 15.6, 27.6); rail(9, -25.6, 15.6, -25.6); rail(15.6, 27.6, -31, 27.6); }
  ledRing(k, ['FUNNEL CAKE: IT FUNNELS, IT CAKES', 'WIN A PRIZE OR A RASH', 'THE KRAKEN IS UNIONIZED', 'YOU MUST BE THIS DOOMED TO RIDE', 'FREE TETANUS WITH EVERY COASTER'], [...GAPS, FARGAP], { cols: [CY, PK, AM, '#7dffb0'], bg: '#0b0620', frame: '#2a1450', glow: CY });
  portals(k, DOORS, PK, '#12e0ff', '#3a1a80', '#ff9ae0');
  // funhouse gate + board
  const gate = clownGate(k, 0, -21.8, 0.86, { skin: '#f0e4ff', skin2: '#8a6ac0', hair: '#22d8ff', hair2: '#1a4ad0', lip: '#ff1f8a', eyeC: '#ffd23e', hat: '#ff2fa0', hatB: '#28e0ff', in1: '#ff2fa0' });
  const board = makeBoard(k, 'REGRET PIER', { a: CY, b: PK, y: '#ffd23e', bg0: '#1a0c4a' });
  for (const [z, s, y] of [[-25.6, 1, 17.8], [25.2, -1, 9.6]]) { boardMesh(k, board, 10.4, 5.2, [0, y, z], s > 0 ? 0 : PI, g, 0.08); b.box(11, 5.8, 0.5, '#1c1240', [0, y, z - s * 0.32], [s * 0.08, 0, 0], { m: 'gloss' }); bulbFrame(k, 10.75, 5.5, [0, y, z + s * 0.05], s > 0 ? 0 : PI, '#ff9ae0', 26, 0.5); for (const q of [-1, 1]) { b.rod([q * 4.4, 0, z - s * 0.8], [q * 4.4, y + 3.6, z - s * 0.8], 0.22, '#5a3a90', { m: 'metal', seg: 8 }); b.rod([q * 5.6, y - 2.8, z], [q * 5.6, y + 3.2, z], 0.07, q > 0 ? CY : PK, { m: 'glow', mul: 2.4 }); } b.rod([-5.6, y + 3.1, z], [5.6, y + 3.1, z], 0.07, VI, { m: 'glow', mul: 3 }); }
  k.sign('FUN HOUSE', 6.4, 1.5, { pos: [0, 10.9, -20.3], fg: '#fff0a0', glow: PK, k: 1.8, border: false }); k.hit('funhouse', gate.group, 1.5, [0, 5, 2], (c) => { gate.hurt(); c.sfx('honk', { rate: 0.6 }); c.sfx('laugh'); c.toast(['FUN HOUSE FILED A COMPLAINT. +5 TOKENS', 'NOSE BEEPED. DIGNITY LOST. +5 TOKENS'][c.count % 2]); c.tokens(5); c.confetti(); }, 2);
  // ferris wheel
  { const X = -25, Y = 22, Z = -52, RR = 18; const w = k.grp(X, Y, Z, 0.32), rot = k.grp(0, 0, 0, 0, w), q = k.batch(rot), G = { P: [], C: [], S: [] }; for (const z of [-1.5, 1.5]) { q.tor(RR, 0.16, '#d8c8ff', [0, 0, z], 0, { m: 'gloss', seg: 72, ts: 5 }); q.tor(RR * 0.985, 0.09, z > 0 ? PK : VI, [0, 0, z + 0.18], 0, { m: 'glow', mul: 2.2, seg: 72, ts: 4 }); q.tor(RR * 0.62, 0.07, CY, [0, 0, z], 0, { m: 'glow', mul: 1.8, seg: 56, ts: 4 }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; q.rod([0, 0, z * 1.6], [cos(a) * RR, sin(a) * RR, z], 0.075, '#b0a0e0', { seg: 4 }); if (z > 0) for (let j = 2; j < 15; j++) k.glow(cos(a) * j * 1.2, sin(a) * j * 1.2, z * (1.6 - j / 26), i % 2 ? '#ff6ac0' : '#5ae8ff', 0.75, 4, -j * 0.7, G); } } for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; k.glow(cos(a) * RR, sin(a) * RR, 1.9, i % 3 ? '#ffd98a' : '#ffffff', 0.95, 6, i * 0.7, G); } q.cyl(2, 2, 3.8, PK, [0, 0, 0], [PI / 2, 0, 0], { m: 'gloss', seg: 24 }); q.build(); const gp = k.points(G, rot); const sk = k.sign('', 4.6, 4.6, { border: false, k: 1.4, pos: [0, 0, 2.05], parent: w, draw: (c, W, H) => drawSkull(c, W / 2, H / 2 + 20, W * 0.33, { back: false, hair: PK, eye: CY }) }); for (const s of [-1, 1]) for (const z of [-3.4, 3.4]) { const A = new V3(s * 9, -Y - 0.5, z), o = new V3(0, 0, z * 0.7); b.rod([X + A.x * cos(0.32) + A.z * sin(0.32), -0.5, Z - A.x * sin(0.32) + A.z * cos(0.32)], [X + o.z * sin(0.32), Y, Z + o.z * cos(0.32)], 0.42, '#7a5ab8', { m: 'gloss', seg: 7 }); }
    const n = 16, cb = k.batch(w); cb.cyl(0.95, 0.7, 1.1, '#ffffff', [0, -1.9, 0], 0, { m: 'gloss', seg: 12 }); cb.cone(1.25, 0.8, '#ffffff', [0, 0, 0], 0, { m: 'gloss', seg: 12 }); for (const a of [0, 2.1, 4.2]) cb.rod([cos(a) * 0.9, -1.4, sin(a) * 0.9], [cos(a) * 0.9, -0.3, sin(a) * 0.9], 0.05, '#fff', { m: 'gloss' }); cb.sph(0.4, '#fff1e2', [0, -1, 0], undefined, { m: 'gloss', seg: 8, vs: 6 }); cb.tor(1.0, 0.07, '#ffd98a', [0, -1.35, 0], [PI / 2, 0, 0], { m: 'glow', mul: 2.2, seg: 14, ts: 4 }); const ims = cb.inst(n); const cc = [PK, CY, AM, '#7dff9a', VI]; for (const im of ims) if (im.material !== k.mats.glow) for (let i = 0; i < n; i++) im.setColorAt(i, _c.set(cc[i % 5])); let sp = 0.13, an = 0; k.upd.push((t, dt) => { sp = lerp(sp, 0.13, dt * 0.35); an += sp * dt; rot.rotation.z = an; sk.rotation.z = -an * 2 * 0 + sin(t) * 0.12; if (gp) gp.userData.uK.value = 1 + min(1.2, abs(sp - 0.13)); for (let i = 0; i < n; i++) { const a = i / n * TAU + an; _e.set(0, 0, clamp(sp - 0.13, -1, 1) * 0.9 + sin(t * 1.4 + i) * 0.07); _m.makeRotationFromEuler(_e); _m.setPosition(cos(a) * RR, sin(a) * RR - 0.4, 0); for (const im of ims) im.setMatrixAt(i, _m); } for (const im of ims) im.instanceMatrix.needsUpdate = true; });
    k.hit('ferris-wheel', w, [22, 22, 5], [0, 0, 0], (c) => { sp = 3.6; c.sfx('zamboni', { rate: 1.6 }); c.sfx('laugh'); c.toast(['FERRIS WHEEL SET TO PUREE. +12 TOKENS', 'TICKET SAYS NO REFUNDS. +12 TOKENS', 'SOMEBODY JUST LOST A FUNNEL CAKE. +12 TOKENS'][c.count % 3]); c.tokens(12); c.rain('popcorn'); }, 4); }
  const puff = k.smoke(k.n(40, 60, 90));
  // roller coaster
  { const pts = [[24, 6, 24], [30, 9, 8], [28, 20, -10], [30, 30, -28], [36, 27, -40], [44, 9, -50], [56, 6, -52], [66, 18, -42], [66, 23, -26], [56, 9, -12], [50, 5, 0], [56, 15, 12], [58, 19, 24], [48, 9, 34], [34, 5, 36]].map((p) => new V3(...p)); const cv = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.6); const N = k.n(110, 170, 240), LUT = []; const Lx = cv.getLength(); for (let i = 0; i <= N; i++) { const p = cv.getPointAt((i % N) / N), t = cv.getTangentAt((i % N) / N), nx = cv.getTangentAt(((i + 4) % N) / N).sub(t); const s = new V3().crossVectors(t, _UP).normalize(), bank = clamp(nx.dot(s) * 2.6, -0.8, 0.8); const u = new V3().crossVectors(s, t).normalize(); s.applyAxisAngle(t, bank); u.applyAxisAngle(t, bank); LUT.push({ p, t, s, u }); } const off = (o, a, c) => [o.p.x + o.s.x * a + o.u.x * c, o.p.y + o.s.y * a + o.u.y * c, o.p.z + o.s.z * a + o.u.z * c]; for (let i = 0; i < N; i++) { const a = LUT[i], c = LUT[i + 1]; for (const s of [-0.65, 0.65]) b.rod(off(a, s, 0), off(c, s, 0), 0.1, '#f0e8ff', { m: 'gloss', seg: 4 }); b.rod(off(a, 0, -0.5), off(c, 0, -0.5), 0.17, i % 12 < 6 ? PK : CY, { m: 'glow', mul: 1.7, seg: 5 }); b.rod(off(a, -0.65, 0), off(a, 0.65, 0), 0.06, '#8a78c0', { seg: 3 }); if (i % 6 === 0) { const h = a.p.y + 4.5; b.rod([a.p.x, -5, a.p.z], off(a, 0, -0.6), 0.2, '#4a3480', { seg: 5 }); if (h > 9) { b.rod([a.p.x + a.s.x * 3.4, -5, a.p.z + a.s.z * 3.4], off(a, 0, -0.6), 0.13, '#3c2a6a', { seg: 4 }); b.rod([a.p.x - a.s.x * 3.4, -5, a.p.z - a.s.z * 3.4], off(a, 0, -0.6), 0.13, '#3c2a6a', { seg: 4 }); for (let y = 4; y < h; y += 6) { const f = 1 - y / h; b.rod([a.p.x + a.s.x * 3.4 * f, y - 5, a.p.z + a.s.z * 3.4 * f], [a.p.x - a.s.x * 3.4 * f, y - 5, a.p.z - a.s.z * 3.4 * f], 0.09, '#3c2a6a', { seg: 3 }); } } } if (i % 2) k.glow(...off(a, 0, -0.75), i % 4 === 1 ? '#ffd98a' : '#ff9ae0', 0.7, 5, -i * 0.6); }
    const n = 7, q = k.batch(g); q.box(1.5, 0.7, 2.1, '#ffffff', [0, 0.55, 0], 0, { m: 'gloss' }); q.box(1.56, 0.12, 2.2, AM, [0, 0.95, 0], 0, { m: 'glow', mul: 2 }); q.box(1.4, 0.9, 0.25, '#3a1a60', [0, 1.1, -0.8]); for (const s of [-0.36, 0.36]) { q.sph(0.27, '#fff1e2', [s, 1.75, -0.2], undefined, { seg: 9, vs: 7 }); q.sph(0.09, '#ff1530', [s, 1.75, 0.08], undefined, { m: 'gloss', seg: 7, vs: 5 }); q.ico(0.2, s > 0 ? '#ff7a1f' : '#38e07a', [s, 2.0, -0.28], 1, { d: 1 }); q.cyl(0.2, 0.28, 0.6, s > 0 ? PK : AM, [s, 1.3, -0.2], 0, { seg: 8 }); for (const e of [-1, 1]) q.rod([s + e * 0.2, 1.5, -0.2], [s + e * 0.3, 2.4, -0.3], 0.06, '#fff'); } const ims = q.inst(n), A = new THREE.Matrix4(); let d = 0, v = 9; const X = new V3(), T = new V3(), U = new V3(); k.upd.push((t, dt) => { const h = LUT[floor(d / Lx * N) % N].p.y; v = lerp(v, 6 + sqrt(max(0, (32 - h) * 13)), dt * 1.5); d = (d + v * dt) % Lx; for (let i = 0; i < n; i++) { const f = ((d - i * 2.45 + Lx) % Lx) / Lx * N, j = floor(f), u = f - j, a = LUT[j % N], c = LUT[(j + 1) % N]; X.copy(a.p).lerp(c.p, u); T.copy(a.t).lerp(c.t, u).normalize(); U.copy(a.u).lerp(c.u, u); const S = _v.crossVectors(U, T).normalize(); U.crossVectors(T, S); A.makeBasis(S, U, T); A.setPosition(X); for (const im of ims) im.setMatrixAt(i, A); } for (const im of ims) im.instanceMatrix.needsUpdate = true; }); }
  // midway booths on the left and behind
  const awn = (x, z, ry, w, c1, c2, name, glow, stock) => { const pre = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z), o = { pre }; b.box(w, 3.4, 0.2, '#2a1440', [0, 1.7, -1.6], 0, o); for (const s of [-1, 1]) { b.box(0.2, 3.4, 3.2, c1, [s * w / 2, 1.7, 0], 0, { pre, c2: '#2a1440' }); b.cyl(0.09, 0.09, 3.4, '#fff', [s * w / 2, 1.7, 1.6], 0, { pre, m: 'gloss' }); } b.box(w, 1.05, 0.7, c1, [0, 0.52, 1.35], 0, { pre, c2: '#1a0a30', m: 'gloss' }); b.box(w + 0.2, 0.1, 0.9, '#f0e0ff', [0, 1.08, 1.35], 0, o); const n = Math.round(w / 0.62); for (let i = 0; i < n; i++) { const X = -w / 2 + (i + 0.5) * w / n; b.box(w / n, 0.08, 2.4, i % 2 ? c1 : c2, [X, 3.75, 1.2], [0.42, 0, 0], { pre, ao: 1 }); b.add(prim('disc', 10), i % 2 ? c1 : c2, [X, 3.27, 2.32], 0, [w / n / 2, 0.34, 1], { pre, m: 'two', ao: 0.8 }); _v.set(X, 3.22, 2.42).applyMatrix4(pre); k.glow(_v.x, _v.y, _v.z, i % 2 ? '#ffd98a' : glow, 0.42, 4, i); } b.box(w - 0.3, 0.1, 0.1, '#ffd9a0', [0, 3.1, 0.6], 0, { pre, m: 'glow', mul: 3 }); b.box(w - 0.3, 1.9, 0.06, stock ? '#5a2a7a' : '#7a2a5a', [0, 2.1, -1.45], 0, { pre, m: 'glow', mul: 0.5 }); for (let r = 0; r < 3; r++) { b.box(w - 0.4, 0.06, 0.4, '#8a6aa0', [0, 1.35 + r * 0.6, -1.2], 0, o); for (let i = 0; i < w * 1.7; i++) { const X = -w / 2 + 0.45 + i * 0.56, c = k.pick(['#ff5a8a', '#ffd23e', '#38d0ff', '#7dff9a', '#c08aff', '#ff8a3a']); if (X > w / 2 - 0.3) break; b.sph(0.17, c, [X, 1.55 + r * 0.6, -1.1], undefined, { pre, seg: 7, vs: 5 }); b.sph(0.11, c, [X, 1.77 + r * 0.6, -1.05], undefined, { pre, seg: 7, vs: 5 }); } } _v.set(0, 4.95, 0.6).applyMatrix4(pre); k.sign(name, min(w, 5.4), 1.35, { pos: [_v.x, _v.y, _v.z], ry, glow, fg: '#fff', k: 1.7 }); return pre; };
  awn(-17.5, -11, PI / 2, 6.4, PK, '#fff0fa', 'THROW BALL, LOSE HOUSE', PK, 1); awn(-17.5, 11, PI / 2, 6.4, AM, '#fff6e0', 'DEEP FRIED WATER', AM); awn(-8.6, 23.6, PI, 6, CY, '#f0fcff', 'GUESS MY DEBT', CY); awn(8.6, 23.6, PI, 6, VI, '#f4ecff', 'TEETH: BUY OR SELL', VI); awn(-26, -20, 0.9, 5.4, '#38e07a', '#f0fff4', 'USED BALLOONS', '#7dff9a');
  // duck gallery (shootable)
  { const pre = awn(-17.5, 0.2, PI / 2, 9, '#2b8bff', '#ffe03e', 'DUCK DUCK LAWSUIT', '#ffe03e', 1); const p = k.grp(-17.5, 0, 0.2, PI / 2), q = k.batch(p); q.sph(0.34, '#ffe03e', [0, 0.3, 0], [1.25, 0.85, 1], { m: 'gloss', seg: 10, vs: 8 }); q.sph(0.22, '#ffe03e', [0.3, 0.72, 0], undefined, { m: 'gloss', seg: 10, vs: 8 }); q.cone(0.1, 0.26, '#ff7a1f', [0.58, 0.7, 0], [0, 0, -PI / 2], { m: 'gloss', seg: 6 }); q.sph(0.045, '#0a0410', [0.42, 0.8, 0.15], undefined, { m: 'gloss', seg: 6, vs: 4 }); q.cone(0.15, 0.3, '#ff7a1f', [-0.45, 0.45, 0], [0, 0, 0.9], { m: 'gloss', seg: 6 }); const n = 8, [im] = q.inst(n); let flip = 0; k.upd.push((t, dt) => { flip = max(0, flip - dt); for (let i = 0; i < n; i++) { const u = ((i / n + t * 0.05) % 1), x = lerp(-4.1, 4.1, u), h = min(1, min(u, 1 - u) * 14); _e.set(flip > 0 ? min(flip, 1) * PI * 0.9 : 0, 0, sin(t * 4 + i) * 0.12); _m.makeRotationFromEuler(_e).scale(_s.setScalar(1.25 * h + 0.001)); _m.setPosition(x, 1.15 + abs(sin(t * 3 + i)) * 0.1, 1.35); im.setMatrixAt(i, _m); } im.instanceMatrix.needsUpdate = true; }); k.hit('duck-gallery', p, [9, 2, 1.4], [0, 1.9, 1.2], (c) => { flip = 2.6; c.sfx('squeak'); c.sfx('duck'); c.toast(['EVERY DUCK HAS A LAWYER. +10 TOKENS', 'QUACK. QUACK. SUBPOENA. +10 TOKENS', 'YOU WIN A SMALLER DUCK. +10 TOKENS'][c.count % 3]); c.tokens(10); c.rain('duck'); c.confetti(); }, 3); }
  // high striker
  { const x = 13.9, z = -20.4; b.box(1.5, 0.5, 1.5, '#ff2fa0', [x, 0.25, z], 0, { m: 'gloss' }); b.box(0.9, 9, 0.3, '#fff0d8', [x, 5, z], 0, { c2: '#ff5a8a' }); for (let i = 0; i < 9; i++) b.box(0.92, 0.12, 0.34, ['#38e07a', '#ffd23e', '#ff8a1f', '#ff2f4d'][min(3, floor(i / 2.3))], [x, 1.3 + i * 0.9, z], 0, { m: 'glow', mul: 1.8 }); b.sph(0.75, '#ffd23e', [x, 10.1, z], undefined, { m: 'gloss' }); b.sph(0.2, '#ff1530', [x, 10.1, z + 0.72], undefined, { m: 'glow', mul: 2 }); const p = k.grp(x, 0.8, z + 0.25), q = k.batch(p); q.box(0.6, 0.3, 0.2, '#ff1530', [0, 0, 0], 0, { m: 'glow', mul: 2 }); q.build(); k.upd.push((t) => { const u = (t % 5) / 5; p.position.y = 0.8 + (u < 0.12 ? sin(u / 0.12 * PI / 2) : pow(max(0, 1 - (u - 0.12) / 0.5), 2)) * (7.4 + sin(floor(t / 5) * 7) * 1.4); }); }
  // kraken
  { const n = 5, seg = 13, q = k.batch(g); q.sph(1, '#a02a9a', [0, 0, 0], undefined, { m: 'gloss', seg: 12, vs: 8, c2: '#4a1a80' }); const q2 = k.batch(g); q2.sph(0.42, '#ffb0e8', [0, 0, 0.82], [1, 1, 0.5], { m: 'gloss', seg: 8, vs: 5 }); const [im] = q.inst(n * seg), [su] = q2.inst(n * seg); const T = [[21, -14, 1.25], [23.5, -5, 1.5], [20.5, 5, 1.1], [24, 14, 1.35], [21.5, -22, 1]].map(([x, z, s], i) => ({ x, z, s, p: i * 1.9 })); let mad = 0; k.upd.push((t, dt, I) => { mad = max(0, mad - dt); const sp = mad > 0 ? 3.2 : 1; T.forEach((o, j) => { let x = o.x, y = -5 + sin(t * 0.5 + o.p) * 1.2, z = o.z, a = 0, c = 0; for (let i = 0; i < seg; i++) { const u = i / seg, r = lerp(1.05, 0.2, pow(u, 0.8)) * o.s, w = sin(t * 1.1 * sp + o.p - i * 0.42); a += (0.05 + 0.14 * u) * w - (i > 7 ? 0.17 : 0.0); c += 0.1 * sin(t * 0.8 * sp + o.p * 2 - i * 0.35); const l = r * 1.02; const dx = -sin(a) * -1 * l, dz = sin(c) * l; x += dx * 0.8; z += dz * 0.8; y += cos(a) * cos(c) * l; _e.set(0, -PI / 2, 0); _m.makeRotationFromEuler(_e).scale(_s.setScalar(r)); _m.setPosition(x, y, z); im.setMatrixAt(j * seg + i, _m); su.setMatrixAt(j * seg + i, _m); } if (j === 1) { hat.position.set(x, y + 0.5, z); hat.rotation.z = a * 0.6; } }); im.instanceMatrix.needsUpdate = su.instanceMatrix.needsUpdate = true; }); const hat = k.grp(), hb = k.batch(hat); hb.cone(0.7, 1.7, AM, [0, 0.7, 0], 0, { m: 'gloss' }); hb.sph(0.25, PK, [0, 1.6, 0], undefined, { m: 'glow', mul: 1.6 }); hb.tor(0.6, 0.1, CY, [0, 0.05, 0], [PI / 2, 0, 0], { m: 'glow', mul: 1.5 }); hb.build();
    const e = k.grp(30, -4.4, -4), eb = k.batch(e); eb.sph(4.6, '#8a2490', [0, 0, 0], [1, 1.05, 1.15], { m: 'gloss', c2: '#3a1470', seg: 26, vs: 18 }); for (const s of [-1, 1]) { eb.sph(1.3, '#fff6c0', [-3.6, 1.9, s * 1.7], [0.6, 1, 1], { m: 'glow', mul: 1.5 }); eb.sph(0.6, '#1a0420', [-4.3, 1.9, s * 1.6], [0.4, 1.4, 0.8], { m: 'gloss' }); } eb.sph(0.8, '#ff1530', [-4.9, 0.8, 0], undefined, { m: 'glow', mul: 1.5 }); for (let i = 0; i < 10; i++) eb.sph(k.r(0.2, 0.5), '#d06ad0', [k.r(-2, 2), 4.3, k.r(-2.5, 2.5)], [1, 0.5, 1], { m: 'gloss', seg: 8, vs: 6 }); eb.build(); k.upd.push((t) => { e.position.y = -4.2 + sin(t * 0.5) * 1.1 + (mad > 0 ? 1.6 : 0); e.rotation.x = sin(t * 0.4) * 0.06; });
    k.hit('kraken', e, 5.2, [-0.6, 1, 0], (c) => { mad = 5; c.sfx('moo', { rate: 0.45 }); c.sfx('boing'); c.toast(['KRAKEN IS ON BREAK. YOU INTERRUPTED BREAK. +15 TOKENS', 'TENTACLE UNION LOCAL 8 WILL HEAR OF THIS. +15 TOKENS'][c.count % 2]); c.tokens(15); c.rain('fish'); c.confetti(); }, 5); }
  // lighthouse with rotating beams
  { const x = 96, z = -110; b.cyl(3, 9, 9, '#2a2038', [x, -2, z], 0, { m: 'flat', seg: 9 }); for (let i = 0; i < 6; i++) b.cyl(3.0 - i * 0.22, 3.2 - i * 0.22, 4.4, i % 2 ? '#ff3b6a' : '#f7ecff', [x, 4.5 + i * 4.4, z], 0, { seg: 18, open: 1 }); b.cyl(2.8, 2.8, 0.5, '#2a1a40', [x, 29, z]); b.cyl(1.4, 1.4, 2.6, '#fff0b0', [x, 30.6, z], 0, { m: 'glow', mul: 5 }); b.cone(2.2, 2, '#ff3b6a', [x, 33, z]); k.glow(x, 30.6, z, '#ffe8a0', 16); k.cones.push({ pos: new V3(x, 30.6, z), tgt: new V3(x, 29, z), len: 150, rad: 11, c: lin('#fff0c0', 0.5), sweep: [40, 40, 0.5, 0] }, { pos: new V3(x, 30.6, z), tgt: new V3(x, 32, z), len: 150, rad: 11, c: lin('#fff0c0', 0.5), sweep: [40, 40, 0.5, PI] }); }
  // city skyline behind
  { const G = []; for (let i = 0; i < k.n(40, 60, 90); i++) { const a = k.r(0.12, 1.2) * PI, r = k.r(190, 250), x = cos(a) * r, z = sin(a) * r, h = k.r(12, 55) * (0.6 + sin(a) * 0.6), w = k.r(8, 18), ry = -a + PI / 2; b.box(w, h, w * 0.7, '#1a1040', [x, h / 2 - 4, z], ry, { c2: '#5a2470', m: 'matte' }); for (let j = 0; j < h * 0.55; j++) { if (R() < 0.3) continue; const yy = k.r(0, h - 4), o = k.r(-0.45, 0.45) * w; k.glow(x + o * cos(ry) - cos(a) * w * 0.4, yy, z - o * sin(ry) - sin(a) * w * 0.4, k.pick(['#ffd98a', '#ffb060', '#8ad8ff', '#ff8ad0']), 1.5, R() < 0.1 ? 1.5 : 0, R() * 9, undefined, 0.6); } } }
  // swinging pirate ship behind the player
  { const x = -22, z = 21; for (const s of [-1, 1]) { b.rod([x - 5, 0, z + s * 2.4], [x, 11, z + s * 2.4], 0.25, '#7a5ab8', { m: 'gloss' }); b.rod([x + 5, 0, z + s * 2.4], [x, 11, z + s * 2.4], 0.25, '#7a5ab8', { m: 'gloss' }); for (let i = 1; i < 9; i++) { k.glow(x - 5 + i * 0.55, i * 1.22, z + s * 2.6, AM, 0.6, 5, i); k.glow(x + 5 - i * 0.55, i * 1.22, z + s * 2.6, PK, 0.6, 5, i); } } const p = k.grp(x, 11, z), q = k.batch(p); for (const s of [-1, 1]) for (const e of [-1, 1]) q.rod([0, 0, s * 1.6], [e * 3, -7, s * 1.5], 0.1, '#e0d0ff', { m: 'gloss' }); q.sph(4.6, '#a8481f', [0, -7, 0], [1, 0.42, 0.42], { c2: '#4a1a10', seg: 20, vs: 12 }); q.box(8.8, 0.25, 3.5, '#ffd23e', [0, -6.4, 0], 0, { m: 'gloss' }); q.tor(4.7, 0.1, CY, [0, -7, 0], [PI / 2, 0, 0], { m: 'glow', mul: 2, s: [1, 0.42, 1], seg: 36 }); q.cone(0.7, 2.4, '#ffd23e', [4.8, -5.8, 0], [0, 0, -0.6], { m: 'gloss' }); for (let i = 0; i < 6; i++) for (const s of [-0.7, 0.7]) { q.sph(0.32, '#fff1e2', [-2.9 + i * 1.15, -5.2, s], undefined, { seg: 8, vs: 6 }); q.sph(0.1, '#ff1530', [-2.9 + i * 1.15, -5.2, s + 0.3 * -1], undefined, { seg: 6, vs: 5 }); q.ico(0.26, k.pick(['#ff7a1f', '#38e07a', '#38d0ff']), [-2.9 + i * 1.15, -4.9, s], i, { d: 1 }); q.cyl(0.25, 0.32, 0.8, k.pick([PK, AM, VI]), [-2.9 + i * 1.15, -5.8, s], 0, { seg: 7 }); } q.build(); k.upd.push((t) => { p.rotation.z = sin(t * 1.15) * 0.85; }); }
  // spectators along the rail
  { const S = []; for (let i = 0; i < 26; i++) S.push({ x: 14.4 + k.r(-0.3, 0.2), y: 0, z: -17.5 + i * 1.38 + k.r(-0.2, 0.2), ry: -PI / 2 + k.r(-0.4, 0.4), s: 1.45 }); for (let i = 0; i < 34; i++) { const z = -15.6 + i * 0.95; if (abs(z - 0.2) < 4.8 || abs(abs(z) - 11) < 3.2) continue; S.push({ x: -14.4 + k.r(-0.6, 0.6), y: 0, z, ry: PI / 2 + k.r(-0.4, 0.4), s: 1.45 }); } for (let i = 0; i < 16; i++) S.push({ x: -13 + i * 1.7, y: 0, z: 20.8 + k.r(-0.3, 0.4), ry: PI + k.r(-0.4, 0.4), s: 1.4 }); crowd(k, S, (q) => clownSeat(q, 1), [PK, CY, AM, VI, '#38e07a', '#f0e8ff'], ['#ff5a1f', '#ffe03e', '#32d0ff', '#ff52b0', '#6dff6a']); }
  // lamp posts & festoons
  const P = [[-13, -19.6], [13, -19.6], [-13, 19.8], [13, 19.8], [13, -6.4], [13, 6], [-13, -5.8], [-13, 6]]; for (const [x, z] of P) { b.cyl(0.09, 0.14, 7.4, '#3a2468', [x, 3.7, z], 0, { m: 'gloss', seg: 8 }); b.sph(0.42, '#fff0d0', [x, 7.6, z], undefined, { m: 'glow', mul: 2.6 }); b.tor(0.55, 0.06, x > 0 ? CY : PK, [x, 7.6, z], [PI / 2, 0, 0], { m: 'glow', mul: 2.5 }); k.glow(x, 7.6, z, '#ffc8f0', 2.6); }
  const C = ['#ff6ac0', '#5ae8ff', '#ffd98a', '#a88aff']; for (const s of [-1, 1]) { k.strand([s * 13, 7.3, -19.6], [s * 13, 7.3, -6], 1, 20, C, 0.55, 1.6); k.strand([s * 13, 7.3, -6], [s * 13, 7.3, 6], 0.9, 18, C, 0.55, 1.6); k.strand([s * 13, 7.3, 6], [s * 13, 7.3, 19.8], 1, 20, C, 0.55, 1.6); } k.strand([-13, 7.3, 19.8], [13, 7.3, 19.8], 1.3, 34, C, 0.55, 1.6); k.strand([-13, 7.4, -19.6], [-5.4, 20.4, -25.6], 1.2, 16, C, 0.55, 1.6); k.strand([13, 7.4, -19.6], [5.4, 20.4, -25.6], 1.2, 16, C, 0.55, 1.6);
  k.cone([-13, 1, -22], [-20, 40, -50], 48, 5, PK, 0.16, [16, 14, 0.4, 0]); k.cone([13, 1, -22], [16, 40, -50], 48, 5, CY, 0.16, [16, 14, 0.36, 2]); k.cone([-13, 1, 22], [-16, 40, 50], 48, 5, VI, 0.2, [16, 14, 0.33, 1]); k.cone([13, 1, 22], [16, 40, 50], 48, 5, AM, 0.14, [16, 14, 0.42, 3]);
  // fireworks
  const fw = k.fireworks(k.n(5, 7, 9), k.n(110, 170, 240)); let nf = 0.5; k.upd.push((t, dt, I) => { k.uCheer.value = lerp(k.uCheer.value, 0.4 + I * 0.7, 0.05); nf -= dt * (0.8 + I * 1.4); if (nf < 0) { nf = k.r(0.5, 1.7); const a = -PI / 2 + k.r(-0.75, 0.75) + (R() < 0.25 ? PI : 0), r = k.r(90, 130); fw(cos(a) * r, k.r(34, 62), sin(a) * r, k.pick(['#ff4d9a', '#4de3ff', '#ffd23e', '#8dff7a', '#b27aff', '#ff7a3a']), k.r(14, 25)); } L.pts[0].intensity = 58 + 14 * sin(t * 2.4); L.pts[1].intensity = 58 + 14 * cos(t * 2.1); });
  k.hit('scoreboard', g, [11, 6, 1], [0, 17.8, -26], (c) => { board.setText(['PLEASE SHOOT THE CLOWNS INSTEAD', 'THIS SIGN HAS FEELINGS', '404: MERCY NOT FOUND'][c.count % 3]); c.sfx('glass'); c.toast('SIGN SHOT. SIGN SAD. +3 TOKENS'); c.tokens(3); fw(0, 17.5, -24, '#ff9ae0', 6); }, 1.5);
  k.confetti(k.n(140, 260, 420), ['#ff9ae0', '#8ae8ff', '#ffd98a'], { box: [40, 12, 50], org: [0, 0.3, 0], fall: 0.07, size: 0.12, soft: 1 });
  return { L, board, fog: new THREE.FogExp2('#4a1e68', 0.0032), background: new THREE.Color('#231152') };
}

/* ================================================================= MOON */
function moon(k) {
  const g = k.group, b = k.stat, R = k.R; const CY = '#4df3ff', OR = '#ff8a2a', PU = '#a06bff', PK = '#ff4fa8';
  k.makeEnv([[-1, '#5a5a78', 0.35], [-0.02, '#7a7aa0', 0.5], [0.03, '#1a1c3a', 0.6], [0.4, '#0a0c22', 0.6], [1, '#05060f', 0.5]], [{ d: [0.9, 0.6, 0.5], c: '#fff6e0', i: 24, k: 160 }, { d: [-0.35, 0.35, -1], c: '#5aa0ff', i: 7, k: 30 }, { d: [0, 0.5, -1], c: '#4df3ff', i: 4, k: 40 }, { d: [-1, 0.3, 0.3], c: '#a06bff', i: 5, k: 30 }, { d: [0.8, 0.25, -0.8], c: '#ff8a2a', i: 5, k: 40 }]);
  k.sky({ top: '#070a26', mid: '#121648', hor: '#3a2f86', low: '#0a0c1c', stars: 1.4, milk: '#8a5ad8', sunC: '#6a8aff', sunK: 0.25, sun: [-0.52, 0.42, -1] });
  const L = lights(k, { hemi: ['#b8c8ff', '#6a6488', 1.5], sun: { c: '#fff0d8', i: 2.5, p: [20, 20, 14] }, pts: [[CY, 340, [-8.5, 7.5, -9], 46], [OR, 340, [8.5, 7.5, -9], 46], [PU, 320, [-9, 8, 11], 46], ['#9ab8ff', 260, [6, 9, 18], 46]] });
  buildFloor(k, { kind: 'panel', wood: ['#3a3f66', '#40466f', '#363b60', '#444a76', '#3d4269'], apron: '#23264a', arc: '#5a3aa0', arcA: 0.4, key: '#e0641a', keyA: 0.9, centre: '#141633', rays: ['rgba(77,243,255,.5)', 'rgba(160,107,255,.5)'], line: '#d8fdff', neon: '#4df3ff', neonK: 1.5, trim: '#4df3ff', text: '#d8f6ff', textO: '#0a5a80', side: ['IN SPACE NO ONE HEARS THE REF', 'ONE SMALL STEP, ONE BIG SHOE'], skull: { hair: '#a06bff', hair2: '#dcc8ff', eye: '#4df3ff', ball: '#ff8a2a' }, rough: 0.5, envI: 1.1, dust: 'rgba(170,170,200,.3)' });
  // terrain
  const craters = [[-34, -48, 13], [40, -60, 18], [58, 8, 16], [-52, 14, 15], [-26, 46, 10], [30, 52, 14], [4, -82, 12], [-78, -40, 20], [-19, -27, 3.2], [20, -30, 4], [22, 22, 3.4], [-22, 26, 4], [84, -30, 22], [-19.5, 4, 2.2], [26, -8, 4.5]];
  const H = (x, z) => { const r = hypot(x * 0.93, z * 0.8); let y = -0.12 + (fbm(x * 0.09, z * 0.09) - 0.45) * 2.6 * sstep(17, 30, r) + (fbm(x * 0.5, z * 0.5, 3) - 0.45) * 0.4 * sstep(14, 20, r); for (const [cx, cz, cr] of craters) { const d = hypot(x - cx, z - cz) / cr; if (d < 1.7) { y += d < 1 ? (d * d - 1) * cr * 0.3 + cr * 0.11 * sstep(0.7, 1, d) : cr * 0.11 * pow(1 - (d - 1) / 0.7, 2); } } const m = sstep(66, 128, r + (fbm(x * 0.03, z * 0.03) - 0.45) * 46); y += m * (12 + 46 * pow(fbm(x * 0.021 + 5, z * 0.021 + 8), 1.6) * 1.6 + 10 * abs(vn(x * 0.09, z * 0.09) - 0.5)); return y; };
  { const A = k.n(140, 200, 270), B = k.n(54, 76, 100), P = [], C = [], I = []; const c0 = lin('#4a4d6a'), c1 = lin('#a5a6bc'), c2 = lin('#6a5a96'); for (let j = 0; j <= B; j++) { const r = 12 + 190 * pow(j / B, 1.7); for (let i = 0; i <= A; i++) { const a = (i % A) / A * TAU, x = cos(a) * r * (j < 12 ? 1 : 1), z = sin(a) * r * 1.12, y = H(x, z); P.push(x, y, z); const t = clamp(fbm(x * 0.16, z * 0.16) * 1.25 - 0.1), u = clamp(y / 50); C.push(...[0, 1, 2].map((q) => lerp(lerp(c0[q], c1[q], t), c2[q], u * 0.55))); if (i < A && j) { const q = j * (A + 1) + i, p = q - A - 1; I.push(p, p + 1, q, p + 1, q + 1, q); } } } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); ge.setIndex(I); ge.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMap: k.env, envMapIntensity: 0.4 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define OCT 3\nvarying vec3 vWP;${GLSL_NOISE}`).replace('#include <color_fragment>', '#include <color_fragment>\nfloat dn=length(vWP-cameraPosition); float gr=fbm2(vWP.xz*2.6); float sp=smoothstep(.62,.7,vno(vWP.xz*3.7)); diffuseColor.rgb*=mix(.72+.6*gr-.22*sp,1.,smoothstep(10.,60.,dn));').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ float bh=fbm2(vWP.xz*1.9)*.3; vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition); vec3 r1=cross(dpy,normal),r2=cross(normal,dpx); float dt=dot(dpx,r1); vec3 gg=sign(dt)*(dFdx(bh)*r1+dFdy(bh)*r2); normal=normalize(mix(normalize(abs(dt)*normal-gg),normal,smoothstep(12.,50.,length(vViewPosition)))); }'); }; const me = new THREE.Mesh(ge, m); me.receiveShadow = true; g.add(me); const c = new THREE.Mesh(new THREE.PlaneGeometry(26, 40).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: '#5a5c78', roughness: 1 })); c.position.y = -0.14; g.add(c); }
  for (let i = 0; i < k.n(60, 120, 200); i++) { const a = R() * TAU, r = k.r(15, 60), x = cos(a) * r, z = sin(a) * r * 1.2; if (abs(x) < 14 && abs(z) < 21) continue; const s = k.r(0.12, 0.6) * (1 + r / 34); b.ico([s * 1.2, s * 0.8, s], k.pick(['#8a8ca8', '#6a6c88', '#a4a4bc']), [x, H(x, z) + s * 0.2, z], [R() * 3, R() * 6, R()], { m: 'flat', c2: '#34364e' }); }
  // Earth, wearing a nose
  let earthMad = 0; { const D = new V3(-0.52, 0.42, -1).normalize().multiplyScalar(240), p = k.grp(D.x, D.y, D.z), rad = 46; p.lookAt(0, 1.7, 6);
    const uM = { value: 0 }; const m = new THREE.ShaderMaterial({ defines: { OCT: k.n(4, 5, 6) }, uniforms: { uT: k.uT, uM }, vertexShader: 'varying vec3 vN,vO,vV; void main(){ vO=normalize(position); vN=normalize(mat3(modelMatrix)*position); vec4 w=modelMatrix*vec4(position,1.); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `uniform float uT,uM; varying vec3 vN,vO,vV; ${GLSL_NOISE}
      float tri(vec3 p,float s){ vec3 a=abs(vO); a/=a.x+a.y+a.z; return fbm2(p.yz*s+3.)*a.x+fbm2(p.xz*s+11.)*a.y+fbm2(p.xy*s+23.)*a.z; }
      void main(){ float a=uT*.012; vec3 p=vec3(vO.x*cos(a)-vO.z*sin(a),vO.y,vO.x*sin(a)+vO.z*cos(a)); float h=tri(p,2.3)+.28*(tri(p,7.)-.5); float land=smoothstep(.47,.5,h); vec3 sea=mix(vec3(.01,.06,.24),vec3(.02,.26,.5),smoothstep(.33,.47,h)); vec3 gr=mix(vec3(.10,.34,.10),vec3(.50,.38,.18),smoothstep(.52,.64,h)); vec3 c=mix(sea,gr,land); c=mix(c,vec3(.9,.95,1.),smoothstep(.78,.86,abs(p.y)+.2*(h-.5)));
      float cl=smoothstep(.48,.68,tri(p+vec3(uT*.003,0.,0.),4.2)+.2*(tri(p,13.)-.5)); c=mix(c,vec3(1.),cl*.85); vec3 L=normalize(vec3(.75,.45,.55)); float d=dot(vN,L); float li=smoothstep(-.18,.55,d); vec3 o=c*li*.98; o+=vec3(1.,.7,.3)*land*(1.-cl)*smoothstep(.55,.75,tri(p,22.))*smoothstep(.1,-.2,d)*1.5;
      float f=pow(1.-max(dot(vN,vV),0.),3.); o+=vec3(.25,.6,1.4)*f*(.25+li); o=mix(o,o*vec3(1.8,.5,.4),uM); gl_FragColor=vec4(o,1.); }` });
    p.add(new THREE.Mesh(new THREE.SphereGeometry(rad, 56, 36), m)); const halo = new THREE.Mesh(new THREE.PlaneGeometry(rad * 3.4, rad * 3.4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ float r=length(v)*1.7; float a=exp(-max(r-1.,0.)*7.)*smoothstep(.9,1.,r)*smoothstep(1.7,1.3,r); float s=.45+.55*dot(normalize(v),normalize(vec2(.8,.5))); gl_FragColor=vec4(vec3(.22,.5,1.2)*a*(.35+s*.8),1.); }' })); p.add(halo);
    const f = k.grp(0, 0, 0, 0, p), q = k.batch(f); q.sph(9, '#ff1530', [0, -2, rad + 2], undefined, { m: 'gloss', seg: 28, vs: 18, c2: '#8a0418' }); q.sph(2.2, '#ff9aa8', [3, 2.4, rad + 9.2], [1, 0.7, 0.5], { m: 'glow', mul: 1.5 }); q.build(); const fe = k.grp(0, 0, 0, 0, p), fb = k.batch(fe); for (const s of [-1, 1]) { fb.sph(8, '#ffffff', [s * 15, 14, rad - 5], [0.85, 1.2, 0.5], { m: 'gloss' }); fb.sph(3.4, '#0a0418', [s * 15 + 2, 13, rad - 0.6], [1, 1.2, 0.4], { m: 'gloss' }); fb.box(14, 2.6, 2, '#ff7a1f', [s * 16, 27, rad - 6], [0, 0, s * -0.35]); } fb.tor(17, 2.4, '#d01030', [0, -9, rad - 4], [0.2, 0, PI], { arc: PI, m: 'gloss' }); fb.build(); fe.visible = false; k.upd.push((t, dt) => { earthMad = max(0, earthMad - dt); uM.value = lerp(uM.value, earthMad > 0 ? 0.5 : 0, 0.08); fe.visible = earthMad > 0; const s = 1 + (earthMad > 0 ? abs(sin(t * 9)) * 0.16 : 0); f.scale.set(s, s, 1); p.position.set(D.x + (earthMad > 0 ? sin(t * 40) * 1 : 0), D.y, D.z); });
    k.hit('earth', p, rad * 1.02, [0, 0, 0], (c) => { earthMad = 5; c.sfx('honk', { rate: 0.35 }); c.sfx('thunder'); c.toast(['YOU SHOT EARTH. EVERYONE YOU KNOW LIVES THERE. +20 TOKENS', 'EARTH IS TELLING THE OTHER PLANETS. +20 TOKENS', 'EIGHT BILLION PEOPLE JUST HONKED. +20 TOKENS'][c.count % 3]); c.tokens(20); c.confetti(new V3(0, 5, -8)); }, 5); }
  ledRing(k, ['NO AIR. NO RULES. NO SHOES', 'CHEESE TOURS DAILY', 'LOW GRAVITY, HIGH ANXIETY', 'EARTH IS OVERRATED: 2 STARS', 'KEEP OFF THE GRASS. WAIT, WHAT GRASS'], [...GAPS, FARGAP], { cols: [CY, OR, '#c9a8ff', '#ffffff'], bg: '#070a22', frame: '#2a2f5a', glow: CY });
  portals(k, DOORS, CY, '#3a1aa0', '#c8cce8', '#9af4ff');
  // hologram board between pylons
  const board = makeBoard(k, 'CRATER COURT', { a: CY, b: OR, y: '#fff2a0', bg0: '#0a1a4a', bg1: '#060820' });
  for (const [z, s, y, w] of [[-22, 1, 9.6, 11], [23.4, -1, 9, 10]]) { boardMesh(k, board, w, w / 2, [0, y, z], s > 0 ? 0 : PI, g, 0.06); b.box(w + 0.5, w / 2 + 0.5, 0.3, '#c8cce8', [0, y, z - s * 0.22], [s * 0.06, 0, 0], { m: 'gloss', c2: '#5a5f90' }); for (const q of [-1, 1]) { const x = q * (w / 2 + 1); b.cyl(0.35, 0.9, y + 4.4, '#d0d4f0', [x, (y + 4.4) / 2, z], 0, { m: 'gloss', seg: 8, c2: '#4a4f80' }); b.sph(0.6, q > 0 ? OR : CY, [x, y + 4.8, z], undefined, { m: 'glow', mul: 2.4 }); k.glow(x, y + 4.8, z, q > 0 ? OR : CY, 4); for (let i = 0; i < 6; i++) b.tor(0.95 - i * 0.09, 0.05, q > 0 ? OR : CY, [x, 1 + i * 2.1, z], [PI / 2, 0, 0], { m: 'glow', mul: 2.2, seg: 18, ts: 4 }); b.rod([x, y + 1, z], [q * w / 2, y + 1, z], 0.12, '#9aa0c8', { m: 'metal' }); b.rod([x, y - 1, z], [q * w / 2, y - 1, z], 0.12, '#9aa0c8', { m: 'metal' }); } b.box(w + 0.6, 0.1, 0.35, CY, [0, y + w / 4 + 0.3, z], 0, { m: 'glow', mul: 2.4 }); b.box(w + 0.6, 0.1, 0.35, OR, [0, y - w / 4 - 0.3, z], 0, { m: 'glow', mul: 2.4 }); }
  // astronauts in lawn chairs
  { const fig = (q) => { const S = '#f2f4ff'; for (const s of [-1, 1]) { q.rod([s * 0.36, 0, 0.4], [s * 0.36, 0.95, -0.42], 0.03, '#c8ccd8', { seg: 4 }); q.rod([s * 0.36, 0, -0.35], [s * 0.36, 0.5, 0.42], 0.03, '#c8ccd8', { seg: 4 }); } for (let i = 0; i < 4; i++) { q.box(0.7, 0.03, 0.1, '#fff', [0, 0.42, -0.12 + i * 0.15], 0, { tint: i % 2 ? 1 : 2 }); q.box(0.7, 0.13, 0.03, '#fff', [0, 0.52 + i * 0.16, -0.24 - i * 0.05], [-0.3, 0, 0], { tint: i % 2 ? 1 : 2 }); }
      q.sph(0.27, S, [0, 0.72, -0.05], [1, 1.15, 0.85], { seg: 9, vs: 7 }); q.sph(0.25, S, [0, 1.2, 0], undefined, { seg: 11, vs: 8 }); q.sph(0.2, '#ffb020', [0, 1.21, 0.085], [1, 0.82, 0.95], { seg: 10, vs: 7, c2: '#7a3a10' }); q.box(0.4, 0.45, 0.18, '#c8ccd8', [0, 0.85, -0.32]); q.box(0.18, 0.1, 0.05, '#fff', [0, 0.78, 0.2], 0, { tint: 1 }); for (const s of [-1, 1]) { q.rod([s * 0.13, 0.5, 0.1], [s * 0.15, 0.5, 0.52], 0.105, S, { seg: 6 }); q.rod([s * 0.15, 0.5, 0.52], [s * 0.15, 0.08, 0.62], 0.1, S, { seg: 6 }); q.sph(0.12, '#8a90a8', [s * 0.15, 0.07, 0.7], [0.9, 0.6, 1.5], { seg: 7, vs: 5 }); } q.rod([-0.25, 0.85, 0], [-0.4, 0.62, 0.35], 0.08, S, { seg: 6 }); q.cyl(0.07, 0.05, 0.18, '#fff', [-0.42, 0.72, 0.4], 0, { tint: 2, seg: 7 }); q.rod([0.24, 0.85, 0], [0.5, 1.25, 0.08], 0.08, S, { seg: 6, arm: 1 }); q.sph(0.1, '#8a90a8', [0.52, 1.3, 0.08], undefined, { seg: 7, vs: 5, arm: 1 }); };
    const S = []; const add = (x, z, ry) => { S.push({ x, y: max(0, H(x, z)) - 0.02, z, ry, s: 1.5 }); }; for (let i = 0; i < 11; i++) { const z = -16 + i * 3.1; add(-14.3 - (i % 2) * 1.2, z, PI / 2 + k.r(-0.3, 0.3)); add(14.3 + (i % 2) * 1.2, z + 0.7, -PI / 2 + k.r(-0.3, 0.3)); if (k.qi) { add(-17.6, z + 1.4, PI / 2 + k.r(-0.3, 0.3)); add(17.6, z + 2, -PI / 2 + k.r(-0.3, 0.3)); } } for (let i = 0; i < 7; i++) add(-9 + i * 3, 21.2, PI + k.r(-0.3, 0.3)); add(-8.6, -21, 0.35); add(8.8, -21, -0.35); add(-11, -20.4, 0.6); add(11, -20.4, -0.6); crowd(k, S, fig, [OR, CY, PK, '#7dff9a', '#ffe03e'], ['#ffffff', '#ffffff', '#2a3f9a']);
    // umbrellas, coolers, grill
    S.forEach((s, i) => { if (i % 4) return; const x = s.x - sin(s.ry) * 0.9, z = s.z - cos(s.ry) * 0.9 + 0.8, c = [PK, OR, CY, '#ffe03e'][floor(i / 4) % 4]; b.cyl(0.04, 0.04, 3.4, '#fff', [x, s.y + 1.7, z], 0, { seg: 6 }); for (let j = 0; j < 10; j++) { const a = j / 10 * TAU, a2 = (j + 1) / 10 * TAU; b.tri([[x, s.y + 3.6, z], [x + cos(a2) * 1.6, s.y + 2.95, z + sin(a2) * 1.6], [x + cos(a) * 1.6, s.y + 2.95, z + sin(a) * 1.6]], j % 2 ? '#ffffff' : c, { m: 'two' }); } b.box(0.7, 0.5, 0.5, c, [x + 0.7, s.y + 0.25, z + 0.3], i, { m: 'gloss' }); b.box(0.74, 0.12, 0.54, '#fff', [x + 0.7, s.y + 0.54, z + 0.3], i, { m: 'gloss' }); }); }
  const puff = k.smoke(k.n(40, 60, 90)), burst = k.fireworks(3, k.n(80, 120, 160));
  // the lawnmower, and its only stripe of lawn
  { const yard = [-20.5, -14.5]; const lawn = k.batch(g); for (let i = 0; i < k.n(300, 700, 1200); i++) { const a = R() * TAU, r = sqrt(R()) * 4.6, x = yard[0] + cos(a) * r, z = yard[1] + sin(a) * r * 1.35; const mown = floor((x + 40) / 1.1) % 2; const h = mown ? 0.2 : 0.5; lawn.add(prim('cyl', 0, 1, 3, 1), mown ? '#7dff5a' : '#35c04a', [x, H(x, z) + h / 2, z], [k.r(-0.3, 0.3), R() * 6, k.r(-0.3, 0.3)], [0.07, h, 0.07], { c2: '#0f5a2a' }); } lawn.build(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, x = yard[0] + cos(a) * 5, z = yard[1] + sin(a) * 6.5; b.box(0.5, 0.75, 0.1, '#fff', [x, H(x, z) + 0.35, z], -a + PI / 2); b.cone(0.3, 0.3, '#fff', [x, H(x, z) + 0.85, z], -a + PI / 2, { seg: 4 }); } k.sign('PLEASE\nKEEP OFF\nTHE LAWN', 1.9, 1.5, { bg: '#1a5a2a', fg: '#ffffff', glow: '#7dff5a', k: 1.1, pos: [-15.9, 1.5, -18.6], ry: 0.75 }); b.rod([-15.95, -0.2, -18.65], [-15.95, 0.9, -18.65], 0.07, '#fff');
    const p = k.grp(yard[0], 0, yard[1]), q = k.batch(p); q.box(1.5, 0.45, 2.1, '#e0201f', [0, 0.65, 0], 0, { m: 'gloss' }); q.sph(0.75, '#ff3a2a', [0, 0.85, 0.75], [0.9, 0.65, 0.9], { m: 'gloss' }); q.box(0.9, 0.12, 0.7, '#1a1620', [0, 0.95, -0.5]); q.box(0.9, 0.7, 0.12, '#1a1620', [0, 1.3, -0.85], [-0.15, 0, 0]); q.rod([0, 0.95, 0.15], [0, 1.5, -0.1], 0.04, '#222'); q.tor(0.26, 0.04, '#222', [0, 1.52, -0.12], [1.1, 0, 0]); for (const [x, z, r] of [[-0.8, -0.65, 0.5], [0.8, -0.65, 0.5], [-0.7, 0.8, 0.32], [0.7, 0.8, 0.32]]) { q.tor(r * 0.72, r * 0.3, '#17151c', [x, r, z], [0, PI / 2, 0], { ts: 8, seg: 16 }); q.sph(r * 0.45, '#ffd23e', [x, r, z], [0.5, 1, 1], { m: 'gloss', seg: 8, vs: 6 }); } q.cyl(1.05, 1.05, 0.18, '#ffd23e', [0, 0.32, 0.05], 0, { m: 'gloss', seg: 18 }); for (const s of [-1, 1]) q.sph(0.14, '#fff6c0', [s * 0.35, 0.95, 1.36], undefined, { m: 'glow', mul: 4 }); q.cyl(0.05, 0.05, 0.5, '#ccc', [0.45, 1.3, 0.7], 0, { m: 'metal' }); q.sph(0.16, '#ff1530', [0, 0.95, 1.5], undefined, { m: 'glow', mul: 1.5 }); q.build(); let run = 0, a = 0, sm = 0; k.upd.push((t, dt) => { run = max(0, run - dt); const v = run > 0 ? 2.6 : 0.42; a += v * dt; const rx = run > 0 ? 3.4 : 2.7, x = yard[0] + cos(a) * rx, z = yard[1] + sin(a) * rx * 1.4; p.position.set(x, H(x, z) + 0.05 + abs(sin(t * 17)) * 0.05 + (run > 0 ? abs(sin(t * 5)) * 0.9 : 0), z); p.rotation.set(run > 0 ? -0.3 : 0, atan2(-sin(a) * rx, cos(a) * rx * 1.4), sin(t * 31) * 0.02); sm -= dt; if (sm < 0) { sm = run > 0 ? 0.06 : 0.35; puff(x, p.position.y + 1.5, z, { v: [0, 0.9, 0], s: 0.7, l: 1.8, a: 0.45, c: run > 0 ? '#7dff5a' : '#c0c4e0' }); } });
    k.hit('lawnmower', p, 1.7, [0, 0.9, 0.2], (c) => { run = 6; c.sfx('zamboni', { rate: 1.8 }); c.sfx('honk'); c.toast(['WHO LEFT THE LAWNMOWER RUNNING? +10 TOKENS', 'LAWN AND DISORDER. +10 TOKENS', 'IT HAS TASTED FREEDOM. +10 TOKENS'][c.count % 3]); c.tokens(10); c.rain('grass'); c.confetti(); }, 6); }
  // flag with a clown nose
  { const x = 14.6, z = -19.4; b.cyl(0.06, 0.08, 6.4, '#e8ecff', [x, 3.2, z], 0, { m: 'metal' }); b.sph(0.16, '#ffd23e', [x, 6.45, z], undefined, { m: 'gloss' }); const [c, q] = canvas(512, 320); for (let i = 0; i < 8; i++) { q.fillStyle = i % 2 ? '#ffffff' : ['#ff3b5c', '#ff8a2a', '#2b8bff', '#a06bff'][i / 2]; q.fillRect(0, i * 40, 512, 40); } q.fillStyle = '#141a4a'; q.beginPath(); q.arc(256, 160, 128, 0, TAU); q.fill(); drawSkull(q, 256, 172, 88, { back: false }); const ge = new THREE.PlaneGeometry(4, 2.5, 20, 6); ge.translate(2, 0, 0); const m = new THREE.MeshStandardMaterial({ map: k.texture(c), side: THREE.DoubleSide, roughness: 0.7, emissive: '#ffffff', emissiveIntensity: 0.18 }); m.emissiveMap = m.map; m.onBeforeCompile = (s) => { s.uniforms.uT = k.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', 'vec3 transformed=position; transformed.z+=sin(position.x*2.2-uT*3.)*.16*position.x*.5; transformed.y+=sin(position.x*1.4-uT*2.)*.05*position.x;'); }; const f = k.grp(x, 5.1, z, -0.25); f.add(new THREE.Mesh(ge, m)); const nb = k.batch(f); nb.sph(0.21, '#ff1530', [2, -0.17, 0.32], undefined, { m: 'glow', mul: 1.25, c2: '#a00418', seg: 18, vs: 12 }); nb.build(); let sp = 0; k.upd.push((t, dt) => { sp = max(0, sp - dt); f.rotation.y = -0.25 + (sp > 0 ? sp * 11 : 0); }); k.hit('flag', f, [4.2, 2.8, 1.2], [2, 0, 0], (c) => { sp = 2.5; c.sfx('honk'); c.sfx('unlock'); c.toast(['ONE SMALL HONK FOR MAN. +6 TOKENS', 'THIS LAND IS CLOWN LAND. +6 TOKENS'][c.count % 2]); c.tokens(6); c.confetti(); }, 2.6); }
  // UFO tractor-beaming a cow
  { const X = 27, Z = -34, p = k.grp(X, 17, Z), q = k.batch(p); q.sph(4.4, '#c8cce8', [0, 0, 0], [1, 0.22, 1], { m: 'metal', c2: '#5a5f90', seg: 30, vs: 14 }); q.sph(1.9, '#7df9c0', [0, 0.7, 0], [1, 0.95, 1], { m: 'gloss', c2: '#1a8a70' }); q.tor(3.4, 0.16, PK, [0, -0.45, 0], [PI / 2, 0, 0], { m: 'glow', mul: 2.6, seg: 36 }); q.cyl(1.5, 1.8, 0.3, '#b0ffd8', [0, -0.95, 0], 0, { m: 'glow', mul: 3, seg: 20 }); q.sph(0.34, '#1a4a30', [0.4, 1.1, 1.5], [0.7, 1.2, 0.5]); q.sph(0.34, '#1a4a30', [-0.4, 1.1, 1.5], [0.7, 1.2, 0.5]); q.build(); const G = { P: [], C: [], S: [] }; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; k.glow(cos(a) * 4.3, 0, sin(a) * 4.3, i % 2 ? '#7dffd0' : '#ffd23e', 0.9, 8, i * 1.05, G); } k.points(G, p); k.cones.push({ pos: new V3(X, 16.2, Z), tgt: new V3(X, 0, Z), len: 17.5, rad: 5.2, c: lin('#5affb8', 0.85), sweep: null }); const c = k.grp(X, 6, Z), cb = k.batch(c); cb.sph(1, '#fbf6ff', [0, 0, 0], [0.8, 0.8, 1.35], { c2: '#b0a8c0' }); for (const [a, y, z, s] of [[0.55, 0.3, 0.4, 0.42], [-0.6, 0.1, -0.4, 0.45], [0.3, 0.6, -0.7, 0.36], [-0.4, 0.55, 0.5, 0.3]]) cb.sph(s, '#1a1420', [a, y, z], [1, 0.7, 1.1]); for (const [a, z] of [[0.4, 0.8], [-0.4, 0.8], [0.4, -0.8], [-0.4, -0.8]]) cb.rod([a, -0.4, z], [a * 1.4, -1.3, z * 1.2], 0.15, '#fbf6ff', { seg: 6 }); cb.sph(0.5, '#fbf6ff', [0, 0.55, 1.6], [0.85, 0.85, 1.1]); cb.sph(0.32, '#ff9ab0', [0, 0.4, 2.05], [1, 0.75, 0.6]); cb.sph(0.15, '#ff1530', [0, 0.55, 2.3], undefined, { m: 'glow', mul: 1.4 }); for (const s of [-1, 1]) { cb.sph(0.09, '#0a0410', [s * 0.25, 0.8, 1.95]); cb.rod([s * 0.25, 0.9, 1.5], [s * 0.5, 1.3, 1.45], 0.07, '#ffe0a0', { r2: 0.02 }); cb.sph(0.2, '#fbf6ff', [s * 0.6, 0.7, 1.45], [1.4, 0.6, 0.4]); } cb.sph(0.3, '#ff9ab0', [0, -0.75, -0.6]); cb.build(); let yank = 0; k.upd.push((t, dt) => { yank = max(0, yank - dt); p.position.y = 17 + sin(t * 0.8) * 0.5; p.rotation.y = t * 0.7; p.rotation.z = sin(t * 0.6) * 0.06; const u = yank > 0 ? 1 - yank / 5 : 0; c.position.set(X + sin(t * 0.7) * 0.5, (yank > 0 ? 6 + sin(u * PI) * 7 : 5.5 + sin(t * 0.55) * 2.6), Z); c.rotation.set(t * (0.5 + (yank > 0 ? 6 : 0)), t * 0.4, sin(t * 0.3)); }); k.hit('ufo-cow', c, 2.2, [0, 0, 0.3], (e) => { yank = 5; e.sfx('moo'); e.sfx('boing'); e.toast(['THE COW CHOSE THIS LIFE. +15 TOKENS', 'MOOOOON. +15 TOKENS', 'STEAKS HAVE NEVER BEEN HIGHER. +15 TOKENS'][e.count % 3]); e.tokens(15); e.rain('milk'); e.confetti(); burst(X, 8, Z, '#7dffd0', 6); }, 5); }
  // lander, rover, dish, domes
  { const x = -29, z = -36, y = H(x, z) + 0.3; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { b.rod([x + sx * 1.8, y + 3, z + sz * 1.8], [x + sx * 4, y, z + sz * 4], 0.16, '#d8b050', { m: 'metal' }); b.cyl(0.8, 0.9, 0.2, '#d8b050', [x + sx * 4, y, z + sz * 4], 0, { m: 'metal' }); } b.cyl(2.8, 3, 2.2, '#ffb83a', [x, y + 3.2, z], 0, { m: 'metal', seg: 8, c2: '#a04a10' }); b.sph(2.5, '#fff3e6', [x, y + 6.2, z], [1, 0.95, 1], { m: 'gloss', c2: '#a8a0c0' }); b.sph(0.6, '#ff1530', [x + 0.4, y + 6, z + 2.5], undefined, { m: 'glow', mul: 1.5 }); for (const s of [-1, 1]) { b.sph(0.5, CY, [x + s * 1 + 0.3, y + 7, z + 2.1], [0.8, 1.2, 0.5], { m: 'glow', mul: 1.6 }); b.ico(1.0, OR, [x + s * 2.5, y + 6.9, z], s, { d: 1 }); b.ico(0.8, OR, [x + s * 2.6, y + 5.8, z], s, { d: 1 }); } b.tor(1.1, 0.2, '#d01030', [x + 0.3, y + 5.4, z + 2.1], [0.2, 0, PI], { arc: PI }); b.rod([x, y + 8.4, z], [x, y + 11, z], 0.06, '#ccc', { m: 'metal' }); b.sph(0.2, '#ff2030', [x, y + 11, z], undefined, { m: 'glow', mul: 3 }); k.glow(x, y + 11, z, '#ff2030', 3, 3, 0); }
  for (const [x, z, r, c] of [[36, 6, 6, CY], [44, 18, 4.4, PK], [-40, 30, 6.5, OR], [-33, 41, 4, CY], [38, 34, 5, PU]]) { const y = H(x, z) - 0.6; b.add(new THREE.SphereGeometry(1, 24, 10, 0, TAU, 0, PI / 2), '#d8dcf6', [x, y, z], 0, r, { m: 'gloss', c2: '#5a5f90' }); b.tor(r * 1.01, 0.22, c, [x, y + 0.7, z], [PI / 2, 0, 0], { m: 'glow', mul: 2.2, seg: 40, ts: 5 }); const n = floor(r * 3); for (let i = 0; i < n; i++) { const a = i / n * TAU; b.box(0.7, 0.8, 0.3, '#ffd98a', [x + cos(a) * r * 0.9, y + r * 0.43, z + sin(a) * r * 0.9], [0, -a + PI / 2, 0], { m: 'glow', mul: 1.8 }); } }
  { const x = 32, z = -14, y = H(x, z); b.cyl(0.5, 1.3, 5, '#c8cce8', [x, y + 2.4, z], 0, { m: 'gloss' }); const p = k.grp(x, y + 5.6, z), q = k.batch(p); q.add(new THREE.SphereGeometry(1, 26, 8, 0, TAU, 0, 1.05), '#f0f2ff', [0, 0, 0], [-PI / 2, 0, 0], [4.4, 3, 4.4], { m: 'two', ao: 0.7 }); q.rod([0, 0, -3], [0, 0, 2.4], 0.1, '#ccc'); q.sph(0.4, '#ff1530', [0, 0, 2.4], undefined, { m: 'glow', mul: 2.4 }); q.build(); k.upd.push((t) => { p.rotation.set(-0.5, -0.9 + sin(t * 0.25) * 0.8, 0, 'YXZ'); }); }
  // orbiting rubber duck with halo ring, plus shooting stars
  { const p = k.grp(), q = k.batch(p); q.sph(2.2, '#ffe03e', [0, 0, 0], [1.3, 0.85, 1], { m: 'gloss', seg: 20, vs: 14 }); q.sph(1.4, '#ffe03e', [1.7, 2.3, 0], undefined, { m: 'gloss', seg: 18, vs: 12 }); q.sph(0.6, '#ff7a1f', [3.1, 2.1, 0], [1.2, 0.5, 1], { m: 'gloss' }); for (const s of [-1, 1]) q.sph(0.2, '#0a0410', [2.6, 2.8, s * 0.75], undefined, { m: 'gloss' }); q.cone(0.9, 1.5, '#ffe03e', [-2.8, 1, 0], [0, 0, 0.9], { m: 'gloss' }); q.sph(1.75, '#bfe8ff', [1.7, 2.4, 0], undefined, { m: 'glass', seg: 20, vs: 14 }); q.tor(1.45, 0.16, '#c8cce8', [1.6, 1.2, 0], [PI / 2, 0, 0], { m: 'metal' }); q.build(); k.upd.push((t) => { const a = t * 0.05 - 1.15; p.position.set(cos(a) * 62, 32 + sin(t * 0.2) * 3, sin(a) * 62); p.rotation.set(t * 0.13, -a - PI / 2, sin(t * 0.2) * 0.5); }); }
  { const n = 5, q = k.batch(g); q.tri([[0, 0.14, 0], [0, -0.14, 0], [-14, 0, 0]], '#bfe0ff', { m: 'glow2', mul: 2.4 }); q.tri([[0, 0, 0.14], [0, 0, -0.14], [-14, 0, 0]], '#bfe0ff', { m: 'glow2', mul: 2.4 }); const [im] = q.inst(n), S = Array.from({ length: n }, () => ({ s: -9 })); im.material.fog = false; k.upd.push((t) => { S.forEach((o, i) => { if (t - o.s > (o.w || 0)) { o.s = t; o.w = k.r(2, 8); o.a = R() * TAU; o.y = k.r(70, 120); o.d = R() * TAU; } const u = (t - o.s) * 1.3; if (u > 1) { _m.makeScale(0.0001, 0.0001, 0.0001); } else { _e.set(0, o.d, -0.35); _m.makeRotationFromEuler(_e).scale(_s.setScalar(sin(u * PI) + 0.001)); _v.set(1, 0, 0).applyEuler(_e); _m.setPosition(cos(o.a) * 170 + _v.x * u * 110, o.y + _v.y * u * 110, sin(o.a) * 170 + _v.z * u * 110); } im.setMatrixAt(i, _m); }); im.instanceMatrix.needsUpdate = true; }); }
  // light masts and strings
  const P = [[-13, -19.6], [13, -19.6], [-13, 19.8], [13, 19.8], [-13, 0 - 4.6], [13, -4.6], [-13, 4.6], [13, 4.6]]; P.forEach(([x, z], i) => { const c = x > 0 ? OR : CY; b.cyl(0.1, 0.2, 8, '#d0d4f0', [x, 4, z], 0, { m: 'gloss', c2: '#4a4f80' }); b.box(1.5, 0.3, 0.6, '#2a2f5a', [x * 0.985, 8.1, z], [0, 0, x > 0 ? 0.35 : -0.35]); b.box(1.3, 0.08, 0.45, '#ffffff', [x * 0.98, 7.92, z], [0, 0, x > 0 ? 0.35 : -0.35], { m: 'glow', mul: 3.4 }); k.glow(x * 0.98, 7.9, z, '#cfe8ff', 2.8); k.cone([x, 7.9, z], [x * 0.4, 0, z * 0.85], 9.6, 2.7, i % 2 ? '#a8c8ff' : '#c8b0ff', 0.16); b.sph(0.14, c, [x, 8.5, z], undefined, { m: 'glow', mul: 3 }); });
  const C = ['#8af4ff', '#ffb06a', '#c8a8ff', '#ff9ad0']; for (const s of [-1, 1]) { k.strand([s * 13, 7.6, -19.6], [s * 13, 7.6, -4.6], 0.9, 20, C, 0.5, 1.4); k.strand([s * 13, 7.6, -4.6], [s * 13, 7.6, 4.6], 0.7, 14, C, 0.5, 1.4); k.strand([s * 13, 7.6, 4.6], [s * 13, 7.6, 19.8], 0.9, 20, C, 0.5, 1.4); }
  k.hit('scoreboard', g, [11.6, 6, 1], [0, 9.6, -22.4], (c) => { board.setText(['HOUSTON, WE HAVE A JERK', 'SPACE GLASS IS EXPENSIVE', 'PIXELS LOST: 7'][c.count % 3]); c.sfx('glass'); c.toast('IN SPACE, THE SCOREBOARD CAN STILL SEE YOU. +3 TOKENS'); c.tokens(3); burst(0, 9.6, -21, CY, 5); }, 1.5);
  k.confetti(k.n(140, 260, 420), ['#cfe0ff', '#a8b8ff', '#ffe0c0'], { box: [44, 12, 54], org: [0, 0.2, 0], fall: 0.04, size: 0.1, soft: 1 });
  k.upd.push((t, dt, I) => { k.uCheer.value = lerp(k.uCheer.value, 0.35 + I * 0.7, 0.05); L.pts[0].intensity = 50 + 10 * sin(t * 1.7); L.pts[1].intensity = 50 + 10 * cos(t * 1.5); });
  return { L, board, fog: new THREE.FogExp2('#151a44', 0.0024), background: new THREE.Color('#070922') };
}

/* =============================================================== MARKET */
function market(k) {
  const g = k.group, b = k.stat, R = k.R, GR = '#0f8a52', YE = '#ffd21f', RE = '#e3202f', CR = '#fff6e0';
  k.makeEnv([[-1, '#4a5650', 0.4], [-0.05, '#7d8c84', 0.5], [0.3, '#a8b8b2', 0.6], [1, '#dcebf0', 0.7]], [{ d: [0.4, 1, -0.3], c: '#ffffff', i: 6, k: 40 }, { d: [-0.4, 1, 0.3], c: '#f0fbff', i: 6, k: 40 }, { d: [0, 0.3, -1], c: '#9fe8ff', i: 4, k: 30 }]);
  k.sky({ top: '#0b1420', mid: '#14202c', hor: '#1c2c38', low: '#10181e' });
  const L = lights(k, { hemi: ['#f4fbff', '#6b7a6e', 1.45], sun: { c: '#fffdf2', i: 1.35, p: [7, 28, 10] }, pts: [['#8fe6ff', 260, [0, 6, -20], 44], ['#fff2c8', 200, [-15, 10, 2], 46], ['#fff2c8', 200, [15, 10, 2], 46], ['#ffe2a8', 200, [0, 8, 22], 46]] });
  buildFloor(k, { kind: 'panel', wood: ['#8fb3a6', '#86aa9d', '#98bbad', '#8baea4', '#93b5a2'], apron: '#0d7a48', arc: '#ffcf33', arcA: 0.5, key: '#e0263a', centre: '#0d7a48', rays: ['rgba(224,38,58,.9)', 'rgba(255,246,224,.9)'], line: '#fffdf0', trim: '#ffd21f', text: '#fff3c4', textO: '#063d24', side: ['UNEXPECTED CLOWN IN BAGGING AREA', 'PLEASE BLEED IN AISLE 3 ONLY'], skull: { eye: '#ffd21f' }, rough: 0.5, envI: 0.7, tone: 0.6,
    apronArt: (q) => { for (let z = -18; z < 18; z += 1.2) for (const s of [-1, 1]) { q.fillStyle = 'rgba(255,210,31,.85)'; q.beginPath(); q.moveTo(s * 11.35, z); q.lineTo(s * 11.35, z + 0.6); q.lineTo(s * 10.85, z + 0.3); q.fill(); } } });
  // shop floor beyond the court
  { const [c, q] = canvas(256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { q.fillStyle = (i + j) % 2 ? '#a9b8a8' : '#8a9d90'; q.fillRect(i * 64, j * 64, 64, 64); q.fillStyle = 'rgba(40,50,40,.3)'; q.fillRect(i * 64, j * 64, 64, 2); q.fillRect(i * 64, j * 64, 2, 64); } const ge = new THREE.PlaneGeometry(60, 72); ge.rotateX(-PI / 2); const m = new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ map: k.texture(c, { repeat: [15, 18] }), roughness: 0.45, envMap: k.env, envMapIntensity: 0.6 })); m.position.y = -0.05; m.receiveShadow = true; g.add(m); }
  ledRing(k, ['CLEANUP ON AISLE YOU', 'BUY ONE, GET ONE CONSEQUENCE', 'TODAY ONLY: YESTERDAY\'S FISH', 'LOYALTY CARD HOLDERS WILL BE SPARED LAST', 'OUR EGGS ARE FREE RANGE. WE CANNOT FIND THEM'], [...GAPS, FARGAP], { frame: GR, glow: YE, bg: '#06281a', cols: [YE, '#ffffff', '#ff6a72', '#8dffbe'], k: 1.35 });
  portals(k, [...DOORS, { x: 0, z: -19.6, ry: 0, s: 1.35 }], GR, YE, RE, '#fff0a8');

  // stock: every tin and box in the shop is two instanced meshes
  const stock = { tin: [], box: [] }, PC = ['#ff3b4a', '#ffd21f', '#2f8bff', '#2fc46a', '#ff8a1f', '#b45cff', '#ff6fb5', '#fff4dc', '#23cfd0'];
  const put = (x, y, z, w, h, ry, c) => { const t = R() < 0.5; stock[t ? 'tin' : 'box'].push([x, y + h / 2, z, t ? w * 0.92 : w, h, t ? w * 0.92 : w * 0.6, ry, c]); };
  const gap = k.n(1.0, 0.66, 0.52);
  const shelf = (ax, az, bx, bz, y, h, ry) => { const d = hypot(bx - ax, bz - az), n = floor(d / gap); let c = k.pick(PC), run = 0; for (let i = 0; i < n; i++) { if (run-- <= 0) { c = k.pick(PC); run = 3 + floor(R() * 4); } if (R() < 0.06) continue; const t = (i + 0.5) / n; put(lerp(ax, bx, t), y, lerp(az, bz, t), gap * 0.86, h * k.r(0.78, 1), ry, c); } };

  // side stands: stepped shelving, stocked along the front lip, shoppers behind
  const rows = 5, seats = [], gs = k.n(1.5, 1.15, 0.95);
  for (const s of [-1, 1]) {
    for (let i = 0; i < rows; i++) { const x0 = 13.9 + i * 1.5, y = 1.1 + i * 0.95;
      b.box(1.5, y, 36, i % 2 ? '#b9c6bb' : '#d3dacd', [s * (x0 + 0.75), y / 2, 0], 0, { ao: 0.75 }); b.box(0.08, 0.24, 36, i % 2 ? RE : YE, [s * (x0 - 0.02), y - 0.12, 0], 0, { m: 'gloss' });
      for (let z = -17; z <= 17; z += 1.7) b.box(0.05, 0.17, 0.5, '#fff', [s * (x0 - 0.06), y - 0.12, z + (i % 2) * 0.8], 0, { ao: 1 });
      shelf(s * (x0 + 0.24), -17.7, s * (x0 + 0.24), 17.7, y, 0.42, s > 0 ? -PI / 2 : PI / 2);
      for (let z = -17.2; z <= 17.2; z += gs) { if (R() < 0.08) continue; seats.push({ x: s * (x0 + 0.95), y, z: z + k.r(-0.15, 0.15), ry: -s * PI / 2 + k.r(-0.25, 0.25), s: k.r(1.12, 1.36) }); } }
    // tall back gondola
    b.box(0.5, 11, 38, '#93a598', [s * 22.7, 5.5, 0], 0, { ao: 0.8 });
    for (let j = 0; j < 4; j++) { const y = 5.5 + j * 1.35; b.box(1.1, 0.12, 38, '#f6f7ee', [s * 22, y, 0]); b.box(0.06, 0.24, 38, j % 2 ? YE : RE, [s * 21.44, y, 0], 0, { m: 'gloss' }); shelf(s * 21.85, -18.6, s * 21.85, 18.6, y + 0.06, 0.95, s > 0 ? -PI / 2 : PI / 2); }
    for (let z = -19; z <= 19; z += 4.75) b.box(1.2, 11, 0.14, '#e9eee6', [s * 22, 5.5, z]);
    b.box(1.3, 0.9, 38.3, GR, [s * 22, 11.2, 0], 0, { m: 'gloss' });
    // checkout belt running the length of the court
    b.box(1.15, 0.72, 35.5, '#8f9c98', [s * 12.95, 0.36, 0], 0, { m: 'metal' }); b.box(0.1, 0.16, 35.5, YE, [s * 12.36, 0.78, 0], 0, { m: 'gloss' }); b.box(0.1, 0.16, 35.5, YE, [s * 13.54, 0.78, 0], 0, { m: 'gloss' });
  }
  crowd(k, seats, (q) => { clownSeat(q, k.qi); q.box(0.46, 0.2, 0.28, '#e3202f', [0, 0.34, 0.36]); q.box(0.14, 0.2, 0.14, '#ffd21f', [0.1, 0.5, 0.36]); }, ['#ff3b5c', '#ffd23e', '#2b7bff', '#3ddc84', '#b14dff', '#ff8a1f', '#ff6fb5'], ['#ff5a1f', '#ffe03e', '#32d0ff', '#6dff6a', '#ff52b0', '#a35bff', '#ff2f3d']);
  // belts and their groceries
  { const [c, q] = canvas(64, 64); q.fillStyle = '#23282c'; q.fillRect(0, 0, 64, 64); q.fillStyle = '#474f55'; q.fillRect(0, 0, 64, 9); const tx = k.texture(c, { repeat: [1, 50] }), m = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7, envMap: k.env, envMapIntensity: 0.5 });
    const P = []; for (const s of [-1, 1]) P.push(...[[-0.52, -17.7], [-0.52, 17.7], [0.52, 17.7], [0.52, -17.7]].map(([x, z]) => [s * 12.95 + x, 0.74, z])); const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0], 2)); ge.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); ge.computeVertexNormals(); g.add(new THREE.Mesh(ge, m));
    const n = 32, a = k.batch(); a.cyl(0.24, 0.24, 0.66, '#fff', [0, 0.33, 0], 0, { m: 'gloss', seg: 12 }); a.cyl(0.1, 0.22, 0.24, '#ddd', [0, 0.77, 0], 0, { m: 'gloss', seg: 12 }); const bot = a.inst(n)[0]; const a2 = k.batch(); a2.box(0.62, 0.72, 0.34, '#fff', [0, 0.36, 0], 0, { m: 'gloss' }); const bx = a2.inst(n)[0];
    for (let i = 0; i < n; i++) { bot.setColorAt(i, _c.set(PC[i % PC.length])); bx.setColorAt(i, _c.set(PC[(i * 4 + 2) % PC.length])); }
    k.upd.push((t) => { tx.offset.y = -(t * 1.6 / 35.4 * 50) % 1; for (const [im, o] of [[bot, 0], [bx, 1.1]]) { for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, z = ((floor(i / 2) * 2.2 + o + t * 1.6) % 35.2) - 17.6; _m.makeRotationY(PI / 2 + sin(i * 7) * 0.5); _m.setPosition(s * 12.95 + sin(i * 3) * 0.12, 0.75, z); im.setMatrixAt(i, _m); } im.instanceMatrix.needsUpdate = true; } }); }

  // far wall: giant freezers, lit from inside
  const FZ = -25; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (5.6 + i * 4.3);
    b.box(4.3, 7.4, 0.3, '#bdf2ff', [x, 3.9, FZ - 1.2], 0, { m: 'glow', mul: 0.42, c2: '#3a9cc4' }); b.box(4.3, 0.7, 2.6, '#e8f4f6', [x, 0.35, FZ], 0, { m: 'gloss' }); b.box(4.3, 0.5, 2.6, '#e8f4f6', [x, 7.7, FZ], 0, { m: 'gloss' });
    for (const q of [-2.08, 2.08]) b.box(0.22, 7, 2.6, '#dcebee', [x + q, 4, FZ], 0, { m: 'gloss' }); b.box(0.12, 1.8, 0.16, '#8d9aa0', [x + 1.6, 3.8, FZ + 1.42], 0, { m: 'metal' });
    for (let j = 0; j < 4; j++) { const y = 0.75 + j * 1.72; if (j) b.box(4.0, 0.08, 1.4, '#eafcff', [x, y - 0.04, FZ - 0.2], 0, { ao: 1 }); shelf(x - 1.9, FZ + 0.25, x + 1.9, FZ + 0.25, y, 1.25, 0); }
    b.box(4.0, 6.7, 0.05, '#d8f8ff', [x, 4.1, FZ + 1.3], 0, { m: 'glass' }); for (const q of [-1.9, 1.9]) for (let y = 1.2; y < 7.3; y += 0.75) k.glow(x + q, y, FZ + 1.36, '#9cecff', 0.3); }
  b.box(44, 1.9, 1.2, GR, [0, 8.95, FZ + 0.8], 0, { m: 'gloss' }); b.box(44, 0.16, 1.3, YE, [0, 8.0, FZ + 0.8], 0, { m: 'glow', mul: 1.1 });
  for (const [t, x] of [['FROZEN FEELINGS', -13.6], ['ICE. JUST ICE.', 13.6]]) k.sign(t, 11, 1.6, { bg: '#0f8a52', fg: YE, border: false, glow: '#063d24', k: 1.2, pos: [x, 8.97, FZ + 1.42] });
  // stockroom arch behind the far door
  b.box(6.6, 8, 1.6, '#f3f5ec', [0, 4, FZ + 2.6], 0, { ao: 0.7 }); b.box(6.9, 0.5, 1.8, RE, [0, 8, FZ + 2.6], 0, { m: 'gloss' }); k.sign('STAFF ONLY\nTHEY ARE NOT STAFF', 5.6, 1.7, { bg: RE, fg: ['#ffffff', YE], border: false, k: 0.95, pos: [0, 6.75, FZ + 3.42] });
  // walls of tins
  { const r = 0.52, h = 1.05; for (const s of [-1, 1]) for (let j = 0; j < 6; j++) { const n = 6 - j; for (let i = 0; i < n; i++) stock.tin.push([s * 6.6 + (i - (n - 1) / 2) * r * 2.04, h * (j + 0.5), -20.8, r * 2, h, r * 2, i + j, j % 2 ? '#ff3b4a' : '#ffd21f']); } }
  for (const s of [-1, 1]) k.sign(s < 0 ? 'BEANS.\nPROBABLY.' : 'DO NOT TAKE\nTHE BOTTOM ONE', 2.4, 1.1, { bg: CR, fg: ['#e3202f', '#10264d'], glow: YE, k: 1, pos: [s * 6.6, 7.25, -20.5] }), b.rod([s * 6.6, 5.6, -20.8], [s * 6.6, 6.8, -20.6], 0.05, '#889', { m: 'metal' });

  // giant wet floor sign
  { const w = k.grp(13.4, 0, -20.6, -0.35), q = k.batch(w); for (const s of [-1, 1]) q.box(3.5, 6.8, 0.2, '#ffc400', [0, 3.3, s * 0.85], [-s * 0.24, 0, 0], { m: 'gloss', ao: 0.85 }); q.box(1.3, 0.4, 0.5, '#e0a800', [0, 6.7, 0], 0, { m: 'gloss' }); q.build();
    k.sign('', 3.1, 6.0, { bg: '#ffc400', border: false, k: 1, parent: w, pos: [0, 3.3, 1.0], rx: -0.24, draw: (q2, W, H) => { q2.strokeStyle = '#1a1408'; q2.fillStyle = '#1a1408'; q2.lineWidth = 16; q2.beginPath(); q2.moveTo(W / 2, 40); q2.lineTo(W - 50, 470); q2.lineTo(50, 470); q2.closePath(); q2.stroke(); q2.lineCap = 'round'; q2.lineWidth = 30; q2.beginPath(); q2.moveTo(225, 270); q2.lineTo(290, 370); q2.lineTo(375, 320); q2.moveTo(290, 370); q2.lineTo(365, 410); q2.moveTo(240, 290); q2.lineTo(160, 340); q2.moveTo(240, 290); q2.lineTo(300, 250); q2.stroke(); q2.beginPath(); q2.arc(205, 235, 30, 0, TAU); q2.fill(); q2.fillStyle = RE; q2.beginPath(); q2.arc(178, 235, 13, 0, TAU); q2.fill(); q2.fillStyle = '#1a1408'; q2.textAlign = 'center'; for (const [t, y, f] of [['CAUTION', 610, 118], ['WET CLOWN', 740, 92], ['DO NOT MOP', 850, 76], ['HE LIKES IT', 935, 76]]) { q2.font = `${f}px ${FONT}`; q2.fillText(t, W / 2, y, W - 60); } } });
    let sp = 0; k.upd.push((t, dt) => { sp = max(0, sp - dt); w.rotation.y = -0.35 + (sp > 0 ? sp * sp * 4 : 0); w.rotation.z = sin(t * 22) * 0.06 * sp; });
    k.hit('wet-floor', w, [3.6, 7, 2.2], [0, 3.4, 0], (c) => { sp = 1.8; c.sfx('boing'); c.toast(['THE SIGN SLIPPED. IRONY LOGGED. +6 TOKENS', 'YOU WERE CAUTIONED. +6 TOKENS', 'FLOOR REMAINS WET. +6 TOKENS'][c.count % 3]); c.tokens(6); }, 2); }
  // mascot: Baggy, a paper bag who has seen the stockroom
  { const w = k.grp(-13.4, 0, -20.8, 0.35), q = k.batch(w); b.cyl(2.1, 2.3, 0.9, RE, [-13.4, 0.45, -20.8], 0, { m: 'gloss', seg: 24 }); b.cyl(2.15, 2.15, 0.14, YE, [-13.4, 0.9, -20.8], 0, { m: 'gloss', seg: 24 });
    for (const s of [-1, 1]) { q.rod([s * 0.7, 1.0, 0], [s * 0.7, 2.4, 0], 0.24, '#fff', { seg: 8 }); q.sph(0.55, RE, [s * 0.75, 1.2, 0.4], [0.9, 0.55, 1.6], { m: 'gloss' }); q.sph(0.42, '#fff', [s * 2.35, 5.4 + s * 0.5, 0.4], undefined, { m: 'gloss' }); q.rod([s * 1.5, 4.3, 0], [s * 2.3, 5.2 + s * 0.5, 0.4], 0.2, '#c98f52', { seg: 8 }); }
    q.box(3.1, 4.2, 2.0, '#d9a066', [0, 4.3, 0], 0, { ao: 0.7 }); for (let i = 0; i < 8; i++) q.box(0.39, 0.32, 2.02, '#e4b07a', [-1.36 + i * 0.39, 6.45, 0], [0, 0, PI / 4 * 0]); q.box(3.14, 0.5, 2.04, GR, [0, 2.75, 0]);
    for (const [x, h, c] of [[-1.0, 2.0, '#e8b46a'], [-0.45, 1.5, '#e8b46a']]) q.sph(0.27, c, [x, 6.6 + h * 0.4, -0.2], [1, 4, 1]); for (let i = 0; i < 5; i++) q.cone(0.2, 1.5, '#3cc65a', [0.7 + (i - 2) * 0.16, 7.2, -0.2], [0, 0, -(i - 2) * 0.25]); q.sph(0.5, '#ff3b4a', [0.2, 6.75, 0.4], undefined, { m: 'gloss' });
    for (const s of [-1, 1]) { q.sph(0.52, '#fff', [s * 0.66, 5.2, 1.0], [1, 1.2, 0.35], { m: 'gloss', ao: 1 }); q.sph(0.2, '#0a0a14', [s * 0.6, 5.1, 1.2], [1, 1.2, 0.4], { m: 'gloss' }); } q.sph(0.4, '#ff1530', [0, 4.45, 1.15], undefined, { m: 'gloss' }); q.tor(0.85, 0.12, '#7a1020', [0, 4.0, 1.02], [0, 0, PI], { arc: PI, m: 'gloss' }); q.build();
    k.sign('HI. I AM A BAG.', 2.9, 0.44, { bg: '#0f8a52', border: false, k: 0.95, parent: w, pos: [0, 2.75, 1.04] });
    let j = 0; k.upd.push((t, dt) => { j = max(0, j - dt); w.rotation.z = sin(t * 1.6) * 0.05; w.position.y = abs(sin(t * (j > 0 ? 9 : 1.6))) * (j > 0 ? 1.1 : 0.12); w.rotation.y = 0.35 + sin(t * 0.8) * 0.2; });
    k.hit('baggy', w, [3.6, 6.4, 2.4], [0, 4.4, 0], (c) => { j = 1.6; c.sfx('squeak'); c.sfx('honk', { rate: 0.7 }); c.toast(['BAGGY FELT THAT. BAGGY FEELS EVERYTHING. +8 TOKENS', 'THAT WILL BE 10p. +8 TOKENS', 'NOT A BAG FOR LIFE ANY MORE. +8 TOKENS'][c.count % 3]); c.tokens(8); c.confetti(); }, 2); }
  // runaway trolley with a customer in it
  { const w = k.grp(0, 0, -19.95), q = k.batch(w), M = { m: 'metal', seg: 4 }; const C1 = [[-0.95, 0.8, -0.45], [0.95, 0.8, -0.45], [0.95, 0.8, 0.45], [-0.95, 0.8, 0.45]], C2 = [[-1.1, 1.75, -0.6], [1.15, 1.75, -0.6], [1.15, 1.75, 0.6], [-1.1, 1.75, 0.6]]; for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; q.rod(C1[i], C1[n], 0.05, '#dfe8ee', M); q.rod(C2[i], C2[n], 0.06, '#dfe8ee', M); for (let u = 0; u < 1; u += i % 2 ? 0.34 : 0.17) q.rod(C1[i].map((v, a) => lerp(v, C1[n][a], u)), C2[i].map((v, a) => lerp(v, C2[n][a], u)), 0.025, '#c4d0d8', { m: 'metal', seg: 3 }); q.rod(C1[i], [C1[i][0], 0.2, C1[i][2]], 0.045, '#aab6be', M); q.cyl(0.16, 0.16, 0.1, '#222', [C1[i][0], 0.16, C1[i][2]], [PI / 2, 0, 0], { seg: 10 }); }
    q.rod([-1.4, 2.0, -0.6], [-1.4, 2.0, 0.6], 0.08, RE, { m: 'gloss', seg: 8 }); for (const s of [-1, 1]) q.rod([-1.1, 1.75, s * 0.6], [-1.4, 2.0, s * 0.6], 0.05, '#dfe8ee', M); clownFig(q, { c1: '#2f8bff', c2: YE, hair: '#ff5a1f', s: 1.15, y: 0.75, arms: 'up', legs: 'sit' }); q.build(); let v = 0; let x = -9, d = 1; k.upd.push((t, dt) => { v = max(0, v - dt); x += d * dt * (v > 0 ? 15 : 4.2); if (abs(x) > 10) { x = 10 * d; d = -d; } w.position.x = x; w.rotation.y = lerp(w.rotation.y, d > 0 ? 0 : PI, 0.12); w.rotation.z = sin(t * 11) * 0.03; });
    k.hit('trolley', w, [2.8, 3.6, 1.6], [0, 1.7, 0], (c) => { v = 2.5; c.sfx('squeak'); c.sfx('laugh'); c.toast(['ONE WHEEL WORKS. IT IS NOT THAT ONE. +10 TOKENS', 'EXPRESS LANE. +10 TOKENS', 'HE CAME IN FOR MILK IN 2009. +10 TOKENS'][c.count % 3]); c.tokens(10); c.confetti(); }, 2.5); }

  // near end: the tills
  for (let i = 0; i < 5; i++) { const x = -16 + i * 8, z = 24.5; b.box(1.6, 1.1, 5.6, '#e8ece4', [x, 0.55, z], 0, { m: 'gloss' }); b.box(1.1, 0.08, 3.4, '#23282c', [x, 1.13, z - 1]); b.box(1.7, 0.18, 5.7, i % 2 ? RE : GR, [x, 0.95, z], 0, { m: 'gloss' }); b.box(0.7, 0.7, 0.2, '#1c2430', [x + 0.4, 1.7, z + 1.5], 0, { m: 'gloss' }); b.rod([x + 0.7, 1, z + 2.3], [x + 0.7, 4.3, z + 2.3], 0.07, '#9aa', { m: 'metal' }); b.box(1.1, 0.8, 0.5, i === 3 ? '#3dff86' : '#ff4a4a', [x + 0.7, 4.6, z + 2.3], 0, { m: 'glow', mul: 1.3 }); shelf(x, z - 2.6, x, z + 0.5, 1.17, 0.5, 0); }
  k.sign('TILLS 1 TO 40 CLOSED. TILL 41 IS A RUMOUR', 22, 1.6, { bg: '#0f8a52', border: false, k: 0.95, pos: [0, 6.6, 28.5], ry: PI });

  // aisle signs, hung over the stands and readable from both ends
  const AS = [['AISLE 9', 'REGRET'], ['AISLE 4', 'LOOSE TEETH'], ['AISLE 13', 'BREAD, DREAD'], ['AISLE 7', 'MEAT (OTHER)'], ['AISLE 2', 'YOUR EX'], ['AISLE 11', 'NEARLY CHEESE']];
  AS.forEach(([a, t], i) => { const s = i % 2 ? 1 : -1, x = s * 15.6, z = -13 + floor(i / 2) * 11, y = 8.6; b.box(5.2, 2.3, 0.2, YE, [x, y, z], 0, { m: 'gloss' }); for (const q of [-2, 2]) b.rod([x + q, y + 1.1, z], [x + q, 14.2, z], 0.035, '#99a', { m: 'metal' }); for (const f of [1, -1]) k.sign(a + '\n' + t, 4.9, 2.05, { bg: '#0f8a52', fg: [YE, '#ffffff'], glow: '#063d24', border: false, k: 0.95, pos: [x, y, z + f * 0.12], ry: f > 0 ? 0 : PI }); });

  // building shell
  { const W = 27, D = 30, H = 14.6; for (const s of [-1, 1]) { b.box(0.4, H, D * 2, '#9fb3a4', [s * W, H / 2, 0], 0, { ao: 0.7 }); b.box(0.44, 1.2, D * 2, GR, [s * W, 12.4, 0]); b.box(0.45, 0.3, D * 2, YE, [s * W, 11.5, 0]); b.box(W * 2, H, 0.4, '#9fb3a4', [0, H / 2, s * D], 0, { ao: 0.7 }); b.box(W * 2, 1.2, 0.44, GR, [0, 12.4, s * D]); } b.box(W * 2, 0.3, D * 2, '#74857e', [0, H + 0.15, 0], 0, { ao: 1 });
    for (let x = -24; x <= 24; x += 6) b.box(0.16, 0.2, D * 2, '#8a9892', [x, H - 0.1, 0]); for (let z = -28; z <= 28; z += 7) b.box(W * 2, 0.3, 0.2, '#8a9892', [0, H - 0.15, z]);
    // fluorescent tubes; the last few are on their way out
    const bad = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { const x = -20 + i * 8, z = -24 + j * 8; b.box(0.9, 0.16, 5, '#e6ece8', [x, H - 0.62, z], 0, { ao: 1 }); if ((i * 7 + j * 3) % 11 === 4) bad.push([x, z]); else for (const q of [-0.22, 0.22]) b.box(0.14, 0.12, 4.7, '#f2fdff', [x + q, H - 0.76, z], 0, { m: 'glow', mul: 1.6 }); }
    bad.forEach(([x, z], i) => { const f = k.grp(x, H - 0.76, z), q = k.batch(f); for (const o of [-0.22, 0.22]) q.box(0.14, 0.12, 4.7, '#f2fdff', [o, 0, 0], 0, { m: 'glow', mul: 1.8 }); q.build(); k.upd.push((t) => { const u = (t * 0.6 + i * 1.7) % 5; f.visible = u > 1.1 || h2(floor(t * 16), i) > 0.55; }); }); }

  // tannoy screens
  const board = makeBoard(k, 'DISCOUNT DOOM', { a: '#5dffb0', b: '#ff4a55', y: '#ffd21f', bg0: '#0c3a26', bg1: '#04140d' });
  for (const [z, f, y] of [[-21.2, 1, 11.4], [20.6, -1, 11]]) { boardMesh(k, board, 9, 4.5, [0, y, z], f > 0 ? 0 : PI, g, 0.08); b.box(9.6, 5.1, 0.5, GR, [0, y, z - f * 0.36], [f * 0.08, 0, 0], { m: 'gloss' }); for (const q of [-1, 1]) { b.rod([q * 3.4, y + 2.4, z - f * 0.3], [q * 3.4, 14.6, z - f * 0.3], 0.06, '#889', { m: 'metal' }); b.cone(0.85, 1.3, '#f1f3ea', [q * 5.9, y, z + f * 0.1], [-f * PI / 2, 0, 0], { m: 'gloss', seg: 16 }); b.sph(0.3, RE, [q * 5.9, y, z + f * 0.62], undefined, { m: 'gloss' }); } }
  // bake the stock
  { const [c, q] = canvas(128, 128); q.fillStyle = '#fff'; q.fillRect(0, 0, 128, 128); q.fillStyle = '#8b8b8b'; q.fillRect(0, 0, 128, 10); q.fillRect(0, 118, 128, 10); q.fillStyle = '#6a6a6a'; q.fillRect(0, 22, 128, 5); q.fillRect(0, 101, 128, 5); for (const x of [32, 96]) { q.fillStyle = '#3c3c3c'; q.beginPath(); q.arc(x, 63, 25, 0, TAU); q.fill(); drawSkull(q, x, 64, 17, { back: false }); } const m = new THREE.MeshStandardMaterial({ map: k.texture(c), roughness: 0.42, envMap: k.env, envMapIntensity: 0.7 });
    for (const [n, ge] of [['tin', new THREE.CylinderGeometry(0.5, 0.5, 1, k.n(8, 10, 12))], ['box', new THREE.BoxGeometry(1, 1, 1)]]) { const S = stock[n], im = new THREE.InstancedMesh(ge, m, S.length); im.frustumCulled = false; S.forEach(([x, y, z, sx, sy, sz, ry, col], i) => { _m.makeRotationY(ry); _m.scale(_s.set(sx, sy, sz)); _m.setPosition(x, y, z); im.setMatrixAt(i, _m); im.setColorAt(i, _c.set(col)); }); g.add(im); } }
  k.upd.push((t, dt, I) => { k.uCheer.value = lerp(k.uCheer.value, 0.35 + I * 0.7, 0.05); L.pts[0].intensity = 38 + 3 * sin(t * 2.1); });
  return { L, board, fog: new THREE.FogExp2('#5f7a72', 0.004), background: new THREE.Color('#14202c') };
}

/* ================================================================ entry */
const BUILD = { ...Object.fromEntries(venues.map((v,i)=>["mad"+i,bigtop])), bigtop, canyon, pier, moon, market };
export function buildArena(id, { quality = 'high',place } = {}) {
  const k = new Kit(BUILD[id] ? id : 'bigtop', quality); k.place=place; const r = (BUILD[id] || bigtop)(k);
  k.finish();
  let err = 0;
  // A single moving key light follows the scoring end without another shadow pass.
  const key = k.qi===2 ? new THREE.SpotLight(0xffddb2,100,32,.48,.72,2) : null;
  if(key){ key.position.set(-4,12,-8);key.target.position.set(0,0,-12);k.group.add(key,key.target); }
  const api = { terrain:k.terrain,
    react(x,z,kind){const v=k.reaction.value;if(v.z<.65 && kind<0)return;v.set(x,z,0,kind);},
    id: k.id, group: k.group, background: r.background, fog: r.fog, env: k.env, spawns: SPAWNS(), sun: r.L.sun, shootables: k.shoot,
    update(t, dt = 0.016, { intensity = 0 } = {}) { dt = clamp(dt, 0, 0.1); k.t = t; k.uT.value = t;
      const ev=k.reaction.value;ev.z+=dt;
      if(key){
        const goal=ev.w>0 ? Math.sign(ev.y||-1)*12 : key.target.position.z;
        key.target.position.z=lerp(key.target.position.z,goal,1-Math.exp(-dt*6));
        key.position.z=key.target.position.z*.65;
        key.intensity=100+Math.max(0,ev.w)*420*Math.exp(-ev.z*1.9);
      }
       const I = clamp(intensity || 0); for (const f of k.upd) { try { f(t, dt, I); } catch (e) { if (!err++) console.error('arena update', e); } } },
    setScore: (h, a, c, q) => r.board.setScore(h, a, c, q), setJumbotronText: (s) => r.board.setText(s),
    dispose() { k.dispose(); },
  };
  api.update(0, 0.016, {});
  return api;
}
