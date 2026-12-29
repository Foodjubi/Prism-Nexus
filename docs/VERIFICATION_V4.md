# Rapport de tests — Prism Nexus 0.4.0
29 décembre 2026 · Foodjubi

| Contrôle | Résultat |
|---|---|
| TypeScript strict application | Réussi |
| TypeScript Edge Function (shim Deno) | Réussi |
| Tests Node unitaires/intégration/régression | 51 réussis, 0 échec |
| Export Web/PWA | Réussi, 81 ressources précachées |
| E2E Chromium | Réussi : catalogue, 2 machines, cascades, bonus, solde, roue, achat/activation Océan, historique, collection, profil, audio, PWA hors ligne, 4 tailles |
| Android Gradle assembleRelease ARM64 | Réussi |
| Vérification d'intégrité ZIP APK | Réussie |
| apksigner verify | Réussi, signature V2 RSA 2048 |
| Compatibilité mise à jour V3 native | Même package et certificat, versionCode 4 > 3 |
| SQL / PostgreSQL / Auth réels | Non exécutés ; pas d'instance Supabase |
| Test Android physique / émulateur | Non effectué |
| FPS Samsung S25 FE 60/120 | Non mesurés |
| Build iOS | Non effectué |

APK : fr.foodjubi.prismnexus, 0.4.0, code 4, minSdk 24, cible 36, arm64-v8a, 43 000 080 octets.
SHA-256 : 5a950b78e3d3649788d70e1233c66e9c33702d704158fc1158a2352464167c56.
Certificat de développement (identique V3) : SHA-256 fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c. Ce n'est pas une signature de publication Play Store.

## Simulation du moteur livré
100 000 tours payants par machine à mise constante, avec toutes les sessions bonus associées exécutées. Graines déterministes 20261229 et 20261230. Valeurs observées, non RTP théorique ni prévision garantie.

| Mesure | Crystal Rush | Abyssal Surge |
|---|---:|---:|
| Tours gratuits | 3 350 | 13 255 |
| Retour observé | 83,73 % | 78,74 % |
| Fréquence gain brut | 71,059 % | 71,271 % |
| Fréquence bénéfice net | 12,133 % | 15,081 % |
| Bonus | 0,323 % | 0,716 % |
| Cascades moyennes | 1,1804 | 3,3998 |
| Maximum cascades | 12 | 49 |
| Groupe maximum | 27 | 17 |
| Multiplicateur maximum observé | 4096 | 507 |

Résultats complets et distributions dans simulation-v4-production.jsonl.

## Limites de validation
Les tests de permissions serveur utilisent des doubles contrôlés ; PostgreSQL, déploiement, restauration et OAuth Google/TOTP réels non vérifiés. Les sauvegardes multi-appareils restent distinctes sans fusion automatique. Les scripts de backup ne sont pas planifiés sur un hôte actif. Les réglages de pause audio sont testés dans le navigateur, pas lors du verrouillage d'un Samsung. Pas de mesure de performance native. Le pack audio préserve les 20 miniatures originales courtes de V3. Les captures sont des vues Web responsive, pas des captures Android physiques. Aucun secret privé ne doit être publié.
