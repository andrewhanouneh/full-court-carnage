import { bus } from './bus.js';
import { nightShift } from './gymcrew.js';
import { paper, brass, red, ink, mint, sides, pi, tau } from './bookedStudio.js';
import { link, put, foot, basketball } from './equipment.js';
import { dinnerBell } from './supper.js';
import { freightLift } from './shaft.js';
import { rescueMop } from './custodian.js';
import { fraction } from './trials.js';
import { colors, clamp } from './floor.js';

function hatch(k, root, i) {
  const at = k.group(root),
    team = i < 2 ? 0 : 1,
    color = colors[team];
  const plate = k.group(at, 0, 0.081, 0);
  k.box(plate, ink, 0, 0, 0, 2.91, 0.038, 2.91);
  const leaves = sides.map((d) => {
    const panel = k.group(plate, d * 1.38, 0.024, 0);
    const boards = k.group(panel, -d * 0.69, 0, 0);
    for (let j = 0; j < 4; j++) {
      k.box(boards, j % 2 ? '#b46134' : '#c57940', -0.51 + j * 0.34, 0, 0, 0.334, 0.053, 2.7);
    }
    for (const r of sides) {
      k.box(boards, color, 0, 0.025, r * 1.33, 1.39, 0.064, 0.12);
      k.oval(boards, ink, d * 0.55, 0.047, 1.14 * r, 0.096, 0.056, 0.096);
    }
    k.box(boards, color, d * 0.644, 0.035, 0, 0.083, 0.04, 2.72);
    return panel;
  });
  const label = k.group(plate, 0, 0.066, 0);
  label.rotation.x = -pi / 2;
  k.sign(label, i + 1 + '', ink, color, 0, 0, 0, 1.05, 1.05);
  const light = foot(k, at, brass, 1.84);
  const finger = k.group(at, 0, 1.8, 0);
  k.box(finger, ink, 0, -0.09, 0, 0.69, 0.72, 0.21);
  k.box(finger, color, 0, -0.08, 0.04, 0.61, 0.65, 0.24);
  k.box(finger, ink, -0.17, 0.53, 0, 0.32, 0.68, 0.19);
  k.box(finger, color, -0.17, 0.53, 0.033, 0.247, 0.59, 0.211);
  k.box(finger, color, 0.35, 0.067, 0, 0.26, 0.25, 0.2).rotation.z = 0.65;
  k.box(finger, paper, 0, -0.38, 0.18, 0.62, 0.09, 0.04);
  const chips = Array.from({ length: 12 }, (_, j) =>
    k.box(at, j % 2 ? paper : '#a3562a', 0, 1, 0, 0.084, 0.29 + (j % 4) * 0.1, 0.18),
  );
  return (t, q, g, h, down) => {
    const d = g.drop?.n === h.n ? g.drop : null;
    const last = g.last?.n === h.n ? g.last : null;
    const selected = g.offer?.n === h.n || g.pending?.n === h.n;
    const u = d ? 1 - clamp((d.land - q.t) / 0.8, 0, 1) : 1;
    at.position.set(h.x, 0, h.z);
    const broken = !!d || (last && q.t - last.at < 0.65);
    plate.visible = !down;
    label.visible = !broken;
    light.visible = !!(selected || broken);
    light.scale.setScalar(1 + 0.06 * Math.sin(t * 7.2));
    finger.visible = !!selected;
    finger.position.y = 1.83 + 0.19 * Math.cos(t * 5.8);
    finger.rotation.z = 0.14 * Math.sin(t * 6);
    for (const [j, panel] of leaves.entries()) {
      panel.rotation.z = sides[j] * (broken ? 1.16 : 0);
      panel.position.y = selected ? 0.14 + 0.07 * Math.sin(t * 7) : 0.024;
    }
    for (let j = 0; j < chips.length; j++) {
      const a = j * 2.372,
        x = chips[j],
        s = (j % 5) * 0.11;
      x.visible = !!d && u < 1;
      x.position.set(
        Math.cos(a) * (1.1 + u),
        down ? 5.18 * (1 - u) + s : 0.46 + Math.sin(u * pi) * 2.3,
        Math.sin(a) * (1.38 + u),
      );
      x.rotation.set(a + u * 5, s + u * 12, 0);
    }
  };
}

function lift(k, parent) {
  const hoist = freightLift(k, parent),
    cage = hoist.root;
  const scoreBall = basketball(k, parent);
  const sling = k.group(parent);
  k.ring(sling, '#ff5c2a', 0, 0, 0, 0.69, 0.098);
  k.ring(sling, paper, 0, 0.58, 0, 0.42, 0.04);
  for (let i = 0; i < 8; i++) {
    const r = k.group(sling);
    r.rotation.y = (tau * i) / 8;
    k.box(r, paper, 0, 0.29, 0.57, 0.042, 0.65, 0.042).rotation.x = -0.44;
  }
  const pole = rescueMop(k, parent),
    mop = pole.root;
  return (g, q, t) => {
    const now = q.t + (q.after || 0);
    const d = g.drop,
      last = g.last,
      action = last && now - last.at < 1.32;
    const h = g.hatches[(d?.n || last?.n || 1) - 1];
    const save = action && last.pick === 2;
    const pull = save ? fraction(now, last.at, 1.17) : 0;
    cage.visible = !!((g.jammed && !(g.seats & 4)) || save);
    cage.position.set(h.x + 1.64, 0, h.z);
    if (cage.visible) hoist.pose(t, { rise: pull });
    sling.visible = !!d || !!action;
    sling.position.set(
      h.x,
      d ? 2.89 + Math.max(0, d.land - q.t) * 4 : 2.89 + fraction(now, last?.at ?? 0, 0.99) ** 2 * 3.83,
      h.z,
    );
    mop.visible = !!((d && !(g.seats & 4)) || save);
    mop.position.set(h.x + 0.79, 2.05 + pull * 2.75, h.z);
    mop.rotation.z = -0.42 + 0.095 * Math.sin(pull * pi);
    if (mop.visible) pole.pose(t, { pull, swing: Math.sin(t * 6) * 0.36 });
    scoreBall.root.visible = !!(action && last.pick === 1);
    if (scoreBall.root.visible) {
      const rise = fraction(now, last.at, 0.68);
      scoreBall.pose(t, { x: h.x, y: 1.36 + rise * 6.42, z: h.z, vx: 6, vz: 4 });
    }
    return h;
  };
}

export function gymArt(k, parent, es) {
  const lower = k.group(parent);
  const riders = ['band', 'guard', 'lou'].map((job) => nightShift(k, lower, job));
  const guides = riders.map(() => link(k, lower, brass, 0.084));
  const coach = bus(k, lower);
  const cook = nightShift(k, lower, 'cook');
  const bell = dinnerBell(k, lower);
  const floor = foot(k, lower, brass, 1.53);
  const driveway = foot(k, lower, mint, 2.28);
  const doors = Array.from({ length: 4 }, (_, i) => hatch(k, parent, i));
  const pads = Array.from({ length: 4 }, (_, i) => foot(k, lower, colors[i < 2 ? 0 : 1], 1.28));
  const shaft = lift(k, lower);
  const hat = k.group(lower);
  k.oval(hat, brass, 0, 0, 0, 0.79, 0.42, 0.79);
  k.box(hat, brass, 0, -0.1, 0.35, 0.79, 0.085, 0.57);
  k.box(hat, red, 0, 0, 0.39, 0.33, 0.27, 0.086);
  const clock = k.group(parent, -0.64, 0, 0);
  for (let i = 0; i < 5; i++) k.box(clock, brass, (i - 2) * 0.15, 0, 0, 0.085, 0.25, 0.14);
  return (t, q, me) => {
    const g = q.gym;
    lower.visible = me.down;
    for (let i = 0; i < 4; i++) {
      const h = g.hatches[i];
      doors[i](t, q, g, h, me.down);
      put(pads[i], h);
    }
    const last = g.last,
      now = q.t + (q.after || 0);
    const active = g.bellUntil > q.t;
    clock.visible = active;
    clock.position.set(0, 3.86 + (active ? 0.095 * Math.sin(t * 12) : 0), -11.6);
    clock.rotation.z = 0.24 * Math.sin(t * 14);
    if (!me.down) return;
    const h = shaft(g, q, t),
      v = g.window;
    bell.root.position.set(v.x, 0, v.z);
    bell.root.rotation.y = -pi / 2;
    bell.pose(t, { ring: active ? 1 - (g.bellUntil - q.t) / 5 : 0 });
    put(floor, v);
    put(driveway, g.bus);
    put(cook.root, { x: v.x + 0.73, z: v.z + 1.06 });
    cook.root.rotation.y = -1.69;
    cook.pose(t, { phase: active && g.bellUntil - q.t > 1.9 ? 'ring' : 'wave', fraction: t % 1 });
    const departing = q.finished && g.busWon;
    coach.root.position.set(g.bus.x + 1.18 - (departing ? (q.after || 0) * 2 : 0), 0, g.bus.z - 1.14);
    coach.pose(t, { open: departing ? 0 : 1, seats: g.seats, spin: departing ? now * 4 : 0, panic: departing });
    let saved = null;
    riders.forEach((r, i) => {
      const a = g.route[i],
        caught = i === 2 && last?.pick === 2 && now - last.at < 1.32;
      const hanging = i === 2 && (g.jammed || caught),
        photo = i === 2 && q.finished && g.busWon && !caught;
      const pos = photo
        ? { x: g.bus.x + 0.7, y: 0, z: g.bus.z + 0.87 }
        : hanging
          ? { x: h.x + 1.58, y: 1.92 + (caught ? fraction(now, last.at, 1.18) * 2.68 : 0), z: h.z - 0.14 }
          : a;
      const escort = q.crew[a.guide];
      r.root.visible = !a.aboard || caught || photo;
      r.root.position.set(pos.x, pos.y || 0, pos.z);
      r.root.rotation.y = escort ? Math.atan2(escort.x - pos.x, escort.z - pos.z) : 0;
      r.pose(t, { phase: photo ? 'cheer' : hanging ? 'grab' : a.phase, fraction: t % 1 });
      guides[i](escort && r.root.visible ? { ...a, y: 1.06 } : null, escort && { ...escort, y: escort.y + 1.23 });
      if (photo) saved = pos;
    });
    put(hat, saved, 1.89);
  };
}
