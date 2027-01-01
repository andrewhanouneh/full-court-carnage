import { ink, paper, brass, red, skyglass, mint, cobalt, pi, sides, tau } from './bookedStudio.js';

// The school film room. Match replays are drawn by live actors on the playing surface;
// the diagrams on the back wall are deliberately diagrammatic rather than waypoints.
function pencil(s, p, color) {
  const { drum, ring } = s;
  drum(p, color, 0, 3.24, 0, 1.24, 5.86, 1.24);
  drum(p, '#ed8383', 0, 0.34, 0, 1.39, 1.08, 1.39);
  drum(p, '#b3d3d5', 0, 1.14, 0, 1.39, 0.63, 1.39);
  ring(p, ink, 0, 1.36, 0, 0.67, 0.06);
  for (let i = 0; i < 5; i++) {
    const size = 1.19 - 0.19 * i;
    drum(p, i === 4 ? ink : '#ffce90', 0, 6.29 + i * 0.31, 0, size, 0.32, size);
  }
}

export function chalk(s, w, l) {
  const { root, pivot, box, panel, bezel, spar, ring, marquee, oval, drum, cue } = s;
  box(root, '#8b4e35', 0, -0.64, 0, w * 2 + 8.4, 0.96, l * 2 + 7);
  const rear = pivot(root, 0, 0, -l - 4.19);
  box(rear, '#8e573b', 0, 4.56, 0, 24.31, 9.52, 0.84);
  box(rear, '#132436', 0, 4.62, 0.41, 23.42, 8.63, 0.27);
  box(rear, '#244c50', 0, 4.61, 0.62, 23, 8.32, 0.22);
  box(rear, '#da8953', 0, 0.52, 0.78, 24.11, 0.32, 0.89);
  for (const d of sides) {
    for (let j = 0; j < 4; j++) {
      const x = d * (5.41 + j * 1.31);
      const y = 2.74 + 0.79 * ((j + 1) % 3);
      if ((j + d + 1) % 2) {
        for (const dx of sides) spar(rear, '#ffb773', x - 0.41, y - 0.48 * dx, x + 0.41, y + 0.48 * dx, 0.79, 0.14);
      } else bezel(rear, skyglass, x, y, 0.86, 0.57, 0.071);
      box(rear, j % 2 ? '#ffb958' : paper, x, 0.84, 0.94, 0.97, 0.28, 0.32).rotation.y = 0.33;
    }
    const wing = pivot(root, d * 12.13, 0, -8.18);
    wing.rotation.y = -d * 1.43;
    box(wing, '#693837', 0, 2.34, -0.93, 13.28, 5.91, 0.98);
    for (let shelf = 0; shelf < 2; shelf++) {
      const h = 2.43 * shelf;
      box(wing, '#af7450', 0, h, 0, 13.41, 0.25, 1.79);
      for (let i = -9; i <= 9; i++) {
        const height = 1.53 + 0.16 * ((i + 12) % 4);
        const color = [red, brass, '#438190', '#7364ac', cobalt][(i + 10 + shelf) % 5];
        box(wing, color, i * 0.66, h + 0.11 + height / 2, 0, 0.61, height, 1.26);
        box(wing, paper, i * 0.66, h + 0.77, 0.65, 0.48, 0.15, 0.09);
      }
    }
    box(wing, '#d5975e', 0, 4.88, 0, 13.48, 0.32, 2.07);
    for (let i = 0; i < 3; i++) {
      const side = pivot(rear, d * (12.43 + i * 1.31), 0, 0.48);
      side.rotation.z = -d * (0.011 + 0.13 * i);
      pencil(s, side, [brass, '#269bb2', '#d45651'][i]);
    }
    // Long wooden teaching rulers form the sidelines.
    box(root, '#dcb15f', d * (w + 1.47), 0.06, 0, 2.11, 0.36, 2 * l);
    for (let j = -l + 1; j < l; j++) box(root, ink, d * (w + 1.03), 0.25, j, j % 3 ? 0.72 : 1.14, 0.035, 0.13);
  }
  const world = pivot(rear, 0, 3.31, 0.47);
  const earth = pivot(world);
  oval(earth, '#488fbd', 0, 0, 0, 4.29, 4.29, 4.29);
  for (let i = 0; i < 7; i++) {
    const island = pivot(earth);
    island.rotation.y = (i * tau) / 7;
    island.rotation.z = i * 0.35;
    oval(island, i % 2 ? '#84c26b' : '#60b695', 0, 0.37 * Math.sin(5 * i), 1.98, 1.44, i % 2 ? 1.57 : 2.01, 0.58);
  }
  bezel(world, brass, 0, 0, 0.17, 2.44, 0.13);
  ring(world, '#f5e2a9', 0, 0, 0, 2.31, 0.067).rotation.z = 0.34;
  drum(world, '#936352', 0, -2.59, 0, 0.51, 0.94, 0.51);
  panel(rear, '#aa7867', 0, 0.62, 1.13, 1.19, 0.26);
  cue.push((t) => {
    earth.rotation.y = 0.56 * t;
  });
  marquee(rear, 'FILM STUDY', 'REPASO DE JUGADAS', paper, '#264849', 0, 7.23, 0.89, 11.91, 1.42);
}

function scalePan(s, parent, d, angle) {
  const { pivot, spar, drum, oval, ring } = s;
  const pan = pivot(parent, d * 4.2, 0, 0);
  for (const r of sides) spar(pan, brass, 0, 0, 1.62 * r, -2.25, 0, 0.09);
  drum(pan, brass, 0, -2.26, 0, 3.31, 0.24, 2.64);
  oval(pan, '#9f5e30', 0, -2.49, 0, 2.98, 0.62, 2.21);
  if (d === 1) {
    oval(pan, '#ec6e47', 0, -1.21, 0, 1.87, 1.87, 1.87);
    ring(pan, ink, 0, -1.21, 0, 0.93, 0.07).rotation.z = 0.21;
    ring(pan, ink, 0, -1.21, 0, 0.93, 0.07).rotation.x = pi / 2;
  } else {
    for (let i = 0; i < 3; i++)
      s.box(pan, i % 2 ? paper : red, 0, -1.94 + 0.41 * i, 0, 1.86, 0.39, 1.23).rotation.y = 0.18 * i;
  }
  s.cue.push((t) => {
    pan.rotation.z = -angle(t);
  });
}

export function ref(s, w, l) {
  const { root, pivot, box, drum, marquee, spar, panel, bezel, cue } = s;
  const porcelain = '#fbdbb1',
    smoke = '#d5996f';
  box(root, '#4a3561', 0, -0.82, 0, 2 * w + 8.24, 1.48, 2 * l + 7.72);
  const rear = pivot(root, 0, 0, -l - 5.08);
  box(rear, '#682f45', 0, 4.03, -1.07, 35, 9.82, 1.22);
  for (let row = 0; row < 10; row++) {
    for (let x = -6; x <= 6; x++) {
      const color = (x + row) % 3 ? '#ae5541' : '#ca6647';
      box(rear, color, 2.02 * x + (row % 2 ? 0.5 : -0.5), 0.36 + row * 0.87, -0.42, 1.93, 0.78, 0.17);
    }
  }
  for (const d of sides) {
    const facade = pivot(root, d * 12.36, 0, -9.16);
    facade.rotation.y = -d * 1.4;
    box(facade, '#433153', 0, 3.1, -0.74, 14, 7.41, 0.67);
    box(facade, smoke, 0, 6.99, 0, 15.2, 0.6, 2.3);
    for (let i = -2; i <= 2; i++) {
      const x = i * 2.96;
      drum(facade, porcelain, x, 3.31, 0.45, 1.61, 7.32, 1.61);
      for (const y of [0.47, 6.17]) {
        drum(facade, smoke, x, y, 0.45, 2.18, 0.43, 2.18);
        drum(facade, brass, x, y + 0.24, 0.45, 2.32, 0.17, 2.32);
      }
    }
    for (let i = 0; i < 10; i++) {
      box(root, i % 2 ? ink : paper, d * (w + 1.64), 0.02, 0.75 + i * 1.42, 2.38, 0.37, 1.39).rotation.y = 0.16 * d;
    }
    const gavel = pivot(rear, d * 9.41, 0.74, 0.13);
    gavel.rotation.z = d * 0.36;
    drum(gavel, '#623148', 0, 2.31, 0, 0.74, 4.96, 0.74);
    box(gavel, '#a65d3d', 0, 2.68, 0.32, 0.26, 3.73, 0.07);
    drum(gavel, ink, 0, 5.12, 0, 2.46, 4.61, 2.46).rotation.z = pi / 2;
    for (const r of sides) drum(gavel, brass, r * 1.38, 5.12, 0, 2.54, 0.44, 2.54).rotation.z = pi / 2;
  }
  // The basketball weighs as much as all three rulebooks put together.
  const fulcrum = pivot(rear, 0, 7.13, 0.93);
  box(rear, ink, 0, 4.13, 0.41, 0.74, 7.96, 1.16);
  spar(fulcrum, brass, -4.68, 0, 4.68, 0, 0, 0.3);
  panel(fulcrum, ink, 0, 0, 0, 1.41, 0.48);
  bezel(fulcrum, brass, 0, 0, 0.27, 0.67, 0.14);
  const angle = (t) => 0.101 * Math.sin(1.51 * t);
  cue.push((t) => {
    fulcrum.rotation.z = angle(t);
  });
  for (const d of sides) scalePan(s, fulcrum, d, angle);
  marquee(rear, 'ALL RISE', 'DE PIE', ink, brass, 0, 2.07, 1.34, 7.1, 1.62);
}

function headstone(s, p, lit, index) {
  const { box, panel, oval, spar } = s;
  const stone = ['#767b9c', '#8a94b0', '#6b7c9f'][index % 3];
  box(p, ink, 0, 0.18, 0, 2.31, 0.46, 1.28);
  box(p, stone, 0, 1.29, 0, 1.97, 2.21, 0.69);
  panel(p, stone, 0, 2.3, 0, 1.96, 0.67);
  for (const d of sides) {
    panel(p, ink, d * 0.37, 1.94, 0.31, 0.53, 0.11);
    oval(p, lit ? mint : '#abc1eb', d * 0.43, 2, 0.41, 0.21, 0.21, 0.16);
  }
  spar(p, ink, -0.49, 1.21, 0.49, 1.21, 0.35, 0.12, 0.09);
  for (let i = -1; i <= 1; i++) box(p, ink, i * 0.25, 1.19, 0.39, 0.11, 0.36, 0.09);
}

export function foul(s, w, l) {
  const { root, pivot, box, panel, oval, bezel, marquee, spar, ring, cue } = s;
  box(root, '#323357', 0, -0.62, 0, w * 2 + 8.16, 0.95, 2 * l + 8);
  const rear = pivot(root, 0, 0, -l - 5.23);
  box(rear, '#303659', 0, -0.84, 0, 33.11, 1.02, 6.19);
  // A very round, mildly mortified moon watches the game.
  panel(rear, '#cfdbeb', 0, 5.28, -2.48, 12.11, 0.76);
  bezel(rear, mint, 0, 5.28, -2.14, 5.89, 0.31);
  panel(rear, '#98b5d4', 3.63, 6.57, -2.02, 1.66, 0.23);
  panel(rear, '#98b5d4', 2.41, 8.4, -2.04, 0.79, 0.19);
  panel(rear, '#98b5d4', -3.29, 4.56, -2.02, 1.19, 0.17);
  const moon = pivot(rear, 0, 5.61, -1.87);
  for (const d of sides) {
    oval(moon, ink, d * 1.33, 1.57, 0, 1.14, 1.37, 0.62);
    oval(moon, paper, d * 1.33 - 0.22, 1.88, 0.27, 0.36, 0.38, 0.23);
    spar(moon, ink, d * 0.68, 3.02, d * 2.27, 2.66, 0, 0.34);
    // Distant constellations, including a tiny pair of stitched stars.
    for (let i = 0; i < 11; i++) {
      const x = 7.43 + i * 1.49,
        y = 8.42 + 2.93 * Math.sin(i * 6.93 + d);
      if (i % 6 === 0) s.star(rear, '#e3e5fd', d * x, y, -5.43, 0.6);
      else panel(rear, i % 2 ? '#aca5d2' : '#e4d9f1', d * x, y, -5.43, 0.21 + (i % 3) * 0.08);
    }
    for (let j = 0; j < 3; j++) {
      const tree = pivot(rear, d * (6.38 + 4.03 * j), 0, 0);
      const h = 5.04 + (2 - j) * 1.43;
      box(tree, ink, 0, h / 2, 0, 0.66, h, 0.71).rotation.z = -d * 0.07;
      for (const b of sides) {
        spar(tree, ink, 0, h * 0.52, b * 1.88, h * 0.85, 0, 0.37);
        spar(tree, ink, b * 1.88, h * 0.84, b * 1.92, h + 0.44, 0, 0.24);
        oval(tree, '#32466b', b * 1.66, h + 0.18, -0.37, 3.34, 1.35, 2.26);
      }
    }
    const hill = pivot(root, d * 11.07, 0, -8.21);
    hill.rotation.y = -d * 1.47;
    for (let i = -2; i <= 2; i++) {
      const stone = pivot(hill, 2.61 * i, 0, 0);
      stone.rotation.z = 0.13 * Math.sin(13 * d + i);
      headstone(s, stone, i % 2 === 0, i + 2);
      const flame = oval(stone, mint, 0, 3.79, 0, 0.43, 0.76, 0.43);
      cue.push((t) => {
        flame.position.y = 3.9 + 0.23 * Math.sin(1.97 * t + i + d);
      });
    }
    // A ghost tries to wave with a hand that isn't quite attached.
    const ghost = pivot(rear, d * 7.84, 4.29, 1.03);
    box(ghost, '#79bfc7', 0, 0, 0, 2.21, 2.96, 1.47);
    oval(ghost, '#79bfc7', 0, 1.48, 0, 2.21, 2.21, 1.48);
    for (const dx of sides) {
      panel(ghost, ink, dx * 0.41, 1.23, 0.72, 0.49, 0.11);
      oval(ghost, '#79bfc7', dx * 1.67, 0.47 + 0.61 * dx * d, 0, 0.67, 1.02, 0.64);
    }
    for (let j = -1; j <= 1; j++) oval(ghost, '#79bfc7', 0.73 * j, -1.48, 0, 0.72, 0.8, 1.31);
    cue.push((t) => {
      ghost.position.y = 3.52 + d * 0.72 * Math.sin(1.66 * t);
      ghost.rotation.z = 0.12 * Math.sin(t * 1.66);
    });
    for (let i = 0; i < 7; i++) ring(root, '#547a87', d * (w + 1.82), -0.01, i * 2.16, 0.72, 0.17);
  }
  oval(moon, ink, 0, -0.26, 0, 0.92, 1.12, 0.78);
  marquee(rear, 'BACK IN PLAY', 'DE VUELTA', ink, mint, 0, 2.79, 0.25, 10.07, 1.67);
}

function teddy(s, p, color) {
  const { box, oval, panel } = s;
  for (const d of sides) {
    panel(p, color, 0.93 * d, 2.96, 0.07, 0.91, 0.44);
    panel(p, '#ff9d92', 0.93 * d, 2.96, 0.33, 0.57, 0.12);
    oval(p, color, d * 0.72, 0.51, 0.19, 0.92, 1.12, 1.04);
    oval(p, color, d * 1.11, 1.53, 0, 0.69, 1.13, 0.87).rotation.z = 0.26 * d;
  }
  oval(p, color, 0, 1.38, 0, 2.18, 2.13, 1.54);
  oval(p, paper, 0, 1.22, 0.51, 1.21, 1.59, 0.62);
  oval(p, color, 0, 2.47, 0, 2.36, 2.07, 1.68);
  oval(p, paper, 0, 2.07, 0.68, 1.09, 0.74, 0.61);
  oval(p, ink, 0, 2.24, 0.97, 0.46, 0.31, 0.27);
  panel(p, ink, -0.43, 2.67, 0.76, 0.27, 0.19);
  for (const d of sides) box(p, ink, 0.43, 2.67, 0.83, 0.38, 0.12, 0.12).rotation.z = d * 0.77;
}

export function ear(s, w, l) {
  const { root, pivot, box, drum, oval, ring, marquee, star, gallery, cue } = s;
  box(root, '#693045', 0, -0.84, 0, 2 * w + 7, 1.42, 2 * l + 9);
  const rear = pivot(root, 0, 0, -l - 4.01);
  // Toy-shop carousel. Stitch marks, missing buttons and mismatched ears mirror the mascot.
  drum(rear, ink, 0, 0.52, 0, 19.07, 1.87, 5.21);
  drum(rear, red, 0, 1.33, 0, 19.7, 0.58, 5.68);
  drum(rear, brass, 0, 1.69, 0, 20.13, 0.24, 5.98);
  box(rear, '#523351', 0, 4.89, -1.38, 19.87, 6.89, 0.75);
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 1.58;
    const y = 8.14 + 0.47 * Math.cos(i * 0.79);
    oval(rear, i % 2 ? red : paper, x, y, 0, 2.19, 2.41, 4.68);
    oval(rear, brass, x, y - 1.12, 0.06, 0.37, 0.58, 0.43);
    box(rear, i % 2 ? red : paper, x * 0.49, 10.32, -0.83, 1.06, 4.56, 4.31).rotation.z = i * 0.15 - 0.9;
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 3.51;
    drum(rear, brass, x, 4.77, 0, 0.19, 6.92, 0.19);
    const bear = pivot(rear, x, 3.01, 0.83);
    teddy(s, bear, ['#d28056', '#9d78aa', '#eb975e', '#74afbc', '#ef977a'][i + 2]);
    cue.push((t) => {
      bear.position.y = 2.71 + 0.51 * Math.sin(t * 1.65 + i);
      bear.rotation.z = 0.064 * Math.cos(t * 1.65 + i);
    });
  }
  for (const d of sides) {
    const wing = pivot(root, d * 11.39, 0, -8.67);
    wing.rotation.y = -d * 1.28;
    gallery(wing, 0, 0, 0, 9, 2, 1.28, d, [mint, brass, red, '#b183c6']);
    const signpost = pivot(rear, d * 11.32, 0, 1.22);
    drum(signpost, '#c94f55', 0, 3.43, 0, 0.54, 7.11, 0.54);
    star(signpost, brass, 0, 7.51, 0, 1.51);
    for (let j = 0; j < 6; j++) {
      const x = d * (w + 1.62),
        z = j * 2.44 + 1.4;
      drum(root, j % 2 ? '#39939e' : '#d4765d', x, 0.01, z, 1.82, 0.46, 1.82);
      ring(root, brass, x, 0.22, z, 0.77, 0.06);
      for (const dx of sides) drum(root, ink, x + 0.27 * dx, 0.24, z, 0.23, 0.04, 0.23);
    }
  }
  marquee(rear, 'ENCORE', '¡OTRA!', ink, brass, 0, 7.24, 2.39, 7.32, 1.47);
}
