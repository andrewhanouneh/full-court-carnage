// AI seats never open data channels or claim accounts. Only the room host
// creates them. A guest can read the roster, never pick its own seat type.
export const profiles = [
  ['Sprocket', 'Mechanic', 'Mecánica', '#ffb139', 3, 4, 7, 7],
  ['Pickles', 'Playmaker', 'Base', '#53e6be', 14, 2, 1, 0],
  ['Banks', 'Sharpshooter', 'Tirador', '#da8aff', 8, 0, 2, 6],
  ['Waffles', 'Medic', 'Médica', '#86d9ff', 5, 3, 1, 2],
  ['Spud', 'Enforcer', 'Defensa', '#ff697b', 4, 6, 4, 5],
  ['Orbit', 'Pilot', 'Piloto', '#ffd93d', 13, 10, 6, 9],
  ['Flick', 'Sprinter', 'Velocista', '#8eff81', 15, 1, 5, 8],
  ['Turnip', 'Scout', 'Explorador', '#ff96db', 0, 8, 0, 11],
];
export const calls = ['mix', 'cover', 'attack', 'rally', 'hold'];
export const callNames = [
  ['Play your roles', 'Según su rol'],
  ['Cover us', 'Protegernos'],
  ['Push ahead', 'Al ataque'],
  ['Group up', 'Reunirse'],
  ['Hold here', 'Mantener posición'],
];
export const skills = [
  ['Rookie', 'Novato'],
  ['Regular', 'Normal'],
  ['All-star', 'Estrella'],
];
export const roleFor = (n, es = false) => profiles[n]?.[es ? 2 : 1] || '';
export const isBot = (x) => Number.isInteger(x?.bot) && x.bot >= 0 && x.bot < profiles.length;
export const shortName = (b) => (isBot(b) ? 'BOT ' + profiles[b.bot][0] : 'P' + (b.id + 1));
export const playerLabel = (q, id) => shortName(q?.crew?.[id] || { id });
export function teamCount(n) {
  let people = 1,
    bots = 0;
  for (const x of n.mates.values()) isBot(x) ? bots++ : people++;
  return { people, bots };
}
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (Math.imul(1664525, a) + 1013904223) >>> 0;
    return a / 4294967296;
  };
}
export function botCard(n) {
  const [name, , , c] = profiles[n];
  return { n: 'BOT ' + name, c, t: 'BOT', l: 1, s: n };
}
export function settingsFor(data) {
  return {
    fill: Number.isInteger(data?.fill) && data.fill >= 2 && data.fill <= 8 ? data.fill : 0,
    level: [0, 1, 2].includes(data?.level) ? data.level : 1,
    tactics: calls.includes(data?.tactics) ? data.tactics : 'mix',
    sub: data?.sub === true,
  };
}
// The plan consists of seat IDs, never array positions. Holes are legal when a human leaves.
export function seats(current, config, seed, capacity = 8) {
  const used = new Set([0]),
    free = [],
    profilesTaken = new Set();
  const people = current.filter((x) => !isBot(x));
  const target = Math.max(0, Math.min(capacity, config.fill) - 1 - people.length);
  for (const p of people) used.add(p.id);
  const bots = current.filter(isBot).sort((a, b) => a.id - b.id);
  for (const x of bots.slice(0, target)) {
    used.add(x.id);
    profilesTaken.add(x.bot);
  }
  for (let i = 1; i < capacity; i++) if (!used.has(i)) free.push(i);
  const add = [];
  while (free.length && add.length + bots.length < target) {
    const id = free.shift();
    let who = (seed + id - 1) & 7;
    while (profilesTaken.has(who)) who = (who + 1) & 7;
    profilesTaken.add(who);
    add.push({ id, bot: who });
  }
  return { remove: bots.slice(target), add };
}
