# Prism Nexus — rapport de validation 0.5.0-alpha.1

Date : 30 décembre 2026. Auteur du projet : Foodjubi. Incrément de test, non destiné à remplacer la V5 finale.

## Référence et construction

- Référence locale V4.3 : commit 5d95041. 73 tests réussis, typecheck OK, recompilation Android comparée au binaire précédent.
- Développement : branche feature/v0.5.0, moteur alpha local : commit 46c880b ; équivalent GitHub 5ef0a1ecd6d6529302dfbaed89ac7efc8b0ad705 (arbres identiques).
- Version Android 0.5.0-alpha.1, versionCode 8, package fr.foodjubi.prismnexus, ARM64-v8a, SDK min 24 / cible 36.
- Gradle assembleRelease hors ligne : BUILD SUCCESSFUL, 401 tâches (41 exécutées, 360 à jour).
- Signature v2 vérifiée avec apksigner, certificat Android Debug identique à V4.3 : SHA-256 fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c. Ce n'est pas une signature de distribution Play Store.
- Test de l'archive APK : aucune erreur. Taille : 44 748 601 octets. SHA-256 : 4294f5e380034cd9a57bbe43ffa711f2d51c7f51220b6cfd84de0ffe92051454.
- Aucun appareil connecté à ADB. Ni installation physique ni mesure native des FPS, de la consommation ou du verrouillage audio n'ont été réalisées.

## Tests

- `npm run typecheck` : réussi.
- `npm run test` : 92 tests réussis, zéro échec, zéro ignoré.
- Export Web Expo réussi. `node scripts/pwa.mjs` produit le manifest/cache de 130 assets hors ligne.
- Parcours Chromium : trois machines physiques, entraînement sans transaction, Plinko 12/16 et série en appui long, encaissement des deux vols, saut réel et échec Chicken, boutique, aperçu Volcanique, historique Fusion : réussis lors du test du moteur final.
- Les premiers tests complets ont échoué sur un délai trop court pour plusieurs transactions Plinko. Test isolé : 6 billes en série, puis test intégré avec attente du règlement : 2 billes, réussi. L'étape offline initiale échouait car l'export Expo seul ne génère pas le service worker ; l'étape PWA du projet est nécessaire.
- Dernière exécution avec préparation PWA : **V5 alpha local E2E OK**. Rechargement sans réseau, ouverture des sept jeux et de la roue ; aucun débordement horizontal détecté dans le parcours aux formats 390×844, 360×740, 412×915 et 768×1024, aucune erreur JavaScript. Les tests de parties sont réalisés avant le passage hors ligne ; les moteurs locaux ne requièrent pas de serveur.
- Test visuel : 25 captures de la version Web, non des vues natives Android, et inspection des écrans principaux et de l'aperçu Volcanique. Graphismes 2D et ressources existantes ; les finitions AAA et plusieurs cas de mise en page restent à améliorer.

## Simulations et règles

| Jeu / méthode | Premier échantillon de 100 000 tours payants | Deuxième échantillon (moteur réel, autres graines) |
|---|---:|---:|
| Crystal Rush | 82,80 % | 61,56 % |
| Crystal Fusion | 82,27 % | 92,07 % |
| Ocean Rush | 80,42 % | 78,01 % |

Les tours gratuits associés sont compris. Aucun abandon sur la seconde série. Ce sont des estimations et non des retours théoriques certifiés ; les barèmes sont provisoires et exigent davantage de mesures avant publication définitive. Plinko : retour exact brut 80,6213 % à 16 rangées, 78,6865 % à 12. Sky Flight et Rocket Rise : 100 000 tirages chacun, 42,466 % et 42,822 % atteignent ×2 contre 42,5 % théorique. Crazy Chicken : exercice d'habileté ; pas de retour fixe applicable aux joueurs.

## Limitations et suite

- L'incrément permet de tester les sept jeux locaux, la roue et les thèmes existants. Aucun achat en argent réel, aucune publicité.
- Les anciennes sauvegardes peuvent être chargées par les modèles compatibles ; la migration sur un appareil réel n'a pas été vérifiée. Export recommandé avant mise à jour ; ne pas supposer qu'un retour vers une version antérieure est sans risque.
- Aucun nouveau déploiement Supabase et aucune modification de production V4.3. Les fonctionnalités compétitives précédentes restent sur leur version V4.3. Les nouveaux jeux ne versent pas de score V5 sur le serveur. Les migrations, l'administration distante V5, les tests Google/MFA/Owner et la sécurité compétitive V5 restent à faire (voir REPRISE_SERVEUR.md).
- Pas de nouveaux packs AAA, de rendu 3D photoréaliste ni de validation complète des traductions/accessibilité. Les ressources et musiques existantes restent disponibles. Les tests de performance native, audio sur appareil, migration physique et tests de charge backend sont encore requis.

Ne pas publier ou renommer cet APK comme Prism Nexus 0.5.0 définitif.
