# GoShip AI — Relecture du propriétaire : fiches et modules

> **Généré** par `python3 outils/goship-ai/relecture.py` à partir des fichiers du dépôt : ne pas modifier à la main. Ce document ne valide rien. Il rassemble tout ce que l'assistant dirait (fiches) et tout ce que l'équipe apprendrait (modules), pour que le propriétaire le lise avant de décider.

## Comment valider

1. Lisez chaque fiche et chaque module. Notez ce qui est faux, incomplet ou mal dit : il sera corrigé dans le dépôt, et ce document régénéré (les empreintes changent).
2. Donnez votre décision par écrit, élément par élément ou en bloc : « validé », « à corriger : … » ou « refusé ». Une validation désigne l'empreinte lue : un fichier modifié ensuite doit être relu.
3. Nommez la base où la validation s'enregistre. Une validation ne vaut que pour la base où elle est faite (projet d'essai E, puis production quand elle sera autorisée). Sur le projet d'essai E, App Intelligence n'est pas installée : une fiche **sensible** n'y peut pas être approuvée.
4. Une fiche sensible avec « décision du propriétaire requise » demande en plus la référence d'une décision écrite (par exemple la décision du 01/12/2026 sur la promotion du transport).

## 1. Les fiches de connaissance (14)

Une fiche est ce que l'assistant a le droit de dire. Les mots entre doubles accolades (`{{tarif_par_livre}}`) ne sont pas des valeurs écrites : l'assistant les lit dans la base au moment de répondre (le tarif en vigueur, promotion comprise). Le texte ne contient donc aucun prix ; c'est la phrase autour que vous validez.

### 1.1 Annoncer un achat avant son arrivée (pré-alerte)

| | |
|---|---|
| Identifiant | `client.achats.annoncer` (langue : fr) |
| Qui la lit | les clients connectés |
| Classe | client (approuvée par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/client/mon-compte/client.achats.annoncer.fr.md` |
| Empreinte SHA-256 | `33413ed934307be6dab372a8f0a6fb25e3e5a3b5d3d65f272201a6ae90599f76` |

> Quand vous achetez en ligne un article livré à votre adresse de Miami, vous pouvez l'annoncer à GoShip
> avant son arrivée. On appelle cela une pré-alerte. Vous l'annoncez depuis « Mon compte » sur le site,
> ou depuis l'application.
>
> Indiquez le numéro de suivi du transporteur : il figure dans les détails d'expédition du magasin. Le
> numéro de commande du magasin n'est pas un numéro de suivi ; il a son propre champ. Vous pouvez ajouter
> d'autres numéros de suivi pour le même achat.
>
> Votre profil doit être complet (nom, téléphone, pays et ville) pour annoncer un achat. S'il ne l'est
> pas, complétez-le d'abord dans « Mon compte ».
>
> Quand le colis arrive à l'entrepôt de Miami et qu'il est enregistré avec un de ces numéros de suivi,
> votre achat annoncé est reconnu tout seul et apparaît comme arrivé à Miami. « Livré par le
> transporteur » veut dire que le transporteur l'a déposé : ce n'est pas encore la réception par GoShip.
>
> Questions types :
> - Comment annoncer un achat ?
> - Comment faire une pré-alerte ?
> - Où mettre le numéro de suivi de mon colis ?
> - Je ne peux pas annoncer mon achat
> - How do I pre-alert a package?
> - Where do I enter my tracking number?
> - ¿Cómo hago una pre-alerta?
> - ¿Dónde pongo el número de rastreo?

### 1.2 Ce que veulent dire les étapes d'un achat en route

| | |
|---|---|
| Identifiant | `client.achats.statuts` (langue : fr) |
| Qui la lit | les clients connectés |
| Classe | client (approuvée par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/client/mon-compte/client.achats.statuts.fr.md` |
| Empreinte SHA-256 | `a54d7371f1c8836546baf334d81f6bfc7844f3aa87386004846d8276a6905968` |

> Dans « Mon compte », chaque achat annoncé montre ce qu'en dit son transporteur, avant l'arrivée à
> Miami. Ces nouvelles viennent du transporteur, pas de GoShip.
>
> - « En attente des premières nouvelles du transporteur » : le numéro est accepté mais le transporteur
>   ne l'a pas encore scanné. Cela peut prendre quelques jours.
> - « Le vendeur a préparé l'envoi », puis « En route vers Miami » : le colis voyage vers l'entrepôt.
> - « Livré par le transporteur — en attente de réception à l'entrepôt GoShip » : le transporteur l'a
>   déposé. GoShip ne l'a pas encore enregistré.
> - « Arrivé à Miami » : GoShip a reçu le colis ; il se suit ensuite dans « Mes colis ».
> - « Tentative de livraison échouée », « Incident chez le transporteur » ou « Retourné à
>   l'expéditeur » : contactez le magasin ou le transporteur.
> - « Ceci ressemble à un numéro de commande » : entrez le numéro de suivi du transporteur, indiqué dans
>   les détails d'expédition.
> - « Amazon ne partage pas ce suivi » : votre colis sera suivi dès son arrivée à Miami.
>
> Questions types :
> - Que veut dire le statut de mon achat ?
> - Le transporteur dit livré mais GoShip n'a pas reçu mon colis
> - Mon achat annoncé est en attente des premières nouvelles
> - Que veut dire « Arrivé à Miami » ?
> - What does my purchase status mean?
> - The carrier says delivered but my package is not received
> - ¿Qué significa el estado de mi compra?
> - El transportista dice entregado pero GoShip no lo recibió

### 1.3 Comment se calcule le prix du transport

| | |
|---|---|
| Identifiant | `client.tarifs.transport` (langue : fr) |
| Qui la lit | les clients connectés |
| Classe | SENSIBLE (approuvée par le titulaire propriétaire seul, code de double authentification, motif et référence de décision) |
| Décision du propriétaire requise | **oui** |
| Fichier | `docs/goship-ai/connaissances/client/tarifs/client.tarifs.transport.fr.md` |
| Empreinte SHA-256 | `5da23e6764ef80dddc9ca19a28ff1213fe3dca381fcdee0ea48d4acaa3575122` |

> Le transport est facturé au poids : {{tarif_par_livre}} par livre, au tarif en vigueur (promotion
> comprise, s'il y en a une).
>
> Des frais de service de {{frais_service}} s'ajoutent une seule fois par facture, jamais deux fois :
> quand plusieurs colis sont regroupés sur une même facture, ou au moment du paiement.
>
> Le prix d'un colis est fixé quand il est enregistré : un changement de tarif ne modifie pas une
> facture déjà remise.
>
> Questions types :
> - Comment est calculé le prix de mon colis ?
> - Pourquoi les frais de service sont sur ma facture ?
> - Les frais de service sont-ils comptés deux fois ?
> - Le prix de mon colis peut-il changer ?
> - How is the price of my package calculated?
> - ¿Cómo se calcula el precio de mi paquete?

### 1.4 L'onglet Pré-alertes du tableau de bord

| | |
|---|---|
| Identifiant | `interne.prealertes.traiter` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/prealertes/interne.prealertes.traiter.fr.md` |
| Empreinte SHA-256 | `74b2d2fd4fe33c0c593705bb27f933363ad9aea8811758bb28b80595f76794d9` |

> L'onglet « Pré-alertes » montre les achats que les clients ont annoncés avant leur arrivée. Le filtre
> choisit les pré-alertes en attente, reçues, annulées, ou toutes.
>
> Une pré-alerte passe à « Reçue » toute seule quand un colis est enregistré pour le même client avec le
> même numéro de suivi. Il n'y a rien à faire à la main.
>
> Modifier une pré-alerte en attente demande la permission shipments.edit ; le motif est facultatif.
> La supprimer demande shipments.delete et un motif obligatoire ; une pré-alerte déjà reçue ne se
> supprime jamais. Le journal garde une trace de chaque modification et de chaque suppression.

### 1.5 Utiliser le poste de scan

| | |
|---|---|
| Identifiant | `interne.scanner.poste` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/scanner/interne.scanner.poste.fr.md` |
| Empreinte SHA-256 | `49e5b1b260c446acc07d4faaa64e0c8cd7be5f9da90bf4f3a3a112c493981787` |

> L'onglet « Poste de scan » du tableau de bord lit l'étiquette d'un colis : le code-barres (le numéro du
> colis) ou le QR code. On peut aussi taper le numéro. Un scanner USB ou Bluetooth en mode clavier n'a
> rien à installer : scannez un code pour le vérifier.
>
> Avant de commencer, choisissez le lieu de ce poste. Le mode « Consulter, puis choisir l'opération »
> affiche, à chaque scan, le colis et les opérations permises ; vous choisissez ensuite l'opération. Les
> derniers scans restent affichés à côté ; la case « Son » règle le son des lectures.
>
> Le statut d'un colis ne change que par une opération enregistrée : la base applique ses règles, et une
> opération refusée affiche sa raison. Un même scan renvoyé après une coupure de réseau n'est pas
> enregistré deux fois.
>
> Un numéro de suivi de vendeur qui ne correspond à aucun colis : le poste montre les pré-alertes en
> attente qui portent ce numéro. En choisir une ouvre le formulaire de colis déjà rempli.

### 1.6 Votre adresse à Miami : comment acheter aux États-Unis avec GoShip

| | |
|---|---|
| Identifiant | `public.adresse_miami.fonctionnement` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/public/adresse-miami/public.adresse_miami.fonctionnement.fr.md` |
| Empreinte SHA-256 | `d2212d6d3b20eebfc22a8ff122974742bc8f3a887ce24ba9f6662d6a8d8429cd` |

> Beaucoup de boutiques en ligne américaines ne livrent ni en Haïti ni en République dominicaine, mais
> elles livrent en Floride. En ouvrant un compte GoShip, vous recevez une adresse à votre nom, à notre
> entrepôt de Medley, dans l'agglomération de Miami. En République dominicaine, on appelle aussi cela un
> « casillero ». L'ouverture du compte et de l'adresse est sans frais.
>
> Comment ça marche :
>
> 1. Créez votre compte sur le site ou dans l'application. Votre adresse et votre code client GSE
>    s'affichent aussitôt dans « Mon compte ».
> 2. Au moment de payer sur la boutique en ligne, copiez cette adresse comme adresse de livraison, avec
>    votre code client juste après votre nom. C'est ainsi que nous reconnaissons vos colis dès leur
>    arrivée.
> 3. Annoncez votre achat dans « Mon compte » avec le numéro de suivi du vendeur.
> 4. Dès que le colis arrive, nous l'enregistrons et le photographions. Il apparaît dans « Mon compte »
>    et dans l'application.
> 5. Nous l'envoyons par avion ou par bateau vers Haïti ou la République dominicaine.
>
> L'adresse exacte, prête à copier, se trouve dans votre compte une fois qu'il est ouvert.
>
> Ce qui est compris : la réception de vos colis avec une photo de chacun, une garde gratuite pour
> regrouper plusieurs achats en un seul envoi, le suivi de chaque étape sur le site et dans
> l'application, et un emballage renforcé sur demande. Vous payez le transport de vos colis : les tarifs
> sont sur la page « Tarifs » du site. Les marchandises dangereuses et interdites ne peuvent pas voyager.
>
> Questions types :
> - Comment avoir une adresse à Miami ?
> - Comment acheter sur Amazon et recevoir en Haïti ?
> - Comment acheter aux États-Unis depuis la République dominicaine ?
> - C'est quoi un casillero ?
> - Est-ce que l'adresse est gratuite ?
> - Quelle adresse mettre sur la boutique en ligne ?
> - How do I get a Miami address?
> - How can I shop in the United States and ship to Haiti?
> - ¿Cómo obtengo una dirección en Miami?
> - ¿Cómo funciona el casillero?

### 1.7 Mes colis sont-ils assurés ?

| | |
|---|---|
| Identifiant | `public.assurance.couverture` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | **oui** |
| Fichier | `docs/goship-ai/connaissances/public/assurance/public.assurance.couverture.fr.md` |
| Empreinte SHA-256 | `6da9d4bb181bc3dbbe8bf36685622cf4e075715b23212061358ba883b1c44a8e` |

> Une couverture de base de vos colis est incluse.
>
> Pour les envois de valeur, ou les marchandises sensibles, nous proposons une assurance complémentaire,
> calculée sur la valeur déclarée. Demandez-la avant l'envoi.
>
> Un emballage renforcé est aussi possible sur demande.
>
> Questions types :
> - Mes colis sont-ils assurés ?
> - Est-ce que vous avez une assurance ?
> - Que se passe-t-il si mon colis est perdu ?
> - Que se passe-t-il si mon colis est abîmé ?
> - Is my package insured?
> - What if my package is lost?
> - ¿Mi paquete está asegurado?
> - ¿Qué pasa si se pierde mi paquete?

### 1.8 Comment joindre GoShip Express

| | |
|---|---|
| Identifiant | `public.contact.joindre` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/public/contact/public.contact.joindre.fr.md` |
| Empreinte SHA-256 | `f4c4b16ad53a2fcaf4dd1b0b6c75299ab8c42b0b7ddd379ef77146dc06162a05` |

> Notre équipe vous répond du lundi au samedi, de 8 h à 18 h, par WhatsApp, par téléphone ou par e-mail.
>
> Le numéro, le lien WhatsApp et l'adresse e-mail sont sur la page « Contact » du site et en bas de
> chaque page. Vous pouvez aussi demander ici à parler à une personne de l'équipe.
>
> Questions types :
> - Comment vous joindre ?
> - Quel est votre numéro de téléphone ?
> - Avez-vous WhatsApp ?
> - Quelles sont vos heures d'ouverture ?
> - Je veux parler à quelqu'un
> - How can I contact you?
> - What are your opening hours?
> - ¿Cómo los contacto?
> - ¿Cuál es su horario?

### 1.9 Combien de temps prend un envoi

| | |
|---|---|
| Identifiant | `public.delais.envoi` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | **oui** |
| Fichier | `docs/goship-ai/connaissances/public/delais/public.delais.envoi.fr.md` |
| Empreinte SHA-256 | `f01103e3860019527eaa706cfb46032f9f88a1da172ebbadf86c700651f1dff5` |

> Le délai dépend du mode de transport et de la destination :
>
> - par avion, c'est le plus rapide, avec des départs plusieurs fois par semaine vers Port-au-Prince ;
> - par bateau, c'est plus long, mais adapté aux gros volumes, avec un départ chaque semaine vers
>   Port-au-Prince ;
> - en province, en Haïti comme en République dominicaine, les délais varient selon la zone.
>
> Les délais indicatifs, pour Haïti et pour la République dominicaine, sont donnés sur les pages
> « Envoi vers Haïti » et « Envoi vers la République dominicaine » du site, et dans les questions
> fréquentes. Ils sont indicatifs, hors formalités exceptionnelles.
>
> À son arrivée à notre entrepôt de Miami, chaque colis est enregistré et photographié : vous le voyez
> alors dans « Mon compte » et dans l'application, et chaque étape suivante y est datée.
>
> Questions types :
> - Combien de temps prend un envoi ?
> - Quel est le délai de livraison en Haïti ?
> - Quel est le délai pour la République dominicaine ?
> - Combien de temps par avion ?
> - Combien de temps par bateau ?
> - Quand part le prochain avion ?
> - How long does shipping take?
> - How long does it take to ship to Haiti?
> - ¿Cuánto tarda el envío?
> - ¿Cuánto tiempo tarda a República Dominicana?

### 1.10 La douane : qui s'en occupe et ce qu'elle coûte

| | |
|---|---|
| Identifiant | `public.douane.dedouanement` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/public/douane/public.douane.dedouanement.fr.md` |
| Empreinte SHA-256 | `1023d69449c9f9acf71f79e3880cda8a73b0c47b98e34174de5f72d62bb3791b` |

> Nous nous occupons de la douane. Le dédouanement est inclus : nos équipes locales préparent les
> documents et s'occupent des formalités à l'arrivée, en Haïti comme en République dominicaine.
>
> Les frais de douane eux-mêmes, quand il y en a, ne sont pas compris dans le transport : ils s'y
> ajoutent.
>
> Toutes les marchandises peuvent être inspectées par les autorités douanières. Certains objets ne
> voyagent pas du tout : consultez la liste des marchandises dangereuses et interdites avant d'acheter,
> et demandez-nous en cas de doute.
>
> Questions types :
> - Qui s'occupe de la douane ?
> - Est-ce que le dédouanement est inclus ?
> - Combien coûte la douane ?
> - Est-ce que je dois payer des frais de douane ?
> - Who handles customs?
> - Do I have to pay customs fees?
> - ¿Quién se encarga de la aduana?
> - ¿Tengo que pagar impuestos de aduana?

### 1.11 Les marchandises dangereuses et interdites

| | |
|---|---|
| Identifiant | `public.interdits.marchandises` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | SENSIBLE (approuvée par le titulaire propriétaire seul, code de double authentification, motif et référence de décision) |
| Décision du propriétaire requise | **oui** |
| Fichier | `docs/goship-ai/connaissances/public/interdits/public.interdits.marchandises.fr.md` |
| Empreinte SHA-256 | `1b43dd98e823848d18afc5aedd8a18d8d03efe77fb48b36edd2b1549ea74cf28` |

> Nous ne transportons pas les marchandises interdites par la réglementation aérienne ou douanière.
>
> Sont interdits, par exemple : les drogues et substances illicites ; les armes, munitions et explosifs
> non autorisés ; les matériaux biologiques dangereux ; les animaux vivants, sauf exceptions et
> conditions spéciales ; les objets volés ou contrefaits ; les produits d'espèces protégées (ivoire,
> fourrure…) ; les marchandises falsifiées ou non conformes aux lois locales.
>
> Sont dangereux, et soumis à des règles strictes de classement, d'emballage et de déclaration : les
> produits chimiques toxiques et corrosifs, les matières inflammables (liquides, gaz ou solides), les
> explosifs, les substances radioactives, les bouteilles de gaz comprimé et les batteries au lithium en
> grand volume.
>
> L'expéditeur reste responsable de la conformité de ses marchandises aux lois des pays de départ, de
> transit et de destination. Un colis interdit ou mal déclaré peut être refusé.
>
> En cas de doute, envoyez-nous la description de la marchandise avant de l'acheter : nous vérifions si
> elle est acceptée. La liste complète est sur la page « Marchandises dangereuses » du site.
>
> Questions types :
> - Quels colis refusez-vous de transporter ?
> - Que ne transportez-vous pas ?
> - Quels objets sont interdits ?
> - Puis-je envoyer des batteries ?
> - Puis-je envoyer du parfum ?
> - Est-ce que je peux envoyer un téléphone ?
> - Peut-on envoyer des produits inflammables ?
> - What items are prohibited?
> - Can I ship batteries?
> - ¿Qué artículos están prohibidos?
> - ¿Puedo enviar baterías?

### 1.12 Où livrons-nous, et comment récupérer son colis

| | |
|---|---|
| Identifiant | `public.livraison.zones` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/public/livraison/public.livraison.zones.fr.md` |
| Empreinte SHA-256 | `6001823ac155b775ceea5e02293f99ad726056d479d2ddd450efd7276cbf4cde` |

> En Haïti, nous livrons à Port-au-Prince, où se trouve notre agence, et en province grâce à nos
> partenaires de distribution.
>
> En République dominicaine, nous livrons à Santo Domingo depuis notre centre dominicain. Pour une autre
> ville, demandez-nous.
>
> Un transport terrestre régulier relie aussi notre centre de Santo Domingo à Haïti, formalités
> frontalières comprises.
>
> À l'arrivée, vous choisissez la livraison à domicile ou le retrait en agence. Votre destinataire reçoit
> une confirmation.
>
> En province, les délais et les frais varient selon la zone : demandez-nous avant d'envoyer.
>
> Questions types :
> - Livrez-vous en dehors de Port-au-Prince ?
> - Livrez-vous en province ?
> - Livrez-vous partout en Haïti ?
> - Puis-je retirer mon colis en agence ?
> - Livrez-vous à domicile ?
> - Livrez-vous à Santiago ?
> - Où est votre agence ?
> - Do you deliver outside Port-au-Prince?
> - Can I pick up my package at the office?
> - ¿Entregan a domicilio?
> - ¿Entregan fuera de Santo Domingo?

### 1.13 Comment suivre mon colis

| | |
|---|---|
| Identifiant | `public.suivi.colis` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/public/suivi/public.suivi.colis.fr.md` |
| Empreinte SHA-256 | `bec65e604f7a309563868ad4a4e3cfde1e928d3e10859953813a59b90dddceff` |

> Entrez la référence GSE de votre colis sur la page d'accueil du site, ou ouvrez « Mon compte » ou
> l'application : chaque étape y est datée, de la réception à Miami jusqu'à la livraison.
>
> Pour un achat qui n'est pas encore arrivé à notre entrepôt de Miami, annoncez-le dans « Mon compte »
> avec le numéro de suivi du vendeur. Vous voyez alors où il en est chez le transporteur, jusqu'à son
> arrivée chez nous.
>
> Si le transporteur indique « livré » mais que votre colis n'apparaît pas encore dans votre compte, il
> n'a pas encore été enregistré à notre entrepôt : vérifiez qu'il porte bien votre code client après
> votre nom, puis écrivez-nous.
>
> Questions types :
> - Comment suivre mon colis ?
> - Où est mon colis ?
> - Où trouver mon numéro de suivi ?
> - Puis-je suivre un achat qui n'est pas encore arrivé à Miami ?
> - Mon colis est marqué livré mais je ne le vois pas
> - Le transporteur dit livré mais mon colis n'apparaît pas
> - How do I track my package?
> - Where is my package?
> - ¿Cómo rastreo mi paquete?
> - ¿Dónde está mi paquete?

### 1.14 Combien coûte un envoi vers Haïti ou la République dominicaine

| | |
|---|---|
| Identifiant | `public.tarifs.prix` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | SENSIBLE (approuvée par le titulaire propriétaire seul, code de double authentification, motif et référence de décision) |
| Décision du propriétaire requise | **oui** |
| Fichier | `docs/goship-ai/connaissances/public/tarifs/public.tarifs.prix.fr.md` |
| Empreinte SHA-256 | `559d58b578f915ecd9750e96f70c7ca7f8479ec49fac66da279fad6b98ace36e` |

> Par avion, le transport se paie au poids : {{tarif_par_livre}} par livre, au tarif en vigueur.
>
> Par bateau, le prix se fait sur devis, selon le volume. Les gros volumes et les envois d'entreprise
> sont aussi sur devis : écrivez-nous pour recevoir un tarif ferme.
>
> Des frais de service de {{frais_service}} s'ajoutent une seule fois par facture, quel que soit le
> nombre de colis qu'elle regroupe. Regrouper plusieurs achats sur un même envoi permet donc de ne payer
> ces frais qu'une fois.
>
> Les frais de douane, quand il y en a, s'ajoutent au prix du transport. Le prix d'un colis est fixé à
> son enregistrement à notre entrepôt : il ne change plus ensuite.
>
> Sans frais : l'ouverture du compte et votre adresse à Miami, la réception et la photo de chaque colis,
> la garde de vos colis pour les regrouper, le dédouanement (documents et formalités) et le suivi de
> chaque étape. En option ou sur devis : l'emballage renforcé, l'assurance complémentaire et la livraison
> en province. Des exemples de calcul sont sur la page « Tarifs » du site.
>
> Questions types :
> - Combien coûte un envoi ?
> - Combien coûte le transport ?
> - Quels sont vos tarifs ?
> - Quel est le prix par livre ?
> - Combien coûte l'envoi d'un colis en Haïti ?
> - Combien coûte l'envoi en République dominicaine ?
> - Combien coûte le fret maritime ?
> - Les frais de service comptent-ils pour chaque colis ?
> - Est-ce qu'il y a un abonnement ?
> - Comment avoir un devis ?
> - How much does it cost to ship to Haiti?
> - What is the price per pound?
> - Do you charge a service fee for each package?
> - ¿Cuánto cuesta enviar un paquete?
> - ¿Cuál es el precio por libra?
> - ¿Cuánto cuesta el envío por barco?

## 2. Les modules de formation de l'équipe (3)

Un module se suit dans le tableau de bord (Apprendre, Guider, S'entraîner). La base corrige les réponses ; la bonne réponse de chaque question est marquée ci-dessous **(bonne réponse)**. Les employés ne voient jamais ces marques avant d'avoir répondu.

### 2.1 Enregistrer un colis à la réception

| | |
|---|---|
| Code | `colis.enregistrer` (langue : fr) |
| Onglet du tableau de bord | colis |
| Permission pour le suivre | `shipments.create` |
| Note de réussite | 80 % |
| Sources | CLAUDE.md (Facturation ; Colis) ; supabase-services.sql, -lieu-reception.sql, -frais-service.sql, -corrections.sql ; formulaire colis d'admin.html |
| Fichier | `docs/goship-ai/formation/colis.enregistrer.json` |
| Empreinte SHA-256 | `bf2178ada34b20686d4f06648a8e1d44401226cd5500da84ad7a3b7cd3ca347f` |

*Ce que la base décide (prix, statut, facture), ce que vous saisissez, et pourquoi chaque champ compte pour le client.*

#### Leçons

**Ce que la base décide pour vous.** Quand vous enregistrez un colis, la base de données calcule elle-même son prix (poids × tarif en vigueur), pose son statut de départ et crée sa facture. Le champ « Prix du colis » du formulaire n'est qu'un aperçu : un prix envoyé par la page est ignoré. Le tarif proposé est celui en vigueur (une promotion peut être allumée par l'administration) ; un autre tarif est un « tarif particulier », réservé à qui peut modifier les factures.

**Le frais de service ne naît pas avec le colis.** La facture créée à l'enregistrement n'a pas de frais de service. Ils s'appliquent plus tard, une seule fois par facture : quand on regroupe des factures (case « Appliquer le frais de service ») ou quand on encaisse (question Oui / Non). Si les frais sont déjà sur la facture, ils ne s'ajoutent jamais une seconde fois.

**Destination et lieu de réception.** Le pays de destination et la ville de livraison sont deux champs distincts et obligatoires ; pour Haïti et la République dominicaine, la ville se choisit dans la liste. Le lieu de réception (où le colis est reçu : Miami, Santo Domingo…) est obligatoire : sans lui, la base refuse le colis. Le client le lit dans son e-mail, par exemple « Colis reçu à Miami ».

**Poids, prix fixé à la main, étiquette.** Au prix calculé, le poids est obligatoire, supérieur à 0 et au plus 10 000 lb ; on n'écrit jamais 0 pour un poids inconnu. « Fixer le prix à la main » (forfait, accord particulier) demande la permission de modifier les factures, et le poids devient alors facultatif. L'étiquette imprime l'adresse de livraison du colis si elle est saisie, jamais l'adresse personnelle du profil du client, et la date d'enregistrement du colis.

#### Étapes guidées

1. Cliquez sur « Enregistrer un colis » dans la barre du haut.  
   *Pourquoi :* C'est le seul chemin qui passe par les règles de la base : prix, statut de départ, doublons et journal.
2. Choisissez le client (son code GSE ou son nom).  
   *Pourquoi :* Le colis, sa facture et les messages au client sont rattachés à ce compte.
3. Décrivez le contenu ; ajoutez l'expéditeur (magasin) et le numéro de suivi du vendeur s'ils sont connus.  
   *Pourquoi :* Le numéro de suivi relie le colis à une pré-alerte du client et permet de le retrouver au scanner.
4. Saisissez le poids en livres et vérifiez l'aperçu du prix.  
   *Pourquoi :* Le prix est calculé par la base à partir du poids : une erreur de pesée devient une erreur de facture.
5. Choisissez le service, le pays de destination et la ville de livraison ; l'adresse de livraison seulement si le colis est livré à une adresse.  
   *Pourquoi :* Ce sont les filtres des tableaux et ce qu'imprime l'étiquette ; l'adresse du profil n'y figure jamais.
6. Indiquez le lieu de réception.  
   *Pourquoi :* Obligatoire : la base refuse le colis sans lui, et le client le lit dans l'e-mail « Colis reçu à … ».
7. Ajoutez si besoin un message pour le client, puis cliquez sur « Enregistrer le colis ».  
   *Pourquoi :* Le message est visible par le client dans son espace ; la base le prévient elle-même selon ses règles.
8. Ouvrez la fiche du colis et imprimez l'étiquette.  
   *Pourquoi :* L'étiquette porte le code-barres et le QR que le poste de scan relira à chaque étape.

#### Scénario d'entraînement

**Au comptoir de Miami.** Une cliente dépose un colis de 3 lb pour Cap-Haïtien. Elle demande si le frais de service est déjà compté et si son adresse personnelle sera imprimée sur l'étiquette. Le colis arrive par le magasin, avec un numéro de suivi du vendeur. Répondez aux questions comme vous lui répondriez.

#### Questions

1. Le frais de service est-il ajouté au moment où l'on enregistre le colis ?
   - Oui, toujours
   - Non : il s'applique au regroupement ou à l'encaissement, une seule fois **(bonne réponse)**
   - Seulement pour le service maritime
   - *Explication donnée après la réponse :* La facture créée à l'enregistrement n'a pas de frais de service ; ils s'ajoutent au regroupement ou à l'encaissement, jamais deux fois.
2. Qui calcule le prix d'un colis au prix normal ?
   - La page du tableau de bord
   - La base de données : poids × tarif en vigueur **(bonne réponse)**
   - L'employé, à la main
   - *Explication donnée après la réponse :* Le prix envoyé par une page est ignoré : la base le calcule et le garde sur le colis.
3. Peut-on enregistrer un colis sans lieu de réception ?
   - Oui, Miami est mis par défaut
   - Non : la base refuse le colis sans lieu de réception **(bonne réponse)**
   - *Explication donnée après la réponse :* Il n'y a plus de lieu par défaut ; le lieu sert aussi à l'e-mail « Colis reçu à … ».
4. Quelle adresse l'étiquette imprime-t-elle ?
   - L'adresse du profil du client
   - L'adresse de livraison du colis, si elle est saisie **(bonne réponse)**
   - L'adresse de l'entrepôt de Miami
   - *Explication donnée après la réponse :* L'étiquette ne lit que les champs du colis : jamais l'adresse personnelle du profil.
5. Le poids est inconnu au moment de l'enregistrement, au prix calculé. Que faire ?
   - Écrire 0 lb
   - Peser le colis : au prix calculé, le poids est obligatoire et supérieur à 0 **(bonne réponse)**
   - *Explication donnée après la réponse :* La base n'enregistre jamais 0 à la place d'un poids absent ; sans pesée, pas de prix juste.

### 2.2 Encaisser un paiement

| | |
|---|---|
| Code | `factures.encaisser` (langue : fr) |
| Onglet du tableau de bord | factures |
| Permission pour le suivre | `payments.create` |
| Note de réussite | 80 % |
| Sources | CLAUDE.md (Facturation : paiements, frais de service) ; outils/supabase-finances.sql ; outils/supabase-frais-service.sql ; fenêtre data-dialogue="paiement" d'admin.html |
| Fichier | `docs/goship-ai/formation/factures.encaisser.json` |
| Empreinte SHA-256 | `5002737ccff4a9a8f44d5e16b4f11c9e9be91556e358653746def8bec60560fa` |

*Enregistrer un paiement sur une facture : le frais de service, l'acompte, ce qui ne se modifie plus et comment corriger une erreur.*

#### Leçons

**Un paiement, une ligne.** Chaque encaissement est une ligne de paiement, écrite seulement par la base. Un acompte suffit : la facture reste « à payer » pour le reste. Un trop-payé est refusé. Le statut de la facture, le montant payé et la date de paiement suivent les paiements : aucune page ne les écrit.

**Le frais de service à l'encaissement.** La fenêtre « Encaisser » demande « Ajouter le frais de service ? » (Oui / Non) avant de confirmer. Avec Oui, les frais puis le paiement sont enregistrés dans la même opération. Si les frais sont déjà sur la facture, la fenêtre le dit : ils ne s'ajoutent jamais une seconde fois.

**Corriger une erreur.** Un paiement enregistré ne se modifie ni ne se supprime. En cas d'erreur, on l'annule avec un motif, puis on saisit le bon : les deux restent visibles. Une facture qui a reçu de l'argent ne s'annule pas.

#### Étapes guidées

1. Ouvrez la facture (onglet Factures, clic sur la ligne) et cliquez sur « Encaisser ».  
   *Pourquoi :* Les actions d'une facture sont dans sa fiche ; la fenêtre montre son récapitulatif à jour.
2. Répondez à « Ajouter le frais de service ? » par Oui ou Non.  
   *Pourquoi :* Les frais s'appliquent une seule fois par facture ; le récapitulatif montre le total qui en résulte.
3. Vérifiez le récapitulatif : total, déjà payé, reste à payer.  
   *Pourquoi :* Ces montants viennent de la base ; le reste à payer est la limite du paiement (pas de trop-payé).
4. Saisissez le montant reçu, le moyen de paiement et la date de réception.  
   *Pourquoi :* Le moyen et la date servent aux rapports et à la comptabilité ; un acompte est accepté.
5. Ajoutez la référence (n° de reçu, de transaction) si vous l'avez.  
   *Pourquoi :* Elle permet de retrouver le paiement chez la banque ou le service de transfert.
6. Cliquez sur « Enregistrer le paiement ».  
   *Pourquoi :* À partir de là, le paiement ne se modifie plus : il ne pourra être qu'annulé avec un motif.

#### Scénario d'entraînement

**Un paiement par MonCash.** Un client paie une partie de sa facture par MonCash et vous montre la référence de la transaction. Sa facture n'a pas encore de frais de service. Un collègue a saisi la veille un mauvais montant sur une autre facture. Répondez aux questions.

#### Questions

1. Le client ne paie qu'une partie de sa facture. Que se passe-t-il ?
   - La base refuse le paiement
   - Le paiement est enregistré ; la facture reste à payer pour le reste **(bonne réponse)**
   - *Explication donnée après la réponse :* Un acompte suffit : la facture devient partiellement payée.
2. Peut-on enregistrer plus que le reste à payer ?
   - Oui, la différence devient un avoir
   - Non : le trop-payé est refusé **(bonne réponse)**
   - *Explication donnée après la réponse :* La base refuse tout paiement qui dépasse le reste à payer.
3. Un paiement a été saisi avec un mauvais montant. Comment corriger ?
   - Modifier le montant du paiement
   - Supprimer le paiement
   - L'annuler avec un motif, puis saisir le bon montant **(bonne réponse)**
   - *Explication donnée après la réponse :* Un paiement ne se modifie ni ne se supprime ; l'annulation et le nouveau paiement restent visibles.
4. Les frais de service sont déjà sur la facture. Répondre « Oui » les ajoute-t-il une seconde fois ?
   - Oui
   - Non : ils ne s'appliquent jamais deux fois **(bonne réponse)**
   - *Explication donnée après la réponse :* La base ne fait rien si les frais y sont déjà ; la fenêtre affiche « déjà inclus ».
5. Peut-on annuler une facture qui a déjà reçu de l'argent ?
   - Oui, avec un motif
   - Non **(bonne réponse)**
   - *Explication donnée après la réponse :* L'annulation d'une facture est refusée dès qu'elle a reçu de l'argent.

### 2.3 Recevoir un colis annoncé par une pré-alerte

| | |
|---|---|
| Code | `prealertes.traiter` (langue : fr) |
| Onglet du tableau de bord | prealertes |
| Permission pour le suivre | `shipments.view` |
| Note de réussite | 80 % |
| Sources | CLAUDE.md (pré-alertes vues par l'équipe, suivi externe) ; outils/supabase-prealertes-equipe.sql ; assets/js/prealertes.js ; assets/js/scanner.js |
| Fichier | `docs/goship-ai/formation/prealertes.traiter.json` |
| Empreinte SHA-256 | `08c3110c9da42292c60996bd73f62e449733cd22e979e88d9d7709f54c844cc9` |

*Ce qu'est une pré-alerte, comment elle devient un colis à la réception, et ce que l'équipe peut modifier ou supprimer.*

#### Leçons

**Une annonce du client.** Une pré-alerte est l'annonce d'un achat par le client : le magasin, le contenu et le numéro de suivi du vendeur. Elle n'est pas un colis : tant que le colis n'est pas reçu, elle reste « en attente ». L'onglet Pré-alertes les montre en lecture.

**De la pré-alerte au colis.** À la réception, scannez le numéro de suivi du vendeur. S'il n'existe pas encore de colis, le poste de scan montre les pré-alertes en attente qui portent ce numéro ; vous choisissez la bonne, et le formulaire du colis s'ouvre rempli. C'est l'enregistrement du colis qui crée le colis et passe la pré-alerte à « reçu ».

**« Livré » n'est pas « reçu ».** Quand le transporteur dit « livré », cela veut dire livré à notre entrepôt selon lui : ce n'est jamais un statut GoShip. Seule la réception enregistrée par l'équipe fait d'un achat un colis reçu.

**Modifier ou supprimer.** Seule une pré-alerte en attente se modifie (permission de modifier les colis). La supprimer demande la permission de supprimer et un motif obligatoire ; une pré-alerte reçue ne se supprime jamais. Le journal garde la trace.

#### Étapes guidées

1. Scannez ou tapez le numéro de suivi du vendeur au poste de scan.  
   *Pourquoi :* Le numéro relie le colis physique à l'annonce du client.
2. Si plusieurs pré-alertes en attente portent ce numéro, choisissez celle du bon client.  
   *Pourquoi :* Le colis et sa facture iront à ce client ; un mauvais choix envoie la facture à quelqu'un d'autre.
3. Vérifiez le formulaire du colis rempli : poids, destination, lieu de réception.  
   *Pourquoi :* La pré-alerte ne connaît ni le poids ni le lieu de réception : c'est vous qui les saisissez.
4. Enregistrez le colis.  
   *Pourquoi :* L'enregistrement crée le colis et passe la pré-alerte à « reçu » dans la même opération.

#### Scénario d'entraînement

**Deux annonces pour un numéro.** Vous scannez un colis Amazon. Le poste montre deux pré-alertes en attente avec ce numéro de suivi, de deux clients différents. Le transporteur indiquait « livré » depuis deux jours. Répondez aux questions.

#### Questions

1. Une pré-alerte en attente, est-ce un colis ?
   - Oui
   - Non : c'est l'annonce d'un achat ; le colis naît à la réception **(bonne réponse)**
   - *Explication donnée après la réponse :* Le colis n'existe qu'une fois enregistré par l'équipe à la réception.
2. Le transporteur dit « livré ». Le colis est-il « reçu » pour GoShip ?
   - Oui, automatiquement
   - Non : seule la réception enregistrée par l'équipe compte **(bonne réponse)**
   - *Explication donnée après la réponse :* Un « livré » du transporteur n'est jamais un statut GoShip.
3. Deux pré-alertes en attente portent le même numéro. Que faire ?
   - Prendre la première de la liste
   - Choisir celle du bon client avant d'enregistrer **(bonne réponse)**
   - *Explication donnée après la réponse :* Le poste montre les pré-alertes ; c'est l'employé qui choisit, et le colis ira à ce client.
4. Peut-on supprimer une pré-alerte déjà reçue ?
   - Oui, avec un motif
   - Non, jamais **(bonne réponse)**
   - *Explication donnée après la réponse :* Seule une pré-alerte non reçue se supprime, avec un motif obligatoire.
