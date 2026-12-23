// Chaque ninja et chaque set se décrit, se bat et n'utilise que des stats connues.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACC, GEAR, NINJAS, accById, gearById, ninjaById } from '../src/data/index.js';
import { STAT_FR, S } from '../src/engine/stats.js';
import { STATUSES } from '../src/engine/statuses.js';
import { createMatch } from '../src/engine/engine.js';
import { defaultRules } from '../src/engine/rules.js';
import { line, skill, tags, talent } from '../src/core/describe.js';
import { toEngine } from '../src/core/formation.js';
import { compose } from '../src/core/propose.js';

const walk = (o, f) => { if (o && typeof o === 'object') { f(o); Object.values(o).forEach((x) => walk(x, f)); } };
test('identifiants uniques', () => { assert.equal(ninjaById.size, NINJAS.length); assert.equal(gearById.size, GEAR.length); assert.equal(accById.size, ACC.length); });
test('stats et statuts connus', () => { for (const x of [...NINJAS, ...GEAR, ...ACC]) walk(x, (o) => { if (typeof o.stat === 'string') { assert.ok(o.stat in S, `${x.name} : ${o.stat}`); assert.ok(STAT_FR[o.stat], `sans nom français : ${o.stat}`); } if (typeof o.status === 'string') assert.ok(STATUSES[o.status], `${x.name} : ${o.status}`); }); });
test('descriptions complètes', () => {
  const clean = (d, who) => { const s = line(d); assert.ok(s && !/undefined|NaN|\[object/.test(s), `${who} : ${s}`); };
  for (const n of NINJAS) { n.talents.forEach((t) => clean(talent(t), n.name)); if (n.special) skill(n.special).forEach((d) => clean(d, n.name)); tags(n); }
  for (const g of GEAR) Object.values(g.tiers).flat().forEach((e) => clean(talent(e), g.name)); for (const a of ACC) [...Object.values(a.pairs).flat(), ...(a.full || [])].forEach((e) => clean(talent(e), a.name));
});
test('chaque ninja termine un combat sans valeur invalide', () => {
  const foe = toEngine(compose(['hinata-soccer', 'reanimated-deidara', 'sakura-tsunade', 'tayuya-cursed'], 'T3')), mates = { vanguard: ['sasuke-taka', 'uzumaki-menma', 'kamado-nezuko'], assaulter: ['hidan-kakuzu', 'uzumaki-menma', 'kamado-nezuko'], supporter: ['hidan-kakuzu', 'sasuke-taka', 'uzumaki-menma'] };
  for (const n of NINJAS) { if (n.isMain) continue; const ids = [n.id, ...mates[n.role].map((x) => (x === n.id ? (n.role === 'supporter' ? 'xmas-temari' : 'cyber-naruto') : x))]; const r = createMatch(toEngine(compose(ids, 'T3')), foe, defaultRules()).series(6, 3); for (const u of r.units) for (const k of ['dealt', 'taken', 'healed']) assert.ok(Number.isFinite(u[k]) && u[k] >= 0, `${n.name} ${k}`); }
});
