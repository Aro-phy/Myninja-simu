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
const v2 = structuredClone(v);
v2.eq['uchiha-sarada'] = { gear: six('gear-infernity'), acc: four('acc-crystalys') }; v2.eq['kakashi-kamui'].gear = six('gear-vylon');
console.log('final   :', ev(fin)); console.log('variante:', ev(v)); console.log('variante 2 (Sarada Infernity/Crystalys, Kakashi Vylon):', ev(v2));
writeFileSync(D + 'anticc-variante-joueur.json', JSON.stringify(v, null, 1));
writeFileSync(D + 'anticc-variante-joueur-2.json', JSON.stringify(v2, null, 1));
// Sarada juste plus rapide que la Rin adverse (+5 % sur sa vitesse de combat)
{ const tt = toTeam; const fast = (g) => { const T = tt(g, 'X'); return { ...T, members: T.members.map((m) => m.ninja.id === 'uchiha-sarada' ? { ...m, stats: { ...m.stats, speed: m.stats.speed * 1.05 } } : m) }; };
  let w = 0, rd = 0, t = 0, c = 0; const n = 400;
  for (let i = 0; i < n; i++) { const f = i % 2 === 0, me = f ? 0 : 1;
    const r = f ? simulate(fast(v2), toTeam(joueurCC, 'B'), { seed: 9000 + i, log: false, rules: RULES }) : simulate(toTeam(joueurCC, 'A'), fast(v2), { seed: 9000 + i, log: false, rules: RULES });
    w += r.winner === me ? 1 : r.winner == null ? 0.5 : 0; rd += r.rounds; for (const u of r.units) if (u.team === me) { t += u.turns; c += u.ccTurns; } }
  console.log(`variante 2 + Sarada plus rapide que Rin : victoires ${(100 * w / n).toFixed(1)} %, rounds ${(rd / n).toFixed(1)}, tours sous contrôle ${(100 * c / t).toFixed(1)} %`); }
