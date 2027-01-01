import { closest, distance, side } from './floor.js';
import { Trial, beat, scatter, ready, choose, markTime, active } from './trials.js';

const swing = (t, index) => Math.sin(t * 1.19 + index * Math.PI) * 3.78;
function lampAt(p, q) {
  const lamps = q.light.lamps;
  if (q.zed) return lamps[0];
  return closest(p, lamps, (a) => distance(p, a) + (a.off > q.t ? 100 : 0) + (a.team === p.team ? 0 : 3));
}
export class Light extends Trial {
  constructor(s) {
    super(s, 4, 'Crew set free', 'Compañeros liberados');
    const q = s.q;
    this.a = q.light = { lamps: [], trapped: -1, next: 0, turn: 0 };
    for (const team of q.zed ? [0] : [0, 1]) {
      this.a.lamps.push({ team, x: 0, y: 4.55, z: side(team) * 6.8, marked: -1, off: 0, hit: -8, guard: -1 });
    }
    if (q.zed) this.trap();
  }
  trap() {
    const { s, a } = this,
      q = s.q;
    const options = s.players().filter((p) => active(q, p) && p !== s.owner());
    if (!options.length || s.players().filter((p) => !p.ghost).length < 2) return;
    const p = options[a.turn++ % options.length],
      lamp = a.lamps[0];
    a.trapped = p.id;
    a.since = q.t;
    lamp.z = -4.5 - (a.turn % 3) * 2;
    p.x = 0;
    p.z = lamp.z;
    p.vx = p.vz = p.vy = p.y = 0;
    p.immune = q.t + 9;
    s.note('Caught in the rigging! Mark it with Trick.', '¡Atrapado! Marca el foco con Truco.');
  }
  frozen(p) {
    return this.a.trapped === p.id;
  }
  release(advance) {
    const { s, a } = this,
      q = s.q;
    const p = q.crew[a.trapped];
    if (p && !p.left) {
      p.y = 1.05;
      p.vy = 6;
      p.immune = q.t + 2.5;
      if (advance) {
        p.hp = 3;
        s.flash(p.x, 1, p.z, '#68fddb', 'save');
        scatter(s, p, 6, 15, true);
      }
    }
    a.trapped = -1;
    a.next = q.t + 4.7;
    if (advance) this.advance();
  }
  action(p, c) {
    const { s, a } = this,
      q = s.q,
      carry = p === s.owner(),
      lamp = lampAt(p, q);
    if (!active(q, p)) return;
    if (a.trapped === p.id) {
      if (c.act || c.shoot) s.nudge(p, true);
      if (c.trick && p.ready <= q.t) {
        lamp.marked = p.team;
        markTime(q, p);
      }
      return true;
    }
    if (ready(q, p, c) && lamp.off <= q.t) {
      const cut = !q.zed && !carry && distance(p, lamp) < 2 && lamp.marked !== -1;
      if (cut) {
        p.vy = 11.9;
        lamp.off = q.t + 3.8;
        lamp.marked = -1;
        s.pose(p, 'block', 0.98);
        s.flash(lamp.x, lamp.y, lamp.z, '#ffac37', 'hit');
        s.note('Cable cut!', '¡Cable cortado!', 1.3);
      } else {
        lamp.marked = p.team;
        s.pose(p, 'pass', 0.34);
        s.flash(lamp.x, lamp.y, lamp.z, '#fff5bb', 'call');
        s.note('X marks the bank. Play to hit it.', 'Jugada para acertar en la X.', 1.4);
      }
      markTime(q, p, 0.22);
      return true;
    }
    if (!q.zed && !carry && c.hold && distance(p, lamp) < 1.92) {
      p.y = 2.76;
      p.vy = 0;
      p.block = q.t + 0.2;
      lamp.guard = p.id;
      s.pose(p, 'block', 0.24);
      return true;
    }
    if (carry && p.ready <= q.t && c.act) {
      const marked = closest(
        p,
        a.lamps.filter((l) => l.marked !== -1 && l.off <= q.t),
      );
      if (marked) {
        const time = 0.53 + distance(p, marked) * 0.019;
        s.shoot(p, {
          bank: true,
          board: { x: swing(q.t + time, marked.team), y: marked.y, z: marked.z },
          boardTime: time,
          duration: time + 0.62,
        });
        q.ball.lamp = marked.team;
        return true;
      }
    }
  }
  bank(p, b) {
    const { s, a } = this,
      q = s.q,
      lamp = a.lamps[b.lamp];
    if (!lamp) return;
    const defender = q.crew[lamp.guard];
    const covered = defender && p.team !== defender.team && distance(defender, lamp) < 2 && defender.block > q.t;
    if (lamp.off > q.t || lamp.marked === -1 || distance(lamp, b) > 0.85 || covered) {
      if (covered) defender.blocks++;
      s.miss(p, b, !!covered);
      return true;
    }
    b.points++;
    lamp.marked = -1;
    lamp.hit = q.t;
    s.flash(b.x, b.y, b.z, '#a7ff71', 'score');
    if (q.zed) {
      lamp.off = q.t + 2.6;
      if (a.trapped >= 0) {
        p.saves++;
        this.release(true);
      }
    } else s.note('Called it! Extra point if it drops.', '¡Cantado! Si entra, un punto extra.', 1.6);
  }
  step() {
    const { s, a } = this,
      q = s.q;
    for (const lamp of a.lamps) {
      lamp.x = swing(q.t, lamp.team);
      if (q.crew[lamp.guard]?.block <= q.t) lamp.guard = -1;
    }
    if (!q.zed) return;
    if (a.trapped >= 0) {
      const p = q.crew[a.trapped];
      if (!p || p.left || p.ghost || q.t - a.since > 12 || s.players().filter((v) => !v.ghost).length < 2) {
        this.release(false);
        return;
      }
      p.x = a.lamps[0].x;
      p.y = 0.88 + 0.19 * Math.cos(q.t * 3);
      p.z = a.lamps[0].z;
      if (s.owner() === p) s.loose(p.x, 1, p.z, 0, 2.3, 5);
    } else if (q.t >= a.next) this.trap();
  }
  bot(p, c) {
    const { s, a } = this,
      q = s.q,
      lamp = lampAt(p, q);
    if (q.zed && a.trapped === p.id) {
      c.trick = lamp.marked === -1;
      return;
    }
    if (!active(q, p)) return;
    if (s.owner() === p && (q.zed ? a.trapped >= 0 : p.id % 3 !== 0) && lamp.off <= q.t) {
      c.pass = c.shoot = c.trick = c.act = false;
      if (q.t - p.ballAt > 0.55) {
        c.trick = lamp.marked === -1;
        c.act = !c.trick && beat(q, p, 0.37);
      }
    } else if (!q.zed && p !== s.owner() && lamp.marked >= 0 && lamp.marked !== p.team && p.id % 3 === 0) {
      s.steer(c, lamp, p, 0.35);
      c.hold = true;
      c.trick = beat(q, p, 3.4) && distance(p, lamp) < 1.8;
    }
  }
}
export function lightHint(q, p, es) {
  const a = q.light,
    lamp = lampAt(p, q);
  if (a.trapped === p.id)
    return choose(es, 'Trick marks your lamp. Shoot to shove.', 'Truco para marcar. Tira para empujar.');
  if (q.zed && a.trapped < 0)
    return choose(es, 'Catch your breath. Another snag soon.', 'Toma aire. Pronto habrá otro rescate.');
  if (lamp.off > q.t) return choose(es, 'Lights out. Take the open layup!', '¡Sin luz! Aprovecha el aro libre.');
  if (lamp.marked < 0) return choose(es, 'Trick marks the swinging lamp.', 'Truco marca el reflector.');
  if (p.id === q.ball.owner || q.zed)
    return choose(es, 'Play with the ball to bank off the X.', 'Jugada con balón para rebotar en la X.');
  return choose(
    es,
    'Under the X, hold Play to climb or Trick to cut.',
    'Bajo la X, mantén Jugada para subir o Truco para cortar.',
  );
}
