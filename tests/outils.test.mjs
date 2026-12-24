// Fichiers, natures, stats types, propositions, lecture des fiches et des captures.
import { findSets } from '../src/ui/setpicker.js';
import { findNinja } from '../src/core/names.js';
import { assign, gather, stills } from '../src/core/video.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ninjaById } from '../src/data/index.js';
import { fromText, toFile } from '../src/core/files.js';
import { check, gearEntries } from '../src/core/formation.js';
import { rankNatures, withNatures } from '../src/core/natures.js';
import { parseSheet } from '../src/core/parse-sheet.js';
import { parseStats } from '../src/core/ocr.js';
import { awakeningVariants, compose, gearMixes, gearVariants, natureVariants, statVariants, swapVariants, valid } from '../src/core/propose.js';
import { job } from '../src/ui/sim.js';
import { defaultRules } from '../src/engine/rules.js';

const F = () => compose(['hinata-soccer', 'sasuke-taka', 'kamado-nezuko', 'uchiha-sarada'], 'T3', 'Essai');
test('un fichier relu redonne la même formation', () => {
  const f = F(), [{ formation: g, warnings }] = fromText(JSON.stringify(toFile(f))); assert.deepEqual(warnings, []);
  for (const m of f.members) { const x = g.members.find((y) => y.id === m.id); assert.deepEqual([x.pos, x.gear, x.acc, x.nature || 'none'], [m.pos, m.gear, m.acc, m.nature || 'none']); for (const k in m.stats) assert.ok(Math.abs(x.stats[k] - m.stats[k]) < 1, `${m.id} ${k}`); }
});
test('ancien fichier et ancienne sauvegarde', () => {
  const old = { format: 'myninja-formation', version: 1, formation: 'Vieille', ninjas: [{ ninja: 'Kamado Nezuko', id: 'kamado-nezuko', case: 'S1', nature: 'Eau', niveauNature: 3, stats: { Vie: 5e7, 'Attaque': 1e7 }, equipement: { 'Vitesse': 'Infernity' }, accessoires: { 'Force 1': 'Accessoires Crystalys', 'Force 2': 'Accessoires Crystalys' } }] };
  const [{ formation: f }] = fromText(JSON.stringify(old)), m = f.members[0]; assert.equal(m.nature, 'water'); assert.equal(m.acc[0], 'acc-crystalys'); assert.equal(m.gear[4], 'gear-infernity'); assert.equal(m.stats.hp, 5e7);
  const [{ formation: g }] = fromText(JSON.stringify([{ name: 'S', slots: { S1: { ninjaId: 'kamado-nezuko', stats: { hp: 3, extraTurn: 40 }, nature: 'fire' } } }])); assert.equal(g.members[0].stats.punch, 40);
  assert.throws(() => fromText('{}'), /Aucune formation/);
});
test('limites d’une formation', () => { assert.deepEqual(check(F()), []); const f = F(); f.members.push({ id: 'hidan-kakuzu' }); assert.ok(check(f).length); assert.ok(!valid(['hidan-kakuzu', 'hinata-soccer', 'sasuke-taka', 'cyber-naruto'])); });
test('bonus de set : 2, 4, 6 pièces et paires complètes', () => { const n = (k) => gearEntries(Array(6).fill(null).map((_, i) => (i < k ? 'gear-crystalys' : null)), []).length; assert.ok(n(1) === 0 && n(2) < n(4) && n(4) < n(6)); assert.ok(gearEntries([], Array(4).fill('acc-crystalys')).length > gearEntries([], ['acc-crystalys', 'acc-crystalys', 'acc-crystalys', null]).length); });
test('les natures classées sont triées et applicables', () => { const f = F(), r = rankNatures(f, 625); assert.equal(r.length, 625); assert.ok(r[0].v >= r[1].v && r[1].v >= r[624].v); assert.equal(withNatures(f, r[0].nat).members[1].nature, r[0].nat[f.members[1].id]); });
test('les stats types suivent le palier et la carte', () => { const a = compose(['hinata-soccer', 'sasuke-taka', 'kamado-nezuko', 'uchiha-sarada'], 'T1'), b = F(); for (let i = 0; i < 5; i++) assert.ok(a.members[i].stats.hp > b.members[i].stats.hp); });
test('les propositions se calculent', () => {
  const f = F(), foe = compose(['hidan-kakuzu', 'cyber-naruto', 'uzumaki-menma', 'xmas-temari'], 'T3');
  const v = [...natureVariants(f, 5), ...awakeningVariants(f), ...statVariants(f).slice(0, 10), ...swapVariants(f, 'T3').slice(0, 10), ...gearVariants(f, ['sasuke-taka']).slice(0, 10), ...gearMixes(f, 'sasuke-taka', ['gear-arcane', 'gear-vylon', 'gear-crystalys'], ['acc-guard', 'acc-arcane']).slice(0, 10)];
  const r = job({ type: 'rank', variants: v.map((x) => x.f), foes: [foe], n: 2, rules: defaultRules() }); assert.equal(r.length, v.length); assert.ok(r.every((x) => x.score >= 0 && x.score <= 1.001)); assert.ok(v.every((x) => check(x.f).length === 0));
});
test('combat choisi : le gagnant demandé est trouvé', () => { const m = { type: 'fight', A: F(), B: compose(['hidan-kakuzu', 'cyber-naruto', 'uzumaki-menma', 'xmas-temari'], 'T3'), rules: defaultRules(), seed: 1 }, r = job(m); assert.equal(r.log[0].k, 'start'); assert.equal(r.log.at(-1).k, 'end'); assert.equal(job({ ...m, want: r.winner }).winner, r.winner); });
test('fiche anglaise', () => {
  const r = parseSheet("Talent:\nIncreases self HP by 50%\nIncreases all allies' attack by 30%\nSome sentence with 12% nobody understands\nSkill\nBig Hit\nAttacks all enemies with a damage rate of 300%", { name: 'Test', role: 'assaulter' });
  assert.ok(r.unknown.length >= 1, 'les lignes non comprises sont signalées'); assert.ok(JSON.stringify(r.ninja.talents).includes('"atk"')); assert.equal(r.ninja.special.hits[0].pct, 300);
});
test('texte lu sur une capture', () => {
  const r = parseStats('Vie 72284592 Vitesse 24156684\nAtg Magique 25928334  Furie Initiale 103\nDef Physique 5550828 — DefMagique 8283397\nDégats 409.4% Absorption 290.5%\nPrécision 355.5% Esquive 62.3%\nCritique 90% Contre 90%\nAttaque S 90% Bloquage 81%\nTour Bonus 93,8% Aide 42,8%');
  assert.deepEqual(r.stats, { hp: 72284592, atk: 25928334, pdef: 5550828, mdef: 8283397, speed: 24156684, fury: 103, dr: 409.4, air: 290.5, hit: 355.5, dodge: 62.3, crit: 90, antiCrit: 90, sAtk: 90, block: 81, punch: 93.8, aid: 42.8 }); assert.deepEqual(r.missing, []);
});
test('personnage : tous les ninjas par défaut existent', () => { for (const m of F().members) assert.ok(ninjaById.has(m.id)); });
test('recherche d’un set par nom ou par bonus', () => {
  assert.ok(findSets('gear', 'all', 'susano').every((x) => /susano/i.test(x.set.name)));
  const cc = findSets('acc', 'all', 'chance de contrôle'); assert.ok(cc.some((x) => x.set.id === 'acc-crystalys') && !cc.some((x) => x.set.id === 'acc-iron-will'));
  assert.ok(findSets('gear', '0', 'chance de contrôle').length < findSets('gear', 'all', 'chance de contrôle').length); // une seule paire ne donne pas les bonus des 4 pièces
});
test('nom d’un ninja lu avec des fautes', () => {
  assert.equal(findNinja('Kamado Nezuk0 Niv 2RI50 Vie 81000000'), 'kamado-nezuko'); assert.equal(findNinja('GUERRIER SAKURA'), 'warrior-sakura'); assert.equal(findNinja('Vie Vitesse Attaque Contre'), null);
});
test('vidéo : un écran par ninja, morceaux réunis, attribution', () => {
  const px = (v) => new Uint8Array(400).fill(v), film = [10, 10, 10, 90, 90, 90, 200, 200, 200].map((v, i) => ({ t: i / 3, px: px(v) }));
  assert.equal(stills(film).length, 3);
  const read = (stats, id = null) => ({ stats, found: Object.keys(stats), id }), a = { hp: 8e7, atk: 1e7, pdef: 7e6, mdef: 8e6, speed: 2e7 };
  const g = gather([read(a), read({ ...a, dr: 400 }, 'xmas-rin'), read({ hp: 6e7, atk: 4e7, pdef: 9e6, mdef: 6e6, speed: 1e7 }), read({ hp: 1 })]);
  assert.equal(g.length, 2); assert.equal(g[0].stats.dr, 400); assert.equal(g[0].id, 'xmas-rin');
  assert.deepEqual(assign(g, [{ id: 'main', stats: {} }, { id: 'xmas-rin', stats: {} }]), ['xmas-rin', 'main']);
});
