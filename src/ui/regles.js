// Règles de combat : ce qui est sûr, et les hypothèses que l'utilisateur peut basculer.
import { html, render, toast } from './dom.js';
import { RULES, defaultRules } from '../engine/rules.js';
import { save, state } from './store.js';

let root = null;
const FACTS = [
  ['Dégâts', '(Attaque − Défense) × (Dégâts − Absorption) × puissance de la technique × fury × (1 + dégâts finaux − réduction finale).'],
  ['Critique et blocage', 'Un critique fait +50 %, un blocage retire 33 %. La chance est la différence entre ton taux et celui de l’adversaire.'],
  ['Plafonds', 'Dégâts 800 %, Absorption 700 %. Critique, contre, attaque S et blocage : 90 %, plus les bonus « dépasse le plafond ».'],
  ['Fury', 'La spéciale part à 100 et remet la fury à 0. Une spéciale lancée à 122 fait 5,5 % de dégâts en plus.'],
  ['Contrôle', 'Chance écrite + bonus de contrôle du lanceur − résistance de la cible. Au-dessus de 100 %, il passe toujours.'],
  ['Natures', 'Eau > Feu > Vent > Foudre > Terre > Eau. Eau renforce Foudre, Foudre renforce Feu, Feu renforce Terre, Terre renforce Vent, Vent renforce Eau : +11 % de PV et +1 % d’attaque.'],
  ['Ordre', 'Le plus rapide agit en premier, et l’ordre est relu après chaque action. Au bout de 20 rounds, le plus de PV restants gagne.'],
  ['Pénétration', 'Elle part de l’attaque seule et ignore la défense : seule la résistance à la pénétration l’arrête.'],
];
const row = ([k, r]) => html`<label class="rule">${r.type === 'int' ? html`<input id="ru-${k}" data-rule="${k}" type="number" min="0" value="${state.rules[k]}">` : html`<input id="ru-${k}" data-rule="${k}" type="checkbox" ${state.rules[k] ? 'checked' : ''}>`}<span><strong>${r.label}</strong><small>${r.src}</small></span></label>`;
function draw() {
  const e = Object.entries(RULES);
  render(root, html`<div class="band"><h1>Règles du combat</h1><dl class="facts">${FACTS.map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl></div>
    <div class="band pale"><h2>Pas encore confirmé en jeu</h2><p>Bascule une règle : l’arène et les recherches la prennent aussitôt en compte.</p>${e.filter(([, r]) => !r.sure).map(row)}</div>
    <div class="band"><h2>Réglages connus</h2>${e.filter(([, r]) => r.sure).map(row)}<p><button class="btn" data-reset>Remettre les règles d’origine</button></p></div>`);
}
export function show(el) { root = el; draw(); }
export function onClick(e) { if (e.target.closest('[data-reset]')) { state.rules = defaultRules(); save(); draw(); toast('Règles d’origine remises.'); } }
export function onChange(e) { const k = e.target.dataset.rule; if (!k) return; const v = Math.round(+e.target.value); if (RULES[k].type === 'int') { state.rules[k] = k === 'maxRounds' ? Math.max(1, Math.min(100, v || RULES[k].v)) : Number.isFinite(v) && v >= 0 ? v : RULES[k].v; e.target.value = state.rules[k]; } else state.rules[k] = e.target.checked; save(); }
