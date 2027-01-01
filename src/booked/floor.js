export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const closest = (p, list, score = (v) => distance(p, v)) => {
  let first,
    best = Infinity;
  for (const v of list) {
    const cost = score(v);
    if (cost < best) {
      best = cost;
      first = v;
    }
  }
  return first;
};
export const side = (team) => (team === 0 ? -1 : 1);
export const bounds = (v, q, radius = 0.42) => {
  v.x = clamp(v.x, radius - q.w, q.w - radius);
  v.z = clamp(v.z, radius - q.l, q.l - radius);
};
export const colors = ['#32f3cf', '#ff6546'];
export function toward(a, b) {
  const n = distance(a, b) || 1;
  return { x: (b.x - a.x) / n, z: (b.z - a.z) / n };
}
export function point(x, z, y = 0) {
  return { x, z, y };
}
export function brake(v, target, k) {
  return v + (target - v) * k;
}
export const actions = ['shoot', 'pass', 'act', 'trick', 'jump'];
export const buttons = (c) => actions.reduce((b, k, i) => (c[k] ? b | (1 << i) : b), 0);
export function blank() {
  return {
    x: 0,
    z: 0,
    aimX: 0,
    aimZ: 0,
    shoot: false,
    act: false,
    pass: false,
    trick: false,
    jump: false,
    hold: false,
  };
}
export const gravity = 23;
