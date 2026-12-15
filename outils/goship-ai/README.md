# GoShip AI — noyau central (Phase 1)

> **Candidat de développement.** Autorisation du propriétaire du 15/12/2026 : « Phase 1 sans
> fournisseur d'IA, sur base jetable », puis essais sur le projet d'essai (E) autorisés et faits le
> même jour (`docs/goship-ai/GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`). Rien ici ne s'installe ni ne se
> déploie en préproduction ou en production. Le SQL n'est **pas** dans
> `outils/migrations.txt`. Ce dossier n'est pas publié (`deploy.yml` exclut `outils/`).

- `sql/goship-ai-noyau.sql` — rôle `goship_assistant`, tables fermées, catalogue, santé, réglages,
  fonction « avant requête » de PostgREST, effacement avec le compte.
- `supabase/` — projet Supabase des deux fonctions Edge `assistant-client` et `assistant-equipe`
  (Deno), qui ne font qu'appeler le noyau commun `supabase/functions/_shared/*.mjs`.

Documentation : `docs/goship-ai/GOSHIP-AI-ARCHITECTURE.md`, `GOSHIP-AI-SECURITY-MODEL.md`,
`GOSHIP-AI-API-SPECIFICATION.md`. Bancs : `outils/essais-services/LISEZ-MOI.md`, section GoShip AI.

Avant toute installation ailleurs que sur une base jetable, il faut une autorisation écrite nommée,
avec son environnement : installer le SQL, déclarer `db-pre-request` (configuration de tout le
projet), déployer les fonctions, brancher un fournisseur d'IA sont quatre étapes distinctes.
