---
id: interne.analytics.onglet
categorie: tableau_de_bord
module: analytics
audience: interne
permission_requise: reports.view
sensibilite: guide
langue: fr
titre: L'onglet Analytics et le bouton Encaissements : périodes, modules, variations et exports
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - onglet: analytics
  - fonction: public.analytics_synthese
  - fonction: public.analytics_finances
  - permission: reports.view
---
À quoi il sert : dire ce qui s'est passé sur une période, comparé à la période précédente de même
longueur. La Vue générale dit ce qui se passe maintenant ; Analytics dit ce qui s'est passé. Qui
l'ouvre : la permission de voir les rapports (reports.view : administration et gérance).

Encaissements : le bouton « Encaissements » du groupe Finance du menu ouvre directement Analytics sur le
module Finances : facturé, encaissé, créances (ce qui reste dû), sur la période choisie.

La période : aujourd'hui, 7 ou 30 derniers jours, ce mois-ci, mois précédent, 3, 6 ou 12 derniers mois,
cette année, ou « Personnalisée… » (Du, Au, puis « Appliquer »), en jours de Santo Domingo. Le
découpage des courbes : par jour, par semaine ou par mois. « Actualiser » relit la base ; la page garde
une réponse une minute : ce n'est pas du temps réel.

Les huit modules : Synthèse (chiffres clés), Expéditions, Opérations (délais et étapes), Clients,
Finances (facturé, encaissé, créances), Routes (destinations), Scanner (opérations du poste) et Qualité
des données (ce qui manque ou paraît incohérent dans les saisies).

Lire une variation : chaque chiffre est comparé à la période précédente. Une variation contre zéro n'a
pas de pourcentage (jamais l'infini) : la case dit « nouveau » ou « stable ». Une donnée que la base ne
suit pas (dépenses, résultat, scans échoués, origine d'un colis, cause d'une action requise) est dite
« Non suivis par le système » plutôt que mise à zéro. Il n'y a ni prévision, ni classement du
personnel : ces chiffres décrivent l'activité, pas les personnes.

Les mêmes définitions partout : un même chiffre (colis reçus, facturé, encaissé) a la même définition
dans la Vue générale, Analytics et les rapports, car tous sont comptés par la base.

Exporter et imprimer : « CSV / Excel » télécharge les données du module ouvert ; « Imprimer / PDF »
ouvre l'impression (« Enregistrer en PDF »). Un fichier exporté contient des données de l'entreprise :
seulement aux personnes autorisées, jamais laissé sur un poste partagé.

Les liens : les chiffres viennent des colis, factures, paiements et scans enregistrés dans les autres
onglets ; pour un document à garder ou à imprimer avec des lignes détaillées, c'est l'onglet Rapport ;
pour le résultat comptable (produits, charges), c'est la Comptabilité.

Questions types :
- Comment fonctionne l'onglet Analytics ?
- À quoi sert le bouton Encaissements ?
- Où voir l'encaissé et les créances ?
- Quelle différence entre la vue générale et Analytics ?
- Quels sont les modules d'Analytics ?
- Pourquoi il n'y a pas de pourcentage ?
- Que veut dire non suivis par le système ?
- Comment exporter en Excel ?
- Comment imprimer les analytics en PDF ?
- Pourquoi les chiffres ne bougent pas tout de suite ?
