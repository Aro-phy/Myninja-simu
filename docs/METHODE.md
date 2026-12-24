# Règles et méthode

Tout ce qui a été établi avec les joueurs. **À lire avant une recherche, un ajout de ninja ou un calcul de stats.** Une règle nouvelle ou corrigée s'écrit ici dans la même session.

## 1. Fiches

- **Ce qui n'est pas écrit n'existe pas, ce qui est écrit s'applique tel quel.** Une spéciale sans rendu de fury ne rend rien. En cas de désaccord, la fiche NWO (texte du jeu) l'emporte.
- « Increases self force / agility / chakra by X % » et « born with… » sont déjà dans les stats de l'écran : ne pas les ajouter. Le bonus de PV se saisit en talent.
- Un talent « soi-même » écrit en première ligne est sur l'écran ; écrit après une ligne « alliés », il ne compte qu'en combat (`late`).
- *Sticky acid* est dissipable ; *Incinerate* et *Burn* ne le sont pas. « Decrease CC rate » sur un équipement = résistance au contrôle du porteur.
- *Weaken enemy defense* n'est pas de l'ignore défense : seul « affaiblit l'attaque » s'y oppose.
- Ids trompeurs : Sange = `acc-green`, équipement Summoning = `gear-red`, accessoires Truth-Seeking = `acc-akatsuki`.

## 2. Combat

- Dégâts = (attaque − défense) × (Dégâts − Absorption) × technique × fury × (1 + dégâts finaux − réduction finale). Dégâts plafonnés à 800, Absorption à 700.
- Critique +50 %, blocage −33 %, le critique est tiré d'abord. Plafond de 90 %, relevé par les bonus « can exceed cap ».
- Attaque et défense : les talents se multiplient entre eux, les bonus temporaires s'additionnent. Vitesse = base × (1 + somme des talents) × (1 + somme des bonus).
- Un même bonus temporaire ne se cumule pas : le dernier remplace.
- Contrôle : chance écrite + bonus du lanceur − résistance de la cible ; un groupe « ensemble » fait un seul jet par cible.
- Fury : spéciale à 100, remise à 0, puis la fiche. Normale +50 sauf mention. Gain plafonné à 122.
- Pénétration : attaque (talents seulement) × pourcentage, défense ignorée.
- Une attaque sur un poste vide vise la première ligne ; un état ou un talent sur un poste vide ne touche personne.
- Tour Bonus : le voisin suivant de la même ligne, sans enchaînement. Aide : la moitié des dégâts disparaît, un quart va à l'allié.
- Les talents s'arrêtent à la mort du ninja. À 20 rounds, le plus de PV restants gagne (règle de tournoi en option : le tank contre un DPS).
- Natures : Eau > Feu > Vent > Foudre > Terre > Eau. Renforcement (+11 % PV, +1 % attaque) : Eau → Foudre → Feu → Terre → Vent → Eau.

Les règles non confirmées sont dans `src/engine/rules.js` (`sure: false`), basculables dans la page « Règles », et la recherche vérifie que ses résultats y résistent.

## 3. Vitesse et agilité

- Agilité = X × (1 + jades) + agilité du stuff (non multipliée). Agilité → vitesse PvE : × 2,208. Ailes : vitesse PvE seulement (+10 % 7 jours, +12 % 15 jours) ; en PvP un bonus fixe s'ajoute après.
- Jades d'agilité : niveau 8 = 66 %, 9 = 70 %, 10 = 75 %, puis +5 % par niveau. King's Stones pour atteindre 9 = 386, 10 = 579, 11 = 608, 12 = 638, 13 = 670, 14 = 703, 15 = 739 (100 = 6 500 or).
- Un miroir se joue à la vitesse : 0,5 % d'écart suffit presque toujours.
- À une question de gain, répondre par **le gain seulement**.

## Ce qui décide un combat PvP (joueur, 24/12)

- **Un ninja récent se monte plus facilement**, surtout en vitesse : même niveau, même stuff, même investissement, il a plus de stats (croissance de la carte et vitesse de naissance). Xmas Rin, la plus récente, agit donc en premier. Ne jamais neutraliser cet avantage dans une recherche.
- **Le contrôle est toujours plus efficace que l'anti-contrôle** (jusqu'à environ 335 % de chance contre 275 % de résistance). Une tank, même tout en résistance, tient rarement face à une formation d'attaque qui contrôle.
- Donc **les formations d'attaque doivent prendre la majorité des places**, et les tanks ont **leur propre classement**. Une recherche qui ne sort que des tanks est fausse : chercher l'erreur avant de livrer.
- Si le texte le dit, il le dit : appliquer sans demander.

## 4. Stats types (`src/core/tiers.js`)

- Quatre paliers : rangs 1–10, 11–30, 50–80, 87–120. Un budget par palier, réparti par poste, puis multiplié par la croissance de la carte (un vieux ninja rend moins pour le même investissement) ; la vitesse compte aussi la vitesse de naissance.
- On compare toujours des formations du **même palier**. Une formation réelle garde ses vraies stats.
- Équipement : améliorés de T1 à T3, jamais en T4 ; accessoires jamais améliorés ; Warlord R4 et accessoires R1 (R5 et R2 en T1). Un changement de set modifie les stats d'écran de l'écart entre les deux.
- Fury de départ : au moins 100, sauf le personnage principal.

## 5. Recherche (`tools/search/`)

`TIER=T3 LOOPS=4 RULES='{"finalFloor":40}' OUT=/dossier/privé PRIVATE=/module/privé.mjs node tools/search/run.mjs`

Exigences des joueurs : jamais sans équipement ; un noyau dealer + support de contrôle, sans figer lequel ; des greffes qui servent le noyau ; formations spécialisées acceptées ; au moins un bonus de nature par ninja ; chaque éveil essayé ; un contre pour chaque formation retenue ; ne pas partir des formations des joueurs.

1. **Équipement mesuré.** Chaque palier de set est posé sur des formations variées et noté en combat, poste par poste ; les meilleures combinaisons sont vérifiées entières. L'opener garde de la chance de contrôle. Chaque poste reçoit **deux jeux**, offensif et défensif, et le style est un gène de la formation : avec un seul jeu, celui du méta courant, les formations d'attaque étaient jugées en stuff de tank et disparaissaient.
2. **Boucle de méta.** On cherche la meilleure réponse au méta courant (évolution guidée par un modèle d'apports et de synergies), on règle natures, équipement et éveils, on ajoute les meilleures, puis on calcule l'**équilibre** : la part de chaque formation quand plus personne n'a intérêt à changer. Cela remplace la moyenne contre une liste fixe, qui récompensait les formations fortes contre des adversaires que personne ne joue.
3. **Vitesse réelle.** Chaque duel garde la vitesse que donnent la carte, le stuff et les talents, avec seulement −3,5, −1, +1 et +3,5 % d'écart d'investissement entre deux joueurs. Une version précédente jouait de −13 à +15 % : cela effaçait l'avance de Rin et ne laissait que des tanks. Note = victoires (80 %), rapidité des victoires (10 %), PV restants (10 %).
4. **L'opener garde son contrôle** : au moins 40 % de chance par l'équipement et 100 % par les accessoires (4 pièces et un jeu complet). Sans cela il ne passe pas les 200 % de résistance des attaquants récents.
5. **Des adversaires de chaque sorte** : formations réelles (30 %), tanks d'entraînement (15 %), méta du moment (55 %).
6. **Classements séparés.** Attaque : formations n'ayant pas plus de deux ninjas en commun, notées à parts égales contre les miroirs, les autres attaques, les tanks et les formations réelles. Sans le ninja dominant : ce que joue quelqu'un qui ne l'a pas. Tanks : victoires contre les tanks (70 %) et tenue contre les meilleures attaques (30 %), en **produit** ; stuff mesuré dans des tanks ; une formation qui tue les tanks en moins de 8 rounds est une attaque, pas une tank.
7. **Stuff d'attaque jugé contre des tanks.** Entre deux attaques, la première à jouer gagne en un round quel que soit le stuff : le régler là-dessus revient à le tirer au sort. Il est donc choisi sur la vitesse à percer les meilleures tanks. `FINISH=1` refait seulement cette étape et le tournoi, `FINISH=2` garde aussi les mesures d'équipement. Les ninjas retenus sont ensuite recombinés autour de l'opener et échangés place par place, en essayant tous les ninjas à chaque place des meilleures. **Ordre des attaques (règle de joueur) : la première est celle qui gagne contre le reste le plus vite** ; une victoire vaut 1 / (1 + temps en rounds, au tour près), une défaite 0, à parts égales entre les quatre sortes d'adversaires. Le dealer d'une formation est celui qui fait les dégâts **contre des tanks** : dans un combat fini en un round, c'est seulement le premier à taper. Un dealer mono-cible en tête de classement doit alerter (remarque de joueur).
8. **Épreuve finale.** Tournoi complet, meilleur contre de chacune, utilité de chaque ninja (on le retire), et stabilité quand on bascule chaque règle incertaine.

**Rester dans ce qui a été observé.** La réduction finale se retranche des dégâts finaux sans minimum connu : au-delà de 100 %, plus rien ne passe. Une première recherche a convergé vers des formations intouchables qui gagnaient toutes au bout des 20 rounds. Aucun combat entre formations relevées en jeu n'approche ce cas, donc la recherche laisse toujours passer 40 % (`finalFloor`) et vérifie ensuite les résultats sans ce minimum. À confirmer en jeu.

Une formation tank « bat les autres tanks d'abord ». La résistance au contrôle seule ne fait jamais gagner. Un dealer de tank porte un stuff mixte.

**Privé** : relevés de joueurs, résultats et contres restent hors du dépôt (jeu concurrentiel). Seules des moyennes arrondies par palier y figurent.
