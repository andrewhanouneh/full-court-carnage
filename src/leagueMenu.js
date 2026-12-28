import { arms, modes, places, rides, mutations, raids, bases, leagueCfg, campaign } from './leagueData.js';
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
  panel.innerHTML = `<div class="mdFields" id="lpTop"></div><div id="lpBrief"><strong id="lpTitle"></strong><p id="lpHint"></p></div><div class="mdFields" id="lpLoad"></div>
 <p id="lpKeys">H fires • J cycles • K selects a job • L uses it. At the vehicle, use Board. Hold jump to fly. Select Fuse, press L on a weapon, then J to pick its partner. On a controller use D-pad down, left, right and View.</p>
 <div class="row"><button class="big" id="lpPlay"></button></div>
 <details><summary id="lpStats"></summary><p id="lpShelf"></p><div class="row" id="lpPerks"></div><div class="mdFields" id="lpStyle"></div></details>`;
  dialog.append(tab, classic, panel);
  const fields = {
    mode: ['Series', modes.map(([n, m]) => (m === 'versus' ? 'PVP' : m === 'match' ? 'CO-OP' : 'Z') + ' / ' + n)],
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
      ['mode', 'place'].includes(k) ? 'lpTop' : ['skin', 'avatar', 'voice'].includes(k) ? 'lpStyle' : 'lpLoad',
    ).append(row);
  }
  selectors.rate.value = 2;
  function values() {
    return settingsLeague(Object.fromEntries(Object.entries(selectors).map(([k, s]) => [k, +s.value])));
  }
  function refresh() {
    const c = values().league,
      [n, mode, hint] = modes[c.mode];
    for (const k of ['place', 'boss']) {
      selectors[k].disabled = campaign(c);
      if (campaign(c)) selectors[k].value = c[k];
    }
    if (c.mode === 4) selectors.ride.value = 0;
    selectors.boss.parentElement.hidden = mode === 'versus';
    selectors.ride.parentElement.hidden = campaign(c);
    selectors.ride.disabled = c.mode === 4;
    $('lpTitle').textContent = places[c.place] + '  /  ' + (mode === 'versus' ? rides[c.ride] : raids[c.boss]);
    $('lpHint').textContent = hint;
    $('lpPlay').textContent = host()
      ? 'Apply to room'
      : mode === 'versus' || c.mode === 11
        ? 'Create online room'
        : 'Play ' + n;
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
      if (g.tourConfig?.league) for (const [k, s] of Object.entries(selectors)) s.value = g.tourConfig.league[k];
      refresh();
    }
    dialog.scrollTop = 0;
  }
  tab.onclick = () => show(panel.hidden);
  panel.onchange = (e) => {
    e.stopPropagation();
    refresh();
  };
  $('lpPlay').onclick = () => {
    const cfg = values(),
      mode = modes[cfg.league.mode][1];
    dialog.close();
    if (host()) {
      g.tourConfig = cfg;
      g.net.setMode(mode === 'match' ? 'coop' : mode);
    } else if (mode === 'versus' || cfg.league.mode === 11) {
      g.openLobby();
      g.tourConfig = cfg;
      g.net.mode = mode === 'match' ? 'coop' : 'versus';
      g.net.create();
    } else g.newMatch(mode, null, cfg);
  };
  show(false);
  return show;
}
