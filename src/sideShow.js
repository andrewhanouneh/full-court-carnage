import { isBot, shortName } from './botKit.js';
import { dist, living } from './disasterSpace.js';

// A voluntary side bet with the director. The main mission and its clock
// stay live. Only observable game events count, and a bot can't cash it in.
export const stunts = [
  [
    'Punch Bowl',
    'Shoot twice inside the pink hoop',
    'Rapid fire',
    'Puñetazo',
    'Dispara dos veces dentro del aro rosa',
    'Fuego rápido',
  ],
  [
    'Spring Training',
    'Jump through the pink hoop',
    'Moon jump',
    'Resorte',
    'Salta por el aro rosa',
    'Salto lunar',
  ],
  [
    'Mustard Spin',
    'Run a circle on the pink track',
    'Shockwave',
    'Mostaza',
    'Completa una vuelta en la pista rosa',
    'Onda de choque',
  ],
  [
    'Baggage Claim',
    'Drive through three pink gates',
    'Pit crew',
    'Equipaje',
    'Conduce por las tres puertas rosas',
    'Reparación',
  ],
  [
    'Disco of the Dead',
    'Get a knockout inside the pink ring',
    'Dance freeze',
    'Disco zombi',
    'Derrota a un zombi desde el aro rosa',
    'Todos quietos',
  ],
  [
    'Toast To Go',
    'Grab the three slices in order',
    'Sugar rush',
    'Desayuno',
    'Atrapa las tres tostadas en orden',
    'Acelerón',
  ],
];
const names = (kind) => stunts[kind];
export function nextGate(d, b) {
  const i = d.steps?.[b.id] || 0;
  return d.route[Math.min(i, d.route.length - 1)];
}
export function dareText(d, es = false) {
  const i = es ? 3 : 0;
  const row = names(d.kind);
  return [row[i], row[i + 1], row[i + 2]];
}
export const stampCount = (city) => stunts.reduce((n, _, i) => n + (((city?.medals || 0) >> i) & 1), 0);
const served = (t) => ({ step: 0, angle: null, turn: 0, fire: t });
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const radius = (k) => [3, 2.7, 3.8, 3, 2.8, 2.5][k];
export class SideShow {
  constructor(picker) {
    this.picker = picker;
    this.cards = new Map();
    this.next = 0;
  }
  reset(o) {
    o.q.dare = null;
    this.cards.clear();
    this.next = o.t + (o.q.type === 'lab' ? 5 : 9);
  }
  roll(o, people, force) {
    const { q, t } = o;
    const unlocked = [0, 1, 2, 5];
    if (people.some((b) => b.ride)) unlocked.push(3);
    if (q.outbreak && q.mobs.some((m) => m.hp > 0 && !(m.friend > t))) unlocked.push(4);
    const goal = o.target(people[0]);
    const offer = this.picker.offer({
      size: q.size,
      map: q.map,
      time: t,
      people,
      goal,
      props: q.props.filter((p) => p.life && !p.base).map((p) => ({ x: p.x, z: p.z, r: p.mini ? 0.7 : 1.3 })),
      danger: [...q.hazards, ...q.pits],
      mobs: q.mobs,
      kind: force ?? null,
      unlocked,
    });
    if (!offer) {
      this.next = t + 4;
      return;
    }
    const { route, kind } = offer;
    this.cards.clear();
    for (const b of people) this.cards.set(b.id, served(b.fire || 0));
    q.dare = {
      kind,
      route,
      until: t + 17,
      n: 0,
      need: [2, 1, 100, 3, 1, 3][kind],
      leader: -1,
      serial: ++q.serial,
    };
    this.next = t + 34;
  }
  update(o) {
    const { q, t } = o;
    if (q.post && !q.post.result) {
      q.dare = null;
      this.next = t + 7;
      return;
    }
    const d = q.dare;
    if (!d && t < this.next) return;
    const people = living(q).filter((b) => !isBot(b) && !b.edit && !b.out);
    if (!d) {
      if (
        !people.length ||
        q.boss.hp > 0 ||
        q.deadline - t < 18 ||
        (q.type === 'party' && [7, 8, 10].includes(q.index))
      )
        return;
      this.roll(o, people);
      return;
    }
    if (t >= d.until) {
      q.dare = null;
      return;
    }
    if (d.won) return;
    const k = d.kind;
    if (k === 4 && !q.mobs.some((z) => z.hp > 0 && !(z.friend > t))) {
      q.dare = null;
      this.next = t + 7;
      return;
    }
    d.n = 0;
    d.leader = -1;
    for (const b of people) {
      const card = this.cards.get(b.id) ?? served(b.fire || 0);
      this.cards.set(b.id, card);
      const p = d.route.length > 1 ? d.route[card.step] : d.route[0];
      if (!p) continue;
      const range = dist(b, p),
        inside = range <= radius(k);
      const old = card.step;
      if (k === 0 && inside && b.fire > card.fire && o.inputs[b.id]?.fire) card.step++;
      if (k === 1 && inside && b.h >= 1.25 && b.v > 0) card.step++;
      if (k === 2) {
        if (!inside || range < 1.05) card.angle = null;
        else {
          const a = Math.atan2(b.z - p.z, b.x - p.x);
          if (card.angle != null) {
            const da = turn(a - card.angle);
            if (Math.abs(da) < 0.87) card.turn += da;
          }
          card.angle = a;
        }
        card.step = Math.min(100, Math.floor((Math.abs(card.turn) * 100) / 6.15));
      }
      if (((k === 3 && b.ride) || k === 5) && inside && b.h < 4) card.step++;
      if (k === 4 && inside && card.ko != null && b.ko > card.ko) card.step++;
      card.fire = b.fire || 0;
      card.ko = b.ko;
      if (card.step > old && k !== 2) o.burst(p, 1);
      if (card.step > d.n) {
        d.n = card.step;
        d.leader = b.id;
      }
      if (card.step >= d.need) {
        this.prize(o, b, d);
        break;
      }
    }
    // Separate route indices in races so a late player sees their own next gate.
    if (d.route.length > 1)
      d.steps = Object.fromEntries(people.map((b) => [b.id, this.cards.get(b.id)?.step || 0]));
  }
  prize(o, b, d) {
    const { q, t } = o,
      k = d.kind;
    d.won = true;
    d.leader = b.id;
    d.until = t + 2.9;
    q.city.medals = (q.city.medals || 0) | (1 << k);
    q.city.carnival = (q.city.carnival || 0) + 1;
    b.carnival = (b.carnival || 0) + 1;
    b.points += 32;
    b.coins += 6;
    const crew = living(q).filter((a) => !o.rival(b, a));
    for (const u of crew) {
      u.shield = Math.max(u.shield || 0, t + 1.8);
      if (k === 0) u.shards = Math.max(u.shards || 0, t + 6);
      if (k === 1) {
        u.v = 16;
        u.chute = true;
      }
      if (k === 3) {
        const r = u.rig;
        if (r?.health) r.health = r.health.map((hp, i) => (r.kit[i] ? 100 : hp));
        u.hp = Math.min(100, u.hp + 25);
      }
      if (k === 5) u.sugar = Math.max(u.sugar || 0, t + 10);
    }
    if (k === 2 || k === 4) {
      for (const m of q.mobs) {
        if (m.hp <= 0 || m.friend > t) continue;
        if (k === 4) m.stall = Math.max(m.stall || 0, t + 5);
        else if (dist(b, m) < 14) {
          m.v = 11;
          o.hit(m, b, 64);
        }
      }
      if (k === 2) {
        for (const u of living(q)) if (o.rival(b, u) && dist(u, b) < 11) u.v = 10;
        o.burst(b, 3);
      }
    }
    o.burst(b, 1);
    o.news(shortName(b) + ' won ' + names(k)[0] + ' • ' + names(k)[2] + '!');
  }
}
