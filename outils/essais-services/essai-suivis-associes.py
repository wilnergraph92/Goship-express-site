# -*- coding: utf-8 -*-
"""Plusieurs numéros de suivi pour un même colis (outils/supabase-suivis-associes.sql).

Base jetable sur toute la chaîne des migrations, comme les autres bancs ; aucune requête
sortante, rien ne touche la base de production.

  A. installation par-dessus une base en service, trois fois, sans changer une donnée ;
  B. le cas réel : achat SHEIN annoncé avec le numéro Yun Express, la commande et le numéro
     GOFO ; le colis reçu sous le numéro GOFO ; la pré-alerte passe à « reçue » et ses
     numéros sont recopiés ; le colis se retrouve par chacun d'eux (recherche, scanner,
     suivi public), jamais par le numéro de commande ;
  C. ajouter un numéro : contrôles, aucun doublon, aucun nouveau colis ;
  D. un numéro déjà porté par un autre colis ne crée jamais un deuxième colis ;
  E. le numéro principal changé n'est jamais perdu ;
  F. modifier, retirer : rien ne s'efface, même depuis le SQL Editor ;
  G. le journal : qui, quand, quoi, motif ;
  H. la commande et les numéros d'une pré-alerte : client, équipe, refus ;
  I. une pré-alerte annoncée après l'arrivée ; un numéro qui ne peut pas être recopié ;
  J. les colis sans numéro associé ne changent pas ; les droits.

    python3 outils/essais-services/essai-suivis-associes.py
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
NOUVEAU = 'supabase-suivis-associes.sql'

YT, GOFO, COMMANDE = 'YT2632001001404730', 'GFUS01084459470467', 'TMSC26111503190730'


def q(v):
    return "'" + str(v).replace("'", "''") + "'"


def colis_de(db, client, suivi, description='Vêtements SHEIN'):
    return creer(db, ADMIN, {'client_id': client, 'description': description, 'poids_lb': 2, 'service': 'aerien',
                             'pays_destination': 'HT', 'destination': 'Pétion-Ville', 'lieu': 'Miami (Medley), FL',
                             'suivi_transporteur': suivi})['colis']


def ajouter(db, compte, colis, numero, transporteur='', type_='intermediaire', note=''):
    return jsonq(db, compte, "select public.ajouter_suivi_colis('%s', %s, %s, %s, %s);"
                 % (colis, q(numero), q(transporteur), q(type_), q(note)))


def erreur_ajout(db, compte, colis, numero, transporteur='', type_='intermediaire'):
    return db.erreur(compte, "select public.ajouter_suivi_colis('%s', %s, %s, %s, '');"
                     % (colis, q(numero), q(transporteur), q(type_)))


def suivis(db, compte, colis):
    return jsonq(db, compte, "select public.suivis_du_colis('%s');" % colis)


def actifs(db, colis):
    return un(db, "select coalesce(string_agg(numero || ':' || type || ':' || transporteur || ':' || source, ' ' "
                  "order by ajoute_le, numero), '') from colis_suivis where colis_id = '%s' and retire_le is null;" % colis)


def trouve(db, compte, ref):
    r = jsonq(db, compte, "select public.trouver_colis(%s);" % q(ref))
    return r['numero'] if r else None


def journal(db, action):
    sortie = un(db, "select coalesce((select json_build_object('auteur', auteur_id, 'entite_id', entite_id, "
                    "'avant', avant, 'apres', apres, 'motif', motif)::text from journal_audit where action = '%s' "
                    "order by id desc limit 1), 'null');" % action)
    return json.loads(sortie)


def main():
    db = S.Base()
    db.sql(S.DOUBLURES)

    print('A. Installation par-dessus une base en service')
    verifier('ce fichier suit supabase-compta-rapprochement.sql dans la chaîne officielle',
             CHAINE[CHAINE.index(NOUVEAU) - 1] if NOUVEAU in CHAINE else None,
             'supabase-compta-rapprochement.sql')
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
    # Une base en service : une pré-alerte reçue par son numéro, une en attente, un colis sans pré-alerte
    jsonq(db, MARIE, "select public.creer_prealerte(gen_random_uuid(), 'Nike', 'Chaussures', 'SWX000000000000303', null, 'aerien');")
    jsonq(db, MARIE, "select public.creer_prealerte(gen_random_uuid(), 'Temu', 'Écouteurs', 'TBA312345678901', null, 'aerien');")
    ancien = colis_de(db, MARIE, 'SWX000000000000303', 'Chaussures')
    autre = colis_de(db, JEAN, '1Z999AA10123456784', 'Montre')
    verifier('avant la migration : 2 pré-alertes dont une reçue, 2 colis',
             un(db, "select (select count(*) || ':' || count(*) filter (where statut = 'recu') from prealertes) "
                    "|| '|' || (select count(*) from colis);"), '2:1|2')
    AVANT_COLIS = "select md5(string_agg((to_jsonb(c) - 'numero_commande')::text, '|' order by c.id)) from colis c;"
    AVANT_PA = ("select md5(string_agg((to_jsonb(p) - 'numero_commande' - 'suivis_associes')::text, '|' order by p.id)) "
                "from prealertes p;")
    colis_avant, pa_avant = un(db, AVANT_COLIS), un(db, AVANT_PA)
    photo = M.empreintes(db, sauf=('colis', 'prealertes'))
    for _ in range(3):
        sortie = db.fichier(M.chemin(NOUVEAU))
    verifier('le fichier s\'installe trois fois de suite', 'oui', 'oui')
    verifier('contrôle : 1 table | 3 colonnes | 8 fonctions | 5 déclencheurs | fermées aux visiteurs | suivi public ouvert',
             [l for l in sortie.splitlines() if '|' in l][-1].replace(' ', ''), '1|3|8|5|f|t')
    verifier('les colis n\'ont pas changé (hors la nouvelle colonne, vide)', un(db, AVANT_COLIS), colis_avant)
    verifier('les pré-alertes non plus', un(db, AVANT_PA), pa_avant)
    verifier('les nouvelles colonnes sont vides partout',
             un(db, "select (select count(*) from colis where numero_commande <> '') + "
                    "(select count(*) from prealertes where numero_commande <> '' or suivis_associes <> '[]');"), '0')
    verifier('aucune autre table n\'a changé (hors la nouvelle, vide)',
             {k: v for k, v in M.empreintes(db, sauf=('colis', 'prealertes')).items() if k != 'colis_suivis'}, photo)
    verifier('aucun numéro associé à l\'installation', un(db, "select count(*) from colis_suivis;"), '0')

    print('\nB. Le cas réel : SHEIN, Yun Express puis GOFO')
    r = jsonq(db, MARIE, "select public.annoncer_achat(gen_random_uuid(), 'SHEIN', 'Robes', %s, 35, 'aerien', %s, %s::jsonb);"
              % (q(YT), q(COMMANDE), q(json.dumps([{'numero': 'gfus 0108 4459 470467', 'transporteur': 'GOFO',
                                                    'type': 'dernier_km'}]))))
    pa = r['id']
    verifier('la cliente annonce : numéro Yun Express, commande à part, numéro GOFO rangé',
             (r['suivi_transporteur'], r['numero_commande'], r['suivis_associes'], r['statut'], r['deja']),
             (YT, COMMANDE, [{'numero': GOFO, 'type': 'dernier_km', 'transporteur': 'GOFO'}], 'attente', False))
    n_colis = un(db, "select count(*) from colis;")
    c = colis_de(db, MARIE, GOFO)
    verifier('le colis arrive sous le numéro GOFO : sa pré-alerte passe à « reçue » toute seule',
             un(db, "select statut || ':' || (colis_id = '%s') from prealertes where id = '%s';" % (c['id'], pa)), 'recu:true')
    verifier('… le numéro Yun Express est recopié comme numéro initial, venu de la pré-alerte',
             actifs(db, c['id']), YT + ':initial::prealerte')
    verifier('… et la commande SHEIN, à part', un(db, "select numero_commande from colis where id = '%s';" % c['id']), COMMANDE)
    verifier('un seul colis de plus', int(un(db, "select count(*) from colis;")) - int(n_colis), 1)
    verifier('trouver_colis : par le numéro GOFO, par le Yun Express, par le numéro GoShip',
             (trouve(db, EMPLOYE, GOFO), trouve(db, EMPLOYE, YT.lower()), trouve(db, EMPLOYE, c['numero'])),
             (c['numero'], c['numero'], c['numero']))
    verifier('le numéro de commande n\'est PAS un numéro de suivi', trouve(db, EMPLOYE, COMMANDE), None)
    verifier('le poste de scan trouve le colis par le numéro Yun Express',
             jsonq(db, EMPLOYE, "select public.scanner_colis(%s);" % q(YT))['colis']['numero'], c['numero'])
    op = jsonq(db, EMPLOYE, "select public.scanner_operation(%s, 'COLIS_INSPECTE', 'Miami (Medley), FL', null, '{}', null, null, null);"
               % q(YT))
    verifier('… et y enregistre une opération (aucun nouveau colis)', (op['code'], op['fiche']['colis']['numero'],
             un(db, "select count(*) from colis;")), ('OK', c['numero'], str(int(n_colis) + 1)))
    rr = jsonq(db, EMPLOYE, "select public.recherche_rapide(%s, 8);" % q(YT))
    verifier('la recherche rapide le classe en réponse exacte',
             [(x['numero'], x['exact']) for x in rr['colis']], [(c['numero'], True)])
    verifier('le suivi public le trouve aussi (statut seulement)',
             sorted(jsonq(db, None, "select public.suivre_colis(%s);" % q(YT)).keys()),
             ['historique', 'maj_le', 'numero', 'pays_destination', 'service', 'statut'])
    lst = suivis(db, EMPLOYE, c['id'])
    verifier('la fiche : numéro principal, commande, numéro initial avec sa date et son origine',
             (lst['suivi_transporteur'], lst['numero_commande'],
              [(s['numero'], s['type'], s['source'], s['actif'], bool(s['ajoute_le'])) for s in lst['suivis']]),
             (GOFO, COMMANDE, [(YT, 'initial', 'prealerte', True, True)]))

    print('\nC. Ajouter un numéro')
    c2 = colis_de(db, JEAN, 'TBA999000111222', 'Livres')
    a = ajouter(db, EMPLOYE, c2['id'], 'cnxx 1234 5678', 'Cainiao', 'intermediaire', 'Vu sur le carton')
    verifier('l\'employée ajoute un numéro intermédiaire : rangé, avec transporteur, auteur et date',
             (a['deja'], a['suivi']['numero'], a['suivi']['transporteur'], a['suivi']['type'], a['suivi']['ajoute_par'],
              a['suivi']['note']),
             (False, 'CNXX12345678', 'Cainiao', 'intermediaire', 'Emma Employée', 'Vu sur le carton'))
    verifier('le même numéro, encore : rien de neuf', ajouter(db, EMPLOYE, c2['id'], 'CNXX12345678')['deja'], True)
    verifier('le numéro principal du colis : déjà là', ajouter(db, EMPLOYE, c2['id'], 'TBA999000111222'),
             {'suivi': None, 'deja': True, 'principal': True})
    verifier('un numéro porté par un autre colis (associé) : refusé',
             erreur_ajout(db, EMPLOYE, c2['id'], YT), 'TRACKING_ALREADY_LINKED')
    verifier('… ou principal d\'un autre colis : refusé', erreur_ajout(db, EMPLOYE, c2['id'], GOFO), 'TRACKING_ALREADY_LINKED')
    verifier('un numéro illisible', erreur_ajout(db, EMPLOYE, c2['id'], 'AB#12'), 'INVALID_TRACKING')
    verifier('un type inconnu', erreur_ajout(db, EMPLOYE, c2['id'], 'ZZ12345678', '', 'final'), 'INVALID_TRACKING_TYPE')
    verifier('un colis inconnu', erreur_ajout(db, EMPLOYE, '00000000-0000-0000-0000-000000000000', 'ZZ12345678'),
             'SHIPMENT_NOT_FOUND')
    verifier('la cliente ne l\'ajoute pas elle-même', erreur_ajout(db, JEAN, c2['id'], 'ZZ12345678'), 'PERMISSION_DENIED')
    verifier('un visiteur non plus', erreur_ajout(db, None, c2['id'], 'ZZ12345678'),
             'permission denied for function ajouter_suivi_colis')
    verifier('les refus n\'ont rien écrit', actifs(db, c2['id']), 'CNXX12345678:intermediaire:Cainiao:equipe')
    ctrl = jsonq(db, EMPLOYE, "select public.controler_suivi(%s, '%s');" % (q(YT), c2['id']))
    verifier('controler_suivi dit qui porte déjà un numéro (avant d\'ajouter)',
             (ctrl['lisible'], ctrl['colis']['numero'], ctrl['principal'], ctrl['colis']['client']['code'] is not None),
             (True, c['numero'], False, True))
    verifier('… un numéro libre', jsonq(db, EMPLOYE, "select public.controler_suivi('NEUF123456', null);")['colis'], None)
    verifier('… et le colis lui-même ne compte pas', jsonq(db, EMPLOYE, "select public.controler_suivi(%s, '%s');"
                                                           % (q(YT), c['id']))['colis'], None)

    print('\nD. Jamais un deuxième colis')
    n = un(db, "select count(*) from colis;")
    verifier('enregistrer un colis sous un numéro déjà associé à un autre : refusé',
             db.erreur(ADMIN, "select public.creer_colis(%s, null, true);" % S.colis(
                 {'client_id': MARIE, 'description': 'Doublon', 'poids_lb': 1, 'service': 'aerien', 'pays_destination': 'HT',
                  'destination': 'Pétion-Ville', 'lieu': 'Miami (Medley), FL', 'suivi_transporteur': YT})),
             'TRACKING_ALREADY_LINKED')
    verifier('… aucun colis créé', un(db, "select count(*) from colis;"), n)
    verifier('donner à un colis existant le numéro associé d\'un autre : refusé',
             db.erreur(ADMIN, "select public.modifier_colis('%s', %s::jsonb);" % (c2['id'], q(json.dumps({'suivi_transporteur': YT})))),
             'TRACKING_ALREADY_LINKED')

    print('\nE. Le numéro principal changé n\'est jamais perdu')
    jsonq(db, ADMIN, "select public.modifier_colis('%s', %s::jsonb);" % (c2['id'], q(json.dumps({'suivi_transporteur': 'CNXX12345678'}))))
    verifier('un numéro associé devient principal : il quitte la liste ; l\'ancien principal y entre comme initial',
             actifs(db, c2['id']), 'TBA999000111222:initial::ancien_principal')
    verifier('… le retrait de l\'associé promu est noté',
             un(db, "select motif_retrait from colis_suivis where colis_id = '%s' and numero = 'CNXX12345678';" % c2['id']),
             'Devenu le numéro principal du colis')
    verifier('le colis se retrouve toujours par ses deux numéros',
             (trouve(db, EMPLOYE, 'CNXX12345678'), trouve(db, EMPLOYE, 'TBA999000111222')), (c2['numero'], c2['numero']))

    print('\nF. Modifier, retirer : rien ne s\'efface')
    s_yt = suivis(db, EMPLOYE, c['id'])['suivis'][0]['id']
    m = jsonq(db, EMPLOYE, "select public.modifier_suivi_colis('%s', 'Yun Express', 'initial', 'Transporteur précisé');" % s_yt)
    verifier('l\'employée précise le transporteur : modifié, auteur et date',
             (m['deja'], m['suivi']['transporteur'], m['suivi']['modifie_par'], bool(m['suivi']['modifie_le'])),
             (False, 'Yun Express', 'Emma Employée', True))
    verifier('… la même chose encore : rien de neuf',
             jsonq(db, EMPLOYE, "select public.modifier_suivi_colis('%s', 'Yun Express', 'initial', '');" % s_yt)['deja'], True)
    verifier('un type inconnu est refusé',
             db.erreur(EMPLOYE, "select public.modifier_suivi_colis('%s', 'X', 'final', '');" % s_yt), 'INVALID_TRACKING_TYPE')
    s_cn = un(db, "select id from colis_suivis where numero = 'TBA999000111222';")
    verifier('retirer sans motif : refusé', db.erreur(EMPLOYE, "select public.retirer_suivi_colis('%s', 'non');" % s_cn),
             'REASON_REQUIRED')
    rt = jsonq(db, EMPLOYE, "select public.retirer_suivi_colis('%s', 'Faute de frappe à la réception');" % s_cn)
    verifier('retirer avec un motif : la ligne reste, marquée retirée', (rt['suivi']['actif'], rt['suivi']['retire_par'],
             rt['suivi']['motif_retrait']), (False, 'Emma Employée', 'Faute de frappe à la réception'))
    verifier('… le numéro retiré ne trouve plus le colis', trouve(db, EMPLOYE, 'TBA999000111222'), None)
    verifier('… mais la fiche le montre encore, après les actifs',
             [(s['numero'], s['actif']) for s in suivis(db, EMPLOYE, c2['id'])['suivis']],
             [('CNXX12345678', False), ('TBA999000111222', False)])
    verifier('un numéro retiré ne se modifie plus',
             db.erreur(EMPLOYE, "select public.modifier_suivi_colis('%s', 'X', 'initial', '');" % s_cn), 'RECORD_LOCKED')
    verifier('il peut revenir : une nouvelle ligne, l\'ancienne reste',
             (ajouter(db, EMPLOYE, c2['id'], 'TBA999000111222', 'Amazon', 'initial')['deja'],
              un(db, "select count(*) from colis_suivis where numero = 'TBA999000111222';")), (False, '2'))
    verifier('effacer une ligne, même depuis le SQL Editor : refusé',
             db.erreur('sql', "delete from colis_suivis where id = '%s';" % s_yt), 'RECORD_LOCKED')
    verifier('changer son numéro : refusé', db.erreur('sql', "update colis_suivis set numero = 'AUTRE1234' where id = '%s';" % s_yt),
             'RECORD_LOCKED')
    verifier('« dé-retirer » : refusé', db.erreur('sql', "update colis_suivis set retire_le = null where id = '%s';" % s_cn),
             'RECORD_LOCKED')
    verifier('la table est fermée aux comptes (on passe par les fonctions)',
             db.erreur(ADMIN, "select count(*) from colis_suivis;"), 'permission denied for table colis_suivis')

    print('\nG. Le journal')
    j = journal(db, 'colis.suivi.ajout')
    verifier('ajout : qui, quel colis, quoi', (j['auteur'], j['entite_id'], j['apres']['numero'], j['apres']['type']),
             (EMPLOYE, c2['id'], 'TBA999000111222', 'initial'))
    j = journal(db, 'colis.suivi.modification')
    verifier('modification : avant, après, motif', (j['avant']['transporteur'], j['apres']['transporteur'], j['motif']),
             ('', 'Yun Express', 'Transporteur précisé'))
    j = journal(db, 'colis.suivi.retrait')
    verifier('retrait : le numéro et le motif', (j['avant']['numero'], j['motif']), ('TBA999000111222', 'Faute de frappe à la réception'))
    verifier('la commande recopiée est journalisée comme une modification du colis',
             un(db, "select count(*) from journal_audit where action = 'colis.modification' and entite_id = '%s' "
                    "and apres ? 'numero_commande';" % c['id']), '1')
    verifier('l\'historique des modifications (administrateur) les montre',
             un(db, "select count(*) from journal_audit where action like 'colis.suivi.%';"), '7')

    print('\nH. La commande et les numéros d\'une pré-alerte')
    p2 = jsonq(db, JEAN, "select public.creer_prealerte(gen_random_uuid(), 'Amazon', 'Câble', 'TBA555666777888', null, 'aerien');")['id']
    rp = jsonq(db, JEAN, "select public.regler_suivis_prealerte('%s', ' 112-1234567-1234567 ', %s::jsonb, '');"
               % (p2, q(json.dumps([{'numero': 'tba555666777888'}, {'numero': 'UPS1Z00001', 'transporteur': 'UPS',
                                                                     'type': 'dernier_km'}, {'numero': 'ups1z00001'}]))))
    verifier('le client complète sa pré-alerte : commande nettoyée, sans le numéro principal ni doublon',
             (rp['numero_commande'], rp['suivis_associes']),
             ('112-1234567-1234567', [{'numero': 'UPS1Z00001', 'type': 'dernier_km', 'transporteur': 'UPS'}]))
    verifier('le journal garde avant et après', journal(db, 'prealerte.suivis')['apres']['numero_commande'], '112-1234567-1234567')
    verifier('une autre cliente : refusé',
             db.erreur(MARIE, "select public.regler_suivis_prealerte('%s', '', '[]'::jsonb, '');" % p2), 'PERMISSION_DENIED')
    verifier('l\'équipe peut le faire (shipments.edit)',
             jsonq(db, EMPLOYE, "select public.regler_suivis_prealerte('%s', '112-1234567-1234567', %s::jsonb, 'Ajout au téléphone');"
                   % (p2, q(json.dumps([{'numero': 'UPS1Z00001', 'transporteur': 'UPS', 'type': 'dernier_km'},
                                        {'numero': 'USPS9400100000', 'type': 'intermediaire'}]))))['deja'], False)
    verifier('commande égale au numéro de suivi : refusé',
             db.erreur(JEAN, "select public.regler_suivis_prealerte('%s', 'tba555666777888', '[]'::jsonb, '');" % p2),
             'ORDER_NUMBER_IS_TRACKING')
    verifier('commande égale à un autre numéro annoncé : refusé',
             db.erreur(JEAN, "select public.regler_suivis_prealerte('%s', 'UPS1Z00001', %s::jsonb, '');"
                       % (p2, q(json.dumps([{'numero': 'UPS1Z00001'}])))), 'ORDER_NUMBER_IS_TRACKING')
    verifier('six numéros : refusé', db.erreur(JEAN, "select public.regler_suivis_prealerte('%s', '', %s::jsonb, '');"
                                              % (p2, q(json.dumps([{'numero': 'NUM00000%d' % i} for i in range(6)])))),
             'TOO_MANY_TRACKINGS')
    verifier('un numéro illisible : refusé', db.erreur(JEAN, "select public.regler_suivis_prealerte('%s', '', %s::jsonb, '');"
                                                       % (p2, q(json.dumps([{'numero': 'A#1'}])))), 'INVALID_TRACKING')
    verifier('une pré-alerte reçue ne se complète plus',
             db.erreur(MARIE, "select public.regler_suivis_prealerte('%s', 'X', '[]'::jsonb, '');" % pa), 'PREALERT_NOT_PENDING')
    verifier('le client n\'écrit pas ces colonnes en direct',
             db.erreur(JEAN, "update prealertes set numero_commande = 'X' where id = '%s';" % p2),
             'permission denied for table prealertes')
    verifier('les refus n\'ont créé aucune pré-alerte de plus',
             un(db, "select count(*) from prealertes where client_id = '%s';" % JEAN), '1')
    # Le colis arrive sous le numéro UPS, celui du dernier kilomètre
    cj = colis_de(db, JEAN, 'UPS1Z00001', 'Câble')
    verifier('reçu sous un numéro annoncé « en plus » : la pré-alerte passe à « reçue »',
             un(db, "select statut from prealertes where id = '%s';" % p2), 'recu')
    verifier('… ses autres numéros sont recopiés (le principal de la pré-alerte comme initial)',
             actifs(db, cj['id']), 'TBA555666777888:initial::prealerte USPS9400100000:intermediaire::prealerte')
    verifier('… avec la commande', un(db, "select numero_commande from colis where id = '%s';" % cj['id']), '112-1234567-1234567')

    print('\nI. Pré-alerte annoncée après l\'arrivée ; numéro qui ne peut pas être recopié')
    verifier('un numéro principal trop court reste refusé à la création, comme avant',
             db.erreur(MARIE, "select public.annoncer_achat(gen_random_uuid(), 'SHEIN', 'Robes', 'YT999', null, 'aerien', '', '[]'::jsonb);"),
             'INVALID_TRACKING')
    p4 = jsonq(db, MARIE, "select public.annoncer_achat(gen_random_uuid(), 'Shein', 'Robe annoncée en retard', '', null, 'aerien', '', %s::jsonb);"
               % q(json.dumps([{'numero': GOFO, 'transporteur': 'GOFO', 'type': 'dernier_km'}])))
    verifier('le colis est déjà là sous ce numéro : la pré-alerte annoncée après passe à « reçue »',
             un(db, "select statut || ':' || (colis_id = '%s') from prealertes where id = '%s';" % (c['id'], p4['id'])), 'recu:true')
    # Une pré-alerte de Marie annonce un numéro qui est celui d'un colis de Jean
    p5 = jsonq(db, MARIE, "select public.annoncer_achat(gen_random_uuid(), 'Temu', 'Lampe', 'TEMU00012345', null, 'aerien', '', %s::jsonb);"
               % q(json.dumps([{'numero': 'USPS9400100000'}])))['id']
    cm = colis_de(db, MARIE, 'TEMU00012345', 'Lampe')
    verifier('à l\'arrivée : la pré-alerte est reçue, mais le numéro d\'un autre colis n\'est pas déplacé',
             (un(db, "select statut from prealertes where id = '%s';" % p5), actifs(db, cm['id']),
              un(db, "select colis_id = '%s' from colis_suivis where numero = 'USPS9400100000' and retire_le is null;" % cj['id'])),
             ('recu', '', 't'))
    verifier('… et le journal le dit', journal(db, 'prealerte.suivi_non_recopie')['apres']['numero'], 'USPS9400100000')

    print('\nJ. Les colis d\'avant ; les droits')
    la = suivis(db, EMPLOYE, ancien['id'])
    verifier('un colis d\'avant : aucun numéro associé, aucune commande', (la['suivis'], la['numero_commande']), ([], ''))
    verifier('sa pré-alerte reçue n\'a pas bougé',
             un(db, "select count(*) from prealertes where suivi_transporteur = 'SWX000000000000303' and statut = 'recu';"), '1')
    verifier('trouver_colis par son numéro, comme avant', trouve(db, EMPLOYE, 'SWX000000000000303'), ancien['numero'])
    verifier('le gérant lit les numéros', len(suivis(db, GERANT, c['id'])['suivis']), 1)
    verifier('un client ne lit pas ceux de l\'équipe',
             db.erreur(MARIE, "select public.suivis_du_colis('%s');" % c['id']), 'PERMISSION_DENIED')
    verifier('… ni controler_suivi', db.erreur(MARIE, "select public.controler_suivi('X1234567', null);"), 'PERMISSION_DENIED')
    verifier('un visiteur : rien', db.erreur(None, "select public.suivis_du_colis('%s');" % c['id']),
             'permission denied for function suivis_du_colis')
    verifier('la commande du colis se règle (équipe) et se vide',
             (jsonq(db, EMPLOYE, "select public.regler_commande_colis('%s', ' 999 ');" % c2['id'])['numero_commande'],
              jsonq(db, EMPLOYE, "select public.regler_commande_colis('%s', '');" % c2['id'])['numero_commande']), ('999', ''))
    verifier('… pas par un client', db.erreur(JEAN, "select public.regler_commande_colis('%s', 'X');" % c2['id']),
             'PERMISSION_DENIED')
    verifier('les aides internes ne sont ouvertes à personne',
             db.erreur(ADMIN, "select public.colis_suivi_ajouter_interne('%s', 'X12345', '', 'initial', '', 'equipe');" % c2['id']),
             'permission denied for function colis_suivi_ajouter_interne')
    verifier('supprimer un colis emporte ses numéros (cascade, sans refus)',
             (db.erreur('sql', "delete from colis where id = '%s';" % cm['id']),
              un(db, "select count(*) from colis_suivis where colis_id = '%s';" % cm['id'])), ('aucune', '0'))
    verifier('l\'index des numéros associés sert à la recherche',
             'colis_suivis_numero_actif_idx' in db.sql("explain select colis_id from colis_suivis where retire_le is null "
                                                       "and numero = 'X';"), True)

    print('\n%d vérifications, %d réussies.' % (len(S.RESULTATS), sum(S.RESULTATS)))
    sys.exit(0 if all(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
