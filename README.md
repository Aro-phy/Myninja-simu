# Arène Myninja

Simulateur de combat pour le jeu Myninja : deux formations face à face, qui gagne, pourquoi, et quoi changer.

- **Arène** : compose les deux formations, le taux de victoire se recalcule à chaque changement (1 000 combats). « Voir un combat » le rejoue action par action : tout ce que chaque ninja reçoit d'un coup, avec les dégâts, les bonus et les malus sur des pages séparées. Une vidéo de l'écran remplit les stats des cinq ninjas en une fois.
- **Améliorer** : natures, équipement, remplaçants, stats à monter, éveils, ou une formation neuve qui bat l'adversaire. Chaque proposition est mesurée en combat et s'applique d'un bouton.
- **Formations** : bibliothèque, import et export en texte, tableau « qui bat qui ».
- **Ninjas** : fiches en français, recherche par capacité, ninjas possédés, ajout d'un ninja en collant sa fiche anglaise.
- **Règles** : ce qui est sûr, et les hypothèses qu'on peut basculer.

## Lancer

```sh
python3 -m http.server 8000   # puis http://localhost:8000
```

Aucune installation ni étape de construction : modules JavaScript servis tels quels. Tout reste dans le navigateur.

## Organisation

| Dossier | Contenu |
|---|---|
| `src/engine/` | Moteur de combat : `stats.js`, `statuses.js` (états), `kit.js` (éveils), `rules.js` (règles réglables), `engine.js` |
| `src/data/` | Ninjas, équipements, accessoires. Format : [docs/FORMAT.md](docs/FORMAT.md) |
| `src/core/` | Formation, natures, stats types par palier, propositions, descriptions, fichiers, lecture des fiches, des captures et des vidéos |
| `src/ui/` | Pages et calculs en tâche de fond |
| `tools/search/` | Recherche de formations (Node), voir [docs/METHODE.md](docs/METHODE.md) |
| `tests/` | `node --test tests/*.test.mjs` |
| `vendor/tesseract/` | Lecture des captures d'écran |
