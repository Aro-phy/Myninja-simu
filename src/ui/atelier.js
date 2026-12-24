// Améliorer : essaie des changements en combat et montre ce que chacun rapporte.
import { $, html, num, pct, render, toast } from './dom.js';
import { NINJAS, ninjaById } from '../data/index.js';
import { check } from '../core/formation.js';
import { TIERS } from '../core/tiers.js';
import { awakeningVariants, compose, gearMixes, gearVariants, isRecent, natureVariants, statVariants, swapVariants, valid } from '../core/propose.js';
import { rank } from './compute.js';
import { save, state } from './store.js';

const GOALS = { nature: ['Natures de chakra', 'La meilleure répartition des cinq natures.'], gear: ['Équipement', 'Chaque set et ses mélanges, ninja par ninja.'], swap: ['Remplacer un ninja', 'Chaque ninja du même poste, à investissement égal.'], stat: ['Stats à monter', 'Ce que rapporterait un même effort sur chaque stat.'], awakening: ['Éveils', 'Un éveil de plus n’est pas toujours un gain.'], counter: ['Trouver un contre', 'Compose une formation neuve qui bat l’adversaire.'] };
let team = 0, goal = 'nature', who = '', versus = 'foe', result = null, run = 0, root = null, before = null;
const foesOf = () => (versus === 'foe' ? [state.teams[1 - team]] : [...state.saved, ...(state.meta?.formations || []).slice(0, 8)]).filter((f) => f.name !== state.teams[team].name || versus === 'foe').filter((f) => !check(f).length && f.members.some((m) => m.stats?.atk));
const allowed = () => { const o = new Set(state.owned || []); return state.onlyOwned && o.size ? o : null; };
const progress = (label) => (done, total) => { const p = $('#at-run'); if (p) render(p, html`<p>${label} : ${done} sur ${total}</p><div class="scale"><i style="width:${(100 * done / total).toFixed(0)}%"></i></div>`); };

async function counter(foes, live) { // évolution : de bonnes formations mélangées et modifiées, jugées contre l'adversaire
  const own = allowed(), pool = NINJAS.filter((n) => !n.isMain && (own ? own.has(n.id) : isRecent(n))).map((n) => n.id);
  let seed = 7; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), any = () => pool[Math.floor(rnd() * pool.length)];
  if (pool.length < 4) throw new Error('Coche au moins quatre ninjas dans la page Ninjas.');
  const draw = () => { for (let i = 0; i < 400; i++) { const ids = [any(), any(), any(), any()]; if (valid(ids)) return ids; } throw new Error('Les ninjas cochés ne permettent pas de remplir une formation.'); };
  const change = (a, b) => { for (let i = 0; i < 60; i++) { const ids = rnd() < 0.4 ? [...new Set([...a, ...b])].sort(() => rnd() - 0.5).slice(0, 4) : a.map((x) => (rnd() < 0.35 ? any() : x)); if (ids.length === 4 && valid(ids)) return ids; } return draw(); };
  const known = new Map(), key = (ids) => [...ids].sort().join(); let pop = Array.from({ length: 72 }, draw);
  for (let g = 0; g < 7; g++) {
    const fresh = [...new Map(pop.map((ids) => [key(ids), ids])).values()].filter((ids) => !known.has(key(ids))), fs = fresh.map((ids) => compose(ids, state.tier));
    const r = await rank(fs, foes, { n: 12, final: 40, keep: 24, live, onStep: progress(`Génération ${g + 1} sur 7`) }); if (!live()) return [];
    for (const x of r) known.set(key(fresh[x.i]), { ids: fresh[x.i], y: x.score });
    const best = [...known.values()].sort((a, b) => b.y - a.y).slice(0, 16); pop = Array.from({ length: 48 }, () => change(best[Math.floor(rnd() * best.length)].ids, best[Math.floor(rnd() * best.length)].ids));
  }
  const best = [...known.values()].sort((a, b) => b.y - a.y).slice(0, 10), out = [];
  for (const b of best) out.push(...natureVariants(compose(b.ids, state.tier), 3).map((v) => ({ ...v, label: v.f.name })));
  return out;
}
async function start() {
  const f = state.teams[team], foes = foesOf(), my = ++run, live = () => my === run;
  if (goal !== 'counter' && check(f).length) return toast(check(f)[0]);
  if (!foes.length) return toast('Aucun adversaire prêt : il lui faut des ninjas et des stats.');
  result = null; draw();
  try {
    let v; const ids = who ? [who] : undefined;
    if (goal === 'nature') v = natureVariants(f, 80); else if (goal === 'awakening') v = awakeningVariants(f); else if (goal === 'stat') v = statVariants(f); else if (goal === 'swap') v = swapVariants(f, state.tier, allowed()).filter((x) => !who || x.who === who); else if (goal === 'counter') v = await counter(foes, live);
    else { // équipement : les sets complets d'abord, puis les mélanges des meilleurs pour chaque ninja
      const full = gearVariants(f, ids), first = await rank(full, foes, { n: 10, final: 24, keep: 120, live, onStep: progress('Sets complets') }); if (!live()) return;
      const by = {}; for (const r of first) { const x = full[r.i]; ((by[x.who] ||= { gear: [], acc: [] })[x.kind]).push(x.set); }
      v = [...first.slice(0, 40).map((r) => full[r.i]), ...Object.entries(by).flatMap(([id, x]) => gearMixes(f, id, x.gear.slice(0, 5), x.acc.slice(0, 5)))];
    }
    if (!live()) return; if (!v.length) throw new Error('Rien à essayer ici : il manque des ninjas, des stats ou des éveils.');
    const base = goal === 'counter' ? null : { label: 'Actuelle', f }, list = base ? [base, ...v] : v;
    const r = await rank(list, foes, goal === 'stat' ? { n: 300, final: 1000, keep: 20, live, onStep: progress('Combats') } : { n: 16, final: 400, keep: goal === 'counter' ? 30 : 14, live, onStep: progress('Combats') }); if (!live()) return;
    let now = r.find((x) => base && x.i === 0); if (base && !now) [now] = await rank([base.f], foes, { n: 400, final: 400 });
    if (!live()) return; result = { base: now, rows: r.filter((x, k) => (base ? x.i !== 0 : r.findIndex((y) => list[y.i].label === list[x.i].label) === k)).map((x) => ({ ...x, v: list[x.i] })), foes: foes.length, count: v.length, team };
  } catch (e) { if (live()) result = { error: e.message }; }
  if (live()) draw();
}
function table() {
  if (!result) return run ? '' : html`<p class="note">Choisis une question, puis « Chercher ».</p>`;
  if (result.error) return html`<p class="warn">${result.error}</p>`;
  const b = result.base, better = b ? result.rows.filter((x) => x.score > b.score + 0.003) : result.rows;
  const top = Math.max(0.01, ...better.map((x) => (b ? x.score - b.score : x.score)));
  return html`${b ? html`<p>Aujourd’hui : <strong>${pct(b.win)}</strong> de victoires en ${num(b.rounds)} rounds${result.foes > 1 ? `, en moyenne contre ${result.foes} formations` : ''}. ${result.count} changements essayés.</p>` : html`<p>Avec des stats types du ${TIERS[state.tier].label.toLowerCase()}.</p>`}
    ${before ? html`<p><button class="btn" data-undo>Annuler le dernier changement</button></p>` : ''}
    ${better.length ? html`<ol class="gains">${better.slice(0, 10).map((x) => html`<li><div><strong>${x.v.label}</strong><small>${pct(x.win)} de victoires${b ? ` (${x.win >= b.win ? '+' : '−'}${num(100 * Math.abs(x.win - b.win))} points)` : ''}, ${num(100 * Math.abs(x.margin))} % de PV ${x.margin >= 0 ? 'd’avance' : 'de retard'}, ${num(x.rounds)} rounds</small><i style="width:${(100 * (b ? x.score - b.score : x.score) / top).toFixed(0)}%"></i></div>${goal === 'stat' ? '' : html`<button class="btn" data-apply="${result.rows.indexOf(x)}">${goal === 'counter' ? 'Mettre dans l’arène' : 'Appliquer'}</button>`}</li>`)}</ol><p class="note">${goal === 'swap' ? 'Le remplaçant garde le même investissement (stats ajustées à sa carte) et les natures sont refaites.' : goal === 'gear' ? 'Les stats de l’écran sont ajustées aux bonus de chaque set.' : 'Classement : victoires d’abord, puis PV restants.'}</p>` : html`<p><strong>Rien de mieux que l’actuel.</strong> Essaie une autre question, ou un autre adversaire.</p>`}`;
}
function draw() {
  const f = state.teams[team], pick = ['gear', 'swap'].includes(goal), own = ['swap', 'counter'].includes(goal);
  render(root, html`<div class="band ask s${team}"><h1>Que changer ?</h1>
    <div class="chips">${state.teams.map((x, t) => html`<button data-team="${t}" aria-pressed="${String(t === team)}">${x.name}</button>`)}</div>
    <div class="goals">${Object.entries(GOALS).map(([k, [l, d]]) => html`<button data-goal="${k}" aria-pressed="${String(k === goal)}"><strong>${l}</strong><small>${d}</small></button>`)}</div>
    <div class="tools"><label>Contre<select id="at-vs"><option value="foe">${state.teams[1 - team].name}</option><option value="all" ${versus === 'all' ? 'selected' : ''}>Toutes mes formations enregistrées</option></select></label>
    ${pick ? html`<label>Ninja<select id="at-who"><option value="">Tous</option>${f.members.map((m) => html`<option value="${m.id}" ${m.id === who ? 'selected' : ''}>${ninjaById.get(m.id).name}</option>`)}</select></label>` : ''}
    ${own ? html`<label>Palier<select id="at-tier">${Object.entries(TIERS).map(([k, t]) => html`<option value="${k}" ${k === state.tier ? 'selected' : ''}>${t.label}</option>`)}</select></label><label class="check"><input id="at-own" type="checkbox" ${state.onlyOwned ? 'checked' : ''}> Seulement mes ninjas (${(state.owned || []).length} cochés)</label>` : ''}
    <button class="btn main" data-start>Chercher</button></div></div><div class="band"><div id="at-run" aria-live="polite">${table()}</div></div>`);
}
export function show(el) { root = el; draw(); }
export function hide() { run++; }
export function onClick(e) {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if (s.team) { team = +s.team; who = ''; result = null; run++; draw(); } else if (s.goal) { goal = s.goal; result = null; run++; draw(); } else if (s.start != null) start(); else if (s.undo != null) { state.teams[before.t] = before.f; before = null; result = null; save(); toast('Changement annulé.'); draw(); } else if (s.apply) { const v = result.rows[+s.apply].v, t = goal === 'counter' ? team : result.team; before = { t, f: state.teams[t] }; state.teams[t] = { ...structuredClone(v.f), name: goal === 'counter' ? v.f.name : state.teams[t].name }; save(); toast('Appliqué. L’arène est à jour.'); result = null; if (goal === 'counter') location.hash = 'arene'; else start(); }
}
export function onChange(e) { const t = e.target; if (t.id === 'at-vs') versus = t.value; if (t.id === 'at-who') who = t.value; if (t.id === 'at-tier') state.tier = t.value; if (t.id === 'at-own') state.onlyOwned = t.checked; save(); }
