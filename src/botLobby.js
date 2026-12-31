import { draftPicker } from './botDraft.js';
import { postLobby } from './postLobby.js';
import { calls, callNames, isBot, profiles, roleFor, skills, teamCount } from './botKit.js';
import { spanish, guideLanguage } from './disasterGuide.js';
import { getEdition } from './edition.js';
const at = (id) => document.getElementById(id);
const sheet = `
#lobby .panel{width:min(100%,780px);padding:clamp(15px,3vw,32px);overflow-y:auto;max-height:93dvh}
#lobby [hidden]{display:none!important}
#lobby h2{font-size:clamp(26px,5vw,40px);line-height:1;margin:0 0 12px}
#lobby .row{gap:9px}
#lobby :focus-visible,#whyBots:focus-visible{outline:3px solid #7cffe9;outline-offset:3px}
#lobby .alt{padding:11px 15px;font-size:17px;min-height:42px}
#lbIn .big,#lbOut .big{font-size:22px;padding:14px 24px}
#lobby #lbList{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:10px 0 14px}
#lobby .lbp{font:700 15px/1.17 system-ui;min-height:42px;display:flex;justify-content:space-between;gap:6px;align-items:center;text-align:left;min-width:0;padding:8px 11px;background:#392058;overflow-wrap:anywhere;border-radius:7px}
#lobby .lbp small{color:#eadcff;font:600 13px/1.16 system-ui;text-align:right;max-width:48%}
#lobby .lbp.empty{border:1px dashed #625673;color:#bdb2cf;background:transparent;min-height:34px;font-size:13px}
#lobby .lbp.bot{background:#161b35;border-left:4px solid var(--color);padding-left:8px}
#lobby .lbp.bot strong{color:var(--color)}
#lobby .lbp.bot small{color:#bbcae9}
#lobby #lbCode{font-size:32px}
#lobby #lbMsg{margin:7px auto}
#lobby #lbMsg:empty{margin:0;min-height:12px}
#lobby .lbj{flex-wrap:wrap;justify-content:center}
#lobby #mdRoomLabel{font-size:18px;display:block;margin:6px 0;color:#ffdc74}
#lobby #mdRoomLabel:empty{display:none}
#lobby #bPractice{margin:22px auto 4px;display:block}
#botDesk,#botLine,.roomNote{font:600 14px/1.36 system-ui}
#botLine{display:flex;align-items:center;justify-content:space-between;gap:8px;color:#75efda;text-align:left;margin-top:13px}
#botDesk{background:#231636;border-radius:10px;border:1px solid #65527e;margin-top:10px;text-align:left;padding:12px 14px}
#botDesk>div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
#botDesk select{display:block;border:1px solid #826a9b;border-radius:6px;background:#140d23;color:white;width:100%;font:700 16px/1.16 system-ui;padding:8px;margin:5px 0 0;min-height:41px}
#botDesk label{color:#f8e8ff;text-align:left;font-weight:700;min-width:0}
#botDesk footer{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:9px 0 0}
#botDesk footer label{font-weight:550;font-size:13px;display:flex;align-items:center;gap:7px}
#botDesk input{width:18px;height:18px;accent-color:#74eedb;flex:none}
#lobby .roomNote{color:#c7bfde;display:block;margin:8px auto 12px;max-width:54ch}
#lobby #botsLang{background:transparent;color:#ffeaae;font:700 15px system-ui;text-transform:none;letter-spacing:0;border:0;border-bottom:1px solid #ffeaae;box-shadow:none;min-height:34px;padding:5px;margin:0}
#lobby #lbOut>p{font-size:20px}
#lobby #bLbBack,#lobby #botsLang,#lobby #botShuffle,#lobby #mdRoom,#lobby #bLeave{min-height:44px}
#lobby #mdRoom{margin:0 0 9px}
#lobby #botDesk footer label[hidden]{display:none}
#lobby #botShuffle{margin-left:auto}
#lobby .lbp.bot small{color:#d8e3fa}
#lobby #botShuffle{font-size:14px;min-height:34px;padding:8px 12px}
#lobby #botShuffle:disabled{opacity:.52}
#lobby #lbModes button[aria-pressed=true]{background:#80f9dd;color:#100e23}
@media(max-width:560px){#lobby #botDesk>div{grid-template-columns:repeat(2,minmax(0,1fr))}#botDesk>div label:last-child{grid-column:1/-1}
#lobby .lbp{flex-direction:column;justify-content:center;align-items:flex-start;padding:6px 9px;font-size:14px;gap:3px}
#lobby .lbp small{max-width:none;font-size:12px;text-align:left}
#lobby .lbp.empty{min-height:28px}
#lobby .panel{max-height:96dvh;padding:12px 15px}
#lobby #lbModes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
#lobby #lbModes button{font-size:15px;line-height:1.14;padding:9px 5px;min-height:48px}
#lobby #lbList{margin-bottom:9px}
#lobby #lbOut .row{flex-direction:column}#botDesk{padding:10px}
#lobby #lbOut>p{font-size:18px}}
#lobby #matchBar{position:sticky;bottom:0;z-index:3;margin-top:12px!important;background:#180e2b;border-top:1px solid #71597a;box-shadow:0 12px 0 #180e2b;padding:12px 0 11px;min-width:0}
#lobby #lbWait:empty{display:none}
#lobby .panel{scroll-padding:12px 0 105px}
#lobby #lobbyChoices,#lobby #lobbyTeam{min-width:0}
#lobby #matchBar .big:disabled{cursor:default}
#lobby #roomHeader{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
#lobby #roomHeader h2{margin:0}
#lobby #roomHeader #bLbBack{flex:none}
#lobby #roomHeader>.row{flex:none}
@media(max-width:844px){#lobby #roomHeader{flex-wrap:wrap}#lobby #roomHeader>.row{order:3;flex:1 0 100%}}
@media(min-width:845px) and (max-height:690px){
 #lobby .panel:has(#lbIn:not([hidden])){padding-block:8px!important}
 #lobby #roomHeader{margin-bottom:8px}
 #lobby #botLine{margin-top:6px}
 #lobby #botDesk{padding-block:8px}
 #lobby #lbList{margin-block:5px}
 #lobby #lbIn{row-gap:8px!important}
}
#lobby #lbCode{overflow-wrap:anywhere}
@media (max-width:446px){#lobby #roomHeader h2{font-size:22px;line-height:1.15}#lobby #roomHeader #bLbBack{font-size:16px;padding:8px 9px}}
#lobby #lbModes button:disabled{opacity:.82}
#lobby #lobbyChoices #exchange{margin-bottom:12px;min-width:0}
#lobby #lbIn[hidden]{display:none!important}
@media(min-width:845px){
  #lobby .panel:has(#lbIn:not([hidden])){width:min(98vw,1010px);max-width:1010px!important;padding:18px 25px}
  #lobby #lbIn{display:grid;grid-template-columns:minmax(0,1.36fr) minmax(0,1fr);gap:12px 22px;align-items:start}
  #lobby #lbIn>.row{grid-column:1/-1}
  #lobby #botDesk,#lobby #lobbyTeam>#botLine:first-child{margin-top:0}
  #lobby #botDesk select{padding:8px 4px;font-size:15px}
  #lobby #lobbyTeam{grid-column:1}
  #lobby #lobbyChoices{grid-column:2;align-self:stretch;border-left:1px solid #5b446d;padding-left:22px}
  #lobby #lbList{margin-bottom:0}
  #lobby #lbModes{display:grid;grid-template-columns:1fr;margin-top:12px}
  #lobby #lbModes button{text-align:left;min-height:43px;padding-left:16px}
  #lobby #lbModes button[aria-pressed=true]::before{content:'✓';padding-right:10px}
  #lobby #mdRoomLabel{line-height:1.22}
  #lobby #mdRoom{margin-bottom:4px}
  #lobby #matchBar{margin-top:0!important}
  #lobby #lbList .lbp{display:grid;grid-template-columns:minmax(0,1fr);gap:2px;padding:6px 9px}
  #lobby #lbList .lbp.bot{grid-template-columns:36px minmax(0,1fr);column-gap:7px}
  #lobby #lbList .lbp.bot .scoutBadge{grid-row:span 2;width:36px;height:36px}
  #lobby #lbList small{text-align:left;max-width:none;font-size:12px}
  #lobby #lobbyTeam #botDesk[hidden]+#botLine{margin-top:0}
}
@media(max-height:505px){
 #lobby #matchBar{position:static}
 #lobby .panel{scroll-padding-bottom:12px}
}
`;
export function benchPanel(bench) {
  const n = bench.net;
  if (!at('lbIn') || !at('lbOut')) return () => {};
  let es = +spanish();
  const t = (en, sp) => (es ? sp : en);
  const css = document.createElement('style');
  css.textContent = sheet;
  document.head.append(css);
  at('lbOut').insertAdjacentHTML(
    'beforeend',
    '<button type="button" class="alt" id="bPractice"></button><span class="roomNote" id="botLocal"></span>',
  );
  at('lbList').insertAdjacentHTML(
    'beforebegin',
    `<div id="botDesk">
 <div><label><span></span><select id="botFill"></select></label><label><span></span><select id="botLevel"></select></label>
 <label><span></span><select id="botTactics"></select></label></div>
 <footer><label><input id="botSub" type="checkbox"><span></span></label><button type="button" class="alt" id="botShuffle"></button></footer></div>
 <div id="botLine"><span aria-live="polite"></span><button type="button" id="botsLang"></button></div>`,
  );
  const header = document.createElement('div'),
    heading = at('lobby').querySelector('h2');
  header.id = 'roomHeader';
  heading.before(header);
  header.append(heading, at('lbCode').parentElement, at('bLbBack'));
  const postal = postLobby(n);
  const draft = draftPicker(bench);
  // Keep the lineup next to the match options on wide screens and stack
  // them in reading order on phones. All controls share a single tab order.
  const team = document.createElement('div'),
    options = document.createElement('div');
  team.id = 'lobbyTeam';
  options.id = 'lobbyChoices';
  at('botDesk').before(team, options);
  team.append(at('botDesk'), at('botLine'), at('draftHelp'), at('lbList'));
  for (const key of ['exchange', 'mdRoom', 'mdRoomLabel', 'lbModes', 'postDesk'])
    if (at(key)) options.append(at(key));
  at('bGo').parentElement.id = 'matchBar';
  const line = at('botLine'),
    desk = at('botDesk');
  at('bPractice').onclick = () => {
    bench.practice();
    at('botFill').focus();
  };
  at('botFill').onchange = (e) => bench.configure({ fill: +e.target.value });
  at('botLevel').onchange = (e) => bench.configure({ level: +e.target.value });
  at('botTactics').onchange = (e) => bench.configure({ tactics: e.target.value });
  at('botSub').onchange = (e) => bench.configure({ sub: e.target.checked });
  at('botShuffle').onclick = () => bench.configure({}, true);
  at('botsLang').onclick = () => guideLanguage(!es);
  document.addEventListener('why-language', (e) => {
    es = +e.detail;
    if (n.on && !n.playing) n.lobby();
    else update();
  });
  function select(id, label, options, v) {
    const node = at(id);
    node.previousElementSibling.textContent = label;
    if (node.dataset.lang !== String(es)) {
      node.replaceChildren(...options.map(([value, title]) => new Option(title, String(value))));
      node.dataset.lang = String(es);
    }
    node.value = String(v);
  }
  function update() {
    const cfg = bench.config,
      cap = getEdition().maxPlayers;
    at('bPractice').textContent = t('Play with bots', 'Jugar con bots');
    at('botLocal').textContent = t(
      'Practice on this device. To mix friends and bots, open a room.',
      'Practica en este dispositivo. Para combinar amigos y bots, abre una sala.',
    );
    at('lobby').querySelector('h2').textContent = bench.local
      ? t('Bot practice', 'Práctica con bots')
      : t('Play online', 'Jugar en línea');
    bench.es = !!es;
    draft.refresh();
    at('lobby').lang = es ? 'es' : 'en';
    at('lbOut').querySelector(':scope > p').textContent = t(
      'Up to ' + cap + ' players' + (cap < 8 ? ' in the free demo' : '') + '. One person opens a room and shares the code.',
      'Hasta ' + cap + ' jugadores' + (cap < 8 ? ' en la demo gratis' : '') + '. Una persona abre la sala y comparte el código.',
    );
    at('bCreate').textContent = t('Open a room', 'Abrir una sala');
    at('lbIn2').previousElementSibling.textContent = t('Room code', 'Código de sala');
    at('bJoin').textContent = t('Join', 'Entrar');
    at('lbCopy').textContent = t('Copy invite', 'Copiar invitación');
    at('lbModes').setAttribute('aria-label', t('Game mode', 'Modo de juego'));
    at('bLbBack').textContent = t('Back', 'Volver');
    at('botSub').parentNode.hidden = bench.local;
    at('lbCode').parentElement.hidden = !n.on || bench.local;
    at('exchange').hidden = bench.local;
    if (!n.on) return;
    desk.hidden = !n.host;
    at('botsLang').textContent = t('Español', 'English');
    at('bGo').textContent = t('Start', 'Empezar');
    at('mdRoom').hidden = !n.host;
    at('bLeave').textContent = t('Leave room', 'Salir de la sala');
    const { people, bots } = teamCount(n);
    const total = people + bots;
    const levels = skills.map((v, i) => [i, v[es]]);
    const tactics = calls.map((c, i) => [c, callNames[i][es]]);
    select(
      'botFill',
      t('Fill with bots', 'Añadir bots'),
      [
        [0, t('No bots', 'Sin bots')],
        ...[2, 3, 4, 5, 6, 7, 8].filter((i) => i <= cap).map((i) => [i, t('To ' + i + ' players', 'Hasta ' + i)]),
      ],
      Math.min(cfg.fill, cap),
    );
    select('botLevel', t('Skill', 'Nivel'), levels, cfg.level);
    select('botTactics', t('Team orders', 'Órdenes'), tactics, cfg.tactics);
    at('botTactics').disabled = n.mode === 'versus';
    at('botShuffle').textContent = t('Shuffle bots', 'Cambiar bots');
    at('botShuffle').disabled = !bots;
    at('botSub').checked = cfg.sub;
    at('botSub').nextElementSibling.textContent = t(
      'A bot replaces anyone who leaves mid-game',
      'Un bot sustituye a quien se desconecte',
    );
    line.firstElementChild.textContent =
      t(people + ' human' + (people !== 1 ? 's' : ''), people + (people === 1 ? ' persona' : ' personas')) +
      '   /   ' +
      bots +
      ' bot' +
      (bots === 1 ? '' : 's') +
      (bots ? '   /   ' + skills[cfg.level][es] : '') +
      (!n.host && cfg.sub ? t(' • Subs on', ' • Con suplentes') : '');
    const roster = [{ id: n.id, name: n.name() }, ...n.mates.values()].sort((a, b) => a.id - b.id);
    const boxes = [...at('lbList').children];
    for (const [i, box] of boxes.entries()) {
      const player = roster[i];
      if (!player) {
        box.textContent = t('Open spot', 'Lugar libre');
        continue;
      }
      const bot = isBot(player),
        strong = document.createElement('strong'),
        detail = document.createElement('small');
      box.classList.toggle('bot', bot);
      if (bot) box.style.setProperty('--color', profiles[player.bot][3]);
      strong.textContent = player.name;
      detail.textContent = bot
        ? roleFor(player.bot, es)
        : player.id === 0
          ? t('Host', 'Anfitrión')
          : player.id === n.id
            ? t('You', 'Tú')
            : t('Player', 'Jugador');
      box.replaceChildren(strong, detail);
      box.dataset.seat = String(player.id);
      if (bot) draft.seat(box, player);
    }
    at('lbWait').textContent = n.host
      ? n.mode === 'versus' && total < 2
        ? t('Add a bot or invite a friend', 'Añade un bot o invita a un amigo')
        : ''
      : t('Waiting for the host to start', 'Esperando al anfitrión');
    if (n.host) at('bGo').disabled = n.mode === 'versus' && total < 2;
    if (n.host) at('mdRoom').textContent = t('Choose event', 'Elige evento');
    postal();
    [...at('lbModes').children].forEach(
      (b, i) =>
        (b.textContent = es
          ? ['Cooperativo', 'Zombis', 'Duelo'][i]
          : ['Co-op match', 'Co-op zombies', 'Versus'][i]),
    );
  }
  return update;
}
