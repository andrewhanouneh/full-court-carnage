/** Narrative premise, broadcast SVG portraits, Coach Bubbe halftime talks, House Rules draft, boss phases, and Clown School reactions. */

export const STORY_SLIDES = [
  {
    tag: 'ACT 1: THE FORECLOSURE',
    title: 'A Circus Lien On All Four Courts',
    body: 'Grandmaster Giggles slapped a foreclosure notice on every court in the city using 19 forged parking permits and one very loud mallet. His crew rolled in before tip off.',
    accent: '#ff2e63',
    art: `<svg viewBox="0 0 240 110" aria-hidden="true"><rect width="240" height="110" rx="14" fill="#1c0d36"/><polygon points="20,96 120,18 220,96" fill="#ff2e63"/><polygon points="56,96 120,18 184,96" fill="#ffd23f"/><polygon points="92,96 120,18 148,96" fill="#ff2e63"/><rect x="108" y="64" width="24" height="32" rx="4" fill="#140a26"/><circle cx="120" cy="18" r="7" fill="#ffd23f"/><rect x="148" y="48" width="54" height="36" rx="4" fill="#fff6e6" transform="rotate(8 175 66)"/><line x1="156" y1="58" x2="192" y2="63" stroke="#b3123f" stroke-width="4"/><line x1="156" y1="68" x2="188" y2="72" stroke="#140a26" stroke-width="3"/></svg>`,
  },
  {
    tag: 'ACT 2: THE BENCH CALL',
    title: 'Coach Bubbe Calls Your Number',
    body: 'With the whole roster locked in a tiny sedan, Coach Bubbe and Morty (84, point guard, vocalist) drafted you off the bench. Win back all four venues before midnight.',
    accent: '#2ee6d6',
    art: `<svg viewBox="0 0 240 110" aria-hidden="true"><rect width="240" height="110" rx="14" fill="#131e36"/><circle cx="78" cy="56" r="26" fill="#f0c7a4"/><path d="M52 46 Q78 20 104 46 Z" fill="#2ee6d6"/><rect x="52" y="43" width="52" height="7" rx="3" fill="#0d5f5a"/><rect x="64" y="54" width="10" height="7" rx="2" fill="#140a26"/><rect x="82" y="54" width="10" height="7" rx="2" fill="#140a26"/><circle cx="78" cy="70" r="4" fill="#ffd23f"/><circle cx="162" cy="58" r="25" fill="#e8be9e"/><path d="M137 46 Q162 24 187 46" fill="none" stroke="#ffd23f" stroke-width="8" stroke-linecap="round"/><rect x="148" y="53" width="10" height="8" rx="3" fill="#fff6e6" stroke="#140a26" stroke-width="2"/><rect x="166" y="53" width="10" height="8" rx="3" fill="#fff6e6" stroke="#140a26" stroke-width="2"/><path d="M153 71 Q162 79 171 71" fill="none" stroke="#b3123f" stroke-width="3" stroke-linecap="round"/></svg>`,
  },
  {
    tag: 'ACT 3: THE RULES',
    title: 'Buckets Fuel The Carnage',
    body: 'Drain baskets to refill every weapon, heal +25 HP, and build Heat. Make three in a row to catch fire for endless ammo and huge damage. In Quarter 4, take the deed back from Giggles.',
    accent: '#ffd23f',
    art: `<svg viewBox="0 0 240 110" aria-hidden="true"><rect width="240" height="110" rx="14" fill="#22102b"/><rect x="140" y="18" width="62" height="40" rx="4" fill="none" stroke="#2ee6d6" stroke-width="5"/><rect x="158" y="34" width="26" height="18" fill="none" stroke="#fff6e6" stroke-width="3"/><ellipse cx="171" cy="58" rx="17" ry="5" fill="none" stroke="#ff5a1f" stroke-width="4"/><path d="M156 59 L161 86 M171 62 L171 88 M186 59 L181 86 M158 72 L184 72" stroke="#fff6e6" stroke-width="2.5"/><path d="M38 80 Q95 14 166 54" fill="none" stroke="#ffd23f" stroke-width="4" stroke-dasharray="7 6"/><circle cx="72" cy="50" r="16" fill="#f58a2c" stroke="#1a0d08" stroke-width="3"/><path d="M56 50 H88 M72 34 V66" stroke="#1a0d08" stroke-width="2.5"/></svg>`,
  },
];

export const QUARTER_STORIES = {
  0: {
    tag: 'ACT 1: EVICTION NOTICE',
    sub: 'Take back home court before Giggles locks the tent.',
    jumbo: 'ACT 1: DEFEND HOME COURT',
    booth: 'Chip: Act One! Grandmaster Giggles brought an eviction notice and a clown car. Take back the Big Flop!',
  },
  1: {
    tag: 'ACT 2: CANYON ROADBLOCK',
    sub: 'Giggles parked the circus convoy on Rim Rattler Mesa. Break through.',
    jumbo: 'ACT 2: BREAK THE ROADBLOCK',
    booth: 'Barb: Act Two on the mesa. Watch your step, the drop is one mile and the insurance lapsed.',
  },
  2: {
    tag: 'ACT 3: BOARDWALK AMBUSH',
    sub: 'The carnival stays open after dark. Hold the lead under the neon.',
    jumbo: 'ACT 3: SURVIVE REGRET PIER',
    booth: 'Chip: Act Three at Regret Pier! Funnel cake in the air, clowns in the paint, one quarter left to the finale!',
  },
  3: {
    tag: 'FINALE: SETTLE THE DEED',
    sub: 'Grandmaster Giggles drops from the VIP box. End the circus.',
    jumbo: 'FINALE: WIN BACK THE DEED',
    booth: 'Chip: Final quarter on Crater Court! Beat Giggles and tear up that circus lien before midnight!',
  },
  ot: {
    tag: 'OVERTIME: SUDDEN DEATH',
    sub: 'The city lawyer is still awake. Settle the score now.',
    jumbo: 'OVERTIME: SETTLE THE DEED',
    booth: 'Barb: Overtime! Nobody leaves until the tent folds or your knees do.',
  },
};

export const PORTRAITS = {
  Chip: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="10" fill="#2a164a"/><circle cx="24" cy="24" r="14" fill="#f3c6a0"/><path d="M10 21 Q24 6 38 21 L38 16 Q24 4 10 16 Z" fill="#4a2e1f"/><rect x="16" y="21" width="5" height="4" rx="1.5" fill="#140a26"/><rect x="27" y="21" width="5" height="4" rx="1.5" fill="#140a26"/><path d="M18 30 Q24 35 30 30" fill="none" stroke="#b3123f" stroke-width="2.5" stroke-linecap="round"/><path d="M8 23 Q8 9 24 9 Q40 9 40 23" fill="none" stroke="#ffd23f" stroke-width="3"/><rect x="6" y="20" width="5" height="9" rx="2" fill="#ffd23f"/><path d="M11 26 L19 32" stroke="#ffd23f" stroke-width="2"/><circle cx="20" cy="32" r="2.2" fill="#140a26"/></svg>`,
  Barb: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="10" fill="#122e3d"/><circle cx="24" cy="25" r="13.5" fill="#e6b292"/><path d="M9 26 Q10 8 24 8 Q38 8 39 26 Q34 15 24 15 Q14 15 9 26 Z" fill="#6b2f6e"/><rect x="13" y="20" width="10" height="7" rx="2" fill="#2ee6d6" stroke="#140a26" stroke-width="2"/><rect x="25" y="20" width="10" height="7" rx="2" fill="#2ee6d6" stroke="#140a26" stroke-width="2"/><line x1="23" y1="23" x2="25" y2="23" stroke="#140a26" stroke-width="2"/><line x1="18" y1="32" x2="29" y2="30" stroke="#140a26" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  'Coach Bubbe': `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="10" fill="#143a36"/><circle cx="24" cy="26" r="13" fill="#edc4a5"/><path d="M11 21 Q24 8 37 21 Z" fill="#2ee6d6"/><rect x="10" y="19" width="28" height="4.5" rx="2" fill="#0d5f5a"/><rect x="15" y="23" width="7" height="5" rx="1.5" fill="none" stroke="#140a26" stroke-width="2"/><rect x="26" y="23" width="7" height="5" rx="1.5" fill="none" stroke="#140a26" stroke-width="2"/><circle cx="18.5" cy="25.5" r="1.3" fill="#140a26"/><circle cx="29.5" cy="25.5" r="1.3" fill="#140a26"/><path d="M18 33 Q24 30 30 33" fill="none" stroke="#8d0d35" stroke-width="2.2" stroke-linecap="round"/><circle cx="24" cy="40" r="3" fill="#ffd23f"/></svg>`,
  Morty: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="10" fill="#3a2810"/><circle cx="24" cy="26" r="13" fill="#ecc09e"/><path d="M11 20 Q24 10 37 20" fill="none" stroke="#ff2e63" stroke-width="5" stroke-linecap="round"/><path d="M12 18 Q24 12 36 18" fill="none" stroke="#ffd23f" stroke-width="2"/><rect x="14" y="23" width="8" height="6" rx="2.5" fill="#fff6e6" stroke="#140a26" stroke-width="2"/><rect x="26" y="23" width="8" height="6" rx="2.5" fill="#fff6e6" stroke="#140a26" stroke-width="2"/><circle cx="18" cy="26" r="1.3" fill="#140a26"/><circle cx="30" cy="26" r="1.3" fill="#140a26"/><path d="M19 33 Q24 38 29 33" fill="none" stroke="#b3123f" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  Giggles: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="10" fill="#3b081b"/><rect x="15" y="4" width="18" height="12" rx="2" fill="#140a26"/><rect x="15" y="12" width="18" height="3" fill="#ffd23f"/><rect x="10" y="15" width="28" height="3.5" rx="1.5" fill="#140a26"/><circle cx="24" cy="29" r="12" fill="#fff1e4"/><circle cx="18.5" cy="25" r="2.2" fill="#ff2e63"/><circle cx="29.5" cy="25" r="2.2" fill="#ff2e63"/><circle cx="24" cy="29.5" r="3.6" fill="#ff1f3d"/><path d="M16 34 Q24 41 32 34" fill="none" stroke="#8d0a12" stroke-width="3" stroke-linecap="round"/></svg>`,
};

export function portraitFor(who = '') {
  const key = String(who).trim();
  if (key.includes('Barb')) return PORTRAITS.Barb;
  if (key.includes('Bubbe')) return PORTRAITS['Coach Bubbe'];
  if (key.includes('Morty')) return PORTRAITS.Morty;
  if (key.includes('Giggles')) return PORTRAITS.Giggles;
  return PORTRAITS.Chip;
}

export function bubbeTalk(stats = {}, score = [0, 0], quarter = 0) {
  const [you = 0, clowns = 0] = score;
  const att = stats.att || 0;
  const makes = stats.makes || 0;
  const dunks = stats.dunks || 0;
  const heads = stats.heads || 0;
  const nextName = quarter === 0 ? 'Rim Rattler Mesa' : quarter === 1 ? 'Regret Pier' : quarter === 2 ? 'Crater Court' : 'overtime';
  if (you < clowns - 4) {
    return {
      who: 'Coach Bubbe',
      title: 'Halftime Clipboard',
      line: `Down ${clowns - you} to a guy wearing size 24 shoes. Stop admiring the confetti, pick a House Rule, and take ${nextName} back.`,
    };
  }
  if (dunks >= 2) {
    return {
      who: 'Morty',
      title: 'Locker Room Mic Check',
      line: `${dunks} dunks already! My knees popped just watching from the bleachers. Save one backboard for ${nextName}.`,
    };
  }
  if (att >= 4 && makes / att < 0.35) {
    return {
      who: 'Coach Bubbe',
      title: 'Jump Shot Counseling',
      line: `I wrote three polite letters to your jump shot and it left me on read. Let go in the green at ${nextName}.`,
    };
  }
  if (heads >= 6) {
    return {
      who: 'Coach Bubbe',
      title: 'Scouting Report',
      line: `${heads} straight honkers popped. Even the referee stopped blinking. Carry that energy into ${nextName}.`,
    };
  }
  if (you >= clowns + 6) {
    return {
      who: 'Morty',
      title: 'Warming Up The Pipes',
      line: `Up by ${you - clowns}! I am tuning my baritone right now. Keep Giggles off the deed at ${nextName}.`,
    };
  }
  return {
    who: 'Coach Bubbe',
    title: 'Second Half Chalkboard',
    line: `We still own the city as long as we own the glass. Grab one House Rule, hydrate, and clear ${nextName}.`,
  };
}

export const HOUSE_RULES = [
  { id: 'bank_blaze', name: 'Bank Shot Blaze', desc: 'Every basket blasts nearby clowns under the teal rim for 85 damage.', tag: 'HOOPS', color: '#ff7a1a' },
  { id: 'gravity_dunk', name: 'Gravity Dunk', desc: 'Dunks pull clowns within 9m toward the rim before slamming them.', tag: 'DUNK', color: '#2ee6d6' },
  { id: 'glass_orbit', name: 'Glass Orbit', desc: 'Every basket or shattered backboard grants +1 Bubble Wrap shield.', tag: 'DEFENSE', color: '#9ad0ff' },
  { id: 'ankle_reload', name: 'Ankle-Breaker Reload', desc: 'Crossing up a clown reloads every weapon and triggers 1.5s slow-mo.', tag: 'HANDLES', color: '#ffd23f' },
  { id: 'duck_threes', name: 'Quack Three', desc: 'Every three-pointer drops an explosive flock of stunt ducks.', tag: 'CHAOS', color: '#ffe14a' },
  { id: 'vampire_head', name: 'Nose Siphon', desc: 'Headshots restore +10 HP and extend your Heat timer.', tag: 'AIM', color: '#ff2e63' },
  { id: 'heavy_shove', name: 'Power Dribble', desc: 'Dribble shove hits twice as hard and launches clowns toward the rim.', tag: 'SYNERGY', color: '#c07bff' },
  { id: 'clutch_boost', name: 'Clutch Specialist', desc: 'Final 20 seconds of any quarter grant +35% fire rate and +25% speed.', tag: 'CLUTCH', color: '#ff5a5a' },
  { id: 'pinball_pies', name: 'Pie Deflector', desc: 'Shooting enemy pies or bombs mid-air triggers a huge stun blast and +15 tokens.', tag: 'COMBAT', color: '#ff8fc8' },
  { id: 'trampoline_pro', name: 'Spring Loaded', desc: 'Trampoline bounces refill your current mag and widen your green window.', tag: 'AIR', color: '#6dff5c' },
];

export function draftHouseRules(ownedSet = new Set(), count = 3) {
  const pool = HOUSE_RULES.filter((r) => !ownedSet.has(r.id));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export const BOSS_PHASES = {
  2: {
    title: 'SPOTLIGHT DUEL',
    sub: 'Giggles wants the basketball now.',
    jumbo: 'PHASE 2: PROTECT THE BALL',
    booth: 'Barb: Phase two! Grandmaster Giggles is hunting the ball. Do not let a giant clown dunk on your deed!',
  },
  3: {
    title: 'ENRAGED GIGGLES',
    sub: 'Final phase. He lost his permit and his chill.',
    jumbo: 'PHASE 3: FINISH HIM',
    booth: 'Chip: Phase three! Giggles is seeing red and swinging for the bleachers. One more push takes back the city!',
  },
};

export const SCHOOL_TARGETS = ['move', 'jump', 'jump', 'pad', 'clown', 'clown', 'slam', 'ball', 'hoop', 'hoop', 'clown', 'power'];

export const SCHOOL_COACH = [
  'Coach Bubbe: Good knees. Now let us see if you can leave the floor.',
  'Chip: Clean vertical! Try a second pump in mid-air.',
  'Coach Bubbe: Double jump approved. Physics filed a complaint.',
  'Barb: Boing. Use the trampolines before the clowns catch your shoelaces.',
  'Coach Bubbe: Clean nose shot. Keep aiming high.',
  'Morty: Bonk! That is my favorite percussion instrument.',
  'Chip: Belly flop lands with authority! The floor forgives nothing.',
  'Coach Bubbe: Soft hands. Now put the orange thing through the teal thing.',
  'Chip: Swish! That green window is your new best friend.',
  'Morty: Oh my! Save that dunk for Giggles!',
  'Barb: Ankles officially confiscated. He will need a map.',
  'Coach Bubbe: Diploma earned! Go take our four courts back.',
];

export const BANTER = {
  dunk: [
    'Chip: OH MY SQUEAKY SHOES! That rim is filing for workers comp!',
    'Barb: I have seen demolition crews with less personal hostility.',
  ],
  poster: [
    'Chip: FRAME IT! HANG IT IN A DENTIST OFFICE!',
    'Barb: That clown is going to need a new zip code and a chiropractor.',
  ],
  three: [
    'Chip: From downtown! From a completely different tax bracket!',
    'Barb: Three points. The clowns only learned to count to honk.',
  ],
  clownBucket: [
    'Chip: CLOWN BUCKET! Did we just score a guy in size 24 shoes?',
    'Barb: Technically a three. Morally a masterpiece.',
  ],
  alleyOop: [
    'Chip: SELF ALLEY-OOP! Caught his own lob off the rafters!',
    'Barb: Nobody passed to him, so he became his own point guard.',
  ],
  styleS: [
    'Chip: HALL OF CARNAGE! The searchlights just locked on!',
    'Barb: Even the concession guy stopped eating dropped fries.',
  ],
  styleSSS: [
    'Chip: TRIPLE-S WHYMANIA! Roll the fireworks! Wake up the mayor!',
    'Barb: I refuse to admit how fun this looks on live television.',
  ],
  boss: [
    'Chip: GRANDMASTER GIGGLES just stepped onto the hardwood!',
    'Barb: He brought 19 permits, a giant mallet, and zero cardio.',
  ],
  clutch: [
    'Chip: CLUTCH TIME! Fifteen seconds, double buckets, lights down!',
    'Barb: My blood pressure is sponsoring this segment.',
  ],
  buzzerBeater: [
    'Chip: AT THE BUZZER! IT DROPS! CALL EVERYBODY YOU KNOW!',
    'Barb: Someone check Giggles. His wig just orbited twice.',
  ],
};
