import {ragdoll} from './ragdoll.js';
import * as THREE from 'three';
import { rnd, pick, canvasTex } from './util.js';

export const PARTY = ['#ff2e63', '#ffd23f', '#2ee6d6', '#7a5cff', '#ff7a1a', '#6dff5c', '#ffffff'].map((c) => new THREE.Color(c));
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3();
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

export class FX {
  constructor(scene, quality) {
    this.dolls=[];this.limit=quality==='low'?2:5;
    this.scene = scene; this.g = new THREE.Group(); scene.add(this.g);
    const N = this.N = quality === 'low' ? 500 : 1300;
    this.conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.075, 0.12), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N);
    this.conf.frustumCulled = false; this.ci = 0;
    this.p = Array.from({ length: N }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, s: 1, g: 9, drag: 1, max: 1 }));
    for (let i = 0; i < N; i++) { this.conf.setMatrixAt(i, ZERO); this.conf.setColorAt(i, PARTY[0]); }
    this.g.add(this.conf);

    this.tr = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 48);
    this.tr.frustumCulled = false; this.ti = 0; this.trs = Array.from({ length: 48 }, () => ({ life: 0 }));
    for (let i = 0; i < 48; i++) { this.tr.setMatrixAt(i, ZERO); this.tr.setColorAt(i, PARTY[1]); }
    this.g.add(this.tr);

    const splat = canvasTex(128, 128, (c) => {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 30, 0, 7); c.fill();
      for (let i = 0; i < 26; i++) { const a = rnd(6.28), d = rnd(24, 58), r = rnd(2, 11) * (1 - d / 90); c.beginPath(); c.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r, 0, 7); c.fill(); if (i % 3 === 0) { c.lineWidth = r; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); c.stroke(); } }
    });
    this.dec = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: splat, alphaTest: 0.02, transparent: true, opacity: 0.8, depthWrite: false, roughness: 0.25, polygonOffset: true, polygonOffsetFactor: -4 }), 320);
    this.dec.frustumCulled = false; this.dec.receiveShadow = true; this.di = 0;
    for (let i = 0; i < 320; i++) { this.dec.setMatrixAt(i, ZERO); this.dec.setColorAt(i, PARTY[0]); }
    this.g.add(this.dec);

    this.rings = Array.from({ length: 8 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
      m.visible = false; this.g.add(m); return { m, life: 0, max: 1, r: 1 };
    });
    this.lights = [0, 1].map(() => { const l = new THREE.PointLight(0xffaa55, 0, 14, 1.8); this.g.add(l); return l; });
    this.li = 0; this.debris = [];
  }
  burst(pos, n, { colors = PARTY, speed = 5, up = 3, life = 1.6, size = 1, grav = 7, drag = 1.6, glow = 1, dir = null } = {}) {
    if (this.N < 600) n = Math.ceil(n * 0.5);
    for (let k = 0; k < n; k++) {
      const i = this.ci = (this.ci + 1) % this.N, q = this.p[i];
      const a = rnd(6.283), u = rnd(-1, 1), s = Math.sqrt(1 - u * u), v = speed * rnd(0.3, 1);
      q.x = pos.x; q.y = pos.y; q.z = pos.z;
      q.vx = Math.cos(a) * s * v + (dir ? dir.x * speed : 0); q.vy = u * v + up * rnd(0.4, 1) + (dir ? dir.y * speed : 0); q.vz = Math.sin(a) * s * v + (dir ? dir.z * speed : 0);
      q.a = rnd(6.28); q.b = rnd(-9, 9); q.s = size * rnd(0.6, 1.3); q.g = grav; q.drag = drag; q.life = q.max = life * rnd(0.6, 1.2);
      const c = pick(colors); this.conf.setColorAt(i, V.set(c.r, c.g, c.b).multiplyScalar(glow) && new THREE.Color(V.x, V.y, V.z));
    }
    this.conf.instanceColor.needsUpdate = true;
  }
  sparks(pos, n = 8, color = '#ffc860', dir = null) { this.burst(pos, n, { colors: [new THREE.Color(color)], speed: 4, up: 1.5, life: 0.35, size: 0.35, grav: 12, glow: 3.5, dir }); }
  tracer(a, b, color = '#ffd98a', w = 0.018, life = 0.07) {
    const i = this.ti = (this.ti + 1) % 48, t = this.trs[i];
    t.a = a.clone(); t.b = b.clone(); t.life = t.max = life; t.w = w;
    this.tr.setColorAt(i, new THREE.Color(color).multiplyScalar(3)); this.tr.instanceColor.needsUpdate = true;
  }
  splat(x, z, color, size = 1.2) {
    const i = this.di = (this.di + 1) % 320;
    M.compose(V.set(x, 0.012 + i * 0.00003, z), Q.setFromEuler(E.set(0, rnd(6.28), 0)), SC.set(size, 1, size));
    this.dec.setMatrixAt(i, M); this.dec.setColorAt(i, color); this.dec.instanceMatrix.needsUpdate = true; this.dec.instanceColor.needsUpdate = true;
  }
  ring(pos, r = 5, color = '#ffd23f', life = 0.5) {
    const o = this.rings.find((x) => x.life <= 0) || this.rings[0];
    o.m.position.copy(pos); if (o.m.position.y < 0.06) o.m.position.y = 0.06;
    o.m.material.color.set(color).multiplyScalar(2.2); o.life = o.max = life; o.r = r; o.m.visible = true;
  }
  flash(pos, color, power = 40) { const l = this.lights[this.li ^= 1]; l.position.copy(pos); l.color.set(color); l.intensity = power; }
  explosion(pos, r = 4, color = '#ff7a1a') {
    this.burst(pos, 70, { speed: r * 2.6, up: 5, life: 1.7, size: 1.1 });
    this.burst(pos, 30, { colors: [new THREE.Color('#ffb347'), new THREE.Color('#ff5a1f')], speed: r * 3, up: 2, life: 0.45, size: 1.5, glow: 3.5, grav: 1 });
    this.ring(pos, r * 1.3, color); this.flash(pos, color, 110);
  }
  /** Detach a mesh from its parent and send it flying. */
  toss(mesh, vel, life = 1.6, bouncy = 0.45) {
    this.scene.attach(mesh);
    this.debris.push({ m: mesh, v: vel, w: new THREE.Vector3(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)), life, s: mesh.scale.clone(), bouncy });
    while (this.debris.length > 150) this.scene.remove(this.debris.shift().m);
  }
  tumble(rig,velocity,gravity,court){
    const parts={};
    for(const [key,joint] of Object.entries(rig.p)) if(joint?.mesh && !joint.torn)parts[key]=joint.mesh;
    if(!parts.head||!parts.torso)return false;
    if(rig.eyes)parts.head.attach(rig.eyes);
    if(this.dolls.length>=this.limit)this.dolls.shift().dispose();
    this.dolls.push(ragdoll(this.scene,parts,velocity,gravity,court));
    rig.root.removeFromParent();
    return true;
  }
  update(dt, grav = 1) {
    for(let i=this.dolls.length-1;i>=0;i--){
      if(!this.dolls[i].step(dt)){this.dolls[i].dispose();this.dolls.splice(i,1);}
    }
    let live = false;
    for (let i = 0; i < this.N; i++) {
      const q = this.p[i]; if (q.life <= 0) continue; live = true;
      q.life -= dt; if (q.life <= 0) { this.conf.setMatrixAt(i, ZERO); continue; }
      const d = Math.exp(-q.drag * dt); q.vx *= d; q.vz *= d; q.vy = q.vy * d - q.g * grav * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      if (q.y < 0.02) { q.y = 0.02; q.vx *= 0.8; q.vz *= 0.8; q.vy = 0; q.b *= 0.8; }
      q.a += q.b * dt; const s = q.s * Math.min(1, (q.life / q.max) * 3);
      M.compose(V.set(q.x, q.y, q.z), Q.setFromEuler(E.set(q.a, q.a * 1.3, q.a * 0.7)), SC.set(s, s, s)); this.conf.setMatrixAt(i, M);
    }
    if (live) this.conf.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 48; i++) {
      const t = this.trs[i]; if (t.life <= 0) continue; t.life -= dt;
      if (t.life <= 0) this.tr.setMatrixAt(i, ZERO);
      else { V.subVectors(t.b, t.a); const L = V.length(); V.divideScalar(L || 1); Q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), V); const w = t.w * (t.life / t.max); M.compose(V.addVectors(t.a, t.b).multiplyScalar(0.5), Q, SC.set(w, w, L)); this.tr.setMatrixAt(i, M); }
      this.tr.instanceMatrix.needsUpdate = true;
    }
    for (const o of this.rings) if (o.life > 0) { o.life -= dt; const k = 1 - Math.max(0, o.life / o.max); o.m.scale.setScalar(0.2 + o.r * (1 - (1 - k) ** 3)); o.m.material.opacity = 1 - k; if (o.life <= 0) o.m.visible = false; }
    for (const l of this.lights) l.intensity = l.intensity < 0.05 ? 0 : l.intensity * Math.exp(-11 * dt);
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i]; d.life -= dt; d.v.y -= 14 * grav * dt; d.m.position.addScaledVector(d.v, dt);
      d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; d.m.rotation.z += d.w.z * dt;
      if (d.m.position.y < 0.12) { d.m.position.y = 0.12; d.v.y = Math.abs(d.v.y) * d.bouncy; d.v.x *= 0.7; d.v.z *= 0.7; d.w.multiplyScalar(0.7); }
      if (d.life < 0.35) d.m.scale.copy(d.s).multiplyScalar(Math.max(0.001, d.life / 0.35));
      if (d.life <= 0) { this.scene.remove(d.m); this.debris.splice(i, 1); }
    }
  }
  clear() { for(const d of this.dolls)d.dispose();this.dolls.length=0; for (const d of this.debris) this.scene.remove(d.m); this.debris.length = 0; for (let i = 0; i < 320; i++) this.dec.setMatrixAt(i, ZERO); this.dec.instanceMatrix.needsUpdate = true; for (const q of this.p) q.life = Math.min(q.life, 0.01); }
}
