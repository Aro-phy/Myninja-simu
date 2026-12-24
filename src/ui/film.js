// Import des stats de toute une formation depuis une vidéo d'écran ou des captures : lecture, vérification, puis application.
import { $, big, html, num, render, toast } from './dom.js';
import { ninjaById } from '../data/index.js';
import { FIELDS } from '../engine/stats.js';
import { LIMITS } from '../core/formation.js';
import { openPicker } from './picker.js';

const label = (k) => FIELDS.find((f) => f.k === k)?.label || k, MAIN = ['hp', 'atk', 'pdef', 'mdef', 'speed', 'dr', 'air', 'fury'];
export function openFilm({ team, blank, onDone }) {
  const d = $('#film'); let screens = [], who = [], run = 0;
  const name = (id) => ninjaById.get(id)?.name || 'À choisir';
  const intro = () => render($('.film', d), html`<p>Filme ton écran en jeu : ouvre les stats d’un ninja, attends une seconde, passe au suivant, et ainsi de suite pour les cinq.</p>
    <div class="tools"><label class="btn main">Choisir la vidéo ou les captures<input type="file" accept="video/*,image/*" multiple hidden></label></div><p class="note">Tout est lu sur ton téléphone, rien n’est envoyé. Tu vérifies avant d’appliquer.</p>`);
  const step = (text, part) => { const p = $('.film', d); if (!$('.scale', p)) render(p, html`<p id="film-step" role="status"></p><div class="scale"><i></i></div><p class="note">Compte 1 à 3 secondes par écran.</p>`); $('#film-step').textContent = text; $('.scale i', p).style.width = `${Math.round(100 * part)}%`; };
  const review = () => render($('.film', d), html`<p><strong>${screens.length} ninja${screens.length > 1 ? 's lus' : ' lu'}.</strong> Vérifie qui est qui, puis applique.${who.some((id) => id && !team.members.some((m) => m.id === id)) ? ' Cette vidéo montre d’autres ninjas : ils remplaceront la formation actuelle.' : ''}</p>
    ${screens.map((s, i) => html`<section class="read"><img src="${s.shot}" alt="Écran lu ${i + 1}"><div><div class="who-is"><strong>${name(who[i])}</strong><button class="btn" data-other="${i}">${who[i] ? 'Changer' : 'Choisir'}</button>${who[i] ? html`<button class="btn" data-skip="${i}">Ignorer</button>` : ''}</div>
      <p>${MAIN.filter((k) => s.stats[k] != null).map((k) => `${label(k)} ${s.stats[k] >= 1e4 ? big(s.stats[k]) : num(s.stats[k])}`).join(', ')}</p>${s.missing.length ? html`<p class="note">Pas lu : ${s.missing.map(label).join(', ')}.</p>` : ''}</div></section>`)}
    <div class="tools end"><button class="btn main" data-apply>Appliquer à ${team.name}</button><button class="btn" data-again>Recommencer</button></div>`);
  const read = async (files) => {
    const my = ++run, live = () => my === run && d.open;
    try {
      step('J’ouvre la vidéo', 0); const { readScreens, assign } = await import('../core/video.js');
      const r = await readScreens(files, { known: team.members.map((m) => m.id), onStep: step, live }); if (!live()) return;
      if (!r.length) { intro(); $('.film', d).insertAdjacentHTML('afterbegin', '<p class="warn">Aucun écran de stats reconnu. Reste au moins une seconde sur chaque ninja, sans autre fenêtre par-dessus.</p>'); return; }
      screens = r; who = assign(r, team.members); review();
    } catch (e) { if (live()) { intro(); toast(`Lecture impossible : ${e.message}`); } }
  };
  const seat = (id) => { // place libre pour un ninja qui n'est pas encore dans la formation
    const n = ninjaById.get(id), row = team.members.filter((m) => ninjaById.get(m.id).role === n.role && !ninjaById.get(m.id).isMain); if (team.members.length >= 5 || row.length >= LIMITS[n.role]) return null;
    const taken = team.members.filter((m) => ninjaById.get(m.id).role === n.role).map((m) => m.pos || 0); return n.role === 'vanguard' ? 0 : [0, 1, 2].find((p) => !taken.includes(p)) ?? null;
  };
  const apply = () => {
    let done = 0; const full = [], fresh = who.filter((id) => id && !team.members.some((m) => m.id === id));
    if (fresh.length) team.members = team.members.filter((m) => who.includes(m.id)); // une autre formation : elle prend la place
    screens.forEach((s, i) => { const id = who[i]; if (!id) return; let m = team.members.find((x) => x.id === id); if (!m) { const pos = seat(id); if (pos == null) return full.push(name(id)); m = blank(team, id, pos); team.members.push(m); } Object.assign(m.stats, s.stats); delete m.est; done++; });
    d.close(); onDone(); toast(`${done} ninja${done > 1 ? 's' : ''} à jour.${full.length ? ` Pas de place pour ${full.join(', ')}.` : ''}`);
  };
  render(d, html`<header><h2>Mes stats en vidéo</h2><button class="x" data-close>Fermer</button></header><div class="film"></div>`); intro();
  d.onclick = (e) => {
    const b = e.target.closest('button'); if (e.target === d || b?.dataset.close != null) { run++; return d.close(); } if (!b) return; const s = b.dataset;
    const put = (i, id) => { const o = who.indexOf(id); if (id && o >= 0 && o !== i) who[o] = who[i]; who[i] = id; review(); };
    if (s.skip) put(+s.skip, null); else if (s.other) openPicker({ team: { members: [] }, title: 'Qui est sur cet écran ?', onPick: (id) => put(+s.other, id) }); else if (s.apply != null) apply(); else if (s.again != null) { screens = []; intro(); }
  };
  d.onchange = (e) => { if (e.target.files?.length) read([...e.target.files]); };
  d.onclose = () => { run++; }; d.showModal();
}
