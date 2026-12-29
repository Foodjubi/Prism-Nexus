# Prism Nexus 0.4.3 — mécaniques et décisions
30 décembre 2026 · Foodjubi · monnaie virtuelle exclusivement.
 
## Fusion
Trois phases de facteurs indépendantes, chacune identiquement pondérée par défaut.
| Facteur | Probabilité |
|---|---:|
| ×1 | 60 % |
| ×1,5 | 20 % |
| ×2 | 10 % |
| ×3 | 5 % |
| ×4 | 3 % |
| ×5 | 1,5 % |
| ×8 | 0,5 % |
Les facteurs s’additionnent : 1,5 + 2 + 4 = 7,5. Phase 4 : moteur Crystal Rush en gains de base uniquement. Les Scatters occupent des cases et bloquent les groupes, mais ne déclenchent pas de bonus autonome dans Fusion. Le gain total est la base multipliée une seule fois par le cumul. Les fractions sont calculées par BigInt en centièmes de crédit, puis tronquées au centième inférieur. Les phases de facteurs sont des tirages pondérés animés par des chutes (pas un second moteur de groupes). Configuration indépendante de Crystal Rush, avec grille 7×7 par défaut, modifiable. Aucun multiplicateur caché. 
   
## Parcours originaux (règles validées)
| Jeu | Étapes | Réussite / étape | Récompense si toutes réussies | Probabilité exacte de réussite (arrondie) |
|---|---:|---:|---:|---:|
| Sky Flight | 5 | 83 % | ×2 | 39,3904 % |
| Rocket Rise | 6 | 81 % | ×3 | 28,2430 % |
| Chicken Wheel | 8 | 87 % | ×2,5 | 32,8212 % |
Échec à la première étape ratée : 0 crédit de récompense. Aucun retrait anticipé et aucun contrôle de trajectoire qui modifierait les résultats. Le résultat est calculé puis écrit atomiquement avant l’animation. Avion, fusée et poulet sont des modèles 3D originaux rendus en sprites ; déplacement, rotation et rebonds visuels sont accélérés par le moteur d’animation lorsque possible. Les décors évoluent avec les étapes et la palette. Pas de modèle squelettique 3D temps réel.
   
## Crystal Rush et Plinko
Scatters : maximum de symboles physiques simultanés (nombre observé sur grille initiale et après chacune des chutes). Les mêmes Scatters conservés physiquement ne s’accumulent pas au fil des frames. Seuils existants inchangés : 3/4/5/6/7+ → 10/15/20/25/30 spins gratuits. Les bonus des autres machines conservent leurs propres règles.
Plinko : 16 rangées/17 cases. Appui simple = une bille. Appui prolongé = cadence 420 ms, maximum 5 trajectoires en même temps par défaut ; réglables via catalogue. Relâchement, sortie de page, arrière-plan et solde insuffisant bloquent les nouveaux départs. Chaque bille est déterminée et enregistrée avant sa chute. Les trajectoires individuelles sont cohérentes avec les rebonds et les cases ; il n’y a pas de collision bille-bille qui pourrait changer un résultat fixé.
   
## Thèmes, boutique, navigation
Palettes et matériaux centralisés, composants communs adaptés, fonds et jeux colorés en fonction du thème. Les gemmes, illustrations et assets de jeu conservent leurs couleurs distinctives. Aperçu temporaire indépendant de l’équipement enregistré. Les 21 produits ont une page de présentation. Achat et équipement n’influencent jamais les poids ou gains. Préférence liste/carrousel enregistrée. Retour traite les fenêtres (Modal native), l’aperçu, puis la pile de navigation et demande confirmation à l’accueil.
   
## Configurations et stockage
Le catalogue V4.2 est migré sans écraser les réglages existants et sans changer ni fusionner les soldes. Les nouveaux jeux ont chacun 50 entrées d’historique, statistiques cumulées, transactions et classement vérifié prévu côté serveur. Les paramètres de phases, probabilités, récompenses, durée, grille, contenu des thèmes, prix et catalogue sont validés ; publication versionnée et restauration passent par le serveur. Les réglages avancés sont édités en JSON (pas tous sous forme de contrôles graphiques spécialisés). Les illustrations sont des fichiers intégrés : ajouter une texture non incluse exige un nouvel asset/build. Une partie hors ligne n’est jamais compétitive. 
   
## Simulation (100 000 tours/jeu, graine 20261230)
Valeurs de retour brut (récompenses/mises) et fréquence du résultat net positif, sans déduire une garantie pour un tour.
| Jeu | Retour observé | Retour théorique | Net positif observé |
|---|---:|---:|---:|
| Fusion | 81,2964 % | non calculé | 25,070 % |
| Sky Flight | 79,2060 % | 78,7808 % | 39,603 % |
| Rocket Rise | 85,2000 % | 84,7289 % | 28,400 % |
| Chicken Wheel | 81,9875 % | 82,0529 % | 32,795 % |
Les valeurs de Fusion sont provisoires validées pour simulation ; aucun ajustement caché. Données reproductibles : `npm run simulate:v43 -- 100000 20261230`, voir `simulation-v43.jsonl`. 
