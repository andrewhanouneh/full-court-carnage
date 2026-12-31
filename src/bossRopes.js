// Everybody Is the Boss. A big hit can crack one plate. The return
// swing is part of the round even when eight pilots pull the trigger together.
import { ringContact } from './ringContact.js';

const spacing = 1.46;
export const windUp = 1.42;
export function crackPlate(q, t, harm) {
  const boss = q.boss;
  if (q.ropes) return 0;
  if (boss.phase === 2) return Math.min(boss.hp, harm);
  const floor = Math.ceil((boss.max * (2 - boss.phase)) / 3);
  if (boss.hp - harm > floor) return harm;
  const { x, z } = boss;
  const reach = 1 + Math.hypot(q.size.x + Math.abs(x), q.size.z + Math.abs(z));
  const duration = Math.min(3.15, Math.max(2.15, reach / 18));
  const first = t + windUp;
  const count = ++boss.phase;
  q.ropes = {
    x,
    z,
    reach,
    duration,
    first,
    end: first + spacing * (count - 1) + duration,
    lanes: Array.from({ length: count }, (_, i) => ({ launch: first + i * spacing, touched: 0, skipped: 0 })),
  };
  boss.v = boss.vx = boss.vz = boss.h = 0;
  return boss.hp - floor;
}

export const radiusAt = (r, lane, t) => r.reach * Math.min(1, Math.max(0, (t - lane.launch) / r.duration));

// A seat can catch each wave once. Departure and substitution keep its bit.
export function nextRope(r, b, t) {
  if (!r || b.ghost) return;
  const lane = r.lanes.find((l) => !(l.touched & (1 << b.id)) && t <= l.launch + r.duration);
  if (!lane) return;
  const eta = lane.launch + (Math.hypot(b.x - r.x, b.z - r.z) * r.duration) / r.reach - t;
  return { lane, eta };
}

export function sweepSeat(o, b, x0, z0, h0, dt) {
  const { q, t } = o;
  const r = q.ropes;
  if (!r || b.ghost || !(dt > 0)) return;
  const bit = 1 << b.id;
  for (const lane of r.lanes) {
    if (lane.touched & bit || t < lane.launch || t - dt > lane.launch + r.duration) continue;
    // Clip motion to the live section of the frame, including a wave
    // launching under someone's feet or expiring between two physics steps.
    const lo = Math.max(t - dt, lane.launch);
    const hi = Math.min(t, lane.launch + r.duration);
    const at = (a, c, time) => c + (a - c) * ((t - time) / dt);
    const contact = ringContact(
      at(x0, b.x, lo) - r.x,
      at(z0, b.z, lo) - r.z,
      at(h0, b.h, lo),
      at(x0, b.x, hi) - r.x,
      at(z0, b.z, hi) - r.z,
      at(h0, b.h, hi),
      radiusAt(r, lane, lo),
      radiusAt(r, lane, hi),
    );
    if (!contact) continue;
    lane.touched |= bit;
    if (contact.h >= 0.6) {
      lane.skipped |= bit;
      b.hops = (b.hops || 0) + 1;
      b.points += 75;
      b.coins += 5;
      b.chain = 0;
      b.hp = Math.min(100, b.hp + 8);
      o.ray(b, q.boss, 1);
      if (o.m.z)
        for (const z of q.mobs.slice()) {
          if (z.hp > 0 && Math.hypot(b.x - z.x, b.z - z.z) <= 6) {
            o.hit(z, b, 85);
            o.ray(b, z, 3);
          }
        }
    } else {
      const yaw = Math.atan2(b.x - r.x, b.z - r.z);
      b.vx += Math.sin(yaw) * 25;
      b.vz += Math.cos(yaw) * 25;
      b.v = Math.max(b.v, 6);
      o.hurt(b, 16);
    }
  }
}

// Decide once per rope. A late read, an early jump or a bad landing can
// cost a bot the trick. It still has to jump with the normal input.
export function fightGiant(q, t, b, s, enemy) {
  if (s.giantRound !== q.round) {
    s.giantRound = q.round;
    s.fireAt = t + 1.08 + s.random() * 0.95;
    s.burst = 0;
  }
  const cue = nextRope(q.ropes, b, t);
  let jump = false;
  if (cue) {
    if (s.readRope !== cue.lane.launch) {
      s.readRope = cue.lane.launch;
      const delay = q.law === 0 ? 0.67 : q.law === 4 ? 0.29 : 0.41;
      s.lift =
        s.random() < [0.49, 0.73, 0.93][s.level] ? delay + (0.5 - s.random()) * (0.38 - s.level * 0.12) : -1;
    }
    if (!b.h && cue.eta <= s.lift && cue.eta > 0) {
      jump = true;
      s.lift = -1;
    }
  } else if (!b.h && q.limit === 1 && b.chain >= 8) jump = true;
  const aim = q.ropes ? enemy : q.boss;
  if (!aim || t < s.fireAt) return { jump, fire: false };
  if (s.burst < t) s.burst = t + 0.31 + s.level * 0.095 + s.random() * 0.23;
  if (s.burst - t < 0.14) {
    s.fireAt = s.burst + 0.42 - s.level * 0.11 + s.random() * 0.48;
    s.burst = 0;
  }
  return { jump, fire: true };
}
