/** Stadium spectacle: 3D pyro fireworks, sweeping volumetric searchlights, swish shockwaves, and the Victory Deed Trophy. */
import * as THREE from 'three';
import { RIM_Y } from './ball.js';
import { P, merge, B, C, S, T, K, clamp, lerp } from './util.js';

const V3 = THREE.Vector3;
const M4 = new THREE.Matrix4();
const Q0 = new THREE.Quaternion();
const E0 = new THREE.Euler();
const SC = new THREE.Vector3();
const PV = new THREE.Vector3();
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

const PYRO_COLS = ['#ffd23f', '#2ee6d6', '#ff2e63', '#ffffff', '#ff7a1a'].map((c) => new THREE.Color(c));
const C_RED = new THREE.Color('#ff2e63');
const C_GOLD = new THREE.Color('#ffd23f');
const C_TEAL = new THREE.Color('#2ee6d6');
const UP = new THREE.Vector3(0, -1, 0);

export class ArenaSpectacle {
  constructor(game) {
    this.g = game;
    this.group = new THREE.Group();
    game.scene.add(this.group);

    // 1. Pooled 3D Pyro Fireworks (180 glowing additive diamonds)
    this.N = 180;
    this.idx = 0;
    this.sparks = Array.from({ length: this.N }, () => ({
      stage: '',
      life: 0,
      max: 1,
      x: 0, y: 0, z: 0,
      vx: 0, vy: 0, vz: 0,
      peakY: 12,
      col: PYRO_COLS[0],
      s: 1,
    }));
    this.mesh = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false }),
      this.N,
    );
    this.mesh.frustumCulled = false;
    for (let i = 0; i < this.N; i++) {
      this.mesh.setMatrixAt(i, ZERO);
      this.mesh.setColorAt(i, PYRO_COLS[0]);
    }
    this.group.add(this.mesh);

    // Single non-shadow-casting apex flash light
    this.light = new THREE.PointLight('#ffd23f', 0, 26, 1.5);
    this.group.add(this.light);
    this.pendingWaves = [];

    // 2. Four sweeping volumetric stadium searchlights from upper arena corners
    const beamGeo = new THREE.ConeGeometry(2.8, 22, 16, 1, true);
    beamGeo.translate(0, -11, 0);
    const beamDefs = [
      { pos: [-11.5, 16, -13], col: '#ffd23f', ph: 0 },
      { pos: [11.5, 16, -13], col: '#2ee6d6', ph: 1.7 },
      { pos: [-11.5, 16, 13], col: '#ff2e63', ph: 3.1 },
      { pos: [11.5, 16, 13], col: '#ffd23f', ph: 4.8 },
    ];
    this.beams = beamDefs.map((d) => {
      const m = new THREE.Mesh(
        beamGeo,
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(d.col),
          transparent: true,
          opacity: 0.055,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      m.position.set(d.pos[0], d.pos[1], d.pos[2]);
      this.group.add(m);
      return { m, baseCol: new THREE.Color(d.col), ph: d.ph, aim: new V3(0, 0, -4) };
    });

    // 3. Two expanding neon swish shockwave rings
    const ringGeo = new THREE.RingGeometry(0.45, 0.72, 36).rotateX(-Math.PI / 2);
    this.swishRings = [0, 1].map(() => {
      const m = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: C_TEAL.clone(),
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      m.visible = false;
      this.group.add(m);
      return { m, life: 0, max: 0.55 };
    });
    this.ri = 0;

    // 4. Victory golden City Court Deed Trophy (created lazily on demand)
    this.trophy = null;
    this.trophySparkT = 0;

    this.tmpDir = new V3();
    this.tmpTgt = new V3();
    this.tmpQ = new THREE.Quaternion();
  }

  _alloc() {
    const s = this.sparks[this.idx];
    this.idx = (this.idx + 1) % this.N;
    return s;
  }

  launchFireworks(waves = 1, origin = null) {
    if (this.g.save?.calm && waves > 1) waves = 1;
    const count = clamp(Math.round(waves), 1, 6);
    for (let w = 0; w < count; w++) {
      this.pendingWaves.push({ t: w * 0.34, origin: origin ? origin.clone() : null });
    }
  }

  _fireSalvo(origin) {
    const sites = origin
      ? [[origin.x, origin.y, origin.z]]
      : [[-6.5, 0.6, -13.2], [6.5, 0.6, -13.2]];
    for (const [ox, oy, oz] of sites) {
      const r = this._alloc();
      r.stage = 'rise';
      r.x = ox; r.y = oy; r.z = oz;
      r.vx = (Math.random() - 0.5) * 1.4;
      r.vy = 18 + Math.random() * 5;
      r.vz = (Math.random() - 0.5) * 1.4;
      r.peakY = 10.5 + Math.random() * 3.8;
      r.life = r.max = 1.4;
      r.col = PYRO_COLS[(Math.random() * PYRO_COLS.length) | 0];
      r.s = 1.45;
    }
    this.g.audio?.sfx?.('pyro', { gain: 0.48 });
  }

  _burst(x, y, z, col) {
    const n = 22;
    for (let i = 0; i < n; i++) {
      const s = this._alloc();
      const a = Math.random() * Math.PI * 2;
      const u = Math.random() * 2 - 1;
      const rad = Math.sqrt(Math.max(0, 1 - u * u));
      const spd = 4.5 + Math.random() * 5.8;
      s.stage = 'spark';
      s.x = x; s.y = y; s.z = z;
      s.vx = Math.cos(a) * rad * spd;
      s.vy = u * spd + 1.5;
      s.vz = Math.sin(a) * rad * spd;
      s.life = s.max = 0.75 + Math.random() * 0.55;
      s.col = i % 3 === 0 ? PYRO_COLS[3] : col;
      s.s = 0.9 + Math.random() * 0.85;
    }
    this.light.position.set(x, y, z);
    this.light.color.copy(col);
    this.light.intensity = 95;
  }

  swishBurst(pos, color = '#2ee6d6') {
    const slot = this.swishRings[this.ri];
    this.ri = (this.ri + 1) % this.swishRings.length;
    slot.m.position.set(pos.x, pos.y ?? RIM_Y, pos.z);
    slot.m.material.color.set(color);
    slot.m.scale.setScalar(0.5);
    slot.m.material.opacity = 0.95;
    slot.m.visible = true;
    slot.life = slot.max = 0.58;
    this.g.fx?.burst?.(new V3(pos.x, pos.y ?? RIM_Y, pos.z), 18, {
      colors: [new THREE.Color(color), C_GOLD],
      speed: 3.8,
      up: 2.2,
      life: 0.75,
      size: 0.65,
      glow: 2.4,
    });
  }

  spawnDeedTrophy() {
    if (this.trophy) {
      this.trophy.visible = true;
      return;
    }
    const geo = merge([
      P(C(0.65, 0.82, 0.35, 16), '#b8860b', { p: [0, -1.0, 0] }),
      P(C(0.45, 0.55, 0.25, 16), '#ffd23f', { p: [0, -0.7, 0] }),
      P(C(0.18, 0.35, 0.65, 12), '#ffae19', { p: [0, -0.25, 0] }),
      P(B(0.95, 1.25, 0.08), '#fff6e0', { p: [0, 0.55, 0] }),
      P(C(0.12, 0.12, 1.15, 12), '#d49a1e', { p: [0, 1.2, 0], r: [0, 0, Math.PI / 2] }),
      P(C(0.12, 0.12, 1.15, 12), '#d49a1e', { p: [0, -0.08, 0], r: [0, 0, Math.PI / 2] }),
      P(S(0.18, 12, 8), '#ff2e63', { p: [0.22, 0.24, 0.08], s: [1, 1, 0.45] }),
      P(T(0.48, 0.05, 8, 24), '#2ee6d6', { p: [0, 0.65, 0], r: [Math.PI / 3, 0, 0] }),
      P(K(0.22, 0.42, 6), '#ffd23f', { p: [0, 1.56, 0] }),
    ]);
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.25,
      metalness: 0.55,
      emissive: '#3a2200',
      emissiveIntensity: 0.45,
    });
    this.trophy = new THREE.Mesh(geo, mat);
    this.trophy.position.set(0, 2.0, -3.2);
    this.group.add(this.trophy);
  }

  clear() {
    this.pendingWaves.length = 0;
    for (let i = 0; i < this.N; i++) {
      this.sparks[i].life = 0;
      this.sparks[i].stage = '';
      this.mesh.setMatrixAt(i, ZERO);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.light.intensity = 0;
    for (const r of this.swishRings) {
      r.life = 0;
      r.m.visible = false;
    }
    if (this.trophy) {
      this.group.remove(this.trophy);
      this.trophy.geometry?.dispose?.();
      this.trophy.material?.dispose?.();
      this.trophy = null;
    }
  }

  update(dt) {
    const g = this.g;
    if (g.state === 'cut') {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;

    // Pending firework waves
    for (let i = this.pendingWaves.length - 1; i >= 0; i--) {
      const w = this.pendingWaves[i];
      w.t -= dt;
      if (w.t <= 0) {
        this._fireSalvo(w.origin);
        this.pendingWaves.splice(i, 1);
      }
    }

    // Fireworks physics & instancing
    let dirty = false;
    for (let i = 0; i < this.N; i++) {
      const s = this.sparks[i];
      if (s.life <= 0) continue;
      dirty = true;
      s.life -= dt;
      if (s.life <= 0) {
        s.stage = '';
        this.mesh.setMatrixAt(i, ZERO);
        continue;
      }
      if (s.stage === 'rise') {
        s.vy -= 9.5 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        if (s.y >= s.peakY || s.vy <= 0.5) {
          this._burst(s.x, s.y, s.z, s.col);
          s.life = 0;
          s.stage = '';
          this.mesh.setMatrixAt(i, ZERO);
          continue;
        }
      } else {
        const drag = Math.exp(-1.5 * dt);
        s.vx *= drag;
        s.vz *= drag;
        s.vy = s.vy * drag - 7.8 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
      }
      const k = clamp(s.life / s.max);
      const sc = s.s * (s.stage === 'rise' ? 1.1 : Math.min(1, k * 2.2));
      PV.set(s.x, s.y, s.z);
      E0.set(s.life * 6, s.life * 8, 0);
      Q0.setFromEuler(E0);
      SC.set(sc, sc * (s.stage === 'rise' ? 2.1 : 1), sc);
      M4.compose(PV, Q0, SC);
      this.mesh.setMatrixAt(i, M4);
      this.mesh.setColorAt(i, s.col);
    }
    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    }

    // Decay apex light
    this.light.intensity = this.light.intensity < 0.2 ? 0 : this.light.intensity * Math.exp(-7 * dt);

    // Sweeping stadium searchlights
    const calm = !!g.save?.calm;
    const bossOn = g.state === 'play' && !!g.boss;
    const focusHoop = g.state === 'play' && (g.clutch || !!g.dunk || (g.style?.tier ?? 0) >= 6);
    const spd = calm ? 0.25 : 0.65;
    for (const b of this.beams) {
      if (bossOn) {
        this.tmpTgt.set(g.boss.pos.x, 1.5, g.boss.pos.z);
        b.m.material.color.lerp(C_RED, clamp(dt * 4));
      } else if (focusHoop) {
        this.tmpTgt.set(0, 2.8, -13.2);
        b.m.material.color.lerp(C_GOLD, clamp(dt * 4));
      } else {
        const a = g.t * spd + b.ph;
        this.tmpTgt.set(Math.sin(a) * 9, 0.5, Math.cos(a * 0.72) * 11);
        b.m.material.color.lerp(b.baseCol, clamp(dt * 2.5));
      }
      b.aim.lerp(this.tmpTgt, clamp(dt * (focusHoop || bossOn ? 5 : 2)));
      this.tmpDir.subVectors(b.aim, b.m.position).normalize();
      this.tmpQ.setFromUnitVectors(UP, this.tmpDir);
      b.m.quaternion.copy(this.tmpQ);
      const targetOp = calm ? 0.032 : (focusHoop || bossOn ? 0.09 : 0.052);
      b.m.material.opacity = lerp(b.m.material.opacity, targetOp, clamp(dt * 3));
    }

    // Swish shockwave rings
    for (const r of this.swishRings) {
      if (r.life <= 0) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.m.visible = false;
        continue;
      }
      const k = 1 - r.life / r.max;
      r.m.scale.setScalar(0.6 + k * 4.4);
      r.m.material.opacity = (1 - k) * 0.9;
    }

    // Victory Deed Trophy float & sparkle
    if (this.trophy) {
      this.trophy.rotation.y += dt * 1.1;
      this.trophy.position.y = 2.0 + Math.sin(g.t * 2.2) * 0.22;
      this.trophySparkT -= dt;
      if (this.trophySparkT <= 0) {
        this.trophySparkT = 0.22;
        this.g.fx?.burst?.(this.trophy.position, 4, {
          colors: [C_GOLD, C_TEAL],
          speed: 2.2,
          up: 1.5,
          life: 0.7,
          size: 0.45,
          glow: 2.2,
        });
      }
    }
  }

  dispose() {
    this.clear();
    this.group.traverse((o) => {
      o.geometry?.dispose?.();
      if (o.material) o.material.dispose?.();
    });
    this.group.removeFromParent();
  }
}
