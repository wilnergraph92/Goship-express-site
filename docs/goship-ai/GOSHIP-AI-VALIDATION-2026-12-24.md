# GoShip AI — Validation d'ensemble, travail restant, réconciliation (24/12/2026)

> Réponse à la demande du propriétaire « Comprehensive Validation, Remaining Work, and Documentation
> Reconciliation ». Tout ce qui suit a été fait **en local** : bases PostgreSQL jetables, serveur
> PostgREST local, données synthétiques, branche `claude/focused-turing-e70980`. **Rien n'a été installé,
> déployé ni réglé sur le projet d'essai E**, en préproduction ou en production ; aucun fournisseur d'IA
> en ligne ; aucune variable `GOSHIP_AI_*` posée nulle part ; `config.js` (drapeaux `assistantClient`,
> `assistantEquipe`) non touché ; aucune clé de service lue ; aucune fusion.

## A. Résumé pour la direction

1. **Les vrais essais avec Ollama `qwen3:8b` n'ont pas pu être relancés.** Le Mac a refusé la connexion à
   cette session (`start_failed`, sans cause donnée) ; ce conteneur n'a ni Docker ni Ollama. Le banc du
   Mac a été **étendu** (12 vérifications réelles de plus) et attend d'être lancé sur le Mac. Les seuls
   résultats réels restent ceux du 23/12/2026 : 59 réussis, 3 échecs (2 du modèle, 1 de lenteur, corrigée
   depuis par le délai réglable). **Aucun essai simulé n'est présenté ici comme un essai réel.**
2. **Une faille du canal des visiteurs est corrigée en local** : un appel direct à PostgREST pouvait
   inventer son installation et son empreinte d'adresse, et contourner les quotas. L'Edge signe désormais
   chaque appel (HMAC-SHA256), et la base refuse ce qui n'est pas signé dès que le secret est posé.
   Éprouvé par HTTP réel ; **pas installé sur E** (décision C7).
3. **La conservation des visiteurs est complétée** : purge complète motivée et journalisée, empreinte
   d'adresse retirée après un jour, comptée par `assistant_sante()`. Aucune tâche planifiée posée.
4. **La Phase 7 est éprouvée par la vraie API** (PostgREST local, jetons signés) : chaque geste permis et
   refusé, jetons falsifiés, expirés, rôles prétendus, en-têtes de l'assistant et du visiteur. P7-D3 et
   P7-D5 ont maintenant des vérifications explicites. **P7-D2 (notifications) n'est pas implémentée.**
5. **Brouillons** : la première fiche pour le public (non importée, non approuvée) et les traductions
   en, es, ht des trois modules (jamais importées ; mêmes questions, mêmes bonnes réponses que le français,
   vérifié par l'atelier). À relire par des personnes de langue maternelle.
6. **Documentation réconciliée** : une section 0 « État actuel » en tête de `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`
   distingue `main`, E, base jetable, vraie API de E et vrai modèle ; la section 40 reçoit une note sans être
   réécrite ; le statut réel de P7-D2 à P7-D5 est écrit dans `GOSHIP-AI-SUPPORT-WORKFLOW.md`.

## B. Preuves techniques

Commit de départ : `main` = `53de1b9` (PR 123). Branche : `claude/focused-turing-e70980`. Versions des
fonctions Edge sur E : **4** (inchangées). Tous les bancs Python tournent sur PostgreSQL 16 jetable
(`pgserver`) ; ceux marqués « HTTP » lancent un vrai serveur PostgREST v12 contre cette base.

### B1. Essais simulés (aucun réseau, modèle simulé)

| Essai | Environnement | Attendu | Obtenu | Résultat |
|---|---|---|---|---|
| `essai-goship-ai-noyau.mjs` (40 essais, dont la signature du transport, comparée à `node:crypto`) | Node, doublure de base | tout réussi | 40/40 | réussi |
| `essai-goship-ai-ollama.mjs` (8 essais : adresse locale, traduction, pannes, illisible, vide, lent, arrêté, délai réglable) | Node, faux Ollama | tout réussi | 8/8 | réussi |
| `connaissances.py verifier` | atelier | 0 erreur | 6 fiches, 0 erreur | réussi |
| `formation.py verifier` (dont les 9 brouillons : structure, bonnes réponses) | atelier | 0 problème | 3 modules, 9 brouillons, 0 problème ; une bonne réponse changée dans un brouillon est refusée | réussi |
| `relecture.py verifier` | atelier | à jour | à jour (régénéré : la fiche publique y figure) | réussi |

### B2. Essais sur base jetable et par la vraie API locale (PostgREST)

| Banc | Ce qui est nouveau | Obtenu | Résultat |
|---|---|---|---|
| `essai-goship-ai-client.py` (HTTP) | G bis : signature du canal (avant le secret, un appel direct passe : risque constaté ; avec le secret, non signé, autre installation, autre adresse, adresse retirée, plus de 5 min avant ou après, majuscules, autre secret, secret trop court : tous refusés ; signé : accepté ; le vrai transport Edge signe comme la base l'attend ; le compte connecté n'est pas touché) ; purge des visiteurs (droits, motif, effacement, empreinte retirée, comptes intacts, journal intact, `journal_audit` sans texte, rejouée sans effet, verrou des messages) | **178/178** (144 avant) | réussi |
| `essai-goship-ai-support.py` (HTTP) | D bis (P7-D3, P7-D5) ; E : 21 vérifications par la vraie API | **66/66** (42 avant) | réussi |
| `essai-goship-ai.py` (HTTP) | non-régression du noyau | 148/148 | réussi |
| `essai-goship-ai-donnees.py` | non-régression | 126/126 | réussi |
| `essai-goship-ai-connaissances.py` (HTTP) | la fiche publique passe le cycle d'import sur base jetable | 179/179 | réussi |
| `essai-goship-ai-formation.py` | brouillons ni importés ni copiés en démo | **85/85** (84 avant) | réussi |
| `essai-goship-ai-synchro.py` | cycle de vie de la connaissance vivante (détection, propositions, contrôles, surveillance, retour arrière) ; brouillons hors de la carte | 127/127 | réussi |
| `essai-production.py` | contrôle de sécurité avec `assistant_canal_verifier` en liste blanche (section 6) | 85/86 : seul manque l'outil `rclone`, absent de l'environnement de travail, présent en CI (même résultat qu'avant ce travail) | réussi, hors `rclone` |

Phase 7 par HTTP, détail (`essai-goship-ai-support.py`, section E) :

| Appel | Attendu | Obtenu |
|---|---|---|
| employé : `support_file`, `support_fiche` | 200, sans e-mail ni téléphone | 200, conforme |
| client : file, fiche, changement | `PERMISSION_DENIED` ×3 | conforme |
| sans jeton (anon) | refus de droit | conforme |
| jeton signé d'un autre secret ; jeton expiré | 401 de PostgREST | conforme |
| jeton de client qui se dit administrateur (`app_metadata.role`, `user_role`, `permissions`) | `PERMISSION_DENIED` | conforme |
| jeton d'un compte inconnu | `PERMISSION_DENIED` | conforme |
| jeton `service_role` signé du vrai secret | aucune fonction de la file | conforme |
| employé avec l'en-tête de l'assistant ; en-tête visiteur | refus de droit | conforme |
| employé : fermer, priorité, affecter | `PERMISSION_DENIED` ×3 | conforme |
| administration : affecter au client ; à un employé ; priorité haute | `INVALID_ASSIGNEE` ; 200 « ouvert » ; 200 « haute » | conforme |
| autre employé prend ; employé désigné prend | `ALREADY_ASSIGNED` ; 200 « pris en charge » | conforme |
| note, résoudre sans motif, résoudre ; gérance ferme ; action inconnue | 200 ; `REASON_REQUIRED` ; 200 ; 200 ; `INVALID_TRANSITION` | conforme |
| le client lit « fermé », sans la note interne | 200 | conforme |
| journal d'audit : 6 gestes réussis, sans texte ; aucune table opérationnelle touchée | — | conforme |

### B3. Essais sur E

Aucun nouvel essai sur E dans ce travail. Les preuves de E sont celles des sections 1 à 43 de
`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` (dernière : section 43, P7-D1, session simulée). Sur E, la file de
support n'a jamais été appelée par l'API REST (sessions simulées seulement).

### B4. Essais avec le vrai modèle (Ollama `qwen3:8b`)

| Essai | Environnement | Résultat |
|---|---|---|
| Banc du Mac, 23/12/2026 | Mac Intel, Ollama 0.40.25, pile Supabase locale jetable | 59 réussis, 3 échecs (`GOSHIP-AI-OLLAMA-LOCAL.md`) |
| Banc du Mac étendu (24/12/2026) : langue du canal client ×4, `<think>`, écriture refusée (empreinte des tables), file de support par l'API, réponse illisible, vide, `<think>` renvoyé, lenteur, Ollama arrêté | Mac | **non testé** : connexion au Mac refusée (`start_failed`) ; à lancer avec `bash outils/goship-ai/essais-mac/lancer.sh` |

Ce qui ne peut pas être affirmé sans ce lancement : la qualité des réponses de `qwen3:8b` en ht, es, en,
fr ; le choix des outils par le modèle au-delà du 23/12 ; la formulation du statut « pris en charge » par
un vrai modèle.

## C. Registre du travail restant

| # | Travail | Priorité | État | Effet | Prochaine action | Environnement | Autorisation du propriétaire |
|---|---|---|---|---|---|---|---|
| R1 | Lancer le banc du Mac étendu | haute | prêt, non lancé | seule preuve possible du vrai modèle | lancer `lancer.sh` sur le Mac (ou rouvrir la connexion à cette session) | Mac, pile jetable | non (déjà accordé : Ollama local) |
| R2 | Fusionner cette branche | haute | PR brouillon | met les correctifs dans `main` | relecture, CI verte | dépôt | **oui** (fusion) |
| R3 | Installer la signature du canal sur E | haute avant tout vrai visiteur | écrite, éprouvée en local | ferme le contournement des quotas | SQL du noyau §6 bis, secret dans le coffre et dans l'Edge, redéploiement | E | **oui** (C7) |
| R4 | Installer la purge des visiteurs sur E et la planifier | moyenne | écrite, éprouvée en local | conservation garantie même sans visiteur | SQL du noyau §6 ter ; tâche pg_cron à décider | E | **oui** (C3) |
| R5 | Anti-robot | haute avant un canal public réel | proposition seulement | robots qui passent par l'Edge | choisir l'approche (C2), puis construire et éprouver en local | local, puis E | **oui** (C2) |
| R6 | Notifications de la file (P7-D2) | haute pour finir la Phase 7 | non commencé | l'équipe n'est pas prévenue d'une demande | auditer le Centre de communication, puis incrément sur base jetable, éteint, sans envoi | jetable | déjà accordée (approche) ; envoi réel : non |
| R7 | Écran de la file dans le tableau de bord | moyenne | non commencé | l'équipe passe par l'API | incrément démo + base jetable | jetable, démo | non (Phase 7 accordée) |
| R8 | Relire les brouillons de traduction | moyenne | brouillons écrits | formation dans la langue de l'employé | relecture par des personnes de langue maternelle, puis copie dans `docs/goship-ai/formation/` | dépôt | **oui** (approbation des traductions) |
| R9 | Fiche publique : relecture et approbation | moyenne | brouillon | le canal des visiteurs n'a aucune fiche publique | relecture, import sur base jetable, puis décision | jetable, puis E | **oui** |
| R10 | Rejouer la file par l'API REST de E | basse | non fait | aujourd'hui sessions simulées seulement | essais HTTP avec mot de passe temporaire, comme la section 29 | E | **oui** (essais sur E) |
| R11 | Fiche du tarif du transport | — | en attente | sensible | approbation du propriétaire | E | **oui** |
| R12 | Fournisseur d'IA pour E et au-delà (A3) | — | ouvert | aucun modèle hors du Mac | décision | — | **oui** |

## D. État réel des Phases 1 à 7

| Phase | Dans `main` | Sur E | Éprouvée | Ce qui manque |
|---|---|---|---|---|
| 1. Noyau | fait | installé, Edge v4 | jetable + API de E + Ollama local (23/12) | — (portes d'entrée provisoires notées dans l'architecture) |
| 2. Connaissance vivante | fait sauf l'écran de revue (K3) | installé ; 4 fiches approuvées, fiche tarif en attente | jetable + E | écran de revue ; aucune fiche publique approuvée |
| 3. Lectures des données | fait | installé | jetable + E ; outils choisis par `qwen3:8b` (23/12) | — |
| 4. Formation et assistant interne | fait (mode démo pour l'écran) | installé ; 3 modules approuvés | jetable + démo + E | traductions (brouillons) |
| 5. Assistant client | fait sauf écran mobile et anti-robot | installé ; canal des visiteurs allumé sur E seulement | jetable + E | anti-robot, signature (locale), écran mobile |
| 6. Synchronisation continue | fait sur CI et jetable | SQL installé ; envoi éteint | jetable (127/127) | envoi vers E, ligne d'intégrité, écran de revue |
| 7. Support humain | incrément 1 + P7-D1 | installés | jetable + HTTP local + E (sessions simulées) | **notifications, écran, deux documents** : la Phase 7 **n'est pas finie** |

## E. Registre des décisions du propriétaire (seulement les vraies décisions)

| N° | Décision | Pourquoi elle vous revient |
|---|---|---|
| C7 | Installer la signature du canal des visiteurs sur E (SQL, secret dans le coffre de E et dans ses fonctions, redéploiement) | intervention sur E, secret à créer ; aucune autorisation actuelle ne la couvre |
| C2 | Anti-robot : preuve de travail sans fournisseur (proposée), ou fournisseur externe (Turnstile, hCaptcha) | expérience des clients sur téléphone ; un fournisseur demande une décision écrite |
| C3 | Purge des visiteurs : la planifier (pg_cron) et où | tâche planifiée sur un projet hébergé |
| P7-D2 | Confirmer le premier canal des notifications de la file (e-mail, éteint, sans envoi) au moment de l'incrément | envoi de messages ; Centre de communication |
| — | Fusionner la PR de ce travail | fusion |
| — | Approuver les traductions et la fiche publique, après relecture | contenu servi aux employés et aux visiteurs |
| A3 | Fournisseur d'IA au-delà du Mac | coût, données, contrat |

Fichiers de ce travail : `outils/goship-ai/sql/goship-ai-noyau.sql` (§6 bis, §6 ter, verrou des messages,
santé), `outils/goship-ai/supabase/functions/_shared/transport.mjs` et `serveur.mjs` (signature),
`outils/production/controle-securite.sql` (liste blanche), bancs `essai-goship-ai-client.py`,
`-support.py`, `-formation.py`, `-noyau.mjs`, `outils/goship-ai/formation.py` et `synchro.py` (brouillons),
banc du Mac (`essais.mjs`, `lancer.sh`, `LISEZ-MOI.md`), fiche
`docs/goship-ai/connaissances/public/adresse-miami/public.adresse_miami.fonctionnement.fr.md`, brouillons
`docs/goship-ai/formation/brouillons/`, documents `GOSHIP-AI-CUSTOMER-SECURITY.md` (§7),
`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` (§0, note de la §40), `GOSHIP-AI-SUPPORT-WORKFLOW.md`,
`GOSHIP-AI-RAPPORT-PHASE-7.md`, `GOSHIP-AI-IMPLEMENTATION-ROADMAP.md`, `README.md`.
