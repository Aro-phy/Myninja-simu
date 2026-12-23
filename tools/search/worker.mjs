import { parentPort } from 'node:worker_threads';
import { engineTeam, judge, setBuilds } from './lib.mjs';
parentPort.on('message', (m) => {
  if (m.builds) { setBuilds(m.builds); parentPort.postMessage('ok'); return; }
  parentPort.postMessage(m.tasks.map(([A, Bs, n, seed, rules]) => { const a = engineTeam(A); return Bs.map((B, i) => judge(a, engineTeam(B), n, seed + i * 97, rules)); }));
});
