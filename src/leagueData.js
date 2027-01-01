import { series, rogues, isTown, rideFor, recipe } from './whyData.js';
import { extension,routeFor } from './unnecessaryData.js';
import { scheduled, isBooked } from './booked/program.js';
import { events, heads } from './wrongData.js';
const list = (s) => s.split('|');
export const modes = [
  [
    'Apocalypse Championship',
    'zombies',
    'Clear twelve chapters. Rescue the gold survivors and defeat every raid boss.',
  ],
  ['Fortress of the Dead', 'zombies', 'Build defenses. Rescue survivors for buffs. Survive endless waves.'],
  ['Raid Exhibition', 'match', 'Drop the headliner before the buzzer.'],
  ['Human Basketball', 'versus', 'Use L near a rival to grab, then aim and throw them through a hoop.'],
  ['Protect the President', 'versus', 'Escort the scooter VIP to the gold gate. Red team hunts the VIP.'],
  ['Dunkpocalypse', 'versus', 'Each basket destroys part of the arena. Watch for gaps.'],
  [
    'Bankrupt Ballers',
    'versus',
    'Shots cost cash. Score to refill your wallet. Go broke and fight with a chair.',
  ],
  ['Possession', 'versus', 'The glowing ball haunts its victim. Use L to possess a nearby rival.'],
  ['Basketball Prop Hunt', 'versus', 'Freeze to disguise yourself. The hunter rotates every 20 seconds.'],
  ['The Floor Is Nacho Cheese', 'versus', 'Climb the mint pads to escape the rising cheese.'],
  ['Dodgeball from Hell', 'versus', 'Time L to catch incoming fire and send it back.'],
  ['One Shared Brain Cell', 'match', 'Host moves. The first guest aims. Defeat the raid boss together.'],
  ['Reverse Battle Royale', 'versus', 'Stay within the growing zone. Mascots swarm the arena.'],
  ['The Hunger Gameshow', 'versus', 'Race to each gold spotlight. L votes for a disaster.'],
  [
    'Kill the Cameraman',
    'versus',
    'L swings your rivals’ cameras. Kill the operator to steal the broadcast.',
  ],
  ['Convoy of the Dead', 'zombies', 'Defend a mobile team vehicle for five waves. Repair with L.'],
  [
    'Remix Championship',
    'zombies',
    'A branching route. Spend cash on rescues and mutations to change your ending.',
  ],
];
modes.push(...series, ...events,...extension,...scheduled);
export const places = list(
  'Flying Shopping Mall|Inside a Giant Body|Endless Supermarket|Cruise Ship from Hell|World’s Largest Toilet|Suburban Apocalypse|Angry Volcano|Infinite Staircase|Interdimensional Airport|The Backyard|Basketball Moon|Moving Train|Retirement Home|Impossible Hotel|Meat Dimension',
);
export const bases = [7, 10, 4, 6, 1, 8, 7, 11, 0, 3, 9, 5, 2, 4, 10];
export const chapters = list(
  'Opening Night|Emergency Evacuation|Highway to Hell|Retirement Rampage|International Waters|Bad Neighborhood|Government Intervention|Medical Emergency|Lunar Lunacy|Reality Is Broken|Developer’s Basement|The Last Dunk',
);
export const missions = list(
  'Break three pieces of cover|Rescue a survivor|Board the armored bus|Destroy a red support|Climb above the flood|Build a turret|Earn $200|Buy a mutation|Launch past 8 m|Fuse two weapons|Trip both red switches|Score a basket',
);
export const route = [8, 0, 11, 12, 3, 5, 2, 1, 10, 13, 14, 6];
export const raids = list(
  'Grandma Apocalypse|The Entire Audience|The IRS|Matryoshka Mascot|The Basketball That Ate Earth|Lunch Lady|The Refrigerator|Final Final Referee|Four Horsemen|Almighty Toilet|The Developer|Server Hamster',
);
raids.push(...rogues, ...heads);
export const dead = list(
  'Flopper|Traveler|Sixth Man|Inflatable Tube Man|Centipass|Karen|Scalper|Referee|Benchwarmer|Dunk Tank|Divorce Lawyer|Mascot Parasite',
);
export const rides = list(
  'Mobility Scooter|Monster Truck|Rocket Cart|Attack Helicopter|Dinosaur|Mechanical Chicken|Ice Cream Truck|Hamster Ball|Armored School Bus|Jet Chair|Zombie Mount|Flying Couch',
);
export const arms = list(
  'Slam Dunk Railgun|Gravity Toilet|Tactical Refrigerator|Portable Hoop|Grandma Cannon|Referee Whistle|Shopping Cart Minigun|Ragdoll Magnet|Shotgun Wedding|Inflatable Hammer|Weapon Weapon|Portable Black Hole|Reverse Sniper|Insurance Fraud Launcher|Copy Machine|Tactical Piano|Finger Gun|Basketball Blender|Lawn Chair|Uninstall Button',
);
export const mutations = list(
  'Biblically Accurate Basketball|Infinite Arms|Main Character Syndrome|Leg Day|Corporate Sponsorship|Negative Gravity|Cloning Accident|Unstable Molecules|Rubber Bones|Unofficial Godhood|Pocket Dimension|Everything Explodes|Emotional Damage|Time Bankruptcy|Infinite Bounce|Communal Suffering|Mitosis|Temporary Employment',
);
export const disasters = list(
  'Moon repossessed|Raccoon referees|Safety inspection failed|Second court incoming|Body swap|Sentient basketball|Chicken ammo|Vehicle tornado|Senior discount|Hand of fate|Double apocalypse|Hostile announcer|Downhill court|Vending machine revenge',
);
export const jobs = list(
  'Board / exit|Barricade $20|Turret $60|Shock fence $40|Launch pad $25|Mutation $35|Fuse next weapon $60|Rescue / repair|Mode ability|Black market $45|Rebuild $50|Crowd vote|Ride special • ',
);
modes.forEach((m) => Object.freeze(m));
for (const tbl of [modes, places, bases, chapters, missions, route, raids, dead, rides, arms, mutations, disasters, jobs])
  Object.freeze(tbl);
const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const ownIndex = (v, k, len) => {
  if (!Object.hasOwn(v, k)) return null;
  const n = v[k];
  return Number.isInteger(n) && n >= 0 && n < len ? (n === 0 ? 0 : n) : null;
};
const ownRange = (v, k, lo, hi) => {
  if (!Object.hasOwn(v, k)) return null;
  const n = v[k];
  return Number.isInteger(n) && n >= lo && n <= hi ? (n === 0 ? 0 : n) : null;
};
const CFG_LIMITS = Object.freeze([
  ['place', places.length],
  ['boss', raids.length],
  ['ride', rides.length],
  ['arm', arms.length],
  ['mutation', mutations.length],
  ['rate', 4],
  ['avatar', 4],
  ['skin', 3],
  ['voice', 2],
]);
const DISASTER_LIMITS = Object.freeze([
  ['world', 14],
  ['slot', 2],
  ['hero', 9],
  ['forecast', 11],
  ['pattern', 3],
  ['ghostJob', 7],
  ['mutation', 13],
  ['arm', 17],
]);
export function campaign(c) {
  return isRecord(c) && Object.hasOwn(c, 'mode') && (c.mode === 0 || c.mode === 16);
}
export function leagueCfg(v) {
  if (!isRecord(v)) return null;
  const mode = ownIndex(v, 'mode', modes.length);
  if (mode === null) return null;
  const c = { mode };
  for (const [k, len] of CFG_LIMITS) c[k] = ownIndex(v, k, len) ?? 0;
  if (campaign(c)) {
    c.place = route[0];
    c.boss = 1;
  }
  if (c.mode === 4) c.ride = 0;
  if (isTown(c.mode)) {
    c.place = 5;
    c.boss = 23;
  }
  if (Object.hasOwn(rideFor, c.mode)) {
    const forced = rideFor[c.mode];
    if (Number.isInteger(forced) && forced >= 0 && forced < rides.length) c.ride = forced;
  }
  if (c.mode === 62) {
    c.work = recipe(Object.hasOwn(v, 'work') ? v.work : undefined);
    c.boss = c.work[5];
  }
  if (c.mode >= 17) c.pet = ownIndex(v, 'pet', 4) ?? 0;
  if (c.mode >= 254) for (const [k, hi] of DISASTER_LIMITS) c[k] = ownRange(v, k, 0, hi) ?? 0;
  if (c.mode >= 213) {
    c.stage = ownRange(v, 'stage', 1, 15) ?? 0;
    c.titan = ownRange(v, 'titan', 1, 10) ?? 0;
  }
  if (c.mode >= 159) {
    c.fusions = Object.hasOwn(v, 'fusions') && Array.isArray(v.fusions)
      ? v.fusions.filter((x) => Number.isInteger(x) && x >= 0 && x < 10).slice(0, 3)
      : [];
    c.recipe = ownIndex(v, 'recipe', 12) ?? 0;
  }
  if (isBooked(c.mode)) {
    c.place=0;
    c.boss=0;
    if([317,318,339,340].includes(c.mode))c.lastPlay=Object.hasOwn(v,'lastPlay')&&v.lastPlay===true;
  } else if (c.mode >= 85) {
    c.place = routeFor(c.mode).place;
    c.boss = 24 + (routeFor(c.mode).boss % 6);
  } else if (c.mode >= 65) {
    c.place = [5, 5, 2, 5, 5, 11, 8, 5, 9, 2, 2, 3, 10, 12, 2, 10, 5, 5, 5, 5][c.mode - 65];
    c.boss = c.mode >= 74 && c.mode <= 78 ? 24 + c.mode - 74 : 24;
    if (c.mode === 71) c.ride = 3;
  }
  return c;
}
