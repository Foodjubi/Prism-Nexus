# Rapport de tests — Prism Nexus 0.3.0
Date : 29 décembre 2026. Plateforme de compilation Linux, Expo SDK 54 / React Native 0.81.5, TypeScript strict, JDK 17, Android SDK 36.

## Résultats
- TypeScript : `npm run typecheck` réussi.
- Tests Node : **36 réussis, 0 échec**, dont 9 nouveaux tests V3 et 27 tests de régression. Grille 7×7, huit cristaux + Scatter, composantes 4 refusées / 5 acceptées, diagonale refusée, groupes simultanés, identités de gravité, cascades successives, multiplicateur 2^89, Scatters 0–8, migration V2, tours gratuits sans débit, statistiques, 200 transactions V3 et 300 transactions historiques vérifiées.
- Export Web/PWA réussi ; 63 ressources de précache. E2E Chromium avec fixture contrôlée : 49 symboles, 3 Scatters donnant 10 tours gratuits, 1 cascade, transaction unique, historique, collection, playlist 20 pistes, persistance, pause audio sur signal d'arrière-plan, aucun média en lecture après le signal, rechargement hors ligne, quatre onglets, 360×740, 390×844, 412×915, 768×1024 sans débordement horizontal. Aucun événement pageerror dans le test final.
- Les 20 MP3 musicaux sont uniques (SHA-256), 27 MP3 de production (20 + 7 sons). Durées musicales de 16,0 à 24,1 s, total 392,4 s, codecs MP3 valides ; fichiers audio compressés. Les prises audio sont des miniatures segmentées à partir de compositions génératives originales, pas 20 chansons de plusieurs minutes.
- La simulation sur 2 × 20 000 tours payants agrégés avec tours gratuits a produit des retours empiriques 77,5602 % et 78,9642 %, sans tour annulé. Valeurs non théoriques, ne prédisent pas un tour.
- Captures inspectées des quatre écrans, au format mobile et tablette ; ajustement de la taille de grille et des commandes après premier contrôle.
- Mesure Web headless (viewport 390×844, cascade contrôlée, 3 s) : 164 intervalles, moyenne 20,93 ms, médiane 16,70 ms, p95 33,40 ms, environ 47,77 FPS effectifs dans cet environnement virtualisé, 10 intervalles >33,4 ms. Cette mesure n'est pas celle du Samsung et ne démontre ni 60 ni 120 FPS en natif. Reproduction : `SERVER_CHROMIUM=1 node scripts/perf-v3.mjs`.
- Android React Native : `assembleRelease` réussi avec lintVitalRelease ; APK ARM64 (42 020 226 octets), package fr.foodjubi.prismnexus, API min 24 / cible 36, version code 3. Contient le bundle Hermes et 19 bibliothèques ARM64. Le cache incrémental Android conserve sept anciens MP3 non référencés ; ils ne sont pas utilisés par la playlist V3. Les sources propres ne les contiennent pas.
- APK WebView migration : package fr.foodjubi.prismnexus.offline, API min 24 / cible 34, version code 3, 27 MP3, même signature que V0.2.0 Offline. L'origine de sauvegarde WebView est conservée.
- Les deux APK ont une signature APK v2 valide avec certificat de développement, intégrité ZIP/CRC vérifiée ; les deux identifiants de package et l'activité de lancement sont vérifiés. Aucune clé de publication personnelle intégrée.
- SHA-256 natif : 4699b298e0c1b5c050f935ac0a24062b36e4694f321e1f9cb1dab50888093b45
- SHA-256 migration : 90d4a2c49023cff8da08a66ae6e31a863a0316637deb717a0160c416baec0889

## Vérifications physiques encore nécessaires
L'environnement n'offre pas d'appareil Android/iOS réel ni de virtualisation KVM pour exécuter un émulateur Android. L'installation et le démarrage effectifs, le verrouillage, les interruption d'appel, la latence audio, le stockage SQLite réel et les FPS sur Samsung n'ont donc pas été mesurés. Les tests Web et la compilation native ne remplacent pas ces contrôles.
