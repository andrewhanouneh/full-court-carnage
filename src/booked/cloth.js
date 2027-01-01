import { distance, side, closest } from './floor.js';
import { Trial, active, ready, markTime, choose, beat } from './trials.js';

export const napkinStep = 3.34;
export const opening = 0.91;
const nextX = (a) => (a.to === a.x ? a.x + napkinStep * a.direction : a.to);
export const hem = (a) => ({ x: a.x, z: a.z - side(a.team) * 2.55 });
export const preview = (a) => (a.to !== a.x ? a.to : nextX(a));
const stitch = 0.53;

export class Cloth extends Trial {
  constructor(s) {
    super(s, 7, 'Place settings washed', 'Cubiertos lavados');
    const q = s.q;
    this.a = q.cloth = {
      ends: [0, 1].map((team) => ({
        team,
        x: 0,
        to: 0,
        z: s.hoop(team).z,
        direction: team ? -1 : 1,
        lock: 0,
        pin: -1,
        ready: 0,
        epoch: 0,
        invite: 0,
        shot: -1,
        tug: -10,
      })),
      hatch: { x: 6, z: 4 },
      loads: [],
      plates: 0,
    };
    this.sample = new Map();
    if (q.zed) for (let i = -1; i < 2; i++) s.foe(i * 2, -5 + Math.abs(i));
  }
  pinned(a) {
    const { s } = this,
      q = s.q;
    if (q.zed) return -1;
    return (
      s.players().find((v) => active(q, v) && v.team !== a.team && v.y < 0.19 && distance(v, hem(a)) <= 1.1)?.id ?? -1
    );
  }
  tug(p, a) {
    const { s } = this,
      q = s.q;
    a.pin = this.pinned(a);
    if (a.ready > q.t || a.pin >= 0 || a.to !== a.x) {
      if (!p.bot)
        s.note(
          a.pin >= 0 ? 'Hem pinned. Try a shot.' : 'Ring rolling back…',
          a.pin >= 0 ? 'Mantel sujeto. Tira.' : 'Vuelve el servilletero…',
          0.75,
        );
      return;
    }
    a.to = nextX(a);
    a.lock = q.t + stitch;
    a.tug = q.t;
    a.ready = q.t + 2.6;
    s.pose(p, 'pass', 0.42);
    markTime(q, p);
    s.flash(a.to, 0.24, a.z, '#fff09c', 'call');
  }
  action(p, c) {
    const { s, a } = this,
      q = s.q;
    if (!ready(q, p, c)) return;
    const end = a.ends[p.team];
    if (s.owner() === p && !q.zed) {
      const x = nextX(end);
      s.shoot(p, { x, duration: 1.43 });
      q.ball.wide = x;
      end.shot = p.id;
      s.note('Wide! Someone pull the ring!', '¡Fuera! ¡Tiren del aro!', 1.2);
    } else this.tug(p, end);
    return true;
  }
  launch(p, b) {
    if (b.kind === 'shot') {
      // Embroidered pockets sit upright. Track forward crossings of the goal plane.
      b.line = true;
      if (b.bank) {
        b.board.z = b.target.z - side(b.team) * 1.35;
        b.vz = (b.board.z - b.z) / b.boardTime;
      }
    }
  }
  flight(p, b, from) {
    if (b.kind !== 'shot' || (b.bank && !b.hitBoard)) return;
    const { s } = this,
      a = this.a.ends[b.team],
      sign = side(b.team),
      dz = b.z - from.z;
    if (dz * sign <= 0 || (a.z - from.z) * sign < 0 || (a.z - b.z) * sign > 1e-7) return;
    const t = (a.z - from.z) / dz,
      x = from.x + (b.x - from.x) * t,
      y = from.y + (b.y - from.y) * t;
    if (Math.abs(x - a.x) <= opening && Math.abs(y - 3.05) <= 0.83) s.basket(p, b);
    else s.miss(p, b);
    return true;
  }
  made(p) {
    const q = this.s.q;
    if (q.zed) {
      this.a.ends[0].invite = q.t + 4.4;
      this.s.note('The dinner bell is ringing!', '¡A cenar!', 1.28);
    }
    this.a.ends[p.team].shot = -1;
  }
  wash(f, end) {
    const { s, a } = this,
      q = s.q;
    this.sample.delete(f.id);
    f.hiding = q.t + 3.8;
    f.stun = f.hiding;
    f.vx = f.vz = 0;
    a.loads.push({ id: f.id, exit: f.hiding });
    s.flash(end.x, 1, end.z, '#baf8ff', 'suds');
    s.note('Hot plates! Check the hatch.', '¡Quema! Cuidado con la salida.', 1.5);
    a.plates++;
    s.score(0, 1);
    this.advance();
  }
  step() {
    const { s, a } = this,
      q = s.q;
    for (const end of a.ends) {
      end.pin = this.pinned(end);
      if (end.x !== end.to) {
        // Pinning before the embroidered edge locks cancels the shift cleanly.
        if (end.pin >= 0) {
          end.to = end.x;
          end.lock = 0;
          s.flash(end.x, 0.3, end.z, '#ff6652', 'block');
        } else if (end.lock <= q.t) {
          end.x = end.to;
          end.epoch++;
          end.lock = 0;
          if (Math.abs(end.x) > napkinStep * 1.5) end.direction *= -1;
          q.rims[end.team].x = end.x;
          end.invite = q.t + 5.5;
          s.flash(end.x, 0.4, end.z, '#adff7d', 'save');
        }
      }
    }
    if (!q.zed) return;
    const end = a.ends[0];
    for (const f of q.foes) {
      if (f.hiding > q.t || f.hp <= 0) continue;
      const prev = this.sample.get(f.id);
      if (prev && prev.epoch === end.epoch && prev.z > end.z && f.z <= end.z) {
        const u = (prev.z - end.z) / (prev.z - f.z);
        if (Math.abs(prev.x + (f.x - prev.x) * u - end.x) <= opening) {
          this.wash(f, end);
          continue;
        }
      }
      if (end.invite > q.t && !(f.hiding > q.t - 3) && f.z > end.z && distance(f, end) < 18)
        f.target = { x: end.x, z: end.z - 1.6, until: q.t + 0.2 };
      this.sample.set(f.id, { x: f.x, z: f.z, epoch: end.epoch });
    }
    a.loads = a.loads.filter((load) => {
      if (load.exit > q.t) return true;
      const f = q.foes.find((v) => v.id === load.id);
      if (f) {
        Object.assign(f, {
          x: a.hatch.x,
          z: a.hatch.z,
          y: 0.4,
          vy: 6.1,
          vx: -7,
          vz: -2,
          plate: true,
          stun: q.t + 0.36,
          target: null,
          hp: 3,
        });
        this.sample.delete(f.id);
        s.flash(f.x, 1, f.z, '#fff1cd', 'suds');
        for (const p of s.players()) if (distance(f, p) < 1.6) s.hurt(p);
      }
      return false;
    });
  }
  bot(p, c) {
    const { s, a } = this,
      q = s.q,
      end = a.ends[p.team],
      b = q.ball;
    if (q.zed) {
      if (p !== s.owner() && end.invite > q.t && !c.hold) {
        c.shoot = c.act = false;
        const x = p.id % 2 ? 7 : -7;
        s.steer(c, { x, z: -5 + (p.id % 4) * 2 }, p, 0.65);
        if (q.ball.kind === 'loose') s.steer(c, q.ball, p);
      }
      if (p !== s.owner() && end.ready <= q.t && end.invite < q.t + 0.46 && beat(q, p, 0.75)) c.trick = true;
      else if (p === s.owner()) {
        c.trick = false;
        if (q.t - p.ballAt > 1.5) c.shoot = true;
      }
      return;
    }
    c.trick = false;
    if (s.owner() === p && q.t - p.ballAt > 0.87 && end.ready <= q.t && end.pin === -1 && p.id % 3 !== 0) {
      c.trick = true;
    } else if (
      b.kind === 'shot' &&
      b.wide !== undefined &&
      b.team === p.team &&
      b.from !== p.id &&
      b.age > 0.21 &&
      b.age < 0.81 &&
      end.ready <= q.t
    )
      c.trick = true;
    else if (b.team !== p.team && p.id % 3 === 0) {
      const rival = a.ends[1 - p.team];
      if (distance(p, rival) < 9) s.steer(c, hem(rival), p, 0.45);
    }
    if (q.zed === false && b.kind === 'hold' && b.team === p.team && p !== s.owner()) {
      const defender = closest(
        p,
        s.players().filter((v) => v.team !== p.team),
      );
      if (defender && end.pin === defender.id) s.steer(c, { x: end.x - 2.7, z: end.z - side(p.team) * 1.4 }, p);
    }
  }
}
export function clothHint(q, p, es) {
  const a = q.cloth,
    end = a.ends[p.team];
  if (q.zed) {
    const left = a.loads[0]?.exit - q.t;
    if (left > 0) return choose(es, 'Clear the red hatch  ', 'Cuidado con la salida roja  ') + left.toFixed(1) + 's';
    return choose(
      es,
      'Trick slides the washer. Score to ring for dinner.',
      'Truco mueve la máquina. Anota para llamar a cenar.',
    );
  }
  if (q.ball.team !== p.team)
    return choose(es, 'Stand on the hem to pin their goal.', 'Pisa el borde para fijar su aro.');
  if (end.pin >= 0) return choose(es, 'Pinned. Shoot at the solid rim.', 'Aro fijo. Tira al borde sólido.');
  if (q.ball.wide !== undefined && end.tug < q.ball.start && p.id !== q.ball.from)
    return choose(es, 'Trick! Slide it under the shot.', '¡Truco! Mueve el aro bajo el tiro.');
  if (p.id === q.ball.owner)
    return choose(es, 'Trick shoots wide. A friend pulls the ring.', 'Truco desvía el tiro. Otro mueve el aro.');
  return choose(es, 'Trick pulls the goal to the stitches.', 'Truco lleva el aro a las puntadas.');
}
