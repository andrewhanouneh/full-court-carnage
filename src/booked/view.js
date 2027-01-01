import { Arena } from './world.js';
import { CourtBudget } from '../courtBudget.js';
import { Scoreboard } from './scoreboard.js';
import { spanish } from '../disasterGuide.js';
import { card } from './program.js';
import { poster } from './posters.js';
import { strategy } from './playbook.js';
import { teamPhoto } from './portraits.js';
import { clamp } from './floor.js';
import { pictureTime } from './ceremony.js';
import { Replay } from './replay.js';
import { Sideline } from './sideline.js';

// The renderer has no persistent drawing buffer. Read it immediately after
// the group pose, once, before the browser composites the interface.
function printFrame(surface) {
  try {
    const ratio = 2.35;
    const w = Math.min(surface.width, surface.height * ratio),
      h = w / ratio;
    if (w < 120) return null;
    const print = document.createElement('canvas');
    print.width = Math.min(1400, Math.round(w));
    print.height = Math.round(print.width / ratio);
    const ctx = print.getContext('2d');
    ctx.drawImage(surface, (surface.width - w) / 2, (surface.height - h) / 2, w, h, 0, 0, print.width, print.height);
    const jpg = print.toDataURL('image/jpeg', 0.935);
    return jpg.startsWith('data:image/jpeg;base64,') ? jpg : null;
  } catch {
    return null;
  }
}

export class View {
  constructor(m) {
    this.es = spanish();
    this.reduce = matchMedia('(prefers-reduced-motion:reduce)');
    this.world = new Arena(card(m.apoc.mode).kind, this.es, m.g.quality);
    if (m.g.save.quality === 'auto' && this.world.sun.castShadow) this.budget = new CourtBudget();
    this.hud = new Scoreboard(m, this.world, this.es);
    this.sideline = new Sideline();
    this.restorePause = courtside(m, this.es);
    this.prev = performance.now();
  }
  draw(o) {
    const { q, m, g } = o,
      p = q?.crew?.[m.id];
    if (!q?.ticked || !p) return;
    const world = this.world,
      r = g.r;
    const now = performance.now();
    const dt = clamp((now - this.prev) * 0.001, 0.001, 0.1);
    this.prev = now;
    // Keep the contact spots, color and court markings on slow devices.
    // This sun is local to the event, so other games keep their settings.
    if (!g.manual && !document.hidden && this.budget?.sample(dt)) world.sun.castShadow = !this.budget.reduced;
    const w = innerWidth || 1,
      h = innerHeight || 1;
    const display = world.frame(q, p.id, w / h, dt, o.angle, g.save.calm || this.reduce.matches, !m.host);
    r.setRenderTarget(null);
    r.clear();
    r.render(world.scene, world.cam);
    if (o.photo === undefined && pictureTime(q) >= 1.14) o.photo = printFrame(r.domElement);
    this.hud.update(o, q, display, p, w, h);
    this.sideline.update(q, p, g.audio, !!g.paused || document.hidden || g.state !== 'play' || g.manual);
    if (g.net.on) g.net.presence.painted();
  }
  dispose() {
    this.restorePause();
    this.hud.dispose();
    this.world.dispose();
  }
}
function courtside(m, es) {
  const pause = document.querySelector('#pause .panel'),
    t = (en, alt) => (es ? alt : en);
  const title = pause.querySelector('h2'),
    copy = pause.querySelector('p');
  const spec = card(m.apoc.mode, es),
    note = document.createElement('p');
  const saved = new Map();
  function write(el, line) {
    saved.set(el, el.textContent);
    el.textContent = line;
  }
  write(title, spec.title);
  write(copy, strategy(spec.kind, spec.zed, es));
  note.id = 'bdHuddle';
  note.textContent = m.g.net.on
    ? t('The room is still playing.', 'La partida sigue en la sala.')
    : t('Clock stopped.', 'Reloj detenido.');
  copy.after(note);
  for (const [id, label] of [
    ['bResume', t('Back in', 'Volver')],
    ['bPSettings', t('Settings', 'Ajustes')],
    ['bQuit', t('Quit to title', 'Menú principal')],
  ])
    write(document.getElementById(id), label);
  const sync = () => {
    const me = m.s?.planet?.crew?.[m.id];
    copy.textContent = strategy(spec.kind, spec.kind === 'gym' && me ? me.down : spec.zed, es);
  };
  const events = new MutationObserver(sync);
  events.observe(pause.parentElement, { attributes: true, attributeFilter: ['class'] });
  return () => {
    events.disconnect();
    note.remove();
    for (const [el, text] of saved) el.textContent = text;
  };
}
const recapStyle = `
body.bdRecap #over{background:radial-gradient(ellipse at 50% 47%,#42204f 0%,#200e32 54%,#100821 100%)}
body.bdRecap #over .panel{width:min(780px,93vw);margin:auto;padding:20px 0;text-align:center}
body.bdRecap #over .panel h2{font-size:clamp(24px,4vw,43px);margin-bottom:12px;line-height:1.17;text-wrap:balance}
body.bdRecap #ovPaper{padding:0;overflow:hidden;margin:15px auto;transform:rotate(-.72deg);max-width:min(95%,540px);border-radius:8px}
body.bdRecap #ovPaper>svg{display:block;width:100%}
body.bdRecap #ovStats{justify-content:center;font:700 16px/1.2 system-ui;color:#fff7db;gap:6px 18px}
body.bdRecap #ovStats b{font-size:21px}
body.bdRecap #ovS{font:700 clamp(15px,2vw,21px)/1.19 system-ui!important;letter-spacing:-.02em;color:#fff5da;margin:5px 0}
body.bdRecap #ovXp{font:650 14px/1.3 system-ui;color:#eedbef}
body.bdRecap #bCard,body.bdRecap #bOT{display:none!important}
body.bdRecap #over .row{flex-wrap:wrap;justify-content:center;margin-top:14px!important;gap:9px}
body.bdRecap #over button{font:810 16px/1.06 system-ui;min-height:46px}
body.bdRecap #over button:focus-visible{outline:3px solid white;outline-offset:3px}
@media (max-height:610px){
 body.bdRecap #ovPaper{max-width:360px}
 body.bdRecap #over .panel{padding:12px 0}
}
@media (prefers-reduced-motion:reduce){body.bdRecap #ovPaper{transform:none}}
`;

function postcard(q, spec, p, es, photo) {
  const t = (en, other) => (es ? other : en);
  const score = q.score.join('  :  ');
  const art = photo
    ? '<image x="11" y="14" width="462" height="198" href="' +
      photo +
      '"/>' +
      (q.gym ? teamPhoto(q.gym, es).replace('<svg ', '<svg x="495" y="153" width="126" height="51" ') : '')
    : q.gym
      ? teamPhoto(q.gym, es).replace('<svg ', '<svg x="12" y="12" width="460" height="182" ')
      : poster(q.kind).replace('<svg ', '<svg x="12" y="12" width="301" height="210" ');
  const compact = q.gym || photo;
  const x = compact ? 553 : 472;
  const small = !!q.gym;
  const fix = (n) => Math.max(0, n | 0);
  const title = spec.title;
  const summary = small
    ? t('Finals', 'Final')
    : photo
      ? q.zed
        ? t('Night shift', 'Turno noche')
        : t('Final', 'Final')
      : spec.label;
  const stat = small
    ? (q.gym.seats.toString(2).match(/1/g) || []).length + '/3 ' + t('aboard', 'a bordo')
    : q.goal
      ? q.done + '/' + q.goal + ' ' + t('goals', 'objetivos')
      : q.boss?.ref
        ? q.boss.ref.fouls + '/5 ' + t('fouls', 'faltas')
        : q.clock?.parade
          ? t('Two teams, one car', 'Un solo coche')
          : fix(p.points) + ' ' + t('points', 'puntos') + '  ·  ' + fix(p.passes) + ' ' + t('passes', 'pases');
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 644 287" role="img" aria-label="' +
    title +
    '">' +
    '<rect width="644" height="287" fill="#fff1c9"/>' +
    art +
    '<g text-anchor="middle" fill="#2e1731" font-family="system-ui,sans-serif" font-weight="900">' +
    '<text x="' +
    x +
    '" y="49" font-size="19" fill="#ac2449">' +
    summary.toUpperCase() +
    '</text>' +
    '<text x="' +
    x +
    '" y="104" font-size="' +
    (compact ? 31 : 54) +
    '">' +
    score +
    '</text>' +
    '<text x="' +
    x +
    '" y="139" font-size="' +
    (compact ? 15 : 21) +
    '">' +
    (photo && !small && !q.goal && !q.boss?.ref ? fix(p.points) + ' ' + t('points', 'puntos') : stat) +
    '</text>' +
    (photo && small ? '' : '<text x="' + x + '" y="192" font-size="14" fill="#683854">WHYMANIA</text>') +
    '<path d="M12 231H632" stroke="#371a32" stroke-width="3"/>' +
    '<text x="322" y="269" font-size="' +
    (title.length > 33 ? 21 : 26) +
    '">' +
    title +
    '</text></g></svg>'
  );
}
function souvenir(svg) {
  const xml = new XMLSerializer().serializeToString(svg);
  const img = new Image(),
    src = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }));
  const download = (href, ext) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = 'Whymania-Double-Booked.' + ext;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 30000);
  };
  img.onerror = () => download(src, 'svg');
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1932;
    canvas.height = 861;
    const c = canvas.getContext('2d');
    c.drawImage(img, 0, 0, 1932, 861);
    canvas.toBlob((blob) => {
      if (!blob) return download(src, 'svg');
      URL.revokeObjectURL(src);
      download(URL.createObjectURL(blob), 'png');
    });
  };
  img.src = src;
}
export function recap(o) {
  const { q, m, g } = o;
  const p = q?.crew?.[m.id];
  if (!p) return;
  const es = o.view.es,
    t = (en, other) => (es ? other : en);
  const spec = card(q.mode, es);
  const el = (id) => document.getElementById(id);
  const over = el('over'),
    paper = el('ovPaper');
  const style = document.createElement('style');
  style.textContent = recapStyle;
  document.body.classList.add('bdRecap');
  over.appendChild(style);
  const title = el('ovT');
  title.textContent = (es ? q.outES : q.result) || spec.title;
  el('ovS').textContent =
    q.gym?.seats & 4
      ? t('Who gave Lou the hat?', '¿Quién le dio la gorra a Lou?')
      : q.paired
        ? t('Your shot is ready for the rematch.', 'Su tiro espera la revancha.')
        : spec.title + ' · ' + spec.label;
  paper.innerHTML = postcard(q, spec, p, es, o.photo);
  const list = [
    [p.points, t('points', 'puntos')],
    [p.passes, t('passes', 'pases')],
    [p.steals, t('steals', 'robos')],
  ];
  if (q.zed || p.down) list.push([p.saves, t('revives', 'rescates')], [p.kos, t('KOs', 'KOs')]);
  else list.push([p.blocks, t('blocks', 'tapones')]);
  el('ovStats').replaceChildren(
    ...list.map(([n, label]) => {
      const line = document.createElement('span'),
        v = document.createElement('b');
      v.textContent = String(n || 0);
      line.append(v, label);
      return line;
    }),
  );
  el('ovXp').textContent = o.storageError
    ? t('Local save unavailable.', 'No se pudo guardar en este dispositivo.')
    : q.booked && q.zed && q.goal
      ? (es ? q.jobES : q.job) + '  ' + q.done + '/' + q.goal
      : '';
  const button = document.createElement('button');
  button.className = 'alt';
  button.id = 'bdPhoto';
  button.textContent = q.gym || o.photo ? t('Save team photo', 'Guardar foto') : t('Save ticket', 'Guardar boleto');
  button.onclick = () => souvenir(paper.querySelector('svg'));
  el('bCard').after(button);
  const film = o.highlights.cut();
  if (film) {
    const movie = document.createElement('button');
    movie.className = 'alt';
    movie.id = 'bdWatch';
    movie.textContent = film.split ? t('Replay both floors', 'Ver ambos pisos') : t('Watch replay', 'Ver repetición');
    button.after(movie);
    o.replay = new Replay(g, film, spec, es, movie);
  }
  // The same ending from the other end of the court is one button away.
  // Hosts change events in the lobby so the room sees the choice in advance.
  let trade;
  if (!g.net.on && !o.hostLeft) {
    trade = document.createElement('button');
    trade.className = 'alt';
    trade.id = 'bdTrade';
    trade.textContent = q.gym
      ? q.zed
        ? t('Play upstairs', 'Jugar arriba')
        : t('Play downstairs', 'Jugar abajo')
      : q.zed
        ? t('Try Hoops', 'Probar Duelo')
        : t('Try Zombies', 'Probar Zombis');
    trade.onclick = () => {
      if (g.net.on || g.state !== 'over') return;
      const mode = q.mode + (q.zed ? -1 : 1);
      g.newMatch(q.zed ? 'match' : 'zombies', null, { league: { ...g.tourConfig.league, mode } });
    };
    el('bAgain').after(trade);
  }
  const exit = el('bOvMenu'),
    clip = el('bClip'),
    oldExit = exit.textContent,
    oldClip = clip.textContent;
  exit.textContent = t('Title screen', 'Menú principal');
  clip.textContent = t('Save last clip', 'Guardar video');
  el('bAgain').textContent = g.net.on ? t('Back to the room', 'Volver a la sala') : t('Run it back', 'Revancha');
  o.closedRoom = () => {
    el('ovS').textContent = t(
      'Room closed. You can keep the team photo.',
      'Sala cerrada. Puedes guardar la foto del equipo.',
    );
    el('ovS').setAttribute('role', 'status');
    el('bAgain').textContent = t('Choose event', 'Elige evento');
  };
  if (o.hostLeft) o.closedRoom();
  return () => {
    o.closedRoom = null;
    el('ovS').removeAttribute('role');
    o.replay?.dispose();
    o.replay = null;
    trade?.remove();
    exit.textContent = oldExit;
    clip.textContent = oldClip;
    button.remove();
    style.remove();
    document.body.classList.remove('bdRecap');
  };
}
