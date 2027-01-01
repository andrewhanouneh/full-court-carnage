import { editArrow, packPlay, readPlay, unpackPlay } from './cinema.js';
import {
  BossPlay,
  advance,
  alive,
  clamp,
  custom,
  dead,
  dist,
  near,
  pick,
  place,
  point,
  rest,
  turn,
  walk,
} from './bookedBossTools.js';

function house(w, l) {
  const points = [
    [0, -0.57, 0.44, 1.38, 'run', 1],
    [1.1, -0.29, 0.19, 1.5, 'pass', 1],
    [2, 0.59, 0.07, 1.36, 'catch', 2],
    [2.7, 0.54, -0.15, 1.32, 'pass', 2],
    [3.6, -0.11, -0.34, 1.35, 'catch', 0],
    [4.6, -0.42, -0.52, 1.8, 'shoot', 0],
    [5.35, -0.18, -0.68, 4.48, 'run', 0],
    [6, 0, -0.88, 3.05, 'dunk', 0],
  ].map(([t, x, z, y, kind, seat]) => ({ t, x: x * w, z: z * l, y, kind, seat }));
  return unpackPlay(packPlay(points, 6, w, l), w, l);
}

function nearestArrow(arrows, p) {
  let index = -1,
    d = 2.35;
  for (let i = 1; i < arrows.length; i++) {
    const w = dist(arrows[i], p);
    if (w <= d) {
      d = w;
      index = i;
    }
  }
  return index;
}

export class Chalk extends BossPlay {
  constructor(sim) {
    super(sim);
    const { b, q } = this;
    q.time = 108;
    const tape = unpackPlay(sim.memory?.play, q.w, q.l);
    b.house = !tape;
    this.source = tape || house(q.w, q.l);
    b.starters = Array.from({ length: 5 }, (_, i) => dead(i, 0, 0));
    b.wave = 1;
    this.start();
  }
  start() {
    const { b, q } = this;
    // Reproduce the saved ending in its original orientation. Move the
    // appliance each round instead of silently mirroring the recorded shot.
    q.wave = b.wave;
    b.arrows = this.source;
    b.door = point((b.wave % 2 ? 1 : -1) * (q.w - 0.72), -q.l * 0.46, 1.08);
    b.edit = -1;
    b.rub = 0;
    b.chalk = -1;
    b.route = -1;
    b.direct = false;
    b.target = point(b.door.x, b.door.z, 1.15);
    b.mark = point(b.arrows.at(-1).x, b.arrows.at(-1).z);
    for (const d of b.starters) {
      const knot = b.arrows[Math.round((d.id * (b.arrows.length - 1)) / 4)];
      place(d, point(knot.x, knot.z));
    }
    custom(q, b.arrows[0]);
    this.set('preview', b.wave === 1 ? 4.8 : 2.55);
    this.s.note(
      b.house ? 'House play. Watch the arrows.' : 'That last winner? They studied it.',
      b.house ? 'Jugada de la casa. Mira las flechas.' : 'Estudiaron tu última jugada.',
      2.3,
    );
  }
  resume() {
    this.start();
  }
  erase(p, index) {
    const { q, b } = this;
    b.edit = p.id;
    b.chalk = index;
    b.rub = 0;
    b.mark = point(b.arrows[index].x, b.arrows[index].z);
    this.lastRub = q.t;
  }
  bind(toDoor) {
    const { b, q } = this;
    const k = b.chalk;
    const target = toDoor ? b.door : b.target;
    const edited = editArrow(b.arrows, k, target.x, target.z);
    if (edited) {
      // Only the endpoint changes. All prior samples, including their exact
      // timing and original thrower IDs, remain intact.
      edited[k].y = toDoor ? b.door.y : 1.16;
      b.arrows = edited;
      b.route = k;
      b.direct = near(target, b.door, 1.5);
      b.mark = point(target.x, target.z);
      this.spark(target, '#79ffb0', 0);
    }
    b.edit = -1;
    if (!edited) {
      b.route = -1;
      this.set('copy', Math.max(2, b.arrows.at(-1).t));
      return;
    }
    // A pass that covers the whole court needs airtime even when the
    // original tape ends with a very short bounce. Keep the tape immutable.
    const prior = b.arrows[k - 1];
    this.tail = Math.max(0.65, dist(prior, target) / 14, b.arrows[k].t - prior.t);
    custom(q, b.arrows[0]);
    this.set('copy', Math.max(1.55, prior.t + this.tail));
  }
  action(p, c) {
    const { b, q } = this;
    if (b.phase === 'scrub' && alive(p)) {
      const i = nearestArrow(b.arrows, p);
      if (b.edit < 0 && i >= 1 && (c.act || c.hold)) this.erase(p, i);
      if (b.edit === p.id && (c.act || c.hold) && near(p, b.arrows[b.chalk], 2.4)) {
        this.lastRub = q.t;
        c.act = c.hold = false;
      }
    } else if (b.phase === 'aim' && b.edit === p.id) {
      const m = Math.hypot(c.x, c.z);
      if (m > 0.36) {
        const origin = b.arrows[b.chalk];
        b.target.x = clamp(origin.x + (6 * c.x) / m, 0.6 - q.w, q.w - 0.6);
        b.target.z = clamp(origin.z + (6 * c.z) / m, 0.6 - q.l, q.l - 0.6);
      }
      if (c.act || c.pass || c.trick) this.bind(!c.trick);
      return true;
    } else if (b.phase === 'break') return false;
    if (b.phase === 'preview' || b.phase === 'impact' || b.phase === 'reset') return true;
    // Clearing zombies and contesting the edit are allowed. The replay ball
    // itself cannot be picked up until it rebounds from the redrawn route.
    return false;
  }
  sample(elapsed, dt) {
    const { b, q } = this;
    const ball = readPlay(b.arrows, elapsed);
    if (!ball) return;
    place(q.ball, ball);
    const slot = Math.max(0, ball.seat) % 5;
    const editor = q.crew[b.edit];
    for (const d of b.starters) {
      const target = d.id === slot ? ball : b.arrows[Math.round((d.id * (b.arrows.length - 1)) / 4)];
      walk(d, target, dt * (d.id === slot ? 10 : 5.4));
      turn(d, editor && d.id === 0 ? editor : q.ball);
    }
  }
  result(p) {
    const { b, q } = this;
    if (b.phase === 'reset') return;
    if (p) {
      this.award(p.team, 2, p);
      this.s.note('New ending. Two for the living.', 'Otro final. Dos para los vivos.', 1.7);
    } else {
      if (q.zed) this.award(1, 2);
      b.misses = (b.misses || 0) + 1;
      this.s.note('Dead ball. Literally.', 'Balón muerto. Literalmente.', 1.7);
    }
    b.mark = null;
    custom(q, q.ball);
    this.set('reset', 1.75);
  }
  made(p) {
    if (this.b.phase === 'break') this.result(p);
    return true;
  }
  miss() {
    if (this.b.phase === 'break') {
      const v = this.q.ball;
      this.s.loose(v.x, Math.max(v.y, 0.5), v.z, -v.x * 0.55, 3.1, -v.z * 0.5);
    }
    return true;
  }
  step(dt) {
    const { b, s, q } = this;
    const f = advance(b, q);
    switch (b.phase) {
      case 'preview':
        this.sample(f * b.arrows.at(-1).t, dt);
        if (f >= 1) {
          custom(q, b.arrows[0]);
          this.set('scrub', 10);
        }
        break;
      case 'scrub':
        if (b.edit >= 0) {
          const p = q.crew[b.edit];
          if (this.lastRub < q.t - 0.13 || !alive(p) || !near(p, b.arrows[b.chalk], 2.5)) {
            b.rub = 0;
            b.edit = -1;
          } else {
            b.rub = clamp(b.rub + dt / 0.55);
            if (b.rub >= 1) {
              this.set('aim', 3.2);
              b.mark = b.target;
              s.note(
                'Play aims at the washer. Trick picks a new line.',
                'Jugada al lavavajillas. Truco para apuntar.',
                2.65,
              );
            }
          }
        }
        if (f >= 1 && b.phase === 'scrub') {
          b.edit = -1;
          b.route = -1;
          this.set('copy', Math.max(2, b.arrows.at(-1).t));
        }
        break;
      case 'aim':
        if (f >= 1 || !alive(q.crew[b.edit])) this.bind(true);
        break;
      case 'copy': {
        const finish = b.arrows.at(b.route).t;
        if (b.route < 0) this.sample(f * finish, dt);
        else {
          const prior = b.arrows[b.route - 1].t;
          const clock = f * (prior + this.tail);
          const toss = clamp((clock - prior) / this.tail);
          this.sample(clock < prior ? clock : prior + toss * (finish - prior), dt);
          q.ball.y += 4 * toss * (1 - toss) * 1.25;
        }
        if (f >= 1) {
          if (b.route < 0) return this.result(null);
          this.spark(q.ball, '#f5fbff', 0);
          this.set('impact', b.direct ? 0.53 : 0.24);
          if (b.direct) {
            for (const z of q.foes) z.stun = Math.max(z.stun || 0, q.t + 2.25);
            s.note('Clang! Steal the rebound.', '¡Clon! Roba el rebote.');
          }
        }
        break;
      }
      case 'impact': {
        if (f < 1) break;
        const pos = b.arrows[b.route];
        s.loose(pos.x, pos.y, pos.z, -pos.x * 0.85, 4.4, -pos.z * 0.55);
        b.mark = null;
        this.set('break', b.direct ? 12 : 8);
        break;
      }
      case 'break':
        if (f >= 1 && q.ball.kind !== 'shot') this.result(null);
        break;
      case 'reset':
        if (f >= 1) {
          if (b.wave === 3 || Math.max(...q.score) >= 4) return this.expire();
          b.wave++;
          this.start();
        }
        break;
    }
  }
  expire() {
    const winner = this.winner();
    this.s.finish(winner, 'The film room is closed.', 'Se cerró la sala de video.');
    return true;
  }
  bot(p, c) {
    const { b, q, s } = this;
    if (b.phase === 'break') {
      if (q.ball.kind === 'loose') s.steer(c, q.ball, p);
      return;
    }
    rest(c);
    if (p.ghost) {
      const editor = q.crew[b.edit];
      const mob = pick(q.foes, editor || p);
      if (mob) {
        s.steer(c, mob, p, 1.45);
        c.shoot = near(mob, p, 3.3);
      }
      return;
    }
    if (b.phase === 'aim' && b.edit === p.id) {
      c.act = b.fraction > 0.32;
      return;
    }
    if (b.phase === 'scrub' && (b.edit === p.id || b.edit < 0)) {
      const index = ((p.id + b.wave) % (b.arrows.length - 1)) + 1;
      const knot = b.edit === p.id ? b.arrows[b.chalk] : b.arrows[index];
      s.steer(c, knot, p, 0.65);
      // Demonstrate the first edit if nobody volunteers. On a co-op rematch
      // leave later arrows to a living human and cover them from the horde.
      const assist = !q.zed || b.wave === 1 || !this.live().some((v) => !v.bot);
      c.hold = (b.edit === p.id || assist) && b.fraction > (q.zed ? 0.57 : 0.3) && near(p, knot, 1.85);
      c.shoot = q.foes.some((v) => near(p, v, 3.5));
    } else if (b.phase === 'preview') {
      s.steer(c, b.mark, p, 1.55);
    } else if (b.mark) {
      const at = point(b.mark.x * 0.57, b.mark.z * 0.7);
      s.steer(c, at, p, 1.1);
      c.shoot = q.foes.some((v) => near(p, v, 3.5));
    }
  }
}

export function chalkHint(q, p, es) {
  const b = q.boss,
    t = (en, sp) => (es ? sp : en);
  if (p.ghost) return t('Shoot to push the dead away', 'Tira para empujar a los muertos');
  if (b.phase === 'preview')
    return b.house
      ? t('House play. Watch their route.', 'Jugada de la casa. Mira su ruta.')
      : t('Your last winner, frame by frame', 'Tu última victoria, cuadro por cuadro');
  if (b.phase === 'scrub') {
    if (b.edit === p.id)
      return t('Hold Play to erase', 'Mantén Jugada para borrar') + ' ' + Math.round(100 * b.rub) + '%';
    if (b.edit >= 0 && q.crew[b.edit]?.team !== p.team) return t('Beat them to the rebound', 'Anticípate al rebote');
    return b.edit >= 0
      ? t('Cover the editor', 'Protege a quien borra')
      : t('Hold Play over a chalk arrow', 'Mantén Jugada sobre una flecha');
  }
  if (b.phase === 'aim')
    return b.edit === p.id
      ? t('Play for the door. Move + Trick to redirect.', 'Jugada al lavavajillas. Mueve y usa Truco.')
      : t('Get ready for the rebound', 'Prepárate para el rebote');
  if (b.phase === 'copy')
    return b.route < 0
      ? t('The dead remember every step', 'Los muertos recuerdan cada paso')
      : t('Run to the new arrowhead!', '¡Corre a la nueva punta!');
  if (b.phase === 'impact' || b.phase === 'break') return t('Steal the rebound and score', 'Roba el rebote y anota');
  return t('End of the wave', 'Fin de la oleada');
}
