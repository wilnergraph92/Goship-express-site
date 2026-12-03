# -*- coding: utf-8 -*-
"""Le centre comptable, Phase 3a : créances dès la facture, revenu à l'encaissement
(outils/supabase-compta-clients.sql).

Base jetable, comme les autres bancs : rien ne sort, la production n'est jamais touchée.
On installe la chaîne SANS ce fichier, on crée des factures « anciennes » (impayée, payée,
payée en partie), on pose la migration trois fois, puis :

  A. installation : aucune donnée changée ; avant le démarrage, aucune écriture ;
  B. droits : démarrer (administrateur), lire (gérant), rien (employé, cliente, visiteur) ;
  C. démarrer : refus ; sans taux USD vérifié, tout reste en brouillon ; le taux arrive, tout
     se publie seul ; reprise du reste dû des anciennes factures ; une date ensuite fixée ;
  D. au quotidien : facture émise = créance, aucun revenu ; paiement = trésorerie selon le
     moyen + revenu (transport, frais de service au prorata) ; paiements partiels ; frais
     ajoutés ; paiement annulé (extourne) ; facture annulée ; regroupement ;
  E. période clôturée : rien n'échoue côté factures, l'écriture attend la réouverture ;
  F. rejouer (rattraper) ne crée rien ; une facture n'est jamais refusée ;
  G. concordances : compte de chaque client = reste dû des factures ; créances par ancienneté
     = compte 1200 ; revenu = encaissements ; toutes les écritures publiées équilibrées ;
  H. aucune facture ni aucun paiement modifiés par la comptabilité ; journal.

    python3 outils/essais-services/essai-compta-clients.py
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
NOUVEAU = 'supabase-compta-clients.sql'
BASE_COLIS = {'description': 'Robe', 'service': 'aerien', 'pays_destination': 'DO',
              'destination': 'Santo Domingo', 'expediteur': 'Shein', 'lieu': 'Miami (Medley), FL'}


def q(v):
    return "'" + str(v).replace("'", "''") + "'"


def refus(db, compte, texte):
    e = db.erreur(compte, texte)
    return 'permission' if e.startswith('permission denied') else e


def colis(db, client, poids, compte=None):
    return creer(db, compte or ADMIN, dict(BASE_COLIS, client_id=client, poids_lb=poids))


def payer(db, facture, montant, moyen='especes', paye_le=None, compte=ADMIN):
    d = {'montant_usd': montant, 'moyen': moyen}
    if paye_le:
        d['paye_le'] = paye_le
    return jsonq(db, compte, "select public.enregistrer_paiement('%s', %s::jsonb, null);" % (facture, q(json.dumps(d))))


def solde(db, systeme, devise='USD'):
    """Solde d'un compte système, dans la devise d'origine (sens débit − crédit), toutes écritures."""
    return un(db, "select coalesce(sum(l.debit - l.credit), 0) from compta_lignes l join compta_comptes c "
                  "on c.id = l.compte_id where c.systeme = '%s' and l.devise = '%s';" % (systeme, devise))


def solde_publie(db, systeme):
    return un(db, "select coalesce(sum(l.debit - l.credit), 0) from compta_lignes l join compta_comptes c "
                  "on c.id = l.compte_id join compta_ecritures e on e.id = l.ecriture_id "
                  "where c.systeme = '%s' and l.devise = 'USD' and e.statut = 'publiee';" % systeme)


def ecritures(db, cle_like):
    return un(db, "select count(*) || ':' || coalesce(string_agg(distinct statut, ','), '-') from compta_ecritures "
                  "where cle_source like %s;" % q(cle_like))


def operationnel(db):
    return (un(db, "select md5(coalesce(string_agg(to_jsonb(f)::text, '|' order by id), '')) from factures f;"),
            un(db, "select md5(coalesce(string_agg(to_jsonb(p)::text, '|' order by id), '')) from paiements p;"))


def main():
    db = S.Base()
    db.sql(S.DOUBLURES)

    print('A. Installation par-dessus une base en service')
    verifier('ce fichier est dans la chaîne officielle, après supabase-compta-tarifs.sql',
             CHAINE[CHAINE.index(NOUVEAU) - 1] if NOUVEAU in CHAINE else None, 'supabase-compta-tarifs.sql')
    for f in CHAINE[:CHAINE.index(NOUVEAU)]:
        db.fichier(M.chemin(f))
    for uid, email, nom in ((ADMIN, 'equipe@goship.test', 'Ada Admin'), (EMPLOYE, 'employe@goship.test', 'Emma Employée'),
                            (GERANT, 'gerant@goship.test', 'Gaston Gérant'), (MARIE, 'marie@exemple.com', 'Marie-Ange Dorvil'),
                            (JEAN, 'jean@exemple.com', 'Jean Pierre')):
        db.sql("""insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
                  values ('%s', '%s', now(), '{"nom_complet":"%s","pays":"HT","ville":"Pétion-Ville",
                          "telephone":"+509 3%s","langue":"fr"}'::jsonb);""" % (uid, email, nom, '%07d' % (int(uid.replace('-', ''), 16) % 10 ** 7)))
    db.sql("select public.definir_admin('equipe@goship.test');")
    jsonq(db, ADMIN, "select public.changer_role('employe@goship.test', 'employe');")
    jsonq(db, ADMIN, "select public.changer_role('gerant@goship.test', 'gerant');")
    AUJ = un(db, "select (now() at time zone 'America/Santo_Domingo')::date;")
    DEBUT = un(db, "select ('%s'::date - 10);" % AUJ)
    # Trois factures « anciennes » (40 jours) : impayée, payée, payée en partie (avant le démarrage)
    a = colis(db, MARIE, 10)          # 50 $
    b = colis(db, MARIE, 4)           # 20 $
    c = colis(db, JEAN, 10.3)         # 51,50 $
    payer(db, b['facture']['id'], 20)
    payer(db, c['facture']['id'], 20)
    db.sql("set session_replication_role = replica; "
           "update factures set cree_le = now() - interval '40 days' where id in ('%s','%s','%s'); "
           "update paiements set paye_le = now() - interval '35 days', cree_le = now() - interval '35 days'; "
           "set session_replication_role = origin;" % (a['facture']['id'], b['facture']['id'], c['facture']['id']))
    avant = M.empreintes(db)
    for _ in range(3):
        sortie = db.fichier(M.chemin(NOUVEAU))
    verifier('la migration s\'installe, puis se relance deux fois sans erreur', 'oui', 'oui')
    apres = M.empreintes(db, sauf=('compta_reglages', 'compta_moyens', 'compta_comptes'))
    verifier('aucune donnée existante n\'a changé (%d tables)' % len(avant),
             {t: apres.get(t) for t in avant if t != 'compta_comptes'}, {t: v for t, v in avant.items() if t != 'compta_comptes'})
    verifier('le contrôle de fin de fichier : 2 | 8 | f | 3 | f',
             [l for l in sortie.splitlines() if '|' in l][-1].replace(' ', ''), '2|8|f|3|f')
    d = colis(db, MARIE, 10)                       # facture du jour, après la date de démarrage choisie
    payer(db, d['facture']['id'], 10, 'moncash')
    verifier('avant le démarrage : une facture et un paiement de plus, aucune écriture',
             un(db, "select count(*) from compta_ecritures;"), '0')

    print('\nB. Les droits')
    verifier('démarrer, rattraper, régler un moyen : administrateur seulement',
             [refus(db, GERANT, "select public.compta_demarrer('%s', 'démarrage');" % DEBUT),
              refus(db, EMPLOYE, "select public.compta_rattraper();"),
              refus(db, GERANT, "select public.compta_regler_moyen('azul', '1120');"),
              refus(db, None, "select public.compta_demarrer('%s', 'démarrage');" % DEBUT)],
             ['PERMISSION_DENIED', 'PERMISSION_DENIED', 'PERMISSION_DENIED', 'permission'])
    verifier('lire : gérant oui ; employé et cliente non',
             [jsonq(db, GERANT, "select public.compta_etat();")['demarre_le'],
              refus(db, EMPLOYE, "select public.compta_compte_client('%s');" % MARIE),
              refus(db, MARIE, "select public.compta_creances_agees();")],
             [None, 'PERMISSION_DENIED', 'PERMISSION_DENIED'])
    verifier('les aides internes ne sont ouvertes à aucun compte',
             [refus(db, ADMIN, "select public.compta_synchroniser_facture('%s');" % a['facture']['id']),
              refus(db, ADMIN, "select public.compta_rattraper_interne();")], ['permission', 'permission'])

    print('\nC. Démarrer')
    verifier('les refus : date à venir, motif trop court',
             [refus(db, ADMIN, "select public.compta_demarrer(date '%s' + 1, 'démarrage');" % AUJ),
              refus(db, ADMIN, "select public.compta_demarrer('%s', 'go');" % DEBUT)],
             ['INVALID_DATE', 'REASON_REQUIRED'])
    r = jsonq(db, ADMIN, "select public.compta_demarrer('%s', 'Démarrage de la comptabilité');" % DEBUT)
    verifier('démarrée sans taux USD : 4 écritures créées, toutes en brouillon (en attente de taux)',
             [r['demarre_le'], r['ecritures_creees'], r['publiees'], r['en_attente']], [DEBUT, 4, 0, 4])
    verifier('… et chaque attente est notée (RATE_MISSING)',
             un(db, "select count(*) from compta_anomalies where code = 'RATE_MISSING';"), '4')
    jsonq(db, ADMIN, "select public.compta_saisir_taux('USD', 60, (date '%s' - 60)::timestamptz, 'banque_centrale', "
                     "'BCRD, taux de référence', true);" % AUJ)
    verifier('un taux USD vérifié arrive : les 4 se publient d\'elles-mêmes',
             un(db, "select string_agg(statut, ',') from (select distinct statut from compta_ecritures) x;"), 'publiee')
    verifier('reprise : impayée 50 $ ; payée avant le démarrage : rien ; payée en partie : reste 31,50 $ ; '
             'du jour : 50 $ puis 10 $ reçus',
             [ecritures(db, 'facture:%s:%%' % a['facture']['id']), ecritures(db, 'facture:%s:%%' % b['facture']['id']),
              un(db, "select sum(debit) from compta_lignes l join compta_comptes k on k.id = l.compte_id "
                     "where k.systeme = 'clients' and l.facture_id = '%s';" % c['facture']['id']),
              ecritures(db, 'facture:%s:%%' % d['facture']['id']), ecritures(db, 'paiement:%%')],
             ['1:publiee', '0:-', '31.50', '1:publiee', '1:publiee'])
    verifier('la reprise est datée du démarrage, la facture du jour d\'aujourd\'hui',
             un(db, "select string_agg(date_comptable::text, ',' order by date_comptable) from compta_ecritures "
                    "where source_type = 'facture';"), '%s,%s,%s' % (DEBUT, DEBUT, AUJ))
    verifier('la date de démarrage est maintenant fixée',
             refus(db, ADMIN, "select public.compta_demarrer('%s', 'autre date');" % AUJ), 'ACCOUNTING_STARTED')

    print('\nD. Au quotidien')
    rev0 = solde(db, 'produit_transport')
    e = colis(db, JEAN, 10.3)
    verifier('facture émise (51,50 $) : créance de 51,50 $, AUCUN revenu',
             [ecritures(db, 'facture:%s:%%' % e['facture']['id']), solde(db, 'produit_transport')], ['1:publiee', rev0])
    payer(db, e['facture']['id'], 51.50, 'moncash')
    p = jsonq(db, ADMIN, "select public.compta_ecriture('%s');" % un(
        db, "select id from compta_ecritures where source_type = 'paiement' order by cree_le desc limit 1;"))
    verifier('paiement MonCash 51,50 $ : 1120 au débit, 1200 au crédit, 2160 au débit, 4100 au crédit',
             [(l['compte'], l['debit'], l['credit']) for l in p['lignes']],
             [('1120', 51.5, 0), ('1200', 0, 51.5), ('2160', 51.5, 0), ('4100', 0, 51.5)])
    verifier('… en USD, au taux du jour (60) : 3 090 DOP de revenu',
             [p['lignes'][3]['devise'], p['lignes'][3]['dop_par_unite'], p['lignes'][3]['credit_dop']], ['USD', 60, 3090.0])
    f = colis(db, MARIE, 10.3)
    jsonq(db, ADMIN, "select public.changer_frais_service('%s', true);" % f['facture']['id'])
    verifier('frais de service ajoutés (+10 $) : une écriture « augmentée », créance 61,50 $',
             [ecritures(db, 'facture:%s:%%' % f['facture']['id']),
              un(db, "select sum(debit - credit) from compta_lignes l join compta_comptes k on k.id = l.compte_id "
                     "where k.systeme = 'clients' and l.facture_id = '%s';" % f['facture']['id'])], ['2:publiee', '61.50'])
    pf1 = payer(db, f['facture']['id'], 30, 'banque')
    payer(db, f['facture']['id'], 31.50, 'especes')
    parts = un(db, "select string_agg(k.code || '=' || l.credit, ',' order by l.id) from compta_lignes l "
                   "join compta_comptes k on k.id = l.compte_id join compta_ecritures e on e.id = l.ecriture_id "
                   "where e.source_type = 'paiement' and l.facture_id = '%s' and k.classe = 'produit';" % f['facture']['id'])
    verifier('deux paiements partiels (30 + 31,50) : revenu au prorata, transport 51,50 et frais 10, au centime',
             parts, '4100=25.12,4200=4.88,4100=26.38,4200=5.12')
    verifier('… et la trésorerie selon le moyen : banque 1110 = 30, caisse 1100 = 31,50',
             [solde(db, 'banque'), solde(db, 'caisse')], ['30.00', '31.50'])
    pid = (pf1.get('paiement') or {}).get('id') or un(db, "select id from paiements where facture_id = '%s' and moyen = 'banque';"
                                                      % f['facture']['id'])
    jsonq(db, ADMIN, "select public.annuler_paiement('%s', 'virement rejeté par la banque');" % pid)
    verifier('paiement annulé : son écriture est extournée (mêmes taux), la créance revient (30 $)',
             [un(db, "select count(*) from compta_ecritures where extourne_de = (select id from compta_ecritures "
                     "where cle_source = 'paiement:%s');" % pid),
              un(db, "select sum(debit - credit) from compta_lignes l join compta_comptes k on k.id = l.compte_id "
                     "where k.systeme = 'clients' and l.facture_id = '%s';" % f['facture']['id']),
              solde(db, 'banque')], ['1', '30.00', '0.00'])
    g = colis(db, JEAN, 4)
    jsonq(db, ADMIN, "select public.annuler_facture('%s', 'erreur de client');" % g['facture']['id'])
    verifier('facture annulée sans paiement : émise puis annulée, créance 0',
             [ecritures(db, 'facture:%s:%%' % g['facture']['id']),
              un(db, "select sum(debit - credit) from compta_lignes l join compta_comptes k on k.id = l.compte_id "
                     "where k.systeme = 'clients' and l.facture_id = '%s';" % g['facture']['id'])], ['2:publiee', '0.00'])
    h1, h2 = colis(db, MARIE, 2), colis(db, MARIE, 3)
    reg = jsonq(db, ADMIN, "select public.regrouper(array['%s','%s']::uuid[], array[]::uuid[], true, 'reg-compta');"
                % (h1['facture']['id'], h2['facture']['id']))
    nouvelle = reg['facture']['id']
    verifier('regroupement avec frais : les deux anciennes à 0, la nouvelle à 35 $ (10 + 15 + 10)',
             [un(db, "select coalesce(sum(debit - credit), 0) from compta_lignes l join compta_comptes k on k.id = l.compte_id "
                     "where k.systeme = 'clients' and l.facture_id in ('%s','%s');" % (h1['facture']['id'], h2['facture']['id'])),
              un(db, "select sum(debit - credit) from compta_lignes l join compta_comptes k on k.id = l.compte_id "
                     "where k.systeme = 'clients' and l.facture_id = '%s';" % nouvelle)], ['0.00', '35.00'])

    print('\nE. Une période clôturée ne fait rien échouer')
    jsonq(db, ADMIN, "select public.compta_changer_periode('%s', 'cloturee', 'clôture de fin de mois');" % AUJ)
    k = colis(db, JEAN, 1)
    verifier('facture créée dans un mois clôturé : la facture existe, l\'écriture attend en brouillon',
             [bool(k['facture']['id']), ecritures(db, 'facture:%s:%%' % k['facture']['id'])], [True, '1:brouillon'])
    jsonq(db, ADMIN, "select public.compta_changer_periode('%s', 'ouverte', 'facture oubliée');" % AUJ)
    verifier('rouverte : compta_publier_en_attente la publie',
             [jsonq(db, ADMIN, "select public.compta_publier_en_attente();")['publiees'],
              ecritures(db, 'facture:%s:%%' % k['facture']['id'])], [1, '1:publiee'])
    verifier('publier en attente : comptable (accounting.post) seulement',
             refus(db, GERANT, "select public.compta_publier_en_attente();"), 'PERMISSION_DENIED')

    print('\nF. Rejouer ne crée rien')
    nb = un(db, "select count(*) from compta_ecritures;")
    ops = operationnel(db)
    r2 = jsonq(db, ADMIN, "select public.compta_rattraper();")
    db.sql("select public.compta_comptabiliser_paiement(id) from paiements;")
    db.sql("select public.compta_synchroniser_facture(id) from factures;")
    verifier('rattraper puis tout repasser : 0 écriture de plus', [r2['ecritures_creees'], un(db, "select count(*) from compta_ecritures;")],
             [0, nb])
    verifier('… et aucune facture, aucun paiement n\'a été modifié par la comptabilité', operationnel(db), ops)
    db.sql("alter table compta_ecritures rename to compta_ecritures_cache;")
    panne = colis(db, MARIE, 1)
    db.sql("alter table compta_ecritures_cache rename to compta_ecritures;")
    verifier('table comptable introuvable : la facture est créée quand même, l\'incident est noté',
             [bool(panne['facture']['id']),
              un(db, "select count(*) from compta_anomalies where source = 'compta_facture' and source_id = '%s';"
                 % panne['facture']['id'])], [True, '1'])
    jsonq(db, ADMIN, "select public.compta_rattraper();")
    verifier('… et rattraper la reprend', ecritures(db, 'facture:%s:%%' % panne['facture']['id']), '1:publiee')

    print('\nG. Concordances')
    for nom, client in (('Marie', MARIE), ('Jean', JEAN)):
        cc = jsonq(db, GERANT, "select public.compta_compte_client('%s');" % client)
        verifier('%s : reste dû des factures = solde de son compte client' % nom,
                 [cc['concorde'], '%.2f' % cc['reste_du_usd'], '%.2f' % cc['solde_comptable_usd']],
                 [True, '%.2f' % cc['reste_du_usd'], '%.2f' % cc['reste_du_usd']])
    ag = jsonq(db, GERANT, "select public.compta_creances_agees();")
    verifier('créances par ancienneté : total = compte 1200 ; l\'ancienne facture (40 jours) est dans 31–60',
             [ag['concorde'], [x['j31_60'] for x in ag['clients'] if x['client_id'] == MARIE]], [True, [50.0]])
    verifier('revenu (4100 + 4200 + 4900, USD) = paiements comptés non annulés',
             '%.2f' % -(float(solde(db, 'produit_transport')) + float(solde(db, 'produit_frais_service'))
                        + float(solde(db, 'autres_produits'))),
             un(db, "select to_char(sum(p.montant_usd), 'FM999990.00') from paiements p join factures f on f.id = p.facture_id "
                    "where p.annule_le is null and public.compta_paiement_compte(p, f);"))
    verifier('2160 (revenus à encaisser) = 1200 (clients) : tout ce qui est dû est encore à encaisser',
             -float(solde(db, 'revenus_a_encaisser')), float(solde(db, 'clients')))
    verifier('toutes les écritures publiées sont équilibrées en DOP',
             un(db, "select count(*) from (select e.id from compta_ecritures e join compta_lignes l on l.ecriture_id = e.id "
                    "where e.statut = 'publiee' group by e.id having sum(l.debit_dop) <> sum(l.credit_dop)) x;"), '0')
    verifier('aucune écriture en attente à la fin', jsonq(db, GERANT, "select public.compta_etat();")['en_attente'], 0)

    print('\nH. Moyens de paiement et journal')
    verifier('régler un moyen : refus d\'un compte de produit, d\'un moyen inconnu',
             [refus(db, ADMIN, "select public.compta_regler_moyen('azul', '4100');"),
              refus(db, ADMIN, "select public.compta_regler_moyen('bitcoin', '1110');")],
             ['ACCOUNT_INVALID', 'INVALID_METHOD'])
    jsonq(db, ADMIN, "select public.compta_regler_moyen('azul', '1120');")
    verifier('Azul passe sur 1120 ; le démarrage est au journal avec son motif',
             [jsonq(db, GERANT, "select public.compta_etat();")['moyens']['azul'],
              un(db, "select motif from journal_audit where action = 'compta.demarrage';")],
             ['1120', 'Démarrage de la comptabilité'])

    n = sum(S.RESULTATS)
    print('\n%d vérifications, %d réussies.' % (len(S.RESULTATS), n))
    sys.exit(0 if n == len(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
