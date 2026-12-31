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

function vector(a, bound = 1e4) {
  return Array.isArray(a) && a.length === 3 && a.every((v) => Number.isFinite(v) && Math.abs(v) <= bound) ? new Vector3(...a) : null;
}
export function receiveCourt(net, actor, msg) {
  if (!net || !net.g || !msg || typeof msg !== 'object') return;
  const game = net.g,
    gun = Number.isInteger(msg.i) && msg.i >= 0 && msg.i < GUNS.length ? GUNS[msg.i] : null;
  if (
    !actor ||
    !actor.tp ||
    !gun?.court ||
    !['match', 'zombies', 'versus'].includes(game.mode) ||
    game.state !== 'play' ||
    actor.hp <= 0
  )
    return;
  const o = vector(msg.o),
    d = vector(msg.d, 2);
  if (!o || !d || d.lengthSq() < 0.9 || d.lengthSq() > 1.1 || o.distanceTo(actor.tp) > 6) return;
  const power = Number.isFinite(msg.power) ? Math.max(0.1, Math.min(12, msg.power)) : 1;
  const left = msg.left === true;
  if (net.host) {
    const now = performance.now();
    if (now < (actor.nextCourt || 0)) return;
    if (gun.special && Array.isArray(game.streakObjs) && game.streakObjs.some((s) => s.special === gun.id && s.by === actor.id)) return;
    actor.nextCourt = now + 100;
    net.cast({ t: 'court', id: actor.id, i: msg.i, o: o.toArray(), d: d.toArray(), power, left }, actor);
  }
  actor.recoil=true;
  game.sfxAt(gun.sfx, o);
  fireCourt(game, gun, o.clone().addScaledVector(d, 0.7), o, d.normalize(), actor, actor.id, power, left);
}

// Only transfer effects understood by the contact handler. Guest hits and
// host hits go through the same bounded direction and knockback rules.
export function courtEffect(msg) {
  if (!['netbow','ankles','board','chicken','bus','inflatable'].includes(msg?.court)) return {};
  const dir = vector(msg.dir, 2);
  return dir ? { court: msg.court, dir: dir.toArray() } : {};
}
export function rivalReaction(game, m) {
  if (!game || !m || typeof m !== 'object') return;
  const p = game.player;
  if (!p || game.mode !== 'versus' || p.hp <= 0) return;
  const raw = vector(m.dir);
  if (!raw) return;
  raw.setY(0);
  const lenSq = raw.lengthSq();
  if (!Number.isFinite(lenSq) || lenSq < 1e-8) return;
  const d = raw.normalize();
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
