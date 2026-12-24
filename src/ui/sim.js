// Calculs demandés par l'interface. Exécuté dans un worker, ou dans la page si les workers sont refusés.
import { createMatch } from '../engine/engine.js';
import { toEngine } from '../core/formation.js';
import { addNinja } from '../data/index.js';

export function job(m) {
  for (const c of m.customs || []) addNinja(c);
  if (m.type === 'series') { const x = createMatch(toEngine(m.A), toEngine(m.B), m.rules); return { ...x.series(m.n, m.seed || 1), sheet: x.sheet(), floor: x.rules.finalFloor }; }
  if (m.type === 'fight') { // un combat complet ; `want` : gagnant souhaité, sinon le combat le plus représentatif
    const x = createMatch(toEngine(m.A), toEngine(m.B), m.rules); let seed = m.seed || 1;
    if (m.want != null) for (let i = 0; i < 400; i++) if (x.run(m.seed + i).winner === m.want) { seed = m.seed + i; break; }
    return { ...x.run(seed, true), seed };
  }
  if (m.type === 'rank') { // note de chaque variante contre chaque adversaire
    const foes = m.foes.map(toEngine);
    return m.variants.map((v) => { const a = toEngine(v); let win = 0, hp = 0, rounds = 0; for (const f of foes) { const s = createMatch(a, f, m.rules).series(m.n, m.seed || 1); win += (s.wins[0] + s.draws / 2) / m.n; hp += (s.hpLeft[0] - s.hpLeft[1]) / m.n; rounds += s.rounds / m.n; } const k = foes.length; return { win: win / k, margin: hp / k, rounds: rounds / k, score: (0.8 * win + 0.1 * win * (1 - rounds / k / 20) + 0.05 * (hp + k)) / k }; });
  }
  throw new Error(`Calcul inconnu : ${m.type}`);
}
