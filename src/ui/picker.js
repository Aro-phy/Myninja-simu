// Choix d'un ninja : recherche par nom ou par capacité, filtres par poste.
import { $, html, norm, render } from './dom.js';
import { NINJAS } from '../data/index.js';
import { plate } from './token.js';
import { ROLE_FR, tags } from '../core/describe.js';
import { LIMITS } from '../core/formation.js';

const T = new Map(); export const tagsOf = (n) => { if (!T.has(n)) T.set(n, tags(n)); return T.get(n); };
export const TAGS = ['contrôle', 'anti-contrôle', 'soin', 'anti-soin', 'pénétration', 'esquive totale', 'dégâts sur la durée', 'dissipe les bonus', 'purifie', 'vole la fury', 'renvoi', 'résurrection'];
const KNOWN = new Set(TAGS.map(norm));
export function matches(n, q) { const w = norm(q).split(/\s+/).filter(Boolean), mine = tagsOf(n).map(norm), hay = norm(`${n.name} ${n.alt || ''} ${mine.join(' ')}`); return w.every((x) => (KNOWN.has(x) ? mine.includes(x) : hay.includes(x))); }
const recent = (n) => (n.custom ? 1e9 : n.card ? Math.max(n.card[0], n.card[1]) : 0);

export function openPicker({ role, team, onPick, title = 'Choisir un ninja' }) {
  const d = $('#picker'); let q = '', r = role || '', tag = '';
  const used = new Set(team.members.map((m) => m.id)), count = (x) => team.members.filter((m) => { const n = NINJAS.find((y) => y.id === m.id); return n && !n.isMain && n.role === x; }).length;
  const list = () => NINJAS.filter((n) => !used.has(n.id) && (!r || n.role === r) && (n.isMain || count(n.role) < LIMITS[n.role]) && (!tag || tagsOf(n).includes(tag)) && matches(n, q)).sort((a, b) => (b.isMain ? 1 : 0) - (a.isMain ? 1 : 0) || recent(b) - recent(a));
  const draw = () => { const l = list(); render($('.res', d), l.length ? l.slice(0, 90).map((n) => html`<button class="row" data-id="${n.id}">${plate(n.id, 'none')}<span><strong>${n.name}</strong><small>${ROLE_FR[n.role]}${tagsOf(n).length ? ` · ${tagsOf(n).slice(0, 4).join(', ')}` : ''}</small></span></button>`) : html`<p class="empty">Aucun ninja libre ne correspond. Enlève un filtre, ou libère une place à ce poste.</p>`); };
  render(d, html`<header><h2>${title}</h2><button class="x" data-close aria-label="Fermer">Fermer</button></header>
    <input id="pick-q" type="search" placeholder="Nom ou capacité : sarada, soin, contrôle…" autocomplete="off">
    <div class="chips" id="pick-r">${['', 'vanguard', 'assaulter', 'supporter'].map((x) => html`<button data-r="${x}" aria-pressed="${String(x === r)}">${x ? ROLE_FR[x] : 'Tous'}</button>`)}<select id="pick-t" aria-label="Capacité"><option value="">Toutes capacités</option>${TAGS.map((x) => html`<option>${x}</option>`)}</select></div><div class="res"></div>`);
  d.onclick = (e) => { if (e.target === d || e.target.closest('[data-close]')) return d.close(); const b = e.target.closest('[data-id]'); if (b) { d.close(); onPick(b.dataset.id); return; } const f = e.target.closest('[data-r]'); if (f) { r = f.dataset.r; d.querySelectorAll('[data-r]').forEach((x) => x.setAttribute('aria-pressed', String(x === f))); draw(); } };
  d.oninput = (e) => { if (e.target.id === 'pick-q') q = e.target.value; if (e.target.id === 'pick-t') tag = e.target.value; draw(); };
  draw(); d.showModal(); if (matchMedia('(pointer:fine)').matches) $('#pick-q').focus();
}
