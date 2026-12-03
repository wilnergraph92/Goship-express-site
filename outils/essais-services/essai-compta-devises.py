# -*- coding: utf-8 -*-
"""Le centre comptable, Phase 4 : le multi-devise (outils/supabase-compta-devises.sql).

Base jetable, comme les autres bancs : rien ne sort, la production n'est jamais touchée.
Taux : USD 60 DOP (factures d'il y a trois jours), puis 62 DOP (aujourd'hui) ; HTG 0,47 DOP.

  A. installation par-dessus une base en service, sans changer une donnée ni une écriture ;
  B. paiement en dollars d'une facture d'il y a trois jours : la créance est soldée à sa valeur
     historique (60), la caisse au taux du jour (62), l'écart est un gain de change réalisé ;
  C. paiement MonCash noté en gourdes : l'écriture en dollars est extournée et refaite en HTG ;
     sans taux HTG elle attend, le taux arrive, elle se publie avec son change ;
  D. deux paiements partiels : la valeur historique au prorata, le dernier prend le reste ; la
     créance de la facture retombe à 0 en USD ET en DOP ;
  E. paiement annulé : tout s'extourne, la créance revient à sa valeur historique ;
  F. fournisseur en dollars : la dette soldée à sa valeur historique, une perte de change ;
  G. une écriture saisie à la main ne fixe jamais un montant en DOP ; une extourne est l'exact
     inverse (montants fixés et change compris) ;
  H. conversion (sens, taux, refus sans taux), change réalisé, marge brute en DOP (jamais
     « bénéfice net ») ; droits ; tout est équilibré ; un taux nouveau ne change rien au passé.

    python3 outils/essais-services/essai-compta-devises.py
"""
import importlib.util
import json
import os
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
NOUVEAU = 'supabase-compta-devises.sql'
BASE_COLIS = {'client_id': MARIE, 'description': 'Robe', 'service': 'aerien', 'pays_destination': 'DO',
              'destination': 'Santo Domingo', 'expediteur': 'Shein', 'lieu': 'Miami (Medley), FL'}


def q(v):
    return "'" + str(v).replace("'", "''") + "'"


def js(d):
    return "%s::jsonb" % q(json.dumps(d))


def refus(db, compte, texte):
    e = db.erreur(compte, texte)
    return 'permission' if e.startswith('permission denied') else e


def payer(db, facture, montant, moyen='especes'):
    r = jsonq(db, ADMIN, "select public.enregistrer_paiement('%s', %s, null);" % (facture, js({'montant_usd': montant, 'moyen': moyen})))
    return (r.get('paiement') or {}).get('id') or un(
        db, "select id from paiements where facture_id = '%s' order by cree_le desc limit 1;" % facture)


def reste_facture(db, facture):
    """La créance d'une facture, en USD et en DOP (écritures publiées)."""
    return un(db, "select coalesce(sum(l.debit - l.credit), 0) || '|' || coalesce(sum(l.debit_dop - l.credit_dop), 0) "
                  "from compta_lignes l join compta_comptes c on c.id = l.compte_id join compta_ecritures e on e.id = l.ecriture_id "
                  "where c.systeme = 'clients' and l.facture_id = '%s' and e.statut = 'publiee';" % facture)


def lignes(db, cle):
    return un(db, "select coalesce((select string_agg(c.code || ':' || l.devise || ':' || (l.debit + l.credit) || ':' || "
                  "coalesce(l.debit_dop, 0) || '/' || coalesce(l.credit_dop, 0) || case when l.dop_fixe then 'h' else '' end, "
                  "' ' order by l.rang) from compta_lignes l join compta_comptes c on c.id = l.compte_id "
                  "join compta_ecritures e on e.id = l.ecriture_id where e.cle_source = %s), 'aucune');" % q(cle))


def statut(db, cle):
    return un(db, "select coalesce((select statut from compta_ecritures where cle_source = %s), 'aucune');" % q(cle))


def solde_dop(db, systeme):
    return un(db, "select coalesce(sum(l.debit_dop - l.credit_dop), 0) from compta_lignes l join compta_comptes c "
                  "on c.id = l.compte_id join compta_ecritures e on e.id = l.ecriture_id "
                  "where c.systeme = '%s' and e.statut = 'publiee';" % systeme)


def main():
    db = S.Base()
    db.sql(S.DOUBLURES)

    print('A. Installation par-dessus une base en service')
    verifier('ce fichier est dans la chaîne officielle, après supabase-compta-fournisseurs.sql',
             CHAINE[CHAINE.index(NOUVEAU) - 1] if NOUVEAU in CHAINE else None, 'supabase-compta-fournisseurs.sql')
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
    AUJ = un(db, "select (now() at time zone 'America/Santo_Domingo')::date;")
    IL3 = un(db, "select ('%s'::date - 3);" % AUJ)
    DEBUT = un(db, "select ('%s'::date - 10);" % AUJ)
    jsonq(db, ADMIN, "select public.compta_saisir_taux('USD', 60, (date '%s' - 60)::timestamptz, 'banque_centrale', 'BCRD', true);" % AUJ)
    fa = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=10.3))['facture']['id']      # 51,50 $
    fb = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=10))['facture']['id']        # 50 $
    fc = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=10.3))['facture']['id']      # 51,50 $ (+10 de frais plus tard)
    db.sql("set session_replication_role = replica; update factures set cree_le = '%s 12:00 America/Santo_Domingo' "
           "where id in ('%s','%s','%s'); set session_replication_role = origin;" % (IL3, fa, fb, fc))
    jsonq(db, ADMIN, "select public.compta_demarrer('%s', 'Démarrage de la comptabilité');" % DEBUT)
    avant = M.empreintes(db)
    for _ in range(3):
        sortie = db.fichier(M.chemin(NOUVEAU))
    verifier('la migration s\'installe, puis se relance deux fois sans erreur', 'oui', 'oui')
    apres = M.empreintes(db, sauf=('compta_paiements_devises',))
    verifier('aucune donnée ni écriture existante n\'a changé (%d tables)' % len(avant),
             {t: apres.get(t) for t in avant if t not in ('compta_lignes', 'compta_ecritures')},
             {t: v for t, v in avant.items() if t not in ('compta_lignes', 'compta_ecritures')})
    verifier('… les écritures déjà publiées gardent leurs montants (seules deux colonnes neutres s\'ajoutent)',
             un(db, "select count(*) || ':' || sum(total_dop) || ':' || bool_or(solde_change) from compta_ecritures;"),
             '3:9180.00:false')
    verifier('le contrôle de fin de fichier : 2 | 1 | f | 0',
             [l for l in sortie.splitlines() if '|' in l][-1].replace(' ', ''), '2|1|f|0')
    verifier('les créances d\'il y a trois jours sont à 60 : 51,50 $ = 3 090 DOP',
             reste_facture(db, fa), '51.50|3090.00')
    jsonq(db, ADMIN, "select public.compta_saisir_taux('USD', 62, now() - interval '1 hour', 'banque_centrale', 'BCRD', true);")

    print('\nB. Paiement en dollars, au taux du jour')
    pa = payer(db, fa, 51.50)
    verifier('caisse 51,50 USD à 62 = 3 193 ; créance et revenu à 60 = 3 090 (h) ; gain de change 103',
             lignes(db, 'paiement:%s' % pa),
             '1100:USD:51.50:3193.00/0.00 1200:USD:51.50:0.00/3090.00h 2160:USD:51.50:3090.00/0.00h 4100:USD:51.50:0.00/3090.00h '
             '6900:DOP:103.00:0.00/103.00')
    verifier('la créance de la facture : 0 en USD et 0 en DOP', reste_facture(db, fa), '0.00|0.00')
    verifier('le revenu est à la valeur de la facture (3 090), le change à part (gain 103)',
             [solde_dop(db, 'produit_transport'), solde_dop(db, 'ecarts_change')], ['-3090.00', '-103.00'])

    print('\nC. Paiement MonCash, reçu en gourdes')
    pb = payer(db, fb, 50, 'moncash')
    verifier('d\'abord en dollars (1120 USD 50 à 62)', lignes(db, 'paiement:%s' % pb).split(' ')[0], '1120:USD:50.00:3100.00/0.00')
    verifier('noter la devise : employé non ; dollars, montant, paiement inconnu refusés',
             [refus(db, EMPLOYE, "select public.noter_devise_recue('%s', 'HTG', 6600);" % pb),
              refus(db, ADMIN, "select public.noter_devise_recue('%s', 'USD', 50);" % pb),
              refus(db, ADMIN, "select public.noter_devise_recue('%s', 'HTG', 0);" % pb),
              refus(db, ADMIN, "select public.noter_devise_recue(gen_random_uuid(), 'HTG', 6600);")],
             ['PERMISSION_DENIED', 'CURRENCY_SAME', 'AMOUNT_INVALID', 'PAYMENT_NOT_FOUND'])
    jsonq(db, GERANT, "select public.noter_devise_recue('%s', 'HTG', 6600, 'Reçu MonCash 4471');" % pb)
    verifier('sans taux HTG : l\'écriture en dollars est extournée, la nouvelle attend (brouillon)',
             [un(db, "select count(*) from compta_ecritures where extourne_de = (select id from compta_ecritures "
                     "where cle_source = 'paiement:%s');" % pb), statut(db, 'paiement:%s:devise' % pb)], ['1', 'brouillon'])
    verifier('noter deux fois : refusé', refus(db, ADMIN, "select public.noter_devise_recue('%s', 'HTG', 6600);" % pb),
             'ALREADY_NOTED')
    jsonq(db, ADMIN, "select public.compta_saisir_taux('HTG', 0.47, (date '%s' - 60)::timestamptz, 'banque_centrale', 'BRH', true);" % AUJ)
    verifier('le taux HTG arrive : publiée — 6 600 HTG à 0,47 = 3 102 ; créance à 3 000 ; gain 102',
             [statut(db, 'paiement:%s:devise' % pb), lignes(db, 'paiement:%s:devise' % pb)],
             ['publiee', '1120:HTG:6600.00:3102.00/0.00 1200:USD:50.00:0.00/3000.00h 2160:USD:50.00:3000.00/0.00h '
                         '4100:USD:50.00:0.00/3000.00h 6900:DOP:102.00:0.00/102.00'])
    verifier('le portefeuille 1120 : 6 600 HTG, 0 USD', un(
        db, "select string_agg(l.devise || '=' || x, ',' order by l.devise) from (select l.devise, sum(l.debit - l.credit) x "
            "from compta_lignes l join compta_comptes c on c.id = l.compte_id join compta_ecritures e on e.id = l.ecriture_id "
            "where c.code = '1120' and e.statut = 'publiee' group by l.devise) l;"), 'HTG=6600.00,USD=0.00')
    verifier('la créance de la facture : 0 en USD et en DOP', reste_facture(db, fb), '0.00|0.00')

    print('\nD. Paiements partiels')
    jsonq(db, ADMIN, "select public.changer_frais_service('%s', true);" % fc)
    verifier('frais ajoutés aujourd\'hui (10 $ à 62 = 620) : créance 61,50 $ = 3 710 DOP', reste_facture(db, fc), '61.50|3710.00')
    pc1 = payer(db, fc, 30, 'banque')
    verifier('30 $ : valeur historique au prorata = 30 × 3 710 / 61,50 = 1 809,76',
             lignes(db, 'paiement:%s' % pc1).split(' ')[1], '1200:USD:30.00:0.00/1809.76h')
    pc2 = payer(db, fc, 31.50)
    verifier('31,50 $ : le reste exact, 1 900,24 ; la créance retombe à 0 en USD et en DOP',
             [lignes(db, 'paiement:%s' % pc2).split(' ')[1], reste_facture(db, fc)], ['1200:USD:31.50:0.00/1900.24h', '0.00|0.00'])
    verifier('le revenu de cette facture = 3 710 DOP (transport et frais au prorata)', un(
        db, "select sum(l.credit_dop) from compta_lignes l join compta_comptes c on c.id = l.compte_id "
            "join compta_ecritures e on e.id = l.ecriture_id where c.classe = 'produit' and l.facture_id = '%s' "
            "and e.statut = 'publiee';" % fc), '3710.00')

    print('\nE. Paiement annulé')
    jsonq(db, ADMIN, "select public.annuler_paiement('%s', 'paiement contesté');" % pb)
    verifier('la créance revient à sa valeur historique (50 $ = 3 000), les gourdes sortent, le gain s\'annule',
             [reste_facture(db, fb), un(db, "select coalesce(sum(l.debit - l.credit), 0) from compta_lignes l "
                                            "join compta_comptes c on c.id = l.compte_id join compta_ecritures e on e.id = l.ecriture_id "
                                            "where c.code = '1120' and l.devise = 'HTG' and e.statut = 'publiee';")],
             ['50.00|3000.00', '0.00'])

    verifier('compte client = reste dû des factures (Marie), en dollars',
             jsonq(db, GERANT, "select public.compta_compte_client('%s');" % MARIE)['concorde'], True)

    print('\nF. Un fournisseur en dollars')
    s = jsonq(db, ADMIN, "select public.creer_fournisseur('{\"nom\":\"Google Cloud\",\"devise\":\"USD\"}');")
    jsonq(db, ADMIN, "select public.compta_creer_compte('{\"code\":\"1111\",\"nom\":\"Banco Popular USD\",\"classe\":\"actif\","
                     "\"devise\":\"USD\",\"parent\":\"1110\"}');")
    ff = jsonq(db, ADMIN, "select public.enregistrer_facture_fournisseur(%s, null);"
               % js({'fournisseur': s['id'], 'numero': 'GC-77', 'date': IL3, 'montant': '100'}))
    verifier('facture de 100 $ d\'il y a trois jours : dette à 60 = 6 000 DOP',
             lignes(db, 'facture_fournisseur:%s' % ff['id']), '1390:USD:100.00:6000.00/0.00 2100:USD:100.00:0.00/6000.00')
    pf = jsonq(db, ADMIN, "select public.payer_facture_fournisseur('%s', %s, null);"
               % (ff['id'], js({'montant': '100', 'compte_tresorerie': '1111'})))
    verifier('payée aujourd\'hui (62) : dette et charge à 6 000 (h), banque 6 200, perte de change 200',
             lignes(db, 'paiement_fournisseur:%s' % pf['id']),
             '2100:USD:100.00:6000.00/0.00h 1111:USD:100.00:0.00/6200.00 6100:USD:100.00:6000.00/0.00h 1390:USD:100.00:0.00/6000.00h '
             '6900:DOP:200.00:200.00/0.00')

    print('\nG. Montants fixés et extournes')
    m = jsonq(db, ADMIN, "select public.compta_creer_ecriture(%s, true, null);" % js(
        {'date': AUJ, 'libelle': 'Essai', 'lignes': [{'compte': '1111', 'debit': '10', 'devise': 'USD', 'dop': '1'},
                                                     {'compte': '3100', 'credit': '620'}]}))
    verifier('une écriture saisie : la clé « dop » est ignorée, le taux vérifié s\'applique (10 $ = 620)',
             [x['debit_dop'] for x in m['lignes']][0], 620.0)
    verifier('… et elle ne peut pas se dire « solde de change »',
             un(db, "select solde_change from compta_ecritures where id = '%s';" % m['id']), 'f')
    ida = un(db, "select id from compta_ecritures where cle_source = 'paiement:%s';" % pa)
    ext = jsonq(db, ADMIN, "select public.compta_extourner_ecriture('%s', 'essai d''extourne');" % ida)
    verifier('extourne d\'un paiement avec change : chaque compte s\'annule au centime (montants fixés compris)',
             un(db, "select count(*) from (select l.compte_id from compta_lignes l where l.ecriture_id in ('%s','%s') "
                    "group by l.compte_id having sum(l.debit_dop - l.credit_dop) <> 0 or sum(l.debit - l.credit) <> 0) x;"
                % (ida, ext['id'])), '0')
    verifier('un nouveau taux ne change aucune écriture publiée',
             [jsonq(db, ADMIN, "select public.compta_saisir_taux('USD', 65, now(), 'banque_centrale', 'BCRD', true);")['statut'],
              lignes(db, 'paiement:%s' % pc1).split(' ')[0]], ['verifie', '1110:USD:30.00:1860.00/0.00'])

    print('\nH. Conversion, change réalisé, marge brute')
    c = jsonq(db, GERANT, "select public.compta_convertir(100, 'USD', 'DOP', now() - interval '30 minutes');")
    verifier('100 USD → DOP au taux du moment (62) : 6 200, sens « DOP pour 1 unité »',
             [c['resultat'], c['sens'], c['taux']['USD']], [6200.0, 'DOP pour 1 unité', 62])
    c2 = jsonq(db, GERANT, "select public.compta_convertir(100, 'HTG', 'USD', now() - interval '30 minutes');")
    verifier('100 HTG → USD, par le DOP : 47 DOP / 62 = 0,76 $', [c2['equivalent_dop'], c2['resultat']], [47.0, 0.76])
    verifier('les refus : pas de taux à cette date, devise inconnue, employé',
             [refus(db, GERANT, "select public.compta_convertir(1, 'USD', 'DOP', now() - interval '400 days');"),
              refus(db, GERANT, "select public.compta_convertir(1, 'EUR', 'DOP');"),
              refus(db, EMPLOYE, "select public.compta_convertir(1, 'USD', 'DOP');")],
             ['RATE_MISSING', 'CURRENCY_UNKNOWN', 'PERMISSION_DENIED'])
    ch = jsonq(db, GERANT, "select public.compta_change_realise('%s', '%s');" % (DEBUT, AUJ))
    verifier('change réalisé = somme directe du compte 6900', '%.2f' % -ch['net'], solde_dop(db, 'ecarts_change'))
    # Un coût du transporteur pour la marge : la facture du colis A, payée en DOP
    tr = jsonq(db, ADMIN, "select public.creer_fournisseur('{\"nom\":\"Transportes Caribe\",\"type\":\"transporteur\"}');")
    colis_a = un(db, "select colis_id from facture_lignes where facture_id = '%s';" % fa)
    ft = jsonq(db, ADMIN, "select public.enregistrer_facture_fournisseur(%s, null);" % js(
        {'fournisseur': tr['id'], 'numero': 'TC-1', 'date': AUJ, 'montant': '1740.70',
         'colis': [{'colis_id': colis_a, 'montant': '1740.70'}]}))
    jsonq(db, ADMIN, "select public.payer_facture_fournisseur('%s', %s, null);" % (ft['id'], js({'montant': '1740.70', 'compte_tresorerie': '1110'})))
    mb = jsonq(db, GERANT, "select public.compta_marge_brute('%s', '%s');" % (DEBUT, AUJ))
    k = mb['comptabilisee']
    verifier('marge brute en DOP, dite comme telle : produits − coût du transporteur, jamais « bénéfice net »',
             [mb['libelle'], mb['devise'], k['base'], '%.2f' % k['marge_brute'], 'net' in json.dumps(mb, ensure_ascii=False).replace('pas le bénéfice net', '')],
             ['Marge brute (pas le bénéfice net)', 'DOP', 'publiees',
              '%.2f' % (k['produits'] - k['cout_transporteur']), False])
    verifier('produits = comptes 4xxx publiés ; coût = 5100 publié (1 740,70)',
             ['%.2f' % k['produits'], '%.2f' % k['cout_transporteur']],
             ['%.2f' % -(float(solde_dop(db, 'produit_transport')) + float(solde_dop(db, 'produit_frais_service'))
                         + float(solde_dop(db, 'autres_produits'))), '1740.70'])
    verifier('le pourcentage de marge = marge / produits', k['marge_pct'],
             round(100 * k['marge_brute'] / k['produits'], 1))
    e = mb['envois']
    verifier('l\'estimation par colis : produit converti au taux du jour de la facture, coût en DOP, « estimation »',
             [e['base'], e['colis'], '%.2f' % e['marge_brute_estimee_dop']],
             ['estimation', 3, '%.2f' % (e['produit_dop'] - e['cout_dop'])])
    verifier('marge brute : employé non', refus(db, EMPLOYE, "select public.compta_marge_brute('%s', '%s');" % (DEBUT, AUJ)),
             'PERMISSION_DENIED')
    verifier('toutes les écritures publiées sont équilibrées en DOP ; aucune en attente', [
        un(db, "select count(*) from (select e.id from compta_ecritures e join compta_lignes l on l.ecriture_id = e.id "
               "where e.statut = 'publiee' group by e.id having sum(l.debit_dop) <> sum(l.credit_dop)) x;"),
        un(db, "select count(*) from compta_ecritures where statut = 'brouillon';")], ['0', '0'])
    verifier('la devise reçue ne se modifie ni ne s\'efface',
             [refus(db, 'sql', "update compta_paiements_devises set montant = 1;"), refus(db, 'sql', "delete from compta_paiements_devises;")],
             ['RECORD_LOCKED', 'RECORD_LOCKED'])

    n = sum(S.RESULTATS)
    print('\n%d vérifications, %d réussies.' % (len(S.RESULTATS), n))
    sys.exit(0 if n == len(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
