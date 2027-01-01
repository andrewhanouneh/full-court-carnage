import { card } from './program.js';
import { Possession, stillBall } from './ball.js';
import { blank, clamp, actions, colors, toward, closest, distance, bounds, side } from './floor.js';
import { unpackPlay } from './cinema.js';
import { Gym, gymHint } from './bookedGym.js';
import { Boss, bossHint } from './bookedBoss.js';
import { Buzzer, buzzerHint } from './buzzer.js';
import { Festival, festivalHint } from './festival.js';
import { Stunts, stuntHint } from './stunts.js';

const rulebook = {
  gym: [Gym, gymHint],
  buzzer: [Buzzer, buzzerHint],
  ...Object.fromEntries(['heart', 'chalk', 'ref', 'ear', 'foul'].map((key) => [key, [Boss, bossHint]])),
  ...Object.fromEntries(['light', 'cloth', 'lens', 'crowd', 'van'].map((key) => [key, [Festival, festivalHint]])),
  ...Object.fromEntries(['hand', 'wax', 'stilt', 'fan'].map((key) => [key, [Stunts, stuntHint]])),
};
const isBoss = (q) => rulebook[q.kind][0] === Boss;
export const hintFor = (q, p, es = false) => {
  if (q.warm) return es ? 'Repetición sin puntos. Intenta otra jugada.' : 'Same shot, no points. Change the ending.';
  if (q.finished) return (es ? q.outES : q.result) || '';
  if (p.ghost && !isBoss(q))
    return es ? 'Fantasma. Tira para empujar a la horda.' : 'Ghost. Shoot to shove the horde.';
  return rulebook[q.kind][1](q, p, es) || card(q.mode, es).hint;
};

const validSeat = (v) => Number.isInteger(v) && v >= 0 && v <= 7;
export function sanitizeMemory(input, now = Date.now()) {
  const s = input && typeof input === 'object' ? input : {};
  const current = (at) => Number.isFinite(at) && at <= now + 60000 && now - at < 12 * 3600e3;
  const fresh = current(s.at);
  const playedAt = s.playedAt ?? s.at,
    crashedAt = s.crashedAt ?? s.at;
  const validPos = (p) =>
    p && Number.isFinite(p.x) && Number.isFinite(p.z) && Math.abs(p.x) <= 10 && Math.abs(p.z) <= 17;
  const play = fresh && current(playedAt) && unpackPlay(s.play, 9, 14) ? s.play : null;
  const wreck =
    fresh && current(crashedAt) && validPos(s.wreck)
      ? {
          x: clamp(s.wreck.x, -8, 8),
          z: clamp(s.wreck.z, -12, 12),
          face: clamp(Number(s.wreck.face) || 0, -7, 7),
          wound: clamp(s.wreck.wound | 0, 0, 3),
        }
      : null;
  const pair = s.pair;
  const rematch =
    fresh && pair && validSeat(pair.a) && validSeat(pair.b) && pair.a !== pair.b && validPos(pair)
      ? { a: pair.a, b: pair.b, x: pair.x, z: pair.z }
      : null;
  return {
    at: fresh ? s.at : now,
    playedAt: play ? playedAt : null,
    crashedAt: wreck ? crashedAt : null,
    play,
    wreck,
    pair: rematch,
  };
}
export const saveKey = 'whymania-double-booked-1';
export function readMemory() {
  try {
    return sanitizeMemory(JSON.parse(localStorage.getItem(saveKey)));
  } catch {
    return sanitizeMemory();
  }
}
export function saveMemory(data) {
  try {
    localStorage.setItem(saveKey, JSON.stringify(sanitizeMemory(data)));
    return true;
  } catch {
    return false;
  }
}
export function newCourt(mode, round = 1) {
  const spec = card(mode);
  if (!spec) throw new RangeError('Unknown Double Booked event');
  return {
    mode,
    kind: spec.kind,
    zed: spec.zed,
    round,
    booked: true,
    teamGame: true,
    crew: {},
    time: 100,
    t: 0,
    score: [0, 0],
    spots: [0, 0],
    wave: 1,
    w: spec.kind === 'cloth' ? 10 : 9,
    l: spec.kind === 'lens' ? 7.5 : spec.kind === 'cloth' ? 13 : 14,
    rims: [{ x: 0 }, { x: 0 }],
    ball: stillBall(),
    foes: [],
    fx: [],
    seq: 0,
    result: '',
    outES: '',
    winner: -1,
    winners: [],
    finished: false,
    ticked: false,
    note: null,
    history: null,
    highlights: [],
    warm: 0,
  };
}
function player(id, team, bot, rank, total) {
  const heading = side(team),
    wave = rank % 4;
  return {
    id,
    team,
    side: team,
    down: false,
    bot: bot !== null,
    profile: bot ?? -1,
    x: total > 1 ? (wave % 2 ? -1 : 1) * (2.55 + Math.floor(wave / 2) * 3) : 0,
    y: 0,
    z: -heading * (rank < 4 ? 2.7 : 6.4),
    vx: 0,
    vy: 0,
    vz: 0,
    face: team ? 0 : Math.PI,
    hp: 3,
    ghost: false,
    stun: 0,
    immune: 0,
    points: 0,
    attempts: 0,
    steals: 0,
    passes: 0,
    saves: 0,
    kos: 0,
    blocks: 0,
    pose: 'idle',
    until: 0,
    span: 1,
    ready: 0,
    block: 0,
    guard: 0,
    stride: 0,
    slide: 0,
    dash: 0,
    fake: 0,
    combo: 0,
    called: 0,
    help: 0,
    helpAt: 0,
    left: false,
    yes: false,
  };
}
const axis = (n) => (Number.isFinite(n) ? clamp(n, -1, 1) : 0);
function normalize(c) {
  const n = Math.hypot(c.x, c.z);
  if (n > 1) {
    c.x /= n;
    c.z /= n;
  }
}

// Only the room host owns one of these. All guests send small edge/axis intents.
export class BookedSim extends Possession {
  constructor(mode, roster, options = {}) {
    super();
    const q = (this.q = newCourt(mode, options.round || 1));
    q.lastPlay = options.lastPlay === true && (q.kind === 'heart' || q.kind === 'gym');
    this.delta = 1 / 60;
    this.level = clamp(options.level ?? 1, 0, 2);
    this.nextFoe = 0;
    this.spawnAt = 2;
    this.recent = [];
    this.recording = [];
    this.profile = {};
    this.mode = mode;
    this.inputs = {};
    this.memory = sanitizeMemory(options.memory);
    this.calledPlayUntil = -1;
    this.calls = {};
    this.tactic = options.tactic || 'mix';
    this.noteAt = 0;
    this.source = options.round || 7919;
    this.meter = 0;
    const people = roster.filter((e) => validSeat(e.id));
    const taken = new Set(people.map((e) => e.id));
    const filled = people.slice();
    // Missing rotation slots are local to this sport. They never create connections.
    for (let i = 0; filled.length < 4 && i < 8; i++)
      if (!taken.has(i)) {
        filled.push({ id: i, profile: (i * 3 + mode) % 8, extra: true });
      }
    const counts = [0, 0];
    filled.forEach(({ id, profile, extra }, i) => {
      const team = q.zed ? 0 : i % 2;
      const p = player(
        id,
        team,
        validSeat(profile) ? profile : null,
        counts[team]++,
        q.zed ? filled.length : Math.ceil(filled.length / 2),
      );
      p.extra = !!extra;
      q.crew[id] = p;
    });
    const group = this.players();
    this.give(group[0]);
    this.rule = new rulebook[q.kind][0](this, options.post);
    if (q.kind === 'hand' && this.memory.pair) {
      const { a, b, x, z } = this.memory.pair;
      if (q.crew[a] && q.crew[b]) {
        q.warm = 4.4;
        this.startLineup = group.map((p) => ({ ...p }));
        for (const [id, d] of [
          [a, -1],
          [b, 1],
        ]) {
          const p = q.crew[id];
          p.x = x + 1.6 * d;
          p.z = z;
          bounds(p, q);
        }
        this.loose(x, 2, z, 0, 4, 0);
      }
      this.memory.pair = null;
    }
    q.ticked = true;
    this.saved = false;
  }
  random() {
    this.source = (Math.imul(this.source, 1664525) + 1013904223) >>> 0;
    return this.source / 4294967296;
  }
  players() {
    return Object.values(this.q.crew).filter((p) => !p.left);
  }
  relief(team) {
    // Local actors above the range of real network seats. Only the host
    // creates them, once per side, to keep an interrupted gym playable.
    const id = 8 + team;
    const v = player(id, team, (this.mode + id) % 8, 0, 1);
    v.extra = true;
    this.q.crew[id] = v;
    return v;
  }
  input(id, msg) {
    const q = this.q,
      p = q.crew[id];
    if (!p || p.left || p.bot || !msg || msg.round !== q.round) return false;
    if (q.finished) {
      const pair = q.remember;
      if (msg.again === true && pair && (pair.a === id || pair.b === id)) {
        p.yes = true;
        if (q.crew[pair.a]?.yes && q.crew[pair.b]?.yes) {
          if (!q.paired) q.acceptedAt = (q.after || 0) + 1.12;
          this.memory.pair = { ...pair };
          q.paired = true;
          this.saved = false;
        }
      }
      return true;
    }
    const prev = this.inputs[id];
    const c = {
      x: axis(msg.x),
      z: axis(msg.z),
      aimX: axis(msg.aimX),
      aimZ: axis(msg.aimZ),
      buttons: (prev?.buttons || 0) | (Number.isInteger(msg.buttons) ? msg.buttons & 31 : 0),
      hold: msg.hold === true,
      until: q.t + 0.43,
    };
    normalize(c);
    // A real call, shot, pull or held play gives the bench a few seconds
    // to finish the combination. Walking never spends a player's first try.
    if (c.buttons & 15 || c.hold || (q.boss && c.buttons & 16)) this.calledPlayUntil = q.t + 8;
    this.inputs[id] = c;
    return true;
  }
  read(p) {
    const q = this.q;
    if (p.bot) return this.think(p);
    const c = this.inputs[p.id];
    if (!c || c.until < q.t) return blank();
    const intent = { ...c };
    for (const [i, key] of actions.entries()) intent[key] = !!(c.buttons & (1 << i));
    c.buttons = 0;
    return intent;
  }
  substitute(id, profile) {
    const p = this.q.crew[id];
    if (!p || !validSeat(profile)) return;
    p.bot = true;
    p.profile = profile;
    p.left = false;
    p.yes = false;
    delete this.inputs[id];
    delete this.profile[id];
  }
  leave(id) {
    const p = this.q.crew[id];
    if (!p || p.left || p.bot) return;
    // A minimum lineup is required for the catch, handoff and rescue roles.
    // Keep the physical role available when a human departs a running court.
    const clock = this.q.clock;
    if (
      this.players().length <= 4 ||
      this.q.kind === 'gym' ||
      (clock?.shooter === id && clock.phase === 'aim') ||
      !this.players().some((v) => v.team === p.team && v !== p)
    ) {
      this.substitute(id, (id * 5 + 1) % 8);
      p.extra = true;
      this.note('Player left. A BOT took the open job.', 'Un jugador salió. Un BOT tomó su lugar.', 2);
    } else {
      p.left = true;
      if (this.owner() === p) this.loose(p.x, 1, p.z);
    }
  }
  note(en, es = en, seconds = 2) {
    const q = this.q;
    q.note = { en, es, until: q.t + seconds, n: ++q.seq };
  }
  flash(x, y, z, color, type = 'burst') {
    const q = this.q;
    q.fx.push({ x, y, z, color, type, at: q.t, n: ++q.seq });
    if (q.fx.length > 28) q.fx.shift();
  }
  score(team, points, p) {
    const q = this.q;
    if (q.finished || q.warm || !(team === 0 || team === 1) || !Number.isFinite(points)) return;
    if (points > 0 && q.ball.kind === 'shot' && q.ball.team === team && p?.id === q.ball.from) {
      this.rememberShot(q.ball);
      p.makes = (p.makes || 0) + 1;
      if (q.ball.dunk) p.dunks = (p.dunks || 0) + 1;
      if (q.ball.points >= 3) p.threes = (p.threes || 0) + 1;
    }
    q.score[team] += points;
    if (p && p.team === team) p.points += points;
    const ring = this.hoop(team);
    this.flash(ring.x, ring.y, ring.z, colors[team], 'score');
    q.highlights.push({ t: q.t, team, id: p?.id ?? -1, points });
    if (q.highlights.length > 6) q.highlights.shift();
    q.rims[team].swish = q.t;
  }
  finish(team, en, es = en) {
    const q = this.q;
    if (q.finished) return;
    q.finished = true;
    q.winner = team;
    q.result = en;
    q.outES = es;
    q.ended = q.t;
    q.winners =
      q.gym?.wonBy ||
      this.players()
        .filter((p) => p.team === team)
        .map((p) => p.id);
    if (!q.zed && this.recent[team]) {
      this.memory.play = this.recent[team];
      this.memory.playedAt = Date.now();
    }
    if (q.kind === 'hand' && q.remember) {
      for (const p of this.players()) if (p.bot) p.yes = true;
    }
    this.rule?.finish?.(team);
    this.memory.at = Date.now();
    this.saved = false;
  }
  finishScore() {
    const q = this.q,
      a = q.score[0],
      b = q.score[1];
    if (q.zed) {
      const won = (q.done ?? a) >= q.goal;
      return this.finish(
        won ? 0 : 1,
        won ? 'Last bus out!' : 'The dead kept the keys',
        won ? '¡Último autobús!' : 'Los muertos se quedaron las llaves',
      );
    }
    if (a === b) return this.finish(-1, 'Tie game • Tiny parade car', 'Empate • Desfile en carrito');
    this.finish(
      a > b ? 0 : 1,
      a > b ? 'Mint takes the cup' : 'Tomato takes the cup',
      a > b ? 'La copa es de Menta' : 'La copa es de Tomate',
    );
  }
  hurt(p, amount = 1) {
    const q = this.q;
    if (p.left || p.ghost || q.t < p.immune || this.god || q.finished) return;
    if (p.hp <= amount && this.rule.hurt?.(p)) return;
    p.hp = Math.max(0, p.hp - amount);
    p.immune = q.t + 1.9;
    this.pose(p, 'stagger', 0.38);
    this.flash(p.x, 1, p.z, '#ff7856', 'hit');
    if (!p.hp) {
      p.ghost = true;
      p.deadAt = q.t;
      if (this.owner() === p) this.loose(p.x, 1, p.z);
    }
  }
  revive(p, hp = 1) {
    if (!p || p.left) return;
    p.hp = clamp(hp, 1, 3);
    p.ghost = false;
    p.help = 0;
    p.immune = this.q.t + 2.6;
    p.stun = 0;
    this.flash(p.x, 1, p.z, '#5affbc', 'save');
  }
  foe(x, z) {
    const q = this.q;
    if (q.foes.length >= 26) return q.foes[0];
    const f = { id: ++this.nextFoe, x, z, y: 0, vx: 0, vz: 0, vy: 0, stun: 0, hp: 2, face: 0 };
    q.foes.push(f);
    return f;
  }
  steer(c, target, p, stop = 0.6) {
    const n = toward(p, target);
    c.aimX = n.x;
    c.aimZ = n.z;
    const run = distance(p, target) > stop;
    c.x = run ? n.x : 0;
    c.z = run ? n.z : 0;
  }

  think(p) {
    const q = this.q,
      c = blank(),
      b = q.ball,
      o = this.owner(),
      prefs = (this.profile[p.id] ??= { next: 0 });
    const rim = this.hoop(p.team);
    const mate = this.players().filter((v) => v !== p && v.down === p.down && (v.team === p.team || p.down));
    const lost = closest(
      p,
      mate.filter((v) => v.ghost),
    );
    const victim = closest(p, q.foes);
    const near = distance(p, rim),
      level = this.level;
    const shotWindow = q.t - p.ballAt,
      open = shotWindow > 1.45 - level * 0.22;
    const playmaker = p.profile === 1 || p.profile === 3;
    const think = q.t >= prefs.next;
    if (think) prefs.next = q.t + 0.31 - 0.072 * level + this.random() * 0.12;
    const help = lost && (!o || p !== o) && !p.ghost;
    if (p.ghost) {
      const cover = closest(
        p,
        mate.filter((v) => !v.ghost),
      );
      this.steer(c, cover || b, p, 1.1);
      c.shoot = think;
    } else if (help && (distance(p, lost) < 5 || p.profile === 3)) {
      this.steer(c, lost, p, 1.25);
      c.act = think;
      c.hold = true;
    } else if (p === o) {
      const danger = closest(
        p,
        this.players().filter((v) => v.team !== p.team && !v.ghost && !v.down),
      );
      const under = !!danger && distance(p, danger) < 2.5;
      const partner = this.partner(p, c);
      const call = partner?.called > q.t;
      const toPass =
        partner &&
        !partner.ghost &&
        (call || p.combo <= q.t) &&
        shotWindow > 0.44 &&
        (call || under || (playmaker && distance(partner, rim) + 2 < near));
      const sv = side(p.team);
      this.steer(c, { x: rim.x + Math.sin(q.t * 2 + p.id) * 1.65, z: rim.z - sv }, p, 1.15);
      if (think && toPass) c.pass = true;
      else if (think && near < 2.55) c.act = true;
      else if (think && under && p.fake < q.t && shotWindow < 1) c.trick = true;
      else if (open && near < (p.profile === 2 ? 11 : 8.4) && think) {
        c.shoot = true;
        c.x = c.z = 0;
      }
    } else if (!p.down && (b.kind === 'loose' || (b.kind === 'pass' && b.to === p.id))) {
      this.steer(c, b.kind === 'pass' ? { x: b.x + b.vx * 0.13, z: b.z + b.vz * 0.13 } : b, p, 0.28);
    } else if (!p.down && b.team !== p.team && b.kind !== 'custom') {
      const attacker = q.crew[b.from];
      const tz = o || b;
      const target = attacker && distance(p, tz) > 5 && p.id % 3 === 0 ? this.hoop(b.team) : tz;
      this.steer(c, { x: target.x, z: target.z + side(b.team) * 0.61 }, p, 0.45);
      if (think && distance(p, tz) < (level === 0 ? 1.55 : 2.5) && q.t > b.start + 0.25) {
        c.act = true;
        if (b.kind === 'shot' || attacker?.y > 0.55) c.jump = true;
      }
    } else {
      const towardRim = {
        x: rim.x + Math.sin(q.t * 0.91 + p.id * 4) * 5.6,
        z: rim.z - side(p.team) * (4 + 3 * Math.cos(q.t * 0.94 + p.id)),
      };
      let target = this.tactic === 'cover' || this.tactic === 'rally' ? o || b : towardRim;
      if (victim && distance(p, victim) < 5.6) target = victim;
      if (this.tactic === 'hold' && o) target = { x: Math.sign(p.x) * 5, z: -side(p.team) * 6 };
      if (this.rally?.until > q.t && p.team === this.rally.team) target = q.crew[this.rally.id] || target;
      this.steer(c, target, p, target === victim ? 2.4 : 1.6);
    }
    if (victim && distance(p, victim) < 3.5 && think && o !== p) c.shoot = true;
    this.rule.bot?.(p, c);
    // Leave the sleeve tip available. Once a player has been a ghost for
    // a whole rotation, the closest free helper tries to get them back.
    if (
      p.bot &&
      help &&
      q.zed &&
      q.boss &&
      !q.boss.free &&
      !q.lastPlay &&
      !lost.bot &&
      q.t - lost.deadAt > 4.2 &&
      !q.boss.touch &&
      q.boss.heart?.owner !== p.id &&
      ['live', 'reset', 'break', 'patrol'].includes(q.boss.phase)
    ) {
      const helper = closest(
        lost,
        this.players().filter((v) => v.bot && !v.ghost && v !== o && v.id !== q.boss.heart?.owner),
      );
      if (helper === p) {
        this.steer(c, lost, p, 1.31);
        c.trick = c.act = c.pass = c.shoot = false;
        c.hold = distance(p, lost) < 2.08;
      }
    }
    if (
      p.bot &&
      q.zed &&
      !p.ghost &&
      p === o &&
      !q.boss?.free &&
      this.calledPlayUntil < q.t &&
      ((q.kind === 'ref' && q.boss.phase === 'patrol') ||
        (q.kind === 'heart' && q.boss.phase === 'live') ||
        (q.kind === 'chalk' && q.boss.phase === 'break'))
    ) {
      const lead = closest(
        p,
        mate.filter((v) => !v.ghost && !v.bot),
      );
      if (lead) {
        this.steer(c, lead, p, 5.2);
        c.trick = c.act = c.shoot = c.hold = false;
        c.pass = think && shotWindow > 0.51;
      }
    }
    // A brand new crew should get the first move. Don't take over the
    // whole boss fight if the captain is still reading, even if they get
    // knocked over. Keep covering them and give them a chance to recover.
    const waiting = this.calledPlayUntil < 0 && !q.lastPlay && !q.boss?.free;
    if (q.zed && (q.goal || (waiting && q.boss)) && p.bot && !p.ghost) {
      const helpers = mate.filter((v) => !v.bot && !v.ghost && !this.rule.frozen?.(v));
      const request = closest(
        p,
        helpers.filter((v) => v.called > q.t),
      );
      const partner =
        request ||
        closest(p, helpers) ||
        (waiting &&
          closest(
            p,
            mate.filter((v) => !v.bot && v.ghost),
          ));
      // Wait on the captain during co-op stunt events. A silent crew gets
      // cover and the next pass instead of a completed trick in their lap.
      // Finish a swing or a drive already under way even after the call ends.
      if (partner && !this.rule.frozen?.(p) && (q.t > this.calledPlayUntil || (request && p === o))) {
        c.act = c.trick = c.shoot = c.pass = c.hold = c.jump = false;
        if (p === o) {
          this.steer(c, partner, p, 5.5);
          c.pass = !partner.ghost && think && shotWindow > 0.36;
        } else if (help) {
          this.steer(c, lost, p, 1.25);
          c.hold = distance(p, lost) < 2.1 && !['scrub', 'aim', 'windup', 'charge'].includes(q.boss?.phase);
        } else if (b.kind === 'loose' || (b.kind === 'pass' && b.to === p.id)) {
          this.steer(c, b, p, 0.32);
        } else {
          const angle = p.id * 2.4 + q.t * 0.29;
          this.steer(c, { x: partner.x + 3.7 * Math.cos(angle), z: partner.z + 3.7 * Math.sin(angle) }, p, 1.05);
          c.shoot = think && victim && distance(p, victim) < 3.25;
        }
      }
    }
    normalize(c);
    return c;
  }
  move(p, c, dt) {
    const q = this.q;
    if (p.helpAt + 0.45 < q.t) p.help = 0;
    if (p.until < q.t) p.pose = p.ghost ? 'ghost' : p === this.owner() ? 'dribble' : 'run';
    if (this.rule.frozen?.(p)) return;
    if (c.jump && p.stun <= q.t && p.y <= 0.005 && !p.ghost) {
      p.vy = 8.35;
      this.flash(p.x, 0.1, p.z, colors[p.team], 'jump');
    }
    const speed = (p.ghost ? 8.7 : p.bot ? 6.05 + this.level * 0.48 : 7.45) * (p.stun > q.t ? 0 : 1);
    const gain = 1 - Math.exp(-dt * (p.slide > q.t ? 0.66 : p.stun > q.t ? 3 : p.y > 0.1 ? 4 : 15));
    p.vx += (c.x * speed - p.vx) * gain;
    p.vz += (c.z * speed - p.vz) * gain;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.y += p.vy * dt - 11.5 * dt * dt;
    p.vy -= 23 * dt;
    if (p.y < 0) {
      p.y = 0;
      p.vy = 0;
    }
    p.stride = (p.stride + Math.hypot(p.vx, p.vz) * dt * 1.9) % (Math.PI * 2);
    const target = p === this.owner() ? this.hoop(p.team) : q.ball;
    const idle = toward(p, target);
    const ix = Math.abs(c.x) + Math.abs(c.z) > 0.1 ? c.x : idle.x,
      iz = Math.abs(c.x) + Math.abs(c.z) > 0.1 ? c.z : idle.z;
    if (ix || iz) {
      const angle = Math.atan2(ix, iz) - p.face;
      p.face += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 18);
      if (Math.abs(p.face) > Math.PI * 2) p.face %= Math.PI * 2;
    }
    bounds(p, q);
  }
  zombies(dt) {
    const q = this.q,
      gym = q.kind === 'gym';
    const victims = this.players().filter((p) => !p.ghost && (!gym || p.down));
    if ((q.zed || gym) && !isBoss(q) && q.kind !== 'buzzer' && q.t >= this.spawnAt && victims.length) {
      if (q.foes.length < (gym ? 8 : 5 + 2 * q.wave)) {
        const f = this.foe(q.w * (this.random() * 1.65 - 0.825), q.l * (this.nextFoe % 2 ? 0.88 : -0.88));
        f.stun = q.t + 0.42;
        this.flash(f.x, 0.1, f.z, '#bc9dff', 'spawn');
      }
      this.spawnAt = q.t + (gym ? 2.9 : Math.max(1.05, 2.6 - q.wave * 0.34));
    }
    for (const f of q.foes) {
      if (f.hp <= 0 || f.hiding > q.t) continue;
      const prey = closest(f, victims),
        goal = f.target?.until > q.t ? f.target : prey;
      const n = goal ? toward(f, goal) : { x: 0, z: 0 };
      const halted = f.stun > q.t,
        speed = halted ? 0 : 1.85 + (f.id % 3) * 0.4 + q.wave * 0.17;
      const gain = Math.min(1, dt * (f.slide > q.t ? 0.24 : halted ? 3 : 5));
      f.vx += (n.x * speed - f.vx) * gain;
      f.vz += (n.z * speed - f.vz) * gain;
      if (!halted) f.face = Math.atan2(n.x, n.z);
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      f.vy = (f.vy || 0) - dt * 19;
      f.y = Math.max(0, f.y + dt * f.vy);
      if (f.y === 0) f.vy = 0;
      bounds(f, q);
      if (!halted && goal === prey && prey && distance(f, prey) < 1.12 && Math.abs(f.y - prey.y) < 1.13)
        this.hurt(prey);
    }
    q.foes = q.foes.filter((f) => f.hp > 0);
    if (
      q.zed &&
      !gym &&
      !isBoss(q) &&
      q.kind !== 'buzzer' &&
      !victims.length &&
      !q.warm &&
      this.players().every((p) => p.ghost && q.t - p.deadAt > 1.8)
    )
      this.finish(1, 'The bench is haunted', 'La banca está embrujada');
  }
  tipOff() {
    // A late lob can still be in mid-swing when practice ends. Restore
    // positions, health and stats, but honor departures and substitutions.
    const q = this.q;
    for (const start of this.startLineup) {
      const { bot, extra, left, profile } = q.crew[start.id];
      q.crew[start.id] = { ...start, bot, extra, left, profile };
    }
    this.startLineup = null;
    this.inputs = {};
    this.profile = {};
    this.calledPlayUntil = -1;
    this.rally = null;
    this.spawnAt = q.t + 2;
    this.inbound = 0;
    this.recording = [];
    q.fx = [];
    q.foes = [];
    q.note = null;
    q.rims = [{ x: 0 }, { x: 0 }];
    this.rule = new rulebook[q.kind][0](this);
    this.give(this.players().find((p) => p.team === 0));
  }
  step(dt = 1 / 60) {
    const q = this.q;
    if (q.finished) return;
    this.delta = dt;
    q.t += dt;
    q.fx = q.fx.filter((x) => x.at > q.t - 1.2);
    if (q.note?.until <= q.t) q.note = null;
    if (q.warm) {
      q.warm = Math.max(0, q.warm - dt);
      if (!q.warm) {
        this.tipOff();
        return;
      }
    } else if (!this.rule.ownsClock) q.time = Math.max(0, q.time - dt);
    if (!isBoss(q)) q.wave = 1 + Math.min(2, Math.floor(q.t / 32));
    const players = this.players();
    // Snapshot all decisions before applying them. A bot can't react to an
    // action made later in the same step by a lower-numbered seat.
    const planned = players.map((p) => this.read(p));
    for (const [i, p] of players.entries()) this.move(p, planned[i], dt);
    for (const [i, p] of players.entries()) {
      for (let k = i + 1; k < players.length; k++) {
        const v = players[k];
        if (
          p.ghost ||
          v.ghost ||
          v.down !== p.down ||
          Math.abs(v.y - p.y) > 0.9 ||
          this.rule.frozen?.(v) ||
          this.rule.frozen?.(p)
        )
          continue;
        const gap = distance(v, p);
        if (gap < 0.76) {
          const n = gap ? toward(p, v) : { x: 1, z: 0 };
          const dx = n.x * (0.76 - gap) * 0.5,
            dz = n.z * (0.76 - gap) * 0.5;
          v.x += dx;
          v.z += dz;
          p.x -= dx;
          p.z -= dz;
          bounds(v, q);
          bounds(p, q);
        }
      }
      const c = planned[i];
      if (!q.finished && p.stun <= q.t && !this.rule.action?.(p, c)) this.ordinary(p, c);
      p.side = p.team;
    }
    if (!q.finished) this.rule.step(dt);
    if (!q.finished) this.ballStep(dt);
    if (!q.finished) this.zombies(dt);
    this.sample();
    if (!q.finished && !q.warm && q.time <= 0 && !this.rule.expire?.()) this.finishScore();
  }
}
