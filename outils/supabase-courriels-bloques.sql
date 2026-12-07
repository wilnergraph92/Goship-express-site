-- =============================================================================
-- Goship Express — pourquoi Brevo bloque l'adresse d'un client (07/12/2026)
--
-- À exécuter une fois : Supabase > SQL Editor > New query > coller tout ce
-- fichier (bouton « Copy raw file » sur GitHub) > Run. Sans risque : ce fichier
-- AJOUTE trois colonnes vides à « notification_envois », un index, une fonction
-- et une tâche planifiée, et redéfinit envois_colis (deux clés de plus dans sa
-- réponse, rien d'autre). Il ne change aucun statut, aucun code d'erreur, et
-- peut être relancé autant de fois qu'on veut.
--
-- Ordre d'installation : le dernier de la chaîne (outils/migrations.txt). Il
-- redéfinit envois_colis (supabase-notifications.sql) : relancer
-- supabase-notifications.sql impose de relancer ce fichier ensuite.
--
-- Pourquoi : le 07/12/2026, l'avis « Colis reçu » d'un client a échoué avec
-- « adresse e-mail bloquée par Brevo ». La phrase ne disait pas quoi faire.
-- Brevo bloque une adresse après un rejet définitif (la boîte n'existe pas), une
-- adresse jugée invalide, une plainte pour courrier indésirable ou une
-- désinscription ; l'événement « blocked » de l'e-mail refusé n'en dit pas la
-- cause, qui est dans un événement PLUS ANCIEN de la même adresse (ici, un rejet
-- « 550 5.1.1 cette adresse n'existe pas » du 02/12, sur l'e-mail de confirmation
-- de l'inscription). L'équipe croyait à un réglage de Brevo, alors qu'il fallait
-- demander au client sa bonne adresse.
--
-- Ce que fait lire_causes_blocages(), toutes les 5 minutes :
--    1. lit les réponses de Brevo arrivées depuis le passage précédent ;
--    2. pour chaque e-mail en échec « ADRESSE_BLOQUEE » dont la cause n'est pas
--       encore connue (30 derniers jours), demande à Brevo les événements de
--       cette ADRESSE sur ses 90 derniers jours (une requête par e-mail, 20 au
--       plus par passage).
--    La cause est le dernier événement définitif d'avant le blocage :
--         « hardBounces »    → inexistante     (la boîte n'existe pas)
--         « invalid »        → invalide        (adresse mal écrite)
--         « spam »           → plainte         (le client a signalé un e-mail)
--         « unsubscribed »   → desinscription  (le client s'est désinscrit)
--         aucun              → inconnue        (blocage plus ancien que 90 jours,
--                                               ou posé à la main dans Brevo)
--    avec sa date (blocage_le). Le code d'erreur reste « ADRESSE_BLOQUEE » : le
--    tableau de bord ajoute la cause à la phrase ; seul le texte « erreur » (en
--    français, sans l'adresse) est précisé.
--
-- Règles :
--    · Rien n'est débloqué chez Brevo : écrire de nouveau à une boîte qui
--      n'existe pas abîmerait la réputation de l'expéditeur. Il faut corriger
--      l'adresse du client (ou, pour une désinscription, son accord).
--    · Le texte de Brevo n'est pas recopié (il peut citer l'adresse du client) :
--      seuls la cause et sa date sont gardées.
--    · L'adresse demandée est celle de la fiche du client au moment de la
--      demande ; une fiche sans adresse, ou supprimée, donne « inconnue ».
--    · Rien n'est ouvert aux comptes ni aux visiteurs : seule la tâche planifiée
--      appelle la fonction.
--
-- Contenu :
--    1. garde : la chaîne est-elle à jour ?
--    2. les colonnes et l'index
--    3. lire_causes_blocages
--    4. envois_colis (deux clés de plus)
--    5. droits
--    6. la tâche planifiée
--    7. contrôle
-- =============================================================================


-- 1. Garde ------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.lire_suivi_courriels(integer)') is null
     or to_regprocedure('public.envois_colis(uuid)') is null then
    raise exception 'Base incomplète : exécutez d''abord toute la chaîne (outils/migrations.txt), jusqu''à supabase-balance-devise.sql, puis ce fichier.';
  end if;
end;
$garde$;


-- 2. Les colonnes et l'index -------------------------------------------------------
-- blocage_requete : n° pg_net de la demande en cours chez Brevo
-- blocage_cause   : inexistante, invalide, plainte, desinscription, inconnue (null = pas encore lue)
-- blocage_le      : date de l'événement qui a fait bloquer l'adresse (null si inconnue)
alter table public.notification_envois add column if not exists blocage_requete bigint;
alter table public.notification_envois add column if not exists blocage_cause text;
alter table public.notification_envois add column if not exists blocage_le timestamptz;

do $contrainte$
begin
  if not exists (select 1 from pg_constraint where conname = 'notification_envois_blocage_cause_check') then
    alter table public.notification_envois add constraint notification_envois_blocage_cause_check
      check (blocage_cause is null or blocage_cause in ('inexistante', 'invalide', 'plainte', 'desinscription', 'inconnue'));
  end if;
end;
$contrainte$;

create index if not exists notification_envois_blocages_idx
  on public.notification_envois (envoye_le)
  where canal = 'email' and code_erreur = 'ADRESSE_BLOQUEE' and blocage_cause is null;


-- 3. lire_causes_blocages ------------------------------------------------------------
create or replace function public.lire_causes_blocages(p_lot integer default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lot integer := least(greatest(coalesce(p_lot, 20), 1), 100);
  v_cle text := coalesce(public.lire_reglage('email_cle_api'), '');
  e record;
  r record;
  v_json jsonb;
  v_type text;
  v_date timestamptz;
  v_cause text;
  v_requete bigint;
  v_lues integer := 0;
  v_trouvees integer := 0;
  v_inconnues integer := 0;
  v_demandes integer := 0;
begin
  -- 1. Les réponses de Brevo arrivées depuis le passage précédent
  for e in select id, blocage_requete, envoye_le, maj_le from public.notification_envois
            where canal = 'email' and code_erreur = 'ADRESSE_BLOQUEE'
              and blocage_requete is not null and blocage_cause is null
            for update skip locked loop
    select status_code, content, error_msg into r from net._http_response where id = e.blocage_requete;
    if not found then
      -- Pas encore de réponse ; au-delà de 10 minutes, la demande est refaite
      if e.maj_le < now() - interval '10 minutes' then
        update public.notification_envois set blocage_requete = null, maj_le = now() where id = e.id;
      end if;
      continue;
    end if;
    v_lues := v_lues + 1;
    begin
      v_json := r.content::jsonb;
    exception when others then
      v_json := null;
    end;
    if r.error_msg is not null or r.status_code is null or r.status_code not between 200 and 299
       or jsonb_typeof(v_json) is distinct from 'object' then
      -- Réseau, Brevo indisponible, clé refusée, réponse illisible : redemandé plus tard
      update public.notification_envois set blocage_requete = null, maj_le = now() where id = e.id;
      continue;
    end if;

    -- Le dernier événement définitif de cette adresse d'avant le blocage (une heure de
    -- marge : les horloges de Brevo et de la base ne sont pas les mêmes). Brevo répond {}
    -- quand il n'a rien sur cette adresse.
    v_type := null;
    v_date := null;
    select t, d into v_type, v_date
      from (select lower(ev ->> 'event') as t,
                   case when (ev ->> 'date') ~ '^\d{4}-\d{2}-\d{2}T' then (ev ->> 'date')::timestamptz end as d
              from jsonb_array_elements(case when jsonb_typeof(v_json -> 'events') = 'array'
                                             then v_json -> 'events' else '[]'::jsonb end) ev) x
     where t in ('hardbounces', 'hardbounce', 'invalid', 'spam', 'unsubscribed')
       and d is not null and d <= coalesce(e.envoye_le, now()) + interval '1 hour'
     order by d desc
     limit 1;
    v_cause := case v_type
                 when 'hardbounces' then 'inexistante'
                 when 'hardbounce' then 'inexistante'
                 when 'invalid' then 'invalide'
                 when 'spam' then 'plainte'
                 when 'unsubscribed' then 'desinscription'
                 else 'inconnue'
               end;
    update public.notification_envois
       set blocage_cause = v_cause,
           blocage_le = case when v_cause <> 'inconnue' then v_date end,
           erreur = case v_cause
                      when 'inexistante' then 'Adresse e-mail bloquée par Brevo : elle n''existe pas (rejet définitif)'
                      when 'invalide' then 'Adresse e-mail bloquée par Brevo : adresse invalide'
                      when 'plainte' then 'Adresse e-mail bloquée par Brevo : le client a signalé un e-mail comme indésirable'
                      when 'desinscription' then 'Adresse e-mail bloquée par Brevo : le client s''est désinscrit'
                      else erreur
                    end,
           blocage_requete = null, maj_le = now()
     where id = e.id;
    if v_cause = 'inconnue' then v_inconnues := v_inconnues + 1; else v_trouvees := v_trouvees + 1; end if;
  end loop;

  -- 2. Les nouvelles demandes : une par e-mail bloqué des 30 derniers jours, espacées de
  --    5 minutes au moins pour un même e-mail
  if v_cle <> '' then
    for e in select en.id, coalesce(cl.email, '') as email
               from public.notification_envois en
               join public.notifications n on n.id = en.notification_id
               left join public.clients cl on cl.id = n.client_id and cl.supprime_le is null
              where en.canal = 'email' and en.fournisseur = 'brevo' and en.code_erreur = 'ADRESSE_BLOQUEE'
                and en.blocage_cause is null and en.blocage_requete is null
                and en.envoye_le >= now() - interval '30 days'
                and en.maj_le <= now() - interval '5 minutes'
              order by en.envoye_le desc
              limit v_lot
              for update of en skip locked loop
      if position('@' in e.email) = 0 then
        update public.notification_envois set blocage_cause = 'inconnue', maj_le = now() where id = e.id;
        v_inconnues := v_inconnues + 1;
        continue;
      end if;
      select net.http_get(
        url := 'https://api.brevo.com/v3/smtp/statistics/events',
        params := jsonb_build_object('email', e.email, 'days', '90', 'limit', '500', 'sort', 'desc'),
        headers := jsonb_build_object('api-key', v_cle, 'Accept', 'application/json')
      ) into v_requete;
      update public.notification_envois set blocage_requete = v_requete, maj_le = now() where id = e.id;
      v_demandes := v_demandes + 1;
    end loop;
  end if;

  return jsonb_build_object('reponses_lues', v_lues, 'causes_trouvees', v_trouvees,
                            'causes_inconnues', v_inconnues, 'demandes', v_demandes);
end;
$$;


-- 4. envois_colis : la cause du blocage et sa date en plus ------------------------------
-- Recopie de supabase-notifications.sql, deux clés de plus (blocage_cause, blocage_le).
create or replace function public.envois_colis(p_colis uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('shipments.view');
  return coalesce((select jsonb_agg(jsonb_build_object(
            'notification_id', n.id, 'type', n.type, 'cree_le', n.envoye_le, 'canal', en.canal,
            'statut', en.statut, 'code_erreur', en.code_erreur, 'tentative', en.tentative,
            'blocage_cause', en.blocage_cause, 'blocage_le', en.blocage_le)
            order by n.envoye_le desc, en.id)
          from public.notifications n join public.notification_envois en on en.notification_id = n.id
         where n.colis_id = p_colis and n.canal = 'app'), '[]'::jsonb);
end;
$$;


-- 5. Droits --------------------------------------------------------------------------
revoke execute on function public.lire_causes_blocages(integer) from public, anon, authenticated;
revoke execute on function public.envois_colis(uuid) from public, anon;
grant execute on function public.envois_colis(uuid) to authenticated;


-- 6. La tâche planifiée ------------------------------------------------------------------
-- Toutes les 5 minutes, deux minutes après celle du suivi des e-mails
-- (goship-suivi-courriels), qui pose le code ADRESSE_BLOQUEE. Sans pg_cron, rien ne
-- se perd : le tableau de bord garde la phrase « bloquée par Brevo ».
do $cron$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('goship-causes-blocages', '4-59/5 * * * *', 'select public.lire_causes_blocages()');
  else
    raise notice 'pg_cron absent : la cause des blocages ne sera pas lue tant qu''il n''est pas activé.';
  end if;
end
$cron$;


-- 7. Contrôle ----------------------------------------------------------------------------
-- colonnes : 3 ; fonction : 1 ; ouverte_aux_visiteurs : false ; envois_colis_a_jour : true ;
-- tache : 1 (0 si pg_cron n'est pas activé : voir la partie 6).
select (select count(*) from information_schema.columns
         where table_schema = 'public' and table_name = 'notification_envois'
           and column_name in ('blocage_requete', 'blocage_cause', 'blocage_le')) as colonnes,
       (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'lire_causes_blocages') as fonction,
       has_function_privilege('anon', 'public.lire_causes_blocages(integer)', 'execute')
         or has_function_privilege('authenticated', 'public.lire_causes_blocages(integer)', 'execute') as ouverte_aux_visiteurs,
       (select position('blocage_cause' in prosrc) > 0 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'envois_colis') as envois_colis_a_jour,
       case when to_regclass('cron.job') is null then 0
            else (xpath('/row/n/text()', query_to_xml(
                    'select count(*) as n from cron.job where jobname = ''goship-causes-blocages''', false, true, '')))[1]::text::integer
       end as tache;
