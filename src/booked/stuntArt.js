import { bus } from './bus.js';
import { nightShift } from './gymcrew.js';
import { handFan } from './fold.js';
import { velvet } from './curtain.js';
import { polisher, cart } from './duster.js';
import { walker as stilts } from './bridge.js';
import { flat, foot, put, link } from './equipment.js';
import { side, clamp, colors } from './floor.js';
import { target, fraction } from './trials.js';
import { brass, paper, red, ink, mint, sides, pi } from './bookedStudio.js';

export function handArt(k, parent) {
  const grip = k.group(parent);
  const pad = foot(k, grip, brass, 1.47);
  for (let i = -2; i <= 2; i++)
    k.tube(grip, paper, i * 0.116, 1.53 - 0.057 * i * i, 0.11, 0.102, 0.48, 0.113).rotation.z = -i * 0.15;
  k.oval(grip, brass, 0, 1.16, 0.11, 0.59, 0.54, 0.21);
  k.tube(grip, paper, 0, 0.95, 0.11, 0.31, 0.19, 0.24);
  const lanyard = link(k, parent, brass, 0.121);
  const lift = bus(k, parent);
  const window = foot(k, parent, brass, 1.52);
  const band = flat(k, parent, mint, 1.22, 0.15, 0.105);
  return (t, q) => {
    const a = q.hand;
    const v = q.crew[a.flyer],
      p = q.crew[a.anchor];
    put(grip, a.grip);
    grip.rotation.y = Math.sin(2 * t) * 0.42;
    pad.rotation.y = t;
    lanyard(a.phase === 'swing' && v && { ...v, y: v.y + 1.11 }, p && { ...p, y: p.y + 1.31 });
    band.visible = a.phase === 'swing' && a.open;
    if (band.visible) band.position.set(v.x, 0.08, v.z);
    lift.root.visible = window.visible = q.zed;
    if (q.zed) {
      lift.root.position.set(a.bus.x, 0, a.bus.z - 1.12);
      lift.pose(t, { spin: t * 3, open: a.open ? 1 : 0.38, seats: (1 << a.passengers) - 1 });
      window.position.set(a.bus.x - 1.2, 0, a.bus.z + 0.42);
      window.children[1].children[0].tint = k.tint(a.open ? brass : ink);
    }
  };
}
function parade(k, parent) {
  const root = k.group(parent),
    two = colors;
  k.box(root, red, 0, 0.41, 0, 1.55, 0.56, 1.24);
  k.box(root, '#ffb226', 0, 0.73, 0, 1.36, 0.26, 1.25);
  k.box(root, paper, 0, 0.38, 0.638, 1.52, 0.097, 0.097);
  for (let i = 0; i < 6; i++) {
    const d = i % 2 ? 1 : -1;
    const g = k.group(root, d * 0.39, 0.89, (Math.floor(i / 2) - 1) * 0.36);
    k.oval(g, two[i % 2], 0, 0.25, 0, 0.48, 0.48, 0.41);
    for (const sign of sides) k.oval(g, ink, sign * 0.1, 0.26, 0.19, 0.066, 0.085, 0.065);
    k.tube(g, paper, 0, 0.41, 0, 0.51, 0.081, 0.43);
  }
  for (const d of sides) {
    k.oval(root, brass, 0.51 * d, 0.52, 0.65, 0.2, 0.2, 0.16);
    for (const j of sides) k.tube(root, ink, d * 0.71, 0.28, j * 0.41, 0.53, 0.25, 0.53).rotation.z = pi / 2;
  }
  return root;
}
export function buzzerArt(k, parent) {
  const coach = bus(k, parent),
    runner = nightShift(k, parent, 'guard');
  const spots = [-5, 0, 5].map(() => foot(k, parent, paper, 0.94));
  const reticle = foot(k, parent, brass, 0.46);
  const car = parade(k, parent);
  const tabs = Array.from({ length: 2 }, () => k.box(parent, brass, 0, 0, 0, 0.36, 0.13, 0.54));
  return (t, q) => {
    const a = q.clock,
      rim = target(q, a.team);
    const dir = side(a.team);
    for (const [i, spot] of spots.entries()) {
      spot.position.set((i - 1) * 5, 0, rim.z - dir * 7.3);
      spot.visible = a.phase === 'aim' && !(a.taken[a.index % 2] & (1 << i));
      spot.children[1].children[0].tint = k.tint(a.lane === i ? brass : paper);
    }
    reticle.visible = a.phase === 'aim';
    reticle.position.set(a.aim, 3.47, rim.z);
    for (const [i, tab] of tabs.entries()) {
      tab.visible = !a.tab[i];
      tab.position.set(rim.x + (i ? -0.78 : 0.72), 0.15, rim.z - dir * 0.74);
      tab.rotation.y = i ? -0.5 : 0.35;
    }
    car.visible = !!a.parade;
    if (car.visible) {
      car.position.set(-3 + (q.after || 0) * 1.76, 0.18 + 0.11 * Math.cos(t * 17), rim.z - dir * 3.12);
      car.rotation.y = 0.79;
      car.rotation.z = 0.065 * Math.sin(t * 17);
    }
    coach.root.visible = runner.root.visible = q.zed;
    if (!q.zed) return;
    const leaving = a.phase === 'settle' ? fraction(q.t, a.until - 1.55, 1.38) : 0;
    coach.root.position.set(5.82 - leaving * 6.2, 0, rim.z - 1.67);
    coach.pose(t, {
      spin: leaving * 16,
      seats: (1 << Math.min(3, a.aboard)) - 1,
      open: 1 - clamp(leaving * 2, 0, 1),
      panic: leaving > 0,
    });
    runner.root.visible = a.run < 1;
    runner.root.position.set(4.62, 0, rim.z + 7.85 * (1 - a.run));
    runner.root.rotation.y = pi;
    runner.pose(t, { phase: a.phase === 'aim' ? 'wave' : 'run', fraction: t % 1 });
  };
}

export function waxArt(k, parent) {
  const machine = polisher(k, parent),
    drape = velvet(k, parent);
  const stains = Array.from({ length: 42 }, (_, i) =>
    k.tube(parent, i % 3 ? '#81dacf' : '#a4e9e2', 0, 0, 0, 3.44, 0.019, 3.44),
  );
  const heads = Array.from({ length: 18 }, () => {
    const cap = k.group(parent);
    k.oval(cap, mint, 0, 0, 0, 0.68, 0.58, 0.51);
    for (const sign of sides) k.oval(cap, ink, sign * 0.13, 0.09, 0.24, 0.076, 0.111, 0.052);
    return cap;
  });
  return (t, q) => {
    const a = q.wax;
    put(machine.root, a);
    machine.root.rotation.y = a.face;
    machine.pose(t, {
      spin: a.spin,
      speed: a.speed,
      swap: 1 - fraction(q.t, a.since, 0.65),
      active: a.stage === 'polish',
    });
    drape.pose(t, { drop: a.down, roll: a.roller });
    stains.forEach((v, i) => put(v, a.trail[i], 0.078 + i * 0.00077));
    heads.forEach((v, i) => {
      v.visible = !!a.caught[i] && a.roller > 0.05;
      if (v.visible) {
        v.position.set(a.caught[i].x, 1.13, 2.6 * a.roller + 0.24);
        v.rotation.x = -0.38;
      }
    });
  };
}
export function stiltArt(k, parent) {
  const actor = stilts(k, parent, red),
    trolley = cart(k, parent);
  const marks = Array.from({ length: 14 }, (_, i) => {
    const g = k.group(parent);
    k.oval(g, i % 2 ? '#4dbade' : '#e9504b', 0, 0, 0, 0.65, 0.65, 0.65);
    for (const d of sides) k.ring(g, paper, 0, d * 0.115, 0, 0.302, 0.065);
    return g;
  });
  const cue = foot(k, parent, brass, 1.39);
  return (t, q) => {
    const a = q.stilt,
      c = a.cart;
    put(trolley.root, c);
    trolley.root.rotation.y = (c.dir || 1) * pi * 0.5;
    trolley.pose(t, { tip: c.tilt, spin: c.spin, load: c.load, speed: a.phase === 'run' ? 9 : 0 });
    put(actor.root, a);
    actor.root.rotation.y = a.plant ? 0 : pi * 0.5 * a.fall;
    actor.pose(t, { step: t * 2.33, plant: +a.plant, fall: a.fall, panic: a.phase === 'run' ? 1 : 0 });
    marks.forEach((v, i) => {
      put(v, a.balls[i]);
      v.rotation.z = a.balls[i]?.spin || 0;
    });
    cue.visible = a.phase === 'run';
    cue.position.set(a.x, 0, a.z);
  };
}
export function fanArt(k, parent) {
  const units = [0, 1].map((team) => {
    const root = k.group(parent);
    const seats = k.group(root);
    for (let i = -3; i <= 3; i++) {
      k.box(seats, ink, i, 0.25, 0, 0.97, 0.36, 1.39);
      k.box(seats, colors[team], i, 0.48, 0, 0.92, 0.13, 1.32);
      k.box(seats, brass, i, 0.493, 0.61, 0.92, 0.086, 0.146);
    }
    const fan = handFan(k, root);
    fan.root.position.z = -1.69;
    const gust = Array.from({ length: 6 }, (_, i) => k.box(root, paper, i - 2.5, 2, 0, 0.057, 0.069, 1.86));
    return { root, seats, fan, gust };
  });
  return (t, q) => {
    for (const [team, { root, seats, fan, gust }] of units.entries()) {
      const a = q.fan.ends[team],
        pulse = Math.max(0, 1 - Math.abs(q.t - a.fold - 0.21) / 0.21);
      root.visible = !q.zed || !team;
      root.rotation.y = team ? pi : 0;
      put(root, root.visible && a);
      seats.rotation.x = pulse * 1.21;
      seats.position.y = pulse * 0.46;
      const blow = 1 - fraction(q.t, a.wind, 0.64);
      fan.pose(t, { open: 1, hole: a.hole, gust: blow });
      gust.forEach((v, i) => {
        v.visible = blow > 0;
        v.position.y = 1.62 + i * 0.28;
        v.position.z = -5.6 + blow * 4.67;
        v.scale.z = 0.37 + blow;
      });
    }
  };
}
