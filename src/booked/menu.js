import { plays, FIRST, card, isBooked } from './program.js';
import { poster } from './posters.js';
import { strategy } from './playbook.js';
import { spanish, guideLanguage } from '../disasterGuide.js';

const at = (id) => document.getElementById(id);
const style = `
#festival.bdMenu{padding:clamp(14px,2.2vw,25px);width:min(96vw,814px);overflow:auto;max-height:94dvh;background:#21132f;color:#fff1cc;border:3px solid #f8c445;border-radius:19px;box-shadow:inset 0 0 0 3px #231531,0 14px 0 #100c20;touch-action:pan-y}
#festival.bdMenu [hidden],#festival.bdMenu>h2,#festival.bdMenu #leagueTab,#festival.bdMenu #leaguePanel>:not(#bdProgram):not(.edLaunch){display:none!important}
#festival.bdMenu form{margin:0;float:right;position:relative;z-index:2}
#festival.bdMenu button,#festival.bdMenu select{letter-spacing:0;box-shadow:none;text-transform:none;line-height:1.08;font-weight:800;white-space:normal;min-height:44px;border:2px solid #594369;border-radius:10px;padding:8px 14px;font-size:19px;background:#362247;color:#fff6e2}
#festival.bdMenu button:hover,#festival.bdMenu select:hover{border-color:#ffdc71}
#festival.bdMenu :focus-visible{outline:3px solid white;outline-offset:3px}
#festival.bdMenu form button,#festival.bdMenu #bdLang,#festival.bdMenu #bdOther{border:none;padding:5px 9px;min-height:40px;font:750 14px/1 system-ui;background:transparent;color:#fbedce}
#bdProgram .bdTop{display:flex;align-items:center;gap:12px}
#bdProgram .bdTop b{font:400 clamp(19px,4vw,32px)/1 var(--disp);letter-spacing:-.055em;color:#ffda4a;text-shadow:0 .11em #c72d43;transform:rotate(-1.8deg)}
#bdProgram #bdLang{margin-left:auto;color:#a9ffde!important}
#bdProgram .bdTop #bdOther{color:#d8c5ec;order:0}
#bdProgram .bdPoster{display:grid;align-items:stretch;grid-template-columns:minmax(0,1fr) minmax(0,1.26fr);margin:17px 0 14px;border:3px solid #100a1c;box-shadow:0 4px 0 #100a1c;overflow:hidden;border-radius:13px;background:#fff0c8;color:#29152e}
#bdProgram #bdCover{display:flex;overflow:hidden;border-right:3px solid #24162d;position:relative;align-items:center}
#bdProgram svg{display:block;height:100%;width:100%;position:absolute}
#bdProgram .bdPrint{padding:clamp(14px,2vw,22px);margin:auto 0}
#bdProgram #bdCount{font:900 13px/1.1 system-ui;color:#86314c;text-transform:uppercase;letter-spacing:.05em}
#bdProgram h3{font:400 clamp(22px,3.3vw,32px)/1.09 var(--disp);letter-spacing:-.04em;text-wrap:balance;margin:9px 0;color:#29152e;text-transform:none}
#festival.bdMenu #bdHint{font:570 clamp(15px,1.8vw,17px)/1.32 system-ui;letter-spacing:-.014em;color:#42253a;margin:4px 0}
#bdProgram .bdPick{display:grid;grid-template-columns:50px 1fr 50px;gap:7px}
#festival.bdMenu .bdPick button{background:#51305a;font:800 30px/1 var(--txt);padding:0}
#festival.bdMenu .bdPick select{width:100%;background:#291a38;font:700 17px/1.16 system-ui;padding:8px 12px;text-overflow:ellipsis}
#bdProgram .bdVariants{display:flex;align-items:center;gap:7px;margin-top:12px}
#bdProgram .bdVariants button{flex:1}
#festival.bdMenu .bdVariants button[aria-pressed=true]{background:#73f0c3;color:#221638;border-color:#73f0c3}
#festival.bdMenu .bdVariants #bdZed[aria-pressed=true]{background:#c9a0ff;border-color:#c9a0ff}
#bdProgram #bdLastRow{flex:1.4;display:flex;align-items:center;justify-content:center;font:740 14px/1.18 system-ui;min-height:44px;color:#ffdb70;gap:7px;cursor:pointer}
#bdProgram input{width:20px;height:20px;margin:0;flex:none;accent-color:#ffcd42}
#festival.bdMenu #bdGuide{color:#fff1cd;margin:14px 0 7px;font:650 15px/1.3 system-ui}
#festival.bdMenu #bdHelp{padding:0;border:none;margin:0}
#festival.bdMenu #bdHelp summary{font:770 14px/1.15 system-ui;display:list-item;width:max-content;max-width:100%;padding:8px 0;cursor:pointer;letter-spacing:0;color:#ffda63}
#festival.bdMenu #bdHelp p{margin:2px 0 10px;padding-left:12px;border-left:3px solid #ffda63;font:600 15px/1.45 system-ui;color:#fff6db}
#festival.bdMenu #bdFill{color:#d7c9df;margin:5px 0 11px;font:530 13px/1.35 system-ui}
#festival.bdMenu .edLaunch{display:flex;align-items:stretch;flex-wrap:wrap;gap:8px;margin:0}
#festival.bdMenu .edLaunch button{flex:1;min-height:53px;padding:8px 9px}
#festival.bdMenu #lpPlay{border-color:#ffd44b;background:#ffd44b;color:#25132c;box-shadow:inset 0 -5px #eca137;flex:1.27;font:400 19px var(--disp)}
#festival.bdMenu #lpPlay:hover{background:#ffe88a}
#festival.bdMenu #whyHost{background:#5b3566;color:#fff8dc}
@media(max-width:625px){
#festival.bdMenu>small{display:none}
#festival.bdMenu form button{margin:0}
#bdProgram .bdTop #bdLang{margin-right:6px}
#bdProgram .bdTop{gap:3px}
#bdProgram .bdPoster{display:block;margin:10px 0 11px}
#bdProgram #bdCover{border:none;border-bottom:3px solid #271431;height:clamp(100px,22dvh,167px);background:#29152e}
#bdProgram #bdCover svg{position:static;max-width:100%;height:100%}
#bdProgram .bdPrint{padding:11px 13px 12px}
#bdProgram h3{margin:5px 0 6px;font-size:22px}
#bdProgram #bdCount{font-size:11px}
#festival.bdMenu .bdVariants{flex-wrap:wrap;margin-top:9px}
#festival.bdMenu #bdLastRow{flex-basis:100%;min-height:30px;justify-content:flex-start}
#festival.bdMenu #bdGuide{margin-top:6px;font-size:14px}
#festival.bdMenu #bdFill{font-size:12px}
#festival.bdMenu .edLaunch{display:grid;grid-template-columns:1fr 1fr}
#festival.bdMenu .edLaunch button,#festival.bdMenu #lpPlay{min-height:46px;font-size:17px}
#festival.bdMenu #lpPlay:only-child,#festival.bdMenu #lpPlay.bdApply{grid-column:1/-1}
#festival.bdMenu .bdPick select{font-size:15px}
#bdProgram .bdPick{grid-template-columns:43px 1fr 43px}
#festival.bdMenu #bdOther{display:none}
}
@media(max-height:480px) and (min-width:600px){
#festival.bdMenu{padding:10px 16px;max-height:97dvh}
#bdProgram .bdPoster{margin:4px 0 7px;grid-template-columns:1fr 2.28fr}
#bdProgram .bdPrint{padding:7px 12px}
#bdProgram h3{font-size:19px;margin:2px 0}
#festival.bdMenu #bdHint,#festival.bdMenu #bdGuide{font-size:13px;margin:5px 0}
#festival.bdMenu #bdFill{font-size:11px;margin:4px 0}
#festival.bdMenu .edLaunch button{min-height:44px}
#bdProgram .bdVariants{margin-top:5px}
}
`;
export function bookMenu(dialog, panel, editor, host, input) {
  const program = document.createElement('article');
  program.id = 'bdProgram';
  program.hidden = true;
  program.innerHTML =
    '<style>' +
    style +
    '</style>' +
    `
    <header class="bdTop"><b id="bdBanners"></b><button id="bdOther" type="button"></button><button type="button" id="bdLang"></button></header>
    <div class="bdPoster"><div id="bdCover"></div><section class="bdPrint" aria-live="polite">
      <span id="bdCount"></span><h3 id="bdName"></h3><p id="bdHint"></p></section></div>
    <div class="bdPick"><button id="bdPrev" type="button">‹</button><select id="bdPick"></select><button id="bdNext" type="button">›</button></div>
    <div class="bdVariants"><button type="button" id="bdHoops"></button><button type="button" id="bdZed"></button>
      <label id="bdLastRow"><input type="checkbox" id="bdLast"><span id="bdLastText"></span></label></div>
    <p id="bdGuide"></p><details id="bdHelp"><summary></summary><p></p></details><p id="bdFill"></p>`;
  panel.prepend(program);
  let current = null,
    lang = null;
  const choose = (i, z = current.zed) => editor.select(FIRST + 2 * ((i + plays.length) % plays.length) + Number(z));
  const menu = at('bdPick');
  menu.onchange = (e) => {
    e.stopPropagation();
    choose(+menu.value);
  };
  at('bdPrev').onclick = () => choose(+menu.value - 1);
  at('bdNext').onclick = () => choose(+menu.value + 1);
  at('bdHoops').onclick = () => choose(+menu.value, false);
  at('bdZed').onclick = () => choose(+menu.value, true);
  at('bdOther').onclick = () => editor.select(254);
  at('bdLang').onclick = () => guideLanguage(!spanish());
  const close = dialog.querySelector('form button');
  function update(mode) {
    const es = spanish(),
      t = (en, other) => (es ? other : en);
    const active = isBooked(mode);
    dialog.classList.toggle('bdMenu', active);
    program.hidden = !active;
    const was = current;
    current = active ? card(mode, es) : null;
    if (!active) {
      if (was) {
        close.textContent = 'Close';
        close.setAttribute('aria-label', 'Close');
        dialog.removeAttribute('aria-labelledby');
        dialog.removeAttribute('lang');
        at('whyJoin').textContent = 'Join by code';
      }
      return;
    }
    dialog.lang = es ? 'es' : 'en';
    dialog.setAttribute('aria-labelledby', 'bdBanners bdName');
    const i = (mode - FIRST) >> 1;
    if (lang !== es) {
      lang = es;
      menu.replaceChildren();
      plays.forEach((entry, j) => menu.add(new Option(entry[es ? 2 : 1], j)));
    }
    menu.value = i;
    const title = t('Double Booked', 'Doble reserva');
    at('bdBanners').textContent = title;
    at('bdOther').textContent = t('Other events', 'Otros eventos');
    at('bdLang').textContent = t('ES', 'EN');
    at('bdLang').setAttribute('aria-label', t('Español', 'English'));
    close.textContent = t('Close', 'Cerrar');
    close.setAttribute('aria-label', close.textContent);
    at('bdCount').textContent = t('Game ', 'Juego ') + (i + 1) + ' / ' + plays.length + '  ·  ' + current.label;
    at('bdName').textContent = current.title;
    at('bdHint').textContent = current.hint;
    const help = at('bdHelp');
    if (!was) help.open = false;
    help.querySelector('summary').textContent = t('How to play', 'Cómo jugar');
    help.querySelector('p').textContent = strategy(current.kind, current.zed, es);
    at('bdHoops').textContent = t('Hoops', 'Duelo');
    at('bdZed').textContent = t('Zombies', 'Zombis');
    at('bdHoops').setAttribute('aria-pressed', !current.zed);
    at('bdZed').setAttribute('aria-pressed', current.zed);
    at('bdPrev').setAttribute('aria-label', t('Previous game', 'Juego anterior'));
    at('bdNext').setAttribute('aria-label', t('Next game', 'Siguiente juego'));
    menu.setAttribute('aria-label', t('Pick a game', 'Elige un juego'));
    if (was?.kind !== current.kind) {
      at('bdCover').innerHTML = poster(current.kind);
      at('bdLast').checked = false;
    }
    at('bdLastRow').hidden = !['gym', 'heart'].includes(current.kind);
    at('bdLastText').textContent = t('Last shot  ', 'Último tiro  ') + (i ? '9–10' : '49–50');
    instructions();
    at('bdFill').textContent =
      t(
        '1–8 players. Labeled BOT players fill empty spots up to four.',
        '1–8 jugadores. Los BOT completan el equipo hasta cuatro.',
      ) +
      (current.kind === 'gym'
        ? t(
            ' One room runs both floors. Two hosts can link opposite floors.',
            ' Una sala cubre ambos pisos. Dos anfitriones pueden unir pisos opuestos.',
          )
        : '');
    const apply = host();
    at('lpPlay').textContent = apply ? t('Apply', 'Aplicar') : t('Play now', 'Jugar');
    at('lpPlay').classList.toggle('bdApply', apply);
    at('whyHost').textContent = t('Host room', 'Crear sala');
    at('whyJoin').textContent = t('Join by code', 'Usar código');
    at('whyBots').textContent = t('Set up bots', 'Ajustar bots');
    if (!was) dialog.scrollTop = 0;
  }
  function instructions() {
    if (!current) return;
    const t = (en, alt) => (lang ? alt : en);
    at('bdGuide').textContent = input?.pad
      ? [
          t('Left stick to move', 'Palanca izquierda para moverte'),
          ...[
            ['fire', 'shoot', 'tirar'],
            ['reload', 'pass', 'pasar'],
            ['slide', 'trick', 'truco'],
            ['use', 'play', 'jugada'],
            ['jump', 'jump', 'saltar'],
          ].map(([key, en, alt]) => input.label(key) + ' ' + t(en, alt)),
        ].join('  ·  ')
      : matchMedia('(pointer:coarse)').matches
        ? t(
            'Move with your left thumb. Tap the labeled buttons to play.',
            'Muévete con el pulgar izquierdo. Toca los botones para jugar.',
          )
        : t(
            'WASD move   ·   H shoot   ·   J pass   ·   K trick   ·   L play   ·   Space jump',
            'WASD mover   ·   H tirar   ·   J pasar   ·   K truco   ·   L jugada   ·   Espacio saltar',
          );
  }
  const source = new MutationObserver(() => {
    if (dialog.open) instructions();
  });
  source.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  function translate() {
    at('bookOpen').textContent = spanish() ? 'Doble reserva' : 'Double Booked';
    if (current) update(current.mode);
  }
  document.addEventListener('why-language', translate);
  translate();
  return { update };
}
