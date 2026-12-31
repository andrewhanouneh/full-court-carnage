import { group as G, shape as B } from './tour.js';
import { midway } from './midway.js';
import { hoop } from './disasterStage.js';
import { nextGate, radius } from './sideShow.js';
import { dist } from './disasterSpace.js';
const gold = '#ffde7b',
  pink = '#ff71bb',
  bright = '#fff4eb';
export function carnival(view, b) {
  const { q, t, add, still } = view;
  const d = q.dare;
  if (!d || q.finished || q.intermission || view.intro) return;
  const p = nextGate(d, b);
  if (d.won) {
    const w = q.crew[d.leader];
    if (!w) return;
    const winner = add('carnivalStar', w, (g) => {
      const a = G(g, 0, 4.05, 0);
      for (let i = 0; i < 7; i++) {
        const f = G(a);
        f.rotation.y = (2 * Math.PI * i) / 7;
        B(f, i % 2 ? gold : pink, 0, 0.24, 0.62, 0.4, 0.68, 0.49, 3);
      }
      hoop(a, gold, 0, 0, 0, 1.56);
      return (_, q, t) => {
        if (!still) a.rotation.y = t * 3;
      };
    });
    return;
  }
  const current = dist(b, p),
    range = radius(d.kind),
    n = d.steps?.[b.id] ?? d.n;
  const mark = add(
    'dare',
    p,
    (root) => {
      const ring = G(root);
      hoop(ring, pink, 0, 0.12, 0, range * 2);
      hoop(ring, bright, 0, 0.13, 0, range * 2 - 0.18);
      const lights = [];
      for (let i = 0; i < 12; i++) {
        const pivot = G(ring);
        pivot.rotation.y = (i * Math.PI) / 6;
        lights.push(B(pivot, i % 3 ? pink : gold, 0, 0.22, range, 0.36, 0.36, 0.36, 1));
      }
      const mascot = G(root);
      mascot.scale.setScalar(0.69);
      mascot.position.y = 1.44;
      const tick = midway(G, B, mascot, d.kind);
      return (s, q, t) => {
        const ratio = Math.min(1, s.n / q.dare.need);
        tick(t, ratio, s.near, still);
        mascot.position.y = 1.42 + (still ? 0 : Math.sin(t * 3) * 0.13);
        if (!still) ring.rotation.y = t * 0.64;
        for (let i = 0; i < 12; i++) lights[i].scale.y = i < ratio * 12 ? 2.8 : 1;
      };
    },
    d.kind,
    false,
    { n, near: current <= range },
  );
  if (mark) {
    // Stay above the driver's sight line when they enter.
    mark.position.y = current < range * 0.5 ? 0.12 : 0;
  }
  if (d.route.length > 1 && !still) {
    const ghost = d.route[(d.steps?.[b.id] ?? 0) + 1];
    if (ghost)
      add('nextDare', ghost, (g) => {
        hoop(g, bright, 0, 0.17, 0, 2.8);
        hoop(g, pink, 0, 0.14, 0, 3.03);
      });
  }
}
