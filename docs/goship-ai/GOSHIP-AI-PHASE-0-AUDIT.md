# GoShip AI — Phase 0 : audit de l'existant

> **Statut : livrable de Phase 0, à revoir par le propriétaire.** Audit en **lecture seule**, réalisé le
> 15/12/2026 par Claude Code d'après `GOSHIP-AI-MASTER-PROJECT.md` (même dossier).
> Rien n'a été implémenté ; aucune base, aucun fournisseur, aucune production n'a été touché ; aucun
> SQL ni banc d'essai n'a été lancé. Les états changeants portent leur date et leur source : ils
> doivent être revérifiés avant d'être réutilisés.

Documents liés : `GOSHIP-AI-ARCHITECTURE-ASSESSMENT.md`, `GOSHIP-AI-IMPLEMENTATION-ROADMAP.md`,
`GOSHIP-AI-RISK-REGISTER.md`.

---

## 0. Ce qui a été vérifié, et comment

| Vérification | Moyen | Portée |
|---|---|---|
| Dépôt, branche, commit, arbre de travail | `git status`, `git rev-parse`, `git fetch origin main` | `Goship-express-site`, branche `claude/focused-turing-e70980` au commit `a83fb70` (= `origin/main`), arbre propre au départ |
| Dépôt de l'application mobile | clone en lecture seule, `--depth 1`, commit `6c33bd1` | `wilnergraph92/goship-express-app` (public) |
| Code du site, du tableau de bord, du bureau, des migrations | lecture statique des fichiers | inspection statique seulement |
| État des migrations en production | **journal** du workflow « Contrôles de la base de production » du 15/12/2026 02:51 UTC (run `49450222264`), lu par l'API GitHub | ce que ce contrôle en lecture seule a rapporté ; **aucune connexion à la base** par cet audit |
| Mise en ligne du site | API GitHub, runs du 15/12/2026 | statut des workflows, pas de relance |
| Documents de gouvernance | `AGENTS.md`, `CLAUDE.md`, `docs/production/*`, `docs/communication-center/*`, `docs/accounting-center/*`, `docs/audit-2026-12-14.md` | lecture |

**Non vérifié (aucune autorisation de connexion à Supabase pour cette phase, `AGENTS.md`)** : contenu
réel des tables, offre Supabase et quotas exacts, fonctions Edge déployées en production, extensions
installées (`pgvector`), réglages Auth, contenu du coffre Vault, état « démarré » de la comptabilité
(`compta_demarrer`), configuration réelle des fournisseurs (Brevo, Meta, Expo).

---

## 1. Constat bloquant découvert pendant l'audit (à traiter avant tout)

**La mise en ligne du site est en échec depuis le dépôt du cahier GoShip AI.**

- Le commit `a83fb70` (« Add files via upload », 15/12/2026 06:31 UTC) a placé
  `GOSHIP-AI-MASTER-PROJECT.md` **à la racine** de `main`.
- `deploy.yml` copie la racine dans `_site` et **refuse** tout `.md` publié (garde « Contrôler ce qui
  part en ligne », lignes 96–102). Run `49479987248` : job `construire` en **échec** à cette étape ;
  `publier`, `envoyer-hostinger` et `verifier` **sautés**.
- Conséquence : le site en ligne reste celui de `dfb7ee9` (aucun dommage, la garde a joué son rôle),
  mais **toute fusion suivante sur `main` échouera** tant que le fichier reste à la racine.
- Correction proposée dans cette branche : le cahier est **déplacé** dans `docs/goship-ai/` (exclu par
  `--exclude 'docs'`). Elle ne prend effet qu'à la fusion, qui reste votre décision.

---

## 2. Cartographie de l'écosystème (vérifiée dans le code)

```text
Visiteurs / clients (web)      Équipe (web ou bureau)            Clients (téléphone)
goshipexpress.net (Hostinger)  admin.html du site                 goship-express-app (Expo 57,
+ GitHub Pages (secours)       + coquille Electron (bureau/)      React Native 0.86, 19 écrans)
HTML/CSS/JS ES5, sans build    qui charge admin.html en ligne     Android sur Google Play (1.0.2)
        │                               │                                  │
        └──────────── HTTPS : clé publishable + jeton de session ──────────┘
                                        ▼
             Supabase, projet de production gpfdyslysqjmojgzggib (offre gratuite*)
             Auth · PostgREST (RLS + fonctions SQL) · Realtime · Storage
             PostgreSQL : TOUTES les règles métier · pg_cron + pg_net · Vault
                                        ▼
             Brevo (e-mail) · Meta (WhatsApp) · Expo (push) · 17TRACK (suivi)
```
\* d'après `docs/audit-2026-12-14.md` §4.4 ; non vérifié directement.

| Composant | Dépôt / chemin | Constat |
|---|---|---|
| Site public | racine, 27 pages FR + copies `en/`, `es/`, `ht/` | statique, sans build ; pages générées depuis `outils/generateur/pages/` |
| Espace client web | `mon-compte.html`, `assets/js/compte.js` | lit `mon_resume`, `mes_factures`, `mes_suivis_externes`… |
| Tableau de bord | `admin.html` (**généré** depuis `outils/generateur/pages/admin.html`), `assets/js/admin.js` (8 799 lignes) | 14 onglets (`data-onglet-vue`) : apercu, colis, scanner, prealertes, suivi, clients, factures, comptabilite, analytics, rapports, programmes, communications, app-intelligence, equipe |
| Couche de données web | `assets/js/api.js` (8 603 lignes), `window.GoshipAPI` | **double implémentation** Supabase / démo (`localStorage`) |
| Application de bureau | `bureau/` (Electron) | fenêtre sur `admin.html` en ligne ; pont `window.GoshipBureau` versionné par `contrat` |
| Application mobile | `goship-express-app` (dépôt séparé) | cliente de la même base, aucune règle métier ; `lib/supabase.js` garde la session (`persistSession`, `autoRefreshToken`) ; 4 langues (`lib/i18n.js` : fr, en, es, ht) |
| Base | `outils/*.sql`, ordre dans `outils/migrations.txt` | 52 migrations officielles + 12 candidates du Communication Center |
| Fonctions Edge | `outils/communication-center-edge/` | **projet local uniquement** (webhooks, worker) ; aucune fonction Edge n'est déployée par ce dépôt |
| Exploitation | `.github/workflows/` (13 workflows), `outils/production/`, `docs/production/` | sauvegarde chiffrée, restauration d'épreuve, contrôles et audit de production en lecture seule |

**Il n'existe pas de serveur d'application.** Le « backend » est Supabase ; aucun code serveur ne
tourne en dehors de PostgreSQL (`docs/production/architecture.md`).

---

## 3. Inventaire des modules (correspondance avec la liste du cahier §2.2)

| Module attendu par le cahier | Réalité dans le code | Source |
|---|---|---|
| Tableau de bord principal | onglet `apercu`, `vue_generale`, `vue_generale_filtree` | `supabase-tableau-de-bord.sql`, `supabase-analytics.sql` §11 |
| Clients | onglet `clients`, `clients_soldes`, fiche client | `admin.js`, `supabase-tableau-de-bord.sql` |
| Colis | onglet `colis`, `creer_colis`, `executer_operation` (seule porte des statuts), 8 statuts | `supabase-services.sql`, `supabase-evenements.sql` |
| Suivi | `suivre_colis` (public), suivi externe 17TRACK (Phases 1–6), onglet `suivi` | `supabase.sql`, `supabase-suivi-externe.sql` → `supabase-supervision-suivi.sql` |
| Pré-alertes | onglet `prealertes`, `creer_prealerte`, `annoncer_achat` | `supabase-mobile.sql`, `supabase-prealertes-equipe.sql` |
| Expédition / livraison | événements de colis, scanner (`scanner_colis`, `scanner_operation`) | `supabase-scanner.sql` |
| Facturation | factures, paiements, regroupement, frais de service, balance et devise | `supabase-facturation.sql`, `-finances.sql`, `-frais-service.sql`, `-balance-devise.sql` |
| Comptabilité | onglet `comptabilite`, fonctions `compta_*` | `supabase-compta*.sql` (8 fichiers), `assets/js/compta.js` |
| Communication Center | onglet `communications` ; moteur de notifications **en production** ; Centre de communication **candidat** (hors production) | `supabase-notifications.sql` ; `outils/migrations-candidates/001–012` |
| Analytics et rapports | onglets `analytics`, `rapports` | `supabase-analytics.sql`, `supabase-rapports.sql` |
| Utilisateurs, rôles, permissions | onglet `equipe`, `permissions_du_role`, `peut`, `exiger_permission`, `changer_role`, double authentification | `supabase.sql` partie 4, `supabase-double-auth.sql` |
| Configuration | réglages Vault (`definir_reglage`), promotion (`regler_promotion`), règles de notification | `supabase-compta-tarifs.sql`, `supabase-notifications.sql` |
| Légal, fiscal, conformité | page `legal-information`, centre fiscal DGII (brouillon pour le comptable) | `supabase-compta-fiscal.sql` |
| *(non listés par le cahier)* | programmes (anniversaires, Welcome, Refer, GOPOINTS), App Intelligence (propriétaire seulement) | `docs/programmes.md`, `docs/app-intelligence/` |

**Module absent qui concerne directement GoShip AI : aucun système de dossiers de support / tickets
n'existe**, ni en production ni dans les candidates. Aujourd'hui, le contact humain passe par un
message WhatsApp préparé (`wa.me`) depuis `contacts.html` et `site.js`, et par l'e-mail.

---

## 4. Rôles, permissions et RLS

- Quatre rôles (`clients.role`) : `client`, `employe`, `gerant`, `admin`. Un rôle ne sert qu'à lire
  sa liste de permissions (`permissions_du_role`, `supabase.sql` l. 341) ; **aucune règle ne teste un
  nom de rôle**. Le client n'a que des permissions `:own`.
- `peut(action, proprietaire)` et `exiger_permission` lisent le rôle **dans la base**, d'après
  `auth.uid()` : la page ne dit jamais qui elle est. Les permissions d'équipe exigent en plus
  `session_double_auth_ok()` (`supabase-double-auth.sql`).
- `permissions_du_role` est recopiée dans `supabase-naissance.sql`, `supabase-suivi-externe.sql` et
  `supabase-compta.sql` (« `supabase.sql` fait foi ») : toute permission nouvelle (par exemple
  `assistant.*`) devra suivre cette règle de recopie.
- Contrôle de production du 15/12/2026 : **RLS activée sur les 82 tables** du schéma `public`,
  **0 alerte** ; tables comptables et App Intelligence **sans politique** (accès par fonctions
  seulement) ; 9 fonctions ordinaires appelables sans compte.
- Liste blanche automatique (`outils/production/controle-securite.sql`, `ouvertes_attendues`,
  `connectes_attendues`) : toute fonction ajoutée pour l'assistant et ouverte à `anon` ou sans
  contrôle d'identité devra y être inscrite, sinon le contrôle lève une alerte.
- `tarifs()` n'est exécutable que par `authenticated` (pas par `anon`) : un visiteur non connecté ne
  peut pas lire le tarif en vigueur par l'API.

**Conséquence pour GoShip AI** : la base sait déjà refuser d'elle-même ce qu'un utilisateur n'a pas
le droit de voir. L'assistant doit interroger la base **avec l'identité de l'utilisateur**, jamais
avec une clé de service, pour hériter de ces contrôles (détail dans l'évaluation d'architecture).

---

## 5. Lectures existantes réutilisables (base du futur catalogue de requêtes)

Fonctions repérées comme lectures, toutes déclarées `stable` sauf mention (PostgreSQL refuse
`INSERT/UPDATE/DELETE` dans le corps d'une fonction non volatile ; cela ne couvre **pas** une
fonction volatile appelée depuis elle : chaque fonction devra être vérifiée une à une en Phase 3).

| Domaine | Fonctions | Permission vérifiée par la base |
|---|---|---|
| Vue générale | `vue_generale`, `vue_generale_filtree`, `colis_a_traiter`, `recherche_rapide`, `clients_soldes` | `shipments.view`, `reports.view`… selon la partie |
| Analytics | `analytics_synthese`, `_serie`, `_operations`, `_clients`, `_finances`, `_routes` | `reports.view` |
| Rapports | `rapport_donnees` | `reports.view` |
| Comptabilité | `compta_tableau`, `compta_resultat`, `compta_bilan`, `compta_tresorerie`, `compta_marge_brute` | `accounting.view` |
| Suivi externe | `supervision_suivi`, `fiche_suivi_externe` | `tracking.view` |
| Journal | `historique_modifications` (**volatile** : à vérifier) | `audit_logs.view` |
| Client connecté | `mon_resume`, `mes_factures`, `mes_suivis_externes`, `suivre_colis` | identité (`auth.uid()`) |
| Tarif | `tarifs()` (rend la promotion si elle est allumée) | `authenticated` |
| Santé | `sante()` | public |

Ces fonctions appliquent déjà les définitions métier (mêmes définitions entre vue générale,
analytics et comptabilité, vérifiées par les bancs `essai-analytics.py`, `essai-compta-tableau.py`)
et rendent `suivi: false` plutôt qu'un faux zéro : exactement ce que demande l'objectif D du cahier.

---

## 6. Sources de connaissance existantes

| Source | Nature | Fiabilité pour l'assistant |
|---|---|---|
| Pages publiques (`index`, `nos-services`, `tarifs`, `faq`, guides, `marchandises-dangereuses`, `termes-et-conditions`, `legal-information`) en 4 langues | contenu client publié | **vérifié par publication**, mais statique |
| `llms.txt` | résumé public pour les IA | vérifié par publication ; donne 5 $/lb fixe |
| `docs/whatsapp/base-connaissances-assistant-whatsapp.md` (15/12/2026) | base de connaissances d'un assistant WhatsApp, avec règles d'escalade | **utile** ; sa §5 liste des points **non validés** (moyens de paiement, agences, promotion, iPhone) |
| `CLAUDE.md`, `docs/architecture/reference-technique-historique.md` | référence technique du code | référence interne, non normative pour l'historique ; **contient des détails internes** à ne jamais exposer aux clients |
| `docs/notifications.md`, `docs/programmes.md`, `docs/suivis-associes.md`, `docs/production/*`, `docs/accounting-center/OPERATIONS_GUIDE.md` | procédures et conception | bonnes bases pour l'assistant interne, à transformer en fiches par module |
| `outils/traductions/{en,es,ht}.json`, `outils/traductions/tableau.txt`, `assets/js/tableau-textes.js` | traductions approuvées du site et du tableau de bord | **glossaire de terminologie** dans les 4 langues |
| Base (`tarifs()`, `notification_textes()`, règles) | règles vivantes | **source faisant foi** pour les prix et règles |

**Constat** : il n'existe **aucun guide utilisateur des écrans du tableau de bord** (boutons, champs,
parcours employé). Les connaissances d'interface sont dans le code et les commentaires, pas dans un
document approuvé : c'est le principal trou à combler en Phase 2.

**Conflit déjà visible** : le tarif est présenté comme fixe (5 $/lb) dans `llms.txt`, les pages et la
base WhatsApp, alors que la base peut appliquer une promotion (`regler_promotion` ; le cahier comptable
cite 4,90 $/lb jusqu'au 31/12/2026). Que la promotion soit allumée en production **n'a pas été
vérifié**. Règle à retenir : un prix se lit dans `tarifs()`, jamais dans un document.

---

## 7. Communication Center et notifications (pour l'escalade humaine)

| Élément | État vérifié | Source |
|---|---|---|
| Moteur de notifications (événement → règle → envoi, pg_cron + pg_net, 3 essais) | **en production** (migration 10 installée) | `supabase-notifications.sql`, contrôle du 15/12 |
| Destinataires | **les clients seulement** : les 13 règles (`shipment_*`, `invoice_*`, `payment_received`, `action_*`) visent le client du colis ou de la facture. **Aucune notification vers l'équipe n'existe.** | `supabase-notifications.sql` l. 140–152 |
| Centre de communication (candidates 001–012 : consentements, transactionnel, campagnes, arrêt d'urgence, worker Edge) | **absent de la production** (contrôle du 15/12 : « réservé aux essais ») ; Phase 1.3.1 validée par la CEO le 14/12 avec réserves ; Phase 2 autorisée **en base jetable et projet d'essai seulement** ; premier canal : **e-mail seul** ; WhatsApp éteint | `COMMUNICATION_CENTER_DECISION_CEO_2026-12-14.md` |
| Brouillons SQL 40–43 | **interdits d'exécution partout** | `AGENTS.md` |
| Fonctions Edge du Centre (webhooks, worker, JWT ES256 sans `service_role`) | locales, non déployées | `outils/communication-center-edge/README.md` |

**Conséquence** : l'escalade de GoShip AI ne peut pas s'appuyer aujourd'hui sur un canal vers
l'équipe. La création d'un dossier de support **n'est pas une duplication** (rien n'existe) ; la
notification de l'équipe devra réutiliser le moteur existant ou le Centre de communication **une fois
autorisé**, sans créer une seconde file d'envoi. Le schéma d'identité Edge du Centre (rôle Postgres
dédié, JWT ES256 à courte durée, jamais `service_role`) est le **modèle à réutiliser** pour
l'identité en lecture seule de l'assistant.

---

## 8. Comptabilité

- **Installée en production** : migrations 40 à 46 (`supabase-compta*.sql`) et 51
  (`supabase-compta-tableau.sql`) « installée » au contrôle du 15/12/2026 ; tables `compta_*` sous RLS,
  sans politique (fonctions seulement).
- **Écart documentaire** : `docs/accounting-center/IMPLEMENTATION_STATUS.md` (01/12/2026) dit encore
  « rien n'a été exécuté sur la base de production ». Le cahier GoShip AI la dit « terminée et
  opérationnelle ». **Que la comptabilité ait été démarrée (`compta_demarrer`) et alimentée n'a pas été
  vérifié.**
- Pour GoShip AI : **ne rien reconstruire** ; lire seulement par `compta_tableau`, `compta_resultat`,
  `compta_bilan`, `compta_tresorerie`, `compta_marge_brute` sous `accounting.view`. Toujours rappeler
  « Marge brute (pas le bénéfice net) » et la devise de la comptabilité (DOP).

---

## 9. Environnements et déploiement

| Environnement | État | Source |
|---|---|---|
| Développement | mode démo `localStorage` en local ; **`config.js` contient les vraies clés** : servi tel quel, même en local, le site parle à la production | `CLAUDE.md`, `environment.md` |
| Essai automatique | PostgreSQL jetable (pgserver), CI `essais.yml` (82 bancs dans `outils/essais-services/`) | `essais.yml` |
| Projet Supabase d'essai | `goship-repetition-essai` (`omrtsyfmnswdpvlmvkmr`), autorisé pour le Centre de communication seulement | décision CEO du 14/12 |
| Préproduction | **n'existe pas** (`goship-staging`, critère C7) | `go-no-go.md`, `audit-2026-12-14.md` |
| Production | Supabase `gpfdyslysqjmojgzggib` ; site sur Hostinger (`goshipexpress.net`) et GitHub Pages | `environment.md` |
| Mobile | profil `preview` d'`eas.json` **pointe sur la production** (pas de préproduction) | `goship-express-app/config.js` |

Publication : toute fusion sur `main` publie (GitHub Pages + branche `hostinger`). CSP du tableau de
bord : `connect-src 'self'` + le seul domaine Supabase de production (`admin.html`, `build.py`).

---

## 10. Contraintes d'infrastructure, coûts et dépendances

- **Offre gratuite de Supabase** (d'après le diagnostic du 14/12) : pas de PITR, mise en pause si
  inactif, quotas de fonctions Edge et de base. **À vérifier** dans Project Settings avant la Phase 1.
- **Aucun fournisseur d'IA** n'est intégré (recherche dans les deux dépôts : aucun SDK ni appel
  Anthropic, OpenAI ou autre). Une clé d'API, un budget mensuel et un accord sur le traitement des
  données seront nécessaires (décision du propriétaire).
- **Sauvegardes** : copie externe en échec depuis le 10/12 (`docs/audit-2026-12-14.md` §2.1) — à
  régler avant d'ajouter des données (conversations, dossiers) à la base.
- Politique de confidentialité (`confidentialite.html`) : liste les prestataires (Brevo, WhatsApp,
  Google Analytics). **Un fournisseur d'IA devra y être ajouté** avant tout usage avec des données de
  clients.
- Le site est sans build et en ES5 : un widget de discussion doit respecter ce style (pas de framework).

---

## 11. Réponses aux six points demandés par le cahier (§16)

1. **Constats** : sections 1 à 10 ci-dessus. Le plus urgent est hors GoShip AI : la mise en ligne
   bloquée par le `.md` à la racine (§1) et la copie externe des sauvegardes.
2. **À réutiliser** : authentification Supabase et sessions (web, bureau, mobile) ; `peut()` et la RLS ;
   les fonctions de lecture du §5 ; `tarifs()` ; le moteur de notifications ; le modèle d'identité Edge
   du Centre de communication ; les traductions approuvées ; la base WhatsApp et les pages publiques
   comme matière de la base de connaissances ; le journal d'audit (`journal_audit`) ; l'outillage de
   contrôle (`controle-securite.sql`, `essais.yml`).
3. **Manquants** : serveur d'orchestration (aucun), fournisseur d'IA et sa clé, base de connaissances
   gouvernée, dossiers de support, notification de l'équipe, stockage des conversations et de la
   formation, guide des écrans du tableau de bord, préproduction, permissions `assistant.*`.
4. **Architecture proposée** : `GOSHIP-AI-ARCHITECTURE-ASSESSMENT.md`.
5. **Risques et frontières de production** : `GOSHIP-AI-RISK-REGISTER.md`.
6. **La Phase 1 peut-elle commencer ?** Voir §12.

---

## 12. Verdict de Phase 0

**Phase 0 : terminée côté documentation, en attente de votre revue.** Statut : *Ready for review*.

**La Phase 1 peut commencer sans risque pour la production, dans un périmètre limité**, à condition
que vous décidiez au préalable :

| # | Décision attendue | Pourquoi |
|---|---|---|
| D1 | Autoriser la Phase 1 par écrit, avec son périmètre (code et essais sur base jetable, CI, éventuellement `goship-repetition-essai`) | `AGENTS.md` : chaque étape a sa propre autorisation |
| D2 | Choisir le fournisseur d'IA et ouvrir un compte avec budget plafonné | aucune intégration sans clé ; coût récurrent |
| D3 | Accepter l'emplacement d'orchestration (recommandé : fonctions Edge Supabase) | nouvelle infrastructure |
| D4 | Fixer la conservation des conversations (durée, contenu) | données personnelles, politique de confidentialité |
| D5 | Fusionner le déplacement du cahier hors de la racine | débloque la mise en ligne |

Sans D2, la Phase 1 peut quand même avancer sur ce qui ne dépend pas d'un modèle (schéma, identité
en lecture seule, catalogue, essais de refus) avec un modèle simulé dans les bancs : rien ne sera
présenté comme fonctionnel avant un essai réel.
