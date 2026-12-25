# Essais réels d'Ollama local, sur le Mac du propriétaire

Depuis la racine du dépôt, sur le Mac, avec Ollama lancé, Docker Desktop démarré, la CLI
Supabase et Node 18 ou plus (sans CLI Supabase ni Homebrew, le script passe par `npx supabase`,
téléchargé une fois dans le cache de npm) :

```bash
bash outils/goship-ai/essais-mac/lancer.sh
```

Durée : 30 à 70 minutes depuis le 24/12/2026 (8 questions de plus au vrai modèle, et un essai qui
attend volontairement plus que le délai) ; avant : 15 à 40 minutes (premier démarrage de la pile, chaîne de migrations, réponses de `qwen3:8b`).
Rien n'est écrit dans le dépôt. Tout va dans `~/goship-ollama-essai/`, qui contient la pile locale
jetable, le fichier de variables `ollama.env`, les journaux et le rapport. À la fin, la pile est
arrêtée et ses volumes sont supprimés (`GARDER=1` pour la laisser démarrée).

Une réponse de `qwen3:8b` peut dépasser 120 s sur un Mac sans carte graphique utilisable : le script
attend 240 s par réponse (`GOSHIP_AI_OLLAMA_DELAI`). Pour changer : `DELAI=300 bash outils/goship-ai/essais-mac/lancer.sh`
(10 à 600 s).

Le script s'arrête de lui-même si une autre pile Supabase locale occupe déjà le port 54321.

À renvoyer : `rapport-<date>.md` et `preuves-<date>.json`. Ils ne contiennent ni mot de passe ni
jeton : le script les retire s'il en trouve.

Ajouts du 24/12/2026 : langue du canal client (fr, ht, es, en), aucune balise `<think>` servie,
l'assistant interne n'écrit rien (empreinte des tables avant / après une demande d'écriture), la file
de support de la Phase 7 par la vraie API de la pile, et par le relais d'essai une réponse illisible,
vide, une réflexion `<think>` à retirer, un Ollama trop lent (`B-lent`, environ `DELAI` + 20 s) et un
Ollama arrêté.

Ce que le script vérifie et ses garde-fous : en-tête de `lancer.sh` et
`docs/goship-ai/GOSHIP-AI-OLLAMA-LOCAL.md`.

## Essai comparatif A3 (25/12/2026)

`PREPARER=1 bash outils/goship-ai/essais-mac/lancer.sh` prépare seulement la pile et les données fictives
(sans Ollama) et la laisse démarrée ; `bash outils/goship-ai/essais-mac/comparer.sh` interroge ensuite les
modèles d'Anthropic, d'OpenAI et de Google (et qwen3:8b en témoin), avec les clés rangées par le propriétaire
hors du dépôt. Marche à suivre complète : `docs/goship-ai/GOSHIP-AI-A3-ESSAI.md`.

Depuis l'audit du 25/12/2026 (`docs/goship-ai/GOSHIP-AI-A3-PREEXECUTION-AUDIT.md`) : `PLAN_SEUL=1` affiche le plan
et le coût estimé sans rien lancer ; `FUMEE=1` fait l'essai de fumée (3 questions par modèle) ; le banc a des
plafonds en dollars (`PLAFOND_TOTAL_USD`, 45 $ ; `PLAFOND_FOURNISSEUR_USD`, 20 $) vérifiés avant chaque demande ;
les clés sont lues par `cles.mjs` seulement, jamais par le shell ; la clé de l'aveugle va dans `proprietaire/`,
à l'écart des fichiers des relecteurs (`relecteurs/`).
