// Point d'entrée : navigation entre les pages et chargement de l'état.
import { $, $$, toast } from './dom.js';
import { load, save, state } from './store.js';
import * as arena from './arena.js';
import * as atelier from './atelier.js';
import * as codex from './codex.js';
import * as formations from './formations.js';
import * as regles from './regles.js';

const PAGES = { arene: arena, ameliorer: atelier, formations, ninjas: codex, regles };
const main = $('main'); let page = null;
function go() {
  const key = location.hash.slice(1), next = PAGES[key] || arena;
  page?.hide?.(); page = next;
  main.className = PAGES[key] ? key : 'arene';
  $$('nav.pages a').forEach((a) => (a.hash.slice(1) === main.className ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  page.show(main); scrollTo(0, 0);
}
load();
main.addEventListener('click', (e) => page.onClick?.(e));
main.addEventListener('change', (e) => page.onChange?.(e));
main.addEventListener('input', (e) => page.onInput?.(e));
for (const type of ['dragstart', 'dragover', 'drop']) main.addEventListener(type, (e) => page.onDrag?.(e));
$$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
addEventListener('hashchange', go);
addEventListener('unhandledrejection', (e) => toast(`Erreur : ${e.reason?.message || e.reason}`));
go(); save();
// Analyses privées : fichier facultatif, absent de la version publique.
if (document.documentElement.dataset.meta) fetch(document.documentElement.dataset.meta).then((r) => (r.ok ? r.json() : null)).then((m) => { if (!m) return; state.meta = m; if (page === formations) page.show(main); }).catch(() => {});
