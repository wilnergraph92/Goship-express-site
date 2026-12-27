// GoShip AI — le répondeur sans IA (demande du propriétaire du 26/12/2026 : pas de budget pour un
// fournisseur d'IA ; le chat répond avec les fiches de la base de connaissances, par mots-clés).
//
// Il prend la place du modèle (même interface que modele.mjs : repondre(demande)) et n'appelle
// personne : aucun réseau, aucun coût, aucun outil. Le noyau lui passe la question et les fiches
// que la base a déjà choisies (assistant_rechercher_connaissances : fiches VERIFIED, audiences du
// contexte, permissions, langue). Le répondeur ne fait que décider, sur ces fiches-là :
//   - « reponse » : une fiche répond clairement ; son texte est rendu TEL QUEL (approuvé, jamais
//     reformulé, jamais inventé) ;
//   - « choix »   : plusieurs fiches sont proches ; il propose leurs titres (trois au plus) ;
//   - « aucune »  : rien ne correspond ; il le dit et renvoie vers une personne de l'équipe ;
//   - « suivi »   : la question porte un numéro de colis GoShip ; il renvoie à la page de suivi.
//
// Une fiche peut finir par un bloc de questions types (mots-clés), approuvé avec elle :
//
//     Questions types :
//     - Combien coûte un envoi ?
//     - How much does shipping cost?
//
// Le bloc aide la recherche de la base (il fait partie du texte indexé) et le choix ci-dessous ;
// il est retiré du texte montré à la personne. Copie démo (même règle, même seuils) :
// repondeurDemo dans assets/js/api.js, comparée cas par cas par essai-goship-ai-repondeur.mjs.

import { LANGUES } from './langue.mjs';

// Les en-têtes du bloc de questions types, dans les quatre langues (connaissances.py les connaît aussi)
export const ENTETES_QUESTIONS = Object.freeze(['questions types', 'typical questions', 'preguntas tipicas',
                                                'kesyon tip']);
// Les seuils, mesurés sur les fiches du dépôt et les cas du banc
export const SEUIL = 0.3;          // en dessous : la fiche ne répond pas
export const NET = 0.5;            // au-dessus, et assez loin devant la suivante : une seule réponse
export const ECART = 0.15;
export const CHOIX_MAX = 3;
const POIDS_CORPS = 0.6;           // un mot trouvé dans le texte seulement compte un peu moins
const POIDS_PROXIMITE = 0.25;      // la question ressemble à une question type (ou au titre) : départage

// Les mots vides des quatre langues : ceux de la base (assistant_rechercher_connaissances), et quelques autres
const VIDES = new Set(('les des une est que qui quoi pour dans avec sur par pas plus mon mes vos votre notre nos '
  + 'comment quand quel quelle quels quelles faire peut peux puis sont ces cette the and how what where when can '
  + 'does for with you your are los las una uno como para con por del cual donde cuando kijan mwen yon pou nan sou '
  + 'kote kisa eske gen konn kapab ton tes son ses aux une mais elle ils nous vous leur fait avoir etre suis '
  + 'much many cela ceci dois doit veux voudrais aimerais savoir bonjour merci svp please hello hola '
  + 'gracias mesi bonjou have has will would could should there this that from about is my me la le du de en un '
  + 'et ou il je tu yo li nou ki sa ak se te pa wi non').split(' '));

// Un numéro de colis GoShip : GSE-<chiffres>-<pays> (outils/supabase.sql) ; le code client GSE-1234 n'en est pas un
const NUMERO_COLIS = /\bGSE-?(\d{4,12})-?(HT|DO|US)\b/i;

const MESSAGES = Object.freeze({
  choix: {
    fr: 'Votre question peut correspondre à plusieurs sujets. Lequel vous intéresse ?',
    en: 'Your question may match several topics. Which one do you mean?',
    es: 'Su pregunta puede corresponder a varios temas. ¿Cuál le interesa?',
    ht: 'Kesyon ou an ka koresponn ak plizyè sijè. Kiyès ki enterese w ?'
  },
  aucune: {
    fr: 'Je n\'ai pas encore de réponse à cette question. Essayez avec d\'autres mots, ou demandez à parler à une '
      + 'personne de l\'équipe GoShip Express.',
    en: 'I don\'t have an answer to this question yet. Try other words, or ask to talk to a person from the '
      + 'GoShip Express team.',
    es: 'Todavía no tengo respuesta a esta pregunta. Pruebe con otras palabras o pida hablar con una persona del '
      + 'equipo de GoShip Express.',
    ht: 'Mwen poko gen repons pou kesyon sa a. Eseye ak lòt mo, oswa mande pou w pale ak yon moun nan ekip '
      + 'GoShip Express la.'
  },
  suivi: {
    fr: 'Ce numéro ressemble à un numéro de colis GoShip. Vous pouvez le suivre sur la page de suivi du site :',
    en: 'This looks like a GoShip parcel number. You can follow it on the site\'s tracking page:',
    es: 'Este número parece un número de paquete de GoShip. Puede seguirlo en la página de seguimiento del sitio:',
    ht: 'Nimewo sa a sanble ak yon nimewo koli GoShip. Ou ka swiv li nan paj swivi sit la :'
  }
});

/** Le texte d'une phrase du répondeur dans une langue (français à défaut). */
export function phrase(cle, langue) {
  return MESSAGES[cle][LANGUES.includes(langue) ? langue : 'fr'];
}

/** Minuscules, sans accents, lettres et chiffres seulement (même idée que connaissance_normaliser). */
export function normaliser(texte) {
  return String(texte ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Les mots utiles d'un texte : trois signes au moins, sans les mots vides, sans doublon. */
export function motsUtiles(texte) {
  const vus = new Set();
  for (const m of normaliser(texte).split(' ')) {
    if (m.length >= 3 && !VIDES.has(m)) vus.add(m);
  }
  return [...vus];
}

/**
 * Le texte d'une fiche sans son bloc de questions types, et les questions de ce bloc.
 * Le bloc commence à une ligne qui n'est QUE son en-tête (« Questions types : ») et va jusqu'à la fin.
 */
export function separerQuestions(texte) {
  const lignes = String(texte ?? '').replace(/\r\n/g, '\n').split('\n');
  const debut = lignes.findIndex((l) => {
    const n = normaliser(l);
    return /:\s*$/.test(l.trim()) && ENTETES_QUESTIONS.includes(n);
  });
  if (debut < 0) return { texte: String(texte ?? '').trim(), questions: [] };
  const questions = lignes.slice(debut + 1).map((l) => l.trim()).filter((l) => l.startsWith('- '))
    .map((l) => l.slice(2).trim()).filter(Boolean);
  return { texte: lignes.slice(0, debut).join('\n').trim(), questions };
}

// Deux mots se valent s'ils sont égaux, ou si le plus court (4 signes au moins) commence le plus long
// (tarif / tarifs, annonce / annoncer)
function semblables(a, b) {
  if (a === b) return true;
  const [court, long] = a.length <= b.length ? [a, b] : [b, a];
  return court.length >= 4 && long.startsWith(court);
}

function trouve(mot, liste) {
  return liste.some((m) => semblables(mot, m));
}

// La ressemblance de deux listes de mots, de 0 à 1 : mots communs / mots des deux (Jaccard, mots semblables)
function ressemblance(mots, autres) {
  if (!mots.length || !autres.length) return 0;
  const communs = mots.filter((m) => trouve(m, autres)).length;
  return communs / (mots.length + autres.length - communs);
}

/**
 * Le score d'une fiche pour une question, de 0 à 1,25 : la part des mots utiles de la question que la
 * fiche couvre (un mot du titre ou d'une question type compte 1, un mot du texte seulement 0,6), plus
 * 0,25 × la ressemblance avec la question type (ou le titre) la plus proche.
 */
export function scorer(question, fiche) {
  const mots = motsUtiles(question);
  if (!mots.length) return 0;
  const { texte, questions } = separerQuestions(fiche?.extrait ?? fiche?.contenu ?? '');
  const forts = motsUtiles(`${fiche?.titre ?? ''} ${questions.join(' ')}`);
  const corps = motsUtiles(texte);
  let total = 0;
  for (const m of mots) {
    if (trouve(m, forts)) total += 1;
    else if (trouve(m, corps)) total += POIDS_CORPS;
  }
  const proximite = Math.max(0, ...[fiche?.titre ?? '', ...questions].map((q) => ressemblance(mots, motsUtiles(q))));
  return Math.round((total / mots.length + POIDS_PROXIMITE * proximite) * 1000) / 1000;
}

/**
 * La décision du répondeur sur les fiches rendues par la base, dans leur ordre.
 * @returns {{ genre: 'reponse'|'choix'|'aucune'|'suivi', fiche?: object, choix?: object[], numero?: string }}
 */
export function choisir(question, fiches = []) {
  const numero = NUMERO_COLIS.exec(String(question ?? ''));
  if (numero) return { genre: 'suivi', numero: `GSE-${numero[1]}-${numero[2].toUpperCase()}` };
  const notees = (Array.isArray(fiches) ? fiches : [])
    .filter((f) => f && typeof f.id === 'string' && typeof f.titre === 'string')
    .map((f, rang) => ({ f, rang, score: scorer(question, f) }))
    .filter((x) => x.score >= SEUIL)
    // le meilleur score d'abord ; à égalité, l'ordre de la base (qui sait les langues et le module courant)
    .sort((a, b) => b.score - a.score || a.rang - b.rang);
  if (!notees.length) return { genre: 'aucune' };
  const [premier, second] = notees;
  // Une réponse directe seulement si la fiche est sûre ET assez loin devant ; sinon on propose (même une seule)
  // (écart compté en millièmes : 1,25 − 1,1 ne doit pas valoir 0,149999…)
  if (premier.score >= NET && (!second || Math.round((premier.score - second.score) * 1000) >= ECART * 1000)) {
    return { genre: 'reponse', fiche: premier.f, score: premier.score };
  }
  return { genre: 'choix', choix: notees.slice(0, CHOIX_MAX).map((x) => x.f) };
}

/** Le texte rendu à la personne, et la description structurée de la décision (pour la fenêtre du chat). */
export function rediger(decision, langue) {
  switch (decision.genre) {
    case 'reponse': {
      const { texte } = separerQuestions(decision.fiche.extrait ?? decision.fiche.contenu ?? '');
      return { texte, repondeur: { genre: 'reponse', fiche: decision.fiche.id, titre: decision.fiche.titre } };
    }
    case 'choix':
      return {
        texte: [phrase('choix', langue), ...decision.choix.map((f, i) => `${i + 1}. ${f.titre}`)].join('\n'),
        repondeur: { genre: 'choix', choix: decision.choix.map((f) => ({ id: f.id, titre: f.titre })) }
      };
    case 'suivi':
      return { texte: `${phrase('suivi', langue)} ${decision.numero}`,
               repondeur: { genre: 'suivi', numero: decision.numero } };
    default:
      return { texte: phrase('aucune', langue), repondeur: { genre: 'aucune' } };
  }
}

/**
 * Le répondeur, à la place d'un modèle. `repondeur: true` dit au noyau de lui passer la question et
 * les fiches (les autres modèles ne les reçoivent pas). Il ne demande jamais d'outil.
 */
export function modeleRepondeur() {
  return Object.freeze({
    nom: 'repondeur',
    repondeur: true,
    async repondre({ question, fiches, langue } = {}) {
      const { texte, repondeur } = rediger(choisir(question, fiches), langue);
      return { texte, repondeur };
    }
  });
}
