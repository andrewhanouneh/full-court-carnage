import { clamp, distance, side } from './floor.js';

// The horn closes touches, not trajectories. No time can be bought on a dead ball.
export class Buzzer {
  ownsClock = true;
  constructor(sim) {
    this.s = sim;
    const q = sim.q;
    this.b = q.clock = {
      index: 0,
      phase: 'aim',
      shooter: 0,
      defender: -1,
      tab: [true, true],
      aim: 0,
      lane: 1,
      taken: [0, 0],
      made: 0,
      aboard: 0,
      run: 0,
      remaining: 0,
      spot: 0,
      time: 0.9,
      banked: false,
    };
    this.setup();
  }
  setup() {
    const { s, b } = this,
      q = s.q;
    const team = q.zed ? 0 : b.index % 2;
    const players = s.players();
    const teamMates = players.filter((p) => p.team === team);
    const humans = teamMates.filter((p) => !p.bot);
    const helpers = teamMates.filter((p) => p.bot);
    // Two passes over the three marks. Give a solo shooter half of them
    // and let any human call for an available BOT's turn during the freeze.
    const split = q.zed && humans.length && humans.length <= 3 && helpers.length;
    const order = split ? (b.index % 2 ? helpers : humans) : teamMates;
    const who = order[(q.zed && !split ? b.index : b.index >> 1) % order.length];
    const rim = s.hoop(team);
    const used = b.taken[b.index % 2];
    const lane = [1, 0, 2].find((i) => !(used & (1 << i)));
    this.plan = (who.profile + q.round + b.index * 3) % 7;
    Object.assign(b, {
      shooter: who.id,
      team,
      lane,
      phase: 'aim',
      deadline: q.t + 5,
      tab: [true, true],
      aim: 0,
      run: 0,
      gate: false,
      banked: false,
      goal: false,
      time: 0.9,
      tip: false,
      spill: false,
      horn: false,
    });
    q.time = 0.9;
    for (const p of players) {
      const odd = p.id % 2 ? 1 : -1;
      p.x = p === who ? 0 : odd * (p.team === team ? 2.35 : 1.12);
      p.z = rim.z - side(team) * (p === who ? 7.3 : 1.05 + (p.id % 4) * 0.62);
      p.vx = p.vy = p.vz = p.y = 0;
      p.ghost = false;
      p.hp = 3;
      p.stun = 0;
      p.block = 0;
      p.ready = 0;
      p.face = team ? 0 : Math.PI;
    }
    s.give(who);
    s.note(
      q.zed ? 'Bank to hold the bus!' : 'Down one. Pick a spot.',
      q.zed ? '¡Usa el tablero para detener el bus!' : 'Un punto abajo. Elige lugar.',
      1.4,
    );
  }
  frozen() {
    return this.b.phase !== 'live' || this.b.horn;
  }
  pay(which) {
    const { b, s } = this,
      q = s.q;
    if (!b.tab[which] || b.horn || b.phase !== 'live' || q.time <= 0) return;
    b.tab[which] = false;
    q.time += 1;
    b.time = q.time;
    const target = s.hoop(b.team);
    s.flash(target.x, which ? 3.1 : 4.1, target.z, '#ffe145', 'tab');
    s.note(which ? 'Front rim +1s' : 'Glass +1s', which ? 'Aro +1s' : 'Tablero +1s', 0.66);
  }
  bank() {
    this.pay(0);
  }
  release(p, bank, rim) {
    const { s, b } = this,
      q = s.q,
      target = s.hoop(p.team);
    b.phase = 'live';
    b.start = q.t;
    b.taken[b.index % 2] |= 1 << b.lane;
    b.banked = bank;
    b.tip = rim;
    s.shoot(p, { duration: 0.83, bank, x: target.x + b.aim, z: target.z - side(p.team) * (rim ? 0.62 : 0) });
  }
  flight(p, ball, before) {
    const { s, b } = this;
    if (b.tip && !b.spill && before.y >= 3.05 && ball.y <= 3.05 && ball.vy < 0) {
      const rim = s.hoop(b.team);
      const t = (before.y - rim.y) / (before.y - ball.y);
      const x = before.x + (ball.x - before.x) * t,
        z = before.z + (ball.z - before.z) * t;
      if (Math.hypot(x - rim.x, z - (rim.z - side(b.team) * 0.62)) > 0.37) return;
      b.spill = true;
      this.pay(1);
      if (b.horn) {
        this.resolve(false);
        return true;
      }
      s.loose(rim.x + b.aim, 3.16, rim.z - side(b.team) * 0.62, b.aim, 2.4, -side(b.team) * 1.75);
      s.note('Tip it in!', '¡Remata!', 0.68);
      return true;
    }
  }
  action(p, c) {
    const { s, b } = this,
      q = s.q;
    if (b.horn || b.phase === 'settle') return true;
    if (b.phase === 'aim') {
      const shooter = q.crew[b.shooter];
      if (c.pass && !p.bot && shooter.bot && p.team === b.team && q.t < b.deadline - 0.38) {
        [p.x, shooter.x] = [shooter.x, p.x];
        [p.z, shooter.z] = [shooter.z, p.z];
        b.shooter = p.id;
        b.aim = 0;
        this.dir = 0;
        s.give(p);
        s.note('Your shot. Same clock.', 'Tu tiro. Mismo reloj.', 0.85);
        return true;
      }
      if (p.id === b.shooter) {
        const dir = Math.abs(c.x) > 0.45 ? Math.sign(c.x) : 0;
        if (dir && !this.dir) {
          for (let d = 1; d <= 3; d++) {
            const next = (b.lane + d * dir + 6) % 3;
            if (!(b.taken[b.index % 2] & (1 << next))) {
              b.lane = next;
              break;
            }
          }
        }
        this.dir = dir;
        p.x = (b.lane - 1) * 5;
        b.aim = clamp(b.aim + c.z * 1.2 * s.delta, -0.95, 0.95);
        if (c.shoot || c.act || c.trick || q.t >= b.deadline) this.release(p, c.act || c.trick, c.trick);
      } else {
        p.x = clamp(p.x + c.x * 6 * s.delta, -4, 4);
        p.z = clamp(p.z + c.z * 4 * s.delta, -12.35, 12.35);
      }
      return true;
    }
    if (p.team !== b.team && (c.act || c.shoot) && distance(p, q.ball) < 1.8 && q.ball.y < p.y + 3) {
      s.flash(p.x, p.y + 2, p.z, '#ffe847', 'block');
      this.resolve(false);
      return true;
    }
    if (
      b.spill &&
      q.ball.kind === 'loose' &&
      p.team === b.team &&
      (c.act || c.shoot) &&
      distance(p, q.ball) < 2.45 &&
      p.y + 2.5 > q.ball.y
    ) {
      s.give(p);
      s.shoot(p, { dunk: true });
      return true;
    }
    return !!c.pass || (p.team !== b.team && !!c.jump);
  }
  made(p) {
    const { s, b } = this;
    if (!b.goal) {
      b.goal = true;
      if (!s.q.zed) s.score(b.team, 1, p);
      b.made++;
    }
    // The basket may fall first. A paid second still belongs to the runner.
    if (s.q.zed && s.q.time > 0) {
      s.q.ball.kind = 'custom';
      s.q.ball.owner = -1;
      b.gate = true;
    } else this.resolve(true);
    return true;
  }
  miss() {
    this.resolve(false);
    return true;
  }
  resolve(good) {
    const { s, b } = this,
      q = s.q;
    if (b.phase === 'settle') return;
    b.phase = 'settle';
    b.until = q.t + 1.55;
    q.ball.kind = 'custom';
    q.ball.owner = -1;
    if (q.zed) {
      const saved = b.run >= 1;
      if (saved) {
        b.aboard++;
        s.score(0, 1, q.crew[b.shooter]);
      } else q.score[1]++;
      s.note(
        saved ? 'Made the bus!' : 'Doors closed. Try the glass.',
        saved ? '¡Subió al bus!' : 'Se cerraron. Usa el tablero.',
        1.45,
      );
    } else
      s.note(
        good ? 'That one counts!' : 'Send in the next shooter.',
        good ? '¡Cuenta!' : 'Que pase el siguiente.',
        1.35,
      );
  }
  step(dt) {
    const { s, b } = this,
      q = s.q;
    if (b.phase === 'live') {
      q.time = Math.max(0, q.time - dt);
      b.time = q.time;
      b.horn = q.time <= 0;
      if (b.horn) for (const p of s.players()) p.block = 0;
      if (q.zed) b.run = clamp((q.t - b.start) / (b.index < 2 ? 1.16 : b.index < 4 ? 1.69 : 2.32), 0, 1);
      if (q.zed && b.gate && b.run === 1) this.resolve(true);
      else if (b.horn && q.ball.kind !== 'shot') this.resolve(b.goal);
      else if (q.t > b.start + 5) this.resolve(false);
    } else if (b.phase === 'settle' && q.t >= b.until) {
      if (++b.index < 6) {
        this.dir = 0;
        this.setup();
        return;
      }
      const tied = q.score[0] === q.score[1];
      const won = q.zed ? b.aboard >= 4 : q.score[0] > q.score[1];
      b.parade = !q.zed && tied;
      s.finish(
        b.parade ? -1 : won ? 0 : 1,
        q.zed
          ? won
            ? 'Last bus out'
            : 'Missed the bus'
          : tied
            ? 'Share the tiny parade car!'
            : 'Championship by a whisker',
        q.zed
          ? won
            ? 'Último bus'
            : 'Se fue el bus'
          : tied
            ? '¡Compartan el carrito del desfile!'
            : 'Final por un pelo',
      );
    }
  }
  expire() {
    return true;
  }
  bot(p, c) {
    const { s, b } = this,
      q = s.q;
    c.act = c.shoot = c.pass = c.trick = false;
    c.x = c.z = 0;
    if (b.phase === 'aim' && p.id === b.shooter) {
      const plan = this.plan;
      if (b.deadline - q.t > 4.2) {
        const offset = (plan - 3) * (0.27 - 0.09 * s.level);
        c.z = clamp((offset - b.aim) * 6, -1, 1);
        c.x = (plan % 3) - 1;
      }
      if (b.deadline - q.t < 3.55) {
        if (q.zed ? b.index >= 4 : plan === 2) c.trick = true;
        else if (q.zed || b.index % 3 === 0) c.act = true;
        else c.shoot = true;
      }
    } else if (b.phase !== 'settle') {
      s.steer(c, b.phase === 'aim' ? s.hoop(b.team) : q.ball, p, 0.9);
      const read = (p.profile + b.index + q.round) % 6;
      const defender = p.team !== b.team;
      c.jump = b.phase === 'live' && p.y < 0.1 && (b.spill || (defender && q.t > b.start + 0.33 && read <= s.level));
      c.act = b.phase === 'live' && (b.spill || defender) && q.t > b.start + 0.73 + read * 0.056 - 0.067 * s.level;
    }
  }
}
export function buzzerHint(q, p, es) {
  const b = q.clock;
  if (b.phase === 'settle') return es ? 'Siguiente turno' : 'Next up';
  if (b.phase === 'aim') {
    if (!p.bot && q.crew[b.shooter]?.bot && p.team === b.team)
      return es ? 'Pase para pedirle el tiro al BOT.' : 'Use Pass to take the BOT’s shot.';
    if (p.id === b.shooter)
      return es
        ? 'Muévete para apuntar. Tirar, Jugada al tablero o Truco a ambos.'
        : 'Move to aim. Shoot, Play to bank or Trick for both tabs.';
    return p.team === b.team
      ? es
        ? 'Corta hacia el aro. Salta para rematar.'
        : 'Cut inside. Jump to tip it in.'
      : es
        ? 'Alinea el tapón. Jugada para despejar.'
        : 'Line up the block. Play to swat.';
  }
  return b.horn
    ? es
      ? 'Tiro en el aire'
      : 'Shot in flight'
    : es
      ? '¡Jugada para rematar o bloquear!'
      : 'Play to tip or swat!';
}
