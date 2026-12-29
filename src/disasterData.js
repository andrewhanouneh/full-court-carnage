// Everything Disaster. Published series IDs are stable across saves and invitation links.
const words = (s) => s.split('|');
export const firstDisaster = 254;
export const arenas = [
  [
    'The Infinite Suburb',
    32,
    29,
    '#92d6be',
    '#46836a',
    'Use scenery at a house or fridge. The garden restores your size.',
  ],
  [
    'Belly of a Space Whale',
    18,
    46,
    '#471745',
    '#a03562',
    'Use the ribs to avoid the digestive tide. The spout launches you.',
  ],
  [
    'Supermarket at the End of Time',
    42,
    23,
    '#87c6ea',
    '#5d85b8',
    'Cross aisle seams to change the era. Watch for stampedes.',
  ],
  [
    'Tiny Planet Gary',
    50,
    25,
    '#160f3d',
    '#4985a9',
    'Launch from a pad. Use scenery in orbit three times to knock Gary into a moon.',
  ],
  [
    'The Falling Skyscraper',
    17,
    17,
    '#f39475',
    '#515080',
    'Find an elevator before the next floor gives way. Jump in free fall to open a chute.',
  ],
  [
    'The Never-Ending Train',
    10,
    70,
    '#f6a85f',
    '#9d5441',
    'Build to refit a car. Use scenery to switch tracks or detach a car.',
  ],
  ['The Moon Is Cheese', 33, 33, '#1d2147', '#cd872f', 'Mine through the rind. Avoid bubbling fondue.'],
  [
    'Flooded Shopping Mall',
    37,
    28,
    '#7dd5ed',
    '#297494',
    'Dive for loot or climb the escalators above the tide.',
  ],
  [
    'Illegal Theme Park',
    39,
    36,
    '#7a56b0',
    '#5c4392',
    'Build by a rail to reshape it. Use scenery to ride or bail.',
  ],
  [
    'Department of Gravity',
    27,
    27,
    '#353684',
    '#466486',
    'Use scenery to steal the gravity in a quadrant. Install it in another.',
  ],
  ['The Bedroom', 45, 32, '#f4b68d', '#846287', 'Stay behind blocks when the vacuum comes around.'],
  [
    'The Hatching Planet',
    30,
    30,
    '#511636',
    '#904345',
    'Jump the expanding fault lines. Beware the hatchling.',
  ],
];
export const titans = words(
  'Sir Quacksalot|The Landlord|The Last Brain Cell|The Cartfather|Wedding Cake of Judgment|The Infinite Hot Dog|Planet Kevin|The Porcelain Emperor|The Final Manager',
);
export const instruments = words(
  'House Launcher|Portable Rush Hour|Reverse Vacuum|Gravity Stapler|Divorce Cannon|Pocket Ocean|Unemployment Ray|Receipt Whip|Grand Piano Sniper|Mortgage Launcher|Time Blender|Glue Geyser|Remote Control|Portable Roundabout|Goose Cannon|Planetary Golf Club|Cloning Photocopier|Bad Idea Button',
);
export const mutations = words(
  'Main Character|Cartoon Physics|Infinite Legs|Weaponized Nostalgia|Personal Gravity|Legal Immunity|Reverse Damage|Pocket Dimension|Emergency Evolution|Unpaid Intern Army|Infinite Momentum|Object Possession|Too Angry to Die|The Universe Owes Me One',
);
export const haunting = words(
  'Poltergeist|Guardian Angel|Thundercloud|Horde Commander|Living Engine|Traffic Cone|Mini Planet|Parasite',
);
export const professions = words(
  'Architect|Mechanic|Accountant|Influencer|Chiropractor|Mime|Union Rep|Delivery Driver|Magician|Personal Trainer|Interior Designer|Meteorologist|Tow Truck Driver|Copycat|Substitute Teacher',
);
export const calamities = words(
  'Gravity on lunch|Emotional vehicles|Sunfall|Nested apocalypse|Migrating houses|Folded map|Carbonated ocean|Seat exchange|Hand of zoning|Orbital duel|Mandatory apologies|Parallel pileup',
);
export const ads = words(
  'This traffic report was brought to you by a parked car.|Need a smaller home? Have a larger accident.|Try Thursday milk. Now available on other days.|We put the fun in nonrefundable.|At Gary Insurance, we have also lost your paperwork.|Rib City. Currently inside a whale.|Ask a goose if bread is right for you.|Try the new gravity. Same direction, fewer calories.|No appointment? Our piano will come to you.|We are legally required to call this a sandwich.',
);
export const jobs = [
  [
    'Divorce Simulator',
    'Take the marked fixtures home. Smash the walls to release plumbing and foundations.',
    0,
  ],
  [
    'The Floor Is Financially Unstable',
    'Buy a lot, collect rent, then build a monopoly. Debt shakes the block.',
    9,
  ],
  ['Human Bowling', 'Roll through the pins. Others can move pins or build bumpers. Roles rotate.', 4],
  [
    'Bring Your Own Apocalypse',
    'Pick a secret disaster. Light the fuses, then survive the combined forecast.',
    11,
  ],
  ['Grand Theft Furniture', 'Bolt furniture to your rolling fortress. Fire near a rival deck to raid it.', 0],
  ['The World’s Worst Uber', 'Pick up fares, follow passenger demands and earn stars at drop-off.', 5],
  ['Competitive Parenting', 'Fetch the giant toddler’s latest demand before the tantrum.', 10],
  [
    'Hide and Seek • Property Edition',
    'Disguise yourself at a prop. Seekers tag impostors. Beat the scanner.',
    0,
  ],
  ['One Brain, Eight Idiots', 'Pilot one creature together. Move limbs, reach gates and stomp on cue.', 3],
  ['HOA Civil War', 'Build home extensions. Defend them against inspectors or tear down a rival annex.', 0],
  ['The Last Parking Spot', 'Steal the moving parking spot. Brake inside it and hold it through traffic.', 7],
  ['Wedding Crashers', 'Complete the ceremony or steal the rings. Send the cake down the aisle.', 8],
  [
    'Reverse Battle Royale',
    'Claim expanding beacons. In versus, survive three wrecks or haunt the survivors.',
    11,
  ],
  [
    'Competitive Time Travel',
    'Record a run. Intercept past couriers or rewind to bank deliveries in both timelines.',
    2,
  ],
  [
    'The Escaping Escape Room',
    'Collect keys in order, catch the moving exit and escape the room that contains it.',
    9,
  ],
];
export const journeys = [
  [
    'The Last Warehouse on Earth',
    'Fortify the tills, rescue the staff and take on the membership inspector.',
    2,
  ],
  [
    'Zombie Road Trip',
    'Keep your rig running across a dangerous country. Refuel, rescue and survive the night.',
    0,
  ],
  [
    'The Neighborhood That Fought Back',
    'Find the infection, face the hungry streets and choose their fate.',
    0,
  ],
  ['Dead Space Department', 'Restore oxygen, seal the breaches and launch the last escape pods.', 9],
  ['The 100-Day Apocalypse', 'One hundred saved days. Each dawn adds a crisis. Stop the undead moon.', 11],
];
export const chapters = words(
  'Lawn mower derby|Founding day|Patient zero|The hungry street|Eviction notice|Mobile fortress|The big flood|Flight deck|Cart civilization|Launch window|Planetary dispute|Oops, no universe|Replacement parts|Uninvited neighbors|The city we left behind',
);
export const buildings = words(
  'Home|Garage|Diner|Museum|Lab|Spaceport|Watchtower|Farm|Arena|Barricade|Clinic|Ballot box',
);
export const bylaws = words(
  'Free healthcare|Turbo lanes|Double rent|Low gravity|Right to repair|Free goose Fridays',
);
export const disasters = [];
function add(title, z, brief, type, index = 0, map = 0) {
  const i = disasters.length;
  disasters.push({
    title,
    kind: z ? 'zombies' : 'match',
    brief,
    type,
    index,
    map,
    place: i % 12,
    theme: i % 12,
    prop: i % 12,
    boss: i % 7,
  });
}
function pair(title, brief, type, i, map) {
  for (const z of [false, true]) add(title + (z ? ' • Undead' : ''), z, brief, type, i, map);
}
pair(
  'Whymania Infinity War',
  'From one lawn mower to a war between realities. Fifteen chapters, saved after every victory.',
  'war',
  0,
  0,
);
jobs.forEach(([name, tip, map], i) => pair(name, tip, 'party', i, map));
journeys.forEach(([name, tip, map], i) => add(name, true, tip, 'campaign', i, map));
pair(
  'Whyopolis • City Hall',
  'Build a shared city, recruit neighbors and hold an election. Your city returns for the siege.',
  'city',
  0,
  0,
);
pair(
  'Crash Test County',
  'Build together at the pit, board the machine and pass the crash wall, wind tunnel and crusher.',
  'lab',
  0,
  10,
);
titans.forEach((name, i) =>
  pair(
    name,
    'Break the marked weak points. Dodge the red zones and finish the last phase.',
    'boss',
    i,
    [1, 4, 9, 2, 8, 5, 3, 7, 0][i],
  ),
);
pair(
  'Disaster Roulette',
  'Choose a catastrophe, stack powers and survive five escalating votes.',
  'roulette',
  0,
  11,
);
pair(
  'Carrier Combat',
  'Share the helm, deploy smaller machines and capture the enemy launch deck.',
  'carrier',
  0,
  7,
);
export const disasterFor = (n) => disasters[n - firstDisaster];
export const lastDisaster = firstDisaster + disasters.length - 1;
export const colors = words('#36f2ca|#ff6375|#ffda4e|#6bb5ff|#d596ff|#fbaa65|#a6f358|#fff7e9');
export const moves = words(
  'Objective|Board / exit|Build|Activate rig|Fuse power|Ghost skill|Vote|Use scenery|Pit crew|Repair|Eject pod|Copy plan',
);
export const epicKey = 'why-everything-v1';
export const chapterMaps = [0, 0, 2, 0, 4, 5, 7, 7, 6, 9, 3, 11, 1, 8, 0];

// The host's sealed forecast stays off room invitations and start packets.
export function roomConfig(config) {
  if (!(config?.league?.mode >= firstDisaster)) return config;
  const { forecast, pattern, ...league } = config.league;
  return { ...config, league };
}
