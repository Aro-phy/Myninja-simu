// Stats d'écran plausibles d'une formation qu'on ne possède pas : un budget par palier, réparti selon le poste de chaque ninja.
// Valeurs arrondies, tirées de l'observation de formations PvP des quatre paliers du classement.
import { ninjaById, gearById, accById } from '../data/index.js';
import { gearEntries, isMagic, ACC_PAIRS } from './formation.js';
import { resolveKit } from '../engine/kit.js';

export const TIERS = {
  T1: { label: 'Palier 1 (rangs 1 à 10)', hp: 400e6, atk: 145e6, pdef: 33e6, mdef: 33e6, speed: 75e6, dr: 615, air: 445, hit: 440, dodge: 125, block: 90, punch: 112, aid: 107, fury: 116, attr: 12e6 },
  T2: { label: 'Palier 2 (rangs 11 à 30)', hp: 150e6, atk: 62e6, pdef: 21e6, mdef: 21e6, speed: 39e6, dr: 475, air: 368, hit: 400, dodge: 95, block: 85, punch: 80, aid: 80, fury: 108, attr: 8e6 },
  T3: { label: 'Palier 3 (rangs 50 à 80)', hp: 81e6, atk: 20e6, pdef: 10e6, mdef: 9.8e6, speed: 17e6, dr: 385, air: 315, hit: 330, dodge: 76, block: 80, punch: 66, aid: 47, fury: 103, attr: 4.5e6 },
  T4: { label: 'Palier 4 (rangs 87 à 120)', hp: 45e6, atk: 10e6, pdef: 7e6, mdef: 6.8e6, speed: 9.2e6, dr: 312, air: 232, hit: 285, dodge: 45, block: 45, punch: 40, aid: 22, fury: 95, attr: 2.5e6 },
};
export const POSTS = {
  main: { label: 'Personnage principal', hp: 0.68, atk: 0.83, pdef: 1.06, mdef: 1.02, speed: 0.77, dr: -16, air: -13, hit: -18, dodge: 18, punch: -8, aid: -6, alt: 0.6, gear: { hp: 100, air: 110, atk: 20, dr: 20, def: 50 } },
  carry: { label: 'Dealer principal', hp: 0.96, atk: 1.58, pdef: 1.04, mdef: 0.8, speed: 0.89, dr: 37, air: 1, hit: 16, dodge: -11, punch: -1, aid: 3, alt: 0.21, gear: { hp: 50, air: 60, atk: 110, dr: 120 } },
  opener: { label: 'Support de contrôle', hp: 1.08, atk: 0.68, pdef: 0.77, mdef: 0.97, speed: 1.4, dr: -38, air: 13, hit: 6, dodge: -6, punch: 16, aid: -1, alt: 0.29, gear: { hp: 95, air: 105, atk: 20, dr: 10, punch: 30 } },
  vanguard: { label: 'Avant-garde', hp: 1.8, atk: 0.61, pdef: 1.35, mdef: 1.05, speed: 0.76, dr: -53, air: 30, hit: -24, dodge: 22, punch: -15, aid: 5, alt: 0.31, gear: { hp: 110, air: 120, atk: 30, dr: 30, def: 50 } },
  assaulter: { label: 'Attaquant', hp: 0.95, atk: 0.9, pdef: 1.09, mdef: 0.95, speed: 0.85, dr: 15, air: 4, hit: -3, dodge: -10, punch: -5, aid: -3, alt: 0.2, gear: { hp: 95, air: 105, atk: 40, dr: 45, def: 30 } },
  supporter: { label: 'Support', hp: 0.95, atk: 0.7, pdef: 0.8, mdef: 0.98, speed: 1.03, dr: -25, air: -7, hit: -6, dodge: -9, punch: -12, aid: -2, alt: 0.25, gear: { hp: 95, air: 105, atk: 35, dr: 30, def: 30 } },
};
const CARD_MEAN = { vanguard: [43000, 23500, 41500, 430000], assaulter: [43000, 23500, 41500, 430000], supporter: [24000, 43500, 42000, 390000] };

// Bonus d'écran (« soi-même », sans condition) d'un équipement.
export function panelMods(gear, acc) {
  const o = {};
  for (const e of gearEntries(gear, acc)) if (!e.on && e.to === 'self' && !e.scale && !e.hpBelow) for (const m of e.mods || []) o[m.stat] = (o[m.stat] || 0) + m.value;
  return o;
}
// Force, Chakra et Agilité brutes d'un équipement (une petite part du total, mais elle départage un vieux set d'un récent).
export function rawAttributes(gear, acc) {
  const o = { force: 0, chakra: 0, agility: 0 }, add = (r) => { for (const k in r || {}) if (k in o) o[k] += r[k]; }, n = {};
  for (const id of gear || []) if (id) n[id] = (n[id] || 0) + 1;
  for (const id in n) for (const t of [2, 4, 6]) if (n[id] >= t) add(gearById.get(id)?.raw[t]);
  (acc || []).forEach((id, i) => { const a = accById.get(id); if (!a) return; const k = ACC_PAIRS[i]; add(a.raw[k]); if (k !== 'power') o[k] += 2 * (typeof a.piece === 'number' ? a.piece : a.piece?.[k] || 0); });
  if (acc?.[0] && acc.every((x) => x === acc[0])) add(accById.get(acc[0])?.raw.full);
  return o;
}
const RAW_REF = { force: 140e3, chakra: 140e3, agility: 190e3 };
export function applyGear(st, now, ref, magic) { // écart de stats d'écran entre deux équipements
  const s = { ...st }, d = (k) => (now[k] || 0) - (ref[k] || 0);
  const f = (...ks) => (100 + ks.reduce((a, k) => a + (now[k] || 0), 0)) / (100 + ks.reduce((a, k) => a + (ref[k] || 0), 0));
  s.hp *= f('hp'); s.atk *= f('atk', magic ? 'matk' : 'patk'); if (s.atkAlt != null) s.atkAlt *= f('atk', magic ? 'patk' : 'matk');
  s.pdef *= f('def', 'pdef'); s.mdef *= f('def', 'mdef'); s.speed *= f('speed');
  for (const k of ['dr', 'air', 'hit', 'dodge', 'crit', 'antiCrit', 'sAtk', 'block', 'punch', 'aid']) s[k] = Math.max(0, (s[k] || 0) + d(k));
  return s;
}
export function defaultPost(m, f) {
  const n = ninjaById.get(m.id);
  return n.isMain ? 'main' : m.post || (f?.carry === m.id ? 'carry' : f?.opener === m.id ? 'opener' : n.role);
}
export function tierStats(m, post, tier) {
  const n = ninjaById.get(m.id), T = TIERS[tier], P = POSTS[post], magic = isMagic(n, m), card = n.card && n.card[3] > 1e5 ? n.card : null;
  const mean = CARD_MEAN[n.role], g = (i) => (card && !n.isMain ? card[i] / mean[i] : n.isMain ? 1 : 0.8); // croissance de la carte
  const base = n.base || {};
  let s = { hp: T.hp * P.hp * g(3), atk: T.atk * P.atk * g(magic ? 1 : 0), pdef: T.pdef * P.pdef * g(0), mdef: T.mdef * P.mdef * g(1), speed: T.speed * P.speed * g(2) * (n.isMain ? 1 : (200 + (base.speed || 92)) / 292), // vitesse de naissance comprise
   
    dr: T.dr + P.dr + (n.isMain ? 0 : (base.dr || 65) - 72), air: T.air + P.air + (n.isMain ? 0 : (base.air || 60) - 68), hit: T.hit + P.hit, dodge: Math.max(0, T.dodge + P.dodge),
    crit: 90, antiCrit: 90, sAtk: 90, block: T.block, punch: Math.max(0, T.punch + P.punch), aid: Math.max(0, T.aid + P.aid), fury: n.isMain ? Math.min(T.fury, 90) : Math.max(100, T.fury) };
  s.atkAlt = s.atk * P.alt;
  // bonus propres du ninja écrits sur l'écran (blocage naturel de 60 %…)
  const self = {};
  for (const e of resolveKit(n, m.awakening, m.skill).talents) if (e.to === 'self' && !e.on && !e.late && !e.scale && !e.hpBelow) for (const x of e.mods || []) if (x.stat !== 'hp') self[x.stat] = (self[x.stat] || 0) + x.value;
  const now = panelMods(m.gear, m.acc), has = (m.gear || []).some(Boolean) || (m.acc || []).some(Boolean);
  s = applyGear(s, has ? now : P.gear, P.gear, magic);
  if (has) {
    const r = rawAttributes(m.gear, m.acc), k = (x) => 1 + (r[x] - RAW_REF[x]) / T.attr;
    s.atk *= k(magic ? 'chakra' : 'force'); s.pdef *= k('force'); s.mdef *= k('chakra'); s.speed *= k('agility');
  }
  s = applyGear(s, self, {}, magic);
  return s;
}
export const withTierStats = (f, tier) => ({ ...f, members: f.members.map((m) => ({ ...m, stats: tierStats(m, defaultPost(m, f), tier) })) });
