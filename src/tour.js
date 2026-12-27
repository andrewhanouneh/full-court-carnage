import * as T from 'three';
export const venues = [
  ['Airball Airlines', 'Turbulence • Keep away from the cargo door', '#77d5ff', '#234365'],
  ['The Toilet Bowl', 'Flush • Jump out of the whirlpool', '#36ffcf', '#177b9a'],
  ['Grandma’s House', 'Slipper sweep • Duck out of the middle lane', '#ffc29b', '#914254'],
  ['Jurassic Jam', 'Stampede • Watch the raptor crossing', '#b1ef69', '#205533'],
  ['The Cheese Factory', 'Conveyors • Dodge the rolling cheese', '#ffcd22', '#bf4b24'],
  ['Highway to Hoops', 'Keep moving • Clear the truck lane', '#fbd352', '#314466'],
  ['Bermuda Triangle', 'Riptide • Avoid the shark and portal', '#49ffe5', '#173b8e'],
  ['Mount Dunkmore', 'Eruption • Stay on the cool court', '#ff722d', '#6b1321'],
  ['The Food Court', 'Runaway carts • Watch the crosswalk', '#fbaacf', '#583270'],
  ['Zero Gravity Gym', 'Gravity reversals • Steer in midair', '#64f5ff', '#17235f'],
  ['The Giant Bathroom', 'Soap slide • Dodge the duck convoy', '#ffe251', '#249eaf'],
  ['Hell’s Halftime Show', 'Fire jets • Move off the warning circles', '#ff3636', '#650c37'],
];
export const games = [
  ['Open season', 'match', 'Play four quarters with the entire chaos deck.'],
  ['Dunk or Die', 'versus', 'Score to add time. Steal seconds with eliminations.'],
  ['Protect the President', 'match', 'Escort the mascot through both baselines before the clock runs out.'],
  ['Hot Ball', 'versus', 'Tag someone with a shot to pass the fuse. Last survivor wins.'],
  ['The Floor Is Lava', 'versus', 'Keep to the shrinking hardwood or jump between floating pads.'],
  ['Gun Game', 'versus', 'Eliminations change your weapon. Finish with a foam finger.'],
  ['Giants vs Gremlins', 'versus', 'One giant against the tiny speedsters. Drop the giant to inherit the crown.'],
  ['Prop Madness', 'versus', 'Stand still to disguise yourself. Hunters rotate every 20 seconds.'],
  ['Basketball Royale', 'versus', 'Random gear, shrinking court. No second chances.'],
  ['Human Basketball', 'versus', 'Launch a rival with your bonus weapon. Aim them through the gold ring.'],
  ['Referee Simulator', 'match', 'Host calls disasters with H and J. The team needs 12 points in two minutes.'],
  ['Drunken Dodgeball', 'versus', 'Wobbly aim and bank shots. Dodge the ricochets.'],
  ['Chaos Roulette', 'match', 'A new rule every 20 seconds. Survive the quarter.'],
  ['Endless Carnage', 'zombies', 'Survive the waves. Every fifth wave brings a boss.'],
  ['Outbreak', 'zombies', 'Recover a beacon in each of three arenas and reach the helicopter.'],
  ['Last Stand', 'zombies', 'Defend the center generator through five waves. Repair it with J.'],
  ['Infected', 'versus', 'The first infected hunts the others. Death changes your team.'],
  ['Boss Rush', 'zombies', 'Eight headliners. Pick your next upgrade between fights.'],
  ['Midnight Madness', 'zombies', 'Limited ammo, a headlamp and a very dark court.'],
  ['Escort the Mascot', 'zombies', 'Keep the wandering bird alive through its return trip.'],
  ['Zombie Dodgeball', 'zombies', 'Kills load your bonus weapon with throwable undead.'],
  ['The Gauntlet', 'zombies', 'One wave per arena. Ten stops, one loadout.'],
];
export const bosses = [
  'The Final Referee',
  'Grandma Ruthless',
  'The Ballfather',
  'Chicken Supreme',
  'Coach Cardiac',
  'The Dunkin’ Dead',
  'The Negotiator',
  'The Entire Audience',
  'The Silent Partner',
];
export const powers =
  'Big Head Energy|Ankle Bankruptcy|Bottomless Gatorade|Human Cannonball|Hot Potato|Unpaid Interns|Dunk Magnet|Grandma’s Blessing|Double Trouble|Butterfingers|Inflation|Unlimited Budget|Pocket Tornado|Malpractice|Moon Shoes|Reverse Psychology|Rubber Bones|Emotional Support Goose|Main Character|Floor Is Lava|Protein Overdose|Possession|Oops, All Balls|Parental Supervision|Plot Armor'.split(
    '|',
  );
export const gear =
  'T-Shirt Cannon|Mascot Minigun|Hot Dog Howitzer|Folding Chair|Leaf Blower|Inflatable Slammer|Porta-Potty Launcher|Goose Gun|Money Gun|Refrigeraptor|Dunk Nuke|Foam Finger|Cadaver Catapult|Grave Digger'.split(
    '|',
  );
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(0.5, 14, 10),
  ring = new T.TorusGeometry(0.5, 0.065, 8, 36),
  cone = new T.ConeGeometry(0.5, 1, 12),
  mats = new Map();
export function shape(parent, col, x, y, z, w, h = w, d = w, form = 0) {
  const k = String(col);
  if (!mats.has(k))
    mats.set(
      k,
      new T.MeshStandardMaterial({
        color: col,
        roughness: 0.45,
        metalness: 0.13,
        emissive: col,
        emissiveIntensity: 0.17,
      }),
    );
  const m = new T.Mesh([cube, sphere, ring, cone][form], mats.get(k));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
export function group(parent, x = 0, y = 0, z = 0) {
  const m = new T.Group();
  parent.add(m);
  m.position.set(x, y, z);
  return m;
}
export const gold = '#ffbd17',
  red = '#ff253c',
  white = '#fff8e4',
  black = '#17132a',
  mint = '#19ffdc';
export function bird(p, c = gold) {
  shape(p, c, 0, 0.4, 0, 1.35, 0.85, 1, 1);
  shape(p, c, 0.39, 0.97, 0, 0.84, 0.84, 0.84, 1);
  shape(p, '#ff6812', 0.85, 0.88, 0, 0.56, 0.16, 0.5);
  for (const s of [-1, 1]) {
    shape(p, black, 0.56, 1.07, s * 0.34, 0.12, 0.12, 0.12, 1);
    shape(p, c, -0.14, 0.48, s * 0.46, 0.79, 0.43, 0.28, 1);
  }
}
export function vehicle(p, c) {
  shape(p, c, 0, 0.65, 0, 3, 0.8, 1.55);
  shape(p, white, 0.52, 1.38, 0, 1.4, 0.72, 1.4);
  shape(p, '#176085', 0.56, 1.5, 0, 1.38, 0.4, 1.44);
  for (const x of [-1, 1]) for (const z of [-0.7, 0.7]) shape(p, black, x, 0.36, z, 0.72, 0.72, 0.4, 1);
}
export function decorate(k, idx, batch) {
  const g = k.group,
    [name, , c, b] = venues[idx],
    m = group(g),
    o = group(g),
    sides = [-1, 1],
    box = (...a) => shape(m, ...a);
  k.upd.push((t) => {
    o.position.x = Math.sin(t * 0.6) * 6;
    o.rotation.y = t * 0.2;
  });
  for (const s of sides) {
    box(b, s * 11.9, 0.35, 0, 0.5, 0.7, 39);
    box(c, s * 11.9, 0.75, 0, 0.55, 0.08, 39);
    for (const z of [-18, -12, -6, 0, 6, 12, 18]) {
      const x = s * 15;
      switch (idx) {
        case 0:
          box(white, x, 5, z, 0.6, 13, 6);
          box(c, x - s * 0.4, 5, z, 0.3, 2.7, 1.9, 1);
          box(b, x - s * 1.6, 1, z, 2.4, 2.1, 3);
          box(b, x - s * 2, 2, z, 1, 2, 3);
          break;
        case 1:
        case 10:
          box(white, x, 5, z, 1, 12, 5.94);
          box(c, x - s * 0.6, 2, z, 0.4, 1, 6);
          box(b, x - s * 0.6, 8, z, 0.4, 1, 6);
          break;
        case 2:
          box(b, x, 2, z, 5, 4, 5.9);
          box('#a6604a', x, 4, z, 6, 1, 6);
          box(c, x, 6, z, 4, 4, 4, 1);
          box(white, x, 8, z, 3, 2, 3, 3);
          break;
        case 3:
        case 7:
        case 11:
          box(b, x, 3, z, 6, 7 + Math.cos(z * 1.5) * 4, 6, 3);
          box(c, x, 6, z, 3, 4, 3, 3);
          if (idx === 3) {
            box('#734b27', x - 2 * s, 4, z, 0.7, 8, 0.7);
            for (let i = 0; i < 4; i++) box('#348b51', x - 2 * s, 8, z, 7, 0.65, 2, 1).rotation.y = i;
          }
          break;
        case 4:
          box(black, x, 2, z, 4, 4, 5.8);
          box(c, x, 4, z, 4.2, 3, 5);
          for (let i = 0; i < 3; i++) box(b, x - 2.1 * s, 3.5 + i * 0.6, z + i - 1, 0.3, 0.64, 0.64, 1);
          break;
        case 5:
          box('#2e3341', x, -1, z, 7, 1, 6);
          box(white, x, -0.47, z, 0.3, 0.08, 3);
          break;
        case 6:
          box('#70401e', x, 1, z, 4, 2, 6);
          box('#422522', x, 5, z, 0.4, 11, 0.4);
          box(white, x, 7, z, 0.3, 5, 4).rotation.x = 0.3;
          break;
        case 8:
          box(b, x, 4, z, 4, 8, 5.97);
          box(black, x - 2 * s, 2.7, z, 0.2, 4, 5);
          for (let i = 0; i < 6; i++)
            box(i % 2 ? white : red, x - 2 * s, 5, z + i - 2.5, 4, 0.42, 1).rotation.z = s * 0.2;
          box(c, x - 2 * s, 6, z, 0.4, 0.85, 4);
          break;
        case 9:
          box(b, x, 3, z, 0.6, 8, 0.5);
          box(c, x, 7, z, 1, 1, 1, 1);
          box(c, 0, 12, z, 30, 0.25, 0.24);
          break;
      }
    }
  }
  if (idx === 0) {
    box(white, 0, 12, 0, 31, 1, 45);
    for (const s of sides) box(b, s * 11, 10, 0, 7, 4, 44, 1);
  }
  if (idx === 1) {
    box(white, 0, 4, -23, 23, 13, 4);
    box(c, 6, 7, -20.8, 4, 0.7, 0.6);
    box(white, 0, 1, 0, 29, 43, 5, 2).rotation.x = Math.PI / 2;
  }
  if (idx === 2) {
    box('#6c3422', 0, 0, -22, 28, 7, 4);
    box(b, 0, 6, -22, 27, 7, 3);
    for (const s of sides) box(c, s * 8, 4, -20, 6, 7, 2, 1).rotation.z = s * 0.4;
  }
  if (idx === 3) {
    shape(o, '#62b858', 0, 0, 0, 6, 5, 5, 1);
    shape(o, '#62b858', 0, 1, 2, 6, 3, 6);
    shape(o, red, 0, 0, 4, 5, 0.45, 3);
    for (const s of sides) {
      shape(o, white, s * 2, 2, 2, 1.8, 1.8, 1.8, 1);
      shape(o, black, s * 2, 2, 2.7, 0.7);
      for (let i = -2; i < 3; i++)
        shape(o, white, i, 0.3 + s * 0.55, 5, 0.7, 1, 0.7, 3).rotation.z = s > 0 ? Math.PI : 0;
    }
    o.position.set(0, 6, -23);
  }
  if (idx === 5)
    for (const s of sides) {
      const truck = group(g, 14 * s, 0, 0);
      vehicle(truck, s > 0 ? red : gold);
      truck.scale.setScalar(2);
      truck.rotation.y = Math.PI / 2;
      k.upd.push((t) => (truck.position.z = s * (((t * 12) % 60) - 30)));
    }
  if (idx === 6 || idx === 1 || idx === 7 || idx === 11)
    box(idx === 6 || idx === 1 ? '#1077bd' : red, 0, -0.3, 0, 110, 0.38, 110);
  if (idx === 9) {
    box('#519bd1', 8, 3, -37, 27, 27, 27, 1);
    box(white, 8, 3, -37, 38, 38, 4, 2).rotation.x = 1.35;
    for (let i = 0; i < 55; i++) box(white, Math.sin(i) * 40, Math.cos(i * 73) * 20, Math.cos(i) * 40, 0.18);
  }
  if (idx === 10) {
    bird(o);
    o.position.set(0, 0, -24);
    o.scale.setScalar(7);
    box(white, 0, 12, 0, 32, 1, 44);
  }
  if (idx === 4) {
    box(b, 0, 10, -24, 30, 25, 3);
    for (let i = -2; i < 3; i++) box(gold, 5 * i, 5, -21, 2, 10, 2, 1);
  }
  if (idx === 8) {
    box(b, 0, 6, -24, 30, 16, 3);
    for (let i = -2; i < 3; i++) {
      box(gold, i * 5, 5, -21, 4, 1, 4, 1);
      box('#523524', i * 5, 6, -21, 4, 1, 4, 1);
      box(gold, i * 5, 7, -21, 4, 1.5, 4, 1);
    }
  }
  if (idx === 7 || idx === 11) {
    box(b, 0, 3, -30, 26, 28, 26, 3);
    box(red, 0, 15, -30, 6, 6, 6, 1);
    for (const s of sides) box(gold, s * 6, 17, -30, 3, 9, 3, 3).rotation.z = -s * 0.4;
  }
  batch(m);
}
