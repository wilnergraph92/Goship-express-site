# Base de données

PostgreSQL de Supabase, projet `gpfdyslysqjmojgzggib`. **Toutes les règles
métier sont dans la base** (CLAUDE.md, « Les règles métier vivent dans la base ») :
prix, statuts, transitions, paiements, permissions, notifications. Une page, le
bureau ou le mobile ne peuvent que demander ; la base décide.

## Migrations

La chaîne officielle : `outils/migrations.txt` (dix-sept fichiers). Règles :

- **dans l'ordre** ; relancer un fichier impose de relancer ceux qui le suivent ;
- **rejouables sans risque** : `if not exists`, `create or replace`, valeurs par
  défaut neutres, aucune suppression de donnée. `essai-production.py` le vérifie :
  la chaîne rejouée sur une base peuplée ne change pas une ligne (empreintes md5) ;
- **droits explicites** : chaque fonction retire `execute` à `public` et `anon`,
  puis ne le rend qu'à qui en a besoin (Supabase donne par défaut `execute` à
  `anon` et `authenticated` sur toute nouvelle fonction — les bancs d'essai
  simulent ce comportement) ;
- les six anciens fichiers isolés (`supabase-application`, `-bienvenue`,
  `-code-client`, `-factures`, `-numero-facture`, `-securite`) sont inclus dans la
  chaîne et **refusent de s'exécuter** sur une base à jour ;
- chaque fichier finit par une requête de contrôle ; `controle-securite.sql`
  (section « Migrations ») dit lesquels sont passés.

Procédure de production : deployment.md § 1. Une migration n'a pas de « down » :
on revient en arrière par une nouvelle migration ou une restauration
(rollback.md § Base).

### État de la production (28/09/2026, `audit-production.yml`)

| Migration | Production |
|---|---|
| `supabase.sql` à `supabase-rapports.sql` (1 à 12) | présentes (fonction témoin de chacune) ; chaîne entière relancée par le propriétaire le 28/09/2026, contrôle de `supabase-rapports.sql` : `5 \| 0 \| true \| true` |
| `supabase-compte.sql` (13, « Supprimer mon compte » de l'application) | exécuté par le propriétaire le 28/09/2026 ; contrôle : `1 \| false \| 1`. relancé le 29/09/2026 avec 14 à 16 (réparation : blocage lisible par Supabase) ; contrôle : `1 \| false \| 1 \| 0` |
| `supabase-regroupement.sql` (14, sortir des colis d'une facture regroupée) | exécuté par le propriétaire le 28/09/2026 ; contrôle : `1 \| false` |
| `supabase-connexion.sql` (15, profil d'un compte ouvert avec Google) | exécuté par le propriétaire le 29/09/2026 ; contrôle : `2 \| false \| true` |
| `supabase-profil-complet.sql` (16, pas de pré-alerte sans profil complet) | exécuté par le propriétaire le 29/09/2026 ; contrôle : `2 \| false \| 1` |
| `supabase-frais-service.sql` (17, frais de service au regroupement et à l'encaissement) | **à exécuter** par le propriétaire ; contrôle attendu : `4 \| false \| 0` |
| `supabase-corrections.sql` (18, prix fixé sans poids, ville obligatoire, adresse de livraison, journal des modifications) | **à exécuter** par le propriétaire, après le 17 et **avant** de publier le site qui l'utilise ; contrôle attendu : `3 \| 2 \| false \| 2` |
| `supabase-naissance.sql` (19, date de naissance obligatoire à l'inscription par e-mail, table fermée `profils_naissance`) | **à exécuter** par le propriétaire, après le 18 ; **avant** de publier le site qui l'utilise. Elle redéfinit `creer_profil_client` : tester une inscription par e-mail et une par Google ensuite ; contrôle attendu : `2 \| false \| true \| 2` |
| `supabase-fidelite.sql` (20, GOPOINTS : registre immuable, règles, offres ; programme éteint) | **à exécuter**, après le 19 ; contrôle attendu : `7 \| 6 \| false \| true \| true` |
| `supabase-anniversaires.sql` (21, anniversaires : modèles en quatre langues, planification toutes les 15 minutes, programme éteint) | **à exécuter**, après le 20 ; l'extension pg_cron est nécessaire pour l'envoi ; contrôle attendu : `16 \| false \| true \| true` |
| `supabase-campagnes.sql` (22, GOship APP Welcome, GOship Refer, avantages ; campagnes en brouillon) | **à exécuter**, après le 21 ; contrôle attendu : `9 \| 12 \| 3 \| false \| true \| true` |
| `supabase-courriel-colis.sql` (23, l'e-mail « Colis reçu » et « Colis disponible » donne les détails du colis) | **à exécuter**, après le 22 ; il remplace `expedier_envoi` : ne **pas** relancer `supabase-notifications.sql` après lui ; contrôle attendu : `3 \| false \| true` |
| `supabase-courriel-pied.sql` (24, pied des e-mails : boutons Google Play et App Store à la place de l'adresse ; plus d'e-mail de facturation) | **à exécuter**, après le 23 ; remplace `courriel_gabarit` : ne **pas** relancer `supabase.sql` après lui ; contrôle attendu : `2 \| false \| true \| true` |
| `supabase-lieu-reception.sql` (25, lieu de réception obligatoire à l'enregistrement d'un colis ; « Colis reçu à Miami » dans l'e-mail) | **à exécuter**, après le 24 ; remplace `creer_colis`, `courriel_colis` et `expedier_envoi` : ne **pas** relancer `supabase-corrections.sql`, `supabase-courriel-colis.sql` ni `supabase-notifications.sql` après lui ; contrôle attendu : `3 \| true \| true \| false` |
| `supabase-courriel-reseaux.sql` (26, icônes Facebook, Instagram, TikTok, WhatsApp dans le pied des e-mails) | **à exécuter**, après le 25 ; remplace `courriel_gabarit` : ne **pas** relancer `supabase.sql`, `supabase-bienvenue.sql` ni `supabase-courriel-pied.sql` après lui ; les quatre images du site (`assets/img/email/`) doivent être en ligne (adresse : réglage `courriel_icones_url`, posé par la migration) ; contrôle attendu : `2 \| false \| true` |
| `supabase-accuses.sql` (28, accusés de réception des push : un push remis passe à « livré », un téléphone désinstallé est oublié ; colonnes `notification_envois.accuse_requete` et `accuse_le`, `notification_moteur.accuses_depuis`, tâche `goship-accuses-push`) | **à exécuter**, après le 27 ; n'en remplace aucune ; contrôle attendu : `3 \| 1 \| false \| 1` |
| `supabase-suivi-courriels.sql` (29, suivi des e-mails chez Brevo : un e-mail remis passe à « livré », un e-mail refusé en différé passe en « échec » avec son code ; colonnes `notification_envois.suivi_requete` et `notification_moteur.suivi_courriels_depuis`, tâche `goship-suivi-courriels`) | **à exécuter**, après le 28 ; n'en remplace aucune ; contrôle attendu : `2 \| 1 \| false \| 1` |
| `supabase-suivi-externe.sql` (30, suivi universel, Phase 1 : fondation de données du suivi externe — tables fermées `fournisseurs_suivi`, `suivis_externes`, `suivis_externes_evenements`, `suivis_externes_journal`, colonne vide `prealertes.suivi_externe_id`, permissions `tracking.view` et `tracking.manage`, lectures `suivi_externe` et `etat_fournisseurs_suivi`) | **exécuté en production le 12/11/2026** (décision écrite du CEO) ; redéfinit `permissions_du_role` (copie identique de `supabase.sql`) ; n'appelle aucun service, aucune tâche planifiée ; contrôle attendu : `4 \| 1 \| 0 \| false \| true` |
| `supabase-moteur-suivi.sql` (31, suivi universel, Phase 2 : le moteur — colonnes d'essai et de quota de `fournisseurs_suivi`, colonnes du moteur de `suivis_externes`, `detecter_transporteur`, `demander_suivi_externe`, `regler_fournisseur_suivi`, adaptateur 17TRACK `suivi17_*`, travailleur `traiter_suivis_externes`, tâche `goship-suivi-externe`) | **exécuté en production le 12/11/2026** (décision écrite du CEO ; 17TRACK mis en essai le même jour, étape B) ; redéfinit `etat_fournisseurs_suivi` (mêmes clés, quelques-unes de plus) ; n'appelle personne tant qu'aucun fournisseur n'est en essai ou actif ; contrôle attendu : `21 \| 0 \| false \| false \| 1` |
| `supabase-synchro-suivi.sql` (32, suivi universel, Phase 3 : la synchronisation — relecture gratuite des suivis en cours et leurs fins (`planifier_suivis_externes`), `suivi_externe_ouvrir`, pré-alertes suivies automatiquement (déclencheur `suivre_prealerte`, interrupteur `suivre_prealertes` éteint, plafond mensuel), `sante_suivi_externe` ; colonnes `fournisseurs_suivi.suivre_prealertes`, `suivis_externes.origine`, `fin_motif`, `livre_vu_le`) | **exécuté en production le 12/11/2026** (décision écrite du CEO) ; remplace `traiter_suivis_externes`, `demander_suivi_externe`, `regler_fournisseur_suivi`, `etat_fournisseurs_suivi`, `transporteurs_connus` ; contrôle attendu : `4 \| 0 \| 1 \| false \| 18` |
| `supabase-mes-suivis.sql` (33, suivi universel, Phase 4 : « Mes colis en route » — une seule lecture, `mes_suivis_externes()`, les achats annoncés du client connecté et le suivi de leur transporteur, seulement d'un fournisseur VERIFIED et actif) | **exécuté en production le 13/11/2026** (décision écrite du CEO, après la réponse écrite de 17TRACK du 13/11/2026 : affichage autorisé, aucune mention obligatoire) ; n'en remplace aucune, n'écrit rien ; contrôle attendu : `1 \| false \| true` |
| `supabase-alertes-suivi.sql` (34, suivi universel, Phase 5 : les notifications des transporteurs — règles `carrier_delivered`, `carrier_issue`, `carrier_invalid` **éteintes**, leurs textes en quatre langues, déclencheur `notifier_suivi_externe`, lecture `etat_alertes_suivi`) | **exécuté en production le 13/11/2026** (décision écrite du CEO), règles éteintes ; n'en remplace aucune ; repose la contrainte `notification_regles_source_check` avec la source `suivi_externe` ; contrôle obtenu : `3 \| 0 \| 12 \| 1 \| false` |
| `supabase-supervision-suivi.sql` (35, suivi universel, Phase 6 : le suivi des transporteurs vu par l'équipe — lectures `supervision_suivi`, `fiche_suivi_externe` sous `tracking.view`, commande `piloter_suivi_externe` sous `tracking.manage`, index `prealertes_suivi_externe_idx`) | **à exécuter** après le 34, **sur décision écrite du CEO** ; n'en remplace aucune, ne change aucune table ni donnée ; contrôle attendu : `3 \| 1 \| false` |
| `supabase-double-auth.sql` (36, lot 1 du contrôle qualité : la double authentification de l'équipe — `peut()` et `est_admin()` exigent le code (`aal2`) d'un compte de l'équipe qui a un appareil vérifié, ou de toute l'équipe si `regler_double_auth` l'a rendue obligatoire ; lectures `ma_double_auth`, `double_auth_equipe` ; table fermée `double_auth_reglage`) | **exécutée en production le 16/11/2026** (accord écrit du CEO), contrôle `4 \| f \| f \| t`, les 3 administrateurs gardent 33/33 permissions ; redéfinit `peut` et `est_admin` (même réponse tant que personne n'a d'appareil), ne touche aucune donnée ; contrôle attendu : `4 \| f \| f \| t` |
| `supabase-battement.sql` (37, lot 1 du contrôle qualité : `battement()`, tâche `goship-battement` à 4 et 34 de chaque heure, prévient Healthchecks.io — adresse dans le coffre, réglage `battement_url`) | **exécutée en production le 16/11/2026** (accord écrit du CEO), contrôle `1 \| f \| 1 \| f` (adresse Healthchecks pas encore posée) ; n'ajoute qu'une fonction et une tâche ; contrôle attendu : `1 \| f \| 1 \| f` (puis `t` une fois l'adresse posée) |
| `supabase-prealertes-equipe.sql` (38, demande du CEO du 16/11/2026 : l'équipe modifie ou supprime une pré-alerte — `modifier_prealerte` sous `shipments.edit`, `supprimer_prealerte` sous `shipments.delete`, journalisées ; les règles de modification et de suppression directes ne laissent plus que le client) | **exécutée en production le 16/11/2026** (accord écrit du CEO), contrôle `2 \| f \| 0` ; ajoute deux fonctions, resserre deux règles d'accès, ne touche aucune donnée ; contrôle attendu : `2 \| f \| 0` |
| `supabase-index-cles.sql` (39, lot confort du contrôle qualité : six index sur les clés étrangères signalées par Supabase — factures, pré-alertes, suivi externe ; aucun retrait d'index, `pg_net` laissé en place) | **exécutée en production le 16/11/2026** (accord écrit du CEO), contrôle `6 \| 0` ; n'ajoute que des index ; contrôle attendu : `6 \| 0` ; `sonder.sh` le dit « sans témoin » (rien de visible avec la clé publique) |
| `supabase-compta.sql` (40, centre comptable, Phase 1 : devises, taux de change, plan comptable de départ, périodes, écritures en partie double, publication, extourne, lectures ; permissions `accounting.*`, `expenses.*`, `bank.reconcile`, `tax.*`) | **exécutée en production le 01/12/2026** (accord écrit du propriétaire, sauvegarde à la demande réussie juste avant, fichier lu au commit `34af542` et vérifié par son empreinte md5, contrôle de fin de fichier conforme) ; ajoute des tables fermées et des fonctions, redéfinit `permissions_du_role` (permissions ajoutées, aucune retirée), ne touche aucune donnée existante ; contrôle attendu : `6 \| 18 \| DOP \| f \| t \| f` |
| `supabase-compta-tarifs.sql` (41, centre comptable, Phase 2 : promotion globale allumée ou éteinte par l'administrateur (`regler_promotion`, `arreter_promotion`, `settings.manage`), tarif du transporteur 169 DOP/lb HT et DO en aérien (`regler_tarif_transporteur`), `tarifs()` redéfinie (tarif en vigueur, 5 $ sans promotion), instantané comptable de chaque colis à sa facture (`compta_envois`, déclencheur sur `facture_lignes`, ne fait jamais échouer une facture)) | **exécutée en production le 01/12/2026** (accord écrit du propriétaire, sauvegarde à la demande réussie juste avant, fichier lu au commit `34af542` et vérifié par son empreinte md5, contrôle de fin de fichier conforme) ; à relancer après toute relance de `supabase-services.sql` ; contrôle attendu : `2 \| 2 \| 5 \| 1 \| f` |
| `supabase-compta-clients.sql` (42, centre comptable, Phase 3a : créances dès la facture, revenu à l'encaissement (décision du propriétaire du 01/12/2026) — déclencheurs différés sur `factures` et `paiements`, inactifs tant que `compta_demarrer` n'a pas fixé la date de démarrage ; moyens de paiement → comptes de trésorerie ; compte client, créances par ancienneté) | **exécutée en production le 01/12/2026** (accord écrit du propriétaire, sauvegarde à la demande réussie juste avant, fichier lu au commit `34af542` et vérifié par son empreinte md5, contrôle de fin de fichier conforme) ; ne change aucune facture ni aucun paiement ; contrôle attendu : `2 \| 8 \| f \| 3 \| f` |
| `supabase-compta-fournisseurs.sql` (43, centre comptable, Phase 3b : fournisseurs dont le transporteur, factures et paiements fournisseurs (doublons refusés, colis du transporteur, pas de trop-payé), dépenses soumises puis approuvées, trésorerie (comptes 11xx) ; dette à la facture, charge au paiement ; redéfinit `compta_rattraper_interne`) | **exécutée en production le 01/12/2026** (accord écrit du propriétaire, sauvegarde à la demande réussie juste avant, fichier lu au commit `34af542` et vérifié par son empreinte md5, contrôle de fin de fichier conforme) ; ne touche aucune donnée existante ; ne pas relancer `supabase-compta-clients.sql` après lui sans le relancer ; contrôle attendu : `5 \| 1 \| f \| t` |
| `supabase-compta-devises.sql` (44, centre comptable, Phase 4 : multi-devise — valeur historique des créances et dettes en devise, devise réellement reçue sur un paiement (`noter_devise_recue`), change réalisé au compte 6900, conversion, marge brute en DOP ; redéfinit sept fonctions comptables) | **exécutée en production le 01/12/2026** (accord écrit du propriétaire, sauvegarde à la demande réussie juste avant, fichier lu au commit `34af542` et vérifié par son empreinte md5, contrôle de fin de fichier conforme) ; ajoute deux colonnes neutres et une table, ne touche aucune donnée existante ; à relancer après toute relance des fichiers 40, 42 ou 43 ; contrôle attendu : `2 \| 1 \| f \| 0` |
| `supabase-compta-fiscal.sql` (45, centre comptable, Phase 6 : centre fiscal, **préparation pour le comptable** — règles fiscales datées saisies et vérifiées (aucun taux posé), séquences NCF autorisées saisies (aucun NCF tiré ni inventé), données fiscales des achats et des ventes, NCF annulés, rapports 606 / 607 / 608 / 609 avec avertissements, revue du comptable par mois, export journalisé ; rien n'est transmis à la DGII, aucune écriture comptable) | **exécutée en production le 01/12/2026** (accord écrit du propriétaire, sauvegarde à la demande réussie juste avant, fichier lu au commit `34af542` et vérifié par son empreinte md5, contrôle de fin de fichier conforme) ; ajoute six tables fermées, ne touche aucune donnée existante ; contrôle attendu : `6 \| 0 \| f \| t` |
| `supabase-compta-rapprochement.sql` (46, centre comptable, Phase 7 : rapprochement bancaire — relevés importés immuables, doublons écartés, liens exacts aux lignes comptables publiées, écarts visibles, défaire motivé ; états financiers — résultat, bilan, flux de trésorerie, grand livre ; contrôles et liste avant clôture ; aucune écriture comptable) | **exécutée en production le 01/12/2026** (accord écrit du propriétaire, sauvegarde à la demande réussie juste avant, fichier lu au commit `34af542` et vérifié par son empreinte md5, contrôle de fin de fichier conforme) ; ajoute quatre tables fermées, ne touche aucune donnée existante ; contrôle attendu : `4 \| f \| t \| 8` |
| `supabase-suivis-associes.sql` (47, plusieurs numéros de suivi pour un même colis — table fermée `colis_suivis` (numéros associés : transporteur, type initial / intermédiaire / dernier kilomètre, auteur et date ; jamais effacés, retirés avec motif), colonnes facultatives `colis.numero_commande`, `prealertes.numero_commande`, `prealertes.suivis_associes` ; un numéro n'appartient qu'à un colis ; recherche, scanner et suivi public par n'importe quel numéro ; rapprochement des pré-alertes élargi ; redéfinit `trouver_colis`, `scanner_colis`, `scanner_operation`, `recherche_rapide`, `suivre_colis`, `rapprocher_prealerte`) | **exécutée en production le 01/12/2026** sur l'accord écrit du propriétaire, après une sauvegarde à la demande (site publié juste avant : sans la table, la page n'affiche rien de neuf) ; contrôle obtenu `1 | 3 | 8 | 5 | f | t`, aucune donnée changée (49 colis, aucun numéro associé) |
| `supabase-balance-devise.sql` (48, la Balance d'une facture et la devise de paiement du client — six colonnes de `factures` (`balance_usd`, `devise_paiement`, `taux_paiement`, `taux_source`, `taux_le`, `taux_par`) écrites seulement par `changer_balance_facture` (`invoices.edit`, motif) et `regler_devise_facture` (`invoices.edit`, ou `shipments.create` une fois à l'enregistrement) ; `taux_du_jour` (taux vérifiés de la comptabilité, HTG croisé) ; la balance passe à la facture qui en remplace une autre ; redéfinit `rapport_anomalies_facturation` et `mes_factures` (cinq clés de plus)) | **exécutée en production le 02/12/2026** sur l'accord écrit du propriétaire, après une sauvegarde à la demande (restauration éprouvée), avant la publication du site ; fichier appliqué identique au dépôt (empreinte md5 `46f2b6bc…`) ; contrôle obtenu `6 \| 3 \| 2 \| f \| 0 \| 0`, aucune donnée changée (84 factures, 4 350,30 $, 17 paiements) ; taux du jour lus : 1 USD = 132,8261 HTG, 61,10 DOP |
| `supabase-courriels-bloques.sql` (49, pourquoi Brevo bloque l'adresse d'un client — trois colonnes de `notification_envois` (`blocage_requete`, `blocage_cause`, `blocage_le`), `lire_causes_blocages` (fermée à tous, tâche `goship-causes-blocages` toutes les 5 minutes : événements de l'adresse chez Brevo sur 90 jours, pour les e-mails « ADRESSE_BLOQUEE » des 30 derniers jours) ; redéfinit `envois_colis` (deux clés de plus) ; aucun statut ni code changé, rien débloqué chez Brevo) | **exécutée en production le 07/12/2026** à la demande du propriétaire, après une sauvegarde à la demande (copie déposée sur le stockage A, relue, restauration éprouvée ; le stockage B, Google Drive, a refusé l'envoi : quota de requêtes par minute de l'API), avant la publication du site ; code identique au dépôt (empreinte md5 du fichier `6494ae68…`, en-tête de commentaires omis) ; contrôle obtenu `3 \| 1 \| false \| true \| 1` ; relancer `supabase-notifications.sql` impose de le relancer |
| `supabase-app-intelligence.sql` (50, GoShip App Intelligence, Phase E — vue réservée au propriétaire (table fermée `app_proprietaires`, même session que le tableau de bord : `session_double_auth_ok`), événements d'usage de l'application (`enregistrer_evenements_app`, seule porte ouverte aux visiteurs : trois noms, lots bornés, propriétés filtrées, plafonds par installation), agrégats par jour, lectures `ai_*`, import des stores fermé à tous les rôles d'API (D6), alertes nées éteintes, purge 90 jours / 25 mois ; tâche `goship-app-intelligence` toutes les 15 minutes si pg_cron est là ; aucune requête sortante ; conception : `docs/app-intelligence/CONCEPTION.md`) | **non exécutée** : éprouvée sur base jetable seulement (10/12/2026, `essai-app-intelligence.py`). Préproduction et production demandent D12 et une autorisation écrite nommée |
| `supabase-compta-tableau.sql` (51, la vue d'ensemble de la Comptabilité en cartes — une seule fonction de lecture, `compta_tableau(du, au)`, sous `accounting.view` : chiffres de tête et période précédente, séries jour par jour, produits et trésorerie par compte, marge brute, échéances des fournisseurs, dernières écritures ; aucune table, aucune écriture, aucune requête sortante ; sans elle, l'onglet garde l'ancienne vue) | **exécutée en production le 10/12/2026** sur autorisation écrite du propriétaire (contrôle `t`, `f`, `t` ; lecture vérifiée sur les vraies écritures, en lecture seule). Éprouvée avant sur base jetable (`essai-compta-tableau.py`, `essai-compta-navigateur.mjs`) |
| `supabase-import-stores.sql` (52, App Intelligence, Phase D, D6 = GitHub Actions — le rôle de base de données `goship_import_stores`, né **sans connexion** et sans mot de passe, qui n'a que le droit d'exécuter `importer_metriques_store` : ni table, ni autre fonction, ni pouvoir ; aucune table ni donnée créée ; relancer le fichier réaffirme les interdictions sans refermer la connexion ; `controle-securite.sql` section 14 ; `restaurer.sh` le recrée sans connexion avant le schéma public ; utilisé par `.github/workflows/stores.yml` et `outils/stores/google_play.py`) | **non exécutée** : éprouvée sur base jetable seulement (14/12/2026, `essai-import-stores.py`). Exécution par le propriétaire : `docs/app-intelligence/PRODUCTION.md`, Phase D ; contrôle attendu `goship_import_stores \| f \| t \| 0 \| 0 \| 0` |
| `supabase-permissions-support.sql` (dernier de la chaîne, après les candidates du Centre de communication ; décision P7-D1 du 24/12/2026 — recopie mot pour mot de `permissions_du_role` de `supabase.sql`, qui porte désormais `support.view` (employé, gérant, admin) et `support.manage` (gérant, admin) pour la file des demandes d'aide de GoShip AI ; aucune table, aucune donnée, aucun droit d'API changé) | **non exécutée** en préproduction ni en production : éprouvée sur base jetable (24/12/2026, `essai-goship-ai-support.py`) et appliquée sur le projet d'essai E le 24/12/2026 (contrôle `t \| t \| t \| f \| f`, `docs/goship-ai/GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` section 43). Sur une base sans les candidates, `supabase-compta.sql` (relancé) porte déjà la même liste ; sur une base existante, ce fichier seul suffit, et il ajoute aussi les permissions `communications.*` si elles manquent (elles n'ouvrent rien sans les fonctions du Centre). Les permissions n'ouvrent rien tant que `goship-ai-support.sql` n'est pas installé. Contrôle attendu `t \| t \| t \| f \| f` |
| `supabase-identite.sql` (27, sexe, document et numéro du document à l'inscription : colonnes `clients.sexe` et `clients.type_document`, table fermée `profils_document`) | **à exécuter**, après le 26 ; remplace `creer_profil_client` : ne **pas** relancer `supabase-naissance.sql` après lui ; contrôle attendu : `2 \| 4 \| false \| true \| true` |

Une fonction témoin présente ne dit pas que son fichier est à sa **dernière**
version : `controles-production.yml` (section « Migrations » de
`controle-securite.sql`) le dit. Passer la chaîne : deployment.md § 1
(`appliquer-chaine.sh`, préproduction d'abord).

## Tables (16)

| Domaine | Tables |
|---|---|
| Comptes | `clients` (rôle, code client), `appareils` (jetons push) |
| Colis | `colis`, `colis_historique` (événements, immuables), `prealertes` |
| Facturation | `factures`, `facture_lignes`, `factures_numeros`, `paiements`, `evenements_facturation` |
| Notifications | `notifications`, `notification_envois`, `notification_regles`, `notification_preferences`, `notification_moteur` |
| Audit | `journal_audit` |

Vue : `colis_details` (`security_invoker`). Comptes Supabase : `auth.users`,
`auth.identities` (sauvegardés avec le reste, backup.md).

## Sécurité dans la base

- **RLS activée sur toutes les tables**, plus de trente règles. Aucune règle ne teste un nom
  de rôle : elles demandent une permission (`peut('shipments.update')`…).
- **Verrous** (déclencheurs) : `verrou_statut` (le statut d'un colis ne change que
  par un événement), `evenement_immuable` (un événement ne se modifie pas),
  `verrou_role` (le rôle ne change que par `changer_role`), `garde_facture`
  (payé, statut et solde ne s'écrivent que par les paiements).
- **Visiteurs (`anon`)** : deux fonctions seulement, `suivre_colis` (suivi public,
  sans nom ni adresse) et `sante()` (aucune donnée métier).
- **Fonctions `security definer`** : toutes avec `set search_path = ''`.

`outils/production/controle-securite.sql` vérifie tout cela en lecture seule ;
chaque ligne a un verdict `OK`, `INFO` ou `ALERTE`.

## Intégrité

`outils/production/controle-integrite.sql` (lecture seule) cherche : lignes
orphelines, doublons (codes clients, numéros de colis et de factures, clés de
paiement et de notification), argent (payé = somme des paiements non annulés,
trop-payé, montants négatifs, facture « payée » avec un solde, colis sur deux
factures actives), statuts, files bloquées. Les exemples ne montrent que des
numéros, jamais un nom ou une adresse. À lancer avant et après chaque migration,
et une fois par semaine (runbook.md).

Une base avec des lignes orphelines **ne se restaure pas** : les clés
étrangères sont recréées après les données et les refusent. Un contrôle
d'intégrité vert est donc une condition des sauvegardes utilisables (backup.md).
Toute correction de données se fait par les fonctions de service ou un
événement `CORRECTION`, dans une migration relue, idempotente, passée en
préproduction ; jamais par un `DELETE`.

## Suivi public : limite de débit

`suivre_colis` est ouverte aux visiteurs (c'est le suivi public) et ne rend ni nom
ni adresse. Supabase ne limite pas le débit **par fonction** : ses limites
portent sur l'Auth (connexions, e-mails) et le projet entier. Ce qu'on peut faire,
par ordre de coût :

1. **Numéros de colis tirés au hasard** (partie « Facultatif » de `supabase.sql`,
   prête, désactivée) : essayer les numéros voisins ne donne plus rien. Les colis
   déjà enregistrés gardent leur numéro. Décision du propriétaire (étiquettes,
   habitudes de l'équipe) — non activée.
2. Une limite dans la fonction elle-même (compteur par adresse IP, lue dans
   `request.headers`) : possible, mais c'est une règle nouvelle sur une fonction
   dont dépendent les applications installées — à ne faire qu'avec un essai
   dédié et une période d'observation.
3. Un pare-feu devant l'API (proxy) : hors de la pile actuelle.

Aucune de ces mesures n'est appliquée au 26/09/2026 (go-no-go.md, M6).

## Index

Les index vivent avec les fonctions qui s'en servent (`supabase-tableau-de-bord.sql`,
`supabase-analytics.sql`, `supabase-mobile.sql`, `supabase-notifications.sql`…).
`essai-production.py` (section E) vérifie que les index attendus existent après
la chaîne. Supabase > *Advisors > Performance* signale les requêtes lentes et les
index manquants sur les vraies données.

## Tâches planifiées (pg_cron)

| Tâche | Quand | Ce qu'elle fait |
|---|---|---|
| `goship-notifications` | chaque minute | `traiter_notifications()` : envoie la file, lit les réponses, réessaie |
| `goship-notifications-jour` | 11 h 15 UTC | rappels de factures en retard, purge des envois terminés de plus de 180 jours |

Sans pg_cron, rien ne part mais rien ne se perd ; `sante()` répond
`notifications: en_retard` dès qu'un envoi attend depuis plus de 15 minutes.

## Capacité (limites connues)

| Quoi | Limite | Quand agir |
|---|---|---|
| Codes clients `GSE-` + 4 chiffres | 9 000 comptes | vers 8 000 : passer à 5 chiffres (README, « Le format des codes clients ») |
| Numéros de facture `AAAA-MM-NNNN` | 10 000 factures par mois | — |
| Numéros de colis | séquence, sans limite pratique | — |
| Envois de notifications | purgés après 180 jours | — |
| Journal d'audit, événements | jamais purgés (voulu) | surveiller la taille (Supabase > Database > Usage) |
| Base Supabase | selon l'offre (500 Mo en gratuit, 8 Go inclus en Pro) | alerte d'usage Supabase à 80 % |

Volume éprouvé par les bancs d'essai : 10 000 envois de notifications traités par
quatre travailleurs en parallèle (`essai-notifications.py`) ; analytics sur 10 000
colis, 100 000 événements et 5 000 factures (`essai-analytics.py`, section K).
Aucune mesure sur les vraies données n'a pu être faite depuis le dépôt.
