# -*- coding: utf-8 -*-
"""Le centre comptable, Phase 1 : la fondation (outils/supabase-compta.sql).

Base jetable et fausse pg_net, comme les autres bancs : rien ne sort, la base de
production n'est jamais touchée. On installe la chaîne SANS ce fichier, on crée un
colis (et sa facture), on pose la migration trois fois, puis :

  A. installation par-dessus une base en service, sans changer une donnée ; les
     copies de permissions_du_role sont identiques ;
  B. les droits, rôle par rôle : administrateur (tout), gérant (lecture), employé,
     cliente et visiteur (rien) ; tables fermées même à l'administrateur ;
  C. écritures en pesos : brouillon, publication, numéro ; les refus (déséquilibre,
     montant, compte, devise du compte, date future, lignes) ;
  D. immuabilité : une écriture publiée ne bouge plus, même depuis le SQL Editor ;
     un brouillon se modifie et se supprime (motif, journal) ;
  E. devises et taux : sans taux vérifié, rien n'est publié ; le taux du jour de
     l'écriture ; l'instantané ne bouge pas quand un nouveau taux arrive ; arrondi ;
     USD, DOP, HTG ; écritures en deux devises ; un taux ne se modifie ni ne s'efface ;
  F. extourne : lignes inversées, mêmes taux, une seule fois, jamais une extourne ;
  G. périodes : clôture, refus, réouverture, motif, permission ;
  H. idempotence : même clé, même écriture, y compris en simultané ;
  I. balance et plan comptable : égaux aux sommes directes, brouillons exclus ;
  J. journal : chaque geste a sa ligne, avec son auteur ;
  K. aucune donnée opérationnelle (colis, factures, paiements…) n'a bougé.

    python3 outils/essais-services/essai-compta.py
"""
import importlib.util
import json
import os
import sys
import threading

ICI = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
_spec = importlib.util.spec_from_file_location('essai_moteur', os.path.join(ICI, 'essai-moteur-suivi.py'))
M = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(M)
S = M.S

ADMIN, MARIE, EMPLOYE, GERANT = S.ADMIN, M.MARIE, M.EMPLOYE, M.GERANT
verifier, jsonq, creer, un = S.verifier, S.jsonq, S.creer, S.un
CHAINE = M.CHAINE
NOUVEAU = 'supabase-compta.sql'
TABLES = ('compta_devises', 'compta_taux_change', 'compta_comptes', 'compta_periodes',
          'compta_ecritures', 'compta_lignes')


def q(v):
    return "'" + str(v).replace("'", "''") + "'"


def L(compte, debit=None, credit=None, devise=None, **autres):
    ligne = {'compte': compte}
    if debit is not None:
        ligne['debit'] = debit
    if credit is not None:
        ligne['credit'] = credit
    if devise:
        ligne['devise'] = devise
    ligne.update(autres)
    return ligne


def ecriture(date, libelle, lignes, **autres):
    e = {'date': date, 'libelle': libelle, 'lignes': lignes}
    e.update(autres)
    return e


def sql_creer(e, publier=False, cle=None):
    return "select public.compta_creer_ecriture(%s::jsonb, %s, %s);" % (
        q(json.dumps(e)), 'true' if publier else 'false', q(cle) if cle else 'null')


def creer_ecr(db, compte, e, publier=False, cle=None):
    return jsonq(db, compte, sql_creer(e, publier, cle))


def refus(db, compte, texte):
    """Le code du refus : PERMISSION_DENIED, un code métier, « permission » (droits SQL), ou « aucune »."""
    e = db.erreur(compte, texte)
    return 'permission' if e.startswith('permission denied') else e


def refus_sql(db, texte):
    e = db.erreur('sql', texte)
    return 'permission' if e.startswith('permission denied') else e


def taux(db, compte, devise, valeur, effet, verifie=True, reference='BCRD, taux de référence', cle=None):
    return jsonq(db, compte, "select public.compta_saisir_taux(%s, %s, (%s)::timestamptz, 'banque_centrale', %s, %s, %s);"
                 % (q(devise), valeur, effet, q(reference), 'true' if verifie else 'false', q(cle) if cle else 'null'))


def publier(db, compte, ident):
    return jsonq(db, compte, "select public.compta_publier_ecriture('%s');" % ident)


def definition(fichier, debut='create or replace function public.permissions_du_role(p_role text)'):
    t = open(M.chemin(fichier), encoding='utf-8').read()
    i = t.index(debut)
    return t[i:t.index('$$;', i) + 3]


def main():
    db = S.Base()
    db.sql(S.DOUBLURES)

    print('A. Installation par-dessus une base en service')
    verifier('ce fichier est dans la chaîne officielle, après supabase-index-cles.sql',
             CHAINE[CHAINE.index(NOUVEAU) - 1] if NOUVEAU in CHAINE else None, 'supabase-index-cles.sql')
    for f in CHAINE[:CHAINE.index(NOUVEAU)]:
        db.fichier(M.chemin(f))
    for uid, email, nom in ((ADMIN, 'equipe@goship.test', 'Ada Admin'), (EMPLOYE, 'employe@goship.test', 'Emma Employée'),
                            (GERANT, 'gerant@goship.test', 'Gaston Gérant'), (MARIE, 'marie@exemple.com', 'Marie-Ange Dorvil')):
        db.sql("""insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
                  values ('%s', '%s', now(), '{"nom_complet":"%s","pays":"HT","ville":"Pétion-Ville",
                          "telephone":"+509 3%s","langue":"fr"}'::jsonb);""" % (uid, email, nom, '%07d' % (int(uid.replace('-', ''), 16) % 10 ** 7)))
    db.sql("select public.definir_admin('equipe@goship.test');")
    jsonq(db, ADMIN, "select public.changer_role('employe@goship.test', 'employe');")
    jsonq(db, ADMIN, "select public.changer_role('gerant@goship.test', 'gerant');")
    colis = creer(db, ADMIN, {'client_id': MARIE, 'description': 'Robe', 'poids_lb': 10.3, 'service': 'aerien',
                              'pays_destination': 'DO', 'destination': 'Santo Domingo', 'expediteur': 'Shein',
                              'lieu': 'Miami (Medley), FL'})
    verifier('un colis de 10,3 lb et sa facture existent avant la migration',
             un(db, "select poids_lb || '|' || prix_usd || '|' || (select count(*) from factures) from colis;"),
             '10.30|51.50|1')
    avant = M.empreintes(db)
    for _ in range(3):
        sortie = db.fichier(M.chemin(NOUVEAU))
    verifier('la migration s\'installe, puis se relance deux fois sans erreur', 'oui', 'oui')
    apres = M.empreintes(db, sauf=TABLES)
    verifier('aucune donnée existante n\'a changé (%d tables)' % len(avant),
             {t: apres.get(t) for t in avant}, avant)
    verifier('le contrôle de fin de fichier : 6 | 18 | DOP | f | t | f',
             [l for l in sortie.splitlines() if '|' in l][-1].replace(' ', '') if sortie else '', '6|18|DOP|f|t|f')
    copie = definition('supabase.sql')
    verifier('permissions_du_role : les copies de naissance, suivi-externe et compta sont celle de supabase.sql',
             [definition(f) == copie for f in ('supabase-naissance.sql', 'supabase-suivi-externe.sql', NOUVEAU)],
             [True, True, True])
    verifier('une seule devise de la comptabilité, DOP ; USD et HTG connues',
             un(db, "select string_agg(code || ':' || fonctionnelle, ',' order by code) from compta_devises;"),
             'DOP:true,HTG:false,USD:false')
    verifier('rien d\'écrit à l\'installation : 0 écriture, 0 taux, 0 période',
             un(db, "select (select count(*) from compta_ecritures) || '|' || (select count(*) from compta_taux_change) "
                    "|| '|' || (select count(*) from compta_periodes);"), '0|0|0')

    AUJ = un(db, "select public.compta_aujourdhui();")
    PREC = un(db, "select (date_trunc('month', public.compta_aujourdhui()) - interval '1 day')::date;")  # dernier jour du mois précédent
    PREC_5 = un(db, "select ('%s'::date - 5);" % PREC)
    DEMAIN = un(db, "select public.compta_aujourdhui() + 1;")
    APPORT = ecriture(AUJ, 'Apport en capital', [L('1100', debit='10000.00'), L('3100', credit='10000.00')])

    print('\nB. Les droits, rôle par rôle')
    for nom, compte, lit in (('administrateur', ADMIN, True), ('gérant', GERANT, True), ('employé', EMPLOYE, False),
                             ('cliente', MARIE, False)):
        if lit:
            verifier('%s : lit le plan comptable (18 comptes)' % nom,
                     len(jsonq(db, compte, "select public.compta_plan_comptable();")), 18)
        else:
            verifier('%s : ne lit pas le plan comptable' % nom,
                     refus(db, compte, "select public.compta_plan_comptable();"), 'PERMISSION_DENIED')
    verifier('visiteur : aucune fonction comptable ne lui est ouverte',
             [refus(db, None, t) for t in ("select public.compta_plan_comptable();",
                                            "select public.compta_balance(current_date, current_date);",
                                            sql_creer(APPORT))], ['permission'] * 3)
    for nom, compte in (('gérant', GERANT), ('employé', EMPLOYE), ('cliente', MARIE)):
        verifier('%s : ne saisit ni écriture, ni taux, ni clôture' % nom,
                 [refus(db, compte, sql_creer(APPORT)),
                  refus(db, compte, "select public.compta_saisir_taux('USD', 60, now(), 'manuel', 'x', true);"),
                  refus(db, compte, "select public.compta_changer_periode(date '%s', 'cloturee', 'fin du mois');" % PREC)],
                 ['PERMISSION_DENIED'] * 3)
    verifier('les tables sont fermées, même à l\'administrateur connecté',
             [refus(db, ADMIN, "select count(*) from public.%s;" % t) for t in TABLES], ['permission'] * len(TABLES))
    verifier('… et la cliente ne peut rien y écrire',
             refus(db, MARIE, "insert into public.compta_periodes (mois) values ('2026-01-01');"), 'permission')
    verifier('les aides internes ne sont ouvertes à aucun compte',
             [refus(db, ADMIN, "select public.compta_publier_interne(gen_random_uuid());"),
              refus(db, ADMIN, "select public.compta_creer_interne('{}'::jsonb, 'automatique', null, true);")],
             ['permission', 'permission'])

    print('\nC. Écritures en pesos')
    e = creer_ecr(db, ADMIN, APPORT)
    verifier('un brouillon naît sans numéro ni total, avec ses deux lignes',
             [e['statut'], e['numero'], e['total_dop'], len(e['lignes']), e['deja']], ['brouillon', None, None, 2, False])
    p = publier(db, ADMIN, e['id'])
    verifier('publiée : numéro, total 10 000 DOP, taux 1, montants en DOP égaux',
             [p['statut'], p['numero'] is not None, float(p['total_dop']),
              [(l['dop_par_unite'], l['debit_dop'], l['credit_dop']) for l in p['lignes']]],
             ['publiee', True, 10000.0, [(1, 10000.00, 0), (1, 0, 10000.00)]])
    verifier('publier deux fois rend la même écriture, sans nouveau numéro',
             publier(db, ADMIN, e['id'])['numero'], p['numero'])
    desequilibre = creer_ecr(db, ADMIN, ecriture(AUJ, 'Erreur de saisie', [L('1100', debit='100.00'), L('3100', credit='99.99')]))
    verifier('déséquilibrée : le brouillon existe, la publication est refusée',
             refus(db, ADMIN, "select public.compta_publier_ecriture('%s');" % desequilibre['id']), 'UNBALANCED')
    verifier('… et l\'écriture reste un brouillon',
             un(db, "select statut from compta_ecritures where id = '%s';" % desequilibre['id']), 'brouillon')
    verifier('les refus à la saisie',
             [refus(db, ADMIN, sql_creer(ecriture(AUJ, 'x', [L('1100', debit='10.001'), L('3100', credit='10.001')]))),
              refus(db, ADMIN, sql_creer(ecriture(AUJ, 'x', [L('1100', debit='10', credit='10'), L('3100', credit='10')]))),
              refus(db, ADMIN, sql_creer(ecriture(AUJ, 'x', [L('1100', debit='-5'), L('3100', credit='-5')]))),
              refus(db, ADMIN, sql_creer(ecriture(AUJ, 'x', [L('1100', debit='abc'), L('3100', credit='10')]))),
              refus(db, ADMIN, sql_creer(ecriture(AUJ, 'x', [L('9999', debit='10'), L('3100', credit='10')]))),
              refus(db, ADMIN, sql_creer(ecriture(AUJ, 'x', [L('1100', debit='10')]))),
              refus(db, ADMIN, sql_creer(ecriture(AUJ, '', [L('1100', debit='10'), L('3100', credit='10')]))),
              refus(db, ADMIN, sql_creer(ecriture('31/12/2026', 'x', [L('1100', debit='10'), L('3100', credit='10')]))),
              refus(db, ADMIN, sql_creer(ecriture(AUJ, 'x', [L('1100', debit='10', devise='EUR'), L('3100', credit='10')]))),
              refus(db, ADMIN, sql_creer(ecriture(AUJ, 'x', [L('1100', debit='10', client_id='pas-un-uuid'),
                                                            L('3100', credit='10')])))],
             ['AMOUNT_INVALID', 'AMOUNT_INVALID', 'AMOUNT_INVALID', 'AMOUNT_INVALID', 'ACCOUNT_UNKNOWN',
              'LINES_REQUIRED', 'LABEL_REQUIRED', 'DATE_INVALID', 'CURRENCY_UNKNOWN', 'REFERENCE_INVALID'])
    jsonq(db, ADMIN, "select public.compta_creer_compte('{\"code\":\"1111\",\"nom\":\"Banque Popular USD\","
                     "\"classe\":\"actif\",\"devise\":\"USD\",\"parent\":\"1110\"}');")
    jsonq(db, ADMIN, "select public.compta_creer_compte('{\"code\":\"6150\",\"nom\":\"Publicité\",\"classe\":\"charge\"}');")
    verifier('créer un compte : refus d\'un doublon, d\'un numéro illisible, d\'une classe inconnue',
             [refus(db, ADMIN, "select public.compta_creer_compte('{\"code\":\"6150\",\"nom\":\"x\",\"classe\":\"charge\"}');"),
              refus(db, ADMIN, "select public.compta_creer_compte('{\"code\":\"61A\",\"nom\":\"x\",\"classe\":\"charge\"}');"),
              refus(db, ADMIN, "select public.compta_creer_compte('{\"code\":\"6160\",\"nom\":\"x\",\"classe\":\"depense\"}');"),
              refus(db, GERANT, "select public.compta_creer_compte('{\"code\":\"6160\",\"nom\":\"x\",\"classe\":\"charge\"}');")],
             ['ACCOUNT_EXISTS', 'ACCOUNT_INVALID', 'ACCOUNT_INVALID', 'PERMISSION_DENIED'])
    verifier('un compte réservé aux USD refuse une ligne en pesos',
             refus(db, ADMIN, sql_creer(ecriture(AUJ, 'x', [L('1111', debit='10', devise='DOP'), L('3100', credit='10')]))),
             'ACCOUNT_CURRENCY')
    pub = creer_ecr(db, ADMIN, ecriture(AUJ, 'Affiche', [L('6150', debit='500'), L('1100', credit='500')]))
    jsonq(db, ADMIN, "select public.compta_modifier_compte('6150', '{\"actif\": false}', 'plus utilisé');")
    verifier('un compte désactivé : refusé à la saisie et à la publication d\'un ancien brouillon',
             [refus(db, ADMIN, sql_creer(ecriture(AUJ, 'x', [L('6150', debit='10'), L('1100', credit='10')]))),
              refus(db, ADMIN, "select public.compta_publier_ecriture('%s');" % pub['id'])],
             ['ACCOUNT_INACTIVE', 'ACCOUNT_INACTIVE'])
    jsonq(db, ADMIN, "select public.compta_modifier_compte('6150', '{\"actif\": true}', 'campagne de décembre');")
    verifier('un compte système ne se désactive pas ; un compte ne s\'efface pas',
             [refus(db, ADMIN, "select public.compta_modifier_compte('1200', '{\"actif\": false}', 'essai');"),
              refus_sql(db, "delete from compta_comptes where code = '6150';")],
             ['ACCOUNT_SYSTEM', 'ACCOUNT_LOCKED'])
    futur = creer_ecr(db, ADMIN, ecriture(DEMAIN, 'Loyer de demain', [L('6100', debit='100'), L('1100', credit='100')]))
    verifier('une écriture datée de demain reste un brouillon',
             refus(db, ADMIN, "select public.compta_publier_ecriture('%s');" % futur['id']), 'FUTURE_DATE')
    p_aff = publier(db, ADMIN, pub['id'])
    verifier('le compte réactivé, le brouillon se publie', p_aff['statut'], 'publiee')
    verifier('… et son numéro ne change plus quand on le recrée : le compte a servi, son numéro est figé',
             refus_sql(db, "update compta_comptes set code = '6151' where code = '6150';"), 'ACCOUNT_LOCKED')

    print('\nD. Immuabilité')
    ident = p['id']
    verifier('une écriture publiée ne se modifie pas, même depuis le SQL Editor',
             [refus_sql(db, "update compta_ecritures set libelle = 'retouche' where id = '%s';" % ident),
              refus_sql(db, "delete from compta_ecritures where id = '%s';" % ident),
              refus_sql(db, "update compta_lignes set debit = 1 where ecriture_id = '%s' and debit > 0;" % ident),
              refus_sql(db, "delete from compta_lignes where ecriture_id = '%s';" % ident),
              refus_sql(db, "insert into compta_lignes (ecriture_id, rang, compte_id, devise, debit) "
                            "select '%s', 9, id, 'DOP', 1 from compta_comptes where code = '1100';" % ident),
              refus_sql(db, "truncate compta_lignes;"),
              refus_sql(db, "truncate compta_ecritures cascade;")],
             ['ENTRY_POSTED'] * 7)
    verifier('un brouillon ne passe pas « publiée » sans compta_publier_ecriture',
             refus_sql(db, "update compta_ecritures set statut = 'publiee', numero = 999, total_dop = 1, publiee_le = now() "
                           "where id = '%s';" % desequilibre['id']), 'ENTRY_POSTED')
    verifier('… ni ne naît publiée',
             refus_sql(db, "insert into compta_ecritures (date_comptable, libelle, statut, numero, total_dop, publiee_le) "
                           "values (current_date, 'x', 'publiee', 998, 1, now());"), 'ENTRY_POSTED')
    verifier('modifier ou supprimer une écriture publiée par les fonctions : refusé',
             [refus(db, ADMIN, "select public.compta_modifier_brouillon('%s', '{\"libelle\":\"x\"}');" % ident),
              refus(db, ADMIN, "select public.compta_supprimer_brouillon('%s', 'nettoyage');" % ident)],
             ['ENTRY_POSTED', 'ENTRY_POSTED'])
    corrige = jsonq(db, ADMIN, "select public.compta_modifier_brouillon('%s', %s::jsonb);" % (
        desequilibre['id'], q(json.dumps({'libelle': 'Erreur corrigée', 'lignes': [L('1100', debit='99.99'),
                                                                                  L('3100', credit='99.99')]}))))
    verifier('un brouillon se modifie, puis se publie',
             [corrige['libelle'], publier(db, ADMIN, desequilibre['id'])['statut']], ['Erreur corrigée', 'publiee'])
    verifier('supprimer un brouillon demande un motif',
             refus(db, ADMIN, "select public.compta_supprimer_brouillon('%s', 'non');" % futur['id']), 'REASON_REQUIRED')
    jsonq(db, ADMIN, "select public.compta_supprimer_brouillon('%s', 'saisi trop tôt');" % futur['id'])
    verifier('… le brouillon est parti, le journal en garde la copie et le motif',
             un(db, "select (select count(*) from compta_ecritures where id = '%s') || '|' || "
                    "(select avant ->> 'libelle' || '|' || motif || '|' || (auteur_id = '%s') from journal_audit "
                    "where action = 'compta.ecriture.suppression' and entite_id = '%s');" % (futur['id'], ADMIN, futur['id'])),
             '0|Loyer de demain|saisi trop tôt|true')

    print('\nE. Devises et taux de change')
    r1 = taux(db, ADMIN, 'USD', '58.75', q('%s 00:00 America/Santo_Domingo' % un(db, "select ('%s'::date - 20);" % PREC)))
    vente = creer_ecr(db, ADMIN, ecriture(AUJ, 'Facture 10,3 lb', [L('1200', debit='51.50', devise='USD', client_id=MARIE),
                                                                    L('4100', credit='51.50', devise='USD')]))
    verifier('aujourd\'hui, sans taux en vigueur… le dernier taux vérifié (58,75) sert',
             publier(db, ADMIN, vente['id'])['lignes'][0]['dop_par_unite'], 58.75)
    r2_brouillon = taux(db, ADMIN, 'USD', '60', "now() - interval '1 hour'", verifie=False)
    verifier('un taux saisi « à vérifier » ne sert jamais',
             publier(db, ADMIN, creer_ecr(db, ADMIN, ecriture(AUJ, 'Vente 2', [L('1200', debit='10', devise='USD'),
                                                                               L('4100', credit='10', devise='USD')]))['id'])
             ['lignes'][0]['dop_par_unite'], 58.75)
    verifier('vérifier demande une référence ; un gérant ne vérifie pas',
             [refus(db, ADMIN, "select public.compta_verifier_taux('%s', '');" % r2_brouillon['id']),
              refus(db, GERANT, "select public.compta_verifier_taux('%s', 'BCRD');" % r2_brouillon['id'])],
             ['RATE_INVALID', 'PERMISSION_DENIED'])
    jsonq(db, ADMIN, "select public.compta_verifier_taux('%s', 'BCRD, publication du jour');" % r2_brouillon['id'])
    v_auj = publier(db, ADMIN, creer_ecr(db, ADMIN, ecriture(AUJ, 'Facture 10 lb', [
        L('1200', debit='50.00', devise='USD'), L('4100', credit='50.00', devise='USD')]))['id'])
    verifier('vérifié, le taux du jour (60) sert : 50 USD = 3 000 DOP',
             [(l['devise'], l['dop_par_unite'], l['debit_dop'], l['credit_dop']) for l in v_auj['lignes']],
             [('USD', 60, 3000.00, 0), ('USD', 60, 0, 3000.00)])
    v_avant = publier(db, ADMIN, creer_ecr(db, ADMIN, ecriture(PREC_5, 'Facture du mois passé', [
        L('1200', debit='51.50', devise='USD'), L('4100', credit='51.50', devise='USD')]))['id'])
    verifier('une écriture datée du mois passé prend le taux de SON jour (58,75 → 3 025,63)',
             [(l['dop_par_unite'], l['debit_dop'] or l['credit_dop']) for l in v_avant['lignes']],
             [(58.75, 3025.63), (58.75, 3025.63)])
    taux(db, ADMIN, 'USD', '62', "now() - interval '30 minutes'")
    verifier('un nouveau taux ne change aucune écriture publiée (instantané)',
             [jsonq(db, ADMIN, "select public.compta_ecriture('%s');" % v_auj['id'])['lignes'][0]['debit_dop'],
              jsonq(db, ADMIN, "select public.compta_ecriture('%s');" % v_avant['id'])['lignes'][0]['debit_dop']],
             [3000.00, 3025.63])
    verifier('… mais la prochaine écriture du jour prend 62',
             publier(db, ADMIN, creer_ecr(db, ADMIN, ecriture(AUJ, 'Vente 3', [L('1200', debit='1', devise='USD'),
                                                                               L('4100', credit='1', devise='USD')]))['id'])
             ['lignes'][0]['dop_par_unite'], 62)
    sans_htg = creer_ecr(db, ADMIN, ecriture(AUJ, 'Encaissement MonCash', [L('1120', debit='1000', devise='HTG'),
                                                                          L('4900', credit='1000', devise='HTG')]))
    verifier('HTG sans taux vérifié : la publication est refusée, l\'écriture reste un brouillon',
             [refus(db, ADMIN, "select public.compta_publier_ecriture('%s');" % sans_htg['id']),
              un(db, "select statut from compta_ecritures where id = '%s';" % sans_htg['id'])],
             ['RATE_MISSING', 'brouillon'])
    taux(db, ADMIN, 'HTG', '0.45', "now() - interval '2 days'")
    verifier('avec le taux HTG (0,45 DOP pour 1 HTG) : 1 000 HTG = 450 DOP, montant d\'origine gardé',
             [(l['devise'], l['debit'] or l['credit'], l['debit_dop'] or l['credit_dop'])
              for l in publier(db, ADMIN, sans_htg['id'])['lignes']],
             [('HTG', 1000, 450.00), ('HTG', 1000, 450.00)])
    r_arrondi = taux(db, ADMIN, 'USD', '58.755', q('%s 00:00 America/Santo_Domingo' % un(db, "select ('%s'::date - 30);" % PREC)))
    arr = publier(db, ADMIN, creer_ecr(db, ADMIN, ecriture(AUJ, 'Arrondi', [
        L('1200', debit='0.03', devise='USD', taux_id=r_arrondi['id']),
        L('4100', credit='0.01', devise='USD', taux_id=r_arrondi['id']),
        L('4100', credit='0.01', devise='USD', taux_id=r_arrondi['id']),
        L('4100', credit='0.01', devise='USD', taux_id=r_arrondi['id'])]))['id'])
    verifier('arrondi : 0,03 USD = 1,76 DOP mais 3 × 0,01 USD = 1,77 DOP → 0,01 sur « Écarts d\'arrondi »',
             [len(arr['lignes']), arr['lignes'][-1]['compte'], arr['lignes'][-1]['debit_dop'], float(arr['total_dop'])],
             [5, '6910', 0.01, 1.77])
    recu = publier(db, ADMIN, creer_ecr(db, ADMIN, ecriture(AUJ, 'Paiement en pesos d\'une facture en dollars', [
        L('1100', debit='3100.00'), L('1200', credit='50.00', devise='USD')]))['id'])
    verifier('deux devises : 3 100 DOP contre 50 USD à 62 = 3 100 DOP, équilibrée en DOP',
             [recu['statut'], float(recu['total_dop'])], ['publiee', 3100.0])
    verifier('deux devises qui ne s\'équilibrent pas en DOP : refusé (on ne soustrait jamais USD et DOP)',
             refus(db, ADMIN, "select public.compta_publier_ecriture('%s');" % creer_ecr(db, ADMIN, ecriture(
                 AUJ, 'Faux', [L('1100', debit='50.00'), L('1200', credit='50.00', devise='USD')]))['id']), 'UNBALANCED')
    verifier('les refus d\'un taux',
             [refus(db, ADMIN, "select public.compta_saisir_taux('DOP', 1, now(), 'manuel', 'x', true);"),
              refus(db, ADMIN, "select public.compta_saisir_taux('USD', 0, now(), 'manuel', 'x', true);"),
              refus(db, ADMIN, "select public.compta_saisir_taux('USD', 60.1234567, now(), 'manuel', 'x', true);"),
              refus(db, ADMIN, "select public.compta_saisir_taux('USD', 60, now(), 'internet', 'x', true);"),
              refus(db, ADMIN, "select public.compta_saisir_taux('USD', 60, now(), 'manuel', '', true);"),
              refus(db, ADMIN, "select public.compta_saisir_taux('EUR', 60, now(), 'manuel', 'x', true);")],
             ['RATE_INVALID', 'RATE_INVALID', 'RATE_INVALID', 'RATE_INVALID', 'RATE_INVALID', 'CURRENCY_UNKNOWN'])
    verifier('un taux ne se modifie ni ne s\'efface ; un taux qui a servi ne se retire pas',
             [refus_sql(db, "update compta_taux_change set dop_par_unite = 1 where id = '%s';" % r1['id']),
              refus_sql(db, "delete from compta_taux_change where id = '%s';" % r1['id']),
              refus(db, ADMIN, "select public.compta_retirer_taux('%s', 'erreur de saisie');" % r1['id'])],
             ['RATE_LOCKED', 'RATE_LOCKED', 'RATE_IN_USE'])
    inutile = taux(db, ADMIN, 'USD', '70', "now() - interval '400 days'")
    verifier('un taux jamais utilisé se retire, avec un motif',
             [refus(db, ADMIN, "select public.compta_retirer_taux('%s', 'non');" % inutile['id']),
              jsonq(db, ADMIN, "select public.compta_retirer_taux('%s', 'erreur de saisie');" % inutile['id'])['statut']],
             ['REASON_REQUIRED', 'retire'])
    verifier('la liste des taux dit le sens, la source, le statut, l\'usage',
             [(t['devise'], t['sens'], t['statut'], t['utilise']) for t in
              jsonq(db, GERANT, "select public.compta_taux_change('HTG');")],
             [('HTG', 'DOP pour 1 HTG', 'verifie', True)])

    print('\nF. Extourne')
    verifier('les refus : motif, brouillon, permission',
             [refus(db, ADMIN, "select public.compta_extourner_ecriture('%s', 'non');" % v_auj['id']),
              refus(db, ADMIN, "select public.compta_extourner_ecriture('%s', 'erreur de montant');"
                    % creer_ecr(db, ADMIN, APPORT)['id']),
              refus(db, GERANT, "select public.compta_extourner_ecriture('%s', 'erreur de montant');" % v_auj['id'])],
             ['REASON_REQUIRED', 'ENTRY_NOT_POSTED', 'PERMISSION_DENIED'])
    ext = jsonq(db, ADMIN, "select public.compta_extourner_ecriture('%s', 'facture annulée par erreur');" % v_auj['id'])
    verifier('l\'extourne : publiée, liée, motif, lignes inversées au MÊME taux (60, pas 62)',
             [ext['statut'], ext['origine'], ext['extourne_de'] == v_auj['id'], ext['motif'],
              [(l['compte'], l['debit'], l['credit'], l['dop_par_unite'], l['debit_dop'], l['credit_dop']) for l in ext['lignes']]],
             ['publiee', 'extourne', True, 'facture annulée par erreur',
              [('1200', 0, 50.00, 60, 0, 3000.00), ('4100', 50.00, 0, 60, 3000.00, 0)]])
    verifier('l\'originale est marquée extournée, et reste intacte',
             [(lambda x: [x['extournee_par'] == ext['id'], x['statut'], float(x['total_dop'])])(
                 jsonq(db, ADMIN, "select public.compta_ecriture('%s');" % v_auj['id']))], [[True, 'publiee', 3000.0]])
    verifier('une seule extourne ; une extourne ne s\'extourne pas',
             [refus(db, ADMIN, "select public.compta_extourner_ecriture('%s', 'deuxième fois');" % v_auj['id']),
              refus(db, ADMIN, "select public.compta_extourner_ecriture('%s', 'annuler l\'\'annulation');" % ext['id'])],
             ['ALREADY_REVERSED', 'REVERSAL_OF_REVERSAL'])
    ext_arr = jsonq(db, ADMIN, "select public.compta_extourner_ecriture('%s', 'essai d\'\'arrondi');" % arr['id'])
    verifier('l\'extourne d\'une écriture avec arrondi s\'annule au centime',
             un(db, "select sum(debit_dop) - sum(credit_dop) || '|' || "
                    "sum(case when e.id = '%s' then debit_dop - credit_dop else credit_dop - debit_dop end) "
                    "from compta_lignes l join compta_ecritures e on e.id = l.ecriture_id "
                    "where e.id in ('%s', '%s') and l.compte_id = (select id from compta_comptes where code = '6910');"
                    % (arr['id'], arr['id'], ext_arr['id'])), '0.00|0.02')

    print('\nG. Périodes')
    ancien = publier(db, ADMIN, creer_ecr(db, ADMIN, ecriture(PREC, 'Loyer du mois passé', [
        L('6100', debit='15000'), L('1100', credit='15000')]))['id'])
    verifier('clôturer : motif obligatoire ; jamais un mois à venir',
             [refus(db, ADMIN, "select public.compta_changer_periode(date '%s', 'cloturee', 'fin');" % PREC),
              refus(db, ADMIN, "select public.compta_changer_periode(date '%s' + 40, 'cloturee', 'fin du mois');" % AUJ)],
             ['REASON_REQUIRED', 'PERIOD_INVALID'])
    clot = jsonq(db, ADMIN, "select public.compta_changer_periode(date '%s', 'cloturee', 'clôture mensuelle');" % PREC)
    verifier('le mois passé est clôturé', [clot['statut'], clot['change']], ['cloturee', True])
    tard = creer_ecr(db, ADMIN, ecriture(PREC, 'Facture oubliée', [L('6100', debit='800'), L('1100', credit='800')]))
    verifier('une écriture du mois clôturé ne se publie pas',
             refus(db, ADMIN, "select public.compta_publier_ecriture('%s');" % tard['id']), 'PERIOD_CLOSED')
    verifier('extourner dans le mois clôturé : refusé ; aujourd\'hui : permis',
             [refus(db, ADMIN, "select public.compta_extourner_ecriture('%s', 'mauvais compte', '%s');" % (ancien['id'], PREC)),
              jsonq(db, ADMIN, "select public.compta_extourner_ecriture('%s', 'mauvais compte');" % ancien['id'])['date']],
             ['PERIOD_CLOSED', AUJ])
    verifier('la liste des périodes de l\'année dit ce mois clôturé et ses brouillons',
             [(x['statut'], x['brouillons']) for x in jsonq(db, GERANT, "select public.compta_periodes(%s);" % PREC[:4])
              if x['mois'] == un(db, "select date_trunc('month', '%s'::date)::date;" % PREC)], [('cloturee', 1)])
    verifier('rouvrir : un gérant ne peut pas', refus(db, GERANT, "select public.compta_changer_periode(date '%s', "
                                                                    "'ouverte', 'facture oubliée');" % PREC), 'PERMISSION_DENIED')
    jsonq(db, ADMIN, "select public.compta_changer_periode(date '%s', 'ouverte', 'facture oubliée');" % PREC)
    verifier('rouvert, le brouillon se publie', publier(db, ADMIN, tard['id'])['statut'], 'publiee')

    print('\nH. Idempotence')
    cle = 'virement-BPD-0042'
    premiere = creer_ecr(db, ADMIN, ecriture(AUJ, 'Virement', [L('1110', debit='2500'), L('1100', credit='2500')]), True, cle)
    seconde = creer_ecr(db, ADMIN, ecriture(AUJ, 'Virement', [L('1110', debit='2500'), L('1100', credit='2500')]), True, cle)
    verifier('même clé : même écriture, « deja » au second appel, une seule ligne en base',
             [premiere['deja'], seconde['deja'], seconde['id'] == premiere['id'],
              un(db, "select count(*) from compta_ecritures where cle_source = 'manuel:%s';" % cle)],
             [False, True, True, '1'])
    resultats = []

    def lancer():
        resultats.append(db.comme(ADMIN, sql_creer(ecriture(AUJ, 'Double clic', [L('1110', debit='7'), L('1100', credit='7')]),
                                                   True, 'double-clic')))
    fils = [threading.Thread(target=lancer) for _ in range(4)]
    for f in fils:
        f.start()
    for f in fils:
        f.join()
    verifier('quatre appels simultanés avec la même clé : une seule écriture publiée',
             un(db, "select count(*) || '|' || min(statut) from compta_ecritures where cle_source = 'manuel:double-clic';"),
             '1|publiee')
    auto = jsonq(db, 'sql', "select public.compta_creer_interne(%s::jsonb, 'automatique', 'facture:%s:emission', true);"
                 % (q(json.dumps(ecriture(AUJ, 'Facture du colis', [L('1200', debit='51.50', devise='USD'),
                                                                    L('4100', credit='51.50', devise='USD')],
                                          source_type='facture', source_id=colis['facture']['id']))), colis['facture']['id']))
    encore = jsonq(db, 'sql', "select public.compta_creer_interne('{}'::jsonb, 'automatique', 'facture:%s:emission', true);"
                   % colis['facture']['id'])
    verifier('une source opérationnelle rejouée ne crée jamais une seconde écriture',
             [auto['origine'], auto['statut'], encore['deja'], encore['id'] == auto['id']],
             ['automatique', 'publiee', True, True])
    verifier('une clé de taux rejouée rend le même taux',
             [taux(db, ADMIN, 'HTG', '0.46', 'now()', cle='bcrd-htg-1')['deja'],
              taux(db, ADMIN, 'HTG', '0.46', 'now()', cle='bcrd-htg-1')['deja']], [False, True])

    print('\nI. Balance et plan comptable')
    debut = un(db, "select date_trunc('month', '%s'::date)::date;" % PREC)
    bal = jsonq(db, GERANT, "select public.compta_balance('%s', '%s');" % (debut, AUJ))
    direct = un(db, "select sum(debit_dop) || '|' || sum(credit_dop) from compta_lignes l join compta_ecritures e "
                    "on e.id = l.ecriture_id where e.statut = 'publiee' and e.date_comptable between '%s' and '%s';" % (debut, AUJ))
    verifier('balance : équilibrée, en DOP, publiées seulement, totaux = somme directe',
             [bal['equilibree'], bal['devise'], bal['base'], '%.2f|%.2f' % (bal['total_debit'], bal['total_credit'])],
             [True, 'DOP', 'publiees', '%.2f|%.2f' % tuple(float(x) for x in direct.split('|'))])
    brouillons = un(db, "select count(*) from compta_ecritures where statut = 'brouillon';")
    gros = creer_ecr(db, ADMIN, ecriture(AUJ, 'Brouillon énorme', [L('1100', debit='999999'), L('3100', credit='999999')]))
    verifier('un brouillon (%s déjà, plus un énorme) ne change pas la balance' % brouillons,
             jsonq(db, GERANT, "select public.compta_balance('%s', '%s');" % (debut, AUJ))['total_debit'], bal['total_debit'])
    plan = {c['code']: c for c in jsonq(db, GERANT, "select public.compta_plan_comptable();")}
    for code in ('1100', '1200', '4100', '6910'):
        verifier('plan comptable : solde du %s = somme directe' % code, '%.2f' % plan[code]['solde_dop'],
                 un(db, "select to_char(coalesce(sum(case when c.classe in ('actif','charge') then debit_dop - credit_dop "
                        "else credit_dop - debit_dop end), 0), 'FM999999990.00') from compta_lignes l "
                        "join compta_ecritures e on e.id = l.ecriture_id join compta_comptes c on c.id = l.compte_id "
                        "where e.statut = 'publiee' and c.code = '%s';" % code))
    verifier('toutes les écritures publiées sont équilibrées en DOP (contrôle global)',
             un(db, "select count(*) from (select e.id from compta_ecritures e join compta_lignes l on l.ecriture_id = e.id "
                    "where e.statut = 'publiee' group by e.id, e.total_dop "
                    "having sum(l.debit_dop) <> sum(l.credit_dop) or sum(l.debit_dop) <> e.total_dop) x;"), '0')
    liste = jsonq(db, GERANT, "select public.compta_ecritures('{\"statut\":\"brouillon\"}', 1);")
    verifier('la liste filtre les brouillons et dit la devise',
             [liste['total'], liste['devise_comptable'], gros['id'] in [x['id'] for x in liste['ecritures']]],
             [int(brouillons) + 1, 'DOP', True])
    verifier('la liste filtre par compte et par texte',
             [jsonq(db, GERANT, "select public.compta_ecritures('{\"compte\":\"6910\"}', 1);")['total'],
              jsonq(db, GERANT, "select public.compta_ecritures('{\"texte\":\"Loyer du mois\"}', 1);")['total']],
             [2, 2])
    verifier('un employé ne lit ni la balance ni la liste',
             [refus(db, EMPLOYE, "select public.compta_balance(current_date, current_date);"),
              refus(db, EMPLOYE, "select public.compta_ecritures('{}', 1);")], ['PERMISSION_DENIED'] * 2)

    print('\nJ. Journal')
    verifier('chaque geste est signé : l\'administrateur, sauf l\'écriture automatique (création, publication)',
             un(db, "select count(*) filter (where auteur_id is null) || '|' || "
                    "count(*) filter (where auteur_id is not null and auteur_id <> '%s') from journal_audit "
                    "where action like 'compta.%%';" % ADMIN), '2|0')
    verifier('les gestes attendus sont tous là',
             sorted(un(db, "select string_agg(distinct action, ',') from journal_audit where action like 'compta.%';").split(',')),
             sorted(['compta.compte.creation', 'compta.compte.modification', 'compta.ecriture.creation',
                     'compta.ecriture.extourne', 'compta.ecriture.modification', 'compta.ecriture.publication',
                     'compta.ecriture.suppression', 'compta.periode.cloture', 'compta.periode.reouverture',
                     'compta.taux.retrait', 'compta.taux.saisie', 'compta.taux.verification']))
    verifier('la clôture garde son motif',
             un(db, "select motif from journal_audit where action = 'compta.periode.cloture';"), 'clôture mensuelle')

    print('\nK. L\'opérationnel n\'a pas bougé')
    fin = M.empreintes(db, sauf=TABLES + ('journal_audit',))
    verifier('colis, factures, paiements, clients… identiques à avant la migration',
             {t: fin.get(t) for t in avant if t != 'journal_audit'}, {t: v for t, v in avant.items() if t != 'journal_audit'})

    n = sum(S.RESULTATS)
    print('\n%d vérifications, %d réussies.' % (len(S.RESULTATS), n))
    sys.exit(0 if n == len(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
