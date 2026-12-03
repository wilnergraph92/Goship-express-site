# -*- coding: utf-8 -*-
"""Le centre comptable, Phase 3b : fournisseurs, transporteur, dépenses, trésorerie
(outils/supabase-compta-fournisseurs.sql).

Base jetable, comme les autres bancs : rien ne sort, la production n'est jamais touchée.

  A. installation par-dessus une base en service, sans changer une donnée ;
  B. droits : administrateur (tout), gérant (saisir une dépense, lire), employé, cliente,
     visiteur (rien) ; tables fermées ;
  C. avant le démarrage : les documents s'enregistrent, aucune écriture ; démarrer les reprend ;
  D. le transporteur : facture colis par colis (somme = facture), doublon refusé, colis déjà
     facturé refusé, écart contre le coût calculé, dette sans charge, paiements partiels (charge
     au paiement), pas de trop-payé, compte de trésorerie contrôlé, paiement annulé, facture
     annulée ;
  E. les dépenses : soumission, doublon, approbation (écriture), rejet (motif), annulation,
     devise étrangère au taux du jour ;
  F. un document d'avant le démarrage payé après : la charge seule ;
  G. lectures : fournisseurs et reste dû, dettes par ancienneté, dépenses par catégorie,
     trésorerie = sommes directes ;
  H. rien ne s'efface ; rejouer ne crée rien ; tout est équilibré ; journal.

    python3 outils/essais-services/essai-compta-fournisseurs.py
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
NOUVEAU = 'supabase-compta-fournisseurs.sql'
TABLES = ('fournisseurs', 'factures_fournisseurs', 'factures_fournisseurs_colis', 'paiements_fournisseurs', 'depenses')
BASE_COLIS = {'client_id': MARIE, 'description': 'Robe', 'service': 'aerien', 'pays_destination': 'DO',
              'destination': 'Santo Domingo', 'expediteur': 'Shein', 'lieu': 'Miami (Medley), FL'}


def q(v):
    return "'" + str(v).replace("'", "''") + "'"


def js(d):
    return "%s::jsonb" % q(json.dumps(d))


def refus(db, compte, texte):
    e = db.erreur(compte, texte)
    return 'permission' if e.startswith('permission denied') else e


def solde(db, code, devise='DOP'):
    return un(db, "select coalesce(sum(l.debit - l.credit), 0) from compta_lignes l join compta_comptes c on c.id = l.compte_id "
                  "join compta_ecritures e on e.id = l.ecriture_id where c.code = '%s' and l.devise = '%s' "
                  "and e.statut = 'publiee';" % (code, devise))


def ecriture(db, cle):
    return un(db, "select coalesce((select statut || ':' || (select count(*) from compta_lignes where ecriture_id = e.id) "
                  "from compta_ecritures e where cle_source = %s), 'aucune');" % q(cle))


def facture_f(db, compte, d, cle=None):
    return jsonq(db, compte, "select public.enregistrer_facture_fournisseur(%s, %s);" % (js(d), q(cle) if cle else 'null'))


def payer_f(db, compte, facture, d, cle=None):
    return jsonq(db, compte, "select public.payer_facture_fournisseur('%s', %s, %s);" % (facture, js(d), q(cle) if cle else 'null'))


def depense(db, compte, d, cle=None):
    return jsonq(db, compte, "select public.soumettre_depense(%s, %s);" % (js(d), q(cle) if cle else 'null'))


def main():
    db = S.Base()
    db.sql(S.DOUBLURES)

    print('A. Installation par-dessus une base en service')
    verifier('ce fichier est dans la chaîne officielle, après supabase-compta-clients.sql',
             CHAINE[CHAINE.index(NOUVEAU) - 1] if NOUVEAU in CHAINE else None, 'supabase-compta-clients.sql')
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
    DEBUT = un(db, "select ('%s'::date - 10);" % AUJ)
    AVANT = un(db, "select ('%s'::date - 20);" % AUJ)
    c1 = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=10.3))
    c2 = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=10, pays_destination='HT', destination='Jacmel'))
    avant = M.empreintes(db)
    for _ in range(3):
        sortie = db.fichier(M.chemin(NOUVEAU))
    verifier('la migration s\'installe, puis se relance deux fois sans erreur', 'oui', 'oui')
    apres = M.empreintes(db, sauf=TABLES + ('compta_comptes',))
    verifier('aucune donnée existante n\'a changé (%d tables)' % len(avant),
             {t: apres.get(t) for t in avant if t != 'compta_comptes'}, {t: v for t, v in avant.items() if t != 'compta_comptes'})
    verifier('le contrôle de fin de fichier : 5 | 1 | f | t',
             [l for l in sortie.splitlines() if '|' in l][-1].replace(' ', ''), '5|1|f|t')
    verifier('les colis ont leur coût calculé (Phase 2) : 1 740,70 et 1 690 DOP',
             un(db, "select string_agg(cout_transporteur::text, ',' order by cout_transporteur desc) from compta_envois;"),
             '1740.70,1690.00')

    print('\nB. Les droits')
    verifier('créer un fournisseur, une facture, payer : administrateur seulement',
             [refus(db, GERANT, "select public.creer_fournisseur('{\"nom\":\"X\"}');"),
              refus(db, EMPLOYE, "select public.creer_fournisseur('{\"nom\":\"X\"}');"),
              refus(db, MARIE, "select public.fournisseurs_liste();"),
              refus(db, None, "select public.creer_fournisseur('{\"nom\":\"X\"}');")],
             ['PERMISSION_DENIED', 'PERMISSION_DENIED', 'PERMISSION_DENIED', 'permission'])
    verifier('les tables sont fermées, même à l\'administrateur connecté',
             [refus(db, ADMIN, "select count(*) from public.%s;" % t) for t in TABLES], ['permission'] * len(TABLES))
    tr = jsonq(db, ADMIN, "select public.creer_fournisseur('{\"nom\":\"Transportes Caribe\",\"type\":\"transporteur\","
                          "\"devise\":\"DOP\"}');")
    verifier('le transporteur : charge par défaut 5100 (coût du transporteur), en DOP, sans RNC inventé',
             [tr['compte_charge'], tr['devise'], tr['identifiant_fiscal']], ['5100', 'DOP', ''])
    verifier('les refus : nom en double (casse comprise), compte de charge invalide, devise inconnue',
             [refus(db, ADMIN, "select public.creer_fournisseur('{\"nom\":\"transportes caribe\"}');"),
              refus(db, ADMIN, "select public.creer_fournisseur('{\"nom\":\"Y\",\"compte_charge\":\"4100\"}');"),
              refus(db, ADMIN, "select public.creer_fournisseur('{\"nom\":\"Y\",\"devise\":\"EUR\"}');")],
             ['SUPPLIER_EXISTS', 'ACCOUNT_INVALID', 'CURRENCY_UNKNOWN'])
    loyer = jsonq(db, ADMIN, "select public.creer_fournisseur('{\"nom\":\"Immobilière du Port\"}');")

    print('\nC. Avant le démarrage, puis démarrer')
    ancienne = facture_f(db, ADMIN, {'fournisseur': loyer['id'], 'numero': 'LOY-10', 'date': AVANT, 'montant': '25000'})
    f_avant = facture_f(db, ADMIN, {'fournisseur': loyer['id'], 'numero': 'LOY-11', 'date': AUJ, 'montant': '25000'})
    verifier('avant le démarrage : les factures s\'enregistrent, aucune écriture',
             un(db, "select count(*) from compta_ecritures;"), '0')
    jsonq(db, ADMIN, "select public.compta_saisir_taux('USD', 60, (date '%s' - 60)::timestamptz, 'banque_centrale', 'BCRD', true);" % AUJ)
    jsonq(db, ADMIN, "select public.compta_demarrer('%s', 'Démarrage de la comptabilité');" % DEBUT)
    verifier('démarrée : la facture du jour est reprise (dette 25 000 DOP), celle d\'avant le démarrage non',
             [ecriture(db, 'facture_fournisseur:%s' % f_avant['id']), ecriture(db, 'facture_fournisseur:%s' % ancienne['id'])],
             ['publiee:2', 'aucune'])

    print('\nD. Le transporteur, colis par colis')
    ff = {'fournisseur': tr['id'], 'numero': 'TC-001', 'date': AUJ, 'montant': '3440.70', 'piece': 'drive://factures/TC-001.pdf',
          'colis': [{'colis_id': c1['colis']['id'], 'montant': '1740.70'}, {'colis_id': c2['colis']['id'], 'montant': '1700.00'}]}
    verifier('la somme des colis doit égaler la facture',
             refus(db, ADMIN, "select public.enregistrer_facture_fournisseur(%s, null);"
                   % js(dict(ff, montant='3500.00'))), 'BILL_TOTAL_MISMATCH')
    t1 = facture_f(db, ADMIN, ff, 'tc-001')
    verifier('enregistrée : 3 440,70 DOP, à payer ; même clé = même facture',
             [t1['montant'], t1['statut'], facture_f(db, ADMIN, ff, 'tc-001')['deja']], [3440.7, 'a_payer', True])
    verifier('le même numéro chez le même fournisseur : doublon refusé',
             refus(db, ADMIN, "select public.enregistrer_facture_fournisseur(%s, null);" % js(ff)), 'SUPPLIER_INVOICE_DUPLICATE')
    verifier('un colis déjà sur une facture du transporteur : refusé',
             refus(db, ADMIN, "select public.enregistrer_facture_fournisseur(%s, null);" % js(dict(
                 ff, numero='TC-002', montant='1740.70', colis=[{'colis_id': c1['colis']['id'], 'montant': '1740.70'}]))),
             'PARCEL_ALREADY_BILLED')
    ec = jsonq(db, GERANT, "select public.compta_ecarts_transporteur('%s');" % t1['id'])
    verifier('écart contre le coût calculé : 0 pour le colis de 10,3 lb, +10 DOP pour celui d\'Haïti',
             sorted([x['ecart'] for x in ec]), [0.0, 10.0])
    verifier('la dette : débit 1390 / crédit 2100, aucune charge (coût au paiement)',
             [ecriture(db, 'facture_fournisseur:%s' % t1['id']), solde(db, '5100'), solde(db, '2100')],
             ['publiee:2', '0', '-28440.70'])
    verifier('les refus d\'un paiement : trop-payé, compte de produit, banque réservée aux USD',
             [refus(db, ADMIN, "select public.payer_facture_fournisseur('%s', %s, null);"
                    % (t1['id'], js({'montant': '3440.71', 'compte_tresorerie': '1110'}))),
              refus(db, ADMIN, "select public.payer_facture_fournisseur('%s', %s, null);"
                    % (t1['id'], js({'montant': '100', 'compte_tresorerie': '4100'}))),
              (jsonq(db, ADMIN, "select public.compta_creer_compte('{\"code\":\"1111\",\"nom\":\"Banco Popular USD\","
                                "\"classe\":\"actif\",\"devise\":\"USD\",\"parent\":\"1110\"}');") or True) and
              refus(db, ADMIN, "select public.payer_facture_fournisseur('%s', %s, null);"
                    % (t1['id'], js({'montant': '100', 'compte_tresorerie': '1111'})))],
             ['SUPPLIER_OVERPAYMENT', 'ACCOUNT_INVALID', 'ACCOUNT_INVALID'])
    p1 = payer_f(db, ADMIN, t1['id'], {'montant': '1000', 'compte_tresorerie': '1110', 'reference': 'VIR-77'}, 'p-tc-1')
    verifier('paiement partiel 1 000 DOP : 4 lignes ; charge 5100 = 1 000 ; banque 1110 = −1 000',
             [ecriture(db, 'paiement_fournisseur:%s' % p1['id']), solde(db, '5100'), solde(db, '1110')],
             ['publiee:4', '1000.00', '-1000.00'])
    p2 = payer_f(db, ADMIN, t1['id'], {'montant': '2440.70', 'compte_tresorerie': '1100'})
    verifier('le reste (2 440,70) : facture payée ; charge = 3 440,70 ; 1390 de cette facture soldé',
             [un(db, "select statut from factures_fournisseurs where id = '%s';" % t1['id']), solde(db, '5100')],
             ['payee', '3440.70'])
    verifier('payer une facture déjà payée : refusé',
             refus(db, ADMIN, "select public.payer_facture_fournisseur('%s', %s, null);"
                   % (t1['id'], js({'montant': '1', 'compte_tresorerie': '1100'}))), 'SUPPLIER_INVOICE_CLOSED')
    verifier('annuler une facture qui a reçu des paiements : refusé',
             refus(db, ADMIN, "select public.annuler_facture_fournisseur('%s', 'erreur de saisie');" % t1['id']),
             'SUPPLIER_INVOICE_PAID')
    jsonq(db, ADMIN, "select public.annuler_paiement_fournisseur('%s', 'chèque refusé');" % p2['id'])
    verifier('paiement annulé : extourne ; la facture revient à payer (reste 2 440,70) ; charge 1 000',
             [un(db, "select count(*) from compta_ecritures where extourne_de = (select id from compta_ecritures "
                     "where cle_source = 'paiement_fournisseur:%s');" % p2['id']),
              un(db, "select statut || ':' || (montant - paye) from factures_fournisseurs where id = '%s';" % t1['id']),
              solde(db, '5100')], ['1', 'a_payer:2440.70', '1000.00'])
    jsonq(db, ADMIN, "select public.annuler_facture_fournisseur('%s', 'loyer facturé deux fois');" % f_avant['id'])
    verifier('facture sans paiement annulée : son écriture est extournée, dette 0',
             [un(db, "select statut from factures_fournisseurs where id = '%s';" % f_avant['id']),
              un(db, "select count(*) from compta_ecritures where extourne_de = (select id from compta_ecritures "
                     "where cle_source = 'facture_fournisseur:%s');" % f_avant['id'])], ['annulee', '1'])

    print('\nE. Les dépenses')
    d_ok = {'date': AUJ, 'montant': '1500', 'devise': 'DOP', 'compte_charge': '6100', 'compte_tresorerie': '1100',
            'beneficiaire': 'Papelería Central', 'reference': 'NCF-B0100000123', 'description': 'Rubans et étiquettes',
            'piece': 'drive://recus/papeleria-123.jpg'}
    verifier('employé, cliente : ne saisissent pas de dépense',
             [refus(db, EMPLOYE, "select public.soumettre_depense(%s, null);" % js(d_ok)),
              refus(db, MARIE, "select public.soumettre_depense(%s, null);" % js(d_ok))], ['PERMISSION_DENIED'] * 2)
    d1 = depense(db, GERANT, d_ok)
    verifier('le gérant soumet : « soumise », aucune écriture', [d1['statut'], ecriture(db, 'depense:%s' % d1['id'])],
             ['soumise', 'aucune'])
    verifier('les refus : même dépense deux fois, date à venir, catégorie qui n\'est pas une charge',
             [refus(db, GERANT, "select public.soumettre_depense(%s, null);" % js(d_ok)),
              refus(db, GERANT, "select public.soumettre_depense(%s, null);" % js(dict(d_ok, date='2999-01-01', reference=''))),
              refus(db, GERANT, "select public.soumettre_depense(%s, null);" % js(dict(d_ok, compte_charge='4100', reference='')))],
             ['EXPENSE_DUPLICATE', 'DATE_INVALID', 'ACCOUNT_INVALID'])
    verifier('le gérant n\'approuve pas', refus(db, GERANT, "select public.decider_depense('%s', true, '');" % d1['id']),
             'PERMISSION_DENIED')
    jsonq(db, ADMIN, "select public.decider_depense('%s', true, '');" % d1['id'])
    verifier('approuvée : débit 6100 / crédit 1100, 1 500 DOP',
             [ecriture(db, 'depense:%s' % d1['id']), solde(db, '6100')], ['publiee:2', '1500.00'])
    verifier('décider deux fois : refusé', refus(db, ADMIN, "select public.decider_depense('%s', true, '');" % d1['id']),
             'EXPENSE_DECIDED')
    d2 = depense(db, GERANT, dict(d_ok, reference='', montant='300', beneficiaire='Taxi'))
    verifier('rejet sans motif : refusé ; avec motif : rejetée, aucune écriture',
             [refus(db, ADMIN, "select public.decider_depense('%s', false, 'non');" % d2['id']),
              jsonq(db, ADMIN, "select public.decider_depense('%s', false, 'sans justificatif');" % d2['id'])['statut'],
              ecriture(db, 'depense:%s' % d2['id'])], ['REASON_REQUIRED', 'rejetee', 'aucune'])
    d3 = depense(db, ADMIN, dict(d_ok, reference='INV-9', montant='40', devise='USD', compte_tresorerie='1111',
                                 beneficiaire='Google Workspace'))
    jsonq(db, ADMIN, "select public.decider_depense('%s', true, 'abonnement');" % d3['id'])
    verifier('dépense en USD : 40 $ au taux du jour = 2 400 DOP, montant d\'origine gardé',
             un(db, "select l.devise || ':' || l.debit || ':' || l.debit_dop from compta_lignes l join compta_ecritures e "
                    "on e.id = l.ecriture_id where e.cle_source = 'depense:%s' and l.debit > 0;" % d3['id']), 'USD:40.00:2400.00')
    jsonq(db, ADMIN, "select public.annuler_depense('%s', 'remboursée par le fournisseur');" % d1['id'])
    verifier('dépense approuvée puis annulée : extourne, charge 6100 revenue à 0',
             [un(db, "select statut from depenses where id = '%s';" % d1['id']), solde(db, '6100')], ['annulee', '0.00'])

    print('\nF. Un document d\'avant le démarrage, payé après')
    pa = payer_f(db, ADMIN, ancienne['id'], {'montant': '25000', 'compte_tresorerie': '1110'})
    verifier('la dette n\'était pas en comptabilité : le paiement passe la charge seule (2 lignes)',
             ecriture(db, 'paiement_fournisseur:%s' % pa['id']), 'publiee:2')

    print('\nG. Lectures')
    liste = {x['nom']: x for x in jsonq(db, GERANT, "select public.fournisseurs_liste();")}
    verifier('fournisseurs : le transporteur doit encore 2 440,70 DOP (1 facture)',
             [liste['Transportes Caribe']['reste_du'], liste['Transportes Caribe']['factures_a_payer']],
             [{'DOP': 2440.7}, 1])
    ag = jsonq(db, GERANT, "select public.compta_dettes_agees();")
    verifier('dettes par ancienneté : 2 440,70 DOP de 0 à 30 jours',
             [(x['fournisseur'], x['devise'], x['j0_30'], x['total']) for x in ag['lignes']],
             [('Transportes Caribe', 'DOP', 2440.7, 2440.7)])
    verifier('la dette en comptabilité (2100, DOP) = le reste dû des factures comptées',
             solde(db, '2100'), '-2440.70')
    dl = jsonq(db, GERANT, "select public.depenses_liste('{}', 1);")
    verifier('dépenses : 3, par catégorie (approuvées seulement) 6100 en USD 40',
             [dl['total'], [(x['compte'], x['devise'], x['montant']) for x in dl['par_categorie']]],
             [3, [('6100', 'USD', 40.0)]])
    tre = {c['code']: c for c in jsonq(db, GERANT, "select public.compta_tresorerie();")['comptes']}
    verifier('trésorerie : chaque compte 11xx = somme directe (1100, 1110, 1111)',
             [(tre[c]['soldes'], '%.2f' % tre[c]['solde_dop']) for c in ('1100', '1110', '1111')],
             [({'DOP': float(solde(db, '1100'))} if float(solde(db, '1100')) else {'DOP': 0.0}, '%.2f' % float(solde(db, '1100'))),
              ({'DOP': -26000.0}, '-26000.00'), ({'USD': -40.0}, '-2400.00')])

    print('\nH. Contrôles')
    verifier('rien ne s\'efface, même depuis le SQL Editor',
             [refus(db, 'sql', "delete from %s;" % t) for t in TABLES], ['RECORD_LOCKED'] * len(TABLES))
    nb = un(db, "select count(*) from compta_ecritures;")
    verifier('rattraper : 0 écriture de plus', [jsonq(db, ADMIN, "select public.compta_rattraper();")['ecritures_creees'],
                                               un(db, "select count(*) from compta_ecritures;")], [0, nb])
    verifier('toutes les écritures publiées sont équilibrées en DOP ; aucune en attente',
             [un(db, "select count(*) from (select e.id from compta_ecritures e join compta_lignes l on l.ecriture_id = e.id "
                     "where e.statut = 'publiee' group by e.id having sum(l.debit_dop) <> sum(l.credit_dop)) x;"),
              un(db, "select count(*) from compta_ecritures where statut = 'brouillon';")], ['0', '0'])
    verifier('le journal a chaque geste',
             sorted(un(db, "select string_agg(distinct action, ',') from journal_audit where action like 'compta.%' "
                           "and action not like 'compta.ecriture%' and action not like 'compta.taux%' "
                           "and action not like 'compta.compte%';").split(',')),
             sorted(['compta.demarrage', 'compta.depense.annulation', 'compta.depense.approbation', 'compta.depense.rejet',
                     'compta.depense.soumission', 'compta.facture_fournisseur.annulation',
                     'compta.facture_fournisseur.creation', 'compta.fournisseur.creation',
                     'compta.paiement_fournisseur.annulation', 'compta.paiement_fournisseur.creation']))

    n = sum(S.RESULTATS)
    print('\n%d vérifications, %d réussies.' % (len(S.RESULTATS), n))
    sys.exit(0 if n == len(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
