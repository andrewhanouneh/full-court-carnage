import {disasters as everything} from './disasterData.js'
import {list as series} from './infinityData.js'
// Stable room numbers. Each entry selects a ruleset, arena, set piece and headline fight.
export const titans =
  'The Landlord|Grandma Oblivion|The Final Customer|Kevin|Parking Emperor|The Almighty Pigeon|CEO of Gravity|Motherboard-in-Law|Inflatable Dictator|DMV|The Lunar Coach|The Final Final Boss|The Button Installer'.split(
    '|',
  );
export const perks =
  'Main Character|Confidence|Pocket Retirement|Leg Day|Unlimited Budget|Physics License|Forklift Certified|Good Lawyer|Backpack Turret|Plot Armor|Friendship'.split(
    '|',
  );
export const weapons =
  'Dunk Tank|Ankle Mortgage|Rebound Reactor|Orbital Three|Traveling Violation|Free Throw Singularity|Entire Bench|Championship Ring|Emotional Support|Portable Divorce|Breadwinner|Leaf Blower|Microwave|Warranty Voider|Folding Chair|Office Printer|Giant Banana'.split(
    '|',
  );
export const mutants =
  'Karen|Trainer|Realtor|Influencer|Mascot|Lawyer|Magician|Referee|Chiropractor|Courier|Grandma|Basketball Dad|Choir|Union Rep|Mime'.split(
    '|',
  );
export const routes = [];
const add = (title, kind, brief, place, prop, boss) => routes.push({ title, kind, brief, place, prop, boss });
const game = (name, tip, map, prop, vs = true) =>
  add(name, vs ? 'versus' : 'match', tip, map, prop, routes.length);
game(
  'Grand Theft Basketball',
  'L to steal a vault bag. Bank three at the opposite hoop. Getting hit drops the bag.',
  8,
  3,
);
game('Divorce Court', 'L to claim furniture. Hold a majority of five assets for 25 seconds.', 9, 4);
game(
  'Protect the Ankles',
  'Stay close to escort the president to the far hoop. Clear the attackers before the VIP falls.',
  5,
  11,
  false,
);
game('Lasagna Rising', 'Ride garlic bread lifts over the sauce. Collect five layers with L.', 2, 1);
game('Funeral Hoops', 'Quietly lay four wreaths with L. Firing calls mourners.', 12, 10, false);
game(
  'Unpaid Intern',
  'L to stamp six files. Sabotage the other interns by beating them to the printer.',
  13,
  7,
);
game('Tax Evasion Royale', 'L to take cash. Stay away from the auditor and hold 500 dollars.', 8, 7);
game('Reverse Prop Hunt', 'Hunt runaway chairs. Use L before they ram you. Catch six.', 2, 1, false);
game(
  'One Giant Idiot',
  'Guide a giant downcourt together. Stand beside him and use L to move your limb.',
  9,
  6,
  false,
);
game(
  'The Worst Road Trip',
  'L at service stops to fuel the RV. Stay near it and keep the engine alive.',
  11,
  3,
  false,
);
game(
  'Competitive Groceries',
  'Race for six ingredients. L at the listed aisle. Wrong items slow you down.',
  2,
  13,
);
game(
  'The Last Brain Cell',
  'One shared energy bar. L to install five batteries. Stick together to recharge.',
  10,
  9,
  false,
);
export const campaigns = [
  ['Mall Is Still Open', 'salvage rotor blades', 0, 0, 0],
  ['Deadliest Cruise', 'restock the buffet before it sinks', 3, 12, 1],
  ['Terminal Illness', 'recover baggage for takeoff', 8, 3, 4],
  ['Last Supper Buffet', 'serve the last customers', 2, 1, 2],
  ['Suburban Nightmare', 'board up the block', 5, 4, 7],
  ['Canadian Outbreak', 'defrost the syrup pumps', 9, 8, 5],
  ['Undead University', 'turn in your finals', 13, 7, 9],
  ['Space Jammed', 'seal the airlocks', 10, 9, 10],
  ['The Wrong Hospital', 'recover donor hearts', 1, 6, 6],
  ['Frightland', 'restart the ghost train', 7, 5, 8],
  ['Apocalypse Cancelled', 'cut the broadcast feeds', 14, 11, 11],
];
campaigns.forEach(([name, job, p, l, b]) =>
  add(
    name,
    'zombies',
    'L to ' + job + '. Survive three waves, beat ' + titans[b] + ' and return to center.',
    p,
    l,
    b,
  ),
);
const maps = [
  ['Infinite Elevator', 'Catch a lift before the floor changes.', 7],
  ['Regular Kitchen', 'Dodge blender suction and spinning blades.', 2],
  ['Inside a Basketball', 'Time the giant bouncing pulse.', 10],
  ['Interstate', 'Jump the oncoming traffic.', 11],
  ['Inverted Suburb', 'Gravity reverses on the whistle.', 5],
  ['The Trampoline', 'Chain launch pads to clear the pit.', 9],
  ['Inside the MVP', 'The heartbeat pushes everyone outward.', 1],
  ['Tax Office', 'Shredders charge a toll.', 13],
  ['Laundromat of Time', 'Step into a spin cycle to teleport.', 12],
  ['Orbital Food Court', 'Drift between falling condiments.', 10],
  ['Volcano Wedding', 'Stay above the lava line.', 6],
  ['Moving City', 'Fight the moving pavement.', 5],
  ['Ocean of Basketballs', 'Surf a rolling tide.', 3],
  ['Retail Backrooms', 'Watch for haunted forklifts.', 0],
];
const venues = (z) =>
  maps.forEach(([name, tip, p], i) =>
    add(
      name + (z ? ' • Dead Shift' : ''),
      z ? 'zombies' : 'versus',
      tip + (z ? ' Claim four rings with L and survive three waves.' : ' First to six rings with L wins.'),
      p,
      i,
      i % 12,
    ),
  );
venues(false);
titans
  .slice(0, 12)
  .forEach((name, i) =>
    add(
      name,
      'match',
      'Beat ' + name + '. Use L at the red button to roll a weapon and a perk. Dodge the warning circles.',
      [5, 12, 2, 9, 8, 0, 10, 1, 7, 13, 10, 14][i],
      (i + 2) % 14,
      i,
    ),
  );
add(
  'The WHY Button',
  'match',
  'L on the red button five times. Survive each disaster and defeat the installer.',
  9,
  5,
  12,
);
add(
  'The Unnecessary Story',
  'match',
  'Fight through the eviction, the moon heist and the credits. L at the button to change your loadout.',
  0,
  0,
  0,
);
add(
  'Catastrophe Lab',
  'match',
  'L to build at a ring. Trigger the button to change physics. Build ten devices. Each pulls the room toward its anchor for seven seconds.',
  9,
  8,
  6,
);
for (const z of [false, true])
  add(
    'Whyopolis' + (z ? ' • Lockdown' : ''),
    z ? 'zombies' : 'match',
    'L to work, buy property or drive. Earn three deeds, pass a law at the button, defeat the mayor and return by train.',
    5,
    11,
    4,
  );
venues(true);
add(
  'The Kevin Clause',
  'versus',
  'One player wears the moon. L to slam nearby challengers. Score five KOs as Kevin or take the crown by defeating him.',
  9,
  2,
  3,
);
add(
  'Horde Payroll',
  'zombies',
  'L to secure four rings. Fallen teammates join the horde payroll. L spends their haunting charge to send new enemies. Clear wave three and extract.',
  8,
  13,
  8,
);
add(
  'Whyopolis • Open City',
  'match',
  'No timer. L at outer beacons to take jobs, deliver cargo and build a business. L at the train to cash out.',
  5,
  11,
  4,
);
add(
  'Whyopolis • Midnight Shift',
  'zombies',
  'Endless waves. Expand four businesses, clear local infestations and leave by train when ready.',
  5,
  11,
  4,
);
add(
  'Moon Heist • World Tour',
  'match',
  'Fight thirteen bosses across the league. Complete each stage objective with L in the glowing ring. L at center triggers a disaster.',
  5,
  0,
  0,
);
add(
  'Moon Heist • Dead Tour',
  'zombies',
  'Thirteen waves, thirteen arenas. Take out the boss and secure each objective before the next stop.',
  5,
  0,
  0,
);
import { events as complaintEvents } from './complaintData.js';
import {runs} from './orbitWorld.js'
routes.push(...complaintEvents);
routes.push(...runs.map(([title,kind,brief],i)=>({title,kind,brief,place:i,theme:i,boss:i%7,prop:i})))
routes.push(...series,...everything)
export const extension = routes.map((r) => [r.title, r.kind, r.brief]);
export const routeFor = (mode) => routes[mode - 85];
