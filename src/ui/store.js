// État de l'application, gardé dans le navigateur.
import { NINJAS, ninjaById, addNinja } from '../data/index.js';
import { defaultRules } from '../engine/rules.js';
import { compose } from '../core/propose.js';
import { fromText } from '../core/files.js';

const KEY = 'myninja-arene-1', OLD = 'myninja-sim-v3';
// Deux formations d'exemple, avec des stats types : la page s'ouvre sur un vrai combat.
export const examples = () => [
  compose(['sai-knight', 'cyber-naruto', 'neji-ying-yang', 'uzumaki-menma'], 'T3', 'Exemple orange'),
  compose(['hinata-soccer', 'reanimated-deidara', 'sakura-tsunade', 'tayuya-cursed'], 'T3', 'Exemple violet'),
];
export const emptyTeam = (name) => ({ name, type: '', mainTalents: [], members: [] });
export const state = { teams: null, saved: [], rules: defaultRules(), tier: 'T3', customs: [], meta: null };

export function load() {
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch { /* stockage indisponible */ }
  if (s) { for (const c of s.customs || []) addNinja(c); Object.assign(state, s, { rules: { ...defaultRules(), ...s.rules }, meta: null }); }
  for (const f of [...(state.teams || []), ...state.saved]) f.members = f.members.filter((m) => ninjaById.has(m.id));
  if (!s) { try { const o = localStorage.getItem(OLD); if (o) { const d = JSON.parse(o); state.saved = fromText(JSON.stringify(d.saved || []) === '[]' ? '[{}]' : JSON.stringify(d.saved)).map((x) => x.formation); } } catch { /* rien à reprendre */ } }
  if (!state.teams?.length) state.teams = examples();
}
let t = 0;
function write() { clearTimeout(t); t = 0; try { const { meta, ...s } = state; localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage plein ou refusé */ } }
export function save() { clearTimeout(t); t = setTimeout(write, 200); }
addEventListener('pagehide', () => { if (t) write(); });
export const customs = () => state.customs;
export function registerCustom(n) { addNinja(n); state.customs = [...state.customs.filter((x) => x.id !== n.id), n]; save(); }
export { NINJAS };
