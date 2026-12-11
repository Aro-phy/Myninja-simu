import { parentPort } from 'node:worker_threads';
import { simulate, mulberry32 } from '../../../engine.js';
import { toTeam, RULES } from '../common.mjs';
parentPort.on('message', ({ id, cand, pool, n, seed }) => {
  try { const A = toTeam(cand, 'A');
    const rates = pool.map((p, j) => { const B0 = toTeam(p, 'B'); let w = 0;
      for (let i = 0; i < n; i++) { const s = seed + j * 1000 + i, jit = 0.03 * (2 * mulberry32(s * 7 + 1)() - 1);
        const B = { ...B0, members: B0.members.map((m) => ({ ...m, stats: { ...m.stats, speed: m.stats.speed * (1 + jit) } })) };
        const f = i % 2 === 0; const r = f ? simulate(A, B, { seed: s, log: false, rules: RULES }) : simulate(B, A, { seed: s, log: false, rules: RULES });
        w += r.winner === (f ? 0 : 1) ? 1 : r.winner == null ? 0.5 : 0; } return w / n; });
    parentPort.postMessage({ id, rates });
  } catch (e) { parentPort.postMessage({ id, error: String(e && e.stack || e) }); }
});
