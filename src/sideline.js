import * as THREE from 'three';
import { affectRival } from './rival.js';
import { UI } from './ui.js';
import { mascot } from './mascots.js';

const geometry = new Map();
export function figure(id) {
  if (!geometry.has(id)) geometry.set(id, mascot(id));
  return geometry.get(id);
}

const digits = [];
function countdown(n) {
  if (!digits[n]) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#1d0c22';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#ff4c25';
    ctx.lineWidth = 9;
    ctx.strokeRect(4, 4, 120, 120);
    ctx.fillStyle = '#ffde43';
    ctx.font = 'bold 108px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(n), 64, 102);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    digits[n] = new THREE.SpriteMaterial({ map, toneMapped: false });
  }
  return digits[n];
}

export function sideline(game, gun, origin, aim, power, { player, by, local, active, targets, left }) {
  const call={chicken:'poultry',clock:'clockBomb',bus:'bus',inflatable:'screenMan'}[gun.id];
  if(local&&call)game.booth(call);
  const note = (...args) => {
    if (local) UI.add(...args);
  };
  const id = gun.id,
    dir = aim.clone().setY(0).normalize();
  const hit = (c, amount) =>
    c.mate
      ? affectRival(game, c, id, amount * power, dir, by)
      : game.damage(c, amount * power, { by, gun: true, gid: id, at: c.pos.clone().setY(1) });
  // Use the existing quarter-scoped objects so pause, restart and cleanup work together.
  const run = (m, up) => {
    game.scene.add(m);
    game.streakObjs.push({ m, t: 0, tag: true, special: id, by, up });
  };
  if (id === 'ankles') {
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    const sign = left ? -1 : 1;
    if (local || (game.net.host && Number.isInteger(player.bot))) player.vel.addScaledVector(side, sign * 13);
    const m = new THREE.Mesh(game.ball.mesh.geometry, game.ball.mesh.material);
    m.scale.setScalar(1.75);
    run(m, ({ t }) => {
      const u = Math.min(t / 0.5, 1);
      m.position
        .copy(player.pos)
        .addScaledVector(dir, 1.45)
        .addScaledVector(side, sign * (1 - 2 * u));
      m.position.y += 0.25 + 1.1 * Math.abs(Math.cos(Math.PI * u));
      m.rotation.z = sign * u * 10;
      return u < 1;
    });
    if (!active) return;
    let n = 0;
    for (const c of [...targets]) {
      if (c.dead || c.pos.distanceTo(player.pos) > 7) continue;
      if (c.mate) {
        hit(c, 15);
        n++;
        continue;
      }
      if (c.type !== 'boss') {
        c.stun = 2.1;
        c.trip = 2.1;
        c.tripSide = c.pos.clone().sub(player.pos).dot(side) > 0 ? 1 : -1;
        c.kick.addScaledVector(side, c.tripSide * 5);
        n++;
      }
      hit(c, 15);
    }
    game.audio.sfx('squeak');
    note(n ? n + ' ANKLES SENT TO LOST AND FOUND' : 'GRANDMA STILL HAS IT', 't');
    return;
  }
  if (id === 'clock') {
    const m = new THREE.Group(),
      ball = new THREE.Mesh(game.ball.mesh.geometry, game.ball.mesh.material);
    ball.castShadow = true;
    ball.scale.setScalar(2.7);
    m.add(ball);
    const timer = new THREE.Sprite(countdown(3));
    timer.position.y = 0.95;
    timer.scale.setScalar(0.82);
    m.add(timer);
    m.position.copy(origin).addScaledVector(aim, 0.85);
    const v = aim.clone().multiplyScalar(12);
    v.y += 3;
    m.userData.volley = (direction) => {
      v.copy(direction).multiplyScalar(23);
      v.y += 4;
    };
    let last = 4;
    run(m, ({ t }, dt) => {
      v.y -= 19 * dt;
      m.position.addScaledVector(v, dt);
      ball.rotation.x -= v.length() * dt;
      for (const [axis, edge] of [
        ['x', 10.7],
        ['z', 17.7],
      ]) {
        if (Math.abs(m.position[axis]) > edge) {
          m.position[axis] = Math.sign(m.position[axis]) * edge;
          v[axis] *= -0.6;
        }
      }
      if (m.position.y < 0.35) {
        m.position.y = 0.35;
        v.y = Math.abs(v.y) * 0.42;
        v.x *= 0.65;
        v.z *= 0.65;
      }
      if (t >= 3) {
        game.audio.sfx('buzzer');
        if (active) {
          const previous = game.ghostFx, credit = game.credit;
          try {
            game.ghostFx = false;
            game.credit = by;
            game.boom(m.position.clone(), 6.2, 185 * power);
          } finally {
            game.ghostFx = previous;
            game.credit = credit;
          }
        } else game.fx.explosion(m.position, 6.2);
        note('TIME EXPIRED. SO DID THEY.', 't');
        return false;
      }
      const left = Math.ceil(3 - t);
      if (left !== last) {
        last = left;
        timer.material = countdown(left);
        game.audio.sfx('bounce', { rate: 2 - left * 0.3 });
      }
      return true;
    });
    return;
  }
  const m = new THREE.Mesh(figure(id), game.vmat());
  m.castShadow = true;
  m.receiveShadow = true;
  m.position.copy(origin).setY(0);
  const seen = new Set();
  if (id === 'bus') {
    m.position.addScaledVector(dir, 1.8);
    m.scale.setScalar(0.14);
    m.rotation.y = Math.atan2(dir.x, dir.z);
    run(m, ({ t }, dt) => {
      const u = Math.min(1, t * 2.6);
      m.scale.set(0.25 + 0.75 * u, 0.15 + 0.85 * u, u);
      m.position.addScaledVector(dir, dt * (u < 1 ? 5 : 23));
      m.position.y = Math.abs(Math.sin(t * 18)) * 0.13;
      if (u < 1) return true;
      if (!m.userData.honked) {
        m.userData.honked = true;
        game.audio.sfx('honk', { rate: 0.55 });
      }
      if (active)
        for (const c of [...targets]) {
          if (c.dead || seen.has(c)) continue;
          const delta = c.pos.clone().sub(m.position);
          if (
            Math.abs(delta.dot(dir)) > 2.7 ||
            Math.abs(delta.x * dir.z - delta.z * dir.x) > 1.6 + c.r ||
            delta.y > 3
          )
            continue;
          seen.add(c);
          hit(c, 145);
          if (!c.mate && !c.dead && c.type !== 'boss') {
            c.kick.copy(dir).multiplyScalar(32);
            c.yv = 9;
          }
        }
      return t < 2.6 && Math.abs(m.position.x) < 16 && Math.abs(m.position.z) < 24;
    });
    note('NO STOPS UNTIL THE PARKING LOT', 't');
    return;
  }
  if (id === 'chicken') {
    m.position.addScaledVector(dir, 6);
    m.position.x = THREE.MathUtils.clamp(m.position.x, -10, 10);
    m.position.z = THREE.MathUtils.clamp(m.position.z, -17, 17);
    m.rotation.y = Math.atan2(-dir.x, -dir.z);
    m.position.y = 8;
    let called = false;
    run(m, ({ t }) => {
      m.position.y = Math.max(0, 8 - 42 * t * t) + Math.max(0, t - 2) * 12;
      m.rotation.z = 0.1 * Math.sin(t * 12);
      if (!called && m.position.y === 0) {
        called = true;
        game.audio.sfx('whistle');
        game.shake(0.3);
        game.fx.burst(m.position, 65, { speed: 7, life: 1.1, up: 5 });
        if (active)
          for (const c of [...targets]) {
            if (c.dead || c.pos.distanceTo(m.position) > 6) continue;
            if (c.mate) {
              hit(c, 95);
              seen.add(c);
              continue;
            }
            if (c.type === 'boss') {
              hit(c, 95);
              continue;
            }
            c.stun = 1.2;
            c.yv = 20;
            c.airMail = 0.57;
            c.delivery = c.hp + 1000;
            c.deliveryGun = id;
            c.deliveryBy = by;
            seen.add(c);
          }
        if (local && active) UI.add(seen.size + ' EJECTED FOR EXCESSIVE CLOWNING', 't');
      }
      return t < 2.8;
    });
    return;
  }
  // The inflatable shades the nearest threat, leaving its owner's shooting lane clear.
  let blocked = 0;
  run(m, ({ t }, dt) => {
    const target = game.near(player.pos, 12);
    const toward = target ? target.pos.clone().sub(player.pos).setY(0).normalize() : dir;
    const right = new THREE.Vector3(-toward.z, 0, toward.x);
    const spot = player.pos.clone().setY(0).addScaledVector(toward, 3).addScaledVector(right, 2);
    m.position.lerp(spot, 1 - Math.exp(-7 * dt));
    m.rotation.y = Math.atan2(-toward.x, -toward.z);
    m.rotation.z = Math.sin(6 * t) * 0.13;
    m.scale.y = Math.min(1, t * 3, Math.max(0, (8 - t) * 3)) * (1 + 0.04 * Math.sin(t * 11));
    if (t < 0.32) return true;
    for (let i = game.shots.length - 1; i >= 0; i--) {
      const s = game.shots[i];
      if (
        (!s.mine || (game.mode === 'versus' && s.gid === 'bazooka' && s.by !== by)) &&
        s.m.position.distanceTo(m.position.clone().setY(1.75)) < 2.55
      ) {
        game.fx.burst(s.m.position, 10);
        game.dropShot(i);
        game.audio.sfx('squeak');
        blocked++;
      }
    }
    if (active)
      for (const c of targets) {
        if (c.dead || c.type === 'boss' || c.pos.distanceTo(m.position) > 2.6 || c.stun > 0) continue;
        if (c.mate) {
          if (!seen.has(c)) {
            hit(c, 22);
            seen.add(c);
            blocked++;
          }
          continue;
        }
        c.stun = 0.65;
        c.kick.copy(toward).multiplyScalar(22);
        c.yv = 4;
        game.audio.sfx('boing');
        blocked++;
      }
    if (t >= 8) note('SIXTH MAN • ' + blocked + ' STOPS', 't');
    return t < 8;
  });
}
