-- ==========================================================================
-- Goship Express — revenir en arrière sur les comptes uniques (n° 49)
-- outils/supabase-comptes-uniques.sql ; conception : docs/comptes-uniques.md, § 9.
--
-- NE FAIT PARTIE D'AUCUNE CHAÎNE DE MIGRATIONS (absent de outils/migrations.txt) et ne part
-- pas en ligne (deploy.yml refuse tout .sql). À n'exécuter dans Supabase > SQL Editor que sur
-- décision écrite du propriétaire, après une sauvegarde à la demande (sauvegarde.yml).
--
-- Section 1 : retirer la règle. Les déclencheurs et les deux index uniques s'en vont ; les
-- colonnes, les tables (historique des numéros, fusions, demandes de code, avantages par
-- numéro) et les fonctions restent : elles sont neutres sans les déclencheurs, et rien de ce
-- qu'elles gardent n'est perdu. Rejouable : chaque ordre est « if exists ».
-- Section 2 : rouvrir un compte archivé par une fusion, à la main, avec un motif.
-- Aucune ligne n'est effacée ; aucune écriture comptable n'est touchée.
-- ==========================================================================


-- 1. Retirer la règle -------------------------------------------------------------------
begin;

-- Le motif gardé au journal d'audit (journal_audit.motif, lu par auditer)
select set_config('goship.motif', 'Retour en arrière : comptes uniques retirés (décision du propriétaire)', true);

drop trigger if exists garder_compte_unique on public.clients;
drop trigger if exists apres_changement_compte on public.clients;
drop trigger if exists exiger_telephone_verifie on public.prealertes;
drop trigger if exists synchroniser_telephone_auth on auth.users;
drop index if exists public.clients_telephone_unique;
drop index if exists public.clients_email_unique;

-- Les deux réglages éteints : la page ne propose plus le changement par code
update public.comptes_reglage set verification_obligatoire = false, changement_par_code = false where id;

commit;

-- Contrôle : doit rendre 0 ligne
select tgname from pg_trigger
 where tgname in ('garder_compte_unique', 'apres_changement_compte', 'exiger_telephone_verifie', 'synchroniser_telephone_auth');

-- Remettre la règle plus tard : relancer outils/supabase-comptes-uniques.sql (rejouable ; il
-- marque d'abord les doublons nés entre-temps, puis repose index et déclencheurs).


-- 2. Rouvrir un compte archivé par une fusion -------------------------------------------
-- Remplacer les trois valeurs entre chevrons, exécuter le bloc en entier. Le compte retrouve
-- ses colis, factures et paiements (ils ne l'ont jamais quitté) ; les pré-alertes et les points
-- passés au compte principal y restent (contre-passer les points avec points.adjust si besoin).
-- Il reçoit une nouvelle adresse de connexion (l'ancienne est souvent celle du principal) et
-- devra choisir un mot de passe par « Mot de passe oublié ». S'il partage encore un numéro ou
-- une adresse avec un autre compte, il est marqué « à revoir » au lieu d'être bloqué.
--
-- begin;
-- select set_config('goship.motif', '<motif de la réouverture, 10 caractères au moins>', true);
-- with s as (select id from public.clients where code = '<GSE-XXXX du compte archivé>' and fusionne_dans is not null)
-- update public.clients c
--    set fusionne_dans = null, fusionne_le = null, email = lower(trim('<nouvelle adresse e-mail>')),
--        doublon_a_revoir = public.compte_en_conflit(c.id, c.telephone_e164, '<nouvelle adresse e-mail>')
--   from s where c.id = s.id;
-- update auth.users u
--    set email = lower(trim('<nouvelle adresse e-mail>')), banned_until = null
--   from public.clients c
--  where c.id = u.id and c.code = '<GSE-XXXX du compte archivé>';
-- select public.auditer('client.reouverture', 'client', c.id::text, jsonb_build_object('code', c.code),
--                       jsonb_build_object('email', c.email))
--   from public.clients c where c.code = '<GSE-XXXX du compte archivé>';
-- commit;
--
-- La ligne de comptes_fusions reste (immuable) : elle dit qu'une fusion a eu lieu et quand.
