// Identifiants numériques des stats du moteur. L'ordre n'a pas de sens, seule l'unicité compte.
export const STATS = ['hp', 'atk', 'patk', 'matk', 'def', 'pdef', 'mdef', 'speed', 'dr', 'air', 'hit', 'dodge', 'crit', 'antiCrit',
  'sAtk', 'block', 'punch', 'aid', 'fury', 'finalDmg', 'finalReduction', 'decreaseReduction', 'dmgTaken', 'critDmg', 'critDmgTaken',
  'ccRate', 'ccRes', 'ignoreDef', 'immuneIgnoreDef', 'ignoreEnemyAtk', 'ignoreAtkReduction', 'weakenAtk', 'weakenDef',
  'immuneWeakenDef', 'sCrit', 'sCritRes', 'sBlock', 'sBlockRes', 'reflectRes', 'penBonus', 'penMalus', 'pdefShield', 'mdefShield',
  'shieldPierce', 'recovery', 'recoveryCut', 'healCut', 'dotBonus', 'dotBonus:Burst', 'bloodline',
  'capCrit', 'capAntiCrit', 'capSAtk', 'capBlock'];
export const S = Object.fromEntries(STATS.map((k, i) => [k, i]));
export const NS = STATS.length;

// Stats affichées sur l'écran du ninja : un bonus « self » permanent sur l'une d'elles y est déjà compté.
export const PANEL = new Set(['hp', 'atk', 'patk', 'matk', 'def', 'pdef', 'mdef', 'dr', 'air', 'hit', 'dodge', 'crit', 'antiCrit',
  'sAtk', 'block', 'punch', 'aid', 'speed']);

// Taux plafonnés (90 %) et la stat qui relève leur plafond (« can exceed cap »).
export const CAP_OF = { crit: 'capCrit', antiCrit: 'capAntiCrit', sAtk: 'capSAtk', block: 'capBlock' };

// Champs saisis pour chaque ninja : clé, libellé du jeu, forme courte, en %, valeur par défaut.
export const FIELDS = [
  { k: 'hp', label: 'Vie', big: true }, { k: 'atk', label: 'Attaque', big: true },
  { k: 'pdef', label: 'Def Physique', big: true }, { k: 'mdef', label: 'Def Magique', big: true },
  { k: 'speed', label: 'Vitesse', big: true }, { k: 'fury', label: 'Furie initiale', def: 100 },
  { k: 'dr', label: 'Dégâts', pct: true }, { k: 'air', label: 'Absorption', pct: true },
  { k: 'hit', label: 'Précision', pct: true }, { k: 'dodge', label: 'Esquive', pct: true },
  { k: 'crit', label: 'Critique', pct: true }, { k: 'antiCrit', label: 'Contre', pct: true },
  { k: 'sAtk', label: 'Attaque S', pct: true }, { k: 'block', label: 'Bloquage', pct: true },
  { k: 'punch', label: 'Tour Bonus', pct: true }, { k: 'aid', label: 'Aide', pct: true },
];
export const EXTRA_FIELDS = [
  { k: 'atkAlt', label: 'Attaque de l’autre type', big: true, opt: true },
  { k: 'bloodline', label: 'Bouclier Bloodline', pct: true, opt: true }, { k: 'recovery', label: 'Soin reçu', pct: true, opt: true },
];

export const STAT_FR = {
  hp: 'PV', atk: 'attaque', patk: 'attaque physique', matk: 'attaque stratégique', def: 'défenses', pdef: 'défense physique',
  mdef: 'défense stratégique', speed: 'vitesse', dr: 'Dégâts', air: 'Absorption', hit: 'précision', dodge: 'esquive', crit: 'critique',
  antiCrit: 'contre', sAtk: 'attaque S', block: 'blocage', punch: 'Tour Bonus', aid: 'aide', fury: 'fury', finalDmg: 'dégâts finaux',
  finalReduction: 'réduction des dégâts finaux', decreaseReduction: 'baisse de réduction finale', dmgTaken: 'dégâts totaux subis',
  critDmg: 'dégâts critiques', critDmgTaken: 'dégâts critiques subis', ccRate: 'chance de contrôle', ccRes: 'résistance au contrôle',
  ignoreDef: 'ignore défense', immuneIgnoreDef: 'résistance à l’ignore défense', ignoreEnemyAtk: 'ignore l’attaque ennemie',
  ignoreAtkReduction: 'ignore les baisses d’attaque', weakenAtk: 'affaiblit l’attaque ennemie', weakenDef: 'affaiblit la défense ennemie',
  immuneWeakenDef: 'immunité à la défense affaiblie', sCrit: 'S-critique', sCritRes: 'résistance S-critique', sBlock: 'S-blocage',
  sBlockRes: 'résistance S-blocage', reflectRes: 'résistance au renvoi', penBonus: 'pénétration', penMalus: 'pénétration subie en moins',
  pdefShield: 'bouclier de défense physique', mdefShield: 'bouclier de défense stratégique', shieldPierce: 'perce-bouclier',
  capSAtk: 'plafond d’attaque S', recovery: 'soins reçus', recoveryCut: 'soins reçus en moins', healCut: 'soins réduits', dotBonus: 'dégâts sur la durée',
  'dotBonus:Burst': 'dégâts de Burst', bloodline: 'bouclier Bloodline',
};
