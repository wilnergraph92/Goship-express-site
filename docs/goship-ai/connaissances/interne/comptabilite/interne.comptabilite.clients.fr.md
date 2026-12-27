---
id: interne.comptabilite.clients
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.view
sensibilite: guide
langue: fr
titre: La rubrique Clients de la comptabilité : créances et compte d'un client
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.compta_creances_agees
  - fonction: public.compta_compte_client
  - fonction: public.noter_devise_recue
  - permission: accounting.view
  - fichier: assets/js/compta.js
---
La rubrique « Clients » de « Comptabilité » montre ce que doivent les clients, en dollars (USD).

Le bloc « Ce que doivent les clients » :
- Une ligne par client qui doit quelque chose, classée par ancienneté de la facture : 0 à 30 jours,
  31 à 60 jours, 61 à 90 jours, plus de 90 jours, puis le total.
- En haut : le total dû, le solde du compte Clients de la comptabilité, et un badge « Concorde avec le
  compte Clients » ou « Ne concorde pas ». S'ils ne concordent pas, signalez-le à l'administration :
  la rubrique « Contrôles » le montre aussi.
- Cliquez sur la ligne d'un client pour ouvrir son compte.

Le bloc « Le compte d'un client » : tapez un code GSE, un nom ou un téléphone, cliquez sur
« Chercher », puis choisissez le client. Son compte montre :
- Le reste dû selon ses factures et le solde de son compte Clients, avec « Concorde avec les factures »
  ou non.
- Ses factures : numéro, date, montant, payé, reste dû, statut.
- Ses paiements : date, montant, moyen, annulé ou non.

« Devise reçue » (sur un paiement non annulé, pour qui peut enregistrer des paiements) : quand un
paiement MonCash, NatCash ou Azul a été reçu en gourdes (HTG) ou en pesos (DOP), notez la devise et le
montant réellement entrés en caisse, et une note si besoin. L'écriture du paiement est refaite : l'écart
avec la valeur de la facture va au gain ou à la perte de change. Cela se fait une seule fois par
paiement ; pour corriger, annulez le paiement et enregistrez-le de nouveau.

On n'enregistre ni facture ni paiement ici : ils se font depuis les onglets Factures et Encaissements,
et la comptabilité les suit toute seule.
