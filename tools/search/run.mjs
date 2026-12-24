// Recherche complète d'un palier : TIER=T3 OUT=/chemin node tools/search/run.mjs
// 1. équipements mesurés par poste ; 2. boucle « méta → meilleure réponse → réglage → équilibre » ; 3. tanks ; 4. contres ; 5. épreuve des règles incertaines.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Pool, TIER, TYPICAL, build, byId, judge, engineTeam, postOf, rng, setBuilds, setsFor } from './lib.mjs';
import { STYLE, Synergy, bestResponse, buildsFrom, gearTables, keyOf, matrix, nash, randomTeam, rate, refine } from './core.mjs';
import { panelMods } from '../../src/core/tiers.js';
import { ninjaById } from '../../src/data/index.js';
import { talentAwakenings } from '../../src/engine/kit.js';

const OUT = process.env.OUT || '/tmp/recherche'; mkdirSync(OUT, { recursive: true });
const LOOPS = +process.env.LOOPS || 5, SPEED = +process.env.QUICK ? 0.35 : 1, t0 = Date.now();
const log = (...a) => { const l = `[${((Date.now() - t0) / 60000).toFixed(1)} min] ${a.join(' ')}`; console.log(l); };
const pool = new Pool(), syn = new Synergy();
const short = (g) => g.name && g.members ? g.name : g.ids.map((id) => byId(id).name).join(' / ');

// Adversaires connus : module privé facultatif, hors du dépôt (PRIVATE=/chemin.mjs exporte loadReal et seeds).
const known = process.env.PRIVATE ? await import(process.env.PRIVATE) : null;
const SEEDS = known?.seeds || [];
const real = (known ? known.loadReal({ ninjaById, talentAwakenings }) : []).filter((t) => t.tier === TIER);
for (const t of real) { // stuff inconnu : celui qu'on voit d'habitude à ce poste
  const o = t.members.filter((m) => m.id !== 'main'), carry = o.filter((m) => byId(m.id).role !== 'supporter').sort((a, b) => b.stats.atk - a.stats.atk)[0], op = o.filter((m) => m !== carry && byId(m.id).role === 'supporter').sort((a, b) => b.stats.speed - a.stats.speed)[0];
  for (const m of t.members) if (!m.gear) Object.assign(m, TYPICAL[m.id === 'main' ? 'main' : m === carry ? 'carry' : m === op ? 'opener' : byId(m.id).role]);
}
const anchors = real.map((g) => ({ g, w: 0.3 / real.length }));
const cc = (o) => o.ccRate || 0, none = [null, null, null, null];
let B = Object.fromEntries(Object.entries(TYPICAL).map(([k, v]) => [k, { gear: [v.gear], acc: [v.acc] }])); // candidats du réglage fin, les deux styles réunis
const RIN = { gear: Array(6).fill(setsFor(TIER).gear.includes('gear-susano-up') ? 'gear-susano-up' : 'gear-susano'), acc: Array(4).fill('acc-crystalys') };
let LAST = { atk: TYPICAL, def: TYPICAL }; // un poste absent des formations du moment garde son dernier stuff mesuré
async function measureGear(teams, foes) {
  const T = await gearTables(pool, teams, foes, 4), best = { atk: { ...LAST.atk }, def: { ...LAST.def } }, cand = {}, targets = foes.map((f) => f.g);
  for (const style of ['atk', 'def']) for (const p in T[style]) {
    const opener = p === 'opener', c = buildsFrom(T[style][p], 10, (x) => !opener || cc(panelMods(x, none)) >= 20, (x) => !opener || cc(panelMods([], x)) >= 60);
    // l'addition des paliers est une approximation : on vérifie en combat les combinaisons proposées
    const ctx = teams.filter((g) => ['main', ...g.ids].some((id) => postOf(g, id) === p)).slice(0, 6), combos = [];
    for (const gear of c.gear.slice(0, 7)) for (const acc of c.acc.slice(0, 5)) combos.push({ gear, acc });
    combos.push(TYPICAL[p]);
    const tasks = combos.flatMap((e) => ctx.map((g) => { const id = ['main', ...g.ids].find((x) => postOf(g, x) === p); return [{ ...g, style, eq: { ...(g.eq || {}), [id]: e } }, targets, 8, 31]; }));
    const res = await pool.map(tasks, 8), note = combos.map((_, i) => { let v = 0; for (let k = 0; k < ctx.length; k++) for (const x of res[i * ctx.length + k]) v += STYLE[style](x); return v / ctx.length / targets.length; });
    const top = note.indexOf(Math.max(...note)); best[style][p] = combos[top];
    const o = (cand[p] ||= { gear: [], acc: [] }); o.gear.push(combos[top].gear, ...c.gear.slice(0, 5)); o.acc.push(combos[top].acc, ...c.acc.slice(0, 5));
    log(`stuff ${style} ${p} : ${[...new Set(best[style][p].gear)].join('+')} | ${[...new Set(best[style][p].acc)].join('+')} → ${note[top].toFixed(3)} (courant ${note[note.length - 1].toFixed(3)})`);
  }
  const uniq = (l) => [...new Map(l.map((x) => [x.join(), x])).values()];
  for (const p in cand) B[p] = { gear: uniq(cand[p].gear), acc: uniq(cand[p].acc) };
  LAST = best; await pool.builds(best); setBuilds(best);
  writeFileSync(`${OUT}/stuff.json`, JSON.stringify({ tables: T, builds: B, best }));
}
const rin = (g) => (g.ids.includes('xmas-rin') ? { ...g, eq: { ...(g.eq || {}), 'xmas-rin': RIN } } : g);
const tune = (g, foes, o) => refine(pool, rin(g), foes, B, { ...o, fixed: { 'xmas-rin': true } });

if (!SEEDS.length && !real.length) for (const r = rng(1); SEEDS.length < 6;) SEEDS.push(randomTeam(r));
let meta = [...real, ...SEEDS], weight = meta.map(() => 1 / meta.length);
const save = (extra = {}) => writeFileSync(`${OUT}/etat.json`, JSON.stringify({ tier: TIER, meta: meta.map((g, i) => ({ g: g.members ? { real: true, name: g.name, ids: g.members.filter((m) => m.id !== 'main').map((m) => m.id) } : g, w: weight[i] })), ...extra }));
const pick = (el, k, used = []) => { const o = []; for (const e of el) { if ([...used, ...o.map((x) => x.g)].some((g) => (g.ids || g.members.map((m) => m.id)).filter((id) => e.g.ids.includes(id)).length > 3)) continue; o.push(e); if (o.length >= k) break; } return o; };

// Reprise après une coupure : RESUME=n relit l'état et repart à la boucle n.
const FROM = +process.env.RESUME || 0;
if (FROM) {
  const e = JSON.parse(readFileSync(`${OUT}/etat.json`)), g = JSON.parse(readFileSync(`${OUT}/stuff.json`));
  meta = e.meta.map((x) => (x.g.real ? real.find((t) => t.name === x.g.name) : x.g)); weight = e.meta.map((x) => x.w); B = g.builds; LAST = { atk: { ...TYPICAL, ...g.best.atk }, def: { ...TYPICAL, ...g.best.def } }; await pool.builds(LAST); setBuilds(LAST);
}
let br = await bestResponse(pool, [...anchors, ...SEEDS.map((g) => ({ g, w: 0.23 }))], { gens: Math.ceil(8 * SPEED), seed: 3, syn, start: [...meta.filter((g) => !g.members).map(({ ids, carry, opener, style }) => ({ ids, carry, opener, style })), ...SEEDS, ...SEEDS.map((g) => ({ ...g, style: 'def' }))] });
log('départ :', br.elite.slice(0, 3).map((e) => `${e.y.toFixed(3)} ${short(e.g)}`).join(' ; '));
for (let l = FROM; l < LOOPS; l++) {
  const foes = () => [...anchors, ...meta.map((g, i) => ({ g, w: 0.7 * weight[i] })).filter((x) => x.w > 0.01)];
  if (l !== FROM ? l === 1 || l === 3 : !FROM) { await measureGear(pick(br.elite, 14).map((e) => e.g), foes().sort((a, b) => b.w - a.w).slice(0, 5)); if (l) meta = meta.filter((g) => !g.members); }
  // nouvelle carte des synergies à chaque boucle : le méta a changé, les anciennes notes ne valent plus
  const s2 = new Synergy();
  br = await bestResponse(pool, foes(), { gens: Math.ceil(18 * SPEED), size: 220, seed: 11 + l, syn: s2, start: [...br.elite.slice(0, 40).map((e) => e.g), ...meta.filter((g) => !g.members)].map(({ ids, carry, opener, style }) => ({ ids, carry, opener, style })) });
  // les réglages avancent ensemble : chacun attend souvent un petit lot, les autres occupent les processeurs
  const fresh = await Promise.all(pick(br.elite, Math.ceil(7 * SPEED)).map(async (e) => { const x = await tune(e.g, foes(), { n: 12, passes: l === LOOPS - 1 ? 2 : 1 }); log(`  réglage ${x.y0.toFixed(3)} → ${x.y.toFixed(3)} ${short(e.g)}`); return x; }));
  meta = [...meta, ...fresh.map((x) => x.g)];
  const { W } = await matrix(pool, meta, 40); let w = nash(W);
  const order = meta.map((g, i) => ({ g, w: w[i], m: W[i].reduce((a, x, j) => a + x * w[j], 0) })).sort((a, b) => b.w - a.w || b.m - a.m).slice(0, 18);
  meta = order.map((x) => x.g); weight = order.map((x) => x.w); const sw = weight.reduce((a, b) => a + b, 0); weight = weight.map((x) => x / sw);
  save({ syn: { a: [...s2.a], p: [...s2.p].filter((x) => Math.abs(x[1]) > 0.01), n: [...s2.n] } });
  log(`boucle ${l + 1} — méta : ${meta.slice(0, 6).map((g, i) => `${(100 * weight[i]).toFixed(0)} % ${short(g)}`).join(' ; ')}`);
  globalThis.lastSyn = s2;
}
// --- tanks : tenir en jouant second contre les meilleures attaques, et battre les autres tanks (70 / 30, produit pondéré)
const dps = meta.filter((g) => !g.members).slice(0, 4);
const hold = (x) => 0.5 * x.slow + 0.5 * Math.min(1, (x.slowRounds - 1) / 14);
const tankFoes = (tanks) => { const f = [...tanks.map((g) => ({ g, w: 1, t: 1 })), ...dps.map((g) => ({ g, w: 1, t: 0 }))]; f.combine = (r, fs) => { const a = r.filter((_, i) => fs[i].t), b = r.filter((_, i) => !fs[i].t), m = (x, h) => x.reduce((s, y) => s + h(y), 0) / x.length; return Math.max(0.001, m(a, (y) => y.score)) ** 0.7 * (0.02 + m(b, hold)) ** 0.3; }; return f; };
let tanks = [...real.filter((t) => t.tank), ...SEEDS.slice(-1)], tb = { elite: [] };
for (let l = 0; l < 3; l++) {
  const F = tankFoes(tanks); tb = await bestResponse(pool, F, { gens: Math.ceil(9 * SPEED), seed: 41 + l, start: [...SEEDS.slice(-1), ...tb.elite.slice(0, 30).map((e) => e.g)] });
  const nw = await Promise.all(pick(tb.elite, 5).map(async (e) => { const x = await tune(e.g, F, { n: 12, passes: l === 2 ? 2 : 1 }); log(`  tank ${x.y0.toFixed(3)} → ${x.y.toFixed(3)} ${short(x.g)}`); return x.g; }));
  tanks = [...tanks.filter((g) => g.members || l < 1).slice(0, 3), ...nw, ...tanks.filter((g) => !g.members).slice(0, 4)].filter((g, i, a) => a.findIndex((h) => (h.ids ? keyOf(h) : h.name) === (g.ids ? keyOf(g) : g.name)) === i).slice(0, 11);
}
const TF = tankFoes(tanks), tr = await rate(pool, tanks, TF, 60, 5);
const tankRows = tanks.map((g, i) => { const v = tr[i].r.filter((_, j) => TF[j].t && j !== i), d = tr[i].r.filter((_, j) => !TF[j].t), m = (a, h) => a.reduce((s, y) => s + h(y), 0) / a.length; return { g, y: tr[i].y, tanks: m(v, (x) => x.win), dps: m(d, (x) => x.win), hold: m(d, hold), rounds: m(d, (x) => x.slowRounds) }; }).sort((a, b) => b.y - a.y);
log('tanks :', tankRows.slice(0, 5).map((x) => `${x.y.toFixed(2)} (tanks ${(100 * x.tanks).toFixed(0)} %, tenue ${x.rounds.toFixed(0)} rounds) ${x.g.members ? x.g.name : short(x.g)}`).join(' ; '));

// --- classement final, contres, règles incertaines
const finalists = [...meta.filter((g) => !g.members).slice(0, 14), ...tankRows.filter((x) => !x.g.members).slice(0, 3).map((x) => x.g)].filter((g, i, a) => a.findIndex((h) => keyOf(h) === keyOf(g)) === i);
const all = [...finalists, ...real], mx = await matrix(pool, all, 200, 901), n = finalists.length;
const eq = nash(mx.W.slice(0, n).map((r) => r.slice(0, n)));
const avg = (i, js) => js.reduce((a, j) => a + mx.W[i][j], 0) / js.length, range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
const rows = [];
for (let i = 0; i < n; i++) {
  const g = finalists[i], foe = [{ g, w: 1 }];
  const c = await bestResponse(pool, foe, { gens: Math.ceil(4 * SPEED), size: 100, seed: 71 + i, start: finalists.filter((x) => x !== g).map(({ ids, carry, opener, style }) => ({ ids, carry, opener, style })), n: 8 });
  const q = await rate(pool, c.elite.slice(0, 6).map((e) => e.g), foe, 80, 6); let b = 0; q.forEach((x, k) => { if (x.r[0].win > q[b].r[0].win) b = k; });
  let counter = c.elite[b].g, cw = q[b].r[0]; const k = await tune(counter, foe, { n: 16, passes: 1 }); const kr = (await rate(pool, [k.g], foe, 200, 8))[0].r[0]; if (kr.win > cw.win - 0.03) { counter = k.g; cw = kr; }
  finalists.forEach((h, j) => { if (j !== i && mx.W[j][i] > cw.win) { counter = h; cw = { win: mx.W[j][i], slow: mx.D[j][i].slow, fast: mx.D[j][i].fast }; } });
  const without = await rate(pool, g.ids.map((id) => ({ ...g, ids: g.ids.filter((x) => x !== id), carry: g.carry === id ? null : g.carry, opener: g.opener === id ? null : g.opener })), finalists.filter((h) => h !== g).slice(0, 8).map((h) => ({ g: h, w: 1 })), 24, 12);
  const full = await rate(pool, [g], finalists.filter((h) => h !== g).slice(0, 8).map((h) => ({ g: h, w: 1 })), 48, 12);
  const m = (o, key) => o.r.reduce((a, x) => a + x[key], 0) / o.r.length;
  rows.push({ g, share: eq[i], vsMeta: avg(i, range(0, n).filter((j) => j !== i)), vsReal: avg(i, range(n, all.length)), first: m(full[0], 'fast'), second: m(full[0], 'slow'), rounds: m(full[0], 'rounds'), counter, counterWin: cw.win, without: Object.fromEntries(g.ids.map((id, k2) => [id, m(without[k2], 'win')])), full: m(full[0], 'win') });
  log(`${(100 * eq[i]).toFixed(0)} % | méta ${(100 * rows[i].vsMeta).toFixed(0)} % | réelles ${(100 * rows[i].vsReal).toFixed(0)} % | ${short(g)}  ← contre ${(100 * cw.win).toFixed(0)} % ${short(counter)}`);
}
const RULESETS = { 'sans bonus tardifs': { lateSelf: false }, 'cumul des bonus': { sameIcon: false }, 'soins sans critique': { healCrit: false }, 'fury critique': { furyCrit: true }, 'réduction finale sans minimum': { finalFloor: 0 }, 'Forbid Fury bloquant': { forbidFuryStops: true } };
const robust = {}; for (const [k, r] of Object.entries(RULESETS)) { const q = await matrix(pool, finalists, 40, 303, r); robust[k] = finalists.map((_, i) => range(0, n).filter((j) => j !== i).reduce((a, j) => a + q.W[i][j], 0) / (n - 1)); }
rows.forEach((x, i) => { x.robust = Object.fromEntries(Object.keys(robust).map((k) => [k, robust[k][i]])); });
const s = globalThis.lastSyn;
writeFileSync(`${OUT}/resultat.json`, JSON.stringify({ tier: TIER, rows, W: mx.W, D: mx.D, names: all.map(short), real: real.map((t) => t.name), tankRows: tankRows.map((x) => ({ ...x, g: x.g.members ? { real: true, name: x.g.name, ids: x.g.members.filter((m) => m.id !== 'main').map((m) => m.id) } : x.g })), syn: { mu: s.mu, a: [...s.a], n: [...s.n], p: [...s.p].filter((x) => Math.abs(x[1]) > 0.004) }, minutes: (Date.now() - t0) / 60000 }));
log('fini'); await pool.close();
