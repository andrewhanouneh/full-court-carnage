import { tileColors } from './disasterGrounds.js';
import { duo as night } from './disasterNight.js';
import { duo as market } from './disasterAisle.js';
import { duo as water } from './disasterDepths.js';
import { duo as hatch } from './disasterHatch.js';
import { duo as suburb } from './disasterBlock.js';
import { group as G, shape as B } from './tour.js';
import { ground, dist, nearest, team, tau, mark, clamp } from './disasterSpace.js';
import { condition } from './disasterWildlife.js';
import { bogie, course } from './disasterWorlds.js';
import { colors } from './disasterData.js';
import { ink, white, blue, orange, pink, gold, mint, house, hoop } from './disasterStage.js';
import { eyes } from './disasterProps.js';
const steel = '#75809f',
  ice = '#aaf8ff',
  foam = '#fff7e6',
  raisin = '#633864',
  grass = '#98eb4e';
const sides = [-1, 1];
export const beast = (p, k) => [market, water, hatch, suburb, night][k >> 1](p, k % 2);
export function wildlife(p, a) {
  const model = beast(p, a.species),
    s = a.healthScale;
  const barGroup = G(p, 0, 5.92 * s, 0);
  const bar = B(barGroup, pink, 0, 0, 0, 3.06, 0.23, 0.31);
  B(barGroup, ink, 0, 0, 0, 3.27, 0.39, 0.22);
  const ring = hoop(p, gold, 0, 0.09, 0, 3);
  return (z, q, t) => {
    const life = z.hp / z.max;
    model.tick(t, z.lunge > t ? 2 : z.wind > 0 ? 1 : life < 0.32 ? 3 : 0, z.wind || 0, condition(z));
    model.root.scale.setScalar(s);
    bar.scale.x = 3.06 * life;
    bar.position.x = (life - 1) * 1.53;
    barGroup.rotation.y = -z.facing;
    ring.visible = z.wind > 0;
    ring.scale.setScalar(2.8 * s + 1.5 * (z.wind || 0));
    p.rotation.y = z.facing;
  };
}
function trainCar(p, a) {
  const color = a.driver != null ? colors[a.driver % 8] : [blue, orange, pink, white, gold][a.kind];
  for (const s of sides) {
    B(p, ink, s * 3.83, 0.37, 0, 0.35, 1, 8.94);
    B(p, color, s * 3.83, 0.92, 0, 0.45, 0.16, 8.94);
    for (let j = -1; j <= 1; j++) B(p, steel, s * 3.8, 1.25, j * 3, 0.27, 1.55, 0.36);
    B(p, orange, 0, 0.18, 4.34 * s, 7.35, 0.3, 0.31);
    B(p, ink, s * 1.77, 0.17, 4.84, 0.78, 0.3, 1.05);
  }
  for (let j = -1; j <= 1; j++) {
    const bit = a.id >> ((j + 1) * 2);
    B(p, color, j * 0.73, 0.14, 3.51, 0.49, 0.1, 0.32 + (bit & 3) * 0.41);
  }
  if (a.driver != null) {
    const cab = G(p, 0, 0.16, 1);
    B(cab, color, 0, 0.62, 0, 2.03, 1.15, 1.67);
    switch (a.kind) {
      case 0:
        B(cab, ink, 0, 1.62, -0.73, 0.57, 0.6, 3.87);
        B(cab, gold, 0, 1.64, 0, 1.31, 1.41, 1.33, 1);
        break;
      case 1:
        B(cab, mint, 0, 1.85, 0, 0.44, 1.57, 0.39);
        B(cab, mint, 0, 1.85, 0, 1.62, 0.46, 0.39);
        break;
      case 2:
        for (const s of sides) B(cab, orange, s * 0.68, 0.62, 1.45, 0.79, 2.11, 0.9, 3).rotation.x = 1.57;
        break;
      case 3:
        for (let i = 0; i < 4; i++)
          B(cab, gold, (i % 2 ? 1 : -1) * 0.49, 1.29 + Math.floor(i / 2) * 0.41, 0, 0.83, 0.41, 0.88);
        break;
      case 4:
        for (let i = -2; i <= 2; i++)
          B(cab, white, i * 0.81, 1, -0.86, 0.68, 1.86, 0.69, 3).rotation.x = -1.26;
        break;
    }
  }
}
function rails(view, q) {
  for (let j = 0; j < 80; j++) {
    const a = (j * tau) / 80,
      r = course(q, a);
    if (r.n === 3 && j % 5 !== 2) continue;
    r.h = r.y - ground(q, r.x, r.z, view.t);
    const p = view.add(
      'track' + j,
      r,
      (p) => {
        if (r.n === 3) {
          for (const s of sides) B(p, orange, 0, 0.29, 1.51 * s, 0.23, 0.63, 2.61);
          return;
        }
        for (const s of sides) B(p, s > 0 ? gold : ice, 0, 0, s * 0.73, 2.39, 0.19, 0.24);
        B(p, j % 2 ? pink : blue, 0, -0.13, 0, 0.61, 0.26, 2.24);
        if (j % 4 === 0) B(p, pink, 0, -(r.y + 0.8) * 0.5, 0, 0.34, r.y + 0.8, 0.34);
      },
      r.n,
    );
    p.rotation.set(0, a, Math.cos(a * 4) * 0.35, 'YXZ');
  }
  const a = q.world.train,
    r = course(q, a);
  if (r.n !== 3) {
    r.h = r.y - ground(q, r.x, r.z, view.t);
    const cab = view.add('coaster', r, (p) => {
      B(p, pink, 0, 0.58, 0, 3.18, 1.09, 1.94);
      B(p, ink, 0, 1.16, 0, 2.32, 0.14, 1.62);
      for (const s of sides) {
        B(p, gold, 0.63 * s, 1.36, 0, 0.32, 1.03, 1.38);
        B(p, ice, 1.52 * s, 0.97, 0, 0.16, 0.43, 1.31);
      }
    });
    cab.rotation.set(0, a, Math.cos(a * 4) * 0.35, 'YXZ');
  }
}
function metro(p) {
  const subway = G(p);
  hoop(p, ink, 0, 0.09, 0, 5.28);
  for (let n = 0; n < 5; n++) B(p, steel, 0, 0.14 + n * 0.3, 1 + n * 0.4, 2.91, 0.21, 0.55);
  B(subway, steel, 0, 0.82, 0, 1.48, 1.12, 1.25);
  B(subway, pink, 0, 1.4, 0, 1.67, 0.14, 1.41);
  for (const s of sides) {
    B(subway, ink, s * 0.5, 0.22, 0, 0.39, 0.53, 0.53, 1);
    B(subway, white, s * 0.43, 1.86, 0, 0.22, 0.91, 0.19);
    B(subway, grass, s * 0.43, 2.36, 0, 0.52, 0.56, 0.55, 1);
    B(subway, ink, s * 0.43, 2.38, 0.24, 0.22, 0.26, 0.16, 1);
  }
  return (a, q, t) => {
    subway.rotation.y = t;
    subway.position.y = Math.sin(t * 3) * 0.15;
  };
}
function elevation(view, q, t) {
  const w = q.world;
  if (w.shaft) {
    view.add(
      'flyingElevator',
      w.shaft,
      (p) => {
        B(p, steel, 0, 2, 0, 3.12, 4.12, 3);
        for (const s of sides) {
          B(p, ice, s * 0.71, 1.92, 1.51, 1.32, 3.61, 0.14);
          B(p, pink, s * 0.68, 4.36, 0, 0.36, 0.52, 0.45, 3);
        }
        B(p, gold, 0, 3.6, 1.68, 2.79, 0.36, 0.19);
        return (a, q, t) => {
          p.rotation.z = Math.max(0, t - a.at) * 3;
          p.rotation.y = a.to;
          p.position.y = t < a.at ? Math.max(0, (a.at - t) * 8) : 1;
        };
      },
      '',
      true,
    );
  }
  for (let i = 0; i < 16; i++) {
    const a = { x: i % 2 ? 18 : -18, z: (Math.floor(i / 2) - 3.5) * 4.46 };
    const p = view.add('lift' + i, a, (p) => {
      for (let j = 0; j < 3; j++) {
        B(p, steel, 0, j * 7, 0, 0.37, 0.61, 4.5);
        B(p, gold, 0, 2.53 + j * 7, 0, 0.15, 4.56, 0.29);
      }
    });
    p.position.y = -10 + (((150 - q.floorNo) * 1.28 + Math.max(0, 3 - ((q.falling || 0) - t)) * 2.15) % 7);
  }
}
export function sights(view, b, q, t) {
  const { world: w } = q,
    { add } = view;
  if (!w) return;
  homeGround(view, q, t);
  switch (q.map) {
    case 0:
      for (const a of w.locs)
        add('estate' + a.id, a, (p) => {
          const c = [mint, ice, gold][a.kind];
          hoop(p, c, 0, 0.18, 0, 12);
          for (let j = 0; j < 12; j++) {
            const h = (j * tau) / 12,
              r = G(p, 5.63 * Math.sin(h), 0, 5.63 * Math.cos(h));
            B(r, c, 0, 0.63, 0, 0.41, 1.36, 0.44);
            if (a.kind === 1) B(r, white, 0, 1.62, 0, 0.75, 1.4, 0.71, 3);
          }
        });
      break;
    case 1:
      for (const rib of w.locs)
        if (rib.ribs)
          add(
            'bridge' + rib.id,
            rib,
            (p) => {
              for (let i = -5; i <= 5; i++) {
                const pl = G(p, i * 1.62, 0, 0);
                B(pl, foam, 0, 0, 0, 2.5, 0.48, 3.44, 1);
                B(pl, '#d18a7c', 0, -0.23, 0, 1.63, 0.37, 3.02);
                if (i % 3 === 0 && rib.ribs < 3) B(pl, raisin, 0, 0.2, 0, 0.12, 0.1, 2.83).rotation.y = 0.53;
              }
            },
            rib.ribs,
          );
      for (const side of sides)
        add('kidney' + side, { x: side * 7, z: side * 21 }, (p) => {
          const heart = G(p, 0, 1.46, 0);
          for (const s of sides) B(heart, pink, 0.92 * s, 0.77, 0, 2.47, 4.2, 3.31, 1).rotation.z = -s * 0.44;
          for (let i = 0; i < 6; i++)
            B(p, raisin, 0, 0, i * 0.86, 0.47, 0.45, 1.46).rotation.y = Math.sin(i * 0.64);
          return (a, q, t) => heart.scale.setScalar(0.94 + 0.12 * Math.cos(t * 7));
        });
      break;
    case 2:
      if (w.cold)
        add('freezer', { x: 26, z: 13 }, (p) => {
          B(p, ink, 0, 0.55, 0, 5.1, 1.1, 4.78);
          B(p, ice, 0, 2.26, 0, 4.7, 2.89, 4.61);
          B(p, blue, 0, 3.7, 0, 4.75, 0.17, 4.67);
          eyes(p, 0, 2.7, 2.24, 2.63);
          for (const s of sides) B(p, white, s * 1.86, 1.73, 2.11, 0.86, 2.34, 0.86, 3);
          return (a, q, t) =>
            (p.rotation.z = Math.sin(22 * t) * 0.027 * clamp(3 - q.world.defrost + t, 0, 1));
        });
      break;
    case 3: {
      const a = add('planetoid', b, (p) => {
        const moon = G(p, 0, 0, 0);
        B(moon, raisin, 0, 0, 0, 9, 9, 9, 1);
        for (let n = 0; n < 8; n++) {
          const t = n * 2.62;
          B(moon, ice, 3.25 * Math.cos(t), 3.17 * Math.sin(t), 2.1, 1.45, 1.21, 1.32, 1);
        }
        eyes(moon, 0, 0.44, 4.22, 4.3);
        hoop(moon, gold, 0, 0, 0, 14).rotation.x = 1;
      });
      a.position.set(11, 7.4, -30 + w.rock * 3);
      a.rotation.y = 0.51 * Math.sin(t);
      if (w.crash > t) {
        const s = (w.crash - t) / 2.5;
        a.position.set(11 * s, 5 + 2.4 * s, -21 * s);
      }
      break;
    }
    case 4:
      elevation(view, q, t);
      break;
    case 5:
      for (let j = -7; j <= 7; j++) {
        const a = bogie(q, j);
        if (a.off) continue;
        add('wagon' + a.id, a, (p) => trainCar(p, a), [a.kind, a.driver].join());
      }
      break;
    case 6:
      for (const a of w.locs)
        if (a.tunnel) add('town' + a.id, a, metro);
        else
          add('tunnel' + a.id, a, (p) => {
            hoop(p, white, 0, 0.16, 0, 3.76);
            B(p, ink, 0, 0.66, 0, 0.26, 1.31, 0.28);
            B(p, pink, 0.51, 1.24, 0, 1.18, 0.67, 0.12);
          });
      break;
    case 7:
      for (const a of w.locs)
        if (!(a.looted > t)) {
          add('chest' + a.id, a, (p) => {
            B(p, ink, 0, 0.41, 0, 1.67, 0.83, 1.23);
            B(p, mint, 0, 0.87, 0, 1.69, 0.24, 1.29);
            B(p, gold, 0, 0.57, 0.64, 0.5, 0.48, 0.13);
            const airy = [];
            for (let i = 0; i < 4; i++)
              airy.push(B(p, ice, Math.sin(i * 3) * 0.51, 1, Math.cos(i * 2) * 0.44, 0.21, 0.26, 0.21, 1));
            return (a, q, t) => airy.forEach((el, i) => (el.position.y = 1 + ((t + i * 0.63) % 2.49)));
          });
        }
      for (const u of team(q))
        if (u.boat && !(u.under > t))
          add('skiff' + u.id, u, (p) => {
            B(p, ink, 0, 0.24, 0, 2.86, 0.51, 4.88);
            for (const s of sides) {
              B(p, orange, s * 1.37, 0.55, 0, 0.58, 0.73, 5.54, 1);
              B(p, white, s * 1.35, 0.58, 0.6, 0.63, 0.78, 0.65);
            }
            B(p, ink, 0, 0.94, -2.34, 0.75, 1.35, 0.86);
            B(p, blue, 0, 1.45, -2.35, 0.91, 0.56, 0.96);
            return (a, q, t) => {
              p.rotation.y = a.face;
              p.rotation.x = Math.sin(t * 3) * 0.075;
            };
          });
      break;
    case 8:
      rails(view, q);
      break;
    case 9:
      for (let j = 0; j < 4; j++) {
        const kind = q.zones[j],
          p = add(
            'field' + j,
            { x: j % 2 ? 12 : -12, z: j < 2 ? -12 : 12 },
            (p) => {
              for (const s of sides)
                for (const v of sides) {
                  const ray = G(p, s * 5, 3.9, v * 5);
                  B(ray, [white, mint, orange, gold, pink][kind], 0, 0.42, 0, 0.61, 1.18, 0.61, 3);
                  B(ray, ink, 0, -0.4, 0, 0.25, 1.32, 0.25);
                  ray.rotation.z = [Math.PI, Math.PI, -Math.PI / 2, 0, 0][kind];
                  if (kind === 3) ray.rotation.x = -Math.PI / 2;
                }
              if (kind === 4)
                for (const s of sides) {
                  B(p, ice, s * 9.31, 8.81, 0, 0.19, 0.18, 18.74);
                  B(p, ice, 0, 8.81, s * 9.31, 18.71, 0.18, 0.19);
                }
            },
            kind,
          );
        p.position.y = 0.31 * Math.cos(t * 3 + j);
      }
      break;
    case 10:
      if (q.fan)
        add('wind', q.pad, (p) => {
          for (let i = 0; i < 12; i++) {
            const a = G(p, 0, i * 0.69, 0);
            a.rotation.y = i * 0.61;
            B(a, ice, 0, 0, 1.2 + i * 0.57, 3 + i * 0.24, 0.08, 0.23);
          }
          return (a, q, t) => (p.rotation.y = t * 4);
        });
      break;
    case 11:
      if (!w.active)
        add('egg', q.pad, (p) => {
          const shell = G(p);
          B(shell, foam, 0, 0, 0, 5, 6.8, 5, 1);
          for (let i = 0; i < 9; i++) {
            const x = (i * tau) / 9;
            B(shell, orange, 2.25 * Math.sin(x), Math.sin(i * 4), 2.25 * Math.cos(x), 0.77, 0.61, 0.72, 1);
          }
          return (a, q, t) => {
            p.position.y = -2.1 + 3.2 * q.world.hatch;
            shell.rotation.z = 0.13 * Math.sin(t * 8) * q.world.hatch;
          };
        });
      break;
  }
}

export function homeGround(view, q, t) {
  for (const a of q.field || []) {
    if (a.k === 1 || a.k === 9) continue;
    view.add(
      'fieldtile' + a.id,
      a,
      (p) => {
        const c = tileColors[a.k],
          base = G(p, 0, 0.14, 0);
        const top = G(base);
        if (a.k !== 4 && a.k !== 8) {
          B(base, ink, 0, 0, 0, 3.69, 0.19, 3.62);
          B(base, c, 0, 0.13, 0, 3.52, 0.14, 3.48);
        }
        if (a.k === 2) {
          for (let j = 0; j < 3; j++) hoop(top, ink, 0, 0.21 + j * 0.31, 0, 1.81);
          B(top, orange, 0, 1.18, 0, 2.67, 0.27, 2.67);
          for (const s of sides) B(top, white, 0, 1.36, 0, 0.32, 0.08, 1.85).rotation.y = s * 0.79;
        } else if (a.k === 3) {
          for (let j = -1; j <= 1; j++) B(top, white, j * 0.82, 0.23, 0, 0.14, 0.08, 1.56).rotation.y = 0.41;
        } else if (a.k === 4) {
          for (let j = 0; j < 8; j++) {
            const arm = G(top);
            arm.rotation.y = (j * tau) / 8;
            B(arm, c, 0, 0.31, 1.31, 0.43, 0.37, 2.47, 1).rotation.y = 0.71;
          }
        } else if (a.k === 5 || a.k === 6) {
          base.rotation.y = a.k === 5 ? 1.57 : Math.PI;
          for (let i = -1; i <= 1; i++)
            for (const s of sides)
              B(top, ink, 0.42 * s, 0.24, i * 0.85, 0.24, 0.1, 1.22).rotation.y = -0.84 * s;
        } else if (a.k === 7) {
          B(top, ink, 0, 0.89, 0, 1.56, 1.5, 1.54, 1);
          B(top, c, 0, 1.21, 1, 0.88, 0.85, 1.84);
          B(top, ink, 0, 1.24, 1.87, 0.57, 0.56, 0.18);
          eyes(top, 0, 1.49, 0.56, 1.52);
        } else if (a.k === 8) {
          B(top, c, 0, 1.96, 0, 3.65, 3.76, 2.39, 2);
          for (let n = 0; n < 8; n++)
            B(
              top,
              gold,
              1.6 * Math.sin(n * 0.785),
              1.98 + 1.57 * Math.cos(n * 0.785),
              0,
              0.35,
              0.36,
              0.36,
              1,
            );
        }
        return (a, q, t) => {
          if (a.k === 2) top.scale.y = 0.83 + 0.29 * Math.sin(t * 6);
          if (a.k === 4 || a.k === 8) top.rotation.y = t * (a.k === 4 ? 2.59 : 0.88);
          if (a.k === 5 || a.k === 6) top.position.z = (((t * 2) % 1) - 0.5) * 0.53;
          if (a.k === 7) top.rotation.y = a.aim || 0;
        };
      },
      a.k,
    );
  }
}
