# -*- coding: utf-8 -*-
"""Le centre comptable, Phase 7 : rapprochement bancaire, états financiers, contrôles et
clôture (outils/supabase-compta-rapprochement.sql).

Base jetable, comme les autres bancs : rien ne sort, la production n'est jamais touchée.
Taux USD : 60 DOP. Trois factures (50 $, 51,50 $, 60 $) payées : deux à la banque (1110,
USD), une en espèces (1100) ; un fournisseur payé en DOP depuis la banque ; deux dépenses.

  A. installation par-dessus une base en service, sans changer une donnée ni une écriture ;
  B. droits : lire avec accounting.view (gérant compris), rapprocher avec bank.reconcile
     (administrateur) ; ni employé, ni client, ni visiteur ; tables fermées ;
  C. import d'un relevé : refus (compte, ligne illisible, date à venir) sans rien importer ;
     un même relevé importé deux fois n'ajoute rien ; deux lignes identiques d'un fichier
     restent deux ; une ligne de relevé ne se modifie ni ne s'efface ;
  D. rapprocher : suggestions, écart refusé (jamais absorbé), lien exact, automatique pour
     l'évidence seulement, rien de rapproché deux fois ; le rapprochement ne touche à aucune
     écriture ni ligne du relevé ; défaire et écarter motivés ; tout au journal ;
  E. l'écart du relevé reste visible jusqu'à l'écriture qui l'explique (frais bancaires) ;
  F. trésorerie rapprochée, compte par compte ;
  G. états financiers : résultat, bilan équilibré, flux de trésorerie (ouverture + net =
     clôture), grand livre (solde courant) ; brouillons comptés à part, jamais additionnés ;
  H. contrôles et clôture : mois clôturé fermé aux écritures, mais pas au rapprochement ;
     écriture publiée immuable, extourne journalisée ;
  I. accès croisés : un client ne lit rien de la comptabilité, même par une fonction.

    python3 outils/essais-services/essai-compta-rapprochement.py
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
NOUVEAU = 'supabase-compta-rapprochement.sql'
TABLES = ('banque_releves', 'banque_lignes', 'banque_rapprochements', 'banque_rapprochement_lignes')
BASE_COLIS = {'client_id': MARIE, 'description': 'Robe', 'service': 'aerien', 'pays_destination': 'DO',
              'destination': 'Santo Domingo', 'expediteur': 'Shein', 'lieu': 'Miami (Medley), FL'}


def q(v):
    return "'" + str(v).replace("'", "''") + "'"


def js(d):
    return "%s::jsonb" % q(json.dumps(d))


def refus(db, compte, texte):
    e = db.erreur(compte, texte)
    return 'permission' if e.startswith('permission denied') else e


def payer(db, facture, montant, moyen):
    jsonq(db, ADMIN, "select public.enregistrer_paiement('%s', %s, null);" % (facture, js({'montant_usd': montant, 'moyen': moyen})))
    return un(db, "select id from paiements where facture_id = '%s' order by cree_le desc limit 1;" % facture)


def ligne_tresorerie(db, cle, compte='1110'):
    """La ligne comptable de trésorerie d'une écriture (par sa clé de source)."""
    return int(un(db, "select l.id from compta_lignes l join compta_ecritures e on e.id = l.ecriture_id "
                      "join compta_comptes c on c.id = l.compte_id where e.cle_source = %s and c.code = '%s' "
                      "order by l.rang limit 1;" % (q(cle), compte)))


def empreinte(db, table):
    return un(db, "select count(*) || ':' || md5(coalesce(string_agg(to_jsonb(x)::text, '|' order by to_jsonb(x)::text), '')) "
                  "from public.%s x;" % table)


def banque_sans_statut(db):
    return un(db, "select md5(string_agg((to_jsonb(b) - 'statut' - 'motif' - 'modifie_par' - 'modifie_le')::text, '|' "
                  "order by b.id)) from banque_lignes b;")


def importer(db, compte, releve, cle=None, qui=ADMIN):
    return jsonq(db, qui, "select public.banque_importer('%s', %s, %s);" % (compte, js(releve), q(cle) if cle else 'null'))


def lignes_banque(db, filtres=None):
    return jsonq(db, ADMIN, "select public.banque_lignes_liste(%s, 1);" % js(filtres or {'compte': '1110', 'devise': 'USD'}))['lignes']


def main():
    db = S.Base()
    db.sql(S.DOUBLURES)

    print('A. Installation par-dessus une base en service')
    verifier('ce fichier est dans la chaîne officielle, après supabase-compta-fiscal.sql',
             CHAINE[CHAINE.index(NOUVEAU) - 1] if NOUVEAU in CHAINE else None, 'supabase-compta-fiscal.sql')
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
    MOIS = AUJ[:8] + '01'
    jsonq(db, ADMIN, "select public.compta_saisir_taux('USD', 60, (date '%s' - 60)::timestamptz, 'banque_centrale', 'BCRD', true);" % AUJ)
    jsonq(db, ADMIN, "select public.compta_demarrer('%s', 'Démarrage de la comptabilité');" % DEBUT)
    f1 = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=10))['facture']['id']      # 50 $
    f2 = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=10.3))['facture']['id']    # 51,50 $
    f3 = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=12))['facture']['id']      # 60 $
    p1, p2 = payer(db, f1, 50, 'banque'), payer(db, f2, 51.50, 'banque')
    payer(db, f3, 60, 'especes')
    fo = jsonq(db, ADMIN, "select public.creer_fournisseur('{\"nom\":\"Transportes Caribe\",\"type\":\"transporteur\"}');")
    ff = jsonq(db, ADMIN, "select public.enregistrer_facture_fournisseur(%s, null);" % js(
        {'fournisseur': fo['id'], 'numero': 'TC-1', 'date': AUJ, 'montant': '1000'}))
    jsonq(db, ADMIN, "select public.payer_facture_fournisseur('%s', %s, null);" % (ff['id'], js({'compte_tresorerie': '1110', 'date': AUJ, 'montant': '1000'})))
    dg = jsonq(db, GERANT, "select public.soumettre_depense(%s, null);" % js(
        {'date': AUJ, 'montant': '1500', 'devise': 'DOP', 'compte_charge': '6100', 'compte_tresorerie': '1100',
         'beneficiaire': 'Papelería Central', 'reference': 'R-1'}))
    jsonq(db, ADMIN, "select public.decider_depense('%s', true, '');" % dg['id'])
    da = jsonq(db, ADMIN, "select public.soumettre_depense(%s, null);" % js(
        {'date': AUJ, 'montant': '300', 'devise': 'DOP', 'compte_charge': '6100', 'compte_tresorerie': '1100',
         'beneficiaire': 'Taxi', 'reference': 'R-2'}))
    jsonq(db, ADMIN, "select public.decider_depense('%s', true, '');" % da['id'])
    avant = M.empreintes(db)
    for _ in range(3):
        sortie = db.fichier(M.chemin(NOUVEAU))
    verifier('la migration s\'installe, puis se relance deux fois sans erreur', 'oui', 'oui')
    apres = M.empreintes(db)
    verifier('aucune donnée ni écriture existante n\'a changé (%d tables)' % len(avant), {t: apres.get(t) for t in avant}, avant)
    verifier('le contrôle de fin de fichier : 4 | f | t | 8',
             [l for l in sortie.splitlines() if '|' in l][-1].replace(' ', ''), '4|f|t|8')

    print('\nB. Les droits')
    verifier('rapprocher : administrateur seulement (ni gérant, ni employé, ni client, ni visiteur)',
             [refus(db, GERANT, "select public.banque_rapprocher_auto('1110', 'USD', 3);"),
              refus(db, EMPLOYE, "select public.banque_importer('1110', '{}', null);"),
              refus(db, MARIE, "select public.banque_ignorer(gen_random_uuid(), 'essai');"),
              refus(db, None, "select public.banque_importer('1110', '{}', null);")],
             ['PERMISSION_DENIED', 'PERMISSION_DENIED', 'PERMISSION_DENIED', 'permission'])
    verifier('lire (état, résultat, contrôles) : le gérant oui, l\'employé et la cliente non',
             [refus(db, GERANT, "select public.banque_etat('1110', 'USD', null);"),
              refus(db, GERANT, "select public.compta_resultat('%s', '%s');" % (DEBUT, AUJ)),
              refus(db, EMPLOYE, "select public.compta_controles();"),
              refus(db, MARIE, "select public.compta_bilan(null);")],
             ['aucune', 'aucune', 'PERMISSION_DENIED', 'PERMISSION_DENIED'])
    verifier('les tables sont fermées, même à l\'administrateur connecté',
             [refus(db, ADMIN, "select count(*) from public.%s;" % t) for t in TABLES], ['permission'] * len(TABLES))

    print('\nC. Importer un relevé')
    releve = {'devise': 'USD', 'fichier': 'popular-usd-essai.csv', 'solde_cloture': '99.00', 'au': AUJ, 'lignes': [
        {'date': AUJ, 'libelle': 'DEPOSITO  CLIENTE', 'reference': 'D-1', 'montant': '50.00'},
        {'date': AUJ, 'libelle': 'Depósito', 'reference': 'D-2', 'montant': '51.50'},
        {'date': AUJ, 'libelle': 'Comisión bancaria', 'reference': '', 'montant': '-1.25'},
        {'date': AUJ, 'libelle': 'Comisión bancaria', 'reference': '', 'montant': '-1.25'}]}
    verifier('les refus : compte qui n\'est pas de trésorerie, montant illisible, date à venir — et rien n\'entre',
             [refus(db, ADMIN, "select public.banque_importer('4100', %s, null);" % js(releve)),
              refus(db, ADMIN, "select public.banque_importer('1110', %s, null);" % js(dict(releve, lignes=releve['lignes'] + [
                  {'date': AUJ, 'libelle': 'X', 'montant': 'douze'}]))),
              refus(db, ADMIN, "select public.banque_importer('1110', %s, null);" % js(dict(releve, lignes=[
                  {'date': '2999-01-01', 'libelle': 'X', 'montant': '1'}]))),
              un(db, "select count(*) from banque_lignes;")],
             ['ACCOUNT_INVALID', 'STATEMENT_INVALID', 'STATEMENT_INVALID', '0'])
    r1 = importer(db, '1110', releve, 'releve-1')
    verifier('importé : 4 lignes (les deux commissions identiques restent deux), aucun doublon',
             [r1['importees'], r1['doublons'], un(db, "select string_agg(rang::text, ',' order by rang) from banque_lignes where montant = -1.25;")],
             [4, 0, '1,2'])
    verifier('la même clé : le même import, rien de plus', importer(db, '1110', releve, 'releve-1')['deja'], True)
    r2 = importer(db, '1110', releve, 'releve-1-bis')
    verifier('le même relevé importé une seconde fois : 0 ligne, 4 doublons', [r2['importees'], r2['doublons']], [0, 4])
    verifier('une ligne de relevé ne se modifie ni ne s\'efface, un relevé non plus (même en SQL direct)',
             [refus(db, 'sql', "update banque_lignes set montant = 1 where montant = 50;"),
              refus(db, 'sql', "delete from banque_lignes;"),
              refus(db, 'sql', "update banque_releves set solde_cloture = 0;"),
              refus(db, 'sql', "truncate banque_lignes cascade;")], ['RECORD_LOCKED'] * 4)

    print('\nD. Rapprocher')
    b = {l['montant']: l for l in lignes_banque(db)}
    b50, b515 = b[50]['id'], b[51.5]['id']
    l1, l2 = ligne_tresorerie(db, 'paiement:%s' % p1), ligne_tresorerie(db, 'paiement:%s' % p2)
    cand = jsonq(db, ADMIN, "select public.banque_candidats('1110', 'USD', '%s', 10);" % b50)
    verifier('les suggestions pour le dépôt de 50 $ : le paiement de 50 $ d\'abord', [cand[0]['id'], cand[0]['meme_montant']], [l1, True])
    compta_avant = (empreinte(db, 'compta_ecritures'), empreinte(db, 'compta_lignes'))
    banque_avant = banque_sans_statut(db)
    verifier('un écart est refusé, jamais absorbé (50 $ à la banque, 51,50 $ choisis)',
             refus(db, ADMIN, "select public.banque_rapprocher('%s', array[%d]::bigint[], '');" % (b50, l2)), 'RECONCILIATION_MISMATCH')
    rp = jsonq(db, ADMIN, "select public.banque_rapprocher('%s', array[%d]::bigint[], 'Dépôt du client');" % (b50, l1))
    verifier('le lien exact est accepté', [rp['montant'], rp['lignes']], [50, 1])
    verifier('ni la ligne de banque ni la ligne comptable ne se rapprochent deux fois',
             [refus(db, ADMIN, "select public.banque_rapprocher('%s', array[%d]::bigint[], '');" % (b50, l1)),
              refus(db, ADMIN, "select public.banque_rapprocher('%s', array[%d]::bigint[], '');" % (b515, l1))],
             ['BANK_LINE_NOT_OPEN', 'RECONCILIATION_INVALID'])
    verifier('une ligne comptable d\'un autre compte (la caisse) ou d\'une autre devise : refusée',
             refus(db, ADMIN, "select public.banque_rapprocher('%s', array[%d]::bigint[], '');"
                   % (b515, ligne_tresorerie(db, 'paiement:%s' % un(db, "select id from paiements where facture_id = '%s';" % f3), '1100'))),
             'RECONCILIATION_INVALID')
    auto = jsonq(db, ADMIN, "select public.banque_rapprocher_auto('1110', 'USD', 3);")
    verifier('automatique : le dépôt de 51,50 $ (candidat unique) ; les commissions attendent', [auto['rapprochees'], auto['restantes']], [1, 2])
    verifier('rapprocher n\'a touché à aucune écriture, aucune ligne comptable, aucune ligne du relevé',
             [(empreinte(db, 'compta_ecritures'), empreinte(db, 'compta_lignes')) == compta_avant, banque_sans_statut(db) == banque_avant],
             [True, True])
    verifier('défaire et écarter demandent un motif',
             [refus(db, ADMIN, "select public.banque_defaire('%s', 'non');" % b50),
              refus(db, ADMIN, "select public.banque_ignorer('%s', '');" % b[-1.25]['id'])], ['REASON_REQUIRED'] * 2)
    jsonq(db, ADMIN, "select public.banque_defaire('%s', 'Rapprochement à revoir');" % b50)
    verifier('défait : la ligne de banque redevient ouverte, la ligne comptable libre, l\'ancien lien est gardé (annulé)',
             [un(db, "select statut from banque_lignes where id = '%s';" % b50),
              un(db, "select count(*) from banque_rapprochement_lignes where compta_ligne_id = %d and actif;" % l1),
              un(db, "select count(*) from banque_rapprochements where ligne_id = '%s' and annule_le is not null;" % b50)],
             ['non_rapprochee', '0', '1'])
    jsonq(db, ADMIN, "select public.banque_rapprocher('%s', array[%d]::bigint[], 'Dépôt du client');" % (b50, l1))
    verifier('chaque geste est au journal, avec son auteur',
             un(db, "select string_agg(action || ':' || n, ',' order by action) from (select action, count(*) n from journal_audit "
                    "where action like 'banque.%%' and auteur_id = '%s' group by action) x;" % ADMIN),
             'banque.defaire:1,banque.import:2,banque.rapprochement:3')

    print('\nE. L\'écart du relevé, jusqu\'à l\'écriture qui l\'explique')
    e = jsonq(db, GERANT, "select public.banque_etat('1110', 'USD', '%s');" % AUJ)
    verifier('solde comptable 101,50 $ ; relevé 99 $ ; commissions (−2,50 $) à la banque seulement ; écart expliqué 0, pas encore rapproché',
             [e['solde_comptable'], e['releve']['solde_cloture'], e['banque_non_rapprochees'], e['solde_attendu_releve'], e['ecart'],
              e['rapproche']], [101.5, 99, {'nombre': 2, 'montant': -2.5}, 99, 0, False])
    frais = jsonq(db, ADMIN, "select public.compta_creer_ecriture(%s, true, 'frais-banque-essai');" % js(
        {'date': AUJ, 'libelle': 'Commissions bancaires', 'lignes': [
            {'compte': '6100', 'debit': '2.50', 'devise': 'USD'},
            {'compte': '1110', 'credit': '1.25', 'devise': 'USD', 'libelle': 'Commission 1'},
            {'compte': '1110', 'credit': '1.25', 'devise': 'USD', 'libelle': 'Commission 2'}]}))
    lf = [int(x) for x in un(db, "select string_agg(l.id::text, ',' order by l.rang) from compta_lignes l join compta_comptes c "
                                 "on c.id = l.compte_id where l.ecriture_id = '%s' and c.code = '1110';" % frais['id']).split(',')]
    for bl, cl in zip([x['id'] for x in lignes_banque(db, {'compte': '1110', 'devise': 'USD', 'statut': 'non_rapprochee'})], lf):
        jsonq(db, ADMIN, "select public.banque_rapprocher('%s', array[%d]::bigint[], 'Commission');" % (bl, cl))
    e = jsonq(db, ADMIN, "select public.banque_etat('1110', 'USD', '%s');" % AUJ)
    verifier('l\'écriture des commissions passée et rapprochée : solde 99 $ = relevé, écart 0, rapproché',
             [e['solde_comptable'], e['ecart'], e['rapproche'], e['compta_non_rapprochees']['nombre']], [99, 0, True, 0])

    print('\nF. La trésorerie rapprochée')
    t = jsonq(db, GERANT, "select public.compta_tresorerie_rapprochee();")
    par = {(c['code'], c['devise']): c['etat'] for c in t['comptes']}
    verifier('1110 en USD : rapproché ; 1110 en DOP (le fournisseur payé) : pas de relevé, une ligne à rapprocher',
             [par[('1110', 'USD')]['rapproche'], par[('1110', 'DOP')]['releve'], par[('1110', 'DOP')]['compta_non_rapprochees']['nombre']],
             [True, None, 1])
    verifier('la caisse (1100) est là aussi, et aucun compte de créances (12xx)',
             [('1100', 'USD') in par, any(k[0].startswith('12') for k in par)], [True, False])

    print('\nG. Les états financiers')
    jsonq(db, ADMIN, "select public.compta_creer_ecriture(%s, false, 'brouillon-essai');" % js(
        {'date': AUJ, 'libelle': 'Brouillon d\'essai', 'lignes': [{'compte': '6100', 'debit': '999'}, {'compte': '1100', 'credit': '999'}]}))
    res = jsonq(db, GERANT, "select public.compta_resultat('%s', '%s');" % (DEBUT, AUJ))
    direct = un(db, "select coalesce(sum(l.credit_dop - l.debit_dop), 0) from compta_lignes l join compta_ecritures e on e.id = l.ecriture_id "
                    "join compta_comptes c on c.id = l.compte_id where e.statut = 'publiee' and c.classe in ('produit', 'charge');")
    verifier('résultat : produits 9 690 DOP (161,50 $ encaissés à 60) ; résultat = somme directe ; le brouillon (999) compté à part',
             [res['total_produits'], res['resultat'] == float(direct), res['brouillons_en_attente'], res['devise'], res['base']],
             [9690, True, 1, 'DOP', 'écritures publiées'])
    verifier('les charges : transporteur 1 000, dépenses 1 800, commissions 150 (2,50 $ à 60)',
             res['total_charges'], 2950)
    bil = jsonq(db, ADMIN, "select public.compta_bilan('%s');" % AUJ)
    verifier('bilan : équilibré, le résultat non affecté égal au résultat de la période',
             [bil['equilibre'], bil['resultat_non_affecte'], bil['total_actif'] == bil['total_passif_capitaux']],
             [True, res['resultat'], True])
    flux = jsonq(db, ADMIN, "select public.compta_flux_tresorerie('%s', '%s');" % (DEBUT, AUJ))
    cat = {c['categorie']: c for c in flux['categories']}
    verifier('flux : ouverture + variation = clôture ; clients +9 690 ; fournisseurs −1 000 ; dépenses −1 950',
             [flux['verifie'], cat['clients']['entrees'], cat['fournisseurs']['sorties'], cat['depenses']['sorties']],
             [True, 9690, 1000, 1950])
    verifier('la trésorerie de clôture des flux = le total disponible de compta_tresorerie',
             flux['cloture'], jsonq(db, ADMIN, "select public.compta_tresorerie();")['total_dop'])
    gl = jsonq(db, ADMIN, "select public.compta_grand_livre('1110', '%s', '%s', 1);" % (DEBUT, AUJ))
    verifier('grand livre 1110 : ouverture 0, solde courant de la dernière ligne = clôture = débits − crédits',
             [gl['solde_ouverture'], gl['lignes'][-1]['solde'] == gl['solde_cloture'],
              gl['solde_cloture'] == gl['total_debit'] - gl['total_credit'], gl['nb_lignes']], [0, True, True, 5])
    verifier('les refus : période à l\'envers, compte inconnu',
             [refus(db, ADMIN, "select public.compta_resultat('%s', '%s');" % (AUJ, DEBUT)),
              refus(db, ADMIN, "select public.compta_grand_livre('9999', '%s', '%s', 1);" % (DEBUT, AUJ))],
             ['DATE_INVALID', 'ACCOUNT_UNKNOWN'])

    print('\nH. Contrôles, clôture, immuabilité')
    c = jsonq(db, ADMIN, "select public.compta_controles();")
    par = {x['code']: x for x in c['controles']}
    verifier('contrôles : rien de déséquilibré, aucun paiement sans écriture, créances concordantes, banque à jour',
             [par[k]['statut'] for k in ('ECRITURES_DESEQUILIBREES', 'PAIEMENTS_SANS_ECRITURE', 'CREANCES_CONCORDANCE',
                                         'BANQUE_NON_RAPPROCHEES')], ['ok'] * 4)
    verifier('… et la dépense de l\'administrateur approuvée par lui-même est signalée (information)',
             [par['DEPENSES_AUTO_APPROUVEES']['nombre'], par['DEPENSES_AUTO_APPROUVEES']['statut']], [1, 'info'])
    ac = jsonq(db, ADMIN, "select public.compta_avant_cloture('%s');" % MOIS)
    verifier('avant de clôturer : 1 brouillon, 0 ligne de banque ouverte, 0 dépense en attente, 0 déséquilibrée',
             [ac['brouillons'], ac['banque_non_rapprochees'], ac['depenses_soumises'], ac['desequilibrees']], [1, 0, 0, 0])
    clos = refus(db, ADMIN, "select public.compta_changer_periode('%s', 'cloturee', 'Clôture d''essai du mois');" % MOIS)
    if clos == 'PERIOD_INVALID':       # le mois en cours ne se clôture que s'il est passé : on prend le précédent
        MOIS = un(db, "select (date_trunc('month', '%s'::date) - interval '1 month')::date;" % AUJ)
        jsonq(db, ADMIN, "select public.compta_changer_periode('%s', 'cloturee', 'Clôture d''essai du mois');" % MOIS)
    verifier('mois clôturé : une écriture datée de ce mois est refusée',
             refus(db, ADMIN, "select public.compta_creer_ecriture(%s, true, null);" % js(
                 {'date': MOIS, 'libelle': 'Dans un mois clôturé', 'lignes': [{'compte': '6100', 'debit': '1'}, {'compte': '1100', 'credit': '1'}]})),
             'PERIOD_CLOSED')
    importer(db, '1110', {'devise': 'DOP', 'fichier': 'popular-dop.csv', 'lignes': [
        {'date': MOIS, 'libelle': 'Pago suplidor', 'montant': '-1000.00'}]}, 'releve-dop')
    bdop = lignes_banque(db, {'compte': '1110', 'devise': 'DOP'})[0]['id']
    lfo = int(un(db, "select l.id from compta_lignes l join compta_comptes c on c.id = l.compte_id join compta_ecritures e on e.id = l.ecriture_id "
                     "where c.code = '1110' and l.devise = 'DOP' and e.statut = 'publiee' limit 1;"))
    verifier('rapprocher une ligne de banque d\'un mois clôturé reste possible (rien n\'est écrit en comptabilité)',
             jsonq(db, ADMIN, "select public.banque_rapprocher('%s', array[%d]::bigint[], 'Paiement fournisseur');" % (bdop, lfo))['lignes'], 1)
    jsonq(db, ADMIN, "select public.compta_changer_periode('%s', 'ouverte', 'Réouverture de l''essai');" % MOIS)
    verifier('une écriture publiée ne se modifie ni ne s\'efface (même en SQL direct)',
             [refus(db, 'sql', "update compta_ecritures set libelle = 'x' where id = '%s';" % frais['id']),
              refus(db, 'sql', "delete from compta_lignes where ecriture_id = '%s';" % frais['id'])], ['ENTRY_POSTED', 'ENTRY_POSTED'])
    ext = jsonq(db, ADMIN, "select public.compta_extourner_ecriture('%s', 'Commission remboursée par la banque', null);" % frais['id'])
    verifier('la correction passe par une extourne, journalisée avec son motif',
             [ext['origine'], un(db, "select count(*) from journal_audit where motif = 'Commission remboursée par la banque';") != '0'],
             ['extourne', True])
    e = jsonq(db, ADMIN, "select public.banque_etat('1110', 'USD', '%s');" % AUJ)
    verifier('après l\'extourne : ses deux lignes (+2,50 $) sont « en comptabilité, pas encore à la banque », l\'écart reste expliqué',
             [e['compta_non_rapprochees'], e['solde_comptable'], e['ecart']], [{'nombre': 2, 'montant': 2.5}, 101.5, 0])

    print('\nI. Accès croisés')
    verifier('une cliente ne lit rien de la comptabilité : ni relevés, ni état, ni grand livre, ni flux, ni tables',
             [refus(db, MARIE, "select public.banque_lignes_liste('{}', 1);"),
              refus(db, MARIE, "select public.banque_etat('1110', 'USD', null);"),
              refus(db, MARIE, "select public.compta_grand_livre('1200', '%s', '%s', 1);" % (DEBUT, AUJ)),
              refus(db, MARIE, "select public.compta_flux_tresorerie('%s', '%s');" % (DEBUT, AUJ)),
              refus(db, MARIE, "select count(*) from public.banque_lignes;"),
              refus(db, MARIE, "select count(*) from public.compta_lignes;")],
             ['PERMISSION_DENIED'] * 4 + ['permission'] * 2)
    verifier('un visiteur sans compte non plus',
             [refus(db, None, "select public.compta_resultat('%s', '%s');" % (DEBUT, AUJ)),
              refus(db, None, "select public.banque_candidats('1110', 'USD', null, 5);")], ['permission'] * 2)

    n = sum(S.RESULTATS)
    print('\n%d vérifications, %d réussies.' % (len(S.RESULTATS), n))
    sys.exit(0 if n == len(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
