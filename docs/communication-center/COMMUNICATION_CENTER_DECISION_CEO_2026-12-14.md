# Communication Center — décision de la CEO du 14/12/2026

> Ce document consigne une décision écrite de la CEO. Il remplace, pour le statut des phases, les
> mentions « Phase 1.3.1 NON VALIDÉE » et « Phase 2 NON AUTORISÉE » des documents antérieurs.
> Ces documents restent des instantanés datés et ne sont pas réécrits.
> Il n'autorise **aucune action en production** ni **aucune action auprès d'un fournisseur**.

## Texte de la décision

Le 14/12/2026, la CEO a écrit à Claude Code :

> « 1. restaurer une fois la vraie sauvegarde de production dans un projet Supabase temporaire
> 2. je veux commencer uniquement avec l'envoi e-mail comme fournisseur
> 3. debloque la phase 1.3.1 puis passer à la phase 2 si tout est ok »

Le point 1 relève de la production (critère A3b de `docs/production/go-no-go.md`). Il est traité à
part et n'est pas couvert par ce document.

## 1. Phase 1.3.1 : VALIDÉE par décision de la CEO

### Les conditions de l'audit final (§11 de `PHASE_1_3_1_FINAL_INDEPENDENT_AUDIT.md`)

| # | Condition posée par l'audit | État au 14/12/2026 |
|---|---|---|
| 1 | Autorisation écrite de corriger P-07 et P-08 (et les corrections recommandées) | ✅ D5 (22/11/2026), puis décision A du 23/11 : les **candidates** remplacent les brouillons ; P-07 et P-08 y sont mis en œuvre (`COMMUNICATION_CENTER_DECISIONS_DELEGUEES.md`) |
| 2a | RF-01 clos : la demande d'arrêt reste écrite quoi qu'il arrive au constat | ✅ candidates 001 et 010 ; panne du serveur pendant un arrêt éprouvée sur l'image Supabase (T08, T14, `COMMUNICATION_CENTER_ESSAIS_COMPLEMENTAIRES.md`) |
| 2b | RF-02 clos : plus aucun verrou caché avant N1 | ✅ hiérarchie des verrous des candidates (`COMMUNICATION_CENTER_VERROUS_CANDIDATES.md`), essais de concurrence et E-02 |
| 2c | Revue indépendante, **idéalement humaine** | ⚠️ **partielle** : audit du 26/11/2026 rédigé par une IA (NO-GO, 4 blocages critiques, tous corrigés le 30/11) ; revue du 07/12 par Claude Code, à la demande de la CEO, **non indépendante** (défaut R-1 trouvé et corrigé). **Aucune revue humaine** |
| 3 | Phase 2 limitée à une base jetable, puis essais bloquants | ✅ fait sous la délégation du 23/11 ; les 78 essais des brouillons sont remplacés par le plan adapté aux candidates (décision E, `COMMUNICATION_CENTER_PLAN_ESSAIS_CANDIDATES.md`) : banc 770/770, image Supabase réelle, pgserver 55/55, image Supabase 31/31, répétition générale hébergée 47/47 (10/12/2026) |
| 4 | Décisions de la CEO encore ouvertes (C4, S-1, D-G, D-H, PR #46 et #48, RF-12) | S-1 : décision B (JWT ES256). **C4 : tranchée en partie ici** (e-mail seul au départ, § 3). Les autres restent ouvertes et ne concernent pas la construction |
| 5 | Avis du juriste (consentement, mots d'arrêt, conservation, motifs, purge) | ⚠️ **conservation et consentement : décision de la CEO du 09/12/2026**, pas l'avis d'un juriste ; D2 et les mots d'arrêt WhatsApp restent à faire valider |

### Le verdict

**Phase 1.3.1 : VALIDÉE par décision de la CEO du 14/12/2026.**

La CEO valide en connaissance des deux réserves marquées ⚠️ : aucune revue humaine indépendante, et
aucun avis de juriste. Conformément aux décisions R et J du 23/11/2026, ces deux contrôles **ne
bloquent pas la construction**. Ils restent des conditions :
- **avant toute production** pour la revue humaine (décision R) ;
- **avant le premier envoi marketing réel** pour l'avis juridique (décision J).

## 2. Phase 2 : AUTORISÉE, avec un périmètre limité

**Périmètre autorisé** (phase « Database & backend » de la feuille de route) :
- le code, la documentation et les candidates sur la branche de travail ;
- les essais sur des bases **locales jetables**, en CI, et dans le **projet Supabase d'essai**
  `goship-repetition-essai` (`omrtsyfmnswdpvlmvkmr`), sans clé de fournisseur et sans donnée réelle.

**Toujours interdit sans une autorisation écrite qui nomme l'action :**
- appliquer une candidate en **préproduction ou en production**. `appliquer-chaine.sh` continue de
  les y refuser, et le critère C14 de `go-no-go.md` reste NO-GO ;
- toute action auprès d'un **fournisseur** (Brevo, Meta, Expo), et tout **envoi réel** ;
- toute fusion ou tout déploiement ;
- l'exécution des **brouillons SQL 40 à 43**, nulle part, jamais. Depuis la décision A, ils ne sont
  plus que des références de conception.

La mise en production reste l'étape « Staging, puis production » de la Phase 6. Elle se fera après
la revue humaine, avec une autorisation qui nomme la cible, la fenêtre et le retour arrière.

## 3. Premier fournisseur : e-mail seulement

**Décision de la CEO :** le Centre de communication démarre avec **le seul canal e-mail**.
WhatsApp viendra plus tard, sur une décision séparée.

**Ce que cela implique, sans rien changer aujourd'hui :**
- **Fournisseur.** Les e-mails transactionnels partent déjà par Brevo en production. Le marketing
  e-mail demande encore la décision C4 (même compte Brevo, ou compte commercial séparé) et le
  domaine d'envoi. Ces démarches appartiennent à la CEO ; aucun agent ne contacte Brevo.
- **WhatsApp reste éteint.** Il n'y a ni compte WhatsApp Business ni modèles Meta, aucune clé Meta
  n'est posée, et le webhook entrant n'est pas branché. Les candidates gardent le code du canal
  WhatsApp : sans clé, il ne peut rien envoyer.
- **Ce qu'il restera à faire avant la mise en service :**
  - masquer l'accord WhatsApp dans « Mon compte » (panneau « Offres et nouvelles », `offres.js`) et
    dans l'application tant que le canal est éteint ;
  - vérifier que le premier envoi ne vise aucun destinataire WhatsApp.
  Chaque point sera fait dans la Phase 2 et éprouvé sur base jetable.
- **Points juridiques qui ne bloquent plus le départ** : D2 (numéro partagé) et les mots d'arrêt
  WhatsApp. Ils redeviendront bloquants le jour où WhatsApp sera ouvert. Pour l'e-mail, il reste le
  lien de désinscription et l'en-tête `List-Unsubscribe` (déjà faits, candidate 012), ainsi que
  l'avis juridique avant le premier envoi marketing (décision J).

## 4. Ce qui n'a pas changé

- La production n'est pas touchée : aucune candidate n'y est appliquée.
- La revue humaine indépendante reste recommandée. La version figée à envoyer est le commit
  `2f23717398caf742d4ca2ac083186a6749a4136a`, étiquette `revue-communication-2026-12-09`.
- La décision F-02 (`lock_timeout` de 3 s de la candidate 012) reste à prendre avec le spécialiste.
