// Outils du pipeline de recherche en ligue (voir docs/METHODE.md, « Pipeline ligue ») :
// pool de workers (combats avec ±3 % de vitesse adverse), optimisation du stuff avec sets mélangés, ligue.
import { Worker } from 'node:worker_threads';
import { GEAR_SETS, ACCESSORY_SETS, equipmentEntries, slotsToChoice } from '../../../equipment.js';
import { simulate, mulberry32 } from '../../../engine.js';
import { toTeam, RULES, key, byId, tourneyPair, tourneyScore } from '../common.mjs';
import { talentAwakenings } from '../../../engine.js';
// nombre d'éveils au choix (éveils exclusifs : l'éveil 2 remplace l'éveil 1), 0 si rien à choisir
export const AW_CHOICE = (id) => (id && byId[id] && talentAwakenings(byId[id]).some((a) => a.replacePrevious) ? talentAwakenings(byId[id]).length : 0);

const W = Number(process.env.WORKERS || 4);
let workers = null, jid = 0, rr = 0; const pend = new Map();
function pool() {
  if (workers) return workers;
  workers = Array.from({ length: W }, () => new Worker(new URL('./worker.mjs', import.meta.url)));
  for (const w of workers) w.on('message', (m) => { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(m.error)) : p.res(m.rates); });
  return workers;
}
export const stopWorkers = () => workers && Promise.all(workers.map((w) => w.terminate()));
// taux de victoire de cand contre chaque formation de opps (n combats chacun)
export const rates = (cand, opps, n, seed, metric, job) => new Promise((res, rej) => {
  const ws = pool(); const id = jid++; pend.set(id, { res, rej }); ws[rr++ % ws.length].postMessage({ id, cand, pool: opps, n, seed, metric, job });
});
// caractéristiques de classement (tank / DPS / hybride) d'une formation contre les références, calculées dans un worker
export const featuresOf = (cand, refs, n = 2) => rates(cand, refs, n, 0, null, 'features');
// Note de sélection (règle du joueur : au moins 80 % contre CHAQUE référence) : chaque référence compte jusqu'à 80 %,
// la moyenne brute ne sert qu'à départager. Maximum 0,8 + 0,25 = 1,05 quand tout est gagné.
export const SEUIL = 0.8;
export const fitness = (r) => mean(r.map((x) => Math.min(x, SEUIL))) + 0.25 * mean(r);
export const minOf = (r) => Math.min(...r);
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
export const score = (cand, opps, n, seed, metric, agg = mean) => rates(cand, opps, n, seed, metric).then(agg);

// sets qui ont un effet en combat (les autres ne changent que des stats d'écran déjà couvertes)
const PLAIN = ['hp', 'atk', 'patk', 'matk', 'def', 'pdef', 'mdef', 'dr', 'air', 'hit', 'dodge', 'crit', 'antiCrit', 'sAtk', 'block', 'punch', 'extraTurn', 'aid', 'speed'];
const useful = (sets, kind) => sets.filter((s) => {
  const e = equipmentEntries(slotsToChoice(kind === 'gear' ? { gear: Array(6).fill(s.id) } : { acc: Array(8).fill(s.id) }));
  return e.some((x) => (x.talents || []).some((t) => t.on || (t.mods || []).some((m) => !PLAIN.includes(m.stat)) || (t.to && t.to !== 'self')));
}).map((s) => s.id);
export const GEAR = useful(GEAR_SETS, 'gear'), ACC = useful(ACCESSORY_SETS, 'acc');

export const ninjas = (g) => ['main', g.v, ...g.a, ...g.s].filter(Boolean);
// stuff normalisé : 6 cases d'équipement, 4 paires d'accessoires (Force, Chakra, Agilité, Puissance)
export function normEq(g) {
  g.eq ||= {};
  for (const id of ninjas(g)) {
    const e = g.eq[id] || {};
    g.eq[id] = { gear: Array.isArray(e.gear) ? [...e.gear] : Array(6).fill(e.gear || null), acc: Array.isArray(e.acc) ? [...e.acc] : Array(4).fill(e.acc || null) };
  }
  return g;
}
export const stripEq = (g) => ({ ...structuredClone(g), eq: {} });

// Optimisation du stuff (sets mélangés autorisés), ninja par ninja :
// 1) sets complets : chaque set ×6 en équipement, chaque set ×8 en accessoires ;
// 2) paires : chaque paire de cases d'équipement (3) et chaque paire d'accessoires (4) essaie les TOP meilleurs sets de 1).
// Un changement est gardé s'il gagne plus de EPS. Le main essaie aussi magique / physique.
export async function optimize(g0, opps, { n = 8, passes = 1, seed = 4242, top = 8, eps = 0.002, log = null, metric, agg } = {}) {
  const g = normEq(structuredClone(g0));
  // ninja sans stuff : départ Pain ×6 / Warlord ×8 (sinon, contre des adversaires équipés, tout est à 0 % et rien ne bouge)
  for (const id of ninjas(g)) {
    if (g.eq[id].gear.every((x) => !x)) g.eq[id].gear = Array(6).fill('gear-pain');
    if (g.eq[id].acc.every((x) => !x)) g.eq[id].acc = Array(4).fill('acc-warlord');
  }
  const ev = (c) => score(c, opps, n, seed, metric, agg);
  let best = await ev(g);
  const start = best;
  const tryAll = async (variants) => {
    const s = await Promise.all(variants.map((c) => ev(c)));
    return variants.map((c, i) => ({ c, s: s[i] })).sort((a, b) => b.s - a.s);
  };
  for (let pass = 0; pass < passes; pass++) {
    {
      const t = await tryAll(['magic', 'physical'].map((x) => ({ ...structuredClone(g), mainType: x })));
      if (t[0].s > best + eps) { Object.assign(g, t[0].c); best = t[0].s; }
    }
    for (const id of ninjas(g)) {
      if (AW_CHOICE(id) > 1) { // règle du joueur : chaque éveil est testé
        const t = await tryAll(Array.from({ length: AW_CHOICE(id) }, (_, k) => { const c = structuredClone(g); c.aw = { ...(c.aw || {}), [id]: k + 1 }; return c; }));
        if (t[0].s > best + eps) { g.aw = t[0].c.aw; best = t[0].s; }
      }
      const withGear = (gear) => { const c = structuredClone(g); c.eq[id].gear = gear; return c; };
      const withAcc = (acc) => { const c = structuredClone(g); c.eq[id].acc = acc; return c; };
      const tg = await tryAll(GEAR.map((s) => withGear(Array(6).fill(s))));
      if (tg[0].s > best + eps) { g.eq[id].gear = tg[0].c.eq[id].gear; best = tg[0].s; }
      const ta = await tryAll(ACC.map((s) => withAcc(Array(4).fill(s))));
      if (ta[0].s > best + eps) { g.eq[id].acc = ta[0].c.eq[id].acc; best = ta[0].s; }
      const topG = tg.slice(0, top).map((x) => x.c.eq[id].gear[0]), topA = ta.slice(0, top).map((x) => x.c.eq[id].acc[0]);
      for (let p = 0; p < 3; p++) {
        const t = await tryAll(topG.filter((s) => s !== g.eq[id].gear[2 * p]).map((s) => { const gear = [...g.eq[id].gear]; gear[2 * p] = gear[2 * p + 1] = s; return withGear(gear); }));
        if (t.length && t[0].s > best + eps) { g.eq[id].gear = t[0].c.eq[id].gear; best = t[0].s; }
      }
      for (let k = 0; k < 4; k++) {
        const t = await tryAll(topA.filter((s) => s !== g.eq[id].acc[k]).map((s) => { const acc = [...g.eq[id].acc]; acc[k] = s; return withAcc(acc); }));
        if (t.length && t[0].s > best + eps) { g.eq[id].acc = t[0].c.eq[id].acc; best = t[0].s; }
      }
    }
  }
  log?.(`${g.name || '?'} : ${(100 * start).toFixed(1)} % → ${(100 * best).toFixed(1)} %`);
  return { g, start, best };
}

// Ligue : toutes contre toutes, n combats par duel (moitié de chaque côté, ±3 % de vitesse sur l'adversaire).
export function league(list, n = 40, seed = 90000) {
  const T = list.map((g) => toTeam(g, 'A')), O = list.map((g) => toTeam(g, 'B'));
  const M = list.map(() => list.map(() => 0.5));
  for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
    let w = 0;
    for (let i = 0; i < n; i++) {
      const s = seed + 131 * a + 977 * b + i, jit = 0;
      const B = { ...O[b], members: O[b].members.map((m) => ({ ...m, stats: { ...m.stats, speed: m.stats.speed * (1 + jit) } })) };
      const f = i % 2 === 0;
      const [A1, B1] = tourneyPair(T[a], B, i >> 1);
      const r = f ? simulate(A1, B1, { seed: s, log: false, rules: RULES }) : simulate(B1, A1, { seed: s, log: false, rules: RULES });
      w += r.winner === (f ? 0 : 1) ? 1 : r.winner == null ? 0.5 : 0;
    }
    const sc = tourneyScore(T[a], O[b], w / n);
    M[a][b] = sc; M[b][a] = 1 - sc;
  }
  const avg = (a) => M[a].reduce((x, y, j) => x + (j === a ? 0 : y), 0) / (list.length - 1);
  const order = list.map((_, a) => a).sort((x, y) => avg(y) - avg(x));
  return { order, M, avg: order.map(avg) };
}
export const core = (g) => [g.v || '-', [...g.a].sort().join(','), [...g.s].sort().join(',')].join('|');
export { key };
