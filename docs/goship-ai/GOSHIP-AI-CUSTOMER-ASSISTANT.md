# GoShip AI — l'assistant des clients (Phase 5)

> **Statut : candidat de développement.** Construit le 15/12/2026 sur **base jetable et en mode
> démonstration**, dans le même périmètre que la Phase 4 : aucun fournisseur d'IA, rien en préproduction
> ni en production, aucun envoi. Installé le 16/12/2026 sur le projet d'essai E (autorisation de ce jour,
> `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` sections 25 à 32), canal des visiteurs éteint. L'écran de l'application mobile
> (dépôt séparé) n'est pas fait. Ce document décrit ce qui est fait et ce qui reste à autoriser.
> Sécurité : `GOSHIP-AI-CUSTOMER-SECURITY.md`. Demande d'aide humaine : `GOSHIP-AI-HUMAN-ESCALATION.md`.

## 1. Ce que voit la personne

Un bouton « Une question ? » en bas à droite de la **page Support** et de **Mon compte**
(`assets/js/assistant-client.js`, style `gs-aide__*` en fin de `assets/css/site.css`). Il ouvre une
petite fenêtre :

| Partie | Visiteur (sans compte) | Client connecté |
|---|---|---|
| Introduction | ce que l'assistant peut dire sans compte (services, suivi d'un numéro) | ses colis, ses factures ; « ne modifie rien dans votre compte » |
| Question libre | fonction `assistant-client`, canal des visiteurs | fonction `assistant-client`, sa session |
| « Parler à une personne » | « connectez-vous, ou écrivez-nous depuis la page Contact » ; rien n'est enregistré | formulaire : sujet, numéro de colis ou de facture (facultatif), demande → dossier « ouvert » |
| « Mes demandes d'aide » | — | la liste et le statut que la base rend (`mes_dossiers_support`) |

Sans fournisseur d'IA (cas actuel), une question reçoit la phrase `MODEL_UNAVAILABLE` (« L'assistant ne
répond pas encore aux questions : aucun modèle d'IA n'est branché. Vous pouvez parler à une
personne. ») : rien n'est inventé. La demande d'aide humaine **marche sans fournisseur** : elle ne passe
pas par le modèle.

Le bouton n'apparaît qu'en démonstration, ou si `config.js` porte `assistantClient: true` (décision écrite à
part), et alors **pour un client connecté seulement** : un visiteur non connecté ne le voit que si `config.js` porte
aussi `assistantVisiteurs: true` (posé le 26/12/2026 avec `assistantClient`, décision du propriétaire, avant l'anti-robot). En production, la page Support charge `api.js` et `assistant-client.js`, qui
s'arrêtent aussitôt. Les textes sont les clés `assistant-…` de
`outils/generateur/pages/textes-compte.html`, traduits en anglais, espagnol et créole
(`outils/traductions/*.json`) comme le reste du site ; les traductions sont à relire par une personne de
langue maternelle.

## 2. Ce que l'assistant lit (contexte `client`)

Tout en lecture seule (transaction en lecture seule, couche 3 de la Phase 3), sur **le compte connecté
seulement** : aucune fonction ne prend un identifiant de client en paramètre.

| Outil | Fonction de la base | Ce qu'il rend | Ce qu'il ne rend jamais |
|---|---|---|---|
| `rechercher_connaissances` | `assistant_rechercher_connaissances` | fiches `VERIFIED`, audiences `public` et `client` | une fiche `interne` |
| `mes_colis` | `assistant_mes_colis` | le résumé de « Mon compte » (`mon_resume`) et ses derniers colis (en cours, livrés, tous ; 20 au plus) | les colis d'un autre ; une note au-delà de 200 signes |
| `mes_factures` | `assistant_mes_factures` | ses factures (`mes_factures` : totaux, payé, solde tels que la base les calcule) | le lien de paiement, la note interne |
| `mes_dossiers` | `assistant_mes_dossiers` | ses demandes d'aide et leur statut | celles d'un autre |
| `suivre_colis` | `assistant_suivre_colis` | le suivi public d'un numéro, comme la page de suivi | le nom ou le compte du client |

Le visiteur n'a que `rechercher_connaissances` (fiches `public`) et `suivre_colis`. Le catalogue est
dans `outils/goship-ai/supabase/functions/_shared/catalogue.mjs` ; le modèle qui demande un autre outil
reçoit `TOOL_NOT_ALLOWED`, et la base le refuserait de toute façon (rôle sans droit).

## 3. Ce que l'assistant ne fait jamais

- Il **n'écrit rien** : ni colis, ni facture, ni paiement, ni compte, ni pré-alerte. Le modèle n'a
  **aucun** outil d'écriture ; la seule écriture du canal des clients, la demande de dossier, part du
  bouton de la personne et est vérifiée par la base.
- Il **ne promet rien** : un dossier est « ouvert » ; il n'est « pris en charge » que lorsque la base le
  dit (Phase 7, la file de l'équipe). Les consignes (`consignes.mjs`, `DONNEES_CLIENT`) interdisent
  d'annoncer un délai, un remboursement ou une décision.
- Il **ne change aucune règle** : prix, tarifs, frais, règles légales, fiscales, de sécurité ou
  d'affaires restent dans la base.
- Il **ne calcule aucun chiffre** : un solde, un total, un statut est celui que la base a rendu.

## 4. Fichiers

| Fichier | Rôle |
|---|---|
| `outils/goship-ai/sql/goship-ai-noyau.sql` | canal des visiteurs : rôle `goship_assistant_visiteur`, branche de `assistant_avant_requete`, `assistant_moi()`, quotas, réglages, purge |
| `outils/goship-ai/sql/goship-ai-connaissances.sql` | audience `public` pour le contexte `visiteur` |
| `outils/goship-ai/sql/goship-ai-client.sql` | **nouveau, candidat** (hors de `migrations.txt`) : outils du client, `support_dossiers`, demande de dossier, `mes_dossiers_support`, effacement avec le compte |
| `outils/goship-ai/supabase/functions/_shared/*.mjs` | champs `visiteur`, `action`, `motif`, `reference` ; empreinte d'adresse ; transport du visiteur ; messages en quatre langues |
| `assets/js/api.js` | `API.assistantClient` (`actif`, `demander`, `mesDossiers`) dans les trois modes ; copie démo `assistantClientDemo` |
| `assets/js/assistant-client.js` | la fenêtre |
| `outils/generateur/build.py` | les deux scripts et les textes sur toutes les pages du site depuis le 26/12/2026 (`avec_assistant`, demande du propriétaire ; d'abord Support et Mon compte seuls), jamais sur le tableau de bord |

Ordre d'installation sur une base (quand il sera autorisé) : `goship-ai-noyau.sql`,
`goship-ai-connaissances.sql`, `goship-ai-donnees.sql`, puis `goship-ai-client.sql` ; contrôle final
attendu : `5|0|t|t|0`.

## 5. Essais

| Banc | Résultat | Ce qu'il éprouve |
|---|---|---|
| `essai-goship-ai-client.py` (base jetable, PostgREST réel) | 144/144 | canal des visiteurs, quotas, purge, lectures du client, isolement entre clients, dossiers, plafonds, immuabilité, effacement avec le compte, API réelle, et le noyau Edge de bout en bout (`essai-goship-ai-client-bout-en-bout.mjs`) |
| `essai-goship-ai-noyau.mjs` (node:test) | 34/34 | catalogue, canal des visiteurs, action dossier, consignes |
| `essai-assistant-client-navigateur.mjs` (Chromium, démo) | 29/29 | visibilité, visiteur, cliente, refus, plafonds, rejeu, copie démo contre les vraies réponses de la base, anglais, téléphone, aucune requête vers Supabase |
| non-régression | voir la PR | `essai-goship-ai.py`, `-connaissances.py`, `-donnees.py`, `-formation.py`, `essai-assistant-navigateur.mjs` |

## 6. Reste à autoriser

1. Installation de `goship-ai-client.sql` (et des nouvelles versions de `-noyau` et `-connaissances`)
   sur le projet d'essai E, puis en préproduction.
2. Protection anti-robot : Cloudflare Turnstile, **en service en production depuis le 26/12/2026** (clés et
   signature du canal posées, essais au §6 de `GOSHIP-AI-ANTI-ROBOT.md`). Le canal des visiteurs est allumé en
   production depuis le 26/12/2026 (décision du propriétaire), avec les quotas par défaut.
3. `assistantClient: true` sur un site configuré (clients connectés), puis `assistantVisiteurs: true` une fois le
   canal des visiteurs ouvert.
4. Les décisions listées dans `GOSHIP-AI-CUSTOMER-SECURITY.md` §6 et `GOSHIP-AI-HUMAN-ESCALATION.md` §5.
5. L'écran de l'application mobile (dépôt `goship-express-app`).
6. Un fournisseur d'IA (décision A3).
