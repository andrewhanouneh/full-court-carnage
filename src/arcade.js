/** The difficulty ramp, jumping toys, power-ups, side bets, extra gore and every solo mode that is not a match or zombies. Mixed into Game. */
import * as THREE from 'three';
import { GUNS } from './weapons.js';
import { TYPES, poseClown, stump, gib } from './clowns.js';
import { HOOPS } from './ball.js';
import { UI, $ } from './ui.js';
import { realize } from './real.js';
import { P, merge, C, T, S, clamp, damp, rnd, pick, canvasTex } from './util.js';
import { getEdition, isModeAllowed } from './edition.js';
import { SCHOOL_COACH } from './story.js';
const V3 = THREE.Vector3, BLOOD = ['#7d0508', '#a3090d', '#5c0306', '#b8141a'].map((x) => new THREE.Color(x)), CUSTARD = ['#ffd84a', '#ffe88a', '#f2b92a'].map((x) => new THREE.Color(x));

export const POWER = {
  insta: { g: '1', name: 'ONE-SHOT PIE', sub: 'Everything dies to anything', col: '#ff2e63', t: 14 },
  double: { g: 'x2', name: 'DOUBLE DOUGH', sub: 'Twice the money', col: '#ffd23f', t: 18 },
  nuke: { g: '!', name: 'THE BIG CONFETTI', sub: 'Goodbye, everyone', col: '#ff7a1a' },
  freeze: { g: '*', name: 'BRAIN FREEZE', sub: 'They ate the slushie too fast', col: '#7dfcff', t: 7 },
  shield: { g: 'O', name: 'BUBBLE WRAP', sub: 'The next 4 hits just pop', col: '#9ad0ff' },
  speed: { g: '>>', name: 'TRIPLE ESPRESSO', sub: 'You can hear colours', col: '#c98a4a', t: 13 },
  boots: { g: '^', name: 'MOON BOOTS', sub: 'Jump higher. Jump again. Again.', col: '#c9b6ff', t: 16 },
  green: { g: '%', name: 'CANNOT MISS', sub: 'Every shot goes in', col: '#3ee06a', t: 15 },
  ammo: { g: '&', name: 'BOTTOMLESS CLIP', sub: 'No reloading. Fires faster.', col: '#ff9d2e', t: 13 },
  heal: { g: '+', name: 'QUESTIONABLE HOT DOG', sub: 'Full health. No refunds.', col: '#ff5a5a' },
  party: { g: '~', name: 'DISCO BALL', sub: 'They have to dance. It is the law.', col: '#ff7ae0', t: 6 },
  big: { g: '2P', name: 'THE BIG BUCKET', sub: 'Baskets count double', col: '#2ee6d6', t: 20, solo: true },
  ducks: { g: 'Q', name: 'DUCK STRIKE', sub: 'Incoming', col: '#ffe14a' },
};
const MOODS = ['sleepy', 'awake', 'cranky', 'furious', 'unhinged'];
const INTRO = { grunt: 'Mallet Clown. Slow swing. Shoot him, or land on his head.', wheelie: 'Unicycle Clown. Fast and wobbly. Jump over him.', juggler: 'Bomb Juggler. Shoot the bombs out of the air.', stilts: 'Stilt Clown. Blocks shots. Slide through his legs.', mime: 'Mime. That invisible wall is real. Get behind it.', floaty: 'Balloon Clown. Pop the balloons.', brute: 'Strongclown. Keep moving. Dunk near him.', barrel: 'Barrel Clown. Step aside, then shoot him from behind. Or land on him.', coat: 'One Normal Adult. Do not count the legs.' };
const BETS = [
  ['Pop 3 clowns', 3, 18, (n) => n === 'kill'], ['Land 2 headshots', 2, 18, (n, d) => n === 'kill' && d.head], ['Land on a clown\'s head', 1, 22, (n, d) => n === 'stomp'], ['Score a basket', 1, 24, (n) => n === 'make'], ['Throw down a dunk', 1, 28, (n, d) => n === 'make' && d.dunk],
  ['Pop a clown while you are in the air', 1, 20, (n, d) => n === 'kill' && d.air], ['Belly flop a clown', 1, 24, (n, d) => n === 'slam' && d.hits], ['Break a clown\'s ankles with a crossover', 1, 26, (n) => n === 'ankle'], ['Use a trampoline', 1, 16, (n) => n === 'pad'], ['Grab a power-up', 1, 20, (n) => n === 'power'],
];
const L = (g, a) => (g.input.touch ? { jump: 'JUMP', fire: 'SHOOT', use: 'BALL', slide: 'SLAM' }[a] : g.input.label(a));

// ---------- modes ----------
const move = (g, v) => { const a = rnd(6.28); return new V3(Math.cos(a) * v, 0, Math.sin(a) * v); };
export const ARC = {
  school: { name: 'Clown School', desc: 'New here? Learn everything in two minutes. Nobody hits you.', arena: 'bigtop', labels: ['STEP', 'OF'], lives: 99, quiet: true, clock: () => 'SCHOOL', begin(g) { g.lesson = 0; g.lessonN = 0; g.god = true; },
    steps: [
      [(g) => (g.input.touch ? 'Drag the left side to walk. Drag the right side to look.' : g.input.pad ? 'Left stick walks. Right stick looks.' : 'Walk with W A S D. Look with the mouse.'), (g, n, d) => n === 'tick' && Math.hypot(g.player.vel.x, g.player.vel.z) > 3 && (g.lessonN += d.dt) > 1.2],
      [(g) => `Press ${L(g, 'jump')} to jump`, (g, n) => n === 'jump'],
      [(g) => `Press ${L(g, 'jump')} again in the air. That is a double jump.`, (g, n, d) => n === 'jump' && d.n >= 2],
      [() => 'Walk onto a glowing trampoline', (g, n) => n === 'pad'],
      [(g) => `Aim at the clown and press ${L(g, 'fire')}. Heads hurt more.`, (g, n) => n === 'kill', 1],
      [() => 'Jump and land on a clown\'s head', (g, n) => n === 'stomp', 1],
      [(g) => `Double jump, then press ${L(g, 'slide')} in the air to belly flop`, (g, n) => n === 'slam', 0, (g) => g.input.touch],
      [(g) => `Walk over the ball to pick it up`, (g, n) => n === 'tick' && g.holding, 0, null, 1],
      [(g) => `Face the hoop. Hold ${L(g, 'fire')}, let go in the green.`, (g, n) => n === 'make', 0, null, 1],
      [(g) => `Now dunk. Run at the hoop with the ball and press ${g.input.touch ? 'LOAD' : g.input.pad ? g.input.label('reload') : 'F'}`, (g, n, d) => n === 'make' && d.dunk, 0, null, 1],
      [(g) => `Sidestep and press ${L(g, 'slide')} next to the clown to cross him over`, (g, n) => n === 'ankle', 1, null, 1],
      [() => 'Grab the floating power-up', (g, n) => n === 'power', 0, null, 2],
    ],
    step(g, dt) {
      const s = this.steps[g.lesson]; if (!s) { if ((g.endIn -= dt) <= 0) g.gameOver(true); return; } if (s[3]?.(g)) return this.next(g); g.goal(`Lesson ${g.lesson + 1} of ${this.steps.length}: ${s[0](g)}${g.input.touch ? '' : `   (${g.input.label('whistle')} skips)`}`);
      if (s[2] && !g.clowns.length) { const c = g.spawn('grunt', new V3(rnd(-3, 3), 0, -2)); c.dummy = true; } if (g.input.hit('whistle')) return this.next(g); if (s[2] && s[4] !== 1) { if (g.holding) g.dropBall(); g.ball.noPick = 1; } if (s[4] === 1 && g.ball.state === 'free' && !g.holding && g.ball.free > 3) g.ballBack(); if (s[4] === 2 && !g.pus.length) g.zDrop('double', clamp(g.player.pos.x + 3, -8, 8), clamp(g.player.pos.z - 3, -12, 12), ++g.puId); this.on(g, 'tick', { dt });
    },
    on(g, n, d) { const s = this.steps[g.lesson]; if (s && s[1](g, n, d)) this.next(g); },
    next(g) { const done = g.lesson; g.lesson++; g.lessonN = 0; g.audio.sfx('unlock'); UI.add('NICE', 't'); const coach = SCHOOL_COACH[done]; if (coach) { UI.say(coach); g.audio.sfx('pa_bubbe', { gain: 0.4 }); } if (g.lesson >= this.steps.length) { g.save.schooled = true; if (!g.save.schoolPaid) { g.save.schoolPaid = true; g.earn(100, 'DIPLOMA'); } g.goal(''); UI.banner('GRADUATED', 'Top of a class of one', 'teal', 3); g.endIn = 1.8; } },
    hud: (g) => [Math.min(g.lesson + 1, 12), 12], value: (g) => g.lesson, title: () => 'You graduated', line: () => 'The diploma is a balloon animal. Go play a match.' },
  hotspot: { name: 'Hot Spots', desc: '90 seconds. Shoot from the glowing circle. Each one in a row pays more.', arena: 'canyon', time: 90, labels: ['YOU', 'BEST'], lives: 99,
    begin(g) { g.combo = 0; g.spot = g.prop(new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 5, 40, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }))); this.move(g); },
    move(g) { const L = [[0, -8.6], [4.5, -9], [-4.5, -9], [6, -12.5], [-6, -12.5], [0, -5.8], [6.5, -6.5], [-6.5, -6.5], [0, -2], [8, -10], [-8, -10]], [x, z] = pick(L.filter(([x, z]) => Math.hypot(x - g.spot.position.x, z - g.spot.position.z) > 3)); g.spot.position.set(x, 2.5, z); g.sfxAt('unlock', g.spot.position, 0.5); },
    step(g, dt) { g.spot.material.opacity = 0.2 + Math.sin(g.t * 5) * 0.07; if (g.ball.state === 'free' && !g.holding && g.ball.free > 0.7) g.ballBack(); g.goal(g.combo ? `${g.combo} in a row. Next one pays x${Math.min(5, g.combo + 1)}` : 'Shoot from the glowing circle'); g.arcSpawn(dt, 1 + g.rampT(), { grunt: 1 }); },
    onShot: (g) => Math.hypot(g.player.pos.x - g.spot.position.x, g.player.pos.z - g.spot.position.z) < 1.6,
    points(g, pts) { if (!g.shotOk) return pts; g.combo++; const n = pts * Math.min(5, g.combo); UI.add(`HOT SPOT x${Math.min(5, g.combo)}`, 't'); this.move(g); return n; }, on(g, n) { if (n === 'miss') g.combo = 0; }, value: (g) => g.score[0], unit: 'points' },
  gun: { name: 'Hand-Me-Downs', desc: 'Every few kills swaps your gun. Race through all five, then finish with a basket.', time: 0, labels: ['GUN', 'TO GO'], lives: 4, low: true, need: [3, 4, 5, 4, 3],
    begin(g) { g.gl = 0; g.gk2 = this.need[0]; this.give(g); }, give(g) { g.owned = GUNS.map((_, i) => i === Math.min(g.gl, 4)); g.selectGun(Math.min(g.gl, 4), true); g.ammo = GUNS.map((q) => q.mag); },
    step(g, dt) { if (g.won) { if ((g.endIn -= dt) <= 0) { g.el = g.winT; g.gameOver(true); } return; } g.goal(g.gl > 4 ? 'Last one: score any basket' : `${GUNS[g.gl].name}: ${g.gk2} to go`); g.arcSpawn(dt, 4 + g.gl * 1.3); if (g.gl > 4 && g.ball.state === 'free' && g.ball.free > 3 && !g.holding) g.ballBack(); },
    on(g, n) { if (n === 'kill' && g.gl < 5 && --g.gk2 <= 0) { g.gl++; g.audio.sfx('streak'); if (g.gl < 5) { g.gk2 = this.need[g.gl]; this.give(g); UI.banner(GUNS[g.gl].name, `Gun ${g.gl + 1} of 5`, 'teal', 1.6); } else { g.gk2 = 1; UI.banner('PUT IT IN THE HOOP', 'Any basket wins', '', 2); g.ballBack(); } } if (n === 'make' && g.gl > 4) { if (!g.won) { g.won = true; g.winT = g.el; g.endIn = 0.9; } } },
    hud: (g) => [Math.min(6, g.gl + 1), g.gk2], value: (g) => (g.won ? Math.round(g.el * 10) / 10 : 0), unit: 'seconds', title: (g, v, b) => (g.won ? (b ? 'New best time' : 'All six done') : 'So close'), line: (g) => (g.won ? `${Math.round(g.el * 10) / 10} seconds. The guns would like to go home now.` : `You reached gun ${Math.min(6, g.gl + 1)} of 6.`) },
  boss: { name: 'Boss Rush', desc: 'Giggles. Then Giggles again, but bigger. How many can you put down?', labels: ['BEATEN', 'BEST'], lives: 2, guns: [0, 1, 2],
    begin(g) { g.beaten = 0; g.nextB = 3; }, step(g, dt) { if (g.boss) return g.goal('Baskets and dunks hurt him most'); g.goal(`Boss ${g.beaten + 1} in ${Math.max(1, Math.ceil(g.nextB))}`); if ((g.nextB -= dt) <= 0) { g.spawnBoss(); const b = g.boss, k = 0.4 + g.beaten * 0.3; b.hp = b.max = 2600 * k; b.speed *= 0.75 + g.beaten * 0.08; b.c.scale *= 0.8 + Math.min(0.6, g.beaten * 0.1); } },
    on(g, n) { if (n === 'boss') { g.beaten++; g.nextB = 7; if (g.player.hp > 0) g.player.hp = g.player.max; for (let i = 0; i < 2; i++) g.randomDrop(); if (g.beaten === 1) g.owned[3] = true; if (g.beaten === 2) g.owned[4] = true; } }, hud: (g) => [g.beaten, g.arcBest()], value: (g) => g.beaten, unit: 'bosses' },
  custard: { name: 'The Floor Is Custard', desc: 'Stay on the platforms. They sink if you stand still. Jump for your life.', arena: 'pier', labels: ['SECONDS', 'BEST'], lives: 0,
    begin(g) {
      const m = g.prop(new THREE.Mesh(new THREE.PlaneGeometry(26, 40, 40, 60), new THREE.MeshStandardMaterial({ color: '#ffcf3a', roughness: 0.25, emissive: '#7a4a00', emissiveIntensity: 0.5 }))); m.rotation.x = -Math.PI / 2; m.position.y = 0.12; m.receiveShadow = true; g.custard = m;
      const G = merge([P(C(1.55, 1.35, 0.35, 32), '#f4ead6', { p: [0, -0.175, 0] }), P(T(1.5, 0.11, 10, 40), '#ff2e63', { p: [0, -0.03, 0], r: [Math.PI / 2, 0, 0] }), P(C(0.16, 0.16, 5, 12), '#8d93a6', { p: [0, -2.7, 0], m: 2 })]), M = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
      g.plats = []; [-12, -7.6, -3.2, 1.2, 5.6, 10].forEach((z, r) => (r % 2 ? [-3.4, 3.4] : [-7, 0, 7]).forEach((x) => { const q = g.prop(new THREE.Mesh(G, M)); q.castShadow = q.receiveShadow = true; const h = 1 + ((x * 7 + z * 3 + 90) % 5) * 0.18; q.position.set(x, h, z); g.plats.push({ x, z, h, y: h, m: q, on: 0, down: 0 }); })); const p = g.plats.find((q) => q.x === 3.4 && q.z === 5.6) || g.plats[0]; g.player.pos.set(p.x, p.h + 0.3, p.z); g.owned = [true, true, true, false, false];
    },
    step(g, dt) {
      const a = g.custard.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 1.1 + g.t * 1.6) * 0.07 + Math.cos(a.getY(i) * 0.9 + g.t * 1.2) * 0.07); a.needsUpdate = true; const p = g.player, hold = clamp(3.4 - g.el * 0.022, 1.1, 3.4);
      for (const q of g.plats) { const on = p.ground && Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < 1.8 && Math.abs(p.pos.y - q.y) < 0.4; if (q.down > 0) q.down -= dt; q.on = on ? q.on + dt : Math.max(0, q.on - dt * 1.5); if (q.on > hold) { q.on = 0; q.down = 3.2; g.sfxAt('boing', q.m.position, 0.6, 0.5); } const y = q.down > 0.8 ? -0.8 : q.h, o = q.y; q.y = damp(q.y, y, q.down > 0.8 ? 2.2 : 4, dt); if (on) p.pos.y += q.y - o; q.m.position.set(q.x + (on && q.on > hold * 0.55 ? Math.sin(g.t * 60) * 0.03 : 0), q.y, q.z); }
      g.goal(g.el < 9 ? 'Keep jumping. Platforms sink under you.' : ''); g.arcSpawn(dt, g.el < 8 ? 0 : Math.min(6, 1 + g.el / 22), { floaty: 1 });
    },
    floor(g, x, z, y) { let f = 0; for (const q of g.plats) if (Math.hypot(x - q.x, z - q.z) < 1.72 && y > q.y - 0.45 && q.y > f) f = q.y; return f; },
    land(g, p) { if (p.pos.y > 0.4) return; p.vel.y = 13.5; p.ground = false; p.jumps = 1; g.hurt(24 / g.diff.dmg / g.ramp('dmg'), p.pos.clone().setZ(p.pos.z + 1), 'CUSTARD'); g.fx.burst(p.pos.clone().setY(0.3), 50, { colors: CUSTARD, speed: 5, up: 6, life: 1.4 }); g.audio.sfx('pie'); UI.add('IT IS WARM', 'r'); },
    hud: (g) => [Math.floor(g.el), g.arcBest()], value: (g) => Math.floor(g.el), unit: 'seconds' },
  glass: { name: 'Glass Jaw', desc: 'One hit kills them. One hit kills you. No second chances.', labels: ['POPPED', 'BEST'], lives: 0, glass: true, step(g, dt) { g.goal(g.el < 6 ? 'One hit. Do not get touched.' : ''); g.arcSpawn(dt, 3 + g.el / 14); }, hud: (g) => [g.stats.kills, g.arcBest()], value: (g) => g.stats.kills, unit: 'clowns' },
  bounce: { name: 'Bounce House', desc: '90 seconds, trampolines everywhere. Dunks and mid-air pops score big.', arena: 'moon', time: 90, labels: ['YOU', 'BEST'], lives: 99, pads: [[-3.5, -8.5], [3.5, -8.5], [-7.5, -4], [7.5, -4], [0, -3.5], [-4, 1], [4, 1], [-8, 6], [8, 6], [0, 6.5]],
    step(g, dt) { g.goal(g.el < 14 ? 'Mid-air pops +2. Head bonks +3. Dunks +6.' : ''); if (g.ball.state === 'free' && !g.holding && g.ball.free > 1.2) g.ballBack(); g.arcSpawn(dt, 5 + g.rampT()); }, points: (g, pts, n) => (/DUNK|POSTER/.test(n) ? 6 : pts), on(g, n, d) { if (n === 'kill' && d.air) { g.score[0] += 2; UI.add('+2 AIR MAIL', 't'); } if (n === 'stomp') { g.score[0] += 3; UI.add('+3 HEAD BONK', 't'); } }, value: (g) => g.score[0], unit: 'points' },
};

export const Arcade = {
  // ---------- difficulty: starts gentle, never stops climbing ----------
  /** 0 is the first seconds of a game. A match gains 1 per quarter; other modes gain 1 every 35 seconds. Dying eases it off a little. */
  rampT() { const m = this.mode, t = m === 'zombies' ? ((this.z?.round || 1) - 1) * 0.5 : m === 'match' ? this.quarter + clamp(1 - this.clock / 90) : m === 'versus' ? 1 + clamp(1 - this.clock / 180) : (this.el || 0) / 35; const lag = m === 'match' && this.score[1] - this.score[0] > 5 ? 0.6 : 0; return Math.max(0, t - (this.mercy || 0) - lag); },
  ramp(k) { const t = this.rampT(), late = Math.max(0, t - 4); return k === 'dmg' ? Math.min(2.4, 0.32 + Math.min(t, 4) * 0.23 + late * 0.12) : k === 'hp' ? Math.min(2.2, 0.6 + Math.min(t, 4) * 0.13 + late * 0.1) : k === 'speed' ? Math.min(1.4, 0.7 + Math.min(t, 4) * 0.095 + late * 0.03) : Math.min(1.7, 0.42 + Math.min(t, 4) * 0.2 + late * 0.06); },
  mood() { return MOODS[clamp(Math.floor(this.rampT()), 0, 4)]; },
  /** Early on only one or two clowns may swing at once. */
  maySwing() { let n = 0; for (const c of this.clowns) if (c.atk > 0 && c.type !== 'boss') n++; return n < 1 + Math.floor(this.rampT() * 1.3) * this.np(); },
  types() { const t = this.rampT(); return { grunt: 5, wheelie: t > 0.45 ? 1.5 + t * 0.7 : 0, juggler: t > 1 ? 1.8 : 0, stilts: t > 1.3 ? 1.3 : 0, floaty: t > 1.7 ? 1.6 : 0, mime: t > 2 ? 1.3 : 0, coat: t > 1.5 ? 1.2 : 0, barrel: t > 2.2 ? 1.3 : 0, brute: t > 2.5 ? 0.6 + (t - 2.5) * 0.3 : 0 }; },
  pickType(W) { let r = rnd(Object.values(W).reduce((a, b) => a + b, 0)); for (const k in W) { r -= W[k]; if (r <= 0) return k; } return 'grunt'; },
  arcSpawn(dt, cap, W) { this.spawnT -= dt; if (this.spawnT > 0 || this.clowns.length >= Math.min(14, Math.floor(cap))) return; this.spawnT = rnd(0.6, 1.4) / this.ramp('count'); const p = this.player.pos; let s = pick(this.arena.spawns); for (let i = 0; i < 6 && Math.hypot(s.x - p.x, s.z - p.z) < 7; i++) s = pick(this.arena.spawns); this.spawn(this.pickType(W || this.types()), new V3(s.x + rnd(-0.7, 0.7), 0, s.z + rnd(-0.7, 0.7))); },
  introduce(type) { if (!INTRO[type] || this.mode !== 'match' || (this.save.met ||= {})[type]) return; this.save.met[type] = 1; this.tipT = 5; this.tipX = 'New: ' + INTRO[type]; },
  goal(t) { if (this._goal !== t) { this._goal = t; $('goal').textContent = t; } },

  // ---------- floor, jumping, trampolines ----------
  floorAt(x, z, y) { if(this.mad)return this.mad.floor(x,z,y); return this.arc?.floor ? this.arc.floor(this, x, z, y) : 0; },
  buildPads() {
    this.padG ||= merge([P(T(0.95, 0.12, 12, 48), '#ff2e63', { p: [0, 0.2, 0], r: [Math.PI / 2, 0, 0] }), ...[0, 1, 2, 3, 4, 5].map((i) => P(C(0.05, 0.07, 0.2, 10), '#8d93a6', { p: [Math.cos(i * 1.047) * 0.95, 0.1, Math.sin(i * 1.047) * 0.95], m: 2 }))]); this.padM ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 });
    this.padT ||= canvasTex(256, 256, (c) => { c.fillStyle = '#10333a'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#2ee6d6'; c.lineWidth = 15; for (const y of [70, 125, 180]) { c.beginPath(); c.moveTo(68, y + 24); c.lineTo(128, y - 24); c.lineTo(188, y + 24); c.stroke(); } }); this.padD ||= new THREE.MeshBasicMaterial({ map: this.padT, color: new THREE.Color(1.5, 1.5, 1.5) });
    this.pads = []; if (this.arc?.floor) return; for (const [x, z] of this.arc?.pads || [[-6.6, -8.6], [6.6, -8.6], [-6.6, 4], [6.6, 4]]) { const m = new THREE.Group(), d = new THREE.Mesh(this.padC ||= new THREE.CircleGeometry(0.88, 40), this.padD), r = new THREE.Mesh(this.padG, this.padM); d.rotation.x = -Math.PI / 2; d.position.y = 0.21; r.castShadow = true; m.add(d, r); m.position.set(x, 0, z); m.rotation.y = z < 0 ? 0 : Math.PI; this.prop(m); this.pads.push({ x, z, d, k: 0, cd: 0 }); }
  },
  updatePads(dt) {
    const p = this.player; for (const q of this.pads || []) { q.cd -= dt; q.k = damp(q.k, 0, 7, dt); q.d.position.y = 0.21 - Math.sin(q.k * 9) * q.k * 0.2; if (q.cd <= 0 && p.hp > 0 && !this.dunk && p.pos.y < 0.5 && p.vel.y <= 0 && Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < 0.95) { q.cd = 0.4; q.k = 1; p.vel.y = 12.6; p.ground = false; p.jumps = 1; p.slam = false; p.slide = 0; if (this.perks?.has('trampoline_pro')) { this.ammo[this.gun] = GUNS[this.gun].mag; this.rl = 0; p.hot = Math.max(p.hot || 0, 5); UI.add('SPRING LOADED', 't'); } this.audio.sfx('boing'); this.fx.ring(new V3(q.x, 0.3, q.z), 2.4, '#2ee6d6', 0.4); this.track('pad'); } }
  },
  jump() { const p = this.player, moon = this.pw.boots > 0, max = moon ? 5 : this.up.jump ? 3 : 2; if (p.ground || (p.air < 0.12 && !p.jumps)) p.jumps = 1; else if (p.jumps < max) p.jumps = Math.max(1, p.jumps) + 1; else return false; p.vel.y = moon ? 10.4 : 8.3; p.ground = false; p.air = 1; p.slide = 0; p.slam = false; this.audio.sfx(p.jumps > 1 ? 'boing' : 'jump', p.jumps > 1 ? { rate: 1 + p.jumps * 0.1, gain: 0.6 } : {}); if (p.jumps > 1) this.fx.ring(p.pos, 1.7, '#2ee6d6', 0.3); this.track('jump', { n: p.jumps }); return true; },
  /** Falling onto a clown's head bounces you off it. */
  stomp() {
    const p = this.player; if (p.vel.y > -1.5 || p.ground) return; for (const c of this.clowns) { if (c.rise > 0) continue; const h = c.d.h * (this.mod === 'tiny' ? 0.55 : 1), y = p.pos.y - c.pos.y; if (y < h * 0.55 || y > h + 0.35 || Math.hypot(p.pos.x - c.pos.x, p.pos.z - c.pos.z) > c.r + 0.5) continue; const flop = p.slam; p.vel.y = 9; p.jumps = 1; p.slam = false; c.stun = Math.max(c.stun, 1); this.audio.sfx('honk', { rate: 0.8 }); this.audio.sfx('boing'); this.shake(0.25); this.fx.ring(c.pos, 2.2, '#ffd23f', 0.35); UI.add('HEAD BONK', 'g'); this.addStyle?.('STOMP', 75, 'HEAD BONK'); this.track('stomp'); this.damage(c, (c.type === 'boss' ? 130 : 110) * (flop ? 1.6 : 1), { at: p.pos.clone(), head: true, label: 'HEAD BONK' }); return; }
  },
  slamLand() { const p = this.player;
    if(this.mad){
      if(this.mad.host)this.mad.wild.explode(p.pos,3.5,115)
      else this.net.send({t:'bonus',op:'groundbreak',map:this.mad.map})
    }
     p.slam = false; p.dip = 0.3; let n = 0; this.fx.ring(p.pos, 5.5, '#ff7a1a', 0.5); this.shake(0.6); this.audio.sfx('dunk', { rate: 0.8 }); this.fx.burst(p.pos.clone().setY(0.2), 40, { speed: 6, up: 2, life: 0.8 }); for (const c of [...this.clowns]) { const d = Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z); if (d < 4.2 && c.pos.y < 1.5) { n++; c.yv = c.type === 'floaty' ? 0 : 5; c.stun = Math.max(c.stun, 1.1); this.damage(c, 95 * (1 - d / 8), { at: p.pos.clone(), label: 'BELLY FLOP' }); } } if (n) this.addStyle?.('SLAM', 65 * n, 'BELLY FLOP'); this.track('slam', { hits: n }); },

  // ---------- power-ups ----------
  puClear() { for (const u of this.pus || []) this.scene.remove(u.m); this.pus = []; this.pw = {}; this.shield = 0; this.puT = rnd(9, 13); this.puId ||= 0; $('pows').textContent = ''; this._pw = ''; },
  zDrop(k, x, z, i, y = 1) {
    this.puG ||= new THREE.SphereGeometry(0.36, 28, 20); this.puTex ||= {}; const w = POWER[k], tex = (this.puTex[k] ||= new THREE.MeshStandardMaterial({ map: canvasTex(256, 128, (g) => { g.fillStyle = w.col; g.fillRect(0, 0, 256, 128); g.fillStyle = '#140a12'; g.font = "400 62px 'Bowlby One',Impact"; g.textAlign = 'center'; for (const x of [0, 128, 256]) g.fillText(w.g, x, 86); }), emissive: '#fff', emissiveIntensity: 0.8, roughness: 0.25 })); tex.emissiveMap ||= tex.map;
    const m = new THREE.Group(); m.add(new THREE.Mesh(this.puG, tex)); const h = new THREE.Mesh(this.puH ||= new THREE.TorusGeometry(0.54, 0.022, 8, 44), new THREE.MeshBasicMaterial({ color: new THREE.Color(w.col).multiplyScalar(2) })), b = new THREE.Mesh(this.puB ||= new THREE.CylinderGeometry(0.05, 0.22, 7, 12, 1, true), new THREE.MeshBasicMaterial({ color: w.col, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending })); h.rotation.x = 1.2; b.position.y = 3; m.add(h, b); m.position.set(x, y, z); this.scene.add(m); this.pus.push({ i, k, m, y, t: 17 }); this.sfxAt('unlock', m.position, 0.6);
  },
  pool() { return Object.keys(POWER).filter((k) => !(this.net.on && POWER[k].solo) && !(this.mode === 'versus' && (k === 'nuke' || k === 'freeze' || k === 'party')) && !(this.arc?.floor && k === 'ducks') && !(this.arc?.glass && (k === 'insta' || k === 'heal')) && !(this.mode === 'zombies' && k === 'big')); },
  randomDrop(x, z) {
    if (this.isClient() || this.pus.length > 3) return; let y = 1; if (this.plats && this.arc?.floor) { const q = pick(this.plats.filter((q) => q.down <= 0)); if (!q) return; x = q.x; z = q.z; y = q.h + 1; } else { x = clamp(x ?? rnd(-8, 8), -8.6, 8.6); z = clamp(z ?? rnd(-10, 11), -11, 14); }
    const k = pick(this.pool().filter((k) => k !== this.lastPu)), i = ++this.puId; this.lastPu = k; this.sendAll({ t: 'pu', i, k, x, z }); this.zDrop(k, x, z, i, y);
  },
  updatePower(dt) {
    const p = this.player.pos; for (const k in this.pw) { this.pw[k] -= dt; if (this.pw[k] <= 0) { delete this.pw[k]; UI.add(POWER[k].name + ' OVER'); } } if (!this.arc?.quiet && (this.puT -= dt) <= 0) { this.puT = rnd(13, 19); if (this.mode !== 'zombies') this.randomDrop(); }
    for (let i = this.pus.length - 1; i >= 0; i--) { const u = this.pus[i]; u.t -= dt; u.m.children[0].rotation.y += dt * 2.4; u.m.children[1].rotation.z += dt * 3; u.m.position.y = u.y + Math.sin(this.t * 3 + u.i) * 0.14; u.m.visible = u.t > 4 || Math.sin(this.t * 16) > -0.3; if (u.t <= 0) { this.scene.remove(u.m); this.pus.splice(i, 1); } else if (!u.asked && this.player.hp > 0 && Math.hypot(u.m.position.x - p.x, u.m.position.z - p.z) < 1.4 && Math.abs(p.y + 1 - u.y) < 2.4) { u.asked = true; if (this.isClient()) this.net.send({ t: 'puget', i: u.i }); else this.zTake(u.i); } }
    if (this.pw.party > 0 && !this.isClient()) for (const c of this.clowns) if (c.type !== 'boss') c.stun = Math.max(c.stun, 0.2);
    const s = [...Object.keys(this.pw).map((k) => `${POWER[k].name} ${Math.ceil(this.pw[k])}`), ...(this.shield > 0 ? [`BUBBLE WRAP x${this.shield}`] : [])].join('|'); if (s !== this._pw) { this._pw = s; $('pows').replaceChildren(...(s ? s.split('|') : []).map((t) => { const e = document.createElement('div'), k = Object.values(POWER).find((w) => t.startsWith(w.name)); e.textContent = t; e.style.setProperty('--k', k?.col || '#fff'); return e; })); }
  },
  zTake(i, by = this.net.id) { const u = this.pus.find((x) => x.i === i); if (!u) return; this.sendAll({ t: 'puon', i, k: u.k, by }); this.zPower(i, u.k, by); },
  zPower(i, k, by = 0) {
    const at = this.pus.findIndex((x) => x.i === i); if (at >= 0) { const u = this.pus[at]; this.fx.burst(u.m.position, 40, { colors: [new THREE.Color(POWER[k].col), new THREE.Color('#fff')], speed: 5, up: 3, life: 1 }); this.scene.remove(u.m); this.pus.splice(at, 1); } if (this.mode === 'versus' && by !== this.net.id) return;
    const w = POWER[k]; UI.banner(w.name, w.sub, 'teal', 1.8); this.audio.sfx('streak'); if (w.t) this.pw[k] = w.t; if (by === this.net.id) this.track('power', { id: k }); if (k === 'shield') this.shield = 4; if (k === 'heal') this.player.hp = this.player.hp > 0 ? this.player.max : this.player.hp; if (k === 'ammo') { this.ammo = GUNS.map((g) => g.mag); this.rl = 0; } if (k === 'ducks') { this.rain('duck'); this.rain('duck'); }
    if (k === 'nuke') { this.fx.explosion(new V3(0, 1, 0), 12, '#ff7a1a'); this.shake(1); this.audio.sfx('explosion'); this.zCash(400, 'BIG CONFETTI'); if (!this.isClient()) for (const c of [...this.clowns]) this.damage(c, c.type === 'boss' ? c.max * 0.2 : 1e5, { label: 'CONFETTI', by: -1 }); }
  },

  // ---------- side bets and golden clowns ----------
  updateFun(dt) {
    if (this.tipT > 0) { this.tipT -= dt; this.goal(this.tipX); return; } if (this.arc) return; if (!this.bet) { this.betT = (this.betT ?? 16) - dt; this.goal(this.tips()); if (this.betT <= 0 && !this.boss && !(this.z && this.z.wait > 0)) { const [t, n, s, f] = pick(BETS.filter((b) => b[0] !== this.lastBet)); this.lastBet = t; this.bet = { t, n, left: s, f, have: 0 }; this.audio.sfx('click', { rate: 1.4 }); } }
    else { const b = this.bet; b.left -= dt; this.goal(`Side bet: ${b.t}${b.n > 1 ? ` (${b.have}/${b.n})` : ''}   ${Math.ceil(b.left)}s`); if (b.left <= 0) { this.bet = null; this.betT = rnd(12, 18); } }
    if (this.mode === 'match' && !this.net.on && !this.boss && (this.goldT = (this.goldT ?? 26) - dt) <= 0) { this.goldT = rnd(34, 48); const s = pick(this.arena.spawns), c = this.spawn('grunt', new V3(s.x, 0, s.z)); c.gold = 16; c.hawk = false; c.speed = 5; c.hp = c.max = 70; c.c.mat.color.set('#ffc832').multiplyScalar(2.2); this.tipT = 3; this.tipX = 'Golden clown! Pop him before he gets away.'; this.sfxAt('laugh', c.pos, 1, 1.4); }
  },
  tips() {
    if(['match','zombies','versus'].includes(this.mode) && !this.quarter && this.time<16){
      if(this.time<4) return this.input.pad||this.input.touch ? 'Swap to try eight new court weapons' : '8 Bazooka   /   9 Net crossbow   /   0 Backboard';
      if(this.time<8) return this.mode==='versus'?'Net a rival, then swing the board.':'Net a crowd. Swat it with the board.';
      if(this.input.pad||this.input.touch) return 'Cycle to the bus, crossover, referee, bomb and teammate. Score to refill.';
      if(this.time<12) return 'Z Bus   /   X Crossover   /   B Referee chicken';
      return 'N Shot clock   /   M Sixth man   /   Score to refill';
    }
    if ((this.save.games || 0) > 2 || this.mode !== 'match' || this.quarter) return ''; const a = this.time; return a < 5 ? 'Shoot clowns. Score baskets on the teal hoop.' : a < 10 ? `${L(this, 'jump')} twice to double jump. Land on their heads.` : a < 15 ? 'Glowing balls floating around are power-ups' : a < 21 && this.holding ? 'Close to the teal hoop? Press the dunk button.' : ''; },
  /** Everything worth reacting to goes through here as well as to career progress. */
  onEvent(n, d) { this.arc?.on?.(this, n, d); const b = this.bet; if (b && b.f(n, d) && ++b.have >= b.n) { this.bet = null; this.betT = rnd(12, 18); this.earn(45, 'BET WON'); UI.banner('BET WON', this.isClient() ? '+45 tokens' : '+45 tokens and a power-up', 'teal', 1.8); this.audio.sfx('unlock'); const f = this.player; this.randomDrop(f.pos.x - Math.sin(f.yaw) * 3.5, f.pos.z - Math.cos(f.yaw) * 3.5); } },
  ballBack() { const b = this.ball; if (b.state !== 'free' || this.holding || this.isClient()) return; b.state = 'return'; b.ret = b.by = null; b.life = 1.6; },

  // ---------- mode plumbing ----------
  prop(m) { this.scene.add(m); (this.props ||= []).push(m); return m; },
  dropProps() { for (const m of this.props || []) this.scene.remove(m); this.props = []; this.pads = []; this.plats = null; this.spot = null; },
  arcBest() { return this.save.arc?.[this.mode] || 0; },
  arcBegin() { const A = this.arc; this.god = false; this.el = 0; this.won = false; this.lives = A.lives; this.clock = A.time || 1e9; if (A.guns) this.owned = GUNS.map((_, i) => A.guns.includes(i)); A.begin?.(this); $('lblA').textContent = A.labels[0]; $('lblB').textContent = A.labels[1]; UI.banner(A.name.toUpperCase(), A.desc, 'teal', 3); },
  arcHud() { const A = this.arc, e = this.el || 0, c = Math.max(0, Math.ceil(A.time ? this.clock : e)); return { ab: A.hud ? A.hud(this) : [this.score[0], this.arcBest()], ck: A.clock ? A.clock() : `${(c / 60) | 0}:${String(c % 60).padStart(2, '0')}`, q: A.time ? 'Left' : A.quiet ? '' : 'Time' }; },
  arcOver() {
    const A = this.arc, v = A.value(this), old = this.arcBest(), best = A === ARC.gun ? v > 0 && (!old || v < old) : v > old; if (best && !this.wk) (this.save.arc ||= {})[this.mode] = v; this.god = false;
    return { v, best, title: A.title ? A.title(this, v, best) : best ? 'New best' : 'Not bad', line: A.line ? A.line(this, v) : `${A.name}: ${v} ${A.unit}${best ? '.' : `. Your best is ${old}.`}`, unit: A.unit };
  },
  openModes() {
    const demo = getEdition().isDemo;
    const best = (id) => { const v = this.save.arc?.[id]; return v ? `Best: ${v} ${ARC[id].unit}` : 'Not played yet'; }, L = [['match', 'Main Match', 'Four quarters, four courts, one boss. Starts easy. Does not stay easy.', this.save.best ? `Best: ${this.save.best} points` : 'Start here'], ['zombies', 'Zombies', 'They got back up. Survive as many rounds as you can.', this.save.zbest ? `Best: round ${this.save.zbest}` : 'Not played yet'], ...Object.keys(ARC).map((k) => [k, ARC[k].name, ARC[k].desc, k === 'school' ? (this.save.schooled ? 'Graduated' : '+100 tokens') : best(k)])]; L.unshift(L.splice(2, 1)[0]); L.unshift(this.wkCard());
    $('mdGrid').innerHTML = L.map(([k, n, d, b]) => { const locked = demo && !isModeAllowed(k); return `<button class="card${locked ? ' lock' : ''}" data-mode="${k}"${locked ? ' data-locked="1"' : ''}><b>${n}</b><span>${d}</span><em>${locked ? 'Full Edition' : b}</em></button>`; }).join(''); UI.show('modes');
  },

  // ---------- gore ----------
  goreN() { return { off: 0, blood: 1, full: 2, mega: 3 }[this.save.gore] || 0; },
  spurt(at, t, w = 1) { if (this.spurts.length < 14) this.spurts.push({ at, t, w }); },
  /** Badly hurt clowns lose a forearm and keep coming. */
  tearOff(c, d) { if (this.goreN() < 2 || c.type === 'boss' || c.torn || c.hp <= 0 || c.hp > c.max * 0.6 || d < 14 || Math.random() < 0.45) return; const n = pick(['foreL', 'foreR']), q = c.c.p[n]; if (!q?.mesh || q.torn) return; c.torn = q.torn = true; const s = new THREE.Mesh(stump(), c.c.mat), arm = c.c.p[n === 'foreL' ? 'armL' : 'armR']; this.fx.toss(q.mesh, new V3(rnd(-3, 3), rnd(3, 6), rnd(-3, 3)), 5, 0.2); s.position.set(0, -0.3, 0); arm.add(s); this.sfxAt('pie', c.pos, 0.5, 0.7); this.spurt(() => s.getWorldPosition(new V3()), 1.6, 0.5); UI.add('DISARMED', 'r'); },
  /** Headless clowns stay on their feet for a moment, which is worse. */
  headless(c, scatter) { const h = c.c.p.head; this.fx.toss(h.mesh, new V3(rnd(-2, 2), rnd(7, 10), rnd(-2, 2)), 6, 0.5); h.torn = true; const s = new THREE.Mesh(stump(), c.c.mat); s.position.set(0, 0.56, 0); s.scale.setScalar(1.3); c.c.p.torso.mesh.add(s); if (c.c.eyes) c.c.eyes.visible = false; this.spurt(() => s.getWorldPosition(new V3()), 1.25, 1.6); this.corpses.push({ c, t: rnd(0.9, 1.3), a: rnd(6.28), f: scatter }); },
  updateGore(dt) {
    for (let i = this.corpses.length - 1; i >= 0; i--) { const q = this.corpses[i], c = q.c; q.t -= dt; q.a += dt * rnd(-3, 3); poseClown(c.c, { t: this.time, speed: 1.6 }, dt); c.c.root.position.x += Math.sin(q.a) * dt * 0.9; c.c.root.position.z += Math.cos(q.a) * dt * 0.9; c.pos.x = c.c.root.position.x; c.pos.z = c.c.root.position.z; if (q.t <= 0) { q.f(); this.corpses.splice(i, 1); } }
    for (let i = this.spurts.length - 1; i >= 0; i--) { const s = this.spurts[i]; s.t -= dt; const at = s.at(); if (Math.random() < 0.75) this.fx.burst(at, Math.round(5 * s.w), { colors: BLOOD, speed: 1.1, up: 4.6 * s.w ** 0.4 * (0.7 + 0.3 * Math.sin(this.time * 22)), life: 1.1, size: 0.24, grav: 12, drag: 0.5 }); if (Math.random() < dt * 9) this.fx.splat(at.x + rnd(-0.9, 0.9), at.z + rnd(-0.9, 0.9), pick(BLOOD), rnd(0.4, 1) * s.w); if (s.t <= 0) this.spurts.splice(i, 1); }
  },
  clearGore() { for (const q of this.corpses || []) this.scene.remove(q.c.c.root); this.corpses = []; this.spurts = []; },
};
