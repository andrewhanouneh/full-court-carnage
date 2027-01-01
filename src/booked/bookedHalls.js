import { ink, paper, red, mint, cobalt, brass, skyglass, pi, tau, sides } from './bookedStudio.js';

function apron(s, color, l, w = 12) {
  s.box(s.root, color, 0, -0.54, 0, w * 2, 0.79, l * 2 + 5);
  s.box(s.root, color, 0, -0.68, -l - 4.42, 2 * w + 2.38, 0.86, 5.22);
  for (const d of sides) {
    s.box(s.root, ink, d * (w - 0.18), -0.11, 0, 0.39, 0.28, l * 2 + 5);
    s.box(s.root, ink, 0, -0.14, d * (l + 2.32), w * 2, 0.29, 0.35);
  }
}

function pennant(s, p, color, trim) {
  const { box, star } = s;
  box(p, trim, 0, -1.26, 0, 1.77, 2.52, 0.12);
  box(p, color, 0, -1.18, 0.08, 1.57, 2.28, 0.12);
  box(p, trim, 0, -2.47, 0, 1.23, 1.23, 0.11).rotation.z = pi / 4;
  box(p, color, 0, -2.33, 0.1, 1.11, 1.11, 0.06).rotation.z = pi / 4;
  star(p, trim, 0, -1.43, 0.16, 0.62);
}

// A school gym with a winged basketball over the ticket desk, and a much less
// glamorous cafeteria directly below it. Live trapdoors are separate game actors.
export function gym(s, w, l) {
  const { root, box, marquee, spar, pivot, gallery, panel, bulbs, bezel, pier, cue } = s;
  apron(s, '#1a4267', l, 13);
  const rear = pivot(root, 0, 0, -l - 5);
  box(rear, '#c77850', 0, 4, -0.55, 37, 10, 1);
  box(rear, '#592845', 0, 1.63, 0.04, 37, 4, 0.19);
  box(rear, '#f6b562', 0, 3.83, 0.18, 37, 0.39, 0.28);
  box(rear, ink, 0, 9.06, 0.03, 38, 0.54, 0.68);
  for (let n = -5; n <= 5; n++) {
    const x = n * 3.2;
    box(rear, ink, x, 6.54, 0.08, 2.98, 3.59, 0.25);
    for (const d of sides) {
      box(rear, skyglass, x + 0.68 * d, 6.54, 0.19, 1.19, 3.19, 0.12);
      box(rear, paper, x + 0.68 * d, 7.55, 0.26, 1.17, 0.14, 0.05);
    }
    box(rear, ink, x, 6.13, 0.21, 2.8, 0.15, 0.12);
    if (Math.abs(n) < 2) continue;
    const flag = pivot(rear, x, 8.88, 0.65);
    pennant(s, flag, n % 2 ? cobalt : red, paper);
    // Hinge at the top rail, never the middle of the hanging felt.
    if (Math.abs(n) === 2)
      cue.push((t) => {
        flag.rotation.x = -0.1 + 0.06 * Math.sin(t * 1.6 + n);
      });
  }
  for (const d of sides) {
    const x = d * 8.41;
    for (let i = 0; i < 4; i++)
      spar(rear, i % 2 ? paper : brass, 1.6 * d, 4.95 + i * 0.41, d * (3.08 + i * 0.46), 5.44 + i * 0.52, 0.77, 0.29);
    pier(rear, d * 14.46, 0, 1.02, 10.6, '#85373f');
    gallery(rear, x, 0, 3.93, 9, 3, 0.96, d * 2, [d === 1 ? red : cobalt, paper, brass, '#6ebdd6']);
    const wing = pivot(root, d * 11.2, 0, -7.16);
    wing.rotation.y = (-d * pi) / 2;
    gallery(wing, 0, 0, 0, 9, 2, 1, d + 1, [cobalt, red, paper, brass]);
    for (let i = 0; i < 7; i++) {
      box(root, i % 2 ? red : cobalt, d * (w + 1.32), 0.09, 0.85 + 1.94 * i, 1.72, 0.39, 1.78);
    }
  }
  panel(rear, ink, 0, 5.92, 0.8, 4.46, 0.38);
  panel(rear, '#f26135', 0, 5.92, 1, 4.05, 0.19);
  bezel(rear, brass, 0, 5.92, 1.12, 2.14, 0.091);
  for (const d of sides) {
    for (let i = 0; i < 7; i++) {
      const a = (pi * i) / 7,
        b = (pi * (i + 1)) / 7;
      spar(
        rear,
        ink,
        d * (1.27 - 0.63 * Math.sin(a)),
        5.92 + 1.57 * Math.cos(a),
        d * (1.27 - 0.63 * Math.sin(b)),
        5.92 + 1.57 * Math.cos(b),
        1.11,
        0.13,
      );
    }
  }
  box(rear, ink, 0, 5.92, 1.1, 0.14, 4.05, 0.17);
  box(rear, ink, 0, 5.92, 1.1, 4.05, 0.14, 0.15);
  marquee(rear, 'FINALS', 'LA FINAL', paper, '#154068', 0, 2.63, 1.31, 7.6, 1.6);
  bulbs(rear, brass, 0, 4.0, 1.4, 7.48, 14, 0.21);
  for (let i = -4; i <= 4; i++) box(rear, i % 2 ? '#216088' : '#194e76', 1.06 * i, 0.69, 1.65, 1.04, 1.46, 0.38);
}

export function lower(s, w, l) {
  const { root, box, drum, ring, panel, bezel, pivot, marquee, spar, cue } = s;
  apron(s, '#385568', l, 14);
  const rear = pivot(root, 0, 0, -l - 3.45);
  box(rear, '#385168', 0, 3.7, -0.58, 37, 9, 1);
  box(rear, '#192940', 0, 0.63, 0.02, 37, 1.8, 0.4);
  for (const y of [6.84, 7.91]) {
    const duct = y < 7 ? '#db653b' : '#68b8ad';
    box(rear, duct, 0, y, 0.38, 36, 0.64, 0.57);
    for (let j = -5; j <= 5; j++) box(rear, ink, j * 3.4, y, 0.42, 0.25, 0.86, 0.78);
  }
  for (const d of sides) {
    const dx = d * 14.3;
    drum(rear, '#638696', dx, 3.89, 1, 1.04, 8.3, 1.04);
    for (const y of [0.65, 5.7]) drum(rear, ink, dx, y, 1, 1.36, 0.31, 1.36);
    const valve = pivot(rear, dx, 3.76, 1.71);
    bezel(valve, red, 0, 0, 0, 1.13, 0.18);
    panel(valve, brass, 0, 0, 0, 0.46, 0.44);
    for (let i = 0; i < 3; i++) box(valve, red, 0, 0, 0, 2.24, 0.15, 0.17).rotation.z = (i * pi) / 3;
    cue.push((t) => {
      valve.rotation.z = d * 0.31 * Math.sin(t);
    });
    for (let i = 0; i < 6; i++) {
      const v = pivot(root, d * (w + 1.03), 0, -l + 1.4 + i * 5.02);
      box(v, ink, 0, 0, 0, 1.36, 0.22, 3.64);
      for (let j = -2; j <= 2; j++) box(v, '#c5893e', 0, 0.12, j * 0.63, 1.02, 0.03, 0.28).rotation.y = d * 0.32;
    }
  }
  // Open loading bay, striped door only partly raised.
  const bay = pivot(rear, -6.7, 0, 0.52);
  box(bay, '#201d3c', 0, 2.59, 0.02, 8.69, 5.34, 0.24);
  for (const d of sides) {
    box(bay, brass, d * 4.33, 2.59, 0.18, 0.5, 5.53, 0.49);
    for (let j = 0; j < 7; j++)
      spar(bay, ink, d * 4.08, 0.14 + 0.73 * j, d * 4.59, 0.51 + 0.73 * j, 0.44, 0.25, 0.08);
  }
  for (let i = 0; i < 3; i++) box(bay, '#7699a4', 0, 4.32 + i * 0.45, 0.29, 8.23, 0.42, 0.26);
  marquee(bay, 'NIGHT BUS', 'BUS NOCTURNO', mint, ink, 0, 5.98, 0.91, 7.12, 0.96);
  const hatch = pivot(rear, 7, 0, 0.51);
  box(hatch, '#211834', 0, 2.71, 0.2, 9.65, 4.72, 0.13);
  box(hatch, '#fac068', 0, 3.22, 0.44, 9.22, 2.91, 0.19);
  box(hatch, '#708393', 0, 1.12, 0.69, 10.3, 2.29, 1.23);
  box(hatch, paper, 0, 2.36, 1.11, 10.81, 0.32, 1.32);
  for (let i = -5; i <= 5; i++)
    box(hatch, i % 2 ? '#ed5440' : '#fff0c0', 0.94 * i, 4.59, 0.88, 0.93, 0.86, 1.27).rotation.x = 0.32;
  for (let i = 0; i <= 3; i++) {
    const x = -3.63 + 2.4 * i;
    drum(hatch, '#9a5255', x, 2.83, 1.24, 1.83, 0.6, 1.34);
    drum(hatch, paper, x, 3.13, 1.24, 1.96, 0.12, 1.46);
    drum(hatch, '#e26932', x, 3.205, 1.24, 1.72, 0.04, 1.21);
    for (let j = 0; j < 2; j++) {
      const steam = ring(hatch, '#ffe6b8', x, 3.65, 1.24, 0.27, 0.045);
      cue.push((t) => {
        const f = t * 0.63 + j / 2 + i * 0.37;
        steam.position.y = 3.3 + (f - Math.floor(f)) * 0.87;
        steam.position.x = x + 0.21 * Math.sin(f * tau);
      });
    }
  }
  marquee(hatch, 'LUNCH', 'ALMUERZO', paper, '#a12a49', 0, 5.91, 0.88, 6.83, 0.97);
  // On the near side, align the low loading kerb and cafeteria trays with the
  // bus and lunch worker, keeping the view of both clear from the stands.
  const stop = pivot(root, -w - 1.87, 0, 10.4);
  box(stop, ink, 0, 0.02, 0, 2.92, 0.42, 4.27);
  for (let i = -3; i <= 3; i++) box(stop, brass, 0, 0.25, 0.53 * i, 2.61, 0.06, 0.25).rotation.y = -0.14;
  const ledge = pivot(root, w + 1.94, 0, 3);
  box(ledge, '#6b8792', 0, 0.02, 0, 3.01, 0.38, 4.75);
  box(ledge, paper, -1.34, 0.19, 0, 0.35, 0.17, 4.83);
  for (let i = -1; i <= 1; i++) {
    box(ledge, '#37495e', 0, 0.23, 1.5 * i, 2.14, 0.085, 1.35);
    drum(ledge, paper, -0.31, 0.32, 1.5 * i, 1.27, 0.18, 1.27);
    drum(ledge, i === 0 ? '#d78247' : '#70ac5d', -0.31, 0.43, 1.5 * i, 1.06, 0.08, 1.06);
    box(ledge, skyglass, 0.74, 0.34, 1.5 * i, 0.13, 0.11, 0.88);
    s.oval(ledge, paper, 0.74, 0.34, 1.5 * i - 0.29, 0.37, 0.17, 0.49);
  }
  for (const d of sides) {
    const gen = pivot(root, d * 12, 0, -7);
    gen.rotation.y = -d * 1.13;
    box(gen, '#426378', 0, 1.55, 0, 6.12, 3.32, 1.18);
    for (let i = -1; i <= 1; i++) {
      bezel(gen, ink, i * 1.9, 1.74, 0.68, 0.81, 0.16);
      const fan = pivot(gen, i * 1.9, 1.74, 0.76);
      for (let j = 0; j < 3; j++) box(fan, '#88adc0', 0, 0, 0, 1.44, 0.31, 0.19).rotation.z = (j * pi) / 3;
      cue.push((t) => {
        fan.rotation.z = t * 1.48 + d * i;
      });
    }
  }
}

export function hand(s, w, l) {
  const { root, pivot, spar, box, drum, oval, ring, bezel, marquee, cue } = s;
  // The entire floor hangs from the striped trapeze poles. A safety net catches the court.
  for (let i = -11; i <= 11; i++) box(root, '#f0ba91', i, -1.21, 0, 0.09, 0.12, 2 * l + 5.2);
  for (let i = -16; i <= 16; i++) box(root, '#e4a986', 0, -1.24, i, 23.76, 0.12, 0.09);
  for (const d of sides) {
    box(root, ink, d * 11.68, -0.92, 0, 0.43, 0.88, 2 * l + 6.32);
    box(root, ink, 0, -0.92, d * (l + 2.71), 23.94, 0.88, 0.42);
    box(root, brass, d * 11.68, -0.47, 0, 0.47, 0.12, 2 * l + 6.32);
    box(root, brass, 0, -0.45, d * (l + 2.71), 23.94, 0.12, 0.42);
  }
  const rear = pivot(root, 0, 0, -l - 3.1);
  for (const d of sides) {
    for (let i = 0; i < 12; i++) drum(rear, i % 2 ? red : paper, d * 11.52, i - 0.45, 0, 0.87, 1.01, 0.87);
    oval(rear, brass, d * 11.52, 11.59, 0, 1.42, 1.43, 1.42);
    // Linked wrists over the void, each glove suspended on a real pivot.
    const wrist = pivot(rear, d * 6.29, 10.29, 0);
    box(wrist, ink, 0, -1.81, 0, 0.15, 3.72, 0.16);
    drum(wrist, d < 0 ? '#f75b60' : '#2488b4', 0, -4.42, 0, 1.64, 1.62, 1.73);
    drum(wrist, brass, 0, -5.17, 0, 2.04, 0.38, 2.05);
    const mitt = pivot(wrist, 0, -6.54, 0);
    oval(mitt, paper, 0, 0, 0, 2.84, 2.84, 1.61);
    for (let i = 0; i < 4; i++) oval(mitt, paper, (i - 1.5) * 0.68, -1.14, 0.4, 0.83, 1.75, 1.33);
    oval(mitt, paper, -d * 1.29, 0.09, 0.69, 1.11, 1.92, 1.13).rotation.z = d * 0.75;
    for (const dx of [-0.6, 0, 0.6]) spar(mitt, ink, dx, 0.62, dx * 0.84, -0.21, 0.84, 0.12, 0.09);
    cue.push((t) => {
      wrist.rotation.z = -d * (0.39 + 0.105 * Math.sin(t * 1.44));
    });
    const links = pivot(rear, d * 1.04, 3.28, 0);
    bezel(links, brass, 0, 0, 0, 1.62, 0.22);
    links.rotation.y = d * 0.48;
    // Let the pair of brass links rise with the swinging hands.
    cue.push((t) => {
      const a = 0.39 + 0.105 * Math.sin(t * 1.44);
      links.position.y = 3.28 + 6.54 * (Math.cos(0.39) - Math.cos(a));
      links.position.x = d * (1.04 + 0.21 * Math.cos(t * 1.44));
    });
    for (const level of [0, 1]) {
      const float = pivot(root, d * 16.32, level * 4.1 + 0.76, level ? -8 : -19);
      const color = d === 1 ? '#744184' : '#b83c67';
      oval(float, color, 0, 0, 0, 4, 4.41, 4);
      oval(float, paper, 0, 0, 0, 4.18, 3.55, 2.27);
      oval(float, brass, 0, 0, 0, 1.16, 4.68, 4.13);
      ring(float, ink, 0, -2.02, 0, 1.31, 0.13);
      for (const sign of sides) spar(float, ink, sign * 1.22, -2.02, sign * 0.67, -3.5, 0, 0.09);
      box(float, '#8e4b45', 0, -3.86, 0, 1.61, 0.96, 1.41);
      cue.push((t) => {
        float.position.y = level * 4.1 + 0.76 + d * 0.58 * Math.sin(t * 0.85 + level);
      });
    }
    for (let n = 0; n < 4; n++) {
      const cloud = pivot(root, d * (13 + n * 8), 2 + n * 0.3, -24 - n * 3.4);
      for (let i = -1; i <= 1; i++) oval(cloud, '#ffe0c4', i * 2.4, i ? -0.46 : 0, 0, 4.84, i ? 1.73 : 3.34, 2.94);
    }
  }
  box(rear, '#4a3051', 0, 10.28, 0, 25.63, 0.46, 0.66);
  for (const d of sides) drum(rear, brass, 3.27 * d, 9.95, 0.24, 0.14, 0.89, 0.14);
  marquee(rear, 'CATCH ME', '¡ATRÁPAME!', ink, brass, 0, 8.91, 0.41, 8.92, 1.86);
}

function projector(s, p) {
  const { box, panel, bezel, drum, spar, pivot, cue } = s;
  box(p, ink, 0, 2.96, 0, 3.81, 2.17, 1.42);
  box(p, '#495175', 0, 2.96, 0.72, 3.46, 1.81, 0.09);
  for (const d of sides) {
    spar(p, ink, 0, 2.14, d * 1.32, 0, 0, 0.28);
    const reel = pivot(p, d * 1.26, 5.06, 0);
    panel(reel, brass, 0, 0, 0, 2.46, 0.49);
    bezel(reel, '#b25235', 0, 0, 0.25, 1.19, 0.09);
    panel(reel, ink, 0, 0, 0.25, 0.47, 0.14);
    for (let i = 0; i < 5; i++)
      panel(reel, ink, 0.67 * Math.sin((i * tau) / 5), 0.67 * Math.cos((i * tau) / 5), 0.26, 0.46, 0.04);
    cue.push((t) => {
      reel.rotation.z = d * 0.94 * t;
    });
  }
  drum(p, ink, 0, 2.94, -0.58, 1.78, 3.73, 1.78).rotation.x = pi / 2;
  bezel(p, '#a5b8d3', 0, 2.94, 1.31, 0.83, 0.19);
  panel(p, skyglass, 0, 2.94, 1.41, 1.52, 0.16);
  panel(p, paper, -0.26, 3.22, 1.54, 0.36, 0.06);
}

export function light(s, w, l) {
  const { root, pivot, box, spar, marquee, bulbs, star, curtains, cue } = s;
  apron(s, '#562342', l, 12.9);
  const rear = pivot(root, 0, 0, -l - 4.62);
  box(rear, '#341c44', 0, 4.5, -1.17, 39, 11, 1.38);
  for (const d of sides) {
    const wing = pivot(rear, d * 10.24, 0, 0.5);
    wing.rotation.y = -d * 0.24;
    curtains(wing, 0, 0, 0, 6.4, 10.71, '#6b193e', '#ae2845');
    projector(s, pivot(wing, 0, 0, 2.03));
    star(wing, brass, 0, 8.32, 0.81, 1.75);
    const rack = pivot(root, d * 12.51, 0, -8.85);
    rack.rotation.y = -d * 1.37;
    box(rack, ink, 0, 0.33, 0, 16.1, 0.71, 0.49);
    for (const x of [-6, 6]) {
      for (const side of sides) box(rack, '#6c708d', x + side * 0.58, 3.36, 0, 0.11, 6.72, 0.19);
      for (let i = 0; i < 6; i++) {
        const flip = i % 2 ? 0.57 : -0.57;
        spar(rack, '#8895a8', x + flip, i, x - flip, i + 1, 0, 0.13);
      }
    }
    box(rack, ink, 0, 6.48, 0, 14, 0.59, 0.93);
    bulbs(rack, '#ffc984', 0, 6.47, 0.49, 13.23, 11, 0.28);
    for (let i = 0; i < 8; i++) {
      const x = d * (w + 1.8);
      box(root, ink, x, -0.03, 0.73 + i * 1.74, 1.72, 0.42, 1.55);
      box(root, brass, x, 0.19, 0.73 + i * 1.74, 1.47, 0.04, 1.24);
    }
  }
  const board = pivot(rear, 0, 1, 0);
  box(board, ink, 0, 2.14, 0, 11.11, 5, 0.83);
  box(board, paper, 0, 3.71, 0.52, 10.38, 0.96, 0.19);
  const flap = pivot(board, -5.21, 4.74, 0);
  box(flap, paper, 5.21, 0, 0, 11, 0.91, 0.85);
  for (let i = 0; i < 7; i++) {
    box(flap, ink, i * 1.51 + 0.75, 0, 0.47, 0.68, 0.89, 0.12).rotation.z = -0.52;
    box(board, ink, i * 1.51 - 4.46, 3.73, 0.65, 0.68, 0.85, 0.11).rotation.z = 0.52;
  }
  cue.push((t) => {
    flap.rotation.z = 0.09 + 0.24 * Math.pow(Math.sin(t * 0.71), 4);
  });
  marquee(rear, 'ON AIR', 'AL AIRE', paper, red, 0, 2.28, 0.69, 8.93, 1.83);
  bulbs(rear, brass, 0, 0.84, 0.79, 9.91, 12);
}

function cog(s, p, x, y, z, r, direction, teeth) {
  const { pivot, box, bezel, panel, cue } = s;
  const gear = pivot(p, x, y, z);
  bezel(gear, brass, 0, 0, 0, r * 0.83, 0.17 * r);
  panel(gear, '#a15741', 0, 0, 0, 0.73 * r, 0.43);
  panel(gear, '#ffda8d', 0, 0, 0.18, 0.41 * r, 0.29);
  for (let i = 0; i < 3; i++) box(gear, brass, 0, 0, 0, r * 1.68, r * 0.19, 0.26).rotation.z = (i * pi) / 3;
  for (let i = 0; i < teeth; i++) {
    const angle = (i * tau) / teeth;
    box(gear, brass, r * Math.cos(angle), r * Math.sin(angle), 0, 0.34 * r, 0.24 * r, 0.25).rotation.z = angle;
  }
  cue.push((t) => {
    gear.rotation.z = (direction * t * 1.13) / r;
  });
}

export function buzzer(s, w, l) {
  const { root, pivot, box, bezel, panel, marquee, pier, cue } = s;
  apron(s, '#203152', l, 12.4);
  const rear = pivot(root, 0, 0, -l - 4.44);
  for (let i = -9; i <= 9; i++) {
    const h = 4 + ((Math.abs(i) * 7) % 5);
    box(rear, '#26637e', 3.1 * i, h / 2, -3.75, 3.14, h, 2.68);
    for (const d of sides) box(rear, brass, i * 3.1 + d * 0.68, h - 0.93, -2.39, 0.68, 0.77, 0.17);
  }
  box(rear, ink, 0, 4, -1.18, 12.48, 10.21, 1.53);
  for (const d of sides) {
    pier(rear, d * 5.85, 0, 0.23, 9.11, '#237685');
    const bank = pivot(rear, d * 10.04, 0, -0.12);
    box(bank, '#232240', 0, 3.56, -0.36, 7.31, 8.04, 0.73);
    cog(s, bank, -d * 1.14, 4.58, 0.41, 2.09, d, 14);
    cog(s, bank, d * 1.8, 2.45, 0.51, 1.31, -d, 10);
    const weight = pivot(root, d * 12.37, 0, -7.5);
    weight.rotation.y = (-d * pi) / 2;
    box(weight, ink, 0, 3.32, -0.34, 5.52, 7.19, 0.56);
    box(weight, '#315589', 0, 3.56, 0, 4.47, 6.67, 0.21);
    const swing = pivot(weight, 0, 6.55, 0.3);
    box(swing, brass, 0, -2.54, 0, 0.13, 4.85, 0.26);
    panel(swing, brass, 0, -4.97, 0, 1.67, 0.47);
    panel(swing, paper, 0, -4.97, 0.26, 1.18, 0.12);
    cue.push((t) => {
      swing.rotation.z = 0.28 * d * Math.sin(3.14 * t);
    });
    for (let j = 0; j < 12; j++) {
      box(root, j % 3 ? paper : brass, d * (w + 1.21), 0.005, j * 1.15, j % 3 ? 0.7 : 1.6, 0.28, 0.16);
    }
  }
  bezel(rear, '#a56843', 0, 5.43, 0.16, 3.49, 0.42);
  panel(rear, '#eee2bb', 0, 5.43, 0.28, 6.9, 0.53);
  bezel(rear, brass, 0, 5.43, 0.51, 3.37, 0.21);
  const dial = pivot(rear, 0, 5.43, 0.64);
  for (let i = 0; i < 24; i++) {
    const mark = pivot(dial);
    mark.rotation.z = (i * tau) / 24;
    box(mark, ink, 0, 2.81, 0, i % 6 ? 0.14 : 0.28, i % 6 ? 0.28 : 0.64, 0.13);
  }
  const hands = [pivot(dial, 0, 0, 0.17), pivot(dial, 0, 0, 0.34)];
  box(hands[0], ink, 0, 0.83, 0, 0.29, 2.08, 0.14);
  box(hands[1], red, 0, 1.12, 0, 0.17, 2.98, 0.15);
  panel(dial, brass, 0, 0, 0.52, 0.71, 0.24);
  cue.push((t) => {
    hands[0].rotation.z = -1.72 - t * 0.073;
    hands[1].rotation.z = 0.59 - t * 0.86;
  });
  marquee(rear, '0.9', '0.9', brass, ink, 0, 1.23, 1.23, 3.74, 1.3);
}
