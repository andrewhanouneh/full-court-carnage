import { group as G, shape as B } from './tour.js';
import { hoop } from './disasterStage.js';
import { mailArt } from './mailArt.js';
import { mailRadius } from './postRun.js';
export function postScene(view, b) {
  const { q, t, add, still } = view;
  const d = q.post;
  if (!d || d.result || q.finished || q.intermission || view.intro) return;
  if (d.gate) {
    add(
      'postOffice',
      d.gate,
      (g) => {
        const icon = G(g);
        const task = mailArt(G, B, icon, d.step);
        const color = d.step ? '#d385ff' : '#3dffd8';
        const track = G(g);
        hoop(track, color, 0, 0.13, 0, mailRadius * 2);
        hoop(track, '#fff5da', 0, 0.135, 0, mailRadius * 2 - 0.27);
        for (let i = 0; i < 10; i++) {
          const z = G(track);
          z.rotation.y = (Math.PI * i) / 5;
          B(z, color, 0, 0.24, mailRadius, 0.36, 0.22, 0.51);
          if (i % 2) B(z, '#fff5da', 0.45, 0.24, mailRadius - 0.035, 0.44, 0.22, 0.48);
        }
        return (s, q, t) => {
          const e = t - q.post.started;
          if (!still) track.rotation.y = t * 0.49;
          icon.rotation.y = s.facing;
          task(t, Math.min(1, Math.max(0, e / 0.8)), still);
        };
      },
      d.step,
      false,
      { facing: Math.atan2(b.x - d.gate.x, b.z - d.gate.z) },
    );
  }
  const x = d.strike;
  if (!x) return;
  add(
    'postStrike',
    x,
    (g) => {
      const crate = G(g);
      const task = mailArt(G, B, crate, 2);
      const rings = G(g),
        charge = G(g);
      hoop(rings, '#ff355f', 0, 0.18, 0, 10.5);
      hoop(rings, '#fff5da', 0, 0.19, 0, 8.8);
      hoop(charge, '#ffce57', 0, 0.2, 0, 10.2);
      const sparks = G(g);
      for (let i = 0; i < 10; i++) {
        const s = G(sparks);
        s.rotation.y = (Math.PI * i) / 5;
        B(s, i % 2 ? '#ff5e89' : '#ffdd81', 0, 0.72, 2.1, 0.48, 1.1, 0.52, 3).rotation.x = 1.1;
      }
      return (s, q, t) => {
        const x = q.post.strike,
          remaining = x.at - t;
        const u = 1 - Math.max(0, Math.min(1, remaining / 3));
        rings.visible = !x.hit;
        charge.visible = !x.hit;
        charge.scale.setScalar(Math.max(0.02, 1 - u));
        sparks.visible = x.hit;
        if (!still) sparks.scale.setScalar(1 + Math.max(0, -remaining) * 1.6);
        crate.position.y = still
          ? 0.9
          : x.blocked
            ? Math.max(0, -remaining) * 13
            : Math.max(0.02, 7.5 * (1 - u * u));
        task(t, u, still);
      };
    },
    x.at,
  );
}
