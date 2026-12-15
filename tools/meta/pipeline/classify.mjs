// Classement des formations en tank / DPS / hybride (définitions du joueur, docs/METHODE.md § 8) :
// tank = Absorption > taux de Dégâts, résistance au contrôle > taux de contrôle, dégâts indirects (pénétration, DoT),
//        victoires longues (4 rounds et plus), peu dépendant de la vitesse ;
// DPS  = l'inverse (Dégâts et contrôle, perd presque tout sans vitesse) ; hybride = entre les deux.
import { simulate } from '../../../engine.js';
import { toTeam, RULES, byId } from '../common.mjs';

const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const z = (a) => { const m = mean(a), s = Math.sqrt(mean(a.map((x) => (x - m) ** 2))) || 1; return a.map((x) => (x - m) / s); };
// part des ninjas dont le kit (talents, compétence) fait des dégâts indirects
const indirect = (g) => {
  const ids = [g.v, ...g.a, ...g.s].filter(Boolean);
  return mean(ids.map((id) => (/penetration|"dot"/.test(JSON.stringify(byId[id])) ? 1 : 0)));
};

export function features(g, refs, n) {
  const air = [], dr = [], res = [], rate = [];
  let w = 0, wSlow = 0, wr = [], N = 0;
  for (const [j, o] of refs.entries()) {
    const ins = simulate(toTeam(g, 'A'), toTeam(o, 'B'), { rules: RULES, inspect: true }).filter((u) => u.team === 0);
    air.push(mean(ins.map((u) => u.mods.air))); dr.push(mean(ins.map((u) => u.mods.dr)));
    res.push(mean(ins.map((u) => u.mods.ccRes))); rate.push(mean(ins.map((u) => u.mods.ccRate)));
    for (let i = 0; i < n; i++) {
      for (const slow of [false, true]) {
        const A = toTeam(g, 'A', slow ? { speed: 0.95 } : null), B = toTeam(o, 'B'), f = i % 2 === 0, seed = 7700 + 100 * j + i;
        const r = f ? simulate(A, B, { seed, log: false, rules: RULES }) : simulate(B, A, { seed, log: false, rules: RULES });
        const won = r.winner === (f ? 0 : 1);
        if (slow) wSlow += won; else { w += won; if (won) wr.push(r.rounds); }
      }
      N++;
    }
  }
  return { airDr: mean(air) - mean(dr), resRate: mean(res) - mean(rate), rounds: mean(wr), speedLoss: (w - wSlow) / N, indirect: indirect(g), win: w / N };
}

// Renvoie [{ name, type, score, f }] ; score > +0,5 écart-type = tank, < −0,5 = DPS, sinon hybride.
export function classify(list, refs, n = 6) {
  const F = list.map((g) => features(g, refs, n));
  const za = z(F.map((f) => f.airDr)), zc = z(F.map((f) => f.resRate)), zr = z(F.map((f) => f.rounds)),
    zs = z(F.map((f) => f.speedLoss)), zi = z(F.map((f) => f.indirect));
  const T = F.map((_, i) => za[i] + zc[i] + zr[i] - zs[i] + 0.5 * zi[i]);
  const zt = z(T);
  return list.map((g, i) => ({ name: g.name, type: zt[i] > 0.5 ? 'tank' : zt[i] < -0.5 ? 'dps' : 'hybride', score: +zt[i].toFixed(2), f: F[i] }));
}

// Échelle des références : les candidats sont classés par rapport aux formations types (pas entre eux),
// pour pouvoir classer une formation seule (recherche génétique) avec la même règle qu'à l'étape de sélection.
const KEYS = ['airDr', 'resRate', 'rounds', 'speedLoss', 'indirect'];
const msd = (a) => { const m = mean(a); return { m, s: Math.sqrt(mean(a.map((x) => (x - m) ** 2))) || 1 }; };
const tScore = (f, sc) => { const zz = (k) => ((f[k] || 0) - sc[k].m) / sc[k].s; return zz('airDr') + zz('resRate') + zz('rounds') - zz('speedLoss') + 0.5 * zz('indirect'); };
export function refScale(refFeatures) {
  const sc = Object.fromEntries(KEYS.map((k) => [k, msd(refFeatures.map((f) => f[k] || 0))]));
  sc.T = msd(refFeatures.map((f) => tScore(f, sc)));
  return sc;
}
export function typeOfFeatures(f, sc) {
  const t = (tScore(f, sc) - sc.T.m) / sc.T.s;
  return { type: t > 0.5 ? 'tank' : t < -0.5 ? 'dps' : 'hybride', score: +t.toFixed(2) };
}

// Bonus de la ligue finale selon le type (règle du joueur) : dr / air en points, def et speed en % de la stat actuelle
export const TYPE_BOOST = {
  dps: { dr: 100, speed: 0.005 },
  tank: { air: 60, def: 0.3 },
  hybride: { air: 40, dr: 40 },
};

// Type d'une formation d'après les types de ses ninjas (règle du joueur, 2026-12-15) : écart d'au moins 2 entre le
// nombre de ninjas DPS et de ninjas tank, sinon hybride. Le perso principal ne compte pas.
import { ninjaType } from '../ninja-stats.mjs';
export function teamType(g) {
  const ids = [g.v, ...(g.a || []), ...(g.s || [])].filter(Boolean);
  const ty = ids.map((id) => ninjaType(id, g.aw?.[id]));
  const d = ty.filter((x) => x === 'DPS').length, t = ty.filter((x) => x === 'tank').length;
  return d >= t + 2 ? 'dps' : t >= d + 2 ? 'tank' : 'hybride';
}
