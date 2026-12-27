// GoShip AI — les clés de l'essai comparatif A3 : vérifier le fichier, écrire le fichier de variables d'UN
// fournisseur, caviarder les sorties. Seul endroit du banc qui lit les clés : comparer.sh ne les tient plus
// jamais dans une variable du shell, ni sur une ligne de commande (audit avant exécution du 25/12/2026 :
// l'ancienne version passait la clé en argument de grep et de python3, visible dans la liste des processus).
//
//   node cles.mjs verifier <cles.env>                         les noms présents (jamais les valeurs), ou refus
//   node cles.mjs ecrire <cles.env> <fournisseur> <modèle> <effort> <fichier>
//                                                             le fichier de variables (0600, créé neuf)
//   node cles.mjs caviarder <cles.env> <dossier>              remplace toute clé (et MDP, lu dans
//                                                             l'environnement) par une marque, fichier par fichier
//
// Règles du fichier des clés (sinon refus, avec le numéro de ligne seulement, jamais son contenu) :
//   - fichier ordinaire, pas un lien symbolique, propriété de l'utilisateur qui lance le banc, droits 600 ou 400,
//     4 Kio au plus ; son dossier n'est accessible ni au groupe ni aux autres en écriture ;
//   - lignes vides, commentaires « # … », ou NOM=VALEUR avec NOM parmi ANTHROPIC_CLE, OPENAI_CLE, GEMINI_CLE,
//     une seule fois chacun ; VALEUR : 20 à 400 caractères imprimables sans espace (guillemets droits facultatifs) ;
//   - deux fournisseurs ne partagent jamais la même valeur.
// Codes de sortie : 0 bon, 2 refus (message sans aucune valeur).
import { closeSync, constants, fstatSync, lstatSync, openSync, readdirSync, readFileSync, statSync, writeSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const NOMS = Object.freeze({ anthropic: 'ANTHROPIC_CLE', openai: 'OPENAI_CLE', gemini: 'GEMINI_CLE' });
const VALEUR = /^[\x21-\x7e]{20,400}$/;
const TAILLE_MAX = 4096;

class Refus extends Error {}

/** Lit et vérifie le fichier des clés ; rend { NOM: valeur }. Lève Refus (message sans valeur). */
export function lireCles(chemin) {
  const absolu = resolve(String(chemin ?? ''));
  let l;
  try { l = lstatSync(absolu); } catch { throw new Refus('fichier des clés absent'); }
  if (l.isSymbolicLink()) throw new Refus('le fichier des clés est un lien symbolique : refusé');
  if (!l.isFile()) throw new Refus('le fichier des clés n\'est pas un fichier ordinaire');
  const moi = typeof process.getuid === 'function' ? process.getuid() : null;
  if (moi !== null && l.uid !== moi) throw new Refus('le fichier des clés n\'appartient pas à l\'utilisateur qui lance l\'essai');
  if ((l.mode & 0o077) !== 0) throw new Refus('droits du fichier des clés trop larges : chmod 600');
  if (l.size > TAILLE_MAX) throw new Refus('fichier des clés trop grand');
  const dossier = statSync(dirname(absolu));
  if ((dossier.mode & 0o022) !== 0) throw new Refus('le dossier du fichier des clés est modifiable par d\'autres : chmod 700');
  if (moi !== null && dossier.uid !== moi) throw new Refus('le dossier du fichier des clés n\'appartient pas à l\'utilisateur');
  // Ouverture sans suivre un lien posé entre la vérification et la lecture
  const fd = openSync(absolu, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  let texte;
  try {
    const f = fstatSync(fd);
    if (f.ino !== l.ino || f.dev !== l.dev) throw new Refus('le fichier des clés a changé pendant la lecture');
    texte = readFileSync(fd, 'utf8');
  } finally { closeSync(fd); }
  const cles = {};
  const permis = new Set(Object.values(NOMS));
  texte.split('\n').forEach((brute, i) => {
    const ligne = brute.replace(/\r$/, '');
    if (/^\s*$/.test(ligne) || /^\s*#/.test(ligne)) return;
    const m = /^([A-Z_]+)=(.*)$/.exec(ligne);
    if (!m) throw new Refus(`ligne ${i + 1} : forme attendue NOM=VALEUR`);
    const [, nom, brut] = m;
    if (!permis.has(nom)) throw new Refus(`ligne ${i + 1} : nom inattendu (seuls ${[...permis].join(', ')})`);
    if (Object.hasOwn(cles, nom)) throw new Refus(`ligne ${i + 1} : ${nom} en double`);
    const valeur = /^"[^"]*"$/.test(brut) ? brut.slice(1, -1) : brut;
    if (!VALEUR.test(valeur) || valeur.includes('"')) throw new Refus(`ligne ${i + 1} : valeur de ${nom} illisible (20 à 400 caractères imprimables, sans espace)`);
    cles[nom] = valeur;
  });
  const valeurs = Object.values(cles);
  if (new Set(valeurs).size !== valeurs.length) throw new Refus('deux fournisseurs ont la même clé : refusé');
  return cles;
}

/** Le fichier de variables d'UN fournisseur : créé neuf (jamais écrasé), droits 600, sa seule clé. */
export function ecrireEnv(cles, fournisseur, modele, effort, fichier) {
  const nom = NOMS[fournisseur];
  if (!nom) throw new Refus('fournisseur inconnu');
  if (!/^[a-z0-9][a-z0-9.:-]{1,60}$/.test(modele)) throw new Refus('modèle illisible');
  if (!['low', 'medium', 'high'].includes(effort)) throw new Refus('effort inconnu');
  const cle = cles[nom];
  if (!cle) throw new Refus(`pas de ${nom} dans le fichier des clés`);
  const contenu = [`GOSHIP_AI_FOURNISSEUR=${fournisseur}`, `GOSHIP_AI_MODELE=${modele}`, `GOSHIP_AI_CLE=${cle}`,
                   `GOSHIP_AI_EFFORT=${effort}`, 'GOSHIP_AI_DELAI=120', 'GOSHIP_AI_ESSAI_JETONS=1', ''].join('\n');
  // O_EXCL : un fichier (ou un lien) déjà là est une anomalie, jamais réutilisé
  const fd = openSync(fichier, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | (constants.O_NOFOLLOW ?? 0), 0o600);
  try { writeSync(fd, contenu); } finally { closeSync(fd); }
}

/** Remplace dans chaque fichier ordinaire du dossier toute clé et le mot de passe fictif ; rend les noms touchés. */
export function caviarder(cles, dossier, mdp = '') {
  const secrets = [...Object.values(cles).map((v) => [v, '[cle]']), ...(mdp.length > 8 ? [[mdp, '[mot-de-passe]']] : [])];
  const touches = [];
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    const l = lstatSync(chemin);
    if (!l.isFile()) continue;
    let texte = readFileSync(chemin, 'utf8');
    let change = false;
    for (const [secret, marque] of secrets) {
      if (texte.includes(secret)) { texte = texte.split(secret).join(marque); change = true; }
    }
    if (change) { writeFileSync(chemin, texte, { mode: 0o600 }); touches.push(nom); }
  }
  return touches;
}

// ---------------------------------------------------------------------------
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [action, ...args] = process.argv.slice(2);
  try {
    if (action === 'verifier') {
      console.log(`clés présentes : ${Object.keys(lireCles(args[0])).join(', ') || 'aucune'}`);
    } else if (action === 'ecrire') {
      ecrireEnv(lireCles(args[0]), args[1], args[2], args[3], args[4]);
    } else if (action === 'caviarder') {
      for (const nom of caviarder(lireCles(args[0]), args[1], process.env.MDP ?? '')) console.log(`ATTENTION : un secret paraissait dans ${nom} : retiré.`);
    } else {
      console.error('usage : node cles.mjs verifier|ecrire|caviarder …');
      process.exit(2);
    }
  } catch (e) {
    // Un Refus porte un message sans valeur ; toute autre erreur est réduite à son code
    console.error(`REFUS : ${e instanceof Refus ? e.message : (e?.code ?? 'erreur')}`);
    process.exit(2);
  }
}
