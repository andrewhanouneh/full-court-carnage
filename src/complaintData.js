const words = (s) => s.split('|');
export const worlds = words(
  'Basketball Planet|Grandma’s Purse|Endless Escalator|Wedding Crash|Kevin’s Brain|Galactic Gas|Lava Lagoon|Spin Cycle|Divine Retirement|Assembly Required|Rush Hour|The Unsinkable II|Bad Decisions Museum|Evil Twin Moon|Last Bathroom',
);
export const sports = words(
  'Elastic Eight|One Giant Idiot|Nugget Escort|Insurance Fraud|Cart Custody|Expensive Floor|Reverse Royale|The Unwitting Star|CEO Simulator|Musical Weapons|Worst Road Trip|Prop Hunt|Bad Idea Olympics|God Intern|Infinite Heist',
);
export const rules = words(
  'Stay linked. Bring four rings home together.|Share one robot. Take turns steering its fists into targets with L.|Stand near the nugget to escort it. Clear the mob before it gets eaten.|Fly through the air to earn $240 in claims. L on a ring to launch.|L at the cart to steal it. Take it to the gold goal three times.|Moving costs money. Reach five rings before going broke.|Stay in the growing safe zone for 60 seconds. Expect company.|The marked actor needs the rings. Everyone else hunts the actor.|The CEO collects rent. Staff seize three desks with L to take over.|Claim four rings before the music swaps your weapons and positions.|Drive through four checkpoints. Stop at a ring for roadside service.|Hide as a prop with L. Hunt the other props or sneak into four rings.|Complete a jump, a stunt drive and a long fall. L in a ring launches you.|The intern chooses disasters with J and casts with L. Survive 75 seconds.|Rob five vaults in a row. Each alarm brings reinforcements.',
);
export const nightmares = words(
  'Zombie Civilization|RV of the Dead|Mall Tycoon|Become the Horde|Last Employee',
);
export const shifts = words(
  'Build the settlement with L. Generate power before adding defenses.|Drive an RV through four supply stops. Passengers can repair with L.|Restock shelves at rings. Protect your rating against shoplifters.|Downed players can switch sides with L. Recruit the dead and evolve.|Work the register, mop spills and refill the freezer at the marked stations.',
);
export const bosses = words(
  'Last Substitute Teacher|HOA President|Inventor of Mondays|800-Foot Toddler|Customer Service|The Game Itself|Dennis',
);
export const attacks = words('Detention|Property tax|Time loop|Toy box|On hold|Runaway HUD|Late for work');
export const strains = words(
  'Influencer|Accountant|Trainer|Grandma|Builder|Lawyer|Chiropractor|DJ|Driver|Magician|Newlywed|Balloon Artist|Scientist|Bodybuilder|Referee',
);
export const guns = words(
  'Patent Pending|Foreclosure Cannon|Debt Collector|Support Brick|Reverse Vacuum|Gravity Stapler|Retirement Plan|Microwave|Portable Roundabout|Pocket Elevator|Unlicensed Dentist|Municipal Snowplow|Subscription Launcher|Emergency Goose|Basketball Big Bang',
);
export const rides = words(
  'Rocket chair|Mobile apartments|Pigeon cart|Mobility scooter|Giraffe|School mech|Flying diner|Dry submarine|Nested trucks|Parade float|Hamster wheel|Compactor',
);
export const pairs = words(
  'Giant + Flight|Electricity + Water|Magnet + Traffic|Clone + Boom|Stretch + Strength|Giant + Stealth|Time + Clone|Gravity + Ball|Banana + Ice|Necromancy + Construction',
);
export const combos = words(
  'Airliner|Storm|Junk magnet|Clone bomb|Wrecking arms|Invisible giant|Echo squad|Gravity dunk|Ice rink|Bone fort',
);
export const places = [6, 2, 11, 12, 1, 8, 4, 9, 5, 13, 7, 3, 14, 10, 0];
export const hub = (r) => r === 189 || r === 190;
export const events = [];
const add = (title, kind, brief, i, boss = i % 6) =>
  events.push({ title, kind, brief, place: places[i], boss, prop: i, theme: i });
sports.forEach((name, i) =>
  add(
    name + ' • ' + worlds[i],
    [3, 4, 7, 8, 9, 11, 13].includes(i) ? 'versus' : 'match',
    rules[i] + ' H fires, J changes gear. L at center starts a chain reaction.',
    i,
  ),
);
worlds.forEach((name, i) =>
  add(
    nightmares[i % 5] + ' • ' + name,
    'zombies',
    shifts[i % 5] + ' Finish the job and survive five waves.',
    i,
  ),
);
for (let z = 0; z < 2; z++)
  add(
    'WhyWorld Online • ' + (z ? 'Nightfall' : 'Butterfly Effect'),
    z ? 'zombies' : 'match',
    'Steal a hot dog with L at center. Visit the four corners to change worlds. Drive with L, tow with J. Beat Dennis and finish the chain.',
    5,
    6,
  );
for (let z = 0; z < 2; z++)
  bosses.forEach((name, i) =>
    add(
      name + ' • ' + (z ? 'Undead' : 'Showdown'),
      z ? 'zombies' : 'match',
      'Break the boss defenses with L at the rings. Survive ' +
        attacks[i] +
        ' and win the fight.' +
        (z ? ' Clear the wave too.' : ''),
      [2, 3, 12, 0, 9, 4, 10][i],
      i,
    ),
  );
export const chain = words(
  'Hot dog stolen|Police pursuit|Power station hit|Blackout|Lab containment lost|Outbreak|Military arrives|Helicopter crash|Runaway basketball|Dam ruptures|Flash flood|Aquarium breached|Zombie sharks|Vendor’s revenge',
);
export const colors = words(
  '#ff7939|#e65db9|#21e9dc|#ffd4dc|#d17eff|#65efff|#ff4021|#63a9ff|#ffd545|#abd54d|#ffae29|#31d2ed|#fda46d|#9b88ff|#8bffd7',
);
