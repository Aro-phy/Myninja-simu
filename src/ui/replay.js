// Combat rejoué tour par tour. L'état de chaque ninja est recalculé à chaque étape : on avance et recule librement.
import { $, big, html, num, pct, render, toast } from './dom.js';
import { STAT_FR } from '../engine/stats.js';
import { STATUSES } from '../engine/statuses.js';
import { compute } from './compute.js';
import { plate } from './token.js';
import { state } from './store.js';

let steps = [], names = [], at = 0, timer = 0, speed = 1, why = null, teams = [], seed = 1;
const HOW = { normal: '', special: '', aid: ' (aide)', pen: ' (pénétration)', dot: ' (dégâts sur la durée)', scrit: ' (attaque S)', sblock: ' (blocage)', reflect: ' (renvoi)', cost: ' (coût de la technique)', poisonWind: ' (Poisonous Wind)' };
const MISS = { esquive: 'esquive', dodge: 'esquive totalement', void: 'échappe à la spéciale (Vide)', shielding: 'est protégé (Shielding)' };
const label = (e) => { if (e.id && STATUSES[e.id]) return STATUSES[e.id].name; const raw = String(e.n || e.key || ''), k = raw.replace(/[+-]$/, ''); return `${STAT_FR[k] || raw}${e.v ? ` ${e.v > 0 ? '+' : '−'}${num(Math.abs(e.v))} %` : ''}`; };
const N = (i) => html`<b class="n${names[i]?.team}">${names[i]?.name || '?'}</b>`;

function tell(e, i) { // une ligne du récit
  const link = e.calc ? html` <button class="why" data-why="${i}">pourquoi ?</button>` : '';
  switch (e.k) {
    case 'act': return html`${N(e.s)} lance ${e.special ? 'sa spéciale' : 'une attaque normale'}${e.name ? html` <em>${e.name}</em>` : ''}${e.bonus ? ' (Tour Bonus)' : ''}${e.sealed ? ', spéciale scellée' : ''}`;
    case 'hit': return html`${N(e.t)} perd <strong>${big(e.v)}</strong>${HOW[e.how] ?? ''}${e.crit ? ', critique' : ''}${e.block ? ', bloqué' : ''}${link}`;
    case 'miss': return html`${N(e.t)} ${MISS[e.how] || 'esquive'}`;
    case 'status': return html`${N(e.t)} reçoit ${label(e)}${Number.isFinite(e.d) && e.d ? ` (${e.d} tour${e.d > 1 ? 's' : ''})` : ''}`;
    case 'resist': return html`${N(e.t)} résiste à ${e.n} (${num(Math.max(0, Math.min(100, e.c)))} % de chances de passer)`;
    case 'immune': return html`${N(e.t)} est immunisé contre ${e.n}`; case 'avoid': return html`${N(e.t)} évite ${e.n}`;
    case 'nobuff': return html`${N(e.t)} ne peut pas recevoir de bonus`; case 'noheal': return html`${N(e.t)} ne peut pas être soigné`; case 'nofury': return html`${N(e.t)} ne peut pas gagner de fury`;
    case 'heal': return html`${N(e.t)} récupère <strong>${big(e.v)}</strong>${e.crit ? ', critique' : ''}`;
    case 'fury': return e.v ? html`${N(e.t)} ${e.v > 0 ? 'gagne' : 'perd'} ${num(Math.abs(e.v))} de fury` : null;
    case 'cleanse': return html`${N(e.t)} perd ${e.v} effet${e.v > 1 ? 's' : ''} (dissipation)`;
    case 'revive': return html`${N(e.t)} revient à la vie`; case 'death': return html`${N(e.t)} est K.-O.`; case 'punch': return html`${N(e.s)} offre un Tour Bonus à ${N(e.t)}`;
    case 'stunned': return html`${N(e.t)} ne peut pas agir : ${e.n}`; case 'blocked': return html`${N(e.t)} ne peut pas agir : ${e.n}`;
    case 'end': return html`${e.timeout ? 'Limite de rounds atteinte. ' : ''}${e.winner < 0 ? 'Égalité.' : html`<b class="n${e.winner}">${teams[e.winner].name}</b> gagne.`}`;
    default: return null;
  }
}
function fold(log) { // regroupe le journal par tour et photographie l'état après chacun
  const out = []; let u = [], cur = null, round = 0;
  const open = (actor) => { cur = { round, actor, events: [], delta: {}, tags: {}, u: null }; out.push(cur); };
  const close = () => { if (cur) cur.u = u.map((x) => ({ ...x, fx: [...x.fx] })); };
  for (const e of log) {
    if (e.k === 'start') { names = e.units; u = e.units.map((x) => ({ hp: x.hp, max: x.maxHp, fury: x.fury, fx: x.fx, dead: false })); open(-1); continue; }
    if (e.k === 'round') { round = e.n; continue; } if (e.k === 'turn' || e.k === 'end') { close(); open(e.k === 'turn' ? e.s : -1); cur.spd = e.spd; }
    const x = u[e.t], tag = (t) => { (cur.tags[e.t] ||= []).push(t); };
    if (e.k === 'hit') { x.hp = e.hp; cur.delta[e.t] = (cur.delta[e.t] || 0) - e.v; } if (e.k === 'heal') { x.hp = e.hp; cur.delta[e.t] = (cur.delta[e.t] || 0) + e.v; } if (e.k === 'fury') x.fury = e.f; if (e.fx && x) x.fx = e.fx;
    if (e.k === 'status') { x.fx = [...x.fx.filter((f) => f.key !== e.key), e]; if (e.ty === 'cc') tag(label(e)); } if (e.k === 'death') { x.dead = true; x.hp = 0; x.fx = []; tag('K.-O.'); } if (e.k === 'revive') { x.dead = false; x.hp = e.hp; tag('revient'); } if (e.k === 'miss') tag('esquive');
    if (e.k !== 'turn') cur.events.push(e);
  }
  close(); return out;
}
function unit(i, st, step) {
  const x = st[i], d = step.delta[i], cc = x.fx.filter((f) => f.ty === 'cc').length, up = x.fx.filter((f) => f.ty === 'buff').length, down = x.fx.filter((f) => f.ty === 'debuff').length;
  return html`<div class="slot ${x.dead ? 'dead' : ''} ${step.actor === i ? 'acts' : ''} ${d < 0 ? 'hurt' : ''}" title="${x.fx.map(label).join(', ')}">${plate(names[i].id, names[i].nature)}<strong>${names[i].name}</strong><div class="hp"><i style="width:${(100 * Math.max(0, x.hp) / x.max).toFixed(1)}%"></i></div><small>${x.dead ? 'K.-O.' : `${big(x.hp)} PV, fury ${num(x.fury)}`}</small><small class="fx">${[cc && `${cc} contrôle${cc > 1 ? 's' : ''}`, up && `${up} bonus`, down && `${down} malus`].filter(Boolean).join(', ')}</small>${d || step.tags[i] ? html`<span class="pop ${d > 0 ? 'heal' : ''}">${d ? `${d > 0 ? '+' : '−'}${big(Math.abs(d))}` : ''} ${step.tags[i] ? step.tags[i][step.tags[i].length - 1] : ''}</span>` : ''}</div>`;
}
function explain(e) {
  const c = e.calc, atk = Math.max(0, c.atk - c.def), rate = Math.max(0, c.dr - c.air), fury = 1 + ((c.f ?? 100) - 100) / 400;
  return html`<div class="calc"><h3>${names[e.s]?.name} sur ${names[e.t]?.name} : ${big(e.v)}</h3><table><tr><td>Attaque ${big(c.atk)} − Défense ${big(c.def)}</td><td>${big(atk)}</td></tr><tr><td>Dégâts ${num(c.dr)} % − Absorption ${num(c.air)} %</td><td>× ${num(rate / 100)}</td></tr><tr><td>Puissance de la technique</td><td>× ${pct(c.pct / 100)}</td></tr>${e.how === 'special' ? html`<tr><td>Fury ${num(c.f)}</td><td>× ${fury.toFixed(2).replace('.', ',')}</td></tr>` : ''}<tr><td>Dégâts finaux − réduction finale</td><td>${c.fin >= 0 ? '+' : '−'}${num(Math.abs(c.fin))} %</td></tr>${e.crit ? html`<tr><td>Coup critique</td><td>× 1,5</td></tr>` : ''}${e.block ? html`<tr><td>Bloqué</td><td>− 33 %</td></tr>` : ''}</table>${c.dr <= c.air ? html`<p>L’Absorption dépasse les Dégâts : le coup ne passe plus.</p>` : c.atk <= c.def ? html`<p>La Défense dépasse l’Attaque : le coup ne passe plus.</p>` : ''}<p class="note">L’aide d’un allié ou un effet propre au ninja peut encore modifier ce total.</p></div>`;
}
const ROWS = ['supporter', 'assaulter', 'vanguard'];
function draw() {
  const d = $('#replay'), s = steps[at], st = s.u, end = steps[steps.length - 1].events.find((e) => e.k === 'end');
  const grid = (t) => html`<div class="side s${t}"><header><h3>${teams[t].name}</h3></header><div class="grid">${ROWS.map((r) => html`<div class="rank ${r}">${names.filter((x) => x.team === t && x.role === r).sort((a, b) => a.pos - b.pos).map((x) => unit(x.i, st, s))}</div>`)}</div></div>`;
  render($('.stage', d), html`${grid(0)}${grid(1)}`);
  $('#rp-at').value = at; $('#rp-round').textContent = at ? `Round ${s.round}` : 'Départ'; $('#rp-play').textContent = timer ? 'Pause' : at >= steps.length - 1 ? 'Revoir' : 'Lecture';
  render($('.story', d), html`${why != null && s.events[why]?.calc ? explain(s.events[why]) : ''}<ol>${at ? '' : html`<li>${names.length} ninjas en place. ${end.winner < 0 ? '' : html`Ce combat est gagné par <b class="n${end.winner}">${teams[end.winner].name}</b> au round ${steps[steps.length - 1].round}.`}</li>`}${s.actor >= 0 && !s.events.length ? html`<li>${N(s.actor)} passe son tour.</li>` : ''}${s.events.map((e, i) => { const t = tell(e, i); return t ? html`<li>${t}</li>` : ''; })}</ol>`);
}
const stop = () => { clearInterval(timer); timer = 0; };
function play() { stop(); timer = setInterval(() => { if (at >= steps.length - 1) { stop(); draw(); return; } at++; why = null; draw(); }, 1300 / speed); }
async function fetchFight(want) {
  const r = await compute({ type: 'fight', A: teams[0], B: teams[1], seed, want }); seed = r.seed + 1; if (want != null && want !== '' && r.winner !== want) toast('Aucun combat de ce type trouvé en 400 essais.'); steps = fold(r.log); at = 0; why = null; $('#rp-at').max = steps.length - 1; draw();
}
export async function openReplay() {
  const d = $('#replay'); teams = structuredClone(state.teams); seed = 1; stop();
  render(d, html`<header><h2>Le combat</h2><select id="rp-want" aria-label="Choisir un combat"><option value="">Un combat au hasard</option><option value="0">Une victoire de ${teams[0].name}</option><option value="1">Une victoire de ${teams[1].name}</option></select><button class="btn" data-next>Autre combat</button><button class="x" data-close>Fermer</button></header>
    <div class="controls"><button class="btn" data-step="-1" aria-label="Tour précédent">◀</button><button id="rp-play" class="btn main">Lecture</button><button class="btn" data-step="1" aria-label="Tour suivant">▶</button><input id="rp-at" type="range" min="0" max="1" value="0" aria-label="Avancement du combat"><b id="rp-round"></b><select id="rp-speed" aria-label="Vitesse"><option value="1">Vitesse ×1</option><option value="2">×2</option><option value="5">×5</option></select></div><div class="stage"></div><div class="story" tabindex="0"></div>`);
  $('#rp-speed').value = String(speed);
  const want = () => { const v = $('#rp-want').value; return v === '' ? undefined : +v; };
  d.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset; if (s.close != null) d.close(); else if (s.next != null) { stop(); fetchFight(want()); } else if (s.step) { stop(); at = Math.max(0, Math.min(steps.length - 1, at + +s.step)); why = null; draw(); } else if (s.why != null) { stop(); why = +s.why; draw(); } else if (b.id === 'rp-play') { if (timer) stop(); else { if (at >= steps.length - 1) at = 0; play(); } draw(); } };
  d.oninput = (e) => { if (e.target.id === 'rp-at') { stop(); at = +e.target.value; why = null; draw(); } }; d.onchange = (e) => { if (e.target.id === 'rp-speed') { speed = +e.target.value; if (timer) play(); } if (e.target.id === 'rp-want') { stop(); fetchFight(want()); } }; d.onclose = stop;
  await fetchFight(); d.showModal();
}
