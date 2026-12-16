import { parentPort } from 'node:worker_threads';
import { simulate, mulberry32 } from '../../../engine.js';
import { toTeam, RULES, tourneyPair, tourneyScore } from '../common.mjs';
import { features } from './classify.mjs';
const RULES_MAX = 20;
parentPort.on('message', ({ id, cand, pool, n, seed, metric, job }) => {
  try {
    if (job === 'features') { parentPort.postMessage({ id, rates: features(cand, pool, n) }); return; } const A = toTeam(cand, 'A');
    const rates = pool.map((p, j) => { const B0 = toTeam(p, 'B'); let w = 0;
      for (let i = 0; i < n; i++) { const s = seed + j * 1000 + i, jit = 0;
        const B = { ...B0, members: B0.members.map((m) => ({ ...m, stats: { ...m.stats, speed: m.stats.speed * (1 + jit) } })) };
        const f = i % 2 === 0; const [A1, B1] = tourneyPair(A, B, i >> 1); const r = f ? simulate(A1, B1, { seed: s, log: false, rules: RULES }) : simulate(B1, A1, { seed: s, log: false, rules: RULES });
        const me = f ? 0 : 1, won = r.winner === me;
        if (metric === 'tank') { // tenir : survie (victoire = durée max) et part des tours passés sous contrôle
          const mine = r.units.filter((u) => u.team === me), t = mine.reduce((a, u) => a + u.turns, 0), c = mine.reduce((a, u) => a + u.ccTurns, 0);
          w += 0.5 * (won ? 1 : r.rounds / RULES_MAX) + 0.5 * (1 - (t ? c / t : 1));
        } else w += won ? 1 : r.winner == null ? 0.5 : 0; } return metric === 'tank' ? w / n : tourneyScore(A, B0, w / n); });
    parentPort.postMessage({ id, rates });
  } catch (e) { parentPort.postMessage({ id, error: String(e && e.stack || e) }); }
});
