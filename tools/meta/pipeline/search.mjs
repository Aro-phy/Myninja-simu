// Recherche génétique du pipeline ligue : candidats jugés contre des formations de référence.
// NOEQ : sans équipement des deux côtés (seules composition, natures, éveils et type du main varient).
// L'état est sauvegardé à chaque génération (reprise automatique).
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { POOL, NATURE_LIST, GEAR_IDS, ACC_IDS, key, describe, byId } from '../common.mjs';
import { talentAwakenings } from '../../../engine.js';
import { rates, stripEq, core } from './lib.mjs';
const AW_CHOICE = (id) => (id && byId[id] && talentAwakenings(byId[id]).some((a) => a.replacePrevious) ? talentAwakenings(byId[id]).length : 0);
let seed = 12345, NOEQ = false;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

const randomEq = () => ({ gear: pick(GEAR_IDS), acc: rnd() < 0.5 ? Array(4).fill(pick(ACC_IDS)) : [pick(ACC_IDS), pick(ACC_IDS), pick(ACC_IDS), pick(ACC_IDS)] });
// formation au hasard : 4 ninjas en plus du personnage principal
function randomGenome() {
  for (;;) {
    const hasV = rnd() < 0.6;
    const nA = Math.floor(rnd() * 3); // 0 à 2 attaquants en plus du principal
    const nS = 4 - (hasV ? 1 : 0) - nA;
    if (nS < 0 || nS > 3) continue;
    const g = { v: hasV ? pick(POOL.vanguard) : null, a: [], s: [], nat: {}, mainType: rnd() < 0.5 ? 'physical' : 'magic' };
    while (g.a.length < nA) { const x = pick(POOL.assaulter); if (!g.a.includes(x)) g.a.push(x); }
    while (g.s.length < nS) { const x = pick(POOL.supporter); if (!g.s.includes(x)) g.s.push(x); }
    for (const id of [g.v, ...g.a, ...g.s].filter(Boolean)) g.nat[id] = pick(NATURE_LIST);
    g.eq = {};
    if (!NOEQ) for (const id of ['main', g.v, ...g.a, ...g.s].filter(Boolean)) g.eq[id] = randomEq();
    return g;
  }
}
// FORCE=id : ce ninja est imposé dans toutes les formations (formation construite autour de lui).
const FORCE = null;
function forceIn(g) {
  if (!FORCE || [g.v, ...g.a, ...g.s].includes(FORCE)) return g;
  const role = byId[FORCE].role;
  const ids = [g.v, ...g.a, ...g.s].filter(Boolean);
  // on retire un ninja du même poste s'il y en a un, sinon un ninja au hasard
  let old = role === 'vanguard' ? g.v : (role === 'assaulter' ? g.a : g.s)[0];
  if (!old) old = ids[Math.floor(rnd() * ids.length)];
  if (g.v === old) g.v = null; else { g.a = g.a.filter((x) => x !== old); g.s = g.s.filter((x) => x !== old); }
  if (role === 'vanguard') { if (g.v) return g; g.v = FORCE; }
  else if (role === 'assaulter') { if (g.a.length >= 2) return g; g.a.push(FORCE); } else { if (g.s.length >= 3) return g; g.s.push(FORCE); }
  g.nat[FORCE] = g.nat[old] || pick(NATURE_LIST); delete g.nat[old];
  g.eq[FORCE] = g.eq[old] || randomEq(); delete g.eq[old];
  return g;
}
const clone = (g) => ({ v: g.v, a: [...g.a], s: [...g.s], nat: { ...g.nat }, mainType: g.mainType, eq: structuredClone(g.eq || {}), ...(g.aw ? { aw: { ...g.aw } } : {}) });
function mutate(g0) {
  const g = clone(g0);
  if (NOEQ) g.eq = {};
  const ids = () => [g.v, ...g.a, ...g.s].filter(Boolean);
  const r0 = rnd();
  if (r0 < 0.06) { // éveil : un ninja à éveils exclusifs change de niveau
    const cand = ids().filter((id) => AW_CHOICE(id));
    if (cand.length) { const id = pick(cand); g.aw = { ...(g.aw || {}) }; g.aw[id] = 1 + Math.floor(rnd() * AW_CHOICE(id)); return g; }
  }
  if (!NOEQ && r0 < 0.4) { // équipement : le set de 6 pièces, une paire d'accessoires, ou les 8 accessoires d'un même set
    const id = pick(['main', ...ids()]);
    const e = g.eq[id] || (g.eq[id] = randomEq());
    const q = rnd();
    if (q < 0.28) e.gear = pick(GEAR_IDS);
    else if (q < 0.4) { const a = pick(GEAR_IDS), b = pick(GEAR_IDS); e.gear = [a, a, b, b, a, a]; } // 4 + 2 pièces
    else if (q < 0.8) e.acc[Math.floor(rnd() * 4)] = pick(ACC_IDS);
    else e.acc = Array(4).fill(pick(ACC_IDS));
    return g;
  }
  const r = rnd();
  if (r < 0.45) { // remplace un ninja par un autre du même poste
    const slots = [...(g.v ? [['v', 0]] : []), ...g.a.map((_, i) => ['a', i]), ...g.s.map((_, i) => ['s', i])];
    const [k, i] = pick(slots);
    const role = k === 'v' ? 'vanguard' : k === 'a' ? 'assaulter' : 'supporter';
    const cur = ids();
    let x; do { x = pick(POOL[role]); } while (cur.includes(x));
    const old = k === 'v' ? g.v : g[k][i];
    if (k === 'v') g.v = x; else g[k][i] = x;
    g.nat[x] = g.nat[old]; delete g.nat[old];
    g.eq[x] = g.eq[old]; delete g.eq[old];
  } else if (r < 0.75) { // change une nature
    g.nat[pick(ids())] = pick(NATURE_LIST);
  } else if (r < 0.85) { g.mainType = g.mainType === 'magic' ? 'physical' : 'magic'; }
  else { // change la composition : un poste contre un autre
    const roles = [];
    if (g.v) roles.push('v'); if (g.a.length) roles.push('a'); if (g.s.length) roles.push('s');
    const from = pick(roles);
    const to = pick(['v', 'a', 's'].filter((x) => x !== from && (x === 'v' ? !g.v : g[x].length < (x === 'a' ? 2 : 3))));
    if (!to) return g;
    let old; if (from === 'v') { old = g.v; g.v = null; } else old = g[from].splice(Math.floor(rnd() * g[from].length), 1)[0];
    const role = to === 'v' ? 'vanguard' : to === 'a' ? 'assaulter' : 'supporter';
    let x; do { x = pick(POOL[role]); } while (ids().includes(x));
    if (to === 'v') g.v = x; else g[to].push(x);
    g.nat[x] = g.nat[old]; delete g.nat[old];
    g.eq[x] = g.eq[old]; delete g.eq[old];
  }
  return g;
}


export async function search({ refs, out, gens = 60, popSize = 64, n = 10, noeq = false, seedPop = [], log = console.log, rngSeed = 12345, onGen = null }) {
  NOEQ = noeq; seed = rngSeed;
  const opps = noeq ? refs.map(stripEq) : refs;
  let pop, gen0 = 1, scored = [];
  if (existsSync(out)) { const st = JSON.parse(readFileSync(out, 'utf8')); pop = st.pop; gen0 = st.gen + 1; scored = st.scored || []; seed += gen0 * 7919; log(`reprise génération ${gen0}`); }
  else {
    pop = seedPop.map((g) => { const c = clone(g); if (noeq) c.eq = {}; return c; });
    const seen = new Set(pop.map(key));
    while (pop.length < popSize) { const c = randomGenome(); if (!seen.has(key(c))) { seen.add(key(c)); pop.push(c); } }
  }
  const t0 = Date.now();
  for (let gen = gen0; gen <= gens; gen++) {
    const sc = await Promise.all(pop.map((c, i) => rates(c, opps, n, gen * 100000 + i * 7).then((r) => r.reduce((a, b) => a + b, 0) / r.length)));
    const ranked = pop.map((g, i) => ({ g, s: sc[i] })).sort((a, b) => b.s - a.s);
    // archive : meilleur score vu par composition (pour choisir les 16 meilleures compositions distinctes)
    for (const r of ranked.slice(0, 16)) { const k = core(r.g), o = scored.find((x) => core(x.g) === k); if (!o) scored.push(r); else if (r.s > o.s) { o.g = r.g; o.s = r.s; } }
    scored.sort((a, b) => b.s - a.s); scored = scored.slice(0, 60);
    log(`gén ${gen} (${Math.round((Date.now() - t0) / 1000)} s) meilleur ${(ranked[0].s * 100).toFixed(0)} % : ${describe(ranked[0].g)}`);
    const elite = ranked.slice(0, Math.floor(popSize / 4)).map((x) => x.g);
    const seen = new Set(elite.map(key)); const next = [...elite];
    while (next.length < popSize) { const child = rnd() < 0.15 ? randomGenome() : mutate(rnd() < 0.3 ? mutate(pick(elite)) : pick(elite)); if (!seen.has(key(child))) { seen.add(key(child)); next.push(child); } }
    pop = next;
    writeFileSync(out, JSON.stringify({ gen, pop, scored }, null, 1));
    onGen?.(gen);
  }
  return JSON.parse(readFileSync(out, 'utf8')).scored;
}
