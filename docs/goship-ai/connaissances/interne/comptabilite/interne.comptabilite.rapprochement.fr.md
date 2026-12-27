---
id: interne.comptabilite.rapprochement
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.view
sensibilite: guide
langue: fr
titre: La rubrique Rapprochement : comparer un relevé de banque à la comptabilité
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.banque_importer
  - fonction: public.banque_rapprocher
  - fonction: public.banque_rapprocher_auto
  - fonction: public.banque_ignorer
  - fonction: public.banque_defaire
  - fonction: public.banque_etat
  - fonction: public.compta_tresorerie_rapprochee
  - permission: accounting.view
  - fichier: assets/js/compta.js
---
La rubrique « Rapprochement » de « Comptabilité » compare le relevé d'une banque ou d'un portefeuille aux
écritures publiées. Rapprocher ne modifie aucune écriture ni aucune ligne du relevé : on relie seulement
les deux. Les gestes sont réservés à l'administration.

1. Choisissez le compte et sa devise dans la liste en haut.
2. « Importer un relevé (CSV) » : choisissez le fichier de la banque. Il faut au moins une colonne
   « date » et une colonne « montant » (ou « débit » et « crédit ») ; le libellé et la référence sont
   lus s'ils existent. Confirmez le compte, la devise et le solde de fin du relevé tel que la banque le
   donne (il sert à mesurer l'écart), puis « Importer ». Une ligne déjà importée est reconnue et écartée ;
   le nombre de doublons écartés est affiché.
3. « Rapprocher automatiquement » : relie seulement les évidences, quand une ligne du relevé et une
   ligne comptable ont le même montant à trois jours près, sans autre candidat.
4. Pour les autres lignes, « Rapprocher » : cochez les lignes comptables qui font ensemble exactement le
   montant de la ligne du relevé (une seule ligne de même montant est cochée d'office), ajoutez une note,
   puis « Rapprocher ». Un écart est refusé : passez d'abord l'écriture qui manque (frais bancaires,
   par exemple), puis rapprochez.
5. « Écarter » une ligne du relevé qui ne concerne pas la comptabilité de Goship : motif obligatoire,
   elle reste au relevé et au journal.
6. « Défaire » un rapprochement ou une ligne écartée : motif obligatoire ; la ligne redevient à
   rapprocher.

Le bloc « État du rapprochement » donne : le solde comptable, le solde du relevé, ce qui est en
comptabilité mais pas encore à la banque, ce qui est à la banque mais pas encore en comptabilité, et
l'écart inexpliqué. Solde du relevé = solde comptable − ce qui n'est pas encore à la banque + ce que la
banque a passé et que la comptabilité n'a pas encore. Ce qui reste est l'écart : il se corrige par une
écriture, jamais tout seul.

Le bloc « Lignes du relevé » (filtre : toutes, non rapprochées, rapprochées, écartées) montre la date,
le libellé, la référence, le montant, le statut, le badge « Doublon possible » s'il y a lieu, et avec
quelles écritures la ligne est rapprochée (ou le nombre de suggestions). Le dernier bloc liste ce qui est
en comptabilité et pas encore à la banque.

Une ligne de relevé de plus de 30 jours non rapprochée est signalée dans « Contrôles », et le nombre de
lignes non rapprochées est rappelé avant de clôturer un mois.
