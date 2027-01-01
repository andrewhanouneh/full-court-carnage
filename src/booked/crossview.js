import { colors } from './floor.js';

// A live coaching board for a *single* simulation. Never make up positions
// for another room. Linked hosts only exchange hatch, bell and score signals.
const ink = '#271932',
  cream = '#fff3ce',
  gold = '#ffcc3e';
const point = (a) => [66 + 5.9 * a.x, 97 + 5.9 * a.z];
export function diagram(c, q, down, es) {
  const g = q.gym;
  const [w, h] = [132, 194];
  c.clearRect(0, 0, w, h);
  c.fillStyle = down ? '#163842' : '#44304e';
  c.fillRect(0, 0, w, h);
  c.lineWidth = 1.3;
  c.strokeStyle = down ? '#4c8b84' : '#896586';
  c.strokeRect(12.9, 14.4, 106.2, 165.2);
  c.beginPath();
  c.moveTo(13, 97);
  c.lineTo(119, 97);
  c.stroke();
  c.beginPath();
  c.arc(66, 97, 15, 0, Math.PI * 2);
  c.stroke();
  const disc = (x, y, r, color, edge = ink, stroke = 1.6) => {
    c.fillStyle = color;
    c.strokeStyle = edge;
    c.lineWidth = stroke;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  };
  const text = (x, y, value, col = ink, size = 10) => {
    c.fillStyle = col;
    c.font = '900 ' + size + 'px system-ui,sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(value, x, y + 0.3);
  };
  const tag = (x, y, name, col) => {
    c.fillStyle = col;
    c.strokeStyle = ink;
    c.lineWidth = 1.4;
    c.beginPath();
    c.roundRect(x - 12.5, y - 7.5, 25, 15, 3);
    c.fill();
    c.stroke();
    text(x, y, name);
  };
  if (down) {
    tag(...point(g.bus), 'BUS', gold);
    if (g.bellUntil > q.t) tag(...point(g.window), es ? 'YA' : 'EAT', gold);
    for (const a of g.route)
      if (!a.aboard) {
        const [x, y] = point(a),
          ready = a.guide >= 0;
        if (a.job === 'lou') tag(x, y, 'Lou', g.jammed ? '#ff9072' : cream);
        else tag(x, y, a.job === 'guard' ? 'G' : '♫', ready ? gold : cream);
      }
    for (const f of q.foes) {
      if (!(f.hp > 0) || f.hiding > q.t) continue;
      const [x, y] = point(f);
      disc(x, y, 3.4, f.stun > q.t ? '#806795' : '#d091ff');
    }
  } else {
    for (const team of [0, 1]) {
      const rim = q.rims[team],
        sgn = team ? 1 : -1;
      const [x, y] = point({ x: rim.x, z: rim.z ?? sgn * (q.l - 1.65) });
      c.strokeStyle = '#896586';
      c.lineWidth = 1.5;
      c.strokeRect(x - 18, y - 10 * sgn, 36, -23 * sgn);
      c.beginPath();
      c.arc(x, y, 35, team ? Math.PI : 0, team ? Math.PI * 2 : Math.PI);
      c.stroke();
      if (!g.drop || g.drop.team !== team) {
        c.fillStyle = cream;
        c.fillRect(x - 9, y + sgn * 6, 18, 2.7);
        disc(x, y, 4.6, ink, colors[team], 2.4);
      }
    }
  }
  const live = g.drop || g.offer;
  for (const a of g.hatches) {
    const [x, y] = point(a),
      focus = live?.n === a.n;
    disc(x, y, focus ? 10 : 7, focus ? gold : ink, focus ? cream : colors[a.team], focus ? 2.5 : 1.4);
    text(x, y, a.n, focus ? ink : cream, focus ? 13 : 10);
  }
  for (const v of Object.values(q.crew))
    if (v.down === down && !v.left) {
      const [x, y] = point(v),
        d = v.y * 0.85;
      disc(x, y - d, 5.1, v.ghost ? '#cdbceb' : colors[v.team]);
      if (v.bot) text(x, y - d, 'B', ink, 7);
      else disc(x, y - d, 1.1, cream, cream, 0.5);
    }
  if (down === !!g.drop && q.ball.y > -0.05) {
    const [x, y] = point(q.ball);
    disc(x, y - q.ball.y * 1.05, 4.1, '#ff7b20', cream, 1.55);
  }
}

export class Crossview {
  constructor(root, es) {
    this.es = es;
    const el = (this.node = document.createElement('div'));
    el.id = 'bdPeek';
    el.hidden = true;
    el.innerHTML =
      '<button aria-controls="bdMap" aria-expanded="false"></button><canvas width="264" height="388" id="bdMap" aria-hidden="true" hidden></canvas>';
    const button = (this.button = el.firstChild);
    this.canvas = el.lastChild;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.scale(2, 2);
    button.onclick = () => this.toggle();
    root.append(el);
  }
  toggle() {
    if (!this.node.hidden) this.pref = !this.open;
  }
  frame(q, p, w, h, input) {
    const show = !q.finished && !q.gym.drop && (q.gym.link === 'single' || q.gym.link === 'apart');
    this.node.hidden = !show;
    if (!show) return;
    const down = !p.down;
    const open = this.pref ?? (w >= 1190 && h >= 675 && !input.touch);
    const en = down ? 'Basement' : 'Upstairs',
      alt = down ? 'Sótano' : 'Arriba';
    const key = input.pad ? input.label('whistle') : input.touch ? '' : 'M';
    const label = this.es ? alt : en;
    const short = w < 640;
    const text = short ? (this.es ? 'Ver' : 'Peek') : label + (key ? ' · ' + key : '');
    if (text !== this.button.textContent) this.button.textContent = text;
    const help = (this.es ? 'Ver el otro piso. ' : 'Other floor. ') + label;
    if (help !== this.button.title) {
      this.button.title = help;
      this.button.setAttribute('aria-label', help);
    }
    if (this.open !== open) {
      this.canvas.hidden = !open;
      this.button.setAttribute('aria-expanded', String(open));
      this.open = open;
    }
    if (!open) return;
    if (this.down !== down || this.at == null || Math.abs(q.t - this.at) >= 0.06) {
      this.at = q.t;
      this.down = down;
      diagram(this.ctx, q, down, this.es);
    }
  }
}
