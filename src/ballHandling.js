import { handlePose } from './handlePose.js';
import { isBot } from './botKit.js';

// One signed integer while a ball handler is selling a move. Loss of
// possession cancels it on both ends, even if the last phase never arrives.
export function packMove(move) {
  if (!move?.move) return 0;
  return move.sign * (move.move * 128 + Math.round(127 * Math.min(1, Math.max(0, move.phase))));
}
export function readMove(m, code) {
  m.grip = null;
  if (!isBot(m) || !m.hold || m.hp <= 0 || !Number.isInteger(code)) return;
  const n = Math.abs(code),
    move = n >> 7;
  if (n < 128 || n > 639) return;
  const phase = (n & 127) / 127;
  const pose = handlePose(move, phase, Math.sign(code), (m.poseBuffer ??= {}));
  pose.height = Math.max(0.17, pose.height);
  pose.weight = Math.min(1, phase * 6, (1 - phase) * 6);
  m.grip = pose;
}

// The same shoulder and wrist sample drives the ball in the host simulation
// and in the interpolated remote player's reference frame.
export function carryAt(m, out, time) {
  const pose = m.grip;
  const side = pose?.side || 0;
  const dribble = 0.15 + Math.abs(Math.cos(time * 6)) * 1.05;
  const height = pose ? dribble + (pose.height - dribble) * pose.weight : dribble;
  const reach = pose?.reach ?? 0.55;
  const c = Math.cos(m.yaw),
    s = Math.sin(m.yaw);
  out.set(m.pos.x + c * side - s * reach, m.pos.y + height, m.pos.z - s * side - c * reach);
}

// Estimate pressure only from the observations already made by the shooter.
// In particular, don't read controller axes, velocities or invisible targets.
export function pressure(s, t) {
  const p = s.m.pos;
  if (!s.enemy) {
    s.press = null;
    return;
  }
  const gap = Math.hypot(p.x - s.aim.x, p.z - s.aim.z);
  const prev = s.press;
  const closing = prev?.id === s.targetId && t > prev.time ? (prev.gap - gap) / (t - prev.time) : 0;
  s.press = { id: s.targetId, gap, closing: Math.max(-9, Math.min(9, closing)), time: t };
}
function space(coach, p, dx, dz) {
  const probe = (coach.probe ??= p.clone());
  for (let d = 0.4; d < 3.3; d += 0.4) {
    probe.set(p.x + dx * d, p.y, p.z + dz * d);
    if (coach.plan) {
      if (coach.plan.confine(probe, null, 0.55)) return d - 0.4;
      if (
        coach.g.mad?.wild.wall(probe, 0.45) ||
        Math.hypot(probe.x - p.x - dx * d, probe.z - p.z - dz * d) > 0.08
      )
        return d - 0.4;
    } else if (Math.abs(probe.x) > 10.25 || Math.abs(probe.z) > 17) return d - 0.4;
    for (const x of coach.players)
      if (x.pos !== p && x.hp > 0 && Math.hypot(probe.x - x.pos.x, probe.z - x.pos.z) < 0.7) return d - 0.4;
  }
  return 3.6;
}
export function handleStep(coach, s, dt, rim) {
  const { m } = s,
    p = m.pos,
    { clock: t, g } = coach;
  const hold = m.hold && g.ball.holder === m;
  if (!hold && !s.lastHold) return null;
  s.lastHold = hold;
  const seen = s.press && s.noticed <= t && t - s.press.time < 0.6;
  const c = Math.cos(m.ty),
    d = -Math.sin(m.ty);
  const canPass =
    !coach.versus && coach.setPlay?.by === m.id && coach.setPlay?.outlet != null && coach.setPlay.lane > 0.48;
  const ready =
    hold && !s.seat && s.locked <= t && s.blind <= t && s.stun <= t && s.snare <= t && !s.rescueWho;
  const check = ready && seen && s.held < 1.45 && s.press.gap < 6;
  const input = {
    held: hold ? s.held + dt : 0,
    ready,
    requested: !coach.versus && coach.bench.ping?.until > g.t,
    canPass,
    distance: Math.hypot(rim.x - p.x, rim.z - p.z),
    gap: seen ? s.press.gap : Infinity,
    closing: seen ? s.press.closing : 0,
    side: seen ? (s.aim.x - p.x) * c + (s.aim.z - p.z) * d : 0,
    grounded: p.y <= g.floorAt(p.x, p.z, p.y) + 0.09 && Math.abs(m.vel.y) < 1.1,
    left: check ? space(coach, p, -c, -d) : 0,
    right: check ? space(coach, p, c, d) : 0,
  };
  const result = s.handles.step(dt, input);
  if (result.move === 4 && !result.delay && canPass) s.soldPass = true;
  if (!canPass || !ready || input.requested) s.soldPass = false;
  m.handleCode = packMove(result);
  readMove(m, m.handleCode);
  return result.move ? result : null;
}
