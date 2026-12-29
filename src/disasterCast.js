import { duo as estate } from './disasterDuck.js';
import { duo as retail } from './disasterBrain.js';
import { duo as catering } from './disasterCake.js';
import { duo as plumbing } from './disasterKevin.js';
import { group as G, shape as B } from './tour.js';
const ink = '#171832',
  gold = '#ffbe27',
  white = '#fffaec',
  red = '#fb4565',
  aqua = '#62f5de',
  blue = '#426bd5';
export function monster(parent, id) {
  if (id < 8) return [estate, retail, catering, plumbing][id >> 1](parent, id % 2);
  const root = G(parent),
    desk = G(root, 0, 2, 0),
    head = G(desk, 0, 2.35, 0),
    arms = [],
    legs = [],
    reports = [];
  for (const x of [-1, 1]) {
    const leg = G(root, x * 0.88, 1.6, 0);
    B(leg, ink, 0, -0.65, 0, 0.98, 1.38, 1);
    B(leg, '#532f59', 0, -1.29, 0.32, 1.27, 0.56, 1.72, 1);
    legs.push(leg);
    const arm = G(desk, x * 1.62, 1.26, 0);
    B(arm, blue, x * 0.47, -0.58, 0, 0.95, 1.92, 0.97).rotation.z = x * 0.55;
    B(arm, aqua, x * 1.05, -1.36, 0.23, 0.94, 0.9, 1.1, 1);
    if (x < 0) {
      B(arm, red, -1.1, -1.68, 0.95, 1.62, 0.68, 1.4);
      B(arm, ink, -1.1, -2.06, 0.95, 1.84, 0.16, 1.55);
      B(arm, red, -1.1, -0.88, 0.95, 0.6, 1.04, 0.62, 1);
    } else {
      const clip = G(arm, 1.3, -1.08, 0.9);
      clip.rotation.z = -0.25;
      B(clip, gold, 0, 0, 0, 1.43, 2.1, 0.21);
      B(clip, white, 0, 0, 0.15, 1.25, 1.83, 0.09);
      for (let i = 0; i < 4; i++) B(clip, i === 3 ? red : ink, 0, 0.5 - i * 0.34, 0.22, 0.84, 0.09, 0.05);
    }
    arms.push(arm);
    B(head, ink, x * 0.62, 0.16, 1.04, 1.14, 0.92, 0.27);
    B(head, white, x * 0.62, 0.16, 1.2, 0.98, 0.71, 0.18);
    B(head, ink, x * 0.62, 0.14, 1.34, 0.25, 0.4, 0.17, 1);
    B(head, ink, x * 0.61, 0.72, 1.19, 1.12, 0.19, 0.17).rotation.z = x * 0.27;
  }
  B(desk, blue, 0, 0.72, 0, 3.55, 2.3, 2.02);
  B(desk, white, 0, 1.2, 1.06, 1.26, 1.76, 0.16);
  B(desk, red, 0, 0.89, 1.28, 0.48, 1.73, 0.15).rotation.z = 0.17;
  B(desk, '#9e5946', 0, -0.32, 0.4, 4.84, 0.58, 2.92);
  B(desk, gold, 0, -0.32, 1.9, 2.61, 0.42, 0.15);
  B(head, '#74cb99', 0, 0, 0, 2.6, 2.27, 2.3, 1);
  B(head, ink, 0, -0.55, 1.02, 0.94, 0.24, 0.17);
  B(head, white, 0, -0.5, 1.15, 0.74, 0.16, 0.09);
  B(head, '#422853', 0, 0.91, 0, 2.51, 0.61, 2, 1);
  const chart = G(head, 0, 1.03, 0);
  for (let i = 0; i < 7; i++) {
    const row = Math.floor(Math.log2(i + 1)),
      x = (i - 2 ** row + 1 - (2 ** row - 1) * 0.5) * 1.4;
    const card = G(chart, x, 2.6 - row * 1.06, 0);
    B(card, white, 0, 0, 0, 1.1, 0.8, 0.18);
    B(card, i ? blue : red, 0, 0.09, 0.12, 0.52, 0.47, 0.15, 1);
    B(card, ink, 0, -0.23, 0.12, 0.79, 0.08, 0.12);
    if (i) B(card, gold, 0, 0.52, -0.05, 0.07, 0.36, 0.12);
    reports.push(card);
  }
  return {
    root,
    tick(t, p, w, broken) {
      desk.position.y = 2.2 + 0.13 * Math.sin(t * 4);
      head.rotation.y = Math.sin(t * 2) * 0.37;
      head.rotation.x = w * 0.4;
      for (let j = 0; j < 2; j++) {
        legs[j].rotation.x = (j ? 1 : -1) * Math.sin(t * 4) * 0.41;
        arms[j].visible = !(broken & (1 << j));
        arms[j].rotation.x = -0.32 - w * 1.7 + Math.sin(t * 3 + j) * 0.22;
      }
      chart.visible = p > 0;
      chart.rotation.y = Math.sin(t) * 0.31;
      reports.forEach((r, i) => {
        r.visible = i < 2 ** p - 1;
        r.rotation.z = 0.17 * Math.cos(t * 3 + i);
        if (p === 3) r.position.z = Math.sin(t * 5 + i) * 0.5;
      });
    },
  };
}
