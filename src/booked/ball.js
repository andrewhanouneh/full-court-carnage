import { clamp, closest, colors, distance, gravity, side, toward } from './floor.js';
import { stealTime, volleyLead } from './heartmath.js';
import { packPlay } from './cinema.js';

export function stillBall(x = 0, y = 1, z = 0) {
  return {
    x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    owner: -1,
    kind: 'loose',
    from: -1,
    to: -1,
    team: 0,
    bank: false,
    points: 2,
    start: 0,
  };
}
export function arc(b, target, duration) {
  const d = Math.max(0.12, duration);
  b.vx = (target.x - b.x) / d;
  b.vz = (target.z - b.z) / d;
  b.vy = (target.y - b.y) / d + (gravity * d) / 2;
}
function fly(b, dt) {
  b.x += b.vx * dt;
  b.z += b.vz * dt;
  b.y += (b.vy - (gravity * dt) / 2) * dt;
  b.vy -= gravity * dt;
}
const shoulder = (p) => ({ x: p.x, y: p.y + 1.36, z: p.z });
const sameCourt = (a, b) => a.down === b.down;
const eligible = (p) => p && !p.left && !p.ghost && !p.down;

// The host integrates one real ball. Marks and bank contacts are events on its
// path. Neither moving a hoop nor receiving a packet by itself awards points.
export class Possession {
  owner() {
    const b = this.q.ball;
    return b.kind === 'hold' ? this.q.crew[b.owner] || null : null;
  }
  hoop(team) {
    const q = this.q;
    return { x: q.rims[team].x, y: 3.05, z: q.rims[team].z ?? (q.l - 1.65) * side(team) };
  }
  sample(kind = 'run', force = false) {
    const { q, recording } = this,
      b = q.ball;
    if (q.zed || q.warm || q.finished || b.kind === 'custom') return;
    if (!force && this.sampleAt > q.t) return;
    this.sampleAt = q.t + 0.1;
    recording.push({ t: q.t, x: b.x, z: b.z, y: b.y, kind, seat: b.owner >= 0 ? b.owner : b.from });
    while (recording.length > 160 || (recording.length > 2 && recording[1].t < q.t - 6)) recording.shift();
  }
  rememberShot(b) {
    if (this.q.zed || this.q.warm) return;
    this.sample(b.dunk ? 'dunk' : 'catch', true);
    const play = packPlay(this.recording, this.q.t, this.q.w, this.q.l);
    if (play) this.recent[b.team] = play;
  }
  give(p) {
    if (!p || p.left || p.ghost) return false;
    const q = this.q;
    q.ball = { ...stillBall(p.x, p.y + 1.2, p.z), kind: 'hold', owner: p.id, team: p.team, from: p.id, start: q.t };
    p.ballAt = q.t;
    p.guard = q.t + 0.34;
    p.pose = 'dribble';
    p.until = q.t + 0.13;
    this.sample('catch', true);
    return true;
  }
  serve(team) {
    const q = this.q;
    const lineup = this.players().filter((v) => eligible(v) && v.team === team && !this.rule?.frozen?.(v));
    let p = closest(q.ball, lineup);
    if (q.zed && q.goal && lineup.length) {
      // Next touch goes around the team, instead of returning every dunk
      // to the bot already parked under the rim.
      const i = (this.inbound = (this.inbound ?? 0) + 1);
      const called = lineup.find((v) => v.called > q.t && !v.bot);
      const humans = lineup.filter((v) => !v.bot);
      const order = i % 2 === 0 && humans.length ? humans : lineup;
      p = called || order[Math.floor(i / 2) % order.length];
    }
    if (!p) {
      this.loose(0, 1, 0);
      return;
    }
    this.give(p);
    p.ready = Math.max(p.ready, this.q.t + (q.zed && q.goal ? 0.79 : 0.23));
    return p;
  }
  loose(x, y, z, vx = 0, vy = 4, vz = 0) {
    this.q.ball = { ...stillBall(x, y, z), vx, vy, vz, start: this.q.t };
  }
  shoot(p, opt = {}) {
    const q = this.q;
    if (this.owner() !== p || p.ghost) return false;
    const ring = this.hoop(p.team),
      range = distance(p, ring),
      dunk = !!opt.dunk;
    const target = { x: opt.x ?? ring.x, z: opt.z ?? ring.z, y: opt.y ?? ring.y };
    const duration = opt.duration ?? (dunk ? 0.34 : clamp(0.68 + range * 0.038, 0.72, 1.48));
    const b = (q.ball = {
      ...stillBall(p.x, p.y + 1.66, p.z),
      kind: 'shot',
      start: q.t,
      team: p.team,
      from: p.id,
      bank: !!opt.bank,
      points: opt.points ?? (range >= 6.75 ? 3 : 2),
      target,
      dunk,
      hitBoard: false,
      age: 0,
    });
    if (dunk) {
      b.y = 3.65;
      p.vy = p.y < 0.75 ? 7 : 3;
      p.vx = (ring.x - p.x) * 2;
      p.vz = (ring.z - p.z) * 2;
    }
    if (b.bank) {
      b.board = opt.board || {
        x: target.x + 0.26 * Math.sign(p.x - target.x),
        y: 3.85,
        z: target.z + side(p.team) * 0.75,
      };
      b.boardTime = opt.boardTime ?? duration * 0.76;
      arc(b, b.board, b.boardTime);
    } else arc(b, target, duration);
    b.duration = duration;
    this.pose(p, dunk ? 'slam' : 'shoot', dunk ? 0.63 : 0.46);
    p.attempts++;
    p.ready = q.t + 0.38;
    this.sample(dunk ? 'dunk' : 'shoot', true);
    this.rule.launch?.(p, b);
    return true;
  }
  partner(p, c) {
    const q = this.q,
      available = this.players().filter((v) => v !== p && sameCourt(p, v) && !v.ghost && p.team === v.team);
    return closest(p, available, (v) => {
      const d = distance(p, v),
        n = toward(p, v);
      return d * 0.28 - (n.x * c.aimX + n.z * c.aimZ) * 6 - (v.called > q.t ? 10 : 0) - (v.bot ? 0 : 1.4);
    });
  }
  pass(p, c, target = this.partner(p, c)) {
    if (this.owner() !== p) return false;
    const q = this.q,
      b = (q.ball = {
        ...stillBall(p.x, p.y + 1.37, p.z),
        kind: 'pass',
        start: q.t,
        team: p.team,
        from: p.id,
        to: target?.id ?? p.id,
        age: 0,
      });
    if (target) {
      const a = volleyLead(b, target, 14, 0.64);
      b.duration = clamp(distance(p, target) / 16, 0.28, 1.09);
      arc(b, { x: clamp(a.x, -q.w, q.w), z: clamp(a.z, -q.l, q.l), y: 1.33 }, b.duration);
      target.called = 0;
    } else {
      b.board = { ...this.hoop(p.team), y: 3.68 };
      b.boardTime = clamp(distance(b, b.board) / 19, 0.36, 1.0);
      b.duration = b.boardTime + 0.7;
      arc(b, b.board, b.boardTime);
    }
    p.ready = q.t + 0.24;
    this.pose(p, 'pass', 0.38);
    this.sample('pass', true);
    this.rule.launch?.(p, b);
    return true;
  }
  pose(p, key, span) {
    p.pose = key;
    p.until = this.q.t + span;
    p.span = span;
  }
  take(p, b) {
    this.give(p);
    this.flash(p.x, p.y + 1.5, p.z, colors[p.team], 'catch');
    if (b.team === p.team) {
      p.assist = b.from;
      if (b.from !== p.id) {
        p.combo = this.q.t + 1.25;
        this.q.crew[b.from].passes++;
      }
    } else p.steals++;
    this.rule.catch?.(p, b);
  }
  shootAtRim(p) {
    const q = this.q,
      hoop = this.hoop(p.team),
      range = distance(p, hoop);
    // A repeatable release. Under pressure sell a fake or pass for a clean look.
    const drift =
      p.fake > q.t || p.combo > q.t ? 0 : range > 16 ? 1.17 : range > 11 && Math.hypot(p.vx, p.vz) > 5 ? 0.72 : 0;
    this.shoot(p, { x: hoop.x + (p.x > 0 ? drift : -drift) });
    if (drift) this.note('Set your feet or get closer.', 'Detente o acércate.', 1.3);
  }
  ordinary(p, c) {
    const q = this.q,
      owner = this.owner();
    if (p.ready > q.t || p.stun > q.t) return;
    if (p.ghost) {
      if (c.act || c.shoot) this.nudge(p, true);
      return;
    }
    if (p === owner && !p.down) {
      if (c.trick) {
        this.pose(p, 'shoot', 0.23);
        p.fake = q.t + 0.95;
        p.ready = q.t + 0.17;
        for (const v of this.players())
          if (v.team !== p.team && !v.down && v.bot && distance(v, p) < 3.2 && v.y < 0.1) {
            v.vy = 6.6;
            v.block = 0;
            v.ready = q.t + 0.62;
          }
      } else if (c.pass) this.pass(p, c);
      else if (c.act) {
        const near = distance(p, this.hoop(p.team)) < 3;
        this.shoot(p, { dunk: near, bank: !near });
      } else if (c.shoot) this.shootAtRim(p);
      return;
    }
    if (c.pass) {
      p.called = q.t + 2;
      this.flash(p.x, p.y + 2.18, p.z, colors[p.team], 'call');
    }
    if (c.act || c.hold) {
      const ally = closest(
        p,
        this.players().filter((v) => v.ghost && v !== p && sameCourt(p, v) && (p.down || p.team === v.team)),
      );
      if (ally && distance(p, ally) < 2.15) {
        ally.help = (ally.help || 0) + this.delta;
        ally.helpAt = q.t;
        if (ally.help >= 0.67) {
          this.revive(ally);
          p.saves++;
          p.ready = q.t + 0.5;
        }
        return;
      }
    }
    if (c.shoot || c.act) {
      if (!p.down) {
        p.block = q.t + 0.44;
        this.pose(p, 'block', 0.5);
        if (
          owner &&
          owner.team !== p.team &&
          !owner.down &&
          distance(p, owner) < 1.65 &&
          owner.y < p.y + 1.05 &&
          owner.guard < q.t &&
          owner.fake < q.t
        ) {
          p.steals++;
          this.give(p);
          this.flash(p.x, 1.65, p.z, colors[p.team], 'pick');
          this.note('Clean steal!', '¡Robo limpio!', 1.1);
        }
      }
      this.nudge(p, false);
    } else if (c.trick && p.dash < q.t) {
      const n = Math.hypot(c.x, c.z) > 0.1 ? c : toward(p, q.ball);
      p.vx = n.x * 14;
      p.vz = n.z * 14;
      p.dash = q.t + 0.82;
      p.slide = q.t + 0.2;
    }
  }
  nudge(p, ghost) {
    const q = this.q;
    if (p.down || q.kind !== 'gym') {
      const z = closest(p, q.foes);
      if (z && distance(p, z) < (ghost ? 3.6 : 4.4)) {
        const n = toward(p, z);
        z.vx = n.x * 11;
        z.vz = n.z * 11;
        z.stun = q.t + 0.77;
        if (!ghost) {
          z.hp--;
          if (z.hp <= 0) p.kos++;
        }
        this.flash(z.x, 1.4, z.z, '#acf154', 'hit');
        this.pose(p, 'pass', 0.24);
      }
    }
    p.ready = q.t + (ghost ? 0.82 : 0.38);
  }
  basket(p, b) {
    if (this.rule.made?.(p, b) || this.q.ball !== b || b.kind !== 'shot') return;
    this.score(b.team, b.points, p);
    this.serve(this.q.zed && this.q.kind !== 'gym' ? 0 : 1 - b.team);
  }
  miss(p, b, blocked = false) {
    if (this.rule.miss?.(p, b, blocked) || this.q.ball !== b || b.kind !== 'shot') return;
    this.loose(b.x, Math.max(0.4, b.y), b.z, b.vx * 0.23, blocked ? 2 : 4, -side(b.team) * 4.5);
    this.flash(b.x, b.y, b.z, blocked ? '#ffb43e' : '#ffe6ab', blocked ? 'block' : 'rim');
  }
  // Sweep catches and blocks, including on steep short passes and moving gloves.
  reach(b, before) {
    const q = this.q;
    if (q.t - b.start < 0.09 || (b.kind === 'pass' && b.board && !b.hitBoard)) return false;
    let first = 2,
      grab;
    for (const p of this.players()) {
      if (!eligible(p) || p.stun > q.t || (b.from === p.id && !b.hitBoard)) continue;
      const rec = b.kind === 'pass' && p.id === b.to;
      const block = b.team !== p.team && p.block >= q.t;
      if (!rec && !block) continue;
      const h = block ? 2.04 : 1.36;
      const hand = { x: p.x, y: p.y + h, z: p.z };
      const t = stealTime(
        before,
        b,
        { x: p.x - p.vx * this.delta, y: hand.y - p.vy * this.delta, z: p.z - p.vz * this.delta },
        hand,
        rec ? 1.35 : 0.97,
      );
      if (t !== null && t < first) {
        first = t;
        grab = p;
      }
    }
    if (!grab) return false;
    if (b.kind === 'pass') this.take(grab, b);
    else {
      grab.blocks++;
      this.miss(q.crew[b.from], b, true);
      if (q.ball.kind === 'loose') {
        q.ball.vx = grab.vx;
        q.ball.vy = 4.8;
      }
    }
    return true;
  }
  ballStep(dt) {
    const q = this.q,
      b = q.ball,
      p = q.crew[b.from];
    if (b.kind === 'custom') return;
    if (b.kind === 'hold') {
      const u = this.owner();
      if (!eligible(u)) {
        this.loose(b.x, b.y, b.z);
        return;
      }
      const hand = Math.cos(u.face);
      b.x = u.x + Math.sin(u.face) * 0.31 - 0.42 * hand;
      b.z = u.z + hand * 0.31 + Math.sin(u.face) * 0.42;
      b.y = u.y + 1.22 - 0.91 * Math.abs(Math.sin((q.t - u.ballAt) * 7.8));
      return;
    }
    if (b.kind === 'loose') {
      fly(b, dt);
      if (b.y < 0.29) {
        b.y = 0.29;
        b.vy = Math.abs(b.vy) > 0.9 ? Math.abs(b.vy) * 0.58 : 0;
        b.vx *= 0.95;
        b.vz *= 0.95;
      }
      for (const [a, v, r] of [
        ['x', 'vx', q.w],
        ['z', 'vz', q.l],
      ])
        if (Math.abs(b[a]) > r - 0.31) {
          b[a] = Math.sign(b[a]) * (r - 0.31);
          b[v] *= -0.72;
        }
      const picker = closest(
        b,
        this.players().filter((v) => eligible(v) && v.stun <= q.t && v.y + 2.25 > b.y),
      );
      if (picker && distance(picker, b) < 1.17 && q.t > b.start + 0.15) this.give(picker);
      return;
    }
    const before = { x: b.x, y: b.y, z: b.z };
    const part = b.board && !b.hitBoard && b.age + dt + 1e-7 >= b.boardTime;
    if (part) {
      const tail = Math.min(dt, Math.max(0, b.age + dt - b.boardTime));
      fly(b, dt - tail);
      b.hitBoard = true;
      this.flash(b.x, b.y, b.z, '#fff28a', 'bank');
      this.sample('bank', true);
      if (this.rule.bank?.(p, b) || q.ball !== b || b.kind === 'custom') return;
      const end = b.kind === 'pass' ? shoulder(p) : b.target;
      arc(b, end, b.duration - b.boardTime);
      fly(b, tail);
    } else fly(b, dt);
    b.age += dt;
    if (this.rule.flight?.(p, b, before) || q.ball !== b || b.kind === 'custom') return;
    if (this.reach(b, before)) return;
    if (b.kind === 'pass') {
      if (b.age > b.duration + 0.32 || b.y <= 0.32) this.loose(b.x, 0.38, b.z, b.vx * 0.54, 3, b.vz * 0.54);
      return;
    }
    const rim = this.hoop(b.team);
    if (!b.line && (!b.board || b.hitBoard) && before.y >= rim.y && b.y <= rim.y && b.vy < 0) {
      const f = (before.y - rim.y) / (before.y - b.y || 1);
      const x = before.x + (b.x - before.x) * f,
        z = before.z + (b.z - before.z) * f;
      // Only a downward crossing through the current aperture can count.
      if (Math.hypot(x - rim.x, z - rim.z) <= 0.61) this.basket(p, b);
      else this.miss(p, b);
    } else if (b.y < 0.32 || b.age > 3.6) this.miss(p, b);
  }
}
