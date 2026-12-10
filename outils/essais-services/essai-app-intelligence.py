# -*- coding: utf-8 -*-
"""Éprouve GoShip App Intelligence (outils/supabase-app-intelligence.sql), sur une base jetable.

Même base jetable que essai-double-auth.py (pgserver), toute la chaîne de outils/migrations.txt
jusqu'à ce fichier. Aucune requête ne sort : ni Google Play, ni App Store, ni aucun fournisseur.
  A. place dans la chaîne (après supabase-courriels-bloques.sql, avant les candidats du
     Communication Center), garde d'une base incomplète, deux passages, contrôle, aucune
     donnée existante changée ;
  B. le verrou du propriétaire : liste fermée, même session que le tableau de bord (code s'il a un
     appareil vérifié ou si la double authentification est obligatoire), deux titulaires au plus, journal ;
     administrateur, gérant, employé, client et visiteur refusés, avec la même phrase ;
  C. l'ingestion : lots, doublons, visiteurs (trois noms seulement), horloge, propriétés
     filtrées, plafonds, équipe ignorée (même sans son code), plateforme figée, attribution ;
  D. l'agrégation et ai_activite sur une période passée connue (DAU, WAU, MAU, actifs,
     inactifs, jamais vus, rétention masquée, filtre de plateforme) ;
  E. les lectures métier (inscriptions, commandes, pré-alertes, installations, entonnoir,
     synthèse) contre un calcul indépendant ; bornes refusées ; aucune donnée personnelle ;
  F. supprimer_mon_compte efface les traces de l'application (lignes anonymes fusionnées) ;
  G. l'import des stores : fermé à tous les rôles d'API, rejouable, journal immuable ;
  H. les alertes : nées éteintes, réglées avec motif et journal, levées une fois ;
  I. la purge des durées de conservation et le travailleur ;
  J. les réponses que lit l'onglet du tableau de bord (Phase F) : les clés dont il se sert, ses
     phrases dans la liste à traduire ; elles sont gardées pour essai-app-intelligence-navigateur.mjs ;
  K. la mesure du volume (octets par événement, durée de l'agrégation sur 100 000 événements).

Depuis la racine du site :

    python3 outils/essais-services/essai-app-intelligence.py
"""
import importlib.util
import json
import os
import sys
import time
import uuid
from datetime import datetime, timedelta, timezone

ICI = os.path.dirname(os.path.abspath(__file__))
# Pas de dossier __pycache__ à côté des essais : il partirait en ligne avec le site.
sys.dont_write_bytecode = True
_spec = importlib.util.spec_from_file_location('essai_double_auth', os.path.join(ICI, 'essai-double-auth.py'))
D = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(D)
M, S = D.M, D.S

ADMIN, ADMIN2, MARIE, JEAN, EMPLOYE, GERANT = D.ADMIN, D.ADMIN2, D.MARIE, D.JEAN, D.EMPLOYE, D.GERANT
verifier, jsonq, un = S.verifier, S.jsonq, S.un
session, val, obj, erreur = D.session, D.val, D.obj, D.erreur
CHAINE = M.CHAINE
NOUVEAU = 'supabase-app-intelligence.sql'

# Des clients de plus, pour l'activité d'une période passée (K1 à K5), les seuils de masquage
# et l'effacement (SOPHIE)
K = ['dddddddd-0000-0000-0000-0000000000%02d' % i for i in range(1, 6)]
SOPHIE = '33333333-3333-3333-3333-333333333333'
NOUVEAUX = ['44444444-0000-0000-0000-0000000000%02d' % i for i in range(1, 7)]

LECTURES = ['ai_synthese()', 'ai_inscriptions()', 'ai_commandes()', 'ai_prealertes()', 'ai_activite()',
            'ai_store()', 'ai_installations()', 'ai_funnel()', 'ai_sante()', 'ai_alertes()',
            "regler_alerte_ai('baisse_actifs', '{}'::jsonb, 'motif assez long')",
            "marquer_alertes_ai_vues(array[1]::bigint[])"]


def instant(decalage=timedelta()):
    return (datetime.now(timezone.utc) + decalage).strftime('%Y-%m-%dT%H:%M:%S.%fZ')


def evt(nom, decalage=timedelta(), proprietes=None, ident=None):
    e = {'id': ident or str(uuid.uuid4()), 'nom': nom, 'survenu_le': instant(decalage)}
    if proprietes is not None:
        e['proprietes'] = proprietes
    return e


def lot(installation, plateforme, evenements, version='1.4.0'):
    return {'installation_id': installation, 'plateforme': plateforme, 'version_app': version,
            'evenements': evenements}


def sql_json(valeur):
    return "'%s'::jsonb" % json.dumps(valeur, ensure_ascii=False).replace("'", "''")


def envoyer(db, compte, le_lot, aal='aal1'):
    """Comme l'application : un lot, d'un visiteur (compte None) ou d'un compte connecté."""
    texte = 'select public.enregistrer_evenements_app(%s);' % sql_json(le_lot)
    if compte is None:
        return jsonq(db, None, texte)
    return obj(db, compte, texte, aal)


def refus(db, compte, le_lot, aal='aal1'):
    texte = 'select public.enregistrer_evenements_app(%s);' % sql_json(le_lot)
    if compte is None:
        return db.erreur(None, texte)
    return erreur(db, compte, texte, aal)


def lire(db, fonction, filtres=None, compte=ADMIN):
    """Une lecture du propriétaire (session aal2)."""
    arg = sql_json(filtres) if filtres is not None else ''
    return obj(db, compte, 'select public.%s(%s);' % (fonction, arg), 'aal2')


def jour_sd(db, decalage_jours=0):
    return un(db, "select public.jour_sd(now()) + %d;" % decalage_jours)


def une(db, texte):
    """Une seule exécution (S.un exécute deux fois : à éviter pour ce qui écrit)."""
    lignes = [l for l in db.sql(texte).splitlines() if l.strip()]
    return lignes[-1].strip() if lignes else ''


def ligne_controle(sortie):
    """La ligne de données du contrôle final, affiché en tableau par psql."""
    lignes = sortie.splitlines()
    i = max(n for n, l in enumerate(lignes) if l.startswith('---'))
    return '|'.join(c.strip() for c in lignes[i + 1].split('|'))


def ignores(db, raison):
    return un(db, "select coalesce(sum(nombre), 0) from public.app_ignores_jour where raison = '%s';" % raison)


def compte(db, uid, email, nom):
    db.sql("""insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
              values ('%s', '%s', now(), '{"nom_complet":"%s","pays":"HT","ville":"Pétion-Ville",
                      "telephone":"+509 3000 0000","langue":"fr"}'::jsonb);""" % (uid, email, nom))


def ajouter_historique(db, installation, plateforme, client, nom, jour, heure=15):
    """Un événement passé, écrit comme s'il était arrivé ce jour-là (l'ingestion refuse au-delà de 7 jours)."""
    db.sql("""insert into public.app_installations (id, plateforme, premiere_vue_le, derniere_vue_le, client_id)
              values ('{i}', '{p}', ('{j}'::date + time '{h}:00') at time zone 'America/Santo_Domingo',
                      ('{j}'::date + time '{h}:00') at time zone 'America/Santo_Domingo', {c})
              on conflict (id) do update set premiere_vue_le = least(app_installations.premiere_vue_le,
                                                                     excluded.premiere_vue_le);
              insert into public.app_evenements (id, installation_id, client_id, nom, plateforme, survenu_le, recu_le)
              values (gen_random_uuid(), '{i}', {c}, '{n}', '{p}',
                      ('{j}'::date + time '{h}:00') at time zone 'America/Santo_Domingo',
                      ('{j}'::date + time '{h}:00') at time zone 'America/Santo_Domingo');"""
           .format(i=installation, p=plateforme, c="'%s'" % client if client else 'null', n=nom, j=jour, h=heure))


def main():
    db = S.Base()
    db.sql(S.DOUBLURES)
    db.sql(D.DOUBLURE_MFA)

    # -------------------------------------------------------------------------
    print('A. Place dans la chaîne, installation')
    verifier('ce fichier est dans outils/migrations.txt', NOUVEAU in CHAINE, True)
    i = CHAINE.index(NOUVEAU)
    verifier('juste après supabase-courriels-bloques.sql', CHAINE[i - 1], 'supabase-courriels-bloques.sql')
    # D'autres migrations confirmées peuvent le suivre (supabase-compta-tableau.sql) : la règle
    # est qu'il passe avant le premier candidat, pas qu'il le touche
    premier = next((j for j, f in enumerate(CHAINE) if f.startswith('migrations-candidates/')), len(CHAINE))
    verifier('avant les candidats du Communication Center (D11 corrigée)', i < premier, True)
    verifier('aucun candidat avant lui', [f for f in CHAINE[:i] if f.startswith('migrations-candidates/')], [])
    for f in CHAINE[:i]:
        db.fichier(M.chemin(f))
    comptes = [(ADMIN, 'equipe@goship.test', 'Ada Admin'), (ADMIN2, 'equipe2@goship.test', 'Alix Admin'),
               (GERANT, 'gerant@goship.test', 'Gaston Gérant'), (EMPLOYE, 'employe@goship.test', 'Emma Employée'),
               (MARIE, 'marie@exemple.com', 'Marie-Ange Dorvil'), (JEAN, 'jean@exemple.com', 'Jean Pierre'),
               (SOPHIE, 'sophie@exemple.com', 'Sophie Joseph')]
    comptes += [(k, 'k%d@exemple.com' % n, 'Client K%d' % n) for n, k in enumerate(K, 1)]
    for uid, email, nom in comptes:
        compte(db, uid, email, nom)
    db.sql("select public.definir_admin('equipe@goship.test'); select public.definir_admin('equipe2@goship.test');")
    jsonq(db, ADMIN, "select public.changer_role('employe@goship.test', 'employe');")
    jsonq(db, ADMIN, "select public.changer_role('gerant@goship.test', 'gerant');")
    base_colis = {'description': 'Robe', 'poids_lb': 2, 'service': 'aerien', 'pays_destination': 'HT',
                  'destination': 'Pétion-Ville', 'expediteur': 'Shein', 'lieu': 'Miami (Medley), FL'}
    S.creer(db, ADMIN, dict(base_colis, client_id=JEAN))
    avant = M.empreintes(db)

    # La garde : une base sans le fichier qui le précède est refusée, rien n'est créé
    db.sql('alter function public.lire_causes_blocages(integer) rename to lire_causes_blocages_cache;')
    sortie = db.erreur('sql', open(M.chemin(NOUVEAU), encoding='utf-8').read())
    verifier('base incomplète : le fichier refuse de s\'installer', 'Base incomplète' in sortie, True)
    verifier('… et ne crée rien', un(db, "select to_regclass('public.app_evenements') is null;"), 't')
    db.sql('alter function public.lire_causes_blocages_cache(integer) rename to lire_causes_blocages;')

    controle = ligne_controle(db.fichier(M.chemin(NOUVEAU)))
    controle2 = ligne_controle(db.fichier(M.chemin(NOUVEAU)))
    verifier('contrôle : 11 tables fermées, 12 lectures, 6 règles éteintes, une porte visiteur, pas de tâche',
             controle, '11|t|12|6|enregistrer_evenements_app|0|0')
    verifier('deuxième passage : même contrôle', controle2, controle)
    apres = M.empreintes(db, sauf=('app_proprietaires', 'app_installations', 'app_evenements', 'app_activite_jour',
                                   'app_attributions', 'app_ignores_jour', 'store_metriques_jour',
                                   'store_correspondances', 'store_synchronisations', 'ai_alertes_regles',
                                   'ai_alertes'))
    verifier('aucune donnée existante changée par les deux passages',
             sorted(t for t in avant if avant[t] != apres.get(t)), [])
    verifier('supprimer_mon_compte n\'est pas redéfinie (un déclencheur sur clients.supprime_le)',
             un(db, "select count(*) from pg_trigger where tgname = 'effacer_traces_app' and not tgisinternal;"), '1')
    verifier('aucune fonction ne fait de requête sortante (pg_net)',
             un(db, """select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                       where n.nspname = 'public' and (p.proname like 'ai\\_%' or p.proname like 'app\\_%'
                             or p.proname like 'store\\_%' or p.proname in ('enregistrer_evenements_app',
                             'importer_metriques_store', 'agreger_activite_app', 'purger_app_intelligence',
                             'travailler_app_intelligence', 'evaluer_alertes_ai', 'effacer_traces_app'))
                         and p.prosrc ~* 'net\\.http|http_(get|post)';"""), '0')

    # -------------------------------------------------------------------------
    print('\nB. Le verrou du propriétaire')
    verifier('sans titulaire, l\'administrateur avec son code ne voit rien',
             erreur(db, ADMIN, 'select public.ai_synthese();', 'aal2'), 'PERMISSION_DENIED')
    verifier('ai_est_proprietaire : non, sans erreur', val(db, ADMIN, 'select public.ai_est_proprietaire();', 'aal2'), 'f')
    verifier('un titulaire sans motif est refusé',
             'check' in db.erreur('sql', "insert into public.app_proprietaires (user_id, motif) values ('%s', 'x');"
                                  % ADMIN).lower(), True)
    db.sql("insert into public.app_proprietaires (user_id, motif) values ('%s', 'Titulaire App Intelligence');" % ADMIN)
    verifier('titulaire avec son code (aal2) : la synthèse s\'ouvre',
             'periode' in lire(db, 'ai_synthese'), True)
    # D1 révisée le 10/12/2026 : la même règle que le reste du tableau de bord
    # (session_double_auth_ok), plus « aal2 quel que soit le réglage »
    verifier('la double authentification n\'est pas obligatoire au départ',
             un(db, 'select obligatoire from public.double_auth_reglage;'), 'f')
    verifier('titulaire sans appareil vérifié, sans code (aal1) : la synthèse s\'ouvre',
             'periode' in obj(db, ADMIN, 'select public.ai_synthese();', 'aal1'), True)
    verifier('… et ai_est_proprietaire dit oui', val(db, ADMIN, 'select public.ai_est_proprietaire();', 'aal1'), 't')
    verifier('titulaire sans appareil, jeton sans « aal » (ancienne session) : ouvert aussi',
             'PERMISSION_DENIED' in db.erreur(ADMIN, 'select public.ai_synthese();'), False)
    D.appareil(db, ADMIN, 'unverified')
    verifier('un appareil inscrit mais pas vérifié ne change rien',
             'periode' in obj(db, ADMIN, 'select public.ai_synthese();', 'aal1'), True)
    D.appareil(db, ADMIN)
    verifier('titulaire avec un appareil vérifié, sans code (aal1) : refusé',
             erreur(db, ADMIN, 'select public.ai_synthese();', 'aal1'), 'PERMISSION_DENIED')
    verifier('… et ai_est_proprietaire dit non, sans erreur',
             val(db, ADMIN, 'select public.ai_est_proprietaire();', 'aal1'), 'f')
    verifier('titulaire avec un appareil vérifié et son code (aal2) : ouvert',
             'periode' in lire(db, 'ai_synthese'), True)
    db.sql("delete from auth.mfa_factors where user_id = '%s';" % ADMIN)
    db.sql('update public.double_auth_reglage set obligatoire = true;')
    verifier('double authentification obligatoire : titulaire sans code refusé, même sans appareil',
             erreur(db, ADMIN, 'select public.ai_synthese();', 'aal1'), 'PERMISSION_DENIED')
    verifier('… et ouvert avec son code', 'periode' in lire(db, 'ai_synthese'), True)
    db.sql('update public.double_auth_reglage set obligatoire = false;')
    for nom, qui in (('le second administrateur', ADMIN2), ('le gérant', GERANT), ('l\'employé', EMPLOYE),
                     ('un client', MARIE)):
        verifier('%s, avec son code : refusé partout' % nom,
                 sorted(set(erreur(db, qui, 'select public.%s;' % f, 'aal2') for f in LECTURES)),
                 ['PERMISSION_DENIED'])
    verifier('un visiteur ne peut appeler aucune lecture',
             sorted(set(db.erreur(None, 'select public.%s;' % f)[:17] for f in LECTURES + ['ai_est_proprietaire()'])),
             ['permission denied'])
    phrase = lambda qui: [l for l in session(db, qui, 'select public.ai_synthese();', 'aal2', True).splitlines()
                          if l.startswith('DETAIL')]
    verifier('la même phrase pour un administrateur et un client (elle ne dit pas qui est titulaire)',
             phrase(ADMIN2) == phrase(MARIE) and phrase(MARIE) == ['DETAIL:  Cette vue est réservée.'], True)
    verifier('ai_est_proprietaire : oui pour le titulaire, non pour un client',
             (val(db, ADMIN, 'select public.ai_est_proprietaire();', 'aal2'),
              val(db, MARIE, 'select public.ai_est_proprietaire();', 'aal2')), ('t', 'f'))
    db.sql("insert into public.app_proprietaires (user_id, motif) values ('%s', 'Second titulaire');" % ADMIN2)
    verifier('un troisième titulaire est refusé',
             db.erreur('sql', "insert into public.app_proprietaires (user_id, motif) values ('%s', 'Troisième');"
                       % GERANT), 'OWNER_LIMIT')
    verifier('une ligne ne se modifie pas',
             db.erreur('sql', "update public.app_proprietaires set motif = 'Changé ici' where user_id = '%s';" % ADMIN2),
             'RECORD_LOCKED')
    db.sql("delete from public.app_proprietaires where user_id = '%s';" % ADMIN2)
    verifier('journal : deux ajouts (avec leur motif) et un retrait',
             db.sql("""select string_agg(action || ':' || coalesce(motif, ''), ',' order by id) from public.journal_audit
                       where action like 'app_proprietaire.%';""").splitlines()[-1],
             'app_proprietaire.ajout:Titulaire App Intelligence,app_proprietaire.ajout:Second titulaire,'
             'app_proprietaire.retrait:')
    verifier('les tables restent fermées, même au titulaire',
             session(db, ADMIN, 'select count(*) from public.app_evenements;', 'aal2', True)[:25],
             'ERROR:  permission denied')
    verifier('aucun événement encore : l\'activité dit « non suivie »',
             lire(db, 'ai_activite')['actifs'], {'valeur': None, 'suivi': False, 'source': 'app',
                                                 'fiabilite': 'indisponible', 'raison': 'aucun événement reçu'})

    # -------------------------------------------------------------------------
    print('\nC. Ingestion')
    tel = str(uuid.uuid4())
    premiers = [evt('app_opened', proprietes={'froid': True}), evt('session_started'), evt('registration_started')]
    verifier('un visiteur : ouverture, session, inscription commencée',
             envoyer(db, None, lot(tel, 'android', premiers)), {'recus': 3, 'ignores': 0, 'doublons': 0})
    verifier('le même lot renvoyé : trois doublons, rien de compté deux fois',
             envoyer(db, None, lot(tel, 'android', premiers)), {'recus': 0, 'ignores': 0, 'doublons': 3})
    verifier('un visiteur ne peut rien envoyer d\'autre (suivi consulté)',
             envoyer(db, None, lot(tel, 'android', [evt('tracking_viewed', proprietes={'ecran': 'suivi'})])),
             {'recus': 0, 'ignores': 1, 'doublons': 0})
    verifier('… compté « anonyme »', ignores(db, 'anonyme'), '1')
    verifier('un nom inconnu est ignoré',
             envoyer(db, None, lot(tel, 'android', [evt('purchase_completed')]))['ignores'], 1)
    verifier('l\'horloge : 1 h dans le futur, 8 jours en arrière, ignorés',
             envoyer(db, None, lot(tel, 'android', [evt('app_opened', timedelta(hours=1)),
                                                    evt('app_opened', timedelta(days=-8))]))['ignores'], 2)
    verifier('… 5 minutes dans le futur et 6 jours en arrière, acceptés',
             envoyer(db, None, lot(tel, 'android', [evt('app_opened', timedelta(minutes=5)),
                                                    evt('app_opened', timedelta(days=-6))]))['recus'], 2)
    verifier('un identifiant illisible est ignoré',
             envoyer(db, None, lot(tel, 'android', [dict(evt('app_opened'), id='pas-un-uuid')]))['ignores'], 1)
    verifier('raisons comptées : horloge 2, inconnu 1, illisible 1',
             (ignores(db, 'horloge'), ignores(db, 'inconnu'), ignores(db, 'illisible')), ('2', '1', '1'))
    verifier('la plateforme d\'une installation ne change pas',
             refus(db, None, lot(tel, 'ios', [evt('app_opened')])), 'INSTALLATION_PLATFORM_MISMATCH')
    verifier('… et rien n\'est écrit',
             un(db, "select count(*) from public.app_evenements where plateforme = 'ios';"), '0')
    verifier('51 événements : lot refusé',
             refus(db, None, lot(str(uuid.uuid4()), 'ios', [evt('app_opened') for _ in range(51)])), 'BATCH_TOO_LARGE')
    verifier('plus de 32 Ko : lot refusé',
             refus(db, None, lot(str(uuid.uuid4()), 'ios', [evt('app_opened', proprietes={'x': 'y' * 33000})])),
             'BATCH_TOO_LARGE')
    for titre, mauvais in (('sans plateforme', {'installation_id': tel, 'evenements': []}),
                           ('plateforme inconnue', lot(tel, 'windows', [])),
                           ('installation illisible', lot('telephone-1', 'android', [])),
                           ('événements qui ne sont pas une liste', dict(lot(tel, 'android', []), evenements={}))):
        verifier('lot %s : refusé' % titre, refus(db, None, mauvais), 'INVALID_BATCH')

    # Les propriétés : seules les permises, avec une valeur permise
    regle = un(db, 'select type from public.notification_regles order by type limit 1;')
    tel_m = str(uuid.uuid4())
    envoyer(db, MARIE, lot(tel_m, 'ios', [
        evt('app_opened', proprietes={'froid': False, 'email': 'marie@exemple.com', 'mot_de_passe': 'secret'}),
        evt('login_completed', proprietes={'methode': 'facebook'}),
        evt('tracking_viewed', proprietes={'ecran': 'colis', 'numero': 'GSE-1234-AB'}),
        evt('invoice_viewed', proprietes={'ecran': 'detail', 'montant': 40}),
        evt('notification_opened', proprietes={'type': regle}),
        evt('notification_opened', proprietes={'type': 'pas_une_regle'})], version='1.4.0-tres-longue-version-x'))
    props = db.sql("""select string_agg(nom || '=' || proprietes::text, ' ; ' order by nom, proprietes::text)
                      from public.app_evenements where client_id = '%s';""" % MARIE).splitlines()[-1]
    verifier('propriétés filtrées : ni e-mail, ni mot de passe, ni numéro, ni montant, ni valeur inconnue', props,
             'app_opened={"froid": false} ; invoice_viewed={"ecran": "detail"} ; login_completed={} ; '
             'notification_opened={"type": "%s"} ; notification_opened={} ; tracking_viewed={"ecran": "colis"}' % regle)
    verifier('aucun texte personnel n\'est stocké',
             un(db, "select count(*) from public.app_evenements where proprietes::text ~* '@|secret|GSE-';"), '0')
    verifier('la version est coupée à 20 signes',
             un(db, "select max(length(version_app)) from public.app_installations;"), '20')
    verifier('le compte est rattaché à son installation',
             un(db, "select client_id from public.app_installations where id = '%s';" % tel_m), MARIE)
    verifier('les événements du visiteur d\'avant restent anonymes',
             un(db, "select count(*) from public.app_evenements where installation_id = '%s' and client_id is not null;"
                % tel), '0')

    # L'équipe n'est pas mesurée, avec ou sans son code
    D.appareil(db, EMPLOYE)
    verifier('l\'employé (appareil vérifié, session sans code) : tout ignoré, sans erreur',
             envoyer(db, EMPLOYE, lot(str(uuid.uuid4()), 'android', [evt('scanner_opened'), evt('app_opened')])),
             {'recus': 0, 'ignores': 2, 'doublons': 0})
    verifier('l\'administrateur avec son code : ignoré aussi',
             envoyer(db, ADMIN, lot(str(uuid.uuid4()), 'web', [evt('scanner_opened')]), 'aal2')['recus'], 0)
    verifier('… compté « equipe », et aucune installation créée pour eux',
             (ignores(db, 'equipe'), un(db, "select count(*) from public.app_installations where client_id in ('%s', '%s');"
                                       % (EMPLOYE, ADMIN))), ('3', '0'))

    # Les plafonds sur 24 heures glissantes
    tel_p = str(uuid.uuid4())
    envoyer(db, None, lot(tel_p, 'android', [evt('app_opened')]))
    db.sql("""insert into public.app_evenements (id, installation_id, nom, plateforme, survenu_le)
              select gen_random_uuid(), '%s', 'app_opened', 'android', now() from generate_series(1, 298);""" % tel_p)
    verifier('visiteur : 300 événements par installation et par 24 h, le reste ignoré',
             envoyer(db, None, lot(tel_p, 'android', [evt('app_opened') for _ in range(3)])),
             {'recus': 1, 'ignores': 2, 'doublons': 0})
    tel_q = str(uuid.uuid4())
    envoyer(db, JEAN, lot(tel_q, 'android', [evt('app_opened')]))
    db.sql("""insert into public.app_evenements (id, installation_id, client_id, nom, plateforme, survenu_le)
              select gen_random_uuid(), '%s', '%s', 'app_opened', 'android', now() from generate_series(1, 498);"""
           % (tel_q, JEAN))
    verifier('compte connecté : 500', envoyer(db, JEAN, lot(tel_q, 'android', [evt('app_opened') for _ in range(3)])),
             {'recus': 1, 'ignores': 2, 'doublons': 0})
    verifier('… compté « plafond »', ignores(db, 'plafond'), '4')
    db.sql("delete from public.app_evenements where installation_id in ('%s', '%s');" % (tel_p, tel_q))

    # Le plafond global des visiteurs (posé avant la Phase C) : 10 000 événements et 2 000
    # nouvelles installations sans compte sur 24 heures ; un client connecté n'est pas concerné.
    tel_g = str(uuid.uuid4())
    envoyer(db, None, lot(tel_g, 'android', [evt('app_opened')]))
    # Juste sous le plafond, quels que soient les événements sans compte des sections précédentes
    deja = int(un(db, "select count(*) from public.app_evenements where client_id is null "
                      "and recu_le >= now() - interval '24 hours';"))
    db.sql("""insert into public.app_evenements (id, installation_id, nom, plateforme, survenu_le)
              select gen_random_uuid(), '%s', 'app_opened', 'android', now() from generate_series(1, %d);"""
           % (tel_g, 9999 - deja))
    tel_h = str(uuid.uuid4())
    envoyer(db, None, lot(tel_h, 'ios', [evt('app_opened')]))
    verifier('visiteurs : 10 000 événements sans compte sur 24 h, tous appareils confondus',
             envoyer(db, None, lot(tel_h, 'ios', [evt('app_opened') for _ in range(3)])),
             {'recus': 0, 'ignores': 3, 'doublons': 0})
    tel_i = str(uuid.uuid4())
    verifier('… au-delà, un nouvel appareil sans compte n\'est même pas créé',
             (envoyer(db, None, lot(tel_i, 'web', [evt('app_opened')]))['recus'],
              un(db, "select count(*) from public.app_installations where id = '%s';" % tel_i)), (0, '0'))
    verifier('… un client connecté n\'est pas concerné',
             envoyer(db, JEAN, lot(str(uuid.uuid4()), 'android', [evt('app_opened')]))['recus'], 1)
    verifier('… compté « plafond_global »', ignores(db, 'plafond_global'), '4')
    db.sql("delete from public.app_evenements where installation_id in ('%s', '%s');" % (tel_g, tel_h))
    db.sql("""insert into public.app_installations (id, plateforme, version_app)
              select gen_random_uuid(), 'android', 'essai-plafond' from generate_series(1, 2000);""")
    verifier('2 000 nouvelles installations sans compte sur 24 h : la suivante est refusée sans rien créer',
             (envoyer(db, None, lot(tel_i, 'web', [evt('app_opened')]))['recus'],
              un(db, "select count(*) from public.app_installations where id = '%s';" % tel_i)), (0, '0'))
    verifier('… une installation déjà connue continue d\'être reçue',
             envoyer(db, None, lot(tel_g, 'android', [evt('app_opened')]))['recus'], 1)
    db.sql("delete from public.app_installations where version_app = 'essai-plafond';")

    # L'attribution de plateforme : le premier événement gagne, seulement pour soi
    nouveau = NOUVEAUX[0]
    compte(db, nouveau, 'nouveau@exemple.com', 'Nadia Nouvelle')
    envoyer(db, nouveau, lot(str(uuid.uuid4()), 'ios', [evt('registration_completed', proprietes={'methode': 'email'})]))
    envoyer(db, nouveau, lot(str(uuid.uuid4()), 'android', [evt('registration_completed')]))
    verifier('inscription attribuée à la première plateforme (iOS)',
             un(db, "select plateforme from public.app_attributions where fait = 'inscription' and fait_id = '%s';"
                % nouveau), 'ios')
    db.sql("update public.clients set cree_le = now() - interval '2 days' where id = '%s';" % JEAN)
    envoyer(db, JEAN, lot(str(uuid.uuid4()), 'web', [evt('registration_completed')]))
    verifier('un compte inscrit depuis plus de 24 h ne s\'attribue pas d\'inscription',
             un(db, "select count(*) from public.app_attributions where fait_id = '%s';" % JEAN), '0')
    db.sql("update public.clients set cree_le = now() where id = '%s';" % JEAN)
    session(db, MARIE, "select public.creer_prealerte(null, 'SHEIN', 'Robe', 'SHEINMARIE01', 25, 'aerien');")
    session(db, JEAN, "select public.creer_prealerte(null, 'eBay', 'Montre', 'EBAYJEAN0001', 40, 'aerien');")
    pa_marie = un(db, "select id from public.prealertes where client_id = '%s';" % MARIE)
    pa_jean = un(db, "select id from public.prealertes where client_id = '%s';" % JEAN)
    fantome = str(uuid.uuid4())
    envoyer(db, MARIE, lot(tel_m, 'ios', [evt('prealert_created', proprietes={'prealerte_id': pa_marie}),
                                          evt('prealert_created', proprietes={'prealerte_id': pa_jean}),
                                          evt('prealert_created', proprietes={'prealerte_id': fantome})]))
    verifier('pré-alerte attribuée à iOS ; celle d\'un autre client, jamais',
             db.sql("select string_agg(fait_id::text || ':' || plateforme, ',') from public.app_attributions "
                    "where fait = 'prealerte';").splitlines()[-1], '%s:ios' % pa_marie)
    verifier('un visiteur ne lit aucune table',
             db.erreur(None, 'select count(*) from public.app_installations;')[:17], 'permission denied')

    # -------------------------------------------------------------------------
    print('\nD. Agrégation et activité, sur une période passée connue')
    A = jour_sd(db, -200)          # fin de la période : il y a 200 jours
    jour = lambda n: un(db, "select '%s'::date + %d;" % (A, n))
    for k in K:
        db.sql("update public.clients set cree_le = now() - interval '300 days' where id = '%s';" % k)
    i1, i2, i3, i5, ix = (str(uuid.uuid4()) for _ in range(5))
    for nom, j in (('tracking_viewed', 0), ('tracking_viewed', -3), ('app_opened', 0), ('session_started', 0)):
        ajouter_historique(db, i1, 'android', K[0], nom, jour(j))
    for nom in ('app_opened', 'session_started'):
        ajouter_historique(db, i2, 'ios', K[1], nom, jour(-1))       # ouvre, ne fait rien de significatif
    ajouter_historique(db, i3, 'android', K[2], 'invoice_viewed', jour(-40))   # actif il y a longtemps
    ajouter_historique(db, i5, 'ios', K[4], 'prealert_created', jour(-10))
    ajouter_historique(db, ix, 'android', None, 'app_opened', jour(0))          # un visiteur
    ajouter_historique(db, i3, 'android', K[2], 'tracking_viewed', jour(5))     # APRÈS la période : K3 reste inactif
    n = une(db, "select public.agreger_activite_app('%s'::date - 60, '%s'::date + 10);" % (A, A))
    etat = "select md5(string_agg((to_jsonb(a) - 'id' - 'calcule_le')::text, '|' " \
           "order by jour, installation_id, client_id)) from public.app_activite_jour a;"
    e1 = un(db, etat)
    verifier('agrégation : une ligne par jour, installation et compte (7)', n, '7')
    verifier('relancée : le même résultat',
             (une(db, "select public.agreger_activite_app('%s'::date - 60, '%s'::date + 10);" % (A, A)), un(db, etat)),
             (n, e1))
    act = lire(db, 'ai_activite', {'du': jour(-29), 'au': A})
    verifier('DAU, WAU, MAU (activité significative seulement)',
             (act['dau']['valeur'], act['wau']['valeur'], act['mau']['valeur']), (1, 1, 2))
    verifier('une variation contre zéro vaut null, jamais l\'infini',
             (act['dau']['precedente'], act['dau']['variation']), (0, None))
    verifier('ont ouvert l\'application, sessions', (act['ont_ouvert']['valeur'], act['sessions']['valeur']), (3, 2))
    verifier('actifs, inactifs, jamais vus : rien d\'après la fin de la période',
             (act['actifs_dans_l_app'], act['inactifs'], act['jamais_vus']), (2, 2, 1))
    verifier('rétention : 4 installations, taux masqués (moins de 5 par mois)',
             (sum(r['taille'] for r in act['retention']), {r['j1']['masque'] for r in act['retention']}), (4, {True}))
    verifier('30 jours dans la série', len(act['par_jour']), 30)
    verifier('fiabilité : « quart_heure » (instrumentation de plus de 30 jours)', act['fiabilite'], 'quart_heure')
    ios = lire(db, 'ai_activite', {'du': jour(-29), 'au': A, 'plateforme': 'ios'})
    verifier('filtre iOS : MAU 1, ouvertures 1', (ios['mau']['valeur'], ios['ont_ouvert']['valeur']), (1, 1))
    verifier('plateforme « inconnue » : sans objet pour l\'activité',
             lire(db, 'ai_activite', {'plateforme': 'inconnue'})['actifs']['suivi'], False)

    # -------------------------------------------------------------------------
    print('\nE. Lectures métier')
    for uid in NOUVEAUX[1:]:
        compte(db, uid, '%s@exemple.com' % uid[-2:], 'Client %s' % uid[-2:])
    S.creer(db, ADMIN, dict(base_colis, client_id=JEAN))
    S.creer(db, ADMIN, dict(base_colis, client_id=NOUVEAUX[1]))
    debut = jour_sd(db, -29)
    fin = jour_sd(db)
    ins = lire(db, 'ai_inscriptions')
    attendu = int(un(db, "select count(*) from public.clients where role = 'client' and public.jour_sd(cree_le) "
                         "between '%s' and '%s';" % (debut, fin)))
    verifier('inscriptions sur 30 jours = calcul indépendant', ins['inscriptions']['valeur'], attendu)
    verifier('par plateforme : 1 iOS, le reste « inconnue »', ins['par_plateforme'],
             {'ios': 1, 'inconnue': attendu - 1})
    verifier('filtre iOS : 1', lire(db, 'ai_inscriptions', {'plateforme': 'ios'})['inscriptions']['valeur'], 1)
    cmd = lire(db, 'ai_commandes')
    verifier('commandes : 3 colis rattachés à un client', cmd['commandes']['valeur'], 3)
    verifier('premières commandes 2, clients récurrents 1',
             (cmd['premieres_commandes']['valeur'], cmd['clients_recurrents']), (2, 1))
    verifier('conversion inscription → commande : %d inscrits, 2 ont commandé' % attendu,
             cmd['conversion_inscription_commande'], {'valeur': round(2 / attendu, 4), 'masque': False})
    verifier('sur iOS (1 inscrit) : taux masqué',
             lire(db, 'ai_commandes', {'plateforme': 'ios'})['conversion_inscription_commande'],
             {'valeur': None, 'masque': True})
    pa = lire(db, 'ai_prealertes')
    verifier('pré-alertes : 2 ; 2 clients ; 0 devenue colis',
             (pa['prealertes']['valeur'], pa['clients_avec_prealerte'], pa['devenues_colis']), (2, 2, 0))
    verifier('créées dans l\'application puis disparues : 1 (l\'identifiant inconnu)',
             pa['creees_dans_l_app_puis_supprimees'], 1)
    inst = lire(db, 'ai_installations')
    verifier('installations vues par GoShip (30 jours), familles des stores vides',
             (inst['installations_app']['valeur'], inst['familles']),
             (int(un(db, "select count(*) from public.app_installations where public.jour_sd(premiere_vue_le) "
                         "between '%s' and '%s';" % (debut, fin))), []))
    fun = lire(db, 'ai_funnel')
    periode_inst = ("select i.id from public.app_installations i where public.jour_sd(i.premiere_vue_le) "
                    "between '%s' and '%s'" % (debut, fin))
    verifier('entonnoir de l\'application = calcul indépendant (installations de la période)',
             (fun['app']['premiere_ouverture'], fun['app']['debut_inscription'], fun['app']['inscription']),
             (int(un(db, 'select count(*) from (%s) x;' % periode_inst)),
              int(un(db, "select count(distinct installation_id) from public.app_evenements where nom = "
                         "'registration_started' and installation_id in (%s);" % periode_inst)),
              int(un(db, "select count(*) from (select distinct installation_id, client_id from public.app_evenements "
                         "where nom = 'registration_completed' and installation_id in (%s)) x;" % periode_inst))))
    verifier('… et aucun taux entre la partie application et la partie store',
             [k for k in fun if 'taux' in k or 'conversion' in k], [])
    syn = lire(db, 'ai_synthese')
    sans_heure = lambda m: {k: v for k, v in m.items() if k != 'mis_a_jour_le'}
    verifier('synthèse : les mêmes chiffres que les lectures',
             [sans_heure(syn[k]) for k in ('inscriptions', 'commandes', 'prealertes')],
             [sans_heure(x) for x in (ins['inscriptions'], cmd['commandes'], pa['prealertes'])])
    texte = json.dumps([syn, ins, cmd, pa, inst, fun, lire(db, 'ai_activite')], ensure_ascii=False)
    verifier('aucune donnée personnelle dans les réponses (e-mail, nom, numéro, identifiant de compte)',
             [m for m in ('@', 'Marie', 'Jean', 'GSE-', MARIE, JEAN) if m in texte], [])
    for titre, filtres, code in (('début après la fin', {'du': fin, 'au': debut}, 'INVALID_PERIOD'),
                                 ('plus de 400 jours', {'du': jour_sd(db, -400), 'au': fin}, 'PERIOD_TOO_LONG'),
                                 ('plateforme inconnue', {'plateforme': 'windows'}, 'INVALID_PLATFORM')):
        verifier('période refusée : %s' % titre,
                 erreur(db, ADMIN, 'select public.ai_synthese(%s);' % sql_json(filtres), 'aal2'), code)
    sante = lire(db, 'ai_sante')
    verifier('santé : volumes, événements ignorés, dernière agrégation',
             sorted(sante), sorted(['derniere_agregation', 'dernier_evenement_recu', 'ignores_7_jours',
                                    'synchronisations', 'volumes']))

    # -------------------------------------------------------------------------
    print('\nF. Supprimer mon compte efface les traces')
    tel_s = str(uuid.uuid4())
    envoyer(db, None, lot(tel_s, 'android', [evt('app_opened'), evt('registration_started')]))
    db.sql("update public.clients set cree_le = now() where id = '%s';" % SOPHIE)
    session(db, SOPHIE, "select public.creer_prealerte(null, 'Temu', 'Sac', 'TEMUSOPHIE01', 15, 'aerien');")
    pa_s = un(db, "select id from public.prealertes where client_id = '%s';" % SOPHIE)
    envoyer(db, SOPHIE, lot(tel_s, 'android', [evt('registration_completed'), evt('app_opened'), evt('app_opened'),
                                               evt('prealert_created', proprietes={'prealerte_id': pa_s})]))
    db.sql("select public.agreger_activite_app(public.jour_sd(now()) - 1, public.jour_sd(now()));")
    lignes = "select string_agg(coalesce(client_id::text, 'anonyme') || ':' || ouvertures, ',' order by client_id nulls first) " \
             "from public.app_activite_jour where installation_id = '%s';" % tel_s
    verifier('avant : une ligne anonyme et une ligne du compte, le même jour',
             db.sql(lignes).splitlines()[-1], 'anonyme:1,%s:2' % SOPHIE)
    verifier('supprimer_mon_compte réussit (déclencheur sans collision)',
             session(db, SOPHIE, "select public.supprimer_mon_compte('SUPPRIMER');", 'aal1', True).count('ERROR'), 0)
    verifier('ses événements, ses attributions : effacés',
             (un(db, "select count(*) from public.app_evenements where client_id = '%s';" % SOPHIE),
              un(db, "select count(*) from public.app_attributions where client_id = '%s';" % SOPHIE)), ('0', '0'))
    verifier('son installation n\'a plus de compte ; les événements du visiteur d\'avant restent',
             (un(db, "select coalesce(client_id::text, 'aucun') from public.app_installations where id = '%s';" % tel_s),
              un(db, "select count(*) from public.app_evenements where installation_id = '%s';" % tel_s)), ('aucun', '2'))
    verifier('activité : les deux lignes fusionnées en une ligne anonyme',
             db.sql(lignes).splitlines()[-1], 'anonyme:3')

    # -------------------------------------------------------------------------
    print('\nG. Import des stores')
    import_sql = lambda lignes, synchro=None: "select public.importer_metriques_store('google_play', %s, %s);" % (
        sql_json(lignes), sql_json(synchro or {}))
    deux = [{'jour': jour_sd(db, -2), 'metrique': 'Install events', 'valeur': 12, 'empreinte': 'a1'},
            {'jour': jour_sd(db, -1), 'metrique': 'Install events', 'valeur': 9, 'empreinte': 'a2'}]
    for nom, qui in (('un visiteur', None), ('un client', MARIE), ('le titulaire', ADMIN)):
        texte = import_sql(deux)
        sortie = db.erreur(None, texte) if qui is None else erreur(db, qui, texte, 'aal2')
        verifier('%s ne peut pas importer (D6 non tranchée)' % nom, sortie[:17], 'permission denied')
    verifier('service_role non plus, tant que D6 n\'est pas tranchée',
             un(db, "select has_function_privilege('service_role', "
                    "'public.importer_metriques_store(text, jsonb, jsonb)', 'execute');"), 'f')
    r = json.loads(une(db, import_sql(deux)))
    verifier('import du SQL Editor : 2 lignes', (r['lignes'], r['ignorees']), (2, 0))
    empreinte = "select md5(string_agg(jour || metrique || valeur || importe_le, ',' order by jour)) from public.store_metriques_jour;"
    e = un(db, empreinte)
    une(db, import_sql(deux))
    verifier('rejoué tel quel : aucune ligne réécrite', un(db, empreinte), e)
    r = json.loads(une(db, import_sql([{'jour': 'hier', 'metrique': 'x', 'valeur': 1, 'empreinte': 'b'},
                                      {'jour': jour_sd(db, 3), 'metrique': 'x', 'valeur': 1, 'empreinte': 'c'},
                                      dict(deux[1], valeur=10, empreinte='a3')])))
    verifier('jour illisible et jour futur ignorés ; une valeur corrigée', (r['lignes'], r['ignorees']), (1, 2))
    json.loads(une(db, import_sql([], {'code_erreur': 'QUOTA_EXCEEDED'})))
    verifier('journal : réussie, réussie, partielle, échec',
             db.sql("select string_agg(statut, ',' order by id) from public.store_synchronisations;").splitlines()[-1],
             'reussie,reussie,partielle,echec')
    verifier('le journal ne se modifie pas, même du SQL Editor',
             (db.erreur('sql', "update public.store_synchronisations set statut = 'reussie';"),
              db.erreur('sql', 'delete from public.store_synchronisations;')), ('RECORD_LOCKED', 'RECORD_LOCKED'))
    st = lire(db, 'ai_store')
    verifier('Google Play suivi, App Store non', (st['sources']['google_play']['suivi'],
                                                  st['sources']['app_store']['suivi']), (True, False))
    verifier('filtre iOS : App Store seul', list(lire(db, 'ai_store', {'plateforme': 'ios'})['sources']), ['app_store'])

    # -------------------------------------------------------------------------
    print('\nH. Alertes')
    verifier('six règles, éteintes, sans seuil : rien n\'est levé',
             (un(db, 'select count(*) from public.ai_alertes_regles where not active and seuil is null;'),
              une(db, 'select public.evaluer_alertes_ai();')), ('6', '0'))
    verifier('un réglage sans motif est refusé',
             erreur(db, ADMIN, "select public.regler_alerte_ai('evenements_ignores', '{\"active\": true}'::jsonb, 'non');",
                    'aal2'), 'REASON_REQUIRED')
    verifier('une règle inconnue est refusée',
             erreur(db, ADMIN, "select public.regler_alerte_ai('inconnue', '{}'::jsonb, 'motif assez long');", 'aal2'),
             'NOT_FOUND')
    obj(db, ADMIN, "select public.regler_alerte_ai('evenements_ignores', '{\"active\": true, \"seuil\": 3}'::jsonb, "
                   "'Surveiller les envois ignorés');", 'aal2')
    obj(db, ADMIN, "select public.regler_alerte_ai('baisse_conversion', '{\"active\": true, \"seuil\": 10}'::jsonb, "
                   "'Pas encore branchée');", 'aal2')
    verifier('journal : deux réglages, avec leur motif',
             db.sql("select string_agg(motif, ',' order by id) from public.journal_audit "
                    "where action = 'ai_alerte.reglage';").splitlines()[-1],
             'Surveiller les envois ignorés,Pas encore branchée')
    db.sql("insert into public.app_ignores_jour (jour, raison, nombre) values (public.jour_sd(now()) - 1, 'horloge', 5);")
    verifier('hier, 5 envois ignorés (> 3) : une alerte ; la conversion, pas branchée, rien',
             une(db, 'select public.evaluer_alertes_ai();'), '1')
    une(db, 'select public.evaluer_alertes_ai();')
    al = lire(db, 'ai_alertes')
    verifier('évaluée deux fois : toujours une seule alerte non vue',
             [(a['regle'], a['valeur'], a['vue_le']) for a in al['alertes']], [('evenements_ignores', 5, None)])
    verifier('la synthèse le dit', lire(db, 'ai_synthese')['alertes_non_vues'], 1)
    verifier('marquée vue', val(db, ADMIN, 'select public.marquer_alertes_ai_vues(array[%d]::bigint[]);'
                               % al['alertes'][0]['id'], 'aal2'), '1')
    verifier('plus rien à voir', (lire(db, 'ai_alertes')['alertes'], lire(db, 'ai_synthese')['alertes_non_vues']), ([], 0))
    verifier('les règles ne disent pas qui les a réglées',
             'modifiee_par' in json.dumps(lire(db, 'ai_alertes')['regles']), False)

    # -------------------------------------------------------------------------
    print('\nI. Purge et travailleur')
    t = str(uuid.uuid4())
    db.sql("""insert into public.app_installations (id, plateforme) values ('%s', 'web');
              insert into public.app_evenements (id, installation_id, nom, plateforme, survenu_le, recu_le) values
                (gen_random_uuid(), '%s', 'app_opened', 'web', now() - interval '91 days', now() - interval '91 days'),
                (gen_random_uuid(), '%s', 'app_opened', 'web', now() - interval '89 days', now() - interval '89 days');
              insert into public.app_activite_jour (jour, installation_id, plateforme) values
                (public.jour_sd(now() - interval '26 months'), '%s', 'web'),
                (public.jour_sd(now() - interval '24 months'), '%s', 'web');
              insert into public.app_ignores_jour (jour, raison, nombre) values
                (public.jour_sd(now()) - 91, 'horloge', 1), (public.jour_sd(now()) - 89, 'horloge', 1);""" % ((t,) * 5))
    evts_avant = int(un(db, 'select count(*) from public.app_evenements;'))
    p = json.loads(une(db, 'select public.purger_app_intelligence();'))
    verifier('événements bruts : 90 jours ; agrégats : 25 mois ; compteurs : 90 jours',
             (un(db, "select count(*) from public.app_evenements where installation_id = '%s';" % t),
              un(db, "select count(*) from public.app_activite_jour where installation_id = '%s';" % t),
              un(db, "select count(*) from public.app_ignores_jour where jour < public.jour_sd(now()) - 88;")),
             ('1', '1', '1'))
    verifier('la purge dit ce qu\'elle a retiré (l\'historique de D compris)',
             p['evenements'], evts_avant - int(un(db, 'select count(*) from public.app_evenements;')))
    verifier('le travailleur tourne sans erreur', db.erreur('sql', 'select public.travailler_app_intelligence();'),
             'aucune')
    verifier('pg_cron absent de la base d\'essai : aucune tâche, le fichier l\'a dit sans échouer',
             un(db, "select to_regclass('cron.job') is null;"), 't')

    # -------------------------------------------------------------------------
    print('\nJ. Les réponses que lit l\'onglet (assets/js/app-intelligence.js, Phase F)')
    # Une alerte non vue, pour que l'onglet en montre une (forme réelle de la table)
    db.sql("insert into public.ai_alertes (regle, jour, valeur, reference) "
           "values ('baisse_inscriptions', public.jour_sd(now()) - 2, 2, 9) on conflict do nothing;")
    reponses = {}
    for plateforme in ('toutes', 'android'):
        f = {} if plateforme == 'toutes' else {'plateforme': plateforme}
        reponses[plateforme] = {cle: lire(db, 'ai_' + cle, f) for cle in
                                ('synthese', 'inscriptions', 'commandes', 'prealertes', 'activite',
                                 'installations', 'store', 'funnel')}
    # « Inconnue » : l'activité y est « non suivie » (une installation a toujours sa plateforme)
    reponses['inconnue'] = {'activite': lire(db, 'ai_activite', {'plateforme': 'inconnue'})}
    reponses['sante'] = lire(db, 'ai_sante')
    reponses['alertes'] = lire(db, 'ai_alertes')
    CLES = {
        'synthese': ['periode', 'plateforme', 'installations', 'installations_app', 'actifs_dans_l_app', 'inactifs',
                     'mau', 'inscriptions', 'commandes', 'prealertes', 'conversion_inscription_commande',
                     'alertes_non_vues'],
        'installations': ['installations_app', 'note_installations_app', 'telephones_connus', 'note_telephones',
                          'familles'],
        'activite': ['dau', 'wau', 'mau', 'ont_ouvert', 'sessions', 'actifs_dans_l_app', 'inactifs', 'jamais_vus',
                     'fiabilite', 'par_jour', 'retention', 'debut_instrumentation'],
        'store': ['sources', 'synchronisations'],
        'inscriptions': ['inscriptions', 'supprimes', 'cumul', 'incomplets', 'par_plateforme', 'par_jour'],
        'commandes': ['commandes', 'par_jour', 'premieres_commandes', 'clients_ayant_commande',
                      'clients_jamais_commande', 'clients_recurrents', 'delai_median_jours',
                      'conversion_inscription_commande', 'note_plateforme'],
        'prealertes': ['prealertes', 'par_jour', 'clients_avec_prealerte', 'devenues_colis',
                       'creees_dans_l_app_puis_supprimees', 'note', 'par_plateforme'],
        'funnel': ['app', 'store', 'note'],
    }
    manquantes = ['%s.%s' % (r, c) for r, cles in CLES.items() for c in cles if c not in reponses['toutes'][r]]
    verifier('chaque clé que lit l\'onglet est dans la réponse de la base', manquantes, [])
    verifier('les étapes du funnel et les mesures d\'une carte ont leur forme',
             (sorted(reponses['toutes']['funnel']['app']),
              sorted(reponses['toutes']['inscriptions']['inscriptions']),
              sorted(reponses['toutes']['commandes']['conversion_inscription_commande'])),
             (['debut_inscription', 'inscription', 'note', 'premiere_commande', 'premiere_ouverture',
               'premiere_prealerte'],
              ['fiabilite', 'mis_a_jour_le', 'precedente', 'source', 'suivi', 'valeur', 'variation'],
              ['masque', 'valeur']))
    verifier('santé et alertes : les clés lues par l\'onglet',
             (sorted(reponses['sante']), sorted(reponses['alertes']),
              sorted(reponses['alertes']['alertes'][0]) if reponses['alertes']['alertes'] else None),
             (['dernier_evenement_recu', 'derniere_agregation', 'ignores_7_jours', 'synchronisations', 'volumes'],
              ['alertes', 'regles'], ['id', 'jour', 'levee_le', 'reference', 'regle', 'valeur', 'vue_le']))
    # Les phrases que la base renvoie (notes, raisons) s'affichent telles quelles : la langue du
    # tableau de bord ne les traduit que si elles sont dans outils/traductions/tableau.txt
    phrases = set()
    def cueillir(v, cle=''):
        if isinstance(v, dict):
            for k, x in v.items():
                cueillir(x, k)
        elif isinstance(v, list):
            for x in v:
                cueillir(x, cle)
        elif isinstance(v, str) and (cle.startswith('note') or cle == 'raison'):
            phrases.add(v)
    cueillir(reponses)
    a_traduire = set(l.rstrip('\n') for l in open(os.path.join(S.RACINE, 'outils', 'traductions', 'tableau.txt'),
                                                   encoding='utf-8'))
    verifier('les %d phrases renvoyées par la base sont dans la liste à traduire' % len(phrases),
             sorted(phrases - a_traduire), [])
    chemin = os.path.join(S.TRAVAIL, 'reponses-app-intelligence.json')
    os.makedirs(S.TRAVAIL, exist_ok=True)
    with open(chemin, 'w', encoding='utf-8') as f:
        json.dump(reponses, f, ensure_ascii=False, default=str, indent=1)
    print('       réponses gardées pour le banc du navigateur : %s' % chemin)

    # -------------------------------------------------------------------------
    print('\nK. Volume (mesure, critère de la Phase E)')
    db.sql("""insert into public.app_installations (id, plateforme, premiere_vue_le)
              select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
                     (array['android', 'ios', 'web'])[1 + n % 3], now() - interval '30 days'
                from generate_series(1, 2000) n;""")
    t0 = time.time()
    db.sql("""insert into public.app_evenements (id, installation_id, client_id, nom, plateforme, version_app,
                                                 survenu_le, proprietes)
              select gen_random_uuid(), ('00000000-0000-4000-8000-' || lpad((1 + n % 2000)::text, 12, '0'))::uuid,
                     null, (array['app_opened', 'session_started', 'tracking_viewed', 'invoice_viewed'])[1 + n % 4],
                     (array['android', 'ios', 'web'])[1 + (1 + n % 2000) % 3], '1.4.0',
                     now() - (n % 30) * interval '1 day' - (n % 1440) * interval '1 minute',
                     case when n % 4 = 0 then '{"froid": true}'::jsonb
                          when n % 4 = 2 then '{"ecran": "colis"}'::jsonb else '{}'::jsonb end
                from generate_series(1, 100000) n;
              analyze public.app_evenements;""")
    t_ins = time.time() - t0
    taille = int(un(db, "select pg_total_relation_size('public.app_evenements');"))
    nb = int(un(db, 'select count(*) from public.app_evenements;'))
    octets = taille / nb
    t0 = time.time()
    lignes_jour = int(une(db, "select public.agreger_activite_app(public.jour_sd(now()) - 30, public.jour_sd(now()));"))
    t_agr = time.time() - t0
    t0 = time.time()
    lire(db, 'ai_synthese')
    t_syn = time.time() - t0
    print('       %d événements : %.0f octets par événement (index compris), %.1f Mo ; insertion %.1f s'
          % (nb, octets, taille / 1e6, t_ins))
    print('       agrégation de 31 jours : %d lignes en %.1f s ; synthèse lue en %.2f s' % (lignes_jour, t_agr, t_syn))
    verifier('moins de 1 000 octets par événement', octets < 1000, True)
    verifier('l\'agrégation de 31 jours sur 100 000 événements prend moins de 60 s', t_agr < 60, True)
    verifier('la synthèse se lit en moins de 10 s', t_syn < 10, True)

    print()
    print('%d vérifications, %d réussies.' % (len(S.RESULTATS), sum(S.RESULTATS)))
    sys.exit(0 if all(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
