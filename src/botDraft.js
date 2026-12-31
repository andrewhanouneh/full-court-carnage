import { profiles, roleFor, isBot } from './botKit.js';
import { instruments } from './disasterData.js';
import { fieldEs } from './fieldLanguage.js';
import { machinePlans } from './rigLinks.js';

const scouting = [
  [
    'Sends in the bus, then ties up the survivors.',
    'Lanza el autobús y atrapa al resto con la red.',
    'Dinosaurio de ocho plazas',
  ],
  [
    'Looks for the extra pass. Watch those ankles.',
    'Busca un pase más. Ojo con los tobillos.',
    'Casa con rodillas',
  ],
  [
    'Pulls up from deep. Loves a step-back.',
    'Tira de lejos y crea espacio con un paso atrás.',
    'Helicóptero ejecutivo',
  ],
  ['Goes for the revive. No insurance required.', 'Va al rescate. No hace falta seguro.', 'Ataque de patos'],
  [
    'Brings the backboard to a chicken fight.',
    'Trae el tablero a la pelea de gallinas.',
    'Planta procesadora de zombis',
  ],
  ['Drives a bus. Also fires one.', 'Conduce un autobús. También lo dispara.', 'Tierra, mar y aire'],
  [
    'Cuts hard across defenders. Keeps a net handy.',
    'Cruza la defensa a toda velocidad. Lleva una red.',
    'Alquiler aéreo',
  ],
  [
    'Packs a shot clock and a rubber chicken.',
    'Lleva un reloj de tiro y un pollo de goma.',
    'Pinball a toda marcha',
  ],
];
const hats = [
  '<path d="M14 18v-3Q28 -3 42 15v4M25 17V5h6v12M10 20h36v4H10z"/>',
  '<path d="M10 20q0-12 14-12h6q13 0 13 14v1H11z"/><path d="M10 18H4q-2 6 8 6h32v-6Z"/><circle cx="27" cy="7" r="3"/>',
  '<path d="M25 20v-8h6v8z"/><circle cx="28" cy="10" r="7"/><circle cx="28" cy="10" r="2" fill="#18152b"/>',
  '<path d="M15 21 10 10Q28 1 46 10l-5 11z" fill="#fff4cc"/><path d="M28 8v10m-5-5h10" stroke="#c5124a" stroke-width="4"/>',
  '<path d="M13 23Q4 22 5 8l12 8m26 7q9-1 8-15l-12 8" fill="#fff4cc"/><path d="M18 19 16 7l9 6 4-9 5 9 8-6-3 12z"/>',
  '<path d="M26 19V7h4v12m-19-9q9-8 17 0-9 5-17 0m17 0q9-8 17 0-9 5-17 0Z"/>',
  '<path d="M18 19Q17 12 4 7q1 9 8 12L4 17q2 8 10 7m24-5Q39 12 52 7q-1 9-8 12l8-2q-2 8-10 7" fill="#fff4cc"/><path d="m22 20 9-15 5 1-4 8h6L25 24Z"/>',
  '<path d="M16 21 23 7l18 3-2 12Z"/><path d="M6 16q19 4 44 1-3 7-19 7T6 16Z"/>',
];
const eyes = [
  '<path d="M16 31h8m8 0h8" stroke-width="4"/>',
  '<path d="M16 33q4-9 8 0m8 0q4-9 8 0" fill="none"/>',
  '<circle cx="28" cy="31" r="7" fill="none"/><path d="M19 31h18M28 22v18"/>',
  '<path d="M15 31h4l2-4 5 8 5-8 4 4h5" fill="none"/>',
  '<path d="m16 29 7 3m17-3-7 3" stroke-width="4"/>',
  '<circle cx="20" cy="31" r="5" fill="none"/><path d="M31 31h8" stroke-width="4"/>',
  '<path d="M15 31h7m7 0h8m-13-4-4 8m19-8-4 8"/>',
  '<circle cx="20" cy="31" r="2"/><circle cx="35" cy="31" r="5" fill="none"/><path d="m39 36 3 3"/>',
];
// Original seat emblems, drawn from fixed parts. No player text enters the SVG.
export function badge(i) {
  return (
    '<svg class="scoutBadge" aria-hidden="true" focusable="false" viewBox="0 0 56 56"><g stroke="#130f25" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.1" fill="currentColor"><path d="M4 28h48v12H4z"/><rect x="9" y="15" width="38" height="35" rx="13"/><path d="M17 42q10 7 22 0M28 45v5" fill="none"/>' +
    hats[i] +
    '<rect x="12" y="23" width="32" height="16" rx="7" fill="#18152b"/><g stroke="currentColor" stroke-width="2.8">' +
    eyes[i] +
    '</g></g></svg>'
  );
}
const style = `
#lobby button.lbp.bot{border-top:0;border-right:0;border-bottom:0;margin:0;box-shadow:none;text-transform:none;cursor:pointer;letter-spacing:0}
#lobby button.lbp.bot:hover{background:#273159}
#lobby .scoutBadge{width:32px;height:32px;flex:0 0 32px;color:var(--color)}
#lobby button.lbp.bot strong{margin-right:auto}
#lobby button.lbp.bot small{line-height:1.2}
#lobby #draftHelp{font:500 13px/1.3 system-ui;color:#f1d9fa;text-align:left;margin:5px 0}
#botDraft{box-sizing:border-box;position:fixed;inset:0;width:min(96vw,700px);max-width:none;max-height:94vh;max-height:94dvh;overflow-y:auto;margin:auto;padding:0 16px 16px;color:#fff3da;text-align:left;background:#170f2c;border:2px solid #76608d;border-radius:16px;font:500 15px/1.26 system-ui;overscroll-behavior:contain;z-index:180}
#botDraft::backdrop{background:#0c041cda}
#botDraft header{position:sticky;top:0;background:#170f2c;display:flex;align-items:center;justify-content:space-between;padding:16px 0 10px;gap:8px;z-index:1}
#botDraft h3{font:900 clamp(19px,4vw,25px)/1.15 system-ui;margin:0;color:#ffda53}
#botDraft p{font-size:14px;color:#dbc8ee;margin:0 0 13px}
#botDraft .picks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
#botDraft button{font:inherit;box-sizing:border-box;color:inherit;text-transform:none;letter-spacing:0;min-height:44px;padding:10px 14px;box-shadow:none;outline-offset:2px;background:#31284c;margin:0;border:1px solid #816b96;border-radius:11px;cursor:pointer}
#botDraft .picks button{border-width:2px;display:grid;text-align:left;align-content:start;grid-template-columns:52px minmax(0,1fr);gap:2px 9px;padding:10px;background:#221b3b;border-color:#554871}
#botDraft .picks button[aria-current=true]{border-color:var(--color);background:#362854}
#botDraft button:hover,#botDraft .picks button:hover{border-color:#fbe4c6;background:#403561}
#botDraft button:focus-visible{outline:3px solid #fff4ad}
#botDraft .scoutBadge{color:var(--color);width:100%;grid-row:span 2}
#botDraft strong{color:var(--color);font-size:18px;line-height:1.25;align-self:end}
#botDraft b{color:#fff3da;font-size:14px;line-height:1.22}
#botDraft .bio,#botDraft small{grid-column:1/-1;margin-top:5px;overflow-wrap:anywhere}
#botDraft .bio{font-size:14px;line-height:1.28}
#botDraft small{font-size:12px;font-weight:750;color:#cabadf}
@media(max-width:600px){
 #lobby .lbp.bot{display:grid;grid-template-columns:31px minmax(0,1fr);gap:0 4px;padding:6px}
 #lobby .lbp.bot .scoutBadge{grid-row:span 2}
 #lobby .lbp.bot strong{font-size:13px}
 #botDraft{padding-inline:11px;padding-bottom:11px}
 #botDraft .picks{gap:7px}
 #botDraft .picks button{padding:8px;grid-template-columns:31px minmax(0,1fr);gap:1px 5px}
 #botDraft strong{font-size:15px}
 #botDraft b{font-size:12px}
 #botDraft .bio{font-size:13px}
}
@media(max-width:363px){#botDraft .picks{grid-template-columns:1fr}#lobby .lbp.bot .scoutBadge{display:none}#lobby .lbp.bot{display:flex}}
`;

export function draftPicker(bench) {
  const net = bench.net;
  const css = document.createElement('style');
  css.textContent = style;
  document.head.append(css);
  const dialog = document.createElement('dialog');
  dialog.id = 'botDraft';
  dialog.setAttribute('aria-labelledby', 'draftHeading');
  dialog.setAttribute('aria-describedby', 'draftText');
  dialog.innerHTML =
    '<header><h3 id="draftHeading"></h3><button type="button"></button></header><p id="draftText"></p><div class="picks"></div>';
  document.body.append(dialog);
  const cancel = dialog.querySelector('header button'),
    grid = dialog.querySelector('.picks');
  cancel.onclick = () => dialog.close();
  const help = document.createElement('p');
  help.id = 'draftHelp';
  document.getElementById('lbList').before(help);
  let slot = null;
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    const player = net.mates.get(slot);
    const target = isBot(player)
      ? document.querySelector('#lbList button[data-seat="' + slot + '"]')
      : document.getElementById('botFill');
    // Escape already returns focus when its opener is still attached.
    // Only restore it ourselves after a roster redraw removed that button.
    if (
      net.on &&
      net.host &&
      !net.playing &&
      (document.activeElement === document.body || dialog.contains(document.activeElement))
    )
      target?.focus();
    slot = null;
  });
  function pick(player) {
    if (net.playing || !net.on || !net.host || net.mates.get(player.id) !== player) return;
    slot = player.id;
    const es = bench.es,
      translate = (word) => (es ? fieldEs(word) : word);
    const event = net.g.tourConfig?.league?.mode >= 254;
    const t = (en, sp) => (es ? sp : en);
    dialog.lang = es ? 'es' : 'en';
    cancel.textContent = t('Close', 'Cerrar');
    dialog.querySelector('h3').textContent = t('Choose a bot', 'Elige un bot');
    dialog.querySelector('p').textContent =
      t('Pick a replacement for ', 'Elige quién sustituye a ') +
      profiles[player.bot][0] +
      t('. Choose a teammate to trade seats.', '. Si ya juega, cambiarán de sitio.');
    const team = bench.active;
    grid.replaceChildren();
    profiles.forEach(([name, , , color, tool, , , model], i) => {
      const current = i === player.bot;
      const here = team.some((p) => p.bot === i);
      const button = document.createElement('button');
      button.type = 'button';
      button.style.setProperty('--color', color);
      button.dataset.bot = i;
      button.setAttribute('aria-current', String(current));
      button.innerHTML = badge(i) + '<strong></strong><b></b><span class="bio"></span><small></small>';
      button.querySelector('strong').textContent = name;
      button.querySelector('b').textContent = roleFor(i, es);
      button.querySelector('.bio').textContent = event
        ? translate(instruments[tool]) + ' · ' + (es ? scouting[i][2] : machinePlans[model][0])
        : scouting[i][+es];
      button.querySelector('small').textContent = current
        ? t('Keep this player', 'Mantener')
        : here
          ? t('Swap seats', 'Intercambiar')
          : t('Add to lineup', 'Fichar');
      button.onclick = () => {
        bench.draft(player, i);
        if (dialog.open) dialog.close();
      };
      grid.append(button);
    });
    dialog.showModal();
    dialog.scrollTop = 0;
    const current = grid.querySelector('[aria-current=true]');
    if (current.getBoundingClientRect().bottom < dialog.getBoundingClientRect().bottom)
      current.focus({ preventScroll: true });
    else cancel.focus({ preventScroll: true });
  }
  return {
    refresh() {
      // The roster may have changed while this dialog was open, e.g. a
      // friend arrived in the seat that was being inspected.
      if (dialog.open) dialog.close();
      help.hidden = !net.host || !net.on || net.playing || !bench.active.length;
      help.textContent = bench.es ? 'Toca un bot para cambiarlo.' : 'Choose a bot to change your lineup.';
    },
    seat(box, player) {
      if (!net.host || net.playing) {
        box.insertAdjacentHTML('afterbegin', badge(player.bot));
        return;
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-haspopup', 'dialog');
      b.className = box.className;
      b.style.setProperty('--color', profiles[player.bot][3]);
      b.dataset.seat = player.id;
      b.innerHTML = badge(player.bot);
      b.append(...box.childNodes);
      b.onclick = () => pick(player);
      box.replaceWith(b);
    },
  };
}
