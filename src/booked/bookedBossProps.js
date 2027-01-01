import { heartFlight } from './heartmath.js';

// The court paint stops at 30 mm. Keep contact cues just above that layer,
// inside the gameplay boundary, and leave the centre open for the actual play.
const ink = '#252043',
  white = '#fff3d5',
  gold = '#ffd24a',
  orange = '#ff9624';
const aqua = '#74f9df',
  rose = '#ff4a72',
  blue = '#78c7e1',
  pi = Math.PI,
  tau = pi * 2;
const sides = [-1, 1];
const unit = (v) => Math.max(0, Math.min(1, v));

function marker(k, parent, radius, color, count = 10) {
  const root = k.group(parent);
  const line = k.group(root);
  line.scale.y = 0.09;
  k.ring(line, ink, 0, 0, 0, radius - 0.095, 0.095);
  k.ring(line, color, 0, 0.092, 0, radius - 0.075, 0.052);
  const ticks = [];
  for (let i = 0; i < count; i++) {
    const spoke = k.group(root);
    spoke.rotation.y = (i * tau) / count;
    const tick = k.box(spoke, i % 2 ? white : color, 0, 0.007, radius - 0.29, 0.11, 0.012, 0.24);
    ticks.push(tick);
  }
  function place(x, z, progress) {
    root.position.set(x, 0.047, z);
    for (let i = 0; i < count; i++) ticks[i].visible = i < Math.ceil(progress * count);
  }
  return { root, place };
}

function freeThrow(k, parent) {
  const bounce = marker(k, parent, 2, gold, 12);
  const catchZone = marker(k, parent, 2.2, aqua, 8);
  const skip = k.group(bounce.root);
  for (const side of sides) {
    k.box(skip, white, 0.29 * side, 0, 0, 0.46, 0.015, 0.102).rotation.y = side * 0.62;
    k.box(skip, gold, 0.47 * side, 0, -0.38, 0.19, 0.015, 0.1).rotation.y = -side * 0.56;
  }
  return (t, q, f) => {
    const stage = f.phase;
    bounce.root.visible = stage === 'line' || stage === 'shoot' || stage === 'bounce' || stage === 'scramble';
    catchZone.root.visible = stage === 'tip';
    if (bounce.root.visible) {
      bounce.place(f.mark.x, f.mark.z, stage === 'scramble' ? 1 - f.fraction : 1);
      skip.visible = stage !== 'scramble';
      skip.position.y = 0.01 + 0.09 * Math.abs(Math.sin(t * 3.6));
    }
    if (catchZone.root.visible) catchZone.place(f.mark.x, f.mark.z, 1 - f.fraction);
  };
}

function heartbeat(k, parent) {
  const gate = marker(k, parent, 1.62, aqua, 6);
  const beads = [];
  for (let i = 0; i < 12; i++) {
    const d = i % 3 ? 0.12 : 0.19;
    beads.push(k.oval(parent, i % 3 ? white : rose, 0, 0, 0, d, d, d));
  }
  let prior;
  return (t, q, b) => {
    const flight = b.flight;
    parent.visible =
      b.phase === 'live' && !!flight && !!b.mark && (b.heart.mode === 'wind' || b.heart.mode === 'air');
    if (!parent.visible) return;
    const position = unit((q.t - flight.start) / (flight.stop - flight.start));
    const changed =
      !prior ||
      flight.start !== prior.start ||
      flight.a.x !== prior.a.x ||
      flight.b.x !== prior.b.x ||
      flight.a.z !== prior.a.z ||
      flight.b.z !== prior.b.z;
    for (let i = 0; i < beads.length; i++) {
      const f = (i + 1) / (beads.length + 1);
      const bead = beads[i];
      if (changed) {
        const at = heartFlight(flight.a, flight.b, f);
        bead.position.set(at.x, at.y, at.z);
      }
      bead.visible = f > position + 0.06;
    }
    prior = flight;
    // The collision uses a sphere at the player's glove. Draw the standing
    // reach at this height. A well timed jump can catch a higher pass.
    const reach = Math.sqrt(Math.max(0, 1.62 ** 2 - (b.mark.y - 1.72) ** 2));
    gate.root.visible = reach > 0.1;
    gate.root.scale.x = gate.root.scale.z = reach / 1.62;
    gate.place(b.mark.x, b.mark.z, 1 - position);
  };
}

function dishwasher(k, parent) {
  const steel = '#b6d4d9',
    shadow = '#486078';
  const body = k.group(parent);
  k.box(body, ink, 0, 0.17, -0.87, 2.29, 0.32, 1.63);
  k.box(body, steel, 0, 1.34, -0.94, 2.62, 2.24, 1.89);
  k.box(body, white, 0, 2.48, -0.95, 2.66, 0.09, 1.95);
  k.box(body, shadow, 0, 1.17, 0.014, 2.45, 1.78, 0.07);
  k.box(body, ink, 0, 2.22, 0.031, 2.43, 0.28, 0.14);
  for (const d of sides) {
    k.box(body, shadow, d * 1.02, 2.22, 0.109, 0.21, 0.17, 0.07);
    k.box(body, aqua, d * 1.02, 2.22, 0.155, 0.14, 0.09, 0.04);
  }
  const light = k.box(body, gold, 0, 2.22, 0.11, 1.34, 0.115, 0.06);
  const door = k.group(body, 0, 0.29, 0.044);
  k.box(door, steel, 0, 0.855, 0.061, 2.37, 1.67, 0.13);
  k.box(door, white, -0.93, 0.82, 0.137, 0.085, 1.32, 0.02);
  k.box(door, shadow, 0, 1.47, 0.17, 1.85, 0.2, 0.17);
  k.box(door, white, 0, 1.52, 0.26, 1.91, 0.13, 0.12);
  k.ring(door, shadow, 0, 0.8, 0.143, 0.48, 0.082).rotation.x = pi / 2;
  k.ring(door, gold, 0, 0.8, 0.198, 0.465, 0.06).rotation.x = pi / 2;
  k.oval(door, ink, 0, 0.8, 0.16, 0.38, 0.38, 0.08);
  // A rack of white plates rattles loose on a clean hit.
  const rack = k.group(body, 0, 2.54, -0.96);
  for (const d of sides) k.box(rack, shadow, 0, 0.06, d * 0.29, 1.96, 0.135, 0.13);
  for (let i = -2; i <= 2; i++) {
    const dish = k.tube(rack, i % 2 ? white : blue, i * 0.36, 0.19, 0, 0.83, 0.07, 0.83);
    dish.rotation.z = 1.32;
  }
  const scrub = marker(k, parent, 2.35, aqua);
  const suds = [];
  for (let i = 0; i < 9; i++) {
    const d = 0.12 + 0.063 * (i % 4);
    suds.push(k.oval(body, i % 2 ? white : blue, 0, 0, 0, d, d, d));
  }
  return (t, q, b) => {
    const side = Math.sign(b.door.x);
    body.position.set(b.door.x + side * 0.21, 0, b.door.z);
    body.rotation.y = (-side * pi) / 2;
    const impact = b.phase === 'impact' && b.direct;
    const force = impact ? Math.sin(b.fraction * pi) : 0;
    door.rotation.x = force * 0.42;
    rack.position.y = 2.54 + force * 0.39;
    rack.rotation.z = force * 0.19;
    light.visible = b.direct || b.phase === 'aim';
    for (let i = 0; i < suds.length; i++) {
      const orb = suds[i];
      orb.visible = impact;
      if (impact) {
        orb.position.set((i - 4) * 0.31, 1.57 + b.fraction * (1.1 + (i % 3)), 0.27 + force * (1 + (i % 2)));
        orb.scale.setScalar(0.2 + force);
      }
    }
    const spot = b.arrows?.[b.chalk];
    scrub.root.visible = b.phase === 'scrub' && b.edit >= 0 && !!spot;
    if (scrub.root.visible) scrub.place(spot.x, spot.z, b.rub);
  };
}

function breakaway(k, parent) {
  const wall = k.group(parent);
  const shades = ['#bf5642', '#dd7650', '#9f3b38', '#e88059'];
  const bricks = [];
  // Stagger the seams, including half bricks on alternating rows. Each brick
  // is its own piece so the ref leaves a real hole even on a late snapshot.
  for (let row = 0; row < 8; row++) {
    const odd = row % 2;
    for (let i = 0; i < 6 + odd; i++) {
      const edge = odd && (i === 0 || i === 6);
      const z = edge ? (i === 0 ? -2.75 : 2.75) : i - 2.5 - 0.5 * odd;
      const y = row * 0.67 + 0.35;
      const brick = k.box(wall, shades[(row * 5 + i * 3) % 4], 0, y, z, 0.52, 0.628, edge ? 0.455 : 0.952);
      bricks.push({ brick, z, y, seed: (i * 11 + row * 7) % 13 });
    }
  }
  return (q, b) => {
    const r = b.ref;
    wall.visible = r.fouls === 5;
    if (!wall.visible) return;
    const side = Math.sign(b.wall?.x ?? r.x) || -1;
    const f = b.phase === 'eject' ? b.fraction : 0;
    const left = Math.max(0, q.w - Math.abs(r.x));
    const additional = ((1 - f) * left) / (left + 4.5);
    const at = b.wall?.z ?? r.z - additional * 1.3;
    wall.position.set(side * (q.w + 0.24), 0, at);
    wall.scale.y = b.phase === 'foul' ? 0.01 + 0.99 * unit(b.fraction * 3.4) : 1;
    const elapsed = b.wall ? Math.max(0, q.t - b.wall.at) : 0;
    for (const { brick, y, z, seed } of bricks) {
      const hole = b.wall && Math.hypot(z, (y - b.wall.y - 1.13) * 0.79) < 1.44;
      if (!hole) {
        brick.position.set(0, y, z);
        brick.rotation.set(0, 0, 0);
        continue;
      }
      const kick = elapsed * (5.1 + seed * 0.36);
      const lift = y + elapsed * (3.35 + seed * 0.15 - 11.5 * elapsed);
      brick.position.set(
        side * kick * (seed % 4 ? 1 : -0.4),
        Math.max(0.35, lift),
        z + Math.sign(z || 1) * kick * 0.48,
      );
      brick.rotation.set(kick * 1.27, kick * 0.83, kick * 0.71);
    }
  };
}

function whistle(k, parent) {
  const wall = breakaway(k, parent);
  const lane = k.group(parent);
  const rails = k.group(lane);
  const stripes = [];
  for (const d of sides) {
    // Contact occurs 1.22 metres from his centre line.
    k.box(rails, ink, d * 1.14, 0.032, 0.5, 0.16, 0.01, 1);
    k.box(rails, white, d * 1.14, 0.042, 0.5, 0.103, 0.008, 1);
    for (let i = 0; i < 12; i++) {
      const hatch = k.box(lane, i % 2 ? gold : rose, d * 0.88, 0.043, 0, 0.38, 0.014, 0.16);
      hatch.rotation.y = d * 0.55;
      stripes.push({ hatch, i });
    }
  }
  const print = k.group(parent);
  for (const d of sides) {
    const sole = k.group(print, d * 0.31, 0, 0);
    sole.rotation.y = d * -0.17;
    k.oval(sole, gold, 0, 0.048, -0.18, 0.345, 0.015, 0.56);
    k.oval(sole, gold, 0, 0.048, 0.226, 0.315, 0.015, 0.21);
  }
  const planted = [];
  for (let i = 0; i < 8; i++) {
    const feet = k.group(parent);
    k.ring(feet, aqua, 0, 0, 0, 0.61, 0.085);
    feet.scale.y = 0.15;
    planted.push(feet);
  }
  return (t, q, b) => {
    wall(q, b);
    const r = b.ref;
    lane.visible = b.phase === 'windup' || b.phase === 'charge';
    print.visible = lane.visible && !!b.mark;
    if (lane.visible) {
      const length = Math.hypot(r.tx - r.x, r.tz - r.z);
      lane.position.set(r.x, 0, r.z);
      lane.rotation.y = Math.atan2(r.tx - r.x, r.tz - r.z);
      rails.scale.z = Math.max(0.01, length);
      const spacing = Math.max(length / 12, 1.02);
      for (const { hatch, i } of stripes) {
        hatch.position.z = spacing * (i + 0.5);
        hatch.visible = hatch.position.z + 0.2 < length;
      }
      if (print.visible) {
        print.position.set(b.mark.x, 0, b.mark.z);
        print.rotation.y = lane.rotation.y;
      }
    }
    for (let i = 0; i < planted.length; i++) {
      const p = q.crew?.[i],
        lock = planted[i];
      lock.visible = lane.visible && !!p && !p.left && !p.ghost && p.braced >= 1;
      if (lock.visible) lock.position.set(p.x, 0.06, p.z);
    }
  };
}

function foamCrown(k, parent) {
  const crown = k.group(parent);
  k.ring(crown, orange, 0, 0.015, 0, 0.36, 0.076);
  k.tube(crown, gold, 0, 0.13, 0, 0.7, 0.225, 0.7);
  for (let i = 0; i < 5; i++) {
    const spike = k.group(crown);
    spike.rotation.y = (i * tau) / 5;
    k.box(spike, gold, 0, 0.26, 0.286, 0.21, 0.21, 0.093).rotation.z = pi / 4;
    k.oval(spike, i % 2 ? aqua : '#e8324a', 0, 0.145, 0.353, 0.13, 0.15, 0.081);
  }
  return crown;
}

function encore(k, parent) {
  const crown = foamCrown(k, parent);
  const pad = marker(k, parent, 2.55, gold, 8);
  const splints = k.group(parent),
    health = [];
  for (let i = 0; i < 3; i++) {
    k.box(splints, ink, (i - 1) * 0.44, 0.04, 1.14, 0.4, 0.015, 0.33);
    health.push(k.box(splints, gold, (i - 1) * 0.44, 0.055, 1.14, 0.32, 0.015, 0.22));
  }
  const gleam = k.group(parent);
  for (let i = 0; i < 8; i++) {
    const ray = k.group(gleam);
    ray.rotation.z = (pi * i) / 4;
    k.box(ray, i % 2 ? gold : white, 0, 0.49, 0, 0.072, i % 2 ? 0.29 : 0.17, 0.072);
  }
  return (t, q, b) => {
    const m = b.mascot,
      c = b.crown;
    const returning = b.phase === 'return';
    crown.visible = !m.crown && c.mode !== 'worn';
    if (crown.visible) {
      crown.position.set(c.x, c.y, c.z);
      crown.rotation.set(-0.06, c.mode === 'air' ? t * 3 : 0, 0.09);
      crown.scale.setScalar(returning ? 1 - 0.53 * b.fraction : 1);
    }
    splints.visible = b.phase === 'lost' || b.phase === 'carry';
    splints.position.set(m.x, 0, m.z);
    for (let i = 0; i < 3; i++) health[i].visible = i < m.stilt;
    pad.root.visible = b.phase === 'lift' || b.phase === 'five';
    if (pad.root.visible) pad.place(m.x, m.z, b.phase === 'lift' ? 1 - b.fraction : 1);
    gleam.visible = b.phase === 'five' || (b.phase === 'cheer' && b.fraction < 0.46);
    if (gleam.visible) {
      const a = m.face || 0;
      gleam.position.set(
        m.x - 0.41 * Math.cos(a) + 0.52 * Math.sin(a),
        2.42,
        m.z + 0.41 * Math.sin(a) + 0.52 * Math.cos(a),
      );
      gleam.scale.setScalar(b.phase === 'five' ? 0.94 + Math.sin(t * 3) * 0.09 : 1 + b.fraction * 2);
    }
  };
}

const cues = { heart: heartbeat, ref: whistle, ear: encore, chalk: dishwasher };
export function bossProps(k, parent, kind, es) {
  const root = k.group(parent);
  const main = k.group(root),
    rescue = k.group(root);
  const show = cues[kind]?.(k, main, es),
    shot = freeThrow(k, rescue);
  root.visible = false;
  function pose(t, q) {
    const b = q?.boss;
    root.visible = !!b;
    if (!root.visible) return;
    main.visible = !b.free && !!show;
    rescue.visible = !!b.free;
    if (main.visible) show(t, q, b);
    if (rescue.visible) shot(t, q, b.free);
  }
  return { root, pose };
}
