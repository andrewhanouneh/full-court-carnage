import {breakaway} from './glass.js';
import { LOOK } from './real.js';
import * as THREE from 'three';
import { P, merge, C, B, T, clamp, canvasTex } from './util.js';

export const RIM_Y = 3.05, RIM_R = 0.34, BR = 0.17;
export const HOOPS = [{ x: 0, z: -13.2, side: -1, who: 'you' }, { x: 0, z: 13.2, side: 1, who: 'clowns' }];
const BOARD_OFF = 0.62;

export function ballTexture() {
  return canvasTex(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f58a2c'); g.addColorStop(0.5, '#e8701a'); g.addColorStop(1, '#c4550f'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(90,30,0,.28)'; for (let i = 0; i < 9000; i++) c.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    c.strokeStyle = '#1a0d08'; c.lineWidth = 9; const L = (f) => { c.beginPath(); f(); c.stroke(); };
    L(() => { c.moveTo(0, h / 2); c.lineTo(w, h / 2); }); for (const x of [0, w / 2, w]) L(() => { c.moveTo(x, 0); c.lineTo(x, h); });
    for (const x of [w / 4, (3 * w) / 4]) for (const s of [-1, 1]) L(() => { for (let y = 0; y <= h; y += 8) { const q = Math.sin((y / h) * Math.PI); const X = x + s * (30 + 95 * q); y ? c.lineTo(X, y) : c.moveTo(X, y); } });
    for (const cx of [w / 4, (3 * w) / 4]) { c.fillStyle = '#1a0d08'; c.beginPath(); c.arc(cx, h / 2 - 46, 24, 0, 7); c.fill(); c.fillStyle = '#e8701a'; for (const s of [-1, 1]) { c.beginPath(); c.arc(cx + s * 9, h / 2 - 50, 6, 0, 7); c.fill(); } c.fillStyle = '#ff1f3d'; c.beginPath(); c.arc(cx, h / 2 - 41, 5, 0, 7); c.fill(); }
  });
}

export function makeHoop(h) {
  const g = new THREE.Group(), s = h.side, clown = h.who === 'clowns';
  const accent = clown ? '#ff2e63' : '#2ee6d6';
  const steel = new THREE.Mesh(merge([
    P(B(0.32, 3.5, 0.32), '#23263a', { p: [0, 1.75, s * 2.5] }), P(B(0.22, 0.22, 1.9), '#23263a', { p: [0, 3.35, s * 1.62], r: [s * 0.08, 0, 0] }), P(B(0.9, 0.16, 1.5), '#1a1c2b', { p: [0, 0.08, s * 2.7] }), P(B(0.5, 2.0, 0.5), accent, { p: [0, 1.15, s * 2.5] }),
    P(B(0.14, 0.05, 0.3), '#ff5a1f', { p: [0, RIM_Y, s * 0.46] }),
  ]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.35 })); steel.castShadow = true; g.add(steel);
  const rim = new THREE.Mesh(T(RIM_R, 0.022, 8, 40), new THREE.MeshStandardMaterial({ color: '#ff5a1f', emissive: '#ff4a10', emissiveIntensity: 1.6, roughness: 0.4 })); rim.rotation.x = Math.PI / 2; rim.position.y = RIM_Y; g.add(rim);
  const bt = canvasTex(512, 300, (c, w, hh) => {
    c.fillStyle = 'rgba(190,225,255,.16)'; c.fillRect(0, 0, w, hh); c.lineWidth = 16; c.strokeStyle = accent; c.strokeRect(8, 8, w - 16, hh - 16); c.lineWidth = 9; c.strokeStyle = '#fff'; c.strokeRect(w / 2 - 75, 130, 150, 115);
    c.fillStyle = accent; c.font = '900 44px Impact, sans-serif'; c.textAlign = 'center'; c.fillText(clown ? 'CLOWNS SCORE HERE' : 'SCORE HERE', w / 2, 82);
  });
  const board = new THREE.Mesh(B(1.85, 1.08, 0.05), new THREE.MeshStandardMaterial({ map: bt, transparent: true, roughness: 0.08, metalness: 0.1, emissive: '#ffffff', emissiveMap: bt, emissiveIntensity: 0.75, side: THREE.DoubleSide }));
  board.position.set(0, RIM_Y + 0.42, s * BOARD_OFF); if (s > 0) board.rotation.y = Math.PI; g.add(board);
  // net: line grid that ripples when scored on
  const N = 12, R = 6, pos = [], idx = (i, j) => { const a = ((i + (j % 2) * 0.5) / N) * 6.283, k = j / R, r = RIM_R * (1 - 0.42 * Math.sin(k * 1.5)); return [Math.cos(a) * r, RIM_Y - k * 0.48, Math.sin(a) * r]; };
  for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { pos.push(...idx(i, j), ...idx(i, j + 1)); pos.push(...idx(i, j), ...idx(i - (j % 2 ? -1 : 1), j + 1)); }
  const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const net = new THREE.LineSegments(ng, new THREE.LineBasicMaterial({ color: '#ffffff' })); g.add(net); const base = Float32Array.from(pos);
  g.position.set(h.x, 0, h.z); g.net = net; g.swish = 0;
  breakaway(g,board);
  g.tick = (dt,t,ball) => {
    g.tickGlass(dt);
    const x=ball.x-h.x,z=ball.z-h.z,depth=RIM_Y-ball.y;
    const touch=depth>-.15 && depth<.72 && Math.hypot(x,z)<.5;
    if(!touch && !g.swish && !g.flexed)return;
    g.swish=Math.max(0,g.swish-dt);
    g.flexed=touch;
    const a=ng.attributes.position,w=g.swish;
    for(let i=0;i<a.count;i++){
      const j=i*3,d=(RIM_Y-base[j+1])/.48;
      const drag=touch?Math.max(0,1-Math.abs(depth-.48*d)/.34)*d:0;
      const bulge=1+drag*.47+w*d*.25*Math.sin(t*21-d*4);
      a.setXYZ(i,base[j]*bulge+x*drag+w*d*.056*Math.sin(t*15),
        base[j+1]-drag*.11-w*d*.14*Math.sin(t*18-d*2),
        base[j+2]*bulge+z*drag+w*d*.055*Math.cos(t*16));
    }
    a.needsUpdate=true;
  };
  g.rim = rim; return g;
}

export class Ball {
  constructor(scene) {
    const map = ballTexture();
    const material = new THREE.MeshStandardMaterial({map, roughness:0.62, emissive:'#ff5a10', emissiveIntensity:0.12});
    if (LOOK.real && LOOK.detail > 0.5) {
      // Sample the actual seam pattern, then emboss staggered rows of rubber pebbles.
      const relief = canvasTex(1024,512,(ctx,w,h)=>{
        ctx.drawImage(map.image,0,0);
        const pixels=ctx.getImageData(0,0,w,h), data=pixels.data;
        for(let y=0;y<h;y++) for(let x=0;x<w;x++){
          const i=4*(x+y*w), dx=((x+((y>>3)%2)*4)%8-3.5)/4, dy=(y%8-3.5)/4;
          const height=data[i]<80?25:148+Math.round(78*Math.max(0,1-dx*dx-dy*dy));
          data[i]=data[i+1]=data[i+2]=height;
        }
        ctx.putImageData(pixels,0,0);
      });
      relief.colorSpace=THREE.NoColorSpace;
      material.bumpMap=relief;
      material.bumpScale=0.002;
    }
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(BR, 32, 24), material);
    this.mesh.castShadow = true; scene.add(this.mesh);
    this.halo = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.42, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb020').multiplyScalar(2), transparent: true, depthWrite: false })); scene.add(this.halo);
    this.pos = this.mesh.position; this.vel = new THREE.Vector3(); this.prev = new THREE.Vector3(); this.reset();
  }
  reset(x = 0, y = 3, z = 0) { this.spinX=this.spinZ=null; this.pos.set(x, y, z); this.vel.set(0, 0, 0); this.state = 'free'; this.carrier = null; this.free = 0; this.shot = null; this.bean = 0; this.ghost = false; this.noPick = 0; this.rimmed = false; this.size = 1; }
  /** Launch so the ball passes through target after T seconds. */
  static solve(from, to, G, T) { return new THREE.Vector3((to.x - from.x) / T, (to.y - from.y) / T + 0.5 * G * T, (to.z - from.z) / T); }
  step(dt, G, ev) {
    const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n, p = this.pos, v = this.vel;
    for (let i = 0; i < n; i++) {
      this.prev.copy(p); v.y -= G * h; p.addScaledVector(v, h);
      const r = BR;
      const hit=this.terrain?.wild?.ball(p,v,r,this.prev)||this.terrain?.contact(p,v,r,this.prev);
      if(hit>1)ev.bounce(Math.min(1,hit/9));
      if(p.y<r){
        p.y=r;
        if(v.y < -1)ev.bounce(Math.min(1,-v.y/9));
        if(v.y<0)v.y=v.y>-.7?0:-v.y*(this.terrain?.bounce??.74);
        const drag=Math.exp(-(this.terrain?.friction??1)*(v.y===0?4.8*h:.015));
        v.x*=drag;v.z*=drag;
      }
      if(p.y<=r||hit){
        this.spinX=v.z/r;this.spinZ=-v.x/r;
      }
      if(this.terrain?.plan){
        if(this.terrain.plan.confine(p,v,r,.73))ev.bounce(.65)
      }else{
      if (Math.abs(p.x) > 10.8) { p.x = clamp(p.x, -10.8, 10.8); v.x *= -0.6; } if (Math.abs(p.z) > 17.6) { p.z = clamp(p.z, -17.6, 17.6); v.z *= -0.6; }
      }
      for (const H of HOOPS) {
        const dx = p.x - H.x, dz = p.z - H.z; if (Math.abs(dz) > 1.6 || Math.abs(dx) > 1.6 || p.y < 2.2 || p.y > 4.6) continue;
        const d = Math.hypot(dx, dz);
        if (this.prev.y >= RIM_Y && p.y < RIM_Y && d < RIM_R - 0.02) { ev.score(H); this.ghost = false; v.x *= 0.18; v.z *= 0.18; v.y *= 0.45; continue; }
        if (this.ghost) continue;
        const bz = H.z + H.side * BOARD_OFF, by = RIM_Y + 0.42;
        if (!this.hoops?.[H.side<0?0:1]?.broken && Math.abs(p.z - bz) < r + 0.03 && Math.abs(dx) < 0.95 && Math.abs(p.y - by) < 0.62) { const sgn = Math.sign(this.prev.z - bz) || -H.side; p.z = bz + sgn * (r + 0.031); if (v.z * sgn < 0) { v.z *= -0.62; ev.rim(0.7); this.rimmed = true; } }
        if (d > 1e-4) { const rx = H.x + (dx / d) * RIM_R, rz = H.z + (dz / d) * RIM_R, ax = p.x - rx, ay = p.y - RIM_Y, az = p.z - rz, q = Math.hypot(ax, ay, az), m = r + 0.02; if (q < m && q > 1e-5) { const nx = ax / q, ny = ay / q, nz = az / q; p.set(rx + nx * m, RIM_Y + ny * m, rz + nz * m); const vn = v.x * nx + v.y * ny + v.z * nz; if (vn < 0) { v.x -= 1.55 * vn * nx; v.y -= 1.55 * vn * ny; v.z -= 1.55 * vn * nz; if (vn < -0.8) ev.rim(Math.min(1, -vn / 6)); this.rimmed = true; } } }
      }
    }
    this.mesh.rotateOnWorldAxis(axisX,(this.spinX??v.z*3)*dt);
    this.mesh.rotateOnWorldAxis(axisZ,(this.spinZ??-v.x*3)*dt);
  }
}

const axisX=new THREE.Vector3(1,0,0),axisZ=new THREE.Vector3(0,0,1);
