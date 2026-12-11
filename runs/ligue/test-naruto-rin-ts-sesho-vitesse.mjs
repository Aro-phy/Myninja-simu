import { readFileSync } from 'node:fs';
const R = '/home/user/myninja-simu/';
const { simulate } = await import(R + 'engine.js');
const { toTeam, RULES } = await import(R + 'tools/meta/common.mjs');
const opps = JSON.parse(readFileSync(R + 'runs/ligue/opt8.json'));
const six = (s) => Array(6).fill(s), four = (s) => Array(4).fill(s);
const IDS = ['sesshomaru', 'naruto-six-tails-mode', 'xmas-rin', 'sakura-tsunade'];
const me = { v: null, a: IDS.slice(0, 2), s: IDS.slice(2), mainType: 'physical', nat: Object.fromEntries(IDS.map((i) => [i, 'earth'])), aw: Object.fromEntries(IDS.map((i) => [i, 1])),
  eq: { main: { gear: six('gear-butterfly'), acc: four('acc-crystalys') }, sesshomaru: { gear: six('gear-moonlit'), acc: four('acc-radiance') },
    'naruto-six-tails-mode': { gear: ['gear-arcane', 'gear-arcane', 'gear-moonlit', 'gear-moonlit', 'gear-arcane', 'gear-arcane'], acc: four('acc-tarrasque') },
    'xmas-rin': { gear: six('gear-susano'), acc: four('acc-crystalys') }, 'sakura-tsunade': { gear: six('gear-sakura'), acc: four('acc-warlord') } } };
for (const n of ['E4', 'E3']) {
  const r = simulate(toTeam(me, 'MOI'), toTeam(opps.find((o) => o.name === n), n), { seed: 1, rules: RULES });
  console.log(n, r.log.filter((l) => /Tour de/.test(l.text || l.msg || l)).slice(0, 10).map((l) => l.text || l.msg || l).join('\n'));
}
const { mulberry32 } = await import(R + 'engine.js');
const order = JSON.parse(readFileSync(R + 'runs/ligue/ligue-finale.json')).order;
const fin = order.map((i) => opps[i]);
for (const bump of [0, 0.005, 0.01, 0.02, 0.035]) {
  const A0 = toTeam(me, 'A');
  const A = { ...A0, members: A0.members.map((m) => m.ninja.id === 'xmas-rin' ? { ...m, stats: { ...m.stats, speed: m.stats.speed * (1 + bump) } } : m) };
  const res = fin.map((p, j) => { const B0 = toTeam(p, 'B'); let w = 0; const n = 200, seed = 777;
    for (let i = 0; i < n; i++) { const s = seed + j * 1000 + i, jit = 0.03 * (2 * mulberry32(s * 7 + 1)() - 1);
      const B = { ...B0, members: B0.members.map((m) => ({ ...m, stats: { ...m.stats, speed: m.stats.speed * (1 + jit) } })) };
      const f = i % 2 === 0; const r = f ? simulate(A, B, { seed: s, log: false, rules: RULES }) : simulate(B, A, { seed: s, log: false, rules: RULES });
      w += r.winner === (f ? 0 : 1) ? 1 : r.winner == null ? 0.5 : 0; } return w / n; });
  console.log(`+${(bump * 100).toFixed(1)} %`, (100 * res.reduce((a, b) => a + b) / res.length).toFixed(1), fin.map((f, i) => `${f.name} ${(100 * res[i]).toFixed(0)}`).join(' '));
}
