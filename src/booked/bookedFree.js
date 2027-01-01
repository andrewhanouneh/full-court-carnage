import {
  BossPlay,
  advance,
  alive,
  clamp,
  custom,
  dead,
  dist,
  fly,
  hand,
  near,
  phase,
  pick,
  place,
  point,
  rest,
  turn,
  walk,
} from './bookedBossTools.js';

// A bonus possession overlays the live boss. The standalone event instead
// rotates who gets the break, so every living player can try the ghost assist.
export class LastChance extends BossPlay {
  constructor(sim, wave = 1) {
    super(sim);
    const { b, q, s } = this;
    this.standalone = q.kind === 'foul';
    if (this.standalone) {
      q.wave = wave;
      this.lineup(wave);
    }
    q.foes.length = 0;
    this.reach = {};
    const x = (q.round + wave) % 2 ? -4.45 : 4.45;
    const mark = point(x, wave === 2 ? -0.85 : wave === 3 ? 2.7 : 0.8, 0.26);
    const f =
      (this.f =
      b.free =
        {
          wave,
          mark,
          hands: false,
          line: [-1, 1, -1, 1].map((d, i) => dead(i, d * 3.45, i < 2 ? -10.1 : -6.5)),
          shooter: dead(4, 0, -7.3),
          tipper: -1,
          catcher: -1,
        });
    const people = s.players();
    people.forEach((p, i) => {
      // Bring a dispersed squad into one readable free-throw formation.
      place(
        p,
        point(
          p.ghost ? (i % 2 ? 1 : -1) * (1.7 + Math.floor(i / 2) * 0.87) : (p.team ? -1 : 1) * 3.2,
          p.ghost ? -4.15 : -1.65,
        ),
      );
      p.vx = p.vy = p.vz = p.stun = p.braced = 0;
    });
    turn(f.shooter, sim.hoop(0));
    custom(q, hand(f.shooter));
    this.stage('line', 1.85);
    s.note('Last one up. Their center shoots.', 'Queda uno. Tira el pívot de los muertos.', 1.9);
  }
  lineup(wave) {
    const { q, s } = this;
    for (const team of q.zed ? [0] : [0, 1]) {
      const roster = s
        .players()
        .filter((p) => p.team === team)
        .sort((a, b) => Number(a.bot) - Number(b.bot) || a.id - b.id);
      if (!roster.length) continue;
      const runner = roster[(wave - 1) % roster.length];
      for (const p of roster) {
        if (p === runner) s.revive(p, 1);
        else {
          p.ghost = true;
          p.hp = 0;
        }
      }
    }
  }
  stage(name, duration) {
    phase(this.f, this.q, name, duration);
    if (this.standalone) this.set(name, duration);
  }
  action(p, c) {
    if (c.act || c.jump || c.hold) this.reach[p.id] = this.q.t + 0.52;
    if (this.f.phase !== 'break') return true;
    // No free revives during the fast break. A tip rewards just the tipper.
    if (p.ghost) return true;
    if (
      this.q.ball.owner !== p.id &&
      this.s.players().some((v) => v.team === p.team && v.ghost && near(v, p, 2.35))
    ) {
      c.hold = false;
      c.shoot ||= c.act;
      c.act = false;
    }
    return false;
  }
  over(p) {
    const { q, f, s } = this;
    if (f.phase === 'result') return;
    f.hands = false;
    f.success = !!p;
    if (p) {
      for (const u of s.players()) if (u.team === p.team && u.ghost) s.revive(u, 1);
      if (this.standalone) this.award(p.team, 2, p);
      this.spark(s.hoop(p.team), '#5effba', 0);
      s.note('The whole bench is back. One hit each.', 'Vuelve toda la banca. Les queda un golpe.', 1.85);
    } else {
      if (this.standalone && q.zed) this.award(1, 2);
      this.spark(f.mark, '#f89a57', 0.3);
      s.note('The dead have the rebound.', 'El rebote es de los muertos.', 1.6);
    }
    custom(q, q.ball);
    this.stage('result', 1.85);
  }
  made(p) {
    if (this.f.phase === 'break') this.over(p);
    return true;
  }
  miss() {
    if (this.f.phase === 'break') this.over(null);
    return true;
  }
  tip(p) {
    const { q, f, s } = this;
    const partner = pick(this.live(p.team), s.hoop(p.team));
    if (!partner) return;
    f.tipper = p.id;
    f.catcher = partner.id;
    this.from = hand(q.ball, 0);
    // Aim ahead once, without homing after release. Cutting away costs the catch.
    f.mark = point(
      clamp(partner.x + partner.vx * 0.55, 0.5 - q.w, q.w - 0.5),
      clamp(partner.z + partner.vz * 0.55, 0.5 - q.l, q.l - 0.5),
      1.46,
    );
    this.stage('tip', clamp(dist(this.from, f.mark) / 15, 0.48, 1.21));
    s.note('Clean catch brings your ghost back.', 'Atrápalo de aire para revivir al fantasma.', 1.45);
  }
  inbound(p) {
    const { f, q } = this;
    const helper = q.crew[f.tipper];
    if (helper?.ghost && !helper.left) this.s.revive(helper, 1);
    f.catcher = p.id;
    f.hands = false;
    f.mark = { ...this.s.hoop(p.team) };
    this.s.give(p);
    this.stage('break', 9.4);
    this.s.note('Score on the break to bring them all back!', '¡Anota al contraataque para que vuelvan todos!', 1.8);
  }
  step(dt) {
    const { s, q, f } = this;
    const u = advance(f, q);
    if (this.standalone) this.b.fraction = u;
    for (const npc of f.line) turn(npc, q.ball);
    switch (f.phase) {
      case 'line':
        place(q.ball, hand(f.shooter, 1.45 + 0.65 * u));
        if (u >= 1) {
          f.hands = true;
          this.stage('shoot', 0.98);
          this.from = hand(q.ball, 0);
        }
        break;
      case 'shoot':
        fly(q.ball, this.from, s.hoop(0), u, 1.78);
        if (u >= 1) {
          this.spark(q.ball, '#ffcb4d', 0);
          this.stage('bounce', 1.3);
        }
        break;
      case 'bounce':
        fly(q.ball, s.hoop(0), f.mark, u, 1.15);
        if (u >= 1) {
          this.spark(f.mark, '#75efce', 0.14);
          f.hands = false;
          this.stage('scramble', 1.35);
        }
        break;
      case 'scramble': {
        q.ball.y = 0.26 + 1.49 * Math.sin(u * Math.PI);
        for (const npc of f.line) walk(npc, f.mark, 6.35 * dt);
        const eligible = s.players().filter((p) => this.reach[p.id] > q.t && near(p, f.mark, 2));
        // Actual glove position decides a contested bounce. A ghost can tip
        // only if their own side still has a living catcher.
        const best = pick(
          eligible.filter((p) => alive(p) || this.live(p.team).length),
          f.mark,
        );
        if (best) {
          if (best.ghost) this.tip(best);
          else this.inbound(best);
        } else if (u >= 1 || f.line.some((d) => near(d, f.mark, 0.45))) this.over(null);
        break;
      }
      case 'tip': {
        const receiver = q.crew[f.catcher];
        fly(q.ball, this.from, f.mark, u, 1.4);
        if (u >= 1) {
          if (alive(receiver) && near(receiver, f.mark, 2.2)) this.inbound(receiver);
          else this.over(null);
        }
        break;
      }
      case 'break':
        if (u >= 1 && q.ball.kind !== 'shot') this.over(null);
        break;
      case 'result':
        if (u >= 1) return true;
        break;
    }
    return false;
  }
  bot(p, c) {
    const { f, q, s } = this;
    if (f.phase === 'break') {
      if (p.ghost) return rest(c);
      // Keep the break live even when the ordinary bot would stop to revive.
      if (q.ball.kind === 'loose') s.steer(c, q.ball, p);
      else if (s.owner()?.team !== p.team && q.ball.kind === 'hold') {
        s.steer(c, s.owner(), p, 0.95);
        c.shoot = near(p, s.owner(), 1.58);
      }
      return;
    }
    rest(c);
    if (f.phase === 'tip') {
      if (f.catcher === p.id) s.steer(c, f.mark, p, 0.62);
      return;
    }
    if (f.phase === 'result') return;
    const helpers = s.players().filter((v) => v.ghost && v.team === p.team);
    const tipper = pick(helpers, f.mark);
    if (alive(p) && tipper && near(tipper, f.mark, 4) && (!tipper.bot || (f.wave + q.round + p.team) % 2 === 1)) {
      s.steer(c, s.hoop(p.team), p, 3);
      return;
    }
    // One runner calls for the tip. Extra ghosts fan out instead of all
    // standing on the same pixel. Stagger the jump with a seeded read.
    if (p.ghost && tipper !== p && near(tipper, f.mark, 2.5)) {
      const hoop = s.hoop(p.team);
      s.steer(c, point(((p.id % 3) - 1) * 3.45, hoop.z * 0.52), p, 1.5);
      return;
    }
    s.steer(c, f.mark, p, p.ghost ? 0.49 : 0.91);
    if (this.standalone && q.zed && f.wave === 2 && s.players().some((v) => v.ghost && !v.bot)) {
      // Switch jobs in the middle round. A human ghost calls the tip.
      return;
    }
    const timing = (q.round * 11 + f.wave * 7 + p.profile * 5 + p.id * 3) % 13;
    c.hold = f.phase === 'scramble' && f.fraction > (p.ghost ? 0.21 : 0.32) + timing * 0.019;
  }
}

export function freeHint(q, p, es) {
  const f = q.boss.free,
    t = (en, sp) => (es ? sp : en);
  if (f.phase === 'result')
    return f.success ? t('The squad is back!', '¡Volvió el equipo!') : t('Rebound lost', 'Perdiste el rebote');
  if (f.phase === 'break')
    return p.ghost
      ? t('One basket brings you back', 'Una canasta y vuelves')
      : t('Score before time runs out', 'Anota antes de la bocina') +
          ' · ' +
          Math.ceil(f.duration * (1 - f.fraction));
  if (f.phase === 'tip')
    return p.id === f.catcher
      ? t('Run to the catch marker', 'Corre a la marca')
      : t('The tip is in the air!', '¡El pase va en el aire!');
  return p.ghost
    ? t('Hold Play at the bounce to tip it', 'Mantén Jugada en el rebote para dar un toque')
    : t('Hold Play at the bounce or run ahead', 'Mantén Jugada en el rebote o adelántate');
}
