#!/usr/bin/env python3
"""Convertit l'export Claude Design (.dc.html) en site statique HTML/CSS/JS."""
import glob
import html as htmllib
import json
import os
import re
import sys

SP = os.path.dirname(os.path.abspath(__file__))
EXPORT = os.path.join(SP, 'export')
# Le site se trouve deux dossiers au-dessus de ce fichier
# (outils/generateur/build.py). Calculé, et non écrit en dur : le dépôt
# doit se cloner n'importe où, sur n'importe quelle machine.
OUT = os.environ.get('GSE_OUT', os.path.normpath(os.path.join(SP, '..', '..')))

WHATSAPP = '18495386262'
# Les pages de l'entreprise sur les réseaux sociaux (pied de page, données
# structurées). Adresses nettoyées des paramètres de partage (?_r=, ?stkn=…),
# qui ne servent qu'au suivi de l'application qui a copié le lien.
FACEBOOK = 'https://www.facebook.com/goshipexpress'
INSTAGRAM = 'https://www.instagram.com/goshipexpressllc'
TIKTOK = 'https://www.tiktok.com/@goshipexpress.net'
# Les logos, dessinés en SVG dans la page (Simple Icons, domaine public) : pas
# d'image à charger, et ils prennent la couleur du bouton (currentColor).
def _logo(d):
    return ('<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true" '
            'focusable="false"><path d="' + d + '"/></svg>')
LOGOS = {
    'facebook': _logo('M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z'),
    'instagram': _logo('M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077'),
    'tiktok': _logo('M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z'),
    'whatsapp': _logo('M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z'),
}
PHONE_TEL = '+18495386262'
PHONE_TXT = '+1 849 538-6262'
# Second numéro, sur la page Contacts uniquement. « TÉLÉPHONE » et non
# « TÉLÉPHONE & WHATSAPP » : on ne promet WhatsApp que là où il répond.
PHONE2_TEL = '+18093176686'
PHONE2_TXT = '+1 809 317-6686'

# --------------------------------------------------------------------------
# Pages
# --------------------------------------------------------------------------
MAIN_PAGES = [
    # source, sortie, titre, description
    # Les titres disent ce que nous faisons et pour où (« colis », « Haïti »,
    # « Santo Domingo ») : c'est ce que tapent nos clients, et un titre réduit au
    # nom de la page (« Nos services ») ne répondait à aucune recherche. 65 signes
    # au plus : au-delà, Google les coupe (rapport SEO du 19/11/2026).
    ('Goship Express.dc.html', 'index.html',
     'Goship Express — Envoi de colis USA, Haïti et Santo Domingo',
     "Réception, consolidation, transport et livraison de colis entre les États-Unis, Santo Domingo et Haïti. Délais annoncés, prix clairs, colis suivis de bout en bout."),
    ('A-propos.dc.html', 'a-propos.html',
     'À propos de Goship Express, transporteur Miami → Haïti',
     "Goship Express est spécialisée dans le transport, la réception et la livraison de colis entre les États-Unis et Haïti : des solutions simples, rapides, adaptées."),
    ('Nos-Services.dc.html', 'nos-services.html',
     'Services : colis Miami → Haïti et Santo Domingo — Goship Express',
     "Adresse de réception aux USA, consolidation, fret maritime et aérien, dédouanement et livraison finale vers Haïti et Santo Domingo."),
    ('Blog.dc.html', 'blog.html',
     'Blog : conseils pour envoyer vos colis en Haïti — Goship Express',
     "Conseils, douane et bonnes pratiques d'expédition : tout ce qu'il faut savoir pour acheter aux États-Unis et recevoir sans mauvaise surprise."),
    ('Contacts.dc.html', 'contacts.html',
     'Devis gratuit, colis vers Haïti et Santo Domingo — Goship Express',
     "Parlons de votre envoi : un responsable corridor vous répond sous 2 heures ouvrées avec un tarif et un délai fermes."),
    ('Support.dc.html', 'support.html',
     'Support client — Goship Express',
     "Notre équipe vous accompagne pour vos commandes, factures, livraisons et questions relatives à votre compte et vos colis."),
    ('Fermer-un-compte.dc.html', 'fermer-un-compte.html',
     'Fermer un compte — Goship Express',
     "Comment demander la fermeture de votre compte Goship Express : démarche, vérification d'identité et données conservées."),
    ('Confidentialite.dc.html', 'confidentialite.html',
     'Politique de confidentialité — Goship Express',
     "Comment Goship Express collecte, utilise et protège vos informations personnelles."),
    ('Termes-et-Conditions.dc.html', 'termes-et-conditions.html',
     'Termes et conditions — Goship Express',
     "Les termes et conditions d'utilisation des services de Goship Express."),
    ('Marchandises-Dangereuses.dc.html', 'marchandises-dangereuses.html',
     'Marchandises dangereuses — Goship Express',
     "Liste des marchandises dangereuses et restreintes que Goship Express ne peut pas transporter."),
]
ARTICLES = sorted(os.path.basename(p) for p in glob.glob(os.path.join(EXPORT, 'Article-*.dc.html')))

LINK_MAP = {}
for src, out, *_ in MAIN_PAGES:
    LINK_MAP[src] = out
    LINK_MAP[src.replace(' ', '%20')] = out
for src in ARTICLES:
    LINK_MAP[src] = src.replace('.dc.html', '.html').lower()

IMG_MAP = {
    'goship-logo.png': ('assets/img/logo-goship.png', 360, 120),
    './logo-w-mu7cz2s7-qtjg.png': ('assets/img/logo-goship-blanc.png', 420, 147),
    './about-mu77sl2m-qwoi.png': ('assets/img/entrepot-goship.jpg', 1200, 857),
    './pourquoi-livreur.jpeg': ('assets/img/livreur-goship.jpg', 706, 760),
    './box-mu7cqxm1-1929.png': ('assets/img/icone-colis.png', None, None),
    './espace-reserve-mu7cxii3-ejai.png': ('assets/img/icone-suivi.png', None, None),
    './email-mu7cu10b-09l6.png': ('assets/img/icone-notification.png', None, None),
}

SLOT_IMAGES = {
    'gs-map-hti': ('assets/img/employe-goship.webp', 896, 1195, '50% 28.7%',
                   'Employé Goship Express en polo, un colis à la main'),
    'gs-vision-team': ('assets/img/parcours-usa-haiti.webp', 670, 1200, '50% 0%',
                       "Parcours d'un colis Goship Express : des États-Unis au hub dominicain, jusqu'à la livraison en Haïti"),
    'gs-tshirt': ('assets/img/equipe-goship.webp', 496, 620, '50% 50%',
                  'Équipe Goship Express en uniforme orange au dépôt'),
}
AVATAR_INITIALS = {'gs-av-1': 'MD', 'gs-av-2': 'JP'}

HOVER_NAMES = {
    'color:var(--accent)': 'hv-accent',
    'background:var(--accent);color:#fff': 'hv-fill-accent',
    'background:#d4500a;color:#fff': 'hv-fill-cta',
    'color:#fff': 'hv-white',
    'transform:translateY(-10px)': 'hv-rise',
    'transform:scale(1.09);box-shadow:0 26px 44px -18px rgba(244,96,13,.9);border-color:var(--ink)': 'hv-why-icon',
    'transform:translateY(-8px);box-shadow:0 36px 60px -40px rgba(6,26,63,.45)': 'hv-card-soft',
    'color:var(--ink)': 'hv-ink',
    'transform:translateY(-8px);box-shadow:0 36px 60px -34px rgba(6,26,63,.4)': 'hv-card',
    'background:#d4500a;color:#fff;transform:translateY(-2px)': 'hv-fill-cta-lift',
    'transform:translateY(-8px);border-color:var(--accent);box-shadow:0 34px 60px -40px rgba(6,26,63,.5)': 'hv-card-accent',
    'transform:translateY(-8px)': 'hv-lift',
    'background:var(--accent)': 'hv-bg-accent',
    'background:var(--cream);color:var(--ink)': 'hv-fill-cream',
    'background:rgba(255,255,255,.12);color:#fff': 'hv-glass',
    'background:rgba(255,255,255,.12)': 'hv-glass-bg',
    'background:rgba(255,255,255,.1);color:#fff': 'hv-glass-soft',
    'background:#d4500a;transform:translateY(-2px)': 'hv-bg-cta-lift',
    'background:#d4500a': 'hv-bg-cta',
    'background:#020c22;color:#fff': 'hv-fill-night',
}
USED_HOVERS = set()

PAGES = os.path.join(SP, 'pages')

# Pages de l'espace client (mêmes en-tête et pied que le reste du site)
COMPTE_PAGES = [
    # sortie, gabarit, titre, description, noindex
    ('inscription.html', 'inscription.main.html', 'Créer un compte — Goship Express',
     "Ouvrez votre compte Goship Express : votre code client, votre adresse de réception en Floride "
     "et le suivi de vos colis en temps réel.", False),
    ('connexion.html', 'connexion.main.html', 'Se connecter — Goship Express',
     "Connectez-vous à votre espace client Goship Express pour suivre vos colis en temps réel.", False),
    ('mon-compte.html', 'mon-compte.main.html', 'Mon compte — Goship Express',
     "Votre espace client Goship Express : code client, adresse en Floride et suivi de vos colis.", True),
    ('nouveau-mot-de-passe.html', 'nouveau-mot-de-passe.main.html', 'Nouveau mot de passe — Goship Express',
     "Choisissez un nouveau mot de passe pour votre compte Goship Express.", True),
    # Le lien de désinscription de chaque e-mail marketing (candidate 012) : sans connexion.
    ('desabonnement.html', 'desabonnement.main.html', 'Se désabonner — Goship Express',
     "Arrêter de recevoir les offres de Goship Express par e-mail.", True),
]

# Pages guides : chacune répond à une recherche précise de nos clients (« envoi
# colis Miami Haïti », « casillero en Miami », « combien coûte un envoi »…), à
# laquelle aucune page du site ne répondait (rapport SEO du 19/11/2026). Écrites à
# la main dans pages/*.guide.html, avec l'en-tête et le pied de la page Support,
# puis traduites comme les autres par outils/traduire.py. Rien n'y est inventé :
# délais, garde de 30 jours et dédouanement viennent de Nos services et de la FAQ
# de Contacts ; 5 $ la livre et 10 $ par facture, de API.tarifs (api.js). Les 5 $ la livre
# sont le prix de l'avion ; le maritime est sur devis (décision du propriétaire, 19/11/2026).
GUIDE_PAGES = [
    # sortie, titre, description
    ('envoi-colis-haiti.html', 'Envoi de colis de Miami vers Haïti — Goship Express',
     "Envoyez vos colis de Miami vers Haïti : adresse gratuite en Floride, fret aérien en 3 à 5 jours "
     "ou maritime, dédouanement inclus, 5 $ la livre par avion."),
    ('envoi-colis-republique-dominicaine.html', 'Envoi de colis Miami → République dominicaine — Goship Express',
     "Envoyez vos colis de Miami vers la République dominicaine : adresse gratuite en Floride, aérien en "
     "2 à 4 jours, maritime en 7 à 12 jours, dédouanement inclus."),
    ('adresse-miami.html', 'Adresse gratuite à Miami pour vos achats aux USA — Goship Express',
     "Ouvrez gratuitement votre adresse à Miami : achetez sur Amazon, SHEIN ou Walmart, nous livrons "
     "vos colis en Haïti et en République dominicaine."),
    ('tarifs.html', 'Tarifs : 5 $ la livre par avion vers Haïti et Santo Domingo',
     "5 $ la livre par avion, maritime sur devis, 10 $ de frais de service par facture, adresse à Miami "
     "gratuite : nos tarifs d'envoi de colis vers Haïti et la République dominicaine."),
    ('faq.html', 'FAQ : envoi de colis vers Haïti et Santo Domingo — Goship Express',
     "Adresse à Miami, prix à la livre, délais, douane, livraison en province : les réponses aux questions "
     "fréquentes sur l'envoi de colis vers Haïti et Santo Domingo."),
    # Informations légales (demande du propriétaire, 07/12/2026) : l'identité de la société et
    # ses trois certificats, en copie publique caviardée. Adresse voulue : /legal-information,
    # la même dans les quatre langues (en/legal-information…). Chaque donnée de la page se lit
    # dans un des certificats : rien n'y est ajouté. Les PDF publiés viennent de
    # outils/documents-legaux/nettoyer_pdf.py, jamais des fichiers fournis tels quels.
    ('legal-information.html', 'Informations légales et immatriculation — Goship Express',
     "Goship Express SRL, société dominicaine : RNC 1-33-79976-6, Registre du commerce 207810PSD, "
     "nom commercial ONAPI 939718. Siège, contact et certificats officiels."),
]

# Pictogrammes (traits, 24 × 24)
ICONES = {
    'user': '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    'user-plus': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
    'check-circle': '<circle cx="12" cy="12" r="10"/><path d="m8.5 12.5 2.5 2.5 5-5.5"/>',
    'shield': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    'map-pin': '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    'eye': '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    'lock': '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    'rapport': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 18v-3M12 18v-6M16 18v-4"/>',
    'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
    'clipboard': '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M8 11h8M8 15h5"/>',
    'message': '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M9 10.5c.3 1.6 1.9 3.2 3.5 3.5l1-1.2 2 .8c-.2 1.2-1.1 1.9-2.3 1.7-2.7-.4-4.9-2.6-5.3-5.3-.2-1.2.5-2.1 1.7-2.3l.8 2Z"/>',
    'copy': '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    'package': '<path d="m7.5 4.3 9 5.2"/><path d="M21 8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
    'log-out': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    'plus': '<path d="M12 5v14M5 12h14"/>',
    'search': '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    'x': '<path d="M18 6 6 18M6 6l12 12"/>',
    'pencil': '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    'trash': '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    'printer': '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    'tag': '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8Z"/><circle cx="7" cy="7" r="1.2"/>',
    'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/>',
    'card': '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    'refresh': '<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>',
    'grid': '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    'users': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    'barcode': '<path d="M3 5v14M7 5v14M11 5v14M15 5v14M18 5v14M21 5v14"/>',
    'settings': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
    'bell': '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    'menu': '<path d="M4 6h16M4 12h16M4 18h16"/>',
    'panel': '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'calendar': '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    'arrow-up-right': '<path d="M7 17 17 7M7 7h10v10"/>',
    'wallet': '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    'activity': '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    'filter': '<path d="M3 5h18M6 12h12M10 19h4"/>',
    'arrow-up': '<path d="m18 15-6-6-6 6"/>',
    'arrow-down': '<path d="m6 9 6 6 6-6"/>',
    'chart': '<path d="M3 3v18h18"/><path d="M7 16v-4M11 16V8M15 16v-6M19 16V5"/>',
    'phone': '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/>',
    'globe': '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"/>',
    'mail': '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    'entrepot': '<path d="M22 8.4V20a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8.4a1 1 0 0 1 .6-.9l9-4.4a1 1 0 0 1 .8 0l9 4.4a1 1 0 0 1 .6.9Z"/><path d="M6 21v-8h12v8M6 17h12"/>',
}


def icone(nom, taille=20):
    return (f'<svg class="gs-ico" viewBox="0 0 24 24" width="{taille}" height="{taille}" fill="none" '
            f'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" '
            f'aria-hidden="true" focusable="false">{ICONES[nom]}</svg>')


def poser_icones(s):
    return re.sub(r'\[\[ico:([a-z-]+)\]\]', lambda m: icone(m.group(1)), s)


def avec_assistant(scripts):
    """Les scripts d'une page qui porte l'assistant des clients (bouton « Une question ? », GoShip AI,
    Phase 5) : api.js avant assistant-client.js, qui s'en sert. Le bouton ne s'installe qu'en
    démonstration ou avec assistantClient: true dans config.js, et pour un visiteur non connecté
    seulement avec assistantVisiteurs: true ; ses textes (clés « assistant-… » de textes-compte.html)
    sont posés dans la page et traduits avec elle. Une page qui le porte a aussi anti_robot=True :
    le défi de Cloudflare Turnstile n'est chargé que si un visiteur ouvre la fenêtre."""
    scripts = tuple(n for n in scripts if n not in ('api', 'assistant-client'))
    return ('api',) + scripts + ('assistant-client',)


def textes_compte(prefixes=None):
    """Textes utilisés par les scripts de l'espace client (traduits comme le reste de la page)."""
    s = open(os.path.join(PAGES, 'textes-compte.html'), encoding='utf-8').read().strip('\n')
    if prefixes:
        lignes = s.split('\n')
        s = '\n'.join(l for l in lignes
                      if not l.strip().startswith('<p data-t=')
                      or any(f'data-t="{p}' in l for p in prefixes))
    return s


# Numéro des icônes du site (favicon, écran d'accueil) : à changer avec le dessin.
ICONES_VERSION = '2026-09-28'

# Les polices sont servies par le site (assets/fonts, @font-face en tête de site.css), plus
# par Google Fonts : sa feuille de style bloquait l'affichage de chaque page (1,1 s sur un
# téléphone, mesure du 16/11/2026) et chaque visite passait par un serveur de Google. Seuls
# les alphabets latin et latin étendu sont gardés (français, anglais, espagnol, créole), et,
# pour les icônes, les sept dessins dont le site se sert (le sous-ensemble que Google fabriquait
# déjà). Une icône de plus : la retélécharger avec son nom (voir assets/fonts/LICENCES.txt).
# On précharge les deux polices de la première vue ; les autres arrivent à la demande.
POLICES_PRECHARGEES = ('manrope-latin-400-700.woff2', 'archivo-latin-400-900.woff2')
POLICE_ICONES = 'material-symbols-outlined-sous-ensemble.woff2'


# Politique de sécurité du contenu (CSP)
# ------------------------------------------------------------------
# Le navigateur n'exécute et ne contacte que ce qui est listé ici. Un script
# étranger glissé dans une page (extension, publicité, faille) ne peut donc ni
# s'exécuter, ni envoyer ailleurs les données des clients ou leur session.
# Pour ajouter un service (tchat, statistiques, Formspree…), ajoutez son adresse
# à la ligne qui convient, sinon le navigateur le bloquera.
# Voir README.md, « Sécurité ».

def reglage(nom):
    """Un réglage de assets/js/config.js du site construit ('' s'il manque)."""
    try:
        with open(os.path.join(OUT, 'assets/js/config.js'), encoding='utf-8') as f:
            m = re.search(nom + r":\s*'([^']*)'", f.read())
        return m.group(1).strip() if m else ''
    except OSError:
        return ''


def origine_supabase():
    """Adresse du projet Supabase, lue dans assets/js/config.js du site construit."""
    return reglage('supabaseUrl').rstrip('/')


def mesure_active():
    """Google Analytics est-il réglé ? (googleAnalytics dans config.js, « G-… »)"""
    return bool(re.fullmatch(r'G-[A-Z0-9]{4,20}', reglage('googleAnalytics')))


def mesure_usage_active():
    """La mesure de l'usage (App Intelligence, assets/js/usage.js) est-elle allumée ?
    (mesureUsage: true dans config.js). Elle décide de la section « Mesure de l'usage » de
    la politique de confidentialité : la page ne dit jamais qu'on mesure quand on ne
    mesure pas, ni l'inverse."""
    try:
        with open(os.path.join(OUT, 'assets/js/config.js'), encoding='utf-8') as f:
            return bool(re.search(r'\bmesureUsage:\s*true\b', f.read()))
    except OSError:
        return False


def anti_robot_actif():
    """L'anti-robot du chat des visiteurs (Cloudflare Turnstile) est-il réglé ? (turnstileSiteKey dans
    config.js : la clé PUBLIQUE du widget, même forme que celle qu'accepte api.js). Il décide de l'adresse
    de Cloudflare dans la politique de sécurité de la page Support (et de l'en-tête commun), et de la
    section « Anti-robot » de la politique de confidentialité."""
    return bool(re.fullmatch(r'[0-3]x[A-Za-z0-9_-]{10,80}', reglage('turnstileSiteKey')))


# Cloudflare Turnstile, tel que Cloudflare le documente pour une CSP (« Content Security Policy » de la
# documentation de Turnstile, consultée le 26/12/2026) : script-src et frame-src, rien d'autre.
TURNSTILE = 'https://challenges.cloudflare.com'


# Les adresses de Google Analytics 4, telles que Google les documente pour une CSP
# (« Use a Content Security Policy » de la documentation de gtag.js)
GOOGLE_SCRIPTS = ['https://www.googletagmanager.com']
GOOGLE_CONNEXIONS = ['https://*.google-analytics.com', 'https://*.analytics.google.com',
                     'https://www.googletagmanager.com']
GOOGLE_IMAGES = ['https://*.google-analytics.com', 'https://www.googletagmanager.com']


def csp(entete=False, mesure=False, anti_robot=False):
    """mesure : la page charge Google Analytics (pages publiques seulement, et
    seulement si googleAnalytics est réglé). Le tableau de bord et l'espace client
    gardent la règle stricte : aucun script venu d'ailleurs.
    anti_robot : la page porte le chat des visiteurs (Support) et l'anti-robot est réglé :
    le script et le cadre du défi de Cloudflare sont permis, et seulement eux."""
    sb = origine_supabase()
    scripts = ["'self'"]
    cadres = []
    images = ["'self'", 'data:', 'https://images.unsplash.com']
    connexions = ["'self'"]
    if sb:
        images.append(sb)
        connexions += [sb, 'wss://' + sb.split('://', 1)[-1]]
    if mesure and mesure_active():
        scripts += GOOGLE_SCRIPTS
        images += GOOGLE_IMAGES
        connexions += GOOGLE_CONNEXIONS
    if anti_robot and anti_robot_actif():
        scripts.append(TURNSTILE)
        cadres.append(TURNSTILE)
    regles = [
        "default-src 'self'",
        "base-uri 'none'",
        "object-src 'none'",
        "form-action 'self'",
        'script-src ' + ' '.join(scripts),
        "style-src 'self' 'unsafe-inline'",
        "font-src 'self'",
        'img-src ' + ' '.join(images),
        'connect-src ' + ' '.join(connexions),
    ]
    # Sans frame-src, les cadres suivent default-src 'self' : seul le défi de Cloudflare s'y ajoute
    if cadres:
        regles.append("frame-src 'self' " + ' '.join(cadres))
    # Ces deux règles n'ont d'effet que dans un vrai en-tête HTTP (fichiers
    # _headers et .htaccess) : dans la page, le navigateur les ignore.
    if entete:
        regles += ["frame-ancestors 'none'", 'upgrade-insecure-requests']
    return '; '.join(regles)


# La phrase d'accroche de l'accueil, sous « Livraison internationale »
ACCROCHE = ("Une adresse à Miami à votre nom, gratuite à l'ouverture du compte : achetez aux États-Unis, "
            "nous livrons en Haïti et à Santo Domingo. Délais annoncés, prix clairs, colis suivis de bout en bout.")


# Habillage d'un champ à trous de la maquette des conditions générales ([devise locale]…)
SP_TROU = "<span style=\"font-family:'IBM Plex Mono',monospace;font-size:15px;color:#8a93ac\">"


def attr_escape(s):
    return htmllib.escape(s, quote=False).replace('"', '&quot;')


def fail(msg):
    sys.exit('ERREUR : ' + msg)


# Le bloc « Mises à jour de la politique… » : la section de l'application se pose juste avant
CONF_REPERE = ('      <div style="margin-top:clamp(26px,3vw,36px);padding:clamp(22px,3vw,34px);border:1px solid #e7edf9;'
               'border-radius:20px;background:#fff;box-shadow:0 18px 40px -34px rgba(6,26,63,.4)">\n'
               '        <h3 style="font-size:clamp(20px,2.1vw,25px);line-height:1.2;font-weight:800">'
               'Mises à jour de la politique de confidentialité</h3>')


# Les briques des sections ajoutées à la politique de confidentialité, dans le style
# des autres blocs de la page (carte blanche, puces orange)
def puce(titre, texte):
    return ('        <div style="display:flex;gap:14px;align-items:flex-start">\n'
            '          <span style="flex:none;width:9px;height:9px;margin-top:9px;border-radius:50%;'
            'background:var(--accent);display:block"></span>\n'
            '          <p style="font-size:16px;line-height:1.7;color:#4a5878"><strong style="color:var(--ink);'
            f'font-weight:700">{titre}</strong> {texte}</p>\n'
            '        </div>\n')


para = '        <p style="margin-top:16px;font-size:16.5px;line-height:1.8;color:#4a5878">{}</p>\n'


def confidentialite_application():
    """La section « Application mobile » de la politique de confidentialité."""
    return (
        '      <div id="application" style="margin-top:clamp(26px,3vw,36px);padding:clamp(22px,3vw,34px);'
        'border:1px solid #e7edf9;border-radius:20px;background:#fff;box-shadow:0 18px 40px -34px rgba(6,26,63,.4)">\n'
        '        <h3 style="font-size:clamp(20px,2.1vw,25px);line-height:1.2;font-weight:800">'
        'Application mobile GoShip Express</h3>\n'
        + para.format("L'application GoShip Express, pour Android et iPhone, donne accès à votre espace client. "
                      "Elle traite les mêmes informations que votre compte en ligne, et rien de plus :")
        + '        <div style="margin-top:22px;padding:clamp(20px,2.4vw,26px);background:#f4f6fa;border-radius:14px;'
          'display:grid;gap:14px">\n'
        + puce('Compte et profil :', "nom, adresse e-mail, téléphone, pays, ville, adresse de livraison et code client. "
               "Si vous vous connectez avec Google, nous recevons de Google votre nom et votre adresse e-mail, rien d'autre.")
        + puce('Colis, pré-alertes et factures :', "description, poids, magasin, numéros de suivi, étapes du parcours, "
               "valeur déclarée, montants et paiements.")
        + puce('Notifications :', "pour vous prévenir de l'avancée de vos colis, l'application enregistre un identifiant "
               "de notification de votre téléphone, avec sa plateforme et sa langue. Il est effacé quand vous vous "
               "déconnectez.")
        + puce('Appareil photo :', "il sert uniquement à lire le code-barres d'un colis. Aucune photo ni vidéo n'est "
               "enregistrée ni envoyée.")
        + puce('Sur le téléphone :', "seules votre session, rangée dans le coffre-fort chiffré du téléphone, et la "
               "langue choisie sont gardées.")
        + (puce('Ce que l\'application ne fait pas :', "aucune publicité, aucun pistage publicitaire, aucune "
                "localisation, aucun accès à vos contacts ni à vos photos. Elle mesure seulement son usage, sans "
                "outil tiers, comme l'explique la section « Mesure de l'usage » ci-dessous.")
           if mesure_usage_active() else
           puce('Ce que l\'application ne fait pas :', "aucune publicité, aucun pistage, aucune mesure d'audience, aucune "
                "localisation, aucun accès à vos contacts ni à vos photos."))
        + '      </div>\n'
        + para.format("Ces informations sont hébergées par Supabase (base de données et connexion) et circulent "
                      "chiffrées (HTTPS). Les notifications passent par le service d'Expo puis par Firebase Cloud "
                      "Messaging (Google) sur Android, ou par le service de notifications d'Apple sur iPhone : ils ne "
                      "reçoivent que l'identifiant de notification et le texte du message. Un paiement en ligne se fait "
                      "sur le site de PayPal, selon sa propre politique.")
        + para.format("Supprimer votre compte : dans l'application, ouvrez <strong style=\"color:var(--ink);"
                      "font-weight:700\">Compte &gt; Supprimer mon compte</strong> ; sans l'application, utilisez la page "
                      "<a href=\"fermer-un-compte.html\" style=\"font-weight:700\">Fermer un compte</a>. Votre nom, votre "
                      "adresse e-mail, votre téléphone et votre adresse sont effacés, la connexion est bloquée et les "
                      "identifiants de notification sont supprimés. Les factures et l'historique des colis sont conservés "
                      "sans vos coordonnées, pour nos obligations comptables.")
        + '      </div>\n')


def confidentialite_usage():
    """La section « Mesure de l'usage », posée seulement quand mesureUsage est allumé
    (texte approuvé par le propriétaire le 10/12/2026 : docs/app-intelligence/D9-CONFIDENTIALITE.md
    §4). Chaque phrase correspond au code : outils/supabase-app-intelligence.sql (liste blanche,
    90 jours, 25 mois, effacement avec le compte), assets/js/usage.js (interrupteur, « Ne pas me
    suivre »), l'application (Compte > Mesure de l'usage)."""
    fort = '<strong style="color:var(--ink);font-weight:700">{}</strong>'
    return (
        '      <div id="usage" style="margin-top:clamp(26px,3vw,36px);padding:clamp(22px,3vw,34px);'
        'border:1px solid #e7edf9;border-radius:20px;background:#fff;box-shadow:0 18px 40px -34px rgba(6,26,63,.4)">\n'
        '        <h3 style="font-size:clamp(20px,2.1vw,25px);line-height:1.2;font-weight:800">'
        "Mesure de l'usage de l'application et de l'espace client</h3>\n"
        + para.format("Pour savoir si l'application et l'espace client vous rendent service (combien de personnes les "
                      "ouvrent, suivent leurs colis, consultent leurs factures, créent des pré-alertes) et les "
                      "améliorer, ils envoient à GoShip Express de courts signaux d'usage. Ils vont directement dans "
                      "notre propre base de données : aucun outil de mesure tiers n'est utilisé.")
        + '        <div style="margin-top:22px;padding:clamp(20px,2.4vw,26px);background:#f4f6fa;border-radius:14px;'
          'display:grid;gap:14px">\n'
        + puce('Ce qui est envoyé :', "le nom de l'action (ouverture, connexion, suivi consulté, factures consultées, "
               "pré-alerte créée, scanner ouvert, notification touchée…), son heure, la plateforme (Android, iPhone ou "
               "site) et la version de l'application, avec un numéro d'installation tiré au hasard au premier "
               "lancement. Ce numéro n'est ni l'identifiant publicitaire ni un identifiant de votre téléphone, et une "
               "réinstallation en crée un nouveau.")
        + puce('Ce qui n\'est jamais envoyé :', "le contenu de vos écrans (numéros de suivi, montants, descriptions, "
               "adresses), ce que vous saisissez, votre localisation, vos contacts ou vos photos. Nous n'enregistrons "
               "pas votre adresse IP avec ces signaux.")
        + puce('Avec ou sans compte :', "avant la connexion, seules l'ouverture de l'application et le début d'une "
               "inscription sont envoyés, sans lien avec une personne. Une fois connecté, les signaux sont rattachés "
               "à votre compte.")
        + puce('Qui les voit :', "uniquement la direction de GoShip Express, sous forme de totaux : aucun tableau ne "
               "montre une personne. Ils ne sont ni vendus, ni partagés, ni utilisés pour la publicité ou pour vous "
               "envoyer des offres.")
        + puce('Combien de temps :', "les signaux sont effacés après 90 jours ; les totaux par jour sont gardés "
               "25 mois.")
        + puce('Arrêter la mesure :', "à tout moment, dans l'application (" + fort.format("Compte &gt; Mesure de "
               "l'usage") + ") ou dans votre espace client en ligne. Sur le site, rien n'est envoyé si votre "
               "navigateur active « Global Privacy Control » ou « Ne pas me suivre ».")
        + puce('Supprimer votre compte', "efface aussi vos signaux d'usage ; seuls restent les totaux par jour, sans "
               "lien avec vous.")
        + '      </div>\n'
        + '      </div>\n')


def confidentialite_offres():
    """La section « Offres et nouvelles » : ce que fait le Centre de communication (candidates
    003, 006 et 012) quand un client accepte des offres par e-mail ou WhatsApp. Demandée par
    l'avis juridique du 25/11/2026 (politique de confidentialité fidèle aux traitements).
    Chaque phrase correspond à une règle du code : accord par canal donné dans le compte,
    retrait par le lien, STOP, le compte ou l'équipe, contact partagé exclu, empreintes."""
    return (
        '      <div id="offres" style="margin-top:clamp(26px,3vw,36px);padding:clamp(22px,3vw,34px);'
        'border:1px solid #e7edf9;border-radius:20px;background:#fff;box-shadow:0 18px 40px -34px rgba(6,26,63,.4)">\n'
        '        <h3 style="font-size:clamp(20px,2.1vw,25px);line-height:1.2;font-weight:800">'
        'Offres et nouvelles par e-mail et WhatsApp</h3>\n'
        + para.format("Nous ne vous envoyons d'offres ou de nouvelles que si vous l'avez accepté vous-même, canal "
                      "par canal, dans votre compte (rubrique « Offres et nouvelles »). Créer un compte, nous donner "
                      "votre adresse e-mail ou votre numéro, ou expédier un colis ne vaut pas accord.")
        + '        <div style="margin-top:22px;padding:clamp(20px,2.4vw,26px);background:#f4f6fa;border-radius:14px;'
          'display:grid;gap:14px">\n'
        + puce('Ce que nous gardons :', "le texte accepté et sa version, la langue, la date et le canal, avec une "
               "empreinte chiffrée de votre adresse ou de votre numéro, qui prouve votre accord sans les garder en "
               "clair ; puis, si vous le retirez, la date et la façon dont vous l'avez fait.")
        + puce('Retirer votre accord :', "à tout moment et sans frais : par le lien de désinscription au bas de "
               "chaque e-mail, en répondant « STOP » à un message WhatsApp, dans votre compte, ou en le demandant à "
               "notre équipe, par téléphone ou au comptoir. L'arrêt est immédiat pour le canal concerné.")
        + puce('Notifications de colis :', "elles sont distinctes des offres. Retirer votre accord ne les arrête "
               "pas, et elles ne contiennent jamais de publicité.")
        + puce('Numéro ou adresse partagés :', "si plusieurs comptes utilisent le même numéro ou la même adresse "
               "e-mail, nous n'y envoyons aucune offre.")
        + puce('Prestataires :', "les e-mails partent par Brevo, les messages WhatsApp par Meta (WhatsApp "
               "Business). Ils ne reçoivent que ce qu'il faut pour l'envoi : votre adresse ou votre numéro, votre "
               "prénom et le message.")
        + puce('Combien de temps :', "la preuve de votre accord est gardée tant qu'il est valable, puis cinq ans "
               "après son retrait, pour pouvoir la présenter en cas de litige. Votre refus, réduit à une empreinte "
               "chiffrée, est gardé tant que nous envoyons des offres, pour ne plus jamais vous en écrire.")
        + '      </div>\n'
        + '      </div>\n')


def confidentialite_anti_robot():
    """La section « Assistant du site et anti-robot », posée seulement quand l'anti-robot
    est réglé (turnstileSiteKey dans config.js). Ce qu'elle dit, le code le fait :
    assets/js/assistant-client.js (le défi n'est chargé que pour un visiteur, à l'ouverture de la
    fenêtre), outils/goship-ai/supabase/functions/_shared/turnstile.mjs (vérification du jeton),
    goship-ai-noyau.sql (conversations des visiteurs effacées après 30 jours)."""
    return (
        '      <div id="anti-robot" style="margin-top:clamp(26px,3vw,36px);padding:clamp(22px,3vw,34px);'
        'border:1px solid #e7edf9;border-radius:20px;background:#fff;box-shadow:0 18px 40px -34px rgba(6,26,63,.4)">\n'
        '        <h3 style="font-size:clamp(20px,2.1vw,25px);line-height:1.2;font-weight:800">'
        "Assistant du site et anti-robot</h3>\n"
        + para.format("Sans être connecté, vous pouvez poser une question à l'assistant du site (le bouton « Une question ? » en bas de chaque page). Pour "
                      "éviter qu'un robot ne l'occupe à la place de nos clients, la fenêtre de l'assistant fait passer "
                      "à votre navigateur une vérification de Cloudflare Turnstile (Cloudflare, Inc.) avant votre "
                      "première question. Elle est le plus souvent invisible ; une case à cocher n'apparaît qu'en cas "
                      "de doute.")
        + '        <div style="margin-top:22px;padding:clamp(20px,2.4vw,26px);background:#f4f6fa;border-radius:14px;'
          'display:grid;gap:14px">\n'
        + puce('Ce que reçoit Cloudflare :', "pendant la vérification, des informations techniques sur votre "
               "navigateur et votre appareil, et votre adresse IP. Cloudflare ne reçoit ni votre question, ni votre "
               "nom, ni rien de ce que vous écrivez à l'assistant.")
        + puce('Quand :', "seulement si vous ouvrez la fenêtre de l'assistant sans être connecté. Tant que vous ne "
               "l'ouvrez pas, aucune page ne la charge ; votre espace client et l'application ne la chargent jamais.")
        + puce('Vos questions :', "les conversations de l'assistant faites sans compte sont effacées après 30 jours.")
        + '      </div>\n'
        + para.format("Cloudflare traite ces informations pour faire la vérification, selon sa propre politique de "
                      "confidentialité.")
        + '      </div>\n')


def confidentialite_mesure():
    """La section « Mesure d'audience du site », posée seulement quand Google Analytics
    est réglé (googleAnalytics dans config.js) : la page ne dit jamais qu'on mesure
    quand on ne mesure pas, ni l'inverse. Ce qu'elle promet, assets/js/mesure.js le fait."""
    return (
        '      <div id="mesure" style="margin-top:clamp(26px,3vw,36px);padding:clamp(22px,3vw,34px);'
        'border:1px solid #e7edf9;border-radius:20px;background:#fff;box-shadow:0 18px 40px -34px rgba(6,26,63,.4)">\n'
        '        <h3 style="font-size:clamp(20px,2.1vw,25px);line-height:1.2;font-weight:800">'
        "Mesure d'audience du site</h3>\n"
        + para.format("Pour savoir combien de personnes visitent goshipexpress.net, quelles pages elles lisent et "
                      "comment elles nous ont trouvés, les pages publiques du site utilisent Google Analytics (Google "
                      "LLC). Il dépose des cookies de mesure dans votre navigateur et reçoit l'adresse de la page, la "
                      "page d'où vous venez, la langue, le type d'appareil et une localisation approximative (pays, ville).")
        + '        <div style="margin-top:22px;padding:clamp(20px,2.4vw,26px);background:#f4f6fa;border-radius:14px;'
          'display:grid;gap:14px">\n'
        + puce('Ce qui n\'est jamais envoyé :', "le contenu des formulaires, vos numéros de colis, et rien de votre "
               "espace client, du tableau de bord ni de l'application : la mesure ne fonctionne que sur les pages "
               "publiques du site.")
        + puce('L\'inscription :', "la page de création de compte ne charge Google Analytics qu'une fois votre compte "
               "créé, formulaire vidé, pour compter une inscription. Google ne reçoit ni votre nom, ni votre e-mail, "
               "ni rien de ce que vous avez saisi.")
        + puce('Les campagnes :', "si vous arrivez par une de nos publicités, l'adresse envoyée garde ses paramètres "
               "de campagne (utm_…, gclid) pour savoir quelle annonce vous a amené ; tous les autres sont retirés.")
        + puce('Pas de publicité :', "les signaux Google et la personnalisation des annonces sont désactivés.")
        + puce('Refuser la mesure :', "activez « Global Privacy Control » ou « Ne pas me suivre » dans votre "
               "navigateur : le site ne charge alors pas Google Analytics. Vous pouvez aussi effacer les cookies de "
               "goshipexpress.net.")
        + '      </div>\n'
        + para.format("Google conserve ces données le temps réglé dans notre compte Google Analytics (deux mois par "
                      "défaut, quatorze au plus), selon sa propre politique de confidentialité.")
        + '      </div>\n')



# La carte « Envoyer la demande » de la page « Fermer un compte » : la suppression depuis l'application se pose juste avant
FERMER_REPERE = ('      <div style="margin-top:clamp(26px,3vw,36px);padding:clamp(22px,3vw,34px);border:1px solid #e7edf9;'
                 'border-radius:20px;background:#fff;box-shadow:0 18px 40px -34px rgba(6,26,63,.4)">\n'
                 '        <h3 style="font-size:clamp(20px,2.1vw,25px);line-height:1.2;font-weight:800">'
                 'Envoyer la demande</h3>')


def fermer_depuis_application():
    """La carte « Depuis l'application GoShip Express » de la page « Fermer un compte ».
    Google Play exige, pour l'adresse de suppression du compte, une page qui nomme
    l'application, montre la marche à suivre et dit ce qui est supprimé et ce qui est gardé."""
    def puce(titre, texte):
        return ('        <div style="display:flex;gap:14px;align-items:flex-start">\n'
                '          <span style="flex:none;width:9px;height:9px;margin-top:9px;border-radius:50%;'
                'background:var(--accent);display:block"></span>\n'
                '          <p style="font-size:16px;line-height:1.7;color:#4a5878"><strong style="color:var(--ink);'
                f'font-weight:700">{titre}</strong> {texte}</p>\n'
                '        </div>\n')
    para = '        <p style="margin-top:16px;font-size:16.5px;line-height:1.8;color:#4a5878">{}</p>\n'
    return (
        '      <div id="application" style="margin-top:clamp(26px,3vw,36px);padding:clamp(22px,3vw,34px);'
        'border:1px solid #e7edf9;border-radius:20px;background:#fff;box-shadow:0 18px 40px -34px rgba(6,26,63,.4)">\n'
        '        <h3 style="font-size:clamp(20px,2.1vw,25px);line-height:1.2;font-weight:800">'
        "Depuis l'application GoShip Express</h3>\n"
        + para.format("Dans l'application GoShip Express (Android et iPhone), ouvrez l'onglet "
                      "<strong style=\"color:var(--ink);font-weight:700\">Compte</strong>, touchez "
                      "<strong style=\"color:var(--ink);font-weight:700\">Supprimer mon compte</strong>, puis confirmez. "
                      "La suppression est immédiate et définitive.")
        + '        <div style="margin-top:22px;padding:clamp(20px,2.4vw,26px);background:#f4f6fa;border-radius:14px;'
          'display:grid;gap:14px">\n'
        + puce('Supprimés :', "votre nom, votre adresse e-mail, votre téléphone, votre adresse de livraison, les "
               "identifiants de notification de vos téléphones et vos pré-alertes en attente. La connexion au compte "
               "est bloquée pour toujours et les sessions ouvertes sont fermées.")
        + puce('Conservés, sans vos coordonnées :', "les factures, les paiements et l'historique des colis, pour nos "
               "obligations comptables et douanières, pendant la durée exigée par la réglementation.")
        + '      </div>\n'
        + para.format("Un compte qui a encore des colis en route ou à retirer ne peut pas être supprimé tant qu'ils ne "
                      "vous ont pas été remis. Vous n'avez pas l'application ? Utilisez la demande ci-dessous.")
        + '      </div>\n')


def replace_once(s, old, new, page, count=1):
    n = s.count(old)
    if n != count:
        fail(f'{page}: attendu {count} occurrence(s) de {old[:90]!r}, trouvé {n}')
    return s.replace(old, new)


def sub_count(pattern, repl, s, page, count=1, flags=0):
    out, n = re.subn(pattern, repl, s, flags=flags)
    if n != count:
        fail(f'{page}: attendu {count} remplacement(s) pour {pattern[:90]!r}, trouvé {n}')
    return out


# --------------------------------------------------------------------------
# Transformation des balises ouvrantes (attributs)
# --------------------------------------------------------------------------
TAG_RE = re.compile(
    r'<([a-zA-Z][a-zA-Z0-9-]*)'
    r'((?:\s+[^\s=/>"\']+(?:\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s"\'=<>`]+))?)*)'
    r'\s*(/?)>')
ATTR_RE = re.compile(r'([^\s=/>"\']+)(?:\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s"\'=<>`]+)))?')


def parse_attrs(raw):
    attrs = []
    for m in ATTR_RE.finditer(raw):
        name = m.group(1)
        if m.group(2) is not None:
            val = m.group(2)
        elif m.group(3) is not None:
            val = m.group(3)
            if '"' in val:
                fail('valeur entre apostrophes contenant un guillemet : ' + val)
        else:
            val = m.group(4)
        attrs.append([name, val])
    return attrs


def serialize(tag, attrs, selfclose):
    parts = [tag]
    for name, val in attrs:
        parts.append(name if val is None else f'{name}="{val}"')
    return '<' + ' '.join(parts) + (' /' if selfclose else '') + '>'


def get_attr(attrs, name):
    for a in attrs:
        if a[0] == name:
            return a[1]
    return None


def set_attr(attrs, name, val, before=None):
    for a in attrs:
        if a[0] == name:
            a[1] = val
            return
    if before:
        for i, a in enumerate(attrs):
            if a[0] == before:
                attrs.insert(i, [name, val])
                return
    attrs.append([name, val])


def del_attr(attrs, name):
    attrs[:] = [a for a in attrs if a[0] != name]


def add_class(attrs, cls):
    cur = get_attr(attrs, 'class')
    if cur:
        if cls not in cur.split():
            set_attr(attrs, 'class', cur + ' ' + cls)
    else:
        # la classe est placée avant le style pour rester lisible
        set_attr(attrs, 'class', cls, before='style')


def unsplash_srcset(src, largeurs=(640, 960, 1280, 1600, 2000)):
    m = re.search(r'([?&](?:amp;)?)w=(\d+)', src)
    maxw = int(m.group(2))
    widths = [w for w in largeurs if w < maxw] + [maxw]
    return ', '.join(re.sub(r'w=\d+', f'w={w}', src) + f' {w}w' for w in widths)


def unsplash_tailles(src, style):
    """srcset et sizes d'une photo Unsplash : le téléphone prend la largeur qu'il affiche.

    Sans srcset, un téléphone téléchargeait la photo d'une carte en 900 px de large
    et celle d'un bandeau en 1 200 à 2 000 px (contrôle qualité du 16/11/2026,
    affichage le plus lent : 4 à 5 s). La largeur d'origine reste la plus grande
    proposée : un écran large n'y perd rien. Une photo en fond (position:absolute,
    inset:0) occupe toute la largeur ; une photo de carte (900 px au plus), la
    largeur de l'écran sur un téléphone et la moitié au plus sur un ordinateur ;
    les autres, toute la largeur."""
    m = re.search(r'[?&;]w=(\d+)', src)
    if not m:
        return None
    maxw = int(m.group(1))
    if 'position:absolute;inset:0' in style.replace(' ', ''):
        return unsplash_srcset(src), '100vw'
    if maxw <= 900:
        return unsplash_srcset(src, (480, 720)), '(max-width: 700px) 100vw, 50vw'
    return unsplash_srcset(src, (640, 960, 1280)), '100vw'


# Photos principales servies par le site plutôt que par Unsplash (décision du CEO du
# 17/11/2026). Celle de l'accueil attendait 1,7 s avant de commencer à se télécharger sur
# un téléphone (nouvelle connexion vers images.unsplash.com), et pesait 303 Ko en 960 px :
# copiée dans assets/img/photos en WebP qualité 50 (118 Ko en 960 px ; un dégradé presque
# opaque la recouvre aux trois quarts), elle part avec la page. La licence d'Unsplash
# permet de servir la photo depuis le site. Une photo de plus : ses cinq largeurs
# (640 à 2 000 px) dans assets/img/photos, puis son nom ici. Seule la photo en fond
# d'une section (position:absolute;inset:0) est concernée ; ses autres usages, comme
# la carte du blog, restent chez Unsplash.
PHOTOS_LOCALES = {'photo-1724597500306-a4cbb7d1324e': 'accueil-porte-conteneurs'}
PHOTOS_LOCALES_LARGEURS = (640, 960, 1280, 1600, 2000)


def photo_locale(src, style):
    """(src, srcset) de la copie servie par le site, ou None."""
    m = re.search(r'/(photo-[0-9a-f]+-[0-9a-f]+)\?', src)
    nom = PHOTOS_LOCALES.get(m.group(1)) if m else None
    if not nom or 'position:absolute;inset:0' not in style.replace(' ', ''):
        return None
    chemin = 'assets/img/photos/' + nom + '-{}.webp'
    return (chemin.format(PHOTOS_LOCALES_LARGEURS[-1]),
            ', '.join(f'{chemin.format(w)} {w}w' for w in PHOTOS_LOCALES_LARGEURS))


def transform_tag(tag, attrs, page):
    changed = False

    hover = get_attr(attrs, 'style-hover')
    if hover is not None:
        if hover not in HOVER_NAMES:
            fail(f'{page}: style de survol inconnu {hover!r}')
        USED_HOVERS.add(hover)
        del_attr(attrs, 'style-hover')
        add_class(attrs, HOVER_NAMES[hover])
        changed = True

    for junk in ('data-path-to-node', 'data-index-in-node'):
        if get_attr(attrs, junk) is not None:
            del_attr(attrs, junk)
            changed = True

    href = get_attr(attrs, 'href')
    if tag == 'a' and href:
        path, _, frag = href.partition('#')
        if path in LINK_MAP:
            set_attr(attrs, 'href', LINK_MAP[path] + ('#' + frag if frag else ''))
            changed = True
        elif path.endswith('.dc.html'):
            fail(f'{page}: lien vers une page inconnue {href}')
        if href.startswith('http') and get_attr(attrs, 'target') is None:
            set_attr(attrs, 'target', '_blank', before='style')
            set_attr(attrs, 'rel', 'noopener', before='style')
            changed = True

    if tag == 'span' and 'Material Symbols' in (get_attr(attrs, 'style') or '') and get_attr(attrs, 'translate') is None:
        set_attr(attrs, 'translate', 'no', before='style')
        changed = True

    if tag == 'img':
        src = get_attr(attrs, 'src')
        style = get_attr(attrs, 'style') or ''
        if src in IMG_MAP:
            new, w, h = IMG_MAP[src]
            if w is None:
                # icônes décoratives à côté d'un titre : pas de texte alternatif
                set_attr(attrs, 'alt', '')
            if src == 'goship-logo.png' and 'position:absolute' in style:
                new, w, h = 'assets/img/logo-goship-grand.png', 640, 214
            set_attr(attrs, 'src', new)
            if w and get_attr(attrs, 'width') is None:
                set_attr(attrs, 'width', str(w), before='style')
                set_attr(attrs, 'height', str(h), before='style')
            changed = True
        elif src and 'images.unsplash.com' in src and photo_locale(src, style):
            locale, srcset = photo_locale(src, style)
            set_attr(attrs, 'src', locale)
            set_attr(attrs, 'srcset', srcset, before='alt')
            set_attr(attrs, 'sizes', '100vw', before='alt')
            changed = True
        elif src and 'images.unsplash.com' in src:
            tailles = unsplash_tailles(src, style)
            if tailles and get_attr(attrs, 'srcset') is None:
                set_attr(attrs, 'srcset', tailles[0], before='alt')
                set_attr(attrs, 'sizes', tailles[1], before='alt')
                changed = True
        elif src and not src.startswith('assets/'):
            fail(f'{page}: image non gérée {src}')
        if get_attr(attrs, 'loading') == 'lazy' and get_attr(attrs, 'decoding') is None:
            set_attr(attrs, 'decoding', 'async', before='style')
            changed = True

    return changed


def transform_tags(body, page):
    def repl(m):
        tag, raw, selfclose = m.group(1).lower(), m.group(2), m.group(3)
        attrs = parse_attrs(raw)
        if transform_tag(tag, attrs, page):
            return serialize(m.group(1), attrs, bool(selfclose))
        return m.group(0)
    return TAG_RE.sub(repl, body)


# --------------------------------------------------------------------------
# <sc-if> (rendu conditionnel de la maquette)
# --------------------------------------------------------------------------
SCIF_OPEN = re.compile(r'<sc-if\s+value="\{\{\s*(\w+)\s*\}\}"[^>]*>')


def process_scif(s, rules, page):
    out, pos = [], 0
    while True:
        m = SCIF_OPEN.search(s, pos)
        if not m:
            out.append(s[pos:])
            return ''.join(out)
        out.append(s[pos:m.start()])
        depth, i = 1, m.end()
        while depth:
            nxt_open = SCIF_OPEN.search(s, i)
            nxt_close = s.find('</sc-if>', i)
            if nxt_close == -1:
                fail(f'{page}: <sc-if> non fermé')
            if nxt_open and nxt_open.start() < nxt_close:
                depth += 1
                i = nxt_open.end()
            else:
                depth -= 1
                close_at = nxt_close
                i = nxt_close + len('</sc-if>')
        name = m.group(1)
        if name not in rules:
            fail(f'{page}: condition sc-if non gérée {name}')
        inner = process_scif(s[m.end():close_at], rules, page)
        out.append(rules[name](inner))
        pos = i


def add_attrs_to_first(extra):
    def rule(inner):
        return re.sub(r'<([a-zA-Z][a-zA-Z0-9-]*)(\s)', lambda m: f'<{m.group(1)} {extra}{m.group(2)}', inner, count=1)
    return rule


TRACK_RESULT = '''
      <div data-track-result hidden tabindex="-1" style="margin-top:32px;border-top:1px dashed #dbe2ef;padding-top:28px">
        <div class="gs-suivi" data-track-etat="trouve" hidden>
          <div class="gs-suivi__tete">
            <span class="gs-suivi__ref" data-track-ref translate="no"></span>
            <span class="gs-badge" data-track-statut></span>
            <span class="gs-suivi__maj" data-track-maj></span>
          </div>
          <ol class="gs-etapes gs-etapes--large" data-track-etapes>
            <li>Reçu</li>
            <li>Emballé</li>
            <li>Embarqué</li>
            <li>Distribution</li>
            <li>Succursale</li>
            <li>Disponible</li>
            <li>Livré</li>
          </ol>
          <ol class="gs-chrono gs-chrono--suivi" data-track-historique></ol>
          <p class="gs-suivi__plus">Suivez tous vos colis en temps réel depuis votre espace client : <a href="connexion.html">se connecter</a> ou <a href="inscription.html">créer un compte</a>.</p>
        </div>
        <div class="gs-suivi" data-track-etat="introuvable" hidden>
          <p class="gs-suivi__titre">Aucun colis ne correspond à cette référence.</p>
          <p>Vérifiez le numéro de colis : il commence par GSE- et figure sur votre étiquette et dans votre espace client. Vous pouvez aussi saisir le numéro de suivi du vendeur. Un colis tout juste expédié apparaît dès sa réception à Miami. <a data-track-link href="https://wa.me/''' + WHATSAPP + '''" target="_blank" rel="noopener">Écrire sur WhatsApp</a></p>
        </div>
        <div class="gs-suivi" data-track-etat="transporteur" hidden>
          <p class="gs-suivi__titre">C'est un numéro de transporteur.</p>
          <p>Connectez-vous et ajoutez-le à vos colis en route pour le suivre : vous verrez où il en est chez le transporteur, jusqu'à son arrivée à notre entrepôt de Miami. <a href="mon-compte.html">Mes colis en route</a></p>
        </div>
        <div class="gs-suivi" data-track-etat="commande" hidden>
          <p class="gs-suivi__titre">Ceci ressemble à un numéro de commande.</p>
          <p>Entrez le numéro de suivi du transporteur, indiqué dans les détails d'expédition de votre commande, ou le numéro de colis GoShip (GSE-…).</p>
        </div>
        <div class="gs-suivi" data-track-etat="code-client" hidden>
          <p class="gs-suivi__titre">Ceci est un code client.</p>
          <p>Connectez-vous à votre espace client pour voir tous les colis rattachés à votre compte. <a href="connexion.html">Se connecter</a></p>
        </div>
        <div data-track-etat="whatsapp" hidden>
          <div style="display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center">
            <span data-track-ref style="font-family:'IBM Plex Mono',monospace;font-size:14px;font-weight:600;background:var(--ink);color:#fff;padding:8px 13px;border-radius:8px"></span>
            <span style="font-size:14.5px;font-weight:700;color:var(--accent2)">Demande de suivi préparée dans WhatsApp</span>
            <span style="font-family:'IBM Plex Mono',monospace;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#8a93ac">Réponse Lun–Sam · 8h–18h</span>
          </div>
          <p style="margin-top:14px;font-size:14.5px;color:#55627e">Envoyez le message dans WhatsApp : notre équipe vous répond avec chaque étape de votre colis, de la réception à Medley jusqu'à la livraison. WhatsApp ne s'est pas ouvert ? <a data-track-link href="https://wa.me/''' + WHATSAPP + '''" target="_blank" rel="noopener" style="font-weight:700">Ouvrir WhatsApp</a> ou appelez le <a href="tel:''' + PHONE_TEL + '''" style="font-weight:700;white-space:nowrap">''' + PHONE_TXT + '''</a>.</p>
        </div>
      </div>
    '''

SCIF_RULES = {
    'showTracking': lambda inner: inner,
    'showPricing': lambda inner: inner,
    'notSent': lambda inner: inner,
    'copied': add_attrs_to_first('data-copy-feedback hidden role="status"'),
    'sent': add_attrs_to_first('data-form-success hidden tabindex="-1"'),
    'trackResult': lambda inner: TRACK_RESULT,
}


# --------------------------------------------------------------------------
# Transformations spécifiques
# --------------------------------------------------------------------------
HEADER_OPEN = ('<header style="position:sticky;top:0;z-index:60;background:rgba(6,26,63,.95);'
               'backdrop-filter:blur(16px);border-bottom:1px solid rgba(255,255,255,.1)">')
HEADER_BAR = ('<div style="max-width:1320px;margin:0 auto;padding:14px 28px;display:flex;flex-wrap:wrap;'
              'align-items:center;gap:14px 28px;justify-content:space-between">')
NAV_OPEN = '<nav style="display:flex;align-items:center;gap:30px;flex-wrap:wrap;font-size:15px;font-weight:600">'
ACTIONS_OPEN = '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px">'
HEADER_PHONE = '<a href="tel:+18495386262" style="display:flex;align-items:center;gap:11px;color:#fff;white-space:nowrap">'
MOBILE_ACTIONS = f'''
    <div class="gs-mobile-actions">
      <!--langues:mobile--><!--/langues-->
      <a class="gs-call" href="tel:{PHONE_TEL}" aria-label="Appeler Goship Express au {PHONE_TXT}">☎</a>
      <button class="gs-burger" type="button" data-menu-toggle aria-expanded="false" aria-controls="menu-principal" aria-label="Ouvrir le menu"><span></span><span></span><span></span></button>
    </div>'''


def transform_header(body, page):
    start = body.find('<header')
    end = body.find('</header>') + len('</header>')
    h = body[start:end]
    h = replace_once(h, HEADER_OPEN, HEADER_OPEN.replace('<header ', '<header class="gs-header" data-header '), page)
    h = replace_once(h, HEADER_BAR, HEADER_BAR.replace('<div ', '<div class="gs-header__bar" '), page)
    # logo -> lien d'accueil + boutons mobiles juste après
    m = re.search(r'<a href="(#top|Goship%20Express\.dc\.html)" style="display:flex;align-items:center;flex:none">', h)
    if not m:
        fail(page + ': logo introuvable')
    logo_close = h.find('</a>', m.end()) + len('</a>')
    logo = h[m.start():logo_close].replace(
        '<a href=', '<a class="gs-logo" aria-label="Goship Express — Accueil" href=', 1)
    # Le logo ramène à l'accueil depuis toutes les pages (la maquette pointait
    # parfois vers #top) ; sur l'accueil il remonte en haut de page.
    logo = re.sub(r'href="[^"]*"', 'href="#top"' if page == 'index.html' else 'href="Goship%20Express.dc.html"', logo, count=1)
    h = h[:m.start()] + logo + MOBILE_ACTIONS + h[logo_close:]
    h = replace_once(h, NAV_OPEN, NAV_OPEN.replace(
        '<nav ', '<nav class="gs-nav" id="menu-principal" aria-label="Navigation principale" '), page)
    h = replace_once(h, ACTIONS_OPEN, ACTIONS_OPEN.replace('<div ', '<div class="gs-actions" ')
                     + '\n      <!--langues:desktop--><!--/langues-->', page)
    h = replace_once(h, HEADER_PHONE, HEADER_PHONE.replace('<a ', '<a class="gs-header-phone" '), page)
    # « Demander un devis » devient « Créer mon compte » (« Mon compte » une fois connecté). Un seul
    # libellé pour l'ouverture d'un compte, partout (contrôle qualité du 16/11/2026 : l'accueil en
    # avait trois — « Créer un compte », « Créer mon compte », « Ouvrir mon compte gratuitement »)
    h = sub_count(r'<a href="(?:Contacts\.dc\.html)?#contact" (style="[^"]*" style-hover="[^"]*")>Demander un devis</a>',
                  r'<a class="gs-connexion-mobile" href="connexion.html" data-session="non">Se connecter</a>\n'
                  r'      <a href="inscription.html" class="gs-cta" data-session="non" \1>Créer mon compte</a>\n'
                  r'      <a href="mon-compte.html" class="gs-cta" data-session="oui" hidden \1>Mon compte</a>', h, page)
    # page active
    nav_start = h.find('<nav ')
    nav_end = h.find('</nav>')
    nav = h[nav_start:nav_end]
    nav, n = re.subn(r'<a (href="[^"]*") style="color:var\(--accent\)"', r'<a \1 aria-current="page" style="color:var(--accent)"', nav)
    if n > 1:
        fail(page + ': plusieurs liens actifs dans le menu')
    h = h[:nav_start] + nav + h[nav_end:]
    return body[:start] + h + body[end:]


def transform_topbar(body, page):
    """Bandeau du haut : accès à l'espace client.

    Sur mobile, adresse, e-mail et horaires sont masqués (ils restent dans le pied de page
    et sur la page Contacts) : il ne reste que « Se connecter » et le bouton « Créer un
    compte ». Les classes posées ici servent aux règles de site.css.
    """
    fin = body.find('<header')
    haut = body[:fin]
    haut = replace_once(haut, '<div style="max-width:1320px;margin:0 auto;padding:12px 28px;',
                        '<div class="gs-bandeau__ligne" style="max-width:1320px;margin:0 auto;padding:12px 28px;', page)
    haut = replace_once(haut, '<span style="display:flex;align-items:center;gap:10px"><span style="width:6px;',
                        '<span class="gs-bandeau-info" style="display:flex;align-items:center;gap:10px"><span style="width:6px;', page)
    haut = replace_once(haut, '<span style="color:#dde5f8">', '<span class="gs-bandeau-info" style="color:#dde5f8">', page)
    haut = sub_count(r'<span>(Lun–Sam[^<]*)</span>', r'<span class="gs-bandeau-info">\1</span>', haut, page)
    haut = sub_count(r'<div (style="display:flex;flex-wrap:wrap;gap:8px 26px;align-items:center">)(.*?)\s*</div>',
                     lambda m: '<div class="gs-bandeau__actions" ' + m.group(1) + m.group(2).rstrip()
                     + '\n      <a class="gs-bandeau-compte" href="connexion.html" data-session="non">[[ico:user]]Se connecter</a>'
                     + '\n      <a class="gs-bandeau-compte" href="mon-compte.html" data-session="oui" hidden>[[ico:user]]Mon compte</a>'
                     + '\n      <a class="gs-bandeau-inscription" href="inscription.html" data-session="non">Créer mon compte</a>'
                     + '\n    </div>',
                     haut, page, flags=re.S)
    return poser_icones_petites(haut) + body[fin:]


def poser_icones_petites(s):
    return re.sub(r'\[\[ico:([a-z-]+)\]\]', lambda m: icone(m.group(1), 14), s)


WHY_SCROLL = '<div style="max-width:1200px;margin:clamp(20px,2.4vw,36px) auto 0;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch">'
WHY_BOX = '<div style="position:relative;width:100%;min-width:880px;aspect-ratio:1200/900;container-type:inline-size">'
WHY_PHOTO = '<div style="position:absolute;left:30.83%;top:32.2%;width:38.33%;aspect-ratio:1;border-radius:50%;overflow:hidden;box-shadow:0 40px 80px -42px rgba(6,26,63,.6)">'


def transform_why(body, page):
    if WHY_BOX not in body:
        return body
    body = replace_once(body, WHY_SCROLL, WHY_SCROLL.replace('<div ', '<div class="gs-why-scroll" '), page)
    body = replace_once(body, WHY_BOX, WHY_BOX.replace('<div ', '<div class="gs-why" '), page)
    body = replace_once(body, WHY_PHOTO, WHY_PHOTO.replace('<div ', '<div class="gs-why-photo" '), page)
    start = body.find('class="gs-why" ')
    end = body.find('</section>', start)
    sec = body[start:end]
    sec = sub_count(r'<div (style="position:absolute;[^"]*pointer-events:none")', r'<div class="gs-why-deco" \1', sec, page, 2)
    sec = sub_count(r'<div (style="position:absolute;[^"]*transition:transform \.4s cubic-bezier\(\.2,\.7,\.3,1\)" style-hover="transform:translateY\(-10px\)")',
                    r'<div class="gs-why-item" \1', sec, page, 5)
    sec = sub_count(r'<div (style="flex:none;width:clamp\(58px,10\.67cqw,128px\)[^"]*" style-hover="transform:scale\(1\.09\))',
                    r'<div class="gs-why-icon" \1', sec, page, 5)
    return body[:start] + sec + body[end:]


def transform_slots(body, page):
    def repl(m):
        sid, style = m.group(1), m.group(2)
        if sid in SLOT_IMAGES:
            src, w, h, pos, alt = SLOT_IMAGES[sid]
            return (f'<img src="{src}" alt="{attr_escape(alt)}" width="{w}" height="{h}" loading="lazy" decoding="async" '
                    f'style="display:block;{style};object-fit:cover;object-position:{pos}">')
        if sid in AVATAR_INITIALS:
            return f'<span class="gs-avatar" aria-hidden="true" translate="no" style="{style}">{AVATAR_INITIALS[sid]}</span>'
        fail(f'{page}: image-slot inconnu {sid}')
    return re.sub(r'<image-slot id="([^"]+)" shape="[^"]*" style="([^"]*)" placeholder="[^"]*"></image-slot>', repl, body)


LV_CARD = (r'\s*<div style="background:#fff;border:1px solid #e3e8f2;border-radius:var\(--r\);overflow:hidden;[^"]*"[^>]*>'
           r'\s*<div style="position:relative">\s*<span [^>]*>LV</span>\s*</div>\s*</div>')

PARALLAXE = [
    ('position:absolute;left:clamp(-14px,-1vw,0px);bottom:-30px;', '-0.06'),
    ('position:absolute;top:26px;right:-22px;', '0.1'),
    ('position:absolute;top:-40px;right:-40px;', '0.12'),
]

VALEUR_ADRESSE = '<span style="padding:18px 20px;font-size:16px;color:#5b6782">'
LIGNE_GRILLE = '<div style="display:grid;grid-template-columns:minmax(120px,38%) 1fr;border-bottom:1px solid #eef2f9">'
LIGNE_ZIP = (LIGNE_GRILLE + '\n'
             '          <span style="padding:18px 20px;font-weight:800;font-size:16px;color:var(--accent);border-right:1px solid #eef2f9">Zip Code</span>\n'
             '          ' + VALEUR_ADRESSE + '33166</span>\n'
             '        </div>\n')
LIGNE_PAYS = (LIGNE_GRILLE + '\n'
              '          <span style="padding:18px 20px;font-weight:800;font-size:16px;color:var(--accent);border-right:1px solid #eef2f9">Country</span>\n'
              '          <span translate="no" style="padding:18px 20px;font-size:16px;color:#5b6782">United States</span>\n'
              '        </div>\n')


HONEYPOT = '<input class="gs-hp" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">'


# --------------------------------------------------------------------------
# Section « Application mobile » (bas de la page d'accueil)
# --------------------------------------------------------------------------
# Les trois téléphones ne sont pas des photos : ce sont les écrans de
# l'application refaits en HTML, avec ses vraies couleurs (application-mobile/
# lib/theme.js). Ils restent donc nets sur tous les écrans, se traduisent avec
# le reste du site et ne pèsent rien à charger.

LOGO_PLAY = ('<svg class="gs-store__logo" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" '
             'aria-hidden="true" focusable="false">'
             '<path d="M4.5 3.1c-.3.3-.5.8-.5 1.4v15c0 .6.2 1.1.5 1.4l.1.1 8.4-8.4v-.2L4.6 3l-.1.1z"/>'
             '<path d="m16.2 15.4-2.8-2.8v-.2l2.8-2.8.1.1 3.3 1.9c.9.5.9 1.4 0 1.9l-3.4 1.9z"/>'
             '<path d="m16.3 15.3-2.9-2.9-8.9 9c.3.3.8.3 1.4 0l10.4-6.1"/>'
             '<path d="M18.9 8.1 8.5 2.1c-.6-.3-1.1-.3-1.4 0l8.9 8.9 2.9-2.9z"/></svg>')

LOGO_POMME = ('<svg class="gs-store__logo" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" '
              'aria-hidden="true" focusable="false">'
              '<path d="M17.2 12.6c0-2.4 1.9-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.5-.2-2.8.9-3.5.9-.7 0-1.8-.9-3-.8-1.6 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.4 1.2 0 1.6-.8 3-.8s1.8.8 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.7-.1 0-2.5-1-2.5-3.6z"/>'
              '<path d="M14.8 5.9c.6-.8 1.1-1.9 1-3-.9 0-2.1.6-2.8 1.4-.6.7-1.1 1.9-1 2.9 1 .1 2.1-.5 2.8-1.3z"/></svg>')


def ajouter_second_numero(body, page):
    """Ajoute la carte du second numéro sur la page Contacts.

    On recopie la carte existante au lieu d'en réécrire le style : si la
    maquette change de couleurs ou d'espacements, la seconde carte suit toute
    seule. Elle porte « TÉLÉPHONE » et non « TÉLÉPHONE & WHATSAPP » : on ne
    promet WhatsApp que sur le numéro où il répond.
    """
    # La page porte deux liens « tel: » : celui de l'en-tête (« APPELEZ-NOUS »)
    # et celui de la section Contact. C'est le second qu'on veut, reconnu à son
    # libellé.
    LIBELLE = 'TÉLÉPHONE &amp; WHATSAPP'
    cartes = [m.group(0) for m in
              re.finditer(r'<a href="tel:' + re.escape(PHONE_TEL) + r'"[\s\S]*?</a>', body)
              if LIBELLE in m.group(0)]
    if len(cartes) != 1:
        fail('%s : %d carte(s) « %s » trouvée(s), une seule attendue' % (page, len(cartes), LIBELLE))
    carte = cartes[0]
    for morceau in (PHONE_TEL, PHONE_TXT, LIBELLE):
        if carte.count(morceau) != 1:
            fail('%s : %r attendu une seule fois dans la carte téléphone' % (page, morceau))
    seconde = (carte.replace(PHONE_TEL, PHONE2_TEL)
                    .replace(PHONE_TXT, PHONE2_TXT)
                    .replace(LIBELLE, 'TÉLÉPHONE'))
    return body.replace(carte, carte + '\n        ' + seconde, 1)


def lien_app_store():
    """La fiche App Store (appStoreLien dans config.js), '' tant que l'application n'y est pas."""
    lien = reglage('appStoreLien')
    return lien if lien.startswith('https://') else ''


def bouton_store(magasin, logo, nom, mini=False, lien=''):
    """Bouton d'une boutique. Un seul libellé dans la page, celui de l'état réel :
    « Bientôt sur » sans adresse dans config.js (un simple badge, pas un lien), «
    Disponible sur » avec. Les deux côte à côte, l'un masqué, se lisaient « Coming soon
    toAvailable onApp Store » pour Google, les lecteurs d'écran et les aperçus de
    liens. L'espace entre les deux lignes n'est pas affiché (colonne flex) mais garde
    « Bientôt sur App Store » lisible comme texte."""
    classe = 'gs-store gs-store--mini' if mini else 'gs-store'
    texte = (f'<span class="gs-store__texte">'
             f'<small>{"Disponible sur" if lien else "Bientôt sur"}</small> '
             f'<strong translate="no">{nom}</strong></span>')
    if lien:
        return (f'<a class="{classe}" data-store="{magasin}" href="{attr_escape(lien)}" target="_blank" '
                f'rel="noopener">{logo}{texte}</a>')
    return f'<span class="{classe}" data-store="{magasin}">{logo}{texte}</span>'


def lien_google_play():
    """La fiche Google Play (googlePlayLien dans config.js), '' tant que l'application n'y est pas."""
    lien = reglage('googlePlayLien')
    return lien if lien.startswith('https://') else ''


def badge_google_play(lien, mini=False):
    """Le badge officiel de Google, exigé par sa charte dès que l'application est en ligne
    (le logo redessiné de LOGO_PLAY ne sert plus qu'à « Bientôt sur »). L'image est celle
    que Google fournit, sans retouche, dans la langue de la page : traduire.py remplace
    google-play-fr par -en ou -es ; Google n'en fait pas en créole, la page ht garde le
    français."""
    classe = 'gs-play gs-play--mini' if mini else 'gs-play'
    return (f'<a class="{classe}" data-store="android" href="{attr_escape(lien)}" target="_blank" rel="noopener">'
            '<img src="assets/img/boutiques/google-play-fr.png" alt="Disponible sur Google Play" '
            'width="646" height="250"></a>')


def boutons_stores(mini=False):
    lien = lien_google_play()
    android = badge_google_play(lien, mini) if lien else bouton_store('android', LOGO_PLAY, 'Google Play', mini)
    return (android
            + ('\n        ' if mini else '\n      ')
            + bouton_store('ios', LOGO_POMME, 'App Store', mini, lien_app_store()))


def phrase_attente():
    """Sous les boutons, tant qu'une boutique manque ; rien quand les deux sont prêtes."""
    if lien_google_play() and lien_app_store():
        return ''
    if lien_google_play():
        return ("Sur iPhone, l'application arrive bientôt sur l'App Store. En attendant, tout le suivi "
                "est déjà dans votre espace client.")
    return ("L'application arrive sur les deux boutiques. En attendant, tout le suivi est déjà dans "
            "votre espace client.")


# Les trois écrans de l'application, dessinés aux mesures de l'application par
# outils/ecrans-app/ecrans.py. Les images valent mieux que du HTML ici : ce sont
# les vrais écrans, ils ne peuvent pas se décaler d'un navigateur à l'autre, et
# celui du milieu est posé un peu plus haut que les deux autres.
ECRANS = [
    ('colis', "Le suivi d'un colis dans l'application : son statut, son avancement et ses étapes", ''),
    ('accueil', "L'accueil de l'application : votre adresse à Miami et vos derniers colis",
     ' gs-tel--centre'),
    ('prealerte', "La pré-alerte dans l'application : annoncer un achat avant son arrivée à Miami", ''),
]


def telephones():
    return '\n'.join(
        f'      <figure class="gs-tel{classe}">\n'
        f'        <img src="assets/img/app-ecran-{nom}.webp" width="660" height="1384"'
        f' loading="lazy" decoding="async" alt="{alt}">\n'
        f'      </figure>'
        for nom, alt, classe in ECRANS)


# Petits éléments qui flottent autour des téléphones (purement décoratifs)
DECOR = (
    '    <span class="gs-decor gs-decor--pastille gs-decor--a" aria-hidden="true" translate="no">USA</span>\n'
    '    <span class="gs-decor gs-decor--pastille gs-decor--b" aria-hidden="true" translate="no">HT</span>\n'
    '    <span class="gs-decor gs-decor--pastille gs-decor--c" aria-hidden="true" translate="no">DO</span>\n'
    '    <svg class="gs-decor gs-decor--avion" viewBox="0 0 26 20" width="26" height="20" aria-hidden="true" '
    'focusable="false"><path d="M0 0 26 10 0 20 6 10Z" fill="currentColor"/></svg>\n'
    '    <svg class="gs-decor gs-decor--boucle" viewBox="0 0 44 30" width="44" height="30" fill="none" '
    'aria-hidden="true" focusable="false"><path d="M2 28C2 10 16 2 26 8s2 18 10 18 6-14 6-14" '
    'stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>\n'
    '    <span class="gs-decor gs-decor--point gs-decor--p1" aria-hidden="true"></span>\n'
    '    <span class="gs-decor gs-decor--point gs-decor--p2" aria-hidden="true"></span>'
)

# Ligne pointillée et petits avions au bas de la section, comme un trajet
TRACE = (
    '  <svg class="gs-app__trace" viewBox="0 0 1440 120" fill="none" aria-hidden="true" focusable="false" '
    'preserveAspectRatio="none">\n'
    '    <path d="M-20 74C180 18 330 104 560 78S900 8 1080 50s260 44 380 8" stroke="rgba(255,255,255,.28)" '
    'stroke-width="2.5" stroke-linecap="round" stroke-dasharray="11 13"/>\n'
    '  </svg>\n'
    '  <span class="gs-app__avions" aria-hidden="true">\n'
    '    <svg viewBox="0 0 26 20" width="26" height="20" focusable="false"><path d="M0 0 26 10 0 20 6 10Z" '
    'fill="currentColor"/></svg>\n'
    '    <svg viewBox="0 0 26 20" width="26" height="20" focusable="false"><path d="M0 0 26 10 0 20 6 10Z" '
    'fill="currentColor"/></svg>\n'
    '    <svg viewBox="0 0 26 20" width="26" height="20" focusable="false"><path d="M0 0 26 10 0 20 6 10Z" '
    'fill="currentColor"/></svg>\n'
    '  </span>'
)


def section_application():
    attente = f'    <p class="gs-app__attente">{phrase_attente()}</p>\n' if phrase_attente() else ''
    html = f'''
<section id="application" class="gs-app">
  <div class="gs-app__halo" aria-hidden="true"></div>
  <div class="gs-app__dedans">
    <span class="gs-app__oeil">Application mobile</span>
    <h2 class="gs-app__titre">Vos colis dans votre poche</h2>
    <p class="gs-app__texte">Suivez chaque étape en direct, recevez une notification dès qu'un colis change d'état et annoncez vos achats avant même leur arrivée à Miami. Gratuite, en français, créole, anglais et espagnol.</p>
    <div class="gs-stores">
    {boutons_stores()}
    </div>
{attente}{DECOR}
    <div class="gs-app__telephones">
{telephones()}
    </div>
  </div>
{TRACE}
</section>
'''
    return poser_icones(html)



# --------------------------------------------------------------------------
# Trajet en pointillés au bas de chaque section
# --------------------------------------------------------------------------
# Le même motif que la section de l'application, repris partout : un fil
# pointillé qui ondule d'une section à l'autre, comme un colis qui voyage.
# Il est posé en image de fond (classe .gs-trace--clair / --sombre dans
# site.css) : la structure des pages n'est pas touchée, donc rien ne bouge.
# Sont laissées de côté la bannière du haut (sa photo couvrirait le fil) et la
# section de l'application, qui a déjà le sien, avec ses avions.

SANS_TRACE = ('id="top"', 'id="application"')


def poser_traces(body, page):
    def repl(m):
        ouvrant, attrs = m.group(0), m.group(1)
        if any(x in attrs for x in SANS_TRACE):
            return ouvrant
        sombre = 'var(--ink)' in attrs or '#061a3f' in attrs
        classe = 'gs-trace--clair' if sombre else 'gs-trace--sombre'
        if 'class="' in attrs:
            return ouvrant.replace('class="', f'class="{classe} ', 1)
        return '<section ' + f'class="{classe}"' + attrs + '>'

    corps = body[body.find('<main'):body.rfind('</main>')]
    nouveau = re.sub(r'<section((?:(?!>)[\s\S])*)>', repl, corps)
    return body.replace(corps, nouveau, 1)


def page_specific(body, src, page):
    # Coquilles évidentes
    body = body.replace('Uilisez', 'Utilisez').replace('tableau&nbsp;&nbsp;ci-contre', 'tableau ci-contre')
    body = body.replace('Notre vison :', 'Notre vision :')
    # « Votre adresse aux USA » (Accueil et Nos services) : texte fourni par Goship Express (19/09/2026)
    if 'Comment commander avec Goship Express ?' in body:
        body = replace_once(body, 'Comment commander avec Goship Express ?', 'Comment acheter avec GoShip Express ?', page)
        body = replace_once(
            body,
            'Acheter avec Goship Express est très simple.</strong> Utilisez l\'adresse de réception en Floride dans le '
            'tableau ci-contre. Achetez ensuite sur Amazon, SHEIN, Walmart, eBay ou chez n\'importe quel fournisseur, '
            'comme d\'habitude. Au moment du paiement, renseignez l\'adresse de livraison exactement comme dans le '
            'tableau ci-contre, en ajoutant votre nom complet</p>',
            'Acheter sur GoShip Express, c\'est très simple.</strong> Commencez par créer votre compte et obtenir une '
            'adresse aux États-Unis. Ensuite, effectuez vos achats comme d\'habitude. Au moment de payer, il vous suffit '
            'de renseigner l\'adresse de livraison comme indiqué sur l\'image.</p>',
            page)
        body = replace_once(
            body,
            'Dès réception au dépôt de Medley, nous photographions votre colis, le regroupons avec vos autres achats si '
            'vous le souhaitez, puis l\'expédions vers Haïti ou Santo Domingo. Vous êtes livré à domicile ou retirez en '
            'agence, sans aucune démarche douanière de votre côté. <strong style="color:var(--ink);font-weight:700">'
            'C\'est aussi simple que ça.</strong>',
            'Enfin, patientez quelques jours et vos colis seront livrés à votre domicile ou vous pourrez les retirer '
            'dans nos agences sans avoir à vous soucier d\'aucune démarche supplémentaire. '
            '<strong style="color:var(--ink);font-weight:700">C\'est aussi simple que ça d\'acheter avec GoShip Express !</strong>',
            page)
    # Nom d'un transporteur concurrent resté dans un article repris d'un autre site
    if src == 'Article-boutiques-chinoises.dc.html':
        body = replace_once(body, 'en utilisant Boxpaq comme transporteur de confiance',
                            'en utilisant Goship Express comme transporteur de confiance', page)

    # Grilles : une colonne ne dépasse jamais la largeur disponible (petits téléphones)
    body = re.sub(r'minmax\((\d+px),1fr\)', r'minmax(min(\1,100%),1fr)', body)
    # Conditions générales : les champs à trous du modèle ([devise locale]…) étaient
    # affichés tels quels. La devise est connue (tous les prix sont en dollars US) ;
    # les trois autres sont reformulées sans chiffre, à la demande de l'entreprise
    # (29/10/2026), en attendant des valeurs relues par son conseil.
    if src == 'Termes-et-Conditions.dc.html':
        trou = SP_TROU
        for avant, apres in (
                ('exprimés en ' + trou + '[devise locale]</span> et', 'exprimés en dollars américains (USD) et'),
                ('pénalités de retard équivalant à ' + trou + '[pourcentage %]</span> par mois sur le montant restant dû.',
                 'pénalités de retard sur le montant restant dû.'),
                ('persiste au-delà de ' + trou + '[nombre de jours]</span>, GoShip',
                 'persiste après une relance restée sans réponse, GoShip'),
                ('limitée à ' + trou + '[montant maximal ou norme en vigueur]</span>, sauf',
                 'limitée à la valeur déclarée du colis, dans la limite prévue par la réglementation applicable, sauf')):
            body = replace_once(body, avant, apres, page)
    # Grand titre de l'accueil
    if src == 'Goship Express.dc.html':
        body = replace_once(body, '<div style="min-width:0;animation:om-rise .7s cubic-bezier(.2,.7,.3,1) both">',
                            '<div class="gs-hero-col" style="min-width:0;animation:om-rise .7s cubic-bezier(.2,.7,.3,1) both">', page)
        body = replace_once(body,
                            '<h1 style="margin-top:30px;font-size:clamp(42px,6.3vw,86px);line-height:.93;font-weight:800">'
                            'Vos colis partent<br>de Miami.<br><span style="color:var(--accent)">Ils arrivent chez eux.</span></h1>',
                            '<h1 class="gs-hero-titre" style="margin-top:30px;font-weight:800">'
                            'Livraison<br><span style="color:var(--accent)">internationale</span></h1>', page)
        # Le bandeau « USA · Santo Domingo · Haïti » tient sur une ligne au téléphone
        # (site.css, .gs-hero-ruban)
        body = replace_once(body, '<div style="display:inline-flex;align-items:center;gap:14px;padding:9px 9px 9px 18px;',
                            '<div class="gs-hero-ruban" style="display:inline-flex;align-items:center;gap:14px;padding:9px 9px 9px 18px;', page)
        # Le premier bouton ouvre un compte plutôt qu'un devis : c'est l'espace client
        # qui donne l'adresse de Miami. Les deux boutons sont dans la page, site.css
        # montre le devis à la place quand le visiteur est déjà connecté (.gs-hero-actions).
        # La phrase d'accroche dit d'emblée ce que le compte apporte (le texte d'origine
        # reste la description de la page pour Google).
        body = replace_once(body,
                            'color:#c4d0ec">Réception, consolidation, transport et livraison de colis entre les '
                            'États-Unis, Santo Domingo et Haïti. Délais annoncés, prix clairs, colis suivis de bout en bout.</p>',
                            'color:#c4d0ec">' + ACCROCHE + '</p>', page)
        body = replace_once(body, '<div style="margin-top:38px;display:flex;flex-wrap:wrap;gap:14px">\n',
                            '<div class="gs-hero-actions" style="margin-top:38px;display:flex;flex-wrap:wrap;gap:14px">\n'
                            '        <a href="inscription.html" class="gs-hero-compte hv-fill-cta-lift" data-session="non" '
                            'style="align-items:center;gap:16px;background:var(--accent);color:#fff;font-weight:700;'
                            'padding:18px 18px 18px 28px;border-radius:14px;box-shadow:0 22px 44px -20px rgba(244,96,13,.95)">\n'
                            '          Créer mon compte\n'
                            '          <span style="display:grid;place-items:center;width:34px;height:34px;background:rgba(255,255,255,.2);border-radius:9px">\n'
                            '            <span style="width:9px;height:9px;border-top:2px solid #fff;border-right:2px solid #fff;transform:rotate(45deg);display:block"></span>\n'
                            '          </span>\n'
                            '        </a>\n', page)
    # L'ouverture de compte mène au formulaire d'inscription, sous le même libellé que partout
    body = re.sub(r'<a href="Contacts\.dc\.html#contact"( style="[^"]*" style-hover="[^"]*">\s*)Ouvrir mon compte gratuitement',
                  r'<a href="inscription.html"\1Créer mon compte', body)
    # Parallaxe discrète des éléments flottants (cartes, pastilles, halos)
    for debut, vitesse in PARALLAXE:
        body = body.replace(f'<div style="{debut}', f'<div data-parallax="{vitesse}" style="{debut}')

    # Réseaux sociaux du pied de page : les vraies pages de l'entreprise et leurs
    # logos, à la place des lettres de la maquette (f, IG, Tok, wa) et de ses
    # liens vides (#top). Le nom du réseau reste dans aria-label.
    def reseau(motif, adresse, nom, logo, body):
        return sub_count(motif, lambda m: f'<a href="{adresse}" aria-label="{nom}"{m.group(1)}>{LOGOS[logo]}</a>', body, page)
    body = reseau(r'<a href="https://www\.facebook\.com/[^"]*"( style="[^"]*"[^>]*)>f</a>', FACEBOOK, 'Facebook', 'facebook', body)
    body = reseau(r'<a href="#top"( style="[^"]*"[^>]*)>IG</a>', INSTAGRAM, 'Instagram', 'instagram', body)
    body = reseau(r'<a href="#top"( style="[^"]*"[^>]*)>Tok</a>', TIKTOK, 'TikTok', 'tiktok', body)
    body = reseau(r'<a href="#top"( style="[^"]*"[^>]*)>wa</a>', f'https://wa.me/{WHATSAPP}', 'WhatsApp', 'whatsapp', body)

    # Carte « LV » vide et section vide (restes d'édition de la maquette)
    if src in ('Goship Express.dc.html', 'Nos-Services.dc.html'):
        body = sub_count(LV_CARD, '', body, page)
        # GoShip Express ne propose aucune assurance, ni incluse ni en option (décision du
        # propriétaire, 27/12/2026) : l'élément « Assurance optionnelle » du bandeau défilant
        # (présent deux fois, le bandeau se répète) est retiré.
        body = sub_count(r'\n      <span>Assurance optionnelle</span><span style="[^"]*"></span>', '', body, page, count=2)
    if src == 'Goship Express.dc.html':
        body = sub_count(r'\n<section style="position:relative;background:var\(--ink\);color:#fff;overflow:hidden">\s*</section>\n',
                         '\n', body, page)
        # Photo principale : visible dès l'arrivée (pas de chargement différé),
        # description fidèle et ratio d'origine (plus de déformation)
        body = replace_once(body, 'alt="Colis en carton prêts à l\'expédition" loading="lazy" ',
                            'alt="Employé Goship Express contrôlant des colis à l\'entrepôt" ', page)
        body = replace_once(body,
                            'style="display: block; width: 100%; height: clamp(320px,38vw,470px); object-fit: fill"',
                            'style="display:block;width:100%;height:auto;aspect-ratio:1484/1060;object-fit:cover"', page)
        # Comptes entreprises : visuel fourni par Goship Express (19/09/2026), affiché en entier.
        # La carte « Engagement » passe en bas à gauche pour ne pas masquer l'encadré du bas.
        body = replace_once(body,
                            '<div style="position:relative;min-width:0">\n'
                            '      <div style="border-radius:24px 24px 96px 24px;overflow:hidden;',
                            '<div style="position:relative;min-width:0;width:100%;max-width:440px;margin-left:auto" class="gs-entreprise-visuel">\n'
                            '      <div style="border-radius:24px 24px 24px 96px;overflow:hidden;', page)
        body = replace_once(body,
                            '<img src="https://images.unsplash.com/photo-1565793298595-6a879b1d9492?auto=format&amp;fit=crop&amp;w=1200&amp;q=75" '
                            'alt="Flotte de camions au dépôt" loading="lazy" style="display: block; width: 644px; height: 678px; object-fit: cover">',
                            '<img src="assets/img/partenaire-logistique-goship.jpg" '
                            'alt="Avion cargo, camion et colis aux couleurs de Goship Express" width="900" height="1613" '
                            'loading="lazy" style="display:block;width:100%;height:auto">', page)
        body = replace_once(body,
                            '<div style="position:absolute;right:-6px;bottom:-34px;background:#fff;color:var(--ink);'
                            'border-radius:16px;padding:22px 26px;box-shadow:0 34px 64px -30px rgba(0,0,0,.65);max-width:250px">',
                            '<div data-parallax="-0.06" style="position:absolute;left:clamp(-30px,-2vw,0px);bottom:-34px;background:#fff;color:var(--ink);'
                            'border-radius:16px;padding:22px 26px;box-shadow:0 34px 64px -30px rgba(0,0,0,.65);max-width:250px" '
                            'class="gs-engagement">', page)
        # « Un colis suivi, un client rassuré » : visuels fournis par Goship Express (19/09/2026),
        # affichés en entier. La petite photo passe sous la grande (léger chevauchement) pour ne
        # masquer ni le camion ni l'enseigne ; la carte orange reste en bas à gauche.
        body = replace_once(body,
                            '    <div style="position:relative;min-width:0;order:2">\n'
                            '      <div style="border-radius:24px;overflow:hidden;border:1px solid #e3e8f2">\n'
                            '        <img src="https://images.unsplash.com/photo-1592085198739-ffcad7f36b54?auto=format&amp;fit=crop&amp;w=1200&amp;q=72" '
                            'alt="Entrepôt de consolidation, colis sur racks" loading="lazy" '
                            'style="display:block;width:100%;height:clamp(300px,34vw,430px);object-fit:cover">\n'
                            '      </div>\n'
                            '      <div style="position:absolute;right:-14px;bottom:-46px;width:clamp(180px,26%,240px);'
                            'border-radius:18px;overflow:hidden;border:5px solid #fff;box-shadow:0 30px 60px -30px rgba(6,26,63,.55)">\n'
                            '        <img src="https://images.unsplash.com/photo-1616432043562-3671ea2e5242?auto=format&amp;fit=crop&amp;w=800&amp;q=72" '
                            'alt="Camion de fret sur la route" loading="lazy" style="display:block;width:100%;height:150px;object-fit:cover">\n'
                            '      </div>\n'
                            '      <div style="position:absolute;left:-14px;bottom:-40px;background:var(--accent);color:#fff;'
                            'border-radius:16px;padding:20px 24px;box-shadow:0 30px 60px -30px rgba(6,26,63,.6)">\n'
                            '        \n'
                            '        <p style="font-size:13px;font-weight:600;max-width:120px;line-height:1.3">sur le corridor USA – Caraïbes</p>\n'
                            '      </div>\n'
                            '    </div>\n',
                            '    <div style="position:relative;min-width:0;order:2">\n'
                            '      <div style="position:relative">\n'
                            '        <div style="border-radius:24px;overflow:hidden;border:1px solid #e3e8f2">\n'
                            '          <img src="assets/img/camion-enseigne-goship.jpg" alt="Camion, enseigne et colis aux couleurs de Goship Express" '
                            'width="1146" height="678" loading="lazy" style="display:block;width:100%;height:auto">\n'
                            '        </div>\n'
                            '        <div data-parallax="-0.1" class="gs-suivi-corridor" style="position:absolute;left:-14px;bottom:-40px;'
                            'background:var(--accent);color:#fff;border-radius:16px;padding:20px 24px;box-shadow:0 30px 60px -30px rgba(6,26,63,.6)">\n'
                            '          <p style="font-size:13px;font-weight:600;max-width:120px;line-height:1.3">sur le corridor USA – Caraïbes</p>\n'
                            '        </div>\n'
                            '      </div>\n'
                            '      <div data-parallax="-0.07" class="gs-suivi-encart" style="position:relative;width:clamp(190px,48%,300px);'
                            'margin:clamp(-48px,-7%,-28px) -14px 0 auto;border-radius:18px;overflow:hidden;border:5px solid #fff;'
                            'box-shadow:0 30px 60px -30px rgba(6,26,63,.55)">\n'
                            '        <img src="assets/img/livraison-cliente-goship.jpg" alt="Livreur Goship Express remettant un colis à une cliente souriante" '
                            'width="900" height="538" loading="lazy" style="display:block;width:100%;height:auto">\n'
                            '      </div>\n'
                            '    </div>\n', page)

    # Adresse de réception (copie)
    if 'onClick="{{ onCopy }}"' in body:
        # Adresse de réception : valeurs exactes fournies par Goship Express (20/09/2026)
        body = body.replace(VALEUR_ADRESSE + '8140 NW 74th Ave, Unit 3</span>',
                            VALEUR_ADRESSE + '8140 NW 74th Ave Unit 3</span>')
        # Address 2 : « ABX-46780 », avec le tiret, exactement comme Goship Express l'a fourni (19/10/2026)
        body = body.replace(VALEUR_ADRESSE + 'ABX 46780</span>', VALEUR_ADRESSE + 'ABX-46780</span>')
        body = body.replace(VALEUR_ADRESSE + 'Medley (Miami)</span>', VALEUR_ADRESSE + 'Medley</span>')
        body = body.replace(VALEUR_ADRESSE + 'Florida (FL)</span>', VALEUR_ADRESSE + 'Florida</span>')
        # Ligne « Country » ajoutée après le code postal
        body = replace_once(body, LIGNE_ZIP, LIGNE_ZIP + LIGNE_PAYS, page)
        body = replace_once(body, '<div style="border:1px solid var(--accent);border-radius:6px;overflow:hidden">',
                            '<div data-address-table style="border:1px solid var(--accent);border-radius:6px;overflow:hidden">', page)
        body = replace_once(body, 'onClick="{{ onCopy }}"', 'data-action="copy-address"', page)
        label = '<span style="padding:18px 20px;font-weight:800;font-size:16px;color:var(--accent);border-right:1px solid #eef2f9">'
        body = replace_once(body, label, label.replace('<span ', '<span translate="no" '), page, count=8)

    # Suivi de colis
    if 'onSubmit="{{ onTrack }}"' in body:
        body = replace_once(body, 'onSubmit="{{ onTrack }}"', 'data-form="track"', page)
        body = replace_once(body, ' value="{{ trackValue }}" onChange="{{ onTrackInput }}"',
                            ' name="ref" required aria-label="Référence de votre colis" autocomplete="off" spellcheck="false"', page)

    # Politique de confidentialité : ce que traite l'application mobile. Les boutiques
    # (Google Play, App Store) exigent qu'elle le dise : identifiant de notification,
    # appareil photo, prestataires, suppression du compte depuis l'application et le site.
    if src == 'Marchandises-Dangereuses.dc.html':
        # GoShip Express ne propose aucune assurance (décision du propriétaire, 27/12/2026) :
        # le point qui recommandait d'en souscrire une est retiré
        body = sub_count(
            r'\n        <div style="display:flex;gap:14px;align-items:flex-start">\n          <span style="[^"]*"></span>\n'
            r'          <p style="[^"]*"><strong style="[^"]*">Assurance complémentaire :</strong>[^<]*</p>\n        </div>',
            '', body, page)
    if src == 'Confidentialite.dc.html':
        ajout = (confidentialite_application()
                 + (confidentialite_usage() if mesure_usage_active() else '')
                 + confidentialite_offres()
                 + (confidentialite_anti_robot() if anti_robot_actif() else '')
                 + (confidentialite_mesure() if mesure_active() else ''))
        body = replace_once(body, CONF_REPERE, ajout + CONF_REPERE, page)

    # Fermer un compte : la suppression depuis l'application (adresse demandée par Google Play)
    if src == 'Fermer-un-compte.dc.html':
        body = replace_once(body, FERMER_REPERE, fermer_depuis_application() + FERMER_REPERE, page)

    # Formulaire de devis
    if src == 'Contacts.dc.html':
        body = ajouter_second_numero(body, page)
        # Aucune assurance, ni incluse ni en option (décision du propriétaire, 27/12/2026) :
        # même réponse que la FAQ (faq.guide.html)
        body = replace_once(
            body,
            'Une couverture de base est incluse. Pour les envois de valeur, nous proposons une assurance '
            'complémentaire calculée sur la valeur déclarée.',
            'Non. GoShip Express ne propose pas d\'assurance sur les colis, ni incluse ni en option. '
            'Notre responsabilité en cas de perte ou de dommage est décrite dans nos '
            '<a href="termes-et-conditions.html">termes et conditions</a>.', page)
        # La FAQ de la maquette décrivait une ancienne façon de faire : l'adresse en Floride
        # s'affiche désormais à l'ouverture du compte, et le prix ne connaît que le poids
        # (pas de poids volumétrique), 5 $ la livre par avion, maritime sur devis
        # (décisions du propriétaire, 19/11/2026). Mêmes phrases que les pages guides.
        body = replace_once(
            body,
            'Remplissez le formulaire de contact : nous vous envoyons votre adresse personnelle en Floride '
            'et votre numéro de client GSE le jour même.',
            '<a href="inscription.html">Créez votre compte</a> : votre adresse en Floride et votre code client '
            'GSE s\'affichent aussitôt dans « Mon compte ». C\'est gratuit.', page)
        body = replace_once(
            body,
            'Au poids réel ou au poids volumétrique, selon le plus élevé, plus les frais de douane applicables. '
            'Le devis est validé avant tout départ.',
            'Par avion : 5 $ la livre. Par bateau : sur devis, selon le volume. S\'y ajoutent 10 $ de frais de '
            'service une fois par facture, et les frais de douane s\'il y en a. Voir nos '
            '<a href="tarifs.html">tarifs</a>.', page)
        body = replace_once(body, 'onSubmit="{{ onSubmit }}"', 'data-form="quote"', page)
        body = replace_once(body, 'onClick="{{ onReset }}"', 'data-action="form-reset"', page)
        body = replace_once(body, '<h3 style="font-size:26px;font-weight:800">Demande envoyée.</h3>',
                            '<h3 data-success-title style="font-size:26px;font-weight:800">Demande envoyée.</h3>', page)
        body = replace_once(body, '<p style="font-size:15.5px;color:#c0cdea">Merci ! Un responsable',
                            '<p data-success-text style="font-size:15.5px;color:#c0cdea">Merci ! Un responsable', page)
        body = replace_once(body, '          <button data-action="form-reset"',
                            f'          <a data-success-link hidden href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener" '
                            'style="font-weight:700;color:var(--accent)">WhatsApp ne s\'est pas ouvert ? Ouvrir WhatsApp</a>\n'
                            '          <button data-action="form-reset"', page)
        body = replace_once(body, '<span style="display:grid;place-items:center;width:54px;height:54px;border-radius:50%;background:var(--accent2);color:#fff;font-size:22px">',
                            '<span aria-hidden="true" style="display:grid;place-items:center;width:54px;height:54px;border-radius:50%;background:var(--accent2);color:#fff;font-size:22px">', page)
        body = replace_once(body, '<input required="required" placeholder="Votre nom"',
                            '<input name="nom" autocomplete="name" required="required" placeholder="Votre nom"', page)
        body = replace_once(body, '<input placeholder="Raison sociale"',
                            '<input name="entreprise" autocomplete="organization" placeholder="Raison sociale"', page)
        body = replace_once(body, '<input required="required" type="email" placeholder="vous@exemple.com"',
                            '<input name="email" autocomplete="email" required="required" type="email" placeholder="vous@exemple.com"', page)
        body = replace_once(body, '<input placeholder="+509 ..."',
                            '<input name="telephone" type="tel" autocomplete="tel" placeholder="+509 ..."', page)
        parts = body.split('<select style=')
        if len(parts) != 3:
            fail(page + ': deux listes déroulantes attendues')
        body = parts[0] + '<select name="corridor" style=' + parts[1] + '<select name="type_envoi" style=' + parts[2]
        body = replace_once(body, '<textarea rows="4"', '<textarea name="besoin" rows="4"', page)
        m = re.search(r'(<form data-form="quote"[^>]*>)', body)
        body = body.replace(m.group(1), m.group(1) + '\n        ' + HONEYPOT, 1)
        body = sub_count(r'(\n\s*)(<p style="[^"]*">Réponse sous 2 heures ouvrées)',
                         r'\1<p data-form-error hidden role="alert" style="font-size:14.5px;font-weight:600;color:#ffb38a">'
                         rf"L'envoi a échoué. Réessayez ou écrivez-nous sur WhatsApp au {PHONE_TXT}.</p>\1\2", body, page)

    # Inscription aux conseils (blog)
    if src == 'Blog.dc.html':
        body = replace_once(body, 'onSubmit="{{ onSubmit }}"', 'data-form="newsletter"', page)
        body = replace_once(body, '<input required="required" type="email" placeholder="vous@exemple.com"',
                            '<input name="email" autocomplete="email" aria-label="Votre adresse e-mail" required="required" type="email" placeholder="vous@exemple.com"', page)
        m = re.search(r'(<form data-form="newsletter"[^>]*>)', body)
        body = body.replace(m.group(1), m.group(1) + '\n        ' + HONEYPOT, 1)
        body = sub_count(r'(\n\s*)</form>', r'\1  <p data-form-note hidden role="status" style="flex:1 1 100%;font-size:16px;font-weight:600;color:#fff"></p>\1</form>', body, page)

    return body


def check_leftovers(body, page):
    for bad in ('{{', 'style-hover', '<sc-if', '<image-slot', '.dc.html', 'onClick=', 'onSubmit=', 'onChange=',
                'data-path-to-node', 'mu7c', 'mu77'):
        if bad in body:
            i = body.find(bad)
            fail(f'{page}: reste « {bad} » : …{body[max(0, i - 80):i + 80]}…')


# --------------------------------------------------------------------------
# <head>
# --------------------------------------------------------------------------
def text_of(fragment):
    t = re.sub(r'<br\s*/?>', ' ', fragment)
    t = re.sub(r'<[^>]+>', '', t)
    return re.sub(r'\s+', ' ', htmllib.unescape(t)).strip()


def shorten(text, limit=158):
    if len(text) <= limit:
        return text
    cut = text[:limit].rsplit(' ', 1)[0].rstrip(',;:')
    return cut + '…'


# Image des aperçus de lien (WhatsApp, Facebook) : il faut une adresse complète, donc une photo
# Unsplash tant que le site n'a pas de nom de domaine. L'accueil garde celle d'avant le
# remplacement de ses photos par les visuels Goship Express (19/09/2026).
OG_IMAGE_FIXE = {
    'index.html': 'https://images.unsplash.com/photo-1592085198739-ffcad7f36b54?auto=format&amp;fit=crop&amp;w=1200&amp;h=630&amp;q=72',
}
# Une page sans photo (contact, FAQ, conditions…) avait un aperçu de lien vide :
# elle prend celle de l'accueil (contrôle qualité du 16/11/2026, 82 pages).
OG_IMAGE_DEFAUT = OG_IMAGE_FIXE['index.html']


def og_image_for(body):
    m = re.search(r'<img src="(https://images\.unsplash\.com/[^"]+)"', body)
    if not m:
        return None
    return re.sub(r'w=\d+', 'w=1200&amp;h=630', m.group(1))


# Balises de vérification d'un service tiers, posées dans le <head> de l'accueil seulement :
# un service qui veut s'assurer que le site est bien à nous lit la page d'accueil. Une balise
# ne sert qu'à prouver qu'on détient le site ; elle ne charge rien et ne donne aucun accès.
# Profil d'entreprise ChatGPT (demande du propriétaire du 10/12/2026).
VERIFICATIONS_ACCUEIL = (
    ('business-profile-verification', 'Wj6HifccoPkCgRnCEPCoXuSaMeYFUaTIa6W15lFJLlM'),
)

LOCAL_BUSINESS = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    'name': 'Goship Express SRL',
    'description': "Réception, consolidation, transport et livraison de colis entre les États-Unis, Santo Domingo et Haïti.",
    'telephone': '+1-849-538-6262',
    'email': 'infos@goshipexpress.net',
    'address': {
        '@type': 'PostalAddress',
        'streetAddress': '8140 NW 74th Ave, Unit 3, ABX-46780',
        'addressLocality': 'Medley',
        'addressRegion': 'FL',
        'postalCode': '33166',
        'addressCountry': 'US',
    },
    'openingHoursSpecification': [{
        '@type': 'OpeningHoursSpecification',
        'dayOfWeek': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        'opens': '08:00',
        'closes': '18:00',
    }],
    'areaServed': ['US', 'HT', 'DO'],
    'sameAs': [FACEBOOK, INSTAGRAM, TIKTOK],
    # Le second numéro de Contacts (PHONE2), le numéro dominicain : un contact de plus
    # pour la République dominicaine (décision du propriétaire, 01/12/2026). Le numéro
    # principal reste `telephone`, que traduire.py met en tête des contacts.
    'contactPoint': [{
        '@type': 'ContactPoint',
        'contactType': 'customer service',
        'telephone': '+1-809-317-6686',
        'areaServed': 'DO',
    }],
}


def build_head(title, desc, og_image, uses_icons, jsonld, prefix='', scripts=(), noindex=False, mesure=False,
               photo=None, verifications=(), anti_robot=False):
    """mesure : page publique, qui charge mesure.js (Google Analytics) s'il est réglé.
    photo : (src, srcset) de la photo principale servie par le site, préchargée.
    verifications : (nom, valeur) des balises de vérification d'un service tiers."""
    esc = attr_escape
    mesure = mesure and mesure_active()
    lines = [
        '<!DOCTYPE html>',
        '<html lang="fr">',
        '<head>',
        '<meta charset="utf-8">',
        f'<meta http-equiv="Content-Security-Policy" content="{csp(mesure=mesure, anti_robot=anti_robot)}">',
        '<meta name="referrer" content="strict-origin-when-cross-origin">',
    ]
    if noindex:
        lines.append('<meta name="robots" content="noindex">')
    lines += [
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        f'<title>{esc(title)}</title>',
        f'<meta name="description" content="{esc(desc)}">',
        '<meta name="theme-color" content="#061a3f">',
    ]
    lines += [f'<meta name="{esc(nom)}" content="{esc(valeur)}">' for nom, valeur in verifications]
    lines += [
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="Goship Express">',
        '<meta property="og:locale" content="fr_FR">',
        f'<meta property="og:title" content="{esc(title)}">',
        f'<meta property="og:description" content="{esc(desc)}">',
    ]
    if og_image:
        lines.append(f'<meta property="og:image" content="{og_image}">')
        lines.append('<meta name="twitter:card" content="summary_large_image">')
    lines += [
        # favicon.ico à la racine : c'est lui que réclament d'office les navigateurs,
        # les favoris et les moteurs de recherche. Les PNG servent aux écrans fins.
        # ICONES_VERSION : les navigateurs gardent une icône des semaines sous la même
        # adresse ; en changer le numéro quand le dessin change la leur fait recharger.
        f'<link rel="icon" href="{prefix}favicon.ico?v={ICONES_VERSION}" sizes="32x32">',
        f'<link rel="icon" href="{prefix}assets/img/favicon-32.png?v={ICONES_VERSION}" type="image/png" sizes="32x32">',
        f'<link rel="icon" href="{prefix}assets/img/favicon-64.png?v={ICONES_VERSION}" type="image/png" sizes="64x64">',
        f'<link rel="apple-touch-icon" href="{prefix}assets/img/apple-touch-icon.png?v={ICONES_VERSION}">',
        '<link rel="preconnect" href="https://images.unsplash.com">',
    ]
    # « crossorigin » est obligatoire pour une police préchargée, même du même site :
    # sans lui, le navigateur la télécharge deux fois
    polices = POLICES_PRECHARGEES + ((POLICE_ICONES,) if uses_icons else ())
    # La photo principale servie par le site part avant les polices : c'est elle que le
    # téléphone attend pour afficher la page (le plus grand élément, LCP)
    if photo:
        lines.append(f'<link rel="preload" as="image" href="{prefix}{photo[0]}" imagesrcset="{photo[1]}" '
                     'imagesizes="100vw" fetchpriority="high">')
    lines += [f'<link rel="preload" href="{prefix}assets/fonts/{nom}" as="font" type="font/woff2" crossorigin>'
              for nom in polices]
    lines.append(f'<link rel="stylesheet" href="{prefix}assets/css/site.css">')
    for nom in ('config', 'site', 'fond') + tuple(scripts) + (('mesure',) if mesure else ()):
        lines.append(f'<script src="{prefix}assets/js/{nom}.js" defer></script>')
    if jsonld:
        lines.append('<script type="application/ld+json">' + json.dumps(LOCAL_BUSINESS, ensure_ascii=False) + '</script>')
    lines += ['</head>', '<body>']
    return '\n'.join(lines) + '\n'


# --------------------------------------------------------------------------
# Les fêtes de fin d'année sur l'accueil (demande du propriétaire du 25/12/2026)
# --------------------------------------------------------------------------
# Une neige légère et une guirlande lumineuse dans la grande image du haut, et les
# vœux de l'équipe au-dessus du titre. Tout est écrit ici, caché (hidden) : les vœux
# sont traduits avec la page (outils/traductions/*.json), et assets/js/noel.js ne
# les montre que du 1er décembre au 6 janvier (calendrier de Santo Domingo). Le
# reste de l'année, la page s'affiche comme si rien de tout cela n'existait.
# Deux messages sont écrits (demande du propriétaire du 31/12/2026) : « Joyeuses
# fêtes ! » en décembre, « Bonne année 2027 ! » du 1er au 6 janvier 2027. Le second
# porte son année : noel.js ne le montre qu'en janvier 2027, et reprend le premier
# les années suivantes, tant que personne n'a écrit les vœux de la nouvelle année.
NOEL_ETOILE = ('<svg class="gs-noel-etoile" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" '
               'focusable="false"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 '
               '9.2l7.1-.6z" fill="currentColor"/></svg>')


def section_estimation():
    """La section « Estimez vos frais de transport » (pages/estimation.html, demande du
    propriétaire du 28/12/2026) : pays, ville du pays choisi (lieux.js), catégorie, poids.
    Le calcul est fait par assets/js/estimation.js avec API.tarifs : aucun chiffre ici."""
    return open(os.path.join(PAGES, 'estimation.html'), encoding='utf-8').read().strip('\n')


def scripts_estimation(body):
    """Les scripts d'une page qui porte l'estimation : lieux.js (les villes), puis estimation.js.
    api.js, qui donne les tarifs et écrit les montants, est posé avant par avec_assistant."""
    return ('lieux', 'estimation') if 'data-estimation' in body else ()


def poser_estimation(body, page):
    # Sur l'accueil, juste sous « Où est mon colis ? » : avant la section qui la suit
    debut = body.find('id="suivi"')
    if debut < 0:
        fail(f'{page}: section de suivi introuvable pour poser l\'estimation')
    suite = body.find('\n<section', debut)
    if suite < 0:
        fail(f'{page}: aucune section après le suivi')
    return body[:suite] + '\n\n' + section_estimation() + '\n' + body[suite:]


def poser_trajet(body, page):
    """Le trajet d'un colis (pages/trajet.html, étape 2 du plan d'animation, demande du
    propriétaire du 02/01/2027) : sur l'accueil, juste avant « Nos services ». La route qui se
    dessine au défilement est l'affaire de site.js (initTrajet) : la page n'en porte aucun dessin."""
    section = open(os.path.join(PAGES, 'trajet.html'), encoding='utf-8').read().strip('\n')
    debut = body.find('id="services"')
    if debut < 0:
        fail(f'{page}: section « Nos services » introuvable pour poser le trajet')
    ouvrant = body.rfind('<section', 0, debut)
    return body[:ouvrant] + section + '\n\n' + body[ouvrant:]


def poser_joindre(body, page, out):
    """La section « Une question ? Nous sommes là. » (pages/joindre.html, demande du propriétaire du
    29/12/2026) : à la fin de l'accueil, juste avant le pied de page ; sur la page Contacts, après le
    formulaire de devis et avant la FAQ. Coordonnées de la page Contacts."""
    section = open(os.path.join(PAGES, 'joindre.html'), encoding='utf-8').read().strip('\n')
    if out == 'contacts.html':
        m = re.search(r'\n<section[^>]*\bid="faq"', body)
        fin = m.start() if m else -1
    else:
        fin = body.find('\n\n</main>')
    if fin < 0:
        fail(f'{page}: emplacement introuvable pour poser « Une question ? »')
    return body[:fin] + '\n\n' + poser_icones(section) + body[fin:]


def poser_noel(body, page):
    # La neige et la guirlande, derrière le texte de la grande image : après ses photos,
    # avant son contenu (qui est en position relative, donc dessus) ; les vœux au-dessus
    # des diapositives, pour qu'ils restent en place pendant qu'elles tournent.
    body = replace_once(body, '[[noel-fond]]',
                        '<canvas class="gs-noel-neige" data-noel data-noel-neige hidden aria-hidden="true"></canvas>'
                        '\n  <div class="gs-noel-guirlande" data-noel data-noel-guirlande hidden aria-hidden="true"></div>', page)
    # Le bandeau de texte des vœux est retiré (demande du propriétaire du 31/12/2026 : les vœux
    # passent par la diapositive vidéo) ; reste le lien qui arrête ou remet la neige et la
    # guirlande, qu'un visiteur doit toujours pouvoir couper.
    voeux = f'''<p class="gs-noel-voeux" data-noel hidden>
      <button type="button" class="gs-noel-bouton" data-noel-arret hidden>Arrêter les animations</button>
      <button type="button" class="gs-noel-bouton" data-noel-reprise hidden>Remettre les animations</button>
    </p>'''
    return replace_once(body, '[[noel-voeux]]', voeux, page)


def poser_une(body, page):
    """La grande image de l'accueil devient le carrousel de trois diapositives
    (pages/accueil-une.html, demande du propriétaire du 28/12/2026) suivi de la carte des
    quatre accès rapides. L'ancienne bannière de la maquette (titre, devis, chiffres,
    photo de l'entrepôt) est retirée en entier ; les boutons des boutiques y restent."""
    debut = body.find('<section id="top"')
    fin = body.find('</section>', debut)
    if debut < 0 or fin < 0 or '<section' in body[debut + 1:fin]:
        fail(f'{page}: grande image de l\'accueil introuvable')
    une = open(os.path.join(PAGES, 'accueil-une.html'), encoding='utf-8').read().strip('\n')
    une = replace_once(une, '[[boutiques]]', poser_icones(boutons_stores(mini=True)), page)
    return body[:debut] + une + body[fin + len('</section>'):]


# --------------------------------------------------------------------------
# Assemblage d'une page
# --------------------------------------------------------------------------
def convert(src, out, title=None, desc=None):
    page = out
    raw = open(os.path.join(EXPORT, src), encoding='utf-8').read()
    m = re.search(r'<x-dc>(.*)</x-dc>', raw, re.S)
    body = m.group(1)
    body = re.sub(r'<helmet>.*?</helmet>', '', body, flags=re.S)
    body = re.sub(r'<template id="__bundler_thumbnail">.*?</template>\n?', '', body, flags=re.S)
    body = body.strip('\n') + '\n'
    # La maquette écrit « Apt 46780 » dans le bandeau, le pied de page et les
    # contacts ; la bonne forme est « ABX-46780 », celle de « Mon compte » et
    # de la base (confirmée par le propriétaire le 15/12/2026). Corrigée ici,
    # avant tout le reste, pour que toutes les pages la reprennent.
    body = body.replace('Unit 3, Apt 46780', 'Unit 3, ABX-46780')

    body = page_specific(body, src, page)
    body = process_scif(body, SCIF_RULES, page)
    body = transform_topbar(body, page)
    body = transform_header(body, page)
    body = transform_why(body, page)
    body = transform_slots(body, page)

    # Conteneur de page, lien d'évitement et <main>
    body = replace_once(body, '<div style="overflow-x:hidden">',
                        '<div class="gs-page">\n<a class="gs-skip" href="#contenu-principal">Aller au contenu</a>', page)
    body = replace_once(body, '</header>\n', '</header>\n\n<main id="contenu-principal" tabindex="-1">\n', page)
    fpos = body.rfind('<footer')
    fin_main = '\n\n</main>\n\n'
    if 'data-form="track"' in body:
        # libellés des statuts pour le suivi de colis
        fin_main = '\n\n' + textes_compte(('statut-', 'etape-', 'etapes', 'maj', 'service-', 'pays-')) + fin_main
    body = body[:fpos].rstrip('\n') + fin_main + body[fpos:]

    body = transform_tags(body, page)

    # Sur l'accueil : le carrousel de la grande image (poser_une), avec les deux boutons
    # de boutique ; puis la section complète de l'application juste après
    # « Un colis suivi, un client rassuré » — assez haut pour que le visiteur la
    # voie sans avoir à chercher.
    if out == 'index.html':
        body = poser_une(body, page)
        ancre = '\n<section id="pourquoi"'
        body = replace_once(body, ancre, section_application() + ancre, page)
        body = poser_noel(body, page)

    body = poser_traces(body, page)
    if out == 'index.html':
        body = poser_estimation(body, page)
        body = poser_trajet(body, page)
    if out in ('index.html', 'contacts.html'):
        body = poser_joindre(body, page, out)
    body = liens_du_pied(body, page)

    # Le numéro de la maquette (GSE-4821-HT : champ de suivi, étiquette de l'accueil,
    # flotte d'À propos) ressemblait à un vrai colis, mais n'existe pas : un visiteur
    # qui le tapait recevait « aucun colis ». Un format visiblement générique le remplace.
    body = body.replace('GSE-4821-HT', 'GSE-XXXX-HT')

    # Image principale de chaque page : chargement prioritaire
    body = re.sub(r'(<section id="top"[^>]*>\s*<img )', r'\1fetchpriority="high" ', body, count=1)

    # Des titres qui ne sautent pas de niveau (lecteurs d'écran, contrôle qualité du 16/11/2026) :
    # les titres de colonnes du pied de page étaient des h4 posés juste après un h1 ou un h2 ;
    # la carte « Où est mon colis ? » de l'accueil et les conseils d'un article, des h3 juste
    # après le h1. Même apparence (les styles sont dans les balises), un niveau juste.
    body = re.sub(r'<h4( style="font-size:13px;letter-spacing:\.16em[^"]*")>(.*?)</h4>', r'<h2\1>\2</h2>', body, flags=re.S)
    if out == 'index.html':
        body = re.sub(r'<h3( style="margin-top:14px;font-size:clamp\(24px,2\.6vw,34px\)[^"]*")>(Où est mon colis \?)</h3>',
                      r'<h2\1>\2</h2>', body)
    # « Qu'est-ce qu'un service de messagerie ? » : sa version espagnole sort en 5e position
    # sur « servicio de mensajería empresarial » (Search Console, 25/10 au 17/11/2026), mais
    # rien n'y menait à nos services. La conclusion envoie maintenant le lecteur vers
    # l'adresse à Miami (le « casillero » en espagnol), dans les quatre langues.
    if out == 'article-service-de-messagerie.html':
        body = sub_count(r'(expérience logistique\.</p>)',
                         r'\1\n      <p style="margin-top:16px;font-size:16.5px;line-height:1.8;color:#4a5878">'
                         r'Vous achetez aux États-Unis et vous habitez en Haïti ou en République dominicaine ? '
                         r'Goship Express vous donne une <a href="adresse-miami.html" style="font-weight:700;'
                         r'text-decoration:underline">adresse gratuite à Miami</a> : nous recevons vos colis et '
                         r'vous les livrons, par avion ou par bateau.</p>', body, page)
    # « Vous ne payez qu'un transport, pas cinq » : faux avec un prix à la livre, où cinq
    # colis réunis pèsent autant que séparés. Ce que le regroupement épargne vraiment, ce
    # sont les 10 $ de frais de service, comptés une fois par facture (audit GEO du 26/11/2026).
    if out in ('index.html', 'nos-services.html'):
        body = replace_once(body,
                            "Plusieurs achats, un seul envoi. Vous ne payez qu'un transport, pas cinq.",
                            "Plusieurs achats, un seul envoi : les 10 $ de frais de service ne se paient "
                            "qu'une fois, pas cinq.", page)
    if out == 'article-conseils-livraison.html':
        body = re.sub(r'<h3( style="font-size:clamp\(17px,1\.9vw,21px\)[^"]*")>(.*?)</h3>', r'<h2\1>\2</h2>', body, flags=re.S)
        # La maquette conseillait de faire déclarer un achat à une valeur inférieure : c'est
        # inciter à une fausse déclaration en douane, de la part d'un transitaire qui dédouane
        # lui-même les colis (audit GEO du 26/11/2026). On dit la règle inverse.
        body = replace_once(body,
                            'si un article coûte plus de 200 US$, envisagez de demander au vendeur de le déclarer '
                            'à une valeur inférieure, uniquement si vous lui faites confiance et que cela est '
                            'légalement possible.',
                            'déclarez toujours la valeur réelle de votre achat. Au-delà de 200 US$, prévoyez '
                            'les taxes et droits de douane dans votre budget : une valeur sous-déclarée peut '
                            'faire retenir le colis en douane.', page)

    if out == 'a-propos.html':
        # Les deux photos de « Nous » sont des photos Unsplash : un entrepôt automatisé sans
        # personne et la remorque d'un autre transporteur. Leur texte de remplacement les
        # présentait comme « l'équipe » et « le camion » de Goship Express, ce que lisent les
        # lecteurs d'écran, Google Images et les robots d'IA. On dit ce qu'elles montrent,
        # avec les textes déjà traduits ailleurs sur le site (audit GEO du 26/11/2026).
        body = replace_once(body, 'alt="Équipe Goship Express en entrepôt"',
                            'alt="Entrepôt de consolidation"', page)
        body = replace_once(body, 'alt="Camion Goship Express en route"',
                            'alt="Camion de fret blanc sur la route"', page)
        # « La marque sur le terrain » montrait le logo collé sur la remorque Unsplash
        # d'un autre transporteur, sous « Camions et remorques marqués ». Goship Express
        # n'a pas encore de camion à ses couleurs (le propriétaire, 01/12/2026) : la
        # carte part, et la phrase d'introduction ne cite plus le camion. Elle reviendra
        # avec une vraie photo.
        body = sub_count(r'      <div style="position:relative;grid-column:1 / -1;[^"]*">\n'
                         r'(?:(?!</section>).)*?Camions et remorques marqués</strong>\n\s*</div>\n\s*</div>\n',
                         '', body, page, flags=re.S)
        # Même chose pour la carte « Conteneurs » (logo collé sur des conteneurs Unsplash,
        # « Marquage blanc, lisible de loin ») : pas de conteneur à ses couleurs non plus
        # (le propriétaire, 01/12/2026).
        body = sub_count(r'      <div style="position:relative;min-width:0;[^"]*">\n'
                         r'\s*<img src="https://images\.unsplash\.com/photo-1605732562742[^\n]*\n'
                         r'(?:(?!</section>).)*?Marquage blanc, lisible de loin</strong>\n\s*</div>\n\s*</div>\n',
                         '', body, page, flags=re.S)
        body = replace_once(body, 'Étiquette, camion, conteneur, équipe : la même identité',
                            'Étiquette, équipe : la même identité', page)

    check_leftovers(body, page)

    h1 = re.search(r'<h1[^>]*>(.*?)</h1>', body, re.S)
    h1_text = text_of(h1.group(1)) if h1 else ''
    if title is None:  # article
        title = f'{h1_text} — Blog Goship Express'
        # Au-delà de 65 signes, Google coupe le titre (contrôle qualité du 16/11/2026) : le
        # titre de l'article seul, que Google complète de lui-même par le nom du site. Les
        # traductions suivent : elles traduisent ce titre comme celui de la page (h1).
        if len(title) > 65:
            title = h1_text
        first_p = re.search(r'<section[^>]*>\s*<div[^>]*>\s*<p[^>]*>(.*?)</p>', body[body.find('</section>'):], re.S)
        desc = shorten(text_of(first_p.group(1)))
    uses_icons = 'Material Symbols Outlined' in body
    jsonld = out in ('index.html', 'contacts.html')
    scripts = ('api',) if 'data-form="track"' in body else ()
    scripts += scripts_estimation(body)
    if 'data-une' in body:
        scripts += ('carrousel',)   # la grande image de l'accueil (voir poser_une)
    if out == 'index.html':
        scripts += ('noel',)   # les fêtes de fin d'année (voir poser_noel)
    # GoShip AI, Phase 5 : l'assistant des clients (bouton « Une question ? ») sur toutes les pages
    # publiques, ouvert aux visiteurs (fiches publiques et suivi public seulement) : d'abord la page
    # Support seule, puis tout le site sur demande du propriétaire (26/12/2026). Voir avec_assistant.
    scripts = avec_assistant(scripts)
    body = replace_once(body, '</main>', textes_compte(('assistant-',)) + '\n</main>', page)
    photo = re.search(r'<img fetchpriority="high" src="(assets/img/photos/[^"]+)" srcset="([^"]+)"', body)
    doc = (build_head(title, desc, OG_IMAGE_FIXE.get(out) or og_image_for(body) or OG_IMAGE_DEFAUT, uses_icons, jsonld, scripts=scripts,
                       mesure=True, photo=photo.groups() if photo else None,
                       verifications=VERIFICATIONS_ACCUEIL if out == 'index.html' else (),
                       anti_robot=True)
           + body.rstrip('\n') + '\n</body>\n</html>\n')
    with open(os.path.join(OUT, out), 'w', encoding='utf-8') as f:
        f.write(doc)
    return {'out': out, 'title': title, 'desc': desc, 'size': len(doc.encode('utf-8'))}


# --------------------------------------------------------------------------
# Page 404
# --------------------------------------------------------------------------
def build_404():
    """Page 404 construite à partir de la page Support (même en-tête et pied)."""
    raw = open(os.path.join(OUT, 'support.html'), encoding='utf-8').read()
    head_end = raw.find('<body>') + len('<body>\n')
    body = raw[head_end:]
    s = body.find('<main id="contenu-principal" tabindex="-1">')
    e = body.find('</main>')
    main = '''<main id="contenu-principal" tabindex="-1">
<section id="top" style="position:relative;background:var(--ink);overflow:hidden">
  <img fetchpriority="high" src="https://images.unsplash.com/photo-1494412519320-aa613dfb7738?auto=format&amp;fit=crop&amp;w=2000&amp;q=72" alt="Terminal à conteneurs vu du ciel" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">
  <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,26,63,.86),rgba(6,26,63,.68))"></div>
  <div style="position:relative;max-width:1100px;margin:0 auto;padding:clamp(64px,9vw,128px) 24px;text-align:center;color:#fff">
    <span style="font-family:'IBM Plex Mono',monospace;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--accent)">Erreur 404</span>
    <h1 style="margin-top:16px;font-size:clamp(36px,5.4vw,68px);line-height:1;font-weight:800">Ce colis s'est égaré</h1>
    <p style="margin:20px auto 0;max-width:560px;font-size:18px;color:#c4d0ec">La page demandée n'existe pas ou a été déplacée.</p>
    <div style="margin-top:34px;display:flex;flex-wrap:wrap;gap:14px;justify-content:center">
      <a href="/index.html" class="hv-fill-cta" style="display:inline-flex;align-items:center;gap:12px;background:var(--accent);color:#fff;font-weight:700;padding:17px 26px;border-radius:13px">Retour à l'accueil<span style="width:9px;height:9px;border-top:2px solid #fff;border-right:2px solid #fff;transform:rotate(45deg);display:block"></span></a>
      <a href="/contacts.html" class="hv-glass-soft" style="display:inline-flex;align-items:center;border:1px solid rgba(255,255,255,.3);color:#fff;font-weight:700;padding:17px 26px;border-radius:13px">Nous contacter</a>
    </div>
  </div>
</section>
'''
    body = body[:s] + main + body[e:]
    # Chemins absolus : la page 404 peut être servie depuis n'importe quelle URL.
    body = re.sub(r'(href|src)="(?!https?:|tel:|mailto:|#|/)([^"]+)"', r'\1="/\2"', body)
    head = build_head('Page introuvable — Goship Express', "Cette page n'existe pas ou a été déplacée.", None, False, False, prefix='/')
    head = head.replace('<meta name="viewport"', '<meta name="robots" content="noindex">\n<meta name="viewport"')
    with open(os.path.join(OUT, '404.html'), 'w', encoding='utf-8') as f:
        f.write(head + body)


# --------------------------------------------------------------------------
# Espace client et tableau de bord
# --------------------------------------------------------------------------
def build_compte():
    """Pages de l'espace client, construites avec l'en-tête et le pied de la page Support."""
    raw = open(os.path.join(OUT, 'support.html'), encoding='utf-8').read()
    body = raw[raw.find('<body>') + len('<body>\n'):]
    s = body.find('<main id="contenu-principal" tabindex="-1">')
    e = body.find('</main>') + len('</main>')
    for out, gabarit, title, desc, noindex in COMPTE_PAGES:
        main = open(os.path.join(PAGES, gabarit), encoding='utf-8').read().strip('\n')
        main = poser_icones(main.replace('[[textes]]', textes_compte()))
        if '[[' in main:
            fail(f'{out}: repère non remplacé')
        # codes.js et impression.js ne servent qu'à « Mon compte » (factures
        # imprimables) : les autres pages de l'espace client s'en passent.
        # lieux.js (régions et villes) avant compte.js, qui s'en sert.
        # inactivite.js (déconnexion après un moment sans activité) seulement sur Mon compte :
        # c'est la seule page de l'espace client où une session ouverte montre quelque chose.
        # offres.js : les offres marketing de Mon compte, et la page de désinscription, qui
        # n'a besoin que de lui (aucune session n'y est demandée).
        # usage.js (mesure de l'usage, App Intelligence) avant compte.js, qui s'en sert : il ne
        # fait rien tant que mesureUsage n'est pas allumé dans config.js.
        # assistant-client.js (GoShip AI, Phase 5) : l'assistant des clients, sur toutes les pages de
        # l'espace client comme sur le reste du site (avec_assistant) ; inerte sans assistantClient: true
        # (sauf démonstration). Ses textes viennent de [[textes]] (tous les textes de l'espace client).
        scripts = avec_assistant(('api', 'usage', 'codes', 'impression', 'lieux', 'inactivite', 'compte', 'offres')
                                 if out == 'mon-compte.html'
                                 else ('api', 'offres') if out == 'desabonnement.html'
                                 else ('api', 'usage', 'lieux', 'compte'))
        # L'inscription porte mesure.js, qui n'y charge Google qu'une fois le compte
        # créé, pour compter l'inscription (voir mesure.js) ; les autres pages du compte, jamais.
        # anti_robot : un visiteur non connecté peut ouvrir l'assistant ici aussi (sauf sur Mon compte,
        # où l'on est toujours connecté : le défi n'y est jamais demandé)
        head = build_head(title, desc, OG_IMAGE_DEFAUT, False, False, scripts=scripts, noindex=noindex,
                          mesure=out == 'inscription.html', anti_robot=out != 'mon-compte.html')
        with open(os.path.join(OUT, out), 'w', encoding='utf-8') as f:
            f.write(head + body[:s] + main + body[e:])


def build_guides():
    """Pages guides (GUIDE_PAGES), construites avec l'en-tête et le pied de la page Support.

    Publiques, à la différence de l'espace client : mesure.js et aucun noindex. Elles ne
    portent que l'assistant des clients (avec_assistant), comme toutes les pages publiques."""
    raw = open(os.path.join(OUT, 'support.html'), encoding='utf-8').read()
    body = raw[raw.find('<body>') + len('<body>\n'):]
    s = body.find('<main id="contenu-principal" tabindex="-1">')
    e = body.find('</main>') + len('</main>')
    rapport = []
    for out, title, desc in GUIDE_PAGES:
        if len(title) > 65:
            fail(f'{out} : titre de {len(title)} signes, Google le couperait (65 au plus)')
        gabarit = out.replace('.html', '.guide.html')
        main = open(os.path.join(PAGES, gabarit), encoding='utf-8').read().strip('\n')
        if '[[estimation]]' in main:
            main = replace_once(main, '[[estimation]]', section_estimation(), out)
        main = poser_icones(main)
        if '[[' in main:
            fail(f'{out}: repère non remplacé')
        main = replace_once(main, '</main>', textes_compte(('assistant-',)) + '\n</main>', out)
        head = build_head(title, desc, OG_IMAGE_DEFAUT, False, False, scripts=avec_assistant(scripts_estimation(main)), mesure=True,
                          anti_robot=True)
        doc = head + body[:s] + main + body[e:]
        with open(os.path.join(OUT, out), 'w', encoding='utf-8') as f:
            f.write(doc)
        rapport.append({'out': out, 'title': title, 'desc': desc, 'size': len(doc.encode('utf-8'))})
    return rapport


# Le pied de page mène aux pages guides : sans lien, Google les juge sans importance
# (et un visiteur ne les trouve pas). « Adresse de réception USA » ouvre désormais
# la page qui l'explique, plutôt qu'un bloc de l'accueil.
# « #adresse » sur l'accueil lui-même, « index.html#adresse » ailleurs
PIED_SERVICES = r'<a href="(?:index\.html)?#adresse" class="hv-accent" style="color:#a4b3d6">Adresse de réception USA</a>'
PIED_NAVIGATION = '<a href="contacts.html" class="hv-accent" style="color:#a4b3d6">Contacts</a>'
PIED_CONFIDENTIALITE = '<a href="confidentialite.html" class="hv-accent" style="color:#a4b3d6">Confidentialité</a>'


def lien_pied(cible, texte):
    return f'<a href="{cible}" class="hv-accent" style="color:#a4b3d6">{texte}</a>'


def liens_du_pied(body, page):
    pied = body.rfind('<footer')
    tete, fin = body[:pied], body[pied:]
    fin = sub_count(PIED_SERVICES, lambda m: '\n        '.join([
        lien_pied('adresse-miami.html', 'Adresse de réception USA'),
        lien_pied('envoi-colis-haiti.html', 'Envoi vers Haïti'),
        lien_pied('envoi-colis-republique-dominicaine.html', 'Envoi vers la République dominicaine'),
    ]), fin, page)
    fin = replace_once(fin, PIED_NAVIGATION, '\n        '.join([
        lien_pied('tarifs.html', 'Tarifs'),
        lien_pied('faq.html', 'Questions fréquentes'),
        PIED_NAVIGATION,
    ]), page)
    # « Lire la FAQ » (accueil, Nos services) ouvrait les cinq questions de Contacts :
    # la page Questions fréquentes les reprend toutes, et bien d'autres.
    tete = tete.replace('href="contacts.html#faq"', 'href="faq.html"')
    # La société est une SRL (décision du propriétaire, 01/12/2026) : les maquettes
    # disaient « LLC », Facebook « SRL ». Une IA qui lit deux noms légaux doute que ce
    # soit la même entreprise (audit GEO du 26/11/2026).
    # Informations légales, à côté de Confidentialité, sur toutes les pages
    fin = replace_once(fin, PIED_CONFIDENTIALITE, PIED_CONFIDENTIALITE + '\n      '
                       + lien_pied('legal-information.html', 'Informations légales'), page)
    if '© 2026 Goship Express LLC' in fin:
        fin = replace_once(fin, '© 2026 Goship Express LLC', '© 2026 Goship Express SRL', page)
    return tete + fin


def build_admin():
    """Tableau de bord (réservé à l'équipe, en français uniquement)."""
    doc = open(os.path.join(PAGES, 'admin.html'), encoding='utf-8').read()
    # Les polices du tableau de bord : les mêmes que le site, servies par lui (préchargées)
    polices = '\n'.join(f'<link rel="preload" href="assets/fonts/{nom}" as="font" type="font/woff2" crossorigin>'
                        for nom in POLICES_PRECHARGEES)
    doc = poser_icones(doc.replace('[[polices]]', polices))
    # La même politique de sécurité que les autres pages : la page aux droits les
    # plus élevés ne doit pas être la seule à accepter un script venu d'ailleurs.
    doc = doc.replace('<meta charset="utf-8">\n',
                      '<meta charset="utf-8">\n'
                      f'<meta http-equiv="Content-Security-Policy" content="{csp()}">\n', 1)
    if 'Content-Security-Policy' not in doc:
        fail('admin.html : politique de sécurité non posée')
    if '[[' in doc:
        fail('admin.html : repère non remplacé')
    with open(os.path.join(OUT, 'admin.html'), 'w', encoding='utf-8') as f:
        f.write(doc)


# --------------------------------------------------------------------------
# CSS : états de survol
# --------------------------------------------------------------------------
def importantify(css):
    decls = [d.strip() for d in css.split(';') if d.strip()]
    return ';'.join(d if d.endswith('!important') else d + ' !important' for d in decls)


def write_hover_css():
    path = os.path.join(OUT, 'assets/css/site.css')
    css = open(path, encoding='utf-8').read()
    # Survol souris uniquement (évite les effets « collés » sur écran tactile) ;
    # les mêmes effets s'appliquent au focus clavier.
    hover = [f'.{cls}:hover{{{importantify(style)}}}' for style, cls in HOVER_NAMES.items()]
    focus = [f'.{cls}:focus-visible{{{importantify(style)}}}' for style, cls in HOVER_NAMES.items()]
    block = ('/*<hover>*/\n@media (hover:hover){\n' + '\n'.join('  ' + r for r in hover) + '\n}\n'
             + '\n'.join(focus) + '\n/*</hover>*/')
    css = re.sub(r'/\*<hover>\*/.*?/\*</hover>\*/', lambda _: block, css, flags=re.S)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(css)


ENTETES = [
    ('Content-Security-Policy', None),          # rempli par csp(entete=True)
    ('X-Frame-Options', 'DENY'),                # le site ne peut pas être affiché dans un cadre
    ('X-Content-Type-Options', 'nosniff'),
    ('Referrer-Policy', 'strict-origin-when-cross-origin'),
    ('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), interest-cohort=()'),
    ('Cross-Origin-Opener-Policy', 'same-origin'),
    ('Strict-Transport-Security', 'max-age=31536000; includeSubDomains'),
]


# Le .htaccess de goshipexpress.net (Hostinger), tel qu'il a été essayé en ligne le
# 26/10/2026. Il ne reprend pas ENTETES en entier : voir son bloc « En-têtes de sécurité ».
HTACCESS = r'''# ==========================================================================
#  Goship Express — réglages du serveur de goshipexpress.net (Hostinger)
# ==========================================================================
#  Écrit par outils/generateur/build.py (HTACCESS) : changez-le là.
#  Hostinger lit ce fichier à chaque requête ; GitHub Pages l'ignore, et
#  deploy.yml ne l'y envoie pas. Il part sur Hostinger avec le site, par la
#  branche « hostinger » (voir deploy.yml, job « envoyer-hostinger »).
# ==========================================================================

# Une adresse inconnue montre la page « introuvable » du site, pas celle de
# l'hébergeur. Ses liens commencent par « / » : elle s'affiche juste à
# n'importe quelle profondeur (/en/…, /ht/…).
ErrorDocument 404 /404.html

# --- Encodage : UTF-8, dit aussi dans l'en-tête ----------------------------
#  Les pages sont en UTF-8 et le disent dans <meta charset>, mais le serveur
#  répondait « Content-Type: text/html » sans encodage. Un navigateur lit la
#  balise ; un robot qui ne lit que l'en-tête (robots d'IA en Python, outils
#  de résumé) décodait en Latin-1 et lisait « HaÃ¯ti » (audit GEO du
#  26/11/2026). Les pages et le texte d'abord, puis les feuilles de style, les
#  scripts, le plan du site, robots.txt, le manifeste et les images SVG.
AddDefaultCharset UTF-8
<IfModule mod_mime.c>
  AddCharset UTF-8 .css .js .xml .txt .webmanifest .svg
</IfModule>

# --- Une seule adresse : goshipexpress.net, sans « www » --------------------
#  www.goshipexpress.net servait les mêmes pages : pour Google, deux sites en
#  double ; pour le client, deux sessions (connecté sur l'un, pas sur l'autre).
#  Renvoi définitif (301), adresse, paramètres et ancre gardés. En premier :
#  les règles suivantes ne voient plus que le domaine nu.
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteCond %{HTTP_HOST} ^www\.goshipexpress\.net$ [NC]
  RewriteRule ^ https://goshipexpress.net%{REQUEST_URI} [R=301,L,NE]
</IfModule>

# --- Les fichiers de travail ne sont jamais servis aux visiteurs ----------
#  Ils ne sont pas envoyés, mais si l'un arrivait par erreur, il resterait
#  caché. Le dossier .git est celui que Hostinger garde pour suivre la
#  branche « hostinger ».
#  Toujours « 404 », jamais « 403 » : un refus et un renvoi sur la même
#  adresse (outils/supabase.sql) donnaient l'un ou l'autre au hasard sur
#  Hostinger, et la surveillance attend 404. Les fichiers cachés (.htaccess,
#  .git) restent refusés.
#  Une seule exception : /version.json, à la racine, écrit par deploy.yml
#  (outils/production/version_publiee.py) et relu par le tableau de bord pour
#  signaler une mise en ligne ou une nouvelle version de l'application de
#  bureau. Il ne dit que l'empreinte du site et les liens des installateurs.
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteRule ^(outils|application-mobile|bureau|docs|\.git|\.github|\.claude)(/|$) - [R=404,L]
  RewriteCond %{REQUEST_URI} !^/version\.json$
  RewriteRule \.(sql|py|md|command|json|lock)$ - [R=404,L]
</IfModule>
<IfModule !mod_rewrite.c>
  <FilesMatch "^(?!version\.json$).*\.(sql|py|md|command|json|lock)$">
    Require all denied
  </FilesMatch>
</IfModule>
<FilesMatch "^\.">
  Require all denied
</FilesMatch>

# --- Adresses propres -----------------------------------------------------
#  Le visiteur voit goshipexpress.net/nos-services, pas nos-services.html,
#  et goshipexpress.net/en/, pas en/index.html. Les fichiers gardent leur
#  nom : les liens des pages aussi (ils marchent ainsi sur l'ordinateur, en
#  file:, et sur GitHub Pages). Une adresse en .html est servie telle
#  quelle, sans renvoi : chaque lien interne en .html coûtait un aller-retour
#  de plus (1 à 2 s sur un téléphone, contrôle qualité du 16/11/2026). Le
#  doublon ne gêne pas Google : chaque page désigne son adresse propre
#  (<link rel="canonical">), et le plan du site ne liste qu'elle.
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # nos-services/ (barre en trop) : vers nos-services. Un vrai dossier (en/)
  # garde sa barre.
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule ^(.+)/$ /$1 [R=301,L]

  # L'adresse propre sert le fichier .html du même nom, sans que l'adresse
  # affichée change. Seulement une adresse sans point ni barre finale : le
  # résultat (….html) n'y répond plus, la règle ne peut pas tourner en rond.
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteCond %{REQUEST_FILENAME}.html -f
  RewriteRule ^([^.]*[^./])$ $1.html [L]
</IfModule>

# --- Cache ----------------------------------------------------------------
#  Les pages ne portent pas de numéro de version : le navigateur les
#  redemande à chaque visite ; s'il n'y a rien de neuf, le serveur répond
#  « 304 » sans renvoyer le fichier. Les images et les polices changent
#  rarement : un jour. (L'ancien WordPress imposait une semaine à tout.)
#
#  Les scripts et les feuilles de style sont appelés par les pages avec leur
#  empreinte (site.css?v=3fa2c19e0b), posée à la publication dans la copie
#  qui part en ligne (deploy.yml, outils/production/versionner.py) : un
#  fichier changé change d'adresse, la copie gardée ne peut donc jamais être
#  ancienne. Ceux-là seulement sont gardés un an. Sans « v= » (un lien écrit
#  à la main, une page ouverte avant la publication), même règle que les
#  pages : rien n'est gardé.
<IfModule mod_expires.c>
  ExpiresActive Off
</IfModule>
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteCond %{QUERY_STRING} (^|&)v=[0-9a-f]{10}(&|$)
  RewriteRule \.(js|css)$ - [E=GS_VERSIONNE:1]
</IfModule>
<IfModule mod_headers.c>
  Header unset Expires
  <FilesMatch "\.(html?|js|css|txt|xml|json)$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
  <FilesMatch "\.(js|css)$">
    Header set Cache-Control "public, max-age=31536000, immutable" env=GS_VERSIONNE
  </FilesMatch>
  <FilesMatch "\.(png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf)$">
    Header set Cache-Control "public, max-age=86400"
  </FilesMatch>
</IfModule>

# --- En-têtes de sécurité -------------------------------------------------
#  Seuls ceux qui ne peuvent rien casser sont actifs. La politique complète
#  (CSP, Permissions-Policy, dans _headers) attend un essai page par page :
#  « camera=() » couperait le scan des codes-barres du tableau de bord. La
#  CSP de chaque page est déjà dans la page elle-même (balise meta).
#
#  Strict-Transport-Security : le navigateur qui a vu le site une fois ne
#  l'ouvre plus qu'en https, pendant un an, même si on tape http:// ou si un
#  réseau Wi-Fi piégé tente de le détourner. Sans includeSubDomains : les
#  sous-domaines de Brevo (envoie.…) et ftp.… ne sont pas concernés.
#  Sans preload : rien n'est inscrit dans les navigateurs, la règle reste
#  réversible (max-age=0).
#
#  X-Frame-Options et frame-ancestors : aucun autre site ne peut afficher
#  ces pages dans un cadre. Sans cela, une page piège pouvait montrer le
#  tableau de bord, invisible, sous ses propres boutons, et faire cliquer
#  un membre de l'équipe connecté sans qu'il le sache (« clickjacking »).
#  SAMEORIGIN / 'self' et non DENY : le site garde le droit de s'afficher
#  lui-même. Le cadre d'impression (impression.js) n'est pas concerné : il
#  est rempli par le script, il ne charge aucune page. La CSP de l'en-tête
#  ne porte que frame-ancestors, que la balise meta des pages ne peut pas
#  porter, plus upgrade-insecure-requests que Hostinger envoyait déjà de
#  lui-même (« Forcer HTTPS ») et que cette ligne remplace ; le navigateur
#  applique l'en-tête et la balise meta ensemble.
<IfModule mod_headers.c>
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Strict-Transport-Security "max-age=31536000"
  Header always set X-Frame-Options "SAMEORIGIN"
  Header always set Content-Security-Policy "frame-ancestors 'self'; upgrade-insecure-requests"
</IfModule>
'''


def write_entetes():
    """Fichiers d'en-têtes de sécurité, à côté du site.

    _headers   : lu tout seul par Netlify, Cloudflare Pages, Vercel…
    .htaccess  : lu tout seul par Hostinger (goshipexpress.net) ; contenu fixe, HTACCESS
    Un hébergeur qui ne lit ni l'un ni l'autre ignore simplement ces fichiers :
    les pages gardent alors la protection inscrite dans leur propre en-tête.
    """
    # mesure=True : l'en-tête vaut pour toutes les pages ; celles qui ne mesurent
    # rien (tableau de bord, espace client) gardent leur propre règle, plus stricte,
    # et le navigateur applique les deux à la fois.
    # anti_robot=True : l'en-tête vaut aussi pour la page Support ; les autres pages gardent leur propre
    # règle, sans Cloudflare, et le navigateur applique les deux.
    valeurs = [(nom, csp(entete=True, mesure=True, anti_robot=True) if valeur is None else valeur) for nom, valeur in ENTETES]

    lignes = ['# En-têtes de sécurité (Netlify, Cloudflare Pages…). Voir README.md, « Sécurité ».',
              '/*']
    lignes += [f'  {nom}: {valeur}' for nom, valeur in valeurs]
    with open(os.path.join(OUT, '_headers'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(lignes) + '\n')

    # Netlify / Cloudflare Pages : les dossiers de travail ne sont pas des pages du site
    interdits = ['# Les fichiers de travail ne sont pas servis aux visiteurs.',
                 '/outils/*             /404.html  404',
                 '/application-mobile/* /404.html  404',
                 '/README.md            /404.html  404']
    with open(os.path.join(OUT, '_redirects'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(interdits) + '\n')

    with open(os.path.join(OUT, '.htaccess'), 'w', encoding='utf-8') as f:
        f.write(HTACCESS)


def main():
    report = []
    for src, out, title, desc in MAIN_PAGES:
        report.append(convert(src, out, title, desc))
    for src in ARTICLES:
        report.append(convert(src, LINK_MAP[src]))
    build_404()
    build_compte()
    report += build_guides()
    build_admin()
    write_hover_css()
    write_entetes()
    unused = set(HOVER_NAMES) - USED_HOVERS
    for r in report:
        print(f"{r['out']:<44} {r['size'] / 1024:6.1f} Ko  | {r['title']}")
        print(f"{'':<44}            {r['desc']}")
    if unused:
        print('Survols non utilisés :', unused)


if __name__ == '__main__':
    main()
