// Lit la fiche anglaise d'un ninja (texte du jeu) et la traduit en données du simulateur.
// Tout ce qui n'est pas compris est rendu dans `unknown`, jamais deviné.
const STAT = [
  [/^(physical defen[sc]e|p\.? ?def) shield/, 'pdefShield'], [/^(strategy|strategic|magic) defen[sc]e shield|^s\.? ?def shield/, 'mdefShield'], [/^resistance to defen[sc]e shield/, 'shieldPierce'], [/^dot damage/, 'dotBonus'], [/^(resistance to penetration)/, 'penMalus'], [/^reflect rate resistance/, 'reflectRes'], [/^(critical|crit) damage (received|taken)/, 'critDmgTaken'],
  [/^resistance to ignore defen[sc]es?|^ignore defen[sc]e resistance/, 'immuneIgnoreDef'], [/^ignore defen[sc]es?( rate)?/, 'ignoreDef'], [/^ignore attack reduction/, 'ignoreAtkReduction'],
  [/^(final damage reduction|final reduction|reduction of final damage)/, 'finalReduction'], [/^final damage( dealt| rate)?/, 'finalDmg'], [/^total damage (received|taken)/, 'dmgTaken'], [/^critical damage|^crit damage/, 'critDmg'],
  [/^(control (resistance|immunity)|avoid control( rate)?|cc resistance|resistance to control)/, 'ccRes'], [/^control( rate)?/, 'ccRate'], [/^(damage|dmg)( rate)?/, 'dr'], [/^avoid injury( rate)?/, 'air'],
  [/^(physical|taijutsu|ninjutsu) attack/, 'patk'], [/^(strategy|strategic|magic|magical) attack/, 'matk'], [/^s\.? ?attack( rate)?/, 'sAtk'], [/^attack( rate)?/, 'atk'], [/^physical defen[sc]es?/, 'pdef'], [/^(strategy|strategic|magic) defen[sc]es?/, 'mdef'],
  [/^defen[sc]es?( rate)?/, 'def'], [/^speed/, 'speed'], [/^(hp|health)/, 'hp'], [/^crit(ical)?( rate)?/, 'crit'], [/^(counter|anti-?crit)( rate)?/, 'antiCrit'], [/^s\.? ?crit( rate)?/, 'sCrit'], [/^s\.? ?block( rate)?/, 'sBlock'], [/^block(ing)?( rate)?/, 'block'], [/^dodge( rate)?/, 'dodge'],
  [/^(hit|precision|accuracy)( rate)?/, 'hit'], [/^punch( rate)?/, 'punch'], [/^(aid|assist)( rate)?/, 'aid'], [/^(heal(ing)?|recovery)( received)?( rate)?/, 'recovery'], [/^penetration( damage)?/, 'penBonus'],
];
const STATUS = [
  [/normal attack forbid/, 'normalForbid'],
  [/s-? ?super ?dodge|s-super flash/, 'sSuperDodge'], [/super ?dodge|super flash/, 'superDodge'], [/super ?armou?r/, 'superarmor'], [/shatter ?storm/, 'shatterStorm'], [/chaotic ?storm/, 'chaoticStorm'], [/bond/, 'bond'], [/pyroblast/, 'pyroblast'],
  [/corrosion/, 'corrosion'], [/upwind/, 'upwind'], [/weakened/, 'weakened'], [/painful will/, 'painfulWill'], [/poison(ous)? wind/, 'poisonousWind'], [/wind ?bound/, 'windBound'], [/wind (escape|release|shield)/, 'windEscape'], [/fury shield/, 'furyShield'],
  [/curse( fixation)?/, 'curseFixation'], [/position interchange|shielding/, 'shielding'], [/dispirited/, 'dispirited'], [/armou?r break/, 'armorBreak'], [/strong/, 'strong'], [/accelerat/, 'acceleration'], [/death seed/, 'deathSeed'], [/(control[- ](immune|free|immunity)|immune control|cc[- ]free)/, 'ccFree'],
  [/heal(ing)? ?forbid|forbid(den)? heal|untreat/, 'untreatment'], [/forbid(den)? fury|fury forbid/, 'forbidFury'], [/soul prison|soul imprison/, 'soulPrison'], [/imprison/, 'imprison'], [/freez|froze/, 'freeze'], [/seal/, 'seal'], [/blind/, 'blind'], [/charm/, 'charm'], [/chaos/, 'chaos'], [/stun/, 'stun'],
  [/shock/, 'shock'], [/acupoint|acupuncture/, 'acupoint'], [/paraly/, 'paralysis'], [/petrif/, 'petrify'], [/expel/, 'expel'], [/disabl/, 'disable'], [/silence/, 'silence'], [/fear/, 'fear'], [/collapse/, 'collapse'], [/fury reduction/, 'furyReduction'], [/sticky acid/, 'stickyAcid'], [/crit resistance reduction/, 'critResReduction'], [/super defen[sc]e/, 'superDefense'], [/\bvoid\b/, 'void'],
];
const NATURE = /\b(water|fire|wind|thunder|lightning|earth)\b/g;
const DOT = [[/incinerat/, 'Incinerate'], [/\bburn/, 'Burn'], [/sticky acid/, 'Sticky acid'], [/poison(?!ous)/, 'Poison'], [/bleed/, 'Bleed'], [/burst/, 'Burst'], [/\bsplit/, 'Split'], [/unification/, 'Unification'], [/safeguard/, 'Safeguard'], [/petrochemical/, 'Petrochemical'], [/power loss/, 'Power Loss']];
const num = (s) => parseFloat(s);
const uniq = (a) => [...new Set(a)];

// « ally vanguard and assaulters », « 2 random enemies », « the highest speed ally » → sélecteur
export function target(txt) {
  const t = ` ${txt.replace(/'/g, ' ')} `;
  if (/\b(self|its own|himself|herself|own)\b/.test(t) && !/except/.test(t)) return 'self';
  if (/\battacker/.test(t)) return 'attacker';
  const foe = /\benem(y|ies)|opponent/.test(t), ally = /\b(ally|allies|allied|teammates?)\b/.test(t);
  if (/main char/.test(t)) return { side: foe ? 'enemy' : 'ally', pick: 'all', main: true };
  if (!foe && !ally) return null;
  const o = { side: foe ? 'enemy' : 'ally', pick: 'all' };
  const roles = [['vanguard', /vanguards?/], ['assaulter', /assaulters?/], ['supporter', /supporters?/]].filter(([, r]) => r.test(t)).map((x) => x[0]);
  if (roles.length) o.role = roles.length === 1 ? roles[0] : roles;
  const nat = uniq([...t.matchAll(NATURE)].map((m) => (m[1] === 'lightning' ? 'thunder' : m[1]))); if (/unactivated/.test(t)) nat.unshift('none');
  if (nat.length) o.nature = nat.length === 1 ? nat[0] : nat;
  if (/\bmale\b/.test(t)) o.gender = 'male'; if (/\bfemale\b/.test(t)) o.gender = 'female';
  if (/except self|except himself|except herself|other all/.test(t)) o.excludeSelf = true;
  const c = t.match(/(\d+)(?:\s*(?:-|to)\s*(\d+))? random/); if (c || /random/.test(t)) { o.pick = 'random'; o.count = c ? (c[2] ? [+c[1], +c[2]] : +c[1]) : 1; }
  const h = t.match(/(highest|lowest|most|least|fastest|slowest)\s*(hp|health|speed|avoid control|control resistance|avoid injury|control rate|damage|attack|current hp)?/);
  if (h) { const hi = /highest|most|fastest/.test(h[1]), k = /est$/.test(h[1]) && /fast|slow/.test(h[1]) ? 'speed' : { hp: 'hp', health: 'hp', 'current hp': 'hp', speed: 'speed', 'avoid control': 'ccres', 'control resistance': 'ccres', 'avoid injury': 'air', 'control rate': 'ccrate', damage: 'dr', attack: 'atk' }[h[2] || 'hp']; o.pick = `${hi ? 'highest' : 'lowest'}-${k}`; delete o.count; }
  const keys = Object.keys(o); if (keys.length === 2 && o.pick === 'all') return foe ? 'enemies' : 'allies';
  return o;
}
const WHO = '\\b(?:allies|enemies|assaulters|supporters|vanguards|ninjas?|(?:ally|enemy) (?:assaulter|supporter|vanguard)|vanguard(?= and| or|\'|\\s)(?! and| or)|self|character|(?:ally|enemy)(?! (?:vang|assau|suppo|water|fire|earth|wind|thunder|male|female|ninja|main)))';
const statusOf = (s) => { let t = s; const out = []; for (const [re, id] of STATUS) { const m = t.match(re); if (m) { out.push([id, m.index]); t = t.replace(re, (x) => ' '.repeat(x.length)); } } return out.sort((a, b) => a[1] - b[1]).map((x) => x[0]); };
const statOf = (s) => { const t = s.trim().replace(/^(their|the|its|all)\s+/, ''); for (const [re, id] of STAT) if (re.test(t)) return id; return null; };

// « speed by 116%, hp by 30%, and attack by 30% » avec changement de cible possible → [{ to, mods }]
function modsList(body, sign, first) {
  const out = []; let to = first, waiting = [];
  // la première cible peut contenir des virgules (« water, thunder, and wind allies' … ») : on la détache d'abord
  const lead = body.match(new RegExp(`^(.*?${WHO}(?:\\s*\\(except self\\))?)(?:'s|')?\\s*(?:\\(except self\\))?'?\\s+(.*)$`));
  if (lead && !/\d+%/.test(lead[1].replace(/\(.*?\)/, '')) && target(lead[1])) { to = target(lead[1]); if (/vanguard\/|supporters?\/|assaulters?\//.test(lead[1])) to.role = [...lead[1].matchAll(/vanguard|supporter|assaulter/g)].map((x) => x[0]); body = lead[2]; }
  const side = to && (to === 'enemies' || to.side === 'enemy') ? 'enemy' : 'ally';
  const parts = body.split(/,\s*(?:and\s+)?|\s+and\s+(?!(?:assaulters|supporters|vanguards?|fire|water|wind|earth|thunder)\b)/).map((x) => x.trim()).filter(Boolean);
  const cur = (t) => { let g = out.find((x) => JSON.stringify(x.to) === JSON.stringify(t)); if (!g) out.push(g = { to: t, mods: [] }); return g; };
  for (let p of parts) {
    p = p.replace(/^(increases?|decreases?|reduces?)\s+/, '');
    const own = p.match(new RegExp(`^(.*?${WHO}(?:\\s*\\(except self\\))?)(?:'s|')?\\s+(.*)$`));
    if (own) { const w = target(own[1]) || target(`${side === 'ally' ? 'ally' : 'enemy'} ${own[1]}`); if (w) { to = w; p = own[2]; } }
    const m = p.match(/^(.*?)\s*(?:by|with|of)?\s*(\d+(?:\.\d+)?%?(?:\/\d+(?:\.\d+)?%?)*)\s*%?(?: rate)?(.*)$/);
    const name = (m ? m[1] : p).trim(); const st = statOf(name); if (!st) return null;
    waiting.push(st); if (!m) continue;
    const exceed = /exceed/.test(m[3]), v = m[2].replace(/%/g, '').split('/').map(num);
    if (v.length > 1 && (Array.isArray(to?.role) ? to.role.length === v.length : false)) to.role.forEach((r, i) => cur({ ...to, role: r }).mods.push(...waiting.map((stat) => ({ stat, value: sign * v[i], ...(exceed ? { exceed } : {}) }))));
    else if (v.length > 1) return null; else cur(to).mods.push(...waiting.map((stat) => ({ stat, value: sign * v[0], ...(exceed ? { exceed } : {}) })));
    waiting = [];
  }
  return waiting.length || !out.length ? null : out;
}
const VERBS = '(?:increases?|decreases?|reduces?|dispels?|cleanses?|heals?|restores?|recovers?|has|have|makes?|puts?|deals?|attacks?|immune|ignores?|gains?|reflects?|\\d+% (?:chance|rate|probability) to)';

// Une proposition → { talents:[...], effects:[...], hits:[...], fury } ou null si elle n'est pas comprise.
function clause(s, ctx) {
  let t = s.trim().replace(/\.$/, '').replace(/^(and|then|also)\s+/, ''), chance;
  let m = t.match(/^(?:it )?(?:has |have |with )?(?:an? )?(\d+(?:\.\d+)?)% (?:chance|rate|probability) (?:to |for |of )(.*)$/); if (m) { chance = num(m[1]); t = m[2]; }
  let duration; m = t.match(/\s*for (\d+)(?: more)? (?:rounds?|turns?)\b/); if (m) { duration = +m[1]; t = t.replace(m[0], ''); }
  const add = (e) => ({ ...e, ...(chance != null && chance < 100 ? { chance } : {}) }), eff = (l) => ({ effects: l.map(add) });
  if (/^(attacks?|deals? (an? )?(additional|second|extra))|^deals? \d+% (physical|strategy) attack/.test(t) && !/penetration/.test(t)) {
    const hits = [];
    for (const p of t.split(/,\s*(?:and\s+)?(?=additional|deals|with an additional|\d+% )|,? and (?=(?:an )?additional)/)) {
      const r = p.match(/(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)*)%/); if (!r) return null;
      const to = target(p) || (hits.length ? hits[0].target : 'front-row'), v = r[1].split('/').map(num), ty = /strategy|magic/.test(p) ? { attackType: 'magic' } : /physical/.test(p) ? { attackType: 'physical' } : {};
      if (v.length > 1) { if (!Array.isArray(to?.role) || to.role.length !== v.length) return null; hits.push({ target: 'enemies', pctByRole: Object.fromEntries(to.role.map((x, i) => [x, v[i]])), ...ty }); } else hits.push({ target: to, pct: v[0], ...ty });
    }
    return { hits };
  }
  if ((m = t.match(/(\d+(?:\.\d+)?)%\s*(?:of )?(physical|strategy|magic)?\s*penetration(?: damage)?/)) && /deal/.test(t)) return eff([{ to: target(t) || 'target', penetration: num(m[1]), ...(m[2] ? { attackType: m[2] === 'physical' ? 'physical' : 'magic' } : {}) }]);
  if (/^(initiating skill deducts|subtracts|deducts)/.test(t) && (m = t.match(/(\d+)%/))) return { pre: [{ to: target(t) || 'self', hpLossPct: +m[1] }] };
  if (/^(dispels?|cleanses?|removes?)/.test(t)) { const out = []; for (const p of t.split(/,\s*(?:and\s+)?|\s+and\s+(?=\d|enem|all|ally|self)/)) { const to = target(p); if (!to) return null; out.push({ to, cleanse: /debuff/.test(p) || (!/buff/.test(p) && (to === 'self' || to === 'allies' || to.side === 'ally')) ? 'debuff' : 'buff' }); } return eff(out); }
  if (/^(heals?|recovers?|restores?(?=.*hp))/.test(t)) { const l = []; for (const p of t.split(/,\s*(?:and\s+)?/)) { m = p.match(/(\d+(?:\.\d+)?)%/); const to = target(p); if (!m || !to || /dispel|chance|enem|increase/.test(p)) return null; l.push({ to, heal: num(m[1]) }); } return eff(l); }
  if (/^(restores?|gains?).*fury/.test(t)) {
    const a = t.match(/(\d+) (?:points? of )?(?:self fury|fury (?:for|to) self|(?:for|to) self)/), b = t.match(/(\d+) (?:fury )?(?:points? )?(?:for|to) (?:all )?(?:other )?allies/), both = t.match(/(\d+) fury (?:for|to) self and allies/), one = t.match(/(\d+)/);
    if (both) return { fury: { self: +both[1], allies: +both[1] } }; if (a || b) return ctx.trigger ? eff([...(a ? [{ to: 'self', fury: +a[1] }] : []), ...(b ? [{ to: { side: 'ally', pick: 'all', excludeSelf: true }, fury: +b[1] }] : [])]) : { fury: { ...(a ? { self: +a[1] } : {}), ...(b ? { allies: +b[1] } : {}) } };
    const to = target(t); return to && one ? eff([{ to, fury: +one[1] }]) : null;
  }
  if ((m = t.match(/^(?:decreases?|reduces?|deducts?) (.*?)(?:'s?|s')? fury by (\d+)/))) { const to = target(m[1]); return to ? eff([{ to, fury: -m[2] }]) : null; }
  if ((m = t.match(/reflects? (\d+)% of (?:the )?(?:lost hp|hp lost|damage)/))) return eff([{ to: 'attacker', reflect: +m[1] }]);
  if ((m = t.match(/(?:reanimates?|revives?|resurrects?|respawns?).*?(\d+)%/))) return { revive: +m[1] };
  for (const [re, name] of DOT) if (re.test(t) && (m = t.match(/(\d+(?:\.\d+)?)%/)) && !/enter/.test(t)) { const to = target(t) || 'target'; return eff([{ to, dot: { name, pct: num(m[1]), duration: duration ?? 2 } }]); }
  if (/^(immune|immunity) (to|from)|^ignores?\b|^gains? immunity/.test(t)) {
    const out = { mods: [], immune: [] };
    for (const p of t.replace(/^(immune to|immunity to|ignores?|gains? immunity to)\s*/, '').split(/,\s*(?:and\s+)?|\s+and\s+/)) {
      m = p.match(/(\d+)%/);
      if (m) { const v = +m[1]; const k = /control/.test(p) ? 'ccRes' : /reflect/.test(p) ? 'reflectRes' : /s\.? ?block/.test(p) ? 'sBlockRes' : /s\.? ?crit/.test(p) ? 'sCritRes' : /ignore defen/.test(p) ? 'immuneIgnoreDef' : /attack reduction/.test(p) ? 'ignoreAtkReduction' : /enem.*defen/.test(p) ? 'ignoreDef' : /enem.*attack/.test(p) ? 'ignoreEnemyAtk' : /penetration/.test(p) ? 'penMalus' : null; if (!k) return null; out.mods.push({ stat: k, value: v }); } else { const st = statusOf(p); if (!st.length) return null; out.immune.push(...st); }
    }
    return { talents: [...(out.mods.length ? [{ to: 'self', mods: out.mods }] : []), ...(out.immune.length ? [{ to: 'self', immune: out.immune }] : [])] };
  }
  if ((m = t.match(/^(?:born with|gains?|naturally has)\s+(.*)$/))) { const items = m[1].split(/,\s*(?:and\s+)?|\s+and\s+/).map((p) => p.match(/(\d+(?:\.\d+)?)%\s*(.*)/)); if (items.some((x) => !x || !statOf(x[2]))) return null; return { talents: [{ to: 'self', mods: items.map((x) => ({ stat: statOf(x[2]), value: num(x[1]), ...(/exceed/.test(x[2]) ? { exceed: true } : {}) })) }] }; }
  if ((m = t.match(/^(increases?|decreases?|reduces?)\s+(.*)$/))) {
    const sign = /^inc/.test(m[1]) ? 1 : -1; let body = m[2];
    const fr = body.match(/^(.*?) for ((?:all )?(?:ally|allies|enem|earth|water|fire|wind|thunder).*?) by (\d.*)$/); if (fr) body = `${fr[2]}' ${fr[1]} by ${fr[3]}`;
    const l = modsList(body, sign, null); if (!l || l.some((x) => !x.to)) return null;
    for (const x of l) for (const y of x.mods) if (y.stat === 'recovery' && y.value < 0) { y.stat = 'recoveryCut'; y.value = -y.value; }
    if (duration != null || ctx.skill || ctx.trigger) return eff(l.map((x) => ({ to: x.to, type: x.mods[0].value > 0 ? 'buff' : 'debuff', duration: duration ?? (ctx.trigger ? Infinity : 2), mods: x.mods.map((y) => (['atk', 'patk', 'matk', 'def', 'pdef', 'mdef', 'speed'].includes(y.stat) ? { ...y, kind: 'icon' } : y)) })));
    return { talents: l };
  }
  // états : « 2 random enemies enter (20%) corrosion state », « makes … enter », « seal and freeze enemies », « puts … into »
  if ((m = t.match(/(\d+)%\)?(?: rate)? heal(?:ing)? reduction|heal(?:ing)? reduction.*?(\d+)%/)) && target(t)) return eff([{ to: target(t), status: 'healReduction', value: +(m[1] || m[2]), duration: duration ?? 2 }]);
  if (/healing state/.test(t) && (m = t.match(/(\d+)%/)) && target(t)) return eff([{ to: target(t), hot: +m[1], duration: duration ?? 2 }]);
  const st = statusOf(t);
  if (st.length && (chance != null || /enter|into|^makes?|^puts?|immun|appl(y|ies)|inflict|become|\bgains?\b/.test(t) || new RegExp(`^(${'curse|seal|freeze|blind|charm|chaos|stun|silence|paralyze|petrif|imprison|wind|acupoint|shock|disable|expel|fear|acupuncture'})`).test(t))) {
    const out = []; let last = null;
    for (const p of t.split(/,\s*(?:and\s+)?(?=(?:self|ally|allies|enem|\d+ random|the (?:highest|lowest)))/)) { const to = target(p) || last || (/enem|target/.test(t) ? 'enemies' : 'target'); last = to; const v = p.match(/\(?(\d+)%\)?/); for (const id of statusOf(p)) out.push({ to, status: id, duration: duration ?? 2, ...(v ? { value: +v[1] } : {}) }); }
    if (out.some((e) => ['furyReduction', 'stickyAcid'].includes(e.status))) return null;
    if (out.length > 1 && chance != null && chance < 100 && out.every((e) => JSON.stringify(e.to) === JSON.stringify(out[0].to))) return { effects: [{ chance, oneOf: [out] }] };
    return eff(out);
  }
  return null;
}

export function parseSheet(text, { name, role } = {}) {
  const lines = text.replace(/\r/g, '').replace(/([%a-z)])\. (?=[A-Z(])/g, '$1.\n').replace(/\((?:cannot|uncleansable|can't)[^)]*\)\.?/gi, '').replace(/\bsupports\b/gi, 'supporters').replace(/\bvanguard and assaulter (?=punch|final|attack|damage|hp)/gi, "vanguard and assaulters' ").replace(/\bassaulter and supporter (?=punch|final|attack|damage|hp)/gi, "assaulters and supporters' ").normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").split('\n').map((l) => l.trim()).filter((l) => l && l !== ',');
  const n = { id: '', name: name || '', role: role || '', base: {}, talents: [], awakenings: [], special: null, custom: true }, unknown = [], known = [];
  if (!name && lines[0] && !/[%.]/.test(lines[0])) n.name = lines[0].replace(/^#+\s*/, '');
  let zone = 'talent', aw = null, sk = null, title = null, lateSelf = false; const skills = [];
  const bucket = () => (aw ? aw.talents : n.talents);
  for (const raw of lines) {
    const l = raw.toLowerCase().replace(/\.$/, '').trim();
    if (/^\(?note/.test(l) || /awakening .*(replaces?|cancels?)/.test(l)) { if (aw && /replace/.test(l)) aw.replacePrevious = true; continue; }
    let m = l.match(/^(?:talent )?awakening (?:lvl |level )?(\d)\s*[:.]?\s*(.*)$/);
    if (m) { aw = { name: raw.split(/[:.]/)[1]?.trim() || `Éveil ${m[1]}`, talents: [] }; n.awakenings.push(aw); zone = 'talent'; sk = null; if (/%/.test(m[2])) { aw.name = `Éveil ${m[1]}`; } else continue; }
    if (/^cancels? /.test(l) || /^[\d/: ,apm]+$/.test(l) || /^\w+, \w+ \d+, \d{4}/.test(l) || /state: /.test(l)) { if (aw && /cancel/.test(l)) aw.replacePrevious = true; continue; }
    if (/^\[?(normal |special )?skill\]?$/.test(l) || /^\[?talent\]?$/.test(l)) { if (/skill/.test(l)) { zone = 'skill'; sk = null; title = /normal/.test(l) ? 'Attaque normale' : null; aw = null; } continue; }
    const body = m && m[2] ? m[2] : l;
    if (!/\d/.test(body) && !new RegExp(`\\b${VERBS}\\b`).test(body)) { title = raw; continue; } // un titre
    if (/^attacks?\b/.test(body) && (zone !== 'skill' || !sk || title)) { zone = 'skill'; aw = null; sk = { name: title || `Compétence ${skills.length + 1}`, hits: [], effects: [] }; skills.push(sk); title = null; } else if (title && aw && !aw.talents.length) { aw.name = title; title = null; }
    // ligne de base : « Increases self agility, chakra… 92% speed, 70% damage rate, and 70% avoid injury »
    if (zone === 'talent' && !aw && /^(increases self|born with)/.test(body) && /(agility|force|chakra|\d+% speed)/.test(body)) {
      for (const [k, re] of [['speed', /(\d+)% speed/], ['dr', /(\d+)% damage/], ['air', /(\d+)% avoid injury/]]) { const v = body.match(re); if (v) n.base[k] = +v[1]; }
      const c = body.match(/(\d+)% control rate/); if (c) n.talents.push({ to: 'self', mods: [{ stat: 'ccRate', value: +c[1] }] });
      const x = body.match(/(\d+)% attack/); if (x) n.talents.push({ to: 'self', mods: [{ stat: 'atk', value: +x[1] }] });
      if (!n.role) n.role = n.base.speed >= 90 || (/chakra/.test(body) && !/force/.test(body)) ? 'supporter' : 'assaulter';
      known.push(raw); continue;
    }
    let s = body, trigger = null, scale = null, cond = null, once = false;
    if ((m = s.match(/^(?:for )?every (\d+)% (?:of )?(?:self )?hp (?:loss|lost|reduction),?\s*/))) { scale = +m[1]; s = s.slice(m[0].length); }
    if ((m = s.match(/^(?:after|when|upon) (?:being )?attacked,?\s*/))) { trigger = 'attacked'; s = s.slice(m[0].length); }
    if ((m = s.match(/^if self hp is (higher|lower)(?: than (?:the )?attacker's)?,?\s*/))) { trigger = 'attacked'; cond = m[1] === 'higher' ? 'hpHigher' : 'hpLower'; s = s.slice(m[0].length); }
    if ((m = s.match(/^(?:after|upon|on|when) (?:self )?(?:death|dying|dies|dead),?\s*/))) { trigger = 'death'; s = s.slice(m[0].length); }
    if ((m = s.match(/^after (?:using |initiating |releasing |casting )?(?:special )?(?:skill|attacking|attack),?\s*/))) { trigger = /skill/.test(m[0]) ? 'skill' : 'acted'; s = s.slice(m[0].length); }
    if ((m = s.match(/^(?:upon|after|at) (?:initiating|the start of).*?,\s*/))) s = s.slice(m[0].length);
    if ((m = s.match(/^once per battle,?\s*/))) { once = true; s = s.slice(m[0].length); }
    s = s.replace(/^when in battle,?\s*/, '');
    const ctx = { skill: zone === 'skill' && !!sk, trigger }, got = [];
    let ok = true;
    const whole = clause(s, ctx); const list = whole ? [whole] : s.split(new RegExp(`,?\\s+and\\s+(?=${VERBS})|,\\s*(?=${VERBS})|;\\s*`)).map((p) => clause(p, ctx));
    for (const r of list) if (r) got.push(r); else ok = false;
    if (!ok || !got.length) { unknown.push(raw); continue; }
    if (!sk && !trigger && title && got.some((r) => r.effects)) { zone = 'skill'; aw = null; sk = { name: title, hits: [], effects: [] }; skills.push(sk); title = null; }
    known.push(raw);
    const effects = got.flatMap((r) => r.effects || []), revive = got.find((r) => r.revive);
    if (revive) { bucket().push({ on: 'death', once: true, effects: [{ revive: revive.revive }, ...effects] }); continue; }
    if (trigger) { const g = {}; for (const e of [...effects, ...got.flatMap((r) => (r.talents || []))]) (g[e.chance ?? 100] ||= []).push(e); for (const [c, l2] of Object.entries(g)) bucket().push({ on: trigger, ...(cond ? { cond } : {}), ...(+c < 100 ? { chance: +c } : {}), effects: l2.map(({ chance, ...e }) => e) }); continue; }
    for (const r of got) {
      for (const p of r.pre || []) n._pre = [...(n._pre || []), p];
      for (const e of r.talents || []) { if (e.to !== 'self' && !scale) lateSelf = true; bucket().push({ ...e, ...(scale ? { scale } : {}), ...(e.to === 'self' && lateSelf && !aw && !scale && e.mods?.some((x) => ['hp', 'atk', 'def', 'dr', 'air', 'speed', 'crit', 'block', 'dodge'].includes(x.stat)) ? { late: true } : {}) }); }
      if (sk) { sk.hits.push(...(r.hits || [])); sk.effects.push(...(r.effects || [])); if (r.fury) sk.fury = { ...(sk.fury || {}), ...r.fury }; } else if (r.effects?.length || r.hits || r.fury) { unknown.push(raw); }
    }
  }
  if (skills.length) { n.special = skills[skills.length - 1]; if (skills.length > 1) n.normal = skills[0]; if (n._pre) n.special.pre = n._pre; }
  delete n._pre;
  if (!n.awakenings.length) delete n.awakenings;
  n.id = `perso-${n.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ninja'}`;
  return { ninja: n, unknown, known };
}
