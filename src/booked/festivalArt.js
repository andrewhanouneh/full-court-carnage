import { grandstand } from './seats.js';
import { footlight } from './spot.js';
import { washer } from './laundry.js';
import { van } from './limo.js';
import { flat, foot, link, put } from './equipment.js';
import { side, clamp, colors } from './floor.js';
import { target, fraction } from './trials.js';
import { preview, opening, hem } from './cloth.js';
import { brass, mint, paper, ink, sides, red, pi } from './bookedStudio.js';

export function lightArt(k, parent) {
  const stations = [0, 1].map(() => {
    const g = k.group(parent);
    const lamp = footlight(k, g),
      cable = link(k, g, ink, 0.084);
    const shadow = foot(k, g, brass, 1.73);
    const rope = link(k, g, brass, 0.086);
    const support = k.box(g, ink, 0, 7.42, 0, 9.2, 0.18, 0.18);
    return { g, lamp, cable, shadow, rope, support };
  });
  return (t, q) => {
    for (let i = 0; i < 2; i++) {
      const { g, lamp, shadow, cable, rope, support } = stations[i];
      const state = q.light.lamps[i];
      g.visible = !!state;
      if (!state) continue;
      const out = state.off > q.t,
        d = out ? clamp((q.t - state.hit) * 1.18, 0, 1) : 0;
      const loc = { ...state, y: state.y - d * 3.16 };
      put(lamp.root, loc);
      lamp.root.rotation.x = -0.97;
      lamp.root.rotation.z = state.x * 0.043 + d * 2.16;
      lamp.root.scale.setScalar(out ? 0.67 : 0.83);
      lamp.pose(t, { marked: state.marked !== -1, out, hit: 1 - fraction(q.t, state.hit, 0.7) });
      support.position.z = state.z;
      support.visible = false;
      cable(!out && { x: 0, y: 7.55, z: state.z }, loc);
      const v = q.crew[q.light.trapped];
      rope(v && { x: v.x, y: v.y + 1.31, z: v.z }, loc);
      shadow.position.set(state.x, 0, state.z);
      shadow.visible = !out;
      shadow.children[1].children[0].tint = k.tint(colors[state.marked] || brass);
    }
  };
}
function aperture(k, parent, team, ghost) {
  const root = k.group(parent);
  const color = ghost ? paper : colors[team];
  for (const d of sides) {
    if (!ghost) {
      k.box(root, ink, d * (opening + 0.08), 0, 0, 0.21, 1.96, 0.25);
      k.box(root, ink, 0, d * 0.91, 0, 2.13, 0.21, 0.25);
      k.box(root, color, d * (opening + 0.07), 0, 0.067, 0.14, 1.94, 0.25);
      k.box(root, color, 0, d * 0.91, 0.067, 2.09, 0.146, 0.25);
      k.box(root, brass, d * 1.03, -1.98, 0, 0.087, 2.24, 0.086);
      continue;
    }
    for (let i = -3; i <= 3; i++) {
      k.box(root, color, d * (opening + 0.057), i * 0.27, 0, 0.099, 0.17, 0.112);
      k.box(root, color, i * 0.28, d * 0.886, 0, 0.16, 0.099, 0.113);
    }
  }
  return root;
}
export function clothArt(k, parent) {
  const ends = [0, 1].map((team) => {
    const root = k.group(parent),
      solid = aperture(k, root, team, false),
      stitch = aperture(k, root, team, true);
    const cloth = k.group(root);
    for (let j = 0; j < 15; j++)
      k.box(cloth, j % 2 ? '#dc425c' : '#faead0', -1.33 + j * 0.19, 1.07, 0, 0.19, 1.98, 0.074);
    k.box(cloth, brass, 0, 0.18, 0, 2.84, 0.16, 0.105);
    const pin = foot(k, root, red, 1.1);
    const ring = k.group(root);
    k.ring(ring, brass, 0, 0, 0, 0.46, 0.094).rotation.x = pi / 2;
    k.box(ring, paper, 0, 0.4, 0.12, 0.19, 0.38, 0.19);
    return { root, solid, stitch, cloth, pin, ring };
  });
  const wash = washer(k, parent);
  const trap = foot(k, parent, red, 1.64);
  const door = k.group(parent);
  for (const d of sides) k.box(door, d === 1 ? paper : mint, d * 0.67, 0.17, 0, 1.24, 0.27, 2.21);
  return (t, q) => {
    const a = q.cloth;
    for (const [team, end] of a.ends.entries()) {
      const { root, solid, stitch, cloth, pin, ring } = ends[team],
        line = preview(end);
      root.visible = !(team && q.zed);
      solid.position.set(end.x, 3.05, end.z);
      stitch.position.set(line, 3.05, end.z);
      stitch.visible = end.pin < 0 && (end.ready < q.t || end.to !== end.x);
      const u = 1 - clamp((end.lock - q.t) / 0.53, 0, 1);
      const x = end.x + (end.to - end.x) * u;
      cloth.position.set(x, 0, end.z + side(team) * 0.4);
      cloth.visible = !q.zed;
      cloth.rotation.z = 0.125 * Math.sin(u * pi * 2);
      put(pin, hem(end));
      pin.visible = !q.zed;
      pin.children[1].children[0].tint = k.tint(end.pin < 0 ? colors[team] : red);
      const roll = fraction(q.t, end.tug, 2.6);
      ring.position.set(end.x + end.direction * 1.71 * Math.sin(roll * pi), 0.62, end.z - side(team) * 1.26);
      ring.rotation.z = roll * pi * 5 * end.direction;
    }
    door.visible = wash.root.visible = trap.visible = q.zed;
    if (!q.zed) return;
    const end = a.ends[0],
      exit = a.loads[0]?.exit - q.t;
    put(trap, a.hatch);
    put(door, a.hatch);
    door.rotation.x = exit > 0 && exit < 0.5 ? -1.1 : 0;
    wash.root.position.set(end.x, 0, end.z - 1.13);
    wash.pose(t, {
      open: end.to !== end.x ? 0.31 : 1,
      full: !!a.loads.length,
      wash: a.loads.length ? 0.89 : 0,
      eject: exit > 0 && exit < 0.4 ? 1 - exit / 0.4 : 0,
    });
  };
}
function switches(k, parent) {
  const flips = sides.map(() => {
    const pivot = k.group(parent);
    foot(k, pivot, brass, 1.25);
    k.tube(pivot, ink, 0, 0.22, 0, 0.95, 0.37, 0.95);
    const rod = k.group(pivot, 0, 0.33, 0);
    k.tube(rod, paper, 0, 0.45, 0, 0.16, 0.95, 0.16);
    const end = k.oval(rod, red, 0, 0.96, 0, 0.47, 0.47, 0.47);
    return { pivot, rod, end };
  });
  return (list, moved, ready) => {
    for (const [i, f] of flips.entries()) {
      put(f.pivot, list?.[i]);
      f.rod.rotation.z = -0.55 + 1.1 * moved;
      f.end.tint = k.tint(ready ? brass : red);
    }
  };
}
export function lensArt(k, parent) {
  const pull = switches(k, parent);
  const bars = Array.from({ length: 6 }, (_, i) => {
    const unit = k.group(parent);
    k.tube(unit, ink, 0, 0.28, 0, 0.68, 0.43, 0.68);
    const bulb = k.oval(unit, brass, 0, 0.86, 0, 0.85, 0.95, 0.85);
    const glow = flat(k, unit, paper, 0.93, 0.07);
    return { unit, bulb, glow };
  });
  return (t, q) => {
    const a = q.lens;
    pull(a.shutter, a.mode === 'brace' ? 1 : a.press, !!a.bulbs);
    for (const [i, { unit, bulb, glow }] of bars.entries()) {
      unit.position.set(i % 2 ? 8.52 : -8.52, 0.04, ((i >> 1) - 1) * q.l * 0.667);
      const lit = i >> 1 < a.bulbs;
      bulb.tint = k.tint(a.flash > q.t ? paper : lit ? brass : '#4a4772');
      glow.visible = lit || a.flash > q.t;
      unit.rotation.z = a.mode === 'brace' ? 0.44 * Math.sin(15 * t) : 0;
    }
  };
}
export function crowdArt(k, parent) {
  const rows = colors.map((c) => grandstand(k, parent, c));
  const pull = switches(k, parent);
  for (const d of sides)
    for (const z of sides) k.box(parent, ink, 0, 0.072, d * 12.35 + z * 0.65, 17.45, 0.033, 0.117);
  return (t, q) => {
    const a = q.crowd;
    pull(q.zed ? a.switch : null, +(q.t < a.ready), q.t >= a.ready);
    for (let i = 0; i < 2; i++) {
      const row = rows[i],
        data = a.teams[i],
        rim = target(q, i);
      row.root.visible = !(q.zed && i);
      row.root.position.set(rim.x, 0, rim.z + side(i) * 0.37);
      row.root.rotation.y = i ? pi : 0;
      row.pose(t, {
        spin: rim.x * 2.65,
        rise: clamp(Math.min(data.up - q.t, q.t - data.since) / 0.21, 0, 1),
        lean: data.lean * (1 - fraction(q.t, data.leanAt, 0.64)),
      });
    }
  };
}
export function vanArt(k, parent) {
  const auto = van(k, parent),
    signal = foot(k, parent, brass, 2);
  const tire = k.group(parent);
  k.ring(tire, ink, 0, 0, 0, 0.43, 0.163).rotation.x = pi / 2;
  k.ring(tire, paper, 0, 0, 0, 0.37, 0.037).rotation.x = pi / 2;
  const aim = foot(k, parent, brass, 0.92);
  const tape = k.group(parent);
  for (let i = 0; i < 3; i++) k.box(tape, i % 2 ? ink : paper, 0, 0, i * 0.13, 0.34, 0.053, 0.075);
  return (t, q) => {
    const a = q.van;
    put(auto.root, a);
    auto.root.rotation.y = a.face;
    auto.pose(t, { ...a, kick: 1 - fraction(q.t, a.kick, 0.57) });
    put(signal, a);
    signal.visible = !a.wreck || a.wound === 3 || q.zed;
    put(tire, a.tire);
    aim.visible = !!a.tire;
    if (a.tire) {
      tire.rotation.z = t * 3.7;
      aim.position.set(a.tire.x, 0, a.tire.z);
    }
    tape.visible = a.wreck;
    tape.position.set(a.x + Math.sin(a.face) * 1.5, 1.94, a.z + Math.cos(a.face) * 1.5);
    tape.rotation.y = a.face;
  };
}
