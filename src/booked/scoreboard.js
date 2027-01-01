import { card } from './program.js';
import { hintFor } from './court.js';
import { colors, distance } from './floor.js';
import { lift, ticket } from './portraits.js';
import { scoreStyle } from './scoreStyle.js';
import { Markers } from './markers.js';
import { Crossview } from './crossview.js';
import { pictureTime } from './ceremony.js';

const set = (node, text) => {
  if (node.textContent !== text) node.textContent = text;
};
const timer = (seconds, short = false) => {
  const t = Math.max(0, seconds);
  if (short || t <= 5) return (Math.ceil(t * 10) / 10).toFixed(1);
  const n = Math.ceil(t);
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
};
const controls = [
  ['bonus', 'Shoot', 'Tirar', 'H', 'fire'],
  ['change', 'Pass', 'Pase', 'J', 'reload'],
  ['job', 'Trick', 'Truco', 'K', 'slide'],
  ['act', 'Play', 'Jugada', 'L', 'use'],
  ['jump', 'Jump', 'Saltar', 'Space', 'jump'],
];
const cameraIcon =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3H3V9M9 21H3V15M15 3H21V9M15 21H21V15"/><circle cx="12" cy="12" r="4"/></svg>';
const pauseIcon = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 4h5v16H5ZM14 4h5v16h-5Z"/></svg>';
function oneLine(q, p, es) {
  const t = (en, other) => (es ? other : en);
  if (q.warm) return t('Replay · ', 'Repite · ') + timer(q.warm);
  const b = q.boss,
    a = q.clock,
    g = q.gym;
  if (g) {
    const loc = p.down ? t('Basement', 'Sótano') : t('Finals', 'Final');
    const link =
      g.link === 'live' ? t(' · Linked', ' · Enlace') : g.link === 'apart' ? t(' · Local', ' · Local') : '';
    const bell = g.bellUntil > q.t ? t(' · Lunch!', ' · ¡A comer!') : '';
    return t('Q', 'C') + g.quarter + ' · ' + loc + link + bell;
  }
  if (a) {
    const spot = a.lane === 0 ? t('Left', 'Izq.') : a.lane === 1 ? t('Key', 'Centro') : t('Right', 'Der.');
    const bonus =
      a.phase === 'aim'
        ? t('Aim ', 'Apunta ') + timer(a.deadline - q.t, true)
        : [a.tab[0] ? t('Board', 'Tablero') + ' +1' : '', a.tab[1] ? t('Rim', 'Aro') + ' +1' : '']
            .filter(Boolean)
            .join(' · ');
    return [Math.min(6, 1 + a.index) + '/6', spot, bonus, q.zed ? a.aboard + '/4 ' + t('seats', 'plazas') : '']
      .filter(Boolean)
      .join(' · ');
  }
  if (b?.free) return t('Free throw', 'Tiro libre') + ' · ' + b.free.wave + '/3';
  if (q.goal) return (es ? q.jobES : q.job) + ' · ' + t('Wave ', 'Oleada ') + q.wave;
  if (b?.ref) return t('Fouls', 'Faltas') + '  ' + b.ref.fouls + '/5';
  if (b?.heart) {
    let v = b.extra
      ? t('Next basket wins', 'Canasta de oro')
      : b.phase === 'live'
        ? t('Shot clock ', 'Posesión ') + timer(b.duration - (q.t - b.start), true)
        : t('Possession ', 'Posesión ') + b.possession;
    if (b.bench >= 0) v += ' · ' + t('4 defenders', '4 defensas');
    return v;
  }
  if (b?.wave) return t('Wave ', 'Oleada ') + b.wave + '/3';
  return q.zed ? t('Night shift', 'Turno de noche') : t('Final', 'Final');
}
function instruction(q, p, es) {
  const mate = Object.values(q.crew).find(
    (v) =>
      v !== p && !v.left && v.ghost && v.down === p.down && (v.down || v.team === p.team) && distance(p, v) < 2.15,
  );
  if (!p.ghost && mate && !q.boss && q.ball.owner !== p.id && !q.gym?.drop && !q.finished)
    return es ? 'Mantén Jugada para revivir' : 'Hold Play to revive';
  return hintFor(q, p, es);
}
export class Scoreboard {
  constructor(m, arena, es) {
    this.es = es;
    this.m = m;
    this.I = m.g.input;
    const root = (this.root = document.createElement('div'));
    const spec = card(m.apoc.mode, es);
    const t = (this.t = (en, other) => (es ? other : en));
    root.id = 'bdGame';
    root.lang = es ? 'es' : 'en';
    root.innerHTML =
      '<style>' +
      scoreStyle +
      '</style>' +
      '<canvas aria-hidden="true"></canvas>' +
      '<div class="bdBrand"><small>Double Booked / ' +
      spec.label +
      '</small>' +
      spec.title +
      '</div>' +
      '<div class="bdTopCenter"><div class="bdBoard"><b id="bdHome"></b><time id="bdTime"></time><b id="bdAway"></b></div>' +
      '<div class="bdSub"></div><div id="bdRoll" hidden></div><div id="bdNews" hidden aria-live="polite"></div></div>' +
      '<div class="bdDispatch"><button id="bdWide">' +
      cameraIcon +
      '</button><button id="bdPause">' +
      pauseIcon +
      '</button></div>' +
      '<div id="bdCall" class="busy">' +
      t('Waiting for tipoff…', 'Esperando el salto inicial…') +
      '</div>' +
      '<div id="bdWalk"><i></i></div><div class="bdBottom"><div class="bdLine"><strong></strong><span id="bdCue"></span></div>' +
      '<div class="bdKeys"></div></div>';
    this.markers = new Markers(root.querySelector('canvas'), arena, m, es);
    document.body.classList.add('bdPlay');
    document.body.appendChild(root);
    const find = (id) => root.querySelector('#bd' + id);
    this.home = find('Home');
    this.away = find('Away');
    this.clock = find('Time');
    this.sub = root.querySelector('.bdSub');
    this.news = find('News');
    this.cue = find('Cue');
    this.call = find('Call');
    this.flag = root.querySelector('.bdLine strong');
    this.roll = find('Roll');
    if (spec.kind === 'gym') {
      this.crossview = new Crossview(root, es);
      this.roll.hidden = false;
      const warning = (this.warning = document.createElement('div'));
      warning.hidden = true;
      warning.id = 'bdOffer';
      warning.innerHTML = lift() + '<span role="status"></span><time></time>';
      this.roll.after(warning);
      this.warningLabel = warning.querySelector('span');
      this.warningTime = warning.querySelector('time');
      this.roll.innerHTML = [t('Band', 'Banda'), t('Guard', 'Guardia'), 'Lou']
        .map((label, i) => '<span>' + ticket(i) + label + '</span>')
        .join('');
    }
    const pause = find('Pause');
    pause.title = t('Pause (P)', 'Pausa (P)');
    pause.setAttribute('aria-label', pause.title);
    pause.onclick = () => {
      if (this.I.active) {
        this.clear();
        m.g.pause();
      }
    };
    const wide = (this.wide = find('Wide'));
    wide.title = t('Full court (V)', 'Cancha completa (V)');
    wide.setAttribute('aria-label', wide.title);
    wide.onclick = () => {
      this.swap = true;
    };
    this.pointers = new Map();
    this.controls = controls.map(([key, en, esText, letter, pad]) => {
      const node = document.createElement('button');
      node.dataset.key = key;
      node.innerHTML = '<kbd></kbd><span>' + t(en, esText) + '</span>';
      this.bind(node, key);
      root.querySelector('.bdKeys').appendChild(node);
      return { node, key, letter: es && letter === 'Space' ? 'Espacio' : letter, pad, kbd: node.firstChild };
    });
    this.walk(find('Walk'));
    this.blur = () => this.clear();
    // The old weapon wheel also uses Tab. Preserve normal focus navigation here.
    this.key = (e) => {
      if (this.I.active && e.code === 'Tab') e.stopPropagation();
    };
    document.addEventListener('keydown', this.key, true);
    addEventListener('blur', this.blur);
  }
  bind(node, key) {
    const { I } = this;
    const stop = (e) => {
      if (e.pointerId !== node.pid) return;
      this.release(node);
    };
    node.onpointerdown = (e) => {
      if (!I.active || node.pid != null) return;
      e.preventDefault();
      node.pid = e.pointerId;
      node.setPointerCapture(e.pointerId);
      this.pointers.set(node, key);
      I.set(key, true);
    };
    node.onlostpointercapture = node.onpointercancel = node.onpointerup = stop;
    node.onclick = (e) => {
      if (e.detail === 0 && I.active) {
        I.set(key, true);
        I.set(key, false);
      }
    };
  }
  release(node) {
    const key = this.pointers.get(node);
    if (!key) return;
    node.pid = null;
    this.pointers.delete(node);
    if (![...this.pointers.values()].includes(key)) this.I.set(key, false);
  }
  walk(node) {
    const nub = (this.nub = node.firstChild),
      I = this.I;
    let rect;
    const move = (e) => {
      if (e.pointerId !== this.stick || !I.active) return;
      const radius = rect.width * 0.34;
      const x = (e.clientX - rect.left - rect.width * 0.5) / radius,
        z = (e.clientY - rect.top - rect.height * 0.5) / radius;
      const r = Math.max(1, Math.hypot(x, z));
      I.ax = x / r;
      I.ay = -z / r;
      nub.style.transform = 'translate(' + radius * I.ax + 'px,' + -radius * I.ay + 'px)';
    };
    node.onpointerdown = (e) => {
      if (this.stick != null || !I.active) return;
      e.preventDefault();
      node.setPointerCapture(e.pointerId);
      this.stick = e.pointerId;
      rect = node.getBoundingClientRect();
      move(e);
    };
    node.onpointermove = move;
    node.onpointerup =
      node.onpointercancel =
      node.onlostpointercapture =
        (e) => {
          if (e.pointerId === this.stick) this.stop();
        };
  }
  stop() {
    this.stick = null;
    this.I.ax = this.I.ay = 0;
    this.nub.style.transform = '';
  }
  clear() {
    this.stop();
    for (const node of this.pointers.keys()) this.release(node);
  }
  prompt(q, p) {
    const { call, t, es, I } = this,
      g = q.gym,
      d = g?.drop,
      match = q.remember;
    const saved = !!(g?.seats & 4);
    const pick = !!(d && p.down && d.runner === p.id && d.phase === 'choice');
    const invited = !!(match && (match.a === p.id || match.b === p.id));
    this.invited = invited && q.finished && !p.yes && !q.paired;
    const mode = q.finished ? 'finish' : d && !saved ? 'rescue' : '';
    const state = [mode, pick, p.yes, q.paired, invited, I.pad, I.touch].join('/');
    if (state !== this.promptState) {
      // A runner may keep a finger down past the choice. A removed button
      // loses its pointerup target, so release it before replacing the call.
      for (const node of call.querySelectorAll('button')) this.release(node);
      this.promptState = state;
      call.hidden = !mode;
      call.className = '';
      call.replaceChildren();
      if (mode === 'rescue') {
        call.innerHTML =
          lift() +
          '<h3>' +
          t('Two points or Lou?', '¿Dos puntos o Lou?') +
          '</h3><p>' +
          (pick
            ? t('One shot. Your call.', 'Un tiro. Tú decides.')
            : t('The runner has the mop.', 'El corredor tiene el trapeador.')) +
          ' <b></b></p>';
        if (pick) {
          for (const [key, text] of [
            ['bonus', t('Shoot +2', 'Tiro +2')],
            ['act', t('Save Lou', 'Salva a Lou')],
          ]) {
            const button = document.createElement('button');
            button.textContent = text;
            this.bind(button, key);
            call.appendChild(button);
          }
        }
      } else if (mode === 'finish') {
        const heading = document.createElement('h3');
        heading.textContent = es ? q.outES : q.result;
        call.appendChild(heading);
        if (invited) {
          const again = document.createElement('button');
          again.textContent = q.paired
            ? t('Rematch set', 'Revancha lista')
            : p.yes
              ? t('Waiting…', 'Esperando…')
              : t('Same shot?', '¿Repetimos?') + (I.touch ? '' : '  ·  ' + (I.pad ? I.label('reload') : 'J'));
          again.disabled = p.yes || q.paired;
          again.onclick = () => {
            this.accept = true;
          };
          call.appendChild(again);
          const line = document.createElement('p');
          line.className = 'request';
          line.textContent = t(
            'Both say yes to replay the loose ball before the rematch.',
            'Si los dos aceptan, repiten el balón suelto antes de la revancha.',
          );
          call.appendChild(line);
        }
      }
    }
    if (mode === 'rescue') set(call.querySelector('b'), timer(Math.min(q.time, d.until - q.t), true));
  }
  update(o, q, display, p, w, h) {
    const { es, t, I } = this;
    const picture = pictureTime(q) >= 0;
    this.root.classList.toggle('bdEnd', q.finished);
    this.root.classList.toggle('bdPicture', picture);
    this.crossview?.frame(display, p, w, h, I);
    this.prompt(q, p);
    if (picture) return;
    this.markers.frame(display, display.crew[p.id], w, h, q.t);
    this.root.classList.toggle('bdQuota', !!q.goal);
    set(this.home, String(q.goal ? q.done : q.score[0]));
    set(this.away, String(q.goal || q.score[1]));
    set(this.clock, timer(q.gym?.left ?? q.time, !!q.clock));
    set(this.sub, oneLine(q, p, es));
    if (q.gym && this.seats !== q.gym.seats) {
      this.seats = q.gym.seats;
      [...this.roll.children].forEach((v, i) => {
        const inBus = !!((1 << i) & this.seats);
        v.classList.toggle('in', inBus);
        v.setAttribute('aria-label', v.textContent + (inBus ? t(' aboard', ' a bordo') : t(' missing', ' ausente')));
      });
    }
    const offer = q.gym?.offer;
    const warn = offer && !(q.gym.seats & 4) && !q.finished;
    if (this.warning) this.warning.hidden = !warn;
    if (warn) {
      set(
        this.warningLabel,
        t('Hatch ', 'Trampilla ') +
          offer.n +
          t(' · Drop it and Lou needs the mop.', ' · Si cae, Lou necesita el trapeador.'),
      );
      set(this.warningTime, timer(offer.until - q.t));
    }
    const show = q.note && !q.finished && !q.gym?.drop && !warn;
    this.news.hidden = !show;
    if (show) set(this.news, es ? q.note.es : q.note.en);
    set(
      this.flag,
      p.ghost
        ? t('Ghost', 'Fantasma')
        : p.down
          ? t('Run', 'Corre')
          : q.ball.owner === p.id
            ? t('Ball', 'Balón')
            : p.team
              ? t('Red', 'Rojo')
              : t('Mint', 'Menta'),
    );
    this.flag.style.color = p.ghost ? '#ebc9ff' : colors[p.team];
    set(this.cue, instruction(q, p, es));
    for (const { node, key, kbd, pad, letter } of this.controls) {
      set(kbd, I.pad ? I.label(pad) || letter : letter);
      node.classList.toggle('pressed', I.down(key) || I.down(pad));
      node.classList.toggle('cool', key !== 'jump' && p.ready > q.t);
    }
    if (this.angle !== o.angle) {
      this.angle = o.angle;
      this.wide.setAttribute('aria-pressed', String(o.angle));
    }
  }
  dispose() {
    this.clear();
    removeEventListener('blur', this.blur);
    document.removeEventListener('keydown', this.key, true);
    this.root.remove();
    document.body.classList.remove('bdPlay');
  }
}
