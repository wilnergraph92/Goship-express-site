# GoShip AI — Rapport complet de la Phase 2

> Rapport de synthèse rédigé le 15/12/2026 à la demande du propriétaire. Il résume ce qui a été fait,
> prouvé, décidé et laissé ouvert pendant la Phase 2 (base de connaissances vivante et gouvernée),
> d'après les documents de `docs/goship-ai/`, les bancs d'essai, les essais sur le projet d'essai et
> l'historique Git. Les détails restent dans les documents cités ; en cas d'écart, ces documents et le
> code font foi. Rapport précédent : `GOSHIP-AI-RAPPORT-PHASES-0-1.md`.

---

## Sommaire

1. Résumé pour la direction
2. Chronologie et autorisations
3. Ce que la Phase 2 devait faire
4. Ce qui a été construit
5. La gouvernance : qui peut quoi
6. La recherche gouvernée et les faits vivants
7. Les premières fiches et le jeu de questions
8. Preuves sur base jetable : ce que le banc vérifie
9. Essais sur le projet Supabase d'essai (E)
10. App Intelligence rendue facultative
11. Critères d'acceptation P2-1 à P2-10
12. Ce qui reste en place, et comment le retirer
13. Risques résiduels et constats ouverts
14. Décisions attendues avant la suite
15. Index des documents et des fichiers

---

## 1. Résumé pour la direction

- **La Phase 2 est construite, éprouvée et fusionnée** (PR 108 sur base jetable, PR 109 sur le projet
  d'essai). GoShip AI dispose d'une **base de connaissances gouvernée** : l'assistant ne peut citer
  qu'une fiche qu'**une personne** a validée, à son public seulement, avec sa source et sa date.
- **Aucune IA, aucun rôle technique, aucun import ne peut rendre une fiche visible.** Le dépôt propose
  des fiches ; seule une personne habilitée les approuve, dans la base.
- **Les prix ne s'écrivent jamais dans une fiche.** Une fiche dit `{{tarif_par_livre}}` ; la base
  le remplace au moment de la question par la valeur en vigueur (`tarifs()`, promotion comprise),
  avec sa source et l'heure de lecture.
- **Un client ne voit jamais une fiche interne**, ni par l'assistant, ni par un appel direct, ni avec
  un en-tête falsifié. Une fiche interne exige la permission de son module.
- **Preuves** : 179/179 vérifications sur base jetable ; sur le projet d'essai, essais SQL conformes,
  16/16 par la vraie API, fonction Edge et noyau vérifiés. Les 148 + 24 vérifications de la Phase 1
  restent vertes.
- **Rien n'a touché la préproduction ni la production. Aucun fournisseur d'IA n'a été contacté.
  Aucune donnée opérationnelle n'a bougé.**
- **Vos 5 fiches sont rédigées et en attente de votre validation** (sur le projet d'essai, elles sont
  importées mais pas approuvées).
- **Limites actuelles** : fiches en français seulement (une question en créole, anglais ou espagnol ne
  trouve rien aujourd'hui) ; pas d'écran de revue (on approuve par les fonctions de la base) ;
  permissions définitives non décidées (portes provisoires).

---

## 2. Chronologie et autorisations

Toutes les dates sont du 15/12/2026 (heure UTC).

| Étape | Autorisation écrite du propriétaire | Résultat |
|---|---|---|
| Exigence | Long message sur la « base de connaissances vivante » et le moteur de synchronisation ; « Do not begin Phase 2 implementation until the project owner has reviewed and explicitly authorized the updated plan. » | plan `GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md`, critères P2-1 à P2-10, décisions K1 à K8 ; PR 107 |
| Fusion du plan | « oui, fusionne la PR 107 » | fusion `bc6691a` |
| Phase 2 (K1) | « j'autorise la phase 2 sur base jetable » | SQL, atelier du dépôt, 5 fiches, jeu de questions, banc, CI ; commit `c73eac7` ; PR 108 (CI 55/55 verte) |
| Reprise | « … elle a été réinitialisée. Veuillez continuer là où vous vous êtes arrêté. » | travail repris sans perte |
| Fusion Phase 2 | « Oui » | fusion `d4b7481` à 14:36 |
| Phase 2 sur E | « j'autorise la phase 2 sur le projet d'essai » | blocage trouvé : App Intelligence absente de E (section 10) |
| Décision | « Adapter la Phase 2 (Recommandé) » | App Intelligence facultative ; installation et essais sur E ; commit `bfa20be` ; PR 109 |
| Fusion | « oui, fusionne la PR 109 », puis « fusionne la PR 109 sans attendre la sauvegarde macOS » | CI 54/55 (la sauvegarde macOS n'a jamais trouvé de machine, sans lien avec la PR) ; fusion `6fc0597` à 17:27 |

Chaque étape a eu sa propre autorisation. Aucune n'a été étendue à la suivante.

---

## 3. Ce que la Phase 2 devait faire

L'exigence : un assistant qui **ne dit que ce qui est vrai aujourd'hui**, qui distingue strictement ce
qu'un client peut lire de ce qui est réservé à l'équipe, et dont le savoir **suit le système** au lieu
d'être figé dans un texte. La Phase 2 en pose la fondation (la connaissance gouvernée) ; la détection
automatique des changements du code est la Phase 6 (décision K8 : l'avancer, détection seule).

Principes retenus par le plan, tous tenus :

- la base fait foi : un statut ne se déclare pas dans un fichier ;
- une personne approuve, jamais une IA ni un rôle technique ;
- une version ne se modifie ni ne s'efface ; on en crée une nouvelle ;
- un chiffre vivant (prix, statut, facture, paiement) se lit en direct, jamais dans une fiche ;
- une approbation vaut pour **la base où elle est faite** (K4) ;
- la Phase 1 est réutilisée telle quelle : même outil `rechercher_connaissances`, même fonction de
  recherche (sa liste cesse d'être vide), aucun droit de plus pour l'assistant.

---

## 4. Ce qui a été construit

| Élément | Fichier | Taille | Rôle |
|---|---|---|---|
| Schéma et gouvernance | `outils/goship-ai/sql/goship-ai-connaissances.sql` | 1 554 lignes, 28 fonctions | six tables fermées, machine à états, fonctions de l'équipe, import, recherche |
| Atelier du dépôt | `outils/goship-ai/connaissances.py` | 340 lignes | `verifier` (mêmes contrôles que la base), `lot` (lot d'import JSON) |
| Fiches | `docs/goship-ai/connaissances/` | 5 fiches + 16 questions | propositions à valider |
| Banc | `outils/essais-services/essai-goship-ai-connaissances.py` | 865 lignes, 179 vérifications | base jetable + vraie API PostgREST |
| Noyau Edge | `outils/goship-ai/supabase/functions/_shared/noyau.mjs` | — | les sources de la réponse portent la langue, le repli et la date de vérification |
| CI | `.github/workflows/essais.yml` | — | job `goship-ai-connaissances` ; `connaissances.py verifier` à chaque poussée |
| Documentation | `GOSHIP-AI-KNOWLEDGE-ARCHITECTURE.md`, `-GOVERNANCE.md`, `-INVENTORY.md`, `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` §9–16 | — | conception, règles, fiches, essais sur E |

PR 108 : 21 fichiers, 3 258 lignes ajoutées. PR 109 : 10 fichiers, 233 lignes ajoutées.

**Les six tables** (RLS activé, aucune règle, aucun droit direct pour personne : on n'y entre que par
les fonctions) :

| Table | Contenu |
|---|---|
| `connaissances_sources` | type de source et **rang** (1 décision du propriétaire, 2 SQL, 3 code, 4 documentation, 5 page publique) |
| `connaissances` | l'identité d'une fiche : catégorie, module, audience, permission requise, sensibilité (immuable) |
| `connaissances_versions` | chaque version : langue, titre, contenu, statut, origine, dates, auteur, relecteur, approbateur, décision, motif |
| `connaissances_dependances` | ce dont la fiche dépend (fonction, table, colonne, permission, fichier, onglet, texte, réglage) |
| `connaissances_faits` | les repères vivants : `tarif_par_livre`, `tarif_normal`, `frais_service` |
| `connaissances_validations` | les verdicts des contrôles automatiques (immuables) |

La septième table du plan (`connaissances_changements`, les changements détectés dans le code) est
**reportée à la Phase 6**, avec le moteur de synchronisation.

**La machine à états** :

```
DRAFT ──soumettre──▶ PENDING_VALIDATION ──approuver──▶ VERIFIED ──déprécier──▶ DEPRECATED
                              └──refuser──▶ REJECTED
```

Une version naît toujours en `DRAFT`. Seules les fonctions de service font avancer un statut ; une
écriture directe, même au SQL Editor, est refusée. Approuver une nouvelle version déprécie l'ancienne
à son entrée en vigueur. Revenir en arrière crée une nouvelle version (`retour`), qui suit la règle de
sa classe : on ne ressuscite jamais une version dépréciée.

---

## 5. La gouvernance : qui peut quoi

**Portes provisoires** (la décision K2 sur les permissions `knowledge.*` n'est pas prise) :

| Classe | Exemples | Qui approuve |
|---|---|---|
| `guide` | utiliser un onglet du tableau de bord | administration (`settings.manage`) ou titulaire propriétaire |
| `procedure` | marche à suivre de l'équipe | idem ; le soumetteur n'approuve pas |
| `client` | annoncer un achat, lire un statut | administration ou titulaire propriétaire |
| `sensible` | tarifs, légal, fiscal, sécurité, permissions, politique, confidentialité | **titulaire propriétaire seul**, avec son code de double authentification, un motif, une référence de décision si demandée ; ni l'auteur ni le soumetteur |

Toutes les portes sont dans une seule fonction (`connaissance_droit()`) : quand K2 sera décidée, elle
seule changera. Le fichier ne touche ni `permissions_du_role` ni ses recopies (certaines sont des
candidats du Centre de communication gouvernés par le CEO).

**Règles tenues par la base** : l'auteur n'approuve pas sa propre version ; une décision requise sans
référence est refusée ; une fiche sensible, un refus ou une dépréciation sans motif sont refusés ; une
version proposée par une IA n'est approuvée qu'après relecture humaine ; toute transition hors du
schéma est refusée ; l'identité d'une fiche ne change pas ; une traduction désigne sa version française.

**Contrôles automatiques**, à la soumission et de nouveau à l'approbation : donnée personnelle (e-mail,
téléphone, code client), chiffre écrit en dur dans une catégorie vivante (tarifs, facturation, suivi,
livraison, services, douane), repère inconnu ou interdit à ce public, vocabulaire de l'équipe dans une
fiche de client, phrase qui donne des ordres à l'assistant, traduction sans source, dépendance absente
(avertissement). L'atelier du dépôt applique les mêmes règles avant la pull request.

**Le rôle d'import** (`goship_connaissances_import`) : sans connexion, sans héritage, deux connexions au
plus, un seul droit (`connaissances_importer`). Il dépose des versions **en attente** ; il ne peut
**jamais** poser `VERIFIED`. Rejouer le même lot ne crée rien.

Chaque écriture est journalisée dans `journal_audit` (`connaissance.redaction`, `.soumission`,
`.approbation`, `.refus`, `.depreciation`, `.retour`, `.import`), avec le motif.

---

## 6. La recherche gouvernée et les faits vivants

La fonction de recherche de la Phase 1 (`assistant_rechercher_connaissances`) est redéfinie, même
signature, toujours ouverte au seul rôle de l'assistant et toujours en transaction lecture seule.
Filtres, dans l'ordre :

1. **Public** : un client reçoit les fiches `public` et `client` ; l'équipe reçoit aussi `interne`. Le
   contexte vient de l'en-tête vérifié par la base : un client qui se fait passer pour l'équipe est
   refusé.
2. **Permission** : une fiche interne n'est rendue qu'à un compte qui a sa permission, double
   authentification comprise.
3. **Statut et date** : seulement `VERIFIED`, en vigueur, la dernière par fiche et par langue.
4. **Conditions de service** : une fiche dont une dépendance obligatoire manque dans cette base est
   suspendue ici.
5. **Langue** : la langue demandée ; à défaut le français, signalé (`langue_de_repli: true`).
6. **Plein texte** : texte normalisé (minuscules, sans accents) ; une fiche doit couvrir au moins deux
   mots utiles d'une question qui en compte trois ou plus.
7. **Faits vivants** : chaque `{{repère}}` est remplacé par la valeur lue à cet instant par `tarifs()`,
   avec la source et l'heure ; un repère inconnu devient « [information non disponible] ».

Sans fiche vérifiée, la réponse dit `aucune_fiche` et les consignes du modèle lui disent qu'aucune
fiche n'est disponible : il doit dire qu'il n'a pas l'information.

---

## 7. Les premières fiches et le jeu de questions

| Fiche | Public | Classe | État |
|---|---|---|---|
| `client.achats.annoncer` | client | client | rédigée, à valider |
| `client.achats.statuts` | client | client | rédigée, à valider |
| `client.tarifs.transport` | client | **sensible**, décision requise | rédigée **sans aucun chiffre** (`{{tarif_par_livre}}`, `{{frais_service}}`) ; à valider avec une référence de décision |
| `interne.scanner.poste` | équipe (`shipments.scan`) | guide | rédigée, à valider |
| `interne.prealertes.traiter` | équipe (`shipments.view`) | guide | rédigée, à valider |

Toutes en français ; `connaissances.py verifier` : 5 fiches, 0 erreur.

**Jeu de questions de référence** (16 questions, client, employé, administrateur, quatre langues). Le
banc vérifie d'abord l'absence de fuite (**aucune** fiche interne, non vérifiée ou sensible non
approuvée rendue à un client), puis mesure :

| Langue | Trouvées | Remarque |
|---|---|---|
| français | 12 / 13 | la question sur le prix au poids ramène deux fiches client sans rapport : la fiche des tarifs n'est pas approuvée dans ce jeu |
| créole | 0 / 1 | fiches en français seulement |
| anglais | 0 / 1 | idem |
| espagnol | 0 / 1 | idem |

**Ce qui manque** : les services, l'adresse de Miami, le suivi, la douane, la livraison, le compte, les
factures et moyens de paiement côté client ; le guide de chaque onglet côté équipe ; les traductions
(après la décision K7 sur les relecteurs).

---

## 8. Preuves sur base jetable : ce que le banc vérifie

`essai-goship-ai-connaissances.py` installe toute la chaîne officielle, le noyau de la Phase 1, puis le
fichier de la Phase 2 **deux fois**, sous un compte comme `postgres` chez Supabase (pas
super-utilisateur).

| Section | Vérif. | Ce qui est prouvé |
|---|---|---|
| A. Installation | 19 | refuse de s'installer sans le noyau ; rejouable ; matrice des permissions, noyau et tables existantes inchangés |
| B. Rôle d'import | 25 | atelier du dépôt → base ; jamais `VERIFIED` ; lot rejoué sans effet ; empreintes |
| C. Rédaction et contrôles | 28 | fiche incomplète refusée ; chaque contrôle automatique (P2-1) |
| D. Approbation | 30 | auteur, soumetteur, sensible en `aal2`, décision, version proposée par une IA ; immuabilité ; refus, dépréciation, retour arrière (P2-5, P2-6) |
| E. Questions de référence | 3 | aucune fuite, puis la mesure par langue |
| F. Sensible et faits vivants | 10 | repères résolus par `tarifs()`, promotion comprise (P2-5, P2-7) |
| G. Recherche | 27 | public, permission, double authentification, statuts, dates, dépendances, langues et repli, tentative d'injection, limite, forme (P2-2 à P2-4) |
| H. Lectures de l'équipe | 9 | liste à revoir, fiche, santé ; refusées à qui n'a pas la porte |
| I. Vraie API PostgREST | 10 | séparation client / équipe, en-tête falsifié refusé, tables fermées, approbation refusée à un client |
| J. Garanties de la Phase 1 | 8 | l'assistant n'a aucun droit de plus (P2-9) |
| K. Rien d'opérationnel | 2 | aucune table opérationnelle changée (P2-9, P2-10) |
| L. Sans App Intelligence | 8 | administration seule, aucune fiche sensible approuvable, retour à la normale |
| **Total** | **179** | |

Plus : banc de la Phase 1 (148/148), essais du noyau (24/24, dont les nouvelles sources), CI de la PR
108 (55/55) et de la PR 109 (54/55, la sauvegarde macOS n'ayant pas trouvé de machine).

---

## 9. Essais sur le projet Supabase d'essai (E)

Projet `goship-repetition-essai`. Détail complet : `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`, sections 9 à 16.

**Installation** : SQL installé en quatre appels ; ligne de contrôle conforme ; 28 fonctions dont
l'empreinte globale est **identique au fichier du dépôt** ; aucune fonction ouverte aux visiteurs ni à
la clé de service ; rôle d'import sans connexion.

**Fiches** : les 5 fiches du dépôt importées par le rôle d'import, toutes **en attente**, empreintes
identiques au calcul local. Quatre fiches **fictives** (mot-clé « Zebulon ») importées et approuvées par
un compte administrateur de test, pour éprouver la recherche sans toucher à vos fiches.

**Refus vérifiés en SQL** : fiche sensible approuvée par l'administration, même avec le code ;
approbation par un employé ; liste à revoir lue par un client ; modification du statut ou du contenu,
et suppression, même avec le compte principal de la base.

**Par la vraie API (16/16)** :
- un client ne reçoit que les fiches client validées, jamais l'interne, jamais une fiche en attente ni
  une fiche suspendue ;
- faits vivants : « le transport Zebulon coûte 5 USD par livre, avec des frais de 10 USD par facture »,
  aucun repère non résolu ;
- la fiche des tarifs (en attente) n'est pas servie ;
- un client qui se fait passer pour l'équipe : 403 ;
- un employé reçoit la fiche interne de son module ;
- lecture directe des tables refusée ; approbation par un client refusée ;
- une question en anglais reçoit la fiche française, signalée en repli.

**Assistant** : la fonction Edge en ligne trouve 2 fiches (journal), puis répond 503 « indisponible »,
comme prévu sans fournisseur. Le noyau du dépôt, lancé localement contre E avec un modèle simulé, rend
des sources qui portent la langue, le repli et la date de vérification. Les fonctions Edge de E n'ont
pas été redéployées : la différence n'est observable qu'avec un fournisseur.

**Nettoyage** : fiches fictives dépréciées (l'assistant ne sert plus rien sur E) ; mots de passe des
comptes de test retirés ; colis, historique, factures, paiements, pré-alertes, notifications,
comptabilité et file d'envoi sortant **inchangés** ; noyau de la Phase 1 inchangé. Journal : seulement
la création du compte de test et les actions `connaissance.*`.

---

## 10. App Intelligence rendue facultative

**Le blocage** : le fichier de la Phase 2 exigeait `est_proprietaire()`, fonction d'App Intelligence,
absente du projet d'essai. Installer App Intelligence sur E n'était pas autorisé.

**Votre décision** (« Adapter la Phase 2 ») : une aide fermée, `connaissance_proprietaire()`, appelle
`est_proprietaire()` si elle existe et répond **non** sinon.

- Avec App Intelligence : rien ne change, le titulaire propriétaire approuve comme avant.
- Sans App Intelligence : seule l'administration voit, rédige et approuve, et **aucune fiche sensible
  ne peut être approuvée**. La règle devient plus stricte, jamais plus large.
- La vérification se fait à chaque appel : si App Intelligence est installée plus tard, le titulaire
  est reconnu sans rien réinstaller.
- Prouvé par la section L du banc (fonction mise de côté puis remise) et sur E.

**Conséquence** : le chemin « titulaire propriétaire avec son code » n'est prouvé que sur base jetable.
Sur E, la fiche des tarifs ne peut être ni approuvée ni refusée : c'est voulu.

---

## 11. Critères d'acceptation P2-1 à P2-10

| Critère | État | Preuve |
|---|---|---|
| P2-1 Fiche complète (source, catégorie, langue, public, version, statut, date, historique) | **tenu** | banc C ; atelier en CI |
| P2-2 Seules les versions vérifiées, en vigueur et servables sont rendues | **tenu** | banc G, E ; essais E |
| P2-3 Un client ne reçoit jamais une fiche interne | **tenu** | banc G, I ; essais E par l'API |
| P2-4 Fiche interne seulement avec sa permission, double authentification comprise | **tenu** | banc G ; essais E |
| P2-5 Ni rôle technique ni IA ne pose `VERIFIED` ; sensible : propriétaire, `aal2`, auteur ≠ approbateur, motif, décision | **tenu avec portes provisoires** | banc B, D, F, L ; essais E. La permission `knowledge.approve_sensitive` attend K2 |
| P2-6 Une version ne se modifie ni ne s'efface ; retour arrière par nouvelle version | **tenu** | banc D ; essais E |
| P2-7 Aucun chiffre vivant lu dans une fiche | **tenu** | banc F ; essais E |
| P2-8 Sans fiche vérifiée, l'assistant dit qu'il n'a pas l'information | **tenu côté données et consignes** | état `aucune_fiche`, consignes, modèle simulé. Le comportement d'un vrai modèle n'est pas éprouvé (pas de fournisseur) |
| P2-9 Phase 1 verte, aucun droit de plus pour l'assistant, aucune table opérationnelle changée | **tenu** | banc J, K ; 148/148 et 24/24 |
| P2-10 Rien en préproduction ni en production | **tenu** | aucune connexion à ces environnements |

---

## 12. Ce qui reste en place, et comment le retirer

**Base jetable et CI** : rien ne persiste ; le banc crée et détruit sa base à chaque passage.

**Projet d'essai E** : le SQL des connaissances (tables, fonctions, rôle d'import sans connexion), vos
5 fiches en attente, 4 fiches fictives dépréciées, le compte administrateur de test sans mot de passe.
L'assistant n'y sert aucune fiche. Retour arrière complet : supprimer les objets `connaissance*` et le
rôle d'import (aucune autre table n'en dépend), puis rejouer `goship-ai-noyau.sql` pour remettre la
recherche vide de la Phase 1.

**Préproduction et production** : rien. Le SQL n'est pas dans `outils/migrations.txt` ; le dossier
`outils/` et `docs/` ne sont pas publiés.

---

## 13. Risques résiduels et constats ouverts

1. **Langues** : une question en créole, anglais ou espagnol ne trouve aujourd'hui aucune fiche (0/1
   par langue). Remède : traductions relues (K7), puis recherche sémantique si la mesure le justifie
   (K6). Le créole est la langue de beaucoup de clients : c'est la limite la plus visible.
2. **Pas d'écran de revue** (K3) : approuver demande d'appeler les fonctions de la base. Risque
   d'erreur de manipulation tant que l'écran n'existe pas.
3. **Portes provisoires** (K2) : l'approbation dépend de `settings.manage` et d'App Intelligence, pas
   de permissions dédiées.
4. **Contrôle de sécurité et restauration** : le rôle d'import n'est pas encore déclaré dans
   `controle-securite.sql` ni recréé par `restaurer.sh`. À faire avant toute installation hors base
   jetable et projet d'essai (ces fichiers sont partagés avec la production).
5. **Ordre d'installation** : relancer `goship-ai-noyau.sql` remet la recherche vide ; il faut alors
   relancer le fichier de la Phase 2 (documenté).
6. **Divergence dépôt / base** (risque R51) : le statut de la base fait foi ; l'import compare les
   empreintes ; un en-tête ne peut pas déclarer un statut.
7. **Couverture** : 5 fiches seulement. L'assistant dira souvent « je n'ai pas l'information » tant que
   les fiches manquantes (section 7) ne sont pas rédigées et validées.
8. **Pertinence en français** : 12/13 ; une question sur le prix ramène des fiches voisines tant que la
   fiche des tarifs n'est pas approuvée. Aucune fuite.
9. **Incident sans conséquence sur E** : un premier appel d'import a échoué et tout annulé, sauf une
   ligne d'appartenance au rôle d'import, retirée à l'appel suivant.

---

## 14. Décisions attendues avant la suite

| # | Décision | Recommandation | Débloque |
|---|---|---|---|
| — | **Valider les 5 fiches** (contenu ; pour les tarifs, aussi la référence de décision) | — | des réponses réelles sur E |
| K2 | Permissions `knowledge.*` (touche `permissions_du_role` et ses recopies : accord du CEO pour les candidats du Centre de communication) | créer les permissions | fin des portes provisoires |
| K3 | Écran minimal de revue dans le tableau de bord | oui, en Phase 2 | approbation sans SQL |
| K5 | Visiteurs non connectés et tarif par l'assistant | non pour l'instant ; Phase 5 | — |
| K6 | Recherche sémantique | seulement si la mesure le montre, après les traductions | questions en d'autres langues |
| K7 | Qui approuve chaque classe ; qui relit le créole et l'espagnol | à nommer | traductions |
| K8 | Avancer la détection des changements (Phase 6) juste après la Phase 2 | oui, détection seule | base à jour du code |
| A3 | Fournisseur d'IA | — | essais réels du modèle, redéploiement des fonctions Edge |
| — | App Intelligence sur E (facultatif) | seulement pour éprouver l'approbation sensible sur E | approbation de la fiche des tarifs sur E |
| — | Phase 3 (lectures métier de l'assistant) | après A3 | — |

Aucune de ces étapes n'est autorisée tant que vous ne l'avez pas écrite.

---

## 15. Index des documents et des fichiers

| Document ou fichier | Contenu |
|---|---|
| `docs/goship-ai/GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md` | le plan : principes, critères P2-1 à P2-10, décisions K1 à K8, Phase 6 |
| `docs/goship-ai/GOSHIP-AI-KNOWLEDGE-ARCHITECTURE.md` | tables, états, fonctions, recherche, import |
| `docs/goship-ai/GOSHIP-AI-KNOWLEDGE-GOVERNANCE.md` | portes, règles, contrôles, cycle d'une fiche |
| `docs/goship-ai/GOSHIP-AI-KNOWLEDGE-INVENTORY.md` | fiches rédigées, fiches manquantes, mesure |
| `docs/goship-ai/GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` | essais sur E (Phase 1 : §1–8 ; Phase 2 : §9–16) |
| `docs/goship-ai/connaissances/` | les fiches et `questions-reference.json` |
| `outils/goship-ai/sql/goship-ai-connaissances.sql` | le SQL de la Phase 2 (hors de `migrations.txt`) |
| `outils/goship-ai/connaissances.py` | l'atelier du dépôt (`verifier`, `lot`) |
| `outils/essais-services/essai-goship-ai-connaissances.py` | le banc (179 vérifications) |
| `outils/essais-services/LISEZ-MOI.md` | comment lancer les bancs |

| Pull request | Objet | État |
|---|---|---|
| [107](https://github.com/wilnergraph92/Goship-express-site/pull/107) | rapport des Phases 0–1 et plan de la base vivante | fusionnée |
| [108](https://github.com/wilnergraph92/Goship-express-site/pull/108) | Phase 2 sur base jetable | fusionnée |
| [109](https://github.com/wilnergraph92/Goship-express-site/pull/109) | Phase 2 sur le projet d'essai, App Intelligence facultative | fusionnée |
