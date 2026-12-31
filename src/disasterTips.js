import { haunting, instruments, mutations, calamities } from './disasterData.js';
const en = {
  arms: [
    'Launch a furnished house. The kitchen sets the landing zone on fire.',
    'Send three lanes of traffic straight through the crowd.',
    'Vacuum up four props. Fire again to unload the whole mess.',
    'Pin an enemy to a surface or staple two targets together.',
    'Split a building in two or tear parts off a vehicle.',
    'Flood the floor to push enemies away and put out fires.',
    'Stop a machine for three seconds and cut its jets.',
    'Whip a target around a building or reel it in.',
    'Mark a landing spot for a grand piano. Give it a second.',
    'Three mortgages on one target will crack the ground.',
    'Merge two zombies into one stronger hybrid. Good luck.',
    'Glue two props together and stall your target.',
    'Steer a rival vehicle or make a zombie fight for you.',
    'Pull a crowd into a damaging traffic circle.',
    'Send a very persistent goose after one opponent.',
    'Launch a target into orbit. No return ticket.',
    'Copy a prop and send a double into the fight.',
    'Start a random catastrophe. Plan B is luck.',
  ],
  powers: [
    'Fire faster and occasionally shrug off a hit.',
    'Hang at the top of a jump. Jump again to fall.',
    'Grow a leg with each pickup to run faster and jump higher.',
    'Restore nearby structures and fill craters as you go.',
    'Run up walls or jump onto a moving roof. Jump again to drop.',
    'Ignore damage from environmental hazards.',
    'Grow and resist damage when hit.',
    'Fire near a building with no enemies around. Fire again to unpack it.',
    'Get a burst of speed or a surprise escape jump when hit.',
    'Three interns join the fight. Their aim needs work.',
    'Keep moving and ram targets to build speed.',
    'Disguise yourself as scenery for 16 seconds or until you fire.',
    'Your scattered body parts keep fighting for nine seconds.',
    'Survive one fatal hit and bounce back with 65 HP.',
  ],
  ghosts: [
    'Possess a prop and fling it toward an enemy.',
    'Catch a falling ally, heal them and give them a shield.',
    'Zap up to five nearby opponents with lightning.',
    'Recruit up to four zombies for seven seconds.',
    'Repair and boost a friendly vehicle.',
    'Redirect traffic with a cone. No permit required.',
    'Pull enemies and loose props into your orbit.',
    'Delay a boss attack and hurt it, or stun a nearby enemy.',
  ],
  other: [
    'Your equipment',
    'Weapon',
    'Power',
    'Afterlife',
    'Try a combination',
    'Run with Personal Gravity, Infinite Momentum and Reverse Damage to become a meteor.',
    'Use the Cloning Photocopier with Object Possession and Pocket Dimension. Store a prop, then fire again to release four copies.',
    'Check the controls and choose your gear before joining.',
    'Gravity on lunch',
    'Emotional vehicles',
    'Sunfall',
    'Nested apocalypse',
    'Migrating houses',
    'Folded map',
    'Carbonated ocean',
    'Seat exchange',
    'Hand of zoning',
    'Orbital duel',
    'Mandatory apologies',
    'Parallel pileup',
  ],
};
const es = {
  arms: [
    'Lanza una casa amueblada. La cocina prende fuego al suelo al caer.',
    'Suelta tres carriles de tráfico para abrirte paso.',
    'Aspira cuatro objetos y vuelve a disparar para lanzarlos juntos.',
    'Grapa a un enemigo a una superficie o une a dos enemigos.',
    'Parte un edificio en dos o arranca piezas de un vehículo.',
    'Inunda el suelo para alejar a los enemigos y apagar incendios.',
    'Detén una máquina durante tres segundos y apaga sus propulsores.',
    'Haz que tu objetivo gire alrededor de un edificio o atráelo hacia ti.',
    'Marca dónde caerá el piano de cola. Dale un segundo.',
    'Tres hipotecas sobre un mismo objetivo rompen el suelo.',
    'Fusiona dos zombis en uno más fuerte. Buena suerte.',
    'Pega dos objetos entre sí y detén a tu rival.',
    'Maneja el vehículo de un rival o haz que un zombi pelee de tu lado.',
    'Atrapa a varios rivales en una glorieta que les hace daño.',
    'Manda a un ganso muy insistente a perseguir a un rival.',
    'Lanza al objetivo a la órbita. Solo boleto de ida.',
    'Copia un objeto y manda a un doble a pelear.',
    'Provoca una catástrofe al azar. El plan B es tener suerte.',
  ],
  powers: [
    'Dispara más rápido y esquiva algún golpe de vez en cuando.',
    'Flota en la cima del salto. Salta otra vez para caer.',
    'Cada objeto que recojas te da otra pierna para correr y saltar mejor.',
    'Restaura edificios cercanos y rellena cráteres al pasar.',
    'Corre por las paredes o salta sobre un vehículo en marcha. Salta otra vez para bajar.',
    'Los peligros del entorno ya no te hacen daño.',
    'Al recibir un golpe, creces y resistes más daño.',
    'Dispara cerca de un edificio sin enemigos alrededor. Vuelve a disparar para sacarlo.',
    'Al recibir daño, ganas velocidad o saltas para escapar.',
    'Te ayudan tres pasantes. Les falta puntería.',
    'Sigue en marcha y embiste a tus rivales para ganar velocidad.',
    'Disfrázate de un objeto durante 16 segundos o hasta que dispares.',
    'Las partes de tu cuerpo siguen peleando durante nueve segundos.',
    'Sobrevive a un golpe mortal y recupera 65 puntos de vida.',
  ],
  ghosts: [
    'Toma el control de un objeto y lánzalo hacia un enemigo.',
    'Atrapa a un aliado en plena caída, cúralo y dale un escudo.',
    'Lanza rayos contra un máximo de cinco rivales cercanos.',
    'Recluta hasta cuatro zombis durante siete segundos.',
    'Repara y acelera un vehículo aliado.',
    'Desvía el tráfico con un cono. No hace falta un permiso.',
    'Atrae enemigos y objetos sueltos hacia tu órbita.',
    'Retrasa el ataque del jefe y hazle daño o aturde a un rival cercano.',
  ],
  other: [
    'Tu equipo',
    'Arma',
    'Poder',
    'Ultratumba',
    'Prueba una combinación',
    'Corre con Personal Gravity, Infinite Momentum y Reverse Damage para convertirte en un meteoro.',
    'Usa Cloning Photocopier con Object Possession y Pocket Dimension. Guarda un objeto y vuelve a disparar para soltar cuatro copias.',
    'Revisa los controles y elige tu equipo antes de unirte.',
    'La gravedad sale a comer',
    'Vehículos sensibles',
    'Se cae el sol',
    'Un apocalipsis dentro de otro',
    'Casas migratorias',
    'Mapa doblado',
    'Océano con gas',
    'Cambio de asientos',
    'La mano del urbanista',
    'Duelo orbital',
    'Disculpas obligatorias',
    'Choque de realidades',
  ],
};
import { fieldEs } from './fieldLanguage.js'
export const stormName = (i, spanish) => (spanish ? es.other[i + 8] : calamities[i]);
export function startingKit(panel) {
  const details = document.createElement('details');
  details.id = 'edGearGuide';
  details.innerHTML = '<summary></summary><div></div>';
  panel.after(details);
  const main = details.lastElementChild;
  const rows = Array.from({ length: 4 }, () => {
    const p = document.createElement('p');
    p.innerHTML = '<strong></strong> <span></span>';
    main.append(p);
    return p;
  });
  return (active, selectors, spanish) => {
    details.hidden = !active;
    if (!active) return;
    const arm = +selectors.arm.value || 0,
      power = +selectors.mutation.value || 0,
      role = +selectors.ghostJob.value || 0;
    const { arms, powers, ghosts, other } = spanish ? es : en;
    details.lang = spanish ? 'es' : 'en';
    details.firstElementChild.textContent = other[0] + ' • ' + instruments[arm];
    const names = [instruments[arm], mutations[power], haunting[role]];
    const notes = [
      arms[arm],
      powers[power],
      ghosts[role],
      other[arm === 16 || power === 11 || power === 7 ? 6 : 5],
    ];
    rows.forEach((p, i) => {
      p.firstElementChild.textContent = other[i + 1] + (i === 3 ? '' : ' / ' + (spanish?fieldEs(names[i]):names[i]));
      p.lastElementChild.textContent = notes[i];
    });
  };
}
export function tip(b, spanish) {
  const { arms, powers, ghosts } = spanish ? es : en;
  if (b.ghost) return ghosts[b.role];
  const weapon = (spanish?fieldEs(instruments[b.tool]):instruments[b.tool]) + ' • ' + arms[b.tool];
  const next = (spanish?fieldEs(mutations[b.nextPower]):mutations[b.nextPower]) + ' • ' + powers[b.nextPower];
  return weapon + '\n' + next;
}
