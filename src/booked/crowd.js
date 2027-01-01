import { closest, distance, side, clamp } from './floor.js';
import { arc } from './ball.js';
import { Trial, ready, choose, markTime, launchAway, beat } from './trials.js';

function rails(team, t, ride) {
  const angle = t * 0.81 + team * Math.PI;
  const sweep = team === 0 && ride > 0 && t >= ride ? Math.sin(Math.PI * clamp((t - ride) / 5.4, 0, 1)) : 0;
  return { x: Math.sin(angle) * 5.65, y: 3.05, z: 12.35 * side(team) + sweep * 21.4 };
}
export class Crowd extends Trial {
  constructor(s) {
    super(s, 4, 'Escape baskets', 'Canastas de fuga');
    this.a = s.q.crowd = {
      teams: [0, 1].map(() => ({ up: 0, ready: 0, lean: 0, leanAt: -5, since: -5 })),
      switch: [
        { x: -5.6, z: 0 },
        { x: 5.6, z: 0 },
      ],
      ride: -9,
      ready: 0,
      cleared: 0,
    };
  }
  action(p, c) {
    const { s, a } = this,
      q = s.q,
      team = p.team;
    if (p.ghost || p.ready > q.t) return;
    const ride = closest(p, a.switch);
    if (q.zed && distance(p, ride) < 1.92 && (c.trick || c.act) && q.t >= a.ready) {
      a.ride = q.t;
      a.ready = q.t + 9;
      s.pose(p, 'pass', 0.35);
      markTime(q, p, 0.36);
      s.note('Track switched. Follow that basket!', '¡Cambio de vía! ¡Sigue al aro!');
      s.flash(ride.x, 1.2, ride.z, '#ffc04f', 'bank');
      return true;
    }
    if (!q.zed && s.owner() !== p && ready(q, p, c)) {
      const row = a.teams[1 - team];
      if (q.t >= row.ready) {
        row.since = q.t;
        row.up = q.t + 1.84;
        row.ready = q.t + 6.55;
        s.flash(q.rims[1 - team].x, 2.1, q.rims[1 - team].z, '#ffce40', 'confetti');
        s.pose(p, 'pass', 0.4);
        markTime(q, p);
        s.note('Standing room only. Pass underneath!', '¡Todos de pie! ¡Pasa por abajo!', 1.65);
      }
      return true;
    }
    if (s.owner() === p && c.act) {
      const dt = clamp(0.54 + distance(p, s.hoop(team)) * 0.044, 0.68, 1.62);
      const goal = rails(team, q.t + dt, a.ride);
      s.shoot(p, {
        x: goal.x,
        z: goal.z,
        duration: dt,
        bank: true,
        boardTime: dt * 0.71,
        board: { ...rails(team, q.t + dt * 0.71, a.ride), y: 4.21 },
      });
      q.ball.led = true;
      return true;
    }
  }
  launch(p, b) {
    if (b.kind !== 'pass') return;
    const { s, a } = this,
      q = s.q,
      row = a.teams[b.team];
    if (!q.zed && row.up > q.t) {
      b.low = true;
      const dest = q.crew[b.to];
      if (dest) {
        b.y = 0.72;
        b.duration = clamp(distance(p, dest) / 20, 0.21, 0.5);
        arc(b, { x: dest.x + dest.vx * 0.21, y: 0.79, z: dest.z + dest.vz * 0.21 }, b.duration);
      }
    }
  }
  catch(p, b) {
    if (b.low && p.team === b.team) {
      p.combo = this.s.q.t + 1.8;
      this.s.flash(p.x, 0.7, p.z, '#6cfab5', 'catch');
    }
  }
  bank(p, b) {
    const { s, a } = this,
      q = s.q,
      row = a.teams[b.team];
    if (!b.led) return;
    const hoop = s.hoop(b.team);
    if (distance(hoop, b) < 1.35) {
      row.lean = clamp(b.vx * 0.18, -1, 1);
      row.leanAt = q.t;
      s.flash(b.x, b.y, b.z, '#ffea7e', 'bank');
    }
  }
  flight(p, b) {
    if (b.kind !== 'shot') return;
    const { s, a } = this,
      q = s.q,
      row = a.teams[b.team],
      rim = s.hoop(b.team);
    if (
      b.vy < 0 &&
      b.y < 4.65 &&
      b.y >= 2.95 &&
      row.up > q.t &&
      q.t > row.since + 0.22 &&
      Math.abs(b.x - rim.x) < 2.7 &&
      Math.abs(b.z - rim.z) < 1.38
    ) {
      s.miss(p, b, true);
      s.note('Blocked by Section B!', '¡Tapón de la sección B!', 1.18);
      return true;
    }
  }
  step() {
    const { s, a } = this,
      q = s.q;
    for (const team of [0, 1]) {
      const r = rails(team, q.t, a.ride);
      q.rims[team].x = r.x;
      q.rims[team].z = r.z;
    }
    if (!q.zed || q.t > a.ride + 5.4) return;
    const rim = s.hoop(0);
    for (const f of q.foes) {
      if (f.rail === a.ride || Math.abs(f.x - rim.x) > 2.86 || Math.abs(f.z - rim.z) > 1.48) continue;
      f.rail = a.ride;
      launchAway(f, rim, q, 16, 7);
      f.hp--;
      a.cleared++;
      s.flash(f.x, 1, f.z, '#ffe279', 'confetti');
    }
    for (const p of s.players()) if (p.ghost && distance(p, rim) < 2.86) s.revive(p, 2);
  }
  made(p) {
    const { a, s } = this,
      q = s.q;
    if (q.zed && q.t < a.ride + 7.8 && a.paid !== a.ride) {
      a.paid = a.ride;
      p.saves++;
      this.advance();
    }
  }
  bot(p, c) {
    const { s, a } = this,
      q = s.q;
    if (p.ghost) return;
    if (q.zed && q.t >= a.ready && p !== s.owner() && p.id % 2) {
      const lever = closest(p, a.switch);
      s.steer(c, lever, p, 0.6);
      c.trick = distance(p, lever) < 1.75;
    } else if (s.owner() === p && q.t - p.ballAt > 0.81) {
      const row = a.teams[p.team];
      c.trick = c.shoot = false;
      c.pass = row.up > q.t + 0.79;
      c.act = !c.pass && beat(q, p, 0.51);
    } else if (!q.zed && q.ball.team !== p.team) {
      c.trick = q.ball.kind === 'shot' && q.ball.age > 0.31 && beat(q, p, 0.77);
    }
  }
}
export function crowdHint(q, p, es) {
  if (q.zed && q.crowd.paid === q.crowd.ride && q.t < q.crowd.ready)
    return (
      choose(es, 'Rescue a friend. Switch ready in ', 'Rescata a otro. Palanca en ') +
      (q.crowd.ready - q.t).toFixed(1) +
      's'
    );
  if (q.zed && q.t > q.crowd.ride + 7.8)
    return choose(
      es,
      'Trick by a yellow switch to reroute the seats.',
      'Truco junto a la palanca amarilla para mover las gradas.',
    );
  if (q.crowd.teams[p.team].up > q.t) return choose(es, 'Pass under the seats!', '¡Pasa bajo las gradas!');
  if (p.id === q.ball.owner || q.zed)
    return choose(es, 'Play leads the moving rim.', 'Jugada para anticipar el aro.');
  return choose(es, 'Trick fires confetti and blocks a shot.', 'Truco lanza confeti y tapa un tiro.');
}
