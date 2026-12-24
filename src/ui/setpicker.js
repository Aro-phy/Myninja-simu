// Choix d'un set : recherche par nom ou par bonus, puis pose sur toutes les pièces ou sur une partie.
import { $, html, norm, render } from './dom.js';
import { ACC, GEAR, accById, gearById } from '../data/index.js';
import { line, signed, talent } from '../core/describe.js';
import { ACC_PAIRS, PAIR_FR } from '../core/formation.js';
import { STAT_FR } from '../engine/stats.js';

const COUNTS = [2, 4, 6];
const QUICK = ['attaque', 'Dégâts', 'PV', 'Absorption', 'vitesse', 'chance de contrôle', 'résistance au contrôle', 'dégâts finaux', 'pénétration', 'soin'];
const byName = (a, b) => a.name.localeCompare(b.name);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const GEAR_PLACES = [['all', 'Les 6 pièces'], ['0', 'Pièces 1 et 2'], ['1', 'Pièces 3 et 4'], ['2', 'Pièces 5 et 6']];
export const ACC_PLACES = [['all', 'Les 8 accessoires'], ...ACC_PAIRS.map((p, i) => [String(i), `Paire ${PAIR_FR[p]}`])];

// Bonus d'un set là où on le pose : les bonus « soi-même » additionnés, puis les effets de combat.
export function bonuses(set, kind, place) {
  const effects = kind === 'gear' ? COUNTS.filter((n) => place === 'all' || n === 2).flatMap((n) => set.tiers[n] || [])
    : place === 'all' ? [...ACC_PAIRS.flatMap((p) => set.pairs[p] || []), ...(set.full || [])] : set.pairs[ACC_PAIRS[+place]] || [];
  const sum = new Map(), rest = [];
  for (const e of effects) {
    if (!e.on && e.to === 'self' && !e.scale && !e.hpBelow && !e.status && !e.immune) for (const m of e.mods || []) sum.set(m.stat, (sum.get(m.stat) || 0) + m.value);
    else rest.push(line(talent(e)));
  }
  return { stats: [...sum].map(([stat, v]) => `${STAT_FR[stat] || stat} ${signed(v)} %`), effects: rest };
}
const TEXT = new Map();
const textOf = (set, kind, place) => { const k = `${kind}${place}${set.id}`; if (!TEXT.has(k)) { const b = bonuses(set, kind, place); TEXT.set(k, { name: norm(set.name), all: norm([set.name, ...b.stats, ...b.effects].join(' ')), ...b }); } return TEXT.get(k); };
export function findSets(kind, place, query) {
  const words = norm(query).split(/\s+/).filter(Boolean);
  const phrase = QUICK.map(norm).includes(norm(query)) ? [norm(query)] : words;
  // « Dégâts » et « attaque » sont dans presque tous les textes : un mot-clé rapide cherche la stat elle-même et classe par valeur
  const quick = QUICK.find((x) => norm(x) === norm(query)), value = (t) => { const s = t.stats.find((x) => norm(x).startsWith(`${norm(quick)} `)); return s ? parseFloat(s.replace(/^[^+−]*/, '').replace('−', '-').replace(',', '.')) : 0; };
  const list = (kind === 'gear' ? GEAR : ACC).map((set) => ({ set, t: textOf(set, kind, place) }));
  if (quick && !['pénétration', 'soin'].includes(quick)) return list.filter((x) => value(x.t) > 0).sort((a, b) => value(b.t) - value(a.t) || byName(a.set, b.set));
  return list.filter((x) => phrase.every((w) => x.t.all.includes(w))).sort((a, b) => (words.length ? Number(b.t.name.includes(words[0])) - Number(a.t.name.includes(words[0])) : 0) || byName(a.set, b.set));
}

export function openSetPicker({ kind, place = 'all', current = [], onPick }) {
  const d = $('#sets'), places = kind === 'gear' ? GEAR_PLACES : ACC_PLACES; let q = '', at = place;
  const here = () => new Set(at === 'all' ? current : kind === 'gear' ? current.slice(2 * at, 2 * at + 2) : [current[at]]);
  const list = () => {
    const l = findSets(kind, at, q), on = here();
    render($('.res', d), html`<button class="row" data-set=""><strong>Aucun set</strong></button>${l.map(({ set, t }) => html`<button class="row set" data-set="${set.id}" aria-pressed="${String(on.has(set.id))}"><span><strong>${set.name}${on.has(set.id) ? ' (porté)' : ''}</strong><small>${cap(t.stats.join(', ') || 'aucun bonus de stat')}</small>${t.effects.map((x) => html`<small class="proc">${x}</small>`)}</span></button>`)}${l.length ? '' : html`<p class="empty">Aucun set ne donne ce bonus ici. Essaie un autre mot, ou une autre place.</p>`}`);
  };
  const chips = () => { for (const b of d.querySelectorAll('[data-place]')) b.setAttribute('aria-pressed', String(b.dataset.place === at)); for (const b of d.querySelectorAll('[data-quick]')) b.setAttribute('aria-pressed', String(norm(b.dataset.quick) === norm(q))); };
  render(d, html`<header><h2>${kind === 'gear' ? 'Choisir un équipement' : 'Choisir des accessoires'}</h2><button class="x" data-close>Fermer</button></header>
    <input id="set-q" type="search" placeholder="Nom ou bonus : susano, vitesse, pénétration…" autocomplete="off" aria-label="Rechercher un set">
    <div class="chips wide" role="group" aria-label="Où le mettre">${places.map(([k, l]) => html`<button data-place="${k}">${l}</button>`)}</div>
    <div class="chips wide thin" role="group" aria-label="Bonus recherché">${QUICK.map((x) => html`<button data-quick="${x}">${cap(x)}</button>`)}</div><div class="res"></div>`);
  d.onclick = (e) => {
    const b = e.target.closest('button'); if (e.target === d || b?.dataset.close != null) return d.close(); if (!b) return;
    if (b.dataset.place) { at = b.dataset.place; chips(); list(); } else if (b.dataset.quick) { q = norm(q) === norm(b.dataset.quick) ? '' : b.dataset.quick; $('#set-q').value = q; chips(); list(); } else if (b.dataset.set != null) { d.close(); onPick(b.dataset.set || null, at); }
  };
  d.oninput = () => { q = $('#set-q').value; chips(); list(); };
  chips(); list(); d.showModal();
  if (matchMedia('(pointer:fine)').matches) $('#set-q').focus(); // au doigt, le clavier cacherait la liste
}
export const setName = (id) => gearById.get(id)?.name || accById.get(id)?.name || '';
