#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Prépare, pour la page « Informations légales », la copie publiable d'un certificat
déjà caviardé par le propriétaire.

Pourquoi ce script existe (contrôle du 07/12/2026) : les trois PDF caviardés fournis
gardaient, sous la page visible, leurs révisions précédentes (mises à jour
incrémentales). N'importe quel lecteur de PDF pouvait les rouvrir : on y lisait le
capital social, l'ancienne adresse e-mail, la lettre d'envoi de l'ONAPI que le
propriétaire avait retirée, et le titre du PDF de la DGII portait l'adresse de l'acte
sur dgii.gov.do. Le caviardage visible était bon ; le fichier, lui, ne l'était pas.

Ce que fait le script, et rien d'autre :
- il récrit le fichier en une seule révision, avec les seuls objets que les pages
  visibles utilisent : les révisions précédentes et les objets orphelins disparaissent ;
- il remplace les métadonnées (titre, auteur, sujet) par des valeurs neutres,
  données en argument ;
- il retire les pièces jointes (manifeste « Content Credentials ») et l'arbre de
  balisage, qui décrivaient le fichier d'avant et ne correspondent plus à celui-ci ;
- il remplace la signature numérique du registre du commerce, que le caviardage a
  rendue invalide, par son seul dessin : la mention « Digitally signed by… » reste
  à sa place, au pixel près, mais aucun lecteur n'annonce plus une signature cassée
  ni ne propose de « voir la version signée ».

Il ne touche à aucun texte, aucune image, aucun caviardage, ni à l'ordre des pages :
essai-documents-legaux.py compare le rendu de chaque page avant et après, pixel par
pixel, et le texte extrait. Les fichiers fournis ne sont jamais copiés dans le dépôt
(il est public) : seules les copies produites ici le sont.

Usage :
    python3 outils/documents-legaux/nettoyer_pdf.py SOURCE.pdf SORTIE.pdf \\
        --titre "…" --sujet "…" [--langue es-DO]
"""
import argparse
import hashlib
import sys

from pypdf import PdfReader, PdfWriter
from pypdf.generic import (ArrayObject, ByteStringObject, DecodedStreamObject, DictionaryObject, NameObject,
                           TextStringObject)

AUTEUR = 'GOSHIP EXPRESS SRL'
NOM_FIRME = '/GsFirmaVisible'


def dessins_de_signature(page):
    """Les signatures (widgets /Sig) de la page : leur dessin et leur position.

    Ne garde que le cas rencontré ici, celui qu'on sait reproduire exactement :
    un dessin dont la matrice est l'identité et dont la boîte a la taille du
    rectangle. Tout autre cas arrête le script plutôt que de déplacer un dessin."""
    dessins = []
    for ref in page.get('/Annots') or []:
        annot = ref.get_object()
        if annot.get('/FT') != '/Sig':
            sys.exit('annotation inattendue (%s) : à examiner avant de publier' % annot.get('/Subtype'))
        flags = int(annot.get('/F', 0))
        if flags & 2 or not flags & 4:  # cachée, ou absente à l'impression : ne se voyait pas
            continue
        apparence = annot['/AP']['/N']
        forme = apparence.get_object()
        matrice = [float(x) for x in forme.get('/Matrix', [1, 0, 0, 1, 0, 0])]
        boite = [float(x) for x in forme['/BBox']]
        rect = [float(x) for x in annot['/Rect']]
        largeur, hauteur = rect[2] - rect[0], rect[3] - rect[1]
        if matrice != [1, 0, 0, 1, 0, 0] or abs((boite[2] - boite[0]) - largeur) > 0.01 \
                or abs((boite[3] - boite[1]) - hauteur) > 0.01:
            sys.exit('dessin de signature de forme inattendue : à examiner avant de publier')
        dessins.append((apparence, rect[0] - boite[0], rect[1] - boite[1]))
    return dessins


def nettoyer(source, sortie, titre, sujet, langue):
    lecteur = PdfReader(source)
    ecrivain = PdfWriter()
    for page in lecteur.pages:
        dessins = dessins_de_signature(page)
        # Retirés avant la copie : ainsi la valeur de la signature (/V) et les
        # renvois au balisage ne sont jamais recopiés dans le nouveau fichier.
        for cle in ('/Annots', '/StructParents', '/Metadata', '/PieceInfo'):
            if cle in page:
                del page[cle]
        if dessins:
            ressources = page['/Resources'].get_object()
            if '/XObject' not in ressources:
                ressources[NameObject('/XObject')] = DictionaryObject()
            xobjets = ressources['/XObject'].get_object()
            for n, (apparence, _, _) in enumerate(dessins):
                xobjets[NameObject(f'{NOM_FIRME}{n}')] = apparence
        copie = ecrivain.add_page(page)
        if dessins:
            # Le contenu d'origine entre q … Q (son état graphique ne déborde pas),
            # puis chaque dessin de signature à l'endroit exact de son rectangle.
            contenu = copie.get_contents().get_data()
            ajout = b''.join(b'q 1 0 0 1 %s %s cm %s Do Q\n' % (
                ('%g' % x).encode(), ('%g' % y).encode(), f'{NOM_FIRME}{n}'.encode())
                for n, (_, x, y) in enumerate(dessins))
            flux = DecodedStreamObject()
            flux.set_data(b'q\n' + contenu + b'\nQ\n' + ajout)
            copie[NameObject('/Contents')] = ecrivain._add_object(flux)
            copie.compress_content_streams()
    racine = ecrivain._root_object
    racine[NameObject('/Lang')] = TextStringObject(langue)
    ecrivain.add_metadata({'/Title': titre, '/Author': AUTEUR, '/Subject': sujet})
    # Pas de date ni de logiciel d'origine dans les métadonnées
    infos = ecrivain._info.get_object() if ecrivain._info is not None else None
    if infos is not None:
        for cle in ('/CreationDate', '/ModDate', '/Creator'):
            if cle in infos:
                del infos[cle]
    # Un identifiant fixe, tiré du titre : relancer le script rend le même fichier
    empreinte = hashlib.md5(titre.encode('utf-8')).digest()
    ecrivain._ID = ArrayObject([ByteStringObject(empreinte), ByteStringObject(empreinte)])
    with open(sortie, 'wb') as f:
        ecrivain.write(f)


def main():
    p = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    p.add_argument('source')
    p.add_argument('sortie')
    p.add_argument('--titre', required=True)
    p.add_argument('--sujet', required=True)
    p.add_argument('--langue', default='es-DO')
    a = p.parse_args()
    nettoyer(a.source, a.sortie, a.titre, a.sujet, a.langue)
    print(a.sortie)


if __name__ == '__main__':
    main()
