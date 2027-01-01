import { starter } from './roster.js';
import { nightShift } from './gymcrew.js';
import { photographer } from './paparazzi.js';
import { trophy } from './trophy.js';
import { podium } from './podium.js';
import { clamp } from './floor.js';

export function pictureTime(q) {
  return q.finished ? (q.after || 0) - (q.clock?.parade ? 1.95 : q.gym ? 1.44 : 0.92) : -1;
}
// Pose the actual lineup. The photographer only sees the game scene. Player
// names, messages, remote video, account data and the HUD stay out of frame.
export function ceremony(k, q) {
  const root = k.group(k.root);
  const color = q.winner === 1 ? '#862448' : '#243672';
  k.box(root, color, 0, 6, -6, 80, 32, 0.2);
  k.box(root, '#32142f', 0, -0.12, 4, 80, 0.22, 36);
  for (let i = 0; i < 5; i++) {
    const c = i === 3 ? '#ee9e45' : i === 4 ? '#27224e' : '#422a55';
    k.box(root, c, 0, -0.011 - i * 0.007, 4.6 + i * 0.64, 80, 0.02, 0.59);
    k.box(root, c, 0, 1.1 + i * 0.38, -5.7, 80, 0.22, 0.16);
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const bar = k.group(root, d * (7.46 + i * 0.74), 3, -4.5);
      bar.rotation.z = -d * 0.17;
      k.tube(bar, i % 2 ? '#9d3151' : '#cf3c56', 0, 1.85, 0, 1.34, 25, 1.23);
    }
  }
  const deck = podium(k, root),
    cup = trophy(k, root);
  cup.root.position.set(0, 0.96, 1.11);
  const rescued = !!(q.gym?.seats & 4);
  cup.root.scale.setScalar(rescued ? 0.64 : 0.97);
  const lou = rescued ? nightShift(k, root, 'lou') : null;
  if (lou) {
    lou.root.scale.setScalar(1.39);
    lou.root.position.set(0, 0.96, -0.06);
    const crown = k.group(lou.head, 0, 0.248, 0);
    k.oval(crown, '#ffcd30', 0, 0.045, 0, 0.37, 0.214, 0.33);
    k.oval(crown, '#e55d25', 0, -0.022, 0.121, 0.4, 0.045, 0.3);
    k.oval(crown, '#ffcd30', 0, -0.01, 0.13, 0.39, 0.045, 0.3);
    k.oval(crown, '#d13541', 0, 0.151, 0, 0.054, 0.036, 0.054);
    k.box(crown, '#361c3d', 0, 0.064, 0.166, 0.023, 0.097, 0.016);
    k.box(crown, '#361c3d', 0, 0.015, 0.166, 0.064, 0.015, 0.016);
    k.box(crown, '#361c3d', -0.015, 0.1, 0.166, 0.025, 0.016, 0.016);
  }
  const roster = Object.values(q.crew).filter((v) => !v.left);
  roster.sort((a, b) => Number(q.winners.includes(b.id)) - Number(q.winners.includes(a.id)) || a.id - b.id);
  const spread = Math.min(1.4, 3.96 / Math.ceil(roster.length / 2));
  const players = roster.map((v, i) => {
    const actor = starter(k, root, v.team, v.id),
      side = i % 2 ? 1 : -1,
      row = Math.floor(i / 2);
    const x = (row + 0.92) * spread * side;
    const scale = roster.length > 6 ? 1.04 : 1.16;
    actor.root.scale.setScalar(scale);
    actor.root.position.set(x, 0.96, Math.abs(x) * 0.18 - 0.37);
    actor.root.rotation.y = -side * (0.08 + row * 0.096);
    const shadow = k.shadow(root, 0.98, 0.68);
    shadow.position.set(x, 0.968, actor.root.position.z);
    const won = q.winners.includes(v.id);
    return { v, actor, won, side };
  });
  const press = [-1, 1].map((d) => {
    const cam = photographer(k, root);
    cam.root.position.set(d * 4.82, 0.77, 0.15);
    cam.root.rotation.y = -d * 1.18;
    return cam;
  });
  const confetti = Array.from({ length: 96 }, (_, i) => {
    const color = ['#ffcf44', '#ff5159', '#5cf7c4', '#fff3de', '#afa5ff'][i % 5];
    const piece = k.box(root, color, 0, 0, 0, 0.056, 0.151, 0.018);
    return piece;
  });
  return {
    root,
    players,
    lou,
    pose(t, still) {
      const time = still ? 1.39 : t,
        entry = clamp(time / 0.68, 0, 1);
      deck.pose(time, { entry });
      cup.pose(time, { team: q.winner, entry });
      for (const { v, actor, won, side } of players) {
        const a = time * 4.5 + v.id * 1.7;
        const flight = (a / (2 * Math.PI)) % 1;
        const jump = won ? Math.max(0, 1 - ((flight - 0.24) / 0.24) ** 2) : 0;
        actor.root.position.y = 0.96 + jump * 0.34;
        actor.root.rotation.z = side * 0.086 * jump;
        actor.pose(time + v.id * 0.28, {
          phase: won ? 'cheer' : 'applaud',
          fraction: jump,
        });
      }
      lou?.pose(time, { phase: 'cheer', fraction: entry });
      for (let i = 0; i < 2; i++) {
        const blink = still ? 0 : clamp(1 - Math.abs(time - 1.19 - i * 0.43) * 9.75, 0, 1);
        press[i].pose(time + i * 0.51, { focus: entry, flash: blink });
      }
      for (let i = 0; i < confetti.length; i++) {
        const a = time + i * 19.5;
        const z = i % 5 ? 0.4 : -1;
        const v = confetti[i];
        v.position.set(
          ((i * 3.764) % 13) - 6.5 + Math.sin(a * 1.52) * 0.31,
          6.6 - ((i * 2.763 + time * (1.4 + (i % 5) * 0.35)) % 6.6),
          z - 1.28,
        );
        v.rotation.set(a * 2, a * 3.6, a * 0.7);
      }
    },
  };
}
