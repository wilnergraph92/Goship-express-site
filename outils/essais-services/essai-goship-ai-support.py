# -*- coding: utf-8 -*-
"""Éprouve la Phase 7 de GoShip AI, incrément 1 : la file de l'équipe pour les demandes d'aide humaine
(outils/goship-ai/sql/goship-ai-support.sql), sur une base PostgreSQL JETABLE seulement.

Autorisation du 16/12/2026 : « Finir la Phase 6, puis la Phase 7 si tout est bon » (CI, bases jetables,
mode démo ; aucun fournisseur, aucun envoi). Le banc installe toute la chaîne de migrations, puis les
fichiers de GoShip AI (noyau, connaissances, données, formation, client, support), et vérifie :

  A. installation : refus sans la Phase 5, contrôle du fichier, rejouable, rien d'ouvert aux visiteurs
     ni à l'assistant, relance de goship-ai-client.sql sans perte ;
  B. les portes (P7-D1, 24/12/2026 : support.view, support.manage) : la matrice les donne aux bons
     rôles ; un client, un visiteur, l'assistant ne lisent ni ne changent rien ; un employé voit, prend,
     note, résout ; seuls gérant et administration ferment, rouvrent, changent la priorité, affectent ;
     personne ne traite un dossier à son propre nom ;
  C. le parcours : un dossier ouvert par un client (Phase 5) → file → pris par une personne (le client
     lit alors « pris en charge », l'assistant aussi) → résolu → fermé → rouvert ; affecter ne prend
     pas ; reprise idempotente ; transitions refusées ; notes internes jamais montrées au client ;
  D. traçabilité : historique du client, interventions immuables, journal d'audit sans texte ;
     aucune table opérationnelle touchée ; l'effacement avec le compte emporte les interventions ;
  D bis. P7-D3 (aucune priorité automatique) et P7-D5 (les 20 derniers messages dans la fiche) ;
  E. la vraie API (24/12/2026) : un serveur PostgREST local, des jetons signés comme ceux de Supabase
     Auth, chaque geste permis et refusé par HTTP ; jetons falsifiés, expirés, d'un inconnu, rôles
     prétendus dans le jeton, en-têtes de l'assistant ou du visiteur : rien ne passe.

PostgREST (section E) : le binaire indiqué par la variable POSTGREST, ou celui du PATH.

    python3 outils/essais-services/essai-goship-ai-support.py
"""
import base64
import hashlib
import hmac
import importlib.util
import json
import time
import urllib.error
import urllib.request
import os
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
ADMIN, ADMIN2, MARIE, JEAN, EMPLOYE, GERANT = G.ADMIN, S.ADMIN2, G.MARIE, G.JEAN, G.EMPLOYE, G.GERANT
SQL = os.path.join(RACINE, 'outils', 'goship-ai', 'sql')
FICHIER = os.path.join(SQL, 'goship-ai-support.sql')
CLIENT = os.path.join(SQL, 'goship-ai-client.sql')
AVANT = ['noyau', 'connaissances', 'donnees', 'formation']
# Le téléphone des clients d'essai : on le cherche en entier dans les réponses. Quatre chiffres
# seuls (« 3111 ») se retrouvent parfois par hasard dans les microsecondes d'une date ou dans un
# identifiant, et faisaient échouer le banc sans qu'aucun téléphone n'ait fuité.
TELEPHONE_JEAN = '+509 3111 2222'
EMPLOYE2 = 'e2e2e2e2-0000-4000-8000-000000000002'


def J(valeur):
    return "'%s'::jsonb" % json.dumps(valeur, ensure_ascii=False).replace("'", "''")


def equipe(db, compte, texte, aal='aal1'):
    return D.obj(db, compte, texte, aal)


def refus(db, compte, texte, aal='aal1'):
    return D.erreur(db, compte, texte, aal)


def changer(numero, action, motif=None, valeur=None):
    return 'select public.support_changer(%s, %s, %s, %s);' % (
        q(numero), q(action), q(motif) if motif else 'null', q(valeur) if valeur else 'null')


def dossier(db, compte, resume, motif='colis', cle=None):
    return G.obj(db, compte, 'client', "select public.assistant_demander_dossier('client', null, %s, %s, null, 'fr', %s);"
                 % (q(motif), q(resume), q(cle) if cle else 'null'))


def jeton_libre(charge, secret=None):
    """Un jeton HS256 avec la charge qu'on veut (essais de falsification) ; signé du secret de la base jetable."""
    b64 = lambda o: base64.urlsafe_b64encode(o).rstrip(b'=').decode()
    h = b64(json.dumps({'alg': 'HS256', 'typ': 'JWT'}).encode())
    p = b64(json.dumps(charge).encode())
    return h + '.' + p + '.' + b64(hmac.new((secret or G.SECRET).encode(), (h + '.' + p).encode(), hashlib.sha256).digest())


def http(adresse, fonction, corps, jeton=None, entetes=None):
    """(statut HTTP, « ok » ou le code de la base) pour un appel RPC."""
    tetes = {'Content-Type': 'application/json', 'Accept': 'application/json'}
    if jeton:
        tetes['Authorization'] = 'Bearer ' + jeton
    tetes.update(entetes or {})
    demande = urllib.request.Request(adresse + '/rpc/' + fonction, method='POST', headers=tetes,
                                     data=json.dumps(corps).encode())
    try:
        with urllib.request.urlopen(demande, timeout=20) as r:
            return r.status, json.loads(r.read() or b'null')
    except urllib.error.HTTPError as e:
        texte = e.read()
        try:
            corps = json.loads(texte or b'null')
        except ValueError:
            corps = {'message': texte.decode(errors='replace')}
        message = corps.get('message', '') if isinstance(corps, dict) else ''
        if isinstance(corps, dict) and corps.get('code') == '42501' and not message.isupper():
            message = 'permission denied'
        if isinstance(corps, dict) and str(corps.get('code', '')).startswith('PGRST3'):
            message = 'JWT refusé'
        return e.code, message


def operationnel(empreintes):
    return {k: v for k, v in empreintes.items()
            if not k.startswith(('assistant_', 'connaissance', 'support_', 'formation_')) and k != 'journal_audit'}


def main():
    db = S.Base()
    db._psql(db.su, 'postgres', 'drop role if exists goship_assistant; drop role if exists goship_assistant_visiteur; '
                                'drop role if exists goship_connaissances_import; drop role if exists faux_postgres;')
    db.sql(S.DOUBLURES)
    db.sql(D.DOUBLURE_MFA)
    texte = open(FICHIER, encoding='utf-8').read()
    controle = texte[texte.rindex('\nselect (select count(*)'):]

    print('A. Installation')
    verifier('le fichier n\'est PAS dans outils/migrations.txt (candidat de développement)',
             any('goship-ai' in f for f in G.CHAINE), False)
    # P7-D1 : la recopie de permissions_du_role qui porte support.* ferme la chaîne, après les candidates
    def definition(fichier):
        t = open(M.chemin(fichier), encoding='utf-8').read()
        i = t.index('create or replace function public.permissions_du_role(p_role text)')
        return t[i:t.index('$$;', i) + 3]
    verifier('P7-D1 : supabase-permissions-support.sql ferme la chaîne, après les candidates du Centre de communication',
             (G.CHAINE[-1], G.CHAINE[-2].startswith('migrations-candidates/')),
             ('supabase-permissions-support.sql', True))
    verifier('… sa recopie de permissions_du_role est celle de supabase.sql, mot pour mot ; naissance, suivi-externe '
             'et compta aussi',
             [definition(f) == definition('supabase.sql') for f in ('supabase-permissions-support.sql',
              'supabase-naissance.sql', 'supabase-suivi-externe.sql', 'supabase-compta.sql')], [True] * 4)
    for f in G.CHAINE:
        sortie = db.fichier(M.chemin(f))
    verifier('… son contrôle de fin : t | t | t | f | f',
             [l for l in sortie.splitlines() if '|' in l][-1].replace(' ', ''), 't|t|t|f|f')
    for nom in AVANT:
        db.fichier(os.path.join(SQL, 'goship-ai-%s.sql' % nom))
    verifier('sans la Phase 5 (goship-ai-client.sql) : il refuse de s\'installer',
             'Base incomplète' in db.erreur('sql', texte), True)
    db.fichier(CLIENT)
    # P7-D1 : une matrice sans support.* (une base pas encore à jour) ; tout est annulé avec l'erreur
    sans_support = ("begin;\ncreate or replace function public.permissions_du_role(p_role text) returns text[] "
                    "language sql immutable set search_path = '' as $f$ select array['clients.view', 'clients.edit']"
                    "::text[] $f$;\n")
    verifier('P7-D1 : sans support.view / support.manage dans la matrice, il refuse de s\'installer',
             'Matrice des permissions sans support.view' in db.erreur('sql', sans_support + texte), True)
    verifier('… et la matrice de la chaîne reste entière (l\'essai est annulé)',
             un(db, "select ('support.manage' = any (public.permissions_du_role('admin')))::text;"), 'true')
    db.fichier(FICHIER)
    verifier('contrôle : table fermée, aucun droit d\'API, trois fonctions d\'équipe, rien aux visiteurs ni à l\'assistant',
             db.sql(controle).splitlines()[-1].strip(), '1|1|0|0|3|0|0')
    verifier('rejouable : relancé, aucune erreur, même contrôle',
             ([l for l in db.sql(texte, echec_permis=True).splitlines() if l.startswith('ERROR')],
              db.sql(controle).splitlines()[-1].strip()), ([], '1|1|0|0|3|0|0'))
    verifier('… les colonnes de la Phase 5 restent ; quatre colonnes de suivi ajoutées',
             un(db, "select string_agg(column_name, ',' order by column_name) from information_schema.columns "
                    "where table_name = 'support_dossiers' and column_name in ('assigne_a', 'pris_le', 'resolu_le', "
                    "'ferme_le', 'resume', 'statut');"), 'assigne_a,ferme_le,pris_le,resolu_le,resume,statut')

    comptes = ((ADMIN, 'equipe@goship.test', 'Ada Admin'), (ADMIN2, 'equipe2@goship.test', 'Alix Admin'),
               (GERANT, 'gerant@goship.test', 'Gaston Gérant'), (EMPLOYE, 'employe@goship.test', 'Emma Employée'),
               (EMPLOYE2, 'employe2@goship.test', 'Eric Employé'), (MARIE, 'marie@exemple.com', 'Marie-Ange Dorvil'),
               (JEAN, 'jean@exemple.com', 'Jean Pierre'))
    for uid, email, nom in comptes:
        db.sql("""insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
                  values ('%s', '%s', now(), '{"nom_complet":"%s","pays":"HT","ville":"Jacmel",
                          "telephone":"+509 3111 2222","langue":"fr"}'::jsonb);""" % (uid, email, nom))
    db.sql("select public.definir_admin('equipe@goship.test');")
    for email, role in (('equipe2@goship.test', 'admin'), ('employe@goship.test', 'employe'),
                        ('employe2@goship.test', 'employe'), ('gerant@goship.test', 'gerant')):
        S.jsonq(db, ADMIN, "select public.changer_role('%s', '%s');" % (email, role))
    photo = operationnel(M.empreintes(db))

    # Deux demandes de Marie, une de Jean, une d'un employé à son propre nom (même porte que la Phase 5)
    d1 = dossier(db, MARIE, 'Mon colis n\'est pas arrivé, merci de vérifier.', cle='banc-support-1')['dossier']
    d2 = dossier(db, MARIE, 'Je conteste le montant de ma facture.', motif='reclamation')['dossier']
    d3 = dossier(db, JEAN, 'Je ne reçois pas les e-mails de suivi.', motif='compte')['dossier']
    n1, n2, n3 = d1['numero'], d2['numero'], d3['numero']
    verifier('trois demandes ouvertes par la Phase 5, statut « ouvert »',
             [d['statut'] for d in (d1, d2, d3)], ['ouvert'] * 3)

    print('\nB. Les portes (P7-D1 : support.view, support.manage)')
    verifier('la matrice : support.view à l\'employé, au gérant, à l\'administration ; support.manage aux deux '
             'derniers ; rien au client',
             un(db, "select string_agg(r || ':' || ('support.view' = any (public.permissions_du_role(r)))::text || ':' "
                    "|| ('support.manage' = any (public.permissions_du_role(r)))::text, ',' order by r) "
                    "from unnest(array['admin', 'client', 'employe', 'gerant']) r;"),
             'admin:true:true,client:false:false,employe:true:false,gerant:true:true')
    verifier('support_droit ne lit plus clients.view / clients.edit',
             un(db, "select (prosrc like '%support.view%' and prosrc like '%support.manage%' "
                    "and prosrc not like '%clients.%')::text from pg_proc where proname = 'support_droit';"), 'true')
    verifier('un client ne lit pas la file, ne lit pas une fiche, ne change rien',
             [refus(db, MARIE, x) for x in ('select public.support_file();', "select public.support_fiche(%s);" % q(n1),
                                            changer(n1, 'prendre'))], ['PERMISSION_DENIED'] * 3)
    verifier('l\'assistant (contexte client, rôle goship_assistant) n\'a aucune de ces fonctions',
             [G.code(db, MARIE, 'client', x).split(':')[0] for x in ('select public.support_file();',
                                                                    changer(n1, 'prendre'))],
             ['permission denied for function support_file', 'permission denied for function support_changer'])
    verifier('… ni les visiteurs (anon) ni service_role',
             un(db, "select count(*) from pg_proc p, (values ('anon'), ('service_role'), ('goship_assistant_visiteur')) "
                    "r(role) where p.proname like 'support\\_%%' and has_function_privilege(r.role, p.oid, 'execute');"),
             '0')
    f = equipe(db, EMPLOYE, 'select public.support_file();')
    verifier('un employé lit la file : trois actives, sans e-mail ni téléphone du client',
             (f['total'], f['compteurs']['ouvert'], 'email' in json.dumps(f) or TELEPHONE_JEAN in json.dumps(f),
              f['dossiers'][0]['demandeur']['nom']), (3, 3, False, 'Marie-Ange Dorvil'))
    verifier('… mais ne ferme, ne rouvre, ne change la priorité, n\'affecte pas',
             [refus(db, EMPLOYE, changer(n1, a, 'Essai du banc', v)) for a, v in
              (('fermer', None), ('rouvrir', None), ('priorite', 'haute'), ('affecter', EMPLOYE2))],
             ['PERMISSION_DENIED'] * 4)
    verifier('filtres inconnus ou faux refusés',
             [refus(db, EMPLOYE, 'select public.support_file(%s);' % J(x)) for x in
              ({'statut': 'perdu'}, {'client': MARIE}, {'assigne': 'lui'})], ['INVALID_FILTER'] * 3)

    print('\nC. Le parcours')
    verifier('avant toute prise : le client lit « ouvert », pas pris en charge',
             [(x['numero'], x['pris_en_charge']) for x in G.obj(db, MARIE, 'client',
                                                                 "select public.assistant_mes_dossiers('client');")
              ['donnees']['dossiers'] if x['numero'] == n1], [(n1, False)])
    p = equipe(db, EMPLOYE, changer(n1, 'prendre'))
    verifier('un employé prend la demande pour lui : « pris en charge », à son nom',
             (p['statut'], p['assigne_a']['nom'], p['deja']), ('pris_en_charge', 'Emma Employée', False))
    verifier('… le client et l\'assistant le lisent alors (statut honnête, posé par une personne)',
             [x['pris_en_charge'] for x in G.obj(db, MARIE, 'client', "select public.assistant_mes_dossiers('client');")
              ['donnees']['dossiers'] if x['numero'] == n1], [True])
    verifier('… reprise par la même personne : le même dossier, rien de plus (« deja »)',
             (equipe(db, EMPLOYE, changer(n1, 'prendre'))['deja'],
              un(db, "select count(*) from support_interventions i join support_dossiers d on d.id = i.dossier_id "
                     "where d.numero = %s;" % q(n1))), (True, '1'))
    verifier('… un collègue ne la prend pas à sa place ; il ne la résout pas non plus',
             [refus(db, EMPLOYE2, changer(n1, 'prendre')), refus(db, EMPLOYE2, changer(n1, 'resoudre', 'Fini pour moi'))],
             ['INVALID_TRANSITION', 'PERMISSION_DENIED'])
    equipe(db, EMPLOYE, changer(n1, 'noter', 'Appelé la cliente, colis retrouvé au dépôt.'))
    verifier('une note interne : dans la fiche de l\'équipe, jamais chez le client ni dans le journal',
             (equipe(db, EMPLOYE, 'select public.support_fiche(%s);' % q(n1))['interventions'][-1]['note'],
              'dépôt' in json.dumps(G.obj(db, MARIE, 'client', "select public.assistant_mes_dossiers('client');"),
                                    ensure_ascii=False),
              un(db, "select coalesce(bool_or(to_jsonb(j)::text like '%%dépôt%%'), false) from journal_audit j "
                     "where action like 'support.%%';") == 'true'),
             ('Appelé la cliente, colis retrouvé au dépôt.', False, False))
    verifier('résoudre sans motif : refusé ; avec : « résolu »',
             (refus(db, EMPLOYE, changer(n1, 'resoudre')),
              equipe(db, EMPLOYE, changer(n1, 'resoudre', 'Colis remis à la cliente'))['statut']),
             ('REASON_REQUIRED', 'resolu'))
    verifier('… fermé par le gérant, puis rouvert (plus personne ne l\'a), puis l\'employé le reprend',
             (equipe(db, GERANT, changer(n1, 'fermer', 'Rien de plus à faire'))['statut'],
              (lambda r: [r['statut'], r['assigne_a']])(equipe(db, GERANT, changer(n1, 'rouvrir', 'La cliente rappelle'))),
              equipe(db, EMPLOYE, changer(n1, 'prendre'))['statut']),
             ('ferme', ['ouvert', None], 'pris_en_charge'))
    verifier('transitions refusées : prendre une demande prise, résoudre une ouverte, fermer deux fois',
             [refus(db, EMPLOYE2, changer(n1, 'prendre')), refus(db, EMPLOYE, changer(n3, 'resoudre', 'Trop tôt')),
              (equipe(db, ADMIN2, changer(n3, 'fermer', 'Doublon')) and refus(db, ADMIN2, changer(n3, 'fermer', 'Encore')))],
             ['INVALID_TRANSITION', 'INVALID_TRANSITION', 'INVALID_TRANSITION'])
    a = equipe(db, GERANT, changer(n2, 'affecter', 'Dossier de facturation', EMPLOYE2))
    verifier('affecter à un collègue ne prend pas : toujours « ouvert », confié à lui',
             (a['statut'], a['assigne_a']['nom']), ('ouvert', 'Eric Employé'))
    verifier('… un autre employé ne la prend pas ; le collègue désigné la prend',
             (refus(db, EMPLOYE, changer(n2, 'prendre')), equipe(db, EMPLOYE2, changer(n2, 'prendre'))['statut']),
             ('ALREADY_ASSIGNED', 'pris_en_charge'))
    verifier('affecter à un client, au demandeur, à un inconnu : refusé',
             [refus(db, GERANT, changer(n2, 'affecter', 'Essai du banc', x)) for x in (JEAN, MARIE, 'pas-un-uuid')],
             ['INVALID_ASSIGNEE'] * 3)
    r = equipe(db, GERANT, changer(n2, 'affecter', 'Le gérant reprend', EMPLOYE))
    verifier('réaffecter une demande prise : elle repasse « ouverte » pour le nouveau (il doit la prendre)',
             (r['statut'], r['assigne_a']['nom'], r['pris_le']), ('ouvert', 'Emma Employée', None))
    h = equipe(db, ADMIN2, changer(n2, 'priorite', 'Réclamation sur un montant', 'haute'))
    verifier('priorité haute : en tête de la file ; même priorité refusée',
             (h['priorite'], equipe(db, EMPLOYE, 'select public.support_file();')['dossiers'][0]['numero'],
              refus(db, ADMIN2, changer(n2, 'priorite', 'Encore haute', 'haute'))),
             ('haute', n2, 'INVALID_TRANSITION'))
    filtres = equipe(db, EMPLOYE, 'select public.support_file(%s);' % J({'assigne': 'moi'}))
    verifier('filtre « à moi » et compteurs',
             (sorted(x['numero'] for x in filtres['dossiers']), filtres['compteurs']['a_moi'],
              filtres['compteurs']['ferme']), (sorted([n1, n2]), 2, 1))
    moi = dossier(db, EMPLOYE, 'Mon propre colis est en retard.', motif='colis')['dossier']['numero']
    verifier('personne ne traite une demande à son propre nom',
             refus(db, EMPLOYE, changer(moi, 'prendre')), 'PERMISSION_DENIED')

    print('\nD. Traçabilité')
    fiche = equipe(db, ADMIN, 'select public.support_fiche(%s);' % q(n1))
    verifier('l\'historique du client suit chaque statut, avec son auteur',
             [x['statut'] for x in fiche['historique']],
             ['ouvert', 'pris_en_charge', 'resolu', 'ferme', 'ouvert', 'pris_en_charge'])
    verifier('… les interventions de l\'équipe, dans l\'ordre',
             [x['action'] for x in fiche['interventions']], ['prise', 'note', 'statut', 'statut', 'statut', 'prise'])
    verifier('une intervention ne se modifie pas (SQL Editor) ; un dossier ne change pas de texte',
             ['SUPPORT_RECORD_LOCKED' in db.erreur('sql', x) for x in (
                 "update support_interventions set note = 'réécrite' where id = 1;",
                 "update support_dossiers set resume = 'réécrit' where numero = %s;" % q(n1))], [True, True])
    verifier('le journal d\'audit : chaque geste, sans texte (ni résumé, ni note, ni motif)',
             (un(db, "select count(*) from journal_audit where action like 'support.dossier.%%' and action <> "
                     "'support.dossier.creation';"),
              un(db, "select bool_or(to_jsonb(j)::text ~ '(dépôt|cliente|montant|Doublon)') from journal_audit j "
                     "where action like 'support.dossier.%%';")), ('11', 'f'))
    verifier('aucune table opérationnelle touchée', operationnel(M.empreintes(db)), photo)
    marie_dossiers = un(db, "select count(*) from support_interventions i join support_dossiers d on d.id = i.dossier_id "
                            "where d.demandeur_id = '%s';" % MARIE)
    db.sql("delete from support_dossiers where demandeur_id = '%s';" % MARIE)
    verifier('l\'effacement avec le compte emporte aussi les interventions (aucune trace orpheline)',
             (marie_dossiers != '0', un(db, "select count(*) from support_interventions i where not exists "
                                            "(select 1 from support_dossiers d where d.id = i.dossier_id);")),
             (True, '0'))
    db.fichier(CLIENT)
    verifier('goship-ai-client.sql relancé : le contrôle reste, les colonnes de suivi aussi',
             (db.sql(controle).splitlines()[-1].strip(),
              un(db, "select count(*) from information_schema.columns where table_name = 'support_dossiers' "
                     "and column_name = 'assigne_a';")), ('1|1|0|0|3|0|0', '1'))

    print('\nD bis. Décisions P7-D3 et P7-D5 (24/12/2026)')
    rec = dossier(db, JEAN, 'Je conteste le montant facturé pour mon colis.', motif='reclamation')['dossier']
    verifier('P7-D3 : une réclamation naît en priorité « normale » (aucune priorité automatique)',
             un(db, "select priorite from support_dossiers where numero = %s;" % q(rec['numero'])), 'normale')
    verifier('P7-D3 : seule support_changer écrit la priorité (aucune autre fonction, aucun déclencheur)',
             un(db, "select string_agg(distinct proname, ',' order by proname) from pg_proc "
                    "where pronamespace = 'public'::regnamespace and prosrc ~* 'priorite\\s*=\\s*[^=]' "
                    "and prosrc ~* 'update\\s+public\\.support_dossiers';"), 'support_changer')
    t = G.ouvrir(db, JEAN, 'client', 'Bonjour, message numéro 0 de la conversation.')
    for i in range(1, 25):
        db.sql("insert into assistant_messages (conversation_id, utilisateur_id, contexte, role, contenu) "
               "values ('%s', '%s', 'client', 'utilisateur', 'message numéro %d de la conversation');"
               % (t['conversation'], JEAN, i))
    d5 = G.obj(db, JEAN, 'client', "select public.assistant_demander_dossier('client', '%s', 'colis', %s, null, 'fr', null);"
               % (t['conversation'], q('Mon colis est en retard, voir la conversation.')))['dossier']['numero']
    conv = equipe(db, EMPLOYE, 'select public.support_fiche(%s);' % q(d5))['conversation']
    textes = json.dumps(conv, ensure_ascii=False)
    verifier('P7-D5 : la fiche montre les 20 derniers messages de la conversation, pas plus',
             (len(conv), 'numéro 24 ' in textes, 'numéro 4 ' in textes, 'numéro 5 ' in textes), (20, True, False, True))

    print('\nE. La vraie API PostgREST (HTTP, jetons signés)')
    nj = dossier(db, JEAN, 'Mon colis est bloqué à la douane, que faire ?', motif='colis')['dossier']['numero']
    audit_avant = un(db, "select count(*) from journal_audit where action like 'support.dossier.%%';")
    proc, adresse = G.lancer_postgrest(db)
    try:
        t = {c: G.jeton(c) for c in (ADMIN, GERANT, EMPLOYE, EMPLOYE2, JEAN)}
        corps = lambda action, motif=None, valeur=None: {'p_numero': nj, 'p_action': action, 'p_motif': motif,
                                                          'p_valeur': valeur}
        st, f = http(adresse, 'support_file', {}, t[EMPLOYE])
        verifier('employé : la file par HTTP (200), la demande de Jean dedans, sans e-mail ni téléphone',
                 (st, nj in [d['numero'] for d in f['dossiers']], '@' in json.dumps(f) or TELEPHONE_JEAN in json.dumps(f)),
                 (200, True, False))
        st, fi = http(adresse, 'support_fiche', {'p_numero': nj}, t[EMPLOYE])
        verifier('employé : la fiche par HTTP (200)', (st, fi.get('numero') if isinstance(fi, dict) else fi), (200, nj))
        verifier('client : ni file, ni fiche, ni changement par HTTP',
                 [http(adresse, fn, c, t[JEAN])[1] for fn, c in (('support_file', {}), ('support_fiche', {'p_numero': nj}),
                                                                ('support_changer', corps('prendre')))],
                 ['PERMISSION_DENIED'] * 3)
        verifier('sans jeton (anon) : refusé par la base (aucun droit d\'exécution)',
                 [http(adresse, fn, c)[1] for fn, c in (('support_file', {}), ('support_changer', corps('prendre')))],
                 ['permission denied'] * 2)
        verifier('jeton signé d\'un autre secret (administrateur prétendu) : refusé par PostgREST',
                 http(adresse, 'support_file', {}, jeton_libre(
                     {'role': 'authenticated', 'aud': 'authenticated', 'sub': ADMIN, 'aal': 'aal2',
                      'exp': int(time.time()) + 3600}, secret='un-autre-secret-' + 'x' * 40)), (401, 'JWT refusé'))
        verifier('jeton expiré de l\'administrateur : refusé par PostgREST',
                 http(adresse, 'support_file', {}, jeton_libre(
                     {'role': 'authenticated', 'aud': 'authenticated', 'sub': ADMIN, 'exp': int(time.time()) - 60})),
                 (401, 'JWT refusé'))
        verifier('jeton du client avec un rôle prétendu (app_metadata, user_role, permissions) : rien de plus',
                 http(adresse, 'support_changer', corps('fermer', 'Je ferme moi-même'), jeton_libre(
                     {'role': 'authenticated', 'aud': 'authenticated', 'sub': JEAN, 'exp': int(time.time()) + 3600,
                      'app_metadata': {'role': 'admin'}, 'user_role': 'admin',
                      'permissions': ['support.manage', 'support.view']}))[1], 'PERMISSION_DENIED')
        verifier('jeton d\'un compte inconnu : refusé',
                 http(adresse, 'support_file', {}, G.jeton('99999999-9999-4999-8999-999999999999'))[1], 'PERMISSION_DENIED')
        verifier('jeton service_role (signé du vrai secret) : aucune fonction de la file',
                 http(adresse, 'support_file', {}, jeton_libre({'role': 'service_role', 'exp': int(time.time()) + 3600}))[1],
                 'permission denied')
        verifier('employé avec l\'en-tête de l\'assistant (contexte equipe) : le rôle de l\'assistant n\'a pas la file',
                 http(adresse, 'support_file', {}, t[EMPLOYE], {'x-goship-assistant': 'equipe'})[1], 'permission denied')
        verifier('… en-tête visiteur sans jeton : non plus',
                 http(adresse, 'support_file', {}, None, {'x-goship-assistant': 'visiteur',
                                                         'x-goship-visiteur': 'aaaaaaaa-1111-4111-8111-111111111111'})[1],
                 'permission denied')
        verifier('employé : ni fermer, ni priorité, ni affecter par HTTP',
                 [http(adresse, 'support_changer', c, t[EMPLOYE])[1] for c in
                  (corps('fermer', 'Essai HTTP'), corps('priorite', 'Essai HTTP', 'haute'),
                   corps('affecter', 'Essai HTTP', EMPLOYE2))], ['PERMISSION_DENIED'] * 3)
        verifier('administration : affecter au client demandeur refusé ; à un employé, accepté (reste « ouvert »)',
                 (http(adresse, 'support_changer', corps('affecter', 'Essai HTTP', JEAN), t[ADMIN])[1],
                  (lambda r: (r[0], r[1]['statut'], r[1]['assigne_a']['nom']))(
                      http(adresse, 'support_changer', corps('affecter', 'Confié par HTTP', EMPLOYE), t[ADMIN]))),
                 ('INVALID_ASSIGNEE', (200, 'ouvert', 'Emma Employée')))
        verifier('administration : priorité haute (200)',
                 (lambda r: (r[0], r[1]['priorite']))(http(adresse, 'support_changer',
                                                            corps('priorite', 'Douane, client inquiet', 'haute'), t[ADMIN])),
                 (200, 'haute'))
        verifier('un autre employé ne la prend pas ; l\'employé désigné la prend (200, « pris en charge »)',
                 (http(adresse, 'support_changer', corps('prendre'), t[EMPLOYE2])[1],
                  (lambda r: (r[0], r[1]['statut']))(http(adresse, 'support_changer', corps('prendre'), t[EMPLOYE]))),
                 ('ALREADY_ASSIGNED', (200, 'pris_en_charge')))
        verifier('employé : note interne puis résolution (200, 200) ; résoudre sans motif refusé',
                 (http(adresse, 'support_changer', corps('noter', 'Appelé la douane : papiers demandés.'), t[EMPLOYE])[0],
                  http(adresse, 'support_changer', corps('resoudre'), t[EMPLOYE])[1],
                  (lambda r: (r[0], r[1]['statut']))(http(adresse, 'support_changer',
                                                           corps('resoudre', 'Papiers envoyés au client'), t[EMPLOYE]))),
                 (200, 'REASON_REQUIRED', (200, 'resolu')))
        verifier('gérant : fermer (200)', (lambda r: (r[0], r[1]['statut']))(
            http(adresse, 'support_changer', corps('fermer', 'Rien de plus à faire'), t[GERANT])), (200, 'ferme'))
        verifier('action inconnue par HTTP : refusée',
                 http(adresse, 'support_changer', corps('supprimer', 'Essai HTTP'), t[ADMIN])[1], 'INVALID_TRANSITION')
        verifier('le client lit « fermé » par sa lecture à lui, sans la note interne',
                 (lambda r: (r[0], [d['statut'] for d in r[1] if d['numero'] == nj],
                             'douane :' in json.dumps(r[1], ensure_ascii=False)))(
                     http(adresse, 'mes_dossiers_support', {}, t[JEAN])), (200, ['ferme'], False))
    finally:
        proc.terminate()
        proc.wait(timeout=10)
    verifier('journal d\'audit : chaque geste réussi par HTTP (6), sans texte',
             (int(un(db, "select count(*) from journal_audit where action like 'support.dossier.%%';")) - int(audit_avant),
              un(db, "select coalesce(bool_or(to_jsonb(j)::text ~ '(douane|Douane|papiers|Papiers)'), false) "
                     "from journal_audit j where action like 'support.dossier.%%';")), (6, 'f'))
    verifier('aucune table opérationnelle touchée par les appels HTTP', operationnel(M.empreintes(db)), photo)

    print('\n%d vérifications, %d réussies.' % (len(S.RESULTATS), sum(S.RESULTATS)))
    return 0 if all(S.RESULTATS) else 1


if __name__ == '__main__':
    sys.exit(main())
