import { affectRival, ownsBot, courtFoes } from './rival.js';
import { sideline } from './sideline.js';
import * as T from 'three';
import { UI } from './ui.js';

let mesh, cord;
export function wrapVisual(c, on) {
  if (!on) {
    if (c.sack) c.sack.visible = false;
    return;
  }
  if (!mesh) {
    const points = [];
    for (let i = 0; i < 10; i++)
      for (const sign of [-1, 1]) {
        for (let j = 0; j <= 8; j++) {
          const angle = (i * Math.PI) / 5 + (sign * j * Math.PI) / 10,
            r = 0.58 + 0.12 * Math.sin((j * Math.PI) / 8);
          const pt = new T.Vector3(r * Math.cos(angle), 0.12 + j * 0.25, r * Math.sin(angle));
          if (j) points.push(pt);
          if (j < 8) points.push(pt);
        }
      }
    mesh = new T.BufferGeometry().setFromPoints(points);
    cord = new T.LineBasicMaterial({ color: 0x83ffff, toneMapped: false });
  }
  if (!c.sack) c.c.root.add((c.sack = new T.LineSegments(mesh, cord)));
  c.sack.visible = true;
}
function tangle(c) {
  wrapVisual(c, true);
  c.wrapped = 3.6;
  c.stun = Math.max(c.stun, 2.4);
  c.pin = c.wrapped;
}

export function tickCourt(game, c, dt) {
  if (c.net) return;
  if (c.trip > 0) {
    c.trip = Math.max(0, c.trip - dt);
    c.c.root.rotation.z = c.tripSide * 1.39 * Math.min(1, (2.1 - c.trip) * 5, c.trip * 4);
  }
  if (c.wrapped > 0 && (c.wrapped -= dt) <= 0) c.sack.visible = false;
  if (c.airMail > 0 && (game.tick & 1) === 0) {
    game.fx.burst(c.pos, 4, { speed: 2, up: 1, life: 0.48, size: 0.7, glow: 1.5 });
  }
  if (c.airMail > 0 && (c.airMail -= dt) <= 0) {
    game.sfxAt('honk', c.pos);
    game.fx.burst(c.pos, 44, { speed: 7, up: 4, life: 1.2 });
    game.damage(c, c.delivery, {
      gun: true,
      by: c.deliveryBy,
      gid: c.deliveryGun || 'board',
      at: c.pos.clone().setY(1),
    });
  }
}

export function fireCourt(game, g, muz, o, d, player, by, power, left) {
  const local = by === game.net.id,
    versus = game.mode === 'versus';
  const active = versus ? local || ownsBot(game, by) : !game.isClient();
  const targets = versus ? courtFoes(game, by) : game.clowns;
  if (g.special) return sideline(game, g, o, d, power, { player, by, local, active, targets, left });
  const note = (...args) => {
    if (local) UI.add(...args);
  };
  if (g.id === 'bazooka') {
    const m = new T.Mesh(game.ball.mesh.geometry, game.ball.mesh.material);
    m.castShadow = true;
    m.scale.setScalar(2.25);
    m.position.copy(o).addScaledVector(d, 0.72);
    game.scene.add(m);
    game.shots.push({
      m,
      v: d.multiplyScalar(24),
      mine: true,
      by,
      ghost: !active,
      life: 2.6,
      dmg: g.dmg * power,
      gid: g.id,
      banks: 0,
      r: 3.3,
    });
    return;
  }
  const wild=game.mad?.wild
  if(wild&&!game.isClient())wild.strike(o,d,g.id==='netbow'?32:4.4,g.id==='netbow'?48:115)
  if (g.id === 'netbow') {
    let range = wild?.trace(o,d,32)?.dist??32;
    for (const c of targets) {
      if (c.dead) continue;
      const hit = c.hitTest(o, d);
      if (hit) range = Math.min(range, hit.t + 0.25);
    }
    if (d.y < 0) range = Math.min(range, -o.y / d.y);
    const at = o.clone().addScaledVector(d, range);
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      game.fx.tracer(
        muz,
        at.clone().add(new T.Vector3(Math.cos(angle), Math.sin(angle), 0)),
        g.color,
        0.024,
        0.19,
      );
    }
    if (!active) return;
    let caught = 0;
    for (const c of [...targets]) {
      if (
        c.dead ||
        c.pos
          .clone()
          .add(new T.Vector3(0, c.c.scale, 0))
          .distanceTo(at) > 3.25
      )
        continue;
      if (c.mate) {
        affectRival(game, c, g.id, g.dmg * power, d, by);
        caught++;
        continue;
      }
      if (c.type !== 'boss') {
        tangle(c);
        caught++;
      }
      game.damage(c, (c.type === 'boss' ? 50 : g.dmg) * power, { by, gun: true, gid: g.id, at });
    }
    if (caught) note(caught + ' BAGGED! SWAP TO BOARD AND SWING', 't');
    return;
  }
  if (local) game.vm.swing = 0.32;
  const close = (pos) => {
    const delta = pos.clone().sub(o);
    return delta.length() < 4.4 && delta.normalize().dot(d) > 0.33;
  };
  for (const item of game.streakObjs) {
    if (item.special === 'clock' && close(item.m.position)) {
      item.m.userData.volley(d);
      game.audio.sfx('rim');
      note('HOT POTATO!', 't');
    }
  }
  for (const s of game.shots)
    if (!s.mine && close(s.m.position)) {
      s.mine = true;
      s.by = by;
      s.ghost = !active;
      s.v.copy(d).multiplyScalar(29);
      s.v.y += 2;
      s.life = 1.5;
      s.dmg = 105 * power;
      s.homing = false;
      note('RETURN TO CATERING', 't');
      game.audio.sfx('honk');
    }
  if (!active) return;
  let flying = 0;
  for (const c of [...targets]) {
    const at = c.pos.clone();
    at.y += c.c.scale;
    if (c.dead || !close(at)) continue;
    if (c.mate) {
      affectRival(game, c, g.id, g.dmg * power, d, by);
      continue;
    }
    const combo = c.wrapped > 0;
    if (c.type !== 'boss') {
      c.stun = combo ? 1.1 : 0.48;
      c.yv = combo ? 11 : 5;
      c.kick
        .copy(c.pos)
        .sub(player.pos)
        .setY(0)
        .normalize()
        .multiplyScalar(combo ? 51 : 21);
    }
    if (combo) {
      c.wrapped = c.pin = 0;
      c.sack.visible = false;
      c.airMail = 0.72;
      c.deliveryBy = by;
      c.delivery = 185 * power;
      flying++;
    } else game.damage(c, g.dmg * power, { by, gun: true, gid: g.id, at });
    game.audio.sfx('boing', { rate: combo ? 1.45 : 0.75 });
  }
  if(flying)game.booth('airline');
  if (flying)
    UI.banner(flying > 1 ? 'FAMILY SIZE!' : 'CLOWN AIRLINES', flying + ' airborne. No refunds.', 'teal', 1.4);
}

// Each floor or wall bank increases blast radius and damage. Third contact detonates.
export function bank(game, s) {
  const p = s.m.position;
  let banked = (game.arena.terrain?.contact(p,s.v,.26,s.prev,.96)||0)>0;
  if(game.arena.terrain?.plan)banked=game.arena.terrain.plan.confine(p,s.v,.28,1)||banked;
  else for (const [axis, edge] of [
    ['x', 11],
    ['z', 18],
  ]) {
    if (Math.abs(p[axis]) >= edge && p[axis] * s.v[axis] > 0) {
      p[axis] = Math.sign(p[axis]) * edge;
      s.v[axis] *= -1;
      banked = true;
    }
  }
  if (p.y < 0.28 && s.v.y < 0) {
    p.y = 0.28;
    s.v.y = 5;
    banked = true;
  }
  if (!banked) return;
  if (++s.banks > 2) {
    s.life = 0;
    return;
  }
  game.sfxAt('bounce', p);
  s.dmg *= 1.28;
  s.r += 0.65;
  game.fx.burst(p, 12, { speed: 3, up: 2, life: 0.32, glow: 2 });
}
