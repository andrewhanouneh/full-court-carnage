import { clamp, colors, side } from './floor.js';
import { target } from './trials.js';
import { ink, paper, brass, mint, sides, pi, tau } from './bookedStudio.js';

export function put(root, p, y = 0) {
  root.visible = !!p;
  if (p) root.position.set(p.x, (p.y || 0) + y, p.z);
  return root;
}
export function flat(k, parent, color, r, width = 0.074, y = 0.09) {
  const mark = k.group(parent, 0, y, 0);
  mark.scale.y = 0.14;
  k.ring(mark, color, 0, 0, 0, r, width);
  return mark;
}
export function foot(k, parent, team, r = 0.74) {
  const root = k.group(parent);
  flat(k, root, ink, r, 0.142, 0.086);
  flat(k, root, team, r, 0.086, 0.099);
  return root;
}
export function star(k, root, size, color = brass) {
  for (let i = 0; i < 5; i++) {
    const g = k.group(root);
    g.rotation.z = (tau * i) / 5;
    k.box(g, color, 0, size * 0.34, 0.002 * i, size * 0.43, size * 0.92, 0.08).rotation.z = -0.32;
  }
}
export function link(k, p, color, wide = 0.09) {
  const root = k.group(p);
  k.box(root, color, 0, 0, 0.5, wide, wide, 1);
  return (a, b) => {
    root.visible = !!a && !!b;
    if (!root.visible) return;
    put(root, a);
    const x = b.x - a.x,
      y = (b.y || 0) - (a.y || 0),
      z = b.z - a.z;
    root.rotation.order = 'YXZ';
    root.rotation.y = Math.atan2(x, z);
    root.rotation.x = -Math.atan2(y, Math.hypot(x, z));
    root.scale.z = Math.hypot(x, y, z) || 0.001;
  };
}
export function basketball(k, parent, marked = false) {
  const root = k.group(parent),
    ball = k.group(root);
  k.oval(ball, '#ed6328', 0, 0, 0, 0.665, 0.665, 0.665);
  for (let i = 0; i < 2; i++) {
    const r = k.ring(ball, '#3e1722', 0, 0, 0, 0.331, 0.018);
    r.rotation.set(pi / 2, (pi / 2) * i, 0);
  }
  for (const d of sides) {
    const r = k.ring(ball, '#381528', 0, d * 0.205, 0, 0.261, 0.015);
    r.rotation.z = 0.25;
  }
  const a = k.group(root, 0, 0.41, 0.02);
  if (marked) {
    const g = k.group(a, 0, 0.32, 0);
    star(k, g, 0.48, '#fff06d');
    g.rotation.x = -0.88;
  }
  const gloves = k.group(root);
  for (const sign of sides) {
    const hand = k.group(gloves, sign * 0.44, 0, 0);
    k.oval(hand, '#95ed98', 0, 0, 0, 0.27, 0.42, 0.41);
    for (let i = -1; i <= 1; i++) k.oval(hand, mint, -sign * 0.086, 0.19, 0.125 * i, 0.135, 0.247, 0.135);
    k.tube(hand, '#7e37b8', sign * 0.03, -0.196, 0, 0.29, 0.135, 0.36);
  }
  return {
    root,
    pose(t, b, hands) {
      put(root, b);
      ball.rotation.set((b.vz || 1) * t * 0.48, (b.vx || 1) * t * 0.46, t * 2.46);
      gloves.visible = !!hands;
      gloves.rotation.z = t * 5.63;
      a.rotation.y = 0.22 * Math.cos(t * 3);
    },
  };
}

export function goal(k, parent, team) {
  const root = k.group(parent),
    frame = k.group(root),
    net = k.group(root, 0, 3.05, 0),
    color = colors[team];
  const stand = k.group(frame, 0, 0, -1.51);
  k.box(stand, ink, 0, 1.72, 0, 0.23, 3.44, 0.25);
  k.box(stand, color, 0, 0.88, 0, 0.48, 1.75, 0.45);
  k.box(stand, paper, 0, 1.46, 0.24, 0.48, 0.16, 0.03);
  k.box(stand, ink, 0, 3.5, 0.36, 0.24, 0.19, 0.88);
  k.box(stand, brass, 0, 3.05, 0.71, 0.25, 0.16, 0.38);
  for (const d of sides) {
    k.box(frame, color, 1.14 * d, 3.74, -0.78, 0.12, 1.49, 0.15);
    k.box(frame, paper, 0, 3.74 + d * 0.73, -0.78, 2.34, 0.12, 0.15);
    k.box(frame, paper, 0.43 * d, 3.41, -0.77, 0.074, 0.68, 0.11);
  }
  k.box(frame, paper, 0, 3.74, -0.77, 0.91, 0.08, 0.11);
  k.box(frame, ink, 0, 3.05, -0.72, 0.34, 0.136, 0.47);
  k.ring(root, ink, 0, 3.014, 0, 0.65, 0.112);
  k.ring(root, '#ff6625', 0, 3.067, 0, 0.65, 0.091);
  k.ring(root, '#ffe46e', 0, 3.128, 0, 0.64, 0.035);
  for (let i = 0; i < 9; i++) {
    const g = k.group(net);
    g.rotation.y = (tau * i) / 9;
    for (const d of sides) {
      const strand = k.box(g, paper, 0, -0.41, 0.5, 0.036, 0.885, 0.036);
      strand.rotation.set(0.26, 0, 0.27 * d);
    }
  }
  for (let i = 0; i < 3; i++) k.ring(net, paper, 0, -0.34 - i * 0.21, 0, 0.52 - i * 0.074, 0.024);
  const tabs = [
    k.box(frame, brass, 0.83, 3.93, -0.63, 0.38, 0.64, 0.14),
    k.box(root, brass, 0, 2.9, 0.69, 0.37, 0.5, 0.13),
  ];
  const tag = flat(k, frame, color, 0.69, 0.069, 0.094);
  return {
    root,
    pose(t, q) {
      const r = q.rims[team],
        h = target(q, team);
      put(root, h);
      root.rotation.y = side(team) === -1 ? 0 : pi;
      root.visible = q.kind !== 'cloth' && (!q.zed || !team || q.gym) && (!q.clock || q.clock.team === team);
      if (q.gym?.drop?.team === team && !q.gym.drop.remote) root.visible = false;
      const f = r.swish != null ? clamp(1 - (q.t - r.swish) / 0.58, 0, 1) : 0;
      const kick = Math.sin(pi * 2 * f) * f;
      net.rotation.x = kick * 0.41;
      net.scale.set(1 + kick * 0.36, 1 - kick * 0.26, 1 + kick * 0.16);
      tag.rotation.y = t;
      for (let i = 0; i < tabs.length; i++) tabs[i].visible = !!q.clock?.tab?.[i];
      stand.visible = q.kind !== 'crowd';
    },
  };
}

export function particles(k, parent) {
  const stamps = Array.from({ length: 14 }, () => {
    const root = k.group(parent);
    const halo = flat(k, root, paper, 0.54, 0.056, 0.017);
    const chips = Array.from({ length: 9 }, () => k.box(root, brass, 0, 0.5, 0, 0.095, 0.235, 0.1));
    return { root, halo, chips };
  });
  return (q, calm, lower) => {
    const fx = q.fx;
    for (let i = 0; i < stamps.length; i++) {
      const effect = fx[fx.length - 1 - i],
        { root, halo, chips } = stamps[i];
      root.visible = false;
      if (!effect || (effect.down != null && effect.down !== lower)) continue;
      const u = (q.t - effect.at) / 0.82;
      if (u < 0 || u >= 1) continue;
      put(root, effect);
      const tint = k.tint(effect.color);
      halo.children[0].tint = tint;
      halo.scale.x = halo.scale.z = calm ? 1.8 : 1 + 2 * u;
      halo.visible = u < 0.65;
      for (let j = 0; j < chips.length; j++) {
        const c = chips[j],
          ang = (j * tau) / 9 + effect.n * 1.23;
        c.visible = !calm;
        if (calm) continue;
        c.tint = j % 2 ? tint : k.tint(j % 3 ? brass : paper);
        const d = u * (j % 3 ? 1.35 : 2.14);
        c.position.set(d * Math.cos(ang), Math.max(-effect.y + 0.11, u * (4 + j * 0.33 - 7 * u)), d * Math.sin(ang));
        c.scale.setScalar((1 - u) ** 0.45);
        c.rotation.set(ang + u * 7, u * 12, -ang);
      }
    }
  };
}
