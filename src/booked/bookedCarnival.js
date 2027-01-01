import { ink, paper, red, skyglass, cobalt, mint, brass, tau, sides, pi } from './bookedStudio.js';

function setting(s, p) {
  const { drum, ring, box, oval } = s;
  drum(p, '#8a2637', 0, -0.11, 0, 4.14, 0.2, 4.14);
  drum(p, '#fff9d7', 0, 0.05, 0, 3.91, 0.22, 3.91);
  ring(p, brass, 0, 0.16, 0, 1.81, 0.065);
  drum(p, '#f3dfb2', 0, 0.17, 0, 2.97, 0.045, 2.97);
  // Silver fork and spoon, cobalt folded linen on the plate.
  box(p, '#bcd0df', -2.34, 0.04, 0.46, 0.17, 0.12, 2.18);
  box(p, '#cde1e7', -2.34, 0.04, -0.58, 0.59, 0.13, 0.33);
  for (let i = -1; i <= 1; i++) box(p, '#dcebff', -2.34 + i * 0.24, 0.04, -1.02, 0.11, 0.13, 0.79);
  box(p, '#c8dcd8', 2.33, 0.04, 0.46, 0.17, 0.12, 2.18);
  oval(p, '#d7f0ef', 2.33, 0.04, -0.88, 0.78, 0.28, 1.32);
  box(p, '#426288', 0, 0.25, 0, 1.56, 0.13, 1.76).rotation.y = pi / 4;
  box(p, cobalt, 0, 0.32, 0.05, 0.52, 0.09, 2.04).rotation.y = pi / 4;
  box(p, brass, 0, 0.38, 0.05, 0.56, 0.05, 0.37).rotation.y = pi / 4;
}

function shaker(s, p, pepper) {
  const { drum, oval, ring, panel } = s;
  const c = pepper ? ink : paper;
  drum(p, '#d0abb5', 0, 0.24, 0, 2.66, 0.48, 2.66);
  drum(p, c, 0, 1.74, 0, 2.47, 2.93, 2.47);
  oval(p, c, 0, 3.12, 0, 2.48, 1.92, 2.48);
  drum(p, '#8b8f9e', 0, 3.83, 0, 1.77, 0.64, 1.77);
  ring(p, brass, 0, 3.7, 0, 0.9, 0.12);
  oval(p, '#bfdce1', 0, 4.14, 0, 1.83, 0.76, 1.83);
  for (let i = -1; i <= 1; i++) {
    panel(p, ink, i * 0.39, 4.22, i ? 0.79 : 0.91, 0.18, 0.16);
    drum(p, ink, i * 0.33, 4.48, 0, 0.19, 0.075, 0.19);
  }
  for (const d of sides) {
    panel(p, pepper ? paper : ink, d * 0.44, 2.31, 1.19, 0.4);
    panel(p, pepper ? ink : paper, d * 0.44 - 0.05, 2.38, 1.28, 0.17, 0.05);
  }
}

export function cloth(s, w, l) {
  const { root, pivot, box, drum, oval, ring, marquee, bulbs, curtains, cue } = s;
  box(root, '#752237', 0, -0.65, 0, 2 * w + 14, 0.98, 2 * l + 2.8);
  box(root, '#63263f', 0, -0.84, -l - 3, 2 * w + 14, 0.96, 5.44);
  for (const d of sides) {
    const side = pivot(root, d * (w + 3.62), 0, 0);
    // Three damask pleats continue over the edge of the dinner table.
    for (let x = -1; x <= 1; x++) {
      for (let i = 0; i < 12; i++) {
        box(side, (x + i) % 2 ? '#b44552' : '#d35c60', 2.13 * x, -0.1, (i - 5.5) * 2.38, 2.12, 0.13, 2.375);
      }
    }
    for (let n = -2; n <= 2; n++) {
      const plate = pivot(side, 0, 0, n * 5.4);
      plate.rotation.y = (d * pi) / 2;
      setting(s, plate);
    }
    for (let n = -13; n <= 13; n++) {
      drum(root, paper, d * (w + 6.94), -0.5, n * 1.05, 0.7, 0.86, 1.05);
      oval(root, paper, n * 1.19, -0.49, d * (l + 1.32), 1.26, 0.83, 0.66);
    }
    // A fresh fold of linen at each possible basket position. The live solid
    // and stitched targets are drawn separately by the game's rim actors.
    for (let i = -2; i <= 2; i++) {
      const x = i * 3.34,
        z = d * (l + 0.72);
      box(root, '#d25058', x, -0.11, z, 3.29, 0.14, 0.74);
      box(root, '#ffe1ad', x, -0.01, z, 2.47, 0.11, 0.64);
      box(root, brass, x, 0.05, z, 0.59, 0.11, 0.71);
    }
  }
  const rear = pivot(root, 0, 0, -l - 4.69);
  box(rear, '#66213d', 0, 3.44, -1.48, 42, 9.74, 1.05);
  for (const d of sides) {
    curtains(rear, d * 10.77, 0, 0, 8.61, 9.6, '#7d1641', '#a62042');
    for (let i = -1; i <= 1; i++) {
      const candle = pivot(rear, d * (9.69 + i * 1.27), 0, 2.62);
      const h = i ? 2.6 : 3.94;
      drum(candle, brass, 0, h / 2, 0, 0.36, h, 0.36);
      drum(candle, brass, 0, h, 0, 1.03, 0.32, 1.03);
      drum(candle, paper, 0, h + 1, 0, 0.64, 1.83, 0.64);
      const flame = oval(candle, '#ffac34', 0, h + 2.36, 0, 0.68, 1.24, 0.68);
      oval(candle, paper, 0, h + 2.13, 0.22, 0.34, 0.63, 0.37);
      cue.push((t) => {
        flame.rotation.z = 0.12 * Math.sin(t * 4.21 + i + d);
      });
    }
    const pot = pivot(rear, d * 5.55, 0, 0.65);
    shaker(s, pot, d === 1);
    cue.push((t) => {
      pot.rotation.z = d * 0.18 * (0.5 + 0.5 * Math.sin(t * 1.63 + d));
    });
  }
  // A domed cloche opening over the banquet sign.
  drum(rear, paper, 0, 0.4, 0, 9.15, 0.76, 4.36);
  drum(rear, brass, 0, 0.75, 0, 9.41, 0.23, 4.57);
  const lid = pivot(rear, 0, 1.03, 0);
  drum(lid, '#b4c6d2', 0, 0.83, 0, 8.59, 1.71, 3.94);
  oval(lid, '#c4dce3', 0, 1.55, 0, 8.62, 4.51, 3.95);
  drum(lid, brass, 0, -0.02, 0, 9.06, 0.28, 4.24);
  oval(lid, '#f4fff7', -1.94, 2.79, 1.17, 1.54, 0.44, 0.36).rotation.z = 0.31;
  ring(lid, brass, 0, 4.27, 0, 0.62, 0.23).rotation.x = pi / 2;
  cue.push((t) => {
    lid.position.y = 1.21 + 0.19 * Math.sin(t * 1.46);
  });
  marquee(rear, 'TABLE FOR TEN', 'MESA PARA DIEZ', paper, red, 0, 6.98, 0.51, 11.5, 1.42);
  bulbs(rear, '#ffe38d', 0, 8.14, 0.52, 11.7, 13, 0.23);
}

function film(s, p, frames) {
  const { box } = s;
  box(p, ink, 0, 0, 0, 2.75 * frames, 2.72, 0.29);
  for (let i = 0; i < frames; i++) {
    const x = 2.75 * (i - (frames - 1) / 2);
    box(p, i % 2 ? '#f7c278' : '#ffdc9a', x, 0, 0.16, 2.44, 1.92, 0.045);
    for (const d of sides) {
      for (let j = -1; j <= 1; j++) box(p, '#d69e68', x + j * 0.78, d * 1.18, 0.155, 0.54, 0.18, 0.08);
    }
    box(p, '#5c3a4a', x, -0.23, 0.224, 1.83, 0.18, 0.06);
    const head = s.panel(p, '#5c3a4a', x, 0.19, 0.229, 0.71, 0.14);
    head.position.x += i % 2 ? -0.33 : 0.33;
    box(p, '#9c543e', x, -0.6, 0.247, 0.87, 0.67, 0.08).rotation.z = i % 2 ? -0.32 : 0.32;
  }
}

// Three paired fold peaks run down each edge of the deck. A fixed material
// length makes each ridge bow outward as its adjacent hinge points converge.
function pleats(s, w) {
  const { root, pivot, box, cue } = s;
  const panels = [];
  for (const side of sides) {
    for (let i = 0; i < 6; i++) {
      const cloth = pivot(root, side * w, 0, 0);
      box(cloth, i % 2 ? '#9f4f43' : '#632c42', 0, -0.43, 0, 0.4, 1.49, 6.12);
      box(cloth, ink, 0, 0.26, 0, 0.44, 0.12, 6.12);
      box(cloth, '#efb76b', 0, 0.34, 0, 0.23, 0.058, 6.12);
      const guide = box(root, brass, side * w, -0.37, 0, 0.67, 1.53, 0.62);
      panels.push({ side, i, cloth, guide });
    }
    box(root, ink, side * (w + 0.44), -0.92, 0, 1.1, 1.25, 35.62);
    box(root, brass, side * (w + 0.68), -0.23, 0, 0.17, 0.17, 35.48);
    box(root, '#352438', side * (w + 3.42), -1.34, 0, 6.34, 0.73, 35.72);
    const cap = box(root, brass, side * (w + 0.46), -0.37, 0, 0.67, 1.53, 0.62);
    cue.push((t, q) => {
      cap.position.z = q.l;
    });
  }
  cue.push((t, q) => {
    const dz = q.l / 3,
      fold = Math.sqrt(Math.max(0, 6.1 * 6.1 - dz * dz));
    const angle = Math.atan2(fold, dz);
    for (const { side, i, cloth, guide } of panels) {
      cloth.position.x = side * (w + 0.46 + fold * 0.5);
      cloth.position.z = dz * (i - 2.5);
      cloth.rotation.y = (i % 2 ? -1 : 1) * side * angle;
      guide.position.x = side * (w + 0.46 + (i % 2 ? fold : 0));
      guide.position.z = dz * (i - 3);
    }
  });
}

export function lens(s, w) {
  const { root, pivot, box, drum, panel, bezel, marquee, cue } = s;
  pleats(s, w);
  box(root, '#342132', 0, -1.56, 0, 2 * w + 2.1, 1.12, 38.72);
  // The compressed deck exposes the camera bed, guide rails and rack teeth.
  for (const d of sides) {
    box(root, '#725055', d * 6.49, -0.9, 0, 1.73, 0.23, 38.22);
    for (const dx of sides) box(root, brass, d * 6.49 + dx * 0.73, -0.76, 0, 0.17, 0.11, 38.16);
    for (let j = -15; j <= 15; j++) {
      if (Math.abs(j) < 6) continue;
      box(root, '#a8755c', d * 6.49, -0.76, j * 1.21, 1.18, 0.08, 0.42);
    }
  }
  const rear = pivot(root, 0, 0, -20.14);
  box(rear, ink, 0, 3.41, -0.85, 22.64, 9.28, 2.39);
  box(rear, '#683142', 0, 3.62, 0.41, 22.14, 7.96, 0.47);
  box(rear, brass, 0, 7.75, -0.6, 22.92, 0.65, 2.82);
  box(rear, ink, 0, 8.61, -0.6, 6.76, 1.64, 2.12);
  box(rear, brass, 0, 8.82, 0.48, 5.6, 0.94, 0.28);
  for (const d of sides) {
    for (let i = 0; i < 5; i++) {
      box(rear, '#975046', d * (6.88 + i * 0.86), 3.53, 0.69, 0.48, 7.08, 0.22);
    }
    const edge = pivot(rear, d * 14.96, 4.34, 0);
    edge.rotation.z = d * 1.21;
    film(s, edge, 4);
    const foot = pivot(root, d * 15.8, 1.26, -6.68);
    foot.rotation.y = -d * 1.27;
    film(s, foot, 4);
  }
  drum(rear, brass, 8.21, 8.32, -0.66, 2.28, 0.79, 2.28);
  panel(rear, ink, 0, 3.99, 1.04, 10.36, 1.08);
  bezel(rear, brass, 0, 3.99, 1.63, 4.83, 0.29);
  panel(rear, '#514263', 0, 3.99, 1.68, 8.33, 0.32);
  const eye = pivot(rear, 0, 3.99, 1.97);
  for (let i = 0; i < 10; i++) {
    const blade = pivot(eye);
    blade.rotation.z = (i * tau) / 10;
    box(blade, i % 2 ? '#325074' : '#6a7aa3', 0, 2.95, 0, 1.81, 1.56, 0.21).rotation.z = 0.54;
    box(blade, brass, 0, 4.26, 0, 0.19, 0.44, 0.19);
  }
  panel(rear, ink, 0, 3.99, 2.15, 4.81, 0.38);
  panel(rear, '#23516e', 0, 3.99, 2.34, 3.9, 0.25);
  panel(rear, skyglass, -0.7, 4.73, 2.49, 1.27, 0.12);
  panel(rear, paper, 0.25, 5.19, 2.57, 0.37, 0.09);
  cue.push((t, q) => {
    eye.rotation.z = 0.061 * (q.l - 7.5);
  });
  marquee(rear, 'SNAP', 'FOTO', ink, brass, -8.45, 3.95, 0.86, 3.71, 1.37);
  marquee(rear, '35 mm', '35 mm', brass, ink, 8.45, 3.95, 0.86, 3.71, 1.37);
}

function signal(s, p) {
  const { box, panel, bezel, drum, pivot, cue } = s;
  drum(p, ink, 0, 2.09, 0, 0.51, 4.21, 0.51);
  box(p, ink, 0, 4.02, 0, 1.68, 3.23, 0.97);
  for (const d of sides) {
    panel(p, d === 1 ? '#ff6644' : mint, 0, 4.01 + d * 0.71, 0.52, 1.06, 0.16);
    bezel(p, '#597385', 0, 4.01 + d * 0.71, 0.63, 0.65, 0.085);
  }
  const flag = pivot(p, 0, 5.96, 0.11);
  box(flag, red, 1.34, 0, 0, 3.11, 0.52, 0.44);
  for (let i = 0; i < 3; i++) box(flag, paper, 0.63 + i * 0.79, 0, 0.2, 0.28, 0.55, 0.1);
  panel(flag, ink, 0, 0, 0.26, 0.61, 0.26);
  cue.push((t) => {
    flag.rotation.z = 0.28 + 0.25 * Math.sin(1.36 * t);
  });
}

export function crowd(s, w, l) {
  const { root, pivot, box, marquee, arch, pier, spar, panel, bezel, cue } = s;
  // Deliberately no rear bleacher geometry. The moving platforms are match actors.
  box(root, '#36475e', 0, -1.37, 0, 31, 1.4, 2 * l + 11);
  for (const d of sides) {
    const x = d * (w + 1.43);
    box(root, '#76524a', x, -0.38, 0, 2.36, 0.28, 2 * l + 9);
    for (const offset of sides) box(root, '#a7c1d6', x + offset * 0.68, -0.02, 0, 0.15, 0.35, 2 * l + 9);
    for (let i = 0; i < 24; i++) box(root, ink, x, -0.19, (i - 11.5) * 1.46, 2.22, 0.22, 0.32);
    const depot = pivot(root, d * 13.48, 0, -8.84);
    depot.rotation.y = (-d * pi) / 2;
    box(depot, '#317585', 0, 1.49, -0.54, 16.4, 4.52, 1.36);
    box(depot, brass, 0, 3.61, 0.3, 17.08, 0.35, 2.65);
    for (let i = -3; i <= 3; i++) {
      const window = pivot(depot, 2.16 * i, 1.83, 0.21);
      box(window, ink, 0, 0, 0, 1.98, 1.98, 0.21);
      box(window, skyglass, 0, 0, 0.15, 1.66, 1.66, 0.12);
      box(window, paper, 0, 0, 0.23, 0.13, 1.76, 0.08);
    }
  }
  const rear = pivot(root, 0, 0, -l - 5.4);
  box(rear, '#153550', 0, 1.9, -3.48, 34.96, 6.38, 4.52);
  for (const d of sides) {
    pier(rear, d * 11.43, 0, 0, 8.38, '#19a09c');
    const pass = pivot(rear, d * 6.73, 0, 0);
    arch(pass, brass, 0, 0, 0, 3.51, 2.95, 0.68, 0.73);
    panel(pass, '#447b90', 0, 3.04, -0.73, 6.68, 0.72);
    box(pass, '#447b90', 0, 1.48, -0.71, 6.68, 3, 0.71);
    for (let i = -2; i <= 2; i++) box(pass, ink, 1.19 * i, 2.27, -0.23, 0.14, 4.5 - 0.33 * Math.abs(i), 0.23);
    for (let i = -3; i <= 3; i++) {
      const x = 3.19 * Math.sin(i * 0.43),
        y = 3.19 * Math.cos(i * 0.43);
      spar(pass, ink, 0, 2.86, x, 2.86 + y, -0.13, 0.14);
    }
    signal(s, pivot(rear, d * 13.64, 0, 3.61));
  }
  box(rear, ink, 0, 7.63, 0, 24.06, 1.64, 1.57);
  box(rear, '#208b8d', 0, 8.54, 0, 25.2, 0.54, 2.11);
  panel(rear, ink, 0, 5.11, 0.18, 5.83, 0.53);
  bezel(rear, paper, 0, 5.11, 0.68, 2.47, 0.28);
  for (const i of [-1, 0, 1]) {
    const brush = pivot(rear, 0, 5.11, 0.75);
    brush.rotation.z = (i * pi) / 3;
    box(brush, paper, 0, 0, 0, 0.26, 4.28, 0.28);
    cue.push((t) => {
      brush.rotation.z = (i * pi) / 3 + 0.57 * t;
    });
  }
  marquee(rear, 'RIM CENTRAL', 'ESTACIÓN DEL ARO', ink, brass, 0, 5.11, 1.01, 11.3, 1.57);
}

function popcorn(s, p) {
  const { box, oval } = s;
  box(p, '#b72d42', 0, 2.43, 0, 4.89, 5.27, 3.52);
  for (let i = -4; i <= 4; i++) {
    box(p, i % 2 ? paper : red, i * 0.54, 2.51, 1.79, 0.49, 5.27, 0.14);
  }
  box(p, paper, 0, 5.12, 0, 5.26, 0.53, 3.91);
  box(p, ink, 0, 0.5, 0, 5.12, 0.44, 3.8);
  for (let i = -2; i <= 2; i++) {
    for (const d of sides) {
      const z = d * 0.81,
        h = (2 - Math.abs(i)) * 0.48;
      const color = (d * i) % 2 ? '#ffde81' : '#ffedb2';
      oval(p, color, i * 0.92, h + 5.67, z, 1.51, 1.74, 1.51);
      oval(p, color, i * 0.92 + 0.41, h + 6.08, z + 0.42, 1.13, 1.23, 1.09);
    }
  }
}

export function van(s, w, l) {
  const { root, pivot, box, marquee, bulbs, star, oval, gallery, cue } = s;
  box(root, '#333447', 0, -0.56, 0, 2 * w + 7.22, 0.89, 2 * l + 6.92);
  box(root, '#343350', 0, -0.56, -l - 4.26, 2 * w + 9.71, 0.84, 5.61);
  const rear = pivot(root, 0, 0, -l - 4.37);
  for (const d of sides) {
    const tank = pivot(rear, d * 10.88, 0, 0);
    tank.rotation.y = -d * 0.41;
    popcorn(s, tank);
    for (let i = 0; i < 5; i++) {
      const bit = pivot(tank, 0, 0, 0);
      oval(bit, paper, 0, 0, 0, 0.68, 0.58, 0.67);
      oval(bit, brass, 0.27, 0.21, 0.1, 0.54, 0.49, 0.44);
      cue.push((t) => {
        const phase = t * (0.48 + 0.053 * i) + 0.37 * i,
          a = phase - Math.floor(phase);
        bit.position.set(0.72 * (i - 2) + d * a, 5.32 + 4 * a * (1 - a) * (2 + i * 0.39), 1.14 - 0.71 * a);
        bit.rotation.z = d * a * 6.2;
      });
    }
    const stand = pivot(root, d * 10.82, 0, -8.22);
    stand.rotation.y = (-d * pi) / 2;
    gallery(stand, 0, 0, 0, 10, 3, 1.22, d, [red, paper, brass, mint]);
    for (let i = 0; i < 6; i++) {
      const z = 1.04 + 2.26 * i;
      box(root, brass, d * (w + 1.56), 0.01, z, 2.5, 0.22, 0.17).rotation.y = 0.42 * d;
    }
  }
  // A drive-in movie screen playing a loop of a popcorn kernel dunking on a star.
  box(rear, ink, 0, 4.68, 0, 15.01, 8.62, 1.21);
  box(rear, paper, 0, 4.67, 0.61, 14.13, 7.71, 0.16);
  box(rear, '#423462', 0, 5.6, 0.76, 13.28, 4.91, 0.19);
  for (const d of sides) {
    star(rear, brass, d * 4.29, 5.47, 1.09, 1.45);
    bulbs(rear, brass, 0, 4.72 + 4.09 * d, 0.72, 14.23, 17, 0.26);
  }
  const reel = pivot(rear, 0, 5.41, 1.12);
  oval(reel, paper, -0.49, 0.17, 0, 1.29, 1.81, 0.43);
  oval(reel, paper, 0.5, 0.17, 0, 1.47, 1.48, 0.42);
  oval(reel, brass, 0, -0.43, 0.12, 1.36, 1.23, 0.49);
  for (const d of sides) oval(reel, ink, d * 0.39, 0.26, 0.23, 0.23, 0.45, 0.18);
  cue.push((t) => {
    reel.position.y = 4.65 + 1.68 * Math.abs(Math.sin(t * 1.69));
    reel.rotation.z = 0.4 * Math.cos(t * 1.69);
  });
  marquee(rear, 'POPCORN', 'PALOMITAS', paper, red, 0, 2.03, 1, 9.84, 1.71);
}
