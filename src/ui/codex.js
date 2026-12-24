// Encyclopédie : ninjas et équipements, ninjas possédés, ajout d'un ninja depuis sa fiche anglaise.
import { $, html, norm, render, toast } from './dom.js';
import { ACC, GEAR, NINJAS, removeNinja } from '../data/index.js';
import { ROLE_FR, line, talent } from '../core/describe.js';
import { parseSheet } from '../core/parse-sheet.js';
import { PAIR_FR } from '../core/formation.js';
import { byName, kitView } from './editor.js';
import { TAGS, matches, tagsOf } from './picker.js';
import { plate } from './token.js';
import { registerCustom, save, state } from './store.js';

let root = null, q = '', role = '', tag = '', tab = 'ninjas', draft = null;
const lines = (l) => html`<ul class="lines">${l.map((e) => html`<li>${line(talent(e))}</li>`)}</ul>`;
const gearText = (g) => norm(`${g.name} ${Object.values(g.tiers || g.pairs || {}).flat().map((e) => line(talent(e))).join(' ')}`);
const TEXT = new Map(); const textOf = (g) => { if (!TEXT.has(g)) TEXT.set(g, gearText(g)); return TEXT.get(g); };

function list() {
  const el = $('#co-list'); if (!el) return; const own = new Set(state.owned || []);
  if (tab === 'ninjas') { const l = byName(NINJAS.filter((n) => !n.isMain && (!role || n.role === role) && (!tag || tagsOf(n).includes(tag)) && matches(n, q))); render(el, l.length ? html`<p class="note">${l.length} ninjas</p>${l.map((n) => html`<details class="entry" data-ninja="${n.id}"><summary>${plate(n.id, 'none')}<span><strong>${n.name}</strong><small>${ROLE_FR[n.role]}${tagsOf(n).length ? ` · ${tagsOf(n).join(', ')}` : ''}</small></span></summary><label class="check"><input type="checkbox" data-own="${n.id}" ${own.has(n.id) ? 'checked' : ''}> Je l’ai</label><div class="sheet"></div></details>`)}` : html`<p class="empty">Aucun ninja ne correspond.</p>`); return; }
  const src = tab === 'gear' ? GEAR : ACC, l = byName(src.filter((g) => norm(q).split(/\s+/).every((w) => textOf(g).includes(w))));
  render(el, html`<p class="note">${l.length} sets</p>${l.map((g) => html`<details class="entry"><summary><strong>${g.name}</strong></summary>${tab === 'gear' ? [2, 4, 6].filter((t) => g.tiers[t]?.length).map((t) => html`<h3>${t} pièces</h3>${lines(g.tiers[t])}`) : [...Object.entries(g.pairs).filter(([, v]) => v?.length).map(([k, v]) => html`<h3>Paire ${PAIR_FR[k]}</h3>${lines(v)}`), g.full?.length ? html`<h3>8 accessoires</h3>${lines(g.full)}` : '']}</details>`)}`);
}
function draw() {
  render(root, html`<div class="band"><h1>Ninjas et équipement</h1><div class="chips">${[['ninjas', 'Ninjas'], ['gear', 'Équipement'], ['acc', 'Accessoires'], ['add', 'Ajouter un ninja']].map(([k, l]) => html`<button data-tab="${k}" aria-pressed="${String(k === tab)}">${l}</button>`)}</div>
    ${tab === 'add' ? html`<p>Colle la fiche anglaise d’un ninja (talent, attaques, éveils). Le simulateur la traduit et signale ce qu’il n’a pas compris.</p><div class="tools"><label>Nom<input id="ad-name" autocomplete="off"></label><label>Poste<select id="ad-role">${Object.entries(ROLE_FR).map(([k, l]) => html`<option value="${k}">${l}</option>`)}</select></label></div><textarea id="ad-text" rows="9" aria-label="Fiche du ninja" placeholder="Talent: increase own HP by 30%…"></textarea><div class="tools"><button class="btn main" data-read>Lire la fiche</button></div><div id="ad-out"></div>
      ${state.customs.length ? html`<h2>Mes ajouts</h2><ul class="lines">${state.customs.map((n) => html`<li>${n.name} <button class="btn" data-drop="${n.id}">Retirer</button></li>`)}</ul>` : ''}`
    : html`<div class="tools"><input id="co-q" type="search" placeholder="${tab === 'ninjas' ? 'Nom ou capacité' : 'Nom ou bonus : critique, vitesse…'}" value="${q}" aria-label="Rechercher" autocomplete="off">${tab === 'ninjas' ? html`<select id="co-role" aria-label="Poste"><option value="">Tous postes</option>${Object.entries(ROLE_FR).map(([k, l]) => html`<option value="${k}" ${k === role ? 'selected' : ''}>${l}</option>`)}</select><select id="co-tag" aria-label="Capacité"><option value="">Toutes capacités</option>${TAGS.map((t) => html`<option ${t === tag ? 'selected' : ''}>${t}</option>`)}</select>` : ''}</div><div id="co-list"></div>`}</div>`);
  list();
}
function read() {
  const name = $('#ad-name').value.trim(), text = $('#ad-text').value; if (!name || !text.trim()) return toast('Il faut un nom et le texte de la fiche.');
  const r = parseSheet(text, { name, role: $('#ad-role').value }); draft = { ...r.ninja, name, role: $('#ad-role').value, custom: true, id: `perso-${norm(name).replace(/[^a-z0-9]+/g, '-')}` };
  render($('#ad-out'), html`<h2>Ce qui a été compris</h2>${r.unknown.length ? html`<p class="warn">${r.unknown.length} ligne${r.unknown.length > 1 ? 's' : ''} non comprise${r.unknown.length > 1 ? 's' : ''}, sans effet en combat :</p><ul class="lines">${r.unknown.map((x) => html`<li>${typeof x === 'string' ? x : x.text || x.line || JSON.stringify(x)}</li>`)}</ul>` : ''}${kitView(draft)}<button class="btn main" data-add>Ajouter ${name}</button>`);
}
export function show(el) { root = el; draw(); el.ontoggle = null; el.addEventListener('toggle', open, true); }
export function hide() { root?.removeEventListener('toggle', open, true); }
function open(e) { const d = e.target; if (!d.open || !d.dataset?.ninja) return; const s = $('.sheet', d); if (!s.firstChild) render(s, kitView(NINJAS.find((n) => n.id === d.dataset.ninja))); }
export function onClick(e) {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if (s.tab) { tab = s.tab; q = ''; draw(); } else if (s.read != null) read(); else if (s.add != null) { registerCustom(draft); toast(`${draft.name} est disponible dans l’arène.`); draft = null; draw(); } else if (s.drop) { const used = [...state.teams, ...state.saved].some((f) => f.members.some((m) => m.id === s.drop)); if (used) return toast('Ce ninja est dans une formation : retire-le d’abord.'); removeNinja(s.drop); state.customs = state.customs.filter((n) => n.id !== s.drop); save(); draw(); }
}
export function onInput(e) { const t = e.target; if (t.id === 'co-q') { q = t.value; list(); } if (t.id === 'co-role') { role = t.value; list(); } if (t.id === 'co-tag') { tag = t.value; list(); } if (t.dataset.own) { const o = new Set(state.owned || []); t.checked ? o.add(t.dataset.own) : o.delete(t.dataset.own); state.owned = [...o]; save(); } }
