import { TorusGeometry } from 'three';
import { floatScene, lot } from './disasterFloats.js';
import { group as G, shape as B } from './tour.js';
import { ink, white, blue, orange, pink, mint, gold, house, hoop } from './disasterStage.js';
import { colors } from './disasterData.js';
import { propArt, car, goose, eyes, furniture, piano } from './disasterProps.js';
import { dist, heading, nearest, team, tau, mark } from './disasterSpace.js';
import { puppet } from './disasterActors.js';
const steel = '#89a2b6',
  peach = '#ffbc7f',
  ice = '#bafaff',
  purple = '#9a51cf',
  grass = '#94e468';
const sides = [-1, 1];
function key(p, c) {
  B(p, c, 0, 1.11, 0, 0.93, 0.93, 0.93, 2);
  B(p, c, 0, 0.34, 0, 0.23, 0.82, 0.24);
  B(p, c, 0.19, 0.16, 0, 0.47, 0.18, 0.22);
}
function wedding(p, i) {
  switch (i) {
    case 0:
      for (const s of sides) B(p, gold, 0.32 * s, 1.19, 0, 1.3, 1.3, 1.3, 2).rotation.y = s * 0.41;
      B(p, ice, 0.22, 1.86, 0, 0.42, 0.49, 0.48, 1);
      break;
    case 1:
      for (let i = -1; i <= 1; i++) {
        B(p, grass, i * 0.22, 0.7, 0, 0.12, 1.46, 0.12).rotation.z = -0.27 * i;
        B(p, pink, i * 0.38, 1.4 - Math.abs(i) * 0.28, 0, 0.72, 0.76, 0.78, 1);
      }
      break;
    case 2:
      for (let i = 0; i < 3; i++) {
        B(p, white, 0, 0.32 + i * 0.61, 0, 2 - i * 0.51, 0.63, 2 - i * 0.51);
        B(p, pink, 0, 0.4 + i * 0.61, 0, 2.07 - i * 0.51, 0.12, 2.07 - i * 0.51);
      }
      break;
    case 3:
      piano(p);
      break;
    default:
      puppet(p, { id: 1 }, ink);
      break;
  }
}
function item(p, a, q) {
  const i = a.id,
    j = q.index,
    c = colors[i % 8];
  switch (j) {
    case 0:
    case 4:
      furniture(p, a.k, c);
      break;
    case 1:
    case 9:
      return lot(p, a, q);
    case 2: {
      const pin = G(p);
      B(pin, white, 0, 0.82, 0, 1.3, 1.72, 1.3, 1);
      B(pin, white, 0, 1.91, 0, 0.74, 1.41, 0.73, 1);
      B(pin, pink, 0, 1.62, 0, 0.74, 0.32, 0.75);
      B(pin, white, 0, 2.37, 0, 0.83, 0.8, 0.83, 1);
      return (a, q, t) => {
        pin.rotation.z = a.down ? (a.h > 0 ? t * 9 : 1.57) : 0;
        pin.position.y = a.down ? 0.65 : 0;
      };
    }
    case 3:
      B(p, ink, 0, 0.86, 0, 1.89, 1.89, 1.89, 1);
      B(p, steel, 0, 1.96, 0, 0.26, 0.64, 0.25);
      B(p, orange, 0, 2.37, 0, 0.53, 0.61, 0.52, 3);
      break;
    case 5:
      puppet(p, { id: i }, c);
      B(p, gold, 0.86, 0.51, -0.13, 0.63, 0.94, 0.69);
      break;
    case 6:
      switch (i) {
        case 0:
          B(p, blue, 0, 1, 0, 1.7, 1.7, 1.7);
          B(p, white, 0, 1, 0.9, 1, 1, 0.11, 3);
          break;
        case 1:
          B(p, gold, 0, 1, 0, 1.76, 1.81, 0.41, 1);
          for (let n = 0; n < 4; n++)
            B(p, ink, Math.sin(n * 2) * 0.52, 1 + Math.cos(n * 2) * 0.51, 0.2, 0.27, 0.25, 0.14, 1);
          break;
        case 2:
          goose(p, gold);
          break;
        case 3:
          B(p, white, 0, 1, 0, 1.24, 1.97, 0.11);
          for (let n = 0; n < 5; n++) B(p, ink, 0, 0.37 + n * 0.31, 0.07, 0.82, 0.1, 0.04);
          break;
        default:
          car(p, orange);
          break;
      }
      break;
    case 7:
      B(p, ice, 0, 1, 0, 1.66, 1.69, 1.64, 2);
      B(p, ink, 0, 1, 0.04, 0.64, 0.62, 0.66, 1);
      break;
    case 11:
      wedding(p, i);
      break;
    case 13:
      B(p, c, 0, 1.22, 0, 1.79, 1.79, 1.79, 2);
      for (const s of sides) B(p, white, 0.15 * s, 1.44, 0, 0.1, 0.62, 0.14).rotation.z = 0.84 * s;
      break;
    case 14:
      key(p, c);
      break;
  }
  return (a, q, t) => {
    p.position.y = 0.05 + 0.08 * Math.sin(3 * t + i);
    if ([3, 6, 11, 13, 14].includes(j)) p.rotation.y = t * 0.85;
  };
}
function monsterBody(p, toddler) {
  const arms = [],
    feet = [],
    tail = [],
    face = G(p, 0, 3.66, toddler ? 0.4 : 1.76);
  const c = toddler ? peach : grass;
  B(p, toddler ? blue : mint, 0, 2, 0, 3.21, 3.1, toddler ? 2.98 : 4.16, 1);
  B(face, c, 0, 0, 0, 3.24, 3.07, 2.9, 1);
  eyes(face, 0, 0, 1.31, 2.61);
  if (toddler) {
    B(face, gold, 0.12, 1.48, 0, 0.37, 1.1, 0.41, 1).rotation.z = 0.4;
    B(face, pink, 0, -0.64, 1.64, 0.94, 0.94, 0.93, 2);
    B(face, mint, 0, -0.62, 1.59, 0.57, 0.52, 0.5, 1);
    B(p, white, 0, 1.41, 0, 3.51, 1.74, 3.21, 1);
  } else {
    B(face, mint, 0, -0.58, 1.13, 2.87, 1.21, 2.21, 1);
    for (let j = 0; j < 5; j++) {
      B(face, white, (j - 2) * 0.39, -0.99, 1.85, 0.34, 0.54, 0.29, 3).rotation.z = 3.14;
      const el = G(p, 0, 1.81, -1.69 - j * 0.74);
      tail.push(el);
      B(el, grass, 0, 0, 0, 2.04 - j * 0.31, 1.61 - j * 0.21, 1.81 - j * 0.13, 1);
      B(el, orange, 0, 0.84 - 0.11 * j, 0, 0.66, 0.83, 0.71, 3);
    }
  }
  for (const s of sides) {
    const leg = G(p, s, 1.12, 0);
    B(leg, c, 0, -0.39, 0, 1.27, 1.48, 1.35, 1);
    B(leg, toddler ? white : orange, 0, -0.92, 0.48, 1.31, 0.51, 1.83, 1);
    feet.push(leg);
    const arm = G(p, s * 1.36, 2.94, 0.21);
    B(arm, c, s * 0.56, -0.58, 0.22, 1.14, 1.88, 0.99, 1).rotation.z = 0.78 * s;
    B(arm, c, s * 1.04, -1.16, 0.59, 1.27, 1.31, 1.33, 1);
    arms.push(arm);
    if (!toddler) B(p, purple, s * 2.15, 3.3, -0.81, 2.86, 1.83, 0.36, 1).rotation.z = 0.61 * s;
  }
  return (a, q, t) => {
    const limbs = a.limbs || [];
    p.rotation.y = a.face || Math.sin(t);
    face.rotation.z = Math.sin(t * 2.8) * (limbs[4] > t ? 0.68 : 0.14);
    for (const i of [0, 1]) {
      arms[i].rotation.x = limbs[i + 2] > t ? -1.7 : Math.sin(t * 4 + i * 3.14) * 0.6;
      feet[i].rotation.x = limbs[i] > t ? -1.53 : 0.53 * Math.sin(t * 6 + i * Math.PI);
    }
    tail.forEach((el, i) => {
      el.position.x = i * (limbs[5] > t ? 0.46 : 0.2) * Math.sin(t * 4 - 0.38 * i);
    });
  };
}
function tent(p, c, width = 2.71) {
  for (const s of sides) {
    B(p, white, width * s, 2.31, 0, 0.43, 4.61, 0.51);
    for (let n = 0; n < 4; n++) B(p, c, s * width, 0.72 + n, 0, 0.72, 0.71, 0.72, 1);
  }
  B(p, c, 0, 4.47, 0, 2 * width + 0.62, 0.6, 0.73);
}
export function partyScene(view, b, q, t) {
  const g = q.game,
    j = q.index,
    add = view.add;
  for (const a of g.items) {
    if (
      j === 3 ||
      (j === 11 && (a.id === 1 || a.id === 5)) ||
      a.held >= 0 ||
      (j === 14 && (a.id < q.progress || a.id > 2))
    )
      continue;
    add('item' + a.id, a, (p) => item(p, a, q), [a.owner, a.level].join(), true);
  }
  if (j === 3)
    for (const a of g.fuses) if (a.id >= (g.lit || 0)) add('fuse' + a.id, a, (p) => item(p, a, q), '', true);
  if (j === 0 || j === 11)
    for (const side of [0, 1]) {
      const home = team(q).find((u) => u.side === side)?.home;
      if (home) add('depot' + side, home, (p) => tent(p, colors[side]));
    }
  floatScene(view, b, q, t, item, wedding);
  if (j === 6 || j === 8) add('creature', g.hub, (p) => monsterBody(p, j === 6), '', true);
  if (j === 10)
    add('park', g.parking, (p) => {
      for (const s of sides) {
        B(p, white, 2.8 * s, 0.14, 0, 0.34, 0.22, 7.39);
        B(p, gold, 0, 0.17, s * 3.4, 5.58, 0.2, 0.3);
      }
      B(p, blue, 0, 1.67, -3.28, 2.3, 2.44, 0.29);
      B(p, white, -0.4, 1.69, -3.1, 0.22, 1.66, 0.11);
      B(p, white, 0, 2.03, -3.12, 0.87, 0.83, 0.78, 2);
    });
  if (j === 11)
    add('altar', g.altar, (p) => {
      tent(p, pink);
      wedding(p, 0);
    });
  if (j === 14)
    add('exit', g.exit, (p) => {
      tent(p, gold, 1.87);
      B(p, mint, 0, 2.02, 0, 2.83, 4.07, 0.38);
      B(p, ink, 1.03, 1.89, 0.26, 0.28, 0.3, 0.36, 1);
    });
}

export function mission(view, b, q, t) {
  const g = q.game,
    add = view.add;
  if (g.hub && ['chase', 'escort'].includes(q.task))
    add('convoy', g.hub, (p) => {
      if (q.task === 'escort') {
        const base = car(p, orange);
        base.scale.set(2.34, 1.1, 2.46);
        B(p, white, 0, 2.17, 0, 4.84, 0.29, 8.69);
        house(p, gold, 0.88).position.set(0, 2.29, -1.66);
      } else propArt(p, { kind: 0, id: 5 });
    });
  if (q.task === 'test')
    for (const i of [2, 3])
      add('test' + i, mark(q, i), (p) => {
        if (i === 2) {
          tent(p, blue, 4);
          const fan = G(p, 0, 2.3, 0);
          B(fan, ink, 0, 0, 0, 3.86, 3.86, 3.86, 2);
          for (let j = 0; j < 4; j++)
            B(fan, white, Math.sin(j * 1.57), Math.cos(j * 1.57), 0, 0.51, 1.72, 0.2, 1).rotation.z =
              -j * 1.57;
          B(fan, gold, 0, 0, 0, 0.95, 0.95, 0.41, 1);
          return (a, q, t) => (fan.rotation.z = t * 4);
        }
        tent(p, pink, 3.3);
        const press = G(p, 0, 4, 0);
        B(press, steel, 0, 1.72, 0, 0.81, 4, 0.79);
        B(press, pink, 0, 0, 0, 5.37, 0.94, 3.57);
        for (let j = -3; j <= 3; j++)
          B(press, gold, j * 0.75, 0.07, 1.81, 0.39, 0.89, 0.11).rotation.z = -0.36;
        return (a, q, t) => (press.position.y = 0.56 + 3.3 * Math.abs(Math.sin(t * 1.6)));
      });
  if (
    !b.goal ||
    q.boss.hp ||
    ['city', 'test', 'chase', 'escort', 'convoy', 'defend', 'past', 'invade'].includes(q.task)
  )
    return;
  const tag = q.task;
  add(
    'cargo',
    b.goal,
    (p) => {
      switch (tag) {
        case 'boot':
        case 'rescue':
        case 'staff':
        case 'crew':
        case 'refuge':
        case 'save':
          puppet(p, { id: 3 }, white);
          break;
        case 'launch':
        case 'launchpad':
        case 'pods':
          propArt(p, { kind: 25, id: 3 });
          break;
        case 'oxygen':
        case 'fuel':
        case 'toll':
          B(p, white, 0, 1.3, 0, 1.2, 2.3, 1.2, 1);
          B(p, tag === 'oxygen' ? blue : pink, 0, 1.28, 0, 1.21, 0.87, 1.21);
          B(p, gold, 0, 2.47, 0, 0.65, 0.41, 0.64);
          break;
        case 'trade':
        case 'carrier':
          car(p, gold);
          break;
        case 'farm':
        case 'build':
        case 'bunker':
          house(p, white, 0.73);
          break;
        case 'choose':
          propArt(p, { kind: 31, id: 1 });
          break;
        case 'mow':
          for (let i = -2; i <= 2; i++)
            B(p, grass, i * 0.48, 0.79, 0.22 * Math.sin(i), 0.61, 1.69, 0.45, 3).rotation.z = 0.26 * i;
          break;
        default:
          key(p, gold);
          return (a, q, t) => (p.rotation.y = t * 1.6);
      }
    },
    tag,
    true,
  );
}
// Keep the running surface visible under several simultaneous countdowns.
const incidentRing = new TorusGeometry(0.5, 0.014, 5, 43);
export function hazard(p, a) {
  const ring = hoop(p, pink, 0, 0.26, 0, 2 * a.r),
    dial = hoop(p, white, 0, 0.29, 0, 1),
    drop = G(p);
  ring.geometry = dial.geometry = incidentRing;
  for (let j = 0; j < 8; j++) {
    const r = (j * tau) / 8;
    B(p, pink, Math.sin(r) * a.r * 0.83, 0.21, Math.cos(r) * a.r * 0.83, 0.21, 0.16, 0.79).rotation.y = r;
  }
  switch (a.label) {
    case 'House':
      if (a.delivery == null) house(drop, orange, 1.42);
      break;
    case 'Piano':
      piano(drop);
      drop.scale.setScalar(1.38);
      break;
    case 'Cake':
      wedding(drop, 2);
      break;
    case 'Duckling':
      goose(drop, gold).scale.setScalar(1.57);
      break;
    case 'Sunfall':
    case 'Meteor':
      B(drop, a.label === 'Sunfall' ? gold : ink, 0, 1.72, 0, 3.47, 3.55, 3.48, 1);
      B(drop, orange, 0, 3.08, 0, 3.41, 5.48, 3.41, 3);
      eyes(drop, 0, 1.49, 1.65, 1.64);
      break;
    case 'Hand':
      B(drop, peach, 0, 3.26, 0, 5.82, 4.11, 2.93);
      for (let j = 0; j < 4; j++) B(drop, peach, -2.12 + 1.41 * j, 1.47, 0, 1.36, 4.86, 1.32, 1);
      B(drop, peach, 3.51, 2.84, 0, 1.74, 4.62, 1.61, 1).rotation.z = 0.74;
      break;
    case 'Lightning':
      for (let i = -1; i <= 1; i++) B(drop, ice, i * 1.29, 3.22, 0, 3.04, 1.82, 2.87, 1);
      B(drop, gold, 0, 1.43, 0, 0.62, 3.24, 0.54).rotation.z = 0.28;
      break;
    case 'Stampede':
      car(drop, pink);
      break;
    case 'Fine print':
    case 'No receipt':
    case 'Review':
    case 'Overdue':
    case 'Eviction':
      B(drop, white, 0, 1.39, 0, 2.16, 2.77, 0.28);
      for (let j = 0; j < 4; j++) B(drop, j === 0 ? pink : ink, 0, 0.56 + j * 0.52, 0.16, 1.66, 0.23, 0.09);
      break;
    default:
      B(drop, pink, 0, 1.29, 0, 0.57, 1.88, 0.56);
      B(drop, white, 0, 0.047, 0, 0.63, 0.61, 0.62, 1);
      break;
  }
  return (a, q, t) => {
    const delay = Math.max(0, a.at - t);
    drop.position.y = Math.min(12, delay * delay * 12);
    dial.scale.setScalar(a.r * 2 * Math.min(0.96, delay));
    dial.visible = delay < 0.97;
    ring.position.y = 0.35 + 0.14 * Math.sin(t * 9);
  };
}
export function beacon(p, a) {
  const rim = hoop(p, gold, 0, 0.24, 0, Math.max(2.72, 2 * (a.reach || 2.85))),
    pin = G(p, 0, 3.7, 0);
  rim.geometry = incidentRing;
  hoop(p, ink, 0, 0.21, 0, rim.scale.x + 0.16).geometry = incidentRing;
  B(pin, ink, 0, 0.16, 0, 1.24, 1.26, 1.24, 3).rotation.x = Math.PI;
  B(pin, gold, 0, 0, 0, 1.06, 1.25, 1.05, 3).rotation.x = Math.PI;
  B(pin, white, 0, 0.96, 0, 0.35, 0.35, 0.34, 1);
  return (a, q, t) => {
    pin.position.y = 3.67 + 0.21 * Math.sin(t * 3.41);
    rim.position.y = 0.21 + 0.055 * Math.sin(t * 3.41);
  };
}
export function effects(view, b, q, t) {
  const add = view.add,
    x = q.boss;
  if (x.hp && x.wind)
    add('wind', x.aim, (p) => {
      const v = hoop(p, pink, 0, 0.53, 0, 6);
      B(p, pink, 0, 0.37, 0, 0.19, 0.15, 5.95);
      B(p, pink, 0, 0.37, 0, 5.91, 0.15, 0.19);
      return (a, q, t) => {
        v.scale.setScalar(6 - 3 * q.boss.wind);
      };
    });
  if (q.surge)
    add('wave', q.surge, (p) => {
      const bands = [ice, blue, white].map((c, j) => hoop(p, c, 0, 0.21 + j * 0.3, 0, 1));
      return (a, q, t) =>
        bands.forEach((band, i) =>
          band.scale.set(18 * (t - a.start) + i * 0.45, 18 * (t - a.start) + i * 0.45, 6),
        );
    });
  if (q.map === 10)
    add(
      'hoover',
      q.vacuum,
      (p) => {
        B(p, ink, 0, 0.45, 0, 5.01, 0.92, 3.73);
        B(p, pink, 0, 1.18, 0, 4.44, 1.52, 3.63, 1);
        B(p, steel, 0, 4, -1.6, 0.83, 7, 0.97).rotation.x = -0.44;
        eyes(p, 0, 1.58, 1.54, 3);
        const mouth = B(p, ink, 0, 0.87, 2, 3.91, 0.6, 0.81);
        return (a, q, t) => {
          mouth.scale.y = 0.72 + 0.41 * Math.sin(t * 9);
          p.rotation.y = Math.atan2(Math.cos(t * 0.76) * 23, Math.cos(t * 0.53) * 10);
        };
      },
      '',
      true,
    );
  if (q.map === 5 && q.railWarn > t)
    add('train', { x: q.tracks ? 6 : -6, z: 0 }, (p) => {
      B(p, pink, 0, 0.36, 0, 3.57, 0.48, 139);
      const engine = G(p);
      B(engine, ink, 0, 2.27, 0, 3.99, 4.17, 8);
      B(engine, gold, 0, 2.94, 4.11, 1.28, 1.33, 0.31, 1);
      for (const s of sides) B(engine, orange, s * 1.24, 1.42, 4.21, 0.61, 0.71, 0.36);
      return (a, q, t) => (engine.position.z = Math.max(-79, 72 - 85 * (q.railWarn - t)));
    });
  if (q.map === 11)
    add('faults', q.pad, (p) => {
      for (let i = 0; i < 6; i++) {
        const ray = G(p);
        ray.rotation.y = (i * Math.PI) / 3;
        for (let j = 0; j < 8; j++)
          B(ray, j % 2 ? orange : gold, 0, -0.65 - 0.48 * j, 6 + 3 * j, 1 + 0.42 * j, 0.43, 3.22).rotation.x =
            0.16;
      }
      return (a, q, t) => (p.rotation.y = -q.fissure / 3);
    });
  if (q.spout > t && q.map === 1)
    add('spout', q.pad, (p) => {
      for (let i = -3; i <= 3; i++) B(p, ice, i * 1.3, 2.7, 0, 0.95, 6.78, 1.12, 1).rotation.z = -i * 0.09;
    });
  for (const a of q.hazards) add('danger' + a.id, a, (p) => hazard(p, a));
  for (const f of q.fx)
    if (f.x === f.u && f.z === f.w)
      add('fx' + f.id, f, (p) => {
        const pieces = [];
        for (let j = 0; j < 9; j++)
          pieces.push(B(p, [pink, white, gold, blue, mint][(j + f.k) % 5], 0, 0, 0, 0.39, 0.76, 0.36));
        return (a, q, t) => {
          const tt = 1 - Math.max(0, a.end - t) / 0.26;
          pieces.forEach((v, j) => {
            const h = j * 2.4 + a.id;
            v.position.set(3.46 * tt * Math.sin(h), 0.41 + tt * 5.1 - tt * tt * 3.7, 3.46 * tt * Math.cos(h));
            v.rotation.set(h, tt * h, h * tt);
            v.scale.setScalar(0.54 * (1 - tt) + 0.21);
          });
        };
      });
}
