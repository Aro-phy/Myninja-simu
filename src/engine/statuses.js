// États du jeu. `mods(v)` : effets chiffrés selon la puissance v ; F : drapeaux de comportement.
export const F = {
  HARD: 1, SEAL: 2, NO_NORMAL: 4, CHAOS: 8, NO_BUFF: 16, NO_HEAL: 32, NO_FURY: 64, DEBUFF_IMMUNE: 128, CC_IMMUNE: 256,
  SUPER_DODGE: 512, S_SUPER_DODGE: 1024, SHIELDING: 2048, VOID: 4096, DEATH_SEED: 8192, POISON_WIND: 16384,
  IMM_DEATH_SEED: 32768, IMM_STUN: 65536, HOT: 131072, DOT: 262144,
};
const buff = (name, clean, v, mods, flags = 0) => ({ name, type: 'buff', clean, v, mods, flags });
const debuff = (name, clean, v, mods, flags = 0) => ({ name, type: 'debuff', clean, v, mods, flags });
const cc = (name, clean, flags = F.HARD, v, mods) => ({ name, type: 'cc', clean, v, mods, flags });

export const STATUSES = {
  // bonus dissipables
  superDodge: buff('Super Dodge', true, 0, null, F.SUPER_DODGE),
  furyShield: buff('Fury Shield', true, 30, (v) => ({ finalDmg: v })),
  ccFree: buff('Immunité aux contrôles', true, 0, null, F.CC_IMMUNE),
  deathSeedImmune: buff('Immunité Death Seed', true, 0, null, F.IMM_DEATH_SEED),
  stunImmune: buff('Immunité Stun', true, 0, null, F.IMM_STUN),
  // bonus non dissipables
  sSuperDodge: buff('S-Super Dodge', false, 0, null, F.S_SUPER_DODGE),
  shielding: buff('Shielding', false, 0, null, F.SHIELDING),
  shatterStorm: buff('Shatter Storm', false, 15, (v) => ({ atk: v, def: v })),
  windEscape: buff('Wind Escape', false, 10, (v) => ({ ignoreEnemyAtk: v })),
  bond: buff('Bond', false, 35, (v) => ({ air: v, block: v, capBlock: v, ccRes: v })),
  pyroblast: buff('Pyroblast', false, 30, (v) => ({ dr: v, finalDmg: v })),
  superarmor: buff('Super Armor', false, 0, null, F.DEBUFF_IMMUNE | F.CC_IMMUNE),
  acceleration: buff('Accélération', false, 15, (v) => ({ speed: v })),
  strong: buff('Strong', false, 20, (v) => ({ air: v, finalReduction: v })),
  superDefense: buff('Super Défense', false, 20, (v) => ({ def: v })),
  soulPrison: buff('Emprisonnement des âmes', false, 15, (v) => ({ ccRate: v, ccRes: v }), F.NO_FURY),
  // malus
  painfulWill: debuff('Painful Will', true, 0, null, F.NO_BUFF),
  healReduction: debuff('Soins réduits', true, 50, (v) => ({ healCut: v })),
  upwind: debuff('Upwind', false, 30, (v) => ({ recoveryCut: v, ccRes: -v })),
  weakened: debuff('Weakened', false, 20, (v) => ({ speed: -v, def: -v }), F.NO_BUFF),
  corrosion: debuff('Corrosion', false, 30, (v) => ({ air: -v, decreaseReduction: v })),
  deathSeed: debuff('Death Seed', false, 0, null, F.DEATH_SEED),
  chaoticStorm: debuff('Chaotic Storm', false, 20, (v) => ({ atk: -v, def: -v })),
  dispirited: debuff('Dispirited', false, 25, (v) => ({ dr: -v, finalDmg: -v })),
  untreatment: debuff('Insoignable', false, 0, null, F.NO_HEAL),
  armorBreak: debuff('Armor Break', false, 30, (v) => ({ def: -v })),
  critResReduction: debuff('Contre réduit', false, 20, (v) => ({ antiCrit: -v })),
  void: debuff('Vide', false, 0, null, F.VOID),
  // contrôles non dissipables
  poisonousWind: cc('Poisonous Wind', false, F.HARD | F.POISON_WIND, 30),
  curseFixation: cc('Curse Fixation', false, F.HARD, 20, (v) => ({ block: -v })),
  blind: cc('Blind', false), imprison: cc('Imprison', false), freeze: cc('Freeze', false), windBound: cc('Wind Bound', false),
  charm: cc('Charm', false, F.HARD | F.CHAOS, 0, (v) => (v ? { dr: v, finalDmg: v } : {})),
  seal: cc('Seal', false, F.SEAL),
  // contrôles dissipables
  chaos: cc('Chaos', true, F.HARD | F.CHAOS), stun: cc('Stun', true), shock: cc('Shock', true), acupoint: cc('Acupoint', true),
  paralysis: cc('Paralysis', true), petrify: cc('Petrify', true), expel: cc('Expel', true), disable: cc('Disable', true),
  silence: cc('Silence', true), forbidFury: cc('Forbid Fury', true), fear: cc('Fear', true), collapse: cc('Collapse', true),
  skillForbid: cc('Compétence interdite', true, F.SEAL), normalForbid: cc('Attaque normale interdite', true, F.NO_NORMAL),
};
export const STATUS_IDS = Object.keys(STATUSES);
export const UNCLEANSABLE_DOTS = new Set(['Incinerate', 'Burn']);
