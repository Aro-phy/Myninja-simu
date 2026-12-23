// Fiche d'un ninja de la formation : stats, équipement, nature et éveils, texte des compétences.
import { $, html, render, toast } from './dom.js';
import { ACC, GEAR, accById, gearById, ninjaById } from '../data/index.js';
import { EXTRA_FIELDS, FIELDS, STAT_FR } from '../engine/stats.js';
import { skillAwakenings, talentAwakenings } from '../engine/kit.js';
import { ACC_PAIRS, GEAR_SLOTS, PAIR_FR, gearEntries, isMagic } from '../core/formation.js';
import { NATURE_FR, ROLE_FR, line, skill, talent } from '../core/describe.js';
import { POSTS, TIERS, applyGear, panelMods, tierStats } from '../core/tiers.js';
import { plate } from './token.js';
import { state } from './store.js';

const parse = (s) => { const t = String(s).trim().replace(/\s/g, '').replace(',', '.').toLowerCase(), k = t.endsWith('md') ? 1e9 : t.endsWith('m') ? 1e6 : t.endsWith('k') ? 1e3 : 1; const v = parseFloat(t); return Number.isFinite(v) ? v * k : undefined; };
const show = (v) => (v == null ? '' : v >= 1e4 ? new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(v) : String(Math.round(v * 100) / 100).replace('.', ','));
let tab = 'stats', keep = true;

export function kitView(n, level, sk) {
  const t = talentAwakenings(n), s = skillAwakenings(n);
  const li = (l) => html`<ul class="lines">${l.map((d) => html`<li>${line(d)}</li>`)}</ul>`;
  return html`${n.base && Object.keys(n.base).length ? html`<p class="note">Carte : vitesse ${n.base.speed ?? '?'} %, Dégâts ${n.base.dr ?? '?'} %, Absorption ${n.base.air ?? '?'} % (déjà dans les stats de l’écran).</p>` : ''}
    <h3>Talent</h3>${li((n.talents || []).map(talent))}
    ${t.map((a, i) => html`<h3 class="${level != null && i >= level ? 'off' : ''}">Éveil ${i + 1}${a.name && !/^Éveil/.test(a.name) ? ` : ${a.name}` : ''}${a.replacePrevious ? ' (remplace le précédent)' : ''}${level != null && i >= level ? ' (non actif)' : ''}</h3>${li([...(a.talents || []).map(talent), ...(a.special ? skill(a.special) : []), ...skill({ hits: a.specialHits || [], effects: a.specialEffects || [] })])}`)}
    ${n.normal?.hits || n.normal?.effects ? html`<h3>Attaque normale${n.normal.name ? ` : ${n.normal.name}` : ''}</h3>${li(skill(n.normal))}` : ''}
    <h3>Spéciale${n.special?.name ? ` : ${n.special.name}` : ''}</h3>${li(skill(n.special))}
    ${s.map((a) => html`<h3 class="${sk === false ? 'off' : ''}">Éveil de compétence${sk === false ? ' (non actif)' : ''}</h3>${li([...(a.special ? skill(a.special) : []), ...skill({ hits: a.replaceHits || a.specialHits || [], effects: a.specialEffects || [] }), ...(a.talents || []).map(talent)])}`)}`;
}
const opts = (list, v) => html`<option value="">Aucun</option>${list.map((s) => html`<option value="${s.id}" ${s.id === v ? 'selected' : ''}>${s.name}</option>`)}`;
export const byName = (l) => [...l].sort((a, b) => a.name.localeCompare(b.name));
const G = byName(GEAR), A = byName(ACC);

export function openEditor({ team, member, onChange, onRemove, onReplace }) {
  const d = $('#editor'), m = member, n = ninjaById.get(m.id); m.stats ||= {}; m.gear ||= Array(6).fill(null); m.acc ||= Array(4).fill(null);
  const changed = () => { onChange(); };
  const views = {
    stats: () => html`<p class="note">Recopie l’écran du ninja en jeu, équipement mis. Tu peux écrire 45,2M.</p>
      <div class="tools"><label class="btn">Lire une capture<input id="ed-ocr" type="file" accept="image/*" hidden></label><select id="ed-tier" aria-label="Palier">${Object.entries(TIERS).map(([k, t]) => html`<option value="${k}" ${k === state.tier ? 'selected' : ''}>${t.label}</option>`)}</select><select id="ed-post" aria-label="Rôle">${Object.entries(POSTS).filter(([k]) => (k === 'main') === !!n.isMain).map(([k, p]) => html`<option value="${k}" ${k === n.role ? 'selected' : ''}>${p.label}</option>`)}</select><button class="btn" data-fill>Mettre des stats types</button></div>
      <p id="ed-msg" role="status"></p>
      <div class="stats">${FIELDS.map((f) => html`<label>${f.label}${f.pct ? ' %' : ''}<input id="st-${f.k}" data-stat="${f.k}" inputmode="decimal" autocomplete="off" value="${show(m.stats[f.k])}"></label>`)}</div>
      <details><summary>Stats facultatives</summary><div class="stats">${EXTRA_FIELDS.map((f) => html`<label>${f.label}${f.pct ? ' %' : ''}<input id="st-${f.k}" data-stat="${f.k}" inputmode="decimal" autocomplete="off" value="${show(m.stats[f.k])}"></label>`)}</div></details>`,
    stuff: () => { const e = gearEntries(m.gear, m.acc); return html`<label class="check"><input id="ed-keep" type="checkbox" ${keep ? 'checked' : ''}> Ajuster les stats de l’écran quand je change une pièce</label>
      <div class="tools"><select id="ed-allg" aria-label="Même set partout">${opts(G, '')}</select><button class="btn" data-all="gear">6 pièces de ce set</button></div>
      <div class="slots">${GEAR_SLOTS.map((l, i) => html`<label>${l}<select id="gr-${i}" data-gear="${i}">${opts(G, m.gear[i])}</select></label>`)}</div>
      <div class="tools"><select id="ed-alla" aria-label="Même set partout">${opts(A, '')}</select><button class="btn" data-all="acc">8 accessoires de ce set</button></div>
      <div class="slots">${ACC_PAIRS.map((p, i) => html`<label>Paire ${PAIR_FR[p]}<select id="ac-${i}" data-acc="${i}">${opts(A, m.acc[i])}</select></label>`)}</div>
      <h3>Effets actifs</h3>${e.length ? html`<ul class="lines">${e.map((x) => html`<li>${line(talent(x))}</li>`)}</ul>` : html`<p class="note">Aucun bonus : il faut 2 pièces du même set, ou une paire complète.</p>`}`; },
    nature: () => { const k = talentAwakenings(n).length; return html`${n.isMain ? html`<h3>Type d’attaque</h3><div class="chips">${[['physical', 'Physique'], ['magic', 'Stratégique']].map(([v, l]) => html`<button data-type="${v}" aria-pressed="${String((m.attackType || 'physical') === v)}">${l}</button>`)}</div>
        <h3>Talents choisis pour le personnage principal</h3><div id="mt">${(team.mainTalents || []).map((t, i) => html`<div class="tools"><select data-mt="${i}" data-f="side" aria-label="Cible"><option value="ally" ${t.side !== 'enemy' ? 'selected' : ''}>Alliés</option><option value="enemy" ${t.side === 'enemy' ? 'selected' : ''}>Ennemis</option></select><select data-mt="${i}" data-f="stat" aria-label="Stat">${Object.entries(STAT_FR).filter(([s]) => !s.includes(':')).map(([s, l]) => html`<option value="${s}" ${s === t.stat ? 'selected' : ''}>${l}</option>`)}</select><input data-mt="${i}" data-f="value" inputmode="decimal" size="5" aria-label="Valeur en %" value="${t.value}"><button class="btn" data-mtdel="${i}">Retirer</button></div>`)}</div><button class="btn" data-mtadd>Ajouter un talent</button>`
      : html`<h3>Nature de chakra</h3><div class="chips nats">${['water', 'fire', 'wind', 'thunder', 'earth', 'none'].map((x) => html`<button data-nat="${x}" aria-pressed="${String((m.nature || 'none') === x)}">${NATURE_FR[x]}</button>`)}</div><label class="inline">Niveau de nature <input id="ed-nl" type="number" min="1" max="15" value="${m.natureLevel || 1}"></label>`}
      ${k ? html`<h3>Éveil du talent</h3><div class="chips">${Array.from({ length: k + 1 }, (_, i) => html`<button data-aw="${i}" aria-pressed="${String((m.awakening ?? k) === i)}">${i ? `Niveau ${i}` : 'Aucun'}</button>`)}</div>` : ''}
      ${skillAwakenings(n).length ? html`<label class="check"><input id="ed-sk" type="checkbox" ${m.skill !== false ? 'checked' : ''}> Éveil de compétence débloqué</label>` : ''}
      <h3>Place dans la ligne</h3><p class="note">Un Tour Bonus fait agir le voisin suivant : proche, milieu, loin, puis proche.</p><div class="chips">${['Proche', 'Milieu', 'Loin'].map((l, i) => html`<button data-pos="${i}" aria-pressed="${String((m.pos || 0) === i)}">${l}</button>`)}</div>`; },
    fiche: () => kitView(n, m.awakening ?? talentAwakenings(n).length, m.skill),
  };
  const draw = () => {
    render(d, html`<header>${plate(m.id, m.nature)}<h2>${n.name}<small>${ROLE_FR[n.role]}</small></h2><button class="x" data-close>Fermer</button></header>
      <nav class="tabs">${[['stats', 'Stats'], ['stuff', 'Équipement'], ['nature', n.isMain ? 'Type et talents' : 'Nature et éveil'], ['fiche', 'Compétences']].map(([k, l]) => html`<button data-tab="${k}" aria-pressed="${String(tab === k)}">${l}</button>`)}</nav>
      <div class="body">${views[tab]()}</div><footer>${n.isMain ? '' : html`<button class="btn" data-replace>Remplacer</button>`}<button class="btn" data-remove>Retirer de la formation</button></footer>`);
  };
  const setGear = (fn) => { const a = panelMods(m.gear, m.acc); fn(); if (keep && m.stats.atk) m.stats = applyGear(m.stats, panelMods(m.gear, m.acc), a, isMagic(n, m)); changed(); draw(); };
  const ocr = async (file) => {
    const msg = $('#ed-msg'); msg.textContent = 'Lecture de la capture… (quelques secondes la première fois)';
    try { const { readStatsImage } = await import('../core/ocr.js'); const r = await readStatsImage(file); Object.assign(m.stats, r.stats); changed(); draw(); $('#ed-msg').textContent = r.found.length ? `${r.found.length} stats lues.${r.missing.length ? ` À compléter : ${r.missing.map((k) => FIELDS.find((f) => f.k === k)?.label || k).join(', ')}.` : ''} Vérifie les chiffres.` : 'Aucune stat reconnue : essaie une capture plus nette, cadrée sur les stats.'; } catch (e) { msg.textContent = `Lecture impossible : ${e.message}`; }
  };
  d.onclick = (e) => {
    const b = e.target.closest('button'); if (e.target === d || b?.dataset.close != null) return d.close(); if (!b) return; const s = b.dataset;
    if (s.tab) { tab = s.tab; draw(); } else if (s.remove != null) { d.close(); onRemove(); } else if (s.replace != null) { d.close(); onReplace(); } else if (s.nat) { m.nature = s.nat; changed(); draw(); } else if (s.aw != null) { m.awakening = +s.aw; changed(); draw(); } else if (s.type) { m.attackType = s.type; changed(); draw(); } else if (s.pos != null) { const o = team.members.find((x) => x !== m && ninjaById.get(x.id).role === n.role && (x.pos || 0) === +s.pos); if (o) o.pos = m.pos || 0; m.pos = +s.pos; changed(); draw(); } else if (s.fill != null) { state.tier = $('#ed-tier').value; m.stats = tierStats(m, $('#ed-post').value, state.tier); changed(); draw(); toast('Stats types appliquées.'); } else if (s.all) { const v = $(s.all === 'gear' ? '#ed-allg' : '#ed-alla').value || null; setGear(() => { m[s.all] = Array(s.all === 'gear' ? 6 : 4).fill(v); }); } else if (s.mtadd != null) { (team.mainTalents ||= []).push({ side: 'ally', stat: 'atk', value: 10 }); changed(); draw(); } else if (s.mtdel != null) { team.mainTalents.splice(+s.mtdel, 1); changed(); draw(); }
  };
  d.onchange = (e) => { const t = e.target, s = t.dataset;
    if (s.gear != null) setGear(() => { m.gear[+s.gear] = t.value || null; }); else if (s.acc != null) setGear(() => { m.acc[+s.acc] = t.value || null; }); else if (t.id === 'ed-keep') keep = t.checked; else if (t.id === 'ed-sk') { m.skill = t.checked; changed(); } else if (t.id === 'ed-nl') { m.natureLevel = Math.max(1, +t.value || 1); changed(); } else if (t.id === 'ed-ocr' && t.files[0]) ocr(t.files[0]); else if (s.mt != null) { team.mainTalents[+s.mt][s.f] = s.f === 'value' ? parse(t.value) || 0 : t.value; changed(); } else if (s.stat) { const v = parse(t.value); if (v == null) delete m.stats[s.stat]; else m.stats[s.stat] = v; t.value = show(v); changed(); } };
  d.onpaste = (e) => { const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/')); if (f && tab === 'stats') { e.preventDefault(); ocr(f); } };
  draw(); if (!d.open) d.showModal();
}
export const setName = (id) => gearById.get(id)?.name || accById.get(id)?.name || '';
