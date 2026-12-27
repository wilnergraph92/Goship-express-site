# GoShip AI — la demande d'aide humaine (Phase 5)

> **Statut : candidat de développement**, base jetable et mode démonstration (15/12/2026), puis projet
> d'essai E (16/12/2026 : une demande d'essai ouverte par la vraie API, puis supprimée ; `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`).
> La file de l'équipe et les notifications sont la Phase 7 : aujourd'hui, **personne n'est prévenu**
> et aucun dossier ne passe à « pris en charge » sans une écriture de l'équipe qui n'existe pas encore.

## 1. Le parcours

1. Le client connecté appuie sur « Parler à une personne » dans la fenêtre de l'assistant.
2. Il choisit un sujet (`colis`, `livraison`, `facture`, `paiement`, `compte`, `pre_alerte`,
   `reclamation`, `autre`), donne s'il veut un numéro de colis ou de facture, et décrit sa demande
   (5 à 1 000 signes ; la dernière question posée est proposée).
3. La page envoie à `assistant-client` : `{message, action: "dossier", motif, reference?, langue, cle,
   conversation?}`. La fonction **n'appelle pas le modèle** : elle appelle directement
   `assistant_demander_dossier` (rôle `goship_assistant`, jeton du client).
4. La base vérifie, dans l'ordre : contexte client, droit du compte, motif, résumé, langue, clé, puis
   (sous verrou par compte) la même clé déjà utilisée → même dossier (`deja: true`) ; la conversation
   est la sienne ; plafonds (trois demandes en cours, cinq par 24 h → `SUPPORT_LIMIT`) ; la référence est
   un colis ou une facture **du compte** (sinon `REFERENCE_NOT_FOUND`, la même réponse pour celle d'un
   autre client que pour un numéro qui n'existe pas).
5. Elle enregistre le dossier `AS-000001`… (`support_dossiers`, statut `ouvert`), une ligne
   d'historique (`creation`) et une ligne de `journal_audit` (`support.dossier.creation` : numéro,
   motif, statut, **jamais le texte**).
6. La fenêtre dit : « Demande AS-000001 enregistrée. Statut : ouverte — personne ne l'a encore prise en
   charge ; l'équipe vous répondra. » et la liste « Mes demandes d'aide » se relit.

Un visiteur ne peut pas ouvrir de dossier : 401 `ESCALATION_REQUIRES_ACCOUNT`, et la fenêtre l'invite à
se connecter ou à écrire depuis la page Contact. Rien n'est enregistré.

## 2. Le statut honnête

| Statut | Qui le pose | Ce que le client lit |
|---|---|---|
| `ouvert` | la base, à la création | « Ouverte — en attente de l'équipe » |
| `pris_en_charge` | **l'équipe** (Phase 7 ; aucune fonction ne le pose aujourd'hui, le banc le vérifie) | « Prise en charge par l'équipe » |
| `resolu`, `ferme` | l'équipe (Phase 7) | « Résolue », « Fermée » |

L'assistant lit le statut par l'outil `mes_dossiers` et le rend tel quel (`pris_en_charge` booléen). Les
consignes lui interdisent de dire qu'une personne s'en occupe tant que la base ne le dit pas.

## 3. Les tables

- `support_dossiers` : numéro (`AS-` + séquence), demandeur, contexte, conversation, motif, priorité
  (`normale`), résumé, référence (type, identifiant, numéro), langue, statut, clé (unique par
  demandeur), dates. **Fermée** à tous les rôles d'API ; seul le statut peut changer
  (`support_dossier_garde` : `SUPPORT_RECORD_LOCKED`, même depuis le SQL Editor).
- `support_dossiers_historique` : immuable (`support_historique_immuable`).
- Effacement : `support_effacer_dossiers` (déclencheur sur la suppression du compte) efface ses
  dossiers avec ses conversations ; `supprimer_mon_compte` n'est pas redéfinie ; le journal d'audit, sans
  texte, reste.

## 4. Mode démonstration

`assistantClientDemo` (`api.js`) copie les mêmes refus, plafonds, rejeu et forme de réponse, dans
`localStorage` (`gse-assistant-dossiers-demo`). Personne ne prend un dossier en démonstration. Le banc
navigateur compare ses clés aux vraies réponses de la base.

## 5. Décisions du propriétaire avant la mise en service

1. **La file de l'équipe** (Phase 7) : qui voit les dossiers, avec quelle permission (proposition :
   `support.view`, `support.manage` — **non ajoutées** : `permissions_du_role` ne change pas sans votre
   accord), comment un dossier passe à « pris en charge », « résolu », « fermé ». *Le 16/12/2026,
   l'incrément 1 de la Phase 7 écrit cette file sur base jetable avec des portes provisoires :
   `GOSHIP-AI-SUPPORT-WORKFLOW.md` (décision P7-D1). Le 24/12/2026, P7-D1 est accordée : `support.view` et
   `support.manage` sont ajoutées à `permissions_du_role` dans le dépôt.*
2. **Les notifications** : prévenir l'équipe d'un nouveau dossier, prévenir le client d'un changement
   de statut (moteur de notifications existant ; aucun envoi aujourd'hui).
3. **Les plafonds** : trois en cours, cinq par 24 h (valeurs de départ, écrites dans la fonction).
4. **La conservation** des dossiers résolus (aujourd'hui : jusqu'à la suppression du compte).
5. **L'équipe dans l'assistant des clients** : un compte de l'équipe peut aujourd'hui ouvrir un dossier
   sur son propre compte (même porte que la Phase 1, `peut('clients.view')`) ; à garder ou à refuser.
