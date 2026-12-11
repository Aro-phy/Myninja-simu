// Pipeline ligue (méthode du joueur, docs/METHODE.md) — reprise automatique : chaque étape est sauvegardée dans
// runs/ligue/ et poussée sur GitHub ; relancer simplement `node tools/meta/pipeline/run.mjs` après une coupure.
import { readFileSync, writeFileSync, existsSync, appendFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { optimize, league, stopWorkers, score, core, stripEq } from './lib.mjs';
import { search } from './search.mjs';
import { classify, TYPE_BOOST } from './classify.mjs';
import { describe, describeEq, byId } from '../common.mjs';

const ROOT = new URL('../../../', import.meta.url).pathname;
const RUN = process.env.RUN || 'ligue';
const DIR = `${ROOT}runs/${RUN}/`;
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
const named = (g, name) => ({ ...g, name });

// Optimise une liste de formations une par une, avec sauvegarde après chacune (reprise au milieu de l'étape).
async function optStage(file, list, oppsOf, opts, label) {
  const done = existsSync(F(file)) ? load(file) : [];
  for (let i = done.length; i < list.length; i++) {
    if (list[i].opt === false) { done.push(list[i]); save(file, done); continue; }
    const r = await optimize(list[i], oppsOf(i, done), { ...opts, log: (s) => log(`${label} ${i + 1}/${list.length} ${s}`) });
    done.push({ ...r.g, optScore: r.best });
    save(file, done);
    if ((i + 1) % 2 === 0) push(`Pipeline ligue : ${label} ${i + 1}/${list.length}`);
  }
  push(`Pipeline ligue : ${label} terminé`);
  return done;
}
// Réévalue les meilleures compositions d'une recherche (graines fixes) et garde les k meilleures compositions distinctes.
async function pick16(scored, opps, exclude, k = 16) {
  const c = scored.filter((x) => !exclude.has(core(x.g))).slice(0, 40);
  const s = await Promise.all(c.map((x) => score(x.g, opps, 20, 777)));
  const seen = new Set(exclude), out = [];
  for (const i of c.map((_, i) => i).sort((a, b) => s[b] - s[a])) {
    if (seen.has(core(c[i].g))) continue; seen.add(core(c[i].g)); out.push({ g: c[i].g, s: s[i] });
    if (out.length === k) break;
  }
  return out;
}
const fmtLeague = (list, L) => L.order.map((a, r) => `${String(r + 1).padStart(2)}. ${(100 * L.avg[r]).toFixed(1).padStart(5)} %  ${list[a].name}${list[a].type ? ' [' + list[a].type + ']' : ''} : ${describe(list[a])}`).join('\n');

// ---------- étape 0 : stuff des formations types (contre les autres formations types)
const input = JSON.parse(readFileSync(F('refs-input.json'), 'utf8'));
let refs;
if (existsSync(F('refs.json')) && load('refs.json').length === input.length) refs = load('refs.json');
else {
  log('Étape 0 : optimisation du stuff des formations types');
  refs = await optStage('refs.json', input, (i, done) => [...done, ...input.slice(i + 1)],
    { n: 6, passes: 1, seed: 1000 }, 'étape 0').then((d) => d);
  // les formations « fixes » (stuff donné par le joueur) gardent leur stuff
}

// ---------- étape 1 : recherche sans équipement (formations testées et références sans stuff)
if (!existsSync(F('sel1.json'))) {
  log('Étape 1 : recherche sans équipement');
  const scored = await search({ refs, out: F('search1.json'), gens: 60, popSize: 64, n: 10, noeq: true, log, rngSeed: 111, onGen: (g) => g % 10 === 0 && push(`Pipeline ligue : étape 1, génération ${g}`) });
  const sel = await pick16(scored, refs.map(stripEq), new Set());
  save('sel1.json', sel.map((x, i) => named({ ...x.g, eq: {} }, `S${i + 1}`)));
  log('16 retenues (sans équipement) :\n' + sel.map((x, i) => `S${i + 1} ${(100 * x.s).toFixed(1)} % ${describe(x.g)}`).join('\n'));
  push('Pipeline ligue : étape 1 (recherche sans équipement)');
}
const sel1 = load('sel1.json');

// ---------- étape 2 : recherche avec équipement (le stuff des formations testées varie)
if (!existsSync(F('sel2.json'))) {
  log('Étape 2 : recherche avec équipement');
  const scored = await search({ refs, out: F('search2.json'), gens: 60, popSize: 64, n: 10, noeq: false, log, rngSeed: 222, onGen: (g) => g % 10 === 0 && push(`Pipeline ligue : étape 2, génération ${g}`),
    seedPop: refs.filter((g) => g.opt !== false).map(({ name, optScore, opt, ...g }) => g) });
  const sel = await pick16(scored, refs, new Set(sel1.map(core)));
  save('sel2.json', sel.map((x, i) => named(x.g, `E${i + 1}`)));
  log('16 retenues (avec équipement) :\n' + sel.map((x, i) => `E${i + 1} ${(100 * x.s).toFixed(1)} % ${describe(x.g)}`).join('\n'));
  push('Pipeline ligue : étape 2 (recherche avec équipement)');
}
const sel32 = [...sel1, ...load('sel2.json')];

// ---------- étape 3 : stuff des 32 contre les formations types
let opt32 = existsSync(F('opt32.json')) ? load('opt32.json') : [];
if (opt32.length < 32) {
  log('Étape 3 : optimisation du stuff des 32 contre les formations types');
  opt32 = await optStage('opt32.json', sel32, () => refs, { n: 8, passes: 1, seed: 3000 }, 'étape 3');
}

// ---------- étape 3 bis : types (tank / DPS / hybride) des 32
let types;
if (existsSync(F('types.json'))) types = load('types.json');
else {
  log('Étape 3 bis : classement tank / DPS / hybride');
  types = classify(opt32, refs); save('types.json', types);
  log('Types :\n' + types.map((t, i) => `${t.name} ${t.type} (score ${t.score}, abso−Dégâts ${t.f.airDr.toFixed(0)}, résist−taux ${t.f.resRate.toFixed(0)}, rounds ${t.f.rounds.toFixed(1)}, perte vitesse −5 % ${(100 * t.f.speedLoss).toFixed(0)} pts) : ${describe(opt32[i])}`).join('\n'));
  push('Pipeline ligue : types des 32');
}
const typeOf = Object.fromEntries(types.map((t) => [t.name, t.type]));
const boosted = (g) => ({ ...g, type: typeOf[g.name], boost: TYPE_BOOST[typeOf[g.name]] });
// le type sert dès l'étape 4 (règle des 20 rounds tank contre DPS) ; les bonus de stats seulement aux étapes 7 et 8
opt32 = opt32.map((g) => ({ ...g, type: typeOf[g.name] }));

// ---------- étape 4 : ligue à 32, 4 blocs de 8
let L1;
if (existsSync(F('ligue1.json'))) L1 = load('ligue1.json');
else {
  log('Étape 4 : ligue à 32');
  L1 = league(opt32, 40, 40000); save('ligue1.json', L1);
  log('Ligue 1 :\n' + fmtLeague(opt32, L1)); push('Pipeline ligue : étape 4 (ligue à 32)');
}
const top8 = L1.order.slice(0, 8), rest = L1.order.slice(8);
// sur-domination : chacune des 8 premières bat chacune des 24 autres à 70 % ou plus
const dominant = top8.every((a) => rest.every((b) => L1.M[a][b] >= 0.7));
log(`Sur-domination des 8 premières : ${dominant ? 'oui, étapes 5 et 6 sautées' : 'non'}`);

// ---------- étapes 5 et 6 : stuff par blocs de 8 puis nouvelle ligue
let finalists;
if (dominant) finalists = top8.map((a) => opt32[a]);
else {
  const blocks = [0, 1, 2, 3].map((b) => L1.order.slice(8 * b, 8 * b + 8).map((a) => opt32[a]));
  const flat = blocks.flat();
  let bopt = existsSync(F('blocs.json')) ? load('blocs.json') : [];
  if (bopt.length < 32) {
    log('Étape 5 : optimisation du stuff par blocs de 8');
    bopt = await optStage('blocs.json', flat, (i, done) => {
      const b = Math.floor(i / 8), cur = [...done, ...flat.slice(done.length)];
      return cur.slice(8 * b, 8 * b + 8).filter((_, j) => 8 * b + j !== i);
    }, { n: 12, passes: 1, seed: 5000 }, 'étape 5');
  }
  let L2;
  if (existsSync(F('ligue2.json'))) L2 = load('ligue2.json');
  else { log('Étape 6 : nouvelle ligue à 32'); L2 = league(bopt, 40, 60000); save('ligue2.json', L2); log('Ligue 2 :\n' + fmtLeague(bopt, L2)); push('Pipeline ligue : étape 6 (ligue à 32)'); }
  finalists = L2.order.slice(0, 8).map((a) => bopt[a]);
}

// ---------- étapes 7 et 8 : bonus de type (DPS : Dégâts +100 %, vitesse +0,5 % ; tank : Absorption +60 %, défense +30 % ;
// hybride : Absorption et Dégâts +40 %)
finalists = finalists.map(boosted);
// ---------- étape 7 : stuff des 8 finalistes entre eux (2 passages)
let opt8 = existsSync(F('opt8.json')) ? load('opt8.json') : [];
if (opt8.length < 8) {
  log('Étape 7 : optimisation des 8 finalistes entre eux');
  opt8 = await optStage('opt8.json', finalists, (i, done) => [...done, ...finalists.slice(done.length)].filter((_, j) => j !== i),
    { n: 16, passes: 2, seed: 7000 }, 'étape 7');
}

// ---------- étape 8 : ligue finale à 8
const L3 = league(opt8, 200, 80000); save('ligue-finale.json', L3);
log('Ligue finale :\n' + fmtLeague(opt8, L3));
const row = (g, id) => `| ${id === 'main' ? `Main (${g.mainType === 'magic' ? 'magique' : 'physique'})` : byId[id].name} | ${id === 'main' ? '—' : g.nat[id] + (g.aw?.[id] ? `, éveil ${g.aw[id]}` : '')} | ${describeEq(g, id)} |`;
const md = [`# Résultats — pipeline ligue (${new Date().toISOString().slice(0, 10)})`, '',
  'Méthode : docs/METHODE.md, « Pipeline ligue ». Ligue finale à 8 : 200 combats par duel, bonus de type (tank / DPS / hybride).', '',
  ...L3.order.slice(0, 3).flatMap((a, r) => [`## ${r + 1}. ${opt8[a].name} (${opt8[a].type}) — ${(100 * L3.avg[r]).toFixed(1)} %`, '', describe(opt8[a]), '',
    '| Ninja | Nature / éveil | Stuff |', '|---|---|---|', ...['main', opt8[a].v, ...opt8[a].a, ...opt8[a].s].filter(Boolean).map((id) => row(opt8[a], id)), '',
    'Contre les autres finalistes : ' + L3.order.filter((b) => b !== a).map((b) => `${opt8[b].name} ${Math.round(100 * L3.M[a][b])} %`).join(', '), '']),
  '## Ligue finale', '', '```', fmtLeague(opt8, L3), '```', ''].join('\n');
writeFileSync(`${ROOT}docs/RESULTATS${RUN === 'ligue' ? '' : '-' + RUN}.md`, md);
const day = new Date().toISOString().slice(0, 10);
save('top3.json', L3.order.slice(0, 3).map((a, r) => ({ ...opt8[a], name: `Ligue ${day} n°${r + 1} (${opt8[a].name})` })));
execSync(`node ${ROOT}tools/meta/genome-to-file.mjs ${F('top3.json')} ${ROOT}docs/formations`);
push('Pipeline ligue : résultats finaux (top 3)');
log('FINI');
await stopWorkers();
