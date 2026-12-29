# Prism Nexus V4.2 — Plinko et packs
**Décision Foodjubi : 16 rangées** (17 cases), plutôt que les 12 rangées provisoires. Les autres choix de V4 (Supabase, économie conservée, synchronisation personnelle séparée) restent inchangés.

## Plinko
Chaque rangée offre une direction gauche/droite générée de façon indépendante avec une probabilité par rangée en millionièmes. Le nombre de virages droite détermine la case finale indexée de 0 à 16. Le moteur utilise de l'aléatoire crypto sans biais de modulo ; les tests et simulations peuvent utiliser une graine. Le crédit est calculé exactement au centième avec BigInt, puis le tour et ses deux écritures sont persistés atomiquement avant animation. Aucun résultat n'est choisi en fonction du joueur ou de ses mises.

La trajectoire animée reproduit le chemin calculé, avec interpolation de chute et rebond à chaque rangée ; ce n'est pas une simulation libre de corps rigides où un aléa graphique pourrait altérer le résultat. Le centre de la case finale est testé pour chacun des 17 chemins représentatifs. La configuration permet 6 à 16 rangées (dont le défaut 16), probabilités, multiplicateurs, vitesse, mises. En mode réduit, résultat immédiat.

| Case (depuis la gauche, index 1) | Mult. | Probabilité exacte (numérateur / 65536) |
|---:|---:|---:|
| 1 | 50 | 1 |
| 2 | 15 | 16 |
| 3 | 7 | 120 |
| 4 | 3 | 560 |
| 5 | 1,7 | 1820 |
| 6 | 1,2 | 4368 |
| 7 | 0,8 | 8008 |
| 8 | 0,55 | 11440 |
| 9 | 0,4 | 12870 |
| 10 | 0,55 | 11440 |
| 11 | 0,8 | 8008 |
| 12 | 1,2 | 4368 |
| 13 | 1,7 | 1820 |
| 14 | 3 | 560 |
| 15 | 7 | 120 |
| 16 | 15 | 16 |
| 17 | 50 | 1 |

Retour mathématique brut avant arrondi : **80,621337890625 %**. Simulation déterministe 100 000 billes, mise 100 crédits, graine 20261229 : retour observé 80,9117 %, fréquence de bénéfice net 21,222 %. La répartition et le rapport complet sont dans simulation-plinko-v42.json. Cette proposition de gains et tarifs, choisie pour la V4.2, reste modifiable par l'administration. Aucun taux de retour n'est une garantie pour un joueur.

## Packs
Volcanique et Enneigé (prix initial 18 000 crédits fictifs chacun) : décors procéduraux 3D rendus dans Blender, 16 variantes de symboles par pack, bille, couleurs des commandes et plateau, particules, SFX originaux. Les éléments du thème sont indépendants du moteur. Océan (25 000 crédits) et les cosmétiques historiques restent présents. Les cartes des packs ouvrent une page avec aperçus des trois jeux, cascade à déplacements réels déterministes, animation de bille et aperçu de résultat fictif positif. Aucun RNG ni transaction ne sont utilisés par les aperçus. Un pack acquis reste dans l'inventaire ; équiper un thème remplace le thème actif, déséquiper rétablit le thème standard sans supprimer la possession. Les prix et contenus de ressources embarquées sont configurables (pas de téléchargement de nouvelles textures à distance sans nouveau build).

## V4.1
Abyssal Surge conserve sa règle de somme de vague et anime chaque multiplicateur en chute vers le plateau. L'écran de victoire des 3 jeux est affiché uniquement si gain brut supérieur au débit du tour ; il détaille gain, résultat net, mise, multiplicateur, cascade/groupes/bonus ou case/trajectoire. Les gains de bonus non encore crédités sont explicitement distingués. Les règles de rendement V4 ne sont pas modifiées.

## Serveur
Même séparation qu'en V4 entre portefeuille et scores compétitifs autoritatifs et données hors ligne. Plinko et packs sont pilotés via une configuration arcade versionnée. Changements de catalogue, disponibilité, contenus prédéfinis, prix, rangées, gains et distributions validés avant publication avec MFA et droits serveur. Le changement de version arcade sépare les classements Plinko (même pour une modification cosmétique : choix conservateur). La synchronisation personnelle des packs fusionne les possessions du même compte, sans modifier la monnaie locale. Backend non déployé ; tests simulés uniquement pour les API et permissions. Aucun essai Android physique ni mesure native FPS.
