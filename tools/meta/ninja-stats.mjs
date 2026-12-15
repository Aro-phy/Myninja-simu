// La Puissance (qui donne les PV en jeu) n'est pas convertie : sans elle, les PV de test sont environ 4,7 fois trop
// faibles face à l'attaque (médiane PV / attaque en combat : 14,6 sur Lava X1, Skalypan et Hashirama avec leurs vraies
// stats, contre 3,1 avec les stats de test). Les PV de test sont donc multipliés par HP_SCALE.
export const HP_SCALE = Number(process.env.HP_SCALE || 4.7);

// Stats de test d'un ninja, à partir de stats brutes (Force, Chakra, Agilité) selon son poste, son ancienneté et son type,
// plus les stats brutes de son équipement. Conversion : Force → attaque physique ×2 et défense physique ×1,
// Chakra → attaque magique ×2 et défense magique ×1, Agilité → vitesse ×2, Endurance → PV ×5.
import { NINJAS } from '../../data.js';
import { resolveKit } from '../../engine.js';
import { equipRaw } from '../../equip-raw.js';

const byId = Object.fromEntries(NINJAS.map((n) => [n.id, n]));

// Ordre de sortie (du plus ancien au plus récent), donné par le joueur.
export const RELEASES = ['premier-hokage', 'boruto', 'neji-ying-yang', 'uzumaki-menma', 'cyber-naruto', 'pain-d-ete', 'kushina-d-ete',
  '9-tails-minato', 'han', 'kamado-nezuko', 'orochimaru-boruto', 'hashirama-madara', 'uchiha-hikari', 'otsutsuki-jigen', 'otsutsuki-isshiki',
  'warrior-sakura', 'indra-ashura', 'human-path-pain', 'hinata-the-last', 'reanimated-deidara', 'susanoo-itachi-sasuke', 'kashin-koji',
  'kusanagi-kyo', 'mitarashi-anko', 'uchiha-sarada', 'hayate-yugao', '7-tails-fuu', 'legende-madara', 'awaken-mitsuki', 'hiruko-sasori',
  'danzo-root-hokage', 'sai-knight', 'karin-guyver', 'eveil-de-kawaki', 'natsu-dragneel', 'xmas-temari', 'shikamaru-nara',
  'gai-porte-de-la-mort', 'madara-moon-eyes', 'kakashi-kamui', 'naruto-six-tails-mode', 'hinata-soccer', 'sakura-tsunade',
  'orochimaru-akatsuki', 'sasuke-taka', 'hidan-kakuzu', 'sesshomaru', 'xmas-rin'];

const BASE_RAW = {
  supporter: { force: 22000, chakra: 44000, agility: 44500, hp: 430000 }, // PV échangés avec l'attaquant (règle du joueur, 2026-12-15)
  assaulter: { force: 46000, chakra: 22500, agility: 43500, hp: 440000 },
  vanguard: { force: 46000, chakra: 22500, agility: 43500, hp: 460000 },
};

// Ancienneté : paliers de 6 ninjas du même poste, fixés une fois pour toutes dans l'ordre de sortie (un ninja ne change
// jamais de palier). Palier 0 = le groupe de référence, dont le plus récent est ANCHOR ; chaque palier plus ancien :
// −500 Force/Chakra/Agilité et −5 000 PV. Les ninjas sortis après ANCHOR forment de nouveaux paliers de 6 : +500 (et
// +5 000 PV) pour les 6 premiers, +1 000 pour les 6 suivants, etc. (palier négatif).
// Les ninjas absents de la liste sont plus anciens que tous ceux de la liste : un palier de plus que le plus ancien.
const ANCHOR = { supporter: 'orochimaru-akatsuki', assaulter: 'sasuke-taka', vanguard: 'hidan-kakuzu' };
export function ageStep(id) {
  const role = byId[id].role;
  const listed = RELEASES.filter((x) => byId[x]?.role === role); // du plus ancien au plus récent
  const a = listed.indexOf(ANCHOR[role]);
  const i = listed.indexOf(id);
  if (i < 0) return Math.floor(a / 6) + 1;
  return i <= a ? Math.floor((a - i) / 6) : -(Math.floor((i - a - 1) / 6) + 1);
}

// Type d'après les bonus de groupe des talents (alliés ou ennemis, sans les effets déclenchés), plus les bonus de
// contrôle personnels du ninja (son propre taux ou sa propre résistance au contrôle) :
// DPS = (taux de contrôle des alliés + ou résistance au contrôle ennemie −) + (attaque ou ignore défense des alliés +)
//       + (Dégâts ou dégâts finaux des alliés +, ou Absorption ennemie −) ;
// tank = (taux de contrôle ennemi − ou résistance au contrôle des alliés +) + (défenses des alliés + ou attaque ennemie −)
//       + (Absorption des alliés + ou Dégâts ennemis −).
// Un ninja qui a les trois groupes de l'un seulement est DPS ou tank ; les trois groupes des deux : « DPS et tank »
// (il reçoit les deux bonus) ; sinon hybride.
export function ninjaType(id) {
  const n = byId[id];
  const f = { cc: false, atk: false, dmg: false, tcc: false, tdef: false, tair: false };
  for (const p of resolveKit(n).talents) {
    if (p.on || !p.mods) continue;
    // bonus de contrôle personnels (taux de contrôle, résistance au contrôle) : comptent aussi pour le critère contrôle
    if (!p.to || p.to === 'self') {
      for (const { stat, value } of p.mods) {
        if (stat === 'ccRate' && value > 0) f.cc = true;
        if (stat === 'ccRes' && value > 0) f.tcc = true;
      }
      continue;
    }
    const side = typeof p.to === 'object' ? p.to.side : null;
    for (const { stat, value } of p.mods) {
      if (side === 'ally' && value > 0) {
        if (stat === 'ccRate') f.cc = true;
        if (stat === 'ccRes') f.tcc = true;
        if (stat === 'atk' || stat === 'ignoreDef') f.atk = true;
        if (stat === 'dr' || stat === 'finalDmg') f.dmg = true;
        if (stat === 'def') f.tdef = true;
        if (stat === 'air') f.tair = true;
      }
      if (side === 'enemy' && value < 0) {
        if (stat === 'air') f.dmg = true;
        if (stat === 'ccRate') f.tcc = true;
        if (stat === 'ccRes') f.cc = true;
        if (stat === 'atk') f.tdef = true;
        if (stat === 'dr') f.tair = true;
      }
    }
  }
  const dps = f.cc && f.atk && f.dmg, tank = f.tcc && f.tdef && f.tair;
  return dps && tank ? 'DPS et tank' : dps ? 'DPS' : tank ? 'tank' : 'hybride';
}

// Stats de test d'un ninja (id, ou 'main' pour le personnage principal) avec son équipement.
export function testStats(id, eq, mainType = 'physical', common = {}) {
  const role = id === 'main' ? 'assaulter' : byId[id].role;
  const r = { ...BASE_RAW[role] };
  // main : stats de base = celles d'un ninja / 3 (règle du joueur)
  if (id === 'main') for (const k of ['force', 'chakra', 'agility', 'hp']) r[k] = Math.round(r[k] / 3);
  if (id !== 'main') {
    const step = ageStep(id);
    for (const k of ['force', 'chakra', 'agility']) r[k] -= 500 * step;
    r.hp -= 5000 * step;
    const type = ninjaType(id);
    if (type.includes('DPS')) r.agility += 1000;
    if (type.includes('tank')) r.hp += 10000;
  }
  const e = equipRaw(eq);
  const force = r.force + e.force, chakra = r.chakra + e.chakra, agility = r.agility + e.agility;
  const magic = role === 'supporter' || (id === 'main' && mainType === 'magic');
  return {
    ...common,
    hp: HP_SCALE * (r.hp + 5 * e.endurance),
    atk: (magic ? 2 * chakra : 2 * force) + (magic ? e.matkPiece || 0 : e.patkPiece || 0),
    pdef: force + e.pdef, mdef: chakra + e.mdef,
    speed: 2 * agility + e.speed,
  };
}
