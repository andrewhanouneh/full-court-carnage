import { isBot, shortName } from './botKit.js';

// Each pad can commission exactly one passenger. A human can always throw
// but can never be selected as ammunition, including in a mixed lobby.
export const airtime = 1.55;
export function openLaunch(q, t) {
  const side = Math.min(7, 0.49 * Math.min(q.size.x, q.size.z));
  q.pad = {
    x: q.done === 1 || q.done === 2 ? side : -side,
    z: q.done < 2 ? -side : side,
  };
  q.rim = { ready: t + 2, flash: 0 };
  q.toss = null;
}

export function arc(pad, f) {
  return {
    x: pad.x * (1 - f * 2),
    z: pad.z * (1 - f * 2),
    h: 13 * f * (1 - f),
  };
}

export function beginToss(o, b) {
  const { q, t } = o;
  if (q.toss || t < q.rim.ready + (isBot(b) ? 2 : 0) || b.ghost || q.cleared) return;
  let passenger = -1;
  let reach = 3.25;
  for (const a of Object.values(q.crew)) {
    if (a === b || !isBot(a) || a.ghost || a.hide > t || a.stun > t) continue;
    const d = Math.hypot(a.x - q.pad.x, a.z - q.pad.z);
    if (d > reach) continue;
    passenger = a.id;
    reach = d;
  }
  q.toss = { start: t, pilot: b.id, passenger, bank: b.h > 0.45, crossed: false };
  const a = q.crew[passenger];
  if (a) a.shield = Math.max(a.shield, t + airtime + 0.6);
  o.note(shortName(b) + (q.toss.bank ? ' • Flying launch!' : ' • Special delivery!'));
}

export function fly(o) {
  const { q, t } = o;
  const flight = q.toss;
  if (!flight) return;
  const b = q.crew[flight.pilot];
  let a = q.crew[flight.passenger];
  if (!isBot(a) || a.ghost) {
    flight.passenger = -1;
    a = q.npc;
  }
  const f = t >= flight.start + airtime ? 1 : Math.max(0, (t - flight.start) / airtime);
  Object.assign(a, arc(q.pad, f), {
    vx: f < 1 ? (-2 * q.pad.x) / airtime : 0,
    vz: f < 1 ? (-2 * q.pad.z) / airtime : 0,
    v: f < 1 ? (13 * (1 - 2 * f)) / airtime : 0,
  });
  // Test the swept crossing, so even a slow host can't skip the hoop.
  if (!flight.crossed && t >= flight.start + airtime / 2) {
    flight.crossed = true;
    q.rim.flash = t + 0.5;
  }
  if (f < 1) return;
  q.toss = null;
  if (!b || b.ghost || q.cleared || t > q.deadline) {
    q.rim.ready = t + 0.8;
    return;
  }
  if (flight.bank) b.points += 25;
  for (const z of q.mobs.slice()) {
    if (Math.hypot(z.x - a.x, z.z - a.z) > (flight.bank ? 7 : 4)) continue;
    z.snare = t + 1.5;
    o.hit(z, b, flight.bank ? 70 : 35);
    o.ray(a, z, 2);
  }
  o.score(b);
}
