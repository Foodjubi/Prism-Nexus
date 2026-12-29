# Mécaniques et décisions V4
Décisions validées : Supabase, probabilités révisées, somme des multiplicateurs actifs, économie préservée, sauvegardes personnelles et classement distincts.

Montants en centièmes de crédit (BigInt sérialisé en texte) ; nouveau profil : 10 000 crédits. Ancien profil : solde et inventaire conservés. Paliers 10, 25, 50, 100, 250, 500, 1000. Aucun argent réel. Chaque tour est calculé avant l'animation et enregistré atomiquement. Le bouton est bloqué pendant l'animation. Les identifiants de gemmes stables permettent de représenter les déplacements. Un bonus cumule ses gains jusqu'au dernier spin, puis les crédite en une transaction. Une session ancienne V3 déjà commencée peut être terminée dans la vue legacy.

## Crystal Rush
7×7, minimum 5, orthogonal uniquement. Les Scatters ne forment pas de groupe. Une case initialement neutre vaut ×1 uniquement si aucun multiplicateur actif n'intervient. Chaque groupe est payé avec la somme des multiplicateurs actifs **avant** explosion ; les positions détruites progressent ensuite ×2, ×4, ×8… et restent immobiles lors des chutes des gemmes. Réinitialisation après un tour payé hors bonus ; conservation pendant les spins gratuits. Pas de plafond de multiplicateur. Le maximum simultané de Scatters observés pendant le tour détermine le bonus : 3/4/5/6/7+ → 10/15/20/25/30. Pas de retrigger M1. Les Scatters survivants ne sont pas cumulés d'une cascade à l'autre.

| Symbole | Probabilité | Coefficient de base (points de base de la mise) |
|---|---:|---:|
| Rubis | 29,85 % | 300 |
| Saphir | 24,875 % | 480 |
| Émeraude | 15,92 % | 1200 |
| Améthyste | 11,94 % | 1800 |
| Topaze | 7,96 % | 6000 |
| Diamant | 5,97 % | 12000 |
| Opale | 1,99 % | 60000 |
| Alexandrite | 0,995 % | 120000 |
| Scatter | 0,5 % | — |

Paliers taille→facteur : 5→2, 6→3, 7→5, 8→8, 9→12, 10→20, 12→36, 15→80, 20→200, 30→500, 40→1000.
Gain de base = mise × coefficient × facteur / 10 000, arrondi inférieur au centième ; ajouter le multiplicateur selon le moteur. Pour une taille intermédiaire, le dernier palier atteint s'applique.

## Abyssal Surge
6 colonnes × 5 lignes, 8 gemmes identiques n'importe où. Aucune ligne et aucun multiplicateur de case.
Quartz 21,78 % (110 points de base), aigue-marine 19,8 % (160), jade 17,82 % (320), citrine 15,84 % (670), onyx 13,86 % (1600), nacre 9,9 % (3200), Scatter 1 %. Paliers : 8→2, 9→3, 10→4, 11→6, 12→10, 15→24, 20→60, 25→200.
Vague : 10 % par tour. Nombre : 1 (60 %), 2 (30 %), 3 (10 %). Valeurs conditionnelles :
| × | Probabilité |
|---:|---:|
| 2 | 70 % |
| 5 | 20 % |
| 10 | 7 % |
| 25 | 2 % |
| 50 | 0,8 % |
| 100 | 0,15 % |
| 250 | 0,04 % |
| 500 | 0,009 % |
| 1000 | 0,001 % |

Une vague additionne les valeurs, appliquées aux gains de base totaux. 4+ Scatters donnent 15 spins gratuits ; 3+ pendant la session ajoutent 5 spins. Seuls les spins gagnants alimentent le cumul des vagues ; les gains précédents ne sont pas recalculés. Le thème Océan à 25 000 crédits transforme les six symboles (poisson, hippocampe, poulpe, tortue, requin, baleine), sans modifier les probabilités.

## Limites techniques
Moteur configurable : 3–12 lignes/colonnes, 3–32 symboles avec textures déjà embarquées, poids total exactement 1 000 000, paliers ordonnés. Watchdog : 10 000 cascades entraîne l'abandon sans mutation de l'état, pas un écrêtage de gain. Les configurations invalides sont refusées. Les résultats personnels restent locaux ; un appareil modifié peut altérer ses données locales et son horloge. Les sauvegardes locales ne constituent pas une preuve compétitive. Consulter la configuration versionnée pour toute valeur exacte.
