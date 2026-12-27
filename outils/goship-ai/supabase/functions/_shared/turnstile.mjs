// GoShip AI — l'anti-robot du canal des visiteurs : Cloudflare Turnstile (décision du propriétaire,
// C2, 26/12/2026). La page Support fait passer au visiteur le défi de Cloudflare (le plus souvent
// invisible) et joint le jeton obtenu à la PREMIÈRE question d'une conversation ; l'Edge le vérifie
// ici, auprès de Cloudflare, avant que rien ne parte vers la base.
//
// Pourquoi la première question seulement : une conversation appartient à son installation (la base
// répond CONVERSATION_NOT_FOUND à toute autre), et une installation a ses quotas (10 par heure, 30 par
// jour). Pour dépasser ces quotas, un robot doit changer d'installation, donc ouvrir une nouvelle
// conversation, donc résoudre un nouveau défi. Ce n'est efficace que si la base refuse un appel qui
// ne passe pas par l'Edge : la signature du canal (GOSHIP_CANAL_VISITEUR_SECRET et assistant_canal_secret)
// doit être posée en même temps (GOSHIP-AI-CUSTOMER-SECURITY.md, §7).
//
// API documentée par Cloudflare (« Validate the token », consultée le 26/12/2026) :
//   POST https://challenges.cloudflare.com/turnstile/v0/siteverify, JSON { secret, response, remoteip }
//   → { success, challenge_ts, hostname, "error-codes": [...] }. Un jeton dure 300 s et ne sert qu'une fois ;
//   il fait au plus 2 048 signes.
// La clé secrète (GOSHIP_TURNSTILE_SECRET) ne sort jamais d'ici : ni réponse, ni journal, ni erreur.
// Toute réponse autre qu'un succès explicite est un refus (une panne de Cloudflare aussi : on ferme).

export const ADRESSE_VERIFICATION = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
export const JETON_TAILLE_MAX = 2048;
const DELAI_MS = 8000;
// Les signes d'un jeton : ceux d'un jeton réel ou du jeton factice des clés d'essai (XXXX.DUMMY.TOKEN.XXXX)
const JETON = /^[A-Za-z0-9._:-]+$/;
// Les codes d'erreur que Cloudflare documente ; tout autre est rangé sous « autre » (le journal reste borné)
const CODES_CONNUS = new Set(['missing-input-secret', 'invalid-input-secret', 'missing-input-response',
                              'invalid-input-response', 'bad-request', 'timeout-or-duplicate', 'internal-error']);

/** Vrai si le texte a la forme d'un jeton (longueur et signes) ; la vérification réelle est celle de Cloudflare. */
export function jetonLisible(jeton) {
  return typeof jeton === 'string' && jeton.length > 0 && jeton.length <= JETON_TAILLE_MAX && JETON.test(jeton);
}

/** L'adresse du visiteur telle que la plateforme la transmet, pour « remoteip » (facultative) ; jamais gardée. */
export function adresseDuVisiteur(entetes = {}) {
  const brute = String(entetes['cf-connecting-ip'] || entetes['x-real-ip']
                       || String(entetes['x-forwarded-for'] || '').split(',')[0] || '').trim();
  return brute && brute.length <= 64 ? brute : null;
}

/**
 * Le vérificateur de jetons, ou null si aucune clé secrète n'est posée (l'anti-robot reste alors éteint
 * et rien ne change pour les visiteurs).
 * @returns {null | ((o: { jeton: string, entetes?: object }) => Promise<{ ok: boolean, raison: string }>)}
 */
export function creerVerificateurTurnstile({ secret, fetch: chercher = globalThis.fetch, delaiMs = DELAI_MS } = {}) {
  const cle = String(secret ?? '').trim();
  if (!cle) return null;
  return async function verifier({ jeton, entetes = {} }) {
    if (!jetonLisible(jeton)) return { ok: false, raison: 'illisible' };
    const corps = { secret: cle, response: jeton };
    const ip = adresseDuVisiteur(entetes);
    if (ip) corps.remoteip = ip;
    const arret = new AbortController();
    const minuteur = setTimeout(() => arret.abort(), delaiMs);
    try {
      const r = await chercher(ADRESSE_VERIFICATION, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corps),
        signal: arret.signal,
        redirect: 'error'
      });
      if (!r.ok) return { ok: false, raison: 'indisponible' };
      const d = await r.json();
      if (d?.success === true) return { ok: true, raison: 'ok' };
      const codes = Array.isArray(d?.['error-codes']) ? d['error-codes'] : [];
      const premier = codes.find((c) => CODES_CONNUS.has(c));
      // Une clé secrète refusée est une erreur de réglage, pas un robot : le journal le distingue
      if (premier === 'missing-input-secret' || premier === 'invalid-input-secret') return { ok: false, raison: 'reglage' };
      if (premier === 'internal-error') return { ok: false, raison: 'indisponible' };
      return { ok: false, raison: premier === 'timeout-or-duplicate' ? 'expire' : 'refuse' };
    } catch {
      return { ok: false, raison: 'indisponible' };
    } finally {
      clearTimeout(minuteur);
    }
  };
}
