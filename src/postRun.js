import { isBot } from './botKit.js';
import { bounded, dist, impulse, living, nearest } from './disasterSpace.js';
import { routeCard, crossed } from './routeCard.js';

export const mailRadius = 2.75;
export function mailResult(p, es) {
  return (
    (es
      ? { won: 'Victoria postal', lost: 'Derrota postal', draw: 'Empate postal', left: 'Rival desconectado' }
      : { won: 'Mail champions', lost: 'Out-delivered', draw: 'Postal tie', left: 'Other room left' })[
      p.result
    ] || ''
  );
}
export function mailHint(p, b, t, es) {
  if (p.result) return mailResult(p, es);
  if (!p.live) return es ? 'Esperando a la otra sala…' : 'Waiting for the other room…';
  if (p.strike?.at > t)
    return (
      (es ? '¡Salta en el círculo rojo! ' : 'Jump inside red to parry! ') + Math.ceil(p.strike.at - t) + 's'
    );
  if (p.strike?.blocked && t < p.strike.at + 0.75)
    return es ? '¡Devuelto al remitente!' : 'Return to sender!';
  if (!p.gate) return es ? 'Próximo envío en camino' : 'Next delivery inbound';
  const task = p.step
    ? es
      ? 'Persona al buzón violeta'
      : 'Player to violet mailbox'
    : es
      ? 'Recoge el paquete turquesa'
      : 'Collect the teal parcel';
  return task + ' · ' + Math.round(dist(p.gate, b)) + ' m';
}
// All physical effects happen inside this simulation. An opponent can send
// one stamp at a time, never a position, avatar, save, message or force.
export class PostRun {
  constructor(link) {
    this.link = link;
    this.match = link?.contest;
    this.previous = new Map();
    this.round = -1;
    this.last = 0;
    this.prevTime = -1;
    this.missed = 0;
  }
  start(o) {
    const { q, t } = o,
      c = this.match;
    this.round = q.round;
    this.previous.clear();
    this.next = t + 1.2;
    this.refill = t + 18;
    this.prevTime = t;
    this.from = null;
    // Never take a delivery away because the crew reached a checkpoint.
    // The map changes, so replace its gate and re-telegraph any pending glove.
    const old = this.hud;
    if (old?.strike && !old.strike.hit) this.last = Math.max(0, this.last - 1);
    const p = (q.post = {
      ours: c.ours,
      theirs: c.theirs,
      mode: c.mode,
      bots: c.bots,
      people: c.people,
      live: false,
      step: old?.step || 0,
      gate: null,
      strike: null,
      result: old?.result || '',
      until: old?.until || 0,
      lead: old?.lead ?? -1,
      posted: old?.posted || 0,
      saved: old?.saved || 0,
    });
    if (!c.result) q.dare = null;
    this.hud = p;
  }
  tick(o) {
    const c = this.match;
    if (!c) return;
    const { q, t } = o;
    if (q.round !== this.round) this.start(o);
    const p = this.hud;
    if (p.result) return;
    this.link.tick(c);
    p.live = c.arrived && c.away;
    if (q.finished) this.link.done(c);
    p.ours = c.ours;
    p.theirs = c.theirs;
    if (c.result) {
      p.result = c.result;
      p.until = t + 5.5;
      p.gate = p.strike = null;
      if (c.result === 'won' && !this.prize) {
        this.prize = true;
        q.city.derbies = (q.city.derbies || 0) + 1;
        for (const b of living(q)) b.shield = Math.max(t + 3, b.shield || 0);
      }
      o.news(mailResult(p, false) + ' • ' + p.ours + ' : ' + p.theirs);
      return;
    }
    if (!p.live || q.intermission || q.finished) {
      p.gate = null;
      this.previous.clear();
      return;
    }
    const all = living(q).filter((b) => !b.edit && !b.out && !b.captured);
    const humans = all.filter((b) => !isBot(b));
    if (!humans.length) {
      this.previous.clear();
      return;
    }
    const dt = Math.max(0, t - this.prevTime);
    this.prevTime = t;
    const anchor = humans[(c.ours + c.theirs) % humans.length];
    this.incoming(o, p, all, anchor);
    if (p.gate && t > this.refill) {
      this.from = p.gate;
      p.gate = null;
      this.next = t;
    }
    if (!p.gate && !c.waiting && t >= this.next) {
      const origin = p.step && this.from ? this.from : anchor;
      // No free stamp for happening to stand at a newly chosen site.
      const avoid = all.map(({ x, z }) => ({ x, z, base: true, life: 1 }));
      const field = { ...q, props: [...q.props, ...avoid] };
      p.gate = routeCard(
        field,
        origin,
        this.from,
        q.seed + q.round * 71 + 2117 * c.ours + p.step * 47 + this.missed++,
      );
      this.next = t + 0.8;
      this.refill = t + 19;
      this.previous.clear();
      p.started = t;
    }
    if (!p.gate) return;
    // A bot can pick up the parcel. The final stamp belongs to a person.
    const candidates = p.step ? humans : all;
    let who = null;
    for (const b of candidates) {
      if (b.h <= 4 && crossed(dt <= 0.125 ? this.previous.get(b.id) || b : b, b, p.gate, mailRadius, dt)) {
        who = b;
        break;
      }
    }
    this.previous.clear();
    for (const b of candidates) this.previous.set(b.id, { x: b.x, z: b.z });
    if (!who) return;
    o.burst(p.gate, 3);
    this.from = p.gate;
    p.gate = null;
    p.lead = who.id;
    this.next = t + 0.45;
    if (!p.step) {
      p.step = 1;
      who.shield = Math.max(t + 1.6, who.shield || 0);
      o.note('Parcel collected! A player must reach the violet mailbox.');
    } else if (this.link.point()) {
      p.step = 0;
      p.posted++;
      who.posted = (who.posted || 0) + 1;
      this.next = t + 2.4;
      o.news('Special delivery! One spring-loaded glove.');
      p.ours = c.ours;
    }
  }
  incoming(o, p, all, b) {
    const { q, t } = o,
      c = this.match;
    let x = p.strike;
    if (x && t > x.at + 1) {
      p.strike = null;
      x = null;
    }
    if (!x && this.last < c.theirs) {
      this.last++;
      const a = bounded(q, b.x + (b.vx || 0) * 0.3, b.z + (b.vz || 0) * 0.3, 3);
      x = p.strike = { ...a, at: t + 3, hit: false, blocked: false };
      o.note('Incoming mail! Jump inside the red circle to parry.');
    }
    if (!x || x.hit) return;
    if (t >= x.at - 1) {
      const defender = all.find((u) => !isBot(u) && u.h > 0.62 && u.h < 5 && dist(x, u) < 4.4);
      if (defender) {
        x.hit = x.blocked = true;
        x.at = t;
        p.saved++;
        defender.shield = Math.max(t + 4, defender.shield || 0);
        o.burst(x, 3);
        o.news('Return to sender! Shield earned.');
        const z = nearest(
          x,
          q.mobs.filter((a) => a.hp > 0 && !(a.friend > t)),
          16,
        );
        if (z) o.hit(z, defender, 55);
        return;
      }
    }
    if (t < x.at) return;
    x.hit = true;
    o.burst(x, 1);
    for (const u of [...all, ...q.mobs]) {
      if (dist(x, u) > 5.25 || u.h > 5 || u.shield > t || u.deck) continue;
      impulse(u, x, 13);
      u.v = Math.max(u.v || 0, 10);
    }
    if (q.outbreak && q.mobs.length < 32) o.spawn(1, x);
  }
  dispose() {
    if (this.match && this.link.contest === this.match) this.link.close();
  }
}
