// Reconnaît un ninja dans un texte lu sur une capture, malgré les fautes de lecture.
import { NINJAS } from '../data/index.js';
import { distance } from './ocr.js';

// Noms affichés par le jeu en français, quand ils diffèrent du nom de la fiche.
const FRENCH = {
  'awaken-mitsuki': ['Éveil de Mitsuki'], 'neji-ying-yang': ['Neji Yin Yang'], 'legende-madara': ['Légende Madara'], 'warrior-sakura': ['Guerrier Sakura'], 'mitarashi-anko': ['Noi Mitarashi'],
  'pain-d-ete': ['Pain d’été'], 'premier-hokage': ['Premier Hokage'], 'otsutsuki-ashura': ['Ashura'], 'sakura-tsunade': ['Sakura & Tsunade'], 'hayate-yugao': ['Yugao & Hayate'],
};
const words = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 || /\d/.test(w));
const LABELS = new Set(words('vie attaque atq def physique magique vitesse furie initiale degats absorption precision esquive critique contre bloquage blocage tour bonus aide force chakra endurance agilite the del'));
const near = (a, b) => distance(a, b) <= (b.length >= 8 ? 2 : b.length >= 5 ? 1 : 0);

export function findNinja(text, first = []) {
  const seen = words(text).filter((w) => !LABELS.has(w)); if (!seen.length) return null;
  let best = null;
  for (const n of NINJAS) {
    if (n.isMain) continue;
    for (const name of [n.name, n.alt, ...(FRENCH[n.id] || [])]) {
      if (!name) continue;
      const w = words(name).filter((x) => !LABELS.has(x)), size = w.reduce((a, x) => a + x.length, 0); if (!size) continue;
      const got = w.filter((x) => seen.some((y) => near(y, x))).reduce((a, x) => a + x.length, 0), share = got / size;
      if (share < 0.75) continue;
      const score = share * 10 + got * 0.5 + (first.includes(n.id) ? 3 : 0); // à égalité : un ninja déjà dans la formation, puis le nom le plus long
      if (!best || score > best.score) best = { id: n.id, score };
    }
  }
  return best?.id || null;
}
