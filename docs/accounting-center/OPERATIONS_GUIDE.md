# Centre comptable — guide d'exploitation

Pour l'administrateur et le gérant de GoShip Express. Où cliquer, dans quel ordre, et que faire quand
quelque chose ne va pas. Le **pourquoi** des règles est dans `IMPLEMENTATION_STATUS.md` ; ce qui doit être
validé par le comptable est dans `ACCOUNTANT_REVIEW.md`.

> **En production depuis le 01/12/2026** : migrations 40 à 46 exécutées sur l'accord écrit du propriétaire, après une
> sauvegarde à la demande. La comptabilité n'est **pas encore démarrée** : voir « Mise en service », étapes 4 à 7.

## Qui fait quoi

| Rôle | Voit | Fait |
|---|---|---|
| Administrateur (`admin`) | tout l'onglet Comptabilité, y compris Fiscalité | taux de change, démarrage, écritures, fournisseurs et leurs factures, approbation des dépenses, rapprochement bancaire, clôture des mois, centre fiscal |
| Gérant (`gerant`) | l'onglet Comptabilité, sauf Fiscalité | soumet des dépenses ; lit tout le reste (états, contrôles, rapprochement) sans rien écrire |
| Employé, client | rien de la comptabilité | — |

Ces droits sont vérifiés **par la base** (permissions `accounting.*`, `expenses.*`, `bank.reconcile`, `tax.*`) :
cacher un bouton n'est qu'un confort. Il n'existe pas encore de rôle « comptable » : un comptable externe se voit
montrer les états, ou reçoit un compte gérant (lecture seule) — à décider.

## Mise en service (une fois, avec l'accord écrit du propriétaire) — étapes 1 à 3 faites le 01/12/2026

1. Lire `docs/production/go-no-go.md` et faire une sauvegarde à la demande (`outils/README-backup.md`, « D »).
2. Supabase > SQL Editor : exécuter, **dans l'ordre** de `outils/migrations.txt`, les fichiers 40 à 46
   (`supabase-compta.sql` … `supabase-compta-rapprochement.sql`), copiés avec « Copy raw file ». Chacun finit par
   une ligne de contrôle ; la valeur attendue est dans `docs/production/database.md`.
3. Publier le site (la branche fusionnée sur `main`) : l'onglet Comptabilité apparaît.
4. Onglet Comptabilité > **Taux de change** : saisir le taux USD (et HTG) **vérifié** du jour, avec sa source
   (« BCRD, taux du jour »). Sans taux vérifié, les écritures en dollars attendent en brouillon.
5. **Vue d'ensemble** > « Démarrer la comptabilité » : la date choisie se fixe une fois pour toutes. Les factures
   encore dues à cette date entrent pour leur reste dû ; tout ce qui suit s'écrit tout seul.
6. Saisir l'écriture d'**ouverture** (caisse, banques, capital) avec le comptable : Écritures > nouvelle écriture.
7. Onglet Comptabilité > **Contrôles** : tout doit être « Rien à signaler » ou « À vérifier ».

## Chaque jour

- **Taux de change** : saisir et vérifier le taux du jour. Un taux ne se modifie pas : s'il est faux et n'a pas
  servi, on le retire et on en saisit un autre.
- Les factures et les paiements des clients s'écrivent **tout seuls** (créance à la facture, revenu à
  l'encaissement). Rien à faire, sauf :
  - un paiement **MonCash** (gourdes) ou **Azul** (pesos) : Clients > « Devise reçue » sur le paiement, une fois ;
  - un paiement à annuler : depuis la facture, comme avant (`annuler_paiement`, motif) — l'écriture est extournée.
- **Fournisseurs** : enregistrer chaque facture du transporteur (colis par colis) et de chaque fournisseur, avec
  son numéro ; payer depuis la ligne (jamais plus que le reste dû).
- **Dépenses** : le gérant les soumet avec la référence du reçu ; l'administrateur les approuve ou les rejette.

## Chaque semaine

- **Rapprochement** : Comptabilité > Rapprochement > « Importer un relevé (CSV) » (fichier de la banque : date,
  libellé, référence, montant — ou débit et crédit). Puis « Rapprocher automatiquement », et les lignes restantes à
  la main. Un écart n'est jamais absorbé : passer l'écriture qui l'explique (frais bancaires…), puis rapprocher.
  Une ligne qui ne concerne pas GoShip : « Écarter » (motif).
- **Contrôles** : traiter ce qui est « À corriger ».

## Chaque mois (vers le 30)

1. Contrôles : rien « À corriger ».
2. Rapprochement : écart inexpliqué 0 sur chaque compte de banque.
3. Dépenses : plus rien « soumis ».
4. Écritures : publier ce qui attend (« Publier ce qui attend ») ou comprendre pourquoi un brouillon reste.
5. Périodes > « Clôturer » : la fenêtre dit ce qui reste ; motif obligatoire. Un mois clôturé ne reçoit plus
   d'écriture ; une erreur découverte plus tard se corrige dans un mois ouvert (extourne + nouvelle écriture), ou en
   rouvrant le mois (motif, journalisé).
6. États financiers : exporter le compte de résultat, le bilan et les flux (CSV) pour le comptable.
7. **Fiscalité** : compléter les NCF et les données fiscales des achats et des ventes du mois, regarder les
   avertissements, exporter 606 / 607 / 608 / 609 (CSV) pour le comptable. Quand le comptable a revu le mois :
   « Noter la revue du comptable ». **Rien n'est transmis à la DGII par le logiciel.**

## Quand quelque chose ne va pas

| On voit | Pourquoi | Que faire |
|---|---|---|
| Des écritures « en attente » (brouillons) | pas de taux vérifié pour ce jour, ou mois clôturé | saisir / vérifier le taux, ou rouvrir le mois ; puis « Publier ce qui attend » |
| « Anomalies notées » > 0 | une opération n'a pas pu être comptabilisée (elle-même a réussi) | Vue d'ensemble > « Rattraper » ; si l'anomalie reste, la lire au comptable |
| « Le compte Clients ne concorde pas » | une facture ou un paiement sans son écriture | « Rattraper », puis Contrôles |
| Écart inexpliqué au rapprochement | une opération de la banque n'est pas en comptabilité (ou l'inverse) | passer l'écriture qui manque, ou corriger par une extourne |
| « Dépenses approuvées par la personne qui les a soumises » | une seule personne a fait les deux | à décider avec le comptable (séparation des tâches) |
| Un message « Action réservée » | le rôle ne le permet pas | le demander à l'administrateur |

Une écriture publiée, une ligne de relevé, un NCF annulé, le journal : **rien ne se modifie ni ne s'efface**, même
depuis le SQL Editor. On corrige toujours par une nouvelle opération, qui garde la trace de l'ancienne.

## Sauvegarde et restauration

La comptabilité est dans la sauvegarde quotidienne chiffrée (`sauvegarde.yml`), avec la même rétention. Restaurer :
`outils/README-backup.md` (« E » et « F ») ; la restauration avec de la comptabilité dedans est éprouvée
(`essai-production.py`). Après une restauration réelle : Contrôles, avant toute nouvelle écriture.

## Mode démonstration

En local sans configuration, l'onglet Comptabilité dit qu'il n'a pas de données : la démonstration n'a **aucune**
copie de la comptabilité, pour ne jamais montrer de chiffres inventés.
