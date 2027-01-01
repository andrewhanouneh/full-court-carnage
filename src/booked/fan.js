import { distance, side, clamp } from './floor.js';
import { arc } from './ball.js';
import { Trial, ready, markTime, choose, beat, fraction } from './trials.js';

const seat = (team) => ({
  team,
  x: 0,
  z: side(team) * 7.42,
  fold: -9,
  wind: -9,
  ready: 0,
  up: [],
  load: 0,
  hole: false,
});
const fanZ = (a) => a.z + side(a.team) * 1.69;
export const holeCenter = (a) => ({ x: 0, y: 2, z: fanZ(a) });
export class Fan extends Trial {
  constructor(s) {
    super(s, 8, 'Swishes through paper', 'Canastas por el papel');
    this.a = s.q.fan = { ends: [seat(0), seat(1)], shots: 0, dunks: 0 };
    if (s.q.zed) this.fill();
  }
  fill() {
    const { s, a } = this,
      q = s.q,
      end = a.ends[0];
    for (let i = 0; i < 3; i++) {
      const f = s.foe((i - 1) * 1.47, end.z);
      f.target = { x: f.x, z: f.z, until: q.t + 3.6 };
      f.stun = q.t + 0.71;
    }
    end.line = q.t + 3.6;
  }
  snap(p, end) {
    const { s } = this,
      q = s.q;
    end.fold = q.t;
    end.ready = q.t + 5.68;
    end.up = [];
    end.by = p.id;
    const people = q.zed ? q.foes : s.players().filter((v) => v.team !== p.team && !v.ghost);
    for (const v of people) {
      if (Math.abs(v.x) > 3.47 || Math.abs(v.z - end.z) > 1.89 || v.y > 0.62) continue;
      end.up.push(v.id);
      v.vy = 11.36;
      v.vx = v.vz = 0;
      v.stun = q.t + 0.58;
      s.flash(v.x, 1, v.z, '#fff3b1', 'jump');
    }
    s.note(
      end.up.length ? 'Flick the fan now!' : 'Empty seats! Try a hard pass.',
      end.up.length ? '¡Agita el abanico!' : '¡Gradas vacías! Da un pase fuerte.',
      1,
    );
  }
  gust(p, end) {
    const { s } = this,
      q = s.q,
      rim = s.hoop(end.team);
    end.wind = q.t;
    for (const id of end.up) {
      const v = q.zed ? q.foes.find((f) => f.id === id) : q.crew[id];
      if (!v || v.left || v.ghost || v.y < 0.68) continue;
      const dt = 0.54;
      v.blown = { x: v.x, z: v.z, y: v.y, tx: rim.x, tz: rim.z, by: p.id, start: q.t };
      v.stun = q.t + dt + 0.35;
      v.vx = v.vz = v.vy = 0;
      s.flash(v.x, v.y + 1, v.z, '#e8ffbf', 'wind');
    }
    end.up = [];
    s.pose(p, 'pass', 0.36);
  }
  action(p, c) {
    const { s, a } = this,
      q = s.q,
      end = a.ends[p.team];
    if (p.ghost || p.ready > q.t || p.blown) return;
    if (ready(q, p, c)) {
      if (end.up.length && q.t - end.fold < 1.06) this.gust(p, end);
      else if (end.ready <= q.t) this.snap(p, end);
      markTime(q, p, 0.19);
      return true;
    }
    if (s.owner() === p) {
      if (c.pass && !end.hole) {
        // Thread a full-speed pass through the middle rib to punch a usable hole.
        const partner = s.partner(p, c);
        s.pass(p, c, partner);
        const b = q.ball;
        b.hard = true;
        b.to = -1;
        b.handoff = partner?.id ?? p.id;
        b.board = null;
        b.duration = clamp(distance(p, holeCenter(end)) / 23, 0.18, 1.04);
        arc(b, holeCenter(end), b.duration);
        return true;
      }
      if (c.act && end.hole) {
        const t = clamp(distance(p, holeCenter(end)) / 19, 0.34, 1.12);
        s.shoot(p, { bank: true, board: holeCenter(end), boardTime: t, duration: t + 0.67 });
        q.ball.thread = true;
        return true;
      }
    }
  }
  flight(p, b, before) {
    const { s, a } = this,
      q = s.q,
      end = a.ends[b.team],
      mid = holeCenter(end);
    if (b.hard && b.age + 1e-6 >= b.duration) {
      end.hole = true;
      end.rip = q.t;
      s.flash(mid.x, mid.y, mid.z, '#ffebb0', 'confetti');
      s.note('Hole punched. Play through it!', '¡Agujero! Jugada para atravesarlo.', 1.56);
      b.hard = false;
      b.to = b.handoff;
      const v = q.crew[b.to];
      if (!v || v.left || v.ghost) {
        s.loose(b.x, b.y, b.z);
        return true;
      }
      const duration = clamp(distance(mid, v) / 16, 0.25, 1.04);
      b.duration = b.age + duration;
      arc(b, { x: v.x + v.vx * 0.19, y: v.y + 1.35, z: v.z + v.vz * 0.19 }, duration);
      return true;
    }
    if (b.hard || b.thread || b.pierced) return;
    const delta = b.z - before.z;
    if (!delta || (mid.z - before.z) * (mid.z - b.z) > 0) return;
    const contact = clamp((mid.z - before.z) / delta, 0, 1);
    const x = before.x + (b.x - before.x) * contact,
      y = before.y + (b.y - before.y) * contact;
    if (Math.hypot(x, y) > 3.55 || y < 0) return;
    if (end.hole && Math.hypot(x, y - 2) < 0.71) {
      b.pierced = true;
      return;
    }
    if (b.kind === 'pass') s.loose(x, y, mid.z, b.vx * 0.11, 3, -b.vz * 0.26);
    else s.miss(p, b, true);
    return true;
  }
  bank(p, b) {
    if (b.thread) b.pierced = true;
  }
  made(p, b) {
    if (b.pierced) {
      b.points++;
      if (this.a.shots < 4) {
        this.a.shots++;
        this.advance();
      }
    }
  }
  step() {
    const { s, a } = this,
      q = s.q;
    for (const end of a.ends) {
      if (q.t > end.fold + 1.1) end.up = [];
      if (q.zed && end.team === 0 && end.ready < q.t + 1.8 && q.t > end.line) {
        for (const f of q.foes) if (!f.blown) f.target = { x: ((f.id % 3) - 1) * 1.57, z: end.z, until: q.t + 1.72 };
        if (q.foes.length < 3) this.fill();
        end.line = q.t + 1.46;
      }
    }
    for (const v of [...s.players(), ...q.foes]) {
      const b = v.blown;
      if (!b) continue;
      const u = fraction(q.t, b.start, 0.54);
      v.x = b.x * (1 - u) + b.tx * u;
      v.z = b.z * (1 - u) + b.tz * u;
      v.y = b.y * (1 - u) + 2.84 * u + 1.6 * Math.sin(u * Math.PI);
      if (u < 1) continue;
      const p = q.crew[b.by];
      s.score(p.team, 1, p);
      s.flash(v.x, 3, v.z, '#ffe166', 'confetti');
      if (q.zed) {
        v.hp = 0;
        if (a.dunks < 4) {
          a.dunks++;
          this.advance();
        }
      } else {
        if (s.owner() === v) s.loose(v.x, 3.25, v.z, 0, 4, side(v.team) * 4);
        v.vz = side(v.team) * 9;
        v.vy = 4;
      }
      v.blown = null;
    }
  }
  bot(p, c) {
    const { s, a } = this,
      q = s.q,
      end = a.ends[p.team];
    if (p.ghost) return;
    const pack = q.zed ? q.foes : s.players().filter((v) => v.team !== p.team && !v.ghost);
    const lift = pack.some((f) => Math.abs(f.x) < 3.1 && Math.abs(f.z - end.z) < 1.59 && f.y < 0.25);
    c.trick =
      (end.ready <= q.t && lift && beat(q, p, 0.67)) ||
      (end.up.length && q.t - end.fold > 0.37 && q.t - end.fold < 0.79);
    if (p === s.owner() && q.t - p.ballAt > 0.51) {
      c.pass = !end.hole;
      c.act = end.hole;
      c.shoot = false;
    }
  }
}
export function fanHint(q, p, es) {
  const end = q.fan.ends[p.team];
  if (q.zed && q.fan.shots >= 4)
    return choose(es, 'Trick twice. Blow the dead in. ', 'Truco dos veces. Encesta zombis. ') + q.fan.dunks + '/4';
  if (q.zed && q.fan.dunks >= 4)
    return choose(es, 'Play through the hole. ', 'Jugada por el agujero. ') + q.fan.shots + '/4';
  if (end.up.length) return choose(es, 'Trick again to blow them in!', '¡Otro Truco para encestarlos!');
  if (q.ball.owner === p.id)
    return end.hole
      ? choose(es, 'Play shoots through the hole.', 'Jugada tira por el agujero.')
      : choose(es, 'Pass to punch a hole.', 'Pasar perfora el abanico.');
  return choose(es, 'Trick folds the seats. Trick again for wind.', 'Truco pliega las gradas. Repite para soplar.');
}
