import { spanish, guideLanguage } from './disasterGuide.js';
import { card, isBooked, FIRST } from './booked/program.js';
import {weapons} from './unnecessaryData.js';
import { booth } from './snapshot.js'
import { leagueMenu,settingsLeague } from './leagueMenu.js'
import { modes,places,arms } from './leagueData.js'
import {blueprint} from './blueprint.js'
import { cabinet } from './cabinet.js';
import { $, UI } from './ui.js';
import { games, venues, gear, bosses, powers } from './tour.js';
import { Madness } from './madness.js';
import { getEdition, isSeriesAllowed, showUpgradeModal } from './edition.js';

export function settings(cfg) {
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) return null;
  if (cfg.league) return settingsLeague(cfg.league);
  const valid = (n, len) => (Number.isInteger(n) && n >= 0 && n < len ? n : 0);
  return {
    map: valid(cfg.map, Math.min(12, venues.length)),
    rule: valid(cfg.rule, games.length),
    rate: valid(cfg.rate, 4),
    weapon: valid(cfg.weapon, Math.min(10, gear.length)),
    boss: valid(cfg.boss, Math.min(8, bosses.length)),
  };
}
export function setup(g) {
  const dialog = document.createElement('dialog');
  dialog.id = 'festival';
  dialog.addEventListener('keydown', (e) => e.stopPropagation());
  dialog.innerHTML = `<form method="dialog"><button class="alt" aria-label="Close">Close</button></form>
 <small>FULL COURT CARNAGE  /  WORLD TOUR</small><h2>Absolute Madness</h2>
 <div class="mdFields"><label>Rulebook<select id="mdRule"></select></label><label>Venue<select id="mdArena"></select></label></div>
 <div id="mdPlan"><canvas id="mdShape" width="240" height="240"></canvas><div><strong id="mdLayout"></strong><p id="mdInfo"></p></div></div><div class="mdFields"><label>Bonus gear<select id="mdGear"></select></label>
 <label>Disasters<select id="mdRate"></select></label><label>Opening boss<select id="mdBoss"></select></label></div>
 <p id="mdHelp">Hold H to fire bonus gear. J cycles gear or uses a nearby workshop. Take mint lifts to the gold routes. Shoot red switches to fire traps or slam through bridges. Break four striped crates to unlock the vault. On a controller, use D-pad down and left.</p>
 <div class="row"><button class="big" id="mdLaunch"></button><button class="alt" id="mdClear">Classic rules</button></div>
 <details><summary>Trophies &amp; prestige</summary><canvas id="mdCase" style="width:100%;height:auto" aria-label="Tour boss trophy cabinet"></canvas><div id="mdShelf"></div><button class="alt" id="mdPrestige">Prestige</button><button class="alt" id="mdPerk">Permanent stamina</button></details></dialog>`;
  document.body.append(dialog);
  const rawTour = g.save.tour && typeof g.save.tour === 'object' && !Array.isArray(g.save.tour) ? g.save.tour : {};
  const finInt = (v, hi = 1e9) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(0, Math.floor(v))) : 0);
  const rawMaster = rawTour.master && typeof rawTour.master === 'object' && !Array.isArray(rawTour.master) ? rawTour.master : {};
  const master = {};
  for (const [k, v] of Object.entries(rawMaster)) {
    const idx = Number(k);
    if (Number.isInteger(idx) && idx >= 0 && idx < gear.length) master[k] = finInt(v);
  }
  const stats = (g.save.tour = {
    ...rawTour,
    wins: finInt(rawTour.wins),
    cups: Array.isArray(rawTour.cups) ? [...new Set(rawTour.cups.filter((i) => Number.isInteger(i) && i >= 0 && i < bosses.length))] : [],
    xp: finInt(rawTour.xp),
    rank: finInt(rawTour.rank, 9999),
    master,
    badges: Array.isArray(rawTour.badges) ? rawTour.badges.filter((b) => typeof b === 'string').slice(0, 64) : [],
    boots: finInt(rawTour.boots, 5),
  });
  const fill = (id, list) => list.forEach((x, i) => $(id).add(new Option(x, i)));
  fill(
    'mdRule',
    games.map(([n, m]) => (m === 'versus' ? 'PVP' : m === 'zombies' ? 'ZOMBIES' : 'CO-OP') + '  /  ' + n),
  );
  fill(
    'mdArena',
    venues.map((v) => v[0]),
  );
  fill('mdGear', gear.slice(0, 10));
  fill('mdRate', ['Quiet', 'Regular', 'Wild', 'Maximum']);
  fill('mdBoss', bosses.slice(0, 8));
  const read = () => ({
    rule: +$('mdRule').value,
    map: +$('mdArena').value,
    rate: +$('mdRate').value,
    weapon: +$('mdGear').value,
    boss: +$('mdBoss').value,
  });
  function shelf() {
    cabinet($('mdCase'), stats.cups, bosses);
    $('mdShelf').textContent =
      'Prestige ' +
      stats.rank +
      '   •   ' +
      stats.xp +
      ' XP   •   ' +
      stats.wins +
      ' wins   •   Shoes +' +
      stats.boots +
      '\n' +
      bosses
        .map(
          (s, i) => (stats.cups.includes(i) ? '★ ' : '☆ ') + (i === 8 && !stats.cups.includes(i) ? 'Secret' : s),
        )
        .join('   ') +
      '\n' +
      stats.badges.join('  •  ') +
      '\n' +
      Object.keys(stats.master)
        .map((k) => gear[k] + ' × ' + stats.master[k])
        .join('    ');
    $('mdPrestige').disabled = stats.xp < 1000;
    $('mdPrestige').textContent = 'Prestige • 1,000 tour XP';
    $('mdPerk').disabled = stats.xp < 150 || stats.boots >= 5;
    $('mdPerk').textContent = stats.boots >= 5 ? 'Max stamina' : 'Faster shoes • 150 XP';
  }
  $('mdPrestige').onclick = () => {
    if (stats.xp >= 1000) {
      stats.rank++;
      stats.xp -= 1000;
      g.persist();
      shelf();
    }
  };
  $('mdPerk').onclick = () => {
    if (stats.xp >= 150 && stats.boots < 5) {
      stats.boots++;
      stats.xp -= 150;
      g.persist();
      shelf();
    }
  };
  booth(g);let room = false;
  const tab=leagueMenu(g,dialog,()=>room);
  function refresh() {
    const { rule, map } = read(),
      [, mode, hint] = games[rule];
    $('mdLayout').textContent=blueprint($('mdShape'),map)
    $('mdInfo').textContent = hint + '  ' + venues[map][1] + '.';
    $('mdLaunch').textContent = room
      ? 'Apply to room'
      : mode === 'versus'
        ? 'Create online room'
        : 'Play ' + (mode === 'match' ? 'solo' : 'Zombies');
    $('mdClear').hidden = !room;
  }
  dialog.onchange = refresh;
  function open(host) {
    g.audio.init();
    g.audio.sfx('click');
    room = host;
    if (host && !g.net.host) return;
    if (g.tourConfig) {
      const { map, rule, rate, boss, weapon } = g.tourConfig;
      for (const [id, v] of Object.entries({ Arena: map, Rule: rule, Rate: rate, Boss: boss, Gear: weapon }))
        $('md' + id).value = v;
    }
    refresh();
    shelf();
    tab(!!g.tourConfig?.league);dialog.showModal();
  }
  $('mdRate').value = 2;
  $('mdOpen').onclick = () => (getEdition().isDemo ? showUpgradeModal('Absolute Madness') : open(false));
  $('leagueOpen').onclick = () => { if (getEdition().isDemo) return showUpgradeModal('Apocalypse League'); open(false); tab(true); };
  const launch = (r) => { if (getEdition().isDemo && !isSeriesAllowed(r)) return showUpgradeModal('This WhyWorld Event'); open(false); tab(true); tab.select(r); }; g.browseSeries = launch;
  $('worldOpen').onclick = () => launch(getEdition().isDemo ? getEdition().spotlight[0] : 17);
  $('edOpen').onclick = () => (getEdition().isDemo ? showUpgradeModal('Infinity War') : launch(254));
  $('bookOpen').onclick=()=>launch(FIRST);
  const query = new URLSearchParams(location.search);
  const key = query.get('series');
  if (key && /^\d+$/.test(key) && modes[+key] && !query.get('room')) {
    const ready = () => {
      if (g.net.on || g.state === 'play') return;
      if (g.state !== 'menu') return setTimeout(ready, 150);
      if (getEdition().isDemo && !isSeriesAllowed(+key)) return showUpgradeModal('This WhyWorld Event');
      if(isBooked(+key)&&['es','en'].includes(query.get('lang'))) guideLanguage(query.get('lang')==='es');
      launch(+key);
      if(isBooked(+key)&&query.get('last')==='1')$('bdLast').checked=true;
      const design = query.get('design');
      if (+key === 62 && design) {
        $('blueprintCode').value = design.slice(0, 50);
        $('readCode').click();
      }
      // A guide link can prefill a local practice lobby. Never open or start
      // an online room on behalf of a visitor, or write a stored loadout.
      if (query.get('bench') === 'practice') {
        const team = query.get('team'), level = query.get('level');
        tab.practice({
          fill: /^[2-8]$/.test(team) ? +team : 4,
          level: /^[0-2]$/.test(level) ? +level : 1,
          tactics: query.get('order'),
        });
      }
    };
    setTimeout(ready, 200);
  }
  $('mdRoom').onclick = () => open(true);
  $('mdClear').onclick = () => {
    g.tourConfig = null;
    g.net.roster();
    dialog.close();
  };
  $('mdLaunch').onclick = () => {
    const cfg = read(),
      mode = games[cfg.rule][1];
    dialog.close();
    if (room) {
      g.tourConfig = cfg;
      g.net.setMode(mode === 'match' ? 'coop' : mode);
      return;
    }
    if (mode === 'versus') {
      g.openLobby();
      g.tourConfig = cfg;
      g.net.mode = 'versus';
      g.net.create();
      return;
    }
    g.newMatch(mode, null, cfg);
  };
}
export function begin(g) {
  g.mad?.destroy();
  g.mad = g.tourConfig ? new Madness(g, g.tourConfig) : null;
  $('madHud').hidden = !g.mad;
  $('madTouch').hidden = !g.mad;
}
export function lobby(g) {
  $('mdRoom').hidden = !g.net.host;
  const cfg = g.tourConfig;
  const l = cfg?.league;
  const pick = (list, i, fallback = '') => (Number.isInteger(i) && i >= 0 && i < list.length ? list[i] : fallback);
  if (l && typeof l === 'object') {
    const m = pick(modes, l.mode, null);
    if (!m) {
      $('mdRoomLabel').textContent = '';
      return;
    }
    if(isBooked(l.mode)){
      const es=spanish(),event=card(l.mode,es);
      $('mdRoomLabel').textContent=event.title+' • '+event.label+
        (l.lastPlay?(es?' • Último tiro':' • Last shot'):'')+
        (es?' • Los BOT completan cuatro plazas':' • BOT players fill to four');
      return;
    }
    if (l.mode >= 254) {
      const slot = Number.isInteger(l.slot) && l.slot >= 0 ? l.slot + 1 : 1;
      const es=spanish();
      $('mdRoomLabel').textContent = m[0] + ' • ' + (m[1] === 'zombies' ? (es?'Zombis':'Zombies') : (es?'Multijugador':'Multiplayer')) + (es?' • Ciudad del anfitrión ':' • Host city ') + slot;
      return;
    }
    const p = pick(places, l.place, '');
    const armList = l.mode >= 85 ? weapons : arms;
    const a = pick(armList, l.arm, '');
    $('mdRoomLabel').textContent = `${m[0]} • ${p} • ${a}`;
    return;
  }
  if (cfg && typeof cfg === 'object') {
    const gm = pick(games, cfg.rule, null);
    const vn = pick(venues, cfg.map, null);
    const gr = pick(gear, cfg.weapon, '');
    $('mdRoomLabel').textContent = gm && vn ? `${gm[0]} • ${vn[0]} • ${gr}` : '';
    return;
  }
  $('mdRoomLabel').textContent = '';
}
