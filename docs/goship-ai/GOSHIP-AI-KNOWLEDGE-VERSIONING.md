# GoShip AI — Changements, propositions et versions dans la base (Phase 6, incréments 2 et 3)

> **Statut : candidat de développement, fait le 16/12/2026 sur base jetable et CI seulement.**
> Autorisation du propriétaire : « Continuer la Phase 6 », dans le périmètre de la feuille de route
> (CI et bases jetables). Le fichier `outils/goship-ai/sql/goship-ai-synchro.sql` n'est installé **ni sur
> le projet d'essai E, ni en préproduction, ni en production** : chacun demande une autorisation écrite
> qui nomme l'environnement. Plan : `GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md` §9.2 (étapes 3, 4 et 7) et §10.1.

## 1. Ce que l'incrément 2 ajoute

L'incrément 1 détectait un changement du code et préparait des propositions **dans le rapport du job de la
CI** seulement (`GOSHIP-AI-CHANGE-DETECTION.md`). L'incrément 2 leur donne une **trace dans la base** :

| Objet | Rôle |
|---|---|
| `connaissances_changements` | un changement noté : origine (pull request, poussée, manuel, essai), références avant et après, version du moteur, catalogue comparé ou non, liste des changements (catégorie, genre, référence, nature : **jamais un contenu de code**). **Immuable**. |
| `connaissances_propositions` | une proposition par fiche, par module de formation, ou par règle métier dont aucune fiche ne parle : classe, décision requise, causes, passages à relire, version de la fiche au moment du constat. Son **contenu est immuable** ; seul son état avance, une fois. |
| rôle `goship_connaissances_synchro` | né sans connexion ; **un seul droit** : `connaissances_noter_changement`. Il ne lit aucune table, n'importe aucune fiche. |
| `connaissances_noter_changement(lot)` | la seule fonction du rôle : vérifie le lot clé par clé, note le changement et ses propositions, rend ce qu'elle ne connaît pas (`hors_base`). |
| `connaissances_synchro(etat, limite)` | lecture de l'équipe (porte provisoire « voir ») : derniers changements, propositions d'un état, décisions requises d'abord. |
| `connaissance_proposition_traiter(proposition, action, version, motif, reference_decision)` | l'équipe ferme une proposition (porte provisoire « rédiger ») : `traitee` ou `sans_suite`. |

Le lot vient du moteur : `python3 outils/goship-ai/synchro.py detecter --avant REF --lot F.json --origine
pull_request|push|manuel|essai [--reference TEXTE]` l'écrit dans un fichier ; **le moteur ne l'envoie à aucune
base** (il n'a ni pilote PostgreSQL ni `psql`). Seul le banc le note, sur une base jetable. L'envoi vers un
projet Supabase est l'incrément 3, éteint par défaut et sur autorisation nommée.

## 2. Les états d'une proposition

```
ouverte ──► traitee      (une version qui y répond, créée après le constat)
        └─► sans_suite   (rien à changer ; motif obligatoire)
```

| Cible | « traitee » demande | « sans_suite » demande |
|---|---|---|
| fiche | une version **de cette fiche et de cette langue**, créée après le constat, non refusée | un motif (5 caractères au moins) |
| module de formation | une version **de ce module et de cette langue**, importée après le constat, non retirée | un motif |
| règle sans fiche | une version de **n'importe quelle** fiche (la fiche à écrire), créée après le constat | un motif |
| **décision requise** (règle métier) | en plus : la version porte `decision_requise` (elle ne s'approuvera qu'avec la référence de la décision écrite du propriétaire) ; pour un module, la référence est demandée ici | en plus : la **référence de la décision écrite** du propriétaire |

Une référence de décision est un identifiant simple (lettres sans accent, chiffres, `_ . / # : -`, espaces ;
5 à 200 caractères), le même format que pour l'approbation d'une fiche : par exemple
`DECISION-PROPRIETAIRE-2026-12-16`.

**Traiter une proposition ne publie rien** : la version désignée garde son statut (souvent `DRAFT`) et suit
le chemin ordinaire (soumission, contrôles automatiques, approbation par la personne habilitée,
`GOSHIP-AI-KNOWLEDGE-GOVERNANCE.md`). Aucune fonction de ce fichier n'écrit dans `connaissances_versions`
ni dans `formation_modules`.

## 3. Les règles que la base tient

| Règle | Où |
|---|---|
| Une règle métier parmi les causes pose `decision_requise`, même si le lot dit le contraire (la base ne laisse pas le moteur l'oublier) | `connaissances_noter_changement` et contrainte de la table |
| Le lot n'accepte que ses clés ; un `statut`, une clé inconnue, un caractère de contrôle, une origine inconnue sont refusés (`INVALID_BATCH`) | `connaissances_noter_changement` |
| Le même lot noté deux fois rend le même changement (`deja`) : la CI peut rejouer un job | empreinte SHA-256 du lot, unique |
| Une fiche ou un module absent de cette base n'est pas créé : rendu dans `hors_base` | `connaissances_noter_changement` |
| Un changement noté ne se modifie, ne s'efface ni ne se vide, même depuis le SQL Editor | déclencheurs `synchro_immuable` (`KNOWLEDGE_RECORD_LOCKED`) |
| Le contenu d'une proposition ne change jamais ; son état ne change que par la fonction de l'équipe, une seule fois | déclencheur `synchro_proposition_transition` (`KNOWLEDGE_RECORD_LOCKED`, `INVALID_TRANSITION`) |
| La version qui répond est la bonne (fiche, langue, après le constat) | `VERSION_MISMATCH` |
| Une décision requise n'est jamais contournée | `DECISION_REQUIRED` |
| Un employé, un client, un visiteur ne lisent ni ne traitent rien | `PERMISSION_DENIED` (portes provisoires, décision K2) |
| Tables et compteurs fermés à tous les rôles d'API, `service_role` compris ; l'assistant n'y a aucun droit | `$fermer$`, contrôle du fichier |

Journal d'audit : `connaissance.changement` (sans contenu : comptes seulement) et `connaissance.proposition`
(état, cible, version, référence de décision).

## 4. Ce que l'incrément 3 ajoute (16/12/2026, « Finir la Phase 6 », base jetable et CI)

- **Contrôles automatiques avant de clore une proposition** : `connaissance_proposition_traiter(…, 'traitee',
  version)` rejoue `connaissance_controler` sur la version qui répond (donnée personnelle, donnée vivante
  recopiée, repères connus, audience, consigne, traduction ; une dépendance absente reste un avertissement). Un
  échec : `VALIDATION_FAILED`, avec les contrôles nommés dans la phrase ; la proposition reste ouverte et aucun
  verdict partiel n'est gardé. La version reste un brouillon : clore la proposition ne la publie pas.
- **Publication alignée, lue par l'équipe** : `connaissances_synchro` rend, pour chaque proposition, le statut de
  la version qui y répond (`version_reponse_statut`) et si la fiche est servie ICI (`servable_ici` : ses
  dépendances obligatoires présentes dans cet environnement). Une version VERIFIED n'est active que là où le code
  qu'elle décrit est installé (règle de la Phase 2, `connaissance_servable`, inchangée).
- **Non-régression de la recherche** : `essai-goship-ai-synchro.py --recherche REF F.json` rejoue le jeu de
  questions de référence sur les fiches d'une référence Git, dans une base jetable où ses fiches non sensibles
  sont approuvées par des comptes d'essai ; `synchro.py --recherche-avant / --recherche-apres` dit les questions
  perdues, gagnées et les fuites (avertissements du job). Le relevé ne garde que des identifiants de fiches ;
  `config.js` n'est jamais extrait d'une référence.
- **Envoi au projet d'essai, écrit mais ÉTEINT** : `outils/goship-ai/noter_changement.py` et
  `.github/workflows/connaissances-envoi.yml`. Il ne part que si la variable `SYNCHRO_CONNAISSANCES` vaut « oui »
  (même lancé à la main), jamais sur une pull request, depuis l'environnement GitHub `goship-ai-essai` (secret
  `CONNAISSANCES_DB_URL`), avec le rôle `goship_connaissances_synchro` seulement (une adresse `postgres` est
  refusée), vers l'environnement « essai » seulement (`ENVIRONNEMENTS_PERMIS` ; la préproduction et la production
  demandent une autorisation écrite, puis une pull request). L'adresse n'est jamais affichée. Pour l'allumer,
  trois gestes du propriétaire, chacun sur autorisation écrite : installer `goship-ai-synchro.sql` sur E, ouvrir la
  connexion du rôle (`alter role goship_connaissances_synchro login password '…'`), poser le secret et la variable.

## 5. Ce qui n'est pas fait

- **Allumer l'envoi** (ci-dessus) : autorisation nommée.
- **Surveillance** (propositions ouvertes depuis N jours, fiches suspendues ou en conflit) et **retour
  arrière** éprouvé : incrément 4 (`GOSHIP-AI-ROLLBACK-PROCEDURE.md`, à écrire).
- **Écran de revue** dans le tableau de bord (décision K3) : sans lui, lire et traiter passent par les
  fonctions.
- **Rédaction par l'IA** d'un texte proposé : après la décision A3 (fournisseur), jamais approuvable sans
  relecture humaine.

## 6. Vérifications (16/12/2026)

`python3 outils/essais-services/essai-goship-ai-synchro.py` : **112/112** depuis l'incrément 3 (88 à l'incrément
2 ; l'incrément 3 ajoute les contrôles en E, l'envoi contre la base jetable, et la section F de la recherche), (sections A à D de l'incrément 1,
plus la section E sur une base jetable neuve : installation, rejouabilité, droits rôle par rôle, import des
fiches et des modules du dépôt, lot noté, rien d'autre écrit, aucune version publiée, décision jamais
baissée, lots refusés, règle sans fiche, cible hors de la base, immuabilité, lecture et traitement par
l'équipe, relance des autres fichiers de GoShip AI, ligne de commande `--lot`).

Détection de ce changement lui-même (`origin/main` → arbre de travail, catalogue comparé sur deux bases
jetables) : 45 changements, aucune fiche touchée, aucune décision requise.
