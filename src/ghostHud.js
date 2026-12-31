import { ghosts } from './infinityData.js';

// Keep the effect order in step with Show.haunt. The host owns soul,
// back and role. A guest arriving late only reads its own replicated seat.
const abilities = [
  ['Poltergeist', 'Grab a prop and shove an enemy.', 'Atrae un objeto y empuja al enemigo.'],
  ['Semáforo', 'Stop the horde for a second.', 'Frena a la horda un segundo.'],
  ['OVNI', 'Fling an enemy into the air.', 'Lanza a un enemigo por los aires.'],
  ['Tormenta', 'Zap the entire horde.', 'Electrocuta a toda la horda.'],
  ['Cámara', 'Shrink an enemy for four seconds.', 'Encoge a un enemigo cuatro segundos.'],
  ['General', 'Recruit an undead fighter for four seconds.', 'Recluta a un zombi cuatro segundos.'],
  ['Perito', 'Collect 15 coins per haunt.', 'Cobra 15 monedas por susto.'],
  ['Ángel', 'Shield your nearest ally for four seconds.', 'Protege a tu aliado más cercano cuatro segundos.'],
  ['Mano', 'Send your enemy flying backwards.', 'Empuja al enemigo hacia atrás.'],
  ['Parásito', 'Pull an enemy close and deal damage.', 'Atrae y daña a un enemigo.'],
];

export function ghostHud(b, t, es, device, arena) {
  if (!b.ghost) return null;
  const touch = device === 'touch';
  const haunt = es ? 'ASUSTAR' : 'HAUNT';
  const change = es ? 'ROL' : 'ROLE';
  const trigger = touch ? haunt : device === 'ps' ? 'R2' : device === 'pad' ? 'RT' : 'H';
  const left = device === 'pad' || device === 'ps';
  const seconds = Number.isFinite(b.back) ? Math.max(0, Math.ceil(b.back - t)) : 0;
  const [spanishName, enTip, esTip] = abilities[b.role];
  let tip = es ? esTip : enTip;
  if (arena && (b.role === 1 || b.role === 3 || b.role === 5) && !arena.mobs.length) {
    tip = es ? 'Sin zombis. Tus sustos aún cuentan.' : 'No zombies here. Haunts still count.';
  } else if (arena && b.role === 0 && !arena.props.some((prop) => prop.life)) {
    tip = es ? 'Sin objetos. Tus sustos aún cuentan.' : 'Out of props. Haunts still count.';
  }
  return {
    role: es ? spanishName : ghosts[b.role],
    progress: (es ? 'Sustos ' : 'Haunts ') + b.soul + '/4',
    action: es ? 'Mantén ' + trigger + ' para volver' : 'Hold ' + trigger + ' to revive',
    swap: touch
      ? es
        ? 'Toca ROL'
        : 'Tap ROLE'
      : left
        ? es
          ? 'Cruceta izq. • rol'
          : 'D-pad left • role'
        : es
          ? 'J • Cambia de rol'
          : 'J • Switch role',
    timer: seconds ? (es ? 'Vuelves en ' : 'Back in ') + seconds + 's' : es ? 'Volviendo…' : 'Returning…',
    tip,
    haunt,
    change,
  };
}

// Both the boss arena and the regular court use these same touch buttons.
// Reset their original captions on revival, a rematch or an early exit.
export function bindGhostControls(hud) {
  const style = hud.querySelector('style');
  style.textContent += `
  body.whyGhost #touch [data-a]:not([data-a=fire]):not([data-a=change]):not([data-a=pause]) {display:none}
  body.whyGhost #touch [data-a=fire] {background:#6035a8!important;font-size:14px}
  body.whyGhost #touch #madTouch button[data-a=change] {background:#143e64;inset:auto 40px 18px auto;width:58px;height:58px}
  body.whyGhost #whyLive section {overflow-wrap:anywhere}
  body.whyGhost #whyLive section:nth-child(2) {border-color:#b6ff56}
  @media(max-width:720px) {
    body.whyGhost #whyLive {display:grid;grid-template-columns:31fr 39fr 30fr;}
    body.whyGhost #whyLive section {max-width:none;min-width:0}
    body.whyGhost #whyTicker {bottom:calc(197px + env(safe-area-inset-bottom));width:68%;text-align:center}
  }
  @media(max-height:500px) {
    body.whyGhost #whyTicker {bottom:5px;width:min(42%,290px);padding:4px 6px;font-size:10px}
  }`;

  const fire = document.querySelector('#touch [data-a=fire]');
  const change = document.querySelector('#touch [data-a=change]');
  let restore;
  return (card) => {
    if (!card) {
      if (restore) {
        restore();
        restore = null;
      }
      return;
    }
    if (restore || !fire || !change) return;
    const shot = fire.textContent,
      next = change.textContent;
    document.body.classList.add('whyGhost');
    fire.textContent = card.haunt;
    change.textContent = card.change;
    restore = () => {
      document.body.classList.remove('whyGhost');
      fire.textContent = shot;
      change.textContent = next;
    };
  };
}
