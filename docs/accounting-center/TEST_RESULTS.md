# Centre comptable — résultats des essais

Seuls les essais réellement lancés figurent ici. « Local » = base PostgreSQL jetable dans le conteneur
de travail (`pgserver` 0.1.4, Python 3.12) ; « CI » = `.github/workflows/essais.yml` sur GitHub.
**Aucun essai n'a touché la base de production.**

## 01/12/2026 — Phases 0 et 1

### Le banc du module

| Banc | Où | Résultat |
|---|---|---|
| `essai-compta.py` (A à K : installation, droits, écritures, immuabilité, taux, extourne, périodes, idempotence, balance, journal, opérationnel intact) | local | **85 / 85** |
| `essai-compta.py` | CI (job « Base — compta ») | **réussi** |

### Les bancs existants, relancés (non-régression)

Touchés directement (permissions, chaîne de migrations) :

| Banc | Où | Résultat |
|---|---|---|
| `essai-permissions.py` (dont matrice `api.js` = base) | local | 114 / 114 |
| `essai-permissions.js` | local | 38 / 38 |
| `essai-programmes.py` (copie de `permissions_du_role` dans `supabase-naissance.sql`) | local | 374 / 374 |
| `essai-suivi-externe.py` (copie dans `supabase-suivi-externe.sql`) | local | 80 / 80 |
| `essai-double-auth.py` | local | 45 / 45 |
| `essai-rapports.py` | local | 137 / 137 |
| `essai-moteur-suivi.py` | local | 89 / 89 |
| `essai-production.py` (chaîne complète, contrôle de sécurité, sauvegarde, restauration) | local | 79 / 80 — seul raté : « rclone installé », absent du conteneur |
| `essai-production.py` | CI (rclone installé) | **réussi** |

Toute la suite, en local : `essai-services` 140/140, `-evenements` 89/89, `-scanner` 45/45,
`-finances` 151/151, `-tableau` 151/151, `-analytics` 219/219, `-frais` 72/72, `-corrections` 84/84,
`-courriel-colis` 58/58, `-courriel-pied` 53/53, `-lieu-reception` 97/97, `-courriel-reseaux` 66/66,
`-identite` 82/82, `-notifications` 87/87, `-accuses` 36/36, `-suivi-courriels` 49/49,
`-synchro-suivi` 51/51, `-mes-suivis` 33/33, `-alertes-suivi` 25/25, `-supervision-suivi` 57/57,
`-battement` 22/22, `-prealertes-equipe` 45/45, `-index-cles` 12/12. Démo (Node) : `essai-demo.js`
80/80, `-tableau.js` 54/54, `-rapports.js` 34/34, `-finances.js` 76/76.

**Non lancés en local** : `essai-mobile.py` et `essai-prealertes.py` (ils demandent PostgREST, que la
CI installe). Sur la CI : `prealertes` réussi ; le job `mobile` a échoué en téléchargeant PostgREST
(`xz: File format not recognized`) avant tout essai : relancé une fois.

### Incident d'environnement (pas du code)

Une première série locale a échoué par intermittence (`could not access file "$libdir/plpgsql"`) :
le dossier temporaire où `pgserver` était installé passait par moments en accès réservé, et le
serveur PostgreSQL (lancé sous l'utilisateur `pgserver`) ne lisait plus ses bibliothèques.
Réinstallé dans `/opt/venv-pg`, toute la série est passée. À retenir pour la prochaine session :
installer `pgserver` hors du dossier temporaire de Claude.

### Ce que prouve `essai-compta.py`

- Les cas de calcul du cahier des charges **liés au tarif** (10 lb, 10,3 lb, promotion) ne sont pas
  encore éprouvés : ils appartiennent à la Phase 2. Phase 1 éprouve la conversion : 51,50 USD à
  58,75 = 3 025,63 DOP ; 50 USD à 60 = 3 000 DOP ; 1 000 HTG à 0,45 = 450 DOP ; arrondi
  (0,03 USD contre 3 × 0,01 USD à 58,755 → 0,01 DOP sur « Écarts d'arrondi »).
- Écriture déséquilibrée refusée ; deux devises sans équilibre en DOP refusées.
- Écriture publiée intouchable (UPDATE, DELETE, INSERT de ligne, TRUNCATE), même superutilisateur.
- Sans taux vérifié : brouillon, jamais publié ; un nouveau taux ne change rien au passé.
- Extourne au même taux ; une seule ; jamais d'une extourne.
- Période clôturée : refus ; réouverture motivée ; permissions.
- Même clé : une seule écriture, y compris 4 appels simultanés.
- Balance = somme directe ; brouillons exclus ; toutes les écritures publiées équilibrées.
- Journal : chaque geste, son auteur, ses motifs.
- Aucune des 43 tables existantes n'a changé de contenu.
