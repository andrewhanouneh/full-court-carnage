import { Fan, fanHint } from './fan.js';
import { Hand, handHint } from './hand.js';
import { Wax, waxHint } from './wax.js';
import { Stilt, stiltHint } from './stilt.js';

const games = { fan: [Fan, fanHint], hand: [Hand, handHint], wax: [Wax, waxHint], stilt: [Stilt, stiltHint] };
export class Stunts {
  constructor(sim) {
    return new games[sim.q.kind][0](sim);
  }
}
export const stuntHint = (q, p, es) => games[q.kind][1](q, p, es);
