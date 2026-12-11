import { readFileSync } from 'node:fs';
const R = '/home/user/myninja-simu/';
const { rates, ACC, stopWorkers } = await import(R + 'tools/meta/pipeline/lib.mjs');
const opps = JSON.parse(readFileSync(R + 'runs/ligue/opt8.json'));
const order = JSON.parse(readFileSync(R + 'runs/ligue/ligue-finale.json')).order;
const fin = order.map((i) => opps[i]);
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const six = (s) => Array(6).fill(s), four = (s) => Array(4).fill(s);
function make(mid, awS) {
  return {
    v: null, a: ['sesshomaru', 'naruto-six-tails-mode'], s: ['xmas-rin', 'sakura-tsunade'], mainType: 'physical',
    nat: { sesshomaru: 'earth', 'naruto-six-tails-mode': 'thunder', 'xmas-rin': 'thunder', 'sakura-tsunade': 'earth' },
    aw: { sesshomaru: awS, 'naruto-six-tails-mode': 1, 'xmas-rin': 1, 'sakura-tsunade': 1 },
    eq: {
      main: { gear: six('gear-butterfly'), acc: four('acc-crystalys') },
      sesshomaru: { gear: six('gear-moonlit'), acc: four('acc-tarrasque') },
      'naruto-six-tails-mode': { gear: ['gear-arcane', 'gear-arcane', mid, mid, 'gear-arcane', 'gear-arcane'], acc: four('acc-tarrasque') },
      'xmas-rin': { gear: six('gear-susano'), acc: four('acc-crystalys') },
      'sakura-tsunade': { gear: six('gear-sakura'), acc: four('acc-warlord') },
    },
  };
}
const N = 40, SEED = 5151;
async function optAcc(g) {
  const sc = async (acc) => { const c = structuredClone(g); c.eq.sesshomaru.acc = acc; return mean(await rates(c, fin, N, SEED)); };
  const full = [];
  for (const s of ACC) full.push([await sc(four(s)), s]);
  full.sort((a, b) => b[0] - a[0]);
  let best = four(full[0][1]), bs = full[0][0];
  const top = full.slice(0, 8).map((x) => x[1]);
  for (let pass = 0; pass < 2; pass++) for (let p = 0; p < 4; p++) for (const s of top) {
    const a = [...best]; a[p] = s; const v = await sc(a); if (v > bs + 0.002) { bs = v; best = a; }
  }
  g.eq.sesshomaru.acc = best; return g;
}
for (const [label, mid] of [['moonlit', 'gear-moonlit'], ['amegakure', 'gear-amegakure']]) for (const aw of [1, 2]) {
  const g = await optAcc(make(mid, aw));
  const r = await rates(g, fin, 200, 777);
  console.log(`Naruto 4 Arcane + 2 ${label}, Sesho éveil ${aw} | acc Sesho ${g.eq.sesshomaru.acc.join(',')} | moy ${(100 * mean(r)).toFixed(1)} % |`, fin.map((f, i) => `${f.name} ${(100 * r[i]).toFixed(0)}`).join(' '));
}
await stopWorkers();
