---
id: interne.rapports.onglet
categorie: tableau_de_bord
module: rapports
audience: interne
permission_requise: reports.view
sensibilite: guide
langue: fr
titre: L'onglet Rapport : afficher, imprimer, enregistrer un rapport et l'historique des modifications
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - onglet: rapports
  - fonction: public.rapport_donnees
  - fonction: public.historique_modifications
  - permission: reports.view
---
À quoi il sert : produire un document sur une période (colis, factures, paiements, clients, événements,
activité), l'imprimer ou en faire un PDF, et le refaire à volonté. Qui peut quoi : voir, imprimer, PDF
(reports.view) ; créer et enregistrer (reports.create : administration et gérance) ; modifier et
supprimer un rapport enregistré (administration) ; historique des modifications (audit_logs.view :
administration seulement).

Un rapport, c'est une question à la base : on choisit une période, deux filtres et un type ; la base
compte tout et rend les lignes page par page (50 à l'écran, jusqu'à 2 000 pour le papier). Rien n'est
calculé par la page.

Période : aujourd'hui, journalier, hebdomadaire (du lundi au dimanche), mensuel, trimestriel, annuel ou
personnalisée, en jours de Santo Domingo. Filtres : statut du colis (en attente, c'est-à-dire reçu ou
emballé ; en transit ; disponible ; livré ; action requise) et paiement / facture (payé, impayé,
annulé, supprimé). Type : rapport complet, colis, factures, paiements, clients, événements ou activité
du système. Puis « Afficher ».

Imprimer et PDF : le résultat montre ses chiffres clés et ses sections ; choisir la page (A4
automatique, portrait ou paysage), puis « Imprimer » ou « PDF ». Le papier porte un pied de page et
« Page 2 / 5 ». Le PDF est celui de la fenêtre d'impression du navigateur ou de l'application de
bureau. « Détails » montre les lignes ; « Fermer » revient au formulaire.

Créer et enregistrer : « Créer un rapport » ouvre une fenêtre : nom, type, période, dates, filtres et
données à inclure (colis, factures, paiements, activités, clients, événements des colis, statistiques
financières), puis « Générer le rapport ». « Enregistrer ce rapport » garde sa définition, pas ses
chiffres : il se relit avec ses dates à chaque ouverture. Supprimer un rapport n'efface que lui, jamais
les colis, factures ou paiements.

Factures et colis supprimés : le filtre « supprimé » les lit dans le journal d'audit. Ils ne sont
jamais comptés dans le facturé.

L'activité du système : le type « activité » lit le journal d'audit, ligne par ligne, en ne montrant que
ce que le rôle a le droit de voir.

L'historique des modifications (administration) : chaque modification d'un colis ou d'une facture, avec
qui, quand, l'ancienne et la nouvelle valeur, et le motif. Filtres : numéro de colis ou de facture,
dates, objet (colis, factures), administrateur. Ce journal ne se modifie ni ne s'efface, et n'est
jamais montré au client.

Les liens : les données viennent des onglets Colis, Factures et Clients et du journal ; pour comparer
deux périodes en courbes, c'est Analytics ; pour les états financiers, c'est la Comptabilité.

Questions types :
- Comment fonctionne l'onglet Rapport ?
- Comment faire un rapport mensuel ?
- Comment imprimer un rapport en PDF ?
- Comment enregistrer un rapport ?
- Un rapport enregistré garde-t-il ses chiffres ?
- Qui peut supprimer un rapport ?
- Comment voir les factures supprimées ?
- Comment savoir qui a modifié un colis ou une facture ?
- Où est l'historique des modifications ?
- Quels types de rapports existent ?
