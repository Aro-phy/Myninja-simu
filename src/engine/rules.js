// Règles réglables. `sure: false` = pas confirmée en jeu : affichée dans « Hypothèses » et utilisée par le test de robustesse.
export const RULES = {
  maxRounds: { v: 20, label: 'Limite de rounds', src: 'Guide : au-delà, le plus de PV restants gagne.', sure: true, type: 'int' },
  statCap: { v: 90, label: 'Plafond critique / contre / attaque S / blocage (%)', src: '90 %, relevé du montant des bonus « can exceed cap ».', sure: true, type: 'int' },
  furyCap: { v: 122, label: 'Fury maximale gagnée en combat', src: 'Guide : 122.', sure: true, type: 'int' },
  normalFury: { v: 50, label: 'Fury d’une attaque normale', src: 'Confirmé en jeu.', sure: true, type: 'int' },
  assist: { v: true, label: 'Aide : la moitié des dégâts supprimée, un quart pour l’allié au plus de PV', src: 'Wiki.', sure: true },
  deathStopsTalents: { v: true, label: 'Les talents s’arrêtent à la mort du ninja', src: 'Confirmé en jeu.', sure: true },
  lateSelf: { v: true, label: 'Bonus « soi-même » écrits après la ligne « alliés » : comptés en combat', src: 'L’écran ne contient que la première ligne du talent (ex. PV +100 % de Warrior Sakura).', sure: false },
  sameIcon: { v: true, label: 'Un même bonus temporaire ne se cumule pas (le dernier remplace, même plus faible)', src: 'Guide NWO, confirmé en jeu. Deux « attaque + » de valeurs différentes comptent comme le même.', sure: false },
  finalFloor: { v: 0, label: 'Part des dégâts qui passe toujours malgré la réduction finale (%)', src: 'La formule connue n’a pas de minimum : à 100 % de réduction finale de plus que l’adversaire, plus rien ne passe. À confirmer en jeu.', sure: false, type: 'int' },
  healCrit: { v: true, label: 'Les soins peuvent être critiques', src: 'Guide des stats : le critique s’applique aussi aux soins.', sure: false },
  furyCrit: { v: false, label: 'La fury rendue peut être critique', src: 'Écrit dans le guide des stats, mais jamais vu chiffré.', sure: false },
  forbidFuryStops: { v: false, label: 'Forbid Fury empêche aussi d’agir', src: 'Le texte dit seulement « interdit la fury ». Ancien simulateur : empêchait d’agir.', sure: false },
  punchChains: { v: false, label: 'Un Tour Bonus peut en déclencher un autre', src: 'Non documenté.', sure: false },
  critAndBlock: { v: false, label: 'Un coup peut être critique et bloqué à la fois', src: 'Non documenté : le critique est tiré en premier.', sure: false },
  tankHolds: { v: false, label: 'Tank contre DPS : à la limite de rounds, le tank gagne', src: 'Règle de tournoi (types des formations).', sure: true },
  pve: { v: false, label: 'Mode PvE (pas de S-critique, S-blocage, dégâts finaux, Poisonous Wind ; ennemis non contrôlables)', src: 'Guide NWO.', sure: true },
};
export const defaultRules = () => Object.fromEntries(Object.entries(RULES).map(([k, r]) => [k, r.v]));
