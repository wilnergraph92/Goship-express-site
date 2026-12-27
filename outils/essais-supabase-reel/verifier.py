# Vérifications avec les extensions réelles (pgcrypto, Vault, pg_net). Deux modes :
#  * lancer.sh : base jetable de l'image Supabase PostgreSQL 17, dans un conteneur sans réseau ;
#  * repetition-generale.sh : un PROJET SUPABASE D'ESSAI hébergé (REPETITION_DB_URL), jamais la
#    production. Là, tout passe par le rôle postgres, le seul que Supabase donne au client.
# Ce script n'appelle jamais pg_net et ne pose aucune clé de fournisseur.
import hashlib, hmac, json, subprocess, time, os
URL_DISTANTE = os.environ.get('REPETITION_DB_URL')
CONTENEUR = None if URL_DISTANTE else os.environ['CONTENEUR_ESSAI']
R = []
def sql(role, texte, echec=False):
    if URL_DISTANTE:
        # Projet hébergé : postgres pour tout (authenticator et supabase_admin n'y sont pas
        # accessibles ; postgres prend communication_webhook par authenticator, comme PostgREST).
        commande = ['psql', URL_DISTANTE]
    else:
        commande = ['docker', 'exec', '-i', '-e', 'PGPASSWORD=essai-jetable', CONTENEUR,
                    'psql', '-h', '127.0.0.1', '-U', role, '-d', 'postgres']
    r = subprocess.run(commande + ['-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1', '-c', texte],
                       capture_output=True, text=True)
    if r.returncode and not echec:
        raise SystemExit('ERREUR (%s): %s\n%s' % (role, r.stderr.strip(), texte[:300]))
    return (r.stdout.strip().splitlines() or [''])[-1].strip() if not r.returncode else 'ERREUR:' + r.stderr.strip().splitlines()[-1]
def verifier(titre, obtenu, attendu):
    ok = obtenu == attendu; R.append(ok)
    print('  %s %s' % ('OK  ' if ok else 'RATÉ', titre) + ('' if ok else '\n       obtenu %r attendu %r' % (obtenu, attendu)))

print('Extensions réelles')
verifier('PostgreSQL 17', sql('postgres', "select current_setting('server_version_num')::int / 10000;"), '17')
verifier('postgres n’est pas superutilisateur (comme en production)',
         sql('postgres', "select rolsuper from pg_roles where rolname = current_user;"), 'f')
verifier('pgcrypto réel : SHA-256("abc") = vecteur officiel',
         sql('postgres', "select encode(extensions.digest('abc','sha256'),'hex');"),
         hashlib.sha256(b'abc').hexdigest())
verifier('pgcrypto réel : HMAC-SHA256 identique à Python',
         sql('postgres', "select encode(extensions.hmac('message','cle','sha256'),'hex');"),
         hmac.new(b'cle', b'message', hashlib.sha256).hexdigest())
verifier('pg_net installé (non appelé)', sql('postgres', "select count(*) from pg_extension where extname='pg_net';"), '1')
verifier('Vault réel installé', sql('postgres', "select count(*) from pg_extension where extname='supabase_vault';"), '1')

print('Rôles dédiés (candidate 009, appliquée par postgres non superutilisateur)')
for role in ('communication_webhook', 'communication_worker'):
    verifier('%s : memberships = authenticator (SET, sans ADMIN) et postgres (ADMIN seul)' % role,
             sql('supabase_admin', "select string_agg(m.rolname || ':' || a.admin_option || '/' || a.inherit_option "
                 "|| '/' || a.set_option, ',' order by m.rolname) from pg_auth_members a "
                 "join pg_roles r on r.oid=a.roleid join pg_roles m on m.oid=a.member where r.rolname='%s';" % role),
             'authenticator:false/false/true,postgres:true/false/false')
    verifier('%s : aucun attribut élevé' % role,
             sql('supabase_admin', "select rolcanlogin or rolinherit or rolsuper or rolcreaterole or rolbypassrls "
                 "from pg_roles where rolname='%s';" % role), 'f')

# Un autre rôle, même CREATEROLE, ne peut pas appliquer la 009 : refus avant tout effet
# (base jetable seulement : on ne crée pas de rôle de connexion sur un projet hébergé).
if not URL_DISTANTE:
  sql('supabase_admin', "do $i$ begin if not exists (select 1 from pg_roles where rolname='essai_intrus') then "
      "create role essai_intrus login createrole password 'essai-jetable'; end if; end $i$;")
  chemin_009 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'migrations-candidates',
                            '009-communication-identite-edge.sql')
  r = subprocess.run(['docker', 'exec', '-i', '-e', 'PGPASSWORD=essai-jetable', CONTENEUR, 'psql', '-h', '127.0.0.1',
                      '-U', 'essai_intrus', '-d', 'postgres', '-X', '-q', '-v', 'ON_ERROR_STOP=1',
                      '--single-transaction', '-f', '-'], stdin=open(chemin_009), capture_output=True, text=True)
  verifier('009 refusée à un rôle CREATEROLE qui n’est ni postgres ni superutilisateur',
           (r.returncode != 0, 'COMMUNICATION_IDENTITY_REQUIRES_POSTGRES_OR_SUPERUSER_SESSION' in r.stderr), (True, True))
else:
  print('Projet hébergé')
  verifier('ce n’est PAS la production (référence absente de l’adresse)',
           'gpfdyslysqjmojgzggib' in URL_DISTANTE, False)
  verifier('tâches pg_cron des notifications et des campagnes présentes',
           sql('postgres', "select count(*) from cron.job where jobname in "
               "('goship-notifications', 'goship-campagnes-marketing');"), '2')
  print('       pg_net', sql('postgres', "select extversion from pg_extension where extname = 'pg_net';"),
        '· PostgreSQL', sql('postgres', "select current_setting('server_version');"))

print('Fonctions internes fermées aux rôles d’API')
for f in ('public.communication_classer_entrant(text,text)', 'public.communication_recevoir_evenement(text,text,text)'):
    verifier('%s non exécutable par anon/authenticated/service_role' % f,
             sql('postgres', "select bool_or(has_function_privilege(r, '%s', 'execute')) "
                 "from unnest(array['anon','authenticated','service_role']) r;" % f), 'f')
# Supabase accorde EXECUTE à anon et authenticated sur chaque nouvelle fonction (privilèges par défaut) :
# un « revoke … from public » ne suffit pas. Toute fonction SECURITY DEFINER du Centre de communication
# ouverte à un rôle d'API doit donc contrôler la permission ou l'identité, sauf les deux ouvertes exprès.
verifier('aucune fonction SECURITY DEFINER du Centre de communication ouverte sans contrôle',
         sql('postgres', "select coalesce(string_agg(p.proname, ',' order by p.proname), 'aucune') "
             "from pg_proc p join pg_namespace n on n.oid = p.pronamespace "
             "where n.nspname = 'public' and p.prosecdef and p.proname like 'communication%' "
             "and p.prorettype <> 'trigger'::regtype "
             "and (has_function_privilege('anon', p.oid, 'execute') "
             "or has_function_privilege('authenticated', p.oid, 'execute')) "
             "and p.prosrc !~ 'exiger_permission|est_admin\\(|peut\\(|auth\\.uid\\(\\)' "
             "and p.proname not in ('communication_desabonner_courriel', 'communication_consentement_texte_actuel');"),
         'aucune')

# Audit du 26/11/2026 (F-09) : droits EFFECTIFS, sur tout le schéma public et pas seulement le module.
# Même liste que connectes_attendues de controle-securite.sql. Fusion de main (07/12/2026) :
# tarifs() rend le tarif public du transport ; annoncer_achat() délègue à creer_prealerte et
# regler_suivis_prealerte, qui contrôlent l'appelant. exiger_proprietaire() (supabase-app-intelligence.sql)
# contrôle l'appelant comme exiger_permission.
verifier('aucune fonction SECURITY DEFINER du schéma public ouverte aux comptes connectés sans contrôle',
         sql('postgres', "select coalesce(string_agg(p.proname, ',' order by p.proname), 'aucune') "
             "from pg_proc p join pg_namespace n on n.oid = p.pronamespace "
             "where n.nspname = 'public' and p.prosecdef and p.prorettype <> 'trigger'::regtype "
             "and has_function_privilege('authenticated', p.oid, 'execute') "
             "and p.prosrc !~ 'exiger_permission|exiger_proprietaire\\(|est_admin\\(|peut\\(|auth\\.uid\\(\\)' "
             "and p.proname not in ('suivre_colis', 'sante', 'communication_desabonner_courriel', "
             "'communication_consentement_texte_actuel', 'evenement_corrige', 'tarifs', 'annoncer_achat', "
             "'ai_est_proprietaire');"),
         'aucune')
verifier('aucune table du Centre de communication ouverte à anon ou authenticated',
         sql('postgres', "select coalesce(string_agg(c.relname, ',' order by c.relname), 'aucune') "
             "from pg_class c join pg_namespace n on n.oid = c.relnamespace "
             "where n.nspname = 'public' and c.relname like 'communication%' and c.relkind in ('r','p','v','m','f') "
             "and (has_table_privilege('anon', c.oid, 'select, insert, update, delete, truncate') "
             "or has_table_privilege('authenticated', c.oid, 'select, insert, update, delete, truncate'));"),
         'aucune')
verifier('outbox notification_envois fermée à anon et authenticated',
         sql('postgres', "select bool_or(has_table_privilege(r, 'public.notification_envois', "
             "'select, insert, update, delete, truncate')) from unnest(array['anon','authenticated']) r;"), 'f')
for f in ('public.expedier_envoi(public.notification_envois)',
          'public.communication_campagne_expedier_sans_porte(public.notification_envois)',
          'public.communication_expedier_envoi_sans_porte(public.notification_envois)',
          'public.communication_traiter_evenement(bigint)',
          'public.communication_traiter_evenements_prioritaires(integer)',
          'public.communication_campagnes_lancer(integer)',
          'public.communication_courriel_empreinte(uuid)',
          'public.communication_desabonnement_jeton(bigint)',
          'public.communication_worker_traiter_notifications(integer)'):
    verifier('%s non exécutable par anon/authenticated/service_role' % f,
             sql('postgres', "select bool_or(has_function_privilege(r, '%s', 'execute')) "
                 "from unnest(array['anon','authenticated','service_role']) r;" % f), 'f')
verifier('traiter_notifications non exécutable par anon/authenticated',
         sql('postgres', "select bool_or(has_function_privilege(r, 'public.traiter_notifications(integer)', 'execute')) "
             "from unnest(array['anon','authenticated']) r;"), 'f')

print('P-09 sur PostgreSQL 17 (accents, majuscules réelles)')
for texte, attendu in [('Stop please', 'stop'), ('Arrêter les promotions', 'stop'), ('DÉSABONNER', 'stop'),
                       ('No más', 'stop'), ("mon colis s'est arrêté", 'autre'), ('Arrêt de bus', 'autre'),
                       ('Je veux me désabonner', 'ambigu')]:
    verifier('classe %r' % texte, sql('postgres', "select public.communication_classer_entrant($t$%s$t$, null);" % texte), attendu)

print('Webhook signé de bout en bout (HMAC réel, secret dans le vrai Vault)')
cle = 'cle-webhook-synthetique-jetable'
sql('postgres', "select vault.create_secret('%s', 'communication_cle_webhook') "
    "where not exists (select 1 from vault.secrets where name='communication_cle_webhook');" % cle)
# Base neuve à chaque lancement : le poivre n'existe pas encore.
verifier('sans poivre dans Vault : aucune empreinte (la réception refusera, rien en clair)',
         sql('postgres', "select public.communication_consentement_empreinte('17865550142') is null;"), 't')
sql('postgres', "select vault.create_secret('poivre-trop-court', 'communication_poivre');")
verifier('poivre de moins de 32 caractères refusé : aucune empreinte',
         sql('postgres', "select public.communication_consentement_empreinte('17865550142') is null;"), 't')
sql('postgres', "select vault.update_secret(id, 'poivre-synthetique-jetable-0123456789abc') "
    "from vault.secrets where name='communication_poivre';")
verifier('empreinte = HMAC réel du numéro avec le poivre',
         sql('postgres', "select public.communication_consentement_empreinte('17865550142');"),
         hmac.new(b'poivre-synthetique-jetable-0123456789abc', b'goship:communication:whatsapp:v1:17865550142', hashlib.sha256).hexdigest())
verifier('secret relu par lire_reglage depuis le vrai Vault',
         sql('postgres', "select public.lire_reglage('communication_cle_webhook') = '%s';" % cle), 't')

def recevoir(identifiant, texte, signature=None):
    charge = json.dumps({'id': identifiant, 'type': 'inbound', 'telephone': '+17865550142', 'texte': texte,
                         'bouton': None, 'survenu_le': '2026-11-23T12:00:00Z'}, separators=(',', ':'), ensure_ascii=False)
    sig = signature or hmac.new(cle.encode(), ('meta:' + charge).encode(), hashlib.sha256).hexdigest()
    n = int(time.time())
    claims = json.dumps({'role': 'communication_webhook', 'iss': 'issuer-test', 'aud': 'audience-test',
                         'iat': n, 'nbf': n, 'exp': n + 60, 'jti': 'jti-pg17-' + identifiant}, separators=(',', ':'))
    rep = sql('authenticator', """begin;
      set local role communication_webhook;
      set local app.communication_jwt_issuer = 'issuer-test';
      set local app.communication_jwt_audience = 'audience-test';
      set local app.communication_jwt_max_ttl_seconds = '300';
      set local request.jwt.claims = '%s';
      select communication_edge.communication_edge_webhook_recevoir_evenement('meta', $c$%s$c$, '%s');
      commit;""" % (claims, charge, sig), echec=True)
    return rep

def ligne(identifiant):
    return sql('postgres', "select q.classe || '|' || q.priorite from public.communication_evenements_traitement q "
               "join public.communication_evenements_fournisseur e on e.id = q.evenement_id "
               "where e.evenement_id = 'in:' || encode(extensions.digest('%s','sha256'),'hex');" % identifiant)

suffixe = str(int(time.time()))
for ident, texte, attendu in [('meta:pg17-stop-' + suffixe, 'Stop please', 'stop|1'),
                              ('meta:pg17-arreter-' + suffixe, 'Arrêter les promotions', 'stop|1'),
                              ('meta:pg17-colis-' + suffixe, "mon colis s'est arrêté", 'autre|2')]:
    rep = recevoir(ident, texte)
    verifier('réception %r acceptée (signature HMAC calculée hors base)' % texte, '"ok": true' in rep, True)
    verifier('réception %r : classe et priorité' % texte, ligne(ident), attendu)
rep = recevoir('meta:pg17-faux-' + suffixe, 'STOP', signature='0' * 64)
verifier('signature fausse refusée', ('"ok": false' in rep, ligne('meta:pg17-faux-' + suffixe)), (True, ''))
verifier('aucun texte de message gardé en base',
         sql('postgres', "select count(*) from public.communication_evenements_fournisseur "
             "where coalesce(message_id,'') ilike '%stop%';"), '0')

if not URL_DISTANTE:
    verifier('aucune réponse HTTP reçue par pg_net (conteneur sans réseau)',
             sql('postgres', "select count(*) filter (where status_code is not null) from net._http_response;"), '0')

if not URL_DISTANTE:
    # E-13 de l'audit du 26/11/2026 : le fichier des textes d'accord e-mail, lancé deux fois sur la
    # chaîne complète. Base jetable seulement : il n'est jamais lancé sur un projet hébergé ici.
    print('Textes d’accord e-mail (outils/production/textes-accord-email-v1.sql), deux passages')
    chemin_textes = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'production',
                                 'textes-accord-email-v1.sql')
    passages = [subprocess.run(['docker', 'exec', '-i', '-e', 'PGPASSWORD=essai-jetable', CONTENEUR, 'psql',
                                '-h', '127.0.0.1', '-U', 'postgres', '-d', 'postgres', '-X', '-q',
                                '-v', 'ON_ERROR_STOP=1', '-f', '-'],
                               stdin=open(chemin_textes, encoding='utf-8'), capture_output=True, text=True).returncode
                for _ in range(2)]
    verifier('les deux passages réussissent', passages, [0, 0])
    verifier('quatre textes, une seule fois chacun, tous « validés par la direction »',
             sql('postgres', "select count(*) || '|' || count(distinct langue) || '|' || "
                 "string_agg(distinct statut, ',') from public.communication_consentement_textes "
                 "where version = 'email-2026-11-v1' and canal = 'email';"), '4|4|valide_direction')
    verifier('le texte proposé au client est cette version, dans les quatre langues',
             sql('postgres', "select count(*) from unnest(array['fr','en','es','ht']) l "
                 "where public.communication_consentement_texte_actuel('email', l) ->> 'version' = 'email-2026-11-v1';"),
             '4')
    verifier('aucun texte n’est présenté comme une attestation d’avocat',
             sql('postgres', "select count(*) from public.communication_consentement_textes "
                 "where canal = 'email' and statut = 'atteste_juridique';"), '0')

print('\nRésultat : %d/%d vérifications réussies.' % (sum(R), len(R)))
raise SystemExit(0 if all(R) else 1)
