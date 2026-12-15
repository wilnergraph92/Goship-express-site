# GoShip AI — Spécification de l'API (Phase 1)

> Livrable de la Phase 1. Contrat des deux fonctions Edge et des fonctions de la base, tel qu'il est
> écrit et éprouvé sur base jetable. **Aucune fonction n'est déployée.** Ce contrat pourra évoluer
> jusqu'à la première mise en service ; ensuite, comme pour l'application mobile, une forme de réponse
> ne changera plus sans période de transition.

## 1. Points d'entrée

| Fonction Edge | Adresse (une fois déployée) | Pour qui |
|---|---|---|
| `assistant-client` | `POST {SUPABASE_URL}/functions/v1/assistant-client` | un client connecté |
| `assistant-equipe` | `POST {SUPABASE_URL}/functions/v1/assistant-equipe` | un membre de l'équipe connecté |

Il n'y a pas de point d'entrée pour les visiteurs non connectés (Phase 5).

### En-têtes de la requête

| En-tête | Obligatoire | Valeur |
|---|---|---|
| `Authorization` | oui | `Bearer <jeton de session Supabase de l'utilisateur>` |
| `apikey` | selon la passerelle | clé **publique** du projet |
| `Content-Type` | oui | `application/json` |

Le navigateur **n'envoie pas** `x-goship-assistant` : c'est la fonction Edge qui le pose vers la base.

`OPTIONS` (pré-vol CORS) → 204. L'origine n'est renvoyée dans `Access-Control-Allow-Origin` que si elle
figure dans la variable `GOSHIP_AI_ORIGINES`. Toute autre méthode que `POST` → 405.

## 2. Corps de la requête

JSON, 16 384 octets au plus (au-delà : 413). Seuls ces champs sont acceptés ; un champ inconnu est
refusé (400 `INVALID_REQUEST`).

| Champ | Type | Obligatoire | Règle |
|---|---|---|---|
| `message` | texte | oui | non vide ; 2 000 signes au plus (réglage `message_longueur_max`) |
| `conversation` | UUID ou `null` | non | absente : nouvelle conversation ; sinon une conversation **du même compte et du même contexte** |
| `langue` | `fr`, `en`, `es`, `ht` ou `null` | non | absente : détectée dans le message, sinon langue du profil, sinon `fr` |
| `module` | texte ou `null` | non | `^[a-z][a-z0-9_-]{0,39}$` — l'écran d'où vient la question (ex. `factures`) |
| `cle` | texte ou `null` | non | `^[A-Za-z0-9_-]{8,80}$` — clé d'idempotence : la même clé rejouée rend 409 au lieu d'un second tour |
| `mode` | texte ou `null` | non | Phase 4, **équipe seulement** : `apprendre`, `guider` ou `entrainer` (onglet du panneau ; `null` = « Demander »). Il change les consignes données au modèle, jamais ses outils ni ses droits. Une autre valeur, ou un mode envoyé à `assistant-client`, rend 400 `INVALID_REQUEST` sans aucun appel à la base |

```json
{ "message": "Kijan pou m swiv koli mwen ?", "langue": null, "module": "suivi", "cle": "k-3f9c2a71b0" }
```

## 3. Réponses

Toujours `Content-Type: application/json; charset=utf-8` et `Cache-Control: no-store`.

### 200 — réponse

```json
{
  "conversation": "6a1f…-uuid",
  "message": 42,
  "langue": "ht",
  "reponse": "…",
  "outils": ["rechercher_connaissances"],
  "sources": [{ "id": "…", "titre": "…", "source": "…", "version": "…" }],
  "lu_le": "2026-12-15T14:03:11.512Z"
}
```

- `message` : identifiant du message de la question (pour la suite de la conversation).
- `outils` : outils réellement exécutés pendant le tour (sans doublon).
- `sources` : fiches de connaissances citées ; **toujours vide en Phase 1** (base vide).
- `reponse` : 12 000 signes au plus (réglage `reponse_longueur_max`), coupée avec « … » au-delà.

### 200 — réponse incomplète (limite d'outils atteinte)

Même forme, avec `"incomplet": true`, `reponse` = message `TOOL_LIMIT_REACHED` dans la langue du
client, `sources: []`, sans `lu_le`.

### Erreur

```json
{ "erreur": { "code": "RATE_LIMITED", "message": "…dans la langue du client…", "reessayer_dans_s": 1200 } }
```

Champs additionnels possibles : `reessayer_dans_s` (429), `conversation` (409 `DUPLICATE_REQUEST`,
erreurs survenues après l'ouverture du tour). Aucun détail interne ne sort (ni message de PostgreSQL,
ni pile, ni jeton).

| Code | HTTP | Quand |
|---|---|---|
| `INVALID_REQUEST` | 400 | corps illisible, champ inconnu ou mal formé, langue ou module refusés par la base |
| `MESSAGE_REQUIRED` | 400 | message vide |
| `MESSAGE_TOO_LONG` | 400 | message au-delà de la limite |
| `NOT_AUTHENTICATED` | 401 | pas de jeton, jeton refusé par PostgREST |
| `PERMISSION_DENIED` | 403 | pas le droit d'entrée, compte supprimé, double authentification manquante, contexte refusé |
| `CONVERSATION_NOT_FOUND` | 404 | conversation inconnue, d'un autre compte ou d'un autre contexte (même réponse dans les trois cas) |
| `METHOD_NOT_ALLOWED` | 405 | autre méthode que `POST` / `OPTIONS` |
| `CONVERSATION_FULL` | 409 | conversation au-delà de `messages_par_conversation` (200) |
| `DUPLICATE_REQUEST` | 409 | `cle` déjà utilisée dans cette conversation |
| `PAYLOAD_TOO_LARGE` | 413 | corps > 16 384 octets |
| `RATE_LIMITED` | 429 | limite par heure ou par 24 h atteinte ; `reessayer_dans_s` |
| `INTERNAL_ERROR` | 500 | toute erreur imprévue |
| `ASSISTANT_DISABLED` | 503 | interrupteur général éteint |
| `MODEL_UNAVAILABLE` | 503 | **aucun fournisseur configuré (cas de la Phase 1)**, ou réponse du modèle vide ou illisible |

Les messages existent en français, anglais, espagnol et créole (`_shared/langue.mjs`). Les versions
espagnole et créole sont à relire par une personne de langue maternelle.

## 4. Catalogue des outils (ce que le modèle peut demander)

| Outil | Contextes | Entrée | Fonction de la base | Rend |
|---|---|---|---|---|
| `rechercher_connaissances` | client, équipe | `question` (1–500 signes), `module` facultatif | `assistant_rechercher_connaissances` | `fiches` (vide en Phase 1), `etat: "base_vide"`, `audience`, `source`, `lu_le` |
| `mes_permissions` | équipe | aucune | `assistant_mes_permissions` | `role`, `equipe`, `permissions_du_role`, `permissions_de_la_session`, `source`, `lu_le` |

Toute autre demande du modèle est refusée et journalisée. Les outils de données opérationnelles
(colis, factures, rapports…) arrivent en Phase 3, toujours en lecture seule.

**Phase 2** (construite sur base jetable le 15/12/2026, `goship-ai-connaissances.sql` ; forme exacte :
`GOSHIP-AI-KNOWLEDGE-ARCHITECTURE.md` §5). `rechercher_connaissances` garde son nom, son schéma d'entrée et la signature de
`assistant_rechercher_connaissances` ; seule la réponse s'enrichit : `fiches[{id, titre, extrait,
source, categorie, audience, langue, version, statut, verifie_le, en_vigueur_le, faits[]}]`,
`etat` = `ok` | `aucune_fiche` (au lieu de `base_vide`), `langue_de_repli`. Seules des fiches
`VERIFIED`, en vigueur et dont les conditions de mise en service sont remplies sont rendues ; le
contexte client ne reçoit jamais une fiche `interne`. Un paramètre facultatif `fiche` (relire une
fiche par son identifiant) pourra s'ajouter ; aucun outil nouveau n'est prévu pour la connaissance. Les
`sources` de la réponse des fonctions Edge portent alors aussi `langue`, `langue_de_repli` et
`verifie_le` (absents face à une base de Phase 1).

## 5. Fonctions de la base

Appelées par la fonction Edge seulement, sous le rôle `goship_assistant` (en-tête
`x-goship-assistant`). Erreurs métier : `message = CODE`, `detail = phrase`, `hint = 'goship'`.

| Fonction | Paramètres | Rend / fait | Codes propres |
|---|---|---|---|
| `assistant_ouvrir_tour` | `p_contexte`, `p_conversation`, `p_message`, `p_langue`, `p_module`, `p_cle` | `{ok, conversation, message, deja, historique, utilisateur{langue, permissions}, limites}` ; ou, sans rien enregistrer mais noté au journal, `{ok:false, code:'RATE_LIMITED', reessayer_dans_s}` / `{ok:false, code:'ASSISTANT_DISABLED'}` ; enregistre la question | `MESSAGE_REQUIRED`, `MESSAGE_TOO_LONG`, `INVALID_LANGUAGE`, `INVALID_MODULE`, `INVALID_KEY`, `CONVERSATION_NOT_FOUND`, `CONVERSATION_FULL` |
| `assistant_clore_tour` | `p_contexte`, `p_message`, `p_reponse`, `p_langue`, `p_outils`, `p_erreur` | enregistre la réponse **ou** le code d'erreur ; une seule fois | `MESSAGE_NOT_FOUND`, `TURN_ALREADY_CLOSED`, `ANSWER_REQUIRED`, `ANSWER_TOO_LONG`, `INVALID_TOOLS`, `INVALID_ERROR_CODE` |
| `assistant_journaliser` | `p_contexte`, `p_conversation`, `p_evenements` (≤ 20) | lignes de `assistant_journal` (sans contenu) | `CONVERSATION_NOT_FOUND`, `INVALID_EVENTS` |
| `assistant_rechercher_connaissances` | `p_contexte`, `p_question`, `p_langue`, `p_module`, `p_limite` (1–10) | voir §4 ; transaction en lecture seule | `INVALID_QUERY`, `INVALID_LANGUAGE`, `INVALID_MODULE`, `INVALID_LIMIT` |
| `assistant_mes_permissions` | `p_contexte` | voir §4 ; transaction en lecture seule | `TOOL_NOT_ALLOWED` (contexte client) |

Communs à toutes : `INVALID_CONTEXT`, `NOT_AUTHENTICATED`, `CONTEXT_MISMATCH` (contexte demandé
différent de l'en-tête), `PERMISSION_DENIED`. La fonction avant requête lève
`ASSISTANT_CHANNEL_REFUSED` (42501) pour un visiteur, le rôle de service ou un contexte inconnu.

Fonctions de l'équipe (appelées par le tableau de bord avec le rôle du compte, **sans** l'en-tête) :

| Fonction | Permission | Rend / fait |
|---|---|---|
| `assistant_sante()` | `audit_logs.view` | `actif`, `reglages`, `dernieres_24h` (compteurs par contexte, événement, résultat), `conversations_24h`, `comptes_24h`, `lu_le` — aucun contenu |
| `assistant_regler(p_champs, p_motif)` | `settings.manage` | change des réglages bornés ; motif ≥ 5 caractères (`REASON_REQUIRED`) ; champ inconnu ou hors bornes : `INVALID_SETTINGS` ; journal `assistant.reglages` |

Réglages et valeurs de départ : `actif` true · `message_longueur_max` 2 000 · `reponse_longueur_max`
12 000 · `tours_outils_max` 4 · `historique_messages` 12 · `messages_par_conversation` 200 ·
`client_par_heure` 20 · `client_par_jour` 100 · `equipe_par_heure` 60 · `equipe_par_jour` 400.

## 6. Interface du modèle (pour l'adaptateur à venir)

Un adaptateur de fournisseur expose une seule méthode :

```js
modele.repondre({ systeme, messages, outils, langue })
  // → { texte: "…" }                       réponse finale
  // → { appels: [{ id, nom, entree }] }     demandes d'outils (le noyau les exécute)
  // lève ErreurAssistant('MODEL_UNAVAILABLE') en cas de panne
```

`messages` alterne `utilisateur`, `assistant` (texte ou `appels`) et `outil` (`resultats` :
`{id, nom, donnees}` ou `{id, nom, erreur}`). `outils` porte nom, description et schéma JSON. Aucun
adaptateur n'est écrit en Phase 1 ; en service, `modeleAbsent()` rend `MODEL_UNAVAILABLE`.

## 7. Variables d'environnement de la fonction Edge

| Variable | Rôle |
|---|---|
| `SUPABASE_URL` | adresse du projet (fournie par Supabase) |
| `SUPABASE_PUBLISHABLE_KEYS` / `SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_ANON_KEY` | clé **publique** (la première trouvée) |
| `GOSHIP_AI_ORIGINES` | origines autorisées (CORS), séparées par des virgules |

La clé de service n'est **jamais** lue (vérifié par le banc). La clé du fournisseur d'IA s'ajoutera
comme secret de fonction Edge après la décision A3.
