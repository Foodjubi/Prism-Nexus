# Changelog
## 0.5.1 Offline — 30 décembre 2026
- Retrait des comptes distants, amis, classements mondiaux, synchronisation et administration web du client ; archive Git de la V5 online, données Supabase intactes.
- Profil et records locaux, administration séparée avec réserve de test ∞, éditeur JSON validé et configuration versionnée.
- Ocean Rush : nouvelles apparitions de Scatters et boules multiplicatrices séparées, vagues différées ; conservation des valeurs et du cumul.
- Huit gemmes originales remodelées, pièces Prism thématiques et rendus 3D de véhicules/poulet.
- Sky Flight et Rocket Rise : caméra, trajectoire, parallaxe, environnements progressifs ; Crazy Chicken : route, étape enregistrée avant animation, possibilité de conserver le mode adresse.
- Conservation de tous les jeux, bonus, thèmes, musique, boutique, historique, secours gratuit et sauvegardes JSON ; tests de non-régression et hors ligne.

## 0.5.0 — alpha
- Moteur physique de cascades, Ocean Rush et Crystal Fusion ; modes de vol continus, Chicken à timing, Plinko 12/16, entraînement et thématisation.
- Archive de la version connectée avant migration.
## 0.4.3 — 30 décembre 2026
- Thèmes globaux : palettes, textures de matériaux, composants, navigation et aperçu temporaire ; boutique complète en carrousel/liste, préférence locale.
- Prism Fusion : trois facteurs indépendants additionnés, puis base Crystal Rush sans multiplicateurs de cases ; multiplication finale exacte au centième.
- Sky Flight, Rocket Rise et Chicken Wheel : parcours à étapes, récompenses fixes et probabilités publiques validées, modèles 3D originaux précalculés.
- Plinko : maintien pour lancer jusqu’à cinq billes simultanées par défaut, une transaction par bille, arrêt au relâchement/au passage en arrière-plan.
- Scatters physiques : maximum simultané, pas de double comptage ; retour Android hiérarchisé ; historique et statistiques des quatre nouveaux jeux.
- API autoritative et éditeurs étendus, configuration versionnée, validation et CORS explicite. API V4.3 déployée sur Supabase après autorisation, version Edge 2 active, catalogue 4.3.0-1 publié ; parcours de connexion et compétition réels à vérifier.
- Sauvegardes V4.2 compatibles ; quatre simulations de 100 000 tours, crédits exclusivement fictifs.

## 0.4.2 — 29 décembre 2026
- Catalogue configurable : Machines, Événements, Tables.
- Plinko original 16 rangées/17 cases, distributions exactes, trajectoire déterministe animée, statistiques indépendantes et historique de 50 billes.
- Packs Volcanique et Enneigé, 3D précalculée, particules, effets sonores, aperçus gratuits, achat et équipement transactionnels. Thème Océan préservé.
- Écran détaillé de résultat net positif pour les trois jeux ; multiplicateurs de vague animés en chute dans Abyssal Surge.
- API Plinko autoritative, publication/restauration du catalogue et packs versionnés, synchronisation des cosmétiques personnels ; SQL et serveurs non déployés.
- Compatibilité des sauvegardes 0.4.0 et des bonus en cours, aucun argent réel ni publicité.

## 0.4.0 — 29 décembre 2026
- Deux machines : Crystal Rush et Abyssal Surge, avec gravité commune, multiplicateurs de positions ou vagues.
- Rééquilibrage validé ; monnaie exacte, bonus atomiques, conservation des sauvegardes V3.
- Roue 24 h, thème Océan, boutique, collection, statistiques, historique de 50 tours par jeu.
- Backend Supabase et administration versionnée en source, non déployés et à valider en réel.
- 51 tests réussis, E2E Web, 200 000 tours payants simulés, APK ARM64 signé.

## 0.3.0 — 29 décembre 2026
- Refonte mono-machine : marbre, métal, huit cristaux 3D précalculés et Scatter, 49 cases, quatre onglets.
- Groupes orthogonaux de cinq, gravité à identités stables, progression ×1 puis doublement exact par groupe.
- Bonus Scatters 3/4/5/6/7+ : 10/15/20/25/30 tours gratuits, sauvegarde et retrigger.
- Historique et statistiques détaillées, collection, mise personnalisable, mode réduit, export/import.
- Vingt miniatures musicales originales, sept effets, gestion du cycle de vie audio.
- Compatibilité des sauvegardes V2, src legacy conservé pour la régression.
- 36 tests, scénario E2E Web et deux simulations de 20 000 tours, APK Android ARM64 natif et APK migration WebView signés.
- Pas de test physique ni mesure 120 FPS sur Samsung.


## 0.2.0 — 29 décembre 2026
- Carte de portails interactive ; Nebula Forge déblocable au niveau 3, avec grille 5×5, gravité et addition des multiplicateurs.
- 14 cosmétiques virtuels et emplacements d’équipement ; objectifs de découverte et événement mensuel.
- Mini-jeu Crystal Reactor : quatre nœuds à orienter, récompense atomique sans mise.
- Effets de fragments, nouvelles pistes originales, éditeur visuel enrichi.
- 27 tests automatisés réussis et deux scénarios Web de bout en bout.
- APK Android de test hors ligne (WebView), signature vérifiée ; pas de test sur téléphone réel.

## 0.1.0 — 29 décembre 2026
- Projets Expo Android/iOS/Web, TypeScript strict, Expo Router.
- Moteur générique: génération pondérée, groupes BFS, jokers exclusifs, cascades, stratégies multiplicateurs et gains exacts.
- Crystal Rush 7×7, dix joyaux et deux symboles spéciaux, quatre profils configurables.
- Jetons au centième, journal transactionnel, profil local, tours gratuits et Crystal Reactor.
- Roue 16 secteurs, cooldown, attribution atomique.
- Catalogue, boutique virtuelle, cosmétiques de profil, progression et statistiques filtrables.
- Éditeur de développement JSON/paramètres principaux, génération nouvelle machine, simulateur CLI.
- FR/EN, réglages d'accessibilité et audio, textures et sons originaux, PWA.
- Tests de moteur, journal et propriétés ; test Web automatisé.
- Validation native binaire, équilibrage théorique et finitions artistiques avancées à poursuivre.

## 0.5.0-alpha.1 — 30 décembre 2026 (branche de développement)

- Reprise de V4.3, APK de référence recompilé identique et signature vérifiée.
- Sept jeux gardent leurs IDs ; Ocean Rush, Crystal Fusion et Crazy Chicken renommés ; Arcade et onglet Boutique.
- Transition de thème, contraste, matériaux plus légers, recherche et filtres de boutique.
- Moteur physique commun : Scatters uniques et supprimés au premier seuil, bonus prolongeables, multiplicateurs de position après explosion, vagues Ocean avec boules réelles et historique de collectes.
- Crystal Fusion : trois phases neutres/additives, moteur de cascades complet, bonus persistants et statistiques indépendantes.
- Plinko : option 12/16, lancement à 300 ms, adaptation technique, séries et reçus individuels.
- Vols locaux : moteur à multiplicateur continu 64 bits et encaissement atomique ; Crazy Chicken : dix étapes dirigées par le timing réel.
- Recharge fictive gratuite et entraînement, historique V5 avec archives V4.3.
- Version intermédiaire : pas de déploiement Supabase V5, pas de certification 120 FPS ni de rendu 3D AAA final. Les règles compétitives V4.3 restent explicitement séparées. Voir `docs/v5/`.
