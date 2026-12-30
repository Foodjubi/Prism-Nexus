# Prism Nexus V5 — Audit, décisions et suivi

Foodjubi · 30 décembre 2026 · branche de préparation `feature/v0.5.0`

**Ce document n'est pas une annonce de sortie V5.** Les simulations sont des prototypes mathématiques isolés, sans aucun changement de configuration de production. Décisions validées et propositions en attente sont distinguées ci-dessous.

## 1. Référence et compatibilité

- Code local V4.3 : commit `5d95041`, arbre `c795d53a21a95ac26d6fa5d8fdb14424f77b0380`. Dépôt GitHub `Foodjubi/Prism-Nexus`, main distant `5a9e995a77bb2694a92a0d67869c9886d5d84565` au moment de l'audit.
- Expo 54, React Native 0.81.5, React 19.1, TypeScript 5.9 strict, Expo Router, Reanimated, Zustand, SQLite natif et stockage Web. Préserver ce socle, le package Android `fr.foodjubi.prismnexus` et la clé de signature de V4.3.
- `npm run typecheck` réussi et 73/73 tests V4.3 réussis, exécutés à nouveau avant modification. Référence des E2E précédents : `docs/VERIFICATION_V43.md` ; ne pas assimiler ces tests historiques à des tests V5.
- APK V4.3 déjà livré, signé, vérifié lors de sa livraison. Recompilation Android de référence réussie en 6 min 23 s, 401 tâches ; APK identique bit pour bit (SHA-256 `1f972b679cdca55496cb5238508016309ea7b242b00ee2a8560d4e0381320027`). Signature vérifiée, certificat de développement SHA-256 `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`.
- Ne pas changer les IDs historiques `abyssal-surge`, `prism-fusion`, `chicken-wheel`. Seuls les labels deviennent Ocean Rush, Crystal Fusion, Crazy Chicken. Conserver intégralement le journal de transactions, les anciens résultats, les bonus en cours et les possessions. Un bonus V4.3 en cours se termine avec sa configuration V4.3.
- Supabase existant : région Paris, projet actif/healthy, `prism-api` v2 active, JWT obligatoire, catalogue `4.3.0-1` actif, deux versions de configuration. Audit en lecture seule : zéro profil, zéro rôle Owner, zéro partie compétitive. Ne pas inventer un Owner ou une connexion réussie. Attribution hors client, Google et MFA à tester avec un compte réel. Aucun changement de production, aucun frais.

## 2. État de départ par domaine

| Domaine | Code V4.3 | Écart V5 / action |
|---|---|---|
| Entrée et navigation | `app/index.tsx`, `src/v4/Screens.tsx`, `src/v42/config.ts` | Renommage d'affichage stable, future catégorie Arcade, accès Boutique direct, vérifier Retour et modales. |
| Thèmes | `src/v43/appearance.ts`, `theme.tsx`, `native.tsx`, `src/v42/art.ts` | La palette globale existe, mais elle résout une liste de valeurs historiques et les textures dépendent des composants. Centraliser matériaux, contraste, textures simplifiées, transitions et variantes sur chaque écran, sans toucher aux moteurs. |
| Crystal Rush | `src/v4/engine.ts`, `config.ts`, `state.ts`, `Board.tsx`, `Machine.tsx` | Grille/groupes/gravité existent. Détection Scatter au maximum du spin actuellement, sans retrait physique ni retrigger Crystal ; passer à premier seuil valide, identifiants uniques, retrait puis animation et config versionnée. Multiplicateur du groupe calculé avant incrément en V4.3 ; choix à confirmer pour V5. |
| Ocean Rush | mêmes modules | Vague non physique et tirée au départ ; nouvelle vague liée à une chute avec un nouveau Scatter, boules physiques, unicité des collectes, cumul sur spins gagnants. |
| Crystal Fusion | `src/v43/games.ts`, `ExpansionGame.tsx`, `state.ts` | V4.3 trois phases et addition incluant ×1 ; base sans cases ni bonus. V5 demande ×1 neutre, 3×3, moteur Crystal complet et bonus. Les records V4.3 doivent continuer de se valider selon leur config d'origine. |
| Plinko | `src/v42/plinko.ts`, `Plinko.tsx`, `state.ts`, `config.ts` | Chemins et transactions individuels déjà présents, maintien existant. Limite initiale 5, max valide 8, intervalle 420 ms. Cible 300 ms, jusqu'à 50 selon matériel, série, 12/16 rangées. Pas de preuve de performance physique actuelle. |
| Sky Flight/Rocket Rise | `src/v43/games.ts`, `state.ts`, `ExpansionGame.tsx` | Parcours fixes V4.3 ; passer au moteur commun à multiplicateur continu et encaissement anticipé, avec état durable et règlement idempotent. Sur serveur, l'heure de réception fait foi ; hors ligne, l'horloge locale est modifiable et résultats non compétitifs. |
| Crazy Chicken | mêmes modules | Nouveau parcours manuel, résultat ×10 en fin, conditions à valider. |
| Boutique | `src/v4/Screens.tsx`, `src/v43/CosmeticPreview.tsx`, `src/v42/PackPreview.tsx` | Aperçus et acquisition déjà présents ; recherche, filtres, tri, compatibilité, achats et équipement à consolider. Les packs futurs viennent après stabilisation des 3 packs existants. |
| Audio | `src/v3/audio.ts`, `foreground.ts`, `tracks.ts` | Conserver 20 musiques originales existantes, ne pas régénérer. Tester interruptions système réelles et transitions thématiques. |
| Sauvegarde | profil, `src/v4/state.ts`, `src/v42/state.ts`, `src/v43/state.ts`, stores et dépôts locaux | Ajouter schéma V5 optionnel/versionné ; anciens résultats gardent leur mécanique et anciens bonus reprennent sans changement. Exactitude en centièmes BigInt, transaction unique par résultat, les phases d'animation ne conditionnent pas les résultats. |
| Backend | `backend/`, `src/v4/online.ts`, `OnlineScreens.tsx` | API compétitive séparée ; aucun résultat local accepté comme vérifié. Pour Flight/Rocket : créer manche et règlement côté serveur, délai serveur, transaction atomique, verrou joueur/manche, clé idempotente et configuration figée. Migrations additives, compatibilité API V4.3, tests permissions OAuth/MFA avant toute publication. |
| Qualité | `tests/`, `scripts/`, `docs/` | Tester moteur scénarios forcés, propriété, crash/reprise, en ligne simulé puis réel autorisé, E2E et rendu pour chaque thème et jeu. V5 n'est pas validée sur téléphone. |

## 3. Propositions d'équilibrage (en attente)

### 3.1 Symboles et base de calcul

Pour préserver l'économie et isoler les changements, garder initialement les fréquences de V4.3, les seuils de groupe et les paliers de taille. Le tableau indique un coefficient de base exprimé en points de base (1 point = 0,01 % de la mise de référence au premier seuil). Règle : mise en centièmes × points de base × coefficient de taille / 20 000, puis multiplier par les facteurs applicables et tronquer une seule fois à l'unité de centième au paiement du groupe (Ocean : total exact avant multiplication, arrondi à la fin).

| Crystal/Fusion (ordre) | Probabilité par symbole | Base actuelle Crystal | Crystal si facteurs après explosion | Fusion si facteurs avant explosion | Fusion si facteurs après explosion |
|---|---:|---:|---:|---:|---:|
| Rubis | 29,85 % | 300 | 44 | 90 | 21 |
| Saphir | 24,875 % | 480 | 70 | 144 | 33 |
| Émeraude | 15,92 % | 1 200 | 174 | 360 | 83 |
| Améthyste | 11,94 % | 1 800 | 261 | 540 | 124 |
| Topaze | 7,96 % | 6 000 | 870 | 1 800 | 414 |
| Diamant | 5,97 % | 12 000 | 1 740 | 3 600 | 828 |
| Opale | 1,99 % | 60 000 | 8 700 | 18 000 | 4 140 |
| Alexandrite | 0,995 % | 120 000 | 17 400 | 36 000 | 8 280 |
| Scatter | 0,5 % | 0 | 0 | 0 | 0 |

Paliers taille / coefficient (dernier seuil inférieur ou égal à la taille) : **5→2, 6→3, 7→5, 8→8, 9→12, 10→20, 12→36, 15→80, 20→200, 30→500, 40→1000**.

| Ocean | Probabilité individuelle | Base actuelle | Base proposée (vague physique) |
|---|---:|---:|---:|
| Quartz / Poisson | 21,78 % | 110 | 20 |
| Aigue-marine / Hippocampe | 19,8 % | 160 | 29 |
| Jade / Poulpe | 17,82 % | 320 | 58 |
| Citrine / Tortue | 15,84 % | 670 | 121 |
| Onyx / Requin | 13,86 % | 1600 | 288 |
| Nacre / Baleine | 9,9 % | 3200 | 576 |
| Scatter | 1 % | 0 | 0 |

Paliers Ocean : **8→2, 9→3, 10→4, 11→6, 12→10, 15→24, 20→60, 25→200**. Ces tables génèrent toutes les tailles de groupe possibles sans énumérer 45 lignes identiques. Les barèmes recalibrés après explosion (Crystal/Fusion) et Ocean ont été validés provisoirement le 30/12/2026 ; objectifs de comparaison approximatifs avec le retour observé V4.3, pas une garantie théorique. Les tables doivent être publiques et versionnées. Elles ne s'appliquent ni aux records existants ni aux bonus déjà engagés.

### 3.2 Crystal et Fusion — mécanique et probabilités d’orbes provisoires validées

- Scatters uniques réels, premier seuil simultané valide, supprimés pendant la cascade ; une seule attribution par spin. 3/4/5/6/7+ donnent 10/15/20/25/30 spins, y compris les prolongations. Multiplicateurs de position persistants pendant un bonus, reset au début de la session bonus et après sa fin, sauf décision contraire.
- Paiement **après** incrément : choix V5 validé par Julien le 30/12/2026, le groupe bénéficie du nouveau palier. Le barème doit être recalibré et validé après simulations. Variante avant (V4.3) conservée pour anciens bonus/records. Le retour monte de plus de cinq fois la mise si le barème reste inchangé dans la simulation brute.
- Fusion : un facteur sélectionné par phase parmi ×1 neutre (60 %), ×1,5 (20 %), ×2 (10 %), ×4 (10 %). Les 3 phases sont indépendantes ; somme des actifs, ×1 uniquement si tous neutres. La grille 3×3 montre le résultat du tirage et ne crée pas neuf tirages indépendants. Quatrième phase : facteur global × multiplicateur de cases × gain de base ; BigInt + unités fixes. Répéter les trois phases pour chaque spin gratuit. Les tables Fusion distinctes sont indispensables pour comparer avec V4.3, puisque la base contient maintenant les multiplicateurs de case et des bonus.

### 3.3 Ocean — mécanique et barème provisoire validés

- Proposition : une vague garantie par séquence de chute contenant au moins un *nouveau* Scatter visible. Une vague ne remplace jamais Scatter ou boule ; elle dépose 1/2/3 boules avec poids 60/30/10 %. Le prototype modélise le dépôt en remplaçant des gemmes ordinaires, collecte physique puis gravité ; si ce choix change, refaire les simulations. Les boules ne paient rien seules et aucun gain n'est multiplié rétroactivement.
- Poids de V4.3 par boule : ×2 70 %, ×5 20 %, ×10 7 %, ×25 2 %, ×50 0,8 %, ×100 0,15 %, ×250 0,04 %, ×500 0,009 %, ×1000 0,001 %. Seuil bonus normal 4+→15 ; bonus 3+→5 supplémentaires.

### 3.4 Sky Flight / Rocket Rise — proposition initiale (plafond ×50 rejeté)

- Proposition de loi commune visible avant lancement : probabilité d'atteindre un multiplicateur m entre 1 et 50 = floor(850000/m)/1 000 000. Ainsi 15 % de fin immédiate ; à ×2, 42,5 % d'atteinte ; à ×5, 17 % ; à ×10, 8,5 % ; à ×50, 1,7 %. Maximum technique ×50, règlement automatique à ce seuil s'il est atteint. À fin de manche avant encaissement, 0. À encaissement valide : mise × facteur courant exact. Aucune valeur réelle. Pas de stratégie optimale annoncée.
- Courbe proposée : chaque centième de multiplicateur est atteint à un instant calculé par une progression monotone. Pour un choix simple public, 1 + temps (secondes) × 0,5, durée maximale 98 s. Flight et Rocket peuvent partager cette évolution de facteur tout en ayant des décors originaux différents ; animations ne déterminent pas les calculs. Validation du rythme nécessaire. En ligne, serveur autoritaire et règlement selon l'heure de réception ; hors ligne, horloge monotone pour la session plus état durable, contraintes explicites en cas de redémarrage ou rollback. Pas de replay du score en ligne de parties hors ligne. Cette loi a été testée dans un prototype statistique, non dans un moteur de timing réel.

### 3.5 Crazy Chicken — proposition initiale statistique rejetée au profit de l’adresse réelle

- Ancienne proposition non retenue : 10 segments à 78 % de réussite chacun, tirages indépendants fixés au départ et enregistrés, bouton Continuer pour chaque segment. Contrôles tactiles visuels, pas d'influence secrète du geste. Réussite complète ×10, échec 0. Probabilité exacte 8,3357758 %, retour fictif mathématique 83,3577583 %. Aucune sortie anticipée ni débit de plus par étape. Si un mécanisme d'adresse est souhaité, le modèle et la simulation devront changer.

### 3.6 Plinko — option 12 et table validées

- 16 rangées par défaut, option 12 ; Bernoulli 50/50 à chaque obstacle, résultat visible impliquant le même chemin. Probabilités exactes par case `C(n,k)/2^n` où k est le nombre de déviations à droite. Table 16 existante inchangée : `[50,15,7,3,1.7,1.2,.8,.55,.4,.55,.8,1.2,1.7,3,7,15,50]`, retour exact 80,62133789 %. Table 12 proposée : `[25,8,3,1.6,.9,.45,.3,.45,.9,1.6,3,8,25]`, retour exact 78,68652344 %. La proposition brute `[30,10,5,2,1.2,.6,.4,.6,1.2,2,5,10,30]` donne 106,15234375 % et n'est pas retenue comme défaut recommandé.
- Intervalle 300 ms, maximum de 50 selon mesure réelle, réduction à 20 ou moins ; indépendance des billes et transaction durable par bille. Conserver le mode une bille au tap simple.

### 3.7 Jetons, boutique, roue, durées

Julien valide le maintien des mises, recharge gratuite de secours et entraînement hors ligne. Les prix et durées provisoires ont été confirmés dans la deuxième réponse.

- Solde initial 10 000 Jetons Prism, paliers 10/25/50/100/250/500/1000, limites 10–1000 (centièmes exacts), pas de remise à zéro des soldes actuels. Proposition : entraînement gratuit illimité séparé de l'économie et des classements ; recharge de secours 1000 jetons toutes les 24 h au plus, uniquement solde inférieur à 10. Les publicités restent désactivées ; aucune intégration avant validation de fournisseur et contrôles de confidentialité/âge. Pas de nouvelle dépense.
- Roue et cosmétiques existants : préserver les prix et les probabilités déjà approuvés ; aucun cosmétique n'influe sur les résultats. Packs actuels : 18 000 pour Volcanique et Enneigé, 25 000 pour Océan. Nouveaux packs après stabilisation ; proposer prix détaillés avant ajout.
- Propositions de durées ajustables : chute 500 ms (inchangée), mise en évidence 250 ms, explosion 250 ms, vague 600 ms, phases Fusion 550 ms chacune, Plinko par défaut 2250 ms (inchangé), Chicken par segment 650 ms, fondu de thème 180 ms, respecter l'animation réduite. Les résultats ne dépendent jamais de ces durées.

## 4. Simulations préliminaires isolées

Reproduire à partir de la racine :

```sh
node --experimental-transform-types scripts/simulate-v5-proposals.ts 100000 20261230
node --experimental-transform-types scripts/simulate-v5-proposals.ts 100000 20261230 --adjusted
```

Les sorties JSONL sont conservées dans `docs/v5/`. Une graine distincte par alternative ; même graine sur l'alternative brute et ajustée. 100 000 tours payants par scénario de cascade, avec tous les tours gratuits associés ; 100 jetons par tour payant. Retours bruts = total versé / total misé. Échantillon de Monte Carlo à variance élevée (cas extrêmes et bonus rares). Ne pas assimiler à un RTP théorique certifié ni à l'équilibrage définitif. Les guards interrompent une simulation pathologique et comptent les abandons ; toute observation avec abandon exige une revue. Les timings sont ceux du simulateur ici, pas ceux d'un téléphone. Les modèles statistiques Flight/Rocket, Chicken et Plinko n'exercent pas encore des interfaces, règlements ou animations. 

| Alternative | Retour brut avec ancien barème | Retour observé avec proposition | Fréquence bonus (ajustée) | Abandons |
|---|---:|---:|---:|---:|
| crystal-before | 81.80 % | 81.80 % | 0.307 % | 0 |
| crystal-after | 566.66 % | 82.80 % | 0.317 % | 0 |
| fusion-before | 273.73 % | 82.12 % | 0.317 % | 0 |
| fusion-after | 1185.32 % | 82.27 % | 0.276 % | 0 |
| ocean-physical | 445.82 % | 80.42 % | 0.710 % | 0 |

Valeurs historiques V4.3 comparables : Crystal 83,73 %, Ocean 78,74 % (simulations historiques 100 000 tours payants, graines différentes). Ne pas assimiler des moyennes d’échantillons stochastiques à des identités mathématiques. Les résultats ajustés Flight/Rocket et Chicken, de même que Plinko 12/16, figurent dans les fichiers JSONL.

## 5. Ordre de livraison et critères

1. Audit et référence : tests automatiques V4.3 réussis, recompilation et signature vérifiées.
2. Thème global et navigation : premier incrément sans modification des chances ; contrastes, styles et performance ; validation visuelle progressive.
3. Scatters et moteur cascades V5 : versionner les contrats ; tests de seuils, identifiants, vrais mouvements et migration.
4. Crystal et Ocean : décider barèmes, rejouer simulations indépendantes.
5. Fusion ; 6. Plinko ; 7. Flight/Rocket ; 8. Chicken : un moteur isolé et un lot de tests par fonctionnalité.
9. Boutique et aperçus ; 10. victoires ; 11. comptes et classements ; 12. administration et sync ; 13. charge/qualité, E2E, compilation signée et vérifiée.

Le nom **Prism_Nexus_v0.5.0.apk** est réservé à la version réellement terminée et vérifiée ; aucun APK V4.3 renommé en V5.

## Décisions du 30/12/2026

- Validé : multiplicateur Crystal après explosion ; Ocean vague garantie et boules physiques remplaçant seulement les gemmes ordinaires ; Fusion ×1 neutre et 3 facteurs indépendants, 3×3, bonus physiques, probabilités provisoires ; économie préservée avec secours gratuit et entraînement.
- À préciser : loi/limites du vol continu (choix initial refusé), Chicken avec habileté réelle (probabilités indépendantes initiales refusées), barèmes de gains recalibrés, option Plinko 12 et durées. N’activer aucune configuration de production à ce stade.

## Décisions complémentaires validées le 30/12/2026

- Flight et Rocket : aucun plafond de gain configuré, P(atteindre ×m) ≈ 0,85/m. Le moteur utilise un tirage uniforme 64 bits non nul, facteur maximal représentable de 15 679 732 462 653 118 873,60 (borne technique publique, pas une limite de gain administrateur). Doublement continu par interpolation exacte sur périodes de 12 secondes, choix technique de l’implémentation intermédiaire, à affiner sur appareil.
- Crazy Chicken : dix segments, véritables obstacles et fenêtre de timing visible et progressivement plus étroite ; pas de hasard caché, échec = fin sans gain, réussite ×10. Mode entraînement indépendant. Les impressions de difficulté nécessitent des tests humains, et aucun retour théorique fixe n’existe.
- Barèmes Crystal après explosion, Fusion après explosion et Ocean recalibrés : adoptés provisoirement, fréquences inchangées.
- Plinko : 16 par défaut, option 12, table et cadence 300 ms validées.
- Prix existants, durées proposées validés provisoirement ; nouveau panier de packs non publié.

### Vérification indépendante du moteur réel

`docs/v5/engine-simulation-seed20270101.jsonl` : deuxième série (100 000 tours payants chacun, moteur réel et autres graines, bonus inclus) donne Crystal 61,56 %, Fusion 92,07 %, Ocean 78,01 %. Aucun abandon. Écarts sensibles avec la simulation de proposition, notamment Crystal/Fusion à longue traîne. Une estimation de 100 000 tours ne suffit pas à certifier le retour ; poursuivre les mesures avant une publication finale. Aucune modification secrète des barèmes en fonction des résultats.

`docs/v5/journey-simulation-seed20270101.jsonl` : 100 000 tirages du moteur réel par vol ; Sky Flight 42,466 % et Rocket Rise 42,822 % atteignent ×2 (42,5 % théorique). Chicken : 100 000 parcours synthétiques par profil de test (timing idéal, jitter ±150 ms, ±350 ms), non représentatifs de joueurs ; ni taux de rentabilité ni optimisation des dépenses.
