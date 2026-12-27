// Clowns belong to the host. In versus, only the firing player reports hits
// through the same player-damage path used by the original weapons.
import { Vector3 } from 'three';
import { GUNS } from './weapons.js';
import { fireCourt } from './court.js';
import { UI } from './ui.js';

export function useCourt(game, gun, muzzle, origin) {
  const aim = game.aimDir(),
    power = game.dmgMul(),
    left = game.input.down('left');
  if (game.net.on) {
    const msg = { t: 'court', i: game.gun, o: origin.toArray(), d: aim.toArray(), power, left, id: game.net.id };
    if (game.net.host) game.net.cast(msg);
    else game.net.send(msg);
  }
  fireCourt(game, gun, muzzle, origin, aim, game.player, game.net.id, power, left);
}

function vector(a) {
  return Array.isArray(a) && a.length === 3 && a.every(Number.isFinite) ? new Vector3(...a) : null;
}
export function receiveCourt(net, actor, msg) {
  const game = net.g,
    gun = Number.isInteger(msg.i) && GUNS[msg.i];
  if (
    !actor ||
    !gun?.court ||
    !['match', 'zombies', 'versus'].includes(game.mode) ||
    game.state !== 'play' ||
    actor.hp <= 0
  )
    return;
  const o = vector(msg.o),
    d = vector(msg.d);
  if (!o || !d || d.lengthSq() < 0.9 || d.lengthSq() > 1.1 || o.distanceTo(actor.tp) > 6) return;
  const power = Number.isFinite(msg.power) ? Math.max(0.1, Math.min(12, msg.power)) : 1;
  const left = msg.left === true;
  if (net.host) {
    const now = performance.now();
    if (now < (actor.nextCourt || 0)) return;
    if (gun.special && game.streakObjs.some((o) => o.special === gun.id && o.by === actor.id)) return;
    actor.nextCourt = now + 100;
    net.cast({ t: 'court', id: actor.id, i: msg.i, o: o.toArray(), d: d.toArray(), power, left }, actor);
  }
  game.sfxAt(gun.sfx, o);
  fireCourt(game, gun, o.clone().addScaledVector(d, 0.7), o, d.normalize(), actor, actor.id, power, left);
}

export function rivalReaction(game, m) {
  const p = game.player;
  if (game.mode !== 'versus' || p.hp <= 0) return;
  const d = vector(m.dir)?.setY(0).normalize();
  if (!d) return;
  if (m.court === 'netbow' || m.court === 'ankles') {
    p.snared = m.court === 'netbow' ? 2.4 : 1.2;
    UI.add(m.court === 'netbow' ? 'NETTED!' : 'ANKLES GONE!', 'r');
  } else if (['board', 'chicken', 'bus', 'inflatable'].includes(m.court)) {
    p.snared = 0;
    p.vel.addScaledVector(d, 19);
    p.vel.y = m.court === 'chicken' ? 12 : 6;
    p.ground = false;
  }
}
