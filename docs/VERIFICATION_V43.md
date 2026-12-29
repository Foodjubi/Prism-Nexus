# Rapport de vérification — Prism Nexus 0.4.3
Date : 30 décembre 2026. Vérification sur environnement Linux automatisé ; aucune manipulation sur un téléphone physique.
 
## Tests exécutés
- 62 tests de référence V4.2 : réussis avant modification.
- 73 tests unitaires, d’intégration simulée et de propriétés : 73 réussis, 0 échec. Contrats Fusion, étapes, Scatters, migration, transactions et récupération, Plinko, CORS, rôle/MFA, autorité serveur simulée.
- TypeScript strict : vérification réussie.
- Export Expo Web/PWA : produit et ressources hors ligne mises en cache.
- E2E V4.3 initial : réussi. Quatre nouveaux jeux et résultats transactionnels, Plinko maintien/relâchement, 21 aperçus sans débit, achat/équipement des trois thèmes, préférence persistante, navigation et mode hors ligne, 360×740, 390×844, 412×915 et 768×1024. Captures inspectées visuellement ; correction du contraste Océan.
- Simulations reproductibles : 400 000 tours (100 000 par nouveau jeu), graine 20261230 ; données et résultats dans simulation-v43.jsonl et MECANIQUES_V43.md.
 
## Serveur
Le projet Supabase existant a été trouvé actif, migrations V4.2 et Edge Function existantes ; tables joueurs/parties initialement vides. Les nouvelles routes sont testées avec mocks et ne sont pas publiées en production sans autorisation explicite. L’authentification Google, Owner et TOTP, l’émission effective de jetons, les permissions réelles, la vérification des scores en ligne et les sauvegardes horaires ne sont pas validés en direct. Aucun frais engagé. Les fonctions hors ligne n’attendent pas le serveur.
 
## Limites
- Pas de mesure réelle 60/120 FPS, test matériel Samsung, émulateur Android ou test iOS. Le rendu Web est une vérification complémentaire, pas une preuve du comportement système Android.
- Retour physique et geste Android doivent être confirmés sur appareil (BackHandler et Modal implémentés).
- Animations 3D précalculées, pas de physique 3D complète ni contacts entre billes qui modifieraient les résultats.
- Les réglages avancés du panneau utilisent le JSON validé ; pas d’éditeur graphique spécialisé pour toutes les propriétés ni d’upload de nouvelles textures à distance.
- Les écrans anciens de sauvegarde et le chargement avant lecture du thème restent limités ; certains accents de jeu et illustrations sont intentionnellement distincts.
- Jeu hors ligne local, aucune admissibilité au classement. Pas de garantie de retour.
