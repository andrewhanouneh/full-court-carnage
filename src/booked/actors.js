import { starter } from './roster.js';
import { walker } from './deadball.js';
import { mascot } from './mascot.js';
import { referee } from './whistle.js';
import { bossProps } from './bookedBossProps.js';
import { basketball, flat, foot, put } from './equipment.js';
import { colors, clamp, distance } from './floor.js';

import { brass, paper, mint, red, sides, pi } from './bookedStudio.js';

function skate(k, parent, p) {
  const root = k.group(parent);
  const actor = starter(k, root, p.team, p.id);
  const pad = foot(k, root, colors[p.team], 0.65);
  const ring = flat(k, root, brass, 0.89, 0.098, 0.108);
  const halo = k.group(root);
  flat(k, halo, paper, 0.45, 0.074, 2.2);
  const cone = k.group(root);
  for (const d of sides) k.box(cone, paper, 0.14 * d, 0, 0, 0.37, 0.16, 0.15).rotation.z = 0.56 * d;
  const shadow = k.shadow(root, 1.55, 0.96);
  return {
    root,
    draw(t, q, v, me) {
      root.visible = true;
      root.position.set(v.x, 0, v.z);
      actor.root.position.y = v.y;
      actor.root.rotation.y = v.face;
      pad.visible = !v.ghost;
      halo.visible = v.ghost;
      halo.position.y = v.y;
      ring.visible = me.id === v.id;
      shadow.visible = !v.ghost;
      shadow.scale.setScalar(1 - 0.076 * Math.min(v.y, 5));
      cone.visible = me.id === v.id;
      cone.position.y = v.y + 2.6 + 0.09 * Math.sin(t * 3.1);
      const speed = Math.hypot(v.vx, v.vz);
      const phase = v.ghost
        ? 'ghost'
        : v.braced > q.t
          ? 'brace'
          : v.stun > q.t
            ? 'stagger'
            : v.until > q.t
              ? v.pose
              : v.id === q.ball.owner
                ? 'dribble'
                : speed > 0.4
                  ? 'run'
                  : 'idle';
      const u = v.until > q.t ? clamp(1 - (v.until - q.t) / v.span, 0, 1) : (t * 1.3) % 1;
      const last = q.gym?.last;
      if (q.finished && last?.runner === v.id && last.pick === 1 && (q.after || 0) < 0.82) {
        const travel = clamp((q.after || 0) / 0.82, 0, 1);
        actor.root.position.y += 1.56 * Math.sin(travel * pi);
        actor.pose(t, { phase: 'slam', fraction: travel, stride: v.stride, speed });
      } else actor.pose(t, { phase, fraction: u, stride: v.stride, speed });
    },
  };
}
function undead(k, parent, i) {
  const root = k.group(parent),
    a = walker(k, root, (i % 5) + 1);
  const shadow = k.shadow(root, 1.36, 1.08);
  const stripe = flat(k, root, '#8642a2', 0.55, 0.07, 0.081);
  const charged = flat(k, root, red, 0.84, 0.103, 0.105);
  return {
    root,
    draw(t, q, v, phase, chargedUp = false, hands = true, f = 0) {
      root.visible = true;
      root.position.set(v.x, 0, v.z);
      a.root.position.y = v.y;
      a.root.rotation.y = v.face;
      charged.visible = chargedUp;
      stripe.visible = !chargedUp && !v.benched;
      shadow.scale.setScalar(1 - 0.088 * Math.min(v.y, 5));
      const speed = v.vx == null ? 3.8 : Math.hypot(v.vx, v.vz);
      a.pose(t, {
        phase: phase || (v.slide > q.t ? 'slide' : v.stun > q.t ? 'stagger' : speed > 0.31 ? 'run' : 'idle'),
        stride: t * (4 + speed) + i * 2.15,
        speed,
        fraction: f || (t + i * 0.37) % 1,
        hands,
        plate: v.plate,
      });
    },
  };
}

function chalkPaths(k, parent) {
  const root = k.group(parent);
  const pieces = Array.from({ length: 18 }, () => {
    const pivot = k.group(root);
    const path = k.box(pivot, paper, 0, 0.108, 0, 0.073, 0.019, 1);
    const spot = flat(k, pivot, paper, 0.235, 0.07, 0.117);
    const tips = sides.map((d) => {
      const bar = k.box(pivot, paper, 0.125 * d, 0.118, 0, 0.094, 0.031, 0.46);
      bar.rotation.y = d * 0.58;
      return bar;
    });
    return { pivot, path, tips, spot };
  });
  return (b) => {
    const visible = !!b.arrows && !b.free;
    root.visible = visible;
    if (!visible) return;
    pieces.forEach(({ pivot, path, tips, spot }, i) => {
      const v = b.arrows[i],
        from = b.arrows[i - 1];
      pivot.visible = !!(from && v);
      if (!pivot.visible) return;
      const tint = k.tint(i === b.chalk ? brass : i === b.changed ? mint : paper);
      const len = distance(v, from);
      pivot.position.set(v.x, 0, v.z);
      pivot.rotation.y = Math.atan2(v.x - from.x, v.z - from.z);
      path.scale.z = Math.max(0.01, len);
      path.position.z = -len * 0.5;
      path.tint = tint;
      spot.children[0].tint = tint;
      for (const tip of tips) {
        tip.visible = len > 0.7;
        tip.position.z = -0.36;
        tip.tint = tint;
      }
    });
  };
}
function matchHeart(k, parent) {
  const root = k.group(parent),
    pulse = k.group(root);
  for (const d of sides) {
    k.oval(pulse, '#942146', 0.16 * d, 0, -0.04, 0.48, 0.69, 0.34).rotation.z = -d * 0.6;
    k.oval(pulse, '#fe254d', 0.16 * d, 0.04, 0.08, 0.45, 0.64, 0.33).rotation.z = -d * 0.6;
    k.oval(pulse, '#ffb8ac', 0.19 * d, 0.18, 0.232, 0.093, 0.11, 0.05);
  }
  const cord = k.group(root);
  k.ring(cord, paper, 0, 0, -0.18, 0.57, 0.035).rotation.x = pi * 0.5;
  root.rotation.x = -0.95;
  return {
    root,
    pose(t, h) {
      root.position.set(h.x, h.y + 0.31, h.z + 0.07);
      const bounce = Math.max(0, Math.sin(t * 9.7)) ** 5;
      pulse.scale.setScalar(1.21 + bounce * 0.27);
      cord.scale.setScalar(1.04 + bounce * 0.37);
    },
  };
}
function brightSleeve(k, parent) {
  const root = k.group(parent);
  k.tube(root, '#ff8129', 0, -0.26, 0, 0.22, 0.63, 0.24);
  k.tube(root, '#fff76d', 0, -0.04, 0, 0.266, 0.17, 0.266);
  k.oval(root, mint, 0, 0.13, 0, 0.36, 0.33, 0.28);
  for (let i = -1; i < 2; i++) k.tube(root, mint, 0.12 * i, 0.31, 0, 0.104, 0.27, 0.097).rotation.z = -i * 0.19;
  k.oval(root, mint, 0.22, 0.136, 0, 0.16, 0.27, 0.142).rotation.z = -0.85;
  return root;
}

function bossCast(k, parent, kind, es) {
  const root = k.group(parent);
  const props = bossProps(k, root, kind, es);
  const lead = kind === 'ear' ? mascot(k, root) : kind === 'ref' ? referee(k, root) : null;
  const shadows = lead ? k.shadow(root, 2.1, 1.6) : null;
  const heart = kind === 'heart' ? matchHeart(k, root) : null;
  const lines = kind === 'chalk' ? chalkPaths(k, root) : null;
  const arm = brightSleeve(k, root);
  const mark = foot(k, root, brass, 0.72);
  const dead = Array.from({ length: 5 }, (_, i) => undead(k, root, i));
  return (t, q) => {
    const b = q.boss;
    root.visible = !!b;
    if (!b) return;
    props.pose(t, q);
    if (lines) lines(b);
    put(arm, !b.free && b.arm);
    arm.rotation.set(-0.34 + 0.17 * Math.sin(t * 4), 0, -0.65 + 0.39 * Math.sin(t * 3));
    mark.visible = !!(b.mark && !b.free && kind !== 'ref');
    if (mark.visible) mark.position.set(b.mark.x, 0, b.mark.z);
    if (heart) {
      heart.root.visible = !!b.heart && !b.free;
      if (heart.root.visible) heart.pose(t, b.heart);
    }
    if (lead) {
      const prop = b.ref || b.mascot;
      put(lead.root, !b.free && prop);
      shadows.visible = lead.root.visible;
      if (lead.root.visible) {
        shadows.position.set(prop.x, 0.069, prop.z);
        lead.root.rotation.y = prop.face;
        lead.pose(t, prop);
      }
    }
    dead.forEach((d, i) => {
      const f = b.free;
      const v = f ? (i === 4 ? f.shooter : f.line[i]) : b.starters?.[i];
      d.root.visible = !!v;
      if (!v) return;
      const guard = b.heart?.guard === v.id && b.heart.mode === 'held';
      const thrower = b.crown?.guard === v.id && b.crown.mode === 'held';
      const phase = f
        ? i === 4 && f.phase === 'line'
          ? 'throw'
          : 'idle'
        : v.benched
          ? 'stagger'
          : guard
            ? 'guard'
            : thrower
              ? 'throw'
              : b.flight?.exit === i
                ? 'catch'
                : b.phase === 'rush'
                  ? 'run'
                  : kind === 'chalk' && b.phase === 'play'
                    ? 'run'
                    : 'idle';
      d.draw(t, q, v, phase, !f && guard, !(f?.hands && i === 4), f?.fraction ?? b.fraction);
    });
  };
}
export function cast(k, parent, kind, es) {
  const root = k.group(parent),
    players = [],
    foes = [];
  const main = basketball(k, root, kind === 'stilt');
  const ballShadow = k.shadow(root, 0.66, 0.47);
  const boss = ['heart', 'ref', 'ear', 'foul', 'chalk'].includes(kind) ? bossCast(k, root, kind, es) : null;
  return (t, q, me) => {
    for (const item of players) if (item) item.root.visible = false;
    for (const v of Object.values(q.crew)) {
      if (v.left || v.down !== me.down) continue;
      const actor = (players[v.id] ??= skate(k, root, v));
      actor.draw(t, q, v, me);
    }
    const showHorde = !q.gym || me.down;
    let n = 0;
    if (showHorde)
      for (const v of q.foes) {
        if (v.hiding > q.t) continue;
        const item = (foes[n] ??= undead(k, root, n));
        item.draw(t, q, v);
        n++;
      }
    for (; n < foes.length; n++) foes[n].root.visible = false;
    const b = q.ball;
    const onStage =
      b.y > -0.45 &&
      (!q.gym || (me.down ? !!q.gym.drop : !q.gym.drop)) &&
      !(q.kind === 'ear' && !q.boss.free && q.boss.phase === 'five');
    ballShadow.visible = main.root.visible = onStage;
    if (onStage) {
      main.pose(t, b, q.boss?.free?.hands);
      main.root.scale.setScalar(b.kind === 'hold' ? 1 : 1.17);
      ballShadow.position.set(b.x, 0.073, b.z);
      ballShadow.scale.setScalar(1 / (1 + Math.max(0, b.y) * 0.075));
    }
    if (boss) boss(t, q);
  };
}
