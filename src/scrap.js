// Packed clockwise from the front left. Physical sockets are also the damage locations.
export const sockets = [
  [-1, 1],
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, -1],
  [-1, 0],
];
export const parts = [
  ['Empty', 0, 'Less mass, more speed.'],
  ['Jet', 3, 'Space fires a short nitro burst. Rear mounts give double thrust.'],
  ['Plow', 3, 'Crush zombies and props. Front mounts hit harder.'],
  ['Shield', 4, 'Absorbs attacks until it breaks.'],
  ['Spring', 1, 'Jump higher and bounce on landing.'],
  ['Magnet', 2, 'Pull nearby salvage into your cart.'],
  ['Cannon', 3, 'Fires at the nearest target independently.'],
  ['Wing', 2, 'Glide on the way down. Pair opposite wings to fly farther.'],
  ['Medkit', 2, 'Repairs the driver near checkpoints.'],
  ['Tire', 1, 'Improves grip and cuts drift.'],
  ['Coil', 3, 'Landing shocks nearby enemies.'],
];
export const presets = [
  ['Ram raider', [2, 2, 2, 9, 1, 0, 1, 9]],
  ['Air mail', [0, 4, 0, 7, 1, 10, 1, 7]],
  ['Night nurse', [0, 6, 0, 3, 8, 5, 8, 3]],
  ['Bare chassis', Array(8).fill(0)],
];
export const key = 'why-cart-v1';
export const weight = (kit) => kit.reduce((sum, k) => sum + parts[k][1], 0);
export function valid(kit) {
  return (
    Array.isArray(kit) &&
    kit.length === 8 &&
    Array.from(kit).every((x) => Number.isInteger(x) && x >= 0 && x < parts.length) &&
    weight(kit) <= 20
  );
}
export function blueprint() {
  try {
    const k = JSON.parse(localStorage.getItem(key));
    if (valid(k)) return k;
  } catch {}
  return presets[0][1].slice();
}
export function tuning(kit) {
  let jet = 0,
    ram = 0,
    left = false,
    right = false;
  const count = Array(parts.length).fill(0);
  kit.forEach((k, i) => {
    count[k]++;
    const [x, z] = sockets[i];
    if (k === 1) jet += z < 0 ? 2 : 1;
    if (k === 2) ram += z > 0 ? 2 : 1;
    if (k === 7) {
      if (x < 0) left = true;
      if (x > 0) right = true;
    }
  });
  return {
    speed: 20 - weight(kit) * 0.35,
    grip: 6 + count[9] * 3,
    jet,
    ram,
    armor: count[3],
    lift: count[4],
    magnet: count[5],
    guns: count[6],
    wings: left && right ? 2 : count[7] ? 1 : 0,
    aid: count[8],
    coil: count[10],
  };
}
export function mount(b, kit) {
  b.rig = {
    kit: kit.slice(),
    health: kit.map((k) => (k ? 100 : 0)),
    slot: 0,
    cargo: 0,
    heading: Math.PI,
    boost: 0,
    ready: 0,
    gun: 0,
    spin: 0,
    land: 0,
    ram: 0,
    broken: 0,
  };
  b.ride = true;
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function wear(o, b, i, damage) {
  const r = b.rig;
  if (!r.kit[i]) return;
  r.health[i] = Math.max(0, r.health[i] - damage);
  if (!r.health[i]) {
    const k = r.kit[i];
    r.kit[i] = 0;
    r.broken++;
    const q = o.q;
    if (q.scrap.length < 30) q.scrap.push({ x: b.x, z: b.z, id: ++q.serial, k, at: o.t + 1 });
    o.note('P' + (b.id + 1) + ' lost a ' + parts[k][0] + '!');
  }
}
export function absorb(o, b, d) {
  const r = b.rig;
  let i = r.kit.indexOf(3);
  if (i >= 0) {
    wear(o, b, i, Math.ceil(d * 2));
    return Math.ceil(d * 0.25);
  }
  if (d >= 10) {
    i = r.kit.findIndex((k) => k !== 0);
    if (i >= 0) wear(o, b, i, d * 2);
  }
  return d;
}
export function weld(o, b) {
  const r = b.rig,
    i = r.slot;
  if (!r.cargo) {
    if (!r.kit[i]) return o.note('Ram a prop for scrap, then weld with L.');
    if (r.health[i] >= 100) return o.note('Socket healthy. Ram props for salvage.');
    if (b.coins < 5) return o.note('Repairs cost $5.');
    b.coins -= 5;
    r.health[i] = 100;
    return o.note('P' + (b.id + 1) + ' • ' + parts[r.kit[i]][0] + ' repaired');
  }
  const kit = r.kit.slice();
  kit[i] = r.cargo;
  if (!valid(kit)) return o.note('Too heavy. K selects a heavier part to swap.');
  r.cargo = r.kit[i];
  r.kit = kit;
  r.health[i] = 100;
  o.note('P' + (b.id + 1) + ' welded ' + parts[kit[i]][0] + ' to socket ' + (i + 1));
}
export function drive(o, b, a, k, dt, speed) {
  const { q, t } = o,
    r = b.rig,
    mod = tuning(r.kit);
  if (k & 4) r.slot = (r.slot + 1) % 8;
  if (k & 32) r.cargo = 0;
  if (k & 8 && b.h === 0) {
    b.v += Math.min(6, mod.lift * 2);
    if (t >= r.ready && mod.jet) {
      r.boost = t + 0.65;
      r.ready = t + 2.6;
    }
  }
  if (mod.wings && b.v < 0) b.v = Math.max(b.v, mod.wings === 2 ? -2 : -5);
  const thrust = r.boost > t ? 1 + Math.min(1.1, 0.16 * mod.jet) : 1;
  const max = ((speed * mod.speed) / 16) * thrust;
  const ease = Math.min(1, dt * mod.grip * (q.law === 1 ? 0.58 : 1) * (b.h ? 0.6 : 1));
  b.vx += (max * (a.x || 0) - b.vx) * ease;
  b.vz += (-max * (a.y || 0) - b.vz) * ease;
  const v = Math.hypot(b.vx, b.vz);
  if (v > 0.6) r.heading = Math.atan2(b.vx, b.vz);
  r.spin = (r.spin + dt * v * 2.4) % (Math.PI * 2);
  const air = b.h > 0;
  o.physics(b, dt);
  if (air && !b.h && r.land < t) {
    r.land = t + 0.6;
    if (mod.lift > 0) b.v = 4;
    if (mod.coil)
      for (const z of q.mobs)
        if (dist(z, b) < 4 + mod.coil) {
          o.hit(z, b, 38 * mod.coil);
          o.ray(b, z, 3);
        }
  }
  if (mod.guns && t >= r.gun) {
    const target = [q.boss, ...q.mobs]
      .filter((z) => z.hp > 0 && dist(z, b) < 16)
      .sort((x, y) => dist(x, b) - dist(y, b))[0];
    if (target) {
      o.hit(target, b, 18 + mod.guns * 5);
      o.ray(b, target, 1);
      r.gun = t + 0.86 / Math.min(3, mod.guns);
    }
  }
  if (v > 6 && b.h < 1.4 && t > r.ram) {
    const p = q.props.find((p) => p.life && dist(p, b) < 2.05);
    if (p) {
      const before = p.life;
      for (let i = 0; i < Math.min(before, 1 + mod.ram); i++) o.smash(p, b);
      if (!p.life && q.scrap.length < 30)
        q.scrap.push({ x: p.x, z: p.z, k: 1 + ((p.id + q.round) % 10), id: ++q.serial, at: t });
      b.vx *= 0.66;
      b.vz *= 0.66;
      r.ram = t + 0.21;
    }
    for (const z of q.mobs)
      if (z.hp > 0 && dist(z, b) < 2.2 && !(z.bump > t)) {
        o.hit(z, b, Math.round(v * 2 + mod.ram * 12));
        z.bump = t + 0.55;
        z.v = 9;
        z.vx = b.vx;
        z.vz = b.vz;
        const plow = r.kit.indexOf(2);
        if (plow >= 0) wear(o, b, plow, 15);
      }
    for (const u of Object.values(q.crew))
      if (u !== b && !u.ghost && dist(b, u) < 1.85 && !(u.bump > t)) {
        const closing = (b.vx - u.vx) * (u.x - b.x) + (b.vz - u.vz) * (u.z - b.z);
        if (closing > 6) {
          u.bump = t + 0.45;
          u.vx += b.vx * 0.86;
          u.vz += b.vz * 0.86;
          u.v = 5;
          b.vx *= 0.65;
          b.vz *= 0.65;
        }
      }
  }
  if (!r.cargo) {
    const i = q.scrap.findIndex((p) => p.at <= t && dist(p, b) < 2.8 + mod.magnet * 2);
    if (i >= 0) {
      r.cargo = q.scrap.splice(i, 1)[0].k;
      o.note('Found ' + parts[r.cargo][0] + ' • K socket, L weld away from gate');
    }
  }
  if (dist(q.race ? q.gates[b.gates] || q.pad : q.pad, b) < 3) b.hp = Math.min(100, b.hp + mod.aid * dt * 12);
}
