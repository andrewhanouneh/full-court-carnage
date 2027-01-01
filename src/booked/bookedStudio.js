import { supporter } from './supporters.js';

/** Shared scenic primitives. All dimensions in metres, drawn once into the venue's instance pool. */
export const ink = '#252043',
  paper = '#fff3d5',
  brass = '#f8b843',
  red = '#dc3654';
export const skyglass = '#99e7ec',
  mint = '#76e8bc',
  cobalt = '#243c7e';
export const sides = [-1, 1],
  pi = Math.PI,
  tau = 2 * pi;

export function studio(k, parent, es) {
  const pivot = (...a) => k.group(...a);
  const root = pivot(parent);
  const box = (...a) => k.box(...a);
  const oval = (...a) => k.oval(...a);
  const drum = (...a) => k.tube(...a);
  const ring = (...a) => k.ring(...a);
  const cue = [];
  // Rear elevation details lie in the XY plane. Face thickness goes towards the court.
  function panel(p, color, x, y, z, diameter, depth = 0.12) {
    const part = drum(p, color, x, y, z, diameter, depth, diameter);
    part.rotation.x = pi / 2;
    return part;
  }
  function bezel(p, color, x, y, z, radius, tube = 0.08) {
    const part = ring(p, color, x, y, z, radius, tube);
    part.rotation.x = pi / 2;
    return part;
  }
  function spar(p, color, x0, y0, x1, y1, z, thick, depth = thick) {
    const dx = x1 - x0,
      dy = y1 - y0;
    const beam = box(p, color, x0 + dx / 2, y0 + dy / 2, z, Math.hypot(dx, dy), thick, depth);
    beam.rotation.z = Math.atan2(dy, dx);
    return beam;
  }
  function stripe(p, color, x0, z0, x1, z1, y, width = 0.1) {
    const dx = x1 - x0,
      dz = z1 - z0;
    const line = box(p, color, x0 + dx / 2, y, z0 + dz / 2, Math.hypot(dx, dz) + 0.012, 0.006, width);
    line.rotation.y = -Math.atan2(dz, dx);
    return line;
  }
  function marquee(p, en, spanish, fg, bg, x, y, z, width, height) {
    box(p, ink, x, y - 0.09, z - 0.17, width + 0.5, height + 0.52, 0.28);
    box(p, fg, x, y, z, width + 0.24, height + 0.24, 0.12);
    k.sign(p, es ? spanish : en, fg, bg, x, y, z + 0.09, width, height);
    for (const d of sides) {
      panel(p, ink, x + d * (width / 2 + 0.07), y, z + 0.07, 0.12, 0.035);
    }
  }
  // Decorators are called at build time. The only per-frame work is registered poses.
  function bulbs(p, color, x, y, z, width, count, size = 0.18) {
    for (let i = 0; i < count; i++) {
      oval(p, color, x + width * (i / (count - 1) - 0.5), y, z, size, size, size);
    }
  }
  function star(p, color, x, y, z, r) {
    // A thick ten-point outline around a filled hub, all in the same plane.
    panel(p, color, x, y, z - 0.01, 1.04 * r, 0.14 * r);
    let lastX = x,
      lastY = y + r;
    for (let i = 1; i <= 10; i++) {
      const a = (i * pi) / 5,
        length = i % 2 ? r * 0.48 : r;
      const px = x + Math.sin(a) * length,
        py = y + Math.cos(a) * length;
      spar(p, color, lastX, lastY, px, py, z, r * 0.17, r * (0.18 + 0.02 * (i % 2)));
      lastX = px;
      lastY = py;
    }
  }
  function arch(p, edge, x, y, z, radius, height, width, depth, steps = 14) {
    for (const d of sides) {
      box(p, edge, x + d * radius, y + height / 2, z, width, height, depth);
    }
    for (let i = 0; i < steps; i++) {
      const angle = (pi * (i + 0.5)) / steps;
      const bar = box(
        p,
        edge,
        x + radius * Math.cos(angle),
        y + height + radius * Math.sin(angle),
        z,
        width,
        (radius * 2 + width) * Math.tan(pi / (2 * steps)),
        depth,
      );
      bar.rotation.z = angle;
    }
  }
  function curtains(p, x, y, z, width, height, shade, lit) {
    box(p, shade, x, y + height / 2, z, width + 0.22, height, 0.44);
    const n = Math.ceil(width / 0.56),
      step = width / n;
    for (let i = 0; i < n; i++) {
      drum(
        p,
        i % 3 === 0 ? shade : lit,
        x - width / 2 + (i + 0.5) * step,
        y + height / 2,
        z + 0.25,
        step * 1.25,
        height,
        0.49,
      );
    }
    box(p, brass, x, y + height * 0.36, z + 0.37, width + 0.28, 0.32, 0.44);
    oval(p, paper, x, y + height * 0.36, z + 0.69, 0.52, 0.5, 0.34);
  }
  // A friendly anonymous peanut gallery, with waves staggered by section rather than by person.
  function gallery(p, x, y, z, count, rows, spread, phase, colors, wave = true) {
    const fans = pivot(p, x, y, z);
    for (let row = 0; row < rows; row++) {
      const height = row * 0.83,
        offset = -row * 0.94;
      box(fans, ink, 0, height + 0.1, offset, count * spread + 0.2, 0.65, 1.12);
      box(fans, colors[0], 0, height + 0.09, offset + 0.55, count * spread + 0.25, 0.14, 0.12);
      const crowd = pivot(fans, 0, height + 0.32, offset);
      for (let i = 0; i < count; i++) {
        const fx = (i - (count - 1) / 2) * spread;
        const iy = ((i * 3 + row * 5) % 7) * 0.034;
        const color = colors[(i * 7 + row * 3) % colors.length];
        const head = ['#a5573e', '#f7ae78', '#ffdbc0', '#713740'][(i + row) % 4];
        if (!row && i % 2 === 0) {
          const fan = supporter(k, crowd, color, head, i / 2 + Math.round(Math.abs(phase) * 15));
          fan.root.position.set(fx, 0, 0.12);
          fan.root.scale.setScalar(Math.min(spread * 1.28, 1.02));
          cue.push((t, q) => {
            const play = q.highlights?.at(-1);
            const age = play ? q.t - play.t - i * 0.024 : 10;
            const reaction = t && age >= 0 ? Math.max(0, 1 - age * 0.54) : 0;
            const home = i % 4 ? 1 : 0;
            fan.pose(t, { cheer: play?.team === home ? reaction : 0, upset: play?.team !== home ? reaction : 0 });
          });
          continue;
        }
        oval(crowd, color, fx, 0.32, 0, 0.88 * spread, 0.72 + iy, 0.6);
        oval(crowd, head, fx, 0.8 + iy, 0.06, 0.57, 0.59, 0.54);
        for (const dx of [-0.105, 0.105]) box(crowd, ink, fx + dx, 0.821 + iy, 0.311, 0.052, 0.083, 0.038);
        box(crowd, '#fff4de', fx, 0.704 + iy, 0.313, 0.133, (i + row) % 3 ? 0.037 : 0.086, 0.03);
        oval(crowd, (i + row) % 2 ? ink : color, fx, 1.02 + iy, 0.04, 0.63, 0.27, 0.64);
        if (i % 4 === row % 4) {
          spar(crowd, color, fx + 0.19, 0.48, fx + 0.39, 1.04, 0.15, 0.15);
          oval(crowd, head, fx + 0.4, 1.1, 0.15, 0.25, 0.28, 0.22);
        }
      }
      if (wave && row === 0) {
        cue.push((t) => {
          crowd.position.y = 0.32 + 0.19 * Math.max(0, Math.sin(3.1 * t + phase));
        });
      }
    }
    return fans;
  }
  function pier(p, x, y, z, h, color) {
    box(p, ink, x, y + h / 2, z, 1.36, h, 1.35);
    box(p, color, x, y + h / 2, z + 0.07, 1.1, h, 1.38);
    for (const dy of [0.26, h - 0.26]) {
      box(p, ink, x, y + dy, z, 1.66, 0.56, 1.72);
      box(p, brass, x, y + dy + 0.12, z, 1.79, 0.15, 1.85);
    }
  }
  return {
    root,
    es,
    box,
    oval,
    drum,
    ring,
    pivot,
    panel,
    bezel,
    spar,
    stripe,
    marquee,
    bulbs,
    star,
    arch,
    curtains,
    gallery,
    pier,
    cue,
  };
}
