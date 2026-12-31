import { UI } from './ui.js';
import { isBot } from './botKit.js';

// A shooter owns its projectiles. Only the host simulates the bot's damage.
// The local first-person body is absent from Net.mates. Use a small adapter
// with the same hit test, without changing how the local player is identified.
export const ownsBot = (game, by) => game.net.host && isBot(game.net.mates.get(by));
const bodies = new WeakMap();
function hostBody(game, actor) {
  const p = game.player;
  let body = bodies.get(p);
  if (!body) {
    body = {
      id: 0, mate: true, d: { h: 1.9 }, r: 0.42, c: { scale: 1 },
      hitTest: actor.hitTest,
      get pos() { return p.pos; },
      get hp() { return p.hp; },
      get caughtUntil() { return p.caughtUntil; },
      set caughtUntil(value) { p.caughtUntil = value; },
      get dead() { return p.hp <= 0; },
    };
    bodies.set(p, body);
  }
  return body;
}
export function courtFoes(game, by) {
  const targets = [...game.net.mates.values()].filter(c => c.hp > 0 && c.id !== by);
  if (ownsBot(game, by) && game.player.hp > 0) targets.push(hostBody(game,game.net.mates.get(by)));
  return targets;
}
export function affectRival(game, c, kind, damage, dir, by = game.net.id) {
  if (c.hp <= 0 || c.id === by) return;
  const now = game.t ?? game.time;
  if (kind === 'netbow') c.caughtUntil = now + 3.6;
  if (kind === 'board' && c.caughtUntil > now) {
    damage = 185;
    c.caughtUntil = 0;
  }
  if (by === game.net.id) {
    game.mad?.tag(c.id);
    UI.hit('');
  } else if (ownsBot(game, by)) game.mad?.pass(by, c.id);
  else return;
  const msg = { t: 'pvp', to: c.id, from: by, d: damage * 0.42 };
  if (kind && dir) Object.assign(msg, {court:kind, dir:dir.toArray()});
  game.net.relay(msg);
}
