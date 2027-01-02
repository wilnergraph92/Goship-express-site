# -*- coding: utf-8 -*-
"""Le centre comptable, Phase 8 : la recette de bout en bout (les 17 parcours du cahier des charges).

Une seule base jetable, toute la chaîne de migrations, et une histoire réaliste du début à la fin :
des colis pesés au dixième de livre, une promotion, des factures, des paiements partiels et complets en
dollars à un taux qui bouge, le transporteur qui facture et qu'on paie, une dépense, un paiement annulé,
la balance, le grand livre, les états financiers, le brouillon fiscal, le rapprochement bancaire, la
clôture d'un mois, les droits, et chaque opération rejouée pour s'assurer qu'elle ne double rien.

À la fin, les invariants globaux : aucun client, colis, facture ni paiement en double ; toutes les
écritures publiées équilibrées ; les écritures et leurs taux figés ; AUCUN appel extérieur (aucune
requête HTTP — ni e-mail, ni paiement, ni DGII) ; la base de production jamais touchée (base jetable).

Le parcours 17 (écrans, tailles d'écran, non-régression du reste de GoShip) est éprouvé par
essai-compta-navigateur.mjs et par la suite complète des bancs (TEST_RESULTS.md).

    python3 outils/essais-services/essai-compta-recette.py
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
BASE_COLIS = {'client_id': MARIE, 'description': 'Robe', 'service': 'aerien', 'pays_destination': 'DO',
              'destination': 'Santo Domingo', 'expediteur': 'Shein', 'lieu': 'Miami (Medley), FL'}


def q(v):
    return "'" + str(v).replace("'", "''") + "'"


def js(d):
    return "%s::jsonb" % q(json.dumps(d))


def refus(db, compte, texte):
    e = db.erreur(compte, texte)
    return 'permission' if e.startswith('permission denied') else e


def creance(db, facture):
    """La créance d'une facture au compte Clients : USD|DOP (écritures publiées)."""
    return un(db, "select coalesce(sum(l.debit - l.credit), 0) || '|' || coalesce(sum(l.debit_dop - l.credit_dop), 0) "
                  "from compta_lignes l join compta_comptes c on c.id = l.compte_id join compta_ecritures e on e.id = l.ecriture_id "
                  "where c.systeme = 'clients' and l.facture_id = '%s' and e.statut = 'publiee';" % facture)


def solde(db, code, devise=None):
    return un(db, "select coalesce(sum(l.debit_dop - l.credit_dop), 0) from compta_lignes l join compta_comptes c on c.id = l.compte_id "
                  "join compta_ecritures e on e.id = l.ecriture_id where c.code = '%s' and e.statut = 'publiee'%s;"
                  % (code, " and l.devise = '%s'" % devise if devise else ''))


def payer(db, facture, montant, moyen, cle):
    jsonq(db, ADMIN, "select public.enregistrer_paiement('%s', %s, %s);" % (facture, js({'montant_usd': montant, 'moyen': moyen}), q(cle)))
    return un(db, "select id from paiements where cle_idempotence = %s;" % q(cle))


def empreinte(db, table):
    return un(db, "select count(*) || ':' || md5(coalesce(string_agg(to_jsonb(x)::text, '|' order by to_jsonb(x)::text), '')) "
                  "from public.%s x;" % table)


def main():
    db = S.Base()
    db.sql(S.DOUBLURES)
    print('0. Toute la chaîne de migrations, sur une base jetable')
    for f in CHAINE:
        db.fichier(M.chemin(f))
    verifier('la chaîne complète (%d fichiers) s\'installe, centre comptable compris' % len(CHAINE),
             ['supabase-compta-rapprochement.sql' in CHAINE,
              un(db, "select count(*) from pg_proc where proname in ('compta_publier_ecriture', 'fiscal_rapport', 'banque_rapprocher');")],
             [True, '3'])
    for uid, email, nom in ((ADMIN, 'equipe@goship.test', 'Ada Admin'), (EMPLOYE, 'employe@goship.test', 'Emma Employée'),
                            (GERANT, 'gerant@goship.test', 'Gaston Gérant'), (MARIE, 'marie@exemple.com', 'Marie-Ange Dorvil')):
        db.sql("""insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
                  values ('%s', '%s', now(), '{"nom_complet":"%s","pays":"DO","ville":"Santo Domingo",
                          "telephone":"+1 809 000 0000","langue":"fr"}'::jsonb);""" % (uid, email, nom))
    db.sql("select public.definir_admin('equipe@goship.test');")
    jsonq(db, ADMIN, "select public.changer_role('employe@goship.test', 'employe');")
    jsonq(db, ADMIN, "select public.changer_role('gerant@goship.test', 'gerant');")
    AUJ = un(db, "select (now() at time zone 'America/Santo_Domingo')::date;")
    MOIS = AUJ[:8] + '01'
    jsonq(db, ADMIN, "select public.compta_saisir_taux('USD', 60, (date '%s' - 60)::timestamptz, 'banque_centrale', 'BCRD, essai', true);" % AUJ)
    jsonq(db, ADMIN, "select public.compta_demarrer('%s', 'Démarrage de la recette');" % un(db, "select ('%s'::date - 10);" % AUJ))

    print('\n1. Un colis au poids exact')
    a = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=10.3))
    fa = a['facture']['id']
    verifier('10,3 lb restent 10,3 lb (aucun arrondi à la livre supérieure) : 10,3 × 5 = 51,50 $',
             [a['colis']['poids_lb'], a['colis']['prix_usd'], a['colis']['tarif_lb_usd']], [10.3, 51.5, 5.0])

    print('\n2. Le tarif et la limite de la promotion')
    # Le dernier jour ne peut pas être passé (INVALID_DATE) : il suit la date du jour de la
    # recette plutôt qu'une date écrite en dur, comme dans essai-compta-tarifs.py
    DERNIER = un(db, "select ('%s'::date + 10);" % AUJ)
    LENDEMAIN = un(db, "select ('%s'::date + 11);" % AUJ)
    jsonq(db, ADMIN, "select public.regler_promotion(4.90, '%s', 'Promotion de fin d''année (recette)');" % DERNIER)
    vig = lambda m: float(json.loads(un(db, "select public.tarif_client_en_vigueur(%s::timestamptz)::text;" % q(m)))['par_livre'])
    verifier('promotion jusqu\'au %s INCLUS : 23:59:59 → 4,90 ; le lendemain 00:00 → 5,00 (heure de Santo Domingo)' % DERNIER,
             [vig(DERNIER + ' 23:59:59 America/Santo_Domingo'), vig(LENDEMAIN + ' 00:00:00 America/Santo_Domingo')], [4.9, 5.0])
    b = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=10.3))
    fb = b['facture']['id']
    verifier('un colis enregistré pendant la promotion : 10,3 × 4,90 = 50,47 $ ; le premier garde 51,50 $',
             [b['colis']['prix_usd'], un(db, "select prix_usd from colis where id = '%s';" % a['colis']['id'])], [50.47, '51.50'])

    print('\n3. La facture du client : une créance, pas encore un revenu')
    verifier('facture de 51,50 $ : créance de 51,50 $ = 3 090 DOP au taux vérifié (60) ; aucun produit',
             [creance(db, fa), solde(db, '4100')], ['51.50|3090.00', '0'])

    print('\n4. Le coût du transporteur')
    verifier('instantané à la facture : 10,3 lb × 169 DOP = 1 740,70 DOP, poids exact gardé',
             un(db, "select poids_lb || '|' || cout_transporteur || '|' || devise_cout from compta_envois where colis_id = '%s';"
                    % a['colis']['id']), '10.30|1740.70|DOP')

    print('\n5 et 6. Paiements partiel puis complet, en dollars, à un taux qui a changé')
    jsonq(db, ADMIN, "select public.compta_saisir_taux('USD', 62, now() - interval '1 hour', 'banque_centrale', 'BCRD, essai', true);")
    p1 = payer(db, fa, 20, 'especes', 'recette-p1')
    verifier('20 $ reçus : caisse 20 × 62 = 1 240 ; la créance baisse à sa valeur historique (20 × 60) ; gain de change 40',
             [un(db, "select debit_dop from compta_lignes l join compta_ecritures e on e.id = l.ecriture_id join compta_comptes c "
                     "on c.id = l.compte_id where e.cle_source = 'paiement:%s' and c.code = '1100';" % p1),
              creance(db, fa), solde(db, '6900')], ['1240.00', '31.50|1890.00', '-40.00'])
    verifier('l\'écriture garde son instantané de taux (62, avec la référence du taux vérifié)',
             un(db, "select distinct dop_par_unite::numeric(8,2) || '|' || (taux_id is not null) from compta_lignes l join compta_ecritures e "
                    "on e.id = l.ecriture_id join compta_comptes c on c.id = l.compte_id where e.cle_source = 'paiement:%s' and c.code = '1100';" % p1),
             '62.00|true')
    payer(db, fa, 31.50, 'especes', 'recette-p2')
    verifier('payée en entier : facture « payee », créance 0 en USD ET en DOP ; revenu 3 090 DOP (valeur de la facture)',
             [un(db, "select statut from factures where id = '%s';" % fa), creance(db, fa), solde(db, '4100')],
             ['payee', '0.00|0.00', '-3090.00'])
    gele = empreinte(db, 'compta_lignes')
    jsonq(db, ADMIN, "select public.compta_saisir_taux('USD', 65, now() - interval '1 minute', 'banque_centrale', 'BCRD, essai', true);")
    verifier('un nouveau taux (65) ne change rien à ce qui est publié', empreinte(db, 'compta_lignes'), gele)

    print('\n7. La facture du transporteur et son paiement')
    tr = jsonq(db, ADMIN, "select public.creer_fournisseur('{\"nom\":\"Transportes Caribe\",\"type\":\"transporteur\"}');")
    ft = jsonq(db, ADMIN, "select public.enregistrer_facture_fournisseur(%s, 'recette-tc-1');" % js(
        {'fournisseur': tr['id'], 'numero': 'TC-1', 'date': AUJ, 'montant': '1740.70',
         'colis': [{'colis_id': a['colis']['id'], 'montant': '1740.70'}]}))
    verifier('dette 1 740,70 DOP, aucune charge encore', [solde(db, '2100'), solde(db, '5100')], ['-1740.70', '0'])
    jsonq(db, ADMIN, "select public.payer_facture_fournisseur('%s', %s, 'recette-tc-1-p');" % (
        ft['id'], js({'compte_tresorerie': '1110', 'montant': '1740.70', 'date': AUJ})))
    verifier('payée : dette 0, coût du transporteur 1 740,70 DOP, banque −1 740,70', [solde(db, '2100'), solde(db, '5100'), solde(db, '1110')],
             ['0.00', '1740.70', '-1740.70'])

    print('\n8. Une dépense')
    d = jsonq(db, GERANT, "select public.soumettre_depense(%s, 'recette-d1');" % js(
        {'date': AUJ, 'montant': '1500', 'devise': 'DOP', 'compte_charge': '6100', 'compte_tresorerie': '1100',
         'beneficiaire': 'Papelería Central', 'reference': 'R-1'}))
    verifier('soumise par le gérant, rien de compté ; approuvée par l\'administrateur, comptée 1 500 DOP',
             [solde(db, '6100'), jsonq(db, ADMIN, "select public.decider_depense('%s', true, '');" % d['id'])['statut'], solde(db, '6100')],
             ['0', 'approuvee', '1500.00'])

    print('\n9. Un paiement annulé (remboursement) : extourne, jamais d\'effacement')
    p3 = payer(db, fb, 50.47, 'banque', 'recette-p3')
    jsonq(db, ADMIN, "select public.annuler_paiement('%s', 'Virement rejeté par la banque (recette)');" % p3)
    verifier('l\'écriture du paiement est extournée ; la facture revient « à payer » ; le paiement reste, annulé ; motif au journal',
             [un(db, "select count(*) from compta_ecritures where extourne_de = (select id from compta_ecritures where cle_source = 'paiement:%s');" % p3),
              un(db, "select statut from factures where id = '%s';" % fb),
              un(db, "select (annule_le is not null) from paiements where id = '%s';" % p3),
              un(db, "select (p.motif_annulation = 'Virement rejeté par la banque (recette)' and p.annule_par = '%s') "
                     "and exists (select 1 from journal_audit j where j.action = 'paiement.annulation' and j.entite_id = p.id::text "
                     "and j.auteur_id = '%s') from paiements p where p.id = '%s';" % (ADMIN, ADMIN, p3))],
             ['1', 'a_payer', 't', 't'])

    print('\n10. La balance et le grand livre')
    bal = jsonq(db, GERANT, "select public.compta_balance('%s', '%s');" % (MOIS, AUJ))
    gl = jsonq(db, ADMIN, "select public.compta_grand_livre('1200', '%s', '%s', 1);" % (MOIS, AUJ))
    verifier('balance équilibrée ; grand livre du compte Clients : clôture = solde direct = créance de la facture B (50,47 × 60)',
             [bal['equilibree'], gl['solde_cloture'] == float(solde(db, '1200')), float(solde(db, '1200'))], [True, True, 3028.2])

    print('\n11. Marge brute et états financiers')
    mb = jsonq(db, ADMIN, "select public.compta_marge_brute('%s', '%s');" % (MOIS, AUJ))
    res = jsonq(db, ADMIN, "select public.compta_resultat('%s', '%s');" % (MOIS, AUJ))
    verifier('marge brute en DOP (3 090 − 1 740,70 = 1 349,30), jamais appelée bénéfice net',
             [mb['comptabilisee']['marge_brute'], mb['libelle']], [1349.3, 'Marge brute (pas le bénéfice net)'])
    verifier('résultat = produits 3 090 − charges (1 740,70 + 1 500 − gain de change 103 au compte 6900) = −47,70 : pas la marge brute',
             [res['total_produits'], res['total_charges'], res['resultat'], solde(db, '6900')], [3090, 3137.7, -47.7, '-103.00'])
    bil = jsonq(db, ADMIN, "select public.compta_bilan('%s');" % AUJ)
    flux = jsonq(db, ADMIN, "select public.compta_flux_tresorerie('%s', '%s');" % (MOIS, AUJ))
    verifier('bilan équilibré ; flux : début + variation = fin ; la créance (3 028,20) est au bilan, pas dans la trésorerie',
             [bil['equilibre'], flux['verifie'], flux['cloture'] == float(jsonq(db, ADMIN, "select public.compta_tresorerie();")['total_dop'])],
             [True, True, True])

    print('\n12. Le brouillon fiscal')
    ex = jsonq(db, ADMIN, "select public.fiscal_exporter('607', '%s');" % MOIS)
    verifier('607 exporté : 2 factures, marqué « Brouillon … non transmis à la DGII », export au journal, rien d\'envoyé',
             [ex['nb_lignes'], ex['mention'].startswith('Brouillon') and 'non transmis à la DGII' in ex['mention'],
              un(db, "select count(*) from journal_audit where action = 'fiscal.export' and auteur_id = '%s';" % ADMIN)],
             [2, True, '1'])

    print('\n13. Le rapprochement bancaire')
    jsonq(db, ADMIN, "select public.banque_importer('1110', %s, 'recette-releve');" % js(
        {'devise': 'DOP', 'solde_cloture': '-1740.70', 'au': AUJ, 'lignes': [{'date': AUJ, 'libelle': 'Pago suplidor', 'montant': '-1740.70'}]}))
    auto = jsonq(db, ADMIN, "select public.banque_rapprocher_auto('1110', 'DOP', 3);")
    et = jsonq(db, ADMIN, "select public.banque_etat('1110', 'DOP', '%s');" % AUJ)
    verifier('le paiement du transporteur se rapproche du relevé ; écart 0, rapproché', [auto['rapprochees'], et['ecart'], et['rapproche']],
             [1, 0, True])

    print('\n14. La clôture d\'un mois')
    mois_clos = MOIS
    if refus(db, ADMIN, "select public.compta_changer_periode('%s', 'cloturee', 'Clôture de la recette');" % mois_clos) != 'aucune':
        mois_clos = un(db, "select (date_trunc('month', '%s'::date) - interval '1 month')::date;" % AUJ)
        jsonq(db, ADMIN, "select public.compta_changer_periode('%s', 'cloturee', 'Clôture de la recette');" % mois_clos)
    verifier('mois clôturé : une écriture datée de ce mois est refusée',
             refus(db, ADMIN, "select public.compta_creer_ecriture(%s, true, null);" % js(
                 {'date': mois_clos, 'libelle': 'Dans un mois clôturé', 'lignes': [{'compte': '6100', 'debit': '1'}, {'compte': '1100', 'credit': '1'}]})),
             'PERIOD_CLOSED')
    jsonq(db, ADMIN, "select public.compta_changer_periode('%s', 'ouverte', 'Réouverture de la recette');" % mois_clos)

    print('\n15. Les droits, rôle par rôle')
    verifier('employé et cliente : rien de la comptabilité ; visiteur : rien',
             [refus(db, EMPLOYE, "select public.compta_etat();"), refus(db, MARIE, "select public.compta_balance(current_date, current_date);"),
              refus(db, MARIE, "select count(*) from compta_lignes;"), refus(db, None, "select public.compta_resultat(current_date, current_date);")],
             ['PERMISSION_DENIED', 'PERMISSION_DENIED', 'permission', 'permission'])
    verifier('gérant : il lit, mais ne publie, ne rapproche ni ne règle rien',
             [refus(db, GERANT, "select public.compta_etat();"),
              refus(db, GERANT, "select public.compta_creer_ecriture(%s, true, null);" % js(
                  {'date': AUJ, 'libelle': 'x', 'lignes': [{'compte': '6100', 'debit': '1'}, {'compte': '1100', 'credit': '1'}]})),
              refus(db, GERANT, "select public.banque_rapprocher_auto('1110', 'DOP', 3);"),
              refus(db, GERANT, "select public.fiscal_etat();")],
             ['aucune', 'PERMISSION_DENIED', 'PERMISSION_DENIED', 'PERMISSION_DENIED'])
    verifier('la cliente voit toujours son compte (mon_resume) : 2 factures',
             jsonq(db, MARIE, "select public.mon_resume();")['factures']['nombre'], 2)

    print('\n16. Rejouer chaque opération ne double rien')
    avant = {t: un(db, "select count(*) from %s;" % t) for t in ('paiements', 'factures_fournisseurs', 'depenses', 'banque_releves',
                                                                 'compta_ecritures')}
    rejoue = [refus(db, ADMIN, "select public.enregistrer_paiement('%s', %s, 'recette-p1');" % (fa, js({'montant_usd': 20, 'moyen': 'especes'}))),
              jsonq(db, ADMIN, "select public.enregistrer_facture_fournisseur(%s, 'recette-tc-1');" % js(
                  {'fournisseur': tr['id'], 'numero': 'TC-1', 'date': AUJ, 'montant': '1740.70',
                   'colis': [{'colis_id': a['colis']['id'], 'montant': '1740.70'}]})).get('deja'),
              jsonq(db, GERANT, "select public.soumettre_depense(%s, 'recette-d1');" % js(
                  {'date': AUJ, 'montant': '1500', 'devise': 'DOP', 'compte_charge': '6100', 'compte_tresorerie': '1100',
                   'beneficiaire': 'Papelería Central', 'reference': 'R-1'})).get('deja'),
              jsonq(db, ADMIN, "select public.banque_importer('1110', %s, 'recette-releve');" % js(
                  {'devise': 'DOP', 'lignes': [{'date': AUJ, 'libelle': 'Pago suplidor', 'montant': '-1740.70'}]}))['deja']]
    jsonq(db, ADMIN, "select public.compta_rattraper();")
    jsonq(db, ADMIN, "select public.compta_rattraper();")
    verifier('même clé : paiement, facture du transporteur, dépense, relevé rendus tels quels ; « rattraper » deux fois : rien de plus',
             [rejoue[1:], {t: un(db, "select count(*) from %s;" % t) for t in avant}], [[True, True, True], avant])
    verifier('le paiement rejoué avec sa clé est accepté sans nouvelle ligne (ou refusé), jamais doublé',
             un(db, "select count(*) from paiements where cle_idempotence = 'recette-p1';"), '1')

    print('\n17. Invariants globaux')
    verifier('aucun doublon : 4 comptes, 2 colis, 2 factures, 3 paiements (dont un annulé)',
             [un(db, "select count(*) from clients;"), un(db, "select count(*) from colis;"), un(db, "select count(*) from factures;"),
              un(db, "select count(*) from paiements;")], ['4', '2', '2', '3'])
    verifier('chaque écriture publiée est équilibrée en DOP, et le grand total aussi',
             [un(db, "select count(*) from (select ecriture_id from compta_lignes l join compta_ecritures e on e.id = l.ecriture_id "
                     "where e.statut = 'publiee' group by ecriture_id having sum(debit_dop) <> sum(credit_dop)) x;"),
              un(db, "select sum(debit_dop) = sum(credit_dop) from compta_lignes l join compta_ecritures e on e.id = l.ecriture_id "
                     "where e.statut = 'publiee';")], ['0', 't'])
    verifier('les écritures publiées et leurs instantanés de taux ne se modifient pas (même en SQL direct)',
             [refus(db, 'sql', "update compta_lignes set dop_par_unite = 1 where dop_par_unite is not null;"),
              refus(db, 'sql', "update compta_ecritures set total_dop = 0 where statut = 'publiee';")], ['ENTRY_POSTED', 'ENTRY_POSTED'])
    c = {x['code']: x['statut'] for x in jsonq(db, ADMIN, "select public.compta_controles();")['controles']}
    verifier('contrôles : rien de déséquilibré, aucun paiement sans écriture, créances concordantes',
             [c['ECRITURES_DESEQUILIBREES'], c['PAIEMENTS_SANS_ECRITURE'], c['CREANCES_CONCORDANCE']], ['ok', 'ok', 'ok'])
    verifier('AUCUN appel extérieur pendant toute la recette (ni e-mail, ni WhatsApp, ni paiement, ni DGII)',
             un(db, "select count(*) from net.envois;"), '0')
    verifier('chaque geste comptable a son auteur au journal',
             un(db, "select count(*) from journal_audit where (action like 'compta.%%' or action like 'banque.%%' or action like 'fiscal.%%') "
                    "and auteur_id is null;"), '0')

    n = sum(S.RESULTATS)
    print('\n%d vérifications, %d réussies.' % (len(S.RESULTATS), n))
    sys.exit(0 if n == len(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
