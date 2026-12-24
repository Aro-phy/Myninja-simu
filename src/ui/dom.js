// Petits outils d'affichage : gabarit HTML qui échappe tout ce qu'on y insère.
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(s);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const put = (v) => (v === null || v === undefined || v === false || v === true ? '' : Array.isArray(v) ? v.map(put).join('') : v instanceof Raw ? v.s : esc(v));
export const html = (s, ...v) => new Raw(s.reduce((a, x, i) => a + x + (i < v.length ? put(v[i]) : ''), ''));
export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const render = (el, t) => { el.innerHTML = put(t); };
export const norm = (x) => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
export const num = (v) => nf.format(v);
export const big = (v) => { const a = Math.abs(v); return a >= 1e9 ? `${nf.format(v / 1e9)} Md` : a >= 1e6 ? `${nf.format(v / 1e6)} M` : a >= 1e4 ? `${nf.format(Math.round(v / 1e3))} k` : nf.format(Math.round(v)); };
export const pct = (v, d = 0) => `${(100 * v).toFixed(d).replace('.', ',')} %`;
let toastT = 0;
export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }
export async function copy(text, ok = 'Copié.') {
  try { await navigator.clipboard.writeText(text); toast(ok); } catch { const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); const done = document.execCommand?.('copy'); a.remove(); toast(done ? ok : 'Copie refusée par le navigateur.'); }
}
