# Format des fiches

Une fiche se saisit dans `src/data/vanguards.js`, `assaulters.js` ou `supporters.js`. La page « Ninjas » peut aussi la créer à partir du texte anglais.

```js
{ id: 'mon-ninja', name: 'Mon ninja', alt: 'Official Name', role: 'supporter', gender: 'female', attackType: 'magic',
  card: [24000, 44000, 43500, 390000],            // Force, Chakra, Agilité, PV de la carte
  base: { speed: 92, dr: 70, air: 70 },           // « born with… » : déjà dans les stats de l'écran
  talents: [ …effets ],
  awakenings: [{ name, talents, replacePrevious, special, specialHits, specialEffects }, { name, skill: true, … }],
  special: { name, hits: [{ target, pct, attackType }], fury: { self: 68, allies: 30 }, effects: [ …effets ] },
  normal: { … } }
```

**Cible** (`to` pour un effet, `target` pour un coup) : `'self'`, `'allies'`, `'enemies'`, `'front-row'`, ou un objet `{ side: 'ally' | 'enemy', pick: 'all' | 'random' | 'lowest-hp' | 'highest-atk'…, count, role, nature, gender, tag, excludeSelf }`.

| Effet | Exemple |
|---|---|
| Bonus permanent | `{ to: 'allies', mods: [{ stat: 'atk', value: 30 }] }` |
| Par PV perdus, sous un seuil | `scale: 10` (par 10 % perdus), `hpBelow: 30` |
| Bonus à durée | `{ to, type: 'buff', duration: 2, mods: […] }` (`Infinity` : aucune durée écrite) |
| État | `{ to, status: 'freeze', chance: 90, duration: 1, value }` (liste : `src/engine/statuses.js`) |
| Soin, pénétration, dégâts sur la durée | `heal: 50`, `penetration: 80`, `dot: { name: 'Burn', pct: 60, duration: 2 }` |
| Autres | `fury`, `cleanse: 'buff' / 'debuff' / 'all'`, `reflect`, `immune: ['stun']`, `strike`, `hpLossPct` |
| Déclenché | `{ on: 'attacked' / 'skill' / 'acted' / 'death', chance, once, effects: […] }` |
| Au choix | `{ chance, oneOf: [[…], […]] }` ; « ensemble » : un seul jet par cible |

- `late: true` : ligne « soi-même » écrite après la ligne « alliés ». L'écran ne la compte pas, le combat oui.
- `exceed: true` sur un bonus : il relève le plafond de 90 %.
- Équipement : `tiers: { 2, 4, 6 }`. Accessoires : `pairs: { force, chakra, agility, power }` et `full` (8 pièces). `piece` et `raw` : valeurs brutes, utilisées pour les stats types.
- Une ligne qui n'est pas écrite dans la fiche du jeu n'existe pas : ne rien ajouter par défaut.

Après un ajout : `node --test tests/donnees.test.mjs`.
