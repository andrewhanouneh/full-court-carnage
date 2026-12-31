import { playerLabel } from './botKit.js';
import { fitting } from './fieldFit.js';
import { partName, triggers } from './garageLanguage.js';
import { editing } from './disasterRig.js';
import { switches } from './rigLinks.js';

const operations = [
  'Desplazar',
  'Giro y altura',
  'Soporte y activación',
  'Cambiar pieza',
  'Añadir pieza',
  'Retirar rama',
];

export function pitText(q, b, es) {
  const { slot: i, id, page, part, offer, seen } = b.edit;
  const rig = q.crew[id]?.rig;
  const waiting = es ? ['Taller', 'Buscando soporte'] : ['Pit crew', 'Finding the mount'];
  if (!rig?.kit?.length) return waiting;
  const player = playerLabel(q, id);
  if (page === fitting) {
    if (!offer || rig.rev !== seen) return waiting;
    const existing = rig.kit[i],
      add = i === rig.kit.length;
    const title = player + ' · ' + (es ? 'Soldar ' : 'Weld ') + partName(offer, es);
    if (add) return [title, (es ? 'Añadir soporte ' : 'Add mount ') + (i + 1)];
    const slot = (es ? 'Soporte ' : 'Mount ') + (i + 1) + ' · ';
    return [
      title,
      slot + (existing ? (es ? 'Recuperas ' : 'Keep ') + partName(existing, es) : es ? 'Vacío' : 'Empty'),
    ];
  }
  if (!rig.pose[i]) return waiting;
  const [x, z, h, yaw] = rig.pose[i],
    link = rig.links[i];
  const title =
    player +
    ' · ' +
    (i + 1) +
    ' / ' +
    rig.kit.length +
    ' · ' +
    partName(rig.kit[i], es) +
    ' · ' +
    Math.round(rig.health[i]) +
    '%';
  const details = [
    'X ' + x + '   Z ' + z + ' cm',
    yaw + '°   ' + (es ? 'Altura ' : 'Height ') + h + ' cm',
    (es ? 'Base ' : 'Parent ') +
      (link[0] < 0 ? (es ? 'chasis' : 'frame') : link[0] + 1) +
      ' · ' +
      (es ? triggers : switches)[link[1]],
    partName(part, es),
    partName(part, es),
    es ? 'Retirar también sus piezas conectadas' : 'Cut this part and dependent mounts',
  ];
  return [title, (es ? operations : editing)[page] + ' · ' + details[page]];
}

export function pitKeys(input, es, fit) {
  if (input.touch) {
    if (fit)
      return es ? 'OTRA cambia · SOLDAR fija · SALIR cancela' : 'NEXT mount · WELD fits · BACK cancels';
    return es
      ? 'Palanca ajusta · OTRA soporte · PÁG. operación · FIJAR aplica · LISTO sale'
      : 'Stick adjusts · NEXT mount · PAGE operation · APPLY fits · DONE exits';
  }
  const [move, select, cycle, apply, close] = input.pad
    ? [
        es ? 'Palanca' : 'Stick',
        es ? 'Cruz izq.' : 'D-pad left',
        es ? 'Cruz der.' : 'D-pad right',
        'RB',
        'View',
      ]
    : ['WASD', 'J', 'K', 'E', 'L'];
  if (fit)
    return (
      move +
      ' / ' +
      select +
      (es ? ' soporte · ' : ' mount · ') +
      apply +
      (es ? ' soldar · ' : ' weld · ') +
      close +
      (es ? ' salir' : ' cancel')
    );
  return (
    move +
    (es ? ' ajusta · ' : ' adjust · ') +
    select +
    (es ? ' soporte · ' : ' mount · ') +
    cycle +
    (es ? ' página · ' : ' page · ') +
    apply +
    (es ? ' aplica · ' : ' apply · ') +
    close +
    (es ? ' salir' : ' done')
  );
}

export function cargoPrompt(k, input, es) {
  const key = input.touch ? (es ? 'Kit' : 'Tools') : input.pad ? 'LB' : '9';
  return partName(k, es) + ' · ' + key + (es ? ' / Soldar' : ' / Weld');
}

export function fitNotice(b, t, es) {
  const fit = b.fit;
  if (fit && t >= fit.at && t - fit.at < 3) {
    const kept = b.rig.cargo;
    return (
      (es ? 'Soldado' : 'Welded') +
      ' · ' +
      partName(fit.part, es) +
      (kept ? (es ? ' · Recuperas ' : ' · Kept ') + partName(kept, es) : '')
    );
  }
  return '';
}
