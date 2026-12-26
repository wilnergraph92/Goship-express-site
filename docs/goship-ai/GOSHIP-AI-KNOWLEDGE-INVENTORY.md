# GoShip AI — Inventaire de la connaissance (Phase 2)

> **Candidat de développement.** Les fiches ci-dessous sont des **propositions** : aucune n'est
> approuvée ailleurs que sur la base jetable du banc. Elles attendent la validation du propriétaire
> (plan, incrément 5). Aucune fiche `sensible` n'est approuvée sans sa décision.

## 1. Les fiches rédigées

Dossier : `docs/goship-ai/connaissances/` (exclu de la publication : `deploy.yml` exclut `docs/`).

| Fiche | Audience | Classe | Source | Dépend de | À valider |
|---|---|---|---|---|---|
| `client.achats.annoncer` | client | client | `textes-compte.html` | `creer_prealerte`, `mes_suivis_externes`, `compte.js` | contenu |
| `client.achats.statuts` | client | client | `textes-compte.html` | `mes_suivis_externes`, `textes-compte.html` | contenu |
| `client.tarifs.transport` | client | **sensible**, `decision_requise` | `tarifs()` | `tarifs`, `regrouper`, `encaisser_facture` | contenu **et** référence de décision ; aucun chiffre écrit : `{{tarif_par_livre}}`, `{{frais_service}}` |
| `public.tarifs.prix`, `public.delais.envoi`, `public.douane.dedouanement`, `public.interdits.marchandises`, `public.livraison.zones`, `public.suivi.colis`, `public.assurance.couverture`, `public.contact.joindre` | public | voir `GOSHIP-AI-REPONDEUR-SANS-IA.md` §7 (26/12/2026) | pages du site | pages guides, `marchandises-dangereuses.html` | contenu ; `tarifs` et `interdits` sensibles ; délais non écrits (repères manquants) |
| `interne.scanner.poste` | équipe (`shipments.scan`) | guide | `admin.html` | onglet `scanner`, `scanner_colis`, `scanner_operation`, `scanner.js` | contenu |
| `interne.prealertes.traiter` | équipe (`shipments.view`) | guide | `admin.html` | onglet `prealertes`, `modifier_prealerte`, `supprimer_prealerte`, `prealertes.js` | contenu |

Toutes en français. `connaissances.py verifier` : « 14 fiche(s), 0 erreur(s) » (26/12/2026).

## 2. Ce qui manque (à rédiger, puis à valider)

D'après le plan (§11, incrément 5) et l'audit de la Phase 0 :

- **Côté client** : les services (aérien, maritime), l'adresse de Miami et son usage, le suivi d'un
  colis GoShip, la douane, la livraison et les lieux de retrait, le compte (profil complet, Google,
  suppression du compte), les factures et les moyens de paiement (sans montant : repères seulement).
- **Côté équipe** : le guide de chaque onglet du tableau de bord (colis, clients, factures, rapports,
  analytics, suivi des transporteurs, programmes, comptabilité…), chaque guide sous la permission de
  son onglet.
- **Traductions** : créole, anglais, espagnol — après la décision K7 (qui relit). Aujourd'hui, une
  question dans ces langues reçoit la fiche française, signalée en repli, quand ses mots la trouvent ;
  la mesure montre qu'ils ne la trouvent pas (décision K6).
- **Repères vivants** : seuls trois existent (`tarif_par_livre`, `tarif_normal`, `frais_service`).
  Un délai ou un horaire officiel demandera un réglage lu par la base, pas une phrase dans une fiche.

## 3. Le jeu de questions de référence

`docs/goship-ai/connaissances/questions-reference.json` : 38 questions, chacune avec son contexte
(client, employé, administrateur), sa langue et la fiche attendue (ou `null` quand aucune fiche
vérifiée ne doit répondre). Le banc les pose toutes et vérifie d'abord l'absence de fuite, puis
mesure la pertinence.

| Langue | Trouvées | Remarque |
|---|---|---|
| français | 12 / 13 | la question sur le prix au poids ramène deux fiches client sans rapport (mots « transport » et « livré ») : la fiche des tarifs, sensible, n'est pas approuvée dans ce jeu ; rien d'interne ni de non vérifié |
| créole | 0 / 1 | fiches en français seulement |
| anglais | 0 / 1 | idem |
| espagnol | 0 / 1 | idem |
