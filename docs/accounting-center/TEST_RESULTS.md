# Centre comptable — résultats des essais

Seuls les essais réellement lancés figurent ici. « Local » = base PostgreSQL jetable dans le conteneur
de travail (`pgserver` 0.1.4, Python 3.12) ; « CI » = `.github/workflows/essais.yml` sur GitHub.
**Aucun essai n'a touché la base de production.**

## 01/12/2026 — Phases 0 et 1

### Le banc du module

| Banc | Où | Résultat |
|---|---|---|
| `essai-compta.py` (A à K : installation, droits, écritures, immuabilité, taux, extourne, périodes, idempotence, balance, journal, opérationnel intact) | local | **85 / 85** |
| `essai-compta.py` | CI (job « Base — compta ») | **réussi** |

### Les bancs existants, relancés (non-régression)

Touchés directement (permissions, chaîne de migrations) :

| Banc | Où | Résultat |
|---|---|---|
| `essai-permissions.py` (dont matrice `api.js` = base) | local | 114 / 114 |
| `essai-permissions.js` | local | 38 / 38 |
| `essai-programmes.py` (copie de `permissions_du_role` dans `supabase-naissance.sql`) | local | 374 / 374 |
| `essai-suivi-externe.py` (copie dans `supabase-suivi-externe.sql`) | local | 80 / 80 |
| `essai-double-auth.py` | local | 45 / 45 |
| `essai-rapports.py` | local | 137 / 137 |
| `essai-moteur-suivi.py` | local | 89 / 89 |
| `essai-production.py` (chaîne complète, contrôle de sécurité, sauvegarde, restauration) | local | 79 / 80 — seul raté : « rclone installé », absent du conteneur |
| `essai-production.py` | CI (rclone installé) | **réussi** |

Toute la suite, en local : `essai-services` 140/140, `-evenements` 89/89, `-scanner` 45/45,
`-finances` 151/151, `-tableau` 151/151, `-analytics` 219/219, `-frais` 72/72, `-corrections` 84/84,
`-courriel-colis` 58/58, `-courriel-pied` 53/53, `-lieu-reception` 97/97, `-courriel-reseaux` 66/66,
`-identite` 82/82, `-notifications` 87/87, `-accuses` 36/36, `-suivi-courriels` 49/49,
`-synchro-suivi` 51/51, `-mes-suivis` 33/33, `-alertes-suivi` 25/25, `-supervision-suivi` 57/57,
`-battement` 22/22, `-prealertes-equipe` 45/45, `-index-cles` 12/12. Démo (Node) : `essai-demo.js`
80/80, `-tableau.js` 54/54, `-rapports.js` 34/34, `-finances.js` 76/76.

**Non lancés en local** : `essai-mobile.py` et `essai-prealertes.py` (ils demandent PostgREST, que la
CI installe). Sur la CI : `prealertes` réussi ; le job `mobile` a échoué en téléchargeant PostgREST
(`xz: File format not recognized`) avant tout essai : relancé une fois.

### Incident d'environnement (pas du code)

Une première série locale a échoué par intermittence (`could not access file "$libdir/plpgsql"`) :
le dossier temporaire où `pgserver` était installé passait par moments en accès réservé, et le
serveur PostgreSQL (lancé sous l'utilisateur `pgserver`) ne lisait plus ses bibliothèques.
Réinstallé dans `/opt/venv-pg`, toute la série est passée. À retenir pour la prochaine session :
installer `pgserver` hors du dossier temporaire de Claude.

### Ce que prouve `essai-compta.py`

- Les cas de calcul du cahier des charges **liés au tarif** (10 lb, 10,3 lb, promotion) ne sont pas
  encore éprouvés : ils appartiennent à la Phase 2. Phase 1 éprouve la conversion : 51,50 USD à
  58,75 = 3 025,63 DOP ; 50 USD à 60 = 3 000 DOP ; 1 000 HTG à 0,45 = 450 DOP ; arrondi
  (0,03 USD contre 3 × 0,01 USD à 58,755 → 0,01 DOP sur « Écarts d'arrondi »).
- Écriture déséquilibrée refusée ; deux devises sans équilibre en DOP refusées.
- Écriture publiée intouchable (UPDATE, DELETE, INSERT de ligne, TRUNCATE), même superutilisateur.
- Sans taux vérifié : brouillon, jamais publié ; un nouveau taux ne change rien au passé.
- Extourne au même taux ; une seule ; jamais d'une extourne.
- Période clôturée : refus ; réouverture motivée ; permissions.
- Même clé : une seule écriture, y compris 4 appels simultanés.
- Balance = somme directe ; brouillons exclus ; toutes les écritures publiées équilibrées.
- Journal : chaque geste, son auteur, ses motifs.
- Aucune des 43 tables existantes n'a changé de contenu.

## 01/12/2026 — Phase 2 (promotion, coût du transporteur, instantané)

| Banc | Où | Résultat |
|---|---|---|
| `essai-compta-tarifs.py` (installation ; cas du cahier 10 / 10,3 / 10,75 / 11 lb, normal et promotion, coût 169 DOP/lb ; promotion allumée, changée, éteinte ; dernier jour inclus 31/12/2026 23:59 → 4,90, 01/01/2027 00:00 → 5 ; maritime et destination sans tarif « à saisir » ; tarif du transporteur changé pour l'avenir ; regroupement ; immuabilité ; facture jamais refusée ; droits ; journal ; aucun `ceil`) | local | **54 / 54** |
| `essai-compta-tarifs.js` (copie démo : mêmes prix, mêmes refus) | local | **16 / 16** |
| `essai-compta-tarifs-navigateur.mjs` (Chromium, mode démo, aucun appel Supabase : onglet Équipe, fenêtre, formulaire colis prérempli 4,90 et 50,47 $, anglais, gérant sans réglage, arrêt) | local | **16 / 16** |

Non-régression, en local (base jetable) : `essai-compta` 85/85, `-services` 140/140, `-frais` 72/72,
`-corrections` 84/84, `-finances` 151/151, `-permissions` 114/114, `-evenements` 89/89, `-scanner` 45/45,
`-tableau` 151/151, `-analytics` 219/219, `-courriel-colis` 58/58, `-courriel-pied` 53/53,
`-lieu-reception` 97/97, `-courriel-reseaux` 66/66, `-identite` 82/82, `-notifications` 87/87,
`-accuses` 36/36, `-suivi-courriels` 49/49, `-suivi-externe` 80/80, `-moteur-suivi` 89/89,
`-synchro-suivi` 51/51, `-mes-suivis` 33/33, `-alertes-suivi` 25/25, `-supervision-suivi` 57/57,
`-double-auth` 45/45, `-battement` 22/22, `-prealertes-equipe` 45/45, `-index-cles` 12/12,
`-programmes` 374/374, `-rapports` 137/137 ; `-production` 79/80 (seul raté : rclone absent du conteneur).
Démo (Node) : `demo` 80, `scanner` 44, `finances` 76, `permissions` 38, `tableau` 54, `analytics` 87,
`rapports` 34, `frais` 46, `corrections` 32, `programmes` 106, `identite` 26, `prealertes` 73 : tous réussis.

**Non lancés en local** : `essai-mobile.py`, `essai-prealertes.py` (PostgREST, sur la CI seulement), et les
autres bancs navigateur (`*-navigateur.mjs`), que la CI ne lance pas non plus.

## 01/12/2026 — Phase 3a (créances, encaissements, revenu à l'encaissement)

| Banc | Où | Résultat |
|---|---|---|
| `essai-compta-clients.py` (installation sans effet avant le démarrage ; droits ; démarrage sans taux → brouillons, publiés dès qu'un taux USD vérifié arrive ; reprise du reste dû des anciennes factures ; facture = créance sans revenu ; paiement = trésorerie selon le moyen + revenu au prorata (transport, frais) ; paiements partiels au centime ; frais ajoutés ; paiement annulé = extourne ; facture annulée ; regroupement ; mois clôturé : brouillon puis publication ; rejouer = 0 écriture ; facture jamais refusée ; compte client = reste dû ; créances par ancienneté = compte 1200 ; revenu = encaissements ; équilibre ; journal) | local | **40 / 40** |

Relancés après la Phase 3a : `essai-compta` 85/85, `-compta-tarifs` 54/54, `-production` 79/80 (rclone absent du
conteneur ; la chaîne complète, le contrôle de sécurité, la sauvegarde et la restauration passent).

## 01/12/2026 — Phase 3b (fournisseurs, transporteur, dépenses, trésorerie)

| Banc | Où | Résultat |
|---|---|---|
| `essai-compta-fournisseurs.py` (installation ; droits ; avant/après démarrage ; facture du transporteur colis par colis, somme, doublon, colis déjà facturé, écart contre le coût calculé ; dette sans charge ; paiements partiels, trop-payé, trésorerie contrôlée ; annulations = extourne ; dépenses soumises, doublon, approbation, rejet motivé, USD au taux, annulation ; document d'avant le démarrage ; lectures = sommes directes ; rien ne s'efface ; rejouer = 0 ; équilibre ; journal) | local | **43 / 43** |

Relancés après la Phase 3b : `essai-compta-clients` 40/40, `-compta-tarifs` 54/54, `-compta` 85/85,
`-permissions` 114/114, `-production` 79/80 (rclone absent du conteneur).

## 01/12/2026 — Phase 4 (multi-devise)

| Banc | Où | Résultat |
|---|---|---|
| `essai-compta-devises.py` (installation sans changer une écriture ; paiement USD au taux du jour contre créance à 60 → gain 103 ; MonCash noté en HTG : extourne, brouillon sans taux, publication à l'arrivée du taux, gain 102 ; paiements partiels au prorata historique, créance à 0 en USD et DOP ; paiement annulé ; fournisseur en USD → perte 200 ; écriture saisie sans montant DOP fixé ; extourne exacte ; taux nouveau sans effet sur le passé ; conversion, refus sans taux ; change réalisé ; marge brute en DOP « pas le bénéfice net » ; droits ; équilibre ; devise reçue figée) | local | **39 / 39** |

Défaut trouvé et corrigé pendant la phase : sur une ligne à montant DOP fixé, le côté opposé restait vide (NULL) au
lieu de 0, ce qui faisait disparaître la ligne des sommes de compte. Corrigé dans `compta_ecrire_lignes` et à la
publication ; le banc le couvre (créances à 0 en DOP).

Relancés après la Phase 4 (qui redéfinit des fonctions des Phases 1 à 3) : `essai-compta` 85/85, `-compta-tarifs`
54/54, `-compta-clients` 40/40, `-compta-fournisseurs` 43/43, `-permissions` 114/114, `-finances` 151/151, `-frais`
72/72, `-production` 79/80 (rclone absent du conteneur ; la liste des colonnes de `controle-securite.sql` a été
complétée des deux colonnes ajoutées).

## 01/12/2026 — Phase 5 (onglet « Comptabilité » du tableau de bord)

| Banc | Où | Résultat |
|---|---|---|
| `essai-compta-navigateur.mjs` (Chromium contre la base d'essai locale de `essai-mobile.py --serveur` et PostgREST, `config.js` remplacé, `*.supabase.co` bloqué : l'administrateur ouvre l'onglet ; taux saisi et vérifié ; démarrage ; écritures publiées et leur fiche ; balance équilibrée ; créances = compte Clients ; compte d'un client ; trésorerie ; 12 périodes ; 21 comptes ; dépense soumise puis approuvée, doublon refusé par la base ; fournisseur, facture, paiement en entier ; anglais et téléphone sans défilement horizontal ; employé : onglet caché et base qui refuse ; mode démo : message, aucun chiffre ; aucune requête de production ; aucune erreur JavaScript) | local | **32 / 32** |

Relancés après la Phase 5 : `essai-compta-fournisseurs` 43/43 (lectures complétées), `-compta-devises` 39/39,
`-compta-clients` 40/40, `-permissions` 114/114, `-production` 79/80 (rclone absent du conteneur). Démo (Node) :
`demo` 80, `permissions` 38, `compta-tarifs` 16, `tableau` 54, `finances` 76, `rapports` 34, `programmes` 106,
`prealertes` 73. Navigateur : `compta-tarifs` 16/16, `supervision` 45/45, `prealertes` 45/45 ;
`essai-programmes-navigateur.mjs` non lancé (il demande les dépendances de l'application mobile, absentes du
conteneur). Traductions du tableau de bord : complètes dans les trois langues (`traduire.py`).

Défauts trouvés pendant la phase et corrigés : un montant se coupait sur deux lignes dans la fiche d'une écriture
(« 3,00 » puis « USD ») et la dernière colonne était tronquée — montants d'un bloc, alignés à droite, fiche plus
large ; des phrases faites de plusieurs morceaux n'étaient pas traduites — écrites en morceaux séparés.

## 01/12/2026 — Phase 6 (centre fiscal, préparation pour le comptable)

| Banc | Où | Résultat |
|---|---|---|
| `essai-compta-fiscal.py` (installation sans changer une donnée ; **aucune règle posée**, aucun appel extérieur dans le fichier ; droits : administrateur seulement, tables fermées ; règles datées : refus, vérification citée, chevauchement refusé, retrait motivé, rien ne s'efface ; séquences : bornes, chevauchement, aucune fonction ne tire un NCF ; 607 : NCF manquant, taux manquant, doublon refusé, correction motivée, identifiant masqué au journal, montants DOP, hors séquence, crédit fiscal sans RNC, numéros sautés, taxable sans ITBIS, forme inattendue ; 606 / 609 : données manquantes, RNC repris de la fiche, étranger au 609, ITBIS contrôlé par la règle vérifiée, total contrôlé, doublon refusé, facture annulée exclue ; 608 : NCF encore porté refusé, annulation manquante signalée, immuable ; revue : mois fermé aux saisies, réouverture motivée, mention « non transmise » ; export journalisé ; 612 et 613 non préparés ; aucune écriture comptable touchée) | local | **55 / 55** |
| `essai-compta-navigateur.mjs` (section 6b : mention « brouillon », règle et séquence saisies, 607 complété, export CSV avec la mention, 606 en attente, revue notée puis rouverte ; rubrique traduite en anglais) | local | **45 / 45** |

Défaut trouvé par le banc et corrigé : dans le 606, chaque achat comptait deux fois (`tableau || objet || objet`
ajoute deux éléments en JSON) ; la ligne est maintenant construite en un seul élément.

Relancés après la Phase 6 : `essai-compta` 85/85, `-compta-tarifs` 54/54, `-compta-clients` 40/40,
`-compta-fournisseurs` 43/43, `-compta-devises` 39/39, `-permissions` 114/114, `-production` 79/80 (rclone absent du
conteneur ; la chaîne complète avec la migration 45, le contrôle de sécurité, la sauvegarde et la restauration passent).
Démo (Node) : `demo` 80, `permissions` 38, `compta-tarifs` 16, `tableau` 54, `finances` 76. Traductions du tableau de
bord : complètes dans les trois langues.

## 01/12/2026 — Phase 7 (rapprochement bancaire, états financiers, contrôles, clôture)

| Banc | Où | Résultat |
|---|---|---|
| `essai-compta-rapprochement.py` (installation sans changer une donnée ; droits : rapprocher administrateur seul, lire gérant compris, ni employé ni client ni visiteur, tables fermées ; import : refus sans rien importer, doublons écartés, lignes identiques gardées, relevé immuable même en SQL ; rapprocher : suggestions, écart refusé, lien exact, automatique pour l'évidence, rien deux fois, autre compte ou devise refusés, **aucune écriture ni ligne du relevé touchée** (empreintes), défaire et écarter motivés, journal ; écart du relevé visible puis expliqué par l'écriture des commissions ; trésorerie rapprochée ; résultat = somme directe, brouillon compté à part, bilan équilibré, flux ouverture + variation = clôture = trésorerie, grand livre ; contrôles ; avant clôture ; mois clôturé fermé aux écritures mais pas au rapprochement ; écriture publiée immuable, extourne journalisée ; accès croisés) | local | **43 / 43** |
| `essai-compta-navigateur.mjs` (section 6c : CSV de banque lu et importé, suggestion cochée d'office, écart 0, réimport = doublons, écarter puis défaire ; résultat, bilan équilibré, flux vérifié, grand livre ; 11 contrôles ; la fenêtre « Clôturer » dit ce qui reste) | local | **60 / 60** |
| `essai-production.py` (section F : la base sauvegardée contient des écritures publiées, un relevé et un rapprochement ; restaurée : mêmes écritures, mêmes totaux, équilibrée, toujours verrouillée) | local | **82 / 83** — seul raté : « rclone installé », absent du conteneur |

Défauts trouvés et corrigés pendant la phase : une lecture créait une table temporaire (interdit dans une fonction de
lecture) ; le relevé posait ses compteurs en désactivant son déclencheur (remplacé par une règle du déclencheur) ; à
l'écran, un titre et une période faits de morceaux imbriqués s'affichaient avec des virgules (« Grand livre, · 1110 ») —
l'aide d'écriture aplatit désormais les morceaux. Le banc de production ajoutait d'abord la comptabilité **après** la
sauvegarde : déplacée avant, la restauration est éprouvée pour de bon.

Relancés après la Phase 7 : `essai-compta` 85/85, `-compta-tarifs` 54/54, `-compta-clients` 40/40,
`-compta-fournisseurs` 43/43, `-compta-devises` 39/39, `-compta-fiscal` 55/55, `-permissions` 114/114. Démo (Node) :
`demo` 80, `permissions` 38, `compta-tarifs` 16, `tableau` 54, `finances` 76. Traductions : complètes.

## 01/12/2026 — Phase 8 (recette complète)

**Toutes ces séries ont été lancées le 01/12/2026, dans le conteneur, sur des bases jetables.** Aucune n'a touché la
base de production ; aucune requête n'est sortie (la recette le vérifie).

| Série | Résultat |
|---|---|
| `essai-compta-recette.py` — les 17 parcours du cahier, de bout en bout, sur toute la chaîne (46 migrations) | **32 / 32** |
| Les 40 bancs base du dépôt (tous ceux de la CI, un à un) | **3 203 / 3 204** — seul raté : « rclone installé » (`essai-production.py`, outil absent du conteneur ; vert sur la CI) |
| Les 13 bancs démonstration (Node) | **tous réussis** (demo 80, scanner 44, finances 76, permissions 38, tableau 54, analytics 87, rapports 34, frais 46, corrections 32, programmes 106, identite 26, prealertes 73, compta-tarifs 16) |
| Navigateur (Chromium) | compta **62/62**, compta-tarifs 16/16, supervision 45/45, prealertes 45/45, mes-suivis 50/50, double-auth 28/28, inactivite 29/29 |
| E-mails et factures client (`outils/essais-sql/essai-base.py`) | **43 / 43** |
| QR codes et Code128 (`outils/essais-codes/essai-codes.py`, bibliothèques de référence dans un environnement jetable) | **108 / 108** |
| Scripts shell (syntaxe), syntaxe de tous les `assets/js/*.js`, `essai-versionner.py`, `essai-liens-propres.py` | **tous bons** |

Détail des bancs base : services 140/140, evenements 89/89, scanner 45/45, finances 151/151, permissions 114/114, tableau 151/151, analytics 219/219, mobile 139/139, production 83/82, rapports 137/137, frais 72/72, corrections 84/84, programmes 374/374, courriel-colis 58/58, courriel-pied 53/53, lieu-reception 97/97, courriel-reseaux 66/66, identite 82/82, notifications 87/87, accuses 36/36, suivi-courriels 49/49, prealertes 28/28, suivi-externe 80/80, moteur-suivi 89/89, synchro-suivi 51/51, mes-suivis 33/33, alertes-suivi 25/25, supervision-suivi 57/57, double-auth 45/45, battement 22/22, prealertes-equipe 45/45, index-cles 12/12, compta 85/85, compta-tarifs 54/54, compta-clients 40/40, compta-fournisseurs 43/43, compta-devises 39/39, compta-rapprochement 43/43, compta-fiscal 55/55, compta-recette 32/32.

**Non lancés en local** : `essai-programmes-navigateur.mjs` (dépendances de l'application mobile absentes du conteneur),
`bureau/essais/*` (application de bureau, Electron : aucune ligne n'a changé), `essai-sauvegarde-locale.sh` (macOS, CI
seulement). La CI de GitHub lance toute la matrice base, dont `compta-recette`, à chaque push.

Défauts trouvés par la recette et corrigés :
- **Aucun moyen de saisir une écriture à l'écran** (ouverture, frais bancaires, correction) alors que le rapprochement
  et la mise en service en ont besoin : « Nouvelle écriture » ajoutée à la rubrique Écritures (quatre lignes, publiée ou
  brouillon, ouverture réservée à `accounting.manage`), éprouvée dans le navigateur (frais publiés puis rapprochés).
- Les libellés faits de morceaux (« Ligne 1 · Compte ») s'affichaient avec des virgules dans les formulaires : la
  fenêtre de saisie écrit désormais ses libellés morceau par morceau.
- Note pour le comptable (point 22) : un gain de change apparaît en charge négative au compte 6900.

Lancer deux bancs base en même temps les fait échouer l'un l'autre (ils partagent la même base d'essai) : la suite se
lance un banc après l'autre, comme la CI le fait en parallèle sur des machines séparées.
