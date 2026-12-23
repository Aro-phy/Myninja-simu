// Accès aux fiches : ninjas et équipements, plus les ninjas ajoutés par l'utilisateur.
import VANGUARDS from './vanguards.js';
import ASSAULTERS from './assaulters.js';
import SUPPORTERS from './supporters.js';
import GEAR from './gear.js';
import ACC from './accessories.js';

export const NINJAS = [...VANGUARDS, ...ASSAULTERS, ...SUPPORTERS];
export { GEAR, ACC };
export const ninjaById = new Map(NINJAS.map((n) => [n.id, n]));
export const gearById = new Map(GEAR.map((g) => [g.id, g]));
export const accById = new Map(ACC.map((g) => [g.id, g]));
export const MAIN = ninjaById.get('main');

export function addNinja(n) { // ninja personnel (collé par l'utilisateur) : remplace celui du même id
  const i = NINJAS.findIndex((x) => x.id === n.id);
  if (i >= 0) NINJAS[i] = n; else NINJAS.push(n);
  ninjaById.set(n.id, n);
}
export function removeNinja(id) { const i = NINJAS.findIndex((x) => x.id === id && x.custom); if (i >= 0) { NINJAS.splice(i, 1); ninjaById.delete(id); } }
