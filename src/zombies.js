/** Zombies mode: "Sudden Death Overtime". Undead clowns, rounds, cash, buy stations, perks, power-ups, revives. Mixed into Game. */
import * as THREE from 'three';
import { GUNS } from './weapons.js';
import { ARENAS } from './arenas.js';
import { UI, $ } from './ui.js';
import { realize } from './real.js';
import { P, merge, S, C, B, T, K, Cap, clamp, damp, rnd, pick, canvasTex } from './util.js';
const V3 = THREE.Vector3;

const STATIONS = [
  { id: 'shotgun', gun: 2, name: 'Double Dribble', sub: 'Shotgun', price: 900, col: '#ffb04a' },
  { id: 'hp', perk: 'hp', name: 'Nacho Vest', sub: '+45 health', price: 1500, col: '#ff5a3c', max: 2 },
  { id: 'reload', perk: 'reload', name: 'Quick Pickle', sub: 'Faster reload', price: 1200, col: '#7be04a', max: 2 },
  { id: 'rail', gun: 3, name: 'Full Court Press', sub: 'Rail gun', price: 2200, col: '#c07bff' },
  { id: 'launcher', gun: 4, name: 'Just Desserts', sub: 'Pie launcher', price: 3000, col: '#ff8fc8' },
  { id: 'dmg', perk: 'dmg', name: 'Hot Sauce', sub: '+35% damage', price: 1800, col: '#ff2e2e', max: 3 },
  { id: 'trunk', name: 'Clown Car Trunk', sub: 'Could be anything', price: 950, col: '#2ee6d6', max: 99 },
  { id: 'goose', name: 'Rent A Goose', sub: 'Goose, 20 seconds', price: 2500, col: '#ffffff', max: 99 },
];
export const POWER = {
  insta: { name: 'ONE-SHOT PIE', sub: 'Everything dies to anything', col: '#ff2e63', t: 14 },
  double: { name: 'DOUBLE DOUGH', sub: 'Twice the cash', col: '#ffd23f', t: 18 },
  nuke: { name: 'THE BIG CONFETTI', sub: 'Goodbye, everyone', col: '#ff7a1a' },
  freeze: { name: 'BRAIN FREEZE', sub: 'They ate the slushie too fast', col: '#7dfcff', t: 7 },
};
const ROUND_LINES = ['They paid for the encore.', 'The mortuary called. They want them back.', 'Fresh out of the ground. Not that fresh.', 'Somebody buried a whole circus here.', 'The shoes make it easier to dig out.', 'Union rules do not cover this.'];

export const Zombies = {
  /** Called on every machine once the court is loaded. */
  zBegin() {
    this.z = { round: 0, left: 0, toSpawn: 0, wait: 3, cash: 500, insta: 0, double: 0, freeze: 0, pus: [], pid: 0, near: null }; this.downed = false; this.zMood(true); this.buildStations(); this.clock = 1e9; this.modT = 1e9;
    UI.banner('SUDDEN DEATH OVERTIME', 'The clowns got back up', 'red', 3); this.audio.playMusic('moon'); UI.say('Barb: Good news, we buried them. Bad news, we buried them here.');
  },
  zMood(on) {
    if (!on && !this.zOn) return; this.zOn = on; this.grade.uniforms.dead.value = on ? 1 : 0; this.r.toneMappingExposure = on ? 0.86 : 0.98; if (on) { this.zLight ||= new THREE.HemisphereLight('#c9ffd0', '#40604a', 0.35); this.scene.add(this.zLight); } else if (this.zLight) this.scene.remove(this.zLight); if (on) { this.scene.fog = new THREE.FogExp2('#1b2620', 0.026); }
    if (!on) { for (const s of this.stations || []) { this.scene.remove(s.m); s.tex.dispose(); } this.stations = []; for (const p of this.z?.pus || []) this.scene.remove(p.m); if (this.z) this.z.pus = []; }
  },
  buildStations() {
    for (const s of this.stations || []) this.scene.remove(s.m); this.stations = []; const L = [...STATIONS], sp = this.arena.spawns;
    this.stG ||= merge([P(B(0.7, 1.05, 2.0), '#3a2418', { p: [0, 0.525, 0], m: 3 }), P(B(0.86, 0.09, 2.2), '#6b4a2c', { p: [0, 1.09, 0], m: 3 }), ...[-1, 1].map((z) => P(C(0.045, 0.045, 1.6, 10), '#8a857c', { p: [0.15, 1.85, z * 0.95], m: 2 })), P(B(0.9, 0.1, 2.3), '#7c0f18', { p: [0.05, 2.72, 0] }), ...[-3, -2, -1, 0, 1, 2, 3].map((i) => P(K(0.17, 0.26, 4), i % 2 ? '#7c0f18' : '#c9bda4', { p: [-0.38, 2.56, i * 0.32], r: [Math.PI, 0, 0], s: [0.4, 1, 1] })), P(S(0.13, 14, 10), '#c9bda4', { p: [0, 1.24, 0.7], s: [1, 1.1, 1], m: 5 }), P(Cap(0.09, 0.2, 8), '#7a1a1f', { p: [0, 1.28, -0.7], m: 5 })]);
    this.stM ||= realize(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
    for (const side of [-1, 1]) {
      const used = sp.filter((s) => Math.sign(s.x) === side && Math.abs(s.x) > 8).map((s) => ({ z: s.z, d: 1.9 })), z4 = [];
      for (let k = 0; k < 4; k++) { let best = 0, bs = -1; for (let z = -11; z <= 11; z += 0.5) { let q = 9; for (const u of used) q = Math.min(q, Math.abs(z - u.z) / u.d); if (q > bs) { bs = q; best = z; } } used.push({ z: best, d: 3.4 }); z4.push(best); }
      for (const z of z4) {
        const d = L.shift(), m = new THREE.Group(), box = new THREE.Mesh(this.stG, this.stM); box.castShadow = true; m.add(box); const tex = canvasTex(512, 256, () => {}), sign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.05), new THREE.MeshBasicMaterial({ map: tex })); sign.position.set(-0.44, 1.98, 0); sign.rotation.y = -Math.PI / 2; m.add(sign);
        m.position.set(side * 10.95, 0, z); m.rotation.y = side < 0 ? Math.PI : 0; this.scene.add(m); const st = { d, m, tex, pos: new V3(side * 10.2, 0, z) }; this.stations.push(st); this.drawStation(st);
      }
    }
  },
  stOwned(d) { return d.gun ? this.owned[d.gun] : (this.up[d.perk] || 0) >= d.max; },
  stPrice(d) { return d.perk ? Math.round(d.price * (1 + 0.6 * (this.up[d.perk] || 0)) / 50) * 50 : d.price; },
  drawStation(s) {
    const c = s.tex.image.getContext('2d'), own = this.stOwned(s.d); c.fillStyle = '#120d10'; c.fillRect(0, 0, 512, 256); c.strokeStyle = s.d.col; c.lineWidth = 10; c.strokeRect(12, 12, 488, 232); c.textAlign = 'center'; c.fillStyle = s.d.col; let f = 58; do { c.font = `400 ${f}px 'Bowlby One',Impact,sans-serif`; f -= 2; } while (c.measureText(s.d.name).width > 450); c.fillText(s.d.name, 256, 92);
    c.fillStyle = '#e9e0d2'; c.font = "600 40px 'Barlow Condensed',sans-serif"; c.fillText(s.d.sub, 256, 146); c.fillStyle = own ? '#7be04a' : '#ffd23f'; c.font = "800 58px 'Barlow Condensed',sans-serif"; c.fillText(own ? 'YOURS' : '$' + this.stPrice(s.d), 256, 214); s.tex.needsUpdate = true;
  },
  zCash(n, why) { if (!this.z) return; n = Math.round(n * (this.z.double > 0 ? 2 : 1)); this.z.cash += n; if (why) UI.add(`+$${n} ${why}`, 'g'); },
  zBuy(s) {
    const z = this.z, d = s.d, pr = this.stPrice(d); if (this.stOwned(d)) return this.audio.sfx('denied'); if (z.cash < pr) { UI.add(`NEED $${pr}`, 'r'); return this.audio.sfx('denied'); } z.cash -= pr; this.audio.sfx('buy'); this.track('perk', { id: d.id });
    if (d.gun) { this.owned[d.gun] = true; this.ammo[d.gun] = GUNS[d.gun].mag; this.selectGun(d.gun); UI.banner(d.name.toUpperCase(), 'Yours now', 'teal', 1.6); }
    else if (d.perk) { this.up[d.perk] = (this.up[d.perk] || 0) + 1; if (d.perk === 'hp') { this.player.max += 45; this.player.hp = this.player.max; } if (d.perk === 'dmg') this.up.dmg += 0.75; UI.banner(d.name.toUpperCase(), d.sub, 'teal', 1.6); }
    else if (d.id === 'goose') { this.runStreak('goose'); }
    else {
      const free = GUNS.map((_, i) => i).filter((i) => !this.owned[i]), r = Math.random(); this.audio.sfx('honk');
      if (free.length && r < 0.4) { const i = pick(free); this.owned[i] = true; this.ammo[i] = GUNS[i].mag; this.selectGun(i); UI.banner(GUNS[i].name, 'It was under a tiny spare tyre', 'teal', 2); }
      else if (r < 0.6) { this.runStreak('rain'); UI.banner('BASKETBALLS', 'All of them, at once', 'teal', 2); } else if (r < 0.75) { this.runStreak('zamboni'); UI.banner('A ZAMBONI', 'How did that fit in there', 'teal', 2); } else if (r < 0.88) { z.cash += 2000; UI.banner('A WALLET', '$2000. Do not ask whose.', 'teal', 2); } else { this.rain('duck'); UI.banner('DUCKS', 'Just ducks', '', 2); }
    }
    for (const q of this.stations) this.drawStation(q);
  },
  /** Host only: rounds and spawning. */
  zDirector(dt) {
    const z = this.z, n = this.np(); if (z.wait > 0) { z.wait -= dt; if (z.wait <= 0) this.zRound(z.round + 1); return; }
    z.left = z.toSpawn + this.clowns.length;
    if (z.left <= 0) { this.track('round', { n: z.round }); this.sendAll({ t: 'zend', n: z.round }); this.zCash(100 + z.round * 25, 'ROUND SURVIVED'); this.audio.sfx('crowd'); z.wait = 7; UI.banner(`ROUND ${z.round} SURVIVED`, 'Go shopping', 'teal', 2.4); return; }
    this.spawnT -= dt; const cap = Math.min(this.quality === 'low' ? 12 : 18, 7 + z.round + n * 2); if (this.spawnT > 0 || z.toSpawn <= 0 || this.clowns.length >= cap) return; this.spawnT = Math.max(0.3, 1.9 - z.round * 0.13) / Math.sqrt(n); z.toSpawn--;
    const R = z.round, W = { walker: 8, runner: R > 2 ? Math.min(9, (R - 2) * 1.5) : 0, crawler: R > 1 ? 2 : 0, stilts: R > 3 ? 1 : 0, bloater: R > 4 ? 0.7 + R * 0.05 : 0 }; let r = rnd(Object.values(W).reduce((a, b) => a + b, 0)), type = 'walker'; for (const k in W) { r -= W[k]; if (r <= 0) { type = k; break; } }
    if (R % 5 === 0 && !z.bossed) { z.bossed = true; type = 'boss'; this.audio.sfx('laugh', { rate: 0.5 }); this.audio.sfx('thunder'); this.tell('GIGGLES, TWICE DEAD', 'He brought his own coffin', 'red', 3); }
    const T = pick([this.player, ...this.net.mates.values()]).pos; let s = pick(this.arena.spawns); for (let i = 0; i < 5 && Math.hypot(s.x - T.x, s.z - T.z) < 6; i++) s = pick(this.arena.spawns); const inner = Math.random() < 0.3 && type !== 'boss';
    const c = this.spawn(type, inner ? new V3(rnd(-7, 7), 0, rnd(-13, 13)) : new V3(s.x + rnd(-0.8, 0.8), 0, s.z + rnd(-0.8, 0.8))); if (type === 'boss') { this.boss = c; }
  },
  zRound(n) {
    const z = this.z; z.round = n; z.bossed = false; z.toSpawn = Math.round((5 + n * 3) * (1 + (this.np() - 1) * 0.55)); this.spawnT = 1; this.sendAll({ t: 'zround', n }); this.zRoundFx(n);
  },
  zRoundFx(n) { const z = this.z; z.round = n; UI.banner('ROUND ' + n, pick(ROUND_LINES), 'red', 2.8); this.audio.sfx(n % 5 === 0 ? 'thunder' : 'laugh', { rate: 0.6 }); if (this.player.hp <= 0 && this.net.on) this.zUp(1); },
  /** Runs on every machine: stations, power-ups, timers. */
  zLocal(dt) {
    const z = this.z, p = this.player.pos; for (const k of ['insta', 'double', 'freeze']) if (z[k] > 0) { z[k] -= dt; if (z[k] <= 0) UI.add(POWER[k].name + ' OVER'); }
    z.near = null; let m = 2.5; for (const s of this.stations) { const d = Math.hypot(s.pos.x - p.x, s.pos.z - p.z); if (d < m) { m = d; z.near = s; } }
    for (let i = z.pus.length - 1; i >= 0; i--) { const u = z.pus[i]; u.t -= dt; u.m.rotation.y += dt * 2.4; u.m.position.y = 1 + Math.sin(this.t * 3 + u.i) * 0.14; u.m.visible = u.t > 4 || Math.sin(this.t * 16) > -0.3; if (u.t <= 0) { this.scene.remove(u.m); z.pus.splice(i, 1); } else if (!u.asked && this.player.hp > 0 && Math.hypot(u.m.position.x - p.x, u.m.position.z - p.z) < 1.3) { u.asked = true; if (this.isClient()) this.net.send({ t: 'puget', i: u.i }); else this.zTake(u.i); } }
  },
  zDrop(k, x, z, i) {
    this.puG ||= new THREE.SphereGeometry(0.34, 24, 18); const c = POWER[k].col, m = new THREE.Group(), tex = canvasTex(128, 128, (g) => { g.fillStyle = c; g.fillRect(0, 0, 128, 128); g.fillStyle = '#140a12'; g.font = "400 74px 'Bowlby One',Impact"; g.textAlign = 'center'; g.fillText({ insta: '1', double: 'x2', nuke: '!', freeze: '*' }[k], 64, k === 'freeze' ? 108 : 92); });
    tex.repeat.set(3, 1.4); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; m.add(new THREE.Mesh(this.puG, new THREE.MeshStandardMaterial({ map: tex, emissive: '#fff', emissiveMap: tex, emissiveIntensity: 0.9, roughness: 0.25 }))); const h = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.02, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2) })); h.rotation.x = 1.2; m.add(h); m.position.set(x, 1, z); this.scene.add(m); this.z.pus.push({ i, k, m, t: 16 }); this.sfxAt('unlock', m.position, 0.6);
  },
  zTake(i) { const u = this.z.pus.find((x) => x.i === i); if (!u) return; this.sendAll({ t: 'puon', i, k: u.k }); this.zPower(i, u.k); },
  zPower(i, k) {
    const z = this.z, at = z.pus.findIndex((x) => x.i === i); if (at >= 0) { this.scene.remove(z.pus[at].m); z.pus.splice(at, 1); } const w = POWER[k]; UI.banner(w.name, w.sub, 'teal', 2); this.audio.sfx('streak'); if (w.t) z[k] = w.t;
    if (k === 'nuke') { this.fx.explosion(new V3(0, 1, 0), 12, '#ff7a1a'); this.shake(1); this.audio.sfx('explosion'); this.zCash(400, 'BIG CONFETTI'); if (!this.isClient()) for (const c of [...this.clowns]) this.damage(c, c.type === 'boss' ? c.max * 0.2 : 1e5, { label: 'CONFETTI', by: -1 }); }
  },
  /** Baskets bless the court: a shockwave from the rim that hurts and stuns the dead. */
  zBless(pts) { this.fx.ring(new V3(0, 0.1, -13.2), 6 + pts * 4, '#ffd23f', 1); for (const c of [...this.clowns]) { const d = Math.hypot(c.pos.x, c.pos.z + 13.2); if (d < 6 + pts * 4) { c.stun = Math.max(c.stun, 1 + pts * 0.5); this.damage(c, 60 * pts, { quiet: true, by: -1 }); } } },
  zKilled(c) { // host: maybe drop something
    if (c.type === 'bloater') { const p = c.pos.clone(); this.fx.burst(p.setY(1), 60, { colors: [new THREE.Color('#7fae2a'), new THREE.Color('#4a6b12')], speed: 6, up: 3, life: 1.6 }); setTimeout(() => this.state === 'play' && this.boom(p, 3.4, 160, 34), 120); }
    if (c.type === 'boss') { this.boss = null; UI.boss(null); this.track('boss', { undead: true }); }
    if (!this.isClient() && (Math.random() < 0.055 || c.type === 'boss') && this.z.pus.length < 3) { const k = pick(Object.keys(POWER)), i = ++this.z.pid, x = clamp(c.pos.x, -9, 9), z = clamp(c.pos.z, -15, 15); this.sendAll({ t: 'pu', i, k, x, z }); this.zDrop(k, x, z, i); }
  },
  /** Online only: lie on the floor until a friend helps or the round ends. */
  zDown(dt) {
    const p = this.player; p.eye = damp(p.eye, 0.4, 5, dt); if (this.downT > 0) { this.downT -= dt; let help = null; for (const m of this.net.mates.values()) if (m.hp > 0 && Math.hypot(m.pos.x - p.pos.x, m.pos.z - p.pos.z) < 2.2) help = m; this.revT = help ? this.revT + dt : Math.max(0, this.revT - dt); UI.prompt(help ? `${help.name} is patching you up  ${Math.round(clamp(this.revT / 2.6) * 100)}%` : `Down! A teammate has ${Math.ceil(this.downT)}s to stand next to you`); if (this.revT > 2.6) { this.net.on && this.net.relay({ t: 'saved', to: help.id, n: this.net.name() }); this.zUp(0.6); } if (this.downT <= 0) UI.banner('OUT COLD', 'You are back next round', 'red', 3); }
    else UI.prompt('Out cold. You are back next round');
  },
  zUp(f) { const p = this.player; p.hp = p.max * f; this.downed = false; this.revT = 0; this.downT = 0; this.hurtT = 0; UI.prompt(''); this.fx.ring(p.pos, 5, '#2ee6d6'); UI.banner('BACK UP', '', 'teal', 1.4); this.audio.sfx('streak'); },
  zAllDown() { if (this.player.hp > 0) return false; for (const m of this.net.mates.values()) if (m.hp > 0) return false; return true; },
};
