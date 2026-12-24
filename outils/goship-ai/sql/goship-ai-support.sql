-- =============================================================================
-- GoShip AI — Phase 7, incrément 1 : la file de l'équipe pour les demandes d'aide
-- humaine (16/12/2026)
--
-- ⚠ CANDIDAT DE DÉVELOPPEMENT. Autorisation du propriétaire du 16/12/2026 :
-- « Finir la Phase 6 (incréments 3 et 4), puis la Phase 7 si tout est bon »,
-- dans le même périmètre : CI, bases JETABLES et mode démo ; aucun fournisseur,
-- aucun envoi réel. Ce fichier n'est PAS dans outils/migrations.txt et ne
-- s'exécute ni sur le projet d'essai E, ni en préproduction, ni en production
-- sans une autorisation écrite qui nomme l'environnement. Le banc
-- outils/essais-services/essai-goship-ai-support.py l'installe sur une base
-- PostgreSQL jetable, après toute la chaîne et goship-ai-client.sql (Phase 5).
-- Document : docs/goship-ai/GOSHIP-AI-SUPPORT-WORKFLOW.md.
--
-- La Phase 5 enregistre la demande d'un client (« Parler à une personne ») :
-- support_dossiers, statut « ouvert », et personne n'est prévenu. Ce fichier
-- donne à l'équipe de quoi la traiter, SANS RIEN RÉÉCRIRE de la Phase 5 :
--   - une file (support_file) et la fiche d'un dossier (support_fiche) ;
--   - une seule porte d'écriture, support_changer : prendre, résoudre, fermer,
--     rouvrir, changer la priorité, affecter à un collègue, noter (note interne) ;
--   - support_interventions : chaque geste de l'équipe, immuable, avec son
--     auteur ; les changements de statut vont aussi dans l'historique de la
--     Phase 5 (celui que le client lit).
--
-- STATUT HONNÊTE (cahier, objectif F ; critère de la Phase 7) : « pris en
-- charge » n'est posé que par une PERSONNE de l'équipe, connectée, qui prend le
-- dossier pour elle-même. Affecter un dossier ne le prend pas : le collègue le
-- prend lui-même. L'assistant (goship_assistant) n'a aucun droit ici : il ne peut
-- ni lire la file ni changer un dossier ; il lit le statut par ses outils de la
-- Phase 5 et le rend tel quel.
--
-- LES PORTES (décision P7-D1 du propriétaire du 24/12/2026) : support_droit() lit
-- les permissions de la file, ajoutées à permissions_du_role (supabase.sql et ses
-- recopies, assets/js/api.js pour la démonstration) :
--   voir la file, prendre, noter, résoudre → support.view (employé, gérant,
--                                            administration) ;
--   fermer, rouvrir, priorité, affecter    → support.manage (gérant, administration).
-- Les mêmes rôles qu'avant (portes provisoires sur clients.view / clients.edit,
-- jusqu'au 24/12/2026). Les deux passent par peut() : double authentification
-- comprise. Aucune règle ne teste un nom de rôle. Une personne de l'équipe ne
-- traite jamais un dossier ouvert à son propre nom. Le fichier refuse de
-- s'installer sur une base dont la matrice ne connaît pas encore ces permissions :
-- sinon la file serait fermée à toute l'équipe sans le dire.
--
-- Ce que ce fichier ne fait PAS (incréments suivants, décisions) : prévenir
-- l'équipe ou le client (notifications : audit du Centre de communication
-- d'abord ; aucun envoi), priorité automatique par motif (règle métier :
-- décision), écran du tableau de bord.
--
-- Rejouable : create … if not exists, add column if not exists, create or
-- replace, aucune suppression de donnée. Relancer goship-ai-client.sql ne lui
-- retire rien.
--
-- Contenu :
--    1. garde
--    2. colonnes de suivi et interventions (fermées, immuables)
--    3. les portes
--    4. la file et la fiche (lecture)
--    5. changer un dossier (la seule écriture)
--    6. les droits
--    7. contrôle
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Garde : la chaîne et la Phase 5
-- -----------------------------------------------------------------------------
do $garde$
begin
  if to_regclass('public.support_dossiers') is null
     or to_regclass('public.support_dossiers_historique') is null
     or to_regprocedure('public.peut(text, uuid)') is null
     or to_regprocedure('public.permissions_du_role(text)') is null
     or to_regprocedure('public.erreur_metier(text, text)') is null
     or to_regprocedure('public.auditer(text, text, text, jsonb, jsonb)') is null then
    raise exception 'Base incomplète : la chaîne de migrations et goship-ai-client.sql (Phase 5) d''abord.';
  end if;
  -- P7-D1 : les permissions de la file doivent exister dans la matrice
  if not ('support.view' = any (public.permissions_du_role('admin'))
          and 'support.manage' = any (public.permissions_du_role('admin'))) then
    raise exception 'Matrice des permissions sans support.view / support.manage : installez d''abord la version de permissions_du_role qui les porte (supabase.sql et ses recopies).';
  end if;
end
$garde$;


-- -----------------------------------------------------------------------------
-- 2. Colonnes de suivi et interventions
-- -----------------------------------------------------------------------------
-- Qui a le dossier, et quand il a été pris, résolu, fermé. La garde de la Phase 5
-- (support_dossier_garde) laisse ces colonnes changer ; le texte et le demandeur, jamais.
alter table public.support_dossiers add column if not exists assigne_a uuid;
alter table public.support_dossiers add column if not exists pris_le timestamptz;
alter table public.support_dossiers add column if not exists resolu_le timestamptz;
alter table public.support_dossiers add column if not exists ferme_le timestamptz;
create index if not exists support_dossiers_file_idx
  on public.support_dossiers (statut, priorite, cree_le);

-- Chaque geste de l'équipe. La note est INTERNE : jamais rendue au client ni à l'assistant.
create table if not exists public.support_interventions (
  id          bigint generated always as identity primary key,
  dossier_id  uuid not null references public.support_dossiers (id) on delete cascade,
  action      text not null check (action in ('prise', 'statut', 'priorite', 'affectation', 'note')),
  de          text check (length(de) <= 60),
  vers        text check (length(vers) <= 60),
  note        text check (length(note) between 5 and 2000),
  auteur_id   uuid not null,
  survenu_le  timestamptz not null default now()
);
create index if not exists support_interventions_idx on public.support_interventions (dossier_id, id);

do $fermer$
declare
  s text;
begin
  alter table public.support_interventions enable row level security;
  revoke all on table public.support_interventions
    from public, anon, authenticated, service_role, goship_assistant, goship_assistant_visiteur;
  s := pg_get_serial_sequence('public.support_interventions', 'id');
  execute format('revoke all on sequence %s from public, anon, authenticated, service_role, goship_assistant, '
                 'goship_assistant_visiteur', s);
end
$fermer$;

-- Une intervention ne se réécrit pas (elle part seulement avec le dossier, donc avec le compte).
create or replace function public.support_intervention_immuable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.erreur_metier('SUPPORT_RECORD_LOCKED', 'Une intervention ne se modifie pas.');
  return null;
end;
$$;
drop trigger if exists support_intervention_immuable on public.support_interventions;
create trigger support_intervention_immuable
  before update on public.support_interventions
  for each row execute function public.support_intervention_immuable();


-- -----------------------------------------------------------------------------
-- 3. Les portes (décision P7-D1 du 24/12/2026 : support.view, support.manage)
-- -----------------------------------------------------------------------------
create or replace function public.support_droit(p_action text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_action in ('voir', 'prendre', 'noter', 'resoudre') then public.peut('support.view')
    when p_action in ('fermer', 'rouvrir', 'priorite', 'affecter') then public.peut('support.manage')
    else false end
$$;

create or replace function public.support_exiger(p_action text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.support_droit(p_action) then
    perform public.erreur_metier('PERMISSION_DENIED', 'La file des demandes d''aide est réservée à l''équipe.');
  end if;
end;
$$;

-- Le nom affichable d'un compte (jamais son e-mail ni son téléphone dans la file).
create or replace function public.support_nom(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when p_id is null then null
              else (select jsonb_build_object('id', c.id, 'nom', nullif(c.nom_complet, ''), 'code', c.code)
                      from public.clients c where c.id = p_id) end
$$;

create or replace function public.support_ligne(d public.support_dossiers)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'numero', d.numero, 'motif', d.motif, 'priorite', d.priorite, 'statut', d.statut,
    'contexte', d.contexte, 'langue', d.langue,
    'resume', d.resume,
    'reference', case when d.reference_type is not null
                      then jsonb_build_object('type', d.reference_type, 'numero', d.reference_numero) end,
    'demandeur', public.support_nom(d.demandeur_id),
    'assigne_a', public.support_nom(d.assigne_a),
    'cree_le', d.cree_le, 'maj_le', d.maj_le, 'pris_le', d.pris_le, 'resolu_le', d.resolu_le,
    'ferme_le', d.ferme_le,
    'attente_heures', case when d.statut = 'ouvert'
                           then floor(extract(epoch from now() - d.cree_le) / 3600)::integer end)
$$;


-- -----------------------------------------------------------------------------
-- 4. La file et la fiche (lecture seule)
-- -----------------------------------------------------------------------------
-- p_filtres : { statut: 'actifs' (ouvert + pris_en_charge, par défaut) | 'ouvert' |
-- 'pris_en_charge' | 'resolu' | 'ferme' | 'tous', priorite, motif, assigne: 'moi' | 'personne' }.
-- Ordre : priorité haute d'abord, puis le plus ancien. 50 par page.
create or replace function public.support_file(p_filtres jsonb default '{}'::jsonb, p_page integer default 1)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_statut text := coalesce(p_filtres ->> 'statut', 'actifs');
  v_priorite text := p_filtres ->> 'priorite';
  v_motif text := p_filtres ->> 'motif';
  v_assigne text := p_filtres ->> 'assigne';
  v_page integer := coalesce(p_page, 1);
  v_moi uuid := auth.uid();
begin
  perform public.support_exiger('voir');
  if p_filtres is null or jsonb_typeof(p_filtres) <> 'object'
     or exists (select 1 from jsonb_object_keys(p_filtres) k where k not in ('statut', 'priorite', 'motif', 'assigne'))
     or v_statut not in ('actifs', 'ouvert', 'pris_en_charge', 'resolu', 'ferme', 'tous')
     or (v_priorite is not null and v_priorite not in ('normale', 'haute'))
     or (v_motif is not null and v_motif not in ('colis', 'livraison', 'facture', 'paiement', 'compte',
                                                 'pre_alerte', 'reclamation', 'autre'))
     or (v_assigne is not null and v_assigne not in ('moi', 'personne'))
     or v_page not between 1 and 1000 then
    perform public.erreur_metier('INVALID_FILTER', 'Filtres : statut, priorite, motif, assigne ; page 1 à 1000.');
  end if;
  return (
    with choisis as (
      select d.* from public.support_dossiers d
       where (v_statut = 'tous' or (v_statut = 'actifs' and d.statut in ('ouvert', 'pris_en_charge'))
              or d.statut = v_statut)
         and (v_priorite is null or d.priorite = v_priorite)
         and (v_motif is null or d.motif = v_motif)
         and (v_assigne is null or (v_assigne = 'moi' and d.assigne_a = v_moi)
              or (v_assigne = 'personne' and d.assigne_a is null))
    )
    select jsonb_build_object(
      'compteurs', (select jsonb_build_object(
                      'ouvert', count(*) filter (where statut = 'ouvert'),
                      'pris_en_charge', count(*) filter (where statut = 'pris_en_charge'),
                      'resolu', count(*) filter (where statut = 'resolu'),
                      'ferme', count(*) filter (where statut = 'ferme'),
                      'haute_actifs', count(*) filter (where priorite = 'haute'
                                                         and statut in ('ouvert', 'pris_en_charge')),
                      'non_assignes', count(*) filter (where assigne_a is null and statut in ('ouvert', 'pris_en_charge')),
                      'a_moi', count(*) filter (where assigne_a = v_moi and statut in ('ouvert', 'pris_en_charge')))
                      from public.support_dossiers),
      'total', (select count(*) from choisis),
      'page', v_page,
      'dossiers', coalesce((select jsonb_agg(public.support_ligne(x) order by (x.priorite = 'haute') desc,
                                                                            x.cree_le, x.numero)
                              from (select * from choisis order by (priorite = 'haute') desc, cree_le, numero
                                     limit 50 offset (v_page - 1) * 50) x), '[]'::jsonb),
      'lu_le', now()));
end;
$$;

-- La fiche : le dossier, son historique (celui que voit le client), les interventions de
-- l'équipe (notes internes comprises) et la conversation où la demande est née (20 derniers
-- messages) : le contexte dont l'équipe a besoin, rien de plus.
create or replace function public.support_fiche(p_numero text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  d public.support_dossiers;
begin
  perform public.support_exiger('voir');
  select * into d from public.support_dossiers where numero = upper(btrim(coalesce(p_numero, '')));
  if d.id is null then
    perform public.erreur_metier('SUPPORT_NOT_FOUND', 'Demande d''aide introuvable.');
  end if;
  return public.support_ligne(d) || jsonb_build_object(
    'historique', coalesce((select jsonb_agg(jsonb_build_object('evenement', h.evenement, 'statut', h.statut,
                                                                'auteur', public.support_nom(h.auteur_id),
                                                                'survenu_le', h.survenu_le) order by h.id)
                              from public.support_dossiers_historique h where h.dossier_id = d.id), '[]'::jsonb),
    'interventions', coalesce((select jsonb_agg(jsonb_build_object('action', i.action, 'de', i.de, 'vers', i.vers,
                                                                   'note', i.note, 'auteur', public.support_nom(i.auteur_id),
                                                                   'survenu_le', i.survenu_le) order by i.id)
                                 from public.support_interventions i where i.dossier_id = d.id), '[]'::jsonb),
    'conversation', case when d.conversation_id is null or to_regclass('public.assistant_messages') is null then null
                         else (select coalesce(jsonb_agg(jsonb_build_object('role', m.role, 'contenu', left(m.contenu, 2000),
                                                                            'cree_le', m.cree_le) order by m.id), '[]'::jsonb)
                                 from (select * from public.assistant_messages
                                        where conversation_id = d.conversation_id order by id desc limit 20) m) end,
    'actions', (select coalesce(jsonb_agg(a), '[]'::jsonb) from unnest(array[
                  case when d.statut = 'ouvert' and (d.assigne_a is null or d.assigne_a = auth.uid()) then 'prendre' end,
                  case when d.statut = 'pris_en_charge' then 'resoudre' end,
                  case when d.statut <> 'ferme' and public.support_droit('fermer') then 'fermer' end,
                  case when d.statut in ('resolu', 'ferme') and public.support_droit('rouvrir') then 'rouvrir' end,
                  case when d.statut <> 'ferme' and public.support_droit('priorite') then 'priorite' end,
                  case when d.statut in ('ouvert', 'pris_en_charge') and public.support_droit('affecter') then 'affecter' end,
                  'noter']) a where a is not null),
    'lu_le', now());
end;
$$;


-- -----------------------------------------------------------------------------
-- 5. Changer un dossier : la seule écriture de l'équipe
-- -----------------------------------------------------------------------------
--   prendre  : ouvert → pris_en_charge, pour SOI (jamais pour un autre) ; rejoué par la même
--              personne : le même dossier (« deja ») ; affecté à un autre : ALREADY_ASSIGNED.
--   resoudre : pris_en_charge → resolu ; la personne qui l'a, ou un gérant ; motif.
--   fermer   : ouvert, pris_en_charge, resolu → ferme ; motif.
--   rouvrir  : resolu, ferme → ouvert (plus personne ne l'a) ; motif.
--   priorite : normale ↔ haute (p_valeur) ; motif.
--   affecter : p_valeur = l'identifiant d'un collègue qui peut voir la file ; le statut ne change
--              pas (le collègue le prend lui-même) ; motif.
--   noter    : une note interne (p_motif, 5 à 2 000 signes) ; jamais montrée au client.
-- Le motif ne va jamais dans le journal d'audit (il peut citer le client) : seulement dans les
-- interventions, lues par l'équipe.
create or replace function public.support_changer(p_numero text, p_action text, p_motif text default null,
                                                  p_valeur text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  d public.support_dossiers;
  v_moi uuid := auth.uid();
  v_motif text := nullif(btrim(coalesce(p_motif, '')), '');
  v_avant text;
  v_cible uuid;
  v_deja boolean := false;
begin
  if p_action is null or p_action not in ('prendre', 'resoudre', 'fermer', 'rouvrir', 'priorite', 'affecter', 'noter') then
    perform public.erreur_metier('INVALID_TRANSITION', 'Action : prendre, resoudre, fermer, rouvrir, priorite, affecter, noter.');
  end if;
  perform public.support_exiger(p_action);
  select * into d from public.support_dossiers where numero = upper(btrim(coalesce(p_numero, ''))) for update;
  if d.id is null then
    perform public.erreur_metier('SUPPORT_NOT_FOUND', 'Demande d''aide introuvable.');
  end if;
  if d.demandeur_id = v_moi then
    perform public.erreur_metier('PERMISSION_DENIED', 'Une demande à votre nom se traite par un collègue.');
  end if;
  if p_action <> 'prendre' and (v_motif is null or length(v_motif) < 5 or length(v_motif) > 2000) then
    perform public.erreur_metier('REASON_REQUIRED', 'Motif ou note : 5 à 2 000 signes.');
  end if;
  v_avant := d.statut;

  if p_action = 'prendre' then
    if d.statut = 'pris_en_charge' and d.assigne_a = v_moi then
      v_deja := true;
    elsif d.statut <> 'ouvert' then
      perform public.erreur_metier('INVALID_TRANSITION', 'Seule une demande ouverte se prend.');
    elsif d.assigne_a is not null and d.assigne_a <> v_moi then
      perform public.erreur_metier('ALREADY_ASSIGNED', 'Cette demande est confiée à un collègue.');
    else
      update public.support_dossiers set statut = 'pris_en_charge', assigne_a = v_moi, pris_le = now(), maj_le = now()
       where id = d.id returning * into d;
      insert into public.support_interventions (dossier_id, action, de, vers, auteur_id)
      values (d.id, 'prise', v_avant, d.statut, v_moi);
      insert into public.support_dossiers_historique (dossier_id, evenement, statut, auteur_id)
      values (d.id, 'statut', d.statut, v_moi);
    end if;
  elsif p_action = 'resoudre' then
    if d.statut <> 'pris_en_charge' then
      perform public.erreur_metier('INVALID_TRANSITION', 'Seule une demande prise en charge se résout.');
    end if;
    if d.assigne_a is distinct from v_moi and not public.support_droit('affecter') then
      perform public.erreur_metier('PERMISSION_DENIED', 'Seule la personne qui a la demande la résout.');
    end if;
    update public.support_dossiers set statut = 'resolu', resolu_le = now(), maj_le = now()
     where id = d.id returning * into d;
  elsif p_action = 'fermer' then
    if d.statut = 'ferme' then
      perform public.erreur_metier('INVALID_TRANSITION', 'Cette demande est déjà fermée.');
    end if;
    update public.support_dossiers set statut = 'ferme', ferme_le = now(), maj_le = now()
     where id = d.id returning * into d;
  elsif p_action = 'rouvrir' then
    if d.statut not in ('resolu', 'ferme') then
      perform public.erreur_metier('INVALID_TRANSITION', 'Seule une demande résolue ou fermée se rouvre.');
    end if;
    update public.support_dossiers set statut = 'ouvert', assigne_a = null, pris_le = null, resolu_le = null,
                                       ferme_le = null, maj_le = now()
     where id = d.id returning * into d;
  elsif p_action = 'priorite' then
    if p_valeur is null or p_valeur not in ('normale', 'haute') or p_valeur = d.priorite or d.statut = 'ferme' then
      perform public.erreur_metier('INVALID_TRANSITION', 'Priorité : normale ou haute, différente de l''actuelle, '
                                                         'sur une demande non fermée.');
    end if;
    insert into public.support_interventions (dossier_id, action, de, vers, note, auteur_id)
    values (d.id, 'priorite', d.priorite, p_valeur, v_motif, v_moi);
    update public.support_dossiers set priorite = p_valeur, maj_le = now() where id = d.id returning * into d;
  elsif p_action = 'affecter' then
    begin
      v_cible := p_valeur::uuid;
    exception when others then
      v_cible := null;
    end;
    if d.statut not in ('ouvert', 'pris_en_charge') then
      perform public.erreur_metier('INVALID_TRANSITION', 'Seule une demande ouverte ou prise en charge s''affecte.');
    end if;
    -- Un collègue qui peut voir la file, d'après la liste des permissions de son rôle (jamais un nom de rôle),
    -- et jamais le demandeur lui-même.
    if v_cible is null or v_cible = d.demandeur_id or not exists (
         select 1 from public.clients c
          where c.id = v_cible and 'support.view' = any(public.permissions_du_role(c.role))) then
      perform public.erreur_metier('INVALID_ASSIGNEE', 'Collègue inconnu ou qui ne voit pas la file.');
    end if;
    insert into public.support_interventions (dossier_id, action, de, vers, note, auteur_id)
    values (d.id, 'affectation', d.assigne_a::text, v_cible::text, v_motif, v_moi);
    -- Le statut ne change pas : « pris en charge » reste le geste de la personne elle-même.
    -- Un dossier pris par quelqu'un d'autre et réaffecté repasse « ouvert » pour le nouveau.
    update public.support_dossiers set assigne_a = v_cible,
                                       statut = case when statut = 'pris_en_charge' and v_cible <> assigne_a
                                                     then 'ouvert' else statut end,
                                       pris_le = case when statut = 'pris_en_charge' and v_cible <> assigne_a
                                                      then null else pris_le end,
                                       maj_le = now()
     where id = d.id returning * into d;
  else -- noter
    insert into public.support_interventions (dossier_id, action, note, auteur_id)
    values (d.id, 'note', v_motif, v_moi);
    update public.support_dossiers set maj_le = now() where id = d.id returning * into d;
  end if;

  if not v_deja and d.statut <> v_avant and p_action <> 'prendre' then
    insert into public.support_interventions (dossier_id, action, de, vers, note, auteur_id)
    values (d.id, 'statut', v_avant, d.statut, v_motif, v_moi);
    insert into public.support_dossiers_historique (dossier_id, evenement, statut, auteur_id)
    values (d.id, 'statut', d.statut, v_moi);
  end if;
  if not v_deja then
    perform public.auditer('support.dossier.' || p_action, 'support_dossier', d.numero, null,
                           jsonb_build_object('statut_avant', v_avant, 'statut', d.statut, 'priorite', d.priorite,
                                              'assigne', d.assigne_a is not null));
  end if;
  return public.support_ligne(d) || jsonb_build_object('deja', v_deja);
end;
$$;


-- -----------------------------------------------------------------------------
-- 6. Les droits : tout à personne, puis les trois portes de l'équipe
-- -----------------------------------------------------------------------------
do $droits$
declare
  f text;
  r text;
begin
  foreach f in array array[
    'support_intervention_immuable()', 'support_droit(text)', 'support_exiger(text)', 'support_nom(uuid)',
    'support_ligne(public.support_dossiers)', 'support_file(jsonb, integer)', 'support_fiche(text)',
    'support_changer(text, text, text, text)'] loop
    foreach r in array array['public', 'anon', 'authenticated', 'service_role', 'goship_assistant',
                             'goship_assistant_visiteur'] loop
      if r = 'public' or exists (select 1 from pg_roles where rolname = r) then
        execute format('revoke all on function public.%s from %s', f, r);
      end if;
    end loop;
  end loop;
  grant execute on function public.support_file(jsonb, integer) to authenticated;
  grant execute on function public.support_fiche(text) to authenticated;
  grant execute on function public.support_changer(text, text, text, text) to authenticated;
end
$droits$;


-- -----------------------------------------------------------------------------
-- 7. Contrôle — attendu : 1|1|0|0|3|0|0
--    table | rls | regles | droits_api (table et compteur) | fonctions_equipe |
--    fonctions_ouvertes_aux_visiteurs | fonctions_de_l_assistant
-- -----------------------------------------------------------------------------
select (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
           and relname = 'support_interventions') as tables,
       (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
           and relname = 'support_interventions' and relrowsecurity) as rls,
       (select count(*) from pg_policies where schemaname = 'public' and tablename = 'support_interventions') as regles,
       (select count(*) from pg_class c cross join (values ('anon'), ('authenticated'), ('service_role'),
                                                           ('goship_assistant')) r(role)
         where c.relnamespace = 'public'::regnamespace
           and c.relname in ('support_interventions', 'support_interventions_id_seq')
           and ((c.relkind = 'r' and has_table_privilege(r.role, c.oid, 'select, insert, update, delete, truncate'))
                or (c.relkind = 'S' and has_sequence_privilege(r.role, c.oid, 'usage, select, update'))))
         as droits_api,
       (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
           and p.proname like 'support\_%' and has_function_privilege('authenticated', p.oid, 'execute')) as fonctions_equipe,
       (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
           and p.proname like 'support\_%' and has_function_privilege('anon', p.oid, 'execute'))
         as fonctions_ouvertes_aux_visiteurs,
       (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
           and p.proname like 'support\_%' and has_function_privilege('goship_assistant', p.oid, 'execute'))
         as fonctions_de_l_assistant;
