import {affectRival, courtFoes, ownsBot} from './rival.js';
import {modalPad} from './disasterPad.js';
import {isBooked} from './booked/program.js';
import {roomConfig} from './disasterData.js';
import {cinema} from './orbitFiles.js'
import {setup,begin,settings} from './festival.js';
import {Broadcast} from './broadcast.js';
import {floorContacts} from './contact.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GameAudio } from './audio.js';
import { ARENAS, buildArena } from './arenas.js';
import { EGGS } from './eggs.js';
import { Clown, TYPES, pieGeo, makeClown, poseClown, stump, gib } from './clowns.js';
import { Ball, HOOPS, RIM_Y, BR, makeHoop } from './ball.js';
import { useCourt } from './courtNet.js';
import { tickCourt, bank } from './court.js';
import { GUNS, ViewModel } from './weapons.js';
import { FX, PARTY } from './fx.js';
import { setLook, realize, realizeTree, surfaceDetail } from './real.js';
import { CourtBudget } from './courtBudget.js';
import { Input } from './input.js';
import { UI, $ } from './ui.js';
import { Zombies } from './zombies.js';
import { Tokens } from './tokens.js';
import { Hoops } from './hoops.js';
import { Arcade, ARC } from './arcade.js';
import { Weekly } from './weekly.js';
import { carryAt } from './ballHandling.js';
import { Net } from './net.js';
import { Modes } from './modes.js';
import { Progress } from './progress.js';
import { getEdition, isNoGore, isArenaAllowed, isEggAllowed, showUpgradeModal } from './edition.js';
import { pingPlay } from './billing/api.js';
import { STORY_SLIDES, QUARTER_STORIES, bubbeTalk, HOUSE_RULES, draftHouseRules, BOSS_PHASES, BANTER, portraitFor } from './story.js';
import { CourtJuice, addStoryProps } from './polish.js';
import { StyleMeter } from './style.js';
import { ArenaSpectacle } from './arenaFx.js';
import { computeGrade, makeHeadline, renderTabloidHtml, downloadTabloidCard } from './tabloid.js';
import { LINES, MODS, SHOP, DIFF, STREAKS } from './lines.js';
import { P, merge, S, C, B, K, T, Cap, clamp, lerp, damp, rnd, pick, angDiff, raySphere } from './util.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), KEY = 'fcc.v1';
const QLEN = 90, QN = ['1st', '2nd', '3rd', '4th', 'OT'];
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

const BLOOD = ['#a80a10', '#7c0409', '#c4121a'].map((c) => new THREE.Color(c));

const Grade = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, hurt: { value: 0 }, slow: { value: 0 }, fire: { value: 0 }, ab: { value: 0 }, real: { value: 1 }, dead: { value: 0 }, gold: { value: 0 }, rush: { value: 0 }, clutch: { value: 0 } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float time,hurt,slow,fire,ab,real,dead,gold,rush,clutch;varying vec2 v;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 d=v-.5;float r=dot(d,d);vec2 o=d*r*(.012+ab*.09);vec3 c=vec3(texture2D(tDiffuse,v+o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-o).b);if(rush>.01){vec3 q=c;for(int i=1;i<6;i++)q+=texture2D(tDiffuse,v-d*float(i)*.028*rush*smoothstep(.02,.3,r)).rgb;c=q/6.;}
  float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,mix(1.14,.98,real)-slow*.5);c=mix(c,c*mix(vec3(.86,.93,1.02),vec3(1.06,1.01,.94),smoothstep(0.,.55,l))*mix(.80,1.05,smoothstep(0.,.42,l)),real);c=mix(c,c*vec3(.75,.95,1.3),slow*.6);
  c*=1.-smoothstep(.18,.82,r)*(.38+hurt*.38+clutch*.28);c=mix(c,vec3(.75,.02,.05),hurt*smoothstep(.1,.55,r)*.75);
  float f=smoothstep(.12,.5,r)*(.6+.4*sin(time*11.+v.x*22.)*sin(time*7.+v.y*17.));c+=vec3(1.,.32,.03)*f*fire*.55;
  c+=vec3(.95,.28,.08)*clutch*smoothstep(.16,.55,r)*(.14+.08*sin(time*9.));
  c=mix(c,mix(vec3(l),c,.62)*vec3(.84,1.05,.80)*mix(.8,1.08,smoothstep(0.,.4,l)),dead);c*=1.-dead*smoothstep(.1,.5,r)*.55;c+=(h(v+fract(time))-.5)*mix(.02,.028,real);c=mix(c,c*vec3(1.16,1.,.62)+vec3(.10,.062,.0)*smoothstep(.05,.5,r)*(.7+.3*sin(time*5.)),gold);gl_FragColor=vec4(max(c,0.),1.);}`,
};

/** Things that fall from the sky. All dangerous, all stupid. */
const RAIN = {
  duck: () => merge([P(S(0.2, 14, 10), '#ffd60a', { p: [0, 0.16, 0], s: [0.9, 0.75, 1.25] }), P(S(0.13), '#ffd60a', { p: [0, 0.38, 0.13] }), P(K(0.05, 0.12, 8), '#ff7a1a', { p: [0, 0.36, 0.29], r: [Math.PI / 2, 0, 0], s: [1.4, 1, 0.6] }), P(S(0.022), '#111', { p: [0.07, 0.42, 0.22] }), P(S(0.022), '#111', { p: [-0.07, 0.42, 0.22] }), P(K(0.07, 0.14, 8), '#ffd60a', { p: [0, 0.24, -0.26], r: [-1, 0, 0] })]),
  hotdog: () => merge([P(Cap(0.11, 0.34), '#e0a458', { p: [0, 0.1, 0], r: [Math.PI / 2, 0, 0], s: [1.5, 1, 0.75] }), P(Cap(0.075, 0.44), '#c1392b', { p: [0, 0.18, 0], r: [Math.PI / 2, 0, 0] }), ...[-2, -1, 0, 1, 2].map((i) => P(S(0.03, 8, 6), '#ffd23f', { p: [i % 2 ? 0.03 : -0.03, 0.26, i * 0.09] }))]),
  popcorn: () => merge(Array.from({ length: 6 }, (_, i) => P(new THREE.IcosahedronGeometry(0.1, 1), i % 3 ? '#fff3cf' : '#ffd97a', { p: [Math.sin(i * 1.9) * 0.1, 0.1 + (i % 2) * 0.09, Math.cos(i * 1.9) * 0.1] }))),
  maraca: () => merge([P(S(0.17, 14, 10), '#ff2e63', { p: [0, 0.17, 0.16], s: [1, 1, 1.25] }), P(T(0.165, 0.025), '#ffd23f', { p: [0, 0.17, 0.16] }), P(C(0.03, 0.035, 0.4, 8), '#a86b32', { p: [0, 0.17, -0.2], r: [Math.PI / 2, 0, 0] })]),
  money: () => merge([P(B(0.42, 0.02, 0.2), '#3fae62', { p: [0, 0.02, 0], r: [0.1, 0, 0.08] }), P(C(0.06, 0.06, 0.03, 14), '#d8f5dd', { p: [0, 0.025, 0] })]),
  fish: () => merge([P(S(0.17, 14, 10), '#2ea8e6', { p: [0, 0.14, 0], s: [0.5, 0.85, 1.5] }), P(K(0.14, 0.2, 4), '#ff7a1a', { p: [0, 0.14, -0.3], r: [Math.PI / 2, 0, 0], s: [0.3, 1, 1] }), ...[-1, 1].map((x) => P(S(0.035), '#fff', { p: [x * 0.075, 0.18, 0.15] })), ...[-1, 1].map((x) => P(S(0.018), '#111', { p: [x * 0.1, 0.18, 0.165] }))]),
  grass: () => merge(Array.from({ length: 7 }, (_, i) => P(K(0.03, 0.34, 4), i % 2 ? '#3ecf5a' : '#1f9e3f', { p: [Math.sin(i * 0.9) * 0.08, 0.17, Math.cos(i * 0.9) * 0.08], r: [Math.cos(i) * 0.4, 0, Math.sin(i) * 0.4] }))),
  milk: () => merge([P(C(0.12, 0.13, 0.34, 14), '#f4f6ff', { p: [0, 0.17, 0] }), P(C(0.06, 0.12, 0.12, 14), '#f4f6ff', { p: [0, 0.4, 0] }), P(C(0.07, 0.07, 0.05, 14), '#ff2e63', { p: [0, 0.48, 0] })]),
};

class Game {
  constructor() {
    this.save = { life: 0, seen: [], best: 0, diff: 'starter', games: 0, sens: 1, vol: 0.8, music: 0.6, fov: 82, quality: 'auto', clips: !matchMedia('(pointer:coarse)').matches, invert: false, speech: true, look: 'real', gore: 'full', calm: matchMedia('(prefers-reduced-motion:reduce)').matches, ...load() };
    if (isNoGore()) this.save.gore = 'off';
    const coarse = matchMedia('(pointer:coarse)').matches;
    if (this.save.quality === 'auto') this.frameBudget = new CourtBudget();
    this.quality = this.save.quality === 'auto' ? (coarse || (navigator.hardwareConcurrency || 8) <= 4 ? 'med' : 'high') : this.save.quality;
    this.canvas = $('c');
    this.r = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'high-performance' });
    setLook(this.save.look !== 'cartoon', this.quality);
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.05; this.r.shadowMap.enabled = this.quality !== 'low'; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); const pm = new THREE.PMREMGenerator(this.r); this.scene.environment = this.roomEnv = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.26;
    this.cam = new THREE.PerspectiveCamera(this.save.fov, 1, 0.03, 900); this.cam.rotation.order = 'YXZ'; this.scene.add(this.cam);
    const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: this.quality === 'high' ? 4 : this.quality === 'med' ? 2 : 0 });
    this.comp = new EffectComposer(this.r, rt); this.rp = new RenderPass(this.scene, this.cam); this.bloom = new UnrealBloomPass(new THREE.Vector2(8, 8), 0.42, 0.5, 1.0); this.grade = new ShaderPass(Grade);
    this.comp.addPass(this.rp); this.comp.addPass(this.bloom); this.comp.addPass(this.grade); this.comp.addPass(new OutputPass());
    this.pr = Math.min(devicePixelRatio || 1, this.quality === 'high' ? 1.75 : this.quality === 'med' ? 1.25 : 0.8); this.prMax = this.pr;
    this.audio = new GameAudio(); this.input = new Input(this.canvas); this.vm = new ViewModel(this.cam); this.fx = new FX(this.scene, this.quality); this.juice = new CourtJuice(this); this.spectacle = new ArenaSpectacle(this); this.style = new StyleMeter(); this.contacts=floorContacts(this.scene);this.tv=new Broadcast();
    this.perks = new Set(); this.shopDraft = null; this.perkPicked = false; this.prevGun = 0; this.wheelOn = false; this.wheelSlow = false; this.wheelHover = -1; this.wx = 0; this.wy = 0; this.clutch = false; this.clutchAnnounced = false; this.buzzerHold = false; this.buzzerDone = false; this.buzzerT = 0; this.greenPinged = false; this.storyIdx = 0; this.followLine = null; this.menuShowT = 2.8; this.menuJumboT = 0.5; this.menuJumboIdx = 0; this.lastTabloid = null;
    this.ball = new Ball(this.scene); this.hoops = HOOPS.map((h) => { const g = makeHoop(h); this.scene.add(g); return g; }); this.ball.hoops=this.hoops;
    this.clowns = []; this.shots = []; this.streakObjs = []; this.ducks = []; this.state = 'menu'; this.t = 0; this.time = 0; this.ts = 1; this.slow = 0; this.shk = 0; this.hurtV = 0; this.mod = null; this.quarter = 0; this.grace = 0;
    this.player = { pos: new V3(0, 0, 6), vel: new V3(), yaw: 0, pitch: 0, hp: 100, max: 100, ground: true, eye: 1.7, bob: 0, ads: 0, slide: 0, sprint: 0, jumps: 0 }; this.up = {}; this.diff = DIFF[this.save.diff]; this.keyLog = '';
    this.owned = GUNS.map((g) => !!g.own); this.ammo = GUNS.map((g) => g.mag); this.gun = 0; this.tokens = 0; this.score = [0, 0]; this.stats = {}; this.egg = null; this.eggQ = []; this.lineT = 0;
    this.net = new Net(this); this.mode = 'match'; this.arc = null; this.pw = {}; this.pus = []; this.puId = 0; this.shield = 0; this.corpses = []; this.spurts = []; this.el = 0; this.mercy = 0; this.pts = 0; this.stations = [];
    addEventListener('resize', () => this.resize()); this.resize(); this.bindUI(); this.prog = new Progress(this); setup(this); this.prog.apply(); this.prog.menuChip(); this.setArena('bigtop'); this.menuCast(); this.applySettings();
    this.last = performance.now(); this.ftAvg = 16; this.r.setAnimationLoop((n) => this.frame(n));
  }
  persist() { try { localStorage.setItem(KEY, JSON.stringify(this.save)); } catch { /* private mode */ } }
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.comp.setPixelRatio(this.pr); this.comp.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (this.egg) { this.egg.o.camera.aspect = w / h; this.egg.o.camera.updateProjectionMatrix(); } }

  // ---------- UI wiring ----------
  bindUI() {
    const on = (id, f) => $(id).addEventListener('click', () => { this.audio.init(); this.audio.sfx('click'); f(); });
    on('bPlay', () => { if (this.save.schooled || this.save.games || this.save.noSchool) this.newMatch('match'); else UI.show('ask'); }); on('bAskY', () => this.newMatch('school')); on('bAskN', () => { this.save.noSchool = true; this.persist(); this.newMatch('match'); }); this.bindModes(on); on('bTheatre', () => { this.back = 'menu'; this.theatre(); }); on('bThBack', () => UI.show('menu')); on('bStory', () => { this.storyIdx = 0; this.renderStory(); UI.show('story'); }); on('bStBack', () => UI.show('menu')); on('bStNext', () => { if (this.storyIdx < STORY_SLIDES.length - 1) { this.storyIdx++; this.renderStory(); } else this.newMatch('match'); }); on('bStPlay', () => this.newMatch('match')); on('bSettings', () => { this.back = 'menu'; UI.show('settings'); }); on('bPSettings', () => { this.back = 'pause'; UI.show('settings'); }); on('bSetBack', () => UI.show(this.back));
    on('bHonk', () => { this.audio.init(); this.audio.sfx('honk'); if (this.state === 'menu') { this.spectacle?.launchFireworks(1); this.fx.burst(new V3(2.8, 1.5, -1), 55, { speed: 7, up: 6, life: 2.0 }); if (this.cast) for (const c of this.cast) c.menuJump = 1; } }); on('bCard', () => { if (this.lastTabloid) { this.audio.sfx('stamp'); downloadTabloidCard(this.lastTabloid); } }); on('bResume', () => this.resume()); on('bQuit', () => { this.net.close(); this.toMenu(); }); on('bNext', () => this.startQuarter(this.quarter + 1)); on('bAgain', () => (this.wk && !this.net.on ? this.startWeekly() : this.again())); on('bClip', () => this.clipSave()); on('bOT', () => { this.endless = true; this.lives = Math.max(1, this.lives); this.startQuarter(this.quarter + 1); }); on('bOvMenu', () => { this.net.close(); this.toMenu(); }); $('skip').addEventListener('click', () => this.endEgg());
    $('diffs').innerHTML = Object.entries(DIFF).map(([k, d]) => `<button class="alt" data-d="${k}" aria-pressed="${k === this.save.diff}">${d.name}</button>`).join('');
    $('diffs').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (!b) return; this.save.diff = b.dataset.d; this.persist(); for (const x of $('diffs').children) x.setAttribute('aria-pressed', x === b); });
    const noGore = isNoGore(), isDemo = getEdition().isDemo;
    if (isDemo) {
      const mwrap = document.querySelector('#menu .mwrap');
      const h1 = mwrap?.querySelector('h1');
      if (mwrap && h1 && !$('demoBadge')) {
        const badge = document.createElement('div');
        badge.id = 'demoBadge';
        badge.style.cssText = 'display:inline-block;margin-bottom:10px;padding:4px 12px;border-radius:8px;background:#2ee6d6;color:#08242a;font:800 14px/1.2 var(--txt);letter-spacing:.06em;text-transform:uppercase';
        badge.textContent = noGore ? 'Free Retail Demo • Confetti Edition' : 'Free Retail Demo';
        mwrap.insertBefore(badge, h1);
      }
    }
    const gn = { off: 'Off', blood: 'Blood', full: 'Full', mega: 'Ridiculous' }, gd = () => { if (noGore) { $('gores').hidden = true; $('gores').innerHTML = ''; return; } $('gores').innerHTML = '<span>Gore</span>' + Object.entries(gn).map(([k, n]) => `<button class="alt" data-g="${k}" aria-pressed="${k === this.save.gore}">${n}</button>`).join(''); }; gd(); this.goreMenu = gd; $('gores').addEventListener('click', (e) => { if (noGore) return; const b = e.target.closest('[data-g]'); if (!b) return; this.save.gore = b.dataset.g; this.persist(); gd(); const sg = $('s_gore'); if (sg) sg.value = this.save.gore; this.audio.init(); this.audio.sfx(this.save.gore === 'off' ? 'honk' : 'pie'); });
    on('bModes', () => this.openModes()); $('bPlay').addEventListener('click', () => this.prog.gift(), { capture: true }); on('bMdBack', () => UI.show('menu')); $('mdGrid').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (!b) return; this.audio.init(); if (b.dataset.locked) return showUpgradeModal(b.querySelector('b')?.textContent || 'Full Edition Modes'); if (b.dataset.mode === 'weekly') this.startWeekly(); else this.newMatch(b.dataset.mode); });
    $('shopGrid').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) this.buy(SHOP[+b.dataset.i]); });
    $('shopPerks')?.addEventListener('click', (e) => { const b = e.target.closest('[data-perk]'); if (!b || this.perkPicked) return; const id = b.dataset.perk; this.perks.add(id); this.perkPicked = true; this.audio.sfx('unlock'); UI.add((HOUSE_RULES.find((r) => r.id === id)?.name || id).toUpperCase(), 't'); this.renderShop(); });
    $('wheel')?.addEventListener('click', (e) => { const b = e.target.closest('[data-wi]'); if (!b) return; this.selectGun(+b.dataset.wi); this.wheelOn = false; this.wheelSlow = false; UI.wheel(false); });
    $('thGrid').addEventListener('click', (e) => { const b = e.target.closest('[data-e]'); if (!b) return; this.audio.init(); if (b.dataset.locked) return showUpgradeModal('All 12 Absurdity Vault Cutscenes'); this.playEgg(EGGS.find((x) => x.id === b.dataset.e), 'theatre'); });
    const sl = (k, n, a, b, st, f) => `<label class="set"><span>${n}</span><input type="range" id="s_${k}" data-k="${k}" min="${a}" max="${b}" step="${st}" value="${this.save[k]}"><output>${f ? f(this.save[k]) : this.save[k]}</output></label>`;
    const ck = (k, n) => `<label class="set"><span>${n}</span><input type="checkbox" id="s_${k}" data-k="${k}" ${this.save[k] ? 'checked' : ''} style="width:28px;height:28px"><span></span></label>`;
    const se = (k, n, o) => `<label class="set"><span>${n}</span><select id="s_${k}" data-k="${k}">${Object.entries(o).map(([v, t]) => `<option value="${v}" ${v === this.save[k] ? 'selected' : ''}>${t}</option>`).join('')}</select><span></span></label>`;
    const goreRow = noGore ? '' : se('gore', 'Gore', { off: 'Off (confetti)', blood: 'Blood', full: 'Full gore', mega: 'Ridiculous' });
    const goreNote = noGore ? '<p>Confetti-only edition (no gore). Art style and graphics apply after a reload.</p>' : '<p>Gore changes apply at once. Art style and graphics apply after a reload.</p>';
    $('setBody').innerHTML = sl('sens', 'Look speed', 0.2, 3, 0.05) + sl('vol', 'Volume', 0, 1, 0.05) + sl('music', 'Music', 0, 1, 0.05) + sl('fov', 'Field of view', 65, 105, 1) + ck('invert', 'Invert look') + ck('speech', 'Commentator voices') + ck('calm', 'Less shake and flashing') + ck('clips', 'Keep the last seconds for clips (K saves)') + se('look', 'Art style', { real: 'Realistic', cartoon: 'Cartoon' }) + goreRow + `<label class="set"><span>Graphics</span><select id="s_quality" data-k="quality">${['auto', 'low', 'med', 'high'].map((q) => `<option ${q === this.save.quality ? 'selected' : ''}>${q}</option>`).join('')}</select><span></span></label>${goreNote}`;
    $('setBody').addEventListener('input', (e) => { const el = e.target, k = el.dataset.k; if (!k || (noGore && k === 'gore')) return; this.save[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value; if (noGore) this.save.gore = 'off'; if (el.type === 'range') el.nextElementSibling.textContent = el.value; this.persist(); this.applySettings(); if (k === 'gore') this.goreMenu(); });
    this.input.onLock = (l) => { if (!l && this.state === 'play' && !this.input.free && !this.input.touch && !this.input.pad) this.pause(); };
    this.input.onKey = (e) => {
      if (e.code === (this.mad?.league?'KeyU':'KeyK') && !e.repeat && this.state === 'play') return void this.clipSave();
      if (this.state === 'cut' && (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter') && this.egg.t > 0.6) { e.preventDefault(); return this.endEgg(); }
      if ($('snapshot')?.open)return;
      if (this.paused ? e.code === 'Escape' || e.code === 'KeyP' : this.state === 'pause' && e.code === 'KeyP') { if (document.body.dataset.screen === 'pause') return this.resume(); }
      this.keyLog = (this.keyLog + (e.key.length === 1 ? e.key.toLowerCase() : e.key === 'ArrowUp' ? '^' : e.key === 'ArrowDown' ? 'v' : e.key === 'ArrowLeft' ? '<' : e.key === 'ArrowRight' ? '>' : '')).slice(-14);
      if (this.keyLog.endsWith('^^vv<><>ba')) { this.keyLog = ''; this.earn(1000, 'A CLASSIC'); UI.banner('CHEATER', '+1000 tokens. The clowns saw that.', 'teal'); this.audio.sfx('unlock'); }
      if (this.keyLog.endsWith('honk')) { this.keyLog = ''; this.audio.init(); this.audio.sfx('honk'); for (const c of this.clowns) { c.yv = c.type === 'floaty' ? 0 : 7; this.audio.sfx('honk', { rate: rnd(0.7, 1.5), gain: 0.4 }); } }
      if (this.keyLog.endsWith('goose') && this.state === 'play') { this.keyLog = ''; this.goose(); }
    };
    this.input.onPad = () => this.legend(); this.input.onPadLost = () => { if (this.input.pad) { this.input.setPad(false); this.pause(); } }; this.legend();
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.pause(); this.audio.ctx?.suspend?.(); } else { this.audio.ctx?.resume?.(); this.last = performance.now(); } });
    UI.show('menu');
  }
  legend() {
    const L = (a) => this.input.label(a), p = this.input.pad; $('keys').innerHTML = [[p ? 'Left stick' : 'WASD', 'move'], [p ? 'Right stick' : 'Mouse', 'aim'], [L('fire'), 'fire'], [L('sprint'), 'sprint'], [L('jump') + ' x2', 'double jump'], ['Land on heads', 'bonk'], [L('slide'), 'slide, or belly flop in the air'], [p ? L('swap') : '1-9, 0, Z X B N M', 'weapons'], [L('wheel'), 'weapon wheel'], [L('lastGun'), 'last weapon'], [L('inspect'), 'weapon flourish'], [L('reload'), 'reload'], [L('use'), 'grab / drop ball'], ['Hold ' + L('fire'), 'jump shot'], [p ? L('reload') : 'F', 'dunk / shove / oop'], [L('slide') + ' with the ball', 'crossover, step back, spin'], [L('alt'), 'aim / alley-oop lob'], [L('whistle'), 'whistle for ball'], [L('streak'), 'streak reward']].map(([k, v]) => `<span><b>${k}</b> ${v}</span>`).join('');
    $('skip').textContent = this.input.touch ? 'Skip' : `Skip (${p ? L('jump') : 'Space'})`;
  }
  renderStory() {
    const s = STORY_SLIDES[this.storyIdx] || STORY_SLIDES[0];
    if ($('stArt')) $('stArt').innerHTML = s.art;
    if ($('stTag')) $('stTag').textContent = s.tag;
    if ($('stTitle')) $('stTitle').textContent = s.title;
    if ($('stBody')) $('stBody').textContent = s.body;
    if ($('stDots')) $('stDots').innerHTML = STORY_SLIDES.map((_, i) => `<i class="${i === this.storyIdx ? 'on' : ''}"></i>`).join('');
    if ($('bStNext')) $('bStNext').textContent = this.storyIdx < STORY_SLIDES.length - 1 ? 'Next' : 'Start Quarter 1';
  }
  refillAllAmmo() { this.ammo = GUNS.map((g) => g.mag); this.rl = 0; }
  /** Drive every menu with a controller: spatial focus, confirm, back. */
  menuNav() {
    const n = this.input.nav; if (!n || modalPad(n)) return; if (this.state === 'cut') { if ((n === 'ok' || n === 'back') && this.egg?.t > 0.6) this.endEgg(); return; } const scr = document.querySelector('.screen.on'); if (!scr) return;
    if (n === 'back' || (n === 'start' && (this.state === 'pause' || this.paused))) { const b = { theatre: 'bThBack', settings: 'bSetBack', pause: 'bResume', hub: 'bHubBack', lobby: 'bLbBack', modes: 'bMdBack', ask: 'bAskN', story: 'bStBack' }[scr.id]; if (b) $(b).click(); return; }
    const L = [...scr.querySelectorAll('button:not(:disabled),input,select')].filter((e) => e.offsetParent), a = document.activeElement; if (!L.length) return; if (!L.includes(a)) { (scr.querySelector('.big') || L[0]).focus(); if (n !== 'ok') this.audio.sfx('click', { gain: 0.4 }); return; }
    if (n === 'ok') { if (a.tagName === 'SELECT') { a.selectedIndex = (a.selectedIndex + 1) % a.options.length; a.dispatchEvent(new Event('input', { bubbles: true })); } else a.click(); return; }
    if (a.type === 'range' && (n === 'left' || n === 'right')) { n === 'left' ? a.stepDown(a.max > 10 ? 2 : 1) : a.stepUp(a.max > 10 ? 2 : 1); a.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const c = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = c(a); let best = null, m = Infinity; for (const e of L) if (e !== a) { const [u, v] = c(e), dx = u - x, dy = v - y, f = { up: -dy, down: dy, left: -dx, right: dx }[n], s = n === 'up' || n === 'down' ? Math.abs(dx) : Math.abs(dy); if (f > 8 && f + s * 2.2 < m) { m = f + s * 2.2; best = e; } } if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); this.audio.sfx('click', { gain: 0.4 }); }
  }
  applySettings() { this.cam.fov = this.save.fov; this.cam.updateProjectionMatrix(); this.audio.setVolumes({ master: this.save.vol, music: this.save.music, sfx: 1 }); }
  menuCast() { this.clearClowns(); this.cast = ['grunt', 'stilts', 'juggler', 'mime', 'wheelie', 'brute'].map((t, i) => { const c = makeClown(t, 9 + i * 13); c.root.position.set(2.2 + (i % 3) * 1.9 - (i > 2 ? 0.8 : 0), 0, -1 - (i > 2 ? 2.4 : 0)); this.scene.add(c.root); return c; }); this.ball.reset(3.4, 1, 1.2); this.vm.root.visible = false; }
  toMenu() { this.tourConfig=null;begin(this); this.state = 'menu'; this.mode = 'match'; this.arc = null; this.god = false; this.goal(''); this.paused = false; this.downed = false; this.zMood(false); this.prog?.menuChip(); this.input.active = false; this.input.unlock(); this.audio.playMusic('menu'); if (this.arenaId !== 'bigtop') this.setArena('bigtop'); this.clearAll(); this.menuCast(); UI.show('menu'); }
  pause() { if (this.state !== 'play' || this.paused) return; if (this.net.on) this.paused = true; else this.state = 'pause'; this.input.held.clear(); this.input.active = false; this.input.unlock(); this.audio.duck(true);this.net.bench.timeoutPanel(); UI.show('pause'); }
  resume() { this.closeShot?.();this.state = 'play'; this.paused = false; this.input.active = true; this.input.held.clear(); this.input.end(); if (!this.input.touch&&!(this.tourConfig?.league?.mode>=254)) this.input.lock(); this.audio.duck(false); UI.show(null); this.canvas.focus(); this.last = performance.now(); }
  theatre() {
    const demo = getEdition().isDemo;
    $('thInfo').textContent = demo ? `Lifetime tokens: ${this.save.life}. Morty is playable in the free demo; all 12 cutscenes unlock in the Full Edition.` : `Lifetime tokens: ${this.save.life}. Earn more on the court to unlock the rest.`;
    $('thGrid').innerHTML = EGGS.map((e) => { const edLock = demo && !isEggAllowed(e.id); const ok = !edLock && this.save.life >= e.threshold; return `<button class="card ${ok ? 'own' : 'lock'}" data-e="${e.id}"${edLock ? ' data-locked="1"' : ok ? '' : ' disabled'}><b>${edLock ? e.title : ok ? e.title : 'Classified nonsense'}</b><span>${edLock ? 'Included in the Full Edition.' : ok ? e.blurb : 'Unlocks at ' + e.threshold + ' lifetime tokens'}</span><em>${edLock ? 'Full Edition' : ok ? 'Watch' : 'Locked'}</em></button>`; }).join(''); UI.show('theatre');
  }

  // ---------- match flow ----------
  setArena(id,place=this.tourConfig?.league?.place) {
    this.district=place;
    if (this.arena) { this.scene.remove(this.arena.group); this.arena.dispose(); }
    this.arenaId = id; this.meta = ARENAS.find((a) => a.id === id); const g = this.meta.gravity ?? 9.81; this.gk = g > 3 ? g / 9.81 : g; // accept m/s2 or a factor
    this.arena = buildArena(id, { place:[155,156,189,190].includes(this.tourConfig?.league?.mode)?16:([65,66,81,82,83,84,137,138,155,156].includes(this.tourConfig?.league?.mode)?15:place),quality: this.quality }); addStoryProps(this.arena, id); realizeTree(this.arena.group); this.scene.add(this.arena.group); this.scene.background = this.arena.background || null; this.scene.fog = this.arena.fog || null; this.scene.environment = this.arena.env || this.roomEnv;
  }
  newMatch(mode = 'match', arena, config=null) { this.tourConfig=settings(config); if(this.tourConfig) arena='mad'+this.tourConfig.map;
    const ed = getEdition();
    pingPlay(mode, ed.id);
    this.track('start'); this.wk = null; this.eggT = 0; this.eggQ.length = 0; this.mode = mode; this.arc = ARC[mode] || null; this.mercy = 0; this.el = 0; this.bet = null; this.betT = this.save.games ? 16 : 45; this.goldT = 26; this.tipT = 0; this.god = false; const ids = ed.isDemo ? ed.arenas.slice() : ['pier', 'bigtop', 'canyon', 'moon', 'market']; const safeArena = arena && (!ed.isDemo || isArenaAllowed(arena) || arena.startsWith('mad')) ? arena : ''; const safeArcArena = this.arc?.arena && (!ed.isDemo || isArenaAllowed(this.arc.arena)) ? this.arc.arena : ''; this.arenaPick = safeArena || safeArcArena || (mode === 'match' ? '' : mode === 'zombies' ? ids[(this.save.zn = ((this.save.zn ?? -1) + 1) % ids.length)] : pick(ids)); this.pts = 0; for (const m of this.net.mates.values()) { m.pts = 0; m.kills = 0; } this.sendAll({ t:'start', config:roomConfig(this.tourConfig), mode, a: this.arenaPick, d: this.save.diff });
    this.diff = DIFF[this.isClient() ? this.netDiff : this.save.diff] || DIFF.starter; this.score = [0, 0]; this.tokens = 0; this.up = {}; this.owned = GUNS.map((g) => !!g.own); this.gun = 0;
    if(['match','zombies','versus'].includes(mode)){
      GUNS.forEach((g,i)=>{ if(g.court) this.owned[i]=true; });
      this.gun=GUNS.findIndex(g=>g.id==='bazooka');
    }
    this.lives = this.diff.lives; this.endless = false; this.bossDone = false; this.perks = new Set(); this.shopDraft = null; this.perkPicked = false; this.clutch = false; this.clutchAnnounced = false; this.buzzerHold = false; this.buzzerT = 0; this.style?.reset(); UI.style(null);
    this.stats = { kills: 0, heads: 0, makes: 0, att: 0, perfect: 0, dunks: 0, threes: 0, tokens: 0 }; this.kstreak = 0; this.ready = null; this.heat = 0; this.fire = 0; this.runMakes = 0; this.startQuarter(0);
  }
  startQuarter(q) {
    if (q > 0) this.sendAll({ t: 'q', q }); this.quarter = q; const ed = getEdition(); const ids = ed.isDemo ? ed.arenas.slice() : ARENAS.map(a=>a.id).filter(s=>!s.startsWith('mad')), id = this.tourConfig ? 'mad'+this.tourConfig.map : ids.includes(this.arenaPick) ? this.arenaPick : ids[q % ids.length], m = ARENAS.find((a) => a.id === id);
    const qStory = this.mode === 'match' && !this.tourConfig ? (QUARTER_STORIES[q] || QUARTER_STORIES.ot) : null;
    this.state = 'load'; $('loadT').textContent = qStory ? qStory.tag : m.name; $('loadS').textContent = qStory ? `${m.name}: ${qStory.sub}` : m.blurb || pick(['Inflating clowns', 'Sharpening whistles', 'Waxing the goose']); UI.show('load'); if (!this.input.touch&&!(this.tourConfig?.league?.mode>=254)) this.input.lock();
    setTimeout(() => {
      if (this.cast) { this.cast.forEach((c) => this.scene.remove(c.root)); this.cast = null; } this.clearAll(); this.zMood(false); this.setArena(id); this.buildPads(); this.tokBegin(); this.goal('');
      const p = this.player; p.max = 100 + 30 * (this.up.hp || 0); p.hp = p.max; p.snared=0; p.pos.set(this.net.on ? (this.net.id - (this.np() - 1) / 2) * 1.8 : 0, 0, 6); p.vel.set(0, 0, 0); p.yaw = 0; this.paused = false; this.downed = false; this.z = null; for (const m of this.net.mates.values()) { m.last = performance.now(); m.caughtUntil=0; m.nextCourt=0; m.hp = 100; m.hold = false; } p.pitch = 0; p.slide = 0; p.jumps = 0; p.air = 0; p.slam = false; p.jb = 0; this.ammo = GUNS.map((g) => g.mag); this.rl = 0; this.holding = false; this.charge = -1; this.boss = null; this.bossOut = false; this.selectGun(this.gun, true);
      this.ball.reset(0, 4, 0); this.ball.holder = this.ball.ret = this.ball.by = null; this.ball.localT = 0; this.net.wasHold = false; this.clock = this.mode === 'versus' ? 180 : QLEN; this.spawnT = 1.5; this.modT = rnd(22, 30); this.time = 0; this.grace = 2.5; this.vm.root.visible = true; this.lastCount = 99; this.whCd = 0; this.fcd = 0; this.dunk = null; this.hurtT = 9; this.clutch = false; this.clutchAnnounced = false; this.buzzerHold = false; this.buzzerDone = false; this.buzzerT = 0; this.wheelOn = false; this.wheelSlow = false; this.greenPinged = false; UI.clutch(false); UI.wheel(false);
      this.state = 'play'; this.clipStart(); this.input.active = true; this.input.held.clear(); this.input.end(); UI.show(null); this.canvas.focus(); this.audio.playMusic(this.meta.music || id); this.audio.sfx('whistle'); this.audio.sfx('crowd');
      begin(this);if(this.mad?.apoc?.mode>=254){if(this.mode==='zombies')this.z={round:1,left:0,wait:0};this.last=performance.now();return}this.net.presence.openCourt();if(q===0&&!this.arc)this.tv.introduce(this);
      $('lblA').textContent = this.mode === 'zombies' ? 'KILLS' : 'YOU'; $('lblB').textContent = this.mode === 'zombies' ? 'LEFT' : this.mode === 'versus' ? 'RIVAL' : 'CLOWNS';
      if (this.mode === 'zombies') { this.zBegin(); if(this.mad?.rule===18)this.mad.dark();this.refreshHud(); this.last = performance.now(); return; } if (this.mode === 'versus') { UI.banner('SHOWDOWN', 'Three minutes. Shoot hoops. Shoot friends.', 'teal', 3); this.refreshHud(); this.last = performance.now(); return; }
      if (this.arc) { this.arcBegin(); this.refreshHud(); this.last = performance.now(); return; }
      if (qStory) {
        UI.banner(qStory.tag, qStory.sub, 'teal', 3.2);
        this.arena.setJumbotronText?.(qStory.jumbo);
        this.line(qStory.booth, true);
      } else {
        UI.banner(q > 3 ? 'OVERTIME ' + (q - 3) : ['TIP OFF', 'SECOND QUARTER', 'THIRD QUARTER', 'FINAL QUARTER'][q], `${m.name}. The clowns are ${this.mood()}.`, 'teal');
        this.line('tip', true);
      }
      this.refreshHud(); this.last = performance.now();
    }, 60);
  }
  endQuarter() {
    this.clutch = false; this.buzzerHold = false; this.buzzerDone = false; this.buzzerT = 0; this.wheelOn = false; this.wheelSlow = false; UI.clutch(false); UI.wheel(false);
    this.sendAll({ t: 'endq' });
    this.audio.sfx('buzzer'); this.line('buzzer', true); this.state = 'ending'; this.endT = 2.2; this.input.active = false; this.holding = false; UI.banner('BUZZER', `${this.score[0]} to ${this.score[1]}`, ''); for (const c of [...this.clowns]) this.killClown(c, { silent: true });
  }
  afterQuarter() {
    this.input.unlock(); if (this.mode === 'versus' || this.arc) return this.gameOver(true); this.track('quarter', { q: this.quarter, won: this.score[0] > this.score[1] }); if (this.quarter >= 3 && !this.endless) return this.gameOver(true);
    this.shopDraft = draftHouseRules(this.perks, 3); this.perkPicked = false;
    this.state = 'shop'; this.audio.playMusic('shop'); this.renderShop(); UI.show('shop');
  }
  renderShop() {
    $('shopT').textContent = this.quarter === 1 ? 'Halftime shop' : 'Between quarters'; const s = this.stats;
    if ($('shopCoach')) {
      const talk = bubbeTalk(s, this.score, this.quarter);
      $('shopCoach').innerHTML = `<div class="scFace">${portraitFor(talk.who)}</div><div><b>${talk.who}: ${talk.title}</b><p>${talk.line}</p></div>`;
    }
    if ($('shopPerks')) {
      const draft = this.shopDraft || [];
      const own = [...(this.perks || [])].map((id) => HOUSE_RULES.find((r) => r.id === id)).filter(Boolean);
      const cards = draft.length ? `<div class="spHead"><span>${this.perkPicked ? 'House Rule Locked In' : 'Pick 1 Free House Rule'}</span></div><div class="spGrid">${draft.map((r) => `<button class="perkCard${this.perks.has(r.id) ? ' picked' : ''}" data-perk="${r.id}" style="--pc:${r.color}" ${this.perkPicked ? 'disabled' : ''}><small>${r.tag}</small><b>${r.name}</b><span>${r.desc}</span></button>`).join('')}</div>` : '';
      const strip = own.length ? `<div class="spOwn">${own.map((r) => `<i>${r.name}</i>`).join('')}</div>` : '';
      $('shopPerks').innerHTML = cards + strip;
    }
    $('shopStats').innerHTML = `<span><b>${this.score[0]} : ${this.score[1]}</b>score</span><span><b>${s.kills}</b>clowns</span><span><b>${s.makes}/${s.att}</b>shooting</span><span><b>${s.dunks}</b>dunks</span>`;
    $('shopGrid').innerHTML = SHOP.map((it, i) => { const n = it.gun ? (this.owned[it.gun] ? 1 : 0) : this.up[it.id] || 0, full = n >= (it.max || 1), pr = this.price(it); return `<button class="card ${full ? 'own' : ''}" data-i="${i}" ${full || this.tokens < pr ? 'disabled' : ''}><b>${it.name}</b><span>${it.desc}</span><em>${full ? 'Owned' : pr + ' tokens'}${!it.gun && it.max > 1 && it.max < 9 ? ` (${n}/${it.max})` : ''}</em></button>`; }).join('');
    $('shopTok').textContent = `${this.tokens} tokens to spend`; $('bNext').textContent = this.quarter >= 3 ? 'More overtime' : 'Next quarter'; $('bNext').disabled = this.isClient(); if (this.isClient()) $('bNext').textContent = 'Waiting for host';
  }
  price(it) { return Math.round(it.price * (1 + 0.5 * (it.gun ? 0 : this.up[it.id] || 0))); }
  buy(it) { const pr = this.price(it); if (this.tokens < pr) return this.audio.sfx('denied'); this.tokens -= pr; this.audio.sfx('buy'); if (it.gun) { this.owned[it.gun] = true; this.gun = it.gun; } else if (it.id === 'timeout') { this.lives++; this.up.timeout = 0; } else this.up[it.id] = (this.up[it.id] || 0) + 1; this.renderShop(); }
  gameOver(done) {
    this.closeShot?.()
    if (this.state === 'over') return; const Z = this.mode === 'zombies', V = this.mode === 'versus', s = this.stats, A = this.arc ? (this.wk ? this.wkOver(this.arcOver()) : this.arcOver()) : null, T = V ? this.table() : null, rd = this.z?.round || 0; this.sendAll({ t: 'over', done, sc: this.score, r: rd }); this.net.playing = false; this.paused = false; this.downed = false;
    const [a, b] = V ? [this.pts, Math.max(0, ...T.filter((x) => !x.me).map((x) => x.pts))] : this.score, win = this.mad?.won ?? (A ? A.best : Z ? rd >= 5 : done && a > b); this.state = 'over'; cinema(this,this.clipStop()); $('bClip').textContent = 'Save last clip'; $('bClip').style.display = this.clipOk() ? '' : 'none'; this.input.active = false; this.input.unlock(); if (Z) this.save.zbest = Math.max(this.save.zbest || 0, rd); else if (!V && !A) this.save.best = Math.max(this.save.best, a);
    this.save.games = (this.save.games || 0) + 1; this.goal(''); if (this.mode !== 'school') this.track('match', { mode: this.mode, won: win, score: a, online: this.net.on, round: rd }); this.persist(); this.audio.playMusic('menu'); this.audio.sfx(win ? 'crowd' : 'boo');
    $('ovT').textContent = A ? A.title : Z ? `Round ${rd}` : V ? (win ? 'You run this court' : a === b ? 'A tie. Gross.' : `${T[0].n} wins`) : win ? 'You beat the clowns' : done ? (a === b ? 'A tie. Gross.' : 'The clowns win') : 'You got benched';
    $('ovS').textContent = A ? A.line : Z ? (rd >= 10 ? 'They are naming a cemetery after you.' : 'They ate well tonight. You were delicious.') : V ? 'Friendships may take several days to recover.' : win ? 'They will be telling their tiny car passengers about this for years.' : done ? 'They are already printing the T-shirts.' : 'Out of timeouts. A mime is helping you to an invisible stretcher.';
    const base = [[s.kills, 'clowns'], [s.heads, 'headshots'], [`${s.makes}/${s.att}`, 'shooting'], [s.threes, 'threes'], [s.dunks, 'dunks'], [s.perfect, 'perfect releases'], [s.tokens, 'tokens']], L = A ? [...(A.unit ? [[A.v, A.unit]] : []), ...base] : Z ? [[rd, 'rounds'], ...base, [this.save.zbest, 'best round']] : V ? [...T.map((x) => [x.pts, x.n]), ...base] : [[a + ' : ' + b, 'final'], ...base, [this.save.best, 'best score']];
    const stNow = this.style?.current() || { peakTier: 0, peakRank: 'D', peakName: 'BENCHWARMER' };
    const grade = computeGrade(win, [a, b], s, stNow.peakTier);
    const headline = makeHeadline({ win, mode: this.mode, score: [a, b], stats: s, peakRank: stNow.peakRank, peakName: stNow.peakName, round: rd });
    this.lastTabloid = { grade, headline, score: [a, b], stats: { ...s }, peakRank: stNow.peakRank, peakName: stNow.peakName, perks: [...(this.perks || [])] };
    if ($('ovPaper')) $('ovPaper').innerHTML = renderTabloidHtml(this.lastTabloid);
    if (win && this.mode === 'match') { this.spectacle?.launchFireworks(5); this.spectacle?.spawnDeedTrophy(); }
    this.audio.sfx('stamp', { gain: 0.7 });
    $('ovStats').replaceChildren(...L.map(([v, n]) => { const e = document.createElement('span'), q = document.createElement('b'); q.textContent = v; e.append(q, String(n)); return e; })); $('ovXp').innerHTML = this.prog?.summary() || ''; this.mad?.finish(win); if(this.mad?.orbit?.q?.booked){UI.show('over');return;} $('bOT').style.display = win && this.mode === 'match' && !this.net.on ? '' : 'none'; $('bAgain').textContent = this.mode === 'school' ? 'Play Quarter 1' : this.net.on ? 'Back to the room' : 'Run it back'; UI.show('over');
  }
  clearClowns() { for (const c of this.clowns) c.remove(); this.clowns.length = 0; }
  clearAll() { this.mad?.destroy();this.mad=null; this.tv.reset(); this.contacts(null); this.juice?.clear(); this.spectacle?.clear(); this.followLine = null; UI.wheel(false); UI.clutch(false); UI.style(null); this.wheelOn = false; this.wheelSlow = false; for(const h of this.hoops) { h.repair(); h.swish=0; h.flexed=true; } this.clearClowns(); this.dropProps(); this.tokClear(); this.puClear(); this.clearGore(); for (const s of this.shots) this.scene.remove(s.m); this.shots.length = 0; for (const o of this.streakObjs) this.scene.remove(o.m); this.streakObjs.length = 0; for (const d of this.ducks) this.scene.remove(d.m); this.ducks.length = 0; this.fx.clear(); this.mod = null; this.slow = 0; UI.boss(null); }

  banter(key) {
    const pair = BANTER[key];
    if (!pair) return;
    this.line(pair[0], true);
    this.followLine = { t: 2.6, text: pair[1] };
  }
  addStyle(tag, pts, label) {
    if (!this.style || this.state !== 'play') return;
    const res = this.style.add(tag, pts, label);
    const cur = this.style.current();
    UI.style(cur, res.promoted);
    if (res.promoted) {
      if (res.idx >= 6) {
        this.audio.sfx('showtime');
        this.spectacle?.launchFireworks(2);
        this.arena?.setJumbotronText?.('TRIPLE-S WHYMANIA!');
        this.banter('styleSSS');
      } else {
        this.audio.sfx('rank_up', { rate: 0.94 + res.idx * 0.06 });
        if (res.idx >= 4) {
          this.spectacle?.launchFireworks(1);
          this.arena?.setJumbotronText?.(`STYLE ${res.tier.rank}: ${res.tier.name}`);
          if (res.idx === 4) this.banter('styleS');
        }
      }
      UI.add(`RANK ${res.tier.rank}: ${res.tier.name}`, 'g');
    }
  }

  // ---------- helpers ----------
  line(k, force) {
    if (!force && this.lineT > 0) return;
    const raw = typeof k === 'string' && k.includes(': ');
    const l = raw ? k : pick(LINES[k]);
    if (!l) return;
    this.lineT = 6.5;
    UI.say(l);
    const sting = l.startsWith('Barb') ? 'pa_barb' : (l.startsWith('Coach') || l.startsWith('Morty')) ? 'pa_bubbe' : 'pa_chip';
    this.audio.sfx(sting, { gain: 0.45 });
    if (this.save.speech) this.audio.say(l.split(': ').slice(1).join(': '), { who: l.startsWith('Barb') ? 'barb' : 'announcer' });
  }
  shake(v) { if (v > 0.05) this.input.rumble(v * 1.3, 90 + v * 260); if (!this.save.calm) this.shk = Math.min(1, this.shk + v); }
  sfxAt(n, pos, gain = 1, rate = 1) { const p = this.player, dx = pos.x - p.pos.x, dz = pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1; this.audio.sfx(n, { gain: gain / (1 + d * 0.09), pan: clamp((dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) / d, -0.8, 0.8), rate }); }
  earn(n, why) {
    n = Math.round(n * (this.mod === 'double' ? 2 : 1) * (this.pw.double > 0 ? 2 : 1) * (this.frenzy > 0 ? 2 : 1) * (this.style?.current?.().mult || 1)); this.tokens += n; this.frenzyAdd(n); this.stats.tokens = (this.stats.tokens || 0) + n; const was = this.save.life; this.save.life += n; this.track('tokens', { n }); if (why && this.mode !== 'zombies') UI.add(`+${n} ${why}`, 'g');
    for (const e of EGGS) if (was < e.threshold && this.save.life >= e.threshold) this.eggQ.push(e); if (this.net.on && this.eggQ.length) { UI.banner('ABSURDITY UNLOCKED', `${this.eggQ[0].title} is waiting in the vault`, 'teal', 2.4); this.audio.sfx('unlock'); this.eggQ.length = 0; } if (this.eggQ.length && !this.eggT) { this.eggT = 1.6; UI.banner('ABSURDITY UNLOCKED', this.eggQ[0].title, 'teal', 1.6); this.audio.sfx('unlock'); } this.persist();
  }
  dmgMul() { return (1 + this.heat * 0.2) * (1 + 0.2 * (this.up.dmg || 0)) * (this.fire > 0 ? 1.5 : 1); }
  refreshHud() {
    const p = this.player, g = GUNS[this.gun], c = Math.max(0, Math.ceil(this.clock)); const Z = this.mode === 'zombies' && this.z, V = this.mode === 'versus', A = this.arc && this.state === 'play' ? this.arcHud() : null, ck = A ? A.ck : Z ? 'R ' + Z.round : this.boss ? 'BOSS' : `${(c / 60) | 0}:${String(c % 60).padStart(2, '0')}`, qn = A ? A.q : Z ? (Z.wait > 0 && Z.round ? 'Shop' : 'Round') : V ? 'Duel' : QN[Math.min(this.quarter, 4)]; if (V) this.score = [this.pts, Math.max(0, ...[...this.net.mates.values()].map((m) => m.pts))]; UI.score(A ? A.ab[0] : Z ? this.stats.kills : this.score[0], A ? A.ab[1] : Z ? Z.left : this.score[1], qn, ck); UI.hp(p.hp, p.max); UI.lives(this.net.on || (this.arc && this.lives > 20) ? null : Math.max(0, this.lives));
    if (this.holding) UI.ammo('BASKETBALL', '1', 'swish', 'Hold and release in the green'); else if(g.id==='board') UI.ammo(g.name,'∞','MELEE',g.hint); else UI.ammo(g.name, this.fire > 0 || this.pw.ammo > 0 ? '∞' : this.ammo[this.gun], g.mag, this.rl > 0 ? 'Reloading' : g.special && !this.ammo[this.gun] ? 'Reload or score a basket' : g.hint || '');
    UI.slots(this.owned, this.gun); const i = EGGS.findIndex((e) => e.threshold > this.save.life); UI.tokens(Z ? '$' + Z.cash : this.tokens, this.save.life, i < 0 ? null : { at: EGGS[i].threshold, prev: i ? EGGS[i - 1].threshold : 0 }); UI.heat(this.heat, this.fire > 0);
    const nx = STREAKS.find((s) => s.n > this.kstreak); UI.streak(this.ready ? `${this.input.touch ? 'STREAK' : this.input.label('streak')}: ${this.ready.name}` : nx ? `${nx.n - this.kstreak} more for ${nx.name}` : 'Goose tamer', this.ready);
    const a = this.arena.setScore; if (a && this._js !== ck + this.score) { this._js = ck + this.score; a.call(this.arena, this.score[0], this.score[1], ck, qn); }
  }
  selectGun(i, now) { if (i < 0 || i >= GUNS.length || !this.owned[i]) return; if (this.holding) this.dropBall(); if (i === this.gun && !now) return; if (i !== this.gun && this.owned[this.gun]) this.prevGun = this.gun; this.gun = i; this.rl = 0; this.vm.show(GUNS[i].id); this.audio.sfx('swap'); }

  // ---------- combat ----------
  aimDir(spread = 0) { const d = new V3(0, 0, -1).applyQuaternion(this.cam.quaternion); if (spread) { d.x += rnd(-1, 1) * spread; d.y += rnd(-1, 1) * spread; d.z += rnd(-1, 1) * spread; d.normalize(); } return d; }
  fireGun() { if(this.mad?.override())return;
    const g = GUNS[this.gun], p = this.player; if (this.rl > 0) { if (g.id === 'shotgun' && this.ammo[this.gun] > 0) this.rl = 0; else return; }
    if(g.special && this.streakObjs.some(o=>o.special===g.id && o.by===this.net.id)) {
      UI.add(g.name+' STILL IN PLAY','t'); return;
    }
    const free = g.id==='board' || this.fire > 0 || this.pw.ammo > 0; if (!free && this.ammo[this.gun] <= 0) { this.audio.sfx('empty'); this.reload(); return; }
    this.fcd = 1 / g.rate / (this.pw.ammo > 0 ? 1.4 : 1) / (this.perks?.has('clutch_boost') && this.clock <= 20 && !this.boss ? 1.35 : 1); if (!free) this.ammo[this.gun]--; this.audio.sfx(g.sfx, { rate: rnd(0.96, 1.05) }); this.vm.fire(g.kick, g.pellets ? 1.7 : 1); p.pitch = clamp(p.pitch + g.kick * (1 - p.ads * 0.35), -1.5, 1.5); p.yaw += rnd(-1, 1) * g.kick * 0.3; this.shake(g.kick * 1.4);
    const muz = this.vm.muzzle(new V3()); if (!g.special && g.id !== 'board') { this.fx.flash(muz, g.color, g.id==='netbow'?3:14); if (g.id !== 'netbow' && g.id !== 'blower') this.fx.sparks(muz, 3, '#fff0c8'); } const o = this.cam.getWorldPosition(new V3());
    if(g.court) return useCourt(this,g,muz,o);
    if (g.proj) { const v = this.aimDir().multiplyScalar(27); v.y += 2; const m = new THREE.Mesh(pieGeo, this.pieMat ||= new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#552233' })); m.position.copy(muz); m.scale.setScalar(1.2); this.scene.add(m); this.shots.push({ m, v, mine: true, life: 4, dmg: g.dmg * this.dmgMul(), gid: g.id }); if (this.net.on) { const q = { t: 'ps', p: muz.toArray(), v: v.toArray() }; if (this.net.host) this.sendAll(q); else this.net.send(q); } return; }
    const move = Math.hypot(p.vel.x, p.vel.z) / 8, sp = g.spread * lerp(1 + move, 0.35, g.pellets ? p.ads * 0.4 : p.ads) * (p.ground ? 1 : 1.5); const hits = new Map(); let any = false;
    for (let k = 0; k < (g.pellets || 1); k++) {
      let d = this.aimDir(sp); if (this.input.touch || this.input.pad) d = this.assist(o, d);
      const L = []; for (const c of this.clowns) { const h = c.hitTest(o, d); if (h) L.push(h); } if (this.mode === 'versus') for (const c of this.net.mates.values()) { const h = c.hitTest(o, d); if (h) L.push(h); } L.sort((a, b) => a.t - b.t); let end = d.y < 0 ? Math.min(90, -o.y / d.y) : 90;
      if(this.mad){
        const limit=Math.min(end,g.pierce?65:L[0]?.t??65)
        const stop=this.mad.wild.strike(o,d,limit,g.dmg*this.dmgMul())
        if(stop<limit){end=stop;any=true;while(L.length&&L[L.length-1].t>=stop)L.pop()}
      }
      const tb = !this.isClient() && (this.ball.state === 'free' || this.ball.state === 'shot') ? raySphere(o, d, this.ball.pos.x, this.ball.pos.y, this.ball.pos.z, BR * 1.6) : Infinity;
      if (k === 0) { const sh = this.shootable(o, d, Math.min(L[0]?.t ?? 1e9, d.y < 0 ? end : 1e9)); if (sh) { end = Math.min(sh, 400); any = true; } for (let i = this.shots.length - 1; i >= 0; i--) { const s = this.shots[i]; if (!s.mine && raySphere(o, d, s.m.position.x, s.m.position.y, s.m.position.z, 0.55) < 60) { const pp = this.perks?.has('pinball_pies'); this.boom(s.m.position, pp ? 6.5 : 4.2, pp ? 140 : 85); for (const cl of this.clowns) if (cl.pos.distanceTo(s.m.position) < (pp ? 6.8 : 4.5)) cl.stun = Math.max(cl.stun || 0, 1.8); this.earn(pp ? 15 : 5, pp ? 'PIE DEFLECTOR' : 'SKEET'); this.addStyle('SKEET', 85, 'LANE CLEAR'); UI.add('LANE CLEARED!', 't'); this.line('laneClear'); this.dropShot(i); } } }
      if (tb < (L[0]?.t ?? end) && tb < 90) { this.ball.state = 'shot'; this.ball.by = null; this.ball.shot = { trick: true, pts: 3 }; this.ball.ghost = false; this.ball.vel.addScaledVector(d, 9).y += 5.5; this.ball.free = 0; this.audio.sfx('bounce'); this.fx.sparks(this.ball.pos, 10); end = tb; }
      else for (const h of L) { const at = o.clone().addScaledVector(d, h.t); let q = g.dmg * this.dmgMul() * (h.part === 'head' ? 2.1 : 1); if (g.pellets) q *= clamp(1.25 - h.t * 0.055, 0.25, 1); const a = hits.get(h.clown) || { d: 0, head: false, wall: false, at }; if (h.part === 'wall') { h.clown.wall -= q; if (this.isClient()) this.net.send({ t: 'wall', i: h.clown.id, q }); a.wall = true; if (h.clown.wall <= 0) { this.audio.sfx('glass'); this.fx.burst(at, 40, { colors: [new THREE.Color('#bff2ff')], speed: 5, glow: 1.8 }); UI.add('WALL DOWN. IT WAS REAL?', 't'); } } else { a.d += q; a.head ||= h.part === 'head'; a.pop ||= h.part === 'balloons'; } hits.set(h.clown, a); this.fx.burst(at, h.part === 'head' ? 9 : 5, { colors: h.part === 'wall' ? [new THREE.Color('#bff2ff')] : [h.clown.c.color, PARTY[1], PARTY[6]], speed: 2.6, up: 2, life: 0.7, size: 0.8 }); any = true; if (!g.pierce) { end = h.t; break; } }
      const e = o.clone().addScaledVector(d, end); if (g.pierce) { this.fx.tracer(muz, e, this.cos?.tracer || g.color, 0.09, 0.35); this.fx.tracer(muz, e, '#ffffff', 0.03, 0.2); } else this.fx.tracer(muz, e, this.fire > 0 ? '#ff5a1f' : this.cos?.tracer || g.color, g.pellets ? 0.012 : 0.022);
      if (k === 0 && this.net.on) { const q = { t: 'f', g: this.gun, e: e.toArray().map((x) => Math.round(x * 100) / 100), id: 0 }; if (this.net.host) this.sendAll(q); else this.net.send(q); }
      if (d.y < 0 && end === -o.y / d.y) { this.fx.sparks(e, 5, '#ffd9a0'); }
    }
    for (const [c, a] of hits) { if (a.pop) a.d = 999; if (a.d > 0) this.damage(c, a.d, { head: a.head, at: a.at, gun: true, gid: g.id }); else { UI.hit(''); this.audio.sfx('glass', { gain: 0.4 }); } }
    if (g.pellets && hits.size > 0 && !this.net.on && !this.save.calm) this.hs = Math.max(this.hs || 0, 0.026);
  }
  assist(o, d) { let best = 0.995, r = d; const h = new V3(); for (const c of this.clowns) { h.set(c.pos.x, c.pos.y + 1.15 * c.c.scale, c.pos.z).sub(o).normalize(); const q = h.dot(d); if (q > best) { best = q; r = h.clone(); } } return r.clone().lerp(d, 0.25).normalize(); }
  shootable(o, d, max) {
    const L = this.arena.shootables; if (!L?.length) return 0; this.ray ||= new THREE.Raycaster(); this.ray.set(o, d); this.ray.camera = this.cam; this.ray.far = Math.min(max, 800); let b = null, s = null; for (const x of L) { const h = this.ray.intersectObject(x.mesh, true)[0]; if (h && (!b || h.distance < b.distance)) { b = h; s = x; } } if (!b) return 0;
    this.fx.sparks(b.point, 12); UI.hit(''); try { s.onHit(this.ctx ||= { audio: this.audio, toast: (m) => { const i = m.search(/[.!?:] /); i > 0 && i < 26 ? UI.banner(m.slice(0, i + 1), m.slice(i + 2), 'teal', 2.4) : m.length > 26 ? UI.banner('SECRET', m, 'teal', 2.4) : UI.banner(m, '', 'teal', 2); }, tokens: (n) => { this.earn(n, 'SECRET'); this.track('secret'); }, confetti: (p) => this.fx.burst(p || new V3(0, 6, 0), 90, { speed: 8, up: 6, life: 3 }), rain: (k) => this.rain(k) }); } catch (e) { console.warn(e); } return b.distance;
  }
  reload() { const g = GUNS[this.gun]; if (this.rl > 0 || this.ammo[this.gun] >= g.mag || this.holding) return; this.rl = this.rlMax = g.reload * 0.75 ** (this.up.reload || 0); this.audio.sfx('reload'); }
  damage(c, d, o = {}) {
    if (c.dead) return; if(this.mad)d=this.mad.damage(c,d,o); if(!d)return; if (c.mate) return this.hitMate(c, d, o); const Z = this.mode === 'zombies' && this.z; if (o.by === undefined && this.credit !== undefined) o.by = this.credit; const mine = (o.by ?? this.net.id) === this.net.id; if (mine && this.pw.insta > 0 && c.type !== 'boss' && !o.quiet) d = 1e5; if (this.arc?.glass && c.type !== 'boss') d = 1e5; if (Z && mine && o.gun) this.zCash(10); if (this.isClient()) return this.sendHit(c, d, o); if (c.rise > 0) d *= 0.5; c.hp -= d; c.flash = this.save.gore === 'off' ? 1 : 0.25; c.flinch = 1; if (mine && !o.quiet && o.at?.y !== undefined && d < 5000) this.juice?.spawnFloat(o.at, String(Math.round(d)), o.head ? 'head' : o.label === 'ANKLE BREAKER' ? 'teal' : ''); if (mine && o.head && this.perks?.has('vampire_head') && this.player.hp > 0) { this.player.hp = Math.min(this.player.max, this.player.hp + 10); this.heatT = Math.min(22, (this.heatT || 0) + 3); } if (this.save.gore !== 'off' && !o.quiet) this.bleed(c, o, d); if (o.at && !o.quiet) { const k = Math.min(5, d * 0.05) / c.c.scale; c.kick.x += (c.pos.x - this.player.pos.x) * 0.12 * k; c.kick.z += (c.pos.z - this.player.pos.z) * 0.12 * k; }
    if (c.hp <= 0) this.killClown(c, o); else if (mine && !o.quiet) { this.tearOff(c, d); UI.hit(o.head ? 'head' : ''); this.audio.sfx(o.head ? 'headshot' : 'hit', { gain: 0.7 }); }
  }
  /** Wound: spray along the shot, stain the costume, spatter the floor. */
  bleed(c, o, d) {
    const at = o.at?.y !== undefined && o.gun ? o.at : new V3(c.pos.x, c.pos.y + 1.1 * c.c.scale, c.pos.z), dir = new V3(at.x - this.player.pos.x, 0, at.z - this.player.pos.z).normalize().multiplyScalar(0.5);
    const b = c.c.mat.userData.blood; if (b) b.value = Math.max(b.value, clamp(1 - c.hp / c.max) * 0.66);
    this.fx.burst(at, Math.round(clamp(d * 0.5, 12, 40)), { colors: BLOOD, speed: 3.4, up: 1.6, life: 0.8, size: 0.24, grav: 13, drag: 0.8, dir });
    if (c.type !== 'floaty') this.fx.splat(at.x + dir.x * rnd(0.6, 2.6) + rnd(-0.4, 0.4), at.z + dir.z * rnd(0.6, 2.6) + rnd(-0.4, 0.4), pick(BLOOD), rnd(0.35, 0.9));
  }
  gore(c, o, mid) {
    const gl = this.goreN(), full = gl > 1, mega = gl > 2, k = c.c.scale, near = mid.distanceTo(this.player.pos); const b = c.c.mat.userData.blood; if (b) b.value = full ? 0.72 : 0.5;
    this.fx.burst(mid, c.type === 'boss' ? 320 : mega ? 420 : full ? 220 : 80, { colors: BLOOD, speed: (mega ? 7 : 5) * Math.sqrt(k), up: mega ? 7 : 4, life: mega ? 2 : 1.5, size: 0.3, grav: 12, drag: 0.9 });
    this.fx.splat(c.pos.x, c.pos.z, BLOOD[0], 2.4 * k); for (let i = 0; i < (mega ? 22 : full ? 11 : 3); i++) { const w = mega ? 4 : 2.4; this.fx.splat(c.pos.x + rnd(-w, w) * k, c.pos.z + rnd(-w, w) * k, pick(BLOOD), rnd(0.4, mega ? 2.4 : 1.6) * k); }
    if (near < 5 && !this.save.calm) UI.blood?.(mega ? 10 : full ? 6 : 2);
    if (!full) return; this.sfxAt('pie', mid, 0.7, 0.6); { const at = new V3(c.pos.x, c.pos.y + 0.5 * k, c.pos.z); this.spurt(() => at, mega ? 2 : 0.9, mega ? 2.2 : 1); }
    for (const [n, x, y] of [['head', 0, -0.24], ['torso', 0, 0.56], ['armL', 0, 0.03], ['armR', 0, 0.03], ['foreL', 0, 0.02], ['foreR', 0, 0.02], ['legL', 0, 0.03], ['legR', 0, 0.03], ['shinL', 0, 0.02], ['shinR', 0, 0.02]]) { const q = c.c.p[n]; if (!q || q.torn) continue; const s = new THREE.Mesh(stump(), c.c.mat); s.position.set(x, y, 0); if (n === 'head') s.rotation.x = Math.PI; if (n === 'torso') s.scale.setScalar(1.3); q.mesh.add(s); }
    for (let i = 0; i < (c.type === 'boss' ? 40 : mega ? 26 : 13); i++) { const m = new THREE.Mesh(gib(i % 5), this.gibMat ||= realize(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2 }))); m.castShadow = true; m.position.copy(mid).add(new V3(rnd(-0.3, 0.3), rnd(-0.4, 0.5), rnd(-0.3, 0.3))); m.scale.setScalar(k); this.scene.add(m); this.fx.toss(m, new V3(rnd(-4, 4) * (mega ? 1.7 : 1), rnd(2, mega ? 11 : 7), rnd(-4, 4) * (mega ? 1.7 : 1)), rnd(3, 6.5), 0.18); }
  }
  killClown(c, o = {}) {
    if (c.dead) return; c.dead = true;if(!o.silent)this.mad?.killed(c,o); if (this.net.host) this.sendAll({ t: 'kill', i: c.id, by: o.by ?? 0, h: o.head ? 1 : 0, l: o.label, g: o.gid, s: o.silent ? 1 : 0 }); const i = this.clowns.indexOf(c); if (i >= 0) this.clowns.splice(i, 1); const mid = new V3(c.pos.x, c.pos.y + 1.1 * c.c.scale, c.pos.z);
    if (this.ball.carrier === c) { this.ball.reset(c.pos.x, 1.4, c.pos.z); this.ball.vel.set(rnd(-1, 1), 4, rnd(-1, 1)); if (!o.silent) this.line('steal'); }
    if (!c.hero && this.save.gore !== 'off' && !o.silent) this.gore(c, o, mid);
    if (this.save.gore === 'off' || o.silent) this.fx.burst(mid, c.type === 'boss' ? 300 : 42, { speed: 5.5 * Math.sqrt(c.c.scale), up: 5, life: 2.2, size: 1.1 }), this.fx.splat(c.pos.x, c.pos.z, c.c.color, 1.5 * c.c.scale); this.sfxAt('kill', c.pos); this.sfxAt(pick(['honk', 'squeak', 'honk', 'boing']), c.pos, 0.8, rnd(0.75, 1.3));
    const away = new V3(c.pos.x - this.player.pos.x, 0, c.pos.z - this.player.pos.z).normalize(), gl = this.goreN(); const scatter = () => {
      if(c.hero){c.remove();return;}
      if(!o.silent && !o.head && !['boss','half','wheelie','stilts'].includes(c.type)){
        const launch=away.clone().multiplyScalar(o.label==='DUNKED ON'?10:5).addScaledVector(c.kick,.3);
        launch.y=Math.min(11,Math.max(4,c.yv||0));
        if(this.fx.tumble(c.c,launch,19*this.gk,this.mad?{terrain:this.arena.terrain,floor:(x,z,y)=>this.mad?.floor(x,z,y)??0}:null))return;
      }
      for (const k of ['head', 'torso', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR', 'weapon', 'wheel']) { const q = c.c.p[k]; if (!q || q.torn) continue; this.fx.toss(q.mesh, new V3(away.x * rnd(1, 5) + rnd(-2.5, 2.5), rnd(3, 7) + (k === 'head' ? 4 : 0), away.z * rnd(1, 5) + rnd(-2.5, 2.5)), gl > 1 ? rnd(4, 7) : rnd(1.2, 2.1), gl > 1 ? 0.22 : 0.5); }
    this.scene.remove(c.c.root); }; if (gl > 1 && !o.silent && o.head && c.type !== 'boss' && !['wheelie', 'floaty', 'crawler', 'stilts'].includes(c.type) && this.corpses.length < 5) this.headless(c, scatter); else scatter(); if (o.silent) return; if (c.undead) this.zKilled(c);
    if ((o.by ?? this.net.id) !== this.net.id) { const ally=this.net.mates.get(o.by); if(this.net.host && Number.isInteger(ally?.bot)) ally.kills++; if (c.type === 'boss' && !c.undead) this.bossDown(mid); return; } this.prog?.killFx(mid); if (this.z && this.mode === 'zombies') this.zCash(o.head ? 110 : 60); if (c.gold) { UI.banner('JACKPOT', '+75 tokens', '', 1.8); this.earn(75, 'GOLDEN CLOWN'); this.randomDrop(c.pos.x, c.pos.z); } else if (this.mode !== 'zombies' && !this.arc?.quiet && Math.random() < 0.06) this.randomDrop(c.pos.x, c.pos.z); if ((o.head || gl > 2) && !this.net.on && !this.save.calm) this.hs = 0.055; this.track('kill', { air: !this.player.ground, type: c.type, head: !!o.head, gun: o.gid || '', label: o.label || '', undead: c.undead });
    this.spill(mid, c.type === 'boss' ? 60 : (o.head ? 5 : 3) + (this.frenzy > 0 ? 3 : 0) + (c.gold ? 25 : 0), c.type === 'boss' ? 2 : 1); this.stats.kills++; this.kstreak++; UI.hit('kill'); let t = c.d.tok; if (o.head) { t += 5; this.stats.heads++; if (Math.random() < 0.25) this.line('head'); } this.earn(t * (1 + this.heat * 0.1), o.label || (o.head ? 'HEADSHOT' : c.d.name.toUpperCase())); this.addStyle(o.head ? 'HEADSHOT' : (o.label || 'KILL'), o.head ? 65 : 35, o.head ? 'HEADSHOT' : (o.label || c.d.name.toUpperCase()));
    this.recent = (this.recentT > 0 ? this.recent : 0) + 1; this.recentT = 1.6; const mk = { 2: 'DOUBLE HONK', 3: 'TRIPLE HONK', 4: 'CLOWN CAR PILEUP', 5: 'CIRCUS CLOSED' }[this.recent]; if (mk) { UI.add(mk, 't'); this.earn(this.recent * 4); this.audio.sfx('token', { rate: 1 + Math.min(5, this.recent - 1) * 0.14, gain: 0.65 }); }
    const s = STREAKS.find((x) => x.n === this.kstreak); if (s) { this.ready = s; UI.banner(s.name, s.sub + (this.input.touch ? '' : ` (${this.input.label('streak')})`), '', 1.8); this.audio.sfx('streak'); this.line('streak'); } if (this.kstreak >= 25 && this.kstreak % 25 === 0) { this.kstreak = 0; }
    if (c.type === 'boss' && !c.undead) this.bossDown(mid);
  }
  bossDown(mid) {
    { this.track('boss', { undead: false }); this.boss = null; this.bossDone = true; UI.boss(null); this.score[0] += 10; this.slowmo(2.5); this.shake(1); this.fx.explosion(mid, 9); this.spectacle?.launchFireworks(5, mid); this.spectacle?.spawnDeedTrophy(); this.addStyle('BOSS', 280, 'GIGGLES RETIRED'); UI.banner(this.mad?'HEADLINER DOWN':'GIGGLES RETIRED', '+10 points, +400 tokens', 'teal', 3); this.audio.sfx('crowd'); if(!(this.mad?.apoc?.mode>=157))this.clock = Math.min(this.clock, 4); }
  }
  booth(key){
    if(this.t<(this.nextCall||0))return;
    this.nextCall=this.t+4; this.line(key,true);
  }
  crowdPlay(z,x=0,kind=1){
    this.arena.react(x,z,this.save.calm?kind*.3:kind);
    if(kind>0 && this.t-(this.cheeredAt??-10)>1.5){ this.audio.sfx('crowd',{gain:.58}); this.cheeredAt=this.t; }
  }
  bossPhaseShift(phase) {
    const bp = BOSS_PHASES[phase];
    if (!bp) return;
    UI.banner(bp.title, bp.sub, 'red', 2.8);
    this.arena.setJumbotronText?.(bp.jumbo);
    this.line(bp.booth, true);
    this.audio.sfx('horn', { rate: phase >= 3 ? 1.18 : 0.85 });
    this.shake(0.55);
  }
  rimShow(i,shatter=false,remote=false){
    const h=this.hoops[i]; h.swish=1.1; this.crowdPlay(h.position.z);
    if(shatter && h.shatter()){ if (!this.net.on && !this.save.calm) this.hs = Math.max(this.hs || 0, 0.08); if (this.perks?.has('glass_orbit')) this.shield = Math.min(4, (this.shield || 0) + 1); this.audio.sfx('glass'); this.fx.burst(h.position.clone().setY(3.4),42,{speed:6,up:2,life:1,colors:[new THREE.Color('#bcecff')]}); }
    if(!remote && this.net.on){
      const m={t:'rimShow',i,shatter};
      if(this.isClient())this.net.send(m);else this.sendAll(m);
    }
  }
  boom(pos, r, dmg, self = 0) {
    if(this.mad?.host)this.mad.wild.explode(pos,r,dmg);
    this.crowdPlay(pos.z,pos.x,-1);
    if(!this.isClient()&&r>=3) this.hoops.forEach((h,i)=>{
      if(!h.broken && Math.hypot(pos.x,pos.z-h.position.z,pos.y-3.4)<2.4)this.rimShow(i,true);
    });
     this.fx.explosion(pos, r); this.sfxAt('explosion', pos); const d = pos.distanceTo(this.player.pos); this.shake(clamp(0.7 - d * 0.04, 0, 0.6)); if (!this.ghostFx) for (const c of this.mode === 'versus' && !self ? [...this.clowns, ...courtFoes(this, this.credit)] : [...this.clowns]) { const q = Math.hypot(c.pos.x - pos.x, c.pos.z - pos.z) - c.r * 0.5; if (q < r) { if (c.wall > 0) c.wall = 0; const blast = dmg * (1 - (q / r) * 0.6);
        if(c.mate && ownsBot(this,this.credit)) affectRival(this,c,null,blast,null,this.credit);
        else this.damage(c, blast, { at: pos }); } } if (self && d < r + 0.5) this.hurt(self * (1 - (d / (r + 0.5)) * 0.6), pos, 'BOMB'); }
  enemyThrow(c, kind, off = 0) {
    const from = c.headPos(new V3()); from.y += 0.3; const p = this.target(c), to = new V3(p.pos.x + p.vel.x * 0.4, p.pos.y + 1.1, p.pos.z + p.vel.z * 0.4), T = clamp(from.distanceTo(to) / 12, 0.5, 1.5); const v = Ball.solve(from, to, 14 * this.gk, T); if (off) v.applyAxisAngle(UP, off); v.x += rnd(-0.8, 0.8); v.z += rnd(-0.8, 0.8);
    const m = this.mkShot(kind); m.position.copy(from); m.scale.setScalar(c.type === 'boss' ? 1.8 : 1.15); this.scene.add(m); this.shots.push({ m, v, kind, life: 5, who: c.d.name, dmg: c.type === 'boss' ? 16 : c.d.dmg }); this.sendAll({ t: 'shot', k: kind, p: from.toArray(), v: v.toArray(), s: m.scale.x, d: c.type === 'boss' ? 16 : c.d.dmg, w: c.d.name }); this.sfxAt('pie', from, 0.6);
  }
  dropShot(i) { this.scene.remove(this.shots[i].m); this.shots.splice(i, 1); }
  updateShots(dt) {
    const p = this.player, body = new V3(p.pos.x, p.pos.y + 1, p.pos.z); for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i], m = s.m; this.ghostFx = !!s.ghost; this.credit = s.by; s.life -= dt; s.v.y -= (s.homing ? 0 : s.mine ? 7 : 14) * this.gk * dt; if (s.homing) { const c = s.tgt && !s.tgt.dead ? s.tgt : (s.tgt = this.near(m.position, 30)); if (c) { const d = new V3(c.pos.x, c.pos.y + 1.2 * c.c.scale, c.pos.z).sub(m.position).normalize().multiplyScalar(19); s.v.lerp(d, 1 - Math.exp(-6 * dt)); } }
      if(s.gid==='bazooka')(s.prev??=new V3()).copy(m.position);
      m.position.addScaledVector(s.v, dt); m.rotation.x += dt * 9; m.rotation.z += dt * 5; if (s.mine || s.kind === 'bomb') { if ((this.tick & 1) === 0) this.fx.burst(m.position, 1, { speed: 0.4, up: 0.4, life: 0.4, size: 0.7, glow: 2.2, colors: [PARTY[4], PARTY[1]] }); }
      if(s.gid==='bazooka') bank(this,s);
      let hit = !!this.mad?.wild.blocks.some(b=>this.mad.wild.alive(b)&&b.box.distanceToPoint(m.position)<.24) || m.position.y < 0.15 || s.life <= 0; if (s.mine) { for (const c of this.mode==='versus' && s.gid==='bazooka' ? courtFoes(this, s.by) : this.clowns) if (Math.hypot(c.pos.x - m.position.x, c.pos.z - m.position.z) < c.r + 0.35 && m.position.y > c.pos.y && m.position.y < c.pos.y + c.d.h) hit = true; if (hit) { this.boom(m.position.clone(), s.r || 3.4, s.dmg); this.dropShot(i); } }
      else if (m.position.distanceTo(body) < 0.85) { if (s.kind === 'bomb') this.boom(m.position.clone(), 2.6, 40, s.dmg * 1.6); else { this.hurt(s.dmg, m.position, s.who); UI.splat(); this.audio.sfx('pie'); } this.dropShot(i); }
      else if (hit) { if (s.kind === 'bomb') this.boom(m.position.clone(), 2.6, 40, s.dmg * 1.6); else { this.fx.splat(m.position.x, m.position.z, new THREE.Color('#fff4dc'), 1.1); this.sfxAt('squeak', m.position, 0.4); } this.dropShot(i); }
    }
    this.ghostFx = false; this.credit = undefined;
  }
  near(pos, r, not) { let b = null, m = r; for (const c of this.clowns) if (!not?.has(c)) { const d = Math.hypot(c.pos.x - pos.x, c.pos.z - pos.z); if (d < m) { m = d; b = c; } } return b; }
  hurt(d, from, who, src, by) {
    const p = this.player; if (this.state !== 'play' || p.hp <= 0 || this.dunk || this.god) return; if (p.evade > 0 && who !== 'CUSTARD') { UI.add('DODGED', 't'); p.evade = 0.1; return; } if (this.shield > 0 && who !== 'CUSTARD') { this.shield--; this.hurtT = 0; this.audio.sfx('squeak'); UI.add('POP', 't'); this.fx.ring(p.pos, 2, '#9ad0ff', 0.3); return; } if(this.mad){d=this.mad.hurt(d,by);if(!d)return} p.hp -= this.arc?.glass ? 999 : d * this.diff.dmg * (by === undefined ? this.ramp('dmg') : 1); this.hurtT = 0; this.hurtV = Math.min(1, this.hurtV + 0.45); this.shake(0.22); this.audio.sfx('hurt'); const sh = this.style?.onHit(); if (sh?.dropped) UI.add('STYLE BROKEN', 'r'); const a = Math.atan2(from.x - p.pos.x, -(from.z - p.pos.z)); UI.dmgDir(a + p.yaw);
    if (this.holding && src && Math.random() < clamp(0.08 + this.rampT() * 0.06, 0.08, 0.32)) { this.dropBall(true); UI.add('STRIPPED', 'r'); } if (p.hp <= 0 && !this.mad?.saveLife()) this.die(who, by);
  }
  die(who, by) { this.mad?.death(this.net.id,by); this.player.snared=0; this.kstreak = 0; this.ready = null; this.heat = 0; this.runMakes = 0; this.fire = 0; if (this.holding) this.dropBall(); this.charge = -1; this.mercy = Math.min(1.4, (this.mercy || 0) + 0.45); const n = this.net, M = this.mode; this.audio.sfx('death'); this.line('death', true); this.deadT = n.on ? (M === 'versus' ? 3 : 4.5) : 2.6;
    if (!n.on) this.lives--; if (M === 'match' && !this.isClient()) this.score[1] += 3; if (n.on && M === 'zombies') { this.downed = true; this.downT = 35; this.revT = 0; }
    if (this.isClient()) n.send({ t: 'died', by }); else if (n.on) { this.sendAll({ t: 'feed', x: `${n.name()} ${M === 'zombies' ? 'IS DOWN' : 'GOT BENCHED'}`, c: 'r' }); if (M === 'versus' && by !== undefined) n.fragged(by, { name: n.name() }); }
    UI.banner(M === 'zombies' ? 'YOU ARE DOWN' : 'BENCHED', M === 'match' ? `by ${who}. Clowns +3` : `by ${who}`, 'red', 2.4);
  }
  slowmo(t) { if (this.net.on) return; this.slow = Math.max(this.slow, t); this.audio.sfx('slowmo_in'); }

  // ---------- basketball ----------
  pickup(granted) { const b = this.ball; if (b.state === 'held' || b.carrier) return; if (this.isClient() && !granted) { if (this.t > (this.askT || 0)) { this.askT = this.t + 0.35; this.net.send({ t: 'grab' }); } return; } b.holder = b.ret = null; b.state = 'held'; b.bean = 0; b.ghost = false; this.holding = true; this.charge = -1; this.rl = 0; this.audio.sfx('pickup'); this.needUp = this.input.down('fire') || this.input.down('alt'); }
  dropBall(knock) { const b = this.ball, d = this.aimDir(); b.by = null; b.holder = null; this.holding = false; this.charge = -1; b.state = 'free'; b.free = 0; b.noPick = knock ? 0.9 : 0.8; b.pos.copy(this.player.pos).add(new V3(d.x * 0.7, 1.2, d.z * 0.7)); b.vel.set(d.x * 3 + (knock ? rnd(-4, 4) : 0), 2, d.z * 3 + (knock ? rnd(-4, 4) : 0)); this.vm.show(GUNS[this.gun].id); }
  hand() { return this.cam.localToWorld(new V3(0, -0.05, -0.55)); }
  releaseBall() { const b = this.ball; b.by = null; b.holder = null; this.holding = false; this.charge = -1; b.pos.copy(this.hand()); b.prev.copy(b.pos); b.free = 0; b.noPick = 0.6; b.rimmed = false; this.vm.show(GUNS[this.gun].id); this.fcd = 0.25; }
  greenW() { const p = this.player, d = Math.hypot(p.pos.x, p.pos.z + 13.2); return clamp(0.062 + 0.022 * (this.up.green || 0) + (this.style?.current?.().green || 0) + (this.pw.green > 0 ? 1 : 0) + clamp(0.03 - this.rampT() * 0.012, 0, 0.03) - Math.hypot(p.vel.x, p.vel.z) * 0.0028 - d * 0.0011 + (p.hot > 0 ? 0.05 : 0) + (d < 4.2 ? 0.05 : 0) + (this.fire > 0 ? 0.03 : 0), 0.03, this.pw.green > 0 ? 1 : 0.24); }
  aimHoop() { const p = this.player, f = this.aimDir(); let best = null, m = 0.5; for (const h of HOOPS) { const dx = h.x - p.pos.x, dz = h.z - p.pos.z, d = Math.hypot(dx, dz), a = Math.abs(angDiff(Math.atan2(f.x, f.z), Math.atan2(dx, dz))); if (a < m + (d < 3 ? 0.5 : 0)) { m = a; best = { h, d, a }; } } return best; }
  tryDunk() { const p = this.player, a = this.aimHoop(); if (!a || a.h.who !== 'you' || a.d > this.dunkRange() || p.ground) return false; return this.goDunk(); }
  updateDunk(dt) {
    const D = this.dunk, p = this.player; D.t += dt / 0.62; const k = clamp(D.t), e = k * k * (3 - 2 * k), dx = -D.from.x, dz = -13.2 - D.from.z, l = Math.hypot(dx, dz) || 1, tx = -(dx / l) * 0.62, tz = -13.2 - (dz / l) * 0.62; p.pos.set(lerp(D.from.x, tx, e), lerp(D.from.y, 1.85, Math.sin(k * 1.5708)) + Math.sin(k * Math.PI) * 0.35, lerp(D.from.z, tz, e)); p.yaw += angDiff(p.yaw, Math.atan2(p.pos.x, p.pos.z + 13.2) + this.dunkYaw(k)) * (D.st === 'spin' ? 0.5 : 0.2); p.pitch = lerp(p.pitch, -0.15 - k * 0.35, 0.2);
    if (D.t >= 1) {
      p.yaw = Math.atan2(p.pos.x, p.pos.z + 13.2); p.hung = false; p.vel.set((tx) * 1.5, 1, 3); p.ground = false; const b = this.ball; this.releaseBall(); b.pos.set(0, RIM_Y - 0.3, -13.2); b.vel.set(0, -7, 0.6); b.state = 'free'; b.noPick = 0.8; let post = 0; for (const c of [...this.clowns]) { const d = Math.hypot(c.pos.x, c.pos.z + 13.2); if (d < 3.4) post++; if (d < 7.5) { c.wall = 0; this.damage(c, 170 * this.dmgMul() * (1 - d / 14), { at: p.pos, label: 'DUNKED ON' }); if (!c.dead) c.stun = 1.6; } }
      this.stats.dunks++; this.stats.att++; this.fx.ring(new V3(0, 0.1, -13.2), 8, '#ffd23f', 0.8); this.fx.burst(new V3(0, RIM_Y, -13.2), 120, { speed: 8, up: 4, life: 2.4 }); this.shake(0.9); this.audio.sfx('dunk'); this.audio.sfx('crowd'); this.dunkDone(post); this.dunk = null; this.line(post ? 'poster' : 'dunk', true);
    }
  }
  shoot(ch) {
    const b = this.ball, p = this.player, A = this.aimHoop(), w = this.greenW(), e = Math.abs(ch - 0.8); this.releaseBall(); b.state = 'shot'; this.stats.att++; this.shotOk = this.arc?.onShot?.(this); const G = 9.8 * this.gk * (this.mod === 'lowgrav' ? 0.45 : 1);
    if (!A) { b.vel.copy(this.aimDir()).multiplyScalar(6 + ch * 13).y += 3; b.shot = { pts: 2, d: 5 }; this.audio.sfx('swap'); return; }
    const perfect = e <= w, T = clamp(0.72 + A.d * 0.052, 0.8, 1.9) / Math.sqrt(this.gk), tgt = new V3(A.h.x, RIM_Y, A.h.z);
    if (!perfect) { const m = clamp((e - w) * 3.6, 0.06, 1.5) * (0.4 + A.d * 0.035); tgt.x += rnd(-1, 1) * m; tgt.z += (ch < 0.8 ? 1 : -1) * -A.h.side * -m * 0.9; }
    b.vel.copy(Ball.solve(b.pos, tgt, G, T)); b.ghost = perfect; const three = Math.abs(p.pos.x) > 7.2 || A.d > 6.75; b.shot = { pts: three ? 3 : 2, d: A.d, perfect, hoop: A.h, miss: T + 1.1 }; if (perfect) { this.stats.perfect++; UI.add('PERFECT RELEASE', 't'); this.audio.sfx('perfect'); } else UI.add(ch < 0.8 ? (e < w + 0.08 ? 'SLIGHTLY EARLY' : 'EARLY') : e < w + 0.08 ? 'SLIGHTLY LATE' : 'LATE'); this.audio.sfx('swish', { gain: 0.25, rate: 1.6 });
  }
  bean() { const b = this.ball; this.releaseBall(); b.state = 'bean'; b.bean = 3 + (this.up.bean || 0) * 3; b.hit = new Set(); b.vel.copy(this.aimDir()).multiplyScalar(30); b.life = 3.2; this.audio.sfx('pie', { rate: 1.5 }); }
  updateBall(dt) {
    if (this.isClient()) return this.ballClient(dt); const b = this.ball, p = this.player, G = 9.8 * this.gk * (this.mod === 'lowgrav' ? 0.45 : 1); b.noPick -= dt; b.free += dt; const sz = damp(b.mesh.scale.x, this.mod === 'beach' ? 3 : 1, 5, dt); b.mesh.scale.setScalar(sz); b.halo.visible = b.state === 'free'; b.halo.position.set(b.pos.x, 0.03, b.pos.z); b.halo.scale.setScalar(1 + Math.sin(this.t * 6) * 0.15); b.mesh.material.emissiveIntensity = this.fire > 0 ? 2.2 : 0.12 + this.heat * 0.09;
    if ((this.fire > 0 || b.state === 'bean') && b.state !== 'held') this.fx.burst(b.pos, 2, { speed: 0.8, up: 1.4, life: 0.5, size: 1, glow: 3, grav: -1, colors: [PARTY[4], PARTY[1]] });
    if (b.state === 'held' && b.holder) { carryAt(b.holder,b.pos,this.t); return; }
    if (b.state === 'held') { this.heldBall(dt); return; }
    if (b.carrier) { const c = b.carrier, y = Math.abs(Math.sin(this.t * 7)); b.pos.set(c.pos.x + Math.cos(c.c.root.rotation.y) * 0.55, 0.2 + y * 0.8, c.pos.z - Math.sin(c.c.root.rotation.y) * 0.55); if (y < 0.12 && !b.bk) { b.bk = 1; this.sfxAt('bounce', b.pos, 0.6); } if (y > 0.5) b.bk = 0; return; }
    if (b.state === 'bean') {
      b.prev.copy(b.pos);
      b.life -= dt; b.pos.addScaledVector(b.vel, dt); b.mesh.rotation.x += dt * 25; if (b.pos.y < BR) { b.pos.y = BR; b.vel.y = Math.abs(b.vel.y) * 0.8; } const plan=this.arena.terrain?.plan;plan?.confine(b.pos,b.vel,BR,.82);this.mad?.wild.ball(b.pos,b.vel,BR,b.prev);let out = !plan&&(Math.abs(b.pos.x)>11||Math.abs(b.pos.z)>17.8)||b.pos.y>(plan?22:9)||b.life<0;
      for (const c of [...this.clowns]) if (!b.hit.has(c) && Math.hypot(c.pos.x - b.pos.x, c.pos.z - b.pos.z) < c.r + 0.3 && b.pos.y > c.pos.y - 0.2 && b.pos.y < c.pos.y + c.d.h + 0.4) { b.hit.add(c); c.wall = 0; this.damage(c, 95 * this.dmgMul(), { at: b.pos, label: 'BEANED', by: b.by?.id }); if (!c.dead) c.stun = 1.1; this.audio.sfx('bounce'); this.audio.sfx('boing', { gain: 0.6 }); this.fx.ring(b.pos, 1.6, '#ffb020', 0.3); b.bean--; const n = b.bean > 0 && this.near(b.pos, 12, b.hit); if (n) b.vel.set(n.pos.x - b.pos.x, n.pos.y + 1.2 * n.c.scale - b.pos.y, n.pos.z - b.pos.z).normalize().multiplyScalar(30); else out = true; break; }
      if (out) { b.state = 'return'; b.life = 1.5; } return;
    }
    if (b.state === 'return') { b.life -= dt; const w = b.ret || (b.by?.hp > 0 ? b.by : p), d = new V3(w.pos.x, w.pos.y + 1.2, w.pos.z).sub(b.pos), l = d.length(); b.pos.addScaledVector(d.normalize(), Math.min(l, 26 * dt)); if (l < 0.9 && w.hp > 0) { b.state = 'free'; if (w.mate) this.giveBall(w); else this.pickup(); } else if (b.life < 0) { b.state = 'free'; b.vel.set(0, 0, 0); b.free = 0; } return; }
    if (b.state === 'lob') {
      b.lobT = (b.lobT ?? 2.2) - dt;
      b.step(dt, G, { bounce: (v) => { if (v > 0.15) this.sfxAt('bounce', b.pos, v); b.state = 'free'; b.free = 0; }, rim: (v) => this.sfxAt('rim', b.pos, v), score: (H) => this.onScore(H) });
      if (b.lobT <= 0 && b.state === 'lob') { b.state = 'free'; b.free = 0; }
      return;
    }
    b.step(dt, G, this.ev ||= { bounce: (v) => { if (v > 0.12) this.sfxAt('bounce', b.pos, v); if (v > 0.25) this.fx.burst(b.pos.clone().setY(0.08), 4, { speed: 1.8, up: 0.7, life: 0.35, size: 0.32, colors: [new THREE.Color('#ffe8c4')] }); if (b.state === 'shot' && b.shot && !b.shot.done) this.missed(); }, rim: (v) => this.sfxAt('rim', b.pos, v), score: (H) => this.onScore(H) });
    if (b.state === 'shot') { for (const c of this.clowns) if (!b.ghost && c.type === 'stilts' && b.free > 0.12 && Math.hypot(c.pos.x - b.pos.x, c.pos.z - b.pos.z) < 0.6 && b.pos.y < c.pos.y + 3.3) { b.vel.x *= -0.4; b.vel.z *= -0.4; UI.add('BLOCKED', 'r'); this.audio.sfx('hit'); b.state = 'free'; b.free = 0; break; } }
    if (b.free > 0.5 && b.state === 'free' || b.noPick <= 0) if (p.hp > 0 && !this.holding && b.noPick <= 0 && Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z) < 1.05 && b.pos.y < p.pos.y + 2.2 && b.state !== 'shot') this.pickup();
    if (this.net.host && b.state === 'free' && b.noPick <= 0) for (const m of this.net.mates.values()) if (m.hp > 0 && !m.hold && Math.hypot(b.pos.x - m.pos.x, b.pos.z - m.pos.z) < 1.05 && b.pos.y < m.pos.y + 2.2) { this.giveBall(m); break; }
  }
  missed() { const b = this.ball; b.shot.done = true; if (b.shot.by) this.net.to(b.shot.by, { t: 'miss' }); else if (!b.shot.trick) { this.runMakes = 0; this.track('miss'); if (b.shot.d) { this.line('miss'); this.audio.sfx('boo', { gain: 0.35 }); } } b.state = 'free'; b.free = 0; b.shot = null; }
  onScore(H) {
    const b = this.ball, s = b.shot || { pts: 2 }; this.crowdPlay(H.z); this.hoops[HOOPS.indexOf(H)].swish = 1.1; this.audio.sfx('swish'); if (!b.rimmed) this.audio.sfx('swish', { rate: 1.3, gain: 0.5 }); this.fx.burst(new V3(H.x, RIM_Y - 0.3, H.z), 60, { speed: 4, up: 1, life: 2 }); b.state = 'free'; b.free = 0; b.shot = null; this.sendAll({ t: 'swish', h: HOOPS.indexOf(H) }); if (this.mode !== 'match' && H.who === 'clowns') return;
    if (H.who === 'clowns') { this.score[1] += s.pts || 2; this.line('own', true); UI.banner('WRONG HOOP', `Clowns +${s.pts || 2}`, 'red'); this.audio.sfx('boo'); return; }
    if (s.by) return this.remoteScore(s, b); this.stats.makes++; this.mk = { perfect: !!s.perfect, trick: !!s.trick, deep: s.d > 14 };
    this.spectacle?.swishBurst?.(new V3(H.x, RIM_Y, H.z), s.pts >= 3 ? '#ffd23f' : '#2ee6d6');
    if (this.buzzerHold && !this.buzzerDone) { this.buzzerDone = true; this.buzzerT = 0.85; this.scored((s.pts || 2) + 2, 'BUZZER BEATER', 95); this.spectacle?.launchFireworks(3); this.addStyle('BUZZER', 220, 'BUZZER BEATER'); this.banter('buzzerBeater'); this.juice?.spawnFloat(new V3(H.x, RIM_Y, H.z), 'BUZZER BEATER!', 'big'); return; }
    if (s.trick) { this.scored(3, 'TRICK SHOT', 70); this.spectacle?.launchFireworks(1); this.addStyle('TRICK', 120, 'TRICK SHOT'); this.line('trick', true); return; } const deep = s.d > 14; if (s.pts === 3) { this.stats.threes++; this.spectacle?.launchFireworks(1); if (this.perks?.has('duck_threes')) this.rain('duck'); } if (this.player.hot > 0) { this.player.hot = 0; s.pts++; UI.add('+1 ANKLES INCLUDED', 't'); } this.scored(deep ? 4 : s.pts, deep ? 'FROM ANOTHER ZIP CODE' : s.pts >= 3 ? 'THREE POINTER' : s.d < 4.2 ? 'LAYUP LINE' : b.rimmed ? 'BUCKET' : 'NOTHING BUT NET', (deep ? 70 : s.pts === 3 ? 34 : 20) + (s.perfect ? 10 : 0)); this.addStyle(deep ? 'DEEP' : s.pts >= 3 ? 'THREE' : 'BUCKET', deep ? 140 : s.pts >= 3 ? 95 : 60, deep ? 'DEEP THREE' : s.pts >= 3 ? 'THREE POINTER' : 'BUCKET'); if (s.pts >= 3) this.banter('three'); else this.line(deep ? 'deep' : 'make', deep); if (deep) this.rain('duck'); this.audio.sfx('crowd', { gain: 0.7 });
  }
  scored(pts, name, tok, remote) {
    if (this.clutch && !remote) pts *= 2;
    if (this.pw.big > 0 && !remote) pts *= 2; if (this.arc?.points) pts = this.arc.points(this, pts, name); if (!remote) this.addPts(null, pts, name); const dk = name === 'SLAM DUNK' || name === 'POSTERIZED'; this.track('make', { pts, name, dunk: dk, perfect: false, deep: false, trick: false, ...(dk ? {} : this.mk) }); if (this.mode === 'zombies') this.zCash(pts * 130, name); if (name === 'SLAM DUNK' || name === 'POSTERIZED') this.stats.makes++; this.earn(tok, name); this.spill(new V3(0, 2.6, -12.6), 5 + pts * 3, 1, 3, 3.4); UI.banner(name, `+${pts}`, '', 1.5);
    if (!remote && this.perks?.has('bank_blaze')) { const rim = new V3(0, 1, -13.2); this.fx.explosion(rim, 5.2, '#ff7a1a'); for (const c of [...this.clowns]) if (Math.hypot(c.pos.x, c.pos.z + 13.2) < 5.5) this.damage(c, 85, { at: rim, label: 'BANK BLAZE' }); }
    if (!remote && this.perks?.has('glass_orbit')) this.shield = Math.min(4, (this.shield || 0) + 1);
    this.runMakes++; this.heat = Math.min(5, this.heat + 1); this.heatT = 22; this.ammo = GUNS.map((g) => g.mag); this.rl = 0; if (this.player.hp > 0) this.player.hp = Math.min(this.player.max, this.player.hp + 25);
    if (this.runMakes >= 3 && this.fire <= 0) { this.fire = 14; this.runMakes = 0; UI.banner('ON FIRE', 'Endless ammo. Big damage. Mild smell.', '', 2.2); this.line('fire', true); this.audio.sfx('streak'); } if (!remote && this.style?.current?.().showtime) this.spectacle?.launchFireworks(1); this.arena.setJumbotronText?.(name); if (this.up.magnet || this.style?.current?.().showtime) { setTimeout(() => { if (this.isClient()) this.net.send({ t: 'whistle' }); else if (this.ball.state === 'free') { this.ball.state = 'return'; this.ball.ret = null; this.ball.by = null; this.ball.life = 1.5; } }, 450); }
  }
  clownGrab(c) { const b = this.ball; if (b.state !== 'free' || b.carrier) return; b.carrier = c; b.state = 'carried'; UI.add('CLOWN HAS THE BALL', 'r'); this.audio.sfx('laugh', { gain: 0.7 }); }
  clownDunk(c) { this.ball.reset(0, RIM_Y - 0.4, 13.2); this.ball.vel.set(0, -4, -1.5); this.ball.noPick = 0.3; this.score[1] += 2; c.yv = 7; this.rimShow(1); this.sfxAt('dunk', c.pos); this.audio.sfx('horn', { gain: 0.6 }); this.tell('CLOWNS SCORE', '+2 for the big shoes', 'red', 1.5); this.line('clownScore', true); this.runMakes = 0; }

  // ---------- streaks and chaos ----------
  useStreak() {
    const s = this.ready; if (!s) return; this.ready = null; UI.banner(s.name, s.sub, 'teal', 1.6); this.audio.sfx('horn'); this.track('streak', { id: s.id }); this.runStreak(s.id);
  }
  streakFx(id) {
    const by = this.credit, ghost = !!this.ghostFx;
    if (id === 'balls') for (let i = 0; i < 14; i++) setTimeout(() => { if (this.state !== 'play') return; const m = new THREE.Mesh(this.ball.mesh.geometry, this.ball.mesh.material); m.position.copy(this.player.pos).y += 2.4; const a = rnd(6.28); this.scene.add(m); this.shots.push({ m, v: new V3(Math.cos(a) * 7, 6, Math.sin(a) * 7), mine: true, homing: true, life: 5, dmg: 90, r: 2, by, ghost }); this.audio.sfx('launcher', { gain: 0.4, rate: 1.4 }); }, i * 130);
    if (id === 'zamboni') this.zamboni(); if (id === 'rain') this.rain('ball'); if (id === 'goose') this.goose(); for (const o of this.streakObjs) if (!o.tag) { o.tag = 1; o.by = by; }
  }
  zamboni() {
    const g = merge([P(B(1.7, 1.0, 3), '#2ee6d6', { p: [0, 0.85, 0] }), P(B(1.8, 0.25, 3.2), '#17171f', { p: [0, 0.3, 0] }), P(B(1.5, 0.8, 1.2), '#ffffff', { p: [0, 1.6, 0.8] }), P(B(2.1, 0.5, 0.4), '#ffd23f', { p: [0, 0.35, 1.75] }), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => P(C(0.34, 0.34, 0.25, 14), '#111', { p: [x * 0.85, 0.34, z], r: [0, 0, Math.PI / 2] }))), P(Cap(0.26, 0.4), '#c77dff', { p: [0, 1.85, -0.5] }), P(S(0.25), '#f3c9a8', { p: [0, 2.45, -0.48] }), P(S(0.27), '#e6e6ee', { p: [0, 2.52, -0.56] }), P(S(0.13), '#e6e6ee', { p: [0, 2.82, -0.56] }), P(T(0.07, 0.015, 5, 14), '#111', { p: [0.09, 2.47, -0.24] }), P(T(0.07, 0.015, 5, 14), '#111', { p: [-0.09, 2.47, -0.24] }), P(T(0.2, 0.03, 6, 18), '#111', { p: [0, 1.95, 0.05], r: [-0.8, 0, 0] })]);
    const m = new THREE.Mesh(g, this.vmat()); m.castShadow = true; m.position.set(-5, 0, -21); this.scene.add(m); this.audio.sfx('zamboni'); this.streakObjs.push({ m, t: 0, up: (o, dt) => { const lane = Math.floor(o.t / 3.2), dir = lane % 2 ? -1 : 1; m.rotation.y = dir > 0 ? 0 : Math.PI; const tgt = this.near(m.position, 30); const x = tgt ? clamp(tgt.pos.x, -7, 7) : 0; m.position.x = damp(m.position.x, x, 1.6, dt); m.position.z = dir * (-20 + ((o.t % 3.2) / 3.2) * 40); m.position.y = Math.abs(Math.sin(o.t * 20)) * 0.04; for (const c of [...this.clowns]) if (Math.abs(c.pos.x - m.position.x) < 1.6 && Math.abs(c.pos.z - m.position.z) < 2.3 && c.pos.y < 2.5) this.damage(c, c.type === 'boss' ? 30 : 500, { at: m.position, label: 'ZAMBONIED' }); return o.t < 12.8; } });
  }
  vmat() { return (this._vm ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 })); }
  goose() {
    UI.banner('THE GOOSE', 'Has arrived', 'teal'); const g = merge([P(S(0.6, 20, 14), '#fdfdfd', { p: [0, 0.95, 0], s: [0.85, 0.8, 1.35] }), P(K(0.3, 0.6, 10), '#fdfdfd', { p: [0, 1.15, -0.95], r: [-1.9, 0, 0] }), P(Cap(0.15, 0.95), '#fdfdfd', { p: [0, 1.7, 0.72], r: [0.12, 0, 0] }), P(S(0.23), '#fdfdfd', { p: [0, 2.32, 0.82], s: [0.9, 0.9, 1.15] }), P(K(0.12, 0.38, 10), '#ff8c1a', { p: [0, 2.28, 1.2], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.6] }), ...[-1, 1].flatMap((x) => [P(S(0.04), '#111', { p: [x * 0.17, 2.4, 0.94] }), P(B(0.12, 0.03, 0.04), '#111', { p: [x * 0.14, 2.48, 0.97], r: [0, 0, x * -0.5] }), P(S(0.5), '#e9eef5', { p: [x * 0.45, 1.05, -0.1], s: [0.25, 0.6, 1.2] }), P(C(0.045, 0.045, 0.5, 6), '#ff8c1a', { p: [x * 0.22, 0.25, 0] }), P(B(0.26, 0.05, 0.4), '#ff8c1a', { p: [x * 0.22, 0.03, 0.1] })]), P(T(0.17, 0.05, 6, 16), '#ff2e63', { p: [0, 1.4, 0.68], r: [Math.PI / 2, 0, 0] })]);
    const m = new THREE.Mesh(g, this.vmat()); m.castShadow = true; m.scale.setScalar(1.35); m.position.set(0, 22, 0); this.scene.add(m); this.audio.sfx('goose'); this.streakObjs.push({ m, t: 0, cd: 0, up: (o, dt) => { if (o.t < 0.9) { m.position.y = Math.max(0, 22 - o.t * o.t * 27); if (m.position.y <= 0 && !o.land) { o.land = 1; this.boom(new V3(0, 0.3, 0), 6, 220); } return true; } const c = this.near(m.position, 40); if (c) { const dx = c.pos.x - m.position.x, dz = c.pos.z - m.position.z, l = Math.hypot(dx, dz) || 1; m.rotation.y += angDiff(m.rotation.y, Math.atan2(dx, dz)) * 0.2; if (l > 1.5) { m.position.x += (dx / l) * 10 * dt; m.position.z += (dz / l) * 10 * dt; } o.cd -= dt; if (l < 2.6 && o.cd <= 0) { o.cd = 0.35; this.damage(c, 160, { at: m.position, label: 'GOOSED' }); this.audio.sfx('goose', { rate: rnd(0.8, 1.2) }); } } m.position.y = Math.abs(Math.sin(o.t * 12)) * 0.25; m.rotation.z = Math.sin(o.t * 12) * 0.1; if (o.t > 18) m.position.y = (o.t - 18) ** 2 * 14; return o.t < 20; } });
  }
  rain(kind) {
    if (kind === 'ball') { const by = this.credit, ghost = !!this.ghostFx; for (let i = 0; i < 26; i++) setTimeout(() => { if (this.state !== 'play') return; const c = Math.random() < 0.6 && pick(this.clowns), m = new THREE.Mesh(this.ball.mesh.geometry, this.ball.mesh.material); m.scale.setScalar(2); m.position.set(c ? c.pos.x + rnd(-1, 1) : rnd(-8, 8), 15, c ? c.pos.z + rnd(-1, 1) : rnd(-14, 14)); this.scene.add(m); this.shots.push({ m, v: new V3(0, -16, 0), mine: true, life: 4, dmg: 130, r: 3.2, by, ghost }); }, i * 170); return; }
    const geo = (this.rainG ||= {})[kind] ||= (RAIN[kind] || RAIN.duck)();
    const snd = kind === 'duck' ? 'duck' : kind === 'milk' ? 'moo' : 'squeak'; this.audio.sfx(snd); for (let i = 0; i < 40 && this.ducks.length < 90; i++) { const m = new THREE.Mesh(geo, this.vmat()); m.position.set(rnd(-9, 9), rnd(9, 24), rnd(-15, 15)); m.rotation.y = rnd(6.28); this.scene.add(m); this.ducks.push({ m, snd, v: 0, life: rnd(8, 14), q: 0 }); }
  }
  updateChaos(dt) {
    this.ghostFx = this.isClient();
    for (let i = this.streakObjs.length - 1; i >= 0; i--) { const o = this.streakObjs[i]; o.t += dt; this.credit = o.by; if (!o.up(o, dt)) { this.scene.remove(o.m); this.streakObjs.splice(i, 1); } }
    for (let i = this.ducks.length - 1; i >= 0; i--) { const d = this.ducks[i]; d.life -= dt; d.v -= 14 * this.gk * dt; d.m.position.y += d.v * dt; if (d.m.position.y < 0) { d.m.position.y = 0; if (d.v < -4 && Math.random() < 0.3) this.sfxAt(pick([d.snd, 'squeak']), d.m.position, 0.5, rnd(0.8, 1.4)); if (d.v < -6) for (const c of this.clowns) if (Math.hypot(c.pos.x - d.m.position.x, c.pos.z - d.m.position.z) < 0.9) { this.damage(c, 45, { at: d.m.position, label: 'DUCKED' }); break; } d.v = d.v < -1.5 ? -d.v * 0.45 : 0; } if (d.life < 0.5) d.m.scale.setScalar(Math.max(0.01, d.life * 2)); if (d.life <= 0) { this.scene.remove(d.m); this.ducks.splice(i, 1); } }
    this.ghostFx = false; this.credit = undefined; if (this.boss || this.mode !== 'match' || this.isClient()) return; this.modT -= dt; if (this.modT <= 0) { if (this.mod) { this.mod = null; this.modT = rnd(18, 28); } else { const m = pick(MODS.filter((x) => x.id !== this.lastMod && !(this.net.on && x.id === 'bullettime'))); this.mod = this.lastMod = m.id; this.modT = m.dur || 11; UI.banner(m.name, m.sub, 'teal', 2.6); this.audio.sfx('horn'); this.arena.setJumbotronText?.(m.name); if (m.id === 'ducks') { this.rain('duck'); setTimeout(() => this.state === 'play' && this.rain('duck'), 1800); } if (m.id === 'bullettime') this.slowmo(5); } }
  }
  bossSlam(c) { this.sendAll({ t: 'slam', p: c.pos.toArray(), w: c.d.name }); this.slamFx(c.pos.clone(), c.d.name); }
  bossSummon(c) { this.audio.sfx('horn', { rate: 0.7 }); UI.add('CLOWN CAR INCOMING', 'r'); this.clownCar(); }
  clownCar() {
    const sd = Math.random() < 0.5 ? -1 : 1, g = merge([P(S(0.9, 18, 12), '#ff2e63', { p: [0, 0.75, 0], s: [0.85, 0.6, 1.25] }), P(S(0.62, 16, 12), '#ffd23f', { p: [0, 1.25, -0.05], s: [0.95, 0.85, 1] }), P(S(0.6, 16, 12), '#1b2440', { p: [0, 1.27, 0.06], s: [0.9, 0.7, 1] }), P(S(0.16), '#ff1f3d', { p: [0, 0.8, 1.15] }), ...[-1, 1].flatMap((x) => [P(S(0.14), '#fff8c0', { p: [x * 0.45, 0.85, 0.98] }), ...[-1, 1].map((z) => P(C(0.27, 0.27, 0.18, 16), '#15151b', { p: [x * 0.72, 0.27, z * 0.65], r: [0, 0, 1.571] }))])]), m = new THREE.Mesh(g, this.vmat()); m.castShadow = true; m.scale.setScalar(1.25); m.position.set(sd * 20, 0, rnd(-6, 2)); m.rotation.y = -sd * 1.571; this.scene.add(m); this.audio.sfx('horn');
    this.streakObjs.push({ m, t: 0, n: 0, up: (o, dt) => { if (o.t < 1.4) m.position.x = sd * lerp(20, 8.5, 1 - (1 - o.t / 1.4) ** 2); m.scale.y = 1.25 + Math.sin(o.t * 18) * 0.05; if (o.t > 1.5 && o.n < 5 && o.t > 1.5 + o.n * 0.3) { o.n++; if (this.clowns.length < 16) { const c = this.spawn(pick(['grunt', 'grunt', 'wheelie', 'juggler']), new V3(m.position.x - sd * 1.2, 0, m.position.z)); c.yv = 6; c.kick.set(-sd * rnd(5, 11), 0, rnd(-6, 6)); this.sfxAt('honk', m.position, 0.7, rnd(0.8, 1.4)); } } if (o.t > 3.6) m.position.x += sd * 14 * dt; return o.t < 5; } });
  }
  spawn(type, pos) { const c = new Clown(this, type, pos); this.clowns.push(c);this.mad?.spawn(c); return c; }
  director(dt) {
    if(this.mad?.apoc?.mode>=17)return;
    const q = this.quarter, k = this.ramp('count'), cap = this.mode === 'versus' ? 4 : Math.max(2, Math.round(Math.min(16, 3 + this.rampT() * 3) * this.diff.count * (this.boss ? 0.55 : 1) * (1 + (this.np() - 1) * 0.35))); this.spawnT -= dt; if (this.spawnT > 0 || this.clowns.length >= cap) return; this.spawnT = rnd(0.8, 1.7) / k / this.diff.count;
    const type = this.pickType(this.types());
    const sp = this.arena.spawns, p = this.player.pos; let s = pick(sp); for (let i = 0; i < 5 && Math.hypot(s.x - p.x, s.z - p.z) < 7; i++) s = pick(sp); this.introduce(type); this.spawn(type, new V3(s.x + rnd(-0.7, 0.7), 0, s.z + rnd(-0.7, 0.7))); if (q > 0 && !this.boss && this.mode === 'match' && Math.random() < 0.04) this.clownCar();
  }
  spawnBoss() { this.bossOut = true; this.boss = this.spawn('boss', new V3(0, 0, -9)); this.boss.pos.y = 18; this.boss.yv = -4; this.mod = null; if(this.mad)return; this.tell('GRANDMASTER GIGGLES', 'Score baskets to break his spirit', 'red', 3.4); this.banter('boss'); this.audio.playMusic('boss'); this.audio.sfx('laugh', { rate: 0.55 }); this.audio.sfx('thunder'); }

  // ---------- player ----------
  updatePlayer(dt) {
    const p = this.player, I = this.input; if (p.hp <= 0) { if(this.mad?.me.out)return;if (this.downed) return this.zDown(dt); p.eye = damp(p.eye, 0.35, 5, dt); this.deadT -= dt; if (this.deadT <= 0) { if (this.lives < 0 && !this.net.on) return this.gameOver(false); p.hp = p.max; p.slam = false; if (this.mode === 'versus') p.pos.set(rnd(-7, 7), 0, rnd(3, 14)); else p.pos.set(0, 0, 6); p.vel.set(0, 0, 0); this.grace = this.time + 2; if (!this.isClient()) for (const c of [...this.clowns]) if (c.type !== 'boss' && Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z) < 5) this.killClown(c, { silent: true }); this.fx.ring(p.pos, 6, '#2ee6d6'); } return; }
    const s = 0.0021 * this.save.sens * lerp(1, 0.55, p.ads); if (!this.wheelOn) { p.yaw -= I.dx * s; p.pitch = clamp(p.pitch - I.dy * s * (this.save.invert ? -1 : 1), -1.5, 1.5); } this.tickMoves(dt); if (this.dunk) return this.updateDunk(dt); if (this.hang > 0 && this.hangOn(dt)) return;
    const [mx, my] = I.move(), spd = (1 + 0.1 * (this.up.speed || 0))*(this.mad?.speed()??1)*(this.perks?.has('clutch_boost') && this.clock <= 20 && !this.boss ? 1.25 : 1), sprint = I.down('sprint') && my > 0.2 && p.ads < 0.3 && this.charge < 0, sn = Math.sin(p.yaw), cs = Math.cos(p.yaw); let v = (sprint ? 8.2 : 5.6) * spd * (this.pw.speed > 0 ? 1.4 : 1) * lerp(1, 0.6, p.ads) * (this.charge >= 0 ? 0.55 : 1); if(p.snared>0){p.snared-=dt;v*=.25;} const wx = mx * cs - my * sn, wz = -mx * sn - my * cs;
    if (I.hit('slide') && p.ground && this.holding && this.charge < 0) this.ballMove(mx, my); else if (I.hit('slide') && p.ground && Math.hypot(p.vel.x, p.vel.z) > 4 && p.slide <= 0) { p.slide = 0.75; const l = Math.hypot(p.vel.x, p.vel.z); p.vel.x *= (12.5 * spd) / l; p.vel.z *= (12.5 * spd) / l; this.audio.sfx('swish', { rate: 0.5, gain: 0.5 }); }
    if (p.slide > 0) { p.slide -= dt; p.vel.x *= Math.exp(-1.5 * dt); p.vel.z *= Math.exp(-1.5 * dt); for (const c of [...this.clowns]) if (!c.slid && c.type !== 'boss' && Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z) < 1.2 && c.pos.y < 1) { c.slid = true; c.stun = 1.3; this.damage(c, 40, { at: p.pos, label: 'ANKLE BREAKER' }); this.audio.sfx('boing'); } } else { const a = this.mad?.apoc?.s.seats[0]===this.net.id ? (I.down('slide')?9:2.35) : p.move > 0 ? 1.5 : p.ground ? 12*(this.arena.terrain?.friction??1) : 5; p.vel.x = damp(p.vel.x, wx * v, a, dt); p.vel.z = damp(p.vel.z, wz * v, a, dt); }
    p.air = p.ground ? 0 : (p.air || 0) + dt; p.jb = I.hit('jump') ? 0.14 : (p.jb || 0) - dt; if (p.jb > 0 && (I.hit('jump') || p.ground) && this.jump()) p.jb = 0;
    if (I.hit('slide') && !p.ground && !p.slam && p.pos.y > 0.9) { p.slam = true; p.vel.set(p.vel.x * 0.3, -22, p.vel.z * 0.3); this.audio.sfx('swish', { rate: 0.5 }); }
    p.vel.y -= (this.gk < 0.8 ? 10 : 19) * (this.mod === 'lowgrav' ? 0.45 : 1) * dt; this.stomp(); const fy = this.floorAt(p.pos.x, p.pos.z, p.pos.y); p.pos.addScaledVector(p.vel, dt);
    if (p.pos.y <= fy && p.vel.y <= 0) { const fell = !p.ground, v0 = p.vel.y; p.pos.y = fy; p.vel.y = 0; p.ground = true; p.jumps = 0; if (fell && v0 < -4) { this.audio.sfx('land', { gain: 0.6 }); p.dip = 0.12; } if (p.slam) this.slamLand(); this.arc?.land?.(this, p); } else if (p.ground && p.pos.y > fy + 0.06) p.ground = false; this.updatePads(dt); this.arena.terrain?.move(p,dt);
    if(this.mad){
      this.mad.wild.wall(p.pos,.34)
      this.arena.terrain.plan.confine(p.pos,p.vel)
    }else{p.pos.x = clamp(p.pos.x, -10.6, 10.6); p.pos.z = clamp(p.pos.z, -17.4, 17.4);} for (const h of HOOPS) { const dx = p.pos.x, dz = p.pos.z - (h.z + h.side * 2.6), l = Math.hypot(dx, dz); if (l < 0.95 && l > 1e-5 && p.pos.y<3.6) { p.pos.x += (dx / l) * (0.95 - l); p.pos.z += (dz / l) * (0.95 - l); } }
    for (const c of this.clowns) { const dx = p.pos.x - c.pos.x, dz = p.pos.z - c.pos.z, l = Math.hypot(dx, dz) || 1, m = c.r + 0.35; if (l < m && c.pos.y < 1.5 && p.pos.y < c.d.h) { p.pos.x += (dx / l) * (m - l) * 0.6; p.pos.z += (dz / l) * (m - l) * 0.6; } }
    const mv = Math.hypot(p.vel.x, p.vel.z), ob = p.bob; if (p.ground && p.slide <= 0) p.bob += mv * dt * 1.55; if (Math.floor(ob / Math.PI) !== Math.floor(p.bob / Math.PI)) this.audio.sfx('step', { gain: 0.35, rate: rnd(0.9, 1.1) }); p.moving = clamp(mv / 8); p.dip = damp(p.dip || 0, 0, 9, dt); p.sprint = damp(p.sprint, sprint && mv > 5 && !this.holding ? 1 : 0, 10, dt); p.eye = damp(p.eye, p.slide > 0 ? 0.85 : 1.7, 13, dt); this.hurtT += dt; if (this.hurtT > Math.min(4.5, 2.4 + this.rampT() * 0.6)) p.hp = Math.min(p.max, p.hp + 22 * dt); this.actions(dt, sprint);
  }
  actions(dt, sprint) {
    const p = this.player, I = this.input, g = GUNS[this.gun]; this.fcd -= dt; this.whCd -= dt; if (this.rl > 0 && (this.rl -= dt) <= 0) { this.rl = 0; this.ammo[this.gun] = g.mag; } for (let i = 0; i < GUNS.length; i++) if (I.hit('w' + i)) this.selectGun(i); if (I.wheel || I.hit('swap')) { const d = I.wheel < 0 ? -1 : 1; let i = this.gun; if (this.holding) this.dropBall(); else { do i = (i + d + GUNS.length) % GUNS.length; while (!this.owned[i]); this.selectGun(i); } }
    if (I.hit('pause')) return this.pause(); const crew = this.net.on && this.net.bench.teamPlay; if (I.hit('inspect') || (!crew && I.hit('tactics'))) { this.vm.inspect(); this.audio.sfx('swap', { rate: 1.35, gain: 0.5 }); } if (I.hit('streak')) this.useStreak(); if (I.hit('dunk') || (this.holding && I.hit('reload'))) { if (this.holding) { if (this.goDunk()) return; } else if (this.tryAlleyOopCatch()) return; else UI.add('GRAB THE BALL FIRST'); } else if (I.hit('reload')) this.reload();
    const st = this.mode === 'zombies' && !this.holding && this.z?.near, mc = this.machineNear(); if (I.hit('use') && st) this.zBuy(st); else if (I.hit('use') && mc) this.feedMachine(); else if (I.hit('use')) { if (this.holding) this.dropBall(); else if (this.stealable()) this.steal(this.stealable()); else if (this.ball.state === 'free' && this.ball.pos.distanceTo(p.pos) < 4.5) this.pickup(); } if (I.hit('whistle') && !this.holding) { if (this.whCd <= 0 && !this.ball.carrier) { this.whCd = 7; this.audio.sfx('whistle'); if (this.isClient()) this.net.send({ t: 'whistle' }); else if (this.ball.state !== 'held') { this.ball.state = 'return'; this.ball.ret = this.ball.by = null; this.ball.life = 1.6; } } else this.audio.sfx('denied'); }
    if ((I.hit('lastGun') || (!crew && I.hit('rally'))) && !this.holding && this.owned[this.prevGun] && this.prevGun !== this.gun) this.selectGun(this.prevGun);
    const wantWheel = I.down('wheel') && !this.holding && !this.mad?.orbit;
    if (wantWheel) {
      if (!this.wheelOn) { this.wheelOn = true; this.wheelSlow = !this.net.on; this.wx = 0; this.wy = 0; this.wheelHover = this.gun; }
      this.wx = clamp(this.wx + I.dx, -180, 180); this.wy = clamp(this.wy + I.dy, -180, 180);
      if (Math.hypot(this.wx, this.wy) > 18) {
        const ang = Math.atan2(this.wy, this.wx);
        const avail = GUNS.map((_, i) => i).filter((i) => this.owned[i]);
        const std = avail.filter((i) => !GUNS[i].court), spec = avail.filter((i) => GUNS[i].court);
        let best = this.wheelHover, bd = 99;
        const scan = (list, a0, a1) => list.forEach((idx, n) => { const deg = a0 + (list.length === 1 ? 0.5 : n / (list.length - 1)) * (a1 - a0); const diff = Math.abs(angDiff(ang, (deg * Math.PI) / 180)); if (diff < bd) { bd = diff; best = idx; } });
        scan(std, 125, 235); scan(spec, -65, 65);
        this.wheelHover = best;
      }
      UI.wheel(true, this.owned, this.gun, this.wheelHover, this.ammo, GUNS);
    } else if (this.wheelOn) {
      if (this.wheelHover >= 0 && this.owned[this.wheelHover] && this.wheelHover !== this.gun) this.selectGun(this.wheelHover);
      this.wheelOn = false; this.wheelSlow = false; UI.wheel(false);
    }
    if (this.holding) {
      this.arena.terrain?.plan.confine(p.pos,p.vel);
      p.ads = damp(p.ads, 0, 12, dt); if (this.needUp && !I.down('fire') && !I.down('alt')) this.needUp = false; if (!this.needUp) { if (I.hit('alt')) return this.alleyOopLob(); if (I.hit('fire') && this.charge < 0) { if (!this.tryDunk()) this.charge = 0; } } if (this.charge >= 0) { this.charge += dt * 1.12; if (!this.greenPinged && Math.abs(this.charge - 0.8) <= this.greenW()) { this.greenPinged = true; this.audio.sfx('ping', { gain: 0.7 }); } if (!I.down('fire') || this.charge >= 1.15) { this.greenPinged = false; if (this.charge < 0.2) return this.pumpFake(); return this.shoot(this.charge); } } else { this.greenPinged = false; }
    } else { this.greenPinged = false; p.ads = damp(p.ads, I.down('alt') && !sprint ? 1 : 0, 14, dt); if (!this.wheelOn && (I.hit('fire') || (g.auto || this.input.touch) && I.down('fire')) && this.fcd <= 0 && p.sprint < 0.75) this.fireGun(); else if (!this.wheelOn && g.auto && I.hit('fire') && this.ammo[this.gun] <= 0) this.reload(); }
    const near = !this.holding && this.ball.state === 'free' && this.ball.pos.distanceTo(p.pos) < 4.5; let pr = near && !I.touch ? I.label('use') + '  grab ball' : ''; if (I.ever && !I.locked && !I.touch && !I.pad) pr = 'Click to take aim'; if (mc) pr = `${I.touch ? 'BALL' : I.label('use')}  FEED THE ODD MACHINE  ${this.machPrice} tokens`; if (this.stealable()) pr = (I.touch ? 'BALL' : I.label('use')) + '  STEAL IT'; if (this.holding && !this.dunk && this.charge < 0 && this.hoopDist() < this.dunkRange()) pr = `${I.touch ? 'LOAD' : I.pad ? I.label('reload') : 'F'}  DUNK`; if (st) pr = this.stOwned(st.d) ? `${st.d.name}  yours` : `${I.touch ? 'BALL' : I.label('use')}  ${st.d.name}  $${this.stPrice(st.d)}`; UI.prompt(pr);
    UI.meter(this.holding && this.charge >= 0, this.charge, 0.8, this.greenW()); UI.cross(g.spread * lerp(1, 0.35, p.ads) * (1 + p.moving) + this.vm.kick * 0.03, this.holding, p.ads > 0.6);
  }

  // ---------- cutscenes ----------
  playEgg(e, from) {
    this.eggFrom = from; this.state = 'cut'; this.track('egg', { id: e.id }); this.input.active = false; UI.show('none'); this.audio.playMusic(null); $('fade').classList.add('on'); if (!this.save.seen.includes(e.id)) { this.save.seen.push(e.id); this.persist(); }
    setTimeout(() => { const o = e.build({ THREE, audio: this.audio, aspect: innerWidth / innerHeight, quality: this.quality }); realizeTree(o.scene); this.egg = { e, o, t: 0 }; this.grade.uniforms.dead.value = 0; this.r.toneMappingExposure = 0.98; if (!o.scene.environment) { o.scene.environment = this.roomEnv; o.scene.environmentIntensity = 0.3; } o.camera.aspect = innerWidth / innerHeight; o.camera.updateProjectionMatrix(); this.rp.scene = o.scene; this.rp.camera = o.camera; $('cutT').textContent = e.title; $('cutT').style.opacity = 1; $('cutC').textContent = ''; $('cut').classList.add('on'); $('fade').classList.remove('on'); this.last = performance.now(); }, 320);
  }
  endEgg() {
    if (!this.egg || this.egg.end) return; const { o } = this.egg; this.egg.end = true; $('fade').classList.add('on');
    setTimeout(() => { o.dispose(); this.egg = null; if (this.mode === 'zombies' && this.eggFrom !== 'theatre') { this.grade.uniforms.dead.value = 1; this.r.toneMappingExposure = 0.86; } this.rp.scene = this.scene; this.rp.camera = this.cam; $('cut').classList.remove('on'); $('fade').classList.remove('on'); if (this.eggFrom === 'theatre') { this.state = 'menu'; this.audio.playMusic('menu'); this.theatre(); } else { this.audio.playMusic(this.boss ? 'boss' : this.mode === 'zombies' ? 'moon' : this.meta.music || this.arenaId); this.grace = this.time + 1.5; if (!document.hasFocus()) { this.state = 'play'; this.pause(); } else this.resume(); } }, 300);
  }

  // ---------- frame ----------
  frame(now) {
    const raw = Math.max(0, Math.min(0.1, (now - this.last) / 1000)); this.last = now; if (this.manual) return;
    // A room handshake and the garage preview should not compete with the
    // full arena behind an open dialog. Keep inputs and the room clock live.
    const covered=(this.state==='menu'||this.state==='over')&&(document.body.dataset.screen==='lobby'||$('festival')?.open||$('reel20')?.open);
    if (!covered) {
      if (this.frameBudget && !document.hidden && raw > 0 && !this.mad?.orbit && this.frameBudget.sample(raw)) {
        this.frameBudget.apply(this);
        surfaceDetail(this.frameBudget.reduced);
      }
      if(this.state!=='over'||!this.mad?.orbit?.q?.booked)this.adapt(raw);
    }
    // Double Booked subdivides elapsed time into fixed 60 Hz steps.
    // A missed frame can catch up without lengthening the shot clock.
    this.step(this.mad?.orbit?.q?.booked ? raw : Math.min(raw, 0.05));
    if(covered&&this.coveredAt===this.canvas.width+'x'+this.canvas.height)return;
    this.render();
    this.coveredAt=covered?this.canvas.width+'x'+this.canvas.height:null;
  }
  adapt(raw) { if (document.hidden || raw <= 0) return; this.ftAvg = lerp(this.ftAvg, raw * 1000, 0.05); this.adT = (this.adT || 0) + raw; if (this.adT > 1.5) { this.adT = 0; const o = this.pr; if (this.ftAvg > 23) this.pr = Math.max(0.55, this.pr * 0.85); else if (this.ftAvg < 14.5 && this.pr < this.prMax) this.pr = Math.min(this.frameBudget?.reduced ? Math.min(0.8,this.prMax) : this.prMax, this.pr * 1.08); if (Math.abs(o - this.pr) > 0.01) this.resize(); } }
  step(dt) {
    this.t += dt; this.tick = (this.tick || 0) + 1; UI.tick(dt); this.lineT -= dt; const I = this.input; I.poll(dt); if (this.state !== 'play' || this.paused) this.menuNav();
    if (this.state === 'cut') { if (this.egg && !this.egg.end) { const g = this.egg; g.t += dt; g.o.update(g.t, dt); const c = g.o.captions?.find((x) => g.t >= x.t && g.t < x.t + x.dur); const tx = c ? c.text : ''; if ($('cutC').textContent !== tx) $('cutC').textContent = tx; if (g.t > 4) $('cutT').style.opacity = 0; if (g.t >= g.e.duration) this.endEgg(); } I.end(); return; }
    if (this.state === 'menu' || this.state === 'over' || this.state === 'shop' || this.state === 'load') { const a = this.t * 0.1; this.cam.position.set(-1.5 + Math.sin(a) * 1.8, 1.9 + Math.sin(a * 1.7) * 0.25, 5.6); this.cam.rotation.set(0.0, -0.32 + Math.sin(a) * 0.12, 0); this.cast?.forEach((c, i) => { c.root.rotation.y = -0.35 + Math.sin(this.t + i) * 0.25; if (c.menuJump > 0) { c.menuJump = Math.max(0, c.menuJump - dt * 2.2); c.root.position.y = Math.sin(c.menuJump * Math.PI) * 1.4; } else c.root.position.y = 0; poseClown(c, { mode: 'dance', t: this.t, beat: this.t * 6.5 + i * 0.5 }, dt); }); if (this.cast) this.ball.step(dt, 9.8, { bounce() {}, rim() {}, score() {} }), this.ball.pos.y < 0.2 && (this.ball.vel.y = 5); this.ball.halo.visible = false; this.vm.root.visible = false; if (this.state === 'menu') { if ((this.menuShowT -= dt) <= 0 && !this.save.calm) { this.menuShowT = 8.5; this.spectacle?.launchFireworks(1); } if ((this.menuJumboT -= dt) <= 0) { this.menuJumboT = 5.5; const msgs = ['TONIGHT: YOU VS GIGGLES', '19 FORGED PERMITS. ONE DEED.', 'HONK THE WHYMANIA LOGO', 'S-RANK? TRY SSS: WHYMANIA!']; this.arena?.setJumbotronText?.(msgs[this.menuJumboIdx++ % msgs.length]); } } this.arena.update(this.t, dt, { intensity: 0.6 }); this.fx.update(dt); this.spectacle?.update(dt); I.end(); return; }
    if (this.state === 'pause') { I.end(); return; }
    // T and Y direct the bots when any are on your side. Otherwise they are weapon keys.
    const crew=this.net.on&&(this.net.bench.teamPlay||!!this.mad?.orbit);
    if(this.state==='play'&&!this.paused&&crew){
      if(I.hit('rally')&&this.net.bench.call()&&!this.mad?.orbit)UI.add(this.net.bench.es?'Refuerzos en camino':'Backup called','t')
      if(I.hit('tactics')){const order=this.net.bench.next();if(order&&!this.mad?.orbit)UI.add('BOT • '+order,'t')}
    }
    if(this.state==='play'&&this.mad?.orbit){this.mad.orbit.tick(dt);I.end();return}
    const rdt = dt; this.slow = Math.max(0, this.slow - rdt); this.ts = damp(this.ts, this.wheelSlow ? 0.25 : this.slow > 0 ? 0.32 : 1, 9, rdt); dt *= this.ts; if (this.hs > 0) { this.hs -= rdt; dt *= 0.12; } this.time += dt; this.recentT = (this.recentT || 0) - dt; this.vm.root.visible = this.player.hp > 0;
    if (this.state === 'play') {
      if (!this.mad && this.eggT > 0 && !this.dunk && (this.eggT -= rdt) <= 0) { this.eggT = 0; const e = this.eggQ.pop(); this.eggQ.length = 0; if (e) { this.charge = -1; return this.playEgg(e, 'play'); } }
      this.updatePlayer(dt * (this.slow > 0 ? 1.35 : 1)); if (this.state !== 'play') { I.end(); return; } this.mad?.update(dt);if(this.state==='play')this.stepMode(dt);
      if (this.state !== 'play') { I.end(); return; }
      if (this.fire > 0) this.fire -= dt; if (this.heat > 0 && (this.heatT -= dt) <= 0) { this.heat--; this.heatT = 9; } if (this.boss) UI.boss(this.boss.d.name, this.boss.hp / this.boss.max);
    } else if (this.state === 'ending') { this.endT -= rdt; if (this.endT <= 0) return this.afterQuarter(); }
    for (const c of [...this.clowns]) if (!c.dead) { tickCourt(this,c,dt); if(!c.dead) c.update(dt*(this.mad?.tempo(c)??1), this.time); if(!c.dead && c.type !== 'boss' && !this.isClient() && (c.yv > 0 || c.airMail > 0 || c.kick.lengthSq() > 25) && Math.hypot(c.pos.x, c.pos.z + 13.2) < 1.25 && Math.abs(c.pos.y + 0.9 - RIM_Y) < 1.35) { this.killClown(c, { label: 'CLOWN BUCKET' }); this.rimShow(0, false); this.scored(3, 'CLOWN BUCKET', 65); this.spectacle?.launchFireworks(1); this.spectacle?.swishBurst?.(new V3(0, RIM_Y, -13.2), '#ffd23f'); this.addStyle('CLOWNBUCKET', 160, 'CLOWN BUCKET'); this.juice?.spawnFloat(new V3(0, RIM_Y, -13.2), '+3 CLOWN BUCKET!', 'big'); this.banter('clownBucket'); } if(!c.dead)c.hero?.pose(this.mad); } if (this.followLine && (this.followLine.t -= rdt) <= 0) { const fl = this.followLine.text; this.followLine = null; this.line(fl, true); } this.style?.tick(rdt); this.updateGore(dt); this.updateShots(dt); this.placeCam(rdt); this.mad?.apoc?.shot(this.cam); this.updateBall(dt); this.fx.update(dt, this.gk); this.juice?.update(rdt); this.spectacle?.update(rdt); this.contacts(this); this.hoops.forEach((h) => h.tick(dt, this.t, this.ball.pos)); this.arena.update(this.t, dt, { intensity: clamp(this.clowns.length / 12 + this.heat * 0.1) }); this.net.tick(rdt); this.audio.setIntensity(clamp(this.clowns.length / 10 + (this.boss ? 0.5 : 0) + this.heat * 0.08));
    const p = this.player; this.vm.update(rdt, { overdrive: this.fire > 0 ? 1 : (this.style?.tier >= 4 ? 0.65 : 0), empty:!this.ammo[this.gun] && this.fire<=0 && !this.pw.ammo, dx: I.dx, dy: I.dy, bob: p.bob, move: p.moving || 0, ads: p.ads, sprint: p.sprint, reload: this.rl > 0 ? this.rl / this.rlMax : 0, ball: this.holding, dr: this.dr, charge: this.charge >= 0 ? clamp(this.charge) : 0 }); if (this.tick % 2 === 0) { this.refreshHud(); UI.radar(this); UI.style(this.style?.current()); } I.end();
  }
  /** Clock, spawns and rules for whichever mode is running. */
  stepMode(dt) {
    this.updatePower(dt); this.updateFun(dt); this.updateWeekly(dt); this.updateTokens(dt); if (this.isClient()) this.ballHandoff(); const cl = this.isClient(), c = Math.ceil(this.clock);
    if (this.mode === 'zombies') { if (!cl) { this.zDirector(dt); if (this.net.on && this.zAllDown()) return this.gameOver(false); } this.zLocal(dt); this.updateChaos(dt); return; }
    if (this.arc) { this.el += dt; if (this.arc.time) this.clock -= dt; this.arc.step(this, dt); this.updateChaos(dt); if (this.arc.time && this.clock <= 0 && this.state === 'play') this.endQuarter(); return; }
    if (this.buzzerHold) {
      this.buzzerT -= dt;
      if (this.buzzerDone) { if (this.buzzerT <= 0) { this.buzzerHold = false; this.buzzerDone = false; this.endQuarter(); } this.updateChaos(dt); return; }
      if (this.buzzerT <= 0 || this.ball.state !== 'shot' || !this.ball.shot || this.ball.shot.done) { this.buzzerHold = false; this.endQuarter(); }
      this.updateChaos(dt);
      return;
    }
    if (!cl && !this.boss) this.clock -= dt;
    if (this.mode === 'match' && this.quarter >= 3 && !this.boss && this.clock <= 15 && this.clock > 0) {
      this.clutch = true; UI.clutch(true);
      if (!this.clutchAnnounced) { this.clutchAnnounced = true; UI.banner('CLUTCH TIME', 'Final 15 seconds. Baskets count double.', 'red', 2.4); this.banter('clutch'); this.arena.setJumbotronText?.('CLUTCH TIME 2X'); }
      if (c <= 10 && c < this.lastCount && c > 0) this.audio.sfx('clutch_tick');
    } else if (this.clutch && !this.buzzerHold) { this.clutch = false; UI.clutch(false); }
    if (c <= 5 && c < this.lastCount && c > 0) this.audio.sfx('click', { rate: 0.7 }); this.lastCount = c;
    if (!cl) { if (this.mode === 'match' && this.quarter % 4 === 3 && !this.bossOut && this.clock < 55) this.spawnBoss(); if (this.clock <= 0) { if (this.mode === 'match' && this.ball.state === 'shot' && this.ball.shot && !this.ball.shot.done) { this.clock = 0; this.buzzerHold = true; this.buzzerT = 3.2; UI.add('SHOT IN THE AIR!', 'g'); if (!this.net.on) this.slow = Math.max(this.slow, 0.8); } else this.endQuarter(); } if(!this.mad||this.mode!=='versus')this.director(dt); } this.updateChaos(dt);
  }
  placeCam(dt) {
    const p = this.player, c = this.cam; this.shk = Math.max(0, this.shk - dt * 1.9); const s = this.shk * this.shk, t = this.t * 38, b = this.save.calm ? 0.3 : 1; c.position.set(p.pos.x, p.pos.y + p.eye*(this.mad?.bigPlayer?1.6:this.mad?.rule===6?.65:1) - Math.abs(Math.sin(p.bob)) * 0.045 * (p.moving || 0) * b - (p.dip || 0), p.pos.z); c.rotation.set(p.pitch + Math.sin(t) * 0.035 * s, p.yaw + Math.sin(t * 1.3) * 0.035 * s, Math.sin(t * 0.9) * 0.045 * s + (p.hp <= 0 ? 0.7 : p.slide > 0 ? 0.06 : 0) + (p.roll || 0) * 0.3 * b); const f = (this.mad?.zoom||0)+lerp(this.save.fov, GUNS[this.gun].zoom || this.save.fov * 0.68, p.ads) + p.sprint * 6 + (this.dunk ? 12 : 0); if (Math.abs(c.fov - f) > 0.05) { c.fov = f; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  render() {
    // Loading and the results card cover the entire canvas. Avoid compiling
    // a second, unrelated arena behind the card while peers are finishing.
    if(this.state==='load'&&isBooked(this.tourConfig?.league?.mode))return;
    if(this.state==='over'&&this.mad?.orbit?.q?.booked){this.mad.orbit.replay?.draw();return}
    if(this.mad?.orbit&&(this.state==='play'||this.state==='pause'&&this.mad.orbit.q?.booked)){this.mad.orbit.draw();return} const u = this.grade.uniforms, cut = this.state === 'cut' && this.egg; this.hurtV = Math.max(0, this.hurtV - 0.02); u.time.value = this.t % 100; u.real.value = this.save.look === 'cartoon' ? 0 : 1; const low = this.state === 'play' && this.player.hp < this.player.max * 0.35 ? 0.4 + Math.sin(this.t * 6) * 0.12 : 0; u.hurt.value = cut ? 0 : Math.max(this.hurtV, low); u.slow.value = cut ? 0 : clamp(1 - this.ts); u.fire.value = cut || this.state !== 'play' || this.save.calm ? 0 : clamp(this.fire); u.gold.value = cut || this.state !== 'play' ? 0 : (this.goldV || 0) * 0.8; u.clutch.value = cut || this.state !== 'play' ? 0 : (this.clutch ? 1 : 0); this.rushV = lerp(this.rushV || 0, this.dunk ? 1 : this.player.evade > 0 && this.player.move > 0 ? 0.6 : this.player.slam ? 0.9 : this.pw.speed > 0 ? 0.45 : 0, 0.15); u.rush.value = cut || this.state !== 'play' || this.save.calm ? 0 : this.rushV; u.ab.value = cut || this.save.calm ? 0 : this.shk; this.comp.render();this.tv.frame(this);if(this.state==='play')this.mad?.film();if(this.state==='over')this.mad?.danceTick(); }
}

Object.assign(Game.prototype, Zombies, Modes, Arcade, Hoops, Tokens, Weekly);

try { window.__EGGS = EGGS; window.__FCC = new Game(); } catch (e) { console.error(e); $('loadT').textContent = 'This browser cannot start 3D graphics'; $('loadS').textContent = 'Try a current version of Chrome, Edge, Firefox or Safari with hardware acceleration switched on.'; UI.show('load'); }
