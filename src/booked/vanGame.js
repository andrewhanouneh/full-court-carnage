import { clamp, closest, distance, toward, bounds } from './floor.js';
import { Trial, active, markTime, choose, beat, fraction, launchAway } from './trials.js';

function placeVan(saved) {
  return {
    x: saved?.x ?? -4.4,
    z: saved?.z ?? -5.85,
    face: saved?.face ?? Math.PI * 0.53,
    driver: -1,
    drive: 0,
    spin: 0,
    wreck: !!saved,
    replay: !!saved,
    crash: -10,
    kick: -8,
    wound: saved?.wound ?? 0,
    horn: -7,
    tire: null,
    waiting: -1,
    ride: -1,
    flung: 0,
    spare: true,
    next: 0,
  };
}
export const hood = (a) => ({ x: a.x + 1.58 * Math.sin(a.face), y: 1.58, z: a.z + 1.58 * Math.cos(a.face) });
const rest = (a) => ({ x: a.x - 1.9 * Math.sin(a.face), y: 0.55, z: a.z - 1.9 * Math.cos(a.face) });
export class VanGame extends Trial {
  constructor(s) {
    super(s, 8, 'Flying customers', 'Clientes voladores');
    this.a = s.q.van = placeVan(s.memory.wreck);
    s.memory.wreck = null;
    this.steering = { x: 0, z: 0 };
    if (s.q.zed) for (let i = -1; i < 2; i++) s.foe(i * 2.1, -8.4);
  }
  finish() {
    const { s, a } = this;
    if (a.wreck && !a.replay) {
      s.memory.wreck = { x: a.x, z: a.z, face: a.face, wound: a.wound };
      s.memory.crashedAt = Date.now();
    }
    if (a.replay) s.note('Tow truck! Fresh rim next time.', '¡La grúa! Aro nuevo la próxima vez.');
  }
  spring(p) {
    const { s, a } = this,
      q = s.q;
    a.wound = 0;
    a.horn = a.kick = q.t;
    a.ride = p.id;
    const rim = s.hoop(p.team);
    const n = toward(p, rim);
    p.vx = n.x * 13;
    p.vz = n.z * 13;
    p.vy = 13;
    p.slide = q.t + 0.78;
    p.block = q.t + 1.1;
    p.guard = q.t + 0.8;
    s.pose(p, 'slam', 1.12);
    s.flash(p.x, 1, p.z, '#fff778', 'confetti');
  }
  honk(p) {
    const { s, a } = this,
      q = s.q;
    if (q.zed && a.next <= q.t) {
      a.horn = q.t;
      a.next = q.t + 6.6;
      a.waiting = p.id;
      a.tire = { ...rest(a), kicked: 0, from: p.id };
      a.spare = false;
      for (let n = q.foes.length; n < 5; n++) {
        const f = s.foe(clamp(a.x + (n % 2 ? 1 : -1) * 3, -8, 8), clamp(a.z + 4 + n * 0.45, -13, 13));
        f.stun = q.t + 0.42;
      }
      s.flash(a.x, 2, a.z, '#ffce54', 'call');
      s.note('Kick the spare at the hood!', '¡Patea la llanta hacia el cofre!');
    } else if (!q.zed && a.wound === 3) {
      this.spring(p);
      s.note('Spring stolen!', '¡Resorte robado!', 1.3);
    }
  }
  action(p, c) {
    const { s, a } = this,
      q = s.q;
    if (!active(q, p)) return;
    if (a.driver === p.id) {
      this.steering = c;
      if (c.trick && q.t > a.started + 0.5) {
        a.driver = -1;
        p.y = 0;
      }
      return true;
    }
    if (p.ready > q.t) return;
    if (!a.wreck && c.trick && a.driver === -1 && distance(p, a) < 3.15) {
      a.driver = p.id;
      a.started = q.t;
      a.drive = 1;
      markTime(q, p);
      return true;
    }
    if (!a.wreck) return;
    if (q.zed && a.tire && !a.tire.kicked && (c.act || c.shoot || c.trick) && distance(a.tire, p) < 2.5) {
      a.tire.kicked = q.t;
      a.tire.from = p.id;
      s.pose(p, 'pass', 0.34);
      markTime(q, p);
      return true;
    }
    if (c.trick && distance(p, a) < 3.33 && (q.zed || p !== s.owner())) {
      this.honk(p);
      markTime(q, p);
      return true;
    }
    if (p === s.owner() && c.act && q.t < a.kick + 1.35 && a.ride === p.id && distance(p, s.hoop(p.team)) < 5) {
      s.shoot(p, { dunk: true, points: 4 });
      return true;
    }
    if (p === s.owner() && c.trick) {
      const t = 0.48 + distance(p, a) * 0.026;
      s.shoot(p, { bank: true, board: hood(a), duration: t + 0.98, boardTime: t });
      q.ball.hood = true;
      return true;
    }
  }
  bank(p, b) {
    const { s, a } = this,
      q = s.q;
    if (!b.hood) return;
    a.kick = q.t;
    if (q.zed) {
      this.honk(p);
      return;
    }
    if (a.wound !== 3) return;
    const partner = closest(
      a,
      s.players().filter((v) => v !== p && v.team === p.team && active(q, v)),
    );
    if (!partner) return;
    this.spring(partner);
    b.oop = partner.id;
    s.note('Catch the lob! Play to finish.', '¡Recibe arriba! Jugada para rematar.', 1.1);
  }
  flight(p, b) {
    if (b.oop === undefined || !b.hitBoard) return;
    const { s } = this,
      q = s.q,
      v = q.crew[b.oop];
    if (v && active(q, v) && v.y > 0.52 && distance(b, v) < 2.55 && Math.abs(v.y + 1.35 - b.y) < 1.73) {
      s.give(v);
      v.ready = q.t;
      s.flash(v.x, v.y + 1, v.z, '#fefe93', 'catch');
      return true;
    }
  }
  made() {
    if (!this.s.q.zed) this.a.wound = Math.min(3, this.a.wound + 1);
  }
  frozen(p) {
    return this.a.driver === p.id;
  }
  drive(dt) {
    const { s, a } = this,
      q = s.q,
      p = q.crew[a.driver];
    if (!p || p.left || p.ghost) {
      a.driver = -1;
      return;
    }
    const c = this.steering;
    if (Math.hypot(c.x, c.z) > 0.16) {
      const angle = Math.atan2(c.x, c.z) - a.face;
      a.face += clamp(Math.atan2(Math.sin(angle), Math.cos(angle)), -3 * dt, 3 * dt);
    }
    a.drive = Math.min(15, a.drive + dt * 10.7);
    a.spin += a.drive * dt * 2.8;
    a.x += Math.sin(a.face) * a.drive * dt;
    a.z += Math.cos(a.face) * a.drive * dt;
    p.x = a.x;
    p.z = a.z;
    p.y = 1.52;
    p.vy = 0;
    p.face = a.face;
    for (const f of [...q.foes, ...s.players()])
      if (f !== p && !f.ghost && distance(f, a) < 2.27 && f.stun < q.t) launchAway(f, a, q, 11, 7);
    if (Math.abs(a.x) > q.w - 1.48 || Math.abs(a.z) > q.l - 1.76 || q.t - a.started > 7) {
      bounds(a, q, 1.69);
      a.drive = 0;
      a.wreck = true;
      a.crash = q.t;
      a.driver = -1;
      a.face = Math.atan2(-a.x, -a.z);
      p.vy = 6.65;
      p.immune = q.t + 1;
      p.vx = Math.sin(a.face) * 8;
      p.vz = Math.cos(a.face) * 8;
      s.flash(a.x, 2, a.z, '#ffea7a', 'confetti');
      s.note('That’ll be here Monday.', 'Se queda hasta el lunes.');
    }
  }
  step(dt) {
    const { s, a } = this,
      q = s.q;
    if (a.driver !== -1) this.drive(dt);
    if (!q.zed) return;
    for (const f of q.foes) if (f.fly && q.t - f.fly > 1.24) f.hp = 0;
    const tire = a.tire,
      h = hood(a);
    if (!tire) return;
    if (q.t > a.horn + 6 && !tire.kicked) {
      a.tire = null;
      a.spare = true;
      return;
    }
    for (const f of q.foes) f.target = { x: h.x, z: h.z, until: q.t + 0.22 };
    if (!tire.kicked) return;
    const t = fraction(q.t, tire.kicked, 0.51),
      b = rest(a);
    tire.x = b.x + (h.x - b.x) * t;
    tire.y = 0.55 + 1.03 * t + 0.72 * Math.sin(t * Math.PI);
    tire.z = b.z + (h.z - b.z) * t;
    if (t < 1) return;
    a.kick = q.t;
    a.spare = true;
    a.tire = null;
    let count = 0;
    for (const f of q.foes)
      if (distance(h, f) < 4.18) {
        launchAway(f, h, q, 15, 13);
        f.fly = q.t;
        f.target = null;
        f.stun = q.t + 1.45;
        count++;
      }
    a.flung += count;
    s.flash(h.x, h.y, h.z, '#ffe870', 'confetti');
    if (count) {
      s.score(0, count, q.crew[tire.from]);
      this.advance(count);
      s.note('Front row, airborne!', '¡Primera fila en el aire!', 1.15);
    } else s.note('Wait for the crowd!', '¡Espera al público!', 1.24);
  }
  bot(p, c) {
    const { s, a } = this,
      q = s.q;
    if (p.ghost) return;
    if (a.driver === p.id) {
      c.x = 1;
      c.z = -0.2;
      c.trick = false;
      return;
    }
    if (!a.wreck && a.driver === -1 && p.id % 3 === 1) {
      s.steer(c, a, p, 1);
      c.trick = distance(a, p) < 2.8;
      return;
    }
    if (!a.wreck) return;
    if (q.zed && p !== s.owner() && p.id % 2) {
      const aim = a.tire || a;
      s.steer(c, aim, p, 1.12);
      c.trick = distance(p, aim) < 2.4 && (!a.tire || q.t - a.horn > 3.08);
      c.act = c.shoot = false;
    } else if (!q.zed && p === s.owner()) {
      if (a.ride === p.id && q.t < a.kick + 1.31) c.act = true;
      else if (a.wound === 3 && q.t - p.ballAt > 0.66) c.trick = true;
    } else if (!q.zed && a.wound === 3 && p.team !== q.ball.team && beat(q, p, 0.33)) {
      s.steer(c, a, p, 1);
      c.trick = distance(p, a) < 3.3;
    }
  }
}
export function vanHint(q, p, es) {
  const a = q.van;
  if (a.driver === p.id)
    return choose(es, 'Steer into the stands! Trick to hop out.', '¡Choca con las gradas! Truco para salir.');
  if (!a.wreck)
    return choose(
      es,
      'Trick beside the van. Drive it into the stands!',
      'Truco junto al camión. ¡Choca con las gradas!',
    );
  if (q.zed)
    return a.tire
      ? choose(es, 'Wait for the crowd. Play by the spare.', 'Espera a la horda. Jugada junto a la llanta.')
      : choose(es, 'Trick at the wreck to honk.', 'Truco junto al camión para tocar la bocina.');
  if (a.ride === p.id && a.kick + 1.4 > q.t) return choose(es, 'Play to finish the lob!', '¡Jugada para rematar!');
  if (a.wound === 3 && p.id !== q.ball.owner)
    return choose(es, 'Trick by the hood to steal the ride.', 'Truco junto al cofre para robar el salto.');
  return choose(es, 'Trick banks off the hood. Spring  ', 'Truco rebota en el cofre. Resorte  ') + a.wound + '/3';
}
