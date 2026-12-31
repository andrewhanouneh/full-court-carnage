const words = (s) => s.split('|');
export const maps = words(
  'Inside Dennis|Flatpack Labyrinth|Last Cruise|Spin Cycle XL|Bounce World|Apartment 404|Terminal Infinity|Split Suburb|Rubber Core|Kitchen Continent|Splash County|The Fridge|Live Editor|End of the Internet|Double Impact',
);
export const giants = words(
  'Walking DMV|Previous Lobby|Mortgage Baby|Surgeon General|Laws of Physics|Loading Screen|Inventory Mimic|Planet Gary|Kevin’s Mum|The Developer',
);
export const guns = words(
  'Divorce Cannon|Pocket Planet|Reverse Vacuum|Aggressive Printer|Rent Increaser|Extension Cord|Grandma’s Slipper|Tax Collector|Emergency Staircase|Elevator|Human Resources|Refund Gun|Long Spoon|Gravity Stapler|Boss Dispenser|Existential Crisis',
);
export const ghosts = words(
  'Poltergeist|Traffic light|UFO|Storm|Camera|General|Adjuster|Angel|Hand|Parasite',
);
export const powers = words(
  'Bouncing giant|Thunderstorm|Angry ant|Flying cart|Scrapyard|Clone bomb|Bone fortress|Black hole|Time army|Living bridge',
);
export const laws = words('Moon jump|Black ice|Sideways gravity|Double time|Heavy boots|Magnetic north');
export const disasters = words('Meatball rain|Rising tide|Solar flare|Hurricane|Sinkholes|Stampede');
export const limits = words(
  'No repeat guns|Jump to reload|Tiny legs|Explosive landings|Backwards belts|Compulsory dancing',
);
export const strains = words('Sprinters|Armored|Mitosis|Leapers|Debt collectors|Medics');
export const lots = words(
  'Bungalow|Mansion|Deli|Skyscraper|Kennel|Stadium|Dealership|Lab|Containment|Museum',
);
export const sports = words(
  'Divorce Court|Human Jenga|The Floor Is Players|Reverse Hide and Seek|Birth of a Planet|Everybody Is the Boss|Worst Orchestra|Bankruptcy Royale|Competitive Time Travel|One Brain Eight Bodies|Shopping Cart Derby|Protect the Idiot|Weaponized Friendship|Competitive Renovation|Last Normal Person|Last Restaurant|Questionable Medicine|Infinite Funeral Train|City That Eats People|Raise Your Apocalypse|Zombie World War|Survive Until Yesterday|Whyopolis Online',
);
export const tips = words(
  'Seize furniture. Haul it to the gold court.|Pull supports and jump clear before the tower falls.|Jump between safe rings. Allies make safe ground.|Copy the prop at the ring. Stand still to fool the seeker.|Feed the little world. Dodge its expanding orbit.|Hold H to crack the armor. Jump one rope, then two. Each clean jump earns 75 points and blasts nearby zombies.|Play the lit instrument on the beat for double credit.|Every shot costs money. Collect rent before you go broke.|Record a lap. Your time doubles fire on your behalf.|Claim rings before the next body swap.|Drive through four gold gates or press L inside. Build a freeform cart in Scrapyard. K selects a mount. L outside fits salvage.|Lead the runaway to safety. Stay close to claim.|L at the lit pad launches a bot or stunt double. Jump first for +25 and a bigger landing blast.|Upgrade property. Wreck rival buildings to fund repairs.|Each stop adds a mutation. Stay alive through the changes.|Cook at the stove and serve the waiting undead.|Collect parts and operate on patients for new powers.|Sever infected cars before the next train arrives.|Pull the teeth, then destroy the heart.|Feed the hatchling. Each meal changes its attack.|Capture enemy flags and repel the counterattack.|Make a circuit while your past lives cover you.|Build on marked lots. K cycles buildings. Your crew keeps the city.',
);
export const first = 213,
  last = 253;
export const events = [];
function add(title, z, j, brief) {
  events.push([title, z ? 'zombies' : 'match', brief, j]);
}
for (const z of [false, true])
  add(
    z ? 'Infinity • Dead Air' : 'Whymania Infinity',
    z,
    -1,
    'A new world every minute. Clear three contracts. WASD move, L work at the beacon, H fire, J gun, K fuse, Space jump.',
  );
for (let j = 0; j < 15; j++)
  for (const z of [false, true])
    add(
      sports[j] + (z ? ' • Undead' : ''),
      z,
      j,
      tips[j] +
        (z
          ? ' Work together against the horde.'
          : j === 10
            ? ' First to finish wins.'
            : ' In rooms the highest score wins.'),
    );
for (let j = 15; j <= 21; j++) add(sports[j], true, j, tips[j]);
for (const z of [false, true]) add(sports[22] + (z ? ' • Siege' : ''), z, 22, tips[22]);
export const list = events.map(([title, kind, brief, j], i) => ({
  title,
  kind,
  brief,
  place: i % 12,
  theme: i % 12,
  prop: i % 12,
  boss: i % 7,
}));
export const cityKey = 'why-infinity-city-v1';
export function city(data) {
  const num = (x, n = 99999) => (Number.isInteger(x) && x >= 0 ? Math.min(x, n) : 0);
  return {
    wins: num(data?.wins),
    coins: num(data?.coins),
    best: num(data?.best),
    titles: num(data?.titles, 1023),
    rivals: num(data?.rivals, 99),
    lastGun: num(data?.lastGun, 15),
    lots: Array.from({ length: 10 }, (_, i) => num(data?.lots?.[i], 5)),
    bridges: num(data?.bridges, 31),
  };
}
export function layout(i) {
  const sizes = [
    [21, 15],
    [22, 17],
    [12, 26],
    [18, 18],
    [24, 20],
    [14, 14],
    [26, 16],
    [24, 16],
    [19, 19],
    [16, 12],
    [19, 26],
    [12, 22],
    [24, 22],
    [27, 14],
    [26, 16],
  ];
  const [x, z] = sizes[i];
  return { x, z };
}
export function floor(i, x, z, t) {
  switch (i) {
    case 0:
      return Math.sin(t * 3 + x * 0.25) * 0.65 + 0.7;
    case 1:
      return Math.abs(x) > 13 ? 2 : 0;
    case 2:
      return x * 0.19 * Math.sin(t * 0.9) + Math.cos(z * 0.12);
    case 3:
      return Math.max(0, Math.hypot(x, z) - 10) ** 2 * 0.08;
    case 4:
      return 0.7 * Math.cos(x * 0.6) * Math.cos(z * 0.6);
    case 5:
      return Math.floor((z + 14) / 7) * 1.65;
    case 6:
      return Math.abs(x) > 15 ? 1.5 : 0;
    case 7:
      return Math.abs(x) < 2 ? -1 : 0;
    case 8:
      return Math.hypot(x, z) * 0.16;
    case 9:
      return Math.abs(z) > 7 ? 1 : 0;
    case 10:
      return 3 + z * 0.12 + Math.sin(x * 0.5);
    case 11:
      return Math.floor((z + 22) / 11) * 1.2;
    case 12:
      return Math.floor((Math.cos(x * 0.3) + Math.sin(z * 0.5)) * 1.1);
    case 13:
      return Math.sin(x * 0.35 + t) * 1.1;
    case 14:
      return 4 - Math.hypot(Math.abs(x) - 13, z) * 0.25;
  }
}
