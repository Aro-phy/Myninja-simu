// Fiche d'un ninja selon ses éveils : talents, spéciale et attaque normale effectifs.
// Deux familles d'éveil : ceux du talent (successifs, niveau au choix) et celui de la compétence (oui / non).
export const isSkillAwakening = (a) => !!a && (a.skill || /^Éveil de (la )?compétence/i.test(a.name || ''));
export const talentAwakenings = (n) => (n.awakenings || []).filter((a) => !isSkillAwakening(a));
export const skillAwakenings = (n) => (n.awakenings || []).filter(isSkillAwakening);

export function resolveKit(n, level, skill = true) {
  const tal = talentAwakenings(n);
  const lvl = Math.max(0, Math.min(level ?? tal.length, tal.length));
  let awake = [], special = n.special, base = n.base || {}, hits = null;
  const fx = [], extraHits = [];
  for (const a of [...tal.slice(0, lvl), ...(skill === false ? [] : skillAwakenings(n))]) {
    if (a.base) base = a.base;
    if (a.replacePrevious) awake = [];
    awake.push(...(a.talents || []));
    fx.push(...(a.specialEffects || []));
    extraHits.push(...(a.specialHits || []));
    if (a.replaceHits) hits = a.replaceHits;
    if (a.special) special = a.special;
  }
  if (special && (fx.length || extraHits.length || hits)) {
    special = { ...special, effects: [...(special.effects || []), ...fx], hits: [...(hits || special.hits || []), ...extraHits] };
  }
  return { talents: [...(n.talents || []), ...awake], special, normal: n.normal || {}, base, level: lvl };
}
