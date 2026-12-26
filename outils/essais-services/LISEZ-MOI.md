# Les règles métier, éprouvées des deux côtés

`outils/supabase-services.sql` met les règles métier dans la base : prix,
statuts, permissions, doublons, journal. Le mode démonstration
(`assets/js/api.js`) en garde une copie, pour que le tableau de bord se
comporte sur votre ordinateur exactement comme en ligne. Ce banc d'essai
vérifie les deux, et vérifie qu'ils disent la même chose.

```bash
python3 outils/essais-services/essai-services.py     # les règles métier (Phase 2)
python3 outils/essais-services/essai-evenements.py   # le moteur d'événements (Phase 3)
python3 outils/essais-services/essai-scanner.py      # le poste de scan, côté base (Phase 4)
python3 outils/essais-services/essai-finances.py     # paiements, soldes, annulations (Phase 5)
python3 outils/essais-services/essai-permissions.py  # rôles, permissions, isolation des clients (Phase 6)
python3 outils/essais-services/essai-tableau.py      # le tableau de bord : chiffres, rôles, périodes (Phase 7)
python3 outils/essais-services/essai-analytics.py    # les Analytics : périodes, délais, créances, volume (Phase 8)
python3 outils/essais-services/essai-mobile.py       # l'application mobile par l'API réelle : isolation, pré-alertes (Phase 10)
python3 outils/essais-services/essai-notifications.py # les notifications : règles, file, envois (Phase 11)
python3 outils/essais-services/essai-accuses.py      # les accusés de réception des push : « livré », téléphones oubliés (36)
python3 outils/essais-services/essai-suivi-courriels.py # le suivi des e-mails chez Brevo : « livré », refus en différé (49)
python3 outils/essais-services/essai-production.py   # la mise en production : chaîne, contrôles, sauvegarde et restauration (Phase 12)
python3 outils/essais-services/essai-communication-center.py # le Communication Center : arrêt d'urgence, consentements, outbox, rejeu de la chaîne
python3 outils/essais-services/essai-communication-non-regression.py # accusés, suivi des e-mails et programmes rejoués avec le Communication Center
bash outils/essais-services/essai-sauvegarde-locale.sh # la sauvegarde du code sur le Mac (outils/sauvegarde-locale), sans vraie clé ni vrai bucket
python3 outils/essais-services/essai-rapports.py     # les rapports : permissions, périodes, chiffres, journal, suppression
python3 outils/essais-services/essai-corrections.py  # prix fixé sans poids, envois du colis, journal des modifications, ville et adresse de livraison
python3 outils/essais-services/essai-compta.py       # centre comptable, Phase 1 : écritures, taux, périodes, extourne, droits
python3 outils/essais-services/essai-compta-tarifs.py # centre comptable, Phase 2 : promotion, coût du transporteur, instantané du colis
node outils/essais-services/essai-compta-tarifs.js     # la promotion en démonstration
python3 outils/essais-services/essai-compta-clients.py # centre comptable, Phase 3a : créances, encaissements, revenu à l'encaissement
python3 outils/essais-services/essai-compta-fournisseurs.py # centre comptable, Phase 3b : fournisseurs, transporteur, dépenses, trésorerie
python3 outils/essais-services/essai-compta-devises.py # centre comptable, Phase 4 : valeur historique, devise reçue, change réalisé, marge brute
python3 outils/essais-services/essai-compta-fiscal.py  # centre comptable, Phase 6 : règles datées, NCF jamais inventés, 606 à 609, revue, export journalisé
python3 outils/essais-services/essai-compta-rapprochement.py # centre comptable, Phase 7 : relevés, rapprochement, résultat, bilan, flux, grand livre, contrôles
python3 outils/essais-services/essai-suivis-associes.py     # plusieurs numéros de suivi par colis : SHEIN → Yun Express → GOFO, recherche, pré-alertes, journal
node outils/essais-services/essai-suivis-associes-navigateur.mjs   # la même chose à l'écran (base d'essai puis démo)
python3 outils/essais-services/essai-compta-recette.py  # centre comptable, Phase 8 : les 17 parcours de bout en bout, aucune requête sortante
node outils/essais-services/essai-compta-navigateur.mjs # centre comptable, Phases 5 à 8 : l'onglet, contre « essai-mobile.py --serveur » (port 54321) et le site servi sur 8765
node outils/essais-services/essai-demo.js            # le mode démonstration seul
node outils/essais-services/essai-scanner.js         # le lecteur de codes et le poste en démonstration
node outils/essais-services/essai-finances.js        # les finances en démonstration
node outils/essais-services/essai-permissions.js     # les rôles en démonstration
node outils/essais-services/essai-tableau.js         # le tableau de bord en démonstration
node outils/essais-services/essai-analytics.js       # les Analytics en démonstration
node outils/essais-services/essai-rapports.js        # les rapports en démonstration
node outils/essais-services/essai-corrections.js     # les corrections du 12/10/2026 en démonstration
```

**À relancer après toute modification de `supabase.sql`,
`supabase-services.sql`, `supabase-evenements.sql`, `supabase-finances.sql`,
`supabase-tableau-de-bord.sql`, `supabase-analytics.sql`, `supabase-mobile.sql`, `supabase-notifications.sql`, `supabase-production.sql`, `supabase-rapports.sql`, `supabase-compte.sql`, `supabase-regroupement.sql`, `supabase-connexion.sql`, `supabase-profil-complet.sql`, `outils/production/` ou des règles dans
`api.js`.**

## Ce que prouve `essai-services.py`

Il installe la base **complète** — `supabase.sql`, `supabase-facturation.sql`,
`supabase-services.sql` —, la réinstalle deux fois dans le désordre pour
vérifier qu'elle se rejoue sans risque, puis joue les rôles du site : un membre
de l'équipe, deux clients, un visiteur. Chacun est connecté comme le fait
vraiment le site (rôle `authenticated` ou `anon`, compte dans le jeton) : les
règles de sécurité des tables s'appliquent donc pour de bon.

- **Création d'un colis** : numéro, statut « Reçu », tarif, prix calculé par la
  base (celui envoyé par la page est ignoré), événement initial, facture créée
  dans la même transaction.
- **Validation** : quatorze refus (poids nul, négatif, absent, illisible, absurde ;
  tarif ; description ; client inconnu ou compte d'équipe ; service ;
  destination ; date future), chacun avec son code.
- **L'ancien chemin** : écrire directement dans la table ne contourne rien.
- **Permissions** : un client ne crée, ne change ni ne facture rien ; un
  visiteur n'appelle même pas les fonctions.
- **Transitions** : le parcours normal, les étapes facultatives, l'incident et
  son retour, la correction d'une erreur, les refus.
- **Idempotence et concurrence** : double clic, requête répétée, deux membres
  de l'équipe sur le même colis au même instant, deux créations identiques
  simultanées, deux factures simultanées, scan répété.
- **Facturation** : doublons refusés, total calculé par la base, facture
  arrêtée, annulation puis refacturation.
- **Journal d'audit** : qui, quoi, avant, après — et jamais l'adresse d'un
  client.
- **Suivi** : public (ni nom, ni note, ni prix) et interne.
- **RLS** : chaque client ne voit que ses colis ; la sécurité reste active sur
  toutes les tables ; toute fonction « security definer » a son `search_path`.
- **Volume** : 5 000 colis, une page filtrée en moins d'une seconde.
- **Les deux côtés d'accord** : même matrice des transitions (tous les cas,
  un par un), mêmes tarifs, mêmes prix au cent près.

## Ce que prouve `essai-evenements.py`

- **La migration** : il installe d'abord la base telle qu'elle est publiée
  (les fichiers de la dernière version, lus dans Git — variable
  `GOSHIP_AVANT` pour en choisir une autre), y crée colis, factures et
  historique, puis installe la nouvelle version par-dessus. Les événements
  passés restent intacts au caractère près, aucun n'est inventé, factures et
  prix ne bougent pas, et un ancien colis continue sa route.
- **Les transitions** : valides, refusées, « Action requise » et son retour,
  la livraison, « Livré » final, la correction avec son motif.
- **Les événements sans changement de statut** : inspection, consolidation,
  chargement — invisibles pour le client et le suivi public.
- **Un événement est un fait** : ni modifiable ni effaçable, même au SQL
  Editor ; un client ne peut ni en écrire ni en fabriquer.
- **Double scan, idempotence, conflits** et **concurrence** : deux postes sur
  le même colis au même instant, la même requête HTTP en double, un retry
  réseau.
- **L'historique complet** d'un colis : exactement les événements attendus,
  avec statut d'avant, statut d'après, auteur et heure, dans le même ordre à
  chaque lecture.
- **Les deux côtés d'accord** : le catalogue des événements, la nature de
  chaque transition et chaque validation d'opération, cas par cas, entre la
  base et `api.js`.

## Ce que prouvent `essai-scanner.py` et `essai-scanner.js`

- **La lecture des codes** : le code-barres et le QR de nos étiquettes, les
  QR imprimés en local ou dans une autre langue, les numéros tirés au
  hasard, les cartons Amazon, UPS, SHEIN et USPS (avec son préfixe 420), un
  scanner QWERTY branché sur un poste AZERTY — et tout ce qui doit être
  refusé sans même interroger la base (code trop court, QR de facture…).
- **Le rythme des frappes** : un scanner sans touche Entrée est reconnu, une
  saisie à la main n'est jamais envoyée toute seule.
- **La fiche** : ce que le poste affiche, sans adresse ni téléphone du client,
  et les seules opérations que la base permet.
- **Scan → opération → événement → statut**, le double scan, le retry après
  coupure, les opérations refusées, le colis livré, l'action requise, deux
  postes en même temps, et une recherche parmi 20 000 colis par l'index.

## Ce que prouve `essai-finances.py`

- **La migration** : la base publiée (version `97f53f0`, variable
  `GOSHIP_AVANT`) reçoit des factures à l'ancienne — payée par « Marquer
  payée », à moitié payée, annulée avec de l'argent dessus, sans frais
  (d'avant le 22/09), montant libre —, puis la nouvelle version s'installe
  par-dessus, trois fois dans le désordre. Aucune facture ni ligne ne bouge ;
  chaque montant payé devient un paiement « repris », une seule fois.
- **La facture de 31 $** reste 31 $ partout : base, espace client, tableau de
  bord, et `totauxFacture` d'`api.js` nourri des réponses de la base.
- **Les tarifs** : 10 lb × 2,50 $ = 25 $ reste 25 $ quand le tarif par défaut
  passe à 3 $ ; un nouveau colis prend le nouveau tarif.
- **Le regroupement** : 20 + 15 + 30 + 10 = 75 $, aperçu compris ; refus
  (paiement, deux clients, une seule facture, sans colis, annulée).
- **Sortir d'un regroupement** (`supabase-regroupement.sql`) : 75 $ → 30 $
  (le colis sorti, ses frais) + 55 $ (les autres) ; échéance et note reprises (pas le lien, qui portait le montant) ;
  même demande renvoyée, rien de refait ; refus (tous les colis, colis étranger,
  aucun, payée, annulée, déjà un paiement, sans colis, un client) ; encaisser le
  colis sorti laisse le reste à payer.
- **Les paiements** : partiel (25 → payé 25, solde 50), multiples
  (25 + 20 + 30), trop-payé (80 $ refusé), montant, moyen et date refusés,
  double clic, même référence, **deux paiements de 50 $ simultanés sur 75 $**
  (un seul passe), annulation motivée puis correction.
- **La garde** : plus de « Marquer payée », de payé écrit à la main, de
  suppression, de ligne ajoutée ou retirée ; un paiement ne se modifie ni ne
  s'efface, même depuis le SQL Editor.
- **Annuler une facture**, **numéros jamais réutilisés**, **RLS** (un client
  ne voit que ses paiements, n'en écrit aucun), **en retard**, **résumé**,
  **scanner et statuts sans effet sur la facture**, **journal et file
  d'événements**, **rapport d'anomalies** qui signale sans rien modifier,
  **volume** (3 000 factures), mêmes moyens de paiement que `api.js`.

`essai-finances.js` rejoue les mêmes cas sur le mode démonstration.

## Ce que prouve `essai-permissions.py`

- **La migration** : la base publiée (`e2d2106`, variable `GOSHIP_AVANT`)
  reçoit des comptes et des données, puis la nouvelle version s'installe par
  dessus, trois fois dans le désordre : personne ne change de rôle, rien ne
  bouge, et plus aucune règle de sécurité ne teste « administrateur ».
- **Les rôles** : l'administrateur nomme un gérant et une employée ; le
  journal garde qui, sur quel compte, ancien et nouveau rôle. Refus : rôle
  inconnu, compte inconnu, son propre rôle, tout rôle donné par un gérant,
  une employée ou un client ; deux administrateurs qui se rétrogradent au
  même instant laissent toujours un administrateur.
- **L'élévation de privilèges** : écrire « role », son identifiant ou son code
  dans la table (refusé, même si le droit sur la colonne était rouvert),
  modifier le profil d'un autre, s'inscrire avec « role: admin ».
- **La matrice** : chaque action (colis, tarif, statut, scanner, correction,
  historique, factures, paiements, annulations, regroupement, résumé,
  rapport, e-mails, équipe, réglages) pour l'administrateur, le gérant,
  l'employée et le client — par les fonctions et directement dans les tables.
- **L'isolation des clients**, table par table, en lecture comme en
  écriture ; le visiteur non connecté ; toute fonction « security definer »
  ouverte au site vérifie une permission ; la matrice d'`api.js` est celle de
  la base.

`essai-permissions.js` rejoue les mêmes cas sur le mode démonstration.

## Ce que prouve `essai-tableau.py`

Le tableau de bord (`supabase-tableau-de-bord.sql`), installé par-dessus la
version publiée sans qu'une donnée bouge :

- **Base vide** : des zéros partout, aucune alerte, aucune valeur vide.
- **Rôles** : administrateur et gérant voient tout, l'employée tout sauf la
  facturation ; un client et un visiteur sont refusés ; les parties internes
  ne s'appellent jamais seules ; « Mon résumé » ne montre que son compte.
- **Périodes** : aujourd'hui, 7 et 30 jours, mois, mois précédent, année,
  personnalisée ; un paiement à 23 h 30 à Santo Domingo compte pour son jour.
- **Finances** : 75 $ → payé 25 → payé 50 : solde 75, 50, 0 et facturé =
  payé + solde à chaque étape, dans la vue générale, l'onglet Clients,
  l'espace client et la recherche.
- **Scan → tableau de bord** : un scan se voit aussitôt (compteurs, statuts,
  activité, dernier scan) ; deux scans simultanés n'en comptent qu'un ; une
  livraison corrigée ne compte plus.
- **Recherche** : numéro, début, QR, suivi, code, nom, téléphone, e-mail,
  facture — et « % » ne liste jamais tout.
- **Volume** : 1, 100, 1 000 puis 6 000 colis, chaque chiffre égal au
  `count(*)` de la table, la vue générale en moins d'une demi-seconde, et
  chaque recherche servie par un index.
- **Les deux côtés d'accord** : même forme de réponse et mêmes jours de
  période en démonstration (`essai-tableau.js --formes`, `--periodes`).

## Ce que prouve `essai-analytics.py`

Les Analytics (`supabase-analytics.sql`), installées par-dessus la version
publiée sans qu'une donnée bouge :

- **Rôles** : administrateur et gérant lisent les huit rubriques ; employée,
  client et visiteur sont refusés ; les aides internes ne s'appellent pas.
- **Périodes** : les dix, avec leur période précédente, et les mêmes jours
  que le tableau de bord pour les codes communs ; une période à l'envers,
  trop longue ou inconnue est refusée ; à Santo Domingo, 23 h 59 le 31 mars et
  0 h 00 le 1er avril, 23 h 59 le 31 décembre et 0 h 00 le 1er janvier tombent
  chacun dans leur jour ; une variation contre zéro ne donne jamais Infinity.
- **Un mois contrôlé** (mars 2026) : chaque chiffre attendu à la main — reçus,
  poids, livrés, délais (moyenne, médiane, extrêmes), transitions, retours en
  arrière et corrections.
- **Finances** : 75 $ payé 25 puis 50 → 0 ; 75 $ payé 25 → 50 ; facturé ≠
  encaissé ; créances reconstituées à une date passée égales au solde du
  moment ; âge des créances.
- **Tarif historique** : un colis à 3 $/lb reste à 3 $/lb quand le tarif passe
  à 4 $.
- **Les mêmes chiffres que la vue générale** (reçus, livrés, facturé,
  encaissé, statuts, créances).
- **Volume** : 10 000 colis, 100 000 événements, 5 000 factures — chaque
  fonction en moins de 3 secondes (1,5 en pratique).
- **Les deux côtés d'accord** : même forme de réponse et mêmes jours de
  période en démonstration (`essai-analytics.js --formes`, `--periodes`).

## Ce que prouve `essai-demo.js`

Les mêmes cas, rejoués sur le mode démonstration de `api.js`, chargé hors
navigateur. Les codes d'erreur doivent être identiques à ceux de la base.

## À installer une fois

```bash
pip3 install pgserver pglast
```

Et Node.js pour `essai-demo.js` (déjà présent si vous avez installé
l'application mobile).

## Ce que l'essai ne prouve pas

Comme `outils/essais-sql/`, il remplace par des doublures ce qui n'existe que
chez Supabase : les comptes (`auth`), le coffre-fort (`vault`), les appels
sortants (`pg_net`) et le stockage. La base d'essai est écrite dans un dossier
temporaire du système, jamais dans le site.

## Ce que prouve `essai-mobile.py`

Il installe les neuf migrations (la mobile, deux fois de plus), crée deux clients
(Marie, 25 colis ; Jean, 2 colis), une employée et un administrateur, des événements
(parcours complet, inspection interne, action requise, correction), des factures et
des paiements. Puis il envoie **les requêtes HTTP exactes** de l'application mobile
(`lib/api.js` du dépôt `goship-express-app`) à un **vrai PostgREST 12**, avec le
jeton d'un client — comme quelqu'un qui contournerait l'application :

- **Isolation** : Marie n'obtient rien de Jean (colis, étapes, factures, lignes,
  paiements, pré-alertes, profil, téléphones, notifications), ne modifie ni ne
  supprime rien à lui, ne fait pas sonner son téléphone ; le visiteur n'a rien.
- **Liste** : pages de 20, filtres et recherche faits par la base, index utilisé ;
  10 000 colis chez un client : une page en quelques millisecondes.
- **Étapes** : une opération interne ou une étape corrigée n'est pas montrée.
- **Accueil et Historicité** (section N) : l'accueil demande ses deux colis par les
  statuts « en cours » et n'en montre jamais un livré, même mis à jour à l'instant ;
  l'historique (Compte > Historicité) demande les colis livrés avec la seule étape
  « livré » de chacun (filtre sur la table liée) pour la date de livraison ; une
  livraison corrigée sort de l'historique et revient à l'accueil ; isolation entre clients.
- **Pré-alertes** (`creer_prealerte`) : sept refus avec leur code, doublon, colis
  déjà arrivé, même envoi répété, cinq requêtes simultanées → une pré-alerte,
  ancien chemin toujours ouvert, limite de 60. Pas de pré-alerte sans nom,
  téléphone, pays et ville, par les deux chemins (section M).
- **Argent** : `mon_resume` et `mes_factures` disent les mêmes soldes ; un client
  n'écrit ni paiement ni montant payé.
- **Compte de l'équipe** : filtré sur son compte, « Mes colis » ne montre pas ceux
  des clients.

Il faut PostgREST 12 (`postgrest` dans le PATH, ou `POSTGREST=chemin`).
`--serveur` garde la base allumée sur `http://localhost:54321` (PostgREST, doublure
de l'authentification, commandes `/essai/panne`, `/essai/revoquer`, `/essai/sql`) :
c'est la base des essais de l'application (`npm run essai:web`, parcours Maestro).

## essai-notifications.py (Phase 11)

Les notifications : événement → règle → notification → envois → statut. Base
jetable avec toute la chaîne de `outils/migrations.txt`, comme en production ;
une relance de `supabase-notifications.sql` relance aussi les migrations qui
la suivent. Les fournisseurs (Expo, Brevo, Meta) ne
sont jamais appelés — la doublure de pg_net garde chaque requête et l'essai
écrit lui-même la réponse du fournisseur (réussite, refus, panne, silence).
Règles et étapes, idempotence (même clé, six traitements simultanés),
factures et paiements, travailleur (nouveaux essais 30 s / 2 min, abandon au
troisième, échecs définitifs), panne de pg_net et moteur cassé sans effet sur
l'opération métier, préférences, sécurité compte par compte, rappels de
retard, échappement et liens, volume (10 000 envois, quatre travailleurs en
parallèle). Le mode démo n'a pas de copie du moteur : rien à comparer côté JS.

    python3 outils/essais-services/essai-notifications.py

## essai-production.py (Phase 12)

Tout ce qui sert à mettre la base en production, éprouvé sur une base jetable
avec les droits par défaut de Supabase (`anon` et `authenticated` reçoivent
EXECUTE sur toute nouvelle fonction) :

- la chaîne `outils/migrations.txt` est la même que celle des bancs d'essai, de
  README.md et de CLAUDE.md ; les six anciens fichiers refusent de s'exécuter ;
- la chaîne s'installe deux fois de suite, puis se rejoue sur une base peuplée
  sans changer une donnée ;
- `controle-securite.sql` et `controle-integrite.sql` passent en lecture seule
  (`default_transaction_read_only`), sont verts sur une base saine et
  signalent chaque défaut injecté (RLS coupée, fonction ouverte aux visiteurs,
  verrou retiré, colis orphelin, paiement d'un autre client, file bloquée…),
  sans jamais afficher un nom ;
- `sante()` : forme exacte de la réponse, `en_retard` quand la file est bloquée ;
- `sauvegarder.sh` puis `restaurer.sh` : mauvaise clé refusée, restauration dans
  une base neuve, chaîne rejouée, empreintes md5 identiques table par table,
  contrôles verts, seconde restauration refusée, l'espace client et la création
  de colis fonctionnent après restauration.

Section L (27/09/2026), la sauvegarde autonome de bout en bout, sur une base
saine (avant les anomalies de la section G) : base injoignable (mot de passe
jamais affiché), `verifier-sauvegarde.sh` avec et sans clé, mauvaise clé, octet
altéré, `stocker.sh` vers deux destinations par le vrai rclone (dossiers
locaux) — envoi relu, jamais de remplacement, rétention (7 au moins, 3
suppressions au plus par passage, fichier étranger épargné), téléchargement,
copie distante altérée refusée —, garde-fous de `restaurer.sh`
(`RESTORE_TARGET`, production sans confirmation, base en service), restauration
chronométrée, `verifier-restauration.sh` (et une base vide ou un verrou coupé
jamais déclarés PASS), `epreuve-restauration.sh` tel que l'appellent les
workflows, aucun secret dans les journaux. Il faut `age` et `rclone`.

Depuis la finalisation, il éprouve aussi (sections H à K) : `controler.sh`
(sortie sans e-mail ni numéro, détail chiffré, mot de passe jamais affiché),
`essai-metier.sql` (le parcours métier passe, ne laisse rien, et échoue si un
verrou est retiré), `appliquer-chaine.sh` (ordre, reprise, refus de la
production, arrêt au premier échec) et la restauration d'épreuve
(`RESTAURATION_ESSAI=1`, deux destinataires, colonnes réelles d'`auth.users`).
`essai-mobile.py` (section Z) éprouve `sonder.sh` et `surveiller.sh` contre son
vrai PostgREST.

Il demande `age` et `age-keygen` (paquet `age`) en plus de pgserver.

    python3 outils/essais-services/essai-production.py


## Programmes (anniversaires, bienvenue, parrainage, GOPOINTS)

    python3 outils/essais-services/essai-programmes.py            # SQL, base jetable (374 vérifications)
    python3 outils/essais-services/essai-courriel-colis.py        # SQL : l'e-mail d'un colis reçu / disponible (58)
    python3 outils/essais-services/essai-lieu-reception.py        # SQL : lieu de réception obligatoire, « Colis reçu à Miami »
    python3 outils/essais-services/essai-courriel-reseaux.py      # SQL : icônes des réseaux sociaux dans le pied des e-mails
    python3 outils/essais-services/essai-identite.py              # SQL : sexe, document et numéro du document à l'inscription
    python3 outils/essais-services/essai-courriel-pied.py         # SQL : pied des e-mails (boutiques), plus d'e-mail de facture
    node outils/essais-services/essai-programmes.js               # copie démo d'api.js (106)
    CHROMIUM=… node outils/essais-services/essai-programmes-tableau.mjs      # onglet Programmes, navigateur
    CHROMIUM=… node outils/essais-services/essai-programmes-navigateur.mjs   # espace client, navigateur

Les deux derniers demandent un serveur statique (`python3 -m http.server 8765` à la racine du site)
et Playwright (celui de l'application mobile). Les montants et les points des essais sont des
valeurs d'essai, jamais celles de GoShip.


## App Intelligence (Phases E et F, base jetable et mode démo seulement)

    python3 outils/essais-services/essai-app-intelligence.py      # SQL, base jetable (134 vérifications)
    node outils/essais-services/essai-app-intelligence-navigateur.mjs   # l'onglet (40 vérifications)
    node outils/essais-services/essai-usage-navigateur.mjs   # la mesure du site (30), base de essai-mobile.py --serveur

Le second se lance après le premier : la section J du banc SQL lit chaque réponse comme le fait
l'onglet (plateformes « toutes », « android », « inconnue », santé, alertes), vérifie les clés que
l'onglet lit et que chaque phrase renvoyée par la base a sa traduction, puis écrit ces réponses dans
`/tmp/goship-essais-services/reponses-app-intelligence.json` (`REPONSES=` pour un autre fichier). Le
banc du navigateur sert le site sur `http://127.0.0.1:8765` (`python3 -m http.server 8765`), remplace
`config.js` par une configuration vide, coupe toute requête vers Supabase et remplace
`API.admin.appIntelligence` par une doublure qui rend ces réponses réelles : onglet caché en démo,
vue d'ensemble, filtres, rubriques, relecture toutes les 60 s (horloge de Playwright), taux masqué,
refus, anglais, apparence sombre, téléphone. `CAPTURES=<dossier>` enregistre les captures.

Place dans la chaîne (après `supabase-courriels-bloques.sql`, avant les candidats du Communication
Center), verrou du propriétaire (liste fermée, code demandé seulement avec un appareil vérifié ou si la double authentification est obligatoire), ingestion (lots, doublons, visiteurs,
horloge, propriétés filtrées, plafonds par installation et plafond global des visiteurs, équipe ignorée), agrégation et activité sur une période
passée, lectures métier contre un calcul indépendant, effacement par `supprimer_mon_compte`, import
des stores (fermé à tous les rôles d'API), alertes, purge, et une mesure du volume (100 000
événements). Aucune requête ne sort ; aucun fournisseur n'est appelé.


## GoShip AI, Phase 1 (noyau central, sans fournisseur d'IA, base jetable seulement)

    POSTGREST=/chemin/vers/postgrest python3 outils/essais-services/essai-goship-ai.py   # base + API réelle (148 vérifications)
    node --test outils/essais-services/essai-goship-ai-noyau.mjs                           # noyau des fonctions Edge (31 essais, Phases 3 et 4 comprises)

Le premier installe `outils/goship-ai/sql/goship-ai-noyau.sql` **après** toute la chaîne de
`migrations.txt` (le fichier n'y est pas : candidat de développement), sous un compte CREATEROLE non
super-utilisateur comme `postgres` chez Supabase, deux fois. Il éprouve le rôle `goship_assistant`
(descente par la fonction avant requête, aucune table, aucune fonction de plus qu'un visiteur hors du
catalogue), la transaction en lecture seule, les deux contextes et la double authentification, les
conversations (idempotence, isolement), les limites (dont quatre tours simultanés), l'interrupteur,
les réglages, la santé, l'immuabilité, l'effacement avec le compte. La section K lance PostgREST
(binaire de `POSTGREST`, ou celui du `PATH`) avec `db-pre-request = public.assistant_avant_requete`
et des jetons signés par un secret propre à la base jetable, puis fait tourner le noyau des fonctions
Edge (`essai-goship-ai-bout-en-bout.mjs`, modèle simulé) contre cette vraie API, et essaie tout ce
qu'on tenterait en contournant la fonction Edge. La section J vérifie à la fin qu'aucune table
opérationnelle n'a changé. Le second n'a ni base ni réseau : une doublure tient lieu de base.
Aucun fournisseur d'IA n'est appelé ; aucune requête ne sort.


## GoShip AI, Phase 2 (base de connaissances gouvernée, base jetable seulement)

    POSTGREST=/chemin/vers/postgrest python3 outils/essais-services/essai-goship-ai-connaissances.py   # 185 vérifications
    python3 outils/goship-ai/connaissances.py verifier                                                 # fiches du dépôt

Le banc installe toute la chaîne, le noyau de la Phase 1, puis
`outils/goship-ai/sql/goship-ai-connaissances.sql` (candidat de développement, hors de
`migrations.txt`), deux fois, sous un compte CREATEROLE non super-utilisateur. Il vérifie que la matrice
des permissions, le noyau et les tables existantes ne changent pas ; le rôle d'import (jamais
`VERIFIED`) et l'atelier du dépôt ; la rédaction et les contrôles automatiques ; l'approbation
(auteur, soumetteur, classe sensible en `aal2`, décision, version proposée par une IA), l'immuabilité,
le refus, la dépréciation et le retour arrière ; les faits vivants lus par `tarifs()` (promotion
comprise) ; la recherche (séparation client / équipe, permissions, double authentification, statuts,
dates, dépendances, langues et repli, injection, limite, forme) ; le jeu de questions de référence
(`docs/goship-ai/connaissances/questions-reference.json`, aucune fuite, seuil de 80 % en français, anglais
et espagnol, simple mesure en créole) ;
la même chose par la vraie API PostgREST ; les garanties de la Phase 1 ; le journal ; enfin
(section L) une base sans App Intelligence : `est_proprietaire()` mise de côté, le fichier se
réinstalle, l'administration approuve une fiche ordinaire et personne ne peut approuver une fiche
sensible, puis la fonction est remise. Aucun fournisseur
d'IA n'est appelé ; aucune requête ne sort. Relancer `goship-ai-noyau.sql` impose de relancer ce
fichier (il redéfinit `assistant_rechercher_connaissances`).


## GoShip AI, Phase 3 (lecture des données en temps réel, base jetable seulement)

    POSTGREST=/chemin/vers/postgrest python3 outils/essais-services/essai-goship-ai-donnees.py   # 126 vérifications

Le banc installe toute la chaîne, le noyau de la Phase 1, puis `outils/goship-ai/sql/goship-ai-donnees.sql`
(candidat de développement, hors de `migrations.txt`), deux fois, sous un compte CREATEROLE non
super-utilisateur avec les privilèges par défaut de Supabase. Données : trois colis, leurs factures, un
paiement partiel, une échéance passée, un incident dont la note contient une consigne, un colis vieilli
de dix jours, et un client dont le **nom** est une consigne. Sections : A installation (gardes,
contrôle `8|0|0|4|0`, contrôle du noyau `t|f|13|0|13|0|0`, rien d'existant ne change, matrice des
permissions et noyau intacts) ; B les lectures appelées (aucune `volatile`, aucun SQL dynamique, types
des paramètres) ; C qui lit quoi (administrateur, gérant, employé, client, sans l'en-tête, visiteur,
double authentification) ; D lecture seule outil par outil (une écriture dans la même transaction
échoue) ; E paramètres hors bornes ; F chaque chiffre comparé à la lecture existante, enveloppe,
données personnelles, parties masquées ; G consignes dans les données ; H la vraie API PostgREST et le
noyau des fonctions Edge (`essai-goship-ai-donnees-bout-en-bout.mjs`, modèle simulé) ; I avec la Phase 2
installée aussi ; J rien d'opérationnel n'a bougé. Aucun fournisseur d'IA n'est appelé ; aucune requête
ne sort.

## GoShip AI, Phase 4 (assistant interne et formation, base jetable et mode démo)

    python3 outils/essais-services/essai-goship-ai-formation.py      # 84 vérifications, base jetable
    python3 outils/goship-ai/formation.py verifier                   # modules du dépôt et copie démo
    python3 -m http.server 8765 --bind 127.0.0.1 &                   # depuis la racine du site
    node outils/essais-services/essai-assistant-navigateur.mjs       # 34 vérifications, mode démonstration

Le premier installe toute la chaîne, le noyau de la Phase 1, puis `outils/goship-ai/sql/goship-ai-formation.sql`
(hors de `migrations.txt`) deux fois, sous un compte CREATEROLE avec les privilèges par défaut de Supabase :
A installation (contrôle `9|12|0|0|0|0`, l'assistant n'a rien) ; B contenu du dépôt ; C gouvernance ; D qui suit
quoi ; E questionnaire corrigé par la base ; F étapes et suivi de l'équipe ; G langues ; H réponses réelles
écrites dans `<tmp>/goship-essais-services/reponses-formation.json` ; I rien d'opérationnel n'a bougé. Le banc
navigateur (lancez d'abord le premier) compare la copie démo d'`api.js` à ces réponses, puis éprouve le panneau
(`assets/js/assistant.js`) : visibilité, Apprendre, Guider, S'entraîner, Demander sans modèle, l'employé, l'anglais,
l'apparence sombre, le téléphone, aucune requête vers Supabase. Détail : `docs/goship-ai/GOSHIP-AI-TRAINING-TESTS.md`.

## GoShip AI : l'écran « Fiches de l'assistant » (mode démo)

    python3 -m http.server 8765 --bind 127.0.0.1 &                   # depuis la racine du site
    node outils/essais-services/essai-connaissances-navigateur.mjs   # 48 vérifications, mode démonstration

Le banc éprouve l'onglet (`assets/js/connaissances.js`) et la copie démo de la relecture des fiches
(`connaissancesDemo` d'`api.js`). Il vérifie A qui voit l'onglet, B la liste et la santé, C une fiche qui porte une
règle (et la forme de la référence), D une approbation et un refus, E une fiche sensible refusée sans propriétaire,
F « Modifier » (nouvelle version soumise, ancienne refusée, auto-approbation refusée, fiche sensible), G l'anglais,
l'apparence sombre et le téléphone, et H que rien d'autre ne change. Aucune requête ne part vers Supabase. Détail :
`docs/goship-ai/GOSHIP-AI-REPONDEUR-SANS-IA.md`, section 9.

## GoShip AI, Phase 5 (assistant des clients, base jetable et mode démo)

    POSTGREST=<chemin> python3 outils/essais-services/essai-goship-ai-client.py   # 144 vérifications, base jetable
    python3 -m http.server 8765 --bind 127.0.0.1 &                                 # depuis la racine du site
    node outils/essais-services/essai-assistant-client-navigateur.mjs              # 29 vérifications, mode démonstration

Le premier installe toute la chaîne, le noyau, les connaissances, les données, puis
`outils/goship-ai/sql/goship-ai-client.sql` (hors de `migrations.txt`) sous un compte CREATEROLE : A installation
(contrôles `t|f|18|0|18|0|0` et `5|0|t|t|0`) ; B le canal des visiteurs (rôle, descente, aucune table) ; C les
fiches (publiques seulement pour un visiteur) ; D les quotas des visiteurs (éteint, par installation, par adresse,
global) et la purge à 30 jours ; E les lectures du client ; F les dossiers de
support ; G la vraie API PostgREST et le noyau Edge de bout en bout (`essai-goship-ai-client-bout-en-bout.mjs`,
modèle simulé) ; H la suppression du compte ; I rien d'opérationnel n'a bougé. Il écrit les vraies réponses dans
`<tmp>/goship-essais-services/reponses-client.json`, que le banc navigateur compare à la copie démo d'`api.js`
avant d'éprouver la fenêtre (`assets/js/assistant-client.js`) : visibilité, visiteur, cliente, refus, plafonds,
rejeu, anglais, téléphone, aucune requête vers Supabase. Aucun fournisseur d'IA n'est appelé.

## GoShip AI, Phase 6 (synchronisation continue, incréments 1 à 4 : détection, propositions dans la base, contrôles, recherche, envoi éteint, surveillance, retour arrière ; CI et base jetable)

    python3 outils/essais-services/essai-goship-ai-synchro.py                       # 127 vérifications, bases jetables
    python3 outils/goship-ai/synchro.py detecter --avant origin/main                # le rapport d'une branche
    python3 outils/essais-services/essai-goship-ai-synchro.py --catalogue REF F.json  # relevé du catalogue d'une référence
    python3 outils/essais-services/essai-goship-ai-synchro.py --recherche REF F.json  # questions de référence sur les fiches d'une référence

Le banc éprouve le moteur `outils/goship-ai/synchro.py` : A garde-fous (aucun module réseau, seul programme
lancé : git, seules écritures : son rapport, jamais `VERIFIED`, jamais `config.js` ; le workflow
`connaissances.yml` en lecture seule, sans secret ni adresse de projet) ; B le dépôt réel (aucun changement de HEAD
à HEAD, la carte couvre toutes les fiches et tous les modules) ; C un changement simulé de chaque catégorie, en
mémoire (onglet ajouté ou retiré, fonction renommée, tarif changé dans la base et dans la copie démo, permission
ajoutée à un rôle, colonne retirée, texte, procédure, page légale, fonction Edge, fiche, commentaire seul) : fiches
touchées, classe, décision requise, rien de publiable ; D le catalogue PostgreSQL avant / après sur une base
jetable (toute la chaîne et GoShip AI, jamais les brouillons 40–43) : fonction renommée, colonne supprimée, droit
ouvert, compteur ouvert, règle d'accès changée, et le moteur n'a écrit aucune ligne. Aucune requête ne sort.
Détail : `docs/goship-ai/GOSHIP-AI-CHANGE-DETECTION.md`.

E (incrément 2, `goship-ai-synchro.sql`, sur une base jetable neuve) : contrôle et rejouabilité du fichier ; rôle
`goship_connaissances_synchro` sans connexion, une seule fonction, aucune table ; fiches et modules du dépôt importés ;
le lot du moteur noté (une proposition par fiche ou module de la base, rien d'autre écrit, aucune version publiée,
journal sans contenu, même lot noté deux fois = même changement) ; décision requise jamais baissée ; lots refusés
(statut, clé inconnue, caractère de contrôle, origine) ; règle sans fiche ; cible hors de la base ; immuabilité ;
lecture et traitement par l'équipe (motif, décision, version d'avant le constat, version sans « décision requise »,
employé refusé) ; relance des autres fichiers de GoShip AI ; `synchro.py detecter --lot`.

Incrément 3 : en E, une version qui échoue aux contrôles automatiques (adresse e-mail) ne ferme pas la proposition
(`VALIDATION_FAILED`, contrôle nommé, aucun verdict partiel gardé), la version corrigée la ferme et reste un
brouillon, la lecture dit le statut de la version qui répond et si la fiche est servie ici ; `noter_changement.py`
contre la base jetable : adresse `postgres` refusée sans être affichée, environnements hors de la liste refusés,
rôle né sans connexion (rien n'est noté), connexion ouverte le temps de l'essai (noté une fois, « déjà noté » la
seconde), fichier qui n'est pas un lot refusé ; en A, le workflow `connaissances-envoi.yml` éteint par défaut
(`SYNCHRO_CONNAISSANCES`), jamais sur une pull request, environnement `goship-ai-essai`, un seul secret. F : la
comparaison de deux relevés de recherche (perdues, gagnées, fuites, relevé en erreur), les avis et le résumé, puis
le vrai relevé de l'arbre de travail et de HEAD sur des bases jetables (aucune fuite, ≥ 80 % en français, aucune
question perdue, `config.js` jamais extrait, référence déguisée en option refusée).

G (incrément 4, base jetable neuve) : `connaissances_surveillance` — base saine (rien à regarder), droits (employé,
client, visiteurs, assistant, rôles techniques refusés ; seuils hors bornes refusés), fiche suspendue par une fonction
renommée puis servie de nouveau quand elle revient (sans être dépréciée), aucune écriture, fiche « en conflit » quand
une proposition la concerne, proposition ancienne et fiche non revue (lignes datées par le banc, déclencheurs levés le
temps d'un update), seuils plus larges ; retour arrière d'une fiche (v2 répond et est approuvée, retour à v1 = v3
soumise, auteur refusé, approuvée par une autre personne, texte de v1, rien d'effacé, journal).

## GoShip AI, Phase 7 (file de l'équipe pour les demandes d'aide, incrément 1 ; base jetable)

    python3 outils/essais-services/essai-goship-ai-support.py                       # 35 vérifications, base jetable

Toute la chaîne de `migrations.txt`, puis noyau, connaissances, données, formation, client et
`outils/goship-ai/sql/goship-ai-support.sql`. A installation (hors de la chaîne, refus sans la Phase 5, contrôle
`1|1|0|0|3|0|0`, rejouable) ; B les portes (client, assistant, visiteurs, `service_role` refusés ; un employé voit,
prend, note, ne ferme ni n'affecte ; filtres refusés) ; C le parcours (le client ne lit « pris en charge » qu'après
la prise par une personne, reprise idempotente, collègue refusé, note jamais montrée au client, résolution,
fermeture, réouverture, affectation sans prise, réaffectation, priorité en tête de file, filtre « à moi », demande à
son propre nom refusée) ; D les traces (historique du client, interventions immuables, journal sans texte, aucune
table opérationnelle touchée, effacement en cascade, `goship-ai-client.sql` relancé). Détail :
`docs/goship-ai/GOSHIP-AI-SUPPORT-WORKFLOW.md`.

## GoShip AI, adaptateur Ollama local (23/12/2026 ; aucun modèle, aucun réseau)

    node --test outils/essais-services/essai-goship-ai-ollama.mjs                    # 8 essais, faux serveur Ollama sur 127.0.0.1
    node --test outils/essais-services/essai-goship-ai-repondeur.mjs                 # 18 essais, répondeur sans IA (module, copie démo, noyau)

1 l'adresse (machine locale seulement, refusée à la création : domaines, réseau local, identifiants, chemin) ;
2 la traduction vers `/api/chat` et retour (outils, historique, résultats, raisonnement `<think>` retiré) ; 3 un tour
complet par la fonction Edge (outil permis servi, outil inconnu refusé par le noyau, ni jeton ni clé vers Ollama) ;
4 les pannes (`MODEL_UNAVAILABLE`, réponse d'Ollama jamais recopiée, tour clos) ; 5 le branchement (Ollama seulement
avec `GOSHIP_AI_FOURNISSEUR=ollama` et une pile Supabase locale ; avec un projet hébergé, aucun appel) ; 6 le code
(aucune adresse extérieure, aucune clé, fonctions Deno inchangées) ; 7 la pile Docker (`http://kong:8000` accepté avec
Ollama local seulement) ; 8 le délai réglable (`GOSHIP_AI_OLLAMA_DELAI`, 10 à 600 s, 120 par défaut ; illisible :
`OLLAMA_TIMEOUT_INVALID`, aucun modèle ; coupure au délai choisi). Détail : `docs/goship-ai/GOSHIP-AI-OLLAMA-LOCAL.md`.
