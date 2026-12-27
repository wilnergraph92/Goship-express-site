# Communication Center — dossier de revue indépendante PostgreSQL des candidates (Q1–Q7)

**Rédigé le 23/11/2026 et mis à jour le 09/12/2026 par Claude Code, avec l'autorisation écrite de la
CEO** (« autorisation de mettre à jour le dossier de revue pour le spécialiste », 09/12/2026). Ce
dossier prépare le travail du spécialiste humain PostgreSQL exigé avant toute mise en service.
**Il n'est pas une revue, ne répond à aucune question et ne valide rien.** Son auteur a écrit une
partie du code examiné : il ne peut pas en être le relecteur.

Phase 1.3.1 : **NON VALIDÉE**. Brouillons 40–43 : **NON EXÉCUTABLES**. Candidates : **interdites en
préproduction et en production** (critère C14 de `docs/production/go-no-go.md`).

Il remplace, pour l'objet de la revue, `PHASE_1_3_1_DOSSIER_REVUE_INDEPENDANTE.md`, qui visait les
brouillons 40–43. Depuis la décision A du 23/11/2026, ce sont les **candidates** qui fondent la
Phase 2 ; les brouillons ne sont plus que des références de conception.

### Versions de ce dossier

| Date | Version figée | Ce qui a changé |
|---|---|---|
| 23/11/2026 | commit `c7702cb` | 11 candidates (001 à 011), questions Q1–Q7, points R-1 à R-8. |
| 09/12/2026 | commit **`2f23717`** (étiquette prévue : `revue-communication-2026-12-09`) | Empreintes recalculées. La candidate 012 (envoi des campagnes) est ajoutée, ainsi que les corrections de l'audit du 26/11 et de la revue du 07/12 (§3). Numéros de ligne mis à jour. Garanties d'envoi précisées (§4). Scénarios indépendants T01–T16 (§6) et critères d'acceptation (§7) ajoutés à la suite de l'avis professionnel du 08/12/2026. |

---

## 1. Objet de la revue : version figée

La version examinée est **définie par le commit `2f23717398caf742d4ca2ac083186a6749a4136a`** (branche `ccr-056ddc8c-m7u4p1`, 09/12/2026)
et par les empreintes SHA-256 ci-dessous. Un numéro de commit ne peut pas changer : c'est lui qui fait foi.
L'étiquette Git `revue-communication-2026-12-09` est prévue sur ce même commit ; la session de Claude
Code ne peut pas la publier, la CEO la pose depuis GitHub. Les commits qui suivent ne touchent que des
documents hors du tableau ci-dessous. Les candidates y sont identiques, octet pour octet, à celles de
`main` au commit `446a953` (08/12/2026), celui qui est en ligne. Le relecteur vérifie chaque fichier reçu
avec :

```bash
git checkout 2f23717398caf742d4ca2ac083186a6749a4136a
shasum -a 256 <chemin>          # ou : sha256sum <chemin>
```

**Règle de gel.** Aucun fichier de ce tableau ne change avant la remise du rapport. Toute correction
demandée par le relecteur se fait ensuite sur une nouvelle version, avec de nouvelles empreintes et une
nouveau commit de référence. La mise en service, si elle est autorisée, portera sur **exactement** la version
relue, ou sur une version corrigée qui aura fait l'objet d'une revue ciblée.

### Migrations candidates (objet principal) — 12 fichiers, 8 263 lignes

| Fichier (`outils/migrations-candidates/`) | Lignes | SHA-256 |
|---|---|---|
| `001-communication-foundation.sql` | 399 | `ce0d0c2599160d36bc6d72033f56a7425f35e03a746edc366a6279b2f299514d` |
| `002-communication-supervision.sql` | 112 | `21abd212557fed1ac8ad974a4362292d98fb23f567be382f12ceba61e6f3bc6c` |
| `003-communication-consentements.sql` | 877 | `d89306af25fc407343d0e6ac40160dffcdcc655585fd08aa8669b520ea03a248` |
| `004-communication-transactionnelle.sql` | 839 | `be1d9def31262b6ebe09a8932fb431ad0b4c1b4f9d58a2568997b3cc6f7b5f6f` |
| `005-communication-adaptateurs-canaux.sql` | 482 | `af6b6485d12157809f10209836e2b76fc212c4b0d29a32010058f91ffb2a2d1e` |
| `006-communication-p08-worker.sql` | 689 | `97dda4afc6bea63fc62e34578fe04707702b6723c97a1d415828ebaf096a70dd` |
| `007-communication-interface-operations.sql` | 775 | `620068f482ef523dff27d8c5afb8b1fe3623d2b68a8d85ff1548adef3055ed0c` |
| `008-communication-campagnes-marketing.sql` | 1386 | `4a279f4952e527d21a8088a00d9d075a4ec5039ffde93a049e20248e247a9785` |
| `009-communication-identite-edge.sql` | 1117 | `e29f7d0ff6567a035d2b9bddc084cae2e23067793b4b81a82686fe413e67b120` |
| `010-communication-arret-administration.sql` | 234 | `cede2c7a0669bfcca58b594e0b0994cf2ccead01ee43a04d2f5d162440e47656` |
| `011-communication-reglages-decides.sql` | 59 | `72302e9aa6ce391146beb534f2f9e0c0ab0d2dff48a66fe400213e67a35150d2` |
| `012-communication-envoi-campagnes.sql` | 1294 | `c23c6d50bba798de2510254aca06ef1c867512e7c42ea87cefa02a30854214e3` |

Seuls 001, 002 et 011 n'ont pas changé depuis la version du 23/11. La 012 est nouvelle.

### Pièces associées (contexte, garde-fous, essais)

| Fichier | Lignes | SHA-256 |
|---|---|---|
| `outils/migrations.txt` (chaîne : 49 fichiers officiels, puis les 12 candidates) | 75 | `8a4409d45baa2ba536c66c3ff69ce59844a5b65f20185f6056440fd29b9008e8` |
| `outils/migrations-candidates/README.md` (journal des corrections, audit du 26/11, revue du 07/12) | 351 | `3f11af71610114d786fccfb7b7456923fdefb8b1d898a3a6ba71f8c85ff4164d` |
| `outils/production/appliquer-chaine.sh` (garde-fou C11) | 84 | `3e5f943d89361f26a4de30a691f902897090a2ddc531130fd47fd4b485bf982e` |
| `outils/production/controle-securite.sql` (dont le contrôle F-09) | 423 | `feb2c6ce30469d27dd69d08ee36754b16bcecd9cee04a866405b91d503c2e99c` |
| `outils/production/sonder.sh` | 183 | `b50ea58985493f25d1a1ea4f954c5d2069d714e2b36c7bc308804296fa2d4de2` |
| `outils/essais-services/essai-communication-center.py` (banc) | 3854 | `bf453a7781323669e11298d6b732eb8da7afa73ab8c6f09654ab11277df88d8e` |
| `outils/essais-services/essai-communication-concurrence.py` | 311 | `9f3a9aa7c0b39bba9e546cfea12ad63db7907065fc42bf0523a19d6e8f44d5d8` |
| `outils/essais-services/essai-communication-non-regression.py` | 165 | `e269a0e131d3ca22232a15ba146ed5d14e50178aaae658ce5ea0d01e76211920` |
| `outils/essais-services/essai-services.py` (doublures communes) | 704 | `541da8dd0404a1a9ccd23e3cf423a22f59182e2e2605e13c747949ed22d19de9` |
| `outils/essais-supabase-reel/lancer.sh` (image `ghcr.io/supabase/postgres:17.4.1.054`) | 65 | `1068e3d0245469107d2aa63f1dae2eac024abb1029acda1fc2aa2c445290f829` |
| `outils/essais-supabase-reel/verifier.py` (droits effectifs, rôles Supabase réels) | 219 | `cee1dad3b568ad8b7ee3fc010e8498e8d1d77fb7f148df30fcf4501aae45f758` |
| `docs/communication-center/COMMUNICATION_CENTER_VERROUS_CANDIDATES.md` | 77 | `b4684a8959015adf783514bd34e657da403fbca9e23b9ebd45b7fc1ff14a1093` |
| `docs/communication-center/COMMUNICATION_CENTER_PLAN_ESSAIS_CANDIDATES.md` | 213 | `bf4d7bce9b8dc96f810c28132576ee7cd91e158ccb5bcd8d231e2a50702c9bd2` |
| `docs/communication-center/COMMUNICATION_CENTER_DECISIONS_DELEGUEES.md` | 84 | `2592989a6cd691161189742e5b9cdf2d27568b2d0317816507eb290fdee8f030` |
| `docs/communication-center/PHASE_1_3_1_KILL_SWITCH_LOCK_PROOF.md` | 281 | `34970e7d9a2a48e699976ed381b3713bda05aac98aec6e278b01fdccf16e0a42` |

Arbre Git du dossier `outils/communication-center-edge/` (fonctions Edge) à ce commit :
`a6447ad75fe8616e0f3d0878dbb0bb0bc569a5f7` (inchangé depuis le 23/11).

`COMMUNICATION_CENTER_VERROUS_CANDIDATES.md` et `COMMUNICATION_CENTER_PLAN_ESSAIS_CANDIDATES.md` datent
du 23/11 : ils ne couvrent ni la candidate 012 ni les corrections du 26/11 et du 07/12, décrites au §3
et dans le `README.md` des candidates.

Les fichiers officiels que les candidates redéfinissent ou enveloppent (`supabase-notifications.sql`,
`supabase-courriel-colis.sql`, `supabase-lieu-reception.sql`, `supabase-anniversaires.sql`,
`supabase.sql`) font partie du contexte : le relecteur les lit au même commit.

## 2. Pièces à transmettre (lecture seule)

- **Le lien du dépôt public et le numéro du commit** suffisent : tout y est lisible. Si une archive
  est préférée :
  `git archive 2f23717398caf742d4ca2ac083186a6749a4136a outils/migrations-candidates outils/production outils/essais-services outils/essais-supabase-reel outils/communication-center-edge outils/*.sql outils/migrations.txt docs/communication-center`.
  Il faut en **exclure** `outils/communication-center-edge/supabase/.temp/`.
- `COMMUNICATION_CENTER_VERROUS_CANDIDATES.md` : hiérarchie V0–V4, règles anti-cycle, points L-1 à L-5.
- `COMMUNICATION_CENTER_PLAN_ESSAIS_CANDIDATES.md` : ce qui est prouvé et ce qui ne l'est pas, au 23/11.
- `COMMUNICATION_CENTER_DECISIONS_DELEGUEES.md` : décisions A à K et journal des changements.
- `outils/migrations-candidates/README.md` : séquence, audit du 26/11 (F-01 à F-14), revue du 07/12.
- `PHASE_1_3_1_KILL_SWITCH_LOCK_PROOF.md` : hypothèses H1–H6 et H4′, toujours valables pour la porte V0.
- Les constats d'origine : `PHASE_1_3_1_FINAL_INDEPENDENT_AUDIT.md`,
  `PHASE_1_3_1_FINAL_INDEPENDENT_REVIEWER_REPORT.md`, `PHASE_1_3_1_CORRESPONDANCE_BROUILLONS_CANDIDATES.md`.
- Le présent dossier.
- **À ne jamais transmettre** : un accès à la base de production, un secret, une clé de fournisseur,
  une donnée de client, tout fichier `.temp/` ou `.branches/`. Le relecteur n'a besoin d'aucun d'eux.
  `assets/js/config.js` ne contient que la clé *publishable* de Supabase, publique par conception.
  Le 09/12/2026, une recherche sur tout l'historique Git n'a trouvé aucune clé secrète (`sb_secret_`,
  JWT `service_role`, clé privée, jeton de fournisseur ni mot de passe de base).
- Une déclaration d'indépendance, qui signale tout travail antérieur pour GoShip Express, ses
  développeurs ou ses fournisseurs. Un accord contractuel couvre les résultats, les données d'essai
  et la suppression des copies.

## 3. Ce qui a changé depuis l'audit final (à examiner en priorité)

L'audit final indépendant (1.3.1) portait sur les brouillons. Les points suivants sont **nouveaux** ou
**reviennent sur une conclusion d'audit**. **Aucun n'a été examiné par une personne indépendante.**

### Points R-1 à R-8 (version du 23/11)

| # | Changement | Où | Pourquoi le relecteur doit le regarder |
|---|---|---|---|
| R-1 | **Décision K** : une notification transactionnelle est réessayée après 408, 425, 5xx, erreur réseau ou silence (30 s, 2 min, puis `ABANDON_…`). | 005 `lire_reponse_envoi` (l. 399) | Revient sur le constat H8 de l'audit 1.3 (« jamais de nouvel essai après une 5xx »), pour le transactionnel seulement. Risque accepté par la CEO : un message reçu deux fois. Restent `incertain` : un 2xx sans identifiant, les codes WhatsApp, et **tout envoi marketing** (012). |
| R-2 | Arrêt d'urgence côté Admin, **avec levée** | 010 (l. 85–234) | La levée n'existait pas dans les brouillons. Ordre V0 exclusif → V0a, motif d'au moins 10 signes, version affichée exigée. |
| R-3 | La transmission d'un code WhatsApp par l'Edge passe par la porte de l'arrêt. | 009 `…_debut_confirmation_whatsapp` (l. 662) | Ce chemin **contournait** l'arrêt avant la correction du 23/11/2026. |
| R-4 | Cinq régressions du moteur transactionnel corrigées. | 004 `traiter_notifications` (l. 679), 004 `texte_notification` (l. 238), 005 | Débit d'un message par minute, travailleurs simultanés sur les mêmes lignes, modèles ignorés, langue ignorée, appareils Expo désinscrits conservés. |
| R-5 | `texte_notification` privilégiée **fermée** aux visiteurs et aux comptes | 004 (fin de la fonction) | Elle était appelable par un visiteur sans compte (trouvé à l'intégration C11). |
| R-6 | Au rejeu de la chaîne, 004 et 005 enveloppent **la version la plus récente** de l'adaptateur et du travailleur. | 004 bloc `$renommage$` (l. 344), 005 bloc `$worker$` (l. 356) | Avant, la version du premier passage restait enveloppée : une correction ultérieure n'aurait jamais pris effet sur une base existante. L'enveloppe est reconnue par une recherche de texte dans `prosrc` : le relecteur dira si c'est assez robuste. |
| R-7 | La contrainte de statut de l'outbox garde `confirmation` au rejeu. | 004 bloc `$statuts$` (l. 580) | Avant, la migration échouait au rejeu dès qu'une ligne avait ce statut. |
| R-8 | Candidates en fin de chaîne officielle, sous garde-fou | `migrations.txt`, `appliquer-chaine.sh`, `controle-securite.sql`, `sonder.sh` | Le garde-fou est un script : il ne protège pas un collage manuel dans le SQL Editor. Seule la procédure écrite le fait. |

### Points N-1 à N-6 (depuis le 23/11)

| # | Changement | Où | Pourquoi le relecteur doit le regarder |
|---|---|---|---|
| N-1 | **Candidate 012** : envoi des campagnes WhatsApp et e-mail par l'outbox unique (`notification_envois`), sous la porte de l'arrêt d'urgence. Elle gère la fréquence par contact, l'absence de doublon, le consentement e-mail propre au canal, le lien de désinscription, `List-Unsubscribe`, l'adresse postale (CAN-SPAM) et un plafond quotidien. Tâche `pg_cron` `goship-campagnes-marketing`, chaque minute. | 012 `communication_campagnes_lancer` (l. 647), `communication_campagne_expedier_sans_porte` (l. 849), `expedier_envoi` (l. 1050), `cron.schedule` (l. 1136) | C'est le plus gros apport non relu (1 294 lignes). Il redéfinit `expedier_envoi` une troisième fois, après 004 et 005. |
| N-2 | **Audit du 26/11, F-02 et F-03** : avant l'envoi marketing, les verrous du compte (V1) et du contact (V2) sont pris **partagés, sans attente**, et la ligne de campagne `FOR SHARE SKIP LOCKED`. Un retrait ou une annulation en cours remet la ligne en file 30 s plus tard. Un retrait ou une annulation arrivé après l'autorisation attend la validation de l'envoi. | 012 l. 898–921 | Nouvelle combinaison de verrous **partagés** V1/V2 avec les verrous **exclusifs** des retraits (003, 006, 012 `communication_opposition_enregistrer` l. 1167). Il faut confirmer qu'aucun cycle n'est possible. |
| N-3 | **Audit du 26/11, F-01 et F-04** : un message WhatsApp ambigu suspend le contact (`revue_ambigue`) jusqu'à la décision de l'équipe. Les désinscriptions et plaintes de Brevo sont appliquées (une plainte vaut exclusion définitive). | 006 `communication_traiter_evenement` (l. 311), 007 `communication_c5_entrant_ambigu_decider` (l. 596), `communication_c5_retour_clore` (l. 662) | Nouveaux chemins d'écriture sur la liste d'exclusion, à croiser avec Q4 et Q5. |
| N-4 | **Revue du 07/12 (« R-1 du 07/12 »)** : un STOP ou une opposition reçu pendant une suspension `revue_ambigue` remplace cette suspension (`on conflict … do update … where raison = 'revue_ambigue'`). | 006 (l. 381–386), 012 (l. 1211–1216) | Correction d'un défaut reproduit ; c'est une revue **non indépendante**. |
| N-5 | **Audit du 26/11, F-06, F-08, F-09, F-10 et F-14** : verrou global `goship:marketing-lancement` (012 l. 677). Adresse e-mail limitée à celle de connexion confirmée. Contrôle de ce que peut appeler un compte connecté. Statut `valide_direction` des textes d'accord. Jeton de désinscription comparé par empreinte. | 003, 012, `controle-securite.sql`, `verifier.py` | Le contrôle F-09 considère la simple mention de `auth.uid()` comme un contrôle de l'appelant (point mineur R-4 de la revue du 07/12). |
| N-6 | La candidate 009 s'applique par `postgres` **sans superutilisateur**, comme sur Supabase hébergé. Les candidates 007, 008 et 010 gardent les permissions comptables de `main`. | 009, 007, 008, 010 | Les droits et propriétaires réels diffèrent de ceux d'une base locale en superutilisateur. |

Points connus et **non corrigés**, laissés au jugement du relecteur : F-05 (coût du contrôle « contact
partagé »), F-11 (conservation et purge), F-13 (pg_net et Brevo réels), F-15, et les points mineurs R-2,
R-3 et R-5 de la revue du 07/12 (`outils/migrations-candidates/README.md`).

## 4. Garanties d'envoi : ce que le système promet, et ce qu'il ne promet pas

Le système **ne garantit pas** qu'un message est envoyé « exactement une fois » de bout en bout. Aucune
base de données ne le peut quand un fournisseur externe accepte un message sans que sa réponse revienne.
Trois garanties distinctes sont visées, et le relecteur doit les juger séparément :

| Garantie | Ce que fait le code | Où |
|---|---|---|
| **1. Unicité du traitement métier** dans PostgreSQL | Un même événement ne crée qu'une notification (clé unique `notifications.cle`). Un même retour fournisseur, STOP ou reçu Expo ne s'applique qu'une fois (Q6). Le lancement d'une campagne ne met rien en file deux fois. | 004, 006, 009, 012 |
| **2. Idempotence de la soumission** au fournisseur | **Aucune clé d'idempotence n'est envoyée** à Brevo, Resend ni Meta. Une soumission répétée peut donc produire un doublon chez le destinataire. | 012 `net.http_post` (l. 952, 1019, 1027), adaptateurs officiels |
| **3. Confirmation de livraison** | États `attente` → `envoi` → `envoye` → `livre`, ou `echec`, `annule`, `incertain`. Sans réponse de `pg_net` après 10 minutes : `SANS_REPONSE`. **Transactionnel** : nouvel essai (décision K, « au moins une fois », doublon possible). **Marketing** : `incertain`, **jamais** de nouvel essai (« au plus une fois »). Les `incertain` sont visibles (`TRANSMISSIONS_INCERTAINES`, 007) et retardent la confirmation de l'arrêt d'urgence (001 l. 256). | 004 `lire_reponse_envoi` (l. 596, `incertain` l. 618), 005 (l. 399), 012 (en-tête l. 30) |

**La file durable est `notification_envois`**, une table journalisée. `pg_net` n'en est que le transport :
ses tables de requêtes et de réponses ne sont pas journalisées et peuvent disparaître à un crash. Le
système n'en garde que le numéro (`requete`). Une requête perdue se traduit donc par un silence, puis par
`SANS_REPONSE` ; le message n'est pas perdu. **Ce raisonnement n'a jamais été éprouvé par un arrêt brutal
de PostgreSQL** (T14).

## 5. Questions Q1 à Q7, réécrites pour les candidates

Les numéros de ligne renvoient à la version figée du §1. Les verrous sont nommés comme dans
`COMMUNICATION_CENTER_VERROUS_CANDIDATES.md` :

- **V0** : consultatif `goship-communication:interrupteurs` (partagé pour la porte, exclusif pour la confirmation et la levée) ;
- → **V0a** : ligne `communication_arret` ;
- → **V1** : consultatif `goship:consent-account:<client>` ;
- → **V2** : consultatif `goship:<canal>:<empreinte>` ;
- → **V3** : lignes métier (dont la ligne de campagne, 012) ;
- → **V4** : ligne `notification_envois`.

S'y ajoute le verrou global de lancement `goship:marketing-lancement` (012, N-5).

### Q1 — Sous-transactions, rattrapage des erreurs et délais

- **Code** :
  - 001 `communication_confirmer_arret` (l. 191 ; rattrapages `lock_not_available` l. 211 et 220) ;
  - 010 `communication_c10_arret_lever` (l. 153 ; l. 183) ;
  - 004 `traiter_notifications` (l. 679 ; `lock_not_available` l. 735 et 750, `others` l. 798) ;
  - 006 `communication_recevoir_evenement` (l. 204, `others` l. 235) ;
  - 006 `communication_traiter_evenements_prioritaires` (l. 501). Il rattrape **par leur nom**
    `lock_not_available`, `deadlock_detected`, `serialization_failure` et `query_canceled` (l. 534),
    puis réessaie au plus 5 fois (1, 2, 5, puis 15 min) avant `LIMITE_TENTATIVES` ; toute autre erreur
    passe en échec « à revoir » (l. 546) ;
  - 009 (l. 253) ;
  - 012 : les erreurs de `communication_campagne_expedier_sans_porte` remettent la ligne en file
    (`COMMUNICATION_OUTPUT_BLOCKED`) ou la clôturent.
- **Questions** :
  1. Les rattrapages `when others` (006 l. 235, 004 l. 798, 009 l. 253) peuvent-ils masquer une
     annulation (`57014`) ou un interblocage (`40P01`), et laisser un état incohérent ou une ligne
     verrouillée trop longtemps ? Dans un bloc `EXCEPTION`, les écritures sont annulées mais les
     variables gardent leur valeur : un écart entre les deux est-il possible ?
  2. Après un `lock_not_available` attrapé dans la confirmation d'arrêt, la demande (V0a) reste-t-elle
     écrite, et l'état renvoyé (`STOP_PENDING`) est-il toujours exact ?
  3. Les `lock_timeout` (2 à 5 s) cumulés sur un même appel restent-ils sous les délais d'exécution
     des rôles (8 s pour `authenticated`, 3 s pour `anon`) ?
  4. La politique de reprise de 006 (l. 534) doit-elle être étendue au travailleur d'envoi (004) et au
     lancement des campagnes (012), qui n'en ont pas d'équivalent écrit ? Quelle politique bornée
     recommandez-vous (nombre d'essais, délai progressif, erreurs à ne jamais réessayer) ?
- **Hypothèses** : H2.
- **Essais du banc** :
  - P-07 : « confirmation concurrente reste en attente sous N0 », « échec de confirmation ne supprime
    pas la demande validée » ;
  - P-08 : « interruption annule les effets et planifie une reprise ».
- **Non prouvé** : l'annulation par PostgREST quand le client se déconnecte ; le délai réel sur Supabase.

### Q2 — Verrou V0 partagé et exclusif

- **Code** : 001 `communication_verrou_interrupteurs` (l. 43), porte `communication_autoriser_sortie`
  (l. 63, exige `READ COMMITTED` l. 72), `communication_sortie_autorisee` (l. 111). Les trois
  `expedier_envoi` (004 l. 360, 005 l. 116, 012 l. 1050) passent tous par cette porte.
- **Questions** :
  1. Un V0 exclusif n'est-il accordé qu'une fois toutes les portes ouvertes refermées (H2) ? Une porte
     demandée après un exclusif en attente reste-t-elle derrière lui (H6) ?
  2. Le marqueur de transaction `goship.sortie_autorisee` / `goship.sortie_consommee`
     (`set_config(…, true)`) peut-il être réutilisé ou falsifié par un appelant qui n'a pas passé la
     porte (même transaction, fonction `security definer` appelée ensuite) ?
  3. Collisions de `hashtextextended` sur 64 bits entre `goship:*` et `goship-communication:*` :
     simple attente parasite, ou risque réel (L-4) ?
- **Hypothèses** : H2, H3, H6.
- **Essais du banc** :
  - P-07 : « une autorisation transactionnelle ne peut être consommée deux fois », « nouvelle sortie
    refusée après confirmation sans appel adaptateur » ;
  - concurrence E-01 et E-03.

### Q3 — Verrous implicites des clés étrangères

- **Code** :
  - 009 : clé `notification_envois_confirmation_demande_fk` vers `communication_confirmations_whatsapp`
    (`on delete cascade`, l. 60–68) ;
  - 004 (l. 402) et 006 (l. 574) : clés vers `notification_envois` (`on delete cascade`) ;
  - 003 (l. 137–161) et 012 (l. 111, 1151) : clés vers `clients` (`on delete cascade`) ;
  - contraintes de l'outbox (004 `$statuts$`).
- **Questions** :
  1. Une clé étrangère écrite par la porte, le travailleur, les retours P-08, les consentements ou
     l'envoi des campagnes pose-t-elle un `FOR KEY SHARE` implicite **hors de l'ordre** V0 → V4 ?
  2. La suppression en cascade d'une confirmation WhatsApp, ou d'un compte client, peut-elle verrouiller
     une ligne `notification_envois` (V4) avant un V1/V2/V3 ?
- **Essais du banc** : aucun dédié. **À spécifier** (§5 du plan d'essais ; scénario T16).

### Q4 — Interblocages entre chemins concurrents

- **Chemins à croiser** :
  - la porte (001 l. 63) ;
  - demande, confirmation et levée de l'arrêt (001 l. 125 et 191, 010 l. 115–153) ;
  - le travailleur (004 l. 679, enveloppé par 005 l. 375, qui enchaîne les sorties puis les retours
    transactionnels : point **L-1**) ;
  - les retours transactionnels (005 l. 160 et 251) ;
  - P-08 (006 l. 204, 311, 501) ;
  - les reçus Expo (006 l. 603) ;
  - les consentements (003 l. 345, 568, 684, 731 ; 012 l. 425, 480, 355) ;
  - l'Edge (009 l. 465, 584, 662, 743, 860) ;
  - la reprise ciblée et les décisions de l'équipe (007 l. 549, 596, 662) ;
  - les campagnes (008 l. 644, 967, 1101, 1259) ;
  - **l'envoi des campagnes** (012 l. 647, 823, 849) ;
  - **l'opposition saisie par l'équipe** (012 l. 1167).
- **Questions** :
  1. Chaque chemin, déclencheurs compris, respecte-t-il V0 → V4 sans retour en arrière ?
  2. **L-1** : dans `traiter_notifications` (005), le second V4 `FOR UPDATE` des retours, pris après
     les sorties dans la même transaction (l. 308), peut-il attendre un détenteur qui attend V0 ou un V4
     déjà tenu ?
  3. **L-3** : une ligne de confirmation passée en `envoi` par l'Edge, sans `requete`, est relue après
     10 min par le travailleur (`SANS_REPONSE`). Depuis la décision K, ce silence est réessayé pour le
     transactionnel ; la ligne de confirmation en est exclue par sa colonne
     `communication_confirmation_demande_id`. Le résultat reste-t-il `incertain`, sans résultat
     accepté perdu ni second code envoyé ?
  4. **N-2** : les V1/V2 **partagés et sans attente** de l'envoi marketing, face aux V1/V2 **exclusifs**
     d'un STOP qui verrouille plusieurs comptes, peuvent-ils former un cycle ? Un retrait qui attend un
     envoi déjà autorisé peut-il attendre indéfiniment ?
- **Hypothèses** : H1, H5.
- **Essais du banc** :
  - P-07 : « envoi déjà autorisé termine sans deadlock » ;
  - P-08 : « deux workers concurrents terminent sans double effet », « SKIP LOCKED ne double-traite pas » ;
  - F-02 et F-03 : cinq essais chacun.

### Q5 — Contact partagé entre comptes (V1 puis V2)

- **Code** :
  - 003 `communication_consentement_demander_whatsapp` (l. 345) et suivantes ;
  - réglages D2 (`politique_contact_partage = 'bloquer'`, 011) ;
  - 006 : traitement P-08 de plusieurs clients par identifiant croissant ;
  - 012 `communication_campagne_motif_exclusion_calc` (l. 217, `contact_partage_ambigu`).
- **Questions** :
  1. V1 par compte, puis V2 par empreinte, sérialisent-ils le quota de demandes et l'unicité du code
     quand plusieurs comptes partagent un numéro (N-02, D2) ?
  2. Plusieurs V1 pris par identifiant croissant, puis un seul V2 : l'ordre est-il compatible avec
     tous les chemins de Q4, y compris N-2 ?
  3. L'index unique des codes et le rattrapage `unique_violation` (003 l. 510) suffisent-ils sous
     insertions concurrentes, sans perdre la demande ?
- **Essais du banc** :
  - consentements : « numéro partagé bloqué tant que la politique CEO est absente », « limite de
    demandes répétées testée avec valeur synthétique » ;
  - P-08 : « STOP retire les deux consentements du contact partagé » ;
  - concurrence : « 8 demandes simultanées du même compte », « deux comptes en même temps ».

### Q6 — Traitement une seule fois (garantie 1 du §4)

- **Code** :
  - 006 `communication_recevoir_evenement` (l. 204 : réception, unicité, `synchronous_commit` l. 292) ;
  - 006 `communication_traiter_evenement` (l. 311), reprise (l. 501), reçus Expo (l. 603) ;
  - les retours transactionnels (005 l. 160) ;
  - le lancement des campagnes (012 l. 647).
- **Questions** :
  1. L'effet d'un retour et son passage à « traité » sont-ils dans la même transaction, pour qu'un
     second travailleur ou une reprise ne l'applique jamais deux fois ?
  2. Le rejeu d'un même reçu Expo ou d'un même statut fournisseur reste-t-il sans effet dans tous les
     entrelacements, et pas seulement en séquence ?
  3. La progression des statuts (`envoi` → `envoye` → `livre`, jamais à rebours) est-elle garantie
     par le code seul, ou aussi par une contrainte ?
  4. Deux exécutions de `communication_campagnes_lancer` qui se chevauchent, par `pg_cron` ou par un
     appel manuel, peuvent-elles mettre un destinataire en file deux fois (T11) ?
- **Essais du banc** :
  - P-08 : « rejeu P-08 idempotent », « rejeu du même reçu Expo idempotent », « transition Expo
    contradictoire refusée » ;
  - C12 : « relancer ne met rien en file une seconde fois » ;
  - concurrence : « deux réceptions simultanées du même STOP ».

### Q7 — Durabilité et vérité de l'arrêt d'urgence

- **Code** :
  - 001 `communication_demander_arret` (l. 125 : V0a seul, `synchronous_commit = on` l. 139,
    `lock_timeout` 5 s) ;
  - 001 `communication_confirmer_arret` (l. 191 : compte les lignes `envoi` et `incertain` sans les
    verrouiller, l. 256) ;
  - 010 : demande, confirmation et levée par l'Admin ;
  - le travailleur 004/005, l'Edge 009 et l'envoi des campagnes 012.
- **Questions** :
  1. Une demande validée avec `synchronous_commit = on` est-elle durable dans la configuration Supabase
     visée, réplication et restauration comprises ?
  2. Comment garantir qu'aucun appelant (PostgREST, `Prefer: tx=rollback`, client SQL, écran Admin)
     ne réunit demande et confirmation dans une même transaction ?
  3. Après `STOP_CONFIRMED`, une transmission peut-elle encore partir par un chemin autre que la porte :
     pg_net déjà en file, Edge, reprise d'une ligne `attente`, envoi d'une campagne ? Les hypothèses
     H4 et H4′ sur pg_net tiennent-elles pour la version déployée ?
  4. Depuis la décision K, une ligne réessayée repasse en `attente` : la confirmation de l'arrêt
     doit-elle aussi compter ces lignes, ou la porte suffit-elle à les retenir ?
  5. Quel est le **délai d'effet** mesuré entre la demande d'arrêt et la dernière soumission possible,
     avec plusieurs travailleurs actifs (T07), et après un redémarrage (T08) ?
- **Hypothèses** : H2, H3, H4, H4′.
- **Essais du banc** :
  - P-07 : série complète ;
  - C10 ;
  - C7.3 : « aucune transmission de code ne commence après la demande d'arrêt », « crash après début
    de transmission devient incertain sans reprise » ;
  - concurrence E-01 et E-03 : « dix confirmations simultanées », « course levée / demande ».

**Ce que l'arrêt ne peut pas faire.** Un message déjà validé vers `pg_net` (la transaction de la porte est
validée) part, ou est déjà parti : il ne peut pas être rappelé chez le fournisseur. L'arrêt bloque, dans
l'ordre :

1. les nouvelles autorisations de sortie (porte) ;
2. la reprise des lignes en `attente`, qui repassent la porte ;
3. la confirmation `STOP_CONFIRMED`, tant que des lignes sont en `envoi` ou `incertain`.

Il n'annule pas les lignes en file (elles restent visibles) et n'empêche pas la création de nouvelles
notifications.

## 6. Scénarios d'essai indépendants T01–T16

Ces scénarios viennent de l'avis professionnel du 08/12/2026 (§5). Pour chacun, la colonne « Banc
actuel » dit ce que nos essais montrent déjà, sans le prouver de façon indépendante. Le relecteur les
rejoue ou les écrit lui-même, **sur une base jetable seulement**, avec ses propres moyens
(`isolationtester`, sessions concurrentes, arrêt du conteneur). Il dit en quoi cette base diffère de
Supabase hébergé.

| ID | Scénario | Résultat attendu | Banc actuel |
|---|---|---|---|
| T01 | Plusieurs workers réclament la même file en même temps. | Aucun message n'est traité par deux workers actifs. | Couvert en partie : « SKIP LOCKED ne double-traite pas », « deux travailleurs concurrents obtiennent exactement une réservation ». |
| T02 | Deux transactions modifient les mêmes objets dans un ordre concurrent. | Aucun interblocage non maîtrisé ; toute reprise est bornée et correcte. | Couvert en partie : P-07 « sans deadlock », concurrence E-01. Pas de recherche systématique des ordres (Q4). |
| T03 | Worker arrêté après la réclamation, avant l'appel réseau. | Message récupérable après expiration du délai, sans perte. | Couvert : C7.3 « crash avant transmission peut être repris avec un nouveau claim » (Edge). Non éprouvé pour `notification_envois`. |
| T04 | Le fournisseur accepte, la réponse HTTP se perd. | État incertain détecté ; aucune duplication aveugle ; réconciliation possible. | Marketing couvert : « après une 503, la ligne marketing reste incertaine, sans second envoi ». Transactionnel : nouvel essai voulu (décision K, §4). |
| T05 | Worker arrêté après le succès, avant l'écriture du statut. | Reprise idempotente ou rapprochement par identifiant fournisseur. | Couvert en partie : C7.3 « crash après début de transmission devient incertain sans reprise ». |
| T06 | Désinscription après la mise en file, avant l'envoi. | Le message marketing est bloqué au dernier contrôle. | Couvert : F-02 (cinq essais), « une seule transmission (le contact sous STOP est annulé, rien ne part) ». |
| T07 | Arrêt d'urgence activé avec plusieurs workers actifs. | Nouvelles soumissions arrêtées dans un délai défini. | Couvert en partie : E-01 (trois portes ouvertes). **Délai non mesuré.** |
| T08 | Arrêt d'urgence, puis redémarrage de la base et des workers. | Le blocage reste effectif. | **Non éprouvé** (aucun redémarrage dans nos bancs). |
| T09 | État de l'arrêt illisible. | Aucun nouvel envoi. | Par conception : `ARRET_INDISPONIBLE` (001 l. 89). Pas d'essai dédié. |
| T10 | Requête annulée (`57014`) ou verrou indisponible (`55P03`). | Pas de boucle de reprises ; causes distinguées. | Couvert en partie : 006 l. 534 (5 essais au plus), « interruption annule les effets et planifie une reprise ». Rien d'équivalent dans 004 et 012 (Q1.4). |
| T11 | Cron et déclenchement manuel en même temps. | Ni double traitement ni conflit d'état. | Couvert en partie : verrou F-06, « relancer ne met rien en file une seconde fois ». Pas de chevauchement réel de `pg_cron`. |
| T12 | Un compte tente de lire ou de modifier les données d'un autre. | Refus par RLS et par les droits. | Couvert : `verifier.py` (rôles réels), contrôle F-09, essais « visiteur anonyme refusé », « droits directs révoqués ». |
| T13 | Fonction `SECURITY DEFINER` appelée par un rôle non privilégié. | Aucun privilège non prévu. | Couvert : `set search_path = ''` partout, `revoke … from public`, F-09. À juger fonction par fonction. |
| T14 | Crash brutal avec des requêtes `pg_net` en attente. | Messages traçables et récupérables. | **Non éprouvé** (raisonnement du §4 seulement). |
| T15 | Fournisseur désactivé ou erreurs HTTP répétées. | Délai progressif, limite d'essais, file d'échec et alertes. | Couvert en partie : décision K (30 s, 2 min, abandon), alertes `communication_c5_sante`. Pas d'alerte sur l'âge de la file. |
| T16 | Nettoyage des données pendant l'envoi, clés étrangères comprises. | Ni corruption, ni suppression prématurée, ni interblocage. | **Non éprouvé** (Q3). La purge (F-11) n'est pas écrite. |

## 7. Critères d'acceptation avant production

Ces critères viennent de l'avis du 08/12/2026 (§8). La CEO décide de la mise en production. Ces
critères en sont une condition, **pas une autorisation**.

- [ ] Le rapport indépendant cite le commit `2f23717398ca` (ou une version suivante) et ses empreintes
      SHA-256.
- [ ] Aucun défaut critique ou élevé ne reste ouvert sans décision écrite de la CEO.
- [ ] Les trois garanties d'envoi du §4 sont confirmées, ou corrigées, pour chaque canal.
- [ ] La file reste durable et reprend après un crash, un arrêt de worker ou une réponse perdue.
- [ ] Les transitions d'état, les reprises et leurs limites sont écrites et éprouvées.
- [ ] L'arrêt d'urgence est éprouvé en concurrence et après redémarrage ; son délai d'effet est mesuré.
- [ ] Une désinscription prise après la mise en file bloque encore l'envoi marketing.
- [ ] Fonctions `SECURITY DEFINER`, droits `EXECUTE`, propriétaires et RLS vérifiés avec les rôles réels.
- [ ] Les essais de charge et de concurrence couvrent une charge représentative et les pannes.
- [ ] Sauvegarde, restauration et plan de correction en avant, migration par migration, éprouvés.
- [ ] Les alertes couvrent au moins : âge et taille de la file, échecs, reprises, messages bloqués,
      réponses incertaines, état de l'arrêt d'urgence.
- [ ] Le déploiement porte sur la version relue, avec une autorisation écrite distincte.

## 8. Livrable attendu du relecteur

Un rapport signé qui :
- cite le commit et les empreintes du §1 ;
- traite chaque question Q1 à Q7, chaque point R-1 à R-8, N-1 à N-6 et L-1 à L-5, chaque hypothèse
  H1–H6 et H4′, ainsi que les trois garanties du §4. Chaque point est déclaré confirmé, réfuté ou à
  corriger, avec un niveau de gravité ;
- donne, pour chaque constat : le fichier et la fonction, le scénario ou la requête qui le reproduit,
  le résultat observé, la correction recommandée et l'essai de non-régression à ajouter. Il distingue
  les défauts confirmés, les risques théoriques et les points non vérifiables dans l'environnement
  fourni ;
- dit quels scénarios T01–T16 il a rejoués ou écrits, et lesquels il n'a pas pu faire ;
- recommande une politique de reprise bornée (Q1.4) et l'usage, ou non, d'une clé d'idempotence par
  fournisseur (§4, garantie 2) ;
- inclut une déclaration d'indépendance ;
- est suivi d'une réunion de restitution et, si possible, d'une contre-revue courte après correction
  des défauts critiques.

Ses propres essais se font sur une base jetable fournie par GoShip ou montée par lui à partir du dépôt,
**jamais sur la production**, et seulement après une autorisation écrite distincte de la CEO.

## 9. Ce que ce dossier n'est pas

- Ce n'est pas la revue : une session Claude ou Codex ne peut pas la remplacer, ni un avis écrit sans
  lecture du code (comme celui du 08/12/2026).
- Ce n'est pas une autorisation d'envoyer les pièces, ni de demander un devis, ni d'appliquer les
  candidates ailleurs que sur une base jetable.
- Il ne lève pas le critère C14 et ne valide pas la Phase 1.3.1.
