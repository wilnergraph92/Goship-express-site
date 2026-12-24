# GoShip AI — la file de l'équipe pour les demandes d'aide (Phase 7, incrément 1)

> **Statut** : candidat de développement, éprouvé sur des **bases jetables seulement** (16/12/2026,
> autorisation « Finir la Phase 6, puis la Phase 7 si tout est bon » ; CI, bases jetables, mode démo ;
> aucun fournisseur d'IA, aucun envoi). `outils/goship-ai/sql/goship-ai-support.sql` n'est **pas** dans
> `outils/migrations.txt`. **Installé sur le projet d'essai E** le 23/12/2026 (« toute installation sur E »,
> `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` sections 33 à 40) ; ni en préproduction, ni en production. Son installation ailleurs demande une
> autorisation écrite qui nomme l'environnement.

## 1. Ce que ça fait

La Phase 5 laisse un client connecté demander l'aide d'une personne (`assistant_demander_dossier`) ; le
dossier naît « ouvert » et rien ne le faisait avancer. Ce fichier donne à l'équipe **trois fonctions**,
et rien d'autre :

| Fonction | Rôle | Porte (P7-D1 : `support.view` / `support.manage`) |
|---|---|---|
| `support_file(filtres, page)` | la file : 50 par page, priorité haute d'abord puis la plus ancienne ; compteurs (ouvert, pris en charge, résolu, fermé, haute, non assignés, à moi) | voir |
| `support_fiche(numero)` | la demande, l'historique vu par le client, les interventions de l'équipe (notes comprises), les 20 derniers messages de la conversation où elle est née, les actions possibles | voir |
| `support_changer(numero, action, motif, valeur)` | la **seule** écriture de l'équipe | selon l'action |

Filtres de la file : `statut` (`actifs` par défaut = ouvert + pris en charge, `ouvert`, `pris_en_charge`,
`resolu`, `ferme`, `tous`), `priorite` (`normale`, `haute`), `motif` (ceux de la Phase 5), `assigne`
(`moi`, `personne`). Toute autre clé ou valeur : `INVALID_FILTER`. La file ne montre ni l'e-mail ni le
téléphone du client : son nom et son code.

## 2. Les actions

| Action | De → vers | Qui | Motif |
|---|---|---|---|
| `prendre` | ouvert → pris en charge, **pour soi** | voir | non |
| `resoudre` | pris en charge → résolu | la personne qui l'a, ou qui peut affecter | oui |
| `fermer` | ouvert, pris en charge, résolu → fermé | gérer | oui |
| `rouvrir` | résolu, fermé → ouvert (plus personne ne l'a) | gérer | oui |
| `priorite` | normale ↔ haute (`valeur`), demande non fermée | gérer | oui |
| `affecter` | confier à un collègue (`valeur` = son identifiant) ; **le statut ne change pas** | gérer | oui |
| `noter` | note interne, statut inchangé | voir | la note (5 à 2 000 signes) |

Règles :

- **« Pris en charge » est le geste d'une personne**, jamais d'une affectation ni de l'assistant. Une
  demande confiée à un collègue reste « ouverte » jusqu'à ce qu'il la prenne ; une demande prise par
  quelqu'un et réaffectée repasse « ouverte » pour le nouveau. Le client lit donc « pris en charge »
  seulement quand une personne a pris sa demande (statut honnête de la Phase 5, inchangé).
- `prendre` rejoué par la même personne rend la même demande (`deja: true`), sans nouvelle trace. Une
  demande confiée à un autre : `ALREADY_ASSIGNED`. Toute autre transition interdite : `INVALID_TRANSITION`.
- On affecte seulement à un collègue dont **la liste de permissions du rôle** permet de voir la file
  (`permissions_du_role`, jamais un nom de rôle), et jamais au demandeur : sinon `INVALID_ASSIGNEE`.
- **Personne ne traite une demande à son propre nom** (`PERMISSION_DENIED`), même l'administration : un
  membre de l'équipe qui a ouvert une demande sur son propre compte la laisse à un collègue.
- Motif absent ou hors de 5 à 2 000 signes : `REASON_REQUIRED`.

## 3. Les traces

- `support_interventions` (nouvelle, fermée : RLS sans règle, aucun droit d'API, ni à l'assistant ni
  aux visiteurs) : chaque prise, note, changement de statut, de priorité, affectation, avec son auteur
  et son motif. **Immuable** (`SUPPORT_RECORD_LOCKED`, même depuis le SQL Editor). Elle suit la demande
  en cascade : l'effacement des demandes avec le compte (Phase 5) l'emporte aussi.
- `support_dossiers_historique` (Phase 5) reçoit chaque changement de **statut** : c'est ce que lit le
  client (« Mes demandes d'aide »), sans les notes.
- `support_dossiers` gagne `assigne_a`, `pris_le`, `resolu_le`, `ferme_le`. Son texte, son demandeur,
  sa référence ne changent toujours pas (garde de la Phase 5).
- Le journal d'audit reçoit `support.dossier.<action>` avec le statut avant / après, la priorité et
  « assignée ou non » — **jamais** le résumé, la note ni le motif, qui peuvent citer le client.

## 4. Ce qui n'est pas fait (incréments suivants, chacun sur autorisation)

- **Aucune notification** : ni à l'équipe pour une nouvelle demande, ni au client pour un changement
  de statut. Elles passeront par le moteur de notifications existant, après l'audit du Centre de
  communication ; aucun envoi réel (`GOSHIP-AI-NOTIFICATION-ARCHITECTURE.md`, à écrire).
- **Aucune page** : pas d'onglet dans `admin.html`, pas de copie démo dans `api.js`. La décision P7-D1 est
  prise (24/12/2026) ; l'écran du tableau de bord reste un incrément à autoriser.
- Pas de priorité automatique, pas de routage automatique, pas de délai de réponse imposé.
- `GOSHIP-AI-ESCALATION-SECURITY.md` (revue de sécurité de l'escalade) : à écrire avec les notifications.

## 5. Décisions du propriétaire

| N° | Question | Proposition | État |
|---|---|---|---|
| P7-D1 | Les permissions de la file | `support.view` (voir, prendre, noter, résoudre la sienne) et `support.manage` (fermer, rouvrir, priorité, affecter) dans `permissions_du_role` ; jusque-là, portes provisoires sur `clients.view` / `clients.edit`, dans **une seule** fonction (`support_droit`) | **accordée le 24/12/2026**, mise en œuvre dans le dépôt : `support.view` à l'employé, au gérant, à l'administration ; `support.manage` au gérant et à l'administration (les mêmes rôles qu'avant). Matrice : `supabase.sql` et ses recopies, `api.js` ; `outils/supabase-permissions-support.sql` ferme la chaîne, après les candidates du Centre de communication, dont les empreintes figées pour la revue ne changent pas (choix du propriétaire). Appliquée sur le projet d'essai E le 24/12/2026 (`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`, section 43) ; ni préproduction ni production |
| P7-D2 | Les notifications (équipe, client) | moteur existant, canal e-mail d'abord, éteintes à l'installation | **accordée le 24/12/2026** (l'approche) ; la mise en œuvre est un incrément à venir, après l'audit du Centre de communication, sans envoi réel. **Non implémentée** au 24/12/2026 : aucune notification n'existe pour la file, ni dans le dépôt, ni sur E |
| P7-D3 | Priorité automatique (ex. réclamation → haute) | aucune : la priorité reste un geste de la gérance | **accordée le 24/12/2026** : c'est le comportement actuel. Éprouvée sur base jetable le 24/12/2026 (`essai-goship-ai-support.py`, D bis : une réclamation naît « normale » ; seule `support_changer` écrit la priorité). Sur E : rien de plus à installer (comportement du code déjà en place) |
| P7-D4 | Conservation des demandes fermées et des interventions | jusqu'à la suppression du compte (comme la Phase 5) | **accordée le 24/12/2026** : c'est le comportement actuel (effacement en cascade avec le compte). Éprouvée sur base jetable (`essai-goship-ai-client.py` H par `supprimer_mon_compte` ; `essai-goship-ai-support.py` D pour les interventions) ; non rejouée sur E (aucun compte à supprimer) |
| P7-D5 | Accès de l'équipe à la conversation avec l'assistant | les 20 derniers messages dans la fiche, pour qui voit la file | **accordée le 24/12/2026** : c'est le comportement actuel (`support_fiche`, sous `support.view`). Éprouvée sur base jetable le 24/12/2026 (`essai-goship-ai-support.py`, D bis : 25 messages → les 20 derniers) ; non rejouée sur E |

## 6. Éprouvé / non éprouvé

Éprouvé sur base jetable (`outils/essais-services/essai-goship-ai-support.py`, 42 vérifications depuis P7-D1 : matrice
par rôle, refus de s'installer sur une matrice sans `support.*`, recopie identique à `supabase.sql` ; toute la
chaîne de `migrations.txt` puis noyau, connaissances, données, formation, client, support) : refus de
s'installer sans la Phase 5, rejouable, contrôle `1|1|0|0|3|0|0` ; client, assistant, visiteurs et
`service_role` refusés ; portes par rôle ; parcours complet (prise, reprise idempotente, note, résolution,
fermeture, réouverture, affectation, réaffectation, priorité, filtres, compteurs) ; demande à son propre
nom refusée ; notes jamais chez le client ni dans le journal ; interventions immuables ; aucune table
opérationnelle touchée ; effacement en cascade ; `goship-ai-client.sql` relancé sans perte.

Éprouvé aussi sur le projet d'essai E (23/12/2026) : mêmes corps de fonctions et mêmes droits qu'une base jetable,
un parcours complet en sessions simulées, refus attendus, journal sans texte, nettoyage (`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` sections 33 à 40).

Non éprouvé : la préproduction, la production ; la vraie API PostgREST (les appels passent par le rôle
`authenticated` et le jeton, comme PostgREST, mais sans le serveur) ; toute page.
