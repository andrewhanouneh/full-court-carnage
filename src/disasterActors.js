import { outfit } from './pilotOutfit.js';
import { group as G, shape as B } from './tour.js';
import { ink, white, blue, orange, pink, mint, gold, house, hoop } from './disasterStage.js';
import { colors } from './disasterData.js';
import { propArt, car, goose, eyes, furniture, piano } from './disasterProps.js';
import { dist, heading, nearest, team, tau } from './disasterSpace.js';
import { monster } from './disasterCast.js';
import { cart } from './scrapArt.js';
const steel = '#89a2b6',
  leather = '#894b45',
  peach = '#ffbc7f',
  ice = '#bafaff',
  purple = '#a857d5',
  grass = '#94e468',
  rose = '#fa6877';
const sides = [-1, 1];
const swatch = [gold, mint, pink, orange, blue, purple, white, grass];
export function gear(p, k) {
  const c = swatch[k % 8],
    gun = G(p, 0, -0.08, 0.15);
  B(gun, ink, 0, 0, 0, 0.17, 0.47, 0.22);
  B(gun, c, 0, 0.23, 0.24, 0.38, 0.34, 0.69);
  switch (k) {
    case 0: {
      const a = house(gun, orange, 0.31);
      a.position.set(0, 0.19, 0.65);
      B(gun, ink, 0, 0.25, 0.97, 0.66, 0.66, 0.8, 2);
      break;
    }
    case 1:
      car(gun, gold).scale.setScalar(0.34);
      for (let i = 0; i < 3; i++)
        B(gun, [pink, gold, mint][i], 0, 0.26 + i * 0.186, 0.66, 0.16, 0.16, 0.17, 1);
      break;
    case 2:
      B(gun, steel, 0, 0.26, 0.69, 0.76, 0.61, 0.81, 3).rotation.x = -1.57;
      B(gun, ink, 0, 0.27, 1.09, 0.73, 0.62, 0.64, 2);
      break;
    case 3:
      B(gun, pink, 0, 0.51, 0.48, 0.42, 0.19, 1.14).rotation.x = -0.26;
      B(gun, ink, 0, 0.07, 0.63, 0.43, 0.15, 1);
      break;
    case 4:
      for (const s of sides) {
        B(gun, white, s * 0.19, 0.25, 0.73, 0.18, 0.16, 1.1).rotation.y = s * 0.33;
        B(gun, pink, s * 0.19, 0.29, 0.2, 0.32, 0.31, 0.35, 2);
      }
      break;
    case 5:
      B(gun, blue, 0, 0.37, 0.66, 0.71, 0.79, 0.81, 1);
      B(gun, white, 0, 0.47, 0.99, 0.51, 0.12, 0.11);
      break;
    case 6:
      B(gun, white, 0, 0.63, 0.54, 0.67, 0.57, 0.09);
      B(gun, pink, 0, 0.63, 0.59, 0.78, 0.14, 0.08).rotation.z = 0.59;
      break;
    case 7:
      for (let j = 0; j < 5; j++) {
        B(gun, white, 0, 0.28 + 0.085 * Math.sin(j), 0.56 + j * 0.29, 0.43, 0.08, 0.31);
        B(gun, ink, 0, 0.32 + 0.085 * Math.sin(j), 0.55 + j * 0.29, 0.31, 0.03, 0.051);
      }
      break;
    case 8: {
      const a = G(gun, 0, 0.25, 0.5);
      piano(a);
      a.scale.setScalar(0.27);
      B(gun, ink, 0, 0.27, 1.19, 0.21, 0.21, 1.38);
      break;
    }
    case 9:
      B(gun, grass, 0, 0.51, 0.54, 0.65, 0.42, 0.75);
      B(gun, gold, 0, 0.57, 0.94, 0.39, 0.4, 0.4, 2);
      break;
    case 10:
      B(gun, ice, 0, 0.67, 0.62, 0.55, 0.78, 0.57);
      B(gun, purple, 0, 1.03, 0.62, 0.66, 0.17, 0.65);
      B(gun, ink, 0, 0.58, 0.93, 0.41, 0.08, 0.05).rotation.z = 0.6;
      break;
    case 11:
      B(gun, white, 0, 0.23, 0.75, 0.52, 0.53, 0.88, 1);
      B(gun, orange, 0, 0.26, 1.21, 0.3, 0.51, 0.31, 3).rotation.x = 1.57;
      break;
    case 12:
      B(gun, ink, 0, 0.46, 0.36, 0.44, 0.87, 0.24);
      for (let i = 0; i < 3; i++) B(gun, [pink, gold, mint][i], 0, 0.26 + i * 0.25, 0.51, 0.21, 0.12, 0.05);
      break;
    case 13:
      hoop(gun, ink, 0, 0.41, 0.7, 0.97);
      B(gun, gold, 0, 0.4, 0.7, 0.37, 0.71, 0.38, 3);
      break;
    case 14: {
      const a = goose(gun);
      a.position.set(0, 0.2, 0.45);
      a.scale.setScalar(0.5);
      break;
    }
    case 15:
      B(gun, white, 0, 0.54, 0.79, 0.11, 0.13, 2.18).rotation.x = -0.48;
      B(gun, steel, 0, 1.06, 1.73, 0.56, 0.38, 0.37);
      break;
    case 16:
      B(gun, steel, 0, 0.4, 0.46, 0.87, 0.52, 0.83);
      B(gun, ink, 0, 0.81, 0.34, 0.86, 0.13, 0.82).rotation.x = -0.4;
      B(gun, pink, 0, 0.42, 0.87, 0.58, 0.13, 0.26);
      break;
    case 17:
      B(gun, ink, 0, 0.37, 0.47, 0.91, 0.22, 0.88);
      B(gun, pink, 0, 0.61, 0.46, 0.76, 0.6, 0.71, 1);
      break;
  }
  return gun;
}
function uniform(head, hand, body, k, c) {
  const hat = G(head, 0, 0.49, 0);
  const sign = () => {
    B(hand, leather, 0, 0.59, 0.2, 0.1, 1.63, 0.12);
    B(hand, white, 0, 1.31, 0.21, 1.13, 0.75, 0.13);
  };
  const cap = () => {
    B(hat, c, 0, -0.11, 0, 1.17, 0.67, 1, 1);
    B(hat, c, 0, -0.21, 0.45, 1.23, 0.12, 0.68);
  };
  const shades = () => {
    for (const i of sides) B(head, ink, 0.24 * i, 0.03, 0.59, 0.44, 0.24, 0.11);
  };
  switch (k) {
    case 0:
      cap();
      B(hat, gold, 0, 0.11, 0, 0.22, 0.26, 0.95);
      B(hand, blue, 0, 0.28, 0, 0.28, 0.94, 0.28);
      break;
    case 1:
      cap();
      B(hand, steel, 0, 0.35, 0.21, 0.18, 0.94, 0.17);
      B(hand, steel, 0, 0.86, 0.21, 0.55, 0.55, 0.55, 2);
      break;
    case 2:
      shades();
      B(body, pink, 0, -0.05, 0.37, 0.17, 0.65, 0.13);
      B(hand, ink, 0, 0.09, 0.29, 0.66, 0.48, 0.38);
      B(hand, white, 0, 0.14, 0.49, 0.48, 0.29, 0.05);
      break;
    case 3:
      B(hand, ink, 0, 0.58, 0.21, 0.14, 1.51, 0.13);
      B(hand, pink, 0, 1.41, 0.26, 0.94, 0.98, 1, 2);
      B(hand, ink, 0, 1.42, 0.22, 0.38, 0.62, 0.23);
      B(hat, rose, 0, 0, 0, 1.11, 0.37, 1, 1);
      break;
    case 4:
      B(hat, white, 0, -0.09, 0, 1.14, 0.48, 1.01);
      for (const i of sides) {
        B(hand, white, 0.11 * i, 0.84, 0.16, 0.25, 0.23, 0.24, 1);
        B(hat, pink, 0, -0.04, 0.56, i > 0 ? 0.45 : 0.13, i > 0 ? 0.14 : 0.41, 0.07);
      }
      B(hand, white, 0, 0.37, 0.17, 0.14, 0.94, 0.14);
      break;
    case 5:
      B(hat, ink, 0, 0.03, 0, 1.27, 0.36, 1, 1).rotation.z = -0.17;
      for (let i = 0; i < 4; i++) B(body, i % 2 ? ink : white, 0, -0.28 + i * 0.18, 0, 0.91, 0.17, 0.72);
      break;
    case 6:
      sign();
      for (let i = -1; i <= 1; i++) B(hand, pink, 0.32 * i, 1.33, 0.31, 0.19, 0.51, 0.08);
      break;
    case 7:
      cap();
      B(hand, leather, 0, 0.22, 0.26, 0.78, 0.71, 0.68);
      B(hand, gold, 0, 0.27, 0.32, 0.17, 0.71, 0.76);
      break;
    case 8:
      B(hat, ink, 0, 0.29, 0, 0.93, 0.91, 0.92);
      B(hat, purple, 0, 0.11, 0, 0.97, 0.23, 0.97);
      B(hat, ink, 0, -0.02, 0, 1.46, 0.15, 1.26);
      B(hand, white, 0, 0.43, 0.35, 0.09, 1.1, 0.1);
      break;
    case 9:
      B(hat, pink, 0, -0.2, 0, 1.16, 0.22, 1.07);
      for (const s of sides) B(hand, ink, s * 0.43, 0.24, 0.34, 0.26, 0.65, 0.62, 1);
      B(hand, steel, 0, 0.25, 0.34, 0.8, 0.13, 0.12);
      break;
    case 10:
      B(hand, steel, 0, 0.46, 0.09, 0.09, 1.07, 0.11);
      B(hand, mint, 0, 1.01, 0.17, 0.84, 0.32, 0.34);
      B(hat, purple, 0, -0.01, 0, 1.07, 0.5, 1.1, 1);
      break;
    case 11:
      B(hand, white, 0, 0.75, 0, 0.13, 1.77, 0.12);
      B(hand, blue, 0, 1.55, 0, 1.88, 0.84, 1.87, 3);
      break;
    case 12:
      cap();
      B(hand, ink, 0, 0.69, 0.18, 0.14, 1.26, 0.12);
      B(hand, orange, 0, 1.29, 0.16, 0.61, 0.6, 0.62, 2);
      break;
    case 13:
      for (const s of sides) B(hat, rose, s * 0.43, 0, 0, 0.46, 0.62, 0.39, 3);
      shades();
      break;
    case 14:
      sign();
      B(hand, ink, 0, 1.33, 0.32, 0.83, 0.55, 0.11);
      B(hand, white, 0, 1.34, 0.41, 0.52, 0.08, 0.08);
      B(hat, ink, 0, 0.18, 0, 1.47, 0.16, 1.38);
      B(hat, ink, 0, 0, 0, 0.86, 0.46, 0.81);
      break;
  }
}

// Compact articulated puppets. Physics state controls gait, facial stretch and flying pieces.
export function puppet(p, { id = 0, kind, tool, legs = 0, hybrid, variant, car: drive, mirror, bot }, color, still = false) {
  const undead = kind != null,
    c = color || (undead ? swatch[[0, 4, 3, 5, 6, 6, 2, 3, 5, 2, 1, 4, 0, 5, 3][kind]] : colors[id % 8]),
    skin = undead ? (kind === 5 ? white : '#8ac675') : [peach, '#b16b4d', '#e99f63', '#9c5641'][id % 4];
  const a = G(p),
    core = G(a, 0, 1.15, 0),
    head = G(core, 0, 0.91, 0.09),
    hands = [],
    feet = [];
  B(core, c, 0, 0, 0, 0.93, 0.96, 0.69);
  B(core, ink, 0, -0.38, 0, 1.03, 0.19, 0.74);
  B(head, skin, 0, 0, 0, 1.09, 1.02, 0.98, 1);
  const jaw = eyes(head, 0, 0, 0.413, 1.15);
  const hat = !undead && Number.isInteger(bot) ? outfit(G, B, head, core, bot) : null;
  if (!undead) {
    B(head, ink, 0, 0.37, -0.025, 1.23, 0.52, 1.12, 1);
    B(head, c, 0, 0.291, 0.44, 1.1, 0.14, 0.72);
    B(core, white, 0, 0.05, -0.36, 0.56, 0.51, 0.09);
    B(core, ink, 0, 0.05, -0.433, 0.29, 0.32, 0.06);
  } else {
    for (const s of sides) B(head, ink, s * 0.25, 0.18, 0.537, 0.36, 0.073, 0.073).rotation.z = 0.34 * s;
    B(head, white, 0.11, -0.253, 0.56, 0.13, 0.16, 0.08);
  }
  for (const i of sides) {
    const arm = G(core, i * 0.59, 0.26, 0);
    B(arm, c, 0, -0.24, 0, 0.31, 0.64, 0.37);
    const hand = G(arm, 0, -0.58, 0.14);
    B(hand, skin, 0, 0, 0, 0.37, 0.41, 0.42, 1);
    hands.push(arm);
    if (i === 1) {
      if (undead) uniform(head, hand, core, kind, c);
      else if (tool != null) gear(hand, tool);
    }
    if (i === -1 && hybrid != null) {
      const f = G(head, -0.61, 0.45, 0);
      B(f, grass, 0, 0, 0, 0.73, 0.74, 0.71, 1);
      eyes(f, 0, 0, 0.31, 0.73);
      uniform(f, hand, core, hybrid, swatch[hybrid % 8]);
    }
  }
  for (let j = 0; j < 2 + legs; j++) {
    const l = G(a, (j % 2 ? 1 : -1) * (0.24 + Math.floor(j / 2) * 0.26), 0.72, -0.12 * Math.floor(j / 2));
    B(l, ink, 0, -0.32, 0, 0.33, 0.64, 0.39);
    B(l, j < 2 ? white : gold, 0, -0.594, 0.09, 0.38, 0.26, 0.61);
    feet.push(l);
  }
  const carRoot = drive && !mirror ? car(p, c, kind === 7) : null;
  if (carRoot) {
    carRoot.scale.set(0.96, 0.63, 0.96);
    if (kind === 12) B(carRoot, gold, 0, 2.31, -1, 0.24, 2.6, 0.27).rotation.x = -0.51;
  }
  if (variant === 1)
    for (const s of sides) B(core, ice, s * 0.87, 0.15, -0.19, 1.44, 0.84, 0.22, 1).rotation.z = s * 0.44;
  if (variant === 4) B(head, orange, 0, 0.54, 0, 0.88, 1.04, 0.89, 3);
  if (variant === 5) B(core, ink, -0.73, 0.48, 0, 0.45, 0.45, 1.97);
  const armor = B(core, steel, 0, 0, 0.28, 0.99, 0.84, 0.31);
  const tag = hoop(p, mint, 0, 0.11, 0, 1.71);
  return (b, q, t) => {
    const speed = Math.hypot(b.vx || 0, b.vz || 0),
      moving = undead ? !(b.stall > t) : speed > 0.45;
    const ride = !undead && (b.ride || b.seat != null),
      shards = b.shards > t;
    hat?.(t, speed, q?.celebrate && q.success ? 1 : b.fire > t ? .25 : 0, still);
    const gait = moving ? Math.sin(t * (9 + speed * 0.23) + id) : 0.08 * Math.sin(5 * t);
    const attack = undead ? b.attack > t + 0.88 : b.fire > t;
    tag.visible = undead ? b.friend > t : b.shield > t;
    armor.visible = b.armor > 0;
    a.position.y = ride ? (b.ride ? 1.02 : 0) : drive ? (mirror ? 1.1 : 0.64) : b.underground > t ? -1.7 : 0;
    a.scale.setScalar(ride ? 0.79 : b.heavy ? 1.42 : b.scale || 1);
    core.position.y = 1.16 + 0.097 * Math.abs(gait) + (shards ? 0.71 * Math.sin(t * 5) : 0);
    head.position.y = shards ? 1.91 + Math.cos(t * 7) : 0.91;
    head.rotation.z = Math.sin(t * 2 + id) * 0.091 + gait * 0.12;
    head.rotation.x = Math.min(0.53, Math.max(-0.58, (b.v || 0) * 0.037)) - (attack ? 0.19 : 0);
    core.rotation.x = undead ? 0.21 : 0.015 * speed;
    core.rotation.z = shards ? Math.sin(t) * 0.41 : Math.sin(t * 3 + id) * 0.039;
    jaw(t, speed + Math.abs(b.v || 0) + (attack ? 11 : 0));
    for (let j = 0; j < 2; j++) {
      const arm = hands[j];
      arm.rotation.x = undead
        ? -1.24 + gait * 0.28 - (attack ? 0.63 : 0)
        : j === 1
          ? attack
            ? -1.31
            : -0.82
          : gait * 0.73;
      arm.rotation.z = (shards ? 0.91 : ride ? 0.54 : 0.16) * (j ? 1 : -1);
      arm.position.x = (shards ? 1.05 + 0.44 * Math.cos(t * 7) : 0.59) * (j ? 1 : -1);
    }
    for (let j = 0; j < feet.length; j++)
      feet[j].rotation.x = ride ? -1.32 : shards ? t * 7 + j : (j % 2 ? 1 : -1) * gait * 0.73;
  };
}
function ghost(p, b) {
  const c = colors[b.id % 8],
    a = G(p);
  B(a, c, 0, 0.98, 0, 1.24, 1.64, 1.25, 1);
  eyes(a, 0, 1.1, 0.57, 1.32);
  for (const s of sides) B(a, ice, s * 0.66, 0.93, 0, 0.48, 0.41, 0.38, 1);
  switch (b.role) {
    case 0:
      house(a, white, 0.38).position.y = 1.66;
      break;
    case 1:
      hoop(a, gold, 0, 2.05, 0, 1.27);
      for (const s of sides) B(a, white, s * 0.85, 1.16, -0.35, 0.65, 1.45, 0.31, 1).rotation.z = -0.56 * s;
      break;
    case 2:
      for (let i = -1; i <= 1; i++) B(a, ice, i * 0.63, 2.1 - Math.abs(i) * 0.16, 0, 1.24, 0.96, 0.92, 1);
      B(a, gold, 0, 0.12, 0, 0.21, 0.98, 0.21).rotation.z = 0.35;
      break;
    case 3:
      B(a, grass, 0, 1.88, 0, 1.61, 0.64, 1.58, 1);
      B(a, ink, 0, 1.71, 0.61, 1.22, 0.19, 0.65);
      break;
    case 4:
      for (const s of sides) B(a, steel, s * 0.36, 1.85, 0, 0.32, 0.78, 0.35);
      break;
    case 5:
      B(a, orange, 0, 1.92, 0, 1.16, 1.45, 1.19, 3);
      B(a, white, 0, 1.84, 0, 0.84, 0.21, 0.83, 1);
      break;
    case 6:
      hoop(a, gold, 0, 0.85, 0, 2.58).rotation.z = 0.52;
      B(a, greenMoon, 0.36, 1.71, 0, 0.54, 0.46, 0.5, 1);
      break;
    case 7:
      for (let i = -1; i <= 1; i++) B(a, pink, i * 0.48, 1.78, 0, 0.45, 1.22, 0.48, 3);
      break;
  }
  return (b, q, t) => {
    a.position.y = 0.34 * Math.sin(t * 4);
    a.rotation.y = t * 0.65;
  };
}
const greenMoon = '#7ab654';
export function pilot(p, b, q, t, still) {
  if (b.disguise > t) return propArt(p, { kind: b.costume, id: b.id });
  if (b.ghost) return ghost(p, b);
  if (b.hero) {
    const hero = monster(p, b.hero - 1);
    hero.root.scale.setScalar(0.43);
    return (a, q, t) => hero.tick(t, Math.min(3, a.power.length - 1), a.ult > t + 8 ? 1 : 0, 0);
  }
  let ball;
  if (q.type === 'party' && q.index === 2 && q.game.ball === b.id) {
    ball = G(p, 0, 1.4, 0);
    B(ball, ink, 0, 0, 0, 2.91, 2.91, 2.91, 1);
    for (const s of sides) B(ball, colors[b.id % 8], s * 0.36, 0.61, 1.27, 0.42, 0.41, 0.18, 1);
    hoop(ball, colors[b.id % 8], 0, 0, 0, 2.95);
  }
  const chute = G(p, 0, 4.21, 0);
  for (const i of sides) {
    B(chute, white, 0.7 * i, -1.14, 0, 0.07, 2.32, 0.07).rotation.z = -0.31 * i;
    B(chute, i < 0 ? rose : gold, 0.69 * i, 0, 0, 2.07, 0.98, 2.13, 1);
  }
  const tick = puppet(p, b, undefined, still);
  let freight;
  if (b.held >= 0 && q.type === 'party' && [0, 4].includes(q.index)) {
    freight = G(p, 0, 2.76, 0);
    furniture(freight, q.game.items[b.held]?.k || 0);
    freight.scale.setScalar(0.71);
  }
  if (b.fare >= 0) {
    const fare = G(p, -0.73, 1.27, -1.1);
    puppet(fare, { id: b.fare }, gold);
    fare.scale.setScalar(0.58);
  }
  return (a, q, t) => {
    tick(a, q, t);
    chute.visible = !!a.chute;
    if (ball) ball.rotation.x = t * (a.rolling > t ? 14 : 2);
    if (freight) freight.rotation.z = 0.15 * Math.sin(6 * t);
  };
}
export function vehicleArt(p, r, id, own = false, small = false) {
  const model = cart(p, r.kit, colors[id % 8], r);
  if (small) model.root.scale.setScalar(0.64);
  const face = G(model.root, 0, 1, (r.frame?.[1] || 135) / 100 + 0.07);
  const jaw = eyes(face, 0, 0, 0, 1.37);
  const pennant = G(model.root, -0.71, 1.33, -0.78);
  B(pennant, ink, 0, 0.67, 0, 0.07, 1.88, 0.07);
  B(pennant, colors[id % 8], 0.32, 1.34, 0, 0.71, 0.44, 0.12);
  return (r, q, t) => {
    face.visible = q.mood > t;
    jaw(t, (r.spin || 0) % 10);
    model.tick(r, t, own, !!r.still);
    model.root.rotation.z += r.spiral > t ? Math.sin((r.spiral - t) * 7) * 0.75 : r.roll || 0;
  };
}
