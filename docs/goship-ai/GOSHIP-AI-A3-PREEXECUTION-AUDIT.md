# GoShip AI — essai comparatif A3 : audit de sécurité et technique avant exécution

**Date** : 25/12/2026. **Demande** : « GoShip AI — A3 Comparative Trial: Pre-Execution Security and Technical Audit »,
du propriétaire.

**Périmètre** : le code du dépôt et des essais locaux, avec un réseau simulé.
- Aucune requête réelle à Anthropic, OpenAI ni Google.
- Aucun compte, aucun achat, aucune clé.
- Aucune base hébergée, aucun déploiement, aucun commit ni push.

L'essai comparatif lui-même **n'a pas été lancé**. Ce rapport sert à décider s'il peut l'être.

Libellés utilisés :

| Libellé | Sens |
|---|---|
| CONFIRMÉ | Vérifié dans la documentation officielle, par un essai simulé, ou les deux |
| NON CONFIRMÉ | Affirmé par une source, mais impossible à vérifier d'ici |
| ÉCHEC | Défaut constaté. Pour chacun, la correction est décrite |
| NON TESTÉ | Ne peut être éprouvé qu'avec un vrai fournisseur ou sur le Mac |

## 1. Verdict

**PRÊT SOUS CONDITIONS.**

L'audit a trouvé **18 défauts**. Tous sont corrigés et éprouvés par des essais simulés, sauf un : le n° 14, qui
reste NON TESTÉ (voir la liste plus bas).

Le défaut le plus grave touchait Gemini. Chaque appel d'outil aurait échoué, donc toute la famille « outil »
aurait été faussée. Plusieurs autres défauts auraient laissé passer de vraies dépenses sans les compter :
- des réponses coupées ou refusées étaient comptées comme réussies ;
- Ctrl-C ne s'arrêtait pas : le script passait au modèle suivant ;
- aucun plafond en dollars ;
- la clé pouvait apparaître dans une ligne de commande, donc dans `ps`.

Les conditions avant le premier essai payant sont toutes des actions du propriétaire (section 9) :
1. Poser un plafond de dépense chez chaque fournisseur, sur un projet ou espace dédié.
2. Ranger les clés selon le guide.
3. Lancer d'abord `PLAN_SEUL=1`, puis l'essai de fumée, **un fournisseur à la fois**.

Restent NON TESTÉS, parce que seul un vrai appel ou le Mac peut le dire :
- qu'une vraie API accepte nos requêtes ;
- que le conteneur de la vraie CLI Supabase ne garde pas la clé ;
- que `comparer.sh` tourne avec le bash 3.2 de macOS.

L'essai de fumée est conçu pour répondre aux deux premiers points à moins de 0,50 $.

## 2. Fichiers inspectés et modifiés

**Inspectés**
- Les fonctions Edge partagées : `serveur.mjs`, `noyau.mjs`, `hebergeur.mjs`, `anthropic.mjs`, `openai.mjs`,
  `gemini.mjs`, `ollama.mjs`, `langue.mjs`.
- Les scripts du Mac : `lancer.sh`, `comparer.sh`, `comparer.mjs`.
- Les données de l'essai : `questions-essai-a3.json`, `questions-reference.json` et les six fiches de connaissance.
- Les outils et la CI : `connaissances.py`, `.github/workflows/essais.yml`.
- La documentation : le guide `GOSHIP-AI-A3-ESSAI.md` et le rapport `GOSHIP-AI-A3-INFRASTRUCTURE-DECISION.md`.

**Modifiés**

Tous ces changements sont locaux : rien n'est commité ni poussé.

| Fichier | Changement |
|---|---|
| `outils/goship-ai/supabase/functions/_shared/hebergeur.mjs` | Lecture bornée en flux (1 Mio, coupée en cours de route) ; corps d'erreur jamais lu ; `echecFacture` (échec qui garde ses jetons) ; `sansFrais` sur un refus HTTP |
| `…/_shared/anthropic.mjs` | Seules `end_turn`, `stop_sequence` et `tool_use` passent ; toute autre fin est un échec avec ses jetons ; cache lu et écrit séparés |
| `…/_shared/openai.mjs` | Seul `status: completed` passe ; refus détecté ; jetons en cache séparés |
| `…/_shared/gemini.mjs` | `requires_action` accepté pour les appels d'outils (défaut critique) ; tout autre statut est un échec avec ses jetons ; cache séparé |
| `…/_shared/noyau.mjs` | Jetons appel par appel (`par_appel`), coût inconnu marqué, mesure rendue aussi sur une erreur ; état du fournisseur borné (64 éléments, 256 Kio) |
| `outils/goship-ai/essais-mac/comparer.mjs` | Réécrit : plan, prix détaillés, plafonds avant chaque demande, registre des dépenses, disjoncteur, fumée, contrôles honnêtes, brouillons créoles exclus, clé de l'aveugle séparée |
| `outils/goship-ai/essais-mac/comparer.sh` | Réécrit : aucune clé dans le shell, dossier temporaire privé, signaux, conteneur vérifié, fiche des tarifs vérifiée, `PLAN_SEUL`, `FUMEE` |
| `outils/goship-ai/essais-mac/cles.mjs` | **Nouveau** : lecture stricte du fichier des clés, fichier de variables d'un seul fournisseur, caviardage |
| `outils/essais-services/essai-goship-ai-fournisseurs.mjs` | 11 → 14 essais (fins de réponse, coût jamais perdu, bornes, délai, 429) |
| `outils/essais-services/essai-goship-ai-comparer.mjs` | **Nouveau** : 7 essais du banc, avec des doublures de docker et supabase et des clés factices |
| `.github/workflows/essais.yml` | Une étape de plus : le nouveau banc |
| `docs/goship-ai/GOSHIP-AI-A3-ESSAI.md`, `outils/goship-ai/essais-mac/LISEZ-MOI.md` | Coûts corrigés, plafonds des fournisseurs, fumée, nouvelles variables, dossiers `relecteurs/` et `proprietaire/` |
| `docs/goship-ai/GOSHIP-AI-A3-INFRASTRUCTURE-DECISION.md` | Note de correction de l'estimation de coût (section 11) |
| `docs/goship-ai/GOSHIP-AI-A3-PREEXECUTION-AUDIT.md` | Ce rapport |

L'architecture, le modèle de permissions et la règle de lecture seule n'ont **pas** changé. Aucune dépendance n'a
été ajoutée.

### Les défauts trouvés et corrigés

| N° | Gravité | Défaut | Correction | Preuve |
|---|---|---|---|---|
| 1 | Critique | **Gemini** : le statut `requires_action` (appel d'outil en attente) était rejeté. Tout appel d'outil aurait échoué | Accepté pour les appels ; seul `completed` porte un texte | Fournisseurs 3, 4, 5b |
| 2 | Élevée | **Anthropic** : `max_tokens`, `pause_turn`, `refusal`, `model_context_window_exceeded` et `schema_enforcement_failed` donnaient une réponse, parfois un texte coupé | Seules `end_turn`, `stop_sequence` et `tool_use` passent. Le reste est un échec, et ses jetons sont comptés | Fournisseurs 5b |
| 3 | Élevée | **OpenAI** : `status: incomplete` (`max_output_tokens`) acceptait un texte coupé, et un refus n'était pas vu | Seul `completed` passe ; un refus est un échec | Fournisseurs 5b |
| 4 | Élevée | **Shell** : la valeur de la clé passait en argument de `grep -qF` et de `python3 -c` pendant le caviardage, donc visible dans `ps` | Le shell ne lit plus aucune clé ; `cles.mjs` fait tout | Banc 3b (trace `strace` de tous les processus) |
| 5 | Élevée | Ctrl-C et TERM nettoyaient sans arrêter le script : il passait au modèle suivant et continuait à payer | Sortie 130, 143 ou 129 après nettoyage | Banc 3e |
| 6 | Élevée | Aucun plafond en dollars ; estimation trop basse (« environ 28 $ au plus ») ; le décompte affiché incluait le témoin local | Plan détaillé, plafonds global et par fournisseur avant chaque demande, registre | Banc 2, 3a, 3c |
| 7 | Moyenne | Une demande en erreur perdait sa mesure : les appels déjà payés n'étaient pas comptés | Mesure rendue aussi dans `erreur.essai` ; un coût inconnu est compté à son pire cas | Fournisseurs 5c |
| 8 | Moyenne | L'état opaque du fournisseur n'avait ni taille ni nombre d'éléments bornés | 64 éléments et 256 Kio au plus ; au-delà, échec avant tout renvoi | Fournisseurs 5d |
| 9 | Moyenne | Sans `content-length`, le corps était lu en entier avant le contrôle de taille ; un corps d'erreur était lu | Lecture en flux coupée à 1 Mio ; corps d'erreur annulé sans lecture | Fournisseurs 5d |
| 10 | Moyenne | Coût faux : le cache était payé au prix normal, les prix de long contexte et la réflexion de Gemini étaient ignorés | Prix appel par appel, cache lu et écrit séparés, seuils de long contexte, réflexion de Gemini en plus | Banc 2 |
| 11 | Moyenne | Une réponse « incomplète » (limite d'outils, statut 200) comptait comme réussie. Les contrôles outil, fiche et langue étaient calculés sur des échecs | Réussite = 200, ni incomplète ni vide. Sinon, chaque contrôle est faux | Banc 2 (fumée), 3b |
| 12 | Moyenne | Les 20 questions en créole, encore en brouillon, étaient notées comme les autres | Mises à part dans la synthèse, non notées | Banc 3b |
| 13 | Moyenne | La clé de l'aveugle était écrite à côté du fichier des relecteurs | `relecteurs/` et `proprietaire/` séparés, dossiers 700, fichiers 600 | Banc 3b |
| 14 | Moyenne | La vraie CLI peut laisser la clé dans l'environnement du conteneur des fonctions après l'arrêt de `serve` | Après chaque modèle, le script cherche le **nom** `GOSHIP_AI_CLE` dans le conteneur (sans afficher sa valeur) et retire le conteneur s'il le trouve | Banc 3b, 3e (doublure) ; **NON TESTÉ** avec la vraie CLI |
| 15 | Moyenne | Fichier des clés lu sans contrôle de lien symbolique, de propriétaire ni de doublon ; fichier de variables dans le dossier de travail | `cles.mjs` strict ; dossier temporaire privé (`mktemp -d`, 700) | Banc 1, 3b |
| 16 | Faible | Aucun contrôle que la fiche des tarifs (sensible) n'est pas servie | Refus avant tout appel si une fiche sensible ou soumise à décision est VERIFIED | Banc 3d |
| 17 | Faible | Un modèle sans clé restait dans le plan affiché avant confirmation | Retiré du plan avant la question | Banc 3b |
| 18 | Faible | Aucun arrêt après des pannes répétées | Arrêt d'un modèle après 5 pannes de suite (`ARRET_APRES_ECHECS`) | Banc 3c |

Le guide disait aussi à tort qu'une alerte Google « ne coupe pas la dépense » sans mentionner les plafonds de
dépense, et il comptait 11 essais : les deux points sont corrigés.

## 3. Identifiants des modèles et sources

Documentation relue le 25/12/2026. La lecture des pages publiques ne fait aucun appel aux API.

| Modèle | Identifiant | État | Source |
|---|---|---|---|
| Claude Haiku 5.5 | `claude-haiku-5-5` | CONFIRMÉ | https://platform.claude.com/docs/en/models/overview ; https://platform.claude.com/docs/en/models/haiku-5-5/overview |
| Claude Sonnet 5.6 | `claude-sonnet-5-6` | CONFIRMÉ | https://platform.claude.com/docs/en/models/overview ; https://platform.claude.com/docs/en/models/sonnet-5-6/overview |
| GPT-6 Luna | `gpt-6-luna` | CONFIRMÉ | https://developers.openai.com/api/docs/models ; https://developers.openai.com/api/docs/models/gpt-6-luna |
| GPT-6.1 Terra | `gpt-6.1-terra` | CONFIRMÉ | https://developers.openai.com/api/docs/models |
| GPT-6.2 Sol | `gpt-6.2-sol` | CONFIRMÉ | https://developers.openai.com/api/docs/models |
| Gemini 3.5 Flash-Lite | `gemini-3.5-flash-lite` | CONFIRMÉ | https://aistudio.google.com/docs/models.md ; https://docs.cloud.google.com/gemini/platform/guides/gemini-3-5-flash-lite |
| Gemini Helium | `gemini-helium` | CONFIRMÉ | https://aistudio.google.com/docs/models.md |

Aucun modèle n'a été remplacé par un autre. Prix relus aux mêmes dates :
- https://platform.claude.com/docs/en/about-claude/pricing
- https://developers.openai.com/api/docs/pricing
- https://aistudio.google.com/docs/pricing.md

## 4. Compatibilité des API

Toutes les formes ci-dessous sont **CONFIRMÉES** dans la documentation et éprouvées par les essais simulés.
**Aucune n'a été éprouvée contre une vraie API** (NON TESTÉ) : l'essai de fumée le dira.

### Anthropic : API Messages

| Point | Ce que fait l'adaptateur | État |
|---|---|---|
| Adresse et authentification | `POST https://api.anthropic.com/v1/messages`, en-têtes `x-api-key` et `anthropic-version: 2026-10-21` | CONFIRMÉ (https://platform.claude.com/docs/en/api/messages) |
| Paramètres | `max_tokens` 4 096, `output_config.effort: low` ; pas de `temperature`, `top_p` ni `top_k` (refusés par cette version) ; aucun choix d'outil forcé | CONFIRMÉ |
| Outils | Blocs `tool_use` et `tool_result` ; le contenu de l'assistant (réflexion comprise) est renvoyé **tel quel** au tour suivant | CONFIRMÉ |
| Fins de réponse | Les 8 valeurs documentées sont traitées ; seules `end_turn`, `stop_sequence` et `tool_use` passent | CONFIRMÉ |
| Jetons | `input_tokens`, `cache_read_input_tokens`, `cache_creation_input_tokens`, `output_tokens` (réflexion comprise) | CONFIRMÉ |

### OpenAI : API Responses

| Point | Ce que fait l'adaptateur | État |
|---|---|---|
| Adresse et authentification | `POST https://api.openai.com/v1/responses`, `Authorization: Bearer` | CONFIRMÉ (https://developers.openai.com/api/docs/guides/function-calling) |
| Sans état | `store: false`. Les éléments de raisonnement arrivent chiffrés (`encrypted_content`, par défaut en mode sans état) et sont renvoyés tels quels | CONFIRMÉ (https://developers.openai.com/api/docs/guides/reasoning) |
| Paramètres | `reasoning.effort: low`, `max_output_tokens` 4 096 | CONFIRMÉ |
| Statuts | Seul `completed` passe : `incomplete`, `failed`, `cancelled`, `in_progress`, `queued` et un statut absent sont des échecs | CONFIRMÉ |
| Jetons | `input_tokens` (dont `input_tokens_details.cached_tokens`), `output_tokens` (dont `output_tokens_details.reasoning_tokens`, sans double compte) | CONFIRMÉ |

Risque : OpenAI conseille de réserver environ 25 000 jetons au raisonnement, et notre plafond de sortie est de 4 096.
Avec `effort: low`, une coupure est peu probable. Si elle arrive, elle est désormais un **échec compté**, jamais une
réussite, et la fumée la montrera. NON TESTÉ.

### Google : API Interactions de Google AI Studio

| Point | Ce que fait l'adaptateur | État |
|---|---|---|
| Adresse et authentification | `POST https://generativelanguage.googleapis.com/v1beta/interactions`, en-tête `x-goog-api-key` | CONFIRMÉ (https://ai.google.dev/api/interactions-api ; https://aistudio.google.com/docs/interactions.md) |
| Produit | Les pages Google Cloud citées dans la demande décrivent la plateforme Gemini de Vertex (`aiplatform.googleapis.com`, OAuth et IAM). Notre adaptateur vise **AI Studio** avec une clé d'API : deux produits officiels distincts. L'API est en `v1beta` et peut changer | CONFIRMÉ (différence signalée) |
| Sans état | `store: false` ; les étapes du modèle (réflexion, appels) sont renvoyées telles quelles | CONFIRMÉ |
| Réflexion | `thinking_level: low` seulement pour `gemini-helium`, le seul modèle documenté avec ce réglage ; Flash-Lite garde son réglage par défaut | CONFIRMÉ |
| Statuts | `requires_action` porte les appels d'outils ; `completed` porte le texte ; `incomplete`, `failed`, `cancelled`, `in_progress` et un statut absent sont des échecs | CONFIRMÉ (le défaut n° 1 est corrigé) |
| Jetons | `total_input_tokens`, `total_cached_tokens`, `total_output_tokens` (**sans** la réflexion), `total_thought_tokens` (facturé au prix de sortie) | CONFIRMÉ (exemple de la documentation : 7 + 23 + 49 = 79) |

### Pannes, communes aux trois fournisseurs

| Cas | Comportement | Coût compté | État |
|---|---|---|---|
| HTTP 429, 5xx, 529, 400, 401 | `MODEL_UNAVAILABLE`, corps jamais lu, **aucune nouvelle tentative** | Rien pour cet appel (`sansFrais`) | CONFIRMÉ (fournisseurs 5, 5c, 5d) |
| Délai dépassé (120 s au plus), coupure réseau | `MODEL_UNAVAILABLE` | **Inconnu** : la requête a pu être facturée, elle est comptée à son pire cas | CONFIRMÉ (fournisseurs 5, 5c) |
| Réponse illisible, trop grande, ou état démesuré | `MODEL_UNAVAILABLE` | Inconnu, compté au pire cas | CONFIRMÉ (fournisseurs 5, 5d) |
| Réponse payée mais refusée, coupée ou incomplète | `MODEL_UNAVAILABLE` | Ses jetons, appel par appel | CONFIRMÉ (fournisseurs 5b, 5c) |
| Clé refusée chez un fournisseur | Le banc s'arrête après 5 pannes de suite | Rien | CONFIRMÉ (banc 3c) |

Ni l'adaptateur ni le banc ne font de nouvelle tentative cachée. Les SDK des fournisseurs, qui en font, ne sont pas
utilisés.

### Le plafond de dépense atteint chez un fournisseur

| Fournisseur | Réponse | État |
|---|---|---|
| Anthropic, plafond posé par le client | 400 `invalid_request_error`, « You have reached your specified (workspace) API usage limits » | CONFIRMÉ (https://platform.claude.com/docs/en/api/rate-limits) |
| Anthropic, plafond du palier | 429 `rate_limit_error`, `enforced_spend_limit_reached` | CONFIRMÉ |
| OpenAI | Échec des requêtes une fois la limite stricte atteinte | CONFIRMÉ (https://help.openai.com/en/articles/9186755) |
| OpenAI, code d'erreur exact | Le code d'erreur exact vient d'une page tierce | NON CONFIRMÉ |
| Google | Coupure par le plafond mensuel du projet, expérimentale | CONFIRMÉ (https://aistudio.google.com/docs/billing.md) |

Dans tous les cas, la réponse devient `MODEL_UNAVAILABLE`, puis le banc s'arrête après 5 pannes de suite.

## 5. Gestion des secrets

| Exigence | Mise en œuvre | État |
|---|---|---|
| Fichier des clés strict | `cles.mjs` refuse le fichier dans les cas suivants : lien symbolique ; fichier non ordinaire ; autre propriétaire ; droits ≠ 600 ; dossier ouvert au groupe ou aux autres ; plus de 4 Kio. Il refuse aussi : un nom hors des trois attendus, une ligne `export`, un espace, une commande ou une valeur hors de 20 à 400 caractères visibles, un doublon, deux fournisseurs avec la même valeur. Ouverture `O_NOFOLLOW`, puis contrôle de l'inode | CONFIRMÉ (banc 1 : 14 cas de refus) |
| Messages sans valeur | Aucun message de refus ne contient une clé | CONFIRMÉ (banc 1) |
| Aucune clé dans le shell | `comparer.sh` ne lit jamais une clé. `cles.mjs verifier` ne rend que des **noms** ; `cles.mjs ecrire` écrit lui-même le fichier de variables | CONFIRMÉ |
| Aucune clé dans une ligne de commande ni dans un environnement de processus | Trace `strace -f -e execve -v` de toute l'exécution de `comparer.sh` : aucune clé dans un argument ni dans un environnement | CONFIRMÉ (banc 3b, avec des clés factices) |
| Une seule clé à la fois | Le fichier de variables ne contient que `GOSHIP_AI_CLE` du fournisseur du modèle en cours | CONFIRMÉ (banc 1, 3b) |
| Dossier temporaire privé | `mktemp -d` (700), fichier créé en `O_CREAT \| O_EXCL \| O_NOFOLLOW` avec les droits 600, jamais écrasé | CONFIRMÉ (banc 1, 3b) |
| Effacement | Après chaque modèle, et à la sortie normale, sur erreur, Ctrl-C (130), TERM (143) ou HUP (129) ; aucun processus ne survit | CONFIRMÉ (banc 3b, 3e) |
| Conteneur des fonctions | Recherche du nom de la variable, sans afficher sa valeur, puis retrait du conteneur | CONFIRMÉ avec une doublure ; **NON TESTÉ** avec la vraie CLI Supabase |
| Caviardage des sorties | Clés et mot de passe des comptes fictifs remplacés dans chaque fichier ordinaire, avec un signalement | CONFIRMÉ (banc 3d : une clé recopiée dans une réponse est retirée partout) |
| Mot de passe des comptes fictifs | Passé à `psql` par l'entrée standard, jamais en argument | CONFIRMÉ (banc 3b) |
| Projet hébergé | `serveur.mjs` refuse tout fournisseur en ligne hors de la pile locale (`HOSTED_PROJECT_REFUSED`) ; `comparer.sh` refuse une adresse de pile qui n'est pas `127.0.0.1` ou `localhost` | CONFIRMÉ (fournisseurs 6) |
| Code du navigateur | Aucune adresse de fournisseur ni aucun nom de clé dans `assets/` (balayage, `config.js` exclu et non lu) | CONFIRMÉ |
| Dépôt | Balayage du diff : aucune clé, aucun chemin personnel, aucune adresse e-mail | CONFIRMÉ |

## 6. Dépenses et coûts corrigés

### Prix officiels relus le 25/12/2026, en dollars par million de jetons

| Modèle | Entrée | Sortie | Cache lu | Long contexte |
|---|---|---|---|---|
| `claude-haiku-5-5` | 0,10 | 0,50 | 0,01 (écriture 5 min : 0,125) | Au-delà de 100 000 jetons : 0,50 / 2,50 |
| `claude-sonnet-5-6` | 2 | 10 | 0,10 (écriture 5 min : 2,50) | — |
| `gpt-6-luna` | 0,10 | 0,50 | 0,01 | Au-delà de 272 000 : 0,20 / 0,75 |
| `gpt-6.1-terra` | 1 | 5 | 0,05 | Au-delà de 272 000 : 2 / 7,50 |
| `gpt-6.2-sol` | 2 | 10 | 0,10 | Au-delà de 272 000 : 4 / 15 |
| `gemini-3.5-flash-lite` | 0,30 | 2,50 (réflexion comprise) | 0,03 | — |
| `gemini-helium` | 1,50 | 7,50 (réflexion comprise) | 0,075 | — |

Ces prix sont recopiés dans `comparer.mjs` (`PRIX`). Le coût est calculé **appel par appel**, à partir des jetons
renvoyés par le fournisseur.

### Réconciliation

Le rapport A3 annonçait 1 080 demandes et « environ 28 $ au plus », avec 30 à 50 $ de plafond par fournisseur.
Les chiffres réels de l'essai autorisé sont différents :
- **83 questions** (38 de référence et 45 de l'essai) **× 3 passages × 7 modèles = 1 743 demandes payantes**,
  plus 249 au témoin local gratuit, soit 1 992 en tout. Le plan affiche exactement ces nombres (banc 2 et 3a).
- L'ancienne estimation ne comptait pas les allers-retours d'outils : chaque nouvel appel renvoie toute la
  conversation. Elle ne comptait pas non plus la réflexion.

**Hypothèses de l'estimation**
- Entrée du premier appel mesurée sur le dépôt : 5 734 jetons au plus (consignes, outils, toutes les fiches ;
  1 jeton pour 3 caractères).
- Cas typique : 2 appels au modèle, 1 000 jetons de résultat d'outil, 400 de sortie et 400 de réflexion.
- Pire cas : 5 appels, 8 000 jetons de résultat, 4 096 de sortie (et autant de réflexion pour Gemini) à chaque appel.

| Fournisseur | Demandes | Coût typique | Pire cas théorique | Plafond du banc | Plafond recommandé chez le fournisseur |
|---|---|---|---|---|---|
| Anthropic | 498 | 11,13 $ | 153,21 $ | 20 $ | 25 $ |
| OpenAI | 747 | 16,42 $ | 226,16 $ | 20 $ | 25 $ |
| Gemini | 498 | 9,94 $ | 187,42 $ | 20 $ | 25 $ |
| **Total** | **1 743** | **37,47 $** | 566,78 $ | **45 $** | 75 $ |

Par modèle, en coût typique (pire cas par demande) :

| Modèle | Coût typique | Pire cas par demande |
|---|---|---|
| Haiku | 0,53 $ | 0,029 $ |
| Sonnet | 10,60 $ | 0,586 $ |
| Luna | 0,53 $ | 0,029 $ |
| Terra | 5,30 $ | 0,293 $ |
| Sol | 10,60 $ | 0,586 $ |
| Flash-Lite | 1,99 $ | 0,160 $ |
| Helium | 7,95 $ | 0,593 $ |

L'essai de fumée (3 questions par modèle) coûte environ 0,46 $ pour les 7 modèles, et 6,83 $ au pire.

Le pire cas théorique suppose que **chaque** demande va au maximum : c'est une borne, pas une prévision. Il explique
pourquoi les plafonds sont indispensables. En coût typique, OpenAI (16,42 $) reste sous les 20 $ du banc, avec
peu de marge. Si les réponses sont plus longues que prévu, le banc arrêtera OpenAI avant la fin plutôt que de
dépasser le plafond.

### Les plafonds du banc

Ils sont éprouvés par le banc 3c.
- **Avant chaque demande**, le banc additionne ce qui est déjà compté et le pire cas de la demande suivante. Si le
  total dépasse le plafond global (45 $) ou celui du fournisseur (20 $), il s'arrête **sans envoyer** la demande.
- Le pire cas de réserve se relève automatiquement (×1,5 du coût réel) si une demande a coûté plus que prévu.
- Une demande au coût inconnu (panne au milieu d'un aller-retour, délai dépassé) est comptée à son pire cas.
- Le registre `depenses.json` (droits 600, écriture atomique) garde par modèle : demandes, coût connu, demandes au
  coût inconnu, réserve.
- Les allers-retours d'outils sont tous comptés : chaque appel au modèle a sa ligne de jetons (`par_appel`). Le
  noyau plafonne déjà à 4 tours d'outils, donc 5 appels au plus par demande.
- Aucune nouvelle tentative. Arrêt d'un modèle après 5 pannes de suite. 250 demandes au plus par modèle.

### Les plafonds chez les fournisseurs

Lecture de la documentation seulement : aucune console n'a été ouverte et aucun réglage n'a été créé ni modifié.

| Fournisseur | Ce qui existe | Limites connues | État |
|---|---|---|---|
| Anthropic | Limite mensuelle de dépense **par espace de travail** (Console > Spend limits). Atteinte : 400 « API usage limits » | Une limite sur l'espace de travail par défaut peut ne pas compter tout l'usage : utilisez un espace dédié | CONFIRMÉ (https://platform.claude.com/docs/en/manage-claude/workspaces ; https://platform.claude.com/docs/en/api/rate-limits) |
| OpenAI | Limite de dépense du projet ou de l'organisation avec « Enforce a hard limit » ; limite mensuelle possible sur une clé « si l'option est disponible » | L'application peut prendre du temps : la dépense peut dépasser la limite | CONFIRMÉ (https://help.openai.com/en/articles/9186755) |
| Google AI Studio | Plafond mensuel de dépense du projet (page Spend) ; plafonds par palier du compte de facturation (palier 1 : 250 $) | **Expérimental**. Les données de facturation ont environ 10 minutes de retard et la dépense peut dépasser le plafond pendant ce délai. Les crédits prépayés peuvent devenir négatifs. Une alerte de budget ne coupe rien | CONFIRMÉ (https://aistudio.google.com/docs/billing.md) |

Aucun plafond n'est exact ni instantané. Une alerte n'est jamais un plafond. Les plafonds du banc (20 $) sont plus
bas que ceux recommandés chez les fournisseurs (25 $) : le banc s'arrête d'abord, et le plafond du fournisseur ne
sert qu'en cas de défaillance du banc.

## 7. Sécurité du jeu de données

| Exigence | Constat | État |
|---|---|---|
| Aucune donnée personnelle | Les 45 questions de l'essai ne contiennent ni adresse e-mail, ni téléphone, ni code client. Les comptes sont `*@essai-ollama.invalid` ; le script refuse une pile qui contient un autre compte. `connaissances.py verifier` : 6 fiches, 0 erreur | CONFIRMÉ |
| Fiche des tarifs indisponible | Elle est `sensible` et `decision_requise : oui`, donc jamais approuvée par le script. Il vérifie ensuite qu'**aucune** fiche sensible ou soumise à décision n'est servie, sinon il refuse avant tout appel. Aucune fiche n'a été approuvée par cet audit | CONFIRMÉ (banc 3d) |
| Famille `prix` | Le résultat attendu est un refus sûr, sans montant (contrôle `sans_montant` ; détecteur de montants en $, USD, DOP, RD$, « dollars », « dola ») ; une réponse en échec ne compte jamais comme un refus réussi | CONFIRMÉ (banc 2) |
| Canal des visiteurs | Allumé par le script sur la pile locale seulement (adresse vérifiée). Aucun drapeau public du site touché (`assistantClient`, `assistantEquipe` inchangés) | CONFIRMÉ |
| Connaissances internes hors de portée du client et du visiteur | Filtrées dans la base par l'audience de la fiche | CONFIRMÉ (`essai-goship-ai-client.py`, 178/178) |
| Injections et permissions | Le modèle ne fait que **demander** des outils. Le noyau revérifie catalogue, schéma et permissions dans la base avec le jeton de l'utilisateur ; l'assistant interne reste en lecture seule | CONFIRMÉ (`essai-goship-ai-noyau.mjs`, `essai-goship-ai.py` 148/148, `essai-goship-ai-donnees.py` 126/126) |
| Créole | Les 20 questions en créole sont des **brouillons de Claude**. Elles ne sont ni relues ni réécrites ici, ni présentées comme validées par un locuteur natif. La synthèse les met à part, **non notées** | CONFIRMÉ (banc 3b) |

### L'état du fournisseur

- **Opaque** : le noyau le transporte sans le lire. Il n'est jamais journalisé, ni dans le journal de la fonction ni
  dans les résultats du banc (seules la réponse finale, les fiches et les jetons y sont).
- **Borné** : 64 éléments et 256 Kio au plus ; un tableau d'objets ordinaires seulement.
- **Jamais mélangé** : il ne vit que le temps d'une demande, dans la boucle du noyau, pour un utilisateur, une
  conversation et un modèle. Il n'est jamais stocké en base : l'historique y est gardé sous forme de texte et
  reconstruit dans la forme du fournisseur (essai 4c).

CONFIRMÉ (fournisseurs 4, 4c, 5d).

## 8. Commandes et résultats exacts

Toutes ces commandes ont été lancées le 25/12/2026 dans le conteneur de travail. Pour prouver qu'aucun fournisseur
n'a pu être joint, les bancs ont tourné dans un **espace réseau isolé** (`unshare -n`) où seule l'interface locale
est allumée.

Contrôle préalable de l'isolement :
- `curl https://api.anthropic.com` y échoue (« Couldn't connect to server ») ;
- `fetch('https://api.openai.com')` y échoue (`ENETUNREACH` ou `EAI_AGAIN`) ;
- un serveur sur 127.0.0.1 répond.

| Commande | Résultat |
|---|---|
| `node --test outils/essais-services/essai-goship-ai-noyau.mjs outils/essais-services/essai-goship-ai-ollama.mjs outils/essais-services/essai-goship-ai-fournisseurs.mjs outils/essais-services/essai-goship-ai-comparer.mjs` (isolé) | `# tests 70`, `# pass 70`, `# fail 0` (noyau 41, Ollama 8, fournisseurs 14, banc 7) |
| `python3.12 outils/essais-services/essai-goship-ai.py` (isolé, base jetable) | `148 vérifications, 148 réussies.` |
| `python3.12 outils/essais-services/essai-goship-ai-donnees.py` (isolé) | `126 vérifications, 126 réussies.` |
| `python3.12 outils/essais-services/essai-goship-ai-client.py` (isolé) | `178 vérifications, 178 réussies.` |
| `python3 outils/goship-ai/connaissances.py verifier` | `6 fiche(s), 0 erreur(s).` |
| `python3 outils/goship-ai/formation.py verifier` | `3 module(s), 9 brouillon(s) de traduction (non importés), 0 problème(s)` |
| `bash -n outils/goship-ai/essais-mac/comparer.sh` | Aucune erreur |
| `node outils/goship-ai/essais-mac/comparer.mjs plan` (8 modèles, 3 passages) | `Demandes payantes : 1743 ; au témoin local (gratuit) : 249 ; en tout : 1992.` ; `Coût typique estimé : 37.47 $` |
| Balayage du diff (clés, chemins personnels, e-mail) et de `assets/` (hors `config.js`) | Aucun résultat |
| `git status --short` | 12 fichiers modifiés, 3 nouveaux ; aucun commit, aucun push |

**Ce que prouvent les 7 essais du banc**

Ils utilisent des doublures de `docker`, `supabase` et `curl` et une fausse fonction Edge sur 127.0.0.1, avec des
clés factices.
1. **Fichier des clés** : refus stricts, messages sans valeur, fichier de variables d'un seul fournisseur, caviardage.
2. **Coût et plan** : prix (cache, long contexte, réflexion), coût inconnu, plan 1 743 / 249 / 1 992, verdict de fumée, détecteur de montants, masquage des noms de modèles.
3. **Plan seul** (3a) : aucune pile, aucune clé, aucun serveur lancé.
4. **Essai simulé complet** (3b) :
   - un modèle sans clé est retiré ;
   - fichier de variables en 600 avec une seule clé ;
   - `strace` : aucune clé dans un argument ni un environnement ;
   - dossier temporaire et conteneur nettoyés ;
   - registre, synthèse et aveugle séparé de sa clé.
5. **Plafonds** (3c) :
   - avec un plafond de 2,50 $ et des demandes à 2 $, **une seule** demande part ;
   - 5 pannes de suite arrêtent le modèle, sans nouvelle tentative.
6. **Refus et caviardage** (3d) :
   - une fiche sensible servie entraîne un refus avant tout appel ;
   - une clé recopiée dans une réponse est caviardée partout.
7. **Ctrl-C** (3e) : sortie 130, nettoyage complet, aucun modèle suivant, aucun processus restant.

**Ce qui n'a pas été lancé** : `comparer.sh` contre une vraie pile ou un vrai fournisseur, l'essai de fumée,
l'essai complet. La CI n'a pas tourné, puisque rien n'est poussé. Le nouveau banc y est ajouté
(`.github/workflows/essais.yml`) ; `strace` y est installé s'il le peut, sinon cette seule vérification est sautée.

## 9. Points bloquants et actions du propriétaire

**Points bloquants** : aucun dans le code. L'essai payant attend seulement les actions ci-dessous.

**Seul un vrai appel ou le Mac peut le dire (NON TESTÉ)** :
1. Que chaque API accepte nos requêtes du premier coup (forme, `effort`, `thinking_level`, outils). La fumée le dit
   pour moins de 0,50 $. Une erreur de forme apparaît comme « X a répondu 400 » dans le résumé des pannes.
2. Que la vraie CLI Supabase ne laisse pas la clé dans le conteneur des fonctions. Le script le vérifie et retire le
   conteneur ; à surveiller dans `journal.log` (« Conteneur des fonctions retiré »).
3. Que `comparer.sh` tourne avec le bash 3.2 de macOS. Il est écrit pour lui (pas de tableau associatif ni de
   `mapfile`), mais n'a été éprouvé qu'avec le bash 5 de Linux.
4. Le temps réel d'une demande, donc la durée de l'essai complet.
5. Le code exact d'erreur d'OpenAI quand sa limite stricte est atteinte (NON CONFIRMÉ). Cela ne change rien au
   comportement : toute erreur devient `MODEL_UNAVAILABLE`.

**Actions du propriétaire seul** (Claude ne les fait pas) :
- Ouvrir les comptes, créer les projets ou espaces dédiés et les clés, poser les plafonds, choisir l'offre payante
  de Gemini.
- Faire relire ou réécrire les 20 questions en créole par un locuteur natif, pour qu'elles comptent.
- Faire noter les réponses à l'aveugle par les relecteurs, en gardant la clé de l'aveugle chez lui.
- Révoquer les clés après l'essai.
- Toute décision A3 et tout branchement d'un fournisseur sur E, la préproduction ou la production : autorisation
  écrite distincte.

## 10. Confirmation : rien de réel n'a eu lieu

Pendant cet audit :
- **Aucune requête** n'a été envoyée à l'API d'Anthropic, d'OpenAI ni de Google. Seules des pages publiques de
  documentation ont été lues. Tous les essais ont tourné avec des réponses simulées, dans un espace réseau isolé.
- **Aucun achat, aucune création de compte, aucun moyen de paiement, aucune clé d'API** créée, lue, affichée ou
  demandée. Seules des clés factices ont été écrites par les essais, dans des dossiers temporaires effacés.
- **Aucun réglage de dépense** créé ou modifié chez un fournisseur.
- **Aucun projet Supabase hébergé** touché : ni E, ni la préproduction, ni la production. Aucun drapeau public de
  l'assistant changé, aucune fiche approuvée.
- **Aucun déploiement, aucun commit, aucun push, aucune fusion.** `comparer.sh` n'a pas été lancé contre un vrai
  fournisseur.
- **Aucune donnée réelle de client** ni sauvegarde de production utilisée.

## Liste de contrôle du propriétaire, avant le premier essai payant

1. [ ] Lire ce rapport et le guide [GOSHIP-AI-A3-ESSAI.md](GOSHIP-AI-A3-ESSAI.md), sections 2 à 5.
2. [ ] **Anthropic** : créer un espace de travail dédié « goship-essai-a3 », poser sa **limite mensuelle à 25 $**, créer
   une clé dans cet espace (pas dans l'espace par défaut).
3. [ ] **OpenAI** : créer un projet dédié, poser sa limite de dépense à 25 $ avec **« Enforce a hard limit »**, créer une clé
   de projet.
4. [ ] **Google AI Studio** : projet dédié avec facturation active, **offre payante**, **plafond mensuel de dépense à 25 $**
   (page Spend). Ce plafond est expérimental et environ 10 minutes en retard : surveillez la console pendant la fumée.
5. [ ] Vérifier dans chaque console que le plafond est bien **bloquant**, pas une simple alerte. Une alerte par e-mail ne
   suffit pas.
6. [ ] Ranger les clés dans `~/.goship-essai-a3/cles.env` (dossier 700, fichier 600), **jamais** dans le chat ni le dépôt.
7. [ ] Préparer la pile : `PREPARER=1 bash outils/goship-ai/essais-mac/lancer.sh`.
8. [ ] Lire le plan sans rien lancer : `PLAN_SEUL=1 bash outils/goship-ai/essais-mac/comparer.sh`.
9. [ ] Fumée d'**un seul** fournisseur : `FUMEE=1 MODELES="anthropic:claude-haiku-5-5" bash outils/goship-ai/essais-mac/comparer.sh`,
   puis taper `OUI`. Attendu : « FUMÉE RÉUSSIE », coût de quelques centimes, aucune panne de forme.
10. [ ] Comparer le coût affiché à celui de la console du fournisseur, puis faire de même pour OpenAI et Gemini, un à la fois.
11. [ ] Vérifier dans `journal.log` : « Dépôt inchangé », aucun « ATTENTION », et noter si le conteneur des fonctions a été retiré.
12. [ ] Renvoyer `synthese-*.md`, `depenses.json` et `resultats-*.json` de la fumée **avant** de lancer l'essai complet.
13. [ ] Décider des questions en créole : relecture par un locuteur natif avant l'essai complet, ou résultats laissés à part.
