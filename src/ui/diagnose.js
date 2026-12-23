// Lit un bilan de combats et dit en clair ce qui fait gagner ou perdre.
import { ninjaById } from '../data/index.js';
import { rankNatures } from '../core/natures.js';
import { num, pct } from './dom.js';

export function diagnose(r, teams) {
  const out = [], u = r.units, s = r.sheet, name = (t) => teams[t].name;
  const sum = (t, k) => u.filter((x) => x.team === t).reduce((a, x) => a + x[k], 0) / r.n;
  const quick = [0, 1].map((t) => s.filter((x) => x.team === t).sort((a, b) => b.speed - a.speed)[0]);
  const f = quick[0].speed >= quick[1].speed ? 0 : 1, gap = quick[f].speed / quick[1 - f].speed - 1;
  if (gap < 0.05) out.push({ title: 'Vitesse au coude-à-coude.', text: `${quick[f].name} devance ${quick[1 - f].name} de ${pct(gap, 1)} seulement : un peu de vitesse en plus d’un côté peut renverser le combat.` });
  else out.push({ team: f, title: `${name(f)} ouvre le combat`, text: `avec ${quick[f].name}. ${quick[1 - f].name} aurait besoin de ${pct(gap)} de vitesse en plus pour passer devant.` });
  for (const t of [0, 1]) {
    const lost = sum(t, 'ccTurns'), all = lost + sum(t, 'turns');
    if (lost / all > 0.15) out.push({ team: 1 - t, title: `${name(t)} subit le contrôle :`, text: `${pct(lost / all)} de ses tours sont perdus. ${lost / all > 0.35 ? 'Il lui faut agir avant, purifier ou résister.' : 'Résistance au contrôle ou purification aideraient.'}` });
    const mine = u.filter((x) => x.team === t), top = [...mine].sort((a, b) => b.dealt - a.dealt)[0], share = top.dealt / Math.max(1, mine.reduce((a, x) => a + x.dealt, 0));
    if (share > 0.5) out.push({ team: t, title: `${name(t)} repose sur ${top.name},`, text: `qui fait ${pct(share)} des dégâts. ${top.alive / r.n < 0.4 ? `Il tombe dans ${pct(1 - top.alive / r.n)} des combats : le protéger est la priorité.` : 'Le bloquer suffit à éteindre la formation.'}` });
    const weak = s.filter((x) => x.team === t && x.air > 700), over = s.filter((x) => x.team === t && x.dr > 800);
    if (weak.length) out.push({ team: t, title: 'Absorption au plafond', text: `pour ${weak.map((x) => x.name).join(', ')} : au-dessus de 700 %, elle ne protège plus.` });
    if (over.length) out.push({ team: t, title: 'Dégâts au plafond', text: `pour ${over.map((x) => x.name).join(', ')} : au-dessus de 800 %, le surplus est perdu.` });
    const hitters = s.filter((x) => x.team !== t).sort((a, b) => b.atk - a.atk), safe = s.filter((x) => x.team === t && x.finalReduction - hitters[0].finalDmg >= 100);
    if (safe.length && !(r.floor > 0)) out.unshift({ team: t, title: 'Réduction finale au-delà de 100 % :', text: `${hitters[0].name} n’inflige aucun dégât direct à ${safe.map((x) => x.name).join(', ')}. C’est la formule connue, mais ce cas n’a jamais été observé en jeu (page Règles).` });
    const healed = sum(t, 'healed'), taken = sum(t, 'taken');
    if (healed / Math.max(1, taken) > 0.5) out.push({ team: t, title: `${name(t)} se soigne beaucoup :`, text: `${pct(healed / taken)} des dégâts reçus sont rendus. L’anti-soin serait efficace contre elle.` });
    if (teams[t].members.length > 1) {
      const ranked = rankNatures(teams[t], Infinity), now = ranked.find((x) => teams[t].members.every((m) => ninjaById.get(m.id).isMain || x.nat[m.id] === (m.nature || 'none')));
      if (!now || ranked[0].v > now.v + 12) out.push({ team: t, title: `${name(t)} peut mieux choisir ses natures.`, text: '« Actions » les règle pour activer plus de talents et de bonus de PV.' });
    }
  }
  if (r.timeouts / r.n > 0.3) out.push({ title: 'Combat d’usure.', text: `Dans ${pct(r.timeouts / r.n)} des cas, personne ne tombe à temps : il reste ${pct(r.hpLeft[0] / r.n)} des PV à ${name(0)} et ${pct(r.hpLeft[1] / r.n)} à ${name(1)}.` });
  else if (r.rounds / r.n < 3) out.push({ title: 'Combat éclair.', text: `${num(r.rounds / r.n)} rounds en moyenne : la première spéciale compte plus que l’endurance.` });
  return out.slice(0, 8);
}
