import { stormName, tip } from './disasterTips.js';
import { forecastIcon } from './disasterForecast.js';
import { honorees, awards } from './disasterPrizes.js';
import { spanish, notes, enMoves, esMoves } from './disasterGuide.js';
import { finalRow } from './disasterFinales.js';
import { creatures } from './disasterWildlife.js';
import { laws, bogie } from './disasterWorlds.js';
import * as T from 'three';
import { style } from './disasterHudStyle.js';
import {
  bylaws,
  arenas,
  titans,
  professions,
  buildings,
  instruments,
  mutations,
  haunting,
  calamities,
  moves,
  colors,
} from './disasterData.js';
import { ground, dist, nearest, team, sphereAt, clamp } from './disasterSpace.js';
import { guidance } from './disasterTrials.js';
import { acts } from './disasterBoss.js';
import { editing } from './disasterRig.js';
import { parts } from './scrap.js';
import { switches } from './rigLinks.js';
import { counters } from './disasterHorde.js';
import { stations } from './disasterRadio.js';
const fmt = (n) => Math.ceil(Math.max(0, n));
const time = (n) => Math.floor(fmt(n) / 60) + ':' + String(fmt(n) % 60).padStart(2, '0');
const css = ['#fff2d1', '#fc4968', '#68f3c9', '#ffcb38', '#a3aadc'];
const keycaps = '1234567890ZXBNM';

const controls = {
  change: 'NEXT',
  act: 'GO',
  job: 'CYCLE',
  fire: 'FIRE',
  use: 'USE',
  reload: 'RIDE',
  jump: 'JUMP',
};
const touchKeys = {
  WASD: 'Stick',
  H: 'FIRE',
  L: 'GO',
  K: 'CYCLE',
  J: 'NEXT',
  R: 'RIDE',
  E: 'USE',
  X: 'Tools / Elect',
  B: 'Tools / Law',
  Q: 'Tools',
  Space: 'JUMP',
};
const padKeys = {
  WASD: 'Stick',
  H: 'RT',
  L: 'View',
  K: 'D-pad right',
  J: 'D-pad left',
  R: 'X',
  E: 'RB',
  X: 'LB / Elect',
  B: 'LB / Law',
  Q: 'LB',
  Space: 'A',
};
function prompts(text, input) {
  const guide = input.touch ? touchKeys : input.pad ? padKeys : null;
  return guide ? text.replace(/\b(WASD|Space|[HLKJREXBQ])\b/g, (key) => guide[key]) : text;
}
const tips = [
  'Push the stick or WASD toward the gold trail. Use GO at the marker. Hold FIRE to auto-aim.',
  'Exchange power, equipment and bad advice. Actions happen in real time. Close this panel to steer.',
];
function info(q, b, t) {
  if (b.edit)
    return 'Choose a mount and move it with WASD. Use the same keys to change parts, supports and triggers.';
  if (b.out) return 'Out of lives. Keep haunting rivals until a pilot wins.';
  if (b.ghost)
    return (
      'Collect glowing souls or haunt. Revive in ' +
      fmt(b.back - t) +
      's. Switch roles with J or K. H haunts.'
    );
  if (b.seat != null)
    return 'Aim and fire independently. K changes your crew station. E operates it. R exits.';
  if (q.type === 'lab') return 'Pit crew edits the nearest friendly rig. In this lab every part is free.';
  if (q.type === 'city')
    return 'Choose a lot with K. Build or upgrade with L. X elects a pilot and B changes your platform.';
  if (q.boss.hp)
    return q.boss.form
      ? (finalRow(q.boss)?.[3] || guidance[q.boss.id][q.boss.phase]) + ' L at the marker.'
      : 'Hit the marked side. H fires. L strikes in close.';
  return q.guide;
}
function stats(q, b, t) {
  if (b.deck) return 'Rooftop • P' + (b.deck.owner + 1) + ' • Space to launch';
  if (q.forecast) return calamities[q.forecast.id] + ' in ' + fmt(q.forecast.at - t) + 's';
  if (q.morale > t) return 'Early storm • ' + fmt(q.voteAt - t) + 's';
  if (b.out) return 'Eliminated • ' + haunting[b.role];
  if (b.ghost) return haunting[b.role] + ' • ' + b.soul + '/4 souls';
  if (b.bill?.rounds > 0) return 'Fee • $3 × ' + b.bill.rounds + ' • J to switch';
  if (b.seat != null)
    return 'Crew • ' + ['Rig switch', 'Launch escort', 'Repair', 'Stomp', 'Suppress'][b.station];
  if (q.type === 'party') {
    const g = q.game;
    switch (q.index) {
      case 0:
        return 'Possessions • ' + b.inventory.toString(2).replaceAll('0', '').length + '/6';
      case 1:
        return 'Estate $' + b.homeValue + (b.debtDue > t ? ' • Tax in ' + fmt(b.debtDue - t) + 's' : '');
      case 2:
        return (
          (g.ball === b.id ? 'Roll!' : 'P' + (g.ball + 1) + ' rolls') +
          ' • ' +
          fmt(g.clock - t) +
          's • ' +
          b.claims +
          ' claims'
        );
      case 3:
        return g.private > t
          ? 'Sealed for ' + fmt(g.private - t) + 's'
          : g.actual.length === 1
            ? 'Forecast active'
            : g.actual.length + ' forecasts combined';
      case 4:
        return (
          b.ridePoints +
          ' luxury • ' +
          (q.race ? g.modules.filter((m) => m.owner === b.id).length : g.modules.length) +
          ' installed'
        );
      case 5:
        return b.stars + ' stars • ' + (b.fare < 0 ? 'On duty' : fmt(t - b.trip) + 's in transit');
      case 6:
        return 'Tantrum in ' + fmt(11 - g.anger) + 's';
      case 7:
        return (
          (g.ball === b.id && q.race ? 'Seek' : b.disguise > t ? 'Undercover' : 'Hide') +
          ' • Scan in ' +
          fmt(g.scanner - t) +
          's'
        );
      case 9:
        return 'Inspectors in ' + fmt(g.inspect - t) + 's';
      case 10:
        return b.stopped > 0
          ? 'Parking • ' + Math.floor((100 * b.stopped) / 1.26) + '%'
          : 'Moves in ' + fmt(g.clock - t) + 's';
      case 11:
        return q.teamGame && b.side ? 'Crash the wedding' : 'L at range • throw cake';
      case 12:
        return (q.race ? b.lives + ' lives • ' : 'Frontier • ') + Math.round(g.outer * 100) + '% open';
      case 13:
        return b.pass >= 0 ? 'L at range • rewind' : 'New time loop';
      case 14:
        return 'Lock reset • ' + fmt(g.clock - t) + 's';
    }
  }
  if (q.type === 'party' && q.index === 8) return b.roleName + ' • crew';
  if (q.type === 'city') return 'P' + (q.city.mayor + 1) + ' • ' + bylaws[q.city.law];
  if (q.type === 'campaign' && q.index === 3) return 'Oxygen ' + fmt(q.air) + '%';
  if (q.type === 'campaign' && q.index === 1)
    return 'Fuel ' + fmt(q.fuel) + '%' + (q.game.shelter ? ' • Motel ' + fmt(q.game.shelter.hp) + '%' : '');
  if (q.task === 'escort') return 'Hull ' + fmt(q.game.fort) + ' / 120';
  if (q.boss.finale === 'moon') return 'Earth ' + q.boss.earth + '%';
  if (q.boss.finale === 'check')
    return q.boss.receipt < 0 ? 'No receipt' : 'Receipt • P' + (q.boss.receipt + 1);
  if (q.day) return 'Day ' + q.day + ' / 100';
  if (q.map === 4)
    return 'Floor ' + q.floorNo + ' • ' + (q.falling > t ? 'Jump now!' : 'Lift ' + fmt(q.mapTimer - t) + 's');
  if (q.map === 5 && q.railWarn > t) return 'Train • ' + (q.tracks ? 'right' : 'left') + ' track';
  if (q.map === 7 && b.under > t) return 'Air ' + fmt(b.breath) + '%';
  if (q.eventEnd > t) return calamities[q.disaster];
  if (q.adaptation >= 0) return 'Evolved • ' + counters[q.adaptation];
  return (
    (q.outbreak ? 'Wave ' + q.wave : team(q).length + ' pilot' + (team(q).length === 1 ? '' : 's')) +
    ' • Vote ' +
    fmt(q.voteAt - t) +
    's'
  );
}
function set(node, txt) {
  if (node.textContent !== txt) node.textContent = txt;
  node.hidden = !txt;
}
function bar(node, index) {
  node.style.width = clamp(index * 100, 0, 100) + '%';
}
function pitText(q, b) {
  const { slot: i, id, page, part } = b.edit,
    rig = q.crew[id]?.rig;
  if (!rig?.kit?.length || !rig.pose[i]) return ['Pit crew', 'Finding the mount'];
  const [x, z, h, yaw] = rig.pose[i],
    link = rig.links[i],
    title =
      'P' +
      (id + 1) +
      ' • ' +
      (i + 1) +
      ' / ' +
      rig.kit.length +
      ' • ' +
      parts[rig.kit[i]][0] +
      ' • ' +
      Math.round(rig.health[i]) +
      '%';
  const details = [
    'X ' + x + '   Z ' + z + ' cm',
    yaw + '°   Height ' + h + ' cm',
    'Parent ' + (link[0] < 0 ? 'frame' : link[0] + 1) + '   ' + switches[link[1]],
    parts[part][0],
    parts[part][0],
    'Cut this part and dependent mounts',
  ];
  return [title, editing[page] + ' • ' + details[page]];
}
export class Broadcast {
  constructor(m, still) {
    this.m = m;
    this.still = still;
    this.es = spanish();
    const numbers = this.es ? esMoves : enMoves;
    const root = (this.root = document.createElement('aside'));
    root.id = 'edHud';
    root.hidden = true;
    root.setAttribute('aria-label', 'Everything Disaster game');
    root.innerHTML =
      '<style>' +
      style +
      '</style>' +
      `
 <div class="edLabels"></div>
 <section class="edPanel edBrief">
 <div class="edBook"><span id="edBook"></span><b id="edTime"></b></div>
 <h2 class="edTitle" id="edTitle"></h2>
 <span id="edTarget" class="edAction"></span>
 <div class="edMeter"><i id="edProgress"></i></div></section>
 <section class="edPanel edIntro" hidden><h2 id="edWhat"></h2><div class="edMeter edBoss"><i id="edBoss"></i></div><p id="edGuide"></p></section>
 <section class="edTop"><div class="edTopInfo edPanel"><div id="edMapName"></div><div id="edWeather"></div></div><canvas class="edMap" width="240" height="240" aria-label="Radar"></canvas></section>
 <section class="edPanel edTool" hidden><b></b><span></span><div class="edSmall"></div></section>
 <section class="edPanel edSlot"><div class="edItem"><b id="edPilot"></b><span id="edMoney"></span></div>
 <div class="edMeter"><i id="edLife"></i></div>
 <div class="edWeapon"><span id="edGun"></span><span id="edGear"></span></div>
 <p class="edSmall" id="edUse"></p><p class="edPower" id="edPower"></p></section>
 <section class="edTicker"><div class="edVoice" hidden></div><div class="edNews" role="status" hidden></div><div class="edHints"></div></section>
 <section class="edDeck"><button id="edAngle">C Camera</button><button id="edMusic">F Radio</button><button id="edActions" aria-expanded="false" aria-controls="edTray">Q Tools</button></section>
 <section class="edTray edPanel" hidden id="edTray"><div class="edItem"><h2 class="edTitle">Field kit</h2><button id="edClose">Back to play</button></div>
 <p id="edNotes"></p><div class="edGrid"></div><p id="edExtra"></p><p id="edSkill"></p><button id="edStation">Radio</button> <button id="edWatch">Camera</button></section>
 <section class="edPoll" hidden aria-labelledby="edPollTitle">
  <div class="edBook"><span id="edSeal"></span><b id="edSeconds"></b></div>
  <h2 id="edPollTitle"></h2>
  <div class="edChoices"></div>
 </section>
 <div class="edRibbon" hidden></div>
 <div class="edCenter" hidden><b></b><span></span></div>`;
    document.body.append(root);
    const get = (s) => root.querySelector(s);
    this.get = get;
    this.nodes = Object.fromEntries([...root.querySelectorAll('[id]')].map((n) => [n.id.slice(2), n]));
    const d = this.nodes;
    this.poll = get('.edPoll');
    this.ballots = Array.from({ length: 3 }, (_, i) => {
      const a = document.createElement('button');
      a.innerHTML = '<i></i><strong></strong><span></span><b></b>';
      a.onclick = () => {
        if (m.orbit.q.intermission) m.orbit.command = i + 1;
      };
      get('.edChoices').append(a);
      return a;
    });
    set(d.PollTitle, this.es ? 'Elige la próxima catástrofe' : 'Pick the next disaster');
    this.canvas = get('.edMap');
    this.ctx = this.canvas.getContext('2d');
    this.pos = new T.Vector3();
    if (this.es) {
      get('#edTray h2').textContent = 'Herramientas';
      d.Close.textContent = 'Volver al juego';
      d.Notes.lang = 'es';
    }
    this.buttons = numbers.map((text, i) => {
      const a = document.createElement('button');
      a.innerHTML = '<b>' + keycaps[i] + '</b><span>' + text + '</span>';
      a.onclick = () => {
        m.orbit.command = i + 1;
        this.toggle(false);
      };
      get('.edGrid').append(a);
      return a;
    });
    d.Actions.onclick = () => this.toggle();
    d.Close.onclick = () => this.toggle(false);
    d.Angle.onclick = d.Watch.onclick = () => {
      m.orbit.perspective = true;
    };
    d.Music.onclick = d.Station.onclick = () => {
      m.orbit.radio = true;
    };
    this.was = [];
    for (const [k, name] of Object.entries(controls)) {
      const el = document.querySelector('#touch [data-a="' + k + '"]');
      if (!el) continue;
      this.was.push([el, el.innerHTML, el.hidden]);
      el.textContent = name;
      el.hidden = false;
      this[k] = el;
    }
    this.labels = [];
    this.active = document.createElement('div');
    this.labelsBlock = get('.edLabels');
    this.news = get('.edNews');
    this.voice = get('.edVoice');
    this.hints = get('.edHints');
    this.intro = get('.edIntro');
    this.ribbon = get('.edRibbon');
    this.center = get('.edCenter');
    this.tool = get('.edTool');
  }
  toggle(on = this.nodes.Tray.hidden) {
    const { Actions, Tray } = this.nodes;
    Tray.hidden = !on;
    Actions.setAttribute('aria-expanded', String(on));
    if (on && !this.m.g.input.touch) this.nodes.Close.focus({ preventScroll: true });
    else if (!on && Tray.contains(document.activeElement)) document.activeElement.blur();
  }
  dispose() {
    if (this.closed) return;
    this.closed = true;
    this.root.remove();
    document.body.classList.remove('edOn');
    for (const [el, html, hidden] of this.was) {
      el.innerHTML = html;
      el.hidden = hidden;
    }
  }

  radar(q, b, t) {
    const c = this.ctx;
    if (!c) return;
    const w = q.size.x,
      h = q.size.z,
      scale = 105 / Math.max(w, h);
    c.clearRect(0, 0, 240, 240);
    c.lineWidth = 3;
    c.strokeStyle = '#adbbee90';
    c.fillStyle = '#606ca243';
    c.beginPath();
    if ([1, 6, 11, 3].includes(q.map)) c.ellipse(120, 120, w * scale, h * scale, 0, 0, Math.PI * 2);
    else c.rect(120 - w * scale, 120 - h * scale, 2 * w * scale, 2 * h * scale);
    c.fill();
    c.stroke();
    const dot = (a, col, r, hollow = false) => {
      if (!a) return;
      c.beginPath();
      c.arc(120 + a.x * scale, 120 + a.z * scale, r, 0, Math.PI * 2);
      if (hollow) {
        c.strokeStyle = col;
        c.stroke();
      } else {
        c.fillStyle = col;
        c.fill();
      }
    };
    for (const a of q.props)
      if (a.life) dot(a, a.site != null ? '#8fb5ff' : '#b1b9c75b', a.site != null ? 5 : 3.6);
    for (const a of q.landmarks) dot(a, css[2], 4.5, true);
    for (const a of q.mobs) dot(a, a.friend > t ? css[2] : css[1], 4.1);
    for (const a of q.hazards) dot(a, css[1], a.r * scale, true);
    if (q.boss.hp) dot(q.boss, css[1], 10);
    if (b.goal) {
      c.beginPath();
      c.moveTo(120 + b.x * scale, 120 + b.z * scale);
      c.lineTo(120 + b.goal.x * scale, 120 + b.goal.z * scale);
      c.strokeStyle = css[3];
      c.setLineDash([6, 6]);
      c.stroke();
      c.setLineDash([]);
      dot(b.goal, css[3], 10, true);
    }
    for (const u of team(q)) if (u !== b && !(u.disguise > t)) dot(u, colors[u.id % 8], 6);
    dot(b.park, '#fff', 5, true);
    dot(b, '#15122a', 10);
    dot(b, css[0], 7.5);
    c.save();
    c.translate(120 + b.x * scale, 120 + b.z * scale);
    c.rotate(-b.face);
    c.fillStyle = css[0];
    c.beginPath();
    c.moveTo(-6, 10);
    c.lineTo(0, 18);
    c.lineTo(6, 10);
    c.fill();
    c.restore();
  }
  label(q, a, t, text, offset, camera, color) {
    const v = this.pos,
      altitude = ground(q, a.x, a.z, t) + (a.h || 0) + offset;
    if (q.map === 3) v.fromArray(sphereAt(a.x, a.z, altitude));
    else v.set(a.x, altitude, a.z);
    v.project(camera);
    if (v.z > 1 || v.z < 0 || Math.abs(v.x) > 0.89 || v.y > 0.6 || v.y < -0.71) return;
    // Declutter in screen space. Danger comes first. On a crowded
    // screen a distant tag can be omitted without masking the pilot or trail.
    const width = innerWidth - 16,
      height = innerHeight - 20,
      half = 10 + text.length * 3.62;
    let x = clamp((v.x + 1) * 0.5 * width, half, width - half);
    const target = (1 - v.y) * 0.5 * height;
    const floor = innerWidth <= 640 && innerHeight > innerWidth ? 0.62 * height : height - 79;
    const ceiling = innerWidth <= 640 && innerHeight > innerWidth ? Math.min(173, 0.29 * height) : 85;
    let y;
    for (const n of [0, -22, 22, -44]) {
      const h = target + n;
      if (
        h < ceiling ||
        h > floor ||
        this.spots.some((a) => Math.abs(a.x - x) < half + a.half && Math.abs(a.y - h) < 21)
      )
        continue;
      y = h;
      break;
    }
    if (y == null) return;
    this.spots.push({ x, y, half });
    const i = this.count++;
    let tag = this.labels[i];
    if (!tag) {
      tag = this.labels[i] = document.createElement('span');
      this.labelsBlock.append(tag);
    }
    tag.style.left = (100 * x) / width + '%';
    tag.style.top = (100 * y) / height + '%';
    tag.style.background = color;
    set(tag, text);
  }
  tick(o, camera) {
    const { q, m, g, t, booth } = o,
      b = q.crew[m.id],
      x = q.boss,
      c = q.city,
      d = this.nodes,
      tool = this.tool;
    this.root.hidden = g.paused;
    if (g.paused) return;
    if (!this.open) {
      this.open = true;
      document.body.classList.add('edOn');
    }
    const touch = g.input.touch,
      goal = b.goal,
      near = goal && dist(b, goal) < goal.reach;
    const age = t - q.start;
    this.root.classList.toggle('voting', !!q.intermission);
    this.poll.hidden = !q.intermission;
    if (q.intermission) {
      if (!d.Tray.hidden) this.toggle(false);
      set(
        d.Seal,
        (o.storageError
          ? this.es
            ? 'Error al guardar'
            : 'Save failed'
          : this.es
            ? 'Progreso guardado'
            : 'Checkpoint saved') +
          '   /   ' +
          (q.chapter + 1) +
          (this.es ? ' de ' : ' of ') +
          q.total,
      );
      set(d.Seconds, fmt(q.intermission - t) + 's');
      this.ballots.forEach((a, i) => {
        const [icon, name, count, key] = a.children,
          kind = q.poll[i];
        if (icon.dataset.kind !== String(kind)) {
          icon.dataset.kind = String(kind);
          icon.replaceChildren(forecastIcon(kind));
        }
        const n = team(q).filter((u) => u.pick === i).length;
        set(name, stormName(kind, this.es));
        set(count, n + ' ' + (this.es ? (n === 1 ? 'voto' : 'votos') : n === 1 ? 'vote' : 'votes'));
        set(
          key,
          touch
            ? b.pick === i
              ? this.es
                ? 'Elegido'
                : 'Your pick'
              : this.es
                ? 'Votar'
                : 'Vote'
            : g.input.pad
              ? ['D-pad left', 'View', 'D-pad right'][i]
              : String(i + 1),
        );
        a.setAttribute('aria-pressed', String(b.pick === i));
      });
      return;
    }
    const action = touch ? 'GO' : g.input.pad ? 'View' : 'L';
    const count = q.race ? (q.teamGame ? q.teamTotals[b.side] : b.meter) : q.progress;
    const stage =
      q.total > 1 ? (q.total === 100 ? 'Day ' : 'Ch. ') + (q.chapter + 1) + ' / ' + q.total + ' • ' : '';
    set(
      d.Book,
      stage +
        (q.undead ? 'Zombies' : q.teamGame ? 'Team ' + (b.side + 1) : 'Why TV') +
        '   ' +
        count +
        '/' +
        q.goal,
    );
    set(d.Time, time(q.deadline - t));
    set(d.Title, q.title);
    const target = goal ? prompts(goal.name, g.input) : 'Find the gold marker';
    set(
      d.Target,
      b.out
        ? 'Haunt rivals • no lives left'
        : b.ghost
          ? 'Haunt to return • ' + fmt(b.back - t) + 's'
          : b.edit
            ? 'Use the pit controls'
            : (near ? action + '  ' : '') +
              target +
              (!near && goal ? '  ·  ' + Math.ceil(dist(b, goal)) + ' m' : ''),
    );
    d.Target.classList.toggle('edReady', !!near);
    bar(d.Progress, count / q.goal);
    const w = q.world;
    const detail =
      q.map === 0 && b.nesting
        ? 'Pocket ' + b.nesting + (b.cold > t ? ' • Freezer City' : '')
        : q.map === 2
          ? ['Produce • Jurassic', 'Dairy • Medieval', 'Frozen • Ice Age'][b.era]
          : q.map === 3 && b.orbit > t
            ? 'Orbit • 7 nudge Gary'
            : q.map === 4
              ? 'Floor ' + q.floorNo
              : q.map === 5
                ? 'Car ' + (bogie(q, Math.round(b.z / 10)).id + 1) + ' • 2 refit'
                : q.map === 6 && b.under > t
                  ? 'Cart Metro • 7 ride'
                  : q.map === 7 && b.under > t
                    ? 'Air ' + fmt(b.breath) + ' • 7 loot'
                    : q.map === 8 && Math.abs(Math.hypot(b.x, b.z) - 23) < 6
                      ? '2 change rail • 7 ride'
                      : q.map === 9
                        ? laws[q.zones[(b.x > 0 ? 1 : 0) + (b.z > 0 ? 2 : 0)]] +
                          (b.gravity ? ' • ' + laws[b.gravity] + ' held' : '')
                        : q.map === 11 && !w.active
                          ? 'Hatching ' + Math.floor(w.hatch * 100) + '%'
                          : '';
    set(
      d.MapName,
      detail && age > 4
        ? touch
          ? detail.replace(/2 (refit|change)/, 'Build $1').replace('7 ', 'Scenery ')
          : detail
        : arenas[q.map][0],
    );
    set(d.Weather, prompts(stats(q, b, t), g.input));
    set(
      d.Pilot,
      'P' +
        (m.id + 1) +
        '  ' +
        (b.ghost ? 'Ghost' : fmt(b.hp) + ' HP') +
        (b.ko ? '    ' + b.ko + ' KOs' : ''),
    );
    set(d.Money, '$' + b.coins + '   ·   ' + b.points + ' pts');
    d.Pilot.style.color = colors[b.id % 8];
    bar(d.Life, b.ghost ? b.soul / 4 : b.hp / 100);
    d.Life.style.background = b.hp < 30 && !b.ghost ? css[1] : css[2];
    set(d.Gun, b.ghost ? haunting[b.role] : b.hero ? titans[b.hero - 1] : instruments[b.tool]);
    set(d.Gear, b.ghost ? '' : b.seat != null ? 'Crew' : b.ride ? 'Drive' : 'On foot');
    const ct = b.ghost
      ? 'Haunt • ' + (touch ? 'FIRE' : 'H')
      : b.seat != null
        ? 'Switch station'
        : q.task === 'city'
          ? 'Build ' + buildings[b.lot]
          : 'Use ' + moves[b.action];
    set(
      d.Use,
      b.edit
        ? 'Mount ' + (b.edit.slot + 1)
        : ct + (b.ride ? '   ·   ' + b.rig.kit.filter(Boolean).length + ' parts' : ''),
    );
    set(
      d.Power,
      b.power.length
        ? mutations[b.power.at(-1)] +
            (b.power.length > 1 ? '   +' + (b.power.length - 1) : '') +
            (b.shards > t ? ' • ' + fmt(b.shards - t) + 's' : '')
        : '',
    );
    set(
      this.hints,
      g.input.pad
        ? 'Stick move    RT fire    View goal    X ride    A jump    LB tools    RB use'
        : b.edit
          ? 'WASD adjust    J mount    K page    E apply    L done'
          : b.ghost
            ? 'WASD roam    J / K role    H haunt'
            : 'WASD move    H fire    J gear    L goal    R ride    Space jump    K cycle    E use',
    );
    set(
      this.voice,
      booth.station < 5 && m.apoc.expires > t
        ? m.apoc.dialogue
        : booth.station < 5 && booth.tagAt > t
          ? booth.tag
          : '',
    );
    if (this.station !== booth.station) {
      if (this.station != null) this.switchAt = t + 2.8;
      this.station = booth.station;
    }
    set(
      this.news,
      o.storageError
        ? 'Check storage • city save failed'
        : this.switchAt > t
          ? stations[booth.station]
          : q.until > t &&
              q.news !== q.title + ' • ' + arenas[q.map][0] &&
              q.news !== q.title + ' • ' + (finalRow(x)?.[0] || acts[x.id][0])
            ? q.news
            : '',
    );
    const intro = x.hp > 0 && x.intro > t;
    this.root.classList.toggle('podium', q.finished);
    if (q.finished && q.success) {
      const award = honorees(q).find((a) => a.id === b.id)?.award ?? 8;
      set(this.ribbon, 'P' + (b.id + 1) + '   /   ' + awards[award][0]);
    } else this.ribbon.hidden = true;
    this.center.classList.toggle('isIntro', !!intro && !q.finished);
    this.center.classList.toggle('isFinal', q.finished);
    this.center.hidden = !intro && !q.finished;
    if (!this.center.hidden) {
      set(
        this.center.firstElementChild,
        q.finished ? (q.success ? 'P' + (q.top + 1) + ' • MVP' : 'Time expired') : q.title,
      );
      set(
        this.center.lastElementChild,
        q.finished ? q.result : 'Act I   /   ' + (finalRow(x)?.[0] || acts[x.id][0]),
      );
    }
    this.intro.hidden = !!b.edit || !(x.hp > 0 || b.ghost || age < 7 || q.eventEnd > t || q.voteAt - t < 4);
    if (!this.intro.hidden) {
      const guide = b.ghost || x.hp || age < 7;
      set(
        d.What,
        x.hp
          ? 'Act ' + (x.phase + 1) + ' / 4   •   ' + (finalRow(x)?.[0] || acts[x.id][x.phase])
          : b.ghost
            ? 'Life after overtime'
            : age < 7
              ? 'The assignment'
              : q.eventEnd > t
                ? calamities[q.disaster]
                : 'Forecast in ' + fmt(q.voteAt - t) + 's',
      );
      d.Boss.parentElement.hidden = !x.hp;
      if (x.hp) bar(d.Boss, x.hp / x.max);
      set(
        d.Guide,
        guide
          ? prompts(info(q, b, t), g.input)
          : q.eventEnd > t
            ? ''
            : b.vote < 0
              ? 'Vote with ' + (touch ? 'Tools' : g.input.pad ? 'LB' : '6')
              : calamities[b.vote],
      );
    }
    tool.hidden = !b.edit;
    if (b.edit) {
      const [name, how] = pitText(q, b);
      set(tool.children[0], name);
      set(tool.children[1], how);
      set(
        tool.children[2],
        touch
          ? 'Stick adjusts • NEXT mount • CYCLE page • USE apply • GO done'
          : 'WASD adjust • J mount • K page • E apply • L done',
      );
    }
    if (!d.Tray.hidden) {
      const r = b.rig;
      const instructions = this.es ? notes(q, b) : info(q, b, t) + ' ' + arenas[q.map][5];
      set(
        d.Notes,
        (touch && !this.es ? 'Follow the gold trail. Hold FIRE to aim. ' : '') +
          prompts(instructions, g.input),
      );
      set(d.Skill, b.edit ? '' : tip(b, this.es));
      set(d.Station, stations[booth.station]);
      set(d.Watch, o.angle ? 'Follow camera' : 'Overhead camera');
      set(
        d.Extra,
        'City ' +
          (o.slot + 1) +
          '   ·   $' +
          c.funds +
          '   ·   ' +
          c.citizens +
          ' residents   ·   ' +
          bylaws[c.law] +
          '.   ' +
          b.power.map((i) => mutations[i]).join(' + '),
      );
      const list = [
        b.ride || b.seat != null ? 'Exit' : 'Board',
        buildings[b.lot],
        r.active ? 'Turn off' : 'Turn on',
        'Fuse • $5',
        b.hero ? 'Ultimate' : haunting[b.role],
        b.vote >= 0 ? calamities[b.vote] : 'Storm vote',
        'Use scenery',
        b.edit ? 'Editing' : 'Edit rig',
        'Repair',
        'Launch pod',
        'Exhibit',
        b.candidate < 0 ? 'Elect' : 'Vote P' + (b.candidate + 1),
        bylaws[b.law],
        buildings[b.lot],
        mutations[b.nextPower],
      ];
      list.forEach((s, i) => {
        const name = this.es ? esMoves[i] : enMoves[i],
          short = touch || g.input.pad;
        const title = this.buttons[i].firstElementChild;
        const showName = short || this.es || [1, 4, 5, 11, 12, 13, 14].includes(i);
        const main = short ? name : keycaps[i] + (showName ? '  ' + name : '');
        set(title, main);
        set(
          this.buttons[i].lastElementChild,
          showName && (s === name || i === 6 || (this.es && [3, 7, 8, 9, 10].includes(i))) ? '' : s,
        );
      });
    }
    if (touch) {
      set(this.reload, b.seat != null || b.ride ? 'EXIT' : 'RIDE');
      set(this.act, b.edit ? 'DONE' : b.ghost ? 'HAUNT' : 'GO');
      set(this.job, b.edit ? 'PAGE' : 'CYCLE');
      set(this.use, b.edit ? 'APPLY' : 'USE');
      set(d.Actions, 'Tools');
    }
    this.count = 0;
    this.spots = [];
    this.labelsBlock.hidden = !!o.view.world.intro;
    const warn = nearest(b, q.hazards, 7);
    if (warn) this.label(q, warn, t, warn.label + '!', 2.7, camera, '#ff9b87');
    for (const u of team(q))
      if (u !== b && !(u.disguise > t) && dist(b, u) < 24)
        this.label(
          q,
          u,
          t,
          'P' + (u.id + 1) + (u.ghost ? ' • Ghost' : ' • ' + fmt(u.hp)),
          4.25,
          camera,
          colors[u.id % 8],
        );
    const threat = nearest(
      b,
      q.mobs.filter((a) => !(a.friend > t)),
      9,
    );
    if (threat)
      this.label(
        q,
        threat,
        t,
        threat.species != null
          ? creatures[threat.species]
          : threat.sausage
            ? 'Loose link'
            : professions[threat.kind],
        threat.heavy ? 4.8 : 3.6,
        camera,
        '#ff9f96',
      );
    if (q.type === 'party' && [1, 9].includes(q.index)) {
      const lot = nearest(b, q.game.items, 6);
      if (lot)
        this.label(
          q,
          lot,
          t,
          lot.owner >= 0
            ? 'P' + (lot.owner + 1) + ' • +$' + lot.level
            : '$' + (q.index === 1 ? lot.value : 4),
          lot.level * 2 + 2.48,
          camera,
          lot.owner < 0 ? '#ffcc44' : colors[lot.owner % 8],
        );
    }

    for (let i = this.count; i < this.labels.length; i++) this.labels[i].hidden = true;
    if (!this.last || Math.abs(t - this.last) > 0.067) {
      this.radar(q, b, t);
      this.last = t;
    }
  }
}
