// GoShip AI — l'assistant des clients (Phase 1 : noyau, sans fournisseur d'IA).
// Toute la logique est dans ../_shared (testée par node --test) ; ce fichier ne
// fait que la brancher sur Deno. Contexte fixé ici : « client ». Il ne peut pas
// ouvrir une conversation de l'équipe (la base le refuse aussi : CONTEXT_MISMATCH).
import { creerGestionnaire } from "../_shared/serveur.mjs";

const env = (nom: string) => Deno.env.get(nom) ?? "";
Deno.serve(creerGestionnaire({ contexte: "client", env }));
