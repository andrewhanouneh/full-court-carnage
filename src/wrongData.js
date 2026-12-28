export const events = [
  [
    'Wrong City',
    'match',
    'L beside a vehicle to drive or leave. Ram buildings, work for locals and buy three properties. Ride the metro to escape the police.',
  ],
  [
    'Wrong City • Outbreak',
    'zombies',
    'Build a property empire under siege. Own three buildings and evacuate by subway.',
  ],
  [
    'Black Friday',
    'versus',
    'L takes the last TV. Reach the checkout at the opposite baseline. Tackles drop the box.',
  ],
  [
    'Insurance Fraud',
    'versus',
    'L launches you forward. Crash through shops to bill the insurer. Bigger impacts pay more.',
  ],
  [
    'The Floor Is Taxes',
    'versus',
    'Get onto the mint roofs. L launches you. Survive the audit as buildings get repossessed.',
  ],
  [
    'Human Bowling',
    'versus',
    'Stand by a player and use L to bowl them through the gold pins. Solo launches work too.',
  ],
  [
    'Airline Simulator',
    'versus',
    'Host flies the plane through beacons. Passengers use L at turbulent moments to brace. Last through six gates.',
  ],
  [
    'Neighborhood Watch',
    'versus',
    'One thief gets a private objective. L at the marked store to steal. Neighbors use L close to a suspect to arrest.',
  ],
  [
    'Become the Boss',
    'versus',
    'Host pilots the raid monster. L casts a shockwave. Hunters use L to launch a counterattack.',
  ],
  [
    'IKEA After Midnight',
    'zombies',
    'Survive moving aisles. L recruits the marked survivor. Clear three waves and board the chopper.',
  ],
  [
    'The Last Costco',
    'zombies',
    'Protect the last chicken at center. L repairs it for $20. Recruit survivors before extraction.',
  ],
  [
    'Undead Cruise',
    'zombies',
    'The lower deck is flooding. Climb or use the lifts. Extract after three waves.',
  ],
  [
    'Area 52',
    'zombies',
    'Alien gravity pulses launch everyone. Recruit the scientists and try their weapon upgrades.',
  ],
  [
    'Retirement Rampage • Night Shift',
    'zombies',
    'Dodge runaway mobility scooters. Rescue the residents and leave by air.',
  ],
  [
    'Dead End • Five stops',
    'zombies',
    'Ten waves. Recruit the marked survivor with L or take the weapon cache. Your choices change the next stop and the ending.',
  ],
  [
    'Six Degrees of Doom',
    'match',
    'Six bosses, one health bar. Switch weapons to outsmart the Algorithm. Dodge the Moon.',
  ],
];
events.push(
['Metro • Living City','match','Build a lasting city. Ride to all four neon districts, fix their landmarks and buy three shops. L at the train to bank a win.'],
['Metro • Night Market','zombies','Restore all four districts and survive five waves. L at the station evacuates the whole crew.'],
['Meter Mayhem','versus','Race through the glowing dispatch rings. Finish eight deliveries before the other couriers. L steals or exits a nearby vehicle.'],
['Last Tram','zombies','Keep the last tram running. Defend the depot and deliver emergency parts from all four districts. L by the depot repairs it. Hold out for six waves.'])
export const heads = [
  'The Final Karen',
  'The IRS • Collections',
  'Grandma Prime',
  'The Algorithm',
  'The Unskippable Ad',
  'The Moon',
];
export const street = (r) => r === 65 || r === 66 || (r>=81&&r<=84)||[137,138,155,156].includes(r);
export const undead = (r) => r >= 74 && r <= 79;
export const lots = [
  [-13, -14],
  [13, -14],
  [-13, 0],
  [13, 0],
  [-13, 14],
  [13, 14],
];
export const docks = [
  [-5, -9],
  [5, -9],
  [-5, 9],
  [5, 9],
];
export const stops = ['Flatpack', 'Wholesale', 'Lido deck', 'Area 52', 'Golden years'];
