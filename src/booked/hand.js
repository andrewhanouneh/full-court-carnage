import { side, distance, bounds, colors } from './floor.js';
import { Trial, beat, ready, active, choose, fraction } from './trials.js';

// A launch is an invitation. Nobody else gets to move a human's player until
// they reach for the lob. Both ends can drop it. Declining costs no recovery.
export class Hand extends Trial {
  constructor(s) {
    super(s, 4, 'Bus rescues', 'Rescates en autobús');
    this.a = s.q.hand = {
      phase: 'idle',
      next: 0,
      bus: { x: 0, z: -12.4 },
      grip: null,
      from: -1,
      flyer: -1,
      anchor: -1,
      passengers: 0,
    };
  }
  lob(p, c) {
    const { s, a } = this,
      q = s.q;
    const partner = s.partner(p, c);
    if (!partner) return;
    const rim = s.hoop(p.team),
      sgn = side(p.team),
      d = partner.x < 0 ? -1 : 1;
    Object.assign(a, {
      phase: 'offer',
      anchor: -1,
      flyer: partner.id,
      from: p.id,
      start: q.t,
      joined: false,
      release: 0,
      deadline: q.t + 3.55,
      grip: { x: d * 2.14, z: rim.z - sgn * 1.16 },
      dir: d,
      a0: { x: p.x, y: p.y + 1.8, z: p.z },
      b0: { x: partner.x, y: partner.y, z: partner.z },
      dunked: false,
    });
    Object.assign(q.ball, { kind: 'custom', owner: -1, from: p.id, to: partner.id, start: q.t });
    s.pose(p, 'pass', 0.48);
    s.note('That was a pass! Reach with Trick.', '¡Era un pase! Tiende la mano con Truco.', 1.5);
  }
  cancel(goBack = true) {
    const { s, a } = this,
      q = s.q,
      from = q.crew[a.from],
      v = q.crew[a.flyer],
      anchor = q.crew[a.anchor];
    if (v && a.joined) {
      bounds(v, q);
      v.immune = q.t + 1.35;
      v.vy = 0;
      v.vx = v.vz = 0;
      if (goBack) {
        v.x = a.b0.x;
        v.z = a.b0.z;
        v.y = a.b0.y;
      }
    }
    if (q.ball.kind === 'custom') {
      const recipient = [anchor, from, v].find((p) => p && active(q, p));
      if (recipient) s.give(recipient);
      else s.loose(a.grip.x, 1.36, a.grip.z);
    }
    Object.assign(a, { phase: 'idle', next: q.t + 2.15, release: q.t, grip: null });
  }
  accept(p) {
    const { s, a } = this,
      q = s.q;
    if (p.id === a.flyer) {
      a.joined = true;
      a.b0 = { x: p.x, y: p.y, z: p.z };
      a.arrive = q.t;
      p.immune = q.t + 4;
      p.vx = p.vy = p.vz = 0;
    } else if (a.anchor === -1 && distance(p, a.grip) < 3.2) {
      a.anchor = p.id;
      p.x = a.grip.x;
      p.z = a.grip.z;
      p.y = p.vx = p.vy = p.vz = 0;
      s.pose(p, 'pass', 1);
    }
    if (a.joined && a.anchor >= 0 && a.phase === 'offer') {
      a.phase = 'swing';
      a.spin = q.t;
      a.deadline = q.t + 2.2;
      const anchor = q.crew[a.anchor],
        flyer = q.crew[a.flyer];
      anchor.immune = q.t + 1.5;
      if (!q.warm) {
        if (!anchor.bot || !flyer.bot) q.remember = { a: a.anchor, b: a.flyer, x: a.grip.x, z: a.grip.z };
      }
      s.flash(anchor.x, 1.4, anchor.z, colors[anchor.team], 'save');
      s.note(
        q.zed ? 'Tip when the door turns gold.' : 'Shoot high. Play slips it under.',
        q.zed ? 'Salta al ver la puerta dorada.' : 'Tirar por arriba o Jugada por abajo.',
        1.33,
      );
      flyer.face = Math.atan2(-flyer.x, -flyer.z);
    }
  }
  frozen(p) {
    const a = this.a;
    return a.phase !== 'idle' && ((a.joined && a.flyer === p.id) || a.anchor === p.id);
  }
  letGo(under, forced = false) {
    const { s, a } = this,
      q = s.q,
      v = q.crew[a.flyer],
      anchor = q.crew[a.anchor],
      rim = s.hoop(v.team);
    const clean = !forced && a.open;
    a.release = q.t;
    if (clean && q.zed) {
      a.passengers++;
      s.flash(a.bus.x, 1, a.bus.z, '#ffe86f', 'confetti');
      s.score(0, 1, v);
      anchor.saves++;
      this.cancel(false);
      this.advance();
      return;
    }
    if (clean) {
      const rival = anchor.team !== v.team;
      const denied = rival && anchor.block > q.t && !under;
      if (denied) {
        anchor.blocks++;
        s.pose(anchor, 'block', 0.61);
        s.flash(v.x, 2, v.z, colors[anchor.team], 'block');
        s.note('Saved you. Stuffed you.', 'Te salvé. Te tapé.');
      } else {
        s.give(v);
        if (under) {
          v.x = rim.x - a.dir * 0.85;
          v.z = rim.z - side(v.team) * 0.63;
          v.y = 0.75;
          anchor.block = 0;
          s.pose(anchor, 'block', 0.4);
        }
        s.shoot(v, { dunk: true, points: rival ? 3 : 2 });
        s.flash(v.x, 2, v.z, '#fff492', 'save');
        s.note(
          under ? 'Under the elbow!' : 'One-handed tip!',
          under ? '¡Bajo el codo!' : '¡Remate a una mano!',
          1.15,
        );
      }
    } else {
      v.x = 0.35 * a.dir;
      v.z = rim.z + side(v.team) * 0.68;
      v.y = 1.8;
      s.flash(v.x, 2.9, v.z, '#ff9972', 'hit');
      s.pose(v, 'stagger', 0.64);
      s.note('Sneakers on the glass!', '¡Tenis contra el tablero!', 1.3);
    }
    this.cancel(false);
  }
  action(p, c) {
    const { s, a } = this,
      q = s.q;
    if (p.ghost) return;
    if (a.phase === 'idle') {
      if (s.owner() === p && a.next <= q.t && ready(q, p, c)) {
        this.lob(p, c);
        return true;
      }
      return;
    }
    if (a.phase === 'offer') {
      if (c.trick) {
        if (this.frozen(p)) this.cancel();
        else this.accept(p);
        return true;
      }
      if (p.id === a.flyer && c.pass) {
        this.cancel();
        return true;
      }
      return this.frozen(p);
    }
    if (p.id === a.anchor) {
      if (c.trick) {
        this.letGo(false, true);
        return true;
      }
      if (c.act || c.shoot) {
        p.block = q.t + 0.52;
        p.vy = 9.55;
        s.pose(p, 'block', 0.54);
        a.jump = q.t;
      }
      return true;
    }
    if (p.id === a.flyer) {
      if (c.shoot || c.act || c.jump || c.trick) this.letGo(c.act, c.trick);
      return true;
    }
  }
  step() {
    const { s, a } = this,
      q = s.q;
    a.bus.x = Math.sin(q.t * 1.02) * 3.6;
    if (a.phase === 'idle') return;
    const v = q.crew[a.flyer],
      k = q.crew[a.anchor],
      b = q.ball;
    if (!v || v.left || v.ghost || q.crew[a.from]?.left || (a.anchor !== -1 && (!k || k.left || k.ghost))) {
      this.cancel();
      return;
    }
    const rim = s.hoop(v.team),
      d = a.dir,
      sgn = side(v.team);
    const f = fraction(q.t, a.start, 1.1);
    b.x = a.a0.x * (1 - f) + rim.x * f;
    b.z = a.a0.z * (1 - f) + (rim.z - sgn * 0.66) * f;
    b.y = a.a0.y * (1 - f) + 3.45 * f + Math.sin(f * Math.PI) * 4 + 0.17 * Math.sin(q.t * 4);
    if (a.phase === 'offer' && q.t >= a.deadline) {
      this.cancel();
      return;
    }
    if (!a.joined) return;
    const rush = fraction(q.t, a.arrive, 0.65);
    const phase = a.phase === 'swing' ? fraction(q.t, a.spin, 2.2) : 0;
    const arc = phase * Math.PI;
    const x = a.grip.x + 2.12 * d * Math.cos(arc);
    const z = a.grip.z + sgn * 2.42 * Math.sin(arc + 0.96);
    v.x = a.b0.x * (1 - rush) + x * rush;
    v.z = a.b0.z * (1 - rush) + z * rush;
    v.y = 0.22 + rush + 0.87 * Math.sin(arc) + Math.sin(rush * Math.PI) * 1.45;
    s.pose(v, 'slam', 0.31);
    a.open = phase > 0.51 && phase < 0.91;
    if (q.zed) a.open = a.open && Math.abs(v.x - (a.bus.x - 1.2)) < 3.65;
    if (k) {
      k.y = a.jump ? Math.max(0, 8.7 * (q.t - a.jump) - 11.5 * (q.t - a.jump) ** 2) : 0;
      k.face = Math.atan2(v.x - k.x, v.z - k.z);
    }
    if (a.phase === 'swing' && q.t >= a.deadline) this.letGo(false, true);
  }
  bot(p, c) {
    const { s, a } = this,
      q = s.q;
    if (p.ghost) return;
    if (a.phase === 'idle') {
      if (s.owner() === p && a.next <= q.t && q.t - p.ballAt > 0.64 && (q.zed || p.id % 3 === 0 || beat(q, p, 0.4)))
        c.trick = true;
      return;
    }
    c.jump = c.act = c.shoot = c.pass = c.trick = false;
    if (a.phase === 'offer') {
      if (p.id === a.flyer) c.trick = !a.joined && q.t - a.start > 0.31;
      else if (a.anchor === -1) {
        s.steer(c, a.grip, p, 0.7);
        c.trick = distance(p, a.grip) < 2.13 && q.t - a.start > 0.51 + (p.team === q.crew[a.flyer].team ? 0.08 : 0);
      }
    } else if (a.flyer === p.id && a.open) {
      c.act = p.profile % 3 === 1;
      c.shoot = !c.act;
    } else if (p.id === a.anchor && q.crew[a.flyer].team !== p.team && q.t - a.spin > 1.04 && q.t - a.spin < 1.08)
      c.act = true;
  }
}
export function handHint(q, p, es) {
  const a = q.hand;
  if (a.phase === 'idle')
    return choose(
      es,
      'Trick with ball to toss a partner. Pass to call.',
      'Truco con balón para lanzar a otro. Pasar para pedirla.',
    );
  if (a.phase === 'offer') {
    if (a.flyer === p.id)
      return a.joined
        ? choose(es, 'Waiting for a hand. Trick lets go.', 'Espera una mano. Truco para soltar.')
        : choose(es, 'Trick to accept. Pass to decline.', 'Truco para aceptar. Pasar para rechazar.');
    return choose(es, 'Reach the hand mark. Trick offers a hand.', 'Llega a la mano. Truco para ayudar.');
  }
  if (a.flyer === p.id)
    return a.open
      ? choose(es, 'NOW! Shoot high or Play low.', '¡YA! Tirar alto o Jugada baja.')
      : choose(es, 'Wait for gold. Trick lets go early.', 'Espera el dorado. Truco para soltar.');
  return choose(es, 'Play to jump and block. Trick to release.', 'Jugada para tapar. Truco para soltar.');
}
