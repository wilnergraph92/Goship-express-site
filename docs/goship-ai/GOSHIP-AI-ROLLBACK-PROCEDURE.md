# GoShip AI — Surveillance et retour arrière de la connaissance (Phase 6, incrément 4)

> **Statut : candidat de développement, fait le 16/12/2026 sur base jetable et CI seulement.**
> Autorisation du propriétaire : « Finir la Phase 6 » (incréments 3 et 4), dans le périmètre de la feuille
> de route. Rien de ce document n'a été fait sur le projet d'essai E, en préproduction ou en production.
> Chaque geste ci-dessous, hors d'une base jetable, demande une autorisation écrite qui nomme
> l'environnement. Plan : `GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md` §5.3, §9.2 (étape 9) et critères P6-4, P6-6.

## 1. Le principe

On ne supprime rien et on ne modifie rien sur place. Une version de fiche, une proposition, un
changement noté, un verdict, une ligne du journal : tout est immuable (déclencheurs, même depuis le SQL
Editor). Revenir en arrière, c'est **ajouter** : une nouvelle version qui reprend une ancienne, une
proposition close « sans suite » avec son motif, une connexion fermée. Le journal d'audit garde qui l'a
fait, quand et pourquoi.

## 2. Surveiller : `connaissances_surveillance(jours_proposition, jours_revue)`

Une lecture de l'équipe (`goship-ai-synchro.sql`, portes provisoires de `connaissance_droit` : l'administration
ou le propriétaire), sans écriture ni donnée de client. Seuils par défaut : 14 jours, 180 jours.

| Clé | Ce qu'elle signale | Que faire |
|---|---|---|
| `suspendues_ici` | une fiche vérifiée qui n'est **pas servie** dans cet environnement : une dépendance obligatoire y manque (`absentes`, ex. `fonction:public.supprimer_prealerte`) | §3.2 |
| `en_conflit` | une fiche servie alors qu'une proposition ouverte la concerne (le code dont elle parle a changé) ; `decision_requise` dit si une décision du propriétaire est attendue | relire la fiche ; répondre par une version (§3.1) ou « sans suite » |
| `propositions_anciennes` | une proposition ouverte depuis plus de `jours_proposition` | la traiter ou la clore « sans suite » avec un motif |
| `decisions_en_attente` | le nombre de propositions qui attendent une décision écrite du propriétaire | demander la décision |
| `soumises_en_attente` | une version soumise (`PENDING_VALIDATION`) qui attend une approbation depuis plus de `jours_proposition` | l'approuver ou la refuser (la classe décide qui) |
| `non_revues` | une version vérifiée en vigueur dont la dernière approbation a plus de `jours_revue` | la relire ; une nouvelle version si elle a vieilli |
| `a_regarder` | le total des listes ci-dessus | 0 = rien à faire |

`connaissances_sante()` (Phase 2) reste la lecture des comptes par statut et des traductions manquantes.
Une ligne de `controle-integrite.sql` pour les fiches suspendues est une **décision** du propriétaire
(plan §9.2, étape 9) : non faite.

## 3. Revenir en arrière

Les fonctions de l'équipe se lancent avec une session de l'équipe (l'API, comme le tableau de bord), jamais
depuis le SQL Editor sans session : elles lisent `auth.uid()` pour savoir qui agit. Tant que l'écran de
revue n'existe pas (décision K3), c'est la seule voie.

### 3.1 Une fiche vérifiée est fausse

1. `connaissance_revenir(fiche, langue, numero, motif)` : crée une **nouvelle** version qui reprend le texte
   de la version `numero` (vérifiée ou dépréciée), la soumet aussitôt ; motif obligatoire, journal
   `connaissance.retour`. La version fausse **reste servie** jusqu'à l'approbation du retour (pas de trou
   pour les clients).
2. Une **autre personne** l'approuve (`connaissance_approuver`) : l'auteur du retour ne peut pas
   (`SELF_APPROVAL`) ; une fiche sensible demande le propriétaire, sa double authentification, un motif et
   la référence d'une décision écrite. À l'approbation, la version fausse est dépréciée.
3. Sans bonne version antérieure : `connaissance_deprecier(version, motif)` retire la fiche ; l'assistant
   dit alors qu'il n'a pas l'information (jamais d'invention).

Éprouvé sur base jetable : v1 vérifiée → v2 répond à un changement, approuvée → retour à v1 : v3 soumise,
v2 servie en attendant, auteur refusé, approuvée par une autre personne → `1:DEPRECATED, 2:DEPRECATED,
3:VERIFIED`, texte de v3 = texte de v1, la recherche rend la fiche, tout au journal.

### 3.2 Une fiche est suspendue (le code a changé ou n'est pas installé ici)

La base s'en charge seule : la fiche n'est plus servie **dans cet environnement**, sans être dépréciée.
Deux sorties :
- le code revient (retour arrière du code, ou installation de la migration qui manquait) : la fiche est
  servie de nouveau, sans geste sur la connaissance ;
- le changement est voulu : une nouvelle version qui décrit le nouveau code (proposition du moteur,
  classe `suppression`), approuvée selon sa classe.

Éprouvé sur base jetable : une fonction renommée → fiche suspendue, `absentes` la nomme, la recherche ne
la rend plus, la version reste `VERIFIED` → fonction rétablie → servie de nouveau, `a_regarder` = 0.

### 3.3 Un lot du moteur était faux

Les changements notés ne s'effacent pas. Chaque proposition se ferme « sans suite » avec un motif
(`connaissance_proposition_traiter(id, 'sans_suite', null, motif[, référence])` ; une décision requise
demande la référence de la décision écrite du propriétaire). Le même lot renvoyé ne crée rien
(« déjà noté »).

### 3.4 L'envoi au projet d'essai se comporte mal (s'il a été allumé)

Dans l'ordre, chaque geste suffit à arrêter :
1. GitHub : retirer la variable `SYNCHRO_CONNAISSANCES` (ou la mettre à autre chose que « oui ») —
   plus aucun envoi ne part.
2. La base visée : `alter role goship_connaissances_synchro nologin;` (le propriétaire, SQL Editor) —
   le rôle ne se connecte plus (`BASE_CONNEXION_FERMEE`).
3. GitHub : supprimer le secret `CONNAISSANCES_DB_URL` de l'environnement `goship-ai-essai`, et changer
   le mot de passe du rôle si l'adresse a pu fuiter.
Ce qui a été noté reste (immuable) et se traite comme au §3.3.

### 3.5 Retirer la synchronisation d'une base (sur autorisation)

On ne supprime ni table ni donnée (règle des migrations du dépôt). Pour mettre la synchronisation hors
service dans une base où elle est installée : fermer la connexion du rôle (§3.4, 2), puis retirer les droits
d'exécution donnés à `authenticated` sur `connaissances_synchro`, `connaissance_proposition_traiter` et
`connaissances_surveillance`. Les tables restent fermées à tous ; relancer `goship-ai-synchro.sql` redonne
les droits. Aucune fiche, aucune version ne dépend de la synchronisation : la recherche de l'assistant ne
change pas.

## 4. Vérifier après un retour arrière

- `connaissances_surveillance()` : `a_regarder` revenu à ce qu'on attend, la fiche absente de
  `en_conflit` et de `suspendues_ici`.
- La question du jeu de référence qui concerne la fiche (`docs/goship-ai/connaissances/questions-reference.json`)
  rend la bonne fiche ; en CI, le job « Connaissances de GoShip AI » le refait avant / après à chaque
  pull request (non-régression, incrément 3).
- Le journal d'audit : `connaissance.retour`, `connaissance.approbation`, `connaissance.proposition`.

## 5. Ce qui est éprouvé, et ce qui ne l'est pas

| | État |
|---|---|
| Surveillance (toutes les clés, seuils, droits, aucune écriture) | banc `essai-goship-ai-synchro.py`, section G, base jetable |
| Retour arrière d'une fiche (§3.1) | section G ; et la Phase 2 (`essai-goship-ai-connaissances.py`, section D) |
| Suspension et retour du code (§3.2) | section G ; et la Phase 2 (dépendances) |
| Lot faux fermé « sans suite » (§3.3) | section E |
| Arrêt de l'envoi (§3.4) : rôle sans connexion → rien noté | section E (l'envoi n'a jamais été allumé) |
| Retrait des droits (§3.5) | **non éprouvé** (geste sur autorisation, jamais fait) |
| Tout geste sur E, en préproduction ou en production | **non fait** |
