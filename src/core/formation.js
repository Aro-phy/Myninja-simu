// Formation telle que l'utilisateur la compose, et sa traduction pour le moteur.
// formation = { name, type, members: [{ id, pos, nature, natureLevel, awakening, skill, stats, gear: [6 sets], acc: [4 sets] }], mainTalents }
// acc : un set par paire (force, chakra, agility, power) — une paire dépareillée ne donne aucun bonus de set.
import { ninjaById, gearById, accById } from '../data/index.js';

export const GEAR_SLOTS = ['Attaque physique', 'Défense physique', 'Attaque stratégique', 'Défense stratégique', 'Vitesse', 'Puissance'];
export const ACC_PAIRS = ['force', 'chakra', 'agility', 'power'];
export const PAIR_FR = { force: 'Force', chakra: 'Chakra', agility: 'Agilité', power: 'Puissance' };
export const LIMITS = { vanguard: 1, assaulter: 2, supporter: 3 }; // + le personnage principal, qui joue en attaquant
export const isMagic = (n, m) => (m?.attackType || n.attackType || (n.role === 'supporter' ? 'magic' : 'physical')) === 'magic';

export function gearEntries(gear, acc) {
  const out = [], count = {};
  for (const id of gear || []) if (id) count[id] = (count[id] || 0) + 1;
  for (const [id, n] of Object.entries(count)) for (const t of [2, 4, 6]) if (n >= t) out.push(...(gearById.get(id)?.tiers[t] || []));
  (acc || []).forEach((id, i) => { if (id) out.push(...(accById.get(id)?.pairs[ACC_PAIRS[i]] || [])); });
  if (acc?.length === 4 && acc[0] && acc.every((x) => x === acc[0])) out.push(...(accById.get(acc[0])?.full || []));
  return out;
}
export function toEngine(f) {
  return { name: f.name, type: f.type, members: f.members.map((m) => {
    const ninja = ninjaById.get(m.id);
    if (!ninja) throw new Error(`Ninja inconnu : ${m.id}`);
    return { ninja, pos: m.pos ?? 0, nature: m.nature || 'none', natureLevel: m.natureLevel || 1, awakening: m.awakening ?? undefined, skillAwakening: m.skill, attackType: m.attackType,
      stats: m.stats || {}, gearEntries: [gearEntries(m.gear, m.acc)], mainTalents: ninja.isMain ? f.mainTalents : undefined, boost: m.boost };
  }) };
}
export function check(f) {
  const n = { vanguard: 0, assaulter: 0, supporter: 0 }, err = [], seen = new Set();
  for (const m of f.members) {
    const x = ninjaById.get(m.id); if (!x) continue;
    if (seen.has(m.id)) err.push(`${x.name} est en double.`); seen.add(m.id);
    if (!x.isMain) n[x.role]++;
  }
  const fr = { vanguard: 'avant-garde', assaulter: 'attaquants', supporter: 'supports' };
  for (const r in LIMITS) if (n[r] > LIMITS[r]) err.push(`${LIMITS[r]} ${fr[r]} maximum.`);
  if (f.members.length > 5) err.push('5 ninjas maximum, personnage principal compris.');
  if (!f.members.length) err.push('La formation est vide.');
  return err;
}
