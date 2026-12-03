# -*- coding: utf-8 -*-
"""Le centre comptable, Phase 2 : tarifs, promotion, coût du transporteur
(outils/supabase-compta-tarifs.sql).

Base jetable, comme les autres bancs : rien ne sort, la production n'est jamais touchée.
On installe la chaîne SANS ce fichier, on enregistre un colis, on pose la migration trois
fois, puis :

  A. installation par-dessus une base en service : aucune donnée changée, aucun ancien colis
     noté après coup, tarifs() inchangée sans promotion (5 et 10) ;
  B. les calculs du cahier des charges : 10 lb, 10,3 lb, 10,75 lb, 11 lb, tarif normal et
     promotion, coût 169 DOP/lb ; aucun arrondi à la livre ;
  C. la promotion : l'administrateur l'allume, la change, l'éteint ; les nouveaux colis la
     prennent, les anciens gardent leur prix ; dernier jour inclus (31/12/2026 23:59 de Santo
     Domingo : promotion ; 01/01/2027 00:00 : 5 $) ; refus et droits ;
  D. l'instantané d'un colis à sa facture : poids, tarif, promotion, produit en USD, coût en
     DOP ; maritime et destination sans tarif : « à saisir » ; prix fixé sans poids ;
  E. le tarif du transporteur se change pour l'avenir, jamais pour le passé ;
  F. une seule fois par colis : regroupement, ligne rejouée ;
  G. immuabilité des tarifs et des instantanés ;
  H. la comptabilité ne fait jamais échouer une facture (anomalie notée) ;
  I. lectures et droits ; J. journal ; K. aucun « ceil » sur le chemin du prix.

    python3 outils/essais-services/essai-compta-tarifs.py
"""
import importlib.util
import json
import os
import re
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
_spec = importlib.util.spec_from_file_location('essai_moteur', os.path.join(ICI, 'essai-moteur-suivi.py'))
M = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(M)
S = M.S

ADMIN, MARIE, EMPLOYE, GERANT = S.ADMIN, M.MARIE, M.EMPLOYE, M.GERANT
verifier, jsonq, creer, un = S.verifier, S.jsonq, S.creer, S.un
CHAINE = M.CHAINE
NOUVEAU = 'supabase-compta-tarifs.sql'
RACINE = os.path.normpath(os.path.join(ICI, '..', '..'))
BASE_COLIS = {'client_id': MARIE, 'description': 'Robe', 'service': 'aerien', 'pays_destination': 'DO',
              'destination': 'Santo Domingo', 'expediteur': 'Shein', 'lieu': 'Miami (Medley), FL'}


def q(v):
    return "'" + str(v).replace("'", "''") + "'"


def refus(db, compte, texte):
    e = db.erreur(compte, texte)
    return 'permission' if e.startswith('permission denied') else e


def colis(db, compte, **champs):
    return creer(db, compte, dict(BASE_COLIS, **champs))


def envoi(db, colis_id):
    sortie = un(db, "select coalesce((select to_jsonb(e)::text from compta_envois e where colis_id = '%s'), 'null');" % colis_id)
    return json.loads(sortie)


def calcul(db, poids, tarif_client, tarif_tr=169):
    r = json.loads(un(db, "select public.calcul_envoi(%s, %s, %s)::text;" % (poids, tarif_client, tarif_tr)))
    return (r['poids_lb'], r['produit_usd'], r['cout_transporteur'])


def en_vigueur(db, moment):
    return json.loads(un(db, "select public.tarif_client_en_vigueur(%s::timestamptz)::text;" % q(moment)))['par_livre']


def main():
    db = S.Base()
    db.sql(S.DOUBLURES)

    print('A. Installation par-dessus une base en service')
    verifier('ce fichier est dans la chaîne officielle, après supabase-compta.sql',
             CHAINE[CHAINE.index(NOUVEAU) - 1] if NOUVEAU in CHAINE else None, 'supabase-compta.sql')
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
    ancien = colis(db, EMPLOYE, poids_lb=4)
    avant = M.empreintes(db)
    for _ in range(3):
        sortie = db.fichier(M.chemin(NOUVEAU))
    verifier('la migration s\'installe, puis se relance deux fois sans erreur', 'oui', 'oui')
    apres = M.empreintes(db, sauf=('tarifs_livre', 'compta_envois', 'compta_anomalies'))
    verifier('aucune donnée existante n\'a changé (%d tables)' % len(avant), {t: apres.get(t) for t in avant}, avant)
    verifier('le contrôle de fin de fichier : 2 | 2 | 5 | 1 | f',
             [l for l in sortie.splitlines() if '|' in l][-1].replace(' ', ''), '2|2|5|1|f')
    verifier('relancée, elle n\'ajoute pas de tarif du transporteur (toujours 2 : HT et DO, aérien, 169 DOP)',
             un(db, "select string_agg(pays_destination || ':' || service || ':' || par_livre::numeric(10,2) || ':' || devise, ',' "
                    "order by pays_destination) from tarifs_livre;"), 'DO:aerien:169.00:DOP,HT:aerien:169.00:DOP')
    verifier('un colis facturé AVANT la migration n\'est pas noté après coup (pas de rattrapage)',
             envoi(db, ancien['colis']['id']), None)
    t = jsonq(db, EMPLOYE, "select public.tarifs();")
    verifier('sans promotion, tarifs() dit toujours 5 et 10 (plus normal = 5, aucune promotion)',
             [float(t['par_livre']), t['frais_service'], float(t['normal']), t['promotion']], [5.0, 10, 5.0, None])

    print('\nB. Les calculs du cahier des charges (poids exact, jamais arrondi à la livre)')
    for poids, client, attendu in ((10, 5, (10, 50.00, 1690.00)), (10, 4.90, (10, 49.00, 1690.00)),
                                   (10.3, 5, (10.3, 51.50, 1740.70)), (10.3, 4.90, (10.3, 50.47, 1740.70)),
                                   (10.75, 5, (10.75, 53.75, 1816.75)), (11, 5, (11, 55.00, 1859.00))):
        verifier('%s lb à %s $/lb : %s $ ; coût %s DOP' % (poids, client, attendu[1], attendu[2]),
                 calcul(db, poids, client), attendu)
    verifier('un tarif absent donne un montant vide, jamais zéro', calcul(db, 10, 'null', 'null'), (10, None, None))
    c103 = colis(db, EMPLOYE, poids_lb=10.3)
    verifier('un vrai colis de 10,3 lb : poids gardé 10,30, prix 51,50 $', (c103['colis']['poids_lb'], c103['colis']['prix_usd']),
             (10.3, 51.5))
    e = envoi(db, c103['colis']['id'])
    verifier('… son instantané : 51,50 $ de produit, 169 DOP/lb, coût 1 740,70 DOP, pas de promotion',
             [e['poids_lb'], e['produit_usd'], e['tarif_client_usd'], e['tarif_transporteur'], e['devise_cout'],
              e['cout_transporteur'], e['cout_statut'], e['promotion_id'], e['facture_id'] == c103['facture']['id']],
             [10.3, 51.5, 5, 169, 'DOP', 1740.7, 'calcule', None, True])
    for poids in (10.75, 11):
        c = colis(db, EMPLOYE, poids_lb=poids, pays_destination='HT', destination='Pétion-Ville')
        e = envoi(db, c['colis']['id'])
        verifier('%s lb vers Haïti : le poids reste %s, coût %s DOP' % (poids, poids, round(poids * 169, 2)),
                 [e['poids_lb'], e['cout_transporteur']], [poids, round(poids * 169, 2)])

    print('\nC. La promotion')
    AUJ = un(db, "select (now() at time zone 'America/Santo_Domingo')::date;")
    # La fin du cahier des charges (31/12/2026), tant qu'elle n'est pas passée ; sinon dans 10 jours
    DERNIER = '2026-12-31' if AUJ <= '2026-12-31' else un(db, "select ('%s'::date + 10);" % AUJ)
    LENDEMAIN = un(db, "select ('%s'::date + 1);" % DERNIER)
    verifier('allumer la promotion : administrateur seulement',
             [refus(db, GERANT, "select public.regler_promotion(4.90, null, 'fin d''année');"),
              refus(db, EMPLOYE, "select public.regler_promotion(4.90, null, 'fin d''année');"),
              refus(db, MARIE, "select public.regler_promotion(4.90, null, 'fin d''année');"),
              refus(db, None, "select public.regler_promotion(4.90, null, 'fin d''année');")],
             ['PERMISSION_DENIED'] * 3 + ['permission'])
    verifier('les refus : 0 $, 3 décimales, plus de 1 000 $, dernier jour passé',
             [refus(db, ADMIN, "select public.regler_promotion(0, null, '');"),
              refus(db, ADMIN, "select public.regler_promotion(4.905, null, '');"),
              refus(db, ADMIN, "select public.regler_promotion(1000.01, null, '');"),
              refus(db, ADMIN, "select public.regler_promotion(4.90, date '%s' - 1, '');" % AUJ)],
             ['INVALID_RATE', 'INVALID_RATE', 'INVALID_RATE', 'INVALID_DATE'])
    r = jsonq(db, ADMIN, "select public.regler_promotion(4.90, '%s', 'Promotion de fin d''année');" % DERNIER)
    verifier('allumée : tarif en vigueur 4,90 $, normal 5 $, dernier jour %s' % DERNIER,
             [float(r['par_livre']), float(r['normal']), r['promotion']['dernier_jour']], [4.9, 5.0, DERNIER])
    verifier('dernier jour INCLUS : %s 23:59:59 (Santo Domingo) → 4,90 ; %s 00:00 → 5' % (DERNIER, LENDEMAIN),
             [float(en_vigueur(db, '%s 23:59:59 America/Santo_Domingo' % DERNIER)),
              float(en_vigueur(db, '%s 00:00:00 America/Santo_Domingo' % LENDEMAIN))], [4.9, 5.0])
    verifier('tarifs() le dit à l\'employé (le formulaire préremplit ce tarif)',
             float(jsonq(db, EMPLOYE, "select public.tarifs();")['par_livre']), 4.9)
    cp = colis(db, EMPLOYE, poids_lb=10.3)
    verifier('un nouveau colis sans tarif saisi prend la promotion : 10,3 lb = 50,47 $',
             [cp['colis']['tarif_lb_usd'], cp['colis']['prix_usd']], [4.9, 50.47])
    cp2 = colis(db, EMPLOYE, poids_lb=10, tarif_lb_usd=4.90)
    ep = envoi(db, cp2['colis']['id'])
    verifier('un colis à 4,90 envoyé par la page : 49,00 $, instantané marqué promotion, coût inchangé 1 690 DOP',
             [cp2['colis']['prix_usd'], ep['promotion_id'] == r['promotion']['id'], ep['cout_transporteur']], [49.0, True, 1690.0])
    verifier('pendant la promotion, un employé ne met pas 5 $ (tarif particulier, invoices.edit)',
             refus(db, EMPLOYE, "select public.creer_colis(%s::jsonb, null, true);" % q(json.dumps(dict(BASE_COLIS, poids_lb=2, tarif_lb_usd=5)))),
             'PERMISSION_DENIED')
    c5 = colis(db, ADMIN, poids_lb=10, tarif_lb_usd=5)
    verifier('… l\'administrateur, si : 50,00 $, et l\'instantané n\'est pas une promotion',
             [c5['colis']['prix_usd'], envoi(db, c5['colis']['id'])['promotion_id']], [50.0, None])
    verifier('les colis enregistrés avant la promotion gardent leur prix (51,50 $)',
             un(db, "select prix_usd from colis where id = '%s';" % c103['colis']['id']), '51.50')
    r2 = jsonq(db, ADMIN, "select public.regler_promotion(4.75, null, 'Black Friday');")
    verifier('changer la promotion : 4,75 $ sans fin ; l\'ancienne est arrêtée, jamais deux à la fois',
             [float(r2['par_livre']), r2['promotion']['dernier_jour'],
              un(db, "select count(*) from tarifs_livre where nature = 'promotion_client' and (fin is null or fin > now());")],
             [4.75, None, '1'])
    verifier('… le colis pris à 4,90 garde 4,90 et 50,47 $',
             un(db, "select tarif_lb_usd || '|' || prix_usd from colis where id = '%s';" % cp['colis']['id']), '4.90|50.47')
    arr = jsonq(db, ADMIN, "select public.arreter_promotion('fin de la promotion');")
    verifier('éteindre : le tarif normal revient (5 $) pour les nouveaux colis',
             [float(arr['par_livre']), arr['promotion'], colis(db, EMPLOYE, poids_lb=10)['colis']['prix_usd']], [5.0, None, 50.0])
    verifier('éteindre deux fois : « aucune promotion » ; un gérant ne peut pas',
             [refus(db, ADMIN, "select public.arreter_promotion('encore');"),
              refus(db, GERANT, "select public.arreter_promotion('encore');")], ['NO_PROMOTION', 'PERMISSION_DENIED'])

    print('\nD. Les envois sans coût automatique')
    mar = colis(db, EMPLOYE, poids_lb=50, service='maritime')
    verifier('maritime (sur devis) : coût « à saisir », aucun tarif, jamais zéro',
             (lambda x: [x['cout_statut'], x['tarif_transporteur'], x['cout_transporteur'], x['produit_usd']])(envoi(db, mar['colis']['id'])),
             ['a_saisir', None, None, 250.0])
    us = colis(db, EMPLOYE, poids_lb=3, pays_destination='US', destination='Miami')
    verifier('destination sans tarif du transporteur (USA) : « à saisir »',
             envoi(db, us['colis']['id'])['cout_statut'], 'a_saisir')
    fixe = colis(db, ADMIN, poids_lb=None, prix_fixe_usd=80)
    verifier('prix fixé à la main sans poids : produit 80 $, prix fixe, coût « à saisir »',
             (lambda x: [x['prix_fixe'], x['tarif_client_usd'], x['produit_usd'], x['cout_statut']])(envoi(db, fixe['colis']['id'])),
             [True, None, 80.0, 'a_saisir'])

    print('\nE. Le tarif du transporteur change pour l\'avenir')
    verifier('les refus : gérant, motif, tarif, destination',
             [refus(db, GERANT, "select public.regler_tarif_transporteur('HT', 'aerien', 175, 'nouveau contrat');"),
              refus(db, ADMIN, "select public.regler_tarif_transporteur('HT', 'aerien', 175, 'non');"),
              refus(db, ADMIN, "select public.regler_tarif_transporteur('HT', 'aerien', 0, 'nouveau contrat');"),
              refus(db, ADMIN, "select public.regler_tarif_transporteur('FR', 'aerien', 175, 'nouveau contrat');")],
             ['PERMISSION_DENIED', 'REASON_REQUIRED', 'INVALID_RATE', 'INVALID_DESTINATION'])
    jsonq(db, ADMIN, "select public.regler_tarif_transporteur('HT', 'aerien', 175, 'nouveau contrat Haïti');")
    ht = colis(db, EMPLOYE, poids_lb=10, pays_destination='HT', destination='Jacmel')
    do = colis(db, EMPLOYE, poids_lb=10)
    verifier('Haïti passe à 175 DOP/lb (1 750 DOP), la République dominicaine reste à 169 (1 690 DOP)',
             [envoi(db, ht['colis']['id'])['cout_transporteur'], envoi(db, do['colis']['id'])['cout_transporteur']],
             [1750.0, 1690.0])
    verifier('… les instantanés d\'avant gardent 169 DOP/lb',
             un(db, "select count(*) from compta_envois where pays_destination = 'HT' and tarif_transporteur = 169;"), '2')

    print('\nF. Une seule fois par colis')
    a = colis(db, EMPLOYE, poids_lb=2)
    b = colis(db, EMPLOYE, poids_lb=3)
    nb = un(db, "select count(*) from compta_envois;")
    g = jsonq(db, ADMIN, "select public.regrouper(array['%s','%s']::uuid[], array[]::uuid[], false, 'reg-compta');"
              % (a['facture']['id'], b['facture']['id']))
    nouvelle = (g.get('facture') or {}).get('id')
    verifier('regrouper deux factures : aucun instantané de plus, les deux colis suivent la nouvelle facture',
             [un(db, "select count(*) from compta_envois;"),
              un(db, "select count(*) from compta_envois where colis_id in ('%s','%s') and facture_id = '%s' "
                     "and premiere_facture_id in ('%s','%s');" % (a['colis']['id'], b['colis']['id'], nouvelle,
                                                                 a['facture']['id'], b['facture']['id']))],
             [nb, '2'])
    verifier('… et leurs montants n\'ont pas bougé (10 $ et 15 $)',
             un(db, "select string_agg(produit_usd::text, ',' order by produit_usd) from compta_envois "
                    "where colis_id in ('%s','%s');" % (a['colis']['id'], b['colis']['id'])), '10.00,15.00')
    db.sql("select public.compta_noter_envoi('%s', '%s', 999);" % (a['colis']['id'], a['facture']['id']))
    verifier('noter le même colis une seconde fois ne change ni le nombre ni le produit',
             [un(db, "select count(*) from compta_envois;"), envoi(db, a['colis']['id'])['produit_usd']], [nb, 10.0])

    print('\nG. Immuabilité')
    verifier('un instantané ne se modifie ni ne s\'efface ; un tarif ne se modifie ni ne s\'efface',
             [refus(db, 'sql', "update compta_envois set produit_usd = 1 where colis_id = '%s';" % c103['colis']['id']),
              refus(db, 'sql', "delete from compta_envois where colis_id = '%s';" % c103['colis']['id']),
              refus(db, 'sql', "truncate compta_envois;"),
              refus(db, 'sql', "update tarifs_livre set par_livre = 1 where nature = 'transporteur';"),
              refus(db, 'sql', "delete from tarifs_livre;")],
             ['SNAPSHOT_LOCKED', 'SNAPSHOT_LOCKED', 'SNAPSHOT_LOCKED', 'TARIFF_LOCKED', 'TARIFF_LOCKED'])
    verifier('deux tarifs du transporteur ne se chevauchent pas ; un tarif terminé ne se rallonge pas',
             [refus(db, 'sql', "insert into tarifs_livre (nature, devise, par_livre, pays_destination, service, debut) "
                               "values ('transporteur', 'DOP', 150, 'DO', 'aerien', now() - interval '1 day');"),
              refus(db, 'sql', "update tarifs_livre set fin = now() + interval '1 year' where nature = 'promotion_client' "
                               "and fin < now();")],
             ['TARIFF_OVERLAP', 'TARIFF_LOCKED'])
    verifier('les tables sont fermées, même à l\'administrateur connecté',
             [refus(db, ADMIN, "select count(*) from public.%s;" % x) for x in ('tarifs_livre', 'compta_envois', 'compta_anomalies')],
             ['permission'] * 3)

    print('\nH. La comptabilité ne fait jamais échouer une facture')
    db.sql("alter table compta_envois rename to compta_envois_cache;")
    panne = colis(db, EMPLOYE, poids_lb=1)
    db.sql("alter table compta_envois_cache rename to compta_envois;")
    verifier('table introuvable : le colis et sa facture sont créés quand même',
             [panne['colis']['prix_usd'], bool(panne['facture']['id'])], [5.0, True])
    verifier('… et l\'incident est noté (source, colis, code), sans donnée client',
             un(db, "select source || '|' || (source_id = '%s') || '|' || code from compta_anomalies order by id desc limit 1;"
                % panne['colis']['id']), 'compta_envois|true|42P01')

    print('\nI. Lectures et droits')
    h = jsonq(db, ADMIN, "select public.historique_tarifs();")
    verifier('l\'historique : 2 promotions terminées, 3 tarifs du transporteur dont 2 en cours',
             [len([x for x in h['tarifs'] if x['nature'] == 'promotion_client' and not x['en_cours']]),
              len([x for x in h['tarifs'] if x['nature'] == 'transporteur']),
              len([x for x in h['tarifs'] if x['nature'] == 'transporteur' and x['en_cours']])], [2, 3, 2])
    verifier('gérant (accounting.view) : lit l\'historique et les envois ; employé : non',
             [isinstance(jsonq(db, GERANT, "select public.historique_tarifs();"), dict),
              jsonq(db, GERANT, "select public.compta_envois_liste(null, null, 1);")['total'],
              refus(db, EMPLOYE, "select public.historique_tarifs();"),
              refus(db, EMPLOYE, "select public.compta_envois_liste(null, null, 1);")],
             [True, int(un(db, "select count(*) from compta_envois;")), 'PERMISSION_DENIED', 'PERMISSION_DENIED'])
    liste = jsonq(db, GERANT, "select public.compta_envois_liste(null, null, 1);")
    verifier('la liste : envois « à saisir », produit en USD et coût en DOP = sommes directes',
             [liste['a_saisir'], '%.2f' % liste['produit_usd'], '%.2f' % liste['cout_dop']],
             [int(un(db, "select count(*) from compta_envois where cout_statut = 'a_saisir';")),
              un(db, "select sum(produit_usd) from compta_envois;"),
              un(db, "select sum(cout_transporteur) from compta_envois where devise_cout = 'DOP';")])
    verifier('tarifs() : jamais aux visiteurs', refus(db, None, "select public.tarifs();"), 'permission')
    verifier('aucune écriture comptable n\'a été publiée (Phase 3)', un(db, "select count(*) from compta_ecritures;"), '0')

    print('\nJ. Journal')
    verifier('chaque réglage est journalisé avec son auteur et son motif',
             un(db, "select string_agg(action || ':' || (auteur_id = '%s') || ':' || motif, ' / ' order by id) "
                    "from journal_audit where action like 'tarif.%%';" % ADMIN),
             'tarif.promotion:true:Promotion de fin d\'année / tarif.promotion:true:Black Friday / '
             'tarif.promotion_arret:true:fin de la promotion / tarif.transporteur:true:nouveau contrat Haïti')

    print('\nK. Aucun arrondi à la livre sur le chemin du prix')
    corps = un(db, "select string_agg(pg_get_functiondef(p.oid), ' ') from pg_proc p join pg_namespace n "
                   "on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in "
                   "('prix_transport', 'calcul_envoi', 'regles_colis', 'tarifs', 'tarif_client_en_vigueur', "
                   "'compta_noter_envoi', 'regles_facture_ligne');")
    verifier('base : ni ceil, ni ceiling, ni trunc dans les fonctions du prix', re.findall(r'\b(ceil|ceiling|trunc)\s*\(', corps), [])
    api = open(os.path.join(RACINE, 'assets', 'js', 'api.js'), encoding='utf-8').read()
    morceaux = []
    for nom in ('arrondi', 'tarifDe', 'prixTransport', 'prixColis', 'tarifLigne', 'reglesColis'):
        i = api.index('function %s(' % nom)
        morceaux.append(api[i:api.index('\n  }\n', i)])
    verifier('page (api.js) : aucun Math.ceil dans le calcul du prix', [m for m in morceaux if 'ceil' in m], [])

    n = sum(S.RESULTATS)
    print('\n%d vérifications, %d réussies.' % (len(S.RESULTATS), n))
    sys.exit(0 if n == len(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
