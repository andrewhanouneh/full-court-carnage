import { closeout, heartFlight, stealTime, volleyLead } from './heartmath.js';
import {
  BossPlay,
  active,
  advance,
  alive,
  attack,
  clamp,
  custom,
  dead,
  dist,
  fly,
  hand,
  mix,
  near,
  pick,
  place,
  point,
  rest,
  turn,
  walk,
} from './bookedBossTools.js';

// Five living jerseys, one transferable block. The ball stays live during a
// heart steal. Both possible finishes commit through the same possession lock.
export class Heart extends BossPlay {
  constructor(sim) {
    super(sim);
    this.previous = [null, null];
    this.b.starters = Array.from({ length: 5 }, (_, i) => dead(i, 0, 0));
    this.b.possession = 0;
    this.q.time = 120;
    this.open(0);
    if (this.q.lastPlay) {
      this.q.score = [9, 10];
      // At the horn the offense can still score, but the dead can't earn a late stop.
      this.q.time = 11.99;
      const tipper = sim
        .players()
        .filter((v) => v.team === 0 && v !== sim.owner())
        .pop();
      if (tipper) {
        tipper.ghost = true;
        tipper.hp = 0;
        tipper.deadAt = 0;
        tipper.x = -3;
        tipper.z = -10;
      }
      sim.note('Down one. One possession.', 'Pierdes por uno. Una posesión.', 2.6);
    }
  }
  open(team, bench = -1) {
    const { b, q, s } = this;
    // Keep the overtime shot clock just inside the horn. A stopped play
    // still earns two, even if neither side touched the ball in overtime.
    this.set('live', b.extra ? 11.75 : 12);
    b.team = this.live(team).length ? team : this.next(team);
    b.possession++;
    b.fake = b.openUntil = b.cheat = 0;
    b.arm = b.mark = b.flight = null;
    b.bench = bench;
    b.touch = false;
    this.attempt = null;
    this.reach = {};
    this.lob = null;
    this.cut = null;
    const rim = s.hoop(b.team);
    for (const d of b.starters) {
      d.benched = d.id === bench;
      d.face = b.team ? Math.PI : 0;
      place(d, this.station(d));
    }
    const guard = b.starters.find((d) => !d.benched);
    b.heart = { ...hand(guard), mode: 'held', owner: -1, guard: guard.id };
    b.rim = { x: rim.x, z: rim.z };
    // Rotate the inbound, giving the extra seats time to find the wings.
    // A short gather prevents back-to-back steals before a pass is possible.
    const lineup = this.live(b.team).sort((a, z) => Number(a.bot) - Number(z.bot) || a.id - z.id);
    this.visits ??= [0, 0];
    const k = this.visits[b.team]++;
    const humans = lineup.filter((v) => !v.bot);
    const helpers = lineup.filter((v) => v.bot);
    const cue = q.zed && humans.length && helpers.length;
    const order = cue ? (k % 2 ? helpers : humans) : lineup;
    const caller = order[(cue ? Math.floor(k / 2) : k) % order.length];
    if (caller) {
      s.give(caller);
      caller.guard = q.t + 1.85;
      b.inbound = caller.id;
      this.pattern = (k + b.team + (q.round || 1)) % 4;
    } else s.serve(b.team);
  }
  resume() {
    this.open(this.b.team, this.b.bench);
  }
  station(d) {
    const { b } = this;
    if (d.benched) return point(-8.1, 0);
    const [x, offset] = [
      [0, 2.1],
      [-4.7, 6.5],
      [4.7, 6.5],
      [-3, 3.1],
      [3, 3.1],
    ][d.id];
    return point(x, this.s.hoop(b.team).z - attack(b.team) * offset);
  }
  transfer(p, ball) {
    const { b, q } = this;
    const h = b.heart;
    if (h.mode !== 'held') return;
    const target = q.crew[ball.to] || p;
    const read = [p.id, target.id, Math.sign(target.x)];
    const same = this.previous[b.team]?.every((v, i) => v === read[i]);
    this.previous[b.team] = read;
    const exit = closeout(b.starters, target, h.guard, same ? 1 : 0.2);
    const defender = b.starters[exit];
    const lead = volleyLead(h, target, 14, 0.55);
    const predicted = point(clamp(lead.x, -6, 6), clamp(lead.z, -10, 10));
    const dest = this.station(defender);
    // The receiver steps into a lane. Every throw has a fixed target so the
    // marker still means the same thing on a slower guest's display.
    dest.x = mix(dest.x, predicted.x, 0.2);
    dest.z = mix(dest.z, predicted.z, 0.22);
    const start = q.t + (same ? 0.09 : 0.19);
    const stop = start + clamp(0.98 + dist(h, dest) / 21 - (same ? 0.4 : 0), 0.78, 1.6);
    b.cheat = same ? stop + 0.9 : 0;
    this.flight = b.flight = { a: hand(b.starters[h.guard]), b: hand(dest), start, stop, exit };
    h.mode = 'wind';
    b.mark = heartFlight(this.flight.a, this.flight.b, 0.52);
    b.openUntil = stop;
    if (same) this.s.note('They read that pass. Fake the next one.', 'Ya se saben el pase. Haz la finta.', 1.6);
  }
  launch(p, ball) {
    const { b, q } = this;
    if (b.phase !== 'live' || p.team !== b.team) return;
    if (ball.kind === 'pass') {
      this.transfer(p, ball);
    } else if (ball.kind === 'shot') {
      const drive = this.cut && this.cut.id === p.id && q.t < b.fake && dist(p, this.cut) >= 1.65;
      this.attempt = { id: p.id, at: q.t, open: !!drive || ['air', 'carry', 'tip'].includes(b.heart.mode) };
    }
  }
  ghostLob(p) {
    const { s, q, b } = this;
    const rim = s.hoop(b.team);
    const ghost = pick(
      s.players().filter((u) => u.ghost && u.team === p.team),
      rim,
    );
    const end = point(rim.x, rim.z - attack(b.team) * 0.85, rim.y + 0.62);
    const a = hand(p);
    custom(q, a);
    this.lob = {
      a,
      end,
      start: q.t,
      duration: clamp(dist(p, end) / 12, 0.8, 1.55),
      owner: p.id,
      ghost: ghost?.id ?? -1,
      caught: false,
    };
    b.arm = { ...end, id: this.lob.ghost };
    b.mark = { ...end };
    b.touch = true;
  }
  tickLob() {
    const { b, q, s, lob } = this;
    const h = (q.t - lob.start) / lob.duration;
    const ghost = q.crew[lob.ghost];
    const rim = s.hoop(b.team);
    if (h < 1) {
      fly(q.ball, lob.a, lob.end, h, 1.8);
      // Unlike an undefended house sleeve, a defender still has to jump.
      if (!q.zed && h > 0.84) {
        const guard = this.live(1 - b.team).find(
          (p) => this.reach[p.id] > q.t && p.stun <= q.t && p.y > 0.66 && near(p, lob.end, 2.2),
        );
        if (guard) {
          guard.blocks = (guard.blocks || 0) + 1;
          this.resolve(false, 0, guard, -1, 'stop');
        }
      }
      return;
    }
    if (h < 1.26) {
      // A real ghost has to answer the lob. A crew without a ghost gets one
      // friendly sleeve on loan from the bleachers.
      const auto = !active(ghost) || !ghost.ghost;
      if (auto || (this.reach[lob.ghost] > q.t && near(ghost, lob.end, 3.3))) lob.caught = true;
      fly(q.ball, lob.end, lob.caught ? rim : hand(lob.end, -1.8), (h - 1) / 0.26, 0.27);
      return;
    }
    this.resolve(lob.caught, 2, q.crew[lob.owner], -1, lob.caught ? 'tip' : 'stop');
  }
  action(p, c) {
    const { b, q, s } = this;
    const h = b.heart;
    if (b.phase === 'reset') return !q.zed;
    if (b.phase !== 'live') return true;
    // Finish an already launched lob, including its ghost tip, even if the
    // regulation clock runs out while the ball is in flight.
    if (b.touch) {
      if (c.act || c.jump || c.hold) this.reach[p.id] = q.t + (p.ghost ? 0.62 : 0.48);
      return true;
    }
    if (q.time <= 0) return true;
    if (p.team !== b.team) return false;
    if (c.act || c.jump || c.hold) this.reach[p.id] = q.t + (p.ghost ? 0.62 : 0.42);
    if (p.ghost) return false;
    if (h.owner === p.id) {
      if ((c.act || c.jump || c.shoot) && near(p, s.hoop(p.team), 3.25)) {
        this.set('slam', 0.48);
        this.slam = { a: hand(p), id: p.id };
        b.mark = null;
        p.vy = Math.max(5.8, p.vy);
      }
      return true;
    }
    if (q.ball.owner !== p.id) {
      if (h.mode === 'air' || h.mode === 'wind') c.act = false;
      return false;
    }
    if (c.trick && q.t >= b.fake && h.mode === 'held') {
      b.fake = q.t + 1.72;
      p.fake = q.t + 0.56;
      this.cut = { x: p.x, z: p.z, id: p.id };
      b.arm = { x: 0, y: 3.72, z: s.hoop(p.team).z - attack(p.team) * 0.85, id: -1 };
      s.note('Four bit. Pass to the ghost or drive!', '¡Cayeron cuatro! Pásala al fantasma o entra.', 1.55);
      return true;
    }
    if (c.pass && b.fake > q.t && this.cut?.id === p.id) {
      this.ghostLob(p);
      return true;
    }
    return false;
  }
  // Ties between two reaching gloves go to the earliest swept contact, then
  // the lower seat. Reaching does not teleport the heart across a miss.
  intercept(next, dt) {
    const { b, q, s } = this;
    const h = b.heart;
    let winner,
      first = 2;
    for (const p of s.players()) {
      if (p.team !== b.team || !(this.reach[p.id] > q.t) || p.stun > q.t) continue;
      const end = hand(p, p.ghost ? 1.9 : 1.72);
      const start = point(end.x - dt * p.vx, end.z - dt * p.vz, end.y - dt * p.vy);
      const when = stealTime(h, next, start, end, p.ghost ? 2.15 : 1.62);
      if (when !== null && (when < first || (when === first && p.id < winner.id))) {
        first = when;
        winner = p;
      }
    }
    if (!winner) return false;
    if (winner.ghost) {
      const receiver = pick(this.live(b.team), s.hoop(b.team));
      if (!receiver) return false;
      this.tip = { a: { ...next }, id: receiver.id, start: q.t };
      h.mode = 'tip';
      b.arm = { ...next, id: winner.id };
      b.mark = point(receiver.x, receiver.z);
      this.spark(next, '#73ffd8', 0);
    } else this.carry(winner);
    return true;
  }
  carry(p) {
    const { b, q } = this;
    const h = b.heart;
    h.mode = 'carry';
    h.owner = p.id;
    b.mark = { ...this.s.hoop(b.team) };
    b.arm = null;
    b.openUntil = q.t + 5;
    this.spark(p, '#ff5067', 1.6);
    this.s.note('The heart is yours. Dunk it!', '¡Tienes el corazón! ¡Clávalo!');
  }
  tickHeart(dt) {
    const { b, q, s } = this;
    const h = b.heart,
      f = this.flight,
      rim = s.hoop(b.team);
    for (const d of b.starters) {
      const target = this.station(d);
      if (d.benched) continue;
      if ((h.mode === 'wind' || h.mode === 'air') && f.exit === d.id) {
        target.x = f.b.x;
        target.z = f.b.z;
      } else if (d.id === h.guard && h.mode === 'held' && this.attempt && !this.attempt.open) {
        target.x = rim.x;
        target.z = rim.z - attack(b.team) * 0.55;
      } else if (d.id !== h.guard && b.fake > q.t && this.cut) {
        target.x += this.cut.x > 0 ? -2.5 : 2.5;
      }
      walk(d, target, (d.id === h.guard ? 8.5 : 5.7) * dt);
      turn(d, q.ball);
      d.y =
        d.id === h.guard && this.attempt && !this.attempt.open
          ? Math.max(0, Math.sin(clamp((q.t - this.attempt.at) / 1.05) * Math.PI) * 1.3)
          : 0;
    }
    if (h.mode === 'wind' && q.t >= f.start) h.mode = 'air';
    if (h.mode === 'air') {
      const u = clamp((q.t - f.start) / (f.stop - f.start));
      const next = heartFlight(f.a, f.b, u);
      if (!this.intercept(next, dt) && u >= 1) {
        h.guard = f.exit;
        h.mode = 'held';
        b.mark = null;
      }
      place(h, next);
    } else if (h.mode === 'tip') {
      const p = q.crew[this.tip.id],
        u = (q.t - this.tip.start) / 0.58;
      if (alive(p)) {
        place(h, heartFlight(this.tip.a, hand(p), u));
        if (u >= 1) this.carry(p);
      } else {
        h.mode = 'held';
        b.mark = b.arm = null;
      }
    } else if (h.mode === 'carry') {
      const p = q.crew[h.owner];
      if (alive(p) && q.t < b.openUntil) place(h, hand(p, 1.98));
      else {
        h.mode = 'held';
        h.owner = -1;
        b.mark = null;
      }
    } else {
      place(h, hand(b.starters[h.guard]));
      if (b.fake <= q.t) b.arm = null;
    }
  }
  resolve(good, points, player, bench, reason) {
    const { b, q, s } = this;
    if (b.phase !== 'live' && b.phase !== 'slam') return;
    const pointsTeam = good ? b.team : 1 - b.team;
    if (good || q.time > 0) this.award(pointsTeam, good ? points : 2, player);
    this.spark(s.hoop(b.team), good ? '#ffce58' : '#de4768', 0);
    if (reason === 'heart')
      s.note('Two for the heart. One starter sits.', 'Dos por el corazón. Uno a la banca.', 1.65);
    else if (reason === 'tip') s.note('Ghost tip! Count it.', '¡Toque del fantasma! Dos puntos.', 1.65);
    else if (reason === 'stop')
      s.note(
        q.time > 0 ? 'Stuffed! Two for the defense.' : 'Blocked at the horn.',
        q.time > 0 ? '¡Tapón! Dos para la defensa.' : '¡Tapón sobre la bocina.',
        1.55,
      );
    else
      s.note(
        points === 3 ? 'Three! Beat the pulse.' : 'Basket before the pulse.',
        points === 3 ? '¡Triple! Antes del latido.' : 'Canasta antes del latido.',
        1.45,
      );
    b.nextBench = bench;
    b.touch = false;
    b.mark = b.arm = null;
    custom(q, q.ball);
    this.set('reset', 1.6);
    if (b.extra || q.lastPlay || q.time <= 0) this.expire();
  }
  made(p, ball) {
    if (this.b.phase !== 'live' || this.b.touch) return true;
    const good = p.team === this.b.team && !!this.attempt?.open;
    this.resolve(good, ball.points === 3 ? 3 : 2, good ? p : null, -1, good ? 'shot' : 'stop');
    return true;
  }
  miss() {
    if (!this.b.touch && this.b.phase === 'live') this.resolve(false, 0, null, -1, 'stop');
    return true;
  }
  step(dt) {
    const { b, q, s } = this;
    const f = advance(b, q);
    if (b.phase === 'reset') {
      if (f >= 1) this.open(this.next(b.team), b.nextBench);
      return;
    }
    if (b.phase === 'slam') {
      fly(b.heart, this.slam.a, s.hoop(b.team), f, 1.34);
      if (f >= 1) this.resolve(true, 2, q.crew[this.slam.id], b.heart.guard, 'heart');
      return;
    }
    if (b.touch) return this.tickLob();
    this.tickHeart(dt);
    if (q.ball.kind === 'shot') return;
    const owner = s.owner();
    if (f >= 1 || (owner && owner.team !== b.team)) this.resolve(false, 0, owner, -1, 'stop');
  }
  expire() {
    const { b, q, s } = this;
    if (b.phase === 'slam' || b.touch || q.ball.kind === 'shot') return true;
    const won = this.winner();
    if (won === -1) {
      b.extra = true;
      q.time = 12;
      this.open(this.next(b.team), b.nextBench ?? -1);
      s.note('Overtime. Next score wins.', 'Tiempo extra. Gana quien anote.');
    } else s.finish(won, 'Five starters. One final heartbeat.', 'Cinco titulares. Un último latido.');
    return true;
  }
  bot(p, c) {
    const { s, q, b } = this;
    const h = b.heart;
    const mark = s.hoop(b.team);
    if (b.phase === 'reset' && q.zed) {
      const hostile = pick(q.foes, p);
      if (hostile && near(p, hostile, 4.1)) c.shoot = true;
      return;
    }
    if (b.phase !== 'live') return rest(c);
    if (p.team !== b.team) {
      // One hand pressures the ball. The rest shade cutters instead of
      // crowding the inbound and harvesting a steal on the first frame.
      if (b.touch) {
        s.steer(c, mark, p, 0.95);
        const t = (q.t - this.lob.start) / this.lob.duration;
        c.jump = t > 0.75 && t < 0.8 && near(p, mark, 2.55);
        return;
      }
      const outlet = s.owner() || q.ball;
      const primary = pick(this.live(p.team), outlet);
      if (primary !== p && q.ball.kind === 'hold') {
        const cutters = this.live(b.team).filter((v) => v !== outlet);
        const cutter = cutters[(p.id >> 1) % cutters.length] || mark;
        s.steer(c, point(mix(cutter.x, mark.x, 0.31), mix(cutter.z, mark.z, 0.32)), p, 1.2);
        c.act = false;
      } else if (q.t - b.start < 1.55 && q.ball.kind === 'hold') {
        s.steer(c, outlet, p, 2.7);
        c.act = false;
      }
      return;
    }
    rest(c);
    const ball = q.ball,
      age = q.t - b.start;
    if (p.ghost) {
      s.steer(c, b.mark || mark, p);
      c.hold = true;
      c.shoot = q.foes.some((v) => near(p, v, 3.4));
      return;
    }
    if (b.touch) return;
    if (h.owner === p.id) {
      s.steer(c, mark, p, 1.8);
      c.act = near(p, mark, 2.55);
    } else if (ball.owner === p.id) {
      const hold = q.t - (p.ballAt ?? b.start);
      const cutter = q.crew[h.owner];
      if (alive(cutter) && b.openUntil - q.t > (cutter.bot ? 1.55 : 0.65)) return;
      if (h.mode === 'air' || h.mode === 'tip' || h.mode === 'carry') {
        if (h.mode !== 'tip') c.shoot = hold > 0.24 + 0.035 * (p.profile % 4);
      } else if (b.fake > q.t && b.fake < q.t + 1.27) c.pass = true;
      else if (age > 1.59 && hold > 0.45 && b.fake <= q.t) {
        const request = this.live(p.team).find((v) => !v.bot && v.called > q.t);
        if (request) s.steer(c, request, p, 50);
        if (this.pattern === 0 && !request) c.trick = true;
        else c.pass = true;
      } else if (h.mode === 'held' && b.fake <= q.t) {
        // Advance into catchable range. Never fire the long shot while sprinting.
        s.steer(c, point(Math.sign(p.x || 1) * 3.75, attack(p.team) * 2), p, 0.8);
      }
    } else if (ball.kind === 'pass' && ball.to === p.id) {
      s.steer(c, point(ball.x + ball.vx * 0.14, ball.z + ball.vz * 0.14), p, 0.24);
    } else if (h.mode === 'wind' || h.mode === 'air') {
      if (b.mark) s.steer(c, b.mark, p);
      c.hold = near(p, h, 1.45);
    } else if (ball.kind === 'loose') s.steer(c, ball, p);
    else {
      const center = this.pattern === 2 || p.profile === 4;
      const wing = center ? 0.8 : 4.75;
      const offset = center ? 7.8 : 4.3;
      s.steer(c, point((p.id % 3 ? -1 : 1) * wing, attack(p.team) * offset), p);
      c.shoot = q.foes.some((v) => near(p, v, 3.5));
    }
  }
}

export function heartHint(q, p, es) {
  const b = q.boss,
    h = b.heart;
  const t = (en, sp) => (es ? sp : en);
  if (b.phase === 'reset') return t('Next possession', 'Siguiente posesión');
  if (b.phase === 'slam') return t('Heart dunk!', '¡Clavada de corazón!');
  if (b.team !== p.team) return t('Guard the cutter. Steal the ball.', 'Marca el corte. Roba el balón.');
  if (p.ghost)
    return b.touch
      ? t('Play near the rim to tip the lob', 'Jugada cerca del aro para el toque')
      : t('Play near the flying heart to tip it', 'Jugada junto al corazón en vuelo');
  if (b.touch) return t('Watch the ghost at the rim', 'Mira al fantasma junto al aro');
  if (h.owner === p.id) return t('Play at the rim to dunk the heart', 'Jugada en el aro para clavar el corazón');
  if (h.mode === 'carry') return t('Let the cutter dunk it', 'Deja que tu compañero la clave');
  if (h.mode === 'air')
    return q.ball.owner === p.id
      ? t('Shoot now! Beat the heart.', '¡Tira ya! Antes del latido.')
      : t('Jump or Play to steal the heart', 'Salta o usa Jugada para robarlo');
  if (b.fake > q.t && q.ball.owner === p.id) return t('Pass to the ghost or drive', 'Pasa al fantasma o entra');
  if (q.ball.owner === p.id)
    return t('Pass to open a shot. Trick to fake.', 'Pasa para abrir un tiro. Truco para fintar.');
  return t('Cut through the painted lane', 'Corta por la zona pintada');
}
