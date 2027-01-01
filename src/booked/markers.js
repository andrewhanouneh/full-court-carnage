import { colors, clamp, distance } from './floor.js';
import { profiles } from '../botKit.js';
import { setupHatch } from './bookedGym.js';

const ink = '#20172f',
  paper = '#fff4cb',
  gold = '#ffda51';
export class Markers {
  constructor(canvas, arena, m, es) {
    this.canvas = canvas;
    this.arena = arena;
    this.m = m;
    this.es = es;
    this.ctx = canvas.getContext('2d');
  }
  size(w, h) {
    const c = this.canvas,
      d = Math.min(window.devicePixelRatio || 1, 1.7);
    if (this.w !== w || this.h !== h || d !== this.d) {
      c.width = Math.round(w * d);
      c.height = Math.round(h * d);
      this.ctx.setTransform(d, 0, 0, d, 0, 0);
      this.w = w;
      this.h = h;
      this.d = d;
      this.small = w < 630 || h < 510;
    }
    this.ctx.clearRect(0, 0, w, h);
    this.tags = [];
  }
  text(who, txt, bg = paper, dy = 0, key = false, clipped = false) {
    if (!who || !Number.isFinite(who.x) || !Number.isFinite(who.z)) return;
    let [x, y, z] = this.arena.screen(who, dy);
    if (z >= 1 || z < 0) return;
    const { w, h, ctx: c, small } = this;
    x *= w;
    y *= h;
    const sz = (small ? 10 : 12) + (key ? 2 : 0);
    c.font = '860 ' + sz + 'px system-ui,sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const width = Math.ceil(c.measureText(txt).width) + (small ? 9 : 12),
      height = sz + 7;
    if (!clipped && (y < 0 || y > h || x < 0 || x > w)) return;
    if (clipped && y >= 75 && y < h - 98 && x > 2 && x < w - 2) return;
    const left = width / 2 + 3,
      right = w - width / 2 - 3;
    const X = clamp(x, left, right);
    const Y = clamp(y, small ? 65 : 95, h - (this.m.g.input.touch ? (h < 510 ? 75 : 177) : 96));
    let top = Math.round(Y - height - 4);
    // Move labels out of each other's way. The pin still points at the player.
    for (let step = 0; step < 3; step++) {
      const over = this.tags.find(
        (r) => Math.abs(X - r.x) < (width + r.w) * 0.5 + 2 && Math.abs(top - r.y) < height + 2,
      );
      if (!over) break;
      if (step === 2 && !key) return;
      top = over.y - height - 2;
    }
    if (top < 2) return;
    this.tags.push({ x: X, y: top, w: width });
    const textY = top + height * 0.5;
    if (top + height < y - 7 || Math.abs(X - x) > 7) {
      c.lineWidth = 1.5;
      c.strokeStyle = bg;
      c.beginPath();
      c.moveTo(X, textY);
      c.lineTo(clamp(x, 0, w), clamp(y, 0, h));
      c.stroke();
    }
    c.beginPath();
    c.roundRect(X - width * 0.5, top, width, height, key ? 5 : 4);
    c.fillStyle = bg;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = key ? 2 : 1.4;
    c.stroke();
    c.fillStyle = ink;
    c.fillText(txt, X, textY + 0.5);
  }
  frame(q, me, w, h, time) {
    this.size(w, h);
    const { es, m, small } = this,
      t = (en, other) => (es ? other : en),
      c = this.ctx;
    const { gym: g, boss: b, hand, ball } = q;
    if (q.finished) return;
    const tag = (...a) => this.text(...a);
    const near = (v) => v.down === me.down && !v.left;
    const who = (v) =>
      v === me
        ? t('YOU', 'TÚ')
        : v.bot
          ? small
            ? 'BOT ' + (v.id + 1)
            : 'BOT ' + (profiles[v.profile]?.[0] || v.id + 1)
          : (m.g.net.mates.get(v.id)?.name || t('P', 'J') + (v.id + 1)).slice(0, small ? 7 : 12);
    const players = Object.values(q.crew)
      .filter(near)
      .sort((a, d) => (a === me ? -1 : d === me ? 1 : a.z - d.z));
    for (const v of players) {
      const name = who(v);
      const call = v.called > q.t && !v.ghost ? t(' · HERE', ' · AQUÍ') : '';
      const showHealth = v.ghost || v.hp < 3 || (v === me && q.zed);
      const main = v === me;
      tag(v, name + call, v.ghost ? '#e5cbfa' : main ? gold : colors[v.team], 2.39, main);
      const [nx, ny, nz] = this.arena.screen(v, 0.03);
      if (nz >= 1) continue;
      if (showHealth) {
        const x = nx * w,
          y = ny * h + 8,
          k = small ? 6 : 9;
        c.fillStyle = ink;
        c.fillRect(x - 1.5 * k - 2, y - 1, 3 * k + 3, 6);
        if (v.ghost) {
          c.fillStyle = paper;
          c.fillRect(x - 1.5 * k, y, 3 * k * clamp(v.help / 0.67, 0, 1), 4);
        } else
          for (let i = 0; i < v.hp; i++) {
            c.fillStyle = v.hp === 1 ? '#ff7868' : colors[v.team];
            c.fillRect(x - 1.5 * k + i * k, y, k - 1, 4);
          }
      }
      if (main && v.ready > q.t) {
        c.strokeStyle = gold;
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(nx * w, ny * h, small ? 15 : 20, -Math.PI / 2, Math.PI * (2 * clamp(v.ready - q.t, 0, 1) - 0.5));
        c.stroke();
      }
    }
    if (!me.down) {
      tag(
        { x: q.rims[me.team].x, z: q.rims[me.team].z ?? (q.l - 1.65) * (me.team ? 1 : -1) },
        t('Rim', 'Aro'),
        colors[me.team],
        3.25,
        true,
        true,
      );
      if (ball.y > -0.6 && ball.owner !== me.id) tag(ball, t('Ball', 'Balón'), gold, 0.7, true, true);
    }
    if (g) {
      const setup = setupHatch(q, me);
      for (const hatch of g.hatches) {
        const active = (g.drop || g.offer || g.pending)?.n === hatch.n;
        if (setup?.n === hatch.n && distance(hatch, me) > 1.45)
          tag(hatch, t('Hatch ', 'Trampilla ') + hatch.n, setup.covered ? '#ff907e' : paper, 0.64, true);
        else if ((active || me.down) && distance(hatch, me) > 1.45)
          tag(hatch, '' + hatch.n, active ? gold : colors[hatch.team], active ? 1.16 : 0.36, active);
      }
      if (me.down) {
        tag(g.bus, t('Bus', 'Bus'), gold, 3.15);
        for (const a of g.route)
          if (!a.aboard && a.guide < 0)
            tag(
              a,
              a.job === 'lou' ? 'Lou' : a.job === 'guard' ? t('Guard', 'Guardia') : t('Band', 'Banda'),
              paper,
              2.22,
            );
      }
    }
    if (hand?.grip) tag(hand.grip, t('Reach', 'Mano'), gold, 0.97);
    if (hand && q.zed) tag(hand.bus, 'Bus', gold, 2.73);
    if (q.stilt && q.ball.kind !== 'hold') tag(ball, '★', gold, 0.74);
    if (b?.free?.mark) tag(b.free.mark, t('Catch', 'Atrapa'), gold, 0.75);
    else if (b) {
      if (b.heart?.mode === 'held') {
        const holder = b.starters?.find((a) => a.id === b.heart.guard);
        if (holder) tag(holder, t('Block', 'Tapón'), '#ff907e', 3.15);
      } else if (b.heart && b.mark) tag(b.mark, t('Steal', 'Roba'), gold, 0.61, true);
      if (b.door) tag(b.door, t('Wash', 'Lava'), paper, 1.38);
      if (b.mascot && b.phase === 'five') tag(b.mascot, t('High five', 'Choca'), paper, 5.1);
    }
  }
}
