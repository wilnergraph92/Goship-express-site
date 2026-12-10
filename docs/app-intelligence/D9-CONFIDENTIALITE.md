# GoShip App Intelligence — D9 : confidentialité et formulaires des stores (brouillon)

- Date : 10/12/2026
- Statut : **brouillon** ; décisions D9-a à D9-d **prises par écrit par le propriétaire le
  10/12/2026 : oui aux quatre** (§3) ; **texte du §4 approuvé le même jour, sans relecture
  juridique** (D9-e : non). Reste la relecture du créole par un locuteur natif. Rien n'est publié : ni la page
  `confidentialite.html` (et ses traductions), ni les formulaires de Google Play et de l'App Store,
  ni l'application. Aucune donnée n'est collectée.
- Autorisation : le propriétaire a demandé le 10/12/2026 de « préparer D9 » : rédiger, en brouillon
  dans la pull request de la branche `claude/serene-turing-yzmi11`, la mise à jour de la politique
  de confidentialité en quatre langues et les réponses des formulaires des stores, pour relecture.
  Cette autorisation ne couvre ni la modification des pages du site, ni la Phase C (collecte), ni
  aucune action chez Google, Apple ou Expo, ni la fusion, ni le déploiement.
- Ce document n'est pas un avis juridique. Il dit ce que fait le code, phrase par phrase, pour que
  la politique ne promette rien de faux. Une relecture par le juriste de l'avis du 25/11/2026 est
  recommandée avant publication.
- Références : [`CONCEPTION.md`](CONCEPTION.md) (§3, §5, §6, §8, D5, D8, D9, D10) et la migration
  `outils/supabase-app-intelligence.sql`.

---

## 1. Pourquoi D9 doit précéder toute collecte

La politique publiée aujourd'hui dit, dans la section « Application mobile GoShip Express »
(`confidentialite_application()` de `outils/generateur/build.py`) :

> **Ce que l'application ne fait pas :** aucune publicité, aucun pistage, aucune mesure d'audience,
> aucune localisation, aucun accès à vos contacts ni à vos photos.

Dès que la Phase C enverra des événements, « aucune mesure d'audience » deviendra faux, et les
formulaires des stores (« Sécurité des données » chez Google, « Confidentialité de l'app » chez
Apple) seront inexacts. Les deux stores demandent que ces déclarations soient justes pour la
version publiée. D'où l'ordre du §6 : le texte et les formulaires changent **le jour où** la version
qui mesure sort, ni avant (la page dirait qu'on mesure quand on ne mesure pas), ni après.

---

## 2. Ce que le code fait réellement (vérifié dans la migration)

### 2.1 Ce qui est collecté

| Donnée | Détail | Où c'est écrit |
|---|---|---|
| Numéro d'installation | un identifiant tiré au hasard par l'application au premier lancement, gardé dans le coffre-fort chiffré du téléphone (SecureStore). Ce n'est ni l'identifiant publicitaire, ni un identifiant matériel. Réinstaller l'application en crée un nouveau. Sur le site, il serait gardé dans le stockage du navigateur (Phase C, à confirmer). | `app_installations.id`, CONCEPTION §3.3 |
| Plateforme et version | `android`, `ios` ou `web`, et le numéro de version de l'application | `app_installations`, `app_evenements` |
| Événements d'usage | dix événements nommés : ouverture, début de session, inscription commencée ou terminée, connexion, pré-alerte créée, suivi consulté, factures consultées, scanner ouvert, notification touchée ; avec leur heure | `app_evenements.nom`, `survenu_le`, CONCEPTION §5 |
| Précisions fermées | une seule petite précision par événement, choisie dans une liste fermée : méthode (`email`, `google`), écran (`colis`, `suivi`, `liste`, `detail`), type de notification, démarrage à froid (oui ou non), et l'identifiant de la pré-alerte créée. Toute autre propriété est jetée par la base. | `app_evenements.proprietes`, liste blanche de `enregistrer_evenements_app` |
| Lien avec le compte | après la connexion, l'événement porte le compte client ; l'installation est rattachée au dernier compte connecté sur ce téléphone. Avant la connexion, trois événements seulement sont admis (ouverture, session, inscription commencée), sans compte. | `client_id`, D5 |
| Origine d'une inscription ou d'une pré-alerte | la plateforme (Android, iOS, Web) d'où elles viennent | `app_attributions` |

### 2.2 Ce qui n'est jamais collecté

- Aucun contenu d'écran : ni numéro de suivi, ni montant, ni description de colis, ni adresse, ni
  texte saisi. Une valeur libre est refusée par la base.
- Aucun identifiant publicitaire, aucun identifiant matériel (IMEI, numéro de série), aucune
  localisation, aucun contact, aucune photo.
- Aucune adresse IP n'est enregistrée avec ces événements. Comme pour tout le site et
  l'application, l'hébergeur (Supabase) voit l'adresse de connexion dans ses journaux techniques ;
  la politique actuelle couvre déjà l'hébergement.
- Aucun membre de l'équipe n'est mesuré (ses événements sont jetés).
- Aucun outil tiers : pas de Firebase Analytics, pas de Google Analytics dans l'application, pas de
  SDK publicitaire. Les événements vont directement dans la base de GoShip.

### 2.3 Qui voit quoi

- Seul le propriétaire (deux titulaires au plus, inscrits à la main, double authentification
  obligatoire) ouvre l'onglet « App Intelligence ». L'équipe ne le voit pas.
- L'onglet ne montre **aucune personne** : seulement des totaux, des taux (masqués sous 5 comptes)
  et des séries par jour.
- Rien n'est vendu ni partagé, rien ne sert à la publicité.

### 2.4 Combien de temps, et l'effacement

- Événements bruts : **90 jours**, puis effacés chaque nuit (D8).
- Totaux par jour et origine des inscriptions et pré-alertes : **25 mois** (D8).
- **Suppression du compte** (« Supprimer mon compte » ou la page « Fermer un compte ») : les
  événements bruts et les origines du compte sont effacés ; les totaux par jour restent, sans
  personne derrière (déclencheur `effacer_traces_app`).

---

## 3. Décisions à prendre dans D9

| # | Question | Décision du propriétaire (10/12/2026) | Pourquoi |
|---|---|---|---|
| D9-a | Offrir un interrupteur « Mesure de l'usage » dans l'application et dans « Mon compte » ? | **Oui (décidé)**, allumé d'office, éteignable à tout moment ; éteint, plus aucun événement ne part de cet appareil. | Les formulaires des stores demandent si la collecte est facultative ; « oui » est plus simple à défendre, et cohérent avec le site qui respecte déjà « Ne pas me suivre ». Coût : un réglage de plus en Phase C. |
| D9-b | Sur le site, respecter « Global Privacy Control » et « Ne pas me suivre » comme le fait déjà `mesure.js` ? | **Oui (décidé)** : rien ne part du navigateur qui les active. | Même règle partout sur le site ; la politique le dit déjà pour Google Analytics. |
| D9-c | Événements avant la connexion (D5, déjà décidée) : les mentionner ? | **Oui (décidé)**, en une phrase. | Ils existent ; les taire rendrait le texte inexact. |
| D9-d | Engagement « jamais pour la publicité ni pour vous envoyer des offres » ? | **Oui (décidé)**. | Rien dans le code ne relie ces données au Centre de communication ; c'est une promesse qui engage la suite. |
| D9-e | Relecture juridique avant publication ? | **Non** : le propriétaire approuve le texte tel qu'il est (10/12/2026). | Ce document n'est pas un avis juridique ; le choix est celui du propriétaire. |

Le propriétaire a répondu **oui** à D9-a, D9-b, D9-c et D9-d le 10/12/2026 (« oui à D9-a, D9-b,
D9-c et D9-d ») : le texte du §4 les reprend tels quels. Ces réponses engagent la Phase C (§6) :
l'interrupteur « Mesure de l'usage » dans l'application et dans « Mon compte », et le respect de
« Global Privacy Control » et « Ne pas me suivre » sur le site, sont des exigences de cette phase.
Elles n'autorisent ni la publication du texte, ni la Phase C.

---

## 4. Texte proposé pour la politique de confidentialité

Deux changements, dans les quatre langues :

1. Dans la section « Application mobile GoShip Express », la puce « Ce que l'application ne fait
   pas » perd « aucune mesure d'audience » et gagne un renvoi vers la nouvelle section.
2. Une nouvelle section « Mesure de l'usage de l'application et de l'espace client » (ancre
   `#usage`), posée après la section « Application mobile ».

Les balises `{1}…{/1}` marquent le gras, comme dans `outils/traductions/*.json`.

### 4.1 Français

**Puce remplacée**

> {1}Ce que l'application ne fait pas :{/1} aucune publicité, aucun pistage publicitaire, aucune
> localisation, aucun accès à vos contacts ni à vos photos. Elle mesure seulement son usage, sans
> outil tiers, comme l'explique la section « Mesure de l'usage » ci-dessous.

**Nouvelle section : Mesure de l'usage de l'application et de l'espace client**

> Pour savoir si l'application et l'espace client vous rendent service (combien de personnes les
> ouvrent, suivent leurs colis, consultent leurs factures, créent des pré-alertes) et les
> améliorer, ils envoient à GoShip Express de courts signaux d'usage. Ils vont directement dans
> notre propre base de données : aucun outil de mesure tiers n'est utilisé.
>
> - {1}Ce qui est envoyé :{/1} le nom de l'action (ouverture, connexion, suivi consulté, factures
>   consultées, pré-alerte créée, scanner ouvert, notification touchée…), son heure, la plateforme
>   (Android, iPhone ou site) et la version de l'application, avec un numéro d'installation tiré au
>   hasard au premier lancement. Ce numéro n'est ni l'identifiant publicitaire ni un identifiant de
>   votre téléphone, et une réinstallation en crée un nouveau.
> - {1}Ce qui n'est jamais envoyé :{/1} le contenu de vos écrans (numéros de suivi, montants,
>   descriptions, adresses), ce que vous saisissez, votre localisation, vos contacts ou vos photos.
>   Nous n'enregistrons pas votre adresse IP avec ces signaux.
> - {1}Avec ou sans compte :{/1} avant la connexion, seules l'ouverture de l'application et le début
>   d'une inscription sont envoyés, sans lien avec une personne. Une fois connecté, les signaux sont
>   rattachés à votre compte.
> - {1}Qui les voit :{/1} uniquement la direction de GoShip Express, sous forme de totaux : aucun
>   tableau ne montre une personne. Ils ne sont ni vendus, ni partagés, ni utilisés pour la
>   publicité ou pour vous envoyer des offres.
> - {1}Combien de temps :{/1} les signaux sont effacés après 90 jours ; les totaux par jour sont
>   gardés 25 mois.
> - {1}Arrêter la mesure :{/1} à tout moment, dans l'application ({1}Compte &gt; Mesure de
>   l'usage{/1}) ou dans votre espace client en ligne. Sur le site, rien n'est envoyé si votre
>   navigateur active « Global Privacy Control » ou « Ne pas me suivre ».
> - {1}Supprimer votre compte{/1} efface aussi vos signaux d'usage ; seuls restent les totaux par
>   jour, sans lien avec vous.

### 4.2 English

**Replaced bullet**

> {1}What the app does not do:{/1} no advertising, no advertising tracking, no location, no access
> to your contacts or photos. It only measures how it is used, without any third-party tool, as
> explained in the "Usage measurement" section below.

**New section: Usage measurement in the app and your online account**

> To know whether the app and your online account are useful to you (how many people open them,
> track their parcels, view their invoices, create pre-alerts) and to improve them, they send short
> usage signals to GoShip Express. These go straight into our own database: no third-party
> analytics tool is used.
>
> - {1}What is sent:{/1} the name of the action (opening, sign-in, tracking viewed, invoices
>   viewed, pre-alert created, scanner opened, notification tapped…), its time, the platform
>   (Android, iPhone or website) and the app version, with an installation number drawn at random
>   on first launch. This number is neither the advertising identifier nor an identifier of your
>   phone, and reinstalling the app creates a new one.
> - {1}What is never sent:{/1} what is on your screens (tracking numbers, amounts, descriptions,
>   addresses), what you type, your location, your contacts or your photos. We do not record your
>   IP address with these signals.
> - {1}With or without an account:{/1} before you sign in, only the app being opened and the start
>   of a sign-up are sent, linked to no one. Once you are signed in, signals are linked to your
>   account.
> - {1}Who sees them:{/1} only GoShip Express management, as totals: no report shows an
>   individual. They are not sold, not shared, and not used for advertising or to send you offers.
> - {1}How long:{/1} signals are deleted after 90 days; daily totals are kept for 25 months.
> - {1}Stopping the measurement:{/1} at any time, in the app ({1}Account &gt; Usage
>   measurement{/1}) or in your online account. On the website, nothing is sent if your browser
>   turns on "Global Privacy Control" or "Do Not Track".
> - {1}Deleting your account{/1} also deletes your usage signals; only daily totals remain, not
>   linked to you.

### 4.3 Español

**Viñeta reemplazada**

> {1}Lo que la aplicación no hace:{/1} ninguna publicidad, ningún rastreo publicitario, ninguna
> localización, ningún acceso a sus contactos ni a sus fotos. Solo mide su uso, sin herramientas de
> terceros, como se explica en la sección «Medición del uso» más abajo.

**Nueva sección: Medición del uso de la aplicación y de su cuenta en línea**

> Para saber si la aplicación y su cuenta en línea le son útiles (cuántas personas las abren,
> siguen sus paquetes, consultan sus facturas, crean prealertas) y mejorarlas, envían a GoShip
> Express breves señales de uso. Van directamente a nuestra propia base de datos: no se usa ninguna
> herramienta de medición de terceros.
>
> - {1}Lo que se envía:{/1} el nombre de la acción (apertura, inicio de sesión, seguimiento
>   consultado, facturas consultadas, prealerta creada, escáner abierto, notificación tocada…), su
>   hora, la plataforma (Android, iPhone o sitio web) y la versión de la aplicación, con un número
>   de instalación elegido al azar en el primer inicio. Este número no es el identificador
>   publicitario ni un identificador de su teléfono, y reinstalar la aplicación crea uno nuevo.
> - {1}Lo que nunca se envía:{/1} el contenido de sus pantallas (números de seguimiento, montos,
>   descripciones, direcciones), lo que usted escribe, su ubicación, sus contactos o sus fotos. No
>   registramos su dirección IP con estas señales.
> - {1}Con o sin cuenta:{/1} antes de iniciar sesión, solo se envían la apertura de la aplicación y
>   el inicio de un registro, sin vínculo con ninguna persona. Una vez iniciada la sesión, las
>   señales quedan vinculadas a su cuenta.
> - {1}Quién las ve:{/1} solo la dirección de GoShip Express, en forma de totales: ningún informe
>   muestra a una persona. No se venden, no se comparten y no se usan para publicidad ni para
>   enviarle ofertas.
> - {1}Cuánto tiempo:{/1} las señales se borran a los 90 días; los totales diarios se conservan
>   25 meses.
> - {1}Detener la medición:{/1} en cualquier momento, en la aplicación ({1}Cuenta &gt; Medición
>   del uso{/1}) o en su cuenta en línea. En el sitio web, no se envía nada si su navegador activa
>   «Global Privacy Control» o «No rastrear».
> - {1}Eliminar su cuenta{/1} borra también sus señales de uso; solo quedan los totales diarios,
>   sin vínculo con usted.

### 4.4 Kreyòl ayisyen

À faire relire par un locuteur natif avant publication, comme les autres textes créoles du site.

**Pwen ki ranplase**

> {1}Sa aplikasyon an pa fè:{/1} okenn piblisite, okenn swivi pou piblisite, okenn lokalizasyon,
> li pa antre nan kontak ou ni nan foto ou. Li sèlman mezire jan yo itilize l, san okenn zouti lòt
> konpayi, jan seksyon « Mezi itilizasyon » ki anba a eksplike l.

**Nouvo seksyon: Mezi itilizasyon aplikasyon an ak kont ou sou sit la**

> Pou nou konnen si aplikasyon an ak kont ou sou sit la itil ou (konbyen moun ki louvri yo, ki
> swiv koli yo, ki gade fakti yo, ki kreye pre-alèt) epi pou nou amelyore yo, yo voye ti siyal
> itilizasyon bay GoShip Express. Siyal sa yo ale dirèkteman nan pwòp baz done nou: nou pa sèvi ak
> okenn zouti mezi lòt konpayi.
>
> - {1}Sa yo voye:{/1} non aksyon an (louvri, konekte, swivi koli, gade fakti, kreye pre-alèt,
>   louvri eskanè, touche yon notifikasyon…), lè li fèt la, platfòm nan (Android, iPhone oswa sit
>   la) ak vèsyon aplikasyon an, ansanm ak yon nimewo enstalasyon ki chwazi o aza premye fwa ou
>   louvri l. Nimewo sa a se pa idantifyan piblisite a ni yon idantifyan telefòn ou, e si ou
>   reenstale aplikasyon an, li kreye yon lòt.
> - {1}Sa yo pa janm voye:{/1} sa ki sou ekran ou (nimewo swivi, montan, deskripsyon, adrès), sa ou
>   ekri, kote ou ye, kontak ou oswa foto ou. Nou pa anrejistre adrès IP ou ak siyal sa yo.
> - {1}Avèk oswa san kont:{/1} anvan ou konekte, se sèlman lè ou louvri aplikasyon an ak lè ou
>   kòmanse yon enskripsyon yo voye, san lyen ak okenn moun. Lè ou fin konekte, siyal yo mare ak
>   kont ou.
> - {1}Ki moun ki wè yo:{/1} se sèlman direksyon GoShip Express, an total: okenn rapò pa montre yon
>   moun. Nou pa vann yo, nou pa pataje yo, e nou pa sèvi ak yo pou piblisite ni pou voye òf ba ou.
> - {1}Pou konbyen tan:{/1} siyal yo efase apre 90 jou; total pa jou yo kenbe pandan 25 mwa.
> - {1}Kanpe mezi a:{/1} nenpòt ki lè, nan aplikasyon an ({1}Kont &gt; Mezi itilizasyon{/1})
>   oswa nan kont ou sou sit la. Sou sit la, anyen pa pati si navigatè ou aktive « Global Privacy
>   Control » oswa « Pa swiv mwen ».
> - {1}Si ou efase kont ou{/1}, siyal itilizasyon ou yo efase tou; se sèlman total pa jou yo ki
>   rete, san lyen avè ou.

---

## 5. Réponses proposées pour les formulaires des stores

Seules les **additions** dues à App Intelligence sont listées : les déclarations actuelles (compte,
contact, colis, notifications, appareil photo) ne changent pas. Les libellés exacts des formulaires
évoluent : les vérifier au moment de remplir, et garder la réponse la plus prudente en cas de doute.

### 5.1 Google Play — « Sécurité des données » (Data safety)

| Question | Réponse proposée | Justification |
|---|---|---|
| Type de données : **Activité dans les applications → Interactions avec l'application** | **Collectées** | les événements du §2.1 |
| Type de données : **Appareil ou autres identifiants** | **Collectées** (réponse prudente) | le numéro d'installation est un identifiant propre à l'application ; Google range les identifiants d'installation dans cette catégorie |
| Finalité | **Analyses** (Analytics) seulement | ni publicité, ni marketing, ni personnalisation |
| Partagées avec des tiers ? | **Non** | Supabase héberge pour le compte de GoShip (prestataire), ce que Google ne compte pas comme un partage |
| Traitement éphémère ? | **Non** | gardées 90 jours |
| Collecte obligatoire ou facultative ? | **Facultative** | interrupteur « Mesure de l'usage » (D9-a, décidé) |
| Chiffrées en transit ? | **Oui** | HTTPS |
| Les utilisateurs peuvent demander la suppression ? | **Oui** | « Supprimer mon compte » et la page « Fermer un compte », déjà déclarées |

### 5.2 Apple — « Confidentialité de l'app » (App Privacy)

| Question | Réponse proposée | Justification |
|---|---|---|
| Type de données : **Données d'utilisation → Interaction avec le produit** | **Collectées** | les événements du §2.1 |
| Type de données : **Identifiants → Identifiant de l'appareil** | **Collectées** (réponse prudente) | le numéro d'installation ; Apple ne précise pas si un identifiant tiré par l'application en relève, d'où la prudence |
| Finalité | **Analyses** (Analytics) seulement | |
| Liées à l'identité de l'utilisateur ? | **Oui** | rattachées au compte après la connexion |
| Utilisées pour le pistage (tracking) ? | **Non** | aucune donnée croisée avec celles d'autres entreprises, aucune publicité, aucun courtier : la demande d'autorisation de suivi (ATT) n'est pas nécessaire |

---

## 6. Mise en œuvre

État au 10/12/2026 : l'étape 1 et l'étape 2 (« Mon compte » et l'application, version 1.0.2) sont
écrites et éprouvées, **interrupteur `mesureUsage` du site éteint** (CONCEPTION §18 et §19) ; rien
n'est publié, construit ni mesuré.

Chaque étape demande sa propre autorisation écrite.

1. **Le texte sur le site** : une fonction `confidentialite_usage()` dans `outils/generateur/build.py`,
   posée **seulement** quand la mesure est réellement en service (un réglage, sur le modèle de
   `mesure_active()` pour Google Analytics) ; la puce de `confidentialite_application()` change au
   même moment. Traductions dans `outils/traductions/*.json`, puis `build.py` et `traduire.py`.
2. **La Phase C** (D10 : EAS Update ou nouvelle version) : l'application et « Mon compte » n'envoient
   rien tant que la migration n'est pas en production (D12) ; l'interrupteur D9-a et la règle D9-b y
   sont écrits.
3. **Le jour de la sortie** : formulaires des stores mis à jour (§5) **avant** de soumettre la
   version qui mesure ; page publiée le même jour.
4. Rien n'est envoyé aux clients pour annoncer ce changement sans autorisation distincte.

---

## 7. Ce qui reste fermé

- Aucune page du site n'est modifiée par ce brouillon ; aucune action chez Google, Apple ou Expo.
- Phases C, D, G, H, I non autorisées ; décisions D6, D7, D9 (ce brouillon en est la préparation),
  D10, D12, D14 ouvertes.
- Le Communication Center reste hors sujet (Phase 1.3.1 NON VALIDÉE, Phase 2 NON AUTORISÉE) : la
  section « Offres et nouvelles » de la politique n'est pas touchée.
