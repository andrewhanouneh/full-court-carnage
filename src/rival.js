import { UI } from './ui.js';
export function affectRival(game, c, kind, damage, dir) {
  if (c.hp <= 0) return;
  if (kind === 'netbow') c.caughtUntil = game.time + 3.6;
  if (kind === 'board' && c.caughtUntil > game.time) {
    damage = 185;
    c.caughtUntil = 0;
  }
  game.mad?.tag(c.id);
  game.net.relay({ t: 'pvp', to: c.id, from: game.net.id, d: damage * 0.42, court: kind, dir: dir.toArray() });
  UI.hit('');
}
