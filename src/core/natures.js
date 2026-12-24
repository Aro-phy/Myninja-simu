// Choix des natures de chakra : ce que chaque nature active vraiment dans la formation.
import { ninjaById } from '../data/index.js';
import { gearEntries } from './formation.js';
import { resolveKit } from '../engine/kit.js';
import { STATUSES } from '../engine/statuses.js';
import { NATURE_LIST, NATURE_BOOSTS } from '../engine/engine.js';

// Poids d'un point de stat, d'après l'effet mesuré sur l'issue des combats.
export const WEIGHT = { hp: 0.6, atk: 1, patk: 1, matk: 1, dr: 0.5, air: 0.5, finalDmg: 0.8, finalReduction: 0.8, def: 0.12, pdef: 0.06, mdef: 0.06, speed: 0.9,
  ccRate: 0.7, ccRes: 0.7, crit: 0.4, antiCrit: 0.2, sAtk: 0.2, block: 0.3, punch: 0.5, aid: 0.5, ignoreDef: 0.3, immuneIgnoreDef: 0.15, dodge: 0.3, hit: 0.1 };
const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

// Lignes de talent, d'équipement et de compétence qui dépendent de la nature d'un allié ou d'elle-même.
function natureLines(f) {
  const out = [];
  for (const m of f.members) {
    const n = ninjaById.get(m.id), kit = resolveKit(n, m.awakening, m.skill);
    const add = (e, k) => {
      if (e.oneOf) { for (const g of e.oneOf) for (const x of g) add(x, k * (e.chance ?? 100) / 100 / e.oneOf.length); return; }
      if (e.on) { for (const x of e.effects || []) add(x, k * 0.8 * (e.chance ?? 100) / 100); return; }
      const t = e.to; if (!t?.nature || t.side === 'enemy') return;
      let v = 0;
      for (const mo of e.mods || []) v += (WEIGHT[mo.stat] ?? 0.2) * mo.value;
      if (e.status) v += STATUSES[e.status]?.type === 'buff' ? 18 : 0;
      if (e.immune) v += 6 * e.immune.length;
      if (e.fury) v += 0.5 * e.fury; if (e.heal) v += 0.15 * e.heal;
      out.push({ from: m, role: list(t.role), natures: list(t.nature), notSelf: t.excludeSelf, v: v * k * (e.scale ? 3 : 1), e });
    };
    for (const e of [...kit.talents, ...gearEntries(m.gear, m.acc)]) add(e, 1);
    for (const e of kit.special?.effects || []) add(e, 0.5);
    for (const e of kit.normal?.effects || []) add(e, 0.25);
  }
  return out;
}
// Toutes les combinaisons de natures classées. `keep` : bonus attendu contre les natures adverses connues.
export function rankNatures(f, limit = 8) {
  const L = natureLines(f), ms = f.members.filter((m) => !ninjaById.get(m.id).isMain), out = [];
  const gain = ms.map((m) => Object.fromEntries(NATURE_LIST.map((x) => [x, L.reduce((a, l) => a + (l.natures.includes(x) && !(l.notSelf && l.from === m) && (!l.role.length || l.role.includes(ninjaById.get(m.id).role)) ? l.v : 0), 0)])));
  const total = 5 ** ms.length;
  for (let c = 0; c < total; c++) {
    let r = c, v = 0, bonus = 0; const nat = [];
    for (let i = 0; i < ms.length; i++) { nat.push(NATURE_LIST[r % 5]); r = Math.floor(r / 5); v += gain[i][nat[i]]; }
    for (let i = 0; i < nat.length; i++) if (nat.some((x, j) => j !== i && NATURE_BOOSTS[x] === nat[i])) { v += 11 * WEIGHT.hp + 1; bonus++; }
    out.push({ v, bonus, nat: Object.fromEntries(ms.map((m, i) => [m.id, nat[i]])) });
  }
  return out.sort((a, b) => b.v - a.v).slice(0, limit);
}
export const withNatures = (f, nat) => ({ ...f, members: f.members.map((m) => ({ ...m, nature: nat[m.id] || 'none' })) });
// Ninjas qui ne profitent d'aucun bonus lié à leur nature (ni renforcement par un allié, ni talent, compétence ou équipement).
export function withoutNatureBonus(f) {
  const lines = natureLines(f), ms = f.members.filter((m) => !ninjaById.get(m.id).isMain);
  return ms.filter((m) => !ms.some((o) => o !== m && NATURE_BOOSTS[o.nature] === m.nature)
    && !lines.some((l) => l.v > 0 && l.natures.includes(m.nature) && !(l.notSelf && l.from.id === m.id) && (!l.role.length || l.role.includes(ninjaById.get(m.id).role)))).map((m) => m.id);
}
