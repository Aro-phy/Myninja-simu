// Moteur de combat. Un duel se prépare une fois (createMatch) puis se rejoue très vite avec des graines différentes.
// Le moteur ne produit pas de texte : seulement des événements, mis en mots par src/ui/journal.js.
import { S, NS, PANEL, CAP_OF } from './stats.js';
import { STATUSES, F, UNCLEANSABLE_DOTS } from './statuses.js';
import { resolveKit } from './kit.js';
import { defaultRules } from './rules.js';

export const ROLES = ['vanguard', 'assaulter', 'supporter'];
export const NATURE_LIST = ['earth', 'fire', 'thunder', 'water', 'wind'];
const COUNTERS = { water: 'fire', fire: 'wind', wind: 'thunder', thunder: 'earth', earth: 'water' };
const BOOSTS = { water: 'thunder', fire: 'earth', thunder: 'fire', wind: 'water', earth: 'wind' };
const COUNTER_UP = [25, 27, 29, 31, 33, 36, 39, 42, 45, 50, 51, 52, 53, 54, 55];
const COUNTER_DOWN = [25, 23, 21, 19, 17, 15, 13, 11, 9, 7, 6, 5, 4, 3, 2];
export const NATURE_COUNTERS = COUNTERS, NATURE_BOOSTS = BOOSTS;
export function natureBonus(a, la, b, lb) {
  if (a === 'none' || b === 'none') return 0;
  const d = (la || 1) - (lb || 1);
  if (COUNTERS[a] === b) return d >= 0 ? COUNTER_UP[Math.min(d, 14)] : Math.max(0, 25 + d);
  if (COUNTERS[b] === a) return d >= 0 ? -COUNTER_DOWN[Math.min(d, 14)] : -25;
  return 0;
}

// Stats dont les bonus de talent se multiplient entre eux (Excel « Damage formula »).
const MULT = new Set([S.atk, S.patk, S.matk, S.def, S.pdef, S.mdef]);
const CAPS = [[S.crit, S.capCrit], [S.antiCrit, S.capAntiCrit], [S.sAtk, S.capSAtk], [S.block, S.capBlock]];
const PVE_OFF = ['finalDmg', 'finalReduction', 'immuneIgnoreDef', 'sBlock', 'sCrit'];

// ---------- Sélecteurs ----------
const PICK = { all: 0, 'front-row': 1, 'back-row': 2, random: 3, 'lowest-hp': 4, 'highest-hp': 5, 'lowest-hp-pct': 6, 'highest-atk': 7,
  'highest-speed': 8, 'lowest-speed': 9, 'highest-air': 10, 'lowest-air': 11, 'highest-ccres': 12, 'lowest-ccres': 13,
  'lowest-ccrate': 14, 'highest-dr': 15 };
const T_HIT = -1, T_ATTACKER = -2;
const SHORT = { self: { side: 'self' }, allies: { side: 'ally', pick: 'all' }, enemies: { side: 'enemy', pick: 'all' }, 'front-row': { side: 'enemy', pick: 'front-row' } };
const list = (v) => (v == null ? null : Array.isArray(v) ? v : [v]);

function compileSel(sel, me, units, attack = false) {
  if (sel === undefined || sel === 'target') return { mask: 0, pick: T_HIT, n: 0, n2: 0, fb: 0 };
  if (sel === 'attacker') return { mask: 0, pick: T_ATTACKER, n: 0, n2: 0, fb: 0 };
  if (typeof sel === 'string') sel = SHORT[sel] || { side: 'enemy', pick: sel };
  if (sel.side === 'self') return { mask: 1 << me.i, pick: 0, n: 1, n2: 1, fb: 0 };
  const roles = list(sel.role), nats = list(sel.nature), names = list(sel.name);
  let mask = 0, enemies = 0;
  for (const u of units) {
    if (sel.side === 'ally' ? u.team !== me.team : u.team === me.team) continue;
    if (sel.side === 'enemy') enemies |= 1 << u.i;
    if (sel.excludeSelf && u === me) continue;
    if (roles && !roles.includes(ROLES[u.role])) continue;
    if (nats && !nats.includes(u.nature)) continue;
    if (sel.tag && !u.tags.includes(sel.tag)) continue;
    if (sel.gender && u.gender !== sel.gender) continue;
    if (sel.main && !u.isMain) continue;
    if (names && !names.some((x) => u.ninjaName.includes(x))) continue;
    mask |= 1 << u.i;
  }
  const c = sel.count ?? 1;
  return { mask, pick: PICK[sel.pick || 'all'] ?? 0, n: Array.isArray(c) ? c[0] : c, n2: Array.isArray(c) ? c[1] : c,
    // une attaque sur un poste vide vise la première ligne à la place (un état, lui, ne touche personne)
    fb: attack && roles && sel.side === 'enemy' ? enemies : 0 };
}

// ---------- Effets compilés ----------
const OP = { STATUS: 1, HEAL: 2, PEN: 3, DOT: 4, FURY: 5, CLEANSE: 6, HPLOSS: 7, REFLECT: 8, STRIKE: 9, HOT: 10, ONEOF: 11, GROUPCC: 12 };
let iconCount = 0;
const iconIds = new Map();
const iconName = [];
const iconId = (k) => { let v = iconIds.get(k); if (v === undefined) { v = iconCount++; iconIds.set(k, v); iconName[v] = k; } return v; };

function statusProto({ status, name, type, value, mods, clean, extraFlags = 0, dur = 2, dot = null, hot = 0 }, rules) {
  const def = status ? STATUSES[status] : null;
  const v = value ?? def?.v ?? 0;
  const pairs = [];
  const src = mods || (def?.mods ? Object.entries(def.mods(v)).map(([stat, val]) => ({ stat, value: val })) : []);
  for (const m of src) {
    if (!(m.stat in S)) throw new Error(`Stat inconnue : ${m.stat}`);
    pairs.push(S[m.stat], m.value);
    if (m.exceed && CAP_OF[m.stat]) pairs.push(S[CAP_OF[m.stat]], m.value);
  }
  let flags = (def?.flags || 0) | extraFlags;
  if (status === 'forbidFury') flags = F.NO_FURY | (rules.forbidFuryStops ? F.HARD : 0);
  const ty = type || def?.type || 'buff';
  return { icon: iconId(status || name), status: status || null, name: name || def?.name || status, type: ty, value: v,
    clean: def && def.clean === false ? false : (clean ?? def?.clean ?? true), flags, pairs, dur, dot, hot };
}

function compileEffects(effects, me, units, rules) {
  const out = [];
  for (const e of effects || []) {
    const chance = e.chance ?? 100;
    if (e.oneOf) {
      const grp = e.oneOf.length === 1 ? e.oneOf[0] : null;
      const same = grp && grp.every((x) => x.to === grp[0].to && x.to !== 'target' && x.to !== 'attacker' && x.to !== undefined);
      if (same && chance < 100 && grp.some((x) => x.status && STATUSES[x.status]?.type === 'cc')) {
        // « X % de poser A et B » : un seul jet par cible, chance + taux de contrôle − résistance
        out.push({ op: OP.GROUPCC, sel: compileSel(grp[0].to, me, units), chance, subs: compileEffects(grp.map((x) => ({ ...x, to: 'target', chance: undefined, forced: true })), me, units, rules) });
      } else {
        const w = e.weights || e.oneOf.map(() => 1);
        out.push({ op: OP.ONEOF, sel: null, chance, w, wt: w.reduce((a, b) => a + b, 0), subs: e.oneOf.map((g) => compileEffects(g, me, units, rules)) });
      }
      continue;
    }
    const base = { op: 0, sel: compileSel(e.to, me, units, !!(e.penetration || e.strike)), chance, forced: !!e.forced, cc: false, p: null, v: 0, magic: e.attackType ? e.attackType === 'magic' : me.magic };
    const push = (x) => out.push({ ...base, ...x });
    if (e.strike) push({ op: OP.STRIKE, v: e.strike });
    else if (e.hot) push({ op: OP.HOT, p: statusProto({ name: 'Soin continu', type: 'buff', clean: true, hot: e.hot, extraFlags: F.HOT, dur: e.duration ?? 2 }, rules) });
    else if (e.heal) push({ op: OP.HEAL, v: e.heal });
    else if (e.penetration) push({ op: OP.PEN, v: e.penetration });
    else if (e.dot) push({ op: OP.DOT, v: e.dot.pct, burst: e.dot.name === 'Burst', sticky: e.dot.name === 'Sticky acid',
      p: statusProto({ name: e.dot.name || 'DoT', type: 'dot', clean: !UNCLEANSABLE_DOTS.has(e.dot.name), extraFlags: F.DOT, dur: e.dot.duration ?? 2 }, rules) });
    else if (e.fury) push({ op: OP.FURY, v: e.fury });
    else if (e.cleanse) push({ op: OP.CLEANSE, v: e.cleanse === 'all' ? 3 : e.cleanse === 'buff' ? 2 : 1 });
    else if (e.hpLossPct) push({ op: OP.HPLOSS, v: e.hpLossPct });
    else if (e.reflect) push({ op: OP.REFLECT, v: e.reflect });
    else if (e.status) {
      if (rules.pve && e.status === 'poisonousWind') continue;
      push({ op: OP.STATUS, cc: STATUSES[e.status].type === 'cc', p: statusProto({ status: e.status, name: STATUSES[e.status].name, value: e.value, clean: e.cleansable, dur: e.duration ?? 2, type: e.type }, rules) });
    } else if (e.mods) {
      const mk = (mods, name) => push({ op: OP.STATUS, tag: e.name, p: { ...statusProto({ name, type: e.type || 'buff', mods, clean: e.cleansable, dur: e.duration ?? 2 }, rules), label: e.name, value: mods.length === 1 ? mods[0].value : 0 } });
      // Un bonus libre est une icône par stat et par sens : « attaque + » n'existe qu'une fois sur un ninja.
      // Sans durée écrite, c'est un bonus de talent acquis : il ne remplace pas et n'est pas remplacé par un bonus à durée.
      if (rules.sameIcon) for (const m of e.mods) mk([m], `${m.stat}${m.value > 0 ? '+' : '-'}${e.duration === Infinity ? '∞' : ''}`);
      else mk(e.mods, e.name || JSON.stringify(e.mods));
    }
  }
  return out;
}

function compileSkill(skill, me, units, rules) {
  const hit = (h) => ({ sel: compileSel(h.target || 'front-row', me, units, true), pct: h.pct ?? 100, magic: h.attackType ? h.attackType === 'magic' : me.magic,
    byRole: h.pctByRole ? ROLES.map((r) => h.pctByRole[r] ?? h.pct ?? 100) : null, byNature: h.pctByNature || null });
  const f = skill.fury || null;
  return { name: skill.name || null, hits: (skill.hits || [{ target: skill.target || 'front-row', pct: skill.skillPct ?? 100 }]).map(hit),
    choices: skill.hitChoices ? { list: skill.hitChoices.map((c) => c.hits.map(hit)), w: skill.hitChoices.map((c) => c.chance ?? 1), wt: skill.hitChoices.reduce((a, c) => a + (c.chance ?? 1), 0) } : null,
    pre: compileEffects(skill.pre, me, units, rules), effects: compileEffects(skill.effects, me, units, rules), hasFury: !!f, fSelf: f?.self || 0, fAllies: f?.allies || 0 };
}

// ---------- Unités ----------
class Unit {
  constructor(m, team, i, pos) {
    const n = m.ninja;
    this.i = i; this.team = team; this.pos = pos; this.ninja = n;
    this.name = m.label || n.name; this.ninjaName = n.name.toLowerCase();
    this.role = ROLES.indexOf(n.role); this.isMain = !!n.isMain;
    this.nature = m.nature || 'none'; this.natureLevel = m.natureLevel || 1;
    this.tags = n.tags || []; this.gender = n.gender || null;
    this.magic = (m.attackType || n.attackType || (n.role === 'supporter' ? 'magic' : 'physical')) === 'magic';
    this.base = new Float64Array(NS);
    this.atkMain = 0; this.atkAlt = 0;
    this.tal = new Float64Array(NS); this.tal0 = new Float64Array(NS); // somme (ou produit, pour MULT) des bonus permanents
    this.ico = new Float64Array(NS);
    this.scaled = []; this.perm = []; this.permStatus = [];
    this.immune = new Set(); this.immDodge = 0; this.immFury = false;
    this.triggers = []; this.special = null; this.normal = null;
    // état du combat
    this.hp = 1; this.maxHp = 1; this.fury = 0; this.alive = true; this.fx = []; this.flags = 0;
    this.used = []; this.stamp = 0; this.turns = 0;
    this.dealt = 0; this.taken = 0; this.healed = 0; this.kills = 0; this.lost = 0; this.ccGiven = 0;
  }
}

export function createMatch(teamA, teamB, ruleSet) {
  const rules = { ...defaultRules(), ...(ruleSet || {}) };
  const units = [];
  [teamA, teamB].forEach((t, k) => t.members.forEach((m) => units.push(new Unit(m, k, units.length, m.pos ?? 0))));
  const N = units.length;
  const teamMask = [0, 0];
  for (const u of units) teamMask[u.team] |= 1 << u.i;
  const rowMask = [0, 1, 2].map((r) => units.reduce((a, u) => a | (u.role === r ? 1 << u.i : 0), 0));

  // --- stats, talents, équipements ---
  const members = [...teamA.members, ...teamB.members];
  const allPerm = []; // { u, s, v, owner, scale, per, below, kind }
  units.forEach((u, idx) => {
    const st = members[idx].stats || {};
    for (const k in S) if (typeof st[k] === 'number') u.base[S[k]] = st[k];
    u.base[S.hp] = st.hp || 1;
    u.atkMain = st.atk || 0; u.atkAlt = st.atkAlt ?? u.atkMain;
    u.fury0 = st.fury ?? 100;
  });
  const singles = []; // bonus à cible unique choisie au début (« l'allié qui a le plus de Dégâts »), posés en dernier
  const spread = (u, entries, picked = 0) => {
    for (const e of entries) {
      if (e.on) {
        u.triggers.push({ on: e.on, chance: e.chance ?? 100, cond: e.cond || null, requires: e.requires || null, once: e.once,
          revive: (e.effects || []).find((x) => x.revive)?.revive || 0, effects: compileEffects((e.effects || []).filter((x) => !x.revive), u, units, rules) });
        continue;
      }
      const sel = compileSel(e.to || 'self', u, units);
      const selfOnly = (e.to || 'self') === 'self' && !e.scale && !e.hpBelow;
      let mask = sel.mask;
      if (sel.pick > 2 && !picked) { singles.push([u, e, sel]); continue; }
      if (picked) mask = picked;
      for (const t of units) {
        if (!(mask & (1 << t.i))) continue;
        for (const mo of e.mods || []) {
          if (!(mo.stat in S)) throw new Error(`Stat inconnue : ${mo.stat} (${u.name})`);
          const inPanel = selfOnly && PANEL.has(mo.stat) && !(e.late && rules.lateSelf);
          if (mo.exceed && CAP_OF[mo.stat]) allPerm.push({ u: t, s: S[CAP_OF[mo.stat]], v: mo.value, owner: u, scale: e.scale ? u : null, per: e.scale || 0, below: e.hpBelow || 0, icon: false });
          if (inPanel) continue;
          allPerm.push({ u: t, s: S[mo.stat], v: mo.value, owner: u, scale: e.scale ? u : null, per: e.scale || 0, below: e.hpBelow || 0, icon: mo.kind === 'icon' });
        }
        for (const im of e.immune || []) t.immune.add(im);
        if (e.status) t.permStatus.push({ p: statusProto({ status: e.status, name: STATUSES[e.status].name, value: e.value, clean: false, dur: Infinity }, rules), src: u });
      }
    }
  };
  units.forEach((u, idx) => {
    const m = members[idx];
    const kit = resolveKit(u.ninja, m.awakening, m.skillAwakening);
    const entries = [...kit.talents];
    if (u.isMain) for (const t of m.mainTalents || []) if (t?.stat && t.value) entries.push({ to: { side: t.side === 'enemy' ? 'enemy' : 'ally', pick: 'all' }, mods: [{ stat: t.stat, value: t.value }] });
    for (const g of m.gearEntries || []) entries.push(...g);
    spread(u, entries);
    u.special = kit.special ? compileSkill(kit.special, u, units, rules) : null;
    u.normal = compileSkill(kit.normal, u, units, rules);
  });
  const PICK_STAT = { 4: ['hp', 1], 5: ['hp', -1], 6: ['hp', 1], 7: ['atk', -1], 8: ['speed', -1], 9: ['speed', 1], 10: ['air', -1], 11: ['air', 1], 12: ['ccRes', -1], 13: ['ccRes', 1], 14: ['ccRate', 1], 15: ['dr', -1] };
  const startValue = (x, key) => {
    const b = key === 'atk' ? x.atkMain : x.base[S[key]], pct = key === 'hp' || key === 'atk' || key === 'speed';
    let v = pct ? 100 : b;
    for (const p of allPerm) if (p.u === x && p.s === S[key] && !p.scale && !p.below) v += p.v;
    return pct ? b * v / 100 : v;
  };
  const chosen = singles.map(([u, e, sel]) => {
    const [key, dir] = PICK_STAT[sel.pick] || ['hp', 1];
    const pool = units.filter((x) => sel.mask & (1 << x.i)).sort((a, b) => dir * (startValue(a, key) - startValue(b, key)));
    return [u, e, pool.slice(0, sel.n).reduce((a, x) => a | (1 << x.i), 0)];
  });
  for (const [u, e, mask] of chosen) if (mask) spread(u, [e], mask);
  for (const u of units) { // renforcement de nature : un allié X renforce les alliés BOOSTS[X]
    if (u.nature !== 'none' && units.some((a) => a.team === u.team && a !== u && BOOSTS[a.nature] === u.nature)) {
      allPerm.push({ u, s: S.hp, v: 11, owner: u, scale: null, per: 0, below: 0, icon: false }, { u, s: S.atk, v: 1, owner: u, scale: null, per: 0, below: 0, icon: false });
    }
    const boost = members[u.i].boost;
    if (boost) for (const k of Object.keys(boost)) allPerm.push({ u, s: S[k], v: boost[k], owner: u, scale: null, per: 0, below: 0, icon: false });
  }
  const off = rules.pve ? new Set(PVE_OFF.map((k) => S[k])) : null;
  for (const p of allPerm) {
    if (off?.has(p.s)) continue;
    if (p.scale || p.below) p.u.scaled.push(p); else p.u.perm.push(p);
  }
  const sumPerm = (u, out) => {
    out.fill(0); for (const s of MULT) out[s] = 1;
    for (const p of u.perm) {
      if (rules.deathStopsTalents && p.owner !== u && !p.owner.alive) continue;
      if (MULT.has(p.s) && !p.icon) out[p.s] *= 1 + p.v / 100; else if (MULT.has(p.s)) continue; else out[p.s] += p.v;
    }
  };
  const permIcons = units.map((u) => u.perm.filter((p) => p.icon && MULT.has(p.s)));
  for (const u of units) {
    sumPerm(u, u.tal0);
    u.immDodge = (u.immune.has('superDodge') ? F.SUPER_DODGE : 0) | (u.immune.has('sSuperDodge') ? F.S_SUPER_DODGE : 0) | (u.immune.has('shielding') ? F.SHIELDING : 0) | (u.immune.has('void') ? F.VOID : 0);
    u.immFury = u.immune.has('furyReduction');
    u.trigAttacked = u.triggers.filter((t) => t.on === 'attacked');
    u.trigAfter = u.triggers.filter((t) => t.on === 'acted' || t.on === 'skill');
    u.trigDeath = u.triggers.filter((t) => t.on === 'death');
    u.immIcons = new Set([...u.immune].map((x) => iconId(x)));
    if (u.immune.has('stickyAcid')) u.immIcons.add(iconId('Sticky acid'));
    u.hasScaledStat = new Uint8Array(NS); for (const p of u.scaled) u.hasScaledStat[p.s] = 1;
    u.natVs = units.map((t) => natureBonus(u.nature, u.natureLevel, t.nature, t.natureLevel));
  }
  // voisin de ligne qui profite d'un Tour Bonus : proche → milieu → loin → proche
  const nextInLine = units.map((u) => (u.role === 0 ? [] : units.filter((x) => x.team === u.team && x.role === u.role && x !== u)
    .sort((a, b) => (a.pos > u.pos ? 0 : 1) - (b.pos > u.pos ? 0 : 1) || a.pos - b.pos)));

  // --- état d'un combat ---
  let rs = 1, aliveMask = 0, round = 0, current = null, log = null, stampNo = 0;
  const rnd = () => { rs = (rs + 0x6d2b79f5) | 0; let t = rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const roll = (pct) => pct >= 100 || (pct > 0 && rnd() * 100 < pct);
  const ev = (k, o) => { o.k = k; o.r = round; log.push(o); };

  const lostPct = (u) => (u.hp >= u.maxHp ? 0 : 100 * (1 - u.hp / u.maxHp));
  function scaledSum(u, s) {
    let v = 0;
    for (const p of u.scaled) {
      if (p.s !== s) continue;
      if (rules.deathStopsTalents && p.owner !== u && !p.owner.alive) continue;
      if (p.below && 100 * u.hp >= p.below * u.maxHp) continue;
      v += p.scale ? p.v * Math.floor(lostPct(p.scale) / p.per) : p.v;
    }
    return v;
  }
  const mod = (u, s) => u.tal[s] + u.ico[s] + (u.hasScaledStat[s] ? scaledSum(u, s) : 0);
  const val = (u, s) => u.base[s] + mod(u, s);
  const capped = (u, i) => { const [s, c] = CAPS[i]; const v = val(u, s), cap = rules.statCap ? rules.statCap + mod(u, c) : Infinity; return v < cap ? v : cap; };
  const scaledMul = (u, a, b) => { // talents « par 10 % de PV perdus » : chacun multiplicatif
    let f = 1;
    for (const p of u.scaled) if (p.s === a || p.s === b) {
      if (rules.deathStopsTalents && p.owner !== u && !p.owner.alive) continue;
      if (p.below && 100 * u.hp >= p.below * u.maxHp) continue;
      f *= 1 + (p.scale ? p.v * Math.floor(lostPct(p.scale) / p.per) : p.v) / 100;
    }
    return f;
  };
  function attackOf(u, magic, minusIcons) {
    const k = magic ? S.matk : S.patk;
    const base = magic === u.magic ? u.atkMain : u.atkAlt;
    let f = u.tal[S.atk] * u.tal[k];
    let ico = u.ico[S.atk] + u.ico[k];
    const ign = u.tal[S.ignoreAtkReduction] + u.ico[S.ignoreAtkReduction];
    if (ign > 0) { // « ignore X % de baisse d'attaque » : X points de malus en moins, répartis sur les malus subis
      let red = 0, negIco = 0;
      const live = (p) => !(rules.deathStopsTalents && p.owner !== u && !p.owner.alive);
      for (const p of u.perm) if ((p.s === S.atk || p.s === k) && !p.icon && p.v < 0 && live(p)) red -= p.v;
      for (const e of u.fx) for (let i = 0; i < e.p.pairs.length; i += 2) if ((e.p.pairs[i] === S.atk || e.p.pairs[i] === k) && e.p.pairs[i + 1] < 0) negIco -= e.p.pairs[i + 1];
      red += negIco;
      if (red > 0) {
        const keep = Math.max(0, 1 - ign / red);
        for (const p of u.perm) if ((p.s === S.atk || p.s === k) && !p.icon && p.v < 0 && live(p)) f *= (1 + p.v * keep / 100) / (1 + p.v / 100);
        ico += negIco * (1 - keep);
      }
    }
    if (u.hasScaledStat[S.atk] || u.hasScaledStat[k]) f *= scaledMul(u, S.atk, k);
    const v = base * f * (1 + (ico - minusIcons) / 100);
    return v > 0 ? v : 0;
  }
  function defenseOf(att, u, magic, extra) {
    const k = magic ? S.mdef : S.pdef;
    let f = u.tal[S.def] * u.tal[k];
    if (u.hasScaledStat[S.def] || u.hasScaledStat[k]) f *= scaledMul(u, S.def, k);
    let g = 1 + (u.ico[S.def] + u.ico[k] - extra) / 100;
    if (g < 0) g = 0; // la baisse de défense s'arrête à 100 %
    if (att) { const ig = mod(att, S.ignoreDef) - mod(u, S.immuneIgnoreDef); if (ig > 0) g -= ig / 100; } // au-delà de 100 %, l'excès s'ajoute à l'attaque
    return u.base[k] * f * g;
  }
  function shieldOf(att, u) {
    const p = mod(u, S.pdefShield), m = mod(u, S.mdefShield);
    if (p <= 0 && m <= 0) return 0;
    const pierce = 1 - Math.min(100, att ? mod(att, S.shieldPierce) : 0) / 100;
    return ((p > 0 ? u.base[S.pdef] * u.tal[S.def] * u.tal[S.pdef] * p : 0) + (m > 0 ? u.base[S.mdef] * u.tal[S.def] * u.tal[S.mdef] * m : 0)) / 100 * pierce;
  }
  const speedOf = (u) => u.base[S.speed] * (1 + (u.tal[S.speed] + (u.hasScaledStat[S.speed] ? scaledSum(u, S.speed) : 0)) / 100) * (1 + u.ico[S.speed] / 100);

  // --- ciblage ---
  const METRIC = [null, null, null, null, (u) => u.hp, (u) => -u.hp, (u) => u.hp / u.maxHp, (u) => -attackOf(u, u.magic, 0), (u) => -speedOf(u), speedOf,
    (u) => -val(u, S.air), (u) => val(u, S.air), (u) => -mod(u, S.ccRes), (u) => mod(u, S.ccRes), (u) => mod(u, S.ccRate), (u) => -val(u, S.dr)];
  function targets(sel, ctx) {
    if (sel.pick < 0) return sel.pick === T_HIT ? ctx.hit : ctx.attacker ? [ctx.attacker] : [];
    let m = sel.mask & aliveMask, pick = sel.pick;
    if (!m && sel.fb) { m = sel.fb & aliveMask; pick = 1; }
    if (pick === 1) { for (let r = 0; r < 3; r++) if (m & rowMask[r]) { m &= rowMask[r]; break; } } else if (pick === 2) { for (let r = 2; r >= 0; r--) if (m & rowMask[r]) { m &= rowMask[r]; break; } }
    const out = [];
    for (let i = 0; i < N; i++) if (m & (1 << i)) out.push(units[i]);
    if (pick < 3) return out;
    const n = sel.n2 > sel.n ? sel.n + Math.floor(rnd() * (sel.n2 - sel.n + 1)) : sel.n;
    if (pick === 3) {
      while (out.length > n) out.splice(Math.floor(rnd() * out.length), 1);
      return out;
    }
    const f = METRIC[pick];
    if (n === 1) { let b = null, bv = Infinity; for (const u of out) { const v = f(u); if (v < bv) { bv = v; b = u; } } return b ? [b] : []; }
    return out.map((u) => [f(u), u]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
  }

  // --- états ---
  function refreshFlags(u) { let f = 0; for (const e of u.fx) f |= e.p.flags; u.flags = f; }
  function removeAt(u, i) {
    const p = u.fx[i].p;
    for (let j = 0; j < p.pairs.length; j += 2) u.ico[p.pairs[j]] -= p.pairs[j + 1];
    u.fx.splice(i, 1);
  }
  const dodges = (src, u) => (u.flags & (F.SUPER_DODGE | F.S_SUPER_DODGE)) & ~(src ? src.immDodge : 0);
  function addStatus(src, u, p, extra) {
    if (!u.alive) return false;
    const hostile = p.type !== 'buff';
    if (hostile) {
      if (u.immIcons.has(p.icon) || (p.status === 'deathSeed' && u.flags & F.IMM_DEATH_SEED) || (p.status === 'stun' && u.flags & F.IMM_STUN)) { if (log) ev('immune', { t: u.i, n: p.name }); return false; }
      if (src && src.team !== u.team && dodges(src, u)) { if (log) ev('avoid', { t: u.i, n: p.name }); return false; }
      if (p.type === 'cc' ? u.flags & F.CC_IMMUNE : u.flags & F.DEBUFF_IMMUNE) { if (log) ev('immune', { t: u.i, n: p.name }); return false; }
    } else if (u.flags & F.NO_BUFF) { if (log) ev('nobuff', { t: u.i, n: p.name }); return false; }
    for (let i = 0; i < u.fx.length; i++) if (u.fx[i].p.icon === p.icon) {
      if (u.fx[i].left === Infinity && p.dur !== Infinity) return true; // un effet permanent n'est pas remplacé
      removeAt(u, i); break;
    }
    u.fx.push({ p, left: p.dur, fresh: current === u, src, atk: extra || 0 });
    for (let j = 0; j < p.pairs.length; j += 2) u.ico[p.pairs[j]] += p.pairs[j + 1];
    u.flags |= p.flags; if (u.fx.length > 1) refreshFlags(u);
    if (p.type === 'cc' && src && src.team !== u.team) src.ccGiven++;
    if (log) ev('status', { s: src ? src.i : -1, t: u.i, n: p.label && !p.status ? p.label : p.name, id: p.status, ty: p.type, v: p.value, d: p.dur, key: p.icon });
    return true;
  }

  // --- PV ---
  function recomputeAll() { for (const u of units) sumPerm(u, u.tal); }
  function kill(u, src, how) {
    const rev = u.trigDeath.find((t) => t.revive && !(t.used === stampFight));
    if (rev) {
      if (rev.once !== false) rev.used = stampFight;
      u.hp = u.maxHp * rev.revive / 100;
      for (let i = u.fx.length - 1; i >= 0; i--) if (u.fx[i].p.type !== 'buff') removeAt(u, i);
      refreshFlags(u);
      if (log) ev('revive', { t: u.i, v: rev.revive, hp: u.hp });
      runEffects(u, rev.effects, { hit: [], attacker: src });
      return;
    }
    u.hp = 0; u.alive = false; aliveMask &= ~(1 << u.i);
    if (src && src.team !== u.team) src.kills++;
    if (rules.deathStopsTalents) recomputeAll();
    if (log) ev('death', { t: u.i, s: src ? src.i : -1, how });
    for (const t of u.trigDeath) if (!t.revive && roll(t.chance)) runEffects(u, t.effects, { hit: [], attacker: src, dead: true });
  }
  function hurt(u, d, src, how, info) {
    if (!u.alive) return;
    if (src && src.team !== u.team) src.dealt += Math.min(d, u.hp);
    u.taken += Math.min(d, u.hp);
    u.hp -= d;
    if (log) ev('hit', { s: src ? src.i : -1, t: u.i, v: d, how, hp: Math.max(0, u.hp), ...(info || {}) });
    if (u.hp <= 0) kill(u, src, how);
  }
  function heal(src, u, pct, magic) {
    if (!u.alive) return;
    if (u.flags & F.NO_HEAL) { if (log) ev('noheal', { t: u.i }); return; }
    let neg = 0;
    const k = magic ? S.matk : S.patk;
    for (const e of src.fx) for (let i = 0; i < e.p.pairs.length; i += 2) if ((e.p.pairs[i] === S.atk || e.p.pairs[i] === k) && e.p.pairs[i + 1] < 0) neg -= e.p.pairs[i + 1];
    const atk = (magic === src.magic ? src.atkMain : src.atkAlt) * src.tal[S.atk] * src.tal[k];
    const rec = Math.max(0, val(u, S.recovery) + (u.role === 0 ? 40 : 0)) * (1 - mod(u, S.recoveryCut) / 100);
    let v = atk * Math.max(0, 1 - neg / 100) * (Math.max(0, val(src, S.dr)) + rec) / 100 * pct / 100 * furyMul(src.fury) * Math.max(0, 1 - mod(u, S.healCut) / 100);
    let crit = false;
    if (rules.healCrit && roll(capped(src, 0))) { v *= 1.5; crit = true; }
    v = Math.max(0, Math.min(v, u.maxHp - u.hp));
    if (v > 0) { u.hp += v; src.healed += v; if (log) ev('heal', { s: src.i, t: u.i, v, hp: u.hp, crit }); }
  }
  const furyMul = (f) => (f > 100 ? 1 + 0.0025 * (f - 100) : 1);
  function changeFury(src, u, n) {
    if (!u.alive || !n) return;
    if (n > 0 && u.flags & F.NO_FURY) { if (log) ev('nofury', { t: u.i }); return; }
    if (n < 0 && src.team !== u.team && u.immFury) { if (log) ev('immune', { t: u.i, n: 'la perte de fury' }); return; }
    if (n > 0 && rules.furyCrit && roll(capped(src, 0))) n *= 1.5;
    const b = u.fury;
    u.fury = n > 0 ? Math.max(b, Math.min(rules.furyCap, b + n)) : Math.max(0, b + n);
    if (log && u.fury !== b) ev('fury', { t: u.i, v: u.fury - b, f: u.fury });
  }

  // --- un coup direct ---
  let lostStamp = 0;
  function strike(a, u, pct, magic, special) {
    if (dodges(a, u)) { if (log) ev('miss', { s: a.i, t: u.i, how: 'dodge' }); return false; }
    if (!roll(val(a, S.hit) - val(u, S.dodge))) { if (log) ev('miss', { s: a.i, t: u.i, how: 'esquive' }); return false; }
    const imm = mod(u, S.immuneWeakenDef), wd = mod(a, S.weakenDef) - (imm > 0 ? imm : 0);
    const weaken = (wd > 0 ? wd : 0) - mod(u, S.weakenAtk);
    const atk = attackOf(a, magic, mod(u, S.ignoreEnemyAtk) + (weaken < 0 ? -weaken : 0));
    const def = defenseOf(a, u, magic, weaken > 0 ? weaken : 0);
    let dr = val(a, S.dr) + a.natVs[u.i], air = val(u, S.air);
    dr = dr < 0 ? 0 : dr > 800 ? 800 : dr; air = air < 0 ? 0 : air > 700 ? 700 : air;
    let fin = 0;
    if (!rules.pve) {
      const red = mod(u, S.finalReduction);
      fin = mod(a, S.finalDmg) - (red > 0 ? Math.max(0, red - mod(a, S.decreaseReduction) - mod(u, S.decreaseReduction)) : 0);
      if (fin < rules.finalFloor - 100) fin = rules.finalFloor - 100;
    }
    let d = 0;
    if (atk > def && dr > air && fin > -100) d = (atk - def) * pct / 100 * (dr - air) / 100 * furyMul(a.fury) * (1 + fin / 100) * Math.max(0, 1 + mod(u, S.dmgTaken) / 100);
    const crit = roll(capped(a, 0) - capped(u, 1));
    const block = (rules.critAndBlock || !crit) && roll(capped(u, 3) - capped(a, 2));
    if (crit) d *= Math.max(1, 1.5 + (mod(a, S.critDmg) + mod(u, S.critDmgTaken)) / 100);
    if (block) d *= 0.67;
    if (d > 0) d = Math.max(0, d - shieldOf(a, u));
    const calc = log ? { atk, def, dr, air, fin, pct, f: a.fury } : null;
    if ((special && u.flags & F.VOID && !(a.immDodge & F.VOID)) || (u.flags & F.SHIELDING && !(a.immDodge & F.SHIELDING))) {
      if (log) ev('miss', { s: a.i, t: u.i, how: special && u.flags & F.VOID ? 'void' : 'shielding' });
    } else {
      let helper = null, hd = 0, full = d;
      if (rules.assist && d > 0 && roll(val(u, S.aid))) {
        for (const x of units) if (x.alive && x.team === u.team && (!helper || x.hp > helper.hp)) helper = x;
        d = full * 0.25; hd = full * 0.25;
        if (helper === u) { d += hd; hd = 0; }
      }
      u.lost = u.stamp === lostStamp ? u.lost + d : d; u.stamp = lostStamp;
      hurt(u, d, a, special ? 'special' : 'normal', log ? { crit, block, calc, aid: helper ? helper.i : -1 } : null);
      if (hd > 0 && helper.alive) hurt(helper, hd, a, 'aid', null);
    }
    if (!rules.pve) {
      if (crit && u.alive) { const sc = val(a, S.sCrit) - mod(u, S.sCritRes); if (sc > 0) hurt(u, u.hp * sc / 100, a, 'scrit', null); }
      if (block && a.alive && u.alive) { const sb = val(u, S.sBlock) - mod(a, S.sBlockRes); if (sb > 0) hurt(a, a.hp * sb / 100, u, 'sblock', null); }
    }
    return true;
  }

  // --- effets ---
  function runEffects(o, effects, ctx) {
    for (const e of effects) {
      if (e.op === OP.ONEOF) {
        if (e.chance < 100 && !roll(e.chance)) continue;
        let i = 0;
        if (e.w.length > 1) { let r = rnd() * e.wt; while (i < e.w.length - 1 && (r -= e.w[i]) > 0) i++; }
        runEffects(o, e.subs[i], ctx);
        continue;
      }
      const list = targets(e.sel, ctx);
      for (let k = 0; k < list.length; k++) {
        const u = list[k];
        if (!u.alive || (!o.alive && !ctx.dead)) continue;
        if (e.op === OP.GROUPCC || (e.cc && !e.forced)) {
          const foe = u.team !== o.team;
          if (foe && rules.pve && u.team === 1) continue;
          const c = e.chance + (foe ? mod(o, S.ccRate) - mod(u, S.ccRes) : 0);
          if (!roll(c)) { if (log) ev('resist', { s: o.i, t: u.i, c, n: e.p ? e.p.name : 'contrôles' }); continue; }
          if (e.op === OP.GROUPCC) { runEffects(o, e.subs, { hit: [u], attacker: ctx.attacker, dead: ctx.dead }); continue; }
        } else if (e.chance < 100 && !roll(e.chance)) continue;
        applyOne(o, u, e, ctx);
      }
    }
  }
  function applyOne(o, u, e, ctx) {
    switch (e.op) {
      case OP.STATUS: addStatus(o, u, e.p); break;
      case OP.HEAL: heal(o, u, e.v, e.magic); break;
      case OP.HOT: addStatus(o, u, e.p); break;
      case OP.STRIKE: strike(o, u, e.v, e.magic, false); break;
      case OP.PEN: {
        if (o.team !== u.team && dodges(o, u)) { if (log) ev('miss', { s: o.i, t: u.i, how: 'dodge' }); break; }
        // mesuré en jeu : seuls les talents permanents comptent (ni états, ni bonus liés aux PV perdus)
        const k = e.magic ? S.matk : S.patk;
        const atk = (e.magic === o.magic ? o.atkMain : o.atkAlt) * o.tal[S.atk] * o.tal[k];
        const d = Math.max(0, atk * (e.v + mod(o, S.penBonus) - mod(u, S.penMalus)) / 100 - shieldOf(o, u));
        if (d > 0) hurt(u, d, o, 'pen', null);
        break;
      }
      case OP.DOT:
        addStatus(o, u, e.p, { v: attackOf(o, o.magic, 0) * e.v / 100 * (1 + (mod(o, S.dotBonus) + (e.burst ? mod(o, S['dotBonus:Burst']) : 0)) / 100), magic: o.magic, sticky: e.sticky });
        break;
      case OP.FURY: changeFury(o, u, e.v); break;
      case OP.CLEANSE: {
        let n = 0;
        for (let i = u.fx.length - 1; i >= 0; i--) {
          const x = u.fx[i];
          if (x.left === Infinity) continue;
          if (!(x.p.type === 'buff' ? e.v & 2 : e.v & 1)) continue;
          // un bonus non dissipable le devient pour un ennemi immunisé à ce bonus
          if (!x.p.clean && !(o.team !== u.team && o.immIcons.has(x.p.icon))) continue;
          removeAt(u, i); n++;
        }
        if (n) { refreshFlags(u); if (log) ev('cleanse', { s: o.i, t: u.i, v: n, fx: snapFx(u) }); }
        break;
      }
      case OP.HPLOSS: hurt(u, u.hp * e.v / 100, o, 'cost', null); break;
      case OP.REFLECT: {
        const lost = o.stamp === lostStamp ? o.lost : 0, pct = e.v - mod(u, S.reflectRes);
        if (lost > 0 && pct > 0 && !rules.pve) hurt(u, lost * pct / 100, o, 'reflect', null);
        break;
      }
      default:
    }
  }
  const snapFx = (u) => u.fx.map((e) => ({ n: e.p.label && !e.p.status ? e.p.label : e.p.name, id: e.p.status, ty: e.p.type, v: e.p.value, d: e.left, key: e.p.icon }));

  // --- tours ---
  function act(u, bonus) {
    const sealed = u.flags & F.SEAL, ready = u.special && u.fury >= 100;
    const special = ready && !sealed;
    if (!special && u.flags & F.NO_NORMAL) { if (log) ev('blocked', { t: u.i, n: 'attaque normale interdite' }); return; }
    const sk = special ? u.special : u.normal;
    if (log) ev('act', { s: u.i, special: !!special, name: sk.name, bonus, sealed: !!(ready && sealed) });
    if (special) u.casts++;
    const ctx = { hit: [], attacker: u, dead: false };
    lostStamp = ++stampNo;
    const myStamp = lostStamp;
    if (sk.pre.length) runEffects(u, sk.pre, ctx);
    let hits = sk.hits;
    if (sk.choices) { let r = rnd() * sk.choices.wt, i = 0; while (i < sk.choices.w.length - 1 && (r -= sk.choices.w[i]) > 0) i++; hits = sk.choices.list[i]; }
    const struck = [];
    for (const h of hits) for (const t of targets(h.sel, ctx)) {
      if (!t.alive || !u.alive) continue;
      const pct = h.byRole ? h.byRole[t.role] : h.byNature ? h.byNature[t.nature] ?? h.pct : h.pct;
      if (!struck.includes(t)) struck.push(t);
      if (strike(u, t, pct, h.magic, special) && !ctx.hit.includes(t)) ctx.hit.push(t);
    }
    if (u.alive) runEffects(u, sk.effects, ctx);
    if (special) { u.fury = 0; if (log) ev('fury', { t: u.i, v: 0, f: 0 }); }
    if (sk.hasFury) {
      if (sk.fSelf) changeFury(u, u, sk.fSelf);
      if (sk.fAllies) for (const a of units) if (a.alive && a.team === u.team && a !== u) changeFury(u, a, sk.fAllies);
    } else if (!special) changeFury(u, u, rules.normalFury);
    if (u.alive) for (const t of u.trigAfter) {
      if ((t.on === 'skill' && !special) || !roll(t.chance)) continue;
      runEffects(u, t.effects, ctx);
    }
    for (const t of struck) {
      if (!t.alive) continue;
      for (const g of t.trigAttacked) {
        if (g.cond && !(g.cond === 'hpHigher' ? t.hp > u.hp : t.hp < u.hp)) continue;
        if (g.requires && !t.fx.some((e) => e.p.label === g.requires || e.p.name === g.requires)) continue;
        if (!roll(g.chance)) continue;
        lostStamp = myStamp;
        runEffects(t, g.effects, { hit: [], attacker: u, dead: false });
      }
    }
  }
  const over = () => !(aliveMask & teamMask[0]) || !(aliveMask & teamMask[1]);
  function punch(u) {
    if (!u.alive || !nextInLine[u.i].length || !roll(val(u, S.punch))) return;
    const p = nextInLine[u.i].find((x) => x.alive);
    if (!p || p.flags & F.HARD) return;
    if (log) ev('punch', { s: u.i, t: p.i });
    act(p, true);
    if (rules.punchChains && !over()) punch(p);
  }
  function startTurn(u) {
    if (u.flags & F.DEATH_SEED) {
      const i = u.fx.findIndex((e) => e.p.flags & F.DEATH_SEED), src = u.fx[i].src;
      removeAt(u, i); refreshFlags(u);
      kill(u, src, 'deathSeed');
      return;
    }
    if (!(u.flags & (F.POISON_WIND | F.DOT | F.HOT))) return;
    for (const e of u.fx.slice()) {
      if (!u.alive) return;
      if (e.p.flags & F.HOT && e.src?.alive) heal(e.src, u, e.p.hot, e.src.magic);
      if (e.p.flags & F.POISON_WIND) hurt(u, u.hp * e.p.value / 100, e.src, 'poisonWind', null);
      if (e.p.flags & F.DOT) {
        if (dodges(e.src, u)) continue;
        let d = e.atk.v;
        if (!e.atk.sticky) { const b = val(u, S.bloodline); if (b > 0) d -= defenseOf(null, u, e.atk.magic, 0) * b / 100; d -= shieldOf(e.src, u); }
        if (d > 0) hurt(u, d, e.src, 'dot', { n: e.p.name });
      }
    }
  }
  function endTurn(u) {
    let gone = null;
    for (let i = u.fx.length - 1; i >= 0; i--) {
      const e = u.fx[i];
      if (e.fresh) { e.fresh = false; continue; }
      if (--e.left <= 0) { if (log) (gone ||= []).push(e.p.name); removeAt(u, i); }
    }
    refreshFlags(u);
    if (log) ev('fx', { t: u.i, gone, fx: snapFx(u) });
  }
  function turn(u) {
    current = u; u.turns++;
    if (log) ev('turn', { s: u.i, spd: speedOf(u), hp: u.hp, f: u.fury });
    startTurn(u);
    if (u.alive && !over()) {
      if (u.flags & F.HARD) {
        u.ccTurns++;
        if (log) ev('stunned', { t: u.i, n: u.fx.find((e) => e.p.flags & F.HARD).p.name });
        if (u.flags & F.CHAOS) { lostStamp = ++stampNo; strike(u, u, 100, u.magic, false); }
      } else { act(u, false); if (!over()) punch(u); }
    }
    if (u.alive) endTurn(u);
    current = null;
  }

  let stampFight = 0;
  function run(seed, wantLog = false) {
    rs = Math.imul(seed | 0, 0x9e3779b1) | 0; stampFight++; stampNo = 0; lostStamp = 0; round = 0; current = null;
    log = wantLog ? [] : null;
    aliveMask = (1 << N) - 1;
    for (const u of units) {
      u.alive = true; u.fx.length = 0; u.ico.fill(0); u.tal.set(u.tal0); u.flags = 0;
      for (const p of permIcons[u.i]) u.ico[p.s] += p.v;
      u.fury = u.fury0; u.turns = u.ccTurns = u.casts = 0; u.dealt = u.taken = u.healed = u.kills = u.lost = u.ccGiven = 0; u.stamp = -1;
    }
    for (const u of units) { u.maxHp = Math.max(1, u.base[S.hp] * (1 + u.tal[S.hp] / 100)); u.hp = u.maxHp; }
    for (const u of units) for (const x of u.permStatus) addStatus(x.src, u, x.p);
    if (log) ev('start', { units: units.map((u) => ({ i: u.i, team: u.team, name: u.name, id: u.ninja.id, role: ROLES[u.role], pos: u.pos, nature: u.nature, hp: u.hp, maxHp: u.maxHp, fury: u.fury, fx: snapFx(u) })) });
    let first = -1, passed = 0;
    while (!over() && round < rules.maxRounds) {
      round++; passed = 0;
      if (log) ev('round', { n: round });
      let todo = aliveMask;
      while (!over()) {
        let best = null, bs = -Infinity;
        todo &= aliveMask;
        for (let i = 0; i < N; i++) if (todo & (1 << i)) { const s = speedOf(units[i]); if (s > bs || (s === bs && rnd() < 0.5)) { bs = s; best = units[i]; } }
        if (!best) break;
        todo &= ~(1 << best.i);
        if (first < 0) first = best.i;
        passed++; turn(best);
      }
    }
    const a = aliveMask & teamMask[0], b = aliveMask & teamMask[1];
    const hp = [0, 0], max = [0, 0];
    for (const u of units) { max[u.team] += u.maxHp; if (u.alive) hp[u.team] += u.hp; }
    let winner = a && !b ? 0 : b && !a ? 1 : -1;
    const timeout = !!(a && b);
    if (timeout) {
      const ty = [teamA.type, teamB.type];
      winner = rules.tankHolds && ty.includes('tank') && ty.includes('dps') ? ty.indexOf('tank') : hp[0] > hp[1] ? 0 : hp[1] > hp[0] ? 1 : -1;
    }
    if (log) ev('end', { winner, timeout, hp });
    return { winner, timeout, rounds: round, time: round - 1 + passed / N, hp, max, first, log };
  }

  // Bilan d'une série de combats. `half` : nombre de combats ; les graines sont fixes, donc deux variantes se comparent.
  function series(n, seed = 1) {
    const r = { n, wins: [0, 0], draws: 0, timeouts: 0, rounds: 0, dist: new Array(rules.maxRounds + 1).fill(0), first: [0, 0], hpLeft: [0, 0], quick: [0, 0], winRounds: [0, 0],
      units: units.map((u) => ({ i: u.i, team: u.team, name: u.name, id: u.ninja.id, dealt: 0, taken: 0, healed: 0, kills: 0, turns: 0, ccTurns: 0, casts: 0, ccGiven: 0, alive: 0 })) };
    for (let i = 0; i < n; i++) {
      const x = run(seed + i);
      if (x.winner < 0) r.draws++; else { r.wins[x.winner]++; r.winRounds[x.winner] += x.rounds; r.quick[x.winner] += 1 / (1 + x.time); } // victoire immédiate 1, en un round 0,5, en trois 0,25 ; défaite 0
      if (x.timeout) r.timeouts++;
      r.rounds += x.rounds; r.dist[x.rounds]++; r.first[units[x.first].team]++;
      r.hpLeft[0] += x.hp[0] / x.max[0]; r.hpLeft[1] += x.hp[1] / x.max[1];
      for (const u of units) {
        const o = r.units[u.i];
        o.dealt += u.dealt; o.taken += u.taken; o.healed += u.healed; o.kills += u.kills; o.turns += u.turns; o.ccTurns += u.ccTurns; o.casts += u.casts; o.ccGiven += u.ccGiven; o.alive += u.alive ? 1 : 0;
      }
    }
    return r;
  }

  // Fiche de combat au premier tour, bonus alliés et malus ennemis compris (sans lancer le combat).
  function sheet() {
    aliveMask = (1 << N) - 1;
    for (const u of units) { u.alive = true; u.fx.length = 0; u.ico.fill(0); u.tal.set(u.tal0); u.flags = 0; for (const p of permIcons[u.i]) u.ico[p.s] += p.v; u.maxHp = u.base[S.hp] * (1 + u.tal[S.hp] / 100); u.hp = u.maxHp; }
    return units.map((u) => ({ i: u.i, team: u.team, name: u.name, id: u.ninja.id, magic: u.magic, hp: u.maxHp, atk: attackOf(u, u.magic, 0), pdef: defenseOf(null, u, false, 0), mdef: defenseOf(null, u, true, 0), speed: speedOf(u),
      crit: capped(u, 0), antiCrit: capped(u, 1), sAtk: capped(u, 2), block: capped(u, 3),
      ...Object.fromEntries(['dr', 'air', 'hit', 'dodge', 'punch', 'aid'].map((k) => [k, val(u, S[k])])),
      ...Object.fromEntries(['ccRate', 'ccRes', 'finalDmg', 'finalReduction', 'ignoreDef', 'immuneIgnoreDef', 'weakenAtk', 'weakenDef'].map((k) => [k, mod(u, S[k])])), immune: [...u.immune] }));
  }
  const speed0 = units.map((u) => u.base[S.speed]);
  // Course à la vitesse : multiplie la vitesse d'une formation (les autres stats ne bougent pas).
  const setSpeed = (team, f) => { for (const u of units) if (u.team === team) u.base[S.speed] = speed0[u.i] * f; };
  return { run, series, sheet, setSpeed, units, rules };
}

// Bilan équitable : chaque formation joue la moitié des combats de chaque côté.
export function duel(teamA, teamB, n, seed = 1, rules) {
  const h = Math.ceil(n / 2);
  const x = createMatch(teamA, teamB, rules).series(h, seed), y = createMatch(teamB, teamA, rules).series(h, seed + 7919);
  return { n: 2 * h, win: (x.wins[0] + y.wins[1] + (x.draws + y.draws) / 2) / (2 * h), rounds: (x.rounds + y.rounds) / (2 * h),
    timeouts: (x.timeouts + y.timeouts) / (2 * h), first: (x.first[0] + y.first[1]) / (2 * h), hp: (x.hpLeft[0] + y.hpLeft[1]) / (2 * h), hpFoe: (x.hpLeft[1] + y.hpLeft[0]) / (2 * h) };
}
