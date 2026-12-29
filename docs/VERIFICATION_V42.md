# Rapport de validation — Prism Nexus 0.4.2
29 décembre 2026 · Foodjubi

| Vérification | Résultat |
|---|---|
| TypeScript strict application | Réussi |
| TypeScript Edge Function (shim Deno) | Réussi |
| Syntaxe JavaScript panneau web | Réussie |
| Tests Node unitaires, régression et API simulées | 62 réussis, 0 échec |
| Export Web/PWA | Réussi, 122 ressources précachées |
| Parcours E2E V4 (régression) | Réussi : 2 jeux, bonus, roue, Océan, historique, collection, profil, audio, hors ligne, 4 tailles |
| Parcours E2E V4.2 | Réussi : 16 rangées, 17 cases, gain exact, écran victoire, aperçu sans débit, achat/équipement des 2 packs, 3 jeux hors ligne après redémarrage, sauvegarde, déséquipement, 4 tailles |
| Simulation 100 000 billes | Réussie, graine 20261229 |
| Android Gradle assembleRelease ARM64 | Réussi |
| APK ZIP intégrité | Réussie |
| apksigner verify | Réussi, signature V2 RSA 2048 |
| Compatibilité mise à jour V4.0 native | Même identifiant, même certificat, versionCode 6 > 4 |
| Supabase réel / SQL / comptes / classement | Non exécutés ; pas d'instance déployée |
| Android physique ou émulateur | Non effectué |
| FPS Samsung S25 FE | Non mesurés |

APK : fr.foodjubi.prismnexus, 0.4.2, code 6, minSdk 24, cible 36, arm64-v8a, 44 403 797 octets.
SHA-256 : e9cdcee5f626bde9b07d9867d920537b5f221893d94274951ab4404e93123b75.
Certificat de développement identique V4.0 : fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c. Ce n'est pas une signature de publication Play Store.

Le résultat Plinko est calculé par trajectoire discrète et animé selon les collisions de chaque rangée ; pas de moteur de corps rigides indépendant. Les rendus des packs sont des textures 3D précalculées, pas du rendu 3D temps réel. Les tests backend mockent les réponses Supabase : ils ne valident pas encore les opérations PostgreSQL, OAuth, MFA, synchronisation entre appareils réels ou classements en production. La fusion des possessions personnelles ne fusionne ni monnaie locale ni scores compétitifs. Les captures sont des vues Web responsive. Voir MECANIQUES_V42.md pour les probabilités et décisions de configuration.
