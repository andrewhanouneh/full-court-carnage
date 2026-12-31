/**
 * Progress: XP, levels, Honks, campaigns, badges, challenges, season track and the wardrobe. All of it is earned by playing and none of it changes how the game plays.
 *
 * new Progress(game)       state lives in game.save.prog and is saved with game.persist()
 * event(name, data)        report something that happened. Never throws. Optional event 'start' {} clears the per-game counters when a new game begins.
 * open(tab)                'Campaigns' | 'Badges' | 'Locker' | 'Shop'. Back button id: bHubBack, calls game.hubBack().
 * menuChip()  summary()  apply()  card()
 * killFx(pos)              plays the equipped exit effect at a Vector3. Does nothing for the default one.
 *
 * game.cos, rewritten by apply():
 *   tracer    null for the gun's own colour, or a '#rrggbb' string. It is a getter: colour-cycling tracers change by themselves, so read it for every shot.
 *   killFx    null, or { colors: THREE.Color[], n, speed, up, grav, size, glow?, life? }: count n plus the options of FX.burst
 *   killRing  null, or '#rrggbb' for a ring on the floor
 *   killSfx   null, or a sound name for game.audio.sfx
 *   ball, gun, glove, outfit, hat, banner   ids of the equipped items
 *   title     the title as text, e.g. 'Walk-on'
 */
import * as THREE from 'three';
import { ITEMS, BY_ID, DEFAULTS, SLOTS, SKINS, ballMap, paintGun, tracerColor } from './cosmetics.js';
import { CAMPAIGNS, BADGES, TIERS, DAILY, WEEKLY, SEASON, STAT, stepXp, stepHonks, levelHonks, levelNeed, icon } from './progdata.js';
import { Hub } from './proghub.js';
import { initBilling } from './billing/index.js';

/**
 * Real-money store. Nothing is sold unless a provider is plugged in: while provider is null the game shows no prices in money and no buy buttons for money at all.
 * A provider (console, phone or PC store SDK) is an object with:
 *   products()    -> Promise<[{ id, title, price, items }]>   price is the store's own localised text, items are cosmetic ids from cosmetics.js
 *   purchase(id)  -> Promise<{ ok, items }>                   opens the store's own checkout
 *   restore()     -> Promise<{ items }>                       what this account already owns
 * purchase and restore must take their answer from a server that has checked the receipt with the store. The save file is on the player's machine and can be edited, so paid items are never
 * read from it: they are held in memory and asked for again at every start. Sell named cosmetics at a plain price only. No random boxes, no Honks for money, nothing that affects play.
 */
export const Billing = {
  provider: null,
  init() { if (!this.provider) this.provider = initBilling(); return this.provider; },
  async products() { try { return (await this.provider?.products()) || []; } catch { return []; } },
  async purchase(id) { try { return (await this.provider?.purchase(id)) || { ok: false, items: [] }; } catch { return { ok: false, items: [] }; } },
  async restore(code, paidNow) { try { return (await this.provider?.restore(code, paidNow)) || { ok: false, items: [], message: '' }; } catch { return { ok: false, items: [], message: '' }; } },
};

const MAXL = 100, fin = (v, d = 0, hi = 1e9) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(0, v)) : d), obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), arr = (v) => (Array.isArray(v) ? v : []);
export const cleanName = (s) => String(s ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} _.\-'!?]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const weekKey = (d = new Date()) => { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)); return 'w' + dayKey(m); };
/** n different picks from a list, always the same for the same key. */
export function pickBy(key, list, n, same = (x) => x) { let s = 2166136261; for (const c of key) s = Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0; const L = list.slice(), out = []; while (out.length < n && L.length) { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 374761393) >>> 0; const x = L.splice(s % L.length, 1)[0]; if (!out.some((o) => same(o) === same(x))) out.push(x); } return out; }

export class Progress {
  constructor(game) {
    this.g = game; this.paid = new Set(); this.dirty = false; this.lastSave = 0; this.q = []; Billing.init(); this.load(); this.reset(); this.hub = new Hub(this); this.refresh();
    addEventListener('pagehide', () => this.flush()); document.addEventListener('visibilitychange', () => document.hidden && this.flush());
    const back = /^#pack=(paid|cancelled)$/.exec(globalThis.location?.hash || '')?.[1];
    if (back) history.replaceState(null, '', location.pathname + location.search);
    this.restorePaid(undefined, back === 'paid').then((r) => { if (back === 'paid') this.toast('star', r?.fresh ? 'Pack unlocked' : 'Payment sent', r?.message || ''); });
  }
  async restorePaid(code, paidNow) {
    const res = await Billing.restore(code, paidNow);
    const list = Array.isArray(res) ? res : (res?.items || []);
    for (const id of list) if (typeof id === 'string' && Object.hasOwn(BY_ID, id)) this.paid.add(id);
    if (this.paid.size) this.apply();
    return Array.isArray(res) ? { ok: list.length > 0, items: list, message: '' } : res;
  }

  // ---------- save ----------
  load() {
    const o = obj(this.g.save?.prog), s = {}; s.v = 1; s.xp = fin(o.xp); s.all = Math.max(fin(o.all), s.xp); s.honks = Math.floor(fin(o.honks)); s.pres = Math.floor(fin(o.pres, 0, 9999)); s.st = {}; for (const [k, v] of Object.entries(obj(o.st))) if (Object.hasOwn(STAT, k)) s.st[k] = fin(v);
    s.set = {}; for (const k of ['kinds', 'guns', 'eggs', 'streakKinds', 'perkKinds']) { s.set[k] = [...new Set(arr(obj(o.set)[k]).filter((x) => typeof x === 'string' && x.length < 24))].slice(0, 64); s.st[k] = s.set[k].length; }
    s.camp = {}; for (const c of CAMPAIGNS) s.camp[c.id] = Math.floor(fin(obj(o.camp)[c.id], 0, c.steps.length)); s.badges = [...new Set(arr(o.badges))].filter((b) => BADGES.some((x) => x.id === b)); s.tier = Math.floor(fin(o.tier, 0, SEASON.tiers.length));
    s.own = [...new Set(arr(o.own))].filter((i) => typeof i === 'string' && Object.hasOwn(BY_ID, i)); s.eq = {}; for (const k in SLOTS) { const id = obj(o.eq)[k]; s.eq[k] = typeof id === 'string' && Object.hasOwn(BY_ID, id) && BY_ID[id].slot === k ? id : DEFAULTS[k]; }
    s.name = cleanName(typeof o.name === 'string' ? o.name : '') || `Rookie ${100 + Math.floor(Math.random() * 900)}`; s.c = /^#[0-9a-f]{6}$/i.test(o.c) ? o.c : ''; s.skin = Number.isInteger(o.skin) && o.skin >= 0 && o.skin < SKINS.length ? o.skin : Math.floor(Math.random() * SKINS.length);
    s.gift = typeof o.gift === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.gift) ? o.gift : ''; s.gifts = Math.floor(fin(o.gifts, 0, 999));
    const ch = (v) => { v = obj(v); return { k: typeof v.k === 'string' ? v.k : '', base: arr(v.base).map((x) => fin(x)), done: arr(v.done).filter((x) => Number.isInteger(x)) }; }; s.day = ch(o.day); s.week = ch(o.week);
    this.s = s; this.g.save.prog = s; for (const k in s.eq) if (!this.owns(s.eq[k])) s.eq[k] = DEFAULTS[k];
  }
  touch() { this.dirty = true; const t = performance.now(); if (t - this.lastSave > 8000) this.flush(); }
  flush() { if (!this.dirty) return; this.dirty = false; this.lastSave = performance.now(); try { this.g.persist(); } catch { /* storage full or blocked */ } }
  reset() { this.m = { xp: 0, honks: 0, lv: this.level, steps: [], badges: [], ch: [], tiers: [], items: [] }; this.c = {}; this.cg = new Set(); }

  // ---------- numbers ----------
  get level() { return this.where().l; }
  where() { let l = 1, x = this.s.xp; while (l < MAXL && x >= levelNeed(l)) x -= levelNeed(l++); return { l, x: l >= MAXL ? 1 : x, need: l >= MAXL ? 1 : levelNeed(l) }; }
  stat(k) { if (k === 'level') return this.s.pres ? MAXL : this.level; if (k === 'prestige') return this.s.pres; if (k === 'steps') return Object.values(this.s.camp).reduce((a, b) => a + b, 0); if (k === 'bought') return this.s.own.length; return this.s.st[k] || 0; }
  owns(id) { const i = typeof id === 'string' && Object.hasOwn(BY_ID, id) ? BY_ID[id] : null; return !!i && (i.price === 0 || this.s.own.includes(id) || this.paid.has(id)); }
  season() { const n = SEASON.tiers.length; let t = 0; while (t < n && this.s.all >= SEASON.need(t + 1)) t++; const a = SEASON.need(t), b = SEASON.need(Math.min(n, t + 1)); return { t, k: t >= n ? 1 : (this.s.all - a) / (b - a), left: t >= n ? 0 : Math.ceil(b - this.s.all) }; }
  challenges() {
    const out = []; for (const [slot, key, pool, xp, honks] of [['day', dayKey(), DAILY, 300, 90], ['week', weekKey(), WEEKLY, 1200, 350]]) {
      const L = pickBy(key, pool, 3, (x) => x[0]), s = this.s[slot]; if (s.k !== key) { s.k = key; s.base = L.map(([k]) => this.stat(k)); s.done = []; this.dirty = true; }
      L.forEach(([k, goal], i) => { s.base[i] ??= this.stat(k); if (s.base[i] > this.stat(k)) s.base[i] = this.stat(k); const done = s.done.includes(i); out.push({ slot, i, k, goal, xp, honks, done, v: done ? goal : Math.min(goal, this.stat(k) - s.base[i]), text: STAT[k](goal) }); });
    } return out;
  }

  /** A small present each day you play. It grows for a week, then stays there. Missing a day costs nothing. */
  gift() { const k = dayKey(), s = this.s; if (s.gift === k) return; s.gift = k; s.gifts = Math.min(999, fin(s.gifts) + 1); const h = 40 + Math.min(6, s.gifts - 1) * 20; s.honks += h; this.toast('star', 'Daily present', `${h} Honks. Come back whenever.`, '#2ee6d6'); this.touch(); this.menuChip(); }

  // ---------- events ----------
  add(k, n = 1) { this.s.st[k] = (this.s.st[k] || 0) + n; }
  one(k, best, n = 1) { const v = (this.c[k] = (this.c[k] || 0) + n); if (v > (this.s.st[best] || 0)) this.s.st[best] = v; }
  uniq(k, id) { if (typeof id !== 'string' || !id) return; const L = this.s.set[k]; if (!L.includes(id) && L.length < 64) { L.push(id); this.s.st[k] = L.length; } }
  event(name, d) { try { this.on(name, obj(d)); } catch (e) { console.warn('progress', name, e); } }
  on(name, d) {
    let xp = 0, h = 0;
    if (name === 'start') return this.reset();
    if (name === 'kill') { this.add('kills'); this.one('k', 'bKills'); xp = 10; h = 1; if (d.head) { this.add('head'); this.one('h', 'bHead'); xp += 5; } if (d.undead) this.add('undead'); this.uniq('kinds', d.type); if (d.label === 'DUNKED ON') { this.add('dunkedOn'); xp += 15; } if (STAT['g_' + d.gun]) { this.add('g_' + d.gun); this.uniq('guns', d.gun); this.cg.add(d.gun); this.s.st.bGuns = Math.max(this.s.st.bGuns || 0, this.cg.size); } }
    else if (name === 'make') { const p = fin(d.pts, 2, 20); this.add('makes'); this.one('m', 'bMakes'); this.add('points', p); this.one('p', 'bPoints', p); xp = 12 * p; h = Math.min(8, p); if (d.dunk) { this.add('dunks'); this.one('d', 'bDunks'); } else if (p >= 3) { this.add('threes'); this.one('t', 'bThrees'); } if (d.perfect) { this.add('perfect'); this.one('f', 'bPerfect'); xp += 10; } if (d.deep) { this.add('deep'); xp += 25; } if (d.trick) { this.add('trick'); xp += 25; } }
    else if (name === 'match') { this.add('matches'); xp = 200; h = 40; if (d.mode === 'zombies') this.add('zgames'); else if (d.won) this.add('wins'); if (d.mode === 'versus') { this.add('versus'); if (d.won) this.add('vwins'); } if (d.online) this.add('online'); if (d.won) { xp += 400; h += 60; } }
    else if (name === 'quarter') { this.add('quarters'); xp = 80; h = 15; if (d.won) { this.add('qwins'); xp += 60; h += 10; } }
    else if (name === 'round') { this.add('rounds'); this.s.st.bestRound = Math.max(this.s.st.bestRound || 0, fin(d.n, 1, 999)); xp = 60 + Math.min(20, fin(d.n, 1)) * 15; h = 12; }
    else if (name === 'boss') { this.add('bosses'); this.add(d.undead ? 'undeadBoss' : 'giggles'); xp = d.undead ? 350 : 600; h = 75; }
    else if (name === 'revive') { this.add('revives'); xp = 80; h = 10; } else if (name === 'pvpkill') { this.add('pvp'); xp = 40; h = 4; } else if (name === 'secret') { this.add('secrets'); xp = 150; h = 25; }
    else if (name === 'egg') { const n = this.s.set.eggs.length; this.uniq('eggs', d.id); if (this.s.set.eggs.length > n) { xp = 400; h = 60; } } else if (name === 'streak') { this.add('streaks'); this.uniq('streakKinds', d.id); xp = 60; h = 6; } else if (name === 'tokens') this.add('tokens', fin(d.n, 0, 1e5)); else if (name === 'perk') { this.add('perks'); this.uniq('perkKinds', d.id); xp = 30; h = 3; } else return;
    if (xp || h) this.gain(xp, h); this.check(); this.touch(); if (name === 'match') { this.flush(); this.c = {}; this.cg.clear(); }
  }
  gain(xp, h = 0) { const gx = fin(xp), gh = fin(h); if (!gx && !gh) return; const s = this.s, a = this.level; s.xp += gx; s.all += gx; s.honks += gh; this.m.xp += gx; this.m.honks += gh; const b = this.level; if (b > a) { let g = 0; for (let l = a + 1; l <= b; l++) g += levelHonks(l); s.honks += g; this.m.honks += g; this.toast('star', `LEVEL ${b}`, `${g} Honks`); this.menuChip(); } }
  give(id) { if (typeof id === 'string' && Object.hasOwn(BY_ID, id) && !this.s.own.includes(id)) { this.s.own.push(id); this.m.items.push(id); } }
  /** Pay out everything that has been reached. Rewards can trigger more rewards, so it repeats until nothing changes. */
  check() {
    for (let pass = 0, more = true; more && pass < 60; pass++) {
      more = false; const s = this.s;
      for (const c of CAMPAIGNS) { const i = s.camp[c.id], st = c.steps[i]; if (!st || this.stat(st[2]) < st[3]) continue; more = true; s.camp[c.id]++; st.slice(4).forEach((x) => this.give(x)); this.m.steps.push(`${c.name}: ${st[0]}`); this.toast(c.icon, st[0], i + 1 === c.steps.length ? `${c.name} complete` : c.name, c.color); this.gain(stepXp(i), stepHonks(i)); }
      for (const b of BADGES) if (this.stat(b.stat) >= b.goal && !s.badges.includes(b.id)) { more = true; s.badges.push(b.id); this.m.badges.push(b.name); this.toast(b.icon, b.name, TIERS[b.tier].n + ' badge', TIERS[b.tier].c); this.gain(TIERS[b.tier].xp, 15 * (b.tier + 1)); }
      for (const c of this.challenges()) if (!c.done && c.v >= c.goal) { more = true; s[c.slot].done.push(c.i); this.add('chal'); this.m.ch.push(c.text); this.toast('clock', c.slot === 'day' ? 'Daily done' : 'Weekly done', c.text, '#2ee6d6'); this.gain(c.xp, c.honks); }
      const t = this.season().t; while (s.tier < t) { more = true; const r = SEASON.tiers[s.tier++]; this.m.tiers.push(s.tier); if (typeof r === 'number') { s.honks += r; this.m.honks += r; } else { this.give(r); this.toast('star', BY_ID[r].name, `Season tier ${s.tier}`, '#ffb800'); } }
    }
  }
  refresh() { this.check(); this.q.length = 0; this.reset(); }
  prestige() { if (this.level < MAXL) return false; this.s.pres++; this.s.xp = 0; this.give('title_again'); this.s.honks += 1000; this.check(); this.dirty = true; this.flush(); this.menuChip(); return true; }

  // ---------- wardrobe ----------
  /** 'ok' | 'owned' | 'poor' | 'locked' */
  buy(id) { const i = typeof id === 'string' && Object.hasOwn(BY_ID, id) ? BY_ID[id] : null; if (!i) return 'locked'; if (this.owns(id)) return 'owned'; if (!(i.price > 0)) return 'locked'; if (this.s.honks < i.price) return 'poor'; this.s.honks -= i.price; this.s.own.push(id); this.check(); this.dirty = true; this.flush(); this.menuChip(); return 'ok'; }
  equip(id) { const i = typeof id === 'string' && Object.hasOwn(BY_ID, id) ? BY_ID[id] : null; if (!i || !this.owns(id)) return false; this.s.eq[i.slot] = id; this.dirty = true; this.flush(); this.apply(); this.menuChip(); return true; }
  setName(n) { this.s.name = cleanName(n) || this.s.name; this.dirty = true; this.flush(); this.menuChip(); return this.s.name; }
  featured() { return pickBy(dayKey(), ITEMS.filter((i) => i.price > 0), 6, (i) => i.slot); }
  card(over = {}) { const e = { ...this.s.eq, ...obj(over) }; const titleItem = typeof e.title === 'string' && Object.hasOwn(BY_ID, e.title) ? BY_ID[e.title] : BY_ID[DEFAULTS.title]; return { n: this.s.name, l: this.level, t: titleItem ? titleItem.name : '', o: e.outfit, h: e.hat, c: this.s.c, s: this.s.skin, b: e.banner }; }
  apply() {
    try {
      const g = this.g, e = this.s.eq, k = BY_ID[e.kill], cols = k.k && k.k.colors.map((c) => new THREE.Color(c));
      g.cos = { get tracer() { return tracerColor(e.tracer); }, killFx: k.k ? { ...k.k, colors: cols } : null, killRing: k.ring || null, killSfx: k.sfx || null, ball: e.ball, gun: e.gun, glove: e.glove, outfit: e.outfit, hat: e.hat, banner: e.banner, title: BY_ID[e.title].name };
      const m = g.ball?.mesh?.material; if (m) { const o = (m.userData.house ||= { map: m.map, bump: m.bumpMap, r: m.roughness, m: m.metalness, e: m.emissive.getHex() }), it = BY_ID[e.ball], t = ballMap(e.ball); m.map = t || o.map; m.bumpMap = t ? null : o.bump; m.roughness = it.metal ? 0.24 : o.r; m.metalness = it.metal ? 0.85 : o.m; if (t) m.emissive.set(it.glow || '#8a3a10'); else m.emissive.setHex(o.e); m.needsUpdate = true; }
      if (g.vm) { for (const id in g.vm.models) { const o = g.vm.models[id], f = BY_ID[e.gun]; paintGun(o.children[0].geometry, e.gun, e.glove); if(o.part)paintGun(o.part.children[0].geometry,e.gun,e.glove); const gm = o.glow?.material; if (gm) { gm.userData.c ||= gm.color.clone(); if (f.glow) gm.color.set(f.glow).multiplyScalar(1.7); else gm.color.copy(gm.userData.c); } } g.vm.hands.traverse((o) => o.isMesh && paintGun(o.geometry, e.gun, e.glove)); }
    } catch (x) { console.warn('progress apply', x); }
  }
  killFx(pos) { const c = this.g.cos, f = c?.killFx; if (!f || !pos) return; const { n, ...o } = f; this.g.fx.burst(pos, Math.round(this.g.save.calm ? n * 0.4 : n), o); if (c.killRing) this.g.fx.ring(pos, 1.6, c.killRing, 0.4); if (c.killSfx) this.g.audio?.sfx(c.killSfx, { gain: 0.4 }); }

  // ---------- small screens ----------
  toast(ic, title, sub = '', color = '#ffd23f') { if (this.q.length > 5) { this.q[5] = { ic: 'star', title: 'And more', sub: 'See your career for the rest', color }; } else this.q.push({ ic, title, sub, color }); this.pump(); }
  pump() {
    if (this.busy || !this.q.length || !this.hub) return; const t = this.q.shift(), e = this.hub.toastEl; e.style.setProperty('--k', t.color); e.innerHTML = `<i>${icon(t.ic)}</i><span><b></b><small></small></span>`; e.querySelector('b').textContent = t.title; e.querySelector('small').textContent = t.sub; e.classList.add('on'); this.busy = true;
    setTimeout(() => { e.classList.remove('on'); setTimeout(() => { this.busy = false; this.pump(); }, 260); }, this.q.length > 2 ? 1300 : 2200);
  }
  menuChip() { this.hub?.chip(); }
  summary() {
    this.flush(); const m = this.m, w = this.where(), lv = this.level, esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), list = (t, L) => (L.length ? `<p><b>${t}</b> ${L.slice(0, 5).map(esc).join(', ')}${L.length > 5 ? ` and ${L.length - 5} more` : ''}</p>` : '');
    const h = `<div class="pgsum"><div class="pgsl"><strong>+${Math.round(m.xp).toLocaleString('en-US')} XP</strong><strong class="hk">+${Math.round(m.honks).toLocaleString('en-US')} Honks</strong><span>${lv > m.lv ? `Level ${m.lv} to ${lv}` : `Level ${lv}`}</span></div><div class="pgbar"><i style="width:${Math.round((w.x / w.need) * 100)}%"></i></div>${list('Story:', m.steps)}${list('Badges:', m.badges)}${list('Challenges:', m.ch)}${m.tiers.length ? list('Season tier:', m.tiers.slice(-1)) : ''}${list('Unlocked:', m.items.filter((i) => Object.hasOwn(BY_ID, i)).map((i) => BY_ID[i].name))}</div>`;
    this.reset(); this.menuChip(); return h;
  }
  open(tab = 'Campaigns') { this.flush(); this.hub.open(tab); }
}
