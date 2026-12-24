// Lecture d'une vidéo d'écran (ou de plusieurs captures) : repère chaque écran de stats, le lit, et réunit les morceaux d'un même ninja.
import { OCR_STATS, readAnyText, readStatsImage } from './ocr.js';
import { findNinja } from './names.js';

const THUMB = 160, MAX_SCREENS = 28;
const wait = (el, ok, ms = 8000) => new Promise((res, rej) => {
  const t = setTimeout(() => done(rej, new Error('la vidéo ne répond pas')), ms), good = () => done(res), bad = () => done(rej, new Error('ce format de vidéo n’est pas lisible par ce navigateur'));
  const done = (f, v) => { clearTimeout(t); el.removeEventListener(ok, good); el.removeEventListener('error', bad); f(v); };
  el.addEventListener(ok, good); el.addEventListener('error', bad);
});
const seek = async (v, t) => { const p = wait(v, 'seeked'); v.currentTime = t; await p; };
function thumbnail(src, w, h) {
  const c = document.createElement('canvas'); c.width = THUMB; c.height = Math.max(1, Math.round(THUMB * h / w));
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, c.width, c.height);
  const p = g.getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(p.length / 4); for (let i = 0; i < o.length; i++) o[i] = (p[4 * i] * 3 + p[4 * i + 1] * 6 + p[4 * i + 2]) / 10;
  return o;
}
export const changed = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 14) n++; return n / a.length; };
// Instants à lire : une image au repos par écran différent. Un écran reste affiché, un défilement ou une transition non.
export function stills(frames, limit = MAX_SCREENS) {
  const d = frames.map((f, i) => (i ? changed(f.px, frames[i - 1].px) : 1)), sorted = d.slice(1).sort((a, b) => a - b), quiet = sorted[Math.floor(sorted.length * 0.4)] || 0;
  const cut = Math.min(0.08, Math.max(0.006, quiet * 3)); // fond animé : le seuil suit l'agitation normale de la vidéo
  const runs = []; let from = 0;
  for (let i = 1; i <= frames.length; i++) if (i === frames.length || d[i] > cut) { runs.push([from, i - 1]); from = i; }
  const pick = [];
  for (const [a, b] of runs.sort((x, y) => y[1] - y[0] - (x[1] - x[0]))) { // les écrans les plus longtemps affichés d'abord
    const f = frames[b > a ? Math.floor((a + b + 1) / 2) : a];
    if (pick.length < limit && !pick.some((x) => changed(x.px, f.px) <= Math.min(cut, 0.01))) pick.push(f);
  }
  return pick.sort((x, y) => x.t - y.t);
}
async function screensOf(file, onStep) {
  if (!file.type.startsWith('video/')) return [{ src: await createImageBitmap(file), t: 0 }];
  const v = document.createElement('video'), url = URL.createObjectURL(file); v.muted = true; v.playsInline = true; v.preload = 'auto';
  try {
    const ready = wait(v, 'loadeddata', 20000); v.src = url; await ready;
    if (!Number.isFinite(v.duration)) { await seek(v, 1e7).catch(() => {}); } // certains enregistreurs n'écrivent pas la durée
    const length = Number.isFinite(v.duration) ? v.duration : v.currentTime, step = Math.max(0.3, length / 240), frames = [];
    for (let t = 0.05; t < length; t += step) { await seek(v, t); frames.push({ t, px: thumbnail(v, v.videoWidth, v.videoHeight) }); onStep('Je cherche les écrans de stats', t / length); }
    const out = [];
    for (const f of stills(frames)) { await seek(v, f.t); const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); out.push({ src: c, t: f.t }); }
    return out;
  } finally { URL.revokeObjectURL(url); }
}
// Deux lectures montrent le même ninja si leurs chiffres communs concordent.
const same = (a, b) => { const k = OCR_STATS.filter((x) => a.stats[x] != null && b.stats[x] != null), eq = k.filter((x) => Math.abs(a.stats[x] - b.stats[x]) <= 0.005 * Math.abs(a.stats[x])); return { shared: k.length, equal: eq.length }; };
export function gather(reads) {
  const out = [];
  reads.forEach((r, i) => {
    if (r.found.length < 3) return;
    const hit = out.find((o) => { const s = same(o, r); return s.shared >= 3 ? s.equal >= 0.6 * s.shared : o.last === i - 1 && s.equal === s.shared && (!o.id || !r.id || o.id === r.id); });
    if (!hit) { out.push({ ...r, stats: { ...r.stats }, last: i, best: r.found.length }); return; }
    const strong = r.found.length > hit.best; hit.stats = strong ? { ...hit.stats, ...r.stats } : { ...r.stats, ...hit.stats }; hit.id ||= r.id; hit.last = i; if (strong) { hit.best = r.found.length; hit.shot = r.shot; }
  });
  return out.map((o) => ({ ...o, found: OCR_STATS.filter((k) => o.stats[k] != null), missing: OCR_STATS.filter((k) => o.stats[k] == null) })).filter((o) => o.found.length >= 5);
}
export async function readScreens(files, { known = [], onStep = () => {}, live = () => true } = {}) {
  const screens = [];
  for (const f of files) screens.push(...await screensOf(f, onStep));
  const reads = [];
  for (const [i, s] of screens.entries()) {
    if (!live()) return []; onStep(`Je lis l’écran ${i + 1} sur ${screens.length}`, i / screens.length);
    const r = await readStatsImage(s.src), shot = document.createElement('canvas'), w = s.src.width, h = s.src.height; shot.width = 360; shot.height = Math.round(360 * h / w); shot.getContext('2d').drawImage(s.src, 0, 0, shot.width, shot.height);
    reads.push({ stats: r.stats, found: r.found, id: r.found.length ? findNinja(r.text, known) || findNinja(await readAnyText(s.src), known) : null, shot: shot.toDataURL('image/jpeg', 0.7) });
  }
  return gather(reads);
}
// Qui est qui : le nom lu d'abord, puis la ressemblance avec les stats déjà saisies, puis l'ordre de la formation.
export function assign(screens, members) {
  const out = screens.map((s) => s.id || null), free = () => members.filter((m) => !out.includes(m.id));
  screens.forEach((s, i) => { if (out[i] && out.indexOf(out[i]) !== i) out[i] = null; });
  const gap = (s, m) => { const k = ['hp', 'atk', 'pdef', 'mdef', 'speed'].filter((x) => s.stats[x] > 0 && m.stats?.[x] > 0); return k.length < 3 || m.est ? Infinity : k.reduce((a, x) => a + Math.abs(Math.log(s.stats[x] / m.stats[x])), 0) / k.length; };
  const pairs = []; screens.forEach((s, i) => { if (!out[i]) for (const m of free()) pairs.push([gap(s, m), i, m.id]); });
  for (const [g, i, id] of pairs.sort((a, b) => a[0] - b[0])) if (g < 0.25 && !out[i] && !out.includes(id)) out[i] = id;
  // des noms d'une autre formation : ne rien deviner, sauf le personnage principal quand il ne reste que lui
  const other = out.some((id) => id && !members.some((m) => m.id === id)), rest = out.filter((x) => !x).length;
  screens.forEach((s, i) => { if (!out[i]) out[i] = (other ? (rest === 1 && !out.includes('main') ? 'main' : null) : free()[0]?.id) || null; });
  return out;
}
