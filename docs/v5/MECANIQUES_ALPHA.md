# Mécaniques de l'incrément 0.5.0-alpha.1

Version d'intégration locale, **pas** la publication V5 définitive. Les résultats compétitifs en ligne restent au moteur V4.3 explicitement identifié. Les configurations V5 sont embarquées et versionnées ; aucune configuration serveur n'est écrasée.

## Moteur des trois machines

Chute réelle calculée par identifiant unique. Les Scatters sont des objets d'une case et ne rejoignent jamais les groupes. Premier seuil simultané valide par spin, suppression des Scatters qui l'ont déclenché ; les nouveaux Scatters d'un même spin ne déclenchent pas une deuxième attribution. Crystal/Fusion : 3, 4, 5, 6, 7+ → 10, 15, 20, 25, 30 spins, y compris les prolongations. Ocean 4+ → 15, en bonus 3+ → 5. Graine reproductible uniquement en test, source crypto pour un lancement ordinaire.

Crystal Rush : cinq gemmes orthogonalement connectées, ordre déterministe ligne puis colonne. Les cases touchées passent de l'état inactif à ×2, puis doublent, et **le groupe courant bénéficie du nouveau palier** (somme des cases du groupe). Les multiplicateurs ne suivent pas les objets. Toute session gratuite conserve les positions entre spins, avec mise de référence et crédit groupé final. Les anciens bonus V4.3 restent figés dans leur moteur d'origine.

Ocean Rush : huit gemmes identiques n'importe où, ordre taille décroissante puis rareté. Une chute avec un nouveau Scatter déclenche une vague : 1/2/3 boules numérotées (60/30/10 %), placées à la place de gemmes standards, jamais d'un Scatter. Les boules sont visibles dans leurs cases puis collectées par identité ; elles ne rejoignent jamais un groupe. Seuls les spins gagnants valorisent la somme des boules ; en bonus, les boules d'un spin gagnant enrichissent le cumul, sans multiplier rétroactivement les gains précédents. Les pondérations publiques sont dans `AUDIT_ET_DECISIONS.md`.

Crystal Fusion : trois phases de grille 3×3. Un résultat par phase, ×1 neutre (60 %), ×1,5 (20 %), ×2 (10 %), ×4 (10 %). La somme active est ×1 si tous les résultats sont neutres. La quatrième phase applique la somme à chaque groupe avec ses multiplicateurs de cases, une fois seulement. Les trois phases sont recommencées à chaque spin gratuit. Les résultats et bonus Fusion ont leur historique séparé des anciens tours V4.3.

Paiements en centièmes entiers BigInt. Formule exacte Crystal/Fusion : `floor(stakeCents * baseBps * sizeCoefficient * positionMultiplier * fusionBps / 200000000)`. Pour Ocean, calcul base en numérateur entier, puis multiplication globale et division par 20 000 à la fin. Gains réglés dans une mutation locale atomique avant animation, doublons refusés par ID. Garde de 10 000 séquences : aucune attribution partielle si le moteur ne converge pas. Aucun plafond de gains par case caché.

## Plinko

16 rangées par défaut, 12 configurables et mémorisées. Chemin Bernoulli 50/50 par obstacle, distribution et paiements calculés de façon exacte. Appui simple à la pression, appui long 300 ms ; relâchement arrête les nouveaux lancements, les billes déjà engagées restent réglées. Chaque bille est inscrite dans le journal ; séries récapitulatives locales. Limite de 50 en qualité haute, 20 en standard, adaptation descendante lors d'un retard moyen de frames détecté. Cette limite est technique et ne change aucun résultat. La mesure de 120 FPS sur Galaxy S25 FE n'a pas été réalisée.

## Sky Flight et Rocket Rise

Tirage indépendant de deux mots crypto 32 bits formant un entier uniforme `k ∈ [1,2^64]`. Le dernier facteur atteignable (centièmes) est `floor(85*2^64/k)`. La probabilité d'atteindre un facteur `m` est donc `floor(85*2^64/(100*m))/2^64`, pratiquement 0,85/m. 15 % de fin immédiate. La borne technique est `85*2^64/100`, affichée dans les règles ; pas de plafond de gain configurable. La progression du moteur double toutes les 12 secondes avec interpolation monotone exacte en centièmes. Le délai terminal est le premier instant où le facteur dépasse le seuil, ou atteint la borne technique si ce seuil est maximal. Encaissement uniquement avant le délai, une seule transaction. À l'interruption le temps continue ; reprise ou règlement à la réouverture. Toute modification d'horloge détectée invalide une manche locale, qui ne constitue jamais une preuve compétitive.

## Crazy Chicken

10 segments, pas de hasard caché : la fenêtre du saut est visible. Durée de 1600 ms au premier segment puis −40 ms par segment ; centre décalé dans un motif de trois segments, demi-largeur initiale 270 ms puis −15 ms. Continuer démarre le segment ; Sauter dans la fenêtre le réussit, appui hors fenêtre ou dépassement du délai termine la manche. Réussite complète ×10, aucun gain autrement. État de chaque segment enregistré, aucun coût supplémentaire par segment. Un segment démarré conserve son échéance si l'application est interrompue ; entre segments, le joueur peut reprendre à son rythme. Entraînement sans solde ni historique compétitif.

## Économie et entraînement

Solde 10 000 à la création d'un profil, mises 10–1000 et paliers V4.3. Recharge gratuite de 1 000 si solde inférieur à 10, une fois par 24 h, vérification du journal local. Entraînement des sept jeux sans débit ni récompense réelle du solde ; résultat affiché à titre de simulation, aucune partie compétitive. Horloge locale et sauvegardes locales ne sont pas inviolables. Pas de publicité, aucun achat réel ou retrait.

## Limites de l'incrément

Le moteur actuel reste 2D et réutilise les ressources V4.3. Certaines animations (vagues, roue, avion/fusée, poulet) sont une représentation visuelle 2D des événements, pas une simulation physique 3D photoréaliste. Les thèmes existants sont globaux ; les nouveaux packs, illustrations AAA, accessibilité et traduction intégrale restent à finir. Administration V5, vérification serveur des nouveaux jeux, versionnage distant des nouveaux barèmes et authentification réelle doivent être validés avant production. Aucun résultat local V5 n'est enregistré comme score compétitif.
