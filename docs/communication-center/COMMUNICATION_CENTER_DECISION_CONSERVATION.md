# GoShip Express — Centre de communication
# Décision de la CEO : conservation des données et règles de consentement (09/12/2026)

> **Ce document note une décision. Il n'autorise aucune action.** Aucune durée n'est posée dans une
> base, aucune purge n'est écrite ni lancée. Phase 1.3.1 : **NON VALIDÉE**. Phase 2 : **NON AUTORISÉE**.
> Les brouillons SQL 40 à 43 ne s'exécutent nulle part ; les 12 candidates restent interdites en
> production.

## 1. Ce qui a été décidé

Le 09/12/2026, la CEO a écrit : « je valide la conservation des données et les règles de consentement ».
Elle a choisi l'option « Chiffrées + 4 ans ». Ce choix reprend les pistes du §7.1 de
`COMMUNICATION_CENTER_SECURITY.md`, avec une durée chiffrée pour les consentements.

### 1.1 Durées de conservation

| Catégorie | Durée retenue | Après l'échéance |
|---|---|---|
| Consentements | **vie du compte + 4 ans** | anonymiser : on garde l'action, la date, la version du texte et l'empreinte |
| Confirmations (jeton, code) | **30 jours** après usage ou expiration | effacer |
| Envois | **24 mois** | anonymiser (les statistiques restent) |
| Audiences figées | **24 mois** | anonymiser (client et empreinte) |
| Retours des fournisseurs | **90 jours** | effacer |
| Erreurs du Centre | **90 jours** | effacer |
| Fenêtres WhatsApp | **7 jours** | effacer |
| Campagnes | **à fixer avec le comptable** | anonymiser |
| Suppressions actives | gardées tant qu'elles empêchent un nouvel envoi | le lien au client s'efface |
| Empreintes des consentements anonymisés et des suppressions levées | **pas fixée** | effacer (une suppression active n'est jamais effacée) |

Les deux dernières lignes reprennent le §7.1 tel quel. La décision ne leur donne pas de durée.

### 1.2 Règles de consentement

La CEO a validé les règles de consentement telles que les candidates les appliquent. Le §5 de
`COMMUNICATION_CENTER_SECURITY.md` les décrit (colonne « Conception ») :

- un consentement par canal, avec le contact montré et le texte gardé (version et date) ;
- une case **non cochée** par défaut, avec la finalité dite et un lien vers la politique de
  confidentialité ;
- une confirmation par le contact lui-même : un lien par e-mail, un message depuis le numéro sur
  WhatsApp ;
- un retrait gratuit : désinscription et STOP appliqués **tout de suite**, sans délai ;
- un lien de désinscription sans date d'expiration, avec l'en-tête `List-Unsubscribe` en un clic ;
- un refus reçu par l'équipe (téléphone, comptoir), noté dans un journal qui ne se modifie pas ;
- une nouvelle inscription **confirmée** lève les désinscriptions et STOP antérieurs du même contact
  (§5.4, point 9) ;
- la règle la plus stricte des trois marchés s'applique aussi aux clients haïtiens (§5.3) ;
- le territoire US reste non autorisé par défaut pour le marketing WhatsApp (§5.1).

### 1.3 Ce que la décision ne couvre pas

Ces points restent ouverts :

- la durée de conservation des campagnes, à fixer avec le comptable ;
- la durée des empreintes (consentements anonymisés, suppressions levées) ;
- les heures permises et la fréquence N-01, qui restent un réglage de l'Admin (aucune valeur par
  défaut) ;
- l'activation des canaux auprès des fournisseurs (compte WhatsApp Business, modèles Meta, domaine
  d'envoi), qui revient à la CEO.

## 2. Écart avec la feuille de route

La feuille de route indiquait « Validations juridiques (D2, STOP, conservation) : 🔒 juriste ». Pour la
conservation et le consentement, **c'est désormais une décision de la CEO, pas l'avis d'un juriste**.
Le §7.1 présentait ces durées comme des « pistes de travail pour le juriste, pas des durées légales » :
la décision les rend applicables pour GoShip, mais n'en fait pas des durées légales vérifiées.

Le point le plus sensible est le délai de 4 ans pour les consentements. C'est le délai le plus souvent
cité pour la TCPA. Il **n'a été confirmé sur aucun texte** pour la TCPA, la loi de Floride (FTSA) ou la
Loi 172-13 dominicaine. La CEO garde la possibilité de demander un avis juridique ; la décision n'en
dépend plus.

## 3. Ce qui reste à faire avant que ces durées s'appliquent

1. **Revue humaine indépendante** des candidates. Elle est attendue avant tout nouveau code SQL de
   conservation, pour ne pas changer les fichiers figés pendant la revue.
2. **Écrire la purge (F-11 de l'audit)** dans une nouvelle candidate, après cette revue. Elle portera les
   durées du §1.1 et respectera le §7.2 de `COMMUNICATION_CENTER_SECURITY.md` : demande par un
   administrateur, approbation par un **autre** administrateur (quatre yeux), journal des purges sans
   les données.
3. **Éprouver la purge** sur une base jetable, avec une autorisation écrite propre.
4. **L'appliquer** dans un environnement, avec une autorisation écrite propre à cet environnement.

Aucune de ces étapes n'est autorisée par ce document.
