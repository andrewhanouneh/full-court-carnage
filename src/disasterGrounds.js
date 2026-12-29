import {
  front,
  bounded,
  body,
  dist,
  carve,
  block,
  nearest,
  team,
  living,
  heading,
  impulse,
  clamp,
} from './disasterSpace.js';
export const width = 9,
  height = 7;
export const tileNames = [
  'Open',
  'Barrier',
  'Spring',
  'Ice',
  'Whirlpool',
  'Belt east',
  'Belt north',
  'Cannon',
  'Portal',
  'Crater',
];
export const tileColors = [
  '#2c3453',
  '#ef7242',
  '#5ae6c1',
  '#91d4ff',
  '#e39afa',
  '#efba43',
  '#e4cf81',
  '#ff6474',
  '#ccc9ff',
  '#53465d',
];
export const layouts = [
  [
    'Sideways City',
    0,
    '800010007',
    '000030000',
    '056000650',
    '031090130',
    '056000650',
    '000030000',
    '700010008',
  ],
  [
    'Whale circuit',
    1,
    '100070001',
    '030000030',
    '880000088',
    '056040650',
    '020000020',
    '090010090',
    '700020007',
  ],
  ['Long jump', 5, '071000170', '006090600', '120060021', '030000030', '130000031', '206050602', '090080090'],
  ['Empty field', 0, ...Array(7).fill('000000000')],
];
export const layout = (i) => ({ map: layouts[i][1], tiles: layouts[i].slice(2).join('') });
export function cleanField(obj) {
  if (
    !Number.isInteger(obj?.map) ||
    obj.map < 0 ||
    obj.map > 11 ||
    typeof obj.tiles !== 'string' ||
    !/^\d{63}$/.test(obj.tiles)
  )
    return null;
  return { map: obj.map, tiles: obj.tiles };
}
export function openField(o) {
  const { q, t } = o;
  q.field = [];
  if (!q.custom) return;
  const data = q.custom === 2 ? q.city.foreignField : q.city.field;
  for (const [i, d] of Array.from(data.tiles).entries()) {
    if (!+d) continue;
    const v = bounded(
      q,
      q.size.x * (((i % width) - 4) * 0.206),
      q.size.z * ((Math.floor(i / width) - 3) * 0.263),
      1.7,
    );
    if (q.field.some((a) => dist(a, v) < 1.52)) continue;
    // Keep the central spawn and mission props available beneath player builds.
    const k = +d,
      slot = { ...v, id: i, k };
    q.field.push(slot);
    if (k === 1) block(o, v, 12, 4, { foe: true, wall: true });
    if (k === 9) carve(o, v, 2.26, 2.8);
    if (k === 7) slot.fire = t + 2 + (i % 4) * 0.36;
  }
  const gates = q.field.filter((a) => a.k === 8);
  gates.forEach((a, j) => {
    a.to = gates[(j + 1) % gates.length].id;
  });
}
export function fieldTick(o, dt) {
  const { q, t } = o;
  if (!q.field?.length) return;
  const players = living(q);
  for (const a of q.field) {
    if (a.k === 1 || a.k === 9) continue;
    if (a.k === 7) {
      if (t >= a.fire) {
        const target = nearest(a, [...q.mobs, ...players], 18);
        a.fire = t + 3.85;
        if (target) {
          a.aim = heading(a, target);
          o.hazard(target, 2.47, 1.8, 11, 'Zoning cannon');
        }
      }
      continue;
    }
    for (const b of [...players, ...q.mobs]) {
      if (b.h > 2.1) continue;
      const d = dist(a, b);
      if (d > (a.k === 4 ? 5.1 : 2.37)) continue;
      if (a.k === 2 && b.v <= 0) {
        b.v = 15;
        b.h = 0.36;
      }
      if (a.k === 3) {
        b.vx *= 1 + dt * 3;
        b.vz *= 1 + dt * 3;
      }
      if (a.k === 4) {
        const f = heading(a, b);
        b.vx += Math.cos(f) * dt * 39;
        b.vz -= Math.sin(f) * dt * 39;
        impulse(b, a, -dt * 11);
      }
      if (a.k === 5) b.vx += dt * 45;
      if (a.k === 6) b.vz -= dt * 45;
      if (a.k === 8 && !(b.teleported > t)) {
        const exit = q.field.find((v) => v.id === a.to);
        if (!exit || a === exit) {
          b.v = 11;
          continue;
        }
        b.x = exit.x;
        b.z = exit.z;
        b.v = 6;
        b.teleported = t + 2.6;
        o.burst(exit, 3);
      }
    }
  }
}
