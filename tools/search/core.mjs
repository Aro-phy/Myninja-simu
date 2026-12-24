// Moteur de recherche : tables de valeur des équipements, modèle de synergies appris, meilleure réponse, équilibre du méta.
import { POOL, OPENERS, CARRIES, TYPICAL, byId, build, postOf, setsFor, mean, rng, TIER } from './lib.mjs';
import { rankNatures } from '../../src/core/natures.js';
import { talentAwakenings } from '../../src/engine/kit.js';

const LIM = { vanguard: 1, assaulter: 2, supporter: 3 };
export const valid = (ids) => { const n = {}; for (const id of ids) { const r = byId(id).role; n[r] = (n[r] || 0) + 1; if (n[r] > LIM[r]) return false; } return new Set(ids).size === ids.length; };
export const keyOf = (g) => [...g.ids].sort().join('+');
const pickR = (r, a) => a[Math.floor(r() * a.length)];
// Le dealer est l'attaquant ou l'avant-garde le plus offensif, l'opener le support de contrôle le mieux noté ; la recherche teste aussi les autres choix.
export function posts(r, ids) {
  const ops = ids.filter((id) => OPENERS.includes(id)), cs = ids.filter((id) => CARRIES.includes(id));
  const opener = ops.length && r() < 0.9 ? pickR(r, ops) : null;
  const pool = cs.length && r() < 0.88 ? cs : ids.filter((id) => id !== opener);
  return { ids, carry: pickR(r, pool), opener, style: r() < 0.5 ? 'atk' : 'def' };
}
export function randomTeam(r) {
  for (;;) {
    const ids = [pickR(r, CARRIES)]; if (r() < 0.85) ids.push(pickR(r, OPENERS));
    while (ids.length < 4) ids.push(pickR(r, POOL));
    if (valid(ids)) return posts(r, ids);
  }
}
export function mutate(r, g, other) {
  for (let t = 0; t < 50; t++) {
    let ids = [...g.ids];
    if (other && r() < 0.35) { const u = [...new Set([...g.ids, ...other.ids])]; ids = []; while (ids.length < 4) ids.push(u.splice(Math.floor(r() * u.length), 1)[0]); } else { const k = r() < 0.7 ? 1 : 2; for (let i = 0; i < k; i++) ids[Math.floor(r() * 4)] = pickR(r, POOL); }
    if (!valid(ids)) continue;
    const keep = r() < 0.6 && ids.includes(g.carry) && (!g.opener || ids.includes(g.opener));
    return keep ? { ids, carry: g.carry, opener: g.opener, style: r() < 0.2 ? (g.style === 'def' ? 'atk' : 'def') : g.style } : posts(r, ids);
  }
  return randomTeam(r);
}

// Modèle explicable : valeur = moyenne + apport de chaque ninja + apport de chaque paire (effets rétrécis vers 0 quand on a peu d'essais).
export class Synergy {
  constructor() { this.obs = new Map(); this.a = new Map(); this.p = new Map(); this.mu = 0; }
  add(g, y) { const k = keyOf(g), o = this.obs.get(k); if (!o || o.y < y) this.obs.set(k, { ids: [...g.ids].sort(), y }); }
  fit(l1 = 6, l2 = 5, it = 6) {
    const O = [...this.obs.values()]; if (!O.length) return;
    this.mu = mean(O.map((o) => o.y)); this.a.clear(); this.p.clear(); this.n = new Map();
    const pairs = O.map((o) => { const x = []; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) x.push(`${o.ids[i]}|${o.ids[j]}`); return x; });
    for (const o of O) for (const id of o.ids) this.n.set(id, (this.n.get(id) || 0) + 1);
    for (let t = 0; t < it; t++) {
      let s = new Map(), c = new Map();
      O.forEach((o, i) => { const f = this.mu + o.ids.reduce((x, id) => x + (this.a.get(id) || 0), 0) + pairs[i].reduce((x, k) => x + (this.p.get(k) || 0), 0); for (const id of o.ids) { s.set(id, (s.get(id) || 0) + o.y - f + (this.a.get(id) || 0)); c.set(id, (c.get(id) || 0) + 1); } });
      const na = new Map(); for (const [id, v] of s) na.set(id, 0.5 * (this.a.get(id) || 0) + 0.5 * v / (c.get(id) + l1)); this.a = na;
      s = new Map(); c = new Map();
      O.forEach((o, i) => { const f = this.mu + o.ids.reduce((x, id) => x + (this.a.get(id) || 0), 0) + pairs[i].reduce((x, k) => x + (this.p.get(k) || 0), 0); for (const k of pairs[i]) { s.set(k, (s.get(k) || 0) + o.y - f + (this.p.get(k) || 0)); c.set(k, (c.get(k) || 0) + 1); } });
      const np = new Map(); for (const [k, v] of s) np.set(k, 0.5 * (this.p.get(k) || 0) + 0.5 * v / (c.get(k) + l2)); this.p = np;
    }
  }
  predict(ids) { let v = this.mu; const s = [...ids].sort(); for (const id of s) v += this.a.get(id) || 0; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) v += this.p.get(`${s[i]}|${s[j]}`) || 0; return v; }
}

// Note d'un génome contre une liste pondérée d'adversaires [{ g, w }] ; `foes.combine` permet une autre note (tank).
const base = (x) => x.score;
export async function rate(pool, gs, foes, n, seed = 1, rules) {
  const W = foes.reduce((a, f) => a + f.w, 0);
  const res = await pool.map(gs.map((g) => [g, foes.map((f) => f.g), n, seed, rules]), Math.max(1, Math.min(8, Math.ceil(gs.length / 16))));
  return res.map((r) => ({ y: foes.combine ? foes.combine(r, foes) : r.reduce((a, x, i) => a + foes[i].w * base(x), 0) / W, r }));
}

// Meilleure réponse à un ensemble d'adversaires : tirages guidés par le modèle, puis sélection par paliers de précision.
export async function bestResponse(pool, foes, { gens = 12, size = 160, seed = 1, start = [], syn = new Synergy(), n = 4, keep = 24, log = null, ok = null } = {}) {
  const r = rng(seed), elite = new Map(), seen = new Set();
  const put = (g, y, N) => { const k = `${keyOf(g)}|${g.carry}|${g.opener}|${g.style}`; const e = elite.get(k); elite.set(k, { g, y, n: N, ...(e || {}), ...(e && e.n >= N ? {} : { y, n: N }) }); };
  for (let t = 0; t < gens; t++) {
    const E = [...elite.values()].sort((a, b) => b.y - a.y).slice(0, keep), cand = [];
    if (!t) cand.push(...start);
    let guard = 0;
    while (cand.length < size && guard++ < size * 40) {
      let best = null, bv = -1e9;
      for (let i = 0; i < (t < 2 ? 2 : 14); i++) {
        const u = r(), g = !E.length || u < 0.25 ? randomTeam(r) : mutate(r, pickR(r, E).g, pickR(r, E).g);
        if (ok && !ok(g)) continue;
        const v = syn.predict(g.ids) + 0.05 * (r() + r() - 1) * (t < gens - 2 ? 1.5 : 0.6);
        if (v > bv && !seen.has(`${keyOf(g)}|${g.carry}|${g.opener}|${g.style}`)) { bv = v; best = g; }
      }
      if (!best) continue;
      seen.add(`${keyOf(best)}|${best.carry}|${best.opener}|${best.style}`); cand.push(best);
    }
    const q = await rate(pool, cand, foes, n, seed * 100 + t);
    const o = cand.map((g, i) => ({ g, y: q[i].y })).sort((a, b) => b.y - a.y);
    for (const x of o) syn.add(x.g, x.y);
    const top = o.slice(0, Math.ceil(size / 6)), q2 = await rate(pool, top.map((x) => x.g), foes, n * 5, seed * 100 + 50 + t);
    top.forEach((x, i) => { put(x.g, q2[i].y, n * 5); syn.add(x.g, q2[i].y); });
    syn.fit();
    if (log) { const b = [...elite.values()].sort((a, c) => c.y - a.y)[0]; log(`gen ${t + 1}/${gens} : ${b.y.toFixed(3)} ${b.g.ids.join('/')}`); }
  }
  return { elite: [...elite.values()].sort((a, b) => b.y - a.y), syn };
}

// --- équipements : valeur mesurée de chaque palier de set à chaque poste, dans de vraies formations contre de vrais adversaires
const six = (a) => { const o = []; for (const [id, n] of a) for (let i = 0; i < n; i++) o.push(id); while (o.length < 6) o.push(null); return o; };
// Un même combat, deux lectures : ce que le stuff enlève à l'adversaire, ou ce qu'il garde à l'équipe.
export const STYLE = { atk: (x) => 0.4 * x.win + 0.3 * x.win * (1 - x.rounds / 20) + 0.3 * (1 - x.foe), def: (x) => 0.5 * x.win + 0.5 * x.own };
export async function gearTables(pool, teams, foes, n = 8, only = null) {
  const S = setsFor(TIER), out = {};
  for (const post of only || Object.keys(TYPICAL)) {
    const ctx = teams.filter((g) => ['main', ...g.ids].some((id) => postOf(g, id) === post)).slice(0, 12); if (!ctx.length) continue;
    const alt = [], T = TYPICAL[post];
    alt.push({ k: 'g0', gear: six([]), acc: T.acc }, { k: 'a0', gear: T.gear, acc: [null, null, null, null] });
    for (const s of S.gear) for (const c of [2, 4, 6]) alt.push({ k: `g|${s}|${c}`, gear: six([[s, c]]), acc: T.acc });
    for (const s of S.acc) { for (let i = 0; i < 4; i++) { const a = [null, null, null, null]; a[i] = s; alt.push({ k: `a|${s}|${i}`, gear: T.gear, acc: a }); } alt.push({ k: `a|${s}|full`, gear: T.gear, acc: [s, s, s, s] }); }
    const tasks = [];
    for (const a of alt) for (const g of ctx) { const id = ['main', ...g.ids].find((x) => postOf(g, x) === post); tasks.push([{ ...g, eq: { ...(g.eq || {}), [id]: { gear: a.gear, acc: a.acc } } }, foes.map((f) => f.g), n, 5]); }
    const res = await pool.map(tasks, 16);
    for (const style of ['atk', 'def']) {
    const v = {};
    alt.forEach((a, i) => { v[a.k] = mean(ctx.map((_, j) => mean(res[i * ctx.length + j].map(STYLE[style])))); });
    const G = {}, A = {};
    for (const s of S.gear) G[s] = [2, 4, 6].map((c) => v[`g|${s}|${c}`] - v.g0);
    for (const s of S.acc) { const p = [0, 1, 2, 3].map((i) => v[`a|${s}|${i}`] - v.a0); A[s] = { p, full: v[`a|${s}|full`] - v.a0 }; }
    (out[style] ||= {})[post] = { gear: G, acc: A };
    }
  }
  return out;
}
export function buildsFrom(t, k = 10, okGear = () => true, okAcc = () => true) { // meilleures combinaisons d'après la table (6, 4+2, 2+2+2 pièces ; 8 accessoires ou paires)
  const s = Object.keys(t.gear), g = [];
  const by2 = [...s].sort((a, b) => t.gear[b][0] - t.gear[a][0]).slice(0, 12), by4 = [...s].sort((a, b) => t.gear[b][1] - t.gear[a][1]).slice(0, 12);
  for (const a of s) g.push([t.gear[a][2], six([[a, 6]])]);
  for (const a of by4) for (const b of by2) if (a !== b) g.push([t.gear[a][1] + t.gear[b][0], six([[a, 4], [b, 2]])]);
  for (let i = 0; i < by2.length; i++) for (let j = i + 1; j < by2.length; j++) for (let l = j + 1; l < by2.length; l++) g.push([t.gear[by2[i]][0] + t.gear[by2[j]][0] + t.gear[by2[l]][0], six([[by2[i], 2], [by2[j], 2], [by2[l], 2]])]);
  const a = [], A = Object.keys(t.acc), bp = [0, 1, 2, 3].map((i) => [...A].sort((x, y) => t.acc[y].p[i] - t.acc[x].p[i]).slice(0, 4));
  for (const x of A) a.push([t.acc[x].full, [x, x, x, x]]);
  for (const w of bp[0]) for (const x of bp[1]) for (const y of bp[2]) for (const z of bp[3]) if (!(w === x && x === y && y === z)) a.push([t.acc[w].p[0] + t.acc[x].p[1] + t.acc[y].p[2] + t.acc[z].p[3], [w, x, y, z]]);
  const diverse = (l, m, ok) => { const o = [], c = {}; for (const [, x] of l.sort((p, q) => q[0] - p[0])) { if (!ok(x)) continue; const key = x[0]; if ((c[key] || 0) >= 3) continue; c[key] = (c[key] || 0) + 1; o.push(x); if (o.length >= m) break; } return o; };
  return { gear: diverse(g, k, okGear), acc: diverse(a, k, okAcc) };
}

// Réglage fin d'une formation : natures, équipement, éveils, rôles, un élément à la fois, tant que la note monte.
export async function refine(pool, g0, foes, B, { n = 24, passes = 2, seed = 9, margin = 0.006, fixed = {} } = {}) {
  let g = structuredClone(g0), f = build(g);
  g.nat ||= Object.fromEntries(f.members.filter((m) => m.id !== 'main').map((m) => [m.id, m.nature]));
  g.eq ||= {}; for (const m of f.members) g.eq[m.id] ||= { gear: m.gear, acc: m.acc };
  g.aw ||= {};
  let y = (await rate(pool, [g], foes, n * 2, seed))[0].y; const y0 = y, steps = [];
  const attempt = async (cands, what) => {
    if (!cands.length) return;
    const q = await rate(pool, cands.map((c) => c.g), foes, n, seed), o = cands.map((c, i) => ({ ...c, y: q[i].y })).sort((a, b) => b.y - a.y).slice(0, 3);
    const q2 = await rate(pool, [g, ...o.map((c) => c.g)], foes, n * 2, seed + 500);
    let b = 0; q2.forEach((x, i) => { if (x.y > q2[b].y) b = i; });
    if (b && q2[b].y > q2[0].y + margin) { steps.push(`${what} : ${o[b - 1].d} (+${(100 * (q2[b].y - q2[0].y)).toFixed(1)})`); g = o[b - 1].g; }
    y = q2[g === o[b - 1]?.g ? b : 0].y;
  };
  for (let p = 0; p < passes; p++) {
    const before = steps.length;
    const nats = rankNatures(build(g), 14).map((x) => x.nat); for (const x of ['water', 'fire', 'wind', 'thunder', 'earth']) nats.push(Object.fromEntries(g.ids.map((id) => [id, x])));
    for (const id of g.ids) for (const x of ['water', 'fire', 'wind', 'thunder', 'earth']) nats.push({ ...g.nat, [id]: x });
    await attempt(nats.map((nat) => ({ g: { ...g, nat }, d: Object.values(nat).join('/') })), 'natures');
    for (const id of ['main', ...g.ids]) {
      if (fixed[id]) continue;
      const post = postOf(g, id), tb = B[post]; if (!tb) continue;
      await attempt(tb.gear.map((gear) => ({ g: { ...g, eq: { ...g.eq, [id]: { ...g.eq[id], gear } } }, d: [...new Set(gear)].join('+') })), `équipement ${id}`);
      await attempt(tb.acc.map((acc) => ({ g: { ...g, eq: { ...g.eq, [id]: { ...g.eq[id], acc } } }, d: [...new Set(acc)].join('+') })), `accessoires ${id}`);
    }
    if (!p) {
      await attempt(g.ids.flatMap((id) => { const k = talentAwakenings(byId(id)).length; return Array.from({ length: k }, (_, l) => ({ g: { ...g, aw: { ...g.aw, [id]: l } }, d: `${id} éveil ${l}` })); }), 'éveils');
      await attempt(g.ids.filter((id) => id !== g.opener && id !== g.carry).map((id) => ({ g: { ...g, carry: id, eq: { ...g.eq, [id]: g.eq[g.carry], [g.carry]: g.eq[id] } }, d: id })), 'dealer');
    }
    if (steps.length === before) break;
  }
  return { g, y, y0, steps };
}

// Équilibre d'un jeu à somme nulle : part de chaque formation dans un méta où personne n'a intérêt à changer.
export function nash(M, it = 60000) {
  const n = M.length, c = new Float64Array(n), u = new Float64Array(n); let k = 0;
  for (let t = 0; t < it; t++) { c[k]++; for (let i = 0; i < n; i++) u[i] += M[i][k] - 0.5; let b = 0; for (let i = 1; i < n; i++) if (u[i] > u[b]) b = i; k = b; }
  return Array.from(c, (x) => x / it);
}
export async function matrix(pool, gs, n = 60, seed = 77, rules) {
  const t = []; for (let i = 0; i < gs.length; i++) t.push([gs[i], gs.slice(i + 1), n, seed + i, rules]);
  const res = await pool.map(t, 1), W = gs.map(() => gs.map(() => 0.5)), D = gs.map(() => gs.map(() => null));
  gs.forEach((_, i) => res[i].forEach((x, k) => { const j = i + 1 + k; W[i][j] = x.win; W[j][i] = 1 - x.win; D[i][j] = x; D[j][i] = { win: 1 - x.win, slow: 1 - x.fast, fast: 1 - x.slow, first: 1 - x.first, rounds: x.rounds, margin: -x.margin, quick: x.foeQuick, winRounds: x.foeWinRounds }; }));
  return { W, D };
}
