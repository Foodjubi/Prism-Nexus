# Mécaniques exactes — V3

## Génération
Grille 7×7 ; tirages pondérés indépendants avec Expo Crypto dans les parties normales. Graine reproductible uniquement en test/simulation. Chacun des huit cristaux a le poids 125 ; Scatter 12. Total 1012. Les probabilités fixes n'utilisent ni le solde, ni les pertes, ni les habitudes du profil.

## Groupes et cascades
Le cluster BFS existant recherche les composantes orthogonales d'un seul symbole standard. Aucun joker ; aucun Scatter dans une composante gagnante. Seuil de 5 cases. Les groupes sont triés par indice minimum de case (row × 7 + col), puis identifiant. Chaque cristal est utilisé au plus une fois. À chaque groupe, multiplier sa récompense de base par le multiplicateur courant, puis doubler celui-ci. BigInt, sans plafond prédéfini. Le maximum historique est le plus grand multiplicateur effectivement appliqué ; le multiplicateur affiché en fin de tour est le prochain multiplicateur, puis il repart de ×1 au début du prochain tour.

Après tous les groupes d'une même cascade, les cases détruites sont retirées. Dans chaque colonne, conserver l'ordre vertical des survivants, les déplacer vers le bas, combler les cases supérieures avec des tirages nouveaux. Le résultat inclut l'identifiant stable, la position d'origine et la destination de chaque symbole. L'interface anime les mouvements calculés, ne fait aucun tirage. Les nouveaux symboles partent d'une ligne négative, hors du plateau. Les animations peuvent être accélérées ou réduites sans modifier les résultats.

## Table de base, commune aux huit cristaux
Montants en multiples de la mise de référence (palier inférieur entre deux seuils) :

| Taille | Base |
|---:|---:|
| 5 | 1,92× |
| 6 | 2,88× |
| 7 | 4,80× |
| 8 | 7,80× |
| 9 | 12× |
| 10 | 19,2× |
| 12 | 33,6× |
| 15 | 72× |
| 20 | 180× |
| 30 | 600× |
| 40 | 1200× |
| 49 | 2400× |

Arrondi vers le bas au centième une fois par groupe. Aucun plafond de paiement. La valeur de mise et les montants stockés sont des chaînes entières en centièmes. Le résultat net est le total reçu moins le seul débit du tour.

## Scatters
Les Scatters ne sont jamais détruits par les groupes. Ils peuvent tomber et de nouveaux Scatters peuvent apparaître dans les cases remplies. Après le dernier mouvement, compter le nombre de Scatters présents : ce nombre représente les identités uniques pendant tout le tour. Un seul calcul de récompense à la fin, jamais un paiement par cascade. 0–2 → 0 ; 3 → 10 ; 4 → 15 ; 5 → 20 ; 6 → 25 ; 7 ou plus → 30 tours gratuits. Un nouveau bonus obtenu pendant un tour gratuit s'ajoute au compteur. Les tours gratuits conservent la mise de référence initiale et le multiplicateur redémarre à ×1. Le compteur est stocké atomiquement avant l'animation.

## Arbitrages de conception non spécifiés
- Poids identiques sur les huit cristaux et poids de Scatter fixé à 12/1012.
- Ordre des groupes haut-gauche déterministe. Scatters comptés au plateau final et retrigger possible pendant un bonus.
- Table de base ajustée après simulation pour une économie virtuelle moins rapidement épuisée. Les rapports de 20 000 tours agrégés par graine donnent 77,5602 % (42) et 78,9642 % (2026) de retour simulé, pas un taux théorique. Les crédits n'ont aucune valeur.
- Limite de 10 000 cascades par calcul : si atteinte, annulation atomique intégrale, aucun débit. Aucun plafonnement des multiplicateurs/gains.
- Mise minimale 1 crédit, presets et saisie décimale à 2 digits. Pas d'achat. Recharge gratuite explicite uniquement si le solde est inférieur à 1 crédit sans bonus restant.
- Uniquement des tours manuels. Les anciennes fonctionnalités roue, difficulté, boutique, catalogue et réacteur ne sont plus accessibles.
