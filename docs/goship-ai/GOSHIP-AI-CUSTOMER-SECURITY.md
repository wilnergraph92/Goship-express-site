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
| `visiteur_adresse_par_heure` | 30 | une empreinte d'adresse (16 signes de SHA-256(adresse \| jour UTC), calculée par l'Edge ; jamais l'adresse) | oui, en appelant PostgREST en direct avec un autre en-tête |
| `visiteurs_par_heure` | 300 | **tous** les visiteurs | **non** : c'est le plafond de coût |
| `visiteur_conservation_jours` | 30 | conversations des visiteurs, effacées au tour suivant (200 au plus à la fois) ; le journal sans contenu reste | — |

Les clients connectés gardent les limites de la Phase 1 (par compte).

## 4. Risques résiduels (à garder visibles)

1. **Pas d'anti-robot.** Les quotas par installation et par adresse se contournent ; seul le plafond
   global tient. Avant d'allumer `visiteurs_actif` : un défi anti-robot côté Edge (à choisir : Cloudflare
   Turnstile, hCaptcha…) — un fournisseur de plus, donc une décision écrite.
2. **Appel direct de la base.** Un visiteur peut appeler les cinq fonctions par PostgREST sans passer par
   l'Edge : il n'obtient rien de plus que par l'Edge (pas de modèle dans la base), mais il choisit son
   empreinte d'adresse.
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

`essai-goship-ai-client.py` (144/144) : rôle du visiteur (cinq fonctions, aucune table, pas d'héritage,
pas de schéma `auth`), descente refusée avec un jeton ou sans UUID, canal éteint, quotas par
installation, par adresse et global, purge à 30 jours sans toucher le journal ni les clients, lectures
isolées entre clients, champs internes absents, injection dans une note, dossiers (refus, plafonds,
rejeu, immuabilité, aucune fonction qui pose « pris en charge »), effacement avec le compte, API
PostgREST réelle et noyau Edge de bout en bout, rien d'opérationnel modifié.

## 6. Décisions du propriétaire

| N° | Question | Proposition |
|---|---|---|
| C1 | Allumer le canal des visiteurs ? Avec quels quotas ? | pas avant l'anti-robot et un fournisseur ; quotas de départ ci-dessus. **24/12/2026 : allumé sur le projet d'essai E seulement**, par décision du propriétaire (aucun modèle, aucun client réel ; `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`, section 42) ; éteint partout ailleurs |
| C2 | Anti-robot : lequel ? | à choisir (fournisseur externe : décision écrite) |
| C3 | Conservation des conversations des visiteurs (A6) | 30 jours |
| C4 | Permissions `support.*` pour la file de l'équipe | **ajoutées le 24/12/2026** dans le dépôt (décision P7-D1, `GOSHIP-AI-SUPPORT-WORKFLOW.md`) et appliquées sur le projet d'essai E le même jour |
| C5 | L'équipe dans l'assistant des clients | à garder ou à refuser |
| C6 | Tarif en vigueur pour les visiteurs (K5) | toujours non : `tarifs()` reste fermée à `anon` ; une fiche publique vérifiée peut le dire |
