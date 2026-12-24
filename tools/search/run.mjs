// Recherche complète d'un palier : TIER=T3 OUT=/chemin node tools/search/run.mjs
// 1. équipements mesurés par poste ; 2. boucle « méta → meilleure réponse → réglage → équilibre » ; 3. tanks ; 4. contres ; 5. épreuve des règles incertaines.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { POOL, Pool, TIER, TYPICAL, build, byId, judge, engineTeam, postOf, rng, setBuilds, setsFor } from './lib.mjs';
import { STYLE, Synergy, bestResponse, buildsFrom, gearTables, keyOf, matrix, nash, randomTeam, rate, refine } from './core.mjs';
import { panelMods } from '../../src/core/tiers.js';
import { ninjaById } from '../../src/data/index.js';
import { talentAwakenings } from '../../src/engine/kit.js';

const OUT = process.env.OUT || '/tmp/recherche'; mkdirSync(OUT, { recursive: true });
const LOOPS = +process.env.LOOPS || 5, SPEED = +process.env.QUICK ? 0.35 : 1, t0 = Date.now();
const log = (...a) => { const l = `[${((Date.now() - t0) / 60000).toFixed(1)} min] ${a.join(' ')}`; console.log(l); };
const pool = new Pool(), syn = new Synergy();
const short = (g) => g.name && g.members ? g.name : g.ids.map((id) => byId(id).name).join(' / ');

// Adversaires connus : module privé facultatif, hors du dépôt (PRIVATE=/chemin.mjs exporte loadReal et seeds).
const known = process.env.PRIVATE ? await import(process.env.PRIVATE) : null;
const SEEDS = known?.seeds || [];
let lastSyn = null;
const real = (known ? known.loadReal({ ninjaById, talentAwakenings }) : []).filter((t) => t.tier === TIER);
for (const t of real) { // stuff inconnu : celui qu'on voit d'habitude à ce poste
  const o = t.members.filter((m) => m.id !== 'main'), carry = o.filter((m) => byId(m.id).role !== 'supporter').sort((a, b) => b.stats.atk - a.stats.atk)[0], op = o.filter((m) => m !== carry && byId(m.id).role === 'supporter').sort((a, b) => b.stats.speed - a.stats.speed)[0];
  for (const m of t.members) if (!m.gear) Object.assign(m, TYPICAL[m.id === 'main' ? 'main' : m === carry ? 'carry' : m === op ? 'opener' : byId(m.id).role]);
}
// Adversaires permanents : les formations réelles et des tanks, pour qu'une formation d'attaque doive aussi savoir les percer.
const spar = known?.tanks || [];
const anchors = [...real.map((g) => ({ g, w: 0.3 / real.length })), ...spar.map((g) => ({ g, w: 0.15 / spar.length }))], LIVE = spar.length ? 0.55 : 0.7;
const cc = (o) => o.ccRate || 0, none = [null, null, null, null];
let B = Object.fromEntries(Object.entries(TYPICAL).map(([k, v]) => [k, { gear: [v.gear], acc: [v.acc] }])); // candidats du réglage fin, les deux styles réunis
// L'opener garde toute sa chance de contrôle : il faut environ 300 % pour passer les 200 % de résistance des attaquants récents.
const OPEN = { gear: 40, acc: 100 };
const RIN = { gear: Array(6).fill(setsFor(TIER).gear.includes('gear-susano-up') ? 'gear-susano-up' : 'gear-susano'), acc: Array(4).fill('acc-crystalys') };
let LAST = { atk: TYPICAL, def: TYPICAL }; // un poste absent des formations du moment garde son dernier stuff mesuré
async function measureGear(teams, foes, styles = ['atk', 'def']) {
  const T = await gearTables(pool, teams, foes, 4), best = { atk: { ...LAST.atk }, def: { ...LAST.def } }, cand = {}, targets = foes.map((f) => f.g);
  for (const style of styles) for (const p in T[style]) {
    const opener = p === 'opener', c = buildsFrom(T[style][p], 10, (x) => !opener || cc(panelMods(x, none)) >= OPEN.gear, (x) => !opener || cc(panelMods([], x)) >= OPEN.acc);
    // l'addition des paliers est une approximation : on vérifie en combat les combinaisons proposées
    const ctx = teams.filter((g) => ['main', ...g.ids].some((id) => postOf(g, id) === p)).slice(0, 6), combos = [];
    for (const gear of c.gear.slice(0, 7)) for (const acc of c.acc.slice(0, 5)) combos.push({ gear, acc });
    combos.push(TYPICAL[p]);
    const tasks = combos.flatMap((e) => ctx.map((g) => { const id = ['main', ...g.ids].find((x) => postOf(g, x) === p); return [{ ...g, style, eq: { ...(g.eq || {}), [id]: e } }, targets, 8, 31]; }));
    const res = await pool.map(tasks, 8), note = combos.map((_, i) => { let v = 0; for (let k = 0; k < ctx.length; k++) for (const x of res[i * ctx.length + k]) v += STYLE[style](x); return v / ctx.length / targets.length; });
    const top = note.indexOf(Math.max(...note)); best[style][p] = combos[top];
    const o = (cand[p] ||= { gear: [], acc: [] }); o.gear.push(combos[top].gear, ...c.gear.slice(0, 5)); o.acc.push(combos[top].acc, ...c.acc.slice(0, 5));
    log(`stuff ${style} ${p} : ${[...new Set(best[style][p].gear)].join('+')} | ${[...new Set(best[style][p].acc)].join('+')} → ${note[top].toFixed(3)} (courant ${note[note.length - 1].toFixed(3)})`);
  }
  const uniq = (l) => [...new Map(l.map((x) => [x.join(), x])).values()];
  for (const p in cand) B[p] = { gear: uniq(cand[p].gear), acc: uniq(cand[p].acc) };
  LAST = best; await pool.builds(best); setBuilds(best);
  writeFileSync(`${OUT}/stuff.json`, JSON.stringify({ tables: T, builds: B, best }));
}
const rin = (g) => (g.ids.includes('xmas-rin') ? { ...g, eq: { ...(g.eq || {}), 'xmas-rin': RIN } } : g);
const tune = (g, foes, o) => refine(pool, rin(g), foes, B, { ...o, fixed: { 'xmas-rin': true } });

if (!SEEDS.length && !real.length) for (const r = rng(1); SEEDS.length < 6;) SEEDS.push(randomTeam(r));
let meta = [...real, ...SEEDS], weight = meta.map(() => 1 / meta.length);
const save = (extra = {}) => writeFileSync(`${OUT}/etat.json`, JSON.stringify({ tier: TIER, meta: meta.map((g, i) => ({ g: g.members ? { real: true, name: g.name, ids: g.members.filter((m) => m.id !== 'main').map((m) => m.id) } : g, w: weight[i] })), ...extra }));
const slim = (x) => ({ ...x, g: x.g.members ? { real: true, name: x.g.name, ids: x.g.members.filter((m) => m.id !== 'main').map((m) => m.id) } : x.g });
const pick = (el, k, used = [], share = 3) => { const o = []; for (const e of el) { if ([...used, ...o.map((x) => x.g)].some((g) => (g.ids || g.members.map((m) => m.id)).filter((id) => e.g.ids.includes(id)).length > share)) continue; o.push(e); if (o.length >= k) break; } return o; };

// Reprise après une coupure : RESUME=n relit l'état et repart à la boucle n.
const FROM = +process.env.RESUME || 0;
if (FROM) {
  const e = JSON.parse(readFileSync(`${OUT}/etat.json`)), g = JSON.parse(readFileSync(`${OUT}/stuff.json`));
  meta = e.meta.map((x) => (x.g.real ? real.find((t) => t.name === x.g.name) : x.g)); weight = e.meta.map((x) => x.w); B = g.builds; LAST = { atk: { ...TYPICAL, ...g.best.atk }, def: { ...TYPICAL, ...g.best.def } }; await pool.builds(LAST); setBuilds(LAST);
}
// FINISH=1 : reprend les formations trouvées (avant-final.json) et refait seulement le stuff d'attaque et le tournoi.
let best = [], without1 = [], star = null, tankRows = [], synergy = null; const FINISH = +process.env.FINISH;
if (FINISH) {
  const e = JSON.parse(readFileSync(`${OUT}/avant-final.json`)); ({ best, without1, star, synergy } = e); tankRows = e.tankRows.map((x) => (x.g.real ? { ...x, g: real.find((t) => t.name === x.g.name) } : x));
} else {
let br = await bestResponse(pool, [...anchors, ...SEEDS.map((g) => ({ g, w: 0.23 }))], { gens: Math.ceil(8 * SPEED), seed: 3, syn, start: [...meta.filter((g) => !g.members).map(({ ids, carry, opener, style }) => ({ ids, carry, opener, style })), ...SEEDS, ...SEEDS.map((g) => ({ ...g, style: 'def' }))] });
log('départ :', br.elite.slice(0, 3).map((e) => `${e.y.toFixed(3)} ${short(e.g)}`).join(' ; '));
for (let l = FROM; l < LOOPS; l++) {
  const foes = () => [...anchors, ...meta.map((g, i) => ({ g, w: LIVE * weight[i] })).filter((x) => x.w > 0.01)];
  if (l !== FROM ? l === 1 || l === 3 : !FROM) { await measureGear(pick(br.elite, 14).map((e) => e.g), foes().sort((a, b) => b.w - a.w).slice(0, 5)); if (l) meta = meta.filter((g) => !g.members); }
  // nouvelle carte des synergies à chaque boucle : le méta a changé, les anciennes notes ne valent plus
  const s2 = new Synergy();
  br = await bestResponse(pool, foes(), { gens: Math.ceil(18 * SPEED), size: 220, seed: 11 + l, syn: s2, start: [...br.elite.slice(0, 40).map((e) => e.g), ...meta.filter((g) => !g.members)].map(({ ids, carry, opener, style }) => ({ ids, carry, opener, style })) });
  // les réglages avancent ensemble : chacun attend souvent un petit lot, les autres occupent les processeurs
  const fresh = await Promise.all(pick(br.elite, Math.ceil(7 * SPEED)).map(async (e) => { const x = await tune(e.g, foes(), { n: 12, passes: l === LOOPS - 1 ? 2 : 1 }); log(`  réglage ${x.y0.toFixed(3)} → ${x.y.toFixed(3)} ${short(e.g)}`); return x; }));
  meta = [...meta, ...fresh.map((x) => x.g)];
  const { W } = await matrix(pool, meta, 40); let w = nash(W);
  const order = meta.map((g, i) => ({ g, w: w[i], m: W[i].reduce((a, x, j) => a + x * w[j], 0) })).sort((a, b) => b.w - a.w || b.m - a.m).slice(0, 18);
  meta = order.map((x) => x.g); weight = order.map((x) => x.w); const sw = weight.reduce((a, b) => a + b, 0); weight = weight.map((x) => x / sw);
  save({ syn: { a: [...s2.a], p: [...s2.p].filter((x) => Math.abs(x[1]) > 0.01), n: [...s2.n] } });
  log(`boucle ${l + 1} — méta : ${meta.slice(0, 6).map((g, i) => `${(100 * weight[i]).toFixed(0)} % ${short(g)}`).join(' ; ')}`);
  lastSyn = s2;
}
// --- formations d'attaque vraiment différentes : deux ninjas communs au plus, sinon le classement répète dix fois la même
const field = [...anchors, ...meta.map((g, i) => ({ g, w: LIVE * weight[i] })).filter((x) => x.w > 0.01)];
best = await Promise.all(pick([...meta.filter((g) => !g.members).map((g) => ({ g })), ...br.elite], 9, [], 2).map(async (e) => { const x = await tune(e.g, field, { n: 12, passes: e.g.eq ? 1 : 2 }); log(`  retenue ${x.y.toFixed(3)} ${short(x.g)}`); return x.g; }));
// --- sans le ninja dominant : ce que joue quelqu'un qui ne l'a pas, contre le même méta
const count = {}; for (const g of meta.filter((x) => !x.members).slice(0, 10)) for (const id of g.ids) count[id] = (count[id] || 0) + 1;
star = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
if (star && star[1] >= 6) {
  const F = [...anchors, ...meta.map((g, i) => ({ g, w: LIVE * weight[i] })).filter((x) => x.w > 0.01)], no = (g) => !g.ids.includes(star[0]);
  const b = await bestResponse(pool, F, { gens: Math.ceil(14 * SPEED), size: 200, seed: 31, ok: no, start: br.elite.map((e) => e.g).filter(no).slice(0, 30) });
  without1.push(...(await Promise.all(pick(b.elite, 5, [], 2).map(async (e) => { const x = await tune(e.g, F, { n: 12, passes: 2 }); log(`  sans ${byId(star[0]).name} ${x.y0.toFixed(3)} → ${x.y.toFixed(3)} ${short(x.g)}`); return x; }))).sort((a, c) => c.y - a.y).map((x) => x.g));
}
// --- tanks : tenir en jouant second contre les meilleures attaques, et battre les autres tanks (70 / 30, produit pondéré)
const dps = meta.filter((g) => !g.members).slice(0, 4);
const hold = (x) => 0.5 * x.slow + 0.5 * Math.min(1, (x.slowRounds - 1) / 14);
// Une tank use l'adversaire : une formation qui tue les autres tanks en trois rounds est une formation d'attaque, pas une tank.
const lasting = (rounds) => Math.min(1, rounds / LONG) ** 1.5, LONG = 8;
const tankFoes = (tanks) => { const f = [...tanks.map((g) => ({ g, w: 1, t: 1 })), ...dps.map((g) => ({ g, w: 1, t: 0 }))]; f.combine = (r, fs) => { const a = r.filter((_, i) => fs[i].t), b = r.filter((_, i) => !fs[i].t), m = (x, h) => x.reduce((s, y) => s + h(y), 0) / x.length; return Math.max(0.001, m(a, (y) => y.score)) ** 0.7 * (0.02 + m(b, hold)) ** 0.3 * lasting(m(a, (y) => y.rounds)); }; return f; };
let tanks = [...real.filter((t) => t.tank), ...SEEDS.slice(-1), ...spar], tb = { elite: [] };
const isDef = (g) => g.style === 'def', offence = LAST, offenceB = { ...B };
const tankTeams = [...spar, ...SEEDS.slice(-1)].map((g) => ({ ...g, style: 'def' }));
for (let l = 0; l < 3; l++) {
  // stuff de tank : mesuré dans des tanks, contre des tanks et contre les meilleures attaques
  if (l < 2) await measureGear(l ? pick(tb.elite, 12).map((e) => e.g) : tankTeams, [...tanks.slice(-3), ...dps.slice(0, 2)].map((g) => ({ g, w: 1 })), ['def']);
  const F = tankFoes(tanks); tb = await bestResponse(pool, F, { gens: Math.ceil(9 * SPEED), seed: 41 + l, ok: isDef, start: [...tankTeams, ...tb.elite.slice(0, 30).map((e) => e.g)] });
  const nw = await Promise.all(pick(tb.elite, 5).map(async (e) => { const x = await tune(e.g, F, { n: 12, passes: l === 2 ? 2 : 1 }); log(`  tank ${x.y0.toFixed(3)} → ${x.y.toFixed(3)} ${short(x.g)}`); return x.g; }));
  tanks = [...tanks.filter((g) => g.members || l < 1).slice(0, 6), ...nw, ...tanks.filter((g) => !g.members).slice(0, 4)].filter((g, i, a) => a.findIndex((h) => (h.ids ? keyOf(h) : h.name) === (g.ids ? keyOf(g) : g.name)) === i).slice(0, 11);
}
tanks = tanks.map((g) => (g.members || g.eq ? g : { ...g, eq: Object.fromEntries(build(g).members.map((m) => [m.id, { gear: m.gear, acc: m.acc }])) })); // leur stuff est figé avant de rendre celui des attaques
LAST = offence; B = offenceB; await pool.builds(LAST); setBuilds(LAST);
const TF = tankFoes(tanks), tr = await rate(pool, tanks, TF, 60, 5);
tankRows = tanks.map((g, i) => { const v = tr[i].r.filter((_, j) => TF[j].t && j !== i), d = tr[i].r.filter((_, j) => !TF[j].t), m = (a, h) => a.reduce((s, y) => s + h(y), 0) / a.length; return { g, y: tr[i].y, tanks: m(v, (x) => x.win), dps: m(d, (x) => x.win), hold: m(d, hold), rounds: m(d, (x) => x.slowRounds), length: m(v, (x) => x.rounds) }; }).sort((a, b) => b.y - a.y);
log('tanks :', tankRows.slice(0, 5).map((x) => `${x.y.toFixed(2)} (tanks ${(100 * x.tanks).toFixed(0)} %, tenue ${x.rounds.toFixed(0)} rounds) ${x.g.members ? x.g.name : short(x.g)}`).join(' ; '));
synergy = { mu: lastSyn.mu, a: [...lastSyn.a], n: [...lastSyn.n], p: [...lastSyn.p].filter((x) => Math.abs(x[1]) > 0.004) };
writeFileSync(`${OUT}/avant-final.json`, JSON.stringify({ best, without1, star, synergy, tankRows: tankRows.map(slim) }));
}
// --- stuff d'attaque : entre attaques, le premier qui joue gagne en un round quel que soit son stuff. Il se juge donc sur la vitesse à percer des tanks.
const walls = [...tankRows.filter((x) => !x.g.members).slice(0, 4).map((x) => x.g), ...real.filter((t) => t.tank)];
// Règle du joueur : entre attaques, la première est celle qui gagne contre le reste le plus vite. Chaque sorte d'adversaire pèse pareil.
const breaking = (g, list) => {
  const groups = [walls, real, without1.slice(0, 4), list.slice(0, 4)].map((l) => l.filter((h) => h !== g)).filter((l) => l.length);
  const f = groups.flatMap((l) => l.map((h) => ({ g: h, w: 1 / l.length / groups.length }))); f.combine = (r) => r.reduce((a, x, i) => a + f[i].w * x.quick, 0); return f;
};
if (FINISH === 2) { const g = JSON.parse(readFileSync(`${OUT}/stuff.json`)); B = g.builds; LAST = { atk: { ...TYPICAL, ...g.best.atk }, def: { ...TYPICAL, ...g.best.def } }; await pool.builds(LAST); setBuilds(LAST); } // FINISH=2 : garde aussi l'équipement déjà mesuré
else await measureGear([...best, ...without1.slice(0, 3)].map((g) => ({ ...g, style: 'atk' })), walls.slice(0, 5).map((g) => ({ g, w: 1 })), ['atk']);
const arm = (list) => Promise.all(list.map(async (g) => {
  const F = breaking(g, list), { eq, ...bare } = g, o = { n: 16, passes: 1, margin: 0.004 }, two = await Promise.all([tune(g, F, o), tune({ ...bare, style: 'atk' }, F, o)]), [p, q] = await rate(pool, two.map((x) => x.g), F, 60, 21);
  log(`  armée ${p.y.toFixed(3)} / ${q.y.toFixed(3)} ${short(g)}`); return q.y > p.y ? two[1].g : two[0].g;
}));
// Entre deux attaques qui ouvrent avec le même ninja, le résultat ne dépend que de la vitesse : la recherche ne voit pas qui frappe le mieux.
// On recombine donc les ninjas retenus autour de l'opener et on les juge sur la vitesse à percer les tanks.
if (star && star[1] >= 6) {
  const kit = {}, ids = [...new Set(best.flatMap((g) => g.ids))].filter((id) => id !== star[0]), combos = [];
  for (const g of best) for (const [id, e] of Object.entries(g.eq || {})) kit[id] ??= e;
  const carryOf = (t) => [...t].sort((a, b) => best.filter((g) => g.carry === b).length - best.filter((g) => g.carry === a).length)[0];
  for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) for (let c = b + 1; c < ids.length; c++) {
    const t = [ids[a], ids[b], ids[c]]; combos.push({ ids: [star[0], ...t], carry: carryOf(t), opener: star[0], style: 'atk', eq: Object.fromEntries(['main', star[0], ...t].filter((id) => kit[id]).map((id) => [id, kit[id]])) });
  }
  const F = breaking(null, best), order = (l, r) => l.map((g, i) => ({ g, y: r[i].y })).sort((x, y) => y.y - x.y);
  const wide = order(combos, await rate(pool, combos, F, 8, 17)).slice(0, 80).map((x) => x.g), fine = order(wide, await rate(pool, wide, F, 60, 19));
  log('recombinées :', fine.slice(0, 5).map((e) => `${e.y.toFixed(3)} ${short(e.g)}`).join(' ; '));
  best = [...pick(fine, 4, [], 2).map((e) => e.g), ...best];
}
best = await arm(best); without1 = await arm(without1);
{ // dernier échange : chaque place (sauf l'opener) des meilleures essaie tous les autres ninjas, avec leur stuff réglé s'ils en ont un
  const F = breaking(null, best), kit = {}; for (const g of best) for (const [id, e] of Object.entries(g.eq || {})) kit[id] ??= e;
  const lead = await rate(pool, best, F, 60, 27), swaps = best.map((g, i) => ({ g, y: lead[i].y })).sort((a, b) => b.y - a.y).slice(0, 6).map((x) => x.g).flatMap((g) => g.ids.filter((id) => id !== g.opener).flatMap((out) => POOL.filter((id) => !g.ids.includes(id)).map((id) => {
    const { nat, ...bare } = g, eq = { ...g.eq }; delete eq[out]; if (kit[id]) eq[id] = kit[id]; return { ...bare, ids: g.ids.map((x) => (x === out ? id : x)), eq, carry: g.carry === out ? id : g.carry };
  }))).filter((g, i, a) => a.findIndex((h) => keyOf(h) === keyOf(g)) === i);
  const order = (l, r) => l.map((g, i) => ({ g, y: r[i].y })).sort((x, y) => y.y - x.y), wide = order(swaps, await rate(pool, swaps, F, 4, 29)).slice(0, 200).map((x) => x.g), top = order(wide, await rate(pool, wide, F, 24, 31)).slice(0, 30).map((x) => x.g), pool2 = [...best, ...top];
  const armed = await arm(pick(order(pool2, await rate(pool, pool2, F, 100, 23)), 9, [], 2).map((e) => e.g));
  best = order(armed, await rate(pool, armed, F, 200, 33)).map((e) => e.g); log('échanges :', best.slice(0, 5).map(short).join(' ; '));
}

// --- classement final, contres, règles incertaines
const finalists = [...best, ...without1.slice(0, 4), ...tankRows.filter((x) => !x.g.members).slice(0, 3).map((x) => x.g)].filter((g, i, a) => a.findIndex((h) => keyOf(h) === keyOf(g)) === i);
const all = [...finalists, ...real], mx = await matrix(pool, all, 200, 901), n = finalists.length;
const eq = nash(mx.W.slice(0, n).map((r) => r.slice(0, n)));
const avg = (i, js) => js.reduce((a, j) => a + mx.W[i][j], 0) / js.length, range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
const tankKeys = new Set(tankRows.filter((x) => !x.g.members).map((x) => keyOf(x.g))), isTank = (g) => tankKeys.has(keyOf(g));
const avgD = (i, key) => range(0, n).filter((j) => j !== i).reduce((a, j) => a + mx.D[i][j][key], 0) / (n - 1);
const rows = [];
for (let i = 0; i < n; i++) {
  const g = finalists[i], foe = [{ g, w: 1 }];
  const c = await bestResponse(pool, foe, { gens: Math.ceil(4 * SPEED), size: 100, seed: 71 + i, start: finalists.filter((x) => x !== g).map(({ ids, carry, opener, style }) => ({ ids, carry, opener, style })), n: 8 });
  const q = await rate(pool, c.elite.slice(0, 6).map((e) => e.g), foe, 80, 6); let b = 0; q.forEach((x, k) => { if (x.r[0].win > q[b].r[0].win) b = k; });
  let counter = c.elite[b].g, cw = q[b].r[0]; const k = await tune(counter, foe, { n: 16, passes: 1 }); const kr = (await rate(pool, [k.g], foe, 200, 8))[0].r[0]; if (kr.win > cw.win - 0.03) { counter = k.g; cw = kr; }
  finalists.forEach((h, j) => { if (j !== i && mx.W[j][i] > cw.win) { counter = h; cw = { win: mx.W[j][i], slow: mx.D[j][i].slow, fast: mx.D[j][i].fast }; } });
  const without = await rate(pool, g.ids.map((id) => ({ ...g, ids: g.ids.filter((x) => x !== id), carry: g.carry === id ? null : g.carry, opener: g.opener === id ? null : g.opener })), finalists.filter((h) => h !== g).slice(0, 8).map((h) => ({ g: h, w: 1 })), 24, 12);
  const full = await rate(pool, [g], finalists.filter((h) => h !== g).slice(0, 8).map((h) => ({ g: h, w: 1 })), 48, 12);
  const m = (o, key) => o.r.reduce((a, x) => a + x[key], 0) / o.r.length;
  const T = range(0, n).filter((j) => j !== i && isTank(finalists[j]));
  const D = range(0, n).filter((j) => j !== i && !isTank(finalists[j])), has = (g2) => star && g2.ids.includes(star[0]);
  const groups = { mirror: D.filter((j) => has(finalists[j])), others: D.filter((j) => !has(finalists[j])), tanks: T, real: range(n, all.length) };
  const part = Object.fromEntries(Object.entries(groups).filter(([, js]) => js.length).map(([k2, js]) => [k2, { win: avg(i, js), rounds: js.reduce((a, j) => a + mx.D[i][j].rounds, 0) / js.length, quick: js.reduce((a, j) => a + mx.D[i][j].quick, 0) / js.length, winRounds: js.reduce((a, j) => a + mx.D[i][j].winRounds, 0) / Math.max(1e-9, js.reduce((a, j) => a + mx.W[i][j], 0)) }]));
  rows.push({ g, part, note: Object.values(part).reduce((a, x) => a + (isTank(g) ? x.win : x.quick), 0) / Object.keys(part).length, tank: isTank(g), started: avgD(i, 'first'), length: avgD(i, 'rounds'), vsTanks: T.length ? avg(i, T) : null, tankRounds: T.length ? T.reduce((a, j) => a + mx.D[i][j].rounds, 0) / T.length : null, share: eq[i], vsMeta: avg(i, range(0, n).filter((j) => j !== i)), vsReal: avg(i, range(n, all.length)), first: m(full[0], 'fast'), second: m(full[0], 'slow'), rounds: m(full[0], 'rounds'), counter, counterWin: cw.win, without: Object.fromEntries(g.ids.map((id, k2) => [id, m(without[k2], 'win')])), full: m(full[0], 'win') });
  log(`${(100 * eq[i]).toFixed(0)} % | méta ${(100 * rows[i].vsMeta).toFixed(0)} % | réelles ${(100 * rows[i].vsReal).toFixed(0)} % | ${short(g)}  ← contre ${(100 * cw.win).toFixed(0)} % ${short(counter)}`);
}
const RULESETS = { 'sans bonus tardifs': { lateSelf: false }, 'cumul des bonus': { sameIcon: false }, 'soins sans critique': { healCrit: false }, 'fury critique': { furyCrit: true }, 'réduction finale sans minimum': { finalFloor: 0 }, 'Forbid Fury bloquant': { forbidFuryStops: true } };
const robust = {}; for (const [k, r] of Object.entries(RULESETS)) { const q = await matrix(pool, finalists, 40, 303, r); robust[k] = finalists.map((_, i) => range(0, n).filter((j) => j !== i).reduce((a, j) => a + q.W[i][j], 0) / (n - 1)); }
rows.forEach((x, i) => { x.robust = Object.fromEntries(Object.keys(robust).map((k) => [k, robust[k][i]])); });
writeFileSync(`${OUT}/resultat.json`, JSON.stringify({ tier: TIER, star: star?.[1] >= 6 ? star[0] : null, rows, W: mx.W, D: mx.D, names: all.map(short), real: real.map((t) => t.name), tankRows: tankRows.map(slim), syn: synergy, minutes: (Date.now() - t0) / 60000 }));
log('fini'); await pool.close();
