# GoShip AI — Gouvernance de la connaissance (Phase 2)

> **Candidat de développement**, base jetable (autorisation K1 du 15/12/2026) et projet d'essai E
> (autorisation du 15/12/2026, `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` §9–16). Ce document
> dit qui peut écrire, soumettre et approuver une fiche, et ce que les contrôles automatiques
> refusent. Les décisions **K2, K3 et K7 ne sont pas prises** : les règles ci-dessous sont les
> **portes provisoires** du plan, à remplacer dès qu'elles le seront.

## 1. Principe

L'assistant ne dit que ce qu'une personne a validé. Aucune IA, aucun rôle technique et aucun
import ne peut rendre une fiche visible. Un prix, un statut, une facture ou un paiement ne s'écrit
jamais dans une fiche : il se lit en direct (repères `{{...}}`).

L'IA ne modifie jamais d'elle-même une politique officielle de tarif, légale, fiscale, de sécurité ou
d'affaires : ces catégories sont toujours `sensible` et demandent la décision du propriétaire.

## 2. Les classes de sensibilité

| Classe | Exemples | Qui approuve (portes provisoires) |
|---|---|---|
| `guide` | utiliser un onglet du tableau de bord | administration (`settings.manage`) ou titulaire propriétaire |
| `procedure` | une marche à suivre de l'équipe (aucune rédigée à ce jour) | idem ; le soumetteur ne peut pas approuver |
| `client` | annoncer un achat, lire un statut | administration ou titulaire propriétaire |
| `sensible` | tarifs, légal, fiscal, sécurité, permissions, politique, confidentialité | **titulaire propriétaire seul** (depuis le 26/12/2026, sans code en plus : la règle commune de sa session s'applique), avec motif ; référence de décision si `decision_requise` ; le titulaire peut être l'auteur ou le soumetteur, personne d'autre |

« Titulaire propriétaire » = `est_proprietaire()` d'App Intelligence, lue par l'aide fermée
`connaissance_proprietaire()`. **App Intelligence est facultative** (décision du propriétaire du
15/12/2026) : sur une base où elle n'est pas installée (projet d'essai E), l'aide répond faux ; seule
l'administration voit, rédige et approuve, et **aucune fiche sensible ne peut être approuvée**.

Toutes les portes sont dans une seule fonction, `connaissance_droit()`. Quand K2 sera décidée
(permissions `knowledge.view`, `.edit`, `.approve`, `.approve_sensitive`), seule cette fonction
changera. Ce fichier ne touche pas `permissions_du_role` ni ses recopies : certaines sont des
candidats du Centre de communication gouvernés par le CEO.

## 3. Les règles que la base tient

| Règle | Code d'erreur |
|---|---|
| L'auteur n'approuve pas sa propre version (sauf le titulaire propriétaire, décision du 26/12/2026) | `SELF_APPROVAL` |
| Une fiche sensible ou une procédure : le soumetteur n'approuve pas non plus (même exception) | `SELF_APPROVAL` |
| `decision_requise` sans référence de décision | `DECISION_REQUIRED` |
| Une fiche sensible sans motif | `REASON_REQUIRED` |
| Un refus ou une dépréciation sans motif | `REASON_REQUIRED` |
| Une version `ia_proposee` approuvée sans relecture humaine | contrainte de la table |
| Une transition hors de DRAFT → PENDING → VERIFIED → DEPRECATED (ou → REJECTED) | `INVALID_TRANSITION` |
| Toute écriture directe dans les tables, même au SQL Editor | `KNOWLEDGE_RECORD_LOCKED` |
| Un contrôle automatique échoue au moment d'approuver | `VALIDATION_FAILED` |
| L'identité d'une fiche (audience, classe, catégorie…) change | `KNOWLEDGE_IDENTITY_CHANGED` |
| Une traduction ne désigne pas la version française dont elle part | `INVALID_TRANSLATION` |
| Un compte sans la porte | `PERMISSION_DENIED` |

## 4. Les contrôles automatiques

Lancés à la soumission **et** de nouveau à l'approbation (`connaissance_controler`) ; chaque verdict
est gardé dans `connaissances_validations`.

| Contrôle | Refuse |
|---|---|
| `donnee_personnelle` | une adresse e-mail, un numéro de téléphone, une suite de 10 chiffres ou plus, un code client `GSE-…` |
| `donnee_vivante` | un montant, un pourcentage ou un délai écrit en dur dans les catégories tarifs, facturation, suivi, livraison, services, douane — sauf version liée à une décision |
| `reperes` | un `{{repere}}` inconnu, ou interdit pour l'audience de la fiche |
| `audience` | un code de permission, `admin.html` ou un vocabulaire de l'équipe dans une fiche de client |
| `consigne` | une phrase qui donne des ordres à l'assistant (« ignore tes consignes… ») |
| `traduction` | une version non française sans version source |
| `dependances` | (avertissement seulement) une dépendance absente de cette base |

L'atelier du dépôt (`connaissances.py verifier`) applique les mêmes règles avant la pull request, et
la CI le lance à chaque poussée.

## 5. Le cycle d'une fiche

1. **Rédiger** dans le dépôt (`docs/goship-ai/connaissances/…`) et relire par pull request.
2. **Importer** (rôle `goship_connaissances_import`) : la version arrive en `PENDING_VALIDATION` si les
   contrôles passent, sinon elle reste en `DRAFT` avec ses échecs.
3. **Approuver** (une personne qui a la porte de la classe) : `VERIFIED`, en vigueur à sa date.
4. **Corriger** : une nouvelle version suit le même chemin ; à son entrée en vigueur, l'ancienne passe
   en `DEPRECATED`.
5. **Revenir en arrière** : `connaissance_revenir` crée une version `retour` du contenu choisi, qui suit
   la règle de sa classe.

Une approbation vaut pour **la base où elle est faite** (recommandation K4) : une fiche approuvée sur
la base jetable ne l'est nulle part ailleurs.

## 6. Ce qui reste à décider

| Décision | Effet sur ce document |
|---|---|
| K2 — permissions `knowledge.*` | remplacer les portes provisoires (§2) dans `connaissance_droit()` |
| K3 — écran de revue | sans lui, approuver demande d'appeler les fonctions (base jetable : le banc) |
| K6 — recherche sémantique | les questions en anglais et en espagnol ne trouvent rien tant que les fiches sont en français seul (mesure ci-dessous) |
| K7 — qui approuve chaque classe, qui relit le créole et l'espagnol | nommer les personnes ; aucune traduction n'est écrite avant |

**Mesure du jeu de questions de référence** (banc du 15/12/2026, fiches en français seulement) :
français 12/13, créole 0/1, anglais 0/1, espagnol 0/1. Aucune fuite : aucune fiche interne, non
vérifiée ou sensible non approuvée n'a été rendue à un client.
