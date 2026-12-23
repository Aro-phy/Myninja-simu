// Compare la lecture automatique des fiches aux fiches vérifiées à la main. SHEETS=/chemin/texte node tools/check-parser.mjs [détail]
import { readFileSync } from 'node:fs';
import { NINJAS } from '../src/data/index.js';
import { parseSheet } from '../src/core/parse-sheet.js';
const t = readFileSync(process.env.SHEETS || '/mnt/project-files/sources/nwo-ninjas-threads-2026-12-17.txt', 'utf8');
const secs = Object.fromEntries(t.split(/^### /m).slice(1).map((s) => { const i = s.indexOf('\n'); return [s.slice(0, i).trim(), s.slice(i + 1).split('====')[0].trim()]; }));
const flat = (n) => { const o = []; const w = (x) => { if (Array.isArray(x)) return x.forEach(w); if (!x || typeof x !== 'object') return; if (x.stat) o.push(`${x.stat}:${x.value}`); if (x.status) o.push(`s:${x.status}`); if (x.immune) x.immune.forEach((i) => o.push(`i:${i}`)); for (const k of ['heal', 'penetration', 'fury', 'cleanse', 'reflect']) if (typeof x[k] !== 'object' && x[k] !== undefined) o.push(`${k}:${x[k]}`); if (x.dot) o.push(`dot:${x.dot.pct}`); if (x.pct) o.push(`hit:${x.pct}`); Object.values(x).forEach(w); }; w([n.talents, n.awakenings, n.special, n.normal]); return o; };
let tot = 0, hit = 0, extra = 0, unk = 0, lines = 0, full = 0, c = 0; const U = {};
for (const n of NINJAS) {
  const s = secs[n.alt] || secs[n.name]; if (!s) continue; c++;
  const p = parseSheet(s, { name: n.name, role: n.role }), a = flat(n), b = flat(p.ninja); let miss = 0;
  tot += a.length; unk += p.unknown.length; lines += p.unknown.length + p.known.length;
  const left = [...b], m = []; for (const x of a) { const i = left.indexOf(x); if (i >= 0) { left.splice(i, 1); hit++; } else { miss++; m.push(x); } } extra += left.length;
  if (!miss && !left.length && !p.unknown.length) full++;
  for (const l of p.unknown) U[l] = n.id; if (process.argv[2] === n.id) console.log(JSON.stringify(p.ninja, null, 1), m, left, p.unknown);
  if (process.argv[2] === 'diff' && (m.length || left.length) && !p.unknown.length) console.log(n.id, 'manque', m.join(' '), '| en trop', left.join(' '));
}
console.log(`${c} fiches : ${(100 * hit / tot).toFixed(1)} % des valeurs retrouvées, ${extra} en trop, ${unk}/${lines} lignes non comprises, ${full} fiches identiques`);
if (process.argv[2] === 'inconnues') console.log(Object.entries(U).map(([l, i]) => `${i}: ${l}`).join('\n'));
