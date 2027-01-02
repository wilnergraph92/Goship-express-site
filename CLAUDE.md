# GoShip Express — instructions pour Claude Code

Avant tout travail dans ce dépôt, lis `AGENTS.md` à la racine. Il contient les
règles communes, les limites d’autorisation, la sécurité, le protocole de relais
et les sources techniques à consulter.

Lis ensuite les documents existants qui correspondent au domaine concerné.
N’infère jamais qu’un document proposé ou futur existe ou s’applique avant sa
création et son approbation. En cas de contradiction, signale-la et applique la
règle la plus restrictive.

Codex et Claude Code partagent parfois le même checkout et la même branche.
Un seul agent écrit à la fois. Avant d’agir, vérifie le chemin, la branche, le
commit, la branche distante de suivi et l’intégralité des changements locaux.
Préserve-les : ne nettoie, n’écrase, ne déplace et ne supprime jamais le travail
de l’autre agent. L’agent sortant arrête toute intervention avant le relais et
transmet son état Git, les modifications non présentes sur GitHub, les commits
locaux non poussés, les écarts avec la branche distante et les actions non
terminées.

Le Communication Center Phase 1.3.1 est **VALIDÉE par décision de la CEO du
14/12/2026**, avec réserves, et la Phase 2 est **AUTORISÉE dans un périmètre
limité** (bases jetables, CI, projet Supabase d’essai ; jamais la préproduction
ni la production, aucun fournisseur, aucun envoi réel ; premier canal : e-mail
seul). Voir `docs/communication-center/COMMUNICATION_CENTER_DECISION_CEO_2026-12-14.md`.
Les brouillons SQL 40–43 ne doivent être exécutés nulle part.

L’autorisation d’une étape ne vaut pas pour les suivantes : modifier des
documents n’autorise pas les tests ; tester sur une base jetable n’autorise pas
la production. Chaque étape doit avoir une autorisation écrite propre, avec son
périmètre et son environnement.

La présence d’une procédure ou d’un fichier n’autorise aucune action en base,
aucune exécution SQL, aucun test, aucune action auprès d’un fournisseur, aucun
changement en production, commit, push, merge ou déploiement. Respecte les
autorisations explicites et les règles de `AGENTS.md`.

---

# Référence technique du site et du tableau de bord

> Cette partie reprend le guide technique tenu à jour sur `main` (fusion du
> 07/12/2026). Elle décrit le code et ses invariants ; elle **n'autorise
> aucune action**. Les règles ci-dessus et `AGENTS.md` prévalent en cas de
> contradiction. Les identifiants de démonstration en sont volontairement
> omis.

Site vitrine et espace client d'une entreprise de transport de colis
Miami → Haïti / République dominicaine. Site statique, sans build : les
fichiers du dépôt sont exactement ceux qui sont servis.

## Avant de toucher au code

- **Tout est commenté en français**, avec les accents, dans un ton qui
  explique le pourquoi plutôt que le quoi. Écris tes commentaires dans le
  même registre. Les noms de variables et de fonctions sont en français
  (`chercherClient`, `montrerClient`, `argent`, `colisEdite`).
- **Aucune étape de compilation.** Pas de bundler, pas de TypeScript, pas
  de framework. JavaScript ES5 dans des IIFE, `var`, pas de modules.
- **La racine du dépôt est la racine du site déployé.** Tout fichier
  ajouté ici part en ligne sur GitHub Pages. N'y dépose jamais de secret
  ni de fichier de travail.

## Architecture

```
index.html, nos-services.html, …   27 pages à la racine
admin.html                          tableau de bord équipe
mon-compte.html, connexion.html     espace client
en/ es/ ht/                         traductions (copies complètes des pages)
assets/js/                          toute la logique
assets/css/site.css                 styles du site (et de l'espace client)
assets/css/tableau.css              habillage du tableau de bord seul (admin.html)
outils/*.sql                        migrations Supabase
application-mobile/                 app Expo — DÉPÔT SÉPARÉ, ignoré par git
bureau/                             app de bureau Windows/macOS (Electron) — jamais publiée
```

### Les fichiers JavaScript

| Fichier | Rôle |
|---|---|
| `api.js` | Couche de données, `window.GoshipAPI`. Le cœur. |
| `admin.js` | Tableau de bord équipe : colis, clients, factures |
| `compte.js` | Espace client |
| `impression.js` | Étiquettes 4×6 et factures A4, en 4 langues |
| `site.js` | Pages publiques, suivi de colis. Animations (souris ou non, jamais si moins d'animation est demandée) : apparition au défilement, parallaxe, halo, boutons aimantés, et depuis le 02/01/2027 (étape 1 du plan d'animation, effets refaits sans bibliothèque) titres `h2` découpés en mots (`.gs-mot`, contenu d'origine remis à la fin), reflet des boutons principaux (CSS seul, pas dans le tableau de bord), texte qui roule dans le menu (`.gs-roule`, ordinateur), barre de lecture des pages guides (`.gs-lecture`, gardée même avec moins d'animation : elle suit seulement le défilement). Étape 2 (02/01/2027) : « Le trajet de votre colis » sur l'accueil (`outils/generateur/pages/trajet.html`, posée par `poser_trajet` de `build.py` avant « Nos services » ; `initTrajet` : route SVG recalculée d'après la place des repères, dessinée au défilement, colis sur son propre calque, étapes `.is-atteinte` ; moins d'animation ou économie de données = route entière sans colis ; textes traduits dans `outils/traductions/`) et cartes de « Nos services » empilées sur une colonne (`initPile`, `.gs-pile`, accueil et Nos services ; jamais avec moins d'animation ni une carte plus haute que l'écran). Étape 3 (02/01/2027) : cartes `.hv-card`, `.hv-card-soft`, `.hv-card-accent` qui suivent la souris (`initCartes` : reflet `.gs-projecteur`, inclinaison de 4° au plus par la propriété `rotate`, profondeur `.gs-perspective` sur le parent ; souris seulement, jamais avec moins d'animation), flou progressif sous l'en-tête défilé (`.gs-header::after` ; le flou de la barre passe sur `::before`, car un élément flouté empêche ses descendants de flouter), fond animé discret de la section « Entreprises » (`initAurore`, `.gs-aurore`, à l'arrêt hors de l'écran ; jamais avec moins d'animation ni en économie de données). Étape 4 (02/01/2027) : copie réussie visible sur le bouton (`marquerCopie`, `.gs-copie-faite` : « Copier l'adresse » passe au vert, sa flèche devient une coche ; boutons par champ en vert), champs du générateur (`input[style]`…) avec anneau orange au focus sous `html.gs-vif` (posée par site.js, donc jamais dans le tableau de bord ; gardé avec moins d'animation) et tremblement `.gs-secoue` quand le navigateur refuse la saisie (événement `invalid`) ou que le suivi part vide, icônes des liens qui bougent au survol (`html.gs-icones-vives`, souris seulement), frise du suivi `.gs-etapes` qui se remplit étape par étape (délais `--gs-d`, aucun avec moins d'animation ; `afficherColis` la vide avant de la montrer). Banc : `essai-animations-navigateur.mjs` |
| `inactivite.js` | Déconnexion après un moment sans activité (`GoshipInactivite.surveiller`) : tableau de bord (fenêtre `data-dialogue="inactivite"`, `admin.js`) et « Mon compte » (bandeau `[data-inactivite]`, `compte.js`, puis `connexion.html?raison=inactivite`). Délais `deconnexionTableauMinutes` / `deconnexionCompteMinutes` de `config.js` (1 à 240, 10 par défaut), avertissement une minute avant. Heure du dernier geste partagée entre onglets (`gse-derniere-activite`), comparée à l'horloge et non à une minuterie : un ordinateur sorti de veille se déconnecte aussitôt. Protection côté page seulement (le jeton Supabase garde sa durée). Banc : `essai-inactivite-navigateur.mjs` |
| `fond.js` | Grille de points en arrière-plan des pages publiques (canvas fixe, réagit au curseur) — pas le tableau de bord |
| `mesure.js` | Google Analytics 4, pages publiques seulement, si `googleAnalytics` est réglé ; page envoyée sans ses paramètres (sauf ceux d'une campagne : `utm_*`, `gclid`), jamais de numéro de colis. Sur `inscription.html`, rien n'est chargé avant que le compte soit créé et le formulaire vidé : `GoshipMesure.inscription` (appelée par `compte.js`) envoie alors `sign_up`. La CSP qui l'autorise est posée par `build.py` (`csp(mesure=True)`) |
| `codes.js` | QR codes et codes-barres |
| `scan-parser.js` | Lecture d'un code scanné (étiquette, QR, suivi vendeur) — aucune requête. **Copié à l'identique** dans l'application mobile (`lib/scan-parser.js`), dont les essais comparent les deux : n'y ajoute rien que l'application n'ait pas |
| `transporteur.js` | Le transporteur d'un suivi de vendeur (UPS, USPS, Amazon Logistics), nommé seulement quand la forme et la clé de contrôle le prouvent — tableau de bord seulement |
| `scanner.js` | Onglet « Scanner » du tableau de bord (`admin.html#scanner`) |
| `app-intelligence.js` | Onglet « App Intelligence » (`admin.html#app-intelligence`), réservé au propriétaire : menu et vue `data-proprietaire`, montrés par `verifierProprietaire()` (`admin.js`) si `ai_est_proprietaire()` dit oui — simple masquage, la base refuse d'elle-même. Lit par `API.admin.appIntelligence` seulement, aucun calcul ; seule écriture : « Marquer comme vues ». Relecture toutes les 60 s, onglet visible seulement. En démo, caché et refusé |
| `assistant.js` | GoShip AI, Phase 4 (candidat, `docs/goship-ai/GOSHIP-AI-INTERNAL-ASSISTANT.md`) : panneau de l'assistant de l'équipe (`[data-assistant]`, bouton `data-action="assistant"`) — Demander (`API.assistant.demander`, fonction Edge `assistant-equipe`), Apprendre, Guider, S'entraîner (`API.admin.formation`, fonctions `formation_*` de `outils/goship-ai/sql/goship-ai-formation.sql`, la base corrige). N'explique et n'exécute rien. Inerte sauf en démonstration ou avec `assistantEquipe: true` (posé en production le 26/12/2026 ; les trois premiers modules y sont approuvés depuis le même jour, les 18 autres, un ou plusieurs par onglet, depuis le 27/12/2026). Copie démo : `formationDemo` (lit `outils/goship-ai/formation-demo.js`). Banc : `essai-assistant-navigateur.mjs` |
| `formation-modules.js` | Section « Modules de formation » de l'onglet « Fiches de l'assistant » (`settings.manage`, simple masquage ; demande du propriétaire du 26/12/2026) : « Importer les modules » lit le lot publié `assets/js/formation-lot.js` (généré par `outils/goship-ai/formation.py demo`, contrôlé par `verifier` en CI) et le transmet à `formation_importer` ; la liste vient de `formation_a_valider` (module entier, bonnes réponses comprises) ; « Approuver » / « Refuser » = `formation_approuver` / `formation_retirer`, motif obligatoire. La base décide de tout. En démo, la section le dit (`DEMO_FORMATION`). Banc : `essai-formation-modules-navigateur.mjs` (nourri par `essai-goship-ai-formation.py`) |
| `assistant-client.js` | GoShip AI, Phase 5 (candidat, `docs/goship-ai/GOSHIP-AI-CUSTOMER-ASSISTANT.md`) : la fenêtre de l'assistant des clients (bouton `data-assistant-client="ouvrir"`), sur **toutes les pages du site** depuis le 26/12/2026 (demande du propriétaire ; `avec_assistant` de `build.py`, jamais sur le tableau de bord ni la page 404) : visiteurs (fiches publiques et suivi public) et clients connectés. Question libre (`API.assistantClient.demander`, fonction Edge `assistant-client`), « Parler à une personne » (`action: "dossier"` → `assistant_demander_dossier` de `outils/goship-ai/sql/goship-ai-client.sql`, statut « ouvert », jamais « pris en charge » sans la base), « Mes demandes d'aide » (`mesDossiers` → `mes_dossiers_support`). N'écrit rien d'autre, ne calcule rien. Inerte sauf en démonstration ou avec `assistantClient: true` (posé le 26/12/2026) ; un visiteur non connecté ne voit le bouton qu'avec `assistantVisiteurs: true` (posé le 26/12/2026, décision du propriétaire, avant l'anti-robot : canal `visiteurs_actif` allumé, purge planifiée). Textes : clés `assistant-…` de `textes-compte.html`. Copie démo : `assistantClientDemo`. Banc : `essai-assistant-client-navigateur.mjs`. **Anti-robot** (Cloudflare Turnstile, décision du 26/12/2026, `docs/goship-ai/GOSHIP-AI-ANTI-ROBOT.md`) : avec `turnstileSiteKey` (clé publique) dans `config.js`, la fenêtre fait passer un défi au visiteur et joint son jeton (`verification`) à la première question ; la fonction le vérifie (`_shared/turnstile.mjs`, secret `GOSHIP_TURNSTILE_SECRET`) avant tout appel à la base ; `build.py` ajoute alors `challenges.cloudflare.com` à la CSP de toutes les pages qui portent le bouton (sauf Mon compte, où l'on est connecté), et la section `#anti-robot` à la politique de confidentialité. Clés et signature du canal posées en production le 26/12/2026 (essais : §6 du guide). Bancs : `essai-goship-ai-turnstile.mjs`, section H du banc navigateur. **Répondeur sans IA** (26/12/2026, local et démo seulement, `docs/goship-ai/GOSHIP-AI-REPONDEUR-SANS-IA.md`) : `_shared/repondeur.mjs` (`GOSHIP_AI_FOURNISSEUR=repondeur`) rend le texte d'une fiche, des choix, « aucune » ou un lien de suivi (`repondeur` dans la réponse) ; copie démo `REPONDEUR` d'`api.js` (fiches : `outils/goship-ai/connaissances-demo.js`, `connaissances.py demo`) ; une règle changée d'un côté se change de l'autre (`essai-goship-ai-repondeur.mjs`) |
| `connaissances.js` | Onglet « Fiches de l'assistant » (`admin.html#connaissances`, `settings.manage`, simple masquage) : relire et approuver ou refuser les fiches de GoShip AI en attente (`API.admin.connaissances` → `connaissances_a_revoir`, `connaissance_fiche`, `connaissance_approuver`, `connaissance_refuser`, `connaissances_sante`). « Modifier » rédige une **nouvelle** version (`connaissance_rediger` puis `connaissance_soumettre`, l'ancienne en attente refusée si possible) : son auteur ne l'approuve pas (`SELF_APPROVAL`), sauf le titulaire propriétaire (décision du 26/12/2026). La référence de décision n'accepte ni accents ni guillemets. La section « Versions approuvées » (27/12/2026) montre, fiche par fiche, la version servie (numéro le plus élevé de chaque langue, comme la recherche) et celles qu'elle remplace ; « Retirer » = `connaissance_deprecier` (motif obligatoire, journalisé ; fiche sensible : le titulaire propriétaire). L'encart « Mises à jour du site » (27/12/2026, « préparer puis approuver ») compare le lot publié `assets/js/connaissances-lot.js` (`connaissances.py demo`, contrôlé par `verifier`) à la base (`connaissances_ecarts_lot`) et importe les fiches cochées EN ATTENTE (`connaissances_importer_equipe`, motif obligatoire) ; une fiche modifiée à l'écran n'est jamais cochée d'office. Une fiche du dépôt ajoutée ou changée : `connaissances.py demo` puis `relecture.py` dans la même PR. Aucune lecture ne liste toutes les fiches : la liste réunit celles que nomment `connaissances_sante` et la file d'attente, plus celles qu'on demande par leur identifiant. La base décide de tout (droit, motif, référence de décision, fiche sensible = titulaire propriétaire, sans code en plus depuis le 26/12/2026 ; le titulaire peut approuver ses propres versions). Copie démo : `connaissancesDemo` (lit `outils/goship-ai/connaissances-demo.js`, sans propriétaire : une fiche sensible y est refusée). Banc : `essai-connaissances-navigateur.mjs` |
| `usage.js` | Mesure de l'usage de l'espace client (App Intelligence, Phase C) : `GoshipUsage.noter` → `API.envoyerUsage` → `enregistrer_evenements_app`, plateforme `web`. Inerte tant que `mesureUsage` n'est pas `true` dans `config.js` ; jamais hors de `siteUrl`, ni avec « Ne pas me suivre », ni si le client a éteint l'interrupteur de « Mon compte ». File dans le navigateur, vidée à la déconnexion. Allumer `mesureUsage` impose `build.py` puis `traduire.py` (section `#usage` de la politique). Banc : `essai-usage-navigateur.mjs` |
| `compta.js` | Onglet « Comptabilité » du tableau de bord (`admin.html#comptabilite`) : lit et écrit par `API.admin.compta` seulement, aucun total calculé ; en démo, dit qu'il n'a pas de données |
| `graphiques.js` | Les graphiques en cartes (`window.GoshipGraphiques`) : courbes, colonnes, tendance, anneau, répartition, calendrier, frise. Ne dessinent que ce qu'on leur donne. Utilisé par `compta.js` |
| `prealertes.js` | Onglet « Pré-alertes » du tableau de bord : lecture seule des pré-alertes des clients (Palier A du suivi universel) |
| `lieux.js` | Régions et villes (Haïti, Rép. dominicaine, États des USA) : adresse du client (`compte.js`), filtre « Destination » du tableau de bord |
| `carrousel.js` | La grande image de l'accueil (`[data-une]`, source `outils/generateur/pages/accueil-une.html`, posée par `poser_une` de `build.py` à la place de l'ancienne bannière ; demande du propriétaire du 28/12/2026) : trois diapositives en boucle (7 s), photos fournies par le propriétaire dans `assets/img/photos/accueil-*` ; arrêt au survol, au focus, onglet caché, bouton pause ; pas de défilement automatique si le visiteur demande moins d'animation. Le champ de suivi de la première diapositive remplit et envoie « Où est mon colis ? » (`#suivi`, `site.js`) : aucune requête à lui. Boutons Google Play / App Store et vœux des fêtes posés dedans (`[[boutiques]]`, `[[noel-…]]`). Suivi de la carte des quatre accès rapides (`.gs-raccourcis`). Une diapositive de saison (`data-une-du` / `data-une-au`, dates de Santo Domingo, `?voeux=1` pour la voir) passe en premier pendant ses dates et est retirée sinon : vœux 2027 du 1er au 15 janvier 2027 (demandes du 31/12/2026 : vidéo animée faite d'après l'affiche du propriétaire, boucle muette `assets/video/voeux-2027-boucle.mp4` sans adresse dans la page — `data-src`, branchée seulement en saison, image fixe `voeux-2027-video.jpg` si moins d'animation ou économie de données — ; « Regarder la vidéo » ouvre `assets/video/voeux-2027.mp4`, ou `-vertical.mp4` sur téléphone ; durée propre `data-une-duree` ; `traduire.py` réécrit aussi `data-src` / `data-poster`)  ; le bandeau de texte des fêtes est retiré (demande du 31/12/2026), seul le lien « Arrêter les animations » de `noel.js` reste. Banc : `essai-carrousel-navigateur.mjs` |
| `estimation.js` | La section « Estimez vos frais de transport » (`[data-estimation]`, source `outils/generateur/pages/estimation.html`, posée par `build.py` sur l'accueil sous le suivi et sur la page Tarifs ; demande du propriétaire du 28/12/2026) : pays (Haïti, République dominicaine), villes du pays (`lieux.js`), catégorie (avion au poids ; maritime = sur devis, aucun prix), poids. Prix = poids exact × `API.tarifs.parLivre` + `API.tarifs.fraisService`, en dollars seulement, le même pour toutes les villes ; aucune requête, aucun chiffre dans la page. Une promotion n'y est pas lue (`tarifs()` est fermée aux visiteurs). Phrases cachées dans la section pour être traduites. Banc : `essai-estimation-navigateur.mjs` |
| `tableau-langue.js` | Langue du tableau de bord (fr, en, es, ht) : traduction à l'écran |
| `tableau-textes.js` | **Généré** par `outils/traduire.py` : les textes du tableau de bord et leurs traductions |
| `notifications.js` | E-mail et WhatsApp |
| `config.js` | Clés Supabase et réglages — **contient des secrets** |

### Le double backend — à comprendre avant tout

`api.js` expose **une seule interface** mais deux implémentations :

```js
var MODE = CFG.supabaseUrl && CFG.supabaseKey ? 'supabase'
         : (LOCAL ? 'demo' : 'off');
```

- **`supabase`** — la vraie base, en production
- **`demo`** — tout en `localStorage`, si aucune clé n'est configurée et
  qu'on est en local (`file:` ou localhost). Les identifiants du compte
  de test sont volontairement omis ici (règle de `AGENTS.md`) ;
  `API.admin.exemples()` peuple des données.
- **`off`** — en ligne sans configuration : l'interface le dit et
  n'essaie rien.

**Toute méthode ajoutée à `API.admin` doit l'être dans les deux
implémentations**, sinon le mode démo casse silencieusement. Elles sont
loin l'une de l'autre dans le fichier — cherche le nom de la méthode, tu
la trouveras deux fois.

### Les règles métier vivent dans la base

`outils/supabase-services.sql` : déclencheurs (`regles_colis`,
`regles_facture`, `regles_facture_ligne`, `journaliser_*`) qui s'appliquent
à tout chemin d'écriture, et fonctions de service appelées par `api.js`
(`creer_colis`, `modifier_colis`, `changer_statut_colis`,
`statuts_possibles`, `trouver_colis`, `facturer_colis`, `creer_facture`).
Le prix, le statut initial, les transitions, les doublons et le journal
d'audit se décident là, jamais dans une page.

**Le statut d'un colis ne change que par un événement**
(`outils/supabase-evenements.sql`) : `executer_operation` est la seule
porte ; le déclencheur `verrou_statut` refuse tout autre `UPDATE` du
statut, et `evenement_immuable` toute modification d'une ligne de
`colis_historique` (on corrige par un événement `CORRECTION`, motif
obligatoire). `changer_statut_colis` et `statuts_possibles` vivent dans ce
fichier, pas dans `supabase-services.sql`. Le poste de scan
(`outils/supabase-scanner.sql`, `scanner_colis` / `scanner_operation`)
n'est qu'une porte de plus vers `executer_operation` : aucune règle n'y
vit. Les étiquettes ne changent pas pour lui — il lit le Code128 (numéro)
et le QR (lien `index.html?suivi=`) déjà imprimés. Les colonnes d'événement
(`type_evenement`, `statut_precedent`, `auteur_id`, `visibilite`,
`corrige_id`…) sont déclarées dans `supabase.sql`, parce que le suivi
public et la règle de lecture du client s'en servent. Les huit statuts ne
changent pas ; les événements sont plus fins (`types_evenement()`).

Le mode démo en garde une copie dans `api.js` (`TRANSITIONS`,
`TYPES_EVENEMENT`, `validerOperation`, `operationDemo`,
`reglesColis`, `facturerColisDemo`…). **Une règle changée dans le SQL se
change aussi dans la copie démo**, et `essai-services.py` /
`essai-evenements.py` comparent les deux cas par cas. Les erreurs métier ont la
forme `message = CODE`, `detail = phrase`, `hint = 'goship'` ;
`erreurSupabase` les reconnaît et `admin.js` affiche la phrase.

### Rôles et permissions

Un rôle par compte (`clients.role`) : `client`, `employe`, `gerant`,
`admin`. Un rôle ne sert qu'à lire sa liste de permissions
(`permissions_du_role`, `supabase.sql` partie 4, avec `peut` et
`exiger_permission`) : **aucune règle ne teste un nom de rôle**. Toute
nouvelle fonction ou règle RLS demande une permission (`clients.*`,
`shipments.*`, `invoices.*`, `payments.*`, `reports.*`, `users.view`,
`roles.manage`, `settings.manage`, `audit_logs.view`, `accounting.*`, `expenses.*`, `bank.reconcile`, `tax.*`, `support.*`) ; une fonction qui
n'existe pas n'a pas de permission. `est_admin()` n'est gardée que pour
l'application mobile et les anciennes pages. Le rôle ne change que par
`changer_role` (`roles.manage`, journalisé) ; le déclencheur `verrou_role`
refuse tout autre chemin. Côté pages, `API.permissions()` et
`data-permission` sur les éléments de `admin.html` ne font que masquer :
la base refuse d'elle-même. La matrice a une copie démo
(`PERMISSIONS_DES_ROLES` dans `api.js`), comparée par
`essai-permissions.py` ; les méthodes démo appellent `exiger(d, 'perm')`.

**La double authentification de l'équipe** (`outils/supabase-double-auth.sql`, 16/11/2026) :
Supabase Auth inscrit l'appareil et vérifie le code (TOTP) ; la règle est dans `peut()` et
`est_admin()`, redéfinies là (recopie de `supabase.sql`, une condition de plus) : une permission
de l'équipe (sans `:own`) demande `session_double_auth_ok()` — jeton `aal2`, ou aucun appareil
vérifié (`auth.mfa_factors`) et pas obligatoire (`double_auth_reglage`, table fermée, changée
seulement par `regler_double_auth(obligatoire, motif)` : `settings.manage`, session `aal2`,
journalisé). Les permissions `:own` d'un client ne changent jamais. Page : `API.doubleAuth`
(`etat` = `ma_double_auth()`, `inscrire`, `confirmer`, `verifier`, `equipe` = `double_auth_equipe()`,
`regler`) ; `admin.js` montre l'écran `data-ecran="code"` avant les permissions, le bandeau, la
fenêtre `data-dialogue="double-auth"`, les badges et le bouton de l'onglet Équipe. Démo et base
sans le fichier : `etat()` répond null, rien ne s'affiche. Bancs : `essai-double-auth.py`,
`essai-double-auth-navigateur.mjs`. Guide : `docs/production/double-authentification.md`.

## Facturation

Transport facturé **5 $/lb**, plus **10 $ de frais de service** une seule
fois par facture. Les deux constantes vivent dans `api.js`, exposées
gelées via `API.tarifs` (`Object.freeze`) : aucune page ne peut les
modifier. Le tarif se remplace colis par colis depuis le formulaire
admin ; le montant des frais, jamais.

**La promotion sur le transport** (`outils/supabase-compta-tarifs.sql`, décision du propriétaire du
01/12/2026) : l'administrateur (`settings.manage`) l'allume, la change ou l'éteint quand il veut
(`regler_promotion(tarif, dernier_jour, motif)`, `arreter_promotion`, onglet Équipe, fenêtre
`data-dialogue="promotion"`) ; tant qu'elle est allumée, **`tarifs()` rend son tarif** (`par_livre`), donc
tout nouveau colis le prend (`regles_colis` inchangée) ; sans promotion, `tarifs()` rend 5 comme avant (plus
`normal` et `promotion`). Le formulaire colis préremplit le tarif en vigueur (`API.admin.tarifEnVigueur`) : un
autre serait un « tarif particulier » (`invoices.edit`). Les colis déjà enregistrés gardent leur prix. **Relancer
`supabase-services.sql` remet `tarifs()` à 5 $ fixes : relancer ensuite `supabase-compta-tarifs.sql`.** Copie démo :
`promotionDemo`, `tarifEnVigueurDemo` (dans `reglesColis`). Bancs : `essai-compta-tarifs.py` / `.js` /
`-navigateur.mjs`.

**Les frais de service ne naissent pas avec le colis** (`outils/supabase-frais-service.sql`,
depuis le 30/09/2026) : la facture créée à l'enregistrement (`facturer_colis_interne`)
et celle de « Nouvelle facture » (`creer_facture` sans `frais_service: true`) en ont
0 $. Ils s'appliquent **au regroupement** (`regrouper(p_factures, p_colis, p_frais, p_cle)`,
case « Appliquer le frais de service », cochée d'office) **ou à l'encaissement**
(`encaisser_facture(p_facture, p_paiement, p_frais, p_cle)` : frais puis paiement dans
la même transaction, fenêtre « Encaisser » qui demande Oui / Non avant de confirmer), ou
depuis la fiche (`changer_frais_service`, ajouter / retirer, `invoices.edit`). Leur
état est `factures.frais_service_usd` (0 = pas appliqués, > 0 = appliqués) : aucune
autre colonne. **Jamais deux fois** : `frais_service_interne` ne fait rien si les frais
y sont déjà (« déjà inclus » à l'écran) ; `regles_facture` refuse toute autre écriture
des frais ou du total. « Ajouter un colis » à une facture = la regrouper avec lui
(`regrouper`, `colis_a_regrouper` pour la recherche) : une facture émise ne reçoit
toujours ni colis ni ligne. L'aperçu « Oui » de la fenêtre vient de
`API.outils.totauxAvecFrais`. Copie démo : `fraisServiceDemo`, `regrouperDemo`,
`colisARegrouper`, `encaisserFacture` ; `essai-frais.py` / `essai-frais.js`.

**Le prix est stocké sur le colis** (`prix_usd`, `tarif_lb_usd`), jamais
recalculé à l'affichage : changer le tarif ne doit pas modifier une
facture déjà remise à un client.

Les montants d'une facture viennent tous de
`API.outils.totauxFacture()` — écran et papier doivent afficher la même
chose. Ne recalcule jamais à la main ailleurs. Le grand total est
`montant_usd`, arrêté à la création ; le payé, le solde et l'état
(`paye_usd`, `solde_usd`, `etat_paiement`) sont calculés par la base et
`totauxFacture` les reprend tels quels.

**Les paiements** (`outils/supabase-finances.sql`) : une ligne par
encaissement dans `paiements`, écrite seulement par
`enregistrer_paiement` (verrou sur la facture, trop-payé refusé, clé
d'idempotence). Un paiement ne se modifie ni ne se supprime : il s'annule
(`annuler_paiement`, motif obligatoire). `factures.montant_paye_usd`,
`statut`, `moyen` et `payee_le` suivent les paiements (déclencheur
`garde_facture` : aucune page ne les écrit). Une facture ne se supprime
pas : `annuler_facture` (motif, refusée si elle a reçu de l'argent).
Regrouper : `regrouper_factures` (annule les anciennes, `remplacee_par`). Le chemin
inverse : `sortir_du_regroupement` (`outils/supabase-regroupement.sql`) — les colis
choisis d'une facture de colis à payer, sans paiement, passent sur leur propre facture,
les autres sur une seconde que l'ancienne désigne (`remplacee_par`) ; celle-ci garde
les frais de service s'il y en avait, celle des colis sortis n'en a pas
(`supabase-frais-service.sql`) ; le lien de paiement n'est pas recopié (le tableau de bord
en pose un). Copie démo : `sortirDuRegroupement` dans `api.js`. Côté page, la fenêtre
de regroupement a « Encaisser » (payée, la facture quitte la liste : `ouvrirPaiement`
prend une suite) et « Retirer » (la liste seulement, rien en base) ; la fenêtre « Sortir
des colis » (`ouvrirSortie`) montre l'aperçu par deux `calculer_facture`.
Les trois statuts stockés ne changent pas ; « partielle » et « en_retard »
sont des états déduits. Même copie démo que le reste (`ajouterPaiementDemo`,
`recalculerFactureDemo`…), comparée par `essai-finances.py` /
`essai-finances.js`.

Le prix d'un colis se calcule dans la base (`prix_transport`, appelé par
`regles_colis`) : celui qu'envoie une page est ignoré. Le champ prix du
formulaire admin n'est qu'un aperçu en lecture seule, sauf « Fixer le prix à
la main » : `colis.prix_fixe_usd` (0 à 100 000 $, `invoices.edit`, vérifié et
journalisé par `regles_colis`) remplace alors poids × tarif, `tarif_lb_usd`
devient null (la ligne de facture n'affiche aucun $/lb) ; null = prix calculé.
**Le poids n'est obligatoire qu'au prix calculé** (`supabase-corrections.sql`) : au prix
fixé à la main il est facultatif ; un poids saisi est toujours > 0 et ≤ 10 000 lb, et on
n'enregistre jamais 0 à la place d'un poids absent. Quitter le prix fixé, changer le tarif
ou effacer le poids demandent un poids ; un ancien colis sans poids garde son prix.
Pas de frais de service à l'enregistrement (voir plus haut). Copie démo : `reglesColis`, `tarifLigne`.
Une nouvelle facture
passe par `creer_facture` / `facturer_colis`, qui refusent un colis déjà
sur une facture active (`INVOICE_ALREADY_EXISTS`).

**Modifier une facture émise** passe par `modifier_facture(p_facture, p_champs, p_motif)`
(`supabase-corrections.sql`, `invoices.edit`) : échéance, note, lien, et le total d'une
facture libre. Corriger un montant exige un motif (5 caractères au moins) et date la facture
(`factures.rectifiee_le`, posée par le déclencheur `rectifier_facture`, imprimée « rectifiée »).
Les paiements ne sont jamais touchés ; le total ne descend jamais sous le payé.

Les factures antérieures au 22/09/2026 portent `frais_service_usd = 0`,
volontairement : leur total ne devait pas changer rétroactivement.

### Le tableau de bord

Habillage : `assets/css/tableau.css`, chargé par `admin.html` seulement —
menu latéral (les onglets `data-onglet-vue`), barre du haut (titre de la
vue, date et heure de l'appareil, recherche rapide, cloche des alertes,
réglages, compte). Préfixe `gs-td__` (`gs-app` est déjà pris par la section
de l'application mobile du site). Menu en trois groupes (Opérations,
Finance, Gestion) ; un groupe dont le rôle ne peut rien ouvrir disparaît.
Les réglages sont des préférences d'affichage gardées en `localStorage`
(`gse-tableau-reglages`, dont l'apparence clair / sombre / système et les
animations ; `gse-tableau-disposition` pour les blocs de la vue générale et
leur ordre) : aucune donnée, aucune permission. `assets/js/apparence.js`,
chargé sans `defer`, pose `data-apparence` sur `<html>` avant le premier
affichage ; l'apparence sombre est la fin de `tableau.css` (la contrepartie de
chaque couleur claire, puis des retouches) : une nouvelle règle claire du
tableau de bord demande sa ligne sombre. La vue générale n'a jamais la classe
`gs-apercu` (celle de l'aperçu d'e-mail, à hauteur fixe).

`outils/supabase-tableau-de-bord.sql` : fonctions de **lecture** seulement
(`vue_generale`, `colis_a_traiter`, `recherche_rapide`, `clients_soldes`,
`mon_resume`) et leurs index. Tout chiffre affiché par la vue générale, la
liste des clients ou « Mon compte » vient de là : **aucun total ne se fait
dans une page** (pas de `reduce` sur une liste pour un KPI), et une donnée
que la base ne connaît pas (dépenses, scans échoués) n'a pas de case plutôt
qu'un zéro. Les parties (`tableau_colis`, `tableau_facturation`…) ne sont
ouvertes à aucun compte : `vue_generale` vérifie les permissions et ne rend
que les parties que le rôle peut voir. Périodes en jours de Santo Domingo
(`bornes_periode`). Copie démo dans `api.js` (`vueGenerale`,
`bornesPeriode`, `jourSD`…) ; `essai-tableau.py` compare la forme des
réponses des deux côtés.

Les filtres de la vue générale — pays (Haïti, Santo Domingo, USA : codes
`HT`, `DO`, `US` de la base), destination (les villes que les colis vers ce pays
portent vraiment, `options_filtres`, rangées par département via `lieux.js` ;
jamais une ville sans colis), mode (aérienne, maritime, terrestre : `aerien`,
`maritime`, `terrestre`), statut (inchangé), agence
(USA = au dépôt de Miami, reçu ou emballé ; Haïti, Santo Domingo = arrivé dans
le pays : distribution, succursale, disponible ; la règle est dans
`colis_filtre`, clé `agence`) : `vue_generale_filtree`, section 11 de
`supabase-analytics.sql`, sous `shipments.view` (comparaison et routes sous
`reports.view`). C'est `vue_generale` entière dont les parties qui se
comptent en colis (`colis`, `activite`, plus `comparaison` et `routes`) sont
recalculées sur les colis filtrés, par des copies filtrées de
`tableau_colis`, `tableau_activite` et `analytics_routes` : sans filtre,
chaque partie vaut l'originale (`essai-analytics.py`, section M). L'argent,
les clients, le scanner et les alertes ne se découpent pas par colis et
restent entiers. Une base sans cette fonction répond « absent » : la page
reprend `vue_generale` et désactive les filtres ; une base d'avant la clé
`agence` (pas d'`options.agences`) désactive ce seul filtre. Copie démo :
`vueGeneraleFiltree`, `filtresColisDemo`, `optionsFiltresDemo`, `agenceDuColis`.

**La fiche d'une ligne** (`admin.js`, `<dialog data-dialogue="fiche">`, une seule
pour tous les onglets) : un clic ou Entrée sur une ligne de n'importe quel tableau
l'ouvre ; un bouton, un lien, une case de la ligne gardent leur rôle. Par sections
(`sectionFiche`, `champFiche`) : un champ que la base ne connaît pas n'est pas
affiché. Colis (`ouvrirFicheColis`) : informations générales et code-barres,
destinataire (le client), expéditeur (le magasin), colis, parcours en sept étapes et
historique complet (`API.admin.historique`, lu à l'ouverture) ; « Mettre à jour »,
« Modifier », « Voir la facture », « Étiquette » selon `peut()`. Facture : lignes,
paiements, montants par `totauxFacture`. Client : ses derniers colis, ses factures
et leurs paiements, lus à l'ouverture. Paiement reçu : sa facture. Les autres lignes
montrent leurs colonnes (`data-libelle`) et une copie des boutons de la ligne.
**Les lignes des colis, des clients et des factures n'ont plus de boutons** : leurs
actions ne sont que dans la fiche (`ouvrirFicheColis`, `actionsClient`,
`actionsFacture`, selon `peut()`) ; un bouton d'impression porte `data-imprimer` et
laisse la fiche ouverte. Le poste de scan demande la fiche
par l'événement `goship:fiche-colis`. Rien ne s'y calcule.

**Les pré-alertes vues par l'équipe** (Palier A du suivi universel, 11/11/2026 ; rien dans la
base) : `API.admin.prealertes` (onglet `prealertes.js`) et `API.admin.prealertesDuSuivi` (poste de
scan, un suivi de vendeur sans colis : aucune, une ou plusieurs pré-alertes en attente — l'employé
choisit) ne font que **lire** `prealertes` sous la règle existante `prealertes_lecture`. Le choix
ouvre le formulaire colis rempli (événement `goship:nouveau-colis`, `admin.js`) ; c'est
`creer_colis` qui crée le colis et `rapprocher_prealerte` qui passe la pré-alerte à « recu ».
Aucun statut, aucun événement de colis n'est touché. **Modifier et supprimer** (16/11/2026,
`outils/supabase-prealertes-equipe.sql`) : `modifier_prealerte(pré-alerte, champs, motif)` (`shipments.edit`,
pré-alerte en attente, mêmes contrôles que `creer_prealerte`, motif facultatif ; un numéro changé détache le suivi
externe et en ouvre un nouveau si `suivre_prealertes` est allumé) et `supprimer_prealerte(pré-alerte, motif)`
(`shipments.delete`, motif obligatoire, jamais une pré-alerte reçue ; la ligne est effacée comme quand le client la
supprime, le journal en garde la copie) ; journal `prealerte.modification` / `prealerte.suppression`. Les règles
`prealertes_modification` et `prealertes_suppression` ne laissent plus que le client écrire en direct (application
mobile). Page : boutons `data-prealerte-modifier` / `data-prealerte-supprimer`, fenêtres `prealerte-modifier` et
`prealerte-supprimer` (`prealertes.js`), message par l'événement `goship:toast` (`admin.js`). Copie démo :
`modifierPrealerte`, `supprimerPrealerte` ; bancs `essai-prealertes-equipe.py`, `essai-prealertes.js` (section 6),
`essai-prealertes-navigateur.mjs` (section 4). Le transporteur affiché vient de
`GoshipTransporteur` (`transporteur.js` : UPS, USPS, Amazon Logistics, prouvés par la forme et la clé de
contrôle ; sinon rien). Copie démo : `rapprocherPrealertesDemo` ; bancs `essai-prealertes.js` / `.py` /
`-navigateur.mjs`.

**Plusieurs numéros de suivi pour un même colis** (`outils/supabase-suivis-associes.sql`, n° 47, demande du
propriétaire du 01/12/2026 ; conception : `docs/suivis-associes.md`) : `colis.suivi_transporteur` reste le numéro
**principal** (lu à la réception ; l'application, les e-mails, l'étiquette le connaissent). Les autres (type `initial`,
`intermediaire`, `dernier_km`, transporteur facultatif, auteur et date) vivent dans la table fermée `colis_suivis` : jamais
effacés (déclencheur `colis_suivi_garde`, même depuis le SQL Editor), **retirés** avec motif. Un numéro (principal ou
associé actif) n'appartient qu'à **un** colis (`garder_suivi_unique`, index unique partiel, `TRACKING_ALREADY_LINKED`) ;
aucune fonction ne crée de colis. Un principal changé n'est jamais perdu (`garder_ancien_suivi` : l'ancien devient un
numéro associé, un associé promu quitte la liste). La commande du magasin est un champ distinct (`colis.numero_commande`,
`prealertes.numero_commande`, refusée si elle égale un numéro de suivi). Une pré-alerte annonce jusqu'à 5 autres numéros
(`prealertes.suivis_associes`, jsonb) ; `rapprocher_prealerte` (redéfinie) la reçoit par n'importe lequel de ses numéros
contre n'importe lequel de ceux du colis, et recopie ses numéros et sa commande sur le colis. `trouver_colis`,
`scanner_colis`, `scanner_operation`, `recherche_rapide` et `suivre_colis` sont **redéfinies** ici (le numéro associé en
plus, même forme de réponse) : relancer `supabase.sql`, `-services`, `-scanner` ou `-tableau-de-bord` impose de relancer
celui-ci. Fonctions : `suivis_du_colis`, `controler_suivi` (`shipments.view`), `ajouter_suivi_colis`,
`modifier_suivi_colis`, `retirer_suivi_colis`, `regler_commande_colis` (`shipments.edit`), `regler_suivis_prealerte`
(son client ou `shipments.edit`), `annoncer_achat` (`creer_prealerte` inchangée + la suite, une transaction). Journal :
`colis.suivi.ajout` / `.modification` / `.retrait`, `prealerte.suivis`. Page : section « Numéros de suivi » de la fiche
(`sectionSuivisColis`, fenêtre `data-dialogue="suivi-colis"`), lignes du formulaire colis et de la fenêtre de
pré-alerte (`editeurSuivis`, exposé `window.GoshipSuivis`), étiquette (`suivis_associes` dans `CHAMPS_ETIQUETTE`), « Annoncer
un achat » (un autre numéro). Une base sans ce fichier : la page ne montre rien de neuf. Copie démo : `associesDemo`,
`ajouterSuiviDemo`, `rapprocherPrealertesDemo`… Bancs : `essai-suivis-associes.py`, `essai-suivis-associes-navigateur.mjs`.

**La Balance d'une facture et la devise de paiement** (`outils/supabase-balance-devise.sql`, n° 48, demandes du
propriétaire du 02/12/2026) : `factures.balance_usd` (0 = aucune) est un montant que le client doit en plus, **compris
dans `montant_usd`** (comme les frais) ; il ne change que par `changer_balance_facture(facture, montant, motif)`
(`invoices.edit`, motif ≥ 5, journal `facture.balance`, jamais sous le payé). La devise : `devise_paiement` (null, HTG,
DOP), `taux_paiement` (unités pour 1 USD, 4 décimales), `taux_source` (`comptabilite` / `manuel`), `taux_le`, `taux_par`,
posés par `regler_devise_facture(facture, devise, taux, motif)` (taux vide = `taux_du_jour()` : taux VÉRIFIÉ de
`compta_taux_change`, HTG = USD ÷ HTG ; manuel refusé hors ×0,5–×2 du vérifié) — `invoices.edit`, ou `shipments.create`
une fois à l'enregistrement du colis. La facture reste en USD : le taux n'entre dans **aucune** écriture. Le déclencheur
`verrou_balance_devise` refuse tout autre chemin ; `heriter_balance_devise` (sur `remplacee_par`) passe la balance, et
la devise si toutes concordent, à la facture qui en remplace d'autres. Redéfinit `rapport_anomalies_facturation` et
`mes_factures` (cinq clés de plus) : relancer `supabase-frais-service.sql` ou `supabase-finances.sql` impose de le
relancer. Page : `totauxFacture` rend `balanceAjoutee` et `devise` (`{code, taux, total, reste}`, `O.enDevise`), lus par
le récapitulatif, « Encaisser », la fiche, l'impression (« Balance ajoutée », « À payer en HTG ») et « Mon compte » ;
composant `blocDevise` d'`admin.js` (formulaires colis et facture). Copie démo : `balanceDemo`, `deviseDemo`
(taux saisi seulement), `heriterBalanceDeviseDemo`. Bancs : `essai-balance-devise.py` / `.js` / `-navigateur.mjs`.

**Le suivi externe, fondation de données** (Phase 1, `outils/supabase-suivi-externe.sql`, validée le
12/11/2026) : `suivis_externes` (un numéro de vendeur, son transporteur, son dernier statut, **aucune
donnée client**), `suivis_externes_evenements` et `suivis_externes_journal` (immuables, déclencheur
`suivi_externe_immuable`), `fournisseurs_suivi` (conformité VERIFIED, PENDING_VERIFICATION,
NOT_AUTHORIZED, DISABLED ; actif seulement si VERIFIED, contrainte), colonne `prealertes.suivi_externe_id`.
Tables fermées (RLS sans règle) ; lecture par `suivi_externe` et `etat_fournisseurs_suivi`
(`tracking.view` : équipe ; `tracking.manage` : administrateur). `statut_suivi_normalise` traduit les
statuts de 17TRACK vers les 12 du cahier des charges ; un statut inconnu reste NULL, **jamais**
DELIVERED. **Rien ne relie ces tables à `colis.statut` ni à `colis_historique`** : un « livré » du
transporteur n'est jamais un statut GoShip. Aucun appel extérieur ni tâche planifiée : c'est la Phase 2,
qui attend la décision écrite du CEO sur le fournisseur. La clé d'un fournisseur ira dans Vault, jamais
dans une table. `permissions_du_role` y est recopiée mot pour mot (`supabase.sql` fait foi). Pas de copie
démo (aucune page ne s'en sert encore). Banc : `essai-suivi-externe.py`.

**Le moteur du suivi externe** (Phase 2, `outils/supabase-moteur-suivi.sql`, dossier validé le 12/11/2026) :
même chemin que les e-mails — `pg_net`, `pg_cron` (`traiter_suivis_externes`, tâche `goship-suivi-externe`,
chaque minute), clé dans Vault (`suivi_17track_cle`). Seule porte : `demander_suivi_externe(numero, transporteur)`
(`tracking.manage`) ; réglages : `regler_fournisseur_suivi` (journalisé). L'adaptateur 17TRACK (`suivi17_*`) est
le seul endroit qui connaît 17TRACK. **Un fournisseur non VERIFIED n'est jamais actif** : il peut être **en
essai** (`essai`, `plafond_essai`), et rien n'en sort vers un client ; un seul fournisseur en service, jamais
de bascule. Le quota se tient dans la base, **avant** l'appel (chaque inscription envoyée compte), relu chez
17TRACK avant tout lot qui coûte ; marge, quota épuisé, clé refusée → arrêt (`arret_motif`). La requête ne
porte que le numéro et le code du transporteur ; `shipping_info` et `misc_info` (adresse du destinataire,
références) ne sont jamais lus. USPS exclu d'office (`transporteurs_exclus`). `detecter_transporteur` est
une copie de `transporteur.js`, comparée par le banc. Pas de mise à jour régulière ni de webhook (Phase 3),
rien d'affiché aux clients (Phase 4). Pas de copie démo. Banc : `essai-moteur-suivi.py`.

**La synchronisation** (Phase 3, `outils/supabase-synchro-suivi.sql`, dossier validé le 12/11/2026) : lire un suivi
ne coûte rien chez 17TRACK (seule l'inscription compte) ; `planifier_suivis_externes`, appelée par le travailleur,
relit les suivis en cours (6 h ; 12 h sans premier scan) et les termine (`fin_motif`) : livré (une dernière lecture
24 h après), arrivé à Miami (un colis porte ce numéro : simple lecture de `colis.suivi_transporteur`, un suivi pas
encore inscrit ne l'est jamais), 30 jours de silence, terminé. Pas de webhook (décision du CEO). Une seule écriture
d'un nouveau suivi : `suivi_externe_ouvrir`, pour l'équipe et pour les pré-alertes. **Pré-alertes suivies
automatiquement** : déclencheur `suivre_prealerte` (après insertion), interrupteur `suivre_prealertes` éteint à
l'installation, plafond mensuel obligatoire (`plafond_mensuel`, jours de Santo Domingo) ; il **ne fait jamais échouer
une pré-alerte** (erreur au journal des appels, code seulement) ; `creer_prealerte` et l'insertion directe des
anciennes versions de l'application gardent leur forme. `sante_suivi_externe()` (`tracking.view`) et quatre lignes
de `controle-integrite.sql` (quota sous 50, arrêt, retard de lecture, erreurs) surveillent le moteur. Banc :
`essai-synchro-suivi.py`.

**Mes colis en route** (Phase 4, `outils/supabase-mes-suivis.sql`, dossier validé le 12/11/2026) : le client
CONNECTÉ voit ses achats annoncés (ses pré-alertes) et ce qu'en dit leur transporteur, dans « Mon compte »
(`compte.js`, panneau `[data-panneau-achats]`) ; il en annonce depuis le site (`API.annoncerAchat` →
`creer_prealerte`, inchangée). Une seule lecture, `mes_suivis_externes()` (`API.mesSuivis`) : elle part de
`prealertes.client_id = auth.uid()` et ne suit que `prealertes.suivi_externe_id` ; **rien ne sort d'un fournisseur
qui n'est pas VERIFIED et actif** (en essai, la carte dit « pas disponible pour l'instant »). Forme de réponse
figée (l'application la lira en Phase 5). La page traduit les codes en phrases (textes `achat-…` de
`textes-compte.html`) : le client ne voit jamais un code, et « livré » par le transporteur n'est jamais « reçu ».
La page publique de suivi (`site.js`) ne montre **rien** d'externe : elle reconnaît un numéro de commande ou de
transporteur et dit où le suivre. Droit d'afficher confirmé par écrit par 17TRACK le 13/11/2026 (aucune mention
obligatoire ; « via 17TRACK » est gardé par transparence). Copie démo : `achatDemo`, `SUIVIS_DEMO`. Bancs : `essai-mes-suivis.py`,
`essai-mes-suivis-navigateur.mjs`.

**Les notifications des transporteurs** (Phase 5, `outils/supabase-alertes-suivi.sql`, dossier validé le 13/11/2026) :
trois règles du moteur de notifications, source `suivi_externe`, **nées éteintes** (allumées à la publication de
l'application, sur décision écrite du CEO, le 13/11/2026) : `carrier_delivered` (DELIVERED — jamais « reçu »), `carrier_issue`
(EXCEPTION, FAILED_ATTEMPT, RETURNED), `carrier_invalid` (INVALID_TRACKING). Push et messages seulement. Déclencheur
`notifier_suivi_externe` (après un changement de statut ou de code de `suivis_externes`) : une notification par
pré-alerte en attente et par cas (clé `suivi:<pré-alerte>:<type>`), `{{numero}}` porte le nom de l'achat, rien d'un
fournisseur pas VERIFIED et actif, **jamais d'échec du moteur** (erreur au journal des appels). Le travailleur d'envoi
n'est pas touché : le push porte le type, l'application ouvre l'onglet « En route ». Lecture de l'équipe :
`etat_alertes_suivi()` (`tracking.view`). Libellés : `message-carrier_*` (site), `tableau.txt`. Banc :
`essai-alertes-suivi.py`.

**Le suivi des transporteurs vu par l'équipe** (Phase 6, `outils/supabase-supervision-suivi.sql`, dossier validé le
13/11/2026) : l'onglet « Suivi transporteurs » (`admin.html#suivi`, `supervision.js`, `tracking.view`) — santé du moteur,
**à surveiller** (livré par le transporteur depuis plus de 3 jours sans réception, colis reçu chez un autre client que
la pré-alerte, incident, numéro refusé, 30 jours sans nouvelles ; une seule raison par achat, plus « autre client »),
tous les suivis (filtres, 50 par page). Une lecture, `supervision_suivi(filtres, page)` ; la fiche d'un suivi,
`fiche_suivi_externe(suivi)` (événements, journal des appels faits pour ce seul numéro, achats, colis), ouverte par
`data-suivi-id` sur la ligne (`ouvrirFicheSuivi`, `admin.js`) ; la fiche d'un colis a une section « Chez le
transporteur » (`suivi_externe`). **Rien n'est rapproché ni corrigé tout seul** ; aucun statut de colis ne change.
L'administrateur seul (`tracking.manage`) : `piloter_suivi_externe(code, action, motif, valeur)` (arrêter, reprendre,
plafond mensuel ; motif d'au moins 5 caractères, journalisé par `regler_fournisseur_suivi`) et « Suivre un numéro »
(`demander_suivi_externe`, inchangée, quota restant affiché). Noms des clients seulement avec `clients.view`. Copie
démo : `suivisDemo`, `aSurveillerDemo`, `ficheSuiviDemo`… (mêmes heures que `achatDemo`). Bancs :
`essai-supervision-suivi.py` (droits rôle par rôle), `essai-supervision-navigateur.mjs` (formes démo = base).

**Les fenêtres (`<dialog>`) ne se ferment que sur demande** (`admin.js`, bloc des
dialogues) : un clic à côté ne fait rien. Une saisie de l'utilisateur (événement
`isTrusted` dans un formulaire) pose `data-saisie` ; Échap, × ou « Annuler » ouvrent
alors `data-dialogue="abandon"` (« Fermer sans enregistrer ? »), et une fermeture
imprévue du navigateur rouvre la fenêtre. `d.close()` appelé par le code (après un
enregistrement) ferme sans question. Une nouvelle fenêtre n'a rien à faire de plus.

**La langue du tableau de bord** (`tableau-langue.js`, sélecteur
`[data-langue-tableau]` dans la barre, préférence `gse-tableau-langue`) : le
tableau de bord s'écrit en français ; ce fichier remplace à l'écran les textes
qu'il connaît, y compris ceux qu'`admin.js` écrit plus tard (MutationObserver),
plus quelques phrases à trous et les dates. Les traductions sont **celles du site**
(`outils/traductions/<langue>.json`) : `outils/traductions/tableau.txt` liste les
textes du tableau de bord, et `traduire.py` en écrit `assets/js/tableau-textes.js`.
Noms, notes et adresses restent tels quels. **Un texte ajouté au tableau de bord :
sa ligne dans `tableau.txt`, ses trois traductions, puis `traduire.py`.** Aucune logique
ne doit lire un texte affiché pour décider (il peut être traduit) : un attribut
`data-*` le fait. Factures et étiquettes imprimées gardent la langue du client.

**Les rapports** (onglet « Rapport », `admin.html#rapports`, `outils/supabase-rapports.sql`,
dernier de la chaîne) : une période (aujourd'hui, jour, semaine du lundi au dimanche,
mois, trimestre, année, personnalisée ; jours de Santo Domingo, `rapport_bornes`), deux
filtres (statut du colis par groupe, état de la facture) et les données à inclure →
`rapport_donnees`, qui compte tout (définitions d'`analytics_mesures`) et rend les lignes
page par page (50 à l'écran, 2 000 au plus pour le papier). Un rapport enregistré
(table `rapports`, aucune lecture ni écriture directe) n'est que sa **définition** ; ses
chiffres se relisent à chaque ouverture, avec SES dates. Factures « supprimées » et colis
supprimés : lus dans `journal_audit` (une facture ne se supprime qu'avec le compte de son
client), jamais comptés dans le facturé. L'activité est `journal_audit`, filtrée ligne à
ligne par la permission de ce dont elle parle. Permissions : `reports.view` (voir,
imprimer, PDF), `reports.create` (administrateur, gérant), `reports.edit` et
`reports.delete` (administrateur) ; supprimer un rapport n'efface que lui (journal
`rapport.suppression`). Impression et PDF : `impression.js` (options `pied` et
`numeroter` : pied de page et « Page 2 / 5 » par `@page`), le PDF est celui de la
fenêtre d'impression ou de l'application de bureau — aucune bibliothèque. Copie démo :
`donneesRapportDemo`, `bornesRapport`… ; `essai-rapports.py` / `essai-rapports.js`.

### Le centre comptable (`docs/accounting-center/`, `outils/supabase-compta.sql`)

Cahier des charges du propriétaire (01/12/2026), phases 0 à 8 : lire
`docs/accounting-center/ACCOUNTING_CENTER_MASTER_PROMPTS.md`, puis `IMPLEMENTATION_STATUS.md` et
`TEST_RESULTS.md` avant d'y toucher. Partie double, **devise de la comptabilité : DOP** ; une ligne garde
son montant et sa devise d'origine (USD, DOP, HTG) et reçoit à la publication l'**instantané** d'un taux
VÉRIFIÉ (`compta_taux_change`, sens « DOP pour 1 unité ») ; sans taux vérifié, l'écriture reste un
brouillon (`RATE_MISSING`), jamais un taux deviné. Une écriture publiée est équilibrée en DOP (écart
d'arrondi de conversion, au plus 1 centime par ligne étrangère, sur le compte système `ecarts_arrondi`)
et **ne se modifie ni ne s'efface** (déclencheurs, même depuis le SQL Editor) : on l'extourne
(`compta_extourner_ecriture`, motif, mêmes taux). Mois clôturé = aucune écriture (`compta_changer_periode`,
`accounting.close`). Une écriture née d'une opération porte une clé de source unique (`cle_source`) :
rejouée, elle rend la même. Les références vers colis, factures, paiements et clients n'ont **pas de clé
étrangère** (ces tables suivent les comptes en cascade). Tables fermées ; fonctions `compta_*` sous
`accounting.view` / `.post` / `.manage` / `.close` ; les aides `*_interne` ne sont ouvertes à personne.
Le plan comptable posé est un plan de départ, à valider par un comptable. Pas de copie démo de la comptabilité. Banc : `essai-compta.py`.
Phase 2 (`supabase-compta-tarifs.sql`) : `tarifs_livre` (promotions et tarif du transporteur, 169 DOP/lb HT et DO
en aérien ; maritime sur devis = coût « à saisir ») ; à la **première facture** d'un colis, le déclencheur
`compta_envoi_facture` (sur `facture_lignes`) note son **instantané** dans `compta_envois` (poids exact, tarif,
promotion, produit USD, coût DOP), immuable sauf la facture qui le porte (regroupements) ; il ne fait **jamais**
échouer une facture (`compta_anomalies`). Pas de rattrapage des colis facturés avant. Aucune écriture publiée
avant la Phase 3. Banc : `essai-compta-tarifs.py`.
Phase 3a (`supabase-compta-clients.sql`) : **créance dès la facture, revenu à l'encaissement** (décision du
propriétaire). Rien ne se passe avant `compta_demarrer(date, motif)`. Déclencheurs **différés** (contrainte
`deferrable initially deferred`) sur `factures` (`compta_suivre_facture` : créance 1200 / 2160 par **écart**
entre ce qui doit y être et ce qui y est) et `paiements` (`compta_suivre_paiement` : trésorerie selon
`compta_moyens`, puis 2160 → produits 4100 / 4200 / 4900 au prorata ; annulé = extourne). Écriture automatique =
brouillon puis publication tentée (`compta_ecrire_auto`) ; un taux vérifié publie ce qui attendait. Jamais
d'échec d'une facture ni d'un paiement (`compta_anomalies`, `compta_rattraper`). Banc : `essai-compta-clients.py`.
Phase 3b (`supabase-compta-fournisseurs.sql`) : fournisseurs (dont le transporteur), factures fournisseurs
(numéro unique par fournisseur, colis du transporteur), paiements (jamais de trop-payé), dépenses (soumises par
`expenses.create`, approuvées par `expenses.approve`) ; **dette à la facture, charge au paiement** (miroir des
revenus, à valider) ; trésorerie = comptes **11xx** ; rien ne s'efface (`RECORD_LOCKED`). Ce fichier **redéfinit
`compta_rattraper_interne`** : relancer `supabase-compta-clients.sql` impose de le relancer. Banc :
`essai-compta-fournisseurs.py`.
Phase 4 (`supabase-compta-devises.sql`) : une créance ou une dette en devise garde sa **valeur historique** en DOP ;
la ligne qui la solde la porte (`compta_lignes.dop_fixe`, seulement pour les écritures de la base, drapeau
`goship.compta_interne`) et l'écart du règlement va au **change réalisé** (6900, `compta_ecritures.solde_change`).
`noter_devise_recue` (MonCash en HTG, Azul en DOP) refait l'écriture du paiement (`paiement:<id>:devise`). Change latent :
non fait. Ce fichier **redéfinit sept fonctions** des fichiers 40, 42 et 43 : les relancer impose de le relancer.
Lectures `compta_convertir`, `compta_change_realise`, `compta_marge_brute` (« Marge brute (pas le bénéfice net) »).
Points à valider : `docs/accounting-center/ACCOUNTANT_REVIEW.md`. Banc : `essai-compta-devises.py`.
Phase 5 (`assets/js/compta.js`, onglet `admin.html#comptabilite`, `accounting.view`) : dix rubriques (vue d'ensemble,
écritures et leur fiche `data-dialogue="compta-ecriture"`, balance, clients, fournisseurs, dépenses, trésorerie, taux,
périodes, plan) et une fenêtre de saisie commune (`compta-formulaire`). `API.admin.compta` (table `COMPTA_FONCTIONS` →
fonctions `compta_*`) ; **la copie démo refuse tout (`DEMO_COMPTA`)** et l'onglet le dit : aucun chiffre inventé.
Aucun total dans la page. Banc : `essai-compta-navigateur.mjs` (base d'essai `essai-mobile.py --serveur`).
Phase 6 (`supabase-compta-fiscal.sql`, rubrique « Fiscalité », `tax.view` / `tax.manage`) : **préparation pour le
comptable, rien n'est transmis à la DGII**. Règles fiscales datées et vérifiées avec leur source (`fiscal_regles`,
**aucune valeur dans le code ni posée par la migration**), séquences NCF autorisées saisies pour contrôler (**aucune
fonction ne tire ni n'invente un NCF**), données fiscales des achats et des ventes, NCF annulés (immuables), rapports
606 / 607 / 608 / 609 avec avertissements (`fiscal_rapport`), export journalisé (`fiscal_exporter`), revue du comptable
par mois (`fiscal_mois` : un mois revu est fermé aux saisies). 612 et 613 non préparés. Mention « Brouillon —
préparation pour le comptable, non transmise à la DGII » partout. Banc : `essai-compta-fiscal.py`.
Phase 7 (`supabase-compta-rapprochement.sql`, rubriques « Rapprochement », « États financiers », « Contrôles ») :
relevés de banque importés (CSV lu par la page, vérifié par la base) **immuables**, doublons écartés par empreinte ;
`banque_rapprocher` lie une ligne de banque à des lignes comptables publiées de **somme exacte** (un écart est refusé,
jamais absorbé), **sans toucher aucune écriture ni ligne du relevé** ; défaire / écarter motivés, journalisés.
`compta_resultat`, `compta_bilan`, `compta_flux_tresorerie`, `compta_grand_livre` : écritures publiées, DOP, brouillons
comptés à part. `compta_controles`, `compta_avant_cloture`. Écrire `bank.reconcile`, lire `accounting.view`. Bancs :
`essai-compta-rapprochement.py` ; `essai-production.py` sauvegarde et restaure une base avec de la comptabilité.
Phase 8 : recette des 17 parcours du cahier sur toute la chaîne (`essai-compta-recette.py` : aucun doublon, tout
équilibré, instantanés figés, **aucune requête sortante**), « Nouvelle écriture » à l'écran (`compta_creer_ecriture`,
`accounting.post` ; ouverture avec `accounting.manage`). Exploitation : `docs/accounting-center/OPERATIONS_GUIDE.md` ;
rapport de préparation (fait, éprouvé, non éprouvé, à valider, à autoriser) en tête de `IMPLEMENTATION_STATUS.md`.
**La vue d'ensemble en cartes** (`outils/supabase-compta-tableau.sql`, demande du propriétaire du 10/12/2026) : une lecture,
`compta_tableau(du, au)` (`accounting.view`, 366 jours au plus), rend les six chiffres de tête (produits, charges, résultat,
trésorerie, créances, dettes) avec la période précédente de même longueur et leur variation (null contre zéro), leurs séries
jour par jour, les produits et la trésorerie par compte, la marge brute de `compta_marge_brute` (taux null sans produit du
transport), les échéances des fournisseurs (en retard, puis 45 jours) et les six dernières écritures publiées — mêmes
définitions que `compta_resultat`, `compta_tresorerie`, `compta_bilan` (`essai-compta-tableau.py` les compare). La page
(`ONGLETS.synthese` de `compta.js`) ne fait que la dessiner avec `assets/js/graphiques.js` (`window.GoshipGraphiques` :
courbes, colonnes, tendance, anneau, répartition, calendrier du mois, frise, panneau ; classes `gs-ai__*` de `tableau.css`,
la vue porte `gs-ai`) ; une base sans la fonction garde l'ancienne vue (`syntheseClassique`). Banc navigateur : section 6d
d'`essai-compta-navigateur.mjs`.

### Analytics

`outils/supabase-analytics.sql` (onglet `admin.html#analytics`) : ce qui
s'est passé, période contre période précédente — le tableau de bord dit ce
qui se passe maintenant. Fonctions de **lecture** (`analytics_synthese`,
`_serie`, `_operations`, `_clients`, `_finances`, `_routes`, `_scanner`,
`_qualite`), toutes sous `reports.view` ; les aides (`bornes_analytics`,
`analytics_mesures`, `creances_au`, `statistiques_durees`…) ne sont ouvertes
à personne. Mêmes définitions que la vue générale pour les mêmes chiffres
(`essai-analytics.py` le vérifie). Une variation contre zéro vaut `null`,
jamais Infinity ; une donnée non suivie (dépenses, dettes, résultat, scans
échoués, origine, cause d'action requise) porte `suivi: false` plutôt qu'un
zéro. Aucune prévision, aucun classement du personnel. Copie démo dans
`api.js` (`analyticsDemo`, `bornesAnalytics`, `comparerValeurs`…),
comparée par `essai-analytics.js --formes` / `--periodes`. La page garde une
réponse une minute (`lireAnalytics`), pas de temps réel.

### App Intelligence (`docs/app-intelligence/`, `outils/supabase-app-intelligence.sql`)

Vue d'affaires et d'usage de l'application, **réservée au propriétaire** : table fermée
`app_proprietaires` (deux titulaires au plus, ajoutés au SQL Editor, journalisés) et la même session
que le reste du tableau de bord (`session_double_auth_ok` : le code si le titulaire a vérifié un appareil
ou si la double authentification est obligatoire ; D1 révisée le 10/12/2026) (`est_proprietaire`,
`exiger_proprietaire` ; aucune permission de rôle ne l'ouvre). Seule
porte ouverte aux visiteurs : `enregistrer_evenements_app` (trois événements sans compte, lots de 50 et
32 Ko au plus, propriétés de la liste blanche seulement, plafonds par installation ; l'équipe n'est
jamais mesurée, d'après la liste de son rôle et non `peut()`). Lectures `ai_*` : aucune donnée
personnelle, taux masqué sous 5 comptes, `suivi: false` plutôt qu'un zéro. L'import des stores
(`importer_metriques_store`) n'est ouvert qu'au rôle de base de données `goship_import_stores`
(`outils/supabase-import-stores.sql`, n° 52, Phase D, D6 = GitHub Actions le 14/12/2026 : né sans connexion,
ouvert par le propriétaire ; `controle-securite.sql` section 14 ; `restaurer.sh` le recrée sans connexion) ;
`.github/workflows/stores.yml` (éteint tant que `SYNCHRO_STORES` ≠ `oui`) lance `outils/stores/google_play.py`
(rapports d'installations du bucket de la Play Console, noms natifs gardés, empreinte par valeur ; refuse
toute autre identité que ce rôle). `store_correspondances` reste vide jusqu'aux vrais fichiers. `effacer_traces_app`
(déclencheur sur `clients.supprime_le`) efface avec le compte ; `supprimer_mon_compte` n'est pas redéfinie.
Statut : **Phases E et F sur base jetable et en mode démo seulement** ; ni préproduction ni production sans
autorisation écrite nommée. Onglet : `app-intelligence.js` (`API.admin.appIntelligence`, table `AI_FONCTIONS`
d'`api.js`) ; les seuils des alertes (D14) ne s'y modifient pas. **La copie démo refuse tout**
(`DEMO_APP_INTELLIGENCE`) : aucun chiffre inventé. Une phrase que renvoie une lecture `ai_*` (`note*`, `raison`)
demande sa ligne dans `tableau.txt` (le banc le vérifie). Bancs : `essai-app-intelligence.py`,
`essai-app-intelligence-navigateur.mjs` (nourri des réponses réelles écrites par le premier), `essai-import-stores.py`
(Phase D : rôle, script, doublure de Cloud Storage, workflow, restauration).

### L'application de bureau (`bureau/`)

Une coquille Electron autour de `admin.html` **du site** (chargé en ligne,
pas copié) : ni données métier, ni règles, ni permissions à elle. C'est la
seule partie du dépôt avec des dépendances npm (`bureau/node_modules`, ignoré)
et une construction (GitHub Actions, `.github/workflows/bureau.yml`) ; le site
reste sans build. `deploy.yml` exclut `bureau/` de GitHub Pages.

- Le site ne connaît que `window.GoshipBureau` (`bureau/src/pont.js`) :
  `contrat`, `version`, `plateforme`, `stockageSession`, `imprimer`,
  `journal`, `surCommande`, `sessionChiffree`. Toujours tester sa présence
  (`api.js` : `BUREAU` ; `admin.js` : `BUREAU`, `BUREAU_CONTRAT_MIN`) : dans un
  navigateur il n'existe pas, et rien ne doit changer.
- Une fonction de plus dans le pont → `contrat` + 1, nouveaux installateurs,
  **puis** `BUREAU_CONTRAT_MIN` dans `admin.js`.
- Chaque message IPC est revérifié (`securite.expediteurSite`) ; jamais de
  commande générique (shell, fichiers). Pages locales par `goship-app://`,
  pas `file://`.
- Un scan fait depuis l'application porte `poste`, `plateforme`,
  `version_bureau` dans ses métadonnées (`avecPoste`, `api.js`, des deux côtés).
- Adresse du site : `bureau/config/environnements.json`, nulle part ailleurs.
- **Mises à jour signalées** (02/12/2026) : `deploy.yml` écrit `version.json` dans la copie publiée
  (`outils/production/version_publiee.py` : empreinte du site, dernière publication GitHub
  `bureau-vX.Y.Z`) ; celui du dépôt est neutre (site vide : aucun bandeau). `admin.js` (« Les mises à
  jour ») le relit : site remis en ligne → bandeau `data-site-nouveau` (*Actualiser*, jamais pendant une
  saisie) ; dans l'application, version publiée plus récente que `BUREAU.version` → `data-bureau-nouveau`
  (*Télécharger*, adresses GitHub seulement). Une coquille changée = `version` de `bureau/package.json`
  + 1 : `bureau.yml` (job `publier`, sur `main`) crée la publication avec les trois installateurs puis
  relance la mise en ligne. Jamais d'installation silencieuse (applications non signées). Bancs :
  `version_publiee.py --essai`, `essai-mises-a-jour-navigateur.mjs`.
- Essais : `bureau/essais/essai-bureau.js` (Playwright + Electron, jamais en
  root) et `essai-paquet.js` ; le site d'essai (`serveur-essai.js`) sert un
  `config.js` vide. Voir `bureau/LISEZ-MOI.md`.

### Colis : destination, étiquette, journal (`outils/supabase-corrections.sql`)

**Le pays et la ville de livraison sont deux champs distincts et obligatoires**
(`pays_destination`, `destination`) : `regles_colis` refuse une ville vide à la création et
quand la destination change (`CITY_REQUIRED`) ; un ancien colis sans ville reste modifiable.
Pour HT et DO, `admin.js` impose une ville de `lieux.js` (`reconnaitreVille`). L'adresse de
livraison (`colis.adresse_livraison`, facultative) est celle du colis, **jamais** l'adresse du
profil du client. **L'étiquette ne lit que `CHAMPS_ETIQUETTE`** (`impression.js`) : ni
`adresse_client`, ni `ville_client`, ni `pays_client` ; elle imprime la date d'enregistrement
(`cree_le`, calendrier de Santo Domingo), jamais la date d'impression.

**Le journal d'audit** (`journal_audit`) garde le motif (`motif`, posé par une fonction de
service avec `set_config('goship.motif', …, true)`, repris par `auditer`) et **ne se modifie ni
ne s'efface** (déclencheurs `journal_immuable`, même depuis le SQL Editor ; un banc d'essai qui
doit dater des lignes lève ce déclencheur le temps d'un update, voir `essai-rapports.py`).
`modifier_colis` lit `p_champs.motif`. Lecture : `historique_modifications(...)`, sous
`audit_logs.view` (administrateur seulement), affichée dans l'onglet Rapports (« Historique des
modifications ») ; le client n'y a jamais accès. Copie démo : `journaliser(…, motif)`,
`historiqueModifications`. Bancs : `essai-corrections.py`.

### Les notifications (`outils/supabase-notifications.sql`, `docs/notifications.md`)

Événement → règle → notification → envois → statut, tout dans la base. Les
déclencheurs sur `colis_historique` (étapes publiques) et `evenements_facturation`
créent, dans la même transaction, la notification (table `notifications`, canal
`app`, clé unique `cle`) et un envoi par canal (`notification_envois`) ; le
travailleur `traiter_notifications()` (pg_cron, chaque minute) les envoie par
pg_net et lit les réponses (3 essais au plus, erreurs définitives jamais
réessayées). **Aucune page n'envoie de message** : ni e-mail, ni WhatsApp, ni
push depuis admin.js, compte.js ou l'application (`envoyer_email_client` et
`envoyer_whatsapp_client` sont fermées aux comptes connectés : les appeler donne une erreur de
permission, même à un administrateur) — elles lisent
`mes_notifications`, `centre_notifications`, `envois_colis`, `regles_notifications`.
Un nouveau type de notification = une ligne dans `notification_regles` + ses
textes dans `notification_textes()` (quatre langues), éprouvés par
`essai-notifications.py` sur toute la chaîne de migrations. Le mode démo n'a pas
de copie du moteur. Ne jamais marquer un envoi
« envoye » ou « livre » sans réponse du fournisseur. Les push passent à « livre »
(ou « echec », téléphone oublié sur `DeviceNotRegistered`) par les accusés de
réception d'Expo, lus toutes les 5 minutes par `lire_accuses_push`
(`outils/supabase-accuses.sql`, `essai-accuses.py`), seulement pour les push
envoyés après son installation (`notification_moteur.accuses_depuis`).
Les e-mails Brevo passent à « livre » ou « echec » (BREVO_EXPEDITEUR,
ADRESSE_INEXISTANTE…) par leurs événements chez Brevo, lus toutes les 5 minutes
par `lire_suivi_courriels` (`outils/supabase-suivi-courriels.sql`,
`essai-suivi-courriels.py`) : Brevo accepte d'abord (201) puis peut refuser en
différé. Sa demande en cours est `suivi_requete`, jamais `accuse_requete`, que
`lire_accuses_push` relit quel que soit le canal.
Un e-mail « ADRESSE_BLOQUEE » reçoit ensuite sa **cause** (`outils/supabase-courriels-bloques.sql`,
07/12/2026) : `lire_causes_blocages` (tâche `goship-causes-blocages`) lit chez Brevo les événements de
l'adresse du client sur 90 jours et garde le dernier événement définitif d'avant le blocage
(`blocage_cause` : `inexistante`, `invalide`, `plainte`, `desinscription`, `inconnue` ; `blocage_le`), rendu
par `envois_colis` (redéfinie ici : relancer `supabase-notifications.sql` impose de relancer ce fichier) et
dit par `admin.js` (`CAUSES_BLOCAGE`). Rien n'est débloqué chez Brevo. Banc : `essai-courriels-bloques.py`.
L'e-mail de « Colis reçu » et « Colis disponible » porte le tableau des détails du colis
(`outils/supabase-courriel-colis.sql`, qui remplace `expedier_envoi` : ne pas relancer
`supabase-notifications.sql` après lui) ; les autres e-mails gardent leur phrase seule. Le pied de tous les e-mails (`courriel_gabarit`) porte les boutons Google Play / App Store
(`outils/supabase-courriel-pied.sql`, réglages `store_android_url` et `store_ios_url`) ; les e-mails de
facture, de paiement et de retard sont coupés (règles, pas de code de page).

**Le lieu de réception d'un colis est obligatoire** (`outils/supabase-lieu-reception.sql`) : `creer_colis`
refuse un colis sans lieu (`LOCATION_REQUIRED`), il n'y a plus de « Miami (Medley), FL » par défaut, ni dans la
base, ni dans le formulaire, ni dans la copie démo. L'e-mail « Colis reçu » le dit (sujet, titre, phrase,
statut : « Colis reçu à Miami », « … à Port-au-Prince », « … en République dominicaine », dans les quatre
langues) à partir du lieu de l'**événement de réception** (`notifications.historique_id`), pas du lieu actuel du
colis. Les textes courts (espace client, push, WhatsApp) disent encore « entrepôt de Miami ».

Le pied de tous les e-mails porte aussi une ligne « Suivez-nous » avec quatre icônes rondes (Facebook,
Instagram, TikTok, WhatsApp : `outils/supabase-courriel-reseaux.sql`, `courriel_reseaux`). Ce sont quatre images
du site (`assets/img/email/*.png`) lues à l'adresse du réglage `courriel_icones_url` (à défaut `site_url`) ; sans adresse https, quatre liens de texte.
Une icône ajoutée : son PNG ici, sa ligne dans `courriel_reseaux`, et une migration de plus (le pied est dans la base).

Le formulaire d'inscription demande aussi le **sexe** (M, F), le **document** (`passeport`, `cedula`) et son **numéro**
(`outils/supabase-identite.sql`). Le sexe et le type sont des colonnes de `clients` (lus par `lire_sexe` et
`lire_type_document`, visibles avec la fiche du client : `API.admin.identiteClient`) ; le numéro, donnée sensible, vit dans
la table fermée `profils_document` (aucune règle de lecture, jamais dans `journal_audit`), normalisé par
`lire_numero_document` (lettres et chiffres, passeport 5 à 20 signes, cédula 6 à 15 chiffres) et lu par `document_client`,
réservée à `clients.edit` (administration, gérance : `API.admin.numeroDocument`). Facultatifs côté base — l'application mobile
déjà installée n'envoie rien de tout cela — et rendus obligatoires par le formulaire du site seulement ; une valeur
inconnue ou illisible est ignorée ; le client ne les modifie pas ; la suppression du compte les efface tous les trois. La **date de naissance**
se tape `jj/mm/aaaa` dans un champ texte (`compte.js` : barres posées toutes seules, `naissanceVersIso`) ; vers la base, elle
part toujours en `AAAA-MM-JJ`.

### Supprimer mon compte (`outils/supabase-compte.sql`)

`supprimer_mon_compte('SUPPRIMER')`, appelée par l'application mobile pour le compte
connecté et lui seul. **On n'efface jamais la ligne du compte** : `clients.id` suit
`auth.users` en cascade, et factures, paiements, pré-alertes suivent `clients` de la même
façon. La fonction vide le profil (nom, e-mail, téléphone, adresse → « Compte
supprimé », `clients.supprime_le`), garde le code client, efface les téléphones et les
pré-alertes en attente, bloque le compte de connexion (e-mail remplacé, mot de passe
retiré, `banned_until`, sessions fermées : l'adresse redevient libre) et journalise
`client.suppression_demandee`. Refusée à un compte de l'équipe (`clients.view`), tant
qu'un colis n'est pas livré ou qu'une facture a un solde. `essai-mobile.py` (section K)
l'éprouve ; la doublure d'`auth` (`essai-services.py`, `DOUBLURES`) a les colonnes et
tables de GoTrue qu'elle touche.

### Continuer avec Google (`outils/supabase-connexion.sql`)

La connexion passe par Supabase Auth (`signInWithOAuth`), rien d'autre : aucune clé Google
dans le dépôt, le fournisseur s'active dans Supabase > Authentication > Providers. Le site
ne montre le bouton (`[data-social]`, connexion et inscription) que si les réglages
publics de Supabase (`/auth/v1/settings`, `external.google`) le disent actif :
`API.fournisseursConnexion()` ; `API.connecterAvec()` part chez le fournisseur et revient
toujours sur `connexion.html` (session dans l'adresse, ou `error=` dit par la page). Un
fournisseur de plus : `FOURNISSEURS` dans `api.js` et son bouton. Le profil d'un compte
Google naît par le même déclencheur (`creer_profil_client`), qui lit le nom et la langue
envoyés par Google (`nom_depuis_metadonnees`, `langue_depuis_metadonnees`, fermées à tous) ;
pays, ville et téléphone manquent : « Mon compte » affiche « Complétez votre profil »
(`[data-completer]`) et ouvre de lui-même le formulaire du profil ; l'application ouvre
l'écran « Mes informations ». E-mails de bienvenue et « Supprimer mon compte » (qui efface
`auth.identities`) n'ont pas changé. `essai-mobile.py` (section L) l'éprouve.

**Pas de pré-alerte sans profil complet** (`outils/supabase-profil-complet.sql`) : le
déclencheur `exiger_profil_prealerte` (avant insertion dans `prealertes`, donc aussi pour
l'écriture directe des anciennes versions de l'application) refuse avec
`PROFILE_INCOMPLETE` tant que `profil_complet(client)` est faux : nom, téléphone, pays et
ville non vides — les mêmes champs que le bandeau du site et la carte de l'application.
Les pré-alertes déjà enregistrées ne sont pas touchées. `essai-mobile.py` (section M).

### Les programmes (anniversaires, Welcome, Refer, GOPOINTS — `docs/programmes.md`)

Quatre migrations (`supabase-naissance`, `-fidelite`, `-anniversaires`, `-campagnes`). Tout se
décide dans la base ; un programme naît éteint ou en brouillon et **aucune valeur commerciale
n'est écrite dans le code** (ni dans `api.js`, ni dans l'application). La date de naissance vit
dans `profils_naissance` (table fermée, jamais dans `journal_audit`). Le solde de points est un
registre immuable (`points_mouvements`, `points_ecrire` verrouille le solde) ; les avantages hors
points sont enregistrés (`recompenses`) et appliqués à la main : la facturation n'est pas touchée.
Les événements qui déclenchent les programmes sont des déclencheurs (`COLIS_RECU`, `FACTURE_PAYEE`,
annulations) qui ne bloquent jamais l'opération (`programmes_erreurs`). Copie démo : `programmesDemo`
et suivants dans `api.js`, comparée par `essai-programmes.js`. Permissions : `birthdays.*`,
`programs.*`, `points.adjust` (un employé n'a aucune donnée de naissance). Interface : onglet
Programmes (`programmes.js`, textes dans `tableau.txt`), « Mes avantages » (`compte.js`). Une page
générée (`admin.html`, `mon-compte.html`…) se modifie dans `outils/generateur/pages/`, jamais seule.

### L'application mobile (dépôt `goship-express-app`)

L'espace client sur téléphone (Expo), cloné dans `application-mobile/` (ignoré ici).
Même règle que le bureau : aucune logique métier, elle lit `mon_resume`,
`mes_factures`, `suivre_colis`, `mes_permissions`, les tables `colis`,
`colis_historique`, `prealertes`, et écrit par `creer_prealerte`,
`enregistrer_appareil` et `supprimer_mon_compte`. `outils/supabase-mobile.sql` ne fait qu'ajouter
`creer_prealerte` (clé d'envoi, doublon, validation) et un index ; l'insert direct
dans `prealertes` reste ouvert pour les versions déjà installées — **ne le ferme pas**
sans une période de transition. Une fonction dont l'application dépend ne se renomme
pas et ne change pas de forme de réponse : les versions déjà installées ne se mettent
pas à jour toutes seules. `essai-mobile.py` rejoue ses requêtes ; `--serveur` sert de
base à ses essais (navigateur, émulateur, simulateur).

## Base de données

Tables : `clients`, `colis`, `colis_historique`, `notifications`,
`prealertes`, `factures`, `facture_lignes`, `paiements`, `factures_numeros`,
`evenements_facturation`, `appareils`, `journal_audit`. Vue
`colis_details` (colis + client). RLS activé partout, ~35 policies.

Les migrations sont dans `outils/*.sql`, à exécuter dans Supabase >
SQL Editor, copiés depuis GitHub avec « Copy raw file » (un aperçu tronqué
donne « unterminated dollar-quoted string »). Ordre : `supabase.sql`,
`supabase-facturation.sql`, `supabase-services.sql`,
`supabase-evenements.sql`, `supabase-scanner.sql`, `supabase-finances.sql`,
`supabase-tableau-de-bord.sql`, `supabase-analytics.sql`, `supabase-mobile.sql`,
`supabase-notifications.sql`, `supabase-production.sql`, `supabase-rapports.sql`, `supabase-compte.sql`, `supabase-regroupement.sql`, `supabase-connexion.sql`, `supabase-profil-complet.sql`, `supabase-frais-service.sql`, `supabase-corrections.sql`, `supabase-naissance.sql`, `supabase-fidelite.sql`, `supabase-anniversaires.sql`, `supabase-campagnes.sql`, `supabase-courriel-colis.sql`, `supabase-courriel-pied.sql`, `supabase-lieu-reception.sql`, `supabase-courriel-reseaux.sql`, `supabase-identite.sql`, `supabase-accuses.sql`, `supabase-suivi-courriels.sql`, `supabase-suivi-externe.sql`, `supabase-moteur-suivi.sql`, `supabase-synchro-suivi.sql`, `supabase-mes-suivis.sql`, `supabase-alertes-suivi.sql`, `supabase-supervision-suivi.sql`, `supabase-double-auth.sql`, `supabase-battement.sql`, `supabase-prealertes-equipe.sql`, `supabase-index-cles.sql`, `supabase-compta.sql`, `supabase-compta-tarifs.sql`, `supabase-compta-clients.sql`, `supabase-compta-fournisseurs.sql`, `supabase-compta-devises.sql`, `supabase-compta-fiscal.sql`, `supabase-compta-rapprochement.sql`, `supabase-suivis-associes.sql`, `supabase-balance-devise.sql`, `supabase-courriels-bloques.sql`, `supabase-app-intelligence.sql`, `supabase-compta-tableau.sql`, `supabase-import-stores.sql` (liste de référence :
`outils/migrations.txt`) — relancer l'un impose
de relancer ceux qui le suivent. Elles sont écrites pour être **rejouables sans risque** :
`add column if not exists`, valeurs par défaut neutres, aucune
suppression. Garde cette propriété pour toute nouvelle migration.

Code client : `GSE-` suivi d'au moins 4 chiffres. `API.normaliserCode()`
ne retient que les chiffres — attention, une adresse e-mail contenant
des chiffres ne doit jamais passer par là.

## Traductions

Les pages traduites sont des **copies complètes** dans `en/`, `es/`,
`ht/`. `outils/traduire.py` et `outils/traductions/` servent à les
régénérer. `admin.html` n'a pas de copie traduite : il s'écrit en
français et `tableau-langue.js` l'affiche en anglais, espagnol ou créole.

Speed Express, le projet frère, fonctionne tout autrement
(dictionnaires JS à l'exécution) — ne transpose pas d'un projet à
l'autre.

## Travailler et vérifier

Ouvre `Voir le site en local.command`, ou sers le dossier. Le mode démo
s'active tout seul en local, **sans configuration** — or `config.js`
contient les vraies clés : servi tel quel, même en local, le site parle à
la base de production. Pour un essai automatisé, remplace `config.js` par
une configuration vide (interception de requête) et coupe tout appel à
`*.supabase.co`.

Bancs d'essai : `outils/essais-services/` (règles métier et moteur
d'événements, SQL + démo, migration depuis la version publiée),
`outils/essais-sql/` (e-mails, factures client), `outils/essais-codes/`
(QR, Code128). Tous tournent sans toucher la vraie base.

Déploiement : **GitHub Pages depuis `main`**. Un `git push origin main`
met le site en ligne. Les commits vont directement sur `main` — pas de
branche pour un changement ordinaire.

**Cache des scripts et feuilles de style** : dans la copie qui part en ligne (`_site`),
`deploy.yml` ajoute à chaque lien `assets/css/…` et `assets/js/…` des pages l'empreinte
du fichier (`?v=` + 10 signes du SHA-256, `outils/production/versionner.py`, puis
`--verifier`) ; le `.htaccess` (gabarit `HTACCESS` de `build.py`) ne garde un an que ces
liens-là, tout le reste est `no-cache`. **Le dépôt n'a jamais d'empreinte** (liens nus,
vérifié par `essai-versionner.py`) : rien à faire quand on modifie un script. Une adresse
en `.html` n'est plus renvoyée vers l'adresse propre (un aller-retour de moins par lien) ;
la balise `canonical` désigne l'adresse propre. **Les liens entre pages prennent l'adresse
propre dans la copie publiée seulement** (`outils/production/liens_propres.py`, appelé par
`deploy.yml` puis `--verifier`, banc `essai-liens-propres.py`) : `nos-services.html` →
`nos-services`, `index.html` → `./`. Le dépôt garde ses liens en `.html` (le site doit
s'ouvrir depuis le disque) ; `admin.html` n'est jamais réécrit.

**Informations légales** (`legal-information.html`, demande du propriétaire du 07/12/2026) : page guide
(`legal-information.guide.html`, même adresse dans les quatre langues), liée depuis le pied de toutes les
pages (`PIED_CONFIDENTIALITE` dans `build.py`) et depuis le Profil de l'application. Elle ne dit que ce que
portent les certificats ; Goship Express est une SRL dominicaine et n'est pas propriétaire de l'entrepôt de
Miami (exploité par un partenaire). Les trois PDF de `assets/documents/legal/` sont les copies caviardées
fournies par le propriétaire, **réécrites en une seule révision** par `outils/documents-legaux/nettoyer_pdf.py`
(les fichiers fournis gardaient, dans leurs révisions précédentes, des données caviardées) : ne jamais déposer
un PDF fourni tel quel, ni un original non caviardé, dans le dépôt (public). Banc :
`essai-documents-legaux.py` (`--originaux` : comparaison au pixel avec les fichiers fournis, gardés hors du
dépôt ; `--interdits` : textes caviardés à chercher, liste gardée hors du dépôt).

**Les pages guides** (rapport SEO du 19/11/2026) : `envoi-colis-haiti`,
`envoi-colis-republique-dominicaine`, `adresse-miami`, `tarifs`, `faq`. Chacune répond à
une recherche de nos clients. Écrites dans `outils/generateur/pages/*.guide.html`,
listées dans `GUIDE_PAGES` (`build.py`, titre de 65 signes au plus, sinon arrêt), habillées
par les classes `gs-guide-*` de `site.css`, liées depuis le pied de page (`liens_du_pied`).
Rien n'y est inventé : un délai, un prix ou un service qui change sur le site ou dans
`API.tarifs` se change aussi là. Un texte ajouté : ses trois traductions dans
`outils/traductions/*.json`. Les skills d'audit SEO (`/seo`, `/keyword-finder`, `/page-writer`) vivent dans `.claude/skills/` (exclu de la publication), copiés tels quels du pack du 05/11/2026 : leur dossier de travail `seo-work/` est ignoré par git, et `/page-writer` modifie les sources (`outils/generateur/`), jamais une page générée. Les skills publicitaires (`/ads`, `ad-writer`, `ad-images`, pack du 05/11/2026) y sont aussi, copiés tels quels : aucun ne peut modifier un compte publicitaire (Meta en lecture seule), leurs clés vivent hors du dépôt (`~/.config/claude-skills/keys.env`, ou un secret de l'environnement dans le cloud), et leur dossier `ads-out/` est ignoré par git. Les skills des réponses de l'IA de Google (`/search`, `search-fixer`, `search-tracker`, pack du 12/11/2026) aussi : rien n'est modifié sur le site ou la fiche Google sans un oui à la correction exacte, et leur dossier `search-work/` est ignoré par git. Les skills de prospection (Lead Finder du 12/11/2026 : `/lead-finder`, `profile-builder`, `email-finder`, `lead-sender` ; Lead Gen du 05/11/2026 : `/leads`, `lead-emails`, `humanizer`) aussi : aucun envoi sans un lot approuvé par le propriétaire avec un code que Claude ne lit pas, ligne de désinscription, adresse postale et liste d'exclusion obligatoires ; leurs dossiers `finder-out/`, `leads-out/` et `queue/` (données personnelles) sont ignorés par git. Le skill `/graphify` (Graphify, 03/12/2026) y est aussi, posé par `graphify install --project` : il fait du dépôt un graphe interrogeable (`graphify query`, `path`, `explain`) ; l'outil `graphifyy` est installé par le script de l'environnement cloud, à la version relue (0.9.125), pas par le dépôt. Son dossier `graphify-out/` (carte complète du code) est ignoré par git et ne doit jamais partir en ligne. Ses crochets et ses règles de `CLAUDE.md` n'ont pas été gardés. **Polices servies par le site** (`assets/fonts`,
`@font-face` en tête de `site.css`, préchargées par `build_head` : `POLICES_PRECHARGEES`) : plus de Google
Fonts, la CSP n'autorise que `'self'` pour les polices et les styles ; une icône Material de plus = retélécharger
le sous-ensemble (`assets/fonts/LICENCES.txt`). Photos Unsplash : `srcset` et `sizes`
posés par `build.py` (`unsplash_tailles`) ; une page sans photo prend l'aperçu de
l'accueil (`OG_IMAGE_DEFAUT`). Les photos du carrousel de l'accueil sont servies par le site
(`assets/img/photos/accueil-*`, WebP à plusieurs largeurs, la première préchargée) ; `traduire.py`
réécrit aussi les `srcset` des traductions.

### La production (`docs/production/`, `outils/production/`)

Tout ce qui sert à mettre en ligne, surveiller, sauvegarder, restaurer et
revenir en arrière. **L'état GO / NO-GO est dans `docs/production/go-no-go.md`** :
le lire avant de toucher à la base de production. `deploy.yml` refuse de
publier un fichier de travail (`.md`, `.sql`, `.py`, clés, sauvegardes) ou une
clé secrète, puis vérifie le site publié (`surveiller.sh`). Les contrôles
`controle-securite.sql` et `controle-integrite.sql` sont en lecture seule ;
`sante()` (`supabase-production.sql`) et `battement()` (`supabase-battement.sql` : toutes les
30 min par pg_cron, `sante()` + tâches `goship-…` en échec → Healthchecks.io, `/fail` sinon ;
adresse `battement_url` dans le coffre, `hc-ping.com` seulement) sont les fonctions ajoutées pour
la surveillance ; GitHub ne lance `surveillance.yml` qu'environ toutes les 6 h, la base donne le
rythme (`docs/production/monitoring.md`, « Healthchecks.io »). Une migration qui ajoute une fonction ouverte aux visiteurs doit
l'ajouter à la liste blanche de `controle-securite.sql` (section 6), sinon le
contrôle la signale. `essai-production.py` éprouve tout cela, sauvegarde et
restauration comprises. Changements notables : `CHANGELOG.md` (non publié).

**Sauvegardes** (le projet reste sur l'offre gratuite de Supabase, sans sauvegarde
fournie) : guide `outils/README-backup.md`. `sauvegarde.yml` chaque jour :
`sauvegarder.sh` (`pg_dump -Fc`, age, SHA-256), `verifier-sauvegarde.sh`,
`stocker.sh` (rclone vers un stockage externe, relecture, rétention 7 avec
garde-fous), puis `epreuve-restauration.sh` sur une base jetable (qu'il habille
lui-même, rôles `anon` / `authenticated` / `service_role` compris : le conteneur du
workflow n'en a aucun) ; `restauration-test.yml` à la demande. Tout ce qui manque ou
échoue rend le workflow **rouge** : ne jamais réintroduire un « avis » vert quand
aucune sauvegarde n'a été faite, ni retirer `defaults: run: shell: bash` de ces
workflows (sans `pipefail`, `stocker.sh … | tee` masque l'échec d'un envoi).
`SUPABASE_DB_URL` passe par `verifier-adresse.sh` (Session pooler 5432 seulement).
`restaurer.sh` exige `RESTORE_TARGET`. Aucun de ces scripts ne connaît le domaine du
site.
Le **code** a sa propre sauvegarde, sur le Mac du propriétaire (launchd) :
`outils/sauvegarde-locale/backup-goship.sh` (dossier du projet → age → B2, dossier
`goship-express/` du bucket ; la base va dans `base-supabase/`). Il doit rester
compatible avec le bash 3.2 de `/bin/bash` et les outils BSD : le job macOS de
`essais.yml` le vérifie (`essai-sauvegarde-locale.sh`). Il ne contient aucun secret.

Messages de commit : une phrase en français qui dit ce que ça change
pour l'utilisateur, pas un préfixe technique. Voir `git log`.

## Pièges

- `.mcp.json` ou tout fichier de config déposé à la racine part en ligne.
- `config.js` contient la clé Supabase : ne la recopie pas dans un
  fichier d'essai qui serait ensuite commité.
- Les montants s'écrivent avec une virgule en français (`40,00 $`) ;
  `API.outils.argent()` s'en charge.
