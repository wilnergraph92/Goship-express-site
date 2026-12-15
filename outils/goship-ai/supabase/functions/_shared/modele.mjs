// GoShip AI — l'interface du modèle de langage.
//
// Le noyau ne connaît aucun fournisseur : il parle à un objet qui a une seule
// méthode, repondre({ systeme, messages, outils, langue }), et qui rend soit
// { texte }, soit { appels: [{ id, nom, entree }] } (le modèle demande des
// outils). Un adaptateur de fournisseur (Claude, ou un autre) traduira cette
// forme vers son API ; il sera écrit quand le propriétaire aura choisi le
// fournisseur (préalable A3 de la feuille de route), pas avant : la Phase 1 est
// autorisée « sans fournisseur d'IA ».
//
// Ce fichier ne contient donc que deux modèles :
//   - modeleAbsent : ce que l'Edge utilise tant qu'aucun fournisseur n'est
//     configuré ; il répond MODEL_UNAVAILABLE, et l'assistant le dit ;
//   - modeleSimule : pour les essais, il rejoue un scénario écrit d'avance et
//     garde ce qu'on lui a envoyé, pour vérifier ce que le modèle aurait vu.

import { ErreurAssistant } from './erreurs.mjs';

export function modeleAbsent() {
  return Object.freeze({
    nom: 'aucun',
    async repondre() {
      throw new ErreurAssistant('MODEL_UNAVAILABLE', 'aucun fournisseur d\'IA configuré (Phase 1)');
    }
  });
}

/**
 * Un modèle simulé. « etapes » est une liste : chaque appel prend la suivante.
 * Une étape est une réponse ({ texte } ou { appels }), une erreur à lever, ou une
 * fonction (demande) => réponse, pour répondre selon ce qui a été envoyé.
 */
export function modeleSimule(etapes) {
  const recus = [];
  let i = 0;
  return {
    nom: 'simule',
    recus,
    async repondre(demande) {
      // Une copie : ce que le noyau modifie ensuite ne change pas ce qui a été vu
      recus.push(JSON.parse(JSON.stringify(demande)));
      if (i >= etapes.length) throw new ErreurAssistant('MODEL_UNAVAILABLE', 'scénario simulé épuisé');
      const etape = etapes[i++];
      if (etape instanceof Error) throw etape;
      return typeof etape === 'function' ? etape(demande) : etape;
    }
  };
}
