// Fabrique les variantes d'une formation que l'atelier compare en combat.
import { ACC, GEAR, NINJAS, accById, gearById, ninjaById } from '../data/index.js';
import { talentAwakenings } from '../engine/kit.js';
import { STATUSES } from '../engine/statuses.js';
import { NATURE_FR } from './describe.js';
import { LIMITS, isMagic } from './formation.js';
import { rankNatures, withNatures } from './natures.js';
import { applyGear, panelMods, tierStats, withTierStats } from './tiers.js';

const fill = (n, x) => Array(n).fill(x);
const name = (id) => ninjaById.get(id).name;
const setMember = (f, id, change) => ({ ...f, members: f.members.map((m) => (m.id === id ? { ...m, ...change } : m)) });

// Équipement courant par poste, pour les ninjas dont on ne connaît pas le stuff.
export const TYPICAL = {
  main: { gear: fill(6, 'gear-meka'), acc: fill(4, 'acc-moonlit') },
  carry: { gear: fill(6, 'gear-arcane'), acc: fill(4, 'acc-warlord') },
  opener: { gear: fill(6, 'gear-infernity'), acc: fill(4, 'acc-crystalys') },
  vanguard: { gear: fill(6, 'gear-vylon'), acc: fill(4, 'acc-guard') },
  assaulter: { gear: fill(6, 'gear-vylon'), acc: fill(4, 'acc-arcane') },
  supporter: { gear: fill(6, 'gear-vylon'), acc: fill(4, 'acc-guard') },
};

// Les vieilles cartes ont bien moins de stats : on ne les propose pas d'office.
export const isRecent = (n) => !n.isMain && (n.custom || (n.card && Math.max(n.card[0], n.card[1]) >= 34000));

// Force de contrôle d'une spéciale : chance × nombre de cibles.
export function controlPower(n) {
  let total = 0;
  const add = (e, chance) => {
    if (e.oneOf) { for (const group of e.oneOf) for (const x of group) add(x, (e.chance ?? chance) / e.oneOf.length); return; }
    if (!e.status || STATUSES[e.status]?.type !== 'cc') return;
    const targets = e.to === 'enemies' ? 5 : e.to?.pick === 'random' ? [e.to.count].flat()[0] || 1 : 1.6;
    total += ((e.chance ?? chance) / 100) * targets;
  };
  for (const e of n.special?.effects || []) add(e, 100);
  return total;
}

function withGear(f, m, change) {
  const next = { gear: m.gear || fill(6, null), acc: m.acc || fill(4, null), ...change };
  const stats = m.stats?.atk ? applyGear(m.stats, panelMods(next.gear, next.acc), panelMods(m.gear, m.acc), isMagic(ninjaById.get(m.id), m)) : m.stats;
  return setMember(f, m.id, { ...next, stats });
}
const setLabel = (ids, list) => { const c = new Map(); for (const id of ids) if (id) c.set(id, (c.get(id) || 0) + 1); return [...c].map(([id, n]) => `${list.get(id).name} ×${n * (list === accById ? 2 : 1)}`).join(' + '); };

export function gearVariants(f, ids) {
  const out = [];
  for (const m of f.members) {
    if (ids && !ids.includes(m.id)) continue;
    for (const g of GEAR) out.push({ who: m.id, kind: 'gear', set: g.id, label: `${name(m.id)} : ${g.name} ×6`, f: withGear(f, m, { gear: fill(6, g.id) }) });
    for (const a of ACC) out.push({ who: m.id, kind: 'acc', set: a.id, label: `${name(m.id)} : accessoires ${a.name} ×8`, f: withGear(f, m, { acc: fill(4, a.id) }) });
  }
  return out;
}
// Mélanges 4+2 et 2+2+2 des meilleurs sets d'un ninja, et accessoires par paires.
export function gearMixes(f, id, gears, accs) {
  const m = f.members.find((x) => x.id === id), out = [];
  const push = (gear, acc) => { const change = { ...(gear ? { gear } : {}), ...(acc ? { acc } : {}) }; out.push({ who: id, kind: 'mix', label: `${name(id)} : ${gear ? setLabel(gear, gearById) : `accessoires ${setLabel(acc, accById)}`}`, f: withGear(f, m, change) }); };
  for (const a of gears) for (const b of gears) if (a !== b) push([a, a, a, a, b, b]);
  for (let i = 0; i < gears.length; i++) for (let j = i + 1; j < gears.length; j++) for (let k = j + 1; k < gears.length; k++) push([gears[i], gears[i], gears[j], gears[j], gears[k], gears[k]]);
  const current = m.acc || fill(4, null);
  for (const a of accs) for (let slot = 0; slot < 4; slot++) push(null, current.map((x, i) => (i === slot ? a : x)));
  for (const a of accs) for (const b of accs) if (a !== b) push(null, [a, a, b, b]);
  return out;
}
export function natureVariants(f, limit = 60) {
  return rankNatures(f, limit).map((r) => ({ kind: 'nature', label: Object.entries(r.nat).map(([id, n]) => `${name(id)} ${NATURE_FR[n]}`).join(', '), bonus: r.bonus, f: withNatures(f, r.nat) }));
}
export function awakeningVariants(f) {
  const out = [];
  for (const m of f.members) {
    const max = talentAwakenings(ninjaById.get(m.id)).length, now = m.awakening ?? max;
    for (let level = 0; level <= max; level++) if (level !== now) out.push({ who: m.id, kind: 'awakening', label: `${name(m.id)} : éveil ${level} au lieu de ${now}`, f: setMember(f, m.id, { awakening: level }) });
  }
  return out;
}
const TESTS = [
  ['Attaque +10 %', (s) => ({ atk: s.atk * 1.1, ...(s.atkAlt ? { atkAlt: s.atkAlt * 1.1 } : {}) })], ['PV +10 %', (s) => ({ hp: s.hp * 1.1 })],
  ['Défenses +10 %', (s) => ({ pdef: s.pdef * 1.1, mdef: s.mdef * 1.1 })], ['Vitesse +10 %', (s) => ({ speed: s.speed * 1.1 })],
  ['Dégâts +20 %', (s) => ({ dr: (s.dr || 0) + 20 })], ['Absorption +20 %', (s) => ({ air: (s.air || 0) + 20 })],
  ['Précision +30 %', (s) => ({ hit: (s.hit || 0) + 30 })], ['Esquive +30 %', (s) => ({ dodge: (s.dodge || 0) + 30 })],
  ['Bonus de contrôle +20 %', (s) => ({ ccRate: (s.ccRate || 0) + 20 })], ['Résistance au contrôle +20 %', (s) => ({ ccRes: (s.ccRes || 0) + 20 })],
];
export const statVariants = (f) => f.members.filter((m) => m.stats?.atk).flatMap((m) => TESTS.map(([label, change]) => ({ who: m.id, kind: 'stat', label: `${name(m.id)} : ${label}`, f: setMember(f, m.id, { stats: { ...m.stats, ...change(m.stats) } }) })));

// Remplace un ninja en gardant l'investissement du joueur : stats actuelles × rapport des cartes.
export function swap(f, oldId, newId, tier = 'T3') {
  const m = f.members.find((x) => x.id === oldId), n = ninjaById.get(newId), post = ninjaById.get(oldId).role;
  const next = { id: newId, pos: m.pos, gear: m.gear, acc: m.acc, natureLevel: m.natureLevel, nature: m.nature, stats: {} };
  if (m.stats?.atk) { const a = tierStats(m, post, tier), b = tierStats(next, n.role, tier); next.stats = { ...m.stats }; for (const k of ['hp', 'atk', 'pdef', 'mdef', 'speed']) if (m.stats[k]) next.stats[k] = m.stats[k] * (b[k] / a[k]); for (const k of ['dr', 'air']) next.stats[k] = Math.max(0, (m.stats[k] || 0) + b[k] - a[k]); }
  const g = { ...f, members: f.members.map((x) => (x === m ? next : x)) };
  return withNatures(g, rankNatures(g, 1)[0].nat);
}
export function swapVariants(f, tier, allowed) {
  const used = new Set(f.members.map((m) => m.id)), out = [];
  for (const m of f.members) {
    const old = ninjaById.get(m.id); if (old.isMain) continue;
    for (const n of NINJAS) if (n.role === old.role && !used.has(n.id) && (allowed ? allowed.has(n.id) : isRecent(n))) out.push({ who: m.id, kind: 'swap', label: `${n.name} à la place de ${old.name}`, f: swap(f, m.id, n.id, tier) });
  }
  return out;
}

// Compose une formation entière à partir de quatre ninjas : rôles, équipement, stats du palier et natures.
export function compose(ids, tier, label) {
  const list = ids.map((id) => ninjaById.get(id)), support = list.filter((n) => n.role === 'supporter').sort((a, b) => controlPower(b) - controlPower(a));
  const opener = support.length && controlPower(support[0]) >= 1 ? support[0].id : null;
  const power = (n) => (n.special?.hits || []).reduce((a, h) => a + (h.pct || 100) * (h.target?.pick === 'all' || h.target === 'enemies' ? 4 : 1.8), 0) * (n.card ? Math.max(n.card[0], n.card[1]) : 1);
  const carry = [...list].filter((n) => n.id !== opener).sort((a, b) => power(b) - power(a))[0]?.id;
  const seat = { vanguard: 0, assaulter: 1, supporter: 0 };
  const f = { name: label || list.map((n) => n.name).join(' / '), type: '', mainTalents: [], carry, opener, members: ['main', ...ids].map((id) => { const n = ninjaById.get(id); return { id, pos: n.isMain ? 0 : seat[n.role]++, natureLevel: 3, est: true, ...structuredClone(TYPICAL[n.isMain ? 'main' : id === carry ? 'carry' : id === opener ? 'opener' : n.role]) }; }) };
  const g = withTierStats(withNatures(f, rankNatures(f, 1)[0].nat), tier); delete g.carry; delete g.opener; return g;
}
export const valid = (ids) => new Set(ids).size === ids.length && Object.entries(LIMITS).every(([r, max]) => ids.filter((id) => ninjaById.get(id).role === r).length <= max);
