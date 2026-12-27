// GoShip AI — les erreurs : un code stable, un statut HTTP, jamais de détail
// interne vers l'extérieur (ni pile d'appels, ni message de PostgreSQL, ni jeton).

export class ErreurAssistant extends Error {
  constructor(code, detail = '') {
    super(code);
    this.name = 'ErreurAssistant';
    this.code = code;
    // Le détail ne sort jamais : ni vers le navigateur, ni au journal (codes seulement). Il sert aux essais.
    this.detail = detail;
  }
}

// Codes que le navigateur peut recevoir, et leur statut. Tout autre code (une
// erreur de la base inattendue, une panne) devient INTERNAL_ERROR.
export const STATUTS = Object.freeze({
  INVALID_REQUEST: 400,
  MESSAGE_REQUIRED: 400,
  MESSAGE_TOO_LONG: 400,
  NOT_AUTHENTICATED: 401,
  PERMISSION_DENIED: 403,
  CONVERSATION_NOT_FOUND: 404,
  REFERENCE_NOT_FOUND: 404,
  INVALID_SUMMARY: 400,
  ESCALATION_REQUIRES_ACCOUNT: 401,
  // L'anti-robot du canal des visiteurs (turnstile.mjs)
  BOT_CHECK_REQUIRED: 403,
  BOT_CHECK_FAILED: 403,
  METHOD_NOT_ALLOWED: 405,
  CONVERSATION_FULL: 409,
  DUPLICATE_REQUEST: 409,
  PAYLOAD_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  SUPPORT_LIMIT: 429,
  INTERNAL_ERROR: 500,
  ASSISTANT_DISABLED: 503,
  BOT_CHECK_UNAVAILABLE: 503,
  MODEL_UNAVAILABLE: 503
});

// Les codes de la base qui reviennent tels quels, ou rapprochés d'un code public.
const RAPPROCHEMENTS = Object.freeze({
  INVALID_LANGUAGE: 'INVALID_REQUEST',
  INVALID_MODULE: 'INVALID_REQUEST',
  INVALID_KEY: 'INVALID_REQUEST',
  INVALID_CONTEXT: 'INVALID_REQUEST',
  CONTEXT_MISMATCH: 'PERMISSION_DENIED',
  INVALID_REASON: 'INVALID_REQUEST',
  VISITOR_ID_REQUIRED: 'INVALID_REQUEST',
  ESCALATION_NOT_AVAILABLE: 'PERMISSION_DENIED',
  ASSISTANT_CHANNEL_REFUSED: 'PERMISSION_DENIED'
});

/** Le code public d'une erreur quelconque. */
export function codePublic(erreur) {
  const code = erreur?.code;
  if (typeof code !== 'string') return 'INTERNAL_ERROR';
  const proche = RAPPROCHEMENTS[code] || code;
  return Object.hasOwn(STATUTS, proche) ? proche : 'INTERNAL_ERROR';
}
