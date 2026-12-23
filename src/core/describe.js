// Met une fiche en français lisible, à partir des mêmes données que le moteur : ce qui est écrit est ce qui est joué.
import { STATUSES } from '../engine/statuses.js';
import { STAT_FR } from '../engine/stats.js';

export const NATURE_FR = { earth: 'Terre', fire: 'Feu', thunder: 'Foudre', water: 'Eau', wind: 'Vent', none: 'non activé' };
export const ROLE_FR = { vanguard: 'Avant-garde', assaulter: 'Attaquant', supporter: 'Support' };
const ROLES = { vanguard: ['avant-garde', 'avant-gardes'], assaulter: ['attaquant', 'attaquants'], supporter: ['support', 'supports'] };
const IMMUNE = { furyReduction: 'perte de fury', superDodge: 'Super Dodge adverse', sSuperDodge: 'S-Super Dodge adverse', stickyAcid: 'Sticky acid' };
const PICK = { 'lowest-hp': 'qui a le moins de PV', 'highest-hp': 'qui a le plus de PV', 'lowest-hp-pct': 'le plus blessé', 'highest-atk': 'le plus fort en attaque', 'highest-speed': 'le plus rapide',
  'lowest-speed': 'le plus lent', 'highest-air': 'qui a le plus d’Absorption', 'lowest-air': 'qui a le moins d’Absorption', 'highest-ccres': 'le plus résistant au contrôle', 'lowest-ccres': 'le moins résistant au contrôle',
  'lowest-ccrate': 'qui a le moins de chance de contrôle', 'highest-dr': 'qui a le plus de Dégâts' };
const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const et = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} et ${a[a.length - 1]}`);
const n = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
export const signed = (v) => `${v > 0 ? '+' : '−'}${n(Math.abs(v))}`;

// Cible sous la forme « à tous les alliés » sans préposition.
export function who(t) {
  if (t === undefined || t === 'target') return 'cibles touchées';
  if (t === 'self') return 'soi-même';
  if (t === 'attacker') return 'attaquant';
  if (t === 'allies') return 'tous les alliés';
  if (t === 'enemies') return 'tous les ennemis';
  if (t === 'front-row') return 'première ligne ennemie';
  const ally = t.side === 'ally', one = ally ? 'allié' : 'ennemi', many = `${one}s`;
  if (t.main) return ally ? 'personnage principal' : 'personnage principal ennemi';
  const c = t.count ?? 1, roles = list(t.role), pl = Array.isArray(c) || c > 1 || (t.pick || 'all') === 'all';
  let s;
  if (t.pick === 'random') s = `${Array.isArray(c) ? `${c[0]} à ${c[1]}` : c} ${pl ? many : one}${roles.length ? ` (${et(roles.map((r) => ROLES[r][1]))})` : ''} au hasard`;
  else if (t.pick === 'front-row') s = `première ligne ${ally ? 'alliée' : 'ennemie'}`;
  else if (t.pick === 'back-row') s = `dernière ligne ${ally ? 'alliée' : 'ennemie'}`;
  else if (PICK[t.pick]) s = `${pl && c > 1 ? `les ${c} ${many}` : `l’${one}`} ${PICK[t.pick]}`;
  else if (roles.length === 1 && roles[0] === 'vanguard') s = `avant-garde ${ally ? 'alliée' : 'ennemie'}`;
  else s = roles.length ? et(roles.map((r) => `${ROLES[r][r === 'vanguard' ? 0 : 1]}`)) + (ally ? ' alliés' : ' ennemis') : many;
  if (t.nature) s += ` de nature ${et(list(t.nature).map((x) => NATURE_FR[x]))}`;
  if (t.gender) s += t.gender === 'male' ? ' masculins' : ' féminins';
  if (t.tag) s += ` ${t.tag === 'jinchuriki' ? 'jinchūriki' : t.tag}`;
  if (t.name) s += ` nommés ${et(list(t.name).map((x) => x[0].toUpperCase() + x.slice(1)))}`;
  if (t.excludeSelf) s += ' sauf soi';
  return s;
}
export const modText = (m) => `${STAT_FR[m.stat] || m.stat} ${signed(m.value)} %${m.exceed ? ' (dépasse le plafond)' : ''}`;
const turns = (d) => (d === Infinity ? 'jusqu’à la fin' : `${d} tour${d > 1 ? 's' : ''}`);
const chance = (c) => (c != null && c < 100 ? `${n(c)} % de chance : ` : '');
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// Un effet → { who, what } pour un affichage en deux colonnes.
export function effect(e) {
  if (e.oneOf) {
    const g = e.oneOf.map((x) => x.map((y) => { const d = effect(y); return `${d.what} (${d.who})`; }).join(' + '));
    return { who: e.oneOf.length > 1 ? 'un seul au hasard' : who(e.oneOf[0][0].to), what: chance(e.chance) + (e.oneOf.length > 1 ? g.join(' ou ') : e.oneOf[0].map((y) => effect(y).what).join(' + ')) };
  }
  let w;
  const d = e.duration ?? 2;
  if (e.revive) return { who: 'soi-même', what: `revient avec ${e.revive} % des PV` };
  if (e.strike) w = `nouvelle attaque à ${n(e.strike)} %`;
  else if (e.hot) w = `soin de ${n(e.hot)} % par tour, ${turns(d)}`;
  else if (e.heal) w = `soin de ${n(e.heal)} %`;
  else if (e.penetration) w = `pénétration de ${n(e.penetration)} %${e.attackType ? (e.attackType === 'magic' ? ' (stratégique)' : ' (physique)') : ''}`;
  else if (e.dot) w = `${e.dot.name || 'dégâts sur la durée'} à ${n(e.dot.pct)} %, ${turns(e.dot.duration ?? 2)}`;
  else if (e.fury) w = `${signed(e.fury)} fury`;
  else if (e.cleanse) w = e.cleanse === 'buff' ? 'dissipe les bonus' : e.cleanse === 'all' ? 'dissipe tous les états' : 'dissipe les malus';
  else if (e.hpLossPct) w = `perd ${n(e.hpLossPct)} % de ses PV actuels`;
  else if (e.reflect) w = `renvoie ${n(e.reflect)} % des PV perdus`;
  else if (e.status) { const s = STATUSES[e.status], v = e.value ?? s.v; w = `${s.name}${v && s.mods ? ` ${n(v)} %` : ''}, ${turns(d)}`; } else if (e.mods) w = `${e.mods.map(modText).join(', ')}, ${turns(d)}`;
  else w = 'effet inconnu';
  return { who: who(e.to), what: chance(e.chance) + w };
}
const WHEN = { attacked: 'Quand il est attaqué', death: 'À sa mort', skill: 'Après sa spéciale', acted: 'Après chaque attaque' };
export function talent(e) {
  if (e.on) {
    const c = e.cond === 'hpHigher' ? ' (PV au-dessus de l’attaquant)' : e.cond === 'hpLower' ? ' (PV en dessous de l’attaquant)' : '';
    return { when: WHEN[e.on] + c + (e.requires ? ` sous ${e.requires}` : ''), who: '', what: chance(e.chance) + e.effects.map((x) => { const d = effect(x); return `${d.what} (${d.who})`; }).join(' ; ') };
  }
  const p = [];
  if (e.mods) p.push(e.mods.map(modText).join(', '));
  if (e.immune) p.push(`immunité : ${e.immune.map((i) => STATUSES[i]?.name || IMMUNE[i] || i).join(', ')}`);
  if (e.status) p.push(`${STATUSES[e.status].name} permanent`);
  return { when: e.scale ? `Par tranche de ${e.scale} % de PV perdus` : e.hpBelow ? `Sous ${e.hpBelow} % de PV` : '', who: who(e.to || 'self'), what: p.join(' ; ') };
}
export function skill(s) {
  if (!s) return [];
  const out = [], hit = (h) => ({ who: who(h.target || 'front-row'), what: `attaque à ${h.pctByRole ? Object.entries(h.pctByRole).map(([r, v]) => `${n(v)} % (${ROLES[r][1]})`).join(', ') : h.pctByNature ? Object.entries(h.pctByNature).map(([r, v]) => `${n(v)} % (${NATURE_FR[r]})`).join(', ') : `${n(h.pct ?? 100)} %`}${h.attackType ? (h.attackType === 'magic' ? ' stratégique' : ' physique') : ''}` });
  for (const e of s.pre || []) { const d = effect(e); out.push({ who: d.who, what: `avant de frapper, ${d.what}` }); }
  if (s.hitChoices) { const W = s.hitChoices.reduce((a, c) => a + (c.chance ?? 1), 0); for (const c of s.hitChoices) for (const h of c.hits) { const d = hit(h); out.push({ who: d.who, what: `${n(100 * (c.chance ?? 1) / W)} % de chance : ${d.what}` }); } } else for (const h of s.hits || [{ pct: 100 }]) out.push(hit(h));
  for (const e of s.effects || []) out.push(effect(e));
  if (s.fury) out.push({ who: s.fury.self && s.fury.allies ? 'soi / alliés' : s.fury.self ? 'soi-même' : 'alliés', what: `rend ${[s.fury.self, s.fury.allies].filter(Boolean).join(' / ')} fury` });
  return out;
}
export const line = (d) => cap(`${d.when ? `${d.when} : ` : ''}${d.who ? `${d.who} : ` : ''}${d.what}`);

// Étiquettes d'une fiche (contrôle, soin, pénétration…) : filtres de recherche et résumé d'un coup d'œil.
export function tags(nj) {
  const t = new Set();
  const w = (e) => {
    if (e.oneOf) return e.oneOf.flat().forEach(w);
    if (e.on) return e.effects.forEach(w);
    const foe = e.to === 'enemies' || e.to === 'target' || e.to === 'attacker' || e.to === undefined || e.to?.side === 'enemy';
    if (e.status) { const s = STATUSES[e.status]; if (s.type === 'cc' && foe) t.add('contrôle'); if (['superDodge', 'sSuperDodge', 'shielding', 'void'].includes(e.status)) t.add('esquive totale'); if (['superarmor', 'ccFree'].includes(e.status)) t.add('anti-contrôle'); if (e.status === 'untreatment' || e.status === 'healReduction' || e.status === 'upwind') t.add('anti-soin'); }
    if (e.heal || e.hot) t.add('soin'); if (e.penetration) t.add('pénétration'); if (e.dot) t.add('dégâts sur la durée'); if (e.revive) t.add('résurrection'); if (e.cleanse === 'buff') t.add('dissipe les bonus'); if (e.cleanse === 'debuff') t.add('purifie');
    if (e.fury < 0) t.add('vole la fury'); if (e.reflect) t.add('renvoi');
  };
  for (const e of nj.talents || []) w(e);
  for (const a of nj.awakenings || []) { (a.talents || []).forEach(w); (a.specialEffects || []).forEach(w); (a.special?.effects || []).forEach(w); }
  (nj.special?.effects || []).forEach(w); (nj.normal?.effects || []).forEach(w);
  return [...t];
}
