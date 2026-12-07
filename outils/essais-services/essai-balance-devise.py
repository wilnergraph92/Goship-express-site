# -*- coding: utf-8 -*-
"""La Balance d'une facture et la devise de paiement (outils/supabase-balance-devise.sql).

Base jetable sur toute la chaîne des migrations, comme les autres bancs ; aucune requête
sortante, rien ne touche la base de production. Taux vérifiés de la comptabilité :
USD 61,10 DOP, HTG 0,46 DOP (ceux de la production le 02/12/2026), donc 1 USD = 132,8261 HTG.

  A. installation par-dessus une base en service, trois fois, sans changer une donnée ;
  B. la balance : elle s'ajoute au total et au reste à payer ; motif obligatoire ; refus
     (droits, montant, facture payée ou annulée, total sous le payé) ; rien en direct, même
     depuis le SQL Editor ; journal ;
  C. la comptabilité : la créance suit la balance ; à l'encaissement, la part de la balance
     va aux autres produits (4900), au prorata ; tout reste équilibré ;
  D. regroupement et sortie : la balance passe à la facture qui remplace, jamais perdue ;
     la devise passe si toutes les factures remplacées ont la même ;
  E. la devise : le taux du jour (direct pour DOP, croisé pour HTG), l'employé la choisit une
     fois, le taux manuel et ses garde-fous, aucune écriture comptable ;
  F. le rapport d'anomalies compte la balance ; une facture libre ne descend pas sous elle ;
  G. les droits.

    python3 outils/essais-services/essai-balance-devise.py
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

ADMIN, MARIE, JEAN, EMPLOYE, GERANT = S.ADMIN, M.MARIE, M.JEAN, M.EMPLOYE, M.GERANT
verifier, jsonq, creer, un = S.verifier, S.jsonq, S.creer, S.un
CHAINE = M.CHAINE
NOUVEAU = 'supabase-balance-devise.sql'
NOUVELLES = ('balance_usd', 'devise_paiement', 'taux_paiement', 'taux_source', 'taux_le', 'taux_par')


def q(v):
    return "'" + str(v).replace("'", "''") + "'"


def js(d):
    return "%s::jsonb" % q(json.dumps(d))


def refus(db, compte, texte):
    e = db.erreur(compte, texte)
    return 'permission' if e.startswith('permission denied') else e


def colis(db, client=MARIE, poids=4, description='Vêtements'):
    return creer(db, ADMIN, {'client_id': client, 'description': description, 'poids_lb': poids, 'service': 'aerien',
                             'pays_destination': 'HT', 'destination': 'Pétion-Ville', 'lieu': 'Miami (Medley), FL'})


def balance(db, compte, facture, montant, motif='Ancien solde de novembre'):
    return jsonq(db, compte, "select public.changer_balance_facture('%s', %s, %s);" % (facture, montant, q(motif)))


def devise(db, compte, facture, dev, taux=None, motif=None):
    return jsonq(db, compte, "select public.regler_devise_facture('%s', %s, %s, %s);"
                 % (facture, q(dev) if dev is not None else 'null', taux if taux is not None else 'null',
                    q(motif) if motif else 'null'))


def facture(db, fid):
    return json.loads(un(db, "select public.facture_complete('%s')::text;" % fid))


def resume(db, fid):
    return un(db, "select montant_usd || '|' || balance_usd || '|' || frais_service_usd || '|' || statut || '|' || "
                  "public.solde_usd(f) from factures f where id = '%s';" % fid)


def payer(db, fid, montant, moyen='especes'):
    return jsonq(db, ADMIN, "select public.enregistrer_paiement('%s', %s, null);"
                 % (fid, js({'montant_usd': montant, 'moyen': moyen})))


def creance(db, fid):
    return un(db, "select coalesce(sum(l.debit - l.credit), 0) from compta_lignes l join compta_comptes c on c.id = l.compte_id "
                  "join compta_ecritures e on e.id = l.ecriture_id where c.systeme = 'clients' and l.facture_id = '%s' "
                  "and e.statut = 'publiee';" % fid)


def produits(db, cle):
    return un(db, "select coalesce((select string_agg(c.code || ':' || l.credit, ' ' order by c.code) from compta_lignes l "
                  "join compta_comptes c on c.id = l.compte_id join compta_ecritures e on e.id = l.ecriture_id "
                  "where e.cle_source = %s and c.code like '4%%' and l.credit > 0), 'aucune');" % q(cle))


def journal(db, action, entite):
    sortie = un(db, "select coalesce((select json_build_object('auteur', auteur_id, 'avant', avant, 'apres', apres, "
                    "'motif', motif)::text from journal_audit where action = '%s' and entite_id = '%s' "
                    "order by id desc limit 1), 'null');" % (action, entite))
    return json.loads(sortie)


def main():
    db = S.Base()
    db.sql(S.DOUBLURES)

    print('A. Installation par-dessus une base en service')
    # Les candidates du Centre de communication ferment la chaîne (essais et CI
    # seulement, jamais en production sans autorisation) : on les écarte ici.
    officielle = [f for f in CHAINE if not f.startswith('migrations-candidates/')]
    verifier('ce fichier est le dernier de la chaîne officielle, après supabase-suivis-associes.sql',
             (officielle[-1], officielle[officielle.index(NOUVEAU) - 1]) if NOUVEAU in officielle else None,
             (NOUVEAU, 'supabase-suivis-associes.sql'))
    for f in CHAINE[:CHAINE.index(NOUVEAU)]:
        db.fichier(M.chemin(f))
    for uid, email, nom in ((ADMIN, 'equipe@goship.test', 'Ada Admin'), (EMPLOYE, 'employe@goship.test', 'Emma Employée'),
                            (GERANT, 'gerant@goship.test', 'Gaston Gérant'), (MARIE, 'marie@exemple.com', 'Marie-Ange Dorvil'),
                            (JEAN, 'jean@exemple.com', 'Jean Pierre')):
        db.sql("""insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
                  values ('%s', '%s', now(), '{"nom_complet":"%s","pays":"HT","ville":"Pétion-Ville",
                          "telephone":"+509 3000 0000","langue":"fr"}'::jsonb);""" % (uid, email, nom))
    db.sql("select public.definir_admin('equipe@goship.test');")
    jsonq(db, ADMIN, "select public.changer_role('employe@goship.test', 'employe');")
    jsonq(db, ADMIN, "select public.changer_role('gerant@goship.test', 'gerant');")
    AUJ = un(db, "select (now() at time zone 'America/Santo_Domingo')::date;")
    jsonq(db, ADMIN, "select public.compta_demarrer('%s', 'Démarrage de la comptabilité');" % AUJ)
    # Une base en service : une facture payée, une à payer, une facture libre
    ancien = colis(db)['facture']['id']
    payer(db, ancien, 20)
    colis(db, JEAN, 3)
    jsonq(db, ADMIN, "select public.creer_facture('%s', null, %s, null);" % (MARIE, js({'montant_usd': 15})))
    FACT = ("select md5(string_agg((to_jsonb(f) - array[%s])::text, '|' order by f.id)) from factures f;"
            % ','.join(q(c) for c in NOUVELLES))
    fact_avant = un(db, FACT)
    photo = M.empreintes(db, sauf=('factures',))
    for _ in range(3):
        sortie = db.fichier(M.chemin(NOUVEAU))
    verifier('le fichier s\'installe trois fois de suite', 'oui', 'oui')
    verifier('contrôle : 6 colonnes | 3 fonctions | 2 déclencheurs | fermées aux visiteurs | 0 | 0',
             [l for l in sortie.splitlines() if '|' in l][-1].replace(' ', ''), '6|3|2|f|0|0')
    verifier('les factures n\'ont pas changé (hors les nouvelles colonnes, neutres)', un(db, FACT), fact_avant)
    verifier('aucune autre table n\'a changé', M.empreintes(db, sauf=('factures',)), photo)
    verifier('aucune balance ni devise à l\'installation',
             un(db, "select count(*) filter (where balance_usd <> 0) || ':' || count(devise_paiement) from factures;"), '0:0')

    print('\nB. La balance')
    f1 = colis(db, MARIE, 4)['facture']['id']                      # 20 $
    verifier('la facture d\'un colis de 4 lb : 20 $, sans balance', resume(db, f1), '20.00|0.00|0.00|a_payer|20.00')
    r = balance(db, GERANT, f1, 35.5)
    verifier('le gérant inscrit 35,50 $ : total 55,50, reste 55,50', resume(db, f1), '55.50|35.50|0.00|a_payer|55.50')
    verifier('la réponse est la facture complète (balance, solde)',
             (r['deja'], r['facture']['balance_usd'], r['facture']['solde_usd']), (False, 35.5, 55.5))
    j = journal(db, 'facture.balance', f1)
    verifier('journal : auteur, avant, après, motif',
             (j['auteur'], j['avant']['balance_usd'], j['apres']['balance_usd'], j['apres']['montant_usd'], j['motif']),
             (GERANT, 0, 35.5, 55.5, 'Ancien solde de novembre'))
    verifier('la même balance renvoyée : rien ne change (deja)', balance(db, GERANT, f1, 35.5)['deja'], True)
    verifier('refus : employé, sans motif, négatif, au-delà de 100 000, facture inconnue',
             [refus(db, EMPLOYE, "select public.changer_balance_facture('%s', 5, 'Ancien solde');" % f1),
              refus(db, GERANT, "select public.changer_balance_facture('%s', 5, 'non');" % f1),
              refus(db, GERANT, "select public.changer_balance_facture('%s', -1, 'Ancien solde');" % f1),
              refus(db, GERANT, "select public.changer_balance_facture('%s', 100001, 'Ancien solde');" % f1),
              refus(db, GERANT, "select public.changer_balance_facture(gen_random_uuid(), 5, 'Ancien solde');")],
             ['PERMISSION_DENIED', 'REASON_REQUIRED', 'INVALID_AMOUNT', 'INVALID_AMOUNT', 'INVOICE_NOT_FOUND'])
    verifier('écrire la balance en direct : refusé (la table au compte connecté, le verrou au SQL Editor)',
             [refus(db, ADMIN, "update factures set balance_usd = 1 where id = '%s';" % f1),
              refus(db, 'sql', "update factures set balance_usd = 1 where id = '%s';" % f1),
              refus(db, 'sql', "update factures set balance_usd = 1, montant_usd = montant_usd + 1 where id = '%s';" % f1)],
             ['permission', 'INVOICE_LOCKED', 'INVOICE_LOCKED'])
    payer(db, f1, 30)
    verifier('un acompte de 30 : reste 25,50', resume(db, f1), '55.50|35.50|0.00|a_payer|25.50')
    verifier('une balance qui ferait descendre le total sous le payé : refusée',
             refus(db, GERANT, "select public.changer_balance_facture('%s', 5, 'Correction');" % f1), 'INVALID_AMOUNT')
    balance(db, GERANT, f1, 10, 'Balance corrigée')
    verifier('balance ramenée à 10 : total 30, payé 30 → payée', resume(db, f1), '30.00|10.00|0.00|payee|0.00')
    verifier('une facture payée ne reçoit plus de balance',
             refus(db, GERANT, "select public.changer_balance_facture('%s', 20, 'Ancien solde');" % f1),
             'INVOICE_ALREADY_PAID')
    f2 = colis(db, MARIE, 2)['facture']['id']                       # 10 $
    jsonq(db, ADMIN, "select public.annuler_facture('%s', 'Erreur de saisie');" % f2)
    verifier('une facture annulée non plus',
             refus(db, GERANT, "select public.changer_balance_facture('%s', 20, 'Ancien solde');" % f2), 'INVOICE_CANCELLED')
    f3 = colis(db, MARIE, 3)['facture']['id']                       # 15 $
    balance(db, ADMIN, f3, 12)
    jsonq(db, ADMIN, "select public.changer_frais_service('%s', true);" % f3)
    verifier('frais de service et balance ensemble : 15 + 10 + 12 = 37', resume(db, f3), '37.00|12.00|10.00|a_payer|37.00')
    balance(db, ADMIN, f3, 0, 'Balance retirée')
    verifier('balance retirée (0) : 25 ; la facture n\'est pas « rectifiée »',
             resume(db, f3) + '|' + un(db, "select coalesce(rectifiee_le::text, 'non') from factures where id = '%s';" % f3),
             '25.00|0.00|10.00|a_payer|25.00|non')

    print('\nC. La comptabilité')
    jsonq(db, ADMIN, "select public.compta_saisir_taux('USD', 61.10, now() - interval '1 day', 'banque_centrale', 'BCRD', true);")
    f4 = colis(db, MARIE, 4)['facture']['id']                       # 20 $
    verifier('la créance de la facture : 20 $', creance(db, f4), '20.00')
    balance(db, GERANT, f4, 30)
    verifier('la balance de 30 entre dans la créance : 50 $', creance(db, f4), '50.00')
    pid = payer(db, f4, 50)['paiement']['id']
    verifier('payée : transport 20 (4100), balance 30 aux autres produits (4900)',
             produits(db, 'paiement:%s' % pid), '4100:20.00 4900:30.00')
    verifier('la créance retombe à 0', creance(db, f4), '0.00')
    verifier('toute la comptabilité reste équilibrée en DOP',
             un(db, "select count(*) from compta_ecritures e where e.statut = 'publiee' and "
                    "(select sum(debit_dop) - sum(credit_dop) from compta_lignes where ecriture_id = e.id) <> 0;"), '0')

    print('\nD. Regroupement et sortie')
    jsonq(db, ADMIN, "select public.compta_saisir_taux('HTG', 0.46, now() - interval '1 day', 'manuel', 'BRH', true);")
    ga = colis(db, MARIE, 2)                                          # 10 $
    gb = colis(db, MARIE, 4)                                          # 20 $
    balance(db, GERANT, ga['facture']['id'], 5)
    balance(db, GERANT, gb['facture']['id'], 7)
    devise(db, GERANT, ga['facture']['id'], 'HTG')
    devise(db, GERANT, gb['facture']['id'], 'HTG')
    r = jsonq(db, GERANT, "select public.regrouper(array['%s','%s']::uuid[], null, false, null);"
              % (ga['facture']['id'], gb['facture']['id']))
    g = r['facture']['id']
    verifier('regroupées : la nouvelle facture reprend les deux balances (5 + 7) dans son total (30 + 12)',
             resume(db, g), '42.00|12.00|0.00|a_payer|42.00')
    verifier('… et la devise commune, au même taux', un(db, "select devise_paiement || ' ' || taux_paiement || ' ' || "
                                                           "taux_source from factures where id = '%s';" % g),
             'HTG 132.8261 comptabilite')
    verifier('le rapport d\'anomalies ne la signale pas', un(db, "select count(*) from jsonb_array_elements("
             "public.rapport_anomalies_facturation()) a where a ->> 'type' = 'total_incoherent';"), '0')
    sortie_r = jsonq(db, GERANT, "select public.sortir_du_regroupement('%s', array['%s']::uuid[], null);" % (g, ga['colis']['id']))
    verifier('un colis sort : sa facture n\'a pas de balance, la balance reste sur l\'autre (20 + 12)',
             (resume(db, sortie_r['facture']['id']), resume(db, sortie_r['reste']['id'])),
             ('10.00|0.00|0.00|a_payer|10.00', '32.00|12.00|0.00|a_payer|32.00'))
    verifier('… qui garde la devise ; celle du colis sorti est en dollars seulement',
             (un(db, "select coalesce(devise_paiement, '-') from factures where id = '%s';" % sortie_r['reste']['id']),
              un(db, "select coalesce(devise_paiement, '-') from factures where id = '%s';" % sortie_r['facture']['id'])),
             ('HTG', '-'))
    hc, hd = colis(db, MARIE, 2)['facture']['id'], colis(db, MARIE, 2)['facture']['id']
    devise(db, GERANT, hc, 'HTG')
    devise(db, GERANT, hd, 'DOP')
    h = jsonq(db, GERANT, "select public.regrouper(array['%s','%s']::uuid[], null, true, null);" % (hc, hd))['facture']['id']
    verifier('deux devises différentes : la facture regroupée reste en dollars seulement (frais compris : 30)',
             (un(db, "select coalesce(devise_paiement, '-') from factures where id = '%s';" % h), resume(db, h)),
             ('-', '30.00|0.00|10.00|a_payer|30.00'))
    verifier('les balances totales n\'ont rien perdu ni gagné (factures actives : 12 + 0)',
             un(db, "select sum(balance_usd) from factures where statut = 'a_payer' and balance_usd > 0;"), '12.00')

    print('\nE. La devise de paiement')
    t = jsonq(db, EMPLOYE, "select public.taux_du_jour();")
    verifier('le taux du jour : DOP direct 61,10 ; HTG croisé 61,10 ÷ 0,46 = 132,8261',
             (t['DOP']['taux'], t['DOP']['calcul'], t['HTG']['taux'], t['HTG']['calcul']),
             (61.1, 'direct', 132.8261, 'croise'))
    e1 = colis(db, MARIE, 4)['facture']['id']
    n_ecritures = un(db, "select count(*) from compta_ecritures;")
    r = devise(db, EMPLOYE, e1, 'HTG')
    verifier('l\'employé qui enregistre le colis choisit HTG : taux de la comptabilité, figé sur la facture',
             (r['facture']['devise_paiement'], r['facture']['taux_paiement'], r['facture']['taux_source'],
              r['facture']['taux_par']), ('HTG', 132.8261, 'comptabilite', EMPLOYE))
    verifier('… une seule fois : la changer ensuite demande invoices.edit',
             refus(db, EMPLOYE, "select public.regler_devise_facture('%s', 'DOP', null, null);" % e1), 'PERMISSION_DENIED')
    jsonq(db, ADMIN, "select public.compta_saisir_taux('USD', 62, now() - interval '1 minute', 'banque_centrale', 'BCRD', true);")
    verifier('un nouveau taux vérifié ne change pas le taux figé', un(db, "select taux_paiement from factures where id = '%s';" % e1),
             '132.8261')
    r = devise(db, GERANT, e1, 'HTG', 130.5, 'Taux de la caisse')
    verifier('le gérant le passe à la main à 130,50 : source manuel, journal', (r['facture']['taux_paiement'],
             r['facture']['taux_source'], journal(db, 'facture.devise', e1)['motif']), (130.5, 'manuel', 'Taux de la caisse'))
    r = devise(db, GERANT, e1, 'DOP', 62)
    verifier('un taux manuel égal au taux vérifié compte comme celui de la comptabilité',
             (r['facture']['devise_paiement'], r['facture']['taux_source']), ('DOP', 'comptabilite'))
    verifier('refus : virgule oubliée (6,2 au lieu de 62), taux nul, devise inconnue',
             [refus(db, GERANT, "select public.regler_devise_facture('%s', 'DOP', 6.2, null);" % e1),
              refus(db, GERANT, "select public.regler_devise_facture('%s', 'DOP', 0, null);" % e1),
              refus(db, GERANT, "select public.regler_devise_facture('%s', 'EUR', null, null);" % e1)],
             ['INVALID_RATE', 'INVALID_RATE', 'INVALID_CURRENCY'])
    r = devise(db, GERANT, e1, 'USD')
    verifier('USD : la devise est retirée (dollars seulement)',
             (r['facture']['devise_paiement'], r['facture']['taux_paiement'], r['facture']['taux_le']), (None, None, None))
    verifier('aucune écriture comptable n\'est née d\'un choix de devise',
             un(db, "select count(*) from compta_ecritures;"), n_ecritures)
    verifier('écrire la devise en direct : refusé',
             refus(db, 'sql', "update factures set devise_paiement = 'HTG', taux_paiement = 1, taux_source = 'manuel', "
                              "taux_le = now() where id = '%s';" % e1), 'INVOICE_LOCKED')
    verifier('une facture payée ou annulée ne change plus de devise',
             [refus(db, GERANT, "select public.regler_devise_facture('%s', 'HTG', null, null);" % f1),
              refus(db, GERANT, "select public.regler_devise_facture('%s', 'HTG', null, null);" % f2)],
             ['INVOICE_ALREADY_PAID', 'INVOICE_CANCELLED'])
    db.sql("update compta_taux_change set statut = 'retire', retire_le = now(), motif_retrait = 'essai' "
           "where devise = 'HTG';", echec_permis=True)
    sans_htg = un(db, "select count(*) from compta_taux_change where devise = 'HTG' and statut = 'verifie';")
    if sans_htg == '0':
        e2 = colis(db, MARIE, 1)['facture']['id']
        verifier('sans taux HTG vérifié : automatique refusé, manuel permis (sans garde-fou)',
                 (refus(db, EMPLOYE, "select public.regler_devise_facture('%s', 'HTG', null, null);" % e2),
                  devise(db, EMPLOYE, e2, 'HTG', 131)['facture']['taux_source']), ('RATE_MISSING', 'manuel'))
        verifier('le taux du jour le dit : HTG absent', jsonq(db, EMPLOYE, "select public.taux_du_jour();")['HTG'], None)

    print('\nF. Anomalies et facture libre')
    libre = jsonq(db, ADMIN, "select public.creer_facture('%s', null, %s, null);" % (MARIE, js({'montant_usd': 40})))['facture']['id']
    balance(db, GERANT, libre, 25)
    verifier('facture libre : 40 + balance 25 = 65', resume(db, libre), '65.00|25.00|0.00|a_payer|65.00')
    verifier('la corriger sous sa balance : refusé',
             refus(db, GERANT, "select public.modifier_facture('%s', %s, 'Remise accordée');" % (libre, js({'montant_usd': 20}))),
             'INVALID_AMOUNT')
    verifier('aucune anomalie de total sur toute la base',
             un(db, "select count(*) from jsonb_array_elements(public.rapport_anomalies_facturation()) a "
                    "where a ->> 'type' = 'total_incoherent';"), '0')

    # Le client lit sa balance et sa devise (mes_factures redéfinie), sans perdre une clé
    devise(db, GERANT, libre, 'DOP', 61.5, 'Taux de la caisse')
    mf = [x for x in jsonq(db, MARIE, "select public.mes_factures();") if x['id'] == libre][0]
    verifier('mes_factures : la cliente lit sa balance, sa devise et son taux',
             (mf['balance_usd'], mf['devise_paiement'], mf['taux_paiement'], mf['taux_source'], bool(mf['taux_le'])),
             (25, 'DOP', 61.5, 'manuel', True))
    anciennes = {'id', 'numero', 'montant_usd', 'frais_service_usd', 'montant_paye_usd', 'paye_usd', 'solde_usd',
                 'etat', 'statut', 'note', 'lien_paiement', 'moyen', 'echeance_le', 'cree_le', 'payee_le',
                 'annulee_le', 'lignes', 'paiements'}
    verifier('mes_factures garde toutes ses clés d\'avant (application déjà installée)', anciennes <= set(mf), True)

    print('\nG. Les droits')
    verifier('visiteur : aucune des trois fonctions',
             [refus(db, None, "select public.taux_du_jour();"),
              refus(db, None, "select public.changer_balance_facture('%s', 1, 'Ancien solde');" % libre),
              refus(db, None, "select public.regler_devise_facture('%s', 'HTG', null, null);" % libre)],
             ['permission', 'permission', 'permission'])
    verifier('un client : ni taux, ni balance, ni devise',
             [refus(db, MARIE, "select public.taux_du_jour();"),
              refus(db, MARIE, "select public.changer_balance_facture('%s', 1, 'Ancien solde');" % libre),
              refus(db, MARIE, "select public.regler_devise_facture('%s', 'HTG', 131, null);" % libre)],
             ['PERMISSION_DENIED', 'PERMISSION_DENIED', 'PERMISSION_DENIED'])
    verifier('le client lit sa facture avec sa balance et sa devise (colonnes de la facture)',
             un(db, "set role authenticated; set request.jwt.claims = '{\"sub\":\"%s\"}'; "
                    "select balance_usd || '|' || coalesce(devise_paiement, '-') from factures where id = '%s';" % (MARIE, libre)),
             '25.00|DOP')

    print()
    rates = S.RESULTATS.count(False)
    print('%d vérifications, %d ratée(s)' % (len(S.RESULTATS), rates))
    sys.exit(1 if rates else 0)


if __name__ == '__main__':
    main()
