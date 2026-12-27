# -*- coding: utf-8 -*-
"""Éprouve la Phase 1 de GoShip AI côté base, sur une base PostgreSQL jetable.

outils/goship-ai/sql/goship-ai-noyau.sql (candidat de développement, HORS de la chaîne
officielle) : le rôle goship_assistant, les tables fermées de l'assistant, son catalogue, la
fonction « avant requête » de PostgREST. Même base jetable que les autres bancs (pgserver),
toute la chaîne de outils/migrations.txt, puis ce fichier. Aucune requête ne sort ; aucun
fournisseur d'IA n'est appelé (la Phase 1 est autorisée « sans fournisseur d'IA »).

  A. place hors de la chaîne, garde d'une base incomplète, deux passages, contrôle ; le fichier
     passe aussi sous un compte CREATEROLE qui n'est pas super-utilisateur (comme « postgres »
     chez Supabase) ; aucune table existante ne change ;
  B. le rôle goship_assistant : aucune table, aucune fonction de plus qu'un visiteur hormis le
     catalogue ; atteint seulement depuis authenticated, par l'en-tête ; le compte connecté
     n'en hérite pas (sans descendre, pas de catalogue) ; visiteur, service et contexte inconnu
     refusés ;
  C. la lecture seule (troisième couche) : après une lecture du catalogue, toute écriture de la
     même transaction échoue, même dans une fonction « security definer » appelée plus bas ;
  D. les deux contextes : qui ouvre quoi, double authentification comprise, contexte de
     l'en-tête contre contexte demandé, compte supprimé ; outil de l'équipe refusé au client ;
  E. les conversations : la sienne seulement, rejeu idempotent, historique, tour clos une fois,
     bornes ; le journal ne garde aucun contenu ;
  F. limites et interrupteur : la limite par heure, le refus noté au journal, l'interrupteur ;
     deux tours simultanés ne dépassent pas la limite ;
  G. réglages et santé : permissions, motif, bornes, journal_audit ;
  H. immuabilité du journal et des messages, même au SQL Editor ;
  K. bout en bout : le noyau des fonctions Edge (Node, modèle simulé) parle à une vraie API PostgREST
     configurée avec la fonction avant requête : tours client et équipe, refus du catalogue, jeton
     falsifié, et tout ce qu'on tenterait en contournant l'Edge (fonctions, tables, écriture) ;
  I. suppression du compte : les conversations partent, le journal (sans contenu) reste ;
  J. aucune table opérationnelle n'a changé pendant tout l'essai (bout en bout compris).

PostgREST : le binaire indiqué par la variable POSTGREST (comme essai-mobile.py), ou celui du PATH.

    python3 outils/essais-services/essai-goship-ai.py
"""
import base64
import hashlib
import hmac
import importlib.util
import json
import os
import shutil
import socket
import subprocess
import sys
import threading
import time
import urllib.request

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))
# Pas de dossier __pycache__ à côté des essais : il partirait en ligne avec le site.
sys.dont_write_bytecode = True
_spec = importlib.util.spec_from_file_location('essai_double_auth', os.path.join(ICI, 'essai-double-auth.py'))
D = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(D)
M, S = D.M, D.S

ADMIN, ADMIN2, MARIE, JEAN, EMPLOYE, GERANT = D.ADMIN, D.ADMIN2, D.MARIE, D.JEAN, D.EMPLOYE, D.GERANT
verifier, jsonq, creer, un = S.verifier, S.jsonq, S.creer, S.un
CHAINE = M.CHAINE
FICHIER = os.path.join(RACINE, 'outils', 'goship-ai', 'sql', 'goship-ai-noyau.sql')
ROLE = 'goship_assistant'
CATALOGUE = ['assistant_ouvrir_tour', 'assistant_clore_tour', 'assistant_journaliser',
             'assistant_rechercher_connaissances', 'assistant_mes_permissions']
TABLES = ['assistant_reglages', 'assistant_conversations', 'assistant_messages', 'assistant_journal']
# Un compte de plus, sans colis ni facture : il pourra supprimer son compte (section I)
SOPHIE = '33333333-3333-3333-3333-333333333333'


def canal(compte, contexte, texte, aal='aal1', role='authenticated'):
    """Comme une requête de la fonction Edge à PostgREST : jeton du compte, en-tête de l'assistant,
    fonction avant requête, puis l'appel. Une seule transaction (comme PostgREST)."""
    jeton = '{"sub":"%s","aal":"%s"}' % (compte, aal) if compte else ''
    entete = ('set role %s;\nset request.jwt.claims = \'%s\';\n' % (role, jeton) if compte
              else 'set role %s;\n' % role)
    if contexte is not None:
        entete += 'set request.headers = \'{"x-goship-assistant":"%s"}\';\n' % contexte
    entete += 'select public.assistant_avant_requete();\n'
    return entete + texte


def sortie(db, compte, contexte, texte, aal='aal1', role='authenticated'):
    return db._psql('authenticator', S.BASE, canal(compte, contexte, texte, aal, role), echec_permis=True)


def val(db, compte, contexte, texte, aal='aal1', role='authenticated'):
    s = sortie(db, compte, contexte, texte, aal, role)
    if 'ERROR' in s:
        raise SystemExit('ERREUR inattendue\n%s\n--- requête ---\n%s' % (s, texte))
    lignes = [l for l in s.splitlines() if l.strip()]
    return lignes[-1] if lignes else ''


def obj(db, compte, contexte, texte, aal='aal1'):
    return json.loads(val(db, compte, contexte, texte, aal))


def code(db, compte, contexte, texte, aal='aal1', role='authenticated'):
    """Le premier message d'erreur (code métier, ou début du message de PostgreSQL), ou « aucune »."""
    for ligne in sortie(db, compte, contexte, texte, aal, role).splitlines():
        if ligne.startswith('ERROR:'):
            return ligne.split(':', 1)[1].strip()
    return 'aucune'


def ouvrir(db, compte, contexte, message, conversation=None, cle=None, langue=None, module=None, aal='aal1'):
    return obj(db, compte, contexte, "select public.assistant_ouvrir_tour(%s, %s, %s, %s, %s, %s);" % (
        q(contexte), q(conversation) + '::uuid' if conversation else 'null', q(message),
        q(langue) if langue else 'null', q(module) if module else 'null', q(cle) if cle else 'null'), aal)


def clore(db, compte, contexte, message, reponse, erreur=None, outils=(), aal='aal1'):
    return obj(db, compte, contexte, "select public.assistant_clore_tour(%s, %s, %s, 'fr', array[%s]::text[], %s);" % (
        q(contexte), message, q(reponse) if reponse is not None else 'null',
        ', '.join(q(o) for o in outils), q(erreur) if erreur else 'null'), aal)


def q(texte):
    return "'" + str(texte).replace("'", "''") + "'"


def ligne_controle(texte):
    return [l for l in texte.splitlines() if '|' in l][-1].replace(' ', '')


# ---- PostgREST (section K) : la vraie API, avec la fonction avant requête ----------------
SECRET = 'goship-ai-secret-de-la-base-jetable-seulement-0123456789'


def b64(octets):
    return base64.urlsafe_b64encode(octets).rstrip(b'=').decode()


def jeton(sub, aal='aal1', secret=SECRET):
    """Un jeton de session comme ceux de Supabase Auth (HS256, signé avec le secret de la base jetable)."""
    h = b64(json.dumps({'alg': 'HS256', 'typ': 'JWT'}).encode())
    maintenant = int(time.time())
    p = b64(json.dumps({'role': 'authenticated', 'aud': 'authenticated', 'sub': sub, 'aal': aal,
                        'iat': maintenant - 3600, 'exp': maintenant + 3600}).encode())
    return h + '.' + p + '.' + b64(hmac.new(secret.encode(), (h + '.' + p).encode(), hashlib.sha256).digest())


def lancer_postgrest(db):
    binaire = os.environ.get('POSTGREST') or shutil.which('postgrest')
    if not binaire or not os.path.exists(binaire):
        raise SystemExit('PostgREST introuvable : installez-le, ou donnez son chemin dans la variable POSTGREST.')
    s = socket.socket()
    s.bind(('127.0.0.1', 0))
    port = s.getsockname()[1]
    s.close()
    conf = os.path.join(S.TRAVAIL, 'postgrest-goship-ai.conf')
    open(conf, 'w').write('db-uri = "postgres://authenticator@/%s?host=%s"\ndb-schemas = "public"\n'
                          'db-anon-role = "anon"\njwt-secret = "%s"\nserver-port = %d\nserver-host = "127.0.0.1"\n'
                          'db-pre-request = "public.assistant_avant_requete"\n' % (S.BASE, db.socket, SECRET, port))
    proc = subprocess.Popen([binaire, conf], stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
    for _ in range(160):
        try:
            urllib.request.urlopen('http://127.0.0.1:%d/' % port, timeout=1)
            return proc, 'http://127.0.0.1:%d' % port
        except Exception:
            time.sleep(0.25)
    proc.terminate()
    raise SystemExit('PostgREST ne répond pas.')


def main():
    db = S.Base()
    # Un rôle vaut pour tout le serveur d'essai : celui d'un passage précédent est repris à zéro.
    db._psql(db.su, 'postgres', 'drop role if exists %s; drop role if exists goship_assistant_visiteur; drop role if exists faux_postgres;' % ROLE)
    db.sql(S.DOUBLURES)
    db.sql(D.DOUBLURE_MFA)

    # -------------------------------------------------------------------------
    print('A. Hors de la chaîne, installation')
    verifier('le fichier n\'est PAS dans outils/migrations.txt (candidat de développement)',
             any('goship-ai' in f for f in CHAINE), False)
    verifier('… et la mise en ligne n\'en publie rien (deploy.yml exclut outils/)',
             "--exclude 'outils'" in open(os.path.join(RACINE, '.github', 'workflows', 'deploy.yml'),
                                          encoding='utf-8').read(), True)
    texte = open(FICHIER, encoding='utf-8').read()
    verifier('sans la chaîne : le fichier refuse de s\'installer', 'Base incomplète' in db.erreur('sql', texte), True)
    verifier('… et ne crée pas le rôle', un(db, "select count(*) from pg_roles where rolname = '%s';" % ROLE), '0')
    for f in CHAINE:
        db.fichier(M.chemin(f))
    comptes = ((ADMIN, 'equipe@goship.test', 'Ada Admin'), (GERANT, 'gerant@goship.test', 'Gaston Gérant'),
               (EMPLOYE, 'employe@goship.test', 'Emma Employée'), (MARIE, 'marie@exemple.com', 'Marie-Ange Dorvil'),
               (JEAN, 'jean@exemple.com', 'Jean Pierre'), (SOPHIE, 'sophie@exemple.com', 'Sophie Joseph'))
    for uid, email, nom in comptes:
        db.sql("""insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
                  values ('%s', '%s', now(), '{"nom_complet":"%s","pays":"HT","ville":"Pétion-Ville",
                          "telephone":"+509 3000 0000","langue":"%s"}'::jsonb);"""
               % (uid, email, nom, 'ht' if uid == MARIE else 'fr'))
    db.sql("select public.definir_admin('equipe@goship.test');")
    jsonq(db, ADMIN, "select public.changer_role('employe@goship.test', 'employe');")
    jsonq(db, ADMIN, "select public.changer_role('gerant@goship.test', 'gerant');")
    base_colis = {'description': 'Robe', 'poids_lb': 2, 'service': 'aerien', 'pays_destination': 'HT',
                  'destination': 'Pétion-Ville', 'expediteur': 'Shein', 'lieu': 'Miami (Medley), FL'}
    creer(db, ADMIN, dict(base_colis, client_id=MARIE))
    creer(db, ADMIN, dict(base_colis, client_id=JEAN, description='Chaussures'))
    tous = [c[0] for c in comptes]
    matrice_avant = D.matrice(db, tous)
    photo = M.empreintes(db)
    journal_depart = un(db, 'select coalesce(max(id), 0) from journal_audit;')

    # Chez Supabase, « postgres » (SQL Editor) n'est pas super-utilisateur : il a CREATEROLE et
    # possède les tables. Le fichier doit passer sous un tel compte.
    # Et ses privilèges par défaut donnent tout ce qu'il crée aux rôles d'API, service_role compris :
    # le fichier doit le leur reprendre (constat du projet d'essai, 15/12/2026).
    db.sql("""create role faux_postgres createrole nologin;
              grant usage, create on schema public to faux_postgres;
              grant usage on schema auth to faux_postgres;
              alter table public.clients owner to faux_postgres;
              alter default privileges for role faux_postgres in schema public
                grant all on tables to anon, authenticated, service_role;
              alter default privileges for role faux_postgres in schema public
                grant all on functions to anon, authenticated, service_role;
              alter default privileges for role faux_postgres in schema public
                grant all on sequences to anon, authenticated, service_role;""")
    s = db.sql('set role faux_postgres;\n' + texte, echec_permis=True)
    verifier('passe sous un compte CREATEROLE non super-utilisateur, comme postgres chez Supabase',
             [l for l in s.splitlines() if l.startswith('ERROR')], [])
    verifier('privilèges par défaut de Supabase : service_role n\'atteint aucune table ni aucun compteur '
             'de l\'assistant',
             un(db, "select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace "
                    "where n.nspname = 'public' and c.relname like 'assistant\\_%%' and ("
                    "(c.relkind = 'r' and has_table_privilege('service_role', c.oid, "
                    "'select, insert, update, delete, truncate, references, trigger')) or "
                    "(c.relkind = 'S' and has_sequence_privilege('service_role', c.oid, 'usage, select, update')));"),
             '0')
    verifier('… ni aucune fonction de l\'assistant, sauf la fonction avant requête (PostgREST l\'appelle '
             'pour tout rôle)',
             un(db, "select coalesce(string_agg(p.proname, ',' order by p.proname), '') from pg_proc p "
                    "join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' "
                    "and p.proname like 'assistant\\_%%' and has_function_privilege('service_role', p.oid, 'execute');"),
             'assistant_avant_requete')
    verifier('… et les visiteurs comme les comptes connectés n\'atteignent aucun compteur de l\'assistant',
             un(db, "select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace "
                    "cross join (values ('anon'), ('authenticated'), ('goship_assistant')) r(role) "
                    "where n.nspname = 'public' and c.relname like 'assistant\\_%%' and c.relkind = 'S' "
                    "and has_sequence_privilege(r.role, c.oid, 'usage, select, update');"), '0')
    db.sql("""reassign owned by faux_postgres to %s;
              revoke usage, create on schema public from faux_postgres;
              revoke usage on schema auth from faux_postgres;
              drop owned by faux_postgres;""" % db.su)
    controle = ligne_controle(db.fichier(FICHIER))
    controle2 = ligne_controle(db.fichier(FICHIER))
    verifier('contrôle : rôle | sans connexion | 5 au catalogue | 0 table | 5 fonctions de plus | '
             'pas d\'héritage | 0 pouvoir', controle, 't|f|5|0|5|0|0')
    verifier('deuxième passage : même contrôle', controle2, controle)
    verifier('aucune table existante n\'a changé (les quatre de l\'assistant sont nouvelles)',
             M.empreintes(db, sauf=tuple(TABLES)), photo)
    verifier('chaque rôle garde exactement ses permissions', D.matrice(db, tous), matrice_avant)
    verifier('les quatre tables de l\'assistant : RLS active, aucune règle',
             un(db, "select count(*) filter (where c.relrowsecurity) || '|' || "
                    "(select count(*) from pg_policies where tablename like 'assistant\\_%%') "
                    "from pg_class c where c.relname in (%s);" % ', '.join(q(t) for t in TABLES)), '4|0')
    verifier('chaque fonction « security definer » de l\'assistant fixe son search_path',
             un(db, "select count(*) from pg_proc where proname like 'assistant\\_%%' and prosecdef "
                    "and not coalesce(proconfig::text, '') like '%%search_path%%';"), '0')

    # -------------------------------------------------------------------------
    print('\nB. Le rôle goship_assistant')
    verifier('né sans connexion : psql le refuse',
             'not permitted to log in' in db._psql(ROLE, S.BASE, 'select 1;', echec_permis=True), True)
    verifier('le compte connecté, avec l\'en-tête, devient goship_assistant',
             val(db, MARIE, 'client', 'select current_user;'), ROLE)
    verifier('… sans l\'en-tête, il reste authenticated (la fonction ne fait rien)',
             val(db, MARIE, None, 'select current_user;'), 'authenticated')
    verifier('… et son jeton reste le sien (auth.uid(), peut() et la double authentification le lisent)',
             val(db, MARIE, 'client', "select current_setting('request.jwt.claims')::jsonb ->> 'sub';"), MARIE)
    verifier('… goship_assistant ne lit pas le schéma auth lui-même',
             code(db, MARIE, 'client', 'select auth.uid();'), 'permission denied for schema auth')
    verifier('sans descendre, le compte connecté n\'appelle PAS le catalogue (aucun héritage)',
             code(db, MARIE, None, "select public.assistant_ouvrir_tour('client', null, 'Bonjour');")[:25],
             'permission denied for fun')
    verifier('un visiteur avec l\'en-tête est refusé (visiteurs : Phase 5)',
             code(db, None, 'client', 'select 1;', role='anon'), 'ASSISTANT_CHANNEL_REFUSED')
    verifier('le rôle de service avec l\'en-tête est refusé',
             code(db, ADMIN, 'equipe', 'select 1;', role='service_role'), 'ASSISTANT_CHANNEL_REFUSED')
    verifier('un contexte inconnu dans l\'en-tête est refusé',
             code(db, MARIE, 'admin', 'select 1;'), 'ASSISTANT_CHANNEL_REFUSED')
    verifier('la descente donne un délai d\'exécution court (8 s)',
             val(db, MARIE, 'client', "select current_setting('statement_timeout');"), '8s')
    for table in ('clients', 'colis', 'colis_historique', 'factures', 'paiements', 'prealertes',
                  'journal_audit', 'notifications', 'compta_ecritures') + tuple(TABLES):
        verifier('ne lit pas %s' % table,
                 code(db, ADMIN, 'equipe', 'select count(*) from public.%s;' % table, 'aal2')[:25],
                 'permission denied for tab')
    verifier('n\'écrit pas dans colis', code(db, ADMIN, 'equipe', "update public.colis set note = 'x';", 'aal2')[:25],
             'permission denied for tab')
    verifier('n\'écrit pas dans assistant_journal', code(db, ADMIN, 'equipe',
             "insert into public.assistant_journal (contexte, evenement, resultat) values ('equipe', 'tour', 'XX');",
             'aal2')[:25], 'permission denied for tab')
    for appel in ("creer_colis('{}'::jsonb)", "changer_statut_colis(array[]::uuid[], 'livre')",
                  "enregistrer_paiement('00000000-0000-0000-0000-000000000000'::uuid, '{}'::jsonb)",
                  "regler_promotion(4, current_date + 1, 'motif assez long')", "changer_role('x@y.z', 'admin')",
                  "vue_generale('mois')", "mon_resume()", "mes_permissions()", "historique_modifications()",
                  "assistant_sante()", "assistant_regler('{}'::jsonb, 'motif assez long')"):
        verifier('n\'appelle pas %s' % appel.split('(')[0],
                 code(db, ADMIN, 'equipe', 'select public.%s;' % appel, 'aal2')[:25], 'permission denied for fun')
    plus = un(db, "select string_agg(p.proname, ',' order by p.proname) from pg_proc p "
                  "join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' "
                  "and has_function_privilege('%s', p.oid, 'execute') "
                  "and not has_function_privilege('anon', p.oid, 'execute');" % ROLE)
    verifier('fonctions de plus qu\'un visiteur : exactement le catalogue', plus.split(','), sorted(CATALOGUE))
    verifier('aucune fonction du catalogue n\'est ouverte au compte connecté ni au visiteur',
             un(db, "select count(*) from pg_proc where proname = any(array[%s]) and "
                    "(has_function_privilege('authenticated', oid, 'execute') or has_function_privilege('anon', oid, 'execute'));"
                    % ', '.join(q(c) for c in CATALOGUE)), '0')
    ouvertes = un(db, "select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace "
                      "where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute');")
    print('       (information : %s fonctions du schéma public sont ouvertes à tout rôle, visiteur compris ; '
          'goship_assistant n\'en a pas une de plus que le catalogue)' % ouvertes)

    # -------------------------------------------------------------------------
    print('\nC. La lecture seule (troisième couche)')
    db.sql("""create table public.essai_ecriture (n integer);
              create function public.essai_ecrire() returns integer language sql security definer
              set search_path = '' as $$ insert into public.essai_ecriture values (1) returning n $$;""")
    verifier('sans le catalogue, la même transaction peut écrire (témoin)',
             'ERROR' in db.sql('begin; select public.essai_ecrire(); rollback;', echec_permis=True), False)
    s = db.sql("begin; set local request.jwt.claims = '{\"sub\":\"%s\",\"aal\":\"aal2\"}';"
               "select public.assistant_rechercher_connaissances('equipe', 'Comment créer un colis ?');"
               "select public.essai_ecrire(); rollback;" % ADMIN, echec_permis=True)
    verifier('après une lecture du catalogue, une écriture « security definer » échoue',
             'read-only transaction' in s, True)
    s = db.sql("begin; set local request.jwt.claims = '{\"sub\":\"%s\",\"aal\":\"aal2\"}';"
               "select public.assistant_mes_permissions('equipe'); update public.colis set note = note;"
               " rollback;" % ADMIN, echec_permis=True)
    verifier('… même au SQL Editor (super-utilisateur) : la transaction est en lecture seule',
             'read-only transaction' in s, True)
    s = db.sql("begin; set local request.jwt.claims = '{\"sub\":\"%s\",\"aal\":\"aal2\"}';"
               "select public.assistant_mes_permissions('equipe'); set transaction read write; rollback;" % ADMIN,
               echec_permis=True)
    verifier('… et on ne la rouvre pas en écriture', 'ERROR' in s, True)
    verifier('aucune ligne écrite par ces essais', un(db, 'select count(*) from public.essai_ecriture;'), '0')
    db.sql('drop function public.essai_ecrire(); drop table public.essai_ecriture;')

    # -------------------------------------------------------------------------
    print('\nD. Les deux contextes')
    t = ouvrir(db, MARIE, 'client', 'Kijan pou m fè yon pre-alèt ?')
    verifier('un client ouvre l\'assistant client', (t['ok'], t['deja']), (True, False))
    verifier('… la langue de son profil est rendue (ht)', t['utilisateur']['langue'], 'ht')
    verifier('… et aucune permission de l\'équipe', t['utilisateur']['permissions'], [])
    verifier('un client n\'ouvre pas l\'assistant de l\'équipe',
             code(db, MARIE, 'equipe', "select public.assistant_ouvrir_tour('equipe', null, 'Bonjour');"),
             'PERMISSION_DENIED')
    verifier('l\'en-tête « client » ne permet pas d\'ouvrir un contexte « equipe »',
             code(db, EMPLOYE, 'client', "select public.assistant_ouvrir_tour('equipe', null, 'Bonjour');"),
             'CONTEXT_MISMATCH')
    t = ouvrir(db, EMPLOYE, 'equipe', 'Comment enregistrer un colis ?', module='colis')
    verifier('un employé ouvre l\'assistant de l\'équipe', t['ok'], True)
    verifier('… avec les permissions de sa session', sorted(t['utilisateur']['permissions']),
             sorted(json.loads(un(db, "select to_json(public.permissions_du_role('employe'));"))))
    m = obj(db, EMPLOYE, 'equipe', "select public.assistant_mes_permissions('equipe');")
    verifier('outil « mes permissions » : son rôle, sa source et son heure',
             (m['role'], m['equipe'], 'mes_permissions' in m['source'], bool(m['lu_le'])), ('employe', True, True, True))
    verifier('l\'outil de l\'équipe est refusé au client par la base',
             code(db, MARIE, 'client', "select public.assistant_mes_permissions('client');"), 'TOOL_NOT_ALLOWED')
    k = obj(db, MARIE, 'client', "select public.assistant_rechercher_connaissances('client', 'Adresse de Miami ?', 'ht');")
    verifier('connaissances (Phase 1) : aucune fiche, et l\'état le dit', (k['fiches'], k['etat']), ([], 'base_vide'))
    verifier('… le client ne cherche que dans public et client', k['audience'], ['public', 'client'])
    verifier('contexte inconnu', code(db, MARIE, 'client',
             "select public.assistant_rechercher_connaissances('admin', 'x');"), 'INVALID_CONTEXT')
    # Double authentification obligatoire : l'équipe sans code n'ouvre plus rien
    D.appareil(db, ADMIN)
    D.obj(db, ADMIN, "select public.regler_double_auth(true, 'Toute l''équipe est équipée');", 'aal2')
    verifier('double authentification obligatoire : l\'employé sans code est refusé',
             code(db, EMPLOYE, 'equipe', "select public.assistant_ouvrir_tour('equipe', null, 'Bonjour');"),
             'PERMISSION_DENIED')
    t = ouvrir(db, EMPLOYE, 'equipe', 'Bonjour', aal='aal2')
    verifier('… avec le code (aal2), il l\'ouvre', t['ok'], True)
    verifier('… le client, lui, n\'a rien à changer', ouvrir(db, JEAN, 'client', 'Bonjou')['ok'], True)
    D.obj(db, ADMIN, "select public.regler_double_auth(false, 'Retour à l''état de l''essai');", 'aal2')

    # -------------------------------------------------------------------------
    print('\nE. Les conversations')
    t1 = ouvrir(db, MARIE, 'client', 'Où est mon colis ?', cle='cle-essai-0001')
    conv = t1['conversation']
    verifier('nouvelle conversation, historique = le message', [h['contenu'] for h in t1['historique']],
             ['Où est mon colis ?'])
    t1b = ouvrir(db, MARIE, 'client', 'Où est mon colis ?', conversation=conv, cle='cle-essai-0001')
    verifier('la même requête rejouée rend le même tour, sans le compter deux fois',
             (t1b['deja'], t1b['message']), (True, t1['message']))
    clore(db, MARIE, 'client', t1['message'], 'Je n\'ai pas encore cette information.')
    verifier('un tour ne se clôt qu\'une fois',
             code(db, MARIE, 'client', "select public.assistant_clore_tour('client', %s, 'Encore');" % t1['message']),
             'TURN_ALREADY_CLOSED')
    t2 = ouvrir(db, MARIE, 'client', 'Merci', conversation=conv)
    verifier('l\'historique suit la conversation, dans l\'ordre',
             [(h['role'], h['contenu']) for h in t2['historique']],
             [('utilisateur', 'Où est mon colis ?'), ('assistant', 'Je n\'ai pas encore cette information.'),
              ('utilisateur', 'Merci')])
    clore(db, MARIE, 'client', t2['message'], None, erreur='MODEL_UNAVAILABLE')
    t3 = ouvrir(db, MARIE, 'client', 'Et maintenant ?', conversation=conv)
    verifier('un tour en erreur ne revient pas dans l\'historique',
             [h['contenu'] for h in t3['historique']],
             ['Où est mon colis ?', 'Je n\'ai pas encore cette information.', 'Et maintenant ?'])
    verifier('la conversation d\'un autre compte répond « introuvable »',
             code(db, JEAN, 'client', "select public.assistant_ouvrir_tour('client', '%s', 'Bonjour');" % conv),
             'CONVERSATION_NOT_FOUND')
    verifier('… comme une conversation qui n\'existe pas',
             code(db, JEAN, 'client', "select public.assistant_ouvrir_tour('client', "
                                      "'00000000-0000-0000-0000-000000000000', 'Bonjour');"), 'CONVERSATION_NOT_FOUND')
    verifier('… et on ne clôt pas le message d\'un autre',
             code(db, JEAN, 'client', "select public.assistant_clore_tour('client', %s, 'x');" % t3['message']),
             'MESSAGE_NOT_FOUND')
    verifier('… ni on n\'écrit dans son journal',
             code(db, JEAN, 'client', "select public.assistant_journaliser('client', '%s', '[]'::jsonb);" % conv),
             'CONVERSATION_NOT_FOUND')
    verifier('une conversation client ne se reprend pas dans le contexte de l\'équipe',
             code(db, EMPLOYE, 'equipe', "select public.assistant_ouvrir_tour('equipe', '%s', 'Bonjour');"
                  % ouvrir(db, EMPLOYE, 'client', 'Bonjour')['conversation']), 'CONVERSATION_NOT_FOUND')
    verifier('message vide', code(db, MARIE, 'client', "select public.assistant_ouvrir_tour('client', null, '   ');"),
             'MESSAGE_REQUIRED')
    verifier('message trop long (2 000 caractères au plus)',
             code(db, MARIE, 'client', "select public.assistant_ouvrir_tour('client', null, repeat('a', 2001));"),
             'MESSAGE_TOO_LONG')
    verifier('langue inconnue', code(db, MARIE, 'client',
             "select public.assistant_ouvrir_tour('client', null, 'Hola', 'pt');"), 'INVALID_LANGUAGE')
    verifier('module illisible', code(db, EMPLOYE, 'equipe',
             "select public.assistant_ouvrir_tour('equipe', null, 'Bonjour', null, 'Colis; drop');"), 'INVALID_MODULE')
    n = obj(db, MARIE, 'client', "select to_jsonb(public.assistant_journaliser('client', '%s', "
            "'[{\"evenement\":\"outil\",\"outil\":\"rechercher_connaissances\",\"empreinte\":\"%s\","
            "\"resultat\":\"OK\",\"duree_ms\":12,\"lignes\":0}]'::jsonb));" % (conv, 'a' * 64))
    verifier('journaliser un appel d\'outil', n, 1)
    verifier('un événement illisible est refusé',
             code(db, MARIE, 'client', "select public.assistant_journaliser('client', null, "
                                       "'[{\"evenement\":\"outil\",\"resultat\":\"OK\",\"outil\":\"DROP TABLE\"}]'::jsonb);"),
             'INVALID_EVENTS')
    contenu = un(db, "select count(*) from public.assistant_journal j where to_jsonb(j)::text ~* "
                     "'(colis \\?|Merci|maintenant|pre-al)';")
    verifier('le journal ne garde aucun contenu de message', contenu, '0')

    # -------------------------------------------------------------------------
    print('\nF. Limites et interrupteur')
    D.obj(db, ADMIN, "select public.assistant_regler('{\"client_par_heure\": 6}'::jsonb, 'Essai de la limite');", 'aal2')
    deja = int(un(db, "select count(*) from assistant_messages where utilisateur_id = '%s' and role = 'utilisateur';" % MARIE))
    for i in range(6 - deja):
        ouvrir(db, MARIE, 'client', 'Question %d' % i)
    r = ouvrir(db, MARIE, 'client', 'Une de trop')
    verifier('au-delà de la limite par heure : refus RATE_LIMITED et délai d\'attente',
             (r['ok'], r['code'], 60 <= r['reessayer_dans_s'] <= 3600), (False, 'RATE_LIMITED', True))
    verifier('… le refus est au journal',
             un(db, "select count(*) from assistant_journal where evenement = 'quota' and utilisateur_id = '%s';" % MARIE), '1')
    verifier('… et le message refusé n\'est pas gardé',
             un(db, "select count(*) from assistant_messages where contenu = 'Une de trop';"), '0')
    verifier('la limite d\'un client ne touche pas les autres', ouvrir(db, JEAN, 'client', 'Bonjou')['ok'], True)
    # Deux tours simultanés du même compte, à une place de la limite : un seul passe
    D.obj(db, ADMIN, "select public.assistant_regler('{\"client_par_heure\": %d}'::jsonb, 'Essai simultané');"
          % (int(un(db, "select count(*) from assistant_messages where utilisateur_id = '%s' and role = 'utilisateur';"
                     % JEAN)) + 1), 'aal2')
    resultats = []

    def tour():
        resultats.append(ouvrir(db, JEAN, 'client', 'Simultané')['ok'])
    fils = [threading.Thread(target=tour) for _ in range(4)]
    [f.start() for f in fils]
    [f.join() for f in fils]
    verifier('quatre tours simultanés à une place de la limite : un seul passe', sorted(resultats),
             [False, False, False, True])
    D.obj(db, ADMIN, "select public.assistant_regler('{\"client_par_heure\": 20, \"actif\": false}'::jsonb, "
                     "'Arrêt de l''assistant pour l''essai');", 'aal2')
    r = ouvrir(db, JEAN, 'client', 'Bonjou')
    verifier('interrupteur éteint : ASSISTANT_DISABLED, noté au journal',
             (r['ok'], r['code'], un(db, "select count(*) from assistant_journal where resultat = 'ASSISTANT_DISABLED';")),
             (False, 'ASSISTANT_DISABLED', '1'))
    D.obj(db, ADMIN, "select public.assistant_regler('{\"actif\": true}'::jsonb, 'Remise en service');", 'aal2')
    verifier('rallumé : l\'assistant répond de nouveau', ouvrir(db, GERANT, 'equipe', 'Bonjour')['ok'], True)

    # -------------------------------------------------------------------------
    print('\nG. Réglages et santé')
    verifier('régler demande settings.manage (le gérant ne l\'a pas)',
             D.erreur(db, GERANT, "select public.assistant_regler('{\"actif\": false}'::jsonb, 'motif assez long');",
                      'aal2'), 'PERMISSION_DENIED')
    verifier('régler demande un motif', D.erreur(db, ADMIN, "select public.assistant_regler('{\"actif\": false}'::jsonb, "
                                                            "'non');", 'aal2'), 'REASON_REQUIRED')
    verifier('un réglage inconnu est refusé', D.erreur(db, ADMIN, "select public.assistant_regler("
             "'{\"modele\": \"autre\"}'::jsonb, 'motif assez long');", 'aal2'), 'INVALID_SETTINGS')
    verifier('une valeur hors bornes est refusée', D.erreur(db, ADMIN, "select public.assistant_regler("
             "'{\"tours_outils_max\": 50}'::jsonb, 'motif assez long');", 'aal2'), 'INVALID_SETTINGS')
    verifier('un nombre non entier est refusé', D.erreur(db, ADMIN, "select public.assistant_regler("
             "'{\"client_par_jour\": 1.5}'::jsonb, 'motif assez long');", 'aal2'), 'INVALID_SETTINGS')
    verifier('chaque changement est dans journal_audit, avec son motif',
             un(db, "select count(*) || '|' || bool_and(motif <> '') from journal_audit where action = 'assistant.reglages';"),
             '4|true')
    s = D.obj(db, ADMIN, 'select public.assistant_sante();', 'aal2')
    verifier('santé : interrupteur, réglages, compteurs, heure',
             (s['actif'], s['reglages']['client_par_heure'], s['conversations_24h'] > 0, bool(s['lu_le'])),
             (True, 20, True, True))
    verifier('… aucun contenu de message', any('Merci' in json.dumps(x) for x in s['dernieres_24h']), False)
    verifier('santé demande audit_logs.view (le gérant ne l\'a pas)',
             D.erreur(db, GERANT, 'select public.assistant_sante();', 'aal2'), 'PERMISSION_DENIED')
    verifier('… le client non plus', D.erreur(db, MARIE, 'select public.assistant_sante();'), 'PERMISSION_DENIED')

    # -------------------------------------------------------------------------
    print('\nH. Immuabilité')
    for ordre in ("update public.assistant_journal set resultat = 'XX';", 'delete from public.assistant_journal;',
                  'truncate public.assistant_journal;', "update public.assistant_messages set contenu = 'réécrit';"):
        verifier('même au SQL Editor : %s' % ordre.split(' public')[0].strip(),
                 db.erreur('sql', ordre), 'ASSISTANT_RECORD_LOCKED')

    # -------------------------------------------------------------------------
    print('\nK. Bout en bout : le noyau des fonctions Edge, la vraie API PostgREST, la base')
    sans_modele_avant = int(un(db, "select count(*) from assistant_messages where erreur_code = 'MODEL_UNAVAILABLE';"))
    pgrst, adresse = lancer_postgrest(db)
    try:
        env = dict(os.environ, PGRST_URL=adresse, JETON_MARIE=jeton(MARIE), JETON_EMPLOYE=jeton(EMPLOYE),
                   JETON_GERANT=jeton(GERANT), JETON_FAUX=jeton(MARIE, secret='un-autre-secret-que-celui-de-la-base-0000'))
        r = subprocess.run(['node', os.path.join(ICI, 'essai-goship-ai-bout-en-bout.mjs')], capture_output=True,
                           text=True, env=env, timeout=180)
    finally:
        pgrst.terminate()
        pgrst.wait(timeout=10)
    lignes = [l.split('\t') for l in r.stdout.splitlines()]
    verifier('le banc Node tourne jusqu\'au bout', (r.returncode, r.stderr.strip()[-300:]), (0, ''))
    for l in lignes:
        if l[0] == 'VERIF':
            bon = l[1] == '1'
            print('  %s %-62s %s' % ('OK  ' if bon else 'RATÉ', l[2], l[3][:60]))
            if not bon:
                print('       %s' % l[4])
            S.RESULTATS.append(bon)
    conv = next(l[1] for l in lignes if l[0] == 'CONVERSATION')
    verifier('la conversation du client est dans la base, à son nom, question et réponse',
             un(db, "select utilisateur_id || '|' || contexte || '|' || (select string_agg(role, ',' order by id) "
                    "from assistant_messages where conversation_id = c.id) from assistant_conversations c where id = '%s';" % conv),
             '%s|client|utilisateur,assistant' % MARIE)
    verifier('le tour sans fournisseur est clos en erreur MODEL_UNAVAILABLE (un de plus)',
             int(un(db, "select count(*) from assistant_messages where erreur_code = 'MODEL_UNAVAILABLE';")) - sans_modele_avant, 1)
    verifier('le refus de l\'outil de l\'équipe est au journal de la base',
             un(db, "select count(*) from assistant_journal where utilisateur_id = '%s' and evenement = 'refus' "
                    "and outil = 'mes_permissions' and resultat = 'TOOL_NOT_ALLOWED';" % MARIE), '1')
    verifier('l\'appel de l\'employé à « mes permissions » est au journal, avec son empreinte',
             un(db, "select count(*) from assistant_journal where utilisateur_id = '%s' and evenement = 'outil' "
                    "and outil = 'mes_permissions' and empreinte ~ '^[0-9a-f]{64}$';" % EMPLOYE), '1')
    verifier('le journal de la base ne garde aucun contenu de message',
             un(db, "select count(*) from assistant_journal j where to_jsonb(j)::text ~* '(kijan|pre-al|package|tableau de bord)';"),
             '0')

    # -------------------------------------------------------------------------
    print('\nI. Suppression du compte')
    t = ouvrir(db, SOPHIE, 'client', 'Bonjour, je veux supprimer mon compte.')
    clore(db, SOPHIE, 'client', t['message'], 'Voici comment faire.')
    journal_avant = un(db, "select count(*) from assistant_journal where utilisateur_id = '%s';" % SOPHIE)
    r = jsonq(db, SOPHIE, "select public.supprimer_mon_compte('SUPPRIMER');")
    verifier('le compte est supprimé', bool(r), True)
    verifier('ses conversations et ses messages sont effacés',
             un(db, "select (select count(*) from assistant_conversations where utilisateur_id = '{s}') || '|' || "
                    "(select count(*) from assistant_messages where utilisateur_id = '{s}');".format(s=SOPHIE)), '0|0')
    verifier('le journal de l\'assistant (sans contenu) reste',
             un(db, "select count(*) from assistant_journal where utilisateur_id = '%s';" % SOPHIE), journal_avant)
    verifier('les conversations des autres restent',
             un(db, "select count(*) > 0 from assistant_conversations where utilisateur_id = '%s';" % MARIE), 't')
    verifier('un compte supprimé n\'ouvre plus l\'assistant',
             code(db, SOPHIE, 'client', "select public.assistant_ouvrir_tour('client', null, 'Bonjour');"),
             'PERMISSION_DENIED')

    # -------------------------------------------------------------------------
    print('\nJ. Rien d\'opérationnel n\'a bougé')
    apres = M.empreintes(db, sauf=tuple(TABLES) + ('journal_audit', 'clients', 'double_auth_reglage', 'profils_document',
                                                    'telephones', 'prealertes'))
    avant = {k: v for k, v in photo.items() if k in apres}
    verifier('colis, factures, paiements, historique, notifications, comptabilité… identiques', apres, avant)
    verifier('journal_audit : réglages de l\'assistant, double authentification, suppression du compte (rien d\'autre)',
             un(db, "select string_agg(distinct action, ',' order by action) from journal_audit where id > %s;"
                % journal_depart), 'assistant.reglages,client.modification,client.suppression_demandee,double_auth.reglage')

    db._psql(db.su, 'postgres', 'drop database %s with (force);' % S.BASE)
    db._psql(db.su, 'postgres', 'drop role if exists %s; drop role if exists goship_assistant_visiteur; drop role if exists faux_postgres;' % ROLE)
    print()
    print('%d vérifications, %d réussies.' % (len(S.RESULTATS), sum(S.RESULTATS)))
    sys.exit(0 if all(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
