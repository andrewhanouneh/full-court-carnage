import { series, rogues, isTown, rideFor, recipe } from './whyData.js';
import { extension,routeFor } from './unnecessaryData.js';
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
modes.push(...series, ...events,...extension);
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
export function campaign(c) {
  return c?.mode === 0 || c?.mode === 16;
}
export function leagueCfg(v) {
  if (!v || !Number.isInteger(v.mode) || !modes[v.mode]) return null;
  const c = { mode: v.mode };
  for (const [k, l] of Object.entries({
    place: places,
    boss: raids,
    ride: rides,
    arm: arms,
    mutation: mutations,
    rate: [0, 1, 2, 3],
    avatar: [0, 1, 2, 3],
    skin: [0, 1, 2],
    voice: [0, 1],
  }))
    c[k] = Number.isInteger(v[k]) && l[v[k]] !== undefined ? v[k] : 0;
  if (campaign(c)) {
    c.place = route[0];
    c.boss = 1;
  }
  if (c.mode === 4) c.ride = 0;
  if (isTown(c.mode)) {
    c.place = 5;
    c.boss = 23;
  }
  if (rideFor[c.mode] != null) c.ride = rideFor[c.mode];
  if (c.mode === 62) {
    c.work = recipe(v.work);
    c.boss = c.work[5];
  }
  if (c.mode >= 17) c.pet = Number.isInteger(v.pet) && v.pet >= 0 && v.pet <= 3 ? v.pet : 0;
  if(c.mode>=254)for(const [k,n] of Object.entries({world:14,slot:2,hero:9,forecast:11,pattern:3,ghostJob:7,mutation:13,arm:17}))c[k]=Number.isInteger(v[k])&&v[k]>=0&&v[k]<=n?v[k]:0;
  if(c.mode>=213){c.stage=Number.isInteger(v.stage)&&v.stage>=1&&v.stage<=15?v.stage:0;c.titan=Number.isInteger(v.titan)&&v.titan>=1&&v.titan<=10?v.titan:0}
  if(c.mode>=159){
 c.fusions=Array.isArray(v.fusions)?v.fusions.filter(x=>Number.isInteger(x)&&x>=0&&x<10).slice(0,3):[]
 c.recipe=Number.isInteger(v.recipe)&&v.recipe>=0&&v.recipe<12?v.recipe:0
 }
  if(c.mode>=85){c.place=routeFor(c.mode).place;c.boss=24+routeFor(c.mode).boss%6} else if (c.mode >= 65) {
    c.place = [5, 5, 2, 5, 5, 11, 8, 5, 9, 2, 2, 3, 10, 12, 2, 10,5,5,5,5][c.mode - 65];
    c.boss = c.mode >= 74 && c.mode <= 78 ? 24 + c.mode - 74 : 24;
    if (c.mode === 71) c.ride = 3;
  }
  return c;
}
