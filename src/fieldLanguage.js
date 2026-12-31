// Room state and replay titles stay stable. Each player renders their own controls.
import {
  chapters,
  buildings,
  arenas,
  instruments,
  mutations,
  haunting,
  bylaws,
  moves,
  journeys,
} from './disasterData.js';

const table = new Map();
function align(words, text) {
  const labels = text.split('|');
  if (labels.length !== words.length) throw Error('Mismatched field labels');
  words.forEach((w, i) => table.set(w, labels[i]));
}
align(
  chapters,
  'Derbi de podadoras|Día de la fundación|Paciente cero|La calle hambrienta|Aviso de desalojo|Fortaleza móvil|La gran inundación|Cubierta de vuelo|Ciudad de carritos|Listos para despegar|Pelea planetaria|Se nos fue el universo|Piezas de repuesto|Vecinos sin invitación|La ciudad que dejamos atrás',
);
align(
  arenas.map((row) => row[0]),
  'El suburbio infinito|El vientre de la ballena espacial|Súper del fin de los tiempos|Gary, el miniplaneta|El rascacielos en caída libre|El tren sin fin|La Luna es de queso|Centro comercial inundado|Parque de atracciones clandestino|Depto. de Gravedad|El dormitorio|El planeta a punto de nacer',
);
align(
  moves,
  'Meta|Subir o bajar|Construir|Activar vehículo|Fusionar poderes|Poder fantasma|Votar|Usar entorno|Taller|Reparar|Lanzar cápsula|Copiar plano',
);
align(
  instruments,
  'Lanzacasas|Hora pico portátil|Aspiradora inversa|Grapadora gravitatoria|Cañón de divorcios|Océano de bolsillo|Rayo de desempleo|Látigo de recibos|Piano de precisión|Lanzahipotecas|Licuadora del tiempo|Géiser de pegamento|Control remoto|Rotonda portátil|Cañón de gansos|Palo de golf planetario|Fotocopiadora clonadora|Botón de malas ideas',
);
align(
  haunting,
  'Duende|Ángel guardián|Nube de tormenta|General zombi|Motor viviente|Cono de tráfico|Miniplaneta|Parásito',
);
align(
  mutations,
  'Protagonista|Física de caricatura|Piernas infinitas|Nostalgia explosiva|Gravedad personal|Inmunidad legal|Daño inverso|Dimensión de bolsillo|Evolución de emergencia|Ejército de pasantes|Impulso infinito|Posesión de objetos|Demasiada rabia para morir|El universo me debe una',
);
align(
  buildings,
  'Casa|Garaje|Cafetería|Museo|Laboratorio|Puerto espacial|Torre de vigilancia|Granja|Estadio|Barricada|Clínica|Urna electoral',
);
align(
  bylaws,
  'Salud gratis|Carriles turbo|Alquiler doble|Gravedad baja|Derecho a reparar|Viernes de gansos gratis',
);
align(
  journeys.map((row) => row[0]),
  'La última tienda del planeta|Carretera zombi|El barrio contraataca|Oficina del espacio muerto|Apocalipsis de 100 días',
);

const labels = {
  'Mow for scrap': 'Corta césped y recoge chatarra',
  'Build a settlement': 'Funda un pueblo',
  'Bring a survivor aboard': 'Sube a un superviviente',
  'Pull a tooth': 'Saca un diente',
  'Install armor': 'Instala blindaje',
  'Assemble a flight deck': 'Arma una pista de despegue',
  'Trade with the carts': 'Comercia con los carritos',
  'Load rocket fuel': 'Carga el combustible',
  'Break an anchor': 'Rompe un ancla',
  'Install a continent': 'Instala un continente',
  'Capture a flag': 'Captura una bandera',
  'Barricade a checkout': 'Bloquea una caja',
  'Jump and plant': 'Salta y planta',
  'Make a weapon': 'Fabrica un arma',
  'Dig into the vault': 'Excava hasta la bóveda',
  'Collect fuel': 'Recoge combustible',
  'Pay $5 or ram through': 'Paga $5 o embiste',
  'Drive through': 'Atraviesa la puerta',
  'Ring the doorbell': 'Toca el timbre',
  'Catch the garage': 'Alcanza el garaje',
  'Choose a fate': 'Elige un destino',
  'Recharge air': 'Recarga el oxígeno',
  'Seal the hull': 'Sella el casco',
  'Restart engines': 'Reinicia los motores',
  'Launch a pod': 'Lanza una cápsula',
  'Capture an outpost': 'Captura una base',
  'Build or upgrade': 'Construye o mejora',
  'Collect a power': 'Recoge un poder',
  'Fire at the old city': 'Dispara a la ciudad antigua',
  'Make a rig edit • select Pit crew': 'Edita el vehículo en el taller',
  'Ram the wall • L boost': 'Embiste el muro • L turbo',
  'Survive the wind tunnel': 'Resiste el túnel de viento',
  'Jump the hydraulic press': 'Salta por encima de la prensa',
  'Protect a lot': 'Protege un terreno',
  'Build on open land': 'Busca un terreno vacío',
  'Survive to the next vote': 'Aguanta hasta la votación',
  'Defeat the attackers': 'Derrota a los atacantes',
  'Deploy an escort': 'Lanza una nave escolta',
  'Jump through the hatch': 'Salta por la escotilla',
  'Leave before the collapse': 'Escapa del derrumbe',
  'Dispatch a craft': 'Envía una nave',
  'Destroy the block': 'Destruye la cuadra',
  'Cure the neighborhood': 'Cura al vecindario',
  'Join the HOA': 'Únete a la asociación de vecinos',
  'Your machine': 'Tu máquina',
  'Your former civilization': 'Tu antigua civilización',
  'Whyopolis • City Hall': 'Whyopolis • Alcaldía',
  'Crash Test County': 'Pista de pruebas',
  'Disaster Roulette': 'Ruleta de desastres',
  'Carrier Combat': 'Combate de portaaviones',
  'L launch • H fire from orbit': 'L despega • H dispara desde órbita',
  'Exposed • H fire or L strike': 'Vulnerable • H dispara, L golpea',
  'Brace for the first attack': 'Prepárate para el primer ataque',
  'Deliver to your side': 'Lleva la pieza a tu lado',
  'Bolt to your fortress': 'Atornilla a tu fortaleza',
  'Bolt to the fortress': 'Atornilla a la fortaleza',
  'Intercept a carrier': 'Intercepta a un rival',
  'Build an extension • $4': 'Amplía la casa • $4',
  'Roll through pins • L dash': 'Derriba los pinos • L acelera',
  'Move a pin or build a bumper': 'Mueve un pino o pon una barrera',
  'Vote in secret • L ignite': 'Voto secreto • L enciende',
  'Ignite the next fuse': 'Enciende la mecha',
  'Collect a fare': 'Recoge al pasajero',
  'Feed the toddler': 'Dáselo al bebé',
  'Tag a fake': 'Atrapa al impostor',
  'Scan for a fake': 'Busca al impostor',
  'Hold still • fool the scan': 'Quédate quieto',
  'Copy a prop': 'Copia un objeto',
  'Stop inside • L handbrake': 'Estaciona • L freno de mano',
  'Steal a ring': 'Roba un anillo',
  'Run off with it': 'Escapa con el anillo',
  'Find the rings': 'Busca los anillos',
  'Find the flowers': 'Busca las flores',
  'Find the cake': 'Busca el pastel',
  'Find the band': 'Busca a la banda',
  'Find the officiant': 'Busca al oficiante',
  'Walk down the aisle': 'Camina al altar',
  'R board a machine': 'R para subir',
  'Upgrade transport at beacon': 'Mejora el vehículo en la baliza',
  'Claim expanding beacon': 'Captura la baliza',
  'Stamp this timeline': 'Marca este tiempo',
  'Stamp the future': 'Marca el futuro',
  'Meet your past self': 'Busca a tu yo del pasado',
  'Deliver before the rewind': 'Entrega antes de retroceder',
  'Unlock the moving outer room': 'Abre la sala exterior',
  'Catch the exit': 'Alcanza la salida',
  'Escape the outer room': 'Escapa de la sala',
  Exit: 'Bajar',
  Board: 'Subir',
  'Turn off': 'Apagar',
  'Turn on': 'Encender',
  Ultimate: 'Súper',
  'Storm vote': 'Votar',
  Editing: 'En edición',
  Elect: 'Elegir',
};
for (const [w, label] of Object.entries(labels)) table.set(w, label);
align(
  ['Couch', 'Dining table', 'Plumbing', 'Framed drawing', 'Fridge', 'Foundation'],
  'sofá|mesa|tuberías|cuadro|refrigerador|cimientos',
);
align(
  ['Airtime', 'No collision', 'Speed over 8', 'Drive backward'],
  'salta|no choques|supera 8|conduce en reversa',
);
align(
  ['Blue block', 'Moon biscuit', 'Squeaky goose', 'Receipt', 'Toy truck'],
  'bloque azul|galleta lunar|ganso de juguete|recibo|camión de juguete',
);
align(
  ['Left leg', 'Right leg', 'Left hand', 'Right hand', 'Head', 'Tail', 'Wings', 'Stomach'],
  'Pierna izq.|Pierna der.|Mano izq.|Mano der.|Cabeza|Cola|Alas|Estómago',
);
const prefixes = {
  'Fetch ': 'Busca ',
  'Break loose • ': 'Arranca ',
  'Drop off • ': 'Destino • ',
  'Take ': 'Toma ',
  'Buy • ': 'Compra • ',
  'Upgrade • ': 'Mejora • ',
  'Protect until vote • ': 'Protege hasta la elección • ',
  'Survive the storm • ': 'Resiste • ',
  'Defeat loose links • ': 'Elimina los eslabones • ',
  'Build ': 'Construye • ',
};
const suffixes = {
  ' • K changes': ' • K cambia',
  ' • L coordinate a stomp': ' • L pisa en equipo',
  ' • high': ' • arriba',
};
export function fieldEs(word) {
  if (!word || typeof word !== 'string') return word;
  if (table.has(word)) return table.get(word);
  for (const [end, label] of Object.entries(suffixes))
    if (word.endsWith(end)) return fieldEs(word.slice(0, -end.length)) + label;
  for (const [start, label] of Object.entries(prefixes))
    if (word.startsWith(start)) return label + fieldEs(word.slice(start.length));
  return word.replace(/^Key (\d+) of 3$/, 'Llave $1 de 3');
}
export function statsEs(text) {
  return fieldEs(text)
    .replace(/^Wave /, 'Oleada ')
    .replace(' • Vote ', ' • Voto ')
    .replace(' pilot', ' piloto')
    .replace(/^Day /, 'Día ')
    .replace(/^Floor /, 'Piso ')
    .replace('Jump now!', '¡Salta!')
    .replace('Lift ', 'Ascensor ')
    .replace(/^Air /, 'Aire ')
    .replace(/^Fuel /, 'Combustible ')
    .replace(/^Hull /, 'Casco ')
    .replace(' in ', ' en ')
    .replace(' souls', ' almas')
    .replace(/^Evolved /, 'Evolución ')
    .replace('Early storm', 'Tormenta');
}
export const handset = {
  change: 'OTRA',
  act: 'IR',
  job: 'CICLO',
  fire: 'TIRO',
  use: 'USAR',
  reload: 'SUBIR',
  jump: 'SALTA',
};
export const touchEs = {
  WASD: 'Palanca',
  H: 'TIRO',
  L: 'IR',
  K: 'CICLO',
  J: 'OTRA',
  R: 'SUBIR',
  E: 'USAR',
  X: 'Kit / Elegir',
  B: 'Kit / Ley',
  Q: 'Kit',
  Space: 'SALTA',
};
