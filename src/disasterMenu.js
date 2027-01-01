import { transfers } from './passportMenu.js'
import { startingKit } from './disasterTips.js';
import { installGuide, brief, terrain } from './disasterGuide.js';
import { editorFor } from './disasterEditor.js';
import {
  arenas,
  titans,
  mutations,
  calamities,
  instruments,
  disasterFor,
  haunting,
  buildings,
  bylaws,
  chapters,
} from './disasterData.js';
import { stampCount, stunts } from './sideShow.js'
import { loadCity, exportCity, importCity, cityFile, swapCity } from './disasterSave.js';
import { payloads } from './disasterRules.js';
import { key, valid } from './scrap.js';
import { $ } from './ui.js';
export const loadoutKey = 'why-everything-loadout';
export function readLoadout() {
  try {
    return JSON.parse(localStorage.getItem(loadoutKey)) || {};
  } catch {
    return {};
  }
}
export const disasterFields = {
  world: ['World', ['Story route', ...arenas.map((a) => a[0]), 'My arena', 'Rival arena']],
  slot: ['City file', ['City 1', 'City 2', 'City 3']],
  ghostJob: ['Afterlife', haunting],
  forecast: ['Secret disaster', calamities],
  pattern: ['Delivery', payloads],
  hero: ['New Game Plus', ['Pilot', ...titans]],
};
export function disasterRoom(panel, selectors, editor, refresh, oldMutations) {
  const h = panel.closest('dialog');
  const title = h.querySelector('h2');
  const quick = document.createElement('nav');
  quick.id = 'edEvents';
  quick.setAttribute('aria-label', 'Everything Disaster');
  quick.innerHTML = `<style>
 #festival.edMenu{width:min(820px,96vw);background:#15162c;color:#fff8e6;border:2px solid #6bf4ce;padding:clamp(15px,2.5vw,32px);font:650 16px system-ui;line-height:1.4}
 #festival.edMenu [hidden],#festival.edMenu #whyWorks,#festival.edMenu #lpPlay[hidden]{display:none!important}
 #festival.edMenu #leagueTab{font:700 13px system-ui;background:none;color:#dddff8;padding:0 0 12px;min-height:28px;border:none}
 #festival.edMenu h2{font-size:clamp(24px,4.6vw,39px);line-height:1.08;color:#fff4d5;margin:7px 0 5px;max-width:87%}
 #festival.edMenu label{font:800 11px/1.3 system-ui;color:#83f9d2;letter-spacing:.055em}
 #festival.edMenu select,#edFiles textarea{font:600 15px/1.2 system-ui;background:#262949;border:1px solid #6b6e95;border-radius:9px;color:#fff;min-height:44px;padding:8px 9px}
 #festival.edMenu #lpBrief{margin:12px 0;background:#20223c;padding:12px 15px;letter-spacing:0;border-radius:10px;border:1px solid #363951}
 #edGearGuide>div{background:#20223c;border-radius:9px;padding:8px 14px;display:grid;gap:13px;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr))}
 #edGearGuide p{font:540 14px/1.36 system-ui;color:#e4e7ff;margin:0}
 #edGearGuide strong{font-weight:800;color:#ffda67;display:block;margin-bottom:2px}
 #festival.edMenu #lpBrief strong{color:#ffda67;display:block;font:850 18px/1.28 system-ui}
 #festival.edMenu #lpBrief p,#edFiles p,#edPreset p{font:540 14px/1.4 system-ui;white-space:pre-line;letter-spacing:0;color:#d6daef;margin:6px 0}
 #festival.edMenu #lpBrief p{margin-bottom:0}
 #festival.edMenu #lpLoad,#festival.edMenu #lpTop{gap:10px}
 #festival.edMenu #lpTop{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr)}
 #festival.edMenu #lpLoad{grid-template-columns:repeat(3,minmax(0,1fr))}
 #festival.edMenu #lpPlay,#festival.edMenu #whyHost,#edFiles button,#edEvents button,#edPreset button{padding:10px 14px;border-radius:8px;letter-spacing:0;border:1px solid #63678b;color:#f7f3e9;background:#252949;box-shadow:none;font:720 14px/1.3 system-ui;min-height:42px;white-space:normal;text-transform:none}
 #festival.edMenu #lpPlay{background:#ffcf44;color:#11142f;border:0;font:850 17px system-ui;flex:1;min-height:51px}
 #festival.edMenu #whyHost{background:#68ecc7;color:#14152d;font-size:16px;border:0;min-height:51px}
 #festival.edMenu #whyJoin{background:#252949;color:#fff8ee;min-height:51px;font:800 16px/1.16 system-ui;border:1px solid #787fa4;border-radius:8px;text-transform:none;letter-spacing:0;padding:8px 16px;box-shadow:none}
 #festival.edMenu #lpTitle{text-wrap:balance}
 #festival.edMenu #edVersion{display:block;margin:8px 0 0;padding:5px 2px;font:750 14px/1.2 system-ui;color:#a4fbe2;background:none;box-shadow:none;border:0;text-align:left;letter-spacing:0;text-transform:none;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
 #festival.edMenu #edVersion:hover{color:#ffde82}
 #festival.edMenu .edLaunch{display:flex;flex-wrap:wrap;gap:7px;margin:12px 0}
 #festival.edMenu #whyBots{color:#ffe391;background:#28213c;border:1px solid #9480b3;text-transform:none;font:800 16px/1.1 system-ui;min-height:51px;border-radius:8px;box-shadow:none;padding:10px 14px}
 @media(max-width:620px){#festival.edMenu .edLaunch{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}#festival.edMenu #whyBots{font-size:14px;min-height:44px;padding:8px 5px}#festival.edMenu #lpPlay:only-of-type{grid-column:1/-1}}
 #festival.edMenu summary{font:750 15px/1.35 system-ui;color:#7beecd;letter-spacing:0;padding:5px 0;cursor:pointer}
 #festival.edMenu #scrapLab summary{padding:3px}
 #festival.edMenu details{margin:10px 0}
 #festival.edMenu #edEvents{display:flex;gap:6px;overflow-x:auto;padding:3px 2px 10px;scrollbar-width:thin}
 #festival.edMenu #edEvents button{flex:0 0 auto;white-space:nowrap;background:#232744;border-color:#454b70;padding:8px 11px}
 #festival.edMenu #edEvents button[aria-pressed=true]{color:#12162c;background:#7ef3d9;border-color:transparent}
 #festival.edMenu :focus-visible{outline:3px solid #ffcf44;outline-offset:2px}
 #festival.edMenu #edEvents button:hover,#festival.edMenu #edPreset button:hover,#edFiles button:hover{border-color:#ffc849}
 #edFiles,#edPreset{background:#1e2037;border-radius:11px;padding:8px 13px;text-align:left}
 #edTransfer{margin:14px 0;padding:14px 0;border-block:1px solid #5e6085;color:#fff}
 #edTransfer strong{font:750 17px/1.2 system-ui}
 #edTransfer #edInclude:not([hidden]){display:flex;gap:9px;align-items:center;font:600 15px/1.4 system-ui}
 #edTransfer input[type=checkbox]{width:21px;height:21px;flex:none;accent-color:#a5ef71}
 #edTransfer [hidden]{display:none!important}
 #edFiles #edInstall{background:#a4ef8a;color:#18192a}
 #edFiles textarea{width:100%;resize:vertical;min-height:70px;margin:8px 0;box-sizing:border-box}
 #edFiles button{margin:3px}#edFiles button:disabled{opacity:.55}
 #festival.edMenu #edResult{color:#ffd655}
 #festival.edMenu :focus-visible{outline:3px solid #ffdc63;outline-offset:2px}
 #festival.edMenu #edPreset #edLanguage{margin:6px 0;border-color:#84eed8}
 #festival.edMenu #edPreset details>p{columns:2;line-height:1.8;font-size:13px;font-variant-numeric:tabular-nums}
 @media(max-width:620px){
 #festival.edMenu{max-height:95dvh}#festival.edMenu #lpLoad,#festival.edMenu #lpTop{grid-template-columns:repeat(2,minmax(0,1fr))}
 #festival.edMenu #edEvents{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
 #festival.edMenu #edEvents button{padding:7px 2px;font-size:12px;min-width:0;min-height:40px}
 #festival.edMenu #lpTop label:first-child{grid-column:1/-1}
 #festival.edMenu #lpTop label:has(#lpworld){grid-column:1/-1}
 #festival.edMenu #lpBrief{padding:9px 11px}
 #festival.edMenu #lpBrief p{font-size:13px}
 #festival.edMenu #lpPlay,#festival.edMenu #whyHost,#festival.edMenu #whyJoin{font-size:14px;padding:8px 4px;min-width:0;flex:1;line-height:1.22}
 #festival.edMenu #edVersion{margin-top:3px;min-height:36px}
 #festival.edMenu #lpBrief p{line-height:1.45}

 #festival.edMenu h2{font-size:26px}
 #festival.edMenu #edEvents{padding-bottom:8px}
 }
 </style>`;
  const nav = [
    ['War', 254, 255],
    ['Party', 256, 285],
    ['Zombies', 286, 290],
    ['City', 291, 292],
    ['Lab', 293, 294],
    ['Bosses', 295, 312],
    ['Roulette', 313, 314],
    ['Carrier', 315, 316],
  ];
  const buttons = nav.map(([name, i, j]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.onclick = () => editor.select(i);
    quick.append(button);
    return [button, i, j];
  });
  const files = document.createElement('details');
  files.id = 'edFiles';
  files.innerHTML = `<summary>Whyopolis • Saves and invasion codes</summary><p id="edReport"></p>
 <button type="button" id="edSwap">Swap with guest city</button>
 <button type="button" id="edExhibit">Load exhibition rig</button>
 <p>Invite your friends back to this save by hosting the same city file. Each guest gets a separate copy on this device. Swapping keeps the old town in the guest slot.</p>
 <p>For chapter 14 of Infinity War, trade a town with another crew. A code includes buildings, the exhibition rig and the arena. Play the imported layout with Rival arena. Importing sets a rival without replacing your town.</p>
 <textarea id="edTown" maxlength="8500" aria-label="Town code" spellcheck="false" placeholder="Town code"></textarea>
 <button type="button" id="edExport">Show code</button>
 <button type="button" id="edImport">Set rival city</button><p aria-live="polite" id="edResult"></p>`;
  const preset = document.createElement('details');
  preset.id = 'edPreset';
  preset.innerHTML =
    '<summary>Controls and joining a room</summary><p>Follow the gold trail. WASD steers, H fires, L uses the objective, J changes weapons, R boards and Space jumps. K cycles actions and E uses one. Q opens tools. Number keys 1 to 0 plus Z, X, B, N and M are shortcuts. F changes radio and C moves the camera.</p><p>Touch players can use the stick, GO, FIRE and Tools. On a controller, use the left stick, right trigger, View for the objective and the D-pad for gear and tools.</p><p>Join by code saves your gear and opens the room screen. The host supplies the world and checkpoints. War begins with a mower for everyone.</p><button id="edGearSave">Save guest loadout</button><p role="status" id="edLoadStatus"></p>';
  const alternate = document.createElement('button');
  alternate.id = 'edVersion';
  alternate.type = 'button';
  $('lpBrief').append(alternate);
  const guide = installGuide(preset, refresh);
  panel.prepend(quick);
  $('lpLoad').after(files, preset);
  const kitInfo = startingKit($('lpLoad'));
  const launch = $('lpPlay').parentElement;
  launch.classList.add('edLaunch');
  const slot = () => +selectors.slot.value;
  const reload = editorFor(files, slot, selectors.world);
  const syncTransfers=transfers(files,slot,()=>{reload(true,true);refresh()})
  const profile = readLoadout();
  function store(c) {
    try {
      localStorage.setItem(
        loadoutKey,
        JSON.stringify(
          Object.fromEntries(
            ['slot', 'arm', 'ghostJob', 'hero', 'forecast', 'pattern', 'mutation'].map((k) => [k, c[k]]),
          ),
        ),
      );
      return true;
    } catch {
      return false;
    }
  }
  $('edGearSave').onclick = () => {
    const c = Object.fromEntries(Object.entries(selectors).map(([k, s]) => [k, +s.value]));
    $('edLoadStatus').textContent = store(c)
      ? 'Saved. Choose Join by code to meet your crew.'
      : 'Storage unavailable.';
  };
  const status = (s) => ($('edResult').textContent = s);
  $('edExport').onclick = () => {
    const c = loadCity(slot());

    $('edTown').value = exportCity(c);
    $('edTown').select();
    status('Copy the selected town code.');
  };
  $('edImport').onclick = () => {
    const ok = importCity(slot(), $('edTown').value.trim());
    refresh();
    status(
      ok ? 'Rival city ready. Choose Rival arena to play their layout.' : 'That code could not be loaded.',
    );
  };
  $('edExhibit').onclick = () => {
    const c = loadCity(slot());
    if (!valid(c.trophyRig)) return status('Exhibit a machine with Z first.');
    try {
      localStorage.setItem('why-wreck', JSON.stringify(c.trophyRig));
      status('Exhibition copied. Open Scrapyard and choose Recover last race layout.');
    } catch {
      status('Storage unavailable.');
    }
  };
  $('edSwap').onclick = () => {
    try {
      const ok = swapCity(slot());
      reload(true, true);
      refresh();
      status(ok ? 'Your guest and host cities traded places.' : 'No guest save in this slot.');
    } catch {
      status('Storage unavailable.');
    }
  };
  let current = null,
    prior,
    loaded = false;
  function update(c) {
    const active = c.mode >= 254 && c.mode <= 316;
    const changing = active !== current;
    h.classList.toggle('edMenu', active);
    for (const k of Object.keys(disasterFields)) selectors[k].parentElement.hidden = !active;
    files.hidden = preset.hidden = quick.hidden = !active;
    if (changing) {
      if (active) {
        prior = [selectors.arm.value, selectors.mutation.value];
        if (!loaded) {
          for (const k of ['slot', 'ghostJob', 'hero', 'forecast', 'pattern', 'mutation', 'arm'])
            if (Number.isInteger(profile[k]) && selectors[k].options[profile[k]])
              selectors[k].value = profile[k];
          loaded = true;
        }
        $('lpTop').after($('lpBrief'), launch, $('lpLoad'), $('scrapLab'), files, preset);
      } else if (current) {
        [selectors.arm.value, selectors.mutation.value] = prior;
        $('lpTop').after($('scrapLab'));
        $('lpKeys').before($('lpLoad'));
        $('lpKeys').after(launch);
        title.textContent = 'Apocalypse League';
      }
      for (const [i, o] of Array.from(selectors.mutation.options).entries()) {
        o.textContent = (active ? mutations : oldMutations)[i] || '';
        o.hidden = !o.textContent;
      }
      current = active;
    }
    reload(active);
    alternate.hidden = !active;
    if (!active) {
      kitInfo(false);
      return;
    }
    syncTransfers()
    title.textContent = 'The Everything Disaster';
    for (const [button, i, j] of buttons)
      button.setAttribute('aria-pressed', String(c.mode >= i && c.mode <= j));
    const town = loadCity(slot()),
      r = town.records, spec=disasterFor(c.mode), es=guide(spec);
    const tokens = titans.filter((_, i) => town.titles & (1 << i));
    const loop = town.loops.some((n) => n > 0);
    for (const [i, o] of Array.from(selectors.hero.options).entries())
      if (i) {
        o.disabled = !(loop && town.titles & (1 << (i - 1)));
        o.textContent = titans[i - 1] + (o.disabled ? ' • locked' : '');
      }
    if (selectors.hero.selectedOptions[0]?.disabled) selectors.hero.value = '0';
    $('edReport').textContent =
      'City ' +
      (slot() + 1) +
      ' • ' +
      town.sites.length +
      ' lots • ' +
      town.citizens +
      ' residents • $' +
      town.funds +
      ' • ' +
      town.wins +
      ' wins\nMayor P' +
      (town.mayor + 1) +
      ' • ' +
      bylaws[town.law] +
      ' • ' +
      town.rivals.length +
      ' rival lots\nWar • ' +
      chapters[r[0]] +
      '\nUndead War • ' +
      chapters[r[1]] +
      (town.derbies?(es?'\nVictorias postales • ':'\nPostage Due wins • ')+town.derbies:'')+
      (es?'\nRetos • ':'\nDares • ')+stampCount(town)+'/6'+(town.carnival?' • '+town.carnival+(es?' ganados':' won'):'')+
      (town.medals?'\n'+stunts.filter((_,i)=>town.medals&(1<<i)).map(a=>a[es?3:0]).join(' · '):'')+
      '\nMuseum • ' +
      (tokens.join(', ') || 'Defeat a boss to claim a trophy.') +
      '\n' +
      (loop
        ? 'New Game Plus • Earned bosses are playable.'
        : 'Finish a campaign to play as a defeated boss.');
    try {
      $('edSwap').disabled = !localStorage.getItem(cityFile(slot(), true));
    } catch {
      $('edSwap').disabled = true;
    }
    $('edExhibit').disabled = !town.trophyRig;
    selectors.pattern.parentElement.hidden = ![262, 263].includes(c.mode);
    selectors.forecast.parentElement.hidden = ![262, 263].includes(c.mode);
    selectors.world.options[14].disabled = !town.foreignField;
    if (selectors.world.value === '14' && !town.foreignField) selectors.world.value = '0';
    const world = +selectors.world.value;
    kitInfo(true, selectors, es);
    const zombie = spec.kind === 'zombies';
    alternate.hidden = spec.type === 'campaign';
    alternate.textContent = zombie
      ? es
        ? 'Cambiar a la versión normal'
        : 'Switch to standard'
      : es
        ? 'Jugar con zombis'
        : 'Switch to Zombies';
    alternate.onclick = () => editor.select(c.mode + (zombie ? -1 : 1));
    const idx =
      spec.type === 'war'
        ? spec.kind === 'zombies'
          ? 1
          : 0
        : spec.type === 'campaign'
          ? spec.index + 2
          : -1;
    const checkpoint = idx >= 0 ? ' • ' + (idx === 6 ? 'Day ' : 'Chapter ') + (r[idx] + 1) : '';
    $('lpTitle').textContent = spec.title + checkpoint;
    const info = $('lpHint'),
      touch = document.body.classList.contains('touch');
    info.lang = es ? 'es' : 'en';
    const surface =
      world === 13
        ? (es ? 'Tu arena en ' : 'Playing your arena in ') + arenas[town.field.map][0] + '.'
        : world === 14
          ? (es ? 'Arena rival en ' : 'Playing the rival arena in ') + arenas[town.foreignField.map][0] + '.'
          : world
            ? terrain(world - 1, es)
            : '';
    const keys = touch
      ? es
        ? 'Palanca para moverte • IR acción • TIRO disparar • SUBIR al vehículo'
        : 'Stick moves • GO goal • FIRE shoots • RIDE boards'
      : es
        ? 'WASD mover • H disparar • L acción • R subir • Espacio saltar • Q herramientas'
        : 'WASD move • H fire • L goal • R ride • Space jump • Q tools';
    info.textContent = [brief(spec, es), surface].filter(Boolean).join(' ') + '\n' + keys;
    $('lpPlay').textContent =
      $('lpPlay').textContent === 'Apply to room'
        ? 'Apply to room'
        : idx >= 0 && r[idx]
          ? 'Continue save'
          : 'Play solo';
  }
  return { update, store };
}
