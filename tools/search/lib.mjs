// Briques de la recherche : fabriquer une formation d'un palier, l'évaluer, paralléliser.
import { Worker } from 'node:worker_threads';
import os from 'node:os';
import { NINJAS, GEAR, ACC, ninjaById } from '../../src/data/index.js';
import { toEngine } from '../../src/core/formation.js';
import { tierStats } from '../../src/core/tiers.js';
import { rankNatures } from '../../src/core/natures.js';
import { talentAwakenings } from '../../src/engine/kit.js';
import { STATUSES } from '../../src/engine/statuses.js';
import { createMatch } from '../../src/engine/engine.js';

export const TIER = process.env.TIER || 'T3';
export const byId = (id) => ninjaById.get(id);
// Ninjas jouables à ce niveau : carte récente (les vieilles cartes ont dix fois moins de stats).
export const POOL = NINJAS.filter((n) => !n.isMain && n.card && Math.max(n.card[0], n.card[1]) >= 34000).map((n) => n.id);

export function ccPower(n) { // chance × cibles des contrôles de la spéciale
  let v = 0;
  const w = (e, c) => {
    if (e.oneOf) { for (const g of e.oneOf) for (const x of g) w(x, (e.chance ?? c) / e.oneOf.length); return; }
    if (e.status && STATUSES[e.status].type === 'cc') v += (e.chance ?? c) / 100 * (e.to === 'enemies' ? 5 : e.to?.pick === 'random' ? (Array.isArray(e.to.count) ? e.to.count[0] : e.to.count || 1) : 1.6);
  };
  for (const e of n.special?.effects || []) w(e, 100);
  return v;
}
export const OPENERS = POOL.filter((id) => byId(id).role === 'supporter' && ccPower(byId(id)) >= 1.5);
export const CARRIES = POOL.filter((id) => byId(id).role !== 'supporter');

// Équipement disponible par palier (règle des joueurs) : améliorés de T1 à T3, accessoires jamais améliorés, Warlord selon le palier.
export function setsFor(tier) {
  const up = tier !== 'T4', ids = new Set(GEAR.map((g) => g.id));
  return {
    gear: GEAR.map((g) => g.id).filter((id) => (id.startsWith('gear-warlord') ? id === (tier === 'T1' ? 'gear-warlord-r5' : 'gear-warlord') : id.endsWith('-up') ? up : !(up && ids.has(`${id}-up`)))),
    acc: ACC.map((g) => g.id).filter((id) => (id.startsWith('acc-warlord') ? id === (tier === 'T1' ? 'acc-warlord-r2' : 'acc-warlord') : !id.endsWith('-up'))),
  };
}
const R = (n, x) => Array(n).fill(x);
// Équipement courant par poste : point de départ, et stuff supposé des adversaires dont on ne connaît pas le stuff.
export const TYPICAL = {
  main: { gear: R(6, 'gear-meka'), acc: ['acc-moonlit', 'acc-sakura', 'acc-sakura', 'acc-sand-burial'] },
  carry: { gear: [...R(4, 'gear-arcane'), ...R(2, 'gear-moonlit')], acc: R(4, 'acc-warlord') },
  opener: { gear: R(6, 'gear-infernity'), acc: R(4, 'acc-crystalys') },
  vanguard: { gear: ['gear-amenohoko', 'gear-amenohoko', 'gear-uchiha', 'gear-uchiha', 'gear-sunagakure', 'gear-sunagakure'], acc: ['acc-guren', 'acc-sand-burial', 'acc-moonlit', 'acc-moonlit'] },
  assaulter: { gear: R(6, 'gear-vylon'), acc: ['acc-arcane', 'acc-moonlit', 'acc-izanami', 'acc-arcane'] },
  supporter: { gear: R(6, 'gear-vylon'), acc: ['acc-warlord', 'acc-mekansm', 'acc-guard', 'acc-arcane'] },
};
// Génome : { ids, carry, opener, eq: { id: { gear, acc } }, nat, aw } → formation complète avec stats du palier.
export const postOf = (g, id) => (id === 'main' ? 'main' : id === g.carry ? 'carry' : id === g.opener ? 'opener' : byId(id).role);
// Équipement mesuré : un jeu offensif (atk) et un jeu défensif (def) par poste. Le style est un gène de la formation.
const cache = new Map();
let BUILDS = { atk: TYPICAL, def: TYPICAL };
export const setBuilds = (b) => { BUILDS = b; cache.clear(); }; // les formations déjà traduites portaient l'ancien stuff
// Règles de la recherche, ex. RULES='{"finalFloor":25}'.
const RULES = JSON.parse(process.env.RULES || '{}');
export function build(g, tier = TIER) {
  if (g.members) return g; // formation réelle
  const pos = { vanguard: 0, assaulter: 1, supporter: 0 };
  const f = { name: g.name || g.ids.map((id) => byId(id).name).join(' / '), carry: g.carry, opener: g.opener, members: [] };
  for (const id of ['main', ...g.ids]) {
    const post = postOf(g, id), e = g.eq?.[id] || (id === 'xmas-rin' ? { gear: R(6, tier === 'T4' ? 'gear-susano' : 'gear-susano-up'), acc: R(4, 'acc-crystalys') } : BUILDS[g.style || 'atk'][post]);
    const m = { id, pos: id === 'main' ? 0 : pos[byId(id).role]++, natureLevel: 3, awakening: g.aw?.[id] ?? talentAwakenings(byId(id)).length, gear: e.gear, acc: e.acc };
    m.stats = tierStats(m, post, tier); f.members.push(m);
  }
  const nat = g.nat || rankNatures(f, 1)[0].nat;
  for (const m of f.members) m.nature = m.id === 'main' ? 'none' : nat[m.id];
  return f;
}
// À investissement égal, la vitesse vient de la carte, du stuff et des talents : elle ne se neutralise pas.
// Reste une petite marge entre deux joueurs (jades, agilité), assez pour départager un miroir dans les deux sens.
const SPREAD = [0.965, 0.99, 1.01, 1.035];
export function judge(A, B, n = 16, seed = 1, rules) {
  const m = createMatch(A, B, { ...RULES, ...rules }), k = Math.max(1, Math.round(n / 4));
  const r = { win: 0, margin: 0, own: 0, foe: 0, rounds: 0, slow: 0, fast: 0, slowRounds: 0, first: 0, quick: 0, winRounds: 0, foeQuick: 0, foeWinRounds: 0 };
  SPREAD.forEach((h, j) => {
    m.setSpeed(0, h);
    const s = m.series(k, seed + 1000 * j), w = (s.wins[0] + s.draws / 2) / k;
    r.win += w / 4; r.quick += s.quick[0] / k / 4; r.winRounds += s.winRounds[0] / k / 4; r.foeQuick += s.quick[1] / k / 4; r.foeWinRounds += s.winRounds[1] / k / 4; r.margin += (s.hpLeft[0] - s.hpLeft[1]) / k / 4; r.own += s.hpLeft[0] / k / 4; r.foe += s.hpLeft[1] / k / 4; r.rounds += s.rounds / k / 4; r.first += s.first[0] / k / 4;
    if (j < 2) { r.slow += w / 2; r.slowRounds += s.rounds / k / 2; } else r.fast += w / 2;
  });
  // Gagner d'abord, gagner vite ensuite ; les PV restants ne servent qu'à départager deux formations qui perdent.
  r.score = 0.8 * r.win + 0.1 * r.win * (1 - r.rounds / 20) + 0.1 * (r.margin + 1) / 2;
  return r;
}
export const engineTeam = (g) => { const k = JSON.stringify(g.members ? g.name : g); let t = cache.get(k); if (!t) { if (cache.size > 4000) cache.clear(); t = toEngine(build(g)); cache.set(k, t); } return t; };

// --- parallélisme : chaque tâche = [génome A, liste de génomes B, combats, graine, règles] → liste de résultats
export class Pool {
  constructor(n = os.cpus().length) { this.w = Array.from({ length: n }, () => new Worker(new URL('./worker.mjs', import.meta.url))); this.q = []; this.idle = [...this.w]; for (const w of this.w) w.on('message', (m) => { const t = w.task; if (!t) return; w.task = null; this.idle.push(w); this.next(); t.res(m); }); }
  next() { while (this.idle.length && this.q.length) { const w = this.idle.pop(); w.task = this.q.shift(); w.postMessage(w.task.msg); } }
  send(msg) { return new Promise((res) => { this.q.push({ msg, res }); this.next(); }); }
  async map(tasks, chunk = 8) { const out = []; for (let i = 0; i < tasks.length; i += chunk) out.push(this.send({ tasks: tasks.slice(i, i + chunk) })); return (await Promise.all(out)).flat(); }
  async builds(b) { setBuilds(b); await Promise.all(this.w.map((w) => new Promise((res) => { w.once('message', res); w.postMessage({ builds: b, silent: true }); }))); }
  close() { return Promise.all(this.w.map((w) => w.terminate())); }
}
export const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
