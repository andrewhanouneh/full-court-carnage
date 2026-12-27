import { group, shape, black, gold, mint, white, red } from './tour.js';
import { UI } from './ui.js';

const tips = [
  'Stop moving at the whistle',
  'Dodge the slippers on the way back',
  'Sidestep the charge',
  'Clear the egg targets',
  'Jump over the shockwave',
  'Escape the grave hands',
  'Dodge the overdue bills',
  'Jump the stadium wave',
  'Stay between the chains',
];
const tau = Math.PI * 2;
// One host-authoritative pattern per attack. Replicate its origin and aim once,
// then reconstruct projectiles from match time instead of streaming each mesh.
export function pattern(m, b) {
  if (!b?.hero || b.dead) {
    m.patternRoot?.removeFromParent();
    m.patternRoot = null;
    return;
  }
  const i = b.variant - 100,
    t = m.t;
  if (m.s.windup - t < 0.92 && m.s.windup > t && m.warned !== m.s.windup) {
    m.warned = m.s.windup;
    UI.add(tips[i], 'r');
  }
  const data = m.s.pattern;
  if (!data || data[0] !== i) return;
  const [, start, x, z, yaw, phase, tx, tz] = data,
    age = t - start;
  if (age > 2.7) {
    m.patternRoot?.removeFromParent();
    m.patternRoot = null;
    return;
  }
  const count = [1, 2 + phase * 2, 1, phase + 2, 1, phase * 2, 3 + phase, 1, phase + 2][i];
  if (m.patternIndex !== i || m.patternTime !== start || !m.patternRoot) {
    m.patternRoot?.removeFromParent();
    m.patternRoot = group(m.root);
    m.patternIndex = i;
    m.patternTime = start;
    m.tagged = new Set();
    for (let j = 0; j < count; j++) {
      const o = group(m.patternRoot);
      if (i === 0 || i === 4) {
        for (let n = 0; n < 2; n++)
          shape(
            o,
            n ? white : i === 4 ? red : mint,
            0,
            n * 0.12,
            0,
            1 - n * 0.04,
            1 - n * 0.04,
            0.08,
            2,
          ).rotation.x = Math.PI / 2;
      } else if (i === 1) {
        shape(o, '#dd4393', 0, 0, 0, 0.85, 0.28, 1.65, 1);
        shape(o, '#ffe5f3', 0, 0.15, 0.36, 0.88, 0.48, 0.81, 1);
        for (const s of [-1, 1]) shape(o, white, 0.17 * s, 0.52, 0.39, 0.22, 0.55, 0.22, 1).rotation.z = -s * 0.28;
      } else if (i === 2) {
        for (let a = -1; a <= 1; a++) shape(o, gold, 0, 0.05, a * 0.8, 2.8, 0.06, 0.28);
      } else if (i === 3 || i === 5) {
        shape(o, i === 3 ? gold : mint, 0, 0.05, 0, 3, 3, 0.12, 2).rotation.x = Math.PI / 2;
        const moving = group(o);
        if (i === 3) {
          shape(moving, white, 0, 0, 0, 1.25, 1.7, 1.25, 1);
          shape(moving, gold, 0, 0, 0.51, 0.55, 0.69, 0.55, 1);
        } else {
          shape(moving, '#76b54d', 0, 0.66, 0, 1.42, 1.36, 0.5, 1);
          for (let n = -2; n <= 2; n++)
            shape(moving, mint, n * 0.32, 1.45, 0, 0.25, 1.52 - Math.abs(n) * 0.25, 0.25, 1).rotation.z =
              -n * 0.19;
        }
      } else if (i === 6) {
        shape(o, '#4fdd89', 0, 0, 0, 1.45, 0.85, 0.08);
        shape(o, '#194236', 0, 0, 0, 0.6, 0.6, 0.11, 1);
        for (const s of [-1, 1]) shape(o, white, 0.52 * s, 0, 0, 0.13, 0.6, 0.1);
      } else if (i === 7) {
        for (let n = -10; n <= 10; n++) {
          const fan = group(o, n, 0, 0);
          shape(fan, n % 2 ? red : '#118cfb', 0, 0.3, 0, 0.85, 0.58, 0.3);
          shape(fan, white, 0.3, 0.72, 0, 0.2, 0.56, 0.27);
        }
      } else {
        for (let n = 0; n < 15; n++)
          shape(o, n % 2 ? '#b982ff' : white, 0, 0, n * 0.88, 0.75, 1.12, 0.56, 2).rotation.y = n % 2 ? 1.35 : 0;
      }
    }
  }
  const ground = (x, z) => m.g.arena.terrain?.height(x, z) || 0;
  const impact = (id, damage, kick, extra = {}) => {
    if (!m.host || m.tagged.has(id)) return;
    m.tagged.add(id);
    m.emit('impact', { to: id, d: damage, kick, ...extra });
  };
  const players = m.list;
  m.patternRoot.children.forEach((o, j) => {
    let a = yaw + (j - (count - 1) / 2) * 0.28,
      d = age * 11,
      h = 0;
    const side = j - (count - 1) / 2;
    if (i === 1) {
      d = Math.sin((Math.PI * age) / 2.7) * 19;
      h = 0.96 + Math.sin(age * 5 + j) * 0.22;
      o.rotation.set(0.14, age * 7, 0.28);
    }
    if (i === 6) {
      d = age * 13;
      h = 1.16 + 0.5 * Math.cos(j + age * 7);
      o.rotation.set(0, a, age * 5);
    }
    o.position.set(x + Math.sin(a) * d, h, z + Math.cos(a) * d);
    if (i === 0 || i === 4) {
      o.position.set(x, 0.18, z);
      o.scale.setScalar(Math.max(0.05, d * 2));
      o.scale.y = 1;
    }
    if (i === 2) {
      o.position.copy(b.pos);
      o.rotation.y = yaw;
      o.visible = age < 0.8;
    }
    if (i === 3 || i === 5) {
      const radius = j === 0 ? 0 : 3.4;
      o.position.set(
        tx + radius * Math.sin((j * tau) / (count - 1)),
        0,
        tz + radius * Math.cos((j * tau) / (count - 1)),
      );
      const u = age - 1 - j * 0.09;
      o.children[1].position.y = i === 3 ? Math.max(0.3, -u * 9) : 0;
      o.children[1].scale.y =
        i === 3 ? Math.max(0.01, Math.min(1, 1 - u * 4)) : Math.max(0.01, Math.min(1, u * 6));
      o.visible = u < (i === 3 ? 0.38 : 1.15);
    }
    if (i === 7) {
      o.position.set(0, 0, (yaw >= 0 ? 1 : -1) * (age * 15 - 19));
      o.children.forEach(
        (fan, n) => (fan.position.y = ground(fan.position.x, o.position.z) + 0.18 * Math.sin(n + age * 6)),
      );
    } else if (i === 8) {
      a = yaw + (j * tau) / count + age * 0.92;
      o.position.set(x, 0.72, z);
      o.rotation.y = a;
      o.scale.z = Math.min(1, age * 1.2);
    }
    if (i !== 7 && i !== 2) o.position.y += ground(o.position.x, o.position.z);
    for (const [id, p] of players) {
      if (p.hp <= 0 || m.tagged.has(id)) continue;
      const dx = p.pos.x - o.position.x,
        dz = p.pos.z - o.position.z,
        r = Math.hypot(dx, dz);
      const height = p.pos.y - ground(p.pos.x, p.pos.z);
      if (i === 4 && Math.abs(r - d) < 1.1 && height < 0.64) impact(id, 15, [0, 10, phase * 3]);
      if (i === 7 && Math.abs(dz) < 1.2 && height < 0.88)
        impact(id, 12, [0, 5 + phase * 2, (yaw >= 0 ? 1 : -1) * 8]);
      if ((i === 1 || i === 6) && r < 0.92 && p.pos.y < o.position.y + 0.35 && p.pos.y > o.position.y - 2.2)
        impact(id, 9, [Math.sin(a) * 5, 3, Math.cos(a) * 5], i === 6 ? { snare: 0.8 } : {});
      if ((i === 3 || i === 5) && o.visible && age > 1 + j * 0.09 && r < 1.55 && height < 1.1)
        impact(id, 12, [0, 7, 0], i === 5 ? { snare: 1 } : {});
      if (i === 2 && age < 0.8 && r < 2.25 && height < 1.75)
        impact(id, 12, [Math.sin(yaw) * 14, 5, Math.cos(yaw) * 14]);
      if (
        i === 8 &&
        height < 0.9 &&
        r < 12 * o.scale.z &&
        dx * Math.sin(a) + dz * Math.cos(a) > 0 &&
        Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < 0.52
      )
        impact(id, 8, [0, 4, 0], { lock: 1.2 });
    }
  });
}
