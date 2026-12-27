# GoShip AI — Architecture du noyau central (Phase 1)

> Livrable de la Phase 1, autorisée par le propriétaire le 15/12/2026 : « Phase 1 sans fournisseur
> d'IA, sur base jetable ». **Rien de ce qui est décrit ici n'est installé ni en préproduction ni en
> production**, aucun fournisseur d'IA n'est contacté, aucune fonction Edge n'est déployée.
> Ce document décrit ce qui est **écrit et éprouvé** ; les choix encore ouverts sont dans la dernière
> section. Sécurité : `GOSHIP-AI-SECURITY-MODEL.md`. Contrat de l'API : `GOSHIP-AI-API-SPECIFICATION.md`.

## 1. Vue d'ensemble

```
 Navigateur (site, tableau de bord, plus tard l'application)
   │  POST + jeton de session Supabase (Authorization: Bearer …)
   ▼
 Fonction Edge  assistant-client   ou   assistant-equipe        (Deno, Supabase)
   │  index.ts (3 lignes) → _shared/serveur.mjs → _shared/noyau.mjs
   │    · lit et vérifie la demande (aucun appel à la base avant)
   │    · ouvre le tour, cherche les fiches, fait répondre le modèle,
   │      n'exécute que les outils du catalogue de SON contexte, journalise, clôt
   │
   │  RPC PostgREST, jeton de l'utilisateur + en-tête x-goship-assistant: client|equipe
   ▼
 PostgREST ── db-pre-request = public.assistant_avant_requete
   │    le rôle passe de « authenticated » à « goship_assistant » (jamais l'inverse)
   ▼
 PostgreSQL : rôle goship_assistant → EXECUTE sur 5 fonctions seulement
   assistant_ouvrir_tour · assistant_clore_tour · assistant_journaliser
   assistant_rechercher_connaissances · assistant_mes_permissions
   │   (auth.uid(), peut(), la double authentification s'appliquent sans copie)
   ▼
 Tables fermées : assistant_reglages · assistant_conversations · assistant_messages · assistant_journal

 Modèle d'IA : interface neutre (modele.mjs). Phase 1 : « absent » en service, « simulé » dans les
 bancs. Aucun adaptateur de fournisseur n'est écrit (décision A3).
```

Les deux contextes (« client » et « équipe ») partagent **le même noyau** et la même base ; ils ne
diffèrent que par trois choses, toutes vérifiées côté serveur :

| | Assistant client | Assistant de l'équipe |
|---|---|---|
| Fonction Edge | `assistant-client` | `assistant-equipe` |
| Droit d'entrée (base) | compte non supprimé, `peut('clients.view', auth.uid())` | `peut('shipments.view')` *(provisoire, voir §6)* |
| Outils du catalogue | `rechercher_connaissances` | `rechercher_connaissances`, `mes_permissions` |
| Limites par défaut | 20 messages / heure, 100 / 24 h | 60 / heure, 400 / 24 h |

Le contexte est fixé **par la fonction Edge appelée**, jamais par le navigateur : la demande n'a pas
de champ « contexte », l'en-tête `x-goship-assistant` est posé par le serveur, et la base refuse un
contexte qui ne correspond pas à l'en-tête (`CONTEXT_MISMATCH`).

## 2. Les fichiers

Tout est hors de la publication (`deploy.yml` exclut `outils/` et `docs/`).

| Fichier | Rôle |
|---|---|
| `outils/goship-ai/sql/goship-ai-noyau.sql` | la base : rôle, tables, catalogue, santé, réglages, fonction avant requête, effacement avec le compte. **Candidat de développement : absent de `outils/migrations.txt`** |
| `outils/goship-ai/supabase/config.toml` | projet Supabase local des deux fonctions (`verify_jwt = true`) |
| `outils/goship-ai/supabase/functions/assistant-client/index.ts` | `Deno.serve(creerGestionnaire({ contexte: "client", env }))` |
| `outils/goship-ai/supabase/functions/assistant-equipe/index.ts` | idem, contexte `equipe` |
| `_shared/serveur.mjs` | de `Request` à `Response` : taille (16 Ko), CORS, clé publique, transport |
| `_shared/noyau.mjs` | l'orchestration d'un tour (sans dépendance à Deno ni à Node) |
| `_shared/transport.mjs` | le seul chemin vers la base : liste blanche des 5 RPC, en-têtes, délai, erreurs |
| `_shared/catalogue.mjs` | le catalogue figé des outils et leurs schémas d'entrée |
| `_shared/modele.mjs` | l'interface du modèle : `modeleAbsent()` (service), `modeleSimule()` (bancs) |
| `_shared/consignes.mjs` | les consignes données au modèle (lecture seule, ne rien inventer, citer la source) |
| `_shared/langue.mjs` | détection et choix de la langue, messages d'erreur en fr / en / es / ht |
| `_shared/erreurs.mjs` | codes publics, statuts HTTP, rapprochement des codes de la base |
| `outils/essais-services/essai-goship-ai.py` | banc de la base (A–J) et bout en bout avec PostgREST (K) |
| `outils/essais-services/essai-goship-ai-noyau.mjs` | banc `node:test` du noyau, base simulée |
| `outils/essais-services/essai-goship-ai-bout-en-bout.mjs` | piloté par la section K : le noyau contre une vraie API |

Le noyau est écrit en modules JavaScript (`.mjs`) sans dépendance : Deno les charge tels quels en
service, Node les éprouve en CI. Le site lui-même n'a pas changé (toujours sans build, ES5).

## 3. Un tour, pas à pas

1. **Demande.** `POST` seulement ; corps JSON ≤ 16 Ko ; champs connus seulement (`message`,
   `conversation`, `langue`, `module`, `cle`). Tout refus ici se fait **sans aucun appel à la base**.
2. **Jeton.** Sans `Authorization: Bearer`, réponse 401 immédiate. Supabase vérifie aussi le jeton
   avant la fonction (`verify_jwt = true`), et PostgREST le revérifie à chaque appel.
3. **Ouverture** (`assistant_ouvrir_tour`). Dans une seule transaction et sous un verrou par compte :
   droit d'entrée, interrupteur général, limites par heure et par 24 h (le refus est journalisé),
   conversation (création ou reprise, à son propriétaire et à son contexte seulement), idempotence
   (une même `cle` rejouée rend `deja`), enregistrement du message. Rend l'historique récent (12
   messages), la langue du profil, les permissions de la session et les limites.
4. **Connaissances.** Une recherche initiale (`rechercher_connaissances`) est toujours faite et
   comptée comme un appel d'outil. Phase 1 : la base de connaissances est vide (`etat: base_vide`) ;
   elle arrive en Phase 2.
5. **Modèle.** Il reçoit les consignes, l'historique et **la liste des outils de son contexte**. Il
   répond par un texte ou par des appels d'outils (4 au plus par réponse, `tours_outils_max` = 4
   allers-retours). Un outil hors du contexte ou mal formé est refusé et journalisé ; le tour continue.
6. **Journal et clôture.** Toujours, même après une erreur : `assistant_journaliser` (événements
   sans contenu) puis `assistant_clore_tour` (réponse ou code d'erreur). Le journal du serveur
   (`console.log`) ne reçoit que des codes et des durées.
7. **Réponse.** Texte limité à `reponse_longueur_max` (12 000 signes), outils utilisés, sources
   citées, heure de lecture. Sans fournisseur : 503 `MODEL_UNAVAILABLE`, tour clos en erreur.

## 4. La base

Quatre tables, toutes avec RLS **sans aucune règle** et sans droit pour `public`, `anon`,
`authenticated` ni `goship_assistant` : on n'y entre que par les fonctions.

- `assistant_reglages` : une seule ligne — interrupteur `actif`, longueurs maximales, nombre
  d'allers-retours d'outils, taille de l'historique, messages par conversation, limites par heure et
  par jour pour chaque contexte. Changée seulement par `assistant_regler` (`settings.manage`, motif
  d'au moins 5 caractères, bornes contrôlées, ligne `assistant.reglages` dans `journal_audit`).
- `assistant_conversations` : propriétaire, contexte, langue, module, dates.
- `assistant_messages` : question et réponse d'un tour ; clé d'idempotence unique par conversation ;
  une réponse ne répond qu'à un message ; **jamais modifiés** (déclencheur `assistant_immuable`).
- `assistant_journal` : qui, quel contexte, quel événement, quel outil, empreinte SHA-256 des
  paramètres, résultat, durée, nombre de lignes. **Aucun contenu**. Ni modifiable, ni effaçable, ni
  vidable (`ASSISTANT_RECORD_LOCKED`).

Suppression du compte : `supprimer_mon_compte` **n'est pas redéfinie** ; un déclencheur sur
`clients.supprime_le` efface les conversations et leurs messages ; le journal sans contenu reste,
comme `journal_audit`.

Équipe : `assistant_sante()` (`audit_logs.view`) compte les événements des dernières 24 h, les
conversations actives et les comptes distincts ; aucun contenu.

## 5. Langue

Ordre de choix : langue demandée explicitement > langue détectée dans le message (si la détection est
sûre) > langue du profil > français. Les messages d'erreur existent dans les quatre langues ; ceux en
espagnol et en créole sont **à relire par une personne de langue maternelle** avant la mise en service.

## 6. Écarts avec la feuille de route de Phase 0, et pourquoi

| Feuille de route (Phase 0) | Fait en Phase 1 | Raison |
|---|---|---|
| Dossier `outils/goship-ai-edge/` | `outils/goship-ai/` (SQL + projet Supabase) | un seul dossier pour le noyau, la base et ses fonctions |
| Migration ajoutée à `migrations.txt` | candidat **hors** de la chaîne, installé par le banc seulement | l'autorisation porte sur la base jetable ; entrer dans la chaîne relève d'une autorisation suivante |
| Permissions `assistant.*` dans `permissions_du_role` et ses recopies | droits d'entrée **provisoires** sur des permissions existantes (`shipments.view`, `clients.view` sur soi, `audit_logs.view`, `settings.manage`) | `permissions_du_role` a sept recopies, dont celles des candidats du Centre de communication régis par la décision du CEO du 14/12/2026 : on n'y touche pas sans décision |
| Couche 2 : jeton court signé par la fonction Edge | **fonction « avant requête » de PostgREST** qui fait descendre le rôle | aucune clé de signature à détenir dans la fonction, le jeton de l'utilisateur garde `sub` et `aal` ; démontré contre PostgREST 12.2.3. Voir le modèle de sécurité, §4 |
| Lignes dans `controle-securite.sql` | non faites | le fichier n'entre pas dans la chaîne ; à faire avec la migration réelle |

## 7. Ce que la Phase 1 ne contient pas

- Aucun adaptateur de fournisseur d'IA (décision A3) ; aucune clé ; aucun appel sortant.
- Aucune fiche de connaissances (Phase 2), aucun outil de données opérationnelles (Phase 3).
- Aucune interface dans le site, le tableau de bord ou l'application (Phases 4 et 5).
- Aucun assistant pour les visiteurs non connectés (Phase 5, avec ses protections anti-abus ; construit sur
  base jetable le 15/12/2026, né éteint : `GOSHIP-AI-CUSTOMER-SECURITY.md`).
- Aucune installation en préproduction ou en production (le projet d'essai E a reçu le noyau le
  15/12/2026 : `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`).

## 8. Décisions attendues avant la suite

| Réf. | Décision | Pour |
|---|---|---|
| A3 | fournisseur d'IA, compte, plafond de dépense, emplacement de la clé (secret de fonction Edge) | tout essai réel du modèle |
| A5 | ~~essais sur le projet Supabase d'essai (E)~~ — autorisés et faits le 15/12/2026 (`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`) | preuve sur la vraie plateforme |
| A6 | durée de conservation des conversations ; mention du fournisseur dans la politique de confidentialité | toute donnée client réelle |
| nouvelle | créer des permissions `assistant.*` (et mettre à jour les recopies de `permissions_du_role`, avec l'accord du CEO pour les candidats du Centre de communication) | remplacer les droits d'entrée provisoires |
| nouvelle | entrée du SQL dans `migrations.txt` et `controle-securite.sql` | toute installation hors base jetable |
