# Plusieurs numéros de suivi pour un même colis

Demande du propriétaire du 01/12/2026. Migration `outils/supabase-suivis-associes.sql` (n° 47 de la chaîne).

## Le cas réel

Un client achète chez SHEIN. Il reçoit d'abord le numéro **Yun Express** `YT2632001001404730`. En route, Yun Express
confie le colis à **GOFO** pour le dernier kilomètre jusqu'à notre adresse de Miami, et GOFO lui donne un autre numéro,
`GFUS01084459470467`. La commande SHEIN, `TMSC26111503190730`, est une troisième référence : ce n'est **pas** un numéro de
suivi.

Avant : un colis n'avait qu'un numéro de suivi. Le carton arrivait avec l'étiquette GOFO, et la pré-alerte du client, qui
portait le numéro Yun Express, ne se rapprochait de rien.

## Ce qui existait déjà, et qu'on a gardé

| Élément | Où | Ce qu'il fait |
|---|---|---|
| `colis.suivi_transporteur` | `supabase.sql` | Le numéro du vendeur, unique entre les colis (`regles_colis`) |
| `prealertes.suivi_transporteur` | `supabase.sql` | Le numéro annoncé par le client |
| `rapprocher_prealerte` | `supabase.sql` | Une pré-alerte passe à « reçue » quand un colis du même client porte son numéro |
| Recherche | `trouver_colis`, `scanner_colis`, `scanner_operation`, `recherche_rapide`, `suivre_colis` | Trouvent un colis par son numéro GoShip ou son numéro du vendeur |
| Journal | `journal_audit`, `auditer` | Qui, quand, avant, après, motif ; ne se modifie ni ne s'efface |
| Étiquette | `impression.js`, `CHAMPS_ETIQUETTE` | « Suivi vendeur : … » |

L'application mobile lit `colis.suivi_transporteur` et écrit ses pré-alertes par `creer_prealerte` : **rien de cela ne
change** (même colonne, même fonction, même forme de réponse).

## Le modèle (sans rien dédoubler)

- `colis.suivi_transporteur` reste le numéro **principal** : celui qu'on lit sur le carton à la réception.
- `colis_suivis` (nouvelle table, fermée) : les **autres** numéros du colis. Pour chacun : le transporteur (facultatif),
  le type (`initial`, `intermediaire`, `dernier_km`), une note, l'origine (`equipe`, `prealerte`, `ancien_principal`),
  qui l'a ajouté et quand, qui l'a modifié et quand, qui l'a retiré, quand et pourquoi.
- `colis.numero_commande` et `prealertes.numero_commande` : le numéro de commande du magasin, **distinct** des numéros de
  suivi (refusé s'il est égal à l'un d'eux).
- `prealertes.suivis_associes` : jusqu'à 5 autres numéros annoncés par le client (numéro, transporteur, type).

Tout est **facultatif** : un colis sans autre numéro ni commande ne change pas, et aucun champ n'est devenu obligatoire.

## Les règles (toutes dans la base)

1. **Un numéro n'appartient qu'à un colis.** Principal ou associé actif : un numéro déjà porté par un autre colis est
   refusé (`TRACKING_ALREADY_LINKED`, avec le numéro de cet autre colis). C'est vrai pour l'ajout d'un numéro, pour la
   création d'un colis et pour le changement du numéro principal. Aucune fonction ne crée de colis.
2. **Le numéro initial n'est jamais écrasé.** Ajouter le numéro GOFO ne touche pas au numéro Yun Express. Si le numéro
   principal est changé, l'ancien devient un numéro associé (« ancien numéro principal ») ; un numéro associé qui devient
   principal quitte la liste, pour n'être jamais compté deux fois.
3. **Rien ne s'efface.** Un numéro associé se **retire** (motif d'au moins 5 caractères) : il reste dans la fiche, barré,
   avec qui, quand et pourquoi. Une ligne ne s'efface pas, même depuis le SQL Editor ; seul le numéro lui-même, le colis et
   l'ajout sont figés (on retire, puis on ajoute le bon).
4. **Tout est journalisé** : `colis.suivi.ajout`, `colis.suivi.modification`, `colis.suivi.retrait`, `prealerte.suivis`,
   `prealerte.suivi_non_recopie` ; la commande d'un colis, comme toute modification du colis (`colis.modification`).
5. **Droits** : lire `shipments.view` (équipe) ; écrire `shipments.edit`. Le client complète ses propres pré-alertes en
   attente, rien d'autre.

## La recherche par n'importe quel numéro

`trouver_colis`, `scanner_colis`, `scanner_operation`, `recherche_rapide` et le suivi public `suivre_colis` trouvent un
colis par son numéro GoShip, son numéro principal **ou** l'un de ses numéros associés actifs. Le numéro de commande n'est
pas un numéro de suivi : il ne trouve rien. Ces cinq fonctions sont redéfinies dans la migration 47, à l'identique sauf
cette recherche : relancer `supabase.sql`, `supabase-services.sql`, `supabase-scanner.sql` ou
`supabase-tableau-de-bord.sql` impose de relancer la 47.

## Le rapprochement des pré-alertes

Une pré-alerte en attente passe à « reçue » quand un colis du même client porte **l'un de ses numéros** (son principal ou
l'un de ceux qu'elle annonce), qu'il soit le principal ou un associé du colis. Ses numéros et sa commande sont alors
recopiés sur le colis. Un numéro déjà porté par un autre colis n'est jamais déplacé : il est laissé, et le journal le dit.

Le parcours SHEIN :

1. Le client annonce son achat (« Mon compte » > Annoncer un achat) : numéro Yun Express, commande SHEIN, et, dans « Le
   transporteur a changé en route ? », le numéro GOFO.
2. Le carton arrive avec l'étiquette GOFO. Au poste de scan, le numéro GOFO trouve la pré-alerte (par ses numéros
   annoncés). L'employé enregistre le colis : le numéro GOFO devient le principal.
3. La pré-alerte passe à « reçue » ; le numéro Yun Express devient le numéro **initial** du colis, la commande SHEIN est
   recopiée. Le colis se retrouve par l'un ou l'autre.

Si le client n'a annoncé que le numéro Yun Express, l'employé ajoute ce numéro depuis la fiche du colis (« Ajouter un
numéro de suivi ») : la pré-alerte se rapproche alors d'elle-même.

## Les écrans

- **Fiche du colis**, section « Numéros de suivi » : le principal, puis chaque autre numéro avec son type, son
  transporteur, son origine, qui l'a ajouté et quand ; « Modifier » (transporteur, type) et « Retirer » (motif) ; les
  numéros retirés restent visibles, barrés. La commande du magasin y figure.
- **Formulaire d'enregistrement d'un colis** : « N° de commande du commerçant » et « Autres numéros de suivi »
  (facultatifs). Un numéro déjà porté par un autre colis est signalé sur sa ligne et l'enregistrement ne part pas.
- **Onglet Pré-alertes** : les autres numéros et la commande sous le numéro ; la fenêtre « Modifier » les reprend.
- **« Annoncer un achat »** (« Mon compte ») : la commande et un autre numéro, avec son transporteur et ce qu'il est.
- **Étiquette** : avec un seul numéro, rien ne change (« Suivi vendeur : … »). Avec plusieurs, chacun dit ce qu'il est
  (« Suivi reçu : GFUS… », « Suivi initial (Yun Express) : YT… »), trois au plus. Jamais rien du client.

Une base qui n'a pas encore la migration 47 : la page ne montre rien de neuf (sections et champs masqués).

## Essais

- `outils/essais-services/essai-suivis-associes.py` : 89 vérifications sur toute la chaîne (installation sans changer une
  donnée, le cas SHEIN réel, ajout, refus, jamais un deuxième colis, principal changé, retrait, immuabilité, journal,
  pré-alertes, droits, colis d'avant).
- `outils/essais-services/essai-suivis-associes-navigateur.mjs` : 44 vérifications à l'écran, contre une vraie base
  locale puis en démonstration.

## Mise en production

**Faite le 01/12/2026**, sur l'accord écrit du propriétaire : site publié, sauvegarde à la demande, migration 47
exécutée en production (fichier relu à son empreinte md5), ligne de contrôle obtenue `1 | 3 | 8 | 5 | f | t`, aucune
donnée changée.

L'épreuve de restauration de cette sauvegarde a signalé un faux écart : elle rejoue la chaîne du dépôt (qui contenait déjà
la migration 47) par-dessus une sauvegarde faite avant elle, et la nouvelle table, vide, manquait au manifeste.
`outils/production/verifier-restauration.sh` ne compte plus comme écart une table absente de la sauvegarde **et vide**
(une table nouvelle qui aurait des lignes reste un écart).
