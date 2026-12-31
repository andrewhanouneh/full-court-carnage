import { shortName, isBot } from './botKit.js'
import { fitting, prepareFit, fitIntent, fitScrap, socketFor } from './fieldFit.js';
import { mount, valid, drive, world, parts, free, wear, weld, tuning } from './scrap.js';
import {
  energized, mountLimit, cleanDesign,
  appendMount,
  branchPlan,
  branch,
  removeMount,
  linkRows,
  machinePlans,
  switches,
} from './rigLinks.js';
import {
  ground,
  clamp,
  team,
  nearest,
  dist,
  toward,
  front,
  body,
  impulse,
  carve,
  bounded,
  heading,
} from './disasterSpace.js';

export function acceptRig(o, b, kit) {
  const { q } = o;
  if (b.signed || !valid(kit)) return;
  const road = q.type === 'campaign' && q.index === 1 ? q.city.road[b.id] : null;
  let plan = road?.plan || kit;
  if (q.type === 'war' && q.chapter === 0)
    plan = {
      kit: [11, 9, 9],
      frame: [78, 98, 0],
      pose: [
        [0, 102, 76, 0],
        [-82, -56, 65, 0],
        [82, -56, 65, 0],
      ],
    };
  else if (q.type === 'war' && q.chapter >= 5 && q.chapter <= 10 && b.id === 0 && q.city.blueprint)
    plan = q.city.blueprint;
  else if ((q.type === 'carrier' || (q.type === 'war' && q.chapter === 7)) && !plan.pose)
    plan = machinePlans[4][1];
  bind(b, plan);
  if (road) b.rig.health = road.hp.slice();
  b.signed = true;
  b.ride = q.spawnMounted;
}
export function bind(b, plan) {
  const d = Array.isArray(plan) ? free(plan) : cleanDesign(plan);
  d.links ??= linkRows(d.kit.length);
  mount(b, d);
  b.rig.active = false;
  b.rig.rev = (b.revision || 0) + 1;
  b.revision = b.rig.rev;
}
export const chassis = (b) => (b.ride ? b : b.park);
const allowed = (q, b, u) => !q.race || b.id === u.id || (q.teamGame && b.id % 2 === u.id % 2);
export function board(o, b) {
  if (b.captured) return o.note('Break the marked magnet to recover your rig.');
  const { q } = o;
  if (b.seat != null) {
    b.seat = null;
    b.v = 7;
    b.x += 1.9;
    return;
  }
  if (b.ride) {
    b.rig.anchor = null;
    b.rig.roll = 0;
    b.park = { ...body(b.x, b.z), h: b.h };
    b.ride = false;
    b.x += 1.7;
    b.v = 4;
    return;
  }
  const members = team(q);
  const seats = members.filter(
    (u) =>
      u !== b &&
      allowed(q, b, u) &&
      !u.ghost &&
      u.ride &&
      u.rig?.kit.includes(25) &&
      members.filter((a) => a.seat === u.id).length < u.rig.kit.filter((k) => k === 25).length,
  );
  const u = nearest(b, seats, 5);
  if (u) {
    const used = team(q)
      .filter((v) => v.seat === u.id)
      .map((v) => v.seatMount);
    b.seatMount = u.rig.kit.findIndex((k, j) => k === 25 && !used.includes(j));
    b.seat = u.id;
    return o.note('Crew gunner • H fire • E rig • R exit');
  }
  if (!b.park || dist(b, b.park) < 5) {
    b.ride = true;
    b.park = null;
    return;
  }
  if (b.coins >= 3) {
    b.coins -= 3;
    b.park = null;
    b.ride = true;
    o.note('Valet • $3 • We kept the dents.');
  } else {
    o.note('Find your cart or earn $3 for the valet');
    b.locate = o.t + 8;
  }
}
export function crewStation(o, b, a, k, dt) {
  const u = o.q.crew[b.seat];
  if (!u?.ride || u.left || u.ghost || !u.rig?.kit.includes(25)) {
    b.seat = null;
    b.v = 8;
    return true;
  }
  if (k & 32) {
    board(o, b);
    return true;
  }
  const r = u.rig;
  if (r.kit[b.seatMount] !== 25) {
    const used = team(o.q)
      .filter((v) => v !== b && v.seat === u.id)
      .map((v) => v.seatMount);
    b.seatMount = r.kit.findIndex((k, j) => k === 25 && !used.includes(j));
    if (b.seatMount === -1) {
      b.seat = null;
      b.v = 8;
      return true;
    }
  }
  const p = world(u, b.seatMount);
  b.x = p.x;
  b.z = p.z;
  b.h = p.h + 0.81;
  if (k & 2) b.tool = (b.tool + 1) % 18;
  if (k & 4) b.station = (b.station + 1) % 5;
  if (k & 16 || k & 1) {
    if (!b.station) u.rig.active = !u.rig.active;
    if (b.station === 1) launch(o, u);
    if (b.station === 2) service(o, b, u);
    if (b.station === 3 && !(r.stompAt + 0.75 > o.t)) {
      r.stompAt = o.t;
      const side = Math.sign(p.x - u.x) || 1;
      u.vx += side * 7;
      u.v = 10;
      r.stepAt = o.t + 0.54;
      for (const z of o.q.mobs)
        if (dist(z, p) < 5.4) {
          impulse(z, p, 16);
          o.hit(z, b, 32);
        }
      o.burst(p, 1);
    }
    if (b.station === 4) {
      for (const a of o.q.mobs
        .filter((z) => dist(z, p) < 14 && Math.cos(heading(p, z) - b.face) > 0.33)
        .slice(0, 4)) {
        a.stall = o.t + 1.5;
        o.hit(a, b, 18);
        o.ray(p, a, 1);
      }
      r.boost = o.t + 1.24;
    }
  }
  if (k & 8 && u.rig.ready < o.t) {
    u.rig.boost = o.t + 1;
    u.rig.ready = o.t + 3;
    u.v = 8;
  }
  if (Math.hypot(a.x || 0, a.y || 0) > 0.3) b.face = Math.atan2(a.x, -a.y);
  if (a.fire) o.shoot(b, true);
  return true;
}
export function launch(o, b) {
  const r = b.rig;
  if (!r?.pose) return;
  const i = r.kit.indexOf(24);
  if (i < 0) return o.note('Install a launch cradle and attach weapons to it.');
  const plan = branchPlan(r, i);
  if (o.q.pods.length >= 12) return o.note('Airspace full');
  const v = world(b, i);
  o.q.pods.push({
    ...body(v.x, v.z),
    id: ++o.q.serial,
    owner: b.id,
    plan,
    life: 65,
    fire: 0,
    until: o.t + 32,
    h: 3,
  });
  for (const j of branch(r, i)) {
    r.health[j] = 0;
    r.kit[j] = 0;
  }
  o.news(shortName(b) + ' deployed a ' + plan.kit.length + '-part escort');
}
export function escorts(o, dt) {
  const { t, q } = o;
  for (const p of q.pods) {
    const b = q.crew[p.owner];
    if (!b) {
      p.life = 0;
      continue;
    }
    const target = nearest(p, o.targets(b), 21),
      gun = p.plan.kit.filter((k) => [6, 11, 13, 15, 27, 36].includes(k)).length;
    const aim = target || front(b, t * 1.7 + p.id, 5);
    toward(p, aim, dt * (p.plan.kit.includes(1) ? 16 : 10));
    p.h = 2.3 + 0.75 * Math.sin(t * 3 + p.id);
    if (target && p.fire <= t) {
      o.hit(target, b, 12 + gun * 9);
      o.ray(p, target, 1);
      p.fire = t + 0.74;
      p.life -= dist(p, target) < 2 ? 5 : 1;
    }
  }
  q.pods = q.pods.filter((p) => p.life > 0 && p.until > t);
}
export function service(o, b, u = b) {
  const r = u.rig;
  if (!r) return;
  if (r.cargo && b === u) {
    if (!isBot(b)) return pit(o, b, true);
    // A bot must not open the driver's editor or sacrifice a working
    // engine. Its mechanic can fill an empty or badly damaged socket.
    const next = socketFor(r, r.cargo);
    if(!r.kit[next] || r.health[next] <= 40){
      r.slot = next;
      weld(o,b);
      r.rev = ++u.revision;
      return;
    }
  }
  const i = r.health.findIndex((h, j) => r.kit[j] && h < 100);
  if (i < 0) {
    b.hp = Math.min(100, b.hp + 10);
    return o.note('Driver patched up');
  }
  if (b.coins < 5 && o.q.city.law !== 4) return o.note('Repairs cost $5');
  if (o.q.city.law !== 4) b.coins -= 5;
  r.health[i] = 100;
  o.note('Repaired ' + parts[r.kit[i]][0]);
}
export const editing = [
  'Slide • X / Z',
  'Angle / lift',
  'Support / trigger',
  'Change part',
  'Add part',
  'Remove branch',
];
export function pit(o, b, salvage = false) {
  const { q } = o;
  const candidates = team(q).filter(
    (u) => u.signed && u.rig && allowed(q, b, u) && chassis(u) && dist(b, chassis(u)) < 6,
  );
  // Prefer a shared machine when on foot next to the driver.
  const u = b.ride
    ? b
    : salvage ? candidates.find(v => v === b)
    : nearest(
        b,
        candidates.filter((u) => u !== b).map((u) => ({ ...chassis(u), owner: u })),
      )?.owner || candidates.find((u) => u.id === b.id);
  if (!u?.rig || !u.signed) return o.note('Move closer to a friendly machine.');
  b.edit = { id: u.id, slot: 0, page: 0, next: 0, part: 15 };
  if (salvage) prepareFit(b.edit, u.rig, b.rig.cargo);
  b.shield = o.t + 3;
}
export function editRig(o, b, a, k) {
  const { q, t } = o,
    e = b.edit,
    u = q.crew[e.id],
    r = u?.rig;
  if (!r || u.left || !chassis(u) || dist(b, chassis(u)) > 8 || k & 1 || b.ghost) {
    if (r) q.city.trophyRig = cleanDesign(r);
    b.edit = null;
    return;
  }
  if (k & 4) {
    if(e.page===editing.length-1 && b.rig.cargo) prepareFit(e,r,b.rig.cargo);
    else e.page=e.page>=editing.length-1 ? 0 : e.page+1;
    e.next=t+0.13;
  }
  const dx = Math.round(a.x || 0),
    dy = Math.round(a.y || 0);
  if(e.page===fitting){
    const delta = k & 2 ? 1 : t >= e.next ? (dx || dy*Math.min(6,Math.max(1,r.kit.length-1))) : 0;
    if(delta) e.next=t+0.19;
    const confirmed = (k & 16) && !(k & 4) && !!a.fit && a.fit===fitIntent(q,b);
    return fitScrap(o,b,u,delta,confirmed);
  }
  if (k & 2) e.slot = (e.slot + 1) % r.kit.length;
  e.slot = Math.min(e.slot, r.kit.length - 1);
  const i = e.slot;
  if (!(k & 16) && (!(dx || dy) || t < e.next)) return;
  e.next = t + (e.page < 2 ? 0.07 : 0.21);
  const health = r.health.slice();
  const d = cleanDesign(r),
    p = d.pose[i],
    link = d.links[i],
    apply = k & 16;
  if (e.page === 0) {
    p[0] = clamp(p[0] + dx * 10, -360, 360);
    p[1] = clamp(p[1] + dy * 10, -360, 360);
  }
  if (e.page === 1) {
    p[3] = clamp(p[3] + dx * 10, -180, 180);
    p[2] = clamp(p[2] + dy * 10, 65, 360);
  }
  if (e.page === 2) {
    link[0] = clamp(link[0] + dx, -1, i - 1);
    link[1] = (link[1] + dy + switches.length) % switches.length;
  }
  if (e.page === 3 || e.page === 4) {
    e.part = 1 + ((e.part - 1 + dx + dy * 5 + parts.length * 2 - 2) % (parts.length - 1));
    if (!apply) return;
    if (q.type !== 'lab' && b.coins < 2) return o.note('You need $2 for parts');
    if (e.page === 3) d.kit[i] = e.part;
    else {
      if (d.kit.length >= mountLimit) return o.note('48 mounts • replace a part');
      let found = false;
      for (let z = 240; z >= -240 && !found; z -= 80)
        for (let x = -240; x <= 240; x += 80) {
          appendMount(d, e.part, [x, z, 100, 0]);
          if (valid(d)) {
            found = true;
            break;
          }
          removeMount(d, d.kit.length - 1);
        }
      if (!found) return o.note('No room on this layer');
    }
  }
  if (e.page === 5) {
    if (!apply) return;
    const cut = branch(d, i).reverse();
    if (cut.length === d.kit.length) return o.note('Leave one mount on the frame');
    for (const j of cut) {
      removeMount(d, j);
      health.splice(j, 1);
    }
  }
  if (!valid(d)) return o.note('Mounts need 58 cm clearance.');
  Object.assign(r, d, { health });
  u.edited = true;
  if (e.page === 3 || e.page === 4) {
    if (e.page === 4) e.slot = r.kit.length - 1;
    r.health[e.slot] = 100;
    if (q.type !== 'lab') b.coins -= 2;
  }
  e.slot = Math.min(e.slot, r.kit.length - 1);
  r.slot = Math.min(r.slot, r.kit.length - 1);
  r.rev = ++u.revision;
  q.builds++;
  b.builds++;
  q.city.trophyRig = cleanDesign(r);
}
const livingDrivers = (q) => team(q).filter((a) => a.ride && !a.ghost).length;
// A taut cable only cancels outward radial motion. Keep the tangential
// velocity on release so a driver can slingshot around a support.
function grapple(o, b, k, dt) {
  const { q, t } = o,
    r = b.rig;
  const powered = r.kit.some((v, i) => v === 19 && energized(r.mask,i));
  if (!powered) {
    r.anchor = null;
    r.roll = 0;
    return;
  }
  if (k & 8) {
    if (r.anchor) {
      r.anchor = null;
      b.v = Math.max(b.v, 9);
      b.vx *= 1.27;
      b.vz *= 1.27;
      r.roll = 0;
      b.rush = t + 1.6;
      return;
    }
    const a = nearest(
      b,
      q.props.filter((p) => p.life && p.h >= 2 && p.base && dist(p, b) > 2.9),
      16,
    );
    if (a) {
      r.anchor = { id: a.id, length: dist(a, b), until: t + 5.25 };
      b.v = Math.max(b.v, 11);
      o.note('Hooked! Steer around the tower. Jump to release.');
    }
  }
  const hook = r.anchor;
  if (!hook) return;
  const a = q.props.find((p) => p.id === hook.id && p.life && p.base);
  if (!a || t >= hook.until || dist(b, a) > 18) {
    r.anchor = null;
    r.roll = 0;
    return;
  }
  const d = dist(a, b) || 0.01,
    nx = (b.x - a.x) / d,
    nz = (b.z - a.z) / d;
  hook.length = Math.max(3.8, hook.length - dt * 1.29);
  const slack = Math.max(0, d - hook.length),
    v = b.vx * nx + b.vz * nz;
  if (slack > 0) {
    b.x -= nx * slack;
    b.z -= nz * slack;
    if (v > 0) {
      b.vx -= nx * v;
      b.vz -= nz * v;
    }
  }
  const force = dt * (8 + Math.min(18, slack * 44));
  b.vx -= nx * force;
  b.vz -= nz * force;
  r.roll = clamp((b.vx * nz - b.vz * nx) * 0.035, -0.53, 0.53);
  b.v += dt * clamp(24 + (a.h + 1 - b.h) * 10 - b.v * 3, -6, 43);
}
function buoyancy(o, b, k, dt) {
  const { q, t } = o,
    r = b.rig;
  const depth = q.tide > 0 ? q.tide - ground(q, b.x, b.z, t) : 0;
  const afloat = b.boat || r.kit.includes(26) || r.kit.includes(33);
  if (!afloat || depth <= 0) return;
  if (r.tanks && b.breath > 0 && !(b.surface > t)) {
    b.under = t + 0.36;
    b.v = Math.max(-7, b.v - dt * 11);
    if (b.breath < 1) b.surface = t + 6;
  } else if (b.h < depth + 0.45) {
    b.v += dt * clamp(24 + 18 * (depth - 0.27 - b.h) - 6 * b.v, 0, 64);
    if (k & 8) b.v = Math.max(b.v, 10);
  }
}
export function driver(o, b, a, k, dt, speed) {
  const q = o.q,
    r = b.rig;
  if (q.type === 'campaign' && q.index === 1) {
    q.fuel = Math.max(0, q.fuel - (dt * Math.hypot(b.vx, b.vz) * 0.05) / Math.max(1, livingDrivers(q)));
    if (!q.fuel) speed *= 0.4;
  }
  if (b.rush > o.t) speed *= 1.4;
  if (b.remote > o.t) {
    const p = q.crew[b.pilot];
    if (p) a = o.inputs[p.id] || {};
  }
  if (b.stall > o.t) speed *= 0.18;
  if (r.jetLost > o.t) r.boost = 0;
  drive(o, b, a, k & 8, dt, speed);
  if (r.dig) {
    b.under = o.t + 1;
    carve(o, b, 2.6, 2.8);
  }
  buoyancy(o, b, k, dt);
  grapple(o, b, k, dt);
  if (!r.anchor && r.kit.includes(19) && r.active && o.t > (b.towAt || 0)) {
    b.towAt = o.t + 0.37;
    const p = nearest(
      b,
      q.props.filter((p) => p.life && !p.locked && !p.base && p.site == null),
      12,
    );
    if (p) {
      o.ray(b, p, 2);
      toward(p, b, 2.8);
    }
  }
  if (o.t > r.ready && k & 8 && tuning(r.kit, r).jet <= 0) b.v = Math.max(b.v, 9);
  if (b.h > 2) b.air += dt;
  if (!b.h && b.fall > 14 && !r.kit.includes(18)) wear(o, b, r.slot, 13);
  b.fall = -b.v;
}
