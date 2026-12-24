// Mes formations : bibliothèque, import, export, et tableau « qui bat qui ».
import { $, copy, html, num, pct, render, toast } from './dom.js';
import { ninjaById } from '../data/index.js';
import { check } from '../core/formation.js';
import { fromText, toFile } from '../core/files.js';
import { compute } from './compute.js';
import { plate } from './token.js';
import { registerCustom, save, state } from './store.js';

let root = null, grid = null, run = 0, undo = null;
const all = () => [...state.saved.map((f, i) => ({ f, key: `s${i}` })), ...(state.meta?.formations || []).map((f, i) => ({ f, key: `m${i}` }))];
const find = (k) => (k[0] === 's' ? state.saved : state.meta.formations)[+k.slice(1)];
const faces = (f) => html`<span class="faces">${f.members.filter((m) => !ninjaById.get(m.id).isMain).map((m) => plate(m.id, m.nature))}</span>`;
const card = ({ f, key }) => html`<li class="form"><div>${faces(f)}<strong>${f.name}</strong><small>${f.members.filter((m) => !ninjaById.get(m.id).isMain).map((m) => ninjaById.get(m.id).name).join(', ')}</small>${f.note ? html`<p>${f.note}</p>` : ''}</div>
  <div class="tools"><button class="btn a" data-load="0:${key}">Côté orange</button><button class="btn b" data-load="1:${key}">Côté violet</button>${key[0] === 's' ? html`<button class="btn" data-copy="${key}">Copier</button><button class="btn" data-del="${key}">Supprimer</button>` : ''}</div></li>`;
const shade = (v) => `background:color-mix(in srgb, var(${v >= 0.5 ? '--a' : '--b'}) ${Math.round(Math.abs(v - 0.5) * 150)}%, var(--bg))`;

async function matrix() {
  const list = all().map((x) => x.f).filter((f) => !check(f).length && f.members.some((m) => m.stats?.atk)).slice(0, 14), my = ++run;
  if (list.length < 2) return toast('Il faut au moins deux formations avec des stats.');
  grid = { list, W: list.map(() => list.map(() => null)) }; draw();
  const jobs = []; for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) jobs.push(compute({ type: 'series', A: list[i], B: list[j], n: 200 }).then((r) => { const w = (r.wins[0] + r.draws / 2) / r.n; grid.W[i][j] = w; grid.W[j][i] = 1 - w; }));
  await Promise.all(jobs); if (my !== run) return;
  const m = grid.W.map((r) => r.filter((x) => x != null).reduce((a, x) => a + x, 0) / (list.length - 1)), o = m.map((_, i) => i).sort((a, b) => m[b] - m[a]);
  grid = { list: o.map((i) => list[i]), W: o.map((i) => o.map((j) => grid.W[i][j])), mean: o.map((i) => m[i]) }; draw();
}
const matrixView = () => html`<div class="scroll"><table class="matrix"><thead><tr><th>Formation</th><th>Moyenne</th>${grid.list.map((_, i) => html`<th>${i + 1}</th>`)}</tr></thead><tbody>${grid.list.map((f, i) => html`<tr><th>${i + 1}. ${f.name}</th><td><b>${grid.mean ? pct(grid.mean[i]) : '…'}</b></td>${grid.W[i].map((v, j) => (i === j ? html`<td class="self"></td>` : html`<td style="${v == null ? '' : shade(v)}" title="${f.name} contre ${grid.list[j].name}">${v == null ? '…' : num(Math.round(100 * v))}</td>`))}</tr>`)}</tbody></table></div><p class="note">Chaque case : pourcentage de victoires de la ligne contre la colonne, sur 200 combats.</p>`;

function draw() {
  render(root, html`<div class="band"><h1>Mes formations</h1>${undo ? html`<p><button class="btn" data-undo>Rétablir « ${undo.f.name} »</button></p>` : ''}
    ${state.saved.length ? html`<ul class="forms">${state.saved.map((f, i) => card({ f, key: `s${i}` }))}</ul>` : html`<p>Aucune formation enregistrée. Dans l’arène, ouvre « Actions » puis « Enregistrer dans mes formations ».</p>`}
    <details><summary>Importer une formation</summary><textarea id="fo-text" rows="5" placeholder="Colle ici le texte d’une formation (les fichiers de l’ancien simulateur marchent aussi)."></textarea><div class="tools"><button class="btn main" data-import>Importer</button><label class="btn">Choisir un fichier<input id="fo-file" type="file" accept=".json,application/json,text/plain" hidden></label></div></details>
    ${state.saved.length ? html`<p><button class="btn" data-copyall>Copier toutes mes formations</button></p>` : ''}</div>
    <div class="band pale"><h2>Qui bat qui</h2><button class="btn main" data-matrix>Comparer mes formations</button>${grid ? matrixView() : ''}</div>
    ${state.meta ? html`<div class="band"><h2>${state.meta.title}</h2><p>${state.meta.intro}</p><ul class="forms">${state.meta.formations.map((f, i) => card({ f, key: `m${i}` }))}</ul></div>` : ''}`);
}
function take(text) { try { const l = fromText(text, registerCustom); for (const x of l) state.saved.push(x.formation); save(); draw(); const w = l.flatMap((x) => x.warnings); toast(`${l.length} formation${l.length > 1 ? 's importées' : ' importée'}.${w.length ? ` ${w.slice(0, 2).join(' ')}` : ''}`); } catch (e) { toast(e instanceof SyntaxError ? 'Ce texte n’est pas une formation : copie-le en entier, accolades comprises.' : e.message); } }
export function show(el) { root = el; draw(); }
export function hide() { run++; }
export function onClick(e) {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if (s.load) { const t = +s.load[0], f = structuredClone(find(s.load.slice(2))); delete f.note; state.teams[t] = f; save(); location.hash = 'arene'; } else if (s.copy) copy(JSON.stringify(toFile(find(s.copy)), null, 1), 'Formation copiée.'); else if (s.copyall != null) copy(JSON.stringify(state.saved.map(toFile)), 'Toutes tes formations sont copiées.'); else if (s.del) { const i = +s.del.slice(1); undo = { i, f: state.saved[i] }; state.saved.splice(i, 1); grid = null; save(); draw(); } else if (s.undo != null) { state.saved.splice(undo.i, 0, undo.f); undo = null; save(); draw(); } else if (s.import != null) take($('#fo-text').value); else if (s.matrix != null) matrix();
}
export async function onChange(e) { if (e.target.id === 'fo-file' && e.target.files[0]) take(await e.target.files[0].text()); }
