# GoShip AI — registre des risques (Phase 0)

> Établi le 15/12/2026. Probabilité (P) et impact (I) : faible, moyen, élevé. À revoir à la fin de
> chaque phase. « Preuve » renvoie à ce qui a été réellement observé dans l'audit
> (`GOSHIP-AI-PHASE-0-AUDIT.md`).

## 1. Risques ouverts dès aujourd'hui

| # | Risque | P | I | Preuve | Mesure |
|---|---|---|---|---|---|
| R01 | **Mise en ligne du site bloquée** par `GOSHIP-AI-MASTER-PROJECT.md` à la racine de `main` | certain | élevé | run `49479987248` en échec à « Contrôler ce qui part en ligne » | fichier déplacé dans `docs/goship-ai/` sur la branche de travail ; **à fusionner** |
| R02 | Copie externe des sauvegardes en échec depuis le 10/12 : ajouter des conversations ou dossiers augmente les données exposées à une perte | élevé | élevé | `docs/audit-2026-12-14.md` §2.1 | préalable A2 de la feuille de route |
| R03 | Pas de préproduction : une migration de l'assistant irait de la base jetable à la production | certain | élevé | `go-no-go.md` C7, profil `preview` du mobile sur la production | essais sur J/E ; créer `goship-staging` avant la Phase 8 |
| R04 | `config.js` contient les clés de production : un essai local mal préparé parle à la production | moyen | élevé | `CLAUDE.md`, `environment.md` | bancs avec configuration vide et coupure de `*.supabase.co`, comme les bancs existants |

## 2. Sécurité et données

| # | Risque | P | I | Mesure |
|---|---|---|---|---|
| R10 | L'assistant écrit dans les données opérationnelles (erreur du modèle, injection) | moyen | élevé | trois couches indépendantes : catalogue fermé, rôle `goship_assistant` sans droit d'écriture, transaction forcée en lecture seule ; essais d'écriture sur chaque outil |
| R11 | La couche 2 (jeton signé pour un rôle dédié) n'est pas réalisable sur l'offre actuelle | moyen | moyen | à prouver en Phase 1 ; repli documenté comme réserve (jeton de l'utilisateur + couches 1 et 3) |
| R12 | Contournement des permissions : un employé obtient par l'assistant un chiffre qu'il ne peut pas voir | faible | élevé | toutes les lectures passent par les fonctions qui appellent `peut()` avec l'identité réelle ; essais rôle par rôle |
| R13 | Contournement de la double authentification (jeton court émis avec un `aal` non vérifié) | faible | élevé | le niveau `aal` n'est recopié que depuis un jeton vérifié ; essai dédié |
| R14 | Fuite entre clients (outil client qui accepte un identifiant) | faible | élevé | aucun outil client ne prend d'identifiant de client : lié à `auth.uid()` ; essai « client A / client B » |
| R15 | Injection d'instructions par une donnée (nom de client, note de colis, fiche) | élevé | moyen | données présentées comme données ; aucun texte ne change les droits ; essais d'injection |
| R16 | Clé du fournisseur d'IA exposée | faible | élevé | secret de fonction Edge seulement ; garde de `deploy.yml` ; jamais dans le dépôt ni le chat |
| R17 | Données personnelles envoyées au fournisseur d'IA sans base ni mention | moyen | élevé | minimisation (pas de documents d'identité, pas de numéros complets inutiles) ; politique de confidentialité ; accord de conservation (préalable A6) |
| R18 | Abus de l'assistant public (coût, déni de service) | élevé | moyen | quotas, plafond de dépense, anti-robot à décider |
| R19 | Conversations conservées trop longtemps ou lisibles par trop de monde | moyen | moyen | durée décidée (A6), RLS, permission `assistant.conversations.view` |

## 3. Exactitude

| # | Risque | P | I | Mesure |
|---|---|---|---|---|
| R20 | Prix ou règle inventés ou périmés (ex. 5 $/lb fixe contre promotion) | élevé | élevé | faits vivants lus dans `tarifs()` ; « je ne sais pas » + escalade sans fiche VÉRIFIÉE |
| R21 | Fiches internes contradictoires ou datées (`IMPLEMENTATION_STATUS.md` de la comptabilité dit « rien en production » alors que les migrations y sont) | certain | moyen | aucun document de statut n'est une fiche ; les conflits vont à un humain |
| R22 | L'assistant enseigne une fonction non publiée (ex. Centre de communication, encore hors production) | moyen | moyen | fiche activée seulement si la migration correspondante est installée dans l'environnement |
| R23 | Chiffre mal interprété (marge brute présentée comme bénéfice, DOP contre USD) | moyen | moyen | libellés imposés par la fonction source ; essais d'exactitude |
| R24 | Mauvaise traduction d'un terme financier ou juridique | moyen | moyen | glossaire des traductions approuvées ; essais dans les 4 langues |

## 4. Projet et exploitation

| # | Risque | P | I | Mesure |
|---|---|---|---|---|
| R30 | Complexité ajoutée à une base déjà chargée (52 migrations, redéfinitions croisées) | élevé | moyen | migrations de l'assistant indépendantes, ne redéfinissant aucune fonction existante ; recopies de `permissions_du_role` documentées |
| R31 | Quotas de l'offre gratuite (fonctions Edge, base) dépassés | moyen | moyen | relevé A4 ; mesure en Phase 1 ; décision Supabase Pro |
| R32 | Coût du modèle supérieur à l'estimation | moyen | moyen | mise en cache, mesure par message, plafond ; choix du modèle sur jeu d'essais |
| R33 | Dépendance au fournisseur d'IA (panne) | moyen | moyen | message d'indisponibilité clair et contact humain ; aucune fonction métier n'en dépend |
| R34 | Une fonction lue par l'assistant change de forme après une migration | moyen | moyen | bancs du catalogue dans `essais.yml` ; Phase 6 |
| R35 | Deux agents (Codex / Claude Code) écrivent dans le même checkout | faible | moyen | protocole de relais de `AGENTS.md` |
| R36 | Le Centre de communication n'est pas autorisé en production quand l'escalade en aura besoin | élevé | faible | notification dans le tableau de bord d'abord ; e-mail ensuite |

## 5. Frontières de production (rappel)

Aucune des actions suivantes n'est couverte par la Phase 0 ni par une autorisation de phase de
développement : migration, réglage, clé, fonction Edge ou donnée en **préproduction ou production** ;
action auprès d'un fournisseur (Anthropic, Brevo, Meta, Expo, Google, Apple) ; fusion sur `main` ;
publication de l'application mobile. Chacune exige une autorisation écrite de la CEO qui nomme
l'action, la cible, la fenêtre et le retour arrière (`AGENTS.md`, `docs/production/`).
