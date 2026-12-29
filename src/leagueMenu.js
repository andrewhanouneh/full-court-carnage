import { disasterRoom, disasterFields } from './disasterMenu.js';
import { instruments } from './disasterData.js';
import { workshop } from './scrapMenu.js';
import { maps, giants, guns as showGuns, city, cityKey } from './infinityData.js';
import { bosses as newBosses, worlds, guns, rides as comicRides } from './complaintData.js';
import { weapons, titans, routeFor } from './unnecessaryData.js';
import { arms, modes, places, rides, mutations, raids, bases, leagueCfg, campaign } from './leagueData.js';
import { works } from './works.js';
import { footprint } from './footprint.js';
import { $ } from './ui.js';
export function settingsLeague(v) {
  const c = leagueCfg(v);
  return c
    ? {
        league: c,
        rule: modes[c.mode][1] === 'zombies' ? 13 : 0,
        map: bases[c.place],
        weapon: 0,
        boss: 0,
        rate: c.rate,
      }
    : null;
}
export function leagueMenu(g, dialog, host) {
  const stats = (g.save.league ??= {
    xp: 0,
    titles: [],
    cups: [],
    kills: 0,
    rank: 0,
    master: {},
    skills: [0, 0, 0],
    wins: 0,
  });
  const tab = document.createElement('button');
  tab.id = 'leagueTab';
  tab.textContent = 'Apocalypse League';
  const classic = document.createElement('div');
  const title = dialog.querySelector('h2');
  while (title.nextSibling) classic.append(title.nextSibling);
  const panel = document.createElement('section');
  panel.id = 'leaguePanel';
  panel.innerHTML = `<div class="mdFields" id="lpTop"></div><div id="lpBrief"><canvas aria-hidden="true" style="float:right;width:68px;height:68px;margin:0 0 4px 10px" id="lpMap" width="160" height="160"></canvas><strong id="lpTitle"></strong><p id="lpHint"></p></div><div class="mdFields" id="lpLoad"></div>
 <p id="lpKeys">H fires • J cycles • K selects a job • L uses it. Board near a vehicle. Steer with movement, sprint to boost and hold jump to fly. Pick Ride special for a stunt or Crowd vote to choose a disaster. Select Fuse, press L on a weapon, then J to pick its partner. On a controller use D-pad down, left, right and View.</p>
 <div class="row"><button class="big" id="lpPlay"></button></div>
 <details><summary id="lpStats"></summary><p id="lpShelf"></p><div class="row" id="lpPerks"></div><div class="mdFields" id="lpStyle"></div></details>`;
  dialog.append(tab, classic, panel);
  const fields = {
    mode: [
      'Series',
      modes.map(
        ([n, m], i) =>
          (i >= 254 && m === 'match' ? 'PLAY' : m === 'versus' ? 'PVP' : m === 'match' ? 'CO-OP' : 'Z') +
          ' / ' +
          n,
      ),
    ],
    ...disasterFields,
    stage: ['Infinity world', ['Director’s pick', ...maps]],
    titan: ['Infinity boss', ['Director’s pick', ...giants]],
    place: ['World', places],
    boss: ['Raid', raids],
    ride: ['Vehicle', rides],
    arm: ['Weapon', arms],
    mutation: ['Mutation', mutations],
    rate: ['Chaos', ['Mildly Concerning', 'Rowdy', 'Wild', 'Legally Unplayable']],
    avatar: ['Athlete', ['Rookie', 'Sprinter • LV 3', 'Tank • LV 6', 'Medic • LV 9']],
    skin: ['Team colors', ['Gold', 'Mint', 'Grape']],
    voice: ['Broadcast', ['Stadium', 'Arcade']],
  };
  const selectors = {};
  for (const [k, [label, items]] of Object.entries(fields)) {
    const row = document.createElement('label'),
      el = (selectors[k] = document.createElement('select'));
    el.id = 'lp' + k;
    row.textContent = label;
    items.forEach((x, i) => el.add(new Option(x, i)));
    row.append(el);
    $(
      ['mode', 'place', 'stage', 'titan', 'world'].includes(k)
        ? 'lpTop'
        : ['skin', 'avatar', 'voice'].includes(k)
          ? 'lpStyle'
          : 'lpLoad',
    ).append(row);
  }
  selectors.rate.value = 2;
  const editor = works(g, panel, selectors, stats, refresh);
  function values() {
    return settingsLeague({
      ...Object.fromEntries(Object.entries(selectors).map(([k, s]) => [k, +s.value])),
      ...editor.values(),
    });
  }
  const shelf = document.createElement('details');
  shelf.id = 'cityShelf';
  shelf.innerHTML =
    '<summary>Whyopolis • Crew record</summary><p></p><button type="button">Use guest city</button>';
  $('lpTop').after(shelf);
  function cityReport() {
    try {
      const c = city(JSON.parse(localStorage.getItem(cityKey)));
      shelf.querySelector('p').textContent =
        c.wins +
        ' contracts • $' +
        c.coins +
        ' • ' +
        c.lots.filter(Boolean).length +
        ' properties • ' +
        (giants.filter((_, i) => c.titles & (1 << i)).join(' / ') || 'No boss trophies yet');
      shelf.querySelector('button').disabled = !localStorage.getItem(cityKey + '-guest');
    } catch {
      shelf.querySelector('p').textContent = 'Storage unavailable';
    }
  }
  shelf.querySelector('button').onclick = () => {
    try {
      const old = localStorage.getItem(cityKey),
        v = localStorage.getItem(cityKey + '-guest');
      if (v) {
        localStorage.setItem(cityKey, JSON.stringify(city(JSON.parse(v))));
        localStorage.setItem(cityKey + '-guest', old || '{}');
        shelf.querySelector('button').textContent = 'Swap cities';
        cityReport();
      }
    } catch {
      shelf.querySelector('p').textContent = 'Storage unavailable';
    }
  };
  const showGarage = workshop($('lpTop'), g);
  const epic = disasterRoom(panel, selectors, editor, refresh, mutations);
  function refresh() {
    const c = values().league,
      [n, mode, hint] = modes[c.mode];
    const show = c.mode >= 213,
      disaster = c.mode >= 254;
    showGarage(c.mode);
    selectors.stage.parentElement.hidden = selectors.titan.parentElement.hidden = !show || disaster;
    selectors.place.parentElement.hidden = show;
    $('lpMap').hidden = show;
    $('lpKeys').hidden = show;
    $('cityShelf').hidden = !show || disaster;
    if (show && !disaster) cityReport();
    for (const k of ['place', 'boss', 'ride']) {
      selectors[k].disabled =
        campaign(c) || (c.mode >= 65 && (k === 'place' || k === 'boss' || (k === 'ride' && c.mode === 71)));
      if (selectors[k].disabled) selectors[k].value = c[k];
    }
    if (c.mode === 4) selectors.ride.value = 0;
    selectors.boss.parentElement.hidden = mode === 'versus' || c.mode >= 85;
    Array.from(selectors.arm.options).forEach((o, i) => {
      o.hidden =
        c.mode >= 85 &&
        i >= (disaster ? instruments : show ? showGuns : c.mode >= 159 ? guns : weapons).length;
      o.textContent =
        c.mode >= 85
          ? (disaster ? instruments : show ? showGuns : c.mode >= 159 ? guns : weapons)[i] || ''
          : arms[i];
    });
    if (
      c.mode >= 85 &&
      c.arm >= (disaster ? instruments : show ? showGuns : c.mode >= 159 ? guns : weapons).length
    )
      selectors.arm.value = 0;
    Array.from(selectors.ride.options).forEach(
      (o, i) => (o.textContent = (c.mode >= 159 ? comicRides : rides)[i]),
    );
    selectors.ride.parentElement.hidden = show || campaign(c) || c.mode === 71;
    editor.update(c);
    hostButton.hidden = host() || c.mode < 17 || mode === 'versus' || c.mode === 60;
    joinButton.hidden = !disaster || host() || g.net.on;
    hostButton.textContent = disaster ? 'Host room' : 'Host this event';
    $('lpTitle').textContent = show
      ? 'Infinity / ' + n
      : c.mode >= 205
        ? 'Planet League / ' + n
        : c.mode >= 159
          ? worlds[routeFor(c.mode).theme] + ' / ' + newBosses[routeFor(c.mode).boss]
          : c.mode >= 85
            ? places[c.place] +
              ' / ' +
              (mode === 'zombies' || (c.mode >= 122 && c.mode !== 136) ? titans[routeFor(c.mode).boss] : n)
            : places[c.place] + '  /  ' + (mode === 'versus' ? rides[c.ride] : raids[c.boss]);
    const plan = footprint(
      bases[c.place],
      [155, 156, 189, 190].includes(c.mode)
        ? 16
        : [65, 66, 81, 82, 83, 84, 137, 138].includes(c.mode)
          ? 15
          : c.place,
    );
    const ctx = $('lpMap').getContext('2d');
    const scale = 72 / Math.max(plan.width, -plan.start, plan.end);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 160, 160);
    ctx.translate(80, 80);
    ctx.beginPath();
    for (const [x, z] of plan.points) ctx.lineTo(x * scale, z * scale);
    ctx.closePath();
    ctx.fillStyle = '#142039';
    ctx.fill();
    ctx.strokeStyle = '#36ddce';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = '#ffc64b';
    ctx.strokeRect(-8 * scale, -15 * scale, 16 * scale, 30 * scale);
    $('planetFiles').refresh();
    if (c.mode >= 205) {
      ctx.clearRect(-80, -80, 160, 160);
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.fillStyle = '#eb7628';
      ctx.fill();
      ctx.strokeStyle = '#17162f';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 31, 68, 0.5, 0, Math.PI * 2);
      ctx.moveTo(-60, -32);
      ctx.lineTo(60, 32);
      ctx.stroke();
    }
    $('lpHint').textContent = show
      ? hint +
        (c.mode === 235 || c.mode === 236
          ? ' • Space jump • R drop cargo'
          : ' • WASD move • L interact • H fire • J weapon • K fuse • Space jump')
      : c.mode >= 205
        ? hint + ' • Checkpoints save in this browser.'
        : hint +
          (c.mode >= 85 ? ' • L at center for mayhem. H fires, J cycles.' : '') +
          ' • ' +
          (plan.end - plan.start) +
          ' m long';
    $('lpPlay').textContent = host()
      ? 'Apply to room'
      : mode === 'versus' || c.mode === 11 || c.mode === 60
        ? 'Create online room'
        : 'Play ' + n;
    epic.update(c);
    const level = Math.min(100, 1 + Math.floor(stats.xp / 100));
    for (const o of selectors.avatar.options) o.disabled = level < +o.value * 3;
    if (selectors.avatar.selectedOptions[0]?.disabled) selectors.avatar.value = 0;
    $('lpStats').textContent =
      'Locker room   /   Level ' + level + ' · Prestige ' + stats.rank + ' · ' + stats.kills + ' KOs';
    const day = Math.floor(Date.now() / 86400000);
    $('lpShelf').textContent = [
      'Today • 5 KOs ' +
        (stats.day === day ? stats.daily : 0) +
        '/5   |   This week • 3 raids ' +
        (stats.week === Math.floor(day / 7) ? stats.weekly : 0) +
        '/3',
      'Cups • ' + (stats.cups.map((i) => raids[i]).join(' / ') || 'Beat a raid boss'),
      'Honors • ' + stats.titles.join(' / '),
      'Mastery • ' +
        Object.entries(stats.master)
          .map(([i, n]) => arms[i] + ' × ' + n)
          .join(' / '),
    ].join('\n');
    $('lpPerks').replaceChildren();
    ['Strength', 'Speed', 'Health', 'Prestige'].forEach((k, i) => {
      const b = document.createElement('button');
      b.className = 'alt';
      b.textContent = k + (i === 3 ? '' : ' ' + stats.skills[i] + '/5');
      b.disabled =
        i === 3
          ? level < 100
          : stats.skills[i] >= 5 || stats.skills.reduce((a, b) => a + b, 0) >= Math.floor(level / 2);
      b.onclick = () => {
        if (i === 3) {
          stats.rank++;
          stats.xp = 0;
          selectors.avatar.value = 0;
        } else stats.skills[i]++;
        g.persist();
        refresh();
      };
      $('lpPerks').append(b);
    });
  }
  function show(on) {
    classic.hidden = on;
    panel.hidden = !on;
    title.textContent = on ? 'Apocalypse League' : 'Absolute Madness';
    tab.textContent = on ? 'Back to Absolute Madness' : 'Play Apocalypse League';
    if (on) {
      if (g.tourConfig?.league)
        for (const [k, s] of Object.entries(selectors))
          if (g.tourConfig.league[k] != null) s.value = g.tourConfig.league[k];
      refresh();
    }
    dialog.scrollTop = 0;
  }
  const hostButton = document.createElement('button');
  hostButton.className = 'alt';
  hostButton.textContent = 'Host this event';
  hostButton.id = 'whyHost';
  const joinButton = document.createElement('button');
  joinButton.id = 'whyJoin';
  joinButton.type = 'button';
  joinButton.textContent = 'Join by code';
  joinButton.onclick = () => {
    const cfg = values();
    epic.store(cfg.league);
    dialog.close();
    g.openLobby();
    $('lbIn2').focus();
  };
  $('lpPlay').after(hostButton, joinButton);
  hostButton.onclick = () => {
    const cfg = values(),
      kind = modes[cfg.league.mode][1];
    if (cfg.league.mode >= 254) epic.store(cfg.league);
    dialog.close();
    g.openLobby();
    g.tourConfig = cfg;
    g.net.mode = kind === 'match' ? 'coop' : kind;
    g.net.create();
  };
  tab.onclick = () => show(panel.hidden);
  panel.onchange = (e) => {
    e.stopPropagation();
    refresh();
  };
  $('lpPlay').onclick = () => {
    const cfg = values(),
      mode = modes[cfg.league.mode][1];
    if (cfg.league.mode >= 254) epic.store(cfg.league);
    dialog.close();
    if (host()) {
      g.tourConfig = cfg;
      g.net.setMode(mode === 'match' ? 'coop' : mode);
    } else if (mode === 'versus' || cfg.league.mode === 11 || cfg.league.mode === 60) {
      g.openLobby();
      g.tourConfig = cfg;
      g.net.mode = mode === 'match' ? 'coop' : mode;
      g.net.create();
    } else g.newMatch(mode, null, cfg);
  };
  show(false);
  show.select = editor.select;
  return show;
}
