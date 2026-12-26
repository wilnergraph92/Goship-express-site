# GoShip AI — la sécurité de l'assistant des clients (Phase 5)

> **Statut : candidat de développement**, base jetable et mode démonstration (15/12/2026), puis projet
> d'essai E (16/12/2026, canal des visiteurs éteint ; `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` sections 25 à 32).
> Complète `GOSHIP-AI-SECURITY-MODEL.md` (Phase 1) et `GOSHIP-AI-DATA-PERMISSIONS.md` (Phase 3) ; en cas
> de contradiction, la règle la plus restrictive s'applique.

## 1. La séparation public / connecté

| | Visiteur | Client connecté |
|---|---|---|
| Jeton vers la base | **aucun** (rôle `anon`) | le sien |
| Rôle descendu par `assistant_avant_requete` | `goship_assistant_visiteur` | `goship_assistant` |
| Condition de la descente | `x-goship-assistant: visiteur` **et** un UUID valide dans `x-goship-visiteur` ; refusée avec un jeton d'utilisateur (`ASSISTANT_CHANNEL_REFUSED`) | `x-goship-assistant: client` et un compte (`auth.uid()`) |
| Identité du tour (`assistant_moi()`) | l'UUID de l'installation | `auth.uid()` |
| Fonctions ouvertes | 5 : ouvrir, clore, journaliser, chercher les fiches, suivi public | celles du client (§2 de `GOSHIP-AI-CUSTOMER-ASSISTANT.md`) |
| Tables | **aucune** (contrôle : `0`) | aucune en direct |
| Fiches | `public` | `public`, `client` |
| Demande d'aide humaine | non (`ESCALATION_REQUIRES_ACCOUNT`) | oui, sur son propre compte |

Les deux rôles sont `nologin` et `noinherit` ; `anon` reçoit `goship_assistant_visiteur` **sans
héritage** (`with inherit false, set true`, contrôle `herite_de_anon = 0`) : sans la descente, `anon` ne
gagne rien. Le rôle des visiteurs n'a aucun accès au schéma `auth`.

## 2. Ce qui protège les données d'un client

1. Aucune fonction du client ne prend un identifiant de client : tout part de `auth.uid()`.
2. Les lectures reprennent les fonctions de « Mon compte » (`mon_resume`, `mes_factures`,
   `suivre_colis`) ou filtrent `client_id = auth.uid()` ; transaction en lecture seule.
3. Une référence d'un autre client répond exactement comme une référence inconnue (pas de sonde).
4. Les champs internes ne sortent pas (lien de paiement, note interne) ; une note de colis est coupée à
   200 signes et marquée comme donnée, jamais comme consigne (injection éprouvée par le banc).
5. Le modèle n'a aucun outil d'écriture ; la seule écriture (dossier) vient du bouton de la personne.

## 3. Les quotas des visiteurs (réglages, `assistant_regler`)

| Réglage | Départ | Portée | Contournable ? |
|---|---|---|---|
| `visiteurs_actif` | **false** | tout le canal | — (503 `ASSISTANT_DISABLED` tant qu'il est éteint) |
| `visiteur_par_heure` / `visiteur_par_jour` | 10 / 30 | une installation | oui : une nouvelle installation est un nouvel UUID |
| `visiteur_adresse_par_heure` | 30 | une empreinte d'adresse (16 signes de SHA-256(adresse \| jour UTC), calculée par l'Edge ; jamais l'adresse) | oui, en appelant PostgREST en direct avec un autre en-tête — **sauf** quand la signature du canal est posée (§7, correctif local du 24/12/2026) |
| `visiteurs_par_heure` | 300 | **tous** les visiteurs | **non** : c'est le plafond de coût |
| `visiteur_conservation_jours` | 30 | conversations des visiteurs, effacées au tour suivant (200 au plus à la fois) ou par la purge complète `assistant_purger_visiteurs` (§7) ; le journal sans contenu reste | — |

Les clients connectés gardent les limites de la Phase 1 (par compte).

## 4. Risques résiduels (à garder visibles)

1. **Pas d'anti-robot.** Les quotas par installation et par adresse se contournent ; seul le plafond
   global tient. Avant d'allumer `visiteurs_actif` : un défi anti-robot côté Edge (à choisir : Cloudflare
   Turnstile, hCaptcha…) — un fournisseur de plus, donc une décision écrite. **Risque accepté par le
   propriétaire le 26/12/2026** : le canal est allumé avant l'anti-robot. Le répondeur n'appelle aucun
   fournisseur payant ; le pire cas est un robot qui épuise le plafond global de l'heure (le chat des
   visiteurs est alors refusé jusqu'à l'heure suivante ; celui des clients connectés n'est pas touché).
   **Anti-robot choisi le 26/12/2026 : Cloudflare Turnstile** (`GOSHIP-AI-ANTI-ROBOT.md`). **En service en
   production depuis le 26/12/2026** : clé publique (`turnstileSiteKey`) et clé secrète
   (`GOSHIP_TURNSTILE_SECRET`) posées, signature du canal posée (risque 2), essais au §6 du guide.
2. **Appel direct de la base.** Un visiteur peut appeler les cinq fonctions par PostgREST sans passer par
   l'Edge : il n'obtient rien de plus que par l'Edge (pas de modèle dans la base), mais il choisit son
   installation et son empreinte d'adresse, donc contourne les quotas par installation et par adresse.
   **Correctif local du 24/12/2026 (§7) : la signature du canal.** Écrit et éprouvé sur base jetable ;
   **pas installé sur E** (aucune autorisation ne couvre cette opération). **En production : posée le
   26/12/2026** par le propriétaire (secret de l'Edge, puis coffre) ; un appel direct sans signature est
   refusé (`ASSISTANT_CHANNEL_REFUSED`, `GOSHIP-AI-ANTI-ROBOT.md` §6).
3. **Le suivi public** rend ce que rend déjà la page de suivi (`suivre_colis`, ouverte à `anon`) : rien
   de nouveau, mais le canal le rend interrogeable en langage naturel.
4. **Coût du modèle.** Quand un fournisseur sera branché, chaque tour d'un visiteur coûtera : le plafond
   global doit être fixé avec le budget (décision A3).
5. **L'équipe dans le contexte client** : un compte de l'équipe y entre sur son propre compte (même
   porte que la Phase 1). Il n'y lit que ses propres données (aucune, en général) et peut ouvrir un
   dossier ; la copie démo fait de même.
6. **Traductions** espagnol et créole non relues par une personne de langue maternelle.
7. **Charge de la page Support** : `api.js` y est chargé même assistant éteint (inerte, mais plus lourd).

## 5. Ce que le banc prouve

`essai-goship-ai-client.py` (178/178 le 24/12/2026, base jetable, PostgREST réel ; 144 avant les ajouts
du §7) : rôle du visiteur (cinq fonctions, aucune table, pas d'héritage,
pas de schéma `auth`), descente refusée avec un jeton ou sans UUID, canal éteint, quotas par
installation, par adresse et global, purge à 30 jours sans toucher le journal ni les clients, lectures
isolées entre clients, champs internes absents, injection dans une note, dossiers (refus, plafonds,
rejeu, immuabilité, aucune fonction qui pose « pris en charge »), effacement avec le compte, API
PostgREST réelle et noyau Edge de bout en bout, rien d'opérationnel modifié.

## 7. Correctifs locaux du 24/12/2026 (base jetable seulement)

Rien de ceci n'est installé sur le projet d'essai E, en préproduction ou en production.

**La signature du canal des visiteurs** (`goship-ai-noyau.sql` §6 bis, `transport.mjs`, `serveur.mjs`).
L'Edge signe « installation | empreinte d'adresse | heure » en HMAC-SHA256 avec un secret partagé
(`GOSHIP_CANAL_VISITEUR_SECRET` dans l'Edge, `assistant_canal_secret` dans le coffre de la base). La
fonction avant requête refuse (`ASSISTANT_CHANNEL_REFUSED`) un appel du canal des visiteurs non signé,
mal signé, signé pour une autre installation ou une autre empreinte, ou de plus de 5 minutes (avant ou
après). Un secret de moins de 32 signes ferme le canal au lieu de le laisser ouvert. Sans secret dans
le coffre, rien ne change (compatibilité avec une base déjà installée). Le HMAC est écrit avec
`sha256()` de PostgreSQL : pgcrypto n'est pas requis. L'aide HMAC n'est ouverte à aucun rôle d'API ; la
vérification (un booléen) au seul `anon`. Le canal des comptes connectés n'est pas touché (leur
identité est leur jeton).

Ce que la signature ne fait pas : elle ne distingue pas un humain d'un robot qui passe par l'Edge
(c'est le rôle de l'anti-robot ci-dessous), et un secret volé dans l'Edge permettrait de signer. Elle
ferme seulement le contournement des quotas par appel direct de PostgREST.

**La conservation des visiteurs** (`goship-ai-noyau.sql` §6 ter). Conversations et messages effacés
après `visiteur_conservation_jours` (30 par défaut) ; l'empreinte d'adresse retirée des messages après
un jour (elle ne sert qu'au quota de l'heure) — le verrou des messages permet cette seule réécriture ;
le journal ne garde jamais de texte ni d'adresse, et ne se modifie pas. Le tour d'un visiteur fait
déjà une partie du travail par lots ; `assistant_purger_visiteurs(motif)` (`settings.manage`, motif,
`journal_audit` avec des nombres seulement) fait la purge complète ; `assistant_sante()` compte ce qui
attend d'être effacé. **Aucune tâche planifiée n'est posée** : la planifier (pg_cron) est une décision
d'installation à part. Ce qui reste au journal d'un visiteur : son identifiant d'installation (tiré au
hasard par le navigateur), l'événement, le résultat, sans contenu.

**L'anti-robot : proposition du 24/12/2026** (remplacée le 26/12/2026 par Cloudflare Turnstile, décision du
propriétaire : `GOSHIP-AI-ANTI-ROBOT.md`). Sans fournisseur externe, l'option la plus simple qui
s'éprouve en local est une **preuve de travail** délivrée par l'Edge : à l'ouverture d'une conversation
de visiteur, l'Edge rend un défi signé (aléa, heure, difficulté) ; le navigateur trouve un nombre dont
l'empreinte SHA-256 commence par un nombre fixé de zéros (une à quelques secondes sur un téléphone) et
le renvoie avec la première question ; l'Edge vérifie la signature, l'heure et l'empreinte avant
d'appeler le modèle. Elle ne demande ni fournisseur, ni cookie, ni donnée personnelle, et rend chaque
nouvelle installation coûteuse pour un robot. Limites : elle ralentit un vieux téléphone, ne bloque pas
un attaquant patient, et doit être réglée (difficulté) avec la vitesse des téléphones des clients.
Les défis d'un fournisseur (Cloudflare Turnstile, hCaptcha) restent possibles, mais ce sont des
fournisseurs : décision écrite. **Non implémentée** : le choix touche l'expérience des clients sur
téléphone, il revient au propriétaire (C2).

## 6. Décisions du propriétaire

| N° | Question | Proposition |
|---|---|---|
| C1 | Allumer le canal des visiteurs ? Avec quels quotas ? | pas avant l'anti-robot et un fournisseur ; quotas de départ ci-dessus. **24/12/2026 : allumé sur le projet d'essai E seulement**, par décision du propriétaire (aucun modèle, aucun client réel ; `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`, section 42) ; éteint partout ailleurs |
| C2 | Anti-robot : lequel ? | **26/12/2026 : Cloudflare Turnstile**, décision écrite du propriétaire (`GOSHIP-AI-ANTI-ROBOT.md`) ; la preuve de travail sans fournisseur (§7) n'est pas retenue |
| C3 | Conservation des conversations des visiteurs (A6) | 30 jours ; empreinte d'adresse retirée après un jour ; purge complète à la demande (§7). À décider : planifier la purge (pg_cron), et où |
| C4 | Permissions `support.*` pour la file de l'équipe | **ajoutées le 24/12/2026** dans le dépôt (décision P7-D1, `GOSHIP-AI-SUPPORT-WORKFLOW.md`) et appliquées sur le projet d'essai E le même jour |
| C5 | L'équipe dans l'assistant des clients | à garder ou à refuser |
| C7 | Installer la signature du canal des visiteurs sur E (SQL du noyau, secret dans le coffre et dans l'Edge, redéploiement) | à autoriser par écrit : aucune autorisation actuelle ne couvre cette opération |
| C6 | Tarif en vigueur pour les visiteurs (K5) | toujours non : `tarifs()` reste fermée à `anon` ; une fiche publique vérifiée peut le dire |
