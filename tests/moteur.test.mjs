// Règles de combat, une par une, sur des ninjas fabriqués pour le test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, natureBonus } from '../src/engine/engine.js';
import { defaultRules } from '../src/engine/rules.js';

const STATS = { hp: 1e9, atk: 1e6, atkAlt: 1e6, pdef: 0, mdef: 0, speed: 100, dr: 200, air: 100, hit: 999, dodge: 0, crit: 0, antiCrit: 0, sAtk: 0, block: 0, punch: 0, aid: 0, fury: 0 };
let serial = 0;
function ninja(more = {}) {
  const { stats, pos = 0, nature = 'none', ...n } = more;
  return { ninja: { id: `t${++serial}`, name: `T${serial}`, role: 'assaulter', talents: [], special: { hits: [{ target: 'front-row', pct: 100 }] }, normal: { hits: [{ target: 'front-row', pct: 100 }], fury: { self: 50 } }, ...n }, pos, nature, natureLevel: 1, stats: { ...STATS, ...stats } };
}
const fight = (a, b, rules = {}, seed = 1) => createMatch({ members: [a].flat() }, { members: [b].flat() }, { ...defaultRules(), maxRounds: 1, ...rules }).run(seed, true);
const first = (r, k) => r.log.find((e) => e.k === k);
const self = (stat, value, more) => ({ to: 'self', mods: [{ stat, value }], ...more });
const near = (a, b, msg) => assert.ok(Math.abs(a - b) <= Math.abs(b) * 1e-6 + 1, `${msg || ''} ${a} ≠ ${b}`);
const fast = { speed: 1e6 };

test('dégâts : (attaque − défense) × (Dégâts − Absorption)', () => {
  near(first(fight(ninja({ stats: fast }), ninja()), 'hit').v, 1e6);
  near(first(fight(ninja({ stats: fast }), ninja({ stats: { pdef: 4e5, air: 150 } })), 'hit').v, 6e5 * 0.5);
  assert.equal(first(fight(ninja({ stats: fast }), ninja({ stats: { pdef: 2e6 } })), 'hit').v, 0);
});
test('Dégâts plafonnés à 800, Absorption à 700', () => {
  near(first(fight(ninja({ stats: { ...fast, dr: 1500 } }), ninja({ stats: { air: 1200 } })), 'hit').v, 1e6);
});
test('dégâts finaux et réduction finale', () => {
  const a = ninja({ stats: fast, talents: [self('finalDmg', 50)] }), b = ninja({ talents: [self('finalReduction', 20)] });
  near(first(fight(a, b), 'hit').v, 1.3e6);
});
test('réduction finale au-delà de 100 % : rien ne passe, sauf minimum choisi', () => {
  const a = () => ninja({ stats: fast }), b = () => ninja({ talents: [self('finalReduction', 150)] });
  assert.equal(first(fight(a(), b()), 'hit').v, 0); near(first(fight(a(), b(), { finalFloor: 40 }), 'hit').v, 4e5);
});
test('critique +50 %, blocage −33 %', () => {
  near(first(fight(ninja({ stats: { ...fast, crit: 200 } }), ninja(), { statCap: 0 }), 'hit').v, 1.5e6);
  near(first(fight(ninja({ stats: fast }), ninja({ stats: { block: 200 } }), { statCap: 0 }), 'hit').v, 0.67e6);
});
test('la spéciale part à 100 de fury, est renforcée par la fury et la remet à 0', () => {
  const r = fight(ninja({ stats: { ...fast, fury: 122 } }), ninja());
  assert.equal(first(r, 'act').special, true); near(first(r, 'hit').v, 1e6 * (1 + 22 / 400)); assert.equal(first(r, 'fury').f, 0);
  assert.equal(first(fight(ninja({ stats: { ...fast, fury: 99 } }), ninja()), 'act').special, false);
});
test('une spéciale sans fury écrite ne rend rien', () => {
  const r = fight([ninja({ stats: { ...fast, fury: 100 } }), ninja({ pos: 1, stats: { speed: 1 } })], ninja({ stats: { speed: 10 } }));
  assert.ok(!r.log.some((e) => e.k === 'fury' && e.v > 0 && e.t === 0));
});
test('contrôle : chance + bonus du lanceur − résistance de la cible', () => {
  const cc = (chance, rate, res) => { const a = ninja({ stats: { ...fast, fury: 100 }, talents: [self('ccRate', rate)], special: { hits: [], effects: [{ to: 'enemies', status: 'stun', chance, duration: 1 }] } }); let n = 0; const m = createMatch({ members: [a] }, { members: [ninja({ talents: [self('ccRes', res)] })] }, { ...defaultRules(), maxRounds: 1 }); for (let i = 0; i < 1000; i++) if (first(m.run(i, true), 'status')) n++; return n / 10; };
  assert.equal(cc(90, 100, 80), 100); assert.equal(cc(90, 0, 120), 0); assert.ok(Math.abs(cc(90, 10, 60) - 40) < 5);
});
test('un ninja étourdi perd son tour', () => {
  const a = ninja({ stats: { ...fast, fury: 100 }, special: { hits: [], effects: [{ to: 'enemies', status: 'stun', duration: 1 }] } });
  const r = fight(a, ninja()); assert.ok(first(r, 'stunned')); assert.equal(r.log.filter((e) => e.k === 'act').length, 1);
});
test('un même bonus temporaire ne se cumule pas', () => {
  const up = (v) => ({ to: 'self', type: 'buff', duration: 2, mods: [{ stat: 'atk', value: v }] });
  const a = (d) => ninja({ stats: { ...fast, fury: 100 }, special: { hits: [], effects: [up(50), up(20)], fury: { self: d } } });
  const hit = (rules) => fight(a(0), ninja(), { maxRounds: 2, ...rules }).log.find((e) => e.k === 'hit' && e.s === 0).v;
  near(hit({}), 1.2e6); near(hit({ sameIcon: false }), 1.7e6);
});
test('« affaiblit la défense » et « affaiblit l’attaque » s’opposent, sans la résistance à l’ignore défense', () => {
  const b = { pdef: 5e5 }, hit = (ta, tb) => first(fight(ninja({ stats: fast, talents: ta }), ninja({ stats: b, talents: tb })), 'hit').v, base = hit([], []);
  assert.ok(hit([self('weakenDef', 30)], []) > base); assert.ok(hit([], [self('weakenAtk', 30)]) < base);
  near(hit([self('weakenDef', 30)], [self('weakenAtk', 30)]), base); near(hit([self('weakenDef', 30)], [self('immuneIgnoreDef', 50)]), hit([self('weakenDef', 30)], []));
});
test('les talents d’un ninja mort s’arrêtent', () => {
  const aura = ninja({ role: 'vanguard', stats: { hp: 1 }, talents: [{ to: 'allies', mods: [{ stat: 'atk', value: 100 }] }] }), ally = ninja({ stats: { speed: 1 } }), killer = ninja({ stats: { speed: 1e6 } });
  const v = (rules) => fight([aura, ally], killer, rules).log.find((e) => e.k === 'hit' && e.s === 1).v;
  near(v({}), 1e6); near(v({ deathStopsTalents: false }), 2e6);
});
test('à la limite de rounds, le plus de PV restants gagne ; le tank contre un DPS avec la règle de tournoi', () => {
  const A = { type: 'tank', members: [ninja({ stats: { hp: 1e7 } })] }, B = { type: 'dps', members: [ninja({ stats: { hp: 9e8 } })] };
  assert.equal(createMatch(A, B, { ...defaultRules(), maxRounds: 3 }).run(1).winner, 1); assert.equal(createMatch(A, B, { ...defaultRules(), maxRounds: 3, tankHolds: true }).run(1).winner, 0);
});
test('une seule résurrection par ninja', () => {
  const r = fight(ninja({ stats: { ...fast, atk: 1e10 } }), ninja({ talents: [{ on: 'death', once: true, effects: [{ revive: 60 }] }] }), { maxRounds: 5 });
  assert.equal(r.log.filter((e) => e.k === 'revive').length, 1); assert.equal(r.winner, 0);
});
test('cycle des natures', () => {
  for (const [a, b] of [['water', 'fire'], ['fire', 'wind'], ['wind', 'thunder'], ['thunder', 'earth'], ['earth', 'water']]) assert.notDeepEqual(natureBonus(a, 5, b, 1), natureBonus(b, 1, a, 5), `${a} contre ${b}`);
});
test('même graine, même combat', () => { const g = () => fight(ninja({ stats: { crit: 50, block: 40 } }), ninja({ stats: { crit: 50 } }), { maxRounds: 20 }, 42); const strip = (r) => JSON.stringify([r.winner, r.rounds, r.hp]); assert.equal(strip(g()), strip(g())); });
