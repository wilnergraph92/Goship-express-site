# Communication Center — feuille de route vers la mise en service

**Établie le 23/11/2026 par Claude Code**, après la décision A : les candidates sont la base de la
Phase 2. Elle suit le plan officiel en 7 phases, sans nouvelle nomenclature. Les incréments sont
numérotés à la suite de C1–C7.3 et de 010. ✅ signale une étape faite et prouvée en local, ⏳ une étape
en cours ou à faire, 🔒 une étape qui exige une personne ou une autorisation nommée.

## Phase 1 — Architecture & security

| Étape | État |
|---|---|
| Décisions A–J prises sur délégation | ✅ `COMMUNICATION_CENTER_DECISIONS_DELEGUEES.md` |
| Hiérarchie des verrous des candidates | ✅ `COMMUNICATION_CENTER_VERROUS_CANDIDATES.md` |
| Questions Q1–Q7 adaptées aux candidates, version figée par empreinte | ✅ `COMMUNICATION_CENTER_DOSSIER_REVUE_CANDIDATES.md` (11 empreintes SHA-256, points R-1 à R-8 à examiner en priorité) ; commit de la version figée : **`c7702cb5afa4f4fde14500072b5c4762619606ae`** (23/11/2026). **Mis à jour le 09/12/2026** avec l'autorisation de la CEO : 12 empreintes, points N-1 à N-6, garanties d'envoi, scénarios T01–T16 et critères d'acceptation de l'avis du 08/12/2026 ; version figée : commit **`2f23717398caf742d4ca2ac083186a6749a4136a`** (09/12/2026 ; étiquette `revue-communication-2026-12-09` à poser par la CEO) |
| Revue indépendante humaine PostgreSQL | 🔒 la CEO envoie la demande de devis (D5 §6) |
| Audit du commit `46543ea` (26/11/2026, rédigé par une IA) : NO-GO, 4 blocages critiques | ✅ lot approuvé par la CEO et corrigé le 30/11/2026 : F-01 à F-04, F-06 à F-10, F-14 (`outils/migrations-candidates/README.md`) ; banc 760/760, image Supabase réelle 51/51 |
| Nouvelle revue du commit corrigé | ✅ revue de `16cdeac` faite par Claude Code à la demande de la CEO (07/12/2026), **non indépendante** : 1 défaut (R-1) reproduit puis corrigé, 4 points mineurs (R-2 à R-5, `outils/migrations-candidates/README.md`) |
| Revue humaine indépendante du commit corrigé | 🔒 souhaitée par l'audit ; la CEO décide |
| Fusion de `main` dans la branche de la PR #65 | ✅ autorisée par la CEO et faite le 07/12/2026 : 15 fichiers en conflit réglés ; permissions comptables ajoutées aux candidates 007, 008 et 010 (`outils/migrations-candidates/README.md`) |
| **Validation de la Phase 1.3.1** | ✅ **décision de la CEO du 14/12/2026**, avec deux réserves (pas de revue humaine indépendante, pas d'avis de juriste) ; Phase 2 autorisée dans un périmètre limité (`COMMUNICATION_CENTER_DECISION_CEO_2026-12-14.md`) |
| Validations juridiques (D2, STOP, conservation) | 🔒 juriste pour D2 ; **conservation et règles de consentement : décision de la CEO du 09/12/2026**, pas l'avis d'un juriste (`COMMUNICATION_CENTER_DECISION_CONSERVATION.md` : durées chiffrées, consentements = vie du compte + 4 ans, campagnes à fixer avec le comptable ; rien n'est appliqué) |

## Phase 2 — Database & backend (local)

| Étape | État |
|---|---|
| C8 — Arrêt d'urgence côté Admin, avec levée (candidate 010) | ✅ banc |
| C8 — Permissions `communications.*` alignées entre la chaîne officielle et `api.js` | ✅ `essai-permissions.py` 114/114 |
| C8 — Transmission de code par l'Edge soumise à l'arrêt d'urgence (009) | ✅ correction et essai ajoutés |
| C9 — Réglages N-02 et D2 décidés, installés comme réglages par défaut (candidate 011) | ✅ banc |
| C9 — Alertes D dans `communication_c5_sante` (arrêt non confirmé > 2 min, retour en attente > 10 min, en plus des transmissions incertaines et des échecs prioritaires) ; libellés traduits en 4 langues | ✅ banc |
| C9 — Supervision corrigée : lecture de l'outbox unique avec ses statuts réels et de la tâche `goship-notifications` (002) | ✅ banc |
| C10 — Non-régression transactionnelle avec les candidates appliquées : harnais `essai-communication-non-regression.py` (rejoue `essai-notifications.py`) ; 5 régressions corrigées | ✅ 87/87 après la décision K ; le nom `LIMITE_DEBIT` (au lieu de `HTTP_429`) y est reconnu comme écart volontaire, nommé et limité à sa valeur exacte |
| C10 — Étendre le harnais à `essai-accuses.py`, `essai-suivi-courriels.py` et `essai-programmes.py` (candidates appliquées après le fichier dont chaque essai éprouve la mise à niveau, puis après chaque fichier rejoué) | ✅ 36/36, 49/49 et 374/374 : aucune régression |
| C10 — Plan d'essais adapté aux candidates, remplaçant les 78 essais | ✅ `COMMUNICATION_CENTER_PLAN_ESSAIS_CANDIDATES.md` : 18 couverts, 11 partiels, 4 à écrire, 2 hors local, 3 sans objet avant la Phase 3 ; 9 essais à écrire (E-01 à E-09) |
| C11 — Intégration des candidates dans `outils/migrations.txt`, puis rejeu complet de la chaîne sur base jetable (autorisée par la CEO le 23/11/2026) | ✅ en local : chaîne de 50 fichiers ; garde-fou dans `appliquer-chaine.sh` (arrêt avant les candidates, refus en production), sonde et contrôle de sécurité (« réservées aux essais »), critère C14 de `go-no-go.md` ; 3 défauts corrigés ; banc 528/528, production 153/153, non-régression 36/36, 49/49 et 374/374, parcours WhatsApp 74/74, Node 9/9, 7/7 et 23/23, 30 bancs officiels sur 32 verts (analytics et mobile échouent de la même façon sans C11 sur ce Mac : temps et fuseau) |
| Essais complémentaires (E-02, E-05, E-06, E-08, T09, T16), pannes du serveur (T08, T14) et retour arrière par la sauvegarde (E-04), autorisés par la CEO le 09/12/2026 sur base jetable | ✅ pgserver 55/55, image Supabase réelle sans réseau 31/31, avec les vrais `sauvegarder.sh` et `restaurer.sh` ; aucun fichier figé modifié (`COMMUNICATION_CENTER_ESSAIS_COMPLEMENTAIRES.md`). Constat C-1 : `restaurer.sh` s'arrêterait sur trois privilèges par défaut de `supabase_admin` dans un projet neuf (risque m2, sans lien avec le centre) — **corrigé le 09/12/2026** sur autorisation, éprouvé sur base jetable ; éprouvé le 09/12/2026 dans le projet Supabase hébergé d'essai (A3b, autorisé par la CEO, jamais la production) : 11/11 ; C-2 : garder le poivre hors de la base |
| Répétition générale (#40) dans le projet Supabase hébergé d'essai, autorisée par la CEO (07/12 et 10/12/2026), jamais la production | ✅ 10/12/2026, workflow « Répétition générale » (PR #90) : chaîne complète, candidates comprises, 61/61 puis rejeu 61/61, `verifier.py` 47/47 ; poivre synthétique du 24/11 retiré du Vault avant la relance, sur autorisation (`COMMUNICATION_CENTER_ESSAIS_COMPLEMENTAIRES.md`, section 4 ter) |

## Phase 3 — Email + WhatsApp

| Étape | État |
|---|---|
| Premier canal en service | **E-mail seul** (décision de la CEO du 14/12/2026) ; WhatsApp plus tard, sur décision séparée. ✅ 26/12/2026 : accord WhatsApp masqué dans « Mon compte » (`offres.js`, rien d'effacé, un accord actif garde son retrait) ; l'application mobile n'a aucun écran d'accord WhatsApp ; sans clé Meta, une campagne WhatsApp ne transmet rien (`COMMUNICATION-CENTER-PHASE-2-STATUS-2026-12-26.md`) |
| Envoi marketing par l'outbox unique `notification_envois`, sous la porte P-07, avec consentement, fréquence N-01, quotas et budgets | ✅ candidate 012 (24/11/2026), banc 646/646, image Supabase réelle 33/33 ; fréquence N-01 à régler par l'Admin (aucune valeur par défaut) |
| Consentement marketing e-mail et lien de désinscription | ✅ candidate 012 ; `desabonnement.html` (4 langues), en-tête `List-Unsubscribe` |
| Refus des offres reçu par l'équipe (téléphone, comptoir) | ✅ candidate 012 (25/11/2026, avis juridique) : fiche client, journal immuable, banc 670/670 |
| Politique de confidentialité : section « Offres et nouvelles » | ✅ `confidentialite.html` (25/11/2026, 4 langues) |
| Purge et conservation (F-11 de l'audit) | ⏳ durées décidées par la CEO le 09/12/2026 ; la purge s'écrira dans une nouvelle candidate **après** la revue indépendante, puis s'éprouvera et s'appliquera chacune avec sa propre autorisation |
| Offres côté client : accord e-mail et WhatsApp depuis « Mon compte » | ✅ `offres.js`, panneau « Offres et nouvelles » (4 langues) |
| Compte WhatsApp Business, modèles Meta, domaine d'envoi e-mail | 🔒 la CEO, auprès des fournisseurs ; pour le départ, seulement l'e-mail : décision C4 (même compte Brevo ou compte commercial séparé) et domaine d'envoi |

## Phase 4 — Dashboard UI

| Étape | État |
|---|---|
| Boutons Admin d'arrêt d'urgence et de levée, relance automatique de la confirmation, affichage de `STOP_PENDING` | ✅ `communications-arret.js` (24/11/2026) |
| Alertes D visibles | ✅ vue générale du Centre de communication |
| Suivi des campagnes envoyées | ✅ `communications-envoi.js` : mis en file, exclus par motif, transmissions, annulations |

## Phase 5 — Automation

| Étape | État |
|---|---|
| Campagnes planifiées → envoi par le travailleur existant | ✅ `communication_campagnes_lancer` (pg_cron chaque minute) puis `traiter_notifications` |

## Phase 6 — QA & deployment

| Étape | État |
|---|---|
| QA locale complète | ⏳ 26/12/2026 : banc 772/772, concurrence 27/27, complémentaires 55/55, non-régression 36/36, 49/49 et 374/374, permissions 114/114, node 49/49 (`COMMUNICATION-CENTER-PHASE-2-STATUS-2026-12-26.md`) ; décision F-02 (`lock_timeout`) encore ouverte |
| Pile locale relancée sur `127.0.0.1`, procédure versionnée pour les vérifications sur Supabase local | ⏳ |
| Commit et pull request | 🔒 autorisation nommée |
| Staging, puis production : migration, Edge, secrets, `pg_cron` | 🔒 autorisation nommée, après la revue humaine et les validations juridiques |
