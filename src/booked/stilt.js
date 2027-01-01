import { clamp, closest, distance, side } from './floor.js';
import { Trial, ready, beat, choose, fraction, markTime } from './trials.js';

export class Stilt extends Trial {
  constructor(s) {
    super(s, 3, 'Dunks over the pile', 'Clavadas sobre la horda');
    this.a = s.q.stilt = {
      phase: 'ready',
      at: 0,
      x: 0,
      z: -3,
      cart: { x: -7, z: -3, spin: 0, tilt: 0, load: 1 },
      balls: [],
      fall: 0,
      plant: false,
      by: -1,
      foot: -1,
    };
  }
  send(p) {
    const { s, a } = this,
      q = s.q;
    const cart = a.cart;
    Object.assign(a, { phase: 'run', at: q.t, by: p.id, foot: -1, plant: false, x: 0, z: -3, used: [false, false] });
    for (const v of s.players()) v.bridge = 0;
    cart.x = p.x < 0 ? -7.6 : 7.6;
    cart.dir = -Math.sign(cart.x);
    cart.load = 1;
    cart.tilt = 0;
    s.note('Plant both feet. Make a bridge!', '¡Planta los pies para formar un puente!', 1.64);
    s.flash(cart.x, 0.5, cart.z, '#fff499', 'call');
  }
  spill() {
    const { s, a } = this,
      q = s.q;
    a.phase = 'fall';
    a.at = q.t;
    s.flash(0, 1.2, -3, '#ffd669', 'confetti');
    for (let i = 0; i < 14; i++) {
      const angle = (i * Math.PI) / 7 + s.random() * 0.23;
      const speed = s.random() * 4 + 3;
      a.balls.push({
        x: a.cart.x,
        y: 1.1 + s.random() * 0.46,
        z: -3,
        vx: Math.cos(angle) * speed,
        vz: Math.sin(angle) * speed,
        vy: 3.2 + s.random() * 4,
        hit: -1,
        spin: s.random() * 4,
      });
    }
    // The real ball is always the star. Leave a live shot alone.
    if (s.owner() && q.ball.start < q.t - 0.28) s.loose(0, 1, -2.8, 1.5, 5.5, 6.4);
    if (q.zed)
      for (let i = q.foes.length; i < 7; i++) {
        const f = s.foe((i - 3) * 1.07, (i % 2) * 1.1);
        f.stun = q.t + 0.58;
      }
  }
  action(p, c) {
    const { s, a } = this,
      q = s.q;
    if (p.ghost || p.ready > q.t) return;
    if (a.phase === 'ready' && ready(q, p, c)) {
      this.send(p);
      markTime(q, p, 0.23);
      return true;
    }
    if (a.phase === 'run' && p.y < 0.13 && (c.trick || c.act || c.hold)) {
      if (!a.plant) {
        a.plant = true;
        a.foot = p.id;
        s.pose(p, 'brace', 0.69);
        s.flash(0, 0.14, -3, '#5cfddc', 'save');
      }
      return true;
    }
    if (a.phase === 'bridge' && p === s.owner() && c.act && p.bridge > q.t && !a.used[p.team]) {
      s.shoot(p, { dunk: true, duration: 0.56, points: 3 });
      q.ball.stunt = true;
      return true;
    }
  }
  made(p, b) {
    if ((b.stunt || (b.dunk && p.bridge > this.s.q.t)) && !this.a.used?.[p.team]) {
      this.a.used[p.team] = true;
      for (const v of this.s.players()) if (v.team === p.team) v.bridge = 0;
      this.advance();
    }
  }
  step(dt) {
    const { s, a } = this,
      q = s.q,
      age = q.t - a.at;
    const cart = a.cart;
    if (a.phase === 'ready') return;
    if (a.phase === 'run') {
      cart.x = -cart.dir * (7.6 - 6.73 * fraction(age, 0, 1.72) ** 1.52);
      cart.spin += dt * (3 + age * 6);
      if (age >= 1.72) this.spill();
      return;
    }
    for (const f of a.balls) {
      f.vy -= dt * 19;
      f.y += f.vy * dt;
      if (f.y < 0.32) {
        f.vy = Math.abs(f.vy) * 0.58;
        f.y = 0.32;
        f.vx *= 0.96;
        f.vz *= 0.96;
      }
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      f.spin += dt * (f.vx + f.vz) * 0.92;
      if (Math.abs(f.x) > q.w - 0.32) {
        f.vx *= -0.67;
        f.x = Math.sign(f.x) * (q.w - 0.32);
      }
      if (Math.abs(f.z) > q.l - 0.32) {
        f.vz *= -0.67;
        f.z = Math.sign(f.z) * (q.l - 0.32);
      }
      if (q.t - f.hit < 0.9) continue;
      const p = closest(
        f,
        s.players().filter((p) => !p.ghost && p.y < 0.36),
      );
      if (f.y < 1.09 && p && distance(p, f) < 0.74) {
        p.slide = q.t + 0.22;
        p.vx += f.vx * 0.4;
        p.vz += f.vz * 0.4;
        f.vx = -f.vx + p.vx * 0.63;
        f.vz = -f.vz + p.vz * 0.63;
        f.vy = 4.5;
        f.hit = q.t;
      }
    }
    if (a.phase === 'fall') {
      cart.tilt = fraction(age, 0, 0.46);
      cart.load = 1 - cart.tilt;
      a.fall = fraction(age, 0, 0.74) ** 2;
      if (a.fall >= 1) {
        a.phase = a.plant ? 'bridge' : 'heap';
        a.at = q.t;
        s.note(
          a.plant ? 'Get the star across the bridge!' : 'Scattered! Follow the star.',
          a.plant ? '¡Cruza el puente con la estrella!' : '¡Se regaron! Busca la estrella.',
        );
      }
      return;
    }
    if (a.phase === 'bridge') {
      for (const p of s.players()) {
        if (p.ghost || Math.abs(p.x) > 0.98 || Math.abs(p.z) > 3.52) continue;
        const height = clamp((3.53 - Math.abs(p.z)) * 1.8, 0, 1.04);
        if (p.y < height) {
          p.y = height;
          p.vy = 0;
        }
        if (height > 0.96 && !a.used[p.team]) p.bridge = q.t + 3.68;
        p.immune = Math.max(p.immune, q.t + 0.14);
      }
      for (const f of q.foes) if (Math.abs(f.z) < 3.1 && Math.abs(f.x) < 1) f.stun = q.t + 0.3;
    }
    if (age > (a.plant ? 9.85 : 3.8)) {
      a.phase = 'ready';
      a.balls = [];
      a.plant = false;
      a.fall = cart.tilt = 0;
      cart.x = -7;
      cart.load = 1;
    }
  }
  bot(p, c) {
    const { s, a } = this,
      q = s.q;
    if (p.ghost) return;
    c.trick = false;
    if (a.phase === 'ready') c.trick = beat(q, p, 2.7);
    if (a.phase === 'run' && !a.plant) c.act = beat(q, p, 0.71);
    if (a.phase === 'bridge' && !a.used[p.team] && s.owner() === p) {
      c.pass = c.shoot = false;
      if (p.bridge > q.t) {
        c.act = true;
        return;
      }
      s.steer(c, { x: 0, z: side(p.team) * 0.72 }, p, 0.35);
      c.act = false;
    }
  }
}
export function stiltHint(q, p, es) {
  const a = q.stilt;
  if (a.phase === 'ready') return choose(es, 'Trick pushes the ball cart.', 'Truco empuja el carrito.');
  if (a.phase === 'run' && !a.plant)
    return choose(es, 'Feet down! Play to make the bridge.', '¡Pies en el suelo! Jugada para formar el puente.');
  if (a.phase === 'bridge' && a.used?.[p.team])
    return choose(
      es,
      'Bridge spent. Keep scoring until the next cart.',
      'Puente usado. Anota hasta que vuelva el carrito.',
    );
  if (p.bridge > q.t && p.id === q.ball.owner)
    return choose(es, 'Play launches the star dunk!', '¡Jugada para clavar la estrella!');
  return choose(es, 'Carry the star across the bridge.', 'Cruza el puente con la estrella.');
}
