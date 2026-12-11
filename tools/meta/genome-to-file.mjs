// Génome de la recherche (ou liste de génomes avec .name) → fichiers « myninja-formation » lisibles par le simulateur
// et par REF_DIR. Usage : node tools/meta/genome-to-file.mjs genomes.json dossier_de_sortie
import { readFileSync, writeFileSync } from 'node:fs';
import { formationToFile, fileName } from '../../formation-file.js';
const [, , src, out] = process.argv;
let list = JSON.parse(readFileSync(src, 'utf8'));
if (!Array.isArray(list)) list = [list];
const arr = (x, n) => (Array.isArray(x) ? x : Array(n).fill(x));
for (const g of list) {
  const eq = (id) => { const e = g.eq?.[id]; if (!e) return { gear: Array(6).fill(null), acc: Array(8).fill(null) };
    const acc = Array.isArray(e.acc) ? e.acc.flatMap((x) => [x, x]) : Array(8).fill(e.acc); return { gear: arr(e.gear, 6), acc }; };
  const ninja = (id) => ({ ninjaId: id, nature: g.nat[id], natureLevel: 3, ...(g.aw?.[id] ? { awakening: g.aw[id] } : {}), equip: eq(id), stats: {} });
  const slots = { A0: { ninjaId: 'main', attackType: g.mainType, equip: eq('main'), stats: {} } };
  if (g.v) slots.V0 = ninja(g.v);
  g.a.forEach((id, i) => { slots['A' + (i + 1)] = ninja(id); });
  g.s.forEach((id, i) => { slots['S' + i] = ninja(id); });
  const f = formationToFile(g.name, slots);
  writeFileSync(`${out}/${fileName(g.name)}`, JSON.stringify(f, null, 1));
  console.log(fileName(g.name));
}
