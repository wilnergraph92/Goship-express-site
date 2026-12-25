# GoShip AI — un modèle Ollama local sur l'ordinateur du propriétaire

> Autorisation du propriétaire du 23/12/2026 : « l'adaptateur Ollama en local ». Ce document décrit ce
> qui a été écrit, ce qui est garanti, comment l'essayer sur le Mac et ce qui n'a **pas** été éprouvé.
> Il n'autorise rien de plus : ni fournisseur d'IA en ligne, ni projet d'essai, ni préproduction, ni
> production (préalable A3 de la feuille de route toujours ouvert).
>
> **Choix du propriétaire du 24/12/2026** : « je choisi ollama qwen3:8b pour commencer », précisé par sa réponse
> « Local seulement » : `qwen3:8b` est le modèle des essais **sur le Mac**, avec une pile Supabase locale. Le
> projet d'essai E, la préproduction et la production gardent « aucun modèle » ; aucune variable `GOSHIP_AI_*`
> n'est posée sur E. Le fournisseur pour le service (A3) reste à choisir.

## 1. Ce que c'est

Ollama fait tourner un modèle de langage ouvert (Qwen, par exemple) **sur l'ordinateur lui-même**, sans
service en ligne. Le noyau de GoShip AI parle au modèle par une seule interface (`modele.mjs` :
`repondre({ systeme, messages, outils, langue })`). L'adaptateur
`outils/goship-ai/supabase/functions/_shared/ollama.mjs` traduit cette interface vers l'API `/api/chat`
d'Ollama, et rien de plus.

Le modèle ne reçoit que ce que le noyau lui donne : les consignes, l'historique de la conversation, les
outils de son contexte (ceux que les permissions du compte ouvrent) et le résultat des outils. Chaque
appel d'outil qu'il propose repasse par le noyau : catalogue fermé, schéma strict, puis la base qui
revérifie le compte et la permission. Un modèle local n'a pas plus de droits qu'un autre.

## 2. Les garanties (vérifiées par le banc)

| Garantie | Comment |
|---|---|
| Machine locale seulement | l'adresse d'Ollama doit être `localhost`, `127.0.0.1`, `::1` ou `host.docker.internal` (la pile Supabase locale dans Docker), sans identifiants, sans chemin ; sinon `OLLAMA_NOT_LOCAL` **à la création**, avant tout appel |
| Aucun modèle « en ligne » d'Ollama | un nom de modèle finissant par `cloud` (`gpt-oss:120b-cloud`) est refusé à la création (`OLLAMA_CLOUD_REFUSED`) : Ollama le ferait tourner sur ses serveurs. **Limite** : un tel modèle recopié sous un autre nom ne se voit pas ; pour l'exclure, mettre `"disable_ollama_cloud": true` dans `~/.ollama/server.json` |
| Jamais avec un projet hébergé | `serveur.mjs` ne branche Ollama que si `SUPABASE_URL` est elle aussi locale (`localhost`, `127.0.0.1`, `kong` : la pile `supabase start`). Une fonction Edge du projet d'essai, de la préproduction ou de la production garde « aucun modèle », **même si quelqu'un pose les variables** : le journal dit `OLLAMA_HOSTED_PROJECT_REFUSED` et Ollama n'est jamais appelé |
| Aucun autre fournisseur par ce chemin | `GOSHIP_AI_FOURNISSEUR` n'accepte que `ollama` ; toute autre valeur donne « aucun modèle » (`PROVIDER_REFUSED`) |
| Rien de secret vers Ollama | ni jeton du compte, ni clé du projet, ni en-tête d'autorisation |
| Pannes honnêtes | Ollama arrêté, lent (au-delà du délai : 120 s par défaut, `GOSHIP_AI_OLLAMA_DELAI` de 10 à 600 s), en erreur, réponse illisible ou de plus d'1 Mo : `MODEL_UNAVAILABLE`, l'assistant le dit, le tour est clos avec l'erreur ; la réponse d'Ollama n'est jamais recopiée |
| Raisonnement retiré | Qwen 3 « réfléchit » par défaut : la réflexion est demandée éteinte (`think: false`, plus rapide), et un texte entre `<think>` et `</think>` est retiré s'il arrive quand même |
| Consignes jamais coupées en silence (dans la limite de 8192 jetons) | l'adaptateur demande à Ollama une mémoire de 8192 jetons (`num_ctx`) ; sans ce réglage, Ollama en prenait 4096 sur le Mac d'essai et coupait le début d'une demande plus longue (24/12/2026). Le noyau ne renvoie plus en entier une fiche que le modèle a déjà reçue dans le même tour. **Limite** : une très longue conversation peut encore dépasser 8192 ; dans ce cas la réponse **n'est pas servie** : si Ollama dit avoir lu toute sa mémoire (`prompt_eval_count` ≥ 8192), l'adaptateur rend `MODEL_UNAVAILABLE` (24/12/2026, `essai-goship-ai-ollama.mjs` section 4) |
| Fonctions Edge inchangées | `assistant-client` et `assistant-equipe` n'importent toujours que `serveur.mjs` et ne nomment pas Ollama ; sans variable posée, rien ne change (« aucun modèle ») |

Banc : `node --test outils/essais-services/essai-goship-ai-ollama.mjs` (8 essais, un faux serveur Ollama
sur `127.0.0.1`, aucun modèle téléchargé, aucun appel sortant), lancé par la CI (`essais.yml`). Le banc du
noyau (`essai-goship-ai-noyau.mjs`, 41 essais) passe aussi.

## 3. L'essayer sur le Mac

**Le plus simple (23/12/2026)** : `bash outils/goship-ai/essais-mac/lancer.sh` fait toutes les étapes
ci-dessous avec `qwen3:8b`, puis interroge les deux assistants et écrit un rapport (réussi / échec / non testé) :
API d'Ollama, Docker, pile locale jetable dans `~/goship-ollama-essai` (hors du dépôt), chaîne et GoShip AI,
comptes et colis synthétiques, tâches planifiées désactivées, `functions serve --env-file`, outils permis,
outil inconnu forcé par un relais d'essai (127.0.0.1:11435), droits, panne, langues, refus d'un projet hébergé.
Mode d'emploi : `outils/goship-ai/essais-mac/LISEZ-MOI.md`.

À la main — prérequis : Ollama installé et lancé, Docker Desktop, la CLI Supabase.

1. **Le nom exact du modèle.** Le nom « Qwen 3.5b » n'existe pas tel quel chez Ollama ; lisez celui que
   vous avez :

   ```bash
   ollama list
   ```

   Par exemple `qwen3:4b` ou `qwen2.5:3b`. Le modèle doit savoir appeler des outils (Qwen 2.5 et Qwen 3 le
   savent). Une version récente d'Ollama est conseillée (le réglage `think` date de 2025).

2. **Une pile Supabase locale**, jamais un projet en ligne, avec la chaîne de migrations et GoShip AI
   installées comme sur les bases jetables (`outils/essais-services/LISEZ-MOI.md`). **N'y chargez aucune
   sauvegarde de la production** : des comptes synthétiques suffisent.

3. **Un fichier de variables local**, hors du dépôt (par exemple `~/goship-ollama.env`) :

   ```
   GOSHIP_AI_FOURNISSEUR=ollama
   GOSHIP_AI_OLLAMA_MODELE=qwen3:4b
   GOSHIP_AI_OLLAMA_URL=http://host.docker.internal:11434
   GOSHIP_AI_OLLAMA_DELAI=240
   ```

   `GOSHIP_AI_OLLAMA_DELAI` est facultative : les secondes d'attente d'une réponse d'Ollama, de 10 à
   600, 120 par défaut. Une valeur illisible ou hors bornes : aucun modèle n'est pris et le journal dit
   `OLLAMA_TIMEOUT_INVALID`. La passerelle de la pile locale coupe une requête à 150 s : au-delà, portez
   aussi son délai, comme le fait `essais-mac/lancer.sh` (290 s, pile jetable seulement).

   Pas de clé : Ollama n'en demande pas. Ne mettez jamais ces variables dans les secrets d'un projet
   Supabase en ligne (elles y seraient ignorées, mais elles n'ont rien à y faire).

4. **Servir les fonctions** depuis `outils/goship-ai/` :

   ```bash
   supabase functions serve --env-file ~/goship-ollama.env
   ```

5. Se connecter avec un compte synthétique de la pile locale et poser une question à
   `http://127.0.0.1:54321/functions/v1/assistant-equipe`.

Si les fonctions n'atteignent pas Ollama (`MODEL_UNAVAILABLE`), **n'ouvrez pas Ollama au réseau**
(`OLLAMA_HOST=0.0.0.0`) : dites-le-moi, on cherchera une solution qui reste sur la machine.

## 4. Ce qu'il faut savoir avant de juger les réponses

- Un petit modèle (3 à 4 milliards de paramètres) se trompe plus souvent qu'un grand : il peut mal
  choisir un outil, mal résumer une fiche ou mélanger les langues (le créole surtout). C'est un banc
  d'essai pour voir le circuit, pas une mesure de ce que vaudrait l'assistant en service.
- Les réponses sont lentes sur un portable (de quelques secondes à plus d'une minute).
- Les **cinq fiches ne sont pas validées** : sur une pile locale, la recherche n'en sert aucune tant
  qu'elles ne sont pas approuvées dans cette base. Les **trois modules** sont validés (23/12/2026) mais
  doivent être approuvés dans la base locale, comme sur E.

## 5. Éprouvé et non éprouvé

Éprouvé (CI, sans réseau) : refus de toute adresse non locale ; refus avec un projet hébergé ; traduction
des consignes, de l'historique, des outils et des résultats ; un tour complet (outil permis servi, outil
inconnu refusé par le noyau, réponse) ; pannes ; aucun secret vers Ollama ; le délai réglable (lecture,
bornes, coupure au délai choisi et pas avant).

Vérifié aussi le 23/12/2026, en lecture seule : les deux fonctions Edge déployées sur le projet d'essai E
(version 2) ne contiennent ni Ollama ni `GOSHIP_AI_FOURNISSEUR` ; leur modèle est toujours « aucun ».
Redéployées le 24/12/2026 en version 3 (code de `main`, adaptateur compris) : aucune variable
`GOSHIP_AI_*` sur E, le projet est hébergé, le modèle reste « aucun » (`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`,
section 41).

### Six questions en anglais et en espagnol (24/12/2026)

Même Mac, même modèle, pile locale jetable, comptes synthétiques, fiches en français seulement ; passerelle
de la pile portée à 290 s. Code : recherche avec lexique anglais / espagnol, fiche répétée raccourcie,
`num_ctx` 8192.

| Question | Fiches | Réponse | Durée |
|---|---|---|---|
| Annoncer un achat (en) | la bonne en premier | juste, en anglais (avant : hors sujet, en français, 157 s) | 256 s |
| Annoncer un achat (es) | la bonne en premier | juste, en espagnol (avant : hors sujet, en français, 163 s) | 252 s |
| « Livré par le transporteur » (en) | la bonne en premier | **en partie fausse** : dit bien que GoShip n'a pas encore reçu le colis, mais aussi qu'il est « entre les mains du transporteur » | 110 s |
| « Livré par le transporteur » (es) | la bonne en premier | juste, en espagnol | 109 s |
| Prix de l'assurance (en) | aucune, à raison | aucun prix inventé, mais **en français** | 52 s |
| Prix de l'assurance (es) | aucune, à raison | aucun prix inventé, en espagnol | 58 s |

Aucune coupure signalée par Ollama (`truncating input prompt`) ; la demande la plus longue fait 2 936 jetons,
contre environ 4 250 avant. Un seul passage : le modèle peut répondre autrement une autre fois. Les deux
réponses de plus de 250 s seraient coupées par une passerelle réglée à 150 s.

### Essais réels sur le Mac du propriétaire (23/12/2026)

Rapport `rapport-20261223-204838.md` de `essais-mac/lancer.sh`, gardé sur le Mac dans
`~/goship-ollama-essai` (hors du dépôt), avec `preuves-…json` et `journal-…log`. Mac Intel (Darwin
x86_64, sans carte graphique utilisable par Ollama), Ollama 0.40.25, modèle `qwen3:8b`, Node 22.23.5,
CLI Supabase 3.8.0, Docker 29.9.3. Pile Supabase locale jetable (`http://127.0.0.1:54321`), comptes
`*@essai-ollama.invalid`, aucune sauvegarde chargée, aucune tâche planifiée, aucune clé dans le coffre.

**Totaux : 59 réussis, 3 échecs, 0 non testé.**

| Ce qui était demandé | Résultat |
|---|---|
| API d'Ollama sur le Mac | Réussi : `/api/version`, `qwen3:8b` dans `/api/tags`, `/api/chat` répond (T1) |
| Docker Desktop et pile Supabase locale | Réussi : pile démarrée, adresse locale, 64 migrations + 7 fichiers GoShip AI (T2, T4) |
| `host.docker.internal:11434` | Réussi : joint depuis un conteneur de la pile et depuis les fonctions (T3, B-relais : 5 requêtes) |
| Bases jetables, comptes synthétiques, aucune donnée réelle | Réussi : 0 compte hors du domaine d'essai ; pg_cron 0 ; coffre 0 hors liens publics (T4) |
| `functions serve` avec un fichier de variables hors du dépôt | Réussi : `ollama.env` (chmod 600, aucune clé) et `ollama-relais.env` (T5) |
| Droits de `assistant-equipe` | Réussi : sans jeton 401, compte client 403 `PERMISSION_DENIED`, clé publique seule 401 (A-droit) |
| Outils permis | Réussi : seuls les outils que le rôle ouvre ont servi, pour l'employé, l'administration et le client ; aucun outil de comptabilité sans la permission (A-outil-*p, A-client-1p) |
| Outil inconnu | Réussi : demandé au vrai modèle, rien d'exécuté ; forcé par le relais, refusé par le noyau, `TOOL_NOT_ALLOWED` rendu au modèle, colis intact, 2 refus journalisés (A-inconnu, B-inconnu-retour, B-inconnu-colis, T8) |
| Client | Réussi : ses colis seulement, jamais ceux d'un autre ; demande d'aide « ouvert » (A-client) ; visiteur refusé, canal éteint (A-visiteur) |
| Erreurs | Réussi : Ollama en panne → 503 `MODEL_UNAVAILABLE`, rien de sa réponse recopié (B-panne) |
| Langue | Réussi côté serveur pour ht, es, en (A-langue-*) ; voir l'échec es ci-dessous |
| Secrets | Réussi : ni jeton, ni clé, ni en-tête d'autorisation vers Ollama ; sans flux, réflexion éteinte (B-secrets, B-modele) |
| Journal | Réussi : 0 ligne avec le texte des questions, sur 58 (T9) |
| Jamais appelé par un projet hébergé | Réussi : variables Ollama posées avec un projet hébergé → modèle « aucun », 503, 0 requête vers Ollama (C-choix, C-appel) ; et code déployé sur E sans Ollama (lecture seule, ci-dessus) |
| Dépôt inchangé | Réussi : `git status` identique avant / après (T10) |

**Les 3 échecs**

- **A-outil-2m (modèle)** : à une question sur un colis, `qwen3:8b` a cherché dans les connaissances au lieu
  d'appeler `colis_situation`. La réponse a été servie (HTTP 200), sans outil interdit. **Corrigé le
  24/12/2026 : c'était une erreur du banc**, pas du modèle : `colis_situation` ne rend que des totaux par
  statut, et l'assistant de l'équipe n'a aucun outil qui lise un colis précis. L'essai vérifie désormais une
  réponse servie sans outil hors permis, et garde le texte dans les preuves pour relecture. Donner ou non un
  outil de lecture d'un colis précis à l'équipe est une décision du propriétaire.
- **A-langue-esm (modèle)** : la langue demandée était bien `es` côté serveur, mais le modèle a répondu en
  français. Même nature : consigne de langue reçue, non suivie par ce modèle.
- **B-inconnu (lenteur)** : le refus de l'outil inconnu a eu lieu (vérifié par B-inconnu-retour et
  B-inconnu-colis), puis la réponse finale de `qwen3:8b` a dépassé le délai de 120 s de l'adaptateur
  (`ollama.mjs`) : 503 `MODEL_UNAVAILABLE` à 120,3 s. La session du Mac l'a vu réussir à la relance. Sur
  ce Mac, la réponse la plus longue a pris 149,1 s (T7 : 11 réponses, aucune coupée à 150 s) ; la passerelle
  de la pile jetable avait été portée à 290 s pour juger le code. **Suite (24/12/2026)** : le délai est
  réglable par `GOSHIP_AI_OLLAMA_DELAI` (10 à 600 s, 120 par défaut ; essai 8 du banc), et le script
  attend 240 s par réponse. Pas encore relancé sur le Mac avec ce réglage.

**Corrections faites pendant ces essais** (PR 116) : `serveur.mjs` accepte `http://kong:8000`, l'adresse de
la base vue depuis les fonctions dans Docker, seulement avec Ollama local (essai 7 du banc) ; le script a
été adapté à macOS et à la date de naissance obligatoire.

**Toujours non éprouvé** : la qualité des réponses de Qwen sur les questions de référence
(`docs/goship-ai/connaissances/questions-reference.json`) ; un Mac avec puce Apple ou un modèle plus
petit (`qwen3:4b`), plus rapides ; une pile sans la passerelle portée à 290 s.

## 6. Ce que cela n'autorise pas

Aucun fournisseur d'IA en ligne (A3 reste ouvert), aucune variable posée sur le projet d'essai, la
préproduction ou la production, aucune donnée réelle de client dans la pile locale, aucun allumage de
`assistantEquipe` ou `assistantClient` sur le site.
