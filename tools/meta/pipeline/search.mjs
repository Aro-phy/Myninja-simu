// Recherche génétique du pipeline ligue : candidats jugés contre des formations de référence.
// NOEQ : sans équipement des deux côtés (seules composition, natures, éveils et type du main varient).
// L'état est sauvegardé à chaque génération (reprise automatique).
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { POOL, NATURE_LIST, GEAR_IDS, ACC_IDS, key, describe, byId } from '../common.mjs';
import { rates, stripEq, core, AW_CHOICE, fitness, minOf, featuresOf } from './lib.mjs';
import { teamType } from './classify.mjs';
let seed = 12345, NOEQ = false;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

// GOOD : sets les plus portés par les références (rempli par searchPre) ; un stuff tiré au hasard parmi tous les sets
// perd tout contre des références équipées, il n'y a alors plus rien pour guider la recherche.
let GOOD = null;
const pg = () => (GOOD && rnd() < 0.75 ? pick(GOOD.gear) : pick(GEAR_IDS)), pa = () => (GOOD && rnd() < 0.75 ? pick(GOOD.acc) : pick(ACC_IDS));
const randomEq = () => ({ gear: pg(), acc: rnd() < 0.5 ? Array(4).fill(pa()) : [pa(), pa(), pa(), pa()] });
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

// Mutation du stuff seul (ou d'un éveil) : sert à la pré-optimisation.
function mutateStuff(g0) {
  const g = clone(g0);
  const ids = [g.v, ...g.a, ...g.s].filter(Boolean);
  const awc = ids.filter((id) => AW_CHOICE(id));
  if (awc.length && rnd() < 0.15) { const id = pick(awc); g.aw = { ...(g.aw || {}) }; g.aw[id] = 1 + Math.floor(rnd() * AW_CHOICE(id)); return g; }
  if (rnd() < 0.08) { g.mainType = g.mainType === 'magic' ? 'physical' : 'magic'; return g; }
  const id = pick(['main', ...ids]);
  const e = g.eq[id] || (g.eq[id] = randomEq());
  const q = rnd();
  if (q < 0.3) e.gear = pg();
  else if (q < 0.42) { const a = pg(), b = pg(); e.gear = [a, a, b, b, a, a]; }
  else if (q < 0.85) { e.acc = Array.isArray(e.acc) ? [...e.acc] : Array(4).fill(e.acc); e.acc[Math.floor(rnd() * 4)] = pa(); }
  else e.acc = Array(4).fill(pa());
  return g;
}

// Recherche avec pré-optimisation du stuff (règle du joueur, METHODE § 9) : chaque nouvelle formation essaie
// `variants` changements de stuff (ou d'éveil), jugés sur `nPre` combats par référence ; le meilleur est gardé et
// transmis aux descendants. Puis classement tank / DPS / hybride (échelle des références, pour la règle des 20 rounds)
// et note finale sur `n` combats par référence : fitness = chaque référence comptée jusqu'à 80 %, + 0,25 × moyenne.
// Les élites gardent leur note (pas de réévaluation).
export async function searchPre({ refs, scale, out, gens = 50, popSize = 64, n = 30, nPre = 4, variants = 8, log = console.log, rngSeed = 12345, onGen = null }) {
  NOEQ = false; seed = rngSeed;
  const freq = (kind) => { const c = {}; for (const r of refs) for (const e of Object.values(r.eq || {})) for (const x of [].concat(e[kind] || [])) if (x) c[x] = (c[x] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 10).map((x) => x[0]); };
  GOOD = { gear: freq('gear'), acc: freq('acc') };
  let pop, gen0 = 1, scored = [], cache = {};
  if (existsSync(out)) { const st = JSON.parse(readFileSync(out, 'utf8')); pop = st.pop; gen0 = st.gen + 1; scored = st.scored || []; cache = st.cache || {}; seed += gen0 * 7919; log(`reprise génération ${gen0}`); }
  else {
    // départ : les références elles-mêmes (compositions et stuff), puis des formations au hasard
    pop = refs.map(({ name, opt, optScore, type, ref, ...g }) => clone(g)); const seen = new Set(pop.map(key));
    while (pop.length < popSize) { const c = randomGenome(); if (!seen.has(key(c))) { seen.add(key(c)); pop.push(c); } }
  }
  const evalOne = async (g0, gen, i) => {
    let g = clone(g0); if (g0.type) g.type = g0.type;
    const fit = async (c, nn, sd) => fitness(await rates(c, refs, nn, sd));
    let best = await fit(g, nPre, gen * 100000 + i * 97);
    const tries = Array.from({ length: variants }, () => { const c = mutateStuff(rnd() < 0.3 ? mutateStuff(g) : g); if (g.type) c.type = g.type; return c; });
    const ts = await Promise.all(tries.map((c, k) => fit(c, nPre, gen * 100000 + i * 97)));
    ts.forEach((v, k) => { if (v > best) { best = v; g = tries[k]; } });
    g.type = teamType(g);
    const r = await rates(g, refs, n, gen * 100000 + i * 7 + 50000);
    return { g, r, s: fitness(r), min: minOf(r) };
  };
  const t0 = Date.now();
  for (let gen = gen0; gen <= gens; gen++) {
    const res = await Promise.all(pop.map((c, i) => { const k = key(c); return cache[k] ? Promise.resolve(cache[k]) : evalOne(c, gen, i); }));
    const nc = {}; for (const x of res) nc[key(x.g)] = x; cache = nc;
    const ranked = res.slice().sort((a, b) => b.s - a.s);
    for (const r of ranked.slice(0, 20)) { const k = core(r.g), o = scored.find((x) => core(x.g) === k); if (!o) scored.push({ ...r }); else if (r.s > o.s) Object.assign(o, r); }
    scored.sort((a, b) => b.s - a.s); scored = scored.slice(0, 80);
    const b0 = ranked[0];
    log(`gén ${gen} (${Math.round((Date.now() - t0) / 1000)} s) meilleure note ${b0.s.toFixed(3)} (moy ${(100 * b0.r.reduce((a, b) => a + b, 0) / b0.r.length).toFixed(0)} %, pire ${(100 * b0.min).toFixed(0)} %, ${b0.g.type}) : ${describe(b0.g)}`);
    const elite = ranked.slice(0, Math.floor(popSize / 4)).map((x) => x.g);
    const seen = new Set(elite.map(key)); const next = [...elite];
    while (next.length < popSize) { const child = rnd() < 0.15 ? randomGenome() : mutate(rnd() < 0.3 ? mutate(pick(elite)) : pick(elite)); if (!seen.has(key(child))) { seen.add(key(child)); next.push(child); } }
    pop = next;
    writeFileSync(out, JSON.stringify({ gen, pop, scored, cache }, null, 1));
    onGen?.(gen);
  }
  return JSON.parse(readFileSync(out, 'utf8')).scored;
}

// Recherche en îlots (règle du joueur, METHODE § 11) : les références ne sont QUE des adversaires, jamais dans la
// population. `islands` populations partent 100 % au hasard et évoluent séparément (même évaluation que searchPre :
// stuff pré-optimisé, note sur `n` combats par référence). Toutes les `migrateEvery` générations, chaque îlot envoie
// ses `migrants` meilleures formations à l'îlot suivant (anneau), à la place de ses plus mauvaises.
// Retour : les meilleures compositions de chaque îlot, prises à tour de rôle (diversité gardée jusqu'au bout).
export async function searchIslands({ refs, out, islands = 5, gens = 100, popSize = 32, n = 30, nPre = 4, variants = 12,
  migrateEvery = 10, migrants = 2, log = console.log, rngSeed = 555, onGen = null }) {
  NOEQ = false; seed = rngSeed;
  const freq = (kind) => { const c = {}; for (const r of refs) for (const e of Object.values(r.eq || {})) for (const x of [].concat(e[kind] || [])) if (x) c[x] = (c[x] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 10).map((x) => x[0]); };
  GOOD = { gear: freq('gear'), acc: freq('acc') };
  const refKeys = new Set(refs.map((g) => core(g)));
  const fresh = (seen) => { for (;;) { const c = randomGenome(); if (!seen.has(key(c)) && !refKeys.has(core(c))) { seen.add(key(c)); return c; } } };
  let st;
  if (existsSync(out)) { st = JSON.parse(readFileSync(out, 'utf8')); seed += (st.gen + 1) * 7919; log(`reprise génération ${st.gen + 1}`); }
  else {
    const seen = new Set();
    st = { gen: 0, isl: Array.from({ length: islands }, () => ({ pop: Array.from({ length: popSize }, () => fresh(seen)), scored: [], cache: {} })) };
  }
  const evalOne = async (g0, gen, i) => {
    let g = clone(g0);
    const fit = async (c, nn, sd) => fitness(await rates(c, refs, nn, sd));
    let best = await fit(g, nPre, gen * 100000 + i * 97);
    const tries = Array.from({ length: variants }, () => mutateStuff(rnd() < 0.3 ? mutateStuff(g) : g));
    const ts = await Promise.all(tries.map((c) => fit(c, nPre, gen * 100000 + i * 97)));
    ts.forEach((v, k) => { if (v > best) { best = v; g = tries[k]; } });
    g.type = teamType(g);
    const r = await rates(g, refs, n, gen * 100000 + i * 7 + 50000);
    return { g, r, s: fitness(r), min: minOf(r) };
  };
  const pct = (x) => `${(100 * x).toFixed(0)} %`;
  const t0 = Date.now();
  for (let gen = st.gen + 1; gen <= gens; gen++) {
    const ranks = [];
    for (let k = 0; k < st.isl.length; k++) {
      const I = st.isl[k];
      const res = await Promise.all(I.pop.map((c, i) => { const kk = key(c); return I.cache[kk] ? Promise.resolve(I.cache[kk]) : evalOne(c, gen, k * 1000 + i); }));
      const nc = {}; for (const x of res) nc[key(x.g)] = x; I.cache = nc;
      const ranked = res.slice().sort((a, b) => b.s - a.s);
      for (const r of ranked.slice(0, 10)) { const c = core(r.g), o = I.scored.find((x) => core(x.g) === c); if (!o) I.scored.push({ ...r }); else if (r.s > o.s) Object.assign(o, r); }
      I.scored.sort((a, b) => b.s - a.s); I.scored = I.scored.slice(0, 40);
      ranks.push(ranked);
    }
    log(`gén ${gen} (${Math.round((Date.now() - t0) / 1000)} s) ` + ranks.map((rk, k) => { const b = rk[0]; return `îlot ${k + 1} : ${b.s.toFixed(3)} (moy ${pct(b.r.reduce((a, c) => a + c, 0) / b.r.length)}, pire ${pct(b.min)}, ${b.g.type}) ${describe(b.g)}`; }).join(' | '));
    for (let k = 0; k < st.isl.length; k++) {
      const elite = ranks[k].slice(0, Math.floor(popSize / 4)).map((x) => x.g);
      const seen = new Set(elite.map(key)); const next = [...elite];
      if (gen % migrateEvery === 0) { // migration : les meilleures de l'îlot précédent arrivent ici
        const from = ranks[(k + st.isl.length - 1) % st.isl.length];
        for (const x of from.slice(0, migrants)) if (!seen.has(key(x.g))) { seen.add(key(x.g)); next.push(clone(x.g)); }
      }
      while (next.length < popSize) {
        const child = rnd() < 0.15 ? fresh(seen) : mutate(rnd() < 0.3 ? mutate(pick(elite)) : pick(elite));
        if (!seen.has(key(child)) && !refKeys.has(core(child))) { seen.add(key(child)); next.push(child); }
      }
      st.isl[k].pop = next;
    }
    st.gen = gen;
    writeFileSync(out, JSON.stringify(st, null, 1));
    onGen?.(gen);
  }
  // à tour de rôle : la 1re de chaque îlot, puis la 2e, etc. (compositions distinctes)
  const all = [], seenC = new Set();
  for (let r = 0; r < 40; r++) for (const I of st.isl) { const x = I.scored[r]; if (x && !seenC.has(core(x.g))) { seenC.add(core(x.g)); all.push(x); } }
  return all;
}
