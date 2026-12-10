# -*- coding: utf-8 -*-
"""Le tableau de la vue d'ensemble comptable (outils/supabase-compta-tableau.sql).

Base jetable, comme les autres bancs : rien ne sort, la production n'est jamais touchée.
Taux USD : 60 DOP. Trois factures payées (banque, banque, espèces), une quatrième laissée
due ; un fournisseur payé, un autre à payer avec une échéance ; deux dépenses en espèces.

  A. installation par-dessus une base en service, sans changer une donnée ni une écriture ;
     relancée deux fois ; le contrôle de fin de fichier ;
  B. droits : administrateur et gérant (accounting.view) ; ni employé, ni cliente, ni visiteur ;
  C. les mêmes chiffres que les états financiers : produits, charges et résultat de
     compta_resultat ; trésorerie de compta_tresorerie, compte par compte ; créances clients du
     bilan ; marge de compta_marge_brute ; brouillons comptés à part, comme compta_resultat ;
  D. les séries jour par jour : un point par jour de la période, leurs sommes égales aux
     chiffres de la période, le dernier solde égal au solde de fin ; un jour sans écriture
     vaut zéro et garde le solde de la veille ;
  E. la période précédente vide : variation null, jamais l'infini ; une période qui précède
     le démarrage : tout à zéro ;
  F. les échéances des fournisseurs gardent leur devise ; les dernières écritures : six au
     plus, de la plus récente à la plus ancienne ;
  G. refus : période à l'envers, plus d'une année.

    python3 outils/essais-services/essai-compta-tableau.py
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
NOUVEAU = 'supabase-compta-tableau.sql'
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


def r2(x):
    return round(float(x or 0), 2)


def main():
    db = S.Base()
    db.sql(S.DOUBLURES)

    print('A. Installation par-dessus une base en service')
    verifier('ce fichier est dans la chaîne officielle, après supabase-app-intelligence.sql',
             CHAINE[CHAINE.index(NOUVEAU) - 1] if NOUVEAU in CHAINE else None, 'supabase-app-intelligence.sql')
    for f in CHAINE[:CHAINE.index(NOUVEAU)]:
        db.fichier(M.chemin(f))
    for uid, email, nom in ((ADMIN, 'equipe@goship.test', 'Ada Admin'), (EMPLOYE, 'employe@goship.test', 'Emma Employée'),
                            (GERANT, 'gerant@goship.test', 'Gaston Gérant'), (MARIE, 'marie@exemple.com', 'Marie-Ange Dorvil')):
        db.sql("""insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
                  values ('%s', '%s', now(), '{"nom_complet":"%s","pays":"HT","ville":"Pétion-Ville",
                          "telephone":"+509 3000 0000","langue":"fr"}'::jsonb);""" % (uid, email, nom))
    db.sql("select public.definir_admin('equipe@goship.test');")
    jsonq(db, ADMIN, "select public.changer_role('employe@goship.test', 'employe');")
    jsonq(db, ADMIN, "select public.changer_role('gerant@goship.test', 'gerant');")
    AUJ = un(db, "select (now() at time zone 'America/Santo_Domingo')::date;")
    DEBUT = un(db, "select ('%s'::date - 10);" % AUJ)
    jsonq(db, ADMIN, "select public.compta_saisir_taux('USD', 60, (date '%s' - 60)::timestamptz, 'banque_centrale', 'BCRD', true);" % AUJ)
    jsonq(db, ADMIN, "select public.compta_demarrer('%s', 'Démarrage de la comptabilité');" % DEBUT)
    f1 = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=10))['facture']['id']      # 50 $
    f2 = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=10.3))['facture']['id']    # 51,50 $
    f3 = creer(db, ADMIN, dict(BASE_COLIS, poids_lb=12))['facture']['id']      # 60 $
    creer(db, ADMIN, dict(BASE_COLIS, poids_lb=8))                             # 40 $, laissée due
    payer(db, f1, 50, 'banque')
    payer(db, f2, 51.50, 'banque')
    payer(db, f3, 60, 'especes')
    fo = jsonq(db, ADMIN, "select public.creer_fournisseur('{\"nom\":\"Transportes Caribe\",\"type\":\"transporteur\"}');")
    ff = jsonq(db, ADMIN, "select public.enregistrer_facture_fournisseur(%s, null);" % js(
        {'fournisseur': fo['id'], 'numero': 'TC-1', 'date': AUJ, 'montant': '1000'}))
    jsonq(db, ADMIN, "select public.payer_facture_fournisseur('%s', %s, null);" % (ff['id'], js({'compte_tresorerie': '1110', 'date': AUJ, 'montant': '1000'})))
    fo2 = jsonq(db, ADMIN, "select public.creer_fournisseur('{\"nom\":\"Envíos Rápidos\",\"type\":\"autre\"}');")
    jsonq(db, ADMIN, "select public.enregistrer_facture_fournisseur(%s, null);" % js(
        {'fournisseur': fo2['id'], 'numero': 'ER-7', 'date': AUJ, 'montant': '75.50', 'devise': 'USD',
         'echeance': un(db, "select ('%s'::date + 12);" % AUJ), 'compte_charge': '6100'}))
    for montant, ref in (('1500', 'R-1'), ('300', 'R-2')):
        d = jsonq(db, GERANT, "select public.soumettre_depense(%s, null);" % js(
            {'date': AUJ, 'montant': montant, 'devise': 'DOP', 'compte_charge': '6100', 'compte_tresorerie': '1100',
             'beneficiaire': 'Papelería Central', 'reference': ref}))
        jsonq(db, ADMIN, "select public.decider_depense('%s', true, '');" % d['id'])
    avant = M.empreintes(db)
    for _ in range(3):
        sortie = db.fichier(M.chemin(NOUVEAU))
    verifier('la migration s\'installe, puis se relance deux fois sans erreur', 'oui', 'oui')
    apres = M.empreintes(db)
    verifier('aucune donnée ni écriture existante n\'a changé (%d tables)' % len(avant), {t: apres.get(t) for t in avant}, avant)
    verifier('le contrôle de fin de fichier : t | f | t',
             [l for l in sortie.splitlines() if '|' in l][-1].replace(' ', ''), 't|f|t')

    print('\nB. Les droits')
    appel = "select public.compta_tableau('%s', '%s');" % (DEBUT, AUJ)
    verifier('lire : l\'administrateur et le gérant oui ; l\'employé, la cliente et le visiteur non',
             [refus(db, ADMIN, appel), refus(db, GERANT, appel), refus(db, EMPLOYE, appel), refus(db, MARIE, appel), refus(db, None, appel)],
             ['aucune', 'aucune', 'PERMISSION_DENIED', 'PERMISSION_DENIED', 'permission'])

    print('\nC. Les mêmes chiffres que les états financiers')
    t = jsonq(db, GERANT, appel)
    res = jsonq(db, ADMIN, "select public.compta_resultat('%s', '%s');" % (DEBUT, AUJ))
    tre = jsonq(db, ADMIN, "select public.compta_tresorerie();")
    bil = jsonq(db, ADMIN, "select public.compta_bilan('%s');" % AUJ)
    mb = jsonq(db, ADMIN, "select public.compta_marge_brute('%s', '%s');" % (DEBUT, AUJ))
    cles = t['cles']
    verifier('produits, charges et résultat : ceux du compte de résultat',
             [r2(cles['produits']['valeur']), r2(cles['charges']['valeur']), r2(cles['resultat']['valeur'])],
             [r2(res['total_produits']), r2(res['total_charges']), r2(res['resultat'])])
    verifier('il y a bien eu des produits et des charges (le banc n\'éprouve pas des zéros)',
             [r2(res['total_produits']) > 0, r2(res['total_charges']) > 0], [True, True])
    verifier('la trésorerie : celle de compta_tresorerie, au total et compte par compte',
             [r2(cles['tresorerie']['valeur'])] + [r2(c['solde']) for c in t['tresorerie_par_compte']],
             [r2(tre['total_dop'])] + [r2(c['solde_dop']) for c in tre['comptes']])
    creances_bilan = [r2(l['montant']) for l in bil['actif'] if l['code'] == '1200']
    verifier('les créances clients : la ligne 1200 du bilan (40 $ dus, à 60 DOP)',
             [r2(cles['creances']['valeur'])], creances_bilan or [0.0])
    verifier('les produits compte par compte : ceux du compte de résultat',
             [(p['code'], r2(p['montant'])) for p in t['produits_par_compte']],
             [(p['code'], r2(p['montant'])) for p in res['produits'] if r2(p['montant'])])
    k = mb['comptabilisee']
    verifier('la marge : produit du transport et coût du transporteur de compta_marge_brute, jamais le bénéfice net',
             [r2(t['marge']['produits_transport']), r2(t['marge']['cout_transporteur']), t['marge']['libelle']],
             [r2(k['produits_transport']), r2(k['cout_transporteur']), 'Marge brute (pas le bénéfice net)'])
    verifier('les brouillons en attente : comptés à part, comme le compte de résultat',
             t['brouillons_en_attente'], res['brouillons_en_attente'])
    verifier('devise DOP, base « écritures publiées », date de démarrage',
             [t['devise'], t['base'], t['demarre_le']], ['DOP', 'écritures publiées', DEBUT])

    print('\nD. Les séries jour par jour')
    jours = t['jours']
    verifier('un point par jour, du premier au dernier jour de la période',
             [len(jours), jours[0]['jour'], jours[-1]['jour']], [11, DEBUT, AUJ])
    verifier('la somme des jours : les produits et les charges de la période',
             [r2(sum(j['produits'] for j in jours)), r2(sum(j['charges'] for j in jours))],
             [r2(res['total_produits']), r2(res['total_charges'])])
    verifier('le solde du dernier jour : la trésorerie, les créances et les dettes de fin de période',
             [r2(jours[-1]['tresorerie']), r2(jours[-1]['creances']), r2(jours[-1]['dettes'])],
             [r2(cles['tresorerie']['valeur']), r2(cles['creances']['valeur']), r2(cles['dettes']['valeur'])])
    verifier('entrées − sorties du jour = variation de la trésorerie, chaque jour',
             all(abs((j['entrees'] - j['sorties']) - (j['tresorerie'] - (jours[i - 1]['tresorerie'] if i else 0))) < 0.005
                 for i, j in enumerate(jours)), True)
    calme = [j for j in jours if j['jour'] != AUJ]
    verifier('un jour sans écriture : zéro mouvement, le solde de la veille (ici zéro avant le premier paiement)',
             sorted({(r2(j['produits']), r2(j['charges']), r2(j['tresorerie']), j['ecritures']) for j in calme}),
             [(0.0, 0.0, 0.0, 0)])
    verifier('les écritures du jour : celles publiées ce jour-là',
             jours[-1]['ecritures'], int(un(db, "select count(*) from compta_ecritures where statut = 'publiee' and date_comptable = '%s';" % AUJ)))

    print('\nE. La période précédente, et avant le démarrage')
    verifier('la période précédente (avant le démarrage) est vide : variation null, jamais l\'infini',
             [cles['produits']['precedente'], cles['produits']['variation'], cles['resultat']['variation']], [0, None, None])
    verifier('la période précédente a la même longueur',
             [t['precedente']['au'], un(db, "select ('%s'::date - '%s'::date);" % (t['precedente']['au'], t['precedente']['du']))],
             [un(db, "select ('%s'::date - 1);" % DEBUT), '10'])
    vieux = jsonq(db, ADMIN, "select public.compta_tableau('%s'::date - 40, '%s'::date - 30);" % (DEBUT, DEBUT))
    verifier('une période avant le démarrage : tout à zéro, aucune écriture',
             [r2(vieux['cles'][c]['valeur']) for c in ('produits', 'charges', 'tresorerie', 'creances', 'dettes')]
             + [len(vieux['dernieres_ecritures']), len(vieux['jours'])],
             [0.0] * 5 + [0, 11])

    print('\nF. Échéances et dernières écritures')
    verifier('l\'échéance du fournisseur à payer : sa devise et son reste, aucun taux deviné',
             [(e['fournisseur'], e['numero'], e['devise'], r2(e['reste']), e['en_retard']) for e in t['echeances']],
             [('Envíos Rápidos', 'ER-7', 'USD', 75.5, False)])
    dern = t['dernieres_ecritures']
    verifier('les dernières écritures : six au plus, de la plus récente à la plus ancienne',
             [len(dern) <= 6, [d['numero'] for d in dern] == sorted([d['numero'] for d in dern], reverse=True)], [True, True])

    print('\nG. Refus')
    verifier('une période à l\'envers ou de plus d\'une année est refusée',
             [refus(db, ADMIN, "select public.compta_tableau('%s', '%s');" % (AUJ, DEBUT)),
              refus(db, ADMIN, "select public.compta_tableau('%s'::date - 400, '%s');" % (AUJ, AUJ))],
             ['DATE_INVALID', 'DATE_INVALID'])

    n = sum(S.RESULTATS)
    print('\n%d vérifications, %d réussies.' % (len(S.RESULTATS), n))
    sys.exit(0 if n == len(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
