# GoShip AI — Rapport complet de la Phase 7

> Rapport de synthèse rédigé le 24/12/2026 à la demande du propriétaire. Il résume ce qui a été fait,
> prouvé, décidé et laissé ouvert pendant la Phase 7 (support humain et alertes), d'après les documents de
> `docs/goship-ai/`, les bancs d'essai, les essais sur le projet d'essai et l'historique Git. Les détails
> restent dans les documents cités ; en cas d'écart, ces documents et le code font foi. Rapport précédent :
> `GOSHIP-AI-RAPPORT-PHASE-2.md`.

---

## Sommaire

1. Résumé pour la direction
2. Chronologie et autorisations
3. Ce que la Phase 7 devait faire
4. Le point de départ : la demande d'aide de la Phase 5
5. Ce qui a été construit : la file de l'équipe
6. Les permissions de la file (décision P7-D1)
7. Les traces et la confidentialité
8. Preuves sur base jetable et en CI
9. Essais sur le projet Supabase d'essai (E)
10. Les tâches du cahier, une par une
11. Critères d'acceptation
12. Ce qui reste en place, et comment le retirer
13. Risques résiduels et constats
14. Ce qui reste à faire, et les décisions attendues
15. Index des documents et des fichiers

---

## 1. Résumé pour la direction

**La Phase 7 n'est pas terminée.** Sa première moitié l'est : quand un client demande à parler à une
personne, l'équipe a maintenant une file pour voir ces demandes, les prendre à son nom, les noter, les
résoudre, les fermer ou les rouvrir, les prioriser et les confier à un collègue. Sa seconde moitié n'est
pas commencée : **personne n'est prévenu** d'une nouvelle demande, ni l'équipe ni le client, et la file
n'a **pas encore d'écran** dans le tableau de bord.

Ce qui est acquis :

- **Le statut est honnête.** Le client ne lit « pris en charge » qu'après qu'une personne a réellement pris
  sa demande. Ni une affectation, ni l'assistant, ni une règle automatique ne peuvent poser ce statut.
- **Les droits sont dédiés.** Deux permissions, `support.view` et `support.manage`, accordées par le
  propriétaire le 24/12/2026 (décision P7-D1), aux mêmes rôles qu'avant. Personne ne traite une demande
  ouverte à son propre nom, pas même l'administration.
- **Tout est tracé, sans exposer le client.** Chaque geste de l'équipe est inscrit dans une table immuable.
  Le journal d'audit garde le geste, jamais le texte de la demande ni la note.
- **Éprouvé** sur base jetable (banc de 42 vérifications, en CI à chaque PR) et sur le projet d'essai E
  (parcours complet le 23/12/2026 ; nouvelles permissions appliquées et testées compte par compte le
  24/12/2026).

Rien n'est installé en préproduction ni en production. Aucun message n'a été envoyé, aucun fournisseur
d'IA n'est branché.

---

## 2. Chronologie et autorisations

| Date | Étape | Autorisation | Trace |
|---|---|---|---|
| 16/12/2026 | Incrément 1 : la file de l'équipe, sur bases jetables et en CI | « Finir la Phase 6, puis la Phase 7 si tout est bon » | commit `bf568cd`, fusionné par la PR 114 le 23/12/2026 |
| 23/12/2026 | Installation sur le projet d'essai E, parcours complet en sessions simulées | « toute installation sur E » | PR 115 ; `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` sections 33 à 40 |
| 24/12/2026 | Décisions P7-D1 à P7-D5 accordées | « décision accordé : … les décisions P7-D1 à P7-D5 » ; choix « Implémenter dans le dépôt » puis « Nouveau fichier » | `GOSHIP-AI-SUPPORT-WORKFLOW.md` §5 |
| 24/12/2026 | P7-D1 dans le dépôt : `support.view`, `support.manage` | « Commencer P7-D1 » | PR 122 (commits `7d54b04`, `0ff3137`) |
| 24/12/2026 | P7-D1 appliquée sur E et testée | « Fusionner la PR 122 et appliquer sur E » | PR 123 ; `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` section 43 |

Chaque étape avait son autorisation propre ; aucune n'a servi pour la suivante.

---

## 3. Ce que la Phase 7 devait faire

Le cahier (`GOSHIP-AI-MASTER-PROJECT.md`, « Phase 7 — Human Support and Alert Management ») :

- **But** : relier les escalades de l'IA à des équipes de support humaines autorisées.
- **Tâches** : (1) auditer et réutiliser le Centre de communication ; (2) définir les déclencheurs
  d'escalade, client et interne ; (3) créer des dossiers avec leur contexte ; (4) règles de priorité et de
  routage ; (5) prévenir le personnel autorisé par des canaux vérifiés ; (6) garder l'historique de la
  conversation et des interventions ; (7) suivre le statut exactement ; (8) appliquer des permissions au
  niveau du dossier ; (9) gérer les pannes de fournisseur et les nouvelles tentatives ; (10) éviter les
  dossiers et les notifications en double.
- **Livrables** : `GOSHIP-AI-SUPPORT-WORKFLOW.md`, `GOSHIP-AI-NOTIFICATION-ARCHITECTURE.md`,
  `GOSHIP-AI-ESCALATION-SECURITY.md`.
- **Critères d'acceptation** : les escalades sont traçables, les notifications sont vérifiables, et
  l'assistant ne prétend jamais à tort qu'une personne a accepté un dossier.

La feuille de route (`GOSHIP-AI-IMPLEMENTATION-ROADMAP.md`) précise : l'e-mail seulement après autorisation
du Centre de communication en production.

---

## 4. Le point de départ : la demande d'aide de la Phase 5

La Phase 5 (`GOSHIP-AI-HUMAN-ESCALATION.md`) laissait un client **connecté** appuyer sur « Parler à une
personne » :

- il choisit un sujet (colis, livraison, facture, paiement, compte, pré-alerte, réclamation, autre),
  éventuellement un numéro de colis ou de facture **de son compte**, et décrit sa demande ;
- `assistant_demander_dossier` crée la demande `AS-000001`… au statut « ouvert », sans appeler le modèle ;
- une même clé d'envoi rend la même demande (pas de doublon) ; plafonds : trois demandes en cours, cinq
  par 24 heures ;
- un visiteur ne peut pas ouvrir de demande (401 `ESCALATION_REQUIRES_ACCOUNT`).

Ce qui manquait : **personne ne pouvait faire avancer une demande.** Aucune fonction ne posait « pris en
charge », « résolu » ou « fermé ». C'est ce que la Phase 7 apporte.

---

## 5. Ce qui a été construit : la file de l'équipe

Un fichier, `outils/goship-ai/sql/goship-ai-support.sql` (candidat de développement, **hors** de
`outils/migrations.txt`), qui donne à l'équipe trois fonctions et rien d'autre :

| Fonction | Rôle | Permission |
|---|---|---|
| `support_file(filtres, page)` | la file : 50 par page, priorité haute d'abord puis la plus ancienne ; compteurs (ouvert, pris en charge, résolu, fermé, haute, non assignées, à moi) ; filtres statut, priorité, sujet, « à moi » / « personne » | `support.view` |
| `support_fiche(numero)` | la demande, l'historique vu par le client, les interventions de l'équipe (notes comprises), les 20 derniers messages de la conversation avec l'assistant, les actions possibles | `support.view` |
| `support_changer(numero, action, motif, valeur)` | la **seule** écriture de l'équipe | selon l'action |

Les actions :

| Action | De → vers | Permission | Motif |
|---|---|---|---|
| `prendre` | ouvert → pris en charge, **pour soi** | `support.view` | non |
| `noter` | note interne, statut inchangé | `support.view` | la note (5 à 2 000 signes) |
| `resoudre` | pris en charge → résolu | la personne qui l'a, ou qui peut affecter | oui |
| `fermer` | ouvert, pris en charge, résolu → fermé | `support.manage` | oui |
| `rouvrir` | résolu, fermé → ouvert (plus personne ne l'a) | `support.manage` | oui |
| `priorite` | normale ↔ haute, demande non fermée | `support.manage` | oui |
| `affecter` | confier à un collègue ; **le statut ne change pas** | `support.manage` | oui |

Règles qui portent le « statut honnête » :

- **« Pris en charge » est le geste d'une personne.** Une demande confiée à un collègue reste « ouverte »
  jusqu'à ce qu'il la prenne ; une demande prise puis réaffectée repasse « ouverte » pour le nouveau.
- `prendre` rejoué par la même personne rend la même demande, sans nouvelle trace ; une demande confiée à
  un autre est refusée (`ALREADY_ASSIGNED`) ; toute autre transition interdite : `INVALID_TRANSITION`.
- On n'affecte qu'à un collègue dont la liste de permissions du rôle permet de voir la file, jamais au
  demandeur (`INVALID_ASSIGNEE`).
- **Personne ne traite une demande à son propre nom** (`PERMISSION_DENIED`).
- La file ne montre ni l'e-mail ni le téléphone du client : son nom et son code.

Ce qui n'a **pas** été construit, volontairement : priorité automatique, routage automatique, délai de
réponse imposé, notifications, écran du tableau de bord, copie de démonstration.

---

## 6. Les permissions de la file (décision P7-D1)

**Avant le 24/12/2026** : portes provisoires, dans une seule fonction (`support_droit`), sur des
permissions existantes — `clients.view` pour voir et prendre, `clients.edit` pour gérer. Le changement de
`permissions_du_role` attendait l'accord du propriétaire.

**Décision du 24/12/2026** (accordée, puis précisée par deux choix du propriétaire : « Implémenter dans le
dépôt », puis « Nouveau fichier ») :

| Permission | Employé | Gérant | Administration | Client |
|---|---|---|---|---|
| `support.view` (voir, prendre, noter, résoudre la sienne) | oui | oui | oui | non |
| `support.manage` (fermer, rouvrir, priorité, affecter) | non | oui | oui | non |

Ce sont **les mêmes rôles qu'avec les portes provisoires** : pour l'équipe, rien ne change dans les faits ;
ce qui change, c'est qu'on peut désormais donner ou retirer l'accès à la file sans toucher à l'accès aux
fiches clients.

Mise en œuvre (PR 122) :

- la liste de chaque rôle est mise à jour dans `outils/supabase.sql` (qui fait foi), ses trois recopies
  (`supabase-naissance.sql`, `supabase-suivi-externe.sql`, `supabase-compta.sql`) et la copie de
  démonstration d'`assets/js/api.js` ;
- **une nouvelle migration en fin de chaîne**, `outils/supabase-permissions-support.sql`. Pourquoi : les
  candidates 007, 008 et 010 du Centre de communication redéfinissent aussi `permissions_du_role`, et leurs
  empreintes sont figées pour la revue PostgreSQL. Le propriétaire a choisi de ne pas y toucher ; le
  nouveau fichier passe après elles et recopie mot pour mot la version de `supabase.sql`. Sans les
  candidates (comme en production), `supabase-compta.sql` porte déjà la même liste et ce fichier ne change
  rien ;
- `goship-ai-support.sql` lit les nouvelles permissions, et **refuse de s'installer** sur une base dont la
  liste ne les connaît pas (sinon la file serait fermée à toute l'équipe sans le dire) ;
- les contrôles de production suivent la chaîne : `controle-securite.sql` (témoin n° 65), `sonder.sh`
  (migration sans témoin visible avec la clé publique), README (ordre de la chaîne), et les bancs
  `essai-production.py` et `pannes-restauration.py` (le script de production s'arrête à la première
  candidate ; les bancs font de même).

---

## 7. Les traces et la confidentialité

- **`support_interventions`** (nouvelle) : chaque prise, note, changement de statut, de priorité,
  affectation, avec son auteur et son motif. **Immuable** (`SUPPORT_RECORD_LOCKED`, même depuis le SQL
  Editor). Fermée : aucun droit d'API, ni pour l'assistant ni pour les visiteurs.
- **`support_dossiers_historique`** (Phase 5) reçoit chaque changement de statut : c'est ce que le client
  lit dans « Mes demandes d'aide », **sans les notes**.
- **`support_dossiers`** gagne `assigne_a`, `pris_le`, `resolu_le`, `ferme_le`. Le texte, le demandeur et la
  référence d'une demande ne changent toujours pas.
- **Journal d'audit** : `support.dossier.<action>` avec le statut avant / après, la priorité et « assignée
  ou non » — **jamais** le résumé, la note ni le motif, qui peuvent citer le client.
- **Effacement** : demandes, historique et interventions suivent le compte du client en cascade (décision
  P7-D4) ; le journal d'audit, sans texte, reste.

---

## 8. Preuves sur base jetable et en CI

Banc `outils/essais-services/essai-goship-ai-support.py`, **42 vérifications**, lancé en CI à chaque PR
(job « Base — goship-ai-support » d'`essais.yml`). Il installe toute la chaîne de `migrations.txt`, puis le
noyau, les connaissances, les données, la formation, le client et la file. Il vérifie notamment :

- le refus de s'installer sans la Phase 5, et sans `support.*` dans la liste des permissions ;
- que le fichier se rejoue sans perte, et son contrôle de fin ;
- la liste des permissions rôle par rôle, et que la recopie de la nouvelle migration est identique à
  `supabase.sql` ;
- que le client, l'assistant, les visiteurs et `service_role` sont refusés ;
- les portes de chaque action, par rôle ;
- le parcours complet : prise, reprise sans doublon, note, résolution, fermeture, réouverture,
  affectation, réaffectation, priorité, filtres, compteurs ;
- le refus d'une demande à son propre nom ;
- que les notes n'apparaissent jamais chez le client ni dans le journal ;
- que les interventions sont immuables, qu'aucune table opérationnelle n'est touchée, que l'effacement se
  fait en cascade, et que `goship-ai-client.sql` relancé ne perd rien.

Bancs de non-régression relancés pour P7-D1 (24/12/2026), tous réussis : permissions 114/114,
comptabilité 85/85, programmes 374/374, suivi externe 80/80, double authentification 45/45, Centre de
communication 770/770 et sa non-régression, GoShip AI 148/148, client 144/144, données 126/126,
connaissances 179/179, formation 84/84, synchronisation 127/127 ; production 85/86 en local (seul manque :
l'outil `rclone`, absent de l'environnement de travail, présent en CI). CI des PR 122 et 123 : verte.

**Ajouts du 24/12/2026 (base jetable, branche en cours, pas sur E).** Le banc passe de 42 à **66
vérifications** :

- **D bis** — P7-D3 : une réclamation naît en priorité « normale » et seule `support_changer` écrit la
  priorité ; P7-D5 : une conversation de 25 messages → la fiche en montre les 20 derniers ;
- **E, la vraie API** — un serveur PostgREST local et des jetons signés comme ceux de Supabase Auth :
  l'employé lit la file et la fiche (200), prend, note, résout ; il ne ferme pas, ne change pas la
  priorité, n'affecte pas ; la gérance ferme ; l'administration affecte et change la priorité ; le
  client, l'appel sans jeton, un jeton signé d'un autre secret, un jeton expiré, un compte inconnu, un
  jeton de client qui se prétend administrateur (`app_metadata`, `user_role`, `permissions`), un jeton
  `service_role`, l'en-tête de l'assistant et celui du visiteur sont tous refusés ; le journal compte
  exactement les gestes réussis, sans texte ; aucune table opérationnelle ne bouge.

Deux incidents de CI, sans lien avec la Phase 7, ont été traités : le banc de restauration sur l'image
Supabase réelle comparait mal la chaîne après l'ajout de la nouvelle migration (corrigé dans la PR 122) ;
un délai de verrou dépassé dans le banc du Centre de communication sur la PR 123 (vert à la relance, vert
sur `main`).

---

## 9. Essais sur le projet Supabase d'essai (E)

### 23/12/2026 — installation et parcours complet (sections 33 à 40)

- `goship-ai-support.sql` installé ; contrôle `1|1|0|0|3|0|0` attendu et obtenu.
- Corps des fonctions et droits **comparés à une base jetable** : un écart d'abord (quatre lignes de
  commentaires perdues à la recopie dans `support_changer`), fonction reposée mot pour mot, puis identiques.
- Une demande d'essai (`AS-000006`) ouverte par le client synthétique `ia-client`, puis menée de bout en
  bout en sessions simulées : l'assistant ne lit pas la file ; le client lit « ouvert », puis « pris en
  charge » sans la note ; l'employé prend, reprend (sans doublon), note, ne peut pas fermer, résout ;
  l'administration ferme, rouvre, priorise, affecte ; les refus attendus (`INVALID_TRANSITION`,
  `INVALID_ASSIGNEE`, `REASON_REQUIRED`, `INVALID_FILTER`, `SUPPORT_RECORD_LOCKED`) ; journal d'audit :
  8 gestes, aucun texte.
- Nettoyage : demande supprimée avec son historique et ses interventions ; comptages inchangés.

### 24/12/2026 — permissions P7-D1 appliquées (section 43)

- `outils/supabase-permissions-support.sql` appliqué tel quel ; contrôle `t | t | t | f | f`.
- Comparaison avec la liste relevée juste avant : **seules** `support.view` et `support.manage` ajoutées ;
  rien d'autre ajouté, rien retiré, client inchangé.
- Les deux fonctions de la file que P7-D1 change (`support_droit`, `support_changer`) reposées dans un bloc
  qui refusait d'agir si E ne portait pas l'ancienne version, et annulait tout si le résultat différait de
  `main` : empreintes **identiques au dépôt**.
- Tests en sessions simulées, sur une demande fictive, tout annulé à la fin :

| Compte | Peut | Refusé |
|---|---|---|
| Employé | voir la file, prendre, résoudre la sienne | priorité, fermer (`PERMISSION_DENIED`) |
| Administration | affecter à l'employé, priorité | affecter au client (`INVALID_ASSIGNEE`) |
| Client | — | lire la file (`PERMISSION_DENIED`) |

- Relevé après : aucune demande, aucune intervention, journal d'audit inchangé (41 lignes).

---

## 10. Les tâches du cahier, une par une

| # | Tâche | État | Où |
|---|---|---|---|
| 1 | Auditer et réutiliser le Centre de communication | **à faire** : préalable aux notifications (décision P7-D2) | — |
| 2 | Déclencheurs d'escalade, client et interne | **en partie** : le client connecté demande une personne (Phase 5) ; aucun déclencheur automatique ni interne | `GOSHIP-AI-HUMAN-ESCALATION.md` |
| 3 | Dossiers avec leur contexte | **fait** : sujet, référence vérifiée, conversation, 20 derniers messages dans la fiche | §4, §5 |
| 4 | Règles de priorité et de routage | **fait, à la main** : priorité et affectation par la gérance ; aucune règle automatique (décision P7-D3) | §5 |
| 5 | Prévenir le personnel autorisé | **à faire** | — |
| 6 | Historique de la conversation et des interventions | **fait** | §7 |
| 7 | Statut exact | **fait** | §5 |
| 8 | Permissions au niveau du dossier | **fait** : `support.*`, demandeur exclu, client limité à ses demandes | §6 |
| 9 | Pannes de fournisseur, nouvelles tentatives | **à faire** avec les notifications (le moteur existant réessaie déjà trois fois au plus) | — |
| 10 | Pas de doublon | **fait pour les dossiers** (clé d'envoi, plafonds, prise rejouée) ; notifications : à faire | §4, §5 |

Livrables : `GOSHIP-AI-SUPPORT-WORKFLOW.md` **écrit** ; `GOSHIP-AI-NOTIFICATION-ARCHITECTURE.md` et
`GOSHIP-AI-ESCALATION-SECURITY.md` **à écrire**, avec les notifications.

---

## 11. Critères d'acceptation

| Critère | État | Preuve |
|---|---|---|
| Les escalades sont traçables | **tenu** | demande, historique, interventions immuables, journal d'audit sans texte ; banc et E |
| Les notifications sont vérifiables | **non commencé** | aucune notification n'existe encore |
| L'assistant ne prétend jamais à tort qu'une personne a accepté un dossier | **tenu dans la base** ; la réponse d'un vrai modèle n'est pas encore éprouvée (le banc du Mac étendu le 24/12 lit le statut par l'API, pas la formulation du modèle) | seule la prise par une personne pose « pris en charge » ; l'assistant lit le statut et le rend tel quel (consignes de la Phase 5). Aucun modèle n'est branché (décision A3), donc la formulation d'un vrai modèle reste à vérifier en Phase 8 |

---

## 12. Ce qui reste en place, et comment le retirer

Sur E : les tables et fonctions de la file (vide), la liste des permissions avec `support.*`, les deux
fonctions dans leur version de `main`. Dans le dépôt : tout ce qui est cité ci-dessus.

Retour arrière, si le propriétaire le demande :

- **les permissions** sur E : reposer la définition de `permissions_du_role` de la candidate 010, et la
  version précédente de `support_droit` et `support_changer` (`goship-ai-support.sql` au commit
  `7d54b04~1`) ; dans le dépôt, annuler la PR 122 ;
- **la file** : supprimer `support_file`, `support_fiche`, `support_changer`, les aides `support_droit`,
  `support_exiger`, `support_nom`, `support_ligne` et la table `support_interventions` ; les quatre colonnes
  ajoutées à `support_dossiers` peuvent rester (vides, la Phase 5 les ignore).

Aucune table opérationnelle (colis, factures, paiements, clients) n'en dépend.

---

## 13. Risques résiduels et constats

1. **Sans notification, une demande peut attendre sans que personne le sache.** Tant que l'écran et les
   alertes n'existent pas, l'équipe ne voit la file qu'en l'interrogeant. Le client lit honnêtement
   « ouverte — en attente de l'équipe », mais rien ne garantit un délai. **À ne pas mettre en service
   auprès des clients avant les notifications et l'écran.**
2. **La recopie à la main vers E peut perdre du texte** (constat du 23/12/2026). Chaque installation sur E
   se vérifie donc par empreintes ; le 24/12/2026, la méthode a été resserrée (garde sur l'ancienne
   version, remplacement ciblé, annulation si l'empreinte diffère).
3. **La vraie API PostgREST n'a pas servi pour la file** : les essais passent par le rôle `authenticated` et
   le jeton, comme PostgREST, mais sans le serveur. La page qui appellera la file l'éprouvera.
4. **Un membre de l'équipe peut ouvrir une demande sur son propre compte** (question C5 de
   `GOSHIP-AI-CUSTOMER-SECURITY.md`) ; il ne peut pas la traiter, un collègue le fera. À garder ou à refuser.
5. **La liste des permissions est recopiée dans plusieurs fichiers.** Relancer l'un d'eux (ou les
   candidates 007, 008, 010) impose de relancer `supabase-permissions-support.sql` ensuite ; les bancs le
   vérifient, mais la règle doit être suivie à chaque installation.

---

## 14. Ce qui reste à faire, et les décisions attendues

Incréments suivants, **chacun sur autorisation écrite** :

| Incrément | Contenu | Préalable |
|---|---|---|
| Notifications | prévenir l'équipe d'une nouvelle demande, le client d'un changement de statut ; moteur de notifications existant, e-mail d'abord, éteintes à l'installation ; sans doublon ; pannes et nouvelles tentatives ; `GOSHIP-AI-NOTIFICATION-ARCHITECTURE.md` | audit du Centre de communication (P7-D2) ; aucun envoi réel |
| Écran de la file | onglet du tableau de bord sous `support.view`, fiche, actions ; copie de démonstration dans `api.js` ; textes traduits ; banc navigateur | accord sur l'écran |
| Revue de sécurité de l'escalade | `GOSHIP-AI-ESCALATION-SECURITY.md` | avec les notifications |
| Préproduction, production | installer la file et la migration des permissions | autorisation écrite qui nomme l'environnement, la fenêtre et le retour arrière |

Décisions encore ouvertes qui touchent la Phase 7 :

- **C5** : un membre de l'équipe peut-il ouvrir une demande d'aide sur son propre compte ?
- **Déclencheurs automatiques** (cahier, tâche 2) : faut-il que l'assistant propose de lui-même une
  personne dans certains cas (réclamation, colis en retard) ? Aujourd'hui, seul le client le décide.
- **A3** (fournisseur d'IA) : sans modèle, le troisième critère ne peut être éprouvé qu'en partie.

---

## 15. Index des documents et des fichiers

| Fichier | Contenu |
|---|---|
| `docs/goship-ai/GOSHIP-AI-SUPPORT-WORKFLOW.md` | la file : fonctions, actions, traces, décisions P7-D1 à P7-D5, éprouvé / non éprouvé |
| `docs/goship-ai/GOSHIP-AI-HUMAN-ESCALATION.md` | la demande d'aide du client (Phase 5) et le statut honnête |
| `docs/goship-ai/GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` | essais sur E : sections 33 à 40 (23/12/2026), section 43 (24/12/2026) |
| `docs/goship-ai/GOSHIP-AI-CUSTOMER-SECURITY.md` | questions C1 à C5 (dont C4 : permissions `support.*`) |
| `docs/goship-ai/GOSHIP-AI-IMPLEMENTATION-ROADMAP.md` | Phase 7 dans la feuille de route |
| `docs/production/database.md` | ligne de `supabase-permissions-support.sql` |
| `outils/goship-ai/sql/goship-ai-support.sql` | la file (candidat, hors de la chaîne) |
| `outils/supabase-permissions-support.sql` | la liste des permissions avec `support.*`, dernier fichier de la chaîne |
| `outils/supabase.sql` et ses recopies ; `assets/js/api.js` | la liste des permissions et sa copie de démonstration |
| `outils/essais-services/essai-goship-ai-support.py` | le banc de la file (42 vérifications) |
| `outils/production/controle-securite.sql`, `sonder.sh` | les contrôles de production qui suivent la chaîne |

PR : 114 (incrément 1), 115 (installation sur E), 122 (P7-D1 dans le dépôt), 123 (P7-D1 sur E).
