import * as T from 'three';
import { group, shape, bird, gold, mint, red, black, white, venues } from './tour.js';
import { layouts } from './footprint.js';
import { hazardModel } from './machines.js';

const V = T.Vector3,
  TAU = 2 * Math.PI;
export const names = [
  'JET WASH',
  'POWER FLUSH',
  'DENTURE TRAP',
  'RAPTOR BITE',
  'CHEESE PRESS',
  'TIRE LAUNCH',
  'KRAKEN GRAB',
  'MAGMA BURST',
  'KNUCKLE BURGER',
  'ORBITAL LIFT',
  'QUACK ATTACK',
  'ORGAN OF DOOM',
];
// Axis, centre X/Z, length, height. Split spans leave traversable lanes below.
export const routes = [
  [
    [1, 0, 0, 48, 5],
    [0, 0, -23, 12, 6],
  ],
  [
    [0, -15, 0, 22, 4],
    [0, 15, 0, 22, 4],
    [1, 0, 9, 29, 7],
  ],
  [
    [0, 18, -1, 13, 4],
    [1, 9, -6, 18, 6],
  ],
  [
    [1, 12, -10, 18, 5],
    [1, -14, 7, 21, 7],
    [0, -11, 15, 10, 4],
  ],
  [
    [1, 0, -18, 39, 6],
    [1, 0, 18, 39, 6],
    [0, 9, 0, 20, 4],
  ],
  [
    [0, -8, 0, 66, 5],
    [0, 7, 6, 46, 8],
  ],
  [
    [1, 0, 17, 50, 5],
    [0, 0, -10, 25, 7],
  ],
  [
    [0, -17, 0, 27, 5],
    [0, 17, 0, 27, 5],
    [1, 0, -7, 36, 8],
    [1, 0, 7, 36, 8],
  ],
  [
    [1, 0, 0, 54, 6],
    [0, 7, 0, 48, 4],
  ],
  [
    [1, 0, -12, 46, 7],
    [1, 0, 12, 46, 7],
    [0, 0, 0, 18, 10],
  ],
  [
    [0, 14, 5, 16, 4],
    [0, -13, -6, 12, 6],
    [1, 0, 1, 29, 8],
  ],
  [
    [1, 0, 0, 52, 8],
    [1, 0, 13, 42, 5],
    [1, 0, -13, 42, 5],
  ],
];
export const lanes = [0, -5, -2, 7, -15, 4, 12, -5, 1, 5, 6, 13];
const hit = new V(),
  ray = new T.Ray();
const inside = (b, p, r = 0) => Math.abs(p.x - b.x) < b.w / 2 + r && Math.abs(p.z - b.z) < b.l / 2 + r;
function ring(parent, color, r) {
  const o = shape(parent, color, 0, 0.06, 0, r * 2, r * 2, 0.18, 2);
  o.rotation.x = Math.PI / 2;
  return o;
}
export function buildBreakaway(m) {
  const i = m.map,
    g = m.g,
    terrain = g.arena.terrain,
    plan = terrain.plan;
  const world = group(m.stage),
    [, , accent, base] = venues[i];
  const blocks = [],
    springs = [],
    traps = [],
    pieces = [];
  const rootOf = (x, y, z) => group(world, x, y, z);
  function add(kind, x, z, y, w, h, l, hp) {
    const root = rootOf(x, y, z),
      id = blocks.length,
      bridge = kind === 'span';
    const color = bridge ? base : kind === 'tank' ? red : kind === 'glass' ? '#47c5ec' : '#ac5b36';
    const trim = bridge ? accent : kind === 'tank' ? gold : white;
    shape(root, color, 0, 0, 0, w, h, l);
    for (const s of [-1, 1]) {
      if (bridge) {
        const along = w > l;
        shape(
          root,
          trim,
          along ? 0 : s * (w / 2 - 0.1),
          h / 2,
          along ? s * (l / 2 - 0.1) : 0,
          along ? w : 0.18,
          0.09,
          along ? 0.18 : l,
        );
        shape(
          root,
          gold,
          along ? s * (w / 2 - 0.08) : 0,
          h / 2 + 0.01,
          along ? 0 : s * (l / 2 - 0.08),
          along ? 0.13 : w,
          0.08,
          along ? l : 0.13,
        );
      } else {
        shape(root, trim, 0, s * h * 0.37, 0, w + 0.035, 0.13, l + 0.035);
        shape(root, trim, 0, 0, s * (l / 2 + 0.02), w * 0.74, 0.11, 0.06).rotation.z = s * 0.52;
      }
    }
    if (kind === 'tank') {
      ring(root, white, 0.64).position.y = h / 2;
      shape(root, black, 0, h / 2 + 0.15, 0, 0.42, 0.32, 0.42);
    }
    const fault = group(root);
    for (const s of [-1, 1]) {
      if (kind === 'glass') {
        shape(root, white, s * (w / 2 + 0.01), 0, 0, 0.04, 0.09, 2.48).rotation.x = 0.6 * s;
        shape(fault, red, s * (w / 2 + 0.035), 0, 0, 0.055, 0.13, 2.2).rotation.x = -0.7 * s;
      }
      const mark = shape(
        fault,
        red,
        0,
        bridge ? h / 2 + 0.06 : 0,
        bridge ? 0 : s * (l / 2 + 0.08),
        bridge ? w * 0.78 : w * 0.85,
        0.12,
        0.12,
      );
      if (bridge) mark.rotation.y = 0.62 * s;
      else mark.rotation.z = -0.7 * s;
    }
    fault.visible = false;
    const box = new T.Box3().setFromCenterAndSize(root.position, new V(w, h, l));
    const obj = { id, kind, x, z, y, w, l, h, hp, root, box, fault, color };
    blocks.push(obj);
    return obj;
  }
  function launch(x, z, height) {
    const root = rootOf(x, 0, z);
    ring(root, mint, 1.22);
    ring(root, white, 0.84);
    for (let n = 0; n < 3; n++)
      for (const s of [-1, 1])
        shape(root, mint, s * 0.23, 0.32 + n * 0.32, 0, 0.63, 0.12, 0.14).rotation.z = -s * 0.54;
    springs.push({ root, x, z, height });
  }
  for (const [turn, x, z, length, height] of ([17,64].includes(m.apoc?.mode)?[]:routes[i])) {
    const count = Math.ceil(length / 5.5),
      len = length / count;
    for (let j = 0; j < count; j++) {
      const d = (j + 0.5) * len - length / 2,
        px = x + (turn ? d : 0),
        pz = z + (turn ? 0 : d);
      const deck = add('span', px, pz, height - 0.18, turn ? len : 3.8, 0.36, turn ? 3.8 : len, 110);
      if (j === 0 || j === count - 1) {
        launch(px, pz, height);
        for (const side of [-1, 1]) {
          const sx = px + (turn ? 0 : side * 1.77),
            sz = pz + (turn ? side * 1.77 : 0);
          shape(deck.root, base, sx - px, height / 2 - deck.y, sz - pz, 0.24, height - 0.34, 0.24);
          shape(deck.root, accent, sx - px, height * 0.47 - deck.y, sz - pz, 0.29, height * 0.66, 0.29);
        }
      }
    }
  }
  for (const s of [-1, 1]) {
    for (const z of [-10, 0, 10]) {
      const x = s * (8.7 + ((i + z + 12) % 3) * 0.36);
      const y = terrain.height(x, z);
      add('glass', x, z, y + 1.17, 0.46, 2.34, 3.2, 75);
      const edge = plan.span(z, s).w;
      if (edge > 15) {
        add('wood', s * (edge - 3), z, 1, 3.6, 2, 0.58, 90);
        add('tank', s * Math.min(edge - 4, plan.span(z + 1.34, s).w - 1.35), z + 1.34, 0.83, 1, 1.66, 1, 30);
      }
    }
    for (const z of [-6, 6]) add('tank', s * 7.65, z, terrain.height(s * 7.65, z) + 0.83, 1, 1.66, 1, 30);
    const z = s === 1 ? lanes[i] : -lanes[i],
      x = s * (plan.span(z, s).w - 2.8);
    const machine = hazardModel(i);
    world.add(machine.root);
    machine.root.position.set(x, 0, z);
    machine.root.rotation.y = (-s * Math.PI) / 2;
    const plate = rootOf(x - s * 2.35, 0, z);
    ring(plate, gold, 1.25);
    shape(plate, red, 0, 0.15, 0, 1.7, 0.32, 1.7);
    shape(plate, white, 0, 0.34, 0, 1.25, 0.12, 0.22);
    shape(plate, white, 0, 0.34, 0, 0.22, 0.12, 1.25);
    const beam = group(world);
    const reach = Math.min(24, Math.abs(x) + plan.span(z, -s).w - 1);
    for (let j = 0; j < 12; j++) {
      const mark = shape(
        beam,
        j % 2 ? gold : red,
        x - (s * (j + 0.5) * reach) / 12,
        0.11,
        z,
        reach / 14,
        0.12,
        4.25,
      );
      mark.position.y += terrain.height(mark.position.x, z);
    }
    const wave = group(world);
    // Different attack silhouettes travel along the same warning stripes.
    wave.rotation.y = (-s * Math.PI) / 2;
    switch (i) {
      case 0:
        for (let j = 0; j < 4; j++)
          shape(wave, j % 2 ? white : mint, 0, 1.2, j * 0.55 - 1, 4 - j * 0.38, 2.4 - j * 0.22, 0.32, 2);
        break;
      case 1:
      case 6:
      case 9:
        for (let j = 0; j < 5; j++) {
          const coil = ring(wave, i === 9 ? '#b2a3ff' : i === 6 ? '#dc73ff' : '#36deff', 2 - j * 0.26);
          coil.position.y = 0.25 + j * 0.52;
        }
        break;
      case 2:
      case 3:
        for (const side of [-1, 1]) {
          const jaw = group(wave, 0, 1, 0);
          shape(jaw, i === 2 ? '#ef69aa' : '#509f35', 0, side * 0.8, 0, 4, 0.4, 1.72);
          for (let j = -3; j < 4; j++)
            shape(jaw, white, j * 0.52, side * 0.42, 0.52, 0.44, 0.73, 0.44, 3).rotation.z =
              side === 1 ? Math.PI : 0;
        }
        break;
      case 4:
      case 5:
        for (let j = -1; j <= 1; j++) {
          const wheel = group(wave, 1.35 * j, 0.94, 0);
          shape(wheel, i === 4 ? gold : black, 0, 0, 0, 1.9, 1.9, 1.44, 2).rotation.y = Math.PI / 2;
          for (let k = 0; k < 6; k++)
            shape(
              wheel,
              i === 4 ? '#ff7c19' : red,
              0,
              0.83 * Math.sin((k * TAU) / 6),
              0.83 * Math.cos((k * TAU) / 6),
              1.2,
              0.3,
              0.32,
            );
        }
        break;
      case 7:
      case 11:
        for (let n = 0; n < 7; n++) shape(wave, n % 2 ? red : gold, (n - 3) * 0.62, 0.72, 0, 1.1, 1.75, 1.1, 3);
        break;
      case 8:
        for (const side of [-1, 1]) {
          shape(wave, red, side, 1.28, 0, 2.1, 1.95, 2.4, 1);
          shape(wave, white, side, 1.28, -0.95, 1.55, 1.42, 0.65);
        }
        break;
      case 10:
        for (let n = 0; n < 3; n++) {
          const duck = group(wave, (n - 1) * 1.52, 0.12, n === 1 ? 0.61 : 0);
          bird(duck);
          duck.scale.setScalar(1.34);
        }
        break;
    }
    traps.push({ x, z, s, reach, machine, plate, beam, wave, index: traps.length });
  }
  // Static paint and girders share draws. A destroyed panel only updates
  // its own instance slots. Fracture marks remain independent.
  const batches = new Map();
  for (const b of blocks) {
    b.slots = [];
    b.root.updateMatrix();
    for (const part of [...b.root.children])
      if (part.isMesh) {
        const key = part.geometry.uuid + part.material.uuid;
        if (!batches.has(key)) batches.set(key, []);
        part.updateMatrix();
        batches.get(key).push([part, b]);
        part.removeFromParent();
      }
  }
  const hidden = new T.Matrix4().makeScale(0, 0, 0);
  for (const parts of batches.values()) {
    const first = parts[0][0],
      mesh = new T.InstancedMesh(first.geometry, first.material, parts.length);
    world.add(mesh);
    mesh.castShadow = mesh.receiveShadow = true;
    parts.forEach(([part, b], j) => {
      mesh.setMatrixAt(j, b.root.matrix.clone().multiply(part.matrix));
      b.slots.push([mesh, j, new T.Matrix4().multiplyMatrices(b.root.matrix, part.matrix)]);
    });
  }
  if (m.host || !m.s.structure || !m.s.fuses) {
    m.s.structure = blocks.map((b) => b.hp);
    m.s.fuses = [-99, -99];
  }
  function alive(b) {
    return (m.s.structure?.[b.id] ?? b.hp) > 0;
  }
  function shatter(b) {
    b.root.visible = false;
    for (const [mesh, j] of b.slots) {
      mesh.setMatrixAt(j, hidden);
      mesh.instanceMatrix.needsUpdate = true;
    }
    g.sfxAt('glass', b.root.position, 0.78);
    g.fx.burst(b.root.position, 18, {
      speed: 6,
      up: 4,
      life: 0.72,
      size: 0.7,
      colors: [new T.Color(b.color), new T.Color(accent)],
    });
    if (!g.save.calm)
      for (let j = 0; j < 7 && pieces.length < 65; j++) {
        const mesh = shape(world, j % 2 ? b.color : accent, b.x, b.y, b.z, Math.min(1, b.w * 0.36), 0.22, 0.46);
        pieces.push({ mesh, v: new V(Math.sin(j * 9) * 5, 3 + (j % 4), Math.cos(j * 9) * 5), life: 1.45 });
      }
  }
  function refresh(b) {
    if (!alive(b) && b.root.visible) shatter(b);
    if (alive(b) && !b.root.visible) {
      for (const [mesh, j, matrix] of b.slots) {
        mesh.setMatrixAt(j, matrix);
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
    b.root.visible = alive(b);
    b.fault.visible = alive(b) && m.s.structure?.[b.id] < b.hp;
  }
  function damage(b, value) {
    if (!m.host || !alive(b)) return;
    m.s.structure[b.id] = Math.max(0, m.s.structure[b.id] - Math.ceil(value));
    refresh(b);
    if (!alive(b)) {
      if (b.kind === 'tank') {
        m.blast(b.root.position, 4.6, 24);
        explode(b.root.position, 5, 132);
      } else if (b.kind === 'wood' && m.s.loot.length < 8) m.s.loot.push([b.x, b.z, (b.id + i) % 25]);
    }
  }
  function explode(p, r, power) {
    if (!m.host) return;
    m.apoc?.shock(p,r,power);
    for (const b of blocks) if (alive(b) && b.box.distanceToPoint(p) < r) damage(b, power);
  }
  function trigger(j) {
    if (!m.host || m.t - m.s.fuses[j] < 6) return;
    m.s.fuses[j] = m.t;
    m.emit('news', { text: names[i], sub: 'Red lane • Jump or clear out!' });
  }
  function trace(o, d, range) {
    ray.set(o, d);
    let found = null;
    for (const b of blocks) {
      if (!alive(b) || !ray.intersectBox(b.box, hit)) continue;
      const dist = o.distanceTo(hit);
      if (dist < range) {
        range = dist;
        found = { b, dist };
      }
    }
    for (const trap of traps) {
      const dist = ray.distanceToPoint(trap.plate.position);
      const along = hit.copy(trap.plate.position).sub(o).dot(d);
      if (dist < 1.2 && along >= 0 && along < range) {
        range = along;
        found = { trap, dist: along };
      }
    }
    return m.apoc?.supportHit(ray,range) || found;
  }
  function strike(o, d, range, power, remote = false) {
    const target = trace(o, d, range);
    if (!target) return range;
    if (m.host) {
      if(target.panel)m.apoc.fracture(target.panel,power);
      else if(target.support!=null)m.apoc.sabotage(target.support,power);
      else if (target.trap) trigger(target.trap.index);
      else damage(target.b, power);
    } else if (!remote) g.net.send({ t: 'bonus', op: 'structure', map: i, dir: d.toArray(), melee: range <= 4.5 });
    g.fx.sparks(o.clone().addScaledVector(d, target.dist), 5, gold);
    return target.dist;
  }
  // Network peers survive rematches. Cooldowns use this arena’s clock.
  const nextSlam = new WeakMap(), nextShot = new WeakMap();
  function request(msg, player) {
    if (!m.host || msg.map !== i) return;
    if (msg.op === 'groundbreak') {
      if (player.pos.y < 12 && m.t >= (nextSlam.get(player) || 0)) {
        nextSlam.set(player, m.t + 0.65);
        explode(player.pos, 3.5, 115);
      }
      return;
    }
    if (!Array.isArray(msg.dir) || msg.dir.length !== 3 || !msg.dir.every(Number.isFinite)) return;
    if ((nextShot.get(player) || 0) > m.t) return;
    nextShot.set(player, m.t + 0.065);
    const origin = player.pos.clone();
    origin.y += 1.48;
    strike(origin, new V(...msg.dir).normalize(), msg.melee ? 4.4 : 65, msg.melee ? 110 : 40, true);
  }
  function support(x, z, y) {
    let top = 0;
    for (const b of blocks)
      if (
        b.kind === 'span' &&
        alive(b) &&
        y >= b.y + b.h / 2 - 0.45 &&
        Math.abs(x - b.x) <= b.w / 2 &&
        Math.abs(z - b.z) <= b.l / 2
      )
        top = Math.max(top, b.y + b.h / 2);
    return top;
  }
  function wall(p, r, enemy) {
    m.apoc?.solid(p,r,enemy)
    for (const b of blocks) {
      if (!alive(b) || b.kind === 'span' || !inside(b, p, r) || p.y >= b.y + b.h / 2 || p.y + 1.7 < b.y - b.h / 2)
        continue;
      if (enemy && m.host && m.t >= (enemy.bashAt || 0)) {
        enemy.bashAt = m.t + 0.46;
        damage(b, enemy.hero ? 120 : 38);
        if (!alive(b)) continue;
      }
      const ax = b.w / 2 + r - Math.abs(p.x - b.x),
        az = b.l / 2 + r - Math.abs(p.z - b.z);
      if (ax < az) p.x += ax * (p.x < b.x ? -1 : 1);
      else p.z += az * (p.z < b.z ? -1 : 1);
    }
  }
  function ball(p, v, r, prev) {
    m.apoc?.solid(p,r,null,v)
    for (const b of blocks) {
      if (!alive(b) || !inside(b, p, r) || Math.abs(p.y - b.y) > b.h / 2 + r) continue;
      const dims = [
        ['x', b.w],
        ['y', b.h],
        ['z', b.l],
      ];
      let depth = Infinity,
        axis;
      for (const [a, len] of dims) {
        const distance = len / 2 + r - Math.abs(p[a] - b[a]);
        if (distance < depth) {
          depth = distance;
          axis = a;
        }
      }
      const sign = prev[axis] < b[axis] ? -1 : 1;
      const speed = -v[axis] * sign;
      if (speed <= 0) continue;
      if (speed > 9) damage(b, speed * 4);
      if (alive(b)) {
        p[axis] += sign * depth;
        v[axis] *= -0.78;
      }
      return speed;
    }
    return 0;
  }
  function tick(dt) {
    const t = m.t,
      p = g.player;
    for (const b of blocks) refresh(b);
    for (let j = pieces.length - 1; j >= 0; j--) {
      const a = pieces[j],
        o = a.mesh;
      o.position.addScaledVector(a.v, dt);
      a.v.y -= 18 * dt;
      o.rotation.x += dt * 6;
      o.rotation.z += dt * 3;
      if (o.position.y < 0.14) {
        o.position.y = 0.14;
        a.v.y = Math.abs(a.v.y) * 0.44;
      }
      if ((a.life -= dt) < 0) {
        o.removeFromParent();
        pieces.splice(j, 1);
      }
    }
    for (const pad of springs) {
      const o = pad.root;
      o.position.y = terrain.height(pad.x, pad.z);
      o.rotation.y = t * 1.6;
      if (
        p.hp > 0 &&
        p.ground &&
        Math.abs(p.pos.y - o.position.y) < 0.5 &&
        Math.hypot(p.pos.x - pad.x, p.pos.z - pad.z) < 1.36
      ) {
        p.vel.y = Math.sqrt((g.gk < 0.8 ? 20 : 38) * (pad.height - o.position.y + 1.2));
        p.ground = false;
        p.jumps = 0;
        g.audio.sfx('boing');
        g.fx.ring(o.position, 2.6, mint);
      }
    }
    for (const trap of traps) {
      const { s, x, z, index, plate, machine, beam, wave, reach } = trap;
      plate.position.y = terrain.height(plate.position.x, z);
      if (m.host && m.list.some(([, a]) => a.hp > 0 && a.pos.distanceTo(plate.position) < 1.3)) trigger(index);
      const age = t - (m.s.fuses?.[index] ?? -99),
        u = (age - 0.95) / 1.7;
      if (trap.fired !== m.s.fuses[index]) {
        trap.fired = m.s.fuses[index];
        trap.victims = new Set();
      }
      machine.tick(t, age >= 0 && age < 2.65);
      beam.visible = age >= 0 && age < 0.95;
      wave.visible = u >= 0 && u < 1;
      plate.scale.y = age < 6 ? 0.35 : 1;
      if (!wave.visible) continue;
      const travel = i === 6 || i === 1 ? Math.sin(Math.PI * u) : i === 8 ? u * u : u;
      const wx = x - s * travel * reach;
      if (!g.save.calm)
        wave.children.forEach((part, j) => {
          if (i === 4 || i === 5) part.rotation.x = t * 14;
          if (i === 2 || i === 3) part.position.y = 1 + (j ? 1 : -1) * Math.abs(Math.sin(t * 12)) * 0.5;
          if (i === 6 || i === 1 || i === 9) part.position.x = Math.sin(t * 14 + j) * 0.37;
          if (i === 10) part.position.y = 0.12 + Math.abs(Math.sin(t * 9 + j)) * 0.74;
          if (i === 7 || i === 11) part.scale.y = 1.8 + Math.sin(t * 15 + j) * 0.7;
        });
      wave.position.set(wx, terrain.height(wx, z), z);
      if (!m.host) continue;
      const caught = (a) =>
        Math.abs(a.z - z) < 2.4 &&
        Math.abs(a.x - wx) < (i === 6 || i === 1 ? 2 : 1.42) &&
        a.y < wave.position.y + (i === 9 ? 3 : 1.65) &&
        a.y > wave.position.y - 1;
      const kick = [
        [-21, 5],
        [7, 16],
        [-4, 3],
        [-12, 8],
        [-9, 4],
        [-17, 12],
        [16, 5],
        [-6, 15],
        [-24, 6],
        [0, 18],
        [-15, 11],
        [-8, 13],
      ][i];
      for (const [id, a] of m.list)
        if (a.hp > 0 && !trap.victims.has(id) && caught(a.pos)) {
          trap.victims.add(id);
          m.emit('impact', {
            to: id,
            d: [8, 10, 24, 21, 23, 11, 12, 20, 14, 6, 13, 19][i],
            kick: [s * kick[0], kick[1], i === 10 ? 12 : 0],
            snare: [2, 6].includes(i) ? 1.1 : 0,
          });
        }
      for (const c of [...g.clowns])
        if (!trap.victims.has(c) && caught(c.pos)) {
          trap.victims.add(c);
          c.kick.x = s * kick[0];
          c.yv = kick[1];
          g.damage(c, c.hero ? 95 : 175, { quiet: true, label: names[i] });
        }
      for (const b of blocks) if (b.kind !== 'span' && alive(b) && caught(b.root.position)) damage(b, 125);
      const ball = g.ball;
      if (ball.state === 'free' && caught(ball.pos)) ball.vel.set(-s * 21, 11, 0);
    }
    const near = traps.find((a) => p.pos.distanceTo(a.plate.position) < 4.4);
    if (near) m.prompt = names[i] + ' • ' + (t - m.s.fuses[near.index] < 6 ? 'Recharging' : 'Shoot or step on +');
    else if (t < 6 && !m.prompt) m.prompt = layouts[i] + ' • Mint lifts • Shoot red +';
  }
  function radar(ctx, X, Z) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    plan.points.forEach(([x, z]) => ctx.lineTo(X(x), Z(z)));
    ctx.closePath();
    ctx.stroke();
    for (const b of blocks)
      if (b.kind === 'span' && alive(b)) {
        ctx.fillStyle = '#99ecff55';
        ctx.fillRect(X(b.x - b.w / 2), Z(b.z - b.l / 2), X(b.w) - X(0), Z(b.l) - Z(0));
      }
    for (const a of springs) {
      ctx.fillStyle = mint;
      ctx.fillRect(X(a.x) - 4, Z(a.z) - 4, 8, 8);
    }
    for (const a of traps) {
      ctx.fillStyle = red;
      ctx.fillRect(X(a.plate.position.x) - 5, Z(a.z) - 5, 10, 10);
    }
  }
  function dispose() {
    for (const t of traps)
      t.machine.root.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
    world.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
    });
    world.removeFromParent();
  }
  return {
    blocks,
    traps,
    springs,
    alive,
    damage,
    explode,
    trigger,
    trace,
    strike,
    request,
    support,
    wall,
    ball,
    tick,
    radar,
    dispose,
  };
}
