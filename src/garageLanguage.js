import { parts } from './scrap.js';
import { switches } from './rigLinks.js';
import { spanish } from './disasterGuide.js';

const nombres =
  'Vacío|Propulsor|Pala|Escudo|Resorte|Imán|Cañón|Ala|Botiquín|Neumático|Bobina|Sierra de pizza|Desfibrilador|Mortero de confeti|Bisagra|Pistón|Rotor|Rótula|Suspensión|Cabrestante|Cinta|Electroimán|Globo|Relé|Lanzadera|Cabina|Lastre|Taladro|Pata|Cuarto de ladrillo|Autobús|Cabeza de pato|Parachoques|Cubierta de vuelo|Vela|Silla de oficina|Mandíbula de dinosaurio|Techo'.split(
    '|',
  );
const ayuda = [
  'Menos peso, más velocidad.',
  'Pulsa Espacio para acelerar. En la parte trasera da el doble de empuje.',
  'Aplasta zombis y obstáculos. Golpea más fuerte al frente.',
  'Absorbe golpes hasta romperse.',
  'Salta más alto y rebota al aterrizar.',
  'Atrae piezas cercanas.',
  'Dispara al blanco más cercano.',
  'Coloca dos alas opuestas para planear más lejos.',
  'Cura al conductor cerca de los controles.',
  'Mejora el agarre y reduce los derrapes.',
  'Electrocuta al aterrizar.',
  'Corta zombis y carrocerías al contacto.',
  'Revive a un compañero cercano. En carreras cura al conductor.',
  'Cubre de confeti a un grupo de enemigos.',
  'Pliega una rama completa.',
  'Extiende las piezas que tenga conectadas.',
  'Eleva la máquina al encenderse.',
  'Balancea todas las piezas de la rama.',
  'Suaviza los aterrizajes.',
  'Remolca objetos o enemigos. Salta cerca de una torre para columpiarte y otra vez para soltar.',
  'Empuja objetos hacia el frente. Prueba con una sierra.',
  'Atrae metal y roba piezas expuestas a otros vehículos.',
  'Añade globos para levantar más peso.',
  'Alimenta las piezas conectadas con un solo interruptor.',
  'Desprende y lanza toda la rama.',
  'Un compañero puede ocupar este puesto.',
  'Actívalo para sumergirte y apágalo para salir a flote.',
  'Abre túneles en el suelo y atraviesa estructuras.',
  'Camina sobre obstáculos. Combina dos para pisotear.',
  'Cuarto blindado con ventanas rompibles.',
  'Compartimento para pasajeros.',
  'Un graznido que aleja a los enemigos.',
  'Hace rebotar objetos como en un pinball.',
  'Construye una lanzadera encima.',
  'Despliega la vela para recibir un impulso.',
  'Gira en las curvas y absorbe el primer golpe.',
  'Muerde enemigos. Usa una bisagra o una rótula.',
  'Protege a los pasajeros de los escombros.',
];
export const partName = (k, es) => (es ? nombres[k] : parts[k][0]);
export const partTip = (k, es) => (es ? ayuda[k] : parts[k][2]);
export const triggers = [
  'Interruptor',
  'Siempre',
  'Enemigo cerca',
  'En el aire',
  'Con daños',
  'En movimiento',
  'Al ritmo',
  'Apagado',
];
const operations = {
  prev: ['Previous', 'Anterior'],
  next: ['Next', 'Siguiente'],
  turn: ['Orbit view', 'Girar vista'],
  sim: ['Test switch', 'Probar interruptor'],
  all: ['All on', 'Activar todo'],
  add: ['Add part', 'Añadir pieza'],
  mirror: ['Mirror copy', 'Copia reflejada'],
  remove: ['Remove', 'Quitar'],
  clear: ['New chassis', 'Chasis nuevo'],
  save: ['Park here', 'Estacionar'],
  load: ['Drive this', 'Conducir'],
  recover: ['Recover last race layout', 'Recuperar último diseño'],
  export: ['Show code', 'Ver código'],
  import: ['Import', 'Importar'],
};
const labels = {
  'Starter cart': 'Modelo inicial',
  'Cart part': 'Pieza',
  'Garage bay': 'Plaza de garaje',
  'Body paint': 'Pintura',
  'Build code': 'Código de vehículo',
  Support: 'Soporte',
  Trigger: 'Activación',
  Height: 'Altura',
  Yaw: 'Giro',
  'Half width': 'Semiancho',
  'Half length': 'Semilargo',
};
export function garageLanguage(wrap, choice) {
  const t = spanish(),
    ix = +t;
  wrap.lang = t ? 'es' : 'en';
  const mark = (sel, s) => {
    const el = wrap.querySelector(sel);
    if (el) el.textContent = s;
  };
  mark(':scope > summary', t ? 'Desguace • Construye tu vehículo' : 'Scrapyard • Build your cart');
  mark(':scope details summary', t ? 'Garaje y códigos' : 'Fleet & share codes');
  mark('[data-board] b', t ? 'PILOTO' : 'DRIVER');
  const buttons = wrap.querySelectorAll('[data-controls] button');
  buttons.forEach(
    (b, i) =>
      (b.textContent = (t ? ['Cargar', 'Deshacer', 'Instalar'] : ['Load preset', 'Undo', 'Fit part'])[i]),
  );
  for (const [id, names] of Object.entries(operations)) mark('[data-' + id + ']', names[ix]);
  for (const el of wrap.querySelectorAll('[aria-label]')) {
    const name = el.dataset.origin || el.getAttribute('aria-label');
    if (!labels[name]) continue;
    el.dataset.origin = name;
    const label = t ? labels[name] : name;
    el.setAttribute('aria-label', label);
    if (el.parentElement.tagName === 'LABEL') el.parentElement.firstChild.textContent = label + ' ';
    if (name === 'Build code') el.placeholder = label;
    if (name === 'Trigger')
      Array.from(el.options).forEach((o, i) => (o.textContent = (t ? triggers : switches)[i]));
    if (name === 'Body paint')
      Array.from(el.options).forEach(
        (o, i) =>
          (o.textContent = (
            t
              ? ['Menta', 'Cereza', 'Yema', 'Cielo', 'Uva', 'Hielo']
              : ['Mint', 'Cherry', 'Yolk', 'Sky', 'Grape', 'Ice']
          )[i]),
      );
  }
  Array.from(choice.options).forEach(
    (o, i) => (o.textContent = partName(i, t) + ' · ' + parts[i][1] + ' kg'),
  );
  return t;
}
