#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Banc des documents publiés par la page « Informations légales ».

    python3 outils/documents-legaux/essai-documents-legaux.py
    python3 outils/documents-legaux/essai-documents-legaux.py --originaux DOSSIER
    python3 outils/documents-legaux/essai-documents-legaux.py --interdits FICHIER

Sans argument (ce que lance essais.yml) : chaque copie publiée de
assets/documents/legal/ n'a qu'une révision, ni pièce jointe, ni signature, ni lien,
ni script, ni formulaire, des métadonnées neutres ; son texte porte les références
que la page annonce et aucune des traces retirées au nettoyage qui sont déjà publiques
ailleurs (l'ancienne adresse e-mail, la lettre d'envoi de l'ONAPI, l'adresse de l'acte
sur dgii.gov.do) ; le dossier ne contient que ces trois fichiers ; les pages du site
ne mènent à aucun autre document de ce dossier.

Avec --interdits FICHIER (un texte par ligne, gardé HORS du dépôt, qui est public) :
les données caviardées qui ne doivent paraître nulle part, pas même dans ce banc
(le capital social…), sont cherchées de la même façon dans chaque copie. Une empreinte
ne les cacherait pas : un texte aussi court se retrouve par force brute.

Avec --originaux (le dossier des PDF caviardés fournis par le propriétaire, qui ne
sont jamais dans le dépôt) : chaque page publiée est rendue et comparée, pixel par
pixel, à la page fournie, et son texte au texte fourni : le nettoyage n'a rien
changé de ce qui se voit. Le banc vérifie aussi qu'aucun fichier du dépôt n'est
une copie d'un fichier fourni (leurs révisions cachées partiraient en ligne).
Il faut pdftoppm et pdftotext (poppler) pour ce mode.
"""
import glob
import hashlib
import os
import re
import subprocess
import sys
import tempfile
import zlib

from pypdf import PdfReader

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.normpath(os.path.join(ICI, '..', '..'))
DOSSIER = os.path.join(RACINE, 'assets', 'documents', 'legal')

# fichier publié : (mot-clé du fichier fourni, pages, textes attendus, textes interdits)
DOCUMENTS = {
    'goship-express-certificado-rnc-dgii.pdf': (
        'DGII', 1,
        ['1-33-79976-6', 'GOSHIP EXPRESS SRL', 'REGISTRO NACIONAL DE CONTRIBUYENTES', '939718', '207810'],
        ['ActaIncorporacion', 'ida=', 'OFV/Consultas']),
    'goship-express-certificado-nombre-comercial-onapi.pdf': (
        'ONAPI', 1,
        ['939718', 'GOSHIP EXPRESS', 'CERTIFICADO DE REGISTRO DE NOMBRE COMERCIAL'],
        ['Cortésmente', 'Próceres', 'Content Credentials', 'c2pa']),
    'goship-express-certificado-registro-mercantil.pdf': (
        'REGISTRO_MERCANTIL', 4,
        ['207810PSD', 'GOSHIP EXPRESS S.R.L.', 'REGISTRO MERCANTIL', '939718'],
        ['goshipexpressllc']),
}
# Ce qu'aucune copie publiée ne doit contenir, même hors des pages
MARQUES_INTERDITES = [rb'/ByteRange', rb'/EmbeddedFile', rb'/JavaScript', rb'/JS\b', rb'/OpenAction',
                      rb'/AcroForm', rb'/URI', rb'/Launch', rb'/StructTreeRoot', rb'/Type\s*/Sig\b',
                      rb'/FT\s*/Sig', rb'/AF\b', rb'/XFA']
echecs = []


def verifier(cond, nom):
    print(('ok    ' if cond else 'ÉCHEC ') + nom)
    if not cond:
        echecs.append(nom)


def flux_decompresses(brut):
    """Le fichier, plus le contenu décompressé de chacun de ses flux : une donnée
    cachée dans un objet orphelin ou compressé ne passe pas inaperçue."""
    morceaux = [brut]
    for m in re.finditer(rb'stream\r?\n', brut):
        fin = brut.find(b'endstream', m.end())
        if fin < 0:
            continue
        try:
            morceaux.append(zlib.decompressobj().decompress(brut[m.end():fin]))
        except zlib.error:
            pass
    return b'\n'.join(morceaux)


def texte_pypdf(chemin):
    return '\n'.join(p.extract_text() or '' for p in PdfReader(chemin).pages)


def controler_copies(en_plus=()):
    presents = sorted(os.path.basename(p) for p in glob.glob(os.path.join(DOSSIER, '*')))
    verifier(presents == sorted(DOCUMENTS), 'le dossier public ne contient que les trois copies : %s' % presents)
    for nom, (_, pages, attendus, interdits) in DOCUMENTS.items():
        chemin = os.path.join(DOSSIER, nom)
        if not os.path.exists(chemin):
            verifier(False, f'{nom} présent')
            continue
        brut = open(chemin, 'rb').read()
        tout = flux_decompresses(brut)
        verifier(brut.startswith(b'%PDF-'), f'{nom} : un PDF')
        verifier(len(re.findall(rb'%%EOF', brut)) == 1 and len(re.findall(rb'startxref', brut)) == 1,
                 f'{nom} : une seule révision (aucune version précédente cachée)')
        for marque in MARQUES_INTERDITES:
            verifier(not re.search(marque, tout), f'{nom} : pas de {marque.decode()}')
        lecteur = PdfReader(chemin)
        verifier(len(lecteur.pages) == pages, f'{nom} : {pages} page(s)')
        infos = dict(lecteur.metadata or {})
        verifier(set(infos) <= {'/Title', '/Author', '/Subject', '/Producer'},
                 f'{nom} : métadonnées neutres ({sorted(infos)})')
        verifier('copia pública redactada' in str(infos.get('/Title', '')),
                 f'{nom} : le titre dit « copia pública redactada »')
        verifier(str(infos.get('/Author', '')) == 'GOSHIP EXPRESS SRL', f'{nom} : auteur GOSHIP EXPRESS SRL')
        texte = texte_pypdf(chemin)
        for t in attendus:
            verifier(t in texte, f'{nom} : porte « {t} »')
        for t in interdits:
            verifier(t.lower() not in texte.lower() and t.encode('utf-8').lower() not in tout.lower(),
                     f'{nom} : ne contient pas « {t} »')
        # Les textes du fichier --interdits ne s'écrivent jamais dans la sortie
        for i, t in enumerate(en_plus, 1):
            verifier(t.lower() not in texte.lower() and t.encode('utf-8').lower() not in tout.lower(),
                     f'{nom} : ne contient pas le texte interdit n° {i} (--interdits)')


def controler_pages():
    """Les pages du site ne mènent qu'aux trois copies : jamais à un autre fichier de ce dossier."""
    pages = [p for p in glob.glob(os.path.join(RACINE, '**', '*.html'), recursive=True)
             if '/outils/' not in p and '/bureau/' not in p and '/node_modules/' not in p]
    liens = set()
    for p in pages:
        for lien in re.findall(r'(?:href|src)="([^"]*documents/legal/[^"#?]*)', open(p, encoding='utf-8').read()):
            liens.add(os.path.basename(lien))
    verifier(liens == set(DOCUMENTS), 'les pages mènent aux trois copies, et à elles seules : %s' % sorted(liens))


def rendre(chemin, dossier, prefixe):
    subprocess.run(['pdftoppm', '-r', '72', chemin, os.path.join(dossier, prefixe)], check=True)
    return sorted(glob.glob(os.path.join(dossier, prefixe + '*.ppm')))


def controler_originaux(dossier_originaux):
    fournis = sorted(glob.glob(os.path.join(dossier_originaux, '*.pdf')))
    empreintes = {hashlib.sha256(open(f, 'rb').read()).hexdigest() for f in fournis}
    dans_le_depot = []
    for racine, dossiers, fichiers in os.walk(RACINE):
        dossiers[:] = [d for d in dossiers if d not in ('.git', 'node_modules')]
        for f in fichiers:
            if f.lower().endswith('.pdf'):
                chemin = os.path.join(racine, f)
                if hashlib.sha256(open(chemin, 'rb').read()).hexdigest() in empreintes:
                    dans_le_depot.append(chemin)
    verifier(not dans_le_depot, 'aucun fichier fourni (avec ses révisions cachées) dans le dépôt : %s' % dans_le_depot)
    from PIL import Image, ImageChops
    with tempfile.TemporaryDirectory() as tmp:
        for nom, (cle, _, _, _) in DOCUMENTS.items():
            source = [f for f in fournis if cle in os.path.basename(f)]
            if len(source) != 1:
                verifier(False, f'{nom} : un seul fichier fourni contient « {cle} »')
                continue
            avant = rendre(source[0], tmp, 'avant-' + cle)
            apres = rendre(os.path.join(DOSSIER, nom), tmp, 'apres-' + cle)
            verifier(len(avant) == len(apres), f'{nom} : même nombre de pages que le fichier fourni')
            for n, (a, b) in enumerate(zip(avant, apres), 1):
                ia, ib = Image.open(a).convert('RGB'), Image.open(b).convert('RGB')
                pareil = ia.size == ib.size and ImageChops.difference(ia, ib).getbbox() is None
                verifier(pareil, f'{nom} : page {n} identique au pixel près au fichier fourni')
            ta = subprocess.run(['pdftotext', '-layout', source[0], '-'], capture_output=True, text=True).stdout
            tb = subprocess.run(['pdftotext', '-layout', os.path.join(DOSSIER, nom), '-'],
                                capture_output=True, text=True).stdout
            verifier(ta == tb, f'{nom} : même texte que le fichier fourni')


def main():
    en_plus = []
    if '--interdits' in sys.argv:
        with open(sys.argv[sys.argv.index('--interdits') + 1], encoding='utf-8') as f:
            en_plus = [l.strip() for l in f if l.strip()]
    controler_copies(en_plus)
    controler_pages()
    if '--originaux' in sys.argv:
        controler_originaux(sys.argv[sys.argv.index('--originaux') + 1])
    print()
    print('%d échec(s)' % len(echecs) if echecs else 'Tout est bon.')
    sys.exit(1 if echecs else 0)


if __name__ == '__main__':
    main()
