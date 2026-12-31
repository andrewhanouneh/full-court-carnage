/** Glue shared by solo, zombies and online play. Mixed into Game. "Client" means someone else's machine is running the clowns. */
import * as THREE from 'three';
import { P, merge, S, rnd, pick, clamp, damp } from './util.js';
import { pieGeo } from './clowns.js';
import { MODS } from './lines.js';
import { HOOPS } from './ball.js';
import { UI, $ } from './ui.js';
import { carryAt } from './ballHandling.js';
import { clean } from './net.js';
const V3 = THREE.Vector3, arr = (v) => [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)], vec = (a) => new V3(+a?.[0] || 0, +a?.[1] || 0, +a?.[2] || 0);
const STUN = { 'DUNKED ON': 1.6, 'ANKLE BREAKER': 1.3, 'HEAD BONK': 1, 'BELLY FLOP': 1.1 };

export const Modes = {
  np() { return 1 + this.net.mates.size; },
  isClient() { return this.net.on && !this.net.host; },
  sendAll(m, not) { this.net.cast(m, not); },
  track(n, d = {}) { this.prog?.event(n, d); if (this.state === 'play') this.onEvent(n, d); },
  tell(a, b, c, d) { UI.banner(a, b, c, d); this.sendAll({ t: 'tell', a, b, c, d }); },
  // ---------- targets ----------
  target(c) { let b = this.player, m = this.player.hp > 0 ? Math.hypot(b.pos.x - c.pos.x, b.pos.z - c.pos.z) : 1e9; for (const p of this.net.mates.values()) if (p.hp > 0) { const d = Math.hypot(p.pos.x - c.pos.x, p.pos.z - c.pos.z); if (d < m) { m = d; b = p; } } return b; },
  hurtPlayer(pl, d, from, who, src) { if (pl.mate) this.net.to(pl, { t: 'hurt', d, f: arr(from), w: who }); else this.hurt(d, from, who, src); },
  hitMate(m, d, o) { this.mad?.tag(m.id); if (this.mode !== 'versus' || m.hp <= 0) return; UI.hit(o.head ? 'head' : ''); this.audio.sfx(o.head ? 'headshot' : 'hit', { gain: 0.7 }); this.net.relay({ t: 'pvp', to: m.id, from: this.net.id, d: d * 0.42 }); },
  /** On a client, damage is only a request to the host. */
  sendHit(c, d, o) {
    if (this.ghostFx || (o.by !== undefined && o.by !== this.net.id)) return; c.flash = this.save.gore === 'off' ? 1 : 0.25; if (this.save.gore !== 'off' && !o.quiet) this.bleed(c, o, d); if (!o.quiet) { UI.hit(o.head ? 'head' : ''); this.audio.sfx(o.head ? 'headshot' : 'hit', { gain: 0.7 }); }
    this.net.send({ t: 'dmg', i: c.id, d: Math.round(d * 10) / 10, h: o.head ? 1 : 0, l: o.label, g: o.gid, at: o.at?.y !== undefined ? arr(o.at) : undefined, s: STUN[o.label] });
  },
  // ---------- scoring ----------
  /** who: a Mate, or null for this machine's player. */
  addPts(who, pts, name) { this.mad?.bucket(who?.id??0,pts);
    if (this.isClient()) return this.net.send({ t: 'scored', pts, n: name }); if (this.mode === 'versus') { if (who) who.pts += pts; else this.pts += pts; } else this.score[0] += pts;
    if (this.net.on) { const n = who ? who.name : this.net.name(); if (who) UI.add(`${n}: ${name} +${pts}`, 't'); this.sendAll({ t: 'feed', x: `${n}: ${name} +${pts}`, c: 't' }, who); }
    if (this.mode === 'zombies') this.zBless(pts); for (const c of [...this.clowns]) if (c.type === 'boss' && !c.undead) { this.damage(c, 170 * pts, { quiet: true, by: who ? who.id : undefined }); c.stun = 1.2; UI.add(`${c.d.name} -${170 * pts}`, 't'); }
  },
  remoteScore(s, b, h) { const deep = s.d > 14, pts = deep ? 4 : s.pts || 2, name = deep ? 'FROM ANOTHER ZIP CODE' : pts === 3 ? 'THREE POINTER' : b.rimmed ? 'BUCKET' : 'NOTHING BUT NET'; this.net.to(s.by, { t: 'made', pts, n: name, k: (deep ? 70 : pts === 3 ? 34 : 20) + (s.perfect ? 10 : 0), p: s.perfect ? 1 : 0, d: deep ? 1 : 0 }); this.addPts(s.by, pts, name); },
  madeRemote(m) { this.stats.makes++; if (m.pts === 3) this.stats.threes++; this.mk = { perfect: !!m.p, deep: !!m.d }; this.scored(clamp(+m.pts || 2, 0, 4), clean(m.n, 30), clamp(+m.k || 20, 0, 80), true); this.line(m.d ? 'deep' : m.pts === 3 ? 'three' : 'make'); this.audio.sfx('crowd', { gain: 0.7 }); },
  table() { return [{ n: this.net.name(), pts: this.pts, k: this.stats.kills, me: true }, ...[...this.net.mates.values()].map((m) => ({ n: m.name, pts: m.pts, k: m.kills }))].sort((a, b) => b.pts - a.pts); },
  // ---------- ball ----------
  giveBall(m) { const b = this.ball; if (b.state === 'held' || b.carrier) return; b.state = 'held'; b.holder = m; b.ret = null; b.shot = null; b.bean = 0; b.ghost = false; m.hold = true; this.net.to(m, { t: 'ball' }); },
  ballClient(dt) {
    const b = this.ball, p = this.player; b.noPick -= dt; b.free += dt; b.halo.visible = b.state === 'free' && !this.holding; b.halo.position.set(b.pos.x, 0.03, b.pos.z); b.mesh.scale.setScalar(damp(b.mesh.scale.x, this.mod === 'beach' ? 3 : 1, 5, dt));
    if (this.holding) { const k = this.charge >= 0 ? clamp(this.charge) : 0; b.pos.copy(this.cam.localToWorld(new V3(0, -0.31 + k * 0.28 + (this.dunk ? 0.3 : 0), -0.6))); b.mesh.quaternion.copy(this.cam.quaternion); return; }
    if (b.state==='held') for(const m of this.net.mates.values()) if(m.hold && m.grip) { carryAt(m,b.pos,this.t);return; }
    if (b.localT > 0) { b.localT -= dt; b.step(dt, 9.8 * this.gk, { bounce() {}, rim() {}, score() {} }); return; }
    if (b.tp) { if (b.pos.distanceTo(b.tp) > 5) b.pos.copy(b.tp); else b.pos.lerp(b.tp, 1 - Math.exp(-18 * dt)); b.mesh.rotation.x += dt * 5; }
    if (b.state === 'free' && b.noPick <= 0 && p.hp > 0 && Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z) < 1.1 && b.pos.y < p.pos.y + 2.2) this.pickup();
  },
  /** After the local player lets go of the ball on a client, hand the flight to the host. */
  ballHandoff() {
    const b = this.ball, n = this.net; if (n.wasHold && !this.holding) { b.localT = 0.3; n.send({ t: 'rel', p: arr(b.pos), v: arr(b.vel), st: b.state, gh: b.ghost ? 1 : 0, bn: b.bean || 0, sh: b.shot ? { pts: b.shot.pts, d: b.shot.d, perfect: b.shot.perfect ? 1 : 0 } : null }); b.shot = null; if (b.state !== 'free') b.state = 'free'; } n.wasHold = this.holding;
  },
  // ---------- projectiles and streaks ----------
  mkShot(kind) { return new THREE.Mesh(kind === 'pie' ? pieGeo : (this.bombG ||= merge([P(S(0.16), '#17171f'), P(S(0.04), '#ff9d2e', { p: [0, 0.2, 0] })])), kind === 'pie' ? (this.pieMat ||= new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#552233' })) : (this.bombM ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, emissive: '#5a1200' }))); },
  enemyShot(m) { const k = m.k === 'bomb' ? 'bomb' : 'pie', q = this.mkShot(k); q.position.copy(vec(m.p)); q.scale.setScalar(clamp(+m.s || 1, 0.5, 2)); this.scene.add(q); this.shots.push({ m: q, v: vec(m.v), kind: k, life: 5, who: clean(m.w, 24), dmg: clamp(+m.d || 0, 0, 60), ghost: true }); },
  ghostShot(m) { const q = this.mkShot('pie'); q.position.copy(vec(m.p)); this.scene.add(q); this.shots.push({ m: q, v: vec(m.v), mine: true, ghost: true, life: 4, dmg: 0 }); },
  /** Streak rewards run on the host so everybody sees the same goose. */
  runStreak(id, by) { if (!['balls', 'zamboni', 'rain', 'goose'].includes(id)) return; if (this.isClient()) return this.net.send({ t: 'streak', s: id }); this.credit = by ? by.id : undefined; this.streakFx(id); this.credit = undefined; this.sendAll({ t: 'streak', s: id, n: by ? by.name : this.net.on ? this.net.name() : '' }); if (by) UI.add(`${by.name} CALLED IT IN`, 't'); },
  ghostStreak(id, n) { if (!['balls', 'zamboni', 'rain', 'goose'].includes(id)) return; this.ghostFx = true; this.streakFx(id); this.ghostFx = false; UI.add(`${n} CALLED IT IN`, 't'); },
  slamFx(pos, name) { this.fx.ring(pos, 9, '#ff2e63', 0.7); this.shake(0.8); this.audio.sfx('dunk', { rate: 0.6 }); const p = this.player, d = Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z); if (d < 7.5 && p.pos.y < 0.5) { this.hurt(24, pos, name); p.vel.y = 7; } },
  modFx(id) { const m = MODS.find((x) => x.id === id); if (!m) return; UI.banner(m.name, m.sub, 'teal', 2.6); this.audio.sfx('horn'); if (id === 'ducks') this.rain('duck'); },
  // ---------- screens ----------
  again() {
    if (this.mode === 'school') return this.newMatch('match');
    if(this.mad?.orbit?.hostLeft){
      const last=this.mad.orbit.mode;
      this.toMenu();this.browseSeries(last);return;
    }
    if (this.net.on) { this.net.playing = false; if(this.net.host)this.net.roster();else this.net.lobby(); UI.show('lobby'); } else this.newMatch(this.mode,null,this.tourConfig); },
  hubBack() { UI.show(this.state === 'over' ? 'over' : this.state === 'pause' ? 'pause' : 'menu'); this.prog?.menuChip?.(); },
  openLobby(code) { this.net.status(''); this.net.lobby(); UI.show('lobby'); if (code) { $('lbIn2').value = code; this.net.join(code); } },
  bindModes(on) {
    on('bZombies', () => this.newMatch('zombies')); on('bOnline', () => this.openLobby()); on('bCareer', () => this.prog?.open('Campaigns')); on('bCreate', () => this.net.create()); on('bJoin', () => this.net.join($('lbIn2').value)); on('bGo', () => this.net.start()); on('bLeave', () => { this.net.close(); this.net.status(''); this.net.lobby(); }); on('bLbBack', () => { this.net.close(); this.toMenu(); });
    on('lbCopy', async () => { const l = location.protocol.startsWith('http') && !window.Capacitor ? `${location.origin}${location.pathname}?room=${this.net.code}` : this.net.code; try { await navigator.clipboard.writeText(l); this.net.status('Copied. Send it to a friend.'); } catch { this.net.status(l); } });
    $('lbModes').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b && this.net.host){this.tourConfig=null;this.net.setMode(b.dataset.m);} }); $('lbIn2').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') $('bJoin').click(); });
    // a hidden tab stops animating; keep an online game alive with a worker clock
    try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' }))); w.onmessage = () => { if (document.hidden && this.net.on && !this.manual) { const n = performance.now(), dt = Math.min(0.05, (n - this.last) / 1000); this.last = n; if (dt > 0) this.step(dt); } }; } catch { /* workers blocked: hidden tabs pause */ }
    try {
      const search=new URLSearchParams(location.search), room=search.get('room'), squad=search.get('bench');
      if(room)setTimeout(()=>this.openLobby(clean(room,5)),50);
      else if(!search.has('series')&&['online','coop','zombies','versus'].includes(squad)){
        setTimeout(()=>{
          if(this.state!=='menu'||this.net.on)return;
          this.openLobby();
          if(squad!=='online')this.net.bench.practice(null,squad);
          $(squad==='online'?'bCreate':'botFill')?.focus({preventScroll:true});
        },50)
      }
    } catch { /* no location */ }
  },
};
export { rnd, pick, HOOPS };
