// File de calcul : répartit les tâches entre plusieurs workers et retombe sur la page si le navigateur les refuse.
import { job } from './sim.js';
import { state } from './store.js';
const N = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 2) - 1));
let workers = null, inline = false, id = 0;
const wait = new Map(), queue = [];
function start() {
  workers = [];
  try { for (let i = 0; i < N; i++) { const w = new Worker(new URL('./sim-worker.js', import.meta.url), { type: 'module' }); w.free = false; w.onmessage = ({ data }) => { if (!data.ready) { const p = wait.get(data.id); wait.delete(data.id); if (p) (data.err ? p.rej(new Error(data.err)) : p.res(data.r)); } w.free = true; w.cur = null; pump(); }; w.onerror = () => fallback(); workers.push(w); } setTimeout(() => { if (!inline && workers.every((w) => !w.free && !w.cur)) fallback(); }, 6000); } catch { fallback(); }
}
function fallback() { if (inline) return; inline = true; const lost = workers.map((w) => w.cur).filter(Boolean); workers.forEach((w) => w.terminate()); workers = []; queue.unshift(...lost); pump(); }
let busy = false;
function pump() {
  if (inline) { if (busy || !queue.length) return; busy = true; setTimeout(() => { const m = queue.shift(), p = wait.get(m.id); wait.delete(m.id); busy = false; if (p) { try { p.res(job(m)); } catch (e) { p.rej(e); } } pump(); }); return; }
  for (const w of workers) if (w.free && queue.length) { const m = queue.shift(); if (!wait.has(m.id)) { pump(); return; } w.free = false; w.cur = m; w.postMessage(m); }
}
// Retire de la file les calculs d'une famille devenus inutiles.
function cancel(tag) { for (let i = queue.length - 1; i >= 0; i--) if (queue[i].tag === tag) { wait.delete(queue[i].id); queue.splice(i, 1); } }
export function compute(m, tag = null, replace = true) {
  if (!workers) start();
  const x = { ...m, id: ++id, rules: m.rules || state.rules, customs: state.customs };
  if (tag && replace) cancel(tag);
  x.tag = tag;
  return new Promise((res, rej) => { wait.set(x.id, { res, rej }); queue.push(x); pump(); });
}
// Classe des variantes : quelques combats pour toutes, puis beaucoup pour les meilleures. `live()` faux : on s'arrête.
export async function rank(variants, foes, { n = 16, final = 240, keep = 14, onStep = () => {}, live = () => true } = {}) {
  cancel('rank');
  const run = async (list, k, seed) => { const out = Array(list.length), size = Math.max(1, Math.min(12, Math.ceil(list.length / (N * 3)))); let done = 0; const p = []; for (let i = 0; i < list.length; i += size) p.push(compute({ type: 'rank', variants: list.slice(i, i + size).map((v) => v.f || v), foes, n: k, seed }, 'rank', false).then((r) => { r.forEach((x, j) => { out[i + j] = x; }); done += r.length; onStep(done, list.length, k); })); await Promise.all(p); return out; };
  const a = await run(variants, n, 1); if (!live()) return [];
  const best = a.map((r, i) => [r.score, i]).sort((x, y) => y[0] - x[0]).slice(0, keep).map((x) => x[1]);
  const b = await run(best.map((i) => variants[i]), final, 5000); if (!live()) return [];
  return b.map((r, k) => ({ ...r, i: best[k] })).sort((x, y) => y.score - x.score);
}
