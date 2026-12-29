import { group as G, shape as B } from './tour.js';
import { ink, white, blue, orange, pink, mint, gold, house, hoop } from './disasterStage.js';
import { colors } from './disasterData.js';
import { car, furniture, eyes } from './disasterProps.js';
import { dist, tau, ground, team } from './disasterSpace.js';
import { trafficAt, carsPerLane, laneCount } from './disasterRules.js';

const sides = [-1, 1],
  glass = '#91e6f7',
  steel = '#667890',
  violet = '#7b49bb';

// The cars are analytic outside a wreck. Purposely small geometry, batched by
// the same renderer as the rigs. The stripes remain legible above floodwater.
function traffic(view, b, q, t) {
  const cars = q.game.parkingCars;
  const wrecked = new Map(cars.wrecks.map((a) => [a.i, a.until]));
  for (let i = 0; i < laneCount * carsPerLane; i++) {
    const a = trafficAt(q, t, i),
      end = wrecked.get(i) || 0;
    if (end > t + 0.01 && end < t + 10.4) continue;
    if (end) a.x = trafficAt(q, end - 12, i).x;
    if (dist(b, a) > (view.low ? 18 : 29) || dist(a, q.game.parking) < 3.35) continue;
    a.h = Math.max(0, (q.tide || 0) - ground(q, a.x, a.z, t));
    const p = view.add('commute' + i, a, (p) => {
      const c = [pink, orange, white, blue, gold, mint, violet][i % 7];
      const sedan = i % 5 !== 0;
      B(p, ink, 0, 0.41, 0, 1.48, 0.4, 2.64);
      B(p, c, 0, 0.83, 0, 1.63, 0.52, 3.22);
      B(p, sedan ? glass : steel, 0, 1.31, -0.2, 1.38, sedan ? 0.53 : 1.07, sedan ? 1.71 : 2.4);
      B(p, sedan ? c : white, 0, sedan ? 1.57 : 1.86, -0.2, 1.46, 0.16, sedan ? 1.66 : 2.42);
      for (const s of sides) {
        B(p, white, 0.5 * s, 0.86, 1.62, 0.43, 0.22, 0.08);
        B(p, pink, 0.53 * s, 0.81, -1.62, 0.39, 0.26, 0.08);
      }
      for (const s of sides) B(p, ink, 0, 0.4, 0.89 * s, 1.78, 0.71, 0.69);
    });
    if (!p) continue;
    const dt = end ? t - end + 12 : 0;
    p.rotation.set(dt * 4, a.angle, dt * 3);
    p.position.y = end ? Math.max(0, dt * 11 - dt * dt * 6) : 0.03 * Math.sin(i + t * 7);
  }
}
function apartment(p, n, owner) {
  const y = 2.05 * n,
    c = colors[owner % 8];
  if (n !== 0) {
    house(p, c, 0.86).position.y = y;
    return;
  }
  B(p, c, 0, 0.96, 0, 3.56, 1.92, 2.94);
  for (let j = 0; j < 3; j++) B(p, ink, (j - 1) * 1.06, 0.84, 1.5, 0.99, 1.44, 0.14);
  for (let j = 0; j < 5; j++) {
    const stripe = B(p, j % 2 ? white : pink, (j - 2) * 0.74, 1.81, 1.91, 0.74, 0.18, 1.2);
    stripe.rotation.x = 0.37;
  }
  B(p, blue, 0, 0.94, 1.58, 0.78, 1.38, 0.06);
}
export function lot(p, a, q) {
  const c = a.owner >= 0 ? colors[a.owner % 8] : gold;
  const space = q.index === 1 ? q.size.x * 0.27 : 5;
  const pad = G(p);
  for (const s of sides) {
    B(pad, c, s * space * 0.486, 0.08, 0, 0.105, 0.094, space * 0.98);
    B(pad, c, 0, 0.08, s * space * 0.486, space * 0.98, 0.094, 0.105);
  }
  if (a.level) {
    for (let n = 0; n < a.level; n++) apartment(p, n, a.owner);
  } else {
    const s = G(p);
    B(s, white, 0, 0.91, 0, 0.19, 1.81, 0.22);
    B(s, ink, 0, 1.59, 0, 1.96, 0.92, 0.22);
    B(s, gold, 0, 1.55, 0.12, 1.8, 0.69, 0.09);
    for (let n = 0; n < a.value; n++)
      B(s, ink, (n - (a.value - 1) * 0.5) * 0.16, 1.54, 0.18, 0.085, 0.43, 0.06);
  }
}
function outskirts(view, q, t) {
  const g = q.game;
  // Anchor each rail to the actual cone terrain even while the planet folds.
  for (const side of [0, 1]) {
    const r = side ? g.outer : g.inner,
      x = r * q.size.x,
      z = r * q.size.z;
    const n = side ? 48 : 28;
    for (let i = 0; i < n; i++) {
      const h = (i * tau) / n;
      const a = { x: x * Math.sin(h), z: z * Math.cos(h) };
      const p = view.add('edge' + side + ':' + i, a, (p) => {
        B(p, side ? glass : pink, 0, 0.32, 0, 1, 0.22, 0.28);
        if (i % 3 === 0) {
          B(p, ink, 0, 1.31, 0, 0.06, 2.62, 0.28);
          B(p, side ? mint : orange, 0.27, 2.38, 0, 0.61, 0.72, 0.19);
        }
      });
      p.rotation.y = h;
      p.scale.x = ((x * tau) / n) * 1.05;
    }
  }
}
function movingRoom(p) {
  const corners = [];
  for (const x of sides)
    for (const z of sides) {
      const arm = G(p, x * 4.15, 0, z * 4.15);
      corners.push(arm);
      B(arm, ink, 0, 2.24, 0, 0.56, 4.53, 0.56);
      B(arm, mint, 0, 4.72, 0, 0.94, 0.94, 0.94, 1);
      B(arm, orange, 0, 0.48, 0, 1.34, 0.61, 1.26);
      B(arm, ink, 0, 0.14, 0.06, 1.36, 0.67, 1.44, 1);
    }
  const leaves = [];
  for (let j = 0; j < 4; j++) {
    const edge = G(p);
    edge.rotation.y = (j * Math.PI) / 2;
    B(edge, steel, 0, 4.32, 4.15, 8.16, 0.44, 0.48);
    B(edge, glass, 0, 4.13, 4.42, 8, 0.11, 0.06);
    const door = G(edge, 0, 4.16, 4.12);
    leaves.push(door);
    for (const s of sides) B(door, blue, s * 3.14, -1.68, 0, 1.47, 3.41, 0.32);
    B(door, gold, 0, -0.74, 0, 4.85, 1.46, 0.34);
    eyes(door, 0, -0.67, 0.12, 1.4);
  }
  return (a, q, t) => {
    leaves.forEach((v, i) => (v.rotation.x = q.game.door === i ? -1.22 : 0));
    corners.forEach((v, i) => {
      v.position.y = Math.abs(Math.sin(t * 6 + i * 2.5)) * 0.37;
      v.rotation.x = Math.sin(t * 6 + i * 2.5) * 0.09;
    });
  };
}
export function floatScene(view, b, q, t, item, wedding) {
  const g = q.game,
    add = view.add,
    j = q.index;
  if (j === 0)
    for (const f of g.deliveries) {
      const u = q.crew[f.owner];
      if (!u) continue;
      const siblings = g.deliveries.filter((a) => a.side === f.side && a.id < f.id).length;
      const loc = {
        x: u.home.x + ((siblings % 3) - 1) * 2,
        z: u.home.z + 2.7 + Math.floor(siblings / 3) * 1.8,
      };
      add('goods' + f.id, loc, (p) => {
        furniture(p, f.k, colors[f.owner]);
        p.scale.setScalar(0.72);
      });
    }
  if (j === 0 || j === 4)
    for (const a of g.items)
      if (a.held < 0 && a.hard) {
        add(
          'strap' + a.id,
          a,
          (p) => {
            for (const s of sides) B(p, steel, s * 0.67, 1, 0, 0.13, 2.12, 2.39);
            B(p, gold, 0, 1.14, 1.16, 0.68, 0.64, 0.16);
          },
          a.hard,
        );
      }
  if (j === 2)
    for (const a of g.insurance)
      add('claim' + a.id, a, (p) => {
        hoop(p, mint, 0, 0.09, 0, 3.25);
        B(p, mint, 0, 1.46, 0, 1.69, 0.47, 0.28);
        B(p, mint, 0, 1.46, 0, 0.47, 1.69, 0.28);
        return (a, q, t) => {
          p.visible = t > a.last;
          p.rotation.y = t;
        };
      });
  if (j === 4)
    for (const fort of g.bases) {
      const modules = q.race ? g.modules.filter((m) => m.owner === fort.owner) : g.modules;
      add(
        'fortress' + fort.owner,
        fort,
        (p) => {
          const color = fort.owner >= 0 ? colors[fort.owner % 8] : gold;
          const base = car(p, color);
          base.scale.set(2.5, 1, 1.8);
          B(p, ink, 0, 1.98, 0, 5, 0.37, 6.5);
          B(p, steel, 2.3, 3.96, 2.9, 0.09, 5, 0.09);
          B(p, color, 1.5, 6.12, 2.9, 1.72, 1.06, 0.11);
          for (const [n, module] of modules.entries()) {
            const a = G(
              p,
              n % 2 ? 1.1 : -1.1,
              2.16 + Math.floor(n / 6) * 2.01,
              -2 + Math.floor((n % 6) / 2) * 2,
            );
            furniture(a, module.k, colors[module.owner % 8]);
            a.scale.setScalar(0.85);
          }
          return (a, q, t) => {
            p.rotation.y = a.face;
            p.rotation.z = Math.sin(t * 3) * 0.04;
          };
        },
        modules.map((a) => a.id).join(),
        true,
      );
    }
  if (j === 7 && g.pulse > t)
    add('scan', q.crew[g.ball] || b, (p) => {
      const a = hoop(p, orange, 0, 0.5, 0, 1);
      return (b, q, t) => a.scale.set(24 * (1 + t - q.game.pulse), 24 * (1 + t - q.game.pulse), 2);
    });
  if (j === 10) traffic(view, b, q, t);
  if (j === 11) {
    if (g.bouquet.held < 0) add('bouquet', g.bouquet, (p) => wedding(p, 1), '', true);
    for (const a of g.cakes)
      add(
        'lob' + a.id,
        a,
        (p) => {
          wedding(p, 2);
          return (a, q, t) => (p.rotation.x = t * 7);
        },
        '',
        true,
      );
    for (let i = 0; i < g.ceremony; i++)
      add('vow' + i, g.altar, (p) => {
        const a = G(p, (i % 2 ? 1 : -1) * 3.4, 0, Math.floor(i / 2) * 1.81);
        wedding(a, i % 5);
      });
  }
  if ([6, 11].includes(j))
    for (const u of team(q))
      if (u.held >= 0) {
        const a = add(
          'lift' + u.id,
          u,
          (p) => {
            item(p, { id: u.held }, q);
            p.scale.setScalar(0.71);
          },
          u.held,
        );
        a.position.y = 2.97;
      }
  if (j === 12) outskirts(view, q, t);
  if (j === 14) add('outroom', g.shell, movingRoom);
}
