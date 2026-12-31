/** Ball handling: a real dribble, crossovers, spins and step-backs that break ankles, steals, pump fakes, and named dunks with a rim hang. */
import * as THREE from 'three';
import { UI } from './ui.js';
import { clamp, lerp, pick, rnd } from './util.js';
const V3 = THREE.Vector3, FALL = ['ANKLES GONE', 'HE NEEDS A MINUTE', 'SHOES EMPTY', 'SAT HIM DOWN'];
const STYLE = { hammer: ['TOMAHAWK JAM', 2], windmill: ['WINDMILL', 3], spin: ['THREE SIXTY', 3], far: ['FROM THE FREE THROW LINE', 3], sky: ['CAME DOWN WITH SNOW ON IT', 4], oop: ['OFF THE GLASS ALLEY-OOP', 4] };

export const Hoops = {
  // ---------- dribbling ----------
  dribbling() { const p = this.player; return this.holding && p.ground && !this.dunk && this.charge < 0 && !(this.hang > 0); },
  /** Where the ball sits while you have it. Bounces off the floor and swaps hands on a crossover. */
  heldBall(dt) {
    const p = this.player, b = this.ball, D = (this.dr ||= { side: 1, x: 1, ph: 0, h: 1 }); const on = this.dribbling(); D.x = lerp(D.x, D.side, 1 - Math.exp(-(p.move > 0 ? 15 : 9) * dt)); D.on = lerp(D.on || 0, on ? 1 : 0, 1 - Math.exp(-16 * dt));
    const k = this.charge >= 0 ? clamp(this.charge) : 0, up = this.cam.localToWorld(new V3(0, -0.31 + k * 0.28 + (this.dunk ? 0.3 : 0), -0.6)); if (this.dunk) this.dunkBall(up);
    if (on) { const was = D.ph; D.ph += dt * (p.move > 0 ? 3.4 : 1.75 + p.moving * 0.8); if (Math.floor(was) !== Math.floor(D.ph)) { this.audio.sfx('bounce', { gain: 0.32, rate: rnd(0.95, 1.08) }); } const f = D.ph % 1, y = 0.13 + (p.move > 0 ? 0.55 : 0.98) * Math.abs(2 * f - 1) ** 0.62; D.h = y; const s = Math.sin(p.yaw), c = Math.cos(p.yaw), fw = 0.95, sd = D.x * 0.36; const g = new V3(p.pos.x - s * fw + c * sd, p.pos.y + y, p.pos.z - c * fw - s * sd); b.pos.copy(up).lerp(g, D.on); b.mesh.rotation.x -= dt * 9; } else { D.ph = 0; b.pos.copy(up); b.mesh.quaternion.copy(this.cam.quaternion); }
  },
  /** One button, three moves: sideways is a crossover, back is a step-back, forward (or standing) is a spin. */
  ballMove(mx, my) {
    const p = this.player; if (p.moveCd > 0) return; const s = Math.sin(p.yaw), c = Math.cos(p.yaw), D = (this.dr ||= { side: 1, x: 1, ph: 0, h: 1 }); let kind, dx, dz, v;
    if (my < -0.3 && Math.abs(mx) < 0.8) { kind = 'STEP BACK'; dx = s; dz = c; v = 11; } else if (Math.abs(mx) > 0.3) { kind = 'CROSSOVER'; const d = Math.sign(mx); dx = c * d * 0.9 - s * 0.5; dz = -s * d * 0.9 - c * 0.5; v = 12.5; } else { kind = 'SPIN MOVE'; dx = -s; dz = -c; v = 11; }
    D.side *= -1; D.ph = 0.4; p.move = 0.3; p.moveCd = 0.42; p.evade = 0.42; p.vel.x = dx * v; p.vel.z = dz * v; p.roll = (kind === 'SPIN MOVE' ? 1 : 0.5) * -D.side; this.audio.sfx('squeak', { rate: 1.5, gain: 0.5 }); this.audio.sfx('swish', { rate: 1.4, gain: 0.35 }); this.track('move', { kind });
    let n = 0; for (const q of [...this.clowns]) { const ax = q.pos.x - p.pos.x, az = q.pos.z - p.pos.z, d = Math.hypot(ax, az); if (d > 3.6 || q.type === 'boss' || q.stun > 0.6 || q.pos.y > 1.5 || (d > 1.6 && (-s * ax - c * az) / d < 0.1)) continue; n++; q.wall = 0; this.damage(q, 34, { at: p.pos.clone(), label: 'ANKLE BREAKER' }); if (!q.dead) { q.stun = 2; q.kick.set(-dx * 3, 0, -dz * 3); } this.fx.ring(q.pos, 1.6, '#2ee6d6', 0.35); }
    if (n) { p.hot = 5; this.shake(0.15); this.audio.sfx('boing'); UI.add(`${kind}: ${pick(FALL)}`, 't'); this.earn(8 * n, 'ANKLE BREAKER'); this.addStyle?.('ANKLE', 75 * n, 'ANKLE BREAKER'); if (!this.net.on && !this.save.calm) this.hs = Math.max(this.hs || 0, 0.026); if (this.perks?.has('ankle_reload')) { this.refillAllAmmo?.(); if (this.slowmo) this.slowmo(1.5); UI.add('ANKLE RELOAD + SLOW-MO', 't'); } else if (this.slowmo && this.rampT() < 9) this.slowmo(0.22); this.track('ankle', { n }); } else UI.add(kind, 'g');
  },
  tickMoves(dt) { const p = this.player; p.move = (p.move || 0) - dt; p.moveCd = (p.moveCd || 0) - dt; p.evade = (p.evade || 0) - dt; p.hot = (p.hot || 0) - dt; p.roll = (p.roll || 0) * Math.exp(-7 * dt); this.shoveCd = Math.max(0, (this.shoveCd || 0) - dt); },
  /** Rip the ball from a clown who is running with it. */
  stealable() { const c = this.ball.carrier; return c && !this.isClient() && !this.holding && Math.hypot(c.pos.x - this.player.pos.x, c.pos.z - this.player.pos.z) < 3 ? c : null; },
  steal(c) { const b = this.ball; b.carrier = null; b.state = 'free'; b.free = 1; b.noPick = 0; c.stun = 1.4; this.pickup(); UI.add('PICKED HIS POCKET', 't'); this.audio.sfx('honk', { rate: 1.4 }); this.earn(10, 'STEAL'); this.track('steal'); },
  /** A quick tap is a fake, not an air ball. Nearby clowns jump at it. */
  pumpFake() { this.charge = -1; UI.add('PUMP FAKE', 'g'); this.audio.sfx('squeak', { rate: 1.3, gain: 0.4 }); const p = this.player; for (const c of this.clowns) if (c.type !== 'boss' && c.type !== 'floaty' && !this.isClient() && Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z) < 4.5 && c.pos.y < 0.1) { c.yv = 6; c.stun = Math.max(c.stun, 0.9); } },

  // ---------- dunks ----------
  hoopDist() { const p = this.player.pos; return Math.hypot(p.x, p.z + 13.2); },
  dunkRange() { return this.pw.boots > 0 || this.up.jump ? 9.5 : 7.5; },
  /** The dunk button works from the floor or the air. What you were doing picks the dunk. */
  goDunk() {
    const p = this.player, d = this.hoopDist(); if (!this.holding || this.dunk) return false;
    if (d > this.dunkRange()) {
      // Off-hand dribble shove when out of dunk range and clowns are right in front of you
      if ((this.shoveCd || 0) <= 0) {
        const fw = this.aimDir(); fw.y = 0; fw.normalize();
        const heavy = !!this.perks?.has('heavy_shove');
        let hit = 0;
        for (const c of [...this.clowns]) {
          const dx = c.pos.x - p.pos.x, dz = c.pos.z - p.pos.z, l = Math.hypot(dx, dz) || 1;
          if (l > 3.8 || c.pos.y > 2.2) continue;
          if ((dx * fw.x + dz * fw.z) / l < 0.25) continue;
          hit++;
          const push = heavy ? 22 : 12;
          c.wall = 0;
          c.kick.x += (dx / l) * push;
          c.kick.z += (dz / l) * push;
          if (c.type !== 'boss') c.yv = Math.max(c.yv || 0, heavy ? 8.5 : 5.5);
          if (!c.dead) c.stun = Math.max(c.stun || 0, 1.2);
          this.damage(c, heavy ? 75 : 45, { at: c.pos.clone().setY(1.2), label: 'STIFF ARM' });
        }
        if (hit) {
          this.shoveCd = 0.65;
          this.audio.sfx('shove');
          this.shake(0.24);
          this.fx.ring(p.pos.clone().addScaledVector(fw, 1.2), heavy ? 4.2 : 2.8, '#2ee6d6', 0.35);
          UI.add(heavy ? 'POWER SHOVE!' : 'STIFF ARM!', 't');
          this.addStyle?.('SHOVE', heavy ? 70 : 55, 'STIFF ARM');
          this.line?.('shove');
          return true;
        }
      }
      UI.add('GET CLOSER TO THE TEAL HOOP', 'r'); this.audio.sfx('denied'); return false;
    }
    if (this.perks?.has('gravity_dunk')) {
      for (const c of this.clowns) {
        if (c.type === 'boss') continue;
        const dx = -c.pos.x, dz = -13.2 - c.pos.z, l = Math.hypot(dx, dz) || 1;
        if (l < 9.5 && l > 1.2) { c.kick.x += (dx / l) * 14; c.kick.z += (dz / l) * 14; c.yv = Math.max(c.yv || 0, 4.2); }
      }
    }
    const [mx] = this.input.move(), st = p.pos.y > 2.6 ? 'sky' : d > 5.6 ? 'far' : p.roll && Math.abs(p.roll) > 0.12 || this.input.down('slide') ? 'spin' : Math.abs(mx) > 0.4 || this.input.down('alt') ? 'windmill' : pick(['hammer', 'windmill', 'hammer']); this.tv.begin(this); this.dunk = { t: 0, from: p.pos.clone(), yaw: p.yaw, st, y0: Math.atan2(p.pos.x, p.pos.z + 13.2) }; p.slam = false; p.ground = false; this.charge = -1; this.shotOk = this.arc?.onShot?.(this); UI.prompt(''); UI.meter(false); this.audio.sfx('jump'); this.audio.sfx('swish', { rate: 0.7 }); this.slowmo(0.55); return true;
  },
  /** Toss a high soft alley-oop lob toward the teal rim if facing it in range; otherwise fall back to bean(). */
  alleyOopLob() {
    const p = this.player, b = this.ball;
    const d = this.hoopDist();
    const a = this.aimHoop();
    if (!a || a.h.who !== 'you' || d > 11.5 || p.pitch < -0.15) return this.bean();
    this.releaseBall();
    b.state = 'lob';
    b.lobT = 2.2;
    b.noPick = 0.25;
    const tgt = new V3(0, 3.65, -12.35);
    const G = 9.8 * this.gk * (this.mod === 'lowgrav' ? 0.45 : 1);
    const T = clamp(0.75 + d * 0.04, 0.85, 1.35);
    b.vel.set((tgt.x - b.pos.x) / T, (tgt.y - b.pos.y) / T + 0.5 * G * T, (tgt.z - b.pos.z) / T);
    this.audio.sfx('oop');
    this.fx.ring(new V3(0, 0.08, -12.2), 2.4, '#2ee6d6', 0.45);
    UI.add('ALLEY-OOP! JUMP + F!', 't');
    return true;
  },
  /** Catch an airborne lob or loose ball near the teal rim and slam it home! */
  tryAlleyOopCatch() {
    if (this.holding || this.dunk) return false;
    const p = this.player, b = this.ball;
    const catchable = b.state === 'lob' || (b.state === 'free' && b.pos.y > 1.35 && Math.hypot(b.pos.x, b.pos.z + 13.2) < 6.5);
    if (!catchable) return false;
    const dist = Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z);
    if (dist > 4.8 && p.ground) return false;
    if (this.hoopDist() > this.dunkRange() + 1.5) return false;
    this.pickup(true);
    p.ground = false;
    p.vel.y = Math.max(p.vel.y, 4.5);
    this.tv.begin(this);
    this.dunk = { t: 0, from: p.pos.clone(), yaw: p.yaw, st: 'oop', y0: Math.atan2(p.pos.x, p.pos.z + 13.2) };
    p.slam = false;
    this.charge = -1;
    this.shotOk = this.arc?.onShot?.(this);
    UI.prompt('');
    UI.meter(false);
    this.audio.sfx('oop', { rate: 1.25 });
    this.audio.sfx('jump');
    this.slowmo(0.65);
    return true;
  },
  dunkBall(at) { const D = this.dunk, k = clamp(D.t); if (D.st === 'windmill') { const a = -k * 6.283, r = 0.5 * Math.sin(k * Math.PI); at.copy(this.cam.localToWorld(new V3(Math.sin(a) * r * 1.4, 0.0 + Math.cos(a) * r, -0.75))); } else if (D.st === 'hammer' || D.st === 'far' || D.st === 'oop') at.copy(this.cam.localToWorld(new V3(0.12, k < 0.7 ? 0.1 + k * 0.55 : 0.48 - (k - 0.7) * 1.6, -0.62))); else if (D.st === 'sky') at.copy(this.cam.localToWorld(new V3(Math.sin(k * 9) * 0.3, 0.12, -0.65))); },
  /** Extra spin on the camera for the 360. Skipped when the player asked for less shake. */
  dunkYaw(k) { return this.dunk.st === 'spin' && !this.save.calm ? (1 - (k * k * (3 - 2 * k))) * -6.283 : 0; },
  dunkDone(post) {
    const D = this.dunk || {}, isOop = D.st === 'oop', [n, pts] = STYLE[D.st || 'hammer'], hot = this.player.hot > 0; if (!this.net.on && !this.save.calm) this.hs = Math.max(this.hs || 0, isOop ? 0.065 : 0.048); this.scored(pts + (hot ? 1 : 0), isOop ? 'ALLEY-OOP!' : post ? 'POSTERIZED' : 'SLAM DUNK', (isOop ? 65 : 30) + post * 12 + (pts - 2) * 10); UI.banner(n, `${post ? `${post} clown${post > 1 ? 's' : ''} on the poster. ` : ''}${hot ? 'Ankles included. ' : ''}+${(pts + (hot ? 1 : 0)) * (this.pw.big > 0 ? 2 : 1)}`, isOop ? 'teal' : '', 1.85); this.player.hot = 0; this.hang = 1.4; this.tv.finish(this.t,n); this.rimShow(0,isOop||pts>2||post>0); this.spectacle?.launchFireworks?.(isOop ? 2 : 1); this.spectacle?.swishBurst?.(new V3(0, 3.05, -13.2), isOop ? '#2ee6d6' : '#ffd23f'); this.addStyle?.(isOop ? 'OOP' : post ? 'POSTER' : 'DUNK', isOop ? 190 : post ? 155 : 110, isOop ? 'ALLEY-OOP!' : post ? 'POSTERIZED' : 'SLAM DUNK'); this.banter?.(isOop ? 'alleyOop' : post ? 'poster' : 'dunk');
    if(pts>2||post>0)UI.add('BACKBOARD GONE. BILLED TO YOU.', 'g');
    this.track('dunk', { style: D.st });
  },
  /** Keep holding the button to hang on the rim and kick your feet at them. */
  hangOn(dt) { const p = this.player; this.hang -= dt; const I = this.input; if (!(I.down('fire') || I.down('dunk') || I.down('reload')) || this.hang <= 0) { this.hang = 0; return false; } p.vel.set(0, 0, 0); p.pos.y = 1.8 + Math.sin(this.t * 7) * 0.05; p.roll = Math.sin(this.t * 5) * 0.12; p.evade = 0.2; if (!p.hung) { p.hung = true; UI.add('HANGING ON THE RIM', 't'); this.earn(5); } return true; },
};
