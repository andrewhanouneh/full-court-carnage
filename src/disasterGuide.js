import { bossAdvice } from './disasterBoss.js';
import { arenas, disasterFor } from './disasterData.js';

// Guides belong to the local pilot. No room needs to share a language choice.
const key = 'why-disaster-guide';
let preference;
export function guideLanguage(es) {
  preference = es ? 'es' : 'en';
  try { localStorage.setItem(key, preference); } catch {}
  document.dispatchEvent(new CustomEvent('why-language', { detail: !!es }));
}
export function spanish() {
  try {
    if (preference) return preference === 'es';
    return (localStorage.getItem(key) || localStorage.getItem('whymania-lang')) === 'es';
  } catch {
    return false;
  }
}
const party = [
  'Arranca los muebles y llévalos a tu zona. Insiste para soltar los cimientos y las tuberías.',
  'Compra terrenos, mejora tus edificios y cobra renta. Si te endeudas, tiembla el piso.',
  'Si eres la bola, pulsa L para rodar. Los demás pueden mover los pinos o poner barreras.',
  'Elige tu desastre en secreto. Enciende cuatro mechas y sobrevive a lo que eligieron los demás.',
  'Lleva muebles a tu fortaleza. Dispara cerca de una fortaleza rival para robarle un mueble.',
  'Recoge pasajeros. Gana estrellas al cumplir las demandas de cada uno antes de llegar.',
  'Busca el juguete que pide el bebé y llévaselo antes del berrinche.',
  'Copia un objeto y quédate quieto. Si te toca buscar, escanea la zona y atrapa al impostor.',
  'Cada piloto mueve una parte del animal. L activa tu habilidad y permite pisar la meta.',
  'Amplía tu casa sin permiso. Frena a los inspectores o desarma la ampliación del vecino.',
  'L activa el freno. Detente dentro del último espacio antes de que cambie de sitio.',
  'Lleva los preparativos al altar o roba los anillos. L a distancia lanza pastel.',
  'Alcanza las balizas y mejora tu vehículo. En duelo tienes tres vidas. Después eres un fantasma.',
  'Marca dos puntos en el tiempo y alcanza a tu yo del pasado. L a distancia te devuelve al inicio.',
  'Busca las tres llaves. Atrapa la salida y abre la sala que corre con tu sala adentro.',
];
const zombies = [
  'Protege las cajas, rescata empleados y cultiva en el techo. Guarda el recibo para el inspector.',
  'Cuida el combustible y repara tu vehículo. Los daños te acompañan hasta el siguiente pueblo.',
  'Evita los techos que muerden. Al final puedes curar el barrio, destruirlo o dirigirlo.',
  'Sella las fugas de oxígeno, enciende los motores y escapa en las cápsulas.',
  'Resiste cien días. Hay ballenas voladoras el día 48. El día 100 llega la luna zombi.',
];
const bosses = [
  'Salta las bombas, esquiva las olas y entra al pato para romper el silbato.',
  'Sube por el lado marcado y arranca los soportes del edificio.',
  'El cerebro aprende de tus armas y tus movimientos. Destruye las copias.',
  'Rompe los imanes para recuperar tu vehículo. Embiste la caja.',
  'Sube por las capas caídas y lanza a los novios al espacio.',
  'Corta cada tramo y acaba con las salchichas que nacen de él.',
  'Salta la lava. Despega cerca del núcleo y dispara desde el aire.',
  'Evita el remolino. Salta entre las plataformas y quita el tapón.',
  'Entrega los formularios antes de la próxima evaluación de desempeño.',
];
const guides = {
  war: 'Empieza con $50 y una podadora. Construye una ciudad y lucha contra tu propio pasado a lo largo de quince capítulos.',
  city: 'K elige un edificio. L construye o mejora. X vota y B cambia tu propuesta de ley. Protege la ciudad.',
  lab: 'Edita un vehículo, rompe el muro, cruza el túnel de viento y salta la prensa. Las piezas son gratis.',
  roulette: 'Vota por el siguiente desastre y reúne poderes en el aro. Sobrevive a cinco votaciones.',
  carrier: 'Lanza una nave de escolta desde la cubierta y captura las bases antes del contraataque.',
};
const worlds = [
  'Entra en las casas o el refrigerador. El jardín te devuelve tu tamaño.',
  'Usa las costillas para evitar la marea y sal por el espiráculo.',
  'Cada pasillo cambia de época. Cuidado con las estampidas.',
  'Salta para entrar en órbita y excava un atajo por el planeta.',
  'Salta al caer para abrir el paracaídas y esquiva los elevadores.',
  'Cambia de vía, separa vagones y esquiva el otro tren.',
  'Excava el queso para entrar en los túneles. Cuidado con el queso fundido.',
  'Usa un bote o un tanque de lastre para explorar las tiendas bajo el agua.',
  'Construye cerca de la vía para cambiar el recorrido de la montaña rusa.',
  'Cada sala tiene su propia gravedad. Usa los controles para intercambiarla.',
  'Evita la aspiradora y usa el ventilador para salir volando.',
  'Salta las grietas y esquiva a la criatura que sale del planeta.',
];
export const enMoves = [
  'Board / leave',
  'Build here',
  'Rig switch',
  'Fuse • $5',
  'Role / super',
  'Storm vote',
  'Scenery',
  'Edit rig',
  'Repair',
  'Launch pod',
  'Exhibit',
  'Elect',
  'Law',
  'Building',
  'Power',
];
export const esMoves = [
  'Subir / bajar',
  'Construir',
  'Activar piezas',
  'Fusionar • $5',
  'Rol / súper',
  'Votar desastre',
  'Entorno',
  'Editar',
  'Reparar',
  'Lanzar nave',
  'Exhibir',
  'Elegir alcalde',
  'Ley',
  'Edificio',
  'Poder',
];
export function brief(spec, es) {
  if (!es) return spec.type === 'boss' ? bossAdvice[spec.index] : spec.brief;
  switch (spec.type) {
    case 'party':
      return party[spec.index];
    case 'campaign':
      return zombies[spec.index];
    case 'boss':
      return bosses[spec.index];
    default:
      return guides[spec.type];
  }
}
export function terrain(index, es) {
  return es ? worlds[index] : arenas[index][5];
}
export function notes(q, b) {
  if (b.edit)
    return 'J cambia el anclaje. K cambia de página. Mueve la pieza con WASD, aplica con E y termina con L.';
  if (b.ghost)
    return (
      'H activa tu poder de fantasma. Cambia de rol con J. ' +
      (b.out ? 'Sigue molestando a tus rivales.' : 'Reúne cuatro almas para volver.')
    );
  if (b.seat != null)
    return 'K cambia de puesto, E activa la máquina y R te permite bajar. Apunta y dispara por tu cuenta.';
  return (q.boss.hp ? bosses[q.boss.id] : brief(disasterFor(q.mode), true)) + ' ' + terrain(q.map, true);
}
export function installGuide(preset, refresh) {
  const switcher = document.createElement('button');
  switcher.id = 'edLanguage';
  switcher.type = 'button';
  let es = spanish();
  const status = preset.querySelector('summary'),
    [move, touch, guests] = preset.querySelectorAll('p');
  const description = document.createElement('p');
  const opt = document.createElement('details'),
    keys = document.createElement('summary'),
    list = document.createElement('p');
  opt.append(keys, list);
  preset.insertBefore(opt, preset.querySelector('button'));
  status.after(switcher, description);
  const old = [move, touch, guests].map((x) => x.textContent);
  const hotkeys = '1234567890ZXBNM';
  function paint() {
    switcher.textContent = es ? 'English guide' : 'Guía en español';
    status.textContent = es ? 'Guía, controles y salas' : 'Controls and joining a room';
    const paragraphs = es
      ? [
          'Sigue el camino dorado. WASD para moverte. H dispara, J cambia de arma, L completa la acción, R sube o baja y Espacio salta. K cambia de acción y E la usa. Q abre las herramientas. C cambia la cámara y F la radio.',
          'En pantalla táctil, mueve la palanca, toca IR para actuar y mantén TIRO para disparar. Con un control usa la palanca izquierda, el gatillo derecho y el botón Vista para la acción.',
          'Guarda tu equipo antes de unirte a una sala con código. La ciudad y el avance dependen de quien crea la sala. En Infinity War todos empiezan con una podadora.',
        ]
      : old;
    [move, touch, guests].forEach((p, i) => {
      p.textContent = paragraphs[i];
      p.lang = es ? 'es' : 'en';
    });
    keys.textContent = es ? 'Atajos para herramientas' : 'Tool shortcuts';
    list.textContent = (es ? esMoves : enMoves).map((s, i) => hotkeys[i] + '    ' + s).join('\n');
    opt.lang = es ? 'es' : 'en';
    description.lang = opt.lang;
  }
  switcher.onclick = () => guideLanguage(!es);
  document.addEventListener('why-language', event => {
    es = event.detail;
    document.getElementById('scrapLab')?.dispatchEvent(new CustomEvent('garage-language',{detail:es}));
    paint();
    refresh();
  });
  paint();
  return (spec) => {
    description.textContent = brief(spec, es);
    return es;
  };
}
