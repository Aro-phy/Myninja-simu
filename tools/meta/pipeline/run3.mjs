// Pipeline ligue v3 (règles du joueur du 2026-12-15, docs/METHODE.md § 6 à 9) — reprise automatique depuis runs/$RUN/.
//   0. Stuff des références optimisé (éveils testés), puis types des références (échelle de classement).
//   1. Recherche en îlots (METHODE § 11) : départ au hasard, références seulement adversaires, stuff pré-optimisé.
//   2. Les 32 meilleures compositions distinctes : stuff optimisé contre les références (note de sélection).
//   3. Évaluation (30 combats par référence) et type ; sélection : au moins 80 % contre CHAQUE référence.
//      S'il y en a moins de 8 : complément par le meilleur pire duel, marqué « sous le seuil ».
//   4. Ligue : sélectionnées + références (40 combats par duel, règle tank contre DPS) → 8 finalistes (hors références).
//   5. Bonus de type ; stuff des 8 optimisé contre les 7 autres et les références (2 passages).
//   6. Finale : 8 finalistes + références, 200 combats par duel ; top 3, top 1 par type, pire duel.
import { readFileSync, writeFileSync, existsSync, appendFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { optimize, league, stopWorkers, rates, core, fitness, minOf, featuresOf, SEUIL } from './lib.mjs';
import { searchIslands } from './search.mjs';
import { teamType, TYPE_BOOST } from './classify.mjs';
import { describe, describeEq, byId } from '../common.mjs';

const ROOT = new URL('../../../', import.meta.url).pathname;
const RUN = process.env.RUN || 'ligue5';
const DIR = `${ROOT}runs/${RUN}/`; mkdirSync(DIR, { recursive: true });
const F = (x) => DIR + x;
const load = (x) => JSON.parse(readFileSync(F(x), 'utf8'));
const save = (x, v) => writeFileSync(F(x), JSON.stringify(v, null, 1));
const log = (s) => { const l = `[${new Date().toISOString().slice(0, 16)}] ${s}`; console.log(l); appendFileSync(F('pipeline.log'), l + '\n'); };
function push(msg) {
  try {
    execSync(`git -C ${ROOT} add runs docs && git -C ${ROOT} commit -qm "${msg}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01SCRDw28KD6FGbXeQ1HAkfL"`, { stdio: 'ignore' });
  } catch { return; }
  for (let i = 0; i < 4; i++) { try { execSync(`git -C ${ROOT} push -q origin HEAD:main`, { stdio: 'ignore' }); return; } catch { execSync(`sleep ${2 ** (i + 1)}`); } }
  log('push impossible (sera refait à la prochaine étape)');
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const pct = (x) => `${(100 * x).toFixed(0)} %`;

async function optStage(file, list, oppsOf, opts, label) {
  const done = existsSync(F(file)) ? load(file) : [];
  for (let i = done.length; i < list.length; i++) {
    if (list[i].opt === false) { done.push(list[i]); save(file, done); continue; }
    const r = await optimize(list[i], oppsOf(i, done), { ...opts, log: (s) => log(`${label} ${i + 1}/${list.length} ${s}`) });
    done.push({ ...list[i], ...r.g, optScore: r.best });
    save(file, done);
    if ((i + 1) % 2 === 0) push(`Pipeline ${RUN} : ${label} ${i + 1}/${list.length}`);
  }
  push(`Pipeline ${RUN} : ${label} terminé`);
  return done;
}

// ---------- étape 0 : références
const input = JSON.parse(readFileSync(F('refs-input.json'), 'utf8'));
let refs = existsSync(F('refs.json')) ? load('refs.json') : [];
if (refs.length < input.length) {
  log('Étape 0 : optimisation du stuff des références (éveils testés)');
  refs = await optStage('refs.json', input, (i, done) => [...done, ...input.slice(i + 1)], { n: 6, passes: 1, seed: 1000 }, 'étape 0');
}
let scale;
if (existsSync(F('refs-types.json'))) { const t = load('refs-types.json'); scale = t.scale; refs = refs.map((g, i) => ({ ...g, type: t.types[i] })); }
else {
  log('Étape 0 bis : types des références');
  const types = refs.map((g) => teamType(g)); // d'après les talents (règle du joueur), plus d'après les combats
  refs = refs.map((g, i) => ({ ...g, type: types[i] }));
  save('refs-types.json', { scale, types });
  log('Types des références :\n' + refs.map((g) => `${g.name} : ${g.type}`).join('\n'));
  push(`Pipeline ${RUN} : types des références`);
}

// ---------- étape 1 : recherche avec pré-optimisation
let sel32;
if (existsSync(F('sel32.json'))) sel32 = load('sel32.json');
else {
  log('Étape 1 : recherche en 5 îlots (départ au hasard, références seulement adversaires, migration toutes les 10 générations), stuff pré-optimisé, 30 combats par référence');
  const scored = await searchIslands({ refs, out: F('search.json'), islands: 5, gens: 100, popSize: 32, n: 30, nPre: 4, variants: 12, log, rngSeed: 555,
    onGen: (g) => g % 5 === 0 && push(`Pipeline ${RUN} : étape 1, génération ${g}`) });
  const seen = new Set(); sel32 = [];
  for (const x of scored) { if (seen.has(core(x.g))) continue; seen.add(core(x.g)); sel32.push({ ...x.g, name: `F${sel32.length + 1}` }); if (sel32.length === 32) break; }
  save('sel32.json', sel32);
  log('32 retenues :\n' + sel32.map((g) => { const x = scored.find((y) => core(y.g) === core(g)); return `${g.name} note ${x.s.toFixed(3)}, moy ${pct(mean(x.r))}, pire ${pct(x.min)} [${g.type}] : ${describe(g)}`; }).join('\n'));
  push(`Pipeline ${RUN} : étape 1 terminée`);
}

// ---------- étape 2 : stuff des 32 contre les références (note de sélection)
let opt32 = existsSync(F('opt32.json')) ? load('opt32.json') : [];
if (opt32.length < sel32.length) {
  log('Étape 2 : optimisation du stuff des 32 contre les références');
  opt32 = await optStage('opt32.json', sel32, () => refs, { n: 8, passes: 1, seed: 3000, agg: fitness }, 'étape 2');
}

// ---------- étape 3 : évaluation, type et sélection (80 % contre chaque référence)
let evals;
if (existsSync(F('eval32.json'))) evals = load('eval32.json');
else {
  log('Étape 3 : évaluation (30 combats par référence)');
  evals = [];
  for (const g of opt32) {
    const t = { type: teamType(g), score: null };
    const r = await rates({ ...g, type: t.type }, refs, 30, 31000);
    evals.push({ name: g.name, type: t.type, typeScore: t.score, rates: r, mean: mean(r), min: minOf(r), worst: refs[r.indexOf(minOf(r))].name, ok: minOf(r) >= SEUIL });
  }
  save('eval32.json', evals);
  log('Évaluation :\n' + evals.map((e) => `${e.name} [${e.type}] moy ${pct(e.mean)}, pire ${pct(e.min)} (${e.worst})${e.ok ? ' ✔ sélectionnable' : ''}`).join('\n'));
  push(`Pipeline ${RUN} : étape 3 (sélection)`);
}
const typed = opt32.map((g, i) => ({ ...g, type: evals[i].type, ok: evals[i].ok }));
const ok = typed.filter((g) => g.ok);
const minByName = Object.fromEntries(evals.map((e) => [e.name, e.min]));
const byMin = typed.filter((g) => !g.ok).sort((a, b) => minByName[b.name] - minByName[a.name]);
const selected = ok.length >= 8 ? ok : [...ok, ...byMin.slice(0, 8 - ok.length).map((g) => ({ ...g, sousSeuil: true }))];
if (!existsSync(F('selection.json'))) {
  save('selection.json', selected.map((g) => g.name));
  log(`Sélection : ${ok.length} formation(s) à 80 % ou plus contre chaque référence${ok.length < 8 ? `, complétée(s) par ${8 - ok.length} sous le seuil (meilleur pire duel)` : ''} : ${selected.map((g) => g.name + (g.sousSeuil ? '*' : '')).join(', ')}`);
}

// ---------- étape 4 : ligue sélectionnées + références
const fmt = (list, L) => L.order.map((a, r) => `${String(r + 1).padStart(2)}. ${pct(L.avg[r]).padStart(5)}  ${list[a].name}${list[a].ref ? ' (réf.)' : ''}${list[a].sousSeuil ? ' (sous le seuil)' : ''} [${list[a].type}] : ${describe(list[a])}`).join('\n');
const refsTagged = refs.map((g) => ({ ...g, ref: true }));
let L1;
const pool1 = [...selected, ...refsTagged];
if (existsSync(F('ligue1.json'))) L1 = load('ligue1.json');
else { log('Étape 4 : ligue (sélectionnées + références)'); L1 = league(pool1, 40, 40000); save('ligue1.json', L1); log('Ligue :\n' + fmt(pool1, L1)); push(`Pipeline ${RUN} : étape 4 (ligue)`); }
let finalists = L1.order.filter((a) => !pool1[a].ref).slice(0, 8).map((a) => pool1[a]);

// ---------- étape 5 : bonus de type, stuff des finalistes contre les autres finalistes et les références
const boost = (g) => ({ ...g, boost: TYPE_BOOST[g.type] });
finalists = finalists.map(boost);
const refsB = refsTagged.map(boost);
const opt8 = await optStage('opt8.json', finalists, (i, done) => [...[...done, ...finalists.slice(done.length)].filter((_, j) => j !== i), ...refsB],
  { n: 12, passes: 2, seed: 7000 }, 'étape 5');

// ---------- étape 6 : finale
let LF; const poolF = [...opt8, ...refsB];
if (existsSync(F('ligue-finale.json'))) LF = load('ligue-finale.json');
else { log('Étape 6 : finale (8 finalistes + références, 200 combats par duel)'); LF = league(poolF, 200, 80000); save('ligue-finale.json', LF); log('Finale :\n' + fmt(poolF, LF)); }

// résultats
const rank = LF.order.filter((a) => !poolF[a].ref);
const worst = (a) => { let m = 1, w = null; poolF.forEach((_, b) => { if (b !== a && LF.M[a][b] < m) { m = LF.M[a][b]; w = poolF[b].name; } }); return { m, w }; };
const row = (g, id) => `| ${id === 'main' ? `Main (${g.mainType === 'magic' ? 'magique' : 'physique'})` : byId[id].name} | ${id === 'main' ? '—' : g.nat[id] + (g.aw?.[id] ? `, éveil ${g.aw[id]}` : '')} | ${describeEq(g, id)} |`;
const block = (a, title) => {
  const g = poolF[a], i = LF.order.indexOf(a), w = worst(a);
  return `## ${title} — ${g.name} (${g.type}${g.sousSeuil ? ', sous le seuil de 80 %' : ''}) : ${pct(LF.avg[i])} de moyenne, pire duel ${pct(w.m)} contre ${w.w}\n\n${describe(g)}\n\n| Ninja | Nature / éveil | Stuff |\n|---|---|---|\n${['main', g.v, ...g.a, ...g.s].filter(Boolean).map((id) => row(g, id)).join('\n')}\n`;
};
const parts = [`# Résultats — pipeline ${RUN} (${new Date().toISOString().slice(0, 10)})\n\nMéthode : docs/METHODE.md (§ 6 à 9). Finale : 8 finalistes + ${refs.length} références, 200 combats par duel, bonus de type, règle tank contre DPS.\n`];
rank.slice(0, 3).forEach((a, k) => parts.push(block(a, `${k + 1}.`)));
for (const t of ['tank', 'dps', 'hybride']) { const a = rank.find((x) => poolF[x].type === t); parts.push(a != null ? block(a, `Meilleure ${t}`) : `## Meilleure ${t}\n\nAucune ${t} en finale (voir la ligue de l'étape 4 dans runs/${RUN}/pipeline.log).\n`); }
parts.push('## Finale\n\n```\n' + fmt(poolF, LF) + '\n```\n');
writeFileSync(`${ROOT}docs/RESULTATS-${RUN}.md`, parts.join('\n'));
log('FINI'); push(`Pipeline ${RUN} : FINI`);
await stopWorkers();
