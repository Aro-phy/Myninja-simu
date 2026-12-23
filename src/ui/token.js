// Jeton d'un ninja : une plaque de bandeau frontal gravée de ses initiales et de sa nature de chakra.
import { html, raw } from './dom.js';
import { ninjaById } from '../data/index.js';
const SIGN = {
  fire: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z', water: 'M12 2c4 5 7 9 7 13a7 7 0 0 1-14 0c0-4 3-8 7-13z',
  thunder: 'M14 1 4 14h6l-2 9 11-14h-7z', wind: 'M2 9h11a3.2 3.2 0 1 0-3-4.4M2 14h16a3.2 3.2 0 1 1-3 4.4M2 19h7', earth: 'M12 2l9 5v10l-9 5-9-5V7z', none: 'M12 12h.01',
};
export const natureIcon = (n) => raw(`<svg class="nat ${n || 'none'}" viewBox="0 0 24 24" aria-hidden="true"><path d="${SIGN[n] || SIGN.none}"/></svg>`);
export function initials(name) { const w = name.replace(/\(.*?\)|\[.*?\]/g, ' ').split(/[^\p{L}\p{N}]+/u).filter((x) => x && !/^(de|d|la|le|the|of|x)$/i.test(x)); return ((w[0]?.[0] || '?') + (w.length > 1 ? w[w.length - 1][0] : w[0]?.[1] || '')).toUpperCase(); }
export const plate = (id, nature, cls = '') => { const n = ninjaById.get(id); return html`<span class="plate ${cls}"><i></i><b>${n?.isMain ? 'MOI' : initials(n?.name || '?')}</b><i></i>${n?.isMain ? '' : natureIcon(nature)}</span>`; };
