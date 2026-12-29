import { group as G, shape as B } from './tour.js';
import { colors } from './disasterData.js';
import { team, front, heading, dist, ground, tau, clamp } from './disasterSpace.js';
import { vehicleArt } from './disasterActors.js';
import { furniture, eyes } from './disasterProps.js';
import { ink, white, blue, orange, pink, gold, mint, hoop, house } from './disasterStage.js';

function property(p, f) {
  const c = colors[f.by % 8];
  B(p, ink, 0, 0, 0, 4.12, 0.28, 3.26);
  B(p, c, 0, 1.21, -1.48, 4.12, 2.36, 0.28);
  for (const s of [-1, 1]) {
    B(p, c, s * 1.93, 1.23, 0, 0.25, 2.51, 3.27);
    B(p, pink, s * 1.04, 2.83, 0, 2.61, 0.33, 3.92).rotation.z = -s * 0.44;
  }
  B(p, ink, 1.35, 3.5, -0.88, 0.49, 1.43, 0.54);
  B(p, white, 1.35, 4.27, -0.88, 0.66, 0.24, 0.69);
  const living = G(p, -0.36, 0.15, 0.24);
  living.scale.setScalar(0.78);
  furniture(living, f.furnishing, gold);
  furniture(G(p, 1.12, 0.18, -0.61), 3, mint);
}
function scroll(p) {
  const paper = [];
  for (let j = 0; j < 18; j++) {
    const bit = G(p);
    paper.push(bit);
    B(bit, white, 0, 0, 0, 0.38, 0.07, 1.25);
    B(bit, j % 4 ? ink : pink, 0, 0.045, 0, 0.28, 0.025, 0.14);
  }
  return (a, q, t) => {
    const len = Math.hypot(a.u - a.x, a.w - a.z),
      alpha = (t - a.at) / (a.until - a.at);
    for (let j = 0; j < 18; j++) {
      const s = j / 17,
        wrap = Math.max(0, s - 0.67) * 18 * alpha;
      const x = wrap > 0 ? Math.sin(wrap) * 1.51 : Math.sin(s * 4 + alpha * 4) * Math.sin(s * 4.689);
      const z = wrap > 0 ? len - Math.cos(wrap) * 1.41 : len * 1.48 * s;
      const v = paper[j];
      v.position.set(x, 1.49 + Math.sin(s * 3.14) * Math.sin(alpha * 3.14) + wrap * 0.09, z);
      v.rotation.y = wrap > 0 ? 1.57 - wrap : 0;
      v.scale.z = wrap > 0 ? 1.21 : Math.max(0.26, len * 0.081);
    }
    p.rotation.y = Math.atan2(a.u - a.x, a.w - a.z);
  };
}
function projectile(p, f) {
  switch (f.kind) {
    case 0:
      property(p, f);
      break;
    case 2:
      for (let j = 0; j <= f.load + 1; j++)
        B(
          p,
          [blue, gold, orange, white, mint][j % 5],
          Math.sin(j * 4) * 0.55,
          Math.cos(j * 4) * 0.55,
          0,
          1,
          1,
          1,
          1,
        );
      break;
    case 3:
      B(p, white, 0, 0.55, 0, 1.42, 0.23, 0.27);
      for (const s of [-1, 1]) B(p, ink, s * 0.61, 0.03, 0, 0.24, 1.12, 0.24);
      break;
    case 4:
      for (const s of [-1, 1]) {
        B(p, pink, s * 0.58, 0.21, 0, 0.91, 0.91, 0.91, 2);
        B(p, white, s * -0.31, 1.32, 0, 0.16, 2.07, 0.19).rotation.z = -s * 0.6;
      }
      break;
    case 5:
    case 13: {
      const tidal = f.kind === 5,
        beads = [];
      for (let j = 0; j < 24; j++) {
        const a = G(p);
        beads.push(a);
        B(a, tidal ? blue : orange, 0, 0, 0, 0.46, tidal ? 1.27 : 0.67, 0.64);
        B(a, white, 0, tidal ? 0.6 : 0.25, 0, 0.49, 0.19, 0.68);
      }
      return (a, q, t) => {
        const r = tidal ? Math.min(12, (t - a.at) * 10) : 6;
        for (let j = 0; j < beads.length; j++) {
          const v = beads[j],
            theta = (j * tau) / 24 + (tidal ? 0 : (t - a.at) * 4);
          v.position.set(r * Math.sin(theta), 0.57 + Math.sin(j + t * 7) * 0.27, r * Math.cos(theta));
          v.rotation.y = theta;
          v.scale.x = tidal ? r * 0.54 : 1;
        }
      };
    }
    case 7:
      return scroll(p);
    case 9:
      B(p, ink, 0, 0.27, 0, 1.63, 1.32, 1.53);
      hoop(p, gold, 0, 1.03, 0, 1.46).rotation.x = 0;
      break;
    case 11:
      for (let j = 0; j < 7; j++)
        B(p, j % 3 ? mint : white, Math.sin(j * 5) * 0.42, Math.cos(j * 2) * 0.41, 0, 0.87, 0.87, 0.87, 1);
      break;
    case 15:
      B(p, white, 0, 0.13, 0, 1.36, 1.36, 1.36, 1);
      break;
    case 16:
      B(p, white, 0, 0.45, 0, 1.55, 0.19, 2.07);
      B(p, blue, 0, 0.55, 0, 1.43, 0.13, 0.29);
      break;
  }
  return (a, q, t) => {
    const n = clamp((t - a.at) / (a.until - a.at), 0, 1);
    p.rotation.y = n * tau;
    p.rotation.z = Math.sin(n * tau) * 0.44;
  };
}
export function stunts(view, b, q, t) {
  const { add } = view;
  for (const f of q.stunts || []) {
    const r = clamp((t - f.at) / (f.until - f.at), 0, 1);
    const a =
      f.kind === 5 || f.kind === 7
        ? f
        : f.kind === 13
          ? { x: f.u, z: f.w }
          : {
              x: f.x + (f.u - f.x) * r,
              z: f.z + (f.w - f.z) * r,
              h: (1 - r) * (f.h + 1.57) + f.aim * r + Math.sin(r * Math.PI) * (f.kind === 0 ? 6.8 : 1.18),
            };
    add('payload' + f.id, a, (p) => projectile(p, f), '', f.kind === 0 ? 4 : false, f);
  }
  for (const r of q.wrecks || []) {
    const p = add('shard' + r.id, r, (p) => vehicleArt(p, r.plan, r.by, false, true), '', 3.41, {
      ...r.plan,
      health: [],
      spin: t * 5.6,
      heading: r.angle,
      slot: 0,
      mask: ~0,
    });
    p.rotation.z = (t - r.at) * 3.7;
    p.rotation.x = r.h ? 0.36 : 0;
    p.scale.setScalar(clamp(r.until - t, 0.07, 1));
  }
  for (const u of q.props)
    if (u.life && u.glue) {
      const a = q.props.find((p) => p.id === u.glue && p.life);
      if (!a) continue;
      const p = add('stick' + u.id, u, (p) => B(p, mint, 0, 1.05, 1.21, 0.48, 0.54, 2.41, 1));
      p.rotation.y = heading(u, a);
      p.rotation.x = (u.h - a.h) * 0.36;
    }
  if (b.ghost)
    for (let n = 0; n < q.corpses.length; n++) {
      const c = q.corpses[n];
      if (c.soul) continue;
      add('soul' + n, c, (p) => {
        B(p, mint, 0, 1.07, 0, 1.16, 1.21, 1.16, 1);
        eyes(p, 0, 1.14, 0.53, 1);
        hoop(p, gold, 0, 1.92, 0, 1.14);
        return (a, q, t) => {
          p.position.y = 0.38 * Math.cos(t * 4 + n);
        };
      });
    }
}
