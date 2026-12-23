// Équipements : effets par palier (2, 4, 6 pièces). `piece` : valeur d'une pièce, `raw` : Force / Chakra / Agilité des paliers.
export default [
  { id: 'gear-crystalys', name: 'Crystalys', piece: 76000, raw: { '2': { agility: 25000 }, '6': { agility: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'dr', value: 15 }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'finalDmg', value: 15 }] }, { on: 'skill', effects: [{ to: { side: 'ally', pick: 'all', role: 'supporter' }, status: 'strong', duration: 2, value: 10, cleansable: true }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 5 }, { stat: 'dr', value: 15 }, { stat: 'weakenAtk', value: 25 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'all', role: 'assaulter' }, status: 'chaoticStorm', duration: 2, value: 10 }] }],
  } },
  { id: 'gear-defiance', name: 'Defiance', piece: 73000, raw: { '2': { chakra: 25000, agility: 25000 }, '4': { chakra: 35000, agility: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'air', value: 30 }, { stat: 'hp', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'finalReduction', value: 30 }, { stat: 'weakenAtk', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }, { stat: 'dodge', value: 30 }, { stat: 'ccRes', value: 25 }] }, { on: 'skill', effects: [{ to: 'self', status: 'shielding', duration: 2, cleansable: true }, { to: { side: 'ally', pick: 'random', count: 1 }, status: 'shielding', duration: 2, chance: 35, cleansable: true }] }],
  } },
  { id: 'gear-flamvell', name: 'Flamvell', piece: 71000, raw: { '2': { agility: 20000, force: 20000 }, '4': { agility: 33000, force: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'air', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'finalReduction', value: 25 }, { stat: 'weakenAtk', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'ccRes', value: 25 }, { stat: 'dr', value: 25 }] }, { on: 'skill', effects: [{ to: 'enemies', penetration: 50, attackType: 'physical' }] }],
  } },
  { id: 'gear-vylon', name: 'Vylon', piece: 68500, raw: { '2': { agility: 11000 }, '4': { agility: 23000 }, '6': { agility: 25000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }, { stat: 'air', value: 40 }] }],
    4: [{ to: 'self', mods: [{ stat: 'dr', value: 45 }, { stat: 'atk', value: 30 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'random', count: 2 }, cleanse: 'buff' }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 30 }, { stat: 'air', value: 30 }] }, { on: 'skill', effects: [{ chance: 70, oneOf: [[{ to: { side: 'ally', pick: 'all', role: 'supporter' }, status: 'superarmor', duration: 2, cleansable: true }]] }] }],
  } },
  { id: 'gear-izanami', name: 'Izanami', piece: 77000, raw: { '2': { agility: 25000, force: 25000 }, '4': { agility: 35000, force: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'air', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'air', value: 15 }, { stat: 'weakenDef', value: 30 }, { stat: 'weakenAtk', value: 30 }, { stat: 'ccRes', value: 15 }] }],
    6: [{ to: 'self', mods: [{ stat: 'immuneWeakenDef', value: 35 }, { stat: 'atk', value: 22 }, { stat: 'dr', value: 35 }, { stat: 'ccRes', value: 17 }] }, { on: 'skill', effects: [{ to: 'enemies', penetration: 50, attackType: 'physical' }] }],
  } },
  { id: 'gear-iron-will', name: 'Iron Will', piece: 75500, raw: { '2': { agility: 25000, force: 25000 }, '4': { agility: 35000, force: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }, { stat: 'atk', value: 10 }, { stat: 'critDmg', value: 15 }] }],
    4: [{ to: 'self', mods: [{ stat: 'dr', value: 23 }, { stat: 'weakenAtk', value: 30 }, { stat: 'crit', value: 20 }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 18 }, { stat: 'air', value: 30 }, { stat: 'ccRes', value: 25 }] }, { on: 'skill', effects: [{ to: { side: 'ally', pick: 'random', count: 1 }, status: 'strong', duration: 2, value: 20, cleansable: true }] }],
  } },
  { id: 'gear-sand-burial', name: 'Sand Burial', piece: 74500, raw: { '2': { agility: 25000 }, '6': { agility: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 15 }, { stat: 'dr', value: 35 }, { stat: 'hp', value: 15 }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 23 }, { stat: 'punch', value: 20 }, { stat: 'hp', value: 15 }, { stat: 'weakenDef', value: 20 }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 7 }, { stat: 'weakenAtk', value: 32 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'all', nature: ['thunder', 'fire', 'earth'] }, strike: 50, attackType: 'physical' }, { to: { side: 'enemy', pick: 'all', nature: 'water' }, strike: 100, attackType: 'physical' }] }],
  } },
  { id: 'gear-branded', name: 'Branded', piece: 72500, raw: { '2': { agility: 25000, force: 25000 }, '4': { agility: 35000, force: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 15 }, { stat: 'hp', value: 35 }] }],
    4: [{ to: 'self', mods: [{ stat: 'finalDmg', value: 30 }, { stat: 'weakenAtk', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'ccRes', value: 25 }, { stat: 'immuneWeakenDef', value: 35 }] }, { on: 'skill', effects: [{ to: 'self', status: 'superarmor', duration: 2, cleansable: true }] }],
  } },
  { id: 'gear-radiance', name: 'Radiance', piece: 71500, raw: { '4': { agility: 24000 }, '6': { agility: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'finalDmg', value: 30 }, { stat: 'atk', value: 10 }, { stat: 'dr', value: 15 }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 10 }, { stat: 'dr', value: 15 }] }, { on: 'skill', effects: [{ to: { side: 'ally', pick: 'random', count: 1 }, status: 'sSuperDodge', duration: 2, chance: 50, cleansable: true }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 10 }, { stat: 'dr', value: 20 }, { stat: 'weakenAtk', value: 30 }] }, { on: 'skill', effects: [{ to: { side: 'ally', pick: 'random', count: 1 }, status: 'superarmor', duration: 2, cleansable: true }] }],
  } },
  { id: 'gear-meka', name: 'Mekansm', piece: 70500, raw: { '4': { agility: 25000 }, '6': { agility: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'air', value: 30 }, { stat: 'immuneWeakenDef', value: 40 }] }],
    4: [{ to: 'self', mods: [{ stat: 'def', value: 30 }, { stat: 'air', value: 30 }] }, { to: 'self', immune: ['weakened'] }],
    6: [{ to: 'self', mods: [{ stat: 'def', value: 30 }, { stat: 'hp', value: 50 }, { stat: 'weakenAtk', value: 30 }, { stat: 'ccRes', value: 20 }] }],
  } },
  { id: 'gear-arcane', name: 'Arcane', piece: 70000, raw: { '2': { agility: 10000 }, '4': { agility: 15000 }, '6': { agility: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'sAtk', value: 35 }, { stat: 'dr', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'crit', value: 20, exceed: true }, { stat: 'atk', value: 40 }, { stat: 'dr', value: 40 }, { stat: 'capSAtk', value: 35 }] }],
    6: [{ to: 'self', mods: [{ stat: 'finalDmg', value: 25 }, { stat: 'weakenAtk', value: 30 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'random', count: 1 }, status: 'charm', duration: 2, chance: 50 }] }],
  } },
  { id: 'gear-butterfly', name: 'Butterfly', piece: 69500, raw: { '4': { agility: 23000 }, '6': { agility: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'finalDmg', value: 20 }, { stat: 'atk', value: 13 }, { stat: 'dr', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 15 }, { stat: 'dr', value: 20 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'random', count: 2 }, status: 'healReduction', duration: 2, value: 50, cleansable: false }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 15 }, { stat: 'dr', value: 30 }, { stat: 'weakenAtk', value: 30 }] }, { on: 'skill', effects: [{ chance: 80, oneOf: [[{ to: { side: 'enemy', pick: 'random', count: 2 }, status: 'upwind', duration: 2 }]] }] }],
  } },
  { id: 'gear-infernity', name: 'Infernity', piece: 69000, raw: { '4': { agility: 25000 }, '6': { agility: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'hp', value: 20 }, { stat: 'punch', value: 30 }, { stat: 'air', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'ccRate', value: 40 }, { stat: 'hp', value: 30 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'random', count: 1 }, status: 'forbidFury', duration: 2, chance: 90 }] }],
    6: [{ to: 'self', mods: [{ stat: 'ccRate', value: 10 }, { stat: 'weakenAtk', value: 33 }, { stat: 'air', value: 40 }] }, { on: 'skill', effects: [{ chance: 30, oneOf: [[{ to: { side: 'ally', pick: 'all', role: 'supporter' }, status: 'shielding', duration: 2, cleansable: true }]] }] }],
  } },
  { id: 'gear-green', name: 'Sange', piece: 75000, raw: { '2': { chakra: 40000 }, '4': { agility: 40000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'air', value: 30 }, { stat: 'hp', value: 40 }] }],
    4: [{ to: 'self', mods: [{ stat: 'def', value: 25 }, { stat: 'finalReduction', value: 36 }] }, { on: 'attacked', effects: [{ chance: 30, oneOf: [[{ to: { side: 'enemy', pick: 'all', nature: 'water' }, status: 'chaoticStorm', duration: 2, value: 8 }]] }] }],
    6: [{ to: 'self', mods: [{ stat: 'def', value: 25 }, { stat: 'air', value: 15 }, { stat: 'weakenAtk', value: 33 }] }, { on: 'attacked', effects: [{ chance: 60, oneOf: [[{ to: { side: 'ally', pick: 'all', nature: 'earth' }, status: 'shatterStorm', duration: 2, value: 10, cleansable: true }]] }] }],
  } },
  { id: 'gear-red', name: 'Summoning', piece: 78000, raw: { '2': { agility: 25000, chakra: 25000 }, '4': { agility: 35000, chakra: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'hp', value: 25 }, { stat: 'air', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'ccRes', value: 15 }, { stat: 'air', value: 20 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'all', role: 'assaulter' }, type: 'debuff', duration: 2, mods: [{ stat: 'dr', value: -25 }], cleansable: false }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 30 }, { stat: 'ccRes', value: 20 }] }, { on: 'skill', effects: [{ to: 'allies', status: 'windEscape', duration: 2, value: 10, cleansable: false }] }],
  } },
  { id: 'gear-susano', name: 'Susano', piece: 76500, raw: { '4': { agility: 30000 }, '6': { agility: 40000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'hp', value: 35 }, { stat: 'punch', value: 30 }, { stat: 'def', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'ccRate', value: 40 }, { stat: 'air', value: 30 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'random', count: 1 }, status: 'untreatment', duration: 2 }] }],
    6: [{ to: 'self', mods: [{ stat: 'ccRate', value: 15 }, { stat: 'weakenAtk', value: 33 }, { stat: 'finalReduction', value: 35 }] }, { on: 'skill', effects: [{ to: { side: 'ally', pick: 'all', role: 'supporter' }, status: 'shatterStorm', duration: 2, value: 10, cleansable: true }, { to: { side: 'ally', pick: 'all', role: 'supporter' }, heal: 40 }] }],
  } },
  { id: 'gear-tarrasque', name: 'Tarrasque', piece: 73500, raw: { '4': { agility: 25000 }, '6': { agility: 30000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'dr', value: 40 }] }, { on: 'skill', effects: [{ to: 'enemies', type: 'debuff', duration: 2, mods: [{ stat: 'air', value: -30 }] }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 30 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'random', count: 1 }, status: 'upwind', duration: 2 }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 30 }, { stat: 'weakenDef', value: 35 }] }, { on: 'skill', effects: [{ chance: 60, oneOf: [[{ to: { side: 'ally', pick: 'all', role: 'assaulter' }, status: 'acceleration', duration: 2, value: 15, cleansable: false }]] }] }],
  } },
  { id: 'gear-akatsuki', name: 'Truth-Seeking', piece: 77500, raw: { '2': { agility: 15000 }, '4': { agility: 20000 }, '6': { agility: 25000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 15 }, { stat: 'finalDmg', value: 15 }, { stat: 'dr', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'punch', value: 20 }, { stat: 'weakenDef', value: 25 }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 15 }, { stat: 'weakenAtk', value: 30 }, { stat: 'dr', value: 30 }] }, { on: 'skill', effects: [{ to: 'enemies', penetration: 50, attackType: 'physical' }] }],
  } },
  { id: 'gear-baryon', name: 'Baryon', piece: 74000, raw: { '2': { agility: 25000, force: 25000 }, '4': { agility: 35000, force: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'dr', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'finalDmg', value: 20 }, { stat: 'weakenAtk', value: 30 }] }, { on: 'skill', effects: [{ to: { side: 'ally', pick: 'random', count: 1 }, status: 'superarmor', duration: 2, chance: 50, cleansable: true }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'ccRes', value: 25 }, { stat: 'dr', value: 10 }, { stat: 'finalDmg', value: 10 }] }, { on: 'skill', effects: [{ chance: 75, oneOf: [[{ to: { side: 'enemy', pick: 'random', count: 2 }, status: 'chaoticStorm', duration: 2 }]] }] }],
  } },
  { id: 'gear-black-feather', name: 'Black Feather', piece: 72000, raw: { '4': { agility: 25000 }, '6': { agility: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }, { stat: 'punch', value: 30 }, { stat: 'air', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'ccRate', value: 40 }, { stat: 'hp', value: 30 }] }, { on: 'skill', effects: [{ to: 'allies', heal: 40, attackType: 'physical' }] }],
    6: [{ to: 'self', mods: [{ stat: 'ccRate', value: 15 }, { stat: 'weakenAtk', value: 33 }, { stat: 'finalReduction', value: 40 }] }, { on: 'skill', effects: [{ chance: 35, oneOf: [[{ to: { side: 'ally', pick: 'random', count: 2 }, status: 'shielding', duration: 2, cleansable: true }]] }] }],
  } },
  { id: 'gear-yin-yang', name: 'Yin-Yang', piece: 78500, raw: { '2': { agility: 25000 }, '6': { agility: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'dr', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'matk', value: 15 }, { stat: 'finalDmg', value: 10 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'all', role: 'assaulter' }, type: 'debuff', duration: 2, mods: [{ stat: 'dr', value: -30 }] }, { to: { side: 'ally', pick: 'all', excludeSelf: true }, status: 'windEscape', duration: 2, value: 10, cleansable: true }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'dr', value: 20 }, { stat: 'weakenAtk', value: 30 }] }, { on: 'skill', effects: [{ to: 'self', status: 'shielding', duration: 2, cleansable: true }, { to: { side: 'enemy', pick: 'random', count: 3 }, status: 'armorBreak', duration: 2, value: 30 }] }],
  } },
  { id: 'gear-moonlit', name: 'Moonlit', piece: 68000, raw: { '2': { agility: 10000, force: 10000 }, '4': { agility: 23000, force: 25000 }, '6': { agility: 25000, force: 40000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'dr', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }, { stat: 'weakenAtk', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'dr', value: 40 }, { stat: 'atk', value: 20 }] }, { on: 'skill', effects: [{ to: 'enemies', penetration: 50, attackType: 'physical' }] }],
  } },
  { id: 'gear-yaksa', name: 'Yaksa', piece: 67500, raw: { '2': { agility: 10000 }, '4': { agility: 23000 }, '6': { agility: 25000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }, { stat: 'finalDmg', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 30 }, { stat: 'air', value: 40 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'random', count: 1 }, status: 'corrosion', duration: 2 }] }],
    6: [{ to: 'self', mods: [{ stat: 'dr', value: 40 }, { stat: 'weakenAtk', value: 30 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'random', count: 2 }, type: 'debuff', duration: 2, mods: [{ stat: 'recoveryCut', value: 40 }], cleansable: false }] }],
  } },
  { id: 'gear-sunfire', name: 'Sunfire', piece: 67000, raw: { '2': { agility: 10000 }, '4': { agility: 22000 }, '6': { agility: 25000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'dr', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'dr', value: 30 }, { stat: 'weakenAtk', value: 30 }] }, { on: 'skill', effects: [{ chance: 40, oneOf: [[{ to: { side: 'enemy', pick: 'all', nature: ['thunder', 'earth'] }, strike: 200, attackType: 'physical' }]] }] }],
    6: [{ to: 'self', mods: [{ stat: 'dr', value: 30 }, { stat: 'atk', value: 20 }] }, { on: 'skill', effects: [{ chance: 60, oneOf: [[{ to: { side: 'enemy', pick: 'all', nature: ['water', 'fire'] }, penetration: 80, attackType: 'physical' }]] }] }],
  } },
  { id: 'gear-guren', name: 'Guren', piece: 64000, raw: { '2': { agility: 10000 }, '4': { agility: 22000 }, '6': { agility: 25000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'ccRes', value: 20 }, { stat: 'dr', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'dr', value: 20 }, { stat: 'air', value: 20 }] }, { to: 'self', immune: ['weakened'] }],
    6: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }, { stat: 'weakenAtk', value: 30 }] }, { on: 'attacked', effects: [{ to: { side: 'ally', pick: 'all', nature: 'water' }, status: 'shatterStorm', duration: 2, cleansable: true }] }],
  } },
  { id: 'gear-guard', name: 'Guard', piece: 64000, raw: { '2': { agility: 10000 }, '4': { agility: 20000 }, '6': { agility: 25000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'def', value: 30 }, { stat: 'air', value: 40 }] }],
    4: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }, { stat: 'ccRes', value: 20 }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 30 }] }, { on: 'attacked', effects: [{ to: { side: 'ally', pick: 'random', count: 2 }, status: 'windEscape', duration: 2, value: 8, cleansable: true }] }],
  } },
  { id: 'gear-pain', name: 'Pain', piece: 64000, raw: { '4': { agility: 25000 }, '6': { agility: 32000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'immuneWeakenDef', value: 15 }, { stat: 'def', value: 40 }, { stat: 'hp', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'immuneWeakenDef', value: 15 }, { stat: 'def', value: 50 }, { stat: 'hp', value: 30 }, { stat: 'dr', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'immuneWeakenDef', value: 20 }, { stat: 'def', value: 60 }, { stat: 'weakenAtk', value: 30 }, { stat: 'air', value: 40 }] }],
  } },
  { id: 'gear-amenohoko', name: 'Amenohoko', piece: 63000, raw: { '4': { agility: 30000 }, '6': { agility: 30000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 25 }, { stat: 'air', value: 30 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'random', count: 1 }, status: 'windBound', duration: 2, chance: 80 }] }],
    4: [{ to: 'self', mods: [{ stat: 'dr', value: 40 }] }, { on: 'skill', effects: [{ to: { side: 'ally', pick: 'all', role: 'assaulter' }, type: 'buff', duration: 2, mods: [{ stat: 'speed', value: 30, kind: 'icon' }] }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 30 }] }, { on: 'skill', effects: [{ to: { side: 'ally', pick: 'random', count: 1 }, status: 'bond', duration: 2, cleansable: true }] }],
  } },
  { id: 'gear-reanimated', name: 'Reanimated', piece: 62000, raw: { '4': { agility: 25000 }, '6': { agility: 32000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'hp', value: 25 }, { stat: 'def', value: 25 }] }],
    4: [{ to: 'self', mods: [{ stat: 'air', value: 40 }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 30 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'all', role: 'assaulter' }, cleanse: 'buff' }] }],
  } },
  { id: 'gear-sunagakure', name: 'Sunagakure', piece: 61000, raw: { '2': { agility: 15000, force: 20000 }, '4': { agility: 15000, force: 20000 }, '6': { agility: 23000, force: 25000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }, { stat: 'air', value: 35 }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }] }, { on: 'attacked', chance: 40, effects: [{ to: { side: 'ally', pick: 'all', nature: 'fire' }, cleanse: 'debuff' }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 30 }] }, { on: 'attacked', chance: 60, effects: [{ to: 'self', status: 'bond', duration: 1, cleansable: true }] }],
  } },
  { id: 'gear-sakura', name: 'Sakura', piece: 60000, raw: { '2': { agility: 22000 }, '6': { agility: 30000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'dr', value: 40 }] }, { on: 'skill', effects: [{ to: { side: 'ally', pick: 'random', count: 2 }, status: 'furyShield', duration: 2, cleansable: true }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'random', count: 2 }, dot: { name: 'Incinerate', pct: 120, duration: 2 } }, { to: { side: 'ally', pick: 'random', count: 2 }, type: 'buff', duration: 2, mods: [{ stat: 'crit', value: 40 }] }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 25 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'random', count: 2 }, status: 'painfulWill', duration: 2 }, { to: 'self', status: 'shielding', duration: 2, chance: 50, cleansable: false }] }],
  } },
  { id: 'gear-amegakure', name: 'Amegakure', piece: 59000, raw: { '6': { agility: 50000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 25 }, { stat: 'dr', value: 20 }, { stat: 'punch', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'dr', value: 20 }, { stat: 'ccRate', value: 40 }] }, { on: 'skill', effects: [{ chance: 80, oneOf: [[{ to: { side: 'enemy', pick: 'random', count: 2 }, status: 'freeze', duration: 2 }]] }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 30 }] }, { on: 'skill', effects: [{ to: { side: 'ally', pick: 'random', count: 2 }, cleanse: 'debuff' }] }],
  } },
  { id: 'gear-longen', name: 'Longen', piece: 58000, raw: { '2': { agility: 10000, force: 10000 }, '4': { agility: 20000, force: 20000 }, '6': { agility: 20000, force: 30000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }, { stat: 'air', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'dr', value: 40 }] }, { on: 'attacked', effects: [{ to: 'self', type: 'buff', duration: 1, mods: [{ stat: 'def', value: 100, kind: 'icon' }] }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 30 }] }, { on: 'attacked', effects: [{ to: 'self', type: 'buff', duration: 2, mods: [{ stat: 'speed', value: 20, kind: 'icon' }] }] }],
  } },
  { id: 'gear-kumogakure', name: 'Kumogakure', piece: 57000, raw: { '2': { agility: 24000 }, '4': { agility: 34000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'dr', value: 40 }, { stat: 'weakenDef', value: 10 }] }],
    4: [{ to: 'self', mods: [{ stat: 'weakenDef', value: 20 }, { stat: 'sAtk', value: 50 }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'weakenDef', value: 30 }, { stat: 'weakenAtk', value: 25 }] }],
  } },
  { id: 'gear-kirigakure', name: 'Kirigakure', piece: { atk: 57000, def: 56000 }, raw: { '4': { agility: 25000, force: 25000 }, '6': { agility: 25000, force: 25000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'air', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'air', value: 30 }, { stat: 'ccRate', value: 20 }] }],
    6: [{ to: 'self', mods: [{ stat: 'dr', value: 30 }] }, { on: 'attacked', chance: 80, effects: [{ to: 'attacker', status: 'disable', duration: 2 }] }],
  } },
  { id: 'gear-cursed', name: 'Cursed', piece: { atk: 55000, def: 54000 }, raw: { '2': { agility: 22000 }, '4': { agility: 28000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'dr', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'dr', value: 30 }, { stat: 'weakenAtk', value: 35 }] }],
    6: [{ to: 'self', mods: [{ stat: 'air', value: 30 }, { stat: 'hp', value: 20 }] }, { on: 'skill', effects: [{ to: 'self', heal: 40 }] }],
  } },
  { id: 'gear-sarutobi', name: 'Sarutobi', piece: { atk: 55000, def: 54000 }, raw: { '2': { force: 20000, chakra: 20000, agility: 20000 }, '4': { force: 22000, chakra: 22000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'dr', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 25 }, { stat: 'hp', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'dr', value: 30 }, { stat: 'air', value: 30 }] }, { to: 'self', scale: 10, mods: [{ stat: 'ignoreEnemyAtk', value: 6 }] }],
  } },
  { id: 'gear-uzumaki', name: 'Uzumaki', piece: { atk: 53000, def: 52000 }, raw: { '4': { agility: 24000 }, '6': { agility: 26000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'aid', value: 20 }, { stat: 'dr', value: 30 }, { stat: 'air', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'hp', value: 20 }, { stat: 'ccRes', value: 15 }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 30 }] }, { on: 'attacked', chance: 40, effects: [{ to: 'self', status: 'ccFree', duration: 2, cleansable: true }] }],
  } },
  { id: 'gear-hyuga', name: 'Hyuga', piece: { atk: 53000, def: 52000 }, raw: {  }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'dr', value: 30 }, { stat: 'weakenDef', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 25 }, { stat: 'hp', value: 20 }] }],
    6: [{ to: 'self', mods: [{ stat: 'dr', value: 40 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'random', count: 3 }, penetration: 40 }] }],
  } },
  { id: 'gear-uchiha', name: 'Uchiha', piece: { atk: 51000, def: 50000 }, raw: { '4': { agility: 20000 }, '6': { agility: 28000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'air', value: 30 }, { stat: 'hp', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'dr', value: 40 }, { stat: 'finalReduction', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 20 }] }, { on: 'attacked', chance: 35, effects: [{ to: 'self', status: 'sSuperDodge', duration: 1, cleansable: true }] }],
  } },
  { id: 'gear-saint', name: 'Saint', piece: { atk: 49000, def: 48000 }, raw: { '4': { agility: 20000 }, '6': { agility: 30000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'punch', value: 25 }, { stat: 'atk', value: 20 }, { stat: 'hp', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'dr', value: 30 }] }, { on: 'skill', effects: [{ to: 'self', heal: 120 }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenDef', value: 40 }] }, { on: 'skill', effects: [{ to: { side: 'ally', pick: 'all', role: 'supporter' }, cleanse: 'debuff' }, { to: { side: 'ally', pick: 'all', role: 'supporter' }, status: 'ccFree', duration: 1, cleansable: true }] }],
  } },
  { id: 'gear-senju', name: 'Senju', piece: { atk: 47000, def: 46000 }, raw: { '4': { force: 20000 }, '6': { force: 40000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'air', value: 30 }, { stat: 'ccRes', value: 15 }] }],
    4: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }, { stat: 'def', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 35 }, { stat: 'sBlock', value: 20 }] }],
  } },
  { id: 'gear-ashura', name: 'Ashura', piece: { atk: 45000, def: 44000 }, raw: { '2': { agility: 10000 }, '4': { agility: 18000 }, '6': { agility: 24000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'def', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'air', value: 30 }, { stat: 'ccRes', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'air', value: 40 }] }, { on: 'attacked', effects: [{ to: 'self', heal: 40 }] }],
  } },
  { id: 'gear-indora', name: 'Indra', piece: { atk: 44000, def: 42000 }, raw: { '4': { agility: 18000 }, '6': { agility: 30000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'air', value: 30 }, { stat: 'hp', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'dr', value: 40 }, { stat: 'atk', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'ccRate', value: 40 }] }, { on: 'acted', effects: [{ to: { side: 'enemy', pick: 'random', count: 1 }, dot: { name: 'Poison', pct: 80, duration: 2 } }] }],
  } },
  { id: 'gear-bloodfang', name: 'Bloodfang', piece: { atk: 42000, def: 40000 }, raw: { '4': { agility: 18000 }, '6': { agility: 28000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'dr', value: 30 }, { stat: 'aid', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }, { stat: 'weakenAtk', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenDef', value: 30 }] }, { on: 'acted', effects: [{ to: { side: 'ally', pick: 'random', count: 2 }, cleanse: 'debuff' }] }],
  } },
  { id: 'gear-otsutsuki', name: 'Otsutsuki', piece: { atk: 40000, def: 38000 }, raw: { '4': { agility: 18000 }, '6': { agility: 26000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'punch', value: 20 }, { stat: 'atk', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }, { stat: 'def', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'dr', value: 40 }, { stat: 'ccRes', value: 40 }] }],
  } },
  { id: 'gear-heroism', name: 'Heroism', piece: { atk: 38000, pdef: 36000, mdef: 38000 }, raw: { '2': { agility: 12000 }, '4': { agility: 16000 }, '6': { agility: 22000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'dr', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'ccRate', value: 40 }, { stat: 'finalDmg', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'air', value: 40 }] }, { on: 'attacked', chance: 50, effects: [{ to: 'self', cleanse: 'debuff' }] }],
  } },
  { id: 'gear-devout', name: 'Devout', piece: { atk: 36000, pdef: 34000, mdef: 36000 }, raw: { '4': { agility: 18000 }, '6': { agility: 26000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'air', value: 30 }, { stat: 'hp', value: 10 }] }],
    4: [{ to: 'self', mods: [{ stat: 'def', value: 20 }] }, { on: 'acted', effects: [{ to: { side: 'ally', pick: 'all', role: 'supporter' }, type: 'buff', duration: 1, mods: [{ stat: 'atk', value: 20, kind: 'icon' }] }] }],
    6: [{ to: 'self', mods: [{ stat: 'finalReduction', value: 30 }] }, { on: 'attacked', chance: 50, effects: [{ to: 'attacker', status: 'stun', duration: 1 }] }],
  } },
  { id: 'gear-hallowed', name: 'Hallowed', piece: { atk: 34000, pdef: 32000, mdef: 34000 }, raw: { '2': { force: 10000, agility: 10000, chakra: 10000 }, '4': { agility: 15000 }, '6': { agility: 22000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'aid', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'air', value: 30 }] }, { on: 'attacked', effects: [{ to: 'self', type: 'buff', duration: 1, mods: [{ stat: 'speed', value: 15, kind: 'icon' }] }] }],
    6: [{ to: 'self', mods: [{ stat: 'dr', value: 40 }, { stat: 'weakenAtk', value: 30 }] }],
  } },
  { id: 'gear-skyshatter', name: 'Skyshatter', piece: { atk: 32000, pdef: 30000, mdef: 32000 }, raw: { '4': { agility: 18000 }, '6': { agility: 25000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'punch', value: 20 }, { stat: 'dr', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'finalReduction', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'air', value: 40 }] }, { on: 'attacked', chance: 40, effects: [{ to: 'self', status: 'superDodge', duration: 1, cleansable: true }] }],
  } },
  { id: 'gear-darkmantle', name: 'Darkmantle', piece: { atk: 30000, pdef: 28000, mdef: 30000 }, raw: { '2': { agility: 12000 }, '4': { agility: 16000 }, '6': { agility: 22000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'air', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }] }, { on: 'attacked', chance: 40, effects: [{ to: 'self', cleanse: 'debuff' }] }],
    6: [{ to: 'self', scale: 10, mods: [{ stat: 'dr', value: 6 }, { stat: 'air', value: 6 }] }, { on: 'acted', effects: [{ to: { side: 'ally', pick: 'random', count: 2 }, cleanse: 'debuff' }] }],
  } },
  { id: 'gear-deatbone', name: 'Deatbone', piece: { atk: 28000, pdef: 26000, mdef: 30000 }, raw: { '4': { agility: 15000 }, '6': { agility: 20000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'air', value: 30 }, { stat: 'dr', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'air', value: 40 }, { stat: 'def', value: 20 }] }],
    6: [{ to: 'self', mods: [{ stat: 'dr', value: 40 }] }, { on: 'acted', effects: [{ to: { side: 'enemy', pick: 'random', count: 1 }, dot: { name: 'Poison', pct: 100, duration: 2 } }] }],
  } },
  { id: 'gear-corruptor', name: 'Corruptor', piece: { atk: 26000, pdef: 24000, mdef: 28000 }, raw: { '2': { agility: 10000 }, '4': { agility: 12000 }, '6': { agility: 15000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'dr', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'ccRate', value: 30 }] }, { on: 'acted', effects: [{ to: { side: 'enemy', pick: 'random', count: 1 }, status: 'painfulWill', duration: 2 }] }],
    6: [{ to: 'self', mods: [{ stat: 'air', value: 50 }, { stat: 'critDmg', value: 50 }] }, { on: 'attacked', chance: 50, effects: [{ to: 'attacker', status: 'stun', duration: 1 }] }],
  } },
  { id: 'gear-noel', name: 'Noël', piece: null, raw: {  }, tiers: {
    2: [],
    4: [{ to: 'self', mods: [{ stat: 'weakenDef', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 40 }] }],
  } },
  { id: 'gear-oblivion', name: 'Oblivion', piece: { atk: 24000, pdef: 22000, mdef: 26000 }, raw: { '2': { force: 8000, agility: 8000, chakra: 8000 }, '4': { agility: 10000 }, '6': { agility: 15000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'dr', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'ccRes', value: 30 }, { stat: 'finalDmg', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'air', value: 50 }] }, { on: 'acted', effects: [{ to: { side: 'ally', pick: 'all', role: 'supporter' }, type: 'buff', duration: 1, mods: [{ stat: 'speed', value: 15, kind: 'icon' }] }] }],
  } },
  { id: 'gear-stormrage', name: 'Stormrage', piece: { atk: 22000, pdef: 20000, mdef: 24000 }, raw: { '2': { agility: 6000 }, '4': { agility: 10000 }, '6': { agility: 15000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'air', value: 40 }] }],
    4: [{ to: 'self', mods: [{ stat: 'weakenDef', value: 20 }, { stat: 'finalReduction', value: 30 }] }],
    6: [{ to: 'self', mods: [{ stat: 'dr', value: 50 }] }, { on: 'skill', effects: [{ to: 'self', status: 'superDodge', duration: 1, cleansable: true }] }],
  } },
  { id: 'gear-frost-fire', name: 'Frost Fire', piece: { atk: 20000, pdef: 18000, mdef: 22000 }, raw: { '2': { agility: 8000 }, '4': { agility: 10000 }, '6': { agility: 15000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'dr', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'weakenDef', value: 30 }, { stat: 'ccRes', value: 20 }] }],
    6: [{ to: 'self', mods: [{ stat: 'air', value: 30 }, { stat: 'finalDmg', value: 30 }] }],
  } },
  { id: 'gear-fate', name: 'Fate', piece: 79500, raw: { '2': { agility: 25000, force: 25000 }, '4': { agility: 35000, force: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'air', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'air', value: 15 }, { stat: 'weakenDef', value: 30 }, { stat: 'weakenAtk', value: 30 }, { stat: 'ccRes', value: 15 }] }],
    6: [{ to: 'self', mods: [{ stat: 'immuneWeakenDef', value: 35 }, { stat: 'atk', value: 20 }, { stat: 'dr', value: 35 }, { stat: 'ccRes', value: 17 }] }],
  } },
  { id: 'gear-legendary', name: 'Legendary', piece: 79000, raw: { '2': { agility: 25000, force: 25000 }, '4': { agility: 35000, force: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'air', value: 25 }] }],
    4: [{ to: 'self', mods: [{ stat: 'hp', value: 25 }, { stat: 'finalDmg', value: 15 }, { stat: 'weakenAtk', value: 33 }, { stat: 'ccRes', value: 15 }] }, { on: 'attacked', chance: 50, effects: [{ to: { side: 'ally', pick: 'random', count: 2 }, status: 'superDefense', duration: 2, value: 20, cleansable: true }] }],
    6: [{ to: 'self', mods: [{ stat: 'dr', value: 35 }, { stat: 'finalReduction', value: 20 }, { stat: 'air', value: 15 }, { stat: 'ccRes', value: 20 }, { stat: 'atk', value: 13 }] }, { on: 'skill', effects: [{ to: 'self', status: 'superarmor', duration: 2 }] }],
  } },
  { id: 'gear-warlord', name: 'Warlord [R4]', piece: 66000, raw: { '2': { force: 15000, agility: 15000, chakra: 15000 }, '4': { agility: 20000 }, '6': { agility: 20000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'aid', value: 25 }, { stat: 'punch', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'weakenDef', value: 45 }, { stat: 'weakenAtk', value: 50 }, { stat: 'hp', value: 30 }, { stat: 'ccRate', value: 3 }, { stat: 'ccRes', value: 3 }] }],
    6: [{ to: 'self', mods: [{ stat: 'dr', value: 70 }, { stat: 'air', value: 50 }, { stat: 'atk', value: 30 }, { stat: 'ccRate', value: 5 }, { stat: 'ccRes', value: 5 }] }],
  } },
  { id: 'gear-warlord-r5', name: 'Warlord [R5]', piece: 71000, raw: { '2': { force: 18000, agility: 18000, chakra: 18000 }, '4': { agility: 23000 }, '6': { agility: 20000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'aid', value: 25 }, { stat: 'punch', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'weakenDef', value: 45 }, { stat: 'weakenAtk', value: 50 }, { stat: 'hp', value: 30 }, { stat: 'ccRate', value: 5 }, { stat: 'ccRes', value: 5 }] }],
    6: [{ to: 'self', mods: [{ stat: 'dr', value: 75 }, { stat: 'air', value: 50 }, { stat: 'atk', value: 35 }, { stat: 'ccRate', value: 8 }, { stat: 'ccRes', value: 8 }] }],
  } },
  { id: 'gear-iron-will-up', name: 'Iron Will +', piece: 83500, raw: { '2': { agility: 25000, force: 25000 }, '4': { agility: 35000, force: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'hp', value: 35 }, { stat: 'atk', value: 10 }, { stat: 'critDmg', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'dr', value: 27 }, { stat: 'weakenAtk', value: 33 }, { stat: 'crit', value: 20 }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 23 }, { stat: 'air', value: 40 }, { stat: 'ccRes', value: 25 }] }, { on: 'skill', effects: [{ to: { side: 'ally', pick: 'random', count: 1 }, status: 'strong', duration: 2, value: 20, cleansable: true }] }],
  } },
  { id: 'gear-crystalys-up', name: 'Crystalys +', piece: 84000, raw: { '2': { agility: 25000 }, '6': { agility: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'dr', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'finalDmg', value: 20 }] }, { on: 'skill', effects: [{ to: { side: 'ally', pick: 'all', role: 'supporter' }, status: 'strong', duration: 2, value: 10, cleansable: true }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 5 }, { stat: 'dr', value: 15 }, { stat: 'weakenAtk', value: 30 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'all', role: 'assaulter' }, status: 'chaoticStorm', duration: 2, value: 10 }] }],
  } },
  { id: 'gear-susano-up', name: 'Susano +', piece: 84500, raw: { '4': { agility: 30000 }, '6': { agility: 40000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'hp', value: 35 }, { stat: 'punch', value: 30 }, { stat: 'def', value: 35 }] }],
    4: [{ to: 'self', mods: [{ stat: 'ccRate', value: 40 }, { stat: 'air', value: 33 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'random', count: 1 }, status: 'untreatment', duration: 2 }] }],
    6: [{ to: 'self', mods: [{ stat: 'ccRate', value: 18 }, { stat: 'weakenAtk', value: 37 }, { stat: 'finalReduction', value: 35 }] }, { on: 'skill', effects: [{ to: { side: 'ally', pick: 'all', role: 'supporter' }, status: 'shatterStorm', duration: 2, value: 10, cleansable: true }, { to: { side: 'ally', pick: 'all', role: 'supporter' }, heal: 40 }] }],
  } },
  { id: 'gear-izanami-up', name: 'Izanami +', piece: 82000, raw: { '2': { agility: 25000, force: 25000 }, '4': { agility: 35000, force: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'air', value: 25 }] }],
    4: [{ to: 'self', mods: [{ stat: 'air', value: 15 }, { stat: 'weakenDef', value: 30 }, { stat: 'weakenAtk', value: 31 }, { stat: 'ccRes', value: 15 }] }],
    6: [{ to: 'self', mods: [{ stat: 'immuneWeakenDef', value: 35 }, { stat: 'atk', value: 21 }, { stat: 'dr', value: 35 }, { stat: 'ccRes', value: 20 }] }, { on: 'skill', effects: [{ to: 'enemies', penetration: 50, attackType: 'physical' }] }],
  } },
  { id: 'gear-akatsuki-up', name: 'Truth-Seeking +', piece: 85500, raw: { '2': { agility: 15000 }, '4': { agility: 20000 }, '6': { agility: 25000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 15 }, { stat: 'finalDmg', value: 25 }, { stat: 'dr', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'punch', value: 30 }, { stat: 'weakenDef', value: 25 }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 15 }, { stat: 'weakenAtk', value: 35 }, { stat: 'dr', value: 30 }] }, { on: 'skill', effects: [{ to: 'enemies', penetration: 50, attackType: 'physical' }] }],
  } },
  { id: 'gear-red-up', name: 'Summoning +', piece: 86000, raw: { '2': { agility: 25000, chakra: 25000 }, '4': { agility: 35000, chakra: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'hp', value: 35 }, { stat: 'air', value: 20 }] }],
    4: [{ to: 'self', mods: [{ stat: 'ccRes', value: 20 }, { stat: 'air', value: 20 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'all', role: 'assaulter' }, type: 'debuff', duration: 2, mods: [{ stat: 'dr', value: -25 }], cleansable: false }] }],
    6: [{ to: 'self', mods: [{ stat: 'weakenAtk', value: 30 }, { stat: 'ccRes', value: 25 }] }, { on: 'skill', effects: [{ to: 'allies', status: 'windEscape', duration: 2, value: 10, cleansable: false }] }],
  } },
  { id: 'gear-yin-yang-up', name: 'Yin-Yang +', piece: 86500, raw: { '2': { agility: 25000 }, '6': { agility: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'dr', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'matk', value: 15 }, { stat: 'finalDmg', value: 20 }] }, { on: 'skill', effects: [{ to: { side: 'enemy', pick: 'all', role: 'assaulter' }, type: 'debuff', duration: 2, mods: [{ stat: 'dr', value: -30 }] }, { to: { side: 'ally', pick: 'all', excludeSelf: true }, status: 'windEscape', duration: 2, value: 10, cleansable: true }] }],
    6: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'dr', value: 20 }, { stat: 'weakenAtk', value: 30 }] }, { on: 'skill', effects: [{ to: 'self', status: 'shielding', duration: 2, cleansable: true }, { to: { side: 'enemy', pick: 'random', count: 3 }, status: 'armorBreak', duration: 2, value: 30 }] }],
  } },
  { id: 'gear-legendary-up', name: 'Legendary +', piece: 87000, raw: { '2': { agility: 25000, force: 25000 }, '4': { agility: 35000, force: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 22 }, { stat: 'air', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'hp', value: 30 }, { stat: 'finalDmg', value: 20 }, { stat: 'weakenAtk', value: 33 }, { stat: 'ccRes', value: 15 }] }, { on: 'attacked', chance: 50, effects: [{ to: { side: 'ally', pick: 'random', count: 2 }, status: 'superDefense', duration: 2, value: 20, cleansable: true }] }],
    6: [{ to: 'self', mods: [{ stat: 'dr', value: 35 }, { stat: 'finalReduction', value: 25 }, { stat: 'air', value: 15 }, { stat: 'ccRes', value: 20 }, { stat: 'atk', value: 15 }] }, { on: 'skill', effects: [{ to: 'self', status: 'superarmor', duration: 2 }] }],
  } },
  { id: 'gear-fate-up', name: 'Fate +', piece: 87500, raw: { '2': { agility: 25000, force: 25000 }, '4': { agility: 35000, force: 35000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'atk', value: 20 }, { stat: 'air', value: 30 }] }],
    4: [{ to: 'self', mods: [{ stat: 'air', value: 15 }, { stat: 'weakenDef', value: 30 }, { stat: 'weakenAtk', value: 33 }, { stat: 'ccRes', value: 15 }] }],
    6: [{ to: 'self', mods: [{ stat: 'immuneWeakenDef', value: 35 }, { stat: 'atk', value: 22 }, { stat: 'dr', value: 35 }, { stat: 'ccRes', value: 20 }] }],
  } },
  { id: 'gear-green-up', name: 'Sange +', piece: 83000, raw: { '2': { chakra: 40000 }, '4': { agility: 40000 } }, tiers: {
    2: [{ to: 'self', mods: [{ stat: 'air', value: 30 }, { stat: 'hp', value: 50 }] }],
    4: [{ to: 'self', mods: [{ stat: 'def', value: 25 }, { stat: 'finalReduction', value: 40 }] }, { on: 'attacked', effects: [{ chance: 30, oneOf: [[{ to: { side: 'enemy', pick: 'all', nature: 'water' }, status: 'chaoticStorm', duration: 2, value: 8 }]] }] }],
    6: [{ to: 'self', mods: [{ stat: 'def', value: 25 }, { stat: 'air', value: 20 }, { stat: 'weakenAtk', value: 35 }] }, { on: 'attacked', effects: [{ chance: 60, oneOf: [[{ to: { side: 'ally', pick: 'all', nature: 'earth' }, status: 'shatterStorm', duration: 2, value: 10, cleansable: true }]] }] }],
  } },
];
