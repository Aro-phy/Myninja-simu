> **2026-12-15 : repris.** Points 1 à 3 corrigés dans le pipeline v3 (METHODE § 10), lancé sur runs/ligue3.

# Recherche de formations — à reprendre (pause du 2026-12-11)

État : pipeline `RUN=ligue2` fini (docs/RESULTATS-ligue2.md), mais **son classement est biaisé**. À corriger avant de relancer :

1. **Références absentes des ligues** : aux étapes 4 à 8, les 18 références (runs/ligue2/refs-input.json) ne jouent plus ;
   l'étape 7 n'optimise le stuff que contre les 7 autres finalistes. Résultat : E4 (n°1) perd contre l'anti-CC du joueur
   (68 %) et contre sa formation Rin si Rin a les accessoires de Shikamaru (100 %). À faire : mettre les références dans
   les ligues 1, 2, la finale et dans l'objectif de l'étape 7.
2. **Règle tank contre DPS** (ajoutée après le run) : 20 rounds atteints → victoire au tank. Les ligues 1 et 2 ont été
   jouées sans elle ; les tanks y sont sous-évalués.
3. **Stuff des tanks mal optimisé** : S10 (meilleure tank) avec le stuff de l'anti-CC (main Flamvell / Sand Burial,
   H&K = stuff de Kakashi, Sesho Legendary / Arcane ×2, Izanami, Red **éveil 2**, Temari = stuff de Sarada Meka / Sakura,
   Madara Moon = Izanami / Warlord, Defiance, Izanami, Red) fait 91 % contre les 8 finalistes (E4 96 %, E1 100 %,
   E3 60 %, E5 82 %), contre 11–47 % avec son stuff de la recherche. Sesho éveil 1 : bien pire.
4. **Vitesse Rin / Shikamaru** : 8 Crystalys donnent moins d'agilité que Pain / Crystalys / Warlord R2 / Black Feather
   (bonus de paire Warlord R2 +55 000 et Pain +30 000 en agilité). Avec ce mélange, la Rin du joueur passe devant Shikamaru.

Relance prévue : depuis l'étape 4 (garder opt32.json et types.json), environ 2 h 30. Supprimer ligue1.json, blocs.json,
ligue2.json, opt8.json, ligue-finale.json, top3.json avant de relancer, après avoir corrigé le point 1.
