---
id: interne.clients.onglet
categorie: tableau_de_bord
module: clients
audience: interne
permission_requise: clients.view
sensibilite: guide
langue: fr
titre: L'onglet Clients : la liste, la fiche d'un client, ses attributs et ses liens
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - onglet: clients
  - fonction: public.clients_soldes
  - permission: clients.view
---
À quoi il sert : retrouver un client, lire sa situation (colis, factures, solde) et partir de lui pour
agir. Qui l'ouvre : la permission de voir les clients (clients.view). Les montants ne s'affichent
qu'avec le droit de voir les factures ; le numéro du document d'identité, seulement avec le droit de
modifier les clients (clients.edit).

La liste : identifiant (code GSE suivi de chiffres) et date d'inscription, nom, colis en cours, poids
en cours, dernière activité et, avec le droit de voir les factures, facturé, payé et solde. Ces chiffres
viennent de la base. Le chiffre à côté de « Clients » dans le menu est le nombre de clients inscrits.

Chercher, filtrer, trier : recherche par code client, nom, téléphone, e-mail ou ville. Filtre : tous,
avec des colis en cours, avec un solde à payer. Tri : inscrits récemment, activité récente, solde le
plus élevé, le plus de colis en cours, nom de A à Z.

Les attributs d'un client (sa fiche) : identifiant GSE, nom, date d'inscription, langue (celle de ses
messages, factures et étiquettes), téléphone, e-mail, adresse, ville, pays, sexe et type de document
(passeport ou cédula) donnés à l'inscription, numéro du document (donnée sensible), situation (colis en
cours, poids, facturé, payé, solde, dernière activité), ses derniers colis, ses factures et leurs
paiements. Le client ne modifie ni son sexe, ni son document après l'inscription.

Les gestes depuis la fiche (selon le rôle) : « Ses colis » (onglet Colis filtré sur lui), « Ses
factures » (ses factures), « + Colis » (enregistrement d'un colis déjà rempli avec lui).

Profil incomplet : un client inscrit avec Google peut manquer de pays, ville ou téléphone. Tant que son
profil n'est pas complet (nom, téléphone, pays, ville), il ne peut pas annoncer de pré-alerte ; son
espace et l'application lui demandent de le compléter.

Comptes supprimés : un client qui supprime son compte depuis l'application voit son profil vidé
(« Compte supprimé »), mais son code client, ses colis livrés et ses factures restent. La suppression
est refusée tant qu'un colis n'est pas livré ou qu'une facture a un solde.

Le rôle d'un compte de l'équipe ne se change pas ici : c'est l'onglet Équipe.

Protéger les données : téléphone, adresse, e-mail, date de naissance et document sont des données
personnelles. Ne les donner qu'au client lui-même après avoir vérifié son identité, jamais à un tiers.
L'adresse du profil n'est jamais imprimée sur une étiquette.

Questions types :
- Comment fonctionne l'onglet Clients ?
- Comment trouver un client ?
- Comment voir le solde d'un client ?
- Comment voir les colis d'un client ?
- Comment enregistrer un colis pour un client ?
- Pourquoi je ne vois pas le numéro de document ?
- Pourquoi un client ne peut pas faire de pré-alerte ?
- Que veut dire profil incomplet ?
- Que se passe-t-il quand un client supprime son compte ?
- Quels sont les attributs d'un client ?
