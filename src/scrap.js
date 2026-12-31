import { offcut, shiftLoad } from './rigPhysics.js'
import { shortName } from './botKit.js'
import { energized, mountLimit, modules, machinePlans, goodLinks, powerMask, articulate, branch, cleanDesign } from './rigLinks.js';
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
  ['Pizza saw', 4, 'Spins through zombies and shreds rival bodywork on contact.'],
  ['Defib', 5, 'Revives a nearby ghost teammate. In races, heals the driver.'],
  ['Confetti mortar', 4, 'Bursts over a crowd in the direction you aim it.'],
];
export const presets = [
  ['Ram raider', [2, 2, 2, 9, 1, 0, 1, 9]],
  ['Air mail', [0, 4, 0, 7, 1, 10, 1, 7]],
  ['Night nurse', [0, 6, 0, 3, 8, 5, 8, 3]],
  ['Bare chassis', Array(8).fill(0)],
  [
    'Pizza funeral',
    {
      kit: [11, 11, 2, 1, 1, 9, 9, 13, 13],
      frame: [165, 105, 2],
      pose: [
        [-190, 140, 100, 0],
        [190, 140, 100, 0],
        [0, 145, 90, 0],
        [-95, -110, 110, 0],
        [95, -110, 110, 0],
        [-165, 0, 70, 0],
        [165, 0, 70, 0],
        [-96, 50, 153, -21],
        [96, 50, 153, 21],
      ],
    },
  ],
  [
    'Flying ambulance',
    {
      kit: [12, 7, 7, 1, 1, 8, 8, 4, 10, 3],
      frame: [110, 210, 5],
      pose: [
        [0, -180, 174, 0],
        [-154, 0, 130, 0],
        [154, 0, 130, 0],
        [-75, -207, 100, 0],
        [75, -207, 100, 0],
        [-85, 77, 90, 0],
        [85, 77, 90, 0],
        [0, 135, 90, 0],
        [0, -110, 90, 0],
        [0, 210, 95, 0],
      ],
    },
  ],
  [
    'Confetti cathedral',
    {
      kit: [13, 13, 13, 13, 13, 1, 1, 9, 9, 5],
      frame: [155, 145, 4],
      pose: [
        [-130, 120, 115, -60],
        [-65, 120, 180, -30],
        [0, 120, 245, 0],
        [65, 120, 180, 30],
        [130, 120, 115, 60],
        [-85, -150, 95, 0],
        [85, -150, 95, 0],
        [-165, 0, 80, 0],
        [165, 0, 80, 0],
        [0, -145, 175, 0],
      ],
    },
  ],
];
parts.push(...modules);
presets.push(...machinePlans);
export const key = 'why-cart-v1';
export const weight = (kit) => kit.reduce((sum, k) => sum + parts[k][1], 0);
export const paints = ['#43ebca', '#ff5377', '#ffc338', '#82a2ff', '#bd7aff', '#f5f7ff'];
// Positions in centimetres, then yaw in degrees. Keep transport compact and deterministic.
export function free(kit) {
  return {
    kit: kit.slice(),
    pose: kit.map((_, i) => [98 * sockets[i][0], 132 * sockets[i][1], 95, 0]),
    frame: [120, 145, 0],
  };
}
const within = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
export function validDesign(d) {
  if (!d || !Array.isArray(d.kit) || !Array.isArray(d.pose) || !Array.isArray(d.frame)) return false;
  const { kit, pose, frame } = d;
  if (!goodLinks(d)) return false;
  if (
    !within(kit.length, 1, mountLimit) ||
    kit.length !== pose.length ||
    frame.length !== 3 ||
    !within(frame[0], 70, 210) ||
    !within(frame[1], 90, 265) ||
    !within(frame[2], 0, paints.length - 1)
  )
    return false;
  for (let i = 0; i < kit.length; i++) {
    const p = pose[i];
    if (
      !within(kit[i], 0, parts.length - 1) ||
      !Array.isArray(p) ||
      p.length !== 4 ||
      !within(p[0], -360, 360) ||
      !within(p[1], -360, 360) ||
      !within(p[2], 65, 360) ||
      !within(p[3], -180, 180)
    )
      return false;
    for (let j = 0; j < i; j++)
      if (Math.hypot(...p.slice(0, 3).map((n, a) => n - pose[j][a])) < 58) return false;
  }
  return true;
}
export function valid(kit) {
  if (!Array.isArray(kit)) return validDesign(kit);
  return (
    Array.isArray(kit) &&
    kit.length === 8 &&
    Array.from(kit).every((x) => Number.isInteger(x) && x >= 0 && x <= 10) &&
    weight(kit) <= 20
  );
}
export function blueprint() {
  try {
    const k = JSON.parse(localStorage.getItem(key));
    if (valid(k)) return cleanDesign(k);
  } catch {}
  return presets[0][1].slice();
}
export function tuning(kit, layout) {
  const custom = layout?.pose;
  let torque = 0,
    imbalance = 0,
    top = 0;
  let jet = 0,
    ram = 0,
    left = false,
    right = false;
  const count = Array(parts.length).fill(0);
  kit.forEach((k, i) => {
    count[k]++;
    const [x, z, h, angle] = custom ? custom[i] : sockets[i];
    if (custom) {
      const cos = Math.cos((angle * Math.PI) / 180),
        sin = Math.sin((angle * Math.PI) / 180);
      imbalance += parts[k][1] * x;
      top += parts[k][1] * Math.max(0, h - 100);
      if (k === 1) {
        jet += cos * (z < 0 ? 2 : 1);
        torque += (x * cos - z * sin) / 180;
      }
      if (k === 2) ram += 1 + Math.max(0, cos) * Math.min(1, Math.max(0, z / 120));
    } else {
      if (k === 1) jet += z < 0 ? 2 : 1;
      if (k === 2) ram += z > 0 ? 2 : 1;
    }
    if (k === 7) {
      if (x < 0) left = true;
      if (x > 0) right = true;
    }
  });
  return {
    speed: custom ? Math.max(8, 21 - weight(kit) * 0.22 - layout.frame[1] * 0.007) : 20 - weight(kit) * 0.35,
    drift: custom ? Math.min(0.46, Math.max(-0.46, imbalance / 16000)) : 0,
    torque: Math.max(-0.7, Math.min(0.7, torque * 0.12)),
    stability: custom ? Math.min(1.4, layout.frame[0] / 120) / (1 + top / 6000) : 1,
    grip: 6 + count[9] * 3 + count[18] * 2,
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
export function mount(b, design) {
  const kit = Array.isArray(design) ? design : design.kit;
  b.rig = {
    kit: kit.slice(),
    ...(design.pose
      ? {
          pose: design.pose.map((p) => p.slice()),
          frame: design.frame.slice(),
          ...(design.links ? { links: design.links.map((row) => row.slice()) } : {}),
          mask: 0,
          active: false,
          pulse: 0,
          saw: 0,
          mortar: 0,
        }
      : {}),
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
// Project a world contact into the cart's adjustable wheelbase.
function bodyContact(b, p, radius) {
  const { frame, heading } = b.rig;
  if (!frame) return dist(p, b) < radius;
  const dx = p.x - b.x,
    dz = p.z - b.z,
    c = Math.cos(heading),
    s = Math.sin(heading);
  return (
    Math.hypot(
      Math.max(0, Math.abs(dx * c - dz * s) - frame[0] / 100),
      Math.max(0, Math.abs(dx * s + dz * c) - frame[1] / 100),
    ) <
    radius - 1.25
  );
}
const qSpace=o=>o.q.scrap.length<30
export function wear(o, b, i, damage) {
  const r = b.rig;
  if (!r.kit[i]) return;
  r.health[i] = Math.max(0, r.health[i] - damage);
  if (!r.health[i]) {
    const k = r.kit[i];
    if (o.q.edition && [7, 14, 16, 22, 34].includes(k)) {
      r.spiral = o.t + 3.7;
      r.skew = Math.sign(r.pose?.[i]?.[0] || 1);
    }
    const loose = qSpace(o) ? offcut(o,b,i,k) : null
    r.kit[i] = 0;
    if (r.links) for (const child of branch(r, i).slice(1)) if (r.kit[child]) wear(o, b, child, 100);
    r.broken++;
    const q = o.q;
    if (q.scrap.length < 30) q.scrap.push(loose||{ x: b.x, z: b.z, id: ++q.serial, k, at: o.t + 1 });
    o.note(shortName(b) + ' lost a ' + parts[k][0] + '!');
  }
}
export function absorb(o, b, d) {
  const r = b.rig;
  let i = r.kit.indexOf(3);
  if (i < 0) i = r.kit.findIndex((k) => [29, 30, 33, 35, 37].includes(k));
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
    return o.note(shortName(b) + ' • ' + parts[r.kit[i]][0] + ' repaired');
  }
  const kit = r.kit.slice();
  kit[i] = r.cargo;
  if (!r.pose && r.cargo > 10) return o.note('Freeform part. R drops it.');
  if (!r.pose && !valid(kit)) return o.note('Too heavy. K selects a heavier part to swap.');
  r.cargo = r.kit[i];
  r.kit = kit;
  r.health[i] = 100;
  o.note(shortName(b) + ' welded ' + parts[kit[i]][0] + ' to socket ' + (i + 1));
}
export function drive(o, b, a, k, dt, speed) {
  const { q, t } = o,
    r = b.rig,
    mod = tuning(r.kit, r);
  if (r.pose) {
    if (k & 8 && !q.edition) r.active = !r.active;
    r.mask = powerMask(
      r,
      t,
      b.h > 0,
      Math.hypot(b.vx, b.vz),
      q.mobs.some((z) => dist(b, z) < 10),
    );
    if (r.links || r.kit.some((k) => k >= 14)) jointFrames.set(r, articulate(r, t));
    if (r.kit.some((k) => k >= 14)) machinery(o, b, dt);
  }
  if (k & 4) r.slot = (r.slot + 1) % r.kit.length;
  if (k & 32) r.cargo = 0;
  if (k & 8 && b.h === 0) {
    b.v += Math.min(6, mod.lift * 2);
    if (t >= r.ready && mod.jet) {
      r.boost = t + 0.65;
      r.ready = t + 2.6;
    }
  }
  if (mod.wings && b.v < 0) b.v = Math.max(b.v, mod.wings === 2 ? -2 : -5);
  const thrust = r.boost > t ? 1 + Math.max(-0.8, Math.min(1.1, 0.16 * mod.jet)) : 1;
  const max = ((speed * mod.speed) / 16) * thrust;
  const grip=shiftLoad(o,b,dt,jointFrames.get(r))
  const ease = Math.min(1, dt * grip * mod.grip * mod.stability * (q.law === 1 ? 0.58 : 1) * (b.h ? 0.6 : 1));
  b.vx += (max * (a.x || 0) - b.vx) * ease;
  b.vz += (-max * (a.y || 0) - b.vz) * ease;
  if (r.pose) {
    const turn = dt * (mod.drift + (r.boost > t ? mod.torque : 0)),
      c = Math.cos(turn),
      s = Math.sin(turn);
    [b.vx, b.vz] = [b.vx * c + b.vz * s, b.vz * c - b.vx * s];
  }
  const v = Math.hypot(b.vx, b.vz);
  if (v > 0.6) r.heading = Math.atan2(b.vx, b.vz)+(r.yawKick||0);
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
  if (r.pose) attachments(o, b, v);
  if (mod.guns && t >= r.gun) {
    const target = [q.boss, ...q.mobs]
      .filter((z) => z.hp > 0 && dist(z, b) < 16)
      .sort((x, y) => dist(x, b) - dist(y, b))[0];
    if (target) {
      o.hit(target, b, 18 + mod.guns * 5);
      o.ray(r.pose ? world(b, r.kit.indexOf(6)) : b, target, 1);
      r.gun = t + 0.86 / Math.min(3, mod.guns);
    }
  }
  if (v > 6 && b.h < 1.4 && t > r.ram) {
    const tips = r.pose ? r.kit.flatMap((k, i) => (k === 2 ? [world(b, i)] : [])) : [];
    const contact = (p, radius) =>
      bodyContact(b, p, radius) || tips.some((a) => a.h < 2.6 && dist(a, p) < 1.35);
    const p = q.props.find((p) => p.life && contact(p, 2.05));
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
      if (z.hp > 0 && contact(z, 2.2) && !(z.bump > t)) {
        o.hit(z, b, Math.round(v * 2 + mod.ram * 12));
        z.bump = t + 0.55;
        z.v = 9;
        z.vx = b.vx;
        z.vz = b.vz;
        const plow = tips.find((a) => dist(a, z) < 1.35)?.i ?? r.kit.indexOf(2);
        if (plow >= 0) wear(o, b, plow, 15);
      }
    if(!q.edition)for (const u of Object.values(q.crew))
      if (
        u !== b &&
        !u.ghost &&
        u.rig &&
        Math.abs(b.h - u.h) < 1.5 &&
        (bodyContact(b, u, 1.85) || bodyContact(u, b, 1.85)) &&
        !(u.bump > t)
      ) {
        const closing = (b.vx - u.vx) * (u.x - b.x) + (b.vz - u.vz) * (u.z - b.z);
        if (closing > 6) {
          u.bump = t + 0.45;
          const impulse = Math.max(0.4, Math.min(1.6, (20 + weight(r.kit)) / (20 + weight(u.rig.kit))));
          if (q.race && (!q.edition || o.rival(b, u)) && u.rig.pose) impact(o, u, b, Math.round(v * impulse));
          u.vx += b.vx * 0.86 * impulse;
          u.vz += b.vz * 0.86 * impulse;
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
      // Edition drivers see a personal, device-specific fitting prompt.
      if(!q.edition) o.note('Found ' + parts[r.cargo][0] + ' • K socket, L weld away from gate');
    }
  }
  if (dist(q.race ? q.gates?.[b.gates] || q.pad : q.pad, b) < 3)
    b.hp = Math.min(100, b.hp + mod.aid * dt * 12);
}

const jointFrames = new WeakMap();
export function world(b, i) {
  const row = jointFrames.get(b.rig)?.[i];
  let [x,z,h,a]=row?[row.x,row.z,row.h,row.a]:b.rig.pose[i]
  const yaw=b.rig.heading
  if(b.rig.tilt){
    const [roll,pitch,c]=b.rig.tilt
    const u=Math.cos(roll),v=Math.sin(roll),w=Math.cos(pitch),j=Math.sin(pitch)
    const y=x*v+h*u
    x=x*u-h*v
    h=y*w-z*j-100*c
    z=y*j+z*w
  }
  return {
    x: b.x + (x * Math.cos(yaw) + z * Math.sin(yaw)) / 100,
    z: b.z + (z * Math.cos(yaw) - x * Math.sin(yaw)) / 100,
    h: b.h + h / 100,
    angle: yaw + (a * Math.PI) / 180,
    i,
  };
}
export function impact(o, b, at, d) {
  const r = b.rig;
  let closest = Infinity,
    index = -1;
  r.kit.forEach((k, i) => {
    if (!k) return;
    const p = world(b, i),
      gap = Math.hypot(dist(p, at), p.h - (at.h || 1));
    if (gap < closest) {
      closest = gap;
      index = i;
    }
  });
  if (index !== -1) wear(o, b, index, d);
}
function attachments(o, b, v) {
  const r = b.rig,
    { q, t } = o;
  let saw = false,
    mortar = false;
  r.kit.forEach((k, i) => {
    if (k < 11) return;
    const p = world(b, i);
    if (k === 11 && t >= r.saw) {
      let touched = false;
      for (const z of q.mobs)
        if (z.hp > 0 && dist(z, p) < 1.85 && Math.abs((z.h || 0) + 1 - p.h) < 1.65) {
          o.hit(z, b, 24 + Math.round(v));
          o.ray(p, z, 3);
          saw = touched = true;
        }
      if (q.race)
        for (const u of Object.values(q.crew)) {
          if (
            u === b ||
            (q.edition && (!u.ride || !o.rival(b, u))) ||
            u.ghost ||
            !u.rig ||
            dist(u, p) > 2 ||
            Math.abs(u.h + 1 - p.h) > 1.6 ||
            u.shield > t
          )
            continue;
          if (u.rig.pose) impact(o, u, p, 24);
          else absorb(o, u, 12);
          u.v = 5;
          o.ray(p, u, 3);
          saw = touched = true;
        }
      if (touched) wear(o, b, i, 2);
    }
    if (k === 12 && t >= r.pulse) {
      const down = !q.race && Object.values(q.crew).find((u) => u.ghost && dist(u, p) < 6);
      if (down) {
        o.revive(down);
        o.ray(p, down, 1);
        r.pulse = t + 15;
      } else if (b.hp < 65) {
        b.hp = Math.min(100, b.hp + 25);
        r.pulse = t + 9;
        o.ray(p, b, 1);
      }
    }
    if (k === 13 && t >= r.mortar) {
      const aim = { x: p.x + Math.sin(p.angle) * 7, z: p.z + Math.cos(p.angle) * 7 };
      for (const z of [q.boss, ...q.mobs])
        if (z?.hp > 0 && dist(aim, z) < 4.5) {
          o.ray(p, aim, 3);
          o.ray(aim, z, 1);
          o.hit(z, b, 35);
          mortar = true;
        }
    }
  });
  if (saw) r.saw = t + 0.48;
  if (mortar) r.mortar = t + 1.5;
}

// Powered tools operate on host positions. In a Derby Space also flips the rig switch.
export function machinery(o, b, dt) {
  const { q, t } = o,
    r = b.rig;
  if (!r?.pose) return;
  const mass = weight(r.kit),
    pulse = !(r.machineAt > t);
  if (pulse) r.machineAt = t + 0.42;
  let lift = 0,
    feet = 0,
    sail = 0,
    tank = 0,
    drill = 0;
  const crowd = q.mobs.filter((z) => z.hp > 0);
  const moving = q.props.filter((p) => p.life && !p.locked);
  const targets = [...crowd, ...moving];
  const enemy = q.race
    ? Object.values(q.crew).filter(
        (u) =>
          u !== b &&
          u.rig &&
          !u.ghost &&
          !u.left &&
          u.shield <= t &&
          (!q.edition || (u.ride && o.rival(b, u))),
      )
    : [];
  for (let i = 0; i < r.kit.length; i++) {
    if (!energized(r.mask,i)) continue;
    const k = r.kit[i];
    if (k === 16) lift += 38;
    if (k === 22) lift += 14;
    if (k === 34) sail++;
    if (k === 28) feet++;
    if (k === 26) tank++;
    if (k === 27) drill++;
    if (![15, 19, 20, 21, 27, 28, 31, 32, 36].includes(k)) continue;
    const at = world(b, i);
    const dx = Math.sin(at.angle),
      dz = Math.cos(at.angle);
    if (k === 19 && r.anchor) continue;
    if (k === 19 || k === 21) {
      const pool = k === 19 ? targets.filter((a) => !a.base) : [...q.scrap, ...enemy];
      const item = pool
        .filter((a) => dist(a, at) < (k === 19 ? 13 : 8))
        .sort((a, b) => dist(a, at) - dist(b, at))[0];
      if (!item) continue;
      const d = dist(item, at) || 1;
      const pull = Math.min(1, (dt * 9) / d);
      if (!item.rig) {
        item.x += (at.x - item.x) * pull;
        item.z += (at.z - item.z) * pull;
      } else if (d < 4 && pulse && !r.cargo && !(r.steal > t)) {
        const j = item.rig.kit.findIndex((v) => v && v !== 3);
        if (j >= 0) {
          const k = item.rig.kit[j];
          wear(o, item, j, 100);
          r.steal = t + 3;
          if (q.edition) {
            r.cargo = k;
            const loose = q.scrap.findLastIndex((p) => p.k === k && p.at > t && dist(p, item) < 0.1);
            if (loose >= 0) q.scrap.splice(loose, 1);
          }
        }
      }
      if (pulse) o.ray(at, item, 2);
      continue;
    }
    if (k === 20) {
      for (const a of targets)
        if (dist(a, at) < 1.7) {
          a.x += dt * 15 * dx;
          a.z += dt * 15 * dz;
        }
      continue;
    }
    if (!pulse) continue;
    const reach = k === 31 ? 6 : k === 28 ? 2.6 : k === 27 ? 2.5 : 1.9;
    for (const a of [...targets, ...enemy]) {
      const d = dist(a, at);
      if (d > reach || Math.abs((a.h || 0) + 1 - at.h) > 2.2) continue;
      if (k === 31 || k === 32) {
        const f = (k === 31 ? 11 : 24) / (d || 1);
        a.vx = (a.x - at.x) * f;
        a.vz = (a.z - at.z) * f;
        a.v = 8;
        if (a.life) {
          a.x += a.vx * 0.16;
          a.z += a.vz * 0.16;
        }
      }
      if (a.life !== undefined) o.smash(a, b);
      else if (a.rig) absorb(o, a, 14);
      else o.hit(a, b, k === 36 ? 45 : k === 27 ? 32 : 20);
      o.ray(at, a, 3);
    }
  }
  const hover = lift + Math.min(2, sail) * Math.min(13, Math.hypot(b.vx, b.vz));
  if (hover > 0 && b.h < 10) {
    const target = Math.min(8, (hover / (mass + 8)) * 7);
    b.v += dt * Math.max(0, Math.min(52, 24 + (target - b.h) * 9 - b.v * 5));
  }
  if (feet && !(r.stepAt > t) && !b.h) {
    r.stepAt = t + 0.52;
    b.v = Math.min(6, 2.4 + 0.65 * feet);
  }
  r.tanks = tank;
  r.dig = drill;
  if (r.kit.includes(18) && b.v < 0) b.v = Math.max(b.v, -6);
  if (sail) {
    b.vx += dt * Math.sin(r.heading) * sail * 5;
    b.vz += dt * Math.cos(r.heading) * sail * 5;
  }
}
