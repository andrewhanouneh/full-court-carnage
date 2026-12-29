import { team } from './disasterSpace.js';
export const awards = [
  ['Most expensive mistake', (u) => u.deaths * 3 + u.breaks, 'points of liability'],
  ['Least helpful resurrection', (u) => u.revives, 'returns'],
  ['Outstanding achievement in structural negligence', (u) => u.breaks, 'structures'],
  ['Most airborne without consent', (u) => Math.round(u.air), 'seconds aloft'],
  ['Employee of the apocalypse', (u) => u.ko, 'KOs'],
  ['Somehow still alive', (u) => Math.round(u.hp), 'HP'],
  ['Questionable use of public money', (u) => u.builds, 'builds'],
  ['Most valuable passenger', (u) => u.stars || 0, 'stars'],
  ['Excellent attendance', (u) => u.points, 'points'],
];
export function prizes(q) {
  const rows = [],
    members = team(q);
  if (!members.length) return rows;
  for (const [i, [name, score, label]] of awards.entries()) {
    const best = members.slice().sort((a, b) => score(b) - score(a))[0],
      v = score(best);
    if (v > 0) {
      const singular = [
        'point of liability',
        'return',
        'structure',
        'second aloft',
        'KO',
        'HP',
        'build',
        'star',
        'point',
      ];
      rows.push([name, best.id, v + ' ' + (v === 1 ? singular[i] : label), i]);
    }
  }
  return rows.sort((a, b) => Number(a[1] === q.top) - Number(b[1] === q.top));
}

export function honorees(q) {
  const awards = prizes(q);
  const players = team(q).sort(
    (a, b) => Number(b.id === q.top) - Number(a.id === q.top) || b.points - a.points,
  );
  return players.map((u) => ({ id: u.id, award: awards.find((row) => row[1] === u.id)?.[3] ?? 8 }));
}
