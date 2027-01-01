import {PostLink,postLabel} from './postLink.js';
import {Bench} from './botBench.js';
import {isBot,settingsFor} from './botKit.js';
import {guestCheckpoint,secondChance} from './roomReturn.js';
import {Presence,keepResults} from './disasterPresence.js';
import {packets,Inbox} from './disasterWire.js';
import {roomConfig} from './disasterData.js';
import {settings,lobby} from './festival.js';
/**
 * Online play, up to 8 people. Browsers talk directly to each other (WebRTC); the room's host simulates clowns, ball and score,
 * everyone simulates their own movement and aim. A small signalling server only introduces players to each other.
 * Default server: the free public PeerJS cloud. For a real launch run your own (`npm run server`) and set window.FCC_SERVER
 * or open the game with ?server=host:port. See docs/ONLINE.md.
 */
import { Peer } from 'peerjs';
import * as THREE from 'three';
import { GUNS } from './weapons.js';
import { Clown, TYPES, poseClown, pieGeo } from './clowns.js';
import { makeBaller } from './cosmetics.js';
import { HOOPS } from './ball.js';
import {readMove} from './ballHandling.js';
import { applyMotion, moveBaller } from './motion.js';
import { receiveCourt, rivalReaction, courtEffect } from './courtNet.js';
import { wrapVisual } from './court.js';
import { POWER } from './arcade.js';
import { UI, $ } from './ui.js';
import { clamp, damp, angDiff, raySphere } from './util.js';
import {trade,shareDesign} from './exchange.js';
import { getEdition } from './edition.js';
const V3 = THREE.Vector3, VER = 22, PRE = 'fcc-v2-', MAX = 8, maxPlayers = () => getEdition().maxPlayers, HZ = 1 / 20, TK = Object.keys(TYPES), BS = ['free', 'held', 'shot', 'bean', 'return', 'carried'];
const r2 = (x) => Math.round(x * 100) / 100, num = (x, lo = -1e4, hi = 1e4) => clamp(Number.isFinite(+x) ? +x : 0, lo, hi), vec = (a) => new V3(num(a?.[0]), num(a?.[1]), num(a?.[2])), arr = (v) => [r2(v.x), r2(v.y), r2(v.z)];
export const clean = (s, n = 14) => String(s ?? '').replace(/[^\p{L}\p{N} _.'!-]/gu, '').trim().slice(0, n) || 'Player';
const card = (c) => ({ n: clean(c?.n), t: c?.t ? clean(c.t, 28) : '', l: num(c?.l, 1, 999) | 0, o: c?.o ? clean(c.o, 30) : '', h: c?.h ? clean(c.h, 30) : '', c: /^#[0-9a-f]{6}$/i.test(c?.c) ? c.c : '', b: c?.b ? clean(c.b, 30) : '', s: Number.isInteger(c?.s) ? clamp(c.s, 0, 99) : undefined });

/** Someone else's player. */
export class Mate {
  constructor(g, id, cd) {
    this.g = g; this.mate = true; this.id = id; this.card = card(cd); this.name = this.card.n; this.pos = new V3(0, 0, 6); this.tp = this.pos.clone(); this.vel = new V3(); this.yaw = this.ty = 0; this.pitch = 0; this.hp = this.max = 100; this.gun = -1; this.hold = false; this.pts = 0; this.kills = 0; this.wall = 0; this.d = { h: 1.9, name: this.name }; this.r = 0.42; this.t = Math.random() * 9; this.last = performance.now();
  }
  show() { if (this.rig) return; this.rig = makeBaller(this.card); this.c = { color: this.rig.color || new THREE.Color('#2ee6d6'), scale: 1, mat: this.rig.mat }; this.g.scene.add(this.rig.root); }
  hide() { if (!this.rig) return; this.g.scene.remove(this.rig.root); this.rig.dispose?.(); this.rig = null; this.gunShown = undefined; }
  hitTest(o, d) {
    if (this.hp <= 0) return null; const size=this.rig?.root.scale.x||1,h = this.pos.y + 1.68*size, H = raySphere(o, d, this.pos.x, h, this.pos.z, 0.2*size); let t = H, part = 'head'; for (const y of [0.35, 0.75, 1.15]) { const q = raySphere(o, d, this.pos.x, this.pos.y + y*size, this.pos.z, 0.34*size); if (q < t) { t = q; part = 'body'; } } return t < Infinity ? { t, part, clown: this } : null;
  }
  update(dt) {
    this.show(); this.t += dt; const ox = this.pos.x, oz = this.pos.z; this.pos.x = damp(this.pos.x, this.tp.x, 14, dt); this.pos.y = damp(this.pos.y, this.tp.y, 16, dt); this.pos.z = damp(this.pos.z, this.tp.z, 14, dt); if (this.pos.distanceTo(this.tp) > 6) this.pos.copy(this.tp); this.yaw += angDiff(this.yaw, this.ty) * (1 - Math.exp(-16 * dt));
    const sp = Math.min(9, Math.hypot(this.pos.x - ox, this.pos.z - oz) / Math.max(dt, 1e-3)); this.sp = damp(this.sp || 0, sp, 10, dt); const R = this.rig, p = R.p; R.root.visible=!(this.g.mad?.apoc?.mode===170&&this.g.mad.s.players[this.id]?.disguise); R.root.position.copy(this.pos); R.root.rotation.y = this.yaw + Math.PI; applyMotion(p,R.offset,-1); poseClown(R, { t: this.t, speed: this.sp }, dt);
    if (this.hp <= 0) { p.hips.rotation.x = damp(p.hips.rotation.x, -1.5, 7, dt); p.hips.position.y = damp(p.hips.position.y, 0.25, 9, dt); } else p.hips.rotation.x = damp(p.hips.rotation.x, 0, 9, dt);
    if (this.hp > 0) { const a = -1.45 - this.pitch * 0.9; p.armR.rotation.set(a, 0, this.hold ? -0.15 : 0.12); p.foreR.rotation.set(this.hold ? -0.9 : 0, 0, 0); p.armL.rotation.set(a + 0.05, 0, this.hold ? 0.15 : -0.5); p.foreL.rotation.set(this.hold ? -0.9 : -0.25, 0, 0); p.head.rotation.x = -this.pitch * 0.6; }
    moveBaller(this, dt);
    const s = this.hold || this.hp <= 0 ? null : GUNS[this.gun]?.id || null; if (s !== this.gunShown) { this.gunShown = s; R.setGun?.(s); }
  }
}

export class Net {
  constructor(g) { this.g = g; this.bench=new Bench(this,Mate); this.post=new PostLink(this,PRE); this.presence=new Presence(this); this.mates = new Map(); this.on = false; this.host = false; this.id = 0; this.acc = 0; this.mode = 'coop'; this.links = new Map(); this.playing = false; }
  name() { return clean(this.me().n); }
  me() { return card(this.g.prog?.card?.() || { n: 'Rookie' }); }
  opts() {
    let s = globalThis.FCC_SERVER || ''; try { s = new URLSearchParams(location.search).get('server') || s; } catch { /* no location */ }
    s = String(s || '').trim();
    if (!s || /[/?#@\s\u0000-\u001f]/.test(s)) return { debug: 0 };
    let h = s, port = 443;
    if (s.startsWith('[')) {
      const m = s.match(/^\[([0-9a-fA-F:]+)\](?::(\d+))?$/);
      if (!m) return { debug: 0 };
      h = m[1].toLowerCase();
      if (m[2] !== undefined) port = Number(m[2]);
    } else {
      const parts = s.split(':');
      if (parts.length > 2) return { debug: 0 };
      h = parts[0].toLowerCase().replace(/\.+$/, '');
      if (!h || !/^[a-z0-9.-]+$/.test(h) || h.includes('..') || h.startsWith('-') || h.endsWith('-')) return { debug: 0 };
      if (parts.length === 2) {
        if (!/^\d+$/.test(parts[1])) return { debug: 0 };
        port = Number(parts[1]);
      }
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) return { debug: 0 };
    const local = /^(localhost|127\.|192\.168\.|10\.|::1$)/.test(h);
    return { host: h, port, path: '/', secure: !local, debug: 0, ...(local ? { config: { iceServers: [] } } : {}) };
  }
  status(t, bad) { const e = $('lbMsg'); e.textContent = t || ''; e.classList.toggle('bad', !!bad); }
  create(tries = 0) {
    this.close(); const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ', b = crypto.getRandomValues(new Uint8Array(5)); this.code = [...b].map((x) => A[x % 24]).join(''); this.status('Opening a room'); const P = (this.peer = new Peer(PRE + this.code, this.opts()));
    P.on('open', () => { if (this.peer !== P) return; this.on = this.host = true; this.presence.start(); this.id = 0; this.status(''); this.lobby(); });
    P.on('connection', (c) => { if(this.peer===P)this.accept(c);else c.close(); }); P.on('disconnected', () => { if (this.peer === P && !P.destroyed) setTimeout(() => !P.destroyed && P.reconnect(), 1500); });
    P.on('error', (e) => { if (this.peer !== P) return; if (e.type === 'unavailable-id' && tries < 4) return this.create(tries + 1); if (!this.on) { this.close(); this.status(this.why(e), true); this.lobby(); } });
  }
  why(e) { return { 'peer-unavailable': 'No room with that code. Check the letters, or ask the host to open a new one.', network: 'Cannot reach the matchmaking server. Check your connection.', 'server-error': 'The matchmaking server is not answering. Try again in a minute.', 'socket-error': 'Cannot reach the matchmaking server. Check your connection.', 'browser-incompatible': 'This browser does not support online play.' }[e.type] || 'Could not connect. Some work and school networks block direct connections.'; }
  accept(c) {
    if(c.label===postLabel)return this.post.accept(c);
    const peer=this.peer;
    c.on('data', (m) => {
      if (this.peer!==peer || !this.host || !m || typeof m !== 'object') return; const from = this.links.get(c);
      if (m.t === 'hi' && !from) {
        if(m.v===VER)this.bench.beforeGuest();
        const no = m.v !== VER ? 'You have a different version of the game. Reload to update.' : this.playing ? 'That game already started. Wait for the next one.' : this.mates.size >= maxPlayers() - 1 ? 'That room is full.' : ''; if (no) { c.send({ t: 'no', why: no }); return setTimeout(() => c.close(), 500); }
        let id = 1; while (this.mates.has(id)) id++; const mt = new Mate(this.g, id, m.card); mt.conn = c; this.mates.set(id, mt); this.links.set(c, mt); c.send({ t: 'ok', id }); this.roster();for(const [id,code] of this.designs||[])c.send({t:'offer',id,code}); this.g.audio.sfx('honk'); return;
      } if (from) { from.last = performance.now(); try { this.fromClient(m, from); } catch (e) { console.warn('net', e); } }
    });
    const gone = () => { const m = this.links.get(c); if (!m) return; this.links.delete(c); this.drop(m); }; c.on('close', gone); c.on('error', gone);
  }
  drop(m) { if (this.mates.get(m.id)!==m) return; this.mates.delete(m.id);this.designs?.delete(m.id); m.hide(); const g = this.g; UI.add(m.name + ' LEFT', 'r'); if (this.host) { if (g.ball.holder === m) { g.ball.holder = null; g.ball.state = 'free'; g.ball.free = 0; } if (g.ball.ret === m) g.ball.ret = null; const sub=this.bench.substitute(m); if(sub)UI.add(sub.name+' SUBBED IN','t');this.roster(); } }
  join(code) {
    this.close(); code = String(code).toUpperCase().replace(/[^A-Z]/g, ''); if (code.length !== 5) return this.status('Room codes are 5 letters.', true); this.code = code; this.status('Looking for room ' + code); const P = (this.peer = new Peer(this.opts()));
    const fail = (t) => { if (this.peer !== P || this.on) return; this.close(); this.status(t, true); this.lobby(); }; this.joinT = setTimeout(() => fail('No answer from that room. Some work and school networks block direct connections.'), 15000);
    P.on('open', () => { if(this.peer!==P)return; const c = (this.up = P.connect(PRE + code, { reliable: true, serialization: 'json' })); c.on('open', () => c.send({ t: 'hi', v: VER, card: this.me() })); c.on('data', (m) => { if(this.peer!==P||this.up!==c)return; if (m && typeof m === 'object') try { this.presence.heard();this.fromHost(m); } catch (e) { console.warn('net', e); } }); c.on('close', () => this.lost(P)); c.on('error', () => this.lost(P)); });
    P.on('error', (e) => fail(this.why(e)));
  }
  lost(P) {
    if (this.peer !== P || !this.on) return;
    const g = this.g, game = g.mad?.orbit;
    const spanishRoom = game?.q?.booked && game.view?.es;
    let resume;
    if (!this.host && g.state === 'play' && game?.q?.edition) {
      try { game.save(); resume = guestCheckpoint(game); } catch { /* Still return to the lobby. */ }
    }
    this.close();
    if(game?.keepFinal?.())return;
    if(keepResults(g))return;
    g.toMenu();
    this.status(spanishRoom ? 'El anfitrión salió y la sala se cerró.' : 'The host left, so that room is closed.', true);
    this.lobby();
    $('lbIn2').value='';
    secondChance(this, resume);
    UI.show('lobby');
  }
  close() { globalThis.document?.getElementById?.("roomReturn")?.remove(); this.post.close('',true);this.presence.bye();this.bench.reset();this.inbox=null;this.designs?.clear();clearTimeout(this.joinT); for (const m of this.mates.values()) m.hide(); this.mates.clear(); this.links.clear(); const p = this.peer; this.peer = null; this.up = null; this.on = this.host = this.playing = false; this.id = 0; this.wasHold = false; try { p?.destroy(); } catch { /* already gone */ } }
  // ---------- lobby ----------
  roster() { this.bench.settle(); this.post.change();const L = [{ id: 0, c: this.me() }, ...[...this.mates.values()].map((m) => ({ id: m.id, c: m.card, bot: m.bot }))]; this.cast({ t:'ros',mail:this.post.ticket(),bench:this.bench.config,config:roomConfig(this.g.tourConfig),L,mode: this.mode }); this.lobby(); }
  setMode(m) { this.mode = m; this.roster(); }
  lobby() { lobby(this.g);trade(this);
    const cap = maxPlayers();
    $('lbOut').hidden = this.on; $('lbIn').hidden = !this.on; if (!this.on) return this.bench.panel(); $('lbCode').textContent = this.code; const all = [{ n: this.me().n, l: this.me().l, id: this.id }, ...[...this.mates.values()].map((m) => ({ n: m.name, l: m.card.l, id: m.id }))].sort((a, b) => a.id - b.id);
    $('lbList').replaceChildren(...Array.from({ length: cap }, (_, i) => { const e = document.createElement('div'), p = all[i]; e.className = 'lbp' + (p ? '' : ' empty'); e.textContent = p ? `${p.n}  level ${p.l}${p.id === 0 ? '  (host)' : ''}${p.id === this.id ? '  (you)' : ''}` : 'Open spot'; return e; }));
    for (const b of $('lbModes').children) { b.setAttribute('aria-pressed', b.dataset.m === this.mode); b.disabled = !this.host; } $('bGo').hidden = !this.host; const need = this.mode === 'versus' && all.length < 2; $('bGo').disabled = need; $('lbWait').textContent = !this.host ? 'Waiting for the host to start' : need ? 'Versus needs at least 2 players' : '';
    this.bench.panel();
  }
  start() { if (!this.host || this.playing || (this.mode==='versus'&&!this.mates.size)||!this.post.permit()) return; this.bench.kickoff();this.playing = true; this.presence.launch(this.g.tourConfig?.league?.mode); const m = { coop: 'match', zombies: 'zombies', versus: 'versus' }[this.mode]; this.g.newMatch(m,null,this.g.tourConfig); }
  // ---------- sending ----------
  send(m) { try { if (this.up?.open) this.up.send(m); } catch { /* closing */ } }
  cast(m, not) {
    if (!this.on || !this.host) return;
    if (m.t==='tour' && m.kind==='impact') for (const bot of this.bench.active)
      if (m.to==null || bot.id===m.to) this.bench.event(bot,m);
    const batch = m.t==='tour' && m.kind==='end' && m.finalShow?.crew ? packets(m) : [m];
    for (const x of this.mates.values()) if (x !== not && !isBot(x)) for (const packet of batch) this.to(x,packet);
  }
  to(x, m) { if(isBot(x))return this.bench.event(x,m);try { if (x.conn?.open) x.conn.send(m); } catch { /* closing */ } }
  /** From any machine to one player (or everyone when to is undefined). */
  relay(m) { if (!this.host) return this.send({ t: 'rel2', m }); if (m.to === 0) return this.event(m, this.id); const x = this.mates.get(m.to); if (x) this.to(x, m); }
  tick(dt) {
    if (!this.on) return; const g = this.g; if (!['play', 'ending'].includes(g.state)) return; this.bench.advance(dt); for (const m of this.mates.values()) m.update(dt);
    if (this.host) {
      const now = performance.now();
      this.presence.frame(now);
      for (const m of [...this.mates.values()]) if (!isBot(m) && this.presence.seatExpired(m,now)) {
        this.links.delete(m.conn);
        try { m.conn.close(); } catch { /* gone */ }
        this.drop(m);
      }
    }
    if(this.host && this.bench.local)return;
    this.acc += dt; if (this.acc < HZ) return; this.acc %= HZ; const p = g.player, me = [0, r2(p.pos.x), r2(p.pos.y), r2(p.pos.z), r2(p.yaw), r2(p.pitch), Math.round(p.hp), g.gun, g.holding ? 1 : 0, g.pts || 0, g.stats.kills || 0, p.max];
    if (!this.host) { this.send({ t: 'p', a: me }); this.presence.motionAt=performance.now(); return; }
    const b = g.ball, s = { t:'s',tour:g.mad?.sync(),P: [me, ...[...this.mates.values()].map((m) => [m.id, r2(m.tp.x), r2(m.tp.y), r2(m.tp.z), r2(m.ty), r2(m.pitch), Math.round(m.hp), m.gun, m.hold ? 1 : 0, m.pts, m.kills, m.max, ...(m.hold&&m.handleCode?[m.handleCode]:[])])], c: g.clowns.map((c) => [c.id, TK.indexOf(c.type), c.seed, r2(c.pos.x), r2(c.pos.y), r2(c.pos.z), r2(c.c.root.rotation.y), r2(c.atk), r2(Math.hypot(c.vel.x, c.vel.z)), Math.round(clamp(c.hp / c.max) * 100), (c.stun > 0 ? 1 : 0) | (c.wall > 0 ? 2 : 0) | (c.wrapped > 0 ? 4 : 0), r2(c.c.root.rotation.z),c.variant,c.hero?r2(c.c.scale):null]), b: [...arr(b.pos), BS.indexOf(b.state), b.carrier?.id || 0], sc: g.score, ck: r2(Math.min(g.clock, 9999)), m: g.mod || 0, z: g.z && g.mode === 'zombies' ? [g.z.round, g.z.left,g.z.wait] : 0 };
    const frame = g.mad?.orbit?.wire?.encode(s.tour);
    const shared = new Map();
    for (const m of this.mates.values()) {
      if (isBot(m) || (m.conn.dataChannel?.bufferedAmount || 0) >= 60000) continue;
      if (!frame) { this.to(m,s); continue; }
      const next = frame(m);
      if (!shared.has(next)) shared.set(next,packets({...s,tour:next}));
      for (const packet of shared.get(next)) this.to(m,packet);
    }
  }
  put(m, a) { if (!Array.isArray(a)) return; const plan=this.g.arena?.terrain?.plan;
    m.tp.set(num(a[1],plan?-plan.width:-14,plan?plan.width:14), num(a[2],-1,this.g.mad?.apoc?70:24),num(a[3],plan?plan.start:-19,plan?plan.end:19));
    plan?.confine(m.tp,null,.22); m.ty = num(a[4]); m.pitch = num(a[5], -1.6, 1.6); m.hp = num(a[6], -100, 999); m.gun = num(a[7], 0, GUNS.length - 1) | 0; m.hold = !!a[8]; m.max = num(a[11], 1, 999); }
  // ---------- host receives ----------
  fromClient(m, x) {
    if(m.t==='present'){ if(m.painted===true)x.pendingUntil=0;return; }
    if(m.t==='depart'){this.links.delete(x.conn);this.drop(x);return;}
    if(m.t==='rally'){this.bench.call(x.id);return}
    if(m.t==='design'){if(performance.now()>(x.offerAt||0)){x.offerAt=performance.now()+1000;shareDesign(this,m.code,x.id)}return}
    const g = this.g, b = g.ball; if (!g.clowns) return;
    switch (m.t) {
      case 'bonus': if(g.state==='play')g.mad?.request(m,x);break;
      case 'p': this.put(x, m.a); this.presence.position(x); x.kills = num(m.a?.[10], 0, 1e5); break;
      case 'rimShow': if(g.state==='play' && m.i===0 && x.hp>0 && x.tp.distanceTo(g.hoops[0].position)<10){
        g.rimShow(0,!!m.shatter,true);this.cast({t:'rimShow',i:0,shatter:!!m.shatter},x);
      } break;
      case 'court': receiveCourt(this,x,m); break;
      case 'dmg': { const c = g.clowns.find((c) => c.id === m.i); if (c && !c.dead) { g.damage(c, num(m.d, 0, 1e5), { head: !!m.h, label: m.l ? clean(m.l, 24) : undefined, gun: !!m.g, gid: m.g ? clean(m.g, 12) : undefined, by: x.id, at: m.at ? vec(m.at) : undefined }); if (!c.dead && m.s) c.stun = Math.max(c.stun, num(m.s, 0, 3)); } break; }
      case 'wall': { const c = g.clowns.find((c) => c.id === m.i); if (c) c.wall -= num(m.q, 0, 1000); break; }
      case 'grab': if (b.state === 'free' && !b.holder && b.pos.distanceTo(x.pos) < 6) g.giveBall(x); break;
      case 'whistle': if (b.state === 'free') { b.state = 'return'; b.life = 1.6; b.ret = x; } break;
      case 'rel': if (b.holder !== x) break; b.holder = null; b.carrier = null; b.pos.copy(vec(m.p)); b.prev.copy(b.pos); b.vel.copy(vec(m.v)); b.state = ['free', 'shot', 'bean'].includes(m.st) ? m.st : 'free'; b.ghost = !!m.gh; b.free = 0; b.noPick = 0.8; b.rimmed = false; b.by = x; b.bean = num(m.bn, 0, 12); b.hit = new Set(); b.life = 3.2; b.shot = m.sh ? { pts: num(m.sh.pts, 0, 4), d: num(m.sh.d, 0, 60), perfect: !!m.sh.perfect, by: x } : null; break;
      case 'scored': g.addPts(x, num(m.pts, 0, 4), clean(m.n, 30)); break;
      case 'died': g.mad?.death(x.id,m.by); UI.add(`${x.name} ${g.mode === 'zombies' ? 'IS DOWN' : 'GOT BENCHED'}`, 'r'); this.cast({ t: 'feed', x: `${x.name} ${g.mode === 'zombies' ? 'IS DOWN' : 'GOT BENCHED'}`, c: 'r' }, x); if (g.mode === 'match') g.score[1] += 3; if (g.mode === 'versus' && m.by !== undefined) this.fragged(num(m.by), x); if (g.ball.holder === x) { g.ball.holder = null; g.ball.state = 'free'; g.ball.pos.copy(x.pos).y += 1; g.ball.free = 0; } break;
      case 'streak': g.runStreak(m.s, x); break;
      case 'puget': g.zTake(num(m.i), x.id); break;
      case 'f': { const fm = { t: 'f', id: x.id, g: num(m.g, 0, GUNS.length - 1) | 0, e: arr(vec(m.e)) }; this.gunFx(x, fm); this.cast(fm, x); break; }
      case 'ps': g.ghostShot(m); this.cast(m, x); break;
      case 'rel2': if (m.m && typeof m.m === 'object' && ['saved', 'pvp'].includes(m.m.t)) { const to = num(m.m.to, 0, MAX) | 0; const rm = m.m.t === 'saved' ? { t: 'saved', from: x.id, to, n: clean(m.m.n) } : { t: 'pvp', from: x.id, to, d: num(m.m.d, 0, 200), ...courtEffect(m.m) }; this.relay(rm); } break;
    }
  }
  fragged(by, victim) { const g = this.g; if (by === 0) { g.pts += 2; g.track('pvpkill', {}); g.earn(20, 'DROPPED ' + victim.name); UI.hit('kill'); } else { const k = this.mates.get(by); if (k) { k.pts += 2; this.to(k, { t: 'frag', n: victim.name }); } } }
  /** Events that can arrive on any machine. */
  event(m) { const g = this.g; if (m.t === 'saved') { UI.banner('LIFE SAVER', `You patched up ${clean(m.n)}`, 'teal', 1.8); g.track('revive', {}); g.zCash?.(300, 'REVIVE'); } if (m.t === 'pvp' && g.mode==='versus') { const before=g.player.hp; const f = this.mates.get(num(m.from)); g.hurt(num(m.d, 0, 200), f ? f.pos : g.player.pos, f ? f.name : 'A RIVAL', null, num(m.from)); if(m.court && g.player.hp<before) rivalReaction(g,m); } }
  // ---------- client receives ----------
  fromHost(m) {
    if(m.t==='mail')return this.post.read(m.card);
    if(m.t==='present'){ if(m.painted===true)this.presence.pendingUntil=0;return; }
    if(m.t==='depart'){this.lost(this.peer);return;}
    if(m.t==='edition'){
      m=(this.inbox??=new Inbox()).accept(m);
      if(!m)return;
    }else if(m.t==='start')this.inbox=null;
    if(m.t==="offer"){shareDesign(this,m.code,m.id,true);return}
    const g = this.g;
    switch (m.t) {
      case 'order': if(this.on&&!this.host)this.bench.config=settingsFor({...this.bench.config,tactics:m.k});break;
      case 'tour': if(g.state==='play')g.mad?.event(m);break;
      case 'ok': this.on = true; this.host = false; this.presence.start(); this.id = num(m.id, 1, 9); clearTimeout(this.joinT); this.status(''); this.lobby(); break;
      case 'no': { const w = clean(m.why, 90); this.close(); this.status(w, true); this.lobby(); break; }
      case 'ros': {g.tourConfig=settings(m.config); this.mode = ['coop', 'zombies', 'versus'].includes(m.mode) ? m.mode : 'coop'; this.bench.receiveRoster(m);this.post.read(m.mail);this.lobby(); break; }
      case 'start': this.bench.kickoff(); this.playing = true; this.presence.launch(m.config?.league?.mode); g.netDiff = clean(m.d, 10); g.newMatch(['match', 'zombies', 'versus'].includes(m.mode) ? m.mode : 'match', clean(m.a, 12),settings(m.config)); break;
      case 'q': g.startQuarter(num(m.q, 0, 99) | 0); break;
      case 'endq': if (g.state === 'play') g.endQuarter(); break;
      case 'over': if (Array.isArray(m.sc)) g.score = [num(m.sc[0]), num(m.sc[1])]; if (g.z && m.r) g.z.round = num(m.r); g.gameOver(!!m.done); break;
      case 's': if (g.state === 'play' || g.state === 'ending') this.snap(m); break;
      case 'kill': { const c = g.clowns.find((c) => c.id === m.i); if (c) g.killClown(c, { by: m.by, head: !!m.h, label: m.l ? clean(m.l, 24) : undefined, silent: !!m.s, gun: true, gid: m.g ? clean(m.g, 12) : undefined }); break; }
      case 'ball': g.holding = false; g.ball.state = 'free'; g.pickup(true); break;
      case 'made': g.madeRemote(m); break;
      case 'miss': g.runMakes = 0; break;
      case 'rimShow': if(g.state==='play')g.rimShow(m.i===1?1:0,!!m.shatter,true); break;
      case 'swish': {g.crowdPlay(m.h===1?13.2:-13.2); const h = g.hoops[num(m.h, 0, 1) | 0]; h.swish = 1.1; g.audio.sfx('swish'); g.fx.burst(new V3(HOOPS[num(m.h, 0, 1) | 0].x, 2.7, HOOPS[num(m.h, 0, 1) | 0].z), 60, { speed: 4, up: 1, life: 2 }); break; }
      case 'hurt': g.hurt(num(m.d, 0, 200), vec(m.f), clean(m.w, 24), true); break;
      case 'slam': g.slamFx(vec(m.p), clean(m.w, 24)); break;
      case 'court': receiveCourt(this,this.mates.get(m.id),m); break;
      case 'shot': g.enemyShot(m); break;
      case 'ps': g.ghostShot(m); break;
      case 'f': { const x = this.mates.get(num(m.id)); if (x) this.gunFx(x, m); break; }
      case 'streak': g.ghostStreak(m.s, clean(m.n)); break;
      case 'tell': UI.banner(clean(m.a, 40), clean(m.b, 70), ['teal', 'red', ''].includes(m.c) ? m.c : '', num(m.d, 0.5, 5)); break;
      case 'feed': UI.add(clean(m.x, 44), m.c === 'r' ? 'r' : m.c === 'g' ? 'g' : 't'); break;
      case 'frag': UI.hit('kill'); g.track('pvpkill', {}); g.earn(20, 'DROPPED ' + clean(m.n)); break;
      case 'zround': if (g.z) g.zRoundFx(num(m.n) | 0); break;
      case 'zend': if (g.z) { g.track('round', { n: num(m.n) }); g.zCash(100 + num(m.n) * 25, 'ROUND SURVIVED'); UI.banner(`ROUND ${num(m.n)} SURVIVED`, 'Go shopping', 'teal', 2.4); g.audio.sfx('crowd'); } break;
      case 'pu': if (Object.hasOwn(POWER, m.k)) g.zDrop(m.k, num(m.x), num(m.z), num(m.i)); break;
      case 'puon': if (Object.hasOwn(POWER, m.k)) g.zPower(num(m.i), m.k, num(m.by)); break;
      case 'saved': case 'pvp': this.event(m); break;
    }
  }
  snap(s) { if (!s || typeof s !== 'object') return; this.g.mad?.receive(s.tour);
    const g = this.g; if (Array.isArray(s.P)) for (const a of s.P) { if (!Array.isArray(a)) continue; const id = num(a[0]); if (id === this.id) { g.pts = num(a[9]); continue; } const m = this.mates.get(id); if (m) { this.put(m, a); readMove(m,a[12]); m.pts = num(a[9]); m.kills = num(a[10]); } }
    const live = new Set(); if (Array.isArray(s.c)) for (const a of s.c) {
      if (!Array.isArray(a)) continue;
      const id = num(a[0], 0, 1e9); live.add(id); let c = g.clowns.find((c) => c.id === id); if (!c) { const type = TK[num(a[1], 0, TK.length - 1) | 0]; c = new Clown(g, type, new V3(num(a[3]), num(a[4]), num(a[5])), num(a[2], 0, 1e9) | 0); c.id = id; c.net = { p: new V3() }; c.max = 100; g.clowns.push(c); if (type === 'boss') g.boss = c; }
      if(Number.isInteger(a[12])&&c.variant===undefined)g.mad?.dress(c,a[12]);if(c.hero)c.c.scale=num(a[13],.5,4);const n = c.net; n.p.set(num(a[3]), num(a[4]), num(a[5])); n.ry = num(a[6]); n.atk = num(a[7], 0, 1); n.sp = num(a[8], 0, 30); c.hp = num(a[9], 0, 100); c.stun = a[10] & 1 ? 0.2 : 0; if (!(a[10] & 2)) c.wall = 0; wrapVisual(c,!!(a[10]&4)); c.c.root.rotation.z=num(a[11],-1.5,1.5);
    }
    if (Array.isArray(s.c)) for (const c of [...g.clowns]) if (!live.has(c.id)) { c.remove(); g.clowns.splice(g.clowns.indexOf(c), 1); if (g.boss === c) { g.boss = null; UI.boss(null); } }
    const b = g.ball; if (!g.holding && Array.isArray(s.b)) { (b.tp ||= new V3()).copy(vec(s.b)); if (!(b.localT > 0)) { b.state = BS[num(s.b[3], 0, 5) | 0] || 'free'; b.carrier = s.b[4] ? g.clowns.find((c) => c.id === s.b[4]) || null : null; } }
    if (g.mode !== 'versus' && Array.isArray(s.sc)) g.score = [num(s.sc[0]), num(s.sc[1])]; g.clock = num(s.ck, -1, 9999); const md = s.m || null; if (md !== g.mod) { g.mod = md; g.modFx(md); } if (Array.isArray(s.z) && g.z) { g.z.round = num(s.z[0]); g.z.left = num(s.z[1]);if(g.mad)g.z.wait=num(s.z[2],0,10); }
  }
  gunFx(x, m) { x.recoil=true; const g = this.g, gun = GUNS[num(m.g, 0, GUNS.length - 1) | 0], y = x.yaw, o = new V3(x.pos.x - Math.sin(y) * 0.8 + Math.cos(y) * 0.2, x.pos.y + 1.35, x.pos.z - Math.cos(y) * 0.8 - Math.sin(y) * 0.2); g.fx.tracer(o, vec(m.e), gun.color, 0.02); g.fx.flash(o, gun.color, 8); g.sfxAt(gun.sfx, x.pos, 0.55); }
}
