# GoShip AI — dossier du projet

Ce dossier (exclu de la publication par `deploy.yml`) rassemble le projet GoShip AI.

| Document | Rôle | Statut |
|---|---|---|
| `GOSHIP-AI-MASTER-PROJECT.md` | cahier des charges du propriétaire (version 1.0, 15/12/2026), déplacé ici depuis la racine | référence |
| `GOSHIP-AI-PHASE-0-AUDIT.md` | audit de l'existant | Phase 0, à revoir |
| `GOSHIP-AI-ARCHITECTURE-ASSESSMENT.md` | architecture proposée, choix à décider | Phase 0, révisé le 15/12/2026 (base vivante) |
| `GOSHIP-AI-IMPLEMENTATION-ROADMAP.md` | phases 1 à 8, préalables, fichiers touchés | Phase 0, révisé le 15/12/2026 (base vivante) |
| `GOSHIP-AI-RISK-REGISTER.md` | risques et frontières de production | Phase 0, révisé le 15/12/2026 (base vivante) |
| `GOSHIP-AI-ARCHITECTURE.md` | architecture du noyau central tel qu'il est écrit | Phase 1, à revoir |
| `GOSHIP-AI-SECURITY-MODEL.md` | les trois couches, droits d'entrée, risques résiduels, preuves | Phase 1, à revoir |
| `GOSHIP-AI-API-SPECIFICATION.md` | contrat des deux fonctions Edge et des fonctions de la base | Phase 1, à revoir |
| `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` | essais de la Phase 1 sur le projet Supabase d'essai (E) : preuves, constats, retour arrière | Phase 1, à revoir |
| `GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md` | base de connaissances vivante et moteur de synchronisation : plan des Phases 2 et 6, critères d'acceptation, décisions K1–K8 | proposition, à approuver |
| `GOSHIP-AI-RAPPORT-PHASES-0-1.md` | rapport de synthèse des Phases 0 et 1 (chronologie, preuves, constats, décisions attendues) | Phase 1 |

**Phase 0** : fusionnée (PR 103). **Phase 1** : autorisée le 15/12/2026 « sans fournisseur d'IA, sur
base jetable » ; code dans `outils/goship-ai/` (hors de `migrations.txt`, hors publication), bancs
`essai-goship-ai.py` et `essai-goship-ai-noyau.mjs`. **Essais sur le projet d'essai (E)** : autorisés
le 15/12/2026 et faits (SQL installé, `db-pre-request` déclaré, deux fonctions Edge déployées, sans
fournisseur) ; rien en préproduction ni en production ; aucun fournisseur d'IA n'est contacté.

Aucune autre étape (fournisseur d'IA, préproduction, production, Phase 2) n'est autorisée tant que le
propriétaire ne l'a pas écrit.
