import { fitting } from './fieldFit.js';
import { SideShow } from './sideShow.js'
import { Showrunner } from './showrunner.js'
import { Collapse } from './collapse.js'
import { garagePhysics } from './rigPhysics.js'
import { shortName, playerLabel, isBot } from './botKit.js'
import { decks } from './disasterDeck.js';
import { climb, ricochet } from './disasterPerks.js';
import { kitchen } from './disasterOvertime.js';
import { openField, fieldTick } from './disasterGrounds.js';
import { glueStep, returned } from './disasterArsenal.js';
import { worldTick, initWorld, interact, alterTrack } from './disasterWorlds.js';
import {
  disasterFor,
  arenas,
  ads,
  calamities,
  titans,
  mutations,
  moves,
  professions,
  bylaws,
  buildings,
} from './disasterData.js';
import {
  body,
  dist,
  nearest,
  team,
  living,
  heading,
  front,
  point,
  mark,
  spot,
  block,
  bounded,
  impulse,
  clamp,
  ground,
  scenery,
  landscape,
  structures,
  sites,
  depth,
  carve,
  wrap,
  toward,
} from './disasterSpace.js';
import {
  chapterInfo,
  storyStart,
  storyTick,
  storyGoal,
  storyUse,
  town,
  civicTick,
  construct,
  siteHealth,
} from './disasterStory.js';
import { partyStart, partyTick, partyUse, partyGoal } from './disasterParty.js';
import {
  acceptRig,
  bind,
  board,
  launch,
  driver,
  service,
  crewStation,
  pit,
  editRig,
  escorts,
} from './disasterRig.js';
import { director, catastrophe, horde, spawn } from './disasterHorde.js';
import { shoot, damage, hurt, haunt, fuse, restore, revive, assistants, has } from './disasterCombat.js';
import { bossHit, bossTick } from './disasterBoss.js';
import { civilization, recordCrew } from './disasterSave.js';
import { cleanDesign } from './rigLinks.js';
import { parts, presets, valid, wear } from './scrap.js';

const clean = (x, hi, def = 0) => (Number.isInteger(x) && x >= 0 && x <= hi ? x : def);
const axis = (x) => (Number.isFinite(x) ? clamp(x, -1, 1) : 0);
const order = ['act', 'change', 'job', 'jump', 'use', 'reload'];
export const maskKeys = (I) => order.reduce((n, k, i) => n + (I.hit(k) ? 1 << i : 0), 0);
export function makeState(mode, options = {}, city = null, seed = 1) {
  const spec = disasterFor(mode);
  const c = civilization(city);
  c.seed ||= seed;
  return {
    edition: 1,
    mode,
    type: spec.type,
    index: spec.index,
    undead: spec.kind === 'zombies',
    title: spec.title,
    guide: spec.brief,
    homeMap: spec.map,
    custom: options.world === 13 ? 1 : options.world === 14 && c.foreignField ? 2 : 0,
    forced:
      options.world === 13
        ? c.field.map
        : options.world === 14 && c.foreignField
          ? c.foreignField.map
          : clean(options.world, 12) - 1,
    rate: clean(options.rate, 3, 2),
    round: 0,
    crew: {},
    city: c,
    seed,
    serial: 0,
    news: '',
    feed: [],
    seq: 0,
    wave: 1,
  };
}
function entrant(id, slot, old, o) {
  const k = old?.rig;
  const b = {
    ...body(((slot % 4) - 1.5) * 2, 2 + Math.floor(slot / 4) * 3),
    player: true,
    id,
    side: id % 2,
    hp: 100,
    coins: old?.coins ?? 50,
    points: old?.points ?? 0,
    ko: old?.ko ?? 0,
    deaths: old?.deaths ?? 0,
    revives: old?.revives ?? 0,
    builds: old?.builds ?? 0,
    pvp: 0,
    breaks: 0,
    shots: 0,
    air: 0,
    rescues: 0,
    carry: null,
    tool: old?.tool ?? clean(o.options.arm, 17),
    ghost: false,
    role: id % 8,
    power: old?.power?.slice() || [],
    signed: false,
    face: Math.PI,
    vacuum: 0,
    fire: 0,
    use: 0,
    skill: 0,
    ride: false,
    shield: o.t + 3,
    scale: old?.power?.includes(6) ? old.scale : 1,
    leg: 0,
    legs: old?.power?.includes(2) ? old.legs : 0,
    shards: 0,
    soul: 0,
    station: 0,
    step: 0,
    action: 1,
    lot: id % 12,
    law: id % 6,
    candidate: -1,
    level: 0,
    nextPower: o.rand(14),
    meter: 0,
    seat: null,
    vote: -1,
    facing: 0,
    breath: 100,
    box: 0,
    bump: 0,
    momentum: 0,
    changeAt: 0,
    breathAt: 0,
    gate: 0,
    under: 0,
    stun: 0,
    brake: 0,
    rush: 0,
    park: null,
    edit: null,
    rideTime: 0,
  };
  bind(b, presets[0][1]);
  b.ride = false;
  b.park = body(b.x + 1, b.z + 2.8);
  if (!k) b.shield = o.t + 4;
  return b;
}
export class Simulation {
  constructor(mode, ids, options = {}, data = null, seed = 1) {
    this.options = options;
    this.ids = ids;
    this.g = { god: false };
    this.m = { z: disasterFor(mode).kind === 'zombies' };
    this.q = makeState(mode, options, data, seed);
    this.t = 0;
    this.history = {};
    this.tapes = [];
    this.secret = {};
    this.inputs = {};
    this.signatures = {};
    this.sideShow = new SideShow(new Showrunner(seed));
    this.start();
  }
  rand(n) {
    const q = this.q;
    q.seed = (q.seed * 16807) % 2147483647;
    return q.seed % n;
  }
  start() {
    const prev = this.q,
      { mode, city } = prev,
      t = this.t;
    const q = (this.q = makeState(mode, this.options, city, prev.seed));
    q.round = prev.round + 1;
    q.serial = prev.serial;
    q.seq = prev.seq;
    q.feed = prev.feed.slice(0, 4);
    q.call = prev.call;
    this.inputs = {};
    this.history = {};
    this.tapes = [];
    this.nextTape = t;
    this.paceAt = t + 11;
    this.pace = new Map();
    Object.assign(q, {
      start: t,
      deadline: t + 150,
      intermission: 0,
      goal: 1,
      progress: 0,
      kills: 0,
      events: 0,
      votes: 0,
      teamTotals: [0, 0],
      usage: [0, 0, 0, 0, 0, 0],
      adaptation: -1,
      spawnAt: t + 2,
      evolve: t + 12,
      relief: t + 8,
      builds: 0,
      disaster: -1,
      eventEnd: 0,
      voteAt: t + 21,
      election: t + 26,
      economy: t + 2,
      music: -1,
      sites: [],
      fx: [],
      stunts: [],
      fires: [],
      wrecks: [],
      traffic: [],
      hazards: [],
      pickups: [],
      scrap: [],
      corpses: [],
      mobs: [],
      pods: [],
      boss: { id: 0, ...body(0, -8), hp: 0, max: 1 },
      helpers: [],
      echo: [],
      fuel: 100,
      air: 100,
      ammo: 0,
      zero: 0,
      previous: 0,
      law: -1,
      inner: t,
      nextInner: t,
      nextOrbit: t,
      nextAd: t + 15,
      intensity: 0,
      morale: 0,
      spawnMounted: false,
      ads: -1,
      ticked: true,
      news: '',
      until: t,
      slow: 0,
      race: false,
      teamGame: false,
      finished: false,
      success: false,
      task: '',
      stamp: 0,
    });
    chapterInfo(q);
    q.outbreak = q.undead || (q.type === 'war' && [2, 3, 5, 6, 8, 13, 14].includes(q.chapter));
    const arena = arenas[q.map];
    q.size = { x: arena[1], z: arena[2] };
    this.ids.forEach((id, i) => {
      q.crew[id] = entrant(id, i, prev.crew[id], this);
    });
    structures(this);
    this.collapse = new Collapse(q);
    this.sideShow.reset(this);
    initWorld(this);
    openField(this);
    if (
      q.custom === 1 ||
      q.type === 'city' ||
      (q.type === 'war' && [1, 2, 3, 4, 5, 14].includes(q.chapter)) ||
      (q.type === 'campaign' && [0, 2, 4].includes(q.index))
    )
      town(this);
    if (q.type === 'party') partyStart(this);
    else storyStart(this);
    if (q.type === 'lab') q.deadline = t + 360;
    for (const b of team(q)) {
      b.ride = q.spawnMounted;
      this.pace.set(b.id, b.ko + b.revives + b.builds + b.meter);
      if (b.ride) b.park = null;
      if (this.signatures[b.id]) this.join(b, this.signatures[b.id]);
    }
    for (let j = 0; j < 8; j++) this.pickup(mark(q, j, 0.35 + 0.17 * (j % 3)), this.rand(14));
    if (q.outbreak)
      for (let i = 0; i < 3 + Math.min(this.ids.length, 5); i++) this.spawn(this.rand(15), spot(q));
    if (!q.news) this.news(q.title + ' • ' + arena[0]);
    if (prev.poll) {
      // Count once at the boundary. A disconnected voter no longer has a ballot.
      const tally = prev.poll.map((_, i) => team(prev).filter((u) => !isBot(u) && u.pick === i).length);
      const high = Math.max(...tally);
      if (high) {
        const leaders = prev.poll.filter((_, i) => tally[i] === high);
        q.forecast = { id: leaders[this.rand(leaders.length)], at: t + 4.5 };
        this.news('The crew chose ' + calamities[q.forecast.id] + ' • Brace for impact');
      }
    }
  }
  join(b, d) {
    if (b.signed || !valid(d.kit)) return;
    const q = this.q,
      plan = cleanDesign(d.kit);
    this.signatures[b.id] = {
      kit: plan,
      secret: clean(d.secret, 11),
      pattern: clean(d.pattern, 3),
      mutation: clean(d.mutation, 13),
      role: clean(d.role, 7, b.id % 8),
      hero: clean(d.hero, 9),
      tool: clean(d.tool, 17, b.tool),
    };
    this.secret[b.id] = this.signatures[b.id].secret;
    acceptRig(this, b, plan);
    b.role = this.signatures[b.id].role;
    b.tool = this.signatures[b.id].tool;
    const hero = this.signatures[b.id].hero;
    if (q.city.loops.some((v) => v > 0) && hero > 0 && q.city.titles & (1 << (hero - 1))) b.hero = hero;
    if (!b.power.length) fuse(this, b, this.signatures[b.id].mutation, true);
    else b.nextPower = (b.power.at(-1) + 1) % 14;
    if (!b.ride) b.park = body(b.x + 1, b.z + 3);
  }
  input(id, msg) {
    const q = this.q,
      b = q.crew[id];
    if (!b || b.left || q.finished || !msg) return;
    if (msg.join) {
      if (msg.round === q.round) this.join(b, msg.join);
      return;
    }
    if (q.intermission) {
      if (msg.round === q.round && Number.isInteger(msg.pick) && msg.pick >= 0 && msg.pick < 3)
        b.pick = msg.pick;
      return;
    }
    if (msg.pick != null) return;
    const old = this.inputs[id];
    const k = clean(msg.buttons, 63);
    const fit = k & 16 ? (typeof msg.fit==='string' && msg.fit.length<=64 ? msg.fit : undefined) : old?.fit;
    this.inputs[id] = {
      x: axis(msg.x),
      y: axis(msg.y),
      fire: msg.fire === true,
      buttons: (old?.buttons || 0) | k,
      fit,
      cmd: clean(msg.cmd, 15) || old?.cmd || 0,
      until: this.t + 0.55,
    };
  }
  note(s) {
    this.q.news = String(s).slice(0, 125);
    this.q.until = this.t + 2.9;
    this.q.seq++;
  }
  news(s, clip) {
    const q = this.q;
    this.note(s);
    q.feed.unshift(q.news);
    q.feed.length = Math.min(8, q.feed.length);
    if (clip !== undefined) q.call = { i: clip % 36, seq: q.seq };
  }
  ray(a, b, k) {
    const q = this.q;
    q.fx.push({ x: a.x, z: a.z, u: b.x, w: b.z, id: ++q.serial, k, end: this.t + 0.26 });
    if (q.fx.length > 22) q.fx.shift();
  }
  burst(a, k) {
    this.ray(a, a, k);
  }
  spawn(kind, p, heavy = false) {
    return spawn(this, kind, p, heavy);
  }
  hurt(b, d, by) {
    return hurt(this, b, d, by);
  }
  hit(z, b, d) {
    return damage(this, z, b, d);
  }
  bossHit(b, d) {
    return bossHit(this, b, d);
  }
  revive(b) {
    return revive(this, b);
  }
  shoot(b, aim) {
    return shoot(this, b, aim);
  }
  catastrophe(i, b) {
    return catastrophe(this, i, b);
  }
  rival(b, u) {
    return !!(this.q.race && u && b !== u && (!this.q.teamGame || u.side !== b.side));
  }
  targets(b) {
    const q = this.q;
    return [
      ...q.mobs.filter((a) => a.hp > 0 && !(a.friend > this.t)),
      ...(q.boss.hp > 0 ? [q.boss] : []),
      ...living(q).filter((u) => this.rival(b, u) && !(u.disguise > this.t)),
    ];
  }
  pickup(p, k) {
    const q = this.q;
    if (q.pickups.length >= 18) q.pickups.shift();
    q.pickups.push({ ...point(p.x, p.z), id: ++q.serial, k });
  }
  vehicle(a, angle, speed, owner, parcel = false) {
    const q = this.q;
    if (q.traffic.length >= 24) q.traffic.shift();
    q.traffic.push({
      ...body(a.x, a.z),
      vx: Math.sin(angle) * speed,
      vz: Math.cos(angle) * speed,
      owner,
      parcel,
      angle,
      id: ++q.serial,
      until: this.t + 5,
    });
  }
  hazard(p, r, wait, damage, label, kind = -1, owner = -1) {
    const q = this.q;
    if (q.hazards.length >= 24) q.hazards.shift();
    q.hazards.push({
      ...bounded(q, p.x, p.z),
      r,
      at: this.t + wait,
      damage,
      label,
      kind,
      owner,
      id: ++q.serial,
    });
  }
  drop(p, r, k, owner = -1) {
    this.hazard(p, r, 0.96, k === 1 ? 24 : 17, ['House', 'Piano', 'Cake', 'Meteor'][k], k, owner);
  }
  smash(p, b) {
    const q = this.q;
    if (!p?.life || p.sealed) return;
    p.life = Math.max(0, p.life - 1);
    if (p.site != null) siteHealth(q, p);
    if (p.life) return;
    if (b) {
      this.collapse.kick(this, p, b, undefined, undefined, b.ride ? 1 : .85);
      b.points += 4;
      b.breaks++;
      b.coins += 2;
    }
    this.burst(p, 2);
    for (const a of q.props)
      if (a.life && a.base === p.id) {
        a.base = 0;
        a.v = 3;
        a.vx = this.rand(9) - 4;
        a.vz = this.rand(9) - 4;
      }
    if (p.site == null && !p.locked && q.scrap.length < 24 && this.rand(3) === 0)
      q.scrap.push({ x: p.x, z: p.z, k: 1 + this.rand(37), id: ++q.serial, at: this.t + 0.1 });
  }
  progress(b) {
    const q = this.q;
    return q.race ? (q.teamGame ? q.teamTotals[b.side] : b.meter) : q.progress;
  }
  score(b, n = 1) {
    const q = this.q;
    if (q.complete || q.finished || q.intermission || !b) return;
    b.points += n * 20;
    b.coins += n * 3;
    b.meter += n;
    if (q.teamGame) q.teamTotals[b.side] += n;
    q.progress = q.race ? Math.max(q.progress, this.progress(b)) : q.progress + n;
    if (this.progress(b) >= q.goal) {
      if (q.type === 'party' && q.index === 2 && !living(q).every((a) => q.game.rollers.includes(a.id))) {
        q.game.waiting = true;
        return;
      }
      q.complete = true;
      q.top = b.id;
    }
  }
  target(b) {
    const q = this.q;
    if (b.guideUntil > this.t) return { ...q.landmarks[b.scout], name: sites[q.map][b.scout], reach: 4 };
    if (b.locate > this.t && b.park) return { ...b.park, name: 'Your machine', reach: 4 };
    return q.type === 'party' ? partyGoal(this, b) : storyGoal(this, b);
  }
  echo(b, hostile) {
    const frames = this.history[b.id] || [];
    if (frames.length < 2) return;
    this.tapes = this.tapes.filter((e) => e.id !== b.id || e.hostile !== hostile);
    const ref = { owner: b.id, id: ++this.q.serial, hostile, stolen: false };
    this.tapes.push({
      id: b.id,
      ref,
      hostile,
      frames: frames.slice(-26),
      at: this.t,
      fire: this.t,
      until: this.t + 11,
    });
  }
  physics(b, dt) {
    const { q, t } = this;
    const grav = q.map === 9 ? q.zones[(b.x > 0 ? 1 : 0) + (b.z > 0 ? 2 : 0)] : 0;
    if (grav === 2) b.vx += dt * 15;
    if (grav === 3) b.vz -= dt * 15;
    const rising = q.zero > t || q.city.law === 3 || grav === 1;
    const low = hasPower(b, 4) || b.chute || b.under > t;
    const h = b.h;
    b.v -= dt * (rising ? 6 : low ? 11 : 24);
    if (b.debt > 0) b.v -= dt * Math.min(30, b.debt * 5);
    if (b.chute) b.v = Math.max(-3, b.v);
    if (hasPower(b, 1) && b.hover > t && b.v < 0) b.v = 0;
    b.h = clamp(b.h + b.v * dt, 0, 24);
    if (b.h <= 0) {
      b.v = 0;
      b.chute = false;
      if (h > 0 && q.foam > t) b.v = 11;
    }
    if (b.h === 24) b.v = Math.min(0, b.v);
    const s = q.map === 3 ? Math.max(0.22, Math.cos((b.z * Math.PI) / 50)) : 1;
    const next = bounded(q, b.x + (b.vx * dt) / s, b.z + b.vz * dt);
    const wall = Math.abs(next.x) > q.size.x - 1.1 || Math.abs(next.z) > q.size.z - 1.1;

    if (wall && b.bumpPower) {
      b.vx *= -0.83;
      b.vz *= -0.83;
    }
    b.x = next.x;
    b.z = next.z;
    if (!b.player) {
      const damp = Math.exp(-dt * 3);
      b.vx *= damp;
      b.vz *= damp;
    }
  }

  utility(b, action) {
    if(isBot(b) && [6,11,12,13].includes(action))return;
    const { q, t } = this;
    switch (action) {
      case 0:
        return this.use(b);
      case 1:
        board(this, b);
        break;
      case 2:
        if (!alterTrack(this, b)) construct(this, b);
        break;
      case 3:
        b.rig.active = !b.rig.active;
        this.note('Rig switch • ' + (b.rig.active ? 'on' : 'off'));
        break;
      case 4:
        if (b.coins < 5) return this.note('A fusion costs $5. Pick up a power for free.');
        b.coins -= 5;
        fuse(this, b, b.nextPower);
        break;
      case 5:
        if (b.hero) this.special(b);
        else {
          b.role = (b.role + 1) % 8;
          this.note('Next ghost role • ' + (b.role + 1));
        }
        break;
      case 6:
        if (q.type === 'party' && q.index === 3 && q.game.private > t) {
          this.secret[b.id] = ((this.secret[b.id] || 0) + 1) % 12;
          this.note(shortName(b) + ' filed a confidential disaster.');
          return;
        }
        b.vote = (b.vote + 1) % 12;
        this.note(shortName(b) + ' votes for ' + calamities[b.vote]);
        break;
      case 7:
        interact(this, b);
        break;
      case 8:
        pit(this, b);
        break;
      case 9:
        service(this, b);
        break;
      case 10:
        launch(this, b);
        break;
      case 11:
        q.city.trophyRig = cleanDesign(b.rig);
        b.copy = (b.copy || 0) + 1;
        this.note('Saved to the exhibition. Find it in Fleet.');
        break;
      case 12: {
        const names = team(q).filter(u=>!isBot(u));
        if(!names.length)return;
        const i = names.findIndex((a) => a.id === b.candidate);
        b.candidate = names[(i + 1) % names.length].id;
        this.note('You voted for ' + playerLabel(q, b.candidate));
        break;
      }
      case 13:
        b.law = (b.law + 1) % 6;
        this.note('Your platform • ' + bylaws[b.law]);
        break;
      case 14:
        b.lot = (b.lot + 1) % buildings.length;
        this.note('Building • ' + buildings[b.lot]);
        break;
      case 15:
        b.nextPower = (b.nextPower + 1) % 14;
        this.note('Next fusion • ' + mutations[b.nextPower]);
        break;
    }
  }
  special(b) {
    if (!b.hero || b.ult > this.t) return;
    const { q, t } = this;
    b.ult = t + 9;
    switch (b.hero) {
      case 1:
        q.surge = { x: b.x, z: b.z, start: t, hit: [b.id] };
        q.foam = t + 6;
        break;
      case 2:
        construct(this, b, 0, b, true);
        break;
      case 3:
        this.echo(b, false);
        break;
      case 4:
        for (const p of q.scrap) {
          p.x = b.x;
          p.z = b.z;
        }
        q.city.funds += 5;
        break;
      case 5:
        for (const a of this.targets(b).slice(0, 5)) this.drop(a, 4, 2, b.id);
        break;
      case 6:
        for (const u of living(q)) u.hp = Math.min(100, u.hp + 20);
        break;
      case 7:
        b.v = 21;
        b.orbit = t + 4;
        break;
      case 8:
        for (const a of this.targets(b)) {
          toward(a, b, 9);
          this.hit(a, b, 22);
        }
        break;
      case 9:
        for (const a of this.targets(b)) a.stall = t + 4;
        break;
    }
    this.news(titans[b.hero - 1] + ' • guest appearance');
  }
  use(b) {
    if (b.use > this.t) return;
    b.use = this.t + 0.24;
    b.guideUntil = 0;
    b.locate = 0;
    if (this.q.type === 'party') partyUse(this, b);
    else storyUse(this, b);
  }
  pilot(b, a, k, dt) {
    const { q, t } = this;
    if (b.shards && t > b.shards) {
      b.shards = 0;
      b.shield = 0;
      this.hurt(b, 99, { x: b.x + 1, z: b.z });
    }
    if (b.ghost) {
      if (a.fire || a.cmd) k |= 1;
      haunt(this, b, k);
      if (!b.ghost) return;
      const p = bounded(q, b.x + a.x * dt * 13, b.z - a.y * dt * 13);
      b.x = p.x;
      b.z = p.z;
      b.h = 1.6;
      return;
    }
    // A delayed, repeated weld must not turn into an unrelated Use action
    // just because this pilot left the pit in the previous tick.
    if (a.fit && b.edit?.page!==fitting) k &= ~16;
    if (b.edit) {
      editRig(this, b, a, k);
      return;
    }
    if (b.seat != null && crewStation(this, b, a, k, dt)) return;
    if (k & 2) b.tool = (b.tool + 1) % instrumentsCount;
    if (k & 4) {
      if (q.task === 'city' || q.task === 'choose') this.utility(b, 14);
      else b.action = (b.action + 1) % moves.length;
    }
    if (k & 16) this.utility(b, b.action);
    if (a.cmd) this.utility(b, a.cmd);
    if (k & 32) board(this, b);
    if (b.seat != null || b.edit) return;
    if (k & 1) this.use(b);
    if (Math.hypot(a.x, a.y) > 0.2) b.face = Math.atan2(a.x, -a.y);
    if (a.fire && b.fire <= t) this.shoot(b);
    if (b.hero && k & 8 && k & 16) this.special(b);
    if (q.type === 'party' && q.index === 8) return;
    if (b.ride && q.mood > t) {
      a = { ...a, x: clamp(a.x + 0.48 * Math.sin(t * 3 + b.id), -1, 1) };
    }
    if (b.stall > t || b.brake > t) {
      a = { x: 0, y: 0 };
      b.vx *= 0.5;
      b.vz *= 0.5;
    }
    if (b.stall > t && b.pin) {
      b.x = b.pin.x;
      b.z = b.pin.z;
    }
    if (b.ring > t) {
      Object.assign(b, front(b.center, t * 3 + b.id, 3));
    }
    const v = Math.hypot(b.vx, b.vz),
      jump = !!(k & 8);
    if (b.deck) b.deckJump = jump;
    if (jump && q.map === 4 && q.falling > t) b.chute = true;
    if (jump && b.h > 0.05 && b.hover > t && has(b, 1)) {
      b.hover = t;
      b.v = Math.min(b.v, -1.7);
    }
    if (jump && b.h < 0.05) {
      b.v = 10.4;
      b.hover = t + 1.1;
      b.jumped = t + 0.28;
      if (has(b, 2)) b.v += Math.min(6, b.legs * 0.67);
    }
    if (has(b, 10)) b.momentum = clamp(b.momentum + dt * (v > 4 ? 4 : -9), 0, 26);
    let speed =
      (b.ride ? 15 : 9) +
      (b.ride && q.city.law === 1 ? 3 : 0) +
      (has(b, 2) ? 1 + 0.4 * b.legs : 0) +
      (has(b, 10) ? b.momentum : 0);
    if (
      q.tide > ground(q, b.x, b.z, t) + b.h &&
      !b.boat &&
      !(b.under > t) &&
      !(b.ride && (b.rig.kit.includes(26) || b.rig.kit.includes(33)))
    )
      speed *= 0.68;
    if (q.icing > t) speed *= 0.84;
    if (b.sugar > t) speed *= 1.32;
    if (!b.ride && b.rush > t) speed *= 1.4;
    if (b.ride) {
      b.rideTime += dt;
      driver(this, b, a, k, dt, speed);
    } else {
      const ease = Math.min(1, dt * (b.rolling > t ? 1.5 : b.h ? 6 : 12));
      b.vx += (a.x * speed - b.vx) * ease;
      b.vz += (-a.y * speed - b.vz) * ease;
      this.physics(b, dt);
    }
    climb(q, b, t, dt, jump);
    ricochet(this, b);
    if (has(b, 3) && !(b.rewind > t)) restore(this, b);
    if (has(b, 4) && has(b, 10) && has(b, 6) && b.momentum > 14 && v > 15 && !(b.meteor > t)) {
      b.meteor = t + 3;
      b.v = 14;
      this.drop(front(b, b.face, 6), 5, 3, b.id);
    }
    if (b.h > 1 && !b.ride) b.air += dt;
    if (b.shards > t && b.fire <= t) this.shoot(b);
    if (b.under > t && b.breath <= 0) {
      b.under = 0;
      this.hurt(b, 8);
    } else if (!(b.under > t)) b.breath = Math.min(100, b.breath + dt * 15);
    if (q.foam > t && !b.h && this.rand(24) === 0) b.v = 11;
    for (const p of q.props)
      if (p.life) {
        if (p.platform && dist(b, p) < 2.6 && b.h < 0.35 && !(b.padAt > t)) {
          b.v = p.boost;
          b.padAt = t + 1;
        }
        if (p.foe && dist(b, p) < 1.55 && b.h < 1.4 && !b.ride) {
          impulse(b, p, 7);
          if (a.fire) this.smash(p, b);
        }
      }
    const i = q.pickups.findIndex((p) => dist(p, b) < 1.9);
    if (i >= 0) {
      const [p] = q.pickups.splice(i, 1);
      fuse(this, b, p.k);
      this.burst(b, 1);
    }
  }
  dynamics(dt) {
    const { q, t } = this;
    for (const p of q.props) {
      if (!p.life) continue;
      if (p.expires < t) p.life = 0;
      if (p.base) {
        const support = q.props.find((a) => a.id === p.base);
        if (support?.life) {
          p.h = support.h + 2.35;
          p.x = support.x;
          p.z = support.z;
          continue;
        }
        p.base = 0;
      }
      if (q.migration > t && !p.locked) {
        p.vx += dt * 17 * Math.cos(t + p.id);
        p.vz += dt * 17 * Math.sin(p.id * 2 + t);
        if (!p.h) p.v = 4;
      }
      if (p.vx || p.vz || p.v || p.h) {
        const high = p.h;
        this.physics(p, dt);
        if (high > 0 && !p.h && !p.platform && p.vx * p.vx + p.vz * p.vz > 1) {
          for (const z of q.mobs) if (dist(p, z) < 2.6) this.hit(z, team(q)[0], 32);
        }
      }
    }
    for (const h of q.hazards)
      if (t >= h.at) {
        const b = q.crew[h.owner];
        for (const u of living(q))
          if (dist(h, u) < h.r && u.h < 2.6 && (!b || this.rival(b, u))) {
            this.hurt(u, h.damage);
            u.v = 8;
            impulse(u, h, 9);
          }
        for (const p of q.props) if (p.life && !p.locked && dist(h, p) < h.r) this.smash(p, b);
        for (const z of q.mobs) if (dist(h, z) < h.r) this.hit(z, b || team(q)[0], h.kind === 1 ? 88 : 54);
        if (q.boss.hp && b && dist(h, q.boss) < h.r + 1.7) this.bossHit(b, 65);
        if (h.kind === 3) {
          carve(this, h, 3, 2.7);
          q.usage[4] += 2;
        }
        if (h.delivery != null) returned(this, h);
        this.burst(h, h.kind < 0 ? 0 : h.kind);
      }
    q.hazards = q.hazards.filter((h) => t < h.at);
    for (const car of q.traffic) {
      car.x += dt * car.vx;
      car.z += dt * car.vz;
      const driver = q.crew[car.owner];
      const u = nearest(
        car,
        living(q).filter((b) => b.h < 1.5 && (!driver || this.rival(b, driver))),
        2.3,
      );
      if (u) {
        this.hurt(u, 13, driver);
        impulse(u, car, 14);
        u.v = 10;
        car.until = t;
      }
      const z = nearest(car, driver ? this.targets(driver) : q.mobs, 2.8);
      if (z && driver) {
        this.hit(z, driver, 58);
        car.until = t;
      }
      if (car.parcel && (u || t + 3 > car.until)) {
        this.spawn(7, bounded(q, car.x, car.z));
        car.parcel = false;
      }
    }
    q.traffic = q.traffic.filter(
      (c) => t < c.until && Math.abs(c.x) <= q.size.x + 5 && Math.abs(c.z) <= q.size.z + 5,
    );
    q.fx = q.fx.filter((f) => f.end > t);
    if (t >= q.nextAd) {
      q.ads = this.rand(ads.length);
      q.adUntil = t + 4;
      q.nextAd = t + 21;
      if (!(q.until > t)) this.news(ads[q.ads], 16 + this.rand(20));
    }
    if (t >= this.nextTape) {
      this.nextTape = t + 0.18;
      for (const b of living(q)) {
        const frames = (this.history[b.id] ??= []);
        frames.push({ x: b.x, z: b.z, h: b.h, face: b.face, fire: b.fire > t, tool: b.tool });
        if (frames.length > 36) frames.shift();
      }
    }
    this.tapes = this.tapes.filter((e) => e.until > t && q.crew[e.id] && !e.ref.stolen);
    q.echo = this.tapes.map((e) => {
      const trace = e.frames[Math.floor((t - e.at) / 0.18) % e.frames.length],
        b = q.crew[e.id];
      const a = Object.assign(e.ref, trace);
      const target = nearest(a, e.hostile ? living(q) : this.targets(b), 15);
      if (target && t >= e.fire) {
        e.fire = t + (a.fire ? 0.64 : 1.4);
        this.ray(a, target, e.hostile ? 0 : 1);
        if (e.hostile) this.hurt(target, 9, a);
        else this.hit(target, b, 18);
      }
      return a;
    });
  }

  finish(ok) {
    const { q, t } = this,
      c = q.city;
    const leader = q.crew[q.top] || team(q).sort((a, b) => b.meter - a.meter || b.points - a.points)[0];
    q.top = leader?.id ?? 0;
    recordCrew(q);
    q.winners = ok
      ? team(q)
          .filter((b) => !q.race || (q.teamGame ? leader.side === b.side : leader === b))
          .map((b) => b.id)
      : [];
    if (ok) {
      c.wins++;
      c.funds += 8;
      c.gun = leader.tool;
      c.power = leader.power.at(-1) ?? 0;
      c.bestAir = Math.max(c.bestAir, Math.round(leader.air));
      if (q.type === 'war' && [5, 7, 10].includes(q.chapter)) {
        c.blueprint = cleanDesign(leader.rig);
        if (q.chapter === 10) {
          c.archive = c.sites.map((a) => a.slice());
          c.legacyGun = leader.tool;
          c.legacyPower = c.power;
        }
      }
      if (q.saveIndex >= 0) {
        const id = q.saveIndex;
        c.records[id] = (q.chapter + 1) % q.total;
        if (c.records[id]) {
          q.intermission = t + 6;
          const options = calamities.map((_, i) => i).filter((i) => i !== q.disaster);
          q.poll = Array.from({ length: 3 }, () => options.splice(this.rand(options.length), 1)[0]);
          this.news(
            'Checkpoint ' + (q.chapter + 1) + ' saved • ' + (q.chapter + 2) + ' of ' + q.total + ' next',
          );
          return;
        }
        c.loops[id]++;
        c.era++;
        c.trophyRig = cleanDesign(leader.rig);
        if (q.type === 'campaign' && q.index === 1) {
          c.road = Array(8).fill(null);
          c.fuel = 80;
        }
      }
    } else c.failures++;
    q.finished = true;
    q.success = ok;
    q.result = ok
      ? q.saveIndex >= 0
        ? 'New Game Plus • ' + q.total + ' chapters'
        : q.title + ' • ' + playerLabel(q, q.top) + ' MVP'
      : 'The universe filed a complaint';
  }
  step(dt) {
    if (this.q.finished) return;
    const q = this.q;
    this.t += dt;
    const t = this.t;
    if (q.intermission) {
      if (t >= q.intermission) this.start();
      return;
    }
    for (const b of team(q)) {
      const a = this.inputs[b.id] || { x: 0, y: 0 };
      if (a.until < t) {
        a.x = 0;
        a.y = 0;
        a.fire = false;
      }
      this.pilot(b, a, a.buttons || 0, dt);
      a.buttons = 0;
      a.fit = undefined;
      a.cmd = 0;
    }
    garagePhysics(this,dt);
    this.collapse.update(this);
    decks(this, dt);
    landscape(this, dt);
    worldTick(this, dt);
    fieldTick(this, dt);
    director(this, dt);
    this.sideShow.update(this);
    this.dynamics(dt);
    kitchen(this);
    horde(this, dt);
    glueStep(this, dt);
    bossTick(this, dt);
    assistants(this, dt);
    escorts(this, dt);
    civicTick(this);
    if (q.type === 'party') partyTick(this, dt);
    else storyTick(this, dt);
    for (const b of team(q)) {
      b.goal = this.target(b);
      b.goal = { x: b.goal.x, z: b.goal.z, name: b.goal.name, reach: b.goal.reach };
    }
    if (q.complete || t >= q.deadline) this.finish(!!q.complete);
  }
}
const instrumentsCount = 18;
const hasPower = (b, n) => !!b.power?.includes(n);
