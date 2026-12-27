// GoShip AI — le transport vers la base (PostgREST).
//
// Aucune clé de service, aucune clé de signature : l'Edge présente le jeton du
// compte connecté (celui que le navigateur lui a envoyé) et la clé publique du
// projet, comme le site lui-même. L'en-tête x-goship-assistant demande à la
// fonction avant requête de la base de DESCENDRE vers le rôle goship_assistant,
// qui n'a que le catalogue. Le transport refuse en plus, de lui-même, toute
// fonction hors de RPC_PERMISES (première couche, côté serveur).

import { RPC_PERMISES } from './catalogue.mjs';
import { ErreurAssistant } from './erreurs.mjs';

const CONTEXTES = new Set(['client', 'equipe', 'visiteur']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LOCAL = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

/**
 * La signature du canal des visiteurs (24/12/2026) : HMAC-SHA256 de
 * « installation|adresse|heure » avec le secret partagé avec la base (coffre,
 * assistant_canal_secret). La base refuse alors un appel direct à PostgREST qui
 * inventerait son installation ou son adresse. Hexadécimal, 64 signes.
 */
export async function signerCanal(secret, visiteur, adresse, horodatage) {
  const encodeur = new TextEncoder();
  const cle = await globalThis.crypto.subtle.importKey('raw', encodeur.encode(secret),
                                                       { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await globalThis.crypto.subtle.sign('HMAC', cle,
                                                        encodeur.encode(`${visiteur}|${adresse}|${horodatage}`));
  return [...new Uint8Array(signature)].map((o) => o.toString(16).padStart(2, '0')).join('');
}

/** L'adresse de base des fonctions : https, ou http sur la machine elle-même (essais). */
export function adresseRpc(url, prefixe = '/rest/v1') {
  let adresse;
  try { adresse = new URL(url); } catch { return null; }
  if (adresse.protocol !== 'https:' && !(adresse.protocol === 'http:' && LOCAL.has(adresse.hostname))) return null;
  adresse.pathname = `${adresse.pathname.replace(/\/$/, '')}${prefixe}/rpc/`;
  adresse.search = '';
  adresse.hash = '';
  return adresse.toString();
}

/**
 * Un transport lié à UN compte (son jeton) et à UN contexte. Phase 5 : le contexte
 * « visiteur » n'a PAS de jeton (la base le voit comme anon) ; il porte son
 * installation (x-goship-visiteur) et, si elle est lisible, l'empreinte d'adresse
 * du jour (x-goship-adresse). La base revérifie tout (fonction avant requête).
 * @returns {{ appeler(fonction: string, args: object): Promise<any>, contexte: string }}
 */
export function creerTransport({ url, cleApi, jeton, contexte, visiteur = null, adresse = null,
                                 secretCanal = null, maintenant = () => Date.now(),
                                 fetch: chercher = globalThis.fetch, prefixe = '/rest/v1', delaiMs = 10000 }) {
  const base = adresseRpc(url, prefixe);
  if (!base) throw new ErreurAssistant('INTERNAL_ERROR', 'adresse de la base absente ou refusée');
  if (!cleApi) throw new ErreurAssistant('INTERNAL_ERROR', 'clé publique du projet absente');
  if (!CONTEXTES.has(contexte)) throw new ErreurAssistant('INTERNAL_ERROR', 'contexte inconnu');
  const entetesCanal = { 'x-goship-assistant': contexte };
  if (contexte === 'visiteur') {
    // Jamais un jeton de compte dans le canal des visiteurs
    if (jeton) throw new ErreurAssistant('INTERNAL_ERROR', 'jeton dans le canal des visiteurs');
    if (typeof visiteur !== 'string' || !UUID.test(visiteur)) {
      throw new ErreurAssistant('NOT_AUTHENTICATED', 'installation du visiteur absente ou illisible');
    }
    entetesCanal['x-goship-visiteur'] = visiteur.toLowerCase();
    if (typeof adresse === 'string' && /^[0-9a-f]{16}$/.test(adresse)) entetesCanal['x-goship-adresse'] = adresse;
    // Un secret posé mais trop court ne protège rien : le canal se ferme plutôt que de partir sans signature
    if (secretCanal != null && secretCanal !== '' && (typeof secretCanal !== 'string' || secretCanal.length < 32)) {
      throw new ErreurAssistant('INTERNAL_ERROR', 'secret du canal des visiteurs trop court (32 signes au moins)');
    }
  } else if (typeof jeton !== 'string' || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(jeton)) {
    throw new ErreurAssistant('NOT_AUTHENTICATED', 'jeton absent ou illisible');
  }

  async function appeler(fonction, args) {
    if (!RPC_PERMISES.has(fonction)) {
      throw new ErreurAssistant('RPC_NOT_ALLOWED', `fonction hors du catalogue : ${String(fonction).slice(0, 60)}`);
    }
    const signes = {};
    if (contexte === 'visiteur' && secretCanal) {
      const horodatage = String(Math.floor(maintenant() / 1000));
      signes['x-goship-horodatage'] = horodatage;
      signes['x-goship-signature'] = await signerCanal(secretCanal, entetesCanal['x-goship-visiteur'],
                                                       entetesCanal['x-goship-adresse'] ?? '', horodatage);
    }
    const arret = new AbortController();
    const minuteur = setTimeout(() => arret.abort(), delaiMs);
    let reponse;
    let texte;
    try {
      reponse = await chercher(base + fonction, {
        method: 'POST',
        headers: {
          apikey: cleApi,
          ...(contexte === 'visiteur' ? {} : { Authorization: `Bearer ${jeton}` }),
          ...entetesCanal,
          ...signes,
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(args ?? {}),
        signal: arret.signal,
        // Jamais ailleurs : une redirection emporterait la clé publique et le message
        redirect: 'error'
      });
      // Dans le délai aussi : une réponse qui n'arrive jamais retiendrait la fonction
      texte = await reponse.text();
    } catch (e) {
      throw new ErreurAssistant(e?.name === 'AbortError' ? 'DATABASE_TIMEOUT' : 'DATABASE_UNREACHABLE', fonction);
    } finally {
      clearTimeout(minuteur);
    }
    let corps = null;
    try { corps = texte ? JSON.parse(texte) : null; } catch { corps = null; }
    if (!reponse.ok) {
      // Les erreurs métier de la base ont la forme message = CODE, hint = goship.
      const brut = typeof corps?.message === 'string' ? corps.message : '';
      let code = /^[A-Z][A-Z_]{2,39}$/.test(brut) ? brut : `HTTP_${reponse.status}`;
      if (corps?.code === '42501' && !/^[A-Z_]+$/.test(brut)) code = 'PERMISSION_DENIED';
      if (reponse.status === 401 && code.startsWith('HTTP_')) code = 'NOT_AUTHENTICATED';
      throw new ErreurAssistant(code, `${fonction} → ${reponse.status}`);
    }
    return corps;
  }

  return Object.freeze({ appeler, contexte });
}
