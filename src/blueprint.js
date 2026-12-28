import { footprint, layouts } from './footprint.js';
import { routes, lanes, names } from './breakaway.js';
import { venues } from './tour.js';

export function blueprint(canvas, i) {
  const g = canvas.getContext('2d'),
    plan = footprint(i),
    [, , accent, base] = venues[i];
  const length = plan.end - plan.start,
    scale = Math.min(228 / length, 108 / plan.width);
  const maxHeight = Math.max(...routes[i].map((r) => r[4]));
  const description = layouts[i] + ' • ' + length.toFixed(0) + ' m long • ' + maxHeight + ' m high';
  canvas.setAttribute('aria-label', description + ' • ' + names[i]);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, 240, 240);
  g.translate(120, 120 - ((plan.start + plan.end) * scale) / 2);
  g.scale(scale, scale);
  g.lineWidth = 3 / scale;
  g.fillStyle = base;
  g.strokeStyle = accent;
  g.beginPath();
  plan.points.forEach(([x, z]) => g.lineTo(x, z));
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#150d33ad';
  g.fillRect(-10, -16, 20, 32);
  g.strokeStyle = '#fff9';
  g.lineWidth = 1.6 / scale;
  g.strokeRect(-10, -16, 20, 32);
  g.beginPath();
  g.arc(0, 0, 3, 0, Math.PI * 2);
  g.stroke();
  for (const [turn, x, z, len] of routes[i]) {
    g.fillStyle = '#ffbf39';
    const w = turn ? len : 1.15,
      h = turn ? 1.15 : len;
    g.fillRect(x - w / 2, z - h / 2, w, h);
  }
  for (const s of [-1, 1]) {
    const z = s * lanes[i];
    g.fillStyle = '#ff3157';
    g.beginPath();
    g.arc(s * (plan.span(z, s).w - 5.15), z, 6 / scale, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    g.fillRect(-1.6, s * 13 - 0.4, 3.2, 0.8);
  }
  return description + ' • ' + names[i];
}
