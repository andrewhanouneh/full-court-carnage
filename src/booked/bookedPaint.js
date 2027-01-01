import { ink, paper, brass, mint, pi, sides } from './bookedStudio.js';

// Sky, parquet pair, key, trim, chalk. Keep team colours and high-value white for live play.
const palettes = {
  gym: ['#6295dc', '#db9554', '#df9e5d', '#116480', '#ba3950', paper],
  lower: ['#283361', '#35747f', '#2d687a', '#26526a', '#ff954d', '#aff8e2'],
  hand: ['#cb89ac', '#4192b6', '#499bbe', '#156587', '#ffd167', paper],
  light: ['#492158', '#834561', '#8b4a5e', '#4c285b', '#feb636', '#ffe2ba'],
  buzzer: ['#23507a', '#287a81', '#328489', '#18586f', brass, '#ffefd4'],
  cloth: ['#da875a', '#bc4653', '#cf585c', '#922841', '#faaa57', paper],
  lens: ['#a47370', '#804958', '#8b505c', '#513248', '#ffa14a', '#ffe3b0'],
  crowd: ['#6ab4dc', '#508ba0', '#50859b', '#295279', '#f47d3f', paper],
  van: ['#735484', '#484e6a', '#4f5571', '#343956', '#f05455', '#ffda69'],
  wax: ['#491f4d', '#a16244', '#ae704b', '#663447', '#0b9baf', '#ffdf9b'],
  stilt: ['#51b9dc', '#1f88a0', '#268fa4', '#1b5487', '#ed515a', '#ffe39e'],
  fan: ['#e0a392', '#cb946e', '#d5a17b', '#9d4e4c', '#f75149', '#fff9da'],
  heart: ['#583871', '#594477', '#604c7e', '#382965', '#e1375d', '#fbc2df'],
  chalk: ['#6b8f91', '#226064', '#285c60', '#19444b', '#ee9160', '#fffae7'],
  ref: ['#6385b5', '#9297b2', '#a2a4bb', '#5e6185', '#492f63', '#fff6d5'],
  foul: ['#3c417b', '#405d78', '#44647f', '#284668', '#b5a5da', '#96f3d4'],
  ear: ['#d07887', '#a84f6a', '#b15a6c', '#683355', '#11a596', '#ffde99'],
};

export const palette = (theme) => palettes[theme] || palettes.gym;

// Flat emblems are cut from the same wood as the court. Local +Y faces the back row.
function crest(s, centre, theme, color, accent) {
  const { pivot, panel, spar, bezel, box, star } = s;
  const stamp = pivot(centre, 0, 0.034, 0);
  stamp.rotation.x = -pi / 2;
  stamp.scale.z = 0.024;
  const edge = (x, y, u, v, width = 0.16, tone = color, front = 0) =>
    spar(stamp, tone, x, y, u, v, front, width, 0.12);
  const stroke = (points, tone = color, width = 0.16) => {
    for (let i = 2; i < points.length; i += 2)
      edge(points[i - 2], points[i - 1], points[i], points[i + 1], width, tone, i * 0.014);
  };
  const dot = (x, y, size, tone = color) => panel(stamp, tone, x, y, 0.26, size, 0.16);
  switch (theme) {
    case 'gym':
      stroke([-1.24, 0.64, -0.62, -0.71, 0, 0.39, 0.62, -0.71, 1.24, 0.64], color, 0.34);
      for (const d of sides) edge(d * 0.92, 0.7, d * 1.52, 0.7, 0.21, accent);
      star(stamp, brass, 0, 1.02, 0.1, 0.39);
      break;
    case 'lower':
      for (const d of sides) {
        edge(-0.72 * d, -0.89, 0.8 * d, 0.98, 0.19);
        edge(0.3 * d, 1.15, 1.25 * d, 0.46, 0.33, accent);
      }
      dot(0, -0.34, 0.59);
      break;
    case 'hand':
      for (const d of sides) {
        const link = pivot(stamp, 0.53 * d, 0.25 * d, d * 0.16);
        link.scale.y = 0.76;
        bezel(link, d === 1 ? color : accent, 0, 0, 0, 0.86, 0.18);
      }
      break;
    case 'light':
      star(stamp, color, 0, 0, 0, 1.46);
      panel(stamp, accent, 0, 0, 0.29, 0.93, 0.09);
      break;
    case 'buzzer':
      bezel(stamp, color, 0, -0.13, 0, 1.03, 0.1);
      stroke([0, 0.56, 0, -0.13, 0.7, -0.34], accent, 0.17);
      box(stamp, color, 0, 1.21, 0, 0.62, 0.24, 0.2);
      break;
    case 'cloth':
      for (const d of sides) edge(0.66 * d, -1, -0.73 * d, 0.74);
      dot(-0.78, 0.85, 0.65, accent);
      for (let i = -1; i <= 1; i++) edge(0.6 + 0.18 * i, 0.51 - 0.16 * i, 1.06 + 0.17 * i, 1.08 - 0.15 * i, 0.12);
      break;
    case 'lens':
      for (let i = 0; i < 6; i++) {
        const blade = pivot(stamp);
        blade.rotation.z = (i * pi) / 3;
        spar(blade, i % 2 ? color : accent, -0.28, 0.62, 0.99, 0.87, i * 0.04, 0.48, 0.12);
      }
      break;
    case 'crowd':
      stroke([-1.15, -0.6, -0.85, 0.83, 0.85, 0.83, 1.15, -0.6, -1.15, -0.6]);
      for (const d of sides) {
        edge(0.44 * d, -0.64, 0.82 * d, -1.12, 0.2, accent);
        dot(0.54 * d, -0.21, 0.24);
      }
      edge(-0.66, 0.34, 0.66, 0.34, 0.22);
      break;
    case 'van':
      stroke([-0.94, 0.36, -0.56, -1.03, 0.56, -1.03, 0.94, 0.36], color, 0.23);
      for (let i = -1; i <= 1; i++) {
        dot(0.63 * i, i ? 0.47 : 0.74, 0.83, i ? accent : color);
        edge(0.37 * i, 0.06, 0.24 * i, -0.75, 0.18, accent);
      }
      break;
    case 'wax':
      for (const d of sides) {
        edge(-0.75 * d, 0.55, -0.39 * d, 0.55, 0.14);
        stroke([d * 1.19, 0.8, d * 0.93, -0.65, 0, -1.13]);
        edge(d * 0.53, -0.17, 0, -0.46, 0.19, accent);
      }
      break;
    case 'stilt':
      for (let i = -1; i <= 1; i++) {
        dot(0.93 * i, i ? 0.33 : 0.87, 0.72, i ? color : accent);
        edge(0.9 * i, -0.18, 0.49 * i, -0.82, 0.19, color);
      }
      break;
    case 'fan':
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.34;
        edge(0, -0.95, 1.72 * Math.sin(a), 1.9 * Math.cos(a) - 0.95, 0.3, i % 2 ? accent : color, i * 0.05);
      }
      dot(0, -0.91, 0.4, brass);
      break;
    case 'heart':
      for (const d of sides) {
        stroke([0, -1.15, d * 1.18, 0, d * 1.04, 0.81, d * 0.46, 1.05, 0, 0.56], color, 0.23);
      }
      stroke([-0.86, 0, -0.29, 0, 0, 0.37, 0.25, -0.34, 0.44, 0, 0.82, 0], accent, 0.12);
      break;
    case 'chalk':
      bezel(stamp, color, -0.67, -0.54, 0.09, 0.47, 0.13);
      for (const d of sides) edge(0.69 + 0.43 * d, 0.16, 0.69 - 0.43 * d, 1.08, 0.22, accent);
      break;
    case 'ref':
      bezel(stamp, color, 0.37, -0.22, 0, 0.7, 0.21);
      stroke([-0.11, -0.66, -1.24, 0.41, -0.61, 1, 0.48, 0.59], color, 0.24);
      dot(0.36, -0.22, 0.39, accent);
      break;
    case 'foul':
      dot(0, 0.24, 1.81, color);
      for (const d of sides) {
        panel(stamp, ink, d * 0.37, 0.28, 0.49, 0.49, 0.12);
        edge(0.34 * d, -0.63, 0.34 * d, -1.01, 0.22);
      }
      edge(0, -0.63, 0, -1.08, 0.2);
      break;
    case 'ear':
      stroke([-1, -0.62, -1.25, 0.72, -0.58, 0.17, 0, 1, 0.58, 0.17, 1.25, 0.72, 1, -0.62, -1, -0.62], color, 0.19);
      dot(0, -0.14, 0.45, accent);
      break;
  }
}

// Goals can slide all the way to a sideline. Clip the moving 6.75m arc there
// instead of carrying the three-point line onto the place settings or tracks.
function arc(s, end, paint, theme, w, d, lane) {
  const { stripe, pivot, box, cue } = s;
  const sliding = theme === 'cloth' || theme === 'crowd';
  const sweep = theme === 'crowd';
  const r = 6.75,
    back = sweep ? pi / 2 : Math.asin(1.49 / r),
    count = sweep ? 56 : 32;
  const segments = [];
  let x = r * Math.cos(-back),
    z = -r * Math.sin(back);
  for (let i = 0; i < count; i++) {
    const a = ((pi + 2 * back) * (i + 1)) / count - back;
    const nx = r * Math.cos(a),
      nz = r * Math.sin(a);
    const y = 0.045 + 0.002 * (i % 2) + (d === 1 ? 0.001 : 0);
    if (sliding) {
      const dx = nx - x,
        dz = nz - z;
      const line = pivot(end, 0, y, 0);
      line.rotation.y = -Math.atan2(dz, dx);
      box(line, paint, 0, 0, 0, 1, 0.006, 0.105);
      segments.push({ line, x, z, dx, dz, length: Math.hypot(dx, dz) });
    } else stripe(end, paint, x, z, nx, nz, y, 0.105);
    x = nx;
    z = nz;
  }
  if (!sliding) return;
  let last, lastZ;
  cue.push((t, q) => {
    const rim = q.rims?.[d === 1 ? 1 : 0];
    const shift = rim?.x ?? 0;
    const along = rim?.z ?? d * (q.l - 1.65);
    if (shift === last && along === lastZ) return;
    last = shift;
    lastZ = along;
    end.position.z = along;
    end.position.x = shift;
    // A Zombie sweep can cross centre. Preserve the entire scoring circle
    // but stow the lane when it would cover the centre art or the opposite key.
    if (sweep) lane.visible = d * along >= 7.2;
    // The near end has been turned by half a turn.
    const left = -w + 0.16 + d * shift,
      right = w - 0.16 + d * shift;
    const backLine = -q.l + 0.16 + d * along,
      frontLine = q.l - 0.16 + d * along;
    for (const { line, x, z, dx, dz, length } of segments) {
      let lo = 0,
        hi = 1;
      if (Math.abs(dx) < 1e-8) {
        if (x < left || x > right) hi = 0;
      } else {
        const a = (left - x) / dx,
          b = (right - x) / dx;
        lo = Math.max(0, Math.min(a, b));
        hi = Math.min(1, Math.max(a, b));
      }
      if (sweep) {
        if (Math.abs(dz) < 1e-8) {
          if (z < backLine || z > frontLine) hi = 0;
        } else {
          const a = (backLine - z) / dz,
            b = (frontLine - z) / dz;
          lo = Math.max(lo, Math.min(a, b));
          hi = Math.min(hi, Math.max(a, b));
        }
      }
      line.visible = hi > lo;
      if (!line.visible) {
        line.position.x = 0;
        line.position.z = 0;
        line.scale.x = 0.00001;
        continue;
      }
      line.position.x = x + (dx * (lo + hi)) / 2;
      line.position.z = z + (dz * (lo + hi)) / 2;
      line.scale.x = length * (hi - lo) + 0.012;
    }
  });
}

// For the two short bellows ends we retain the correct arc and let it cross centre.
function key(s, group, paint, fill, theme, w, d) {
  const { box, stripe, ring, pivot } = s;
  const end = theme === 'crowd' ? pivot(group) : group;
  box(end, fill, 0, 0.013, 1.04, 4.48, 0.006, 5.06);
  const loop = pivot(end, 0, 0.029, 3.57);
  loop.scale.y = 0.12;
  ring(loop, paint, 0, 0, 0, 1.54, 0.055);
  stripe(end, paint, -2.24, 3.57, 2.24, 3.57, 0.029);
  for (const d of sides) {
    stripe(end, paint, d * 2.24, -1.49, d * 2.24, 3.58, 0.024);
    if (theme !== 'lens') {
      for (const dz of [-0.21, 0.74, 1.67, 2.67]) stripe(end, paint, d * 2.25, dz, d * 2.46, dz, 0.026, 0.09);
    }
  }
  arc(s, group, paint, theme, w, d, end);
}

function surface(s, deck, theme, w, l, a, b) {
  const { box, stripe } = s;
  box(deck, ink, 0, -0.44, 0, 2 * w + 0.7, 0.62, 2 * l + 0.7);
  if (theme === 'cloth' || theme === 'lower' || theme === 'ref' || theme === 'ear') {
    const nx = theme === 'lower' ? 12 : 8,
      nz = nx + 4,
      dx = (2 * w) / nx,
      dz = (2 * l) / nz;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        let color = (i + j) % 2 ? a : b;
        if (theme === 'cloth') color = i % 2 && j % 2 ? '#da6d65' : i % 2 || j % 2 ? b : a;
        const x = -w + dx * (i + 0.5),
          z = -l + dz * (j + 0.5);
        box(deck, color, x, -0.069, z, dx - 0.012, 0.138, dz - 0.012);
        if (theme === 'ear' && (i + j) % 3 === 0) {
          for (const offset of [-0.62, 0, 0.62]) {
            stripe(
              deck,
              '#e79a75',
              x + offset - 0.18,
              z + dz / 2 - 0.15,
              x + offset + 0.18,
              z + dz / 2 - 0.15,
              0.004,
              0.045,
            );
          }
        }
      }
  } else if (theme === 'lens' || theme === 'chalk' || theme === 'van') {
    box(deck, a, 0, -0.065, 0, 2 * w, 0.13, 2 * l);
    for (let j = -4; j <= 4; j++) {
      const z = (j * 2 * l) / 9;
      box(deck, b, 0, 0.003, z, 2 * w, 0.005, l / 9);
    }
  } else {
    // Offset seams keep boards legible at a distance without a moire of hairline gaps.
    for (let i = 0; i < 24; i++) {
      const x = -w + ((i + 0.5) * w) / 12;
      const step = ((i * 7) % 13) - 6;
      const split = step * 0.79;
      for (const d of sides) {
        const z = 0.5 * (d * l + split);
        const len = Math.abs(d * l - split);
        box(deck, i % 2 === (d === 1 ? 0 : 1) ? a : b, x, -0.065, z, w / 12 - 0.009, 0.13, len - 0.011);
      }
    }
  }
}

export function court(s, theme, w, l) {
  const { root, box, drum, ring, pivot, stripe, cue } = s;
  const [, a, b, fill, trim, paint] = palette(theme);
  const bellows = theme === 'lens',
    deck = pivot(root);
  surface(s, deck, theme, w, l, a, b);
  // Keep lines and team boxes above the floor, beneath game contact shadows at 65 mm.
  const ends = [],
    centre = pivot(root),
    rails = bellows ? pivot(root) : deck;
  stripe(root, paint, -w + 0.16, 0, w - 0.16, 0, 0.012, 0.12);
  for (const d of sides) {
    const end = pivot(root, 0, 0, d * (l - 1.65));
    end.rotation.y = d === 1 ? pi : 0;
    // The extending deck can more than double in length. Carry its baselines
    // with the two ends so that the stroke width and corner offsets never grow.
    const cap = bellows ? end : deck;
    const z = bellows ? -1.49 : d * (l - 0.16);
    box(deck, trim, d * (w + 0.14), -0.107, 0, 0.39, 0.25, 2 * l + 0.62);
    box(cap, trim, 0, -0.109, bellows ? -1.79 : d * (l + 0.14), 2 * w, 0.25, 0.39);
    stripe(cap, paint, -w + 0.16, z, w - 0.16, z, 0.019, 0.12);
    stripe(rails, paint, d * (w - 0.16), -l + 0.16, d * (w - 0.16), l - 0.16, 0.018, 0.12);
    key(s, end, paint, fill, theme, w, d);
    ends.push(end);
    if (!bellows) {
      for (let z = -l + 0.9; z < l; z += 1.6)
        stripe(deck, trim, d * (w - 0.66), z - 0.29, d * (w - 0.66), z + 0.29, 0.012, 0.21);
      for (let x = -w + 0.82; x < w; x += 0.72)
        stripe(deck, trim, x - 0.19, d * (l - 0.45), x + 0.19, d * (l - 0.45), 0.018, 0.085);
    }
  }
  if (bellows)
    cue.push((t, q) => {
      deck.scale.z = q.l / l;
      rails.scale.z = (q.l - 0.16) / (l - 0.16);
      // Shrink the aperture inside both free-throw circles on the shortest fold.
      centre.scale.x = centre.scale.z = Math.max(0.3, Math.min(1, (q.l - 6.81) / 2.1));
      ends[0].position.z = 1.65 - q.l;
      ends[1].position.z = q.l - 1.65;
    });
  drum(centre, fill, 0, 0.014, 0, 4.1, 0.008, 4.1);
  const band = pivot(centre, 0, 0.023, 0);
  band.scale.y = 0.1;
  ring(band, paint, 0, 0, 0, 2, 0.07);
  ring(band, trim, 0, 0, 0, 1.78, 0.045);
  crest(s, centre, theme, paint, theme === 'lens' || theme === 'fan' ? paper : theme === 'foul' ? mint : brass);
}
