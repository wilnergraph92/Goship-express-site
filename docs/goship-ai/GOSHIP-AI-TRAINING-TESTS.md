# GoShip AI — les essais de la Phase 4 (assistant interne et formation)

Tous ces essais tournent sans toucher une vraie base, sans fournisseur d'IA et sans requête sortante.
Résultats du 15/12/2026.

| Banc | Où | Résultat |
|---|---|---|
| `outils/essais-services/essai-goship-ai-formation.py` | base PostgreSQL jetable (pgserver), CI (matrice `goship-ai-formation`) | **84/84** (83 le 15/12 ; le 16/12, les compteurs des identifiants fermés aux rôles de l'API) |
| `outils/essais-services/essai-goship-ai-noyau.mjs` | node:test, modèle simulé, CI | **31/31** (dont le champ `mode`) |
| `outils/essais-services/essai-assistant-navigateur.mjs` | Chromium (Playwright), mode démonstration, à la main | **34/34** |
| `python3 outils/goship-ai/formation.py verifier` | CI | 3 modules, 0 problème |
| `essai-demo.js`, `essai-permissions.js`, `essai-programmes.js`, `essai-prealertes.js` | mode démo d'`api.js`, CI | 80, 38, 106, 73 : tout passe |

## 1. La base : `essai-goship-ai-formation.py`

    python3 outils/essais-services/essai-goship-ai-formation.py

Toute la chaîne de `outils/migrations.txt`, le noyau de la Phase 1, puis `goship-ai-formation.sql`
deux fois, sous un compte CREATEROLE non super-utilisateur avec les privilèges par défaut de Supabase.

- **A. Installation** : hors de la chaîne et jamais publié ; garde « base incomplète » ; contrôle
  `9|12|0|0|0|0` (9 fonctions pour les comptes, 12 aides fermées, rien pour `anon`, `service_role`,
  l'assistant ni les tables) ; aucune table existante changée ; matrice des permissions intacte ;
  `search_path` fixé ; aucune clé étrangère ni déclencheur vers une table opérationnelle.
- **B. Contenu du dépôt** : `formation.py verifier` ; import en BROUILLON ; rien servi avant
  approbation ; second import identique = `deja` ; six refus de forme ; montant refusé par l'atelier.
- **C. Gouvernance** : gérant, employé, client n'importent ni ne relisent ; motif obligatoire ;
  approbation journalisée ; double approbation refusée ; contenu, statut, suppression et `truncate`
  refusés même en SQL direct ; version révisée servie seulement après approbation.
- **D. Qui suit quoi** : l'employé ne voit pas l'encaissement ; client et visiteur refusés ; un
  compte protégé par la double authentification n'entre qu'avec son code ; onglet invalide refusé.
- **E. Questionnaire** : ni bonne réponse ni explication montrées avant ; notes 0 %, 80 %, 100 % ;
  réponses incomplètes, question inconnue, choix hors bornes ou en texte refusés ; tentatives
  immuables ; la 31ᵉ tentative du jour refusée.
- **F. Étapes et suivi** : coches gardées dans l'ordre, sans doublon, décochables ; suivi de l'équipe
  sous `users.view`, sans client ni module que l'employé ne peut pas suivre.
- **G. Langues** : repli sur le français signalé ; langue inconnue refusée.
- **H. Réponses réelles** : les réponses de `formation_catalogue`, `_module`, `_noter_etape`,
  `_repondre` et neuf refus sont écrites dans `<tmp>/goship-essais-services/reponses-formation.json`
  pour le banc navigateur.
- **I. Rien d'opérationnel n'a bougé** : colis, factures, paiements, clients… identiques ; journal :
  import et approbation seulement ; matrice des permissions intacte ; un module retiré n'est plus servi.

## 2. Le noyau Edge : `essai-goship-ai-noyau.mjs`

    node --test outils/essais-services/essai-goship-ai-noyau.mjs

Essai « Phase 4 : le mode de formation… » : modes inconnus ou mal typés refusés avant la base ; un
mode envoyé à l'assistant des clients = 400 sans aucune requête ; chaque mode change les consignes
de l'équipe (renvoi à un gérant quand aucune fiche vérifiée ne couvre la question, module ouvert)
mais **jamais** la liste des outils ; les consignes de formation n'arrivent jamais au client.

## 3. Le panneau : `essai-assistant-navigateur.mjs`

    python3 outils/essais-services/essai-goship-ai-formation.py   # d'abord : les réponses réelles
    python3 -m http.server 8765 --bind 127.0.0.1 &                  # depuis la racine du site
    node outils/essais-services/essai-assistant-navigateur.mjs      # CAPTURES=<dossier> pour les images

`config.js` est remplacé par une configuration vide (mode démonstration) et toute requête vers
`supabase.co` est coupée et comptée.

- **A.** Site configuré sans `assistantEquipe` : bouton caché. Démonstration : bouton visible, panneau
  fermé ; il s'ouvre sur « Demander » avec le module ouvert ; Échap le ferme et rend le focus.
- **B. Copie démo contre la base** : mêmes formes (clés) que les vraies réponses, même ordre du
  catalogue, même contenu montré, aucune bonne réponse, même état après une étape, même note et même
  correction (une faute, tout juste), mêmes refus ; la gouvernance refuse (`DEMO_FORMATION`).
- **C.** Apprendre (leçons, bandeau de démonstration), Guider (une étape cochée, progression),
  S'entraîner (refus si incomplet, puis une faute : note, question marquée, explications), Demander
  (question gardée, phrase `MODEL_UNAVAILABLE`, aucune réponse inventée) ; données de démonstration
  inchangées.
- **D.** L'employé ne voit pas l'encaissement, le panneau le dit, et l'ouverture est refusée.
- **E.** Anglais (onglets traduits, repli signalé, phrase traduite), apparence sombre (fond du
  panneau), téléphone 390 px (pleine largeur, pas de défilement horizontal).
- **F.** Aucune requête vers Supabase, aucune erreur JavaScript.

## 4. Ce qui n'est pas éprouvé

- L'appel réel de `API.assistant.demander` à une fonction Edge déployée (le contrat est éprouvé par
  le noyau ; le projet d'essai E n'a pas la formation et l'assistant n'y est pas exposé au site).
- Toute réponse d'un vrai modèle d'IA (aucun fournisseur).
- Les traductions des modules (aucune n'existe).
