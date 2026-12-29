import { group as G, shape as B } from './tour.js';
import { ink, white, blue, orange, pink, gold, mint, house, hoop } from './disasterStage.js';
import { puppet, vehicleArt } from './disasterActors.js';
import { colors } from './disasterData.js';
import { monster } from './disasterCast.js';
import { body, dist, mark, front, team, ground } from './disasterSpace.js';
import { propArt, eyes } from './disasterProps.js';
const steel = '#97a1bb',
  leaves = '#85ef66',
  sand = '#f4bc72',
  ice = '#93e9fc',
  brown = '#974635';
const sides = [-1, 1];
function kiosk(p, x) {
  B(p, ink, 0, 0.19, 0, 3.96, 0.26, 3.27);
  switch (x.kind) {
    case 0: {
      B(p, white, 0, 0.87, 0, 3.46, 1.36, 1.52);
      B(p, ink, 0, 1.57, 0, 3.42, 0.1, 1.45);
      B(p, pink, 1.24, 1.72, 0.49, 0.63, 0.27, 1.55);
      B(p, blue, -0.94, 1.88, -0.24, 0.91, 0.61, 0.61);
      B(p, ink, 0.99, 2.51, -0.46, 0.24, 2.45, 0.19);
      B(p, gold, 0.99, 3.81, -0.46, 1.51, 0.95, 0.27);
      for (let i = 0; i <= x.id; i++)
        B(p, ink, 1.01 + (i - x.id * 0.5) * 0.37, 3.81, -0.31, 0.15, 0.57, 0.05);
      break;
    }
    case 1:
      B(p, brown, 0, 0.69, 0, 3.48, 0.86, 2.86);
      for (let j = -1; j <= 1; j++)
        for (const s of sides) {
          const v = G(p, j * 0.96, 1.04, s * 0.6);
          B(v, leaves, 0, 0.53, 0, 0.09, 1.13, 0.09);
          B(v, leaves, s * 0.19, 0.62, 0, 0.36, 0.81, 0.26, 1).rotation.z = -s * 0.61;
          B(v, orange, 0, 1.16, 0, 0.67, 0.61, 0.63, 1);
        }
      break;
    case 2:
      for (let j = -1; j <= 1; j++) B(p, j ? steel : gold, 0, 0.61 + j * 0.23, j * 0.45, 3.14, 0.42, 0.45);
      hoop(p, blue, 0, 1.22, 0, 2.1);
      break;
    case 3:
      for (const s of sides) {
        B(p, pink, s, 1.11, 0, 1.43, 1.8, 0.94);
        B(p, white, s, 1.78, 0, 1.49, 0.94, 0.97);
        B(p, ink, s, 1.82, 0.5, 1.14, 0.61, 0.09);
        for (let n = 0; n < 3; n++) B(p, mint, s + 0.28 * (n - 1), 1.81, 0.56, 0.14, 0.41, 0.05);
      }
      B(p, orange, 0, 3.43, 0, 4.21, 0.37, 3.39);
      break;
    case 4:
      for (const s of sides) {
        B(p, steel, s * 1.43, 1.61, 0, 0.19, 3.22, 0.24);
        B(p, gold, s * 0.87, 2.09, 0, 1.19, 1.43, 0.28);
        for (let n = 0; n < 3; n++) B(p, ink, s * 0.87, 1.73 + n * 0.32, 0.15, 0.63, 0.14, 0.06);
      }
      break;
    case 5: {
      const actor = puppet(p, { id: 3 }, blue);
      hoop(p, mint, 0, 0.42, 0, 2.51);
      return (a, q, t) => actor({ id: 3, vx: 2, vz: 0, face: 0 }, q, t);
    }
    case 6:
      B(p, steel, 0, 1.34, 0, 2.71, 2.67, 1.43);
      B(p, ink, 0, 1.83, 0.74, 2.45, 1.13, 0.15);
      for (let j = -3; j <= 3; j++)
        B(p, j % 2 ? mint : blue, j * 0.26, 1.88, 0.84, 0.12, 0.4 + 0.25 * Math.sin(j * 3), 0.11);
      for (const s of sides) B(p, orange, 1.63 * s, 1.39, 0, 0.56, 2.16, 0.61, 1);
      break;
  }
}
export function district(view, b, q, t) {
  const { game: g, city: c } = q,
    add = view.add;
  for (const x of g.routes || [])
    if (!x.used && (!(x.kind < 2) || x.id >= q.progress))
      add('kiosk' + x.id, x, (p) => kiosk(p, x), x.kind, 3.17);
  for (const a of g.holes || [])
    add('hull' + a.id, a, (p) => {
      B(p, ink, 0, 0.12, 0, 3.56, 0.52, 3.56, 1);
      for (let j = 0; j < 5; j++) {
        const v = hoop(p, j % 2 ? ice : white, 0, 0.56 + j * 0.42, 0, 3.61 - j * 0.5);
        v.rotation.z = j * 0.51;
      }
      return (a, q, t) => {
        p.rotation.y = t * 2.9;
        p.scale.y = 1 + 0.31 * Math.cos(t * 3.36);
      };
    });
  for (const a of g.flags || [])
    add('claimpost' + a.id, a, (p) => {
      const flag = G(p, 0, 3.72, 0);
      B(p, ink, 0, 2.31, 0, 0.21, 4.73, 0.21);
      B(flag, colors[a.by % 8], 1.18, 0, 0, 2.38, 1.31, 0.19);
      B(flag, white, 0.77, 0, 0.1, 0.76, 0.73, 0.07, 1);
      return (a, q, t) => (flag.rotation.y = 0.61 * Math.sin(5 * t + a.id));
    });
  if (g.shelter)
    add(
      'motel',
      g.shelter,
      (p) => {
        house(p, blue, 1.35);
        B(p, ink, 2.31, 2.11, -1, 0.22, 4.6, 0.22);
        B(p, pink, 2.31, 4.23, -1, 3.13, 1.36, 0.21);
        B(p, white, 2.31, 4.22, -0.81, 2.54, 0.51, 0.12);
        const light = B(p, mint, 2.31, 4.24, -0.73, 2.36, 0.43, 0.12);
        return (a, q, t) => {
          light.scale.x = a.hp * 0.0236;
          p.rotation.z = Math.sin(t * 6) * (100 - a.hp) * 0.00082;
        };
      },
      '',
      5.6,
    );
  if (g.road?.night) view.scene.background?.set?.('#302947');
  const museum = q.props.find((a) => a.life && a.site != null && a.kind === 23);
  if (museum && c.titles) {
    const won = Array.from({ length: 9 }, (_, i) => i).filter((i) => c.titles & (1 << i));
    const id = won[Math.floor(t / 4.12) % won.length];
    const spot = { x: museum.x, z: museum.z, h: 3.8 + (museum.level - 1) * 0.39 };
    add(
      'trophy',
      spot,
      (p) => {
        const model = monster(p, id);
        model.root.scale.setScalar(0.35);
        hoop(p, gold, 0, 0.12, 0, 4.22);
        return (a, q, t) => {
          p.rotation.y = t * 0.8;
          model.tick(t, 1, 0.21, 0);
        };
      },
      id,
    );
  }
  const garage = q.props.find((a) => a.life && a.site != null && (a.kind === 21 || a.kind === 23));
  if (garage && c.trophyRig) {
    const plan = c.trophyRig.kit ? c.trophyRig : { kit: c.trophyRig };
    const pit = front(garage, 1.57, 3.8);
    add(
      'exhibit',
      pit,
      (p) => vehicleArt(p, plan, garage.owner || 0, false, true),
      JSON.stringify(plan),
      3.39,
      { ...plan, slot: 0, health: [], spin: t * 3.5, heading: t, mask: ~0 },
    );
  }
  if (!q.sites?.length || !c.citizens) return;
  const homes = q.props
    .filter((p) => p.life && p.site != null && (p.kind === 20 || p.kind === 22 || p.kind === 27))
    .slice(0, 6);
  for (const [i, h] of homes.entries()) {
    const a = front(h, t * 0.73 + 2.42 * i, 2.54);
    a.vx = 3;
    a.vz = 0;
    const u = add('resident' + i, a, (p) => puppet(p, { id: i }, colors[h.owner % 8]), i, true);
    if (u) {
      u.rotation.y = t * 0.73 + 2.42 * i + 1.57;
      u.scale.setScalar(0.78);
    }
  }
}
