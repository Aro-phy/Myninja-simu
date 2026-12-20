# Méthode, règles de stats et conventions

Ce fichier garde tout ce qui a été établi avec le joueur. **À lire avant toute recherche, tout ajout de ninja
ou tout calcul de stats.** Quand une nouvelle règle est donnée ou corrigée, l'écrire ici dans la même session.

## 1. Saisie des ninjas (data)

- **Bonus « Increases self force / agility / chakra by X % »** (souvent avec PV) : Force, Agilité et Chakra sont
  **déjà dans les stats d'entrée** (tous les ninjas ont ce type de bonus). **Ne jamais les ajouter**, ni dans le
  moteur ni dans le modèle de stats de la recherche. Seul le bonus de **PV** est saisi en talent (`self(m('hp', X))`),
  comme pour tous les ninjas qui l'ont.
- « Born with X % speed, Y % damage rate, Z % avoid injury rate » → `base: { speed, dr, air }`.
- Un éveil 2 qui remplace l'éveil 1 : le noter dans la fiche (le niveau d'éveil est choisi par formation).
- Statuts : *Sticky acid* est dissipable (seuls *Incinerate* et *Burn* ne le sont pas : `UNCLEANSABLE_DOTS`).
- « Decrease CC rate » sur un équipement = résistance au contrôle (`ccRes`) pour le porteur.
- Accessoires : le bonus des 8 pièces ne s'applique qu'une fois. *Weaken enemy defense* (ex. Tarrasque) n'est pas
  de l'ignore défense : il est opposé par `immuneWeakenDef` / `weakenAtk`, pas par la résistance à l'ignore défense.
- **Ce qui n'est pas écrit n'existe pas, ce qui est écrit s'applique tel quel** (règle du joueur, 2026-12-20).
  Pas de valeur par défaut inventée : une spéciale qui ne mentionne aucun rendu de fury ne rend rien
  (`specialTeamFury: 0`). En cas de désaccord entre sources, suivre la fiche NWO (texte du jeu).
- Ids trompeurs : Sange = `acc-green`, équipement Summoning = `gear-red`, accessoires Truth-Seeking = `acc-akatsuki`.

## 2. Vitesse

- **Vitesse de combat = vitesse × (1 + somme des talents de vitesse d'équipe de tous les alliés en %)**. Les talents
  d'équipe (ex. +120 %) s'additionnent. Pour savoir qui joue en premier entre deux formations, comparer
  `vitesse × (1 + somme des talents)`.
- Les miroirs se décident sur la vitesse brute : 0,5 % d'écart suffit à gagner presque 100 %.
- **Modèle du jeu (vérifié exactement par le joueur en jeu)** :
  - Agilité = X × (1 + somme des % des jades) + Y ; Y = agilité donnée par le stuff, **non multipliée** par les jades.
  - Agilité → vitesse PvE : × 2,208 (= 1,92 × 1,15).
  - Ailes : multiplient la vitesse **PvE seulement** (+10 % ailes 7 jours, +12 % ailes 15 jours).
  - PvP : un bonus fixe s'ajoute **après** les ailes (il n'est pas multiplié par elles).
  - Jades d'agilité : niv. 8 = 66 %, 9 = 70 %, 10 = 75 %, puis +5 % par niveau. Coût en King's Stones pour atteindre
    le niveau : 9 = 386, 10 = 579, 11 = 608, 12 = 638, 13 = 670, 14 = 703, 15 = 739. 100 King's Stones = 6 500 or.
- Réponses de calcul : quand le joueur demande un gain, donner **le gain seulement**, pas la stat totale.

## 3. Stats de test de la recherche (`tools/meta/ninja-stats.mjs`, `common.mjs`)

La recherche n'a pas les vraies stats des joueurs : elle fabrique des stats de test communes à tous.

- **Stats brutes de départ** (`BASE_RAW`, établies avec le joueur, ninja le plus récent de son poste) :

  | Poste | Force | Chakra | Agilité | PV |
  |---|---|---|---|---|
  | Support | 22 000 | 44 000 | 44 500 | 430 000 |
  | Attaquant (et main) | 46 000 | 22 500 | 43 500 | 440 000 |

  PV support / attaquant échangés le 2026-12-15 (règle du joueur) ; main = attaquant / 3, soit 146 667 PV.
  | Avant-garde | 46 000 | 22 500 | 43 500 | 460 000 |

  Ex. Shikamaru (support récent, DPS) : Chakra 44 000, Agilité 45 500 (44 500 + 1 000).
- **Ancienneté** (ordre de sortie `RELEASES`, donné par le joueur, **à compléter à chaque nouveau ninja**) : paliers
  de 6 ninjas du même poste, **fixes** (un nouveau ninja ne décale jamais les autres).
  - Palier 0 = groupe de référence (valeurs du tableau), le plus récent étant `ANCHOR` (supports : Orochimaru Akatsuki,
    avec T&S, Madara Moon, Shikamaru, Xmas Temari, Natsu ; attaquants : Sasuke Taka ; avant-gardes : Hidan & Kakuzu).
  - Chaque palier plus ancien : −500 Force/Chakra/Agilité et −5 000 PV.
  - Les ninjas sortis après `ANCHOR` ouvrent un nouveau palier : +500 (+5 000 PV) pour les 6 premiers, puis +1 000
    pour les 6 suivants, etc. Ex. Xmas Rin, seule dans son palier : 45 000 d'agilité de base (46 000 avec le +1 000 de
    support de contrôle) ; les 5 prochains supports la rejoindront à 45 000, le 7e ouvrira le palier à 45 500.
- **Type d'un ninja** (`ninjaType` / `ninjaCriteria`, règle du joueur 2026-12-15) : on compte ses **critères** DPS et
  tank, chacun une fois, dans ses talents (éveils et effets déclenchés compris) donnés aux alliés ou infligés aux
  ennemis. Les PV, la vitesse et les bonus sur soi-même ne comptent pas.
  - critères DPS : attaque + ; ignore défense + ; contrôle (taux allié + ou résistance ennemie −) ; taux de dégâts + ;
    dégâts finaux + ; défense ennemie − ; absorption ennemie − ;
  - critères tank : réduit le contrôle (taux ennemi − ou résistance alliée +) ; résistance à l'ignore défense ;
    absorption + ; défense + ; attaque ennemie − ; taux de dégâts ennemi − ; réduit les dommages ;
  - **DPS si critères DPS ≥ critères tank + 2, tank si l'inverse, sinon hybride.** Ex. Indra & Ashura 4-2 → DPS ;
    Nezuko 4-5 → hybride.
- **Bonus de stats** (`statBonus`, règle du joueur 2026-12-15, types = règle des critères ci-dessus) :
  - **+10 000 PV** : ninja tank ;
  - **+1 000 Agilité : seulement les supports de contrôle** (critère double : support **et** contrôle) — support DPS
    dont la spéciale pose au moins un contrôle sur les ennemis, ou support tank / hybride dont la spéciale pose au
    moins **2 contrôles différents**. Aucun attaquant ni avant-garde ne l'a. **Ne comptent que les contrôles annoncés
    avec une chance** (« à 90 % de poser Curse Fixation, Freeze ») ; un contrôle posé sans chance (« met un ninja en
    Charm » d'Orochimaru Akatsuki, Poisonous Wind de Nezuko) ou avec une chance de 100 % et plus (Charm à 150 % de
    Snow Sakura) ne compte pas : la formule est « à 90 % » (80 % pour les plus vieux supports). Contrôle = statut de
    type `cc` de `statuses.js`. **Cette règle ne vaut que pour le bonus** : en combat, Charm, Poisonous Wind, etc.
    restent des contrôles qui empêchent d'agir.
- **Type d'une formation** (même règle, sur ses ninjas avec leurs éveils ; le main ne compte pas) : DPS si nombre de
  ninjas DPS ≥ nombre de ninjas tank + 2, tank si l'inverse, sinon hybride. Ex. Kashin Baryon (Kashin, Sesho, Orochimaru
  tank, Nezuko hybride) → tank. **Plus jamais de type mesuré sur les combats** (l'ancien classement par z-scores classait
  Kashin Baryon DPS : faux). Le type est recalculé dans `toTeam` (common.mjs) à chaque combat, donc la règle des
  20 tours et les bonus de ligue finale suivent les éveils choisis.
- Stats brutes de l'équipement : `equip-raw.js` / `tools/meta/raw-equipment.mjs` (relevées dans les vidéos).
- Conversion : vitesse = 2 × agilité + pièce vitesse ; attaque = 2 × Force (ou Chakra pour les supports et le main
  magique) + pièce attaque ; PV × `HP_SCALE` (4,7).
- `ADJUST` (comme les joueurs concentrent leurs ressources) : le support de contrôle le plus rapide a sa vitesse × 2 (support CC = au moins un contrôle annoncé à 50-99 % dans sa spéciale, voir § 12) ;
  le ninja à la plus forte attaque +5 % attaque et +5 Dégâts, les autres −5 % et −5.
- **Main : stats de base = celles d'un ninja (attaquant) / 3** (règle du joueur, 2026-12-11) : Force 15 333,
  Chakra 7 500, Agilité 14 500, PV 146 667 ; le stuff s'ajoute normalement. Tous les résultats calculés avant
  (pipeline ligue du 2026-12-11 compris) donnaient au main 3× trop de stats de base.
- Les fichiers de formation importés comme références gardent ninjas, natures, éveils et stuff, **pas leurs stats** :
  ils reçoivent les mêmes stats de test que tout le monde. Leur stuff doit donc être optimisé avant de les comparer.

## 4. Méthode de comparaison et de recherche

- **Tout duel** : moitié des combats de chaque côté, **sans** variation de vitesse (l'ancien ±3 % est supprimé, voir § 7).
- **Références** (`REF_DIR`) : formations types de vrais joueurs + nos formations. Une référence donnée sans stuff
  (composition seule) : natures via `bestNatures`, puis optimisation rapide du stuff (chaque ninja essaie chaque set
  d'équipement ×6 puis chaque set d'accessoires ×8, deux passages, main magique/physique testé).
- **Recherche génétique** (`search.mjs`, `MODE=meta`) : candidats jugés uniquement contre les références ;
  ~120 générations, population 64, 12 combats par adversaire. Option `FORCE=id` pour imposer un ninja.
- **Vérification obligatoire** après une recherche : les meilleures candidates contre les références (60 combats),
  puis **tournoi complet** toutes formations contre toutes (40 combats par duel), avec classement et matrice.
- **Règle stricte de garde** (optimisation d'une formation complète) : garder un changement si les victoires montent
  de plus de 1 point sans ajouter plus de 0,3 round, ou si elles se maintiennent (à −0,3 point) avec au moins
  0,05 round de moins.
- **Optimisation en cascade** (méthode du joueur) : retirer le ninja de contrôle (ou le plus rapide) puis, en cumulé,
  les attaquants par attaque, des deux côtés, jusqu'à main contre main ; régler les ninjas restants contre l'adversaire
  réduit ; valider sur les formations complètes (garder si mieux, sinon revenir) ; finir par une optimisation classique
  restreinte au stuff trouvé.
- « Battre » une formation = au moins 70/30, pas du 50/50.
- **Formation tank** (définition du joueur) : faite de ninjas aux caractéristiques tank (Hidan & Kakuzu, Orochimaru,
  Danzo, Sesshomaru éveil 2…). Elle ne gagne pas forcément aux PV.

## 5. Formations types et résultats

- `docs/formations/` : formations types (fichiers « Télécharger » du simulateur). Elles servent de références :
  `REF_DIR=docs/formations node tools/meta/search.mjs …`. Un génome de la recherche se convertit avec
  `node tools/meta/genome-to-file.mjs genomes.json docs/formations`.
- `docs/RESULTATS.md` : derniers résultats (classement, meilleures formations), mis à jour après chaque recherche.
- Le joueur accepte que tout soit sur ce dépôt (le jeu n'est pas assez suivi pour que ce soit un risque) : y pousser
  formations, résultats et méthode, pour ne plus rien perdre quand la machine est remise à zéro.

## 6. Pipeline ligue (méthode standard de recherche, demandée par le joueur)

`node tools/meta/pipeline/run.mjs` — état dans `runs/ligue/`, poussé sur GitHub à chaque étape ; en cas de coupure
(la machine est remise à zéro environ toutes les 2 h), relancer la même commande : il reprend où il s'était arrêté.

0. Stuff des formations types (`runs/ligue/refs-input.json`) optimisé contre les autres formations types
   (sauf celles dont le joueur a donné le stuff exact, `opt: false`).
1. Recherche génétique **sans équipement des deux côtés** (60 générations, 64 formations, 10 combats) → 16 meilleures
   compositions distinctes (réévaluées à graines fixes).
2. Recherche génétique **avec équipement** (le stuff des formations testées mute, paires comprises) → 16 autres.
3. Stuff des 32 optimisé contre les formations types (8 combats par référence).
4. Ligue à 32 (40 combats par duel) → 4 blocs de 8. Si les 8 premières battent chacune des 24 autres à 70 % ou plus
   (sur-domination), on saute 5 et 6.
5. Stuff de chaque formation optimisé contre les 7 autres de son bloc (12 combats).
6. Nouvelle ligue à 32 → les 8 meilleures.
7. Stuff des 8 optimisé entre elles (2 passages, 16 combats).
8. Ligue finale à 8 (200 combats par duel) → top 3 dans `docs/RESULTATS.md` et `docs/formations/`.

**Optimisation du stuff (sets mélangés autorisés)** : pour chaque ninja, chaque set complet (équipement ×6,
accessoires ×8), puis chaque paire de cases d'équipement (3 paires) et chaque paire d'accessoires (4 paires) essaie
les 8 meilleurs sets trouvés ; un ninja sans stuff part de Pain ×6 / Warlord ×8. Le main essaie magique et physique.

**Exécution cloud** : le conteneur s'éteint dès qu'aucune tâche de fond Claude ne tourne (un `nohup` seul ne suffit pas). Lancer le pipeline en `nohup` + une tâche Bash de fond (timeout max 2 h) qui boucle tant que `pipeline/run.mjs` tourne, et la relancer à chaque fin. L'avancement est poussé toutes les 2 formations ; la reprise se fait depuis runs/ligue.

- **Éveils (règle du joueur, 2026-12-15)** : un ninja qui a plusieurs éveils doit être testé avec **chacun** d'eux, aussi dans l'optimisation du stuff (pas seulement par mutation dans la recherche génétique) : l'éveil change le rôle du ninja (ex. Sesho éveil 1 = dégâts de pénétration, éveil 2 = soins et réduction de dégâts).

## 7. Contrôles, vitesse, stats d'équipement (règles du joueur, 2026-12-11)

- **Contrôle** : chance de poser = chance de la compétence + taux de contrôle du lanceur − résistance au contrôle
  de la cible (≥ 100 → sûr). Tous les bonus comptent (talents, éveils, natures, alliés, Susano, Crystalys…).
  Corrigé dans le moteur : un groupe « ensemble » (ex. Freeze + Curse Fixation de Xmas Rin, 90 %) faisait un seul
  jet à 90 % sans taux ni résistance ; c'est maintenant un jet par cible avec taux − résistance.
- **Pas de variation de vitesse adverse** (ancien ±3 % supprimé) : en PvP la vitesse adverse est connue quasi exactement.
- **Recherche de formations** : toutes les stats des équipements et accessoires comptent (PV, attaque, défense %,
  absorption, taux de dégâts, dégâts finaux, contrôle…), car les stats de base saisies sont sans stuff
  (`RULES = { applyBaseLine: true, selfStatsInPanel: false }`).
- **Simulateur normal** (stats saisies à la main depuis l'écran) : seuls les bonus qui s'activent (buff après un
  coup, etc.) et les stats hors écran (dégâts finaux, contrôle…) viennent du stuff.

## 8. Types de formation et bonus de ligue finale (règle du joueur, 2026-12-11)

- **Tank** : très défensive, Absorption élevée par rapport au taux de Dégâts, forte résistance au contrôle et peu de
  taux de contrôle, dégâts souvent indirects (pénétration, DoT), gagne souvent en 4 rounds ou plus.
  Ex. : anti-CC (Sesho éveil 2, Kakashi Kamui, Madara Moon, Sarada) ; Hidan & Kakuzu + Sesho + H&M + Orochimaru.
- **DPS** : centrée dégâts et contrôle, la vitesse est essentielle (perd presque toujours sans), défend mal.
  Ex. : Xmas Rin + Naruto 6 queues + T&S + Sesho éveil 1.
- **Hybride** : compromis, mise sur la mitigation, peut investir en vitesse. Ex. : Hinata foot + Naruto 6 queues.
- Classement automatique (tools/meta/pipeline/classify.mjs) après l'optimisation des 32 : score = Absorption − Dégâts,
  résistance − taux de contrôle, rounds des victoires, part de dégâts indirects, moins la perte de victoires avec
  −5 % de vitesse ; > +0,5 écart-type = tank, < −0,5 = DPS, sinon hybride.
- **Tank contre DPS (règle du joueur, 2026-12-11)** : si le combat atteint la limite de 20 rounds, **le tank gagne, quels que soient les PV**. Dans les autres cas (hybride, ou même type), la limite se décide toujours aux PV restants. Le type est porté par la formation (`g.type` → `team.type`, engine.js) et utilisé dès l'étape 4 du pipeline (les bonus de stats restent aux étapes 7 et 8).
- **Bonus en ligue finale (étapes 7 et 8)** : DPS taux de Dégâts **+100 points** et vitesse +0,5 % ;
  tank Absorption **+60 points** et défense **+30 % de la stat actuelle** ; hybride Absorption et Dégâts **+40 points**.
- Référence ajoutée : anti-CC du joueur (variante : main accessoires Sand Burial, Madara Moon Izanami), stuff fixe.

## 9. Sélection et pré-optimisation (règles du joueur, 2026-12-15)

- **Seuil de sélection pour le tournoi** : une formation doit gagner **au moins 80 % contre chacune des références**.
  La moyenne ne suffit pas : 90 % de moyenne mais 20 % contre une seule référence = non sélectionnable, même si elle
  a la meilleure moyenne.
- **Pré-optimisation du stuff pendant les affrontements contre les références** : plutôt que beaucoup de combats avec
  un stuff figé (ex. 100 par référence), moins de combats (ex. 30) mais le stuff du candidat est d'abord pré-optimisé
  contre les références.

## 10. Pipeline v3 (`RUN=ligue3 node tools/meta/pipeline/run3.mjs`, 2026-12-15)

Remplace le pipeline du § 6 (ses résultats, runs/ligue2, sont biaisés : voir docs/A-REPRENDRE.md).
0. Stuff des 18 références optimisé (éveils testés), puis type de chaque référence ; les types des références
   servent d'échelle pour classer toute formation (tank / DPS / hybride) et appliquer la règle des 20 rounds.
1. **Une seule** recherche génétique (choix du joueur) : 80 générations, 64 formations, départ = les références + des
   formations au hasard (stuff tiré surtout parmi les sets les plus portés par les références). Chaque nouvelle
   formation : pré-optimisation (12 essais de stuff ou d'éveil, 4 combats par référence), type, puis note sur
   **30 combats par référence**. Note = chaque référence comptée jusqu'à 80 %, + 0,25 × moyenne (départage).
2. Les 32 meilleures compositions distinctes : stuff optimisé contre les références avec cette note.
3. Évaluation (30 combats par référence) : **sélectionnable si ≥ 80 % contre chaque référence**. Moins de 8 :
   complément par le meilleur pire duel, marqué « sous le seuil » (choix du joueur).
4. Ligue : sélectionnées + références (40 combats par duel) → 8 finalistes (hors références).
5. Bonus de type ; stuff des 8 optimisé contre les 7 autres **et les références** (2 passages, 12 combats).
6. Finale : 8 finalistes + références, 200 combats par duel → docs/RESULTATS-ligue3.md : top 3, meilleure de chaque
   type, pire duel de chacune.

## 11. Recherche : varier, pas recopier les références (règle du joueur, 2026-12-16)

- Défaut constaté sur ligue4 : la population de départ contenait les 18 références (stuff déjà optimisé) + des
  formations au hasard. Les références dominaient dès la génération 1, l'élite (16 sur 64) était faite d'elles et de
  leurs mutations, et la recherche a convergé en ~10 générations sur une seule famille (Hinata + Sesho + Rin).
  Les 4 DPS retenues (F11, F15, F19, F29) n'étaient que des copies des références de départ.
- Règle : **le but est de battre les références, pas de les faire varier.** Les références servent uniquement
  d'adversaires ; elles ne sont jamais dans la population de la recherche. La recherche doit explorer des
  formations originales (diversité forcée), sans se refermer sur une famille.
- Mise en œuvre (pipeline ligue5, `run3.mjs` étape 1 = `searchIslands`) : **5 îlots** de 32 formations, départ
  100 % au hasard (aucune composition identique à une référence), 100 générations, même évaluation qu'avant (stuff
  pré-optimisé, 30 combats par référence). Toutes les 10 générations, chaque îlot reçoit les 2 meilleures de l'îlot
  précédent (anneau). Les 32 retenues sont prises à tour de rôle dans chaque îlot (choix du joueur : îlots libres +
  migration ; durée ~10 h acceptée).

## 12. Tournoi : qui commence (règle du joueur, 2026-12-16)

- Remplace le +0,5 % de vitesse des formations DPS (supprimé : bonus DPS = Dégâts +100 seulement).
- Ne concerne que les **supports CC** : tout support dont la spéciale pose aux ennemis au moins un contrôle annoncé avec
  un % (90 ou 80 % en général, 60-70 % sur les vieux supports ; seuil retenu 50-99 %). Pas de pose sans %, pas de
  100 % ou plus, pas de petites chances (30 %…). Sans condition de type. Même définition pour la vitesse ×2 (`isCcSupport`,
  ninja-stats.mjs). Le +1 000 d'agilité garde sa propre règle (statBonus, § 3). Tous les autres ninjas : vitesse
  réelle, sans bonus, quel que soit le type.
- S'il y a plusieurs supports CC dans la formation, **seul le plus rapide** est soumis à la règle (comme pour la
  vitesse ×2).
- DPS contre tank et hybride contre tank : le support CC du DPS / de l'hybride joue **toujours en premier** (chaque round).
- Hybride contre DPS : le support CC du DPS commence dans **70 %** des combats, celui de l'hybride dans 30 %.
  Note : si l'hybride gagne **plus de 35 %** des combats, on lui compte 70 % + ce qui dépasse 30 % (plafonné à 100 %),
  le DPS recevant le reste ; sinon le taux réel.
- Tank contre tank, DPS contre DPS, hybride contre hybride : vitesse réelle.
- Ne s'applique qu'au tournoi (étapes 5 et 6, formations avec bonus de type) : `tourneyPair` / `tourneyScore`
  (common.mjs), priorité de tour dans engine.js (`member.priority`).
- Vérif : ta Rin T&S (DPS) contre F9 et F8 (tank) : 100 % ; contre F4 (hybride) : 70 % (F4 ne gagne que quand sa Rin
  commence, 30 % ≤ 35 % → pas de correction).

