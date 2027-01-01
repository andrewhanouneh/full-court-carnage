import { Cloth, clothHint } from './cloth.js';
import { Crowd, crowdHint } from './crowd.js';
import { Light, lightHint } from './light.js';
import { Lens, lensHint } from './lens.js';
import { VanGame, vanHint } from './vanGame.js';

const games = {
  cloth: [Cloth, clothHint],
  crowd: [Crowd, crowdHint],
  light: [Light, lightHint],
  lens: [Lens, lensHint],
  van: [VanGame, vanHint],
};
export class Festival {
  constructor(sim) {
    return new games[sim.q.kind][0](sim);
  }
}
export const festivalHint = (q, p, es) => games[q.kind][1](q, p, es);
