// Optimisation « tenir » de l'anti-CC du joueur (Madara Moon, Sarada, Sesshomaru, Kakashi Kamui) :
// objectif = survie (victoire = durée max) et moins de tours passés sous contrôle, pas la victoire.
import { readFileSync, writeFileSync } from 'node:fs';
import { optimize, stopWorkers } from '../../tools/meta/pipeline/lib.mjs';
import { simulate } from '../../engine.js';
import { toTeam, RULES } from '../../tools/meta/common.mjs';
const D = new URL('.', import.meta.url).pathname, L = D + '../ligue/';
const opt8 = JSON.parse(readFileSync(L + 'opt8.json')), order = JSON.parse(readFileSync(L + 'ligue-finale.json')).order;
const six = (s) => Array(6).fill(s), four = (s) => Array(4).fill(s);
const IDS = ['sesshomaru', 'naruto-six-tails-mode', 'xmas-rin', 'sakura-tsunade'];
const joueurCC = { name: 'Joueur CC (Naruto Rin T&S Sesho)', v: null, a: IDS.slice(0, 2), s: IDS.slice(2), mainType: 'physical',
  nat: Object.fromEntries(IDS.map((i) => [i, 'earth'])), aw: Object.fromEntries(IDS.map((i) => [i, 1])),
  eq: { main: { gear: six('gear-butterfly'), acc: four('acc-crystalys') }, sesshomaru: { gear: six('gear-moonlit'), acc: four('acc-radiance') },
    'naruto-six-tails-mode': { gear: ['gear-arcane', 'gear-arcane', 'gear-moonlit', 'gear-moonlit', 'gear-arcane', 'gear-arcane'], acc: four('acc-tarrasque') },
    'xmas-rin': { gear: six('gear-susano'), acc: four('acc-crystalys') }, 'sakura-tsunade': { gear: six('gear-sakura'), acc: four('acc-warlord') } } };
const opps = [joueurCC]; // demandé par le joueur : uniquement contre sa team CC
const base = { name: 'Anti-CC joueur', v: null, a: ['sesshomaru', 'kakashi-kamui'], s: ['madara-moon-eyes', 'uchiha-sarada'], mainType: 'physical',
  nat: { sesshomaru: 'earth', 'kakashi-kamui': 'earth', 'madara-moon-eyes': 'earth', 'uchiha-sarada': 'earth' }, aw: { sesshomaru: 2 },
  eq: { main: { gear: six('gear-pain'), acc: four('acc-flamvell') }, sesshomaru: { gear: six('gear-izanami'), acc: four('acc-warlord') },
    'kakashi-kamui': { gear: six('gear-legendary'), acc: four('acc-moonlit') }, 'madara-moon-eyes': { gear: six('gear-izanami'), acc: four('acc-izanami') },
    'uchiha-sarada': { gear: ['gear-black-feather', 'gear-black-feather', 'gear-infernity', 'gear-infernity', 'gear-infernity', 'gear-infernity'], acc: four('acc-sakura') } } };
function report(g, label) {
  const lines = [`### ${label}`];
  let W = 0, Rd = 0, T = 0, C = 0, N = 0;
  for (const o of opps) {
    let w = 0, rd = 0, t = 0, c = 0; const n = 400;
    for (let i = 0; i < n; i++) { const f = i % 2 === 0, me = f ? 0 : 1;
      const r = f ? simulate(toTeam(g, 'A'), toTeam(o, 'B'), { seed: 9000 + i, log: false, rules: RULES }) : simulate(toTeam(o, 'A'), toTeam(g, 'B'), { seed: 9000 + i, log: false, rules: RULES });
      w += r.winner === me ? 1 : r.winner == null ? 0.5 : 0; rd += r.rounds;
      for (const u of r.units) if (u.team === me) { t += u.turns; c += u.ccTurns; } }
    lines.push(`- ${o.name} : victoires ${(100 * w / n).toFixed(0)} %, rounds ${(rd / n).toFixed(1)}, tours sous contrôle ${(100 * c / t).toFixed(0)} %`);
    W += w / n; Rd += rd / n; T += t; C += c; N++;
  }
  lines.push(`- **Moyenne** : victoires ${(100 * W / N).toFixed(1)} %, rounds ${(Rd / N).toFixed(2)}, tours sous contrôle ${(100 * C / T).toFixed(1)} %`);
  return lines.join('\n');
}
const start = process.env.START ? JSON.parse(readFileSync(process.env.START)) : base;
const before = report(start, 'Départ (stuff donné)');
console.log(before);
const r = await optimize(start, opps, { n: 60, passes: 2, seed: 5555, metric: 'tank', log: console.log });
await stopWorkers();
const after = report(r.g, 'Après optimisation « tenir »');
console.log(after);
writeFileSync(D + 'anticc-opt.json', JSON.stringify(r.g, null, 1));
writeFileSync(D + 'RESULTAT.md', `# Anti-CC du joueur — optimisation « tenir »\n\nScore = ½ survie (victoire = 20 rounds) + ½ (1 − part des tours sous contrôle), contre la team CC du joueur (Naruto 6 queues, Xmas Rin, T&S, Sesshomaru) uniquement.\n\n${before}\n\n${after}\n\nStuff : anticc-opt.json\n`);
