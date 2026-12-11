// Évalue l'anti-CC final avec les changements du joueur : main accessoires Sand Burial, Madara Moon équipement Izanami.
import { readFileSync, writeFileSync } from 'node:fs';
import { simulate } from '../../engine.js';
import { toTeam, RULES } from '../../tools/meta/common.mjs';
const D = new URL('.', import.meta.url).pathname;
const src = readFileSync(D + 'opt-anticc.mjs', 'utf8');
const six = (s) => Array(6).fill(s), four = (s) => Array(4).fill(s);
const joueurCC = new Function('six', 'four', src.match(/const IDS[\s\S]*?\} \} \};\n/)[0] + 'return joueurCC;')(six, four);
const fin = JSON.parse(readFileSync(D + 'anticc-opt.json'));
const v = structuredClone(fin);
v.eq.main.acc = four('acc-sand-burial'); v.eq['madara-moon-eyes'].gear = six('gear-izanami');
function ev(g) { let w = 0, rd = 0, t = 0, c = 0; const n = 400;
  for (let i = 0; i < n; i++) { const f = i % 2 === 0, me = f ? 0 : 1;
    const r = f ? simulate(toTeam(g, 'A'), toTeam(joueurCC, 'B'), { seed: 9000 + i, log: false, rules: RULES }) : simulate(toTeam(joueurCC, 'A'), toTeam(g, 'B'), { seed: 9000 + i, log: false, rules: RULES });
    w += r.winner === me ? 1 : r.winner == null ? 0.5 : 0; rd += r.rounds; for (const u of r.units) if (u.team === me) { t += u.turns; c += u.ccTurns; } }
  return `victoires ${(100 * w / n).toFixed(1)} %, rounds ${(rd / n).toFixed(1)}, tours sous contrôle ${(100 * c / t).toFixed(1)} %`; }
console.log('final   :', ev(fin)); console.log('variante:', ev(v));
writeFileSync(D + 'anticc-variante-joueur.json', JSON.stringify(v, null, 1));
