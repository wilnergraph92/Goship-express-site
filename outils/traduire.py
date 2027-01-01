#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Génère les versions anglaise, espagnole et créole du site Goship Express.

Les pages françaises, à la racine du site, font référence. Chaque texte y est
recherché dans les dictionnaires outils/traductions/<langue>.json (clé : texte
français, valeur : traduction), puis les pages traduites sont écrites dans les
dossiers en/, es/ et ht/. Le sélecteur de langue de chaque page (françaises
comprises) est régénéré au passage.

Dans les textes, les repères {1}…{/1} entourent une mise en forme (gras, lien,
couleur) et {br} marque un retour à la ligne : une traduction doit reprendre
exactement les mêmes repères.

Usage :
    python3 outils/traduire.py               génère les pages traduites (et les
                                             textes du tableau de bord)
    python3 outils/traduire.py --manquants   liste les textes sans traduction
"""
import glob
import hashlib
import html
import json
import os
import re
import sys
from collections import Counter
from datetime import date

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOSSIER_TRAD = os.path.join(RACINE, 'outils', 'traductions')


def adresse_du_site():
    """Adresse publique du site : le réglage siteUrl de assets/js/config.js.

    Une seule source, la même que celle des e-mails et des QR codes : changer de
    domaine ne demande qu'une ligne. Vide (site pas encore en ligne) : ni balises
    canonical / hreflang, ni sitemap.xml.
    """
    try:
        with open(os.path.join(RACINE, 'assets', 'js', 'config.js'), encoding='utf-8') as f:
            m = re.search(r"siteUrl:\s*'([^']*)'", f.read())
        return m.group(1).strip().rstrip('/') if m else ''
    except OSError:
        return ''


SITE_URL = adresse_du_site()

LANGUES = {
    'fr': {'dossier': '', 'nom': 'Français', 'drapeau': 'fr', 'libelle': 'Langue',
           'aria': 'Langue : Français', 'locale': 'fr_FR'},
    'en': {'dossier': 'en', 'nom': 'English', 'drapeau': 'gb', 'libelle': 'Language',
           'aria': 'Language: English', 'locale': 'en_US'},
    'es': {'dossier': 'es', 'nom': 'Español', 'drapeau': 'es', 'libelle': 'Idioma',
           'aria': 'Idioma: Español', 'locale': 'es_DO'},
    'ht': {'dossier': 'ht', 'nom': 'Kreyòl', 'drapeau': 'ht', 'libelle': 'Lang',
           'aria': 'Lang: Kreyòl ayisyen', 'locale': 'ht_HT'},
}
ORDRE_MENU = ['en', 'es', 'fr', 'ht']
TRADUITES = ['en', 'es', 'ht']
# Pages françaises non traduites : la page 404 (traitée à part) et le tableau
# de bord de l'équipe.
NON_TRADUITES = {'404.html', 'admin.html'}

# --------------------------------------------------------------------------
# Découpage HTML
# --------------------------------------------------------------------------
TOKEN_RE = re.compile(r'<!--.*?-->|<script\b.*?</script\s*>|<style\b.*?</style\s*>|<[^>]*>|[^<]+', re.S | re.I)
TAGNAME_RE = re.compile(r'<\s*(/?)\s*([a-zA-Z][a-zA-Z0-9-]*)')
VIDES = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
EN_LIGNE = {'a', 'abbr', 'b', 'br', 'cite', 'code', 'em', 'i', 'mark', 'q', 's', 'small', 'span',
            'strong', 'sub', 'sup', 'time', 'u'}
LETTRE = re.compile(r'[^\W\d_]')
REPERE = re.compile(r'\{(/?\d+|br)\}')
ESPACES = ' \t\r\n'
ATTRS_TRADUITS = ('alt', 'placeholder', 'aria-label', 'title')
META_TRADUITES = ('description', 'og:title', 'og:description', 'twitter:title', 'twitter:description')


def decouper(src):
    jetons = []
    for m in TOKEN_RE.finditer(src):
        brut = m.group(0)
        if brut.startswith('<!--'):
            jetons.append(('commentaire', brut, None))
        elif brut[:7].lower() == '<script':
            jetons.append(('script', brut, 'script'))
        elif brut[:6].lower() == '<style':
            jetons.append(('style', brut, 'style'))
        elif brut.startswith(('<!', '<?')):
            jetons.append(('autre', brut, None))
        elif brut.startswith('<'):
            t = TAGNAME_RE.match(brut)
            nom = t.group(2).lower()
            if t.group(1):
                jetons.append(('fin', brut, nom))
            elif nom in VIDES or brut.endswith('/>'):
                jetons.append(('vide', brut, nom))
            else:
                jetons.append(('debut', brut, nom))
        else:
            jetons.append(('texte', brut, None))
    if ''.join(j[1] for j in jetons) != src:
        raise ValueError('découpage HTML incomplet')
    return jetons


def apparier(jetons):
    """Associe chaque balise ouvrante à sa balise fermante (et inversement)."""
    fin_de, debut_de, pile = {}, {}, []
    for i, (genre, _, nom) in enumerate(jetons):
        if genre == 'debut':
            pile.append(i)
        elif genre == 'fin':
            while pile:
                j = pile.pop()
                if jetons[j][2] == nom:
                    fin_de[j], debut_de[i] = i, j
                    break
    return fin_de, debut_de


def zones_ignorees(jetons, fin_de):
    """Jetons à ne pas traduire : translate="no", sélecteur de langue, scripts."""
    ignore = [False] * len(jetons)
    i = 0
    while i < len(jetons):
        genre, brut, _ = jetons[i]
        if genre == 'debut' and re.search(r'\stranslate="no"', brut) and i in fin_de:
            for k in range(i, fin_de[i] + 1):
                ignore[k] = True
            i = fin_de[i] + 1
            continue
        if genre == 'commentaire' and brut.startswith('<!--langues:'):
            k = i
            while k < len(jetons) and jetons[k][1] != '<!--/langues-->':
                ignore[k] = True
                k += 1
            i = k + 1
            continue
        if genre in ('script', 'style'):
            ignore[i] = True
        i += 1
    return ignore


def texte_de(jetons, indices):
    return html.unescape(''.join(jetons[i][1] for i in indices if jetons[i][0] == 'texte'))


def segments(jetons, fin_de, debut_de, ignore):
    """Repère les segments traduisibles : texte + balises en ligne équilibrées."""
    resultats, courant = [], []

    def vider():
        if courant:
            resultats.extend(scinder(list(courant)))
        courant.clear()

    def scinder(seg):
        dedans = set(seg)
        # une balise ouverte dans le segment mais fermée après est une frontière
        coupures = {i for i in seg if jetons[i][0] == 'debut' and fin_de.get(i) not in dedans}
        morceaux, m = [], []
        for i in seg:
            if i in coupures:
                morceaux.append(m)
                m = []
            else:
                m.append(i)
        morceaux.append(m)
        out = []
        for m in morceaux:
            out.extend(affiner(m))
        return out

    def affiner(seg):
        seg = rogner(seg)
        if not seg or not LETTRE.search(texte_de(jetons, seg)):
            return []
        # Pas de texte au premier niveau : chaque élément devient son propre segment
        niveau, texte_haut, elements, debut = 0, False, [], None
        for i in seg:
            genre = jetons[i][0]
            if genre == 'debut':
                if niveau == 0:
                    debut = i
                niveau += 1
            elif genre == 'fin':
                niveau -= 1
                if niveau == 0:
                    elements.append(seg[seg.index(debut):seg.index(i) + 1])
            elif genre == 'texte' and niveau == 0 and jetons[i][1].strip(ESPACES):
                texte_haut = True
        if not texte_haut and len(elements) > 1:
            out = []
            for e in elements:
                out.extend(affiner(e))
            return out
        return [seg]

    def rogner(seg):
        change = True
        while change and seg:
            change = False
            g0, gN = jetons[seg[0]][0], jetons[seg[-1]][0]
            if g0 == 'texte' and not jetons[seg[0]][1].strip(ESPACES):
                seg, change = seg[1:], True
            elif gN == 'texte' and not jetons[seg[-1]][1].strip(ESPACES):
                seg, change = seg[:-1], True
            elif g0 == 'vide':
                seg, change = seg[1:], True
            elif gN == 'vide':
                seg, change = seg[:-1], True
            elif g0 == 'debut' and fin_de.get(seg[0]) not in seg:
                seg, change = seg[1:], True
            elif gN == 'fin' and debut_de.get(seg[-1]) not in seg:
                seg, change = seg[:-1], True
            elif g0 == 'debut' and fin_de.get(seg[0]) == seg[-1]:
                seg, change = seg[1:-1], True
            elif g0 == 'debut' and not LETTRE.search(texte_de(jetons, seg[:seg.index(fin_de[seg[0]]) + 1])):
                seg, change = seg[seg.index(fin_de[seg[0]]) + 1:], True
            elif gN == 'fin' and not LETTRE.search(texte_de(jetons, seg[seg.index(debut_de[seg[-1]]):])):
                seg, change = seg[:seg.index(debut_de[seg[-1]])], True
        return seg

    for i, (genre, _, nom) in enumerate(jetons):
        if ignore[i]:
            vider()
        elif genre == 'texte':
            courant.append(i)
        elif genre in ('debut', 'vide') and nom in EN_LIGNE:
            courant.append(i)
        elif genre == 'fin' and nom in EN_LIGNE and debut_de.get(i) in courant:
            courant.append(i)
        else:
            vider()
    vider()
    return resultats


def construire(jetons, seg, debut_de, bruts=None):
    """Texte du segment avec ses repères, et correspondance repère -> balise.

    bruts : balises déjà traduites (attributs), utilisées à la place des originales."""
    bruts = bruts or [j[1] for j in jetons]
    parties, numeros, balises, n = [], {}, {}, 0
    for i in seg:
        genre, brut, nom = jetons[i]
        if genre == 'texte':
            parties.append(html.unescape(brut))
        elif genre == 'vide':
            parties.append('{br}')
            balises.setdefault('{br}', bruts[i])
        elif genre == 'debut':
            n += 1
            numeros[i] = n
            parties.append('{%d}' % n)
            balises['{%d}' % n] = bruts[i]
        elif debut_de.get(i) in numeros:
            r = '{/%d}' % numeros[debut_de[i]]
            parties.append(r)
            balises[r] = bruts[i]
    cle = re.sub(r'[ \t\r\n]+', ' ', ''.join(parties)).strip(ESPACES)
    premier, dernier = jetons[seg[0]][1], jetons[seg[-1]][1]
    avant = premier[:len(premier) - len(premier.lstrip(ESPACES))] if jetons[seg[0]][0] == 'texte' else ''
    apres = dernier[len(dernier.rstrip(ESPACES)):] if jetons[seg[-1]][0] == 'texte' else ''
    return cle, balises, avant, apres


def reperes_valides(cle, traduction):
    if Counter(REPERE.findall(cle)) != Counter(REPERE.findall(traduction)):
        return False
    ouverts = []
    for r in REPERE.findall(traduction):
        if r == 'br':
            continue
        if r.startswith('/'):
            if not ouverts or ouverts.pop() != r[1:]:
                return False
        else:
            ouverts.append(r)
    return not ouverts


def rendre(traduction, balises):
    out, pos = [], 0
    for m in REPERE.finditer(traduction):
        out.append(html.escape(traduction[pos:m.start()], quote=False))
        out.append(balises[m.group(0)])
        pos = m.end()
    out.append(html.escape(traduction[pos:], quote=False))
    return ''.join(out)


def normaliser(valeur):
    return re.sub(r'[ \t\r\n]+', ' ', html.unescape(valeur)).strip(ESPACES)


def attributs_traduisibles(brut, nom):
    """Liste (attribut, valeur brute) des attributs à traduire dans une balise."""
    trouves = []
    for attr in ATTRS_TRADUITS:
        m = re.search(r'\s%s="([^"]*)"' % re.escape(attr), brut)
        if m:
            trouves.append((attr, m.group(1)))
    if nom == 'meta':
        m = re.search(r'\s(?:name|property)="([^"]*)"', brut)
        c = re.search(r'\scontent="([^"]*)"', brut)
        if m and c and m.group(1) in META_TRADUITES:
            trouves.append(('content', c.group(1)))
    return [(a, v) for a, v in trouves if LETTRE.search(html.unescape(v))]


# --------------------------------------------------------------------------
# Analyse d'une page
# --------------------------------------------------------------------------
class Page:
    def __init__(self, nom, src):
        self.nom = nom
        self.src = src
        self.jetons = decouper(src)
        self.fin_de, self.debut_de = apparier(self.jetons)
        self.ignore = zones_ignorees(self.jetons, self.fin_de)
        self.segments = segments(self.jetons, self.fin_de, self.debut_de, self.ignore)

    def textes(self):
        """Tous les textes traduisibles de la page, dans l'ordre de lecture."""
        vus, out = set(), []

        def ajouter(t):
            if t and t not in vus:
                vus.add(t)
                out.append(t)

        segs = {s[0]: s for s in self.segments}
        for i, (genre, brut, nom) in enumerate(self.jetons):
            if self.ignore[i]:
                if genre == 'script' and 'application/ld+json' in brut:
                    ajouter(self.description_jsonld(brut))
                continue
            if genre in ('debut', 'vide'):
                for _, v in attributs_traduisibles(brut, nom):
                    ajouter(normaliser(v))
            if i in segs:
                ajouter(construire(self.jetons, segs[i], self.debut_de)[0])
        return out

    @staticmethod
    def description_jsonld(brut):
        m = re.search(r'>(.*)</script', brut, re.S)
        try:
            return json.loads(m.group(1)).get('description', '')
        except (ValueError, AttributeError):
            return ''

    def traduire(self, dico, manquants):
        jetons, out = self.jetons, [j[1] for j in self.jetons]

        def chercher(texte):
            t = dico.get(texte)
            if t is None:
                manquants.add((texte, self.nom))
                return texte
            return t

        # 1. Attributs (alt, placeholder, aria-label…), métadonnées et JSON-LD
        for i, (genre, brut, nom) in enumerate(jetons):
            if self.ignore[i]:
                if genre == 'script' and 'application/ld+json' in brut:
                    desc = self.description_jsonld(brut)
                    if desc:
                        m = re.search(r'>(.*)</script', brut, re.S)
                        data = json.loads(m.group(1))
                        data['description'] = chercher(desc)
                        out[i] = brut[:m.start(1)] + json.dumps(data, ensure_ascii=False) + brut[m.end(1):]
                continue
            if genre in ('debut', 'vide'):
                nouveau = out[i]
                for attr, valeur in attributs_traduisibles(brut, nom):
                    trad = chercher(normaliser(valeur))
                    nouveau = nouveau.replace(f' {attr}="{valeur}"',
                                              f' {attr}="{html.escape(trad, quote=True).replace("&#x27;", chr(39))}"', 1)
                out[i] = nouveau

        # 2. Textes (avec leurs balises en ligne, déjà traduites ci-dessus)
        bruts = list(out)
        for seg in self.segments:
            cle, balises, avant, apres = construire(jetons, seg, self.debut_de, bruts)
            trad = dico.get(cle)
            if trad is None:
                manquants.add((cle, self.nom))
                continue
            if not reperes_valides(cle, trad):
                print(f'  ! repères différents, texte laissé en français ({self.nom}) : {cle[:70]}')
                continue
            out[seg[0]] = avant + rendre(trad, balises) + apres
            for i in seg[1:]:
                out[i] = ''
        return ''.join(out)


# --------------------------------------------------------------------------
# Sélecteur de langue, chemins, métadonnées
# --------------------------------------------------------------------------
def url_page(langue, page):
    d = LANGUES[langue]['dossier']
    return (d + '/' if d else '') + page


def selecteur(langue, page, variante, absolu=False):
    L = LANGUES[langue]
    base = '/' if absolu else ('../' if L['dossier'] else '')

    def drapeau(l):
        return (f'<img class="gs-flag" src="{base}assets/img/drapeaux/{LANGUES[l]["drapeau"]}.svg" '
                f'alt="" width="30" height="20">')

    lignes = []
    for l in ORDRE_MENU:
        if absolu:
            cible = '/' + url_page(l, 'index.html')
        elif l == langue:
            cible = page
        else:
            cible = base + url_page(l, page)
        courant = ' aria-current="true"' if l == langue else ''
        lignes.append(f'          <li><a href="{cible}" hreflang="{l}" lang="{l}"{courant}>'
                      f'{drapeau(l)}<span>{LANGUES[l]["nom"]}</span></a></li>')
    classe = 'gs-lang gs-lang--compact' if variante == 'mobile' else 'gs-lang'
    return (f'<details class="{classe}" data-lang-menu>\n'
            f'        <summary class="gs-lang__btn" aria-label="{L["aria"]}">{drapeau(langue)}'
            f'<span class="gs-lang__label">{L["libelle"]}</span><span class="gs-lang__chev" aria-hidden="true"></span></summary>\n'
            f'        <ul class="gs-lang__list">\n' + '\n'.join(lignes) + '\n        </ul>\n      </details>')


def poser_selecteurs(src, langue, page, absolu=False):
    def repl(m):
        return f'<!--langues:{m.group(1)}-->{selecteur(langue, page, m.group(1), absolu)}<!--/langues-->'
    return re.sub(r'<!--langues:(desktop|mobile)-->.*?<!--/langues-->', repl, src, flags=re.S)


def adresse_publique(langue, page):
    """L'adresse que Google doit retenir : celle que goshipexpress.net affiche.

    Le .htaccess renvoie nos-services.html vers nos-services et en/index.html vers
    en/ (301) : donner à Google l'adresse en .html, c'est lui donner une adresse
    qui redirige, qu'il ne garde pas.
    """
    chemin = url_page(langue, page)
    if chemin == 'index.html':
        chemin = ''
    elif chemin.endswith('/index.html'):
        chemin = chemin[:-len('index.html')]
    elif chemin.endswith('.html'):
        chemin = chemin[:-len('.html')]
    return SITE_URL + '/' + chemin


def poser_alternates(src, page):
    bloc = ''
    # Une page « noindex » (espace client) ne doit pas être montrée : rien à dire à
    # Google sur ses traductions non plus
    if SITE_URL and 'name="robots" content="noindex' not in src:
        liens = [f'<link rel="alternate" hreflang="{l}" href="{adresse_publique(l, page)}">' for l in ORDRE_MENU]
        liens.append(f'<link rel="alternate" hreflang="x-default" href="{adresse_publique("fr", page)}">')
        bloc = '\n'.join(liens)
    src = re.sub(r'\n?<!--alternates-->.*?<!--/alternates-->', '', src, flags=re.S)
    if bloc:
        src = src.replace('</head>', f'<!--alternates-->\n{bloc}\n<!--/alternates-->\n</head>', 1)
    return src


def poser_canonique(src, langue, page):
    """L'adresse officielle de cette page dans cette langue.

    Sans elle, Google voit le même site trois fois — goshipexpress.net, la copie de
    secours de GitHub Pages et l'adresse en .html — et choisit seul laquelle montrer.
    Une page « noindex » (espace client) n'en reçoit pas : elle ne doit pas être
    montrée du tout.
    """
    src = re.sub(r'\n?<!--canonique-->.*?<!--/canonique-->', '', src, flags=re.S)
    if SITE_URL and 'name="robots" content="noindex' not in src:
        adresse = adresse_publique(langue, page)
        bloc = (f'<link rel="canonical" href="{adresse}">\n'
                f'<meta property="og:url" content="{adresse}">')
        src = src.replace('</head>', f'<!--canonique-->\n{bloc}\n<!--/canonique-->\n</head>', 1)
    return src


def texte_brut(fragment):
    """Le texte d'un fragment HTML tel qu'on le lit à l'écran : balises retirées
    (un lien devient son texte), entités décodées, espaces resserrés."""
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', fragment))).strip()


def fil_d_ariane(src, langue, page):
    """Le fil d'Ariane affiché, en (nom, adresse publique) ; [] si la page n'en a pas.

    Pages guides : `nav.gs-guide-fil` (« Accueil / Destinations / Haïti »), dont chaque
    maillon est un lien, sauf le dernier, la page elle-même. Articles : « Accueil › Blog »
    sous le titre, puis l'article (son `h1`). Un maillon sans lien ailleurs qu'en dernier
    arrête la génération : une machine ne saurait où il mène.
    """
    ici = adresse_publique(langue, page)
    nav = re.search(r'<nav class="gs-guide-fil"[^>]*>(.*?)</nav>', src, re.S)
    if nav:
        maillons = re.findall(r'<a href="([^"]*)"[^>]*>(.*?)</a>|<span>(.*?)</span>', nav.group(1), re.S)
        fil = []
        for n, (lien, nom_lien, nom_seul) in enumerate(maillons, 1):
            if lien:
                fil.append((texte_brut(nom_lien), adresse_publique(langue, lien.split('#')[0])))
            elif n == len(maillons):
                fil.append((texte_brut(nom_seul), ici))
            else:
                sys.exit(f'{page} ({langue}) : maillon « {texte_brut(nom_seul)} » du fil d\'Ariane sans lien')
        return fil
    if page.startswith('article-'):
        haut = re.search(r'<a href="index.html" class="hv-white"[^>]*>(.*?)</a>\s*<span[^>]*></span>\s*'
                         r'<a href="blog.html" class="hv-white"[^>]*>(.*?)</a>', src, re.S)
        titre = re.search(r'<h1[^>]*>(.*?)</h1>', src, re.S)
        if not (haut and titre):
            sys.exit(f'{page} ({langue}) : fil « Accueil › Blog » introuvable')
        return [(texte_brut(haut.group(1)), adresse_publique(langue, 'index.html')),
                (texte_brut(haut.group(2)), adresse_publique(langue, 'blog.html')),
                (texte_brut(titre.group(1)), ici)]
    return []


MOIS = {'janv.': 1, 'févr.': 2, 'mars': 3, 'avr.': 4, 'mai': 5, 'juin': 6, 'juil.': 7, 'août': 8,
        'sept.': 9, 'oct.': 10, 'nov.': 11, 'déc.': 12}


def date_publication(src_fr):
    """La date affichée sous le titre d'un article français (« Comparatif · 17 juil. 2026 »),
    en AAAA-MM-JJ ; None si la page n'en a pas exactement une."""
    trouvees = re.findall(r'>[^<>]{1,40} · (\d{1,2}) ([a-zéû]+\.?) (\d{4})</span>', src_fr)
    if len(trouvees) != 1 or trouvees[0][1] not in MOIS:
        return None
    jour, mois, annee = trouvees[0]
    return f'{annee}-{MOIS[mois]:02d}-{int(jour):02d}'


def poser_donnees_structurees(src, langue, page, source_fr=None):
    """Les données structurées (JSON-LD) qu'il faut l'adresse du site pour écrire.

    Audit GEO du 26/11/2026 : l'entreprise n'était décrite que sur l'accueil et
    Contacts, sans identifiant, sans adresse de site ni logo, et les 14 réponses de
    la FAQ n'étaient balisées nulle part. Les moteurs d'IA cherchent d'abord qui
    publie une page et sous quelle forme est la réponse.

    - Le bloc LocalBusiness que build.py écrit (accueil, Contacts) reçoit son
      identifiant (`@id`), l'adresse du site, son nom de marque, son logo et son
      service client. Les faits (téléphone, adresse, horaires, réseaux) restent ceux de
      LOCAL_BUSINESS dans build.py : rien n'est recopié ici.
    - Toute page publique reçoit un bloc WebSite qui désigne l'entreprise par son
      identifiant : les quatre langues, un seul site, un seul éditeur.
    - La FAQ reçoit un FAQPage lu dans la page elle-même, déjà traduite : chaque
      question (`h3`) et sa réponse (`p`) mot pour mot, jamais un texte qui ne serait
      pas affiché.
    - Chaque article du blog reçoit un BlogPosting : titre (`h1`), description et image
      de la page traduite, date de publication lue dans la page française
      (`source_fr`, « Rubrique · 17 juil. 2026 » : une date traduite se lirait mal),
      l'entreprise pour auteur et éditeur (aucun article n'est signé). Pas de
      dateModified : elle ne se poserait qu'avec une vraie date de révision.
    - Les pages guides et les articles reçoivent leur fil d'Ariane (BreadcrumbList),
      lu dans celui que la page affiche (fil_d_ariane).
    - Tarifs et les deux guides de destination reçoivent un Service (titre et
      description de la page, pays servis) ; celui de Tarifs porte les trois prix de
      « Nos prix en bref », dont le montant est vérifié contre api.js, les guides le
      désignent (isRelatedTo) : les prix ne sont balisés qu'à un endroit.

    Une page « noindex » (espace client) n'en reçoit pas, comme pour canonical.
    Rejouable : le bloc ajouté vit entre ses repères, l'enrichissement ne fait que
    poser des clés.
    """
    src = re.sub(r'\n?<!--donnees-structurees-->.*?<!--/donnees-structurees-->', '', src, flags=re.S)
    if not SITE_URL or 'name="robots" content="noindex' in src:
        return src
    racine = SITE_URL + '/'
    entreprise = {'@id': racine + '#entreprise'}
    logo = racine + 'assets/img/logo-goship-grand.png'

    def enrichir(m):
        try:
            donnees = json.loads(m.group(2))
        except ValueError:
            return m.group(0)
        if donnees.get('@type') != 'LocalBusiness':
            return m.group(0)
        faits = {k: v for k, v in donnees.items() if not k.startswith('@')}
        service = {'@type': 'ContactPoint', 'contactType': 'customer service'}
        service.update({k: faits[k] for k in ('telephone', 'email') if k in faits})
        if faits.get('openingHoursSpecification'):
            service['hoursAvailable'] = faits['openingHoursSpecification']
        nouveau = {'@context': 'https://schema.org', '@type': 'LocalBusiness', '@id': entreprise['@id'],
                   'name': faits.pop('name', 'Goship Express SRL'), 'alternateName': 'Goship Express',
                   'url': racine,
                   'logo': {'@type': 'ImageObject', 'url': logo, 'width': 640, 'height': 214},
                   'image': logo}
        autres = faits.pop('contactPoint', [])
        for cle in ('alternateName', 'url', 'logo', 'image'):
            faits.pop(cle, None)
        nouveau.update(faits)
        # Le service client principal en tête, puis les contacts que LOCAL_BUSINESS
        # déclare lui-même (le numéro dominicain), sans doublon d'une génération à l'autre
        nouveau['contactPoint'] = [service] + [c for c in autres if c.get('telephone') != service.get('telephone')]
        return m.group(1) + json.dumps(nouveau, ensure_ascii=False) + m.group(3)

    src = re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)', enrichir, src, flags=re.S)

    graphe = [{'@type': 'WebSite', '@id': racine + '#site', 'url': racine, 'name': 'Goship Express',
               'alternateName': 'Goship Express SRL', 'inLanguage': ORDRE_MENU, 'publisher': entreprise}]
    if page == 'faq.html':
        questions = []
        for carte in re.findall(r'<div class="gs-guide-carte">(.*?)</div>', src, re.S):
            for q, r in re.findall(r'<h3>(.*?)</h3>\s*<p>(.*?)</p>', carte, re.S):
                questions.append({'@type': 'Question', 'name': texte_brut(q),
                                  'acceptedAnswer': {'@type': 'Answer', 'text': texte_brut(r)}})
        if not questions:
            sys.exit(f'faq.html ({langue}) : aucune question trouvée pour le FAQPage')
        adresse = adresse_publique(langue, page)
        graphe.append({'@type': 'FAQPage', '@id': adresse + '#faq', 'url': adresse, 'inLanguage': langue,
                       'isPartOf': {'@id': racine + '#site'}, 'publisher': entreprise,
                       'mainEntity': questions})
    services = {'tarifs.html': ['HT', 'DO'], 'envoi-colis-haiti.html': ['HT'],
                'envoi-colis-republique-dominicaine.html': ['DO']}
    if page in services:
        adresse = adresse_publique(langue, page)
        titre = re.search(r'<h1[^>]*>(.*?)</h1>', src, re.S)
        description = re.search(r'<meta name="description" content="([^"]*)"', src)
        service = {'@type': 'Service', '@id': adresse + '#service', 'url': adresse,
                   'name': texte_brut(titre.group(1)), 'description': html.unescape(description.group(1)),
                   'provider': entreprise, 'areaServed': services[page], 'inLanguage': langue}
        tarifs = adresse_publique(langue, 'tarifs.html') + '#service'
        if page == 'tarifs.html':
            # Les trois chiffres de « Nos prix en bref », tels que la page les affiche :
            # le libellé (traduit) nomme l'offre, le montant doit être celui d'api.js.
            tarif, frais = tarifs_api()
            offres = []
            for valeur, libelle in re.findall(r'<span class="gs-guide-chiffre__valeur">(.*?)</span>'
                                              r'<span class="gs-guide-chiffre__libelle">(.*?)</span>', src, re.S):
                valeur, libelle = texte_brut(valeur), texte_brut(libelle).rstrip('.')
                montant = float(re.search(r'\d+(?:[.,]\d+)?', valeur).group(0).replace(',', '.'))
                montant = int(montant) if montant.is_integer() else montant
                # Le nom de l'offre se lit comme sur la carte : « 10 $ de frais de service,
                # une seule fois par facture… », « 5 $ la livre – fret aérien, au poids ».
                suite = libelle[:1].lower() + libelle[1:]
                offre = {'@type': 'Offer', 'priceCurrency': 'USD'}
                if montant == tarif:
                    offre['name'] = f'{valeur} – {suite}'
                    offre['priceSpecification'] = {'@type': 'UnitPriceSpecification', 'price': montant,
                                                   'priceCurrency': 'USD', 'unitCode': 'LBR'}
                elif montant in (frais, 0):
                    offre['name'] = f'{valeur} {suite}'
                    offre['price'] = montant
                else:
                    sys.exit(f'tarifs.html ({langue}) : « {texte_brut(valeur)} » ne correspond ni au prix '
                             f'de la livre ni aux frais de service d\'api.js')
                offres.append(offre)
            if len(offres) != 3:
                sys.exit(f'tarifs.html ({langue}) : {len(offres)} prix lus dans « Nos prix en bref » au lieu de 3')
            service['offers'] = offres
        else:
            service['isRelatedTo'] = {'@id': tarifs}
        graphe.append(service)
    if page.startswith('article-'):
        adresse = adresse_publique(langue, page)
        titre = re.search(r'<h1[^>]*>(.*?)</h1>', src, re.S)
        description = re.search(r'<meta name="description" content="([^"]*)"', src)
        image = re.search(r'<meta property="og:image" content="([^"]*)"', src)
        publie = date_publication(source_fr or src)
        if not (titre and description and publie):
            sys.exit(f'{page} ({langue}) : titre, description ou date introuvable pour le BlogPosting')
        article = {'@type': 'BlogPosting', '@id': adresse + '#article', 'mainEntityOfPage': adresse,
                   'headline': texte_brut(titre.group(1)), 'description': html.unescape(description.group(1)),
                   'datePublished': publie, 'inLanguage': langue,
                   'author': entreprise, 'publisher': entreprise, 'isPartOf': {'@id': racine + '#site'}}
        if image:
            article['image'] = html.unescape(image.group(1))
        graphe.append(article)
    fil = fil_d_ariane(src, langue, page)
    if fil:
        graphe.append({'@type': 'BreadcrumbList', '@id': adresse_publique(langue, page) + '#fil',
                       'itemListElement': [{'@type': 'ListItem', 'position': i, 'name': nom, 'item': lien}
                                           for i, (nom, lien) in enumerate(fil, 1)]})
    bloc = ('<script type="application/ld+json">'
            + json.dumps({'@context': 'https://schema.org', '@graph': graphe}, ensure_ascii=False)
            + '</script>')
    return src.replace('</head>', f'<!--donnees-structurees-->\n{bloc}\n<!--/donnees-structurees-->\n</head>', 1)


FICHIER_DATES = os.path.join(RACINE, 'outils', 'dates-pages.json')


def empreinte_page(src):
    """Ce qu'un lecteur lit sur la page : son titre et le texte de son corps, sans
    balises, scripts ni styles. Une retouche technique (en-tête, données structurées,
    empreinte d'un script) ne la change pas ; un mot changé à l'écran, si."""
    titre = re.search(r'<title>(.*?)</title>', src, re.S)
    corps = re.search(r'<body[^>]*>(.*)</body>', src, re.S)
    corps = re.sub(r'<(script|style)\b.*?</\1>', '', corps.group(1) if corps else src, flags=re.S)
    texte = texte_brut((titre.group(1) if titre else '') + ' ' + corps)
    return hashlib.sha1(texte.encode('utf-8')).hexdigest()[:16]


def dates_de_modification(pages):
    """La date à laquelle le texte de chaque page a changé pour la dernière fois.

    Le plan du site la donne en <lastmod> (audit GEO du 26/11/2026 : Bing et les
    robots d'IA s'en servent pour savoir quoi relire). Ni la date du fichier ni celle
    du commit ne conviennent : chaque génération réécrit toutes les pages, et une
    retouche de l'en-tête touche les 112 d'un coup. outils/dates-pages.json garde
    donc, pour chaque page et chaque langue, l'empreinte de son texte et le jour où
    elle a changé : la date ne bouge que si le texte bouge, et le fichier reste
    identique d'une génération à l'autre.
    """
    try:
        with open(FICHIER_DATES, encoding='utf-8') as f:
            anciennes = json.load(f)
    except (OSError, ValueError):
        anciennes = {}
    aujourd_hui = date.today().isoformat()
    dates = {}
    for langue in ORDRE_MENU:
        for p in pages:
            cle = url_page(langue, p)
            with open(os.path.join(RACINE, cle), encoding='utf-8') as f:
                empreinte = empreinte_page(f.read())
            ancienne = anciennes.get(cle, {})
            jour = ancienne.get('date') if ancienne.get('empreinte') == empreinte else aujourd_hui
            dates[cle] = {'empreinte': empreinte, 'date': jour or aujourd_hui}
    ecrire_si_change(FICHIER_DATES, json.dumps(dates, ensure_ascii=False, indent=1, sort_keys=True) + '\n')
    return {cle: v['date'] for cle, v in dates.items()}


# Les pages que llms.txt présente, dans l'ordre, avec le nom de leur lien. Leur
# description est leur balise meta description : elle suit la page toute seule.
LLMS_PAGES = [
    ('Guides', [('tarifs.html', 'Tarifs'),
                ('envoi-colis-haiti.html', 'Envoi de colis vers Haïti'),
                ('envoi-colis-republique-dominicaine.html', 'Envoi de colis vers la République dominicaine'),
                ('adresse-miami.html', 'Adresse gratuite à Miami'),
                ('faq.html', 'Questions fréquentes')]),
    ('Services et règles', [('nos-services.html', 'Nos services'),
                            ('marchandises-dangereuses.html', 'Marchandises dangereuses'),
                            ('termes-et-conditions.html', 'Termes et conditions'),
                            ('legal-information.html', 'Informations légales et certificats de la société')]),
]


def tarifs_api():
    """Le prix de la livre et les frais de service, lus dans api.js (TARIF_LB_DEFAUT,
    FRAIS_SERVICE, les constantes gelées d'API.tarifs) : les mêmes que les factures."""
    with open(os.path.join(RACINE, 'assets', 'js', 'api.js'), encoding='utf-8') as f:
        api = f.read()
    return (float(re.search(r'var TARIF_LB_DEFAUT = ([0-9.]+);', api).group(1)),
            float(re.search(r'var FRAIS_SERVICE = ([0-9.]+);', api).group(1)))


def nombre(valeur):
    """5.0 → « 5 », 4.9 → « 4.9 » : un prix tel qu'on l'écrit."""
    return f'{valeur:g}'


def ecrire_llms(sources):
    """llms.txt : la présentation du site pour les robots d'IA (audit GEO du 26/11/2026).

    Rien n'y est écrit à la main qui vive ailleurs : les prix viennent de api.js
    (TARIF_LB_DEFAUT, FRAIS_SERVICE, les constantes d'API.tarifs), les coordonnées du
    bloc LocalBusiness de Contacts (LOCAL_BUSINESS de build.py), la description de
    chaque page de sa balise meta description, ses adresses d'adresse_publique.
    """
    tarif, frais = (nombre(v) for v in tarifs_api())
    entreprise = {}
    for brut in re.findall(r'<script type="application/ld\+json">(.*?)</script>', sources['contacts.html'], re.S):
        donnees = json.loads(brut)
        if donnees.get('@type') == 'LocalBusiness':
            entreprise = donnees
    if not entreprise:
        sys.exit("llms.txt : pas de bloc LocalBusiness dans contacts.html")
    adresse = entreprise['address']
    horaires = entreprise['openingHoursSpecification'][0]
    jours = 'du lundi au samedi' if horaires['dayOfWeek'] == ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday',
                                                               'Saturday'] else None
    if not jours:
        sys.exit('llms.txt : jours d\'ouverture à décrire (ecrire_llms)')

    lignes = ['# Goship Express', '',
              f"> Goship Express reçoit vos achats aux États-Unis à son entrepôt de {adresse['addressLocality']} "
              f"(Miami, Floride) et les livre en Haïti et en République dominicaine : adresse de réception "
              f"gratuite, regroupement des colis, dédouanement et livraison. Par avion : {tarif} $ la livre, "
              f"plus {frais} $ de frais de service une fois par facture ; par bateau : sur devis. "
              f"Site en français, anglais, espagnol et créole haïtien.", '']
    for titre, pages in LLMS_PAGES:
        lignes.append(f'## {titre}')
        for page, nom in pages:
            m = re.search(r'<meta name="description" content="([^"]*)"', sources[page])
            description = html.unescape(m.group(1)) if m else ''
            lignes.append(f'- [{nom}]({adresse_publique("fr", page)})' + (f': {description}' if description else ''))
        lignes.append('')
    tel = entreprise['telephone']

    def heure(hhmm):  # « 08:00 » → « 8 h », « 18:30 » → « 18 h 30 »
        h, m = hhmm.split(':')
        return f'{int(h)} h' + (f' {m}' if m != '00' else '')

    # Pas d'adresse postale : sa forme (« Apt » ou code client) reste à trancher par le
    # propriétaire (audit GEO du 26/11/2026) ; Contacts la donne.
    lignes += ['## Contact',
               f"- [Contacts]({adresse_publique('fr', 'contacts.html')}): {tel}, {entreprise['email']}, "
               f"{jours} de {heure(horaires['opens'])} à {heure(horaires['closes'])}", '',
               '## Autres langues']
    lignes += [f"- [{LANGUES[l]['nom']}]({adresse_publique(l, 'index.html')})" for l in ORDRE_MENU if l != 'fr']
    ecrire_si_change(os.path.join(RACINE, 'llms.txt'), '\n'.join(lignes) + '\n')


# Les montants s'écrivent « 10 $ » et « 30,00 $ » en français ; l'anglais met le
# signe devant et un point décimal (« $10 », « $30.00 »), l'espagnol du site écrit
# « US$10 » (comme « US$5 por libra »). Le créole garde l'écriture française.
SIGNE_DOLLAR = {'en': '$', 'es': 'US$'}
MONTANT_FR = re.compile(r'(?<![\w$.,])(\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)(?:,(\d{2}))?[ \u00a0\u202f]?\$(?![\w/])')


def montants_locaux(src, langue):
    """Récrit les montants à la française restés dans le texte d'une page traduite.

    Le traducteur ne touche pas un texte sans lettre (« 10 $ », « 4 × 5 $ + 10 $ »,
    « 30,00 $ ») : il ne passe donc par aucun dictionnaire et restait en français sur
    les pages anglaises et espagnoles. Seul le texte affiché est touché, jamais un
    script, un style, un attribut ni une donnée structurée.
    """
    signe = SIGNE_DOLLAR.get(langue)
    if not signe:
        return src

    def montant(m):
        entier = re.sub(r'[ \u00a0\u202f]', ',', m.group(1))
        return signe + entier + ('.' + m.group(2) if m.group(2) else '')

    morceaux = re.split(r'(<script\b.*?</script>|<style\b.*?</style>|<[^>]+>)', src, flags=re.S)
    return ''.join(m if i % 2 else MONTANT_FR.sub(montant, m) for i, m in enumerate(morceaux))


def adapter_sous_dossier(src, langue):
    """Chemins relatifs vers assets/ et favicon.ico, langue du document et locale."""
    # data-src et data-poster : la vidéo de saison de l'accueil, branchée par carrousel.js
    src = re.sub(r'(\s(?:href|src|data-src|data-poster)=")(assets/|favicon\.ico)', r'\1../\2', src)
    # Les srcset des photos servies par le site (photo de l'accueil) : chaque adresse
    src = re.sub(r'(\s(?:srcset|imagesrcset)=")([^"]*)"',
                 lambda m: m.group(1) + re.sub(r'(^|,\s*)assets/', r'\1../assets/', m.group(2)) + '"', src)
    src = src.replace('<html lang="fr">', f'<html lang="{langue}">', 1)
    src = src.replace('<meta property="og:locale" content="fr_FR">',
                      f'<meta property="og:locale" content="{LANGUES[langue]["locale"]}">', 1)
    # Le badge officiel de Google Play dans la langue de la page. Google n'en fournit pas
    # en créole : la page ht garde le badge français.
    if langue in ('en', 'es'):
        src = src.replace('assets/img/boutiques/google-play-fr.png', f'assets/img/boutiques/google-play-{langue}.png')
    return src


def charger(langue):
    chemin = os.path.join(DOSSIER_TRAD, langue + '.json')
    if not os.path.exists(chemin):
        return {}
    with open(chemin, encoding='utf-8') as f:
        return json.load(f)


def ecrire_si_change(chemin, contenu):
    ancien = None
    if os.path.exists(chemin):
        with open(chemin, encoding='utf-8') as f:
            ancien = f.read()
    if ancien != contenu:
        os.makedirs(os.path.dirname(chemin), exist_ok=True)
        with open(chemin, 'w', encoding='utf-8') as f:
            f.write(contenu)


def ecrire_textes_tableau():
    """assets/js/tableau-textes.js : chaque texte de outils/traductions/tableau.txt avec
    ses traductions (anglais, espagnol, créole), tirées des dictionnaires du site. Un
    texte qui manque dans une langue y reste en français. Rend les manquants par langue."""
    with open(os.path.join(DOSSIER_TRAD, 'tableau.txt'), encoding='utf-8') as f:
        cles = [l.rstrip('\n') for l in f if l.strip() and not l.startswith('#')]
    dicos = {l: charger(l) for l in ('en', 'es', 'ht')}
    manquants = {l: sorted(c for c in cles if c not in dicos[l]) for l in dicos}
    lignes = ['  %s: [%s]' % (json.dumps(c, ensure_ascii=False),
                               ', '.join(json.dumps(dicos[l].get(c, c), ensure_ascii=False) for l in ('en', 'es', 'ht')))
              for c in sorted(set(cles))]
    contenu = ('/* Généré par outils/traduire.py — ne pas modifier à la main.\n'
               '   Les textes du tableau de bord (outils/traductions/tableau.txt) et leurs traductions\n'
               '   [anglais, espagnol, créole], tirées des dictionnaires du site\n'
               '   (outils/traductions/<langue>.json). Lu par assets/js/tableau-langue.js. */\n'
               'window.GoshipTextesTableau = {\n' + ',\n'.join(lignes) + '\n};\n')
    ecrire_si_change(os.path.join(RACINE, 'assets', 'js', 'tableau-textes.js'), contenu)
    return manquants


def pages_francaises():
    return sorted(os.path.basename(p) for p in glob.glob(os.path.join(RACINE, '*.html'))
                  if os.path.basename(p) not in NON_TRADUITES)


def main():
    args = sys.argv[1:]
    pages = pages_francaises()
    sources = {}
    for p in pages:
        with open(os.path.join(RACINE, p), encoding='utf-8') as f:
            sources[p] = f.read()

    # Extraction pour la traduction (liste ordonnée des textes, avec identifiants)
    if args[:1] == ['--extraire']:
        sortie = {'pages': {}, 'textes': {}}
        for p in pages:
            ids = []
            for t in Page(p, sources[p]).textes():
                ident = hashlib.sha1(t.encode('utf-8')).hexdigest()[:8]
                sortie['textes'][ident] = t
                ids.append(ident)
            sortie['pages'][p] = ids
        with open(args[1], 'w', encoding='utf-8') as f:
            json.dump(sortie, f, ensure_ascii=False, indent=1)
        print(f"{len(sortie['textes'])} textes uniques extraits vers {args[1]}")
        return

    # 1. Pages françaises : sélecteur de langue et balises hreflang
    for p in pages:
        src = poser_alternates(poser_selecteurs(sources[p], 'fr', p), p)
        src = poser_canonique(src, 'fr', p)
        src = poser_donnees_structurees(src, 'fr', p)
        ecrire_si_change(os.path.join(RACINE, p), src)
        sources[p] = src
    chemin_404 = os.path.join(RACINE, '404.html')
    if os.path.exists(chemin_404):
        with open(chemin_404, encoding='utf-8') as f:
            ecrire_si_change(chemin_404, poser_selecteurs(f.read(), 'fr', 'index.html', absolu=True))

    # 2. Pages traduites
    rapport = {}
    for langue in TRADUITES:
        dico = charger(langue)
        manquants = set()
        for p in pages:
            src = Page(p, sources[p]).traduire(dico, manquants)
            src = montants_locaux(src, langue)
            src = adapter_sous_dossier(poser_selecteurs(src, langue, p), langue)
            src = poser_canonique(src, langue, p)
            src = poser_donnees_structurees(src, langue, p, sources[p])
            ecrire_si_change(os.path.join(RACINE, LANGUES[langue]['dossier'], p), src)
        rapport[langue] = manquants

    # 3. Plan du site (si l'adresse publique est connue) : chaque page dans chaque
    #    langue, avec ses trois sœurs, pour que Google montre la bonne langue, et le
    #    jour où son texte a changé pour la dernière fois (dates_de_modification).
    if SITE_URL:
        publiques = [p for p in pages if 'name="robots" content="noindex' not in sources[p]]
        modifiees = dates_de_modification(publiques)
        urls = []
        for p in publiques:
            soeurs = ''.join(f'    <xhtml:link rel="alternate" hreflang="{l}" href="{adresse_publique(l, p)}"/>\n'
                             for l in ORDRE_MENU)
            soeurs += f'    <xhtml:link rel="alternate" hreflang="x-default" href="{adresse_publique("fr", p)}"/>\n'
            for l in ORDRE_MENU:
                urls.append(f'  <url>\n    <loc>{adresse_publique(l, p)}</loc>\n'
                            f'    <lastmod>{modifiees[url_page(l, p)]}</lastmod>\n{soeurs}  </url>\n')
        ecrire_si_change(os.path.join(RACINE, 'sitemap.xml'),
                         '<?xml version="1.0" encoding="UTF-8"?>\n'
                         '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
                         'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + ''.join(urls) + '</urlset>\n')
        ecrire_llms(sources)
        ecrire_si_change(os.path.join(RACINE, 'robots.txt'),
                         'User-agent: *\nAllow: /\nDisallow: /admin\n\n'
                         f'Sitemap: {SITE_URL}/sitemap.xml\n')

    # 4. Les textes du tableau de bord : admin.html n'a pas de copie traduite, il se
    #    traduit à l'écran (assets/js/tableau-langue.js) avec les mêmes dictionnaires
    rapport_tableau = ecrire_textes_tableau()

    for langue, manquants in rapport.items():
        textes = sorted({t for t, _ in manquants})
        etat = 'complet' if not textes else f'{len(textes)} texte(s) sans traduction (laissés en français)'
        print(f'{LANGUES[langue]["nom"]:<8} ({langue}/) : {len(pages)} pages, {etat}')
        if textes and '--manquants' in args:
            par_page = {}
            for t, p in sorted(manquants, key=lambda x: (x[1], x[0])):
                par_page.setdefault(p, []).append(t)
            for p, ts in par_page.items():
                print(f'  {p}')
                for t in ts:
                    print(f'    - {t}')
    for langue in TRADUITES:
        textes = rapport_tableau[langue]
        etat = 'complet' if not textes else f'{len(textes)} texte(s) sans traduction (laissés en français)'
        print(f'{LANGUES[langue]["nom"]:<8} tableau de bord : {etat}')
        if textes and '--manquants' in args:
            for t in textes:
                print(f'    - {t}')


if __name__ == '__main__':
    main()
