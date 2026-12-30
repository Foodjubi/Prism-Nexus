# Prism Nexus — V0.4.3
**Foodjubi · Jeux arcade originaux · Crédits exclusivement fictifs.**

Application React Native/Expo Android ARM64, également exportable en Web/PWA.
Sept jeux dans le catalogue Machines / Événements / Tables : **Crystal Rush** (7×7, groupes orthogonaux, multiplicateurs de positions) et **Abyssal Surge** (6×5, huit symboles dispersés, vagues), **Plinko** (16 rangées, 17 cases et lancement continu), **Prism Fusion**, **Sky Flight**, **Rocket Rise** et **Chicken Wheel**. Les trois thèmes sont globaux et prévisualisables gratuitement ; boutique en liste ou carrousel. Roue quotidienne, cosmétiques, thème Océan, packs Volcanique et Enneigé, historique, collection, statistiques, profil invité, réglages audio et sauvegardes hors ligne. Aucun dépôt, retrait, achat intégré ni publicité.

## Installer
Sur Android, ouvrir l'APK puis autoriser l'installation depuis cette source si demandé. Même identifiant et certificat de développement que la V3 native ; sauvegarder la progression avant installation. L'ancienne édition WebView V2/Migration possède un identifiant différent. Utiliser son export et l'import V4 si nécessaire. L'APK est ARM64, Android 7+, ciblant API 36. Ne pas désinstaller l'ancienne application avant export.

## Développer
Node.js 22.18+ (ou 24), npm, JDK 17, Android SDK 36, Build Tools 36.0.0, NDK 27.1.12297006.
```bash
npm ci
npm run typecheck
npm test
npm run build:web
npm run serve:web
npm run simulate:v4 -- 100000 20261229
node --experimental-transform-types scripts/simulate-plinko.ts 100000 20261229
# Avec Chromium installé, ou Chromium fourni pour Linux :
SERVER_CHROMIUM=1 npm run test:e2e
SERVER_CHROMIUM=1 npm run test:e2e:v42
SERVER_CHROMIUM=1 npm run test:e2e:v43
npm run simulate:v43 -- 100000 20261230
npm run build:apk
```
Android : `android/app/build/outputs/apk/release/app-release.apk`.
La configuration locale Android signe avec une clé debug ; générer `android/app/debug.keystore` si absente (voir ci-dessous). Une clé différente ne permet pas de mettre à jour l'APK livré par-dessus une installation existante. Ne jamais ajouter une clé privée au dépôt.
```bash
keytool -genkeypair -v -keystore android/app/debug.keystore -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
```
Windows : `cd android` puis `gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a`. Configurer ANDROID_HOME ou android/local.properties. iOS nécessite macOS/Xcode ; non compilé ici.

## Architecture
- `src/v4/config.ts` : poids entiers, tables et validation des configurations.
- `src/v4/engine.ts` et `src/engine/gravity.ts` : moteur indépendant de l'interface, mouvements réels et calcul entier BigInt.
- `src/v4/state.ts`, `src/database` : transactions, bonus récupérables, migration et journal.
- `src/v4/Board.tsx`, `Machine.tsx`, `Screens.tsx` : présentation, navigation, thème et roue.
- `backend` : SQL Supabase, Edge Function, admin web, scripts de sauvegarde.
- `src/v43` : thème global, extension des jeux, moteur de Fusion/parcours, sauvegarde et aperçus.
- `src/v3`, anciens modules : compatibilité de sauvegarde et tests de régression.
- `assets/v4` : symboles et animaux 3D précalculés, fond Océan, roue et effets originaux. Les 20 miniatures musicales originales V3 restent disponibles.

## Connectivité
Le choix Supabase est validé. Le projet Supabase existant a été vérifié actif. Après autorisation explicite, API V4.3 déployée en version Edge 2 (JWT obligatoire) et catalogue versionné 4.3.0-1 publié, historique V4.2 conservé. La vérification en réel des comptes joueurs/Owner reste à effectuer. L’APK reste jouable intégralement hors ligne. Le client et les sources serveur préparent comptes Google/e-mail, statistiques compétitives serveur, amis, publication versionnée et administration. Configurer un projet réel avec [backend/README.md](backend/README.md). Les opérations connectées restent à tester sur ce projet ; aucune partie locale ne devient compétitive. L'économie locale est conservée à part. Les sauvegardes par appareil sont distinctes et restaurables manuellement, sans fusion automatique des montants. Les packs personnels disposent d’une synchronisation séparée (fusion des possessions et dernier équipement), à tester sur une instance Supabase réelle.

## Documentation
- [Mécaniques V4.3](docs/MECANIQUES_V43.md)
- [Rapport V4.3](docs/VERIFICATION_V43.md)
- [Simulations V4.3](docs/simulation-v43.jsonl)
- [Mécaniques V4.2](docs/MECANIQUES_V42.md)
- [Mécaniques V4](docs/MECANIQUES_V4.md)
- [Rapport de vérification V4.2](docs/VERIFICATION_V42.md)
- [Données de simulation](docs/simulation-v4-production.jsonl)
- [Etat de version](docs/ETAT_VERSION.md)
- [Changelog](CHANGELOG.md)

Ne pas assimiler les estimations de simulation à une garantie de retour. Aucun résultat n'a été personnalisé. Pas de test physique ni de mesure FPS Android dans cet environnement.

## Développement V5 (branche `feature/v0.5.0`)

`0.5.0-alpha.1` est un incrément local testable, pas la version finale ni une migration de production. Il conserve le backend V4.3 et les anciennes sauvegardes, avec nouveaux moteurs locaux et reçus versionnés. Exporter sa progression avant l'installation d'une version intermédiaire : revenir à un APK précédent n'est pas garanti après écriture de nouveaux records. Lire [audit et décisions](docs/v5/AUDIT_ET_DECISIONS.md) et [mécaniques](docs/v5/MECANIQUES_ALPHA.md). Les configurations et probabilités restent exclusivement fictives.

Commandes : `npm run typecheck`, `npm test`, `npm run build:web`, `npm run test:e2e:v5`, `npm run simulate:v5 -- 100000 20270101`. Tests Android sur téléphone réel et backend V5 restent nécessaires avant une sortie finale.
