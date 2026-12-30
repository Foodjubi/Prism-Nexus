# Prism Nexus — V0.5.1 Offline Edition
**Foodjubi · Jeux arcade originaux · Jetons Prism exclusivement fictifs.**

Application React Native/Expo Android ARM64, également exportable en Web/PWA.
Sept jeux : Crystal Rush, Ocean Rush, Crystal Fusion, Plinko, Sky Flight, Rocket Rise et Crazy Chicken. Roue quotidienne, collection, boutique, thèmes globaux Standard, Volcanique, Enneigé, Océan, vingt musiques instrumentales locales et sauvegardes JSON. Aucun dépôt, retrait, achat réel, publicité, compte distant ou synchronisation.

## Installation Android
Ouvrir l'APK sur Android ARM64 (Android 7+, API cible 36), en autorisant l'installation depuis cette source. **Exporter d'abord votre sauvegarde JSON** dans Profil → Paramètres et sauvegarde. Ne pas désinstaller l'ancienne application : identifiant natif `fr.foodjubi.prismnexus` et signature de développement conservés si l'ancien APK utilisait la même clé. Les anciens APK WebView avec identifiant différent nécessitent un export/import. Ce fichier n'est pas signé avec une clé officielle Play Store.

## Développement
Node 22.18+ ou 24, npm, JDK 17, Android SDK/Build Tools 36.0.0, NDK 27.1.12297006.
```bash
npm ci
npm run typecheck
npm test
npm run build:web
# Avec Chromium installé, ou Chromium fourni pour Linux :
SERVER_CHROMIUM=1 npm run test:e2e:v51
npm run simulate:v51 -- 100000 20261230
npm run build:apk
```
APK : `android/app/build/outputs/apk/release/app-release.apk`. Pour compiler sur Windows, utiliser `gradlew.bat`. La configuration signe en clé debug : générer `android/app/debug.keystore` si absente ; une autre clé exige une nouvelle installation après sauvegarde. Ne jamais publier les clés privées.
```bash
keytool -genkeypair -v -keystore android/app/debug.keystore -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
```
iOS : macOS/Xcode requis, non compilé. Web : le premier chargement doit télécharger les ressources locales ; le service worker les met ensuite en cache pour le mode hors ligne.

## Profil et administration
Profil créé automatiquement au démarrage. Les sauvegardes personnelles et de test utilisent deux espaces distincts (SQLite Android / stockage navigateur). Profil → Administration locale : configuration JSON validée par rubrique, révision, réinitialisation de brouillon, activation/désactivation de la zone de test. L'indicateur ∞ correspond à une réserve de test automatiquement rechargée, pas à un nombre non fini ; aucun transfert de jetons, d'achats ou de résultats de test vers le joueur. L'application d'une configuration de test au profil personnel exige confirmation. Ce mode est **local et non authentifié**. Les records sont personnels, sur l'historique conservé. Les profils personnels peuvent exporter/importer leur propre JSON ; les sauvegardes administrateur ne remplacent pas les sauvegardes personnelles.

## Architecture
- `src/v5/cascades.ts` : physique discrète, identités des objets, mouvements, séparation explicite des séquences Ocean.
- `src/v5/journey.ts` : parcours, loi de vol, transactions exactes, paramètres de manche épinglés.
- `src/v51/config.ts` : schéma local, validation, versionnage, migration.
- `src/stores/player.ts`, `src/database` : portefeuille, sauvegarde et isolation du profil administratif.
- `src/v51/JourneyScene.tsx`, `assets/v51` : environnements, parallaxe, trajectoire et rendus 3D pré-calculés originaux.
- `src/v43`, `src/v42`, `src/v4` : composants thématisés, Plinko, boutique, machines, sauvegardes.

## Online archivé
La branche Git `archive/v5-online` conserve le code de la version V5 antérieure (client d'authentification, API et migrations Supabase, panneau web). Sur la branche hors ligne, ces modules actifs ont été retirés. Aucune opération Supabase ni suppression de données distante. Les permissions INTERNET et ACCESS_NETWORK_STATE sont retirées dans le manifeste Android release. Le mode administrateur local ne doit jamais être repris comme preuve d'identité côté serveur.

## Documentation
- [Décisions et mécaniques V5.1](docs/MECANIQUES_V51.md)
- [Rapport de vérification](docs/VERIFICATION_V51.md)
- [Changelog](CHANGELOG.md)
