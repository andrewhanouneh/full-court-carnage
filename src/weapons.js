import { figure } from './sideline.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { realize } from './real.js';
import { P as P0, merge, S, C, T, K, Cap } from './util.js';

const B = (x, y, z) => new RoundedBoxGeometry(x, y, z, 2, Math.min(x, y, z) * 0.22);
const SURF = { '#1b1d2c': 2, '#8f98b3': 2, '#e8ecf8': 2, '#b9bccb': 3, '#c1121f': 0, '#ff7a1a': 3, '#ff8fc8': 2 };
const REAL = { '#1b1d2c': '#22232a', '#8f98b3': '#7d8088', '#e8ecf8': '#a9acb4', '#b9bccb': '#8b8578', '#c1121f': '#6b1018', '#ff7a1a': '#8a4014', '#ff8fc8': '#a85a80', '#7a3b16': '#3f2010', '#a8541f': '#5d3216' };
const P = (g, c, o = {}) => P0(g, REAL[c] || c, { m: SURF[c] ?? 3, ...o });

export const GUNS = [
  { id: 'pistol', name: 'THE SIXTH MAN • PISTOL', sfx: 'pistol', dmg: 31, rate: 6.5, mag: 14, spread: 0.008, reload: 1.05, kick: 0.028, auto: false, own: true, color: '#ffd98a' },
  { id: 'smg', name: 'FAST BREAK', sfx: 'smg', dmg: 15, rate: 14, mag: 36, spread: 0.024, reload: 1.5, kick: 0.012, auto: true, own: true, color: '#7dfcff' },
  { id: 'shotgun', name: 'DOUBLE DRIBBLE', sfx: 'shotgun', dmg: 13, pellets: 11, rate: 2.6, mag: 2, spread: 0.062, reload: 1.25, kick: 0.09, auto: false, price: 120, color: '#ffb04a' },
  { id: 'rail', name: 'FULL COURT PRESS', sfx: 'rail', dmg: 170, rate: 1.15, mag: 5, spread: 0.0008, reload: 1.9, kick: 0.07, auto: false, pierce: true, price: 220, color: '#c07bff', zoom: 30 },
  { id: 'launcher', name: 'JUST DESSERTS', sfx: 'launcher', dmg: 135, rate: 1.7, mag: 5, spread: 0.004, reload: 2.0, kick: 0.06, auto: false, proj: true, price: 320, color: '#ff8fc8' },
  // push: shoves whoever it hits (m/s at point blank). pin: seconds of being stapled to the floor. Both are applied in clowns.js.
  { id: 'blower', name: 'FOUL WIND', sfx: 'swish', dmg: 1.3, pellets: 7, rate: 7, mag: 42, spread: 0.1, reload: 1.7, kick: 0.006, auto: true, push: 9, price: 160, color: '#d8f2c0' },
  { id: 'stapler', name: 'THE PAPERWORK', sfx: 'smg', dmg: 14, pellets: 3, rate: 4.6, mag: 24, spread: 0.016, reload: 1.6, kick: 0.022, auto: true, pin: 1.4, price: 260, color: '#9fb4d8' },
  { id:'bazooka', court:true, name:'BANKRUPTCY', sfx:'launcher', dmg:104, rate:1.4, mag:4, spread:0, reload:1.65, kick:.048, color:'#ff9326', hint:'Bank shots grow bigger' },
  { id:'netbow', court:true, name:'NOTHING BUT NET', sfx:'swish', dmg:12, rate:1.8, mag:6, spread:0, reload:1.3, kick:.015, color:'#63faff', hint:'Bag a crowd, then switch to board' },
  { id:'board', court:true, name:'BOARD OF EDUCATION', sfx:'swish', dmg:68, rate:2.1, mag:1, spread:0, reload:0, kick:.01, color:'#ff4264', hint:'Swat clowns and incoming pies' },
  ...[
    ['bus', 'TRAVELING VIOLATION', 'honk', 5, '#ffbc17', 'Unpack a bus down the lane'],
    ['ankles', "GRANDMA'S ANKLES", 'bounce', 3, '#fdb7ee', 'Cross over to floor nearby clowns'],
    ['chicken', 'TECHNICAL FOWL', 'squeak', 7, '#fff29a', 'Eject a crowd six metres ahead'],
    ['clock', 'SHOT CLOCK', 'bounce', 4, '#ff4848', 'Toss a three-second bomb'],
    ['inflatable', 'THE SIXTH MAN', 'boing', 8, '#50ffe9', 'Call an eight-second screen'],
  ].map(([id,name,sfx,reload,color,hint])=>({id,name,sfx,reload,color,hint,court:true,special:true,mag:1,rate:2.8,spread:0,kick:.012})),
];

const glove = '#b9bccb';
function hand(x, y, z, ry = 0) {
  return [P(S(0.05, 12, 10), glove, { p: [x, y, z], s: [0.95, 0.9, 1.15], r: [0, ry, 0] }), ...[0, 1, 2].map((i) => P(Cap(0.017, 0.045, 7), glove, { p: [x - 0.03 + i * 0.002, y + 0.025 - i * 0.027, z - 0.035], r: [0, 0, Math.PI / 2] })),
    P(T(0.05, 0.016, 6, 16), '#ffd23f', { p: [x, y - 0.03, z + 0.07], r: [0.4, 0, 0] }), P(Cap(0.055, 0.32, 10), '#c1121f', { p: [x + 0.02, y - 0.13, z + 0.24], r: [-1.05, 0, 0] })];
}
export function gun(id, hands=true) {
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
  // Split moving pieces before the remaining static body is merged.
  const moving=[], lit=[];
  if (['bazooka','netbow','board'].includes(id)) courtModel(id,L,G,hands?moving:null);
  if (GUNS.find(g=>g.id===id).special) {
    // Each power is carried as a tiny courtside toy on an illuminated base.
    L.push(P(B(.19,.042,.22),D,{p:[0,-.044,-.106]}),P(B(.048,.115,.16),M,{p:[0,-.08,-.09]}));
    G.push(P(B(.16,.006,.014),'#fff',{p:[0,-.026,-.009]}));
    const fixed=L.length;
    if(id==='bus'){
      L.push(P(B(.19,.124,.09),'#d88126',{p:[0,.04,-.11]}));
      for(const x of [-.068,.068]) L.push(P(B(.014,.13,.1),D,{p:[x,.04,-.11]}),P(B(.021,.022,.013),'#ffd228',{p:[x,.064,-.056]}));
      L.push(P(T(.037,.008),D,{p:[0,.098,-.11]}));
      G.push(P(B(.05,.026,.009),'#fff',{p:[0,.04,-.06]}));
    }else if(id==='chicken'||id==='inflatable'){
      const mini=figure(id).clone(), size=id==='chicken'?.043:.036;
      L.push(mini.scale(size,size,size).rotateY(-.33).translate(0,-.021,-.12));
    }else{
      L.push(P(S(.083,24,16),id==='clock'?'#e64017':'#e480bd',{p:[0,.06,-.126]}));
      for(const r of [[0,0,0],[0,1.57,0],[1.57,0,0]])L.push(P(T(.083,.0035),D,{p:[0,.06,-.126],r}));
      if(id==='clock'){
        L.push(P(B(.082,.065,.026),D,{p:[0,.064,-.044]}));
        for(const y of [.044,.064,.084])G.push(P(B(.032,.006,.006),'#fff',{p:[0,y,-.028]}));
        G.push(P(B(.006,.044,.006),'#fff',{p:[.016,.064,-.028]}));
      }else{
        for(const x of [-.035,.035]) L.push(P(T(.029,.004),'#ffd02a',{p:[x,.068,-.043]}));
        L.push(P(B(.016,.004,.006),'#ffd02a',{p:[0,.068,-.043]}),P(S(.027),'#eee5f8',{p:[0,.15,-.15]}));
      }
    }
    if(hands){moving.push(...L.splice(fixed));lit.push(...G.splice(1));}
  }
  if(hands){
    // Slide, stick magazine, twin barrels, rails, bell, nozzle and staple arm.
    const travel={pistol:[0,1],smg:[3,1],shotgun:[0,4],rail:[1,2],launcher:[1,2],blower:[1,1],stapler:[0,1]};
    if(travel[id])moving.push(...L.splice(...travel[id]));
  }
  if(hands)L.push(...hand(0.0, -0.085, 0.05)); if (hands && id !== 'pistol') L.push(...hand(-0.01, -0.055, id === 'launcher' ? -0.26 : -0.22, 0.4));
  return [merge(L), merge(G), ...(moving.length?[merge(moving)]:[]), ...(lit.length?[merge(lit)]:[])];
}
const MUZ = { bazooka:[0,0,-.54], netbow:[0,0,-.45], board:[0,0,-.26], pistol: [0, 0.03, -0.24], smg: [0, 0.015, -0.46], shotgun: [0, 0.03, -0.55], rail: [0, 0.01, -0.7], launcher: [0, 0.03, -0.5], blower: [0, 0.01, -0.57], stapler: [0, 0.018, -0.38] };

export class ViewModel {
  constructor(camera) {
    this.root = new THREE.Group(); camera.add(this.root); this.models = {};
    const mat = this.mat = realize(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.25 }));
    for (const g of GUNS) {
      const baseGlow = new THREE.Color(g.color).multiplyScalar(1.7);
      const [a, b, moving, lit] = gun(g.id), o = new THREE.Group(), body = new THREE.Mesh(a, mat), glow = new THREE.Mesh(b, new THREE.MeshBasicMaterial({ color: baseGlow.clone() }));
      o.baseGlow = baseGlow;
      o.add(body, glow);
      if(moving){
        const part=o.part=new THREE.Group();
        part.add(new THREE.Mesh(moving,mat));
        if(lit)part.add(new THREE.Mesh(lit,glow.material));
        o.add(part);
      }
      o.muz = new THREE.Object3D(); o.muz.position.set(...(MUZ[g.id] || [0,0,-.24])); o.add(o.muz); o.visible = false; this.root.add(o); o.special=!!g.special; o.court=!!g.court; this.models[g.id] = o; o.glow = glow;
    }
    this.flash = new THREE.Mesh(merge([P(K(0.05, 0.22, 7), '#fff', { p: [0, 0, -0.1], r: [-Math.PI / 2, 0, 0] }), P(K(0.03, 0.26, 4), '#fff', { p: [0, 0, 0], r: [0, 0, Math.PI / 2] }), P(K(0.03, 0.26, 4), '#fff', { p: [0, 0, 0], r: [0, 0, -Math.PI / 2] }), P(K(0.03, 0.2, 4), '#fff')]), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc34d').multiplyScalar(5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.flash.visible = false; this.root.add(this.flash);
    this.hands = new THREE.Group(); for (const x of [0.17, -0.17]) { const h = new THREE.Mesh(merge(hand(x, -0.02, 0.0)), mat); this.hands.add(h); } this.hands.visible = false; this.root.add(this.hands);
    this.root.traverse((o) => { o.frustumCulled = false; o.castShadow = false; });
    this.kick = 0; this.sx = 0; this.sy = 0; this.swap = 0; this.cur = 'pistol'; this.ft = 0; this.inspectT = 0;
  }
  show(id) { this.action=0; this.cur = id; this.swap = 1; this.inspectT = 0; }
  inspect() { this.inspectT = 0.9; }
  fire(k, flash) { this.action=1; this.kick = Math.min(1.6, this.kick + k * 14); this.ft = 0.045; this.flash.rotation.z = Math.random() * 6; this.flash.scale.setScalar(flash); }
  muzzle(o) { return (this.models[this.cur] || this.root).muz.getWorldPosition(o); }
  update(dt, s) {
    this.kick *= Math.exp(-13 * dt); this.swap = Math.max(0, this.swap - dt * 4.5); this.ft -= dt; const e = 1 - Math.exp(-10 * dt);
    this.sx += (THREE.MathUtils.clamp(-s.dx * 0.0016, -0.06, 0.06) - this.sx) * e; this.sy += (THREE.MathUtils.clamp(s.dy * 0.0016, -0.05, 0.05) - this.sy) * e;
    const b = s.bob, a = this.models[this.cur]?.court ? s.ads * .32 : s.ads, m = s.move * (1 - a * 0.85);
    const x = THREE.MathUtils.lerp(0.21, 0, a) + this.sx + Math.cos(b) * 0.014 * m, y = THREE.MathUtils.lerp(-0.2, -0.128, a) + this.sy - Math.abs(Math.sin(b)) * 0.016 * m - this.swap * 0.35 - s.sprint * 0.05;
    this.root.position.set(x, y, THREE.MathUtils.lerp(-0.42, -0.36, a) + this.kick * 0.06);
    const rl = s.reload > 0 ? Math.sin(s.reload * Math.PI) : 0;
    this.root.rotation.set(this.kick * 0.13 - rl * 0.75 - this.swap * 0.6 - s.sprint * 0.25, s.sprint * 0.5 + this.sx * 2, rl * 0.6 + this.sx * 3);
    this.action=Math.max(0,(this.action||0)-dt*4.4);
    const model=this.models[this.cur], part=model?.part;
    if(part&&!s.ball){
      const id=this.cur, pulse=Math.sin(this.action*Math.PI), seat=Math.sin(Math.PI*s.reload), load=1-s.reload;
      part.position.set(0,0,0);part.rotation.set(0,0,0);part.scale.setScalar(1);
      if(model.special){
        const ready=s.reload>0?THREE.MathUtils.smoothstep(load,.32,.9):(s.empty?0:1);
        part.scale.setScalar(Math.max(.001,ready));
        part.position.y=(1-ready)*.08+pulse*.05;
        if(id==='bus')part.rotation.y=(1-ready)*Math.PI;
        if(id==='chicken')part.rotation.z=Math.sin(load*19)*seat*.38;
        if(id==='inflatable')part.scale.y*=.75+ready*.25+seat*.25;
        if(id==='clock')part.rotation.x=-seat*.7;
        if(id==='ankles')part.position.x=Math.sin(load*12)*seat*.08;
        this.root.rotation.x+=seat*.7-pulse*.25;
        this.root.rotation.z-=seat*.87;
      }else if(id==='bazooka'){
        part.position.set(-seat*.11,seat*.085,seat*.073-pulse*.14);
        part.rotation.x=seat*1.6; this.root.rotation.x+=seat*.62;
        this.root.position.z+=pulse*.038;
      }else if(id==='netbow'){
        part.position.z=-pulse*.27-(s.reload>0?.22*s.reload:0);
        part.rotation.x=seat*.35;
        this.root.rotation.z-=seat*1.1;
      }else if(id==='shotgun'){part.rotation.x=-seat*.55;part.position.z=pulse*.05;this.root.rotation.x+=seat*.62;}
      else if(id==='smg'){part.position.y=-seat*.19;part.rotation.z=seat*.35;this.root.rotation.x+=seat*.85;}
      else if(id==='stapler')part.rotation.x=-pulse*.15+seat*.45;
      else if(id==='blower')part.rotation.z=(1-this.action)*Math.PI*2+seat*Math.PI;
      else if(id==='launcher'){part.position.z=pulse*.065-seat*.06;part.rotation.z=seat*Math.PI;}
      else if(id==='rail'){part.position.z=.09*pulse-.065*seat;part.position.y=seat*.034;}
      else part.position.z=.052*pulse+.044*seat;
    }
    for (const k in this.models) this.models[k].visible = !s.ball && k === this.cur; this.hands.visible = s.ball;
    if (s.ball) { this.root.position.set(this.sx * 1.5, -0.27 + this.sy + s.charge * 0.3 - Math.abs(Math.sin(b)) * 0.02 * s.move, -0.5 + s.charge * 0.05); this.root.rotation.set(s.charge * 0.5, 0, this.sx); const D = s.dr, o = D?.on || 0; this.hands.children.forEach((h, i) => { h.visible = o < 0.5 || (i ? -1 : 1) === D.side; }); if (o > 0) { this.root.position.x += o * (D.x * 0.33 - (D.x > 0 ? 0.17 : -0.17)); this.root.position.y += o * (-0.12 + Math.min(0.12, (D.h - 0.9) * 0.45)); this.root.rotation.x -= o * 0.45; } }
    this.swing=Math.max(0,(this.swing||0)-dt);
    if(this.swing && this.cur==='board' && !s.ball){
      const arc=Math.sin(Math.PI*this.swing/.32);
      this.root.position.x-=arc*.39;
      this.root.rotation.z+=arc*1.1;
      this.root.rotation.y+=arc*.52;
    }
    this.flash.visible = !this.models[this.cur]?.special && this.cur!=='board' && this.ft > 0 && !s.ball; if (this.flash.visible) this.flash.position.copy(this.models[this.cur].muz.position);
    if (this.inspectT > 0) {
      this.inspectT = Math.max(0, this.inspectT - dt);
      const u = 1 - this.inspectT / 0.9;
      const wave = Math.sin(u * Math.PI);
      this.root.rotation.y += wave * 0.55;
      this.root.rotation.z += Math.sin(u * Math.PI * 2) * 0.48 * wave;
      this.root.position.y += wave * 0.045;
    }
    if (model?.glow?.material?.color && model.baseGlow) {
      const boost = s.overdrive > 0 ? 1 + s.overdrive * (0.65 + 0.35 * Math.sin(performance.now() * 0.014)) : 1;
      model.glow.material.color.copy(model.baseGlow).multiplyScalar(boost);
    }
  }
}
function courtModel(id, L, G, moving) {
  const H = Math.PI / 2,
    TAU = Math.PI * 2;
  const add = (g, c, p, r = [0, 0, 0], a = L) => a.push(P(g, c, { p, r }));
  const glow = (g, c, p, r = [0, 0, 0]) => G.push(P(g, c, { p, r }));
  const seg = (a, b, r1, r2, c, s = 8, t = L) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      l = Math.hypot(dx, dy, dz);
    if (l < 1e-5) return;
    const rx = Math.atan2(dz, dy),
      rz = -Math.asin(Math.max(-1, Math.min(1, dx / l)));
    add(C(r1, r2, l, s), c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [rx, 0, rz], t);
  };
  const ball = (x, y, z, r, col = '#d94a16') => {
    add(S(r), col, [x, y, z]);
    const st = r * 0.048,
      sr = r * 1.005,
      ox = r * 0.52,
      cr = r * 0.855;
    add(T(sr, st, 6, 24), '#141414', [x, y, z], [H, 0, 0]);
    add(T(sr, st, 6, 24), '#141414', [x, y, z], [0, H, 0]);
    add(T(cr, st, 6, 24), '#141414', [x - ox, y, z], [0, H, 0]);
    add(T(cr, st, 6, 24), '#141414', [x + ox, y, z], [0, H, 0]);
  };
  const net = (cx, cy, cz, rs, h, n, th, c = '#f4f6f8') => {
    const rows = rs.length - 1;
    const pt = (row, i) => {
      const a = ((i + (row % 2) * 0.5) * TAU) / n,
        r = rs[row];
      return [cx + Math.cos(a) * r, cy - (h * row) / rows, cz + Math.sin(a) * r];
    };
    for (let row = 0; row < rows; row++)
      for (let i = 0; i < n; i++) {
        const p0 = pt(row, i),
          j = row % 2 ? i : (i + n - 1) % n,
          k = row % 2 ? (i + 1) % n : i;
        seg(p0, pt(row + 1, j), th, th, c, 5);
        seg(p0, pt(row + 1, k), th, th, c, 5);
      }
  };
  if (id === 'bazooka') {
    const cy = 0.046;
    ball(0, cy, 0.062, 0.057, '#ff7814');
    if(moving)moving.push(...L.splice(-5));
    add(T(0.057, 0.004, 6, 24), '#ffc644', [0, cy, 0.077]);
    add(C(0.068, 0.056, 0.044, 18), '#232830', [0, cy, 0.052], [H, 0, 0]);
    add(C(0.054, 0.048, 0.014, 16), '#0e1014', [0, cy, 0.068], [H, 0, 0]);
    add(C(0.065, 0.065, 0.018, 18), '#f5c418', [0, cy, 0.024], [H, 0, 0]);
    add(C(0.067, 0.067, 0.008, 18), '#1b1f26', [0, cy, 0.014], [H, 0, 0]);
    add(C(0.062, 0.062, 0.348, 20), '#ff5c0a', [0, cy, -0.16], [H, 0, 0]);
    add(C(0.0635, 0.0635, 0.012, 20), '#f4f6f8', [0, cy, -0.042], [H, 0, 0]);
    add(C(0.0635, 0.0635, 0.012, 20), '#f4f6f8', [0, cy, -0.066], [H, 0, 0]);
    add(C(0.067, 0.067, 0.022, 18), '#232830', [0, cy, -0.155], [H, 0, 0]);
    add(C(0.068, 0.068, 0.024, 18), '#232830', [0, cy, -0.326], [H, 0, 0]);
    add(B(0.005, 0.022, 0.092), '#f4f6f8', [-0.062, cy + 0.01, -0.24]);
    add(B(0.006, 0.01, 0.072), '#1b1f26', [-0.063, cy + 0.01, -0.24]);
    for (const a of [0.65, 3.7, 5.5]) {
      const rx = Math.cos(a) * 0.074,
        ry = cy + Math.sin(a) * 0.074;
      seg([rx, ry, -0.325], [rx, ry, -0.464], 0.006, 0.006, '#2c323c', 6);
      add(B(0.012, 0.012, 0.024), '#ff5c0a', [rx, ry, -0.395]);
    }
    ball(0, 0.048, -0.414, 0.073, '#d94814');
    add(T(0.082, 0.01, 6, 24), '#e01c22', [0, 0.048, -0.462]);
    add(B(0.036, 0.018, 0.026), '#b8141c', [0, 0.132, -0.456]);
    add(B(0.036, 0.018, 0.026), '#b8141c', [0, -0.036, -0.456]);
    const nPt = (row, i) => {
      const a = ((i + (row % 2) * 0.5) * TAU) / 8,
        r = [0.08, 0.072, 0.068][row],
        z = [-0.464, -0.494, -0.524][row];
      return [Math.cos(a) * r, 0.048 + Math.sin(a) * r, z];
    };
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < 8; i++) {
        const p0 = nPt(row, i),
          j = row % 2 ? i : (i + 7) % 8,
          k = row % 2 ? (i + 1) % 8 : i;
        seg(p0, nPt(row + 1, j), 0.0018, 0.0018, '#f4f6f8', 5);
        seg(p0, nPt(row + 1, k), 0.0018, 0.0018, '#f4f6f8', 5);
      }
    add(B(0.024, 0.024, 0.026), '#c99632', [-0.064, 0.056, -0.145]);
    seg([-0.064, 0.056, -0.145], [-0.088, 0.082, -0.135], 0.0085, 0.0085, '#d4a23a', 8);
    const gc = [-0.092, 0.086, -0.132],
      gn = [-0.276, 0.302, 0.912],
      gx = [0.961, 0.087, 0.262],
      gy = [0, 0.949, -0.315];
    const gp = (u, v, d) => [
      gc[0] + gx[0] * u + gy[0] * v + gn[0] * d,
      gc[1] + gx[1] * u + gy[1] * v + gn[1] * d,
      gc[2] + gx[2] * u + gy[2] * v + gn[2] * d,
    ];
    add(C(0.029, 0.027, 0.018, 16), '#232830', gc, [1.25, 0, 0.28]);
    add(C(0.025, 0.025, 0.003, 16), '#f6f8fa', gp(0, 0, 0.0085), [1.25, 0, 0.28]);
    add(T(0.028, 0.0045, 6, 24), '#d9a73e', gp(0, 0, 0.009), [-0.32, -0.28, 0]);
    for (let i = 0; i < 7; i++) {
      const ang = 2.65 - i * 0.58,
        tc = i < 3 ? '#22c55e' : i < 5 ? '#facc15' : '#ef4444';
      add(B(0.0035, 0.006, 0.002), tc, gp(Math.cos(ang) * 0.018, Math.sin(ang) * 0.018, 0.0105), [
        -0.32,
        -0.28,
        ang - H,
      ]);
    }
    add(B(0.019, 0.0032, 0.002), '#141414', gp(0.0055, 0.0045, 0.0118), [-0.32, -0.28, 0.65]);
    add(S(0.0042), '#d9a73e', gp(0, 0, 0.012));
    glow(T(0.0225, 0.0018, 6, 24), '#ffffff', gp(0, 0, 0.0104), [-0.32, -0.28, 0]);
    add(C(0.02, 0.02, 0.125, 12), '#2b313a', [-0.062, -0.004, -0.225], [H, 0, 0]);
    add(C(0.022, 0.022, 0.014, 12), '#ff5c0a', [-0.062, -0.004, -0.168], [H, 0, 0]);
    seg([-0.062, -0.004, -0.16], [-0.066, 0.052, -0.145], 0.005, 0.005, '#1a1e24', 6);
    add(B(0.006, 0.018, 0.014), '#232830', [-0.022, 0.114, -0.21]);
    add(B(0.006, 0.018, 0.014), '#232830', [0.022, 0.114, -0.21]);
    add(B(0.062, 0.04, 0.005), '#cde2f2', [0, 0.136, -0.21]);
    add(B(0.066, 0.005, 0.008), '#232830', [0, 0.157, -0.21]);
    add(B(0.066, 0.005, 0.008), '#232830', [0, 0.115, -0.21]);
    glow(B(0.024, 0.003, 0.003), '#ffffff', [0, 0.146, -0.207]);
    glow(B(0.024, 0.003, 0.003), '#ffffff', [0, 0.126, -0.207]);
    glow(B(0.003, 0.02, 0.003), '#ffffff', [-0.0105, 0.136, -0.207]);
    glow(B(0.003, 0.02, 0.003), '#ffffff', [0.0105, 0.136, -0.207]);
    glow(B(0.012, 0.004, 0.088), '#e8f0f8', [0, 0.11, -0.095]);
    add(B(0.032, 0.092, 0.038), '#1c2026', [0, -0.072, 0.044], [0.22, 0, 0]);
    add(B(0.035, 0.056, 0.024), '#ff5c0a', [0, -0.074, 0.044], [0.22, 0, 0]);
    add(B(0.01, 0.024, 0.008), '#facc15', [0, -0.04, 0.008], [0.3, 0, 0]);
    add(B(0.018, 0.005, 0.048), '#232830', [0, -0.058, 0.014]);
    add(B(0.03, 0.016, 0.145), '#232830', [0, -0.018, -0.22]);
    add(C(0.018, 0.02, 0.078, 10), '#1c2026', [0, -0.055, -0.22], [-0.1, 0, 0]);
    add(C(0.02, 0.02, 0.012, 10), '#ff5c0a', [0, -0.055, -0.22], [-0.1, 0, 0]);
  } else if (id === 'netbow') {
    add(B(0.032, 0.088, 0.038), '#1c2026', [0, -0.074, 0.046], [0.25, 0, 0]);
    add(B(0.035, 0.052, 0.024), '#d8a05a', [0, -0.074, 0.046], [0.25, 0, 0]);
    add(B(0.01, 0.022, 0.008), '#dc2626', [0, -0.04, 0.01], [0.3, 0, 0]);
    add(B(0.018, 0.005, 0.046), '#232830', [0, -0.056, 0.016]);
    add(B(0.046, 0.032, 0.405), '#d8a05a', [0, 0.006, -0.146]);
    add(B(0.024, 0.033, 0.34), '#b57530', [0, 0.006, -0.15]);
    add(B(0.004, 0.007, 0.33), '#f4f6f8', [-0.024, 0.006, -0.155]);
    add(B(0.009, 0.01, 0.32), '#1f242c', [-0.016, 0.024, -0.185]);
    add(B(0.009, 0.01, 0.32), '#1f242c', [0.016, 0.024, -0.185]);
    add(B(0.04, 0.054, 0.118), '#232830', [0, -0.048, -0.22]);
    for (const z of [-0.185, -0.22, -0.255]) add(B(0.042, 0.056, 0.009), '#eef2f6', [0, -0.048, z]);
    add(B(0.01, 0.012, 0.042), '#9aa4b2', [-0.027, 0.015, -0.072]);
    add(C(0.005, 0.005, 0.014, 8), '#d4a23a', [-0.028, 0.015, -0.058], [0, 0, H]);
    add(B(0.086, 0.042, 0.042), '#cc1f26', [0, 0.016, -0.352]);
    add(B(0.096, 0.028, 0.026), '#22262e', [0, 0.016, -0.352]);
    for (const s of [-1, 1]) {
      const pts = [
        [s * 0.038, 0.016, -0.352],
        [s * 0.112, 0.024, -0.386],
        [s * 0.186, 0.034, -0.332],
        [s * 0.236, 0.042, -0.252],
        [s * 0.246, 0.048, -0.214],
      ];
      const rads = [0.015, 0.013, 0.011, 0.009, 0.008];
      for (let i = 0; i < 4; i++) {
        seg(pts[i], pts[i + 1], rads[i + 1], rads[i], '#1b1f26', 8);
        seg(
          [pts[i][0], pts[i][1] + 0.004, pts[i][2] + 0.005],
          [pts[i + 1][0], pts[i + 1][1] + 0.004, pts[i + 1][2] + 0.005],
          rads[i + 1] * 0.65,
          rads[i] * 0.65,
          '#dda660',
          6,
        );
      }
      add(C(0.015, 0.015, 0.01, 12), '#dc2626', pts[4]);
      add(C(0.005, 0.005, 0.018, 8), '#e0b341', pts[4]);
      seg(pts[4], [0, 0.032, -0.068], 0.0024, 0.0024, '#eef2f6', 6);
      seg([pts[3][0], pts[3][1] - 0.004, pts[3][2]], [-s * 0.024, 0.006, -0.318], 0.0017, 0.0017, '#9aa4b2', 5);
    }
    add(B(0.028, 0.016, 0.02), '#4a2e1b', [0, 0.032, -0.068]);
    ball(0, 0.052, -0.104, 0.03, '#e05318');
    if(moving)moving.push(...L.splice(-6));
    add(B(0.026, 0.018, 0.038), '#b8141c', [0, 0.062, -0.376]);
    seg([-0.024, 0.022, -0.358], [-0.012, 0.064, -0.382], 0.006, 0.006, '#232830', 6);
    seg([0.024, 0.022, -0.358], [0.012, 0.064, -0.382], 0.006, 0.006, '#232830', 6);
    add(T(0.068, 0.0085, 6, 24), '#e01e26', [0, 0.068, -0.452], [H, 0, 0]);
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      add(C(0.003, 0.003, 0.009, 6), '#b8141c', [Math.cos(a) * 0.066, 0.061, -0.452 + Math.sin(a) * 0.066]);
    }
    net(0, 0.064, -0.452, [0.065, 0.051, 0.039, 0.042], 0.118, 8, 0.0022);
    seg([-0.016, 0.036, -0.325], [-0.016, 0.094, -0.325], 0.0035, 0.0035, '#232830', 6);
    seg([0.016, 0.036, -0.325], [0.016, 0.094, -0.325], 0.0035, 0.0035, '#232830', 6);
    add(T(0.024, 0.0035, 6, 24), '#232830', [0, 0.112, -0.325]);
    glow(S(0.0045), '#ffffff', [0, 0.112, -0.325]);
    glow(B(0.004, 0.006, 0.145), '#ffffff', [-0.024, 0.02, -0.175]);
    glow(B(0.024, 0.004, 0.004), '#e8f0f8', [0, 0.039, -0.348]);
  } else if (id === 'board') {
    seg([0, -0.087, 0.072], [0, -0.034, -0.412], 0.014, 0.014, '#546070', 12);
    add(C(0.022, 0.018, 0.015, 12), '#1c2026', [0, -0.087, 0.07], [H - 0.11, 0, 0]);
    add(C(0.015, 0.015, 0.004, 12), '#ff5a14', [0, -0.088, 0.077], [H - 0.11, 0, 0]);
    seg([0, -0.086, 0.062], [0, -0.075, -0.036], 0.018, 0.018, '#1b1f26', 12);
    for (const z of [0.048, 0.024, 0, -0.024])
      add(T(0.0185, 0.0025, 6, 18), '#f2f4f7', [0, -0.085 + (0.05 - z) * 0.111, z]);
    seg([0, -0.062, -0.16], [0, -0.048, -0.28], 0.018, 0.018, '#1b1f26', 12);
    for (const z of [-0.172, -0.268]) add(T(0.019, 0.003, 6, 18), '#ff5a14', [0, -0.055 + (-0.22 - z) * 0.111, z]);
    add(B(0.044, 0.036, 0.046), '#2b313c', [0, -0.034, -0.412]);
    const bo = [0.01, 0.068, -0.405],
      rx = -0.15,
      ry = -0.32,
      br = [rx, ry, 0];
    const cx = Math.cos(rx),
      sx = Math.sin(rx),
      cy = Math.cos(ry),
      sy = Math.sin(ry);
    const bp = (lx, ly, lz) => {
      const x1 = lx * cy + lz * sy,
        z1 = -lx * sy + lz * cy;
      return [bo[0] + x1, bo[1] + ly * cx - z1 * sx, bo[2] + ly * sx + z1 * cx];
    };
    const bBox = (w, h, d, c, lx, ly, lz, a = L) => add(B(w, h, d), c, bp(lx, ly, lz), br, a);
    const bRect = (w, h, t, d, c, lx, ly, lz, a = L) => {
      bBox(w, t, d, c, lx, ly + (h - t) / 2, lz, a);
      bBox(w, t, d, c, lx, ly - (h - t) / 2, lz, a);
      bBox(t, h - 2 * t, d, c, lx - (w - t) / 2, ly, lz, a);
      bBox(t, h - 2 * t, d, c, lx + (w - t) / 2, ly, lz, a);
    };
    seg([0, -0.034, -0.412], bp(-0.072, 0.04, -0.018), 0.008, 0.009, '#343c48', 8);
    seg([0, -0.034, -0.412], bp(0.072, 0.04, -0.018), 0.008, 0.009, '#343c48', 8);
    bBox(0.088, 0.066, 0.052, '#2a303a', 0, 0.004, -0.036);
    bBox(0.074, 0.052, 0.012, '#7a8696', 0, 0.004, -0.064);
    bBox(0.232, 0.15, 0.01, '#cde2f0', 0, 0, 0);
    bRect(0.244, 0.162, 0.009, 0.018, '#39424e', 0, 0, 0);
    bBox(0.248, 0.02, 0.024, '#1d4ed8', 0, -0.079, 0.002);
    bBox(0.02, 0.04, 0.024, '#1d4ed8', -0.116, -0.064, 0.002);
    bBox(0.02, 0.04, 0.024, '#1d4ed8', 0.116, -0.064, 0.002);
    bRect(0.214, 0.132, 0.006, 0.003, '#ffffff', 0, 0.002, 0.0068);
    bRect(0.086, 0.064, 0.0075, 0.0035, '#ffffff', 0, 0.002, 0.0076);
    bBox(0.03, 0.024, 0.009, '#b91c1c', 0, -0.035, 0.01);
    const hc = bp(0, -0.034, 0.058);
    seg(bp(0, -0.035, 0.012), [hc[0], hc[1], hc[2] - 0.034], 0.006, 0.007, '#cc1c1c', 6);
    add(T(0.035, 0.0046, 6, 24), '#e61e24', hc, [H, 0, 0]);
    net(hc[0], hc[1] - 0.003, hc[2], [0.033, 0.025, 0.019, 0.021], 0.056, 8, 0.0015);
    bBox(0.228, 0.005, 0.004, '#ffffff', 0, 0.079, 0.0085, G);
    bBox(0.005, 0.042, 0.004, '#e8f0f8', -0.118, 0.042, 0.0085, G);
    bBox(0.005, 0.042, 0.004, '#e8f0f8', 0.118, 0.042, 0.0085, G);
    bBox(0.072, 0.003, 0.002, '#ffffff', 0, 0.031, 0.0098, G);
  }
}
