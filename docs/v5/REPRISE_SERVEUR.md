# Suite V5 — séparation du serveur et des parties locales

État actuel : branche alpha locale. Ne pas déployer cette branche en production en l’état. Le projet Supabase existant et sa fonction V4.3 restent en service. Les routes compétitives V4.3 sont identifiées comme telles dans l’application ; une partie personnelle V5 ne peut pas produire un score compétitif accepté.

## Étapes à valider avant publication V5

1. Créer une version distincte des contrats et règles V5, migrations additives et tests sur une base de préproduction isolée, sans modifier la version V4.3 active. Établir un export restaurable des tables et fonctions. Rester dans les quotas gratuits validés.
2. Implémenter les mêmes stratégies exactes sur le serveur, avec identifiants de partie idempotents, transactions atomiques et version de configuration figée. Le serveur génère le plateau, les Scatters, les facteurs Fusion et les trajectoires compétitives. Les thèmes n’entrent pas dans la configuration mathématique.
3. Flight/Rocket compétitifs : le serveur doit conserver la preuve du départ, le seuil secret généré une seule fois et l’heure de règlement. Le délai de réseau doit être évalué et des règles publiques doivent définir l’instant d’encaissement opposable. Ne pas accepter les timestamps client comme preuve. Ne pas dévoiler le seuil terminal avant règlement.
4. Crazy Chicken : un simple timestamp de saut fourni par un client ne garantit pas une habileté réelle. Concevoir et tester une méthode de validation serveur, ou exclure ce jeu du classement compétitif jusqu’à ce qu’elle soit suffisante. Ne pas prétendre supprimer toutes les formes de triche.
5. Implémenter et tester l’éditeur distant V5 complet : brouillons atomiques, validation des probabilités, historique immutable des versions, aperçu, publication et restauration. Appliquer uniquement aux nouvelles parties. Séparer les versions mathématiquement incompatibles dans les classements.
6. Valider Google, courriel, fusion des profils invités, suppression, MFA, rôle Owner attribué uniquement par une procédure serveur contrôlée, RLS et administrateurs limités. Aucun rôle Owner n’a été attribué dans cet incrément. N’insérer aucun secret d’administration dans l’APK.
7. Étendre les sauvegardes personnelles V5, en gardant les portefeuilles et résultats personnels séparés des scores compétitifs. Préférer une stratégie de transactions idempotentes ; tester conflits, restauration, interruption hors ligne. Ne jamais traiter les montants importés comme des crédits compétitifs.
8. Exécuter les tests d’intégration de toutes les permissions, les simulations indépendantes de grande taille, les tests physiques Android et audio, les tests de configuration et la restauration. Demander l’autorisation explicite de publier la V5 après revue. Aucun coût ni abonnement nouveau sans consentement.

Cette note est un plan de travail, pas une fonctionnalité livrée.
