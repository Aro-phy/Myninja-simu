// Fichier d'échange d'une formation : JSON lisible en français. Relit aussi les fichiers et sauvegardes de l'ancien simulateur.
import { NINJAS, GEAR, ACC, ninjaById, gearById, accById } from '../data/index.js';
import { FIELDS, EXTRA_FIELDS } from '../engine/stats.js';
import { talentAwakenings, skillAwakenings } from '../engine/kit.js';
import { GEAR_SLOTS, ACC_PAIRS, PAIR_FR } from './formation.js';
import { NATURE_FR } from './describe.js';

const FORMAT = 'myninja-formation';
const ALL = [...FIELDS, ...EXTRA_FIELDS];
const norm = (x) => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f’']/g, '').toLowerCase().replace(/%/g, '').replace(/\s+/g, ' ').trim();
const num = (v) => { const x = typeof v === 'number' ? v : parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(x) ? x : 0; };

export function toFile(f) {
  return { format: FORMAT, version: 2, formation: f.name, ...(f.type ? { type: f.type } : {}),
    ninjas: f.members.map((m) => {
      const n = ninjaById.get(m.id), k = talentAwakenings(n).length;
      return { ninja: n.name, id: n.id, position: m.pos ?? 0, ...(n.isMain ? { typeAttaque: m.attackType === 'magic' ? 'magique' : 'physique', talentsPrincipal: f.mainTalents || [] } : { nature: NATURE_FR[m.nature || 'none'], niveauNature: m.natureLevel || 1 }),
        ...(k ? { eveil: m.awakening ?? k } : {}), ...(skillAwakenings(n).length ? { eveilCompetence: m.skill !== false } : {}),
        stats: Object.fromEntries(ALL.filter((x) => m.stats?.[x.k] != null).map((x) => [x.label, m.stats[x.k]])),
        equipement: Object.fromEntries(GEAR_SLOTS.map((l, i) => [l, gearById.get(m.gear?.[i])?.name || null])),
        accessoires: Object.fromEntries(ACC_PAIRS.map((p, i) => [PAIR_FR[p], accById.get(m.acc?.[i])?.name || null])),
        ...(n.custom ? { fiche: n } : {}) };
    }) };
}
const OLD_NAMES = [[/\bmeka\b/, 'mekansm'], [/\bindora\b/, 'indra'], [/\[ameliore\]/, '+']];
function setId(list, name, warn) {
  if (!name || norm(name) === 'vide') return null;
  let k = norm(name).replace(/^accessoires /, ''); for (const [a, b] of OLD_NAMES) k = k.replace(a, b);
  const s = list.find((x) => x.id === name || norm(x.name) === k); if (!s) warn.push(`Équipement « ${name} » inconnu, case vide.`);
  return s?.id || null;
}
const statsOf = (o) => { const s = {}; for (const [k, v] of Object.entries(o || {})) { const f = ALL.find((x) => x.k === k || norm(x.label) === norm(k)) || (k === 'extraTurn' ? { k: 'punch' } : norm(k) === 'bouclier bloodline' ? { k: 'bloodline' } : norm(k) === 'taux de soin recu' ? { k: 'recovery' } : null); if (f && v !== '' && v != null) s[f.k] = num(v); } return s; };
function seat(members) { const n = { vanguard: 0, assaulter: 1, supporter: 0 }, seen = {}; for (const m of members) { const x = ninjaById.get(m.id); const p = m.pos; if (p == null || seen[x.role + p]) { let i = x.isMain ? 0 : n[x.role]; while (seen[x.role + i]) i++; m.pos = i; } seen[x.role + m.pos] = 1; } return members; }

function one(f, addNinja) {
  const warn = [], members = []; let mainTalents = [];
  if (f.format === FORMAT) {
    for (const x of f.ninjas || []) {
      if (x.fiche && !ninjaById.get(x.id) && addNinja) addNinja({ ...x.fiche, custom: true });
      const n = ninjaById.get(x.id) || NINJAS.find((y) => norm(y.name) === norm(x.ninja)); if (!n) { warn.push(`Ninja « ${x.ninja ?? x.id} » inconnu, ignoré.`); continue; }
      const acc = f.version >= 2 ? ACC_PAIRS.map((p) => setId(ACC, x.accessoires?.[PAIR_FR[p]], warn)) : ACC_PAIRS.map((p) => { const a = setId(ACC, x.accessoires?.[`${PAIR_FR[p]} 1`], warn), b = setId(ACC, x.accessoires?.[`${PAIR_FR[p]} 2`], warn); return a === b ? a : null; });
      const m = { id: n.id, pos: x.position ?? (x.case ? +x.case[1] : undefined), stats: statsOf(x.stats), gear: GEAR_SLOTS.map((l) => setId(GEAR, x.equipement?.[l], warn)), acc };
      if (n.isMain) { m.attackType = norm(x.typeAttaque).startsWith('mag') ? 'magic' : 'physical'; mainTalents = (x.talentsPrincipal || []).map((t) => ({ side: t.side || (norm(t.cible).startsWith('enn') ? 'enemy' : 'ally'), stat: t.stat, value: num(t.value ?? t.valeur) })); } else { m.nature = Object.keys(NATURE_FR).find((k) => norm(NATURE_FR[k]) === norm(x.nature)) || 'none'; m.natureLevel = Math.max(1, Math.round(num(x.niveauNature) || 1)); }
      if (x.eveil != null) m.awakening = Math.round(num(x.eveil)); if (x.eveilCompetence === false) m.skill = false;
      members.push(m);
    }
  } else if (f.slots) { // sauvegarde de l'ancien simulateur
    for (const [k, o] of Object.entries(f.slots)) {
      if (!o) continue; const n = ninjaById.get(o.ninjaId); if (!n) { warn.push(`Ninja « ${o.ninjaId} » inconnu, ignoré.`); continue; }
      const e = o.equip || { gear: [], acc: [] };
      if (n.isMain) mainTalents = o.mainTalents || [];
      members.push({ id: n.id, pos: +k[1], stats: statsOf(o.stats), nature: o.nature || 'none', natureLevel: o.natureLevel || 1, awakening: o.awakening, ...(o.skillAwakening === false ? { skill: false } : {}), attackType: o.attackType,
        gear: GEAR_SLOTS.map((_, i) => (gearById.has(e.gear?.[i]) ? e.gear[i] : null)), acc: [0, 1, 2, 3].map((i) => (e.acc?.[2 * i] && e.acc[2 * i] === e.acc[2 * i + 1] && accById.has(e.acc[2 * i]) ? e.acc[2 * i] : null)) });
    }
  } else if (Array.isArray(f.members)) { for (const m of f.members) if (ninjaById.has(m.id)) members.push(structuredClone(m)); mainTalents = f.mainTalents || []; } else return null;
  return { formation: { name: String(f.formation || f.name || 'Formation importée'), type: f.type || '', members: seat(members), mainTalents }, warnings: warn };
}
export function fromText(text, addNinja) {
  const d = JSON.parse(text), list = (Array.isArray(d) ? d : d.saved ? [...d.saved, ...(Array.isArray(d.teams) ? d.teams : Object.values(d.teams || {}))] : [d]).map((x) => one(x, addNinja)).filter((x) => x && x.formation.members.length);
  if (!list.length) throw new Error('Aucune formation trouvée dans ce texte.');
  return list;
}
