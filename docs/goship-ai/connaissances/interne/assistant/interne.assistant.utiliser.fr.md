---
id: interne.assistant.utiliser
categorie: tableau_de_bord
module: assistant
audience: interne
permission_requise: shipments.view
sensibilite: guide
langue: fr
titre: L'assistant de l'équipe : Demander, Apprendre, Guider et S'entraîner
source: fichier_code:assets/js/assistant.js
decision_requise: non
dependances:
  - fichier: assets/js/assistant.js
  - fichier: admin.html
---
À quoi il sert : répondre aux questions de l'équipe sur le tableau de bord et former les nouveaux. Il
s'ouvre par le bouton de l'assistant dans la barre du haut ; le panneau indique le « Module ouvert »,
c'est-à-dire l'onglet que vous regardez. L'assistant explique : il ne crée, ne modifie et n'envoie rien,
et ne fait jamais une opération à votre place.

Les quatre façons d'aider :
- Demander : posez une question sur ce module (comment faire, pourquoi la base refuse, quelle règle
  s'applique). La réponse vient des fiches approuvées que votre rôle peut lire, en priorité celles de
  l'onglet ouvert ; les fiches utilisées sont citées sous la réponse. Si plusieurs sujets correspondent,
  il propose de choisir. Si aucune fiche vérifiée ne couvre la question, il le dit : demandez alors à un
  gérant ou à l'administration.
- Apprendre : les leçons du module de formation de l'onglet.
- Guider : les étapes à suivre, une à une, avec le pourquoi de chacune.
- S'entraîner : un questionnaire corrigé par la base (un nombre limité de tentatives par jour et par
  module).

Ce qu'il sait : seulement ce qui a été écrit et approuvé dans l'onglet « Fiches de l'assistant ». Une
fiche ou un module n'est servi qu'à un rôle qui a la permission qu'il demande : un employé ne reçoit pas
les fiches de la comptabilité, par exemple. Il peut aussi lire, pour vous, certaines données que votre
rôle a déjà le droit de voir (par exemple les colis à traiter), sans jamais en écrire.

La langue : il répond dans la langue du tableau de bord (FR, EN, ES, HT) quand une version de la fiche
existe dans cette langue.

Bien poser une question : nommez l'onglet et le geste (« comment encaisser un acompte ? », « comment
fonctionne l'onglet App Intelligence ? »). Ne collez jamais de mot de passe ni de donnée personnelle d'un
client dans la question.

Ne pas confondre : l'assistant des clients (« Poser une question » sur le site et dans Mon compte) est un
autre assistant, qui ne lit que les fiches publiques et celles des clients ; il peut ouvrir une demande
d'aide « Parler à une personne ».

Questions types :
- Comment fonctionne l'assistant de l'équipe ?
- Que veulent dire Demander, Apprendre, Guider et S'entraîner ?
- Pourquoi l'assistant n'a pas de réponse ?
- L'assistant peut-il faire une opération à ma place ?
- D'où viennent les réponses de l'assistant ?
- Pourquoi l'assistant me propose plusieurs sujets ?
- Comment l'assistant connaît l'onglet ouvert ?
- Quelle différence entre l'assistant de l'équipe et celui des clients ?
