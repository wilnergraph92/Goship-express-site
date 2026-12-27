-- =============================================================================
-- GoShip AI — Phase 5 : l'assistant des clients (15/12/2026)
--
-- ⚠ CANDIDAT DE DÉVELOPPEMENT. Autorisation du propriétaire du 15/12/2026 :
-- « si tout est bon passer à la phase suivante », dans le périmètre des phases
-- précédentes : base jetable et mode démo, sans fournisseur d'IA. Ce fichier
-- n'est PAS dans outils/migrations.txt et ne s'exécute ni en préproduction ni
-- en production. Le banc outils/essais-services/essai-goship-ai-client.py
-- l'installe sur une base PostgreSQL jetable, après toute la chaîne et les
-- fichiers de GoShip AI (noyau, connaissances, données, formation). Installé
-- aussi sur le projet d'essai E le 16/12/2026, sur autorisation écrite du
-- propriétaire (docs/goship-ai/GOSHIP-AI-ESSAIS-PROJET-ESSAI.md, sections 25 et
-- suivantes) ; le canal des visiteurs y reste éteint.
--
-- Ce que le fichier ajoute, sans rien retirer ni réécrire de l'existant :
--   - quatre lectures du client CONNECTÉ, pour l'assistant : ses colis, ses
--     factures, ses demandes d'aide, et le suivi public d'un numéro (ce dernier
--     aussi pour les visiteurs). Aucune ne prend d'identifiant de client : la
--     base lit auth.uid(). Chacune pose la transaction en lecture seule ;
--   - les dossiers de support (support_dossiers, fermée, et son historique
--     immuable) ; une seule porte d'écriture, assistant_demander_dossier, pour
--     le client connecté : idempotente, plafonnée, référence vérifiée comme
--     appartenant au client. Le visiteur n'en ouvre pas (aucune identité
--     vérifiée pour le recontacter) : l'assistant l'invite à se connecter ou à
--     écrire à GoShip ;
--   - mes_dossiers_support() pour « Mon compte » (le compte connecté, les siens).
--
-- STATUT HONNÊTE (cahier, objectif F) : un dossier naît « ouvert ». Aucune
-- fonction de ce fichier ne le fait passer à « pris_en_charge » : seule une
-- personne de l'équipe le fera, par la file de la Phase 7. L'assistant ne dit
-- « un membre de l'équipe a pris votre demande » que si ce statut est lu.
--
-- Ce que le fichier NE fait PAS (Phase 7) : la file de l'équipe, les priorités
-- et le routage, la notification de l'équipe. Les permissions support.* du
-- cahier demandent de toucher permissions_du_role et ses recopies : décision du
-- propriétaire, non prise ici.
--
-- Rejouable : create … if not exists, create or replace, aucune suppression de
-- donnée (hormis l'effacement avec le compte, comme les conversations).
--
-- Contenu :
--    1. garde
--    2. les dossiers (tables fermées)
--    3. aides internes
--    4. les lectures du client (goship_assistant)
--    5. le suivi public (goship_assistant et goship_assistant_visiteur)
--    6. la demande de dossier (goship_assistant)
--    7. « Mon compte » : mes_dossiers_support
--    8. l'effacement avec le compte
--    9. les droits
--   10. contrôle
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Garde
-- -----------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.assistant_exiger(text)') is null
     or to_regprocedure('public.assistant_moi()') is null
     or to_regprocedure('public.assistant_lecture_seule()') is null
     or to_regprocedure('public.assistant_d_reponse(text, text, text, jsonb, jsonb, jsonb, jsonb, jsonb)') is null
     or to_regprocedure('public.assistant_d_texte(text)') is null
     or to_regprocedure('public.mes_factures()') is null
     or to_regprocedure('public.mon_resume()') is null
     or to_regprocedure('public.suivre_colis(text)') is null
     or not exists (select 1 from pg_roles where rolname = 'goship_assistant_visiteur') then
    raise exception 'GoShip AI incomplet : exécutez d''abord goship-ai-noyau.sql (Phase 5), goship-ai-connaissances.sql et goship-ai-donnees.sql.';
  end if;
end;
$garde$;


-- -----------------------------------------------------------------------------
-- 2. Les dossiers de support (fermés : RLS sans règle, aucun droit d'API)
-- -----------------------------------------------------------------------------
create sequence if not exists public.support_dossiers_numero_seq;

create table if not exists public.support_dossiers (
  id                uuid primary key default gen_random_uuid(),
  numero            text not null unique
                    default 'AS-' || lpad(nextval('public.support_dossiers_numero_seq')::text, 6, '0'),
  -- Le compte qui demande. Aucune clé étrangère (comme les conversations) :
  -- l'effacement avec le compte est un déclencheur (§8).
  demandeur_id      uuid not null,
  contexte          text not null default 'client' check (contexte in ('client', 'equipe')),
  conversation_id   uuid,
  motif             text not null check (motif in ('colis', 'livraison', 'facture', 'paiement', 'compte',
                                                   'pre_alerte', 'reclamation', 'autre')),
  -- Les priorités et le routage sont la Phase 7 : tout naît « normale ».
  priorite          text not null default 'normale' check (priorite in ('normale', 'haute')),
  resume            text not null check (length(resume) between 5 and 1000),
  reference_type    text check (reference_type in ('colis', 'facture')),
  reference_id      uuid,
  reference_numero  text check (length(reference_numero) <= 60),
  langue            text check (langue in ('fr', 'en', 'es', 'ht')),
  statut            text not null default 'ouvert'
                    check (statut in ('ouvert', 'pris_en_charge', 'resolu', 'ferme')),
  cle               text check (cle ~ '^[A-Za-z0-9_-]{8,80}$'),
  cree_le           timestamptz not null default now(),
  maj_le            timestamptz not null default now(),
  check ((reference_type is null) = (reference_id is null))
);
create unique index if not exists support_dossiers_cle_idx
  on public.support_dossiers (demandeur_id, cle) where cle is not null;
create index if not exists support_dossiers_demandeur_idx
  on public.support_dossiers (demandeur_id, cree_le desc);
comment on table public.support_dossiers is
  'GoShip AI (Phase 5, candidat) : demandes d''aide humaine. Écrites seulement par assistant_demander_dossier ; statut ouvert à la création, changé par l''équipe en Phase 7.';

-- L'historique : chaque étape d'un dossier, jamais réécrite.
create table if not exists public.support_dossiers_historique (
  id            bigint generated always as identity primary key,
  dossier_id    uuid not null references public.support_dossiers (id) on delete cascade,
  evenement     text not null check (evenement in ('creation', 'statut', 'note')),
  statut        text check (statut in ('ouvert', 'pris_en_charge', 'resolu', 'ferme')),
  auteur_id     uuid,
  survenu_le    timestamptz not null default now()
);
create index if not exists support_dossiers_historique_idx
  on public.support_dossiers_historique (dossier_id, id);

do $fermer$
declare
  t text;
  s text;
begin
  foreach t in array array['support_dossiers', 'support_dossiers_historique'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated, service_role, goship_assistant, goship_assistant_visiteur', t);
    s := pg_get_serial_sequence(format('public.%I', t), 'id');
    if s is not null then
      execute format('revoke all on sequence %s from public, anon, authenticated, service_role, goship_assistant, goship_assistant_visiteur', s);
    end if;
  end loop;
  revoke all on sequence public.support_dossiers_numero_seq
    from public, anon, authenticated, service_role, goship_assistant, goship_assistant_visiteur;
end
$fermer$;

-- Un dossier ne change que de statut (Phase 7) ; son demandeur, son texte, sa
-- référence et son numéro restent ceux de la demande. L'historique ne se réécrit pas.
create or replace function public.support_dossier_garde()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id <> old.id or new.numero <> old.numero or new.demandeur_id <> old.demandeur_id
     or new.contexte <> old.contexte or new.motif <> old.motif or new.resume <> old.resume
     or new.reference_type is distinct from old.reference_type
     or new.reference_id is distinct from old.reference_id
     or new.reference_numero is distinct from old.reference_numero
     or new.conversation_id is distinct from old.conversation_id
     or new.cle is distinct from old.cle or new.cree_le <> old.cree_le then
    perform public.erreur_metier('SUPPORT_RECORD_LOCKED', 'Une demande d''aide ne se réécrit pas.');
  end if;
  return new;
end;
$$;
drop trigger if exists support_dossier_garde on public.support_dossiers;
create trigger support_dossier_garde
  before update on public.support_dossiers
  for each row execute function public.support_dossier_garde();

create or replace function public.support_historique_immuable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.erreur_metier('SUPPORT_RECORD_LOCKED', 'L''historique d''une demande d''aide ne se modifie pas.');
  return null;
end;
$$;
drop trigger if exists support_historique_immuable on public.support_dossiers_historique;
create trigger support_historique_immuable
  before update on public.support_dossiers_historique
  for each row execute function public.support_historique_immuable();


-- -----------------------------------------------------------------------------
-- 3. Aides internes (ouvertes à personne)
-- -----------------------------------------------------------------------------

-- L'entrée commune des lectures du client : lecture seule d'abord, puis le
-- contexte « client » (jamais un visiteur, jamais l'équipe : l'équipe a ses
-- propres lectures, qui ne sont pas celles d'un compte), puis la permission
-- « :own » du compte, double authentification comprise par peut().
create or replace function public.assistant_c_exiger(p_contexte text, p_permission text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform public.assistant_lecture_seule();
  perform public.assistant_exiger(p_contexte);
  if p_contexte <> 'client' then
    perform public.erreur_metier('TOOL_NOT_ALLOWED', 'Outil réservé à l''assistant des clients connectés.');
  end if;
  if not public.peut(p_permission, auth.uid()) then
    perform public.erreur_metier('PERMISSION_DENIED', 'Ce compte ne donne pas accès à ces données.');
  end if;
end;
$$;

-- Une demande d'aide, telle que la voient le client et l'assistant. Le statut
-- est celui de la base ; pris_en_charge n'est vrai que s'il est lu.
create or replace function public.support_dossier_json(d public.support_dossiers)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'numero', d.numero,
    'motif', d.motif,
    'statut', d.statut,
    'pris_en_charge', d.statut = 'pris_en_charge',
    'resume', d.resume,
    'reference', case when d.reference_type is not null
                      then jsonb_build_object('type', d.reference_type, 'numero', d.reference_numero) end,
    'cree_le', d.cree_le,
    'maj_le', d.maj_le)
$$;


-- -----------------------------------------------------------------------------
-- 4. Les lectures du client (goship_assistant ; contexte client seulement)
-- -----------------------------------------------------------------------------

-- 4.1 Ses colis : le résumé de « Mon compte » (mon_resume, partie colis) et ses
-- derniers colis. Aucun identifiant de client en paramètre.
create or replace function public.assistant_mes_colis(p_contexte text, p_etat text default 'en_cours',
                                                      p_limite integer default 10)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_etat text := lower(btrim(coalesce(p_etat, 'en_cours')));
  v_liste jsonb;
begin
  perform public.assistant_c_exiger(p_contexte, 'shipments.view');
  if v_etat not in ('en_cours', 'livres', 'tous') then
    perform public.erreur_metier('INVALID_FILTER', 'État : en_cours, livres ou tous.');
  end if;
  if p_limite is null or p_limite not between 1 and 20 then
    perform public.erreur_metier('INVALID_LIMIT', 'Entre 1 et 20 colis.');
  end if;
  select coalesce(jsonb_agg(l.j order by l.maj_le desc), '[]'::jsonb) into v_liste
    from (select c.maj_le, jsonb_build_object(
                   'numero', c.numero, 'statut', c.statut, 'service', c.service,
                   'pays_destination', c.pays_destination, 'destination', public.assistant_d_texte(c.destination),
                   'lieu', public.assistant_d_texte(c.lieu), 'note', public.assistant_d_texte(nullif(c.note, '')),
                   'expediteur', public.assistant_d_texte(nullif(c.expediteur, '')),
                   'recu_le', c.recu_le, 'maj_le', c.maj_le) as j
            from public.colis c
           where c.client_id = auth.uid()
             and (v_etat = 'tous' or (v_etat = 'livres') = (c.statut = 'livre'))
           order by c.maj_le desc
           limit p_limite) l;
  return public.assistant_d_reponse('mes_colis', 'mon_resume et colis (les siens)', 'shipments.view:own', null,
           jsonb_build_object('etat', v_etat),
           jsonb_build_object('resume', public.mon_resume() -> 'colis', 'colis', v_liste),
           jsonb_build_array(format('%s colis au plus, les plus récents d''abord', p_limite)));
end;
$$;

-- 4.2 Ses factures : mes_factures (supabase-balance-devise.sql), sans le lien de
-- paiement ni la note (le client les a dans « Mon compte ») ; montants de la base.
create or replace function public.assistant_mes_factures(p_contexte text, p_etat text default 'ouvertes',
                                                         p_limite integer default 10)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_etat text := lower(btrim(coalesce(p_etat, 'ouvertes')));
  v_liste jsonb;
begin
  perform public.assistant_c_exiger(p_contexte, 'invoices.view');
  if v_etat not in ('ouvertes', 'toutes') then
    perform public.erreur_metier('INVALID_FILTER', 'État : ouvertes ou toutes.');
  end if;
  if p_limite is null or p_limite not between 1 and 20 then
    perform public.erreur_metier('INVALID_LIMIT', 'Entre 1 et 20 factures.');
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'numero', f ->> 'numero', 'montant_usd', f -> 'montant_usd', 'paye_usd', f -> 'paye_usd',
           'solde_usd', f -> 'solde_usd', 'etat', f -> 'etat', 'statut', f -> 'statut',
           'echeance_le', f -> 'echeance_le', 'cree_le', f -> 'cree_le', 'payee_le', f -> 'payee_le',
           'devise_paiement', f -> 'devise_paiement', 'taux_paiement', f -> 'taux_paiement',
           'colis', (select coalesce(jsonb_agg(l -> 'colis'), '[]'::jsonb)
                       from jsonb_array_elements(coalesce(f -> 'lignes', '[]'::jsonb)) l
                      where l ->> 'colis' is not null))
           order by f ->> 'cree_le' desc), '[]'::jsonb)
    into v_liste
    from (select f from jsonb_array_elements(public.mes_factures()) f
           where f ->> 'statut' <> 'annulee'
             and (v_etat = 'toutes' or coalesce((f ->> 'solde_usd')::numeric, 0) > 0)
           order by f ->> 'cree_le' desc
           limit p_limite) x;
  return public.assistant_d_reponse('mes_factures', 'mes_factures (les siennes)', 'invoices.view:own', null,
           jsonb_build_object('etat', v_etat), jsonb_build_object('factures', v_liste),
           jsonb_build_array(format('%s factures au plus, annulées exclues', p_limite)),
           jsonb_build_array('lien de paiement et note : dans Mon compte'));
end;
$$;

-- 4.3 Ses demandes d'aide (dossiers) et leur statut lu dans la base.
create or replace function public.assistant_mes_dossiers(p_contexte text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_liste jsonb;
begin
  perform public.assistant_c_exiger(p_contexte, 'clients.view');
  select coalesce(jsonb_agg(public.support_dossier_json(d) order by d.cree_le desc), '[]'::jsonb) into v_liste
    from (select * from public.support_dossiers
           where demandeur_id = auth.uid() and contexte = 'client'
           order by cree_le desc limit 10) d;
  return public.assistant_d_reponse('mes_dossiers', 'support_dossiers (les siens)', 'clients.view:own', null,
           '{}'::jsonb, jsonb_build_object('dossiers', v_liste),
           jsonb_build_array('10 demandes au plus, les plus récentes d''abord'),
           '[]'::jsonb);
end;
$$;


-- -----------------------------------------------------------------------------
-- 5. Le suivi public d'un numéro (visiteur et client) : la même lecture que la
--    page de suivi du site (suivre_colis), ni plus ni moins.
-- -----------------------------------------------------------------------------
create or replace function public.assistant_suivre_colis(p_contexte text, p_numero text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_numero text := upper(btrim(coalesce(p_numero, '')));
  v jsonb;
begin
  perform public.assistant_lecture_seule();
  perform public.assistant_exiger(p_contexte);
  if p_contexte not in ('client', 'visiteur') then
    perform public.erreur_metier('TOOL_NOT_ALLOWED', 'Outil réservé à l''assistant des clients.');
  end if;
  if v_numero !~ '^[A-Z0-9-]{4,40}$' then
    perform public.erreur_metier('INVALID_TRACKING_NUMBER', 'Numéro de suivi illisible.');
  end if;
  v := public.suivre_colis(v_numero);
  return public.assistant_d_reponse('suivre_colis', 'suivre_colis (la page publique de suivi)', null, null,
           jsonb_build_object('numero', v_numero),
           jsonb_build_object('trouve', v is not null, 'colis', v),
           jsonb_build_array('étapes publiques seulement, comme la page de suivi'), '[]'::jsonb);
end;
$$;


-- -----------------------------------------------------------------------------
-- 6. La demande de dossier (goship_assistant ; client connecté seulement)
--    La seule écriture du canal des clients. Appelée par l'Edge quand le client
--    appuie sur « Parler à une personne » ; le modèle ne l'appelle jamais (aucun
--    outil d'écriture dans son catalogue). Pas en lecture seule, évidemment.
-- -----------------------------------------------------------------------------
create or replace function public.assistant_demander_dossier(p_contexte text, p_conversation uuid, p_motif text,
                                                              p_resume text, p_reference text default null,
                                                              p_langue text default null, p_cle text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_moi uuid := auth.uid();
  v_resume text := btrim(regexp_replace(coalesce(p_resume, ''), '[[:cntrl:]]+', ' ', 'g'));
  v_ref text := upper(btrim(coalesce(p_reference, '')));
  v_type text;
  v_ref_id uuid;
  d public.support_dossiers;
begin
  perform public.assistant_exiger(p_contexte);
  if p_contexte <> 'client' then
    -- L'équipe aura sa propre escalade (Phase 7) ; un visiteur n'atteint pas cette fonction.
    perform public.erreur_metier('ESCALATION_NOT_AVAILABLE', 'Demande d''aide réservée aux clients connectés.');
  end if;
  if not public.peut('clients.view', v_moi) then
    perform public.erreur_metier('PERMISSION_DENIED', 'Ce compte ne peut pas demander d''aide ici.');
  end if;
  if coalesce(p_motif, '') not in ('colis', 'livraison', 'facture', 'paiement', 'compte', 'pre_alerte',
                                   'reclamation', 'autre') then
    perform public.erreur_metier('INVALID_REASON', 'Motif inconnu.');
  end if;
  if length(v_resume) < 5 or length(v_resume) > 1000 then
    perform public.erreur_metier('INVALID_SUMMARY', 'Décrivez votre demande (5 à 1 000 caractères).');
  end if;
  if p_langue is not null and p_langue not in ('fr', 'en', 'es', 'ht') then
    perform public.erreur_metier('INVALID_LANGUAGE', 'Langue inconnue : fr, en, es ou ht.');
  end if;
  if p_cle is not null and p_cle !~ '^[A-Za-z0-9_-]{8,80}$' then
    perform public.erreur_metier('INVALID_KEY', 'Clé de requête illisible.');
  end if;
  if v_ref <> '' and v_ref !~ '^[A-Z0-9-]{3,60}$' then
    perform public.erreur_metier('REFERENCE_NOT_FOUND', 'Aucun colis ni aucune facture à ce numéro dans votre compte.');
  end if;

  -- Une demande à la fois par compte : deux onglets ne dépassent pas le plafond ensemble
  perform pg_advisory_xact_lock(hashtextextended('goship-support:' || v_moi::text, 0));

  -- La même demande rejouée (réseau, double clic) rend le même dossier
  if p_cle is not null then
    select * into d from public.support_dossiers where demandeur_id = v_moi and cle = p_cle;
    if found then
      return jsonb_build_object('ok', true, 'deja', true, 'dossier', public.support_dossier_json(d));
    end if;
  end if;

  if p_conversation is not null and not exists (
       select 1 from public.assistant_conversations
        where id = p_conversation and utilisateur_id = v_moi and contexte = 'client') then
    perform public.erreur_metier('CONVERSATION_NOT_FOUND', 'Conversation introuvable.');
  end if;

  -- Plafonds : trois demandes en cours au plus, cinq par 24 heures
  if (select count(*) from public.support_dossiers
       where demandeur_id = v_moi and statut in ('ouvert', 'pris_en_charge')) >= 3 then
    perform public.erreur_metier('SUPPORT_LIMIT', 'Vous avez déjà trois demandes en cours : l''équipe y répondra.');
  end if;
  if (select count(*) from public.support_dossiers
       where demandeur_id = v_moi and cree_le > now() - interval '24 hours') >= 5 then
    perform public.erreur_metier('SUPPORT_LIMIT', 'Cinq demandes au plus par jour.');
  end if;

  -- La référence : un colis ou une facture DU CLIENT. Celle d'un autre compte répond
  -- exactement comme une référence qui n'existe pas.
  if v_ref <> '' then
    select 'colis', c.id into v_type, v_ref_id from public.colis c
     where c.numero = v_ref and c.client_id = v_moi;
    if v_ref_id is null then
      select 'facture', f.id into v_type, v_ref_id from public.factures f
       where f.numero = v_ref and f.client_id = v_moi;
    end if;
    if v_ref_id is null then
      perform public.erreur_metier('REFERENCE_NOT_FOUND', 'Aucun colis ni aucune facture à ce numéro dans votre compte.');
    end if;
  end if;

  insert into public.support_dossiers (demandeur_id, contexte, conversation_id, motif, resume,
                                       reference_type, reference_id, reference_numero, langue, cle)
  values (v_moi, 'client', p_conversation, p_motif, v_resume,
          v_type, v_ref_id, nullif(v_ref, ''),
          coalesce(p_langue, (select c.langue from public.clients c where c.id = v_moi
                                and c.langue in ('fr', 'en', 'es', 'ht'))),
          p_cle)
  returning * into d;
  insert into public.support_dossiers_historique (dossier_id, evenement, statut, auteur_id)
  values (d.id, 'creation', 'ouvert', v_moi);
  -- Le journal d'audit garde le fait, jamais le texte du client
  perform public.auditer('support.dossier.creation', 'support_dossier', d.id::text, null,
                         jsonb_build_object('numero', d.numero, 'motif', d.motif, 'statut', d.statut,
                                            'reference', d.reference_numero, 'conversation', d.conversation_id));
  return jsonb_build_object('ok', true, 'deja', false, 'dossier', public.support_dossier_json(d));
end;
$$;


-- -----------------------------------------------------------------------------
-- 7. « Mon compte » : les demandes d'aide du compte connecté (les siennes).
-- -----------------------------------------------------------------------------
create or replace function public.mes_dossiers_support()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    perform public.erreur_metier('PERMISSION_DENIED', 'Connectez-vous pour voir vos demandes.');
  end if;
  perform public.exiger_permission('clients.view', auth.uid());
  return coalesce((select jsonb_agg(public.support_dossier_json(d) order by d.cree_le desc)
                     from (select * from public.support_dossiers
                            where demandeur_id = auth.uid() and contexte = 'client'
                            order by cree_le desc limit 50) d), '[]'::jsonb);
end;
$$;


-- -----------------------------------------------------------------------------
-- 8. L'effacement avec le compte : ses demandes d'aide partent avec ses
--    conversations (supprimer_mon_compte n'est PAS redéfinie). Le journal
--    d'audit, sans le texte, reste.
-- -----------------------------------------------------------------------------
create or replace function public.support_effacer_dossiers()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.supprime_le is null and new.supprime_le is not null then
    delete from public.support_dossiers where demandeur_id = new.id;
  end if;
  return new;
end;
$$;
drop trigger if exists support_effacer_dossiers on public.clients;
create trigger support_effacer_dossiers
  after update of supprime_le on public.clients
  for each row execute function public.support_effacer_dossiers();


-- -----------------------------------------------------------------------------
-- 9. Les droits
-- -----------------------------------------------------------------------------
revoke execute on function public.support_dossier_garde() from public, anon, authenticated, service_role;
revoke execute on function public.support_historique_immuable() from public, anon, authenticated, service_role;
revoke execute on function public.assistant_c_exiger(text, text) from public, anon, authenticated, service_role;
revoke execute on function public.support_dossier_json(public.support_dossiers) from public, anon, authenticated, service_role;
revoke execute on function public.support_effacer_dossiers() from public, anon, authenticated, service_role;

-- Le catalogue du client : goship_assistant seulement
revoke execute on function public.assistant_mes_colis(text, text, integer) from public, anon, authenticated, service_role;
revoke execute on function public.assistant_mes_factures(text, text, integer) from public, anon, authenticated, service_role;
revoke execute on function public.assistant_mes_dossiers(text) from public, anon, authenticated, service_role;
revoke execute on function public.assistant_demander_dossier(text, uuid, text, text, text, text, text)
  from public, anon, authenticated, service_role;
revoke execute on function public.assistant_suivre_colis(text, text) from public, anon, authenticated, service_role;
grant execute on function public.assistant_mes_colis(text, text, integer) to goship_assistant;
grant execute on function public.assistant_mes_factures(text, text, integer) to goship_assistant;
grant execute on function public.assistant_mes_dossiers(text) to goship_assistant;
grant execute on function public.assistant_demander_dossier(text, uuid, text, text, text, text, text) to goship_assistant;
grant execute on function public.assistant_suivre_colis(text, text) to goship_assistant, goship_assistant_visiteur;
-- (La recherche des fiches est ouverte au visiteur par le noyau ; goship-ai-connaissances.sql la
-- redéfinit par create or replace, qui garde ce droit : le banc le vérifie.)

-- « Mon compte »
revoke execute on function public.mes_dossiers_support() from public, anon, service_role;
grant execute on function public.mes_dossiers_support() to authenticated;


-- -----------------------------------------------------------------------------
-- 10. Contrôle — attendu : 5|0|t|t|0
--     fonctions_du_visiteur (ouvrir, clore, journaliser, chercher, suivre) |
--     tables_du_visiteur | dossiers_fermes | historique_ferme | herite_de_anon
-- -----------------------------------------------------------------------------
select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.prokind = 'f'
           and has_function_privilege('goship_assistant_visiteur', p.oid, 'execute')
           and not has_function_privilege('anon', p.oid, 'execute')) as fonctions_du_visiteur,
       (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind in ('r', 'v', 'm', 'p', 'f')
           and has_table_privilege('goship_assistant_visiteur', c.oid, 'select, insert, update, delete, truncate'))
         as tables_du_visiteur,
       not has_table_privilege('authenticated', 'public.support_dossiers', 'select, insert, update, delete')
         and not has_table_privilege('service_role', 'public.support_dossiers', 'select, insert, update, delete')
         as dossiers_fermes,
       not has_table_privilege('authenticated', 'public.support_dossiers_historique', 'select, insert, update, delete')
         as historique_ferme,
       (select count(*) from pg_auth_members m
         where m.roleid = (select oid from pg_roles where rolname = 'goship_assistant_visiteur')
           and m.member = (select oid from pg_roles where rolname = 'anon')
           and m.inherit_option) as herite_de_anon;
