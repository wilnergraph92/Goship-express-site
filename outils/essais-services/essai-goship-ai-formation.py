# -*- coding: utf-8 -*-
"""Éprouve la Phase 4 de GoShip AI (la formation des employés), sur une base PostgreSQL jetable.

outils/goship-ai/sql/goship-ai-formation.sql (candidat de développement, HORS de la chaîne) : les
modules de formation (versions immuables, BROUILLON → VERIFIE → RETIRE), la progression et les
tentatives de chaque compte, SÉPARÉES des données opérationnelles ; les fonctions de l'équipe
(catalogue, module, étape, questionnaire corrigé par la base, suivi) et de l'administration
(importer, relire, approuver, retirer). Même base jetable que les autres bancs (pgserver) : toute la
chaîne de outils/migrations.txt, le noyau de la Phase 1 (pour prouver que l'assistant n'y reçoit
rien), puis ce fichier. Aucune requête ne sort ; aucun fournisseur d'IA (autorisation du
15/12/2026 : Phase 4 « base jetable et mode démo »).

  A. installation : hors de la chaîne, garde, compte CREATEROLE et privilèges par défaut de
     Supabase, deux passages, contrôle, rien d'existant ne change, l'assistant n'a rien ;
  B. le contenu du dépôt : formation.py verifier, lot importé en BROUILLON, rien n'est servi
     avant l'approbation, refus de forme ;
  C. la gouvernance : qui importe, relit, approuve, retire ; immuabilité ; journal ;
  D. qui suit quoi : la permission de chaque module, rôle par rôle, client refusé ;
  E. le questionnaire : la base corrige, les bonnes réponses ne sortent jamais avant,
     tentatives immuables, bornes ;
  F. les étapes du mode « Guider » et le suivi de l'équipe (users.view) ;
  G. les langues : repli sur le français ;
  H. les réponses réelles, gardées pour comparer la copie démo (essai-assistant-navigateur.mjs) ;
  I. rien d'opérationnel n'a bougé ; aucune trace de formation dans journal_audit hors de
     l'administration du contenu.

    python3 outils/essais-services/essai-goship-ai-formation.py
"""
import glob
import importlib.util
import json
import os
import subprocess
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))
sys.dont_write_bytecode = True


def charger(nom, chemin):
    spec = importlib.util.spec_from_file_location(nom, chemin)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


G = charger('essai_goship_ai', os.path.join(ICI, 'essai-goship-ai.py'))
S, M, D = G.S, G.M, G.D
verifier, un, q = S.verifier, S.un, G.q
ADMIN, ADMIN2, MARIE, EMPLOYE, GERANT = G.ADMIN, S.ADMIN2, G.MARIE, G.EMPLOYE, G.GERANT
NOYAU = G.FICHIER
FICHIER = os.path.join(RACINE, 'outils', 'goship-ai', 'sql', 'goship-ai-formation.sql')
ATELIER = os.path.join(RACINE, 'outils', 'goship-ai', 'formation.py')
F = charger('formation', ATELIER)
EQUIPE = ['formation_catalogue', 'formation_module', 'formation_noter_etape', 'formation_repondre', 'formation_suivi',
          'formation_importer', 'formation_a_valider', 'formation_approuver', 'formation_retirer']
TABLES = ['formation_modules', 'formation_progression', 'formation_tentatives']


def J(valeur):
    return "'%s'::jsonb" % json.dumps(valeur, ensure_ascii=False).replace("'", "''")


def obj(db, compte, texte, aal='aal1'):
    return D.obj(db, compte, texte, aal)


def err(db, compte, texte, aal='aal1'):
    """Le code de l'erreur : comme le site (compte connecté, niveau de session), ou comme le SQL Editor (« sql »)."""
    return db.erreur('sql', texte) if compte == 'sql' else D.erreur(db, compte, texte, aal)


def bonnes(module):
    return {x['id']: x['bonne'] for x in module['contenu']['questions']}


def main():
    db = S.Base()
    db._psql(db.su, 'postgres', 'drop role if exists goship_assistant; drop role if exists goship_assistant_visiteur; drop role if exists goship_connaissances_import; '
                                'drop role if exists faux_postgres;')
    db.sql(S.DOUBLURES)
    db.sql(D.DOUBLURE_MFA)
    texte = open(FICHIER, encoding='utf-8').read()
    lot = F.lot()
    colis = next(m for m in lot['modules'] if m['code'] == 'colis.enregistrer')
    factures = next(m for m in lot['modules'] if m['code'] == 'factures.encaisser')

    # -------------------------------------------------------------------------
    print('A. Installation')
    verifier('le fichier n\'est PAS dans outils/migrations.txt (candidat de développement)',
             any('goship-ai' in f for f in G.CHAINE), False)
    deploy = open(os.path.join(RACINE, '.github', 'workflows', 'deploy.yml'), encoding='utf-8').read()
    verifier('… et la mise en ligne n\'en publie rien, ni la copie démo (deploy.yml exclut outils/ et docs/)',
             all(x in deploy for x in ("--exclude 'outils'", "--exclude 'docs'")), True)
    verifier('sans la chaîne : le fichier refuse de s\'installer', 'Base incomplète' in db.erreur('sql', texte), True)
    for f in G.CHAINE:
        db.fichier(M.chemin(f))
    db.fichier(NOYAU)
    comptes = ((ADMIN, 'equipe@goship.test', 'Ada Admin'), (ADMIN2, 'equipe2@goship.test', 'Alix Admin'),
               (GERANT, 'gerant@goship.test', 'Gaston Gérant'), (EMPLOYE, 'employe@goship.test', 'Emma Employée'),
               (MARIE, 'marie@exemple.com', 'Marie-Ange Dorvil'))
    for uid, email, nom in comptes:
        db.sql("""insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
                  values ('%s', '%s', now(), '{"nom_complet":"%s","pays":"HT","ville":"Pétion-Ville",
                          "telephone":"+509 3111 2222","langue":"fr"}'::jsonb);""" % (uid, email, nom))
    db.sql("select public.definir_admin('equipe@goship.test');")
    S.jsonq(db, ADMIN, "select public.changer_role('equipe2@goship.test', 'admin');")
    S.jsonq(db, ADMIN, "select public.changer_role('employe@goship.test', 'employe');")
    S.jsonq(db, ADMIN, "select public.changer_role('gerant@goship.test', 'gerant');")
    base = {'description': 'Robe', 'poids_lb': 2, 'service': 'aerien', 'pays_destination': 'HT',
            'destination': 'Pétion-Ville', 'expediteur': 'Shein', 'lieu': 'Miami (Medley), FL'}
    c1 = S.creer(db, ADMIN, dict(base, client_id=MARIE))
    S.jsonq(db, ADMIN, "select public.enregistrer_paiement('%s', %s);"
            % (c1['facture']['id'], J({'montant_usd': 4, 'moyen': 'especes'})))

    tous = [c[0] for c in comptes]
    matrice_avant = D.matrice(db, tous)
    photo = M.empreintes(db)
    journal_depart = un(db, 'select coalesce(max(id), 0) from journal_audit;')

    db.sql("""create role faux_postgres createrole nologin;
              grant usage, create on schema public to faux_postgres;
              grant usage on schema auth to faux_postgres;
              grant references on public.clients to faux_postgres;
              alter default privileges for role faux_postgres in schema public
                grant all on tables to anon, authenticated, service_role;
              alter default privileges for role faux_postgres in schema public
                grant all on functions to anon, authenticated, service_role;
              alter default privileges for role faux_postgres in schema public
                grant all on sequences to anon, authenticated, service_role;""")
    s = db.sql('set role faux_postgres;\n' + texte, echec_permis=True)
    verifier('passe sous un compte CREATEROLE non super-utilisateur, comme postgres chez Supabase',
             [l for l in s.splitlines() if l.startswith('ERROR')], [])
    verifier('privilèges par défaut de Supabase repris : aucune table de formation ouverte à un rôle d\'API',
             un(db, "select count(*) from pg_class c cross join (values ('anon'), ('authenticated'), ('service_role')) "
                    "r(role) where c.relname in (%s) and has_table_privilege(r.role, c.oid, "
                    "'select, insert, update, delete, truncate');" % ', '.join(q(t) for t in TABLES)), '0')
    verifier('… ni aucun de leurs compteurs (séquences des identifiants)',
             un(db, "select count(*) from pg_class c cross join (values ('anon'), ('authenticated'), ('service_role')) "
                    "r(role) where c.relkind = 'S' and c.relname like 'formation\\_%%' "
                    "and has_sequence_privilege(r.role, c.oid, 'usage, select, update');"), '0')
    db.sql("""reassign owned by faux_postgres to %s;
              revoke references on public.clients from faux_postgres;
              revoke usage, create on schema public from faux_postgres;
              revoke usage on schema auth from faux_postgres;
              drop owned by faux_postgres;""" % db.su)
    controle = G.ligne_controle(db.fichier(FICHIER))
    controle2 = G.ligne_controle(db.fichier(FICHIER))
    verifier('contrôle : 9 fonctions ouvertes aux comptes | 12 aides fermées | 0 anon | 0 service_role | '
             '0 assistant | 0 table', controle, '9|12|0|0|0|0')
    verifier('deuxième passage : même contrôle', controle2, controle)
    verifier('les fonctions ouvertes sont exactement celles de l\'équipe et de l\'administration',
             un(db, "select string_agg(proname, ',' order by proname) from pg_proc where proname like 'formation\\_%%' "
                    "and has_function_privilege('authenticated', oid, 'execute');"), ','.join(sorted(EQUIPE)))
    verifier('aucune table existante n\'a changé', M.empreintes(db, sauf=tuple(TABLES)), photo)
    verifier('chaque rôle garde exactement ses permissions (permissions_du_role n\'est pas touchée)',
             D.matrice(db, tous), matrice_avant)
    verifier('chaque fonction « security definer » du fichier fixe son search_path',
             un(db, "select count(*) from pg_proc where proname like 'formation\\_%%' and prosecdef "
                    "and not coalesce(proconfig::text, '') like '%%search_path=%%';"), '0')
    verifier('l\'assistant (goship_assistant) n\'atteint aucune table de formation',
             un(db, "select count(*) from pg_class c where c.relname in (%s) and has_table_privilege('goship_assistant', "
                    "c.oid, 'select, insert, update, delete, truncate');" % ', '.join(q(t) for t in TABLES)), '0')
    verifier('… ni aucune fonction de formation : par son canal, le catalogue est refusé',
             G.code(db, EMPLOYE, 'equipe', "select public.formation_catalogue();"),
             'permission denied for function formation_catalogue')
    verifier('les tables de formation ne pointent vers aucune table opérationnelle (seulement clients, pour '
             'l\'effacement avec le compte)',
             un(db, "select string_agg(distinct confrelid::regclass::text, ',' order by confrelid::regclass::text) "
                    "from pg_constraint where contype = 'f' and conrelid::regclass::text in (%s);"
                    % ', '.join(q(t) for t in TABLES)), 'clients,formation_modules')
    verifier('aucun déclencheur de la formation sur une table opérationnelle',
             un(db, "select count(*) from pg_trigger t join pg_proc p on p.oid = t.tgfoid where p.proname like "
                    "'formation\\_%%' and t.tgrelid::regclass::text not like 'formation\\_%%';"), '0')

    # -------------------------------------------------------------------------
    print('\nB. Le contenu du dépôt')
    r = subprocess.run([sys.executable, ATELIER, 'verifier'], capture_output=True, text=True)
    verifier('formation.py verifier : les modules et la copie démo sont en ordre', (r.returncode, r.stdout.strip().splitlines()[-1]),
             (0, '%d module(s), %d brouillon(s) de traduction (non importés), 0 problème(s)'
              % (len(lot['modules']), len(glob.glob(os.path.join(RACINE, 'docs', 'goship-ai', 'formation', 'brouillons',
                                                                  '*.json'))))))
    verifier('les brouillons de traduction ne sont ni dans le lot importé ni dans la copie démo (24/12/2026)',
             (sorted({m.get('langue', 'fr') for m in lot['modules']}),
              'Brouillon de traduction' in open(os.path.join(RACINE, 'outils', 'goship-ai', 'formation-demo.js'),
                                                encoding='utf-8').read()), (['fr'], False))
    verifier('aucun fichier ne déclare de statut', [m['code'] for m in lot['modules'] if 'statut' in m], [])
    # Le lot publié avec le site (assets/js/formation-lot.js, 26/12/2026) : celui que l'écran
    # « Modules de formation » charge et transmet à formation_importer
    publie = F.lire_publie()
    verifier('le lot publié avec le site est exactement le lot du dépôt (celui qu\'on importe ici)', publie == lot, True)
    verifier('avant l\'import : le catalogue est vide', obj(db, EMPLOYE, "select public.formation_catalogue('colis');")['modules'], [])
    imp = obj(db, ADMIN, "select public.formation_importer(%s, 'Import du dépôt');" % J(lot))
    verifier('l\'import crée une version BROUILLON par module',
             [x['resultat'] for x in imp['resultats']], ['importe'] * len(lot['modules']))
    verifier('… toutes en BROUILLON, version 1',
             un(db, "select string_agg(distinct statut || ':' || numero, ',') from formation_modules;"), 'BROUILLON:1')
    verifier('… et rien n\'est servi tant que l\'administration n\'a pas approuvé',
             (obj(db, EMPLOYE, "select public.formation_catalogue();")['modules'],
              err(db, EMPLOYE, "select public.formation_module('colis.enregistrer');")), ([], 'TRAINING_NOT_FOUND'))
    imp2 = obj(db, ADMIN, "select public.formation_importer(%s, 'Import du dépôt');" % J(lot))
    verifier('un second import identique ne crée rien (« deja »)', sorted(set(x['resultat'] for x in imp2['resultats'])), ['deja'])
    for nom, faux in (('une clé inconnue', dict(colis, statut='VERIFIE')),
                      ('une permission inconnue', dict(colis, permission='formation.tout')),
                      ('une bonne réponse hors des choix', dict(colis, contenu=dict(colis['contenu'], questions=[
                          dict(colis['contenu']['questions'][0], bonne=7)]))),
                      ('une bonne réponse en texte', dict(colis, contenu=dict(colis['contenu'], questions=[
                          dict(colis['contenu']['questions'][0], bonne='1')]))),
                      ('deux questions de même identifiant', dict(colis, contenu=dict(colis['contenu'], questions=[
                          colis['contenu']['questions'][0], colis['contenu']['questions'][0]]))),
                      ('aucune étape', dict(colis, contenu=dict(colis['contenu'], etapes=[])))):
        verifier('refus de forme : %s' % nom,
                 err(db, ADMIN, "select public.formation_importer(%s, 'Essai de forme');" % J({'modules': [faux]})),
                 'INVALID_TRAINING')
    verifier('… et l\'atelier du dépôt refuse aussi un montant écrit dans un module',
             any('montant' in x for x in F.erreurs_module(dict(colis, resume='Le transport coûte 5 $ la livre, voilà.'),
                                                          F.permissions_connues())), True)

    # -------------------------------------------------------------------------
    print('\nC. La gouvernance')
    for nom, compte in (('le gérant', GERANT), ('l\'employé', EMPLOYE), ('un client', MARIE)):
        verifier('%s n\'importe pas' % nom,
                 err(db, compte, "select public.formation_importer(%s, 'Essai de droit');" % J(lot)),
                 'PERMISSION_DENIED')
        verifier('%s ne relit pas les brouillons (bonnes réponses comprises)' % nom,
                 err(db, compte, "select public.formation_a_valider();"), 'PERMISSION_DENIED')
    a_valider = obj(db, ADMIN, "select public.formation_a_valider();")
    verifier('l\'administration relit les brouillons, bonnes réponses comprises',
             (len(a_valider), all('bonne' in x for v in a_valider for x in v['contenu']['questions'])),
             (len(lot['modules']), True))
    ids = {v['code']: v['id'] for v in a_valider}
    verifier('approuver sans motif : refus', err(db, ADMIN, "select public.formation_approuver(%s, '');" % ids['colis.enregistrer']),
             'REASON_REQUIRED')
    verifier('le gérant n\'approuve pas', err(db, GERANT, "select public.formation_approuver(%s, 'Relu et juste');"
                                              % ids['colis.enregistrer']), 'PERMISSION_DENIED')
    approbations = {}
    for code in ids:
        approbations[code] = obj(db, ADMIN2, "select public.formation_approuver(%s, 'Relu et conforme au système');"
                                 % ids[code])
    verifier('l\'administration approuve : VERIFIE', un(db, "select string_agg(distinct statut, ',') from formation_modules;"),
             'VERIFIE')
    verifier('… journalisé avec son motif (formation.approbation)',
             un(db, "select count(*) || ':' || min(motif) from journal_audit where action = 'formation.approbation' "
                    "and id > %s;" % journal_depart), '%d:Relu et conforme au système' % len(ids))
    verifier('approuver deux fois : refus', err(db, ADMIN, "select public.formation_approuver(%s, 'Encore une fois');"
                                                % ids['colis.enregistrer']), 'INVALID_TRANSITION')
    verifier('modifier le contenu d\'un module, même en SQL direct : refus',
             err(db, 'sql', "update formation_modules set titre = 'Autre titre' where id = %s;" % ids['colis.enregistrer']),
             'TRAINING_RECORD_LOCKED')
    verifier('changer son statut en SQL direct : refus',
             err(db, 'sql', "update formation_modules set statut = 'BROUILLON' where id = %s;" % ids['colis.enregistrer']),
             'INVALID_TRANSITION')
    verifier('effacer un module : refus', err(db, 'sql', "delete from formation_modules where id = %s;" % ids['colis.enregistrer']),
             'TRAINING_RECORD_LOCKED')
    verifier('vider la table : refus', err(db, 'sql', "truncate formation_modules cascade;"), 'TRAINING_RECORD_LOCKED')
    verifier('lire les tables directement (employé, client) : refus',
             (err(db, EMPLOYE, "select * from formation_modules;"), err(db, MARIE, "select * from formation_tentatives;")),
             ('permission denied for table formation_modules', 'permission denied for table formation_tentatives'))
    # Une nouvelle version : le brouillon remplace la version servie seulement à son approbation
    v2 = dict(colis, resume=colis['resume'] + ' Version révisée.')
    i2 = obj(db, ADMIN, "select public.formation_importer(%s, 'Révision du module colis');" % J({'modules': [v2]}))
    verifier('une version révisée arrive en BROUILLON, numéro 2', (i2['resultats'][0]['resultat'], i2['resultats'][0]['version']),
             ('importe', 2))
    verifier('… la version 1 reste servie en attendant',
             obj(db, EMPLOYE, "select public.formation_module('colis.enregistrer');")['version'], 1)
    obj(db, ADMIN2, "select public.formation_approuver(%s, 'Révision relue et juste');" % i2['resultats'][0]['id'])
    verifier('approuvée, elle remplace la version 1, retirée',
             (obj(db, EMPLOYE, "select public.formation_module('colis.enregistrer');")['version'],
              un(db, "select statut from formation_modules where code = 'colis.enregistrer' and numero = 1;")), (2, 'RETIRE'))

    # -------------------------------------------------------------------------
    print('\nD. Qui suit quoi')
    def codes(compte, onglet=None):
        return [m['code'] for m in obj(db, compte, "select public.formation_catalogue(%s);" % (q(onglet) if onglet else 'null'))['modules']]
    verifier('l\'administrateur voit tous les modules', sorted(codes(ADMIN)), sorted(ids))
    # Ce que l'employé voit se déduit du lot lui-même : chaque module dont la permission figure dans
    # la liste de son rôle (permissions_du_role), et aucun autre.
    perms_employe = set(json.loads(un(db, "select to_json(public.permissions_du_role('employe'));")))
    vus_employe = sorted(m['code'] for m in lot['modules'] if m['permission'] in perms_employe)
    verifier('l\'employé voit les modules de ses permissions, et eux seuls', sorted(codes(EMPLOYE)), vus_employe)
    verifier('… pas l\'encaissement (payments.create)', 'factures.encaisser' in vus_employe, False)
    verifier('… et ne peut pas l\'ouvrir', err(db, EMPLOYE, "select public.formation_module('factures.encaisser');"),
             'PERMISSION_DENIED')
    verifier('le gérant voit l\'encaissement', 'factures.encaisser' in codes(GERANT), True)
    verifier('les modules de l\'onglet ouvert viennent en premier',
             sorted(codes(ADMIN, 'prealertes')[:2]), sorted(m['code'] for m in lot['modules'] if m['onglet'] == 'prealertes'))
    verifier('un client : refus', err(db, MARIE, "select public.formation_catalogue();"), 'PERMISSION_DENIED')
    verifier('un visiteur sans compte : refus', err(db, 'sql', "set role anon; select public.formation_catalogue();"),
             'permission denied for function formation_catalogue')
    D.appareil(db, ADMIN2)
    verifier('double authentification : un compte protégé sans son code n\'entre pas',
             err(db, ADMIN2, "select public.formation_catalogue();"), 'PERMISSION_DENIED')
    verifier('… avec son code (aal2), il entre', len(obj(db, ADMIN2, "select public.formation_catalogue();", 'aal2')['modules']),
             len(ids))
    db.sql("delete from auth.mfa_factors where user_id = '%s';" % ADMIN2)
    verifier('onglet invalide : refus', err(db, EMPLOYE, "select public.formation_catalogue('Colis; drop');"), 'INVALID_MODULE')

    # -------------------------------------------------------------------------
    print('\nE. Le questionnaire')
    vu = obj(db, EMPLOYE, "select public.formation_module('colis.enregistrer');")
    texte_vu = json.dumps(vu, ensure_ascii=False)
    verifier('le module montré à l\'employé ne contient ni bonne réponse ni explication',
             ('"bonne"' in texte_vu, '"explication"' in texte_vu), (False, False))
    verifier('… mais ses leçons, ses étapes avec leur pourquoi, son scénario et ses questions',
             (len(vu['contenu']['lecons']), all('pourquoi' in e for e in vu['contenu']['etapes']),
              bool(vu['contenu'].get('scenario')), len(vu['contenu']['questions'])),
             (len(colis['contenu']['lecons']), True, True, len(colis['contenu']['questions'])))
    justes = bonnes(colis)
    fausses = {k: (v + 1) % len(next(x for x in colis['contenu']['questions'] if x['id'] == k)['choix']) for k, v in justes.items()}
    r1 = obj(db, EMPLOYE, "select public.formation_repondre('colis.enregistrer', %s);" % J(fausses))
    verifier('toutes fausses : 0 %, pas réussi, la correction donne la bonne réponse et l\'explication',
             (r1['score'], r1['reussie'], all(not c['juste'] and 'explication' in c for c in r1['corrections'])),
             (0, False, True))
    une_faute = dict(justes)
    premier = colis['contenu']['questions'][0]['id']
    une_faute[premier] = fausses[premier]
    r2 = obj(db, EMPLOYE, "select public.formation_repondre('colis.enregistrer', %s);" % J(une_faute))
    attendu = round(100.0 * (len(justes) - 1) / len(justes))
    verifier('une faute sur %d : %d %%, réussi si le seuil de 80 %% est atteint' % (len(justes), attendu),
             (r2['score'], r2['reussie']), (attendu, attendu >= 80))
    r3 = obj(db, EMPLOYE, "select public.formation_repondre('colis.enregistrer', %s);" % J(justes))
    verifier('tout juste : 100 %, réussi, meilleure note gardée', (r3['score'], r3['reussie'], r3['etat']['meilleur_score'],
                                                                   r3['etat']['tentatives']), (100, True, 100, 3))
    verifier('réponses incomplètes : refus', err(db, EMPLOYE, "select public.formation_repondre('colis.enregistrer', '{}'::jsonb);"),
             'ANSWERS_INCOMPLETE')
    verifier('une question inconnue : refus', err(db, EMPLOYE, "select public.formation_repondre('colis.enregistrer', %s);"
                                                 % J(dict(justes, inventee=0))), 'INVALID_INPUT')
    verifier('un choix hors bornes : refus', err(db, EMPLOYE, "select public.formation_repondre('colis.enregistrer', %s);"
                                                % J(dict(justes, **{premier: 9}))), 'INVALID_INPUT')
    verifier('un choix en texte : refus', err(db, EMPLOYE, "select public.formation_repondre('colis.enregistrer', %s);"
                                             % J(dict(justes, **{premier: 'B'}))), 'INVALID_INPUT')
    verifier('une tentative ne se modifie ni ne s\'efface',
             (err(db, 'sql', "update formation_tentatives set score = 100;"), err(db, 'sql', "delete from formation_tentatives;")),
             ('TRAINING_RECORD_LOCKED', 'TRAINING_RECORD_LOCKED'))
    db.sql("alter table formation_tentatives disable trigger formation_tentatives_immuable;"
           "insert into formation_tentatives (compte, module, reponses, bonnes, total, score, reussie) "
           "select '%s', id, '{}'::jsonb, 0, 5, 0, false from formation_modules, generate_series(1, 27) "
           "where code = 'colis.enregistrer' and statut = 'VERIFIE';"
           "alter table formation_tentatives enable trigger formation_tentatives_immuable;" % EMPLOYE)
    verifier('trente tentatives par module et par jour : la suivante est refusée',
             err(db, EMPLOYE, "select public.formation_repondre('colis.enregistrer', %s);" % J(justes)), 'TOO_MANY_ATTEMPTS')

    # -------------------------------------------------------------------------
    print('\nF. Les étapes et le suivi de l\'équipe')
    e = obj(db, GERANT, "select public.formation_noter_etape('colis.enregistrer', 2);")
    e = obj(db, GERANT, "select public.formation_noter_etape('colis.enregistrer', 1);")
    verifier('« Guider » : les étapes cochées sont gardées, dans l\'ordre, sans doublon',
             obj(db, GERANT, "select public.formation_noter_etape('colis.enregistrer', 2);")['etapes_faites'], [1, 2])
    verifier('… et se décochent', obj(db, GERANT, "select public.formation_noter_etape('colis.enregistrer', 1, false);")['etapes_faites'],
             [2])
    verifier('une étape hors du module : refus', err(db, GERANT, "select public.formation_noter_etape('colis.enregistrer', 99);"),
             'INVALID_INPUT')
    suivi = obj(db, GERANT, "select public.formation_suivi();")
    emma = next(x for x in suivi['equipe'] if x['nom'] == 'Emma Employée')
    verifier('le suivi (users.view) : la réussite de l\'employée, sans le module qu\'elle ne peut pas suivre',
             (emma['modules']['colis.enregistrer']['reussie'], 'factures.encaisser' in emma['modules']), (True, False))
    verifier('… les clients n\'y figurent pas', any(x['role'] == 'client' for x in suivi['equipe']), False)
    verifier('l\'employée ne lit pas le suivi de l\'équipe', err(db, EMPLOYE, "select public.formation_suivi();"),
             'PERMISSION_DENIED')

    # -------------------------------------------------------------------------
    print('\nG. Les langues')
    m_en = obj(db, EMPLOYE, "select public.formation_module('colis.enregistrer', 'en');")
    verifier('aucune traduction approuvée : le module français, avec le drapeau de repli', (m_en['langue'], m_en['langue_de_repli']),
             ('fr', True))
    verifier('une langue inconnue : refus', err(db, EMPLOYE, "select public.formation_catalogue(null, 'de');"), 'INVALID_LANGUAGE')

    # -------------------------------------------------------------------------
    print('\nH. Les réponses réelles, pour la copie démo (essai-assistant-navigateur.mjs)')
    # Un administrateur qui n'a encore rien fait : les mêmes appels que le panneau, sur le même contenu.
    # Le banc navigateur rejoue ces appels contre la copie démo d'api.js et compare forme et correction.
    cas = {'une_faute': une_faute, 'justes': justes}
    reel = {
        'cas': cas,
        'catalogue': obj(db, ADMIN2, "select public.formation_catalogue('colis', 'fr');"),
        'module': obj(db, ADMIN2, "select public.formation_module('colis.enregistrer', 'fr');"),
        'etape': obj(db, ADMIN2, "select public.formation_noter_etape('colis.enregistrer', 3);"),
        'une_faute': obj(db, ADMIN2, "select public.formation_repondre('colis.enregistrer', %s);" % J(une_faute)),
        'justes': obj(db, ADMIN2, "select public.formation_repondre('colis.enregistrer', %s);" % J(justes)),
        # L'écran « Modules de formation » (formation-modules.js) : import, brouillons, approbation,
        # refus, tels que la base les rend
        'gouvernance': {
            'lot': publie,
            'import': imp,
            'import_deja': imp2,
            'a_valider': a_valider,
            'approuver': approbations['colis.enregistrer'],
            'refus': {'motif': 'REASON_REQUIRED', 'deux_fois': 'INVALID_TRANSITION', 'gerant': 'PERMISSION_DENIED'}
        },
        'catalogue_employe': [m['code'] for m in obj(db, EMPLOYE, "select public.formation_catalogue('factures');")['modules']],
        'refus': {
            'incomplet': err(db, ADMIN2, "select public.formation_repondre('colis.enregistrer', '{}'::jsonb);"),
            'inconnue': err(db, ADMIN2, "select public.formation_repondre('colis.enregistrer', %s);" % J(dict(justes, inventee=0))),
            'hors_bornes': err(db, ADMIN2, "select public.formation_repondre('colis.enregistrer', %s);"
                               % J(dict(justes, **{premier: 9}))),
            'module_inconnu': err(db, ADMIN2, "select public.formation_module('colis.inexistant');"),
            'langue': err(db, ADMIN2, "select public.formation_catalogue(null, 'de');"),
            'onglet': err(db, ADMIN2, "select public.formation_catalogue('Colis; drop');"),
            'etape': err(db, ADMIN2, "select public.formation_noter_etape('colis.enregistrer', 99);"),
            'permission': err(db, EMPLOYE, "select public.formation_module('factures.encaisser');"),
            'client': err(db, MARIE, "select public.formation_catalogue();")
        }
    }
    os.makedirs(S.TRAVAIL, exist_ok=True)
    chemin = os.path.join(S.TRAVAIL, 'reponses-formation.json')
    with open(chemin, 'w', encoding='utf-8') as f:
        json.dump(reel, f, ensure_ascii=False, indent=1, default=str)
    verifier('les réponses réelles sont écrites pour le banc navigateur (%s)' % os.path.basename(chemin),
             (reel['une_faute']['score'], reel['justes']['reussie'], reel['etape']['etapes_faites']), (attendu, True, [3]))

    # -------------------------------------------------------------------------
    print('\nI. Rien d\'opérationnel n\'a bougé')
    sans_journal = lambda d: {k: v for k, v in d.items() if k != 'journal_audit'}
    verifier('colis, factures, paiements, historique, clients… identiques (le journal : ligne suivante)',
             sans_journal(M.empreintes(db, sauf=tuple(TABLES))), sans_journal(photo))
    verifier('journal_audit : seulement l\'administration du contenu (import, approbation), aucune note d\'employé',
             un(db, "select coalesce(string_agg(distinct action, ',' order by action), 'aucune') from journal_audit "
                    "where id > %s;" % journal_depart), 'formation.approbation,formation.import')
    verifier('chaque rôle garde ses permissions jusqu\'au bout', D.matrice(db, tous), matrice_avant)
    obj(db, ADMIN, "select public.formation_retirer(%s, 'Module remplacé, essai');" % ids['prealertes.traiter'])
    verifier('retirer un module : il n\'est plus servi', 'prealertes.traiter' in [m['code'] for m in obj(
        db, ADMIN, "select public.formation_catalogue();")['modules']], False)

    db._psql(db.su, 'postgres', 'drop database %s with (force);' % S.BASE)
    db._psql(db.su, 'postgres', 'drop role if exists goship_assistant; drop role if exists goship_assistant_visiteur; drop role if exists goship_connaissances_import; '
                                'drop role if exists faux_postgres;')
    print()
    print('%d vérifications, %d réussies.' % (len(S.RESULTATS), sum(S.RESULTATS)))
    sys.exit(0 if all(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
