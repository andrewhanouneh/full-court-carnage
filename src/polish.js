/** Visual polish, diegetic court indicators, enemy telegraph rings, dust motes, floating damage popups, and sideline story props. */
import * as THREE from 'three';
import { SCHOOL_TARGETS } from './story.js';
import { RIM_Y } from './ball.js';
import { canvasTex, clamp, lerp } from './util.js';

const V3 = THREE.Vector3;
const M4 = new THREE.Matrix4();
const Q0 = new THREE.Quaternion();
const SC = new THREE.Vector3();
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

const C_GOLD = new THREE.Color('#ffd23f');
const C_TEAL = new THREE.Color('#2ee6d6');
const C_RED = new THREE.Color('#ff2e63');
const C_FIRE = new THREE.Color('#ff6a1a');
const C_WHITE = new THREE.Color('#fff6e6');

export class CourtJuice {
  constructor(game) {
    this.g = game;
    this.group = new THREE.Group();
    game.scene.add(this.group);

    // 1. Pooled ball motion trail (16 glowing spheres)
    this.trailN = 16;
    this.trailPts = Array.from({ length: this.trailN }, () => ({ p: new V3(), on: false }));
    this.trailIdx = 0;
    this.trailT = 0;
    this.trail = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.11, 8, 6),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false }),
      this.trailN,
    );
    this.trail.frustumCulled = false;
    for (let i = 0; i < this.trailN; i++) {
      this.trail.setMatrixAt(i, ZERO);
      this.trail.setColorAt(i, C_GOLD);
    }
    this.group.add(this.trail);

    // 2. Player floor court-spacing ring (teal in dunk range, gold at 3pt, subtle white inside arc)
    this.zoneOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.86, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: C_GOLD.clone(), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.zoneInner = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.5, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: C_TEAL.clone(), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.zoneOuter.position.y = 0.045;
    this.zoneInner.position.y = 0.048;
    this.zoneOuter.visible = this.zoneInner.visible = false;
    this.group.add(this.zoneOuter, this.zoneInner);

    // 3. Enemy telegraph warning rings (boss slam landing, brute windup, barrel charge)
    const teleGeo = new THREE.RingGeometry(0.76, 1.0, 32).rotateX(-Math.PI / 2);
    this.teles = Array.from({ length: 6 }, () => {
      const m = new THREE.Mesh(
        teleGeo,
        new THREE.MeshBasicMaterial({ color: C_RED.clone(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      );
      m.position.y = 0.055;
      m.visible = false;
      this.group.add(m);
      return m;
    });

    // 4. Clown School 3D waypoint beacon
    this.beacon = new THREE.Group();
    const bCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.75, 4.4, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: C_GOLD, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    bCyl.position.y = 2.2;
    const bRing = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 0.96, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: C_GOLD, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    bRing.position.y = 0.08;
    this.beacon.add(bCyl, bRing);
    this.beacon.visible = false;
    this.group.add(this.beacon);

    // 5. Clutch Time / Boss Finale spotlight cone over teal rim
    this.clutchCone = new THREE.Mesh(
      new THREE.ConeGeometry(4.6, 13, 28, 1, true),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd23f'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.clutchCone.position.set(0, 6.5, -13.2);
    this.clutchCone.visible = false;
    this.group.add(this.clutchCone);

    // 6. Ambient drifting dust / carnival motes (single Points object)
    const count = game.quality === 'low' ? 36 : 84;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    this.moteSpeed = new Float32Array(count);
    const palette = [C_GOLD, C_TEAL, C_WHITE, C_RED];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 24;
      pos[i * 3 + 1] = 0.8 + Math.random() * 8.4;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 34;
      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
      this.moteSpeed[i] = 0.25 + Math.random() * 0.45;
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    mg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.motes = new THREE.Points(
      mg,
      new THREE.PointsMaterial({ size: 0.14, vertexColors: true, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    this.group.add(this.motes);

    // 7. Pooled floating damage / crit DOM popups
    this.floats = [];
    this.proj = new V3();
    this.tmpV = new V3();
    const host = document.getElementById('floatNums');
    if (host) {
      for (let i = 0; i < 16; i++) {
        const el = document.createElement('span');
        el.className = 'fl';
        el.hidden = true;
        host.append(el);
        this.floats.push({ el, pos: new V3(), life: 0, max: 0.75 });
      }
    }
    this.fi = 0;
  }

  spawnFloat(worldPos, text, kind = '') {
    if (!this.floats.length || !worldPos || !text) return;
    const f = this.floats[this.fi];
    this.fi = (this.fi + 1) % this.floats.length;
    f.pos.copy(worldPos);
    f.pos.y += 0.35;
    f.pos.x += (Math.random() - 0.5) * 0.3;
    f.life = f.max = kind === 'big' ? 1.15 : 0.75;
    f.el.textContent = text;
    f.el.className = kind ? 'fl ' + kind : 'fl';
    f.el.hidden = false;
  }

  clear() {
    for (let i = 0; i < this.trailN; i++) {
      this.trailPts[i].on = false;
      this.trail.setMatrixAt(i, ZERO);
    }
    this.trail.instanceMatrix.needsUpdate = true;
    this.zoneOuter.visible = this.zoneInner.visible = false;
    for (const m of this.teles) m.visible = false;
    this.beacon.visible = false;
    this.clutchCone.visible = false;
    for (const f of this.floats) {
      f.life = 0;
      f.el.hidden = true;
    }
  }

  update(dt) {
    const g = this.g;
    const active = g.state === 'play';

    // Dust motes drift gently
    const mp = this.motes.geometry.attributes.position;
    for (let i = 0; i < mp.count; i++) {
      let y = mp.getY(i) + this.moteSpeed[i] * dt * (g.clutch ? 1.9 : 1);
      const x = mp.getX(i) + Math.sin(g.t * 0.7 + i) * 0.14 * dt;
      if (y > 9.4) y = 0.8;
      mp.setXYZ(i, x, y, mp.getZ(i));
    }
    mp.needsUpdate = true;
    this.motes.visible = g.state !== 'cut';

    // Ball motion trail
    const b = g.ball;
    const emit = active && b && (b.state === 'shot' || b.state === 'bean' || b.state === 'lob' || g.fire > 0);
    if (emit) {
      this.trailT += dt;
      if (this.trailT >= 0.022) {
        this.trailT = 0;
        const slot = this.trailPts[this.trailIdx];
        slot.p.copy(b.pos);
        slot.on = true;
        this.trailIdx = (this.trailIdx + 1) % this.trailN;
      }
    }
    let anyTrail = false;
    const tCol = g.fire > 0 ? C_FIRE : b?.state === 'lob' || b?.shot?.perfect ? C_TEAL : C_GOLD;
    for (let i = 0; i < this.trailN; i++) {
      const idx = (this.trailIdx - 1 - i + this.trailN) % this.trailN;
      const slot = this.trailPts[idx];
      if (!slot.on || (!emit && i > 6)) {
        slot.on = false;
        this.trail.setMatrixAt(i, ZERO);
        continue;
      }
      anyTrail = true;
      const s = (1 - i / this.trailN) * (g.fire > 0 ? 1.35 : 0.95);
      M4.compose(slot.p, Q0, SC.set(s, s, s));
      this.trail.setMatrixAt(i, M4);
      this.trail.setColorAt(i, tCol);
    }
    if (anyTrail || emit) {
      this.trail.instanceMatrix.needsUpdate = true;
      if (this.trail.instanceColor) this.trail.instanceColor.needsUpdate = true;
    }

    // Court spacing ring under player when holding ball
    const showZone = active && g.holding && !g.dunk && g.player.hp > 0;
    this.zoneOuter.visible = this.zoneInner.visible = showZone;
    if (showZone) {
      const p = g.player.pos;
      const dist = g.hoopDist();
      const inDunk = dist <= g.dunkRange();
      const isThree = Math.abs(p.x) > 7.2 || dist > 6.75;
      const pulse = g.save.calm ? 1 : 1 + Math.sin(g.t * (inDunk ? 11 : 4.5)) * (inDunk ? 0.14 : 0.05);
      this.zoneOuter.position.set(p.x, 0.045, p.z);
      this.zoneInner.position.set(p.x, 0.048, p.z);
      this.zoneOuter.scale.setScalar(pulse * (inDunk ? 1.25 : 1));
      this.zoneInner.scale.setScalar(inDunk ? 1.15 + Math.sin(g.t * 11) * 0.18 : 0.85);
      this.zoneOuter.material.color.copy(inDunk ? C_TEAL : isThree ? C_GOLD : C_WHITE);
      this.zoneOuter.material.opacity = inDunk ? 0.92 : isThree ? 0.72 : 0.28;
      this.zoneInner.material.color.copy(inDunk ? C_TEAL : C_GOLD);
      this.zoneInner.visible = inDunk || isThree;
      this.zoneInner.material.opacity = inDunk ? 0.65 : 0.3;
    }

    // Enemy telegraph rings
    let ti = 0;
    if (active) {
      for (const c of g.clowns) {
        if (ti >= this.teles.length) break;
        const bossDrop = c.type === 'boss' && (c.pos.y > 0.6 || c.leaping);
        const heavyWindup = (c.type === 'boss' || c.type === 'brute') && c.atk > 0.05 && c.atk < 0.78;
        const barrelCharge = c.type === 'barrel' && c.atk > 0.05 && c.atk < 0.95;
        if (!bossDrop && !heavyWindup && !barrelCharge) continue;
        const m = this.teles[ti++];
        m.visible = true;
        if (bossDrop) {
          m.position.set(c.pos.x, 0.06, c.pos.z);
          m.scale.setScalar(lerp(5.8, 2.2, clamp(c.pos.y / 14)));
          m.material.color.copy(C_RED);
          m.material.opacity = 0.45 + 0.35 * Math.abs(Math.sin(g.t * 10));
        } else if (barrelCharge) {
          m.position.set(c.pos.x, 0.06, c.pos.z);
          m.scale.setScalar(1.35 + c.atk * 0.5);
          m.material.color.copy(C_FIRE);
          m.material.opacity = 0.65;
        } else {
          const prog = clamp(c.atk / 0.78);
          m.position.set(c.pos.x + Math.sin(c.c.root.rotation.y) * 1.4, 0.06, c.pos.z + Math.cos(c.c.root.rotation.y) * 1.4);
          m.scale.setScalar((c.type === 'boss' ? 3.9 : 2.5) * (0.45 + prog * 0.55));
          m.material.color.copy(C_RED);
          m.material.opacity = 0.3 + prog * 0.55;
        }
      }
    }
    while (ti < this.teles.length) this.teles[ti++].visible = false;

    // Clown School 3D waypoint beacon
    let showBeacon = false;
    if (active && g.mode === 'school' && g.lesson < SCHOOL_TARGETS.length) {
      const kind = SCHOOL_TARGETS[g.lesson];
      let tx = null, tz = null;
      if (kind === 'pad' && g.pads?.length) {
        let best = 1e9;
        for (const q of g.pads) {
          const d = Math.hypot(q.x - g.player.pos.x, q.z - g.player.pos.z);
          if (d < best) { best = d; tx = q.x; tz = q.z; }
        }
      } else if (kind === 'clown' && g.clowns.length) {
        tx = g.clowns[0].pos.x; tz = g.clowns[0].pos.z;
      } else if (kind === 'ball' && b && b.state === 'free') {
        tx = b.pos.x; tz = b.pos.z;
      } else if (kind === 'hoop') {
        tx = 0; tz = -13.2;
      } else if (kind === 'power' && g.pus?.length) {
        tx = g.pus[0].m.position.x; tz = g.pus[0].m.position.z;
      }
      if (tx !== null) {
        showBeacon = true;
        this.beacon.position.set(tx, 0, tz);
        const s = 1 + Math.sin(g.t * 5) * 0.12;
        this.beacon.children[1].scale.setScalar(s);
        this.beacon.children[0].position.y = 2.2 + Math.sin(g.t * 4) * 0.25;
      }
    }
    this.beacon.visible = showBeacon;

    // Clutch Time / Boss Phase 3 spotlight cone
    const coneTarget = active && (g.clutch || (g.boss && g.boss.bossPhase >= 2)) ? 0.13 : 0;
    const curOp = this.clutchCone.material.opacity;
    const nextOp = lerp(curOp, coneTarget, clamp(dt * 4));
    this.clutchCone.material.opacity = nextOp;
    this.clutchCone.visible = nextOp > 0.005;
    if (this.clutchCone.visible) {
      this.clutchCone.material.color.copy(g.boss?.bossPhase >= 3 ? C_RED : C_GOLD);
      if (g.boss && !g.clutch) this.clutchCone.position.set(g.boss.pos.x, 6.5, g.boss.pos.z);
      else this.clutchCone.position.set(0, 6.5, -13.2);
    }

    // Floating damage / crit popups projected to screen space
    if (this.floats.length) {
      const w = innerWidth, h = innerHeight;
      for (const f of this.floats) {
        if (f.life <= 0) continue;
        f.life -= dt;
        if (f.life <= 0 || !active) {
          f.life = 0;
          f.el.hidden = true;
          continue;
        }
        f.pos.y += dt * 1.45;
        this.proj.copy(f.pos).project(g.cam);
        if (this.proj.z < -1 || this.proj.z > 1) {
          f.el.hidden = true;
          continue;
        }
        const x = (this.proj.x * 0.5 + 0.5) * w;
        const y = (-this.proj.y * 0.5 + 0.5) * h;
        f.el.hidden = false;
        f.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) scale(${f.life > f.max * 0.78 ? 1.25 : 1})`;
        f.el.style.opacity = String(clamp(f.life / (f.max * 0.55)));
      }
    }
  }

  dispose() {
    this.group.traverse((o) => {
      o.geometry?.dispose?.();
      if (o.material) o.material.dispose?.();
    });
    this.group.removeFromParent();
  }
}

function makeSignBoard(title, sub, accent = '#ff2e63', bg = '#fff4df', ink = '#1c0c2e') {
  const tex = canvasTex(512, 320, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = accent;
    c.lineWidth = 18;
    c.strokeRect(12, 12, w - 24, h - 24);
    c.fillStyle = accent;
    c.fillRect(28, 30, w - 56, 72);
    c.fillStyle = '#fff6e6';
    c.font = "900 42px Impact, 'Arial Black', sans-serif";
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(title, w / 2, 66);
    c.fillStyle = ink;
    c.font = "700 32px 'Barlow Condensed', system-ui, sans-serif";
    const lines = String(sub).split('\n');
    lines.forEach((ln, i) => c.fillText(ln, w / 2, 152 + i * 44));
  });
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#4a2e1f', roughness: 0.7 });
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 0.14), postMat);
  post.position.y = 0.92;
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 1.32, 0.08),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }),
  );
  board.position.y = 1.9;
  g.add(post, board);
  return g;
}

/** Add compact environmental storytelling props strictly outside the playable apron (|x| > 11.2 or |z| > 18.2). */
export function addStoryProps(arena, id) {
  if (!arena?.group || !id) return;
  if (id === 'bigtop') {
    const notice = makeSignBoard('EVICTION NOTICE', '19 FORGED PERMITS\nBY ORDER OF GIGGLES', '#ff2e63');
    notice.position.set(11.9, 0, -5);
    notice.rotation.y = -Math.PI * 0.42;
    const flyer = makeSignBoard('MISSING', '2 TOASTERS\nASK AT CONCESSIONS', '#7a3fd1', '#f3ecff');
    flyer.position.set(-11.9, 0, 5);
    flyer.rotation.y = Math.PI * 0.42;
    arena.group.add(notice, flyer);
    // Soft overhead volumetric tent spotlight cones
    const coneMat = new THREE.MeshBasicMaterial({ color: '#ffe4a8', transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    for (const [x, z] of [[-5.5, -6], [5.5, 6]]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 13, 20, 1, true), coneMat);
      cone.position.set(x, 6.5, z);
      arena.group.add(cone);
    }
  } else if (id === 'canyon') {
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.09, 10, 32),
      new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ff8c1a', emissiveIntensity: 0.65, roughness: 0.3 }),
    );
    hoop.position.set(12.4, 0.95, -8);
    hoop.rotation.set(0.2, 0.9, 0.35);
    const sign = makeSignBoard('CHECKPOINT 2', 'CIRCUS CONVOY\nONE MILE DROP', '#ff7a1a');
    sign.position.set(-12.1, 0, -4);
    sign.rotation.y = Math.PI * 0.45;
    arena.group.add(hoop, sign);
  } else if (id === 'pier') {
    const morty = makeSignBoard('MORTY LIVE', 'MIDNIGHT SET\n(IF HE REMEMBERS)', '#2ee6d6', '#11182b', '#fff6e6');
    morty.position.set(12.1, 0, -6);
    morty.rotation.y = -Math.PI * 0.44;
    arena.group.add(morty);
  } else if (id === 'moon') {
    const deed = makeSignBoard('DEED VAULT', 'CITY COURTS\nSETTLE IT HERE', '#ffd23f', '#151226', '#fff6e6');
    deed.position.set(12.1, 0, -7);
    deed.rotation.y = -Math.PI * 0.44;
    arena.group.add(deed);
  }
}
