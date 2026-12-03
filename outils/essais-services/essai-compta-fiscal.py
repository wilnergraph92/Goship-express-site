# -*- coding: utf-8 -*-
"""Le centre comptable, Phase 6 : le centre fiscal (outils/supabase-compta-fiscal.sql).

Base jetable, comme les autres bancs : rien ne sort, la production n'est jamais touchée, et
aucun service de la DGII n'est appelé (le fichier n'en connaît aucun).

  A. installation par-dessus une base en service, sans changer une donnée ; AUCUNE règle
     fiscale posée, aucun appel extérieur dans le fichier ;
  B. droits : administrateur seulement (tax.view, tax.manage), tables fermées ;
  C. règles datées : saisie avec sa source, vérification citée, chevauchement refusé, retrait
     motivé, rien ne s'efface ;
  D. séquences NCF autorisées : saisies telles quelles, chevauchement et bornes refusés ;
  E. ventes (607) : NCF notés (jamais tirés), doublon refusé, correction motivée, identifiant
     du client masqué au journal ; avertissements (NCF manquant, hors séquence, mal formé,
     numéros sautés, crédit fiscal sans RNC, taxable sans ITBIS, taux de change manquant) ;
  F. achats (606, 609) : données manquantes, ITBIS contrôlé par la règle vérifiée, total
     contrôlé, doublon de NCF d'un fournisseur refusé, fournisseur étranger dans le 609 ;
  G. NCF annulés (608) : NCF encore porté refusé, facture annulée sans annulation notée
     signalée, rien ne se modifie ni ne s'efface ;
  H. revue du comptable : mois revu fermé aux saisies, réouverture motivée, mention toujours
     « non transmis à la DGII » ;
  I. export journalisé (qui, quand, quoi) ; 612 et 613 non préparés ; aucune écriture
     comptable touchée par tout cela.

    python3 outils/essais-services/essai-compta-fiscal.py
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
NOUVEAU = 'supabase-compta-fiscal.sql'
TABLES = ('fiscal_regles', 'fiscal_sequences_ncf', 'fiscal_achats', 'fiscal_ventes', 'fiscal_ncf_annules', 'fiscal_mois')
BASE_COLIS = {'client_id': MARIE, 'description': 'Robe', 'service': 'aerien', 'pays_destination': 'DO',
              'destination': 'Santo Domingo', 'expediteur': 'Shein', 'lieu': 'Miami (Medley), FL'}


def q(v):
    return "'" + str(v).replace("'", "''") + "'"


def js(d):
    return "%s::jsonb" % q(json.dumps(d))


def refus(db, compte, texte):
    e = db.erreur(compte, texte)
    return 'permission' if e.startswith('permission denied') else e


def rapport(db, fmt, mois):
    return jsonq(db, ADMIN, "select public.fiscal_rapport('%s', '%s');" % (fmt, mois))


def codes(r):
    return sorted(a['code'] for a in r['avertissements'])


def vente(db, facture, champs, motif=None):
    return jsonq(db, ADMIN, "select public.fiscal_noter_vente('%s', %s, %s);"
                 % (facture, js(champs), q(motif) if motif else 'null'))


def achat(db, st, sid, champs, motif=None):
    return jsonq(db, ADMIN, "select public.fiscal_noter_achat('%s', '%s', %s, %s);"
                 % (st, sid, js(champs), q(motif) if motif else 'null'))


def main():
    db = S.Base()
    db.sql(S.DOUBLURES)

    print('A. Installation par-dessus une base en service')
    verifier('ce fichier est dans la chaîne officielle, après supabase-compta-devises.sql',
             CHAINE[CHAINE.index(NOUVEAU) - 1] if NOUVEAU in CHAINE else None, 'supabase-compta-devises.sql')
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
    MOIS = AUJ[:8] + '01'
    f1 = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=10))['facture']      # 50 $
    f2 = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=10.3))['facture']    # 51,50 $
    f3 = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=12))['facture']      # 60 $
    avant = M.empreintes(db)
    for _ in range(3):
        sortie = db.fichier(M.chemin(NOUVEAU))
    verifier('la migration s\'installe, puis se relance deux fois sans erreur', 'oui', 'oui')
    apres = M.empreintes(db)
    verifier('aucune donnée existante n\'a changé (%d tables)' % len(avant),
             {t: apres.get(t) for t in avant}, avant)
    verifier('le contrôle de fin de fichier : 6 | 0 | f | t',
             [l for l in sortie.splitlines() if '|' in l][-1].replace(' ', ''), '6|0|f|t')
    texte = open(M.chemin(NOUVEAU), encoding='utf-8').read()
    code_sql = '\n'.join(l.split('--')[0] for l in texte.splitlines())
    verifier('aucune règle fiscale posée par le fichier (aucun insert dans fiscal_regles, table vide)',
             [bool(re.search(r'insert\s+into\s+public\.fiscal_regles\s*\([^)]*\)\s*values\s*\(\s*\'', code_sql)),
              un(db, "select count(*) from fiscal_regles;")], [False, '0'])
    verifier('aucun appel extérieur : ni pg_net, ni http, ni adresse de la DGII',
             [w for w in ('net.http', 'http_post', 'http_get', 'dgii.gov', 'https://') if w in code_sql], [])
    ecritures_avant = un(db, "select count(*) || ':' || coalesce(sum(total_dop), 0) from compta_ecritures;")

    print('\nB. Les droits')
    verifier('lire le centre fiscal : administrateur seulement (ni gérant, ni employé, ni client, ni visiteur)',
             [refus(db, GERANT, "select public.fiscal_etat();"), refus(db, EMPLOYE, "select public.fiscal_rapport('607', current_date);"),
              refus(db, MARIE, "select public.fiscal_regles_liste();"), refus(db, None, "select public.fiscal_etat();")],
             ['PERMISSION_DENIED', 'PERMISSION_DENIED', 'PERMISSION_DENIED', 'permission'])
    verifier('saisir : administrateur seulement',
             [refus(db, GERANT, "select public.fiscal_noter_vente('%s', '{}', null);" % f1['id']),
              refus(db, EMPLOYE, "select public.fiscal_ajouter_sequence('{}');")], ['PERMISSION_DENIED'] * 2)
    verifier('les tables sont fermées, même à l\'administrateur connecté',
             [refus(db, ADMIN, "select count(*) from public.%s;" % t) for t in TABLES], ['permission'] * len(TABLES))
    etat = jsonq(db, ADMIN, "select public.fiscal_etat();")
    verifier('l\'état : mention « brouillon, non transmis », 606 à 609 préparés, 612 et 613 non, aucune règle',
             [etat['mention'].startswith('Brouillon') and 'non transmis à la DGII' in etat['mention'], etat['formats'],
              [x['format'] for x in etat['non_prepares']], etat['regles_verifiees'], etat['peut_saisir']],
             [True, ['606', '607', '608', '609'], ['612', '613'], 0, True])

    print('\nC. Les règles fiscales datées')
    itbis = {'code': 'ITBIS', 'libelle': 'ITBIS — taux général', 'nature': 'pourcent', 'valeur': '18', 'du': '2026-01-01',
             'source': 'Code fiscal, titre III (valeur de l\'essai)', 'reference': 'Vérifié par l\'essai', 'verifiee': True}
    verifier('les refus : sans source, vérifiée sans référence, pourcentage > 100, fin avant début, code illisible',
             [refus(db, ADMIN, "select public.fiscal_saisir_regle(%s);" % js(dict(itbis, source=''))),
              refus(db, ADMIN, "select public.fiscal_saisir_regle(%s);" % js(dict(itbis, reference=''))),
              refus(db, ADMIN, "select public.fiscal_saisir_regle(%s);" % js(dict(itbis, valeur='118'))),
              refus(db, ADMIN, "select public.fiscal_saisir_regle(%s);" % js(dict(itbis, au='2025-01-01'))),
              refus(db, ADMIN, "select public.fiscal_saisir_regle(%s);" % js(dict(itbis, code='itbis général')))],
             ['FISCAL_RULE_INVALID', 'FISCAL_RULE_INVALID', 'FISCAL_RULE_INVALID', 'DATE_INVALID', 'FISCAL_RULE_INVALID'])
    r1 = jsonq(db, ADMIN, "select public.fiscal_saisir_regle(%s);" % js(itbis))
    verifier('saisie et vérifiée : sa source et sa référence sont gardées', [r1['statut'], r1['valeur'], r1['source'][:11]],
             ['verifiee', 18, 'Code fiscal'])
    r2 = jsonq(db, ADMIN, "select public.fiscal_saisir_regle(%s);" % js(dict(itbis, valeur='16', du='2026-06-01', verifiee=False)))
    verifier('une seconde règle ITBIS se saisit « à vérifier », mais ne se vérifie pas par-dessus la première',
             [r2['statut'], refus(db, ADMIN, "select public.fiscal_verifier_regle('%s', 'ref');" % r2['id'])],
             ['a_verifier', 'FISCAL_RULE_OVERLAP'])
    verifier('retirer demande un motif ; retirée, elle reste lisible',
             [refus(db, ADMIN, "select public.fiscal_retirer_regle('%s', 'non');" % r2['id']),
              jsonq(db, ADMIN, "select public.fiscal_retirer_regle('%s', 'Saisie d''essai');" % r2['id'])['statut'],
              len(jsonq(db, ADMIN, "select public.fiscal_regles_liste();"))], ['REASON_REQUIRED', 'retiree', 2])
    verifier('une règle ne s\'efface pas, même en SQL direct',
             refus(db, 'sql', "delete from fiscal_regles where id = '%s';" % r2['id']), 'RECORD_LOCKED')

    print('\nD. Les séquences NCF autorisées')
    seq = {'type_ncf': 'B01', 'debut': 1, 'fin': 100, 'expire_le': '2027-12-31', 'autorisation': 'Autorisation d\'essai n° 1'}
    verifier('les refus : type illisible, fin avant début, au-delà de 8 chiffres, sans autorisation',
             [refus(db, ADMIN, "select public.fiscal_ajouter_sequence(%s);" % js(dict(seq, type_ncf='X1'))),
              refus(db, ADMIN, "select public.fiscal_ajouter_sequence(%s);" % js(dict(seq, debut=50, fin=10))),
              refus(db, ADMIN, "select public.fiscal_ajouter_sequence(%s);" % js(dict(seq, fin=100000000))),
              refus(db, ADMIN, "select public.fiscal_ajouter_sequence(%s);" % js(dict(seq, autorisation='')))],
             ['NCF_SEQUENCE_INVALID'] * 4)
    s1 = jsonq(db, ADMIN, "select public.fiscal_ajouter_sequence(%s);" % js(seq))
    verifier('enregistrée telle que l\'autorisation la donne ; une seconde qui la chevauche est refusée',
             [s1['type_ncf'], s1['debut'], s1['fin'],
              refus(db, ADMIN, "select public.fiscal_ajouter_sequence(%s);" % js(dict(seq, debut=90, fin=200)))],
             ['B01', 1, 100, 'NCF_SEQUENCE_OVERLAP'])
    lst = jsonq(db, ADMIN, "select public.fiscal_sequences();")
    verifier('sa lecture : premier et dernier NCF écrits, 0 utilisé, 100 restants',
             [lst[0]['premier_ncf'], lst[0]['dernier_ncf_autorise'], lst[0]['utilises'], lst[0]['restants']],
             ['B0100000001', 'B0100000100', 0, 100])
    verifier('aucune fonction ne tire un NCF d\'une séquence (on note ceux qui ont été émis)',
             un(db, "select count(*) from pg_proc where proname ~ '^fiscal_' and proname ~ '(prochain|suivant|attribuer|emettre)';"),
             '0')

    print('\nE. Les ventes (607)')
    r = rapport(db, '607', MOIS)
    verifier('avant tout : 3 factures, chacune « NCF non noté » et « pas de taux de change » ; mention « brouillon »',
             [r['nb_lignes'], codes(r).count('NCF_MISSING'), codes(r).count('RATE_MISSING'), r['statut'],
              'non transmis à la DGII' in r['mention']], [3, 3, 3, 'brouillon', True])
    jsonq(db, ADMIN, "select public.compta_saisir_taux('USD', 60, (date '%s' - 60)::timestamptz, 'banque_centrale', 'BCRD', true);" % AUJ)
    v1 = vente(db, f1['id'], {'ncf': 'B01-0000-0001', 'identifiant_client': '131-12345-6', 'type_identifiant': 'rnc',
                              'itbis_facture': '0'})
    verifier('noté : NCF et RNC normalisés (sans tirets)', [v1['ncf'], v1['identifiant_client']], ['B0100000001', '131123456'])
    verifier('le même NCF sur une autre facture : refusé', refus(db, ADMIN, "select public.fiscal_noter_vente('%s', %s, null);"
             % (f2['id'], js({'ncf': 'B0100000001'}))), 'NCF_DUPLICATE')
    vente(db, f2['id'], {'ncf': 'B0100000003', 'type_identifiant': ''})
    vente(db, f3['id'], {'ncf': 'B0200000001', 'classification': 'exonere'})
    verifier('corriger sans motif : refusé ; avec motif : accepté',
             [refus(db, ADMIN, "select public.fiscal_noter_vente('%s', %s, null);" % (f1['id'], js({'ncf': 'B0100000001',
                    'identifiant_client': '131123456', 'type_identifiant': 'rnc', 'itbis_facture': '1'}))),
              vente(db, f1['id'], {'ncf': 'B0100000001', 'identifiant_client': '131123456', 'type_identifiant': 'rnc',
                                   'itbis_facture': '0'}, 'Correction d\'essai')['ncf']], ['REASON_REQUIRED', 'B0100000001'])
    verifier('au journal : l\'identifiant du client n\'apparaît que masqué',
             [un(db, "select count(*) from journal_audit where action like 'fiscal.vente%%' and (coalesce(avant::text, '') || apres::text) like '%%131123456%%';"),
              un(db, "select count(*) from journal_audit where action like 'fiscal.vente%%' and apres::text like '%%••••3456%%';")],
             ['0', '2'])
    r = rapport(db, '607', MOIS)
    lig = {l['facture']: l for l in r['lignes']}
    verifier('les montants en DOP : 50 $ à 60 = 3 000 ; 51,50 $ = 3 090',
             [lig[f1['numero']]['montant_facture_dop'], lig[f2['numero']]['montant_facture_dop']], [3000, 3090])
    verifier('avertissements : B02 hors séquence, crédit fiscal (B01) sans RNC, numéro sauté (B0100000002), '
             'deux taxables sans ITBIS ; plus de taux manquant',
             codes(r), sorted(['NCF_OUT_OF_SEQUENCE', 'TAX_ID_MISSING', 'NCF_GAP', 'ITBIS_ZERO', 'ITBIS_ZERO', 'NOT_REVIEWED']))
    verifier('les totaux du mois en DOP (lignes converties)',
             [r['totaux'].get('montant_facture_dop'), r['totaux'].get('itbis_facture_dop')], [9690, 0])
    vente(db, f3['id'], {'ncf': 'B01X', 'classification': 'exonere'}, 'Essai de forme')
    verifier('un NCF mal formé est noté, et signalé', 'NCF_FORMAT' in codes(rapport(db, '607', MOIS)), True)
    vente(db, f3['id'], {'ncf': 'B0100000004', 'classification': 'exonere'}, 'NCF réel de l\'essai')

    print('\nF. Les achats (606, 609)')
    fo = jsonq(db, ADMIN, "select public.creer_fournisseur('{\"nom\":\"Papelería Central\",\"identifiant_fiscal\":\"101-01010-1\"}');")
    ff = jsonq(db, ADMIN, "select public.enregistrer_facture_fournisseur(%s, null);" % js(
        {'fournisseur': fo['id'], 'numero': 'PC-77', 'date': AUJ, 'montant': '1180', 'compte_charge': '6100'}))
    d = jsonq(db, ADMIN, "select public.soumettre_depense(%s, null);" % js(
        {'date': AUJ, 'montant': '20', 'devise': 'USD', 'compte_charge': '6100', 'compte_tresorerie': '1100',
         'beneficiaire': 'Hébergeur à l\'étranger', 'reference': 'INV-9'}))
    verifier('une dépense pas encore approuvée ne reçoit pas de données fiscales',
             refus(db, ADMIN, "select public.fiscal_noter_achat('depense', '%s', '{}', null);" % d['id']), 'SOURCE_UNKNOWN')
    jsonq(db, ADMIN, "select public.decider_depense('%s', true, '');" % d['id'])
    r = rapport(db, '606', MOIS)
    verifier('avant de les noter : deux achats, « données fiscales pas encore notées »',
             [r['nb_lignes'], codes(r).count('DATA_MISSING')], [2, 2])
    a1 = achat(db, 'facture_fournisseur', ff['id'], {'ncf': 'B0100000555', 'type_bien_service': '09', 'montant_biens': '1000',
                                                     'itbis_facture': '180', 'forme_paiement': '01'})
    verifier('le RNC du fournisseur est repris de sa fiche, normalisé', a1['rnc_fournisseur'], '101010101')
    achat(db, 'depense', d['id'], {'exterieur': True, 'pays': 'États-Unis', 'type_bien_service': '02', 'montant_services': '20'})
    r = rapport(db, '606', MOIS)
    verifier('606 : la facture seule (l\'étranger va au 609), aucun avertissement sinon la revue ; 1 180 DOP dont ITBIS 180',
             [r['nb_lignes'], codes(r), r['lignes'][0]['total_dop'], r['lignes'][0]['itbis_facture_dop'],
              r['lignes'][0]['type_identifiant']], [1, ['NOT_REVIEWED'], 1180, 180, '1'])
    r9 = rapport(db, '609', MOIS)
    verifier('609 : la dépense à l\'étranger, 20 $ = 1 200 DOP', [r9['nb_lignes'], r9['lignes'][0]['total_dop'],
             r9['lignes'][0]['pays']], [1, 1200, 'États-Unis'])
    achat(db, 'facture_fournisseur', ff['id'], {'ncf': 'B0100000555', 'type_bien_service': '09', 'montant_biens': '1000',
                                                'itbis_facture': '150'}, 'Essai d\'un ITBIS faux')
    verifier('ITBIS noté 150 : la règle vérifiée donne 180, et le total ne se retrouve plus',
             codes(rapport(db, '606', MOIS)), ['AMOUNT_MISMATCH', 'ITBIS_DIFFERS', 'NOT_REVIEWED'])
    ff2 = jsonq(db, ADMIN, "select public.enregistrer_facture_fournisseur(%s, null);" % js(
        {'fournisseur': fo['id'], 'numero': 'PC-78', 'date': AUJ, 'montant': '118', 'compte_charge': '6100'}))
    verifier('le même NCF du même fournisseur sur un autre achat : refusé',
             refus(db, ADMIN, "select public.fiscal_noter_achat('facture_fournisseur', '%s', %s, null);"
                   % (ff2['id'], js({'ncf': 'B0100000555'}))), 'NCF_DUPLICATE')
    jsonq(db, ADMIN, "select public.annuler_facture_fournisseur('%s', 'Saisie en double');" % ff2['id'])
    verifier('une facture fournisseur annulée : hors du 606, et ne reçoit pas de données fiscales',
             [rapport(db, '606', MOIS)['nb_lignes'],
              refus(db, ADMIN, "select public.fiscal_noter_achat('facture_fournisseur', '%s', '{}', null);" % ff2['id'])],
             [1, 'SOURCE_UNKNOWN'])

    print('\nG. Les NCF annulés (608)')
    verifier('annuler un NCF encore porté par une facture active : refusé',
             refus(db, ADMIN, "select public.fiscal_annuler_ncf(%s);" % js({'ncf': 'B0100000003', 'type_annulation': '04'})),
             'NCF_IN_USE')
    jsonq(db, ADMIN, "select public.annuler_facture('%s', 'Facture d''essai annulée');" % f2['id'])
    r8 = rapport(db, '608', MOIS)
    verifier('la facture annulée portait B0100000003 : le 608 dit que son annulation n\'est pas notée ; elle quitte le 607',
             [codes(r8), rapport(db, '607', MOIS)['nb_lignes']], [['NCF_ANNULATION_MISSING', 'NOT_REVIEWED'], 2])
    jsonq(db, ADMIN, "select public.fiscal_annuler_ncf(%s);" % js({'ncf': 'B0100000003', 'type_annulation': '04',
                                                                  'note': 'Facture annulée'}))
    jsonq(db, ADMIN, "select public.fiscal_annuler_ncf(%s);" % js({'ncf': 'B0100000002', 'type_annulation': '03'}))
    r8 = rapport(db, '608', MOIS)
    verifier('notés : deux lignes au 608, l\'avertissement disparaît ; le numéro sauté du 607 aussi',
             [r8['nb_lignes'], codes(r8), 'NCF_GAP' in codes(rapport(db, '607', MOIS))], [2, ['NOT_REVIEWED'], False])
    verifier('les refus : annuler deux fois, réemployer un NCF annulé, modifier ou effacer une annulation',
             [refus(db, ADMIN, "select public.fiscal_annuler_ncf(%s);" % js({'ncf': 'B0100000002', 'type_annulation': '03'})),
              refus(db, ADMIN, "select public.fiscal_noter_vente('%s', %s, 'Réemploi');" % (f3['id'], js({'ncf': 'B0100000002'}))),
              refus(db, 'sql', "update fiscal_ncf_annules set type_annulation = '01';"),
              refus(db, 'sql', "delete from fiscal_ncf_annules;")],
             ['NCF_ALREADY_CANCELLED', 'NCF_CANCELLED', 'RECORD_LOCKED', 'RECORD_LOCKED'])
    lst = jsonq(db, ADMIN, "select public.fiscal_sequences();")
    verifier('la séquence : 4 NCF employés (2 vendus, 2 annulés), aucun sauté, dernier B0100000004',
             [lst[0]['utilises'], lst[0]['sautes'], lst[0]['dernier_utilise']], [4, 0, 'B0100000004'])

    print('\nH. La revue du comptable')
    verifier('noter la revue sans le nom du comptable : refusé',
             refus(db, ADMIN, "select public.fiscal_marquer_revu('%s', '', null, '');" % MOIS), 'ACCOUNTANT_REQUIRED')
    m = jsonq(db, ADMIN, "select public.fiscal_marquer_revu('%s', 'Lic. Ana Pérez', null, 'Revu sur pièces');" % MOIS)
    verifier('revu : la mention nomme le comptable et dit toujours « non transmis à la DGII »',
             [m['statut'], m['mention'].startswith('Revu par Lic. Ana Pérez'), 'non transmis à la DGII' in m['mention']],
             ['revu', True, True])
    verifier('un mois revu ne reçoit plus rien (vente, achat, annulation)',
             [refus(db, ADMIN, "select public.fiscal_noter_vente('%s', %s, 'Après revue');" % (f3['id'], js({'ncf': 'B0100000005'}))),
              refus(db, ADMIN, "select public.fiscal_noter_achat('facture_fournisseur', '%s', '{}', 'Après revue');" % ff['id']),
              refus(db, ADMIN, "select public.fiscal_annuler_ncf(%s);" % js({'ncf': 'B0100000009', 'type_annulation': '01'}))],
             ['FISCAL_PERIOD_REVIEWED'] * 3)
    verifier('le rapport du mois revu : statut « revu », plus d\'avertissement « pas encore revu »',
             [rapport(db, '607', MOIS)['statut'], 'NOT_REVIEWED' in codes(rapport(db, '607', MOIS))], ['revu', False])
    verifier('rouvrir demande un motif', refus(db, ADMIN, "select public.fiscal_rouvrir_mois('%s', 'oups');" % MOIS),
             'REASON_REQUIRED')
    m = jsonq(db, ADMIN, "select public.fiscal_rouvrir_mois('%s', 'Facture oubliée par le comptable');" % MOIS)
    verifier('rouvert : redevenu un brouillon', [m['statut'], m['mention'].startswith('Brouillon')], ['brouillon', True])
    mois = jsonq(db, ADMIN, "select public.fiscal_mois_liste(%s);" % AUJ[:4])
    verifier('les douze mois de l\'année, chacun avec sa mention', [len(mois), all('non transmis' in x['mention'] for x in mois)],
             [12, True])

    print('\nI. Export, formats, journal, comptabilité intacte')
    j0 = un(db, "select count(*) from journal_audit where action = 'fiscal.export';")
    rapport(db, '606', MOIS)
    verifier('lire un rapport n\'écrit rien au journal', un(db, "select count(*) from journal_audit where action = 'fiscal.export';"), j0)
    e = jsonq(db, ADMIN, "select public.fiscal_exporter('607', '%s');" % MOIS)
    verifier('exporter : le rapport, et au journal son auteur, le format, le mois et le nombre de lignes',
             [e['format'], 'exporte_le' in e,
              un(db, "select auteur_id || '|' || entite_id || '|' || (apres ->> 'lignes') from journal_audit "
                     "where action = 'fiscal.export' order by cree_le desc limit 1;")],
             ['607', True, '%s|607:%s|2' % (ADMIN, AUJ[:7])])
    verifier('le gérant n\'exporte pas', refus(db, GERANT, "select public.fiscal_exporter('607', '%s');" % MOIS), 'PERMISSION_DENIED')
    verifier('612 et 613 : non préparés (à confirmer par le comptable) ; un format inconnu est refusé',
             [refus(db, ADMIN, "select public.fiscal_rapport('612', current_date);"),
              refus(db, ADMIN, "select public.fiscal_rapport('613', current_date);"),
              refus(db, ADMIN, "select public.fiscal_rapport('999', current_date);")],
             ['FORMAT_NOT_PREPARED', 'FORMAT_NOT_PREPARED', 'FORMAT_UNKNOWN'])
    verifier('chaque geste fiscal est au journal avec son auteur',
             un(db, "select count(*) filter (where auteur_id is null) || '/' || count(*) from journal_audit where action like 'fiscal.%%';"),
             '0/' + un(db, "select count(*) from journal_audit where action like 'fiscal.%%';"))
    verifier('aucune écriture comptable ne vient du centre fiscal',
             un(db, "select count(*) from compta_ecritures where cle_source like 'fiscal%%' or libelle ilike '%%fiscal%%';"), '0')
    verifier('les écritures d\'avant restent intactes (la comptabilité n\'est pas démarrée : aucune)',
             un(db, "select count(*) || ':' || coalesce(sum(total_dop), 0) from compta_ecritures;"), ecritures_avant)

    n = sum(S.RESULTATS)
    print('\n%d vérifications, %d réussies.' % (len(S.RESULTATS), n))
    sys.exit(0 if n == len(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
