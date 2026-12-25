import { buildZayde, buildSanta } from './eggs/scenes1.js';
import { buildWedding, buildPenguins, buildTaxes, buildBallet, buildCow } from './eggs/scenes2.js';
export const EGGS = [
  { id: 'zayde', title: 'Centre Court Belongs to Morty', threshold: 150, blurb: 'One 84 year old point guard. Ten killer clowns. One song.', duration: 38.2, build: buildZayde },
  { id: 'santa', title: 'The Off-Season', threshold: 350, blurb: 'Santa. The Grand Canyon. No shirt. Nine hoops.', duration: 35.5, build: buildSanta },
  { id: 'toasters', title: 'Till Crumbs Do Us Part', threshold: 600, blurb: 'A goose marries two toasters. The microwave has opinions.', duration: 20.5, build: buildWedding },
  { id: 'penguins', title: 'Los Pinguinos Submarinos', threshold: 900, blurb: 'A mariachi band surfaces. Nobody asked for quiet.', duration: 22.5, build: buildPenguins },
  { id: 'bigfoot', title: 'Occupation: Blurry', threshold: 1300, blurb: 'Bigfoot does his taxes. His accountant is a pigeon.', duration: 20.5, build: buildTaxes },
  { id: 'rex', title: 'Swan Lake, Seven Tonnes', threshold: 1800, blurb: 'A T-Rex in a tutu. A chandelier with concerns.', duration: 21.5, build: buildBallet },
  { id: 'cow', title: 'The Graduate', threshold: 2400, blurb: 'The aliens are giving one back.', duration: 22.5, build: buildCow },
];
