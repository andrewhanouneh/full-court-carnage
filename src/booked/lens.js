import { bounds, clamp, distance, side, closest } from './floor.js';
import { Trial, ready, beat, scatter, fraction, choose } from './trials.js';

export class Lens extends Trial {
  constructor(s) {
    super(s, 3, 'Team photographs', 'Fotos del equipo');
    this.a = s.q.lens = {
      pleats: 0,
      bulbs: 0,
      mode: 'open',
      start: 0,
      from: 7.5,
      to: 7.5,
      shutter: [
        { x: -5.65, z: 0 },
        { x: 5.65, z: 0 },
      ],
      working: -1,
      press: 0,
      flash: 0,
      charge: 0,
      photo: 0,
      snap: -1,
    };
  }
  miss(p, b, blocked) {
    const { s, a } = this,
      q = s.q;
    if (blocked || a.mode !== 'open' || a.pleats === 3 || Math.abs(b.x - s.hoop(b.team).x) > 1.62) return;
    a.pleats++;
    a.bulbs = a.pleats;
    Object.assign(a, { from: q.l, to: 7.5 + 3 * a.pleats, start: q.t, mode: 'stretch' });
    s.note('Brick! Another fold opens.', '¡Ladrillo! Se abre otro pliegue.', 1.48);
  }
  snap(p) {
    const { s, a } = this,
      q = s.q;
    Object.assign(a, { start: q.t, mode: 'brace', snap: p.id, working: -1, press: 0, from: q.l, to: 7.5 });
    s.note('Ribs bending. Jump now!', '¡Salta cuando se doble!', 0.77);
  }
  made(p) {
    const { s, a } = this,
      q = s.q;
    if (q.zed && a.photo >= q.t) {
      a.photo = 0;
      s.flash(p.x, 2, p.z, '#ffe683', 'save');
      this.advance();
    }
  }
  action(p, c) {
    const { s, a } = this,
      q = s.q;
    if (p.ghost) return;
    const lever = closest(p, a.shutter);
    if (a.mode === 'open' && a.pleats && distance(p, lever) < 1.65 && (c.hold || c.act)) {
      if (a.working < 0 || a.working === p.id) {
        a.working = p.id;
        a.touched = q.t;
        a.press = Math.min(1, a.press + s.delta / 0.38);
        if (a.press >= 1) this.snap(p);
      }
      if (a.mode === 'open') s.pose(p, 'pass', 0.25);
      return true;
    }
    if (ready(q, p, c) && s.owner() === p) {
      const hoop = s.hoop(p.team);
      s.shoot(p, { x: hoop.x + (p.x > 0 ? -0.88 : 0.88) });
      return true;
    }
  }
  step() {
    const { s, a } = this,
      q = s.q;
    if (a.working >= 0 && q.t > a.touched + 0.08) {
      a.press = 0;
      a.working = -1;
    }
    if (a.mode === 'open') return;
    if (a.mode === 'brace') {
      if (q.t < a.start + 0.79) return;
      a.charge = a.bulbs;
      a.flash = q.t + 0.72;
      a.photo = q.t + 4.6 + a.charge * 1.6;
      if (q.zed) {
        const click = q.crew[a.snap];
        if (a.charge === 3) {
          scatter(s, { x: 0, z: 0 }, 40, 16, true);
          for (const p of s.players()) if (p.ghost) s.revive(p, 1);
        } else if (click) {
          // With one bulb the flash is strongest over a downed friend.
          const help = closest(
            click,
            s.players().filter((p) => p.ghost),
          );
          const target = help || click;
          scatter(s, target, 3.6 * a.charge, 15, true);
          if (help) s.revive(help);
          s.flash(target.x, 2, target.z, '#fff199', 'save');
        }
      }
      for (const p of s.players()) {
        if (!p.ghost && p.y > 0.2) {
          const rim = s.hoop(p.team);
          p.vz = clamp(((7.5 - 2.26) * side(p.team) - p.z) / 0.52, -39, 39);
          p.vx = (rim.x - p.x) * 1.65;
          p.vy = 5.5;
          p.slide = q.t + 0.57;
          s.pose(p, 'slam', 0.74);
        }
      }
      s.note(
        q.zed ? 'Smile! Make a basket!' : 'Hold still for the photo!',
        q.zed ? '¡Sonríe y anota!' : '¡No se muevan!',
        1.6,
      );
      a.mode = 'squeeze';
      a.start = q.t;
      a.bulbs = a.pleats = 0;
    }
    const f = fraction(q.t, a.start, a.mode === 'stretch' ? 0.53 : 0.61);
    q.l = a.from + (a.to - a.from) * (f * f * (3 - 2 * f));
    for (const p of [...s.players(), ...q.foes]) bounds(p, q);
    if (f >= 1) a.mode = 'open';
  }
  bot(p, c) {
    const { s, a } = this,
      q = s.q,
      lever = closest(p, a.shutter);
    if (a.mode === 'brace') {
      c.jump = q.t > a.start + 0.32;
      return;
    }
    if (a.mode !== 'open' || p.ghost || a.photo > q.t) return;
    if (s.owner() === p && a.pleats < 3 && (q.zed || p.profile % 3 === 0) && q.t - p.ballAt > 0.58) {
      c.trick = true;
      c.pass = false;
    } else if (
      a.pleats &&
      (a.pleats === 3 || s.players().some((p) => p.ghost) || (!q.zed && p.id % 2 === 0)) &&
      p !== s.owner()
    ) {
      s.steer(c, lever, p, 0.59);
      c.hold = distance(p, lever) < 1.48;
      c.act = c.hold && beat(q, p, 0.68);
      c.shoot = false;
    }
  }
}
export function lensHint(q, p, es) {
  const a = q.lens;
  if (a.mode === 'brace') return choose(es, 'Jump before the shutter snaps!', '¡Salta antes de la foto!');
  if (a.photo > q.t) return choose(es, 'Finish the shot!  ', '¡Encesta!  ') + (a.photo - q.t).toFixed(1) + 's';
  if (a.pleats && (p.id !== q.ball.owner || a.pleats === 3))
    return choose(
      es,
      'Hold Play on a shutter. Jump as it folds.',
      'Mantén Jugada en el disparador. Salta al cerrarse.',
    );
  return choose(es, 'Trick to brick it. Stretch the court.', 'Truco para fallar y estirar la cancha.');
}
