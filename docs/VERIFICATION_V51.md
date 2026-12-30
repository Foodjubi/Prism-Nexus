# Prism Nexus 0.5.1 — vérification
Date : 30 décembre 2026. Version Android 0.5.1 (code 9), package fr.foodjubi.prismnexus. Tous les crédits sont fictifs.

## Tests automatisés
- TypeScript strict : `npm run typecheck` réussi.
- `npm test` : 93 tests réussis, aucune erreur. Les huit tests de backend V4 ont quitté cette branche avec le backend archivé. Les neuf tests V5.1 couvrent la migration, validation locale, séparation des nouvelles apparitions Ocean / collecte unique des balles, vague différée, étapes du poulet, clic répété, échec/entraînement, reprise de vol et paramètres épinglés, roue, Plinko, permissions. Le test de gain Ocean vérifie l'absence de groupe (plutôt que le gain de base arrondi à zéro), car l'arrondi monétaire n'est appliqué qu'après multiplication.
- Les tests V5 d'origine couvrent notamment les Scatters physiques, les identités de chute, les grands nombres, les bonus, la multiplication exacte et la recharge de secours.
- PWA : export et précache local de 183 ressources. Test navigateur Chromium, environnement isolé, réseau désactivé avant les parties : trois machines de cascades, entraînement sans transaction, Plinko maintenu (série), deux vols avec encaissement, dix étapes Chicken, roue, profils/administration locale, navigation, aperçu de packs. Le navigateur a été rechargé hors ligne. Résultats déterministes injectés uniquement dans le processus de test.
- Dimensions testées : 390×844, 360×740, 412×915, 768×1024, présence de pièces Prism, inspection des captures. Les aperçus Volcanique, Enneigé et Océan utilisent les vrais thèmes et ne débitent pas le profil.
- Les réglages de vol sont persistés par manche ; les bonus de cas/multiplicateurs et le portefeuille sont enregistrés avant les séquences visuelles, les étapes de la route avant leur animation.

## Simulation mathématique (100 000 tours payants par machine, bonus inclus)
| Machine | Graine | Tours gratuits | Retour observé | Tours positifs | Annulations |
|---|---:|---:|---:|---:|---:|
| Crystal Rush | 20261230 | 3 220 | 59,85 % | 13,64 % | 0 |
| Crystal Fusion | 20261231 | 3 485 | 87,39 % | 17,12 % | 0 |
| Ocean Rush | 20261232 | 16 770 | 80,20 % | 10,80 % | 0 |

Rapport brut : `docs/v51/simulation-100000.jsonl`. Retour empirique, non théorique ; ces jeux utilisent des multiplicateurs potentiellement très grands et nécessitent plusieurs graines pour estimer leur moyenne de manière stable. Les barèmes de Crystal/Fusion ne changent pas. Ocean : 100 000 tours avant recalibrage à 323,07 % de retour observé. Après ajustement provisoire des bases, à graine identique, 80,20 %. Probabilités, multiplicateurs, décisions de jeu et bonus sont inchangés par cet ajustement. Les décisions provisoires sont explicites, disponibles dans l'administration locale. La simulation ne garantit pas de futurs gains.

## Confidentialité et limitations
- Aucun module Supabase actif, aucune URL de projet/clé Supabase injectée dans les bundles contrôlés. Aucune opération effectuée sur le projet distant. Archive Git conservée.
- Le mode admin n'est pas une authentification sécurisée ; profil de test séparé, indépendant des résultats personnels.
- Les rendus des gemmes et véhicules sont des sprites 3D pré-calculés, les environnements sont des couches 2D ; pas de rendu 3D en temps réel.
- Aucun smartphone/emulateur Android connecté à l'environnement. Les tests réseau désactivé ont été réalisés sur Web, pas en mode avion sur un Galaxy S25 FE physique. Le APK est vérifié statiquement (manifest, signature et archive), pas exécuté sur appareil. Objectif 120 FPS maintenu mais non mesuré sur appareil. Audio en arrière-plan géré par AppState et politique audio native ; interruption système réelle à confirmer sur appareil.
- Les pièces Prism sont intégrées aux champs monétaires principaux et à l'en-tête (certains libellés de règles ou montants directement édités en JSON restent textuels).
- Signature de développement conservée ; ne pas confondre avec signature officielle de production Google Play. Prévoir export JSON avant mise à jour. iOS non compilé.

## APK final vérifié
- Gradle `assembleRelease --offline -PreactNativeArchitectures=arm64-v8a` : BUILD SUCCESSFUL (401 tâches, 32 exécutées, 369 à jour).
- Archive ZIP vérifiée sans erreur ; signature APK v2 valide, RSA 2048, certificat de développement SHA-256 `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`, identique à V5 alpha.
- SHA-256 du fichier : `896f4d358c1873acd8e3e1286db46526218d9457dff0377d7a5160833b65be49`.
- Android 7+, API cible 36, ARM64. Taille : environ 45 Mo.
- Le manifeste fusionné ne contient ni INTERNET, ni ACCESS_NETWORK_STATE, ni RECORD_AUDIO, ni permission de superposition ou d'accès externe au stockage. Les permissions audio/vibration et service média héritées restent présentes.
- Résultat E2E final : `V5.1 offline E2E OK` (y compris les aperçus Enneigé, Océan et le changement de profil local). 43 captures produites ; les planches de thèmes ont été inspectées visuellement.
