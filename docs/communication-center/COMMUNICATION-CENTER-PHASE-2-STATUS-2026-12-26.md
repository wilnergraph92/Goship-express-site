# Communication Center — état de la Phase 2 au 26/12/2026

> Rapport de Claude Code, écrit sur la branche `ccr-056ddc8c-m7u4p1` après sa remise à niveau sur
> `main` (`093350f`, fusion de la PR #130). Point de départ : la passation `RESUME_2026-12-26.md`.
> Ce document ne remplace aucun rapport antérieur. Il **n'autorise aucune action** en production, chez un
> fournisseur ni pour un envoi réel.

Statuts employés : `TERMINÉ ET VÉRIFIÉ`, `IMPLÉMENTÉ — TESTS RESTANTS`, `EN ATTENTE`, `BLOQUÉ`,
`NON AUTORISÉ`.

## 1. Rapprochement de la passation avec le dépôt

| Fait de la passation | Vérification | Statut |
|---|---|---|
| PR #96 fusionnée : Phase 1.3.1 validée avec 2 réserves, Phase 2 autorisée hors production, e-mail seul | Le commit de fusion est sur `main`. La décision est consignée dans `COMMUNICATION_CENTER_DECISION_CEO_2026-12-14.md`, `CLAUDE.md` et `AGENTS.md` | TERMINÉ ET VÉRIFIÉ |
| PR #98 fusionnée (restauration unique dans le projet d'essai) | Le commit de fusion est sur `main`. Les fichiers `.github/workflows/restauration-production-essai.yml` et `outils/essais-supabase-reel/restauration-production-essai.py` sont présents | TERMINÉ ET VÉRIFIÉ |
| Premier lancement de la restauration arrêté sans rien toucher | Lancement n° 1 du 14/12, `failure` en 19 s au contrôle « secret `ESSAI_HEBERGE_DB_URL` absent ». Aucun lancement depuis | TERMINÉ ET VÉRIFIÉ (arrêt sûr) |
| PR #99 à #130 fusionnées par d'autres sessions | Les 35 commits de fusion de #96 à #130 sont tous présents dans l'historique de `main` | TERMINÉ ET VÉRIFIÉ |
| PR #130 stabilise le banc du Centre de communication | Voir la section 3 | TERMINÉ ET VÉRIFIÉ (banc) / EN ATTENTE (décision F-02) |
| Accord WhatsApp à masquer dans « Mon compte » et dans l'application | « Mon compte » : fait dans cette session (section 5). Application mobile : elle n'a **aucun** écran d'accord WhatsApp marketing (section 5) | TERMINÉ ET VÉRIFIÉ |

**Écarts entre la passation et le code :**
1. **Application mobile.** La passation suppose un accord WhatsApp à masquer dans l'application. Le dépôt
   `goship-express-app` (branche par défaut, `6c33bd1`, version 1.0.2) n'en contient aucun. On n'y
   trouve ni appel `communication_consentement_*`, ni écran « Offres ». Les seules mentions de WhatsApp
   sont les liens d'aide `wa.me` (le client écrit lui-même à l'équipe) et l'icône d'un message reçu dans
   « Mes messages ». Il n'y a rien à masquer et l'application n'a pas été modifiée.
2. **Gérant et planification.** La vision du `README` dit que le gérant « prépare, modifie et
   planifie ». Dans les candidates, le gérant (`communications.campaigns.manage`) écrit la campagne, y fixe
   la date et le fuseau, voit l'aperçu et la soumet. En revanche, **approuver puis mettre en planification**
   (`communication_campagne_approuver`, `communication_campagne_planifier`) exigent
   `communications.campaigns.approve`, réservée à l'administrateur. Les permissions n'ont pas été changées.
   C'est la règle la plus restrictive ; une décision de la CEO est nécessaire si le gérant doit pouvoir
   activer lui-même la planification.
3. **F-02.** « Résolu par la PR #130 » n'est vrai que pour l'échec au hasard de la CI. La décision de
   conception F-02 reste ouverte (section 3).

## 2. Architecture vérifiée

- **Une seule source de vérité.** Les clients restent dans `public.clients`. Les envois marketing passent
  par l'outbox unique `notification_envois` et le travailleur existant `traiter_notifications` (pg_cron).
  Il n'existe ni base clients parallèle ni moteur d'envoi séparé.
- **Migrations.** Les candidates `outils/migrations-candidates/001` à `012` ferment la chaîne
  `outils/migrations.txt`, **pour les essais seulement**. `appliquer-chaine.sh` s'arrête avant elles et les
  refuse sur l'adresse de production. Le critère C14 de `go-no-go.md` reste **NO-GO**. Les brouillons
  40 à 43 ne sont exécutés nulle part.
- **E-mail.** Le fournisseur reste celui du transactionnel (Brevo). L'e-mail marketing exige un accord
  propre au canal, donné depuis « Mon compte » avec un texte attesté. Il porte un lien de désinscription,
  l'en-tête `List-Unsubscribe` et l'adresse postale (sans elle, il ne part pas).
- **Contrôles avant chaque envoi** (candidate 012) : arrêt d'urgence (V0), consentement revérifié à la
  transmission, liste d'exclusion par empreinte, fréquence N-01, quota par canal et budget de la révision
  approuvée, un seul message par contact, campagne et canal, aucune nouvelle tentative après une 503.
- **Rôles** (contrôlés par la base, pas par la page) : l'administrateur gère, approuve, planifie et tient
  l'arrêt d'urgence. Le gérant prépare, modifie et soumet. L'employé n'a aucune permission
  `communications.*`. Le client ne voit que ses propres accords.
- **WhatsApp.** Le code du canal reste dans les candidates, mais il n'y a aucune clé Meta. Un envoi
  WhatsApp est annulé `NON_CONFIGURE` (prouvé ci-dessous) et aucun accord WhatsApp ne peut être confirmé
  sans le code envoyé par WhatsApp.

## 3. PR #130 et F-02

**Ce que la PR #130 change** : un seul fichier, `outils/essais-services/essai-communication-center.py`
(+9 / −3). Elle ajoute la constante `TENUE_ENVOI = 2` aux trois essais où « l'envoi gagne » (F-02 retrait,
F-03 annulation, E-03 opposition). Avant, le travailleur de banc gardait sa transaction ouverte 3 s,
exactement le `lock_timeout = '3s'` de la candidate 012 ; le retrait abandonnait donc au hasard. Aucune
migration n'est modifiée.

**Vérifications de cette session :**
- Banc complet sur base jetable, `main` + #130 : **770/770**. Les 12 vérifications F-02, F-03 et E-03
  passent sur les deux bases du banc.
- CI : le job « Base — communication-center » est vert sur les 11 lancements lisibles de `essais.yml` du
  25/12 au 26/12. Le lancement de la PR 128 (`de4f2fe`, 25/12, 20 h 57), celui qui avait échoué, n'a pas
  pu être relu (erreur 502 de GitHub).

**Conclusion :**
- **L'échec au hasard du banc** : `TERMINÉ ET VÉRIFIÉ`. La cause est expliquée (tenue = délai) et la
  marge vaut maintenant environ 1 s.
- **La décision de conception F-02** : `EN ATTENTE`. Le `lock_timeout` de 3 s s'applique aussi aux
  vrais chemins du client : retrait depuis « Mon compte », désinscription par le lien, annulation,
  opposition. Si un envoi déjà autorisé tient le verrou du compte plus de 3 s, l'appel échoue sans rien
  écrire et le client doit réessayer. La décision reste à prendre avec le spécialiste PostgreSQL
  (`COMMUNICATION_CENTER_DECISION_CEO_2026-12-14.md`, § 4).
- **Atténuation faite dans cette session, côté page seulement.** Avant, une désinscription qui tombait
  sur ce délai affichait « Ce lien de désinscription n'est pas valide », ce qui était faux.
  `desabonnement.html` la réessaie maintenant deux fois, 4 s plus tard. La fonction SQL est idempotente :
  exclusion `on conflict do nothing`, retrait seulement s'il n'est pas déjà fait. Un lien faux
  (`{ ok: false }`) n'est jamais réessayé. Aucune migration n'est modifiée.

## 4. Phase 2, e-mail seul : état par exigence

Les preuves citées sont celles du banc `essai-communication-center.py` (772/772 dans cette session) et des
bancs de concurrence et complémentaires (section 6).

| Exigence | Preuve | Statut |
|---|---|---|
| Parcours e-mail : campagne, aperçu, soumission, approbation, planification, lancement, transmission | Essais C12 : campagne e-mail mise en file pour le seul client qui a accepté, transmise avec le lien de désinscription | TERMINÉ ET VÉRIFIÉ (base jetable) |
| Choix et éligibilité des destinataires | Segment, consentement propre au canal, exclusion par empreinte, un message par contact, campagne et canal (P-05) | TERMINÉ ET VÉRIFIÉ (base jetable) |
| Consentement et exclusions | Texte non attesté refusé ; aucune adresse en clair ; STOP ou désinscription revérifiés à la transmission ; opposition par l'équipe | TERMINÉ ET VÉRIFIÉ (base jetable) |
| Approbation | « Manager soumet mais ne peut approuver », « Manager ne peut ni refuser ni approuver une campagne » | TERMINÉ ET VÉRIFIÉ |
| Planification et annulation | Lancement à l'échéance ; une annulation pendant l'envoi annule les lignes en attente sans transmission ; F-03 | TERMINÉ ET VÉRIFIÉ (base jetable) |
| État de livraison et erreurs | Statuts réels de l'outbox ; retours `unsubscribe` et `complaint` de Brevo appliqués (F-04) ; adresse invalide écartée avant l'appel | TERMINÉ ET VÉRIFIÉ (base jetable, retours synthétiques) |
| Historique et audit | Historique des consentements en ajout seul ; journal des oppositions fermé et immuable ; retours fournisseur immuables | TERMINÉ ET VÉRIFIÉ |
| Rôles | Employé et client refusés ; gérant sans approbation ni arrêt d'urgence ; `essai-permissions.py` (section 6) | TERMINÉ ET VÉRIFIÉ |
| Reprises sûres et doublons | Rejeu d'un événement sans doublon ; deux travailleurs concurrents ne préparent qu'une transmission | TERMINÉ ET VÉRIFIÉ (base jetable) |
| Panne du fournisseur | Après une 503, la ligne marketing reste « incertaine », sans second envoi | TERMINÉ ET VÉRIFIÉ (base jetable) |
| Arrêt d'urgence (Kill Switch) et sa visibilité | Aucune transmission marketing tant que l'arrêt tient ; écran Admin `communications-arret.js` ; E-01 en concurrence | TERMINÉ ET VÉRIFIÉ (base jetable) |
| **Aucun destinataire WhatsApp au premier envoi** | **Nouvel essai** : sans clé Meta, une campagne WhatsApp approuvée est annulée `NON_CONFIGURE` et ne transmet rien | TERMINÉ ET VÉRIFIÉ (base jetable) |
| Essai sur le vrai Supabase hébergé | La répétition générale du 10/12 (47/47) est antérieure aux changements de ce jour, qui ne touchent aucune migration | IMPLÉMENTÉ — TESTS RESTANTS (une nouvelle répétition demanderait une autorisation) |
| Purge et conservation (F-11) | Durées décidées le 09/12 ; la candidate s'écrira après la revue indépendante | EN ATTENTE |
| Domaine d'envoi marketing, décision C4 | — | BLOQUÉ (action de la CEO) |
| Premier envoi marketing réel | — | NON AUTORISÉ (avis juridique, revue humaine, autorisation nommée) |

## 5. Séparation de WhatsApp

**« Mon compte »** (`assets/js/offres.js`) : `TERMINÉ ET VÉRIFIÉ`.
- Une table gelée `CANAUX_OUVERTS = { email: true, whatsapp: false }` est commentée avec la décision du 14/12.
- WhatsApp fermé : pas de texte d'accord (il n'est même plus demandé à la base), pas de bouton
  « Recevoir un code sur WhatsApp », pas de formulaire de code. Le bloc reste caché.
- **Rien n'est effacé** : ni accord, ni historique, ni exclusion. Un client qui aurait déjà un accord
  WhatsApp actif voit son état et le **seul** bouton de retrait, car un retrait doit toujours rester
  possible. En production, les candidates ne sont pas appliquées : aucun accord de ce type n'existe.
- L'e-mail n'a pas changé : accepter avec le texte attesté, puis retirer. C'est vérifié par un essai.
- Ouvrir WhatsApp demandera une décision écrite, puis le changement de cette ligne et de son essai.
- Le HTML (`outils/generateur/pages/mon-compte.main.html` et les 4 pages générées) n'est pas modifié :
  tous les blocs y sont déjà cachés d'office et c'est le script qui les montre.

**Application mobile** : `TERMINÉ ET VÉRIFIÉ`. Il n'y a rien à masquer (section 1).

**Ce qui n'a pas été touché** : les clés et réglages WhatsApp, les campagnes, les candidates, les
accords enregistrés.

**Point pour l'avis juridique.** `confidentialite.html` (section « Offres et nouvelles par e-mail et
WhatsApp ») décrit encore l'accord WhatsApp et le STOP. Le texte est juste pour un canal à venir. Il n'a
pas été modifié, parce qu'il relève de l'avis juridique (décision J).

## 6. Essais exécutés dans cette session

Bases PostgreSQL jetables (`pgserver` 0.1.4, Python 3.12, utilisateur système non `root`), données
synthétiques, aucun réseau vers un fournisseur.

| Banc | Résultat exact |
|---|---|
| `essai-communication-center.py`, `main` + #130 (référence, avant tout changement) | `Résultat : 770/770 vérifications réussies.` |
| `essai-communication-center.py`, avec l'essai « e-mail seul » ajouté | `Résultat : 772/772 vérifications réussies.` (770 + l'essai joué sur les deux bases) |
| `essai-communication-concurrence.py` | `Résultat : 27/27 vérifications réussies.` |
| `essai-communication-complements.py` | `Résultat : 55/55 vérifications réussies.` |
| `essai-communication-non-regression.py` (candidates appliquées, essais de mise à niveau rejoués) | `accuses` 36/36, `suivi-courriels` 49/49, `programmes` 374/374 : « réussi » pour les trois |
| `essai-permissions.py` (matrice des rôles, base et copie démo) | `114 vérifications, 114 réussies.` |
| `node --test` : `essai-communication-edge.mjs`, `-campagnes.mjs`, `-interface.mjs`, `-ecrans.mjs` | `tests 49, pass 49, fail 0` (44 avant : 5 essais ajoutés) |
| Contre-épreuve : `whatsapp: true` dans `offres.js` | `essai-communication-ecrans.mjs` échoue (« WhatsApp fermé : aucun accord… »), comme attendu ; puis le fichier est remis |
| `offres.js` analysé en ECMAScript 5 (`acorn --ecma5`) | sans erreur |

**Incident d'environnement (sans lien avec le code).** Lancé en `root`, `pgserver` perd l'accès à
`$libdir/plpgsql` après la création du premier cluster : premier lancement arrêté après 47 vérifications.
Relancé avec un utilisateur non `root`, comme sur la CI, il passe.

## 7. Travail de cette session

| Fichier | Changement |
|---|---|
| `assets/js/offres.js` | WhatsApp fermé dans « Mon compte » ; désinscription réessayée après un délai de verrou |
| `outils/essais-services/essai-communication-ecrans.mjs` | 5 essais : WhatsApp fermé, accord actif retirable, e-mail inchangé, texte non demandé, reprise de la désinscription |
| `outils/essais-services/essai-communication-center.py` | 1 essai : sans clé Meta, une campagne WhatsApp ne transmet rien |
| `docs/communication-center/COMMUNICATION_CENTER_FEUILLE_DE_ROUTE.md`, `README.md` | lignes mises à jour |
| Ce document | nouveau |

**Aucune migration modifiée.** Les candidates 001 à 012 et la version figée pour la revue
(`2f23717`) restent intactes.

## 8. Blocages et actions de la CEO

| Action | Ce que fait la CEO | Vérification ensuite | Statut |
|---|---|---|---|
| Restauration A3b | Ajouter le secret d'environnement `ESSAI_HEBERGE_DB_URL` dans GitHub (Settings → Environments → production), avec l'adresse « Session pooler » du projet d'essai. Puis autoriser le lancement et l'approuver (Review deployments) | Le workflow passe le contrôle des secrets, restaure, revide le projet et écrit la durée. Mise à jour de `backup.md` et de la ligne A3b de `go-no-go.md` | BLOQUÉ |
| Destination B (Google Drive) | Créer un client OAuth propre et mettre à jour `SAUVEGARDE_RCLONE_CONFIG` | La prochaine sauvegarde quotidienne écrit et relit sur B | BLOQUÉ |
| Anciennes clés Backblaze `goship-github-base`, `github-sauvegarde-base-2` | Les supprimer dans la console B2, **sans toucher** `ApplicationKey` | La sauvegarde suivante reste verte | EN ATTENTE |
| Poivre synthétique dans le coffre du projet d'essai | Autoriser son retrait avant toute nouvelle répétition | La répétition repart d'un coffre propre | EN ATTENTE |
| Gérant et planification | Décider si le gérant doit pouvoir activer lui-même la planification (section 1, point 2) | Changement de permission, puis essais | EN ATTENTE |
| Fusion de la PR de cette session | Accord écrit | CI verte | EN ATTENTE |

Aucun agent ne crée, ne modifie, ne supprime ni ne demande de clé.

## 9. Conditions avant la production

1. La revue humaine indépendante (version figée `2f23717…`, étiquette `revue-communication-2026-12-09`).
2. L'avis juridique avant le premier envoi marketing (D2, mots d'arrêt, conservation, texte de
   `confidentialite.html`).
3. La décision C4 : même compte Brevo ou compte commercial séparé.
4. Le choix et la validation du domaine d'envoi marketing (SPF, DKIM, DMARC).
5. La décision F-02 (`lock_timeout`) avec le spécialiste.
6. Une autorisation écrite de la CEO qui nomme la cible, la fenêtre et le retour arrière (C14 de
   `go-no-go.md`).

## 10. Non autorisé, et non fait

Rien de ce qui suit n'a été fait :
- mise en production ;
- application d'une candidate en préproduction ou en production ;
- envoi marketing réel ;
- activation de WhatsApp ;
- tout contact avec un fournisseur (Brevo, Meta, Expo) ;
- toute opération sur une clé ;
- toute action sur la facturation ;
- toute opération destructrice ;
- toute restauration de production ;
- tout changement des réglages publics de l'assistant ;
- toute fusion.

L'application mobile a seulement été lue.
