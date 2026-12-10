# Journal des changements

Une entrée par mise en production (docs/production/releases.md). Ce fichier
n'est pas publié sur le site (`deploy.yml` l'exclut).

Les versions `site-AAAA.MM.JJ` désignent à la fois les pages et l'état de
`outils/` : la chaîne de migrations (`outils/migrations.txt`) à appliquer à la
base **avant** de publier le site.

## Publié le 10/12/2026 — la Comptabilité en cartes (10/12/2026)

La vue d'ensemble de l'onglet Comptabilité devient un tableau en cartes, comme App Intelligence : six chiffres de tête
avec leur variation et leur petite tendance (trésorerie, produits, charges, résultat, ce que les clients doivent, ce qui
est dû aux fournisseurs), produits et charges jour par jour, marge brute en anneau (toujours « pas le bénéfice net »),
produits par compte, entrées et sorties de trésorerie, trésorerie jour par jour et par compte, calendrier des échéances
des fournisseurs, frise des dernières écritures (un clic ouvre la fiche). En clair et en sombre, sur téléphone, dans les
quatre langues. **Migration exécutée en production le 10/12/2026**, avant la mise en ligne : `supabase-compta-tableau.sql` (51e ;
lecture seule, aucune écriture, aucune table ; contrôle obtenu `t | f | t`). Sans elle, l'onglet garde l'ancienne vue d'ensemble. Bancs : `essai-compta-tableau.py`
(25), `essai-compta-navigateur.mjs` (71).

## Publié le 07/12/2026 — pourquoi Brevo bloque l'adresse d'un client (07/12/2026)

Le 07/12/2026, l'avis « Colis reçu » d'un client a échoué avec « adresse e-mail bloquée par Brevo », sans dire quoi
faire. La cause était plus ancienne : l'e-mail de confirmation de son inscription, le 02/12, avait été rejeté par
Gmail (« cette adresse n'existe pas »), et Brevo bloque ensuite l'adresse. **Migration exécutée en production le 07/12/2026** :
`supabase-courriels-bloques.sql` (49e ; contrôle obtenu `3 | 1 | false | true | 1`). Toutes les 5 minutes
(tâche `goship-causes-blocages`), `lire_causes_blocages` lit chez Brevo les événements de l'adresse (90 jours) de
chaque e-mail « ADRESSE_BLOQUEE » des 30 derniers jours et garde la cause et sa date (`blocage_cause`,
`blocage_le`) ; `envois_colis` les rend, et le tableau de bord écrit par exemple « adresse e-mail inexistante,
refusée définitivement le 2 déc. 2026 : demandez au client sa bonne adresse ». Le statut et le code ne changent
pas ; le texte de Brevo n'est pas recopié ; rien n'est débloqué chez Brevo. Sans la migration, le tableau de bord
garde la phrase d'avant. Banc : `essai-courriels-bloques.py` (43).

## Publié le 03/12/2026 — mises à jour signalées dans le tableau de bord et l'application de bureau (02/12/2026)

Le tableau de bord dit quand le site a été remis en ligne pendant qu'il était ouvert (« Le tableau de bord
a été mis à jour », bouton *Actualiser*, jamais pendant une saisie), dans un navigateur comme dans
l'application de bureau. L'application de bureau installée signale une nouvelle version publiée
(« Télécharger X.Y.Z ») : chaque version de `bureau/package.json` devient, sur `main`, une publication
GitHub `bureau-vX.Y.Z` avec ses trois installateurs (Mac Intel, Mac Apple Silicon, Windows), annoncée par
`version.json` (écrit à chaque mise en ligne). Pas d'installation silencieuse : les applications ne sont
pas encore signées. Bancs : `version_publiee.py --essai`, `essai-mises-a-jour-navigateur.mjs`.
Publication `bureau-v1.0.1` faite le 03/12/2026. Correctif du même jour : le `.htaccess` de goshipexpress.net
refusait tout `.json` (fichiers de travail), donc aussi `version.json` ; il le sert désormais, seul et sans cache,
et `surveiller.sh` vérifie qu'il est servi.

## Publié le 02/12/2026 — la Balance d'une facture et la devise de paiement du client (02/12/2026)

**Balance** (facultative) : depuis la fenêtre d'une facture à payer, l'équipe (`invoices.edit`) inscrit un montant que
le client doit payer en plus (un ancien solde…). Il s'ajoute au total, entre dans le « reste à payer », s'imprime sur
sa ligne « Balance ajoutée » ; le motif est obligatoire et gardé au journal. Un regroupement ou une sortie de
regroupement ne la perd jamais. **Devise de paiement** : à l'enregistrement d'un colis, l'employé choisit USD, HTG ou
DOP. La facture reste en dollars ; elle montre en plus son montant dans cette devise (écran, « Encaisser », fiche,
facture imprimée, « Mon compte »), au taux FIGÉ ce jour-là : le dernier taux vérifié de Comptabilité > Taux (HTG =
taux USD ÷ taux HTG), ou un taux saisi à la main (refusé s'il s'écarte de plus de moitié du taux vérifié). Ce taux
n'entre jamais dans la comptabilité. Migration 48 (`supabase-balance-devise.sql`) : **exécutée en
production le 02/12/2026** (accord écrit du propriétaire, sauvegarde à la demande juste avant, contrôle conforme),
avant la publication du site. Bancs : `essai-balance-devise.py`, `.js`,
`-navigateur.mjs`.

## Non publié — plusieurs numéros de suivi pour un même colis (01/12/2026)

Un colis peut porter plusieurs numéros de suivi : celui du premier transporteur (Yun Express pour SHEIN), un
intermédiaire, celui du dernier kilomètre (GOFO jusqu'à Miami). Le numéro lu à la réception reste le numéro principal ;
les autres s'ajoutent depuis la fiche du colis, le formulaire d'enregistrement, l'onglet Pré-alertes ou « Annoncer un
achat » de « Mon compte », avec leur transporteur et leur type. Le colis se retrouve par n'importe lequel d'entre eux
(recherche, poste de scan, suivi public) ; un numéro déjà porté par un autre colis est refusé, jamais un second colis.
Le numéro de commande du magasin est un champ à part. Rien ne s'efface : un numéro se retire avec un motif, et tout est
journalisé. L'étiquette dit lequel est l'initial et lequel est le dernier. Migration 47 (`supabase-suivis-associes.sql`) :
**exécutée en production le 01/12/2026** (accord écrit du propriétaire, sauvegarde juste avant), juste après la
publication du site. Conception :
`docs/suivis-associes.md`.

## Non publié — centre comptable, Phase 8 : recette complète (01/12/2026)

Le centre comptable est éprouvé de bout en bout (les 17 parcours du cahier des charges, sur une base jetable) et toute
la suite d'essais du site est relancée. L'onglet Comptabilité gagne « Nouvelle écriture » (frais bancaires, soldes
d'ouverture, corrections). Guide d'exploitation : `docs/accounting-center/OPERATIONS_GUIDE.md`. Rien n'est en
production : non — **mis à jour le 01/12/2026 : migrations 40 à 46 exécutées en production** (accord écrit du propriétaire, sauvegarde juste avant, contrôles conformes), site publié ensuite. Banc : `essai-compta-recette.py`.

## Non publié — centre comptable, Phase 7 : rapprochement bancaire, états financiers, contrôles (01/12/2026)

L'administrateur importe le relevé de la banque (fichier CSV) et le rapproche des écritures : suggestions, rapprochement
automatique de l'évidence, écart toujours visible jusqu'à l'écriture qui l'explique, rien n'est modifié ni effacé. Le
gérant et l'administrateur lisent le compte de résultat, le bilan, les flux de trésorerie et le grand livre, une liste
de contrôles, et ce qui reste à faire avant de clôturer un mois. La sauvegarde quotidienne contient la comptabilité, et
sa restauration est éprouvée. Migration `outils/supabase-compta-rapprochement.sql` (46e, **non exécutée en
production**). Bancs : `essai-compta-rapprochement.py`, `essai-compta-navigateur.mjs`, `essai-production.py`.

## Non publié — centre comptable, Phase 6 : centre fiscal, préparation pour le comptable (01/12/2026)

Une rubrique « Fiscalité » dans l'onglet Comptabilité (administrateur seulement) : règles fiscales datées, saisies avec
leur source et vérifiées (aucun taux n'est écrit dans le logiciel), séquences de NCF autorisées par la DGII, NCF et
données fiscales des achats et des ventes, NCF annulés, formulaires 606, 607, 608 et 609 préparés avec leurs
avertissements, export CSV noté au journal, revue du comptable mois par mois. Tout porte la mention « Brouillon —
préparation pour le comptable, non transmise à la DGII » : rien n'est déclaré ni transmis, aucun NCF n'est attribué.
Migration `outils/supabase-compta-fiscal.sql` (45e, **non exécutée en production**). Bancs : `essai-compta-fiscal.py`,
`essai-compta-navigateur.mjs`.

## Non publié — centre comptable, Phase 5 : l'onglet « Comptabilité » (01/12/2026)

L'administrateur et le gérant ont un onglet « Comptabilité » dans le tableau de bord : vue d'ensemble (marge brute,
trésorerie, ce que doivent les clients et ce qui est dû aux fournisseurs), écritures et leur détail, balance,
créances, fournisseurs et leurs factures, dépenses à approuver, taux de change, clôture des mois et plan comptable,
dans les quatre langues. Chaque geste dépend de la permission du compte ; en mode démonstration, l'onglet dit qu'il
n'a pas de données. Rien à exécuter en base de plus que les migrations 40 à 44 (**non exécutées en production**) ;
`supabase-compta-fournisseurs.sql` a deux lectures complétées. Banc : `essai-compta-navigateur.mjs`.

## Non publié — centre comptable, Phase 4 : multi-devise (01/12/2026)

Une facture en dollars reste en comptabilité au taux du jour où elle a été émise ; quand elle est payée, l'argent
est compté au taux du jour du paiement, dans la devise vraiment reçue (gourdes MonCash, pesos Azul, à noter sur le
paiement), et la différence est un gain ou une perte de change, à part du chiffre d'affaires. Même règle pour les
fournisseurs payés en dollars. Conversion entre devises, change réalisé de la période, marge brute en pesos
(jamais appelée bénéfice net). Migration `outils/supabase-compta-devises.sql` (44e, **non exécutée en
production**). Banc : `essai-compta-devises.py`.

## Non publié — centre comptable, Phase 3b : fournisseurs, dépenses, trésorerie (01/12/2026)

Fournisseurs (dont le transporteur, qui facture colis par colis), leurs factures (doublons refusés) et leurs
paiements (partiels, jamais de trop-payé), dépenses soumises par le gérant ou l'administrateur et approuvées
par l'administrateur, soldes de trésorerie (caisse, banques, portefeuilles). La dette est notée à la facture,
la charge au paiement. Migration `outils/supabase-compta-fournisseurs.sql` (43e, **non exécutée en
production**). Aucun écran encore. Banc : `essai-compta-fournisseurs.py`.

## Non publié — centre comptable, Phase 3a : créances et encaissements (01/12/2026)

La comptabilité suit ce que doivent les clients dès la facture et compte le revenu **à l'encaissement**
(décision du propriétaire). Migration `outils/supabase-compta-clients.sql` (42e, **non exécutée en
production**) : rien ne change tant que l'administrateur n'a pas fixé la date de démarrage
(`compta_demarrer`) ; ensuite chaque facture et chaque paiement passent leurs écritures d'eux-mêmes,
sans jamais pouvoir faire échouer une facture ou un paiement. Compte de chaque client et créances par
ancienneté, qui concordent avec les factures. Aucun écran encore. Banc : `essai-compta-clients.py`.

## Non publié — centre comptable, Phase 2 : promotion et coût du transporteur (01/12/2026)

L'administrateur allume, change ou éteint une **promotion sur le transport** depuis l'onglet Équipe
(« Tarif du transport ») : tant qu'elle est allumée, chaque nouveau colis prend son tarif (par exemple
4,90 $/lb) au lieu de 5 $/lb ; le formulaire « Enregistrer un colis » le préremplit et le dit. Les colis
déjà enregistrés gardent leur prix. Migration `outils/supabase-compta-tarifs.sql` (41e, **non exécutée en
production**) : `tarifs()` rend le tarif en vigueur, tarif du transporteur 169 DOP/lb (Haïti et République
dominicaine, aérien ; maritime sur devis), instantané comptable de chaque colis à sa facture. Textes dans les
quatre langues. Bancs : `essai-compta-tarifs.py`, `.js`, `-navigateur.mjs`.

## Non publié — centre comptable, Phase 1 : la fondation (01/12/2026)

Base d'une comptabilité en partie double dans la base de GoShip (cahier des charges :
`docs/accounting-center/`). Migration `outils/supabase-compta.sql` (40e de la chaîne, **non exécutée
en production**) : devises (DOP, devise de la comptabilité ; USD ; HTG), taux de change datés et
vérifiés, plan comptable de départ (à valider par un comptable), périodes mensuelles clôturables,
écritures (brouillon, publiée, extourne), immuables une fois publiées, clé de source contre les
doublons, journal. Nouvelles permissions `accounting.*`, `expenses.*`, `bank.reconcile`, `tax.*`
(administrateur ; gérant en lecture). Aucun écran encore, aucune écriture automatique, aucune donnée
existante touchée. Banc : `outils/essais-services/essai-compta.py`.

## Non publié — déconnexion après un moment sans activité (20/11/2026)

Le tableau de bord et « Mon compte » se déconnectent seuls après 5 minutes sans souris, clavier,
toucher ni défilement (`config.js` : `deconnexionTableauMinutes`, `deconnexionCompteMinutes`, 1 à
240). Une minute avant, « Toujours là ? » et un bouton « Rester connecté » ; n'importe quel geste
suffit aussi. Tous les onglets partagent le même compteur ; un ordinateur rouvert après une longue
veille se déconnecte aussitôt. Après coup, l'écran de connexion dit pourquoi. Nouveau script
`assets/js/inactivite.js`, textes dans les quatre langues. Aucune migration. Banc :
`outils/essais-services/essai-inactivite-navigateur.mjs` (horloge simulée).

## Non publié — l'article espagnol « servicio de mensajería » mène au casillero (19/11/2026)

Search Console (25/10 au 17/11/2026) : cette page sort en position 4,8 sur « servicio de mensajería
empresarial », environ 186 affichages par mois, aucun clic. Nouveau titre et description en espagnol
(`outils/traductions/es.json`) ; la conclusion de l'article, dans les quatre langues, renvoie vers
l'adresse à Miami (`build.py`). Aucune migration.

## Non publié — cinq pages pour Google, et des titres qui disent ce que nous faisons (19/11/2026)

Rapport SEO du 19/11/2026 (sans les chiffres de Search Console, pas encore installé). Aucune
migration.

- Cinq pages nouvelles, en quatre langues : envoi vers Haïti, envoi vers la République
  dominicaine, adresse à Miami (« casillero » en espagnol), tarifs (5 $ la livre par
  avion, maritime sur devis, 10 $ par facture, exemples), questions fréquentes. Liées depuis le pied de page de tout le site ;
  « Lire la FAQ » ouvre la nouvelle page.
- FAQ de Contacts corrigée : l'adresse en Floride s'affiche à l'ouverture du compte (plus « envoyez le
  formulaire »), et le prix suit le poids seul, sans poids volumétrique (décision du 19/11/2026).
- Titres de À propos, Nos services, Blog et Contacts : ils disent « colis », « Haïti »,
  « Santo Domingo » au lieu du seul nom de la page.
- Dans le site publié, les liens entre pages mènent à l'adresse propre (`nos-services`), la même
  que la balise canonical et le sitemap (`liens_propres.py`, `deploy.yml`). Le dépôt ne change pas.

## Non publié — la photo de l'accueil servie par le site (17/11/2026)

Décision du CEO du 17/11/2026. Aucune migration.

- La grande photo de l'accueil (et de l'article « entreprise fiable », la même) vient du site
  (`assets/img/photos/accueil-porte-conteneurs-*.webp`, cinq largeurs, WebP qualité 50) et non plus
  d'Unsplash : plus de connexion à ouvrir vers un autre serveur (1,7 s d'attente mesurées sur
  téléphone le 16/11), 118 Ko au lieu de 240 Ko sur un téléphone. Préchargée en tête de page, avant
  les polices. `build.py` : `PHOTOS_LOCALES` ; `traduire.py` réécrit aussi les `srcset`.
- Les autres photos restent chez Unsplash.

Décisions du CEO notées le même jour : D1 (Google Analytics sans bandeau) gardé tel quel ; D2
(WhatsApp) gardé, à configurer plus tard ; D3 : règle gratuite de mots de passe dans Supabase,
pas l'offre Pro ; CAPTCHA plus tard (il bloquerait les versions installées de l'application).

## Lot confort du contrôle qualité (16/11/2026)

Publié le 16/11/2026 (PR #62) ; **migration 39 exécutée en production le même jour**, avant la fusion, sur accord
écrit du CEO (`supabase-index-cles.sql`, contrôle `6 | 0`) — six index sur les clés étrangères signalées par
Supabase, rien d'autre.

- **Polices servies par le site** (`assets/fonts`, `@font-face` en tête de `site.css`, licences dans
  `assets/fonts/LICENCES.txt`) : plus aucun appel à Google Fonts, dont la feuille bloquait l'affichage (1,1 s sur
  téléphone) ; la CSP n'autorise plus que le site pour les polices et les styles.
- **Titres** : un article dont le titre et « — Blog Goship Express » dépassent 65 signes garde son titre seul (39 titres
  trop longs → 6, des titres d'articles eux-mêmes longs) ; trois descriptions ramenées sous 165 signes.
- **Un seul libellé** pour ouvrir un compte : « Créer mon compte » (en-tête, bandeau, accueil), dans les quatre langues.
- **Cibles tactiles** de 24 px au moins (pied de page, bandeau, liens des cartes, fils d'Ariane, « Mot de passe oublié »).
- **Titres de section sans saut de niveau** (pied de page en h2, carte « Où est mon colis ? », conseils d'un article).
- `sonder.sh` : une migration qui n'ajoute que des index est dite « sans témoin ».

Laissés tels quels, expliqué dans la migration : `pg_net` dans le schéma public, les deux règles de lecture des
notifications (pas redondantes), les index « jamais utilisés ». Le champ piège de l'inscription : seul un CAPTCHA
protégerait mieux (nouveau prestataire, à décider).

Essais : `essai-index-cles.py` (12) ; régression ci-dessous.

## L'équipe modifie ou supprime une pré-alerte (16/11/2026)

Publié le 16/11/2026 (PR #61) ; **migration 38 exécutée en production le même jour**, avant la fusion
(`supabase-prealertes-equipe.sql`, contrôle `2 | f | 0`).

- Onglet « Pré-alertes » : **Modifier** (magasin, contenu, numéro de suivi, valeur, mode ; administrateur, gérant,
  employé ; pré-alerte en attente) et **Supprimer** (administrateur ; motif obligatoire ; jamais une pré-alerte
  reçue). Mêmes contrôles qu'à la création ; chaque modification et suppression est au journal d'audit (avant, après,
  motif ; copie complète pour une suppression).
- Un numéro de suivi changé est suivi à nouveau chez le transporteur (si le suivi automatique est allumé).
- L'équipe ne peut plus modifier ni effacer une pré-alerte en direct, sans trace ; le client garde ses droits
  (application mobile).

Essais : `essai-prealertes-equipe.py` (45), `essai-prealertes.js` (73), `essai-prealertes-navigateur.mjs` (45).

## Lot 1 du contrôle qualité : double authentification de l'équipe et surveillance (16/11/2026)

Publié le 16/11/2026 (PR #60), sur accord écrit du CEO ; **migrations exécutées en production le même jour**, avant la fusion :
`supabase-double-auth.sql` (36e ; contrôle attendu `4 | f | f | t`) et `supabase-battement.sql`
(37e ; contrôle attendu `1 | f | 1 | f`, puis `t` une fois l'adresse de Healthchecks posée).

- **Double authentification de l'équipe** (code à 6 chiffres, Google ou Microsoft Authenticator) :
  bandeau « Protégez votre compte », inscription par QR code, code demandé à chaque connexion,
  état de chacun dans l'onglet Équipe. La base refuse toute permission de l'équipe à une session
  sans code d'un compte qui a un appareil ; l'administrateur peut ensuite la rendre obligatoire
  pour toute l'équipe (motif, journalisé). Clients et application mobile : rien ne change.
- **Battement de la base vers Healthchecks.io** toutes les 30 minutes (pg_cron) : la file des
  e-mails et les tâches planifiées ; silence ou `/fail` → alerte. Guide de mise en place (deux
  contrôles, `battement_url`, `HEARTBEAT_URL`) dans `docs/production/monitoring.md`.

Essais : `essai-double-auth.py` (45), `essai-double-auth-navigateur.mjs` (28), `essai-battement.py`
(22) ; chaîne : `controle-securite.sql`, `sonder.sh`, `essais.yml`, README, CLAUDE.md,
`docs/production/database.md`.

## Lot 2 du contrôle qualité : vitesse et contraste (16/11/2026)

Aucune migration, aucune donnée touchée.

- **Plus de renvoi des adresses en `.html`** (`.htaccess`) : chaque lien interne coûtait un aller-retour de plus (1 à 2 s sur un téléphone). La page est servie directement ; sa balise `canonical` désigne toujours l'adresse propre. Le renvoi de `www`, de la barre finale en trop et les adresses propres restent.
- **Scripts et feuilles de style gardés un an** : dans la copie publiée seulement, `deploy.yml` ajoute à chaque lien l'empreinte du fichier (`?v=…`, `outils/production/versionner.py`, puis `--verifier`) ; le `.htaccess` ne garde longtemps que ces liens-là. Un fichier changé change d'adresse. Le dépôt garde des liens nus. `surveiller.sh` suit les liens versionnés.
- **Photos Unsplash** : `srcset` et `sizes` sur toutes (cartes, bandeaux), plus seulement sur la grande photo d'accueil.
- **Aperçu de lien** : les 82 pages sans photo prennent celle de l'accueil (`og:image`, `twitter:card`), connexion et inscription comprises.
- **Contraste de l'orange** : l'orange des textes et boutons passe de `#f4600d` (3,2:1 sur blanc) à `#c2410c` (5,2:1) ; l'orange vif reste sur le bandeau bleu nuit et dans les graphiques. Gris secondaires assombris. axe : 0 défaut de contraste sur les pages publiques, le tableau de bord et « Mon compte ».

Essais : `essai-versionner.py` (16, dans `essais.yml`), copie publiée chargée dans un navigateur (aucun 404, aucune erreur), axe sur 12 pages, bancs navigateur et démo.

## Non publié — Phase 6 du suivi universel : le suivi des transporteurs vu par l'équipe (13/11/2026)

**Migration à passer**, après les 34 premières et **sur décision écrite du CEO** : `supabase-supervision-suivi.sql` (35e ; contrôle attendu `3 | 1 | false`). Elle n'ajoute que trois fonctions et un index, ne change aucune table, aucune donnée, aucune fonction existante, et se relance sans risque.

- **Onglet « Suivi transporteurs »** du tableau de bord (administrateur, gérant, employé) : la santé du moteur (fournisseur, quota, arrêt, retard, erreurs, notifications), **à surveiller** (livré par le transporteur depuis plus de 3 jours sans réception à Miami, colis reçu chez un autre client, incident, numéro refusé, 30 jours sans nouvelles), tous les suivis avec recherche, filtres et pages de 50.
- **La fiche d'un suivi** : ce que dit le transporteur, ses achats, son colis, sa chronologie, le journal des appels faits pour ce seul numéro ; la fiche d'un colis montre « Chez le transporteur ».
- **L'administrateur seul** arrête ou reprend le suivi, change le plafond mensuel (motif obligatoire, journalisé) et suit un numéro à la main (quota restant affiché).
- Rien n'est rapproché ni corrigé tout seul ; aucun statut de colis ne change ; « livré » par le transporteur n'est jamais « reçu ».

Essais : `essai-supervision-suivi.py` (57, droits rôle par rôle), `essai-supervision-navigateur.mjs` (45). `controle-securite.sql` (migration 35), `sonder.sh`, `essais.yml`, README, CLAUDE.md et `docs/production/database.md` connaissent le 35e fichier.

## Non publié — la sauvegarde quotidienne ne s'arrête plus quand la base écrit pendant la copie (13/11/2026)

Le 13/11 à 13 h 13 UTC, l'épreuve de restauration a échoué : une ligne du journal du suivi externe, écrite entre la copie et le comptage des lignes, faisait promettre au manifeste 27 lignes quand la copie en contenait 26. La copie elle-même était bonne. `sauvegarder.sh` lit désormais l'état promis (lignes par table, séquences, comptes) **avant et après** les deux copies et ne garde que des copies entre lesquelles rien n'a bougé ; sinon il recommence (cinq fois au plus, 20 s d'écart), puis échoue franchement. Essai : `essai-production.py` (section F, trois cas de plus : écriture pendant la copie, manifeste égal à la copie, base qui change sans cesse).

## Phase 5 du suivi universel : l'application mobile et les notifications des transporteurs (13/11/2026)

**Migration exécutée en production le 13/11/2026** (décision écrite du CEO, après la sauvegarde 59, verte, restauration d'épreuve comprise), après les 33 premières : `supabase-alertes-suivi.sql` (34e ; contrôle obtenu `3 | 0 | 12 | 1 | false`, empreintes des deux fonctions identiques à une installation jetable). L'application est partie sur le canal « preview » ; le canal « production » et l'allumage des trois règles attendent une nouvelle décision écrite du CEO. Elle n'en remplace aucune, ne change aucune donnée existante, repose la contrainte des sources de règles avec `suivi_externe`, et se relance sans risque.

- **Trois notifications des transporteurs**, **éteintes à l'installation** : livré par le transporteur (jamais « reçu »), incident (exception, tentative échouée, retour), numéro refusé. Push et messages du compte seulement, jamais e-mail ni WhatsApp ; une par achat et par cas ; préférence « colis » respectée ; rien d'un fournisseur pas VERIFIED et en service ; le moteur de suivi n'échoue jamais.
- `etat_alertes_suivi()` (équipe, `tracking.view`) : les règles et ce qu'elles ont produit.
- Libellés des trois messages dans « Mes messages » (site) et dans les réglages des notifications (tableau de bord, quatre langues).
- L'application mobile (dépôt `goship-express-app`) : onglet « En route », détail d'un achat et sa chronologie, recherche, filtres, hors ligne.

Essai : `essai-alertes-suivi.py` (25). `controle-securite.sql` (migration 34), `sonder.sh`, `essais.yml`, README, CLAUDE.md et `docs/production/database.md` connaissent le 34e fichier.

## Phase 4 du suivi universel : « Mes colis en route » (13/11/2026)

**Réponse écrite de 17TRACK le 13/11/2026** (support, chat) : « Yes, it's possible, there's no need to label it » — l'affichage aux clients est autorisé, sans mention obligatoire. **Migration exécutée en production le 13/11/2026** (décision écrite du CEO), après les 32 premières : `supabase-mes-suivis.sql` (33e ; contrôle obtenu `1 | false | true`). Tant que 17TRACK reste en essai, les cartes disent « pas disponible pour l'instant » ; le passage en VERIFIED et en service est prévu le 14/11, après le bilan de 48 h du moteur. Elle n'ajoute qu'une fonction de lecture, n'écrit rien, n'en remplace aucune et se relance sans risque.

- **Mon compte** : une partie « Mes colis en route » montre les achats annoncés par le client (ses pré-alertes) et, pour chacun, le statut du transporteur en clair, le dernier lieu, la date prévue s'il la donne, la fraîcheur de la lecture et la chronologie (texte d'origine, source « via 17TRACK »). Livré par le transporteur s'écrit « en attente de réception à l'entrepôt GoShip », jamais « reçu ». Arrivé à Miami, la carte nomme le colis GoShip et mène à son suivi.
- **Annoncer un achat depuis le site** : le formulaire de l'application (magasin, contenu, valeur, mode, numéro de suivi), par `creer_prealerte` inchangée ; un numéro de commande Amazon ou de colis GoShip est signalé avant l'envoi.
- **La porte** : `mes_suivis_externes()` ne lit que les pré-alertes du client connecté et ne montre rien d'un fournisseur qui n'est pas VERIFIED et actif. Aujourd'hui (17TRACK en essai), les cartes disent « pas disponible pour l'instant ».
- **Page publique de suivi** : rien d'externe ; un numéro de transporteur pas encore chez nous reçoit « Connectez-vous et ajoutez-le à vos colis en route », un numéro de commande est signalé. Les numéros GSE et les suivis de colis déjà reçus fonctionnent comme avant.
- Quatre langues (69 textes traduits), téléphone et ordinateur. Application mobile, tableau de bord et moteur : inchangés.

Essais : `essai-mes-suivis.py` (33), `essai-mes-suivis-navigateur.mjs` (50). `essai-synchro-suivi.py` éprouve désormais la 32e migration à sa place dans la chaîne. `controle-securite.sql` (migration 33), `sonder.sh`, `essais.yml`, README, CLAUDE.md et `docs/production/database.md` connaissent le 33e fichier.

## Phase 3 du suivi universel : la synchronisation du suivi externe (12/11/2026)

**Migration exécutée en production le 12/11/2026** (décision écrite du CEO), après les 31 premières : `supabase-synchro-suivi.sql` (32e ; contrôle attendu `4 | 0 | 1 | false | 18`). Elle remplace `traiter_suivis_externes`, `demander_suivi_externe`, `regler_fournisseur_suivi`, `etat_fournisseurs_suivi` et `transporteurs_connus` (mêmes formes), ne change aucune donnée existante hormis le nom des suivis rangés sous un code 17TRACK désormais connu (SwiftX, SpeedX, YWE), et se relance sans risque.

- **La relecture, gratuite** (lire un suivi ne coûte rien chez 17TRACK, prouvé en production à l'étape B) : `planifier_suivis_externes` relit les suivis en cours toutes les 6 h (12 h sans premier scan) et les termine — livré (une dernière lecture 24 h après), arrivé à Miami (un colis porte ce numéro ; un suivi pas encore inscrit ne l'est jamais), 30 jours de silence (`TRACKING_EXPIRED`), terminé. Pas de webhook, par décision du CEO.
- **Les pré-alertes suivies automatiquement** : déclencheur `suivre_prealerte`, interrupteur `suivre_prealertes` **éteint à l'installation**, plafond mensuel obligatoire ; au-delà, les numéros attendent le mois suivant sans rien coûter. Un même numéro annoncé par deux clients n'a qu'un suivi. Le déclencheur ne fait jamais échouer une pré-alerte ; l'application mobile ne voit aucune différence.
- **Surveillance** : `sante_suivi_externe()` (équipe) et quatre lignes de `controle-integrite.sql` (quota sous 50, fournisseur arrêté tout seul, lectures en retard de plus de 2 h, appels en erreur).
- Liste des transporteurs : SwiftX, SpeedX et YWE, trouvés à Miami pendant l'essai réel.

Essai : `essai-synchro-suivi.py` (51). `essai-moteur-suivi.py` éprouve désormais la 31e migration à sa place dans la chaîne. `controle-securite.sql` (4 colonnes, migration 32), `controle-integrite.sql`, `sonder.sh`, `essais.yml`, README, CLAUDE.md et `docs/production/database.md` connaissent le 32e fichier.

## Phase 2 du suivi universel : le moteur du suivi externe (12/11/2026)

**Migration exécutée en production le 12/11/2026** (décision écrite du CEO ; 17TRACK mis en essai le même jour), après les 30 premières : `supabase-moteur-suivi.sql` (31e ; contrôle attendu `21 | 0 | false | false | 1`, `0` en dernier sans pg_cron). Elle ne remplace que `etat_fournisseurs_suivi` (mêmes clés, quelques-unes de plus), ne change aucune donnée existante et se relance sans risque. Tant qu'aucun fournisseur n'est mis en essai ou actif, sa tâche planifiée n'appelle personne.

- **Le moteur** : `demander_suivi_externe` (`tracking.manage`) range un numéro de vendeur (original gardé), reconnaît un numéro de commande Amazon (`ORDER_NUMBER_DETECTED`, rien d'envoyé) ou de colis GoShip (refusé), détecte UPS, USPS et Amazon TBA par la clé de contrôle (`detecter_transporteur`, copie de `transporteur.js`), accepte le choix manuel parmi 15 transporteurs. `traiter_suivis_externes` (chaque minute) inscrit chez 17TRACK, lit la réponse, range le statut normalisé et chaque événement une seule fois ; redemande deux fois un suivi sans premier scan.
- **L'essai** : `regler_fournisseur_suivi` (journalisé) met un fournisseur « VERIFIED » ou « PENDING_VERIFICATION » en essai, avec un plafond ; « actif » reste réservé à « VERIFIED ». Un seul fournisseur en service ; aucune bascule.
- **Le quota** : chaque inscription envoyée compte avant la réponse ; le quota réel est relu (getquota) avant tout lot qui coûte ; marge, quota épuisé et clé refusée arrêtent le fournisseur (`arret_motif`). USPS exclu d'office.
- **Confidentialité** : la requête ne porte que le numéro et le code du transporteur ; l'adresse du destinataire, ses coordonnées et les références client que 17TRACK renvoie ne sont jamais lues.
- Aucun lien avec le statut ou l'historique des colis, ni avec les notifications ; aucune page modifiée.

Essais : `essai-moteur-suivi.py` (89, dont deux vraies réponses de 17TRACK anonymisées, `donnees/17track-reel.json`). Étape A (12/11/2026) : le vrai moteur sur une base jetable contre le vrai 17TRACK, 18 numéros de l'équipe de Miami — 16 lus (153 événements), 1 transporteur non détecté, 1 USPS exclu ; 16 numéros consommés sur 200. `essai-suivi-externe.py` éprouve désormais la 30e migration à sa place dans la chaîne. `controle-securite.sql` (21 colonnes, migration 31), `sonder.sh`, `essais.yml`, README, CLAUDE.md et `docs/production/database.md` connaissent le 31e fichier.

## Phase 1 du suivi universel : la fondation de données du suivi externe (12/11/2026)

**Migration exécutée en production le 12/11/2026** (décision écrite du CEO), après les 29 premières : `supabase-suivi-externe.sql` (30e ; contrôle attendu `4 | 1 | 0 | false | true`). Elle n'en remplace aucune hormis `permissions_du_role` (recopiée de `supabase.sql`, avec `tracking.view` pour l'équipe et `tracking.manage` pour l'administrateur), ne change aucune donnée existante et se relance sans risque. Elle ajoute quatre tables fermées et vides — `suivis_externes`, `suivis_externes_evenements`, `suivis_externes_journal` (immuables), `fournisseurs_suivi` (17TRACK et AfterShip, désactivés, « DISABLED ») —, la colonne vide `prealertes.suivi_externe_id`, la correspondance des statuts de 17TRACK (`statut_suivi_normalise`, un statut inconnu reste vide) et deux lectures (`suivi_externe`, `etat_fournisseurs_suivi`). Aucun appel extérieur, aucune tâche planifiée, aucune page modifiée, aucun lien avec le statut ou l'historique des colis. Validée par le CEO le 12/11/2026 (dossier de conception de la Phase 1). Essai : `essai-suivi-externe.py` (80). `supabase.sql` et `supabase-naissance.sql` (la matrice), la copie démo d'`api.js`, `controle-securite.sql`, `sonder.sh`, README, CLAUDE.md et `docs/production/database.md` connaissent le 30e fichier.

## Non publié — Palier A du suivi universel : les pré-alertes à l'entrepôt de Miami (11/11/2026)

**Aucune migration, aucune fonction ni règle nouvelle dans la base**, aucun service externe. Autorisé par la décision du CEO du 11/11/2026 (Palier A uniquement) ; pas encore publié.

- **Onglet « Pré-alertes »** (`assets/js/prealertes.js`, menu Opérations, `shipments.view`) : les achats annoncés par les clients depuis l'application, jusqu'ici invisibles pour l'équipe. Filtre par état (en attente, reçues, annulées, toutes), recherche (numéro, magasin, contenu, nom, code ou téléphone du client), nombre en attente dans le menu. « Enregistrer le colis » ouvre le formulaire habituel rempli avec le client, le numéro, le magasin, le contenu et le mode. Lecture seule : `API.admin.prealertes` lit `prealertes` sous la règle existante `prealertes_lecture`.
- **Poste de scan** : un suivi de vendeur sans colis consulte les pré-alertes en attente (`API.admin.prealertesDuSuivi`). Une seule : la carte du client, « Enregistrer le colis pour ce client ». Plusieurs (des clients différents ont annoncé le même numéro) : toutes, et l'employé choisit après avoir lu le nom sur le carton. Aucune : « Colis introuvable », comme avant, avec « Enregistrer un colis avec ce numéro ». Pareil en mode rapide. Ni téléphone ni adresse sur ces cartes (comme `fiche_scanner`). Une fois le colis enregistré, le poste le montre.
- **Rapprochement** : inchangé, par la base — `creer_colis` fait naître le colis « Reçu », et le déclencheur `rapprocher_prealerte` passe la pré-alerte du même client et du même numéro à « reçue ». Les pré-alertes des autres clients ne bougent pas ; un même numéro sur deux colis reste refusé (`TRACKING_ALREADY_EXISTS`).
- **Transporteur** (`GoshipTransporteur`, nouveau `transporteur.js` ; `scan-parser.js` reste identique à la copie de l'application mobile) : nommé seulement quand le numéro le prouve — UPS (`1Z…`, clé de contrôle), USPS (IMpb 20 à 22 chiffres et S10 `…US`, clés de contrôle), Amazon Logistics (`TBA` + 12 chiffres). Sinon « Transporteur non déterminé » : un numéro de 12 ou 15 chiffres n'est jamais dit FedEx. Affiché dans l'onglet, sur le poste et dans la fiche du colis.
- Copie démo : `d.prealertes`, `rapprocherPrealertesDemo` (copie de `rapprocher_prealerte`, appelée à la création et à la modification d'un colis), pré-alertes d'exemple pour chaque cas. Textes du tableau de bord : 36 lignes dans `tableau.txt`, traduites en anglais, espagnol et créole.

Essais : `essai-prealertes.js` (mode démo, 53), `essai-prealertes.py` (chaîne officielle complète, vrai PostgREST, requêtes exactes d'`api.js`, RLS réelles : 28), `essai-prealertes-navigateur.mjs` (Chromium, mode démo : 34), et un parcours en mode Supabase contre la base d'essai de `essai-mobile.py --serveur` (12). Non-régression : les 11 bancs démo existants (623 vérifications), `essai-scanner.py` (45) et `essai-evenements.py` (89) passent.

## Non publié — vérification avant les campagnes publicitaires (29/10/2026)

Aucune migration. Vérification complète du site avant le lancement des publicités ; ce qui a changé :

- **Badge App Store** : la page portait côte à côte « Bientôt sur » et « Disponible sur » (l'un masqué, sans espace), que Google, les lecteurs d'écran et les aperçus de liens lisaient « Coming soon toAvailable onApp Store ». `build.py` n'écrit plus que le libellé de l'état réel (`appStoreLien`), en simple badge tant que l'application n'y est pas ; `site.js` ne bascule plus rien.
- **Code de suivi d'exemple** : `GSE-4821-HT` (champ de suivi, étiquette de l'accueil, À propos) n'existe pas dans la base (numérotation de production vers 1075) ; un visiteur qui le tapait recevait « aucun colis ». Remplacé par `GSE-XXXX-HT`, et le message « aucun colis » explique où trouver le vrai numéro (4 langues).
- **Conditions générales** : les champs à trous du modèle s'affichaient. « [devise locale] » → dollars américains (USD) ; pénalité, délai et plafond de responsabilité reformulés sans chiffre, à la demande de l'entreprise, en attendant des valeurs relues par son conseil (4 langues).
- **Accueil** : « Créer mon compte » est le premier bouton à toutes les largeurs (il ne l'était qu'au téléphone ; un visiteur connecté retrouve le devis), et la phrase d'accroche dit d'emblée « une adresse à Miami à votre nom, gratuite à l'ouverture du compte » (4 langues ; la description pour Google ne change pas).
- **Mesure des publicités** : `mesure.js` retirait tous les paramètres de l'adresse, dont `utm_*` et `gclid` : une visite venue d'une annonce était comptée « directe ». Ils sont gardés (et eux seuls). Les inscriptions réussies sont comptées (`sign_up`) : la page d'inscription ne charge Google qu'une fois le compte créé et le formulaire vidé. Page Confidentialité mise à jour (4 langues).

Essais (mode démo, `config.js` vide, aucun appel à la base) : 101 pages × 3 largeurs (1366, 820, 390 px), 0 débordement, 0 image cassée, 0 erreur JavaScript ; parcours client dans les 4 langues (inscription, adresse, déconnexion, connexion, mot de passe oublié, suivi), 53/53 ; mesure (paramètres gardés et retirés, `sign_up` formulaire vide, rien avant, rien sur Mon compte, aucune attente sans Google), 11/11 ; 0 lien interne cassé. Base de production lue seulement (transaction en lecture seule) : suivi public d'un vrai colis sans donnée personnelle, aucune table lisible sans compte.

## Non publié — le suivi des e-mails chez Brevo : un e-mail refusé passe en « échec » (27/10/2026)

**Migration à passer**, après les 28 premières : `supabase-suivi-courriels.sql` (29e ; contrôle attendu `2 | 1 | false | 1`). Elle n'en remplace aucune, ne change aucune donnée existante et se relance sans risque. Brevo répond « 201 » dès qu'il accepte un e-mail — la base le marquait alors « envoye » — mais peut le refuser quelques secondes plus tard : du 26/10 à 10 h 16 au 27/10 à 6 h 44 UTC, l'adresse d'expédition infos@goshipexpress.net n'était pas validée chez Brevo, tous les e-mails ont été refusés (dont l'avis « colis reçu » d'une cliente), et l'onglet Notifications les montrait « envoyés ». Toutes les 5 minutes (tâche `goship-suivi-courriels`), `lire_suivi_courriels` demande à Brevo les événements de chaque e-mail accepté il y a plus de 2 minutes (une requête par e-mail, 50 par passage) et lit les réponses au passage suivant : « delivered » → **« livre »** ; refus définitif → **« echec »** avec un code affiché en clair dans le tableau de bord (`BREVO_EXPEDITEUR` : adresse d'expédition non validée ; `BREVO_REFUS` ; `ADRESSE_INEXISTANTE` ; `ADRESSE_INVALIDE` ; `ADRESSE_BLOQUEE`) ; rien de définitif → redemandé de moins en moins souvent, clos sans changer le statut après 72 h. Seuls les e-mails de Brevo envoyés après l'installation sont lus (`notification_moteur.suivi_courriels_depuis`) ; le texte de Brevo n'est pas recopié (il peut citer l'adresse du client) ; la demande en cours a sa propre colonne (`notification_envois.suivi_requete`), que la lecture des accusés des push ne touche pas ; la fonction n'est ouverte à personne. Essai : `essai-suivi-courriels.py` (49). `admin.js` traduit les cinq nouveaux codes. `controle-securite.sql`, `sonder.sh`, README, CLAUDE.md, `docs/production/database.md` et `docs/notifications.md` connaissent le 29e fichier.

## Non publié — les accusés de réception des push : un téléphone désinstallé est oublié (27/10/2026)

**Migration à passer**, après les 27 premières : `supabase-accuses.sql` (28e ; contrôle attendu `3 | 1 | false | 1`). Elle n'en remplace aucune, ne change aucune donnée existante et se relance sans risque. Expo n'indique un téléphone désinstallé ou réinstallé que dans l'**accusé de réception** d'un push (gardé 24 h), que la base ne lisait jamais : les anciens identifiants de téléphone s'accumulaient (huit sur un seul compte au 27/10) et recevaient encore chaque notification. Toutes les 5 minutes (tâche `goship-accuses-push`), `lire_accuses_push` demande à Expo (`getReceipts`, 300 par requête au plus) les accusés des push acceptés il y a plus de 15 minutes, et lit les réponses au passage suivant : « ok » → l'envoi passe à **« livre »** (remis au service de Google ou d'Apple) ; erreur → **« echec »** avec le code d'Expo, et pour `DeviceNotRegistered` le téléphone est supprimé de `appareils` ; pas encore prêt → redemandé, clos sans changer le statut après 24 h. Seuls les push envoyés après l'installation sont lus (`notification_moteur.accuses_depuis`) ; le message d'Expo n'est pas recopié (il cite l'identifiant du téléphone) ; la fonction n'est ouverte à personne. Les premiers jours, les alertes « TAUX_ECHEC » et « APPAREILS_OUBLIES » de l'onglet Notifications peuvent s'allumer : c'est le nettoyage des anciens téléphones. Essai : `essai-accuses.py` (36), et `essai-notifications.py` passe toujours avec la chaîne complète. `controle-securite.sql`, `sonder.sh`, README, CLAUDE.md, `docs/production/database.md` et `docs/notifications.md` connaissent le 28e fichier.

## Non publié — le bouton Google Play mène à l'application, avec le badge officiel de Google (26/10/2026)

Aucune migration. L'application est publique sur Google Play depuis le 23/10 (`com.goshipexpress.app`), mais le site affichait encore « Bientôt sur Google Play » sans lien. `googlePlayLien` est rempli dans `config.js` ; `build.py` pose alors, dans la bannière d'accueil et dans la section « Vos colis dans votre poche », le **badge officiel** de Google (image fournie par Google, sans retouche, comme sa charte l'exige) au lieu du bouton dessiné, en français, anglais et espagnol (`traduire.py` choisit l'image de la langue ; la page créole garde le français, Google n'en fait pas en créole), avec un texte de remplacement traduit. La phrase sous les boutons dit désormais « Sur iPhone, l'application arrive bientôt sur l'App Store… » (4 langues) ; le bouton App Store reste « Bientôt sur ». Nouvelle classe `.gs-play` (la classe `.gs-badge` est déjà celle des pastilles de statut). Essayé dans Chrome : bon badge par langue, même hauteur que le bouton voisin à 1366, 390 et 320 px de large, aucun débordement, aucune erreur.

## Non publié — le moteur des notifications est de nouveau éprouvé à chaque push (26/10/2026)

Aucune migration, aucune page. `essai-notifications.py`, resté dans la PR #13 (fermée le 26/10, 62 commits de retard), revient sur `main` et dans la matrice de `essais.yml` : le moteur de `supabase-notifications.sql`, en production depuis septembre, n'était comparé à rien par la CI (constat C2 de l'audit du 05/10). Il installe désormais **toute** la chaîne de `outils/migrations.txt`, comme en production, au lieu de s'arrêter à `supabase-notifications.sql` : il éprouve donc le moteur tel que les migrations suivantes l'ont modifié (e-mails détaillés, lieu de réception obligatoire — le banc lui donne « Miami (Medley), FL »). Relancer `supabase-notifications.sql` relance aussi celles qui la suivent, comme le veut la règle de la chaîne. Les comparaisons avec une copie démo du moteur sont retirées : elle n'a jamais existé sur `main` (`CLAUDE.md`, `docs/notifications.md` et `LISEZ-MOI.md` le disent désormais). 87 vérifications sur 87 en local.

## Non publié — HTTPS obligatoire et plus d'affichage dans le cadre d'un autre site (26/10/2026)

Aucune migration. `.htaccess` (constante `HTACCESS` de `build.py`) ajoute trois en-têtes à toutes les réponses de goshipexpress.net : `Strict-Transport-Security: max-age=31536000` (un navigateur qui a vu le site n'y revient plus qu'en https pendant un an ; ni `includeSubDomains` — les sous-domaines de Brevo et `ftp` ne sont pas concernés — ni `preload`, donc réversible), `X-Frame-Options: SAMEORIGIN` et `Content-Security-Policy: frame-ancestors 'self'; upgrade-insecure-requests` (un autre site ne peut plus afficher le tableau de bord, l'espace client ou une page publique dans un cadre ; `upgrade-insecure-requests`, que Hostinger envoyait déjà de lui-même, est gardé). Le cadre d'impression des étiquettes et factures n'est pas touché : il est rempli par le script, il ne charge aucune page ; l'application de bureau ouvre le tableau de bord dans une vraie fenêtre. Essais : Apache local (les en-têtes sur les pages, les redirections, les scripts et la page 404) ; Chrome (une page d'une autre origine ne peut afficher ni `/admin`, ni `/mon-compte`, ni l'accueil, le site peut s'afficher lui-même, le tableau de bord en démonstration se connecte et prépare une étiquette avec code-barres et QR, sans erreur) ; contre-épreuve avec l'ancien `.htaccess` : la page piège affichait bien le tableau de bord.

## Non publié — le référencement Google et la mesure d'audience (26/10/2026)

Aucune migration. **Référencement** : `traduire.py` lit l'adresse du site dans `config.js` (`siteUrl`, plus de `SITE_URL` vide dans le script) et pose dans les 92 pages publiques (23 pages × 4 langues) une balise `canonical` + `og:url` (adresse propre, sans `.html`, dans la langue de la page) et les `hreflang` vers les trois traductions ; il écrit `sitemap.xml` (ces 92 adresses, chacune avec ses traductions ; les pages `noindex` de l'espace client n'y sont pas) et `robots.txt` (ligne `Sitemap:`). La copie de GitHub Pages et les adresses en `.html` désignent désormais goshipexpress.net comme adresse officielle. `.htaccess` renvoie `www.goshipexpress.net` vers `goshipexpress.net` (301, adresse et paramètres gardés ; essayé sur un Apache local). **Mesure d'audience** : `assets/js/mesure.js` (Google Analytics 4) et le réglage `googleAnalytics` de `config.js` = `G-KLV2HSF91C` (propriété « goshipexpress.net » du compte Google de l'entreprise) ; vide, rien ne serait chargé. Ainsi réglé : pages publiques seulement, seulement sur `siteUrl`, page envoyée sans ses paramètres, quatre événements sans contenu, Global Privacy Control et « Ne pas me suivre » respectés, signaux Google et publicité désactivés ; la CSP des pages publiques autorise alors Google, celle du tableau de bord et de l'espace client reste stricte ; la politique de confidentialité gagne la section « Mesure d'audience du site » (4 langues). Essayé dans Chrome avec un identifiant d'essai : 16 vérifications (aucune violation de CSP, aucun numéro de colis envoyé, aucune requête vers Google depuis le tableau de bord ou l'espace client). Reste à faire par l'entreprise : Search Console (propriété Domaine, TXT dans la zone DNS, envoi du sitemap).

## Non publié — infos@goshipexpress.net, l'adresse de contact du site (26/10/2026)

Aucune migration. L'adresse affichée et cliquable du site passe de `goshipexpressllc@gmail.com` à `infos@goshipexpress.net` (boîte Hostinger du domaine) : bandeau du haut, pied de page, carte « E-mail » de Contacts, liens `mailto:` de Support, Confidentialité, Marchandises dangereuses, Fermer un compte, Termes et conditions, données structurées (JSON-LD), dans les 4 langues. Changé dans les sources (`build.py`, `outils/generateur/export/`, `outils/traductions/`) : `build.py` puis `traduire.py` ne changent plus aucun fichier. **L'adresse Gmail reste celle du compte PayPal** (`carteEmail` dans `config.js`, ligne PayPal de la facture dans `impression.js`) : elle n'est pas une adresse de contact.

## Non publié — l'application de bureau 1.0.1 ouvre goshipexpress.net (26/10/2026)

Aucune migration. `bureau/config/environnements.json` : `production` = `https://goshipexpress.net/`. goshipexpress.net renvoyant `admin.html` vers `/admin`, l'application garde les deux adresses comme tableau de bord (`estTableau`) ; sans cela, elle aurait ouvert le navigateur à la place du tableau de bord. Le serveur d'essai fait la même redirection, et l'essai vérifie l'adresse de production. Version 1.0.1 : nouveaux installateurs (Actions > « Application de bureau »), à installer par-dessus la 1.0.0 ; la 1.0.0 continue d'ouvrir GitHub Pages.

## Non publié — des adresses sans « .html » sur goshipexpress.net (26/10/2026)

Aucune migration. Le visiteur voit `goshipexpress.net/nos-services`, `goshipexpress.net/en/`, `goshipexpress.net/admin` : `.htaccess` (écrit par `build.py`) sert le fichier `.html` du même nom et renvoie une fois (301) toute adresse en `.html`, `index.html` ou à barre finale vers l'adresse propre, paramètres et ancre compris (`?retour=…`, jeton d'une connexion par e-mail). Les fichiers et les liens des pages ne changent pas : le site marche toujours sur l'ordinateur (`file:`, démonstration) et sur GitHub Pages, qui sert aussi `nos-services` sans `.html`. `robots.txt` interdit `/admin` (les deux adresses). `surveiller.sh` suit les redirections et contrôle une adresse propre. Essayé sur un Apache local : aucune boucle, une seule redirection par adresse.

## Non publié — le site sur goshipexpress.net, mis à jour à chaque push (26/10/2026)

Aucune migration. Le site est servi par Hostinger à `https://goshipexpress.net` (envoyé à la main le 26/10/2026, à la place d'un WordPress vierge). `deploy.yml` pousse désormais le site contrôlé, plus `.htaccess`, sur la branche `hostinger`, que Hostinger suit : goshipexpress.net suit `main` comme GitHub Pages, sans mot de passe Hostinger dans GitHub. `.htaccess` est réécrit pour ce serveur : page 404 du site, pages et scripts revalidés à chaque visite (WordPress imposait une semaine de cache), images un jour, fichiers de travail et `.git` refusés, `nosniff` et `Referrer-Policy` ; le reste des en-têtes de `_headers` attend un essai. `siteUrl` = `https://goshipexpress.net` dans `config.js` : liens des messages et QR des étiquettes. `surveiller.sh` surveille goshipexpress.net par défaut. Restent à régler à la main : URL de Supabase Auth, `site_url` et `courriel_icones_url` du coffre-fort (docs/production/environment.md, « Domaine de production »).

## Non publié — une grille de points en arrière-plan du site (20/10/2026)

Aucune migration. Toutes les pages publiques (pas le tableau de bord) dessinent une grille de petits points bleus très légers, fixe derrière la lecture ; près du curseur ou du doigt, les points grossissent et virent à l'orange, puis reviennent en 0,7 s. Elle vit dans `assets/js/fond.js` (un `<canvas class="gs-fond">` ajouté par le script, `pointer-events: none`, sous l'en-tête et les menus) et dans quatre lignes de `site.css`. Elle ne dessine que pendant un mouvement : une page immobile ne coûte rien. Un visiteur qui demande moins d'animation (`prefers-reduced-motion`) garde la grille immobile ; elle disparaît à l'impression et en contraste forcé. `build.py` charge le script après `site.js`.

## Non publié — le sexe et le document d'identité à l'inscription, la date en jj/mm/aaaa (19/10/2026)

**Migration à passer après le site**, après les 26 premières : `supabase-identite.sql` (27e ; contrôle attendu `2 | 4 | false | true | true`). Elle ajoute les colonnes `clients.sexe` (M, F) et `clients.type_document` (passeport, cedula), la table fermée `profils_document` (le **numéro** du passeport ou de la cédula : sans lecture directe, jamais au journal d'audit, lu par `document_client` sous `clients.edit` seulement, effacé avec le compte) et remplace `creer_profil_client` : ne pas relancer `supabase-naissance.sql` après elle. Le formulaire d'inscription du site demande **Sexe** (Masculin, Féminin), **Document** (Passeport, Cédula) et le **numéro** du document choisi (le champ change de libellé selon le choix), obligatoires, et n'affiche plus de texte sous la date de naissance ; la politique de confidentialité les mentionne ; la base les garde sans les exiger (l'application mobile déjà installée n'en envoie pas, Google non plus), ignore une valeur inconnue, et les efface avec le compte supprimé. L'équipe voit le sexe et le type dans la fiche du client (section « Identité »), le numéro seulement avec `clients.edit`. La **date de naissance** se tape maintenant `jj/mm/aaaa` (`dd/mm/yyyy` sur la page anglaise) dans un champ texte aux barres automatiques, sur l'inscription et sur la carte « Ajoutez votre date de naissance » de l'espace client ; elle part toujours en `AAAA-MM-JJ`. Essais : `essai-identite.py`, `essai-identite.js`. L'application mobile (dépôt séparé) les demande aussi depuis la mise à jour à distance du 20/10/2026.

## Non publié — les icônes des réseaux sociaux dans le pied des e-mails (19/10/2026)

**Migration à passer après le site**, après les 25 premières : `supabase-courriel-reseaux.sql` (26e ; contrôle attendu `2 | false | true`). Elle remplace `courriel_gabarit` : ne relancer ni `supabase.sql`, ni `supabase-bienvenue.sql`, ni `supabase-courriel-pied.sql` après elle. Le pied de tous les e-mails porte une ligne « Suivez-nous » (4 langues) avec quatre icônes rondes cliquables : Facebook, Instagram, TikTok, WhatsApp (les comptes du pied du site ; le numéro WhatsApp n'est pas écrit). Les icônes sont les images `assets/img/email/*.png`, lues à l'adresse du réglage `courriel_icones_url` (posé par la migration à l'adresse où le site est publié, `https://wilnergraph92.github.io/Goship-express-site/`), à défaut `site_url` (vide en production tant que le domaine n'est pas basculé) : **publier le site avant d'exécuter la migration** ; sans aucune adresse https, quatre liens de texte. Après la bascule du domaine : `select public.definir_reglage('courriel_icones_url', 'https://goshipexpress.net/');`. Essai : `essai-courriel-reseaux.py`.

## Non publié — le lieu de réception est obligatoire et figure dans l'e-mail « Colis reçu » (19/10/2026)

**Migration à passer avant de publier**, après les 24 premières : `supabase-lieu-reception.sql` (25e ; contrôle attendu `3 | true | true | false`). Elle remplace `creer_colis`, `courriel_colis` et `expedier_envoi` : ne relancer ni `supabase-corrections.sql`, ni `supabase-courriel-colis.sql`, ni `supabase-notifications.sql` après elle. Enregistrer un colis sans lieu de réception est refusé (`LOCATION_REQUIRED`) : le champ du formulaire n'est plus prérempli « Miami (Medley), FL », la base n'écrit plus Miami en silence, la copie démo non plus. L'e-mail « Colis reçu » dit où le colis a été reçu, dans la langue du compte : « Colis reçu à Miami », « … à Port-au-Prince », « … en République dominicaine » (sujet, titre, phrase, ligne Statut), d'après le lieu de l'événement de réception. « Colis disponible » ne change pas. Les textes courts (espace client, push, WhatsApp) disent encore « entrepôt de Miami » : suite possible. Essai : `essai-lieu-reception.py`.

## Non publié — le pied des e-mails : boutons Google Play et App Store ; plus d'e-mail de facturation (19/10/2026)

**Migration à passer avant de publier**, après les 23 premières : `supabase-courriel-pied.sql` (24e ; contrôle attendu `2 | false | true | true`). Elle remplace `courriel_gabarit` : ne pas relancer `supabase.sql` après elle. Le pied de tous les e-mails n'a plus l'adresse ni le numéro WhatsApp ; deux boutons les remplacent (réglages `store_android_url`, posé par la migration, et `store_ios_url`, vide tant qu'il n'y a pas de fiche App Store : le bouton dit « Bientôt sur »). Les e-mails « Nouvelle facture », « Paiement enregistré » et « Facture en retard » sont coupés (règles de notification) ; le téléphone et l'espace client les gardent.

## Non publié — l'e-mail « Colis reçu » et « Colis disponible » donne les détails du colis (19/10/2026)

**Migration à passer avant de publier**, après les 22 premières : `supabase-courriel-colis.sql` (23e ; contrôle attendu `3 | false | true`). Elle remplace `expedier_envoi` : ne pas relancer `supabase-notifications.sql` après elle. L'e-mail garde la phrase et ajoute un tableau (statut, code client, n° de colis, expéditeur, service, contenu, suivi du vendeur masqué sauf les 4 derniers signes, poids), dans la langue du compte. Seulement pour « Colis reçu » et « Colis disponible », les deux seuls messages de colis qui ont un e-mail ; rien ne change pour le téléphone, l'espace client, WhatsApp, ni pour les e-mails de facture. Aucun e-mail déjà parti n'est rejoué.

## Non publié — la date de naissance d'un client se saisit dans le tableau de bord, et s'affiche le bon jour (19/10/2026)

Onglet Programmes > Anniversaires : un bloc « Date de naissance d'un client » (code du client, date, motif obligatoire) appelle `corriger_naissance`, qui existait en base sans écran. Réservé à `birthdays.manage`. Les jours civils des listes (un anniversaire, la fin d'une campagne) s'affichaient la veille à Miami (« 2026-10-19 » lu comme minuit UTC) : ils sont maintenant lus à midi, heure de l'appareil. En mode démo, la correction d'une date ne s'enregistrait pas : corrigé. Aucune migration.

## Non publié — correctif : les cases à cocher de l'onglet Programmes se voient (19/10/2026)

Dans le tableau de bord, une case cochée (« Envoyer les messages d'anniversaire », les canaux, les cumuls…) ressemblait à une case vide : le réglage s'enregistrait, mais rien ne le montrait, et l'on croyait ne pas pouvoir le cocher ni le décocher. Ces cases sont maintenant des interrupteurs (clair et sombre). Aucune migration, rien dans la base ni dans l'application ; `essai-programmes-tableau.mjs` compare désormais le rendu d'une case cochée et d'une case vide.

## Non publié — programmes : adresse officielle, date de naissance, anniversaires, bienvenue, parrainage, GOPOINTS (19/10/2026)

**Migrations à passer avant de publier le site**, dans cet ordre : `supabase-naissance.sql`,
`supabase-fidelite.sql`, `supabase-anniversaires.sql`, `supabase-campagnes.sql` (19e à 22e de la
chaîne ; contrôles dans le README). `creer_profil_client` est redéfinie : tester une inscription
par e-mail et une avec Google. Détail, valeurs à décider et mise en service : `docs/programmes.md`.

- **Adresse de réception en Floride** : `Address 2` devient `ABX-46780` (à confirmer, ancienne
  valeur `APT-46780`) ; chaque champ se copie à part et l'adresse complète en un geste ; sans nom
  ou sans code, un message au lieu d'une adresse fausse (site et application).
- **Date de naissance** obligatoire à l'inscription par e-mail, gardée dans une table fermée,
  jamais dans le journal ; les comptes existants sont invités à la compléter, jamais bloqués.
- **Programmes** (tous éteints ou en brouillon, aucune valeur commerciale dans le code) :
  anniversaires en quatre langues, GOship APP Welcome, GOship Refer, GOPOINTS, onglet
  « Programmes » du tableau de bord, section « Mes avantages » du site et de l'application,
  code de parrainage à l'inscription, paragraphes de confidentialité en quatre langues.
- Outils de production : sonde, contrôle de sécurité et listes de la documentation connaissent
  les quatre nouvelles migrations.

## Non publié — quatre corrections du tableau de bord (12/10/2026)

**Migration à passer avant de publier le site** : `outils/supabase-corrections.sql` (18e de la
chaîne ; contrôle attendu `3 | 2 | false | 2`). Elle ajoute trois colonnes vides
(`colis.adresse_livraison`, `factures.rectifiee_le`, `journal_audit.motif`) et ne modifie aucune
donnée existante. Banc : `outils/essais-services/essai-corrections.py` (84 vérifications).

- **Prix fixé à la main** : le colis s'enregistre sans poids (jusqu'ici, le formulaire et la
  base exigeaient un poids même quand le prix ne se calcule pas). Au prix calculé, le poids
  reste obligatoire ; un poids saisi est toujours > 0 ; aucun poids à 0 n'est inventé.
- **Messages au client** : le tableau de bord n'appelle plus les anciennes fonctions d'envoi
  (fermées par `supabase-notifications.sql`, d'où « permission refusée » même pour un
  administrateur). La base envoie elle-même ; la fenêtre après l'enregistrement et la fiche
  du colis montrent l'état réel de chaque envoi et la raison d'un envoi non parti.
- **Historique des modifications** : motif gardé au journal, journal qui ne se modifie ni ne
  s'efface, échéance et note de facture journalisées ; corriger le montant d'une facture
  exige un motif et la date « rectifiée » ; section « Historique des modifications » dans
  Rapports, pour les administrateurs seulement (recherche par numéro, période, auteur, objet).
- **Étiquettes** : pays et ville de livraison obligatoires (la ville choisie dans la liste du
  pays pour HT et DO), adresse de livraison distincte du profil du client, date
  d'enregistrement imprimée ; l'adresse personnelle du client n'est plus lue par l'étiquette.

## site-2026.10.05.2 — la politique de confidentialité décrit l'application

Aucune migration, aucune donnée. Préparation de la fiche Google Play, qui exige une politique
couvrant ce que l'application traite.

- `confidentialite.html` (et `en/`, `es/`, `ht/`) gagne la section « Application mobile
  GoShip Express » (ancre `#application`) : données du compte et des colis, identifiant de
  notification (effacé à la déconnexion), appareil photo (scan seulement, aucune image
  gardée), ce qui reste sur le téléphone, prestataires (Supabase, Expo et Firebase Cloud
  Messaging, Apple, PayPal), suppression du compte dans l'application ou par
  `fermer-un-compte.html`. Posée par `build.py` (`confidentialite_application()`), sans
  toucher la maquette. **Texte à relire par GoShip Express.**
- `fermer-un-compte.html` (et `en/`, `es/`, `ht/`) gagne la carte « Depuis l'application GoShip Express » :
  marche à suivre (Compte > Supprimer mon compte), données supprimées et conservées. C'est
  l'adresse que Google Play demande pour la suppression du compte. Posée par `build.py`
  (`fermer_depuis_application()`).

## site-2026.10.05 — le tableau de bord a sa politique de sécurité

Aucune migration, aucune donnée.

- `admin.html` porte la même `Content-Security-Policy` que les 101 autres pages (posée par
  `build_admin()` avec `csp()`) : un script, une image ou une connexion venus d'un autre
  domaine sont refusés par le navigateur. Parcouru en mode démo : 8 onglets, fiches, 5
  impressions (étiquette, facture, rapport, PDF), aperçu d'e-mail, **0 violation** ; un
  script injecté est bien refusé. Constat C1 de `docs/audit-2026-10-05.md`.
- Application (dépôt `goship-express-app`) : la première case de l'accueil dit « en cours »
  au lieu de « en route » (constat C3), publiée par mise à jour sans construction.

## Non publié — l'application : l'accueil sans colis livré, et « Historicité »

Aucune page du site, aucune migration, aucune donnée. Le changement est dans l'application
mobile (dépôt `goship-express-app`) ; ici, seul le banc `essai-mobile.py` gagne une section N
qui rejoue les nouvelles requêtes de l'application contre le vrai PostgREST.

- 05/10/2026 : l'accueil de l'application ne montre plus aucun colis livré (un colis livré
  n'en est plus le « dernier mouvement ») ; **Compte > Historicité** liste tous les colis
  livrés du client avec leur date de livraison. Audit complet du même jour :
  `docs/audit-2026-10-05.md`.

## Non publié — sauvegarde autonome de la base (Supabase Free)

Aucune page ne change, aucune donnée ni migration. Guide : `outils/README-backup.md`.

- 01/10/2026 : première vraie sauvegarde réussie (B2, épreuve : 1 083 lignes, 17 comptes,
  6 s). Les contrôles ne crient plus pour deux faux positifs relevés en production :
  `rls_auto_enable()` (event trigger posé par Supabase, inappelable) passe en INFO, et
  les 3 événements de facturation des 26-27/09, antérieurs aux notifications
  (`actives_depuis`), sont comptés à part ; un événement coincé après reste une ALERTE.

- 30/09/2026 : la branche rejoint de nouveau la version du site (frais de service,
  regroupement, Google) ; l'environnement `production` est désormais ouvert à `main`.
- 28/09/2026 : la branche rejoint la version actuelle du site (12 migrations,
  onglet Rapport), sans les pages des notifications de la PR #13. Destination
  recommandée : `goship-a:goship-sauvegardes/base-supabase`, à côté du dossier
  `goship-express/` de la sauvegarde du code, avec sa propre clé B2.
- Sauvegarde du code sur le Mac (`outils/sauvegarde-locale/`) : le script du
  propriétaire, corrigé et versionné — première ligne (`#!/bin/bash`), PATH Homebrew,
  échec écrit au journal et notifié, archive provisoire puis vérifiée, `.sha256`,
  relecture sur B2, verrou, `node_modules` exclu, `--verifier` (relecture et
  déchiffrement depuis B2). Même dossier, mêmes noms, même clé, même rétention.
  Essai : `essai-sauvegarde-locale.sh`, sous Linux et sous le bash 3.2 de macOS.

- `sauvegarde.yml` : rouge quand un secret manque (il affichait vert sans rien
  sauvegarder), stockage externe par rclone (destinations A et B), rétention 7 avec
  garde-fous, épreuve de restauration retéléchargée du stockage, rapport PASS/FAIL,
  RTO par étape, alerte `ALERTE_WEBHOOK`. Corrige une épreuve qui aurait échoué au
  premier passage (publication `supabase_realtime` créée deux fois).
- Nouveaux : `verifier-sauvegarde.sh`, `stocker.sh`, `verifier-restauration.sh`,
  `epreuve-restauration.sh`, `alerter.sh`, `restauration-test.yml`.
- `sauvegarder.sh` : connexion vérifiée (message sans mot de passe), contrôles de
  structure et de taille, SHA-256 des fichiers chiffrés, nom à la seconde, comptes
  dans le manifeste. `restaurer.sh` : `RESTORE_TARGET` obligatoire, confirmation pour
  la production, SHA-256 vérifié avant de déchiffrer.
- Domaine de production (`www.goshipexpress.net`) : configuration Auth décrite à part
  (`docs/production/environment.md`).
- Revue du 27/09/2026 (rapport, section 0) :
  - l'épreuve de restauration réussit sur un PostgreSQL neuf : elle crée elle-même
    `anon`, `authenticated`, `service_role` et `authenticator` ; elle aurait échoué
    chaque jour dans le conteneur du workflow ;
  - un envoi raté vers le stockage fait maintenant échouer le workflow : chaque étape
    tourne sous `pipefail`, alors que `| tee` masquait l'échec et qu'une destination B
    en panne laissait le workflow vert. Une B non configurée s'affiche `SKIPPED` ;
  - `SUPABASE_DB_URL` est vérifiée avant toute connexion (`verifier-adresse.sh`) :
    Session pooler 5432 seulement, adresse jamais affichée ;
  - le journal annonce le vrai nombre de fonctions ;
  - le manifeste garde la valeur des séquences et le détail des comptes (identités,
    mots de passe, confirmés), comparés après restauration.

## site-2026.10.01 — accueil et tableau de bord au téléphone

Aucune migration. Pages et styles seulement.

- Accueil au téléphone : « Créer mon compte » (vers l'inscription) remplace « Obtenir un
  devis gratuit », qui reste sur ordinateur ; un visiteur connecté ne le voit pas. Le
  bandeau « USA · Santo Domingo · Haïti » tient sur une ligne (lettres moins espacées),
  dans les quatre langues, dès 320 px. Traductions : « Create my account », « Crear mi
  cuenta », « Kreye kont mwen ».
- Tableau de bord au téléphone (moins de 640 px) : l'en-tête passe sur deux lignes —
  menu, titre avec la date et l'heure, compte ; puis recherche, « + », langue, alertes.
  Les boutons ne recouvrent plus le titre ni l'heure.

## site-2026.09.30.5 — frais de service au regroupement et à l'encaissement

**Migration : `outils/supabase-frais-service.sql`** (la 17e de la chaîne), à exécuter
AVANT de publier le site. Contrôle attendu : `4 | false | 0`. Aucune donnée existante
ne change : une facture déjà émise garde ses frais, qu'elle en ait ou non.

- Enregistrer un colis ne met plus de frais de service sur sa facture (0 $) ; « Nouvelle
  facture » non plus.
- Regrouper : case « Appliquer le frais de service à la nouvelle facture » (cochée),
  ligne à part, une fois ; bouton « + Ajouter un colis » (recherche par numéro, contenu,
  magasin, suivi du vendeur, destination, facture ; seuls les colis que la base accepte ;
  jamais deux fois le même). Une facture émise ne reçoit toujours pas de colis :
  l'ajouter, c'est la regrouper avec lui (annulée, remplacée, renvoi).
- Encaisser : « Ajouter le frais de service ? Oui / Non » avant de confirmer, montants
  recalculés à l'écran ; frais déjà appliqués : « déjà inclus », jamais une seconde fois
  (la base y veille : `encaisser_facture`, frais et paiement dans la même transaction).
- Fiche d'une facture à payer : « Ajouter / Retirer le frais de service ».
- Sortir des colis d'un regroupement : les frais restent sur la facture qui garde le
  regroupement, celle des colis sortis n'en a pas.
- Rapport d'anomalies : une facture sans frais n'est plus signalée (sauf du 22 au 29/09).
- Essais : `essai-frais.py` (72), `essai-frais.js` (46), navigateur (30) ; bancs mis à
  jour pour la nouvelle règle (`essai-demo.js`, `essai-finances.js`,
  `essai-permissions.js`, `essai-rapports.py`, `essai-metier.sql`).

## site-2026.09.30.4 — réseaux sociaux : vraies pages et vrais logos

Aucune migration. Le pied de page de toutes les pages (fr, en, es, ht) montre les logos
Facebook, Instagram, TikTok et WhatsApp à la place des lettres de la maquette (« f »,
« IG », « Tok », « wa »). Instagram et TikTok menaient à `#top` : ils mènent maintenant
aux pages de l'entreprise (facebook.com/goshipexpress, instagram.com/goshipexpressllc,
tiktok.com/@goshipexpress.net), ouvertes dans un nouvel onglet. Les liens sont nettoyés
de leurs paramètres de partage. Les données structurées (`sameAs`) citent les trois
pages. Tout vient de `outils/generateur/build.py` (`FACEBOOK`, `INSTAGRAM`, `TIKTOK`,
`LOGOS`) : les logos sont des SVG dans la page (Simple Icons, domaine public), à la
couleur du bouton.

## site-2026.09.30.3 — image de l'accueil de l'application à jour

Aucune migration. Sur la page d'accueil du site (section « Vos colis dans votre poche »),
le téléphone du milieu (`assets/img/app-ecran-accueil.webp`, dessiné par
`outils/ecrans-app/ecrans.py`) montre l'accueil de l'application tel qu'il est depuis
goship-express-app#13 : plus de bande bleue « Annoncer un achat », et une ligne
« Suivi vendeur » (numéro du magasin) sur chaque carte de colis. Les deux autres
téléphones ne changent pas.

## site-2026.09.30.2 — tableau de bord sombre : cases à cocher et « En direct » lisibles

Aucune migration. En apparence sombre, les cases à cocher (`.gs-case` : « Fixer le prix à
la main » et « Prévenir le client » dans les fenêtres Colis et Statut, filtre « Action
requise » de la Vue générale, « Son » du poste de scan) gardaient leur fond clair (#f4f8ff)
sous le texte clair (contraste 1,1:1), et la pastille « En direct » son fond vert très
clair (1,6:1). Leurs règles sombres ne changeaient que la couleur du texte : elles
changent maintenant aussi le fond. Vérifié en mode démo sombre, texte par texte : les dix
vues, toutes les fenêtres (vides et remplies : fiches colis, client, facture) et les menus
de la barre du haut n'ont plus aucun texte sous 3:1 (14 styles fautifs avant).

Dans la même fenêtre, en anglais, espagnol ou créole, trois textes restaient en français :
le placeholder du message au client (le traducteur sautait tout `<textarea>`, placeholder
compris ; il ne saute plus que ce qu'on y tape), l'aide « Indiquez le poids : le prix se
calcule tout seul, à … la livre. » (phrase à trous ajoutée) et l'erreur « Indiquez le poids
du colis, en livres (ex. 4,5). » (ajoutée à `tableau.txt`, trois traductions).

## site-2026.09.30.1 — tableau de bord sombre : les clients avec des colis en cours sont lisibles

Aucune migration. En apparence sombre, les lignes de l'onglet Clients qui ont des colis en
cours (`is-actif-client`) gardaient leur fond clair (#fcfdff) sous le texte clair du mode
sombre : nom, code, téléphone illisibles (contraste 1,15:1). Elles ont maintenant leur
contrepartie sombre dans `tableau.css`, comme le flash d'une ligne nouvelle (`is-nouveau`).
Vérifié dans un navigateur, en mode démo sombre : aucune cellule de tableau sous 3:1 dans
Vue générale, Colis, Clients, Factures et Équipe (42 avant la correction, toutes dans Clients).
L'application de bureau charge le site : elle est corrigée en même temps.

## site-2026.09.29.3 — un compte supprimé depuis l'application peut être effacé dans Supabase

Migration passée le 29/09/2026 par le propriétaire : `outils/supabase-compte.sql` relancé,
puis les fichiers qui le suivent dans la chaîne. Contrôles : `1 | false | 1 | 0`,
`1 | false`, `2 | false | true`, `2 | false | 1`.

- « Supprimer mon compte » bloquait le compte de connexion avec une date infinie
  (`banned_until = 'infinity'`), que Supabase ne sait pas lire : le compte
  `supprime-…@goship.invalid` ne s'ouvrait plus dans Authentication > Users, et sa
  suppression échouait (« Failed to delete user: Database error loading user »). Le blocage
  dure désormais cent ans, une date lisible. Le client supprimé ne peut toujours pas se
  reconnecter.
- La migration répare les comptes déjà supprimés par l'ancienne version (même blocage, date
  lisible) ; relancée, elle ne trouve plus rien à faire.
- `essai-mobile.py` : 125 vérifications (la réparation d'un compte à date infinie comprise).

## 29/09/2026 — « Continuer avec Google » vérifié de bout en bout

Aucun changement de code. Le propriétaire a fait l'aller-retour réel avec Google sur le site
(compte créé, nom repris de Google, formulaire du profil ouvert) et dans l'application
Android construite depuis `main` (3294441, profil `preview`). Dans l'application, le retour
tombait d'abord sur le site : l'adresse `goshipexpress://…` n'était pas encore acceptée dans
Supabase > URL Configuration. Le guide (README, « Continuer avec Google ») donne désormais
les trois adresses de l'application.

## site-2026.09.29.2 — un profil complet avant la première pré-alerte (publié le 29/09/2026)

Migration passée le 29/09/2026 par le propriétaire (contrôle `2 | false | 1`) : **un seul fichier**, `outils/supabase-profil-complet.sql` (le dernier de
la chaîne, 16ᵉ). Il ajoute une fonction et un déclencheur fermés à tous ; il ne change aucune
donnée. Contrôle attendu : `2 | false | 1`.

- La base refuse une nouvelle pré-alerte (`PROFILE_INCOMPLETE`) tant que le profil du client
  n'a pas son nom, son téléphone, son pays et sa ville — par `creer_prealerte` comme par
  l'écriture directe des anciennes versions de l'application. Les pré-alertes déjà
  enregistrées ne sont pas touchées.
- *Mon compte* ouvre de lui-même le formulaire du profil quand il est incomplet (compte
  ouvert avec Google, le plus souvent), sous le bandeau « Complétez votre profil ».
- Bancs : `essai-mobile.py` section M (10 cas) ; la sonde et `controle-securite.sql`
  connaissent la 16ᵉ migration ; les clients d'essai ont un téléphone.

## site-2026.09.29.1 — « Continuer avec Google » (publié le 29/09/2026)

Migration passée le 29/09/2026 par le propriétaire (contrôle `2 | false | true`) : **un seul fichier**, `outils/supabase-connexion.sql` (le dernier de la
chaîne, 15ᵉ). Il ajoute deux fonctions fermées à tous et remplace le déclencheur qui crée
le profil d'un nouveau compte ; il ne change aucune donnée. Contrôle attendu :
`2 | false | true`. Puis les réglages de Google et de Supabase (README, « Continuer avec
Google ») : tant qu'ils ne sont pas faits, le bouton reste caché et rien ne change.

- *Se connecter* et *Créer un compte* : « Continuer avec Google », au-dessus du
  formulaire, seulement si Supabase a activé Google (réglages publics
  `/auth/v1/settings`). Retour toujours sur *Se connecter* : session ouverte, ou phrase
  d'erreur (« annulée », « n'a pas abouti »), en quatre langues.
- Le profil d'un compte Google reprend le nom (`full_name`, `name`, prénom + nom) et la
  langue du compte Google ; le formulaire passe avant. Code client et e-mails de bienvenue
  comme avant ; « Supprimer mon compte » retirait déjà le lien Google (`auth.identities`).
- *Mon compte* : « Complétez votre profil » tant que pays, ville ou téléphone manquent.
- `api.js` : `fournisseursConnexion` et `connecterAvec`, dans les trois modes (démo et
  site fermé : aucun bouton).
- Bancs : `essai-mobile.py` section L (10 cas) ; la sonde et `controle-securite.sql`
  connaissent la 15ᵉ migration.

## site-2026.09.28.8 — le favicon se met à jour dans les navigateurs (publié le 28/09/2026)

Aucune migration. Les adresses des icônes du site portent maintenant un numéro
(`?v=2026-09-28`, `ICONES_VERSION` dans `outils/generateur/build.py`) : un navigateur
qui gardait l'ancien favicon sous la même adresse recharge le nouveau. Les pages
traduites (`en/`, `es/`, `ht/`) demandaient `favicon.ico` dans leur propre dossier, où
il n'existe pas : `traduire.py` le fait maintenant pointer vers celui de la racine.

## site-2026.09.28.7 — regroupement des factures : encaisser, retirer, sortir des colis (publié le 28/09/2026)

Migration : **un seul fichier**, `outils/supabase-regroupement.sql` (le dernier de la
chaîne, 14ᵉ), passée par le propriétaire avant la publication (contrôle : `1 | false`).
Il ajoute une fonction ; il ne change aucune donnée. Sans lui, « Sortir du
regroupement » répondrait « La base n'est pas à jour » ; le reste du tableau de bord
marcherait comme avant.

- Fenêtre « Regrouper des factures » : chaque facture a « Encaisser » (la fenêtre du
  paiement s'ouvre ; payée, même en partie, elle quitte la liste) et « Retirer » (elle
  quitte la liste sans que la facture change ; « Tout remettre » la ramène).
- Une facture de colis à payer, sans paiement, d'au moins deux colis : « Sortir des
  colis de cette facture » (fenêtre de la facture, et fiche : « Sortir des colis »).
  Les colis cochés passent sur leur propre facture, les autres sur une seconde ; la
  facture regroupée est annulée et renvoie vers la seconde (`remplacee_par`). Chaque
  facture compte ses frais de service (sortir des colis en ajoute une fois) ; l'aperçu
  le montre avant de valider. « Sortir et encaisser » ouvre ensuite le paiement de la
  facture des colis sortis. Refusé : tous les colis, un colis étranger, une facture
  payée, annulée ou qui a reçu un paiement, une facture sans colis.
- `sortir_du_regroupement` (base) et sa copie démo (`api.js`), clé d'idempotence,
  journalisé (`facture.sortie_regroupement`). Le lien de paiement n'est pas recopié
  (il portait le montant regroupé) : le tableau de bord en pose un sur chaque facture.
- Bancs : `essai-finances.py` section R (21 cas), `essai-finances.js` section Q
  (16 cas) ; `sonder.sh` et `controle-securite.sql` connaissent la 14ᵉ migration.

## site-2026.09.28.6 — « Supprimer mon compte » dans l'application mobile (publié le 28/09/2026)

Migration exécutée par le propriétaire le 28/09/2026 (contrôle `1 | false | 1`, sonde
anonyme : 13 migrations sur 13) : **un seul
fichier**, `outils/supabase-compte.sql` (le dernier de la chaîne). Il ajoute une
colonne vide (`clients.supprime_le`) et une fonction ; il ne change aucune donnée.
Sans lui, l'application répond « La suppression du compte n'est pas encore
disponible » et renvoie vers WhatsApp.

- `supprimer_mon_compte` : le client connecté supprime son compte lui-même. Profil
  vidé (nom, e-mail, téléphone, adresse), connexion bloquée pour toujours, sessions
  fermées, téléphones et pré-alertes en attente effacés, adresse e-mail libérée.
  Colis, factures et paiements restent, sans ses coordonnées (la ligne du compte n'est
  jamais effacée : factures et paiements la suivent en cascade). Refusé à un compte
  de l'équipe, tant qu'un colis n'est pas livré ou qu'une facture reste à payer.
  Journalisé (`client.suppression_demandee`).
- Bancs : `essai-mobile.py` section K (18 cas) ; la doublure d'`auth` a les colonnes
  et tables de GoTrue que la fonction touche ; `sonder.sh` et `controle-securite.sql`
  connaissent la 13ᵉ migration.

## site-2026.09.28.5 — nouvelles icônes (application de bureau, site) (publié le 28/09/2026)

Aucune migration, aucune donnée modifiée. Toutes tirées du même dessin (le colis et
sa flèche, fourni par le propriétaire).

- Application de bureau (`bureau/build/icone.png`) : tuile blanche arrondie à la
  manière de macOS, avec son ombre ; Windows en tire son `.ico` à la construction.
- Site : icône d'écran d'accueil de l'iPhone (`apple-touch-icon.png`, 180 px) et
  favicons (`favicon-32.png`, `favicon-64.png`, `favicon.ico` 16/32/48).

## site-2026.09.28.4 — formulaire du colis : prix fixé à la main ; fenêtres protégées (publié le 28/09/2026)

Publié à la demande du propriétaire **avant** la migration. Tant qu'elle n'est pas
passée, la base ignore le prix saisi à la main et facture poids × tarif ; les fenêtres
protégées marchent déjà. Migration : `supabase-services.sql`, puis toute la chaîne
qui le suit dans l'ordre jusqu'à `supabase-rapports.sql` (outils/migrations.txt). Elle
ajoute une colonne (`colis.prix_fixe_usd`, vide par défaut : tous les colis existants
gardent leur prix calculé) et ne change aucune donnée. Sans elle, l'ancienne base
ignorerait le prix saisi et facturerait poids × tarif.

- « Enregistrement du colis » : case « Fixer le prix à la main » (qui peut modifier les
  factures : administrateur, gérant). Le prix saisi (0 à 100 000 $) remplace poids ×
  tarif ; les frais de service restent ajoutés sur la facture. La base le vérifie
  (`regles_colis`) et le journalise ; décocher la case revient au prix calculé. La
  ligne de facture n'affiche alors aucun tarif au livre ; la fiche dit « Prix fixé à la main ».
- Toutes les fenêtres du tableau de bord : un clic à côté ne les ferme plus. Échap, ×
  ou « Annuler » sur une fenêtre où l'on a commencé à saisir demandent « Fermer sans
  enregistrer ? » ; sans saisie, elles se ferment comme avant.

## site-2026.09.28.3 — tableau de bord : onglet « Rapport » (publié le 28/09/2026)

Migration passée par le propriétaire avant la publication : `supabase.sql` (les
permissions `reports.create`, `reports.edit`, `reports.delete`), puis toute la chaîne
dans l'ordre jusqu'au nouveau `supabase-rapports.sql` (outils/migrations.txt) ;
`audit-production.yml` : 12 migrations présentes sur 12.
`supabase-rapports.sql` ajoute une table (`rapports`), trois index et des fonctions ; il
ne change aucune donnée. Sans lui, l'onglet répond « La base n'est pas à jour ».

- Onglet « Rapport » (administrateur, gérant) : période, statut du colis, état de la
  facture, type ; cartes (colis, factures, payé, impayé, annulé, supprimées, encaissé,
  clients, activité) ; colis, étapes, factures (et supprimées), paiements, clients,
  activité du journal d'audit, page par page.
- Rapports enregistrés : créer (administrateur, gérant), modifier et supprimer
  (administrateur), détails, voir, imprimer, PDF ; journalisés.
- Impression A4 portrait ou paysage : logo, en-tête, pied de page numéroté.

## site-2026.09.28.2 — tableau de bord : actions dans la fiche seulement (publié le 28/09/2026)

Aucune migration, aucune donnée modifiée.

- Colis, clients, factures : les boutons quittent les lignes (Mettre à jour, Voir la
  facture, Étiquette ; Ses colis, Ses factures, + Colis ; Encaisser, Imprimer,
  Détails, WhatsApp, Annuler). Ils ne sont plus que dans la fiche qu'un clic sur la
  ligne ouvre, avec les mêmes permissions.

## site-2026.09.28 — tableau de bord : fiches complètes, destinations réelles (publié le 28/09/2026)

Aucune migration nouvelle (celle de `site-2026.09.27.3` reste à relancer pour le
filtre « Agence »). Aucune donnée modifiée.

- Destination : seulement les villes que les colis vers le pays choisi portent
  vraiment, rangées par département ou province ; plus aucune ville sans colis.
- Filtre Statut : affichage rendu identique à avant le 27/09 (« (0) » compris).
- Fiche d'un colis par sections : informations générales et code-barres,
  destinataire, expéditeur, colis, parcours, historique complet ; « Modifier » en
  plus, chaque action selon les permissions du rôle.
- Fiches d'une facture (colis facturés, paiements, montants), d'un client (derniers
  colis, factures, paiements, lus à l'ouverture) et d'un paiement reçu.
- Poste de scan : « Fiche complète » ouvre la fiche du colis scanné.
- Langue : les traductions du tableau de bord rejoignent les dictionnaires du site
  (`outils/traductions/`) ; les mots déjà traduits sur le site sont repris tels quels.

## site-2026.09.27.3 — tableau de bord : filtres fixes, fiche d'une ligne, langue (publié le 27/09/2026)

Migration en lecture seule **à relancer par le propriétaire**, sans urgence :
`supabase-analytics.sql` puis `supabase-mobile.sql` (SQL Editor, « Copy raw file »).
Elle ajoute la clé de filtre `agence` et, dans les choix des filtres, le pays de
chaque ville et le nombre de colis par agence ; aucune table, aucune donnée, aucune
règle ne change. Tant qu'elle n'est pas passée, le filtre « Agence » reste désactivé
(la page le dit) et les villes des colis s'ajoutent sous chaque pays.

- Filtres de la vue générale : Pays (Haïti, Santo Domingo, USA), Destination (toutes
  les villes du pays choisi : communes d'Haïti, municipalités dominicaines, plus
  celles des colis), Mode (aérienne, maritime, terrestre), Statut (inchangé), Agence
  (USA : au dépôt de Miami ; Haïti, Santo Domingo : arrivé dans le pays).
- Un clic sur une ligne ouvre sa fiche, dans tous les onglets. Un colis : client,
  route, mode, poids, montant, lieu, dates, parcours en sept étapes datées, et
  « Mettre à jour », « Voir la facture », « Étiquette », « Voir le client ». Clients,
  factures, paiements, équipe, analytics, scanner : leurs colonnes et leurs boutons.
  La recherche rapide et les « Ouvrir » de la vue générale ouvrent aussi la fiche.
- Sélecteur de langue dans la barre (FR, EN, ES, HT), gardé sur l'appareil.
- Les régions et villes de l'espace client passent dans `assets/js/lieux.js`,
  partagé avec le tableau de bord (aucun changement visible).

## site-2026.09.27.2 — tableau de bord : filtres, apparence, direct, disposition (publié le 27/09/2026)

Migration en lecture seule, appliquée en production le 27/09/2026 avant la
publication : `supabase-analytics.sql` relancé (contrôle de fin : 15 | 8 | 0 | true),
puis `supabase-mobile.sql` (contrôle : 1 | false | 2 | 1). Elle ajoute
`vue_generale_filtree` et ses aides ; aucune table, aucune donnée, aucune règle ne
change. Une base sans elle garde un tableau de bord entier, filtres désactivés.
Barre du haut : sur une ligne jusqu'à 1365 px (elle passait sur deux lignes à 1280 px).

- Correction : le menu latéral défilait avec la page et laissait un blanc dessous
  (la vue générale portait par erreur la classe à hauteur fixe de l'aperçu d'e-mail,
  depuis `site-2026.09.27`). Il reste fixe sur toute la hauteur.
- Menu en trois groupes : Opérations, Finance (dont « Encaissements », le module
  Finances des Analytics), Gestion.
- Vue générale : filtres par pays, destination, mode de transport, statut et agence
  (lieu actuel du colis), comptés par la base ; les cartes que les filtres ne
  découpent pas le disent.
- Direct : état (en direct, mise à jour chaque minute, en pause), heure des chiffres,
  « Suspendre / Reprendre le direct ».
- « Personnaliser » : blocs affichés et leur ordre, gardés sur l'appareil.
- Apparence claire, sombre ou système (engrenage de la barre, ou Réglages), et
  animations au défilement avec un léger relief, coupées par le réglage
  « Animations » ou quand le système demande moins d'animations.

## site-2026.09.27 — nouvelle vue générale du tableau de bord (publié le 27/09/2026)

Aucune migration, aucune donnée modifiée : la page ne lit que `vue_generale` et les
Analytics, déjà en production.

- Tableau de bord : la vue générale reprend la maquette Claude Design « GoShip
  Dashboard » aux couleurs du logo (bleu nuit, orange, bleu), sur tous les écrans.
  Chiffres de `vue_generale` et, pour les comptes qui voient les rapports, des
  Analytics (comparaison à la période précédente, routes, villes, clients actifs).
  Les blocs de la maquette sans donnée dans la base (marge, agences, filtres par
  mode de transport, « mises à jour simulées ») n'ont pas été repris.

## site-2026.09.26.2 — finalisation de la mise en production (publié le 26/09/2026)

Aucune page ne change, aucune donnée n'est modifiée. **Verdict : NO-GO**
(docs/production/go-no-go.md) — preuves nouvelles : 9 migrations sur 11 en
production ; confirmation des adresses e-mail désactivée.

- Audit anonyme de la production (`sonder.sh`, `audit-production.yml`).
- Contrôles de la production en lecture seule (`controler.sh`,
  `controles-production.yml`) : journal publiable, détail chiffré.
- Préproduction outillée (`preproduction.yml`, `appliquer-chaine.sh`,
  `essai-metier.sql` dans une transaction annulée) ; profil EAS `staging`
  (dépôt mobile).
- Restauration d'épreuve après chaque sauvegarde, RPO et RTO mesurés ;
  sauvegarde chiffrée pour deux destinataires ; définition des tables de comptes
  sauvegardée.
- Surveillance : CRITIQUE / ATTENTION, fonctions du site et de l'application,
  réglage de confirmation d'e-mail, seconde personne (`ALERTE_WEBHOOK`),
  battement externe (`HEARTBEAT_URL`).
- Bureau : signature Developer ID + notarisation et Authenticode dès que les
  certificats sont posés.
- Actions de GitHub épinglées par empreinte, Dependabot.
- Essais : `essai-production.py` 70/70 (H à K nouvelles), `essai-mobile.py` 87/87
  (section Z), mobile 52/52.

## Non publié — pages de la Phase 11 (PR #13)

**À fusionner juste après `supabase-notifications.sql` en production**
(docs/production/deployment.md, « Une exception »).

- Clients : notifications dans « Mon compte » (badge, filtres, lu, préférences)
  et dans l'application.
- Équipe : onglet Notifications (règles, centre des envois, envois d'un colis) ;
  le dialogue d'un colis n'envoie plus lui-même d'e-mail ni de WhatsApp.
- Essais : `essai-notifications.py` / `.js`, remis dans `essais.yml`.

## site-2026.09.26 — outillage de production (publié le 26/09/2026)

Aucune page du site ne change, et **aucune migration n'a été exécutée** en
production. Verdict de mise en production : **NO-GO** (docs/production/go-no-go.md).

### Publication
- `deploy.yml` ne publie plus `CLAUDE.md`, `CHANGELOG.md`, `.htaccess`, `_headers`,
  `_redirects` ; refuse de publier un fichier de travail ou une clé secrète ;
  vérifie le site publié (`surveiller.sh`).
- `surveillance.yml` : toutes les 30 minutes. `essais.yml` : tous les bancs
  d'essai à chaque PR. `sauvegarde.yml` : chaque jour, une fois ses secrets posés.

### Base (fichiers seulement, à exécuter selon docs/production/deployment.md)
- `outils/migrations.txt` : la chaîne officielle.
- `supabase-notifications.sql` (Phase 11) et `supabase-production.sql` (`sante()`).
- `supabase.sql` : la contrainte `notifications_canal_check` accepte `app` (la
  chaîne ne se rejouait plus sur une base ayant des notifications de la Phase 11).
- `supabase-code-client.sql`, `supabase-factures.sql`, `supabase-numero-facture.sql`
  refusent de s'exécuter sur une base à jour (`supabase-factures.sql` aurait remis
  une ancienne version de `mes_factures`).

### Outils et documentation
- `outils/production/` : contrôles de sécurité et d'intégrité (lecture seule),
  sauvegarde chiffrée et restauration, surveillance.
- `docs/production/` : GO / NO-GO, runbook, déploiement, sauvegarde, reprise,
  surveillance, incidents, retour arrière, versions, dépannage.

### À faire à la main
- `docs/production/go-no-go.md`, actions A1 à A9.

## Déjà sur `main` (avant le 26/09/2026, jamais étiqueté)

Publié sur GitHub Pages au fil des fusions, sans version ni étiquette. L'état de
la base de production par rapport à ces changements n'est **pas connu**
(go-no-go.md, B1).

| Phase | Changement | Migration |
|---|---|---|
| 1 | Générateur des pages, factures imprimables, étiquettes 4×6, QR et Code128 | — |
| 2 | Règles des colis et des factures appliquées par la base | `supabase-services.sql` |
| 3 | Événements de colis ; le statut ne change que par eux | `supabase-evenements.sql` |
| 4 | Poste de scan | `supabase-scanner.sql` |
| 5 | Paiements, soldes, annulations, regroupement de factures | `supabase-finances.sql` |
| 6 | Rôles employé / gérant / administrateur et permissions | `supabase.sql` (partie 4) |
| 7 | Vue générale du tableau de bord, recherche rapide ; nouvel habillage | `supabase-tableau-de-bord.sql` |
| 8 | Analytics | `supabase-analytics.sql` |
| 9 | Application de bureau Windows / macOS (1.0.0) | — |
| 10 | Pré-alerte sans doublon pour l'application mobile | `supabase-mobile.sql` |

Application mobile (dépôt `goship-express-app`) : version de production 1.0.0
(build 1) fusionnée le 26/09/2026, **pas encore publiée** sur les boutiques.
