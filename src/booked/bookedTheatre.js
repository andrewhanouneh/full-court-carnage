import { ink, paper, red, brass, skyglass, cobalt, mint, pi, tau, sides } from './bookedStudio.js';

// Two-storey opera boxes and a working chandelier above the empty apron.
// The falling curtain, sandbag and slippery lanes are match actors.
export function wax(s, w, l) {
  const { root, pivot, box, drum, ring, oval, marquee, star, arch, curtains, gallery, bulbs, cue } = s;
  const velvet = '#ab2140',
    wood = '#592337';
  box(root, wood, 0, -0.56, 0, 2 * w + 7, 0.86, 2 * l + 5);
  box(root, wood, 0, -0.67, -l - 3.88, 2 * w + 9, 0.9, 5.07);
  const rear = pivot(root, 0, 0, -l - 4.79);
  box(rear, '#2b1b36', 0, 5.72, -0.86, 37, 13.6, 0.68);
  for (const d of sides) {
    curtains(rear, d * 9.1, 0, 0, 5.82, 11.5, '#660f35', velvet);
    star(rear, brass, d * 9.1, 7.21, 0.68, 1.61);
    for (let i = 0; i < 6; i++) {
      box(root, brass, d * (w + 1.47), 0.06, 1.35 + i * 2.2, 2.17, 0.39, 0.24);
    }
    const balcony = pivot(root, d * 12.65, 0, -7.83);
    balcony.rotation.y = -d * 1.36;
    box(balcony, ink, 0, 3.45, -1.76, 13.9, 8.11, 2.02);
    for (let i = 0; i < 2; i++) {
      const tier = pivot(balcony, 0, i * 3.71, 0);
      box(tier, wood, 0, 0, 0, 14.26, 0.53, 2.42);
      box(tier, velvet, 0, 0.41, 0.97, 14.15, 1.06, 0.34);
      box(tier, brass, 0, 0.92, 0.98, 14.42, 0.21, 0.47);
      for (let x = -4; x <= 4; x += 4) {
        arch(tier, brass, x, 0.91, -0.72, 1.78, 1.22, 0.27, 0.43, 9);
      }
      gallery(tier, 0, 0.29, -0.16, 11, 1, 1.1, d + i, [paper, '#a65d8f', '#e86b3e', cobalt], i === 0);
    }
  }
  for (let i = -5; i <= 5; i++) {
    oval(rear, velvet, i * 1.52, 10.63 + 0.03 * i * i, 0.25, 2.17, 2.68, 1.04);
    oval(rear, brass, i * 1.52, 10.43 + 0.03 * i * i, -0.09, 2.29, 2.81, 1.09);
  }
  const chandelier = pivot(rear, 0, 11.87, 1.24);
  drum(chandelier, brass, 0, -1.42, 0, 0.08, 2.96, 0.08);
  for (let i = 0; i < 2; i++) {
    const y = -3.58 - i * 1.42,
      radius = i ? 1.53 : 2.89;
    ring(chandelier, brass, 0, y, 0, radius, 0.12);
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8,
        x = Math.sin(a) * radius,
        z = Math.cos(a) * radius;
      drum(chandelier, brass, x, y + 0.26, z, 0.081, 0.66, 0.081);
      oval(chandelier, '#fff0ac', x, y + 0.81, z, 0.32, 0.66, 0.32);
      if (j < 4) box(chandelier, brass, 0, y, 0, radius * 2, 0.06, 0.13).rotation.y = a;
    }
  }
  drum(chandelier, brass, 0, -4.21, 0, 0.28, 3.22, 0.28);
  oval(chandelier, skyglass, 0, -5.79, 0, 0.98, 1.58, 0.98);
  cue.push((t) => {
    chandelier.rotation.z = 0.052 * Math.sin(t * 1.15);
  });
  marquee(rear, 'CURTAIN CALL', 'SALUDO FINAL', brass, wood, 0, 2.35, 0.27, 10.68, 1.76);
  bulbs(rear, '#ffffb7', 0, 1.03, 0.36, 10.13, 14, 0.22);
  for (let x = -8; x <= 8; x++) {
    box(root, ink, x * 1.29, 0.03, l + 1.01, 0.86, 0.47, 0.72);
    oval(root, '#ffd846', x * 1.29, 0.3, l + 0.85, 0.57, 0.29, 0.58);
  }
}

function pin(s, p, color) {
  const { drum, oval, ring } = s;
  drum(p, ink, 0, 0.36, 0, 0.8, 0.76, 0.8);
  oval(p, paper, 0, 2.1, 0, 2.02, 3.79, 2.02);
  oval(p, color, 0, 2.1, 0, 2.14, 2.32, 2.14);
  drum(p, paper, 0, 4.26, 0, 0.78, 2.27, 0.78);
  ring(p, color, 0, 4.61, 0, 0.37, 0.14);
  oval(p, brass, 0, 5.73, 0, 1.12, 1.1, 1.12);
}

export function stilt(s, w, l) {
  const { root, pivot, box, drum, panel, bezel, spar, marquee, bulbs, oval, cue } = s;
  box(root, '#1c6f89', 0, -0.77, 0, 2 * w + 8, 1.14, 2 * l + 8);
  box(root, '#155470', 0, -0.93, -l - 5.64, 2 * w + 13, 1.13, 6.41);
  const rear = pivot(root, 0, 0, -l - 6.7);
  // Ferris wheel. Gondolas use arm pivots turning opposite to the hub.
  const wheel = pivot(rear, 0, 6.64, 0);
  for (const d of sides) {
    spar(rear, ink, d * 4.93, 0, 0, 6.66, -0.55, 0.66);
    spar(rear, paper, d * 4.93, 0, 0, 6.66, -0.33, 0.23);
    drum(rear, ink, d * 4.39, 1.08, 2.44, 0.32, 2.52, 0.32);
  }
  box(rear, cobalt, 0, 0.36, 2.42, 12.69, 1.64, 0.79);
  bulbs(rear, brass, 0, 0.66, 2.89, 11.71, 17, 0.24);
  bezel(wheel, cobalt, 0, 0, 0, 6.58, 0.27);
  bezel(wheel, brass, 0, 0, 0.06, 5.99, 0.14);
  for (let i = 0; i < 6; i++) {
    box(wheel, paper, 0, 0, -0.05, 12.58, 0.13, 0.32).rotation.z = (i * pi) / 6;
  }
  panel(wheel, red, 0, 0, 0.03, 4, 0.52);
  bezel(wheel, brass, 0, 0, 0.4, 1.81, 0.13);
  const gondolas = [];
  for (let i = 0; i < 12; i++) {
    const angle = (i * tau) / 12;
    const cab = pivot(wheel, Math.sin(angle) * 6.39, Math.cos(angle) * 6.39, 0.73);
    const color = [red, cobalt, brass][i % 3];
    for (const d of sides) spar(cab, ink, d * 0.76, -0.86, 0, 0.05, 0.05, 0.13);
    panel(cab, ink, 0, 0, 0.03, 0.29, 0.44);
    box(cab, color, 0, -1.28, 0, 1.83, 0.91, 1.16);
    box(cab, paper, 0, -0.92, 0.21, 1.99, 0.24, 1.14);
    gondolas.push(cab);
  }
  cue.push((t) => {
    const a = 0.15 * t;
    wheel.rotation.z = a;
    for (const cab of gondolas) cab.rotation.z = -a;
  });
  for (const d of sides) {
    const gate = pivot(rear, d * 11.67, 0, 1.61);
    box(gate, '#c94d47', 0, 2.73, 0, 7.03, 5.99, 3.62);
    for (let i = -3; i <= 3; i++) {
      box(gate, i % 2 ? paper : red, i, 2.61, 1.87, 0.98, 5.84, 0.19);
      box(gate, i % 2 ? red : paper, i, 5.6, 2.12, 1.01, 1.56, 1.41).rotation.x = 0.23;
    }
    box(gate, ink, 0, 2.57, 2.11, 6.21, 3.67, 0.28);
    bulbs(gate, brass, 0, 0.71, 2.33, 5.9, 9, 0.28);
    for (let n = 0; n < 7; n++) {
      const tone = n % 2 ? '#de4844' : paper;
      drum(gate, tone, 0, 6.58 + n * 0.53, 0, 8.53 - n * 1.12, 0.55, 5.73 - n * 0.72);
    }
    oval(gate, brass, 0, 10.44, 0, 1.1, 1.19, 1.14);
    const rack = pivot(root, d * 11.72, 0, -9.12);
    rack.rotation.y = -d * 1.43;
    box(rack, ink, 0, 0.35, 0, 12.86, 0.92, 1.57);
    for (let i = -2; i <= 2; i++) {
      const club = pivot(rack, i * 2.42, 0.61, 0);
      club.rotation.z = i * -0.11;
      pin(s, club, i % 2 ? red : cobalt);
    }
    for (let i = 0; i < 6; i++) {
      const x = d * (w + 1.89);
      drum(root, i % 2 ? red : cobalt, x, 0, 1.04 + i * 2.45, 1.81, 0.43, 1.81);
      drum(root, paper, x, 0.21, 1.04 + i * 2.45, 1.29, 0.06, 1.29);
      drum(root, brass, x, 0.26, 1.04 + i * 2.45, 0.66, 0.06, 0.66);
    }
  }
  marquee(rear, 'STEP RIGHT UP', '¡PASEN Y VEAN!', paper, '#9b1942', 0, 1.98, 2.68, 10.94, 1.42);
}

function blossom(s, p, c) {
  const { oval, panel } = s;
  for (let i = 0; i < 5; i++) {
    const angle = (i * tau) / 5;
    oval(p, c, Math.sin(angle) * 0.47, Math.cos(angle) * 0.47, 0, 0.65, 0.94, 0.25).rotation.z = -angle;
  }
  panel(p, brass, 0, 0, 0.14, 0.44, 0.19);
}

function crane(s, p) {
  const { pivot, box, oval, spar, panel, cue } = s;
  oval(p, paper, 0, 0, 0, 3.83, 2.11, 1.67);
  spar(p, paper, -0.82, -0.16, -1.97, 2.24, 0, 0.65, 0.81);
  spar(p, paper, -1.95, 2.17, -1.49, 3.6, 0, 0.55, 0.65);
  spar(p, paper, 1.41, -0.35, 3.39, 1.16, 0, 0.44, 0.51);
  oval(p, paper, -1.78, 3.76, 0, 1.23, 1.01, 0.71);
  panel(p, ink, -1.93, 3.77, 0.34, 0.21, 0.09);
  spar(p, brass, -2.22, 3.72, -3.36, 3.26, 0, 0.28, 0.31);
  for (const d of sides) {
    const wing = pivot(p, 0.1, 0.15, -0.49);
    for (let i = 0; i < 5; i++) {
      const strip = pivot(wing, d * (1.66 + i * 0.46), 2.61 - i * 0.32, -i * 0.1);
      box(strip, i % 2 ? '#f4c3af' : paper, 0, 0, 0, 0.69, 4.43 - i * 0.22, 0.34).rotation.z = -d * (0.49 + i * 0.11);
    }
    cue.push((t) => {
      wing.rotation.x = 0.44 * Math.sin(1.92 * t);
    });
  }
}

export function fan(s, w, l) {
  const { root, pivot, box, oval, drum, panel, bezel, marquee, spar, cue } = s;
  box(root, '#863542', 0, -0.76, 0, 2 * w + 8, 1.19, 2 * l + 8);
  box(root, '#8d3943', 0, -0.86, -l - 5.21, 2 * w + 11, 1.06, 5.49);
  const rear = pivot(root, 0, 0, -l - 4.22);
  panel(rear, '#e23c3e', 0, 6.13, -2.64, 12.87, 0.74);
  bezel(rear, '#ffe191', 0, 6.13, -2.23, 6.37, 0.31);
  const bird = pivot(rear, 0, 4.41, -0.31);
  crane(s, bird);
  cue.push((t) => {
    bird.position.y = 4.68 + 0.28 * Math.sin(t * 1.92);
  });
  for (const d of sides) {
    const gate = pivot(rear, d * 11.55, 0, 0);
    for (let j = -3; j <= 3; j++) {
      const rib = pivot(gate, 1.21 * j, 0, 0);
      rib.rotation.y = j % 2 ? 0.35 : -0.35;
      box(rib, '#7b3431', 0, 3.74, 0, 1.39, 9.04, 0.48);
      box(rib, '#ffdeb1', 0, 3.74, 0.24, 1.21, 8.36, 0.18);
      box(rib, '#edae76', 0, 0.74, 0.33, 1.22, 2.3, 0.11);
    }
    spar(gate, '#663046', -3.74, 2.37, 3.71, 6.36, 0.77, 0.24);
    for (let i = 0; i < 5; i++) {
      const x = 1.49 * (i - 2),
        y = 4.42 + i * 0.72 - 1.48;
      const node = pivot(gate, x, y, 1.04);
      blossom(s, node, i % 2 ? '#f98f8b' : '#ef6356');
    }
    const rail = pivot(root, d * 11.36, 0, -7.51);
    rail.rotation.y = (-d * pi) / 2;
    for (const y of [0.47, 1.33, 4.53]) box(rail, ink, 0, y, 0, 13.85, 0.13, 0.18);
    for (let i = -2; i <= 2; i++) {
      const x = i * 3.05;
      drum(rail, '#8e3742', x, 2.36, 0, 0.22, 4.77, 0.22);
      const light = pivot(rail, x, 4.51, 0.22);
      oval(light, i % 2 ? '#fa654d' : '#ffdf98', 0, -1.18, 0, 1.54, 1.93, 1.54);
      for (const edge of [-2, -1, 0, 1, 2]) {
        drum(
          light,
          edge % 2 ? '#ffe98e' : ink,
          0,
          -1.18 + edge * 0.44,
          0,
          1.41 - 0.23 * Math.abs(edge),
          Math.abs(edge) === 2 ? 0.17 : 0.06,
          1.41 - 0.23 * Math.abs(edge),
        );
      }
      cue.push((t) => {
        light.rotation.z = 0.14 * Math.sin(t * 1.91 + i * 0.68);
      });
    }
    for (let n = 0; n < 7; n++) {
      box(root, n % 2 ? '#723342' : '#9c423b', d * (w + 1.92), 0.08, 0.91 + n * 2.12, 3.1, 0.27, 1.93);
      box(root, '#ffc177', d * (w + 2), 0.22, 1.12 + n * 2.12, 1.88, 0.04, 0.21);
    }
  }
  marquee(rear, 'PAPER LEAGUE', 'LIGA DE PAPEL', paper, '#931c3b', 0, 1.46, 0.41, 9.86, 1.52);
}

// A pulse rack driven by absolute time: even at rest the giant icon reads as a heart.
export function heart(s, w, l) {
  const { root, pivot, box, panel, bezel, oval, spar, marquee, pier, arch, drum, ring, cue } = s;
  box(root, '#211c45', 0, -0.79, 0, 2 * w + 7.7, 1.29, 2 * l + 6.81);
  const rear = pivot(root, 0, 0, -l - 4.73);
  box(rear, '#262149', 0, 4.44, -1.47, 38, 11.62, 1.22);
  const pulse = pivot(rear, 0, 5.74, 0);
  for (const d of sides) {
    // A large enamel badge, lower point made of angled bars and a real outline.
    box(pulse, '#c92046', 0.92 * d, -0.85, 0, 2.62, 4.27, 1.24).rotation.z = -d * 0.68;
    panel(pulse, '#d9224f', d * 1.34, 0.33, 0.06, 3.25, 1.36);
    panel(pulse, '#ff4e61', d * 1.34, 0.62, 0.74, 2.83, 0.14);
    oval(pulse, '#ffd4ab', d * 1.46, 1.38, 0.88, 1.12, 0.36, 0.14).rotation.z = -d * 0.47;
    const bank = pivot(rear, d * 9.41, 0, -0.33);
    for (let i = -2; i <= 2; i++) {
      const h = 8.04 - Math.abs(i) * 1.27;
      const pipe = pivot(bank, i * 1.17, 0, 0);
      drum(pipe, '#65558c', 0, h / 2, 0, 1.09, h, 1.09);
      ring(pipe, '#86edd2', 0, h, 0, 0.54, 0.1);
      box(bank, '#a397cc', i * 1.17, 1.18, 0.58, 0.63, 1.41, 0.12);
      cue.push((t) => {
        const crest = Math.max(0, Math.sin(t * 5.36 - i * d * 0.38));
        pipe.scale.y = 0.88 + 0.18 * crest * crest;
      });
    }
    pier(rear, d * 5.12, 0, 0.08, 9.76, '#563461');
    const window = pivot(root, d * 11.58, 0, -8.96);
    window.rotation.y = -d * 1.35;
    box(window, '#312150', 0, 2.76, -0.58, 13.39, 7.08, 0.69);
    for (let i = -1; i <= 1; i++) {
      const x = i * 4.39;
      const fg = i === 0 ? '#ff557c' : '#65d5df';
      arch(window, ink, x, 0, -0.05, 1.99, 4.07, 0.47, 0.55, 11);
      panel(window, fg, x, 4.07, -0.13, 3.67, 0.34);
      box(window, fg, x, 2, -0.07, 3.56, 4.15, 0.29);
      bezel(window, '#f0b475', x, 4.15, 0.15, 1.47, 0.14);
      box(window, ink, x, 2.73, 0.13, 0.24, 5.52, 0.2);
      box(window, ink, x, 3.99, 0.13, 3.71, 0.23, 0.22);
      for (const dx of [-1, 1]) box(window, ink, x + dx * 0.88, 1.26, 0.16, 0.16, 2.56, 0.17);
    }
    for (let i = 0; i < 6; i++) {
      const z = 1.04 + i * 2.36;
      box(root, ink, d * (w + 1.73), 0.06, z, 2.74, 0.42, 2.03);
      box(root, i % 2 ? '#c75086' : '#60cfbc', d * (w + 1.73), 0.29, z, 1.97, 0.09, 0.37);
    }
  }
  // A single, legible heartbeat trace instead of a strobing light.
  const line = [
    -7.61, 0, -4.01, 0, -3.17, 0.55, -2.38, 0, -1.06, 0, -0.5, 1.12, 0.32, -1.18, 1.03, 0, 2.18, 0, 3.19, 0.53, 4.03,
    0, 7.61, 0,
  ];
  for (let i = 2; i < line.length; i += 2)
    spar(rear, mint, line[i - 2], 5.48 + line[i - 1], line[i], 5.48 + line[i + 1], 1.25, 0.19);
  cue.push((t) => {
    pulse.scale.setScalar(1 + 0.058 * Math.max(0, Math.sin(5.36 * t)) ** 4);
  });
  marquee(rear, 'FIVE BEATS', 'CINCO LATIDOS', paper, '#9b1c43', 0, 1.79, 1.02, 9.26, 1.46);
}
