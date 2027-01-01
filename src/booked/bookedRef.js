import { stealTime } from './heartmath.js';
import {
  BossPlay,
  advance,
  alive,
  clamp,
  custom,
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

function lane(a, b, w, l) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    span = Math.hypot(dx, dz);
  const x = span > 0.01 ? dx / span : 0,
    z = span > 0.01 ? dz / span : 1;
  const tx = x ? ((x > 0 ? w : -w) - a.x) / x : Infinity;
  const tz = z ? ((z > 0 ? l : -l) - a.z) / z : Infinity;
  const speed = Math.min(tx, tz);
  return point(a.x + speed * x, a.z + speed * z);
}

export class Official extends BossPlay {
  constructor(sim) {
    super(sim);
    this.q.time = 110;
    this.b.ref = { x: 0, y: 0, z: -4, face: 0, phase: 'patrol', fraction: 0, fouls: 0, tx: 0, tz: 0 };
    this.ready(0);
  }
  ready(team) {
    const { b, s } = this;
    const r = b.ref;
    this.set('patrol', 10);
    b.team = team;
    b.mark = point(r.x, r.z);
    b.missed = false;
    this.plant = {};
    this.clipped = new Set();
    r.phase = 'patrol';
    r.fraction = 0;
    r.y = 0;
    for (const p of s.players()) p.braced = 0;
    s.serve(team);
  }
  resume() {
    this.ready(this.b.team);
  }
  action(p, c) {
    const { b, q, s } = this;
    const r = b.ref;
    if (!alive(p)) return false;
    if (b.phase === 'patrol') {
      if (q.ball.owner !== p.id || !c.act) return false;
      const a = hand(p);
      custom(q, a);
      this.bank = {
        a,
        floor: point(mix(p.x, r.x, 0.54), mix(p.z, r.z, 0.54), 0.23),
        mouth: hand(r, 2.41),
        target: p.id,
      };
      b.team = p.team;
      this.set('bank', clamp(dist(p, r) / 15, 0.5, 1.07));
      s.note('Whistle swallowed! Stand your ground.', '¡Se tragó el balón! Planta los pies.', 1.65);
      return true;
    }
    if (b.phase === 'bank' || b.phase === 'windup' || b.phase === 'charge') {
      if (c.act) this.plant[p.id] = q.t + 0.48;
      const still = p.y < 0.1 && p.stun <= q.t && Math.hypot(c.x, c.z) < 0.22 && Math.hypot(p.vx, p.vz) < 1.35;
      if (still && (c.hold || this.plant[p.id] > q.t)) {
        p.braced = clamp((p.braced || 0) + (s.delta ?? 1 / 60) / 0.18);
      } else p.braced = 0;
      c.act = c.hold = c.trick = false;
      return false;
    }
    return true;
  }
  made(p) {
    if (this.b.phase === 'patrol') {
      this.s.note('Wrong basket. Play banks it into his whistle.', 'Prueba Jugada para darle al silbato.');
      this.s.serve(this.next(p.team));
    }
    return true;
  }
  miss() {
    return this.b.phase !== 'patrol';
  }
  call(p) {
    const { b, q, s } = this;
    const r = b.ref;
    r.fouls++;
    this.award(p.team, 1, p);
    this.spark(p, '#ffed67', 1.4);
    this.set('foul', r.fouls === 5 ? 1.7 : 1.22);
    r.phase = 'foul';
    r.fraction = 0;
    b.mark = null;
    s.note(
      r.fouls === 5 ? 'Five on the ref. He ejects himself!' : 'Charge! Foul ' + r.fouls + ' on the ref.',
      r.fouls === 5 ? '¡Cinco faltas! ¡Se expulsa él mismo!' : '¡Carga! Falta ' + r.fouls + ' del árbitro.',
      1.6,
    );
    custom(q, hand(r, 1.4));
    for (const u of s.players()) u.braced = 0;
  }
  charge(f, dt) {
    const { b, s, q } = this;
    const r = b.ref;
    const prev = point(r.x, r.z);
    fly(r, this.a, this.end, f);
    const hits = [];
    for (const p of this.live()) {
      if (this.clipped.has(p.id) || p.y > 1.18) continue;
      const pre = point(p.x - p.vx * dt, p.z - p.vz * dt);
      const hit = stealTime(prev, r, pre, point(p.x, p.z), 1.22);
      if (hit !== null) hits.push({ p, hit });
    }
    hits.sort((a, h) => a.hit - h.hit || a.p.id - h.p.id);
    for (const { p } of hits) {
      if (p.braced >= 1 && p.stun <= q.t) return this.call(p);
      this.clipped.add(p.id);
      p.vx = 9.4 * Math.sin(r.face);
      p.vz = 9.4 * Math.cos(r.face);
      p.vy = 6.2;
      p.stun = q.t + 0.55;
      if (q.zed) s.hurt(p);
      this.spark(p, '#fc6b43');
    }
    if (f >= 1) {
      b.missed = true;
      r.phase = 'foul';
      this.set('crash', 1.3);
      this.spark(r, '#ff986d');
      s.note('Feet moved. No foul.', 'Moviste los pies. No hay falta.', 1.2);
    }
  }
  step(dt) {
    const { b, q, s } = this;
    const r = b.ref;
    const f = advance(b, q);
    r.fraction = f;
    switch (b.phase) {
      case 'patrol': {
        const dir = b.team ? 1 : -1;
        walk(r, point(Math.sin(q.t * 0.87) * 4.9, dir * (3.2 + 1.4 * Math.cos(q.t))), dt * 5.25);
        turn(r, s.owner() || q.ball);
        place(b.mark, r);
        if (f >= 1 && (q.ball.kind === 'loose' || s.owner())) {
          const old = s.owner();
          this.ready(this.next(old?.team ?? b.team));
          if (old && q.zed) {
            const other = pick(
              this.live(0).filter((p) => p !== old),
              r,
            );
            if (other) s.give(other);
          }
          s.note('Ten seconds. New inbound.', 'Diez segundos. Nuevo saque.', 1.45);
        }
        break;
      }
      case 'bank':
        if (f < 0.5) fly(q.ball, this.bank.a, this.bank.floor, f * 2, 0.28);
        else fly(q.ball, this.bank.floor, this.bank.mouth, (f - 0.5) * 2, 0.31);
        if (f >= 1) {
          const caller = q.crew[this.bank.target];
          const target = alive(caller) ? caller : pick(this.live(), r);
          if (!target) break;
          this.a = point(r.x, r.z);
          this.end = lane(this.a, target, q.w - 0.55, q.l - 0.65);
          r.tx = this.end.x;
          r.tz = this.end.z;
          turn(r, this.end);
          b.mark = point(target.x, target.z);
          this.set('windup', 1.55 - r.fouls * 0.115);
          r.phase = 'windup';
          this.spark(r, '#fbea65', 2.55);
        }
        break;
      case 'windup':
        if (f >= 1) {
          this.set('charge', Math.max(0.23, dist(r, this.end) / (10 + 1.65 * r.fouls)));
          r.phase = 'charge';
        }
        break;
      case 'charge':
        this.charge(f, dt);
        break;
      case 'crash':
      case 'foul':
        if (f < 1) break;
        if (r.fouls === 5) {
          this.set('eject', 1.52);
          r.phase = 'eject';
          this.a = point(r.x, r.z);
          this.end = point(r.x > 0 ? q.w + 4.5 : -q.w - 4.5, r.z - 1.3);
          this.shattered = false;
        } else this.ready(this.next(b.team));
        break;
      case 'eject':
        fly(r, this.a, this.end, f, 3.2);
        if (!this.shattered && Math.abs(r.x) >= q.w) {
          this.shattered = true;
          b.wall = { ...r, at: q.t };
          this.spark(r, '#ff6434', 0);
          this.spark(r, '#fff8d9', 1.3);
        }
        if (f >= 1) this.finish();
        break;
    }
    if (['charge', 'crash', 'foul', 'eject'].includes(b.phase)) place(q.ball, hand(r, 2.35));
  }
  finish() {
    this.s.finish(this.winner(), 'The referee has left the building.', 'El árbitro salió del edificio.');
  }
  expire() {
    if (this.b.ref.fouls < 5) {
      this.s.finish(this.q.zed ? 1 : this.winner(), 'The whistle wins.', 'Gana el silbato.');
    }
    return true;
  }
  bot(p, c) {
    const { b, q, s } = this;
    if (b.phase === 'patrol' && q.ball.owner !== p.id) return;
    rest(c);
    if (b.phase === 'patrol') {
      const caller = this.live(p.team).find((v) => v !== p && !v.bot && v.called > q.t);
      if (caller) {
        s.steer(c, caller, p, 30);
        c.pass = q.t > (p.ballAt ?? b.start) + 0.44;
      } else c.act = b.fraction > 0.15 + (p.profile % 3) * 0.022;
    } else if (b.phase === 'windup' || b.phase === 'charge') {
      const caller = q.crew[this.bank.target];
      if (!caller) return;
      const inWay = point(mix(this.a.x, b.mark.x, 0.68), mix(this.a.z, b.mark.z, 0.68));
      const spot = caller.id === p.id ? b.mark : inWay;
      if (!near(p, spot, 0.66)) s.steer(c, spot, p);
      else if (p.team !== caller.team || caller.bot || b.fraction > 0.64) c.hold = true;
    }
  }
}

export function refHint(q, p, es) {
  const { phase, ref, missed } = q.boss;
  const t = (en, sp) => (es ? sp : en);
  if (phase === 'patrol')
    return q.ball.owner === p.id
      ? t('Play to bank it into the whistle', 'Jugada para darle al silbato')
      : t('Get between the ref and the passer', 'Ponte entre el árbitro y el pasador');
  if (phase === 'foul' || phase === 'crash')
    return missed
      ? t('Plant both feet next time', 'Planta bien los pies')
      : t('Fouls on the ref ', 'Faltas del árbitro ') + ref.fouls + '/5';
  if (phase === 'eject') return t('Out you go, sir!', '¡Fuera, señor!');
  if (p.braced >= 1) return t('Feet planted. Hold!', '¡Pies firmes! ¡Aguanta!');
  return t('Stop in the lane. Hold Play.', 'Párate en la línea. Mantén Jugada.');
}
