// Find the first crossing of an expanding circle, including a whole
// pass through the ring between snapshots. Use the height at the crossing,
// not at the end of the step when a jump might have landed.
export function ringContact(x0, z0, h0, x1, z1, h1, r0, r1) {
  const c = x0 * x0 + z0 * z0 - r0 * r0;
  if (c <= 0) return { t: 0, h: h0 };
  const dx = x1 - x0,
    dz = z1 - z0,
    dr = r1 - r0;
  // Squared separation is a*t*t + 2*b*t + c. If both samples
  // are outside, only a minimum inside the step can count.
  const a = dx * dx + dz * dz - dr * dr;
  const b = x0 * dx + z0 * dz - r0 * dr;
  const end = x1 * x1 + z1 * z1 - r1 * r1;
  if (end > 0 && (a <= 0 || b >= 0 || a + b <= 0)) return null;
  if (end === 0 && (a <= 0 || a + b <= 0)) return { t: 1, h: h1 };
  const u = x0 * r1 - x1 * r0,
    v = z0 * r1 - z1 * r0,
    cross = x0 * z1 - x1 * z0;
  const d = u * u + v * v - cross * cross;
  if (end > 0 && d < 0) return null;
  const root = Math.sqrt(Math.max(0, d));
  // The first form also handles a linear sweep (a=0).
  const t = Math.min(1, b < 0 ? c / (root - b) : (b + root) / -a);
  return { t, h: h0 === h1 ? h0 : h0 * (1 - t) + h1 * t };
}
