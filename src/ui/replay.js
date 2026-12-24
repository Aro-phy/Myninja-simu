// Combat rejoué action par action. Tout ce qu'une action provoque est réuni par ninja, en pages : l'essentiel, les dégâts, les bonus, les malus.
import { $, big, html, num, pct, render, toast } from './dom.js';
import { STAT_FR } from '../engine/stats.js';
import { STATUSES } from '../engine/statuses.js';
import { compute } from './compute.js';
import { plate } from './token.js';
import { state } from './store.js';

let steps = [], names = [], at = 0, timer = 0, speed = 1, why = null, teams = [], seed = 1, page = 'sum', look = null;
const HOW = { aid: 'aide', pen: 'pénétration', dot: 'dégâts sur la durée', scrit: 'S-critique', sblock: 'S-blocage', reflect: 'renvoi', cost: 'coût de la technique', poisonWind: 'Poisonous Wind' };
const MISS = { esquive: 'Esquive', dodge: 'Esquive totale', void: 'Échappe à la spéciale (Vide)', shielding: 'Protégé (Shielding)' };
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s), some = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
const label = (e) => { if (e.id && STATUSES[e.id]) { const s = STATUSES[e.id]; return `${s.name}${e.v && s.mods ? ` ${num(Math.abs(e.v))} %` : ''}`; } const raw = String(e.n || e.key || ''), k = raw.replace(/[+-]?∞?$/, ''); return cap(`${STAT_FR[k] || k}${e.v ? ` ${e.v > 0 ? '+' : '−'}${num(Math.abs(e.v))} %` : ''}`); };
const N = (i) => html`<b class="n${names[i]?.team}">${names[i]?.name || '?'}</b>`;

function fold(log) { // regroupe le journal par action et photographie l'état après chacune
  const out = []; let u = [], cur = null, round = 0;
  const open = (actor) => { cur = { round, actor, events: [], delta: {}, u: null }; out.push(cur); };
  const close = () => { if (cur) cur.u = u.map((x) => ({ ...x, fx: [...x.fx] })); };
  for (const e of log) {
    if (e.k === 'start') { names = e.units; u = e.units.map((x) => ({ hp: x.hp, max: x.maxHp, fury: x.fury, fx: x.fx, dead: false })); open(-1); continue; }
    if (e.k === 'round') { round = e.n; continue; } if (e.k === 'turn' || e.k === 'end') { close(); open(e.k === 'turn' ? e.s : -1); }
    if (e.k === 'act' && e.bonus && cur.events.some((x) => x.k === 'act')) { close(); open(e.s); } // un Tour Bonus est une action à part
    const x = u[e.t];
    if (e.k === 'hit') { x.hp = e.hp; cur.delta[e.t] = (cur.delta[e.t] || 0) - e.v; } if (e.k === 'heal') { x.hp = e.hp; cur.delta[e.t] = (cur.delta[e.t] || 0) + e.v; } if (e.k === 'fury') x.fury = e.f; if (e.fx && x) x.fx = e.fx;
    if (e.k === 'status') x.fx = [...x.fx.filter((f) => f.key !== e.key), e]; if (e.k === 'death') { x.dead = true; x.hp = 0; x.fx = []; } if (e.k === 'revive') { x.dead = false; x.hp = e.hp; }
    if (e.k !== 'turn') cur.events.push(e);
  }
  close(); return out.map(digest);
}
// Une action → pour chaque ninja, tout ce qu'il a reçu. Un effet redonné plusieurs fois dans l'action ne compte qu'une fois : le dernier remplace.
function digest(s) {
  const by = new Map(), of = (i) => { if (!by.has(i)) by.set(i, { i, hits: [], dmg: 0, heal: 0, up: new Map(), down: new Map(), cc: new Map(), held: [], fury: 0, lost: 0, notes: [], dead: false }); return by.get(i); };
  s.lines = [];
  s.events.forEach((e, k) => {
    const t = e.t != null ? of(e.t) : null;
    switch (e.k) {
      case 'act': s.act ||= e; break;
      case 'hit': t.hits.push({ ...e, at: k }); t.dmg += e.v; break;
      case 'miss': t.notes.push(MISS[e.how] || 'Esquive'); break;
      case 'heal': t.heal += e.v; break;
      case 'status': (e.ty === 'cc' ? t.cc : e.ty === 'buff' ? t.up : t.down).set(e.key, e); break;
      case 'resist': t.held.push(`${e.n} résisté (passait à ${num(Math.max(0, Math.min(100, e.c)))} %)`); break;
      case 'immune': t.held.push(`Immunisé : ${e.n}`); break; case 'avoid': t.held.push(`Évite ${e.n}`); break;
      case 'nobuff': t.notes.push('Ne peut pas recevoir de bonus'); break; case 'noheal': t.notes.push('Ne peut pas être soigné'); break; case 'nofury': t.notes.push('Ne peut pas gagner de fury'); break;
      case 'fury': t.fury += e.v; break; case 'cleanse': t.lost += e.v; break;
      case 'revive': t.notes.push('Revient à la vie'); t.back = true; break; case 'death': t.dead = true; break;
      case 'punch': s.lines.push(html`${N(e.s)} offre un Tour Bonus à ${N(e.t)}.`); break;
      case 'stunned': case 'blocked': s.stuck = e; break;
      case 'end': s.lines.push(html`${e.timeout ? 'Limite de rounds atteinte. ' : ''}${e.winner < 0 ? 'Égalité.' : html`<b class="n${e.winner}">${teams[e.winner].name}</b> gagne.`}`); break;
      default:
    }
  });
  s.by = [...by.values()].map((x) => ({ ...x, notes: [...new Set(x.notes)], held: [...new Set(x.held)], up: [...x.up.values()], down: [...x.down.values()], cc: [...x.cc.values()] })); return s;
}
const chips = (list, cls = '') => html`<div class="fxs">${list.map((x) => html`<span class="${typeof x === 'string' ? cls : x.ty === 'cc' ? 'cc' : cls}">${typeof x === 'string' ? x : label(x)}${x.d > 0 && Number.isFinite(x.d) ? html` <i>${some(x.d, 'tour')}</i>` : ''}</span>`)}</div>`;
// Ceux qui reçoivent exactement la même chose sont dits ensemble : « Toute l'équipe : … ».
function together(s, pick) {
  const m = new Map(), g = new Map();
  for (const x of s.by) for (const e of pick(x)) { const k = label(e); if (!m.has(k)) m.set(k, { e, who: [] }); m.get(k).who.push(x.i); }
  for (const { e, who } of m.values()) { const k = who.sort((a, b) => a - b).join(); if (!g.has(k)) g.set(k, { who, list: [] }); g.get(k).list.push(e); }
  return [...g.values()].sort((a, b) => b.who.length - a.who.length);
}
const crowd = (who, s) => { const t = names[who[0]].team, alive = names.filter((x) => x.team === t && (!s.u[x.i].dead || who.includes(x.i))); return who.length > 2 && who.every((i) => names[i].team === t) && alive.length === who.length ? html`<b class="n${t}">Toute l’équipe ${teams[t].name}</b>` : html`${who.map((i, k) => html`${k ? ', ' : ''}${N(i)}`)}`; };
const groups = (s, title, pick, cls) => { const g = together(s, pick); return g.length ? html`<h3>${title}</h3>${g.map((x) => html`<div class="got"><p>${crowd(x.who, s)}</p>${chips(x.list, cls)}</div>`)}` : ''; };

function headline(s) {
  if (!at) { const end = steps[steps.length - 1].events.find((e) => e.k === 'end'); return html`<p class="lead">${names.length} ninjas en place. ${end.winner < 0 ? '' : html`<b class="n${end.winner}">${teams[end.winner].name}</b> gagne ce combat au round ${steps[steps.length - 1].round}.`}</p>`; }
  if (s.stuck) return html`<p class="lead">${N(s.stuck.t)} ne peut pas agir : ${s.stuck.n}.</p>`;
  if (s.act) return html`<p class="lead">${N(s.act.s)} lance ${s.act.special ? 'sa spéciale' : 'une attaque normale'}${s.act.name ? html` <em>${s.act.name}</em>` : ''}${s.act.bonus ? ' (Tour Bonus)' : ''}${s.act.sealed ? ', spéciale scellée' : ''}.</p>`;
  return s.actor >= 0 ? html`<p class="lead">${N(s.actor)} passe son tour.</p>` : '';
}
const PAGES = {
  sum: ['Résumé', () => 0, (s) => {
    const hurt = s.by.filter((x) => x.dmg).sort((a, b) => b.dmg - a.dmg), fed = s.by.filter((x) => x.heal), ko = s.by.filter((x) => x.dead), cc = s.by.filter((x) => x.cc.length);
    return html`${ko.length ? html`<p class="ko">K.-O. : ${ko.map((x, k) => html`${k ? ', ' : ''}${N(x.i)}`)}</p>` : ''}${s.lines.map((x) => html`<p>${x}</p>`)}
      ${hurt.length ? html`<h3>PV perdus</h3><div class="sums">${hurt.map((x) => html`<div>${N(x.i)}<strong>−${big(x.dmg)}</strong><small>${pct(x.dmg / s.u[x.i].max)} de ses PV</small></div>`)}</div>` : ''}${fed.length ? html`<h3>Soins</h3><div class="sums">${fed.map((x) => html`<div>${N(x.i)}<strong class="ok">+${big(x.heal)}</strong></div>`)}</div>` : ''}
      ${cc.length ? groups(s, 'Contrôlés', (x) => x.cc, 'cc') : ''}${groups(s, 'Bonus reçus', (x) => x.up, 'up')}${groups(s, 'Malus reçus', (x) => x.down, 'down')}`;
  }],
  dmg: ['Dégâts', (s) => s.by.filter((x) => x.hits.length || x.heal || x.notes.length).length, (s) => s.by.filter((x) => x.hits.length || x.heal || x.notes.length).map((x) => card(x, s, html`${x.hits.length ? html`<ul class="hits">${x.hits.map((e) => html`<li>−${big(e.v)}<small>${[HOW[e.how], e.crit && 'critique', e.block && 'bloqué'].filter(Boolean).join(', ')}</small>${e.calc ? html`<button class="why" data-why="${e.at}" aria-expanded="${String(why === e.at)}">Détail du calcul</button>` : ''}${why === e.at ? explain(e) : ''}</li>`)}</ul>` : ''}${x.heal ? html`<p class="ok">+${big(x.heal)} PV rendus</p>` : ''}${chips(x.notes, 'held')}`))],
  up: ['Bonus', (s) => s.by.filter((x) => x.up.length || x.fury > 0).length, (s) => sides(s, (x) => x.up.length || x.fury > 0, (x) => html`${chips(x.up, 'up')}${x.fury > 0 ? chips([`Fury +${num(x.fury)}`], 'up') : ''}`)],
  down: ['Malus', (s) => s.by.filter((x) => x.down.length || x.cc.length || x.held.length || x.fury < 0 || x.lost).length, (s) => sides(s, (x) => x.down.length || x.cc.length || x.held.length || x.fury < 0 || x.lost, (x) => html`${chips([...x.cc, ...x.down], 'down')}${x.fury < 0 || x.lost ? chips([x.fury < 0 && `Fury −${num(-x.fury)}`, x.lost && `${some(x.lost, 'effet dissipé', 'effets dissipés')}`].filter(Boolean), 'down') : ''}${x.held.length ? chips(x.held, 'held') : ''}`)],
};
const card = (x, s, body) => html`<section class="got one"><p>${plate(names[x.i].id, names[x.i].nature)}${N(x.i)}${x.dead ? html`<strong class="ko">K.-O.</strong>` : ''}${x.dmg ? html`<strong>−${big(x.dmg)}</strong>` : ''}</p>${body}</section>`;
// D'un côté l'équipe qui agit, de l'autre l'équipe d'en face.
function sides(s, keep, body) {
  const mine = names[s.act?.s ?? s.actor]?.team ?? 0, l = s.by.filter(keep), show = (x) => html`<section class="got one"><p>${plate(names[x.i].id, names[x.i].nature)}${N(x.i)}</p>${body(x)}</section>`;
  return [mine, 1 - mine].map((t) => { const v = l.filter((x) => names[x.i].team === t); return v.length ? html`<h3><b class="n${t}">${teams[t].name}</b>${t === mine ? ' (joue)' : ''}</h3><div class="pair">${v.map(show)}</div>` : ''; });
}
function explain(e) {
  const c = e.calc, atk = Math.max(0, c.atk - c.def), rate = Math.max(0, c.dr - c.air), fury = 1 + ((c.f ?? 100) - 100) / 400;
  return html`<div class="calc"><table><tr><td>Attaque ${big(c.atk)} − Défense ${big(c.def)}</td><td>${big(atk)}</td></tr><tr><td>Dégâts ${num(c.dr)} % − Absorption ${num(c.air)} %</td><td>× ${num(rate / 100)}</td></tr><tr><td>Puissance de la technique</td><td>× ${pct(c.pct / 100)}</td></tr>${e.how === 'special' ? html`<tr><td>Fury ${num(c.f)}</td><td>× ${fury.toFixed(2).replace('.', ',')}</td></tr>` : ''}<tr><td>Dégâts finaux − réduction finale</td><td>${c.fin >= 0 ? '+' : '−'}${num(Math.abs(c.fin))} %</td></tr>${e.crit ? html`<tr><td>Coup critique</td><td>× 1,5</td></tr>` : ''}${e.block ? html`<tr><td>Bloqué</td><td>− 33 %</td></tr>` : ''}</table>${c.dr <= c.air ? html`<p>L’Absorption dépasse les Dégâts : le coup ne passe plus.</p>` : c.atk <= c.def ? html`<p>La Défense dépasse l’Attaque : le coup ne passe plus.</p>` : ''}<p class="note">L’aide d’un allié ou un effet propre au ninja peut encore modifier ce total.</p></div>`;
}
// État d'un ninja après l'action : tout ce qu'il porte, bonus et malus à part.
function portrait(i, s) {
  const x = s.u[i], of = (...t) => x.fx.filter((f) => t.includes(f.ty)), up = of('buff'), down = x.fx.filter((f) => f.ty !== 'buff');
  return html`<section class="portrait"><p>${plate(names[i].id, names[i].nature)}${N(i)}<button class="btn" data-look="-1">Retour à l’action</button></p><p>${x.dead ? 'K.-O.' : `${big(x.hp)} PV sur ${big(x.max)} (${pct(x.hp / x.max)}), fury ${num(x.fury)}`}</p><h3>Bonus portés</h3>${up.length ? chips(up, 'up') : html`<p class="note">Aucun.</p>`}<h3>Malus portés</h3>${down.length ? chips(down, 'down') : html`<p class="note">Aucun.</p>`}</section>`;
}
function unit(i, s) {
  const x = s.u[i], d = s.delta[i], cc = x.fx.some((f) => f.ty === 'cc'), up = x.fx.filter((f) => f.ty === 'buff').length, down = x.fx.filter((f) => f.ty !== 'buff').length;
  return html`<button class="slot ${x.dead ? 'dead' : ''} ${(s.act?.s ?? s.actor) === i ? 'acts' : ''} ${d < 0 ? 'hurt' : ''} ${cc ? 'held' : ''}" data-look="${i}" aria-pressed="${String(look === i)}" aria-label="${names[i].name}, ${x.dead ? 'K.-O.' : pct(x.hp / x.max)}">${plate(names[i].id, names[i].nature)}<strong>${names[i].name}</strong><div class="hp"><i style="width:${(100 * Math.max(0, x.hp) / x.max).toFixed(1)}%"></i></div><small>${x.dead ? 'K.-O.' : cc ? 'contrôlé' : pct(x.hp / x.max)}</small><small class="fx">${x.dead ? '' : [up && `+${up}`, down && `−${down}`].filter(Boolean).join(' ')}</small>${d ? html`<span class="pop ${d > 0 ? 'heal' : ''}">${d > 0 ? '+' : '−'}${big(Math.abs(d))}</span>` : ''}</button>`;
}
// Moments clés : premier contrôle de chaque camp, K.-O., retours à la vie.
function moments() {
  const out = [], first = {};
  steps.forEach((s, k) => { const a = s.act?.s ?? s.actor, n = s.by.filter((x) => x.cc.length && a >= 0 && names[x.i].team !== names[a].team).length;
    if (n && a >= 0 && !first[names[a].team]) { first[names[a].team] = 1; out.push([k, `${names[a].name} contrôle ${n}`]); }
    const ko = s.by.filter((x) => x.dead); if (ko.length) out.push([k, ko.length > 1 ? `${ko.length} K.-O.` : `${names[ko[0].i].name} K.-O.`]); for (const x of s.by) if (x.back) out.push([k, `${names[x.i].name} revient`]); });
  return out;
}
const ROWS = ['supporter', 'assaulter', 'vanguard'];
function draw() {
  const d = $('#replay'), s = steps[at];
  const grid = (t) => html`<div class="side s${t}"><header><h3>${teams[t].name}</h3></header><div class="grid">${ROWS.map((r) => html`<div class="rank ${r}">${names.filter((x) => x.team === t && x.role === r).sort((a, b) => a.pos - b.pos).map((x) => unit(x.i, s))}</div>`)}</div></div>`;
  render($('.stage', d), html`${grid(0)}${grid(1)}`);
  $('#rp-at').value = at; $('#rp-round').textContent = at ? `Round ${s.round}` : 'Départ'; $('#rp-play').textContent = timer ? 'Pause' : at >= steps.length - 1 ? 'Revoir' : 'Lecture';
  for (const b of d.querySelectorAll('[data-go]')) b.setAttribute('aria-pressed', String(+b.dataset.go === at));
  const body = PAGES[page][2](s), empty = page === 'sum' ? '' : !PAGES[page][1](s);
  render($('.story', d), look != null ? portrait(look, s) : html`${headline(s)}<nav class="tabs" aria-label="Pages de l’action">${Object.entries(PAGES).map(([k, [l, n]]) => { const c = n(s); return html`<button data-page="${k}" aria-pressed="${String(k === page)}">${l}${c ? html` <i>${c}</i>` : ''}</button>`; })}</nav><div class="body">${empty ? html`<p class="note">Rien de ce côté pour cette action.</p>` : body}</div>`);
}
const stop = () => { clearInterval(timer); timer = 0; };
function play() { stop(); timer = setInterval(() => { if (at >= steps.length - 1) { stop(); draw(); return; } at++; why = null; draw(); }, 1700 / speed); }
async function fetchFight(want) {
  const r = await compute({ type: 'fight', A: teams[0], B: teams[1], seed, want }); seed = r.seed + 1; if (want != null && want !== '' && r.winner !== want) toast('Aucun combat de ce type trouvé en 400 essais.'); steps = fold(r.log); at = 0; why = null; look = null; $('#rp-at').max = steps.length - 1;
  render($('.moments', $('#replay')), moments().map(([k, t]) => html`<button data-go="${k}"><small>R${steps[k].round}</small> ${t}</button>`)); draw();
}
export async function openReplay() {
  const d = $('#replay'); teams = structuredClone(state.teams); seed = 1; page = 'sum'; stop();
  render(d, html`<header><h2>Le combat</h2><select id="rp-want" aria-label="Choisir un combat"><option value="">Un combat au hasard</option><option value="0">Une victoire de ${teams[0].name}</option><option value="1">Une victoire de ${teams[1].name}</option></select><button class="btn" data-next>Autre combat</button><button class="x" data-close>Fermer</button></header>
    <div class="stage"></div><div class="moments chips" role="group" aria-label="Moments clés"></div><div class="story" tabindex="0"></div>
    <div class="controls"><button class="btn" data-step="-1" aria-label="Action précédente">◀</button><button id="rp-play" class="btn main">Lecture</button><button class="btn" data-step="1" aria-label="Action suivante">▶</button><b id="rp-round"></b><input id="rp-at" type="range" min="0" max="1" value="0" aria-label="Avancement du combat"><select id="rp-speed" aria-label="Vitesse"><option value="1">×1</option><option value="2">×2</option><option value="5">×5</option></select></div>`);
  $('#rp-speed').value = String(speed);
  const want = () => { const v = $('#rp-want').value; return v === '' ? undefined : +v; }, to = (k) => { stop(); at = Math.max(0, Math.min(steps.length - 1, k)); why = null; draw(); };
  d.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset; if (s.close != null) d.close(); else if (s.next != null) { stop(); fetchFight(want()); } else if (s.step) to(at + +s.step); else if (s.go) { look = null; to(+s.go); } else if (s.page) { stop(); page = s.page; draw(); } else if (s.look) { stop(); look = +s.look === look || +s.look < 0 ? null : +s.look; draw(); } else if (s.why != null) { stop(); why = why === +s.why ? null : +s.why; draw(); } else if (b.id === 'rp-play') { if (timer) stop(); else { if (at >= steps.length - 1) at = 0; play(); } draw(); } };
  d.oninput = (e) => { if (e.target.id === 'rp-at') to(+e.target.value); }; d.onchange = (e) => { if (e.target.id === 'rp-speed') { speed = +e.target.value; if (timer) play(); } if (e.target.id === 'rp-want') { stop(); fetchFight(want()); } }; d.onclose = stop;
  await fetchFight(); d.showModal();
}
