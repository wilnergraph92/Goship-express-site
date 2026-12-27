-- =============================================================================
-- Goship Express — contrôle de sécurité de la base (Phase 12)
--
-- LECTURE SEULE. Ne modifie rien, ne crée rien. À lancer dans Supabase >
-- SQL Editor (en production comme en préproduction), avant chaque mise en
-- production et après chaque migration. Une seule requête : le SQL Editor
-- n'affiche que le résultat de la dernière.
--
-- Chaque ligne : controle | verdict | objet | detail
--   ALERTE  à corriger avant de mettre en production (voir docs/production/secrets.md
--           et docs/production/database.md)
--   INFO    à relire : normal si c'est voulu
--   OK      rien à signaler pour ce contrôle
--
-- Les adresses e-mail des comptes de l'équipe s'affichent (section 8) : ce
-- résultat reste dans le SQL Editor, ne le copiez pas dans un ticket public.
--
-- Le même contrôle tourne sur la base d'essai (outils/essais-services/
-- essai-production.py) : les attentes y sont écrites noir sur blanc.
-- =============================================================================

with
tables as (
  select c.oid, c.relname, c.relrowsecurity,
         (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname) as politiques
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
),
fonctions as (
  select p.oid, p.proname, p.prosecdef, pg_get_function_identity_arguments(p.oid) as args,
         exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%') as search_path_fixe,
         has_function_privilege('anon', p.oid, 'execute') as anon,
         has_function_privilege('authenticated', p.oid, 'execute') as connecte,
         -- Le corps vérifie lui-même le droit ou l'identité de l'appelant
         -- exiger_proprietaire() : supabase-app-intelligence.sql, contrôle l'appelant (liste fermée, session_double_auth_ok).
         p.prosrc ~ 'exiger_permission|exiger_proprietaire\(|est_admin\(|peut\(|auth\.uid\(\)' as controle_appelant,
         -- Une fonction de déclencheur (trigger, event_trigger) ne s'appelle pas :
         -- PostgreSQL refuse (« trigger functions can only be called as triggers »),
         -- par l'API comme en SQL. Ex. rls_auto_enable(), posée par Supabase.
         p.prorettype in ('trigger'::regtype, 'event_trigger'::regtype) as declencheur
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.prokind = 'f'
),
-- Les seules fonctions privilégiées qu'un visiteur sans compte peut appeler :
-- le suivi public d'un colis et la santé du service. Toute autre est une fuite.
-- communication_desabonner_courriel (candidate 012) : le lien de désinscription de chaque
-- e-mail marketing doit marcher sans connexion ; il n'agit qu'avec un jeton HMAC valide.
-- enregistrer_evenements_app (supabase-app-intelligence.sql) : l'application envoie ses
-- événements d'usage avant la connexion (ouverture, inscription commencée) ; trois noms
-- seulement sans compte, lots bornés, propriétés filtrées, plafond par installation.
-- GoShip AI (24/12/2026, goship-ai-noyau.sql §6 bis, candidat) : assistant_canal_verifier, appelée par
-- la fonction avant requête sous anon ; elle ne rend qu'un booléen (la signature du canal des
-- visiteurs est-elle bonne ?) et ne lit que le secret du canal dans le coffre.
ouvertes_attendues(nom) as (values ('suivre_colis'), ('sante'), ('communication_desabonner_courriel'),
  ('enregistrer_evenements_app'), ('assistant_canal_verifier')),
-- Audit du 26/11/2026 (F-09) : les fonctions privilégiées qu'un compte connecté peut appeler
-- SANS que leur corps vérifie le droit ou l'identité de l'appelant. Le défaut N-9 (trois
-- fonctions internes de la 008 ouvertes à authenticated) venait de là. Toute autre est une fuite.
--   evenement_corrige : utilisée par la règle d'accès de l'historique des colis ; elle ne dit
--   que si un événement a été corrigé. communication_consentement_texte_actuel : le texte
--   d'accord validé, que le client lit avant d'accepter.
connectes_attendues(nom) as (values ('suivre_colis'), ('sante'), ('communication_desabonner_courriel'),
  ('communication_consentement_texte_actuel'), ('evenement_corrige'),
  -- Fusion de main (07/12/2026) : tarifs() rend le tarif public du transport ;
  -- annoncer_achat() délègue à creer_prealerte et regler_suivis_prealerte, qui
  -- contrôlent l'appelant (auth.uid(), exiger_permission).
  ('tarifs'), ('annoncer_achat'),
  -- ai_est_proprietaire() (supabase-app-intelligence.sql) : ne dit que si l'appelant
  -- lui-même est titulaire (est_proprietaire lit auth.uid() et session_double_auth_ok).
  ('ai_est_proprietaire')),
-- Les verrous des règles métier : sans eux, une page pourrait écrire ce que seule
-- la base doit décider (statut, rôle, montants payés, historique).
verrous_attendus(nom, role) as (values
  ('verrou_statut', 'le statut d''un colis ne change que par un événement'),
  ('evenement_immuable', 'l''historique d''un colis ne se réécrit pas'),
  ('verrou_role', 'le rôle ne change que par changer_role'),
  ('garde_facture', 'payé, statut et moyen d''une facture suivent les paiements')),
-- Les colonnes que la chaîne ajoute à des tables existantes (add column if not
-- exists). La fonction témoin d'une migration ne dit pas qu'un fichier est à sa
-- dernière version : le 12/10/2026, colis.prix_fixe_usd manquait en production alors
-- que supabase-services.sql y était « présent ». essai-production.py vérifie que
-- cette liste suit la chaîne.
colonnes_attendues(table_name, column_name, fichier) as (values
  ('colis', 'expediteur', 'supabase.sql'),
  ('colis', 'recu_le', 'supabase.sql'),
  ('colis_historique', 'type_evenement', 'supabase.sql'),
  ('colis_historique', 'statut_precedent', 'supabase.sql'),
  ('colis_historique', 'auteur_id', 'supabase.sql'),
  ('colis_historique', 'auteur_role', 'supabase.sql'),
  ('colis_historique', 'metadonnees', 'supabase.sql'),
  ('colis_historique', 'cle_idempotence', 'supabase.sql'),
  ('colis_historique', 'visibilite', 'supabase.sql'),
  ('colis_historique', 'corrige_id', 'supabase.sql'),
  ('factures', 'lien_paiement', 'supabase.sql'),
  ('factures', 'moyen', 'supabase.sql'),
  ('notifications', 'client_id', 'supabase.sql'),
  ('colis', 'prix_usd', 'supabase-facturation.sql'),
  ('colis', 'tarif_lb_usd', 'supabase-facturation.sql'),
  ('factures', 'frais_service_usd', 'supabase-facturation.sql'),
  ('factures', 'montant_paye_usd', 'supabase-facturation.sql'),
  ('facture_lignes', 'quantite', 'supabase-facturation.sql'),
  ('facture_lignes', 'poids_lb', 'supabase-facturation.sql'),
  ('colis', 'prix_fixe_usd', 'supabase-services.sql'),
  ('factures', 'cle_idempotence', 'supabase-services.sql'),
  ('factures', 'annulee_le', 'supabase-finances.sql'),
  ('factures', 'annulee_par', 'supabase-finances.sql'),
  ('factures', 'motif_annulation', 'supabase-finances.sql'),
  ('factures', 'remplacee_par', 'supabase-finances.sql'),
  ('facture_lignes', 'tarif_lb_usd', 'supabase-finances.sql'),
  ('prealertes', 'cle_envoi', 'supabase-mobile.sql'),
  ('notifications', 'type', 'supabase-notifications.sql'),
  ('notifications', 'categorie', 'supabase-notifications.sql'),
  ('notifications', 'priorite', 'supabase-notifications.sql'),
  ('notifications', 'cle', 'supabase-notifications.sql'),
  ('notifications', 'historique_id', 'supabase-notifications.sql'),
  ('notifications', 'facture_id', 'supabase-notifications.sql'),
  ('notifications', 'paiement_id', 'supabase-notifications.sql'),
  ('notifications', 'donnees', 'supabase-notifications.sql'),
  ('notifications', 'lu_le', 'supabase-notifications.sql'),
  ('clients', 'supprime_le', 'supabase-compte.sql'),
  ('colis', 'adresse_livraison', 'supabase-corrections.sql'),
  ('factures', 'rectifiee_le', 'supabase-corrections.sql'),
  ('journal_audit', 'motif', 'supabase-corrections.sql'),
  ('recompenses', 'valide_apres', 'supabase-campagnes.sql'),
  ('clients', 'sexe', 'supabase-identite.sql'),
  ('clients', 'type_document', 'supabase-identite.sql'),
  ('notification_envois', 'accuse_requete', 'supabase-accuses.sql'),
  ('notification_envois', 'accuse_le', 'supabase-accuses.sql'),
  ('notification_moteur', 'accuses_depuis', 'supabase-accuses.sql'),
  ('notification_envois', 'suivi_requete', 'supabase-suivi-courriels.sql'),
  ('notification_moteur', 'suivi_courriels_depuis', 'supabase-suivi-courriels.sql'),
  ('prealertes', 'suivi_externe_id', 'supabase-suivi-externe.sql'),
  ('fournisseurs_suivi', 'essai', 'supabase-moteur-suivi.sql'),
  ('fournisseurs_suivi', 'plafond_essai', 'supabase-moteur-suivi.sql'),
  ('fournisseurs_suivi', 'marge_quota', 'supabase-moteur-suivi.sql'),
  ('fournisseurs_suivi', 'quota_restant', 'supabase-moteur-suivi.sql'),
  ('fournisseurs_suivi', 'quota_lu_le', 'supabase-moteur-suivi.sql'),
  ('fournisseurs_suivi', 'quota_requete', 'supabase-moteur-suivi.sql'),
  ('fournisseurs_suivi', 'arret_motif', 'supabase-moteur-suivi.sql'),
  ('fournisseurs_suivi', 'transporteurs_exclus', 'supabase-moteur-suivi.sql'),
  ('suivis_externes', 'numero_original', 'supabase-moteur-suivi.sql'),
  ('suivis_externes', 'inscription_demandee_le', 'supabase-moteur-suivi.sql'),
  ('suivis_externes', 'inscrit_le', 'supabase-moteur-suivi.sql'),
  ('suivis_externes', 'transporteur_fournisseur', 'supabase-moteur-suivi.sql'),
  ('suivis_externes', 'transporteur_origine', 'supabase-moteur-suivi.sql'),
  ('suivis_externes', 'etape', 'supabase-moteur-suivi.sql'),
  ('suivis_externes', 'requete', 'supabase-moteur-suivi.sql'),
  ('suivis_externes', 'requete_le', 'supabase-moteur-suivi.sql'),
  ('suivis_externes', 'tentatives', 'supabase-moteur-suivi.sql'),
  ('suivis_externes', 'lectures', 'supabase-moteur-suivi.sql'),
  ('suivis_externes', 'changements', 'supabase-moteur-suivi.sql'),
  ('suivis_externes', 'derniere_erreur', 'supabase-moteur-suivi.sql'),
  ('suivis_externes', 'demande_par', 'supabase-moteur-suivi.sql'),
  ('fournisseurs_suivi', 'suivre_prealertes', 'supabase-synchro-suivi.sql'),
  ('suivis_externes', 'origine', 'supabase-synchro-suivi.sql'),
  ('suivis_externes', 'fin_motif', 'supabase-synchro-suivi.sql'),
  ('suivis_externes', 'livre_vu_le', 'supabase-synchro-suivi.sql'),
  ('compta_lignes', 'dop_fixe', 'supabase-compta-devises.sql'),
  ('compta_ecritures', 'solde_change', 'supabase-compta-devises.sql'),
  ('colis', 'numero_commande', 'supabase-suivis-associes.sql'),
  ('prealertes', 'numero_commande', 'supabase-suivis-associes.sql'),
  ('prealertes', 'suivis_associes', 'supabase-suivis-associes.sql'),
  ('factures', 'balance_usd', 'supabase-balance-devise.sql'),
  ('factures', 'devise_paiement', 'supabase-balance-devise.sql'),
  ('factures', 'taux_paiement', 'supabase-balance-devise.sql'),
  ('factures', 'taux_source', 'supabase-balance-devise.sql'),
  ('factures', 'taux_le', 'supabase-balance-devise.sql'),
  ('factures', 'taux_par', 'supabase-balance-devise.sql'),
  ('notification_envois', 'blocage_requete', 'supabase-courriels-bloques.sql'),
  ('notification_envois', 'blocage_cause', 'supabase-courriels-bloques.sql'),
  ('notification_envois', 'blocage_le', 'supabase-courriels-bloques.sql')),
-- Une migration de la chaîne officielle = un objet qu'elle seule installe
migrations(ordre, fichier, present) as (values
  (1,  'supabase.sql',                 to_regprocedure('public.permissions_du_role(text)') is not null),
  (2,  'supabase-facturation.sql',     exists (select 1 from information_schema.columns
                                               where table_schema = 'public' and table_name = 'factures'
                                                 and column_name = 'frais_service_usd')),
  (3,  'supabase-services.sql',        exists (select 1 from pg_proc where proname = 'creer_colis')),
  (4,  'supabase-evenements.sql',      exists (select 1 from pg_proc where proname = 'executer_operation')),
  (5,  'supabase-scanner.sql',         exists (select 1 from pg_proc where proname = 'scanner_colis')),
  (6,  'supabase-finances.sql',        to_regclass('public.paiements') is not null),
  (7,  'supabase-tableau-de-bord.sql', exists (select 1 from pg_proc where proname = 'vue_generale')),
  (8,  'supabase-analytics.sql',       exists (select 1 from pg_proc where proname = 'analytics_synthese')),
  (9,  'supabase-mobile.sql',          exists (select 1 from pg_proc where proname = 'creer_prealerte')),
  (10, 'supabase-notifications.sql',   to_regclass('public.notification_envois') is not null),
  (11, 'supabase-production.sql',      exists (select 1 from pg_proc where proname = 'sante')),
  (12, 'supabase-rapports.sql',        to_regclass('public.rapports') is not null),
  (13, 'supabase-compte.sql',          exists (select 1 from pg_proc where proname = 'supprimer_mon_compte')),
  (14, 'supabase-regroupement.sql',    exists (select 1 from pg_proc where proname = 'sortir_du_regroupement')),
  (15, 'supabase-connexion.sql',       exists (select 1 from pg_proc where proname = 'nom_depuis_metadonnees')),
  (16, 'supabase-profil-complet.sql',  exists (select 1 from pg_proc where proname = 'profil_complet')),
  (17, 'supabase-frais-service.sql',   exists (select 1 from pg_proc where proname = 'encaisser_facture')),
  (18, 'supabase-corrections.sql',     exists (select 1 from pg_proc where proname = 'historique_modifications')),
  (19, 'supabase-naissance.sql',       exists (select 1 from pg_proc where proname = 'ma_naissance')),
  (20, 'supabase-fidelite.sql',        exists (select 1 from pg_proc where proname = 'mon_portefeuille')),
  (21, 'supabase-anniversaires.sql',   exists (select 1 from pg_proc where proname = 'anniversaires_executer')),
  (22, 'supabase-campagnes.sql',       exists (select 1 from pg_proc where proname = 'mon_parrainage')),
  (23, 'supabase-courriel-colis.sql',  exists (select 1 from pg_proc where proname = 'courriel_colis')),
  (24, 'supabase-courriel-pied.sql',   exists (select 1 from pg_proc where proname = 'courriel_boutiques')),
  (25, 'supabase-lieu-reception.sql',  exists (select 1 from pg_proc where proname = 'lieu_reception_phrase')),
  (26, 'supabase-courriel-reseaux.sql', exists (select 1 from pg_proc where proname = 'courriel_reseaux')),
  (27, 'supabase-identite.sql',        exists (select 1 from pg_proc where proname = 'lire_type_document')),
  (28, 'supabase-accuses.sql',         exists (select 1 from pg_proc where proname = 'lire_accuses_push')),
  (29, 'supabase-suivi-courriels.sql', exists (select 1 from pg_proc where proname = 'lire_suivi_courriels')),
  (30, 'supabase-suivi-externe.sql',   exists (select 1 from pg_proc where proname = 'etat_fournisseurs_suivi')),
  (31, 'supabase-moteur-suivi.sql',    exists (select 1 from pg_proc where proname = 'traiter_suivis_externes')),
  (32, 'supabase-synchro-suivi.sql',   exists (select 1 from pg_proc where proname = 'planifier_suivis_externes')),
  (33, 'supabase-mes-suivis.sql',      exists (select 1 from pg_proc where proname = 'mes_suivis_externes')),
  (34, 'supabase-alertes-suivi.sql',   exists (select 1 from pg_proc where proname = 'notifier_suivi_externe')),
  (35, 'supabase-supervision-suivi.sql', exists (select 1 from pg_proc where proname = 'supervision_suivi')),
  (36, 'supabase-double-auth.sql',     exists (select 1 from pg_proc where proname = 'ma_double_auth')),
  (37, 'supabase-battement.sql',       exists (select 1 from pg_proc where proname = 'battement')),
  (38, 'supabase-prealertes-equipe.sql', exists (select 1 from pg_proc where proname = 'modifier_prealerte')),
  (39, 'supabase-index-cles.sql',      exists (select 1 from pg_indexes where indexname = 'suivis_externes_journal_suivi_idx')),
  (40, 'supabase-compta.sql',          exists (select 1 from pg_proc where proname = 'compta_publier_ecriture')),
  (41, 'supabase-compta-tarifs.sql',   exists (select 1 from pg_proc where proname = 'regler_promotion')),
  (42, 'supabase-compta-clients.sql',  exists (select 1 from pg_proc where proname = 'compta_demarrer')),
  (43, 'supabase-compta-fournisseurs.sql', exists (select 1 from pg_proc where proname = 'soumettre_depense')),
  (44, 'supabase-compta-devises.sql',  exists (select 1 from pg_proc where proname = 'noter_devise_recue')),
  (45, 'supabase-compta-fiscal.sql',   exists (select 1 from pg_proc where proname = 'fiscal_rapport')),
  (46, 'supabase-compta-rapprochement.sql', exists (select 1 from pg_proc where proname = 'banque_rapprocher')),
  (47, 'supabase-suivis-associes.sql', exists (select 1 from pg_proc where proname = 'controler_suivi')),
  (48, 'supabase-balance-devise.sql', exists (select 1 from pg_proc where proname = 'regler_devise_facture')),
  (49, 'supabase-courriels-bloques.sql', exists (select 1 from pg_proc where proname = 'lire_causes_blocages')),
  (50, 'supabase-app-intelligence.sql', exists (select 1 from pg_proc where proname = 'enregistrer_evenements_app')),
  (51, 'supabase-compta-tableau.sql', exists (select 1 from pg_proc where proname = 'compta_tableau')),
  -- Phase D d'App Intelligence : pas de fonction, un rôle (le seul que la chaîne crée).
  (52, 'supabase-import-stores.sql', exists (select 1 from pg_roles where rolname = 'goship_import_stores')),
  -- Communication Center (étape C11, 23/11/2026) : ces douze fichiers ferment la chaîne pour
  -- les essais et la CI. Absents de la production tant que la garde d'appliquer-chaine.sh
  -- n'est pas levée par une autorisation écrite : leur absence y est une INFO, pas une alerte.
  (53, 'migrations-candidates/001-communication-foundation.sql', exists (select 1 from pg_proc where proname = 'communication_sortie_autorisee')),
  (54, 'migrations-candidates/002-communication-supervision.sql', exists (select 1 from pg_proc where proname = 'sante_communications')),
  (55, 'migrations-candidates/003-communication-consentements.sql', exists (select 1 from pg_proc where proname = 'communication_consentement_etat_whatsapp')),
  (56, 'migrations-candidates/004-communication-transactionnelle.sql', exists (select 1 from pg_proc where proname = 'communication_lister_outbox_transactionnel')),
  (57, 'migrations-candidates/005-communication-adaptateurs-canaux.sql', exists (select 1 from pg_proc where proname = 'communication_adresse_courriel_valide')),
  (58, 'migrations-candidates/006-communication-p08-worker.sql', exists (select 1 from pg_proc where proname = 'communication_expo_recus_a_reconcilier')),
  (59, 'migrations-candidates/007-communication-interface-operations.sql', exists (select 1 from pg_proc where proname = 'communication_c5_sante')),
  (60, 'migrations-candidates/008-communication-campagnes-marketing.sql', exists (select 1 from pg_proc where proname = 'communication_campagne_segments_lister')),
  (61, 'migrations-candidates/009-communication-identite-edge.sql', exists (select 1 from pg_namespace where nspname = 'communication_edge')),
  (62, 'migrations-candidates/010-communication-arret-administration.sql', exists (select 1 from pg_proc where proname = 'communication_c10_arret_etat')),
  (63, 'migrations-candidates/011-communication-reglages-decides.sql',
       exists (select 1 from pg_description d join pg_class c on c.oid = d.objoid
                where c.relname = 'communication_consentement_reglages' and d.description like '%(candidate 011)%')),
  (64, 'migrations-candidates/012-communication-envoi-campagnes.sql', exists (select 1 from pg_proc where proname = 'communication_marketing_reglages_lire')),
  -- GoShip AI, décision P7-D1 (24/12/2026) : pas de fonction nouvelle, la liste des permissions
  -- porte support.* (supabase-compta.sql relancé donne le même témoin).
  (65, 'supabase-permissions-support.sql', 'support.manage' = any (public.permissions_du_role('admin')))),
comptes as (
  select u.id, lower(coalesce(u.email, '')) as email,
         to_jsonb(u) ->> 'last_sign_in_at' as derniere_connexion,
         c.role
    from auth.users u left join public.clients c on c.id = u.id
),
lignes(ordre, controle, verdict, objet, detail) as (
  -- 1. Chaque table du schéma public a la RLS activée (refus par défaut)
  -- relname::text : sans ce cast, toute la colonne « objet » prend le type name et coupe
  -- chaque texte à 63 octets (la liste des fonctions ouvertes de la section 6, entre autres).
  select 1, 'RLS activée', 'ALERTE', relname::text, 'table sans RLS : lisible et modifiable selon les seuls droits SQL'
    from tables where not relrowsecurity
  union all
  select 1, 'RLS activée', 'OK', count(*)::text || ' tables', 'toutes les tables du schéma public ont la RLS'
    from tables having bool_and(relrowsecurity)
  union all
  -- 2. Tables sans aucune politique : personne n'y accède en direct (voulu pour les
  -- tables internes lues par des fonctions)
  select 2, 'Tables sans politique', 'INFO', relname, 'aucun accès direct : seulement par les fonctions de la base'
    from tables where relrowsecurity and politiques = 0
  union all
  -- 3. Politiques ouvertes aux visiteurs sans compte, ou toujours vraies en écriture
  select 3, 'Politiques', 'ALERTE', tablename || ' · ' || policyname,
         'politique pour ' || roles::text || ' (' || cmd || ')'
    from pg_policies where schemaname = 'public' and (roles::text like '%anon%' or roles::text like '%public%')
  union all
  select 3, 'Politiques', 'ALERTE', tablename || ' · ' || policyname,
         cmd || ' toujours autorisé (using/with check = true)'
    from pg_policies
   where schemaname = 'public' and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
     and (coalesce(qual, 'true') = 'true' and coalesce(with_check, 'true') = 'true')
  union all
  select 3, 'Politiques', 'OK', (select count(*) from pg_policies where schemaname = 'public')::text || ' politiques',
         'aucune pour les visiteurs, aucune écriture sans condition'
   where not exists (select 1 from pg_policies where schemaname = 'public'
                      and (roles::text like '%anon%' or roles::text like '%public%'
                           or (cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
                               and coalesce(qual, 'true') = 'true' and coalesce(with_check, 'true') = 'true')))
  union all
  -- 4. Une vue s'exécute avec les droits de son propriétaire, sauf security_invoker :
  -- sans lui, elle contourne la RLS des tables qu'elle lit
  select 4, 'Vues', case when coalesce(c.reloptions::text, '') like '%security_invoker=true%'
                              or not has_table_privilege('authenticated', c.oid, 'select')
                         then 'OK' else 'ALERTE' end,
         c.relname, coalesce(c.reloptions::text, 'sans security_invoker')
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('v', 'm')
  union all
  -- 5. Fonctions privilégiées (security definer) : search_path figé, sinon on peut
  -- leur faire appeler une fonction piégée
  select 5, 'Fonctions privilégiées', 'ALERTE', proname || '(' || args || ')', 'security definer sans search_path figé'
    from fonctions where prosecdef and not search_path_fixe
  union all
  select 5, 'Fonctions privilégiées', 'OK', count(*)::text || ' fonctions', 'toutes ont un search_path figé'
    from fonctions where prosecdef having bool_and(search_path_fixe)
  union all
  -- 6. Ce qu'un visiteur sans compte peut appeler
  select 6, 'Ouvert aux visiteurs', 'ALERTE', proname || '(' || args || ')',
         'fonction privilégiée appelable sans compte (attendues : suivre_colis, sante, communication_desabonner_courriel, enregistrer_evenements_app, assistant_canal_verifier)'
    from fonctions where prosecdef and anon and not declencheur and proname not in (select nom from ouvertes_attendues)
  union all
  select 6, 'Ouvert aux visiteurs', 'INFO', string_agg(proname || '()', ', ' order by proname),
         'fonctions de déclencheur privilégiées : droit d''exécution sans effet, PostgreSQL refuse de les appeler'
    from fonctions where prosecdef and anon and declencheur having count(*) > 0
  union all
  select 6, 'Ouvert aux visiteurs', 'INFO', string_agg(proname, ', ' order by proname),
         'fonctions privilégiées ouvertes sans compte (attendu)'
    from fonctions where prosecdef and anon and proname in (select nom from ouvertes_attendues)
  union all
  select 6, 'Ouvert aux visiteurs', 'INFO', count(*)::text || ' fonctions',
         'fonctions ordinaires (sans privilège, soumises à la RLS) appelables sans compte : '
         || string_agg(proname, ', ' order by proname)
    from fonctions where not prosecdef and anon having count(*) > 0
  union all
  -- 6 bis. Ce qu'un compte connecté peut appeler sans contrôle dans la fonction (audit F-09)
  select 6, 'Ouvert aux comptes connectés', 'ALERTE', proname || '(' || args || ')',
         'fonction privilégiée appelable par tout compte connecté, sans contrôle du droit ni de l''identité'
    from fonctions where prosecdef and connecte and not declencheur and not controle_appelant
     and proname not in (select nom from connectes_attendues)
  union all
  select 6, 'Ouvert aux comptes connectés', 'OK', count(*)::text || ' fonctions',
         'toute fonction privilégiée ouverte aux comptes connectés contrôle l''appelant (hors liste attendue)'
    from fonctions where prosecdef and connecte and not declencheur
    having bool_and(controle_appelant or proname in (select nom from connectes_attendues))
  union all
  -- 6 ter. Les tables du Centre de communication ne s'ouvrent à aucun rôle d'API (audit F-09)
  select 6, 'Centre de communication', 'ALERTE', c.relname,
         'table ouverte à anon ou authenticated : tout doit passer par les fonctions contrôlées'
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname like 'communication%' and c.relkind in ('r', 'p', 'v', 'm', 'f')
     and (has_table_privilege('anon', c.oid, 'select, insert, update, delete, truncate')
          or has_table_privilege('authenticated', c.oid, 'select, insert, update, delete, truncate'))
  union all
  select 6, 'Centre de communication', 'OK', count(*)::text || ' tables',
         'aucune table du Centre de communication n''est ouverte à anon ni à authenticated'
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname like 'communication%' and c.relkind in ('r', 'p', 'v', 'm', 'f')
  having not bool_or(has_table_privilege('anon', c.oid, 'select, insert, update, delete, truncate')
                     or has_table_privilege('authenticated', c.oid, 'select, insert, update, delete, truncate'))
  union all
  -- Les séquences gardent les droits par défaut de Supabase : l'API n'offre aucun moyen de les
  -- appeler sans passer par une fonction ; elles ne contiennent aucune donnée de client.
  select 6, 'Centre de communication', 'INFO', count(*)::text || ' séquences',
         'séquences ouvertes par les droits par défaut de Supabase, injoignables par l''API (aucune donnée)'
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname like 'communication%' and c.relkind = 'S'
     and (has_sequence_privilege('anon', c.oid, 'usage, select, update')
          or has_sequence_privilege('authenticated', c.oid, 'usage, select, update'))
  having count(*) > 0
  union all
  -- 7. Les verrous des règles métier sont en place et actifs
  select 7, 'Verrous métier', case when t.tgenabled in ('O', 'A') then 'OK' else 'ALERTE' end,
         v.nom, v.role || case when t.tgname is null then ' — ABSENT' when t.tgenabled = 'D' then ' — DÉSACTIVÉ' else '' end
    from verrous_attendus v
    left join pg_trigger t on t.tgname = v.nom and not t.tgisinternal
  union all
  -- 8. Comptes : aucune adresse de démonstration ou d'essai ; l'équipe, nommément
  select 8, 'Comptes de démonstration', 'ALERTE', email, 'compte de démonstration ou d''essai présent : à supprimer'
    from comptes
   where email like '%@goship.demo' or email like '%@goship.test' or email like '%@exemple.com'
      or email like '%@example.com' or email like '%@example.org'
  union all
  select 8, 'Comptes de démonstration', 'OK', 'aucun', 'aucune adresse @goship.demo, @goship.test, @exemple.com ou @example.*'
   where not exists (select 1 from comptes
                      where email like '%@goship.demo' or email like '%@goship.test' or email like '%@exemple.com'
                         or email like '%@example.com' or email like '%@example.org')
  union all
  select 8, 'Comptes de l''équipe', 'INFO', email,
         role || ' · dernière connexion : ' || coalesce(derniere_connexion, 'jamais')
    from comptes where role in ('admin', 'gerant', 'employe')
  union all
  select 8, 'Comptes de l''équipe', case when count(*) filter (where role = 'admin') = 0 then 'ALERTE'
                                          when count(*) filter (where role = 'admin') > 3 then 'INFO' else 'OK' end,
         count(*) filter (where role = 'admin')::text || ' administrateur(s)',
         'employés ' || count(*) filter (where role = 'employe') || ', gérants ' || count(*) filter (where role = 'gerant')
         || ', clients ' || count(*) filter (where coalesce(role, 'client') = 'client')
    from comptes
  union all
  -- 9. Stockage : un espace public sert ses fichiers à qui connaît l'adresse
  -- « site » est public exprès : le logo des e-mails (supabase.sql, partie 8), que
  -- seuls les comptes settings.manage déposent. Tout autre espace public est une alerte.
  select 9, 'Stockage', case when not b.public then 'OK' when b.id = 'site' then 'INFO' else 'ALERTE' end, b.id,
         case when not b.public then 'espace privé (adresses signées)'
              when b.id = 'site' then 'espace public du logo des e-mails (voulu) : rien d''autre ne doit y être déposé'
              else 'espace PUBLIC : factures ou documents personnels n''y ont pas leur place' end
    from storage.buckets b
  union all
  select 9, 'Stockage', 'INFO', 'site : ' || count(*)::text || ' fichier(s)',
         'fichiers servis publiquement : ' || string_agg(name, ', ' order by name)
    from storage.objects where bucket_id = 'site' having count(*) > 0
  union all
  select 9, 'Stockage', 'INFO', 'aucun espace', 'le projet n''utilise pas Supabase Storage'
   where not exists (select 1 from storage.buckets)
  union all
  -- 10. Extensions dont dépend le service
  select 10, 'Extensions', case when exists (select 1 from pg_extension where extname = e.nom) then 'OK' else 'ALERTE' end,
         e.nom, e.role || case when exists (select 1 from pg_extension where extname = e.nom) then '' else ' — ABSENTE' end
    from (values ('pg_cron', 'le travailleur des notifications et les rappels quotidiens'),
                 ('pg_net', 'les appels aux fournisseurs (e-mail, WhatsApp, Expo)')) e(nom, role)
  union all
  -- 11. Temps réel : la RLS s'applique aussi aux changements diffusés
  select 11, 'Temps réel', 'INFO', string_agg(tablename, ', ' order by tablename),
         'tables diffusées en temps réel (chacune sous RLS)'
    from pg_publication_tables where pubname = 'supabase_realtime' having count(*) > 0
  union all
  -- 12. La chaîne de migrations : chaque fichier a laissé son empreinte
  select 12, 'Migrations', case when present then 'OK' when fichier like 'migrations-candidates/%' then 'INFO' else 'ALERTE' end,
         lpad(ordre::text, 2, '0') || ' ' || fichier,
         case when present then 'installée'
              when fichier like 'migrations-candidates/%'
                then 'absente : Communication Center réservé aux essais (garde de l''étape C11, docs/production/go-no-go.md)'
              else 'ABSENTE : exécutez ce fichier, puis tous ceux qui le suivent' end
    from migrations
  union all
  -- 12 bis. Les colonnes ajoutées par la chaîne : une manquante = un fichier passé dans
  -- une version trop ancienne ; le relancer (la chaîne est rejouable) la crée
  select 12, 'Colonnes', 'ALERTE', a.table_name || '.' || a.column_name,
         'ABSENTE : relancez ' || a.fichier || ', puis tous ceux qui le suivent'
    from colonnes_attendues a
   where not exists (select 1 from information_schema.columns c where c.table_schema = 'public'
                       and c.table_name = a.table_name and c.column_name = a.column_name)
  union all
  select 12, 'Colonnes', 'OK', count(*)::text || ' colonnes', 'toutes présentes'
    from colonnes_attendues a
  having bool_and(exists (select 1 from information_schema.columns c where c.table_schema = 'public'
                            and c.table_name = a.table_name and c.column_name = a.column_name))
  union all
  -- 13. Les réglages et clés du coffre-fort (noms seulement, jamais les valeurs)
  select 13, 'Coffre-fort (noms)', 'INFO', string_agg(name, ', ' order by name),
         'réglages et clés rangés dans Vault (valeurs non affichées)'
    from vault.secrets having count(*) > 0
  union all
  -- 14. Le rôle d'import des stores (supabase-import-stores.sql, Phase D d'App Intelligence) :
  -- aucun pouvoir, aucune appartenance, aucun droit à son nom sauf importer_metriques_store
  select 14, 'Rôle d''import des stores',
         case when r.de_trop then 'ALERTE' when not r.rolcanlogin then 'INFO' else 'OK' end,
         r.rolname::text,
         case when r.de_trop then 'a d''autres droits qu''importer_metriques_store : relancez supabase-import-stores.sql, puis retirez à la main pouvoirs et appartenances'
              when not r.rolcanlogin then 'connexion fermée : la synchronisation des stores ne tourne pas encore'
              else 'connexion ouverte ; seul droit : importer_metriques_store' end
    from (select g.rolname, g.rolcanlogin,
                 g.rolsuper or g.rolcreaterole or g.rolcreatedb or g.rolbypassrls or g.rolreplication
                 or exists (select 1 from pg_auth_members m where m.member = g.oid)
                 or exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
                             where n.nspname = 'public'
                               and exists (select 1 from aclexplode(c.relacl) a where a.grantee = g.oid))
                 or exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                             where n.nspname = 'public' and p.proname <> 'importer_metriques_store'
                               and exists (select 1 from aclexplode(p.proacl) a where a.grantee = g.oid)) as de_trop
            from pg_roles g where g.rolname = 'goship_import_stores') r
)
select controle, verdict, objet, detail
  from lignes
 order by ordre, case verdict when 'ALERTE' then 0 when 'INFO' then 1 else 2 end, objet;
