// Arène : les deux formations face à face, le verdict calculé en continu et le combat rejoué pas à pas.
import { $, big, copy, html, num, pct, render, toast } from './dom.js';
import { ninjaById } from '../data/index.js';
import { check } from '../core/formation.js';
import { ROLE_FR } from '../core/describe.js';
import { rankNatures, withNatures } from '../core/natures.js';
import { toFile } from '../core/files.js';
import { compute } from './compute.js';
import { diagnose } from './diagnose.js';
import { swap } from '../core/propose.js';
import { defaultPost, tierStats } from '../core/tiers.js';
import { openEditor } from './editor.js';
import { openFilm } from './film.js';
import { openPicker } from './picker.js';
import { openReplay } from './replay.js';
import { plate } from './token.js';
import { emptyTeam, examples, save, state } from './store.js';

const ROWS = ['supporter', 'assaulter', 'vanguard'];
const LANES = ['Proche', 'Milieu', 'Loin'];
let last = null, ticket = 0, root = null, picked = null;
export const lastResult = () => last;

const at = (team, role, pos) => team.members.find((m) => ninjaById.get(m.id).role === role && (role === 'vanguard' || (m.pos || 0) === pos));
export function slot(team, t, role, pos) {
  const m = at(team, role, pos);
  if (!m) return html`<button class="slot empty" data-add="${t}:${role}:${pos}" aria-label="Ajouter : ${ROLE_FR[role]}, ${LANES[pos]}"><span>+</span><small>${ROLE_FR[role]}</small></button>`;
  const n = ninjaById.get(m.id);
  return html`<div class="slot" draggable="true" data-ninja="${t}:${m.id}"><button class="open" data-edit="${t}:${m.id}" aria-label="Fiche de ${n.name}">${plate(m.id, m.nature)}<strong>${n.name}</strong>${m.stats?.atk ? (m.est ? html`<small>stats types</small>` : '') : html`<em>stats à remplir</em>`}</button>${n.isMain ? '' : html`<button class="change" data-change="${t}:${m.id}" aria-label="Changer ${n.name}">Changer</button>`}</div>`;
}
export const field = (team, t, cell = slot) => html`<div class="grid">${ROWS.map((r) => html`<div class="rank ${r}">${(r === 'vanguard' ? [1] : [0, 1, 2]).map((p) => cell(team, t, r, p))}</div>`)}</div>`;

const side = (t) => { const f = state.teams[t], errors = check(f); return html`<section class="side s${t}" aria-label="Formation ${t ? 'violette' : 'orange'}">
  <header><input id="team-${t}" class="name" data-name="${t}" value="${f.name}" aria-label="Nom de la formation" autocomplete="off">
  <select id="more-${t}" data-more="${t}" aria-label="Actions"><option value="">Actions</option><option value="save">Enregistrer dans mes formations</option><option value="copy">Copier en texte</option><option value="fill">Stats types pour toute l’équipe</option><option value="nature">Choisir les meilleures natures</option><option value="type">Type : ${f.type === 'tank' ? 'tank' : f.type === 'dps' ? 'dégâts' : 'libre'} (changer)</option><option value="clear">Vider</option></select></header>
  ${field(f, t)}<div class="tools"><button class="btn" data-film="${t}">Lire mes stats en vidéo</button></div>${errors.length ? html`<p class="warn">${errors.join(' ')}</p>` : ''}</section>`; };

const bars = (r) => { const rows = [['dealt', 'Dégâts infligés'], ['taken', 'Dégâts subis'], ['healed', 'Soins donnés']]; return html`<div class="who">${[0, 1].map((t) => html`<div class="s${t}"><h3>${state.teams[t].name}</h3>${r.units.filter((u) => u.team === t).map((u) => html`<div class="unit"><b>${u.name}</b><small>vivant à la fin ${pct(u.alive / r.n)}${u.ccTurns / r.n >= 0.05 ? `, perd ${num(u.ccTurns / r.n)} tour${u.ccTurns / r.n >= 2 ? 's' : ''} sur ${num((u.turns + u.ccTurns) / r.n)}` : ''}${u.ccGiven / r.n >= 0.05 ? `, pose ${num(u.ccGiven / r.n)} contrôle${u.ccGiven / r.n >= 2 ? 's' : ''}` : ''}</small>${rows.map(([k, l]) => { const max = Math.max(1, ...r.units.map((x) => x[k])); return u[k] > max * 0.002 ? html`<div class="bar ${k}"><span>${l}</span><i style="width:${(60 * u[k] / max).toFixed(1)}%"></i><b>${big(u[k] / r.n)}</b></div>` : ''; })}</div>`)}</div>`)}</div>`; };

function verdict() {
  const el = $('#verdict'); if (!el) return;
  const err = state.teams.find((f) => check(f).length || !f.members.some((m) => m.stats?.atk));
  if (err) { render(el, html`<p class="big">En attente</p><p>${check(err)[0] || `Il manque les stats de « ${err.name} » : touche un ninja, puis « Mettre des stats types » ou recopie ton écran.`}</p>`); render($('#report'), ''); return; }
  if (!last) { render(el, html`<p class="big">…</p><p>Combats en cours</p>`); return; }
  const r = last, a = (r.wins[0] + r.draws / 2) / r.n, w = a >= 0.5 ? 0 : 1;
  const fast = r.first[0] >= r.first[1] ? 0 : 1;
  render(el, html`<p class="big w${w}">${pct(w ? 1 - a : a)}</p><p><strong>${state.teams[w].name}</strong> ${Math.abs(a - 0.5) < 0.06 ? 'a un léger avantage' : 'gagne'}, sur ${r.n} combats</p>
    <div class="scale" role="img" aria-label="Orange ${pct(a)}, violet ${pct(1 - a)}"><i style="width:${(100 * a).toFixed(1)}%"></i></div>
    <p class="note">${num(r.rounds / r.n)} rounds en moyenne. ${state.teams[fast].name} joue en premier.</p>
    <div class="tools"><button class="btn main" data-replay>Voir un combat</button><button class="btn" data-swap>Échanger les camps</button></div>`);
  const peak = Math.max(...r.dist), used = r.dist.map((v, i) => [i, v]).filter((x) => x[0] && (x[1] || x[0] <= 20));
  render($('#report'), html`<div class="band"><h2>Ce qui décide ce combat</h2><ul class="diag">${diagnose(r, state.teams).map((d) => html`<li class="${d.team == null ? '' : `s${d.team}`}"><strong>${d.title}</strong> ${d.text}</li>`)}</ul></div>
    <div class="band pale"><h2>Qui fait quoi</h2><p class="note">Moyenne par combat.</p>${bars(r)}</div>
    <div class="band"><h2>Durée des combats</h2><div class="dist">${used.map(([i, v]) => html`<div class="${v === peak ? 'peak' : ''}" title="Round ${i} : ${pct(v / r.n)}"><b>${v / r.n >= 0.05 ? pct(v / r.n) : ''}</b><i style="height:${peak ? (100 * v / peak).toFixed(0) : 0}%"></i><span>${i}</span></div>`)}</div><p class="note">Nombre de rounds.${r.timeouts / r.n >= 0.01 ? ` ${pct(r.timeouts / r.n)} des combats vont à la limite de ${state.rules.maxRounds} rounds, où le plus de PV restants gagne.` : ''}</p></div>`);
}
export async function update() {
  save(); const my = ++ticket;
  if (state.teams.some((f) => check(f).length || !f.members.some((m) => m.stats?.atk))) { last = null; verdict(); return; }
  const [A, B] = state.teams;
  try { for (const n of [60, 1000]) { const r = await compute({ type: 'series', A, B, n }, 'arena'); if (my !== ticket) return; last = r; verdict(); } } catch (e) { if (my === ticket) { last = null; render($('#verdict'), html`<p>Combat impossible : ${e.message}</p>`); } }
}
export function draw(el = root) {
  root = el;
  render(el, html`<div class="field">${side(0)}<div id="verdict" aria-live="polite"></div>${side(1)}</div><div id="report"></div>`);
  verdict();
}
export function show(el) { draw(el); update(); }

const blank = (team, id, pos) => { const m = { id, pos, natureLevel: 1, nature: 'none', stats: {}, gear: Array(6).fill(null), acc: Array(4).fill(null) }; m.stats = tierStats(m, defaultPost(m, team), state.tier); m.est = true; return m; };
const refresh = () => { draw(); update(); };
// Le remplaçant hérite de l'investissement de l'ancien : stats ajustées à sa carte, équipement et nature gardés.
function change(t, id, reopen) {
  const team = state.teams[t], old = team.members.find((m) => m.id === id);
  openPicker({ role: ninjaById.get(id).role, title: `À la place de ${ninjaById.get(id).name}`, team: { ...team, members: team.members.filter((m) => m !== old) }, onPick: (nid) => {
    const i = state.teams[t].members.findIndex((m) => m.id === id), next = swap(state.teams[t], id, nid, state.tier).members[i];
    next.nature = old.nature; if (next.stats?.atk) next.est = true; else Object.assign(next, blank(team, nid, old.pos), { gear: old.gear, acc: old.acc, nature: old.nature });
    state.teams[t].members[i] = next; refresh(); toast(`${ninjaById.get(nid).name} est en place, avec le même investissement que ${ninjaById.get(id).name}.`); if (reopen) edit(t, nid);
  } });
}
function edit(t, id) {
  const team = state.teams[t], member = team.members.find((m) => m.id === id);
  openEditor({ team, member, onChange: refresh, onRemove: () => { team.members = team.members.filter((m) => m !== member); refresh(); }, onReplace: () => change(t, id, true) });
}
export function onClick(e) {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset, cut = (x) => { const i = x.indexOf(':'); return [+x.slice(0, i), x.slice(i + 1)]; };
  if (s.add) { const [t, role, pos] = s.add.split(':'), team = state.teams[+t]; openPicker({ role, team, onPick: (id) => { team.members.push(blank(team, id, role === 'vanguard' ? 0 : +pos)); refresh(); } }); } else if (s.edit) edit(...cut(s.edit)); else if (s.change) change(...cut(s.change)); else if (s.film) openFilm({ team: state.teams[+s.film], blank, onDone: refresh }); else if (s.swap != null) { state.teams.reverse(); last = null; refresh(); } else if (s.replay != null) openReplay();
}
export function onChange(e) {
  const t = e.target;
  if (t.dataset.name) { state.teams[+t.dataset.name].name = t.value.trim() || 'Sans nom'; save(); verdict(); return; }
  if (!t.dataset.more) return; const i = +t.dataset.more, f = state.teams[i], v = t.value; t.value = '';
  if (v === 'save') { const k = state.saved.findIndex((x) => x.name === f.name); if (k >= 0) state.saved[k] = structuredClone(f); else state.saved.push(structuredClone(f)); save(); toast(k >= 0 ? `« ${f.name} » mise à jour.` : `« ${f.name} » enregistrée.`); } else if (v === 'copy') copy(JSON.stringify(toFile(f), null, 1), 'Formation copiée : colle-la où tu veux.'); else if (v === 'nature' && f.members.length > 1) { const r = rankNatures(f, 1)[0]; state.teams[i] = withNatures(f, r.nat); toast(`Natures choisies : ${r.bonus} ninja${r.bonus > 1 ? 's reçoivent' : ' reçoit'} un bonus.`); draw(); update(); } else if (v === 'fill') { for (const m of f.members) { m.stats = tierStats(m, defaultPost(m, f), state.tier); m.est = true; } toast('Stats types appliquées à toute l’équipe.'); refresh(); } else if (v === 'type') { f.type = { '': 'dps', dps: 'tank', tank: '' }[f.type || '']; draw(); update(); } else if (v === 'clear') { state.teams[i] = emptyTeam(f.name); last = null; draw(); update(); }
}
// Glisser un ninja sur une place de la même ligne échange les positions.
export function onDrag(e) {
  const b = e.target.closest?.('.slot'); if (!b) return;
  if (e.type === 'dragstart') { picked = b.dataset.ninja; return; } if (!picked) return; e.preventDefault(); if (e.type !== 'drop') return;
  const [t, id] = [+picked[0], picked.slice(2)], team = state.teams[t], m = team.members.find((x) => x.id === id), role = ninjaById.get(id).role; picked = null;
  const to = b.dataset.add ? b.dataset.add.split(':') : null, o = b.dataset.ninja && +b.dataset.ninja[0] === t ? team.members.find((x) => x.id === b.dataset.ninja.slice(2)) : null;
  if (to && +to[0] === t && to[1] === role) m.pos = +to[2]; else if (o && ninjaById.get(o.id).role === role) [m.pos, o.pos] = [o.pos, m.pos]; else return toast('Un ninja reste sur sa ligne : avant-garde, attaquant ou support.');
  draw(); update();
}
export const reset = () => { state.teams = examples(); last = null; };
