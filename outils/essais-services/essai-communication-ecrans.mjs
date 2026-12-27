// Écrans du Centre de communication ajoutés le 24/11/2026 (candidates 010 et 012) :
// arrêt d'urgence et envoi des campagnes (tableau de bord), offres et désinscription
// (espace client). Sans navigateur ni réseau : fonctions pures, appels d'API, points
// d'ancrage des pages et traductions.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const racine = new URL('../../', import.meta.url);
const lire = (chemin) => readFile(new URL(chemin, racine), 'utf8');
const charger = async (chemin) => {
  const contexte = { window: {} };
  vm.runInNewContext(await lire(chemin), contexte, { filename: chemin });
  return contexte.window;
};
const api = await lire('assets/js/api.js');
const arret = await lire('assets/js/communications-arret.js');
const envoi = await lire('assets/js/communications-envoi.js');
const offres = await lire('assets/js/offres.js');

test('les erreurs de la base deviennent des messages, jamais un code brut', async () => {
  const a = (await charger('assets/js/communications-arret.js')).GoshipCommunicationsArret;
  assert.match(a.messageErreur({ code: 'REASON_REQUIRED' }), /10 caractères/);
  assert.match(a.messageErreur({ code: 'STOP_STATE_CHANGED' }), /a changé/);
  assert.match(a.messageErreur({ code: 'inconnu', detail: 'AUTRE' }), /Réessayez/);
  const e = (await charger('assets/js/communications-envoi.js')).GoshipCommunicationsEnvoi;
  assert.match(e.messageErreur({ code: 'inconnu', detail: 'COMMUNICATION_MARKETING_SETTINGS_INVALID' }), /entre 1 et 50/);
  const o = (await charger('assets/js/offres.js')).GoshipOffres;
  assert.equal(o.cleErreur({ code: 'inconnu', detail: 'EMAIL_NOT_CONFIRMED' }), 'offres-err-email');
  assert.equal(o.cleErreur({ code: 'inconnu', detail: 'SHARED_TARGET_BLOCKED' }), 'offres-err-partage');
  assert.equal(o.cleErreur({ code: 'inconnu', detail: 'REQUEST_RATE_LIMITED' }), 'offres-err-trop');
  assert.equal(o.cleErreur(null), 'offres-err-generique');
});

test('chaque écran passe par les RPC prévues, dans les trois modes de l’API', () => {
  const rpc = {
    communicationArretEtat: 'communication_c10_arret_etat', communicationArretDemander: 'communication_c10_arret_demander',
    communicationArretConfirmer: 'communication_c10_arret_confirmer', communicationArretLever: 'communication_c10_arret_lever',
    communicationMarketingReglages: 'communication_marketing_reglages_lire',
    communicationMarketingReglagesDefinir: 'communication_marketing_reglages_definir',
    communicationCampagneSuivi: 'communication_campagne_suivi'
  };
  for (const [methode, nom] of Object.entries(rpc)) {
    assert.match(api, new RegExp(`${methode}: function \\([^)]*\\) \\{\\s*return sb\\(\\)\\.then\\(function \\(c\\) \\{ return c\\.rpc\\('${nom}'`));
    assert.match(api, new RegExp(`${methode}: function \\(\\) \\{ return communicationDemoNonDisponible\\(`));
  }
  assert.match(api, /p_version_attendue: Number\(version\)/);
  const client = {
    marketingTexte: 'communication_consentement_texte_actuel', marketingWhatsapp: 'communication_consentement_etat_whatsapp',
    marketingWhatsappDemander: 'communication_consentement_demander_whatsapp',
    marketingWhatsappConfirmer: 'communication_consentement_confirmer_whatsapp',
    marketingWhatsappRetirer: 'communication_consentement_retirer_whatsapp',
    marketingCourriel: 'communication_consentement_courriel_etat',
    marketingCourrielAccorder: 'communication_consentement_courriel_accorder',
    marketingCourrielRetirer: 'communication_consentement_courriel_retirer',
    desabonnerCourriel: 'communication_desabonner_courriel'
  };
  for (const [methode, nom] of Object.entries(client)) {
    assert.match(api, new RegExp(`${methode}: function \\([^)]*\\) \\{\\s*return appelBase\\('${nom}'`));
    assert.match(api, new RegExp(`${methode}: (?:ferme|function)`));
  }
  // Mode démonstration : aucun texte attesté, donc rien à accepter.
  assert.match(api, /marketingTexte: function \(\) \{ return Promise\.resolve\(null\); \}/);
});

test('aucun écran n’écrit du HTML brut ni n’appelle un fournisseur', () => {
  for (const source of [arret, envoi, offres]) {
    assert.doesNotMatch(source, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
    assert.doesNotMatch(source, /\bfetch\s*\(|XMLHttpRequest|graph\.facebook|brevo|resend|exp\.host/i);
  }
  // Le jeton de désinscription est retiré de l'adresse affichée.
  assert.match(offres, /history\.replaceState\(null, '', racine\.location\.pathname\)/);
  assert.match(offres, /\^\[0-9a-f\]\{64\}\$/);
  // La levée exige la version affichée ; la confirmation est relancée, bornée.
  assert.match(arret, /communicationArretLever\(motif, etat\.version\)/);
  assert.match(arret, /RELANCES_MAX = 30/);
});

test('les pages portent les points d’ancrage et les scripts', async () => {
  for (const chemin of ['admin.html', 'outils/generateur/pages/admin.html']) {
    const h = await lire(chemin);
    assert.ok(h.includes('data-cc-arret'), chemin);
    assert.ok(h.includes('data-ce-envoi') && h.includes('data-ce-campagne') && h.includes('data-ce-suivi-resultat'), chemin);
    assert.ok(h.includes('assets/js/communications-arret.js') && h.includes('assets/js/communications-envoi.js'), chemin);
  }
  for (const langue of ['', 'en/', 'es/', 'ht/']) {
    const compte = await lire(`${langue}mon-compte.html`);
    assert.ok(compte.includes('data-offres') && compte.includes('data-offre="email"') && compte.includes('data-offre="whatsapp"'));
    assert.ok(compte.includes('offres.js'));
    const desabo = await lire(`${langue}desabonnement.html`);
    assert.ok(desabo.includes('data-desabonnement') && desabo.includes('offres.js'));
    assert.match(desabo, /<meta name="robots" content="noindex/);
  }
});

test('les nouveaux textes ont leurs traductions EN, ES et HT', async () => {
  const dicos = await Promise.all(['en', 'es', 'ht'].map(async (l) => JSON.parse(await lire(`outils/traductions/${l}.json`))));
  const tableau = (await lire('outils/traductions/tableau.txt')).split('\n');
  const obligatoires = ['Arrêt d’urgence', 'Arrêter tous les envois', 'Lever l’arrêt', 'Confirmer l’arrêt maintenant',
    'Envoi des campagnes', 'Fréquence par client', 'Limite de fréquence atteinte', 'STOP ou désinscription',
    'Offres et nouvelles', 'Se désabonner', 'Recevoir un code sur WhatsApp', 'J\'accepte de recevoir les offres par e-mail'];
  for (const cle of obligatoires) for (const d of dicos) assert.ok(d[cle], cle);
  for (const cle of ['Arrêt d’urgence', 'Envoi des campagnes', 'Fréquence par client']) assert.ok(tableau.includes(cle), cle);
});

// Décision de la CEO du 14/12/2026 : e-mail seul. L'accord WhatsApp est masqué dans
// « Mon compte » sans rien effacer ; un accord WhatsApp déjà actif garde son retrait.
// Doublure minimale du DOM : un bloc par canal et ses cinq éléments.
function blocFactice() {
  const el = () => ({ hidden: true, textContent: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } });
  const enfants = {
    '[data-offre-etat]': el(), '[data-offre-texte]': el(), '[data-offre-accepter]': el(),
    '[data-offre-retirer]': el(), '[data-offre-code]': el()
  };
  return { hidden: true, enfants, querySelector: (s) => enfants[s] || null };
}
async function chargerOffresAvecDom() {
  const blocs = { email: blocFactice(), whatsapp: blocFactice() };
  const document = {
    readyState: 'loading', addEventListener() {},
    querySelector(s) { const m = /^\[data-offre="(\w+)"\]$/.exec(s); return m ? blocs[m[1]] || null : null; }
  };
  const contexte = { window: {}, document };
  vm.runInNewContext(offres, contexte, { filename: 'assets/js/offres.js' });
  return { o: contexte.window.GoshipOffres, blocs };
}
const TEXTE = { version: 3, texte: 'J’accepte de recevoir les offres.' };

test('WhatsApp fermé : aucun accord, aucun code, aucun texte proposé au client', async () => {
  const { o, blocs } = await chargerOffresAvecDom();
  assert.equal(o.canauxOuverts.email, true);
  assert.equal(o.canauxOuverts.whatsapp, false);
  assert.ok(Object.isFrozen(o.canauxOuverts));
  // Même avec un texte d'accord attesté par la base, rien n'est proposé.
  assert.equal(o.afficherCanal('whatsapp', { actif: false }, TEXTE), false);
  const w = blocs.whatsapp;
  assert.equal(w.hidden, true);
  assert.equal(w.enfants['[data-offre-code]'].hidden, true);
  assert.equal(w.enfants['[data-offre-accepter]'].hidden, true);
  assert.equal(o.afficherCanal('whatsapp', null, null), false);
  assert.equal(w.hidden, true);
});

test('WhatsApp fermé : un accord déjà actif reste visible avec son seul retrait', async () => {
  const { o, blocs } = await chargerOffresAvecDom();
  assert.equal(o.afficherCanal('whatsapp', { actif: true }, TEXTE), true);
  const w = blocs.whatsapp;
  assert.equal(w.hidden, false);
  assert.equal(w.enfants['[data-offre-retirer]'].hidden, false);
  assert.equal(w.enfants['[data-offre-accepter]'].hidden, true);
  assert.equal(w.enfants['[data-offre-texte]'].hidden, true);
  assert.equal(w.enfants['[data-offre-texte]'].textContent, '');
  assert.equal(w.enfants['[data-offre-code]'].hidden, true);
});

test('e-mail inchangé : accepter avec le texte attesté, puis retirer', async () => {
  const { o, blocs } = await chargerOffresAvecDom();
  const e = blocs.email;
  assert.equal(o.afficherCanal('email', { actif: false }, TEXTE), true);
  assert.equal(e.hidden, false);
  assert.equal(e.enfants['[data-offre-accepter]'].hidden, false);
  assert.equal(e.enfants['[data-offre-accepter]'].attrs['data-version'], '3');
  assert.equal(e.enfants['[data-offre-texte]'].hidden, false);
  assert.equal(e.enfants['[data-offre-texte]'].textContent, TEXTE.texte);
  assert.equal(e.enfants['[data-offre-retirer]'].hidden, true);
  assert.equal(o.afficherCanal('email', { actif: true }, TEXTE), true);
  assert.equal(e.enfants['[data-offre-retirer]'].hidden, false);
  assert.equal(e.enfants['[data-offre-accepter]'].hidden, true);
  // Sans texte attesté, l'e-mail n'est pas proposé (règle existante, inchangée).
  assert.equal(o.afficherCanal('email', { actif: false }, null), false);
});

test('le texte d\'accord WhatsApp n\'est pas demandé à la base tant que le canal est fermé', () => {
  assert.match(offres, /CANAUX_OUVERTS\[canal\] \? api\.marketingTexte\(canal, langue\(\)\)/);
});

// F-02 : la base attend le verrou du compte au plus 3 s. Une désinscription qui tombe
// sur ce délai est reprise (deux fois, après 4 s) ; un lien faux ne l'est jamais.
test('désinscription : reprise après un délai de verrou, jamais pour un lien faux', async () => {
  const { o } = await chargerOffresAvecDom();
  const attentes = [];
  const attendre = (ms) => { attentes.push(ms); return Promise.resolve(); };
  const apiQui = (reponses) => {
    const appels = [];
    return { appels, desabonnerCourriel: (d, j) => {
      appels.push([d, j]);
      const r = reponses.shift();
      return r instanceof Error ? Promise.reject(r) : Promise.resolve(r);
    } };
  };
  const verrou = () => Object.assign(new Error('canceling statement due to lock timeout'), { code: '55P03' });

  let api = apiQui([verrou(), verrou(), { ok: true }]);
  assert.equal(await o.desabonnerAvecReprise(api, '12', 'a'.repeat(64), attendre), true);
  assert.equal(api.appels.length, 3);
  assert.deepEqual(attentes, [4000, 4000]);

  attentes.length = 0;
  api = apiQui([{ ok: false }]);
  assert.equal(await o.desabonnerAvecReprise(api, '12', 'b'.repeat(64), attendre), false);
  assert.equal(api.appels.length, 1);
  assert.equal(attentes.length, 0);

  api = apiQui([verrou(), verrou(), verrou()]);
  await assert.rejects(o.desabonnerAvecReprise(api, '12', 'c'.repeat(64), attendre));
  assert.equal(api.appels.length, 3);
});
