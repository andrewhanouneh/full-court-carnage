// Procedural overlays in joint-local radians. Ball and hip travel use metres.
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v) + 0;
const smooth = (t, a, b) => {
  const x = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a);
  return x * x * (3 - 2 * x);
};
const bell = (t, a, p, b) => (t <= a || t >= b ? 0 : t < p ? smooth(t, a, p) : 1 - smooth(t, p, b));

export function handlePose(move, phase, sign, out = {}) {
  const res = out && typeof out === 'object' ? out : {};
  const dir = sign < 0 ? -1 : 1;
  const t = phase > 0 ? (phase < 1 ? phase : 1) : 0;
  const m = move === 1 || move === 2 || move === 3 || move === 4 ? move : 0;

  let bank = 0,
    twist = 0,
    lean = 0,
    look = 0,
    dip = 0;
  let armLead = 0,
    armTrail = 0,
    elbowLead = 0,
    elbowTrail = 0;
  let foreLead = 0,
    foreTrail = 0,
    kneeLead = 0,
    kneeTrail = 0;
  let side = 0,
    height = 1.65,
    reach = 0.5;

  if (m === 1 && t > 0 && t < 1) {
    const load = bell(t, 0, 0.14, 0.34),
      fake = bell(t, 0.04, 0.3, 0.62),
      tuck = bell(t, 0.36, 0.68, 1);
    look = dir * (0.24 * bell(t, 0, 0.22, 0.62) - 0.18 * tuck);
    dip = -0.05 * load + 0.032 * fake - 0.14 * tuck;
    lean = -0.05 * fake + 0.24 * tuck;
    bank = dir * (0.07 * fake - 0.16 * tuck);
    twist = dir * (0.14 * fake - 0.26 * tuck);
    kneeLead = 0.16 * load + 0.44 * tuck;
    kneeTrail = 0.12 * load + 0.28 * tuck;
    armLead = -0.78 * fake + 0.34 * tuck;
    armTrail = -0.66 * fake + 0.22 * tuck;
    elbowLead = -0.14 * fake + 0.24 * tuck;
    elbowTrail = 0.26 * fake - 0.1 * tuck;
    foreLead = -0.34 * fake - 0.48 * tuck;
    foreTrail = -0.22 * fake - 0.36 * tuck;
    side = dir * (0.12 * fake + 0.34 * tuck);
    height = 1.65 + 0.47 * fake - 0.46 * tuck;
    reach = 0.5 + 0.08 * fake - 0.16 * tuck;
  } else if (m === 2 && t > 0 && t < 1) {
    const pre = bell(t, 0, 0.25, 0.54),
      mid = bell(t, 0.1, 0.48, 0.86),
      bounce = mid * mid;
    const push = bell(t, 0.12, 0.4, 0.68),
      recv = bell(t, 0.34, 0.58, 0.88),
      post = bell(t, 0.42, 0.72, 1);
    look = dir * (-0.36 * bell(t, 0, 0.18, 0.46) + 0.44 * bell(t, 0.34, 0.62, 0.96));
    dip = -0.18 * bell(t, 0.04, 0.44, 0.94);
    lean = 0.29 * bell(t, 0.06, 0.46, 0.94);
    bank = dir * (0.16 * pre - 0.24 * post);
    twist = dir * (-0.28 * pre + 0.36 * post);
    kneeTrail = 0.54 * bell(t, 0, 0.3, 0.74);
    kneeLead = 0.5 * bell(t, 0.32, 0.66, 1);
    armTrail = 0.74 * push - 0.16 * post;
    armLead = 0.6 * recv - 0.12 * pre;
    elbowTrail = 0.34 * push - 0.12 * post;
    elbowLead = 0.38 * recv + 0.16 * post;
    foreTrail = 0.54 * push - 0.22 * pre;
    foreLead = 0.36 * recv - 0.38 * bell(t, 0.58, 0.78, 1);
    side = dir * (-0.44 * pre + 0.5 * post);
    height = 1.65 - 1.42 * bounce - 0.24 * pre - 0.26 * post;
    reach = 0.5 + 0.14 * bounce - 0.05 * post;
  } else if (m === 3 && t > 0 && t < 1) {
    const jab = bell(t, 0, 0.22, 0.52),
      hop = bell(t, 0.24, 0.46, 0.72),
      gather = bell(t, 0.36, 0.68, 1);
    look = dir * (0.28 * bell(t, 0, 0.16, 0.44) - 0.14 * gather);
    dip = -0.17 * jab + 0.025 * hop - 0.11 * gather;
    lean = 0.29 * jab - 0.08 * gather;
    bank = dir * (-0.2 * jab + 0.18 * gather);
    twist = dir * (0.26 * jab - 0.3 * gather);
    kneeLead = 0.58 * jab + 0.18 * gather;
    kneeTrail = 0.16 * jab + 0.48 * gather;
    armLead = 0.44 * jab - 0.28 * gather;
    armTrail = 0.26 * jab - 0.18 * gather;
    elbowLead = 0.28 * jab - 0.18 * gather;
    elbowTrail = 0.32 * jab + 0.18 * gather;
    foreLead = 0.34 * jab - 0.62 * gather;
    foreTrail = 0.18 * jab - 0.5 * gather;
    side = dir * (0.4 * jab + 0.16 * gather);
    height = 1.65 - 0.52 * jab + 0.14 * gather;
    reach = 0.5 + 0.15 * jab - 0.17 * gather;
  } else if (m === 4 && t > 0 && t < 1) {
    const gaze = bell(t, 0, 0.36, 0.88),
      load = bell(t, 0.04, 0.32, 0.72);
    const pass = bell(t, 0.18, 0.5, 0.84),
      pull = bell(t, 0.52, 0.76, 1);
    look = -dir * 0.76 * gaze;
    dip = -0.12 * load - 0.04 * pull;
    lean = 0.22 * pass + 0.08 * load;
    bank = dir * (0.08 * load - 0.19 * pass);
    twist = dir * (-0.12 * bell(t, 0, 0.2, 0.42) + 0.35 * pass);
    kneeTrail = 0.44 * load;
    kneeLead = 0.36 * pass + 0.18 * pull;
    armLead = -0.16 * pass + 0.18 * pull;
    armTrail = 0.24 * pass + 0.1 * load;
    elbowLead = 0.44 * pass - 0.14 * pull;
    elbowTrail = -0.22 * pass + 0.14 * load;
    foreLead = 0.64 * pass - 0.34 * pull;
    foreTrail = 0.42 * pass - 0.4 * pull;
    side = dir * (0.6 * pass + 0.12 * pull);
    height = 1.65 - 0.18 * pass - 0.14 * pull;
    reach = 0.5 + 0.19 * pass - 0.12 * pull;
  }

  const right = dir > 0;
  res.bank = clamp(bank, -0.27, 0.27);
  res.twist = clamp(twist, -0.43, 0.43);
  res.lean = clamp(lean, -0.33, 0.33);
  res.look = clamp(look, -0.81, 0.81);
  res.armR = clamp(right ? armLead : armTrail, -0.92, 0.92);
  res.armL = clamp(right ? armTrail : armLead, -0.92, 0.92);
  res.elbowR = clamp(right ? elbowLead : elbowTrail, -0.6, 0.6);
  res.elbowL = clamp(-(right ? elbowTrail : elbowLead), -0.6, 0.6);
  res.foreR = clamp(right ? foreLead : foreTrail, -0.78, 0.78);
  res.foreL = clamp(right ? foreTrail : foreLead, -0.78, 0.78);
  res.kneeR = clamp(right ? kneeLead : kneeTrail, 0, 0.65);
  res.kneeL = clamp(right ? kneeTrail : kneeLead, 0, 0.65);
  res.dip = clamp(dip, -0.2, 0.035);
  res.side = clamp(side, -0.68, 0.68);
  res.height = clamp(height, 0.13, 2.18);
  res.reach = clamp(reach, 0.3, 0.72);
  return res;
}
