// GoShip AI — les langues : détecter celle d'un message, choisir celle de la
// réponse, et dire les messages du serveur (erreurs, refus) dans cette langue.
//
// Le modèle de langage reconnaît lui-même la langue d'un message ; cette
// détection-ci sert au serveur, qui doit parler AVANT le modèle (refus,
// limite atteinte, modèle indisponible) et choisir la langue des consignes.
// Elle ne décide que si elle est sûre ; sinon la langue du profil, puis le
// français. Les codes sont ceux du site et de la base : fr, en, es, ht.

export const LANGUES = Object.freeze(['fr', 'en', 'es', 'ht']);

// Mots qui trahissent une langue. Poids 2 : propre à cette langue parmi les
// quatre ; poids 1 : fréquent mais partagé (« la », « de », « pa »…).
const MOTS = {
  ht: {
    2: ['mwen', 'nou', 'kijan', 'kouman', 'kote', 'konbyen', 'poukisa', 'kilè', 'kile', 'eske', 'èske',
        'koli', 'kòb', 'kob', 'mèsi', 'mesi', 'bonswa', 'pral', 'vle', 'gen', 'yon', 'pou', 'ak', 'nan',
        'kounye', 'konnen', 'rive', 'voye', 'resevwa', 'peye', 'adrès', 'pakè', 'manman', 'tanpri', 'kisa',
        'poko', 'fè', 'fe', 'li', 'ki', 'pa', 'w', 'm', 'map', 'wap', 'lap', 'nap', 'yap', 'jodi', 'demen',
        'ayiti', 'lajan', 'machandiz', 'achte', 'pre-alèt', 'prealèt', 'alèt'],
    1: ['ou', 'la', 'bonjou', 'ap', 'te', 'kont', 'yo', 'sa', 'deja']
  },
  fr: {
    2: ['je', 'vous', 'est', 'les', 'des', 'une', 'mon', 'mes', 'où', 'comment', 'combien', 'quand', 'quel',
        'quelle', 'quels', 'merci', 'bonjour', "c'est", "j'ai", 'suis', 'avez', 'faire', 'pourquoi', 'votre',
        'vos', 'nous', 'aussi', 'avec', 'dans', 'sur', 'colis', 'facture', 'livraison', 'arrivé', 'reçu',
        'pas', 'ne', 'peux', 'puis', 'dois', 'qui', 'du', 'au', 'aux', 'cette', 'ce', 'il', 'elle'],
    1: ['la', 'le', 'de', 'pour', 'ma', 'et', 'un', 'en', 'que', 'ou', 'sa', 'son', 'deja']
  },
  es: {
    2: ['el', 'los', 'las', 'mi', 'mis', 'dónde', 'donde', 'cómo', 'cuánto', 'cuanto', 'cuándo', 'cuando',
        'paquete', 'gracias', 'hola', 'por', 'para', 'está', 'esta', 'tengo', 'quiero', 'envío', 'envio',
        'usted', 'una', 'qué', 'porque', 'llegó', 'llego', 'factura', 'pago', 'necesito', 'puedo', 'del',
        'buenos', 'días', 'dias', 'también', 'mucho', 'cuál', 'cual', 'es', 'hay', 'su', 'sus'],
    1: ['la', 'de', 'que', 'y', 'en', 'como', 'no', 'un', 'yo', 'son']
  },
  en: {
    2: ['the', 'my', 'is', 'where', 'how', 'much', 'what', 'when', 'package', 'parcel', 'thanks', 'thank',
        'hello', 'you', 'i', 'does', 'can', 'do', 'it', 'order', 'shipping', 'invoice', 'arrived', 'received',
        'why', 'which', 'your', 'have', 'has', 'was', 'are', 'will', 'please', 'with', 'and', 'of', 'to',
        'for', 'this', 'that', 'did', 'get', 'need'],
    1: ['hi', 'in', 'no']
  }
};

const POIDS = {};
for (const langue of LANGUES) {
  for (const poids of [2, 1]) {
    for (const mot of MOTS[langue][poids]) {
      POIDS[mot] = POIDS[mot] || {};
      POIDS[mot][langue] = Math.max(POIDS[mot][langue] || 0, poids);
    }
  }
}

// Des signes qui ne trompent pas (ou presque)
const SIGNES = [
  [/[¿¡ñ]/, 'es', 3],
  [/[çœ]|[êîû]|\bqu'|\b[jlcdmnst]'[a-zàâéèêîôû]/i, 'fr', 3],
  [/\b(m|w|l|n|y)\s?ap\b|\bt ap\b|\bpa t\b|ò/i, 'ht', 2]
];

/**
 * La langue d'un texte, si elle est sûre : { langue, sure, scores }.
 * « sure » demande un score d'au moins 3 et une avance d'au moins 2 points.
 */
export function detecterLangue(texte) {
  const scores = { fr: 0, en: 0, es: 0, ht: 0 };
  const brut = String(texte || '').toLowerCase().normalize('NFC');
  for (const [motif, langue, poids] of SIGNES) {
    if (motif.test(brut)) scores[langue] += poids;
  }
  const mots = brut.match(/[a-zà-ÿœ'’-]+/g) || [];
  for (let mot of mots) {
    mot = mot.replace(/’/g, "'").replace(/^-+|-+$/g, '');
    const entree = POIDS[mot];
    if (entree) {
      for (const langue of Object.keys(entree)) scores[langue] += entree[langue];
    }
  }
  const classement = LANGUES.slice().sort((a, b) => scores[b] - scores[a]);
  const [premiere, seconde] = classement;
  const sure = scores[premiere] >= 3 && scores[premiere] - scores[seconde] >= 2;
  return { langue: sure ? premiere : null, sure, scores };
}

/**
 * La langue de la réponse : celle que l'utilisateur a choisie, sinon celle de
 * son message (si elle est sûre), sinon celle de son profil, sinon le français.
 */
export function choisirLangue({ explicite, detectee, profil } = {}) {
  if (LANGUES.includes(explicite)) return explicite;
  if (LANGUES.includes(detectee)) return detectee;
  if (LANGUES.includes(profil)) return profil;
  return 'fr';
}

export const NOMS_LANGUES = Object.freeze({
  fr: 'français', en: 'anglais', es: 'espagnol', ht: 'créole haïtien'
});

// Les messages du serveur. Créole et espagnol : à faire relire par un locuteur
// avant toute mise en service (docs/goship-ai/GOSHIP-AI-API-SPECIFICATION.md).
const MESSAGES = {
  NOT_AUTHENTICATED: {
    fr: 'Connectez-vous à votre compte pour utiliser l\'assistant.',
    en: 'Please sign in to your account to use the assistant.',
    es: 'Inicie sesión en su cuenta para usar el asistente.',
    ht: 'Konekte nan kont ou pou w ka itilize asistan an.'
  },
  PERMISSION_DENIED: {
    fr: 'Ce compte ne peut pas utiliser cet assistant.',
    en: 'This account cannot use this assistant.',
    es: 'Esta cuenta no puede usar este asistente.',
    ht: 'Kont sa a pa ka itilize asistan sa a.'
  },
  RATE_LIMITED: {
    fr: 'Vous avez envoyé beaucoup de messages. Patientez un moment, puis réessayez.',
    en: 'You have sent many messages. Please wait a moment and try again.',
    es: 'Ha enviado muchos mensajes. Espere un momento y vuelva a intentarlo.',
    ht: 'Ou voye anpil mesaj. Tanpri tann yon ti moman, epi eseye ankò.'
  },
  ASSISTANT_DISABLED: {
    fr: 'L\'assistant est arrêté pour le moment. Contactez l\'équipe GoShip Express.',
    en: 'The assistant is turned off for now. Please contact the GoShip Express team.',
    es: 'El asistente está detenido por ahora. Contacte al equipo de GoShip Express.',
    ht: 'Asistan an kanpe pou kounye a. Kontakte ekip GoShip Express la.'
  },
  MODEL_UNAVAILABLE: {
    fr: 'L\'assistant n\'est pas disponible pour le moment. Réessayez plus tard ou contactez l\'équipe GoShip Express.',
    en: 'The assistant is not available right now. Please try again later or contact the GoShip Express team.',
    es: 'El asistente no está disponible en este momento. Inténtelo más tarde o contacte al equipo de GoShip Express.',
    ht: 'Asistan an pa disponib kounye a. Eseye ankò pita, oswa kontakte ekip GoShip Express la.'
  },
  INVALID_REQUEST: {
    fr: 'La demande est illisible.',
    en: 'The request could not be read.',
    es: 'No se pudo leer la solicitud.',
    ht: 'Nou pa t ka li demann lan.'
  },
  MESSAGE_REQUIRED: {
    fr: 'Écrivez votre question.',
    en: 'Please type your question.',
    es: 'Escriba su pregunta.',
    ht: 'Ekri kesyon ou.'
  },
  MESSAGE_TOO_LONG: {
    fr: 'Votre message est trop long.',
    en: 'Your message is too long.',
    es: 'Su mensaje es demasiado largo.',
    ht: 'Mesaj ou a twò long.'
  },
  CONVERSATION_NOT_FOUND: {
    fr: 'Conversation introuvable. Commencez-en une nouvelle.',
    en: 'Conversation not found. Please start a new one.',
    es: 'No se encontró la conversación. Empiece una nueva.',
    ht: 'Nou pa jwenn konvèsasyon sa a. Kòmanse yon lòt.'
  },
  CONVERSATION_FULL: {
    fr: 'Cette conversation est trop longue. Commencez-en une nouvelle.',
    en: 'This conversation is too long. Please start a new one.',
    es: 'Esta conversación es demasiado larga. Empiece una nueva.',
    ht: 'Konvèsasyon sa a twò long. Kòmanse yon lòt.'
  },
  DUPLICATE_REQUEST: {
    fr: 'Ce message a déjà été reçu.',
    en: 'This message was already received.',
    es: 'Este mensaje ya fue recibido.',
    ht: 'Nou te deja resevwa mesaj sa a.'
  },
  TOOL_LIMIT_REACHED: {
    fr: 'Je n\'ai pas pu terminer ma réponse. Reformulez votre question ou contactez l\'équipe GoShip Express.',
    en: 'I could not finish my answer. Please rephrase your question or contact the GoShip Express team.',
    es: 'No pude terminar mi respuesta. Reformule su pregunta o contacte al equipo de GoShip Express.',
    ht: 'Mwen pa t ka fini repons lan. Poze kesyon an yon lòt jan, oswa kontakte ekip GoShip Express la.'
  },
  // Phase 5 : la demande d'aide humaine
  ESCALATION_REQUIRES_ACCOUNT: {
    fr: 'Pour qu\'une personne de l\'équipe reprenne votre demande, connectez-vous à votre compte, ou écrivez-nous depuis la page Contact.',
    en: 'For a member of our team to follow up, please sign in to your account, or write to us from the Contact page.',
    es: 'Para que una persona del equipo atienda su solicitud, inicie sesión en su cuenta o escríbanos desde la página de Contacto.',
    ht: 'Pou yon moun nan ekip la ka okipe demann ou, konekte nan kont ou, oswa ekri nou nan paj Kontak la.'
  },
  // L'anti-robot du canal des visiteurs (Cloudflare Turnstile)
  BOT_CHECK_REQUIRED: {
    fr: 'Une vérification rapide est nécessaire avant votre première question. Patientez un instant, puis renvoyez votre message.',
    en: 'A quick check is needed before your first question. Please wait a moment, then send your message again.',
    es: 'Se necesita una verificación rápida antes de su primera pregunta. Espere un momento y vuelva a enviar su mensaje.',
    ht: 'Gen yon ti verifikasyon ki nesesè anvan premye kesyon ou. Tann yon ti moman, epi voye mesaj ou a ankò.'
  },
  BOT_CHECK_FAILED: {
    fr: 'La vérification n\'a pas abouti. Réessayez, ou écrivez-nous depuis la page Contact.',
    en: 'The check did not succeed. Please try again, or write to us from the Contact page.',
    es: 'La verificación no se completó. Inténtelo de nuevo o escríbanos desde la página de Contacto.',
    ht: 'Verifikasyon an pa mache. Eseye ankò, oswa ekri nou nan paj Kontak la.'
  },
  BOT_CHECK_UNAVAILABLE: {
    fr: 'La vérification est momentanément indisponible. Réessayez dans quelques minutes, ou écrivez-nous depuis la page Contact.',
    en: 'The check is temporarily unavailable. Please try again in a few minutes, or write to us from the Contact page.',
    es: 'La verificación no está disponible por el momento. Inténtelo de nuevo en unos minutos o escríbanos desde la página de Contacto.',
    ht: 'Verifikasyon an pa disponib kounye a. Eseye ankò nan kèk minit, oswa ekri nou nan paj Kontak la.'
  },
  REFERENCE_NOT_FOUND: {
    fr: 'Aucun colis ni aucune facture à ce numéro dans votre compte.',
    en: 'No parcel or invoice with this number in your account.',
    es: 'No hay ningún paquete ni factura con este número en su cuenta.',
    ht: 'Pa gen okenn koli ni okenn fakti ak nimewo sa a nan kont ou.'
  },
  INVALID_SUMMARY: {
    fr: 'Décrivez votre demande en quelques mots (5 à 1 000 caractères).',
    en: 'Please describe your request in a few words (5 to 1,000 characters).',
    es: 'Describa su solicitud en pocas palabras (de 5 a 1000 caracteres).',
    ht: 'Esplike demann ou an kèk mo (5 a 1 000 karaktè).'
  },
  SUPPORT_LIMIT: {
    fr: 'Vous avez déjà des demandes en cours : l\'équipe y répondra. Vous pourrez en faire une autre ensuite.',
    en: 'You already have requests in progress: our team will answer them. You can make another one afterwards.',
    es: 'Ya tiene solicitudes en curso: el equipo las atenderá. Podrá hacer otra después.',
    ht: 'Ou gen demann ki deja ap tann : ekip la ap reponn yo. Apre sa, w ap ka fè yon lòt.'
  },
  INTERNAL_ERROR: {
    fr: 'Une erreur est survenue. Réessayez plus tard.',
    en: 'Something went wrong. Please try again later.',
    es: 'Ocurrió un error. Inténtelo más tarde.',
    ht: 'Gen yon erè ki fèt. Eseye ankò pita.'
  }
};

/** Le message d'un code, dans une langue ; à défaut, celui d'une erreur interne. */
export function message(code, langue) {
  const textes = MESSAGES[code] || MESSAGES.INTERNAL_ERROR;
  return textes[LANGUES.includes(langue) ? langue : 'fr'];
}

export const CODES_MESSAGES = Object.freeze(Object.keys(MESSAGES));
