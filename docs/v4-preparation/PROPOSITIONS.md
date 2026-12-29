# Prism Nexus V4 — Audit et propositions à valider
**Foodjubi · 29 décembre 2026 · Aucun paramètre de production modifié**

## 1. État de référence
- Dépôt public : https://github.com/Foodjubi/Prism-Nexus ; commit initial main 3102398c934e3660f7abd6a0ca606f80ef5cf811, README uniquement. La recherche de package.json a renvoyé 404. La V3 exploitable se trouve dans la copie locale, correspondant à l'archive V3 de 203 fichiers (seule une capture régénérée lors du test diffère).
- Checkpoint Git local 59e742f, tag v0.3.0-verified-local. 202 fichiers suivis ; clé de signature exclue. Aucun push ni remplacement du README distant.
- TypeScript strict, Expo 54 / React Native 0.81.5, Expo Router, Zustand, SQLite natif, stockage Web, Reanimated.
- TypeScript réussi ; **36/36 tests automatisés réussis** ; export Web/PWA réussi (63 ressources mises en cache) ; test Chromium E2E réussi : grille de 49, 3 Scatters/10 gratuits, sauvegarde, historique, playlist 20 pistes, arrêt audio, jeu hors ligne, responsive.
- Android assembleRelease ARM64 : réussi en 2 min 56 s, build incrémental hors ligne, lintVitalRelease ; APK signé v2, SHA-256 inchangé : 4699b298e0c1b5c050f935ac0a24062b36e4694f321e1f9cb1dab50888093b45. Avertissement de fonctions Gradle dépréciées (Gradle 9 à traiter ultérieurement).
- V3 contient des sprites précalculés, 20 miniatures musicales originales de 16–24 secondes, 7 effets, snapshot SQLite transactionnel version 1 avec comparaison de révision et gravité traçant les identités.
- Pas de test ni mesure FPS sur appareil physique Samsung/iOS ; arrêt audio vérifié en Web, contrôle physique encore nécessaire. La V3 est signée avec un certificat de développement, non une clé de publication personnelle. Les deux variantes précédentes ont des identifiants de package différents ; conserver package/certificat pour mise à jour directe.
- Revoir dépendances et avis de sécurité avant mise à niveau ; la compilation ne prouve pas l'absence de vulnérabilités.

| Composant V3 | Évolution V4 proposée |
|---|---|
| Multiplicateur global par groupe | Multiplicateurs de positions, somme des actifs, état conservé pendant les bonus |
| Gains payés après chaque tour gratuit | Cumul de session persistant et versement unique à la fin |
| Anciennes configurations Crystal Rush/Nebula Forge | Moteur/gravité réutilisés ; deux configs V4 validées |
| Roue/boutique existantes mais retirées de l'interface | Restaurer navigation et écrans fonctionnels |
| Snapshot unique, historique non borné | Migration SQLite, journal, UUID invité, dernière cinquantaine visible et agrégats |
| Pas de backend, OAuth, classement, panneau prod | API autoritative, rôles, synchronisation événementielle, éditeur versionné |
| Audio et textures embarqués | Préserver le compatible, compléter animaux/vagues et mesurer sur matériel |

## 2. Propositions mathématiques — pas encore appliquées
Monnaie : crédits fictifs, centièmes entiers BigInt. Aucun argent réel. Soldes nouveaux profils : 10 000. Anciens soldes, collection, réglages et historique préservés. Un ancien bonus conserve sa mise et ses règles jusqu'à clôture ; ses anciens gains payés ne doivent jamais être re-crédités. Mise 10–1 000, paliers 10/25/50/100/250/500/1 000, personnalisation dans les limites. Chaque tour et session conserve sa version de configuration.

### Machine 1 — Crystal Rush (nom proposé)
Grille 7×7 ; groupes connexes orthogonaux disjoints de taille ≥5. Aucun paiement par ligne. Raretés conditionnelles hors Scatter : 55/28/14/3 %, exactement comme le brief. Probabilité Scatter candidate : 0,5 % (contre les 2 % initiaux provisoires).

| Symbole | Rareté | Hors Scatter | Effectif | Base 5 (× mise) |
|---|---|---:|---:|---:|
| Rubis | Commune | 30 % | 29,85 % | 0,03 |
| Saphir | Commune | 25 % | 24,875 % | 0,048 |
| Émeraude | Rare | 16 % | 15,92 % | 0,12 |
| Améthyste | Rare | 12 % | 11,94 % | 0,18 |
| Topaze | Épique | 8 % | 7,96 % | 0,60 |
| Diamant | Épique | 6 % | 5,97 % | 1,20 |
| Opale | Légendaire | 2 % | 1,99 % | 6 |
| Alexandrite | Légendaire | 1 % | 0,995 % | 12 |
| Scatter | Spécial | — | 0,5 % | Bonus |

Table des gains de base en crédits pour une mise de 100 crédits, avant multiplicateurs. Plages de tailles à gain constant ; sous 5, zéro. Pour une autre mise, multiplier proportionnellement.

| Symbole | 5 | 6 | 7 | 8 | 9 | 10–11 | 12–14 | 15–19 | 20–29 | 30–39 | 40–49 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Rubis | 3 | 4,5 | 7,5 | 12 | 18 | 30 | 54 | 120 | 300 | 750 | 1500 |
| Saphir | 4,8 | 7,2 | 12 | 19,2 | 28,8 | 48 | 86,4 | 192 | 480 | 1200 | 2400 |
| Émeraude | 12 | 18 | 30 | 48 | 72 | 120 | 216 | 480 | 1200 | 3000 | 6000 |
| Améthyste | 18 | 27 | 45 | 72 | 108 | 180 | 324 | 720 | 1800 | 4500 | 9000 |
| Topaze | 60 | 90 | 150 | 240 | 360 | 600 | 1080 | 2400 | 6000 | 15000 | 30000 |
| Diamant | 120 | 180 | 300 | 480 | 720 | 1200 | 2160 | 4800 | 12000 | 30000 | 60000 |
| Opale | 600 | 900 | 1500 | 2400 | 3600 | 6000 | 10800 | 24000 | 60000 | 150000 | 300000 |
| Alexandrite | 1200 | 1800 | 3000 | 4800 | 7200 | 12000 | 21600 | 48000 | 120000 | 300000 | 600000 |

- Chaque case est initialement inactive (affichée ×1). Le paiement d'un groupe utilise la somme des multiplicateurs actifs avant l'explosion, ou ×1 s'il n'y en a pas. Base 100 et cases ×2/×4 = gain 600. Une case inactive n'ajoute pas ×1. Après paiement, chaque position détruite évolue inactive→×2, puis double ; le multiplicateur reste attaché à sa position lors de la gravité.
- Plafond désactivé. À la fin du spin payé, réinitialisation. Si bonus déclenché, départ des tours gratuits à ×1 partout ; progression conservée pendant toute cette session, puis remise à zéro.
- Scatters distincts comptés seulement sur la grille finale (ils ne sont pas détruits durant les cascades). 0–2→0, 3→10, 4→15, 5→20, 6→25, 7+→30. Un seul déclenchement par tour.
- Candidate : désactiver le retrigger M1 pendant les gratuits (la V3 l'autorisait, c'est une décision à confirmer). Alternative : tester un taux très bas avec redéclenchement. À 2 %, risque de processus de bonus supercritique.

### Machine 2 — Abyssal Surge (nom proposé)
6 colonnes × 5 lignes. Toutes les occurrences d'un symbole standard dont l'effectif ≥8 forment un groupe, même non adjacentes ; retrait simultané. Signe bonus exclu des groupes. Six symboles standards, six animaux équivalents dans le thème Océan. Probabilité bonus candidate : 1 %.

| Symbole standard / Océan | Rareté | Hors bonus | Effectif | Base 8 (× mise) |
|---|---|---:|---:|---:|
| Quartz / Poisson | Commune | 22 % | 21,78 % | 0,011 |
| Aigue-marine / Hippocampe | Commune | 20 % | 19,8 % | 0,016 |
| Jade / Poulpe | Rare | 18 % | 17,82 % | 0,032 |
| Citrine / Tortue | Rare | 16 % | 15,84 % | 0,067 |
| Onyx / Requin | Épique | 14 % | 13,86 % | 0,16 |
| Nacre / Baleine | Légendaire | 10 % | 9,9 % | 0,32 |
| Bonus distinct | Spécial | — | 1 % | Bonus |

Table de base pour une mise de 100 crédits, hors multiplicateurs ; zéro sous 8.

| Symbole | 8 | 9 | 10 | 11 | 12–14 | 15–19 | 20–24 | 25–30 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Quartz | 1,1 | 1,65 | 2,2 | 3,3 | 5,5 | 13,2 | 33 | 110 |
| Aigue-marine | 1,6 | 2,4 | 3,2 | 4,8 | 8 | 19,2 | 48 | 160 |
| Jade | 3,2 | 4,8 | 6,4 | 9,6 | 16 | 38,4 | 96 | 320 |
| Citrine | 6,7 | 10,05 | 13,4 | 20,1 | 33,5 | 80,4 | 201 | 670 |
| Onyx | 16 | 24 | 32 | 48 | 80 | 192 | 480 | 1600 |
| Nacre | 32 | 48 | 64 | 96 | 160 | 384 | 960 | 3200 |

Vague 10 % par tour ; nombre de multiplicateurs déposés : 1 (60 %), 2 (30 %), 3 (10 %). Tirages indépendants avec remise ; probabilités conditionnelles par dépôt :

| Multiplicateur | Probabilité |
|---|---:|
| ×2 | 70 % |
| ×5 | 20 % |
| ×10 | 7 % |
| ×25 | 2 % |
| ×50 | 0,8 % |
| ×100 | 0,15 % |
| ×250 | 0,04 % |
| ×500 | 0,009 % |
| ×1000 | 0,001 % |

Total 100 %. Si une vague existe, somme des dépôts. Sans nouveau dépôt ni cumul, ×1. Appliquer la somme à tous les gains de base du tour après cascades. Une vague sans gain ne rapporte rien. Spin payé : 4+ bonus distincts sur grille finale → 15 gratuits. Spin gratuit : 3+ → 5 supplémentaires. Ajouter la vague au cumul uniquement si le spin est gagnant ; aucun effet rétroactif ; cumul initial 0 (×1 en affichage lorsque nul). Régler une fois à la fin du bonus. Thème Océan 25 000 : aucun changement de résultats, test de parité à graine identique.

### Précision, transactions et limites
- RNG cryptographique adapté en local, autoritatif serveur en compétition. Graines déterministes limitées aux tests/simulations.
- Valeurs exactes BigInt sérialisées en chaînes. Calculs rationnels ; arrondi inférieur au centième lors du calcul du gain final par groupe (M1) ou par spin (M2). Aucun plafond de gain implicite.
- Débit d'un spin payé unique. Calculer et enregistrer résultat, configuration et état avant animation ; transaction et ID uniques. Le gain du tour payé est réglé une seule fois ; une session gratuite distincte conserve son montant pending et ses paramètres ; pas de dépense du pending avant règlement final. Fermeture : reprise sans nouveau tirage, ni double versement.
- Bornes de validation proposées : 3–12 lignes/colonnes, max 144 cases et 32 symboles spéciaux inclus, seuils 2–capacité ; probabilités entières au millionième (0,0001 point de pourcentage), gains non négatifs ; durée 0–2 000 ms par phase, animation réduite ; règles de mise transparentes. Rejeter configurations garantissant des cascades infinies par validation structurelle et simulation avant publication.
- Garde-temps de calcul, traitement par blocs et reprise documentée. Ne jamais vanter un gain partiel ni perdre le solde en cas d'erreur ; annulation atomique d'un nouveau tour non réglé, préservation d'un bonus déjà engagé. Pas de plafond mathématique de multiplicateur.
- Historique : dernière cinquantaine d'entrées par jeu affichée ; anciennes données archivées et statistiques agrégées pour ne pas perdre de records ou d'idempotence.

## 3. Simulations de faisabilité indépendantes
Les scénarios ci-dessous sont simulés par une maquette mathématique indépendante, pas dans le moteur V4 de production (non implémenté). 100 000 tours payants par machine et graine plus les gratuits associés ; mise 100 crédits ; RNG xorshift32 déterministe réservé aux tests, gain BigInt. Les observations ne sont ni un RTP théorique ni une preuve de rentabilité.

Premier essai : 2 % de Scatters dans les deux machines ; M1 poids conditionnels 30/25/16/12/8/6/2/1 %, M2 poids conditionnels 27/22/18/15/11/7 %, vague 10 % avec distribution plus généreuse. Tables exploratoires différentes des tables candidates. M1 retrigger désactivé mais nombre potentiel de gratuits mesuré ; M2 retrigger actif.

| Indicateur | M1 | M2 |
|---|---:|---:|
| Total spins (gratuits inclus) | 229 765 | 926 345 |
| Fréquence bonus payé | 11,134 % | 6,102 % |
| Retour brut observé avec bonus | 2 809,28 % | 385 514,63 % |
| Plus longue session gratuite | 30 | 3 220 |
| Espérance de nouveaux gratuits par gratuit si retrigger | 1,273 | 0,889 |

Pour M1, une espérance au-dessus de 1 si retriggers signifie risque de session supercritique sous ces règles. M2 a connu un bonus de 3 220 spins. L'essai intermédiaire 0,75 % / 1 % (autres tables, M1 retrigger actif) a encore observé 867 % / 322 % de retour brut. La fréquence des bonus est amplifiée par tous les Scatters générés au cours des cascades ; l'accumulation augmente fortement les gains extrêmes. Le choix n'est pas appliqué silencieusement.

**Candidate révisée ci-dessus : deux graines de 100 000 tours payants chacune par machine.**

| Indicateur | M1, graine 20261229 | M2, graine 20261230 | M1, graine 42 | M2, graine 43 |
|---|---:|---:|---:|---:|
| Tours payants | 100000 | 100000 | 100000 | 100000 |
| Gratuits | 3260 | 13725 | 3320 | 13440 |
| Fréquence gain sur spin payé | 71,26 % | 71,313 % | 71,32 % | 71,497 % |
| Session nette positive | 12,118 % | 15,225 % | 12,303 % | 15,244 % |
| Fréquence bonus payé | 0,315 % | 0,739 % | 0,322 % | 0,727 % |
| Retour brut observé | 82,472 % | 86,206 % | 79,022 % | 89,219 % |
| Retour hors bonus | 53,204 % | 55,708 % | 53,748 % | 56,342 % |
| Cascades moyennes/spin | 1,18 | 3,401 | 1,187 | 3,416 |
| Cascade max | 10 | 43 | 11 | 43 |
| Groupe max | 26 | 19 | 27 | 19 |
| Plus longue session gratuite | 20 | 45 | 20 | 75 |
| Médiane gain/mise | 0,078× | 0,11× | 0,078× | 0,115× |
| 95e percentile gain/mise | 2,448× | 2,008× | 2,484× | 2,045× |
| 99e percentile gain/mise | 8,745× | 9,425× | 8,796× | 9,85× |
| Gain max session/mise | 2399,265× | 1301,095× | 1758,636× | 2307,861× |
| Multiplicateur maximal observé | ×8192 | ×312 | ×8192 | ×512 |

La M1 candidate a un bonus rare (environ 3 sessions pour 1 000 tours payants dans cet échantillon) : compromis à valider. Si Julien préfère 2 %, reprendre l'équilibrage et vérifier les sessions longues, sans masquer les effets. Ces échantillons ne prouvent pas la stabilité des extrêmes, ne calculent pas la variance théorique et ne mesurent pas les performances natives. Le simulateur final utilisera le moteur de production et plusieurs graines, tailles et mises.

## 4. Roue, économie et cosmétiques
Proposition 8 secteurs, délai 24 h dès le dernier lancement validé, probabilités publiques :

| Secteur | Récompense fictive | Probabilité |
|---|---|---:|
| 1 | 5 000 crédits | 35 % |
| 2 | 7 500 crédits | 24 % |
| 3 | 10 000 crédits | 18 % |
| 4 | 15 000 crédits | 10 % |
| 5 | 25 000 crédits | 6 % |
| 6 | 50 000 crédits | 4 % |
| 7 | 100 000 crédits | 2 % |
| 8 | Cosmétique exclusif | 1 % |

Si cosmétique déjà possédé, compensation de 5 000 crédits annoncée dans les règles et jamais doublée. Tirage avant animation, résultat et dernière utilisation persistants atomiquement. Horloge locale manipulable : aucun avantage compétitif ; roue connectée vérifiée en UTC/idempotence. Cosmétiques simples 500–2 000 crédits, premium 5 000–20 000, Océan 25 000 ; acquisition et activation sans effet mathématique. Aucun achat en argent réel, publicité ou dépôt/retrait. Présentation neutre du résultat net, sans messages incitant à récupérer des pertes.

## 5. Hébergement gratuit — aucune option définitivement choisie
| Option | Forces | Contraintes |
|---|---|---|
| GitHub + Pages | Dépôt, Actions CI, front statique | Pas de backend/base/auth serveur ; tâches Actions planifiées susceptibles d'être retardées ou omises ; aucun secret dans le dépôt |
| Ancien Android + Termux | Contrôle du matériel et stockage, logiciels gratuits | Matériel/connexion à vérifier, Android peut arrêter des processus, alimentation, batterie, redémarrage, HTTPS/tunnel sécurisé, CGNAT, sauvegardes chiffrées hors téléphone ; base jamais exposée |
| Supabase Free + GitHub (recommandation) | PostgreSQL, Auth, politiques RLS, fonctions backend ; 500 Mo DB, 50 000 MAU, 500 000 appels Edge/mois, 1 Go stockage annoncés | Offre susceptible d'évoluer, pause après 7 jours de faible activité, sauvegardes automatiques non incluses, limites e-mails/SMTP à vérifier |

Recommandation non définitive : Supabase Free pour données/Auth/API autoritative, GitHub pour versionnement/CI. Admin web statique uniquement si contrôle serveur de toutes les actions sensibles. Scripts/migrations, sauvegarde DB horaire best effort à minute décalée, rotation/rétention, sauvegarde chiffrée hors dépôt public, restauration testée, alertes 70/90 % et blocage opérations connectées au quota. Pas de carte bancaire, offre payante ni promesse de quotas illimités. Une sauvegarde exacte toutes les heures n'est pas garantie par l'hébergement gratuit ; prévoir dernière sauvegarde et signalements. Le jeu reste hors ligne en cas de panne. Rien n'a été déployé.

Sources officielles consultées le 29 décembre 2026 :
- https://supabase.com/pricing (coût, taille DB, absence de sauvegarde automatique en free)
- https://supabase.com/docs/guides/platform/billing-on-supabase (quotas)
- https://supabase.com/docs/guides/platform/free-project-pausing (pause projet)
- https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site (Pages statique)
- https://docs.github.com/en/actions/how-tos/troubleshoot-workflows (planification non garantie)
- https://github.com/termux/termux-app/blob/master/README.md (limitations d'exécution Android)

## 6. Architecture et sécurité proposées
- Moteur TS partagé, détection par stratégies, gravité et journal de cascades communs, RNG injectable. UI React Native avec Reanimated et sprites préchargés, animations issues des mouvements, pas de calcul de probabilité dans l'interface.
- SQLite v1→v2 en transaction ; tables profile/config versions/spins/bonus/ledger/outbox/collection/settings/wheel ; UUID invité automatique. Export/import versionné. ID idempotents, tests coupure avant/après commit.
- Synchronisation personnelle et compétition vérifiée séparées : événements personnels identifiés/UUID, déduplication et résolution de conflits serveur ; acquisitions locales préservées, jamais promues en records vérifiés. Solde personnel séparé du solde autoritatif connecté si nécessaire pour prévenir des dépenses double appareil, sans effacer les acquis locaux. Les cosmétiques locaux ne deviennent pas des scores de collection vérifiés.
- API authentifiée, PostgreSQL, RLS deny-by-default, séparation Owner/admin/joueur ; actions sensibles par RPC/fonctions validées côté serveur. RNG et règlement compétition côté serveur, session et ID de configuration, idempotence ; offline/admin/test exclus. Top 100 mondiaux/amis, jour UTC, saisons calendaires de 3 mois (proposition), égalités record puis date d'obtention puis ID stable ; séparer versions mathématiques incompatibles.
- Auth invité local, association via Google ou e-mail lorsque disponible, suppression après réauthentification. Owner bootstrap unique en procédure serveur après preuve de compte, OAuth + TOTP MFA, niveau MFA vérifié pour actions privilégiées. Ne pas demander de mot de passe/token dans la conversation. Rôle et badge vérifiés serveur ; Owner ∞ est un flag symbolique, pas une valeur flottante. Comptes administratifs exclus ; journal immuable auteur/date/avant/après, annulation par action compensatoire journalisée. Secrets ni dans APK ni dans Git.
- Editeur : brouillon, contrôles et simulation ; preview indépendante, version publiée immuable, restauration par nouvelle version et journal ; validation des poids, paliers, tailles, bonus. Téléchargement atomique versionné et fallback embarqué ; maintenance uniquement du mode connecté ; jeu hors ligne préservé.
- Préserver pistes originales et identité marbre/chrome ; étendre à deux machines, roue, boutique, thèmes. Navigation mobile : Accueil/Jeux, Historique, Collection, Classements, Profil/Paramètres regroupés selon ergonomie. Contraste, formes distinctes des gemmes, réduction animations. Pas de cible FPS revendiquée sans mesure réelle.

## 7. Plan de livraison après validation
1. Créer branche V4 à partir du checkpoint V3, établir migration et tests du journal ; publication GitHub préservant le README/commit initial.
2. Implémenter et tester les moteurs et le simulateur commun : positions, gravité, cascades, cumul pending et idempotence ; parité thème Océan et 100 000+ tours par machine avec le moteur effectif.
3. Interfaces et assets : deux machines, accueil, roue, boutique, collection/statistiques/historique, audio. Tests Web, multi-viewport, compilation Android à chaque jalon.
4. Backend et admin mobile/web : migrations, comptes, authentification, droits, publication configs, leaderboard, sync, scripts sauvegarde/restauration ; déploiement seulement sur l'option gratuite validée avec accès approprié.
5. Tests finaux non-régression, coupures, mode avion, tentatives de falsification, charge et contrôle de secrets ; mesure native Samsung si appareil disponible, sinon indiquer explicitement le manque.
6. Publication sources et APK réel signé ; validation signature, versionCode, package et migration. README, CHANGELOG, documentation et rapport mis à jour.

## 8. Validation requise
A. Hébergement : Supabase Free + GitHub (recommandé), ancien Android + Termux, ou décider plus tard et avancer sur le cœur hors ligne.
B. Equilibrage : candidate révisée (0,5 % Scatter M1 / 1 % bonus M2, tables ci-dessus), ou conserver les 2 % du brief et demander une nouvelle étude des gains/bonus.
C. Machine 1 : somme des cases actives avant doublement, reset après spin payé, bonus démarre neuf et conserve positions jusqu'à fin ; pas de retrigger en gratuit (proposition).
D. Economie : solde des nouveaux 10 000, anciens préservés, mise 10–1 000, roue 8 secteurs et prix proposés.
E. Confirmer séparation personnelle/compétitive et synchronisation.
Aucun APK V4 n'est produit à ce stade : le cahier des charges exige approbation avant modification des paramètres et choix final de l'hébergement.
