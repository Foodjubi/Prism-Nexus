# Rapport de vérification — Prism Nexus 0.4.3
Date : 30 décembre 2026. Vérification sur environnement Linux automatisé ; aucune manipulation sur un téléphone physique.
 
## Tests exécutés
- 62 tests de référence V4.2 : réussis avant modification.
- 73 tests unitaires, d’intégration simulée et de propriétés : 73 réussis, 0 échec. Contrats Fusion, étapes, Scatters, migration, transactions et récupération, Plinko, CORS, rôle/MFA, autorité serveur simulée.
- TypeScript strict : vérification réussie.
- Export Expo Web/PWA : produit et ressources hors ligne mises en cache.
- E2E V4.3 initial et final : réussis. Le second passage intermédiaire a révélé une course dans le test lui-même (le popup de victoire était encore ouvert) ; la suite attend désormais la fin réelle et ferme le popup avant navigation. Le dernier passage a validé également Retour (Escape Web), arrêt des nouveaux lancements en arrière-plan et résultat positif avec popup. Quatre nouveaux jeux et résultats transactionnels, Plinko maintien/relâchement, 21 aperçus sans débit, achat/équipement des trois thèmes, préférence persistante, navigation et mode hors ligne, 360×740, 390×844, 412×915 et 768×1024. Captures inspectées visuellement ; correction du contraste Océan.
- Simulations reproductibles : 400 000 tours (100 000 par nouveau jeu), graine 20261230 ; données et résultats dans simulation-v43.jsonl et MECANIQUES_V43.md.
 
- Régressions V4 et V4.2 sur le dernier export : réussies, avec tests d’audio, reprise, bonus, roue, Plinko, packs et trois jeux hors ligne.

## APK
Gradle assembleRelease hors ligne : BUILD SUCCESSFUL (9 min 10 s). APK 44 689 301 octets, package fr.foodjubi.prismnexus, versionName 0.4.3, versionCode 7, min SDK 24, target SDK 36, arm64-v8a. Signature APK v2 vérifiée, clé RSA 2048 de développement identique à V4.2. Archive ZIP sans erreurs. SHA-256 APK : `1f972b679cdca55496cb5238508016309ea7b242b00ee2a8560d4e0381320027`. Certificat SHA-256 : `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`. Aucun secret administratif ni keystore ajouté à Git. Le build inclut seulement URL et clé publique Supabase.

## Serveur
Le projet Supabase existant a été trouvé actif, migrations V4.2 et Edge Function existantes ; tables joueurs/parties initialement vides. Les nouvelles routes sont testées avec mocks. Après autorisation explicite, Edge Function déployée en version 2 ACTIVE, JWT obligatoire ; sources exécutables récupérées et comparées à la source locale. Configuration 4.3.0-1 active, 4.2.0-1 conservée et audit release-v43 id 1 vérifié. Au contrôle DB : 8 entrées catalogue, 3 phases, Plinko 16 rangées, 0 compte joueur, 0 rôle. Advisor sécurité : une information relative à 14 tables avec RLS sans politique publique, intentionnellement réservées à l’API service-role. Aucun avertissement ou erreur dans ce contrôle. L’authentification Google, Owner et TOTP, l’émission effective de jetons, les permissions réelles, la vérification des scores en ligne et les sauvegardes horaires ne sont pas validés en direct. Aucun frais engagé. Les fonctions hors ligne n’attendent pas le serveur.
 
## Limites
- Pas de mesure réelle 60/120 FPS, test matériel Samsung, émulateur Android ou test iOS. Le rendu Web est une vérification complémentaire, pas une preuve du comportement système Android.
- Retour physique et geste Android doivent être confirmés sur appareil (BackHandler et Modal implémentés).
- Animations 3D précalculées, pas de physique 3D complète ni contacts entre billes qui modifieraient les résultats.
- Les réglages avancés du panneau utilisent le JSON validé ; pas d’éditeur graphique spécialisé pour toutes les propriétés ni d’upload de nouvelles textures à distance.
- Les écrans anciens de sauvegarde et le chargement avant lecture du thème restent limités ; certains accents de jeu et illustrations sont intentionnellement distincts.
- Jeu hors ligne local, aucune admissibilité au classement. Pas de garantie de retour.
